/**
 * @jest-environment node
 *
 * 주문 발급 컷오버 어댑터(POST /prepare)의 응답-키 패리티.
 *
 * 컷오버는 서버만 바뀌고 클라이언트는 그대로인 구간을 지난다 — 키가 어긋나면 200 이 오고 파싱도
 * 되는데 값만 undefined 라 **에러 없이 화면이 빈다.** 그래서 여기 단언은 소비자 전수 조사
 * (2026-08-12)에서 나온 실제 소비 키를 그대로 고정한다:
 *   셸/_dp: payload.data.order 에서 merchantUid·paymentAmount(필수) + config 5키 + customer
 *   PointsClient: payload.order 에서 merchantUid·paymentAmount·productName·coinPrice·customer.phoneNumber
 * 그리고 구 prepare 의 실패 계약(CLIENT_AMOUNT_MISMATCH 400)을 V2 위에서 승계했는지 실행으로
 * 확인한다. 가짜 드라이버만 사용. 멱등키 충돌 계약은 payments-v2.prepare-conflict.test.js 소관.
 */
import '../fixtures/free-fortune-campaign-clock.cjs';
import { handlePaymentsContext } from "../../worker/payments/index.js";
import { listProducts } from "../../worker/payments/catalog.js";
import { assertFeatureEnabled } from "../../worker/lib/billing-feature-registry.js";
import { deriveOrderId } from "../../worker/payments/orders.js";
import { FOREIGN_CARD_POLICY_VERSION } from "../../worker/payments/foreign-card-policy.js";
import { ORDER_POLICY_VERSIONS } from "../../worker/payments/policy-versions.js";
import { makeFakePaymentDb } from "../fixtures/fake-payment-db.mjs";
import { testCard } from "../fixtures/profile-card-model.mjs";
import { isFreeFortuneFeatureKey } from "../../lib/payment/free-fortune-policy.mjs";
import { isChatFeatureKey } from "../../lib/fortune/chat-products.js";

const USER = "64b000000000000000000001";
const ENV = {
  JWT_ACCESS_SECRET: "test-access-secret-value-0123456789",
  PORTONE_STORE_ID: "store-test-1",
  PORTONE_CHANNEL_KEY: "channel-test-1",
  PORTONE_API_SECRET: "portone-secret-test",
};

// Generic checkout compatibility needs a currently sellable per-use product, not the first
// registry entry (new independent products can be registered with new sales disabled).
// neo-education-career sells only through its own consent-bound checkout (neo-education-fulfillment tests).
const PRODUCT = listProducts().find(product => product.billingType === 'per_use' && assertFeatureEnabled(product).ok
  && product.featureKey !== 'neo-education-career');
if (!PRODUCT) throw new Error('판매 중인 회당 결제 fixture를 찾을 수 없습니다.');

async function tokenFor(userId) {
  const { signAuthToken } = await import("../../worker/lib/auth.js");
  return signAuthToken({ _id: userId, email: "t@e.st", role: "user", name: "t" }, ENV);
}

function seedUser(db) {
  db.rows.push({
    _id: USER,
    email: "buyer@example.com",
    name: "테스터",
    phoneNumber: "01012345678",
    destinyProfilesCurrentId: "profile-current-1",
  });
}

async function postPrepare(db, body, { headers = {}, legacyEnvelope = "prepare", path = "/api/payments/prepare", env = ENV } = {}) {
  const request = new Request(`https://code-destiny.com${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await tokenFor(USER)}`,
      ...headers,
    },
    body: JSON.stringify(body),
  });
  const response = await handlePaymentsContext(request, env, {
    prefix: "/api/payments",
    legacyEnvelope,
    withDb: (_env, _ctx, fn) => fn(db),
  });
  return { response, payload: await response.json() };
}

// Exercise the actual prepare and confirm handlers for each registry entry. The
// email consultation uses its own verified quote (payments-v2.neo-consultation), and the aura edition its own beauty intent.
test.each(listProducts().filter(product => product.featureKey !== 'neo-education-career').map(product => [product.featureKey, product]))(
  "catalog card checkout: %s", async (featureKey, product) => {
    const profileId = 'profile-current-1';
    const db = makeFakePaymentDb({ profileCards: [testCard(profileId, { userId: USER })] });
    seedUser(db);
    const fortune = featureKey.startsWith('yeongnyangi-');
    const chat = isChatFeatureKey(featureKey);
    const id = 'a'.repeat(64);
    const requestId = fortune ? `yn-${id}` : chat ? `fc-${id}` : 'catalog-reading';
    if (fortune || chat) {
      db.rows.push({ _id: id, userId: USER, featureKey, amountKRW: product.priceKRW, state: 'CREATED', paymentId: null });
    }
    // An inert key satisfies the local provider-readiness check at purchase time.
    // No generator runs in this test. PG replies are injected and the runner blocks external traffic.
    const env = { ...ENV, GEMINIF_API_KEY: 'fixture-only', LLM_DRY_RUN: 'false' };
    const prepared = await postPrepare(db, {
      paymentType: 'digital_content', featureKey, productId: product.productId, profileId,
      requestId, idempotencyKey: requestId, paymentAmount: product.priceKRW, paymentMethod: 'CARD',
    }, { env });
    const blocked = !assertFeatureEnabled(product).ok ? 'PRODUCT_SALE_DISABLED'
      : isFreeFortuneFeatureKey(featureKey) ? 'FEATURE_NOW_FREE'
      : featureKey === 'neo-email-consultation' ? 'INVALID_REQUEST'
      // The aura edition is bought only through its own server intent (yeoni-beauty-checkout/integration tests).
      : featureKey === 'yeoni-beauty-recipe' ? 'INVALID_REQUEST' : null;
    if (blocked) {
      expect(prepared.payload.code).toBe(blocked);
      expect(db.rows.filter(row => row.merchantUid)).toHaveLength(0);
      return;
    }
    expect({ status: prepared.response.status, code: prepared.payload.code }).toEqual({ status: 201, code: undefined });
    const orderId = prepared.payload.order.merchantUid;
    let lookups = 0;
    const confirm = async () => {
      const request = new Request(`https://mock.test/api/payments/orders/${orderId}/confirm`, {
        method: 'POST', headers: { Authorization: `Bearer ${await tokenFor(USER)}` },
      });
      const response = await handlePaymentsContext(request, env, {
        withDb: (_env, _ctx, fn) => fn(db),
        pgDeps: { fetchPayment: async (_env, paymentId) => {
          lookups++;
          expect(paymentId).toBe(orderId);
          return { paymentId, status: 'paid', amount: product.priceKRW, currency: 'KRW', pay_method: 'card' };
        } },
      });
      const result = await response.json();
      expect({ status: response.status, code: result.code }).toEqual({ status: 200, code: undefined });
      expect(db.rows.find(row => row.merchantUid === orderId).entitlementGrantedAt).toBeTruthy();
    };
    await confirm();
    const rowCount = db.rows.length;
    await confirm();
    expect(db.rows).toHaveLength(rowCount);
    expect(lookups).toBe(1);
  },
);

// 구 prepare 201 응답 order 의 전체 키(소비자 초집합) — 하나라도 빠지면 "화면만 비는" 부류가 된다.
const LEGACY_PREPARE_ORDER_KEYS = [
  "storeId", "channelKey", "currency", "payMethod", "noticeUrl",
  "merchantUid", "paymentAmount", "amountKRW", "amountKrw", "coinPrice", "costCoins",
  "membershipCreditCost", "featureKey", "accessType", "profileId", "profileCardId",
  "productType", "serviceType", "actionType", "idempotencyKey", "orderId",
  "orderName", "productName", "customer", "pricing", "foreignCard",
];

test.each([
  ["saju-guardian-unlock", "사주 가디언 소환진 해금"],
  ["ziwei_decade_luck", "자미두수 대한 흐름 해금"],
])("판매 중인 출생 기반 %s 주문명은 공통 버튼 문구 대신 상품명을 사용한다", async (featureKey, expectedName) => {
  const db = makeFakePaymentDb({ profileCards: [testCard("p1", { userId: USER })] });
  seedUser(db);
  const { response, payload } = await postPrepare(db, {
    paymentType: "digital_content",
    featureKey,
    profileId: "p1",
    reason: "풀이 확인하기",
    idempotencyKey: `order-name-${featureKey}`,
  });
  if (featureKey === "ziwei_decade_luck") {
    expect(response.status).toBe(409);
    expect(JSON.stringify(payload)).toContain("FEATURE_NOW_FREE");
    expect(db.rows.filter(row => row.merchantUid)).toHaveLength(0);
    expect(payload.order).toBeUndefined();
    return;
  }
  expect(response.status).toBe(201);
  expect(payload.order.featureKey).toBe(featureKey);
  expect(payload.order.orderName).toBe(expectedName);
  expect(payload.order.productName).toBe(expectedName);
  expect(new TextEncoder().encode(payload.order.orderName).length).toBeLessThanOrEqual(40);
});

test("🔴 출생 기반 상품은 profileId 없이 결제를 시작하지 않는다 — destinyProfilesCurrentId 로 대신 채우지 않는다", async () => {
  const db = makeFakePaymentDb({ profileCards: [testCard("profile-current-1", { userId: USER })] });
  seedUser(db);
  const { response, payload } = await postPrepare(db, {
    paymentType: "digital_content", featureKey: "saju-guardian-unlock", idempotencyKey: "no-profile-guardian",
  });
  expect(response.status).toBe(400);
  expect(JSON.stringify(payload)).toContain("MISSING_PROFILE_ID");
  expect(db.rows.filter((row) => row.merchantUid)).toHaveLength(0);
});

test("PointsClient 형 바디(멱등키 없음): 201 + 소비 키 전부 + 클릭마다 새 주문", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const body = {
    paymentType: "digital_content",
    productId: PRODUCT.productId,
    featureKey: PRODUCT.featureKey,
    paymentAmount: PRODUCT.priceKRW,
    coinPrice: PRODUCT.priceCoins,
    paymentMethod: "CARD",
    productName: "테스트 상품",
  };
  const first = await postPrepare(db, body);
  expect(first.response.status).toBe(201);
  const order = first.payload.order;
  expect(order).toBeTruthy();
  for (const key of LEGACY_PREPARE_ORDER_KEYS) {
    expect(Object.prototype.hasOwnProperty.call(order, key)).toBe(true);
  }
  expect(order.merchantUid).toMatch(/^cd[0-9a-f]{38}$/);
  expect(order.paymentAmount).toBe(PRODUCT.priceKRW);
  expect(order.coinPrice).toBe(PRODUCT.priceCoins);
  expect(order.productName).toBe(PRODUCT.label);
  expect(order.storeId).toBe("store-test-1");
  expect(order.channelKey).toBe("channel-test-1");
  expect(order.currency).toBe("CURRENCY_KRW");
  expect(order.customer).toMatchObject({ fullName: "테스터", email: "buyer@example.com", phoneNumber: "01012345678" });
  // 구 계약: 멱등키가 없으면 클릭마다 새 주문(합성 키). 같은 바디 재호출 = 다른 merchantUid.
  const second = await postPrepare(db, body);
  expect(second.payload.order.merchantUid).not.toBe(order.merchantUid);
});

test.each([true, false])("GA refund context uses consent cookies, never client body (consent=%s)", async (accepted) => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const {response,payload}=await postPrepare(db,{
    paymentType:"digital_content",productId:PRODUCT.productId,featureKey:PRODUCT.featureKey,
    paymentAmount:PRODUCT.priceKRW,coinPrice:PRODUCT.priceCoins,paymentMethod:"CARD",
    ga4PurchaseContext:{consent:true,clientId:"999.999"},
  },{env:{...ENV,GA4_SERVER_REFUNDS_ENABLED:"true",GA4_MEASUREMENT_ID:"G-FIXTURE123",GA4_API_SECRET:"fixture-only-secret"},
    headers:{cookie:`cd_cookie_consent=${accepted ? "accepted" : "essential"}; _ga=GA1.1.123.456; cd_analytics_receipt=${"a".repeat(64)}`}});
  expect(response.status).toBe(201);
  const stored=db.rows.find(row=>row.merchantUid===payload.order.merchantUid);
  if(accepted) expect(stored.metadata.ga4PurchaseContext).toMatchObject({version:1,consent:true,clientId:"123.456"});
  else expect(stored.metadata?.ga4PurchaseContext).toBeUndefined();
  expect(JSON.stringify(payload)).not.toContain("clientId");
});

test("셸 형 바디(Idempotency-Key 헤더): 같은 키 재호출은 같은 주문을 돌려준다", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const body = { paymentType: "digital_content", featureKey: PRODUCT.featureKey, requestId: "req-1" };
  const options = { headers: { "Idempotency-Key": "req-1:a1" } };
  const first = await postPrepare(db, body, options);
  const second = await postPrepare(db, body, options);
  expect(first.payload.order.merchantUid).toBe(second.payload.order.merchantUid);
  expect(first.payload.order.idempotencyKey).toBe("req-1:a1");
  // profileId 폴백: 바디에 없으면 user.destinyProfilesCurrentId (구 prepare 계약).
  expect(first.payload.order.profileId).toBe("profile-current-1");
});

test("billing-checkout 봉투: 셸이 읽는 payload.data.order 중첩을 재현한다", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const { response, payload } = await postPrepare(db, {
    paymentType: "digital_content",
    featureKey: PRODUCT.featureKey,
    idempotencyKey: "shell-key-1",
  }, { legacyEnvelope: "billing-checkout" });
  expect(response.status).toBe(200);
  expect(payload.ok).toBe(true);
  // 셸 _cdExtractBillingData → payload.data / _cdFindCheckoutOrder → data.order (id+양수 금액 필수)
  const order = payload.data && payload.data.order;
  expect(order).toBeTruthy();
  expect(String(order.merchantUid || "")).not.toBe("");
  expect(Number(order.paymentAmount)).toBeGreaterThan(0);
  expect(order.customer && typeof order.customer === "object").toBe(true);
});

test("🔴 같은 기능·미결제·옛 가격 주문: 409 가 아니라 현재 정본 가격으로 승계(재가격)한다", async () => {
  // 가격 해석 정본 교체(#492)·가격 개정 뒤 세션 고정 requestId 조합이 전 환경에서 결제창을
  // 영구 409 로 막았던 실장애(2026-08-12)의 회귀 방지. 결제 전 주문은 서버가 재가격해 돌려준다.
  const db = makeFakePaymentDb();
  seedUser(db);
  db.rows.push({
    userId: USER,
    idempotencyKey: "stable-key",
    paymentType: "digital_content",
    merchantUid: "cdstaleorder000000000000000000000000000",
    paymentAmount: PRODUCT.priceKRW + 5000, // 가격 개정 이전의 주문
    expectedChargedPoints: PRODUCT.priceCoins + 50,
    featureKey: PRODUCT.featureKey,
    status: "pending",
    pricingSnapshot: {},
    createdAt: new Date(Date.now() - 60_000),
  });
  const { response, payload } = await postPrepare(db, {
    paymentType: "digital_content",
    featureKey: PRODUCT.featureKey,
    idempotencyKey: "stable-key",
  });
  expect(response.status).toBe(200);
  expect(payload.order.merchantUid).toBe("cdstaleorder000000000000000000000000000"); // 같은 주문 승계
  expect(payload.order.paymentAmount).toBe(PRODUCT.priceKRW); // 현재 정본 가격
  const row = db.rows.find((r) => r.merchantUid === "cdstaleorder000000000000000000000000000");
  expect(row.paymentAmount).toBe(PRODUCT.priceKRW);
  expect(row.expectedChargedPoints).toBe(PRODUCT.priceCoins);
  expect(row.pricingSnapshot.repricedAt).toBeTruthy();
});

/* 🔴 아래 두 단언은 2026-08-15 에 **뒤집혔다.** 예전에는 둘 다 409 IDEMPOTENCY_CONFLICT 였고,
   복구는 전적으로 클라이언트의 새-키 재시도에 달려 있었다. 그 재시도가 빠진 경로가 하나만 생겨도
   결제창이 영영 안 열려 같은 증상이 #467·#471·#497 로 반복됐다. 이제 서버가 재사용할 수 없는
   주문에 **새 세대 주문**으로 답한다(orders.js createPayableOrder). 409 는 세대를 다 쓴 뒤에만
   남는다 — 그 fail-closed 단언은 payments-v2.prepare-conflict.test.js 가 고정한다. */

test("🔴 다른 기능으로 같은 키 재사용: 409 가 아니라 새 주문을 발급한다 (옛 주문은 그대로 둔다)", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  db.rows.push({
    userId: USER, idempotencyKey: "stable-key-2", paymentType: "digital_content",
    merchantUid: "cdstaleorder111111111111111111111111111",
    paymentAmount: 99000, expectedChargedPoints: 990,
    featureKey: "some-other-feature-key", status: "pending", createdAt: new Date(Date.now() - 60_000),
  });
  const { response, payload } = await postPrepare(db, {
    paymentType: "digital_content", featureKey: PRODUCT.featureKey, idempotencyKey: "stable-key-2",
  });
  expect(response.status).toBe(201);
  expect(payload.order.merchantUid).not.toBe("cdstaleorder111111111111111111111111111");
  expect(payload.order.paymentAmount).toBe(PRODUCT.priceKRW);
  // 남의 기능 주문은 재가격되지도, 상태가 바뀌지도 않는다.
  const stale = db.rows.find((r) => r.merchantUid === "cdstaleorder111111111111111111111111111");
  expect(stale.featureKey).toBe("some-other-feature-key");
  expect(stale.paymentAmount).toBe(99000);
});

test("🔴 이미 결제된 주문과의 가격 불일치: 새 주문을 발급한다 (결제 완료 주문은 절대 재가격·재사용하지 않는다)", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  db.rows.push({
    userId: USER, idempotencyKey: "stable-key-3", paymentType: "digital_content",
    merchantUid: "cdstaleorder222222222222222222222222222",
    paymentAmount: PRODUCT.priceKRW + 5000, expectedChargedPoints: PRODUCT.priceCoins + 50,
    featureKey: PRODUCT.featureKey, status: "paid", createdAt: new Date(Date.now() - 60_000),
  });
  const { response, payload } = await postPrepare(db, {
    paymentType: "digital_content", featureKey: PRODUCT.featureKey, idempotencyKey: "stable-key-3",
  });
  expect(response.status).toBe(201);
  expect(payload.order.merchantUid).not.toBe("cdstaleorder222222222222222222222222222");
  const paid = db.rows.find((r) => r.merchantUid === "cdstaleorder222222222222222222222222222");
  expect(paid.paymentAmount).toBe(PRODUCT.priceKRW + 5000);
  expect(paid.status).toBe("paid");
});

test("낡은 가격의 클라이언트 금액: 400 CLIENT_AMOUNT_MISMATCH (주문을 만들지 않는다)", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const { response, payload } = await postPrepare(db, {
    paymentType: "digital_content",
    featureKey: PRODUCT.featureKey,
    idempotencyKey: "amount-key",
    paymentAmount: PRODUCT.priceKRW + 1000,
  });
  expect(response.status).toBe(400);
  expect(payload.code).toBe("CLIENT_AMOUNT_MISMATCH");
  expect(db.rows.some((row) => row.idempotencyKey === "amount-key")).toBe(false);
});

test("비로그인: 401 (주문·User 읽기 없음)", async () => {
  const db = makeFakePaymentDb();
  const request = new Request("https://code-destiny.com/api/payments/prepare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ featureKey: PRODUCT.featureKey }),
  });
  const response = await handlePaymentsContext(request, ENV, {
    prefix: "/api/payments",
    legacyEnvelope: "prepare",
    withDb: (_env, _ctx, fn) => fn(db),
  });
  expect(response.status).toBe(401);
  expect(db.ctx.ops).toBe(0);
});

test("모르는 상품: 404 PRODUCT_NOT_FOUND", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const { response, payload } = await postPrepare(db, { featureKey: "no-such-feature-key-xyz" });
  expect(response.status).toBe(404);
  expect(payload.code).toBe("PRODUCT_NOT_FOUND");
});

/* 환불·청약철회 동의는 단건 주문에도 남는다(전자상거래법 제22조 입증책임). 🔴 **없다고 거절하지
   않는다** — 400 으로 막으면 스토어에 남은 구버전 앱·낡은 정적 셸이 단건 결제를 통째로 못 한다
   (이용권 prepare 와 같은 판단). 동의 전 결제 시작을 막는 것은 결제창 UI(bindRefundConsentGate)
   이고, 서버는 "동의 없이 만들어진 주문"을 그대로 보이게 남긴다. */
test("환불 동의를 보내면 단건 주문에 기록하고, 안 보내도 거절하지 않는다(null 로 남긴다)", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);

  const agreed = await postPrepare(db, {
    paymentType: "digital_content", featureKey: PRODUCT.featureKey, idempotencyKey: "consent-yes", refundConsent: true,
  });
  expect(agreed.response.status).toBe(201);
  const agreedRow = db.rows.find((r) => r.merchantUid === agreed.payload.order.merchantUid);
  expect(agreedRow.refundConsent).toMatchObject({
    agreed: true,
    termsVersion: ORDER_POLICY_VERSIONS.terms,
    source: "direct_modal", // 이용권은 pass_modal — 어느 결제창에서 받은 동의인지 남긴다
  });
  expect(agreedRow.refundConsent.agreedAt).toBeInstanceOf(Date);

  const silent = await postPrepare(db, {
    paymentType: "digital_content", featureKey: PRODUCT.featureKey, idempotencyKey: "consent-absent",
  });
  expect(silent.response.status).toBe(201);
  expect(db.rows.find((r) => r.merchantUid === silent.payload.order.merchantUid).refundConsent).toBeNull();
});

/* 해외 발급 카드 결제창 노출 판정(해외카드 1단계 C4). 서버가 판정해 주문에 한 번 박고($setOnInsert),
   응답은 지금 판정과 그 스냅숏을 좁혀 낸다. 클라이언트는 offered 가 true 일 때만 해외카드 파라미터를 붙인다. */
const ON_ENV = { ...ENV, FOREIGN_CARD_ENABLED: "1" };
const OPEN = { offered: true, reason: "ELIGIBLE", policyVersion: FOREIGN_CARD_POLICY_VERSION };
const closed = (reason) => ({ offered: false, reason, policyVersion: FOREIGN_CARD_POLICY_VERSION });
const contentBody = (overrides = {}) => ({ paymentType: "digital_content", featureKey: PRODUCT.featureKey, ...overrides });
const storedForeignCard = (db, merchantUid) => db.rows.find((row) => row.merchantUid === merchantUid)?.foreignCard;

test("🔴 해외카드 플래그 미설정: 응답은 FLAG_OFF 닫힘이고 주문 문서에도 같은 판정이 남는다", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const { response, payload } = await postPrepare(db, contentBody({ idempotencyKey: "fc-off", paymentMethod: "card_general" }));
  expect(response.status).toBe(201);
  expect(payload.order.foreignCard).toEqual(closed("FLAG_OFF"));
  expect(storedForeignCard(db, payload.order.merchantUid)).toEqual({ ...closed("FLAG_OFF"), decidedAt: expect.any(Date) });
});

test("🔴 해외카드 플래그 ON·일반 카드: offered + 주문 문서에 policyVersion·decidedAt (billing-checkout 봉투도 같다)", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const { payload } = await postPrepare(db, contentBody({ idempotencyKey: "fc-on", paymentMethod: "card_general" }), { env: ON_ENV });
  expect(payload.order.foreignCard).toEqual(OPEN);
  expect(storedForeignCard(db, payload.order.merchantUid)).toEqual({ ...OPEN, decidedAt: expect.any(Date) });
  const billing = await postPrepare(db, contentBody({ idempotencyKey: "fc-billing" }), { env: ON_ENV, legacyEnvelope: "billing-checkout" });
  expect(billing.payload.data.order.foreignCard).toEqual(OPEN);
});

test("🔴 해외카드: 일반 카드가 아닌 결제수단은 ON 이어도 닫히고, 본문의 foreignCard·bypass·offered 위조는 무시한다", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const forged = { foreignCard: OPEN, bypass: { inicis_v2: { P_RESERVED: ["global_visa3d=Y"] } }, offered: true };
  for (const paymentMethod of ["transfer", "kakaopay"]) {
    const { payload } = await postPrepare(db, contentBody({ idempotencyKey: `fc-${paymentMethod}`, paymentMethod, ...forged }), { env: ON_ENV });
    expect(payload.order.foreignCard).toEqual(closed("CHANNEL_NOT_SUPPORTED"));
    expect(storedForeignCard(db, payload.order.merchantUid)).toMatchObject(closed("CHANNEL_NOT_SUPPORTED"));
  }
  const { payload } = await postPrepare(db, contentBody({ idempotencyKey: "fc-forged-off", ...forged }));
  expect(payload.order.foreignCard).toEqual(closed("FLAG_OFF"));
  expect(storedForeignCard(db, payload.order.merchantUid)).toMatchObject(closed("FLAG_OFF"));
});

test("🔴 해외카드: 닫힌 채 만든 주문은 나중에 켜도 ORDER_SNAPSHOT_CLOSED, 열린 주문은 끄면 즉시 FLAG_OFF — 주문 id 는 판정과 무관", async () => {
  const db = makeFakePaymentDb();
  seedUser(db);
  const createdClosed = await postPrepare(db, contentBody({ idempotencyKey: "fc-closed-then-on" }));
  const turnedOn = await postPrepare(db, contentBody({ idempotencyKey: "fc-closed-then-on" }), { env: ON_ENV });
  expect(turnedOn.payload.order.merchantUid).toBe(createdClosed.payload.order.merchantUid);
  expect(turnedOn.payload.order.merchantUid).toBe(await deriveOrderId(USER, "fc-closed-then-on"));
  expect(turnedOn.payload.order.foreignCard).toEqual(closed("ORDER_SNAPSHOT_CLOSED"));
  expect(storedForeignCard(db, turnedOn.payload.order.merchantUid)).toMatchObject(closed("FLAG_OFF"));

  const createdOpen = await postPrepare(db, contentBody({ idempotencyKey: "fc-open-then-off" }), { env: ON_ENV });
  expect(createdOpen.payload.order.foreignCard).toEqual(OPEN);
  const turnedOff = await postPrepare(db, contentBody({ idempotencyKey: "fc-open-then-off" }));
  expect(turnedOff.payload.order.merchantUid).toBe(await deriveOrderId(USER, "fc-open-then-off"));
  expect(turnedOff.payload.order.foreignCard).toEqual(closed("FLAG_OFF"));
  expect(storedForeignCard(db, turnedOff.payload.order.merchantUid)).toMatchObject(OPEN); // 스냅숏은 덮어쓰지 않는다
});

test('generic prepare fixture is sellable; neo education never gets a PG order through the generic route', async () => {
  expect(assertFeatureEnabled(PRODUCT).ok).toBe(true);
  expect(PRODUCT.featureKey).not.toBe('neo-education-career');
  const db = makeFakePaymentDb(); seedUser(db);
  const { response, payload } = await postPrepare(db, { featureKey: 'neo-education-career',
    requestId: 'ne-' + 'b'.repeat(32), paymentMethod: 'card_general' });
  // Sale-off answers 409 PRODUCT_SALE_DISABLED; on sale the dedicated checkout assertion rejects an
  // unprepared request (neo-education-fulfillment tests). Either way no PG order is created here.
  expect(response.status).toBeGreaterThanOrEqual(400);
  expect(db.rows.filter(row => row.merchantUid)).toHaveLength(0);
  expect(payload.order).toBeUndefined();
});
