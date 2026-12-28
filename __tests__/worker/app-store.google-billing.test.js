/**
 * @jest-environment node
 *
 * Google Play 결제 서버 경로(worker/routes/app-store.js)의 핵심 계약 가드.
 *
 * 앱 매출은 전부 이 라우트를 지난다. 여기가 무가드로 남아 있으면 회귀가
 * 실결제 사고(중복 지급·타인 토큰 선점·환불 미회수·자동 환불)로만 드러난다.
 * 이 파일이 못박는 계약:
 *
 *   - verify: Play 영수증 검증 → Payment 기록(impUid=google:<tokenSHA256>) →
 *     권한 반영 → 서버 acknowledge(3일 내 미처리 시 Google이 자동 환불).
 *   - 멱등: 같은 토큰 재전송은 재지급 없이 idempotent로 끝난다.
 *   - 탈취 방어: 남의 토큰(기존 Payment 소유자 불일치)은 409, launchBillingFlow에
 *     주입한 obfuscatedAccountId가 다른 계정이면 409.
 *   - PER_USE는 unlockedFeatures에 남기지 않는다(남기면 영구 해금으로 굳어
 *     두 번째 구매가 불가능해진다). UNLOCK만 영속된다.
 *   - restore는 영구 해금만 되살린다 — PER_USE를 되살리면 1회 결제가 영구 무료가 된다.
 *   - RTDN 환불(voided)은 재조회 없이 즉시 회수한다(소비된 구매는 조회가 실패할
 *     수 있다). 이용권 환불은 productType이 아니라 paymentType으로 판정한다.
 *
 * 가격표·레지스트리는 실물(worker/lib/app-store-pricing.js 등 순수 테이블)을
 * 그대로 쓰고, DB·인증·Google API만 목으로 대체한다.
 */
require('../fixtures/free-fortune-campaign-clock.cjs');

// 정적 import를 쓰면 이 파일이 ESM으로 파싱되어 jest 전역이 사라진다.
// 이 레포의 워커 테스트 관례(CJS 파일 + jest.unstable_mockModule + 동적 import)를 따른다.
const { createHash, generateKeyPairSync } = require("node:crypto");
const { STATIC_READING_PRICE_KEYS } = require("../fixtures/static-reading-price-keys.cjs");

const USER_ID = "64b000000000000000000001";

class FakeObjectId {
  constructor(id) { this.id = String(id); }
  toString() { return this.id; }
}

const mockConnectDb = jest.fn(async () => undefined);
jest.unstable_mockModule("../../worker/lib/db.js", () => ({
  isTransientMongoError: () => false,
  connectDb: mockConnectDb,
  mongoose: { Types: { ObjectId: FakeObjectId } },
}));

jest.unstable_mockModule("../../worker/lib/env.js", () => ({
  getEnv: (env, key) => (env && env[key] != null ? String(env[key]) : ""),
}));

const mockRequireAuth = jest.fn();
jest.unstable_mockModule("../../worker/lib/auth.js", () => ({
  requireAuth: mockRequireAuth,
}));

jest.unstable_mockModule("../../worker/lib/security/index.js", () => ({
  writeSecurityLog: jest.fn(async () => null),
}));

const mockPaymentFindOne = jest.fn();
const mockPaymentCreate = jest.fn();
const mockPaymentFind = jest.fn();
const mockPaymentFindByIdAndUpdate = jest.fn(async () => ({}));
// 회수 claim 은 "취소 아님 → 취소" 전이에 성공한 요청만 통과시킨다. 기본값은 성공(문서 반환),
// 재전송을 흉내낼 때는 null 을 돌려주면 된다.
const mockPaymentFindOneAndUpdate = jest.fn(() => ({ lean: async () => ({ _id: "pay-1" }) }));
const mockUserFindById = jest.fn();
const mockUserFindByIdAndUpdate = jest.fn();
// 출생 기반 해금 신원 해석기(실물)가 읽는 저장 프로필. beforeAll 에서 fixture 로 채운다.
let mockProfileCards = null;
jest.unstable_mockModule("../../worker/lib/models.js", () => ({
  CONTENT_ENTITLEMENT_SOURCES: { PAYMENT: "PAYMENT" },
  CONTENT_ENTITLEMENT_STATUSES: { ACTIVE: "ACTIVE", REFUNDED: "REFUNDED" },
  ProfileCard: { findOne: (...args) => mockProfileCards.findOne(...args) },
  Payment: {
    findOne: mockPaymentFindOne,
    create: mockPaymentCreate,
    find: mockPaymentFind,
    findByIdAndUpdate: mockPaymentFindByIdAndUpdate,
    findOneAndUpdate: mockPaymentFindOneAndUpdate,
  },
  User: {
    findById: mockUserFindById,
    findByIdAndUpdate: mockUserFindByIdAndUpdate,
    findOneAndUpdate: (filter, update, options) => mockUserFindByIdAndUpdate(filter._id, update, options),
  },
}));

// BIRTH 행 쓰기·회수는 content-unlocks 공용 함수가 맡는다 — 여기서는 호출 계약만 본다.
const mockGrantPermanentUnlock = jest.fn(async () => ({}));
const mockRevokePaymentContentAccess = jest.fn(async () => ({}));
const mockFindActivePaidContentUnlock = jest.fn(async () => null);
jest.unstable_mockModule("../../worker/lib/content-unlocks.js", () => ({
  findActivePaidContentUnlock: mockFindActivePaidContentUnlock,
  grantPermanentUnlock: mockGrantPermanentUnlock,
  revokePaymentContentAccess: mockRevokePaymentContentAccess,
}));

const mockIntentCreate = jest.fn(async (doc) => ({ _id: "64b000000000000000000002", ...doc }));
const mockIntentFindOne = jest.fn();
const mockIntentFindOneAndUpdate = jest.fn(async () => null);
jest.unstable_mockModule("../../worker/lib/app-store-models.js", () => ({
  AppPurchaseIntent: {
    create: mockIntentCreate,
    findOne: mockIntentFindOne,
    findOneAndUpdate: mockIntentFindOneAndUpdate,
  },
  APP_PURCHASE_INTENT_TTL_MS: 30 * 60 * 1000,
}));

// await 직접(then)과 .lean() 체인 양쪽으로 소비되는 mongoose 반환값 흉내.
function leanable(value) {
  return Object.assign(Promise.resolve(value), { lean: async () => value });
}

// Payment.find() 쿼리 빌더 흉내. select/sort/limit 은 순서와 무관하게 자기 자신을 돌려주므로
// 라우트가 체인 순서를 바꿔도(예: projection 추가) 이 mock 은 따라 깨지지 않는다.
function paymentFindChain(rows) {
  const chain = {
    select: () => chain,
    sort: () => chain,
    limit: () => chain,
    lean: async () => rows,
  };
  return chain;
}

function sha256Hex(value) {
  return createHash("sha256").update(String(value)).digest("hex");
}

let ENV;
let appStore;
let freeFortunePolicy;
let registry;
let billingRegistry;
let appPricing;
let perUse;   // { key, coin, tier } — 회당 결제 기능 (티어 SKU 등록 가격대)
let unlock;   // { key, coin, tier } — 영구 해금 기능
let freeKey;  // 앱 무료 통과(≤5코인) 기능
let identityLib;

// Google API fetch 목 상태 (테스트별로 조정)
let googlePurchasePayload;
let googlePurchaseStatus;
let acknowledgeCalls;

function pickFeatureKey(billingType, { excludeTierId } = {}) {
  for (const key of Object.keys(registry.FEATURE_KEY_PRICE_TABLE)) {
    if (freeFortunePolicy.isFreeFortuneFeatureKey(key)) continue;
    if (key === 'neo-education-career') continue; // web-only consent-bound checkout, never a Play SKU
    if (registry.getPaidFeatureBillingType(key) !== billingType) continue;
    const result = billingRegistry.getBillingFeaturePricing({ featureKey: key });
    if (!result?.ok || !result.pricing) continue;
    // A newly registered sale-off SKU must not replace this suite's sellable receipt fixture.
    if (!billingRegistry.assertFeatureEnabled(result.pricing).ok) continue;
    const coin = Math.floor(Number(result.pricing.coinPrice ?? result.pricing.cost ?? 0));
    if (!coin || appPricing.isAppFreeCoinPrice(coin)) continue;
    const tier = appPricing.resolveAppContentTier(coin);
    if (!tier) continue;
    if (excludeTierId && tier.productId === excludeTierId) continue;
    return { key, coin, tier };
  }
  throw new Error(`실물 레지스트리에서 ${billingType} 후보를 찾지 못했다.`);
}

function pickFreeFeatureKey() {
  for (const key of Object.keys(registry.FEATURE_KEY_PRICE_TABLE)) {
    const result = billingRegistry.getBillingFeaturePricing({ featureKey: key });
    if (!result?.ok || !result.pricing) continue;
    const coin = Math.floor(Number(result.pricing.coinPrice ?? result.pricing.cost ?? 0));
    if (appPricing.isAppFreeFeature(key, coin)) return key;
  }
  return null; // 무료 구간 기능이 사라지면 해당 테스트만 건너뛴다.
}

function postJson(path, body, headers = {}) {
  return new Request(`https://code-destiny.com/api/app-store${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body || {}),
  });
}

async function callRoute(request) {
  const response = await appStore.handleAppStoreRoutes(request, ENV);
  const payload = await response.json().catch(() => ({}));
  return { status: response.status, payload };
}

beforeAll(async () => {
  // 실제 pkcs8 키로 서비스 계정 JWT 서명 경로까지 그대로 태운다.
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  ENV = {
    GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({
      client_email: "svc@test.iam.gserviceaccount.com",
      private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
    }),
    GOOGLE_PLAY_PACKAGE_NAME: "com.codedestiny.app",
    GOOGLE_PLAY_RTDN_TOKEN: "rtdn-secret",
  };

  freeFortunePolicy = await import("../../lib/payment/free-fortune-policy.mjs");
  registry = await import("../../worker/lib/paid-feature-registry.js");
  billingRegistry = await import("../../worker/lib/billing-feature-registry.js");
  // 연이 한 질문은 판매 스위치와 상관없이 앱에서 살 수 없어야 하므로, 이 파일에서는 열린 상태로 둔다.
  jest.unstable_mockModule("../../worker/lib/billing-feature-registry.js", () => ({ ...billingRegistry,
    assertFeatureEnabled: (pricing, env) => String(pricing?.featureKey || "").startsWith("fortune-chat-one-question-") ? { ok: true } : billingRegistry.assertFeatureEnabled(pricing, env) }));
  appPricing = await import("../../worker/lib/app-store-pricing.js");
  appStore = await import("../../worker/routes/app-store.js");
  identityLib = await import("../../worker/lib/birth-scoped-unlock-identity.js");
  const fixture = await import("../fixtures/profile-card-model.mjs");
  mockProfileCards = fixture.profileCardModel([
    fixture.testCard("me", { userId: USER_ID }),
    fixture.testCard("partner", { userId: USER_ID, gender: "M", year: 1988 }),
    fixture.testCard("not-mine", { userId: fixture.OTHER_USER_ID }),
  ]);

  perUse = pickFeatureKey(registry.PAID_FEATURE_BILLING_TYPES.PER_USE, { excludeTierId: "cd_content_tier_13" });
  unlock = pickFeatureKey(registry.PAID_FEATURE_BILLING_TYPES.UNLOCK);
  freeKey = pickFreeFeatureKey();
});

beforeEach(() => {
  jest.clearAllMocks();
  googlePurchasePayload = { purchaseState: 0, acknowledgementState: 0, obfuscatedExternalAccountId: sha256Hex(`cd-account:${USER_ID}`) };
  googlePurchaseStatus = 200;
  acknowledgeCalls = [];

  global.fetch = jest.fn(async (url) => {
    const href = String(url);
    if (href.startsWith("https://oauth2.googleapis.com/token")) {
      return { ok: true, status: 200, json: async () => ({ access_token: "gp-access-token", expires_in: 3600 }) };
    }
    if (href.includes(":acknowledge")) {
      acknowledgeCalls.push(href);
      return { ok: true, status: 200, json: async () => ({}) };
    }
    if (href.includes("androidpublisher.googleapis.com")) {
      return {
        ok: googlePurchaseStatus === 200,
        status: googlePurchaseStatus,
        json: async () => googlePurchasePayload,
      };
    }
    throw new Error(`예상 밖 fetch: ${href}`);
  });

  mockRequireAuth.mockResolvedValue({ userId: USER_ID });
  mockPaymentFindOne.mockReturnValue({ lean: async () => null });
  mockPaymentCreate.mockImplementation(async (doc) => ({
    ...doc,
    _id: "pay-new",
    toObject() { return { ...doc, _id: "pay-new" }; },
  }));
  mockPaymentFind.mockReturnValue(paymentFindChain([]));
  mockUserFindById.mockReturnValue({ lean: async () => ({ points: 0, unlockedFeatures: [] }) });
  mockUserFindByIdAndUpdate.mockImplementation(() => leanable({
    points: 0,
    unlockedFeatures: [],
    profileSubscription: null,
  }));
  mockIntentFindOne.mockReturnValue({ sort: () => ({ lean: async () => null }) });
});

test("Family 현재 Play SKU는 검증 전 판매 준비 중으로 실패 폐쇄한다", async () => {
  const version=(await import("../../lib/payment/pass-policy.js")).CURRENT_PASS_POLICY_VERSION;
  const {status,payload}=await callRoute(new Request(`https://code-destiny.com/api/app-store/products?passTier=family&passPolicyVersion=${version}`));
  expect(status).toBe(503);
  expect(payload.code).toBe("APP_SKU_NOT_VERIFIED");
});

test.each(["intent", "verify"])("연이 한 질문 상담은 앱 구매 %s 를 만들지 않는다", async (step) => {
  const { status, payload } = await callRoute(postJson(`/google/${step}`, {
    featureKey: "fortune-chat-one-question-core", productId: "cd_payg_3000", requestId: "yeoni-one-question", purchaseToken: "yeoni-one-question",
  }));
  expect(status).toBe(409);
  expect(payload.code).toBe("APP_PRODUCT_UNAVAILABLE");
  expect(mockIntentCreate).not.toHaveBeenCalled();
  expect(mockPaymentCreate).not.toHaveBeenCalled();
  expect(global.fetch).not.toHaveBeenCalled();
});

// v5 SKU는 Play Console 등록 뒤 승인 목록에 오른다. 그때까지 결제 의도를 만들지 않는다.
test.each(["standard", "premium", "vvip"])("미승인 %s v5 이용권은 결제 의도를 만들지 않고 지급하지 않는다", async (tier) => {
  const { currentPassPlan } = await import("../../lib/payment/pass-policy.js");
  const plan = currentPassPlan(tier);
  const { status, payload } = await callRoute(postJson("/google/intent", {
    passTier: tier,
    productId: plan.appProductId,
    passPolicyVersion: plan.passPolicyVersion,
    requestId: `approved-pass-${tier}`,
  }));
  expect(status).toBe(409);
  expect(payload.code).toBe("PASS_SALE_NOT_READY");
  expect(mockIntentCreate).not.toHaveBeenCalled();
  expect(mockPaymentCreate).not.toHaveBeenCalled();
  expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
  expect(acknowledgeCalls).toHaveLength(0);
  expect(global.fetch).not.toHaveBeenCalled();
});

test.each(["standard", "premium", "vvip"])("%s 현재 이용권의 대기 결제는 지급·승인하지 않는다", async (tier) => {
  const { currentPassPlan } = await import("../../lib/payment/pass-policy.js");
  const plan = currentPassPlan(tier);
  googlePurchasePayload.purchaseState = 2;
  const { status, payload } = await callRoute(postJson("/google/verify", {
    passTier: tier, productId: plan.appProductId, purchaseToken: `pending-pass-${tier}`,
  }));
  expect(status).toBe(402);
  expect(payload.code).toBe("GOOGLE_PLAY_PURCHASE_NOT_PAID");
  expect(mockPaymentCreate).not.toHaveBeenCalled();
  expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
  expect(acknowledgeCalls).toHaveLength(0);
});

test.each(["standard", "premium", "vvip"])("%s 현재 이용권 검증 완료 구매는 현재 가격·이용 한도·기간 없음 정책을 보존한다", async (tier) => {
  const { currentPassPlan } = await import("../../lib/payment/pass-policy.js");
  const plan = currentPassPlan(tier);
  const before = Date.now();
  const { status, payload } = await callRoute(postJson("/google/verify", {
    passTier: tier, productId: plan.appProductId, purchaseToken: `paid-pass-${tier}`,
  }));
  expect(status).toBe(200);
  expect(mockPaymentCreate.mock.calls[0][0].paymentAmount).toBe(plan.wonPrice);
  const fields = mockUserFindByIdAndUpdate.mock.calls[0][1].$set;
  expect(fields["profileSubscription.passPolicyVersion"]).toBe(plan.passPolicyVersion);
  expect(fields["profileSubscription.monthlyLimitCoin"]).toBe(plan.monthlyLimitCoin);
  expect(fields["profileSubscription.expiresAt"].getTime() - before).toBeGreaterThan(3650 * 24 * 60 * 60 * 1000);
  expect(payload.data.appPurchase.shouldConsume).toBe(true);
});

describe("verify — 회당 결제(PER_USE)", () => {
  test.each([undefined, 1, 0])("스테이징 Play 검증은 테스트 영수증만 지급·승인한다 (purchaseType=%s)", async (purchaseType) => {
    const previousEnv = ENV;
    ENV = { ...ENV, APP_ENV: "staging" };
    googlePurchasePayload.purchaseType = purchaseType;
    try {
      const { status, payload } = await callRoute(postJson("/google/verify", {
        featureKey: perUse.key, productId: perUse.tier.productId,
        purchaseToken: "tok-staging", requestId: "staging-request",
      }));
      if (purchaseType === 0) {
        expect(status).toBe(200);
        expect(mockPaymentCreate).toHaveBeenCalledTimes(1);
        expect(acknowledgeCalls).toHaveLength(1);
      } else {
        expect(status).toBe(409);
        expect(payload.code).toBe("GOOGLE_PLAY_TEST_PURCHASE_REQUIRED");
        expect(mockPaymentCreate).not.toHaveBeenCalled();
        expect(acknowledgeCalls).toHaveLength(0);
      }
    } finally {
      ENV = previousEnv;
    }
  });

  test("영수증 검증 → 멱등키 Payment 기록 → 앱 확정가 → 서버 acknowledge → consume 지시", async () => {
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key,
      productId: perUse.tier.productId,
      purchaseToken: "tok-per-use-1",
      requestId: "req-1",
    }));

    expect(status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.data.idempotent).toBe(false);

    expect(mockPaymentCreate).toHaveBeenCalledTimes(1);
    const doc = mockPaymentCreate.mock.calls[0][0];
    expect(doc.impUid).toBe(`google:${sha256Hex("tok-per-use-1")}`);
    // 청구액은 웹가(코인×100)가 아니라 Play 등록 앱 확정가여야 정산 대조가 맞는다.
    expect(doc.paymentAmount).toBe(perUse.tier.amountKRW);
    expect(doc.pricingSnapshot.webAmountKRW).toBe(perUse.coin * 100);
    expect(doc.paymentMethod).toBe("GOOGLE_PLAY");
    expect(doc.status).toBe("success");

    // 3일 내 acknowledge 미처리 시 Google이 자동 환불한다 — 서버가 반드시 수행.
    expect(acknowledgeCalls).toHaveLength(1);
    expect(payload.data.payment.acknowledged).toBe(true);

    // 티어 SKU는 가격대 공유라 소비하지 않으면 같은 가격대 전체가 잠긴다.
    expect(payload.data.appPurchase.shouldConsume).toBe(true);

    // PER_USE는 영구 권한으로 굳히지 않는다(굳히면 재구매 불가).
    expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
  });

  test("확정한 회당 결제는 Play 후속 승인 오류가 나도 원래 상담으로 돌아간다", async () => {
    const playFetch = global.fetch.getMockImplementation();
    global.fetch.mockImplementation(async (url, options) => {
      if (!String(url).includes(":acknowledge")) return playFetch(url, options);
      return { ok: false, status: 503, json: async () => ({ error: { message: "unavailable" } }) };
    });
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const { status, payload } = await callRoute(postJson("/google/verify", {
        featureKey: perUse.key,
        productId: perUse.tier.productId,
        purchaseToken: "test-paid-token",
        requestId: "original-consultation",
      }));

      expect(status).toBe(200);
      expect(mockPaymentCreate).toHaveBeenCalledTimes(1);
      expect(payload.data.accessGrant).toMatchObject({
        requestId: "original-consultation",
        paymentMethod: "GOOGLE_PLAY",
        purchaseId: "pay-new",
      });
      expect(payload.data.payment.acknowledged).toBe(false);
      expect(payload.data.appPurchase.shouldConsume).toBe(true);
    } finally {
      warn.mockRestore();
    }
  });

  test("이미 acknowledge된 영수증에는 다시 acknowledge를 보내지 않는다", async () => {
    googlePurchasePayload.acknowledgementState = 1;
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key,
      productId: perUse.tier.productId,
      purchaseToken: "tok-per-use-2",
    }));
    expect(status).toBe(200);
    expect(acknowledgeCalls).toHaveLength(0);
    expect(payload.data.payment.acknowledged).toBe(true);
  });

  test.each([1, 2, undefined, null, "", false, "0", 3])("미확정·비정상 상태(%p)는 지급·승인하지 않는다", async (purchaseState) => {
    googlePurchasePayload = { purchaseState };
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key,
      productId: perUse.tier.productId,
      purchaseToken: "tok-pending",
    }));
    expect(status).toBe(402);
    expect(payload.code).toBe("GOOGLE_PLAY_PURCHASE_NOT_PAID");
    expect(mockPaymentCreate).not.toHaveBeenCalled();
    expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    expect(mockGrantPermanentUnlock).not.toHaveBeenCalled();
    expect(acknowledgeCalls).toHaveLength(0);
  });

  test("클라이언트가 보낸 productId가 서버 티어와 다르면 400 — 임의 상품 결제 차단", async () => {
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key,
      productId: "cd_content_tier_13",
      purchaseToken: "tok-mismatch",
    }));
    expect(status).toBe(400);
    expect(payload.code).toBe("APP_STORE_PRODUCT_MISMATCH");
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe("verify — 영구 해금(UNLOCK)과 이용권", () => {
  test("UNLOCK 구매는 unlockedFeatures/paidFeatures에 영속된다", async () => {
    const { status } = await callRoute(postJson("/google/verify", {
      featureKey: unlock.key,
      productId: unlock.tier.productId,
      purchaseToken: "tok-unlock-1",
    }));
    expect(status).toBe(200);
    expect(mockUserFindByIdAndUpdate).toHaveBeenCalledTimes(1);
    const update = mockUserFindByIdAndUpdate.mock.calls[0][1];
    expect(update.$addToSet.unlockedFeatures).toBe(unlock.key);
    expect(update.$addToSet.paidFeatures).toBe(unlock.key);
  });

  test("이용권(standard) 구매는 profileSubscription을 기간 없는 활성으로 세팅한다", async () => {
    const before = Date.now();
    const { status, payload } = await callRoute(postJson("/google/verify", {
      passTier: "standard",
      productId: "cd_pass_standard_30d",
      purchaseToken: "tok-pass-1",
    }));
    expect(status).toBe(200);

    // 청구액은 앱 이용권 테이블(앱가 = 웹가)에서 온다 — 숫자를 박으면 가격 개정 때 여기가 먼저 거짓이 된다.
    const doc = mockPaymentCreate.mock.calls[0][0];
    expect(doc.paymentAmount).toBe(appPricing.resolveAppPassProduct("standard").amountKRW);
    expect(doc.paymentType).toBe("membership_pass");
    expect(doc.paymentMethod).toBe("GOOGLE_PLAY");

    // 이용권 판정(normalizeHoneyPassEntitlement)은 passTier + expiresAt 만으로 활성을 정한다.
    const update = mockUserFindByIdAndUpdate.mock.calls[0][1];
    expect(update.$set["profileSubscription.tier"]).toBe("standard");
    expect(update.$set["profileSubscription.passTier"]).toBe("standard");
    expect(update.$set["profileSubscription.productType"]).toBe("membership_pass");
    expect(update.$set["profileSubscription.paymentMethod"]).toBe("GOOGLE_PLAY");
    const expiresAt = update.$set["profileSubscription.expiresAt"];
    // 2026-10-11 기간 없음 — 한도 소진으로만 끝난다(profile-limits.js PASS_OPEN_ENDED_MS).
    expect(expiresAt.getTime() - before).toBeGreaterThan(3650 * 24 * 60 * 60 * 1000);

    // 이용권도 inapp이므로 소비 대상이다(소비 안 하면 같은 상품 재구매가 막힌다).
    expect(payload.data.appPurchase.shouldConsume).toBe(true);
  });

  /* 예전에는 expiresAt 을 now+30일로 **덮어썼다** — 한도도 1회분 그대로였다. 웹 카드 결제
     (profile-limits.js computePassExpiry · buildPassCycleFields)와 같은 규칙으로 맞춘다. */
  test("🔴 활성 중 재구매: 기간 없는 이용권으로 바뀌고 월 한도가 쌓인다", async () => {
    const { MONTHLY_PASS_LIMITS } = await import("../../worker/lib/profile-limits.js");
    const priorExpiresAt = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    mockUserFindById.mockReturnValue({
      lean: async () => ({
        points: 0,
        unlockedFeatures: [],
        profileSubscription: {
          tier: "standard",
          passTier: "standard",
          expiresAt: priorExpiresAt,
          premiumUseCycleKey: priorExpiresAt.toISOString(),
          monthlySpendCoin: 100,
          lastPassOrderId: "google:other-token-hash",
        },
      }),
    });

    const { status } = await callRoute(postJson("/google/verify", {
      passTier: "standard",
      productId: "cd_pass_standard_30d",
      purchaseToken: "tok-pass-extend",
    }));
    expect(status).toBe(200);

    const set = mockUserFindByIdAndUpdate.mock.calls[0][1].$set;
    expect(set["profileSubscription.expiresAt"].getTime() - Date.now()).toBeGreaterThan(3650 * 24 * 60 * 60 * 1000);
    expect(set["profileSubscription.monthlyLimitCoin"]).toBe(MONTHLY_PASS_LIMITS.standard * 2);
    // 이미 쓴 금액은 연장으로 지워지지 않는다(지우면 사용자가 한 달치를 공짜로 더 얻는다).
    expect(set["profileSubscription.monthlySpendCoin"]).toBe(100);
  });

  test("🔴 소진 중 구매는 환불 때 되돌릴 이전 이용권을 함께 적는다", async () => {
    const { MONTHLY_PASS_LIMITS } = await import("../../worker/lib/profile-limits.js");
    const priorExpiresAt = new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000);
    mockUserFindById.mockReturnValue({
      lean: async () => ({
        points: 0,
        unlockedFeatures: [],
        profileSubscription: {
          tier: "standard",
          passTier: "standard",
          expiresAt: priorExpiresAt,
          premiumUseCycleKey: priorExpiresAt.toISOString(),
          monthlySpendCoin: MONTHLY_PASS_LIMITS.standard,
          lastPassOrderId: "google:other-token-hash",
        },
      }),
    });

    const { status } = await callRoute(postJson("/google/verify", {
      passTier: "standard",
      productId: "cd_pass_standard_30d",
      purchaseToken: "tok-pass-after-exhaust",
    }));
    expect(status).toBe(200);

    const set = mockUserFindByIdAndUpdate.mock.calls[0][1].$set;
    expect(set["profileSubscription.monthlySpendCoin"]).toBe(0);
    expect(set["profileSubscription.exhaustedPassRestore"]).toMatchObject({
      tier: "standard", expiresAt: priorExpiresAt, lastPassOrderId: "google:other-token-hash",
    });
  });

  test("🔴 같은 purchaseToken 재검증은 기간·한도를 다시 쌓지 않는다", async () => {
    const priorExpiresAt = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    mockUserFindById.mockReturnValue({
      lean: async () => ({
        points: 0,
        unlockedFeatures: [],
        profileSubscription: {
          tier: "standard",
          passTier: "standard",
          expiresAt: priorExpiresAt,
          premiumUseCycleKey: priorExpiresAt.toISOString(),
          monthlySpendCoin: 100,
          lastPassOrderId: `google:${sha256Hex("tok-pass-replay")}`,
        },
      }),
    });

    const { status } = await callRoute(postJson("/google/verify", {
      passTier: "standard",
      productId: "cd_pass_standard_30d",
      purchaseToken: "tok-pass-replay",
    }));
    expect(status).toBe(200);
    expect(mockUserFindByIdAndUpdate.mock.calls[0][1].$set).toBeUndefined();
  });
});

describe("verify — 멱등·탈취 방어", () => {
  test("같은 토큰 재전송은 재지급 없이 idempotent로 끝난다", async () => {
    mockPaymentFindOne.mockReturnValue({
      lean: async () => ({
        _id: "pay-existing",
        userId: USER_ID,
        featureKey: perUse.key,
        productId: perUse.tier.productId,
        merchantUid: "m-1",
      }),
    });
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key,
      productId: perUse.tier.productId,
      purchaseToken: "tok-replay-same-user",
    }));
    expect(status).toBe(200);
    expect(payload.data.idempotent).toBe(true);
    expect(mockPaymentCreate).not.toHaveBeenCalled();
  });

  test("다른 계정이 이미 쓴 토큰은 409 REPLAY로 차단한다", async () => {
    mockPaymentFindOne.mockReturnValue({
      lean: async () => ({
        _id: "pay-existing",
        userId: "64b000000000000000000999",
        featureKey: perUse.key,
        productId: perUse.tier.productId,
      }),
    });
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key,
      productId: perUse.tier.productId,
      purchaseToken: "tok-stolen",
    }));
    expect(status).toBe(409);
    expect(payload.code).toBe("GOOGLE_PLAY_PURCHASE_TOKEN_REPLAY");
    expect(mockPaymentCreate).not.toHaveBeenCalled();
  });

  test("obfuscatedAccountId가 다른 계정이면 409 — 첫 선점 자체를 막는다", async () => {
    googlePurchasePayload = {
      purchaseState: 0,
      acknowledgementState: 0,
      obfuscatedExternalAccountId: "someone-elses-account-hash",
    };
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key,
      productId: perUse.tier.productId,
      purchaseToken: "tok-foreign-account",
    }));
    expect(status).toBe(409);
    expect(payload.code).toBe("GOOGLE_PLAY_PURCHASE_ACCOUNT_MISMATCH");
    expect(mockPaymentCreate).not.toHaveBeenCalled();
  });

  test("obfuscatedAccountId가 본인 해시면 통과한다", async () => {
    googlePurchasePayload = {
      purchaseState: 0,
      acknowledgementState: 0,
      obfuscatedExternalAccountId: await appStore.obfuscatedAccountIdForUser(USER_ID),
    };
    const { status } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key,
      productId: perUse.tier.productId,
      purchaseToken: "tok-own-account",
    }));
    expect(status).toBe(200);
  });
});

describe("restore — 복원 범위", () => {
  test("영구 해금만 되살리고 회당 결제는 복원하지 않는다", async () => {
    mockPaymentFind.mockReturnValue(paymentFindChain([
      { _id: "p1", featureKey: unlock.key, productId: unlock.tier.productId, createdAt: new Date() },
      { _id: "p2", featureKey: perUse.key, productId: perUse.tier.productId, createdAt: new Date() },
    ]));
    const { status, payload } = await callRoute(postJson("/google/restore", {}));
    expect(status).toBe(200);
    expect(payload.data.restoredFeatures).toContain(unlock.key);
    expect(payload.data.restoredFeatures).not.toContain(perUse.key);

    expect(mockUserFindByIdAndUpdate).toHaveBeenCalledTimes(1);
    const update = mockUserFindByIdAndUpdate.mock.calls[0][1];
    expect(update.$addToSet.unlockedFeatures.$each).toEqual([unlock.key]);
  });
});

describe("rtdn — 환불 회수", () => {
  function rtdnRequest(notification, { token = "rtdn-secret" } = {}) {
    const data = Buffer.from(JSON.stringify(notification)).toString("base64");
    const query = token ? `?token=${encodeURIComponent(token)}` : "";
    return postJson(`/google/rtdn${query}`, { message: { data } });
  }

  test.each([
    [200, 0, 200, true],
    [200, 1, 200, false],
    [404, null, 200, false],
    [410, null, 200, false],
    [401, null, 502, null],
    [403, null, 502, null],
    [429, null, 502, null],
    [500, null, 502, null],
  ])("Play 조회 HTTP %i 상태 %s: RTDN HTTP %i, 권한 활성 %s", async (googleStatus, purchaseState, expectedStatus, active) => {
    googlePurchaseStatus = googleStatus;
    googlePurchasePayload = { purchaseState };
    mockPaymentFindOne.mockReturnValue(leanable({
      _id: "pay-rtdn-lookup",
      userId: USER_ID,
      featureKey: unlock.key,
      productId: unlock.tier.productId,
      paymentType: "digital_content",
    }));
    const { status, payload } = await callRoute(rtdnRequest({
      packageName: "com.codedestiny.app",
      oneTimeProductNotification: { purchaseToken: "tok-rtdn-lookup", sku: unlock.tier.productId, notificationType: 2 },
    }));
    expect(status).toBe(expectedStatus);
    if (active === null) {
      expect(payload.code).toBe("GOOGLE_PLAY_RTDN_RETRY");
      expect(mockPaymentFindOneAndUpdate).not.toHaveBeenCalled();
      expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
      expect(mockRevokePaymentContentAccess).not.toHaveBeenCalled();
    } else {
      expect(payload.data.active).toBe(active);
      expect(mockPaymentFindOneAndUpdate).toHaveBeenCalledTimes(active ? 0 : 1);
    }
  });

  test("voided(환불 확정)는 재조회 없이 즉시 회수한다 — 콘텐츠 결제", async () => {
    mockPaymentFindOne.mockReturnValue({
      lean: async () => ({
        _id: "pay-refunded",
        userId: USER_ID,
        featureKey: unlock.key,
        productId: unlock.tier.productId,
        paymentType: "digital_content",
      }),
    });
    const { status, payload } = await callRoute(rtdnRequest({
      packageName: "com.codedestiny.app",
      voidedPurchaseNotification: { purchaseToken: "tok-unlock-1", orderId: "GPA.1", productType: 1 },
    }));
    expect(status).toBe(200);
    expect(payload.data.voided).toBe(true);

    // Google 재조회 없이(androidpublisher 호출 0회) 곧바로 회수한다.
    const publisherCalls = global.fetch.mock.calls.filter(([url]) => String(url).includes("androidpublisher"));
    expect(publisherCalls).toHaveLength(0);

    // 회수는 "취소 아님 → 취소" CAS 로 claim 한다(중복 수신 방지).
    const [claimFilter, paymentUpdate] = mockPaymentFindOneAndUpdate.mock.calls[0];
    expect(claimFilter.status).toEqual({ $ne: "cancelled" });
    expect(paymentUpdate.$set.status).toBe("cancelled");
    const userUpdate = mockUserFindByIdAndUpdate.mock.calls[0][1];
    expect(userUpdate.$pull.unlockedFeatures).toBe(unlock.key);
    // 출생 기반 키는 BIRTH 행이 해금 근거다 — 계정 배열만 빼면 환불 뒤에도 열린 채로 남는다.
    expect(mockRevokePaymentContentAccess).toHaveBeenCalledTimes(1);
    expect(mockRevokePaymentContentAccess.mock.calls[0][0]).toMatchObject({
      payment: expect.objectContaining({ _id: "pay-refunded" }),
      revokedStatus: "REFUNDED",
    });
  });

  test("🔴 같은 voided 알림이 재전송돼도 회수를 두 번 돌리지 않는다", async () => {
    /* RTDN 에는 이벤트 중복 방지 테이블이 없어 Google 이 같은 알림을 다시 보낼 수 있다.
       $pull 자체는 멱등이라 무해해 보이지만, 그 사이 사용자가 **재구매**했다면 재전송이
       방금 다시 산 권한을 도로 뺏는다(재구매는 새 purchaseToken → 다른 Payment 문서를
       만들지만, 회수는 옛 Payment 의 featureKey 로 $pull 하기 때문이다). */
    mockPaymentFindOne.mockReturnValue({
      lean: async () => ({
        _id: "pay-refunded",
        userId: USER_ID,
        featureKey: unlock.key,
        productId: unlock.tier.productId,
        paymentType: "digital_content",
      }),
    });
    // 이미 취소된 주문이라 claim 이 실패한다(CAS 가 null 을 돌려준다).
    mockPaymentFindOneAndUpdate.mockReturnValueOnce({ lean: async () => null });

    const { status, payload } = await callRoute(rtdnRequest({
      packageName: "com.codedestiny.app",
      voidedPurchaseNotification: { purchaseToken: "tok-unlock-1", orderId: "GPA.1", productType: 1 },
    }));

    // Google 에는 정상 ack 한다 — 실패로 답하면 재전송이 무한히 이어진다.
    expect(status).toBe(200);
    expect(payload.data.voided).toBe(true);
    // 🔴 핵심: 사용자 문서를 건드리지 않는다.
    expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
  });

  test("이용권 환불은 paymentType으로 판정해 구독 상태도 끊는다", async () => {
    mockPaymentFindOne.mockReturnValue({
      lean: async () => ({
        _id: "pay-pass",
        userId: USER_ID,
        featureKey: "app-pass-standard",
        productId: "cd_pass_standard_30d",
        paymentType: "membership_pass",
      }),
    });
    const { status } = await callRoute(rtdnRequest({
      packageName: "com.codedestiny.app",
      // inapp 이용권 환불 — productType은 subs가 아니다. paymentType이 판정 기준.
      voidedPurchaseNotification: { purchaseToken: "tok-pass-1", orderId: "GPA.2", productType: 1 },
    }));
    expect(status).toBe(200);
    const userUpdate = mockUserFindByIdAndUpdate.mock.calls[0][1];
    // 취소 표시는 스키마에 선언된 lastBillingStatus 로만 남긴다. 예전에는 status/
    // subscriptionStatus/membershipStatus 도 함께 $set 했지만 셋 다 userSchema 에 없어
    // mongoose strict 가 조용히 버렸다(프로덕션 실측 0건) — 저장되지 않는 값을 단언하고 있었다.
    expect(userUpdate.$set["profileSubscription.lastBillingStatus"]).toBe("cancelled");
    expect(userUpdate.$set["profileSubscription.subscriptionStatus"]).toBeUndefined();
  });

  test("토큰이 틀리면 401, 미설정이면 503으로 닫힌다", async () => {
    const wrong = await callRoute(rtdnRequest({ testNotification: {} }, { token: "wrong" }));
    expect(wrong.status).toBe(401);
    expect(wrong.payload.code).toBe("GOOGLE_PLAY_RTDN_UNAUTHORIZED");

    const savedEnv = ENV;
    ENV = { ...ENV, GOOGLE_PLAY_RTDN_TOKEN: "" };
    const disabled = await callRoute(rtdnRequest({ testNotification: {} }));
    ENV = savedEnv;
    expect(disabled.status).toBe(503);
    expect(disabled.payload.code).toBe("GOOGLE_PLAY_RTDN_DISABLED");
  });

  test("Play Console 테스트 알림은 200으로 ack한다", async () => {
    const { status, payload } = await callRoute(rtdnRequest({ testNotification: { version: "1.0" } }));
    expect(status).toBe(200);
    expect(payload.data.test).toBe(true);
  });
});

describe("free-grant — 앱 무료 구간", () => {
  test("5코인 이하 기능만 무료로 통과시킨다", async () => {
    if (!freeKey) return; // 무료 구간 기능이 레지스트리에서 사라지면 계약 자체가 소멸한 것.
    const { status, payload } = await callRoute(postJson("/free-grant", {
      featureKey: freeKey,
      requestId: "free-req-1",
    }));
    expect(status).toBe(200);
    expect(payload.data.freeInApp).toBe(true);
    expect(payload.data.accessGrant.paymentMethod).toBe("FREE_IN_APP");
    // 결제가 없으니 Payment 기록도 남기지 않는다.
    expect(mockPaymentCreate).not.toHaveBeenCalled();
  });

  test("유료 상품을 free-grant로 우회하려 하면 400", async () => {
    const { status, payload } = await callRoute(postJson("/free-grant", {
      featureKey: perUse.key,
    }));
    expect(status).toBe(400);
    expect(payload.code).toBe("APP_STORE_PRODUCT_NOT_FREE");
  });
});

describe("intent — 결제 의도 기록", () => {
  const originalIntentId = "64b000000000000000000101";

  test("편의점 지연 완료는 최신 의도가 아닌 영수증에 묶인 원래 상담을 복구한다", async () => {
    googlePurchasePayload.obfuscatedExternalProfileId = `cd-intent:${originalIntentId}`;
    mockIntentFindOne.mockImplementation((query) => ({ sort: () => ({ lean: async () => (
      String(query._id) === originalIntentId
        ? { _id: originalIntentId, status: "OPEN", featureKey: "dream-psycho-analysis", requestId: "original-request", profileId: "me" }
        : { featureKey: "yeongnyangi-saju-mackerel", requestId: "newer-request" }
    ) }) }));
    const { payload } = await callRoute(postJson("/google/restore", {
      purchases: [{ productId: "cd_content_tier_02", purchaseToken: "late-cash", requestId: "untrusted-request", reportId: "unrelated-report", reportSessionId: "unrelated-session" }],
    }));
    expect(payload.data.failedPurchases).toEqual([]);
    expect(mockPaymentCreate.mock.calls[0][0]).toMatchObject({ featureKey: "dream-psycho-analysis", requestId: "original-request" });
    expect(mockPaymentCreate.mock.calls[0][0]).toMatchObject({ reportId: "", sessionId: "" });
    expect(String(mockIntentFindOneAndUpdate.mock.calls[0][0]._id)).toBe(originalIntentId);
  });

  test("verify 응답도 요청 본문 대신 원래 주문의 리포트와 세션에 연결한다", async () => {
    googlePurchasePayload.obfuscatedExternalProfileId = `cd-intent:${originalIntentId}`;
    mockIntentFindOne.mockReturnValue({ sort: () => ({ lean: async () => ({
      _id: originalIntentId, status: "OPEN", featureKey: perUse.key, productId: perUse.tier.productId,
      requestId: "original-request", reportId: "original-report", sessionId: "original-session",
    }) }) });
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key, productId: perUse.tier.productId, purchaseToken: "late-verify",
      requestId: "another-request", reportId: "another-report", sessionId: "another-session",
    }));
    expect(status).toBe(200);
    expect(payload.data.accessGrant).toMatchObject({ requestId: "original-request", reportId: "original-report", sessionId: "original-session" });
  });

  test("원래 구매 의도가 없으면 다른 상담으로 추측 지급하지 않는다", async () => {
    googlePurchasePayload.obfuscatedExternalProfileId = `cd-intent:${originalIntentId}`;
    const { payload } = await callRoute(postJson("/google/restore", {
      purchases: [{ productId: perUse.tier.productId, purchaseToken: "late-missing-intent" }],
    }));
    expect(payload.data.failedPurchases[0].code).toBe("APP_STORE_INTENT_NOT_FOUND");
    expect(mockPaymentCreate).not.toHaveBeenCalled();
    expect(acknowledgeCalls).toHaveLength(0);
  });

  test("이미 기록된 주문은 임시 의도가 만료돼도 원래 상담으로 복구한다", async () => {
    googlePurchasePayload.obfuscatedExternalProfileId = `cd-intent:${originalIntentId}`;
    mockPaymentFindOne.mockReturnValue({ lean: async () => ({
      _id: "pay-recorded", userId: USER_ID, status: "success",
      featureKey: perUse.key, productId: perUse.tier.productId, requestId: "original-saved-request",
    }) });
    const { payload } = await callRoute(postJson("/google/restore", {
      purchases: [{ productId: perUse.tier.productId, purchaseToken: "already-recorded" }],
    }));
    expect(payload.data.failedPurchases).toEqual([]);
    expect(payload.data.purchases[0].featureKey).toBe(perUse.key);
    expect(mockPaymentCreate).not.toHaveBeenCalled();
    expect(mockIntentFindOneAndUpdate).not.toHaveBeenCalled();
  });

  test("연결 증거 없는 구형 미기록 영수증은 클라이언트 기능명이나 최신 의도로 지급하지 않는다", async () => {
    mockIntentFindOne.mockReturnValue({ sort: () => ({ lean: async () => ({
      featureKey: perUse.key, requestId: "unrelated-newer-request",
    }) }) });
    const { payload } = await callRoute(postJson("/google/restore", {
      purchases: [{ productId: perUse.tier.productId, purchaseToken: "legacy-unmatched", featureKey: perUse.key }],
    }));
    expect(payload.data.failedPurchases[0].code).toBe("APP_STORE_INTENT_NOT_FOUND");
    expect(mockPaymentCreate).not.toHaveBeenCalled();
    expect(acknowledgeCalls).toHaveLength(0);
  });

  test("대기 영수증을 restore해도 의도 확정·지급·승인하지 않는다", async () => {
    googlePurchasePayload.purchaseState = 2;
    const { payload } = await callRoute(postJson("/google/restore", {
      purchases: [{ productId: perUse.tier.productId, purchaseToken: "cash-pending" }],
    }));
    expect(payload.data.failedPurchases[0].code).toBe("GOOGLE_PLAY_PURCHASE_NOT_PAID");
    expect(mockPaymentCreate).not.toHaveBeenCalled();
    expect(mockIntentFindOneAndUpdate).not.toHaveBeenCalled();
    expect(acknowledgeCalls).toHaveLength(0);
  });

  test("계정 식별자가 없는 미등록 영수증의 최초 선점을 막는다", async () => {
    googlePurchasePayload.obfuscatedExternalAccountId = "";
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key, productId: perUse.tier.productId, purchaseToken: "unowned-legacy",
    }));
    expect(status).toBe(409);
    expect(payload.code).toBe("GOOGLE_PLAY_PURCHASE_ACCOUNT_UNVERIFIED");
    expect(mockPaymentCreate).not.toHaveBeenCalled();
    expect(acknowledgeCalls).toHaveLength(0);
  });

  test("기존 소유자의 구형 영수증은 계정 식별자가 없어도 재구매 없이 인정한다", async () => {
    googlePurchasePayload.obfuscatedExternalAccountId = "";
    mockPaymentFindOne.mockReturnValue({ lean: async () => ({
      _id: "legacy-pay", userId: USER_ID, featureKey: perUse.key, productId: perUse.tier.productId, status: "success", requestId: "legacy-request",
    }) });
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key, productId: perUse.tier.productId, purchaseToken: "owned-legacy",
    }));
    expect(status).toBe(200);
    expect(payload.data.idempotent).toBe(true);
    expect(mockPaymentCreate).not.toHaveBeenCalled();
  });

  test("환불 기록은 Google 상태 반영이 늦어도 재지급하지 않는다", async () => {
    mockPaymentFindOne.mockReturnValue({ lean: async () => ({
      _id: "refunded-pay", userId: USER_ID, featureKey: unlock.key, productId: unlock.tier.productId, status: "cancelled",
    }) });
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: unlock.key, productId: unlock.tier.productId, purchaseToken: "refunded-token",
    }));
    expect(status).toBe(409);
    expect(payload.code).toBe("GOOGLE_PLAY_PURCHASE_REVOKED");
    expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    expect(mockGrantPermanentUnlock).not.toHaveBeenCalled();
    expect(acknowledgeCalls).toHaveLength(0);
  });

  test("다른 앱 패키지의 영수증은 조회 전에 거부한다", async () => {
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: perUse.key, productId: perUse.tier.productId, purchaseToken: "wrong-package", packageName: "another.app",
    }));
    expect(status).toBe(400);
    expect(payload.code).toBe("GOOGLE_PLAY_PACKAGE_MISMATCH");
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test("고등어 상담(50코인, ₩5,000 SKU)은 무료 지급으로 우회할 수 없다", async () => {
    const { status, payload } = await callRoute(postJson("/free-grant", {
      featureKey: "yeongnyangi-saju-mackerel", requestId: "yn-" + "a".repeat(64),
    }));
    expect(status).toBe(400);
    expect(payload.code).toBe("APP_STORE_PRODUCT_NOT_FREE");
    expect(mockPaymentCreate).not.toHaveBeenCalled();
  });

  // 복구는 현재 서버 가격과 일치하는 SKU로만 원래 상담 ID를 이어 간다.
  test("앱 종료 뒤 영수증 복구가 서버 의도의 상담 ID를 보존한다", async () => {
    googlePurchasePayload.obfuscatedExternalProfileId = `cd-intent:${originalIntentId}`;
    const requestId = "dream-" + "a".repeat(32);
    mockIntentFindOne.mockReturnValue({ sort: () => ({ lean: async () => ({
      featureKey: "dream-psycho-analysis", requestId, profileId: "saved-profile",
    }) }) });
    const { status, payload } = await callRoute(postJson("/google/restore", {
      purchases: [{ productId: "cd_content_tier_02", purchaseToken: "orphan-yn", orderId: "GPA.test" }],
    }));
    expect(status).toBe(200);
    expect(payload.data.failedPurchases).toEqual([]);
    expect(mockPaymentCreate.mock.calls[0][0].requestId).toBe(requestId);
    expect(mockPaymentCreate.mock.calls[0][0].pricingSnapshot.requestId).toBe(requestId);
    expect(payload.data.purchases[0].shouldConsume).toBe(true);
  });

  test("신규 SKU가 생긴 영냥이 연어 복구는 현재 15,000원 티어로 지급한다", async () => {
    googlePurchasePayload.obfuscatedExternalProfileId = `cd-intent:${originalIntentId}`;
    mockIntentFindOne.mockReturnValue({ sort: () => ({ lean: async () => ({
      featureKey: "yeongnyangi-saju-salmon", requestId: "yn-" + "a".repeat(64), profileId: "saved-profile",
    }) }) });
    const { status, payload } = await callRoute(postJson("/google/restore", {
      purchases: [{ productId: "cd_content_tier_16", purchaseToken: "orphan-yn", orderId: "GPA.test" }],
    }));
    expect(status).toBe(200);
    expect(payload.data.failedPurchases).toEqual([]);
    expect(payload.data.purchases[0]).toMatchObject({ productId: "cd_content_tier_16", shouldConsume: true });
    expect(mockPaymentCreate).toHaveBeenCalledTimes(1);
  });

  // 2026-10-11 앱의 모든 현행 가격대는 검증된 SKU를 쓰고, 1,000원 유료 기능만 무료 판정에서 제외한다.
  const APP_LOW_PRICE_KEYS = ["rpt_specialCharmCard", "rpt_skillTreeCard", "fun.quantumLotto.ritualReport", "profile-card-manage"];
  const RETIRED_SALE_KEYS = ["ziwei-island-deep-report", "ziwei-island-palace-consult", "tarot-myeongri-three-card", "compat-saju-compatibility"];
  const APP_REGISTERED_KEYS = [...STATIC_READING_PRICE_KEYS, ...APP_LOW_PRICE_KEYS].filter(key => !RETIRED_SALE_KEYS.includes(key));
  test.each(RETIRED_SALE_KEYS)("판매 종료된 %s 는 앱 구매 의도와 무료 해금을 생성하지 않는다", async (featureKey) => {
    if(freeFortunePolicy.isFreeFortuneFeatureKey(featureKey)){await assertPublicNewAcquisition(featureKey);return;}

    expect(registry.FEATURE_KEY_PRICE_TABLE[featureKey].saleEnabled).toBe(false);
    for (const path of ["/free-grant", "/google/intent"]) {
      const { status, payload } = await callRoute(postJson(path, { featureKey, profileId: "me", requestId: "retired-island" }));
      expect(status).toBe(409);
      expect(payload.code).toBe("PRODUCT_SALE_DISABLED");
    }
    expect(mockIntentCreate).not.toHaveBeenCalled();
    expect(mockPaymentCreate).not.toHaveBeenCalled();
  });
  test("음악은 10코인 무료, 천원 운세와 프로필 관리는 tier_15 유료", () => {
    expect(appPricing.isAppFreeFeature("music-track-fixture", 10)).toBe(true);
    expect([...appPricing.APP_PAID_LOW_PRICE_FEATURE_KEYS].sort()).toEqual([...APP_LOW_PRICE_KEYS].sort());
    for (const featureKey of APP_LOW_PRICE_KEYS) {
      expect(appPricing.isAppFreeFeature(featureKey, 10)).toBe(false);
      expect(appPricing.resolveAppContentTier(10)?.productId).toBe("cd_content_tier_15");
    }
  });
  test.each(APP_REGISTERED_KEYS)("유료 콘텐츠 %s 는 앱 무료 통과 없이 등록된 가격 티어를 사용한다", async (featureKey) => {
    // 2026-11-12 C1: 별칭 키(예: stonehengeRunes)는 가격표가 무료 전환 키(stonehenge-runes-triad)로 풀리므로 무료 신규 취득으로 본다.
    const resolvedPricingKey = billingRegistry.getBillingFeaturePricing({ featureKey })?.pricing?.featureKey;
    if(freeFortunePolicy.isFreeFortuneFeatureKey(featureKey)||freeFortunePolicy.isFreeFortuneFeatureKey(resolvedPricingKey)){await assertPublicNewAcquisition(featureKey);return;}

    const expected = registry.FEATURE_KEY_PRICE_TABLE[featureKey] || registry.UNLOCK_PRODUCT_BY_FEATURE_KEY[featureKey];
    expect(expected).toBeTruthy();
    expect(appPricing.isAppFreeFeature(featureKey, expected.cost)).toBe(false);
    // 2026-11-04: 묶음 포함·판매 종료 키는 앱에서도 신규 개별 구매 의도·무료 해금을 만들지 않는다(409, 묶음 안내 필드 포함).
    const { isSajuBundleSaleClosed } = await import("../../worker/lib/saju-bundle-policy.js");
    if (isSajuBundleSaleClosed(featureKey)) {
      for (const path of ["/free-grant", "/google/intent"]) {
        const { status, payload } = await callRoute(postJson(path, { featureKey, profileId: "me", requestId: "fun-" + "b".repeat(32) }));
        expect(status).toBe(409);
        expect(payload).toMatchObject({ code: "PRODUCT_SALE_ENDED", bundleFeatureKey: "saju_lifetime_bundle" });
      }
      expect(mockIntentCreate).not.toHaveBeenCalled();
      expect(mockPaymentCreate).not.toHaveBeenCalled();
      return;
    }
    for (const path of ["/free-grant", "/google/intent"]) {
      // 출생 기반 키의 의도는 이 계정 저장 프로필이 있어야 열린다(MISSING_PROFILE_ID 가드) — 소유 프로필을 싣는다.
      const { status, payload } = await callRoute(postJson(path, { featureKey, profileId: "me", requestId: "fun-" + "b".repeat(32) }));
      expect(status).toBe(path === "/free-grant" ? 400 : 200);
      if (path === "/free-grant") expect(payload.code).toBe("APP_STORE_PRODUCT_NOT_FREE");
      else expect(payload.data.product).toMatchObject({
        productId: appPricing.resolveAppContentTier(expected.cost).productId,
        amountKRW: expected.amountKRW,
      });
    }
    expect(mockPaymentCreate).not.toHaveBeenCalled();
  });

  test("launchBillingFlow 직전 의도를 남기고 obfuscatedAccountId를 내려준다", async () => {
    const { status, payload } = await callRoute(postJson("/google/intent", {
      featureKey: perUse.key,
      requestId: "intent-req-1",
    }));
    expect(status).toBe(200);
    expect(payload.data.product.productId).toBe(perUse.tier.productId);
    expect(payload.data.obfuscatedAccountId).toBe(await appStore.obfuscatedAccountIdForUser(USER_ID));

    expect(mockIntentCreate).toHaveBeenCalledTimes(1);
    const doc = mockIntentCreate.mock.calls[0][0];
    expect(doc.featureKey).toBe(perUse.key);
    expect(doc.productId).toBe(perUse.tier.productId);
    expect(doc.status).toBe("OPEN");
    expect(doc.expiresAt instanceof Date).toBe(true);
  });
});

describe("출생 기반 영구 해금 — userId + birthKey + contentKey", () => {
  function openIntent(doc) {
    mockIntentFindOne.mockReturnValue({ sort: () => ({ lean: async () => doc }) });
  }

  async function identityFor(profileId, featureKey = unlock.key, partnerProfileId = "") {
    return identityLib.resolveBirthUnlockIdentity({ userId: USER_ID, profileId, partnerProfileId, featureKey });
  }

  test("intent: profileId 가 없으면 400 MISSING_PROFILE_ID — 결제창을 열지 않는다", async () => {
    const { status, payload } = await callRoute(postJson("/google/intent", { featureKey: unlock.key }));
    expect(status).toBe(400);
    expect(payload).toMatchObject({ ok: false, code: "MISSING_PROFILE_ID", requiresProfile: true });
    expect(mockIntentCreate).not.toHaveBeenCalled();
  });

  test("intent: 남의 프로필이면 403 INVALID_PROFILE", async () => {
    const { status, payload } = await callRoute(postJson("/google/intent", { featureKey: unlock.key, profileId: "not-mine" }));
    expect(status).toBe(403);
    expect(payload).toMatchObject({ code: "INVALID_PROFILE", requiresProfile: true });
    expect(mockIntentCreate).not.toHaveBeenCalled();
  });

  test("intent: 궁합은 상대 프로필도 저장 프로필이어야 한다", async () => {
    const { status, payload } = await callRoute(postJson("/google/intent", { featureKey: "section_compat", profileId: "me" }));
    expect(status).toBe(409);
    expect(payload).toMatchObject({ code: "FEATURE_NOW_FREE", accessSource: "public" });
    expect(mockIntentCreate).not.toHaveBeenCalled();
  });

  test("intent: 서버가 계산한 birthKey 스냅샷을 의도에 남긴다", async () => {
    const expected = await identityFor("me");
    const { status } = await callRoute(postJson("/google/intent", { featureKey: unlock.key, profileId: "me" }));
    expect(status).toBe(200);
    expect(mockIntentCreate.mock.calls[0][0]).toMatchObject({ profileId: "me", birthKey: expected.birthKey });
  });

  test("intent: 같은 출생 정보로 이미 산 콘텐츠면 alreadyUnlocked — 결제창(상품)을 내주지 않는다", async () => {
    const expected = await identityFor("me");
    mockFindActivePaidContentUnlock.mockResolvedValueOnce({ contentKey: unlock.key });
    const { status, payload } = await callRoute(postJson("/google/intent", { featureKey: unlock.key, profileId: "me" }));
    expect(status).toBe(200);
    expect(payload).toMatchObject({ ok: true, alreadyUnlocked: true, profileId: "me" });
    expect(payload.data.product).toBeUndefined();
    expect(mockFindActivePaidContentUnlock.mock.calls[0][0].birthIdentity).toMatchObject({ birthKey: expected.birthKey });
    expect(mockIntentCreate).not.toHaveBeenCalled();
  });

  test("verify: 의도 스냅샷의 출생 신원으로 BIRTH 해금을 지급한다(계정 배열도 유지)", async () => {
    const expected = await identityFor("me");
    openIntent({ featureKey: unlock.key, productId: unlock.tier.productId, profileId: "me", birthKey: expected.birthKey });
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: unlock.key,
      productId: unlock.tier.productId,
      purchaseToken: "tok-birth-1",
    }));
    expect(status).toBe(200);
    expect(payload.data.unlockMap[unlock.key]).toBe(true);
    expect(mockPaymentCreate.mock.calls[0][0].pricingSnapshot).toMatchObject({ profileId: "me", birthKey: expected.birthKey });
    expect(mockGrantPermanentUnlock).toHaveBeenCalledTimes(1);
    expect(mockGrantPermanentUnlock.mock.calls[0][0]).toMatchObject({
      userId: USER_ID,
      featureKey: unlock.key,
      source: "PAYMENT",
      paymentId: "pay-new",
      birthIdentity: expect.objectContaining({ birthKey: expected.birthKey, entitlementProfileId: expected.entitlementProfileId }),
    });
    expect(mockUserFindByIdAndUpdate.mock.calls[0][1].$addToSet.unlockedFeatures).toBe(unlock.key);
  });

  test("verify: 스냅샷 이전 레거시 의도는 기록된 profileId 를 소유 프로필로 다시 해석한다", async () => {
    const expected = await identityFor("me");
    openIntent({ featureKey: unlock.key, productId: unlock.tier.productId, profileId: "me" });
    const { status } = await callRoute(postJson("/google/verify", {
      featureKey: unlock.key,
      productId: unlock.tier.productId,
      purchaseToken: "tok-birth-legacy",
    }));
    expect(status).toBe(200);
    expect(mockGrantPermanentUnlock.mock.calls[0][0].birthIdentity.birthKey).toBe(expected.birthKey);
  });

  test("verify: 지급할 프로필이 없으면 USER 행 없이 관리자 검토로 보류한다(결제 확정·acknowledge 는 유지)", async () => {
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: unlock.key,
      productId: unlock.tier.productId,
      purchaseToken: "tok-birth-hold",
    }));
    expect(status).toBe(200);
    expect(mockGrantPermanentUnlock).not.toHaveBeenCalled();
    expect(payload.data.adminReviewRequired).toBe(true);
    expect(payload.data.profileSelectionRequired).toBe(true);
    expect(payload.message).not.toContain("담당자");
    expect(payload.data.unlockMap[unlock.key]).toBe(false);
    const created = mockPaymentCreate.mock.calls[0][0];
    expect(created.failureCode).toBe("delivery_failed_manual_review");
    expect(created.pricingSnapshot).toMatchObject({ birthUnlockReviewRequired: true, birthUnlockHoldCode: "MISSING_PROFILE_ID" });
    expect(created.pricingSnapshot.birthKey).toBeUndefined();
    expect(acknowledgeCalls).toHaveLength(1);
  });

  test("verify 재전송: 저장된 결제 스냅샷으로만 다시 지급한다", async () => {
    const expected = await identityFor("me");
    mockPaymentFindOne.mockReturnValue({
      lean: async () => ({
        _id: "pay-existing",
        userId: USER_ID,
        featureKey: unlock.key,
        productId: unlock.tier.productId,
        merchantUid: "m-birth",
        pricingSnapshot: { profileId: "me", birthKey: expected.birthKey },
      }),
    });
    const { status, payload } = await callRoute(postJson("/google/verify", {
      featureKey: unlock.key,
      productId: unlock.tier.productId,
      purchaseToken: "tok-birth-replay",
      profileId: "partner",
    }));
    expect(status).toBe(200);
    expect(payload.data.idempotent).toBe(true);
    expect(mockPaymentCreate).not.toHaveBeenCalled();
    expect(mockGrantPermanentUnlock.mock.calls[0][0]).toMatchObject({
      paymentId: "pay-existing",
      birthIdentity: expect.objectContaining({ birthKey: expected.birthKey }),
    });
  });
});

test('all approved free fortune keys offer no SKU, create no purchase intent and mint no payment evidence',async()=>{
 for(const featureKey of freeFortunePolicy.FREE_FORTUNE_FEATURE_KEYS){
  const product=await callRoute(new Request('https://code-destiny.com/api/app-store/products?featureKey='+encodeURIComponent(featureKey)));
  expect(product.status).toBe(200);expect(product.payload.data.product).toMatchObject({featureKey,kind:'free',productId:'',freeInApp:true,coinPrice:0,amountKRW:0});
  const access=await callRoute(postJson('/free-grant',{featureKey,profileId:'not-mine'}));expect(access.status).toBe(200);expect(access.payload.data.accessSource).toBe('public');
  expect(access.payload.data.consume).toBeUndefined();expect(access.payload.data.accessGrant).toBeUndefined();
  const intent=await callRoute(postJson('/google/intent',{featureKey,profileId:'me'}));expect(intent.status).toBe(409);expect(intent.payload.code).toBe('FEATURE_NOW_FREE');
 }
 expect(mockIntentCreate).not.toHaveBeenCalled();expect(mockPaymentCreate).not.toHaveBeenCalled();expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();expect(mockConnectDb).not.toHaveBeenCalled();expect(global.fetch).not.toHaveBeenCalled();
});

async function assertPublicNewAcquisition(featureKey){
 const access=await callRoute(postJson('/free-grant',{featureKey}));expect(access.status).toBe(200);expect(access.payload.data.accessSource).toBe('public');expect(access.payload.data.consume).toBeUndefined();expect(access.payload.data.accessGrant).toBeUndefined();
 const intent=await callRoute(postJson('/google/intent',{featureKey}));expect(intent.status).toBe(409);expect(intent.payload.code).toBe('FEATURE_NOW_FREE');expect(mockIntentCreate).not.toHaveBeenCalled();expect(mockPaymentCreate).not.toHaveBeenCalled();expect(mockConnectDb).not.toHaveBeenCalled();
}

test('행사 마감 뒤 Play는 등록된 SKU만 제시하고 무료 지급·개별 판매 종료 정책을 지킨다', async () => {
  const featureKey = 'nakshatra-muhurta';
  const price = billingRegistry.getBillingFeaturePricing({ featureKey }).pricing;
  const tier = appPricing.resolveAppContentTier(price.cost);
  await assertPublicNewAcquisition(featureKey);
  jest.setSystemTime(new Date('2027-01-01T00:00:00+09:00'));
  const product = await callRoute(new Request('https://code-destiny.com/api/app-store/products?featureKey=' + featureKey));
  expect(product.payload.data.product).toMatchObject({ featureKey, freeInApp: false, productId: tier.productId, amountKRW: tier.amountKRW });
  const grant = await callRoute(postJson('/free-grant', { featureKey, now: '2026-12-31' }));
  expect(grant.status).toBe(400);
  expect(grant.payload.code).toBe('APP_STORE_PRODUCT_NOT_FREE');
  const bundle = await callRoute(postJson('/google/intent', { featureKey: 'rpt_quantumCard', profileId: 'me' }));
  expect(bundle.payload).toMatchObject({ code: 'PRODUCT_SALE_ENDED', bundleFeatureKey: 'saju_lifetime_bundle' });
  expect(mockIntentCreate).not.toHaveBeenCalled();
  expect(mockPaymentCreate).not.toHaveBeenCalled();
  expect(global.fetch).not.toHaveBeenCalled();
});

test('historical receipt for a newly free key still verifies using its original SKU',async()=>{
 const featureKey='nakshatra-muhurta';const pricing=billingRegistry.getBillingFeaturePricing({featureKey}).pricing;const tier=appPricing.resolveAppContentTier(pricing.coinPrice??pricing.cost);
 const r=await callRoute(postJson('/google/verify',{featureKey,productId:tier.productId,purchaseToken:'historical-free-key-token',requestId:'historical-request'}));
 expect(r.status).toBe(200);expect(r.payload.ok).toBe(true);expect(mockPaymentCreate).toHaveBeenCalledTimes(1);expect(mockPaymentCreate.mock.calls[0][0]).toMatchObject({featureKey,paymentAmount:tier.amountKRW});expect(acknowledgeCalls).toHaveLength(1);
});
test('historical restore for a newly free key retains receipt-bound feature and request',async()=>{
 const featureKey='nakshatra-muhurta',id='64b000000000000000000101';const pricing=billingRegistry.getBillingFeaturePricing({featureKey}).pricing;const tier=appPricing.resolveAppContentTier(pricing.coinPrice??pricing.cost);
 googlePurchasePayload.obfuscatedExternalProfileId='cd-intent:'+id;
 mockIntentFindOne.mockImplementation(()=>({sort:()=>({lean:async()=>({_id:id,status:'OPEN',featureKey,requestId:'historical-restored-request'})})}));
 const r=await callRoute(postJson('/google/restore',{purchases:[{productId:tier.productId,purchaseToken:'historical-free-key-restore'}]}));
 expect(r.status).toBe(200);expect(r.payload.data.failedPurchases).toEqual([]);expect(mockPaymentCreate.mock.calls[0][0]).toMatchObject({featureKey,requestId:'historical-restored-request'});
});

describe('neo education — unsupported native acquisition remains closed', () => {
  test.each(['/google/intent', '/google/verify', '/free-grant'])('%s rejects native education acquisition before external verification or grant', async path => {
    const { status, payload } = await callRoute(postJson(path, { featureKey: 'neo-education-career',
      productId: appPricing.resolveAppContentTier(300).productId, purchaseToken: 'must-not-contact-google',
      requestId: 'ne-' + 'f'.repeat(32) }));
    expect(status).toBe(409);
    // Sale-off answers PRODUCT_SALE_DISABLED; once web sales open, no Play SKU exists for it.
    expect(['PRODUCT_SALE_DISABLED', 'APP_PRODUCT_UNAVAILABLE']).toContain(payload.code);
    expect(mockIntentCreate).not.toHaveBeenCalled();
    expect(mockPaymentCreate).not.toHaveBeenCalled();
    expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('even a future sale-enabled education price cannot map to a generic Play SKU', () => {
    let failure;
    try { appStore.__appStoreTestUtils.resolveProduct({ featureKey: 'neo-education-career', coinPrice: 300 }, ENV); }
    catch (error) { failure = error; }
    expect(failure).toMatchObject({ status: 409, code: 'APP_PRODUCT_UNAVAILABLE' });
    expect(mockIntentCreate).not.toHaveBeenCalled();
    expect(mockPaymentCreate).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('receipt fixtures select currently enabled products rather than registry insertion order', () => {
    expect(perUse.key).not.toBe('neo-education-career');
    expect(billingRegistry.assertFeatureEnabled(billingRegistry.getBillingFeaturePricing({ featureKey: perUse.key }).pricing).ok).toBe(true);
    expect(billingRegistry.assertFeatureEnabled(billingRegistry.getBillingFeaturePricing({ featureKey: unlock.key }).pricing).ok).toBe(true);
  });
});
