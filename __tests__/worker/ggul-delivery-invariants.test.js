/**
 * @jest-environment node
 *
 * 결제 → 큐 디스패치 불변식(2026-12-03, 흑월 신뢰성 A1·A3).
 *
 *   ① 확정 1회 = 멱등 작업 1개 — 웹훅·클라이언트 확정·재조정이 몇 번 겹쳐도 큐 메시지는 같은 주문 식별자뿐이고,
 *      실제 생성 접수(admit)는 dispatchConsultationOrder 의 claim 이 한 번으로 줄인다.
 *   ② 웹훅은 결제 기록 + enqueue + 200 만 한다 — LLM(외부 fetch) 호출이 없다.
 *   ③ 클라이언트는 선택이다 — 확정을 부른 주체가 웹훅·크론뿐이어도 디스패치가 일어난다.
 *   ④ 디스패치를 건너뛰던 경로(재지급)도 디스패치한다. 환불·취소 주문은 제공자 호출 전에 막힌다.
 *
 * 전부 mock — PG·DB·큐는 가짜이고 global fetch 는 호출되면 실패한다.
 */
import { jest } from "@jest/globals";

const dispatchPaidGgulPurchase = jest.fn(async () => {});
jest.unstable_mockModule("../../worker/payments/ggul-delivery.js", () => ({
  assertGgulDeliveryPrepared: jest.fn(async () => {}),
  dispatchPaidGgulPurchase,
}));

let handlePaymentsContext, settleOrderFromReconcile, utils, signWebhookPayload, dispatchConsultationOrder;
let makeFakePaymentDb, createPaymentContext, listProducts, PREPARED_PRODUCTS, INTENT_PRODUCTS, canonicalPaidIntentFeatureKey;
let getPaidFeatureBillingType, isBirthScopedUnlockFeatureKey, assertFeatureEnabled, PASS_LIMITS;

beforeAll(async () => {
  ({ handlePaymentsContext, settleOrderFromReconcile, __paymentsContextTestUtils: utils } = await import("../../worker/payments/index.js"));
  ({ signWebhookPayload } = await import("../../worker/payments/webhook.js"));
  ({ dispatchConsultationOrder } = await import("../../worker/payments/consultation-dispatch.js"));
  ({ makeFakePaymentDb } = await import("../fixtures/fake-payment-db.mjs"));
  ({ createPaymentContext } = await import("../../worker/payments/db.js"));
  ({ listProducts } = await import("../../worker/payments/catalog.js"));
  ({ PREPARED_PRODUCTS, INTENT_PRODUCTS, canonicalPaidIntentFeatureKey } = await import("../../worker/payments/consultation-products.js"));
  ({ getPaidFeatureBillingType, isBirthScopedUnlockFeatureKey } = await import("../../worker/lib/paid-feature-registry.js"));
  ({ assertFeatureEnabled } = await import("../../worker/lib/billing-feature-registry.js"));
  ({ PASS_LIMITS } = await import("../../worker/lib/profile-limits.js"));
});

const USER = "64b000000000000000000001";
const SECRET = "whsec_" + Buffer.from("ggul-delivery-invariants-fixture").toString("base64");
const realFetch = globalThis.fetch;
let providerCalls = 0;

beforeEach(() => {
  dispatchPaidGgulPurchase.mockClear();
  providerCalls = 0;
  globalThis.fetch = async () => { providerCalls += 1; throw new Error("provider calls are forbidden in this suite"); };
});
afterEach(() => { globalThis.fetch = realFetch; });

/** 큐 바인딩을 흉내 낸다 — 보낸 메시지를 그대로 쌓는다. */
function queueEnv(extra = {}) {
  const sent = [];
  return {
    sent,
    env: {
      PORTONE_WEBHOOK_SECRET: SECRET, PORTONE_STORE_ID: "store-test", PORTONE_API_SECRET: "mock", PORTONE_CHANNEL_KEY: "mock",
      GGUL_DELIVERY_QUEUE: { send: async (message) => { sent.push(message); } },
      ...extra,
    },
  };
}

let seq = 0;
/** 결제창 직후의 대기 주문(서술형 큐 상품). 입력은 이미 저장됐다고 본다. */
function seedOrder(db, overrides = {}) {
  seq += 1;
  const merchantUid = "cd" + String(seq).padStart(38, "0");
  const requestId = `saved-input-${seq}`;
  const order = {
    merchantUid, _id: "64b0000000000000000" + String(seq).padStart(5, "0"), userId: USER, featureKey: "tarot-mindscan",
    requestId, idempotencyKey: requestId, paymentType: "digital_content", paymentAmount: 1000, status: "pending", ...overrides,
  };
  db.rows.push(order);
  return order;
}

const pgPaid = (order) => ({ paymentId: order.merchantUid, status: "paid", currency: "KRW", amount: 1000, paid_at: Math.floor(Date.now() / 1000) });
const dbOptions = (db, order) => ({ prefix: "/api/payments", withDb: (_e, _c, fn) => fn(db), pgDeps: { fetchPayment: async () => pgPaid(order) } });

async function webhook(db, env, order, eventId, type = "Transaction.Paid") {
  const raw = JSON.stringify({ type, data: { paymentId: order.merchantUid } });
  const stamp = String(Math.floor(Date.now() / 1000));
  const request = new Request("https://example.com/api/payments/webhook", {
    method: "POST", body: raw,
    headers: { "webhook-id": eventId, "webhook-timestamp": stamp, "webhook-signature": "v1," + await signWebhookPayload(SECRET, eventId, stamp, raw) },
  });
  return handlePaymentsContext(request, env, dbOptions(db, order));
}

function clientConfirm(db, env, order) {
  return utils.confirmOrder(env, createPaymentContext({ requestId: "client", route: "POST /orders/:id/confirm" }),
    { orderId: order.merchantUid, actorUserId: USER },
    { withDb: (_e, _c, fn) => fn(db), deps: { fetchPayment: async () => pgPaid(order) } });
}

/** dispatchConsultationOrder 가 쓰는 Mongoose 모양 어댑터(가짜 DB 위). */
function dispatchWorker(db, admit = jest.fn(async () => "admitted")) {
  const model = {
    findOneAndUpdate: (filter, update) => ({ lean: () => db.findOneAndUpdate(null, filter, update, { returnDocument: "after" }) }),
    updateOne: (filter, update) => db.updateOne(null, filter, update),
  };
  return { model, admit, run: (fn) => fn() };
}

describe("확정 주체와 무관하게 디스패치 1회 = 같은 식별자", () => {
  test("클라이언트 확정만 있어도 큐에 주문 식별자만 실린다(LLM 없음)", async () => {
    const db = makeFakePaymentDb();
    const order = seedOrder(db);
    const { env, sent } = queueEnv();

    const result = await clientConfirm(db, env, order);

    expect(result.granted).toBe(true);
    expect(sent).toEqual([{ version: 1, paidOrderId: order.merchantUid }]);
    expect(providerCalls).toBe(0);
  });

  test("웹훅이 먼저 오고 클라이언트 확정이 뒤따라도 메시지는 같은 주문 하나이고 접수는 1회다", async () => {
    const db = makeFakePaymentDb();
    const order = seedOrder(db);
    const { env, sent } = queueEnv();

    const response = await webhook(db, env, order, "evt-first");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, confirmed: true });
    expect(order.status).toBe("paid");
    expect(sent).toEqual([{ version: 1, paidOrderId: order.merchantUid }]);
    // 웹훅은 기록·enqueue·200 까지다 — 생성 제공자를 부르지 않는다.
    expect(providerCalls).toBe(0);

    const replay = await clientConfirm(db, env, order);
    expect(replay.replayed).toBe(true);
    expect(new Set(sent.map((message) => message.paidOrderId))).toEqual(new Set([order.merchantUid]));

    const worker = dispatchWorker(db);
    const states = [];
    for (let i = 0; i < sent.length; i += 1) states.push(await dispatchConsultationOrder(env, sent[i].paidOrderId, worker));
    expect(states.filter((state) => state === "admitted")).toHaveLength(1);
    expect(worker.admit).toHaveBeenCalledTimes(1);
    expect(providerCalls).toBe(0);
  });

  test("같은 웹훅이 두 번 와도 두 번째는 확정·디스패치 없이 200 이다", async () => {
    // 운영 인덱스 paymentWebhookEventSchema {provider, eventId} unique 를 그대로 모사한다(worker/lib/models.js).
    const db = makeFakePaymentDb({ uniqueKeys: [["provider", "eventId"]] });
    const order = seedOrder(db);
    const { env, sent } = queueEnv();

    expect((await webhook(db, env, order, "evt-dup")).status).toBe(200);
    const second = await webhook(db, env, order, "evt-dup");
    expect(second.status).toBe(200);
    expect(await second.json()).toMatchObject({ ok: true, duplicate: true });
    expect(sent).toHaveLength(1);
    expect(providerCalls).toBe(0);
  });

  test("클라이언트도 웹훅도 없이 재조정 정산만 있어도 디스패치한다", async () => {
    const db = makeFakePaymentDb();
    const order = seedOrder(db);
    const { env, sent } = queueEnv();

    const result = await settleOrderFromReconcile(env, { orderId: order.merchantUid, pgPayment: pgPaid(order) }, { withDb: (_e, _c, fn) => fn(db) });

    expect(result).toMatchObject({ ok: true, granted: true });
    expect(sent).toEqual([{ version: 1, paidOrderId: order.merchantUid }]);
  });

  test("큐 메타가 없는 상품은 ggul 디스패치로 간다 — 같은 주문 문서 그대로", async () => {
    const db = makeFakePaymentDb();
    const order = seedOrder(db);
    // 큐 바인딩이 없으면 consultationDispatch 메시지 대신 공용 디스패처(promote + prepared enqueue)를 탄다.
    const { env } = queueEnv({ GGUL_DELIVERY_QUEUE: undefined });

    await clientConfirm(db, env, order);

    expect(dispatchPaidGgulPurchase).toHaveBeenCalledTimes(1);
    expect(dispatchPaidGgulPurchase.mock.calls[0][1]).toMatchObject({ merchantUid: order.merchantUid, userId: USER, requestId: order.requestId });
  });
});

describe("재지급 경로도 디스패치한다(runPaymentsV2Reconcile)", () => {
  test("재지급된 주문마다 확정 알림을 그대로 탄다", async () => {
    const db = makeFakePaymentDb();
    const { env, sent } = queueEnv();
    const a = seedOrder(db, { status: "paid", entitlementGrantedAt: new Date(), consultationDispatch: { state: "pending", dueAt: new Date(), attempts: 0 } });
    const b = seedOrder(db, { status: "paid", entitlementGrantedAt: new Date(), consultationDispatch: { state: "pending", dueAt: new Date(), attempts: 0 } });

    expect(await utils.dispatchRegrantedOrders(env, [a, b])).toBe(2);
    expect(sent).toEqual([{ version: 1, paidOrderId: a.merchantUid }, { version: 1, paidOrderId: b.merchantUid }]);
  });

  test("한 주문의 디스패치 실패가 나머지를 막지 않는다", async () => {
    const seen = [];
    const notify = async (_env, { order, granted }) => {
      seen.push([order.merchantUid, granted]);
      if (order.merchantUid === "bad") throw new Error("queue down");
    };
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(await utils.dispatchRegrantedOrders({}, [{ merchantUid: "bad" }, { merchantUid: "good" }], notify)).toBe(1);
    } finally { error.mockRestore(); }
    expect(seen).toEqual([["bad", true], ["good", true]]);
  });
});

describe("이용권·월정석 차감 직후 디스패치", () => {
  const queued = (p) => Object.hasOwn(PREPARED_PRODUCTS, p.featureKey) || Object.hasOwn(INTENT_PRODUCTS, canonicalPaidIntentFeatureKey(p.featureKey));
  const usable = (p) => queued(p) && getPaidFeatureBillingType(p.featureKey) === "per_use" && !p.passExcluded && !p.lightFortune && !p.familyPassOnly
    && !p.consultationFunded && !isBirthScopedUnlockFeatureKey(p.featureKey) && !["neo-education-career"].includes(p.featureKey)
    && assertFeatureEnabled(p).ok && Number(p.priceCoins) > 0;

  async function post(db, path, body) {
    const { signAuthToken } = await import("../../worker/lib/auth.js");
    const env = { JWT_ACCESS_SECRET: "test-access-secret-value-0123456789" };
    const token = await signAuthToken({ _id: USER, email: "t@e.st", role: "user", name: "t" }, env);
    const request = new Request(`https://code-destiny.com/api/payments${path}`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body),
    });
    return handlePaymentsContext(request, env, { prefix: "/api/payments", withDb: (_e, _c, fn) => fn(db) });
  }

  test("이용권 검사(pass-check)로 커버되면 같은 requestId 로 디스패치한다", async () => {
    const product = listProducts().filter((p) => usable(p) && Number(p.priceCoins) <= PASS_LIMITS.vvip)
      .sort((x, y) => Number(x.priceCoins) - Number(y.priceCoins))[0];
    expect(product).toBeTruthy();
    const db = makeFakePaymentDb();
    db.rows.push({ _id: USER, points: 0, profileSubscription: { tier: "vvip", passTier: "vvip", isActive: true, expiresAt: new Date(Date.now() + 10 * 86_400_000) } });

    const response = await post(db, "/coin-gate/pass-check", { featureKey: product.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: "pass-req-1" });

    expect(response.status).toBe(200);
    expect(dispatchPaidGgulPurchase).toHaveBeenCalledTimes(1);
    expect(dispatchPaidGgulPurchase.mock.calls[0][1]).toEqual({ userId: USER, featureKey: product.featureKey, requestId: "pass-req-1" });
    expect(providerCalls).toBe(0);
  });

  test.each(["/coin-gate/moonstone", "/moonstone/spend"])("월정석 %s 차감 뒤 같은 구매 식별자로 디스패치한다", async (path) => {
    const product = listProducts().filter((p) => usable(p) && !p.monthlyExcluded && Number(p.priceKRW) >= 10000)
      .sort((x, y) => Number(x.priceCoins) - Number(y.priceCoins))[0];
    expect(product).toBeTruthy();
    const db = makeFakePaymentDb();
    const grantedAt = new Date();
    db.rows.push({ _id: USER, points: 0, profileSubscription: {
      membershipCreditBalance: 100000, membershipCreditGranted: 100000, membershipCreditUsed: 0, membershipCreditLotsVersion: 0,
      membershipCreditLots: [{ amount: 100000, remaining: 100000, grantedAt, expiresAt: new Date(Date.now() + 30 * 86_400_000) }],
    } });
    const id = `moon-${path.length}`;

    const response = await post(db, path, { featureKey: product.featureKey, productId: product.productId, paymentMode: "MOONLIGHT_STONE", requestId: id, idempotencyKey: id });

    expect(response.status).toBe(200);
    expect(dispatchPaidGgulPurchase).toHaveBeenCalledTimes(1);
    expect(dispatchPaidGgulPurchase.mock.calls[0][1]).toEqual({ userId: USER, featureKey: product.featureKey, requestId: id });
    expect(providerCalls).toBe(0);
  });
});

describe("환불·취소 주문은 제공자 호출 전에 막히고, 동시 디스패치는 작업 1개다", () => {
  test.each([
    ["환불 완료", { metadata: { refundStatus: "refunded" } }],
    ["환불 진행", { metadata: { refundStatus: "refund_pending" } }],
    ["취소", { status: "cancelled" }],
    ["권한 회수", { metadata: { unlockRevoked: true } }],
  ])("%s 주문은 접수(admit)까지 가지 않는다", async (_label, patch) => {
    const db = makeFakePaymentDb();
    const order = seedOrder(db, { status: "paid", entitlementGrantedAt: new Date(), consultationDispatch: { state: "pending", dueAt: new Date(), attempts: 0 }, ...patch });
    const worker = dispatchWorker(db);

    expect(await dispatchConsultationOrder({}, order.merchantUid, worker)).toBe("skipped");
    expect(worker.admit).not.toHaveBeenCalled();
    expect(providerCalls).toBe(0);
  });

  test("취소 웹훅은 대기 주문을 디스패치하지 않는다", async () => {
    const db = makeFakePaymentDb();
    const order = seedOrder(db);
    const { env, sent } = queueEnv();
    const response = await handlePaymentsContext(
      await (async () => {
        const raw = JSON.stringify({ type: "Transaction.Cancelled", data: { paymentId: order.merchantUid } });
        const stamp = String(Math.floor(Date.now() / 1000));
        return new Request("https://example.com/api/payments/webhook", { method: "POST", body: raw,
          headers: { "webhook-id": "evt-cancel", "webhook-timestamp": stamp, "webhook-signature": "v1," + await signWebhookPayload(SECRET, "evt-cancel", stamp, raw) } });
      })(),
      env,
      { prefix: "/api/payments", withDb: (_e, _c, fn) => fn(db), pgDeps: { fetchPayment: async () => ({ ...pgPaid(order), status: "cancelled" }) } },
    );
    expect(response.status).toBe(200);
    expect(order.status).not.toBe("paid");
    expect(sent).toHaveLength(0);
    expect(dispatchPaidGgulPurchase).not.toHaveBeenCalled();
  });

  test("같은 주문을 동시에 세 번 디스패치해도 접수는 1회다", async () => {
    const db = makeFakePaymentDb();
    const order = seedOrder(db, { status: "paid", entitlementGrantedAt: new Date(), consultationDispatch: { state: "pending", dueAt: new Date(), attempts: 0 } });
    const worker = dispatchWorker(db);

    const states = await Promise.all([1, 2, 3].map(() => dispatchConsultationOrder({}, order.merchantUid, worker)));

    expect(states.filter((state) => state === "admitted")).toHaveLength(1);
    expect(states.filter((state) => state === "skipped")).toHaveLength(2);
    expect(worker.admit).toHaveBeenCalledTimes(1);
    expect(order.consultationDispatch.state).toBe("admitted");
  });
});
