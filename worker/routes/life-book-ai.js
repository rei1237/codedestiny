import {appendQuestionFit} from '../lib/question-fit.js';
import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { existingGgulPassAccess, deferStoredGgulDelivery, ggulNativeLeaseMs, ggulNativeTimeoutMs } from '../lib/ggul-native-delivery.js';
import { runWithAiLocale, storedAiLocale } from '../lib/ai-locale-context.js';
import { jsonSchemaFromExample } from "../lib/json-text-repair.js";
import { salvageTruncatedJsonObject } from "../../lib/llm-text.js";
import { narrativeTextFromJson } from "../lib/paid-narrative-candidate.js";
import { createHash } from "node:crypto";
import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { isStoredPaidResultRevoked } from "../lib/paid-result-revocation.js";
import { countPaidReportBodyChars, dropRepeatedReportSentences, hasRepeatedReportPassage } from "../lib/paid-report-quality.js";
import { reserveSupportRecoveryAttempt, supportRecoveryGenerationOptions, assertSupportRecoveryPreserved } from "../lib/support-recovery-budget.js";
import { safeGeminiFailure } from "../../lib/gemini-provider-errors.mjs";
import { consultationRefundResponse } from "../lib/consultation-refund-state.js";
import { markRetryableRefundDue, publicRetryState, reopenRetryableConsultation, retryableFailureMeta } from "../lib/paid-delivery-stuck.js";
import { tokensRequiredForChars } from "../lib/llm-budget.js";
import { getRoutePath, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { resolveForbiddenPatterns } from "../lib/llm-leak-guard.js";
import { getAccessTokenSecret, getJwtAudience, getJwtIssuer, getOptionalUserFromRequest as webOptionalUser, isAuthDbInfraError } from "../lib/auth.js";
import { signJwt, verifyJwt } from "../lib/jwt.js";
import { connectDb, isTransientMongoError, mongoose, withMongoRetry } from "../lib/db.js";
import { LifeBookAiConsultation, MonthlyCreditLedger, PaidExecutionRecord, Payment, PointHistory, User } from "../lib/models.js";
import { findMoonstoneSpendEvidence } from "../lib/moonstone-spend-proof.js";
import { restoreMonthlyCreditLot } from "../lib/monthly-credit-store.js";
import { getBillingFeaturePricing } from "../lib/billing-feature-registry.js";
import { calculateMembershipCreditCost } from "../lib/billing-policy.js";
import { normalizeConsultAccessType, resolveCanonicalEntitlement, resolveFeatureAccessPolicy } from "../lib/entitlement-policy.js";
import { consumePassForFeature, passDenialCode } from "../lib/pass-consumption.js";
import { lateAccessDenialSettlement, lateUsageSettlementFailure, usageSettlementSetFields } from "../lib/late-usage-settlement.js";
import { canAccessPaidFeature, PAID_FEATURE_ACCESS_USER_PROJECTION } from "../lib/paid-feature-access.js";
import { callGeminiText } from "../lib/gemini.js";
import { appendExpertPersona, expertPersonaText } from "../lib/expert-character-personas.js";
import { pinAnswerVoice, selectAnswerVoice } from "../lib/consultation-answer-contract.js";
import { pinTraitFirst, sajuTraitFirstLines, selectTraitFirst, softenTraitDoubleHedges, traitFirstShadowCheck } from "../lib/trait-profile/index.js";
import { isStagingLlmMockEnabled } from "../lib/staging-llm-mock.js";
import { createLlmCacheStore } from "../lib/llm-cache-store.js";
import { calculateLifeBookAiSaju } from "../lib/life-book-ai-saju.js";
import { connectLifeBookSajuAuthority, readSajuAuthority, lifeBookPillars, SAJU_AUTHORITY_PROMPT_RULES } from '../lib/saju-authority-consumer.js';
import { LIFE_BOOK_COUNSEL_PLAN_VERSION, LIFE_BOOK_PRACTICE_SCHEMA, applyLifeBookCounselPlan, buildLifeBookCounselPrompt, finishLifeBookCounselBody, isLifeBookCounselPlan, lifeBookCounselSystemPrompt, lifeBookPracticeRows } from '../lib/life-book-counsel.js';
import { buildSignatureFacts, signatureCounselOn } from '../lib/signature-counsel.js';
import { sajuTemperamentPromptLines, SAJU_LUCK_JUDGEMENT_RULE } from '../lib/saju-temperament.js';
import { buildNatalJudgementFacts, buildLuckJudgementRows } from '../lib/saju-luck-judgement.js';
import { expertSubchapterPromptLines } from '../lib/expert-subchapter-prompt.js';
import { selectShinsalFacts, shinsalFactsPinned } from "../lib/engine-rollout.js";
import { buildShinsalFactsBlock } from "../../lib/saju/shinsal-facts-block.mjs";
import { canStripForbiddenText } from "../lib/llm-leak-guard.js";
import {clampSyncLlmTimeoutMs, PAID_LLM_PARTS_PER_REQUEST } from "../lib/sync-llm-timeout.js";
import { handleBillingRoutes, BILLING_SNAPSHOT_USER_PROJECTION } from "./billing.js";
import { claimRequestBillingEvidence, evidenceClaimErrorBody, releaseRequestBillingEvidence } from "../lib/billing-evidence-claim.js";

import { nativeTossContext, bindNativeTossRequest } from '../toss/native-context.js';
const getOptionalUserFromRequest=(request,...args)=>nativeTossContext(request)?.auth||webOptionalUser(request,...args);

const SERVICE_KEY = "life-book-ai";
const FEATURE_KEY = "life-book-ai-consultation";
// 인생 총운은 2026-08-01 부터 별도 SKU(50,000원). 구 SKU 로 결제된 세션은 문서의 featureKey 로 계속 정산한다.
const LIFE_FORTUNE_FEATURE_KEY = "life-fortune-ai-consultation";
const LEGACY_LIFE_FORTUNE_FEATURE_KEY = FEATURE_KEY;
const ACCESS_TOKEN_TYPE = "life-book-ai-access";
const ACCESS_TOKEN_TTL = "45m";
const ORDER_NAME = "인생의 책";

const GEMINI_ENV_KEYS = [
  "GEMINIF_API_KEY",
  "GEMINI_API_KEY",
  "GOOGLE_GEMINI_API_KEY",
];

const MESSAGES = Object.freeze({
  login: "상담을 시작하려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.",
  paymentRequired: "이용권 또는 결제가 필요한 상담입니다. 결제 정보를 확인해 주세요.",
  paymentVerifyFailed: "결제 확인이 완료되지 않았습니다. 결제가 완료되었다면 잠시 후 다시 시도해 주세요.",
  invalidInput: "인생의 책을 열기 위한 정보가 부족합니다. 생년월일과 성별을 다시 확인해 주세요.",
  genderRequired: "대운 흐름을 정확히 계산하려면 성별을 선택해 주세요.",
  birthTimeMissing: "출생시간을 입력하거나 출생시간 모름을 선택해 주세요.",
  prepareFailed: "인생의 책 상담을 준비하는 중 문제가 발생했어요. 결제나 이용권은 차감되지 않았습니다.",
  sajuCalculationFailed: "명식 계산을 완료하지 못했습니다. 결제나 이용권은 차감되지 않았습니다.",
  llmFailed: "상담문을 생성하는 중 문제가 발생했어요. 차감된 내역이 있다면 자동으로 복구됩니다.",
  network: "연결이 불안정해요. 잠시 후 다시 시도해 주세요.",
  resultNotFound: "저장된 인생의 책을 찾을 수 없습니다.",
});

const FOCUS_AREA_LABELS = Object.freeze({
  overall: "전체 인생 흐름",
  love: "사랑과 관계의 흐름",
  money: "재물과 안정의 흐름",
  career: "일과 커리어의 방향",
  relationship: "인간관계의 반복 장면",
  family: "가족과 인연의 장",
  lifePurpose: "삶의 목적과 사명",
  turningPoint: "전환점과 기회의 장",
});

const LEGACY_TOPIC_TO_FOCUS = Object.freeze({
  "전체 인생 흐름": "overall",
  "타고난 성향": "overall",
  "인생의 사명": "lifePurpose",
  "직업/사업 방향": "career",
  "재물 흐름": "money",
  "연애와 결혼": "love",
  "인간관계": "relationship",
  "가족과 상처": "family",
  "현재 인생의 전환점": "turningPoint",
  "앞으로의 기회": "turningPoint",
  "반복되는 실패 패턴": "overall",
  "나에게 맞는 삶의 방식": "lifePurpose",
});

const FOCUS_AREAS = new Set(Object.keys(FOCUS_AREA_LABELS));
const FORBIDDEN_RESULT_PATTERN = /\bPDF\b|\bprogress\b|\bjob\b|프롬프트|시스템|\bAI\b|인공지능|이 기능은|이 결과는|분석 결과는/i;

// 🔴 위 패턴은 **ko 전용**이다. `\bjob\b`·`\bprogress\b`·`\bAI\b`·`chapter` 는 영어·독일어
//    상담문에서 자연스러운 단어라, 비-ko 응답에 그대로 돌리면 모델이 정상적으로 답해도 반려된다
//    (실측 2026-08-20: "Your job situation improves and progress comes steadily" → 반려).
//    llm-leak-guard 가 정확히 이 상황을 위해 있다 — ko 면 넘긴 패턴을 그대로 돌려주므로
//    **한국어 판정은 한 글자도 바뀌지 않고**, 비-ko 면 보편 패턴 + 로케일 패턴으로 갈아탄다.
function hasForbiddenResult(value) {
  const body = String(value ?? "");
  return resolveForbiddenPatterns(FORBIDDEN_RESULT_PATTERN).some((pattern) => pattern.test(body));
}
const CANONICAL_TEN_GODS = Object.freeze(["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"]);
const LIFE_BOOK_EXPECTED_CHAPTER_COUNT = 10;
// 10챕터 병렬 생성이라 분량은 챕터 목표를 키워서 올린다(챕터당 1,500~2,600자는 모델이 한 번에
// 채우는 크기 안쪽이다). 총합 하한 15,000자 = A4 10장.
const LIFE_BOOK_MIN_CHAPTER_CONTENT_CHARS = 2000;
const LIFE_BOOK_MIN_TOTAL_CONTENT_CHARS = 20000;
// 구성 V2(장당 4,000자·1장 4,400자·판독 4×1,000자) 총합 ≈ 44,400자라 상한을 46,000자로 둔다(2026-11-08 분량 넉넉).
// V1 장 상한 7,000토큰(4,666자)×10 이 이 상한을 덮는다. 상한 초과는 배달을 막지 않는다(절단 없음).
const LIFE_BOOK_MAX_TOTAL_CONTENT_CHARS = 46000;
const LIFE_FORTUNE_MIN_CHAPTER_CONTENT_CHARS = 2400;
const LIFE_FORTUNE_MIN_EXPERT_READING_CONTENT_CHARS = 1200;
const LIFE_FORTUNE_MAX_TOTAL_CONTENT_CHARS = 60000;
// 🔴 장문 단일 호출은 구조적으로 불가능하다. 총운 30,000자 ≈ 45,000토큰이고 gemini-2.5-flash 는
//    비스트리밍 ~200tok/s 라 225초가 필요한데 엣지 응답 데드라인은 100초다. 그래서 15섹션으로 쪼개
//    한 요청 = 동시성 4 웨이브 하나(≈42초)만 돌리고, 클라가 /generate 를 반복 호출해 진행한다.
//    (정본 패턴: master-love-codex.js CHAPTER_CONCURRENCY / nakshatra-ai.js SECTION_CONCURRENCY)
const SECTION_CONCURRENCY = 4;
const SECTION_BATCH_SIZE = PAID_LLM_PARTS_PER_REQUEST;
// 웨이브 최악(≈42초)의 2배. 이 값보다 STALE 창이 짧으면 락 보유 중인 정상 세션을 죽인다.
const SECTION_LOCK_TTL_MS = 90 * 1000;
// S16(2026-11-19): 조각당 시도 4회(웨이브·복구 크론 누적). 다 쓰면 부분 전달 없이 generation_failed + 환불.
const LIFE_BOOK_MAX_SECTION_ATTEMPTS = 4;
// 2번째 시도부터는 게이트 하한의 0.6배 이상이면 분량 보강 없이 받아들인다.
const LIFE_BOOK_RETRY_LENGTH_ACCEPT_RATIO = 0.6;
// 세션당 웨이브 상한(무한 재개 방지). /generate 는 이어짓기 일일 버킷(하루 600회)에 센다.
const MAX_GENERATION_WAVES = 32; // Same total part-attempt budget, one part per request.
const SECTION_TIMEOUT_MS = 45000;
const LIFE_BOOK_RESULT_TEXT_MAX_CHARS = 140000;
const LIFE_FORTUNE_CHAPTER_TITLES = Object.freeze([
  "타고난 명식의 중심",
  "성격과 마음의 결",
  "재능과 일의 방향",
  "재물과 생활 기반",
  "사랑과 인연의 흐름",
  "관계와 가족의 장",
  "건강과 생활 리듬",
  "대운으로 보는 큰 전환",
  "가까운 세운의 흐름",
  "앞으로 열릴 선택",
]);
const LIFE_FORTUNE_EVIDENCE_REF_ROOTS = Object.freeze([
  "yearPillar",
  "monthPillar",
  "dayPillar",
  "hourPillar",
  "dayMaster",
  "pillarDetails",
  "fiveElements",
  "tenGods",
  "tenGodsByPillar",
  "strength",
  "usefulGod",
  "unfavorableGod",
  "seasonalBalance",
  "natalInteractions",
  "relationSummary",
  "majorLuck",
  "yearlyLuck",
  "fortuneFacts",
  "interpretationPlan",
  "calculationMeta",
]);

// ── 섹션 정본 ───────────────────────────────────────────────────────────────
// 🔴 장 제목·evidenceRefs 는 getLifeBookReportQualityIssues 가 그대로 검사하므로 정본은 여기 하나다.
//    섹션 프롬프트와 품질 게이트가 같은 배열을 보게 해서 둘이 갈라지지 않게 한다.
const LIFE_FORTUNE_CHAPTER_GUIDES = Object.freeze([
  "년주·월주·일주·시주, 일간, 월지, 지장간, 오행 분포, 신강·신약의 근거를 먼저 잡고 명식 전체의 중심축을 풉니다.",
  "일간과 월령, 인성·비겁·식상의 작동을 통해 마음의 방어 방식, 회복 방식, 반복되는 감정 습관을 풉니다.",
  "식상·재성·관성의 연결, 월주와 시주의 사회적 쓰임, 직업 선택에서 살아나는 강점과 피해야 할 소모를 풉니다.",
  "재성의 위치와 강약, 비겁과 재성의 관계, 식상이 재성을 생하는 흐름, 지출과 축적의 리듬을 풉니다.",
  "배우자성, 일지, 합충형파해 가능성, 관계에서 반복되는 끌림과 거리 조절 방식을 풉니다.",
  "년주·월주가 드러내는 뿌리, 가족 안에서 맡기 쉬운 역할, 인간관계에서 생기는 책임과 경계의 문제를 풉니다.",
  "월령과 조후, 오행 과다·부족, 수면·소화·호흡·긴장 패턴처럼 현실 생활에서 조절할 리듬을 풉니다.",
  "majorLuck.currentCycle, cycles, direction, startSolarDate, natalInteractions를 근거로 현재 대운의 배경과 다음 전환의 준비를 풉니다.",
  "yearlyLuck의 각 연도 간지, 세운 십성, majorLuckPillar, natalInteractions를 바탕으로 가까운 5년의 기회와 주의 흐름을 풉니다.",
  "앞선 9장의 근거를 종합해 삶, 일, 재물, 관계, 건강을 어떤 순서로 조율하면 좋은지 구체적인 선택 기준을 남깁니다.",
]);
const LIFE_FORTUNE_CHAPTER_EVIDENCE_REFS = Object.freeze([
  ["dayMaster", "monthPillar", "seasonalBalance"],
  ["dayMaster", "tenGodsByPillar.day", "tenGods"],
  ["tenGods", "tenGodsByPillar.month", "fortuneFacts.strongestTenGods"],
  ["tenGods", "fiveElements", "usefulGod"],
  ["pillarDetails.day", "natalInteractions", "tenGodsByPillar"],
  ["pillarDetails.year", "pillarDetails.month", "relationSummary"],
  ["seasonalBalance", "fiveElements", "strength"],
  ["majorLuck.currentCycle", "majorLuck.cycles", "majorLuck.direction"],
  ["yearlyLuck", "majorLuck.currentCycle", "yearlyLuck.natalInteractions"],
  ["fortuneFacts", "interpretationPlan", "usefulGod"],
]);
const LIFE_BOOK_CHAPTER_TITLES = Object.freeze([
  "타고난 사주의 원형",
  "성격과 내면의 작동 방식",
  "재능과 일의 방향",
  "사랑과 인연",
  "재물과 현실 기반",
  "인간관계와 가족의 장",
  "건강과 조후의 균형",
  "대운으로 보는 인생의 큰 장면",
  "가까운 시기의 세운 조언",
  "인생의 책 마지막 문장",
]);
const LIFE_BOOK_CHAPTER_GUIDES = Object.freeze([
  "일간과 월지, 지장간, 오행 분포로 타고난 성정의 원형을 이야기처럼 풉니다.",
  "인성·비겁·식상의 작동으로 마음이 스스로를 지키고 회복하는 방식을 풉니다.",
  "식상·재성·관성의 연결로 재능이 살아나는 자리와 소모되는 자리를 풉니다.",
  "배우자성과 일지, 합충형파해로 사랑에서 반복되는 끌림과 거리감을 풉니다.",
  "재성의 강약과 비겁·식상의 관계로 돈이 들어오고 나가는 리듬을 풉니다.",
  "년주·월주의 뿌리로 가족 안의 역할과 관계에서 지게 되는 책임을 풉니다.",
  "월령과 조후, 오행 과부족으로 몸이 먼저 반응하는 지점을 풉니다.",
  "majorLuck 의 대운 흐름으로 인생의 큰 장면이 바뀌는 시기를 풉니다.",
  "yearlyLuck 으로 가까운 시기에 붙잡을 기회와 조심할 결을 풉니다.",
  "앞선 아홉 장을 한 사람의 이야기로 매듭짓는 마지막 문장을 남깁니다.",
]);
const EXPERT_READING_SPECS = Object.freeze([
  { title: "일간과 월지가 여는 중심 기질", evidenceRefs: ["dayMaster", "seasonalBalance", "pillarDetails.month"] },
  { title: "오행과 조후가 청하는 보완", evidenceRefs: ["fiveElements", "seasonalBalance", "usefulGod"] },
  { title: "십성으로 읽는 관계와 일의 방식", evidenceRefs: ["tenGods", "tenGodsByPillar", "fortuneFacts.strongestTenGods"] },
  { title: "대운과 세운이 비추는 선택의 시기", evidenceRefs: ["majorLuck", "yearlyLuck", "relationSummary"] },
]);
// 섹션 목표치. 총운 = 10×3,000 + 4×1,400 = 35,600자(요구 30,000~60,000 안).
// 인생의 책 = 10×1,200 + 4×600 = 14,400자(요구 10,000~20,000 안).
const SECTION_TARGETS = Object.freeze({
  lifeFortune: Object.freeze({
    chapter: Object.freeze({ minChars: LIFE_FORTUNE_MIN_CHAPTER_CONTENT_CHARS, targetChars: 3000, maxOutputTokens: 10000, minAdvice: 3 }),
    expert: Object.freeze({ minChars: LIFE_FORTUNE_MIN_EXPERT_READING_CONTENT_CHARS, targetChars: 1500, maxOutputTokens: 8000, minAdvice: 2 }),
    frame: Object.freeze({ minChars: 0, targetChars: 0, maxOutputTokens: 2000, minAdvice: 0 }),
  }),
  lifeBook: Object.freeze({
    // maxOutputTokens 는 챕터 상한(총합 26,000 / 10챕터 = 2,600자)에 완충을 더한 값이어야 한다
    // — tokensRequiredForChars(2600) = 6,150(worker/lib/llm-budget.js).
    chapter: Object.freeze({ minChars: LIFE_BOOK_MIN_CHAPTER_CONTENT_CHARS, targetChars: 2600, maxOutputTokens: 7000, minAdvice: 2 }),
    expert: Object.freeze({ minChars: 350, targetChars: 600, maxOutputTokens: 4000, minAdvice: 2 }),
    frame: Object.freeze({ minChars: 0, targetChars: 0, maxOutputTokens: 2000, minAdvice: 0 }),
  }),
});

const startLocks = new Map();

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
    hasGeminiKey,
    hasEnvAI,
    willUseRealLLM: hasGeminiKey || hasEnvAI,
    providerReason: hasGeminiKey ? "gemini_api_key_available" : hasEnvAI ? "workers_ai_binding_available" : "no_real_llm_provider_detected",
  };
}

function isDevelopmentEnv(env = {}) {
  const mode = clean(env?.NODE_ENV || env?.ENVIRONMENT || env?.APP_ENV || readProcessEnv("NODE_ENV"), 40).toLowerCase();
  return mode && mode !== "production";
}

function maskBirthDate(value) {
  const text = clean(value, 10);
  const match = text.match(/^(\d{4})-/);
  return match ? `${match[1]}-**-**` : "";
}

// 🔴 R9 (2026-10-10): 프롬프트에서 원값을 뺐어도 모델이 출생값을 쓰면 본문에서 결정적으로 지운다.
// maskBirthDate 는 로그 전용이고, 이것이 사용자에게 가는 본문의 필터다. 입력 원값과 일치하는 표기만 바꾼다.
function birthValuePatterns(birth = {}) {
  const patterns = [];
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean(birth.birthDate, 10));
  if (date) {
    const [, year, month, day] = date;
    const monthDay = `0?${Number(month)}\\s*월\\s*0?${Number(day)}\\s*일`;
    const full = `${year}\\s*년\\s*${monthDay}|${year}\\s*[-./]\\s*0?${Number(month)}\\s*[-./]\\s*0?${Number(day)}(?!\\d)|${monthDay}`;
    patterns.push([new RegExp(`(?<!\\d)(?:${full})(\\s*생)?`, "g"), (_m, born) => (born ? "그날 태생" : "그날")]);
    patterns.push([new RegExp(`(?<!\\d)${year}\\s*년\\s*생`, "g"), () => "그해 태생"]);
  }
  const time = /^(\d{2}):(\d{2})$/.exec(clean(birth.birthTime, 5));
  if (time && birth.birthTimeUnknown !== true) {
    const hour = Number(time[1]);
    const minute = Number(time[2]);
    const hours = hour > 12 ? `(?:${hour}|0?${hour - 12})` : hour === 0 ? "(?:0?0|12)" : `0?${hour}`;
    const prefix = "(?:(?:오전|오후|새벽|아침|낮|저녁|밤)\\s*)?";
    const clock = minute
      ? `${prefix}${hours}\\s*시\\s*0?${minute}\\s*분`
      : `${prefix}${hours}\\s*시(?:\\s*(?:00\\s*분|정각))?(?=\\s*(?:에\\s*)?(?:출생|태어|생))`;
    patterns.push([new RegExp(`(?<!\\d)(?:${time[1]}\\s*:\\s*${time[2]}(?!\\d)|${clock})`, "g"), () => "그 시각"]);
  }
  return patterns;
}

function scrubBirthValues(text, birth = {}) {
  let output = String(text ?? "");
  for (const [pattern, replace] of birthValuePatterns(birth)) output = output.replace(pattern, replace);
  return output;
}

function scrubSectionBody(body, birth = {}) {
  if (typeof body === "string") return scrubBirthValues(body, birth);
  if (Array.isArray(body)) return body.map((item) => scrubSectionBody(item, birth));
  if (body && typeof body === "object") {
    return Object.fromEntries(Object.entries(body).map(([key, value]) => [key, scrubSectionBody(value, birth)]));
  }
  return body;
}

function maskName(value) {
  const text = clean(value, 80);
  if (!text) return "";
  if (text.length <= 1) return "*";
  return `${text.slice(0, 1)}${"*".repeat(Math.min(3, text.length - 1))}`;
}

function safeLogPayload({ route = "", requestId = "", body = {}, normalized = null, validation = "", access = "", payment = "", env = {}, error = null, providerReason = "" } = {}) {
  const input = normalized?.input || {};
  const birthInfo = input.birthInfo || body.birthInfo || {};
  const diagnostics = getProviderDiagnostics(env);
  return {
    route: clean(route || "/api/life-book-ai", 120),
    requestId: clean(requestId || body.requestId || body.idempotencyKey, 180),
    serviceType: clean(input.serviceType || body.serviceType || body.featureKey || FEATURE_KEY, 80),
    consultationType: clean(input.consultationType || body.consultationType || "lifeBook", 40),
    focusArea: clean(input.focusArea || body.focusArea || "", 40),
    validation,
    access,
    payment,
    name: maskName(input.birthInfo?.name || birthInfo.name || body.userName || body.name),
    gender: clean(input.birthInfo?.gender || birthInfo.gender || body.gender, 20),
    birthDate: maskBirthDate(input.birthInfo?.birthDate || birthInfo.birthDate || body.birthDate),
    calendarType: clean(input.birthInfo?.calendarType || birthInfo.calendarType || body.calendarType, 20),
    emphasisArea: clean(input.focusArea || body.focusArea || "", 40),
    ...diagnostics,
    providerReason: providerReason || diagnostics.providerReason,
    ...(error ? {
      errorMessage: clean(error?.message || error, 500),
      ...(isDevelopmentEnv(env) ? { stack: clean(error?.stack, 2000) } : {}),
    } : {}),
  };
}

function logLifeBookAi(marker, details = {}, level = "info") {
  const method = level === "error" ? "error" : level === "warn" ? "warn" : "info";
  console[method](`[LifeBook AI ${marker}]`, details);
}

function sha256(value) {
  return createHash("sha256").update(String(value || "")).digest("hex");
}

function shortHash(value, length = 16) {
  const text = clean(value);
  return text ? sha256(text).slice(0, length) : "";
}

function logLifeBookAction(action, details = {}, level = "info") {
  const method = level === "error" ? "error" : level === "warn" ? "warn" : "info";
  console[method]("[LifeBook AI action]", {
    action,
    requestId: clean(details.requestId || "", 180),
    serviceId: clean(details.serviceId || FEATURE_KEY, 80),
    userIdHash: clean(details.userIdHash || shortHash(details.userId), 64),
    profileIdPresent: Boolean(details.profileId || details.profileIdPresent),
    idempotencyKeyHash: clean(details.idempotencyKeyHash || shortHash(details.idempotencyKey || details.requestId), 64),
    providerCallCount: Number(details.providerCallCount || 0) || 0,
    cacheHit: Boolean(details.cacheHit),
    duplicateBlocked: Boolean(details.duplicateBlocked),
    status: clean(details.status || "", 40),
    route: clean(details.route || "", 120),
    reason: clean(details.reason || "", 120),
  });
}

function buildProviderLogContext({ requestId = "", userId = "", idempotencyKey = "", providerCallCount = 0, cacheHit = false, duplicateBlocked = false } = {}) {
  return {
    requestId: clean(requestId, 180),
    serviceId: FEATURE_KEY,
    userIdHash: shortHash(userId),
    profileIdPresent: false,
    idempotencyKeyHash: shortHash(idempotencyKey || requestId),
    providerCallCount,
    cacheHit,
    duplicateBlocked,
  };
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
      || body?.requestId
      || request.headers.get("idempotency-key")
      || request.headers.get("x-idempotency-key"),
    180,
  ).replace(/[^a-zA-Z0-9._:-]/g, "-");
}

function randomToken(length = 10) {
  const bytes = new Uint8Array(Math.max(8, Math.ceil(length * 0.75)));
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes).map((byte) => byte.toString(36).padStart(2, "0")).join("").slice(0, length);
}

function normalizeGender(value) {
  const text = clean(value, 20).toLowerCase();
  if (["m", "male", "man", "남", "남성", "남자"].includes(text)) return "male";
  if (["f", "female", "woman", "여", "여성", "여자"].includes(text)) return "female";
  if (["unknown", "other", "none", "비공개", "기타"].includes(text)) return "unknown";
  return text || "";
}

function normalizeCalendarType(value) {
  const text = clean(value, 20).toLowerCase();
  if (["solar", "양력"].includes(text)) return "solar";
  if (["lunar", "음력"].includes(text)) return "lunar";
  return "";
}

function normalizeServiceType(value) {
  const text = clean(value || FEATURE_KEY, 80);
  if ([FEATURE_KEY, LIFE_FORTUNE_FEATURE_KEY, SERVICE_KEY].includes(text)) return FEATURE_KEY;
  return "";
}

function normalizeConsultationType(value) {
  const text = clean(value || "lifeBook", 40);
  const lower = text.toLowerCase();
  if (["lifeBook", "lifebook", "life-book", "life_book"].includes(text)) return "lifeBook";
  if (["lifefortune", "life-fortune", "life_fortune", "lifeFortune"].includes(text) || ["lifefortune", "life-fortune", "life_fortune"].includes(lower)) return "lifeFortune";
  return "";
}

function isLifeFortuneInput(input = {}) {
  return clean(input.consultationType, 40) === "lifeFortune";
}

function getConsultationOrderName(input = {}) {
  return isLifeFortuneInput(input) ? "인생 총운 전문가 상담" : ORDER_NAME;
}

function normalizeFocusArea(value, fallbackTopic = "") {
  const token = clean(value, 40);
  if (FOCUS_AREAS.has(token)) return token;
  const topic = clean(fallbackTopic, 120);
  if (LEGACY_TOPIC_TO_FOCUS[topic]) return LEGACY_TOPIC_TO_FOCUS[topic];
  const matched = Object.entries(FOCUS_AREA_LABELS).find(([, label]) => label === topic);
  return matched?.[0] || "";
}

function isValidDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function normalizeConsultationInput(body = {}) {
  const birthSource = body.birthInfo && typeof body.birthInfo === "object" ? body.birthInfo : body;
  const serviceType = normalizeServiceType(body.serviceType || body.featureKey || FEATURE_KEY);
  const consultationType = normalizeConsultationType(body.consultationType || "lifeBook");
  const name = clean(body.userName ?? body.name ?? body.nickname ?? birthSource.name ?? birthSource.nickname, 80);
  const gender = normalizeGender(body.gender ?? birthSource.gender);
  const birthDate = clean(body.birthDate ?? birthSource.birthDate, 10);
  const birthTimeUnknown = body.birthTimeUnknown === true || birthSource.birthTimeUnknown === true;
  const birthTime = birthTimeUnknown ? "" : clean(body.birthTime ?? birthSource.birthTime, 5);
  const calendarType = normalizeCalendarType(body.calendarType ?? birthSource.calendarType);
  const normalizedFocusArea = normalizeFocusArea(body.focusArea, body.topic ?? body.consultationTopic);
  const focusArea = consultationType === "lifeFortune" ? (normalizedFocusArea || "overall") : normalizedFocusArea;
  const topic = consultationType === "lifeFortune"
    ? clean(body.topic ?? body.consultationTopic ?? "전체 인생 총운", 120)
    : clean(body.topic ?? body.consultationTopic ?? FOCUS_AREA_LABELS[focusArea], 120);
  const locale = clean(body.locale || "ko", 12) || "ko";

  if (!serviceType || !consultationType) return { ok: false, message: MESSAGES.invalidInput };
  if (!gender) return { ok: false, message: MESSAGES.invalidInput };
  if (consultationType === "lifeFortune" && gender === "unknown") return { ok: false, message: MESSAGES.genderRequired };
  if (!isValidDateKey(birthDate)) return { ok: false, message: MESSAGES.invalidInput };
  if (!calendarType) return { ok: false, message: MESSAGES.invalidInput };
  if (!birthTimeUnknown && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(birthTime)) return { ok: false, message: MESSAGES.birthTimeMissing };
  if (!focusArea || !FOCUS_AREAS.has(focusArea)) return { ok: false, message: MESSAGES.invalidInput };

  const normalized = {
    serviceType,
    consultationType,
    birthInfo: {
      name,
      gender,
      birthDate,
      birthTime,
      birthTimeUnknown,
      calendarType,
      birthPlace: birthSource.birthPlace || body.birthPlace,
      isLeapMonth: birthSource.isLeapMonth || body.isLeapMonth,
    },
    focusArea,
    topic: topic || FOCUS_AREA_LABELS[focusArea],
    locale,
  };
  return { ok: true, input: normalized, inputHash: sha256(stableJson(normalized)) };
}

function invalidInput(message = MESSAGES.invalidInput, status = 422) {
  return json({ ok: false, reason: "INVALID_INPUT", message }, { status });
}

function loginRequired() {
  return json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.login }, { status: 401 });
}

function serverError(message = MESSAGES.prepareFailed, status = 500) {
  return json({ ok: false, reason: "SERVER_ERROR", message }, { status });
}

function paymentVerifyFailed() {
  return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED", message: MESSAGES.paymentVerifyFailed }, { status: 402 });
}

// 이 요청이 어느 SKU 로 과금되어야 하는가. 인생의 책 30,000원 / 인생 총운 50,000원.
function getConsultationFeatureKey(input = {}) {
  return isLifeFortuneInput(input) ? LIFE_FORTUNE_FEATURE_KEY : FEATURE_KEY;
}

// 조회(access resolve)에서 허용할 SKU 집합. 총운은 구 SKU 로 결제된 증거도 계속 인정한다.
// 🔴 과금 부작용(apply/cancel/refund)에는 이 집합을 쓰지 말 것 — 반드시 access.featureKey 한 값만 쓴다.
function getAcceptedFeatureKeys(input = {}) {
  return isLifeFortuneInput(input)
    ? [LIFE_FORTUNE_FEATURE_KEY, LEGACY_LIFE_FORTUNE_FEATURE_KEY]
    : [FEATURE_KEY];
}

function getPricing(input = {}) {
  const featureKey = getConsultationFeatureKey(input);
  const resolved = getBillingFeaturePricing({ featureKey });
  const pricing = resolved?.pricing || null;
  const coinPrice = Number(pricing?.coinPrice ?? pricing?.cost);
  const amountKRW = Number(pricing?.amountKRW ?? pricing?.paymentAmount ?? pricing?.cashPrice);
  if (!resolved?.ok || !pricing || !Number.isInteger(coinPrice) || coinPrice <= 0 || !Number.isInteger(amountKRW) || amountKRW <= 0) {
    const error = new Error(`${featureKey} price not found`);
    error.code = "PRICE_NOT_FOUND";
    throw error;
  }
  return {
    featureKey,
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
      featureKey: payload?.featureKey || FEATURE_KEY,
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

async function verifyAccessToken(env, token, acceptedFeatureKeys = [FEATURE_KEY]) {
  const payload = await verifyJwt(token, getAccessTokenSecret(env), {
    issuer: getJwtIssuer(env),
    audience: getJwtAudience(env),
  });
  if (payload?.typ !== ACCESS_TOKEN_TYPE || payload?.serviceKey !== SERVICE_KEY || !acceptedFeatureKeys.includes(payload?.featureKey)) {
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
    .select("email name phoneNumber role points profileSubscription monthlySubscription subscription membership pass entitlement licenses paidFeatures unlockedFeatures")
    .lean();
}

async function findPaidPayment({ userId, idempotencyKey = "", paymentId = "", acceptedFeatureKeys = [FEATURE_KEY] }) {
  const clauses = [];
  if (idempotencyKey) clauses.push({ idempotencyKey });
  if (paymentId) clauses.push({ merchantUid: paymentId }, { impUid: paymentId }, { requestId: paymentId });
  if (!clauses.length) return null;
  return Payment.findOne({
    userId,
    featureKey: { $in: acceptedFeatureKeys },
    paymentType: "digital_content",
    accessType: "single_purchase",
    status: { $in: ["paid", "success", "fulfilled"] },
    $or: clauses,
  }).sort({ updatedAt: -1, paidAt: -1, createdAt: -1 }).lean();
}

function mapPaidDecision(decision = {}) {
  const source = clean(decision.accessSource).toLowerCase();
  const license = clean(decision.licenseType).toLowerCase();
  const reason = clean(decision.reason).toLowerCase();
  if (license === "single_purchase" || source.includes("paidfeature") || reason.includes("already_purchased")) return null;
  if (source.includes("monthly") || license.includes("monthly") || reason.includes("monthly")) {
    return { accessType: "subscription", accessSource: "monthly_subscription" };
  }
  if (source.includes("license") || license.includes("license")) return { accessType: "pass", accessSource: source || "license" };
  return { accessType: "pass", accessSource: source || "pass" };
}

async function resolveServerAccess({ auth, user, pricing, idempotencyKey, inputHash, input = {}, paymentId = "" }) {
  const orderName = getConsultationOrderName(input);
  const featureKey = getConsultationFeatureKey(input);
  const acceptedFeatureKeys = getAcceptedFeatureKeys(input);
  if (isAdmin(auth) || clean(user?.role).toLowerCase() === "admin") {
    return { ok: true, accessType: "admin", accessSource: "admin", paymentId: "", featureKey };
  }

  // canAccessPaidFeature(481)는 내부에 자체 withMongoRetry가 있어 통째 래핑 시 바깥 상한이
  // 안쪽 재시도를 절단한다 — 커버 안 된 read(findPaidPayment)만 개별 래핑.
  const paidPayment = await withMongoRetry(pricing.env, () => findPaidPayment({ userId: auth.userId, idempotencyKey, paymentId, acceptedFeatureKeys }));
  if (paidPayment) {
    const storedHash = clean(paidPayment?.pricingSnapshot?.inputHash);
    if (storedHash && storedHash !== inputHash) return { ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput };
    // 🔴 실제로 결제된 SKU 를 그대로 들고 간다(구 SKU 결제 세션이 신규 키로 정산되면 대사가 어긋난다).
    return { ok: true, accessType: "paid", accessSource: "single_purchase", paymentId: clean(paidPayment.merchantUid || paidPayment.impUid || paymentId, 160), claimEvidenceId: String(paidPayment._id || ""), featureKey: clean(paidPayment.featureKey, 80) || featureKey };
  }

  if (auth.requireExisting) return existingGgulPassAccess({ userId: auth.userId, user: user, featureKey: featureKey, requestId: idempotencyKey });

  const featureAccess = resolveFeatureAccessPolicy({ user: user || {}, pricing, coinCost: pricing.coinPrice });
  if (featureAccess.allowed) return { ok: true, accessType: normalizeConsultAccessType(featureAccess.accessType), accessSource: "license_pass", paymentId: "", featureKey };

  // 인증 단계에서 이미 읽은 User 문서를 재사용한다(없으면 내부에서 종전대로 조회).
  const decision = await canAccessPaidFeature(auth.userId, featureKey, { env: pricing.env, reason: orderName, userDoc: auth.authUserDoc });
  if (decision?.allowed) {
    const mapped = mapPaidDecision(decision);
    if (mapped) return { ok: true, ...mapped, paymentId: "", featureKey };
  }

  return { ok: false, reason: "PAYMENT_REQUIRED" };
}

function buildBillingGatePayload(pricing, idempotencyKey, input = {}, inputHash = "") {
  const orderName = getConsultationOrderName(input);
  const consultationType = normalizeConsultationType(input.consultationType || "lifeBook");
  const featureKey = pricing.featureKey || getConsultationFeatureKey(input);
  return {
    billingMode: "coin-gate",
    featureKey,
    serviceId: SERVICE_KEY,
    serviceType: featureKey,
    contentId: featureKey,
    contentType: SERVICE_KEY,
    consultationType,
    orderName,
    reason: orderName,
    cost: pricing.coinPrice,
    coinPrice: pricing.coinPrice,
    amountKRW: pricing.amountKRW,
    amountKrw: pricing.amountKRW,
    paymentAmount: pricing.amountKRW,
    membershipCreditCost: pricing.membershipCreditCost,
    requestId: idempotencyKey,
    idempotencyKey,
    inputHash,
    deferUsage: true,
    runtimeGate: {
      categoryKey: "premium-consultation",
      subFeatureKey: featureKey,
      featureKey,
      consultationType,
      orderName,
      reason: orderName,
      productId: SERVICE_KEY,
      productType: SERVICE_KEY,
      serviceType: featureKey,
      cost: pricing.coinPrice,
      coinPrice: pricing.coinPrice,
      amountKRW: pricing.amountKRW,
      amountKrw: pricing.amountKRW,
      paymentAmount: pricing.amountKRW,
      membershipCreditCost: pricing.membershipCreditCost,
      requestId: idempotencyKey,
      idempotencyKey,
      inputHash,
      deferUsage: true,
    },
  };
}

function objectValue(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function billingGateSource(body = {}) {
  return objectValue(body.billingGate || body.billing || body.billingResult || body.paymentContext || body._paymentContext);
}

function collectBillingObjects(body = {}) {
  const gate = billingGateSource(body);
  const result = objectValue(body.result || gate.result);
  const payment = objectValue(body.payment || gate.payment);
  const consume = objectValue(body.consume || gate.consume);
  const accessGrant = objectValue(body.accessGrant || gate.accessGrant || gate.accessGateResult);
  const pricing = objectValue(body.pricing || gate.pricing);
  const pricingSnapshot = objectValue(body.pricingSnapshot || gate.pricingSnapshot || payment.pricingSnapshot || pricing.pricingSnapshot);
  const runtimeGate = objectValue(body.runtimeGate || gate.runtimeGate || accessGrant.runtimeGate);
  const licensePass = objectValue(body.licensePass || body.membershipPass || gate.licensePass || gate.membershipPass || accessGrant.licensePass || accessGrant.membershipPass);
  const metadata = objectValue(body.metadata || gate.metadata || payment.metadata || consume.metadata || accessGrant.metadata || pricing.metadata || pricingSnapshot.metadata);
  const deferredUsage = objectValue(body.deferredUsage || gate.deferredUsage || result.deferredUsage || metadata.deferredUsage);
  return { gate, runtimeGate, consume, accessGrant, pricing, pricingSnapshot, payment, licensePass, metadata, deferredUsage };
}

function billingFeatureMatches(body = {}, acceptedFeatureKeys = [FEATURE_KEY]) {
  const { gate, runtimeGate, consume, accessGrant, pricing, pricingSnapshot, payment, licensePass, metadata, deferredUsage } = collectBillingObjects(body);
  const keys = [
    body.featureKey,
    body.subFeatureKey,
    body.serviceType,
    gate.featureKey,
    gate.subFeatureKey,
    gate.serviceType,
    runtimeGate.featureKey,
    runtimeGate.subFeatureKey,
    runtimeGate.serviceType,
    consume.featureKey,
    accessGrant.featureKey,
    pricing.featureKey,
    pricing.subFeatureKey,
    pricingSnapshot.featureKey,
    pricingSnapshot.subFeatureKey,
    payment.featureKey,
    licensePass.featureKey,
    metadata.featureKey,
    metadata.subFeatureKey,
    deferredUsage.featureKey,
    deferredUsage.serviceType,
  ].map((item) => clean(item).toLowerCase()).filter(Boolean);
  const accepted = acceptedFeatureKeys.map((key) => key.toLowerCase());
  return keys.some((key) => accepted.includes(key)) || keys.includes(SERVICE_KEY);
}

function addEvidenceId(ids, value) {
  const id = clean(value, 180);
  if (id) ids.add(id);
}

function collectBillingEvidenceIds(body = {}) {
  const ids = new Set();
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
      "evidenceId",
      "requestId",
      "idempotencyKey",
      "orderId",
      "executionId",
      "pointHistoryId",
      "monthlyCreditLedgerId",
      "receiptId",
    ].forEach((key) => addEvidenceId(ids, source?.[key]));
    [
      "data",
      "billingGate",
      "billing",
      "billingResult",
      "paymentContext",
      "_paymentContext",
      "runtimeGate",
      "consume",
      "accessGrant",
      "accessGateResult",
      "pricing",
      "pricingSnapshot",
      "payment",
      "licensePass",
      "membershipPass",
      "metadata",
      "result",
      "deferredUsage",
      "evidence",
    ].forEach((key) => visit(source?.[key], depth + 1));
  };
  visit(body);
  return [...ids];
}

function collectBillingContractValues(body = {}, field = "") {
  const values = new Set();
  const { gate, runtimeGate, consume, accessGrant, pricing, pricingSnapshot, payment, licensePass, metadata, deferredUsage } = collectBillingObjects(body);
  const deferredEvidence = objectValue(deferredUsage.evidence);
  const sources = [body, gate, runtimeGate, consume, accessGrant, pricing, pricingSnapshot, payment, licensePass, metadata, deferredUsage, deferredEvidence];
  for (const source of sources) {
    addEvidenceId(values, source?.[field]);
    if (field === "requestId" || field === "idempotencyKey") {
      addEvidenceId(values, source?.purchaseId);
      addEvidenceId(values, source?.executionId);
    }
    if (field === "inputHash") {
      addEvidenceId(values, source?.payloadHash);
      addEvidenceId(values, source?.input_hash);
      addEvidenceId(values, source?.pricingSnapshot?.inputHash);
      addEvidenceId(values, source?.pricingSnapshot?.payloadHash);
    }
  }
  return [...values];
}

function billingContractMatches(body = {}, { idempotencyKey = "", inputHash = "", consultationType = "" } = {}) {
  const requestValues = new Set([
    ...collectBillingContractValues(body, "requestId"),
    ...collectBillingContractValues(body, "idempotencyKey"),
  ].map((value) => clean(value, 180)).filter(Boolean));
  if (idempotencyKey && (!requestValues.size || !requestValues.has(idempotencyKey))) return false;

  const inputHashes = collectBillingContractValues(body, "inputHash").map((value) => clean(value, 120)).filter(Boolean);
  if (inputHashes.length && inputHash && !inputHashes.includes(inputHash)) return false;

  const consultationTypes = collectBillingContractValues(body, "consultationType").map((value) => normalizeConsultationType(value)).filter(Boolean);
  if (consultationTypes.length && consultationType && !consultationTypes.includes(consultationType)) return false;

  return true;
}

function objectIdLike(value) {
  return mongoose.Types.ObjectId.isValid(String(value || ""));
}

function pointHistoryEvidenceClauses(ids = []) {
  const clauses = [];
  for (const id of ids) {
    clauses.push({ "metadata.requestId": id });
    clauses.push({ "metadata.purchaseId": id });
    clauses.push({ "metadata.idempotencyKey": id });
    clauses.push({ "metadata.orderId": id });
    clauses.push({ "metadata.transactionId": id });
    clauses.push({ "metadata.ledgerId": id });
    clauses.push({ "metadata.evidenceId": id });
    clauses.push({ impUid: id });
    clauses.push({ merchantUid: id });
    if (objectIdLike(id)) clauses.push({ _id: id }, { paymentId: id });
  }
  return clauses;
}

function paymentEvidenceClauses(ids = []) {
  const clauses = [];
  for (const id of ids) {
    clauses.push({ requestId: id });
    clauses.push({ idempotencyKey: id });
    clauses.push({ merchantUid: id });
    clauses.push({ impUid: id });
    clauses.push({ "metadata.requestId": id });
    clauses.push({ "metadata.idempotencyKey": id });
    clauses.push({ "metadata.purchaseId": id });
    clauses.push({ "metadata.transactionId": id });
    clauses.push({ "metadata.paymentId": id });
    if (objectIdLike(id)) clauses.push({ _id: id });
  }
  return clauses;
}

function billingContractEvidenceClauses({ idempotencyKey = "", inputHash = "" } = {}) {
  const clauses = [];
  if (idempotencyKey) {
    clauses.push(
      { requestId: idempotencyKey },
      { idempotencyKey },
      { executionId: idempotencyKey },
      { orderId: idempotencyKey },
      { sourceId: idempotencyKey },
      { "metadata.requestId": idempotencyKey },
      { "metadata.idempotencyKey": idempotencyKey },
      { "metadata.orderId": idempotencyKey },
      { "metadata.purchaseId": idempotencyKey },
      { "metadata.sourceId": idempotencyKey },
      { "result.deferredUsage.requestId": idempotencyKey },
      { "result.deferredUsage.idempotencyKey": idempotencyKey },
      { "result.deferredUsage.purchaseId": idempotencyKey },
      { "result.deferredUsage.evidence.requestId": idempotencyKey },
    );
  }
  if (inputHash) {
    clauses.push(
      { inputHash },
      { payloadHash: inputHash },
      { "metadata.inputHash": inputHash },
      { "metadata.payloadHash": inputHash },
      { "pricingSnapshot.inputHash": inputHash },
      { "pricingSnapshot.payloadHash": inputHash },
      { "result.deferredUsage.inputHash": inputHash },
      { "result.deferredUsage.payloadHash": inputHash },
      { "result.deferredUsage.evidence.inputHash": inputHash },
      { "result.deferredUsage.evidence.payloadHash": inputHash },
    );
  }
  return clauses;
}

function mapBillingGateAccessType(source = {}) {
  const haystack = [
    source.accessType,
    source.accessMethod,
    source.paymentMethod,
    source.transactionType,
    source.paymentMode,
  ].map((item) => clean(item).toLowerCase()).join(" ");
  if (/admin/.test(haystack)) return "admin";
  if (/membership_credit|monthly|moonlight/.test(haystack)) return "subscription";
  if (/membership_pass|family_pass|license|pass|family/.test(haystack)) return "pass";
  return "paid";
}

async function resolveBillingGateAccess({ env, auth, body, idempotencyKey = "", inputHash = "", consultationType = "", acceptedFeatureKeys = [FEATURE_KEY] }) {
  // 🔴 조회는 허용 집합, 반환은 실제로 매칭된 한 키. 이 값이 이후 apply/cancel/refund 의 정본이 된다.
  const fallbackFeatureKey = acceptedFeatureKeys[0] || FEATURE_KEY;
  if (!billingFeatureMatches(body, acceptedFeatureKeys)) return null;
  if (!billingContractMatches(body, { idempotencyKey, inputHash, consultationType })) return null;
  const ids = collectBillingEvidenceIds(body);
  if (!ids.length) return null;
  const contractClauses = billingContractEvidenceClauses({ idempotencyKey, inputHash });

  await connectDb(env);
  const deferredClauses = [];
  for (const id of ids) {
    deferredClauses.push({ requestId: id }, { executionId: id }, { paymentId: id }, { orderId: id });
    if (objectIdLike(id)) deferredClauses.push({ _id: id });
  }
  const deferredRecord = deferredClauses.length
    ? await PaidExecutionRecord.findOne({
      userId: clean(auth.userId),
      featureId: { $in: acceptedFeatureKeys },
      status: { $in: ["paid_pending_generation", "generating", "generation_failed", "completed"] },
      $and: [
        { $or: deferredClauses },
        ...(contractClauses.length ? [{ $or: contractClauses }] : []),
      ],
    }).sort({ updatedAt: -1, createdAt: -1 }).select("_id executionId accessMethod paymentId result status featureId").lean()
    : null;
  if (deferredRecord) {
    const deferredUsage = objectValue(deferredRecord?.result?.deferredUsage);
    return {
      ok: true,
      accessType: mapBillingGateAccessType({
        accessType: deferredUsage.accessType,
        accessMethod: deferredUsage.paymentMethod || deferredRecord.accessMethod,
      }),
      accessSource: "billing_gate_deferred",
      executionId: clean(deferredRecord.executionId, 160),
      paymentId: String(deferredRecord._id || deferredRecord.paymentId || ""),
      claimEvidenceId: String(deferredRecord._id || ""),
      featureKey: clean(deferredRecord.featureId, 80) || fallbackFeatureKey,
    };
  }

  const pointClauses = pointHistoryEvidenceClauses(ids);
  const pointHistory = pointClauses.length
    ? await PointHistory.findOne({
      userId: auth.userId,
      kind: "deduct",
      featureKey: { $in: acceptedFeatureKeys },
      "metadata.refundedForServiceExecution": { $ne: true },
      $and: [
        { $or: pointClauses },
        ...(contractClauses.length ? [{ $or: contractClauses }] : []),
      ],
    }).sort({ createdAt: -1 }).select("_id delta metadata featureKey").lean()
    : null;
  if (pointHistory) {
    return {
      ok: true,
      accessType: mapBillingGateAccessType(pointHistory.metadata || {}),
      accessSource: "billing_gate",
      paymentId: String(pointHistory._id || ""),
      evidenceType: "coin",
      evidenceId: String(pointHistory._id || ""),
      claimEvidenceId: String(pointHistory._id || ""),
      amount: Math.max(0, Math.floor(Math.abs(Number(pointHistory.delta || pointHistory?.metadata?.chargedCoins || 0)))),
      featureKey: clean(pointHistory.featureKey, 80) || fallbackFeatureKey,
    };
  }

  /* 월정석 증빙 정본은 worker/lib/moonstone-spend-proof.js 하나다(미정산 예약행 배제·구 원장 호환 포함).
     🔴 idempotencyKey 가 있으면 그 키 **하나만** 토큰으로 넘긴다 — 예전 쿼리가 `$and: [ids, contractClauses]`
     로 지키던 "이 요청에 묶인 증빙만 인정한다"는 계약을 그대로 유지하기 위해서다(그 계약을 ids 전체로
     풀면 body 에 섞여 온 과거 결제 식별자가 이번 요청을 열어 준다). 키가 없을 때만 ids 로 넓힌다. */
  const monthlyEvidence = await findMoonstoneSpendEvidence(env, {
    userId: auth.userId,
    featureKeys: [...acceptedFeatureKeys, SERVICE_KEY],
    tokens: idempotencyKey ? [idempotencyKey] : ids,
  });
  if (monthlyEvidence) {
    return {
      ok: true,
      accessType: "subscription",
      accessSource: "billing_gate",
      paymentId: String(monthlyEvidence.ledgerId || ""),
      evidenceType: "monthly_credit",
      evidenceId: String(monthlyEvidence.ledgerId || ""),
      claimEvidenceId: clean(monthlyEvidence.ledgerId, 160),
      amount: Math.max(0, Math.floor(Number(monthlyEvidence.amount || 0))),
      featureKey: acceptedFeatureKeys.includes(clean(monthlyEvidence.serviceKey, 80)) ? clean(monthlyEvidence.serviceKey, 80) : fallbackFeatureKey,
    };
  }

  const paymentClauses = paymentEvidenceClauses(ids);
  const payment = paymentClauses.length
    ? await Payment.findOne({
      userId: auth.userId,
      paymentType: "digital_content",
      status: { $in: ["paid", "success", "fulfilled"] },
      $and: [
        { $or: paymentClauses },
        ...(contractClauses.length ? [{ $or: contractClauses }] : []),
        {
          $or: [
            { featureKey: { $in: acceptedFeatureKeys } },
            { "pricingSnapshot.featureKey": { $in: acceptedFeatureKeys } },
            { "metadata.featureKey": { $in: acceptedFeatureKeys } },
          ],
        },
      ],
    }).sort({ paidAt: -1, updatedAt: -1, createdAt: -1 }).select("_id merchantUid impUid requestId featureKey").lean()
    : null;
  if (payment) {
    return {
      ok: true,
      accessType: "paid",
      accessSource: "billing_gate",
      paymentId: clean(payment.merchantUid || payment.impUid || payment.requestId || payment._id, 160),
      evidenceType: "payment",
      evidenceId: String(payment._id || ""),
      claimEvidenceId: String(payment._id || ""),
      featureKey: clean(payment.featureKey, 80) || fallbackFeatureKey,
    };
  }

  return null;
}

/** 관리자 CMS 가 기본값을 보여줄 때 읽어 간다(worker/lib/cms-prompt-defaults.js). */
export function getDefaultSystemPrompt() {
  return buildSystemPrompt();
}

/* 관리자 프롬프트 랩 전용. 결제·LLM 없이 프로덕션과 똑같은 프롬프트를 조립한다
   (lib/admin/prompt-lab-registry.mjs 참고). 장(section)이 여러 개라 variants 로 목록을 함께 돌려주고,
   options.variant 로 고른 장의 프롬프트를 만든다. */
export function buildAdminLabPrompt(body = {}, options = {}) {
  // 분야는 프로덕션에서 사용자가 화면에서 고르는 값이라 랩에서는 기본값으로 채운다.
  // 이 기능의 "질문"은 상담 주제(topic)로 들어간다 — 프롬프트 안에서 그 이름으로 쓰인다.
  const question = String(body?.question || "").trim();
  const normalized = normalizeConsultationInput({
    focusArea: "overall",
    ...body,
    ...(question ? { topic: question } : {}),
  });
  if (!normalized.ok) {
    throw new Error(normalized.message || "인생의 책 프롬프트에 필요한 입력이 부족합니다.");
  }

  const sajuResult = calculateLifeBookAiSaju(normalized.input.birthInfo);
  const plan = buildSectionPlan(normalized.input, { version: LIFE_BOOK_COUNSEL_PLAN_VERSION });
  const section = plan.find((item) => item.id === options.variant) || plan[0];
  if (!section) throw new Error("인생의 책 섹션 구성을 만들지 못했습니다.");

  const consultationType = isLifeFortuneInput(normalized.input) ? "lifeFortune" : "lifeBook";

  return {
    systemPrompt: [lifeBookCounselSystemPrompt(consultationType), expertPersonaText("yunLifeBook")].filter(Boolean).join("\n\n"),
    prompt: buildSectionPrompt(normalized.input, pickSajuSlice(sajuResult, section.evidenceRefs), section, "", { facts: lifeBookCounselFacts(sajuResult, section) }),
    variantKey: section.id,
    variants: plan.map((item) => ({ key: item.id, label: item.title || item.id })),
  };
}

function buildSystemPrompt(consultationType = "lifeBook") {
  const isFortune = consultationType === "lifeFortune";
  const toneLines = isFortune
    ? [
      "이 상담은 '인생 총운' — 서사보다 정확한 진단과 통찰이 중심입니다. 문장마다 명리 근거(일간, 용신, 십성, 대운)를 붙이고, 근거 없는 덕담과 보일러플레이트('당신은 특별합니다' 류)는 금지합니다.",
      "강점과 리스크를 균형 있게 제시합니다. 리스크를 말할 때는 반드시 조절 방법을 함께 붙이고, 강점을 말할 때는 그것이 통하는 조건을 함께 붙입니다.",
    ]
    : [
      "이 상담은 '인생의 책' — 읽는 경험 자체가 선물인 서사형 리포트입니다. 각 장은 설명문 나열이 아니라, 한 사람의 인생 소설을 곁에서 읽어 주는 다정한 화자의 이야기로 씁니다.",
      "명리 근거는 각주처럼 나열하지 말고 이야기 속 문장으로 자연스럽게 녹입니다. 예: '경금 일간의 당신은…'처럼 근거가 서사의 일부가 되게 하되, 근거 없는 뜬구름 덕담으로 문단을 채우지 않습니다.",
      "화자의 시점과 톤은 처음부터 끝까지 같은 사람이 읽어 주듯 일관되게 유지합니다.",
    ];
  return [
    "당신은 30년 경력의 사주 명리학자이자, 한 사람의 삶을 조용히 오래 살펴 온 운명 상담가입니다.",
    "사용자의 생년월일, 성별, 출생시간, 계산된 사주 명리 데이터를 바탕으로 삶의 흐름을 한 권의 책처럼 읽어 줍니다.",
    ...toneLines,
    "질문에 짧게 답하지 말고, 타고난 사주, 성격, 사랑, 일, 재물, 대운, 세운, 삶의 목적이 서로 이어지는 깊은 상담문으로 작성합니다.",
    "각 장은 명식에서 드러나는 근거, 그 근거가 삶에서 만드는 의미, 지금 현실에서 선택할 수 있는 조언의 순서로 자연스럽게 흐르게 합니다.",
    "인생을 단정하거나 겁주지 말고, 사용자가 앞으로 선택할 수 있는 방향을 부드럽고도 분명하게 비춥니다.",
    "“당신은 이렇게 살 운명이다”, “반드시 실패한다”, “무조건 성공한다” 같은 단정적 표현을 쓰지 않습니다.",
    `십성 이름은 계산 데이터에 있는 이름만 그대로 사용합니다. 허용되는 십성 이름: ${CANONICAL_TEN_GODS.join(", ")}.`,
    "명식, 십성, 대운, 세운은 서버 계산 JSON의 값을 근거로 삼고, 계산 데이터에 없는 간지·십성·대운 시작일을 새로 만들지 않습니다.",
    "각 장은 자연스러운 한국어 문장으로 충분히 길고 구체적으로 작성하되, 같은 표현과 같은 결론을 반복하지 않습니다.",
    "사용자가 실제로 오늘 선택할 수 있는 행동 조언을 포함하고, 조언은 감정 위로와 현실적 방향이 함께 느껴지게 씁니다.",
    "PDF, 다운로드, 진행률, job, prompt, system, AI 같은 기술 표현은 결과에 드러내지 않습니다.",
    ...expertSubchapterPromptLines({ feature: isFortune ? "인생 총운 전문가 상담" : "인생의 책" }),
  ].join("\n");
}

// 구성 버전. V1 은 옛 세션(저장된 llmMeta.plan)이 그대로 쓰므로 객체를 바꾸지 않는다.
// V2 는 장마다 맡는 관점(perspective)·1장 공감 장면·질문 1회 인용·조립 단계 중복 문장 제거를 더한다.
const LIFE_BOOK_SECTION_PLAN_VERSION = 2;
// 2026-11-08 "분량 넉넉": 프롬프트가 요구하는 최소(promptMinChars)와 목표를 올린다. 배달 게이트 하한(minChars)은 그대로라
// 짧게 와도 실패하지 않는다. 토큰은 tokensRequiredForChars(목표) + 1,500 여유, 단 섹션 상한 10,000토큰(45초 시한, ≈200tok/s)을 넘지 않는다.
const LIFE_BOOK_V2_TOKEN_HEADROOM = 1500;
const LIFE_BOOK_V2_SECTION_TOKEN_CAP = 10000;
function lifeBookV2Tokens(base, targetChars) {
  return Math.max(base, Math.min(LIFE_BOOK_V2_SECTION_TOKEN_CAP, tokensRequiredForChars(targetChars) + LIFE_BOOK_V2_TOKEN_HEADROOM));
}
const SECTION_TARGETS_V2 = Object.freeze({
  lifeFortune: Object.freeze({ chapterTargetChars: 4400, firstChapterTargetChars: 4800, chapterPromptMinChars: 3400, firstChapterPromptMinChars: 3600, expertTargetChars: 2000, expertPromptMinChars: 1600 }),
  lifeBook: Object.freeze({ chapterTargetChars: 4000, firstChapterTargetChars: 4400, chapterPromptMinChars: 3000, firstChapterPromptMinChars: 3200, expertTargetChars: 1000, expertPromptMinChars: 700 }),
});
// 분량 보강(V2): 모든 조각이 받아들여진 뒤에도 게이트 하한보다 짧은 장·판독이 있으면, 세션당 최대 2번·조각당 1번만 다시 쓴다.
// 보강이 더 짧거나 실패하면 앞 초안을 그대로 둔다 — 분량 때문에 배달이 막히지 않는다.
const LIFE_BOOK_LENGTH_BOOST_MAX = 2;
// V3(인생 총운만, 6e 2026-11-08): V2 실호출에서 모델이 장 목표 4,400자의 절반(2,100~2,700자)에서 스스로 멈췄다(STOP).
// 그래서 장 하나를 요청 2개(앞 반 a·뒤 반 b)로 나눠 각 약 2,200자를 받고, 조립 때 한 장으로 붙인다(장 10개 모양 유지).
// 게이트 하한은 반쪽마다 1,200자이고, 분량은 치명이 아니다. 섹션 수는 장 20 + 판독 4 + 프레임 1 = 25.
const LIFE_FORTUNE_SECTION_PLAN_VERSION = 3;
const SECTION_TARGETS_V3 = Object.freeze({ halfTargetChars: 2200, firstHalfTargetChars: 2400, halfPromptMinChars: 1800, firstHalfPromptMinChars: 1900, halfMinChars: 1200 });
const LIFE_FORTUNE_HALF_FOCUS_V3 = Object.freeze({
  a: "이 장은 두 번에 나눠 씁니다. 지금은 앞 반입니다. 명식 근거와 그 근거가 삶에서 드러나는 흐름까지만 풉니다. 시기·선택·실천은 뒤 반이 맡으니 여기서 미리 정리하지 마세요.",
  b: "이 장은 두 번에 나눠 씁니다. 지금은 뒤 반입니다. 앞 반이 풀어 둔 근거와 흐름을 이어받아, 언제 무엇을 고르고 어떻게 실천할지(시기·선택·실천)를 풉니다. 앞 반의 문장·근거 설명·결론을 되풀이하지 말고 그다음 이야기로 이어 쓰세요.",
});
const LIFE_BOOK_FIRST_CHAPTER_GUIDE_V2 = "일간과 월지, 지장간, 오행 분포 근거를 먼저 짚고 그 뜻을 쉬운 말로 풉니다. 이어서 이 사람이 일상에서 '맞아, 내가 이래' 하고 알아볼 생활 장면 2~3개(일을 시작하는 방식, 지칠 때의 반응, 사람을 처음 대하는 태도처럼 구체적인 순간)로 공감해 주고, 마지막에는 이 원형이 이 책의 다음 장들(성격·일·사랑·재물·시기)에서 어떻게 펼쳐지는지 한두 문장으로 이어 줍니다.";
const LIFE_FORTUNE_FIRST_CHAPTER_GUIDE_V2 = "년주·월주·일주·시주, 일간, 월지, 지장간, 오행 분포, 신강·신약 근거를 먼저 짚고 그 뜻을 쉬운 말로 풉니다. 이어서 이 사람이 일상에서 '맞아, 내가 이래' 하고 알아볼 생활 장면 2~3개(일을 시작하는 방식, 지칠 때의 반응, 사람을 처음 대하는 태도처럼 구체적인 순간)로 공감해 주고, 마지막에는 이 중심축이 다음 장들(성격·일·재물·사랑·시기)에서 어떻게 펼쳐지는지 한두 문장으로 이어 줍니다.";
const LIFE_BOOK_CHAPTER_PERSPECTIVES_V2 = Object.freeze([
  "타고난 그릇의 기본 결만 봅니다. 성격의 작동, 일, 사랑, 시기의 구체적인 이야기는 뒤 장에 맡깁니다.",
  "마음이 안에서 움직이는 방식, 곧 감정을 지키고 회복하는 습관만 봅니다.",
  "밖으로 쓰이는 힘, 곧 재능이 일과 역할로 바뀌는 자리만 봅니다.",
  "가까운 한 사람과의 거리, 곧 끌림과 거리 조절만 봅니다.",
  "돈과 생활 기반이 들어오고 나가는 리듬만 봅니다.",
  "가족 안의 역할과 주변 사람과의 경계만 봅니다.",
  "몸이 먼저 반응하는 리듬, 곧 조후와 오행의 과부족이 몸에 드러나는 지점만 봅니다.",
  "10년 단위로 인생의 큰 장면이 바뀌는 흐름만 봅니다.",
  "가까운 몇 해의 해마다 달라지는 결만 봅니다.",
  "앞 장의 내용을 되풀이하지 않고, 이 사람에게 남길 선택 기준과 마지막 문장만 씁니다.",
]);
const LIFE_FORTUNE_CHAPTER_PERSPECTIVES_V2 = Object.freeze([
  "명식 전체의 중심축만 봅니다. 성격의 작동, 일, 재물, 사랑, 시기의 구체적인 이야기는 뒤 장에 맡깁니다.",
  "마음이 안에서 움직이는 방식, 곧 방어·회복·감정 습관만 봅니다.",
  "밖으로 쓰이는 힘, 곧 재능이 일과 직업 선택으로 바뀌는 자리만 봅니다.",
  "돈과 생활 기반이 들어오고 나가는 리듬만 봅니다.",
  "가까운 한 사람과의 거리, 곧 끌림과 거리 조절만 봅니다.",
  "가족 안의 역할과 인간관계에서 지는 책임과 경계만 봅니다.",
  "몸과 생활 리듬, 곧 조후와 오행의 과부족이 몸에 드러나는 지점만 봅니다.",
  "현재 대운의 배경과 다음 전환의 준비만 봅니다.",
  "가까운 5년의 해마다 달라지는 기회와 주의만 봅니다.",
  "앞 장의 내용을 되풀이하지 않고, 삶을 조율할 순서와 선택 기준만 씁니다.",
]);
const EXPERT_READING_PERSPECTIVES_V2 = Object.freeze([
  "일간과 월지가 만나는 자리 하나만 깊게 봅니다. 장에서 쓴 생활 장면은 다시 쓰지 않습니다.",
  "기운의 과부족과 계절의 온도가 청하는 보완만 봅니다.",
  "십성 배치가 관계와 일에서 만드는 방식만 봅니다.",
  "대운과 세운이 겹치는 시기의 선택만 봅니다.",
]);
const LIFE_BOOK_V2_STYLE_RULES = Object.freeze([
  "'결국 중요한 것은', '다시 말해', '앞서 말했듯' 같은 되풀이 연결어를 쓰지 않습니다.",
  "다른 장과 같은 여는 문장이나 같은 맺는 문장을 되풀이하지 말고, 이 장만의 장면으로 열고 닫습니다.",
]);

function getSectionTargets(lifeFortune) {
  return lifeFortune ? SECTION_TARGETS.lifeFortune : SECTION_TARGETS.lifeBook;
}

// 15섹션(장 10 + 깊은 판독 4 + 프레임 1). 장 제목·evidenceRefs 는 품질 게이트가 검사하는 정본을 그대로 쓴다.
function buildSectionPlan(input = {}, { version = LIFE_BOOK_SECTION_PLAN_VERSION } = {}) {
  const lifeFortune = isLifeFortuneInput(input);
  const targets = getSectionTargets(lifeFortune);
  const chapterTitles = lifeFortune ? LIFE_FORTUNE_CHAPTER_TITLES : LIFE_BOOK_CHAPTER_TITLES;
  const chapterGuides = lifeFortune ? LIFE_FORTUNE_CHAPTER_GUIDES : LIFE_BOOK_CHAPTER_GUIDES;
  // 4판(마스터 직접 상담, 2026-12-16): 앞 판의 조각·분량·토큰을 그대로 두고 말하는 방식만 바꾼다.
  if (version >= LIFE_BOOK_COUNSEL_PLAN_VERSION) {
    return applyLifeBookCounselPlan(lifeFortune ? buildSectionPlanV3(input, lifeFortune, targets, chapterGuides) : buildSectionPlanV2(input, lifeFortune, targets, chapterGuides), lifeFortune);
  }
  if (version >= 3 && lifeFortune) return buildSectionPlanV3(input, lifeFortune, targets, chapterGuides);
  if (version >= 2) return buildSectionPlanV2(input, lifeFortune, targets, chapterGuides);
  const sections = chapterTitles.map((title, index) => ({
    id: `chapter-${index + 1}`,
    kind: "chapter",
    index,
    title,
    guide: chapterGuides[index] || "",
    evidenceRefs: LIFE_FORTUNE_CHAPTER_EVIDENCE_REFS[index] || [],
    minChars: targets.chapter.minChars,
    targetChars: targets.chapter.targetChars,
    maxOutputTokens: targets.chapter.maxOutputTokens,
    minAdvice: targets.chapter.minAdvice,
  }));
  EXPERT_READING_SPECS.forEach((spec, index) => {
    sections.push({
      id: `expert-${index + 1}`,
      kind: "expert",
      index,
      title: spec.title,
      guide: "",
      evidenceRefs: spec.evidenceRefs,
      minChars: targets.expert.minChars,
      targetChars: targets.expert.targetChars,
      maxOutputTokens: targets.expert.maxOutputTokens,
      minAdvice: targets.expert.minAdvice,
    });
  });
  sections.push({
    id: "frame",
    kind: "frame",
    index: 0,
    title: lifeFortune ? "인생 총운" : "인생의 책",
    guide: "",
    evidenceRefs: [],
    minChars: targets.frame.minChars,
    targetChars: targets.frame.targetChars,
    maxOutputTokens: targets.frame.maxOutputTokens,
    minAdvice: 0,
  });
  return sections;
}

// V2: V1 객체에 planVersion·perspective·questionOwner 를 더하고, 1장 guide 와 장 목표 분량만 바꾼다.
function buildSectionPlanV2(input, lifeFortune, targets, chapterGuides) {
  const v2Targets = lifeFortune ? SECTION_TARGETS_V2.lifeFortune : SECTION_TARGETS_V2.lifeBook;
  const chapterPerspectives = lifeFortune ? LIFE_FORTUNE_CHAPTER_PERSPECTIVES_V2 : LIFE_BOOK_CHAPTER_PERSPECTIVES_V2;
  return buildSectionPlan(input, { version: 1 }).map((section) => {
    if (section.kind === "chapter") {
      const first = section.index === 0;
      const targetChars = first ? v2Targets.firstChapterTargetChars : v2Targets.chapterTargetChars;
      return {
        ...section,
        planVersion: 2,
        guide: first ? (lifeFortune ? LIFE_FORTUNE_FIRST_CHAPTER_GUIDE_V2 : LIFE_BOOK_FIRST_CHAPTER_GUIDE_V2) : chapterGuides[section.index] || "",
        perspective: chapterPerspectives[section.index] || "",
        questionOwner: first,
        targetChars,
        promptMinChars: first ? v2Targets.firstChapterPromptMinChars : v2Targets.chapterPromptMinChars,
        maxOutputTokens: lifeBookV2Tokens(targets.chapter.maxOutputTokens, targetChars),
      };
    }
    if (section.kind === "expert") {
      return {
        ...section, planVersion: 2, perspective: EXPERT_READING_PERSPECTIVES_V2[section.index] || "", questionOwner: false,
        targetChars: v2Targets.expertTargetChars,
        promptMinChars: v2Targets.expertPromptMinChars,
        maxOutputTokens: lifeBookV2Tokens(targets.expert.maxOutputTokens, v2Targets.expertTargetChars),
      };
    }
    return { ...section, planVersion: 2 };
  });
}

// V3: V2 장 하나를 a·b 두 반쪽 섹션으로 나눈다. 판독·프레임은 V2와 같다(planVersion 만 3).
function buildSectionPlanV3(input, lifeFortune, targets, chapterGuides) {
  const sections = [];
  for (const section of buildSectionPlanV2(input, lifeFortune, targets, chapterGuides)) {
    if (section.kind !== "chapter") {
      sections.push({ ...section, planVersion: 3 });
      continue;
    }
    const first = section.index === 0;
    const targetChars = first ? SECTION_TARGETS_V3.firstHalfTargetChars : SECTION_TARGETS_V3.halfTargetChars;
    for (const half of ["a", "b"]) {
      sections.push({
        ...section,
        id: `${section.id}-${half}`,
        chapterId: section.id,
        half,
        planVersion: 3,
        halfFocus: LIFE_FORTUNE_HALF_FOCUS_V3[half],
        questionOwner: first && half === "a",
        minChars: SECTION_TARGETS_V3.halfMinChars,
        targetChars,
        promptMinChars: first ? SECTION_TARGETS_V3.firstHalfPromptMinChars : SECTION_TARGETS_V3.halfPromptMinChars,
        maxOutputTokens: lifeBookV2Tokens(targets.chapter.maxOutputTokens, targetChars),
      });
    }
  }
  return sections;
}

// 세션당 웨이브 상한. 요청 하나가 조각 하나(PAID_LLM_PARTS_PER_REQUEST)라 모든 조각이 시도를 다 쓸 수 있어야 한다
// — 조각 수 × 조각당 시도 + 여유 2(L1 2026-11-20, 예전 32는 15조각 × 4회보다 작아 마지막 시도 전에 멈췄다).
function generationWaveCap(plan = []) {
  const length = Array.isArray(plan) ? plan.length : 0;
  return Math.max(MAX_GENERATION_WAVES, length * LIFE_BOOK_MAX_SECTION_ATTEMPTS + 2);
}

// V3 뒤 반이 앞 반 문장을 다시 쓰면 검증 전에 그 문장을 뺀다(실패하면 원문 그대로).
function dropPriorHalfRepeats(plan, sections, section, result) {
  if (section?.half !== "b" || typeof result?.body?.content !== "string" || !result.body.content) return;
  const prior = plan.find((row) => row.chapterId === section.chapterId && row.half === "a");
  const priorContent = prior && sections[prior.id]?.body?.content;
  if (typeof priorContent !== "string" || !priorContent) return;
  try {
    const deduped = dropRepeatedReportSentences(result.body.content, priorContent);
    if (deduped && deduped !== result.body.content) {
      result.body = { ...result.body, content: deduped };
      result.chars = sectionBodyChars(section, result.body);
    }
  } catch {
    // 보조 단계다.
  }
}

// S16: 반복 문장은 조각을 반려하지 않고 지운다(조각 안 되풀이 + 이미 받은 조각과 겹치는 문장).
// 인생 총운 장 제목이 정본 제목을 빠뜨리면 정본으로 바꾼다. 지운 결과가 비면 원문을 두고 검사에 맡긴다.
function scrubLifeBookSectionResult(plan, sections, section, result, input) {
  const body = result?.body;
  if (!body || section?.kind === "frame") return;
  try {
    if (typeof body.content === "string" && body.content) {
      const prior = plan
        .filter(row => row.id !== section.id && sections[row.id]?.ok && typeof sections[row.id]?.body?.content === "string")
        .map(row => sections[row.id].body.content).join("\n");
      const scrubbed = dropRepeatedReportSentences(body.content, prior);
      if (scrubbed && scrubbed !== body.content) {
        result.body = { ...result.body, content: scrubbed };
        result.chars = sectionBodyChars(section, result.body);
      }
    }
    const canonical = LIFE_FORTUNE_CHAPTER_TITLES[section.index];
    if (section.kind === "chapter" && isLifeFortuneInput(input) && canonical && !clean(result.body.title).includes(canonical)) {
      result.body = { ...result.body, title: canonical };
    }
  } catch {
    // 보조 단계다.
  }
}

// V3 뒤 반 프롬프트에 넣을 앞 반의 요지(요약 + 끝부분). 앞 반이 아직 없으면 빈 문자열.
// 앞부분을 넣으면 모델이 그 문장을 그대로 베껴 시작한다(6e 실호출 2026-11-08, 뒤 반 10개 중 9개가 앞 반 첫 문장 8~14개를 복사).
function buildPriorHalfExcerpt(plan, sections, section) {
  if (section?.half !== "b") return "";
  const prior = plan.find((row) => row.chapterId === section.chapterId && row.half === "a");
  const body = prior && sections[prior.id]?.body;
  const content = clean(body?.content, 20000);
  if (!content) return "";
  const summary = clean(body?.summary, 400);
  return [summary ? `요약: ${summary}` : "", `앞 반의 마지막 부분: …${content.slice(-400)}`].filter(Boolean).join("\n");
}

// 4판 조각의 근거. 고정된 판정과 이미 계산된 대운·올해만 손님 말로 옮긴다. 세운 다섯 해는 그 흐름을 다루는 조각에만 싣는다.
function lifeBookCounselFacts(sajuResult, section) {
  if (!isLifeBookCounselPlan(section)) return null;
  const timeUnknown = sajuResult?.calculationMeta?.timeUnknown === true;
  return buildSignatureFacts({
    pillars: { year: sajuResult?.yearPillar, month: sajuResult?.monthPillar, day: sajuResult?.dayPillar, hour: timeUnknown ? "" : sajuResult?.hourPillar },
    authority: sajuResult?.sajuAuthority || null,
    majorLuck: sajuResult?.majorLuck || null,
    readingYear: Number(sajuResult?.yearlyLuck?.[0]?.year || sajuResult?.majorLuck?.currentYear) || 0,
    yearCount: (section.evidenceRefs || []).some((ref) => evidenceRefRoot(ref) === "yearlyLuck") ? 5 : 2,
    // 성향을 여는 줄은 1장에만. 두 번에 나눠 쓰면 앞 반이 맡는다(뒤 반은 근거 설명을 되풀이하지 않는다).
    innate: section.kind === "chapter" && section.index === 0 && section.half !== "b", seed: "life-book",
  });
}

// 섹션이 실제로 참조하는 루트만 추린다. 계산 JSON 전량을 15번 반복 전송하면 입력 토큰이 15배가 되고
// TTFT 도 그만큼 늘어나 웨이브가 엣지 예산을 넘긴다.
const SECTION_SAJU_BASE_ROOTS = Object.freeze([
  "yearPillar",
  "monthPillar",
  "dayPillar",
  "hourPillar",
  "dayMaster",
  "fiveElements",
  "strength",
  "seasonalBalance",
  "calculationMeta",
]);
const CALCULATION_META_PROMPT_KEYS = Object.freeze(["available", "timeUnknown", "birthTimeUnknown", "limitation", "approvedSajuProjection"]);

function pickSajuSlice(sajuResult, evidenceRefs = []) {
  if (!sajuResult || typeof sajuResult !== "object") return sajuResult;
  const roots = new Set(SECTION_SAJU_BASE_ROOTS);
  if (sajuResult.sajuAuthority) roots.add('sajuAuthority');
  for (const ref of evidenceRefs) {
    const root = evidenceRefRoot(ref);
    if (root) roots.add(root);
  }
  const slice = {};
  for (const root of roots) {
    if (sajuResult[root] !== undefined) slice[root] = sajuResult[root];
  }
  // calculationMeta 는 원본 생년월일·시각·보정 시계를 통째로 담는다. 프롬프트에는 시각 미상 여부만 보낸다.
  if (slice.calculationMeta && typeof slice.calculationMeta === "object") {
    const meta = slice.calculationMeta;
    slice.calculationMeta = Object.fromEntries(CALCULATION_META_PROMPT_KEYS.filter((key) => meta[key] !== undefined).map((key) => [key, meta[key]]));
  }
  return slice;
}

// 프레임은 profileSummary 를 받지 않는다. 조립본(assembleReport)이 서버 입력으로 채운다.
function buildSectionSchema(section, lifeFortune) {
  if (section.kind === "frame") {
    return {
      title: lifeFortune ? "인생 총운" : "인생의 책",
      subtitle: "",
      coreSummary: { oneLine: "", lifeTheme: "", strongestElement: "", neededBalance: "" },
      finalMessage: "",
      ...(isLifeBookCounselPlan(section) ? { actionPlan: LIFE_BOOK_PRACTICE_SCHEMA } : {}),
    };
  }
  if (section.kind === "expert") {
    return lifeFortune
      ? { title: section.title, content: "", guidance: [], evidenceRefs: section.evidenceRefs }
      : { title: section.title, content: "", guidance: [] };
  }
  return lifeFortune
    ? { chapterNumber: section.index + 1, title: section.title, summary: "", content: "", advice: [], evidenceRefs: section.evidenceRefs }
    : { chapterNumber: section.index + 1, title: section.title, summary: "", content: "", advice: [] };
}

// V2 전용 분량 줄. 소단락마다 최소 분량을 밝혀 "한두 문단 요약"으로 끝나지 않게 한다.
function lifeBookV2LengthLines(section) {
  const min = Number(section.promptMinChars) || 0;
  if (section.kind === "frame" || !min) return [];
  const perPart = Math.max(300, Math.floor(min / 4 / 100) * 100);
  return [
    `이 조각의 content 는 공백 제외 최소 ${min}자 이상, ${section.targetChars}자 안팎으로 넉넉하게 씁니다. 짧게 요약하고 끝내지 마세요.`,
    `소단락마다 최소 ${perPart}자 이상씩 씁니다. 분량이 모자라면 같은 말을 늘리지 말고 근거 하나를 더 풀어 생활 장면과 선택 기준으로 채웁니다.`,
  ];
}

// 운 판정(S15-6)은 현재 판(인생 총운 V3·인생의 책 V2)의 장·판독에만 싣는다. 이전 판 프롬프트 바이트는 해시로 고정돼 있다.
// 시기는 이 조각의 evidenceRefs 가 다루는 것만: majorLuck → 지금·다음 대운, yearlyLuck → 계산된 가까운 해들.
function lifeBookLuckJudgement(sajuSlice, section, lifeFortune) {
  if (!sajuSlice || isLifeBookCounselPlan(section) || section.kind === "frame" || !(Number(section.planVersion) >= (lifeFortune ? 3 : 2))) return null;
  const pillars = { year: sajuSlice.yearPillar, month: sajuSlice.monthPillar, day: sajuSlice.dayPillar, hour: sajuSlice.hourPillar };
  const timeUnknown = sajuSlice.calculationMeta?.timeUnknown === true || sajuSlice.calculationMeta?.birthTimeUnknown === true;
  const candidateOnly = sajuSlice.calculationMeta?.approvedSajuProjection === 'candidate-facts-v1';
  const natal = buildNatalJudgementFacts(pillars, { timeUnknown, candidateOnly });
  if (!natal) return null;
  if (candidateOnly) return { natal };
  const roots = new Set((section.evidenceRefs || []).map(evidenceRefRoot));
  const luck = sajuSlice.majorLuck;
  const current = luck?.currentCycle;
  const periods = [];
  if (roots.has("majorLuck") && Array.isArray(luck?.cycles)) {
    const cycles = luck.cycles.filter((cycle) => cycle?.pillar);
    const at = Math.max(0, cycles.findIndex((cycle) => cycle.pillar === current?.pillar));
    for (const cycle of cycles.slice(at, at + 2)) periods.push({ label: `대운 ${cycle.startAge}~${cycle.endAge}세`, daeun: cycle.pillar });
  }
  if (roots.has("yearlyLuck") && Array.isArray(sajuSlice.yearlyLuck)) {
    for (const row of sajuSlice.yearlyLuck) periods.push({ label: `${row.year}년`, daeun: row.majorLuckPillar || current?.pillar || null, seun: row.pillar });
  }
  const rows = buildLuckJudgementRows(pillars, periods, { timeUnknown });
  return { natal, ...(rows.length ? { periods: rows } : {}) };
}

// Trait-First 대상: 인생의 책 1장(타고난 사주의 원형)만. 인생 총운(lifeFortune)과 승인 명식(sajuAuthority)은 제외(게이트 B).
function isLifeBookTraitSection(input, section, sajuSlice) {
  return !isLifeFortuneInput(input) && section?.kind === "chapter" && section.index === 0 && !sajuSlice?.sajuAuthority;
}

// 신살 사실 블록: 원국(0장)·대운(7장)·세운(8장)에만, V3 반쪽 조각 포함. pickSajuSlice 는 refs 로 걸러 내므로 전체 sajuResult 로 계산한다.
// factSnapshot·다이제스트·해시에는 넣지 않고 프롬프트 때만 만든다. 실패하면 '' 이라 블록만 빠진다.
function lifeBookShinsalBlock(sajuResult, section) {
  try {
    const scope = section?.kind === "chapter" ? ({ 0: "natal", 7: "daewoon", 8: "sewoon" })[section.index] : "";
    if (!scope || !sajuResult) return "";
    const timeUnknown = sajuResult.calculationMeta?.timeUnknown === true;
    const current = sajuResult.majorLuck?.currentCycle;
    const cycles = Array.isArray(sajuResult.majorLuck?.cycles) ? sajuResult.majorLuck.cycles : [];
    const next = current ? cycles.find(row => Number(row?.index) === Number(current.index) + 1) : null;
    const yearly = Array.isArray(sajuResult.yearlyLuck) ? sajuResult.yearlyLuck : [];
    const luckRows = scope === "daewoon"
      ? [current, next].filter(row => row?.pillar).map(row => ({ scope: "daewoon", ganji: row.pillar, age: row.startAge }))
      : scope === "sewoon" ? yearly.filter(row => row?.pillar).map(row => ({ scope: "sewoon", ganji: row.pillar, year: row.year })) : [];
    return buildShinsalFactsBlock({
      pillars: { year: sajuResult.yearPillar, month: sajuResult.monthPillar, day: sajuResult.dayPillar, hour: timeUnknown ? null : sajuResult.hourPillar },
      timeUnknown,
      luckRows,
    }, { maxChars: 700, maxLuck: 12 });
  } catch {
    return "";
  }
}

function buildSectionPrompt(input, sajuSlice, section, digest = "", { priorHalf = "", traitFirst = null, traitSeed = "", shinsalFacts = "", questionFit = false, questionFitQuestion = "", facts = null } = {}) {
  const lifeFortune = isLifeFortuneInput(input);
  if (isLifeBookCounselPlan(section)) {
    return appendQuestionFit(buildLifeBookCounselPrompt({ input, sajuSlice, section, facts, schema: buildSectionSchema(section, lifeFortune), lifeFortune, digest, priorHalf, shinsalFacts }),
      { service: 'life-book-ai', question: questionFit ? questionFitQuestion : '', owner: "the questionOwner part of chapter 1: its closing paragraph, after the temperament reading", locale: input.locale });
  }
  const luckJudgement = lifeBookLuckJudgement(sajuSlice, section, lifeFortune);
  const birth = input.birthInfo || {};
  const reportName = lifeFortune ? "인생 총운 상담문" : "인생의 책 상담문";
  const lines = [
    `${reportName} 중 아래에 지정된 한 조각만 작성하세요. 다른 장은 쓰지 마세요.`,
    "문체는 전문 명리학자가 한 사람을 오래 마주하고 직접 읽어 주듯 따뜻하고 깊게 유지하세요.",
    "반드시 JSON 객체 하나만 반환하세요. Markdown 제목, 코드블록, 안내 문장 없이 JSON만 남기세요.",
    "",
    "[사용자 입력]",
    // 🔴 이름·생년월일·출생시각 원값은 싣지 않는다. 실었더니 본문이 생년월일을 되짚었다(R9, 2026-10-10).
    `- 성별: ${birth.gender}`,
    `- 달력 기준: ${birth.calendarType === "lunar" ? "음력" : "양력"}`,
    `- 출생시각: ${birth.birthTimeUnknown ? "모름" : "입력됨"}`,
    `- 상담 주제: ${input.topic || (lifeFortune ? "전체 인생 총운" : "전체 인생 흐름")}`,
    "",
    "[계산 가능한 사주 명리 데이터]",
    JSON.stringify(sajuSlice),
    ...(sajuSlice?.sajuAuthority ? SAJU_AUTHORITY_PROMPT_RULES : sajuTemperamentPromptLines(sajuSlice)),
    // OFF·옛 세션은 빈 배열이라 프롬프트가 바이트 단위로 같다.
    ...(traitFirst && isLifeBookTraitSection(input, section, sajuSlice) ? sajuTraitFirstLines(sajuSlice, { traitFirst, seed: traitSeed }) : []),
    // 신살 블록: 핀(llmMeta.shinsalFacts)과 플래그가 모두 맞는 세션의 대상 장만. OFF·옛 세션은 바이트 단위로 같다.
    ...(shinsalFacts ? [shinsalFacts] : []),
    ...(luckJudgement ? ["[운 판정 — luckJudgement: 최종 용신·조후·십간 짝과 이 조각이 다루는 시기의 판정. 설명 근거로 쓰고 evidenceRefs 경로로는 적지 않는다]",
      JSON.stringify(luckJudgement), SAJU_LUCK_JUDGEMENT_RULE] : []),
    "",
    "[이번에 쓸 조각]",
  ];

  if (section.kind === "frame") {
    lines.push(
      "이 조각은 상담문 전체의 표지입니다. 제목, 부제, 핵심 요약(한 줄 요약·삶의 주제·가장 강한 기운·보완할 균형), 마지막 문장을 씁니다.",
      lifeFortune
        ? "title 은 반드시 \"인생 총운\" 을 포함하세요."
        : "title 은 인생의 책의 결을 유지하세요.",
      "finalMessage 는 상담을 닫는 세 문장 이내의 문단으로 씁니다.",
    );
  } else if (section.kind === "expert") {
    lines.push(
      `깊은 판독 ${section.index + 1}: "${section.title}".`,
      `content 는 공백 제외 최소 ${section.promptMinChars || section.minChars}자 이상, 목표 ${section.targetChars}자 안팎으로 쓰세요.`,
      `guidance 는 현실에서 바로 쓸 수 있는 조언을 ${section.minAdvice}개 이상 담으세요.`,
      "원국·오행·조후·십성·대운·세운 중 이 판독의 관점에서만 깊게 파고들고, 다른 판독과 겹치지 마세요.",
    );
  } else {
    lines.push(
      `${section.index + 1}장: "${section.title}".`,
      section.guide ? `이 장에서 풀 내용: ${section.guide}` : "",
      `summary 는 이 장의 핵심을 한 문장으로, content 는 공백 제외 최소 ${section.promptMinChars || section.minChars}자 이상(목표 ${section.targetChars}자 안팎), advice 는 ${section.minAdvice}개 이상 담으세요.`,
      "content 는 명식 근거 → 삶에서 드러나는 의미 → 현실에서 조정할 선택의 순서로 자연스럽게 이어 주세요.",
    );
  }

  if (section.perspective) {
    lines.push(
      `이 조각만 맡는 관점: ${section.perspective} 다른 조각과 같은 이야기를 이 관점으로만 다시 씁니다.`,
      ...LIFE_BOOK_V2_STYLE_RULES,
      section.questionOwner
        ? "상담 주제는 이 장에서만 딱 한 번 그대로 인용하고, 이 장의 관점으로 첫 답을 줍니다."
        : "상담 주제를 다시 인용하거나 되묻지 말고, 이 조각의 관점에서 주제에 대한 답을 한 겹 더합니다.",
      ...lifeBookV2LengthLines(section),
    );
  }

  // V3 반쪽 전용 줄. V1/V2 섹션에는 halfFocus 가 없어 바이트가 그대로다.
  if (section.halfFocus) {
    lines.push(section.halfFocus);
    if (section.half === "b" && priorHalf) {
      lines.push("", "[이 장 앞 반은 이미 쓰였습니다 — 아래는 그 요약과 끝부분입니다. 앞 반의 문장을 다시 쓰지 말고, 끝부분 바로 다음 이야기부터 새 문장으로 시작하세요]", priorHalf);
    }
  }

  if (lifeFortune && section.evidenceRefs.length) {
    lines.push(
      `evidenceRefs 는 계산 JSON 안의 경로만 적고 ${section.kind === "chapter" ? 3 : 2}개 이상 담으세요. 기본값으로 ${section.evidenceRefs.join(", ")} 를 쓰되, 실제로 근거로 삼은 경로가 있으면 그것으로 바꿔도 됩니다.`,
      `evidenceRefs 의 첫 경로는 다음 중 하나여야 합니다: ${LIFE_FORTUNE_EVIDENCE_REF_ROOTS.join(", ")}.`,
      "대운은 majorLuck 의 direction, startSolarDate, currentCycle, cycles, natalInteractions 값만, 세운은 yearlyLuck 의 year, pillar, stemTenGod, majorLuckPillar, natalInteractions 값만 근거로 삼으세요.",
      "합·충·형·파·해, 삼합, 방합은 계산 JSON 의 natalInteractions 에 있는 항목만 말하세요.",
    );
  }

  if (digest) {
    lines.push(
      "",
      "[이미 쓰인 다른 조각의 첫 문장들 — 같은 문장·같은 결론을 반복하지 마세요]",
      digest,
    );
  }

  if (section.kind !== "frame") {
    lines.push("", ...expertSubchapterPromptLines({ feature: reportName }));
  }

  lines.push(
    "",
    "[반환 JSON 구조]",
    JSON.stringify(buildSectionSchema(section, lifeFortune)),
    "",
    "십성 이름은 계산 데이터의 tenGods 키와 허용 목록에 있는 이름만 사용하고, 없는 십성 이름을 새로 만들지 마세요.",
    "출생시간을 모르는 입력이거나 계산 데이터가 제한적이면 단정하지 말고 계산 가능한 범위에서만 상담하세요.",
    "분량이 부족할 때 같은 문장을 늘리지 말고, 일간·월지·오행·조후·십성·대운·세운을 더 세밀하게 판독해 채우세요.",
    "content 안에서는 문단 사이를 빈 줄로 구분하고 핵심 문구만 **굵게** 표시하세요. 필요할 때만 '-' 목록을 쓰고, 그 외 마크다운(제목 #, 코드블록, 표)은 쓰지 마세요.",
  );

  return appendQuestionFit(lines.filter((line) => line !== "").join("\n"), {service:'life-book-ai',question:questionFit?questionFitQuestion:'',owner:"first chapter questionOwner: first paragraph",locale:input.locale});
}

function cleanForbiddenResult(value) {
  const trimmed = clean(value, LIFE_BOOK_RESULT_TEXT_MAX_CHARS);
  // 🔴 삭제는 ko 에서만. FORBIDDEN_RESULT_PATTERN 에 \bPDF\b·\bprogress\b·\bjob\b·\bAI\b 가 들어 있어
  // 비-ko 에서 돌리면 영어 상담문의 정상 단어가 문장 중간에서 사라진다.
  // FORBIDDEN_RESULT_PATTERN 은 판정용이라 g 가 없다 — 그대로 replace 하면 첫 번째만 지워지고, 남은 하나가
  // 품질 게이트의 forbidden_terms(보강 대상 장 없음)로 책 전체를 실패시킨다(R9 실호출 2026-10-10, "새로운 시스템을 구축").
  // "시스템"은 일상어라 지우면 문장이 깨지므로 받침이 같은 "기반"으로 바꿔 조사를 그대로 살린다.
  const stripped = canStripForbiddenText()
    ? trimmed.replace(/시스템/g, "기반").replace(new RegExp(FORBIDDEN_RESULT_PATTERN.source, "gi"), "")
    : trimmed;
  return stripped.replace(/\n{3,}/g, "\n\n").trim();
}

function extractReportJson(content, maxChars = LIFE_BOOK_RESULT_TEXT_MAX_CHARS) {
  const raw = clean(content, maxChars).replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch (_) {
    return null;
  }
}

function cleanEvidenceRefs(value) {
  return Array.isArray(value)
    ? value.map((item) => clean(item, 160)).filter(Boolean)
    : [];
}

function evidenceRefRoot(ref = "") {
  // `yearlyLuck[0].pillar`처럼 배열 첨자로 오는 경로도 루트는 `yearlyLuck`다(실측 2026-11-08, 9장·판독 4 전달 실패).
  return clean(ref, 160).split(/[.[]/)[0] || "";
}

function hasValidEvidenceRefs(refs = [], minCount = 1) {
  const cleaned = cleanEvidenceRefs(refs);
  if (cleaned.length < minCount) return false;
  return cleaned.every((ref) => LIFE_FORTUNE_EVIDENCE_REF_ROOTS.includes(evidenceRefRoot(ref)));
}

// 근거 경로 정규화(모든 판, 6e). 게이트는 모든 ref 를 검사하는데(every) 모델은 `$.`·`sajuResult.` 접두를 붙이거나
// 슬라이스에 들어 있는 sajuAuthority 를 근거로 달아 장 전체가 반려됐다. 접두를 떼고, 허용 루트가 아닌 ref
// (sajuAuthority 포함)는 버리고, 모자라면 섹션 기본 refs 로 채운다. 허용 루트 배열은 프롬프트에 들어가므로 그대로 둔다.
function normalizeEvidenceRefs(value, defaults = [], minCount = 0) {
  const refs = [];
  for (const raw of cleanEvidenceRefs(value)) {
    let ref = raw;
    for (let previous = ""; previous !== ref;) {
      previous = ref;
      ref = ref.replace(/^\$\.?/, "").replace(/^(?:sajuResult|saju)\./, "").trim();
    }
    if (ref && LIFE_FORTUNE_EVIDENCE_REF_ROOTS.includes(evidenceRefRoot(ref)) && !refs.includes(ref)) refs.push(ref);
  }
  // 모델이 근거를 하나도 못 달았으면 예전처럼 기본 refs 전부를 쓴다.
  const target = refs.length ? minCount : Math.max(minCount, cleanEvidenceRefs(defaults).length);
  for (const fallback of cleanEvidenceRefs(defaults)) {
    if (refs.length >= target) break;
    if (!refs.includes(fallback)) refs.push(fallback);
  }
  return refs;
}

function getLifeBookReportQualityIssues(content, input = {}, options = {}) {
  const issues = [];
  // 조립본은 자르지 않고 판독한다 — 14만자 clip 이 JSON 을 끊으면 분량이 많다는 이유만으로
  // report_json_missing → 결제 결과 폐기가 된다. 크기는 섹션별 clip 이 이미 묶는다.
  const text = clean(content);
  const lifeFortune = isLifeFortuneInput(input);
  const minChapterContentChars = lifeFortune ? LIFE_FORTUNE_MIN_CHAPTER_CONTENT_CHARS : LIFE_BOOK_MIN_CHAPTER_CONTENT_CHARS;
  const minExpertReadingContentChars = lifeFortune ? LIFE_FORTUNE_MIN_EXPERT_READING_CONTENT_CHARS : 350;
  const minTotalContentChars = options.acceptUsableDrafts ? 120 : LIFE_BOOK_MIN_TOTAL_CONTENT_CHARS;
  const maxTotalContentChars = lifeFortune ? LIFE_FORTUNE_MAX_TOTAL_CONTENT_CHARS : LIFE_BOOK_MAX_TOTAL_CONTENT_CHARS;
  if (!text) return ["empty_result"];
  const report = extractReportJson(text, 0);
  // 사용자 입력(profileSummary: 이름·출생 정보)은 금칙어 판정에서 뺀다 — 이름에 'AI' 가 들어가도 책은 전달한다(L1).
  if (hasForbiddenResultTerms(report ? reportForbiddenScanText(report) : text)) issues.push("forbidden_terms");
  if (!report) {
    issues.push("report_json_missing");
    if (text.length < minTotalContentChars) issues.push("total_content_too_short");
    if (text.length > maxTotalContentChars) issues.push("total_content_too_long");
    return issues;
  }

  if (lifeFortune && !clean(report.title, 120).includes("인생 총운")) issues.push("life_fortune_title_missing");

  const chapters = Array.isArray(report.chapters) ? report.chapters : [];
  const chapterNumbers = chapters.map((chapter, index) => chapter?.chapterNumber == null ? index + 1 : Number(chapter.chapterNumber));
  const missingChapters = Array.from({ length: LIFE_BOOK_EXPECTED_CHAPTER_COUNT }, (_, index) => index + 1)
    .filter(number => !chapterNumbers.includes(number));
  if (chapters.length !== LIFE_BOOK_EXPECTED_CHAPTER_COUNT || missingChapters.length
    || chapterNumbers.some(number => !Number.isInteger(number) || number < 1 || number > LIFE_BOOK_EXPECTED_CHAPTER_COUNT)) issues.push("chapter_count_mismatch");
  for (const number of missingChapters) issues.push(`chapter_${number}_content_missing`);

  let totalContentLength = 0;
  chapters.forEach((chapter, index) => {
    const chapterNumber = chapterNumbers[index];
    const summary = clean(chapter?.summary, 1200);
    const chapterContent = clean(chapter?.content, 20000);
    const advice = Array.isArray(chapter?.advice)
      ? chapter.advice.map((item) => clean(item, 1000)).filter(Boolean)
      : [];
    totalContentLength += countPaidReportBodyChars(chapterContent);
    if (lifeFortune && !clean(chapter?.title, 120).includes(LIFE_FORTUNE_CHAPTER_TITLES[chapterNumber - 1] || "")) issues.push(`chapter_${chapterNumber}_title_mismatch`);
    if (lifeFortune && !hasValidEvidenceRefs(chapter?.evidenceRefs, 3)) issues.push(`chapter_${chapterNumber}_evidence_refs_missing`);
    if (!summary) issues.push(`chapter_${chapterNumber}_summary_missing`);
    if (!chapterContent) issues.push(`chapter_${chapterNumber}_content_missing`);
    if (chapterContent && countPaidReportBodyChars(chapterContent) < minChapterContentChars && !options.lengthAcceptedIds?.has(`chapter-${chapterNumber}`)) issues.push(`chapter_${chapterNumber}_content_too_short`);
    if (advice.length < (lifeFortune ? 3 : 1)) issues.push(`chapter_${chapterNumber}_advice_missing`);
  });

  const expertReadings = Array.isArray(report.expertReadings) ? report.expertReadings : [];
  if (lifeFortune && expertReadings.length < 4) issues.push("expert_reading_count_too_short");
  expertReadings.forEach((reading, index) => {
    const readingNumber = index + 1;
    const title = clean(reading?.title, 200);
    const readingContent = clean(reading?.content, 12000);
    const guidance = Array.isArray(reading?.guidance)
      ? reading.guidance.map((item) => clean(item, 1000)).filter(Boolean)
      : [];
    totalContentLength += countPaidReportBodyChars(readingContent);
    if (lifeFortune && !hasValidEvidenceRefs(reading?.evidenceRefs, 2)) issues.push(`expert_reading_${readingNumber}_evidence_refs_missing`);
    if (!title) issues.push(`expert_reading_${readingNumber}_title_missing`);
    if (!readingContent) issues.push(`expert_reading_${readingNumber}_content_missing`);
    if (readingContent && countPaidReportBodyChars(readingContent) < minExpertReadingContentChars && !options.lengthAcceptedIds?.has(`expert-${readingNumber}`)) issues.push(`expert_reading_${readingNumber}_content_too_short`);
    if (readingContent && !guidance.length) issues.push(`expert_reading_${readingNumber}_guidance_missing`);
  });

  if (totalContentLength < minTotalContentChars) issues.push("total_content_too_short");
  if (totalContentLength > maxTotalContentChars) issues.push("total_content_too_long");

  // 장 간 중복 서사 검출: 20자 이상 동일 문장이 서로 다른 장에 다시 나오면 반려
  const sentenceOwner = new Map();
  let duplicateCount = 0;
  chapters.forEach((chapter, index) => {
    const sentences = clean(chapter?.content, 20000)
      .split(/(?<=[.!?다요])\s+|\n+/)
      .map((sentence) => sentence.trim())
      .filter((sentence) => sentence.length >= 20);
    for (const sentence of new Set(sentences)) {
      if (sentenceOwner.has(sentence) && sentenceOwner.get(sentence) !== index) duplicateCount += 1;
      else sentenceOwner.set(sentence, index);
    }
  });
  if (duplicateCount >= 3) issues.push(`duplicate_narrative:${duplicateCount}`);
  return issues;
}

function hasForbiddenResultTerms(value) {
  FORBIDDEN_RESULT_PATTERN.lastIndex = 0;
  return hasForbiddenResult(value);
}

// nakshatra-ai.js / master-love-codex.js 와 같은 구현. 한 요청 = 1 웨이브라 동시성은 4로 고정한다
// (Workers 동시 연결 6 + AI 라우트 레이트리밋 안전선).
async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = new Array(Math.min(Math.max(1, limit), items.length || 1)).fill(null).map(async () => {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  const settled = await Promise.allSettled(runners);
  const failed = settled.find(row => row.status === "rejected");
  if (failed) throw failed.reason;
  return results;
}

function resolveSectionTimeoutMs(env = {}) {
  // 🔴 clampSyncLlmTimeoutMs 는 0/음수/NaN 을 받으면 상한 85s 로 되돌아간다 — 하한 가드가 반드시 앞에 있어야 한다.
  const requested = Number(env.LIFE_BOOK_AI_TIMEOUT_MS) || SECTION_TIMEOUT_MS;
  return ggulNativeTimeoutMs(env.LIFE_BOOK_AI_TIMEOUT_MS, clampSyncLlmTimeoutMs(Math.min(SECTION_TIMEOUT_MS, Math.max(15000, requested))));
}

// 🔴 절대 throw 하지 않는다. 한 섹션의 실패가 같은 웨이브의 나머지를 죽이면 안 된다.
async function generateSectionOnce(env, section, prompt, options = {}) {
  const recoveryOptions = supportRecoveryGenerationOptions(options.supportRecovery);
  const startedAt = Date.now();
  const base = {
    id: section.id,
    kind: section.kind,
    ok: false,
    body: null,
    chars: 0,
    provider: "",
    model: "",
    promptChars: prompt.length,
    durationMs: 0,
    parsed: false,
    error: "",
  };
  try {
    const tokens = Math.max(section.maxOutputTokens, tokensRequiredForChars(section.targetChars));
    const ai = await callGeminiText(env, prompt, {
      systemPrompt: await appendExpertPersona(env, "yunLifeBook", (isLifeBookCounselPlan(section) ? lifeBookCounselSystemPrompt : buildSystemPrompt)(options.consultationType || "lifeBook"), { answerVoice: options.answerVoice ?? null }),
      responseMimeType: "application/json",
      responseSchema: jsonSchemaFromExample(buildSectionSchema(section, isLifeFortuneInput(options))),
      taskType: "fortune",
      temperature: options.temperature || 0.72,
      // 토큰 상한에서 잘린 뒤의 재시도는 예산을 두 배로 준다 — 같은 상한이면 같은 자리에서 또 잘린다.
      maxOutputTokens: options.truncatedRetry ? Math.max(tokens, Math.min(32768, tokens * 2)) : tokens,
      timeoutMs: resolveSectionTimeoutMs(env),
      // 폴백은 켜 둔다. 섹션 목표가 3,000자까지 내려오면 Workers AI 실측 정지점(≈1,700자)이
      // 이 문턱을 넘기므로, 단일 3만자 호출에서 무용지물이던 폴백이 여기서는 실제 안전망이 된다.
      // 분량은 목표일 뿐 — 하한의 30%만 넘으면 받는다(결제 뒤 전달 우선).
      fallbackMinChars: Math.round(section.minChars * 0.3),
      logContext: options.logContext,
      cache: options.cache,
      // Gemini 우선(2026-11-18): 섹션의 마지막 시도만 Gemini 실패 뒤 보조 모델로 내려간다. 지원 복구는 아래가 이긴다.
      ...(typeof options.finalProviderAttempt === "boolean" ? { finalProviderAttempt: options.finalProviderAttempt } : {}),
      ...recoveryOptions,
    });
    base.durationMs = Date.now() - startedAt;
    const provider = clean(ai?.provider || ai?.model || "gemini");
    const isMock = (/mock/i.test(provider) || ai?.isMock === true) && !isStagingLlmMockEnabled(env);
    const text = clean(ai?.text);
    base.provider = provider;
    base.model = clean(ai?.model);
    const truncated = ai?.truncated || /^(MAX_TOKENS|length)$/i.test(clean(ai?.finishReason));
    // 마지막 시도(L1)는 잘린 응답도 받아 완결 문장까지 살린다 — 결과가 안 나오는 것이 최악이다.
    const salvageTruncated = options.lastChance === true && ai?.ok && truncated && !isMock && Boolean(text);
    if (!salvageTruncated && (!ai?.ok || truncated || isMock || !text)) {
      if (!ai?.ok) base.failure = { code: /^[A-Z][A-Z0-9_]{0,79}$/.test(ai?.error || "") ? ai.error : "LLM_PROVIDER_UNAVAILABLE", ...safeGeminiFailure(ai) };
      // 잘린 응답은 문장 중간에서 살리지 않는다. 대신 표시해 두면 재시도가 두 배 예산을 받는다.
      base.error = isMock ? "MOCK_PROVIDER_BLOCKED" : ai?.ok && truncated ? "SECTION_TRUNCATED" : base.failure?.code || "SECTION_CONTENT_EMPTY";
      return base;
    }
    const parsed = salvageTruncated
      ? salvageLifeBookSectionJson(cleanForbiddenResult(text))
      : extractReportJson(cleanForbiddenResult(text)) || (options.lastChance === true ? salvageLifeBookSectionJson(cleanForbiddenResult(text)) : null);
    if (!parsed) {
      base.error = "SECTION_JSON_MISSING";
      return base;
    }
    base.parsed = true;
    const scrubbedBody = scrubSectionBody(normalizeSectionBody(section, parsed), options.birthInfo);
    const normalizedBody = isLifeBookCounselPlan(section) ? finishLifeBookCounselBody(section, scrubbedBody, options.counsel) : scrubbedBody;
    base.body = normalizedBody;
    base.chars = sectionBodyChars(section, normalizedBody);
    base.ok = section.kind === "frame" ? true : base.chars > 0;
    if (!base.ok) base.error = "SECTION_CONTENT_EMPTY";
    return base;
  } catch (error) {
    base.durationMs = Date.now() - startedAt;
    base.failure = { code: "LLM_PROVIDER_UNAVAILABLE", ...safeGeminiFailure(error) };
    base.error = base.failure.code;
    return base;
  }
}

function toStringList(value, maxItems = 12) {
  return Array.isArray(value)
    ? value.map((item) => clean(item, 1000)).filter(Boolean).slice(0, maxItems)
    : [];
}

function normalizeSectionBody(section, parsed) {
  if (section.kind === "frame") {
    const core = parsed.coreSummary && typeof parsed.coreSummary === "object" ? parsed.coreSummary : {};
    return {
      title: clean(parsed.title, 120) || section.title,
      subtitle: clean(parsed.subtitle, 300),
      coreSummary: {
        oneLine: clean(core.oneLine, 400),
        lifeTheme: clean(core.lifeTheme, 200),
        strongestElement: clean(core.strongestElement, 200),
        neededBalance: clean(core.neededBalance, 200),
      },
      finalMessage: clean(parsed.finalMessage, 2000),
      ...(isLifeBookCounselPlan(section) ? { actionPlan: Array.isArray(parsed.actionPlan) ? parsed.actionPlan.slice(0, 12) : [] } : {}),
    };
  }
  if (section.kind === "expert") {
    return {
      title: clean(parsed.title, 200) || section.title,
      content: clean(parsed.content, 20000),
      guidance: toStringList(parsed.guidance),
      evidenceRefs: normalizeEvidenceRefs(parsed.evidenceRefs, section.evidenceRefs, 2),
    };
  }
  return {
    chapterNumber: section.index + 1,
    title: clean(parsed.title, 200) || section.title,
    summary: clean(parsed.summary, 1200),
    content: clean(parsed.content, 20000),
    advice: toStringList(parsed.advice),
    evidenceRefs: normalizeEvidenceRefs(parsed.evidenceRefs, section.evidenceRefs, 3),
  };
}

function sectionBodyChars(section, body) {
  if (!body) return 0;
  if (section.kind === "frame") return clean(body.finalMessage, 2000).length;
  return countPaidReportBodyChars(clean(body.content, 20000));
}

// lastChance(조각의 마지막 시도): 반복·근거 표기·장 제목은 보지 않는다. 교정(repairLifeBookSectionResult) 뒤에도
// 남는 결손 — 빈 본문·금칙어·빈 필수 필드 — 만 막는다(L1 2026-11-20).
function lifeBookSectionValid(section, body, input, { lastChance = false } = {}) {
  if (!body) return false;
  // 프레임도 마무리 문장(또는 한 줄 요약)이 비면 다시 쓴다 — 빈 필수 필드로 전달하지 않는다(S16).
  if (section.kind === "frame") return Boolean(clean(body.finalMessage) || clean(body.coreSummary?.oneLine));
  const content = clean(body.content, 20000);
  if (!countPaidReportBodyChars(content) || hasForbiddenResultTerms(content)) return false;
  if (!lastChance && hasRepeatedReportPassage(content)) return false;
  const lifeFortune = isLifeFortuneInput(input);
  if (lifeFortune && !lastChance && !hasValidEvidenceRefs(body.evidenceRefs, section.kind === "chapter" ? 3 : 2)) return false;
  if (section.kind === "expert") return Boolean(clean(body.title)) && toStringList(body.guidance).length > 0;
  return Boolean(clean(body.summary)) && toStringList(body.advice).length >= (lifeFortune ? 3 : 1)
    && (!lifeFortune || lastChance || clean(body.title).includes(LIFE_FORTUNE_CHAPTER_TITLES[section.index]));
}

// ── L1(2026-11-20) 마지막 시도 결정적 교정. 사용자 원문: "인생의 책 챕터부터 시작해서 생성 조건과 실패 조건을 너무
// 어렵게 하지말고 정확한 분량이 아니더라도 전달이 잘되도록해줘 현재 사주 로직대로". 프롬프트·사주 계산은 그대로 두고,
// 마지막 시도에서만 빈 요약·조언·지침·프레임 필드와 금칙어 문장을 본문에서 고친다. 빈 본문은 고칠 수 없어 실패로 남는다(S16).
function splitLifeBookSentences(text) {
  return String(text || "").split(/(?<=[.!?。？！])\s+|\n+/u).map((row) => row.trim()).filter(Boolean);
}

function trimLifeBookToLastSentence(text) {
  const value = String(text || "").trim();
  const match = value.match(/^[\s\S]*[.!?。？！](?=\s|$)/u);
  return match && match[0].trim() ? match[0].trim() : value;
}

function dropForbiddenSentences(text) {
  const value = String(text || "");
  if (!value || !hasForbiddenResultTerms(value)) return value;
  return value.split("\n")
    .map((line) => hasForbiddenResultTerms(line)
      ? line.split(/(?<=[.!?。？！])\s+/u).filter((sentence) => !hasForbiddenResultTerms(sentence)).join(" ")
      : line)
    .join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// 조언·지침 대체: 본문의 '-'·'*'·'1.' 목록 항목(있으면 6개까지 모두), 모자라면 마지막 문단의 문장, 그래도 모자라면 본문 끝 문장부터.
function lifeBookFallbackList(content, count, existing = []) {
  const text = String(content || "");
  const strip = (value) => clean(String(value || "").replace(/\*\*/g, ""), 1000);
  const listed = text.split("\n").map((line) => line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.+)$/u)?.[1]).filter(Boolean).map(strip);
  const paragraphs = text.split(/\n\s*\n/).map((row) => row.trim()).filter(Boolean);
  const lastParagraph = splitLifeBookSentences(paragraphs[paragraphs.length - 1] || "").map(strip);
  const tail = splitLifeBookSentences(text).map(strip).reverse();
  const picked = [];
  // 본문에 목록이 있으면 (6개까지) 모두 쓴다. 모자라면 문장으로 채운다.
  for (const item of listed) if (picked.length < 6 && item && !existing.includes(item) && !picked.includes(item)) picked.push(item);
  for (const item of [...lastParagraph, ...tail]) {
    if (picked.length >= count) break;
    if (item && !existing.includes(item) && !picked.includes(item)) picked.push(item);
  }
  return picked;
}

// 프레임 대체 문장: 10장 요약, 없으면 1장 첫 문장.
function lifeBookFrameFallback(plan, sections) {
  const chapterRows = (index) => plan.filter((row) => row.kind === "chapter" && row.index === index).map((row) => sections[row.id]?.body).filter(Boolean);
  const lastSummary = chapterRows(9).map((body) => dropForbiddenSentences(clean(body.summary, 400))).find(Boolean);
  if (lastSummary) return lastSummary;
  const first = chapterRows(0).map((body) => splitLifeBookSentences(dropForbiddenSentences(clean(body.content, 20000)))[0]).find(Boolean);
  return clean(first, 400);
}

function repairLifeBookSectionResult(plan, sections, section, result, input) {
  if (!result || result.failure) return;
  try {
    const scrub = (value, max) => dropForbiddenSentences(clean(value, max));
    if (section.kind === "frame") {
      const body = result.body || {};
      const core = body.coreSummary && typeof body.coreSummary === "object" ? body.coreSummary : {};
      const fallback = lifeBookFrameFallback(plan, sections);
      const finalMessage = scrub(body.finalMessage, 2000) || fallback;
      result.body = {
        title: scrub(body.title, 120) || section.title,
        subtitle: scrub(body.subtitle, 300),
        coreSummary: {
          oneLine: scrub(core.oneLine, 400) || clean(fallback, 400),
          lifeTheme: scrub(core.lifeTheme, 200),
          strongestElement: scrub(core.strongestElement, 200),
          neededBalance: scrub(core.neededBalance, 200),
        },
        finalMessage,
        ...(Array.isArray(body.actionPlan) ? { actionPlan: body.actionPlan } : {}),
      };
      result.chars = sectionBodyChars(section, result.body);
      result.ok = Boolean(result.body.finalMessage || result.body.coreSummary.oneLine);
      return;
    }
    if (!result.body) return;
    const lifeFortune = isLifeFortuneInput(input);
    const body = { ...result.body, content: dropForbiddenSentences(clean(result.body.content, 20000)) };
    const canonical = LIFE_FORTUNE_CHAPTER_TITLES[section.index];
    body.title = scrub(body.title, 200) || section.title;
    if (section.kind === "chapter" && lifeFortune && canonical && !body.title.includes(canonical)) body.title = canonical;
    if (section.kind === "expert") {
      const guidance = toStringList(body.guidance).map((item) => scrub(item, 1000)).filter(Boolean);
      body.guidance = guidance.length ? guidance : lifeBookFallbackList(body.content, 1);
    } else {
      body.summary = scrub(body.summary, 1200) || clean(splitLifeBookSentences(body.content)[0], 1200);
      const advice = toStringList(body.advice).map((item) => scrub(item, 1000)).filter(Boolean);
      const need = lifeFortune ? 3 : 1;
      body.advice = advice.length >= need ? advice : [...advice, ...lifeBookFallbackList(body.content, need - advice.length, advice)];
    }
    result.body = body;
    result.chars = sectionBodyChars(section, body);
    result.ok = result.chars > 0;
  } catch {
    // 교정은 보조 단계다. 실패하면 원래 판정에 맡긴다.
  }
}

// 마지막 시도의 깨진·잘린 JSON 복구: 온전한 JSON → 잘린 JSON 의 완결 필드 → 끊긴 content 문자열(마지막 완결 문장까지)
// → JSON 이 아닌 산문은 그대로 본문 → 그래도 없으면 문자열 값들을 문단으로.
function salvageLifeBookSectionJson(text) {
  const raw = clean(text, LIFE_BOOK_RESULT_TEXT_MAX_CHARS);
  if (!raw) return null;
  const whole = extractReportJson(raw);
  if (whole) return whole;
  const salvaged = salvageTruncatedJsonObject(raw);
  const parsed = salvaged && typeof salvaged === "object" && !Array.isArray(salvaged) ? { ...salvaged } : {};
  if (!clean(parsed.content)) {
    const open = raw.match(/"content"\s*:\s*"((?:[^"\\]|\\.)*)/u);
    if (open) {
      const captured = open[1].replace(/\\$/, "");
      let content = "";
      try { content = JSON.parse(`"${captured}"`); } catch { content = captured.replace(/\\n/g, "\n").replace(/\\"/g, "\""); }
      content = trimLifeBookToLastSentence(content);
      if (content) parsed.content = content;
    } else if (!/^\s*(?:```|[{[])/.test(raw)) {
      parsed.content = raw;
    } else if (!Object.keys(parsed).length) {
      const narrative = clean(narrativeTextFromJson(raw), 20000);
      if (narrative) parsed.content = narrative;
    }
  }
  return Object.keys(parsed).length ? parsed : null;
}

// 분량만의 결손은 배달을 막지 않는다(2026-11-08). 비었거나 구조가 깨진 결과만 실패로 둔다.
function isLifeBookLengthOnlyIssue(issue) {
  return issue === "total_content_too_long" || /^(chapter|expert_reading)_\d+_content_too_short$/.test(issue);
}

// S16: 분량·반복·근거 표기·제목 표기는 전달을 막지 않는다(반복은 문장 정리, 근거는 섹션 기본값으로 채운다).
// 금칙어·지어낸 주장·빈 필수 필드·말투 이탈 같은 문제만 막는다.
function isLifeBookSoftIssue(issue) {
  const text = String(issue || "");
  return isLifeBookLengthOnlyIssue(text) || text === "total_content_too_short"
    || text.startsWith("duplicate_narrative") || /_evidence_refs_missing$/.test(text)
    || /_title_mismatch$/.test(text) || text === "life_fortune_title_missing";
}

// S16 완전성: 필수 장 10개·전문가 판독 4개 이상·프레임이 모두 있고 필수 필드가 비지 않아야 completed 로 전달한다.
// 분량은 보지 않는다.
function isLifeBookComplete(report) {
  if (!report || typeof report !== "object") return false;
  const chapters = Array.isArray(report.chapters) ? report.chapters : [];
  if (chapters.length !== 10) return false;
  for (let index = 0; index < 10; index += 1) {
    const chapter = chapters[index];
    if (!chapter || Number(chapter.chapterNumber || index + 1) !== index + 1) return false;
    if (!clean(chapter.title) || !clean(chapter.summary) || !countPaidReportBodyChars(clean(chapter.content, 20000))) return false;
    if (!toStringList(chapter.advice).length) return false;
  }
  const experts = Array.isArray(report.expertReadings) ? report.expertReadings : [];
  if (experts.length < 4) return false;
  for (const expert of experts) {
    if (!expert || !clean(expert.title) || !countPaidReportBodyChars(clean(expert.content, 20000)) || !toStringList(expert.guidance).length) return false;
  }
  if (!clean(report.finalMessage) && !clean(report.coreSummary?.oneLine)) return false;
  return !hasForbiddenResultTerms(reportForbiddenScanText(report));
}

// 책 단위 금칙어 판정 대상: 사용자 입력(profileSummary)을 뺀 생성 결과만.
function reportForbiddenScanText(report) {
  if (!report || typeof report !== "object") return "";
  const { profileSummary: _profileSummary, ...generated } = report;
  return JSON.stringify(generated);
}

/** 복구 크론 정체 설정자(settleStuckConsultation)가 delivery_pending 을 구제 전달하기 전에 완성 여부를 묻는다. */
export function isStuckDeliveryComplete(fresh) {
  return isLifeBookComplete(fresh?.llmMeta?.reportJson);
}

function lifeBookLengthBoostTarget(plan, sections, preserved = new Set()) {
  if (Object.values(sections).filter(row => row?.lengthBoost).length >= LIFE_BOOK_LENGTH_BOOST_MAX) return null;
  const candidates = plan
    .filter(section => Number(section.planVersion) >= 2 && section.kind !== "frame" && !preserved.has(section.id))
    .map(section => ({ section, row: sections[section.id] }))
    .filter(({ section, row }) => row?.ok && !row.needsRepair && !row.lengthBoost
      && Number(row.attempts || 0) < LIFE_BOOK_MAX_SECTION_ATTEMPTS && sectionBodyChars(section, row.body) < section.minChars
      // S16: 2번째 시도부터는 하한의 0.6배 이상이면 받아들이고 더 늘리지 않는다.
      && !(Number(row.attempts || 0) >= 2 && sectionBodyChars(section, row.body) >= section.minChars * LIFE_BOOK_RETRY_LENGTH_ACCEPT_RATIO))
    .map(({ section, row }) => ({ id: section.id, ratio: sectionBodyChars(section, row.body) / section.minChars }))
    .sort((a, b) => a.ratio - b.ratio);
  return candidates[0]?.id || null;
}

function lifeBookLengthOptions(plan, sections) {
  const ids = new Set(plan.filter(section => sections[section.id]?.ok).map(section => section.id));
  // V3: 두 반쪽이 다 ok 일 때만 조립된 장 id(chapter-N)도 길이 통과로 본다.
  for (const section of plan) {
    if (!section.chapterId || ids.has(section.chapterId)) continue;
    const halves = plan.filter(row => row.chapterId === section.chapterId);
    if (halves.every(row => sections[row.id]?.ok)) ids.add(section.chapterId);
  }
  return { acceptUsableDrafts: true, lengthAcceptedIds: ids };
}

// 장 조립. V1/V2는 장 섹션 하나가 장 하나, V3는 같은 chapterId 의 a·b 반쪽을 이어 붙여 장 하나로 만든다.
// 근거 경로는 저장된 예전 본문도 통과하도록 조립 때 다시 정규화한다.
function assembleChapterBodies(plan, sections) {
  const groups = [];
  const byKey = new Map();
  for (const section of plan) {
    if (section.kind !== "chapter") continue;
    const key = section.chapterId || section.id;
    if (!byKey.has(key)) {
      const group = { key, index: section.index, rows: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    byKey.get(key).rows.push(section);
  }
  return groups.map((group) => {
    const parts = group.rows
      .map((section) => ({ section, body: sections[section.id]?.body }))
      .filter((row) => row.body);
    if (!parts.length) return null;
    const head = parts[0];
    if (parts.length === 1) {
      return {
        ...head.body,
        evidenceRefs: normalizeEvidenceRefs(head.body.evidenceRefs, head.section.evidenceRefs, 3),
        chapterNumber: group.index + 1,
      };
    }
    let content = clean(head.body.content, 20000);
    for (const part of parts.slice(1)) {
      let next = clean(part.body.content, 20000);
      try {
        const deduped = dropRepeatedReportSentences(next, content);
        if (deduped) next = deduped;
      } catch {
        // 반쪽 사이 중복 제거는 보조 단계다.
      }
      if (next) content = content ? `${content}

${next}` : next;
    }
    const advice = [...new Set(parts.flatMap((part) => Array.isArray(part.body.advice) ? part.body.advice : []))].slice(0, 12);
    const refs = parts.flatMap((part) => Array.isArray(part.body.evidenceRefs) ? part.body.evidenceRefs : []);
    return {
      ...head.body,
      title: clean(head.body.title, 120) || clean(parts[1].body.title, 120) || head.section.title,
      summary: clean(head.body.summary, 600) || clean(parts[1].body.summary, 600),
      content,
      advice,
      evidenceRefs: normalizeEvidenceRefs(refs, head.section.evidenceRefs, 3),
      chapterNumber: group.index + 1,
    };
  }).filter(Boolean);
}

// 앞 섹션의 첫 문장만 모아 장 간 중복 서사(duplicate_narrative)를 억제한다.
function buildSectionDigest(plan, sections, currentId) {
  const parts = [];
  for (const section of plan) {
    if (section.id === currentId || section.kind === "frame") continue;
    const stored = sections[section.id];
    const content = clean(stored?.body?.content, 20000);
    if (!content) continue;
    const first = content.split(/(?<=[.!?다요])\s+|\n+/).map((s) => s.trim()).find((s) => s.length >= 20);
    if (first) parts.push(`- ${section.title}: ${first.slice(0, 160)}`);
  }
  return parts.join("\n");
}

function assembleReport(input, plan, sections) {
  const lifeFortune = isLifeFortuneInput(input);
  const birth = input.birthInfo || {};
  const frame = sections.frame?.body || null;
  const chapters = assembleChapterBodies(plan, sections);
  const expertReadings = plan
    .filter((section) => section.kind === "expert")
    .map((section) => sections[section.id]?.body
      ? { ...sections[section.id].body, evidenceRefs: normalizeEvidenceRefs(sections[section.id].body.evidenceRefs, section.evidenceRefs, 2) }
      : null)
    .filter(Boolean);
  if (plan.some((section) => section.planVersion >= 2)) dedupeReportBodies(plan, chapters, expertReadings);
  return {
    title: clean(frame?.title, 120) || (lifeFortune ? "인생 총운" : "인생의 책"),
    subtitle: clean(frame?.subtitle, 300) || (lifeFortune
      ? "타고난 명식과 시간의 흐름으로 읽는 삶의 큰 방향"
      : "타고난 사주와 시간의 흐름으로 읽는 삶의 장면"),
    profileSummary: {
      name: birth.name || "",
      birthDate: birth.birthDate || "",
      calendarType: birth.calendarType === "lunar" ? "음력" : "양력",
      birthTime: birth.birthTimeUnknown ? "모름" : birth.birthTime || "",
      gender: birth.gender || "",
    },
    coreSummary: frame?.coreSummary || { oneLine: "", lifeTheme: "", strongestElement: "", neededBalance: "" },
    chapters,
    expertReadings,
    finalMessage: clean(frame?.finalMessage, 2000),
    pdfSections: [],
    // 실천표는 4판에만 있다. 화면·PDF·보관함은 이 필드가 있을 때만 표를 그린다.
    ...(plan.some(isLifeBookCounselPlan) ? { actionPlan: lifeBookPracticeRows(frame, chapters) } : {}),
  };
}

// V2 조립: 앞 장·판독과 같은 문장을 뒤쪽에서 지운다. 실패하거나 섹션 하한 밑으로 줄면 원문을 그대로 둔다.
// 저장된 섹션 본문은 건드리지 않는다(장은 assembleReport 가 이미 복사본을 만들고, 판독은 여기서 복사한다).
function dedupeReportBodies(plan, chapters, expertReadings) {
  const minOf = (kind, index) => plan
    .filter((section) => section.kind === kind && section.index === index)
    .reduce((sum, section) => sum + Number(section.minChars || 0), 0);
  let prior = "";
  const visit = (body, kind, index) => {
    const original = typeof body?.content === "string" ? body.content : "";
    if (!original) return;
    if (prior) {
      try {
        const deduped = dropRepeatedReportSentences(original, prior);
        const minChars = minOf(kind, index);
        if (deduped && deduped !== original
          && (countPaidReportBodyChars(deduped) >= minChars || countPaidReportBodyChars(original) < minChars)) {
          body.content = deduped;
        }
      } catch {
        // 중복 제거는 보조 단계다. 실패해도 원문으로 전달한다.
      }
    }
    prior += `\n\n${body.content}`;
  };
  chapters.forEach((chapter) => visit(chapter, "chapter", Number(chapter.chapterNumber) - 1));
  expertReadings.forEach((reading, index) => {
    const copy = { ...reading };
    visit(copy, "expert", index);
    expertReadings[index] = copy;
  });
}

function reportTotalContentChars(report) {
  const chapters = Array.isArray(report?.chapters) ? report.chapters : [];
  const readings = Array.isArray(report?.expertReadings) ? report.expertReadings : [];
  return chapters.reduce((sum, chapter) => sum + countPaidReportBodyChars(clean(chapter?.content, 20000)), 0)
    + readings.reduce((sum, reading) => sum + countPaidReportBodyChars(clean(reading?.content, 12000)), 0);
}

// 품질 이슈를 책임 섹션에 되돌린다. 이슈 코드가 chapter_{n}_* / expert_reading_{n}_* 형태라 기계적으로 매핑된다.
// 🔴 전체 재생성 금지 — 결손이 있는 섹션만 다시 쓴다.
function mapIssuesToSections(issues = [], plan = [], sections = {}) {
  const targets = new Set();
  let trimOnly = false;
  for (const raw of issues) {
    const issue = String(raw || "");
    const chapterMatch = issue.match(/^chapter_(\d+)_/);
    if (chapterMatch) {
      // V3는 장 하나가 반쪽 둘이다. 통과 못 한 반쪽, 둘 다 통과면 더 짧은 반쪽을 다시 쓴다.
      const index = Number(chapterMatch[1]) - 1;
      const owners = plan.filter((section) => section.kind === "chapter" && section.index === index);
      if (owners.length > 1) {
        const pick = owners.find((section) => !sections[section.id]?.ok)
          || [...owners].sort((a, b) => Number(sections[a.id]?.chars || 0) - Number(sections[b.id]?.chars || 0))[0];
        targets.add(pick.id);
      } else {
        targets.add(owners[0]?.id || `chapter-${Number(chapterMatch[1])}`);
      }
      continue;
    }
    const expertMatch = issue.match(/^expert_reading_(\d+)_/);
    if (expertMatch) {
      targets.add(`expert-${Number(expertMatch[1])}`);
      continue;
    }
    if (issue.startsWith("duplicate_narrative")) {
      // 중복 문장의 뒤쪽 소유 섹션부터 다시 쓴다.
      const withContent = plan.filter((section) => section.kind === "chapter" && sections[section.id]?.body);
      const last = withContent[withContent.length - 1];
      if (last) targets.add(last.id);
      continue;
    }
    if (issue === "total_content_too_short") {
      // 가장 짧은 장부터 보강한다.
      const shortest = plan
        .filter((section) => section.kind === "chapter" && Number(sections[section.id]?.attempts || 0) < LIFE_BOOK_MAX_SECTION_ATTEMPTS)
        .map((section) => ({ id: section.id, chars: sections[section.id]?.chars || 0 }))
        .sort((a, b) => a.chars - b.chars)[0];
      if (shortest) targets.add(shortest.id);
      continue;
    }
    if (issue === "total_content_too_long") {
      // 추가 호출 없이 절단으로 해소한다.
      trimOnly = true;
      continue;
    }
    if (issue === "life_fortune_title_missing" || issue === "chapter_count_mismatch" || issue === "expert_reading_count_too_short") {
      if (issue === "life_fortune_title_missing") targets.add("frame");
      if (issue === "chapter_count_mismatch") for (const section of plan) {
        if (section.kind === "chapter" && !sections[section.id]?.body) targets.add(section.id);
      }
      continue;
    }
    if (issue === "forbidden_terms" || issue === "report_json_missing" || issue === "empty_result") {
      continue;
    }
  }
  return { targets: [...targets], trimOnly };
}

function extractTitle(content, fallbackName = "", consultationType = "lifeBook") {
  const report = extractReportJson(content);
  if (report?.title) return clean(report.title, 100);
  const lines = clean(content).split(/\n+/).map((line) => line.replace(/^[-*#\s]+/, "").trim()).filter(Boolean);
  const firstLine = lines[0] || "";
  const title = firstLine
    .replace(/^(인생의 책이 여는 첫 문장|첫 문장)\s*[:：]?\s*/, "")
    .replace(/^["“”'‘’]+|["“”'‘’]+$/g, "")
    .trim();
  if (consultationType === "lifeFortune") return clean(title || `${fallbackName || "당신"}의 인생 총운`, 100);
  return clean(title || `${fallbackName || "당신"}의 인생의 책`, 100);
}

function extractKeywords(content, topic) {
  const report = extractReportJson(content);
  if (Array.isArray(report?.chapters)) {
    const chapterWords = report.chapters.map((chapter) => clean(chapter?.title, 40)).filter(Boolean);
    const picked = [topic, ...chapterWords].filter(Boolean).slice(0, 3);
    while (picked.length < 3) picked.push(["자기 이해", "전환점", "오늘의 행동"][picked.length]);
    return Array.from(new Set(picked)).slice(0, 3);
  }
  const candidates = [
    topic,
    "전환점",
    "자기 이해",
    "관계",
    "재물",
    "기질",
    "오늘의 행동",
  ];
  const text = clean(content);
  const picked = candidates.filter((word) => word && text.includes(word)).slice(0, 3);
  while (picked.length < 3) picked.push(["자기 이해", "전환점", "오늘의 행동"][picked.length]);
  return Array.from(new Set(picked)).slice(0, 3);
}

async function callDeferredBillingRoute({ request, env, auth, path, body }) {
  const url = new URL(request.url);
  url.pathname = `/api/billing/coin-gate/deferred/${path}`;
  url.search = "";
  const headers = new Headers(request.headers);
  headers.set("Content-Type", "application/json");
  return handleBillingRoutes(new Request(url.toString(), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  }), env, { preverifiedAuth: auth });
}

// 🔴 과금 부작용(apply/cancel/refund)의 유일한 featureKey 원천. 중간에 다시 계산하면 레거시 세션에서 어긋난다.
function billingFeatureKeyOf(access = {}) {
  return clean(access.featureKey, 80) || FEATURE_KEY;
}

async function finalizeDeferredBillingUsage({ request, env, auth, access, idempotencyKey, sessionId, orderName = ORDER_NAME }) {
  if (access.accessSource !== "billing_gate_deferred") return true;
  const response = await callDeferredBillingRoute({
    request,
    env,
    auth,
    path: "apply",
    body: {
      featureKey: billingFeatureKeyOf(access),
      productId: SERVICE_KEY,
      serviceType: billingFeatureKeyOf(access),
      orderName,
      reason: orderName,
      requestId: idempotencyKey,
      idempotencyKey,
      executionId: access.executionId || access.paymentId || "",
      paymentId: access.paymentId || "",
      sessionId,
      resultId: sessionId,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.ok !== true) {
    throw Object.assign(new Error(MESSAGES.paymentVerifyFailed), { code: "DEFERRED_USAGE_APPLY_FAILED" });
  }
  return true;
}

async function cancelDeferredBillingUsage({ request, env, auth, access, idempotencyKey, sessionId, error, orderName = ORDER_NAME }) {
  if (access?.accessSource !== "billing_gate_deferred") return false;
  const response = await callDeferredBillingRoute({
    request,
    env,
    auth,
    path: "cancel",
    body: {
      featureKey: billingFeatureKeyOf(access),
      productId: SERVICE_KEY,
      serviceType: billingFeatureKeyOf(access),
      orderName,
      reason: orderName,
      requestId: idempotencyKey,
      idempotencyKey,
      executionId: access.executionId || access.paymentId || "",
      paymentId: access.paymentId || "",
      sessionId,
      code: clean(error?.code || "LLM_GENERATION_FAILED", 80),
      message: clean(error?.message || error, 500),
    },
  }).catch(() => null);
  const payload = await response?.json().catch(() => ({}));
  const canceled = response?.ok === true && payload?.ok === true;
  await LifeBookAiConsultation.updateOne({ id: sessionId, userId: clean(auth.userId), status: "generation_failed" },
    { $set: { "llmMeta.billingCleanupPending": !canceled } });
  return canceled;
}

async function restoreBillingGateAccessOnFailure({ userId, access, reason = MESSAGES.llmFailed, orderName = ORDER_NAME }) {
  if (access?.accessSource !== "billing_gate") return false;
  if (access.evidenceType === "coin" && access.evidenceId && access.amount > 0) {
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $inc: { points: access.amount } },
      { new: true, projection: { points: 1 } },
    ).lean();
    if (!updatedUser) return false;
    await PointHistory.create({
      userId,
      kind: "refund",
      delta: access.amount,
      balanceAfter: Number(updatedUser.points || 0),
      reason,
      featureKey: billingFeatureKeyOf(access),
      metadata: {
        source: "life-book-ai",
        orderName,
        refundedForServiceExecution: true,
        originalPointHistoryId: access.evidenceId,
        refundedAt: new Date(),
      },
    }).catch(() => {});
    await PointHistory.updateOne(
      { _id: access.evidenceId, userId },
      { $set: { "metadata.refundedForServiceExecution": true, "metadata.refundedAt": new Date() } },
    ).catch(() => {});
    return true;
  }

  if (access.evidenceType === "monthly_credit" && access.evidenceId && access.amount > 0) {
    const refundSourceId = `life-book-ai-restore:${access.evidenceId}`.slice(0, 180);
    const existing = await MonthlyCreditLedger.findOne({ userId, type: "MONTHLY_CREDIT_GRANT", sourceId: refundSourceId }).lean();
    if (existing) return true;
    // 원본 차감 원장의 sourceId 가 곧 purchaseId 다. 아래 pullRequestId 와 키 해제 표식 양쪽에 필요하다.
    const originalLedger = await MonthlyCreditLedger.findOne({ _id: access.evidenceId, userId }).select("sourceId").lean().catch(() => null);
    // 복원분은 신규 30일 lot으로 재적립. lotId=refundSourceId로 멱등.
    // 🔴 pullRequestId 는 선택 인자가 아니다 — 차감 때 recentConsumeRequestIds 에 들어간 purchaseId 를
    // 빼 주지 않으면 재구매가 applyLotDeduction 에서 ALREADY_PROCESSED 로 402 를 맞고,
    // E11000 이 안 나므로 키 해제 경로조차 돌지 않는다.
    const updatedUser = await restoreMonthlyCreditLot({
      userId,
      lotId: refundSourceId,
      amount: access.amount,
      pullRequestId: String(originalLedger?.sourceId || "").slice(0, 180),
    });
    if (!updatedUser) return false;
    const afterBalance = Math.max(0, Math.floor(Number(updatedUser?.profileSubscription?.membershipCreditBalance || 0)));
    await MonthlyCreditLedger.create({
      userId,
      type: "MONTHLY_CREDIT_GRANT",
      amount: access.amount,
      beforeBalance: Math.max(0, afterBalance - access.amount),
      afterBalance,
      reason,
      sourceId: refundSourceId,
      serviceKey: billingFeatureKeyOf(access),
      metadata: {
        source: "life-book-ai",
        orderName,
        refundedForServiceExecution: true,
        originalLedgerId: access.evidenceId,
        refundedAt: new Date(),
      },
    }).catch((error) => {
      if (error?.code !== 11000) throw error;
    });
    // "metadata.refundedForUnlockFailure" 는 키 해제 계약 표식이다 — billing.js 의
    // readIdempotentSpendResult 가 이 표식만 배제하고 releaseRefundedSpendSourceId 도 이것으로만
    // 환불 원장을 고른다. 없으면 재구매가 "이미 결제됨"으로 replay 돼 402 로 막힌다.
    await MonthlyCreditLedger.updateOne(
      { _id: access.evidenceId, userId },
      { $set: { "metadata.refundedForServiceExecution": true, "metadata.refundedForUnlockFailure": true, "metadata.refundedAt": new Date() } },
    ).catch(() => {});
    return true;
  }
  return false;
}

async function applyUsageOnce({ request, env, auth, userId, sessionId, access, idempotencyKey, pricing, orderName = ORDER_NAME }) {
  const existing = await LifeBookAiConsultation.findOne({ id: sessionId, userId: clean(userId) }).select("usageAppliedAt llmMeta.pricingSnapshot").lean();
  if (!existing || !idempotencyKey) throw resultStorageUnavailable(sessionId);
  if (nativeTossContext(request)) {
    const stored = await LifeBookAiConsultation.findOne({ id: sessionId, userId: clean(userId) }).lean();
    await nativeTossContext(request).assertStored(stored);
  }
  if (existing?.usageAppliedAt) return true;

  if (normalizeConsultAccessType(access.accessType) === "pass") {
    const user = await User.findById(userId).select("profileSubscription recentConsumeRequestIds").lean();
    const consumed = await consumePassForFeature({ user: user || {}, entitlement: resolveCanonicalEntitlement(user || {}),
      userId, featureKey: billingFeatureKeyOf(access), requestId: idempotencyKey, coinCost: pricing.coinPrice });
    if (!consumed.covered) throw Object.assign(new Error("이용권 사용 한도를 확인해 주세요."), {
      code: passDenialCode(consumed.reason) || "PAYMENT_REQUIRED",
    });
  }

  if (access.accessSource === "billing_gate_deferred") {
    await finalizeDeferredBillingUsage({ request, env, auth, access, idempotencyKey, sessionId, orderName });
  } else if (access.accessSource !== "billing_gate" && access.accessType === "subscription") {
    const error = new Error("A Payment Service access grant is required for monthly usage.");
    error.code = "PAYMENT_ACCESS_GRANT_REQUIRED";
    throw error;
  } else if (!auth.tossNative && access.accessType === "paid" && access.paymentId) {
    await Payment.updateOne(
      { userId, featureKey: billingFeatureKeyOf(access), merchantUid: access.paymentId },
      {
        $set: {
          status: "fulfilled",
          orderState: "UNLOCKED",
          reportId: sessionId,
          sessionId,
          "pricingSnapshot.sessionId": sessionId,
          "pricingSnapshot.usageAppliedAt": new Date().toISOString(),
        },
      },
    ).catch(() => {});
  }

  await LifeBookAiConsultation.updateOne(
    { id: sessionId, userId: clean(userId), usageAppliedAt: null },
    { $set: { usageAppliedAt: new Date() } },
  );
  return true;
}

function buildSectionProgress(doc) {
  const plan = Array.isArray(doc?.llmMeta?.plan) ? doc.llmMeta.plan : [];
  const sections = doc?.llmMeta?.sections && typeof doc.llmMeta.sections === "object" ? doc.llmMeta.sections : {};
  if (!plan.length) return null;
  return {
    completed: plan.filter((section) => sections[section.id]?.ok).length,
    total: plan.length,
  };
}

function publicSession(doc) {
  // S16: 완성 전(generating·partial·delivery_pending·실패)에는 본문을 내보내지 않는다 — 진행 표시와 재개 필드만.
  if (doc?.status !== "completed") {
    return {
      ...publicSessionFields(doc),
      title: "",
      keywords: [],
      reportJson: null,
      degraded: false,
      messages: [],
    };
  }
  return publicSessionFields(doc);
}

function publicSessionFields(doc) {
  return {
    ok: true,
    sessionId: clean(doc.id),
    consultationId: clean(doc.id),
    idempotencyKey: clean(doc.idempotencyKey),
    accessType: clean(doc.accessType),
    status: clean(doc.status),
    saved: doc.status === "completed",
    resumeSessionId: clean(doc.id),
    consultationType: clean(doc.llmMeta?.input?.consultationType || "lifeBook"),
    title: clean(doc.title || ""),
    topic: clean(doc.topic || ""),
    birthInfo: doc.birthInfo || null,
    keywords: Array.isArray(doc.keywords) ? doc.keywords : [],
    sajuResult: doc.sajuResult || null,
    reportJson: doc.llmMeta?.reportJson || null,
    featureKey: clean(doc.featureKey || FEATURE_KEY, 80),
    // 🔴 열화 전달을 클라가 알 수 있어야 한다 — 없으면 조용한 과금이 된다.
    degraded: doc.llmMeta?.degraded === true,
    progress: buildSectionProgress(doc),
    generationError: doc.generationError || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    messages: Array.isArray(doc.messages)
      ? doc.messages.map((message) => ({
        role: message.role,
        content: message.content,
        createdAt: message.createdAt,
      }))
      : [],
  };
}

async function handleEnsureAccess(request, env, route = "/api/life-book-ai/prepare") {
  logLifeBookAi("LLM Prepare Start", { route });
  const body = await readJson(request);
  const idempotencyKey = readIdempotencyKey(request, body);
  logLifeBookAi("LLM Payload Received", safeLogPayload({ route, requestId: idempotencyKey, body, env }));

  const normalized = normalizeConsultationInput(body);
  if (!normalized.ok) {
    logLifeBookAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "failed", env, error: normalized.message }), "warn");
    return invalidInput(normalized.message);
  }
  if (idempotencyKey.length < 12) return invalidInput(MESSAGES.invalidInput);
  logLifeBookAi("LLM Payload Validated", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", env }));

  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true, userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION });
  if (!auth) return loginRequired();
  if (!nativeTossContext(request)) await registerPreparedGgulDelivery(env, { service: 'life-book-ai', userId: auth.userId, featureKey: getConsultationFeatureKey(normalized.input), requestId: idempotencyKey, inputHash: normalized.inputHash, body });
  logLifeBookAction("entitlement_check", {
    route,
    requestId: idempotencyKey,
    userId: auth.userId,
    idempotencyKey,
    status: "checking",
  });

  logLifeBookAi("LLM Access Check Start", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", access: "checking", env }));
  const pricing = { ...getPricing(normalized.input), env };
  if (nativeTossContext(request)) {
    const access = await nativeTossContext(request).access(body, normalized, idempotencyKey);
    return access.ok ? json({ ok: true, accessType: 'paid' }) : json({ ok: false, reason: 'PAYMENT_REQUIRED',
      paymentPayload: buildBillingGatePayload(pricing, idempotencyKey, normalized.input, normalized.inputHash) }, { status: 402 });
  }
  if (isAdmin(auth)) {
    logLifeBookAction("entitlement_check", {
      route,
      requestId: idempotencyKey,
      userId: auth.userId,
      idempotencyKey,
      status: "granted",
      reason: "admin",
    });
    logLifeBookAi("LLM Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", access: "admin", env }));
    return json({
      ok: true,
      accessToken: await createAccessToken(env, {
        userId: auth.userId,
        featureKey: getConsultationFeatureKey(normalized.input),
        accessType: "admin",
        accessSource: "admin",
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

  const access = await resolveServerAccess({ auth, user, pricing, idempotencyKey, inputHash: normalized.inputHash, input: normalized.input });
  if (access.ok) {
    logLifeBookAction("entitlement_check", {
      route,
      requestId: idempotencyKey,
      userId: auth.userId,
      idempotencyKey,
      status: "granted",
      reason: access.accessType,
    });
    logLifeBookAi("LLM Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", access: access.accessType, env }));
    return json({
      ok: true,
      accessToken: await createAccessToken(env, {
        userId: auth.userId,
        featureKey: access.featureKey || getConsultationFeatureKey(normalized.input),
        accessType: access.accessType,
        accessSource: access.accessSource,
        idempotencyKey,
        inputHash: normalized.inputHash,
        paymentId: access.paymentId || "",
      }),
      accessType: access.accessType,
    });
  }
  if (access.reason === "INVALID_INPUT") return invalidInput(access.message, 409);

  logLifeBookAction("entitlement_check", {
    route,
    requestId: idempotencyKey,
    userId: auth.userId,
    idempotencyKey,
    status: "payment_required",
    reason: access.reason,
  });
  logLifeBookAi("Payment Required", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", access: "payment_required", env }));
  return json({
    ok: false,
    reason: "PAYMENT_REQUIRED",
    paymentPayload: buildBillingGatePayload(pricing, idempotencyKey, normalized.input, normalized.inputHash),
  }, { status: 402 });
}

async function resolveStartAccess({ request, env, auth, body, normalized, idempotencyKey }) {
  if (nativeTossContext(request)) return nativeTossContext(request).access(body, normalized, idempotencyKey);
  const token = clean(body?.accessToken || request.headers.get("x-life-book-ai-access-token"));
  if (token) {
    try {
      const acceptedFeatureKeys = getAcceptedFeatureKeys(normalized.input);
      const payload = await verifyAccessToken(env, token, acceptedFeatureKeys);
      if (clean(payload.userId) !== clean(auth.userId) || clean(payload.idempotencyKey) !== idempotencyKey || clean(payload.inputHash) !== normalized.inputHash) {
        return { ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput };
      }
      if (clean(payload.featureKey, 80) === LEGACY_LIFE_FORTUNE_FEATURE_KEY && isLifeFortuneInput(normalized.input)) {
        logLifeBookAi("Legacy SKU Token", { route: "/api/life-book-ai/generate", requestId: idempotencyKey, featureKey: clean(payload.featureKey, 80), marker: "legacy_sku_token" });
      }
      body = { ...body, paymentId: clean(payload.paymentId, 160) || body.paymentId };
    } catch (_) {
      return { ok: false, reason: "PAYMENT_VERIFY_FAILED" };
    }
  }

  const ids = [...new Set([idempotencyKey, ...collectBillingEvidenceIds(body)].filter(Boolean))];
  const featureKeys = getAcceptedFeatureKeys(normalized.input);
  const executionClauses = ids.flatMap(id => [
    { requestId: id }, { executionId: id }, { paymentId: id }, { orderId: id },
    ...(objectIdLike(id) ? [{ _id: id }] : []),
  ]);
  const revokedStatuses = ["cancelled", "canceled", "refunded", "CANCELLED", "REFUNDED"];
  const revoked = await Promise.all([
    PaidExecutionRecord.findOne({ userId: clean(auth.userId), featureId: { $in: featureKeys }, status: { $in: revokedStatuses }, $or: executionClauses }).lean(),
    Payment.findOne({ userId: auth.userId, status: { $in: revokedStatuses }, $or: paymentEvidenceClauses(ids) }).lean(),
    PointHistory.findOne({ userId: auth.userId, featureKey: { $in: featureKeys }, "metadata.refundedForServiceExecution": true, $or: pointHistoryEvidenceClauses(ids) }).lean(),
  ]);
  if (revoked.some(Boolean)) return { ok: false, reason: "PAYMENT_VERIFY_FAILED" };

  const billingGateAccess = await withMongoRetry(env, () => resolveBillingGateAccess({
    env,
    auth,
    body,
    idempotencyKey,
    inputHash: normalized.inputHash,
    consultationType: normalized.input.consultationType,
    acceptedFeatureKeys: getAcceptedFeatureKeys(normalized.input),
  }));
  if (billingGateAccess?.ok) return billingGateAccess;

  const user = await withMongoRetry(env, () => loadBillingUser(auth.userId));
  if (!user) return { ok: false, reason: "LOGIN_REQUIRED" };
  return resolveServerAccess({ auth, user, pricing: { ...getPricing(normalized.input), env },
    idempotencyKey, inputHash: normalized.inputHash, input: normalized.input, paymentId: clean(body.paymentId, 160) });
}

function buildLimitedSajuResult(error, birthInfo = {}) {
  return {
    yearPillar: "",
    monthPillar: "",
    dayPillar: "",
    hourPillar: "",
    dayMaster: "",
    fiveElements: null,
    tenGods: null,
    strength: "",
    usefulGod: "",
    unfavorableGod: "",
    majorLuck: null,
    yearlyLuck: null,
    calculationMeta: {
      available: false,
      birthTimeUnknown: Boolean(birthInfo.birthTimeUnknown),
      limitation: "입력값 기준으로 계산 가능한 범위에서만 상담합니다.",
      errorCode: clean(error?.code || "SAJU_CALCULATION_LIMITED", 80),
    },
  };
}

function hasRequiredLifeFortuneSaju(sajuResult, birthInfo = {}) {
  if (!sajuResult || sajuResult.calculationMeta?.available === false) return false;
  if (!sajuResult.yearPillar || !sajuResult.monthPillar || !sajuResult.dayPillar || !sajuResult.dayMaster) return false;
  if (!birthInfo.birthTimeUnknown && !sajuResult.hourPillar) return false;
  if (!sajuResult.pillarDetails?.year || !sajuResult.pillarDetails?.month || !sajuResult.pillarDetails?.day) return false;
  if (!sajuResult.fiveElements || !sajuResult.tenGods) return false;
  if (!sajuResult.tenGodsByPillar?.month || !sajuResult.seasonalBalance?.monthBranch) return false;
  if (!sajuResult.natalInteractions || !sajuResult.relationSummary || !sajuResult.fortuneFacts) return false;
  if (!Array.isArray(sajuResult.interpretationPlan) || sajuResult.interpretationPlan.length < 10) return false;
  if (sajuResult.majorLuck?.available !== true || !Array.isArray(sajuResult.majorLuck?.cycles) || !sajuResult.majorLuck.cycles.length) return false;
  if (!Array.isArray(sajuResult.yearlyLuck) || !sajuResult.yearlyLuck.length) return false;
  return true;
}

async function restoreAccessBeforeGenerationFailure({ request, env, auth, userId, access, idempotencyKey, sessionId, error, orderName, reason = MESSAGES.llmFailed }) {
  if (auth?.tossNative) return;
  // 본문을 못 받은 최종 실패다 — 증빙 claim 을 풀어 결제한 사용자가 새 시도로 다시 받게 한다.
  if (!auth?.tossNative) await releaseRequestBillingEvidence(env, { userId: clean(userId), requestId: idempotencyKey, evidenceIds: [clean(access?.claimEvidenceId, 160)] }).catch(() => null);
  const deferredCanceled = await cancelDeferredBillingUsage({
    request,
    env,
    auth,
    access,
    idempotencyKey,
    sessionId,
    error,
    orderName,
  });
  return deferredCanceled || await restoreBillingGateAccessOnFailure({ userId, access, reason, orderName }).catch(() => false);
}

// 웨이브 단일비행. 인메모리 startLocks 는 아이솔레이트 단위라 다중 아이솔레이트에서 무효 —
// 진짜 방어선은 이 DB 락이다(계층이 다르므로 중첩이 아니다).
// 획득 실패는 PROVIDER_DUPLICATE_BLOCKED 로 남긴다(기존 클라 처리·회귀 가드 핀 보존).
async function reserveProviderCallOnce({ env = {}, userId, sessionId, idempotencyKey, route, maxWaves = MAX_GENERATION_WAVES }) {
  const now = Date.now();
  const lockToken = randomToken(12);
  const staleBefore = new Date(now - ggulNativeLeaseMs(env, SECTION_LOCK_TTL_MS)).toISOString();
  const updated = await LifeBookAiConsultation.findOneAndUpdate(
    {
      id: sessionId,
      userId: clean(userId),
      idempotencyKey,
      status: { $in: ["generating", "partial"] },
      $and: [{ $or: [{ "llmMeta.waveCount": { $exists: false } }, { "llmMeta.waveCount": { $lt: maxWaves } }] }],
      $or: [
        { "llmMeta.lockedAt": { $exists: false } },
        { "llmMeta.lockedAt": null },
        { "llmMeta.lockedAt": { $lt: staleBefore } },
      ],
    },
    {
      $inc: { "llmMeta.providerCallCount": 1, "llmMeta.waveCount": 1 },
      $set: {
        status: "generating",
        "llmMeta.lockedAt": new Date(now).toISOString(),
        "llmMeta.lockToken": lockToken,
        "llmMeta.providerCallLastAt": new Date(now).toISOString(),
      },
    },
    { new: true },
  ).lean();

  if (!updated) {
    const existing = await LifeBookAiConsultation.findOne({ userId: clean(userId), idempotencyKey }).select("id status llmMeta").lean();
    logLifeBookAction("generate_blocked_duplicate", {
      route,
      requestId: idempotencyKey,
      userId,
      idempotencyKey,
      status: existing?.status || "unknown",
      providerCallCount: Number(existing?.llmMeta?.providerCallCount || 0),
      waveCount: Number(existing?.llmMeta?.waveCount || 0),
      duplicateBlocked: true,
      reason: "wave_lock_held",
    }, "warn");
    const error = new Error("Generation wave already in progress.");
    error.code = "PROVIDER_DUPLICATE_BLOCKED";
    throw error;
  }

  return { lockToken, doc: updated, waveCount: Number(updated.llmMeta?.waveCount || 1), providerCallCount: Number(updated.llmMeta?.providerCallCount || 1) };
}

async function releaseSectionLock(sessionId, lockToken) {
  return LifeBookAiConsultation.findOneAndUpdate(
    { id: sessionId, "llmMeta.lockToken": lockToken },
    { $set: { "llmMeta.lockedAt": null, "llmMeta.lockToken": "" } },
    { new: true },
  ).lean().catch(() => null);
}

// 2026-11-19 다시 시도 우선: 요청 중 종결 실패는 환불하지 않고 생성 + 7일 안에서 무료 다시 시도를 연다.
// Toss 네이티브·운영 구제(supportRecovery)·이연 차감 실패 건은 다시 시도 화면·근거가 없어 기존 즉시 환불을 유지한다.
function lifeBookRetryMeta(request, auth, doc, code) {
  if (auth?.tossNative || nativeTossContext(request) || doc?.accessSource === "toss" || doc?.llmMeta?.supportRecovery) return null;
  if (clean(code) === "DEFERRED_USAGE_APPLY_FAILED") return null;
  return retryableFailureMeta(doc || {}, Date.now(), clean(code || "LLM_GENERATION_FAILED", 40));
}

// 다시 시도 동안 붙잡아 둔 결제 증빙 claim 을 문서에 남긴다 — 환불 요청·기한 만료(복구 크론) 때 이 값으로 푼다.
function lifeBookHeldClaimFields(doc, access) {
  const prior = Array.isArray(doc?.llmMeta?.claimEvidenceIds) ? doc.llmMeta.claimEvidenceIds : [];
  const ids = [...new Set([...prior, access?.claimEvidenceId].map(id => clean(id, 160)).filter(Boolean))];
  return ids.length ? { "llmMeta.claimEvidenceIds": ids } : {};
}

// 응답용 다시 시도 상태. 최상위 retryable 은 클라이언트에서 "자동으로 계속 조회"라는 뜻이라 쓰지 않는다.
function lifeBookRetryPayload(doc) {
  const state = publicRetryState(doc, Date.now());
  return state ? { refunded: false, retry: { available: true, refundAt: state.refundAt, sessionId: String(doc.id || "") } } : {};
}

// L2: 품질·조립 결손으로 닫힐 때 다시 쓸 책임 장. 모든 장이 통과·시도 소진이면 리셋할 행이 없어 다시 시도가
// 생성 없이 같은 결손으로 또 실패했다. 결손을 장에 매핑하고, 못 찾으면 가장 짧은 장 하나를 다시 쓴다(전체 재생성 금지).
function lifeBookRepairTargets(issues, plan, sections) {
  const rows = Array.isArray(plan) ? plan : [];
  const reopened = Object.fromEntries(Object.entries(sections || {}).map(([id, row]) => [id, { ...row, attempts: 0 }]));
  const targets = mapIssuesToSections(issues, rows, reopened).targets.filter(id => sections?.[id]);
  if (targets.length) return targets;
  const shortest = rows.filter(section => section.kind === "chapter" && sections?.[section.id])
    .sort((a, b) => Number(sections[a.id].chars || 0) - Number(sections[b.id].chars || 0))[0];
  return shortest ? [shortest.id] : [];
}

// 다시 시도는 빠진 장만 다시 쓴다: 통과한 장은 그대로, 실패·보수 대기 장만 시도 수를 새로 연다. 웨이브 예산도 새로 연다.
// 다시 쓸 장이 하나도 없으면(예전 품질 실패 보류 건) 실패 사유의 결손 책임 장을 보수 대기로 연다.
export function lifeBookRetryReset(fresh) {
  const stored = fresh?.llmMeta?.sections && typeof fresh.llmMeta.sections === "object" ? fresh.llmMeta.sections : {};
  const sections = {};
  for (const [id, row] of Object.entries(stored)) {
    sections[id] = row && typeof row === "object" && (!row.ok || row.needsRepair) ? { ...row, attempts: 0, failure: null } : row;
  }
  const plan = Array.isArray(fresh?.llmMeta?.plan) ? fresh.llmMeta.plan : [];
  if (plan.length && plan.every(section => sections[section.id]?.ok && !sections[section.id].needsRepair)) {
    const issues = String(fresh?.generationError?.message || "").replace(/^.*quality check failed:\s*/, "").split(/,\s*/).filter(Boolean);
    for (const id of lifeBookRepairTargets(issues, plan, sections)) {
      sections[id] = { ...sections[id], attempts: 0, failure: null, needsRepair: true, repairKind: "quality" };
    }
  }
  return { "llmMeta.sections": sections, "llmMeta.waveCount": 0 };
}

async function settleLifeBookFailureRefund(env, id, userId) {
  try {
    const { settleFailedConsultationRefund } = await import('../lib/consultation-delivery-refund.js');
    return await settleFailedConsultationRefund(env, { service: 'life-book-ai', id, userId });
  } catch {
    console.warn('[life-book-ai] refund settlement pending');
    return { ok: false, refundStatus: 'pending', retryable: true };
  }
}

async function saveLifeBookState({ userId, id, lockToken, status = "generating", values }) {
  try {
    const saved = await LifeBookAiConsultation.findOneAndUpdate(
      { id, userId: clean(userId), status, "llmMeta.lockToken": lockToken },
      { $set: values }, { new: true },
    ).lean();
    const confirmed = saved && await LifeBookAiConsultation.findOne({ id, userId: clean(userId) }).lean();
    if (!confirmed || Object.entries(values).some(([key, value]) => {
      const stored = key.split(".").reduce((at, part) => at?.[part], confirmed);
      return JSON.stringify(stored) !== JSON.stringify(value);
    })) throw resultStorageUnavailable(id);
    return confirmed;
  } catch { throw resultStorageUnavailable(id); }
}

async function finishLifeBookDelivery({ request, env, auth, access, pending, pricing, orderName, settlement = null }) {
  // 늦은 이용권 차감이 한도·자격 사유로 거절돼도 만든 결과는 전달한다. 일시 장애는 delivery_pending 으로 재시도시킨다.
  // settlement 가 오면 전달 직전 재확인이 이미 한도 거절을 판정한 것이다 — 차감을 다시 시도하지 않는다.
  // S16: 완성되지 않은 본문(예전 저하 배달로 남은 delivery_pending 포함)은 차감·전달하지 않는다.
  // 다시 시도 우선(2026-11-19): 창 안이면 환불 대신 무료 다시 시도(빠진 장)를 열고, 토스·운영 구제·창 만료 건만 기존처럼 바로 환불한다.
  if (!isLifeBookComplete(pending.llmMeta?.reportJson)) {
    const at = new Date().toISOString();
    const retry = lifeBookRetryMeta(request, auth, pending, "LIFE_BOOK_RESULT_INCOMPLETE");
    const failed = await saveLifeBookState({ userId: auth.userId, id: pending.id, lockToken: pending.llmMeta?.lockToken || "", status: "delivery_pending", values: {
      status: "generation_failed", ...(retry ? { "llmMeta.retryable": retry, ...lifeBookHeldClaimFields(pending, access) } : { "llmMeta.refundEligibleAt": at }), "llmMeta.lockedAt": null, "llmMeta.lockToken": "",
      generationError: { code: "LIFE_BOOK_RESULT_INCOMPLETE", message: "Life book result is incomplete.", at },
      ...(pending.llmMeta?.supportRecovery ? { "llmMeta.supportRecovery.active": false, "llmMeta.supportRecovery.finishedAt": at } : {}),
    } });
    if (retry) return failed;
    return { ...failed, refundSettlement: await settleLifeBookFailureRefund(env, pending.id, auth.userId) };
  }
  let usageSettlement = settlement;
  if (!usageSettlement) try {
    await applyUsageOnce({ request, env, auth, userId: auth.userId, sessionId: pending.id, access, idempotencyKey: pending.idempotencyKey, pricing, orderName });
  } catch (cause) {
    usageSettlement = lateUsageSettlementFailure(cause, { service: "life-book-ai", sessionId: pending.id, accessType: access?.accessType });
    if (!usageSettlement) throw Object.assign(new Error("이용 처리 확인 중입니다. 같은 상담에서 다시 시도해 주세요."), { code: "RESULT_DELIVERY_PENDING", status: 503, resultId: pending.id, cause });
  }
  return saveLifeBookState({ userId: auth.userId, id: pending.id, lockToken: pending.llmMeta?.lockToken || "", status: "delivery_pending", values: {
    status: "completed", ...usageSettlementSetFields(usageSettlement), ...(pending.llmMeta?.supportRecovery ? { "llmMeta.supportRecovery.active": false, "llmMeta.supportRecovery.finishedAt": new Date().toISOString() } : {}),
  } });
}

// 전달 결과 응답: 완성만 200 본문, 미완성으로 실패 처리된 문서는 본문 없이 실패·환불 상태를 돌려준다.
function lifeBookDeliveryResponse(doc) {
  if (doc?.status === "completed") return json(publicSession(doc));
  return json({
    ...publicSession(doc || {}),
    ok: false,
    reason: "LLM_ERROR",
    message: MESSAGES.llmFailed,
    // 다시 시도 보류 건은 환불 상태 대신 다시 시도 안내를 싣는다.
    ...(publicRetryState(doc, Date.now()) ? lifeBookRetryPayload(doc) : { refundStatus: doc?.refundSettlement?.refundStatus || "pending" }),
  }, { status: 503 });
}

async function handleResult(request, env, pathId = "") {
  const url = new URL(request.url);
  const attemptId = clean(url.searchParams.get("attemptId") || url.searchParams.get("idempotencyKey"), 180);
  const sessionId = clean(pathId || url.searchParams.get("sessionId") || url.searchParams.get("consultationId"), 120);

  // 폴링은 이미 인가된 세션의 결과 조회다. 인증 판정에서 일시적 DB 장애가 나면 하드 503으로 끊지 말고
  // 재시도 가능하다는 신호를 실어 보내 클라가 폴링을 이어가게 한다(nakshatra/neo와 동일한 완충).
  let auth = null;
  try {
    // 결제 프로젝션을 함께 요청해, stale 승격 시 restoreAccessBeforeGenerationFailure 의 내부
    // coin-gate/deferred 위임이 users 를 다시 읽지 않게 한다(preverifiedAuth). 병합이라 기존
    // PAID_FEATURE_ACCESS_USER_PROJECTION 필드는 그대로 유지된다.
    auth = await getOptionalUserFromRequest(request, env, {
      surfaceDbInfraError: true,
      userProjection: { ...PAID_FEATURE_ACCESS_USER_PROJECTION, ...BILLING_SNAPSHOT_USER_PROJECTION },
    });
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
  const clauses = [];
  if (attemptId) clauses.push({ idempotencyKey: attemptId }, { id: attemptId });
  if (sessionId) clauses.push({ id: sessionId });

  const consultation = await LifeBookAiConsultation.findOne({
    userId: clean(auth.userId),
    ...(clauses.length ? { $or: clauses } : {}),
  }).sort({ createdAt: -1 }).lean();

  if (!consultation) {
    logLifeBookAction("status_check", {
      requestId: attemptId || sessionId,
      userId: auth.userId,
      idempotencyKey: attemptId,
      status: "not_found",
      cacheHit: false,
      reason: "RESULT_NOT_FOUND",
      route: "/api/life-book-ai/result",
    });
    return json({ ok: false, reason: "RESULT_NOT_FOUND", message: MESSAGES.resultNotFound }, { status: 404 });
  }
  if (nativeTossContext(request)) await nativeTossContext(request).assertStored(consultation);
  const refund = consultationRefundResponse(consultation);
  if (refund) return json(refund.body, { status: refund.status });
  if (["generating", "partial", "delivery_pending"].includes(consultation.status)) {
    if (consultation.llmMeta?.resumeBody) {
      const body = consultation.llmMeta.resumeBody;
      const normalized = normalizeConsultationInput(body);
      if (!normalized.ok) return invalidInput(MESSAGES.invalidInput, 409);
      const access = await resolveStartAccess({ request, env, auth, body, normalized, idempotencyKey: consultation.idempotencyKey });
      if (!access.ok) return paymentVerifyFailed();
    }
    const busy = consultation.status === "generating" && consultation.llmMeta?.lockedAt
      && Date.now() - new Date(consultation.llmMeta.lockedAt).getTime() < ggulNativeLeaseMs(env, SECTION_LOCK_TTL_MS);
    return json({ ...publicSession(consultation), status: busy ? "generating" : consultation.status === "delivery_pending" ? "delivery_pending" : "partial", retryable: true }, { status: 202 });
  }
  if (consultation.status === "generation_failed") {
    logLifeBookAction("result_fetch", {
      requestId: attemptId || sessionId,
      userId: auth.userId,
      idempotencyKey: consultation.idempotencyKey,
      status: "generation_failed",
      cacheHit: true,
      providerCallCount: Number(consultation.llmMeta?.providerCallCount || 0),
      reason: clean(consultation.generationError?.code || "LLM_ERROR", 80),
      route: "/api/life-book-ai/result",
    }, "warn");
    return json({
      ...publicSession(consultation),
      ok: false,
      reason: "LLM_ERROR",
      message: MESSAGES.llmFailed,
      ...lifeBookRetryPayload(consultation),
    }, { status: 503 });
  }

  if (!nativeTossContext(request) && await isStoredPaidResultRevoked(auth.userId, clean(consultation.featureKey, 80) || FEATURE_KEY, consultation)) {
    return json({ ok: false, reason: "PAYMENT_REVOKED", retryable: false }, { status: 403 });
  }

  const payload = publicSession(consultation);
  const assistantContent = payload.messages.find((message) => message.role === "assistant")?.content || "";
  if (!assistantContent.trim()) {
    logLifeBookAction("result_fetch", {
      requestId: attemptId || sessionId,
      userId: auth.userId,
      idempotencyKey: consultation.idempotencyKey,
      status: "empty",
      cacheHit: true,
      providerCallCount: Number(consultation.llmMeta?.providerCallCount || 0),
      reason: "RESULT_EMPTY",
      route: "/api/life-book-ai/result",
    }, "warn");
    return json({ ok: false, reason: "RESULT_EMPTY", message: MESSAGES.llmFailed }, { status: 409 });
  }
  logLifeBookAction("result_fetch", {
    requestId: attemptId || sessionId,
    userId: auth.userId,
    idempotencyKey: consultation.idempotencyKey,
    status: "completed",
    cacheHit: true,
    providerCallCount: Number(consultation.llmMeta?.providerCallCount || 0),
    route: "/api/life-book-ai/result",
  });
  return json(payload, { headers: { "Cache-Control": "private, max-age=300" } });
}

// 2026-11-21 사용자 요청: 결제한 책은 끝까지 생성된다. 클라는 책 1권을 /generate 웨이브 반복으로 완주하므로
// 이 경로는 이어짓기 일일 버킷(security WAVE_GENERATE_SERVICE_KEYS)에 센다 — /start 일일 60회에 묶이면
// 책 1권이 웨이브 수십 번을 써서 결제 뒤에도 429 로 끊긴다. 비용 상한은 책당 웨이브 상한과 결제 확인이 맡는다.
function handleGenerate(request, env) {
  return handleStart(request, env, "/api/life-book-ai/generate");
}

async function handleStart(request, env, route = "/api/life-book-ai/generate", recoveryAuth = null) {
  logLifeBookAi("LLM Generate Start", { route });
  let body = await readJson(request);
  if (body.resumeSessionId) {
    const resumeAuth = recoveryAuth || await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
    if (!resumeAuth) return loginRequired();
    await connectDb(env);
    const stored = await LifeBookAiConsultation.findOne({ id: clean(body.resumeSessionId), userId: clean(resumeAuth.userId) }).lean();
    if (!stored) return invalidInput(MESSAGES.resultNotFound, 404);
    if (nativeTossContext(request)) await nativeTossContext(request).assertStored(stored);
    const refund = consultationRefundResponse(stored);
    if (refund) return json(refund.body, { status: refund.status });
    if (stored.status === "completed") return json(publicSession(stored));
    if (!stored.llmMeta?.resumeBody) return invalidInput(MESSAGES.invalidInput, 409);
    body = { ...stored.llmMeta.resumeBody, idempotencyKey: stored.idempotencyKey, requestId: stored.idempotencyKey };
    delete body.accessToken;
    const headers = new Headers(request.headers);
    headers.delete("x-life-book-ai-access-token");
    const native = nativeTossContext(request);
    request = new Request(request.url, { method: "POST", headers, body: JSON.stringify(body) });
    if (native) bindNativeTossRequest(request, native);
  }
  const idempotencyKey = readIdempotencyKey(request, body);
  logLifeBookAi("LLM Payload Received", safeLogPayload({ route, requestId: idempotencyKey, body, env }));

  const normalized = normalizeConsultationInput(body);
  if (!normalized.ok) {
    logLifeBookAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "failed", env, error: normalized.message }), "warn");
    return invalidInput(normalized.message);
  }
  if (idempotencyKey.length < 12) return invalidInput(MESSAGES.invalidInput);
  logLifeBookAi("LLM Payload Validated", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", env }));

  // 결제 프로젝션을 함께 요청해, 아래 applyUsageOnce/restoreAccessBeforeGenerationFailure 의 내부
  // coin-gate/deferred 위임이 users 를 다시 읽지 않게 한다(preverifiedAuth).
  const auth = recoveryAuth || await getOptionalUserFromRequest(request, env, {
    surfaceDbInfraError: true,
    userProjection: { ...PAID_FEATURE_ACCESS_USER_PROJECTION, ...BILLING_SNAPSHOT_USER_PROJECTION },
  });
  if (!auth) return loginRequired();
  logLifeBookAction("generate_start", {
    route,
    requestId: idempotencyKey,
    userId: auth.userId,
    idempotencyKey,
    status: "received",
  });

  if (nativeTossContext(request)) {
    const access = await nativeTossContext(request).access(body, normalized, idempotencyKey);
    if (!access.ok) return paymentVerifyFailed();
  }
  const lockKey = `${clean(auth.userId)}:${idempotencyKey}`;
  if (!nativeTossContext(request)) await assertPreparedGgulInput(env, { service: 'life-book-ai', userId: auth.userId, featureKey: getConsultationFeatureKey(normalized.input), requestId: idempotencyKey, inputHash: normalized.inputHash });
  if (startLocks.has(lockKey)) {
    logLifeBookAction("generate_reused", {
      route,
      requestId: idempotencyKey,
      userId: auth.userId,
      idempotencyKey,
      status: "single_flight",
      cacheHit: true,
      duplicateBlocked: true,
      reason: "in_memory_lock",
    });
    const lockedResponse = await startLocks.get(lockKey);
    return lockedResponse.clone();
  }

  const pending = (async () => {
    await connectDb(env);
    const pricing = getPricing(normalized.input);
    const orderName = getConsultationOrderName(normalized.input);

    const existing = await LifeBookAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey }).lean();
    if (existing && nativeTossContext(request)) await nativeTossContext(request).assertStored(existing);
    const refund = consultationRefundResponse(existing);
    if (refund) return json(refund.body, { status: refund.status });
    if (existing && clean(existing.inputHash) !== normalized.inputHash) return invalidInput(MESSAGES.invalidInput, 409);
    if (existing?.status === "completed") {
      logLifeBookAction("generate_reused", {
        route,
        requestId: idempotencyKey,
        userId: auth.userId,
        idempotencyKey,
        status: "completed",
        cacheHit: true,
        providerCallCount: Number(existing.llmMeta?.providerCallCount || 0),
      });
      return json(publicSession(existing));
    }
    if (existing?.status === "generating" && existing.llmMeta?.lockedAt
      && Date.now() - new Date(existing.llmMeta.lockedAt).getTime() < ggulNativeLeaseMs(env, SECTION_LOCK_TTL_MS)) {
      return json({ ...publicSession(existing), status: "generating", retryable: true }, { status: 202 });
    }
    if (existing?.status === "generation_failed") {
      logLifeBookAction("generate_blocked_duplicate", {
        route,
        requestId: idempotencyKey,
        userId: auth.userId,
        idempotencyKey,
        status: "generation_failed",
        cacheHit: true,
        duplicateBlocked: true,
        providerCallCount: Number(existing.llmMeta?.providerCallCount || 0),
        reason: clean(existing.generationError?.code || "GENERATION_ALREADY_FAILED", 80),
      }, "warn");
      return json({
        ...publicSession(existing),
        ok: false,
        reason: "GENERATION_ALREADY_FAILED",
        message: MESSAGES.llmFailed,
        ...lifeBookRetryPayload(existing),
      }, { status: 409 });
    }

    logLifeBookAi("LLM Access Check Start", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", access: "checking", env }));
    const access = await resolveStartAccess({ request, env, auth, body, normalized, idempotencyKey });
    if (!access.ok) {
      if (access.reason === "LOGIN_REQUIRED") return loginRequired();
      if (access.reason === "INVALID_INPUT") return invalidInput(access.message, 409);
      // 이용권으로 시작해 본문까지 만든 상담은 그 뒤 한도 소진으로 재확인이 거절돼도 전달한다(환불·탈퇴·취소 증빙은 제외, fail-closed).
      const settlement = await lateAccessDenialSettlement({ fresh: access, doc: existing, userId: auth.userId, idempotencyKey, service: "life-book-ai", models: { User, Payment, PaidExecutionRecord, PointHistory, MonthlyCreditLedger } });
      if (settlement) return lifeBookDeliveryResponse(await finishLifeBookDelivery({ request, env, auth, access: { accessType: existing.accessType }, pending: existing, pricing, orderName, settlement }));
      return paymentVerifyFailed();
    }
    logLifeBookAi("LLM Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", access: access.accessType, env }));
    if (existing?.status === "delivery_pending") {
      const completed = await finishLifeBookDelivery({ request, env, auth, access, pending: existing, pricing, orderName });
      return lifeBookDeliveryResponse(completed);
    }
    // 결제 증빙 1건 = 상담 1건. 이용권은 정산 때 이번 키로 차감하므로 claim 할 ID 가 없다.
    if (!auth.tossNative) {
      const evidenceClaim = await claimRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds: [clean(access.claimEvidenceId, 160)], featureKey: clean(access.featureKey, 80) || getConsultationFeatureKey(normalized.input) });
      if (!evidenceClaim.ok) return json(evidenceClaimErrorBody(evidenceClaim), { status: evidenceClaim.status });
    }

    let sajuResult = null;
    try {
      sajuResult = existing?.llmMeta?.factSnapshot || calculateLifeBookAiSaju(normalized.input.birthInfo);
      sajuResult = connectLifeBookSajuAuthority(sajuResult, {
        enabled: env?.SAJU_GYEOKGUK_AUTHORITY_V2 === "true", hasExistingRecord: Boolean(existing),
      });
    } catch (error) {
      if (env?.SAJU_GYEOKGUK_AUTHORITY_V2 === 'true' || existing?.llmMeta?.factSnapshot?.sajuAuthority) throw error;
      if (isLifeFortuneInput(normalized.input)) {
        await restoreAccessBeforeGenerationFailure({
          request,
          env,
          auth,
          userId: auth.userId,
          access,
          idempotencyKey,
          sessionId: existing?.id || idempotencyKey,
          error,
          orderName,
          reason: MESSAGES.sajuCalculationFailed,
        });
        logLifeBookAi("LLM Error", safeLogPayload({
          route,
          requestId: idempotencyKey,
          body,
          normalized,
          validation: "saju_calculation_failed",
          access: access.accessType,
          env,
          error,
        }), "warn");
        return json({ ok: false, reason: "SAJU_CALCULATION_FAILED", message: MESSAGES.sajuCalculationFailed }, { status: 422 });
      }
      sajuResult = buildLimitedSajuResult(error, normalized.input.birthInfo);
      logLifeBookAi("LLM Error", safeLogPayload({
        route,
        requestId: idempotencyKey,
        body,
        normalized,
        validation: "saju_calculation_limited",
        access: access.accessType,
        env,
        error,
      }), "warn");
    }
    if (isLifeFortuneInput(normalized.input) && !hasRequiredLifeFortuneSaju(sajuResult, normalized.input.birthInfo)) {
      const error = Object.assign(new Error("life fortune saju result is incomplete"), { code: "SAJU_RESULT_INCOMPLETE" });
      await restoreAccessBeforeGenerationFailure({
        request,
        env,
        auth,
        userId: auth.userId,
        access,
        idempotencyKey,
        sessionId: existing?.id || idempotencyKey,
        error,
        orderName,
        reason: MESSAGES.sajuCalculationFailed,
      });
      logLifeBookAi("LLM Error", safeLogPayload({
        route,
        requestId: idempotencyKey,
        body,
        normalized,
        validation: "saju_result_incomplete",
        access: access.accessType,
        env,
        error,
      }), "warn");
      return json({ ok: false, reason: "SAJU_CALCULATION_FAILED", message: MESSAGES.sajuCalculationFailed }, { status: 422 });
    }

    const sessionId = existing?.id || `lbai_${clean(auth.userId).slice(-8)}_${Date.now().toString(36)}_${randomToken(8)}`;
    const now = new Date();
    // 4판은 승인 판정을 고정한 새 기록에만 준다. 계획 없이 시작된 기존 기록은 앞 판으로 끝난다.
    const counselPlan = !existing && Boolean(sajuResult?.sajuAuthority) && signatureCounselOn(env);
    const sectionPlan = buildSectionPlan(normalized.input, {
      version: counselPlan ? LIFE_BOOK_COUNSEL_PLAN_VERSION : isLifeFortuneInput(normalized.input) ? LIFE_FORTUNE_SECTION_PLAN_VERSION : LIFE_BOOK_SECTION_PLAN_VERSION,
    });
    // 저장된 판(재개 세션)이 있으면 그 길이로 웨이브 상한을 잡는다. V1/V2 는 32 그대로.
    let waveCap = generationWaveCap(Array.isArray(existing?.llmMeta?.plan) && existing.llmMeta.plan.length ? existing.llmMeta.plan : sectionPlan);
    const seed = {
      id: sessionId,
      userId: clean(auth.userId),
      // 🔴 실제로 돈이 움직인 SKU. 구 SKU 로 결제된 총운 세션은 이 값으로 계속 정산해야
      //    apply/cancel/refund 가 원 차감 레코드와 같은 키로 대사된다.
      featureKey: access.featureKey || getConsultationFeatureKey(normalized.input),
      birthInfo: normalized.input.birthInfo,
      sajuResult,
      topic: normalized.input.topic,
      accessType: access.accessType,
      accessSource: access.accessSource || "",
      paymentId: clean(access.paymentId, 160),
      messages: [],
      title: "",
      keywords: [],
      idempotencyKey,
      inputHash: normalized.inputHash,
      status: "generating",
      generationError: null,
      llmMeta: {
        factSnapshot: sajuResult,
        resumeBody: { ...body, paymentId: clean(access.paymentId, 160) || body.paymentId, accessToken: undefined },
        providerCallCount: 0,
        providerCallLastAt: null,
        waveCount: 0,
        lockedAt: null,
        lockToken: "",
        plan: sectionPlan,
        sections: {},
        // 장마다 문체가 섞이지 않게 생성 시작 시점 값을 고정한다(consultation-answer-contract.js).
        answerVoice: selectAnswerVoice(env),
        questionFitVersion: 'question-fit-v1',
        questionFitQuestion: clean(body.topic ?? body.consultationTopic, 120),
        // Trait-First: 새 세션만 생성 시작 때 고정. 키 없는 기존 세션은 끝까지 OFF.
        ...(selectTraitFirst(env) ? { traitFirst: selectTraitFirst(env) } : {}),
        // 신살 사실 블록: 새 세션만 생성 시작 때 고정. 키 없는 기존 세션은 플래그를 켜도 블록이 없다.
        ...(selectShinsalFacts(env, 'life-book') ? { shinsalFacts: selectShinsalFacts(env, 'life-book') } : {}),
        // 결제창이 사용자에게 보여준 금액. applyUsageOnce 가 현재가 대신 이 값을 쓰므로
        // SKU 가격이 바뀌어도 진행 중 세션이 안내와 다른 금액으로 차감되지 않는다.
        pricingSnapshot: {
          coinPrice: Number(pricing.coinPrice || 0),
          amountKRW: Number(pricing.amountKRW || 0),
          membershipCreditCost: Number(pricing.membershipCreditCost || 0),
        },
        input: {
          serviceType: normalized.input.serviceType,
          consultationType: normalized.input.consultationType,
          focusArea: normalized.input.focusArea,
          locale: normalized.input.locale,
        },
      },
    };

    if (!existing) {
      try {
        await LifeBookAiConsultation.create(seed);
      } catch (error) {
        if (error?.code === 11000) {
          const duplicate = await LifeBookAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey }).lean();
          if (duplicate && nativeTossContext(request)) await nativeTossContext(request).assertStored(duplicate);
          const refund = consultationRefundResponse(duplicate);
          if (refund) return json(refund.body, { status: refund.status });
          logLifeBookAction("generate_reused", {
            route,
            requestId: idempotencyKey,
            userId: auth.userId,
            idempotencyKey,
            status: duplicate?.status || "generating",
            cacheHit: true,
            duplicateBlocked: true,
            providerCallCount: Number(duplicate?.llmMeta?.providerCallCount || 0),
            reason: "unique_index_collision",
          });
          if (duplicate?.status === "completed") return json(publicSession(duplicate));
          if (duplicate?.status === "generation_failed") {
            return json({
              ...publicSession(duplicate),
              ok: false,
              reason: "GENERATION_ALREADY_FAILED",
              message: MESSAGES.llmFailed,
              ...lifeBookRetryPayload(duplicate),
            }, { status: 409 });
          }
          return json({ ok: true, sessionId: duplicate?.id || sessionId, status: "generating", message: `${orderName}을 완성하는 중입니다.` }, { status: 202 });
        }
        throw error;
      }
    }

    if (await deferStoredGgulDelivery(env, 'life-book-ai', auth.userId, sessionId, access.accessType)) return json({ ...publicSession(seed), status: 'generating', retryable: true }, { status: 202 });

    // 🔴 waitUntil 백그라운드 금지(요청 간 I/O 격리 + 예외 소실). 대신 한 요청 = 동시성 4 웨이브 하나만
    //    돌려 엣지 100초 안에서 끝내고, 남은 섹션이 있으면 202 + progress 를 돌려준다.
    //    클라(master-love-codex 의 runBatches 패턴)가 /generate 를 반복 호출해 진행을 이어받는다.
    try {
      const doc = await LifeBookAiConsultation.findOne({ id: sessionId, userId: clean(auth.userId) }).lean().catch(() => { throw resultStorageUnavailable(sessionId); });
      if (!doc) throw resultStorageUnavailable(sessionId);
      if (doc.llmMeta?.factSnapshot?.sajuAuthority) {
        readSajuAuthority(doc.llmMeta.factSnapshot.sajuAuthority, lifeBookPillars(doc.llmMeta.factSnapshot));
        sajuResult = doc.llmMeta.factSnapshot;
      }
      const plan = Array.isArray(doc?.llmMeta?.plan) && doc.llmMeta.plan.length ? doc.llmMeta.plan : sectionPlan;
      const storedSections = doc?.llmMeta?.sections && typeof doc.llmMeta.sections === "object" ? { ...doc.llmMeta.sections } : {};
      waveCap = generationWaveCap(plan);
      const waveCount = Number(doc?.llmMeta?.waveCount || 0);
      if (waveCount >= waveCap) {
        const error = Object.assign(new Error("Generation wave budget exhausted."), { code: "GENERATION_STALLED" });
        throw error;
      }

      const lock = await reserveProviderCallOnce({ env, userId: auth.userId, sessionId, idempotencyKey, route, maxWaves: waveCap }).catch(error => {
        if (error?.code === "PROVIDER_DUPLICATE_BLOCKED") throw error;
        throw resultStorageUnavailable(sessionId);
      });
      const sections = lock.doc?.llmMeta?.sections || storedSections;
      const recovery = lock.doc?.llmMeta?.supportRecovery;
      const preserved = new Set(Object.keys(recovery?.preserved || {}));
      let finished = false;
      let responsePayload = null;
      let terminalFailure = null;

      try {
        supportRecoveryGenerationOptions(recovery);
        assertSupportRecoveryPreserved(recovery, Object.entries(sections).map(([key, row]) => ({ key, body: row.body })));
        // S16: 시도를 다 쓴(또는 재시도 불가) 조각이 하나라도 있으면 줄여 전달하지 않고 전체 실패 + 환불로 끝낸다.
        const blockedRows = plan.filter(section => !preserved.has(section.id) && sections[section.id] && !sections[section.id].ok
          && (sections[section.id].failure?.retryable === false || Number(sections[section.id].attempts || 0) >= LIFE_BOOK_MAX_SECTION_ATTEMPTS));
        if (blockedRows.length) {
          const blocked = sections[blockedRows[0].id];
          if (blocked.failure) throw Object.assign(new Error(blocked.failure.message), blocked.failure, { code: "LLM_PROVIDER_UNAVAILABLE", retryable: false });
          throw Object.assign(new Error(`Life book section attempts exhausted: ${blockedRows[0].id}`), { code: "LLM_QUALITY_CHECK_FAILED", retryable: false });
        }
        const pending = plan.filter((section) => {
          if (preserved.has(section.id)) return false;
          const stored = sections[section.id];
          if (!stored) return true;
          if (stored.repairKind === "length" && stored.ok) {
            stored.needsRepair = false;
            return false;
          }
          if (stored.needsRepair) return Number(stored.attempts || 0) < LIFE_BOOK_MAX_SECTION_ATTEMPTS;
          if (!stored.ok) return Number(stored.attempts || 0) < LIFE_BOOK_MAX_SECTION_ATTEMPTS;
          return false;
        }).slice(0, SECTION_BATCH_SIZE);

        const baseLogContext = {
          ...safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", access: access.accessType, env }),
          ...buildProviderLogContext({
            requestId: idempotencyKey,
            userId: auth.userId,
            idempotencyKey,
            providerCallCount: lock.providerCallCount,
          }),
          featureKey: seed.featureKey,
          waveIndex: lock.waveCount,
        };

        if (pending.length) {
          const consultationType = isLifeFortuneInput(normalized.input) ? "lifeFortune" : "lifeBook";
          const results = await runWithConcurrency(pending, SECTION_CONCURRENCY, async (section) => {
            const stored = sections[section.id];
            const attempt = Number(stored?.attempts || 0) + 1;
            // L1: 조각의 마지막 시도는 분량 상향 없이, 형식 결손을 거부 대신 결정적으로 교정한다.
            const lastChance = attempt >= LIFE_BOOK_MAX_SECTION_ATTEMPTS;
            const lengthRepair = stored?.lengthRepair || (stored?.repairKind === "length" && stored?.ok);
            const reservedSection = { ...(stored || { id: section.id, kind: section.kind, ok: false }), attempts: attempt, lengthRepair };
            await reserveSupportRecoveryAttempt({ Model: LifeBookAiConsultation, id: sessionId, userId: auth.userId, lockToken: lock.lockToken });
            await saveLifeBookState({ userId: auth.userId, id: sessionId, lockToken: lock.lockToken, values: { [`llmMeta.sections.${section.id}`]: reservedSection } });
            // 재시도에서는 목표 분량을 올려 잡아 "또 짧게" 오는 것을 막는다.
            const boosted = stored?.needsRepair && !lastChance
              ? { ...section, targetChars: Math.round(section.targetChars * 1.25) }
              : section;
            const digest = buildSectionDigest(plan, sections, section.id);
            const traitFirst = pinTraitFirst(lock.doc?.llmMeta ?? {}, env), traitSeed = `${clean(auth.userId)}|life-book-ai`;
            const counselFacts = lifeBookCounselFacts(sajuResult, section);
            const prompt = buildSectionPrompt(normalized.input, pickSajuSlice(sajuResult, section.evidenceRefs), boosted, digest, {
              priorHalf: buildPriorHalfExcerpt(plan, sections, section), traitFirst, traitSeed,
              questionFit: lock.doc?.llmMeta?.questionFitVersion === 'question-fit-v1',
              questionFitQuestion: lock.doc?.llmMeta?.questionFitQuestion || '',
              shinsalFacts: shinsalFactsPinned(lock.doc?.llmMeta, env, 'life-book') ? lifeBookShinsalBlock(sajuResult, section) : "",
              facts: counselFacts,
            });
            const result = await runWithAiLocale(storedAiLocale(lock.doc), async () => generateSectionOnce(env, boosted, prompt, {
              consultationType,
              counsel: { helps: counselFacts?.helps || [], no: Math.max(0, plan.findIndex((row) => row.id === section.id)) },
              answerVoice: pinAnswerVoice(lock.doc?.llmMeta, env),
              birthInfo: normalized.input.birthInfo,
              supportRecovery: recovery,
              truncatedRetry: stored?.error === "SECTION_TRUNCATED",
              finalProviderAttempt: lastChance,
              lastChance,
              // 재시도는 캐시를 우회해야 같은 짧은 응답을 다시 받지 않는다.
              // 다시 시도로 다시 여는 장(저장 행이 이미 있음)도 첫 시도부터 캐시를 우회한다 — 같은 나쁜 응답을 재생하지 않게.
              cache: attempt > 1 || stored ? null : {
                store: createLlmCacheStore(env),
                deterministic: true,
                ttlSeconds: 30 * 24 * 60 * 60,
                keyExtra: `life-book-ai-v2-natal-v2-${consultationType}-${section.id}${isLifeBookCounselPlan(section) ? "-counsel-v4" : ""}`,
              },
              logContext: { ...baseLogContext, sectionId: section.id, attempt },
            }));
            dropPriorHalfRepeats(plan, sections, section, result);
            scrubLifeBookSectionResult(plan, sections, section, result, normalized.input);
            if (lastChance) repairLifeBookSectionResult(plan, sections, section, result, normalized.input);
            const valid = row => row?.ok && lifeBookSectionValid(section, row.body, normalized.input, { lastChance });
            const priorValid = stored?.ok && lifeBookSectionValid(section, stored.body, normalized.input);
            const keepPrior = priorValid && (!valid(result) || sectionBodyChars(section, stored.body) >= sectionBodyChars(section, result.body));
            result.ok = Boolean(valid(result));
            // Trait-First shadow 검증: 기록만 한다. ok·재시도·전달 판정에 쓰지 않는다(게이트 B 설계 제약 4).
            if (traitFirst && result.ok && isLifeBookTraitSection(normalized.input, section, pickSajuSlice(sajuResult, section.evidenceRefs))) {
              // 겹친 완곡만 한 겹으로 줄이는 결정적 교정. ok 판정 뒤라 길이·재시도·전달에 영향이 없고, 실패해도 원문 그대로 간다.
              try {
                const content = result.body?.content;
                const softened = softenTraitDoubleHedges(content);
                if (typeof content === "string" && softened !== content) {
                  result.body = { ...result.body, content: softened };
                  result.chars = sectionBodyChars(section, result.body);
                }
              } catch { /* 원문 유지 */ }
              const shadow = traitFirstShadowCheck(pickSajuSlice(sajuResult, section.evidenceRefs), clean(result.body?.content, 20000), { traitFirst, seed: traitSeed });
              if (shadow) logLifeBookAi("Trait First Shadow", { sessionId, ok: shadow.ok, issues: shadow.issues, headline: shadow.headline }, shadow.ok ? "info" : "warn");
            }
            // L1: 결정적 공급자 오류(400·401·403·404·한도 등)는 같은 공급자로 남은 시도를 쓰지 않고 곧장 마지막 시도
            // (보조 공급자 폴백 허용)로 넘긴다. 지원 복구는 폴백을 끄므로 건너뛰지 않는다. 마지막 시도도 실패하면 아래 throw.
            const fastForward = Boolean(result.failure && result.failure.retryable === false && !lastChance && !recovery && !keepPrior);
            const checkpoint = keepPrior
              ? { ...stored, attempts: attempt, lengthRepair, needsRepair: false }
              : fastForward
                ? { id: section.id, kind: section.kind, ok: false, body: null, chars: 0, attempts: Math.max(attempt, LIFE_BOOK_MAX_SECTION_ATTEMPTS - 1), lengthRepair, provider: result.provider, model: result.model, error: result.error, failure: null, skippedProviderFailure: clean(result.failure.code, 80), needsRepair: false, ...(stored?.lengthBoost ? { lengthBoost: true } : {}) }
              : { id: section.id, kind: section.kind, ok: result.ok, body: result.body, chars: result.chars, attempts: attempt, lengthRepair, provider: result.provider, model: result.model, error: result.error, failure: result.failure || null, needsRepair: false, ...(stored?.lengthBoost ? { lengthBoost: true } : {}) };
            assertSupportRecoveryPreserved(recovery, Object.entries({ ...sections, [section.id]: checkpoint }).map(([key, row]) => ({ key, body: row.body })));
            await saveLifeBookState({ userId: auth.userId, id: sessionId, lockToken: lock.lockToken, values: { [`llmMeta.sections.${section.id}`]: checkpoint } });
            sections[section.id] = checkpoint;
            if (result.failure && !keepPrior && !fastForward) {
              // S16: 조각 하나를 포기하고 줄여 전달하지 않는다. 남은 시도가 있으면 재시도, 소진되면 전체 실패 + 환불.
              throw Object.assign(new Error(result.failure.message), result.failure, {
                code: "LLM_PROVIDER_UNAVAILABLE", retryable: result.failure.retryable && attempt < LIFE_BOOK_MAX_SECTION_ATTEMPTS,
              });
            }
            logLifeBookAction(result.ok ? "section_generate" : "section_retry", {
              route,
              requestId: idempotencyKey,
              userId: auth.userId,
              idempotencyKey,
              featureKey: seed.featureKey,
              status: result.ok ? "ok" : "failed",
              sectionId: section.id,
              waveIndex: lock.waveCount,
              attempt,
              promptChars: result.promptChars,
              responseChars: result.chars,
              durationMs: result.durationMs,
              parsed: result.parsed,
              providerCallCount: lock.providerCallCount,
              reason: result.error || "",
            }, result.ok ? "info" : "warn");
            return checkpoint;
          });

          for (const checkpoint of results) if (checkpoint) sections[checkpoint.id] = checkpoint;
        }

        // ── 조립 + 품질 게이트(정본 재사용). 결손은 책임 섹션에만 매핑한다.
        const missing = plan.filter((section) => !preserved.has(section.id) && !sections[section.id]?.ok
          && Number(sections[section.id]?.attempts || 0) < LIFE_BOOK_MAX_SECTION_ATTEMPTS);
        let repairTargets = [];
        let assembled = null;
        let assembledText = "";
        let issues = [];

        if (!missing.length) {
          assembled = assembleReport(normalized.input, plan, sections);
          assembledText = JSON.stringify(assembled);
          issues = getLifeBookReportQualityIssues(assembledText, normalized.input, lifeBookLengthOptions(plan, sections));
          // S16: 분량·반복·근거 표기 같은 가벼운 결손은 재시도를 쓰지 않는다(전달 때도 막지 않는다).
          repairTargets = mapIssuesToSections(issues.filter(issue => !isLifeBookSoftIssue(issue)), plan, sections).targets
            .filter((id) => !preserved.has(id) && Number(sections[id]?.attempts || 0) < LIFE_BOOK_MAX_SECTION_ATTEMPTS);
          for (const id of repairTargets) {
            if (sections[id]) {
              const section = plan.find(row => row.id === id);
              const lengthOnly = !issues.includes("total_content_too_short") && lifeBookSectionValid(section, sections[id].body, normalized.input)
                && sectionBodyChars(section, sections[id].body) < section.minChars;
              sections[id] = { ...sections[id], needsRepair: true, repairKind: lengthOnly ? "length" : "quality" };
            }
          }
          logLifeBookAction("quality_gate", {
            route,
            requestId: idempotencyKey,
            userId: auth.userId,
            idempotencyKey,
            featureKey: seed.featureKey,
            status: issues.length ? "issues" : "passed",
            waveIndex: lock.waveCount,
            responseChars: reportTotalContentChars(assembled),
            reason: issues.slice(0, 8).join(","),
          }, issues.length ? "warn" : "info");
        }

        // V2 분량 보강: 다른 결손이 없을 때만, 게이트 하한보다 짧은 조각 하나를 다음 웨이브에서 다시 쓴다.
        if (assembled && !repairTargets.length) {
          const boost = lifeBookLengthBoostTarget(plan, sections, preserved);
          if (boost) sections[boost] = { ...sections[boost], needsRepair: true, repairKind: "lengthBoost", lengthBoost: true };
        }

        const stillPending = plan.filter((section) => {
          if (preserved.has(section.id)) return false;
          const stored = sections[section.id];
          if (!stored) return true;
          if (stored.needsRepair || !stored.ok) return Number(stored.attempts || 0) < LIFE_BOOK_MAX_SECTION_ATTEMPTS;
          return false;
        });
        const completedCount = plan.filter((section) => sections[section.id]?.ok).length;
        assertSupportRecoveryPreserved(recovery, Object.entries(sections).map(([key, row]) => ({ key, body: row.body })));

        if (stillPending.length && (lock.waveCount < waveCap)) {
          const partial = await saveLifeBookState({ userId: auth.userId, id: sessionId, lockToken: lock.lockToken,
              values: {
                status: "partial",
                "llmMeta.sections": sections,
                // S16: 부분 조립본은 올리지 않는다 — 본문은 전체 완성 뒤 한 번에 전달한다.
              },
          });
          logLifeBookAction("wave_complete", {
            route,
            requestId: idempotencyKey,
            userId: auth.userId,
            idempotencyKey,
            featureKey: seed.featureKey,
            status: "generating",
            waveIndex: lock.waveCount,
            persisted: true,
            reason: `pending:${stillPending.length}`,
          });
          responsePayload = json({
            ...publicSession(partial),
            ok: true,
            sessionId,
            status: "partial",
            progress: { completed: completedCount, total: plan.length },
            message: `${orderName}을 완성하는 중입니다.`,
          }, { status: 202, headers: { "Retry-After": "1" } });
        } else {
          finished = true;
        }

        if (finished) {
          const finalReport = assembled || assembleReport(normalized.input, plan, sections);
          const finalText = JSON.stringify(finalReport);
          const finalIssues = issues.length ? issues : getLifeBookReportQualityIssues(finalText, normalized.input, lifeBookLengthOptions(plan, sections));
          const totalChars = reportTotalContentChars(finalReport);

          // S16: 줄인 전달(저하 배달)은 없다. 필수 조각이 모두 차고 막는 결손이 없을 때만 전달하고, 아니면 실패 + 환불.
          const blockingIssues = finalIssues.filter(issue => !isLifeBookSoftIssue(issue));
          // V3 반쪽 하나가 시도를 다 쓰면 남은 반쪽만으로 장이 차 보인다. 계획의 모든 조각이 통과해야 한다.
          const unfinishedSections = plan.filter(section => !sections[section.id]?.ok
            && !(preserved.has(section.id) && sections[section.id]?.body));
          if (blockingIssues.length || unfinishedSections.length || !isLifeBookComplete(finalReport)) {
            const error = new Error(`Life book result quality check failed: ${blockingIssues.join(", ") || (unfinishedSections.length ? `unfinished_sections:${unfinishedSections.map(section => section.id).join(",")}` : "incomplete_report")}`);
            error.code = isLifeFortuneInput(normalized.input) ? "LIFE_FORTUNE_REPORT_INVALID" : "LLM_QUALITY_CHECK_FAILED";
            // L2: 모든 장이 통과한 채 책 단위 결손으로 닫히면 책임 장을 보수 대기로 남겨, 다시 시도가 실제로 다시 쓰게 한다.
            if (!unfinishedSections.length) error.lifeBookRepairRows = Object.fromEntries(lifeBookRepairTargets(blockingIssues, plan, sections)
              .map(id => [`llmMeta.sections.${id}`, { ...sections[id], needsRepair: true, repairKind: "quality" }]));
            throw error;
          }

          const title = extractTitle(finalText, normalized.input.birthInfo.name, normalized.input.consultationType);
          const keywords = extractKeywords(finalText, normalized.input.topic);
          const userMessage = normalized.input.consultationType === "lifeFortune"
            ? `상담 주제: ${normalized.input.topic}`
            : `리포트 강조 영역: ${normalized.input.topic}`;
          const usedProvider = clean(Object.values(sections).find((section) => section?.provider)?.provider || "gemini");
          const usedModel = clean(Object.values(sections).find((section) => section?.model)?.model);
          const delivery = await saveLifeBookState({ userId: auth.userId, id: sessionId, lockToken: lock.lockToken, values: {
                status: "delivery_pending",
                title,
                keywords,
                messages: [
                  { role: "user", content: userMessage, createdAt: now, idempotencyKey },
                  { role: "assistant", content: finalText, createdAt: new Date(), idempotencyKey },
                ],
                "llmMeta.provider": usedProvider,
                "llmMeta.model": usedModel,
                "llmMeta.reportJson": finalReport,
                "llmMeta.sections": sections,
                "llmMeta.qualityIssues": finalIssues.slice(0, 20),
                "llmMeta.providerCallLastAt": new Date().toISOString(),
                "llmMeta.completedAt": new Date().toISOString(),
                generationError: null,
          } });
          const freshAccess = await resolveStartAccess({ request, env, auth, body, normalized, idempotencyKey }).catch(() => { throw resultStorageUnavailable(sessionId); });
          const settlement = freshAccess.ok ? null : await lateAccessDenialSettlement({ fresh: freshAccess, doc: delivery, userId: auth.userId, idempotencyKey, service: "life-book-ai", models: { User, Payment, PaidExecutionRecord, PointHistory, MonthlyCreditLedger } });
          if (!freshAccess.ok && !settlement) return paymentVerifyFailed();
          const completed = await finishLifeBookDelivery({ request, env, auth, access: freshAccess.ok ? freshAccess : { accessType: delivery.accessType }, pending: delivery, pricing, orderName, settlement });
          logLifeBookAction("wave_complete", {
            route,
            requestId: idempotencyKey,
            userId: auth.userId,
            idempotencyKey,
            featureKey: seed.featureKey,
            status: "completed",
            waveIndex: lock.waveCount,
            responseChars: totalChars,
            persisted: Boolean(completed),
            parsed: true,
          });
          logLifeBookAi("LLM Generate Success", safeLogPayload({
            route,
            requestId: idempotencyKey,
            body,
            normalized,
            validation: "passed",
            access: access.accessType,
            payment: "usage_applied",
            env,
            providerReason: usedProvider || usedModel,
          }));
          responsePayload = lifeBookDeliveryResponse(completed);
        }
      } catch (error) {
        if (["RESULT_STORAGE_UNAVAILABLE", "RESULT_DELIVERY_PENDING"].includes(error?.code)) throw error;
        const failure = error?.code === "LLM_PROVIDER_UNAVAILABLE" ? safeGeminiFailure(error) : {};
        if (error?.code === "LLM_PROVIDER_UNAVAILABLE" && error.retryable) {
          await saveLifeBookState({ userId: auth.userId, id: sessionId, lockToken: lock.lockToken, values: {
            status: "partial", generationError: { code: error.code, ...failure, at: new Date().toISOString() },
          } });
          return json({ ok: false, reason: error.code, retryable: true, sessionId, message: MESSAGES.llmFailed }, { status: 503 });
        }
        const failedAt = new Date().toISOString();
        const retry = lifeBookRetryMeta(request, auth, lock.doc || doc, error?.code);
        await saveLifeBookState({ userId: auth.userId, id: sessionId, lockToken: lock.lockToken, values: {
          status: "generation_failed", ...(retry ? { "llmMeta.retryable": retry, ...lifeBookHeldClaimFields(lock.doc || doc, access) } : { "llmMeta.refundEligibleAt": failedAt }),
          ...(retry ? error?.lifeBookRepairRows || {} : {}),
          ...(recovery ? { "llmMeta.supportRecovery.active": false, "llmMeta.supportRecovery.finishedAt": failedAt } : {}), generationError: {
            code: clean(error?.code || "LLM_GENERATION_FAILED", 80),
            message: clean(error?.message || error, 500), at: new Date().toISOString(),
            ...failure,
          },
        } });
        error.lifeBookFailureClaimed = true;
        if (retry) error.lifeBookRetry = retry;
        terminalFailure = error;
        throw error;
      } finally {
        const released = await releaseSectionLock(sessionId, lock.lockToken);
        if (terminalFailure && !terminalFailure.lifeBookRetry && released?.status === "generation_failed") terminalFailure.refundSettlement = await settleLifeBookFailureRefund(env, sessionId, auth.userId);
      }
      return responsePayload;
    } catch (error) {
      if (["RESULT_STORAGE_UNAVAILABLE", "RESULT_DELIVERY_PENDING"].includes(error?.code)) return json({ ...resultStorageFailurePayload(error), reason: error.code, ...(error.code === "RESULT_DELIVERY_PENDING" ? { message: error.message } : {}) }, { status: 503 });
      if (clean(error?.code) === "PROVIDER_DUPLICATE_BLOCKED") {
        const duplicate = await LifeBookAiConsultation.findOne({ id: sessionId }).lean();
        if (duplicate && nativeTossContext(request)) await nativeTossContext(request).assertStored(duplicate);
          const refund = consultationRefundResponse(duplicate);
        if (refund) return json(refund.body, { status: refund.status });
        if (duplicate?.status === "completed") return json(publicSession(duplicate));
        if (duplicate?.status === "generation_failed") {
          return json({
            ...publicSession(duplicate),
            ok: false,
            reason: "GENERATION_ALREADY_FAILED",
            message: MESSAGES.llmFailed,
            ...lifeBookRetryPayload(duplicate),
          }, { status: 409 });
        }
        return json({
          ok: false,
          retryable: true,
          reason: "GENERATION_IN_PROGRESS",
          sessionId,
          status: "generating",
          message: `${orderName}을 완성하는 중입니다.`,
        }, { status: 409, headers: { "Retry-After": "4" } });
      }
      const failedAt = new Date().toISOString();
      const retry = error.lifeBookFailureClaimed ? error.lifeBookRetry || null : lifeBookRetryMeta(request, auth,
        await LifeBookAiConsultation.findOne({ id: sessionId, userId: clean(auth.userId) }).lean().catch(() => null) || existing, error?.code);
      const failedOwner = error.lifeBookFailureClaimed || await LifeBookAiConsultation.findOneAndUpdate(
        { id: sessionId, userId: clean(auth.userId), status: { $in: ["generating", "partial"] }, "llmMeta.lockedAt": null, "llmMeta.waveCount": { $gte: waveCap } },
        { $set: { status: "generation_failed", ...(retry ? { "llmMeta.retryable": retry, ...lifeBookHeldClaimFields(existing, access) } : { "llmMeta.refundEligibleAt": failedAt }),
          ...(existing?.llmMeta?.supportRecovery ? { "llmMeta.supportRecovery.active": false, "llmMeta.supportRecovery.finishedAt": failedAt } : {}), generationError: {
          code: clean(error?.code || "LLM_GENERATION_FAILED", 80),
          message: clean(error?.message || error, 500), at: new Date().toISOString(),
        } } }, { new: true },
      ).lean().catch(() => null);
      if (!failedOwner) return json(resultStorageFailurePayload(resultStorageUnavailable(sessionId)), { status: 503 });
      if (retry) {
        // 다시 시도 가능: 환불·증빙 해제·차감 취소를 하지 않는다(같은 결제 건으로 이어 쓴다). 결과는 숨긴 채 다시 시도 안내만.
        logLifeBookAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", access: access.accessType, env, error }), "error");
        return json({ ok: false, reason: "LLM_ERROR", message: MESSAGES.llmFailed, sessionId, refunded: false,
          retry: { available: true, refundAt: new Date(retry.refundAt).toISOString(), sessionId } }, { status: 503 });
      }
      if (!auth?.tossNative) await releaseRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds: [clean(access?.claimEvidenceId, 160)] }).catch(() => null);
      const settlement = error.refundSettlement || (!error.lifeBookFailureClaimed ? await settleLifeBookFailureRefund(env, sessionId, auth.userId) : null);
      const restored = settlement?.refundStatus === "refunded";
      logLifeBookAi("Refund Or Restore", safeLogPayload({
        route,
        requestId: idempotencyKey,
        body,
        normalized,
        validation: "passed",
        access: access.accessType,
        payment: restored ? "restored_or_canceled" : "no_deferred_usage_to_restore",
        env,
        error,
      }), restored ? "info" : "warn");
      logLifeBookAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "passed", access: access.accessType, env, error }), "error");
      if (clean(error?.code) === "DEFERRED_USAGE_APPLY_FAILED") return paymentVerifyFailed();
      return json({ ok: false, reason: "LLM_ERROR", message: MESSAGES.llmFailed, refunded: restored,
        ...(settlement?.refundStatus ? { refundStatus: settlement.refundStatus } : {}) }, { status: 503 });
    }
  })().catch(async (error) => {
    if (["RESULT_STORAGE_UNAVAILABLE", "RESULT_DELIVERY_PENDING"].includes(error?.code)) return json({ ...resultStorageFailurePayload(error), reason: error.code, ...(error.code === "RESULT_DELIVERY_PENDING" ? { message: error.message } : {}) }, { status: 503 });
    if (nativeTossContext(request) && error?.status) return json({ok:false,reason:error.code||"RESULT_NOT_AVAILABLE"},{status:error.status});
    logLifeBookAi("LLM Error", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "server_error", env, error }), "error");
    // L2: 다시 시도 보류 중인 책이면 막다른 500 대신 다시 시도 안내를 싣는다(환불·차감 없음).
    let held = null;
    try { held = await LifeBookAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey }).lean(); } catch { held = null; }
    if (publicRetryState(held, Date.now())) {
      return json({ ok: false, reason: "LLM_ERROR", message: MESSAGES.llmFailed, sessionId: String(held.id || ""), ...lifeBookRetryPayload(held) }, { status: 503 });
    }
    return serverError();
  }).finally(() => {
    startLocks.delete(lockKey);
  });
  startLocks.set(lockKey, pending);
  return pending;
}

// 🔴 ctx 를 받지 않는다 — waitUntil 백그라운드 생성은 이 레포에서 금지다(요청 간 I/O 격리로 결과 고착).
// 다시 시도(무료): 같은 소유자의 다시 시도 가능 실패만 빠진 장 이어쓰기로 되돌리고, 기존 재개(resumeSessionId)로 한 웨이브를 돈다.
// 새 결제·차감·증빙 청구를 하지 않는다 — 재개 경로가 같은 멱등 키로 기존 접근을 재확인하고, 차감은 전달 때 한 번뿐이다.
async function handleRetry(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  if (nativeTossContext(request)) return json({ ok: false, reason: "RETRY_NOT_AVAILABLE", message: MESSAGES.llmFailed }, { status: 409 });
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId || body?.resumeSessionId, 120);
  if (!sessionId) return invalidInput(MESSAGES.invalidInput);
  await connectDb(env);
  const reopened = await reopenRetryableConsultation(LifeBookAiConsultation, { id: sessionId, userId: clean(auth.userId) }, Date.now(), { reset: lifeBookRetryReset });
  if (!reopened.ok && reopened.reason !== "CONFLICT") {
    const stored = await LifeBookAiConsultation.findOne({ id: sessionId, userId: clean(auth.userId) }).lean().catch(() => null);
    const refund = consultationRefundResponse(stored);
    if (refund) return json(refund.body, { status: refund.status });
    if (stored?.status === "completed") return json(publicSession(stored));
    if (reopened.reason === "NOT_FOUND") return invalidInput(MESSAGES.resultNotFound, 404);
    return json({ ok: false, reason: reopened.reason, message: MESSAGES.llmFailed, ...lifeBookRetryPayload(stored) }, { status: 409 });
  }
  logLifeBookAction("retry_reopened", { route: "/api/life-book-ai/retry", requestId: sessionId, userId: auth.userId, status: reopened.ok ? "partial" : "conflict" });
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  return handleStart(new Request(request.url, { method: "POST", headers, body: JSON.stringify({ resumeSessionId: sessionId }) }), env, "/api/life-book-ai/retry");
}

// 고객 환불 요청: 다시 시도 가능 실패를 공용 환불로 넘기고 바로 정산을 시도한다(실패해도 복구 크론이 이어 정산).
async function handleRefundRequest(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  if (nativeTossContext(request)) return json({ ok: false, reason: "REFUND_REQUEST_NOT_AVAILABLE" }, { status: 409 });
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId, 120);
  if (!sessionId) return invalidInput(MESSAGES.invalidInput);
  await connectDb(env);
  const owner = { id: sessionId, userId: clean(auth.userId) };
  const marked = await markRetryableRefundDue(LifeBookAiConsultation, owner, Date.now(), "CUSTOMER_REQUEST");
  if (!marked.ok) {
    const stored = await LifeBookAiConsultation.findOne(owner).lean().catch(() => null);
    const refund = consultationRefundResponse(stored);
    if (refund) return json(refund.body, { status: refund.status });
    if (marked.reason === "NOT_FOUND") return invalidInput(MESSAGES.resultNotFound, 404);
    return json({ ok: false, reason: marked.reason || "NOT_RETRYABLE" }, { status: 409 });
  }
  // 다시 시도 동안 붙잡아 둔 claim 은 처음 환불 요청 때 한 번 푼다(멱등 재요청은 건너뜀). 토스 네이티브는 claim 을 쓰지 않는다.
  if (!marked.idempotent) {
    const held = await LifeBookAiConsultation.findOne(owner).lean().catch(() => null);
    const evidenceIds = (Array.isArray(held?.llmMeta?.claimEvidenceIds) ? held.llmMeta.claimEvidenceIds : []).map(id => clean(id, 160)).filter(Boolean);
    if (evidenceIds.length && held.accessSource !== "toss") await releaseRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: clean(held.idempotencyKey, 180), evidenceIds }).catch(() => null);
  }
  const settlement = await settleLifeBookFailureRefund(env, sessionId, auth.userId);
  const refundStatus = settlement?.refundStatus || "pending";
  return json({ ok: true, sessionId, refunded: refundStatus === "refunded", refundStatus });
}

export async function handleLifeBookAiRoutes(request, env = {}) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/life-book-ai");
  const route = `/api/life-book-ai${path}`;
  try {
    logLifeBookAi("Route Matched", { route, method });
    if (method === "GET" && path === "/result") return await handleResult(request, env);
    if (method === "GET" && path.startsWith("/result/")) return await handleResult(request, env, path.slice("/result/".length));
    if (method === "POST" && (path === "/prepare" || path === "/ensure-access")) {
      return await handleEnsureAccess(request, env, path === "/prepare" ? "/api/life-book-ai/prepare" : "/api/life-book-ai/ensure-access");
    }
    if (method === "POST" && path === "/generate") return await handleGenerate(request, env);
    if (method === "POST" && path === "/start") return await handleStart(request, env, "/api/life-book-ai/start");
    if (method === "POST" && path === "/retry") return await handleRetry(request, env);
    if (method === "POST" && path === "/refund-request") return await handleRefundRequest(request, env);
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    logLifeBookAi("LLM Error", {
      route,
      message: clean(error?.message || error, 500),
      ...(isDevelopmentEnv(env) ? { stack: clean(error?.stack, 2000) } : {}),
    }, "error");
    if (nativeTossContext(request) && error?.status) return json({ok:false,reason:error.code||"RESULT_NOT_AVAILABLE"},{status:error.status});
    // 풀 초기화 버스트/인증 조회 중 일시 DB 장애는 재시도 신호와 함께 503으로 — 하드 500 방지.
    // (surfaceDbInfraError로 재-throw된 인증 인프라 에러는 isAuthDbInfraError에만 걸리므로 함께 검사)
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

export const __lifeBookAiTestUtils = {
  lifeBookSectionValid,
  sectionBodyChars,
  lifeBookLengthOptions,
  isLifeBookLengthOnlyIssue,
  lifeBookLengthBoostTarget,
  normalizeConsultationInput,
  extractTitle,
  extractKeywords,
  cleanForbiddenResult,
  getLifeBookReportQualityIssues,
  buildSectionPlan,
  lifeBookCounselFacts,
  finishLifeBookCounselBody,
  buildSectionPrompt,
  lifeBookShinsalBlock,
  pickSajuSlice,
  assembleReport,
  mapIssuesToSections,
  reportTotalContentChars,
  scrubBirthValues,
  scrubSectionBody,
  generationWaveCap,
  buildPriorHalfExcerpt,
  normalizeEvidenceRefs,
  normalizeSectionBody,
  isLifeBookComplete,
  isLifeBookSoftIssue,
  publicSession,
  scrubLifeBookSectionResult,
  dropPriorHalfRepeats,
  repairLifeBookSectionResult,
  salvageLifeBookSectionJson,
  LIFE_FORTUNE_SECTION_PLAN_VERSION,
};

// Internal cron continuation: only a stored owner/id is accepted, never client input.
// The normal handler rereads that owner's record and rechecks existing payment proof.
export async function resumeConsultationOnServer(env, doc) {
  if (!doc?.userId || !doc.id) throw new Error("RECOVERY_doc.id_REQUIRED");
  const request = new Request("https://internal.invalid/api/life-book-ai/resume", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ resumeSessionId: String(doc.id) }) });
  const stored = await nativeLifeBookStoredState(env, String(doc.userId), String(doc.id), 'id');
  if (stored?.accessSource === 'toss') {
    const { bindNativeLifeBookRecovery } = await import('../toss/native-life-book.js');
    if (!await bindNativeLifeBookRecovery(request, env, stored)) throw new Error('TOSS_RECOVERY_INTENT_MISSING');
  }
  return handleStart(request, env, undefined, nativeTossContext(request)?.auth || { userId: String(doc.userId) });
}

// Native orders freeze the exact original normalization and registered pricing.
export function nativeLifeBookContract(body) {
  const normalized = normalizeConsultationInput(body || {});
  const requestId = clean(body?.idempotencyKey || body?.requestId, 180);
  if (!normalized.ok || requestId.length < 12) throw Object.assign(new Error('상담 입력을 다시 확인해 주세요.'), { status: 400 });
  return { requestId, resultId: requestId, featureKey: getConsultationFeatureKey(normalized.input), inputHash: normalized.inputHash, pricing: getPricing(normalized.input).pricing };
}
export async function nativeLifeBookStoredState(env, userId, resultId, lookup = 'either') {
  const owner = {userId:String(userId)};
  const filter = lookup === 'request' ? {...owner,idempotencyKey:resultId} : lookup === 'id' ? {...owner,id:resultId} : {...owner,$or:[{id:resultId},{idempotencyKey:resultId}]};
  return withMongoRetry(env, () => LifeBookAiConsultation.findOne(filter).lean());
}

export async function recoverUnstartedNativeConsultations(env, options) {
  const { bootstrapNativeLifeBookOrders } = await import('../toss/native-life-book.js');
  return bootstrapNativeLifeBookOrders(env, options);
}

// Trusted server entry: input and owner come from the immutable preparation, never queue claims.
export async function startPreparedConsultationOnServer(env, intent) {
  if (intent?.service !== 'life-book-ai' || !intent.userId) throw new Error('PREPARED_DELIVERY_OWNER_REQUIRED');
  const request = preparedGgulRequest(env, intent, '/api/life-book-ai/start');
  return handleStart(request, env, undefined, { userId: intent.userId, requireExisting: true });
}
