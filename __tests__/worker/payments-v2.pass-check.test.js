/**
 * @jest-environment node
 *
 * 이용권 검사 컷오버(POST /coin-gate/pass-check) — 판정·소비·응답 계약.
 *
 * 이 경로는 구 coin-gate MEMBERSHIP_PASS 분기가 왕복 4회(인증·이용권·프로필·소비 CAS)를 쓰던
 * 자리이고, M0 에서 그 팬아웃이 곧 커넥션 기아·503·"로그인이 필요합니다" 오탐이었다. 여기서
 * 고정하는 것은 세 가지다:
 *   ① 왕복 예산 — 신원은 JWT(Mongo 0회), 커버 판정·소비는 User 1읽기 + CAS 1쓰기
 *   ② 정책 — 건당 상한 + 단일 월 예산 2규칙(프리미엄 상담은 상한 우회, 예산에서만 차감)
 *   ③ 봉투 — 셸 판정기 `_cdIsMembershipFreePayload` 가 읽는 data.consume.accessType 등
 * 미커버는 반드시 402 로 나가야 한다(막다른 길 금지 — 결제창이 그 자리에서 인계받는다).
 */
import { handlePaymentsContext } from "../../worker/payments/index.js";
import { listProducts } from "../../worker/payments/catalog.js";
import { getPaidFeatureBillingType } from "../../worker/lib/paid-feature-registry.js";
import { activatePassSubscription, evaluatePassCoverage, revokePassGrantForOrder } from "../../worker/payments/passes.js";
import { getBillingFeaturePricing } from "../../worker/lib/billing-feature-registry.js";
import { MIN_PASS_COVERABLE_COIN, MONTHLY_PASS_LIMITS, PASS_LIMITS } from "../../worker/lib/profile-limits.js";
import { makeFakePaymentDb } from "../fixtures/fake-payment-db.mjs";
import { testCard } from "../fixtures/profile-card-model.mjs";

const USER = "64b000000000000000000001";
const ENV = { JWT_ACCESS_SECRET: "test-access-secret-value-0123456789" };
const DAY_MS = 86_400_000;

// 건당 상한 안쪽의 저가 상품 하나를 레지스트리에서 고른다(가격 개정에 흔들리지 않게).
// 이용권 제외(passExcluded·direct_only) 상품은 이 경로의 대상이 아니므로 뺀다.
// 2026-10-05: 최저가(10코인)가 천원 사주 콘텐츠(unlock, 소유 조회 1회 추가)로 바뀌어 회당(per_use) 경로로 고정한다.
// 2026-11-05: 사주 단건이 닫혀 최저가가 라이트 운세가 됐다. 라이트는 차감이 없으므로 이 경로의 대상에서 뺀다.
const CHEAP = listProducts().filter((p) => !p.passExcluded && !p.lightFortune && !p.familyPassOnly && Number(p.priceCoins) > 0 && Number(p.priceCoins) <= PASS_LIMITS.standard
  && getPaidFeatureBillingType(p.featureKey) === "per_use")
  .sort((a, b) => Number(a.priceCoins) - Number(b.priceCoins))[0];

async function tokenFor(userId) {
  const { signAuthToken } = await import("../../worker/lib/auth.js");
  return signAuthToken({ _id: userId, email: "t@e.st", role: "user", name: "t" }, ENV);
}

function seedUser(db, profileSubscription) {
  const user = { _id: USER, points: 0, profileSubscription };
  db.rows.push(user);
  return user;
}

function activePass(tier, extra = {}) {
  return { tier, passTier: tier, isActive: true, expiresAt: new Date(Date.now() + 10 * DAY_MS), ...extra };
}

async function postPassCheck(db, body) {
  const request = new Request("https://code-destiny.com/api/payments/coin-gate/pass-check", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await tokenFor(USER)}` },
    body: JSON.stringify(body),
  });
  const response = await handlePaymentsContext(request, ENV, {
    prefix: "/api/payments",
    withDb: (_env, _ctx, fn) => fn(db),
  });
  return { response, payload: await response.json(), ops: db.ctx.ops };
}

describe("정책 — 건당 상한 + 단일 월 예산 2규칙", () => {
  test("마지막 커버 실행은 이용권 소진 후 동일 requestId로 200 재개하고 신규 실행은 거절한다", async () => {
    const db = makeFakePaymentDb();
    const pass = activePass("standard");
    pass.premiumUseCycleKey = pass.expiresAt.toISOString();
    pass.monthlySpendCoin = MONTHLY_PASS_LIMITS.standard - CHEAP.priceCoins;
    seedUser(db, pass);
    const body = { featureKey: CHEAP.featureKey, requestId: "resume-last-covered" };
    expect((await postPassCheck(db, body)).response.status).toBe(200);
    const repeated = await postPassCheck(db, body);
    expect(repeated.response.status).toBe(200);
    expect(repeated.payload.data.consume.ok).toBe(true);
    expect((await postPassCheck(db, { ...body, requestId: "new-after-end" })).response.status).toBe(402);
  });
  const ent = (tier) => ({ tier, passTier: tier, isActive: true, expiresAt: new Date(Date.now() + 10 * DAY_MS) });

  test("상한 이하 + 예산 여유 → 커버", () => {
    const result = evaluatePassCoverage({ user: { profileSubscription: activePass("standard") }, entitlement: ent("standard"), coinCost: 10 });
    expect(result.covered).toBe(true);
    expect(result.tier).toBe("standard");
  });

  test("건당 상한 초과(프리미엄 미만) → price_exceeds_pass_limit", () => {
    const over = PASS_LIMITS.standard + 1;
    const result = evaluatePassCoverage({ user: { profileSubscription: activePass("standard") }, entitlement: ent("standard"), coinCost: over });
    expect(result.covered).toBe(false);
    expect(result.reason).toBe("price_exceeds_pass_limit");
  });

  test("🔴 건당 상한 우회는 폐지됐다 — 고가 상담(300코인)은 family 만 커버한다", () => {
    // 2026-08-24: 구 정책은 '프리미엄 상담 포함 횟수'(family 10회·vvip 3회)를 가진 등급이
    // 300코인 이상에서 건당 상한을 우회했다. vvip 상한이 200코인(20,000원)으로 오른 뒤
    // 그 우회를 남기면 20,001~29,999원만 미커버인 설명 불가능한 구간이 생겨 폐지했다.
    // 이제 규칙은 하나다: 정상 판매가가 등급의 적용 가격 범위 안인가.
    expect(PASS_LIMITS.vvip).toBeLessThan(300);
    for (const tier of ["standard", "premium", "vvip"]) {
      const result = evaluatePassCoverage({ user: { profileSubscription: activePass(tier) }, entitlement: ent(tier), coinCost: 300 });
      expect(result.covered).toBe(false);
      expect(result.reason).toBe("price_exceeds_pass_limit");
    }
    // family 는 건당 상한이 없어 그대로 커버된다(월 이용 한도는 별도 검사).
    const family = evaluatePassCoverage({ user: { profileSubscription: activePass("family") }, entitlement: ent("family"), coinCost: 300 });
    expect(family.covered).toBe(true);
  });

  test("건당 상한 경계 — 정확히 상한이면 커버, 1코인 넘으면 미커버", () => {
    for (const tier of ["standard", "premium", "vvip"]) {
      const limit = PASS_LIMITS[tier];
      const atLimit = evaluatePassCoverage({ user: { profileSubscription: activePass(tier) }, entitlement: ent(tier), coinCost: limit });
      expect(atLimit.covered).toBe(true);
      const overLimit = evaluatePassCoverage({ user: { profileSubscription: activePass(tier) }, entitlement: ent(tier), coinCost: limit + 1 });
      expect(overLimit.covered).toBe(false);
      expect(overLimit.reason).toBe("price_exceeds_pass_limit");
    }
  });

  test("월 예산 소진 → monthly_pass_limit_exceeded (건당 상한을 통과해도 막힌다)", () => {
    const entitlement = ent("standard");
    const cycleKey = new Date(entitlement.expiresAt).toISOString();
    const sub = { ...activePass("standard"), premiumUseCycleKey: cycleKey, monthlySpendCoin: MONTHLY_PASS_LIMITS.standard };
    const result = evaluatePassCoverage({ user: { profileSubscription: sub }, entitlement, coinCost: 10 });
    expect(result.covered).toBe(false);
    expect(result.reason).toBe("monthly_pass_limit_exceeded");
    expect(result.remainingCoin).toBe(0);
  });

  test("다른 사이클의 사용량은 이월되지 않는다(만료일이 바뀌면 예산이 리셋된다)", () => {
    const entitlement = ent("standard");
    const sub = { ...activePass("standard"), premiumUseCycleKey: "옛-사이클", monthlySpendCoin: MONTHLY_PASS_LIMITS.standard };
    const result = evaluatePassCoverage({ user: { profileSubscription: sub }, entitlement, coinCost: 10 });
    expect(result.covered).toBe(true);
    expect(result.usedCoin).toBe(0);
  });

  test("이용권 없음 → no_active_pass", () => {
    const result = evaluatePassCoverage({ user: { profileSubscription: {} }, entitlement: { isActive: false }, coinCost: 10 });
    expect(result.covered).toBe(false);
    expect(result.reason).toBe("no_active_pass");
  });
});

describe("라우트 — 왕복 예산·소비·봉투", () => {
  test.each([
    ["premium", "ziwei_ai_prompt_generator"],
    ["vvip", "saju_ai_prompt_generator"],
    ["family", "master-love-codex"],
    ["family", "master-love-codex-compat"],
    ["family", "ziwei-ai-consultation"],
  ])("레거시 %s 이용권은 실제 pass-check에서 %s를 PG 없이 승인하고 재요청을 재개한다", async (tier, featureKey) => {
    const db = makeFakePaymentDb();
    const pass = activePass(tier);
    pass.premiumUseCycleKey = pass.expiresAt.toISOString();
    const user = seedUser(db, pass); // monthlySpendCoin 없는 기존 이용권 문서
    const body = { featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: `legacy-route-${featureKey}` };
    const pricing = getBillingFeaturePricing({ featureKey });
    expect(pricing.ok).toBe(true);

    const first = await postPassCheck(db, body);
    const replay = await postPassCheck(db, body);

    expect(first.response.status).toBe(200);
    expect(first.payload.data.consume.accessMethod).toBe(tier === "family" ? "FAMILY" : "PASS");
    expect(first.payload.data.consume.chargedCoins).toBe(0);
    expect(replay.response.status).toBe(200);
    expect(replay.payload.data.consume.idempotent).toBe(true);
    expect(user.profileSubscription.monthlySpendCoin).toBe(Number(pricing.pricing.cost));
  });

  // 2026-10-12 인연의 서 개인판 300코인: vvip 건당 상한(200코인)을 넘어 단건 결제로 인계한다.
  test("vvip 이용권은 30,000원 인연의 서를 건당 상한 초과 402로 넘긴다(쓰기 없음)", async () => {
    const db = makeFakePaymentDb();
    const user = seedUser(db, activePass("vvip"));
    const { response, payload } = await postPassCheck(db, {
      featureKey: "master-love-codex", paymentMode: "MEMBERSHIP_PASS", requestId: "vvip-codex-300",
    });
    expect(response.status).toBe(402);
    expect(payload.code).toBe("PRICE_EXCEEDS_PASS_LIMIT");
    expect(Number(user.profileSubscription.monthlySpendCoin || 0)).toBe(0);
  });

  test("🔴 커버 성공: 셸 판정기가 읽는 키 + User 1읽기 + CAS 1쓰기(왕복 2회)", async () => {
    const db = makeFakePaymentDb();
    const user = seedUser(db, activePass("premium"));
    const { response, payload, ops } = await postPassCheck(db, {
      featureKey: CHEAP.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: "pass-req-1",
    });
    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    // _cdToCoinPayload 가 data.consume 을 최상위로 병합한 뒤 _cdIsMembershipFreePayload 가 보는 키
    expect(payload.data.consume.accessType).toBe("membership_pass");
    expect(payload.data.consume.accessMethod).toBe("PASS");
    expect(payload.data.consume.chargedCoins).toBe(0);
    expect(payload.data.freeBySubscription).toBe(true);
    expect(payload.data.accessGrant.featureKey).toBe(CHEAP.featureKey);
    expect(payload.data.membershipPass.tier).toBe("premium");
    // 왕복 예산: 신원은 JWT 라 Mongo 0회 · 판정 1읽기 + 소비 CAS 1쓰기 + 증빙 1쓰기 = 3
    // (구 경로는 인증·이용권·프로필·소비로 4회 이상을 공유 풀에서 썼다)
    // Durable evidence lookup prevents recharging after the 40 recent markers rotate.
    expect(ops).toBe(4);
    // 월 예산에 이번 건이 가산됐다
    expect(user.profileSubscription.monthlySpendCoin).toBe(Number(CHEAP.priceCoins));
  });

  test("🔴 이용권 사용 증빙(PointHistory)을 남긴다 — 구 deferred/register 가 이 행으로 결제를 확인한다", async () => {
    // 없으면 지연차감 흐름에서 "이용권은 소비됐는데 402 로 기능이 막히는" 최악의 조합이 된다.
    const db = makeFakePaymentDb();
    seedUser(db, activePass("premium"));
    await postPassCheck(db, { featureKey: CHEAP.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: "pass-req-evidence" });
    const evidence = db.rows.find((row) => row.kind === "deduct" && row.featureKey === CHEAP.featureKey);
    expect(evidence).toBeTruthy();
    expect(evidence.delta).toBe(0); // 잔액에 영향 없음(구 FAMILY 기록과 같은 형태)
    // findVerifiedDeferredBillingEvidence 의 $or 절이 보는 키들
    expect(evidence.metadata.requestId).toBe("pass-req-evidence");
    expect(evidence.metadata.purchaseId).toBe("pass-req-evidence");
    expect(evidence.metadata.accessMethod).toBe("PASS");
  });

  test("같은 requestId 재요청: 예산을 두 번 깎지 않는다(멱등 마커)", async () => {
    const db = makeFakePaymentDb();
    const user = seedUser(db, activePass("premium"));
    const body = { featureKey: CHEAP.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: "pass-req-replay" };
    await postPassCheck(db, body);
    const spentOnce = user.profileSubscription.monthlySpendCoin;
    const { response, payload } = await postPassCheck(db, body);
    expect(response.status).toBe(200);
    expect(payload.data.consume.idempotent).toBe(true);
    expect(user.profileSubscription.monthlySpendCoin).toBe(spentOnce);
  });

  test("🔴 이미 해금한 영구 콘텐츠 재열람: 예산을 다시 깎지 않는다(재열람=반복 과금 금지)", async () => {
    // 영구 해금형 상품 하나를 고른다. 없으면 이 계약은 검증 대상이 아니다.
    const { listProducts: list } = await import("../../worker/payments/catalog.js");
    const unlockItem = list().find((p) => p.billingType !== "per_use" && Number(p.priceCoins) > 0
      && Number(p.priceCoins) <= PASS_LIMITS.family);
    if (!unlockItem) return;
    const db = makeFakePaymentDb({ profileCards: [testCard("p1", { userId: USER })] });
    const user = seedUser(db, activePass("family"));
    const first = await postPassCheck(db, {
      featureKey: unlockItem.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: "unlock-req-1", profileId: "p1",
    });
    expect(first.response.status).toBe(200);
    const spentOnce = Number(user.profileSubscription.monthlySpendCoin || 0);

    // 다른 requestId(=새 클릭)로 다시 열어도 이미 소유한 콘텐츠라 예산이 늘지 않아야 한다.
    const second = await postPassCheck(db, {
      featureKey: unlockItem.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: "unlock-req-2", profileId: "p1",
    });
    expect(second.response.status).toBe(200);
    expect(second.payload.data.consume.alreadyUnlocked).toBe(true);
    expect(Number(user.profileSubscription.monthlySpendCoin || 0)).toBe(spentOnce);
  });

  describe("🔴 출생 단위 이용권 차감", () => {
    async function birthItem() {
      const { listProducts: list } = await import("../../worker/payments/catalog.js");
      const { isBirthScopedUnlockFeatureKey } = await import("../../worker/lib/paid-feature-registry.js");
      return list().find((p) => p.billingType !== "per_use" && !p.passExcluded && !p.familyPassOnly && !p.lightFortune
        && Number(p.priceCoins) > 0 && Number(p.priceCoins) <= PASS_LIMITS.family && isBirthScopedUnlockFeatureKey(p.featureKey));
    }
    const CARDS = [testCard("p1", { userId: USER }), testCard("p2", { userId: USER }), testCard("p3", { userId: USER, day: 18 })];
    const pass = (db, item, requestId, profileId) => postPassCheck(db, {
      featureKey: item.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId, ...(profileId ? { profileId } : {}),
    });

    test("새 출생 정보는 차감하고, 같은 출생 정보의 다른 프로필은 차감하지 않는다", async () => {
      const item = await birthItem();
      if (!item) return;
      const db = makeFakePaymentDb({ profileCards: CARDS });
      const user = seedUser(db, activePass("family"));
      expect((await pass(db, item, "b-1", "p1")).response.status).toBe(200);
      const spentOnce = Number(user.profileSubscription.monthlySpendCoin || 0);
      expect(spentOnce).toBeGreaterThan(0);

      const same = await pass(db, item, "b-2", "p2");
      expect(same.payload.data.consume.alreadyUnlocked).toBe(true);
      expect(Number(user.profileSubscription.monthlySpendCoin || 0)).toBe(spentOnce);

      const other = await pass(db, item, "b-3", "p3");
      expect(other.response.status).toBe(200);
      expect(other.payload.data.consume.alreadyUnlocked).toBe(false);
      expect(Number(user.profileSubscription.monthlySpendCoin || 0)).toBeGreaterThan(spentOnce);
    });

    test("이미 산 출생 정보는 월 한도를 다 써도 402 가 아니라 그대로 열린다(소유 → 커버리지 순서)", async () => {
      const item = await birthItem();
      if (!item) return;
      const db = makeFakePaymentDb({ profileCards: CARDS });
      const user = seedUser(db, activePass("family"));
      expect((await pass(db, item, "own-1", "p1")).response.status).toBe(200);
      user.profileSubscription.monthlySpendCoin = 10_000_000;
      const reopened = await pass(db, item, "own-2", "p1");
      expect(reopened.response.status).toBe(200);
      expect(reopened.payload.data.consume.alreadyUnlocked).toBe(true);
    });

    test("profileId 가 없거나 남의 프로필이면 차감 없이 거절한다", async () => {
      const item = await birthItem();
      if (!item) return;
      const db = makeFakePaymentDb({ profileCards: CARDS });
      const user = seedUser(db, activePass("family"));
      expect((await pass(db, item, "x-1", "")).response.status).toBe(400);
      expect((await pass(db, item, "x-2", "not-mine")).response.status).toBe(403);
      expect(Number(user.profileSubscription.monthlySpendCoin || 0)).toBe(0);
      expect(db.rows.filter((row) => row.grantType === "permanent_unlock")).toHaveLength(0);
    });
  });

  test("🔴 미커버는 402 로 인계한다 — 막다른 길(4xx 아닌 실패·빈 화면) 금지", async () => {
    const db = makeFakePaymentDb();
    seedUser(db, { tier: "free", expiresAt: null });
    const { response, payload } = await postPassCheck(db, {
      featureKey: CHEAP.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: "pass-req-2",
    });
    expect(response.status).toBe(402);
    expect(payload.ok).toBe(false);
    expect(payload.code).toBe("MEMBERSHIP_PASS_NOT_COVERED");
    expect(payload.status).toBe("payment_required"); // 셸이 결제창으로 인계하는 신호
    expect(payload.accessGrant).toBeNull();
  });

  test("월 예산을 다 쓴 이용권도 라이트 운세는 200으로 열리고 예산을 깎지 않는다", async () => {
    const light = listProducts().find((p) => p.lightFortune === true && getPaidFeatureBillingType(p.featureKey) === "per_use");
    const db = makeFakePaymentDb();
    const pass = activePass("standard");
    pass.premiumUseCycleKey = pass.expiresAt.toISOString();
    pass.monthlySpendCoin = MONTHLY_PASS_LIMITS.standard;
    const user = seedUser(db, pass);
    const { response, payload } = await postPassCheck(db, { featureKey: light.featureKey, requestId: "light-after-budget" });
    expect(response.status).toBe(200);
    expect(payload.data.consume.ok).toBe(true);
    expect(user.profileSubscription.monthlySpendCoin).toBe(MONTHLY_PASS_LIMITS.standard);
  });

  test("월 예산 소진 계정: 402 + 잔여 한도 안내(쓰기 없음)", async () => {
    const db = makeFakePaymentDb();
    const expiresAt = new Date(Date.now() + 10 * DAY_MS);
    const user = seedUser(db, {
      ...activePass("standard", { expiresAt }),
      premiumUseCycleKey: expiresAt.toISOString(),
      monthlySpendCoin: MONTHLY_PASS_LIMITS.standard,
    });
    const { response, payload } = await postPassCheck(db, {
      featureKey: CHEAP.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: "pass-req-3",
    });
    expect(response.status).toBe(402);
    expect(payload.monthlyPassLimit).toBe(MONTHLY_PASS_LIMITS.standard);
    expect(payload.monthlySpendRemaining).toBe(0);
    // 미커버 판정은 읽기만 한다 — 소비 CAS 가 돌면 안 된다.
    expect(user.profileSubscription.monthlySpendCoin).toBe(MONTHLY_PASS_LIMITS.standard);
  });

  test("비로그인: 401 + Mongo 0회", async () => {
    const db = makeFakePaymentDb();
    const request = new Request("https://code-destiny.com/api/payments/coin-gate/pass-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featureKey: CHEAP.featureKey, paymentMode: "MEMBERSHIP_PASS" }),
    });
    const response = await handlePaymentsContext(request, ENV, {
      prefix: "/api/payments",
      withDb: (_env, _ctx, fn) => fn(db),
    });
    expect(response.status).toBe(401);
    expect(db.ctx.ops).toBe(0);
  });
});

describe("상담 한도 소진 — 이용권은 끝나지 않고 상담만 막힌다", () => {
  const LLM_KEY = "tarot-love-relationship";
  const COST = 50;

  function seedNearlyExhausted(db, remainingCoin) {
    const expiresAt = new Date(Date.now() + 10 * DAY_MS);
    const user = seedUser(db, {
      ...activePass("standard", { expiresAt }),
      premiumUseCycleKey: expiresAt.toISOString(),
      monthlySpendCoin: MONTHLY_PASS_LIMITS.standard - remainingCoin,
    });
    return { user, expiresAt };
  }

  const body = (requestId) => ({ featureKey: LLM_KEY, paymentMode: "MEMBERSHIP_PASS", requestId });

  test("마지막 한 건은 커버되고 만료일과 등급은 그대로다", async () => {
    const db = makeFakePaymentDb();
    const { user, expiresAt } = seedNearlyExhausted(db, COST);
    const { response, payload } = await postPassCheck(db, body("pass-end-1"));
    expect(response.status).toBe(200);
    const sub = user.profileSubscription;
    expect(sub.monthlySpendCoin).toBe(MONTHLY_PASS_LIMITS.standard);
    expect(new Date(sub.expiresAt).toISOString()).toBe(expiresAt.toISOString());
    expect(sub.tier).toBe("standard");
    expect(sub.passExhaustedAt).toBeUndefined();
    expect(payload.data.membershipPass.passEnded).toBeUndefined();
  });

  test("다음 상담은 한도 초과로 402 — 이용권 없음이 아니다", async () => {
    const db = makeFakePaymentDb();
    seedNearlyExhausted(db, COST);
    expect((await postPassCheck(db, body("pass-end-3a"))).response.status).toBe(200);
    const { response, payload } = await postPassCheck(db, body("pass-end-3b"));
    expect(response.status).toBe(402);
    expect(payload.code).toBe("MEMBERSHIP_PASS_NOT_COVERED");
    expect(payload.status).toBe("payment_required");
    expect(payload.decisionReason).toBe("MONTHLY_PASS_LIMIT_EXCEEDED");
  });
});

/* 예전에는 연장이 기간만 늘리고 한도는 늘리지 않았다. 사이클 키가 곧 만료일이라, 만료일이
   밀리면 누적 사용액이 0 으로 읽혀 "한도가 30일치로 리셋"되는 모양이었다 — 두 번째 30일치
   요금을 내고도 커버 총량은 한 달치 그대로였다. */
describe("재구매 연장 — 기간과 함께 월 한도도 쌓인다", () => {
  const TIER = "standard";
  const BASE = MONTHLY_PASS_LIMITS[TIER];
  const PLAN = {
    tier: TIER, planId: "pass_standard_1m", durationMonths: 1,
    profileLimit: 3, maxCoveredCoin: PASS_LIMITS[TIER], productType: "membership_pass",
  };

  function activate(db, { expiresAt, orderId, now }) {
    return activatePassSubscription(db, {
      userId: USER, plan: PLAN, orderId, customerUid: "cu-1",
      paymentMethod: "card_general", paidAt: now, expiresAt, now,
    });
  }

  test("🔴 같은 등급 연장: 한도는 이전 한도 + 30일치, 이미 쓴 금액은 그대로 남는다", async () => {
    const db = makeFakePaymentDb();
    const now = new Date();
    const priorExpiresAt = new Date(now.getTime() + 10 * DAY_MS);
    seedUser(db, {
      ...activePass(TIER),
      expiresAt: priorExpiresAt,
      premiumUseCycleKey: priorExpiresAt.toISOString(),
      // 잔여 50코인은 소진이 아니다. 49코인 이하면 새 이용권으로 시작한다(pass-exhaustion-repurchase).
      monthlySpendCoin: BASE - 50,
      lastPassOrderId: "order-1",
    });

    const nextExpiresAt = new Date(priorExpiresAt.getTime() + 30 * DAY_MS);
    const { user } = await activate(db, { expiresAt: nextExpiresAt, orderId: "order-2", now });
    const sub = user.profileSubscription;
    expect(sub.monthlyLimitCoin).toBe(BASE * 2);
    expect(sub.monthlySpendCoin).toBe(BASE - 50);
    expect(sub.premiumUseCycleKey).toBe(nextExpiresAt.toISOString());

    // 판정도 같은 답을 내야 한다 — 저장만 되고 커버가 옛 한도를 보면 아무것도 안 바뀐 것이다.
    const coverage = evaluatePassCoverage({
      user,
      entitlement: { tier: TIER, passTier: TIER, isActive: true, expiresAt: nextExpiresAt },
      coinCost: PASS_LIMITS[TIER],
    });
    expect(coverage.covered).toBe(true);
    expect(coverage.budgetCoin).toBe(BASE * 2);
  });

  test("만료 뒤 재구매는 쌓지 않는다 — 새 이용권은 30일치 한도로 시작한다", async () => {
    const db = makeFakePaymentDb();
    const now = new Date();
    const lapsed = new Date(now.getTime() - DAY_MS);
    seedUser(db, {
      tier: TIER, passTier: TIER, expiresAt: lapsed,
      premiumUseCycleKey: lapsed.toISOString(), monthlySpendCoin: 250,
      monthlyLimitCoin: BASE * 2, lastPassOrderId: "order-1",
    });

    const { user } = await activate(db, { expiresAt: new Date(now.getTime() + 30 * DAY_MS), orderId: "order-2", now });
    expect(user.profileSubscription.monthlyLimitCoin).toBe(BASE);
    expect(user.profileSubscription.monthlySpendCoin).toBe(0);
  });
});

/* 업그레이드가 사용액을 0 으로 리셋하던 것의 정정(2026-09-07 사용자 결정) — standard 한도를 다 쓰고
   premium 을 사면 쓴 금액이 통째로 사라져 "한도가 안 줄어드는" 것으로 보였다. 기간은 종전대로 새로
   시작하지만(computePassExpiry) 사용액은 이월한다. */
describe("상위 등급 업그레이드 — 이미 쓴 금액은 이월된다", () => {
  const PLAN = {
    tier: "premium", planId: "pass_premium_1m", durationMonths: 1,
    profileLimit: 5, maxCoveredCoin: PASS_LIMITS.premium, productType: "membership_pass",
  };

  test("🔴 사용액은 그대로 남고 한도만 새 등급 기본값이 된다", async () => {
    const db = makeFakePaymentDb();
    const now = new Date();
    const priorExpiresAt = new Date(now.getTime() + 10 * DAY_MS);
    const spent = MONTHLY_PASS_LIMITS.standard - 50;
    seedUser(db, {
      tier: "standard", passTier: "standard", isActive: true, expiresAt: priorExpiresAt,
      premiumUseCycleKey: priorExpiresAt.toISOString(),
      monthlySpendCoin: spent, monthlyLimitCoin: MONTHLY_PASS_LIMITS.standard,
      lastPassOrderId: "order-1",
    });

    const nextExpiresAt = new Date(now.getTime() + 30 * DAY_MS);
    const { user } = await activatePassSubscription(db, {
      userId: USER, plan: PLAN, orderId: "order-2", customerUid: "cu-1",
      paymentMethod: "card_general", paidAt: now, expiresAt: nextExpiresAt, now,
    });
    const sub = user.profileSubscription;
    expect(sub.monthlySpendCoin).toBe(spent);
    expect(sub.monthlyLimitCoin).toBe(MONTHLY_PASS_LIMITS.premium);
    expect(sub.premiumUseCycleKey).toBe(nextExpiresAt.toISOString());

    // 남은 예산은 새 등급 한도에서 이미 쓴 금액을 뺀 만큼이다.
    const coverage = evaluatePassCoverage({
      user,
      entitlement: { tier: "premium", passTier: "premium", isActive: true, expiresAt: nextExpiresAt },
      coinCost: PASS_LIMITS.premium,
    });
    expect(coverage.budgetCoin).toBe(MONTHLY_PASS_LIMITS.premium);
    expect(coverage.usedCoin).toBe(spent);
  });
});

/* 서로 다른 두 주문이 동시에 확정되면 둘 다 같은 prior 를 읽어 둘 다 `E0+30일`·한도 2배를 썼다 —
   기간은 30일인데 한도만 두 배인 문서가 남았다(2026-09-07). 읽은 만료일을 건 CAS 로 막는다. */
describe("동시 확정 CAS — 다른 주문이 먼저 반영되면 덮어쓰지 않는다", () => {
  const PLAN = {
    tier: "standard", planId: "pass_standard_1m", durationMonths: 1,
    profileLimit: 3, maxCoveredCoin: PASS_LIMITS.standard, productType: "membership_pass",
  };
  const now = new Date();

  test("🔴 낡은 문서로 활성화하면 쓰지 않고 conflict 를 돌려준다", async () => {
    const db = makeFakePaymentDb();
    const priorExpiresAt = new Date(now.getTime() + 10 * DAY_MS);
    const stale = { profileSubscription: { ...activePass("standard"), expiresAt: priorExpiresAt, lastPassOrderId: "order-1" } };
    // 그 사이 다른 주문(order-2)이 먼저 반영돼 만료일이 밀렸다.
    const winnerExpiresAt = new Date(priorExpiresAt.getTime() + 30 * DAY_MS);
    seedUser(db, {
      ...activePass("standard"), expiresAt: winnerExpiresAt,
      premiumUseCycleKey: winnerExpiresAt.toISOString(),
      monthlyLimitCoin: MONTHLY_PASS_LIMITS.standard * 2, lastPassOrderId: "order-2",
    });

    const result = await activatePassSubscription(db, {
      userId: USER, plan: PLAN, orderId: "order-3", customerUid: "cu-1",
      paymentMethod: "card_general", paidAt: now, expiresAt: new Date(priorExpiresAt.getTime() + 30 * DAY_MS),
      now, existing: stale,
    });
    expect(result.conflict).toBe(true);
    expect(db.rows[0].profileSubscription.lastPassOrderId).toBe("order-2");
    expect(db.rows[0].profileSubscription.monthlyLimitCoin).toBe(MONTHLY_PASS_LIMITS.standard * 2);
  });

  test("🔴 확정 경로는 conflict 를 다시 읽어 기간·한도를 재계산해 재시도한다(정적)", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync(new URL("../../worker/payments/index.js", import.meta.url), "utf8");
    const body = source.slice(source.indexOf("async function grantPassOrderEntitlement"), source.indexOf("async function grantOrderEntitlement"));
    expect(body).toMatch(/activation\?\.conflict/);
    // 재시도는 만료일을 다시 계산해야 한다 — 같은 expiresAt 으로 다시 쓰면 먼저 반영된 30일을 덮어쓴다.
    expect(body).toMatch(/computePassExpiry\(\{ transition, paidAt \}\)/);
    expect(body).toMatch(/userDoc = await db\.findOne\(User/);
  });
});

/* 영냥이 제휴 상품 — Family·월정석·단건을 허용한다. 구 coin-gate 의 MEMBERSHIP_PASS ·
   MONTHLY 요청은 worker/index.js 가 이 두 라우트로 재작성하므로 여기가 실제 관문이다. */
describe("영냥이 모둠·오마카세 — Family·월정석·단건 허용", () => {
  const FAMILY_PRODUCTS = listProducts().filter((p) => p.familyPassOnly === true);
  const FAMILY_ONLY = FAMILY_PRODUCTS.find(p=>!p.monthlyExcluded);
  const fortuneId='a'.repeat(64),requestId='yn-'+fortuneId;
  function seedFortune(db) {
    db.rows.push({_id:fortuneId,userId:USER,featureKey:FAMILY_ONLY.featureKey,productId:FAMILY_ONLY.featureKey.replace('yeongnyangi-','').replaceAll('-','_'),amountKRW:FAMILY_ONLY.priceKRW,state:'CREATED',paymentId:null});
  }

  async function postMoonstone(db, body) {
    const request = new Request("https://code-destiny.com/api/payments/coin-gate/moonstone", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${await tokenFor(USER)}` },
      body: JSON.stringify(body),
    });
    const response = await handlePaymentsContext(request, ENV, {
      prefix: "/api/payments",
      withDb: (_env, _ctx, fn) => fn(db),
    });
    return { response, payload: await response.json() };
  }

  test("생선 24개는 일반 이용권에 열리고 모둠·오마카세 4개만 Family 전용으로 남는다", () => {
    const yeongnyangi = listProducts().filter((p) => p.featureKey.startsWith("yeongnyangi-"));
    const fish = yeongnyangi.filter((p) => !p.featureKey.includes("-fusion-") && !p.featureKey.includes("-one-question-"));
    expect(fish).toHaveLength(24);
    for (const product of fish) {
      expect(product).toMatchObject({
        familyPassOnly: false, consultationFunded: true, monthlyExcluded: false, passExcluded: false,
        allowedPaymentMethods: ["PASS", "DIRECT_KRW", "MOONLIGHT_STONE"],
      });
    }
    expect(FAMILY_PRODUCTS.map((p) => p.featureKey).sort()).toEqual(yeongnyangi.filter((p) => p.featureKey.includes("-fusion-")).map((p) => p.featureKey).sort());
    expect(FAMILY_PRODUCTS).toHaveLength(4);
    for (const product of FAMILY_PRODUCTS) {
      expect(product).toMatchObject({
        familyPassOnly: true,
        monthlyExcluded: product.priceKRW < 10000,
        passExcluded: false,
        allowedPaymentMethods: ["FAMILY", "DIRECT_KRW", ...(product.priceKRW >= 10000 ? ["MOONLIGHT_STONE"] : [])],
      });
    }
  });

  test.each(["standard", "premium", "vvip"])("pass-check: %s 이용권은 402 FAMILY_PASS_REQUIRED로 인계하고 차감하지 않는다", async (tier) => {
    const db = makeFakePaymentDb();
    const user = seedUser(db, activePass(tier, { monthlySpendCoin: 0, monthlyCycleKey: "cycle-a" }));
    const { response, payload } = await postPassCheck(db, {
      featureKey: FAMILY_ONLY.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId: `family-only-${tier}`,
    });
    expect(response.status).toBe(402);
    expect(payload.code).toBe("MEMBERSHIP_PASS_NOT_ALLOWED");
    expect(payload.status).toBe("payment_required");
    expect(payload.decisionReason).toBe("FAMILY_PASS_REQUIRED");
    expect(payload.message).toMatch(/Family/);
    expect(user.profileSubscription.monthlySpendCoin).toBe(0);
  });

  test("pass-check: Family는 1회만 차감하고 동일 requestId 재시도는 멱등 재생한다", async () => {
    const db = makeFakePaymentDb();
    const user = seedUser(db, activePass("family", {
      monthlyLimitCoin: 5000, monthlySpendCoin: 0, monthlyCycleKey: "cycle-a", profileLimit: 0,
    }));
    seedFortune(db);
    const body = { featureKey: FAMILY_ONLY.featureKey, paymentMode: "MEMBERSHIP_PASS", requestId };
    const first = await postPassCheck(db, body);
    const second = await postPassCheck(db, body);
    expect(first.response.status).toBe(200);
    expect(second.response.status).toBe(200);
    expect(second.payload?.data?.consume?.idempotent).toBe(true);
    expect(user.profileSubscription.monthlySpendCoin).toBe(FAMILY_ONLY.priceCoins);
  });

  test("coin-gate/moonstone: 같은 상담을 반복 요청해도 월정석을 한 번만 차감한다", async () => {
    const db = makeFakePaymentDb({uniqueKeys:[["userId","type","sourceId"]]});
    const user = seedUser(db, {
      membershipCreditBalance: 100000, membershipCreditGranted: 100000, membershipCreditUsed: 0,
      membershipCreditLotsVersion: 0,
      membershipCreditLots: [{ amount: 100000, remaining: 100000, grantedAt: new Date(), expiresAt: new Date(Date.now() + 30 * DAY_MS) }],
    });
    seedFortune(db);
    const body={featureKey:FAMILY_ONLY.featureKey,paymentMode:"MOONLIGHT_STONE",requestId};
    const first=await postMoonstone(db,body),second=await postMoonstone(db,body);
    expect(first.response.status).toBe(200);
    expect(second.response.status).toBe(200);
    expect(user.profileSubscription.membershipCreditBalance).toBe(100000-FAMILY_ONLY.priceKRW/10);
    expect(db.rows.filter((row) => row.type === "MONTHLY_CREDIT_SPEND")).toHaveLength(1);
    expect(db.rows.find(row=>row._id===fortuneId)).toMatchObject({state:'PAID',accessMethod:'MOONLIGHT_STONE'});
  });
});

/* M10 Phase 2 #2 — 확정 경로(grantPassOrderEntitlement)가 재생·하위등급 판정에 쓴 users 문서를
   활성화 함수에 넘기면 같은 문서를 두 번 읽지 않는다(왕복 6→5). 인자를 안 주는 다른 호출부는 종전대로 읽는다. */
describe("activatePassSubscription existing 인자 — 넘기면 재조회 없음, 없으면 종전대로 조회", () => {
  const PLAN = {
    tier: "standard", planId: "pass_standard_1m", durationMonths: 1,
    profileLimit: 3, maxCoveredCoin: PASS_LIMITS.standard, productType: "membership_pass",
  };
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * DAY_MS);
  const args = { userId: USER, plan: PLAN, orderId: "order-9", customerUid: "cu-1", paymentMethod: "card_general", paidAt: now, expiresAt, now };

  test("인자 없음: users findOne 1회 + 갱신 1회 = 2왕복", async () => {
    const db = makeFakePaymentDb();
    seedUser(db, activePass("standard", { lastPassOrderId: "order-1" }));
    const { user, replayed } = await activatePassSubscription(db, args);
    expect(db.ctx.ops).toBe(2);
    expect(replayed).toBe(false);
    expect(user.profileSubscription.lastPassOrderId).toBe("order-9");
  });

  test("인자 있음: 갱신 1회 = 1왕복, 결과는 같다", async () => {
    const db = makeFakePaymentDb();
    const seeded = seedUser(db, activePass("standard", { lastPassOrderId: "order-1" }));
    const { user, replayed } = await activatePassSubscription(db, { ...args, existing: seeded });
    expect(db.ctx.ops).toBe(1);
    expect(replayed).toBe(false);
    expect(user.profileSubscription.lastPassOrderId).toBe("order-9");
  });

  test("인자 있음 + 이미 반영된 주문: 왕복 0회로 재생 판정", async () => {
    const db = makeFakePaymentDb();
    const seeded = seedUser(db, activePass("standard", { lastPassOrderId: "order-9" }));
    const { replayed } = await activatePassSubscription(db, { ...args, existing: seeded });
    expect(db.ctx.ops).toBe(0);
    expect(replayed).toBe(true);
  });

  test("🔴 확정 경로 호출부는 자기 조회 결과를 existing 으로 넘긴다(정적)", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync(new URL("../../worker/payments/index.js", import.meta.url), "utf8");
    const call = source.slice(source.indexOf("async function grantPassOrderEntitlement"), source.indexOf("async function grantOrderEntitlement"));
    // 줄 시작 기준 — 주석 처리된 `// existing:` 은 잡히지 않아야 한다.
    expect(call).toMatch(/activatePassSubscription\(db, \{[\s\S]*\n\s*existing: userDoc,\n[\s\S]*\}\)/);
  });
});

/* M10 Phase 2 #3 — 환불 되감기는 users 문서에서 profileSubscription 만 읽는다. 픽스처의 findOne 은
   프로젝션을 무시하므로, 여기서는 프로젝션을 실제로 적용하는 스텁으로 "잘린 문서로도 되감긴다"를 확인한다. */
describe("revokePassGrantForOrder — users 조회는 profileSubscription 프로젝션", () => {
  function projectingDb(row) {
    const calls = [];
    return {
      calls,
      async findOne(_Model, filter, options) {
        calls.push({ filter, options });
        if (!row) return null;
        const projection = options?.projection;
        if (!projection) return row;
        const picked = { _id: row._id };
        for (const key of Object.keys(projection)) if (key in row) picked[key] = row[key];
        return picked;
      },
      async updateOne(_Model, filter, update) {
        calls.push({ filter, update });
        return { matchedCount: 1, modifiedCount: 1 };
      },
    };
  }

  test("프로젝션을 넘기고, profileSubscription 만 받은 문서로 회수한다", async () => {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 40 * DAY_MS);
    const db = projectingDb({
      _id: USER, email: "x@example.com", points: 5, unlockedFeatures: ["a"],
      profileSubscription: activePass("standard", { expiresAt, lastPassOrderId: "order-3", premiumUseCycleKey: expiresAt.toISOString(), monthlyLimitCoin: 200 }),
    });
    const result = await revokePassGrantForOrder(db, { userId: USER, orderId: "order-3", durationMonths: 1, now });
    expect(result).toBe(true);
    expect(db.calls[0].options).toEqual({ projection: { profileSubscription: 1 } });
    const set = db.calls[1].update.$set;
    expect(set["profileSubscription.expiresAt"].getTime()).toBeLessThan(expiresAt.getTime());
  });

  test("다른 주문이 마지막이면 프로젝션 문서로도 false", async () => {
    const db = projectingDb({ _id: USER, profileSubscription: activePass("standard", { lastPassOrderId: "order-4" }) });
    await expect(revokePassGrantForOrder(db, { userId: USER, orderId: "order-3", durationMonths: 1 })).resolves.toBe(false);
    expect(db.calls).toHaveLength(1);
  });
});

describe('영냥이 Family 이용권 상담 회귀',()=>{
 const products=listProducts().filter(p=>p.featureKey?.startsWith('yeongnyangi-')&&p.priceCoins>0);
 test('영냥이 등록 상품은 Family의 기존 한도로 적용되고 다른 일반 등급은 제외한다',()=>{
  expect(products.length).toBeGreaterThan(20);
  for(const product of products){
   expect(evaluatePassCoverage({user:{profileSubscription:activePass('family')},entitlement:activePass('family'),coinCost:product.priceCoins}).covered).toBe(true);
  }
 });
 test('명시적 Family 선택은 같은 상담에서 한 번 차감하고 재시도는 재사용한다',async()=>{
  const product=products.find(p=>p.featureKey==='yeongnyangi-saju-mackerel');
  const db=makeFakePaymentDb(),pass=activePass('family');pass.premiumUseCycleKey=pass.expiresAt.toISOString();
  const user=seedUser(db,pass);
  db.rows.push({_id:'a'.repeat(64),userId:USER,featureKey:product.featureKey,amountKRW:product.priceKRW,state:'CREATED',accessMethod:null,paymentClaimOrderId:'',chapters:[]});
  const body={featureKey:product.featureKey,requestId:'yn-'+ 'a'.repeat(64),paymentMode:'MEMBERSHIP_PASS'};
  const first=await postPassCheck(db,body),replay=await postPassCheck(db,body);
  expect(first.response.status).toBe(200);expect(first.payload.data.consume.accessMethod).toBe('FAMILY');
  expect(replay.response.status).toBe(200);expect(replay.payload.data.consume.idempotent).toBe(true);
  expect(user.profileSubscription.monthlySpendCoin).toBe(product.priceCoins);
 });
 test.each(['expired','exhausted'])('Family %s는 새 상담에 적용하지 않고 PG로 자동 청구하지 않는다',async reason=>{
  const product=products.find(p=>p.featureKey==='yeongnyangi-saju-mackerel');
  const db=makeFakePaymentDb(),pass=activePass('family',reason==='expired'?{expiresAt:new Date(0)}:{});
  pass.premiumUseCycleKey=pass.expiresAt.toISOString();pass.monthlySpendCoin=reason==='exhausted'?MONTHLY_PASS_LIMITS.family:0;
  const user=seedUser(db,pass),spent=pass.monthlySpendCoin;
  const result=await postPassCheck(db,{featureKey:product.featureKey,requestId:'yn-'+ 'b'.repeat(64),paymentMode:'MEMBERSHIP_PASS'});
  expect(result.response.status).toBe(402);expect(user.profileSubscription.monthlySpendCoin).toBe(spent);
 });
});


describe('영냥이 패밀리 실제 결제 라우트',()=>{
 const yeongnyangi=listProducts().filter(p=>p.featureKey.startsWith('yeongnyangi-'));
 const products=yeongnyangi.filter(p=>!p.featureKey.includes('-one-question-'));
 const oneQuestion=yeongnyangi.filter(p=>p.featureKey.includes('-one-question-'));
 const fusions=products.filter(p=>p.familyPassOnly);
 test('한 질문 상담 세 등급은 이용권으로 열리지 않고 차감도 없다',async()=>{
  expect(oneQuestion.map(p=>p.featureKey).sort()).toEqual(['core','deep','flow'].map(p=>'yeongnyangi-one-question-'+p));
  for(const product of oneQuestion){
   const db=makeFakePaymentDb();const id='d'.repeat(64);seedUser(db,activePass('family'));
   db.rows.push({_id:id,userId:USER,featureKey:product.featureKey,amountKRW:product.priceKRW,state:'CREATED',paymentId:null,accessMethod:null,paymentClaimOrderId:''});
   const result=await postPassCheck(db,{featureKey:product.featureKey,requestId:'yn-'+id,paymentMode:'MEMBERSHIP_PASS'});
   expect(result.response.status).not.toBe(200);expect(db.rows.find(r=>r._id===id).state).toBe('CREATED');
  }
 });
 test.each(products.map(p=>[p.featureKey,p]))('%s: prepares, funds, and replays exactly once',async(key,product)=>{
  const db=makeFakePaymentDb();const pass=activePass('family');const id='c'.repeat(64);
  seedUser(db,pass);db.rows.push({_id:id,userId:USER,featureKey:key,amountKRW:product.priceKRW,state:'CREATED',paymentId:null,accessMethod:null,paymentClaimOrderId:''});
  const body={featureKey:key,requestId:'yn-'+id,paymentMode:'MEMBERSHIP_PASS'};
  const first=await postPassCheck(db,body);expect(first.response.status).toBe(200);
  const row=db.rows.find(r=>r._id===id);expect(row.state).toBe('PAID');expect(row.accessMethod).toBe('FAMILY');expect(row.passEvidenceId).toBeTruthy();
  expect((await postPassCheck(db,body)).response.status).toBe(200);
  expect(db.rows.find(r=>String(r._id)===USER).profileSubscription.monthlySpendCoin).toBe(product.priceCoins);
 });
 test.each(['standard','premium','vvip'])('%s cannot fund a Family-only consultation',async tier=>{
  const db=makeFakePaymentDb(),product=fusions[0],id='d'.repeat(64);seedUser(db,activePass(tier));
  db.rows.push({_id:id,userId:USER,featureKey:product.featureKey,amountKRW:product.priceKRW,state:'CREATED',paymentId:null});
  expect((await postPassCheck(db,{featureKey:product.featureKey,requestId:'yn-'+id})).response.status).toBe(402);
  expect(db.rows.find(r=>r._id===id).state).toBe('CREATED');
 });
});


describe('영냥이 상담은 이용권 등급의 건당 상한을 따른다',()=>{
 const key=fish=>'yeongnyangi-saju-'+fish;
 const fund=async(tier,featureKey,extra={})=>{
  const db=makeFakePaymentDb(),product=listProducts().find(p=>p.featureKey===featureKey),id='1'.repeat(64),pass=activePass(tier,{passPolicyVersion:'flower-20261104',...extra});
  pass.premiumUseCycleKey=pass.expiresAt.toISOString();
  const user=seedUser(db,pass);
  db.rows.push({_id:id,userId:USER,featureKey,amountKRW:product.priceKRW,state:'CREATED',paymentId:null,accessMethod:null,paymentClaimOrderId:''});
  const body={featureKey,requestId:'yn-'+id,paymentMode:'MEMBERSHIP_PASS'};
  return {db,user,id,body,product,row:()=>db.rows.find(r=>r._id===id),result:await postPassCheck(db,body)};
 };
 test.each([
  ['premium',key('mackerel'),100,600],
  ['vvip',key('mackerel'),300,1200],
  ['vvip',key('tuna'),300,1200],
 ])('%s는 %s 상담을 차감하고 실제 등급으로 저장하며 재시도는 재차감하지 않는다',async(tier,featureKey,maxCoveredCoin,monthlyLimitCoin)=>{
  const f=await fund(tier,featureKey,{monthlyLimitCoin});
  expect(f.result.response.status).toBe(200);
  expect(f.row()).toMatchObject({state:'PAID',accessMethod:'FAMILY',passTier:tier,passMaxCoveredCoin:maxCoveredCoin,passMonthlyLimitCoin:monthlyLimitCoin});
  expect(f.user.profileSubscription.monthlySpendCoin).toBe(f.product.priceCoins);
  expect((await postPassCheck(f.db,f.body)).response.status).toBe(200);
  expect(f.user.profileSubscription.monthlySpendCoin).toBe(f.product.priceCoins);
 });
 test.each([
  ['standard',key('mackerel'),'PRICE_EXCEEDS_PASS_LIMIT'],
  ['premium',key('salmon'),'PRICE_EXCEEDS_PASS_LIMIT'],
  ['vvip','yeongnyangi-fusion-all','FAMILY_PASS_REQUIRED'],
  ['vvip','yeongnyangi-fusion-saju-ziwei','FAMILY_PASS_REQUIRED'],
 ])('%s는 %s를 거절하고 상담을 그대로 둔다',async(tier,featureKey,decisionReason)=>{
  const f=await fund(tier,featureKey,{monthlySpendCoin:0});
  expect(f.result.response.status).toBe(402);
  expect(f.result.payload.decisionReason).toBe(decisionReason);
  expect(f.row()).toMatchObject({state:'CREATED',accessMethod:null,paymentClaimOrderId:''});
  expect(f.user.profileSubscription.monthlySpendCoin).toBe(0);
 });
 test('구버전 구매자는 구매 때 정책의 건당 상한을 그대로 쓴다',async()=>{
  const fits=await fund('vvip',key('flounder'),{passPolicyVersion:'legacy'});
  expect(fits.result.response.status).toBe(200);
  expect(fits.row()).toMatchObject({passTier:'vvip',passMaxCoveredCoin:200});
  const over=await fund('vvip',key('tuna'),{passPolicyVersion:'legacy',monthlySpendCoin:0});
  expect(over.result.response.status).toBe(402);
  expect(over.row().state).toBe('CREATED');
 });
 test('한도를 다 쓴 일반 이용권은 차감 없이 402로 넘긴다',async()=>{
  const f=await fund('premium',key('mackerel'),{monthlyLimitCoin:600,monthlySpendCoin:600});
  expect(f.result.response.status).toBe(402);
  expect(f.result.payload.decisionReason).toBe('MONTHLY_PASS_LIMIT_EXCEEDED');
  expect(f.row().state).toBe('CREATED');
  expect(f.user.profileSubscription.monthlySpendCoin).toBe(600);
 });
});

test('영냥이 PASS 증빙 재시도는 재차감 없이 실제 등급으로 상담에 붙는다',async()=>{
 const {passUsageEvidenceId}=await import('../../worker/payments/passes.js');
 const db=makeFakePaymentDb(),product=listProducts().find(p=>p.featureKey==='yeongnyangi-saju-mackerel'),id='f'.repeat(64),requestId='yn-'+id;
 const pass=activePass('premium',{maxCoveredCoin:100,monthlyLimitCoin:600,passPolicyVersion:'v5',monthlySpendCoin:100});
 pass.premiumUseCycleKey=pass.expiresAt.toISOString();
 const user=seedUser(db,pass);
 db.rows.push({_id:id,userId:USER,featureKey:product.featureKey,amountKRW:product.priceKRW,state:'CREATED',paymentId:null,accessMethod:null,paymentClaimOrderId:''});
 db.rows.push({_id:passUsageEvidenceId(USER,product.featureKey,requestId),userId:USER,featureKey:product.featureKey,kind:'deduct',
  metadata:{requestId,accessMethod:'PASS',passTier:'premium',coinCost:product.priceCoins,passCycleKey:pass.premiumUseCycleKey,passBudgetCoin:600,passLimit:100,passPolicyVersion:'v5'}});
 const result=await postPassCheck(db,{featureKey:product.featureKey,requestId,paymentMode:'MEMBERSHIP_PASS'});
 expect(result.response.status).toBe(200);
 expect(user.profileSubscription.monthlySpendCoin).toBe(100);
 expect(db.rows.find(r=>r._id===id)).toMatchObject({state:'PAID',accessMethod:'FAMILY',passTier:'premium',passMonthlyLimitCoin:600,passMaxCoveredCoin:100});
});

test('영냥이 Family CAS conflict cannot report a paid consultation without a receipt',async()=>{
 const db=makeFakePaymentDb(),product=listProducts().find(p=>p.featureKey==='yeongnyangi-saju-mackerel'),id='e'.repeat(64);
 seedUser(db,activePass('family'));db.rows.push({_id:id,userId:USER,featureKey:product.featureKey,amountKRW:product.priceKRW,state:'CREATED',paymentId:null,accessMethod:null,paymentClaimOrderId:''});
 const write=db.findOneAndUpdate;db.findOneAndUpdate=async(Model,...args)=>Model.modelName==='User'?null:write(Model,...args);
 const result=await postPassCheck(db,{featureKey:product.featureKey,requestId:'yn-'+id});
 expect(result.response.status).toBe(402);expect(db.rows.find(r=>r._id===id).state).toBe('CREATED');
 expect(db.rows.find(r=>String(r._id)===USER).profileSubscription.monthlySpendCoin||0).toBe(0);
});
