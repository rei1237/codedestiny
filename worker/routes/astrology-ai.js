import {appendQuestionFit} from '../lib/question-fit.js';
import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { existingGgulPassAccess, deferStoredGgulDelivery, ggulNativeLeaseMs, ggulNativeTimeoutMs } from '../lib/ggul-native-delivery.js';
import { resolveExpertCalculation } from '../lib/expert-consumer-facts.js';
import { runWithAiLocale, storedAiLocale } from '../lib/ai-locale-context.js';
import { normalizeNarrativeBody } from '../lib/paid-narrative-candidate.js';
import { trimPaidReportText } from "../lib/paid-report-length.js";
import { SYSTEM_INSTRUCTION_TERM_PATTERN } from "../lib/system-instruction-term.js";
import { koreanizeExpertTerms } from "../lib/korean-term-gloss.js";
import { createHash, randomUUID } from "node:crypto";
import { countPaidReportBodyChars, dropRepeatedReportSentences, hasRepeatedReportPassage } from "../lib/paid-report-quality.js";
import { scrubFusionText } from "../lib/fusion-group-plan.js";
import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { isStoredPaidResultRevoked } from "../lib/paid-result-revocation.js";
import { getRoutePath, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { getAccessTokenSecret, getJwtAudience, getJwtIssuer, getOptionalUserFromRequest as webOptionalUser, isAuthDbInfraError, peekAccessTokenUserId } from "../lib/auth.js";
import { signJwt, verifyJwt } from "../lib/jwt.js";
import {clampSyncLlmTimeoutMs, PAID_LLM_PARTS_PER_REQUEST } from "../lib/sync-llm-timeout.js";
import { connectDb, isTransientMongoError, mongoose, withMongoRetry } from "../lib/db.js";
import {
  AstrologyAiConsultation,
  PaidExecutionRecord,
  Payment,
  PointHistory,
  MonthlyCreditLedger,
  User,
} from "../lib/models.js";
import { findMoonstoneSpendEvidence } from "../lib/moonstone-spend-proof.js";
import { resolveCanonicalEntitlement } from "../lib/entitlement-policy.js";
import { consumePassForFeature, hasConsumedPassFeature, passDenialCode, refundPassUseEvidence } from "../lib/pass-consumption.js";
import { lateAccessDenialSettlement, lateUsageSettlementFailure } from "../lib/late-usage-settlement.js";
import { getBillingFeaturePricing } from "../lib/billing-feature-registry.js";
import { calculateMembershipCreditCost } from "../lib/billing-policy.js";
import { canAccessPaidFeature, PAID_FEATURE_ACCESS_USER_PROJECTION } from "../lib/paid-feature-access.js";
import { callGeminiText } from "../lib/gemini.js";
import { isStagingLlmMockEnabled } from "../lib/staging-llm-mock.js";
import { cmsPromptModelConfig, cmsPromptText } from "../lib/cms-prompts.js";
import { appendExpertPersona } from "../lib/expert-character-personas.js";
import { TRAIT_PACK_VOICE, buildTraitPack, traitPackLines, traitPackOf, traitPackOn } from "../lib/consultation-trait-pack.js";
import { collectTraitProfiles } from "../lib/consultation-trait-source.js";
import { traitAdditions, traitPromptWithinBudget, withOpeningTrait } from "../lib/consultation-trait-start.js";
import { TRAIT_FIRST_META_V2 } from "../lib/trait-profile/index.js";
import { tokensRequiredForChars } from "../lib/llm-budget.js";
import { hasRenderableLlmText, isCompleteLlmResponse } from "../lib/llm-result-delivery.js";
import { createLlmCacheStore } from "../lib/llm-cache-store.js";
import { getSwissWesternChart } from "../lib/swiss-ephemeris.js";
import { basisGroup, basisItem, basisStage, buildAnalysisBasisPayload } from "../lib/analysis-basis-contract.js";
import { buildEvidenceRuleLines, getReasoningSectionSpec } from "../lib/fortune-reasoning-contract.js";
import {
  completeServiceExecution,
  failServiceExecution,
  startServiceExecution,
} from "../lib/service-execution-task.js";
import { autoRefundSinglePaymentDeliveryFailure } from "../lib/payment-refund.js";
import { claimRequestBillingEvidence, evidenceClaimErrorBody, releaseRequestBillingEvidence } from "../lib/billing-evidence-claim.js";

import {nativeTossContext} from '../toss/native-context.js';
import { STUCK_LIVE_LEASE_MS, logStuckSettled, retryableFailureMeta, publicRetryState, reopenRetryableConsultation, markRetryableRefundDue, expireRetryableConsultations, settleStuckRetryFirst } from "../lib/paid-delivery-stuck.js";
const getOptionalUserFromRequest=(request,...args)=>nativeTossContext(request)?.auth||webOptionalUser(request,...args);

const SERVICE_KEY = "astrology-ai";
const FEATURE_KEY = "astrology-ai-consultation";
const ACCESS_TOKEN_TYPE = "astrology-ai-access";
const ACCESS_TOKEN_TTL = "45m";
const TITLE = "점성술 전문가 상담";
const LOGIN_REQUIRED_MESSAGE = "상담을 시작하려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.";
const PAYMENT_VERIFY_FAILED_MESSAGE = "결제 확인이 완료되지 않았습니다. 결제가 완료되었다면 잠시 후 다시 시도해 주세요.";
const INVALID_INPUT_MESSAGE = "생년월일, 출생시간, 출생지 정보를 다시 확인해 주세요.";
const PLACE_ERROR_MESSAGE = "출생지 정보를 확인하지 못했습니다. 도시와 국가를 다시 입력해 주세요.";
const CALCULATION_ERROR_MESSAGE = "점성술 차트 계산 중 문제가 발생했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.";
const SERVER_ERROR_MESSAGE = "상담을 준비하는 중 문제가 발생했습니다. 결제 금액은 차감되지 않았습니다.";
const LLM_ERROR_MESSAGE = "전문가 상담 답변을 생성하지 못했습니다. 이용권 또는 결제 권한은 보존되었으니 다시 시도해 주세요.";
// 🔴 카드 단건 결제가 실제로 환불된 경우에만 쓴다 — 위 LLM_ERROR_MESSAGE 의 "결제 권한은 보존"과
//    정반대의 사실이라, 환불하고도 저 문구를 내보내면 사용자는 재시도가 무료라고 믿고 결제창을 다시 만난다.
// 2026-11-20 R10 다시 시도 우선: 보류된 실패에만 쓴다(즉시 환불 문구와 섞지 않는다).
const LLM_RETRY_MESSAGE = "전문가 상담 답변을 생성하는 중 문제가 발생했어요. 추가 결제나 차감 없이 다시 시도할 수 있어요.";
const CARD_REFUNDED_MESSAGE = "상담을 완성하지 못했습니다. 결제하신 금액은 자동으로 환불되니 확인 후 다시 시도해 주세요.";
const RESULT_NOT_FOUND_MESSAGE = "저장된 점성술 상담 결과를 찾지 못했습니다. 로그인 상태와 결과 링크를 다시 확인해 주세요.";
const ASTROLOGY_AI_MIN_RESULT_CHARS = 20000;
const ASTROLOGY_AI_MAX_RESULT_CHARS = 38000;
const ASTROLOGY_AI_SECTION_MAX_OUTPUT_TOKENS = 12000;
const ASTROLOGY_AI_SANITIZE_MAX_CHARS = 70000;
const ASTROLOGY_AI_MIN_EXPERT_PARTS = 5;

const TOPICS = new Set([
  "전체 차트 해석",
  "타고난 성향",
  "인생의 방향성",
  "직업/사업운",
  "재물운",
  "연애/결혼운",
  "인간관계",
  "가족/부모운",
  "건강/멘탈",
  "올해 운세",
  "현재 트랜짓 흐름",
  "이직/창업",
  "인생 전환기",
  "현재 고민 상담",
]);

const SIGN_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const SIGN_KO = ["양자리", "황소자리", "쌍둥이자리", "게자리", "사자자리", "처녀자리", "천칭자리", "전갈자리", "사수자리", "염소자리", "물병자리", "물고기자리"];
const SIGN_META = {
  Aries: { element: "fire", modality: "cardinal", ruler: "Mars" },
  Taurus: { element: "earth", modality: "fixed", ruler: "Venus" },
  Gemini: { element: "air", modality: "mutable", ruler: "Mercury" },
  Cancer: { element: "water", modality: "cardinal", ruler: "Moon" },
  Leo: { element: "fire", modality: "fixed", ruler: "Sun" },
  Virgo: { element: "earth", modality: "mutable", ruler: "Mercury" },
  Libra: { element: "air", modality: "cardinal", ruler: "Venus" },
  Scorpio: { element: "water", modality: "fixed", ruler: "Pluto" },
  Sagittarius: { element: "fire", modality: "mutable", ruler: "Jupiter" },
  Capricorn: { element: "earth", modality: "cardinal", ruler: "Saturn" },
  Aquarius: { element: "air", modality: "fixed", ruler: "Uranus" },
  Pisces: { element: "water", modality: "mutable", ruler: "Neptune" },
};
const PLANET_LABELS = {
  Sun: "태양",
  Moon: "달",
  Mercury: "수성",
  Venus: "금성",
  Mars: "화성",
  Jupiter: "목성",
  Saturn: "토성",
  Uranus: "천왕성",
  Neptune: "해왕성",
  Pluto: "명왕성",
  "North Node": "북노드",
  "South Node": "남노드",
};
const MAJOR_PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const TIMING_TRANSIT_PLANETS = ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const TRANSIT_TARGETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
const FORBIDDEN_RESULT_PATTERNS = [/\bPDF\b/gi, /챕터|chapter/gi, /\bjob\b/gi, /\bprogress\b/gi, /\bprompt\b/gi, /프롬프트/g, SYSTEM_INSTRUCTION_TERM_PATTERN, /\bAI\b/g, /이 기능은|이 결과는|분석 결과는/g];
const BROKEN_RESULT_TEXT_PATTERN = /\uFFFD|\\uFFFD|Ã|Â|ì|í|ê|ë|ð/;
const ASTROLOGY_EXPERT_PARTS = [
  { id: "core_identity", label: "태양·달·상승궁의 중심축", pattern: /(태양[\s\S]{0,1400}달|달[\s\S]{0,1400}태양|상승궁|Ascendant|출생시간 미상)/ },
  { id: "personal_planets", label: "수성·금성·화성의 생활 패턴", pattern: /(수성|Mercury)[\s\S]{0,1800}(금성|Venus)|(금성|Venus)[\s\S]{0,1800}(화성|Mars)|(수성|Mercury)[\s\S]{0,1800}(화성|Mars)/ },
  { id: "growth_planets", label: "목성·토성의 성장 과제", pattern: /(목성|Jupiter|토성|Saturn)/ },
  { id: "aspects_balance", label: "주요 각도와 원소·모드 균형", pattern: /(각도|어스펙트|Aspect|원소|element|모드|modality|균형)/i },
  { id: "houses_timing", label: "하우스 또는 현재 트랜짓의 시기감", pattern: /(하우스|House|트랜짓|Transit|현재 시기|이번 달|타이밍|출생시간 미상)/i },
  { id: "topic_practice", label: "상담 주제별 선택 기준과 실천 루틴", pattern: /(선택 기준|실천|루틴|점검|2주|30일|90일|이번 달)/ },
];

const PLACE_PRESETS = [
  ["서울", "대한민국", 37.5665, 126.978, "Asia/Seoul", ["seoul", "서울", "south korea", "korea"]],
  ["부산", "대한민국", 35.1796, 129.0756, "Asia/Seoul", ["busan", "부산"]],
  ["대구", "대한민국", 35.8714, 128.6014, "Asia/Seoul", ["daegu", "대구"]],
  ["인천", "대한민국", 37.4563, 126.7052, "Asia/Seoul", ["incheon", "인천"]],
  ["광주", "대한민국", 35.1595, 126.8526, "Asia/Seoul", ["gwangju", "광주"]],
  ["대전", "대한민국", 36.3504, 127.3845, "Asia/Seoul", ["daejeon", "대전"]],
  ["제주", "대한민국", 33.4996, 126.5312, "Asia/Seoul", ["jeju", "제주"]],
  ["도쿄", "일본", 35.6762, 139.6503, "Asia/Tokyo", ["tokyo", "도쿄", "japan"]],
  ["오사카", "일본", 34.6937, 135.5023, "Asia/Tokyo", ["osaka", "오사카"]],
  ["베이징", "중국", 39.9042, 116.4074, "Asia/Shanghai", ["beijing", "베이징"]],
  ["상하이", "중국", 31.2304, 121.4737, "Asia/Shanghai", ["shanghai", "상하이"]],
  ["타이베이", "대만", 25.033, 121.5654, "Asia/Taipei", ["taipei", "타이베이"]],
  ["홍콩", "홍콩", 22.3193, 114.1694, "Asia/Hong_Kong", ["hong kong", "hongkong", "홍콩"]],
  ["싱가포르", "싱가포르", 1.3521, 103.8198, "Asia/Singapore", ["singapore", "싱가포르"]],
  ["뉴욕", "미국", 40.7128, -74.006, "America/New_York", ["new york", "nyc", "뉴욕"]],
  ["로스앤젤레스", "미국", 34.0522, -118.2437, "America/Los_Angeles", ["los angeles", "la", "로스앤젤레스"]],
  ["런던", "영국", 51.5072, -0.1276, "Europe/London", ["london", "런던"]],
  ["파리", "프랑스", 48.8566, 2.3522, "Europe/Paris", ["paris", "파리"]],
  ["시드니", "호주", -33.8688, 151.2093, "Australia/Sydney", ["sydney", "시드니"]],
];

function clean(value, maxLength = 0) {
  const text = String(value ?? "").trim();
  return maxLength > 0 ? text.slice(0, maxLength) : text;
}

function numberOrNull(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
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

function isValidDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseDateParts(value) {
  const [year, month, day] = clean(value).split("-").map((part) => Number(part));
  return { year, month, day };
}

function parseTime(value, unknown) {
  if (unknown) return { hour: 12, minute: 0, birthTime: "" };
  const text = clean(value, 5);
  const match = text.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]), birthTime: text };
}

function normalizeGender(value) {
  const text = clean(value, 40).toLowerCase();
  if (["male", "m", "man", "남", "남성"].includes(text)) return "male";
  if (["female", "f", "woman", "여", "여성"].includes(text)) return "female";
  if (["other", "unknown", "none", "기타", "미입력"].includes(text)) return "other";
  return text || "";
}

function parseTimezoneOffsetLiteral(value) {
  if (value === 0) return 0;
  const raw = clean(value);
  if (!raw) return NaN;
  const direct = Number(raw);
  if (Number.isFinite(direct)) return direct;
  const lowered = raw.toLowerCase();
  const aliases = {
    "asia/seoul": 9,
    "asia/tokyo": 9,
    "asia/shanghai": 8,
    "asia/taipei": 8,
    "asia/hong_kong": 8,
    "asia/singapore": 8,
    kst: 9,
    jst: 9,
    utc: 0,
    gmt: 0,
  };
  if (Object.prototype.hasOwnProperty.call(aliases, lowered)) return aliases[lowered];
  const match = raw.match(/^(?:utc|gmt)?\s*([+-])(\d{1,2})(?::?(\d{2}))?$/i);
  if (!match) return NaN;
  const hour = Number(match[2]);
  const minute = Number(match[3] || 0);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return NaN;
  return (match[1] === "-" ? -1 : 1) * (hour + minute / 60);
}

function resolveIanaTimezoneOffsetHours(timezone, parts) {
  const raw = clean(timezone);
  if (!raw || !raw.includes("/")) return NaN;
  try {
    const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour || 0, parts.minute || 0));
    const token = new Intl.DateTimeFormat("en-US", {
      timeZone: raw,
      timeZoneName: "shortOffset",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date).find((part) => part.type === "timeZoneName")?.value;
    return parseTimezoneOffsetLiteral(token);
  } catch (_) {
    return NaN;
  }
}

function timezoneOffsetHours(timezone, parts) {
  const fixed = parseTimezoneOffsetLiteral(timezone);
  if (Number.isFinite(fixed)) return fixed;
  return resolveIanaTimezoneOffsetHours(timezone, parts);
}

function matchPresetPlace(text) {
  const query = clean(text).toLowerCase();
  if (!query) return null;
  return PLACE_PRESETS.find(([, , , , , keys]) => keys.some((key) => query.includes(String(key).toLowerCase()))) || null;
}

function normalizeBirthPlace(body = {}, dateParts = {}, timeParts = {}) {
  const raw = body.birthPlace && typeof body.birthPlace === "object" ? body.birthPlace : {};
  const cityText = clean(raw.city || body.city || "", 80);
  const countryText = clean(raw.country || body.country || "", 80);
  const placeText = clean(raw.label || raw.name || body.birthPlaceText || body.birthPlace || body.place || [cityText, countryText].filter(Boolean).join(", "), 160);
  const preset = matchPresetPlace(`${placeText} ${cityText} ${countryText}`);
  const latitude = numberOrNull(raw.latitude ?? raw.lat ?? body.latitude ?? body.lat ?? preset?.[2]);
  const longitude = numberOrNull(raw.longitude ?? raw.lon ?? raw.lng ?? body.longitude ?? body.lon ?? body.lng ?? preset?.[3]);
  const timezone = clean(raw.timezone || raw.tz || body.timezone || preset?.[4] || "", 80);
  const offset = timezoneOffsetHours(timezone, { ...dateParts, ...timeParts });

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { ok: false, message: PLACE_ERROR_MESSAGE };
  }
  if (!Number.isFinite(offset) || offset < -14 || offset > 14) {
    return { ok: false, message: PLACE_ERROR_MESSAGE };
  }

  return {
    ok: true,
    place: {
      city: cityText || preset?.[0] || placeText,
      country: countryText || preset?.[1] || "",
      latitude: Math.round(latitude * 10000) / 10000,
      longitude: Math.round(longitude * 10000) / 10000,
      timezone,
      timezoneOffsetHours: Math.round(offset * 100) / 100,
    },
  };
}

function normalizeInput(body = {}) {
  const source = body.birthInfo && typeof body.birthInfo === "object" ? { ...body, ...body.birthInfo } : body;
  const name = clean(source.name || source.nickname, 80);
  const gender = normalizeGender(source.gender);
  const birthDate = clean(source.birthDate, 10);
  const birthTimeUnknown = source.birthTimeUnknown === true || source.birthTimeKnown === false;
  const topic = clean(source.topic || body.topic, 100);
  const userQuestion = clean(source.userQuestion || source.question || body.userQuestion || body.question, 1400);

  if (!gender) return { ok: false, message: INVALID_INPUT_MESSAGE };
  if (!isValidDateKey(birthDate)) return { ok: false, message: INVALID_INPUT_MESSAGE };
  const dateParts = parseDateParts(birthDate);
  const timeParts = parseTime(source.birthTime, birthTimeUnknown);
  if (!timeParts) return { ok: false, message: INVALID_INPUT_MESSAGE };
  const place = normalizeBirthPlace(source, dateParts, timeParts);
  if (!place.ok) return place;
  if (!TOPICS.has(topic)) return { ok: false, message: INVALID_INPUT_MESSAGE };
  if (userQuestion && userQuestion.length < 2) return { ok: false, message: INVALID_INPUT_MESSAGE };

  const input = {
    birthInfo: {
      name,
      gender,
      birthDate,
      birthTime: timeParts.birthTime,
      birthTimeUnknown,
      birthPlace: place.place,
    },
    topic,
    userQuestion,
    calculationInput: {
      ...dateParts,
      hour: timeParts.hour,
      minute: timeParts.minute,
      timezone: place.place.timezoneOffsetHours,
      lat: place.place.latitude,
      lon: place.place.longitude,
    },
  };

  return {
    ok: true,
    input,
    inputHash: sha256(stableJson({
      birthInfo: input.birthInfo,
      topic,
      userQuestion,
    })),
  };
}

function invalidInput(message = INVALID_INPUT_MESSAGE, status = 422) {
  return json({ ok: false, reason: "INVALID_INPUT", message }, { status });
}

function loginRequired() {
  return json({ ok: false, reason: "LOGIN_REQUIRED", message: LOGIN_REQUIRED_MESSAGE }, { status: 401 });
}

function paymentRequired(pricing, idempotencyKey) {
  return json({
    ok: false,
    reason: "PAYMENT_REQUIRED",
    paymentPayload: {
      featureKey: FEATURE_KEY,
      title: TITLE,
      reason: TITLE,
      orderName: TITLE,
      cost: pricing.coinPrice,
      coinPrice: pricing.coinPrice,
      amountKRW: pricing.amountKRW,
      amountKrw: pricing.amountKRW,
      currency: "KRW",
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
        serviceKey: FEATURE_KEY,
        cost: pricing.coinPrice,
        coinPrice: pricing.coinPrice,
        amountKRW: pricing.amountKRW,
        amountKrw: pricing.amountKRW,
        membershipCreditCost: pricing.membershipCreditCost,
        requestId: idempotencyKey,
        idempotencyKey,
      },
    },
  }, { status: 402 });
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
    const error = new Error("astrology-ai price not found");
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

function mapAccessType(decision = {}, user = {}) {
  if (clean(user.role).toLowerCase() === "admin") return "admin";
  const source = clean(decision.accessSource).toLowerCase();
  const reason = clean(decision.reason).toLowerCase();
  const license = clean(decision.licenseType).toLowerCase();
  if (source.includes("monthly") || license.includes("monthly") || reason.includes("monthly")) return "subscription";
  if (source.includes("paid") || license.includes("single") || reason.includes("already_purchased")) return "paid";
  return "pass";
}

function hasMonthlyCreditBalance(user = {}, cost = 0) {
  const balance = Math.max(0, Math.floor(Number(user?.profileSubscription?.membershipCreditBalance || 0)));
  return cost > 0 && balance >= cost;
}

async function loadUser(userId) {
  if (!mongoose.Types.ObjectId.isValid(String(userId || ""))) return null;
  return User.findById(userId)
    .select("role profileSubscription paidFeatures unlockedFeatures licenses monthlySubscription subscription membership membershipPass pass entitlement licensePass accessGateResult plan planId productId subscriptionTier membershipTier passTier status subscriptionStatus membershipStatus isActive isSubscribed expiresAt")
    .lean();
}

async function resolveEnsureAccess(env, auth, pricing, idempotencyKey, inputHash) {
  await connectDb(env);
  // 인증 단계에서 이미 같은 User 문서를 읽었으면(authUserDoc) 재조회하지 않는다 — 이용권 확인 1회당
  // User 왕복이 3회(인증 + 여기 + canAccessPaidFeature)에서 1회로 줄어, Atlas 지연 스파이크에서
  // 체감 지연이 그만큼 짧아진다. authUserDoc는 access-token 경로에만 붙으므로 없으면 종전 조회로 폴백한다.
  // 풀 초기화(MongoPoolClearedError) 순간에도 접근 판정 read가 1회 실패로 죽지 않도록 재시도.
  const user = auth.authUserDoc || await withMongoRetry(env, () => loadUser(auth.userId));
  if (!user) return { ok: false, reason: "LOGIN_REQUIRED" };
  if (clean(user.role).toLowerCase() === "admin" || clean(auth.role).toLowerCase() === "admin") {
    return { ok: true, accessType: "admin", paymentId: "" };
  }

  // 회당 결제라 이번 상담(idempotencyKey)의 결제만 근거가 된다 — 예전에는 과거 결제 하나가
  // 이후 모든 상담을 통과시켰다.
  const decision = await canAccessPaidFeature(auth.userId, FEATURE_KEY, { env, reason: TITLE, userDoc: user, requestId: idempotencyKey });
  if (!decision.allowed) return { ok: false, reason: "PAYMENT_REQUIRED" };

  const accessType = mapAccessType(decision, user);
  if (accessType === "subscription" && !hasMonthlyCreditBalance(user, pricing.membershipCreditCost)) {
    return { ok: false, reason: "PAYMENT_REQUIRED" };
  }
  return { ok: true, accessType, paymentId: "", inputHash, idempotencyKey };
}

function paymentIdFromBody(body = {}) {
  const payment = body.payment && typeof body.payment === "object" ? body.payment : {};
  const accessGrant = body.accessGrant && typeof body.accessGrant === "object" ? body.accessGrant : {};
  const consume = body.consume && typeof body.consume === "object" ? body.consume : {};
  return clean(
    body.paymentId
      || body.impUid
      || body.merchantUid
      || payment.paymentId
      || payment.impUid
      || payment.merchantUid
      || accessGrant.paymentId
      || accessGrant.purchaseId
      || accessGrant.transactionId
      || consume.paymentId
      || consume.purchaseId
      || consume.transactionId,
    160,
  );
}

function billingContextFromBody(body = {}) {
  const consume = body.consume && typeof body.consume === "object" ? body.consume : {};
  const accessGrant = body.accessGrant && typeof body.accessGrant === "object" ? body.accessGrant : {};
  const payment = body.payment && typeof body.payment === "object" ? body.payment : {};
  const accessType = clean(consume.accessType || accessGrant.accessType || body.accessType).toLowerCase();
  const accessMethod = clean(consume.accessMethod || accessGrant.accessMethod || body.accessMethod || body.paymentMode).toUpperCase();
  const featureKey = clean(consume.featureKey || accessGrant.featureKey || payment.featureKey || body.featureKey);
  const requestId = clean(consume.requestId || accessGrant.requestId || payment.requestId || body.requestId || body.idempotencyKey, 180);
  const transactionId = clean(consume.transactionId || accessGrant.transactionId, 160);
  const ledgerId = clean(consume.ledgerId || accessGrant.ledgerId, 160);
  return {
    consume,
    accessGrant,
    payment,
    accessType,
    accessMethod,
    featureKey,
    requestId,
    transactionId,
    ledgerId,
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

// 🔴 클라이언트가 되돌려 준 ledgerId/transactionId 를 ObjectId 로 요구하던 구현은 결제 V2 에서
//    항상 실패한다(V2 는 ledgerId 를 비우고 transactionId 자리에 requestId 문자열을 싣는다).
//    증빙은 원장을 직접 읽는 정본(worker/lib/moonstone-spend-proof.js)이 판정한다.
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
  const token = clean(body?.accessToken || request.headers.get("x-astrology-ai-access-token"));
  if (token) {
    const payload = await verifyAccessToken(env, token);
    if (clean(payload.userId) !== clean(auth.userId) || clean(payload.idempotencyKey) !== idempotencyKey || clean(payload.inputHash) !== normalized.inputHash) {
      return { ok: false, reason: "INVALID_INPUT", message: INVALID_INPUT_MESSAGE };
    }
  }

  const ctx = billingContextFromBody(body);
  const ids = [...new Set([idempotencyKey, ctx.paymentId, ctx.transactionId, ctx.ledgerId].map(value => clean(value, 180)).filter(Boolean))];
  const clauses = ids.flatMap(id => [{ requestId: id }, { idempotencyKey: id }, { merchantUid: id }, { impUid: id }, { paymentId: id }]);
  const metadataIds = ids.flatMap(id => [{ "metadata.requestId": id }, { "metadata.idempotencyKey": id }, { "metadata.purchaseId": id }, { "metadata.orderId": id }, { sourceId: id }]);
  const revoked = ["refunded", "cancelled", "canceled", "REFUNDED", "CANCELLED"];
  const markers = ["refundedForServiceExecution", "monthlyCreditRefundedForServiceExecution", "refundedForUnlockFailure", "monthlyCreditRefundedForUnlockFailure", "monthlyCreditRefundedForLedgerFailure"].map(key => ({ [`metadata.${key}`]: true }));
  const blocked = await Promise.all([
    PaidExecutionRecord.findOne({ userId: String(auth.userId), featureId: FEATURE_KEY, status: { $in: revoked }, $or: clauses }).lean(),
    Payment.findOne({ userId: auth.userId, featureKey: FEATURE_KEY, status: { $in: revoked }, $or: clauses }).lean(),
    PointHistory.findOne({ userId: auth.userId, featureKey: FEATURE_KEY, $and: [{ $or: metadataIds }, { $or: markers }] }).lean(),
    MonthlyCreditLedger.findOne({ userId: auth.userId, $and: [{ $or: [{ serviceKey: FEATURE_KEY }, { "metadata.featureKey": FEATURE_KEY }] }, { $or: metadataIds }, { $or: markers }] }).lean(),
  ]);
  if (blocked.some(Boolean)) return { ok: false, reason: "PAYMENT_REQUIRED" };
  if (await hasConsumedPassFeature({ _id: auth.userId }, FEATURE_KEY, idempotencyKey)) {
    return { ok: true, accessType: "pass", paymentId: "", source: "pass-receipt" };
  }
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

  if (auth.requireExisting) return existingGgulPassAccess({ userId: auth.userId, user: null, featureKey: FEATURE_KEY, requestId: idempotencyKey });

  if (ctx.accessType === "membership_pass" || ctx.accessType === "family" || ctx.accessMethod === "PASS") {
    const decision = await canAccessPaidFeature(auth.userId, FEATURE_KEY, { env, reason: TITLE, userDoc: auth.authUserDoc, requestId: idempotencyKey });
    if (decision.allowed && (!ctx.featureKey || ctx.featureKey === FEATURE_KEY) && (!ctx.requestId || ctx.requestId === idempotencyKey)) {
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

  // resolveEnsureAccess 와 같은 절약을 여기도 적용한다 — 인증이 이미 읽은 문서를 재사용하고,
  // 그 문서를 canAccessPaidFeature 에도 넘겨 같은 User 를 세 번 읽던 것을 한 번으로 줄인다.
  const user = auth.authUserDoc || await withMongoRetry(env, () => loadUser(auth.userId));
  if (!user) return { ok: false, reason: "LOGIN_REQUIRED" };
  if (clean(user.role).toLowerCase() === "admin") return { ok: true, accessType: "admin", paymentId: "", source: "server" };
  const decision = await canAccessPaidFeature(auth.userId, FEATURE_KEY, { env, reason: TITLE, userDoc: user, requestId: idempotencyKey });
  if (decision.allowed) {
    const accessType = mapAccessType(decision, user);
    if (accessType === "subscription" && !hasMonthlyCreditBalance(user, pricing.membershipCreditCost)) return { ok: false, reason: "PAYMENT_REQUIRED" };
    return { ok: true, accessType, paymentId: "", source: "server" };
  }
  return { ok: false, reason: "PAYMENT_REQUIRED" };
}

function signName(index) {
  const i = Math.max(0, Math.min(11, Number(index) || 0));
  return SIGN_NAMES[i] || "";
}

function signKo(index) {
  const i = Math.max(0, Math.min(11, Number(index) || 0));
  return SIGN_KO[i] || "";
}

function positionFromNode(node, houseOverride) {
  if (!node || typeof node !== "object") return null;
  const sign = signName(node.sign);
  return {
    sign,
    signKo: signKo(node.sign),
    degree: numberOrNull(node.degree),
    absoluteDegree: numberOrNull(node.longitude),
    house: Number.isFinite(Number(houseOverride ?? node.house)) ? Number(houseOverride ?? node.house) : null,
  };
}

// 태어난 시각을 모를 때 그날 안에서 정해지지 않는 값을 뺀 행성 자리. 하우스는 없고, 그날 별자리를 옮긴 행성은 두 별자리를 함께 적는다.
// 달은 하루에 12도 넘게 움직이므로 별자리가 그대로여도 도수를 적지 않는다.
function positionWithoutBirthTime(name, noon, start, end) {
  const { house: _house, ...position } = positionFromNode(noon) || {};
  if (!position.sign) return position;
  const [first, last] = [start, end].map((node) => positionFromNode(node));
  if (name === "Moon" && !(first?.sign && last?.sign)) return {};
  const moved = Boolean(first?.sign && last?.sign && first.sign !== last.sign);
  if (!moved && name !== "Moon") return position;
  return moved
    ? { sign: `${first.sign}/${last.sign}`, signKo: `${first.signKo}에서 ${last.signKo}로 건너가는 날` }
    : { sign: position.sign, signKo: position.signKo };
}

function aspectBetween(a, b) {
  const one = Number(a);
  const two = Number(b);
  if (!Number.isFinite(one) || !Number.isFinite(two)) return null;
  const raw = Math.abs((((one - two) % 360) + 360) % 360);
  const diff = raw > 180 ? 360 - raw : raw;
  for (const [degree, type] of [[0, "conjunction"], [60, "sextile"], [90, "square"], [120, "trine"], [180, "opposition"]]) {
    const orb = Math.abs(diff - degree);
    if (orb <= 6) return { type, orb: Math.round(orb * 100) / 100 };
  }
  return null;
}

function balanceCounts(planets) {
  const elementBalance = { fire: 0, earth: 0, air: 0, water: 0 };
  const modalityBalance = { cardinal: 0, fixed: 0, mutable: 0 };
  planets.forEach((planet) => {
    const meta = SIGN_META[planet.sign || ""];
    if (meta?.element) elementBalance[meta.element] += 1;
    if (meta?.modality) modalityBalance[meta.modality] += 1;
  });
  return { elementBalance, modalityBalance };
}

function findStelliums(planets) {
  const bySign = new Map();
  const byHouse = new Map();
  planets.forEach((planet) => {
    if (planet.sign) bySign.set(planet.sign, [...(bySign.get(planet.sign) || []), planet.name]);
    if (Number.isFinite(Number(planet.house))) byHouse.set(Number(planet.house), [...(byHouse.get(Number(planet.house)) || []), planet.name]);
  });
  return [
    ...Array.from(bySign.entries()).filter(([, items]) => items.length >= 3).map(([sign, items]) => ({ sign, planets: items })),
    ...Array.from(byHouse.entries()).filter(([, items]) => items.length >= 3).map(([house, items]) => ({ house, planets: items })),
  ];
}

function dominantPlanets(planets, aspects, chartRuler) {
  const scores = new Map();
  planets.forEach((planet) => scores.set(planet.name, planet.name === chartRuler ? 4 : 1));
  aspects.forEach((aspect) => {
    scores.set(aspect.planetA, (scores.get(aspect.planetA) || 0) + 1);
    scores.set(aspect.planetB, (scores.get(aspect.planetB) || 0) + 1);
  });
  return Array.from(scores.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name]) => name);
}

function keywordsFromChart(chart, topic) {
  const words = [];
  if (chart.chartRuler) words.push(`${PLANET_LABELS[chart.chartRuler] || chart.chartRuler}의 방향성`);
  const strongest = chart.dominantPlanets?.[0];
  if (strongest) words.push(`${PLANET_LABELS[strongest] || strongest} 흐름`);
  if (topic) words.push(topic);
  while (words.length < 3) words.push(["내면의 리듬", "현실 선택", "관계의 균형"][words.length]);
  return words.slice(0, 3);
}

// 트랜싯 계산을 건너뛰라는 내부 신호. 진짜 실패와 구분해 경고 로그를 남기지 않기 위한 표식이다.
class SkipTransitsSignal extends Error {}

const TRANSIT_QUARTER_MONTHS = Object.freeze([0, 3, 6, 9]);

function addUtcMonths(date, months) {
  const next = new Date(date.getTime());
  const day = next.getUTCDate();
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
  next.setUTCDate(Math.min(day, lastDay));
  return next;
}

function utcDateText(date) {
  return date.toISOString().slice(0, 10);
}

async function calculateAstrologyChart(env, normalized, requestUrl, options = {}) {
  const { input } = normalized;
  const natalRaw = await getSwissWesternChart(env, input.calculationInput, {
    premium: true,
    strictSwiss: true,
    allowFallback: false,
    requestUrl,
  });
  const birthTimeUnknown = input.birthInfo.birthTimeUnknown === true;
  const rawPlanets = natalRaw.planets || {};
  // 시각을 모르면 정오 차트를 쓰되, 그날 0시와 23시 59분을 함께 계산해 하루 안에 정해지는 값만 남긴다.
  const [dayStart, dayEnd] = birthTimeUnknown ? await Promise.all([[0, 0], [23, 59]].map(([hour, minute]) => getSwissWesternChart(env, { ...input.calculationInput, hour, minute }, {
    premium: true, strictSwiss: true, allowFallback: false, requestUrl,
  }).catch(() => null))) : [];
  // 성향 묶음용 원본(새 상담만). 저장하는 차트와 계산 결과는 바꾸지 않는다.
  options.onTraitSource?.('western', birthTimeUnknown ? { chart: natalRaw, ...(dayStart && dayEnd ? { earlier: dayStart, later: dayEnd } : {}), timeUnknown: true } : natalRaw);
  const natalPosition = (name) => (birthTimeUnknown ? positionWithoutBirthTime(name, rawPlanets[name], dayStart?.planets?.[name], dayEnd?.planets?.[name]) : positionFromNode(rawPlanets[name]));
  const nodePosition = (node) => {
    const position = positionFromNode(node);
    if (position && birthTimeUnknown) delete position.house;
    return position;
  };
  const planets = MAJOR_PLANETS.map((name) => ({
    name,
    label: PLANET_LABELS[name] || name,
    ...natalPosition(name),
    retrograde: rawPlanets[name]?.retrograde === true,
    aspects: [],
  })).filter((planet) => planet.sign);
  const nodes = {
    northNode: nodePosition(natalRaw.northNode),
    southNode: nodePosition(natalRaw.southNode),
  };
  if (nodes.northNode) planets.push({ name: "North Node", label: "북노드", ...nodes.northNode, retrograde: null, aspects: [] });
  if (nodes.southNode) planets.push({ name: "South Node", label: "남노드", ...nodes.southNode, retrograde: null, aspects: [] });

  const majorAspects = (Array.isArray(natalRaw.aspects) ? natalRaw.aspects : []).map((aspect) => ({
    planetA: clean(aspect.p1 || aspect.planetA),
    aspect: clean(aspect.type || aspect.aspect),
    planetB: clean(aspect.p2 || aspect.planetB),
    orb: numberOrNull(aspect.orb),
  })).filter((aspect) => aspect.planetA && aspect.planetB && aspect.aspect && !(birthTimeUnknown && [aspect.planetA, aspect.planetB].includes("Moon")));
  planets.forEach((planet) => {
    planet.aspects = majorAspects
      .filter((aspect) => aspect.planetA === planet.name || aspect.planetB === planet.name)
      .map((aspect) => ({
        type: aspect.aspect,
        target: aspect.planetA === planet.name ? aspect.planetB : aspect.planetA,
        orb: aspect.orb,
      }));
  });

  const houses = birthTimeUnknown ? [] : (Array.isArray(natalRaw.houseCusps) ? natalRaw.houseCusps : []).slice(0, 12).map((longitude, idx) => {
    const signIndex = Math.floor((((Number(longitude) % 360) + 360) % 360) / 30);
    return {
      house: idx + 1,
      sign: signName(signIndex),
      signKo: signKo(signIndex),
      cuspDegree: Math.round((((Number(longitude) % 30) + 30) % 30) * 100) / 100,
      // 하우스 룰러(커스프 별자리의 지배 행성). R7 2026-10-10 상담이 하우스 주제를 룰러 없이 읽었다.
      ruler: SIGN_META[signName(signIndex)]?.ruler || "",
      planets: planets.filter((planet) => Number(planet.house) === idx + 1).map((planet) => planet.name),
    };
  });
  const ascendant = birthTimeUnknown ? null : positionFromNode(natalRaw.ascendant);
  const mc = birthTimeUnknown ? null : positionFromNode(natalRaw.midheaven);
  const chartRuler = ascendant?.sign ? SIGN_META[ascendant.sign]?.ruler || "" : "";
  const { elementBalance, modalityBalance } = balanceCounts(planets.filter((planet) => MAJOR_PLANETS.includes(planet.name)));
  const partOfFortune = !birthTimeUnknown && ascendant?.absoluteDegree != null && rawPlanets.Sun?.longitude != null && rawPlanets.Moon?.longitude != null
    ? positionFromNode({ longitude: (((ascendant.absoluteDegree + rawPlanets.Moon.longitude - rawPlanets.Sun.longitude) % 360) + 360) % 360, sign: Math.floor((((ascendant.absoluteDegree + rawPlanets.Moon.longitude - rawPlanets.Sun.longitude) % 360) + 360) % 360 / 30), degree: (((ascendant.absoluteDegree + rawPlanets.Moon.longitude - rawPlanets.Sun.longitude) % 30) + 30) % 30 })
    : null;

  const now = new Date();
  let transits = null;
  // 트랜싯은 분기 시작 시점마다 Swiss 계산을 네 번 더 돈다. 근거 미리보기(/basis)는 대기 화면을 빨리 채우는 것이 목적이라 건너뛴다.
  try {
    if (options.skipTransits) throw new SkipTransitsSignal();
    const snapshot = async (at) => {
      const transitRaw = await getSwissWesternChart(env, {
        year: at.getUTCFullYear(),
        month: at.getUTCMonth() + 1,
        day: at.getUTCDate(),
        hour: at.getUTCHours(),
        minute: at.getUTCMinutes(),
        timezone: 0,
        lat: input.calculationInput.lat,
        lon: input.calculationInput.lon,
      }, { premium: true, strictSwiss: true, allowFallback: false, requestUrl });
      const transitPlanets = MAJOR_PLANETS.map((name) => ({
        name,
        label: PLANET_LABELS[name] || name,
        ...nodePosition(transitRaw.planets?.[name]),
        retrograde: transitRaw.planets?.[name]?.retrograde === true,
      })).filter((planet) => planet.sign);
      const transitAspects = [];
      for (const transit of transitPlanets.filter((planet) => TIMING_TRANSIT_PLANETS.includes(planet.name))) {
        for (const natal of planets.filter((planet) => TRANSIT_TARGETS.includes(planet.name))) {
          const hit = aspectBetween(transit.absoluteDegree, natal.absoluteDegree);
          if (hit) transitAspects.push({ transitPlanet: transit.name, aspect: hit.type, natalPlanet: natal.name, orb: hit.orb });
        }
      }
      return { planets: transitPlanets, majorAspectsToNatal: transitAspects.slice(0, 12) };
    };
    // R7 2026-10-10: '앞으로 1년의 분기별 흐름'을 쓰게 하면서 트랜짓은 오늘 한 시점뿐이라 분기 단정이 근거 없이 나왔다.
    // 각 분기의 시작 시점(오늘·+3·+6·+9개월)을 따로 계산해 분기마다 확정값을 준다.
    const quarterStarts = TRANSIT_QUARTER_MONTHS.map((months) => addUtcMonths(now, months));
    const snapshots = await Promise.all(quarterStarts.map(snapshot));
    transits = {
      calculatedAt: now.toISOString(),
      ...snapshots[0],
      quarters: snapshots.map((item, index) => ({
        quarter: index + 1,
        from: utcDateText(quarterStarts[index]),
        to: utcDateText(new Date(addUtcMonths(now, TRANSIT_QUARTER_MONTHS[index] + 3).getTime() - 86400000)),
        slowPlanets: item.planets
          .filter((planet) => TIMING_TRANSIT_PLANETS.includes(planet.name))
          .map((planet) => `${planet.label} ${planet.signKo}${planet.retrograde ? " 역행" : ""}`),
        majorAspectsToNatal: item.majorAspectsToNatal,
      })),
    };
  } catch (error) {
    if (!(error instanceof SkipTransitsSignal)) {
      console.warn("[astrology-ai] transit calculation failed", { message: clean(error?.message || error, 300) });
    }
  }

  const chart = {
    zodiacType: "tropical",
    houseSystem: birthTimeUnknown ? "time-unknown-limited" : (natalRaw.houseSystem || "placidus"),
    birthTimeUnknown,
    sun: planets.find((planet) => planet.name === "Sun") || null,
    moon: planets.find((planet) => planet.name === "Moon") || null,
    ascendant,
    mc,
    planets,
    houses,
    nodes,
    chartRuler,
    dominantPlanets: dominantPlanets(planets, majorAspects, chartRuler),
    elementBalance,
    modalityBalance,
    majorAspects,
    stelliums: findStelliums(planets),
    chiron: null,
    partOfFortune,
    transits,
    progressions: null,
    solarReturn: null,
    chartSummary: "",
    calculationMeta: {
      source: natalRaw.source,
      engineQuality: natalRaw.engineQuality,
      fallbackUsed: natalRaw.fallbackUsed === true,
    },
  };
  chart.consultationKeywords = keywordsFromChart(chart, input.topic);
  chart.chartSummary = [
    chart.sun?.sign ? `Sun ${chart.sun.sign}` : "",
    chart.moon?.sign ? `Moon ${chart.moon.sign}` : "",
    chart.ascendant?.sign ? `Ascendant ${chart.ascendant.sign}` : "birth time unknown",
    chart.chartRuler ? `Chart ruler ${chart.chartRuler}` : "",
  ].filter(Boolean).join(", ");
  return chart;
}

/** 관리자 CMS 가 기본값을 보여줄 때 읽어 간다(worker/lib/cms-prompt-defaults.js). */
export function getDefaultSystemPrompt() {
  return buildSystemPrompt();
}

/** CMS 오버라이드가 있으면 그것을, 없거나 조회 실패면 코드 기본값을 쓴다. 캐릭터(윤달) 페르소나는 그 뒤에 붙는다. */
async function resolveSystemPrompt(env, traitPack = null) {
  const base = await cmsPromptText(env, "astrology-ai", buildSystemPrompt());
  return traitPackOf(traitPack) ? appendExpertPersona(env, "yun", base, { answerVoice: TRAIT_PACK_VOICE, domains: ["astrology"] }) : appendExpertPersona(env, "yun", base);
}

// 성향 묶음(TRAIT_PROFILE_V2 'astrology-ai', 2026-12-17 2-4b)의 장 배정. 첫 부분이 사람을 깊게 알아보고, 뒤 부분은 그 주제의 다른 성향 하나로 연다. 1년 흐름은 성향 소개 없이 시작한다.
const ASTROLOGY_TRAIT_CHAPTERS = Object.freeze([
  { id: "opening_core" }, { id: "personal_growth", topic: "mind" }, { id: "evidence_domains", topic: "work" }, { id: "timing_action", topic: "decision" }, { id: "relationship_patterns", topic: "love" },
]);
// 다 쓴 상담에 성향이 빠졌으면 저장한 문장을 그 부분의 첫 문단 앞에 더한다. 모든 검사 뒤에 부르고, 실패하면 원문 그대로 낸다.
function supplementAstrologyTraits(sections, traitPack) {
  const texts = ASTROLOGY_SECTIONS.map((section) => ({ id: section.key, text: sections[section.key]?.text || "" }));
  let extras = {};
  try { extras = traitAdditions(traitPack, texts); } catch { /* 원문 그대로 */ }
  return texts.map(({ id, text }) => withOpeningTrait(text, extras[id])).filter(Boolean).join("\n\n");
}

function buildSystemPrompt() {
  return [
    "당신은 서양 점성술 상담가입니다.",
    "사용자의 생년월일, 성별, 출생시간, 출생지 정보와 계산된 점성술 차트 데이터를 바탕으로 삶의 흐름을 깊고 자연스럽게 상담합니다.",
    "보고서처럼 딱딱하게 쓰지 말고, 실제 상담실에서 차트를 펼쳐 놓고 말하듯 따뜻하고 선명하게 답변합니다.",
    "Sun, Moon, Ascendant, Chart Ruler, Houses, Aspects, Element Balance, Modality Balance, Transits의 의미를 정확하게 반영합니다.",
    "역할 분담: 이 상담은 열대 황도 차트의 상승궁·하우스·각도·트랜짓을 풀이합니다. 베다의 나크샤트라·다샤나 숙요의 본명숙 풀이는 되풀이하지 않고, 필요하면 한 줄로만 언급합니다.",
    "행성 이름과 별자리만 나열하지 말고, 사용자의 삶에서 어떤 감정, 선택, 관계, 일의 패턴으로 드러나는지 풀어냅니다.",
    "Hard Aspect는 불행이 아니라 긴장과 성장 과제로 설명하고, Soft Aspect는 자동 성공이 아니라 자연스럽게 쓰기 쉬운 재능으로 설명합니다.",
    "트랜짓은 현재 시기의 분위기와 선택의 타이밍으로 해석하되, 절대적 사건 예언처럼 말하지 않습니다.",
    "불안감을 조장하지 않고, 건강 문제는 진단처럼 말하지 않으며, 재물운은 투자 확정 조언처럼 말하지 않습니다.",
    "사용자가 선택한 상담 주제와 자유 질문을 가장 깊게 다룹니다.",
    "출생시간을 모르는 경우 Ascendant, MC, House를 말하지 않고 태양과 행성의 별자리, 주요 각도로 같은 자리를 채웁니다. 달이 두 별자리에 걸친 날이면 한쪽으로 단정하지 않습니다.",
    "계산 데이터 안에 없는 각도, 하우스, 트랜짓, 행성 배치를 새로 지어내지 않습니다.",
    "상담문은 질문에 대한 직접 답변, 차트 핵심 근거, 삶에서 드러나는 장면, 선택 기준, 실천 조언, 마무리 메시지의 흐름을 자연스럽게 담습니다.",
    "태양·달·상승궁, 개인 행성, 사회 행성, 세대 행성, 원소와 모드, 주요 각도, 하우스, 현재 트랜짓은 데이터가 있는 범위에서만 사용합니다.",
    "출생시간 미상이라는 해명은 본문에 되풀이하지 않습니다.",
    `첫 상담 답변은 전체 본문 기준 공백 제외 ${ASTROLOGY_AI_MIN_RESULT_CHARS.toLocaleString("ko-KR")}자 이상 ${ASTROLOGY_AI_MAX_RESULT_CHARS.toLocaleString("ko-KR")}자 이하로 완성합니다.`,
    "본문이 길어질 때는 같은 문장을 늘리지 말고, 점성술 상담가가 실제로 살피는 별도 흐름을 새롭게 열어 깊이를 더합니다.",
    "각 흐름은 짧은 운세가 아니라 사용자의 질문에 직접 닿는 상담 문장으로 충분히 펼칩니다.",
    "문체는 전문적이고 신비롭되 과장하지 않으며, 사용자의 마음을 안정시키는 상담가의 목소리를 유지합니다.",
    "도구명, 작성 지시, 내부 절차, 저장 파일 형식, 진행 상태처럼 상담의 바깥을 드러내는 표현은 쓰지 않습니다.",
    "상담문 전체의 마지막에서 한 번만, 사용자가 추가 질문을 할 수 있도록 자연스럽게 상담을 이어갑니다.",
    "문단 사이는 빈 줄로 구분하고, 핵심 문구는 **굵게** 표시합니다. 필요할 때만 '-' 목록을 쓰고, 그 외 마크다운(제목 #, 코드블록, 표)은 쓰지 않습니다.",
  ].join("\n");
}

/**
 * 첫 상담을 나눠 쓰는 단위.
 *
 * 🔴 한 번의 호출로 1만~2만자를 요구하면 모델이 6천자 근처에서 스스로 멈춰,
 *    초안 전체를 다시 입력에 넣고 처음부터 다시 쓰는 expand 호출이 상시 발동했다
 *    (출력이 2~3배). 섹션당 목표를 모델이 한 번에 채우는 크기로 낮추면 그 고리가 사라진다.
 *
 * minChars 는 판정 하한, targetMinChars~maxChars 는 프롬프트 목표, hardMaxChars 는 저장 전 절단 상한이다.
 * 하한은 목표 하한 × 0.8 이하, 거부 상한은 목표 상한보다 넉넉히 위에 둔다 — 목표대로 쓴 응답이
 * 양끝에서 흔들려 거부되고 3회를 다 쓰면 결과 없이 끝난다(CLAUDE.md 코딩 원칙 17).
 * minChars 합계 20,400 ≥ ASTROLOGY_AI_MIN_RESULT_CHARS(20,000),
 * hardMaxChars 합계 36,000 ≤ ASTROLOGY_AI_MAX_RESULT_CHARS(38,000 — 전체 판정은 소제목까지 센다) 로 잡아
 * 조립 결과가 기존 품질 게이트를 그대로 통과하게 한다.
 * expertParts 는 ASTROLOGY_EXPERT_PARTS 를 빠짐없이 덮고(6/6),
 * reasoningKeys 는 다섯 흐름을 앞의 네 섹션이 순서대로 나눠 갖는다.
 *
 * 🔴 분량을 늘릴 때는 섹션의 minChars/maxChars 가 아니라 **섹션 수**를 늘린다.
 *    위 실패 모드가 정확히 "한 호출에 큰 목표를 주면 모델이 스스로 멈춘다" 이기 때문이다.
 *    뒤의 두 섹션(관계 패턴·1년 전망)이 그렇게 더해졌다 — 앞 네 섹션은 손대지 않았다.
 */
const ASTROLOGY_SECTIONS = Object.freeze([
  {
    key: "opening_core",
    label: "질문에 대한 답과 태양·달·상승궁의 중심축",
    minChars: 3400,
    targetMinChars: 4300,
    maxChars: 5000,
    hardMaxChars: 6000,
    reasoningKeys: ["structure_core"],
    expertParts: ["core_identity"],
    guide: "사용자의 현재 질문에 첫 문단에서 바로 답한 뒤, 태양·달·상승궁이 만드는 중심축과 그 축이 삶에서 반복시키는 장면을 풀어 주세요. 출생시간 미상이면 상승궁 대신 태양·달과 가장 가까운 각을 이루는 행성으로 중심축을 풀어 주세요.",
  },
  {
    key: "personal_growth",
    label: "개인 행성의 생활 패턴과 목성·토성의 성장 과제",
    minChars: 3400,
    targetMinChars: 4300,
    maxChars: 5000,
    hardMaxChars: 6000,
    reasoningKeys: ["influence_factors"],
    expertParts: ["personal_planets", "growth_planets"],
    guide: "수성·금성·화성이 만드는 생각·애정·추진 방식의 생활 패턴을 구체적 장면으로 보여 주고, 목성·토성이 요구하는 성장 과제와 그 과제가 지금 어떤 형태로 오는지 이어 주세요.",
  },
  {
    key: "evidence_domains",
    label: "각도·원소·모드 균형과 분야별 해석",
    minChars: 3400,
    targetMinChars: 4300,
    maxChars: 5000,
    hardMaxChars: 6000,
    reasoningKeys: ["evidence_basis", "domain_matrix"],
    expertParts: ["aspects_balance"],
    guide: "주요 각도와 원소·모드 균형을 해석 근거로 명확히 밝히고, 그 근거 위에서 분야별 분석을 이어 주세요. 계산 데이터에 없는 각도는 지어내지 말고, 없으면 행성 배치와 원소 균형 중심으로 이어가세요.",
  },
  {
    key: "timing_action",
    label: "하우스·트랜짓의 시기감과 실천 처방",
    minChars: 3400,
    targetMinChars: 4300,
    maxChars: 5000,
    hardMaxChars: 6000,
    reasoningKeys: ["action_plan"],
    expertParts: ["houses_timing", "topic_practice"],
    guide: "하우스 또는 현재 트랜짓이 주는 시기감을 짚고, 상담 주제에 맞는 선택 기준과 실천 루틴으로 좁혀 주세요. 마무리는 오늘 바로 해볼 수 있는 작은 행동과 2주 안에 점검할 선택 기준으로 닫아 주세요.",
  },
  {
    key: "relationship_patterns",
    label: "관계에서 반복되는 패턴과 그 안에서 내가 맡는 역할",
    minChars: 3400,
    targetMinChars: 4300,
    maxChars: 5000,
    hardMaxChars: 6000,
    reasoningKeys: [],
    expertParts: [],
    guide: "금성·화성·달과 (출생시간이 있으면) 7하우스를 근거로, 이 사람이 관계에서 반복적으로 놓이는 자리와 그때 스스로 맡게 되는 역할을 풀어 주세요. 끌리는 상대의 유형, 가까워질 때 나오는 습관, 멀어질 때 먼저 무너지는 지점을 각각 다른 장면으로 보여 주세요. 앞선 부분에서 이미 다룬 '수성·금성·화성의 생활 패턴'을 다시 설명하지 말고, 그 기질이 **타인과 맞물릴 때** 무엇이 달라지는지에만 집중하세요. 출생시간이 없으면 7하우스는 확정하지 말고 달과 금성 중심으로 이어가세요.",
  },
  {
    key: "yearly_outlook",
    label: "앞으로 1년의 분기별 흐름",
    minChars: 3400,
    targetMinChars: 4300,
    maxChars: 5000,
    hardMaxChars: 6000,
    reasoningKeys: [],
    expertParts: [],
    guide: "계산된 차트 데이터의 transits.quarters 에 담긴 분기별 트랜짓(분기 시작 시점의 느린 행성 별자리·역행과 출생 행성에 맺는 각도)을 근거로 앞으로 1년을 네 분기로 나눠, 각 분기마다 무엇이 열리고 무엇이 조여드는지를 따로 써 주세요. 분기 제목에는 그 분기의 from~to 날짜를 그대로 쓰고, 각 분기의 판단은 그 분기 항목의 값만 근거로 삼으세요. 분기마다 '이 시기에 하면 유리한 일'과 '이 시기에는 보류할 일'을 구체적인 행동으로 구분해 주고, 계산 데이터에 없는 트랜짓은 지어내지 말고 그 분기 값이 없으면 사건을 단정하지 말고 출생 차트의 행성 배치가 만드는 리듬으로 대신하세요. 앞선 부분의 '지금의 시기감'과 겹치지 않도록, 여기서는 지금이 아니라 **앞으로의 순서**만 다루세요. 네 분기가 서로 같은 말이 되지 않게 각 분기의 초점을 다르게 잡으세요.",
  },
]);

// 사용자 입력 + 차트 데이터. 전체 프롬프트와 섹션 프롬프트가 같은 근거를 보도록 한 곳에서 만든다.
function buildSharedContextLines(input, chart) {
  return [
    "[사용자 입력]",
    // R7 2026-10-10: 대체값 "미입력"을 이름으로 읽어 "미입력 님"이 12번 나왔다.
    `이름 또는 닉네임: ${input.birthInfo.name || "없음 — 본문에서는 이름 없이 '당신'으로만 부른다"}`,
    `성별: ${input.birthInfo.gender}`,
    `생년월일: ${input.birthInfo.birthDate}`,
    `출생시간: ${input.birthInfo.birthTimeUnknown ? "모름" : input.birthInfo.birthTime}`,
    `출생지: ${input.birthInfo.birthPlace.city || ""} ${input.birthInfo.birthPlace.country || ""}`,
    `상담 주제: ${input.topic}`,
    input.userQuestion ? `현재 가장 궁금한 질문: ${input.userQuestion}` : "",
    "",
    "[계산된 차트 데이터]",
    JSON.stringify(chart),
  ];
}

function countConsultationChars(value) {
  return clean(value).replace(/\s+/g, "").length;
}

function hasForbiddenResultTerms(value) {
  return FORBIDDEN_RESULT_PATTERNS.some((pattern) => {
    pattern.lastIndex = 0;
    return pattern.test(value);
  });
}

function hasRepeatedConsultationSentence(value) {
  const counts = new Map();
  const sentences = clean(value)
    .split(/[.!?。！？\n]+/)
    .map((sentence) => clean(sentence))
    .filter((sentence) => sentence.length >= 34);
  for (const sentence of sentences) {
    const next = (counts.get(sentence) || 0) + 1;
    if (next >= 3) return true;
    counts.set(sentence, next);
  }
  return false;
}

// 마지막 허용 시도(2026-11-27): 다음 시도가 없으므로 되풀이 문장(이 섹션 안·앞서 받은 섹션과의 중복)과 깨진 글자·금지 표현이
// 든 문장을 결정적으로 덜어 내고 받는다. 남은 본문의 분량·형식 판정(40자 이상·상한)은 그대로다.
export function scrubAstrologyFinalSectionText(text, prior = "") {
  const bad = (sentence) => {
    BROKEN_RESULT_TEXT_PATTERN.lastIndex = 0;
    return BROKEN_RESULT_TEXT_PATTERN.test(sentence) || hasForbiddenResultTerms(sentence);
  };
  return scrubFusionText(dropRepeatedReportSentences(String(text || ""), prior), bad) || "";
}

function getMissingExpertParts(value) {
  const text = clean(value);
  return ASTROLOGY_EXPERT_PARTS.filter((part) => !part.pattern.test(text));
}

function getConsultationQualityIssues(content, options = {}) {
  const text = clean(content);
  const minLength = Math.max(0, Math.floor(Number(options.minLength || 0)));
  const maxLength = Math.max(0, Math.floor(Number(options.maxLength || 0)));
  const issues = [];
  if (!text) issues.push("EMPTY_RESULT");
  const charCount = countConsultationChars(text);
  if (minLength > 0 && charCount < minLength) issues.push(`MIN_TOTAL_CHARS:${charCount}/${minLength}`);
  if (maxLength > 0 && charCount > maxLength) issues.push(`MAX_TOTAL_CHARS:${charCount}/${maxLength}`);
  BROKEN_RESULT_TEXT_PATTERN.lastIndex = 0;
  if (BROKEN_RESULT_TEXT_PATTERN.test(text)) issues.push("BROKEN_ENCODING_PATTERN");
  if (hasForbiddenResultTerms(text)) issues.push("FORBIDDEN_RESULT_TERM");
  if (hasRepeatedConsultationSentence(text)) issues.push("REPEATED_SENTENCE");
  if (options.requireExpertParts === true) {
    const missingExpertParts = getMissingExpertParts(text);
    const coveredExpertParts = ASTROLOGY_EXPERT_PARTS.length - missingExpertParts.length;
    if (coveredExpertParts < ASTROLOGY_AI_MIN_EXPERT_PARTS) {
      issues.push(`MISSING_EXPERT_PARTS:${missingExpertParts.map((part) => part.id).join("|")}`);
    }
  }
  return issues;
}

function buildConsultationExpansionPrompt(originalPrompt, draft, minChars, missingExpertParts = []) {
  return [
    "아래 점성술 상담 초안을 같은 계산 근거 안에서 더 깊고 길게 다시 완성하세요.",
    `전체 본문은 공백을 제외하고 ${minChars.toLocaleString("ko-KR")}자 이상 ${ASTROLOGY_AI_MAX_RESULT_CHARS.toLocaleString("ko-KR")}자 이하이어야 합니다.`,
    missingExpertParts.length ? `특히 새롭게 보강할 흐름: ${missingExpertParts.map((part) => part.label).join(", ")}` : "",
    "새로운 행성, 하우스, 각도, 트랜짓을 지어내지 말고 초안과 계산 데이터에 있는 근거만 사용하세요.",
    "질문에 대한 직접 답변, 차트 근거, 삶에서 드러나는 장면, 선택 기준, 실천 조언, 따뜻한 마무리를 모두 자연스럽게 확장하세요.",
    "분량만 늘리지 말고, 빠진 흐름마다 실제 상담에서 새로 짚어 줄 장면과 판단 기준을 덧붙이세요.",
    "반복 문장으로 분량을 채우지 말고, 전문적이고 신비롭되 실제 상담처럼 정돈된 한국어로만 쓰세요.",
    "도구명, 작성 지시, 내부 절차, 저장 파일 형식, 진행 상태처럼 상담의 바깥을 드러내는 표현은 쓰지 마세요.",
    "",
    "[기존 지시와 계산 근거]",
    clean(originalPrompt, 36000),
    "",
    "[초안]",
    clean(draft, 32000),
  ].filter(Boolean).join("\n");
}

function buildConsultationCondensePrompt(originalPrompt, draft, minChars, maxChars) {
  return [
    "아래 점성술 상담문이 너무 길다면 핵심을 유지해 다시 정돈하세요.",
    `전체 본문은 공백을 제외하고 ${minChars.toLocaleString("ko-KR")}자 이상 ${maxChars.toLocaleString("ko-KR")}자 이하이어야 합니다.`,
    "태양·달·상승궁의 중심축, 개인 행성, 목성·토성, 주요 각도와 원소·모드, 하우스 또는 트랜짓, 상담 주제별 실천 기준은 반드시 남기세요.",
    "같은 의미의 반복 문단만 덜어내고, 차트 근거와 사용자의 질문에 닿는 상담 흐름은 유지하세요.",
    "새로운 행성, 하우스, 각도, 트랜짓을 지어내지 말고 기존 계산 근거 안에서만 정리하세요.",
    "",
    "[기존 지시와 계산 근거]",
    clean(originalPrompt, 24000),
    "",
    "[정돈할 상담문]",
    clean(draft, 42000),
  ].join("\n");
}

function sanitizeConsultationText(text) {
  let result = clean(text, ASTROLOGY_AI_SANITIZE_MAX_CHARS);
  FORBIDDEN_RESULT_PATTERNS.forEach((pattern) => {
    result = result.replace(pattern, "");
  });
  return koreanizeExpertTerms(result).replace(/\n{3,}/g, "\n\n").trim();
}

// R7 2026-10-11: inner parts still ended by inviting questions, so the reading closed three times.
const LAST_SENTENCE = /\s*([^.!?\n]+[.!?])\s*$/u;
const isClosingInvitation = (sentence) => /궁금|질문|이야기해|문의/u.test(sentence) && /언제든|편하게|있으신가요|있으시다면|있다면/u.test(sentence);
function dropClosingInvitation(text) {
  let body = String(text || "").trimEnd();
  for (let hit = LAST_SENTENCE.exec(body); hit && isClosingInvitation(hit[1]) && body.length > hit[0].length; hit = LAST_SENTENCE.exec(body)) {
    body = body.slice(0, hit.index).trimEnd();
  }
  return body;
}

function buildSectionPrompt(input, chart, section, repairLines = [], { traitPack = null, traitLevel = 0 } = {}) {
  const traitLines = traitPackLines(traitPack, section.key, { level: traitLevel, then: "이어서 질문에 답한 뒤 그 이유를 중심축으로 풀어 간다. 소제목은 이 첫 문단 뒤부터 쓴다." });
  const reasoningLines = section.reasoningKeys
    .map((key) => getReasoningSectionSpec(key))
    .filter(Boolean)
    .map((spec) => `- 소제목 「${spec.title}」 — 담을 내용: ${spec.guide} (최소 ${spec.minChars.toLocaleString("ko-KR")}자)`);

  return appendQuestionFit([
    "아래 사용자의 입력과 서버에서 계산된 서양 점성술 차트 데이터만 근거로, 긴 상담문 중 **지정된 한 부분만** 작성하세요.",
    // 시스템 지시는 마무리·추가 질문 안내를 요구하므로, 마지막 부분에만 맺음말을 허용해 두 지시가 부딪히지 않게 한다.
    section.key === ASTROLOGY_SECTIONS.at(-1).key
      ? "이 글은 상담문의 마지막 부분입니다. 인사말·전체 요약을 새로 쓰지 말고, 본문을 마친 뒤 1~2문장으로 상담을 맺으며 추가 질문을 자연스럽게 청하세요."
      : "이 글은 다른 부분과 이어 붙여 하나의 상담문이 됩니다. 인사말·전체 요약·맺음말을 새로 쓰지 말고 지정된 부분의 본문만 쓰세요.",
    "행성 이름을 나열하는 대신 차트의 긴장, 재능, 반복 패턴, 현실 조언을 상담형 문장으로 풀어 주세요.",
    "",
    ...buildSharedContextLines(input, chart),
    "",
    ...traitLines,
    `[이번에 쓸 부분] ${section.label}`,
    section.guide,
    `이 부분만으로 공백 제외 최소 ${section.minChars.toLocaleString("ko-KR")}자, 목표 ${section.targetMinChars.toLocaleString("ko-KR")}~${section.maxChars.toLocaleString("ko-KR")}자로 쓰세요.`,
    "분량을 채우려고 같은 문장을 반복하지 말고, 새로 짚을 장면과 판단 기준을 더하세요.",
    "도구명, 작성 지시, 내부 절차, 진행 상태처럼 상담의 바깥을 드러내는 표현은 쓰지 마세요.",
    reasoningLines.length ? "" : "",
    reasoningLines.length ? "[이 부분에 반드시 담을 근거 흐름 — 「」 안의 제목만 소제목으로 쓰고, '담을 내용'의 설명 문구는 소제목이나 본문에 옮겨 적지 마세요]" : "",
    ...reasoningLines,
    "",
    ...buildEvidenceRuleLines(buildAstrologyAnalysisBasis(chart)),
    ...(repairLines.length ? ["", "[보강 요청]", ...repairLines] : []),
  ].filter(Boolean).join("\n"), {service:'astrology-ai',question:input.userQuestion,owner:"opening_core",locale:input.locale});
}

/**
 * 섹션을 나눠 병렬 생성하고 하나의 상담문으로 조립한다.
 *
 * 반환 형태는 generateConsultation 과 같다({content, provider, model, quality}) —
 * 저장·렌더 경로가 산문 한 덩어리를 기대하므로 출력 계약을 바꾸지 않는다.
 * 분량 미달은 전체 재생성이 아니라 **모자란 섹션만** 다시 쓴다.
 */
async function generateSectionedConsultation(env, input, chart, options = {}) {
  const minLength = Math.max(0, Math.floor(Number(options.minLength || 0)));
  const maxLength = Math.max(0, Math.floor(Number(options.maxLength || 0)));
  const timeoutMs = ggulNativeTimeoutMs(env.ASTROLOGY_AI_TIMEOUT_MS, Math.min(45000, clampSyncLlmTimeoutMs(Number(env.ASTROLOGY_AI_TIMEOUT_MS))));
  const sectionMaxOutputTokens = Number(options.sectionMaxOutputTokens || env.ASTROLOGY_AI_SECTION_MAX_OUTPUT_TOKENS || ASTROLOGY_AI_SECTION_MAX_OUTPUT_TOKENS);
  const astrologyLlmCache = {
    store: createLlmCacheStore(env),
    deterministic: true,
    ttlSeconds: 30 * 24 * 60 * 60,
    keyExtra: "astrology-ai-sectioned-v1",
  };

  const runSection = async (section, repairLines, attempt) => {
    // CMS 오버라이드는 이 섹션의 계약 하한과 코드 기본값 사이에서만 움직인다(clampPromptModelConfig 주석).
    const modelConfig = await cmsPromptModelConfig(env, "astrology-ai", {
      minTokens: tokensRequiredForChars(section.maxChars),
      maxTokens: sectionMaxOutputTokens,
    });
    const systemPrompt = await resolveSystemPrompt(env, options.traitPack);
    const ai = await callGeminiText(env, traitPromptWithinBudget(systemPrompt, (traitLevel) => buildSectionPrompt(input, chart, section, repairLines, { traitPack: options.traitPack, traitLevel })), {
      systemPrompt,
      taskType: "fortune",
      temperature: modelConfig.temperature ?? options.temperature ?? 0.72,
      maxOutputTokens: modelConfig.maxOutputTokens ?? sectionMaxOutputTokens,
      timeoutMs,
      attempts: 1,
      fallbackToWorkersAI: options.fallbackToWorkersAI,
      // 섹션 단위 문턱 — 전체 목표가 아니라 이 섹션 목표의 30%.
      fallbackMinChars: Math.round(section.minChars * 0.3),
      cache: { ...astrologyLlmCache, keyExtra: `${astrologyLlmCache.keyExtra}-${section.key}-a${attempt}` },
    });
    const provider = clean(ai?.provider || "");
    const model = clean(ai?.model || "");
    if ((/mock/i.test(provider) || /mock/i.test(model) || ai?.isMock === true) && !isStagingLlmMockEnabled(env)) {
      const error = new Error(LLM_ERROR_MESSAGE);
      error.code = "MOCK_PROVIDER_BLOCKED";
      error.status = 503;
      throw error;
    }
    const sanitized = sanitizeConsultationText(ai?.text || "");
    const text = section.key === ASTROLOGY_SECTIONS.at(-1).key ? sanitized : dropClosingInvitation(sanitized);
    return { section, ok: ai?.ok === true, rawText: ai?.rawText || ai?.text || "", text: options.checkpoint ? normalizeNarrativeBody(text) : text, provider, model };
  };

  // 웨이브 1 — 전 섹션 동시 생성. 벽시계는 섹션 시간의 합이 아니라 가장 느린 섹션 하나.
  if (options.checkpoint) {
    const sections = { ...(options.sections || {}) };
    const attempts = { ...(options.attempts || {}) };
    const rawResponses = { ...(options.rawResponses || {}) };
    const validText = (section, text) => countPaidReportBodyChars(text) >= 40
      && countPaidReportBodyChars(text) <= section.hardMaxChars
      && !hasRepeatedReportPassage(text)
      && !getConsultationQualityIssues(text).length;
    const valid = section => validText(section, sections[section.key]?.text || "");
    // A section under minChars gets one length repair within its attempts; after that it is delivered as is
    // (ai-and-db.md: length shortfall is never fatal). R7 2026-10-10 shipped short sections without one.
    const accepted = section => valid(section)
      && (countPaidReportBodyChars(sections[section.key].text) >= section.minChars
        || Boolean(attempts[`${section.key}:lengthRepair`]) || Number(attempts[section.key] || 0) >= 2);
    const pending = ASTROLOGY_SECTIONS.filter(section => !accepted(section));
    if (pending.some(section => Number(attempts[section.key] || 0) >= 2)) {
      throw Object.assign(new Error("LLM_QUALITY_CHECK_FAILED"), { code: "LLM_QUALITY_CHECK_FAILED" });
    }
    const batch = pending.slice(0, PAID_LLM_PARTS_PER_REQUEST);
    for (const section of batch) {
      if (valid(section)) attempts[`${section.key}:lengthRepair`] = 1;
      attempts[section.key] = Number(attempts[section.key] || 0) + 1;
    }
    await options.checkpoint({ sections, attempts, rawResponses });
    let queue = Promise.resolve();
    const outcomes = await Promise.allSettled(batch.map(async section => {
      const repairLines = valid(section) ? [
        `직전 본문은 공백 제외 ${countPaidReportBodyChars(sections[section.key].text)}자입니다. 목표 ${section.targetMinChars}자까지 계산 근거와 구체적인 행동 조언을 보강하세요.`,
        "같은 문장을 반복하지 말고 빠진 해석을 더해 완결된 본문으로 다시 작성하세요.",
      ] : [];
      const row = await runSection(section, repairLines, attempts[section.key]);
      rawResponses[section.key] = row.rawText;
      queue = queue.catch(() => {}).then(() => options.checkpoint({ sections: { ...sections }, attempts: { ...attempts }, rawResponses: { ...rawResponses } }));
      await queue;
      if (row.ok && Number(attempts[section.key] || 0) >= 2 && !valid(section)) {
        // 마지막 허용 시도이고 받아 둔 초안도 없다: 되풀이·깨진 문장을 거부 사유로 쓰지 않고 덜어 낸 뒤 받는다(바뀌었으면 finalScrubbed 표시).
        // 받아 둔 초안이 있으면 종전대로 더 긴 유효 본문만 고른다.
        const priorText = Object.entries(sections).filter(([key]) => key !== section.key).map(([, value]) => value.text).join("\n\n");
        const scrubbed = scrubAstrologyFinalSectionText(row.text, priorText);
        if (scrubbed !== row.text) Object.assign(row, { text: scrubbed, finalScrubbed: true });
      }
      if (!row.ok || !validText(section, trimPaidReportText(row.text, section.hardMaxChars))) return;
      // Reject unsafe/repeated source text before trimming can hide it.
      if (hasRepeatedReportPassage(row.text) || getConsultationQualityIssues(row.text).length) return;
      const sourceText = row.text;
      row.text = trimPaidReportText(row.text, section.hardMaxChars);
      const otherText = Object.entries(sections).filter(([key]) => key !== section.key).map(([, value]) => value.text).join("\n\n");
      if (hasRepeatedReportPassage(`${otherText}\n\n${sourceText}`) || hasRepeatedReportPassage(`${otherText}\n\n${row.text}`)) return;
      if (valid(section) && countPaidReportBodyChars(sections[section.key].text) >= countPaidReportBodyChars(row.text)) return;
      sections[section.key] = row;
      const snapshot = { sections: { ...sections }, attempts: { ...attempts }, rawResponses: { ...rawResponses } };
      queue = queue.catch(() => {}).then(() => options.checkpoint(snapshot));
      await queue;
    }));
    const storageFailure = outcomes.find(row => row.status === "rejected" && row.reason?.code === "RESULT_STORAGE_UNAVAILABLE");
    if (storageFailure) throw storageFailure.reason;
    const content = ASTROLOGY_SECTIONS.map(section => sections[section.key]?.text || "").filter(Boolean).join("\n\n");
    const complete = ASTROLOGY_SECTIONS.every(accepted);
    // No total cap here: each section is already clipped at hardMaxChars, and headings/short list lines
    // count toward the total but not the section body — over-length never fails a paid delivery.
    const issues = complete ? getConsultationQualityIssues(content) : [];
    if (complete && (issues.length || hasRepeatedReportPassage(content))) {
      throw Object.assign(new Error("LLM_QUALITY_CHECK_FAILED"), { code: "LLM_QUALITY_CHECK_FAILED", issues });
    }
    return { content: complete && options.traitPack ? supplementAstrologyTraits(sections, options.traitPack) : content, complete, sections, attempts, provider: Object.values(sections)[0]?.provider || "", model: Object.values(sections)[0]?.model || "", quality: { charCount: countPaidReportBodyChars(content), minLength, maxLength } };
  }
  const results = await Promise.all(ASTROLOGY_SECTIONS.map((section) => runSection(section, [], 0)));

  // 웨이브 2 — 모자란 섹션만 다시 쓴다(전체 재생성 금지).
  const shortfall = results.filter((row) => !row.ok || countConsultationChars(row.text) < row.section.minChars);
  if (shortfall.length) {
    const repaired = await Promise.all(shortfall.map((row) => runSection(
      row.section,
      [
        `현재 이 부분은 공백 제외 ${countConsultationChars(row.text).toLocaleString("ko-KR")}자로 목표에 못 미칩니다.`,
        `${row.section.minChars.toLocaleString("ko-KR")}자 이상이 되도록 빠진 장면과 판단 기준을 새로 더해 다시 쓰세요.`,
      ],
      1,
    ).catch(() => null)));
    for (const candidate of repaired) {
      if (!candidate?.ok || !candidate.text) continue;
      const index = results.findIndex((row) => row.section.key === candidate.section.key);
      // 더 길어졌을 때만 채택한다 — 재시도가 더 짧아지는 경우가 있다.
      if (index >= 0 && countConsultationChars(candidate.text) > countConsultationChars(results[index].text)) {
        results[index] = candidate;
      }
    }
  }

  const usable = results.filter((row) => row.text);
  const content = usable.map((row) => row.text).join("\n\n");
  const finalProvider = usable.find((row) => row.provider)?.provider || "";
  const finalModel = usable.find((row) => row.model)?.model || "";

  if (!content) {
    console.error("[AstrologyAI] sectioned generation empty result", { sections: results.length });
    const error = new Error(LLM_ERROR_MESSAGE);
    error.code = "LLM_FAILED";
    error.status = 503;
    throw error;
  }

  const qualityIssues = getConsultationQualityIssues(content, { minLength, maxLength, requireExpertParts: options.requireExpertParts === true });
  const charCount = countConsultationChars(content);
  if (qualityIssues.length) {
    console.error("[AstrologyAI] sectioned generation quality check failed", {
      provider: finalProvider,
      model: finalModel,
      charCount,
      minLength,
      maxLength,
      issues: qualityIssues,
      sectionChars: results.map((row) => `${row.section.key}:${countConsultationChars(row.text)}`),
    });
    // 경량 보장 계약 — 단일 호출 경로와 같다. 렌더 가능하면 degrade 로 전달한다.
    if (!hasRenderableLlmText(content, { minChars: 400 })) {
      const error = new Error(LLM_ERROR_MESSAGE);
      error.code = "LLM_QUALITY_CHECK_FAILED";
      error.status = 503;
      throw error;
    }
    return { content, provider: finalProvider, model: finalModel, quality: { charCount, minLength, maxLength, degraded: true } };
  }

  return { content, provider: finalProvider, model: finalModel, quality: { charCount, minLength, maxLength } };
}

async function generateConsultation(env, prompt, options = {}) {
  const minLength = Math.max(0, Math.floor(Number(options.minLength || 180)));
  const maxLength = Math.max(0, Math.floor(Number(options.maxLength || 0)));
  const maxOutputTokens = Number(options.maxOutputTokens || 7000);
  // PREMIUM_GEMINI_TIMEOUT_MS(운영 45s)를 || 체인에 넣으면 큰 기본값이 죽는다(45s 단락 함정).
  // 공백 제외 1만~2만자(≈3만 토큰, gemini-2.5-flash ~200tok/s)는 150s가 필요하다.
  // 요청 안에서 생성을 끝내는 경로 — 엣지가 끊기 전에 우리가 먼저 답해야 한다.
  const timeoutMs = clampSyncLlmTimeoutMs(Number(env.ASTROLOGY_AI_TIMEOUT_MS));
  // 장문 초기 생성은 llama 폴백이 분량을 못 채워 시간만 낭비 → 호출부에서 폴백 차단 가능.
  const fallbackToWorkersAI = options.fallbackToWorkersAI;
  // 결정적(생년월일+카테고리 기반) 점성술 상담 → LLM 응답 캐시 + in-flight dedup.
  const astrologyLlmCache = {
    store: createLlmCacheStore(env),
    deterministic: true,
    ttlSeconds: 30 * 24 * 60 * 60,
    keyExtra: "astrology-ai-v1",
  };
  const ai = await callGeminiText(env, prompt, {
    systemPrompt: await resolveSystemPrompt(env),
    taskType: "fortune",
    temperature: options.temperature ?? 0.72,
    maxOutputTokens,
    timeoutMs,
    fallbackToWorkersAI,
    cache: astrologyLlmCache,
  });
  const provider = clean(ai?.provider || "");
  const model = clean(ai?.model || "");
  console.info("[AstrologyAI] provider selected", { provider, model });
  const isMock = (/mock/i.test(provider) || /mock/i.test(model) || ai?.isMock === true) && !isStagingLlmMockEnabled(env);
  let content = sanitizeConsultationText(ai?.text || "");
  let finalProvider = provider;
  let finalModel = model;
  if (!ai?.ok || isMock || !content) {
    console.error("[AstrologyAI] generation empty result", { provider, model, isMock, length: content.length, ok: ai?.ok === true });
    const error = new Error(LLM_ERROR_MESSAGE);
    error.code = isMock ? "MOCK_PROVIDER_BLOCKED" : "LLM_FAILED";
    error.status = 503;
    throw error;
  }

  let qualityIssues = getConsultationQualityIssues(content, { minLength, maxLength, requireExpertParts: options.requireExpertParts === true });
  // 잘림(MAX_TOKENS)은 글자수가 충분해도 문장이 끊긴 것이므로 확장/재생성 대상에 포함한다.
  const shouldExpand = ai?.truncated === true || qualityIssues.some((issue) => issue.startsWith("MIN_TOTAL_CHARS:") || issue.startsWith("MISSING_EXPERT_PARTS:"));
  if (shouldExpand) {
    const missingExpertParts = options.requireExpertParts === true ? getMissingExpertParts(content) : [];
    const repair = await callGeminiText(env, buildConsultationExpansionPrompt(prompt, content, minLength, missingExpertParts), {
      systemPrompt: await resolveSystemPrompt(env),
      taskType: "fortune",
      temperature: options.expandTemperature ?? 0.62,
      // 잘려서 재생성하는 경우 원본보다 여유 있는 토큰으로 완결시킨다.
      maxOutputTokens: Math.max(Number(options.expandMaxOutputTokens || 0), ai?.truncated ? Math.round(maxOutputTokens * 1.3) : maxOutputTokens, 14000),
      timeoutMs,
      fallbackToWorkersAI,
      cache: astrologyLlmCache,
    });
    const repairProvider = clean(repair?.provider || finalProvider);
    const repairModel = clean(repair?.model || finalModel);
    const repairIsMock = (/mock/i.test(repairProvider) || /mock/i.test(repairModel) || repair?.isMock === true) && !isStagingLlmMockEnabled(env);
    if (repairIsMock) {
      const error = new Error(LLM_ERROR_MESSAGE);
      error.code = "MOCK_PROVIDER_BLOCKED";
      error.status = 503;
      throw error;
    }
    const expanded = sanitizeConsultationText(repair?.text || "");
    if (repair?.ok && expanded) {
      content = countConsultationChars(expanded) >= countConsultationChars(content) ? expanded : `${content}\n\n${expanded}`;
      finalProvider = repairProvider;
      finalModel = repairModel;
    }
  }

  qualityIssues = getConsultationQualityIssues(content, { minLength, maxLength, requireExpertParts: options.requireExpertParts === true });
  if (maxLength > 0 && qualityIssues.some((issue) => issue.startsWith("MAX_TOTAL_CHARS:"))) {
    const repair = await callGeminiText(env, buildConsultationCondensePrompt(prompt, content, minLength, maxLength), {
      systemPrompt: await resolveSystemPrompt(env),
      taskType: "fortune",
      temperature: options.condenseTemperature ?? 0.48,
      maxOutputTokens: Math.max(Number(options.condenseMaxOutputTokens || 0), maxOutputTokens, 12000),
      timeoutMs,
      fallbackToWorkersAI,
      cache: astrologyLlmCache,
    });
    const repairProvider = clean(repair?.provider || finalProvider);
    const repairModel = clean(repair?.model || finalModel);
    const repairIsMock = (/mock/i.test(repairProvider) || /mock/i.test(repairModel) || repair?.isMock === true) && !isStagingLlmMockEnabled(env);
    if (repairIsMock) {
      const error = new Error(LLM_ERROR_MESSAGE);
      error.code = "MOCK_PROVIDER_BLOCKED";
      error.status = 503;
      throw error;
    }
    const condensed = sanitizeConsultationText(repair?.text || "");
    if (repair?.ok && condensed) {
      content = condensed;
      finalProvider = repairProvider;
      finalModel = repairModel;
    }
  }

  qualityIssues = getConsultationQualityIssues(content, { minLength, maxLength, requireExpertParts: options.requireExpertParts === true });
  if (qualityIssues.length) {
    console.error("[AstrologyAI] generation quality check failed", {
      provider: finalProvider,
      model: finalModel,
      charCount: countConsultationChars(content),
      minLength,
      maxLength,
      issues: qualityIssues,
    });
    // 경량 보장 계약: 분량/전문가파트 등 품질 미달이라도 렌더 가능한 상담문이 있으면 버리지 않고 degrade로 전달한다.
    if (!hasRenderableLlmText(content, { minChars: 400 })) {
      const error = new Error(LLM_ERROR_MESSAGE);
      error.code = "LLM_QUALITY_CHECK_FAILED";
      error.status = 503;
      throw error;
    }
    return {
      content,
      provider: finalProvider,
      model: finalModel,
      quality: {
        charCount: countConsultationChars(content),
        minLength,
        maxLength,
        degraded: true,
      },
    };
  }

  return {
    content,
    provider: finalProvider,
    model: finalModel,
    quality: {
      charCount: countConsultationChars(content),
      minLength,
      maxLength,
    },
  };
}

async function applyUsageOnce({ userId, sessionId, accessType, pricing, source }) {
  const existing = await AstrologyAiConsultation.findOne({ id: sessionId, userId }).select("usageAppliedAt idempotencyKey").lean();
  if (existing?.usageAppliedAt) return true;
  if (!existing?.idempotencyKey) throw resultStorageUnavailable(sessionId);
  if (accessType === "pass") {
    const user = await User.findById(userId).select("profileSubscription recentConsumeRequestIds").lean();
    const consumed = await consumePassForFeature({ user: user || {}, entitlement: resolveCanonicalEntitlement(user || {}),
      userId, featureKey: FEATURE_KEY, requestId: existing.idempotencyKey, coinCost: pricing.coinPrice });
    if (!consumed.covered) throw Object.assign(new Error("이용권 사용 한도를 확인해 주세요."),
      { code: passDenialCode(consumed.reason) || "PAYMENT_REQUIRED" });
  }
  if (source !== "billing-gate" && accessType === "subscription") {
    const error = new Error("A Payment Service access grant is required for monthly usage.");
    error.code = "PAYMENT_ACCESS_GRANT_REQUIRED";
    throw error;
  }
  await AstrologyAiConsultation.updateOne({ id: sessionId, userId, usageAppliedAt: null }, { $set: { usageAppliedAt: new Date() } });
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
    console.warn("[astrology-ai] execution guard start failed", { message: clean(error?.message || error, 300) });
    return null;
  });
  return result?.execution || null;
}

async function completeRefundableExecution(env, auth, idempotencyKey, sessionId) {
  await completeServiceExecution(env, auth.userId, {
    executionKey: `${FEATURE_KEY}:${idempotencyKey}`,
    requestId: `${FEATURE_KEY}:${idempotencyKey}`,
    sessionId,
    reportId: sessionId,
    metadata: { serviceKey: SERVICE_KEY, featureKey: FEATURE_KEY, sessionId },
  }).catch((error) => {
    console.warn("[astrology-ai] execution guard complete failed", { message: clean(error?.message || error, 300) });
  });
}

async function failRefundableExecution(env, auth, idempotencyKey, sessionId, error) {
  await failServiceExecution(env, auth.userId, {
    executionKey: `${FEATURE_KEY}:${idempotencyKey}`,
    requestId: `${FEATURE_KEY}:${idempotencyKey}`,
    sessionId,
    reportId: sessionId,
    reasonCode: clean(error?.code || "astrology_ai_generation_failed", 80),
    reasonMessage: clean(error?.message || LLM_ERROR_MESSAGE, 300),
    forceRefundOnClose: true,
  }).catch((refundError) => {
    console.error("[astrology-ai] execution guard refund failed", { message: clean(refundError?.message || refundError, 300) });
  });
}

// 카드 단건 결제로 연 상담이 실패했을 때의 자동 환불. 위 실행 가드로는 닿지 않는다 —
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
      clean(error?.code || "astrology_ai_generation_failed", 80),
      clean(error?.message || LLM_ERROR_MESSAGE, 300),
      "astrology_ai_generation",
    );
  } catch (refundError) {
    console.error("[astrology-ai] card auto-refund failed", { message: clean(refundError?.message || refundError, 300) });
    return { refunded: false, refundFailed: true, reason: clean(refundError?.message || refundError, 300) };
  }
}

const ASPECT_KO = { conjunction: "합", opposition: "충", square: "스퀘어", trine: "트라인", sextile: "섹스타일" };
const ASPECT_TONE = { trine: "positive", sextile: "positive", square: "caution", opposition: "caution", conjunction: "neutral" };

function pointText(point) {
  if (!point?.sign) return "";
  const degree = Number.isFinite(Number(point.degree)) ? ` ${Number(point.degree).toFixed(1)}°` : "";
  const house = Number.isFinite(Number(point.house)) ? ` · ${point.house}하우스` : "";
  return `${point.signKo || point.sign}${degree}${house}${point.retrograde ? " · 역행" : ""}`;
}

function balanceText(balance, labels) {
  return Object.entries(labels).map(([key, label]) => `${label} ${Number(balance?.[key] || 0)}`).join(" · ");
}

// 서버가 계산한 천궁도를 화면과 프롬프트가 함께 쓰는 근거 형태로 옮긴다.
function buildAstrologyAnalysisBasis(chart) {
  const planets = Array.isArray(chart?.planets) ? chart.planets : [];
  const byName = (name) => planets.find((planet) => planet.name === name) || null;
  const planetItem = (name) => {
    const planet = byName(name);
    return planet ? basisItem(PLANET_LABELS[name] || name, pointText(planet)) : null;
  };

  const coreItems = [
    chart?.sun ? basisItem("태양", pointText(chart.sun)) : null,
    chart?.moon ? basisItem("달", pointText(chart.moon)) : null,
    chart?.ascendant ? basisItem("상승궁", pointText(chart.ascendant)) : basisItem("상승궁", "출생시간 미상으로 확정하지 않음", { term: "상승궁", tone: "caution" }),
    chart?.mc ? basisItem("MC", pointText(chart.mc)) : null,
    chart?.chartRuler ? basisItem("차트 룰러", PLANET_LABELS[chart.chartRuler] || chart.chartRuler) : null,
  ];

  const personalItems = ["Mercury", "Venus", "Mars"].map(planetItem);
  const socialItems = ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"].map(planetItem);

  const balanceItems = [
    basisItem("원소", balanceText(chart?.elementBalance, { fire: "불", earth: "흙", air: "공기", water: "물" })),
    basisItem("양식", balanceText(chart?.modalityBalance, { cardinal: "활동", fixed: "고정", mutable: "변통" })),
    chart?.houseSystem ? basisItem("하우스 시스템", chart.birthTimeUnknown ? "출생시간 미상으로 제한" : chart.houseSystem) : null,
  ];

  const aspectItems = (Array.isArray(chart?.majorAspects) ? chart.majorAspects : []).slice(0, 8).map((aspect) => basisItem(
    `${PLANET_LABELS[aspect.planetA] || aspect.planetA} ${ASPECT_KO[aspect.aspect] || aspect.aspect} ${PLANET_LABELS[aspect.planetB] || aspect.planetB}`,
    Number.isFinite(Number(aspect.orb)) ? `오브 ${Number(aspect.orb).toFixed(2)}°` : "정확 각도",
    { term: "어스펙트", tone: ASPECT_TONE[aspect.aspect] || "neutral" },
  ));

  const transitItems = (chart?.transits?.majorAspectsToNatal || []).slice(0, 6).map((aspect) => basisItem(
    `트랜짓 ${PLANET_LABELS[aspect.transitPlanet] || aspect.transitPlanet} ${ASPECT_KO[aspect.aspect] || aspect.aspect} 출생 ${PLANET_LABELS[aspect.natalPlanet] || aspect.natalPlanet}`,
    Number.isFinite(Number(aspect.orb)) ? `오브 ${Number(aspect.orb).toFixed(2)}°` : "접근 중",
    { term: "트랜싯", tone: ASPECT_TONE[aspect.aspect] || "neutral" },
  ));

  return buildAnalysisBasisPayload({
    featureKey: FEATURE_KEY,
    groups: [
      basisGroup("core", "차트의 중심축", coreItems, { hint: "태양은 방향, 달은 감정의 결, 상승궁은 남에게 보이는 첫인상입니다." }),
      basisGroup("personal", "개인 행성", personalItems, { hint: "생각·애정·행동 방식이 어떤 무대에서 드러나는지 봅니다." }),
      basisGroup("social", "사회·세대 행성", socialItems, { hint: "성장 과제와 시대적 배경이 어디에 걸려 있는지 봅니다." }),
      basisGroup("balance", "기질의 균형", balanceItems, { hint: "어느 원소와 양식이 몰리고 비었는지가 기본 반응 방식을 알려 줍니다." }),
      basisGroup("aspects", "주요 각도", aspectItems, { hint: "트라인·섹스타일은 흐름을 매끄럽게, 스퀘어·충은 긴장을 만들되 성장을 밀어붙입니다." }),
      basisGroup("transit", "지금 하늘의 접촉", transitItems, { hint: "확정된 사건이 아니라 지금 활성화된 주제를 가리킵니다." }),
    ],
    stages: [
      basisStage("natal", "출생 하늘을 세우는 중", "태양·달·상승궁·MC", ["core"]),
      basisStage("planets", "행성을 배치하는 중", "개인·사회 행성과 하우스", ["personal", "social"]),
      basisStage("pattern", "기질의 균형을 재는 중", "원소와 양식 분포", ["balance"]),
      basisStage("aspects", "각도를 잇는 중", "주요 어스펙트", ["aspects"]),
      basisStage("transit", "지금 하늘을 겹치는 중", "현재 트랜싯", ["transit"]),
    ],
    uncertainty: chart?.birthTimeUnknown ? { birthTimeUnknown: true } : undefined,
  });
}

function publicSession(doc) {
  const raw = typeof doc?.toObject === "function" ? doc.toObject() : doc;
  return {
    ok: true,
    id: clean(raw?.id || raw?._id),
    sessionId: clean(raw?.id || raw?._id),
    status: clean(raw?.status),
    saved: raw?.status === "completed",
    idempotencyKey: clean(raw?.idempotencyKey, 180),
    completedSections: ASTROLOGY_SECTIONS.filter(section => raw?.llmMeta?.sections?.[section.key]?.text).map(section => section.key),
    accessType: clean(raw?.accessType),
    birthInfo: raw?.birthInfo || null,
    topic: clean(raw?.topic),
    userQuestion: clean(raw?.userQuestion),
    astrologyChart: raw?.astrologyChart || null,
    // 차트는 예전부터 저장돼 있었으므로 이 변경 이전에 만들어진 상담도 근거 패널을 그대로 얻는다.
    analysisBasis: raw?.astrologyChart ? buildAstrologyAnalysisBasis(raw.astrologyChart) : null,
    chartHighlights: {
      sun: raw?.astrologyChart?.sun || null,
      moon: raw?.astrologyChart?.moon || null,
      ascendant: raw?.astrologyChart?.ascendant || null,
      chartRuler: raw?.astrologyChart?.chartRuler || "",
      keywords: raw?.astrologyChart?.consultationKeywords || [],
    },
    messages: Array.isArray(raw?.messages) ? raw.messages.map((message) => ({
      role: message.role,
      content: message.content,
      createdAt: message.createdAt,
    })) : [],
    createdAt: raw?.createdAt,
    updatedAt: raw?.updatedAt,
  };
}

async function handleEnsureAccess(request, env) {
  const body = await readJson(request);
  const normalized = normalizeInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);
  const idempotencyKey = readIdempotencyKey(request, body);
  if (idempotencyKey.length < 12) return invalidInput(INVALID_INPUT_MESSAGE);
  console.info("[AstrologyAI] access check started", { route: "/api/astrology-ai/ensure-access", requestId: idempotencyKey });
  // 인증하면서 접근 판정에 필요한 필드까지 한 번에 읽어 authUserDoc로 받는다(resolveEnsureAccess의 재조회 제거).
  const auth = await getOptionalUserFromRequest(request, env, {
    surfaceDbInfraError: true,
    userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION,
  });
  if (!auth) {
    console.warn("[AstrologyAI] access check failed", { route: "/api/astrology-ai/ensure-access", requestId: idempotencyKey, reason: "LOGIN_REQUIRED" });
    return loginRequired();
  }
  const pricing = getPricing();
  if (!nativeTossContext(request)) await registerPreparedGgulDelivery(env, { service: 'astrology-ai', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash, body });
  const access = nativeTossContext(request) ? await nativeTossContext(request).access(body,normalized,idempotencyKey) : await resolveEnsureAccess(env, auth, pricing, idempotencyKey, normalized.inputHash);
  if (access.ok) {
    console.info("[AstrologyAI] access check success", { route: "/api/astrology-ai/ensure-access", requestId: idempotencyKey, accessType: access.accessType });
    return json({
      ok: true,
      accessToken: nativeTossContext(request) ? "" : await createAccessToken(env, {
        userId: auth.userId,
        accessType: access.accessType,
        idempotencyKey,
        inputHash: normalized.inputHash,
        paymentId: access.paymentId || "",
      }),
      accessType: access.accessType,
    });
  }
  if (access.reason === "LOGIN_REQUIRED") {
    console.warn("[AstrologyAI] access check failed", { route: "/api/astrology-ai/ensure-access", requestId: idempotencyKey, reason: "LOGIN_REQUIRED" });
    return loginRequired();
  }
  console.warn("[AstrologyAI] access check failed", { route: "/api/astrology-ai/ensure-access", requestId: idempotencyKey, reason: "PAYMENT_REQUIRED" });
  if(nativeTossContext(request))return json({ok:false,reason:'PAYMENT_REQUIRED',paymentPayload:{featureKey:FEATURE_KEY}},{status:402});
  return paymentRequired(pricing, idempotencyKey);
}

async function saveAstrologyDelivery(filter, fields, resultId) {
  try {
    const saved = await AstrologyAiConsultation.findOneAndUpdate(filter, { $set: fields }, { new: true }).lean();
    if (!saved?.id) throw resultStorageUnavailable(resultId);
    const confirmed = await AstrologyAiConsultation.findOne({ id: resultId, userId: filter.userId }).lean();
    if (!confirmed || Object.entries(fields).some(([key, value]) => JSON.stringify(confirmed[key]) !== JSON.stringify(value))) throw resultStorageUnavailable(resultId);
    return confirmed;
  } catch { throw resultStorageUnavailable(resultId); }
}

async function handleStart(request, env, _routeContext = null, recoveryAuth = null) {
  let body = await readJson(request);
  const auth = recoveryAuth || await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  await connectDb(env);
  let existing = null;
  if (body.resumeSessionId) {
    existing = await AstrologyAiConsultation.findOne({ id: clean(body.resumeSessionId, 120), userId: auth.userId }).lean();
    if (!existing) return invalidInput(RESULT_NOT_FOUND_MESSAGE, 404);
    if (!nativeTossContext(request) && existing.accessSource === 'toss') return invalidInput(RESULT_NOT_FOUND_MESSAGE, 404);
    if (nativeTossContext(request)) await nativeTossContext(request).assertStored(existing);
    if (existing.status === "completed") return json(publicSession(existing));
    if (!existing.llmMeta?.resumeBody) return invalidInput(INVALID_INPUT_MESSAGE, 409);
    body = { ...existing.llmMeta.resumeBody, idempotencyKey: existing.idempotencyKey };
  }
  const normalized = normalizeInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);
  const idempotencyKey = existing?.idempotencyKey || readIdempotencyKey(request, body);
  if (idempotencyKey.length < 12) return invalidInput(INVALID_INPUT_MESSAGE);
  if (!nativeTossContext(request)) await assertPreparedGgulInput(env, { service: 'astrology-ai', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash });
  existing ||= await AstrologyAiConsultation.findOne({ userId: auth.userId, idempotencyKey }).lean();
  if(existing?.accessSource === 'toss' && !nativeTossContext(request)) return invalidInput(RESULT_NOT_FOUND_MESSAGE, 404);
  if(existing && nativeTossContext(request)) await nativeTossContext(request).assertStored(existing);
  if (existing && clean(existing.inputHash) !== normalized.inputHash) return invalidInput("같은 요청 키로 다른 상담 정보를 사용할 수 없습니다.", 409);
  if (existing?.status === "completed") return json(publicSession(existing));
  if (existing?.status === "generation_failed" && !nativeTossContext(request)) {
    const retry = astrologyRetryPayload(request, existing);
    return json({ ok: false, reason: "GENERATION_FAILED", message: retry.retry ? LLM_RETRY_MESSAGE : LLM_ERROR_MESSAGE, ...retry }, { status: 409 });
  }
  if (existing?.status === "generating" && !existing.llmMeta?.resumeBody && Date.now() - new Date(existing.updatedAt || existing.createdAt).getTime() < ggulNativeLeaseMs(env, 120000)) return json({ ...publicSession(existing), retryable: true }, { status: 202 });
  const pricing = getPricing();
  const settlementModels = { User, Payment, PaidExecutionRecord, PointHistory, MonthlyCreditLedger };
  const startAccess = await resolveStartAccess({ request, env, auth, body, normalized, pricing, idempotencyKey });
  // 이용권으로 시작해 본문까지 만든 상담(delivery_pending)은 그 뒤 한도 소진으로 재확인이 거절돼도 전달한다(환불·탈퇴·취소 증빙은 제외, fail-closed).
  const resumeSettlement = !startAccess.ok && !nativeTossContext(request) ? await lateAccessDenialSettlement({ fresh: startAccess, doc: existing, userId: auth.userId, idempotencyKey, service: "astrology-ai", models: settlementModels }) : null;
  if (!startAccess.ok && !resumeSettlement) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED", message: PAYMENT_VERIFY_FAILED_MESSAGE }, { status: 402 });
  const access = startAccess.ok ? startAccess : { ok: true, accessType: existing.accessType, paymentId: clean(existing.paymentId, 160), source: "late-access-settlement" };
  // 결제 증빙 1건 = 상담 1건(2026-10-16). 서버가 찾은 결제 문서·월정석 원장 ID 만 묶는다(이용권·관리자는 건너뜀).
  const evidenceIds = [access.paymentDocId, access.claimEvidenceId];
  if (!nativeTossContext(request)) {
    const evidenceClaim = await claimRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds, featureKey: FEATURE_KEY });
    if (!evidenceClaim.ok) return json(evidenceClaimErrorBody(evidenceClaim), { status: evidenceClaim.status });
  }
  const sessionId = existing?.id || `astroai_${randomUUID()}`;
  const lease = randomUUID();
  const now = new Date();
  const owner = { id: sessionId, userId: auth.userId };
  let doc;
  try {
    if (existing) {
      doc = await AstrologyAiConsultation.findOneAndUpdate({ ...owner, status: nativeTossContext(request) ? { $ne: "completed" } : { $nin: ["completed", "generation_failed"] }, $or: [{ generationLease: "" }, { generationLease: { $exists: false } }, { updatedAt: { $lt: new Date(Date.now() - ggulNativeLeaseMs(env, 120000)) } }] }, { $set: { generationLease: lease, ...(nativeTossContext(request) && existing.status === "generation_failed" ? {status:"generating",generationError:null} : {}) } }, { new: true }).lean();
      if (!doc) return json({ ...publicSession(existing), status: "generating", retryable: true }, { status: 202 });
    } else {
      const resumeBody = { ...body, idempotencyKey };
      delete resumeBody.accessToken;
      doc = await AstrologyAiConsultation.create({ ...owner, idempotencyKey, inputHash: normalized.inputHash, birthInfo: normalized.input.birthInfo, topic: normalized.input.topic, userQuestion: normalized.input.userQuestion, accessType: access.accessType, accessSource: nativeTossContext(request) ? "toss" : "", paymentId: clean(access.paymentId, 160), messages: [], status: "generating", generationLease: lease,
        // 성향 2판은 새 한국어 상담에만 고정한다. 묶음은 차트를 처음 계산할 때 한 번 만든다.
        llmMeta: { resumeBody, sections: {}, attempts: {}, ...(traitPackOn(env, SERVICE_KEY, storedAiLocale({ llmMeta: { resumeBody } })) ? { traitFirst: TRAIT_FIRST_META_V2 } : {}) } });
      doc = typeof doc.toObject === "function" ? doc.toObject() : doc;
    }
  } catch (error) {
    if (error?.code === 11000) {
      const toss=nativeTossContext(request);
      if(!toss)return json({ ok: true, sessionId, status: "generating", retryable: true }, { status: 202 });
      const duplicate=await AstrologyAiConsultation.findOne({userId:auth.userId,idempotencyKey}).lean();
      if(!duplicate?.id)return json(resultStorageFailurePayload(resultStorageUnavailable(sessionId)),{status:503});
      await toss.assertStored(duplicate);
      if(clean(duplicate.inputHash)!==normalized.inputHash)return invalidInput("같은 요청 키로 다른 상담 정보를 사용할 수 없습니다.",409);
      return duplicate.status==='completed'?json(publicSession(duplicate)):json({...publicSession(duplicate),retryable:true},{status:202});
    }
    return json(resultStorageFailurePayload(resultStorageUnavailable(sessionId)), { status: 503 });
  }
  const locked = { ...owner, generationLease: lease, status: { $ne: "completed" } };
  // 차트 계산까지 끝난 뒤의 생성 실패만 다시 시도 보류 대상이다. 계산 실패는 기존 즉시 환불을 유지한다.
  let calculated = false;
  try {
    if (await deferStoredGgulDelivery(env, 'astrology-ai', auth.userId, sessionId, access.accessType)) return json({ ...publicSession(doc), retryable: true }, { status: 202 });
    if(!nativeTossContext(request))await startRefundableExecution(env, auth, access, idempotencyKey, sessionId, pricing);
    if (doc.status !== "delivery_pending") {
      if (!doc.llmMeta?.resumeBody) {
        const resumeBody = { ...body, idempotencyKey };
        delete resumeBody.accessToken;
        doc = await saveAstrologyDelivery(locked, { llmMeta: { ...doc.llmMeta, resumeBody } }, sessionId);
      }
      const traitSource = doc.llmMeta?.traitFirst === TRAIT_FIRST_META_V2 && !doc.llmMeta.traitPack ? collectTraitProfiles() : null;
      const basis = await resolveExpertCalculation('astrology', doc.astrologyChart, () => calculateAstrologyChart(env, normalized, request.url, traitSource ? { onTraitSource: traitSource.onTraitSource } : {}), { env, snapshot: doc.llmMeta?.engineFacts, existing: Boolean(existing), input: normalized.input });
      const chart = basis.value;
      calculated = true;
      const traitPack = traitSource ? buildTraitPack({ profiles: traitSource.profiles(), chapters: ASTROLOGY_TRAIT_CHAPTERS }) : null;
      const newMeta = { ...(basis.engineFacts ? { engineFacts: basis.engineFacts } : {}), ...(traitPack ? { answerVoice: TRAIT_PACK_VOICE, traitPack } : {}) };
      doc = await saveAstrologyDelivery(locked, { astrologyChart: chart, ...(Object.keys(newMeta).length ? { llmMeta: { ...doc.llmMeta, ...newMeta } } : {}) }, sessionId);
      const generated = await runWithAiLocale(storedAiLocale(doc), async () => generateSectionedConsultation(env, normalized.input, chart, {
        minLength: ASTROLOGY_AI_MIN_RESULT_CHARS, maxLength: ASTROLOGY_AI_MAX_RESULT_CHARS,
        sectionMaxOutputTokens: ASTROLOGY_AI_SECTION_MAX_OUTPUT_TOKENS, fallbackToWorkersAI: false,
        sections: doc.llmMeta?.sections, attempts: doc.llmMeta?.attempts, rawResponses: doc.llmMeta?.rawResponses, traitPack: traitPackOf(doc.llmMeta?.traitPack),
        checkpoint: async ({ sections, attempts, rawResponses }) => {
          const content = ASTROLOGY_SECTIONS.map(section => sections[section.key]?.text || "").filter(Boolean).join("\n\n");
          doc = await saveAstrologyDelivery(locked, {
            llmMeta: { ...doc.llmMeta, sections, attempts, rawResponses },
            messages: [{ role: "user", content: normalized.input.userQuestion || normalized.input.topic, createdAt: now }, { role: "assistant", content, createdAt: now }],
          }, sessionId);
        },
      }));
      doc = await saveAstrologyDelivery(locked, {
        status: generated.complete ? "delivery_pending" : "partial",
        llmMeta: { ...doc.llmMeta, provider: generated.provider, model: generated.model, quality: generated.quality },
        // 보강한 본문은 여기서 한 번 저장한다(묶음이 없으면 위에서 저장한 본문 그대로).
        ...(generated.complete && traitPackOf(doc.llmMeta?.traitPack) ? { messages: [{ role: "user", content: normalized.input.userQuestion || normalized.input.topic, createdAt: now }, { role: "assistant", content: generated.content, createdAt: now }] } : {}),
      }, sessionId);
      if (!generated.complete) return json({ ...publicSession(doc), retryable: true }, { status: 202 });
    }
    // 결과 저장 장애는 생성 실패 환불 대상이 아니다. 원래 결제 증빙은 완료 직전 다시 확인한다.
    const recheck = resumeSettlement ? null : await resolveStartAccess({ request, env, auth, body, normalized, pricing, idempotencyKey });
    let usageSettlement = resumeSettlement || (recheck.ok || nativeTossContext(request) ? null : await lateAccessDenialSettlement({ fresh: recheck, doc, userId: auth.userId, idempotencyKey, service: "astrology-ai", models: settlementModels }));
    if (!recheck?.ok && !usageSettlement) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
    const fresh = recheck?.ok ? recheck : access;
    // 늦은 이용권 차감이 한도·자격 사유로 거절돼도 만든 결과는 전달한다. 일시 장애는 delivery_pending 으로 재시도시킨다.
    // 재확인이 이미 한도 거절로 정산(usageSettlement)됐으면 차감을 다시 시도하지 않는다.
    try { if(!nativeTossContext(request) && !usageSettlement) await applyUsageOnce({ userId: auth.userId, sessionId, accessType: fresh.accessType, pricing, source: fresh.source }); }
    catch (settleError) {
      usageSettlement = lateUsageSettlementFailure(settleError, { service: "astrology-ai", sessionId, accessType: fresh.accessType });
      if (!usageSettlement) throw resultStorageUnavailable(sessionId);
    }
    doc = await saveAstrologyDelivery(locked, { status: "completed", generationLease: "", ...(usageSettlement ? { llmMeta: { ...doc.llmMeta, ...usageSettlement } } : {}) }, sessionId);
    if(!nativeTossContext(request)) await recordSuccessfulUsage(auth, idempotencyKey, fresh, sessionId, pricing).catch(error => console.warn("[astrology-ai] usage bookkeeping failed", { code: error?.code }));
    if(!nativeTossContext(request)) await completeRefundableExecution(env, auth, idempotencyKey, sessionId);
    return json(publicSession(doc));
  } catch (error) {
    if (['EXPERT_CALCULATION_MISMATCH', 'ENGINE_FACT_SNAPSHOT_INVALID'].includes(error?.code)) return json({ ok: false, reason: error.code }, { status: 409 });
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    if(nativeTossContext(request) && (error?.status === 401 || error?.status === 403)) return json({ok:false,reason:error.code||"ACCESS_DENIED"},{status:error.status});
    // 완성 본문이 있으면(delivery_pending) 일시 장애로 덮거나 환불하지 않는다 — 같은 전달을 다시 시도한다.
    if (doc?.status === "delivery_pending") return json(resultStorageFailurePayload(resultStorageUnavailable(sessionId)), { status: 503 });
    const generationError = { code: clean(error?.code || "GENERATION_FAILED", 80) };
    // 2026-11-20 R10 다시 시도 우선(사용자 요청 "대표 상담, 전문가 상담은 그렇게 가능하도록해"): 웹 결제 건은 바로 환불하지 않고
    // 창(생성 + 7일) 안에서 무료 다시 시도를 연다. 증빙 claim·실행 가드·이용권·카드는 보류 동안 그대로 둔다(다시 시도가 같은 증빙을 재확인).
    // 표지를 못 남기면 아래 기존 즉시 환불로 간다(fail-closed). Toss 네이티브·계산 실패·창 경과는 기존 즉시 환불.
    const retryable = calculated ? astrologyRetryMeta(request, doc, error, access) : null;
    if (retryable) {
      try {
        const failed = await saveAstrologyDelivery(locked, { status: "generation_failed", generationError, llmMeta: { ...doc.llmMeta, retryable } }, sessionId);
        console.warn("[astrology-ai] generation held for retry", { sessionId, code: generationError.code });
        return json({ ok: false, reason: "LLM_ERROR", message: LLM_RETRY_MESSAGE, ...astrologyRetryPayload(request, failed) }, { status: 503 });
      } catch { /* 아래 즉시 환불 */ }
    }
    // 보류 표지 저장이 실패했으면 표지 없는 llmMeta 로 덮는다(환불된 건이 다시 시도로 열리지 않게).
    await saveAstrologyDelivery(locked, { status: "generation_failed", generationError, ...(retryable ? { llmMeta: doc.llmMeta } : {}) }, sessionId);
    if(!nativeTossContext(request)) await releaseRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds });
    if(!nativeTossContext(request)) await failRefundableExecution(env, auth, idempotencyKey, sessionId, error);
    // 결제 화면 pass-check 가 미리 차감한 이용권은 실행 문서가 없다 — 같은 (기능, requestId) 증빙으로 되돌린다.
    if(!nativeTossContext(request) && access?.source === "pass-receipt") await refundPassUseEvidence({ userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, refundId: `astrology-ai:${idempotencyKey}` })
      .catch(refundError => console.error("[astrology-ai] pass refund failed", { message: clean(refundError?.message || refundError, 300) }));
    const refund = nativeTossContext(request) ? {refunded:false} : await refundCardPaymentOnFailure(env, auth, access, error);
    const calculationError = clean(error?.code).startsWith("ASTRO_") || Number(error?.status) === 400;
    return json({ ok: false, reason: calculationError ? "CALCULATION_ERROR" : "LLM_ERROR", message: refund.refunded ? CARD_REFUNDED_MESSAGE : calculationError ? CALCULATION_ERROR_MESSAGE : LLM_ERROR_MESSAGE }, { status: calculationError ? 422 : 503 });
  } finally {
    await AstrologyAiConsultation.updateOne({ ...owner, generationLease: lease }, { $set: { generationLease: "" } }).catch(() => {});
  }
}

async function handleResult(request, env, pathId = "") {
  const url = new URL(request.url);
  const rawId = pathId || url.searchParams.get("id") || "";
  let resultId = "";
  try {
    resultId = clean(decodeURIComponent(rawId), 120);
  } catch (_) {
    resultId = clean(rawId, 120);
  }
  if (!resultId) return invalidInput(RESULT_NOT_FOUND_MESSAGE, 404);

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
  const consultation = await AstrologyAiConsultation.findOne({
    id: resultId,
    userId: auth.userId,
  }).lean();
  if (!consultation) {
    return json({ ok: false, reason: "RESULT_NOT_FOUND", message: RESULT_NOT_FOUND_MESSAGE }, { status: 404 });
  }
  if(!nativeTossContext(request) && consultation.accessSource === 'toss')return json({ok:false,reason:'RESULT_NOT_FOUND',message:RESULT_NOT_FOUND_MESSAGE},{status:404});
  if(nativeTossContext(request)) await nativeTossContext(request).assertStored(consultation);
  // 생성 중이면 202로 알려 클라이언트 폴링이 수렴하게 한다(start의 202 바디와 동일 형태).
  if (["generating", "partial", "delivery_pending"].includes(consultation.status)) {
    if (consultation.llmMeta?.resumeBody) {
      const body = consultation.llmMeta.resumeBody;
      const access = await resolveStartAccess({ request, env, auth, body, normalized: normalizeInput(body), pricing: getPricing(), idempotencyKey: consultation.idempotencyKey });
      if (!access.ok) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
    }
    return json(
      { ...publicSession(consultation), retryable: true, message: "저장된 분석부터 이어서 생성합니다." },
      { status: 202, headers: { "Retry-After": "3" } },
    );
  }
  if (consultation.status !== "completed") {
    const retry = astrologyRetryPayload(request, consultation);
    return json({ ok: false, reason: "GENERATION_FAILED", message: retry.retry ? LLM_RETRY_MESSAGE : LLM_ERROR_MESSAGE, ...retry }, { status: 409 });
  }
  if (!nativeTossContext(request) && await isStoredPaidResultRevoked(auth.userId, FEATURE_KEY, consultation)) {
    return json({ ok: false, reason: "PAYMENT_REVOKED", retryable: false }, { status: 403 });
  }

  const payload = publicSession(consultation);
  const assistantContent = payload.messages.find((message) => message.role === "assistant")?.content || "";
  if (!assistantContent.trim()) {
    console.error("[AstrologyAI] generation empty result", { resultId });
    return json({ ok: false, reason: "RESULT_EMPTY", message: LLM_ERROR_MESSAGE }, { status: 409 });
  }
  return json(payload);
}

// 계산 근거만 즉시 돌려준다 — LLM 미호출, DB 접근 없음, 과금 없음.
// 신원 확인은 로컬 JWT 검증만 써서 Mongo를 건드리지 않고, 트랜싯은 건너뛰어 대기 화면을 빨리 채운다.
async function handleBasis(request, env) {
  const userId = nativeTossContext(request)?.auth?.userId || await peekAccessTokenUserId(request, env);
  if (!userId) return loginRequired();

  const normalized = normalizeInput(await readJson(request));
  if (!normalized.ok) return invalidInput(normalized.message || INVALID_INPUT_MESSAGE);

  try {
    const chart = await calculateAstrologyChart(env, normalized, request.url, { skipTransits: true });
    return json(buildAstrologyAnalysisBasis(chart));
  } catch (error) {
    console.warn("[astrology-ai] basis failed", { message: clean(error?.message || error, 300) });
    return json({ ok: false, reason: "CALCULATION_FAILED" }, { status: 503 });
  }
}

// 2026-11-20 R10 다시 시도 우선(베다점 R10 과 같은 정책). 환불 시각 = 생성 + 7일, 고객 요청 때는 즉시.
function astrologyRetryMeta(request, doc, error, access) {
  if (nativeTossContext(request) || doc?.accessSource === "toss") return null;
  const meta = retryableFailureMeta(doc || {}, Date.now(), clean(error?.code || "LLM_ERROR", 40));
  return meta ? { ...meta, access: astrologyRefundAccessSnapshot(access) } : null;
}
// 보류 뒤 정산이 요청 없이도 같은 증빙을 되돌릴 수 있게 실패 당시의 접근 증빙만 남긴다(토큰·결제 원문 없음).
function astrologyRefundAccessSnapshot(access = {}) {
  const out = {};
  for (const key of ["accessType", "paymentId", "paymentDocId", "claimEvidenceId", "source"]) if (access[key]) out[key] = clean(access[key], 180);
  return out;
}
// 응답용 다시 시도 상태. 최상위 retryable 은 클라이언트에서 "자동으로 계속 조회"라는 뜻이라 쓰지 않는다.
function astrologyRetryPayload(request, doc) {
  if (nativeTossContext(request) || doc?.accessSource === "toss") return {};
  const state = publicRetryState(doc, Date.now());
  const sessionId = String(doc?.id || "");
  return state ? { sessionId, refunded: false, retry: { available: true, refundAt: state.refundAt, sessionId } } : {};
}
// 다시 시도는 상한(2)을 다 쓰고도 본문이 없는 섹션만 시도 수를 새로 연다. 받아들인 섹션·분량 보완 기록(key:lengthRepair)은 그대로 둔다.
export function astrologyRetryReset(fresh) {
  const attempts = { ...(fresh?.llmMeta?.attempts || {}) };
  const sections = fresh?.llmMeta?.sections || {};
  for (const [key, value] of Object.entries(attempts)) {
    if (key.includes(":") || Number(value || 0) < 2 || sections[key]?.text) continue;
    attempts[key] = 0;
  }
  return { "llmMeta.attempts": attempts };
}
async function astrologyRetryOwner(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth?.userId) return { response: loginRequired() };
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId || body?.resultId, 120);
  if (!sessionId) return { response: notFound() };
  await connectDb(env);
  const owner = { id: sessionId, userId: auth.userId };
  const stored = await AstrologyAiConsultation.findOne(owner).lean();
  if (!stored || stored.accessSource === "toss") return { response: notFound() };
  return { owner };
}
// 다시 시도(무료): 같은 소유자의 보류 건만 이어쓰기(partial)로 되돌리고 기존 재개 경로(resumeSessionId)로 돈다.
async function handleRetry(request, env) {
  if (nativeTossContext(request)) return json({ ok: false, reason: "RETRY_NOT_AVAILABLE", message: LLM_ERROR_MESSAGE }, { status: 409 });
  const { response, owner } = await astrologyRetryOwner(request, env);
  if (response) return response;
  const reopened = await reopenRetryableConsultation(AstrologyAiConsultation, owner, Date.now(), { reset: astrologyRetryReset });
  if (!reopened.ok && reopened.reason !== "CONFLICT") {
    const latest = await AstrologyAiConsultation.findOne(owner).lean().catch(() => null);
    if (!latest) return notFound();
    if (latest.status === "completed") return json(publicSession(latest));
    return json({ ok: false, reason: reopened.reason, message: LLM_ERROR_MESSAGE, ...astrologyRetryPayload(request, latest) }, { status: 409 });
  }
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  return handleStart(new Request(request.url, { method: "POST", headers, body: JSON.stringify({ resumeSessionId: owner.id }) }), env);
}
// 고객 환불 요청: 보류 건을 환불 대상으로 넘기고 바로 정산을 시도한다(실패해도 환불 크론이 이어 정산).
async function handleRefundRequest(request, env) {
  if (nativeTossContext(request)) return json({ ok: false, reason: "REFUND_REQUEST_NOT_AVAILABLE" }, { status: 409 });
  const { response, owner } = await astrologyRetryOwner(request, env);
  if (response) return response;
  const marked = await markRetryableRefundDue(AstrologyAiConsultation, owner, Date.now(), "CUSTOMER_REQUEST");
  if (!marked.ok) return json({ ok: false, reason: marked.reason || "NOT_RETRYABLE" }, { status: 409 });
  let refundStatus = "pending";
  try { refundStatus = (await settleAstrologyRetryRefund(env, owner)).refundStatus; }
  catch (error) { console.warn("[astrology-ai] retry refund failed", { message: clean(error?.message || error, 300) }); }
  return json({ ok: true, sessionId: owner.id, refunded: refundStatus === "refunded", refundStatus });
}
// 보류 건의 환불 1건(고객 요청·창 만료 공용). refundEligibleAt 이 붙은 건만, 정산 표시 전까지만 처리한다.
// 순서는 기존 즉시 환불과 같다: 실행 가드(월정석·이용권 billing-gate) → 결제 화면 이용권 → 카드. 카드 환불이 실패하면
// 증빙 claim 을 풀지 않고 표시도 하지 않아 다음 크론이 다시 시도한다. 실행 가드·이용권 복구는 각자 멱등이다.
async function settleAstrologyRetryRefund(env, { id, userId }, model = AstrologyAiConsultation, now = Date.now()) {
  const owner = { id: clean(id, 120), userId };
  const fresh = await model.findOne(owner).lean();
  const meta = fresh?.llmMeta;
  if (!fresh || fresh.status !== "generation_failed" || !meta?.retryable || !meta.refundEligibleAt || fresh.accessSource === "toss") return { refundStatus: "skipped" };
  if (meta.retryable.refundSettledAt) return { refundStatus: clean(meta.retryable.refundStatus) || "requested" };
  const access = meta.retryable.access || {};
  const auth = { userId: fresh.userId };
  const idempotencyKey = clean(fresh.idempotencyKey, 180);
  const error = Object.assign(new Error("retry closed without delivery"), { code: clean(meta.retryable.refundReason || "RETRY_REFUND", 80) });
  await failRefundableExecution(env, auth, idempotencyKey, owner.id, error);
  let passRestored = false;
  if (access.source === "pass-receipt") {
    passRestored = Boolean((await refundPassUseEvidence({ userId: fresh.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, refundId: `astrology-ai:${idempotencyKey}` }))?.refunded);
  }
  const card = await refundCardPaymentOnFailure(env, auth, access, error);
  if (card?.refundFailed) return { refundStatus: "failed" };
  await releaseRequestBillingEvidence(env, { userId: clean(fresh.userId), requestId: idempotencyKey, evidenceIds: [access.paymentDocId, access.claimEvidenceId] });
  const refundStatus = passRestored || card?.refunded ? "refunded" : access.source === "billing-gate" ? "requested" : "not_required";
  await model.updateOne({ ...owner, status: "generation_failed" }, { $set: {
    "llmMeta.retryable.refundSettledAt": new Date(now).toISOString(), "llmMeta.retryable.refundStatus": refundStatus } });
  logStuckSettled({ service: "astrology-ai", sessionId: owner.id, outcome: "retry_refund", refundStatus });
  return { refundStatus };
}
// 환불 크론: 창이 지난 보류(다시 연 뒤 방치된 건 포함)를 닫고, 환불 대상으로 넘어간 건을 한 번씩 정산한다.
// 점성술은 lockedAt 대신 generationLease(120초) + updatedAt 으로 생성 중을 표시하므로 isLive 로 살아 있는 생성을 제외한다.
export async function settleDueAstrologyRetryRefunds(env, { now = Date.now(), model = AstrologyAiConsultation, limit = 5 } = {}) {
  await connectDb(env);
  const outcomes = [];
  const isLive = (doc, at) => ["generating", "partial"].includes(doc.status) && at - new Date(doc.updatedAt || 0).getTime() < STUCK_LIVE_LEASE_MS;
  try { await expireRetryableConsultations(model, now, { isLive }); }
  catch { outcomes.push({ service: "astrology-ai", refundStatus: "pending" }); }
  const due = await model.find({ status: "generation_failed", "llmMeta.retryable": { $exists: true }, "llmMeta.refundEligibleAt": { $exists: true },
    "llmMeta.retryable.refundSettledAt": { $exists: false }, accessSource: { $ne: "toss" }, userId: { $exists: true, $ne: null } })
    .sort({ updatedAt: 1 }).limit(limit).select("id userId").lean();
  for (const doc of due) {
    try { outcomes.push({ service: "astrology-ai", refundStatus: (await settleAstrologyRetryRefund(env, doc, model, now)).refundStatus }); }
    catch { outcomes.push({ service: "astrology-ai", refundStatus: "pending" }); }
  }
  return outcomes;
}

// 2026-11-22 D 복구 크론의 정체 확정. 창 안은 다시 시도 가능(저장된 장 유지·환불 없음), 창이 지나면 위 보류 환불로 정산한다.
// 크론 문서에는 접근 증빙이 없으므로 저장된 resumeBody 로 기존 접근 재확인(resolveStartAccess)을 다시 돌려 같은 스냅샷을 만든다.
// 선결제인데 증빙을 못 찾으면 "환불 불필요"로 굳히지 않고 확정을 미룬다(fail-closed, pending). 토스 네이티브는 기존 이어쓰기.
export async function settleStuckDelivery(env, { doc, now = Date.now(), model } = {}) {
  await connectDb(env);
  const target = model || AstrologyAiConsultation;
  return settleStuckRetryFirst({ service: "astrology-ai", model: target, doc, now, failedFields: { generationLease: "" },
    isLive: (fresh, at) => at - new Date(fresh.updatedAt || 0).getTime() < STUCK_LIVE_LEASE_MS,
    hold: fresh => fresh.accessSource !== "toss",
    snapshot: async fresh => {
      const body = { ...(fresh.llmMeta?.resumeBody || {}), accessToken: undefined };
      const request = new Request("https://internal.invalid/api/astrology-ai/stuck", { method: "POST" });
      const access = await resolveStartAccess({ request, env, auth: { userId: String(fresh.userId) }, body, normalized: normalizeInput(body), pricing: getPricing(), idempotencyKey: clean(fresh.idempotencyKey, 180) });
      if (access?.ok) return astrologyRefundAccessSnapshot(access);
      if (fresh.accessType !== "pass") throw new Error("billing evidence not found");
      // 감사 B1: 재판정이 거절돼도 결제창이 이미 차감한 이용권은 요청 키로 되돌릴 수 있게 남긴다(refundId 멱등).
      return astrologyRefundAccessSnapshot({ accessType: "pass", source: "pass-receipt" });
    },
    settleRefund: owner => settleAstrologyRetryRefund(env, owner, target, now) });
}

export async function handleAstrologyAiRoutes(request, env = {}, ctx) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/astrology-ai");
  try {
    if (method === "GET" && path === "/pending") {
      const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
      if (!auth) return loginRequired();
      await connectDb(env);
      const pending = await AstrologyAiConsultation.findOne({ userId: auth.userId, accessSource:nativeTossContext(request)?'toss':{$ne:'toss'}, status: { $in: ["generating", "partial", "delivery_pending"] } }).sort({ createdAt: -1 }).lean();
      if(pending && nativeTossContext(request)) await nativeTossContext(request).assertStored(pending);
      return json({ ok: true, sessionId: pending?.id || "" });
    }
    if (method === "GET" && path === "/result") return await handleResult(request, env);
    if (method === "GET" && path.startsWith("/result/")) return await handleResult(request, env, path.slice("/result/".length));
    if (method === "POST" && path === "/basis") return await handleBasis(request, env);
    if (method === "POST" && path === "/ensure-access") return await handleEnsureAccess(request, env);
    if (method === "POST" && path === "/start") return await handleStart(request, env, ctx);
    if (method === "POST" && path === "/retry") return await handleRetry(request, env);
    if (method === "POST" && path === "/refund-request") return await handleRefundRequest(request, env);
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    if (['EXPERT_CALCULATION_MISMATCH', 'ENGINE_FACT_SNAPSHOT_INVALID'].includes(error?.code)) return json({ ok: false, reason: error.code }, { status: 409 });
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    if (nativeTossContext(request) && error?.status) return json({ok:false,reason:error.code||"RESULT_NOT_AVAILABLE"},{status:error.status});
    console.error("[astrology-ai]", clean(error?.stack || error?.message || error, 1200));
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

export const __astrologyAiTestUtils = {
  FEATURE_KEY,
  SERVICE_KEY,
  normalizeInput,
  calculateAstrologyChart,
  buildAstrologyAnalysisBasis,
  ASTROLOGY_SECTIONS,
  ASTROLOGY_TRAIT_CHAPTERS,
  buildSectionPrompt,
  resolveSystemPrompt,
  supplementAstrologyTraits,
  generateSectionedConsultation,
  sanitizeConsultationText,
  dropClosingInvitation,
  getConsultationQualityIssues,
  ASTROLOGY_AI_MIN_RESULT_CHARS,
  ASTROLOGY_AI_MAX_RESULT_CHARS,
  ASTROLOGY_AI_SECTION_MAX_OUTPUT_TOKENS,
  refundCardPaymentOnFailure,
  CARD_REFUNDED_MESSAGE,
};

// Freeze the original validated input and existing price before a Toss order.
// This contract alone does not enable a product or grant access.
export function nativeAstrologyContract(body) {
  const normalized = normalizeInput(body || {});
  const requestId = clean(body?.idempotencyKey || body?.requestId, 180);
  if (!normalized.ok || requestId.length < 12) throw Object.assign(new Error('상담 입력을 다시 확인해 주세요.'), {status:400});
  return {requestId,resultId:requestId,featureKey:FEATURE_KEY,inputHash:normalized.inputHash,pricing:getPricing().pricing};
}
export async function nativeAstrologyStoredState(env, userId, resultId, lookup = 'either') {
  const owner = {userId:String(userId)};
  const filter = lookup === 'request' ? {...owner,idempotencyKey:resultId} : lookup === 'id' ? {...owner,id:resultId} : {...owner,$or:[{id:resultId},{idempotencyKey:resultId}]};
  return withMongoRetry(env, () => AstrologyAiConsultation.findOne(filter).lean());
}

// Internal cron continuation: only a stored owner/id is accepted, never client input.
// The normal handler rereads that owner's record and rechecks existing payment proof.
export async function resumeConsultationOnServer(env, doc) {
  if (!doc?.userId || !doc.id) throw new Error("RECOVERY_doc.id_REQUIRED");
  const request = new Request("https://internal.invalid/api/astrology-ai/resume", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ resumeSessionId: String(doc.id) }) });
  const stored = await nativeAstrologyStoredState(env, String(doc.userId), String(doc.id), 'id');
  if (stored?.accessSource === "toss") {
    const { bindNativeAstrologyRecovery } = await import("../toss/native-astrology.js");
    if (!await bindNativeAstrologyRecovery(request, env, stored)) throw new Error("TOSS_RECOVERY_INTENT_MISSING");
  }
  return handleStart(request, env, undefined, nativeTossContext(request)?.auth || { userId: String(doc.userId) });
}

export async function recoverUnstartedNativeConsultations(env, options) {
  const { bootstrapNativeAstrologyOrders } = await import("../toss/native-astrology.js");
  return bootstrapNativeAstrologyOrders(env, options);
}

// Trusted server entry: input and owner come from the immutable preparation, never queue claims.
export async function startPreparedConsultationOnServer(env, intent) {
  if (intent?.service !== 'astrology-ai' || !intent.userId) throw new Error('PREPARED_DELIVERY_OWNER_REQUIRED');
  const request = preparedGgulRequest(env, intent, '/api/astrology-ai/start');
  return handleStart(request, env, undefined, { userId: intent.userId, requireExisting: true });
}
