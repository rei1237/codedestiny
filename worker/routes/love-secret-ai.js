import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { existingGgulPassAccess, deferStoredGgulDelivery, ggulNativeLeaseMs, ggulNativeBudgetMs, ggulNativeTimeoutMs } from '../lib/ggul-native-delivery.js';
import { pinRepresentativeFacts, readRepresentativeFacts } from '../lib/representative-consumer-facts.js';
import { createHash } from "node:crypto";
import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { isStoredPaidResultRevoked } from "../lib/paid-result-revocation.js";
import { getRoutePath, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { getAccessTokenSecret, getJwtAudience, getJwtIssuer, getOptionalUserFromRequest as webOptionalUser, isAuthDbInfraError } from "../lib/auth.js";
import { nativeTossContext, bindNativeTossRequest } from '../toss/native-context.js';
const getOptionalUserFromRequest=(request,...args)=>nativeTossContext(request)?.auth||webOptionalUser(request,...args);
import { signJwt, verifyJwt } from "../lib/jwt.js";
import { EDGE_RESPONSE_DEADLINE_MS, clampSyncLlmTimeoutMs } from "../lib/sync-llm-timeout.js";
import { connectDb, isTransientMongoError, mongoose, withMongoRetry } from "../lib/db.js";
import { LoveSecretAiConsultation, MonthlyCreditLedger, PaidExecutionRecord, Payment, PointHistory, User } from "../lib/models.js";
import { autoRefundSinglePaymentDeliveryFailure } from "../lib/payment-refund.js";
import { findMoonstoneSpendEvidence } from "../lib/moonstone-spend-proof.js";
import { restoreMonthlyCreditLot } from "../lib/monthly-credit-store.js";
import { getBillingFeaturePricing } from "../lib/billing-feature-registry.js";
import { calculateMembershipCreditCost } from "../lib/billing-policy.js";
import { normalizeConsultAccessType, resolveCanonicalEntitlement, resolveFeatureAccessPolicy } from "../lib/entitlement-policy.js";
import { consumePassForFeature, passDenialCode, refundPassUseEvidence } from "../lib/pass-consumption.js";
import { lateAccessDenialSettlement, lateUsageSettlementFailure, usageSettlementSetFields } from "../lib/late-usage-settlement.js";
import { callGeminiText } from "../lib/gemini.js";
import { getAmbientAiLocale, runWithAiLocale, storedAiLocale } from "../lib/ai-locale-context.js";
import { toAiLocale } from "../../lib/i18n/ai-locale.js";
import { deliverExpertFollowUp, recoverSavedExpertFollowUps, expertFollowUpNarrativeAdapter } from '../lib/expert-follow-up-delivery.js';
import { isStagingLlmMockEnabled } from "../lib/staging-llm-mock.js";
import { callGeminiJsonWithRetry } from "../lib/structured-consultation.js";
import { createLlmCacheStore } from "../lib/llm-cache-store.js";
import { cmsPromptText } from "../lib/cms-prompts.js";
import { appendExpertPersona, applyMasterPersona, hanbiLoveRegisterDrift, resolveExpertPersona, yeoniLoveRegisterDrift } from "../lib/expert-character-personas.js";
import { appendAnswerVoice, pinAnswerVoice } from "../lib/consultation-answer-contract.js";
import { pinTraitFirst, selectTraitFirst, traitFirstShadowCheck } from "../lib/trait-profile/index.js";
import { calculateLoveSecretAiSaju, normalizeLoveSecretAiInput } from "../lib/love-secret-ai-calculation.js";
import { sajuAuthorityOn } from "../lib/saju-authority-consumer.js";
import {
  LOVE_SECRET_AI_GROUPS,
  LOVE_SECRET_AI_GROUP_MIN_CHARS,
  loveSecretGroupCharRange,
  LOVE_SECRET_AI_MIN_TOTAL_BODY_CHARS,
  LOVE_SECRET_AI_SYSTEM_PROMPT,
  LOVE_SPEAKER_BY_GROUP,
  LOVE_SECRET_AI_GROUP_PLAN_VERSION,
  assembleLoveSecretConsultation,
  buildFollowUpConsultationPrompt,
  buildLoveSecretGroundingTerms,
  buildLoveSecretGroupPrompt,
  buildLoveSecretGroupResponseSchema,
  buildLoveSecretGroupSystemPrompt,
  buildLoveSecretRejectionRepairLines,
  countLoveSecretConsultationBodyChars,
  dedupeLoveSecretSections,
  isLoveSecretComplete,
  loveSecretGroupsForPlan,
  mapLoveSecretIssuesToGroups,
  normalizeFollowUpResponse,
  parseLoveSecretGroupResponse,
  validateLoveSecretConsultation,
} from "../lib/love-secret-ai-prompt.js";
import { LOVE_SECRET_COMPAT_PLAN_VERSION, LOVE_SECRET_COUNSEL_PLAN_VERSION, LOVE_SECRET_COUNSEL_SYSTEM_PROMPT, LOVE_SECRET_DUAL_PLAN_VERSION, finishLoveCounselGroup, loveCounselHelps, loveCounselPracticeRows, loveSecretCompatOn, loveSecretDualOn } from "../lib/love-secret-counsel.js";
import { loveAdviceKey } from "../lib/love-secret-advice.js";
import { signatureCounselOn } from "../lib/signature-counsel.js";
import { buildLoveSecretGroundingFacts } from "../lib/love-secret-ai-facts.js";
import { claimRequestBillingEvidence, evidenceClaimErrorBody, releaseRequestBillingEvidence } from "../lib/billing-evidence-claim.js";
import { STUCK_LIVE_LEASE_MS, logStuckSettled, retryableFailureMeta, publicRetryState, reopenRetryableConsultation, markRetryableRefundDue, expireRetryableConsultations } from "../lib/paid-delivery-stuck.js";

const SERVICE_KEY = "love-secret-ai";
const FEATURE_KEY = "love-secret-ai-consultation";

// ── 섹션 병렬 생성 예산 ────────────────────────────────────────────────────
// 목표 분량 30,000~36,000자를 단일 호출로 뽑으면 gemini-2.5-flash(~200tok/s) 기준
// 200초 이상이 필요해 엣지 100초 컷을 구조적으로 넘는다. 그래서 그룹(V2 7개)을 한 요청 안에서
// 동시에 생성해 벽시계를 "합계 → 최댓값"으로 바꾼다(worker/routes/new-year-ai.js 선례).
// tokensRequiredForChars(6,500) = (6500 + 1500) × 1.5 = 12,000 → 여유를 둬 12,500.
const LOVE_SECRET_AI_GROUP_MAX_OUTPUT_TOKENS = 12500;
// V2 그룹(6,000~7,500자, 2026-11-08 분량 넉넉): tokensRequiredForChars(7,500) = 13,500 + 여유 1,500. 7,500자 ≈ 34초(≈220자/초)로 54초 안이다.
const LOVE_SECRET_AI_V2_GROUP_MAX_OUTPUT_TOKENS = 15000;
const LOVE_SECRET_AI_GROUP_TIMEOUT_MS = 54000;
const LOVE_SECRET_AI_REPAIR_TIMEOUT_MS = 24000;
const LOVE_SECRET_AI_REPAIR_MIN_REMAINING_MS = 22000;
// handleStart 진입 시각 기준 총예산. 인증·DB 변동분을 LLM 예산이 흡수한다.
const LOVE_SECRET_AI_LLM_DEADLINE_MS = 86000;
const LOVE_SECRET_AI_MIN_USABLE_GROUPS = LOVE_SECRET_AI_GROUPS.length;
// 그룹 시도(S16, 2026-11-19): 한 바퀴 4회. 1회차는 원래 기준, 2·3회차는 걸린 문장을 덜어 내고 그룹 하한의 0.6 이상이면 받고,
// 4회차(바퀴의 마지막)는 0.3 하한·끊긴 응답 수용·Workers AI 폴백을 허용한다. 바퀴를 다 써도 비면 그룹은 다시 대기로 돌아가
// 다음 바퀴를 쓴다. 3바퀴(12회)를 다 쓰면 LLM_GENERATION_FAILED → generation_failed + 기존 환불. 축소 전달은 없다.
const LOVE_SECRET_AI_GROUP_ATTEMPTS = 4;
const LOVE_SECRET_AI_GROUP_HARD_CAP = LOVE_SECRET_AI_GROUP_ATTEMPTS * 3;
// 품질 이슈 수리는 그룹당 1회(2회차)까지. 그 뒤 남은 근거·체크포인트·되풀이 이슈는 전달을 막지 않는다(금지·위험 표현은 예외).
const LOVE_SECRET_AI_QUALITY_REPAIR_ATTEMPTS = 2;
// 생성이 요청 안에서 끝나므로 엣지 컷보다 오래된 "generating"은 진행이 아니라 잘린 시체다.
const LOVE_SECRET_AI_GENERATING_FRESH_MS = EDGE_RESPONSE_DEADLINE_MS + 20000;
const ACCESS_TOKEN_TYPE = "love-secret-ai-access";
const ACCESS_TOKEN_TTL = "45m";
const ORDER_NAME = "연애 비책";
const GEMINI_ENV_KEYS = Object.freeze([
  "GEMINIF_API_KEY",
  "GEMINI_API_KEY",
  "GOOGLE_GEMINI_API_KEY",
]);
const RELATIONSHIP_STATUS_LABELS = Object.freeze({
  single: "솔로",
  crush: "짝사랑",
  some: "썸",
  dating: "연애 중",
  breakup: "이별 직후",
  reunion: "재회 고민",
  marriage: "결혼 고민",
  complicated: "관계 정리 고민",
  custom: "상대방 마음이 궁금한 상태",
  "짝사랑": "짝사랑",
  "썸": "썸",
  "연애 중": "연애 중",
  "장기 연애": "장기 연애",
  "이별 직후": "이별 직후",
  "재회 고민": "재회 고민",
  "연락이 끊긴 상태": "연락이 끊긴 상태",
  "결혼 고민": "결혼 고민",
  "부부 관계": "부부 관계",
  "관계 정리 고민": "관계 정리 고민",
  "상대방 마음이 궁금한 상태": "상대방 마음이 궁금한 상태",
});
const FOCUS_AREA_LABELS = Object.freeze({
  overall: "전체 연애 흐름",
  relationshipFlow: "현재 관계가 어디로 흘러갈지",
  distance: "상대의 마음과 거리감",
  crush: "상대방 마음",
  reunion: "재회 가능성",
  confession: "고백 타이밍",
  timing: "연락/고백/대화 타이밍",
  marriage: "결혼 가능성",
  longTerm: "결혼/장기 관계 가능성",
  conflict: "갈등 원인",
  compatibility: "상대방과의 궁합",
  intimacy: "속궁합과 친밀감 리듬",
  pattern: "내가 바꿔야 할 연애 패턴",
  custom: "직접 입력",
  "전체 연애 흐름": "전체 연애 흐름",
  "현재 관계가 어디로 흘러갈지": "현재 관계가 어디로 흘러갈지",
  "상대방 마음": "상대방 마음",
  "상대의 마음과 거리감": "상대의 마음과 거리감",
  "연락 타이밍": "연락 타이밍",
  "고백 타이밍": "고백 타이밍",
  "연락/고백/대화 타이밍": "연락/고백/대화 타이밍",
  "재회 가능성": "재회 가능성",
  "관계 회복 전략": "관계 회복 전략",
  "장기 연애 유지법": "장기 연애 유지법",
  "결혼 가능성": "결혼 가능성",
  "결혼/장기 관계 가능성": "결혼/장기 관계 가능성",
  "갈등 원인": "갈등 원인",
  "나의 연애 패턴": "나의 연애 패턴",
  "내가 바꿔야 할 연애 패턴": "내가 바꿔야 할 연애 패턴",
  "상대방과의 궁합": "상대방과의 궁합",
  "속궁합과 친밀감 리듬": "속궁합과 친밀감 리듬",
  "지금 밀어야 할지 기다려야 할지": "지금 밀어야 할지 기다려야 할지",
  "이 관계를 계속해도 되는지": "이 관계를 계속해도 되는지",
  "직접 입력": "직접 입력",
});

const LOGIN_REQUIRED_MESSAGE = "상담을 시작하려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.";
const PAYMENT_VERIFY_FAILED_MESSAGE = "이용권 또는 결제가 필요한 상담입니다. 결제 정보를 확인해 주세요.";
const INVALID_INPUT_MESSAGE = "연애 비책 상담에 필요한 정보가 부족해요. 생년월일, 성별, 연애 상황을 다시 확인해 주세요.";
const QUESTION_REQUIRED_MESSAGE = "지금 가장 궁금한 연애 질문을 한 줄이라도 적어주세요.";
const CALCULATION_FAILED_MESSAGE = "연애 흐름 계산 중 문제가 발생했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.";
const SERVER_ERROR_MESSAGE = "연애 비책 상담을 준비하는 중 문제가 발생했어요. 결제나 이용권은 차감되지 않았습니다.";
const LLM_ERROR_MESSAGE = "전문가 상담문을 생성하는 중 문제가 발생했어요. 차감된 내역이 있다면 자동으로 복구됩니다.";
const LLM_RETRY_MESSAGE = "전문가 상담문을 생성하는 중 문제가 발생했어요. 추가 결제나 차감 없이 다시 시도할 수 있어요.";

function clean(value, maxLength = 0) {
  const text = String(value ?? "").trim();
  return maxLength > 0 ? text.slice(0, maxLength) : text;
}

function readProcessEnv(key) {
  if (typeof process === "undefined") return "";
  return clean(process.env?.[key], 2000);
}

function getProviderDiagnostics(env = {}) {
  const hasGeminiKey = GEMINI_ENV_KEYS.some((key) => clean(env?.[key], 2000) || readProcessEnv(key));
  const hasEnvAI = typeof env?.AI?.run === "function";
  return {
    hasEnvAI,
    willUseRealLLM: hasGeminiKey || hasEnvAI,
    providerReason: hasGeminiKey ? "gemini_api_key_available" : hasEnvAI ? "workers_ai_binding_available" : "no_real_llm_provider_detected",
  };
}

function isDevelopmentEnv(env = {}) {
  const mode = clean(env?.NODE_ENV || env?.ENVIRONMENT || readProcessEnv("NODE_ENV"), 40).toLowerCase();
  return mode && mode !== "production";
}

function maskBirthDate(value) {
  const text = clean(value, 10);
  const match = text.match(/^(\d{4})-/);
  return match ? `${match[1]}-**-**` : "";
}

function safeLogPayload({ route = "", requestId = "", body = {}, normalized = null, validation = "", access = "", env = {}, error = null, providerReason = "" } = {}) {
  const input = normalized?.input || {};
  const myInfo = input.myInfo || objectOf(body.myInfo);
  const diagnostics = getProviderDiagnostics(env);
  return {
    route: clean(route, 140),
    requestId: clean(requestId || body.requestId || body.idempotencyKey, 180),
    serviceType: clean(input.serviceType || body.serviceType || body.featureKey || FEATURE_KEY, 80),
    focusArea: clean(input.focusArea || body.focusArea || body.topic || "overall", 80),
    relationshipStatus: clean(input.relationshipStatus || body.relationshipStatus || body.relationshipType, 80),
    validation,
    access,
    birthDate: maskBirthDate(input.birthDate || myInfo.birthDate || body.birthDate),
    questionLength: clean(input.question || input.userQuestion || body.question || body.userQuestion || body.message, 1200).length,
    ...diagnostics,
    providerReason: clean(providerReason || diagnostics.providerReason, 160),
    ...(error ? {
      errorMessage: clean(error?.message || error, 500),
      ...(isDevelopmentEnv(env) ? { stack: clean(error?.stack, 2000) } : {}),
    } : {}),
  };
}

function logLoveSecretAi(marker, details = {}, level = "info") {
  const writer = level === "error" ? console.error : level === "warn" ? console.warn : console.info;
  writer(`[LoveSecret AI ${marker}]`, details);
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
  return clean(
    body?.idempotencyKey
      || request.headers.get("idempotency-key")
      || request.headers.get("x-idempotency-key"),
    180,
  );
}

function randomToken(length = 10) {
  const bytes = new Uint8Array(Math.max(8, Math.ceil(length * 0.75)));
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((byte) => byte.toString(36).padStart(2, "0")).join("").slice(0, length);
}

function invalidInput(message = INVALID_INPUT_MESSAGE, status = 422) {
  return json({ ok: false, reason: "INVALID_INPUT", message: clean(message) || INVALID_INPUT_MESSAGE }, { status });
}

function loginRequired() {
  return json({ ok: false, reason: "LOGIN_REQUIRED", message: LOGIN_REQUIRED_MESSAGE }, { status: 401 });
}

function serverError(message = SERVER_ERROR_MESSAGE, status = 500) {
  return json({ ok: false, reason: "SERVER_ERROR", message }, { status });
}

function paymentVerifyFailed() {
  return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED", message: PAYMENT_VERIFY_FAILED_MESSAGE }, { status: 402 });
}

function calculationFailed() {
  return json({ ok: false, reason: "CALCULATION_FAILED", message: CALCULATION_FAILED_MESSAGE }, { status: 422 });
}

function toBoolean(value) {
  return value === true || value === "true" || value === "1" || value === 1;
}

function normalizeGenderForCalculation(value) {
  const text = clean(value, 20).toLowerCase();
  if (text === "unknown" || text === "비공개") return "unknown";
  return clean(value, 20);
}

function hasFlatPartnerSignal(body = {}) {
  return Boolean(
    clean(body.partnerName)
      || clean(body.partnerGender)
      || clean(body.partnerBirthDate)
      || clean(body.partnerBirthTime)
      || body.partnerBirthTimeUnknown === true
      || clean(body.partnerCalendarType),
  );
}

function normalizeRelationshipStatus(value) {
  const key = clean(value || "single", 80);
  return RELATIONSHIP_STATUS_LABELS[key] || RELATIONSHIP_STATUS_LABELS[key.toLowerCase()] || key;
}

function normalizeFocusArea(value) {
  const key = clean(value || "overall", 80);
  return FOCUS_AREA_LABELS[key] || FOCUS_AREA_LABELS[key.toLowerCase()] || key;
}

function normalizeCanonicalBody(body = {}) {
  const source = objectOf(body);
  const legacyMyInfo = objectOf(source.myInfo || source.self || source.user);
  const myInfo = Object.keys(legacyMyInfo).length
    ? legacyMyInfo
    : {
      name: source.userName || source.name || source.nickname,
      gender: source.gender,
      birthDate: source.birthDate,
      birthTime: source.birthTime,
      birthTimeUnknown: source.birthTimeUnknown,
      calendarType: source.calendarType,
    };
  const legacyPartnerInfo = objectOf(source.partnerInfo || source.partner);
  const includePartner = Object.keys(legacyPartnerInfo).length || hasFlatPartnerSignal(source);
  const partnerInfo = Object.keys(legacyPartnerInfo).length
    ? legacyPartnerInfo
    : {
      name: source.partnerName,
      gender: source.partnerGender,
      birthDate: source.partnerBirthDate,
      birthTime: source.partnerBirthTime,
      birthTimeUnknown: source.partnerBirthTimeUnknown,
      calendarType: source.partnerCalendarType,
    };
  const relationshipStatus = normalizeRelationshipStatus(source.relationshipStatus || source.relationshipType);
  const focusArea = clean(source.focusArea || source.topic || source.consultationTopic || "overall", 80);
  const topic = normalizeFocusArea(focusArea);
  const question = clean(source.question || source.userQuestion || source.message, 1200);
  const birthTimeUnknown = toBoolean(myInfo.birthTimeUnknown);

  if (!birthTimeUnknown && !clean(myInfo.birthTime)) {
    return { ok: false, message: "출생시간을 입력하거나 출생시간 모름을 선택해 주세요." };
  }
  if (clean(focusArea).toLowerCase() === "custom" && question.length < 2) {
    return { ok: false, message: QUESTION_REQUIRED_MESSAGE };
  }

  return {
    ok: true,
    serviceType: clean(source.serviceType || source.featureKey || FEATURE_KEY, 80) || FEATURE_KEY,
    consultationType: clean(source.consultationType || "loveSecret", 40) || "loveSecret",
    focusArea: clean(source.focusArea || "overall", 80) || "overall",
    question,
    legacyBody: {
      myInfo: {
        ...myInfo,
        gender: normalizeGenderForCalculation(myInfo.gender),
        birthTimeUnknown,
      },
      partnerInfo: includePartner
        ? {
          ...partnerInfo,
          gender: normalizeGenderForCalculation(partnerInfo.gender),
          birthTimeUnknown: toBoolean(partnerInfo.birthTimeUnknown),
        }
        : undefined,
      relationshipStatus,
      topic,
      userQuestion: question,
    },
  };
}

function normalizeRequestBody(body = {}) {
  const canonical = normalizeCanonicalBody(body);
  if (!canonical.ok) return canonical;
  const normalized = normalizeLoveSecretAiInput(canonical.legacyBody);
  if (!normalized.ok) return normalized;
  const input = {
    ...normalized.input,
    serviceType: canonical.serviceType,
    consultationType: canonical.consultationType,
    focusArea: canonical.focusArea,
    question: canonical.question,
  };
  return {
    ...normalized,
    input,
    inputHash: sha256(stableJson(input)),
  };
}

function getPricing() {
  const resolved = getBillingFeaturePricing({ featureKey: FEATURE_KEY });
  const pricing = resolved?.pricing || null;
  const coinPrice = Number(pricing?.coinPrice || pricing?.cost || 0);
  const amountKRW = Number(pricing?.amountKRW || pricing?.paymentAmount || coinPrice * 100);
  if (!resolved?.ok || !pricing || !Number.isInteger(coinPrice) || coinPrice <= 0 || !Number.isInteger(amountKRW) || amountKRW <= 0) {
    const error = new Error("love-secret-ai price not found");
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

function isAdmin(auth = {}) {
  return clean(auth.role).toLowerCase() === "admin";
}

async function loadBillingUser(userId) {
  if (!mongoose.Types.ObjectId.isValid(String(userId || ""))) return null;
  return User.findById(userId)
    .select("email name phoneNumber points role profileSubscription subscription membership pass entitlement paidFeatures unlockedFeatures")
    .lean();
}

function monthlyCreditBalance(user = {}) {
  return Math.max(0, Math.floor(Number(
    user?.profileSubscription?.membershipCreditBalance
      || user?.profileSubscription?.monthlyStoneBalance
      || 0,
  )));
}

async function findPaidPayment({ userId, idempotencyKey = "", paymentId = "" }) {
  const clauses = [];
  if (idempotencyKey) clauses.push({ idempotencyKey });
  if (paymentId) clauses.push({ merchantUid: paymentId }, { impUid: paymentId }, { requestId: paymentId });
  if (!clauses.length) return null;
  return Payment.findOne({
    userId,
    featureKey: FEATURE_KEY,
    paymentType: "digital_content",
    accessType: "single_purchase",
    status: { $in: ["paid", "success", "fulfilled"] },
    $or: clauses,
  }).sort({ updatedAt: -1, paidAt: -1, createdAt: -1 }).lean();
}

async function resolveServerAccess({ auth, user, pricing, idempotencyKey, inputHash, paymentId = "" }) {
  if (isAdmin(auth) || clean(user?.role).toLowerCase() === "admin") {
    return { ok: true, accessType: "admin", paymentId: "" };
  }

  const paidPayment = await findPaidPayment({ userId: auth.userId, idempotencyKey, paymentId });
  if (paidPayment) {
    const storedHash = clean(paidPayment?.pricingSnapshot?.inputHash);
    if (storedHash && storedHash !== inputHash) {
      return { ok: false, reason: "INVALID_INPUT", message: "같은 요청 키로 다른 상담 정보를 사용할 수 없습니다." };
    }
    return { ok: true, accessType: "paid", paymentId: clean(paidPayment.merchantUid || paidPayment.impUid || paymentId, 160), claimEvidenceIds: [String(paidPayment._id || ""), clean(paidPayment.requestId || paidPayment.idempotencyKey, 180)] };
  }

  if (auth.requireExisting) return existingGgulPassAccess({ userId: auth.userId, user: user, featureKey: FEATURE_KEY, requestId: idempotencyKey });

  const featureAccess = resolveFeatureAccessPolicy({ user: user || {}, pricing, coinCost: pricing.coinPrice });
  if (featureAccess.allowed) {
    return { ok: true, accessType: normalizeConsultAccessType(featureAccess.accessType), paymentId: "" };
  }

  return { ok: false, reason: "PAYMENT_REQUIRED" };
}

function buildBillingGatePayload(pricing, idempotencyKey, user = {}) {
  const monthlyBalance = monthlyCreditBalance(user);
  return {
    billingMode: "coin-gate",
    featureKey: FEATURE_KEY,
    serviceKey: SERVICE_KEY,
    reason: ORDER_NAME,
    cost: pricing.coinPrice,
    coinPrice: pricing.coinPrice,
    amountKRW: pricing.amountKRW,
    membershipCreditCost: pricing.membershipCreditCost,
    requestId: idempotencyKey,
    idempotencyKey,
    runtimeGate: {
      title: ORDER_NAME,
      reason: ORDER_NAME,
      categoryKey: "premium-consultation",
      subFeatureKey: FEATURE_KEY,
      featureKey: FEATURE_KEY,
      serviceKey: SERVICE_KEY,
      productId: SERVICE_KEY,
      productType: SERVICE_KEY,
      cost: pricing.coinPrice,
      coinPrice: pricing.coinPrice,
      amountKRW: pricing.amountKRW,
      amountKrw: pricing.amountKRW,
      membershipCreditCost: pricing.membershipCreditCost,
      monthlyBalance,
      monthlyCredits: monthlyBalance,
      membershipCreditBalance: monthlyBalance,
      allowedPaymentModes: ["monthly", "direct"],
      requestId: idempotencyKey,
      idempotencyKey,
    },
  };
}

function objectOf(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function isObjectIdLike(value) {
  return /^[a-f0-9]{24}$/i.test(String(value || ""));
}

function collectBillingEvidenceIds(body = {}) {
  const ids = new Set();
  const add = (value) => {
    const id = clean(value, 180);
    if (id) ids.add(id);
  };
  const visit = (source, depth = 0) => {
    if (!source || typeof source !== "object" || Array.isArray(source) || depth > 3) return;
    [
      "_id",
      "id",
      "paymentId",
      "merchantUid",
      "merchant_uid",
      "impUid",
      "imp_uid",
      "transactionId",
      "purchaseId",
      "ledgerId",
      "attemptId",
      "requestId",
      "idempotencyKey",
      "orderId",
      "executionId",
      "evidenceId",
      "pointHistoryId",
      "monthlyCreditLedgerId",
      "receiptId",
    ].forEach((key) => add(source[key]));
    [
      "data",
      "billingGate",
      "billing",
      "billingResult",
      "paymentContext",
      "_paymentContext",
      "consume",
      "accessGrant",
      "payment",
      "pricing",
      "runtimeGate",
      "metadata",
    ].forEach((key) => visit(source[key], depth + 1));
  };
  visit(body);
  return [...ids];
}

function paymentIdFromBillingBody(body = {}) {
  const ids = collectBillingEvidenceIds(body);
  return clean(
    body.paymentId
      || objectOf(body.payment).paymentId
      || objectOf(body.payment).impUid
      || objectOf(body.payment).merchantUid
      || ids[0],
    160,
  );
}

function buildPaidExecutionEvidenceQuery(ids) {
  const or = [];
  ids.forEach((id) => {
    or.push(
      { requestId: id },
      { idempotencyKey: id },
      { executionId: id },
      { paymentId: id },
      { orderId: id },
      { "result.deferredUsage.requestId": id },
      { "result.deferredUsage.paymentId": id },
      { "result.deferredUsage.evidence.paymentId": id },
      { "result.deferredUsage.evidence.pointHistoryId": id },
      { "result.deferredUsage.evidence.ledgerId": id },
    );
    if (isObjectIdLike(id)) or.push({ _id: id });
  });
  return or;
}

function buildPointHistoryEvidenceQuery(ids) {
  const or = [];
  ids.forEach((id) => {
    or.push(
      { "metadata.requestId": id },
      { "metadata.purchaseId": id },
      { "metadata.idempotencyKey": id },
      { "metadata.orderId": id },
      { "metadata.transactionId": id },
      { "metadata.ledgerId": id },
      { "metadata.evidenceId": id },
      { "metadata.paymentId": id },
    );
    if (isObjectIdLike(id)) or.push({ _id: id }, { paymentId: id });
  });
  return or;
}

function buildPaymentEvidenceQuery(ids) {
  const or = [];
  ids.forEach((id) => {
    or.push(
      { impUid: id },
      { merchantUid: id },
      { requestId: id },
      { idempotencyKey: id },
      { "metadata.requestId": id },
      { "metadata.idempotencyKey": id },
      { "metadata.purchaseId": id },
      { "metadata.transactionId": id },
      { "metadata.paymentId": id },
    );
    if (isObjectIdLike(id)) or.push({ _id: id });
  });
  return or;
}

function mapBillingEvidenceAccessType(value) {
  const text = clean(value, 100).toLowerCase();
  if (/membership_credit|monthly|subscription/.test(text)) return "subscription";
  if (/membership_pass|family|pass|license/.test(text)) return "pass";
  return "paid";
}

async function resolveBillingUsageEvidence(env, auth, body = {}) {
  const ids = collectBillingEvidenceIds(body);
  if (!ids.length) return null;
  await connectDb(env);
  const deferredOr = buildPaidExecutionEvidenceQuery(ids);
  const deferredRecord = deferredOr.length
    ? await PaidExecutionRecord.findOne({
      userId: clean(auth.userId),
      featureId: FEATURE_KEY,
      status: { $in: ["paid_pending_generation", "completed", "paid", "success", "fulfilled"] },
      $or: deferredOr,
    }).sort({ updatedAt: -1, createdAt: -1 }).select("_id executionId requestId paymentId accessMethod result status").lean()
    : null;
  if (deferredRecord) {
    const deferredUsage = objectOf(objectOf(deferredRecord.result).deferredUsage);
    const accessType = mapBillingEvidenceAccessType(deferredUsage.accessType || deferredUsage.paymentMethod || deferredRecord.accessMethod);
    return {
      ok: true,
      accessType,
      accessSource: accessType === "subscription" ? "billing_gate_membership_credit" : accessType === "pass" ? "billing_gate_pass" : "billing_gate_paid",
      paymentId: clean(deferredRecord.paymentId || deferredRecord.executionId || deferredRecord._id, 160),
      claimEvidenceIds: [String(deferredRecord._id || ""), clean(deferredRecord.requestId, 180)],
      billingEvidence: {
        executionId: clean(deferredRecord.executionId, 160),
        requestId: clean(deferredRecord.requestId, 180),
        paymentId: clean(deferredRecord.paymentId, 160),
        accessMethod: clean(deferredRecord.accessMethod, 80),
        deferredUsage,
      },
    };
  }

  const pointOr = buildPointHistoryEvidenceQuery(ids);
  const pointHistory = pointOr.length
    ? await PointHistory.findOne({
      userId: auth.userId,
      kind: "deduct",
      featureKey: FEATURE_KEY,
      "metadata.monthlyCreditRefundedForLoveSecretAiFailure": { $ne: true },
      $and: [
        { $or: pointOr },
        {
          $or: [
            { "metadata.accessType": { $in: ["membership_credit", "membership_pass", "family", "family_pass", "coin", "single_purchase"] } },
            { "metadata.transactionType": { $in: ["membership_credit", "membership_pass", "family", "family_pass", "coin", "single_purchase"] } },
            { "metadata.accessMethod": { $in: ["MONTHLY", "MONTHLY_CREDIT", "MOONLIGHT_STONE", "PASS", "MEMBERSHIP_PASS", "FAMILY", "FAMILY_PASS", "COIN", "DIRECT_KRW"] } },
            { "metadata.paymentMethod": { $in: ["MONTHLY", "MONTHLY_CREDIT", "MOONLIGHT_STONE", "PASS", "MEMBERSHIP_PASS", "FAMILY", "FAMILY_PASS", "COIN", "DIRECT_KRW"] } },
          ],
        },
      ],
    }).select("_id metadata").lean()
    : null;
  if (pointHistory) {
    const accessType = mapBillingEvidenceAccessType(
      pointHistory?.metadata?.accessType
        || pointHistory?.metadata?.transactionType
        || pointHistory?.metadata?.accessMethod
        || pointHistory?.metadata?.paymentMethod,
    );
    return {
      ok: true,
      accessType,
      accessSource: accessType === "subscription" ? "billing_gate_membership_credit" : accessType === "pass" ? "billing_gate_pass" : "billing_gate_paid",
      paymentId: String(pointHistory._id || body.paymentId || ""),
      claimEvidenceIds: [String(pointHistory._id || ""), clean(pointHistory?.metadata?.requestId, 180)],
      billingEvidence: {
        pointHistoryId: String(pointHistory._id || ""),
        ledgerId: clean(pointHistory?.metadata?.ledgerId, 160),
        purchaseId: clean(pointHistory?.metadata?.purchaseId || pointHistory?.metadata?.requestId, 160),
        membershipCreditCost: Math.max(0, Math.floor(Number(pointHistory?.metadata?.membershipCreditCost || pointHistory?.metadata?.requiredMonthlyCredits || 0))),
        delta: Math.floor(Number(pointHistory?.delta || 0)),
        accessType: clean(pointHistory?.metadata?.accessType || pointHistory?.metadata?.transactionType || pointHistory?.metadata?.accessMethod, 80),
      },
    };
  }

  /* 월정석 증빙 정본은 worker/lib/moonstone-spend-proof.js 하나다(미정산 예약행 배제·구 원장 호환 포함).
     이 라우트 전용 되돌림 표식 refundedForLoveSecretAiFailure 도 그 정본의 제외 목록에 들어 있다. */
  const monthlyEvidence = await findMoonstoneSpendEvidence(env, {
    userId: auth.userId,
    featureKeys: [FEATURE_KEY],
    tokens: ids,
  });
  if (monthlyEvidence) {
    return {
      ok: true,
      accessType: "subscription",
      accessSource: "billing_gate_membership_credit",
      paymentId: String(monthlyEvidence.ledgerId || body.paymentId || ""),
      claimEvidenceIds: [clean(monthlyEvidence.ledgerId, 160), clean(monthlyEvidence.sourceId, 180)],
      billingEvidence: {
        ledgerId: String(monthlyEvidence.ledgerId || ""),
        pointHistoryId: "",
        purchaseId: clean(monthlyEvidence.sourceId, 160),
        membershipCreditCost: Math.max(0, Math.floor(Number(monthlyEvidence.amount || 0))),
      },
    };
  }
  const paymentOr = buildPaymentEvidenceQuery(ids);
  const payment = paymentOr.length
    ? await Payment.findOne({
      userId: auth.userId,
      paymentType: "digital_content",
      status: { $in: ["paid", "success", "fulfilled"] },
      $and: [
        { $or: paymentOr },
        { $or: [{ featureKey: FEATURE_KEY }, { "pricingSnapshot.featureKey": FEATURE_KEY }, { "metadata.featureKey": FEATURE_KEY }] },
      ],
    }).sort({ paidAt: -1, updatedAt: -1, createdAt: -1 }).select("_id merchantUid impUid requestId idempotencyKey").lean()
    : null;
  if (payment) {
    return {
      ok: true,
      accessType: "paid",
      accessSource: "billing_gate_paid",
      paymentId: clean(payment.merchantUid || payment.impUid || payment.requestId || payment.idempotencyKey || payment._id, 160),
      claimEvidenceIds: [String(payment._id || ""), clean(payment.requestId || payment.idempotencyKey, 180)],
      billingEvidence: {
        paymentId: clean(payment._id, 160),
        merchantUid: clean(payment.merchantUid, 160),
        impUid: clean(payment.impUid, 160),
        requestId: clean(payment.requestId || payment.idempotencyKey, 180),
      },
    };
  }
  return null;
}

/**
 * 그룹 하나를 생성한다. **절대 throw 하지 않는다** — 실패를 값으로 돌려
 * 한 그룹이 나머지 다섯을 죽이지 못하게 한다(new-year-ai.js:1653 계약).
 */
async function generateLoveSecretGroup(env, {
  input,
  sajuResult,
  group,
  systemPromptBase,
  answerVoice = null,
  traitFirst = null,
  traitSeed = "",
  cache,
  timeoutMs,
  logContext = {},
  repairLines = [],
  previousResult = null,
  clipped = false,
  scrubUnsafe = false,
  // S16: 둘째 시도부터의 구제 하한 비율(중간 0.6, 마지막 0.3). finalAttempt 가 boolean 이면 Workers AI 폴백을 그 값대로 정한다.
  salvageFloorRatio = 0.3,
  finalAttempt = null,
  // 하드 한도(LOVE_SECRET_AI_GROUP_HARD_CAP)의 마지막 시도: 비지 않은 본문이면 분량·되풀이로 거부하지 않는다(2026-11-27).
  lastChance = false,
}) {
  const startedAt = Date.now();
  // 앞 시도가 토큰 상한에서 끊겼으면 이번 시도만 예산 2배(최대 32768)로 산다. 기본 예산은 비용 추정·검증 스크립트가 쓴다.
  const baseTokens = group?.perspective ? LOVE_SECRET_AI_V2_GROUP_MAX_OUTPUT_TOKENS : LOVE_SECRET_AI_GROUP_MAX_OUTPUT_TOKENS;
  const maxTokens = clipped
    ? Math.max(baseTokens, Math.min(32768, baseTokens * 2))
    : baseTokens;
  const fail = (reason) => ({
    key: group.key,
    ok: false,
    sections: previousResult?.sections || [],
    extras: previousResult?.extras || {},
    chars: Number(previousResult?.chars || 0),
    reason,
    provider: "",
    model: "",
    startedAt,
    endedAt: Date.now(),
  });

  // 🔴 clampSyncLlmTimeoutMs 는 0/음수에 85초 상한을 되돌려주므로 그 앞에서 막아야 한다.
  if (!(timeoutMs > 0)) return fail("BUDGET_EXHAUSTED");

  try {
    const prompt = buildLoveSecretGroupPrompt(input, sajuResult, group, {
      repairLines,
      traitFirst,
      traitSeed,
      previousText: previousResult?.sections?.map((section) => `${section.title}\n${section.body}`).join("\n\n") || "",
    });
    // 공동 마스터 — 이 그룹의 화자 페르소나만 붙인다. CMS 오버라이드는 메모 캐시에서 읽으므로 그룹마다 읽어도 싸다.
    const speakerKey = LOVE_SPEAKER_BY_GROUP[group.key] === "hanbi" ? "hanbiLove" : "yeoniLove";
    // 마스터 결(MASTER_PERSONA_V1_YEONI/HANBI, 기본 꺼짐). 마지막 기회 호출은 옛 프롬프트 그대로다.
    const voiced = applyMasterPersona(env, speakerKey, { base: systemPromptBase, persona: await resolveExpertPersona(env, speakerKey), finalAttempt: finalAttempt === true || lastChance === true });
    const call = callGeminiJsonWithRetry(env, prompt, {
      systemPrompt: appendAnswerVoice(buildLoveSecretGroupSystemPrompt(voiced.base, group, voiced.persona), answerVoice, { service:"love-secret-ai", question:input?.userQuestion, owner:"core.relationshipCore", master: speakerKey }),
      responseSchema: buildLoveSecretGroupResponseSchema(group),
      temperature: 0.72,
      // 내부 잘림 재시도는 데드라인을 모른 채 벽시계를 2배로 만든다 — 수리는 wave 2가 예산을 알고 한다.
      attempts: 1,
      baseTokens: maxTokens,
      capTokens: maxTokens,
      timeoutMs: ggulNativeTimeoutMs(timeoutMs, clampSyncLlmTimeoutMs(timeoutMs)),
      taskType: "fortune",
      // 그룹 최소 분량 × 0.3. 단일 호출 시절의 3,000은 2만자 목표에서 도달 불가능해 무용지물이었다.
      fallbackMinChars: Math.round(LOVE_SECRET_AI_GROUP_MIN_CHARS * 0.3),
      maxProviderAttempts: 1,
      // Workers AI 폴백은 바퀴의 마지막 시도만(S16). 체크포인트 밖 호출(null)은 종전 동작을 그대로 둔다.
      ...(typeof finalAttempt === "boolean" && { finalProviderAttempt: finalAttempt }),
      cache,
    });
    // lib/llm-client.ts 는 Gemini 타임아웃 뒤 Workers AI 폴백을 타임아웃 없이 돌린다.
    // 그 경로가 예산을 넘겨 엣지 컷을 유발하지 않도록 하드 레이스를 건다.
    const ai = await Promise.race([
      call,
      new Promise((resolve) => setTimeout(() => resolve({ ok: false, error: "group_hard_deadline" }), timeoutMs + 4000)),
    ]);

    const provider = clean(ai?.provider);
    const model = clean(ai?.model);
    const isMock = (/mock/i.test(provider) || /mock/i.test(model) || ai?.isMock === true) && !isStagingLlmMockEnabled(env);
    // 끊긴 응답은 문장 중간이라 받지 않는다. 대신 truncated 표시로 다음 시도의 예산을 늘린다.
    // 단, 마지막 시도(scrubUnsafe)는 다음이 없으므로 끝난 문장까지 살려 받는다(2026-11-18 S3-F).
    const cutOff = Boolean(ai?.ok) && (ai.truncated === true || /^(MAX_TOKENS|length)$/i.test(clean(ai.finishReason)));
    if (!ai?.ok || (cutOff && !scrubUnsafe && !lastChance) || isMock || !clean(ai.text)) {
      return { ...fail(clean(ai?.error || ai?.message || "LLM_FAILED", 60)), provider, model, ...(cutOff && { truncated: true }) };
    }

    const received = parseLoveSecretGroupResponse(ai.text, group, { lengthRepair: true, scrubUnsafe, salvage: scrubUnsafe || lastChance, salvageFloorRatio, lastChance: Boolean(lastChance) });
    // 3판: 받은 글을 거부하지 않고 다듬는다(면책 문장·작업 용어를 덜고 약점 뒤에 도움을 잇는다).
    const parsed = group.counsel ? finishLoveCounselGroup(group, received, { helps: loveCounselHelps(sajuResult), groups: loveSecretGroupsForPlan(group.v5 ? LOVE_SECRET_COMPAT_PLAN_VERSION : LOVE_SECRET_COUNSEL_PLAN_VERSION) }) : received;
    if (!parsed.ok) {
      // 🔴 사유를 버리지 않는다 — 섹션은 읽혔지만 이슈로 반려된 경우 parsed.reason 은 빈 문자열이다.
      const reason = clean(parsed.reason || parsed.issues?.[0] || "PARSE_FAILED", 60);
      logLoveSecretAi("Group Rejected", {
        ...logContext,
        groupKey: group.key,
        reason,
        issues: (parsed.issues || []).slice(0, 6),
        chars: Number(parsed.chars || 0),
        excerpt: clean(parsed.flagged?.[0]?.excerpt, 120),
      }, "warn");
      return {
        ...fail(reason),
        issues: (parsed.issues || []).slice(0, 6),
        ...(parsed.flagged?.length && { flagged: parsed.flagged.slice(0, 4) }),
        provider,
        model,
        ...((cutOff || ai.recoveredLocally === true) && { truncated: true }),
      };
    }
    // 말투 점검(V2 그룹만). 전달을 막지 않는다 — 로그를 남기고, 이 그룹이 어차피 다시 쓰일 때 수리 지시에 싣는다.
    const registerDrift = group.perspective
      ? (LOVE_SPEAKER_BY_GROUP[group.key] === "hanbi" ? hanbiLoveRegisterDrift : yeoniLoveRegisterDrift)(parsed.sections.map((section) => section.body).join("\n"))
      : [];
    if (registerDrift.length) {
      parsed.registerDrift = registerDrift;
      logLoveSecretAi("Register Drift", { ...logContext, groupKey: group.key, drift: registerDrift }, "warn");
    }
    if (parsed.scrubbed) {
      logLoveSecretAi("Group Scrubbed", { ...logContext, groupKey: group.key, droppedSentences: parsed.scrubbed, excerpt: clean(parsed.flagged?.[0]?.excerpt, 120) }, "warn");
    }
    // Trait-First shadow 검증: 기록만 한다. ok·재시도·전달 판정에 쓰지 않는다(게이트 B 설계 제약 4).
    if (traitFirst && group.key === "nature") {
      const shadow = traitFirstShadowCheck(sajuResult?.myChart, parsed.sections.map((section) => section.body).join("\n"), { traitFirst, seed: traitSeed });
      if (shadow) logLoveSecretAi("Trait First Shadow", { ...logContext, groupKey: group.key, ok: shadow.ok, issues: shadow.issues, headline: shadow.headline }, shadow.ok ? "info" : "warn");
    }
    if (parsed.salvaged) {
      logLoveSecretAi("Group Salvaged", { ...logContext, groupKey: group.key, chars: Number(parsed.chars || 0), issues: parsed.salvageIssues || [], truncated: cutOff }, "warn");
    }
    return { ...parsed, key: group.key, provider, model, startedAt, endedAt: Date.now(), ...(cutOff && { truncated: true }) };
  } catch (error) {
    logLoveSecretAi("Group Generation Error", {
      ...logContext,
      groupKey: group.key,
      errorMessage: clean(error?.message || error, 200),
    }, "warn");
    return fail("EXCEPTION");
  }
}

async function generateFirstConsultation(env, input, sajuResult, logContext = {}, options = {}) {
  const deadlineAt = Number(options.deadlineAt) || (Date.now() + LOVE_SECRET_AI_LLM_DEADLINE_MS);
  const budgetedTimeout = (cap) => {
    const remaining = deadlineAt - Date.now();
    if (remaining < LOVE_SECRET_AI_REPAIR_MIN_REMAINING_MS) return 0;
    return Math.min(cap, remaining);
  };
  // 그룹 프롬프트는 서로 다르므로 lib/llm-cache 의 프롬프트 해시가 그룹별 키로 자동 분리된다.
  // 🔴 keyExtra 는 v2 여야 한다 — v1 항목은 통짜 상담 JSON 이라 그룹 파서에 먹이면 쓰레기가 된다.
  // 저장 세션의 그룹 계획(V1 6개 / V2·V3 7개). 넘기지 않으면 V2.
  const planGroups = Array.isArray(options.groups) && options.groups.length ? options.groups : LOVE_SECRET_AI_GROUPS;
  const counsel = planGroups.some((group) => group.counsel);
  const cache = {
    store: createLlmCacheStore(env),
    deterministic: true,
    ttlSeconds: 30 * 24 * 60 * 60,
    keyExtra: planGroups.some((group) => group.v5) ? "love-secret-ai-v5-compat" : planGroups.some((group) => group.dual) ? "love-secret-ai-v4-dual" : counsel ? "love-secret-ai-v3-counsel" : "love-secret-ai-v2",
  };
  const systemPromptBase = counsel
    ? await cmsPromptText(env, "love-secret-counsel", LOVE_SECRET_COUNSEL_SYSTEM_PROMPT)
    : await cmsPromptText(env, "love-secret-ai", LOVE_SECRET_AI_SYSTEM_PROMPT);
  const groupTimeoutCap = Number(env?.LOVE_SECRET_AI_TIMEOUT_MS) > 0
    ? Number(env.LOVE_SECRET_AI_TIMEOUT_MS)
    : ggulNativeBudgetMs(LOVE_SECRET_AI_GROUP_TIMEOUT_MS);

  const minUsableGroups = planGroups === LOVE_SECRET_AI_GROUPS ? LOVE_SECRET_AI_MIN_USABLE_GROUPS : planGroups.length;
  // Wave 1 — 그룹 동시 생성. 벽시계 = 합계가 아니라 최댓값.
  let results = planGroups.map(group => options.savedGroups?.find(row => row.key === group.key) || { key: group.key, ok: false, sections: [], extras: {}, chars: 0 });
  const checkpointed = typeof options.onCheckpoint === "function";
  const attempts = options.attempts || {};
  results.forEach(row => { if (row.ok) row.lengthRepair = true; });
  const qualityOf = rows => validateLoveSecretConsultation(assembleLoveSecretConsultation(rows, { input, sajuResult }), { sajuResult, groundingTerms: buildLoveSecretGroundingTerms(sajuResult) });
  const contentIssues = value => value.issues.filter(issue => !/^(?:TOTAL_(?:BELOW|ABOVE)_TARGET|SECTION_MIN_CHARS):/.test(issue));
  const choose = (previous, candidate) => {
    if (!candidate?.ok) {
      // 반려 사유와 걸린 문맥을 체크포인트에 남긴다 — 다음 시도가 그 표현을 짚어 고치고, 운영에서 원인을 읽을 수 있게.
      const rejection = {
        reason: clean(candidate?.reason || "UNKNOWN", 60),
        issues: Array.isArray(candidate?.issues) ? candidate.issues.slice(0, 6) : [],
        ...(candidate?.flagged?.length && { flagged: candidate.flagged.slice(0, 4).map(item => ({ issue: item.issue, phrase: clean(item.phrase, 40), excerpt: clean(item.excerpt, 120) })) }),
        attempt: Number(attempts[candidate?.key || previous?.key] || 0),
      };
      if (previous?.ok) return { ...previous, lastRejection: rejection };
      return { ...(previous || {}), ...(candidate || {}), ok: false, reason: rejection.reason, rejection };
    }
    const before = contentIssues(qualityOf(results));
    const after = contentIssues(qualityOf(results.map(row => row.key === candidate.key ? candidate : row)));
    if (previous?.ok && (after.some(issue => !before.includes(issue))
      || (after.length >= before.length && candidate.chars <= previous.chars))) return previous;
    return candidate;
  };
  let selected = planGroups;
  let selectedRepair = null;
  // 분량 수리 후보: 모든 그룹이 내용상 통과했는데 합계가 전달 하한(MIN) 아래일 때만, 가장 짧은 그룹 하나.
  // 그룹당 1회·세션당 최대 2회. 후보가 없으면 분량은 전달을 막지 않는다.
  const lengthRepairUsed = () => Object.keys(attempts).filter(name => name.startsWith("length:")).length;
  const lengthRepairCandidate = (rows, quality) => {
    if (rows.length !== minUsableGroups || rows.some(row => !row.ok) || contentIssues(quality).length) return "";
    if (countLoveSecretConsultationBodyChars(assembleLoveSecretConsultation(rows, { input, sajuResult })) >= LOVE_SECRET_AI_MIN_TOTAL_BODY_CHARS) return "";
    if (lengthRepairUsed() >= 2) return "";
    return [...rows]
      .filter(row => (attempts[row.key] || 0) < 2 && !attempts[`length:${row.key}`] && row.chars < LOVE_SECRET_AI_GROUP_MIN_CHARS)
      .sort((a, b) => a.chars - b.chars)[0]?.key || "";
  };
  // 체크포인트 모드에서 다음에 쓸 그룹: 빈 그룹 → 품질 이슈 책임 그룹 → 분량 수리 후보.
  // 빈 그룹은 하드 한도(3바퀴 × 4회)까지 다시 대기로 돌아가고, 품질 수리는 그룹당 2회차까지다(S16).
  // 🔴 빈 문자열이면 더 쓸 그룹이 없다 — 미완료로 두면 세션이 partial 로 영구히 남으므로 종결 판정으로 넘긴다.
  const nextCheckpointKey = (rows, quality) => {
    const repairKeys = mapLoveSecretIssuesToGroups({ ...quality, issues: contentIssues(quality) }, rows, planGroups);
    const pending = key => (attempts[key] || 0) < LOVE_SECRET_AI_GROUP_HARD_CAP;
    const repairable = key => (attempts[key] || 0) < LOVE_SECRET_AI_QUALITY_REPAIR_ATTEMPTS;
    const key = rows.find(row => !row.ok && pending(row.key))?.key || [...repairKeys.keys()].find(repairable);
    if (key) return { key, repairKeys, lengthRepairKey: "" };
    const lengthRepairKey = lengthRepairCandidate(rows, quality) || "";
    return { key: lengthRepairKey, repairKeys, lengthRepairKey };
  };
  if (checkpointed) {
    const priorQuality = validateLoveSecretConsultation(assembleLoveSecretConsultation(results, { input, sajuResult }), { sajuResult, groundingTerms: buildLoveSecretGroundingTerms(sajuResult) });
    const { key, repairKeys, lengthRepairKey } = nextCheckpointKey(results, priorQuality);
    selected = planGroups.filter(group => group.key === key);
    if (selected.length) {
      const key = selected[0].key;
      const used = attempts[key] || 0;
      const position = (used % LOVE_SECRET_AI_GROUP_ATTEMPTS) + 1;
      const finalInRound = position >= LOVE_SECRET_AI_GROUP_ATTEMPTS;
      const prior = results.find(row => row.key === key);
      // 체크포인트 모드도 수리 지시를 싣는다: 품질 이슈 매핑 + 직전 반려 사유(걸린 표현을 짚어서).
      selectedRepair = {
        key,
        lines: [
          ...(repairKeys.get(key) || []),
          ...buildLoveSecretRejectionRepairLines(prior?.rejection || prior?.lastRejection),
          ...(prior?.registerDrift?.includes("hapnida") ? ["직전 글에 '~합니다/~습니다' 합니다체가 많았습니다. 문장 끝을 모두 해요체(~해요, ~예요, ~세요)로 바꿔 쓰세요."] : []),
          ...(lengthRepairKey ? [`이 부분이 너무 짧습니다(지금 약 ${Number(prior?.chars || 0).toLocaleString("ko-KR")}자). 이미 쓴 내용은 살리되 새 근거·새 생활 장면·구체적 행동을 더해 섹션마다 문단을 늘려 ${loveSecretGroupCharRange(selected[0])[0].toLocaleString("ko-KR")}~${loveSecretGroupCharRange(selected[0])[1].toLocaleString("ko-KR")}자로 다시 쓰세요.`] : []),
        ],
        previousResult: prior?.ok ? prior : null,
        // 바퀴 안 위치(1~4). 2회차부터 걸린 문장·되풀이를 덜어 내고 받는다(그룹을 통째로 비우지 않게).
        scrubUnsafe: position >= 2,
        salvageFloorRatio: finalInRound ? 0.3 : 0.6,
        finalAttempt: finalInRound,
        // 다음 시도가 없는 하드 한도 마지막 시도 — 결제 후 미제공을 막기 위해 비지 않은 본문은 받는다.
        lastChance: used + 1 >= LOVE_SECRET_AI_GROUP_HARD_CAP,
      };
      if (lengthRepairKey) {
        attempts[`length:${key}`] = 1;
        logLoveSecretAi("Group Length Repair", { ...logContext, groupKey: key, chars: Number(prior?.chars || 0), totalChars: countLoveSecretConsultationBodyChars(assembleLoveSecretConsultation(results, { input, sajuResult })) }, "warn");
      }
      await options.onReserve(key);
      attempts[key] = used + 1;
    }
  }
  const produced = await Promise.all(selected.map(async (group) => {
    const previous = results.find(row => row.key === group.key);
    const generated = await generateLoveSecretGroup(env, {
    input,
    sajuResult,
    group,
    systemPromptBase,
    answerVoice: options.answerVoice ?? null,
    traitFirst: options.traitFirst ?? null,
    traitSeed: options.traitSeed || "",
    cache: { ...cache, skipRead: checkpointed && (attempts[group.key] || 0) > 1 },
    timeoutMs: budgetedTimeout(groupTimeoutCap),
    logContext,
    clipped: previous?.truncated === true,
    ...(selectedRepair?.key === group.key && {
      repairLines: selectedRepair.lines,
      previousResult: selectedRepair.previousResult,
      scrubUnsafe: selectedRepair.scrubUnsafe,
      salvageFloorRatio: selectedRepair.salvageFloorRatio,
      finalAttempt: selectedRepair.finalAttempt,
      lastChance: selectedRepair.lastChance,
    }),
    });
    const row = choose(previous, generated);
    if (row.ok) row.lengthRepair = true;
    // 끊긴 시도를 체크포인트에 남겨 다음 요청의 같은 그룹만 예산을 늘린다.
    if (generated?.truncated) row.truncated = true; else delete row.truncated;
    if (checkpointed) await options.onCheckpoint(row);
    return row;
  }));
  results = results.map(row => produced.find(item => item.key === row.key) || row);

  const groundingTerms = buildLoveSecretGroundingTerms(sajuResult);
  let assembled = assembleLoveSecretConsultation(results, { input, sajuResult });
  let quality = validateLoveSecretConsultation(assembled, { sajuResult, groundingTerms });

  // Wave 2 — 책임 그룹만 다시 쓴다(전체 재생성 금지).
  const targets = mapLoveSecretIssuesToGroups({ ...quality, issues: contentIssues(quality) }, results, planGroups);
  if (checkpointed) for (const key of targets.keys()) if (!selected.some(group => group.key === key)) targets.delete(key);
  if (!checkpointed && targets.size && budgetedTimeout(LOVE_SECRET_AI_REPAIR_TIMEOUT_MS) > 0) {
    logLoveSecretAi("Group Repair", { ...logContext, issues: quality.issues, targets: [...targets.keys()] }, "warn");
    const repaired = await Promise.all([...targets.entries()].map(async ([key, repairLines]) => {
      const group = planGroups.find((item) => item.key === key);
      const previousResult = results.find((item) => item.key === key) || null;
      if (!group) return Promise.resolve(null);
      // Persist the one length-repair reservation before its provider call.
      if (previousResult?.ok) {
        previousResult.lengthRepair = true;
        if (checkpointed) await options.onCheckpoint(previousResult);
      }
      const generated = await generateLoveSecretGroup(env, {
        input,
        sajuResult,
        group,
        systemPromptBase,
        answerVoice: options.answerVoice ?? null,
        traitFirst: options.traitFirst ?? null,
        traitSeed: options.traitSeed || "",
        cache: { ...cache, skipRead: checkpointed && (attempts[key] || 0) > 2 },
        timeoutMs: budgetedTimeout(LOVE_SECRET_AI_REPAIR_TIMEOUT_MS),
        logContext,
        repairLines,
        previousResult,
        clipped: previousResult?.truncated === true,
        scrubUnsafe: true,
      });
      const row = choose(previousResult, generated);
      row.lengthRepair = true;
      if (generated?.truncated) row.truncated = true; else delete row.truncated;
      if (checkpointed) await options.onCheckpoint(row);
      return row;
    }));

    const candidateResults = results.map((result) => {
      const replacement = repaired.find((item) => item?.key === result.key && item.ok);
      return replacement || result;
    });
    const candidateAssembled = assembleLoveSecretConsultation(candidateResults, { input, sajuResult });
    const candidateQuality = validateLoveSecretConsultation(candidateAssembled, { sajuResult, groundingTerms });
    // 채택 조건: 조립본 이슈 수가 실제로 줄었을 때만. 단, 원래 비어 있던 그룹이 채워졌으면 무조건 채택.
    const filledEmpty = results.some((result, index) => !result.ok && candidateResults[index].ok);
    if (filledEmpty || candidateQuality.issues.length <= quality.issues.length) {
      results = candidateResults;
      assembled = candidateAssembled;
      quality = candidateQuality;
    }
  }

  // 그룹 사이 되풀이 문장 정리. 전달을 막지 않는다 — 실패하면 조립본을 그대로 쓴다.
  try {
    assembled = dedupeLoveSecretSections(assembled) || assembled;
  } catch (error) {
    logLoveSecretAi("Dedupe Skipped", { ...logContext, message: String(error?.message || error).slice(0, 120) }, "warn");
  }

  // 3판만 7일 실천을 표로도 남긴다. 화면·PDF·보관함은 이 필드가 있을 때만 표를 그린다.
  if (counsel) assembled = { ...assembled, reading: { ...assembled.reading, actionPlan: loveCounselPracticeRows(assembled.reading?.sevenDayGuide, getAmbientAiLocale() || "ko") } };

  const usableGroups = results.filter((result) => result.ok).length;
  const totalChars = countLoveSecretConsultationBodyChars(assembled);
  // 하드 하한은 프롬프트 모듈이 소유한다 — 여기서 숫자를 복제하면 조용히 어긋난다.
  const renderable = totalChars >= 120;

  logLoveSecretAi("LLM Provider Selected", {
    ...logContext,
    providerReason: results.find((result) => result.ok)?.provider || "llm_provider_selected",
    provider: results.find((result) => result.ok)?.provider || "",
    model: results.find((result) => result.ok)?.model || "",
    usableGroups,
    totalChars,
    residualIssues: quality.issues,
  });

  const completionIssues = contentIssues(quality);
  // 분량은 치명적이지 않다: 아직 분량 수리 후보가 남아 있을 때만 다음 요청으로 미룬다.
  const lengthPending = checkpointed && Boolean(lengthRepairCandidate(results, quality));
  // 완성 판정(S16): 모든 그룹·필수 섹션이 비어 있지 않아야 한다. 분량은 보지 않는다.
  const whole = usableGroups === minUsableGroups && isLoveSecretComplete(results, planGroups);
  let complete = whole && renderable && completionIssues.length === 0 && !lengthPending;
  // 종결 판정(S16, 2026-11-19): 더 쓸 그룹이 없는데 미완료로 두면 세션이 partial 로 영구히 남는다.
  // 모든 그룹이 완성이고 금지·위험 표현이 없으면 남은 품질 이슈(근거·날짜·되풀이)는 받아 전달한다.
  // 빈 그룹이 하드 한도를 다 썼거나 금지·위험 표현이 남으면 LLM_GENERATION_FAILED 로 던져 handleStart 의 catch 가
  // generation_failed + 전 결제수단 복구를 하게 한다. 그룹을 뺀 축소 전달은 없다.
  if (checkpointed && !complete && !nextCheckpointKey(results, quality).key) {
    const unsafe = completionIssues.filter(issue => issue === "FORBIDDEN_RESULT_TEXT" || issue === "UNSAFE_RELATIONSHIP_ADVICE");
    if (!whole || !renderable || unsafe.length) {
      logLoveSecretAi("Generation Exhausted", { ...logContext, usableGroups, totalChars, unsafe, missing: results.filter(row => !row.ok).map(row => row.key) }, "warn");
      const error = new Error(`love secret generation exhausted (groups ${usableGroups}/${results.length}, chars ${totalChars})`);
      error.code = "LLM_GENERATION_FAILED";
      throw error;
    }
    complete = true;
    if (completionIssues.length) logLoveSecretAi("Delivered With Residual Issues", { ...logContext, usableGroups, totalChars, residualIssues: completionIssues }, "warn");
  }
  if (!checkpointed && !complete) {
    const error = new Error(`love secret generation incomplete (groups ${usableGroups}/${results.length}, chars ${totalChars})`);
    error.code = "LLM_GENERATION_FAILED";
    throw error;
  }

  if (quality.issues.length) {
    logLoveSecretAi("Quality Residual", { ...logContext, issues: quality.issues }, "warn");
  }

  return {
    ...assembled,
    complete,
    savedGroups: results,
    // S16: 완성본만 전달하므로 전달된 결과는 축소본이 아니다. 미완료(partial)도 축소 표시를 남기지 않는다.
    degraded: complete && usableGroups < results.length,
    provider: results.find((result) => result.ok)?.provider || "",
    model: results.find((result) => result.ok)?.model || "",
    residualIssues: quality.issues,
    totalChars,
  };
}

async function generateFollowUp(env, consultation, message) {
  const counsel = Number(consultation?.llmMeta?.delivery?.groupPlanVersion) >= LOVE_SECRET_COUNSEL_PLAN_VERSION;
  const ai = await callGeminiText(env, buildFollowUpConsultationPrompt(consultation, message), {
    locale: storedAiLocale(consultation),
    systemPrompt: await appendExpertPersona(env, "yeoniLove", counsel ? await cmsPromptText(env, "love-secret-counsel", LOVE_SECRET_COUNSEL_SYSTEM_PROMPT) : await cmsPromptText(env, "love-secret-ai", LOVE_SECRET_AI_SYSTEM_PROMPT), { answerVoice: consultation?.llmMeta?.delivery?.answerVoice ?? null }),
    temperature: 0.7,
    maxOutputTokens: 5000,
    taskType: "fortune",
    timeoutMs: 45000,
    fallbackToWorkersAI: false,
  });
  const provider = clean(ai?.provider);
  const model = clean(ai?.model);
  const isMock = (/mock/i.test(provider) || /mock/i.test(model) || ai?.isMock === true) && !isStagingLlmMockEnabled(env);
  if (!ai?.ok || isMock || !clean(ai.text)) {
    const error = new Error(ai?.message || ai?.error || "LLM_GENERATION_FAILED");
    error.code = "LLM_GENERATION_FAILED";
    throw error;
  }
  return {
    text: normalizeFollowUpResponse(ai.text),
    rawText: ai.rawText || ai.text,
    provider,
    model,
  };
}

async function applyUsageOnce({ userId, sessionId }) {
  const existing = await LoveSecretAiConsultation.findOne({ id: sessionId, userId: clean(userId) }).select("usageAppliedAt accessType idempotencyKey").lean();
  if (!existing?.idempotencyKey) throw resultStorageUnavailable(sessionId);
  if (existing?.usageAppliedAt) return true;
  if (normalizeConsultAccessType(existing?.accessType) === "pass") {
    const user = await User.findById(userId).select("profileSubscription recentConsumeRequestIds").lean();
    const consumed = await consumePassForFeature({ user: user || {}, entitlement: resolveCanonicalEntitlement(user || {}),
      userId, featureKey: FEATURE_KEY, requestId: existing?.idempotencyKey, coinCost: getPricing().coinPrice });
    if (!consumed.covered) throw Object.assign(new Error("이용권 사용 한도를 확인해 주세요."), {
      code: passDenialCode(consumed.reason) || "PAYMENT_REQUIRED",
    });
  }
  await LoveSecretAiConsultation.updateOne(
    { id: sessionId, userId: clean(userId), usageAppliedAt: null },
    { $set: { usageAppliedAt: new Date() } },
  );
  return true;
}

async function refundBillingGateMonthlyCredit({ userId, evidence = {}, reason = LLM_ERROR_MESSAGE }) {
  const amount = Math.max(0, Math.floor(Number(evidence.membershipCreditCost || 0)));
  const sourceId = clean(evidence.ledgerId || evidence.pointHistoryId || evidence.purchaseId, 160);
  if (!amount || !sourceId) return { refunded: false };

  const refundSourceId = `love-secret-ai-refund:${sourceId}`.slice(0, 180);
  const existing = await MonthlyCreditLedger.findOne({
    userId,
    type: "MONTHLY_CREDIT_GRANT",
    sourceId: refundSourceId,
  }).lean();
  if (existing) return { refunded: true, idempotent: true };

  // 복원분은 신규 30일 lot으로 재적립. lotId=refundSourceId로 멱등, recentConsumeRequestIds도 정리.
  const updatedUser = await restoreMonthlyCreditLot({
    userId,
    lotId: refundSourceId,
    amount,
    pullRequestId: evidence.purchaseId || "",
  });
  if (!updatedUser) return { refunded: false };

  const afterBalance = Math.max(0, Math.floor(Number(updatedUser?.profileSubscription?.membershipCreditBalance || 0)));
  await MonthlyCreditLedger.create({
    userId,
    type: "MONTHLY_CREDIT_GRANT",
    amount,
    beforeBalance: Math.max(0, afterBalance - amount),
    afterBalance,
    reason,
    sourceId: refundSourceId,
    serviceKey: FEATURE_KEY,
    metadata: {
      source: "love-secret-ai",
      refundFor: sourceId,
      originalLedgerId: clean(evidence.ledgerId, 160),
      originalPointHistoryId: clean(evidence.pointHistoryId, 160),
      purchaseId: clean(evidence.purchaseId, 160),
      refundedAt: new Date(),
    },
  }).catch((error) => {
    if (error?.code !== 11000) throw error;
  });

  if (evidence.pointHistoryId && mongoose.Types.ObjectId.isValid(String(evidence.pointHistoryId))) {
    await PointHistory.updateOne(
      { _id: evidence.pointHistoryId, userId },
      {
        $set: {
          "metadata.monthlyCreditRefundedForLoveSecretAiFailure": true,
          "metadata.monthlyCreditRefundedForUnlockFailure": true,
          "metadata.monthlyCreditRefundedAt": new Date(),
        },
      },
    ).catch(() => {});
  }
  if (evidence.ledgerId && mongoose.Types.ObjectId.isValid(String(evidence.ledgerId))) {
    await MonthlyCreditLedger.updateOne(
      { _id: evidence.ledgerId, userId },
      {
        $set: {
          "metadata.refundedForLoveSecretAiFailure": true,
          "metadata.refundedForUnlockFailure": true,
          "metadata.refundedAt": new Date(),
        },
      },
    ).catch(() => {});
  }
  return { refunded: true };
}

// S5: 카드 단건(Payment)으로 연 상담이 본문 없이 최종 실패하면 공용 단건 자동 환불(멱등 키 PG 취소·접근 회수)로 돌려준다.
// 카드 결제를 못 찾으면 null — 코인 경로가 이어서 판단한다. PG 미확인은 결제가 refund_failed 로 남아 지원 검토.
async function refundBillingGateCardPayment({ env = {}, userId, evidence = {}, error = null }) {
  const keys = [evidence.paymentId, evidence.merchantUid, evidence.impUid].map((value) => clean(value, 160)).filter(Boolean);
  const or = keys.flatMap((key) => [...(mongoose.Types.ObjectId.isValid(key) ? [{ _id: key }] : []), { merchantUid: key }, { impUid: key }]);
  if (!or.length) return null;
  const payment = await Payment.findOne({
    userId,
    paymentType: "digital_content",
    status: { $in: ["paid", "success", "fulfilled"] },
    $and: [
      { $or: or },
      { $or: [{ featureKey: FEATURE_KEY }, { "pricingSnapshot.featureKey": FEATURE_KEY }, { "metadata.featureKey": FEATURE_KEY }] },
    ],
  }).lean();
  if (!payment) return null;
  const result = await autoRefundSinglePaymentDeliveryFailure(env, payment, clean(error?.code || "love_secret_ai_generation_failed", 80),
    "연애 비책 결과를 전달하지 못해 자동 환불했습니다.", "love_secret_ai_generation");
  return { restored: result?.refunded === true, refunded: result?.refunded === true, refundFailed: result?.refundFailed === true };
}

async function restoreBillingGateAccessOnFailure({ env = {}, userId, access = {}, idempotencyKey = "", pricing = getPricing(), error = null }) {
  if (access.accessSource === 'toss') return { restored: false };
  // 본문을 못 받은 최종 실패다 — 증빙 claim 을 풀어 결제한 사용자가 새 시도로 다시 받게 한다.
  await releaseRequestBillingEvidence(env, { userId: clean(userId), requestId: idempotencyKey, evidenceIds: access.claimEvidenceIds }).catch(() => null);
  // 이용권: 결제 화면(pass-check)이 이 키로 미리 차감한 한도를 증빙으로 되돌린다(증빙이 없으면 아무것도 하지 않는다).
  if (access.accessSource === "billing_gate_pass" || access.accessType === "pass") {
    const result = await refundPassUseEvidence({ userId: clean(userId), featureKey: FEATURE_KEY, requestId: idempotencyKey,
      refundId: `love-secret-ai:${idempotencyKey}` });
    return { restored: result?.refunded === true, reason: result?.reason || "" };
  }
  const evidence = objectOf(access.billingEvidence);
  const failureMessage = clean(error?.message || error || "love secret ai generation failed", 500);
  const now = new Date();
  if (access.accessSource === "billing_gate_membership_credit") {
    return refundBillingGateMonthlyCredit({ userId, evidence, reason: LLM_ERROR_MESSAGE });
  }

  if (access.accessSource === "billing_gate_paid" && !clean(evidence.pointHistoryId, 160)) {
    const card = await refundBillingGateCardPayment({ env, userId, evidence, error });
    if (card) return card;
  }
  const pointHistoryId = clean(evidence.pointHistoryId || access.paymentId, 160);
  if (access.accessSource !== "billing_gate_paid" || !mongoose.Types.ObjectId.isValid(pointHistoryId)) {
    return { restored: false };
  }

  const history = await PointHistory.findOne({
    _id: pointHistoryId,
    userId,
    kind: "deduct",
    featureKey: FEATURE_KEY,
    "metadata.refundedForLoveSecretAiFailure": { $ne: true },
  }).lean();
  if (!history) return { restored: false };

  const refundCoins = Math.max(0, Math.floor(Math.abs(Number(history.delta || evidence.delta || pricing.coinPrice || 0))));
  if (!refundCoins) return { restored: false };

  const marked = await PointHistory.updateOne(
    { _id: history._id, userId, "metadata.refundedForLoveSecretAiFailure": { $ne: true } },
    {
      $set: {
        "metadata.refundedForLoveSecretAiFailure": true,
        "metadata.refundedForServiceExecution": true,
        "metadata.serviceExecutionRefundedAt": now,
        "metadata.serviceExecutionFailureMessage": failureMessage,
      },
    },
  );
  if (!marked.modifiedCount) return { restored: false };

  const purchaseId = clean(evidence.purchaseId || history?.metadata?.purchaseId || history?.metadata?.idempotencyKey || idempotencyKey, 180);
  const updated = await User.findByIdAndUpdate(
    userId,
    {
      $inc: { points: refundCoins },
      ...(purchaseId ? { $pull: { recentConsumeRequestIds: purchaseId } } : {}),
    },
    { new: true, projection: { points: 1 } },
  ).lean();

  await PointHistory.create({
    userId,
    kind: "refund",
    delta: refundCoins,
    balanceAfter: Math.max(0, Math.floor(Number(updated?.points || 0))),
    reason: `${ORDER_NAME} 생성 실패 환급`,
    featureKey: FEATURE_KEY,
    metadata: {
      refundedForLoveSecretAiFailure: true,
      refundedForServiceExecution: true,
      originalPointHistoryId: clean(history._id, 160),
      idempotencyKey,
      purchaseId,
      failureMessage,
    },
  }).catch(() => {});

  return { restored: true, type: "point_refund", amount: refundCoins };
}

function publicSession(doc) {
  const raw = typeof doc?.toObject === "function" ? doc.toObject() : doc;
  const storedMeta = raw?.llmMeta || {};
  // groupPlanVersion 이 없는 예전 세션은 V1(6개 그룹) 계획이다.
  const planGroups = loveSecretGroupsForPlan(storedMeta.delivery?.groupPlanVersion, storedMeta.delivery?.adviceKey);
  const meta = storedMeta;
  const progress = {
    ok: true,
    id: clean(raw?.id),
    sessionId: clean(raw?.id),
    attemptId: clean(raw?.attemptId, 180),
    requestId: clean(raw?.idempotencyKey, 180),
    accessType: clean(raw?.accessType),
    status: clean(raw?.status),
    saved: clean(raw?.status) === "completed",
    // partial 은 늘 이어 쓸 수 있다: 다음 요청이 남은 그룹을 쓰거나, 시도 한도를 다 쓰면 실패·환불로 종결한다(S16).
    retryable: ["partial", "delivery_pending", "generating"].includes(raw?.status),
    resumeSessionId: clean(raw?.id),
    completedGroups: (meta.delivery?.groups || []).filter(row => row.ok).map(row => row.key),
    totalGroups: planGroups.length,
  };
  // 완료 전 본문 비노출(S16, 2026-11-19): 생성 중·부분·전달 대기 응답은 진행 수와 식별자만 싣는다.
  // 본문(섹션·리딩·키워드·전략·마지막 한 줄·메시지)은 completed 일 때 한 번에 전달한다. 빈 배열은 예전 클라이언트 호환용이다.
  if (clean(raw?.status) !== "completed") {
    return { ...progress, keywords: [], strategy: "", sections: [], finalLine: "", reading: null, pdfSections: [], messages: [],
      createdAt: raw?.createdAt, updatedAt: raw?.updatedAt };
  }
  return {
    ok: true,
    id: clean(raw?.id),
    sessionId: clean(raw?.id),
    attemptId: clean(raw?.attemptId, 180),
    requestId: clean(raw?.idempotencyKey, 180),
    accessType: clean(raw?.accessType),
    status: clean(raw?.status),
    saved: clean(raw?.status) === "completed",
    // partial 은 늘 이어 쓸 수 있다: 다음 요청이 남은 그룹을 쓰거나, 더 쓸 그룹이 없으면 축소 전달·환불로 종결한다(2026-11-18 S3-F).
    retryable: ["partial", "delivery_pending", "generating"].includes(raw?.status),
    resumeSessionId: clean(raw?.id),
    completedGroups: (meta.delivery?.groups || []).filter(row => row.ok).map(row => row.key),
    totalGroups: planGroups.length,
    myInfo: raw?.myInfo || null,
    partnerInfo: raw?.partnerInfo || null,
    relationshipStatus: clean(raw?.relationshipStatus, 80),
    topic: clean(raw?.topic, 120),
    userQuestion: clean(raw?.userQuestion, 1400),
    createdAt: raw?.createdAt,
    updatedAt: raw?.updatedAt,
    keywords: Array.isArray(raw?.keywords) ? raw.keywords.map((item) => clean(item)).filter(Boolean).slice(0, 3) : [],
    strategy: clean(raw?.strategy),
    sections: Array.isArray(meta?.sections)
      ? meta.sections.map((section) => ({
        title: clean(section?.title, 80),
        body: clean(section?.body, 12000),
      })).filter((section) => section.title && section.body)
      : [],
    finalLine: clean(meta?.finalLine, 700),
    reading: meta?.reading || null,
    pdfSections: Array.isArray(meta?.pdfSections)
      ? meta.pdfSections.map((section) => ({
        title: clean(section?.title, 80),
        body: clean(section?.body, 12000),
      })).filter((section) => section.title && section.body)
      : [],
    sajuSummary: publicSajuSummary(raw?.sajuResult),
    consultationMode: clean(raw?.sajuResult?.consultationMode),
    messages: Array.isArray(raw?.messages)
      ? raw.messages.map((message) => ({
        role: message.role,
        content: message.content,
        createdAt: message.createdAt,
      }))
      : [],
  };
}

function publicDistribution(source = {}) {
  if (!source || typeof source !== "object") return {};
  return Object.fromEntries(
    Object.entries(source)
      .map(([key, value]) => [clean(key, 20), Number(value || 0)])
      .filter(([key, value]) => key && Number.isFinite(value)),
  );
}

function publicChartSummary(chart = {}) {
  if (!chart || typeof chart !== "object") return null;
  return {
    yearPillar: clean(chart.yearPillar, 20),
    monthPillar: clean(chart.monthPillar, 20),
    dayPillar: clean(chart.dayPillar, 20),
    hourPillar: clean(chart.hourPillar, 20),
    dayMaster: clean(chart.dayMaster, 20),
    fiveElements: publicDistribution(chart.fiveElements),
    tenGods: publicDistribution(chart.tenGods),
    lovePattern: clean(chart.lovePattern, 600),
    reference: {
      dayElement: clean(chart?.reference?.dayElement, 20),
      dominantElement: clean(chart?.reference?.dominantElement, 20),
      deficientElement: clean(chart?.reference?.deficientElement, 20),
      dominantTenGod: clean(chart?.reference?.dominantTenGod, 30),
      yongshinElement: clean(chart?.reference?.yongshinElement, 20),
      // 화면은 영문 오행 키(water/wood) 대신 이 한글 라벨을 렌더한다.
      dayElementLabel: clean(chart?.reference?.dayElementLabel, 12),
      dominantElementLabel: clean(chart?.reference?.dominantElementLabel, 12),
      deficientElementLabel: clean(chart?.reference?.deficientElementLabel, 12),
      yongshinElementLabel: clean(chart?.reference?.yongshinElementLabel, 24),
      dayMasterLabel: clean(chart?.reference?.dayMasterLabel, 20),
    },
    strength: clean(chart?.strength, 60),
    gyeokguk: clean(chart?.gyeokguk?.finalGyeokguk, 40),
    shinsalLines: (Array.isArray(chart?.shinsal?.summaryLines) ? chart.shinsal.summaryLines : []).map((line) => clean(line, 160)).filter(Boolean).slice(0, 8),
    currentMajorLuck: chart?.majorLuck?.currentCycle
      ? clean(`${chart.majorLuck.currentCycle.startAge}~${chart.majorLuck.currentCycle.endAge}세 ${chart.majorLuck.currentCycle.pillar} (${chart.majorLuck.currentCycle.stemTenGod || ""})`, 60)
      : "",
  };
}

function publicSajuSummary(sajuResult = {}) {
  const myChart = publicChartSummary(sajuResult?.myChart);
  const partnerChart = publicChartSummary(sajuResult?.partnerChart);
  return {
    myChart,
    partnerChart,
    compatibility: sajuResult?.compatibility && typeof sajuResult.compatibility === "object"
      ? {
        summary: clean(sajuResult.compatibility.summary, 700),
        attractionPattern: clean(sajuResult.compatibility.attractionPattern, 700),
        conflictPattern: clean(sajuResult.compatibility.conflictPattern, 700),
        stability: clean(sajuResult.compatibility.stability, 700),
      }
      : null,
    uncertainty: Array.isArray(sajuResult?.uncertainty) ? sajuResult.uncertainty.map((item) => clean(item, 80)).filter(Boolean) : [],
    consultationMode: clean(sajuResult?.consultationMode, 40),
    // 결과 화면의 "좋은 날짜" 카드는 LLM 문장이 아니라 이 계산값을 렌더한다.
    calendar: sajuResult?.calendar?.available
      ? {
        rangeStart: clean(sajuResult.calendar.rangeStart, 12),
        rangeEnd: clean(sajuResult.calendar.rangeEnd, 12),
        best: (sajuResult.calendar.best || []).slice(0, 8).map((day) => ({
          date: clean(day.date, 12),
          weekday: clean(day.weekday, 2),
          ganji: clean(day.ganji, 6),
          ganjiKo: clean(day.ganjiKo, 6),
          grade: clean(day.grade, 6),
          score: Number(day.score) || 0,
          tags: (day.tags || []).map((tag) => clean(tag, 30)).filter(Boolean).slice(0, 4),
        })),
        caution: (sajuResult.calendar.caution || []).slice(0, 5).map((day) => ({
          date: clean(day.date, 12),
          ganji: clean(day.ganji, 6),
          tags: (day.tags || []).map((tag) => clean(tag, 30)).filter(Boolean).slice(0, 3),
        })),
        monthlyFlow: (sajuResult.calendar.monthlyFlow || []).map((month) => ({
          monthLabel: clean(month.monthLabel, 8),
          avgScore: Number(month.avgScore) || 0,
          grade: clean(month.grade, 6),
        })),
      }
      : null,
  };
}

async function handleEnsureAccess(request, env, route = "/api/love-secret-ai/prepare") {
  logLoveSecretAi("LLM Prepare Start", safeLogPayload({ route, env }));
  const body = await readJson(request);
  const idempotencyKey = readIdempotencyKey(request, body);
  logLoveSecretAi("LLM Payload Received", safeLogPayload({ route, requestId: idempotencyKey, body, env }));
  const normalized = normalizeRequestBody(body);
  if (!normalized.ok) {
    logLoveSecretAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, validation: "failed", env, error: new Error(normalized.message) }), "warn");
    return invalidInput(normalized.message);
  }
  logLoveSecretAi("LLM Payload Validated", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "ok", env }));
  if (idempotencyKey.length < 12) return invalidInput("요청 정보가 누락되었습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.");

  try {
    logLoveSecretAi("Fortune Data Start", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "ok", env }));
    // 사전검사는 생년 정보가 계산 가능한지만 본다 — 고급 요소·일진 캘린더·궁합까지 돌릴 필요가 없다.
    calculateLoveSecretAiSaju(normalized, { mode: "validate" });
    logLoveSecretAi("Fortune Data Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "ok", env }));
  } catch (error) {
    logLoveSecretAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "fortune_data_failed", env, error }), "error");
    return calculationFailed();
  }

  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  if (!nativeTossContext(request)) await registerPreparedGgulDelivery(env, { service: 'love-secret-ai', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash, body });

  const pricing = getPricing();
  logLoveSecretAi("LLM Access Check Start", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: "checking", env }));
  if (nativeTossContext(request)) {
    const access = await nativeTossContext(request).access(body, normalized, idempotencyKey);
    return access.ok ? json({ok:true,accessType:'paid'}) : json({ok:false,reason:'PAYMENT_REQUIRED',
      paymentPayload:buildBillingGatePayload(pricing,idempotencyKey)}, {status:402});
  }
  if (isAdmin(auth)) {
    logLoveSecretAi("LLM Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: "admin", env }));
    return json({
      ok: true,
      accessToken: await createAccessToken(env, {
        userId: auth.userId,
        accessType: "admin",
        idempotencyKey,
        inputHash: normalized.inputHash,
      }),
      accessType: "admin",
    });
  }

  await connectDb(env);
  // 풀 초기화(MongoPoolClearedError) 순간에도 접근 판정 read가 1회 실패로 죽지 않도록 재시도.
  const user = await withMongoRetry(env, () => loadBillingUser(auth.userId));
  if (!user) return loginRequired();

  const access = await withMongoRetry(env, () => resolveServerAccess({ auth, user, pricing, idempotencyKey, inputHash: normalized.inputHash }));
  if (access.ok) {
    logLoveSecretAi("LLM Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env }));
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
    });
  }
  if (access.reason === "INVALID_INPUT") return invalidInput(access.message, 409);

  logLoveSecretAi("LLM Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: "payment_required", env }));
  return json({
    ok: false,
    reason: "PAYMENT_REQUIRED",
    paymentPayload: buildBillingGatePayload(pricing, idempotencyKey, user),
  }, { status: 402 });
}

async function resolveStartAccess({ request, env, auth, body, normalized, pricing, idempotencyKey }) {
  if (nativeTossContext(request)) return nativeTossContext(request).access(body, normalized, idempotencyKey);
  const token = clean(body?.accessToken || request.headers.get("x-love-secret-ai-access-token"));
  if (token) {
    const payload = await verifyAccessToken(env, token);
    if (clean(payload.userId) !== clean(auth.userId) || clean(payload.idempotencyKey) !== idempotencyKey || clean(payload.inputHash) !== normalized.inputHash) {
      return { ok: false, reason: "INVALID_INPUT", message: "상담 접근 정보가 현재 입력값과 일치하지 않습니다." };
    }
    body = { ...body, paymentId: clean(payload.paymentId, 160) || body.paymentId };
  }

  const ids = collectBillingEvidenceIds({ ...body, idempotencyKey });
  const [revokedExecution, revokedPayment, refundedPoints] = await Promise.all([
    PaidExecutionRecord.findOne({ userId: clean(auth.userId), featureId: FEATURE_KEY,
      status: { $in: ["cancelled", "refunded", "canceled"] }, $or: buildPaidExecutionEvidenceQuery(ids) }).lean(),
    Payment.findOne({ userId: clean(auth.userId), featureKey: FEATURE_KEY,
      status: { $in: ["cancelled", "refunded", "canceled", "CANCELLED", "REFUNDED"] }, $or: buildPaymentEvidenceQuery(ids) }).lean(),
    // 월정석·코인 생성 실패 환급 표식 모두 회수 증빙이다(코인은 환급 뒤 같은 키로 무료 재생성되던 구멍).
    PointHistory.findOne({ userId: clean(auth.userId), featureKey: FEATURE_KEY, $and: [
      { $or: buildPointHistoryEvidenceQuery(ids) },
      { $or: [{ "metadata.monthlyCreditRefundedForLoveSecretAiFailure": true }, { "metadata.refundedForLoveSecretAiFailure": true }] },
    ] }).lean(),
  ]);
  if (revokedExecution || revokedPayment || refundedPoints) return { ok: false, reason: "PAYMENT_REQUIRED" };

  const billingEvidence = await withMongoRetry(env, () => resolveBillingUsageEvidence(env, auth, body));
  if (billingEvidence?.ok) return billingEvidence;

  const user = await withMongoRetry(env, () => loadBillingUser(auth.userId));
  if (!user && !isAdmin(auth)) return { ok: false, reason: "LOGIN_REQUIRED" };
  return withMongoRetry(env, () => resolveServerAccess({ auth, user, pricing, idempotencyKey, inputHash: normalized.inputHash, paymentId: paymentIdFromBillingBody(body) }));
}

async function saveLoveSecretCheckpoint(userId, id, delivery) {
  try {
    const saved = await LoveSecretAiConsultation.findOneAndUpdate(
      { id, userId: clean(userId), status: "generating", "llmMeta.delivery.lease": delivery.lease },
      { $set: { "llmMeta.delivery": delivery } }, { new: true },
    ).lean();
    const confirmed = saved && await LoveSecretAiConsultation.findOne({ id, userId: clean(userId) }).lean();
    if (!confirmed || JSON.stringify(confirmed.llmMeta?.delivery) !== JSON.stringify(delivery)) throw resultStorageUnavailable(id);
    return confirmed;
  } catch { throw resultStorageUnavailable(id); }
}

// 전달 완성 판정(S16): 계획의 모든 그룹·필수 섹션이 비어 있지 않고 조립된 본문이 있어야 completed 로 넘긴다.
// 분량은 보지 않는다. 정체 설정자와 모든 completed 전환 경로가 같은 판정을 쓴다.
export function isStuckDeliveryComplete(doc) {
  const delivery = doc?.llmMeta?.delivery;
  const assistant = (doc?.messages || []).find(message => message?.role === "assistant");
  return isLoveSecretComplete(delivery?.groups, loveSecretGroupsForPlan(delivery?.groupPlanVersion, delivery?.adviceKey))
    && Array.isArray(doc?.llmMeta?.sections) && doc.llmMeta.sections.length > 0
    && Boolean(clean(assistant?.content));
}

async function confirmLoveSecretDelivery(userId, pending, settlement = null) {
  // 미완성 본문은 completed 로 넘기지 않는다 — 다시 이어 쓰거나 실패·환불로 종결한다.
  if (!isStuckDeliveryComplete(pending)) throw resultStorageUnavailable(pending?.id);
  try {
    // 늦은 이용권 차감이 한도·자격 사유로 거절돼도 만든 결과는 전달한다. 일시 장애는 delivery_pending 으로 재시도시킨다.
    // 접근 재확인이 이미 한도 거절로 정산(settlement)됐으면 차감을 다시 시도하지 않는다.
    let usageSettlement = settlement;
    if (!usageSettlement) try { await applyUsageOnce({ userId, sessionId: pending.id }); }
    catch (error) {
      usageSettlement = lateUsageSettlementFailure(error, { service: "love-secret-ai", sessionId: pending.id, accessType: pending.accessType });
      if (!usageSettlement) throw error;
    }
    const saved = await LoveSecretAiConsultation.findOneAndUpdate(
      { id: pending.id, userId: clean(userId), status: "delivery_pending", "llmMeta.delivery.lease": pending.llmMeta?.delivery?.lease },
      { $set: { status: "completed", ...usageSettlementSetFields(usageSettlement) } }, { new: true },
    ).lean();
    if (!saved) throw resultStorageUnavailable(pending.id);
    const confirmed = await LoveSecretAiConsultation.findOne({ id: pending.id, userId: clean(userId) }).lean();
    const contents = doc => JSON.stringify((doc?.messages || []).map(message => [message.role, message.content]));
    if (confirmed?.status !== "completed" || contents(confirmed) !== contents(pending)) throw resultStorageUnavailable(pending.id);
    return confirmed;
  } catch { throw resultStorageUnavailable(pending.id); }
}

async function handleStart(request, env, route = "/api/love-secret-ai/generate", ctx, recoveryAuth = null) {
  // 총예산의 기준점. 인증·DB 지연이 LLM 예산에 더해지는 게 아니라 흡수되도록 진입 즉시 찍는다.
  const requestStartedAt = Date.now();
  logLoveSecretAi("LLM Generate Start", safeLogPayload({ route, env }));
  let body = await readJson(request);
  body = { ...body, locale: toAiLocale(getAmbientAiLocale() || body?.locale) };
  if (body?.resumeSessionId) {
    const resumeAuth = recoveryAuth || await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
    if (!resumeAuth) return loginRequired();
    await connectDb(env);
    const saved = await LoveSecretAiConsultation.findOne({ id: clean(body.resumeSessionId), userId: clean(resumeAuth.userId) }).lean();
    if (!saved) return invalidInput("저장된 상담을 찾을 수 없습니다.", 404);
    if (nativeTossContext(request)) await nativeTossContext(request).assertStored(saved);
    else if (saved.accessSource === 'toss') return notFound();
    if (saved.status === "completed") return json(publicSession(saved));
    if (!saved.llmMeta?.delivery?.resumeBody) return invalidInput("원래 상담 요청으로 다시 시도해 주세요.", 409);
    body = { ...saved.llmMeta.delivery.resumeBody, idempotencyKey: saved.idempotencyKey, requestId: saved.idempotencyKey };
    delete body.accessToken;
    const headers = new Headers(request.headers);
    headers.delete("x-love-secret-ai-access-token");
    const native = nativeTossContext(request);
    request = new Request(request.url, { method: "POST", headers, body: JSON.stringify(body), signal: request.signal });
    if (native) bindNativeTossRequest(request, native);
  }
  const idempotencyKey = readIdempotencyKey(request, body);
  logLoveSecretAi("LLM Payload Received", safeLogPayload({ route, requestId: idempotencyKey, body, env }));
  const normalized = normalizeRequestBody(body);
  if (!normalized.ok) {
    logLoveSecretAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, validation: "failed", env, error: new Error(normalized.message) }), "warn");
    return invalidInput(normalized.message);
  }
  logLoveSecretAi("LLM Payload Validated", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "ok", env }));
  if (idempotencyKey.length < 12) return invalidInput("요청 정보가 누락되었습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.");

  const auth = recoveryAuth || await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  if (!nativeTossContext(request)) await assertPreparedGgulInput(env, { service: 'love-secret-ai', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash });

  await connectDb(env);
  const pricing = getPricing();
  logLoveSecretAi("LLM Access Check Start", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: "checking", env }));
  const access = await resolveStartAccess({ request, env, auth, body, normalized, pricing, idempotencyKey });
  if (!access.ok) {
    if (access.reason === "LOGIN_REQUIRED") return loginRequired();
    if (access.reason === "INVALID_INPUT") return invalidInput(access.message, 409);
    // 이용권으로 본문까지 만든 delivery_pending 상담은 재개 시점 한도 소진만으로 막지 않는다(환불·탈퇴·취소 증빙은 제외, fail-closed).
    const pending = nativeTossContext(request) ? null : await withMongoRetry(env, () => LoveSecretAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey }).lean());
    const settlement = pending && pending.accessSource !== "toss" && clean(pending.inputHash) === normalized.inputHash
      ? await lateAccessDenialSettlement({ fresh: access, doc: pending, userId: auth.userId, idempotencyKey, service: "love-secret-ai", models: { User, Payment, PaidExecutionRecord, PointHistory, MonthlyCreditLedger } })
      : null;
    if (!settlement || !isStuckDeliveryComplete(pending)) return paymentVerifyFailed();
    return json(publicSession(await confirmLoveSecretDelivery(auth.userId, pending, settlement)));
  }
  logLoveSecretAi("LLM Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env }));
  logLoveSecretAi("LLM Payment Guard Passed", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env }));

  const existing = await withMongoRetry(env, () => LoveSecretAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey }).lean());
  if (existing && nativeTossContext(request)) await nativeTossContext(request).assertStored(existing);
  else if (existing?.accessSource === 'toss') return notFound();
  if (existing && clean(existing.inputHash) !== normalized.inputHash) {
    return invalidInput("같은 요청 키로 다른 상담 정보를 사용할 수 없습니다.", 409);
  }
  if (existing?.status === "completed") return json(publicSession(existing));
  // 2026-11-19 R5: 다시 시도 가능 실패는 같은 키 재요청으로 새로 만들지 않는다. 다시 시도는 /retry 로만 연다(환불 창·표지 보존).
  if (existing?.status === "generation_failed" && existing.llmMeta?.retryable && !nativeTossContext(request)) {
    const retry = loveSecretRetryPayload(request, existing);
    return json({ ok: false, reason: "LLM_ERROR", message: retry.retry ? LLM_RETRY_MESSAGE : LLM_ERROR_MESSAGE, ...retry }, { status: 409 });
  }
  // 완성된 delivery_pending 만 전달 확정한다. 예전 축소 전달로 남은 미완성 문서는 아래에서 이어 쓴다(claim CAS 가 상태를 잡는다).
  if (existing?.status === "delivery_pending" && isStuckDeliveryComplete(existing)) {
    const confirmed = await confirmLoveSecretDelivery(auth.userId, existing);
    return json(publicSession(confirmed));
  }
  // 생성은 이 요청 안에서 끝난다. 엣지 컷 + 마진보다 오래된 "generating"은 진행 중이 아니라
  // 잘려 죽은 세션이므로 재시도를 막지 않는다(예전 360초 창은 4분간 재시도를 봉쇄했다).
  if (existing?.status === "generating" && Date.now() - new Date(existing.updatedAt || existing.createdAt).getTime() < ggulNativeLeaseMs(env, LOVE_SECRET_AI_GENERATING_FRESH_MS)) {
    return json({ ok: true, sessionId: existing.id, status: "generating", message: "연애 비책 상담을 준비하고 있습니다" }, { status: 202 });
  }
  // 결제 증빙 1건 = 상담 1건. 이용권은 정산 때 이번 키로 차감하므로 claim 할 ID 가 없다.
  if (!nativeTossContext(request)) {
    const evidenceClaim = await claimRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds: access.claimEvidenceIds, featureKey: FEATURE_KEY });
    if (!evidenceClaim.ok) return json(evidenceClaimErrorBody(evidenceClaim), { status: evidenceClaim.status });
  }

  let sajuResult;
  // 3판은 승인 판정을 고정한 새 세션에만 준다. 이어 쓰는 세션은 시작한 계획으로 끝난다.
  const counselPlan = !existing && sajuAuthorityOn(env) && signatureCounselOn(env);
  // 4판(사주 + 자미두수)은 3판 조건 위에서만 연다. 끄면 새 세션이 3판으로 시작한다.
  const dualPlan = counselPlan && loveSecretDualOn(env);
  // 5판(궁합 부 8부 34장)은 4판 조건 위에서만 연다. 끄면 새 세션이 4판으로 시작한다.
  const compatPlan = dualPlan && loveSecretCompatOn(env);
  try {
    logLoveSecretAi("Fortune Data Start", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env }));
    sajuResult = existing?.sajuResult ? readRepresentativeFacts(existing.sajuResult, 'love-secret') : calculateLoveSecretAiSaju(normalized, { authorityEnabled: !existing && sajuAuthorityOn(env), counselWording: counselPlan, ziwei: dualPlan, env });
    // A new seed pins the shared facts once; already pinned retries keep their original grounding text.
    if (!sajuResult.consumerFactIdentity) sajuResult.facts = buildLoveSecretGroundingFacts(sajuResult);
    if (!existing) sajuResult = pinRepresentativeFacts(sajuResult, env, 'love-secret');
    logLoveSecretAi("Fortune Data Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env }));
  } catch (error) {
    const restored = await restoreBillingGateAccessOnFailure({ env, userId: auth.userId, access, idempotencyKey, pricing, error }).catch((restoreError) => ({ restored: false, error: clean(restoreError?.message || restoreError, 300) }));
    // 저장된 근거 고정값 불일치는 다시 해도 같은 결과다. 결제는 위에서 되돌리고 409 로 알린다.
    if (error?.message === 'REPRESENTATIVE_FACTS_MISMATCH') return json({ ok: false, reason: error.message, refunded: Boolean(restored?.restored || restored?.refunded) }, { status: 409 });
    logLoveSecretAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "fortune_data_failed", access: access.accessType, env, error }), "error");
    logLoveSecretAi("LLM Refund Or Restore", {
      ...safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env }),
      restored,
    }, restored?.restored || restored?.refunded ? "info" : "warn");
    return calculationFailed();
  }

  const sessionId = existing?.id || `lsai_${clean(auth.userId).slice(-8)}_${Date.now().toString(36)}_${randomToken(8)}`;
  const now = new Date();
  const attemptId = clean(
    body?.attemptId
      || body?.paidAttemptId
      || objectOf(body?.payment)?.attemptId
      || objectOf(body?.accessGrant)?.attemptId
      || objectOf(body?.consume)?.attemptId,
    180,
  );
  const seed = {
    id: sessionId,
    userId: clean(auth.userId),
    accessSource: nativeTossContext(request) ? 'toss' : existing?.accessSource || '',
    attemptId,
    myInfo: normalized.input.myInfo,
    partnerInfo: normalized.input.partnerInfo || null,
    relationshipStatus: normalized.input.relationshipStatus,
    topic: normalized.input.topic,
    userQuestion: normalized.input.userQuestion || "",
    sajuResult,
    accessType: access.accessType,
    paymentId: clean(access.paymentId, 160),
    keywords: [],
    strategy: "",
    messages: existing?.messages || [],
    idempotencyKey,
    inputHash: normalized.inputHash,
    status: "generating",
    generationError: null,
    llmMeta: {
      ...(existing?.llmMeta || {}),
      delivery: {
        ...(existing?.llmMeta?.delivery || {}),
        lease: globalThis.crypto.randomUUID(),
        resumeBody: existing?.llmMeta?.delivery?.resumeBody || { ...body, accessToken: undefined, paymentId: body.paymentId || access.paymentId },
        groups: existing?.llmMeta?.delivery?.groups || [],
        attempts: existing?.llmMeta?.delivery?.attempts || {},
        // 그룹 계획 버전. 이어 쓰는 예전 세션(버전 없음)은 V1 6개 그룹으로 끝까지 간다.
        groupPlanVersion: existing ? (Number(existing?.llmMeta?.delivery?.groupPlanVersion) || 1) : compatPlan ? LOVE_SECRET_COMPAT_PLAN_VERSION : dualPlan ? LOVE_SECRET_DUAL_PLAN_VERSION : counselPlan ? LOVE_SECRET_COUNSEL_PLAN_VERSION : LOVE_SECRET_AI_GROUP_PLAN_VERSION,
        ...(!existing && { adviceKey: loveAdviceKey(normalized.input) }),
        // 생성 도중 플래그가 바뀌어도 부마다 문체가 섞이지 않게 시작 시점 값을 고정한다.
        answerVoice: pinAnswerVoice(existing?.llmMeta?.delivery, env),
        // Trait-First: 새 세션만 생성 시작 때 고정. 키 없는 기존 세션은 끝까지 OFF.
        ...loveSecretTraitPin(existing, env),
      },
    },
  };

  if (existing) {
    const claimed = await LoveSecretAiConsultation.findOneAndUpdate(
      { id: existing.id, userId: clean(auth.userId), status: existing.status, updatedAt: existing.updatedAt },
      { $set: { ...seed, updatedAt: now } },
      { new: true },
    ).lean();
    if (!claimed) return json({ ok: true, sessionId, status: "generating", retryable: true }, { status: 202 });
  } else {
    try {
      await LoveSecretAiConsultation.create(seed);
    } catch (error) {
      if (error?.code === 11000) {
        const duplicate = await LoveSecretAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey }).lean();
        if (duplicate && nativeTossContext(request)) await nativeTossContext(request).assertStored(duplicate);
        else if (duplicate?.accessSource === 'toss') return notFound();
        if (duplicate?.status === "completed") return json(publicSession(duplicate));
        return json({ ok: true, sessionId: duplicate?.id || sessionId, status: "generating", message: "연애 비책 상담을 준비하고 있습니다" }, { status: 202 });
      }
      throw error;
    }
  }

  if (await deferStoredGgulDelivery(env, 'love-secret-ai', auth.userId, sessionId, access.accessType)) {
    await withMongoRetry(env, () => LoveSecretAiConsultation.updateOne({ id: sessionId, userId: clean(auth.userId), 'llmMeta.delivery.lease': seed.llmMeta.delivery.lease }, { $set: { status: 'partial', 'llmMeta.delivery.lease': '' } }), { retries: 0 });
    return json({ ...publicSession(seed), status: 'partial', retryable: true }, { status: 202 });
  }

  // 결제/이용권 확인·"생성중" 문서 기록이 끝난 이 시점에 즉시 202를 돌려주고, LLM 생성은 백그라운드(waitUntil)에서 완주한다.
  // 클라는 /result 폴링으로 수렴한다(ziwei·찻집과 동일). 실패 시 환불·generation_failed 기록은 아래 catch가 백그라운드에서도 수행한다.
  const runGeneration = async () => {
  try {
    const logContext = safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env });
    const generated = await runWithAiLocale(storedAiLocale(seed), () => generateFirstConsultation(env, normalized.input, sajuResult, logContext, {
      deadlineAt: requestStartedAt + ggulNativeBudgetMs(LOVE_SECRET_AI_LLM_DEADLINE_MS),
      savedGroups: seed.llmMeta.delivery.groups,
      groups: loveSecretGroupsForPlan(seed.llmMeta.delivery.groupPlanVersion, seed.llmMeta.delivery.adviceKey),
      attempts: seed.llmMeta.delivery.attempts,
      answerVoice: seed.llmMeta.delivery.answerVoice,
      traitFirst: seed.llmMeta.delivery.traitFirst ?? null,
      traitSeed: `${clean(auth.userId)}|love-secret-ai`,
      onReserve: async (key) => {
        const attempts = seed.llmMeta.delivery.attempts;
        if ((attempts[key] || 0) >= LOVE_SECRET_AI_GROUP_HARD_CAP) throw Object.assign(new Error("보완 호출 한도에 도달했습니다."), { code: "LLM_GENERATION_FAILED" });
        attempts[key] = (attempts[key] || 0) + 1;
        await saveLoveSecretCheckpoint(auth.userId, sessionId, seed.llmMeta.delivery);
      },
      onCheckpoint: async (row) => {
        const groups = seed.llmMeta.delivery.groups;
        const index = groups.findIndex(item => item.key === row.key);
        if (index < 0) groups.push(row);
        else if (row.ok || !groups[index].ok) groups[index] = row;
        await saveLoveSecretCheckpoint(auth.userId, sessionId, seed.llmMeta.delivery);
      },
    }));
    const completed = await LoveSecretAiConsultation.findOneAndUpdate(
      { id: sessionId, userId: clean(auth.userId), status: "generating", "llmMeta.delivery.lease": seed.llmMeta.delivery.lease },
      {
        $set: {
          status: generated.complete ? "delivery_pending" : "partial",
          degraded: Boolean(generated.degraded),
          keywords: generated.keywords,
          strategy: generated.strategy,
          messages: [
            {
              role: "user",
              content: normalized.input.userQuestion || `${normalized.input.relationshipStatus} · ${normalized.input.topic}`,
              createdAt: now,
            },
            { role: "assistant", content: generated.answer, createdAt: new Date() },
          ],
          llmMeta: {
            delivery: seed.llmMeta.delivery,
            provider: generated.provider,
            model: generated.model,
            completedAt: new Date().toISOString(),
            sections: generated.sections,
            reading: generated.reading,
            // sections 와 같으면 중복 저장하지 않는다(문서당 ~36KB 절약, 클라이언트가 폴백한다).
            pdfSections: generated.pdfSections,
            finalLine: generated.finalLine,
            degraded: Boolean(generated.degraded),
            groupStatus: generated.groupStatus,
            totalChars: generated.totalChars,
            residualIssues: generated.residualIssues,
            // 다시 시도로 완성된 상담도 환불 창 기록(재개 횟수 등)을 남긴다.
            ...(seed.llmMeta.retryable ? { retryable: seed.llmMeta.retryable } : {}),
          },
          generationError: null,
        },
      },
      { new: true },
    ).lean().catch(() => { throw resultStorageUnavailable(sessionId); });
    if (!completed) throw resultStorageUnavailable(sessionId);
    const finalAccess = await resolveStartAccess({ request, env, auth, body, normalized, pricing, idempotencyKey })
      .catch(() => { throw resultStorageUnavailable(sessionId); });
    // 이용권으로 여섯 묶음을 다 만든 뒤의 재확인이 한도·자격 사유로 거절되면 결과는 전달하고 미차감을 표시한다(증빙 확인은 공용 판정).
    const finalSettlement = finalAccess.ok || !generated.complete || nativeTossContext(request) ? null
      : await lateAccessDenialSettlement({ fresh: finalAccess, doc: completed, userId: auth.userId, idempotencyKey, service: "love-secret-ai", models: { User, Payment, PaidExecutionRecord, PointHistory, MonthlyCreditLedger } });
    if (!finalAccess.ok && !finalSettlement) return paymentVerifyFailed();
    const finalDoc = generated.complete
      ? await confirmLoveSecretDelivery(auth.userId, completed, finalSettlement)
      : await LoveSecretAiConsultation.findOne({ id: sessionId, userId: clean(auth.userId) }).lean().catch(() => { throw resultStorageUnavailable(sessionId); });
    if (!finalDoc || finalDoc.status !== (generated.complete ? "completed" : "partial")) throw resultStorageUnavailable(sessionId);
    logLoveSecretAi("LLM Generate Success", {
      ...logContext,
      providerReason: generated.provider || generated.model || "real_llm_success",
      provider: generated.provider,
      model: generated.model,
    });
    return json(publicSession(finalDoc), { status: generated.complete ? 200 : 202 });
  } catch (error) {
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    logLoveSecretAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env, error }), "error");
    const owned = await LoveSecretAiConsultation.findOne({ id: sessionId, userId: clean(auth.userId), status: "generating", "llmMeta.delivery.lease": seed.llmMeta.delivery.lease }).lean();
    if (!owned) return json(resultStorageFailurePayload(resultStorageUnavailable(sessionId)), { status: 503 });
    // 2026-11-19 R5 다시 시도 우선: 웹 결제 건은 바로 환불하지 않고 창(생성 + 7일) 안에서 무료 다시 시도를 연다.
    // 표시를 못 남기면 아래 기존 즉시 환불로 간다(fail-closed: 고객이 결과도 환불도 못 받는 상태를 만들지 않는다).
    const retryable = loveSecretRetryMeta(request, owned, error);
    if (retryable) {
      const kept = await LoveSecretAiConsultation.updateOne(
        { id: sessionId, userId: clean(auth.userId), status: "generating", "llmMeta.delivery.lease": seed.llmMeta.delivery.lease },
        { $set: {
          status: "generation_failed",
          generationError: { code: clean(error?.code || "LLM_GENERATION_FAILED", 80), message: clean(error?.message || error, 500), at: new Date().toISOString() },
          "llmMeta.retryable": retryable,
        } },
      ).catch((markError) => ({ markError }));
      if (!kept?.markError && Number(kept?.modifiedCount ?? kept?.matchedCount ?? 0) > 0) {
        logLoveSecretAi("LLM Failure Retryable", { ...safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env }), sessionId });
        const failed = { ...owned, status: "generation_failed", llmMeta: { ...(owned.llmMeta || {}), retryable } };
        return json({ ok: false, reason: "LLM_ERROR", message: LLM_RETRY_MESSAGE, ...loveSecretRetryPayload(request, failed) }, { status: 503 });
      }
    }
    const restored = await restoreBillingGateAccessOnFailure({ env, userId: auth.userId, access, idempotencyKey, pricing, error }).catch((restoreError) => ({ restored: false, error: clean(restoreError?.message || restoreError, 300) }));
    logLoveSecretAi("LLM Refund Or Restore", {
      ...safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env }),
      restored,
    }, restored?.restored || restored?.refunded ? "info" : "warn");
    const marked = await LoveSecretAiConsultation.updateOne(
      { id: sessionId, userId: clean(auth.userId), status: "generating", "llmMeta.delivery.lease": seed.llmMeta.delivery.lease },
      {
        $set: {
          status: "generation_failed",
          generationError: {
            code: clean(error?.code || "LLM_GENERATION_FAILED", 80),
            message: clean(error?.message || error, 500),
            at: new Date().toISOString(),
          },
        },
      },
    ).catch((markError) => ({ markError }));
    // 실패 표시를 못 남기면 문서가 "generating" 으로 남는다. 조용히 넘기지 않고 남긴다 — 환불된 상담의 재시작은
    // resolveStartAccess 의 환불 증빙(카드 취소·월정석/코인 환급 표식)이 막고, 이용권은 되돌린 뒤 다시 차감된다.
    if (marked?.markError || Number(marked?.matchedCount) === 0) {
      logLoveSecretAi("LLM Failure Mark Failed", {
        ...safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: access.accessType, env }),
        sessionId,
        restored: Boolean(restored?.restored || restored?.refunded),
        error: clean(marked?.markError?.message || "generation_failed mark matched no document", 300),
      }, "error");
    }
    return json({ ok: false, reason: "LLM_ERROR", message: LLM_ERROR_MESSAGE }, { status: 503 });
  }
  };

  // 동기 생성: 요청 안에서 완결해 완료 결과를 바로 반환한다. waitUntil 백그라운드+/result 폴링은 공유 DB 연결을
  // 여러 요청이 재사용하게 만들어 Cloudflare Workers 요청 간 I/O 격리로 결과가 고착되던 문제가 있어 쓰지 않는다(네오와 동일).
  return await runGeneration();
}

async function handleResult(request, env, pathId = "") {
  const url = new URL(request.url);
  const readIds = (rawIds) => [...new Set(rawIds.map((item) => {
    try {
      return clean(decodeURIComponent(item || ""), 180);
    } catch (_) {
      return clean(item, 180);
    }
  }).filter(Boolean))];
  // 요청 키·세션 id 가 오면 그것으로만 찾는다. 결제 시도 id(attemptId)는 브라우저에 120분 남아
  // 지난 구매의 것이 새 구매 조회에 함께 실려 오므로, 섞어 찾으면 새 상담 대신 지난 결과가 열린다.
  const sessionIds = readIds([pathId, url.searchParams.get("sessionId"), url.searchParams.get("id")]);
  const requestIds = readIds([url.searchParams.get("requestId"), url.searchParams.get("idempotencyKey")]);
  const specificIds = [...new Set([...sessionIds, ...requestIds])];
  const ids = specificIds.length ? specificIds : readIds([url.searchParams.get("attemptId")]);

  // 폴링은 이미 인가된 세션의 결과 조회다. 인증 판정에서 일시적 DB 장애가 나면 하드 503으로 끊지 말고
  // 재시도 가능하다는 신호를 실어 보내 클라가 폴링을 이어가게 한다(nakshatra/neo와 동일한 완충).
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
  if (!auth) return loginRequired();

  await connectDb(env);
  const or = [];
  ids.forEach((id) => {
    or.push({ id }, { idempotencyKey: id });
    if (!specificIds.length) or.push({ attemptId: id });
  });
  let consultation = await LoveSecretAiConsultation.findOne({
    userId: clean(auth.userId),
    ...(or.length ? { $or: or } : {}),
  }).sort({ createdAt: -1 }).lean();
  if (!consultation) {
    // 새 요청 키의 상담은 결제가 끝나야 만들어진다. 먼저 열린 대기 창이 오류 대신 기다리도록 202 로 답한다.
    if (requestIds.length && !sessionIds.length) {
      return json({ ok: true, status: "awaiting_start", requestId: requestIds[0], message: "결제가 끝나면 상담을 시작합니다." }, { status: 202 });
    }
    return json({ ok: false, reason: "RESULT_NOT_FOUND", message: "저장된 연애 비책 상담 결과를 찾을 수 없습니다." }, { status: 404 });
  }
  if (nativeTossContext(request)) await nativeTossContext(request).assertStored(consultation);
  else if (consultation.accessSource === 'toss') return notFound();
  if (consultation.status !== "completed" && consultation.llmMeta?.delivery?.resumeBody) {
    const originalBody = consultation.llmMeta.delivery.resumeBody;
    const access = await resolveStartAccess({ request, env, auth, body: originalBody, normalized: normalizeRequestBody(originalBody), pricing: getPricing(), idempotencyKey: consultation.idempotencyKey });
    if (!access.ok) return paymentVerifyFailed();
  }
  if (consultation.status === "delivery_pending") return json({ ...resultStorageFailurePayload(resultStorageUnavailable(consultation.id)), sessionId: consultation.id, requestId: consultation.idempotencyKey, status: "delivery_pending" }, { status: 503 });
  if (consultation.status === "partial") return json(publicSession(consultation), { status: 202 });
  if (consultation.status === "generating") {
    return json({
      ...publicSession(consultation),
      ok: true,
      sessionId: clean(consultation.id),
      attemptId: clean(consultation.attemptId, 180),
      requestId: clean(consultation.idempotencyKey, 180),
      status: Date.now() - new Date(consultation.updatedAt || consultation.createdAt).getTime() >= LOVE_SECRET_AI_GENERATING_FRESH_MS ? "partial" : "generating",
      message: "두 사람의 마음의 온도를 읽고 있습니다.",
    }, { status: 202 });
  }
  if (consultation.status === "generation_failed") {
    const retry = loveSecretRetryPayload(request, consultation);
    return json({
      ok: false,
      sessionId: clean(consultation.id),
      status: "generation_failed",
      reason: "LLM_ERROR",
      message: retry.retry ? LLM_RETRY_MESSAGE : LLM_ERROR_MESSAGE,
      ...retry,
    }, { status: 503 });
  }

  if (!nativeTossContext(request) && await isStoredPaidResultRevoked(auth.userId, FEATURE_KEY, consultation)) {
    return json({ ok: false, reason: "PAYMENT_REVOKED", retryable: false }, { status: 403 });
  }

  consultation = await recoverSavedExpertFollowUps({ auth, consultation, featureKey: FEATURE_KEY, model: LoveSecretAiConsultation, ...(nativeTossContext(request) ? { verifyAccess: () => nativeTossContext(request).assertStored(consultation) } : {}) });

  const payload = publicSession(consultation);
  const assistantContent = payload.messages.find((message) => message.role === "assistant")?.content || "";
  if (!assistantContent.trim() && !payload.sections.length) {
    return json({ ok: false, reason: "RESULT_EMPTY", message: LLM_ERROR_MESSAGE }, { status: 409 });
  }
  return json(payload);
}

async function handleMessage(request, env) {
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId || body?.consultationId, 120);
  const message = clean(body?.message || body?.question, 1200);
  if (!sessionId) return invalidInput("상담 세션을 찾을 수 없습니다.", 404);
  if (message.length < 2) return invalidInput("추가 질문을 입력해 주세요.");

  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();

  await connectDb(env);
  const consultation = await LoveSecretAiConsultation.findOne({
    id: sessionId,
    userId: clean(auth.userId),
    status: "completed",
  }).lean();
  if (!consultation) return invalidInput("상담 세션을 찾을 수 없습니다.", 404);
  const native = nativeTossContext(request);
  if (native) await native.assertStored(consultation);
  else if (consultation.accessSource === 'toss') return notFound();

  return await deliverExpertFollowUp({ request, env, auth, consultation: native ? {...consultation, accessSource:'toss'} : consultation, message, featureKey: FEATURE_KEY, model: LoveSecretAiConsultation, generate: (original, question) => generateFollowUp(env, original, question), render: publicSession, ...(native ? { verifyAccess: () => native.assertStored(consultation) } : {}) });
}

// 2026-11-19 R5 다시 시도 우선(사용자 승인 "다시 시도 먼저", 환불 시각 = 결제(생성 시작) + 7일).
// Toss 네이티브와 계산 실패(handleStart 의 calculationFailed 경로)는 기존 즉시 환불을 유지한다.
// 창이 지났거나 환불이 시작됐으면 retryableFailureMeta 가 null 이라 기존 즉시 환불로 간다(fail-closed).
function loveSecretRetryMeta(request, doc, error) {
  if (nativeTossContext(request) || doc?.accessSource === "toss") return null;
  return retryableFailureMeta(doc || {}, Date.now(), clean(error?.code || "LLM_GENERATION_FAILED", 40));
}
// 응답용 다시 시도 상태. 최상위 retryable 은 클라이언트에서 "자동으로 계속 조회"라는 뜻이라 쓰지 않는다.
function loveSecretRetryPayload(request, doc) {
  if (nativeTossContext(request) || doc?.accessSource === "toss") return {};
  const state = publicRetryState(doc, Date.now());
  const sessionId = String(doc?.id || "");
  return state ? { sessionId, refunded: false, retry: { available: true, refundAt: state.refundAt, sessionId } } : {};
}
// 다시 시도는 상한을 다 쓴 묶음만 시도 수를 새로 연다. 완성된 묶음·분량 보완 기록(length:*)은 그대로 둔다.
export function loveSecretRetryReset(fresh) {
  const attempts = { ...(fresh?.llmMeta?.delivery?.attempts || {}) };
  for (const [key, value] of Object.entries(attempts)) {
    if (key.includes(":") || Number(value || 0) < LOVE_SECRET_AI_GROUP_HARD_CAP) continue;
    attempts[key] = 0;
  }
  return { "llmMeta.delivery.attempts": attempts };
}

// 다시 시도(무료): 같은 소유자의 다시 시도 가능 실패만 이어쓰기(partial)로 되돌리고 기존 재개 경로(resumeSessionId)로 돈다.
// 새 결제·차감을 하지 않는다 — 재개 경로가 같은 멱등 키로 기존 접근을 재확인하고, 차감은 전달 때 한 번뿐이다.
async function handleRetry(request, env, ctx) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  if (nativeTossContext(request)) return json({ ok: false, reason: "RETRY_NOT_AVAILABLE", message: LLM_ERROR_MESSAGE }, { status: 409 });
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId || body?.resultId, 120);
  if (!sessionId) return invalidInput("상담 세션을 찾을 수 없습니다.", 404);
  await connectDb(env);
  const owner = { id: sessionId, userId: clean(auth.userId) };
  const stored = await LoveSecretAiConsultation.findOne(owner).lean();
  if (!stored || stored.accessSource === "toss") return notFound();
  const reopened = await reopenRetryableConsultation(LoveSecretAiConsultation, owner, Date.now(), { reset: loveSecretRetryReset });
  if (!reopened.ok && reopened.reason !== "CONFLICT") {
    const latest = await LoveSecretAiConsultation.findOne(owner).lean().catch(() => null);
    if (!latest) return notFound();
    if (latest.status === "completed") return json(publicSession(latest));
    return json({ ok: false, reason: reopened.reason, message: LLM_ERROR_MESSAGE, ...loveSecretRetryPayload(request, latest) }, { status: 409 });
  }
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  return handleStart(new Request(request.url, { method: "POST", headers, body: JSON.stringify({ resumeSessionId: sessionId }) }), env, "/api/love-secret-ai/retry", ctx);
}

// 고객 환불 요청: 다시 시도 가능 실패를 환불 대상으로 넘기고 바로 정산을 시도한다(실패해도 복구 크론이 이어 정산).
async function handleRefundRequest(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  if (nativeTossContext(request)) return json({ ok: false, reason: "REFUND_REQUEST_NOT_AVAILABLE" }, { status: 409 });
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId || body?.resultId, 120);
  if (!sessionId) return invalidInput("상담 세션을 찾을 수 없습니다.", 404);
  await connectDb(env);
  const owner = { id: sessionId, userId: clean(auth.userId) };
  const stored = await LoveSecretAiConsultation.findOne(owner).lean();
  if (!stored || stored.accessSource === "toss") return notFound();
  const marked = await markRetryableRefundDue(LoveSecretAiConsultation, owner, Date.now(), "CUSTOMER_REQUEST");
  if (!marked.ok) return json({ ok: false, reason: marked.reason || "NOT_RETRYABLE" }, { status: 409 });
  let refundStatus = "pending";
  try { refundStatus = (await settleLoveSecretRetryRefund(env, owner)).refundStatus; }
  catch (error) { console.error("[love-secret-ai] retry refund failed", { message: clean(error?.message || error, 300) }); }
  return json({ ok: true, sessionId, refunded: refundStatus === "refunded", refundStatus });
}

// Trait-First 판 핀. 새 세션만 시작 때 정하고, 이어 쓰는 세션은 저장된 판('v1'·'v2')을 그대로 쓴다. 키 없는 기존 세션은 끝까지 OFF.
// 🔴 예전에는 이어 쓸 때 저장값이 무엇이든 1판 값(TRAIT_FIRST_META)을 다시 써서, 2판으로 시작한 세션이 1판으로 바뀌었다(2026-12-17 2-5b).
export function loveSecretTraitPin(existing, env) {
  const pin = existing ? pinTraitFirst(existing.llmMeta?.delivery ?? {}, env) : selectTraitFirst(env);
  return pin ? { traitFirst: pin } : {};
}

export async function handleLoveSecretAiRoutes(request, env = {}, ctx) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/love-secret-ai");
  logLoveSecretAi("Route Matched", safeLogPayload({ route: `/api/love-secret-ai${path}`, env }));

  try {
    if (method === "GET" && path === "/result") return await handleResult(request, env);
    if (method === "GET" && path.startsWith("/result/")) return await handleResult(request, env, path.slice("/result/".length));
    if (method === "POST" && (path === "/prepare" || path === "/ensure-access")) {
      return await handleEnsureAccess(request, env, path === "/prepare" ? "/api/love-secret-ai/prepare" : "/api/love-secret-ai/ensure-access");
    }
    if (method === "POST" && (path === "/generate" || path === "/start")) {
      return await handleStart(request, env, path === "/generate" ? "/api/love-secret-ai/generate" : "/api/love-secret-ai/start", ctx);
    }
    if (method === "POST" && path === "/message") return await handleMessage(request, env);
    if (method === "POST" && path === "/retry") return await handleRetry(request, env, ctx);
    if (method === "POST" && path === "/refund-request") return await handleRefundRequest(request, env);
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    console.error("[love-secret-ai]", clean(error?.code || error?.message || error, 500));
    if (nativeTossContext(request) && error?.status) return json({ok:false,reason:error.code||'RESULT_NOT_AVAILABLE'},{status:error.status});
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    // 풀 초기화 버스트/인증 조회 중 일시 DB 장애는 재시도 신호와 함께 503으로 — 하드 500 방지.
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

export const __loveSecretAiTestUtils = {
  FEATURE_KEY,
  SERVICE_KEY,
  normalizeRequestBody,
  getPricing,
  isStuckDeliveryComplete,
};

const LOVE_SECRET_STUCK_STATUSES = ["generating", "partial", "delivery_pending"];

// 정체 확정(S16): 복구 크론이 진전 없는 상담을 이어쓰기 대신 끝낸다. 본문은 응답·로그에 내지 않는다.
// 완성된 delivery_pending 은 정상 완료 경로(confirmLoveSecretDelivery)로 전달하고, 나머지는 generation_failed 로
// 확정한 뒤 handleStart 실패 경로와 같은 환불(restoreBillingGateAccessOnFailure, 같은 멱등 키)을 돌린다.
export async function settleStuckDelivery(env, { doc, now = Date.now(), model = LoveSecretAiConsultation } = {}) {
  const sessionId = clean(doc?.id, 120);
  const userId = clean(doc?.userId);
  if (!sessionId || !userId || !model) return { outcome: "unsupported" };
  const owner = { id: sessionId, userId };
  const fresh = await model.findOne(owner).lean();
  if (!fresh || !LOVE_SECRET_STUCK_STATUSES.includes(fresh.status)) return { outcome: "progressed" };
  const updatedAt = new Date(fresh.updatedAt || fresh.createdAt || 0).getTime();
  if (fresh.status === "generating" && now - updatedAt < STUCK_LIVE_LEASE_MS) return { outcome: "leased" };
  const stalls = Number(fresh.deliveryWatch?.stalls || doc?.deliveryWatch?.stalls || 0);
  const at = new Date(now).toISOString();

  if (fresh.status === "delivery_pending" && isStuckDeliveryComplete(fresh)) {
    let outcome = "completed";
    try { await confirmLoveSecretDelivery(userId, fresh); }
    catch {
      // 차감이 계속 막히면 만든 결과는 전달하고 미차감을 표시한다(공용 설정자의 rescued 와 같은 표식).
      try {
        await confirmLoveSecretDelivery(userId, fresh, { usageSettlement: "failed", usageSettlementReason: "DELIVERY_STUCK", usageSettlementFailedAt: at });
        outcome = "rescued";
      } catch { return { outcome: "progressed" }; }
    }
    logStuckSettled({ service: "love-secret-ai", sessionId, outcome, stalls });
    return { outcome };
  }

  // 환불에 쓸 접근 정보는 실패 표시 전에 저장된 원래 요청으로 다시 푼다(표시·환불 뒤엔 회수 증빙이 접근을 막는다).
  const pricing = getPricing();
  const idempotencyKey = clean(fresh.idempotencyKey, 180);
  const { access, resolved } = await storedLoveSecretRefundAccess(env, fresh);
  const cas = { ...owner, status: fresh.status, updatedAt: fresh.updatedAt };
  const generationError = { code: "DELIVERY_STUCK", message: "recovery made no progress", at };

  // 2026-11-19 R5: 웹 결제 건은 창(생성 + 7일) 안이면 환불하지 않고 다시 시도 가능으로 둔다.
  // 접근이 다시 풀리지 않는 건(환불·탈퇴·회수)과 네이티브는 기존 확정·환불로 간다(fail-closed).
  const retryable = fresh.accessSource !== "toss" && resolved ? retryableFailureMeta(fresh, now, "DELIVERY_STUCK") : null;
  if (retryable) {
    const kept = await model.updateOne(cas, { $set: { status: "generation_failed", generationError, "llmMeta.retryable": retryable } });
    if (!Number(kept?.modifiedCount ?? kept?.matchedCount ?? 0)) return { outcome: "progressed" };
    logStuckSettled({ service: "love-secret-ai", sessionId, outcome: "retryable", stalls });
    return { outcome: "retryable", refundAt: retryable.refundAt.toISOString() };
  }
  // 다시 시도 표지가 있던 건(창 만료)은 여기서 바로 환불하므로 창 만료 정산(settleDueLoveSecretRetryRefunds)이 다시 고르지 않게 표시한다.
  const closeRetry = fresh.llmMeta?.retryable ? { "llmMeta.refundEligibleAt": at, "llmMeta.retryable.refundSettledAt": at,
    "llmMeta.retryable.refundReason": "RETRY_WINDOW_EXPIRED" } : {};

  // updatedAt CAS: 그 사이 브라우저·다른 워커가 저장한 진전이 있으면 확정하지 않는다.
  const marked = await model.updateOne(cas, { $set: { status: "generation_failed", generationError, ...closeRetry } });
  if (!Number(marked?.modifiedCount ?? marked?.matchedCount ?? 0)) return { outcome: "progressed" };
  const error = Object.assign(new Error("love secret delivery stuck"), { code: "DELIVERY_STUCK" });
  const restored = await restoreBillingGateAccessOnFailure({ env, userId, access, idempotencyKey, pricing, error })
    .catch(() => ({ restored: false, refundFailed: true }));
  const refundStatus = restored?.restored || restored?.refunded ? "refunded" : restored?.refundFailed ? "failed" : "pending";
  logStuckSettled({ service: "love-secret-ai", sessionId, outcome: "generation_failed", refundStatus, stalls });
  return { outcome: "generation_failed", refundStatus };
}

// 저장된 상담의 환불용 접근: 저장값을 기본으로 두고, 원래 요청으로 다시 풀리면 그 결과를 쓴다(resolved 로 알린다).
async function storedLoveSecretRefundAccess(env, fresh) {
  const userId = clean(fresh?.userId);
  const idempotencyKey = clean(fresh?.idempotencyKey, 180);
  const stored = { ok: true, accessType: clean(fresh?.accessType), paymentId: clean(fresh?.paymentId, 160),
    accessSource: fresh?.accessSource === "toss" ? "toss"
      : fresh?.accessType === "pass" ? "billing_gate_pass"
        : fresh?.accessType === "subscription" ? "billing_gate_membership_credit"
          : fresh?.accessType === "paid" ? "billing_gate_paid" : clean(fresh?.accessSource) };
  const resumeBody = fresh?.llmMeta?.delivery?.resumeBody;
  if (fresh?.accessSource !== "toss" && resumeBody) {
    const body = { ...resumeBody, accessToken: undefined, idempotencyKey, requestId: idempotencyKey };
    const request = new Request("https://internal.invalid/api/love-secret-ai/settle", { method: "POST", headers: { "content-type": "application/json" } });
    const resolved = await resolveStartAccess({ request, env, auth: { userId }, body, normalized: normalizeRequestBody(body), pricing: getPricing(), idempotencyKey }).catch(() => null);
    if (resolved?.ok) return { access: resolved, resolved: true };
  }
  return { access: stored, resolved: false };
}

// 다시 시도 가능 실패의 환불 1건(고객 요청·창 만료 공용). refundEligibleAt 이 붙은 건만, 정산 표시 전까지만 처리한다.
// 환불은 같은 멱등 키로 멱등이다(restoreBillingGateAccessOnFailure). 카드 환불이 실패하면 표시하지 않아 다음 크론이 다시 시도한다.
async function settleLoveSecretRetryRefund(env, { id, userId }, model = LoveSecretAiConsultation, now = Date.now()) {
  const owner = { id: clean(id, 120), userId: clean(userId) };
  const fresh = await model.findOne(owner).lean();
  const meta = fresh?.llmMeta;
  if (!fresh || fresh.status !== "generation_failed" || !meta?.retryable || !meta.refundEligibleAt || fresh.accessSource === "toss") return { refundStatus: "skipped" };
  if (meta.retryable.refundSettledAt) return { refundStatus: clean(meta.retryable.refundStatus) || "requested" };
  const { access } = await storedLoveSecretRefundAccess(env, fresh);
  const error = Object.assign(new Error("retry closed without delivery"), { code: clean(meta.retryable.refundReason || "RETRY_REFUND", 80) });
  const restored = await restoreBillingGateAccessOnFailure({ env, userId: owner.userId, access, idempotencyKey: clean(fresh.idempotencyKey, 180), pricing: getPricing(), error })
    .catch(() => ({ restored: false, refundFailed: true }));
  let refundStatus = "requested";
  if (restored?.restored || restored?.refunded) refundStatus = "refunded";
  else if (restored?.refundFailed) refundStatus = "failed";
  else if (access.accessType === "admin") refundStatus = "not_required";
  if (refundStatus === "failed") return { refundStatus };
  await model.updateOne({ ...owner, status: "generation_failed" }, { $set: {
    "llmMeta.retryable.refundSettledAt": new Date(now).toISOString(), "llmMeta.retryable.refundStatus": refundStatus } });
  logStuckSettled({ service: "love-secret-ai", sessionId: owner.id, outcome: "retry_refund", refundStatus });
  return { refundStatus };
}

// 복구 크론(공용 환불 정산 뒤): 창이 지난 다시 시도 가능 건을 닫고, 환불 대상으로 넘어간 건을 한 번씩 정산한다.
// 연애 비책은 lockedAt 대신 delivery.lease + updatedAt 으로 생성 중을 표시하므로 isLive 로 살아 있는 생성을 제외한다.
export async function settleDueLoveSecretRetryRefunds(env, { now = Date.now(), model = LoveSecretAiConsultation, limit = 5 } = {}) {
  await connectDb(env);
  const outcomes = [];
  const isLive = (doc, at) => doc.status === "generating" && at - new Date(doc.updatedAt || doc.createdAt || 0).getTime() < STUCK_LIVE_LEASE_MS;
  try { await expireRetryableConsultations(model, now, { isLive }); }
  catch { outcomes.push({ service: "love-secret-ai", refundStatus: "pending" }); }
  const due = await model.find({ status: "generation_failed", "llmMeta.retryable": { $exists: true }, "llmMeta.refundEligibleAt": { $exists: true },
    "llmMeta.retryable.refundSettledAt": { $exists: false }, accessSource: { $ne: "toss" }, userId: { $exists: true, $ne: null } })
    .sort({ updatedAt: 1 }).limit(limit).select("id userId").lean();
  for (const doc of due) {
    try { outcomes.push({ service: "love-secret-ai", refundStatus: (await settleLoveSecretRetryRefund(env, doc, model, now)).refundStatus }); }
    catch { outcomes.push({ service: "love-secret-ai", refundStatus: "pending" }); }
  }
  return outcomes;
}

// Internal cron continuation: only a stored owner/id is accepted, never client input.
// The normal handler rereads that owner's record and rechecks existing payment proof.
export async function resumeConsultationOnServer(env, doc) {
  if (!doc?.userId || !doc.id) throw new Error("RECOVERY_doc.id_REQUIRED");
  const request = new Request("https://internal.invalid/api/love-secret-ai/resume", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ resumeSessionId: String(doc.id) }) });
  const stored = await nativeLoveSecretStoredState(env, String(doc.userId), String(doc.id), 'id');
  if (stored) {
    const { bindNativeLoveSecretRecovery } = await import('../toss/native-love-secret.js');
    await bindNativeLoveSecretRecovery(request, env, stored);
  }
  return handleStart(request, env, undefined, undefined, nativeTossContext(request)?.auth || { userId: String(doc.userId) });
}

export function nativeLoveSecretContract(body) {
  const normalized = normalizeRequestBody(body || {});
  const requestId = clean(body?.idempotencyKey || body?.requestId, 180);
  if (!normalized.ok || requestId.length < 12) throw Object.assign(new Error('상담 입력을 다시 확인해 주세요.'), {status:400});
  return {requestId,resultId:requestId,featureKey:FEATURE_KEY,inputHash:normalized.inputHash,pricing:getPricing().pricing};
}
export async function nativeLoveSecretStoredState(env, userId, resultId, lookup = 'either') {
  const owner = {userId:String(userId)};
  const filter = lookup === 'request' ? {...owner,idempotencyKey:resultId} : lookup === 'id' ? {...owner,id:resultId} : {...owner,$or:[{id:resultId},{idempotencyKey:resultId}]};
  return withMongoRetry(env, () => LoveSecretAiConsultation.findOne(filter).lean());
}
export async function recoverUnstartedNativeConsultations(env,options) {
  const { bootstrapNativeLoveSecretOrders } = await import('../toss/native-love-secret.js');
  return bootstrapNativeLoveSecretOrders(env,options);
}

export function serverExpertFollowUpAdapter(env) {
  const { featureKey, reportType, produce, render } = expertFollowUpNarrativeAdapter({ featureKey: FEATURE_KEY, generate: (original, question) => generateFollowUp(env, original, question) });
  const verifyRecovery = async execution => {
    const id = clean(execution?.metadata?.paidNarrative?.input?.id, 120), userId = clean(execution?.userId);
    const stored = await withMongoRetry(env, () => LoveSecretAiConsultation.findOne({id,userId,status:'completed'}).lean());
    if (!stored) throw Object.assign(new Error('TOSS_RECOVERY_INTENT_MISSING'), {code:'TOSS_RECOVERY_INTENT_MISSING'});
    const request = new Request('https://internal.invalid/love-secret-follow-up/recovery',{method:'POST'});
    const {bindNativeLoveSecretRecovery} = await import('../toss/native-love-secret.js');
    if (!await bindNativeLoveSecretRecovery(request,env,stored)) throw Object.assign(new Error('TOSS_RECOVERY_INTENT_MISSING'), {code:'TOSS_RECOVERY_INTENT_MISSING'});
  };
  return { featureKey, reportType, produce, render, verifyRecovery };
}

// Trusted server entry: input and owner come from the immutable preparation, never queue claims.
export async function startPreparedConsultationOnServer(env, intent) {
  if (intent?.service !== 'love-secret-ai' || !intent.userId) throw new Error('PREPARED_DELIVERY_OWNER_REQUIRED');
  const request = preparedGgulRequest(env, intent, '/api/love-secret-ai/start');
  return handleStart(request, env, undefined, undefined, { userId: intent.userId, requireExisting: true });
}
