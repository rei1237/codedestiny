import { resolveFreeFortuneAccessKey } from '../../lib/payment/free-fortune-policy.mjs';
import { currentPassPlan, passPolicyVersion } from "../../lib/payment/pass-policy.js";
import { PaymentError, contractFor } from "../payments/errors.js";
import { connectDb, mongoose } from "../lib/db.js";
import { getEnv } from "../lib/env.js";
import { CONTENT_ENTITLEMENT_SOURCES, CONTENT_ENTITLEMENT_STATUSES, Payment, User } from "../lib/models.js";
import { requireAuth } from "../lib/auth.js";
import { getRoutePath, handleRouteError, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { getBillingFeaturePricing, assertFeatureEnabled } from "../lib/billing-feature-registry.js";
import { isChatOneQuestionKey } from "../../lib/fortune/chat-products.js";
import { calculateMembershipCreditCost } from "../lib/billing-policy.js";
import {
  getPaidFeatureBillingType,
  isBirthScopedUnlockFeatureKey,
  isPerUsePaidFeatureKey,
  PAID_FEATURE_BILLING_TYPES,
} from "../lib/paid-feature-registry.js";
import { isBirthUnlockIdentityError, resolveBirthUnlockIdentity } from "../lib/birth-scoped-unlock-identity.js";
import { toBirthEntitlementProfileId } from "../lib/birth-key.js";
import { findActivePaidContentUnlock, grantPermanentUnlock, revokePaymentContentAccess } from "../lib/content-unlocks.js";
import {
  APP_PASS_DURATION_DAYS,
  findAppStoreProductById,
  isAppFreeFeature,
  resolveAppContentTier,
  resolveAppPassCoverageKRW,
  resolveAppPassProduct,
} from "../lib/app-store-pricing.js";
// 🔴 기간 스택·등급 전이·한도 스택은 웹 카드 결제(worker/payments/index.js)와 **같은 구현**을
// 쓴다. 두 벌을 두면 결제 경로에 따라 재구매 정책이 갈린다(원칙 6).
import {
  PASS_LIMITS,
  buildExhaustedPassRestore,
  buildPassCycleFields,
  computePassExpiry,
  evaluatePassTierTransition,
  isPassPolicyConflict,
  normalizePassTier,
} from "../lib/profile-limits.js";
import { AppPurchaseIntent, APP_PURCHASE_INTENT_TTL_MS } from "../lib/app-store-models.js";
import { SAJU_BUNDLE_FEATURE_KEY, isSajuBundleSaleClosed } from "../lib/saju-bundle-policy.js";

const GOOGLE_ANDROID_PUBLISHER_SCOPE = "https://www.googleapis.com/auth/androidpublisher";
let cachedGoogleAccessToken = null;

function cleanText(value) {
  return String(value || "").trim();
}

function base64UrlEncode(value) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64url");
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToArrayBuffer(pem) {
  const normalized = cleanText(pem)
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  if (!normalized) throw new Error("GOOGLE_PLAY_PRIVATE_KEY is empty.");
  if (typeof Buffer !== "undefined") return Buffer.from(normalized, "base64");
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function signGoogleServiceJwt(email, privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(JSON.stringify({
    iss: email,
    scope: GOOGLE_ANDROID_PUBLISHER_SCOPE,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const signingInput = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(privateKey),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(signingInput));
  return `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;
}

function readGoogleServiceAccount(env) {
  const rawJson = cleanText(getEnv(env, "GOOGLE_PLAY_SERVICE_ACCOUNT_JSON"));
  if (rawJson) {
    const parsed = JSON.parse(rawJson);
    return {
      clientEmail: cleanText(parsed.client_email),
      privateKey: cleanText(parsed.private_key),
    };
  }
  return {
    clientEmail: cleanText(getEnv(env, "GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL")),
    privateKey: cleanText(getEnv(env, "GOOGLE_PLAY_PRIVATE_KEY")),
  };
}

async function getGoogleAccessToken(env) {
  if (cachedGoogleAccessToken && cachedGoogleAccessToken.expiresAt > Date.now() + 60000) {
    return cachedGoogleAccessToken.token;
  }

  const account = readGoogleServiceAccount(env);
  if (!account.clientEmail || !account.privateKey) {
    const error = new Error("Google Play service account is not configured.");
    error.code = "GOOGLE_PLAY_SERVICE_ACCOUNT_MISSING";
    error.status = 503;
    throw error;
  }

  const assertion = await signGoogleServiceJwt(account.clientEmail, account.privateKey);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.access_token) {
    const error = new Error(cleanText(payload.error_description || payload.error || "Google Play OAuth failed."));
    error.code = "GOOGLE_PLAY_OAUTH_FAILED";
    error.status = 502;
    throw error;
  }

  cachedGoogleAccessToken = {
    token: cleanText(payload.access_token),
    expiresAt: Date.now() + Math.max(60, Number(payload.expires_in || 3600)) * 1000,
  };
  return cachedGoogleAccessToken.token;
}

// 사주 영구 묶음 포함·판매 종료 키는 앱에서도 신규로 팔지 않는다(Play 결제창·앱 무료 통과 모두).
// 이미 만든 결제 의도의 검증·복구(google/verify, restore)는 이 함수를 타지 않는다. 묶음 SKU(cd_content_tier_19)는 막지 않는다.
function appStoreSaleClosedFailure(featureKey) {
  const key = cleanText(featureKey);
  if (!isSajuBundleSaleClosed(key)) return null;
  return json({
    ok: false,
    code: "PRODUCT_SALE_ENDED",
    message: "이 항목은 개별 판매가 끝났어요. 라이트 사주 풀이로 열 수 있어요.",
    featureKey: key,
    bundleFeatureKey: SAJU_BUNDLE_FEATURE_KEY,
  }, { status: 409 });
}
export const __appStoreTestUtils = { appStoreSaleClosedFailure, resolveProduct };

// New acquisition only. Never use this response as receipt evidence or a permanent grant.
function publicFortuneProduct(featureKey) {
  const key = resolveFreeFortuneAccessKey(featureKey);
  if (!key) return null;
  return json({ ok: true, data: { provider: 'GOOGLE_PLAY', accessSource: 'public', freeInApp: true,
    product: { provider: 'GOOGLE_PLAY', featureKey: key, kind: 'free', productId: '', productType: 'inapp', freeInApp: true, coinPrice: 0, amountKRW: 0 },
    pricing: { featureKey: key, coinPrice: 0, cost: 0, amountKRW: 0 }, chargedCoins: 0 } });
}
function publicFortuneIntentFailure(featureKey) {
  const key = resolveFreeFortuneAccessKey(featureKey);
  return key ? json({ ok: false, code: 'FEATURE_NOW_FREE', featureKey: key, accessSource: 'public', message: '무료 풀이 화면에서 바로 확인해 주세요.' }, { status: 409 }) : null;
}

function productKey(value) {
  return cleanText(value).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80);
}

function normalizeGoogleProductType(raw) {
  return cleanText(raw).toLowerCase() === "subs" ? "subs" : "inapp";
}

function readProductMap(env) {
  const raw = cleanText(getEnv(env, "GOOGLE_PLAY_PRODUCT_MAP"));
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (e) {
    return {};
  }
}

// 가격은 서버 정본(pricing)만 쓴다 — 클라이언트 body.coinPrice/cost 는 상품 선택 근거가 아니다.
function resolveProductCoinPrice(pricing) {
  const coinPrice = Math.floor(Number(pricing?.coinPrice ?? pricing?.cost ?? 0));
  return Number.isFinite(coinPrice) && coinPrice > 0 ? coinPrice : 0;
}

/**
 * 기능 → Play 상품.
 *
 * 앱은 가격대 티어 SKU를 쓴다(웹 코인가 → 티어 → productId). 티어에 없는 가격대면
 * fail-closed로 던진다 — 임의 상품으로 결제시키면 Play 등록가와 서버 기록이 어긋난다.
 * 가격표 누락은 scripts/verify-app-store-pricing.mjs가 배포 전에 잡는다.
 */
function resolveProduct(pricing, env, body = {}) {
  const featureKey = cleanText(pricing?.featureKey || body.featureKey);
  if (featureKey === 'neo-email-consultation' || featureKey === 'neo-education-career' || isChatOneQuestionKey(featureKey)) throw Object.assign(new Error('이 상담은 앱 내 결제를 지원하지 않습니다.'), {status:409,code:'APP_PRODUCT_UNAVAILABLE'});
  const billingType = getPaidFeatureBillingType(featureKey);
  const coinPrice = resolveProductCoinPrice(pricing);

  // 웹 ₩500 이하 기능은 인상해도 Play KRW 최저 판매가를 밑돌 수 있어 SKU를 만들지 않고
  // 앱에서만 무료로 통과시킨다(웹은 유료 그대로). 영냥이·천원 사주 콘텐츠는 예외(isAppFreeFeature).
  if (isAppFreeFeature(featureKey, coinPrice)) {
    return {
      provider: "GOOGLE_PLAY",
      kind: "free",
      productId: "",
      productType: "inapp",
      featureKey,
      billingType,
      coinPrice,
      amountKRW: 0,
      freeInApp: true,
      subscriptionTier: "",
      passTier: "",
    };
  }

  // env 오버라이드(GOOGLE_PLAY_PRODUCT_MAP) — 기존 동작 호환용. 티어 표보다 우선한다.
  const map = readProductMap(env);
  const mapped = map[featureKey] || map[productKey(featureKey)] || null;
  if (mapped) {
    const mappedProductId = cleanText(typeof mapped === "string" ? mapped : (mapped?.productId || mapped?.id));
    if (mappedProductId) {
      const mappedProductType = typeof mapped === "object" && mapped ? mapped.productType : "";
      const known = findAppStoreProductById(mappedProductId);
      return {
        provider: "GOOGLE_PLAY",
        kind: known?.kind || "content",
        productId: mappedProductId,
        productType: normalizeGoogleProductType(mappedProductType || body.productType),
        featureKey,
        billingType,
        coinPrice,
        amountKRW: Number(known?.amountKRW || 0),
        freeInApp: false,
        subscriptionTier: cleanText(mapped?.subscriptionTier || body.subscriptionTier),
        passTier: cleanText(mapped?.passTier || mapped?.subscriptionTier),
      };
    }
  }

  const tier = resolveAppContentTier(coinPrice);
  if (!tier) {
    const error = new Error("Google Play tier is not registered for this price.");
    error.code = "APP_SKU_NOT_VERIFIED";
    error.status = 503;
    throw error;
  }

  return {
    provider: "GOOGLE_PLAY",
    kind: "content",
    productId: tier.productId,
    productType: "inapp",
    featureKey,
    billingType,
    coinPrice,
    amountKRW: tier.amountKRW,
    freeInApp: false,
    subscriptionTier: "",
    passTier: "",
  };
}

/** 이용권(기간 제한 없음, 자동갱신 없음)은 Play `subs`가 아니라 `inapp`으로 등록한다. */
function resolveAppPassPurchaseProduct(body = {}) {
  const passTier = cleanText(body.passTier || body.subscriptionTier).toLowerCase();
  const version = findAppStoreProductById(cleanText(body.productId))?.passPolicyVersion || body.passPolicyVersion || "legacy";
  const pass = resolveAppPassProduct(passTier, version);
  if (!pass) {
    const planned=currentPassPlan(passTier);
    const pendingSku=planned && planned.passPolicyVersion===version;
    const error = new Error(pendingSku ? "Google Play SKU is not verified for this pass." : "Google Play pass product is not registered for this tier.");
    error.code = pendingSku ? "APP_SKU_NOT_VERIFIED" : "APP_STORE_PASS_TIER_UNKNOWN";
    error.status = pendingSku ? 503 : 400;
    throw error;
  }
  // 커버 한도는 웹 정본(PASS_LIMITS, 코인)에서 읽고 앱 확정가로 환산해 내려준다 —
  // 클라이언트가 코인×100(웹가)으로 계산하면 앱 결제창 금액과 어긋난다.
  const coinLimit = pass.coinLimit === null ? 999999999 : Number(pass.coinLimit || 0);
  const isUnlimited = coinLimit >= 999999999;
  return {
    provider: "GOOGLE_PLAY",
    kind: "pass",
    passPolicyVersion: pass.passPolicyVersion || "legacy",
    productId: pass.productId,
    productType: "inapp",
    featureKey: `app-pass-${pass.passTier}`,
    billingType: PAID_FEATURE_BILLING_TYPES.UNLOCK,
    coinPrice: 0,
    amountKRW: pass.amountKRW,
    freeInApp: false,
    subscriptionTier: pass.passTier,
    passTier: pass.passTier,
    durationDays: APP_PASS_DURATION_DAYS,
    // durationDays 는 구 앱 카탈로그 호환 값이다. 이용권 자체에는 기간이 없다(2026-10-11) — 사용 횟수 제한도 없다.
    usageLimited: false,
    coverageCoin: isUnlimited ? null : coinLimit,
    coverageKRW: isUnlimited ? null : resolveAppPassCoverageKRW(coinLimit),
  };
}

function isPerUseProduct(product) {
  return product?.billingType === PAID_FEATURE_BILLING_TYPES.PER_USE;
}

/**
 * Play 일회성 구매를 소비할지 여부. **소비하지 않을 이유가 없다 — 전부 소비한다.**
 *
 * 티어 SKU는 기능별이 아니라 '가격대별'로 공유된다(app-store-pricing.js: 50코인 기능 전부가
 * cd_content_tier_02 하나를 쓴다). 그런데 Play 일회성 상품은 consume 하지 않으면 영구 소유
 * 상태로 남는다. 따라서 UNLOCK 하나만 사도 그 SKU가 잠겨 **같은 가격대의 나머지 기능 수십 개가
 * 전부 ITEM_ALREADY_OWNED 로 구매 불가**가 된다(이용권 재구매 불가도 같은 원인이었다).
 *
 * 소비해도 권한은 잃지 않는다. 해금은 Play 소유 상태가 아니라 서버가 들고 있다 —
 * buildEntitlementUpdate 가 unlockedFeatures/paidFeatures 에 기록하고, 복원(handleRestore)은
 * Play 소유가 아니라 Payment 기록(status: success)에서 되돌린다. Play 구매는 영수증일 뿐이다.
 *
 * subs(자동갱신 구독)는 소비 대상이 아니므로 제외한다.
 */
function shouldConsumePurchase(product) {
  return normalizeGoogleProductType(product?.productType) !== "subs";
}

/**
 * productId → 서버 기능 역해석.
 *
 * 가격대 티어 SKU 하나에 여러 기능이 연결되므로 Google 영수증의 원래 구매 의도 또는
 * 이미 기록된 주문으로만 기능을 확정한다. 클라이언트의 featureKey나 같은 가격대의
 * 최신 의도는 원래 주문의 증거가 아니며, 근거가 없으면 검토 대상으로 보류한다.
 */
async function resolveProductByProductId(env, body = {}, auth = null, receiptIntent = null) {
  const requestedProductId = cleanText(body.productId);
  if (!requestedProductId) {
    const error = new Error("Google Play productId is required.");
    error.code = "APP_STORE_PRODUCT_ID_REQUIRED";
    error.status = 400;
    throw error;
  }

  if (receiptIntent) {
    if (cleanText(body.featureKey) && cleanText(body.featureKey) !== receiptIntent.featureKey) {
      throw Object.assign(new Error("Purchase does not match the original consultation."), { code: "APP_STORE_INTENT_MISMATCH", status: 409 });
    }
    if (!receiptIntent.passTier) {
      const saved = receiptIntent.recordedPayment?.pricingSnapshot;
      const pricing = saved?.appBillingType ? saved : resolvePricing({ featureKey: receiptIntent.featureKey });
      const product = saved?.appBillingType ? {
        kind: saved.appProductKind || "content", featureKey: receiptIntent.featureKey,
        productId: requestedProductId, productType: saved.productType || "inapp",
        billingType: saved.appBillingType, amountKRW: saved.amountKRW,
      } : resolveProduct(pricing, env, { featureKey: receiptIntent.featureKey });
      if (product.productId !== requestedProductId) {
        throw Object.assign(new Error("Purchase pricing needs review. Do not purchase again."), { code: "APP_STORE_INTENT_PRICE_CHANGED", status: 409 });
      }
      return { pricing, product, intent: receiptIntent };
    }
  }

  const knownProduct = findAppStoreProductById(requestedProductId);
  if (knownProduct?.kind === "pass") {
    const product = resolveAppPassPurchaseProduct({ passTier: knownProduct.passTier, productId: knownProduct.productId });
    return { pricing: buildPassPricingShape(knownProduct), product, intent: receiptIntent };
  }

  // env 오버라이드 매핑(기존 호환) — 1:1 매핑이라 역해석이 안전하다.
  const map = readProductMap(env);
  for (const [mapKey, mapped] of Object.entries(map)) {
    const mappedProductId = cleanText(typeof mapped === "string" ? mapped : (mapped?.productId || mapped?.id));
    if (!mappedProductId || mappedProductId !== requestedProductId) continue;
    const featureKey = cleanText(typeof mapped === "object" && mapped ? mapped.featureKey : "") || cleanText(mapKey);
    const pricing = resolvePricing({ ...body, featureKey });
    const product = resolveProduct(pricing, env, { ...body, featureKey });
    if (product.productId === requestedProductId) return { pricing, product, intent: null };
  }

  // 같은 가격대의 최신 의도는 원래 주문의 증거가 아니다. 구형 미기록 영수증은
  // 검토 대상으로 남기고 다른 상담에 지급하거나 소비하지 않는다.
  const error = new Error("Original purchase needs review. Do not purchase again.");
  error.code = "APP_STORE_INTENT_NOT_FOUND";
  error.status = 409;
  throw error;
}

function buildPassPricingShape(pass) {
  return {
    categoryKey: "app-membership-pass",
    categoryLabel: "이용권",
    subFeatureKey: pass.passTier,
    featureKey: `app-pass-${pass.passTier}`,
    cost: 0,
    coinPrice: 0,
    displayUnit: "KRW",
    displayPrice: `${pass.amountKRW.toLocaleString("ko-KR")}원`,
    reason: `App membership pass (${pass.passTier})`,
    currency: "KRW",
    amountKRW: pass.amountKRW,
    cashPrice: pass.amountKRW,
    membershipCreditCost: 0,
  };
}

async function settlePurchaseIntent(env, userId, productId, tokenHash, intentId = "") {
  if (!intentId) return;
  try {
    await connectDb(env);
    await AppPurchaseIntent.findOneAndUpdate(
      {
        userId: new mongoose.Types.ObjectId(String(userId)),
        productId: cleanText(productId),
        status: "OPEN",
        ...(intentId ? { _id: new mongoose.Types.ObjectId(String(intentId)) } : {}),
      },
      { $set: { status: "SETTLED", settledPurchaseTokenHash: cleanText(tokenHash) } },
      { sort: { createdAt: -1 } },
    );
  } catch (e) {
    // 의도 기록은 고아 구매 복구용 힌트일 뿐이다. 정산 실패가 지급을 막아선 안 된다.
    void e;
  }
}

// ── 출생 기반 영구 해금(userId + birthKey + contentKey) ──
// 대상 키는 Play 결제창을 열기 전(의도 기록)에 이 계정의 저장 프로필로 신원을 만들고, 그 스냅샷(birthKey)으로
// BIRTH 행을 지급한다. 계정 배열(unlockedFeatures/paidFeatures)은 회수 호환을 위해 그대로 쓰지만,
// 출생 기반 키의 해금 근거가 아니다. 신원을 못 만들면 계정 단위(USER) 행으로 대체 지급하지 않고 관리자 검토로 남긴다.
function isBirthScopedProduct(product) {
  return product?.kind !== "pass" && !isPerUseProduct(product) && isBirthScopedUnlockFeatureKey(product?.featureKey);
}

function cleanProfileId(value) {
  return cleanText(value).slice(0, 80);
}

function birthIdentityErrorResponse(error) {
  const code = cleanText(error?.code);
  const missing = code === "MISSING_PROFILE_ID";
  return json({
    ok: false,
    code,
    reason: missing ? "missing_profile_id" : "invalid_profile",
    requiresProfile: true,
    message: cleanText(error?.message),
  }, { status: missing ? 400 : 403 });
}

// 서버가 저장해 둔 스냅샷(의도 기록·결제 pricingSnapshot)의 출생 신원. 결제 도중 생년월일을 고쳐도 지급 대상이 움직이지 않는다.
function birthIdentityFromSnapshot(snapshot = {}) {
  const birthKey = cleanText(snapshot?.birthKey);
  const entitlementProfileId = toBirthEntitlementProfileId(birthKey);
  if (!entitlementProfileId) return null;
  return {
    entitlementProfileId,
    birthKey,
    partnerBirthKey: cleanText(snapshot?.partnerBirthKey),
    profileId: cleanProfileId(snapshot?.profileId || snapshot?.selectedProfileId),
    partnerProfileId: cleanProfileId(snapshot?.partnerProfileId),
  };
}

function birthSnapshotFields(identity) {
  if (!identity) return {};
  return {
    profileId: identity.profileId,
    selectedProfileId: identity.profileId,
    birthKey: identity.birthKey,
    ...(identity.partnerProfileId ? { partnerProfileId: identity.partnerProfileId } : {}),
    ...(identity.partnerBirthKey ? { partnerBirthKey: identity.partnerBirthKey } : {}),
  };
}

async function findOpenBirthIntent(userId, productId, featureKey) {
  return AppPurchaseIntent.findOne({
    userId: new mongoose.Types.ObjectId(String(userId)),
    productId: cleanText(productId),
    featureKey: cleanText(featureKey),
    status: "OPEN",
  }).sort({ createdAt: -1 }).lean();
}

/**
 * 새 결제의 출생 신원. 의도 스냅샷(birthKey)이 정본이다. 스냅샷 이전에 만든 레거시 의도나 의도가 없는
 * 경우에만 기록된 profileId 를 이 계정 소유 프로필로 다시 해석한다. 못 만들면 { identity: null, error }.
 */
async function resolveGoogleBirthUnlock({ auth, product, body = {}, intent = null }) {
  const matchedIntent = intent && cleanText(intent.featureKey) === product.featureKey
    ? intent
    : await findOpenBirthIntent(auth.userId, product.productId, product.featureKey);
  const fromIntent = birthIdentityFromSnapshot(matchedIntent);
  if (fromIntent) return { identity: fromIntent, error: null };
  const profileId = cleanProfileId(matchedIntent?.profileId || body.profileId || body.selectedProfileId);
  const partnerProfileId = cleanProfileId(matchedIntent?.partnerProfileId || body.partnerProfileId);
  try {
    const identity = await resolveBirthUnlockIdentity({
      userId: auth.userId,
      profileId,
      partnerProfileId,
      featureKey: product.featureKey,
    });
    return { identity, error: null };
  } catch (error) {
    if (!isBirthUnlockIdentityError(error)) throw error;
    return { identity: null, error };
  }
}

/** 결제 스냅샷의 신원으로 BIRTH 행을 지급한다(upsert — 같은 토큰 재검증에도 안전). */
async function grantGoogleBirthUnlock({ payment, product, pricing, identity, holdCode = "" }) {
  if (!identity) {
    return {
      granted: false,
      adminReviewRequired: true,
      code: cleanText(holdCode || payment?.pricingSnapshot?.birthUnlockHoldCode) || "MISSING_PROFILE_ID",
    };
  }
  await grantPermanentUnlock({
    userId: String(payment.userId),
    profileId: identity.profileId,
    partnerProfileId: identity.partnerProfileId,
    featureKey: product.featureKey,
    source: CONTENT_ENTITLEMENT_SOURCES.PAYMENT,
    orderId: cleanText(payment.merchantUid),
    paymentId: String(payment._id || ""),
    evidenceId: String(payment._id || ""),
    coinAmount: Number(pricing?.coinPrice || pricing?.cost || 0),
    unlockedAt: payment.paidAt || payment.createdAt || new Date(),
    birthIdentity: identity,
  });
  return { granted: true, adminReviewRequired: false, code: "" };
}

/**
 * 계정 대조. obfuscatedAccountId는 launchBillingFlow에서 앱이 주입한 userId 해시다.
 * 이게 없으면 남의 purchaseToken을 먼저 POST하는 쪽이 콘텐츠를 가져갈 수 있다
 * (Payment.impUid 유니크는 '두 번째'만 막지 '첫 번째 선점'은 막지 못한다).
 */
async function assertPurchaseBelongsToUser(auth, googlePurchase, env, purchaseToken) {
  const claimed = cleanText(googlePurchase?.obfuscatedExternalAccountId);
  // 구형 영수증은 이미 서버에 기록된 소유자만 복원할 수 있다. 빈 계정 식별자를
  // 새 구매로 선점시키지 않는다. 기존 계정/주문은 병합하거나 다시 만들지 않는다.
  if (!claimed) {
    await connectDb(env);
    const existing = await Payment.findOne({ impUid: `google:${await purchaseTokenHash(purchaseToken)}` }).lean();
    if (existing && String(existing.userId) === String(auth.userId)) return;
    throw Object.assign(new Error("Purchase account could not be verified. Check the original purchase account."), {
      code: "GOOGLE_PLAY_PURCHASE_ACCOUNT_UNVERIFIED", status: 409,
    });
  }
  const expected = await obfuscatedAccountIdForUser(auth.userId);
  if (claimed === expected) return;
  const error = new Error("Google Play purchase belongs to a different account.");
  error.code = "GOOGLE_PLAY_PURCHASE_ACCOUNT_MISMATCH";
  error.status = 409;
  throw error;
}

// Google가 검증해 준 식별자만 사용한다. 클라이언트의 intentId/featureKey는
// 늦게 완료된 다른 결제의 연결 근거가 될 수 없다.
async function findReceiptPurchaseIntent(env, auth, googlePurchase, productId, purchaseToken) {
  await connectDb(env);
  const tokenHash = await purchaseTokenHash(purchaseToken);
  const recorded = await Payment.findOne({ impUid: `google:${tokenHash}` }).lean();
  if (recorded && String(recorded.userId) === String(auth.userId) &&
      cleanText(recorded.productId || recorded.pricingSnapshot?.productId) === cleanText(productId)) {
    // 임시 의도의 TTL과 무관하게 이미 기록된 동일 계정의 주문을 복원한다.
    return {
      ...recorded.pricingSnapshot, featureKey: recorded.featureKey, productId,
      requestId: recorded.requestId, reportId: recorded.reportId, sessionId: recorded.sessionId,
      passTier: recorded.subscriptionTier || "", recordedPayment: recorded,
    };
  }
  const reference = cleanText(googlePurchase?.obfuscatedExternalProfileId);
  if (!reference.startsWith("cd-intent:")) return null; // 이전 앱의 featureKey 식별자 호환
  const intentId = reference.slice("cd-intent:".length);
  if (!/^[a-f0-9]{24}$/i.test(intentId)) {
    throw Object.assign(new Error("Purchase intent reference is invalid."), { code: "APP_STORE_INTENT_MISMATCH", status: 409 });
  }
  const intent = await AppPurchaseIntent.findOne({
    _id: new mongoose.Types.ObjectId(intentId),
    userId: new mongoose.Types.ObjectId(String(auth.userId)),
    productId: cleanText(productId),
  }).sort({ createdAt: -1 }).lean();
  if (!intent || (intent.status === "SETTLED" && intent.settledPurchaseTokenHash !== tokenHash)) {
    throw Object.assign(new Error("Original purchase needs review. Do not purchase again."), { code: "APP_STORE_INTENT_NOT_FOUND", status: 409 });
  }
  return intent;
}

export async function obfuscatedAccountIdForUser(userId) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`cd-account:${String(userId || "")}`));
  // Play 제약: 64자 이하.
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 64);
}

function resolvePricing(input = {}) {
  const result = getBillingFeaturePricing(input);
  if (result?.ok && result.pricing) {
    const enabled = assertFeatureEnabled(result.pricing);
    if (!enabled.ok) throw Object.assign(new Error(enabled.message), { code: enabled.code, status: 409 });
    return result.pricing;
  }
  const error = new Error("Paid product pricing was not found.");
  error.code = "APP_STORE_PRODUCT_NOT_FOUND";
  error.status = 404;
  throw error;
}

async function purchaseTokenHash(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(cleanText(token)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function buildGooglePurchaseUrl({ packageName, productId, purchaseToken, productType }) {
  const encodedPackage = encodeURIComponent(packageName);
  const encodedProduct = encodeURIComponent(productId);
  const encodedToken = encodeURIComponent(purchaseToken);
  if (productType === "subs") {
    return `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodedPackage}/purchases/subscriptions/${encodedProduct}/tokens/${encodedToken}`;
  }
  return `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodedPackage}/purchases/products/${encodedProduct}/tokens/${encodedToken}`;
}

function buildGoogleAcknowledgeUrl({ packageName, productId, purchaseToken, productType }) {
  return `${buildGooglePurchaseUrl({ packageName, productId, purchaseToken, productType })}:acknowledge`;
}

function isVerifiedPurchase(payload, productType) {
  if (!payload || typeof payload !== "object") return false;
  if (productType === "subs") {
    const paymentState = Number(payload.paymentState);
    const expiryTime = Number(payload.expiryTimeMillis || 0);
    if (expiryTime && expiryTime <= Date.now()) return false;
    return paymentState === 1 || paymentState === 2 || expiryTime > Date.now();
  }
  // Play Developer API: 0=PURCHASED, 1=CANCELED, 2=PENDING.
  // 누락/null/빈 문자열을 0으로 바꾸면 검증 실패를 결제 완료로 지급하게 된다.
  return payload.purchaseState === 0;
}

async function fetchGooglePurchase(env, { packageName, productId, productType, purchaseToken }) {
  const token = await getGoogleAccessToken(env);
  const url = buildGooglePurchaseUrl({ packageName, productId, productType, purchaseToken });
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(cleanText(payload.error?.message || payload.message || "Google Play purchase verification failed."));
    error.code = "GOOGLE_PLAY_VERIFY_FAILED";
    error.status = response.status >= 400 && response.status < 500 ? 400 : 502;
    error.googleStatus = response.status;
    error.details = payload;
    throw error;
  }
  return payload;
}

async function verifyGooglePurchase(env, { packageName, productId, productType, purchaseToken }) {
  const payload = await fetchGooglePurchase(env, { packageName, productId, productType, purchaseToken });
  if (cleanText(getEnv(env, "APP_ENV")).toLowerCase() === "staging" && payload.purchaseType !== 0) {
    const error = new Error("스테이징에서는 Google Play 테스트 구매만 확인할 수 있어요.");
    error.code = "GOOGLE_PLAY_TEST_PURCHASE_REQUIRED";
    error.status = 409;
    throw error;
  }
  if (!isVerifiedPurchase(payload, productType)) {
    const error = new Error("Google Play purchase is not in a paid state.");
    error.code = "GOOGLE_PLAY_PURCHASE_NOT_PAID";
    error.status = 402;
    error.details = payload;
    throw error;
  }
  return payload;
}

function isAcknowledgedPurchase(payload) {
  return Number(payload?.acknowledgementState || 0) === 1;
}

async function acknowledgeGooglePurchase(env, { packageName, productId, productType, purchaseToken, googlePurchase }) {
  if (isAcknowledgedPurchase(googlePurchase)) return false;
  const token = await getGoogleAccessToken(env);
  const response = await fetch(buildGoogleAcknowledgeUrl({ packageName, productId, productType, purchaseToken }), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  if (response.ok) return true;
  const payload = await response.json().catch(() => ({}));
  const error = new Error(cleanText(payload.error?.message || payload.message || "Google Play purchase acknowledgement failed."));
  error.code = "GOOGLE_PLAY_ACKNOWLEDGE_FAILED";
  error.status = response.status >= 400 && response.status < 500 ? 400 : 502;
  error.details = payload;
  throw error;
}

async function acknowledgeVerifiedGooglePurchase(env, product, purchase) {
  try {
    return await acknowledgeGooglePurchase(env, purchase);
  } catch (error) {
    // Consuming a consumable on the app also acknowledges it in Play.
    if (!shouldConsumePurchase(product)) throw error;
    console.warn("Google Play acknowledgement deferred to consumption", {
      productId: product.productId,
      code: cleanText(error?.code),
      status: Number(error?.status || 0),
    });
    return false;
  }
}

async function handleProducts(request, env) {
  const url = new URL(request.url);

  // 이용권 스토어는 featureKey가 아니라 passTier로 조회한다.
  const passTier = cleanText(url.searchParams.get("passTier"));
  if (passTier) {
    const version=url.searchParams.get("passPolicyVersion") || "legacy";
    const pass = resolveAppPassProduct(passTier, version);
    if (!pass) {
      const planned=currentPassPlan(passTier), pendingSku=planned && planned.passPolicyVersion===version;
      return json({ok:false,code:pendingSku?"APP_SKU_NOT_VERIFIED":"APP_STORE_PASS_TIER_UNKNOWN",
        message:pendingSku?"Google Play sale is being prepared for this pass.":"Unknown pass tier."},{status:pendingSku?503:400});
    }
    return json({
      ok: true,
      data: {
        provider: "GOOGLE_PLAY",
        product: resolveAppPassPurchaseProduct({ passTier, productId: pass.productId }),
        pricing: buildPassPricingShape(pass),
      },
    });
  }

  const publicProduct = publicFortuneProduct(url.searchParams.get('featureKey'));
  if (publicProduct) return publicProduct;
  const pricing = resolvePricing({
    categoryKey: url.searchParams.get("categoryKey"),
    subFeatureKey: url.searchParams.get("subFeatureKey"),
    featureKey: url.searchParams.get("featureKey"),
    reason: url.searchParams.get("reason"),
  });
  const publicPricing = publicFortuneProduct(pricing?.featureKey);
  if (publicPricing) return publicPricing;
  const saleEnded = appStoreSaleClosedFailure(pricing?.featureKey);
  if (saleEnded) return saleEnded;
  const product = resolveProduct(pricing, env, {
    productType: url.searchParams.get("productType"),
  });
  return json({
    ok: true,
    data: {
      provider: "GOOGLE_PLAY",
      product,
      pricing,
    },
  });
}

/**
 * 앱에서 무료로 통과시키는 저가 콘텐츠의 접근 허가.
 *
 * 웹 ₩500 이하는 인상해도 Play KRW 최저 판매가를 밑돌 수 있어 SKU를 만들지 않았다.
 * 결제가 없으니 Payment 기록도 남기지 않고 접근만 열어준다. "무료인지"는 서버 가격표로만
 * 판정한다 — 클라이언트가 무료라고 주장하는 것을 믿으면 전 기능이 공짜가 된다.
 */
async function handleFreeGrant(request, env) {
  const auth = await requireAuth(request, env);
  const body = await readJson(request);
  const publicProduct = publicFortuneProduct(body?.featureKey);
  if (publicProduct) return publicProduct;
  const pricing = resolvePricing(body);
  const publicPricing = publicFortuneProduct(pricing?.featureKey);
  if (publicPricing) return publicPricing;
  const saleEnded = appStoreSaleClosedFailure(pricing?.featureKey);
  if (saleEnded) return saleEnded;
  const product = resolveProduct(pricing, env, body);

  if (!product.freeInApp) {
    return json({ ok: false, code: "APP_STORE_PRODUCT_NOT_FREE", message: "This product requires payment." }, { status: 400 });
  }

  const requestId = cleanText(body.requestId || body.idempotencyKey).slice(0, 120);
  return json({
    ok: true,
    message: "Free in app.",
    data: {
      provider: "GOOGLE_PLAY",
      freeInApp: true,
      pricing,
      consume: {
        transactionId: `free:${product.featureKey}:${requestId}`,
        purchaseId: `free:${product.featureKey}:${requestId}`,
        featureKey: product.featureKey,
        chargedCoins: 0,
        accessType: "single_purchase",
        accessMethod: "FREE_IN_APP",
        paymentMethod: "FREE_IN_APP",
        amountKRW: 0,
        requestId,
      },
      accessGrant: {
        ok: true,
        accessType: "single_purchase",
        accessMethod: "FREE_IN_APP",
        paymentMethod: "FREE_IN_APP",
        featureKey: product.featureKey,
        requestId,
        reportId: cleanText(body.reportId),
        sessionId: cleanText(body.sessionId || body.reportSessionId),
        paidAt: new Date().toISOString(),
      },
      balance: 0,
      user: { id: String(auth.userId || "") },
      unlockMap: { [product.featureKey]: true },
      freeBySubscription: false,
    },
  });
}

/**
 * 결제 의도 기록. launchBillingFlow 직전에 호출한다.
 *
 * 티어 SKU라 productId만으로는 featureKey를 알 수 없어, 결제 도중 앱이 죽은 고아 구매를
 * 복구할 때 이 기록이 유일한 단서가 된다.
 */
async function handleGoogleIntent(request, env) {
  const auth = await requireAuth(request, env);
  const body = await readJson(request);
  const knownPass = findAppStoreProductById(cleanText(body.productId));
  const isPassPurchase = Boolean(cleanText(body.passTier)) || knownPass?.kind === "pass";
  const publicIntent = !isPassPurchase && publicFortuneIntentFailure(body?.featureKey);
  if (publicIntent) return publicIntent;
  const product = isPassPurchase
    ? resolveAppPassPurchaseProduct({ ...body, passTier: body.passTier || knownPass?.passTier })
    : resolveProduct(resolvePricing(body), env, body);

  if (isPassPurchase) {
    const { assertPassSaleAllowed } = await import("../lib/pass-sale-policy.js");
    assertPassSaleAllowed({ ...currentPassPlan(product.passTier), passPolicyVersion: product.passPolicyVersion }, "googlePlay");
  }

  const publicResolvedIntent = !isPassPurchase && publicFortuneIntentFailure(product.featureKey);
  if (publicResolvedIntent) return publicResolvedIntent;
  if (product.freeInApp) {
    return json({ ok: false, code: "APP_STORE_PRODUCT_FREE_IN_APP", message: "This content is free in the app." }, { status: 400 });
  }

  await connectDb(env);
  // 🔴 출생 기반 키는 Play 결제창을 열기 전에 이 계정 저장 프로필(궁합은 상대 프로필도)로 신원을 만든다.
  // 프로필 없이 결제가 끝나면 지급 대상이 없어 돈만 받고 해금을 못 쓰는 주문이 된다.
  let birthIdentity = null;
  if (isBirthScopedProduct(product)) {
    try {
      birthIdentity = await resolveBirthUnlockIdentity({
        userId: auth.userId,
        profileId: cleanProfileId(body.profileId || body.selectedProfileId),
        partnerProfileId: cleanProfileId(body.partnerProfileId),
        featureKey: product.featureKey,
      });
    } catch (error) {
      if (!isBirthUnlockIdentityError(error)) throw error;
      return birthIdentityErrorResponse(error);
    }
    // 같은 계정·같은 출생 정보로 이미 산 콘텐츠면 Play 결제창을 열지 않는다(중복 결제 방지).
    // 응답 모양은 웹 단건 결제 준비(payments.js)의 alreadyUnlocked 응답과 같다.
    const owned = await findActivePaidContentUnlock({
      userId: String(auth.userId),
      profileId: birthIdentity.profileId,
      partnerProfileId: birthIdentity.partnerProfileId,
      featureKey: product.featureKey,
      birthIdentity,
    });
    if (owned) {
      return json({
        ok: true,
        alreadyUnlocked: true,
        profileId: birthIdentity.profileId,
        featureKey: product.featureKey,
        data: { alreadyUnlocked: true, featureKey: product.featureKey, unlockMap: { [product.featureKey]: true } },
      });
    }
  }
  // 보유(묶음 보유 포함)는 위에서 이미 열었다. 보유가 아니면 신규 결제 의도를 만들지 않는다.
  if (!isPassPurchase) {
    const saleEnded = appStoreSaleClosedFailure(product.featureKey);
    if (saleEnded) return saleEnded;
  }
  const now = Date.now();
  const intent = await AppPurchaseIntent.create({
    userId: new mongoose.Types.ObjectId(String(auth.userId)),
    featureKey: product.featureKey,
    productId: product.productId,
    productType: product.productType,
    passTier: cleanText(product.passTier),
    requestId: cleanText(body.requestId || body.idempotencyKey).slice(0, 120),
    profileId: birthIdentity ? birthIdentity.profileId : cleanText(body.profileId || body.selectedProfileId).slice(0, 120),
    ...(birthIdentity ? {
      partnerProfileId: birthIdentity.partnerProfileId,
      birthKey: birthIdentity.birthKey,
      partnerBirthKey: birthIdentity.partnerBirthKey,
    } : {}),
    reportId: cleanText(body.reportId).slice(0, 120),
    sessionId: cleanText(body.sessionId || body.reportSessionId).slice(0, 120),
    status: "OPEN",
    expiresAt: new Date(now + APP_PURCHASE_INTENT_TTL_MS),
  });

  return json({
    ok: true,
    data: {
      provider: "GOOGLE_PLAY",
      intentId: String(intent._id || ""),
      obfuscatedProfileId: `cd-intent:${String(intent._id)}`,
      product,
      // 앱은 이 값을 launchBillingFlow의 obfuscatedAccountId로 주입해야 한다.
      obfuscatedAccountId: await obfuscatedAccountIdForUser(auth.userId),
    },
  });
}

function buildAccessGrant({ payment, pricing, requestId, body }) {
  return {
    ok: true,
    accessType: "single_purchase",
    accessMethod: "DIRECT_KRW",
    paymentMethod: "GOOGLE_PLAY",
    purchaseId: String(payment?._id || ""),
    merchantUid: cleanText(payment?.merchantUid),
    featureKey: cleanText(pricing?.featureKey || body.featureKey),
    requestId,
    reportId: cleanText(payment?.reportId),
    sessionId: cleanText(payment?.sessionId),
    evidenceId: String(payment?._id || ""),
    paidAt: payment?.paidAt ? new Date(payment.paidAt).toISOString() : new Date().toISOString(),
  };
}

async function persistGooglePurchase({ auth, env, pricing, product, body, googlePurchase, intent = null }) {
  await connectDb(env);
  const userId = new mongoose.Types.ObjectId(String(auth.userId));
  const now = new Date();
  const purchaseToken = cleanText(body.purchaseToken);
  const tokenHash = await purchaseTokenHash(purchaseToken);
  const impUid = `google:${tokenHash}`;
  const merchantUid = cleanText(body.orderId) || `google:${product.productId}:${tokenHash.slice(0, 24)}`;
  const requestId = cleanText(body.requestId || body.idempotencyKey || merchantUid).slice(0, 120);
  const appAmountKRW = Number(product.amountKRW || 0);
  const existing = await Payment.findOne({ impUid }).lean();
  if (existing) {
    const existingUserId = String(existing.userId || "");
    const existingFeatureKey = cleanText(existing.featureKey);
    const existingProductId = cleanText(existing.productId || existing.pricingSnapshot?.productId);
    if (existingUserId !== String(userId) || (existingFeatureKey && existingFeatureKey !== product.featureKey) || (existingProductId && existingProductId !== product.productId)) {
      const error = new Error("Google Play purchase token was already used for another entitlement.");
      error.code = "GOOGLE_PLAY_PURCHASE_TOKEN_REPLAY";
      error.status = 409;
      throw error;
    }
    if (existing.status === "cancelled" || existing.status === "refunded") {
      throw Object.assign(new Error("This purchase was refunded."), { code: "GOOGLE_PLAY_PURCHASE_REVOKED", status: 409 });
    }
    const user = await applyEntitlementUpdate({ userId, product, googlePurchase, now, passOrderId: impUid });
    // 재검증은 **이 결제에 저장된 스냅샷**으로만 다시 지급한다(지급 도중 실패한 결제의 복구). 스냅샷이 없는
    // 결제(보류·전환 이전 기록)는 지금 프로필로 다시 계산하지 않는다 — 관리자 검토·마이그레이션 몫이다.
    const birthUnlock = isBirthScopedProduct(product)
      ? await grantGoogleBirthUnlock({ payment: existing, product, pricing, identity: birthIdentityFromSnapshot(existing.pricingSnapshot) })
      : null;
    return { payment: existing, user, requestId: existing.requestId || requestId, idempotent: true, birthUnlock };
  }

  const birthResolution = isBirthScopedProduct(product)
    ? await resolveGoogleBirthUnlock({ auth, product, body, intent })
    : null;
  const birthIdentity = birthResolution?.identity || null;
  const birthHoldCode = birthResolution && !birthIdentity ? cleanText(birthResolution.error?.code) || "MISSING_PROFILE_ID" : "";

  const payment = await Payment.create({
    userId,
    impUid,
    merchantUid,
    idempotencyKey: cleanText(body.idempotencyKey || requestId),
    // 실제 청구액은 웹가가 아니라 Play에 등록된 앱 티어 가격이다. 웹가를 기록하면
    // 정산 대조가 통째로 어긋난다(웹 ₩10,000 기능이 앱에선 ₩12,900).
    paymentAmount: appAmountKRW,
    expectedChargedPoints: Number(pricing.coinPrice || pricing.cost || 0),
    chargedPoints: 0,
    featureKey: product.featureKey,
    productId: product.productId,
    coinPrice: Number(pricing.coinPrice || pricing.cost || 0),
    membershipCreditCost: Number(pricing.membershipCreditCost || calculateMembershipCreditCost(Number(pricing.coinPrice || pricing.cost || 0))),
    accessType: "single_purchase",
    requestId,
    reportId: cleanText(body.reportId).slice(0, 120),
    sessionId: cleanText(body.sessionId || body.reportSessionId).slice(0, 120),
    pricingSnapshot: {
      ...pricing,
      provider: "GOOGLE_PLAY",
      productId: product.productId,
      productType: product.productType,
      packageName: cleanText(body.packageName),
      requestId,
      // 웹가는 대조용으로 남기고, 앱 확정가를 정본으로 덮어쓴다.
      webAmountKRW: Number(pricing.amountKRW || pricing.cashPrice || 0),
      amountKRW: appAmountKRW,
      cashPrice: appAmountKRW,
      appBillingType: product.billingType || "",
      appProductKind: product.kind || "content",
      ...birthSnapshotFields(birthIdentity),
      ...(birthHoldCode ? { birthUnlockReviewRequired: true, birthUnlockHoldCode: birthHoldCode } : {}),
    },
    metadata: {
      provider: "GOOGLE_PLAY",
      purchaseTokenHash: tokenHash,
      orderId: cleanText(body.orderId),
      googlePurchase,
    },
    paymentMethod: "GOOGLE_PLAY",
    status: "success",
    orderState: "PAID_VERIFIED",
    paymentType: product.kind === "pass" ? "membership_pass" : "digital_content",
    subscriptionTier: cleanText(product.passTier || product.subscriptionTier),
    rawPortOne: {
      provider: "GOOGLE_PLAY",
      purchaseTokenHash: tokenHash,
      googlePurchase,
    },
    // 출생 기반 키인데 지급할 프로필이 없다: Play 결제는 이미 끝났으므로 계정 단위로 대체 지급하지 않고 관리자 검토로 남긴다.
    ...(birthHoldCode ? {
      failureCode: "delivery_failed_manual_review",
      failureStage: "google_birth_unlock_identity",
      failureMessage: `Birth-scoped unlock has no owned profile (${birthHoldCode}).`,
    } : {}),
  });

  const user = await applyEntitlementUpdate({ userId, product, googlePurchase, now, passOrderId: impUid });
  const paymentDoc = payment.toObject ? payment.toObject() : payment;
  const birthUnlock = birthResolution
    ? await grantGoogleBirthUnlock({ payment: paymentDoc, product, pricing, identity: birthIdentity, holdCode: birthHoldCode })
    : null;

  return { payment: paymentDoc, user, requestId, idempotent: false, birthUnlock };
}

const USER_ENTITLEMENT_PROJECTION = { points: 1, unlockedFeatures: 1, profileSubscription: 1 };

/**
 * 구매 → 권한 반영.
 *
 * 회당 결제(PER_USE)는 unlockedFeatures에 넣지 않는다. 넣으면 그 기능이 영구 해금으로
 * 굳어 두 번째 구매가 아예 불가능해진다(웹 coin-gate도 PER_USE는 권한을 남기지 않고
 * accessGrant만 발급한다). 앱에서의 재구매는 클라이언트 consume()이 열어준다.
 */
function buildEntitlementUpdate({ product, googlePurchase, now, priorSubscription = {}, passOrderId = "" }) {
  if (isPerUseProduct(product)) return null;

  const update = {
    $addToSet: {
      unlockedFeatures: product.featureKey,
      paidFeatures: product.featureKey,
    },
  };

  // 이용권은 기간·자동갱신 없음이라 Play `inapp`으로 판다. `subs`가 아니므로
  // productType이 아니라 passTier로 판정해야 한다.
  const passTier = normalizePassTier(cleanText(product.passTier || product.subscriptionTier));
  if (product.kind === "pass" && passTier) {
    // 🔴 재실행 가드. verify 는 같은 purchaseToken 으로 여러 번 들어온다(재전송·복원). 예전에는
    // 만료를 now+30일로 **덮어썼기** 때문에 재실행이 무해했지만, 아래에서 한도를 쌓게 된
    // 뒤로는 재실행 한 번이 한도 1회분을 공짜로 얹는다. 웹 카드 결제와 같은 필드로 막는다
    // (worker/payments/passes.js activatePassSubscription lastPassOrderId).
    if (passOrderId && String(priorSubscription?.lastPassOrderId || "") === String(passOrderId)) {
      return update;
    }
    // 같은 등급을 활성 중에 다시 사면 한도가 쌓인다(이용권 기간은 없다, 2026-10-11) — 웹 카드 결제와
    // 정확히 같은 규칙이다(profile-limits.js computePassExpiry · buildPassCycleFields).
    if (isPassPolicyConflict(priorSubscription || {}, product, now)) throw Object.assign(new Error("현재 이용권이 종료된 후 수령해 주세요."), { code: "PASS_POLICY_CONFLICT", status: 409 });
    const transition = evaluatePassTierTransition(priorSubscription, passTier, now);
    const expiresAt = googlePurchase?.expiryTimeMillis
      ? new Date(Number(googlePurchase.expiryTimeMillis))
      : computePassExpiry({ transition, paidAt: now, now });
    const cycle = buildPassCycleFields({ priorSubscription, tier: passTier, expiresAt, now, passPolicyVersion: passPolicyVersion(product) });
    update.$set = {
      "profileSubscription.tier": passTier,
      "profileSubscription.source": "card",
      "profileSubscription.planId": product.productId,
      "profileSubscription.passPolicyVersion": passPolicyVersion(product),
      "profileSubscription.productType": "membership_pass",
      "profileSubscription.passTier": passTier,
      "profileSubscription.startedAt": now,
      "profileSubscription.expiresAt": expiresAt,
      "profileSubscription.paymentMethod": "GOOGLE_PLAY",
      "profileSubscription.lastBillingAt": now,
      "profileSubscription.lastBillingStatus": "success",
      "profileSubscription.premiumUseCycleKey": cycle.premiumUseCycleKey,
      "profileSubscription.premiumUseCount": cycle.premiumUseCount,
      "profileSubscription.monthlySpendCoin": cycle.monthlySpendCoin,
      "profileSubscription.monthlyLimitCoin": cycle.monthlyLimitCoin,
      "profileSubscription.exhaustedPassRestore": buildExhaustedPassRestore({ priorSubscription, tier: passTier, now }),
    };
    if (passOrderId) update.$set["profileSubscription.lastPassOrderId"] = String(passOrderId);
  }
  return update;
}

export async function applyEntitlementUpdate({ userId, product, googlePurchase, now, passOrderId = "" }) {
  // 이용권만 직전 사이클을 먼저 읽는다 — 기간·한도를 쌓으려면 이전 만료일과 누적 사용액이
  // 필요하다. 회당/해금 상품은 왕복 수가 종전대로 1회다.
  const isPass = product?.kind === "pass" && Boolean(cleanText(product.passTier || product.subscriptionTier));
  if (isPass) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const existing = await User.findById(userId, { profileSubscription: 1, passGrantOrderIds: 1 }).lean();
      if (passOrderId && existing?.passGrantOrderIds?.includes(String(passOrderId))) return User.findById(userId, USER_ENTITLEMENT_PROJECTION).lean();
      const prior = existing?.profileSubscription || {};
      const passActivationUpdate = { ...buildEntitlementUpdate({ product, googlePurchase, now, priorSubscription: prior, passOrderId }) };
      if (passOrderId) passActivationUpdate.$addToSet.passGrantOrderIds = String(passOrderId);
      const filter = { _id: userId };
      for (const key of ["expiresAt", "monthlySpendCoin", "monthlyLimitCoin", "premiumUseCount", "lastPassOrderId"]) filter[`profileSubscription.${key}`] = prior[key] ?? null;
      if (passOrderId) filter.passGrantOrderIds = { $ne: String(passOrderId) };
      const user = await User.findOneAndUpdate(filter, passActivationUpdate, { returnDocument: "after", projection: USER_ENTITLEMENT_PROJECTION }).lean();
      if (user) return user;
    }
    throw Object.assign(new Error("이용권이 변경되었습니다. 구매 복원으로 다시 확인해 주세요."), { status: 409, code: "APP_PASS_GRANT_CONFLICT" });
  }
  const update = buildEntitlementUpdate({ product, googlePurchase, now, passOrderId });
  if (!update) {
    return User.findById(userId, USER_ENTITLEMENT_PROJECTION).lean();
  }
  return User.findByIdAndUpdate(userId, update, {
    returnDocument: "after",
    projection: USER_ENTITLEMENT_PROJECTION,
  }).lean();
}

async function handleGoogleVerify(request, env) {
  const auth = await requireAuth(request, env);
  const body = await readJson(request);
  const knownPass = findAppStoreProductById(cleanText(body.productId));
  const isPassPurchase = Boolean(cleanText(body.passTier)) || knownPass?.kind === "pass";
  const pricing = isPassPurchase
    ? buildPassPricingShape(resolveAppPassProduct(cleanText(body.passTier || knownPass?.passTier), knownPass?.passPolicyVersion || "legacy") || {})
    : resolvePricing(body);
  const product = isPassPurchase
    ? resolveAppPassPurchaseProduct({ ...body, passTier: body.passTier || knownPass?.passTier })
    : resolveProduct(pricing, env, body);
  const requestedProductId = cleanText(body.productId);
  const purchaseToken = cleanText(body.purchaseToken);
  const packageName = cleanText(body.packageName || getEnv(env, "GOOGLE_PLAY_PACKAGE_NAME") || getEnv(env, "CODE_DESTINY_ANDROID_PACKAGE_ID") || "com.codedestiny.app");
  const expectedPackage = cleanText(getEnv(env, "GOOGLE_PLAY_PACKAGE_NAME") || getEnv(env, "CODE_DESTINY_ANDROID_PACKAGE_ID") || "com.codedestiny.app");
  if (packageName !== expectedPackage) return json({ ok: false, code: "GOOGLE_PLAY_PACKAGE_MISMATCH" }, { status: 400 });

  // 앱에서 무료로 통과시키는 저가 콘텐츠는 Play 상품 자체가 없다.
  if (product.freeInApp) {
    return json({ ok: false, code: "APP_STORE_PRODUCT_FREE_IN_APP", message: "This content is free in the app." }, { status: 400 });
  }
  if (!purchaseToken) return json({ ok: false, code: "PURCHASE_TOKEN_REQUIRED", message: "purchaseToken is required." }, { status: 400 });
  if (requestedProductId !== product.productId) {
    return json({ ok: false, code: "APP_STORE_PRODUCT_MISMATCH", message: "Google Play product does not match server pricing." }, { status: 400 });
  }

  const googlePurchase = await verifyGooglePurchase(env, {
    packageName,
    productId: product.productId,
    productType: product.productType,
    purchaseToken,
  });
  await assertPurchaseBelongsToUser(auth, googlePurchase, env, purchaseToken);
  const receiptIntent = await findReceiptPurchaseIntent(env, auth, googlePurchase, product.productId, purchaseToken);
  if (receiptIntent && receiptIntent.featureKey !== product.featureKey) {
    throw Object.assign(new Error("Purchase does not match the original consultation."), { code: "APP_STORE_INTENT_MISMATCH", status: 409 });
  }
  const persisted = await persistGooglePurchase({
    auth,
    env,
    pricing,
    product,
    body: { ...body, packageName, ...(receiptIntent ? {
      requestId: receiptIntent.requestId,
      profileId: receiptIntent.profileId,
      partnerProfileId: receiptIntent.partnerProfileId,
      reportId: receiptIntent.reportId,
      sessionId: receiptIntent.sessionId,
    } : {}) },
    googlePurchase,
    intent: receiptIntent,
  });
  await settlePurchaseIntent(env, auth.userId, product.productId, await purchaseTokenHash(purchaseToken), receiptIntent?._id);
  const acknowledged = await acknowledgeVerifiedGooglePurchase(env, product, {
    packageName,
    productId: product.productId,
    productType: product.productType,
    purchaseToken,
    googlePurchase,
  });
  const accessGrant = buildAccessGrant({
    payment: persisted.payment,
    pricing,
    requestId: persisted.requestId,
    body,
  });
  const unlockedFeatures = Array.isArray(persisted.user?.unlockedFeatures) ? persisted.user.unlockedFeatures : [product.featureKey];
  // 출생 기반 키가 보류(관리자 검토)되면 결제는 확정됐지만 해금은 아직 없다 — 열린 것처럼 안내하지 않는다.
  const birthUnlockHeld = persisted.birthUnlock?.adminReviewRequired === true;

  return json({
    ok: true,
    message: birthUnlockHeld
      ? "결제는 확인됐고 열람할 프로필 확인이 필요합니다. 환불은 진행되지 않았습니다."
      : "Google Play purchase verified.",
    data: {
      provider: "GOOGLE_PLAY",
      idempotent: persisted.idempotent,
      ...(persisted.birthUnlock ? { birthUnlock: persisted.birthUnlock } : {}),
      // 보류 주문은 프로필 선택 지급 목록(birth-profile-claim.js)에 잡힌다 — 사용자가 직접 프로필을 고른다.
      ...(birthUnlockHeld ? { adminReviewRequired: true, profileSelectionRequired: true } : {}),
      pricing,
      consume: {
        transactionId: String(persisted.payment?._id || ""),
        purchaseId: String(persisted.payment?._id || ""),
        featureKey: product.featureKey,
        chargedCoins: 0,
        accessType: "single_purchase",
        accessMethod: "DIRECT_KRW",
        paymentMethod: "GOOGLE_PLAY",
        amountKRW: Number(product.amountKRW || 0),
        requestId: persisted.requestId,
      },
      accessGrant,
      balance: Number(persisted.user?.points || 0),
      user: {
        id: String(auth.userId || ""),
        points: Number(persisted.user?.points || 0),
        unlockedFeatures,
        profileSubscription: persisted.user?.profileSubscription || null,
      },
      unlockedFeatures,
      unlockMap: { [product.featureKey]: !birthUnlockHeld },
      payment: {
        id: String(persisted.payment?._id || ""),
        provider: "GOOGLE_PLAY",
        productId: product.productId,
        productType: product.productType,
        acknowledged: acknowledged || isAcknowledgedPurchase(googlePurchase),
      },
      // 클라이언트는 이 값으로 consume 여부를 판단한다. 소비하지 않으면 다음 구매가
      // ITEM_ALREADY_OWNED로 막힌다 — 티어 SKU는 가격대별 공유라 한 기능만 사도
      // 그 가격대 전체가 잠긴다(shouldConsumePurchase 주석 참고).
      appPurchase: {
        billingType: product.billingType || "",
        shouldConsume: shouldConsumePurchase(product),
        purchaseToken,
        productId: product.productId,
        amountKRW: Number(product.amountKRW || 0),
      },
      freeBySubscription: false,
    },
  });
}

async function handleGoogleRestore(request, env) {
  const auth = await requireAuth(request, env);
  const body = await readJson(request).catch(() => ({}));
  const nativePurchases = Array.isArray(body?.purchases) ? body.purchases : [];
  const packageNameFallback = cleanText(body.packageName || getEnv(env, "GOOGLE_PLAY_PACKAGE_NAME") || getEnv(env, "CODE_DESTINY_ANDROID_PACKAGE_ID") || "com.codedestiny.app");
  const restoredPurchases = [];
  const failedPurchases = [];

  if (nativePurchases.length) {
    for (const nativePurchase of nativePurchases.slice(0, 100)) {
      const productId = cleanText(nativePurchase?.productId);
      const purchaseToken = cleanText(nativePurchase?.purchaseToken);
      const productType = normalizeGoogleProductType(nativePurchase?.productType);
      const packageName = cleanText(nativePurchase?.packageName || packageNameFallback);

      try {
        const expectedPackage = cleanText(getEnv(env, "GOOGLE_PLAY_PACKAGE_NAME") || getEnv(env, "CODE_DESTINY_ANDROID_PACKAGE_ID") || "com.codedestiny.app");
        if (packageName !== expectedPackage) {
          throw Object.assign(new Error("Purchase package does not match this app."), { code: "GOOGLE_PLAY_PACKAGE_MISMATCH", status: 400 });
        }
        if (!productId || !purchaseToken) {
          const error = new Error("Google Play productId and purchaseToken are required.");
          error.code = "PURCHASE_RESTORE_INPUT_INVALID";
          error.status = 400;
          throw error;
        }

        const googlePurchase = await verifyGooglePurchase(env, {
          packageName, productId, productType, purchaseToken,
        });
        await assertPurchaseBelongsToUser(auth, googlePurchase, env, purchaseToken);
        const receiptIntent = await findReceiptPurchaseIntent(env, auth, googlePurchase, productId, purchaseToken);
        const { pricing, product, intent } = await resolveProductByProductId(env, {
          ...body,
          ...nativePurchase,
          productId,
          productType,
        }, auth, receiptIntent);
        const persisted = await persistGooglePurchase({
          auth,
          env,
          pricing,
          product,
          body: {
            ...body,
            ...nativePurchase,
            packageName,
            // A Play receipt has no consultation request ID. Recover the original
            // server-side intent before consuming the purchase, so a killed app
            // can still attach this payment to the same saved consultation.
            requestId: intent ? intent.requestId : nativePurchase?.requestId || body.requestId,
            profileId: intent ? intent.profileId : nativePurchase?.profileId || body.profileId,
            partnerProfileId: intent ? intent.partnerProfileId : nativePurchase?.partnerProfileId || body.partnerProfileId,
            reportId: intent ? intent.reportId : nativePurchase?.reportId || body.reportId,
            sessionId: intent ? intent.sessionId : nativePurchase?.sessionId || body.sessionId,
            reportSessionId: intent ? intent.sessionId : nativePurchase?.reportSessionId || body.reportSessionId,
            productId: product.productId,
            productType: product.productType,
            purchaseToken,
            idempotencyKey: cleanText(nativePurchase?.orderId) || cleanText(body?.idempotencyKey),
          },
          googlePurchase,
          intent,
        });
        const acknowledged = await acknowledgeVerifiedGooglePurchase(env, product, {
          packageName,
          productId: product.productId,
          productType: product.productType,
          purchaseToken,
          googlePurchase,
        });
        await settlePurchaseIntent(env, auth.userId, product.productId, await purchaseTokenHash(purchaseToken), intent?._id);
        restoredPurchases.push({
          id: String(persisted.payment?._id || ""),
          featureKey: product.featureKey,
          productId: product.productId,
          productType: product.productType,
          acknowledged: acknowledged || isAcknowledgedPurchase(googlePurchase),
          // 고아 구매는 지급 후 반드시 소비시켜야 다음 구매가 열린다(티어 SKU 공유).
          shouldConsume: shouldConsumePurchase(product),
          purchaseToken,
          ...(persisted.birthUnlock ? { birthUnlock: persisted.birthUnlock } : {}),
        });
      } catch (error) {
        failedPurchases.push({
          productId,
          code: cleanText(error?.code) || "PURCHASE_RESTORE_FAILED",
          message: cleanText(error?.message) || "Google Play purchase restore failed.",
        });
      }
    }
  }

  await connectDb(env);
  const rows = await Payment.find({
    userId: new mongoose.Types.ObjectId(String(auth.userId)),
    paymentMethod: "GOOGLE_PLAY",
    status: "success",
  })
    // 아래에서 실제로 읽는 필드는 이 5개뿐인데, projection 이 없어 Payment 문서를 통째로
    // (PG 원본 응답 rawPortOne 포함) 최대 200건 읽고 있었다. 응답 형태는 그대로다.
    .select("_id featureKey paymentType productId createdAt")
    .sort({ createdAt: -1 }).limit(200).lean();
  // 복원은 '영구 해금'만 되돌린다. 회당 결제(PER_USE)는 1회 소비로 끝난 거래라
  // 여기서 다시 unlockedFeatures에 넣으면 결제 없이 영구 무료가 되어버린다.
  const restorableRows = rows.filter((row) => (
    !isPerUsePaidFeatureKey(cleanText(row.featureKey))
    && row.paymentType !== "membership_pass"
  ));
  const featureKeys = Array.from(new Set(restorableRows.map((row) => cleanText(row.featureKey)).filter(Boolean)));
  if (featureKeys.length) {
    await User.findByIdAndUpdate(
      auth.userId,
      { $addToSet: { unlockedFeatures: { $each: featureKeys }, paidFeatures: { $each: featureKeys } } },
    );
  }
  // 방금 되살린 고아 구매도 응답 목록에 반영한다. 판정 기준은 위 restorableRows 와 동일하게
  // featureKey 종류로 한다 — 이제 모든 일회성 구매를 소비하므로(shouldConsumePurchase)
  // consume 여부로는 영구 해금과 회당 결제를 구분할 수 없다.
  for (const purchase of restoredPurchases) {
    const featureKey = cleanText(purchase.featureKey);
    if (!featureKey || isPerUsePaidFeatureKey(featureKey)) continue;
    if (!featureKeys.includes(featureKey)) featureKeys.push(featureKey);
  }
  return json({
    ok: true,
    data: {
      provider: "GOOGLE_PLAY",
      restoredFeatures: featureKeys,
      purchases: [
        ...restoredPurchases,
        ...restorableRows.map((row) => ({
          id: String(row._id || ""),
          featureKey: row.featureKey,
          productId: row.productId,
          // 이용권도 자동갱신이 없어 Play `inapp`으로 판다 — subs는 쓰지 않는다.
          productType: "inapp",
          createdAt: row.createdAt,
        })),
      ],
      failedPurchases,
    },
  });
}

function decodeBase64Json(value) {
  const input = cleanText(value);
  if (!input) return {};
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = `${normalized}${"=".repeat((4 - (normalized.length % 4)) % 4)}`;
  const text = typeof Buffer !== "undefined"
    ? Buffer.from(padded, "base64").toString("utf8")
    : decodeURIComponent(Array.from(atob(padded), (char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`).join(""));
  return JSON.parse(text);
}

/**
 * RTDN 요청 인증.
 *
 * Play RTDN 은 Cloud Pub/Sub 푸시 구독으로 전달된다. Pub/Sub 는 개발자가 정한 고정 토큰을
 * 헤더에 실어줄 수 없다 — 인증을 켜면 "signs a JWT and sends the JWT in the authorization
 * header"(cloud.google.com/pubsub/docs/push), 즉 Authorization 에는 Google 이 서명한 OIDC JWT 가
 * 들어온다. 그래서 헤더만 검사하면 정상 알림이 전부 401 로 거부된다.
 *
 * Pub/Sub 는 pushEndpoint URL 의 쿼리스트링을 그대로 보존하므로, 공유 토큰을 쿼리로 받는다.
 * (OIDC 이전 Google 이 권장하던 방식이다.)
 *   등록 URL: https://code-destiny.com/api/app-store/google/rtdn?token=<GOOGLE_PLAY_RTDN_TOKEN>
 *
 * 헤더 경로도 그대로 둔다 — 수동 재전송·헬스체크 등 Pub/Sub 가 아닌 호출을 위해서다.
 */
function requireGoogleRtdnToken(request, env) {
  const expected = cleanText(getEnv(env, "GOOGLE_PLAY_RTDN_TOKEN"));
  if (!expected) {
    const error = new Error("Google Play RTDN endpoint is not configured.");
    error.code = "GOOGLE_PLAY_RTDN_DISABLED";
    error.status = 503;
    throw error;
  }
  const authHeader = cleanText(request.headers.get("Authorization")).replace(/^Bearer\s+/i, "");
  const channelToken = cleanText(request.headers.get("X-Goog-Channel-Token") || request.headers.get("X-Google-Channel-Token"));
  let queryToken = "";
  try {
    queryToken = cleanText(new URL(request.url).searchParams.get("token"));
  } catch (e) { /* URL 파싱 실패는 토큰 없음으로 취급한다 */ }
  if (authHeader === expected || channelToken === expected || queryToken === expected) return;
  const error = new Error("Google Play RTDN token is invalid.");
  error.code = "GOOGLE_PLAY_RTDN_UNAUTHORIZED";
  error.status = 401;
  throw error;
}

function extractGoogleRtdnNotification(body) {
  const decoded = decodeBase64Json(body?.message?.data);
  const subscription = decoded?.subscriptionNotification || null;
  const oneTime = decoded?.oneTimeProductNotification || null;
  // 환불/취소/차지백은 voidedPurchaseNotification으로 온다. 이걸 읽지 않으면 환불이
  // 조용히 무시되어 콘텐츠가 회수되지 않는다.
  const voided = decoded?.voidedPurchaseNotification || null;
  const test = decoded?.testNotification || null;
  return {
    raw: decoded,
    packageName: cleanText(decoded?.packageName),
    purchaseToken: cleanText(subscription?.purchaseToken || oneTime?.purchaseToken || voided?.purchaseToken),
    productId: cleanText(subscription?.subscriptionId || oneTime?.sku),
    orderId: cleanText(voided?.orderId),
    productType: subscription || Number(voided?.productType) === 2 ? "subs" : "inapp",
    notificationType: subscription?.notificationType || oneTime?.notificationType || "",
    // voided는 조회 없이 곧바로 회수한다 — Google이 이미 환불을 확정한 상태다.
    voided: Boolean(voided),
    isTest: Boolean(test),
  };
}

async function updateActiveGoogleEntitlement({ payment, googlePurchase, notification }) {
  await Payment.findByIdAndUpdate(payment._id, {
    $set: {
      status: "success",
      orderState: "PAID_VERIFIED",
      "metadata.googlePurchase": googlePurchase,
      "metadata.googleRtdn": notification.raw,
      "rawPortOne.googlePurchase": googlePurchase,
      "rawPortOne.googleRtdn": notification.raw,
    },
  });
  const featureKey = cleanText(payment.featureKey);
  if (!featureKey) return;
  const update = {};
  /* 🔴 회당 결제(PER_USE)는 영구 해금 목록에 넣지 않는다 — 넣으면 결제 없이 영구 무료가 된다.
     같은 경계가 바로 위 복원 경로(restorableRows)에는 있는데 이 RTDN 경로에만 빠져 있었다.
     구독(subs)의 profileSubscription 갱신은 과금 유형과 무관하므로 그대로 둔다. */
  if (!isPerUsePaidFeatureKey(featureKey)) {
    update.$addToSet = { unlockedFeatures: featureKey, paidFeatures: featureKey };
  }
  if (notification.productType === "subs") {
    update.$set = {
      "profileSubscription.lastBillingStatus": "success",
      "profileSubscription.lastBillingAt": new Date(),
    };
    if (googlePurchase?.expiryTimeMillis) {
      update.$set["profileSubscription.expiresAt"] = new Date(Number(googlePurchase.expiryTimeMillis));
    }
  }
  if (Object.keys(update).length) await User.findByIdAndUpdate(payment.userId, update);
  // 출생 기반 키는 결제에 저장된 신원 스냅샷이 있을 때만 BIRTH 행을 다시 맞춘다(없으면 계정 단위로 대체하지 않는다).
  const birthIdentity = isBirthScopedUnlockFeatureKey(featureKey) && !isPerUsePaidFeatureKey(featureKey)
    ? birthIdentityFromSnapshot(payment.pricingSnapshot)
    : null;
  if (birthIdentity) {
    await grantGoogleBirthUnlock({ payment, product: { featureKey }, pricing: payment.pricingSnapshot, identity: birthIdentity });
  }
}

async function revokeGoogleEntitlement({ payment, googlePurchase, notification }) {
  const featureKey = cleanText(payment.featureKey);
  /* 🔴 회수는 **한 번만** 돈다. RTDN 에는 이벤트 중복 방지 테이블이 없어서 Google 이 같은
     voided 알림을 재전송하면 이 함수가 다시 불린다. $pull 자체는 멱등이라 그대로도 무해해
     보이지만, 그 사이 사용자가 **재구매**했다면 이야기가 다르다 — 재구매는 새 purchaseToken
     이라 다른 Payment 문서를 만들지만, 이 함수는 옛 Payment 의 featureKey 로 $pull 하므로
     방금 다시 산 권한을 도로 뺏는다.
     그래서 "취소 아님 → 취소" 전이에 성공한 요청만 사용자 문서를 건드린다. 진 요청은
     이미 처리된 재전송이므로 조용히 끝낸다. */
  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: "cancelled" } },
    {
      $set: {
        status: "cancelled",
        orderState: "CANCELLED",
        "metadata.googlePurchase": googlePurchase || null,
        "metadata.googleRtdn": notification.raw,
        "rawPortOne.googlePurchase": googlePurchase || null,
        "rawPortOne.googleRtdn": notification.raw,
      },
    },
  ).lean();
  if (!claimed) return;
  const update = featureKey
    ? { $pull: { unlockedFeatures: featureKey, paidFeatures: featureKey } }
    : {};
  // 이용권은 Play `inapp`으로 팔므로 notification.productType이 아니라 결제 기록의
  // paymentType으로 판정해야 한다(subs로 보면 이용권 환불 시 구독이 안 끊긴다).
  if (payment.paymentType === "membership_pass" || notification.productType === "subs") {
    update.$set = {
      "profileSubscription.lastBillingStatus": "cancelled",
      "profileSubscription.lastBillingAt": new Date(),
    };
  }
  if (Object.keys(update).length) await User.findByIdAndUpdate(payment.userId, update);
  // 출생 기반 키는 BIRTH 행이 해금 근거다 — 계정 배열만 빼면 환불 뒤에도 열린 채로 남는다.
  // 회수 대상은 이 결제(id) 행과 결제 시점 birthKey 스냅샷의 행뿐이다(content-unlocks 공용 회수기).
  if (featureKey && isBirthScopedUnlockFeatureKey(featureKey)) {
    await revokePaymentContentAccess({
      payment,
      revokedStatus: CONTENT_ENTITLEMENT_STATUSES.REFUNDED,
      reason: "google_play_voided",
    });
  }
}

async function handleGoogleRtdn(request, env) {
  requireGoogleRtdnToken(request, env);
  const body = await readJson(request);
  const notification = extractGoogleRtdnNotification(body);
  // Play Console "테스트 알림 보내기"는 구매 토큰이 없다 — 200으로 ack해야 연결이 확인된다.
  if (notification.isTest) {
    return json({ ok: true, data: { provider: "GOOGLE_PLAY", test: true } });
  }
  if (!notification.purchaseToken) {
    return json({ ok: true, data: { provider: "GOOGLE_PLAY", ignored: true, reason: "purchaseToken_missing" } });
  }

  await connectDb(env);
  const tokenHash = await purchaseTokenHash(notification.purchaseToken);
  const payment = await Payment.findOne({ impUid: `google:${tokenHash}` }).lean();
  if (!payment) {
    return json({ ok: true, data: { provider: "GOOGLE_PLAY", ignored: true, reason: "payment_not_found" } });
  }
  /* 이용권은 Play `inapp` 이라 환불 외의 알림은 PURCHASED 뿐이고, 그건 verify 가 이미 지급·소비했다.
     여기서 다시 조회하면 소비된 토큰은 products.get 이 실패할 수 있어(아래 voided 주석) 멀쩡한
     이용권을 revokeGoogleEntitlement 로 끊게 된다 — 환불(voided)만 아래에서 회수하고 나머지는 무시한다. */
  if (payment.paymentType === "membership_pass" && !notification.voided) {
    return json({
      ok: true,
      data: {
        provider: "GOOGLE_PLAY",
        ignored: true,
        reason: "membership_pass_non_voided",
      },
    });
  }

  const packageName = notification.packageName
    || cleanText(getEnv(env, "GOOGLE_PLAY_PACKAGE_NAME") || getEnv(env, "CODE_DESTINY_ANDROID_PACKAGE_ID") || "com.codedestiny.app");
  const productId = notification.productId || cleanText(payment.productId || payment.pricingSnapshot?.productId);

  // 환불/취소/차지백은 Google이 이미 확정한 사실이라 재조회 없이 곧바로 회수한다.
  // (소비된 구매는 products.get이 실패할 수 있어 조회에 기대면 회수를 놓친다)
  if (notification.voided) {
    await revokeGoogleEntitlement({ payment, googlePurchase: null, notification });
    return json({
      ok: true,
      data: {
        provider: "GOOGLE_PLAY",
        active: false,
        voided: true,
        featureKey: cleanText(payment.featureKey),
        productId,
        productType: notification.productType,
        notificationType: notification.notificationType,
      },
    });
  }

  if (!productId) {
    return json({ ok: true, data: { provider: "GOOGLE_PLAY", ignored: true, reason: "productId_missing" } });
  }
  let googlePurchase = null;
  let active = false;
  try {
    googlePurchase = await fetchGooglePurchase(env, {
      packageName,
      productId,
      productType: notification.productType,
      purchaseToken: notification.purchaseToken,
    });
    active = isVerifiedPurchase(googlePurchase, notification.productType);
  } catch (error) {
    // 권한·호출 한도·연결 오류는 구매 상태가 아니다. Pub/Sub가 재시도하도록 실패를 돌려준다.
    if (error?.googleStatus !== 404 && error?.googleStatus !== 410) {
      const retry = new Error("Google Play purchase status could not be confirmed.");
      retry.code = "GOOGLE_PLAY_RTDN_RETRY";
      retry.status = 502;
      throw retry;
    }
  }

  if (active) {
    await updateActiveGoogleEntitlement({ payment, googlePurchase, notification });
  } else {
    await revokeGoogleEntitlement({ payment, googlePurchase, notification });
  }

  return json({
    ok: true,
    data: {
      provider: "GOOGLE_PLAY",
      active,
      featureKey: cleanText(payment.featureKey),
      productId,
      productType: notification.productType,
      notificationType: notification.notificationType,
    },
  });
}

export async function handleAppStoreRoutes(request, env) {
  let path = "";
  try {
    const method = request.method.toUpperCase();
    path = getRoutePath(request, "/api/app-store");
    if (method === "GET" && path === "/products") return await handleProducts(request, env);
    if (method === "POST" && path === "/free-grant") return await handleFreeGrant(request, env);
    if (method === "POST" && path === "/google/intent") return await handleGoogleIntent(request, env);
    if (method === "POST" && path === "/google/verify") return await handleGoogleVerify(request, env);
    if (method === "POST" && path === "/google/restore") return await handleGoogleRestore(request, env);
    if (method === "POST" && path === "/google/rtdn") return await handleGoogleRtdn(request, env);
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    // PaymentError는 status를 오류표에 둔다. 판매 준비 중(PASS_SALE_NOT_READY)이 500이 되지 않게 표에서 읽는다.
    const status = Number(error?.status || error?.statusCode || (error instanceof PaymentError ? contractFor(error.code).status : 0));
    if (status >= 400 && status < 600) {
      return json({
        ok: false,
        code: cleanText(error?.code) || "APP_STORE_ERROR",
        message: cleanText(error?.message) || "App store request failed.",
      }, { status });
    }
    // exposeMessage 를 켜지 않는다 — 위 status 분기가 이미 저자가 쓴 메시지(결제 토큰 재사용 409 등)를
    // 그대로 돌려주므로, 여기 도달하는 것은 status 없는 예상 밖 오류뿐이다. 그 원문에는 Mongo 타임아웃의
    // Atlas 토폴로지나 스택 유래 문자열이 섞이고, 이 라우트는 결제 경로라 노출 대가가 크다.
    return handleRouteError(error, {
      request,
      env,
      trace: {
        route: "app-store",
        requestPath: `/api/app-store${path || ""}`,
        method: request?.method || "",
      },
    });
  }
}
