import {pinConsultationHistory, readConsultationHistory} from "../lib/consultation-life-history.js";
import { ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE, ZIWEI_BIRTH_TIME_REQUIRED_REASON } from "../../lib/ziwei/birth-time-requirement.mjs";
import {guardLifeHistoryContradiction} from "../../lib/life-calibration/personal-history-block.mjs";
import {workersAiInputTokenUpperBound} from "../../lib/workers-ai-input-token-limit.mjs";
import {analyzeQuestionIntent} from "../lib/question-intent.js";
import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { existingGgulPassAccess, deferStoredGgulDelivery, ggulNativeLeaseMs, ggulNativeBudgetMs } from '../lib/ggul-native-delivery.js';
import { pinAnswerVoice, selectAnswerVoice } from "../lib/consultation-answer-contract.js";
import {neoRefinementHistory,neoRefinementAllowance} from '../lib/neo-refinement-contract.js';
import { jsonSchemaFromExample } from "../lib/json-text-repair.js";
import { handleNeoStrategyBooks } from "./neo-strategy-books.js";
import { createHash } from "node:crypto";
import { getRoutePath, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { getAccessTokenSecret, getJwtAudience, getJwtIssuer, getOptionalUserFromRequest as webOptionalUser, isAuthDbInfraError } from "../lib/auth.js";
import { nativeTossContext } from '../toss/native-context.js';
import { TossError } from '../toss/policy.js';
const getOptionalUserFromRequest=(request,...args)=>nativeTossContext(request)?.auth||webOptionalUser(request,...args);
import { signJwt, verifyJwt } from "../lib/jwt.js";
import { connectDb, isTransientMongoError, mongoose, withMongoRetry } from "../lib/db.js";
import {
  NeoOperationRoomConsultation,
  PaidExecutionRecord,
  PointHistory,
  MonthlyCreditLedger,
  Payment,
  User,
} from "../lib/models.js";
import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { isStoredPaidResultRevoked } from "../lib/paid-result-revocation.js";
import { STUCK_LIVE_LEASE_MS, logStuckSettled, retryableFailureMeta, publicRetryState, reopenRetryableConsultation,
  markRetryableRefundDue, expireRetryableConsultations } from "../lib/paid-delivery-stuck.js";
import { countPaidReportBodyChars, dropRepeatedReportSentences, hasRepeatedReportPassage } from "../lib/paid-report-quality.js";
import { findMoonstoneSpendEvidence } from "../lib/moonstone-spend-proof.js";
import { getBillingFeaturePricing } from "../lib/billing-feature-registry.js";
import { calculateMembershipCreditCost } from "../lib/billing-policy.js";
import { canAccessPaidFeature, PAID_FEATURE_ACCESS_USER_PROJECTION } from "../lib/paid-feature-access.js";
// 이용권 정산 모듈은 db 트랜잭션 옵션까지 끌고 와 쓸 때만 불러온다(이 라우트를 db 대역으로 띄우는 테스트 보호).
const loadPerUsePaidAccess = () => import("../lib/nakshatra-paid-access.js");
import { callGeminiText } from "../lib/gemini.js";
import { isUnbilledGeminiFailure } from "../../lib/gemini-provider-errors.mjs";
import { getAmbientAiLocale, runWithAiLocale } from "../lib/ai-locale-context.js";
import { toAiLocale } from "../../lib/i18n/ai-locale.js";
import { isStagingLlmMockEnabled } from "../lib/staging-llm-mock.js";
import {SYNC_LLM_TIMEOUT_CEILING_MS, PAID_LLM_PARTS_PER_REQUEST } from "../lib/sync-llm-timeout.js";
import { createLlmCacheStore } from "../lib/llm-cache-store.js";
import { calculateLifeBookAiSaju } from "../lib/life-book-ai-saju.js";
import { buildLuckJudgement, buildNatalJudgementFacts } from "../lib/saju-luck-judgement.js";
import { approvedSajuLabels, lifeBookPillars, overlayApprovedLifeBookChart, sajuAuthorityOn } from "../lib/saju-authority-consumer.js";
import { selectShinsalFacts, shinsalFactsPinned } from "../lib/engine-rollout.js";
import { TRAIT_FIRST_META_V2 } from "../lib/trait-profile/index.js";
import { TRAIT_PACK_VOICE, buildTraitPack, traitPackOf, traitPackOn } from "../lib/consultation-trait-pack.js";
import { systemTraitProfile } from "../lib/consultation-trait-source.js";
import { calculateZiweiConsumerChart } from "../lib/ziwei-consumer-chart.js";
import { describeBrightness, formatStarWithBrightness } from "../lib/ziwei-ai-chart.js";
import { calculateVedicAiChart } from "../lib/vedic-ai-chart.js";
import { prepareAstroPremiumCalculation } from "../lib/astro-premium-generator.js";
import {
  completeServiceExecution,
  failServiceExecution,
  startServiceExecution,
} from "../lib/service-execution-task.js";
import { autoRefundSinglePaymentDeliveryFailure } from "../lib/payment-refund.js";
import {
  buildNeoCompat,
  NEO_COMPAT_METHODS,
  NEO_COMPAT_TOPIC_KEY,
  neoVedicMoonLongitude,
  NEO_RELATIONSHIP_STATUSES,
  normalizeTopicKey,
} from "../lib/neo-operation-room-compat.js";
import { assembleNakshatraCompat } from "../lib/nakshatra-compat.js";
import { buildNeoAstroSynastry } from "../lib/neo-synastry.js";
import { scopeConnection } from "../lib/db-scope-connection.js";
import { claimRequestBillingEvidence, evidenceClaimErrorBody, releaseRequestBillingEvidence } from "../lib/billing-evidence-claim.js";
import {
  NEO_SHINSAL_PROMPT_BUDGET,
  NEO_PROMPT_VERSION,
  buildPreviousAdviceLog,
  neoCompatInitialSections,
  NEO_INITIAL_SECTIONS,
  NEO_REFINED_SECTIONS,
  buildNeoInitialSectionPrompt,
  buildNeoRefinedSectionPrompt,
  parseNeoSectionResponse,
  mergeNeoInitialSections,
  mergeNeoRefinedSections,
  neoRegisterDrift,
  NEO_PARTNER_TRAIT_CHAPTERS,
  NEO_TRAIT_CHAPTERS,
  supplementNeoTraits,
} from "../lib/neo-operation-room-prompt.js";

const SERVICE_KEY = "neo-operation-room";
const FEATURE_KEY = "neo-operation-room-consultation";
const ACCESS_TOKEN_TYPE = "neo-operation-room-access";
const ACCESS_TOKEN_TTL = "45m";
// 백그라운드 생성(14챕터)이 완주하는 최악 시간을 덮는 신선도 창. 이 창 안의 재-POST는 2차 생성을
// 기동하지 않고 202로 흡수돼 이중 작업/이중 과금을 막는다.
const GENERATION_FRESHNESS_MS = 120000;
const TITLE = "네오의 팩폭 작전실";
const LOGIN_REQUIRED_MESSAGE = "작전을 시작하려면 로그인이 필요하다. 로그인하고 다시 앉아라.";
const PAYMENT_VERIFY_FAILED_MESSAGE = "결제나 이용권 확인이 끝나지 않았다. 권한을 확인한 뒤 다시 시도해라.";
const INVALID_INPUT_MESSAGE = "작전 정보가 부족하다. 출생정보, 분석 방식, 주제, 강도, 질문을 다시 확인해라.";
const CALCULATION_ERROR_MESSAGE = "운명의 계산 지도를 펼치는 중 문제가 생겼다. 입력값을 확인하고 다시 시도해라.";
const LLM_ERROR_MESSAGE = "작전 브리핑 작성에 실패했다. 이용권이나 결제 권한은 보존되니 다시 시도해라.";
// 🔴 카드 단건 결제가 실제로 환불된 경우에만 쓴다 — 위 LLM_ERROR_MESSAGE 의 "결제 권한은 보존"과
//    정반대의 사실이라, 환불하고도 저 문구를 내보내면 사용자는 재시도가 무료라고 믿고 결제창을 다시 만난다.
const CARD_REFUNDED_MESSAGE = "브리핑을 완성하지 못했다. 결제한 금액은 자동으로 환불되니 확인하고 다시 시도해라.";
const REFINEMENT_RETRY_MESSAGE = "수정 명령서를 끝까지 완성하지 못했다. 포함된 현실 점검 횟수는 쓰지 않았으니 같은 답변으로 다시 요청해라. 첫 브리핑은 그대로 열린다.";
// 🔴 PortOne 취소 사유와 결제 로그에 남는 문구다. LLM_ERROR_MESSAGE("결제 권한은 보존")를 넘기면
//    실제로 환불한 기록에 정반대 사실이 적힌다(2026-10-30 네오 자동 환불 건).
const AUTO_REFUND_REASON = "네오의 팩폭 작전실 브리핑을 생성하지 못해 자동 환불";
const SERVER_ERROR_MESSAGE = "작전실을 여는 중 문제가 생겼다. 결제 금액은 차감하지 않았다.";
const RESULT_NOT_FOUND_MESSAGE = "저장된 작전 브리핑을 찾지 못했다.";
const METHODS = new Set(["saju", "ziwei", "vedic", "astrology"]);
const INTENSITIES = new Set(["soft", "standard", "roar"]);
const RELATIONSHIP_STATUSES = new Set(NEO_RELATIONSHIP_STATUSES);
const MIN_QUESTION_LENGTH = 12;

function clean(value, maxLength = 0) {
  const text = String(value ?? "").trim();
  return maxLength > 0 ? text.slice(0, maxLength) : text;
}

function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function numberOrNull(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function sha256(value) {
  return createHash("sha256").update(String(value || "")).digest("hex");
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map((item) => stableJson(item)).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function readIdempotencyKey(request, body = {}) {
  return clean(body.idempotencyKey || body.attemptId || body.requestId || request.headers.get("Idempotency-Key"), 180);
}

function isValidDateKey(value) {
  const raw = clean(value, 10);
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day && year >= 1900 && year <= 2100;
}

function normalizeGender(value) {
  const text = clean(value).toLowerCase();
  if (["male", "m", "남", "남성"].includes(text)) return "male";
  if (["female", "f", "여", "여성"].includes(text)) return "female";
  if (["unknown", "none", "미선택"].includes(text)) return "unknown";
  return "";
}

function normalizeBirthInfo(source = {}) {
  const birth = asObject(source.birthInput || source.userProfile || source.birthInfo || source.birth);
  const birthPlace = asObject(birth.birthPlace || birth.place || source.birthPlace);
  const latitude = numberOrNull(birth.latitude ?? birth.lat ?? birthPlace.latitude ?? birthPlace.lat);
  const longitude = numberOrNull(birth.longitude ?? birth.lng ?? birth.lon ?? birthPlace.longitude ?? birthPlace.lng ?? birthPlace.lon);
  const birthTimeUnknown = birth.birthTimeUnknown === true || birth.birthTimeKnown === false;
  return {
    name: clean(birth.name || birth.nickname, 80),
    gender: normalizeGender(birth.gender),
    birthDate: clean(birth.birthDate, 10),
    birthTime: birthTimeUnknown ? "" : clean(birth.birthTime, 5),
    birthTimeUnknown,
    calendarType: clean(birth.calendarType).toLowerCase() === "lunar" ? "lunar" : "solar",
    isLeapMonth: birth.isLeapMonth === true || birth.leapMonth === true,
    city: clean(birth.city || birthPlace.city || birth.birthCity, 80),
    country: clean(birth.country || birthPlace.country, 80),
    timezone: clean(birth.timezone || birth.tz || birthPlace.timezone || birthPlace.timeZone, 80),
    latitude,
    longitude,
  };
}

function withBirthPlace(birthInfo) {
  return {
    ...birthInfo,
    birthPlace: {
      city: birthInfo.city,
      country: birthInfo.country,
      timezone: birthInfo.timezone,
      latitude: birthInfo.latitude,
      longitude: birthInfo.longitude,
    },
  };
}

/** 궁합을 지원하는 술수. 교차 엔진이 있는 술수만 들어간다(정본은 궁합 모듈이 들고 있다). */
const COMPAT_METHODS = new Set(NEO_COMPAT_METHODS);

/**
 * 궁합 모드(상대 명반 동반)로 볼지 판정한다.
 *
 * 🔴 연애·재회 주제에서만 궁합을 연다. 궁합 챕터 4개가 관계 전용이기 때문이다 — 특히
 *    교전 패턴 챕터는 연인 간 대화를 재구성하므로, 돈·직업 주제에서 열리면 상담이 주제를
 *    통째로 벗어난다. 주제는 자유 문자열로 오므로 normalizeTopicKey 로 정규화해 본다.
 * 🔴 자미두수에서만 궁합을 연다. 재사용하는 궁합 엔진(master-love-codex-compat)이 명반 교차를
 *    전제로 하기 때문이고, 사주·베다·점성술에는 대응하는 결정론 엔진이 없다.
 * 🔴 조건을 못 채운 상대 정보는 422 로 막지 않고 **버린다.** 이 값은 전부 선택 입력이라,
 *    거부하면 상대 칸을 실수로 건드린 사용자가 기존 1인 분석까지 못 하게 된다.
 */
function normalizePartnerBirthInfo(body, selectedMethod, topic) {
  if (!COMPAT_METHODS.has(selectedMethod)) return null;
  if (normalizeTopicKey(topic) !== NEO_COMPAT_TOPIC_KEY) return null;
  const source = body.partnerBirthInput || body.partnerBirthInfo || body.partner;
  if (!source || typeof source !== "object") return null;
  const partner = normalizeBirthInfo({ birthInput: source });
  if (!isValidDateKey(partner.birthDate)) return null;
  if (!partner.gender) return null;
  if (!partner.birthTimeUnknown && !partner.birthTime) return null;
  return withBirthPlace(partner);
}

function normalizeInput(body = {}) {
  const selectedMethod = clean(body.selectedMethod || body.method, 30);
  const topic = clean(body.topic, 120);
  const intensity = clean(body.intensity, 30);
  const question = clean(body.question || body.userQuestion, 1200);
  const birthInfo = normalizeBirthInfo(body);
  if (!METHODS.has(selectedMethod)) return { ok: false, message: INVALID_INPUT_MESSAGE };
  if (!topic) return { ok: false, message: INVALID_INPUT_MESSAGE };
  if (!INTENSITIES.has(intensity)) return { ok: false, message: INVALID_INPUT_MESSAGE };
  if (question.length < MIN_QUESTION_LENGTH) return { ok: false, message: INVALID_INPUT_MESSAGE };
  if (!isValidDateKey(birthInfo.birthDate)) return { ok: false, message: INVALID_INPUT_MESSAGE };
  if (!birthInfo.gender) return { ok: false, message: INVALID_INPUT_MESSAGE };
  if (!birthInfo.birthTimeUnknown && !birthInfo.birthTime) return { ok: false, message: INVALID_INPUT_MESSAGE };
  if ((selectedMethod === "vedic" || selectedMethod === "astrology") && !birthInfo.timezone) {
    return { ok: false, message: INVALID_INPUT_MESSAGE };
  }
  const partnerBirthInfo = normalizePartnerBirthInfo(body, selectedMethod, topic);
  const relationshipStatusRaw = clean(body.relationshipStatus, 20);
  const relationshipStatus = RELATIONSHIP_STATUSES.has(relationshipStatusRaw) ? relationshipStatusRaw : "";
  const input = {
    selectedMethod,
    topic,
    intensity,
    question,
    birthInfo: withBirthPlace(birthInfo),
  };
  // 🔴 궁합 모드가 아닐 때는 키를 **넣지 않는다**. null 이라도 실으면 stableJson 이 바뀌어
  //    기존 1인 상담의 inputHash 가 전부 갈리고, 30일 LLM 캐시가 통째로 무효화된다.
  if (partnerBirthInfo) {
    input.partnerBirthInfo = partnerBirthInfo;
    if (relationshipStatus) input.relationshipStatus = relationshipStatus;
  }
  return {
    ok: true,
    input,
    inputHash: sha256(stableJson(input)),
  };
}

function invalidInput(message = INVALID_INPUT_MESSAGE, status = 422) {
  return json({ ok: false, reason: "INVALID_INPUT", message }, { status });
}

function loginRequired() {
  return json({ ok: false, reason: "LOGIN_REQUIRED", message: LOGIN_REQUIRED_MESSAGE }, { status: 401 });
}

function serverError(message = SERVER_ERROR_MESSAGE, status = 500) {
  return json({ ok: false, reason: "SERVER_ERROR", message }, { status });
}

function getPricing() {
  const result = getBillingFeaturePricing({ featureKey: FEATURE_KEY });
  const pricing = result?.pricing || null;
  const coinPrice = Number(pricing?.coinPrice || pricing?.cost || 0);
  const amountKRW = Number(pricing?.amountKRW || pricing?.paymentAmount || coinPrice * 100);
  if (!result?.ok || !Number.isInteger(coinPrice) || coinPrice <= 0 || !Number.isInteger(amountKRW) || amountKRW <= 0) {
    const error = new Error("neo operation room price not found");
    error.code = "PRICE_NOT_FOUND";
    throw error;
  }
  return {
    pricing,
    coinPrice,
    amountKRW,
    membershipCreditCost: calculateMembershipCreditCost(coinPrice),
  };
}

function paymentRequired(pricing, idempotencyKey) {
  return json({
    ok: false,
    reason: "PAYMENT_REQUIRED",
    paymentPayload: {
      billingMode: "coin-gate",
      featureKey: FEATURE_KEY,
      serviceKey: SERVICE_KEY,
      serviceId: SERVICE_KEY,
      serviceType: FEATURE_KEY,
      categoryKey: "premium-consultation",
      subFeatureKey: FEATURE_KEY,
      contentId: FEATURE_KEY,
      contentType: SERVICE_KEY,
      title: TITLE,
      reason: TITLE,
      orderName: TITLE,
      cost: pricing.coinPrice,
      coinPrice: pricing.coinPrice,
      totalAmount: pricing.amountKRW,
      paymentAmount: pricing.amountKRW,
      amountKRW: pricing.amountKRW,
      amountKrw: pricing.amountKRW,
      currency: "KRW",
      membershipCreditCost: pricing.membershipCreditCost,
      requestId: idempotencyKey,
      idempotencyKey,
      checkoutEndpoint: "/api/billing/checkout",
      confirmEndpoint: "/api/billing/confirm",
      runtimeGate: {
        title: TITLE,
        reason: TITLE,
        featureKey: FEATURE_KEY,
        categoryKey: "premium-consultation",
        subFeatureKey: FEATURE_KEY,
        serviceKey: SERVICE_KEY,
        cost: pricing.coinPrice,
        coinPrice: pricing.coinPrice,
        totalAmount: pricing.amountKRW,
        paymentAmount: pricing.amountKRW,
        amountKRW: pricing.amountKRW,
        amountKrw: pricing.amountKRW,
        membershipCreditCost: pricing.membershipCreditCost,
        productId: SERVICE_KEY,
        productType: SERVICE_KEY,
        serviceType: FEATURE_KEY,
        allowedPaymentModes: ["direct", "monthly", "pass"],
        requestId: idempotencyKey,
        idempotencyKey,
      },
    },
  }, { status: 402 });
}

async function createAccessToken(env, payload) {
  return signJwt(
    {
      typ: ACCESS_TOKEN_TYPE,
      serviceKey: SERVICE_KEY,
      featureKey: FEATURE_KEY,
      ...payload,
    },
    getAccessTokenSecret(env),
    {
      expiresIn: ACCESS_TOKEN_TTL,
      issuer: getJwtIssuer(env),
      audience: getJwtAudience(env),
    },
  );
}

async function verifyAccessToken(env, token) {
  const payload = await verifyJwt(token, getAccessTokenSecret(env), {
    issuer: getJwtIssuer(env),
    audience: getJwtAudience(env),
  });
  if (payload?.typ !== ACCESS_TOKEN_TYPE || payload?.serviceKey !== SERVICE_KEY || payload?.featureKey !== FEATURE_KEY) {
    const error = new Error("invalid access token");
    error.code = "INVALID_ACCESS_TOKEN";
    throw error;
  }
  return payload;
}

// 폴링(/result)에서 로그인 세션이 일시적으로 확인되지 않을 때, 헤더/쿼리의 네오 액세스 토큰으로 신원을 폴백한다.
// 서명·TTL·serviceKey/featureKey가 검증된 토큰의 userId만 신뢰하며, 그 값으로 자기 세션만 조회한다(조회 전용).
async function resolveResultUserIdFromToken(request, env) {
  const url = new URL(request.url);
  const token = clean(
    request.headers.get("x-neo-operation-room-access-token") || url.searchParams.get("accessToken"),
    2048,
  );
  if (!token) return "";
  try {
    const payload = await verifyAccessToken(env, token);
    const userId = clean(payload?.userId);
    return mongoose.Types.ObjectId.isValid(userId) ? userId : "";
  } catch (error) {
    return "";
  }
}

async function loadUser(userId) {
  if (!mongoose.Types.ObjectId.isValid(String(userId || ""))) return null;
  return User.findById(userId)
    .select("role profileSubscription paidFeatures unlockedFeatures licenses monthlySubscription subscription membership membershipPass pass entitlement licensePass accessGateResult plan planId productId subscriptionTier membershipTier passTier status subscriptionStatus membershipStatus isActive isSubscribed expiresAt")
    .lean();
}

function mapPaidFeatureAccessType(decision = {}) {
  const haystack = [
    decision.accessSource,
    decision.licenseType,
    decision.reason,
    decision.subscriptionStatus,
  ].map((item) => clean(item, 100).toLowerCase()).join(" ");
  if (/admin/.test(haystack)) return "admin";
  if (/monthly|subscription|membership_credit/.test(haystack)) return "subscription";
  if (/pass|family|license/.test(haystack)) return "pass";
  return "paid";
}

function isReusablePaidFeatureAccess(decision = {}) {
  if (!decision?.allowed) return false;
  const haystack = [
    decision.accessSource,
    decision.licenseType,
    decision.reason,
    decision.subscriptionStatus,
  ].map((item) => clean(item, 100).toLowerCase()).join(" ");
  if (/single_purchase|already_purchased|paidfeatures/.test(haystack)) return false;
  return /admin|monthly|subscription|membership_credit|license|pass|family/.test(haystack);
}

async function resolveEnsureAccess(env, auth, pricing, idempotencyKey, inputHash) {
  await connectDb(env);
  // 풀 초기화(MongoPoolClearedError) 순간에도 접근 판정 read가 1회 실패로 죽지 않도록 재시도.
  const existing = await withMongoRetry(env, () => NeoOperationRoomConsultation.findOne({ userId: auth.userId, idempotencyKey }).lean());
  if (existing && clean(existing.inputHash) !== inputHash) {
    return { ok: false, reason: "INVALID_INPUT" };
  }
  if (existing?.status === "completed") {
    return { ok: true, accessType: clean(existing.accessType) || "paid", paymentId: clean(existing.paymentId, 160), existing };
  }
  if (existing?.status === "generating") {
    return { ok: true, accessType: clean(existing.accessType) || "paid", paymentId: clean(existing.paymentId, 160), existing };
  }
  // 인증 단계가 같은 문서를 이미 읽었으면 재조회하지 않는다(authUserDoc는 access-token 경로에만 붙으므로 폴백 유지).
  const user = auth.authUserDoc || await withMongoRetry(env, () => loadUser(auth.userId));
  if (!user) return { ok: false, reason: "LOGIN_REQUIRED" };
  if (clean(user.role).toLowerCase() === "admin" || clean(auth.role).toLowerCase() === "admin") {
    return { ok: true, accessType: "admin", paymentId: "" };
  }
  const decision = await canAccessPaidFeature(auth.userId, FEATURE_KEY, { env, reason: TITLE, userDoc: user });
  if (isReusablePaidFeatureAccess(decision)) {
    return {
      ok: true,
      accessType: mapPaidFeatureAccessType(decision),
      paymentId: "",
    };
  }
  return { ok: false, reason: "PAYMENT_REQUIRED" };
}

function paymentIdFromBody(body = {}) {
  const billingGate = asObject(body.billingGate || body.billing || body.billingResult || body.paymentContext || body._paymentContext);
  const payment = asObject(body.payment || billingGate.payment);
  const accessGrant = asObject(body.accessGrant || billingGate.accessGrant || billingGate.accessGateResult);
  const consume = asObject(body.consume || billingGate.consume);
  return clean(
    body.paymentId
      || body.transactionId
      || body.purchaseId
      || body.ledgerId
      || body.executionId
      || body.impUid
      || body.merchantUid
      || billingGate.paymentId
      || billingGate.transactionId
      || billingGate.purchaseId
      || payment.paymentId
      || payment.impUid
      || payment.merchantUid
      || accessGrant.paymentId
      || accessGrant.purchaseId
      || accessGrant.transactionId
      || accessGrant.evidenceId
      || consume.paymentId
      || consume.purchaseId
      || consume.transactionId
      || consume.evidenceId,
    160,
  );
}

function billingContextFromBody(body = {}) {
  const billingGate = asObject(body.billingGate || body.billing || body.billingResult || body.paymentContext || body._paymentContext);
  const consume = asObject(body.consume || billingGate.consume);
  const accessGrant = asObject(body.accessGrant || billingGate.accessGrant || billingGate.accessGateResult);
  const payment = asObject(body.payment || billingGate.payment);
  const pricing = asObject(body.pricing || billingGate.pricing);
  return {
    billingGate,
    consume,
    accessGrant,
    payment,
    pricing,
    accessType: clean(consume.accessType || accessGrant.accessType || billingGate.accessType || body.accessType).toLowerCase(),
    accessMethod: clean(consume.accessMethod || consume.paymentMethod || accessGrant.accessMethod || accessGrant.paymentMethod || billingGate.accessMethod || billingGate.paymentMode || body.accessMethod || body.paymentMode).toUpperCase(),
    featureKey: clean(consume.featureKey || accessGrant.featureKey || payment.featureKey || pricing.featureKey || billingGate.featureKey || body.featureKey),
    requestId: clean(consume.requestId || accessGrant.requestId || payment.requestId || billingGate.requestId || body.requestId || body.idempotencyKey, 180),
    transactionId: clean(consume.transactionId || accessGrant.transactionId || billingGate.transactionId || body.transactionId, 160),
    ledgerId: clean(consume.ledgerId || accessGrant.ledgerId || billingGate.ledgerId || body.ledgerId, 160),
    paymentId: paymentIdFromBody(body),
  };
}

async function hasPaidPayment(auth, paymentId, idempotencyKey) {
  const clauses = [];
  if (paymentId) clauses.push({ impUid: paymentId }, { merchantUid: paymentId }, { requestId: paymentId }, { idempotencyKey: paymentId });
  if (idempotencyKey) clauses.push({ requestId: idempotencyKey }, { idempotencyKey });
  if (!clauses.length) return null;
  return Payment.findOne({
    userId: auth.userId,
    featureKey: FEATURE_KEY,
    paymentType: "digital_content",
    status: { $in: ["paid", "success", "fulfilled"] },
    $or: clauses,
  }).sort({ updatedAt: -1, paidAt: -1, createdAt: -1 }).lean();
}

// 🔴 예전에는 클라이언트가 되돌려 준 ledgerId/transactionId 가 **유효 ObjectId 일 때만** 조회했다.
//    결제 V2 는 성공 응답에 ledgerId 를 비워 보내고 transactionId 자리에 requestId 문자열을 싣기
//    때문에(compat.legacyMoonstoneEnvelope) 두 분기가 모두 건너뛰어져 **월정석이 차감된 사용자가
//    항상 402 PAYMENT_VERIFY_FAILED** 를 받았다. 이제 증빙은 클라이언트 에코가 아니라 원장을
//    직접 읽는 정본(worker/lib/moonstone-spend-proof.js)이 판정한다.
async function hasMonthlyConsume(env, auth, ctx, idempotencyKey) {
  if (ctx.featureKey && ctx.featureKey !== FEATURE_KEY) return false;
  if (ctx.requestId && ctx.requestId !== idempotencyKey) return false;
  const evidence = await findMoonstoneSpendEvidence(env, {
    userId: auth.userId,
    featureKeys: [FEATURE_KEY, SERVICE_KEY],
    tokens: [idempotencyKey, ctx.requestId, ctx.ledgerId, ctx.transactionId, ctx.paymentId],
  });
  // 정본 원장 행을 돌려준다 — 결제 증빙 claim 은 본문 토큰이 아니라 이 ledgerId 로 잡는다.
  return evidence || null;
}

async function resolveStartAccess({ request, env, auth, body, normalized, pricing, idempotencyKey }) {
  if(nativeTossContext(request))return nativeTossContext(request).access(body,normalized,idempotencyKey);
  await connectDb(env);
  const token = clean(body?.accessToken || request.headers.get("x-neo-operation-room-access-token"));
  if (token) {
    const payload = await verifyAccessToken(env, token);
    if (clean(payload.userId) !== clean(auth.userId) || clean(payload.idempotencyKey) !== idempotencyKey || clean(payload.inputHash) !== normalized.inputHash) {
      return { ok: false, reason: "INVALID_INPUT", message: INVALID_INPUT_MESSAGE };
    }
    body = { ...body, paymentId: payload.paymentId || body.paymentId };
  }
  const ctx = billingContextFromBody(body);
  const tokens = [...new Set([idempotencyKey, ctx.paymentId, ctx.requestId, ctx.transactionId, ctx.ledgerId].filter(Boolean))];
  const ids = tokens.flatMap(value => ["requestId", "idempotencyKey", "paymentId", "orderId", "impUid", "merchantUid", "executionId"].map(key => ({ [key]: value })));
  const metadataIds = tokens.flatMap(value => ["sourceId", "metadata.requestId", "metadata.idempotencyKey", "metadata.transactionId"].map(key => ({ [key]: value })));
  const markers = ["refundedForServiceExecution", "coinRefundedForUnlockFailure", "monthlyCreditRefundedForServiceExecution", "refundedForUnlockFailure", "monthlyCreditRefundedForUnlockFailure", "monthlyCreditRefundedForLedgerFailure"].map(key => ({ [`metadata.${key}`]: true }));
  const revoked = ["refunded", "cancelled", "canceled", "REFUNDED", "CANCELLED"];
  const blocked = await Promise.all([
    PaidExecutionRecord.findOne({ userId: auth.userId, featureId: FEATURE_KEY, status: { $in: revoked }, $or: ids }).lean(),
    Payment.findOne({ userId: auth.userId, featureKey: FEATURE_KEY, status: { $in: revoked }, $or: ids }).lean(),
    PointHistory.findOne({ userId: auth.userId, featureKey: FEATURE_KEY, $and: [{ $or: metadataIds }, { $or: markers }] }).lean(),
    MonthlyCreditLedger.findOne({ userId: auth.userId, $and: [{ $or: [{ serviceKey: FEATURE_KEY }, { "metadata.featureKey": FEATURE_KEY }] }, { $or: metadataIds }, { $or: markers }] }).lean(),
  ]);
  if (blocked.some(Boolean)) return { ok: false, reason: "PAYMENT_REQUIRED" };
  const paidPayment = await withMongoRetry(env, () => hasPaidPayment(auth, ctx.paymentId, idempotencyKey));
  if (paidPayment) {
    return {
      ok: true,
      accessType: "paid",
      paymentId: clean(paidPayment.merchantUid || paidPayment.impUid || ctx.paymentId, 160),
      source: "payment",
      // 생성 실패 시 이 결제를 되짚을 열쇠다. 🔴 클라이언트가 준 ctx.paymentId 가 아니라 위
      // hasPaidPayment 가 {userId, featureKey, paymentType, status} 로 좁혀 찾은 문서의 _id 를 싣는다
      // — 조작된 식별자가 환불 대상으로 흘러들 여지를 남기지 않는다.
      paymentDocId: clean(paidPayment._id, 64),
    };
  }
  {
    const monthlyEvidence = await withMongoRetry(env, () => hasMonthlyConsume(env, auth, ctx, idempotencyKey));
    if (monthlyEvidence) {
      return {
        ok: true,
        accessType: "subscription",
        paymentId: ctx.transactionId || ctx.ledgerId || idempotencyKey,
        claimEvidenceId: clean(monthlyEvidence.ledgerId, 160),
        source: "billing-gate",
        executionSourceTransactionId: ctx.transactionId,
        executionPayment: body.payment,
        billingContext: ctx,
      };
    }
  }
  const user = await withMongoRetry(env, () => loadUser(auth.userId));
  if (!user) return { ok: false, reason: "LOGIN_REQUIRED" };
  if (clean(user.role).toLowerCase() === "admin") return { ok: true, accessType: "admin", paymentId: "", source: "server" };
  if (auth.requireExisting) return existingGgulPassAccess({ userId: auth.userId, user: user, featureKey: FEATURE_KEY, requestId: idempotencyKey });

  const decision = await canAccessPaidFeature(auth.userId, FEATURE_KEY, { env, reason: TITLE, userDoc: user });
  if (isReusablePaidFeatureAccess(decision) && mapPaidFeatureAccessType(decision) === "pass") {
    if ((!ctx.featureKey || ctx.featureKey === FEATURE_KEY) && (!ctx.requestId || ctx.requestId === idempotencyKey)) {
      // 🔴 이용권 허용 판정은 읽기 전용이다(2026-10-16). 이번 키로 이용권을 실제로 차감해야 연다.
      //    재개·재확인은 같은 키라 이미 차감한 기록을 인정한다(acceptSettled).
      const { settlePerUseAccessDecision } = await loadPerUsePaidAccess();
  const settled = await settlePerUseAccessDecision(env, { decision, userId: auth.userId, featureKey: FEATURE_KEY,
        coinPrice: pricing.coinPrice, requestId: idempotencyKey, acceptSettled: true });
      if (settled.allowed === null) throw resultStorageUnavailable(idempotencyKey);
      if (!settled.allowed) return { ok: false, reason: "PAYMENT_REQUIRED" };
      return {
        ok: true,
        accessType: "pass",
        paymentId: ctx.transactionId || ctx.paymentId || "",
        source: "billing-gate",
        executionSourceTransactionId: ctx.transactionId,
        executionPayment: body.payment,
        billingContext: ctx,
      };
    }
  }
  return { ok: false, reason: "PAYMENT_REQUIRED" };
}

function compactObject(value, maxEntries = 10) {
  const source = asObject(value);
  return Object.fromEntries(Object.entries(source).filter(([, item]) => item !== undefined && item !== null && item !== "").slice(0, maxEntries));
}

const EVIDENCE_TOKEN_ALIASES = Object.freeze({
  Sun: "태양", Moon: "달", Mars: "화성", Mercury: "수성", Jupiter: "목성", Venus: "금성", Saturn: "토성", Rahu: "라후", Ketu: "케투",
  Aries: "양자리", Taurus: "황소자리", Gemini: "쌍둥이자리", Cancer: "게자리", Leo: "사자자리", Virgo: "처녀자리",
  Libra: "천칭자리", Scorpio: "전갈자리", Sagittarius: "사수자리", Capricorn: "염소자리", Aquarius: "물병자리", Pisces: "물고기자리",
});

function buildEvidenceTokens(values) {
  const tokens = [];
  for (const value of values) {
    const token = clean(value, 60);
    if (!token || tokens.includes(token)) continue;
    // 한 글자 한글 토큰(지지 등)은 일반 단어와 오탐 매칭되므로 제외 (한자 단일 글자는 허용)
    if (token.length < 2 && !/[一-鿿]/.test(token)) continue;
    tokens.push(token);
    const alias = EVIDENCE_TOKEN_ALIASES[token];
    if (alias && !tokens.includes(alias)) tokens.push(alias);
  }
  return tokens.slice(0, 24);
}

function compactSajuLuckCycle(cycle) {
  if (!cycle || typeof cycle !== "object") return null;
  return compactObject({
    pillar: cycle.pillar,
    startAge: cycle.startAge,
    endAge: cycle.endAge,
    startYear: cycle.startYear,
    endYear: cycle.endYear,
    stemTenGod: cycle.stemTenGod,
    isCurrent: cycle.isCurrent === true ? true : undefined,
  }, 8);
}

function summarizeSajuMajorLuck(majorLuck) {
  const source = asObject(majorLuck);
  if (source.available === false) {
    return { available: false, reason: clean(source.reason, 200) };
  }
  const currentCycle = compactSajuLuckCycle(source.currentCycle);
  return compactObject({
    available: true,
    direction: source.direction,
    startSolarDate: source.startSolarDate,
    currentCycle,
    cycles: safeArray(source.cycles).map(compactSajuLuckCycle).filter(Boolean).slice(0, 6),
  }, 6);
}

// S15: 원국 판정 + 지금 다루는 시기(현재 대운, 올해 — 대운을 바탕으로)만 판정한다. 평생 표는 싣지 않는다.
function neoSajuLuckJudgement(chart, currentCycle, thisYear) {
  const pillars = { year: chart.yearPillar, month: chart.monthPillar, day: chart.dayPillar, hour: chart.hourPillar };
  const timeUnknown = chart.calculationMeta?.timeUnknown === true;
  const candidateOnly = chart.approvedSaju?.projectionVersion === 'candidate-facts-v1';
  const natal = buildNatalJudgementFacts(pillars, { timeUnknown, candidateOnly });
  if (!natal) return null;
  if (candidateOnly) return { natal };
  const daeun = currentCycle?.pillar
    ? buildLuckJudgement(pillars, { daeun: currentCycle.pillar, label: `대운 ${currentCycle.startAge ?? "?"}~${currentCycle.endAge ?? "?"}세`, timeUnknown }) : null;
  const year = thisYear?.pillar
    ? buildLuckJudgement(pillars, { daeun: currentCycle?.pillar || null, seun: thisYear.pillar, label: `${thisYear.year || ""}년`, timeUnknown }) : null;
  return { natal, ...(daeun ? { daeun } : {}), ...(year ? { year } : {}) };
}

function summarizeSaju(chart) {
  const approved = chart.approvedSaju || null;
  const majorLuck = summarizeSajuMajorLuck(chart.majorLuck);
  const currentCycle = majorLuck?.currentCycle || null;
  const yearlyLuck = safeArray(chart.yearlyLuck).slice(0, 4);
  const thisYear = yearlyLuck[0] || null;
  // This verdict requires one final useful element. Candidate-only charts retain their dated cycles and native relations.
  const luckJudgement = neoSajuLuckJudgement(chart, currentCycle, thisYear);
  return {
    method: "saju",
    summary: `사주 엔진이 산출한 사주팔자, 일간, 오행 분포, 십성 분포, ${approved ? "격국, 용신 후보" : "용신"}, 합충, 대운과 세운 흐름을 근거로 삼는다.`,
    evidenceSummary: [
      chart.dayPillar ? `일주: ${chart.dayPillar}` : "",
      chart.dayMaster ? `일간: ${chart.dayMaster}` : "",
      chart.strength ? `신강약 판단: ${chart.strength}` : "",
      currentCycle?.pillar ? `현재 대운: ${currentCycle.pillar} (${currentCycle.startAge}-${currentCycle.endAge}세, ${majorLuck.direction || ""})`.trim() : "",
      thisYear?.pillar ? `올해 세운: ${thisYear.year}년 ${thisYear.pillar}${thisYear.stemTenGod ? ` (${thisYear.stemTenGod})` : ""}` : "",
      approved ? `격국: ${approved.gyeokguk}` : "",
      approved ? `용신: ${approved.yongshinLabel}` : chart.usefulGod ? `용신 방향: ${chart.usefulGod}` : "",
    ].filter(Boolean).join("\n"),
    pillars: compactObject({
      year: chart.yearPillar,
      month: chart.monthPillar,
      day: chart.dayPillar,
      hour: chart.hourPillar,
      dayMaster: chart.dayMaster,
    }),
    fiveElements: chart.fiveElements || null,
    tenGods: chart.tenGods || null,
    strength: clean(chart.strength, 200) || null,
    usefulGod: clean(chart.usefulGod, 200) || null,
    unfavorableGod: clean(chart.unfavorableGod, 200) || null,
    // 승인 강약은 짧은 라벨이라 성향 해석이 문장 접두어로 읽지 못한다. isStrong 을 함께 넘긴다.
    ...(approved ? { gyeokguk: approved.gyeokguk, gyeokgukReason: clean(approved.gyeokgukReason, 300), power: { isStrong: approved.isStrong }, approvedRules: approved.promptRules } : {}),
    seasonalBalance: compactObject(chart.seasonalBalance, 6),
    natalInteractions: compactObject(chart.natalInteractions, 6),
    strongestTenGods: safeArray(chart.fortuneFacts?.strongestTenGods).slice(0, 5),
    majorLuck,
    yearlyLuck,
    ...(luckJudgement ? { luckJudgement } : {}),
    evidenceTokens: buildEvidenceTokens([
      chart.yearPillar,
      chart.monthPillar,
      chart.dayPillar,
      chart.hourPillar,
      chart.dayMaster,
      currentCycle?.pillar,
      currentCycle?.stemTenGod,
      thisYear?.pillar,
      thisYear?.stemTenGod,
      ...safeArray(chart.fortuneFacts?.strongestTenGods).map((item) => item?.name),
    ]),
    calculationMeta: compactObject(chart.calculationMeta, 6),
  };
}

const ZIWEI_TRANSFORMATION_LABELS = { huaLu: "화록", huaQuan: "화권", huaKe: "화과", huaJi: "화기" };

// 명궁의 주성은 보좌성·살성과 별도로 적는다. 주성이 빈 명궁에도 다른 별이 있을 수 있다.
function ziweiMainStarsWithBrightness(palace) {
  const brightness = palace?.brightness && typeof palace.brightness === "object" ? palace.brightness : {};
  return safeArray(palace?.mainStars).map((name) => formatStarWithBrightness(name, brightness[name]));
}

// evidenceSummary는 900자로 잘리므로(normalizeEvidence), 심볼만 붙인 한 줄 압축 표기를 쓴다.
function ziweiStarsWithBrightnessCompact(palace) {
  const brightness = palace?.brightness && typeof palace.brightness === "object" ? palace.brightness : {};
  const stars = [
    ...safeArray(palace?.mainStars),
    ...safeArray(palace?.assistantStars),
    ...safeArray(palace?.maleficStars),
  ];
  return stars
    .map((name) => {
      const desc = describeBrightness(brightness[name]);
      return desc ? `${name}${desc.symbol}` : name;
    })
    .join("·");
}

function summarizeZiwei(chart) {
  const lifePalaceName = clean(chart?.mingGong || chart?.lifePalace, 40);
  const bodyPalaceName = clean(chart?.shenGong || chart?.bodyPalace, 40);
  const palaces = safeArray(chart?.palaces).slice(0, 12);
  const lifePalaceDetail = palaces.find((palace) => palace?.name && palace.name === lifePalaceName) || null;
  const fourTransformations = asObject(chart?.fourTransformations);
  const transformationLine = Object.entries(ZIWEI_TRANSFORMATION_LABELS)
    .map(([key, label]) => (fourTransformations[key] ? `${label}: ${fourTransformations[key]}` : ""))
    .filter(Boolean)
    .join(", ");
  const yearlyLuck = chart?.yearlyLuck || chart?.yearlyFlow || chart?.annualLuck || null;
  const brightnessSummaryLine = palaces
    .map((palace) => {
      const stars = ziweiStarsWithBrightnessCompact(palace);
      const seat = palace?.earthlyBranch ? `(${palace.earthlyBranch})` : "";
      return palace?.name ? `${palace.name}${seat}:${stars || "무주성"}` : "";
    })
    .filter(Boolean)
    .join(" / ");
  return {
    method: "ziwei",
    summary: clean(chart?.chartSummary || "자미두수 엔진이 산출한 명궁, 신궁, 사화, 주요 별 배치와 궁위 흐름을 근거로 삼는다.", 900),
    evidenceSummary: [
      lifePalaceName ? `명궁: ${lifePalaceName}${lifePalaceDetail?.earthlyBranch ? `(${lifePalaceDetail.earthlyBranch}궁)` : ""}${lifePalaceDetail ? ` — 주성: ${ziweiMainStarsWithBrightness(lifePalaceDetail).join(", ") || "무주성"}` : ""}` : "",
      bodyPalaceName ? `신궁: ${bodyPalaceName}` : "",
      transformationLine ? `생년 사화 — ${transformationLine}` : "",
      yearlyLuck?.year ? `올해(${yearlyLuck.year}년) 유년궁: ${yearlyLuck.palaceName || yearlyLuck.earthlyBranch || ""}${safeArray(yearlyLuck.mainStars).length ? ` (주성: ${safeArray(yearlyLuck.mainStars).join(", ")})` : ""}` : "",
      brightnessSummaryLine ? `12궁 강약(廟묘·旺왕·得득·利리·平평·不불·陷함 — 길흉 아님, 별의 성질이 드러나는 정도): ${brightnessSummaryLine}` : "",
    ].filter(Boolean).join("\n") || "자미두수 명반 계산 결과를 근거로 삼는다.",
    mingGong: lifePalaceName || null,
    shenGong: bodyPalaceName || null,
    palaces,
    fourTransformations: compactObject(fourTransformations, 4),
    keyStars: safeArray(chart?.keyFeatures?.keyStars).slice(0, 8),
    strongestPalaces: safeArray(chart?.keyFeatures?.strongestPalaces).slice(0, 3),
    chartEdition: chart?.keyFeatures?.edition || 1,
    sanFangSiZheng: compactObject({
      core: chart?.sanFangSiZheng?.core,
      lifePalace: lifePalaceName ? asObject(chart?.sanFangSiZheng?.byPalace)[lifePalaceName] : undefined,
    }, 2),
    majorLuck: safeArray(chart?.majorLuck || chart?.decadeLuck).slice(0, 12),
    yearlyLuck,
    evidenceTokens: buildEvidenceTokens([
      lifePalaceDetail?.earthlyBranch,
      bodyPalaceName,
      ...safeArray(lifePalaceDetail?.mainStars),
      ...Object.values(fourTransformations),
      yearlyLuck?.palaceName,
      ...safeArray(yearlyLuck?.mainStars),
      ...safeArray(chart?.keyFeatures?.keyStars),
    ]),
    calculationMeta: compactObject(chart?.calculationMeta, 8),
  };
}

function summarizeVedic(chart) {
  return {
    method: "vedic",
    summary: clean(chart?.chartSummary || "베다점 엔진이 산출한 라그나, 달, 태양, 행성, 다샤와 고차라 흐름을 근거로 삼는다.", 900),
    evidenceSummary: [
      chart?.lagna ? `라그나: ${JSON.stringify(chart.lagna)}` : "",
      chart?.moon ? `달: ${JSON.stringify(chart.moon)}` : "",
      chart?.dasha?.current?.lord ? `현재 마하다샤: ${chart.dasha.current.lord} (${chart.dasha.current.startDate} ~ ${chart.dasha.current.endDate}까지)` : "",
      chart?.dasha?.currentAntardashaPeriod?.lord ? `현재 안타르다샤: ${chart.dasha.currentAntardashaPeriod.lord} (~${chart.dasha.currentAntardashaPeriod.endDate}까지)` : "",
    ].filter(Boolean).join("\n") || "베다 차트 계산 결과를 근거로 삼는다.",
    lagna: chart?.lagna || null,
    moon: chart?.moon || null,
    sun: chart?.sun || null,
    planets: safeArray(chart?.planets).slice(0, 12),
    houses: safeArray(chart?.houses).slice(0, 12),
    dasha: chart?.dasha ? compactObject({
      system: chart.dasha.system,
      birthNakshatra: chart.dasha.birthNakshatra,
      currentMahadasha: chart.dasha.current,
      currentAntardasha: chart.dasha.currentAntardashaPeriod,
      upcoming: safeArray(chart.dasha.timeline)
        .filter((period) => period?.endDate >= (chart.dasha.current?.startDate || ""))
        .slice(0, 4)
        .map((period) => ({ lord: period.lord, startDate: period.startDate, endDate: period.endDate })),
    }, 6) : null,
    transits: chart?.transits || null,
    yogas: safeArray(chart?.yogas).slice(0, 10),
    evidenceTokens: buildEvidenceTokens([
      chart?.lagna?.rashi || chart?.lagna?.sign,
      chart?.lagna?.rashiKo,
      chart?.moon?.sign,
      chart?.moon?.nakshatra,
      chart?.sun?.sign,
      chart?.dasha?.current?.lord,
      chart?.dasha?.currentAntardashaPeriod?.lord,
    ]),
    calculationMeta: compactObject(chart?.calculationMeta, 8),
  };
}

function summarizeAstrology(prepared) {
  const chart = prepared?.localAstroChartJson || {};
  const chartBody = chart.chart || chart;
  return {
    method: "astrology",
    summary: "점성술 계산 엔진이 산출한 행성, 하우스, 각도, 트랜짓 흐름을 근거로 삼는다.",
    evidenceSummary: [
      chartBody?.sun ? `태양: ${JSON.stringify(chartBody.sun)}` : "",
      chartBody?.moon ? `달: ${JSON.stringify(chartBody.moon)}` : "",
      chartBody?.ascendant ? `상승궁: ${JSON.stringify(chartBody.ascendant)}` : "",
    ].filter(Boolean).join("\n") || "점성술 차트 계산 결과를 근거로 삼는다.",
    sun: chartBody?.sun || null,
    moon: chartBody?.moon || null,
    ascendant: chartBody?.ascendant || chartBody?.asc || null,
    planets: safeArray(chartBody?.planets).slice(0, 12),
    houses: safeArray(chartBody?.houses).slice(0, 12),
    aspects: safeArray(chartBody?.aspects).slice(0, 18),
    timingInsights: chart?.timingInsights || null,
    evidenceTokens: buildEvidenceTokens([
      chartBody?.sun?.sign,
      chartBody?.moon?.sign,
      (chartBody?.ascendant || chartBody?.asc)?.sign,
      ...safeArray(chartBody?.planets).slice(0, 6).flatMap((planet) => [planet?.name, planet?.sign]),
    ]),
    calculationMode: clean(chart?.calculationMode || prepared?.resolved?.source, 120),
  };
}

/**
 * 베다 아쉬타쿠타 교차. 궁합 모듈이 nakshatra-* 를 직접 물 수 없어(그 파일 머리말 참고)
 * 라우트가 계산해 주입한다.
 * 🔴 sukuyo 는 넘기지 않는다 — 네오는 숙요를 계산하지 않는다. 넘기지 않으면
 *    assembleNakshatraCompat 이 dongyang 을 null 로 두고 아쉬타쿠타만 성립시킨다.
 */
/**
 * 점성술 계산기가 받는 출생 입력 모양. 1인 경로가 쓰던 것과 같은 매핑이며, 궁합에서 상대에게도
 * 그대로 쓴다 — 상대만 다른 모양으로 넣으면 두 차트가 다른 규칙으로 세워진다.
 */
function astroBirthInput(birth) {
  return {
    birthDate: birth.birthDate,
    birthTime: birth.birthTimeUnknown ? "12:00" : birth.birthTime,
    birthTimeUnknown: birth.birthTimeUnknown,
    gender: birth.gender,
    timezone: birth.timezone,
    birthPlace: birth.city,
    latitude: birth.latitude,
    longitude: birth.longitude,
    location: birth.birthPlace,
  };
}

function buildNeoVedicCompat(selfChart, partnerChart, partnerInfo) {
  const selfMoon = neoVedicMoonLongitude(selfChart);
  const partnerMoon = neoVedicMoonLongitude(partnerChart);
  if (!Number.isFinite(selfMoon) || !Number.isFinite(partnerMoon)) return null;
  return assembleNakshatraCompat(
    { moonLon: selfMoon },
    { moonLon: partnerMoon, gender: clean(partnerInfo?.gender, 20) },
  );
}

/**
 * 궁합 확정값을 붙인다. 🔴 상대가 없으면 summary 를 **그대로** 돌려준다 — 1인 경로는
 * 이 함수를 지나도 한 바이트도 달라지지 않아야 한다.
 */
function withCompat(summary, input, method, selfChart, partnerChart, engineExtras = {}) {
  if (!partnerChart) return summary;
  const compat = buildNeoCompat({
    method,
    selfChart,
    partnerChart,
    ...engineExtras,
    relationshipStatus: input.relationshipStatus || "",
    partnerGender: input.partnerBirthInfo?.gender || "",
  });
  return compat ? { ...summary, compat } : summary;
}

// 성향 묶음(2판, 2026-12-17 2-3a). 새 한국어 상담만 시작할 때 llmMeta.traitFirst 'v2' 를 받고, 처음 계산한 차트에서 묶음을 한 번 만들어 저장한다.
// 만들지 못하면 저장하지 않는다 — 그 상담은 예전 지시문과 말투로 끝까지 간다.
const NEO_TRAIT_TOPIC = [[/연애|재회/u, "love"], [/돈|재물/u, "money"], [/직업|이직/u, "work"], [/인간관계/u, "people"], [/멘탈|자기관리|반복|실수/u, "mind"]];
const NEO_TRAIT_PLAN = { innateCore: "mind", innateStrength: "work", repeatedChoice: "decision", misalignedFlow: "people", bluntTruth: "mind", compatConflictPattern: "people", compatRelationStrategy: "love" };
function neoTraitMeta(input, self, partner = null) {
  const method = input.selectedMethod;
  const profile = (chart, info) => {
    if (!chart) return null;
    const timeUnknown = info?.birthTimeUnknown === true;
    if (method === "saju") return systemTraitProfile(method, { pillars: lifeBookPillars(chart), timeUnknown });
    // 시각을 모르면 자미 명반은 정오 가정이라 성향 근거로 쓰지 않는다.
    if (method === "ziwei") return timeUnknown ? null : systemTraitProfile(method, chart);
    if (method === "astrology") return systemTraitProfile(method, timeUnknown ? { chart: chart.resolved?.swissChart, timeUnknown } : chart.resolved?.swissChart);
    return systemTraitProfile(method, chart);
  };
  try {
    const topic = NEO_TRAIT_TOPIC.find(([pattern]) => pattern.test(input.topic || ""))?.[1] || "decision";
    const ids = new Set((partner ? neoCompatInitialSections(method) : NEO_INITIAL_SECTIONS).map(section => section.id));
    const pack = (chart, info, chapters, subject) => buildTraitPack({ profiles: [profile(chart, info)], speech: "haera", subject,
      chapters: chapters.filter(id => ids.has(id)).map(id => ({ id, topic: id === "topicStyle" ? topic : NEO_TRAIT_PLAN[id] })) });
    const own = pack(self, input.birthInfo, NEO_TRAIT_CHAPTERS, "self");
    const other = partner ? pack(partner, input.partnerBirthInfo, NEO_PARTNER_TRAIT_CHAPTERS, "partner") : null;
    return own ? { answerVoice: TRAIT_PACK_VOICE, traitPacks: { self: own, ...(other ? { partner: other } : {}) } } : {};
  } catch {
    return {};
  }
}

// onCharts 는 계산한 원본 차트를 받는 귀다. 계산 결과는 바뀌지 않는다.
async function calculateMethodSummary(env, normalized, request, onCharts = null) {
  const input = normalized.input;
  const partner = input.partnerBirthInfo || null;
  if (input.selectedMethod === "saju") {
    const selfChart = calculateLifeBookAiSaju(input.birthInfo);
    const partnerChart = partner ? calculateLifeBookAiSaju(partner) : null;
    onCharts?.(selfChart, partnerChart);
    if (sajuAuthorityOn(env)) {
      const self = approvedSajuLabels(lifeBookPillars(selfChart));
      const approvedSaju = partnerChart ? { self, partner: approvedSajuLabels(lifeBookPillars(partnerChart)) } : null;
      return withCompat(summarizeSaju(overlayApprovedLifeBookChart(selfChart, self)), input, "saju", selfChart, partnerChart, { approvedSaju });
    }
    return withCompat(summarizeSaju(selfChart), input, "saju", selfChart, partnerChart);
  }
  if (input.selectedMethod === "ziwei") {
    const year = new Date().getFullYear();
    const selfChart = calculateZiweiConsumerChart({ birthInfo: input.birthInfo }, { env, year });
    const partnerChart = partner ? calculateZiweiConsumerChart({ birthInfo: partner }, { env, year }) : null;
    onCharts?.(selfChart, partnerChart);
    return withCompat(summarizeZiwei(selfChart), input, "ziwei", selfChart, partnerChart);
  }
  if (input.selectedMethod === "vedic") {
    const vedicChart = (birthInfo) => calculateVedicAiChart(env, {
      birthInfo,
      topic: input.topic,
      userQuestion: input.question,
    }, { requestUrl: request.url });
    // 두 차트를 병렬로 세운다. 천체력 파일을 네트워크로 가져오는 구간이 겹치게 하려는 것이다.
    //
    // 🔴 이 시간은 SYNC_LLM_TIMEOUT_CEILING_MS(85s) 예산을 깎지 않는다 — 그 시계는
    //    generateBriefing 안에서 이 함수가 끝난 **뒤에** 시작한다. 걸리는 것은
    //    EDGE_RESPONSE_DEADLINE_MS(100s) 와의 차이, 즉 인증·DB·차트·후처리가 나눠 쓰는
    //    15초 여유다(worker/lib/sync-llm-timeout.js). 차트가 그 여유를 먹으면 결제까지
    //    마친 사용자가 라우트의 실패 처리도 못 받고 엣지에서 끊긴다.
    //
    // 실측(2026-08-26, staging): 상대 차트 한 장을 더 세우는 비용은 **측정 한계 이하**다.
    //   웜 isolate 에서 Swiss 계산 있는 응답 400~451ms vs 계산 없는 같은 라우터 응답
    //   398~428ms — 차이가 노이즈 안이다. 콜드 isolate 의 1.0~1.3초는 WASM 초기화와
    //   천체력 fetch 값인데, swissPromise 가 isolate 단위로 메모이즈하므로 같은 요청의
    //   두 번째 차트는 그 값을 다시 내지 않는다.
    //   재현: POST https://staging.code-destiny.com/api/nakshatra/resolve 에 매번 다른 분(minute)을
    //   주고 같은 라우터의 빈 바디(400) 응답과 번갈아 잰다. 인증·결제·LLM 이 필요 없는 경로다.
    const [selfChart, partnerChart] = await Promise.all([
      vedicChart(input.birthInfo),
      partner ? vedicChart(partner) : Promise.resolve(null),
    ]);
    onCharts?.(selfChart, partnerChart);
    return withCompat(summarizeVedic(selfChart), input, "vedic", selfChart, partnerChart, {
      // 아쉬타쿠타는 여기서 계산해 넣는다 — neo-operation-room-compat.js 가 nakshatra-* 를 직접
      // 물면 번들러 밖(가드·테스트)에서 로드되지 않는다. 그 이유는 그 파일 머리말에 적혀 있다.
      vedicCompat: partnerChart ? buildNeoVedicCompat(selfChart, partnerChart, partner) : null,
    });
  }
  if (partner) {
    // 베다와 같은 이유로 병렬 — 위 주석의 15초 여유 설명이 그대로 적용된다.
    const [selfPrepared, partnerPrepared] = await Promise.all([
      prepareAstroPremiumCalculation(env, { birthInput: astroBirthInput(input.birthInfo) }, { requestUrl: request.url }),
      prepareAstroPremiumCalculation(env, { birthInput: astroBirthInput(partner) }, { requestUrl: request.url }),
    ]);
    onCharts?.(selfPrepared, partnerPrepared);
    return withCompat(
      summarizeAstrology(selfPrepared),
      input,
      "astrology",
      selfPrepared,
      partnerPrepared,
      // 시나스트리도 라우트가 계산해 주입한다 — swiss-ephemeris 는 WASM 을 끌고 오므로
      // 궁합 모듈이 물면 가드가 그 모듈을 못 읽는다.
      { synastry: buildNeoAstroSynastry(selfPrepared, partnerPrepared) },
    );
  }
  const birth = input.birthInfo;
  const prepared = await prepareAstroPremiumCalculation(env, {
    birthInput: {
      birthDate: birth.birthDate,
      birthTime: birth.birthTimeUnknown ? "12:00" : birth.birthTime,
      birthTimeUnknown: birth.birthTimeUnknown,
      gender: birth.gender,
      timezone: birth.timezone,
      birthPlace: birth.city,
      latitude: birth.latitude,
      longitude: birth.longitude,
      location: birth.birthPlace,
    },
  }, { requestUrl: request.url });
  onCharts?.(prepared);
  return summarizeAstrology(prepared);
}

// 🔴 맨 영어 단어 provider/system/prompt 를 여기 두면 안 된다. 2차 명령서의 neoReview 챕터는
// "[사용자 현실 점검 답변]을 직접 인용해 시작"하도록 프롬프트가 강제하는데(neo-operation-room-prompt.js
// 의 neoReview rules), 사용자 자유입력(최대 1800자)에 그 흔한 단어가 하나만 들어가도 인용한 챕터가
// 통째로 폐기됐다 — operationTitle 까지 같이 사라진다. 내부 누출 탐지는 실제 내부 식별자와
// 한국어 지시어로 좁힌다(karma-destiny-ai.js·new-year-ai.js 의 FORBIDDEN_RESULT_PATTERN 과 같은 계열).
function hasForbiddenResultText(value) {
  const text = JSON.stringify(value || "");
  return /\b(mock|dry-run|systemPrompt|rawProviderDebug|providerReason|maxOutputTokens)\b|시스템\s*(?:메시지|지시)/i.test(text);
}

function briefingCitesEvidence(briefing, tokens) {
  const text = [
    ...safeArray(briefing?.methodEvidence).map((item) => clean(item?.summary, 2000)),
    clean(briefing?.bluntTruth, 2000),
    clean(briefing?.frontlineSummary, 3000),
  ].join("\n");
  if (!text) return false;
  return tokens.some((token) => token && text.includes(token));
}

// 챕터 동시 생성(레이트리밋·subrequest 안전 상한). ziwei-deep-report 패턴 재사용.
const NEO_SECTION_CONCURRENCY = 4;

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function runner() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index], index);
    }
  }
  const runners = Array.from({ length: Math.min(limit, items.length) }, () => runner());
  await Promise.all(runners);
  return results;
}

// 문자열 텍스트 총량(간이) — 파국적 생성 실패 감지용.
function countNeoTextChars(value) {
  if (typeof value === "string") return value.length;
  if (Array.isArray(value)) return value.reduce((sum, item) => sum + countNeoTextChars(item), 0);
  if (value && typeof value === "object") return Object.values(value).reduce((sum, item) => sum + countNeoTextChars(item), 0);
  return 0;
}

const NEO_SECTION_BASE_TOKENS = 8192;
const NEO_SECTION_TIMEOUT_MS = 45000;
// 공급자가 생성 전에 거절한 실패(isUnbilledGeminiFailure)는 챕터 시도를 돌려준다 — 챕터당 이 횟수까지.
// 2026-10-30: 운영 워커가 홍콩에 배치돼 countTokens 가 지역 거절을 냈고, 생성 한 번 없이 시도 2회를 다 써 결제가 자동 환불됐다.
const NEO_UNBILLED_RETRY_LIMIT = 3;
// 2026-11-19 S16: 챕터 시도는 한 라운드 4회, 상한 8회(2라운드)다. 라운드 마지막 시도만 Workers AI 폴백(Gemini 우선),
// 2회째부터 되풀이 문장 걸러 내기·근거 인용 누락 수용, 라운드가 끝나도 실패 확정 대신 다음 웨이브·복구 크론이 다시 시도한다.
// 상한을 다 써도 빠진 챕터가 있으면 줄인 결과를 전달하지 않고 generation_failed + 기존 전액 환불로 종결한다.
const NEO_SECTION_ROUND_ATTEMPTS = 4;
const NEO_SECTION_MAX_ATTEMPTS = 8;
const neoFinalRoundAttempt = attempt => Number(attempt) > 0 && Number(attempt) % NEO_SECTION_ROUND_ATTEMPTS === 0;

// 챕터 하나 생성 → { id, parsed, provider, model, ok }. 실패해도 parsed={}로 폴백(전체 실패 방지).
// 잘림(MAX_TOKENS)이나 빈 파싱이면 캐시를 우회해 1회 재시도한다(잘린 문장이 결과에 남는 것 방지).
//
// 🔴 이 루프를 공유 헬퍼 callGeminiJsonWithRetry 로 갈아끼우지 말 것. 그쪽은 잘림에만 재시도하고
// (빈 파싱은 재시도 안 함) 재시도에도 cache 를 그대로 넘긴다 — 여기서 필요한 두 가지를 다 잃는다.
// deadlineAt 을 주면 남은 예산 안에서만 호출한다(엣지 100s 전에 라우트가 먼저 판정하도록).
async function loadNeoHistory(env,args) {
  return (await import("../lib/life-calibration-compute.js")).loadSelfLifeCalibration(env,args);
}

function neoHistoryReader(env,doc,section,question) {
  if (!doc.llmMeta?.lifeHistoryRevision || !["repeatedChoice","thisWeekFirstStep"].includes(section.id)) return null;
  return () => readConsultationHistory(env,"neo",doc.llmMeta,doc.userId,doc.llmMeta.historyProfileId,loadNeoHistory,analyzeQuestionIntent(question).primary);
}

async function generateNeoSectionOnce(env, section, prompt, cacheConfig, deadlineAt = 0, singleAttempt = false, retry = false, finalAttempt = retry, historyReader = null) {
  try {
    let ai = null, calls = 0, usedHistory;
    for (let attempt = 0; attempt < (singleAttempt ? 1 : 2); attempt += 1) {
      // 🔴 예산 검사는 여기 한 곳뿐이다. 시작 가드와 재시도 가드를 따로 두지 말 것(중첩 사전검사).
      const remaining = deadlineAt > 0 ? deadlineAt - Date.now() : NEO_SECTION_TIMEOUT_MS;
      // 남은 예산이 의미 있는 생성을 담기엔 모자라면 시작하지 않는다 — 시작해 봐야 엣지가 끊는다.
      if (remaining < 5000) break;
      // 재시도는 한 챕터분이 온전히 남았을 때만. 반쯤 가다 끊기면 이미 받아 둔 응답까지 버린다.
      if (attempt > 0 && remaining < NEO_SECTION_TIMEOUT_MS) break;
      const useCache = attempt === 0 && cacheConfig;
      calls += 1;
      const history = historyReader && !finalAttempt ? await historyReader() : null;
      const responseSchema = jsonSchemaFromExample(section.schema);
      const withHistory = history ? prompt + "\n\n" + history.block : prompt;
      usedHistory = history && workersAiInputTokenUpperBound([{role:"user",content:withHistory + JSON.stringify(responseSchema)}]) <= NEO_SHINSAL_PROMPT_BUDGET ? history : null;
      ai = await callGeminiText(env, usedHistory ? withHistory : prompt, {
        ...(usedHistory ? {optionalPrompt:{baseline:prompt,allow:async()=>Boolean(await historyReader()),onOmitted:()=>{usedHistory=null;}}} : {}),
        // 잘렸으면 다음 시도에서 출력 상한을 두 배로 올린다(같은 상한으로 다시 부르면 또 잘린다).
        // retry = 체크포인트의 두 번째 시도. 첫 시도가 잘렸는지는 저장하지 않으므로 재시도면 늘린다(상한일 뿐 과금 예약 아님).
        maxOutputTokens: attempt === 0 && !retry ? NEO_SECTION_BASE_TOKENS : Math.min(32768, NEO_SECTION_BASE_TOKENS * 2),
        temperature: 0.65,
        thinkingBudget: 0,
        timeoutMs: Math.min(ggulNativeBudgetMs(NEO_SECTION_TIMEOUT_MS), remaining),
        // 순수 JSON 을 강제해 코드펜스·서론으로 토큰을 낭비하지 않게 한다. 이것만으로 충분하지는
        // 않다 — 긴 한국어 본문에서 문자열 안 raw 개행이 섞여 오므로 파서가 복구까지 한다
        // (neo-operation-room-prompt.js 의 extractJsonObject).
        responseMimeType: "application/json",
        responseSchema,
        // Workers AI 폴백이 이 챕터 최소 분량의 30% 미만이면 실패로 돌린다.
        // 아래 40자 게이트는 목적이 다르다 — 전 provider 대상 "렌더 가능한 응답" 하한.
        fallbackMinChars: Math.round((section.minChars || 500) * 0.3),
        // 2026-11-18 S3-H: 체크포인트는 첫 시도만 Gemini 단독이다. 마지막(retry) 시도까지 폴백을 막으면
        // Gemini 가 두 번 흔들린 챕터 하나 때문에 상담 전체가 환불된다 — 마지막 시도는 위 30% 하한을 건 폴백을 허용한다.
        // 2026-11-18 S11 Gemini 우선: 마지막 시도라도 Gemini(일시 오류 재시도 포함)를 먼저 쓰고, 실패했을 때만 보조 모델.
        // finalProviderAttempt 를 싣지 않으면 llm-client 시도 원장(1회)이 Gemini 실패 뒤 폴백을 막아 위 허용이 무력해진다.
        // 2026-11-19 S16: 재시도(retry)는 출력 상한만 두 배로 올리고, 폴백은 라운드 마지막 시도(finalAttempt)에서만 연다.
        ...(singleAttempt ? (finalAttempt ? { finalProviderAttempt: true } : { fallbackToWorkersAI: false, finalProviderAttempt: false }) : {}),
        ...(useCache && !usedHistory ? { cache: cacheConfig } : {}),
      });
      // Gemini 는 truncated(MAX_TOKENS)로, Workers AI 는 finishReason("length")로만 잘림을 알린다.
      const truncated = ai?.truncated === true || /^(MAX_TOKENS|length)$/i.test(clean(ai?.finishReason, 40));
      const needsRetry = ai?.ok && (truncated || Object.keys(parseNeoSectionResponse(ai.text)).length === 0);
      if (!needsRetry) break;
    }
    const provider = clean(ai?.provider || "");
    const model = clean(ai?.model || "");
    const isMock = (/mock/i.test(provider) || /mock/i.test(model) || ai?.isMock === true) && !isStagingLlmMockEnabled(env);
    if (!ai?.ok) {
      // 코드·상태만 남긴다(본문·키 없음). 2026-10-30 환불 건은 이 기록이 없어 원인을 워커 배치에서야 찾았다.
      const failure = [ai?.error, ai?.providerCode, ai?.status].filter(Boolean).join(":").slice(0, 120) || "not_called";
      // 앞선 시도가 응답을 받았으면(잘림 재시도) 이미 과금됐다 — 첫 호출의 거절만 돌려받는다.
      const unbilled = calls === 0 || (calls === 1 && isUnbilledGeminiFailure(ai));
      console.warn("[neo-operation-room] section provider failed", { section: section.id, failure, unbilled });
      return { id: section.id, parsed: {}, provider, model, ok: false, failure, unbilled };
    }
    if (isMock || (singleAttempt && (ai.truncated || /^(MAX_TOKENS|length)$/i.test(clean(ai.finishReason)))) || clean(ai?.text).length < 40) {
      return { id: section.id, parsed: {}, provider, model, ok: false };
    }
    const parsed = parseNeoSectionResponse(ai.text);
    if (usedHistory) {
      const correct = text => guardLifeHistoryContradiction(text,usedHistory.facts).text;
      if (typeof parsed.repeatedChoice?.description === "string") parsed.repeatedChoice.description = correct(parsed.repeatedChoice.description);
      if (typeof parsed.thisWeekFirstStep === "string") parsed.thisWeekFirstStep = correct(parsed.thisWeekFirstStep);
      if (typeof parsed.forbiddenAction?.reason === "string") parsed.forbiddenAction.reason = correct(parsed.forbiddenAction.reason);
    }
    if (hasForbiddenResultText(parsed)) {
      return { id: section.id, parsed: {}, provider, model, ok: false };
    }
    return { id: section.id, parsed, provider, model, ok: Object.keys(parsed).length > 0, ...(usedHistory ? {usedLifeHistory:true} : {}) };
  } catch (error) {
    return { id: section.id, parsed: {}, provider: "", model: "", ok: false, error: clean(error?.message, 120) };
  }
}

async function generateBriefing(env, normalized, methodSummary) {
  const ctx = {
    neoPromptVersion: NEO_PROMPT_VERSION,
    selectedMethod: normalized.input.selectedMethod,
    topic: normalized.input.topic,
    intensity: normalized.input.intensity,
    question: normalized.input.question,
    birthTimeUnknown: normalized.input.birthInfo?.birthTimeUnknown === true,
    relationshipStatus: normalized.input.relationshipStatus || "",
    methodSummary,
    answerVoice: selectAnswerVoice(env),
  };
  // 궁합 모드는 챕터를 **더하지 않고 갈아 끼운다**(개수 14 유지) — 웨이브가 늘면
  // SYNC_LLM_TIMEOUT_CEILING_MS 예산 안에서 완주하지 못한다.
  const sections = methodSummary?.compat
    ? neoCompatInitialSections(normalized.input.selectedMethod)
    : NEO_INITIAL_SECTIONS;
  const cacheStore = createLlmCacheStore(env);
  // #706 은 /refine 에만 예산을 넣고 /start 는 "안정적으로 도는 경로"라 손대지 않았다. 여기서 함께
  // 건다 — 1차는 14챕터/동시성 4 = 4웨이브라 2차(2웨이브)보다 노출이 크고, 이 PR 이 폴백 잘림까지
  // 재시도 대상으로 넓혔다. 예산은 일을 앞당겨 끊을 뿐 늘리지 않으므로, 엣지가 요청을 통째로
  // 끊어 환불 경로까지 죽는 것보다 부분 결과라도 라우트가 판정하는 쪽이 낫다.
  const deadlineAt = Date.now() + SYNC_LLM_TIMEOUT_CEILING_MS;
  const results = await runWithConcurrency(sections, NEO_SECTION_CONCURRENCY, (section) => {
    const prompt = buildNeoInitialSectionPrompt(section, ctx);
    const cacheConfig = {
      store: cacheStore,
      deterministic: true,
      ttlSeconds: 30 * 24 * 60 * 60,
      // v4: 질문별 행동과 선택 기준, 자미두수의 별별 위치·세기를 반영한 신규 브리핑.
      keyExtra: `neo-operation-room-v4-init-${section.id}`,
      // 🔴 minChars 없이 저장하면 llm-cache 가 !truncated 만 보므로, 폴백이 30% 게이트를 겨우
      //    넘긴 짧은 응답이 TTL 30일 동안 고착된다.
      //    llm-cache 의 관례값은 "라우트의 미달 판정 문턱"인데, 네오에는 챕터 단위 분량 판정이
      //    없다(라우트 게이트는 브리핑 전체 200자와 응답 40자뿐). 실제로 존재하는 유일한 하한인
      //    fallbackMinChars 와 같은 값을 쓴다 — section.minChars 를 그대로 쓰면 목표에 살짝
      //    못 미친 정상 응답까지 전부 캐시 미스가 되어 챕터 14개가 매번 정가가 된다.
      minChars: Math.round((section.minChars || 500) * 0.3),
    };
    return generateNeoSectionOnce(env, section, prompt, cacheConfig, deadlineAt);
  });

  let briefing = mergeNeoInitialSections(results, normalized.input, methodSummary);

  // 근거 인용 가드: 정찰 보고(methodEvidence) 챕터가 계산값을 인용하지 않으면 그 챕터만 재생성.
  const tokens = safeArray(methodSummary?.evidenceTokens).map((token) => clean(token, 60)).filter(Boolean);
  if (tokens.length && !briefingCitesEvidence(briefing, tokens)) {
    const evidenceSection = sections.find((section) => section.id === "methodEvidence");
    if (evidenceSection) {
      const retryPrompt = [
        buildNeoInitialSectionPrompt(evidenceSection, ctx),
        "",
        "[재작성 지시]",
        `각 methodEvidence.summary 안에 다음 값 중 최소 2개를 그대로 인용해 다시 작성한다: ${tokens.slice(0, 14).join(", ")}`,
      ].join("\n");
      const retried = await generateNeoSectionOnce(env, evidenceSection, retryPrompt, null, deadlineAt);
      if (retried.ok) {
        briefing = mergeNeoInitialSections(results.map((entry) => (entry.id === "methodEvidence" ? retried : entry)), normalized.input, methodSummary);
      }
    }
  }

  if (countNeoTextChars(briefing) < 200) {
    const error = new Error(LLM_ERROR_MESSAGE);
    error.code = "LLM_FAILED";
    error.status = 503;
    throw error;
  }
  const provider = clean(results.find((entry) => entry.provider)?.provider || "gemini");
  const model = clean(results.find((entry) => entry.model)?.model || "");
  return { briefing, provider, model };
}

function normalizeRealityCheckInput(body = {}) {
  const sessionId = clean(body.sessionId || body.consultationId || body.id, 120);
  const selectedChecks = safeArray(body.selectedChecks || body.checks)
    .map((item) => clean(item, 220))
    .filter(Boolean)
    .slice(0, 12);
  const freeform = clean(body.freeform || body.answer || body.realityAnswer, 1800);
  if (!sessionId) return { ok: false, message: RESULT_NOT_FOUND_MESSAGE };
  if (!selectedChecks.length && freeform.length < 4) {
    return { ok: false, message: "현실 점검 답변을 하나 이상 남겨라." };
  }
  return {
    ok: true,
    sessionId,
    realityCheck: {
      selectedChecks,
      freeform,
      answerHash: sha256(stableJson({ selectedChecks, freeform })),
      submittedAt: new Date().toISOString(),
    },
  };
}

async function generateRefinedOrder(env, consultation, realityCheck) {
  const ctx = {
    neoPromptVersion: consultation?.llmMeta?.neoPromptVersion,
    selectedMethod: clean(consultation?.selectedMethod || consultation?.initialBriefing?.selectedMethod, 30),
    topic: consultation?.topic || "",
    intensity: consultation?.intensity || "",
    question: consultation?.question || "",
    methodSummary: consultation?.methodSummary || {},
    initialBriefing: consultation?.initialBriefing || {},
    realityCheck,
    previousAdviceLog: buildPreviousAdviceLog(consultation?.initialBriefing, consultation),
    answerVoice: selectAnswerVoice(env),
  };
  // 8챕터 ÷ 동시성 4 = 2웨이브, 웨이브마다 최대 2시도 × 45s → 최악 180s 로 엣지(100s)를 넘긴다.
  // 그러면 라우트가 실패를 판정하기 전에 요청이 잘려 refinementStatus 도 못 남기고 사용자만
  // 정체불명의 오류를 본다. 예산 안에서 끝내 부분 결과라도 반드시 응답으로 전달한다.
  const deadlineAt = Date.now() + SYNC_LLM_TIMEOUT_CEILING_MS;
  // 2차는 현실 점검(자유 입력) 반영이라 비결정적 → 캐시 미사용.
  const results = await runWithConcurrency(NEO_REFINED_SECTIONS, NEO_SECTION_CONCURRENCY, (section) => {
    const prompt = buildNeoRefinedSectionPrompt(section, ctx);
    return generateNeoSectionOnce(env, section, prompt, null, deadlineAt);
  });
  const refinedOrder = mergeNeoRefinedSections(results, consultation);
  if (countNeoTextChars(refinedOrder) < 200) {
    const error = new Error(LLM_ERROR_MESSAGE);
    error.code = "LLM_FAILED";
    error.status = 503;
    throw error;
  }
  const provider = clean(results.find((entry) => entry.provider)?.provider || "gemini");
  const model = clean(results.find((entry) => entry.model)?.model || "");
  return { refinedOrder, provider, model };
}

async function applyUsageOnce({ userId, sessionId, accessType, pricing, source }) {
  const existing = await NeoOperationRoomConsultation.findOne({ id: sessionId, userId }).select("usageAppliedAt").lean();
  if (existing?.usageAppliedAt) return true;
  if (source !== "billing-gate" && accessType === "subscription") {
    const error = new Error("A Payment Service access grant is required for monthly usage.");
    error.code = "PAYMENT_ACCESS_GRANT_REQUIRED";
    throw error;
  }
  await NeoOperationRoomConsultation.updateOne({ id: sessionId, userId, usageAppliedAt: null }, { $set: { usageAppliedAt: new Date() } });
  return true;
}

function executionAccessMethod(accessType) {
  if (accessType === "paid") return "single";
  if (accessType === "subscription") return "monthly";
  if (accessType === "admin") return "admin";
  return "pass";
}

async function recordSuccessfulUsage(auth, idempotencyKey, access, sessionId, pricing) {
  const accessMethod = executionAccessMethod(access.accessType);
  await PaidExecutionRecord.findOneAndUpdate(
    {
      userId: String(auth.userId || ""),
      featureId: FEATURE_KEY,
      profileId: "default",
      requestId: idempotencyKey,
      status: { $nin: ["refunded", "cancelled", "canceled", "REFUNDED", "CANCELLED"] },
    },
    {
      $setOnInsert: {
        executionId: `${FEATURE_KEY}:${auth.userId}:${idempotencyKey}`.slice(0, 160),
        requestId: idempotencyKey,
        userId: String(auth.userId || ""),
        featureId: FEATURE_KEY,
        profileId: "default",
        accessMode: "per_use",
        accessMethod,
        amountCoins: accessMethod === "single" ? pricing.coinPrice : 0,
        amountKRW: accessMethod === "single" ? pricing.amountKRW : 0,
        monthlyDeductedAmount: accessMethod === "monthly" ? pricing.coinPrice : 0,
        paymentId: access.paymentId || "",
        orderId: access.paymentId || idempotencyKey,
        consumedAt: new Date(),
        idempotencyKey: `${FEATURE_KEY}:${auth.userId}:${idempotencyKey}`.slice(0, 180),
      },
      $set: {
        status: "completed",
        completedAt: new Date(),
        resultId: sessionId,
      },
    },
    { upsert: true, new: true },
  );
}

async function startRefundableExecution(env, auth, access, idempotencyKey, sessionId, pricing) {
  if (access.source !== "billing-gate" || !access.executionSourceTransactionId) return null;
  const result = await startServiceExecution(env, auth.userId, {
    executionKey: `${FEATURE_KEY}:${idempotencyKey}`,
    requestId: `${FEATURE_KEY}:${idempotencyKey}`,
    featureKey: FEATURE_KEY,
    cost: pricing.coinPrice,
    sourceTransactionId: access.executionSourceTransactionId,
    sessionId,
    payment: access.executionPayment,
    idempotencyKey,
    metadata: {
      serviceKey: SERVICE_KEY,
      featureKey: FEATURE_KEY,
      billing: access.billingContext || null,
    },
  }).catch((error) => {
    console.warn("[neo-operation-room] execution guard start failed", { message: clean(error?.message || error, 300) });
    return null;
  });
  return result?.execution || null;
}

async function completeRefundableExecution(env, auth, idempotencyKey, sessionId) {
  if(auth.tossNative)return;
  await completeServiceExecution(env, auth.userId, {
    executionKey: `${FEATURE_KEY}:${idempotencyKey}`,
    requestId: `${FEATURE_KEY}:${idempotencyKey}`,
    sessionId,
    reportId: sessionId,
    metadata: { serviceKey: SERVICE_KEY, featureKey: FEATURE_KEY, sessionId },
  }).catch((error) => {
    console.warn("[neo-operation-room] execution guard complete failed", { message: clean(error?.message || error, 300) });
  });
}

async function failRefundableExecution(env, auth, idempotencyKey, sessionId, error) {
  if(auth.tossNative)return;
  await failServiceExecution(env, auth.userId, {
    executionKey: `${FEATURE_KEY}:${idempotencyKey}`,
    requestId: `${FEATURE_KEY}:${idempotencyKey}`,
    sessionId,
    reportId: sessionId,
    reasonCode: clean(error?.code || "neo_operation_room_generation_failed", 80),
    reasonMessage: clean(error?.message || LLM_ERROR_MESSAGE, 300),
    forceRefundOnClose: true,
  }).catch((refundError) => {
    console.error("[neo-operation-room] execution guard refund failed", { message: clean(refundError?.message || refundError, 300) });
  });
}

// 결제 화면(pass-check)·접근 판정이 이 키로 차감한 이용권 한도를 생성 실패 때 증빙으로 되돌린다.
// 실행 가드(failServiceExecution)가 먼저 되돌렸으면 증빙에 환불 표시가 있어 다시 되돌리지 않는다.
async function restorePassOnFailure(auth, idempotencyKey) {
  try {
    const { refundPassUseEvidence } = await import("../lib/pass-consumption.js");
    return await refundPassUseEvidence({ userId: clean(auth.userId), featureKey: FEATURE_KEY, requestId: idempotencyKey,
      refundId: `neo-operation-room:${idempotencyKey}` });
  } catch (error) {
    console.error("[neo-operation-room] pass restore failed", { message: clean(error?.message || error, 300) });
    return { refunded: false };
  }
}

// 카드 단건 결제로 연 브리핑이 실패했을 때의 자동 환불. 위 실행 가드로는 닿지 않는다 —
// startRefundableExecution 이 billing-gate(월정석·이용권) 전용이라 카드는 실행 문서 자체가 없고,
// 설령 등록하더라도 정산기의 카드 갈래(service-execution-task.js runPaymentCancel)는 결제 상태를
// success|fulfilled 로만 받는데 V2 카드 결제의 종착 상태는 "paid" 다(payments/orders.js markOrderPaid).
// 그래서 지급 실패 자동환불의 정본을 직접 쓴다 — PortOne 취소 + 콘텐츠 권한 회수 + Payment 상태 기록이
// 한 곳에 있다. 정본 짝: worker/routes/fortune.js refundAIPromptCardPaymentOnFailure.
//
// 🔴 스냅샷(access)의 상태로 판정하지 않고 환불 직전에 Payment 를 다시 읽는다 — 게이트 통과와 생성 실패
// 사이에 결제가 취소됐을 수 있고, 낡은 status 로 들어가면 이미 취소된 결제를 한 번 더 취소한다.
// 🔴 대가: 환불하면 hasPaidPayment 가 그 결제를 더는 못 찾으므로 **같은 requestId 무료 재시도가 닫힌다**
//    (handleStart 의 existing.status==="generation_failed" 재진입 경로). 그 대신 실패 후 페이지를 떠나는
//    사용자가 과금만 당하고 끝나는 구멍이 막힌다. 무료 재시도를 살리려면 fortune.js 의 2-스트라이크
//    (resolveSajuAIPromptFailureBilling)를 들여와야 하고, 그건 이 수정의 범위 밖이다.
async function refundCardPaymentOnFailure(env, auth, access, error) {
  if (access?.source !== "payment") return { refunded: false, skipped: true, reason: "NOT_CARD_PAYMENT" };
  const paymentDocId = clean(access.paymentDocId, 64);
  if (!mongoose.Types.ObjectId.isValid(paymentDocId)) return { refunded: false, reason: "PAYMENT_MISSING" };

  try {
    const payment = await Payment.findOne({
      _id: paymentDocId,
      userId: auth.userId,
      featureKey: FEATURE_KEY,
      status: { $in: ["paid", "success", "fulfilled"] },
    }).lean();
    if (!payment) return { refunded: false, reason: "PAYMENT_NOT_FOUND" };

    return await autoRefundSinglePaymentDeliveryFailure(
      env,
      payment,
      clean(error?.code || "neo_operation_room_generation_failed", 80),
      AUTO_REFUND_REASON,
      "neo_operation_room_generation",
    );
  } catch (refundError) {
    console.error("[neo-operation-room] card auto-refund failed", { message: clean(refundError?.message || refundError, 300) });
    return { refunded: false, refundFailed: true, reason: clean(refundError?.message || refundError, 300) };
  }
}

// 실패 확정 뒤의 기존 전액 환불 순서(핸들러 catch·정체 확정 공용). 각 단계는 같은 키로 멱등이다 —
// 실행 가드는 executionKey, 이용권은 refundId, 카드는 환불 직전 Payment 재조회(이미 취소면 PAYMENT_NOT_FOUND).
async function refundNeoGenerationFailure(env, auth, { access, idempotencyKey, sessionId, evidenceIds, error, native = false }) {
  await releaseRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds: evidenceIds || [access?.paymentDocId, access?.claimEvidenceId] });
  await failRefundableExecution(env, auth, idempotencyKey, sessionId, error);
  const pass = !native && access?.accessType === "pass" ? await restorePassOnFailure(auth, idempotencyKey) : null;
  const refund = await refundCardPaymentOnFailure(env, auth, access, error);
  return { refund, pass };
}

// 2026-11-19 R2b 다시 시도 우선(사용자 승인 "다시 시도 먼저로 변경 (추천)", 환불 시각 = 생성 + 7일):
// 웹 첫 브리핑의 요청 중 종결 실패는 바로 환불하지 않고 창 안에서 무료 다시 시도를 연다(결제·이용권 증빙은 그대로).
// Toss 네이티브·계산 오류·결정적 조립 실패(noRetry — 같은 장으로 다시 조립해도 같은 결과)는 기존 즉시 환불을 유지한다.
// 창이 지났거나 환불이 시작됐으면 retryableFailureMeta 가 null 이라 기존 즉시 환불로 간다(fail-closed).
function neoRetryMeta(request, doc, error) {
  if (nativeTossContext(request) || doc?.llmMeta?.tossNative === true || error?.noRetry) return null;
  const code = clean(error?.code || "LLM_FAILED", 40);
  if (/BIRTH|CHART|CALCULATION/.test(code)) return null;
  return retryableFailureMeta(doc || {}, Date.now(), code);
}
// 응답용 다시 시도 상태. 최상위 retryable 은 클라이언트에서 "자동으로 계속 조회"라는 뜻이라 쓰지 않는다.
function neoRetryPayload(request, doc) {
  if (nativeTossContext(request) || doc?.llmMeta?.tossNative === true) return {};
  const state = publicRetryState(doc, Date.now());
  const sessionId = String(doc?.id || "");
  return state ? { sessionId, refunded: false, retry: { available: true, refundAt: state.refundAt, sessionId } } : {};
}
// 다시 시도는 상한(8회)을 다 쓴 장만 시도 수를 새로 연다. 통과한 장·진행 중인 장의 기록은 그대로 둔다.
export function neoRetryReset(fresh) {
  const attempts = { ...(fresh?.llmMeta?.attempts || {}) }, unbilled = { ...(fresh?.llmMeta?.unbilledFailures || {}) };
  for (const [key, value] of Object.entries(attempts)) {
    if (key.includes(":") || Number(value || 0) < NEO_SECTION_MAX_ATTEMPTS) continue;
    attempts[key] = 0; delete attempts[`${key}:lengthRepair`]; delete unbilled[key];
  }
  return { "llmMeta.attempts": attempts, "llmMeta.unbilledFailures": unbilled };
}

// 2026-11-19 S16 "전체 완료 후 한 번에": completed 전에는 진행 수·식별자·입력 메타만 내보낸다.
// 브리핑·근거 요약·현실 점검·수정 명령서·대화 등 본문 필드는 completed 일 때만 싣고, 작성 중인 수정본(pendingRefinedOrder)은
// 완료 전 본문이므로 어떤 상태에서도 싣지 않는다. 저장 문서는 바꾸지 않는다(재열람은 그대로 원본).
const NEO_BODY_FIELDS = ["compatScores", "methodSummary", "initialBriefing", "realityCheck", "refinedOrder", "refinementHistory", "versionHistory", "messages"];
function publicSession(doc) {
  const session = publicSessionFields(doc);
  if (session.status !== "completed") for (const field of NEO_BODY_FIELDS) delete session[field];
  return session;
}

function publicSessionFields(doc) {
  const raw = typeof doc?.toObject === "function" ? doc.toObject() : doc;
  const compat = raw?.methodSummary?.compat || null;
  return {
    ok: true,
    id: clean(raw?.id || raw?._id),
    sessionId: clean(raw?.id || raw?._id),
    status: clean(raw?.status),
    accessType: clean(raw?.accessType),
    selectedMethod: clean(raw?.selectedMethod),
    topic: clean(raw?.topic),
    intensity: clean(raw?.intensity),
    question: clean(raw?.question),
    // 궁합 모드 요약. 🔴 상대의 생년월일·출생지는 싣지 않는다 — 결과 화면이 쓰지 않는 값이라
    //    응답에 담을 이유가 없다(상담 문서에는 재열람을 위해 남는다).
    relationshipMode: compat ? "compat" : "solo",
    relationshipStatus: clean(raw?.relationshipStatus),
    compatScores: compat?.scores || null,
    partnerBirthTimeUnknown: compat?.uncertainty?.partnerBirthTimeUnknown === true,
    methodSummary: raw?.methodSummary || null,
    initialBriefing: raw?.initialBriefing || null,
    realityCheck: raw?.realityCheck || null,
    refinedOrder: raw?.refinementStatus === "generating" ? null : raw?.refinedOrder || null,
    pendingRefinedOrder: null,
    refinementAllowance: neoRefinementAllowance(raw),
    refinementHistory: neoRefinementHistory(raw).map(({usedLifeHistory,...entry})=>entry),
    refinementProgress: Object.keys(raw?.llmMeta?.refinement?.sections || {}),
    refinementStatus: clean(raw?.refinementStatus),
    generationError: raw?.generationError || null,
    refinementError: raw?.refinementError || null,
    versionHistory: safeArray(raw?.versionHistory).map((entry) => ({
      version: entry?.version,
      documentType: entry?.documentType,
      operationTitle: entry?.operationTitle || entry?.title || "",
      createdAt: entry?.createdAt || entry?.completedAt || "",
    })),
    messages: safeArray(raw?.messages).map((message) => ({
      role: message.role,
      content: message.content,
      createdAt: message.createdAt,
    })),
    resultUrl: raw?.id ? `/neo-operation-room/result?attemptId=${encodeURIComponent(raw.id)}` : "",
    createdAt: raw?.createdAt,
    updatedAt: raw?.updatedAt,
  };
}

// ── 사자 휘장(배지) 서버 지갑 ─────────────────────────────────────────────
// 꿀방울(fortune-tea-house)과 동일한 "지갑+멱등 원장" 패턴. 코인/월정석 등 결제 재화와
// 완전히 분리된 무료 보상 재화이므로 models.js를 건드리지 않고 raw 컬렉션으로 자기완결 구현한다.
const NEO_BADGE_SCOPE = "NEO_OPERATION_ROOM";
const NEO_BADGE_LETTER_COST = 5; // 편지/PDF 해금에 필요한 휘장 수(프론트 NEO_LETTER_BADGE_COST와 동일)
const NEO_BADGE_GRADE_COUNT = 10; // 휘장 등급 이미지 종류

function neoBadgeCollections() {
  const db = (scopeConnection() || mongoose.connection).db;
  return {
    wallets: db.collection("neo_operation_room_badge_wallets"),
    ledgers: db.collection("neo_operation_room_badge_ledgers"),
  };
}

function neoBadgePayload(doc, extra = {}) {
  const balance = Math.max(0, Math.floor(Number(doc?.balance ?? 0)));
  const totalEarned = Math.max(0, Math.floor(Number(doc?.totalEarned ?? 0)));
  const totalSpent = Math.max(0, Math.floor(Number(doc?.totalSpent ?? 0)));
  return {
    serviceScope: NEO_BADGE_SCOPE,
    balance,
    totalEarned,
    totalSpent,
    // 방금 받은 휘장의 등급 인덱스(가장 최근 적립분). 장식용 스탬프 이미지 선택에만 쓰인다.
    currentBadgeIndex: totalEarned > 0 ? (totalEarned - 1) % NEO_BADGE_GRADE_COUNT : 0,
    letterCost: NEO_BADGE_LETTER_COST,
    unlocked: balance >= NEO_BADGE_LETTER_COST,
    authenticated: true,
    ...extra,
  };
}

// 상담 1회당 휘장 1개 적립 — 멱등 원장(_id: earn:userId:sessionId)으로 중복 적립을 막는다.
async function grantNeoResultBadge(userId, sessionId) {
  const cleanUserId = clean(userId);
  const cleanSessionId = clean(sessionId, 180);
  if (!cleanUserId || !cleanSessionId) return false;
  const now = new Date();
  const { wallets, ledgers } = neoBadgeCollections();
  let earned = false;
  try {
    await ledgers.insertOne({
      _id: `earn:${cleanUserId}:${cleanSessionId}`,
      userId: cleanUserId,
      type: "earn",
      amount: 1,
      reason: "NEO_OPERATION_ROOM_CONSULTATION_REWARD",
      serviceScope: NEO_BADGE_SCOPE,
      relatedSessionId: cleanSessionId,
      createdAt: now,
    });
    earned = true;
  } catch (error) {
    if (Number(error?.code) !== 11000) throw error;
  }
  if (earned) {
    await wallets.updateOne(
      { userId: cleanUserId, serviceScope: NEO_BADGE_SCOPE },
      {
        $inc: { balance: 1, totalEarned: 1 },
        $set: { lastEarnedAt: now, updatedAt: now },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    );
  }
  return earned;
}

// 최초 조회 시 서버 상담기록 기준으로 과거 완료 상담 수만큼 1회 backfill(사용자 선택).
// migratedAt 가드로 이후 조회에서는 건너뛴다. grant가 멱등이라 중간 실패 후 재실행돼도 안전.
async function ensureNeoBadgeBackfill(userId, request) {
  const cleanUserId = clean(userId);
  if (!cleanUserId) return;
  const { wallets } = neoBadgeCollections();
  const wallet = await wallets.findOne({ userId: cleanUserId, serviceScope: NEO_BADGE_SCOPE });
  if (wallet?.migratedAt) return;
  const sessions = await NeoOperationRoomConsultation.find({ userId: cleanUserId, status: "completed" })
    .select("id userId idempotencyKey inputHash paymentId")
    .lean();
  for (const session of sessions) {
    if(nativeTossContext(request)){
      try{await nativeTossContext(request).assertStored(session);}
      catch(error){if(['ORDER_REFUNDED','RESULT_NOT_FOUND'].includes(error.code))continue;throw error;}
    }
    await grantNeoResultBadge(cleanUserId, session?.id);
  }
  const now = new Date();
  await wallets.updateOne(
    { userId: cleanUserId, serviceScope: NEO_BADGE_SCOPE },
    { $set: { migratedAt: now, updatedAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true },
  );
}

// 계정 귀속 휘장 잔량 조회(달빛 앨범 방식). 미인증은 401이 아니라 authenticated:false로 반환하고,
// 프론트 가드가 이를 검사해 정상 잔량을 0으로 덮지 않는다(꿀방울 회귀 방지와 동일 원칙).
async function readNeoBadgeState(request, env) {
  const auth = await getOptionalUserFromRequest(request, env);
  if (!auth?.userId) {
    return neoBadgePayload(null, { authenticated: false });
  }
  try {
    await connectDb(env);
    const doc = await withMongoRetry(env, async () => {
      await ensureNeoBadgeBackfill(auth.userId,request);
      const { wallets } = neoBadgeCollections();
      return wallets.findOne({ userId: clean(auth.userId), serviceScope: NEO_BADGE_SCOPE });
    });
    return neoBadgePayload(doc, { authenticated: true });
  } catch (error) {
    console.warn("[neo-operation-room/badges] read failed", clean(error?.message || error, 300));
    return neoBadgePayload(null, { authenticated: true, disabled: true });
  }
}

// 특정 세션 로드용: 이 세션 휘장 적립 보장 + 잔량 + 이 세션 편지/PDF 해금 여부.
// 상담 완료 결과를 여는 첫 로드에서 적립되며(awardedNow=true → "새 휘장 수여" 연출),
// 재조회 시에는 멱등이라 awardedNow=false. 결과 조회는 반드시 발생하므로 "상담 1회당 1개"가 보장된다.
async function readNeoBadgeForSession(userId, sessionId, request) {
  const cleanUserId = clean(userId);
  if (!cleanUserId) return neoBadgePayload(null, { authenticated: false });
  const cleanSessionId = clean(sessionId, 180);
  const awardedNow = await grantNeoResultBadge(cleanUserId, cleanSessionId);
  await ensureNeoBadgeBackfill(cleanUserId,request);
  const { wallets, ledgers } = neoBadgeCollections();
  const [wallet, spend] = await Promise.all([
    wallets.findOne({ userId: cleanUserId, serviceScope: NEO_BADGE_SCOPE }),
    cleanSessionId ? ledgers.findOne({ _id: `spend:${cleanUserId}:${cleanSessionId}` }) : Promise.resolve(null),
  ]);
  return neoBadgePayload(wallet, { authenticated: true, benefitsUnlocked: Boolean(spend), awardedNow });
}

// 휘장 5개로 편지/PDF 해금. 멱등 원장(_id: spend:userId:sessionId)으로 동일 세션 이중 차감을 막는다.
async function spendNeoBadges(request, env, sessionId) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth?.userId) return { ok: false, reason: "LOGIN_REQUIRED", badge: neoBadgePayload(null, { authenticated: false }) };
  const cleanSessionId = clean(sessionId, 180);
  if (!cleanSessionId) return { ok: false, reason: "missing_key", badge: neoBadgePayload(null, { authenticated: true }) };
  await connectDb(env);
  const cleanUserId = clean(auth.userId);
  await ensureNeoBadgeBackfill(cleanUserId,request);
  const { wallets, ledgers } = neoBadgeCollections();
  const spendId = `spend:${cleanUserId}:${cleanSessionId}`;

  // 이미 이 세션으로 해금했으면(멱등) 재차감 없이 성공.
  const existingSpend = await ledgers.findOne({ _id: spendId });
  if (existingSpend) {
    const wallet = await wallets.findOne({ userId: cleanUserId, serviceScope: NEO_BADGE_SCOPE });
    return { ok: true, badge: neoBadgePayload(wallet, { authenticated: true, benefitsUnlocked: true }) };
  }

  // 기존 해금은 위에서 재조회한다. 신규 개별 PDF/편지 교환은 차감 없이 종료한다.
  const wallet = await wallets.findOne({ userId: cleanUserId, serviceScope: NEO_BADGE_SCOPE });
  return { ok: false, reason: "STRATEGY_BOOK_REQUIRED", badge: neoBadgePayload(wallet, { authenticated: true }), strategyBooksUrl: "/neo-operation-room/strategy-books/" };
}

async function handleEnsureAccess(request, env) {
  const body = await readJson(request);
  const normalized = normalizeInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);
  const idempotencyKey = readIdempotencyKey(request, body);
  if (idempotencyKey.length < 12) return invalidInput(INVALID_INPUT_MESSAGE);
  // 인증하면서 접근 판정 필드까지 한 번에 읽어 authUserDoc로 받는다(선검사의 User 재조회 제거).
  const auth = await getOptionalUserFromRequest(request, env, {
    surfaceDbInfraError: true,
    userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION,
  });
  if (!auth) return loginRequired();
  if (!nativeTossContext(request)) await registerPreparedGgulDelivery(env, { service: 'neo-operation-room', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash, body });
  const pricing = getPricing();
  if(nativeTossContext(request)){
    const access=await nativeTossContext(request).access(body,normalized,idempotencyKey);
    if(!access.ok&&ziweiBirthTimeMissing(normalized))return ziweiBirthTimeRequired();
    return access.ok?json({ok:true,accessType:access.accessType,paymentId:access.paymentId}):paymentRequired(pricing,idempotencyKey);
  }
  const access = await resolveEnsureAccess(env, auth, pricing, idempotencyKey, normalized.inputHash);
  if (access.ok) {
    return json({
      ok: true,
      accessToken: await createAccessToken(env, {
        userId: auth.userId,
        accessType: access.accessType,
        idempotencyKey,
        inputHash: normalized.inputHash,
        paymentId: access.paymentId || "",
      }),
      accessType: access.accessType,
      consultation: access.existing ? publicSession(access.existing) : null,
    });
  }
  if (access.reason === "LOGIN_REQUIRED") return loginRequired();
  if (access.reason === "INVALID_INPUT") return invalidInput(INVALID_INPUT_MESSAGE, 409);
  // 2026-12-17 자미 방식은 자미 단독 상담이라 생시 필수. 결제를 새로 요구할 때만 돌려보낸다.
  if (ziweiBirthTimeMissing(normalized)) return ziweiBirthTimeRequired();
  return paymentRequired(pricing, idempotencyKey);
}

function ziweiBirthTimeMissing(normalized) {
  const input = normalized?.input || {};
  return input.selectedMethod === "ziwei" && (input.birthInfo?.birthTimeUnknown === true || input.partnerBirthInfo?.birthTimeUnknown === true);
}

function ziweiBirthTimeRequired() {
  return json({ ok: false, reason: ZIWEI_BIRTH_TIME_REQUIRED_REASON, message: ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE }, { status: 422 });
}

// A request owns one wave. Successful siblings are persisted before the next wave starts.
function neoBody(value, key = "") {
  if (/^(title|operationTitle|name|label|status|method|selectedMethod|documentType|area|palace|coreDiagnosis|repeatedPattern|currentProblem|nextStepPrompt)$/i.test(key)) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(item => neoBody(item)).join("\n");
  if (value && typeof value === "object") return Object.entries(value).map(([name, item]) => neoBody(item, name)).filter(Boolean).join("\n");
  return "";
}
// 2026-11-18 S3-H: 마지막 시도의 초안이 되풀이 문장 때문에만 반려될 때, 같은 문장의 뒤 사본만 결정적으로 지운다.
// priorText = 이미 저장된 다른 챕터 본문(챕터 간 되풀이). 제목류 키는 건드리지 않고, 호출부가 분량·되풀이를 다시 검사한다.
function dedupeNeoSectionRow(row, priorText = "") {
  if (!row?.ok || !row.parsed) return row;
  let seen = String(priorText || "");
  const walk = (value, key = "") => {
    if (typeof value === "string") {
      if (!neoBody(value, key)) return value;
      const next = dropRepeatedReportSentences(value, seen);
      seen += "\n" + next;
      return next;
    }
    if (Array.isArray(value)) return value.map(item => walk(item));
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, walk(item, name)]));
    return value;
  };
  return { ...row, parsed: walk(row.parsed), deduped: true };
}
function neoShape(value, schema) {
  if (Array.isArray(schema)) return Array.isArray(value) && value.length > 0 && value.every(item => neoShape(item, schema[0]));
  if (schema && typeof schema === "object") return value && typeof value === "object" && Object.entries(schema).every(([key, item]) => neoShape(value[key], item));
  return typeof schema === "number" ? Number.isFinite(Number(value)) : typeof value === "string" && value.trim().length > 0;
}
// skipEvidence: 2회째 시도부터 근거 인용 누락은 반려하지 않는다(S16 — 금칙어·빈 필드·형식은 그대로 하드 규칙).
function neoSectionReady(section, row, input, methodSummary, allowShort = false, skipEvidence = false) {
  if (!row?.ok || !neoShape(row.parsed, section.schema) || hasForbiddenResultText(row.parsed)) return false;
  for (const [path, count] of Object.entries(section.counts || {})) {
    const list = path.split(".").reduce((value, key) => value?.[key], row.parsed);
    if (!Array.isArray(list) || list.length < count) return false;
  }
  // Count the rendered, normalized values; aliases and the calculated fallback cannot inflate length.
  const rendered = mergeNeoInitialSections([row], input, { ...methodSummary, evidenceSummary: "", summary: "" });
  const text = neoBody(rendered);
  if (!countPaidReportBodyChars(text) || (!allowShort && countPaidReportBodyChars(text) < section.minChars) || hasRepeatedReportPassage(text)) return false;
  if (!skipEvidence && section.id === "methodEvidence" && methodSummary?.evidenceTokens?.length && !briefingCitesEvidence(rendered, methodSummary.evidenceTokens)) return false;
  return true;
}
function neoInitialSectionsFor(doc) {
  return doc?.methodSummary?.compat ? neoCompatInitialSections(doc.selectedMethod) : NEO_INITIAL_SECTIONS;
}
// 2026-11-19 S16 완결 판정: 필수 챕터가 모두 저장돼 있고 각 챕터의 필수 필드·목록 개수가 비어 있지 않으며
// 합친 브리핑이 있다. 분량은 기준이 아니다. completed 로 넘기는 모든 경로(handleStart·정체 구제)가 이 판정을 통과해야 한다.
export function isNeoOperationRoomComplete(doc) {
  if (!doc?.initialBriefing || typeof doc.initialBriefing !== "object") return false;
  const rows = doc.llmMeta?.sections || {};
  return neoInitialSectionsFor(doc).every(section => {
    const row = rows[section.id];
    if (!row?.ok || !neoShape(row.parsed, section.schema) || hasForbiddenResultText(row.parsed)) return false;
    for (const [path, count] of Object.entries(section.counts || {})) {
      const list = path.split(".").reduce((value, key) => value?.[key], row.parsed);
      if (!Array.isArray(list) || list.length < count) return false;
    }
    return countPaidReportBodyChars(neoBody(row.parsed)) > 0;
  });
}
function stableNeo(value) {
  if (Object.prototype.toString.call(value) === "[object Date]") return value.toISOString();
  if (Array.isArray(value)) return value.map(stableNeo);
  if (value && typeof value === "object" && !(value instanceof Date)) return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableNeo(value[key])]));
  return value;
}
async function saveNeoDelivery(filter, fields, resultId) {
  try {
    const saved = await NeoOperationRoomConsultation.findOneAndUpdate(filter, { $set: fields }, { new: true }).lean();
    if (!saved || Object.keys(fields).some(key => JSON.stringify(stableNeo(saved[key])) !== JSON.stringify(stableNeo(fields[key])))) throw resultStorageUnavailable(resultId);
    const confirmed = await NeoOperationRoomConsultation.findOne({ id: resultId, userId: filter.userId }).lean();
    if (!confirmed || Object.keys(fields).some(key => JSON.stringify(stableNeo(confirmed[key])) !== JSON.stringify(stableNeo(saved[key])))) throw resultStorageUnavailable(resultId);
    return confirmed;
  } catch { throw resultStorageUnavailable(resultId); }
}
function pendingNeo(doc) {
  return json({ ...publicSession(doc), resultId: doc.id, retryable: true,
    completedChapters: Object.keys(doc.llmMeta?.sections || {}), totalChapters: 14 }, { status: 202, headers: { "Retry-After": "3" } });
}
async function handleStart(request, env, ctx = null, recoveryAuth = null) {
  let body = await readJson(request);
  const auth = recoveryAuth || await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  await connectDb(env);
  const requestedId = clean(body.sessionId || body.resultId, 120);
  let existing = requestedId ? await NeoOperationRoomConsultation.findOne({ id: requestedId, userId: auth.userId }).lean() : null;
  if (requestedId && !existing) return json({ ok: false, reason: "RESULT_NOT_FOUND" }, { status: 404 });
  if(existing&&nativeTossContext(request))await nativeTossContext(request).assertStored(existing);
  if (existing?.status === "completed") return json(publicSession(existing));
  if (existing?.llmMeta?.resumeBody) body = existing.llmMeta.resumeBody;
  const normalized = normalizeInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);
  const idempotencyKey = existing?.idempotencyKey || readIdempotencyKey(request, body);
  if (idempotencyKey.length < 12) return invalidInput(INVALID_INPUT_MESSAGE);
  if (!nativeTossContext(request)) await assertPreparedGgulInput(env, { service: 'neo-operation-room', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash });
  existing ||= await NeoOperationRoomConsultation.findOne({ userId: auth.userId, idempotencyKey }).lean();
  if (existing && clean(existing.inputHash) !== normalized.inputHash) return invalidInput(INVALID_INPUT_MESSAGE, 409);
  if(existing&&nativeTossContext(request))await nativeTossContext(request).assertStored(existing);
  if (existing?.status === "completed") return json(publicSession(existing));
  if (existing?.llmMeta?.resumeBody) body = existing.llmMeta.resumeBody;
  const pricing = getPricing();
  let access = await resolveStartAccess({ request, env, auth, body, normalized, pricing, idempotencyKey });
  if (!access.ok) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED", message: PAYMENT_VERIFY_FAILED_MESSAGE }, { status: 402 });
  if (existing?.status === "generation_failed") return json({ ok: false, reason: "LLM_ERROR", message: LLM_ERROR_MESSAGE, ...neoRetryPayload(request, existing) }, { status: 409 });
  // 결제 증빙 1건 = 상담 1건(2026-10-16). 서버가 찾은 결제 문서·월정석 원장 ID 만 묶는다(이용권·관리자는 건너뜀).
  const evidenceIds = [access.paymentDocId, access.claimEvidenceId];
  const evidenceClaim = await claimRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds, featureKey: FEATURE_KEY });
  if (!evidenceClaim.ok) return json(evidenceClaimErrorBody(evidenceClaim), { status: evidenceClaim.status });
  const sessionId = existing?.id || `neoop_${clean(auth.userId).slice(-8)}_${Date.now().toString(36)}`;
  const locale = toAiLocale(existing
    ? existing.llmMeta?.locale || existing.llmMeta?.resumeBody?.locale || "ko"
    : getAmbientAiLocale() || body.locale);
  const resumeBody = { ...body, idempotencyKey, locale };
  delete resumeBody.accessToken;
  delete resumeBody.historyProfileId;
  if (!existing) {
    try {
      // 판정이 재시도마다 달라지지 않게 새 기록을 만들 때 고정한다. 기존 기록은 아래 false 경로로 예전 값을 유지한다.
      const traitOn = traitPackOn(env, 'neo', locale);
      let traitMeta = {};
      const initialZiweiSummary = (normalized.input.selectedMethod === 'ziwei' && env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true')
        || (normalized.input.selectedMethod === 'saju' && sajuAuthorityOn(env))
        ? await calculateMethodSummary(env, normalized, request, (self, partner) => { if (traitOn) traitMeta = neoTraitMeta(normalized.input, self, partner); }) : null;
      const historyProfileId = clean(body.historyProfileId,80);
      const lifePin = !auth.tossNative && normalized.input.selectedMethod === "saju" && !normalized.input.partnerBirthInfo && historyProfileId
        ? await pinConsultationHistory(env,"neo",auth.userId,historyProfileId,loadNeoHistory) : undefined;
      await NeoOperationRoomConsultation.create({ id: sessionId, userId: auth.userId, idempotencyKey, inputHash: normalized.inputHash,
        ...(initialZiweiSummary ? { methodSummary: initialZiweiSummary } : {}),
        ...normalized.input, accessType: access.accessType, paymentId: access.paymentId || "", status: "generating",
        llmMeta: { locale, resumeBody, neoPromptVersion: NEO_PROMPT_VERSION, sections: {}, attempts: {}, ...(lifePin ? {...lifePin,historyProfileId} : {}), answerVoice: selectAnswerVoice(env), ...(auth.tossNative?{tossNative:true}:{}), ...(traitOn ? { traitFirst: TRAIT_FIRST_META_V2 } : {}), ...traitMeta,
          // 신살 블록 핀(사주 세션만). 생성·재시도·현실 점검 수정은 shinsalFactsPinned 로 읽는다. 키 없는 옛 세션은 계속 꺼진다.
          ...(normalized.input.selectedMethod === 'saju' && selectShinsalFacts(env, 'neo') ? { shinsalFacts: selectShinsalFacts(env, 'neo') } : {}) } });
      existing = await NeoOperationRoomConsultation.findOne({ id: sessionId, userId: auth.userId }).lean();
      if (!existing) throw resultStorageUnavailable(sessionId);
    } catch (error) {
      if (error?.code === 11000) {
        const duplicate = await NeoOperationRoomConsultation.findOne({ userId: auth.userId, idempotencyKey }).lean();
        if (duplicate) return duplicate.status === "completed" ? json(publicSession(duplicate)) : pendingNeo(duplicate);
      }
      throw resultStorageUnavailable(sessionId);
    }
  }
  if (await deferStoredGgulDelivery(env, 'neo-operation-room', auth.userId, sessionId, access.accessType)) return pendingNeo(existing);
  const lockToken = crypto.randomUUID();
  let doc;
  try {
    doc = await NeoOperationRoomConsultation.findOneAndUpdate({ id: sessionId, userId: auth.userId, status: { $nin: ["completed", "generation_failed"] },
      $or: [{ "llmMeta.lockedAt": { $exists: false } }, { "llmMeta.lockedAt": null }, { "llmMeta.lockedAt": { $lt: new Date(Date.now() - ggulNativeLeaseMs(env, GENERATION_FRESHNESS_MS)) } }] },
      { $set: { "llmMeta.lockToken": lockToken, "llmMeta.lockedAt": new Date() } }, { new: true }).lean();
  } catch { throw resultStorageUnavailable(sessionId); }
  if (!doc) return pendingNeo(existing);
  const filter = { id: sessionId, userId: auth.userId, "llmMeta.lockToken": lockToken, status: { $ne: "completed" } };
  try {
    if (!doc.methodSummary) {
      let traitMeta = {};
      const methodSummary = await calculateMethodSummary({ ...env, ZIWEI_CALENDAR_AUTHORITY_V2: 'false', SAJU_GYEOKGUK_AUTHORITY_V2: 'false' }, normalized, request,
        (self, partner) => { if (doc.llmMeta?.traitFirst === TRAIT_FIRST_META_V2) traitMeta = neoTraitMeta(normalized.input, self, partner); });
      doc = await saveNeoDelivery(filter, { methodSummary, llmMeta: { ...doc.llmMeta, resumeBody, ...traitMeta } }, sessionId);
    }
    const sections = doc.methodSummary?.compat ? neoCompatInitialSections(normalized.input.selectedMethod) : NEO_INITIAL_SECTIONS;
    const sectionText = row => neoBody(mergeNeoInitialSections(row ? [row] : [], normalized.input, { ...doc.methodSummary, evidenceSummary: "", summary: "" }));
    const sectionChars = row => countPaidReportBodyChars(sectionText(row));
    // 2회째 시도부터 근거 인용 누락은 걸러 받는다(scrub 단계). 시도 수는 저장된 예약 기준이다.
    const scrubbing = section => Number(doc.llmMeta.attempts?.[section.id] || 0) >= 2;
    const usable = (section, row) => neoSectionReady(section, row, normalized.input, doc.methodSummary, true, scrubbing(section));
    const drifted = row => neoRegisterDrift(sectionText(row));
    // 완결 = 분량 기준 충족 + 반말 한 어조. 미달이지만 쓸 수 있는 초안은 2회 상한 안에서 한 번만 보강하고
    // (ai-and-db.md: 분량 미달 시 1회 보강 후 확정), 보강 뒤에는 더 나은 쪽을 그대로 전달한다.
    const complete = (section, row) => neoSectionReady(section, row, normalized.input, doc.methodSummary, false) && !drifted(row);
    const accepted = section => {
      const row = doc.llmMeta.sections?.[section.id];
      if (complete(section, row)) return true;
      const tries = doc.llmMeta.attempts || {};
      return usable(section, row) && Boolean(tries[`${section.id}:lengthRepair`] || Number(tries[section.id] || 0) >= 2);
    };
    const missing = sections.filter(section => !accepted(section));
    // 2026-11-19 S16: 라운드(4회)를 다 써도 빠진 챕터는 다음 웨이브·복구 크론이 다시 시도한다. 나머지만으로 전달(축소 전달)하지 않는다.
    // 상한(8회)을 다 쓴 챕터가 남으면 실패 확정 → 아래 catch 의 기존 전액 환불. 진전 없는 정체는 settleStuckDelivery 가 확정한다.
    if (missing.some(section => Number(doc.llmMeta.attempts?.[section.id] || 0) >= NEO_SECTION_MAX_ATTEMPTS)) throw Object.assign(new Error(LLM_ERROR_MESSAGE), { code: "LLM_FAILED" });
    if (missing.length) {
      const selected = missing.slice(0, PAID_LLM_PARTS_PER_REQUEST);
      const reservedFrom = { ...doc.llmMeta.attempts };
      const attempts = { ...doc.llmMeta.attempts };
      selected.forEach(section => {
        if (usable(section, doc.llmMeta.sections?.[section.id])) attempts[`${section.id}:lengthRepair`] = 1;
        attempts[section.id] = Number(attempts[section.id] || 0) + 1;
      });
      doc = await saveNeoDelivery(filter, { llmMeta: { ...doc.llmMeta, resumeBody, attempts } }, sessionId);
      await startRefundableExecution(env, auth, access, idempotencyKey, sessionId, pricing);
      const context = { ...normalized.input, neoPromptVersion: doc.llmMeta.neoPromptVersion, birthTimeUnknown: normalized.input.birthInfo?.birthTimeUnknown === true, methodSummary: doc.methodSummary, answerVoice: pinAnswerVoice(doc.llmMeta, env), ...(doc.llmMeta.traitPacks ? { traitPacks: doc.llmMeta.traitPacks } : {}),
        ...(shinsalFactsPinned(doc.llmMeta, env, 'neo') ? { shinsalFacts: true } : {}) };
      let queue = Promise.resolve();
      const outcomes = await Promise.allSettled(selected.map(async section => {
        const previousDraft = attempts[`${section.id}:lengthRepair`] ? doc.llmMeta.sections?.[section.id] : null;
        const repairNotes = previousDraft ? [
          neoSectionReady(section, previousDraft, normalized.input, doc.methodSummary, false) ? "" : "\n[분량 보강] 기존 계산 근거를 유지하고 새로운 장면과 행동 조언을 더해 완결된 JSON으로 다시 작성한다. 반복으로 채우지 않는다.",
          drifted(previousDraft) ? "\n[어조 보강] 이전 초안이 존댓말(습니다·세요·당신)로 쓰였다. 처음부터 끝까지 해라체 반말로 쓰고, 사용자는 너로 부른다." : "",
        ].join("") : "";
        const prompt = buildNeoInitialSectionPrompt(section, context) + repairNotes + `\n[완료 기준] 제목·목차·공백을 제외한 본문 최소 ${section.minChars}자, 목표 ${Math.ceil(section.minChars / 0.8)}자. 계산값 → 생활 패턴 → 반대 조건 → 행동 조언으로 전개한다. 반복으로 채우지 않는다.`;
        let row = await runWithAiLocale(locale, () => generateNeoSectionOnce(env, section, prompt, null, Date.now() + ggulNativeBudgetMs(45000), true, attempts[section.id] > 1, neoFinalRoundAttempt(attempts[section.id]), neoHistoryReader(env,doc,section,normalized.input.question)));
        // 2회째 시도부터 초안은 되풀이 문장만 걸러 살린다(S16 scrub) — 반려·재생성보다 걸러 받는 쪽이 전달에 낫다.
        const finalAttempt = Number(attempts[section.id]) >= 2;
        if (row.unbilled) {
          // 생성 전에 거절된 호출은 이 챕터의 예약(과 길이 보강 표시)을 돌려준다. 잠금 소유자만, 챕터당 상한까지.
          // 돌려주기 저장이 실패하면 시도는 쓴 채로 둔다 — 예약보다 많이 부르는 일은 없다.
          const write = queue.catch(() => {}).then(async () => {
            const tries = { ...doc.llmMeta.attempts }, unbilled = doc.llmMeta.unbilledFailures || {};
            if (Number(unbilled[section.id] || 0) >= NEO_UNBILLED_RETRY_LIMIT || Number(tries[section.id] || 0) < 1) return;
            tries[section.id] = Number(tries[section.id]) - 1;
            const repairKey = `${section.id}:lengthRepair`;
            if (reservedFrom[repairKey]) tries[repairKey] = reservedFrom[repairKey]; else delete tries[repairKey];
            try {
              doc = await saveNeoDelivery(filter, { llmMeta: { ...doc.llmMeta, attempts: tries, unbilledFailures: { ...unbilled, [section.id]: Number(unbilled[section.id] || 0) + 1 } } }, sessionId);
            } catch {}
          });
          queue = write;
          await write;
          return;
        }
        if (finalAttempt && row.ok && !usable(section, row)) row = dedupeNeoSectionRow(row);
        if (!usable(section, row)) return;
        const write = queue.catch(() => {}).then(async () => {
          let picked = row;
          const mergedBody = rows => neoBody(mergeNeoInitialSections(Object.values(rows), normalized.input, doc.methodSummary));
          if (finalAttempt && hasRepeatedReportPassage(mergedBody({ ...doc.llmMeta.sections, [section.id]: row }))) {
            const others = { ...doc.llmMeta.sections };
            delete others[section.id];
            const deduped = dedupeNeoSectionRow(row, mergedBody(others));
            if (usable(section, deduped)) picked = deduped;
          }
          const previous = doc.llmMeta.sections?.[section.id];
          if (usable(section, previous)) {
            const rowComplete = complete(section, picked), previousComplete = complete(section, previous);
            if (previousComplete && !rowComplete) return;
            if (previousComplete === rowComplete && sectionChars(previous) >= sectionChars(picked)) return;
          }
          const candidate = { ...doc.llmMeta.sections, [section.id]: picked };
          const briefing = mergeNeoInitialSections(Object.values(candidate), normalized.input, doc.methodSummary);
          if (hasRepeatedReportPassage(neoBody(briefing))) return;
          doc = await saveNeoDelivery(filter, { status: "partial", initialBriefing: briefing, llmMeta: { ...doc.llmMeta, sections: candidate } }, sessionId);
        });
        queue = write;
        await write;
      }));
      const failure = outcomes.find(result => result.status === "rejected");
      if (failure) throw failure.reason;
    }
    const allRows = Object.values(doc.llmMeta.sections || {});
    let briefing = mergeNeoInitialSections(allRows, normalized.input, doc.methodSummary);
    if (sections.some(section => !accepted(section))) return pendingNeo(doc);
    if (hasRepeatedReportPassage(neoBody(briefing))) throw Object.assign(new Error(LLM_ERROR_MESSAGE), { code: "LLM_FAILED", noRetry: true });
    // 완결 판정(fail-closed): 필수 챕터·필드가 하나라도 비면 전달하지 않는다.
    if (!isNeoOperationRoomComplete({ ...doc, initialBriefing: briefing })) throw Object.assign(new Error(LLM_ERROR_MESSAGE), { code: "LLM_FAILED", noRetry: true });
    // 판정이 모두 끝난 뒤에 빠진 성향만 저장한 문장으로 채운다.
    briefing = supplementNeoTraits(briefing, doc.llmMeta.traitPacks);
    if (doc.status !== "delivery_pending") doc = await saveNeoDelivery(filter, { status: "delivery_pending", initialBriefing: briefing,
      messages: [{ role: "user", content: normalized.input.question, createdAt: new Date() }, { role: "assistant", content: JSON.stringify(briefing), createdAt: new Date() }] }, sessionId);
    try { access = await resolveStartAccess({ request, env, auth, body: resumeBody, normalized, pricing, idempotencyKey }); }
    catch (error) {
      if(nativeTossContext(request)&&error instanceof TossError)throw error;
      throw resultStorageUnavailable(sessionId);
    }
    if (!access.ok) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
    try { await applyUsageOnce({ userId: auth.userId, sessionId, accessType: access.accessType, pricing, source: access.source }); }
    catch { throw resultStorageUnavailable(sessionId); }
    doc = await saveNeoDelivery(filter, { status: "completed", generationError: null, llmMeta: { ...doc.llmMeta, completedAt: new Date().toISOString(), lockToken: "", lockedAt: null } }, sessionId);
    await recordSuccessfulUsage(auth, idempotencyKey, access, sessionId, pricing).catch(error => console.warn("[neo-operation-room] usage record", clean(error?.message, 120)));
    await completeRefundableExecution(env, auth, idempotencyKey, sessionId);
    return json(publicSession(doc));
  } catch (error) {
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") throw error;
    if(nativeTossContext(request)&&error instanceof TossError)throw error;
    const generationError = { code: clean(error?.code || "LLM_FAILED", 80), message: clean(error?.message, 500) };
    const retryable = neoRetryMeta(request, doc, error);
    if (retryable) {
      const saved = await saveNeoDelivery(filter, { status: "generation_failed", generationError, llmMeta: { ...doc.llmMeta, retryable } }, sessionId);
      return json({ ok: false, reason: "LLM_ERROR", message: LLM_ERROR_MESSAGE, ...neoRetryPayload(request, saved) }, { status: 503 });
    }
    await saveNeoDelivery(filter, { status: "generation_failed", generationError }, sessionId);
    const { refund } = await refundNeoGenerationFailure(env, auth, { access, idempotencyKey, sessionId, evidenceIds, error, native: Boolean(nativeTossContext(request)) });
    return json({ ok: false, reason: "LLM_ERROR", message: refund.refunded ? CARD_REFUNDED_MESSAGE : LLM_ERROR_MESSAGE }, { status: 503 });
  } finally {
    await NeoOperationRoomConsultation.updateOne(filter, { $set: { "llmMeta.lockToken": "", "llmMeta.lockedAt": null } }).catch(() => {});
  }
}

async function handleResult(request, env, pathId = "") {
  const url = new URL(request.url);
  const rawId = pathId || url.searchParams.get("attemptId") || url.searchParams.get("id") || "";
  const resultId = clean(decodeURIComponent(rawId), 120);

  // 폴링은 이미 인가된 세션의 결과 조회다. 인증 판정에서 일시적 DB 장애가 나면 로그아웃 유발 401/하드 500이
  // 아니라 재시도 가능한 503으로 흘려보내 클라가 계속 폴링하도록 한다(찻집과 동일한 완충).
  let auth = null;
  try {
    auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  } catch (error) {
    return json({
      ok: false,
      retryable: true,
      reason: "DB_DEGRADED",
      message: "일시적인 연결 문제가 있어요. 잠시 후 다시 시도해 주세요.",
    }, { status: 503 });
  }
  // 로그인 쿠키 판정이 흔들려도, ensure-access가 발급한 서명 액세스 토큰(userId 포함)으로 신원을 확정한다.
  // 토큰의 userId로만 자기 세션을 조회하므로 타인 데이터 접근이 불가능하다(이용권/월정석 경로 강화).
  if (!auth) {
    const fallbackUserId = await resolveResultUserIdFromToken(request, env);
    if (fallbackUserId) auth = { userId: fallbackUserId };
  }
  if (!auth) return loginRequired();
  await connectDb(env);
  const consultation = await NeoOperationRoomConsultation.findOne({
    userId: auth.userId,
    ...(resultId ? { $or: [{ id: resultId }, { idempotencyKey: resultId }] } : { status: { $in: ["generating", "partial", "delivery_pending"] } }),
  }).lean();
  if (!consultation) return json({ ok: false, reason: "RESULT_NOT_FOUND", message: RESULT_NOT_FOUND_MESSAGE }, { status: 404 });

  if(nativeTossContext(request))await nativeTossContext(request).assertStored(consultation);
  const status = clean(consultation.status);
  if (["generating", "partial", "delivery_pending"].includes(status)) {
    const body = consultation.llmMeta?.resumeBody;
    if (!body) return pendingNeo(consultation);
    const access = await resolveStartAccess({ request, env, auth, body, normalized: normalizeInput(body), pricing: getPricing(), idempotencyKey: consultation.idempotencyKey });
    if (!access.ok) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
    return pendingNeo(consultation);
  }
  // 생성 실패 — 실제 원인(계산/LLM)을 코드로 실어 프론트가 정확한 문구를 띄우게 한다(이용권 오표시 방지).
  if (status === "generation_failed" || status === "failed") {
    const failCode = clean(consultation.generationError?.code);
    const isCalculationError = failCode.includes("BIRTH") || failCode.includes("CHART") || failCode.includes("CALCULATION");
    return json({
      ok: false,
      reason: isCalculationError ? "CALCULATION_ERROR" : "LLM_ERROR",
      message: isCalculationError ? CALCULATION_ERROR_MESSAGE : LLM_ERROR_MESSAGE,
      ...(isCalculationError ? {} : neoRetryPayload(request, consultation)),
    }, { status: 409 });
  }
  if (!nativeTossContext(request)&&await isStoredPaidResultRevoked(auth.userId, FEATURE_KEY, consultation)) {
    return json({ ok: false, reason: "PAYMENT_REVOKED", retryable: false }, { status: 403 });
  }
  // 완료 세션을 여는 바로 그 로드에서 휘장 잔량이 항상 정확히 보이도록 적립(멱등)+backfill 후 payload에 싣는다.
  let badge = null;
  try {
    badge = await withMongoRetry(env, () => readNeoBadgeForSession(auth.userId, consultation.id, request));
  } catch (error) {
    console.warn("[neo-operation-room/result] badge attach failed", clean(error?.message || error, 300));
  }
  return json({ ...publicSession(consultation), badge });
}

function neoRefinedSectionReady(section, row, consultation, allowShort = false) {
  if (!row?.ok || !neoShape(row.parsed, section.schema) || hasForbiddenResultText(row.parsed)) return false;
  for (const [path, count] of Object.entries(section.counts || {})) {
    const list = path.split(".").reduce((value, key) => value?.[key], row.parsed);
    if (!Array.isArray(list) || list.length < count) return false;
  }
  const text = neoBody(mergeNeoRefinedSections([row], consultation));
  return countPaidReportBodyChars(text) > 0 && (allowShort || countPaidReportBodyChars(text) >= section.minChars) && !hasRepeatedReportPassage(text);
}
function pendingNeoRefinement(doc) {
  return json({ ...publicSession(doc), resultId: doc.id, retryable: true }, { status: 202, headers: { "Retry-After": "3" } });
}
async function handleRefine(request, env) {
  let body = await readJson(request);
  const sessionId = clean(body.sessionId || body.consultationId || body.id, 120);
  if (!sessionId) return invalidInput(RESULT_NOT_FOUND_MESSAGE);
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  await connectDb(env);
  const existing = await withMongoRetry(env, () => NeoOperationRoomConsultation.findOne({ id: sessionId, userId: auth.userId, status: "completed" }).lean());
  if (!existing?.initialBriefing) return json({ ok: false, reason: "RESULT_NOT_FOUND", message: RESULT_NOT_FOUND_MESSAGE }, { status: 404 });
  if(nativeTossContext(request))await nativeTossContext(request).assertStored(existing);
  if (Object.keys(body).every(key => ["sessionId", "consultationId", "id"].includes(key))) body = { sessionId, ...(existing.llmMeta?.refinement?.realityCheck || existing.realityCheck || {}) };
  const normalized = normalizeRealityCheckInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);
  if (existing.refinedOrder && existing.refinementStatus !== "generating" && existing.realityCheck?.answerHash === normalized.realityCheck.answerHash) return json(publicSession(existing));
  const repeated=neoRefinementHistory(existing).some(entry=>entry.realityCheck?.answerHash===normalized.realityCheck.answerHash);
  if(repeated)return json(publicSession(existing));
  if(neoRefinementAllowance(existing).remaining===0)return json({ok:false,reason:'REFINEMENT_LIMIT_REACHED',message:'현실 점검 질문 2회를 모두 마쳤어요. 저장된 상담은 계속 읽을 수 있어요.'},{status:409});
  if(existing.refinementStatus==='generating'&&existing.llmMeta?.refinement?.answerHash!==normalized.realityCheck.answerHash)return json({ok:false,reason:'REFINEMENT_IN_PROGRESS',message:'진행 중인 현실 점검을 먼저 마쳐 주세요.'},{status:409});
  const resumeBody = existing.llmMeta?.resumeBody || { idempotencyKey: existing.idempotencyKey, paymentId: existing.paymentId };
  const access = await resolveStartAccess({ request, env, auth, body: resumeBody, normalized: { inputHash: existing.inputHash }, pricing: getPricing(), idempotencyKey: existing.idempotencyKey });
  if (!access.ok) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
  const lockToken = crypto.randomUUID();
  let doc;
  try {
    doc = await NeoOperationRoomConsultation.findOneAndUpdate({ id: sessionId, userId: auth.userId, status: "completed", $or: [
      { "llmMeta.refineLockedAt": { $exists: false } }, { "llmMeta.refineLockedAt": null }, { "llmMeta.refineLockedAt": { $lt: new Date(Date.now() - ggulNativeLeaseMs(env, GENERATION_FRESHNESS_MS)) } },
    ] }, { $set: { "llmMeta.refineLockToken": lockToken, "llmMeta.refineLockedAt": new Date() } }, { new: true }).lean();
  } catch { throw resultStorageUnavailable(sessionId); }
  if (!doc) return pendingNeoRefinement(existing);
  const filter = { id: sessionId, userId: auth.userId, status: "completed", "llmMeta.refineLockToken": lockToken };
  try {
    if(neoRefinementHistory(doc).some(entry=>entry.realityCheck?.answerHash===normalized.realityCheck.answerHash))return json(publicSession(doc));
    if(neoRefinementAllowance(doc).remaining===0)return json({ok:false,reason:'REFINEMENT_LIMIT_REACHED'},{status:409});
    if(doc.refinementStatus==='generating'&&doc.llmMeta.refinement?.answerHash!==normalized.realityCheck.answerHash)return json({ok:false,reason:'REFINEMENT_IN_PROGRESS'},{status:409});
    const previous = doc.llmMeta.refinement;
    // 2026-11-19 S16: 수정 명령서는 상담 가격에 포함된 유료 구성이다(현실 점검 2회 포함). 상한을 다 써 실패한 같은 답변을
    // 다시 요청하면 저장된 챕터는 살리고 시도 수만 새로 연다 — 예전에는 같은 상한에 걸려 즉시 다시 실패했다(막다른 길).
    const resumeFailed = previous?.answerHash === normalized.realityCheck.answerHash && doc.refinementStatus === "generation_failed";
    const state = previous?.answerHash === normalized.realityCheck.answerHash
      ? (resumeFailed ? { ...previous, sections: previous.sections || {}, attempts: {} } : previous)
      : { answerHash: normalized.realityCheck.answerHash, realityCheck: normalized.realityCheck, answerVoice: traitPackOf(doc.llmMeta?.traitPacks?.self) ? TRAIT_PACK_VOICE : selectAnswerVoice(env), sections: {}, attempts: {} };
    const accepted = (section, current) => neoRefinedSectionReady(section, current.sections[section.id], doc,
      true);
    const sectionChars = row => countPaidReportBodyChars(neoBody(mergeNeoRefinedSections(row ? [row] : [], doc)));
    const missing = NEO_REFINED_SECTIONS.filter(section => !accepted(section, state));
    if (missing.some(section => Number(state.attempts[section.id] || 0) >= NEO_SECTION_MAX_ATTEMPTS)) throw Object.assign(new Error(LLM_ERROR_MESSAGE), { code: "LLM_FAILED" });
    if (missing.length) {
      const selected = missing.slice(0, PAID_LLM_PARTS_PER_REQUEST);
      const attempts = { ...state.attempts };
      selected.forEach(section => {
        if (neoRefinedSectionReady(section, state.sections[section.id], doc, true)) attempts[`${section.id}:lengthRepair`] = 1;
        attempts[section.id] = Number(attempts[section.id] || 0) + 1;
      });
      doc = await saveNeoDelivery(filter, { refinementStatus: "generating", refinementError: null, llmMeta: { ...doc.llmMeta, refinement: { ...state, attempts } } }, sessionId);
      const context = { neoPromptVersion: doc.llmMeta.neoPromptVersion, selectedMethod: doc.selectedMethod, topic: doc.topic, intensity: doc.intensity, question: doc.question, methodSummary: doc.methodSummary,
        initialBriefing: doc.llmMeta.sections?.repeatedChoice?.usedLifeHistory ? {...doc.initialBriefing,repeatedPattern:undefined} : doc.initialBriefing, realityCheck: state.realityCheck, previousAdviceLog: buildPreviousAdviceLog(doc.initialBriefing, doc),
        previousRefinements: neoRefinementHistory(doc).map(entry=>entry.usedLifeHistory ? {...entry,order:{...entry.order,thisWeekFirstStep:undefined}} : entry), answerVoice: pinAnswerVoice(state, env), ...(doc.llmMeta.traitPacks ? { traitPacks: doc.llmMeta.traitPacks } : {}),
        // 수정 명령서도 상담 시작 때의 핀을 따른다(플래그를 끄면 다음 챕터부터 블록 없이).
        ...(shinsalFactsPinned(doc.llmMeta, env, 'neo') ? { shinsalFacts: true } : {}) };
      let queue = Promise.resolve();
      const outcomes = await Promise.allSettled(selected.map(async section => {
        const prompt = buildNeoRefinedSectionPrompt(section, context) + (attempts[`${section.id}:lengthRepair`] ? "\n[분량 보강] 기존 계산 근거를 유지하고 새로운 장면과 행동 조언을 더해 완결된 JSON으로 다시 작성한다. 반복으로 채우지 않는다." : "") + `\n[완료 기준] 제목·공백을 제외한 본문 최소 ${section.minChars}자, 목표 ${Math.ceil(section.minChars / 0.8)}자. 현실 점검 답변과 계산값에 근거하고 앞 영역을 반복하지 않는다.`;
        const locale = toAiLocale(doc.llmMeta?.locale || doc.llmMeta?.resumeBody?.locale || "ko");
        let row = await runWithAiLocale(locale, () => generateNeoSectionOnce(env, section, prompt, null, Date.now() + ggulNativeBudgetMs(45000), true, attempts[section.id] > 1, neoFinalRoundAttempt(attempts[section.id]), neoHistoryReader(env,doc,section,state.realityCheck.freeform || doc.question)));
        // 2회째 시도부터 되풀이 문장은 걸러 받는다(S16 scrub). 금칙어·빈 필드·형식은 그대로 반려한다.
        const scrubAttempt = Number(attempts[section.id]) >= 2;
        if (scrubAttempt && row.ok && !neoRefinedSectionReady(section, row, doc, true)) row = dedupeNeoSectionRow(row);
        if (!neoRefinedSectionReady(section, row, doc, true)) return;
        const write = queue.catch(() => {}).then(async () => {
          const previous = doc.llmMeta.refinement.sections[section.id];
          if (neoRefinedSectionReady(section, previous, doc, true) && sectionChars(previous) >= sectionChars(row)) return;
          let picked = row;
          const mergedRefined = rows => neoBody(mergeNeoRefinedSections(Object.values(rows), doc));
          if (scrubAttempt && hasRepeatedReportPassage(mergedRefined({ ...doc.llmMeta.refinement.sections, [section.id]: row }))) {
            const others = { ...doc.llmMeta.refinement.sections };
            delete others[section.id];
            const deduped = dedupeNeoSectionRow(row, mergedRefined(others));
            if (neoRefinedSectionReady(section, deduped, doc, true)) picked = deduped;
          }
          const sections = { ...doc.llmMeta.refinement.sections, [section.id]: picked };
          if (hasRepeatedReportPassage(mergedRefined(sections))) return;
          doc = await saveNeoDelivery(filter, { llmMeta: { ...doc.llmMeta, refinement: { ...doc.llmMeta.refinement, sections } } }, sessionId);
        });
        queue = write;
        await write;
      }));
      const failure = outcomes.find(result => result.status === "rejected");
      if (failure) throw failure.reason;
    }
    if (NEO_REFINED_SECTIONS.some(section => !accepted(section, doc.llmMeta.refinement))) return pendingNeoRefinement(doc);
    const refinedOrder = mergeNeoRefinedSections(Object.values(doc.llmMeta.refinement.sections), doc);
    let freshAccess;
    try { freshAccess = await resolveStartAccess({ request, env, auth, body: resumeBody, normalized: { inputHash: doc.inputHash }, pricing: getPricing(), idempotencyKey: doc.idempotencyKey }); }
    catch (error) {
      if(nativeTossContext(request)&&error instanceof TossError)throw error;
      throw resultStorageUnavailable(sessionId);
    }
    if (!freshAccess.ok) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
    const now = new Date();
    doc = await saveNeoDelivery(filter, { refinedOrder, realityCheck: doc.llmMeta.refinement.realityCheck, refinementStatus: "completed", refinementError: null,
      versionHistory: [...(doc.versionHistory || []), { version: neoRefinementHistory(doc).length+2, documentType: "refined_order", operationTitle: refinedOrder.operationTitle, realityCheck: doc.llmMeta.refinement.realityCheck, createdAt: now.toISOString() }],
      messages: [...(doc.messages || []), { role: "user", content: JSON.stringify(doc.llmMeta.refinement.realityCheck), createdAt: now }, { role: "assistant", content: JSON.stringify(refinedOrder), createdAt: now }],
      llmMeta: { ...doc.llmMeta, refinementHistory: [...neoRefinementHistory(doc),{...(doc.llmMeta.refinement.sections.thisWeekFirstStep?.usedLifeHistory ? {usedLifeHistory:true} : {}),order:refinedOrder,realityCheck:doc.llmMeta.refinement.realityCheck,createdAt:now.toISOString()}], refinedAt: now.toISOString(), refineLockToken: "", refineLockedAt: null } }, sessionId);
    return json(publicSession(doc));
  } catch (error) {
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") throw error;
    if(nativeTossContext(request)&&error instanceof TossError)throw error;
    const failed = await saveNeoDelivery(filter, { refinementStatus: "generation_failed", refinementError: { code: clean(error?.code || "LLM_FAILED", 80), message: clean(error?.message, 500) } }, sessionId);
    // 조용한 실패 금지(S16): 이미 전달된 첫 브리핑은 그대로 열리고, 실패한 수정은 포함 횟수를 쓰지 않으며 같은 답변으로 다시 요청할 수 있다고 명시한다.
    return json({ ok: false, reason: "LLM_ERROR", retryable: true, refinementStatus: "generation_failed",
      refinementAllowance: neoRefinementAllowance(failed || doc), message: REFINEMENT_RETRY_MESSAGE }, { status: 503 });
  } finally {
    await NeoOperationRoomConsultation.updateOne(filter, { $set: { "llmMeta.refineLockToken": "", "llmMeta.refineLockedAt": null } }).catch(() => {});
  }
}

// 다시 시도(무료): 같은 소유자의 다시 시도 가능 실패만 빠진 장 이어쓰기(partial)로 되돌리고 기존 시작 경로로 한 웨이브를 돈다.
// 새 결제·차감·증빙 청구를 하지 않는다 — 시작 경로가 같은 멱등 키로 기존 접근을 재확인하고, 차감은 전달 때 한 번뿐이다.
async function handleRetry(request, env, ctx) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  if (nativeTossContext(request) || auth.tossNative) return json({ ok: false, reason: "RETRY_NOT_AVAILABLE", message: LLM_ERROR_MESSAGE }, { status: 409 });
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId || body?.resultId, 120);
  if (!sessionId) return invalidInput(INVALID_INPUT_MESSAGE);
  await connectDb(env);
  const owner = { id: sessionId, userId: clean(auth.userId) };
  const reopened = await reopenRetryableConsultation(NeoOperationRoomConsultation, owner, Date.now(), { reset: neoRetryReset });
  if (!reopened.ok && reopened.reason !== "CONFLICT") {
    const stored = await NeoOperationRoomConsultation.findOne(owner).lean().catch(() => null);
    if (!stored || stored.llmMeta?.tossNative === true) return notFound();
    if (stored.status === "completed") return json(publicSession(stored));
    return json({ ok: false, reason: reopened.reason, message: LLM_ERROR_MESSAGE, ...neoRetryPayload(request, stored) }, { status: 409 });
  }
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  return handleStart(new Request(request.url, { method: "POST", headers, body: JSON.stringify({ sessionId }) }), env, ctx);
}

// 다시 시도 가능 실패의 환불 1건(고객 요청·창 만료 공용). refundEligibleAt 이 붙은 건만, 정산 표시 전까지만 처리한다.
// 단계마다 같은 키로 멱등이다(refundNeoGenerationFailure). 카드 환불이 실패하면 표시하지 않아 다음 크론이 다시 시도한다.
async function settleNeoRetryRefund(env, { id, userId }, model = NeoOperationRoomConsultation, now = Date.now()) {
  const owner = { id: clean(id, 120), userId: String(userId || "") };
  const fresh = await model.findOne(owner).lean();
  const meta = fresh?.llmMeta;
  if (!fresh || fresh.status !== "generation_failed" || !meta?.retryable || !meta.refundEligibleAt || meta.tossNative === true) return { refundStatus: "skipped" };
  if (meta.retryable.refundSettledAt) return { refundStatus: clean(meta.retryable.refundStatus) || "requested" };
  const auth = { userId: owner.userId };
  const idempotencyKey = clean(fresh.idempotencyKey);
  const error = Object.assign(new Error("retry closed without delivery"), { code: clean(meta.retryable.refundReason || "RETRY_REFUND", 80) });
  const access = await storedNeoRefundAccess(env, auth, fresh);
  const { refund, pass } = await refundNeoGenerationFailure(env, auth, { access, idempotencyKey, sessionId: owner.id, error, native: false });
  let refundStatus = "requested";
  if (refund?.refunded || pass?.refunded) refundStatus = "refunded";
  else if (refund?.refundFailed) refundStatus = "failed";
  else if (access.accessType === "admin") refundStatus = "not_required";
  if (refundStatus === "failed") return { refundStatus };
  await model.updateOne({ ...owner, status: "generation_failed" }, { $set: {
    "llmMeta.retryable.refundSettledAt": new Date(now).toISOString(), "llmMeta.retryable.refundStatus": refundStatus } });
  logStuckSettled({ service: "neo-operation-room", sessionId: owner.id, outcome: "retry_refund", refundStatus });
  return { refundStatus };
}

// 고객 환불 요청: 다시 시도 가능 실패를 환불 대상으로 넘기고 바로 정산을 시도한다(실패해도 복구 크론이 이어 정산).
async function handleRefundRequest(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  if (nativeTossContext(request) || auth.tossNative) return json({ ok: false, reason: "REFUND_REQUEST_NOT_AVAILABLE" }, { status: 409 });
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId || body?.resultId, 120);
  if (!sessionId) return invalidInput(INVALID_INPUT_MESSAGE);
  await connectDb(env);
  const owner = { id: sessionId, userId: clean(auth.userId) };
  const marked = await markRetryableRefundDue(NeoOperationRoomConsultation, owner, Date.now(), "CUSTOMER_REQUEST");
  if (!marked.ok) {
    const stored = await NeoOperationRoomConsultation.findOne(owner).lean().catch(() => null);
    if (!stored || stored.llmMeta?.tossNative === true) return notFound();
    return json({ ok: false, reason: marked.reason || "NOT_RETRYABLE" }, { status: 409 });
  }
  let refundStatus = "pending";
  try { refundStatus = (await settleNeoRetryRefund(env, owner)).refundStatus; }
  catch (error) { console.error("[neo-operation-room] retry refund failed", { message: clean(error?.message || error, 300) }); }
  return json({ ok: true, sessionId, refunded: refundStatus === "refunded", refundStatus });
}

// 복구 크론(공용 환불 정산 뒤): 창이 지난 다시 시도 가능 건을 닫고, 환불 대상으로 넘어간 건을 한 번씩 정산한다.
// 다시 연 뒤 방치된 partial·generating 도 창이 지나면 닫힌다(expireRetryableConsultations — 살아 있는 lease 는 제외).
export async function settleDueNeoRetryRefunds(env, { now = Date.now(), model = NeoOperationRoomConsultation, limit = 5 } = {}) {
  await connectDb(env);
  const outcomes = [];
  try { await expireRetryableConsultations(model, now); }
  catch { outcomes.push({ service: "neo-operation-room", refundStatus: "pending" }); }
  const due = await model.find({ status: "generation_failed", "llmMeta.retryable": { $exists: true }, "llmMeta.refundEligibleAt": { $exists: true },
    "llmMeta.retryable.refundSettledAt": { $exists: false }, "llmMeta.tossNative": { $ne: true }, userId: { $exists: true, $ne: null } })
    .sort({ updatedAt: 1 }).limit(limit).select("id userId").lean();
  for (const doc of due) {
    try { outcomes.push({ service: "neo-operation-room", refundStatus: (await settleNeoRetryRefund(env, doc, model, now)).refundStatus }); }
    catch { outcomes.push({ service: "neo-operation-room", refundStatus: "pending" }); }
  }
  return outcomes;
}

export async function handleNeoOperationRoomRoutes(request, env = {}, ctx = null) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/neo-operation-room");
  try {
    if (path === "/strategy-books" || path.startsWith("/strategy-books/")) return await handleNeoStrategyBooks(request, env, path, userId=>ensureNeoBadgeBackfill(userId,request));
    if (method === "GET" && path === "/result") return await handleResult(request, env);
    if (method === "GET" && path.startsWith("/result/")) return await handleResult(request, env, path.slice("/result/".length));
    if (method === "POST" && path === "/ensure-access") return await handleEnsureAccess(request, env);
    if (method === "POST" && path === "/start") return await handleStart(request, env, ctx);
    if (method === "POST" && path === "/refine") return await handleRefine(request, env);
    if (method === "POST" && path === "/retry") return await handleRetry(request, env, ctx);
    if (method === "POST" && path === "/refund-request") return await handleRefundRequest(request, env);
    if (method === "GET" && (path === "/badges" || path === "/badges/balance")) {
      return json({ ok: true, badge: await readNeoBadgeState(request, env) });
    }
    if (method === "POST" && path === "/badges/unlock-benefits") {
      const body = await readJson(request);
      return json(await spendNeoBadges(request, env, body?.sessionId));
    }
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    if(nativeTossContext(request)&&error?.status)return json({ok:false,reason:error.code||"RESULT_NOT_AVAILABLE"},{status:error.status});
    console.error("[neo-operation-room]", clean(error?.stack || error?.message || error, 1200));
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    // 풀 초기화 버스트/인증 조회 중 일시 DB 장애는 재시도 신호와 함께 503으로 — 하드 500 방지(다른 AI 라우트와 동일 정본).
    if (isTransientMongoError(error) || isAuthDbInfraError(error)) {
      return json({
        ok: false,
        retryable: true,
        reason: "DB_DEGRADED",
        message: "일시적인 연결 문제가 있어요. 잠시 후 다시 시도해 주세요.",
      }, { status: 503 });
    }
    return serverError();
  }
}

export const __neoOperationRoomTestUtils = {
  FEATURE_KEY,
  SERVICE_KEY,
  hasForbiddenResultText,
  normalizeInput,
  summarizeSaju,
  summarizeZiwei,
  summarizeVedic,
  summarizeAstrology,
  refundCardPaymentOnFailure,
  CARD_REFUNDED_MESSAGE,
  neoBody, neoSectionReady, calculateMethodSummary, neoTraitMeta,
  NEO_SECTION_ROUND_ATTEMPTS, NEO_SECTION_MAX_ATTEMPTS,
};

// Internal cron continuation: only a stored owner/id is accepted, never client input.
// The normal handler rereads that owner's record and rechecks existing payment proof.
export async function resumeConsultationOnServer(env, doc) {
  if (!doc?.userId || !doc.id) throw new Error("RECOVERY_doc.id_REQUIRED");
  // Cron deliberately selects only a small identity/locale projection. Reread
  // the owned checkpoint before deciding which payment authority may resume it.
  await connectDb(env);
  const stored=await NeoOperationRoomConsultation.findOne({id:String(doc.id),userId:String(doc.userId)}).lean();
  if(!stored)throw new Error("RECOVERY_RESULT_NOT_FOUND");
  const request = new Request("https://internal.invalid/api/neo-operation-room/resume", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ sessionId: String(doc.id) }) });
  if(stored.llmMeta?.tossNative){
    const {bindNativeNeoRecovery}=await import("../toss/native-neo.js");
    if(!await bindNativeNeoRecovery(request,env,stored))throw new Error("NATIVE_ORDER_NOT_FOUND");
  }
  return handleStart(request, env, undefined, nativeTossContext(request)?.auth||{ userId: String(doc.userId) });
}

// 2026-11-19 S16 정체 확정(복구 크론 전용). 진전 없는 기록을 소유자 범위로 다시 읽어 updatedAt CAS 로 확정한다.
//  - 상태가 이미 바뀌었으면 progressed, 살아 있는 잠금이 있으면 leased(크론이 이어쓰기를 계속한다).
//  - delivery_pending + 완결 판정 통과 + 결제 미회수 → 구제 전달(completed, 핸들러와 같은 사용 기록).
//  - 그 밖은 generation_failed + 핸들러 catch 와 같은 전액 환불(refundNeoGenerationFailure). 두 번째 호출은 CAS·상태에서 막힌다.
// 응답·로그에 본문·결제 ID·출생 정보를 싣지 않는다.
const NEO_STUCK_STATUSES = ["generating", "partial", "delivery_pending"];
function storedNeoAccessSource(accessType) {
  if (accessType === "paid") return "payment";
  if (accessType === "admin") return "server";
  return "billing-gate";
}
async function storedNeoRefundAccess(env, auth, fresh) {
  const accessType = clean(fresh.accessType);
  const idempotencyKey = clean(fresh.idempotencyKey);
  if (accessType === "paid") {
    const payment = await hasPaidPayment(auth, clean(fresh.paymentId), idempotencyKey).catch(() => null);
    return { accessType, source: "payment", paymentId: clean(fresh.paymentId), paymentDocId: payment?._id ? clean(payment._id, 64) : "" };
  }
  if (accessType === "subscription") {
    const evidence = await hasMonthlyConsume(env, auth, billingContextFromBody(fresh.llmMeta?.resumeBody || {}), idempotencyKey).catch(() => null);
    return { accessType, source: "billing-gate", paymentId: clean(fresh.paymentId), claimEvidenceId: clean(evidence?.ledgerId, 160) };
  }
  return { accessType, source: storedNeoAccessSource(accessType), paymentId: clean(fresh.paymentId) };
}
export async function settleStuckDelivery(env, { doc, now = Date.now(), model = NeoOperationRoomConsultation } = {}) {
  const sessionId = clean(doc?.id, 120);
  if (!sessionId || !doc?.userId) return { outcome: "unsupported" };
  await connectDb(env);
  const owner = { id: sessionId, userId: String(doc.userId) };
  const fresh = await model.findOne(owner).lean();
  if (!fresh || !NEO_STUCK_STATUSES.includes(fresh.status)) return { outcome: "progressed" };
  if (new Date(fresh.llmMeta?.lockedAt || 0).getTime() > now - STUCK_LIVE_LEASE_MS) return { outcome: "leased" };
  const stalls = Number(fresh.deliveryWatch?.stalls || 0);
  const at = new Date(now);
  const native = fresh.llmMeta?.tossNative === true;
  const auth = { userId: String(fresh.userId), ...(native ? { tossNative: true } : {}) };
  const idempotencyKey = clean(fresh.idempotencyKey);
  const cas = { ...owner, status: fresh.status, updatedAt: fresh.updatedAt };
  const unlock = { "llmMeta.lockedAt": null, "llmMeta.lockToken": "" };
  // 판정 조회가 일시 장애로 throw 하면 확정하지 않는다(크론이 다음 회차에 다시 본다).
  const revoked = !native && await isStoredPaidResultRevoked(fresh.userId, FEATURE_KEY, fresh);
  if (fresh.status === "delivery_pending" && !revoked && isNeoOperationRoomComplete(fresh)) {
    const access = { accessType: clean(fresh.accessType), paymentId: clean(fresh.paymentId), source: storedNeoAccessSource(clean(fresh.accessType)) };
    const result = await model.updateOne(cas, { $set: { status: "completed", generationError: null, ...unlock, "llmMeta.completedAt": at.toISOString() } });
    if (!result?.modifiedCount) return { outcome: "progressed" };
    // 사용 표시·실행 완료는 핸들러 완료 경로와 같다(멱등). 실패해도 전달은 되돌리지 않는다.
    await applyUsageOnce({ userId: auth.userId, sessionId, accessType: access.accessType, pricing: getPricing(), source: access.source })
      .catch(error => console.warn("[neo-operation-room] stuck usage", clean(error?.code || error?.message, 120)));
    await recordSuccessfulUsage(auth, idempotencyKey, access, sessionId, getPricing()).catch(error => console.warn("[neo-operation-room] stuck usage record", clean(error?.message, 120)));
    await completeRefundableExecution(env, auth, idempotencyKey, sessionId);
    logStuckSettled({ service: "neo-operation-room", sessionId, outcome: "rescued", stalls });
    return { outcome: "rescued" };
  }
  const error = Object.assign(new Error("recovery made no progress"), { code: "DELIVERY_STUCK" });
  const generationError = { code: "DELIVERY_STUCK", message: "recovery made no progress", at: at.toISOString() };
  // 2026-11-19 R2b: 웹 결제 건은 창(생성 + 7일) 안이면 환불하지 않고 다시 시도 가능으로 둔다. 회수된 결제·네이티브는 기존 확정.
  const retryable = !native && !revoked ? retryableFailureMeta(fresh, now, "DELIVERY_STUCK") : null;
  if (retryable) {
    const marked = await model.updateOne(cas, { $set: { status: "generation_failed", ...unlock, generationError, "llmMeta.retryable": retryable } });
    if (!marked?.modifiedCount) return { outcome: "progressed" };
    logStuckSettled({ service: "neo-operation-room", sessionId, outcome: "retryable", stalls });
    return { outcome: "retryable", refundAt: retryable.refundAt.toISOString() };
  }
  // 다시 시도 표지가 있던 건(창 만료)은 여기서 바로 환불하므로 창 만료 정산(settleDueNeoRetryRefunds)이 다시 고르지 않게 표시한다.
  const closeRetry = fresh.llmMeta?.retryable ? { "llmMeta.refundEligibleAt": at.toISOString(), "llmMeta.retryable.refundSettledAt": at.toISOString(),
    "llmMeta.retryable.refundReason": "RETRY_WINDOW_EXPIRED" } : {};
  const result = await model.updateOne(cas, { $set: { status: "generation_failed", ...unlock, generationError, ...closeRetry } });
  if (!result?.modifiedCount) return { outcome: "progressed" };
  let refundStatus = "requested";
  try {
    const access = await storedNeoRefundAccess(env, auth, fresh);
    const { refund, pass } = await refundNeoGenerationFailure(env, auth, { access, idempotencyKey, sessionId, error, native });
    if (refund?.refunded || pass?.refunded) refundStatus = "refunded";
    else if (refund?.refundFailed) refundStatus = "failed";
    else if (access.accessType === "admin") refundStatus = "not_required";
  } catch (refundError) {
    refundStatus = "failed";
    console.error("[neo-operation-room] stuck refund failed", { message: clean(refundError?.message || refundError, 300) });
  }
  logStuckSettled({ service: "neo-operation-room", sessionId, outcome: "generation_failed", refundStatus, stalls });
  return { outcome: "generation_failed", refundStatus };
}

// The native app uses the same normalization and price as the original start route.
export function nativeNeoContract(body){
  const normalized=normalizeInput(body||{});
  const requestId=clean(body?.idempotencyKey||body?.attemptId||body?.requestId,180);
  if(!normalized.ok||requestId.length<12)throw Object.assign(new Error('상담 입력을 다시 확인해 주세요.'),{status:400});
  return {requestId,resultId:requestId,featureKey:FEATURE_KEY,inputHash:normalized.inputHash,pricing:getPricing().pricing};
}
export async function nativeNeoStoredState(env, userId, resultId, lookup = 'either') {
  const owner = {userId:String(userId)};
  const filter = lookup === 'request' ? {...owner,idempotencyKey:resultId} : lookup === 'id' ? {...owner,id:resultId} : {...owner,$or:[{id:resultId},{idempotencyKey:resultId}]};
  await connectDb(env);
  return NeoOperationRoomConsultation.findOne(filter).lean();
}

// Trusted server entry: input and owner come from the immutable preparation, never queue claims.
export async function startPreparedConsultationOnServer(env, intent) {
  if (intent?.service !== 'neo-operation-room' || !intent.userId) throw new Error('PREPARED_DELIVERY_OWNER_REQUIRED');
  const request = preparedGgulRequest(env, intent, '/api/neo-operation-room/start');
  return handleStart(request, env, undefined, { userId: intent.userId, requireExisting: true });
}
