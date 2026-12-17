import {pinConsultationHistory, readConsultationHistory} from '../lib/consultation-life-history.js';
import {guardLifeHistoryContradiction} from '../../lib/life-calibration/personal-history-block.mjs';
import {analyzeQuestionIntent} from '../lib/question-intent.js';
import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { deferStoredGgulDelivery, ggulNativeBudgetMs } from '../lib/ggul-native-delivery.js';
import { appendAnswerVoice, pinAnswerVoice, selectAnswerVoice } from "../lib/consultation-answer-contract.js";
import { pinTraitFirst, sajuTraitFirstLines, selectTraitFirst, TRAIT_FIRST_META, TRAIT_FIRST_META_V2, traitFirstShadowCheck } from "../lib/trait-profile/index.js";
import { TRAIT_PACK_VOICE, buildTraitPack, missingTraitText, traitPackLines, traitPackOf, traitPackOn } from "../lib/consultation-trait-pack.js";
import { systemTraitProfile } from "../lib/consultation-trait-source.js";
import { selectShinsalFacts, shinsalFactsPinned } from "../lib/engine-rollout.js";
import { natalTraitLines, pinnedNatalTraitLines } from "../lib/natal-trait-evidence.js";
import { buildShinsalFactsBlock } from "../../lib/saju/shinsal-facts-block.mjs";
import { computeShinsal, SHINSAL_PROMPT_FOOTER, SHINSAL_PROMPT_HEADER, SHINSAL_TIME_UNKNOWN_LINE } from "../../lib/saju/natal-core/shinsal/index.mjs";
import { workersAiInputTokenUpperBound, WORKERS_AI_INPUT_TOKEN_HARD_LIMIT } from "../../lib/workers-ai-input-token-limit.mjs";
import { normalizeCodexConsultation, buildCodexConsultation, codexConsultationPrompt, buildCodexConsultationFixture, assertCodexConsultation } from "../lib/master-love-codex-consultation.js";
/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  마스터 인연의 서  (MASTER_LOVE_CODEX)  —  워커 라우트
 * ───────────────────────────────────────────────────────────────────────────
 *  회당 결제(per-use) LLM 20챕터·5만자 전자책 생성 엔드포인트.
 *   - GET  /api/master-love-codex/plan          챕터 목차/목표 분량(정적, 무인증)
 *   - POST /api/master-love-codex/ensure-access 이용권 선검사 → 커버 시 무료 통과 / 미커버 시 402
 *   - POST /api/master-love-codex/start         접근 검증 후 세션 생성(status: generating)
 *   - POST /api/master-love-codex/generate      4챕터씩 배치 생성 → 세션에 누적 저장
 *   - GET  /api/master-love-codex/session       저장된 세션 재열람(재결제 없음)
 *
 *  결제: featureKey `master-love-codex`(500코인=50,000원). 이용권은 family만 커버한다
 *        (PASS_LIMITS standard 30 / premium 50 / vvip 100 < 500).
 *  명식(사주)·명반(자미두수)은 로컬 결정론 계산, LLM은 해석 텍스트만 생성한다.
 *  챕터/프롬프트 정의: worker/lib/master-love-codex-prompt.mjs
 *
 *  ▶ 접근 키워드: `MASTER_LOVE_CODEX`, `master-love-codex`, `handleMasterLoveCodexRoutes`
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { countPaidReportBodyChars, dropRepeatedReportSentences, hasRepeatedReportPassage } from "../lib/paid-report-quality.js";
import { createHash } from "node:crypto";
import { getRoutePath, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { getAccessTokenSecret, getJwtAudience, getJwtIssuer, getOptionalUserFromRequest, isAuthDbInfraError } from "../lib/auth.js";
import { signJwt, verifyJwt } from "../lib/jwt.js";
import { connectDb, isTransientMongoError, mongoose, withMongoRetry } from "../lib/db.js";
import {EDGE_RESPONSE_DEADLINE_MS, PAID_LLM_PARTS_PER_REQUEST } from "../lib/sync-llm-timeout.js";
import { MasterLoveCodexSession, PaidExecutionRecord, Payment, PointHistory, User } from "../lib/models.js";
import { findMoonstoneSpendEvidence } from "../lib/moonstone-spend-proof.js";
import { recoverCodexSession, recoverCodexDeliverySession } from "../lib/master-love-codex-session-access.js";
import { retryRefundAt } from "../lib/paid-delivery-stuck.js";
import { assertCodexChapterQuality, codexChapterRepairFloor, codexDedupedChapterFloor, dedupeCodexBody, qualityCheckedCodexCache, generateCodexChapterResponse, buildCodexChapterMemory, buildCodexStagingChapter, parseChapterJson, detectCodexSoftIssues, codexSoftIssueHint, scrubCodexSoftIssues, scrubCodexCrossRepeats, validateCodexChapterOutline, isMasterLoveCodexComplete } from "../lib/master-love-codex-quality.js";
import { buildCodexEvidence, formatCodexEvidence, stripCodexEvidenceIds, CODEX_EVIDENCE_VERSION } from "../lib/master-love-codex-evidence.js";
import { isStagingLlmMockEnabled } from "../lib/staging-llm-mock.js";
import { getBillingFeaturePricing } from "../lib/billing-feature-registry.js";
import { calculateMembershipCreditCost } from "../lib/billing-policy.js";
import { canUseByPass, normalizeHoneyPassEntitlement, resolvePremiumQuota } from "../lib/profile-limits.js";
// 🔴 상담 포함횟수/월 누적 한도의 cycleKey 는 entitlement 의 expiresAt 에서 나온다. coin-gate(billing.js)가
// 쓰는 것과 같은 생산자를 써야 두 곳의 cycleKey 가 일치하고, 저장된 카운터를 실제로 읽을 수 있다
// (다른 생산자를 쓰면 storedKey 불일치로 used 가 항상 0 이 되어 검사가 조용히 무력해진다).
import { resolveCanonicalEntitlement } from "../lib/entitlement-policy.js";
// 🔴 이 라우트는 coin-gate 를 거치지 않는 자체 게이트라, 이용권 통과를 내주면서 누적 사용량을
// 아무도 차감하지 않았다(한도가 존재하지 않았다). 판정·소비 정본은 worker/payments/passes.js.
import { consumePassForFeature, hasConsumedPassFeature, refundPassCoverage, refundPassUseEvidence } from "../lib/pass-consumption.js";
// 🔴 코인·월정석·카드 환급은 결제 축의 정본 3종을 그대로 쓴다. 여기에 자체 환불기를 만들면
// 멱등 마커가 갈라져(metadata.refundedForServiceExecution 등) 이중 환불이 열린다.
import { runCoinRefund, runMonthlyCreditRefund, runPaymentCancel } from "../lib/service-execution-task.js";
import { callGeminiText } from "../lib/gemini.js";
import { callGeminiJsonWithRetry } from "../lib/structured-consultation.js";
import { createLlmCacheStore } from "../lib/llm-cache-store.js";
import { resolveAiLocaleFromRequest, runWithAiLocale } from "../lib/ai-locale-context.js";
import { calculateLifeBookAiSaju } from "../lib/life-book-ai-saju.js";
import { approvedSajuLabels, lifeBookPillars, overlayApprovedLifeBookChart, sajuAuthorityOn } from "../lib/saju-authority-consumer.js";
import { calculateZiweiConsumerChart } from "../lib/ziwei-consumer-chart.js";
import {
  LOVE_DNA_METRICS,
  MASTER_LOVE_CODEX_CHAPTERS,
  MASTER_LOVE_CODEX_CHAPTERS_V2,
  MASTER_LOVE_CODEX_META,
  buildMasterLoveCodexChapterPrompt,
  getMasterLoveCodexPlan,
} from "../lib/master-love-codex-prompt.mjs";
import {
  LOVE_DNA_COMPAT_METRICS,
  MASTER_LOVE_CODEX_COMPAT_CHAPTERS,
  MASTER_LOVE_CODEX_COMPAT_CHAPTERS_V2,
  MASTER_LOVE_CODEX_COMPAT_META,
  buildMasterLoveCodexCompatChapterPrompt,
  getMasterLoveCodexCompatPlan,
} from "../lib/master-love-codex-compat-prompt.mjs";
import { buildMasterLoveCodexCompatibility } from "../lib/master-love-codex-compat.js";

const SERVICE_KEY = "master-love-codex";
const FEATURE_KEY = MASTER_LOVE_CODEX_META.featureKey;
const COMPAT_FEATURE_KEY = MASTER_LOVE_CODEX_COMPAT_META.featureKey;
const ACCESS_TOKEN_TYPE = "master-love-codex-access";
const ACCESS_TOKEN_TTL = "45m";
const TITLE = MASTER_LOVE_CODEX_META.label;

/**
 * 모드 정본 테이블.
 *  - solo   : 본인 명식·명반만. featureKey `master-love-codex` (300코인=30,000원)
 *  - compat : 상대 명식·명반까지 4개 차트 + 궁합 판정. featureKey `master-love-codex-compat` (500코인=50,000원)
 * 상대 정보가 없으면 언제나 solo 로 떨어진다(가격이 낮은 쪽이 기본).
 */
const MODES = Object.freeze({
  solo: Object.freeze({
    mode: "solo",
    featureKey: FEATURE_KEY,
    title: MASTER_LOVE_CODEX_META.label,
    chapters: MASTER_LOVE_CODEX_CHAPTERS,
    dnaMetrics: LOVE_DNA_METRICS,
    cacheKeyExtra: "master-love-codex-v2-natal-v2", // 프롬프트 지시문 상향(v2) — 캐시 키는 프롬프트 전문도 해시한다
  }),
  compat: Object.freeze({
    mode: "compat",
    featureKey: COMPAT_FEATURE_KEY,
    title: MASTER_LOVE_CODEX_COMPAT_META.label,
    chapters: MASTER_LOVE_CODEX_COMPAT_CHAPTERS,
    dnaMetrics: LOVE_DNA_COMPAT_METRICS,
    cacheKeyExtra: "master-love-codex-compat-v1-natal-v2",
  }),
});

function resolveMode(value) {
  return clean(value) === "compat" ? MODES.compat : MODES.solo;
}

export function prepareCodexForToss(env,body){
  const normalized=normalizeInput(body);
  if(!normalized.ok)throw new Error("INVALID_CODEX_INPUT");
  const now=new Date(),charts=buildCharts(normalized,now,env);
  buildCodexConsultation(normalized.consultation,normalized.mode,charts,normalized.birthInfo,normalized.partnerInfo,now);
  const {mode,birthInfo,partnerInfo,consultation,prologueChoice,inputHash}=normalized;
  const input={birthInfo,partnerInfo,consultation,prologueChoice};
  return {input,mode,sourceHash:inputHash,inputHash:sha256(JSON.stringify(input)),featureKey:resolveMode(mode).featureKey};
}

export function codexSessionForToss(doc){
  return {...publicSession(doc),done:doc.status==="completed"};
}

/** 새 세션이 받는 장 구성 판. 세션에 `deliveryMeta.chapterPlanVersion` 으로 고정된다. */
export const CODEX_CHAPTER_PLAN_VERSION = 2;

/**
 * 판별 장 표. 판이 없거나 1이면 V1(옛 세션·옛 캐시가 바이트 그대로 재현된다).
 * V2 는 장 수·id·순서가 같고 관점·넉넉한 목표·1장 재범위만 더한다.
 */
export function codexChaptersForPlan(mode, version) {
  const modeDef = resolveMode(mode);
  if (Number(version) !== 2) return modeDef.chapters;
  return modeDef.mode === "compat" ? MASTER_LOVE_CODEX_COMPAT_CHAPTERS_V2 : MASTER_LOVE_CODEX_CHAPTERS_V2;
}
const KNOWN_FEATURE_KEYS = Object.freeze([FEATURE_KEY, COMPAT_FEATURE_KEY]);

const CHAPTER_CONCURRENCY = 4; // Gemini 병렬 상한(레이트리밋·subrequest 안전)
const CHAPTER_BATCH_SIZE = PAID_LLM_PARTS_PER_REQUEST; // 한 요청 = 1 동시성 웨이브 → 엣지 100초 컷 회피
const CHAPTER_TIMEOUT_MS = 45000;

/**
 * 장 하나에 허용하는 확정 시도 횟수. 넘긴 장은 더 이상 후보가 아니다(`blocked`).
 *
 * 🔴 **한 장이 여기에 걸려도 나머지 장의 생성은 계속된다.** 소진이 세션 전체를 닫던 구조가
 *    2026-09-19 "1장만 보이는" 장애의 원인 A 였다 — 2장 하나 때문에 나머지 19장이 영영
 *    시도되지 않았다. 세션을 닫는 것은 "미완 장 전부가 소진됐을 때"뿐이다.
 */
// S16 (2026-11-19): 2 → 4. 2번째 시도부터는 흠 있는 장도 정리(scrub·salvage)해 받아들이고(웨이브의 finalAttempt),
// Workers AI 폴백은 이 상한 시도에서만 켠다. 상한까지 못 쓴 장이 있으면 책은 최종 실패 + 자동 환불이다.
const CHAPTER_ATTEMPT_LIMIT = 4;

/** 서버가 내구 상태로 확인할 수 있는 처리 단계. 게이지 문구의 정본이다. */
const CODEX_STEPS = Object.freeze(["pending", "writing", "validating", "saving", "retrying", "finalizing", "failed", "complete"]);

/**
 * 🔴 배치 1회의 벽시계 상한. 이 예산이 없으면 요청이 엣지 컷(100초)에 잘려
 *    JSON 대신 게이트웨이 HTML 이 나가고, 클라이언트는 원인을 잃은 채 "생성 실패"만 본다.
 *
 * 왜 CHAPTER_TIMEOUT_MS 로는 부족한가 — 그 값은 `callGeminiText` 안에서 **Gemini fetch 하나만**
 * 묶는다. 그 뒤에 붙는 Workers AI 폴백 체인(lib/llm-client.ts `callCloudflareWorkersAI`)은
 * `env.AI.run` 에 signal 을 넘기지 않아 **아무 타임아웃도 없고**, 모델 2개를 순차로 시도한다.
 * 그래서 한 장의 실제 상한은 "60초"가 아니라 "60초 + 폴백 무제한"이다.
 *
 * 남는 22초는 인증·DB 왕복·프롬프트 구성·병합 저장 몫이다.
 */
export const BATCH_BUDGET_MS = EDGE_RESPONSE_DEADLINE_MS - 22_000;
/** 이보다 적게 남았으면 새 장을 시작하지 않는다 — 시작해도 예산 안에 못 끝낸다. */
const CHAPTER_MIN_BUDGET_MS = 12_000;
/**
 * 배치 락 TTL. 반드시 BATCH_BUDGET_MS 보다 크고 엣지 컷보다 크게 두되 과하게 길면 안 된다.
 * 🔴 예전 390초는 엣지 컷(100초)의 4배라, 엣지가 요청을 끊어 락 해제 코드가 돌지 못하면
 *    세션이 6분 반 동안 409(GENERATION_IN_PROGRESS)만 뱉어 재시도가 통째로 막혔다.
 *    이제 배치가 BATCH_BUDGET_MS 안에서 반드시 반환하므로 이 값을 그에 맞춰 좁힌다.
 */
const BATCH_LOCK_TTL_MS = 330_000;

const MESSAGES = {
  loginRequired: "마스터 인연의 서를 열려면 로그인이 필요합니다.",
  invalidInput: "생년월일과 태어난 시각(또는 '태어난 시각 모름')을 확인해 주세요.",
  paymentRequired: "마스터 인연의 서는 회당 결제가 필요합니다.",
  generationFailedRefunded: "이야기를 끝까지 완성하지 못해 결제를 자동으로 환불해 드립니다. 불편을 드려 죄송합니다.",
  retryAvailable: "이야기를 끝까지 완성하지 못했어요. 쓰인 장은 보관했고, 추가 결제·차감 없이 다시 시도할 수 있어요. 원하시면 다시 시도 대신 환불을 요청할 수 있어요.",
  retryNotAvailable: "이 인연의 서는 지금 다시 시도할 수 없어요. 보관함에서 상태를 확인해 주세요.",
  retryWindowExpired: "다시 시도 기간이 끝나 이 인연의 서는 종료됐어요. 결제는 자동으로 환불해 드려요.",
  refundRequested: "환불 요청을 접수했어요. 이번 결제를 돌려드려요.",
  refundNotAvailable: "이 인연의 서는 환불 요청 대상이 아니에요. 보관함에서 상태를 확인해 주세요.",
  paymentVerifyFailed: "결제 확인이 완료되지 않았습니다. 결제가 끝났다면 잠시 후 다시 시도해 주세요.",
  calculationFailed: "명식과 명반을 세우는 중 문제가 발생했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.",
  notFound: "요청하신 인연의 서를 찾을 수 없습니다.",
  serverError: "인연의 서를 준비하는 중 문제가 발생했습니다.",
  busy: "이미 다른 창에서 이어 쓰는 중입니다. 잠시 후 다시 시도해 주세요.",
};

// ─── 유틸 ────────────────────────────────────────────────────────────────────

function clean(value, maxLength = 0) {
  const text = String(value ?? "").trim();
  return maxLength > 0 ? text.slice(0, maxLength) : text;
}
function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function sha256(value) {
  return createHash("sha256").update(String(value ?? "")).digest("hex");
}
function uniq(values = []) {
  return Array.from(new Set(values.map((value) => clean(value)).filter(Boolean)));
}
function objectIdLike(value) {
  return mongoose.Types.ObjectId.isValid(String(value || ""));
}

function invalidInput(message = MESSAGES.invalidInput, status = 422) {
  return json({ ok: false, reason: "INVALID_INPUT", message }, { status });
}
function loginRequired() {
  return json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.loginRequired }, { status: 401 });
}
function serverError(message = MESSAGES.serverError, status = 500) {
  return json({ ok: false, reason: "SERVER_ERROR", message }, { status });
}
function paymentVerifyFailed() {
  return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED", message: MESSAGES.paymentVerifyFailed }, { status: 402 });
}
function isAdmin(auth = {}) {
  return clean(auth.role).toLowerCase() === "admin";
}

/** 출생 정보 한 사람분 정규화 (본인·상대 공용) */
function normalizePerson(src = {}) {
  const genderRaw = clean(src.gender).toLowerCase();
  const person = {
    birthPlace: src.birthPlace,
    name: clean(src.name, 40),
    gender: genderRaw === "male" || genderRaw === "female" ? genderRaw : "",
    birthDate: clean(src.birthDate, 10),
    birthTime: clean(src.birthTime, 5),
    birthTimeUnknown: src.birthTimeUnknown === true || src.birthTimeUnknown === "true",
    calendarType: clean(src.calendarType).toLowerCase() === "lunar" ? "lunar" : "solar",
    isLeapMonth: src.isLeapMonth === true || src.isLeapMonth === "true",
  };
  if (person.birthTimeUnknown) person.birthTime = "";
  return person;
}

function personHashParts(person) {
  return [
    person.birthDate, person.birthTime, person.birthTimeUnknown,
    person.calendarType, person.isLeapMonth, person.gender,
  ];
}

/** 상대 정보가 실제로 들어왔는지 — 생년월일이 유일한 판정 기준이다. */
function hasPartnerSignal(src) {
  return /^\d{4}-\d{2}-\d{2}$/.test(clean(asObject(src).birthDate, 10));
}

/**
 * 입력 정규화: 명식·명반 계산에 필요한 출생 정보만 받는다.
 * 상대(partnerInfo)가 함께 오면 궁합 모드로 전환된다 — 없으면 기존 솔로 경로 그대로다.
 */
function normalizeInput(body = {}) {
  const src = asObject(body.birthInfo || body);
  const validCalendarInput = person => (!clean(person.calendarType)
    || ["solar", "lunar"].includes(clean(person.calendarType).toLowerCase()))
    && /^\d{4}-\d{2}-\d{2}$/.test(clean(person.birthDate))
    && (!(person.isLeapMonth === true || person.isLeapMonth === "true")
      || clean(person.calendarType).toLowerCase() === "lunar");
  if (!validCalendarInput(src)) return { ok: false, message: MESSAGES.invalidInput };
  const birthInfo = normalizePerson(src);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthInfo.birthDate)) return { ok: false, message: MESSAGES.invalidInput };
  if (!birthInfo.gender) return { ok: false, message: "성별을 선택해 주세요." };
  if (!birthInfo.birthTime && !birthInfo.birthTimeUnknown) {
    return { ok: false, message: "태어난 시각을 입력하거나 '태어난 시각 모름'을 선택해 주세요." };
  }

  const partnerSrc = asObject(body.partnerInfo || body.partner || src.partnerInfo);
  if (clean(partnerSrc.birthDate) && !validCalendarInput(partnerSrc)) return { ok: false, message: MESSAGES.invalidInput };
  if (clean(partnerSrc.birthDate) && !hasPartnerSignal(partnerSrc)) {
    return { ok: false, message: "상대의 생년월일을 확인해 주세요." };
  }
  const wantsCompat = hasPartnerSignal(partnerSrc);
  let partnerInfo = null;
  if (wantsCompat) {
    partnerInfo = normalizePerson(partnerSrc);
    // 상대는 생년월일만 필수다. 시각을 안 적었으면 '모름'으로 받아 정오 기준으로 세운다.
    if (!partnerInfo.birthTime) partnerInfo.birthTimeUnknown = true;
  }

  let consultation;
  try { consultation = normalizeCodexConsultation(body.consultation); }
  catch { return { ok: false, message: "질문은 3개까지 각 500자, 상황은 1,500자 이내로 입력하고 날짜를 확인해 주세요." }; }
  const prologueChoiceRaw = clean(body.prologueChoice, 20).toLowerCase();
  const prologueChoice = ["yes", "unsure", "partner", "self"].includes(prologueChoiceRaw) ? prologueChoiceRaw : "";

  // 솔로 해시는 기존 문자열을 문자 단위로 보존한다 — 바꾸면 진행 중 세션의 토큰 검증이 깨진다.
  const selfHashSource = personHashParts(birthInfo).join("|");
  const inputHash = sha256(
    partnerInfo ? `${selfHashSource}|compat|${personHashParts(partnerInfo).join("|")}` : selfHashSource,
  );

  return { ok: true, mode: partnerInfo ? "compat" : "solo", birthInfo, partnerInfo, prologueChoice, inputHash, consultation };
}

/**
 * 명식·명반을 세운다. 궁합이면 상대 것까지 4개를 세우고 궁합 판정을 함께 만든다.
 * 실패 시 code=CALCULATION_FAILED
 */
function buildCharts(normalized, now = new Date(), env = {}) {
  const { birthInfo, partnerInfo } = asObject(normalized);
  try {
    const year = new Date(now.getTime() + 9 * 3600000).getUTCFullYear();
    const saju = calculateLifeBookAiSaju(birthInfo, { year });
    const ziweiChart = calculateZiweiConsumerChart({ birthInfo }, { env, year });
    const authority = sajuAuthorityOn(env);
    const selfLabels = authority ? approvedSajuLabels(lifeBookPillars(saju)) : null;
    if (!partnerInfo) return { saju: authority ? overlayApprovedLifeBookChart(saju, selfLabels) : saju, ziweiChart, partnerSaju: null, partnerZiweiChart: null, compatibility: null };

    const partnerSaju = calculateLifeBookAiSaju(partnerInfo, { year });
    const partnerZiweiChart = calculateZiweiConsumerChart({ birthInfo: partnerInfo }, { env, year });
    const compatibility = buildMasterLoveCodexCompatibility({
      selfSaju: saju, selfZiwei: ziweiChart, partnerSaju, partnerZiwei: partnerZiweiChart,
    });
    if (authority) {
      // 궁합 점수와 signature 는 raw 로 끝낸 값을 유지한다. 서명은 다시 계산하지 않고 보여 줄 강약 라벨만 바꾼다.
      const partnerLabels = approvedSajuLabels(lifeBookPillars(partnerSaju));
      return { saju: overlayApprovedLifeBookChart(saju, selfLabels), ziweiChart, partnerSaju: overlayApprovedLifeBookChart(partnerSaju, partnerLabels), partnerZiweiChart,
        compatibility: { ...compatibility, saju: { ...compatibility.saju, yongshinSupport: { ...compatibility.saju.yongshinSupport,
          selfStrength: selfLabels.strength, partnerStrength: partnerLabels.strength, approved: true } } } };
    }
    return { saju, ziweiChart, partnerSaju, partnerZiweiChart, compatibility };
  } catch (error) {
    const failure = new Error(clean(error?.message, 200) || "chart calculation failed");
    failure.code = "CALCULATION_FAILED";
    throw failure;
  }
}

// ─── 가격 / 결제 페이로드 ────────────────────────────────────────────────────

function getPricing(modeKey = "solo") {
  const modeDef = resolveMode(modeKey);
  const resolved = getBillingFeaturePricing({ featureKey: modeDef.featureKey, reason: modeDef.title });
  const pricing = resolved?.pricing || null;
  const coinPrice = Number(pricing?.coinPrice || pricing?.cost || 0);
  const amountKRW = Number(pricing?.amountKRW || pricing?.paymentAmount || 0);
  if (!resolved?.ok || !pricing || !Number.isInteger(coinPrice) || coinPrice <= 0 || !Number.isInteger(amountKRW) || amountKRW <= 0) {
    const error = new Error(`${modeDef.featureKey} price not found`);
    error.code = "PRICE_NOT_FOUND";
    throw error;
  }
  return {
    pricing, coinPrice, amountKRW,
    membershipCreditCost: calculateMembershipCreditCost(coinPrice),
    featureKey: modeDef.featureKey,
    title: modeDef.title,
  };
}

/**
 * 결제창 페이로드. paymentMode 를 하드코딩하지 않는다 —
 * 하드코딩하면 클라이언트 게이트가 이용권 선검사를 건너뛰고 월정석 옵션이 사라진다.
 */
function buildBillingGatePayload(pricing, idempotencyKey) {
  const featureKey = clean(pricing.featureKey) || FEATURE_KEY;
  const title = clean(pricing.title) || TITLE;
  const gate = {
    categoryKey: "premium-consultation",
    subFeatureKey: featureKey,
    featureKey,
    reason: title,
    productId: SERVICE_KEY,
    productType: SERVICE_KEY,
    serviceType: featureKey,
    cost: pricing.coinPrice,
    coinPrice: pricing.coinPrice,
    totalAmount: pricing.amountKRW,
    paymentAmount: pricing.amountKRW,
    amountKRW: pricing.amountKRW,
    amountKrw: pricing.amountKRW,
    membershipCreditCost: pricing.membershipCreditCost,
    requestId: idempotencyKey,
    idempotencyKey,
  };
  return {
    billingMode: "coin-gate",
    serviceKey: SERVICE_KEY,
    serviceId: SERVICE_KEY,
    contentId: FEATURE_KEY,
    contentType: SERVICE_KEY,
    title: TITLE,
    orderName: TITLE,
    currency: "KRW",
    checkoutEndpoint: "/api/billing/checkout",
    confirmEndpoint: "/api/billing/confirm",
    ...gate,
    runtimeGate: gate,
  };
}

function paymentRequired(pricing, idempotencyKey) {
  return json({
    ok: false,
    reason: "PAYMENT_REQUIRED",
    message: MESSAGES.paymentRequired,
    paymentPayload: buildBillingGatePayload(pricing, idempotencyKey),
  }, { status: 402 });
}

// ─── 결제 증거 확인 (requestId 바인딩) ───────────────────────────────────────
//
// 회당 결제이므로 "과거에 한 번 산 적이 있다"로 통과시키면 안 된다(무한 재생성).
// 이번 요청의 idempotencyKey/requestId 로 방금 완료된 결제만 인정한다.

function readBillingContext(body = {}) {
  const billing = asObject(body.billingGate || body.billingEvidence || body.billing || body.paymentEvidence);
  const consume = asObject(body.billingConsume || body.consume || billing.consume);
  const accessGrant = asObject(body.billingAccessGrant || body.accessGrant || billing.accessGrant);
  return { billing, consume, accessGrant };
}

function collectBillingTokens(body = {}, idempotencyKey = "") {
  const ctx = readBillingContext(body);
  return uniq([
    idempotencyKey,
    body.billingRequestId, body.paymentId, body.transactionId, body.purchaseId, body.requestId,
    ctx.billing.transactionId, ctx.billing.purchaseId, ctx.billing.paymentId, ctx.billing.requestId,
    ctx.consume.transactionId, ctx.consume.purchaseId, ctx.consume.requestId,
    ctx.consume.pointHistoryId, ctx.consume.ledgerId, ctx.consume.monthlyCreditLedgerId,
    ctx.accessGrant.purchaseId, ctx.accessGrant.paymentId, ctx.accessGrant.requestId,
  ]);
}

function metadataTokenClauses(tokens = []) {
  const clauses = [];
  tokens.forEach((token) => {
    clauses.push({ "metadata.requestId": token });
    clauses.push({ "metadata.purchaseId": token });
    clauses.push({ "metadata.idempotencyKey": token });
    clauses.push({ "metadata.transactionId": token });
    if (objectIdLike(token)) clauses.push({ _id: token });
  });
  return clauses;
}

function paymentTokenClauses(tokens = []) {
  const clauses = [];
  tokens.forEach((token) => {
    clauses.push({ requestId: token }, { idempotencyKey: token }, { merchantUid: token }, { impUid: token });
    clauses.push({ "metadata.requestId": token }, { "metadata.idempotencyKey": token });
  });
  return clauses;
}

/**
 * @param {{ userId: string, idempotencyKey: string, body: object, featureKey: string }} params
 *   🔴 featureKey 는 반드시 이 요청의 모드 것을 넘긴다. 상수(개인판)로 박으면 궁합판(500코인)
 *      결제가 `master-love-codex-compat` 로 기록되는데 개인판 키로 찾게 되어 증빙을 못 찾고,
 *      결제를 마친 사용자가 /start 에서 402 를 받는다(돈만 나간다).
 *      반대로 두 키를 함께 받아들이면 30,000원 결제로 50,000원 상품을 받게 되므로 정확히 일치시킨다.
 */
async function findBillingEvidence({ env, userId, idempotencyKey, body, featureKey }) {
  if (!objectIdLike(userId)) return null;
  const evidenceFeatureKey = clean(featureKey) || FEATURE_KEY;
  const tokens = collectBillingTokens(body, idempotencyKey);
  if (!tokens.length) return null;

  const pointClauses = metadataTokenClauses(tokens);
  const point = await PointHistory.findOne({
    userId,
    featureKey: evidenceFeatureKey,
    kind: "deduct",
    "metadata.coinRefundedForUnlockFailure": { $ne: true },
    "metadata.monthlyCreditRefundedForUnlockFailure": { $ne: true },
    "metadata.refundedForServiceExecution": { $ne: true },
    $or: pointClauses,
  }).sort({ createdAt: -1 }).lean();
  if (point) {
    return { ok: true, accessType: "paid", paymentId: clean(point._id, 160), billingRequestId: clean(point?.metadata?.requestId || idempotencyKey, 180) };
  }

  // 🔴 예전에는 `metadata.featureKey` + metadataTokenClauses(= sourceId 없음)로 찾았다. 결제 V2 원장은
  //    기능키를 top-level serviceKey 에, 멱등키를 top-level sourceId 에 적으므로 **두 조건 모두** 빗나가
  //    V2 이후 월정석 결제자가 /start 에서 402 를 받았다. 정본은 worker/lib/moonstone-spend-proof.js.
  //    🔴 featureKeys 에 SERVICE_KEY 를 섞지 않는다 — 개인판/궁합판을 서로 인정하면 30,000원 결제로
  //    50,000원 상품이 열린다(위 함수 주석의 계약).
  const monthlyEvidence = await findMoonstoneSpendEvidence(env, {
    userId,
    featureKeys: [evidenceFeatureKey],
    tokens,
  });
  if (monthlyEvidence) {
    return { ok: true, accessType: "monthly_credit", paymentId: clean(monthlyEvidence.ledgerId, 160), billingRequestId: clean(monthlyEvidence.sourceId || idempotencyKey, 180) };
  }

  const payment = await Payment.findOne({
    userId,
    featureKey: evidenceFeatureKey,
    status: { $in: ["paid", "success", "fulfilled"] },
    $or: paymentTokenClauses(tokens),
  }).sort({ updatedAt: -1, createdAt: -1 }).lean();
  if (payment) {
    return { ok: true, accessType: "paid", paymentId: clean(payment.merchantUid || payment.impUid || payment._id, 160), billingRequestId: clean(payment.requestId || payment.idempotencyKey || idempotencyKey, 180) };
  }

  return null;
}

// ─── 액세스 토큰 ─────────────────────────────────────────────────────────────

/**
 * 액세스 토큰은 모드별 featureKey 를 함께 서명한다.
 * 🔴 이걸 상수로 박으면 30,000원(개인) 결제로 받은 토큰이 50,000원(궁합) 생성에도 통과한다.
 */
async function createAccessToken(env, payload, modeKey = "solo") {
  const modeDef = resolveMode(modeKey);
  return signJwt(
    { typ: ACCESS_TOKEN_TYPE, serviceKey: SERVICE_KEY, featureKey: modeDef.featureKey, mode: modeDef.mode, ...payload },
    getAccessTokenSecret(env),
    { expiresIn: ACCESS_TOKEN_TTL, issuer: getJwtIssuer(env), audience: getJwtAudience(env) },
  );
}

async function verifyAccessToken(env, token) {
  const payload = await verifyJwt(token, getAccessTokenSecret(env), { issuer: getJwtIssuer(env), audience: getJwtAudience(env) });
  if (payload?.typ !== ACCESS_TOKEN_TYPE
    || payload?.serviceKey !== SERVICE_KEY
    || !KNOWN_FEATURE_KEYS.includes(clean(payload?.featureKey))) {
    const error = new Error("invalid access token");
    error.code = "INVALID_ACCESS_TOKEN";
    throw error;
  }
  return payload;
}

/** 토큰이 이 모드용으로 발급된 것인지 — featureKey 와 mode 를 모두 본다. */
function tokenMatchesMode(payload, modeKey) {
  const modeDef = resolveMode(modeKey);
  return clean(payload?.featureKey) === modeDef.featureKey
    && resolveMode(payload?.mode).mode === modeDef.mode;
}

async function loadBillingUser(userId) {
  if (!objectIdLike(userId)) return null;
  return User.findById(userId)
    // recentConsumeRequestIds 는 이용권 차감의 멱등 마커 배열이다 — 빼면 같은 idempotencyKey
    // 재시도가 예산을 두 번 깎는다(worker/payments/passes.js consumePassCoverage).
    .select("role points profileSubscription subscription membership pass entitlement recentConsumeRequestIds")
    .lean();
}

// ─── 챕터 생성 ───────────────────────────────────────────────────────────────

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function runner() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => runner()));
  return results;
}

function chapterCache(env, modeKey, chapter, evidenceContract) {
  // 고정된 명식·명반·질문·시기 근거를 프롬프트 해시에 포함해 회차 간 캐시를 구분한다.
  // 캐시 키는 프롬프트 전문까지 해시하므로(lib/llm-cache.ts) keyExtra 는 모드 구분용 명시적 가드다.
  return {
    store: qualityCheckedCodexCache(createLlmCacheStore(env), value => {
      if (value?.truncated) throw new Error("LLM_OUTPUT_TRUNCATED");
      assertCodexChapterQuality(chapter.structured === false ? value?.text : parseChapterJson(value?.text), chapter, resolveMode(modeKey).dnaMetrics, evidenceContract, { allowShort: true });
    }),
    deterministic: true,
    ttlSeconds: 30 * 24 * 60 * 60,
    keyExtra: `${resolveMode(modeKey).cacheKeyExtra}:${CODEX_EVIDENCE_VERSION}`,
  };
}

/**
 * 예산 안에서만 기다린다. 초과하면 `{ deferred: true }` 를 돌려주고 원래 프라미스는 버린다.
 *
 * 🔴 중첩이 아니다 — `callGeminiText(timeoutMs)` 가 묶는 것은 Gemini fetch 하나뿐이고,
 *    그 뒤 Workers AI 폴백 체인에는 타임아웃이 아예 없다(lib/llm-client.ts:402~443).
 *    안쪽(timeoutMs)은 항상 바깥(deadlineAt)보다 짧게 주므로 두 장치가 서로를 무력화하지 않는다.
 */
async function withDeadline(promise, deadlineAt) {
  const remainingMs = deadlineAt - Date.now();
  if (remainingMs <= 0) return { deferred: true };
  // 거부를 값으로 접어 둔다 — 타이머가 레이스를 이긴 뒤 원래 프라미스가 거부해도
  // 처리되지 않은 거부(unhandled rejection)로 남지 않는다.
  const settled = promise.then((value) => ({ value }), (error) => ({ error }));
  let timer = null;
  try {
    return await Promise.race([
      settled,
      new Promise((resolve) => { timer = setTimeout(() => resolve({ deferred: true }), remainingMs); }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function fallbackChapterBody(chapter, birthInfo) {
  return [
    `● ${clean(chapter.title).replace(/^제\d+장 · /, "")}`,
    `이 장의 이야기를 옮겨 적는 중 잠시 손이 멈췄습니다. 잠시 후 다시 열면 ${clean(birthInfo?.name) || "당신"}님의 명식과 명반을 근거로 이 장이 채워집니다.`,
    "이미 완성된 다른 장은 그대로 남아 있으니 먼저 읽으셔도 좋습니다.",
  ].join("\n");
}

function normalizeLoveDna(parsed, metricDefs = LOVE_DNA_METRICS) {
  const source = asObject(parsed);
  const byKey = new Map(
    (Array.isArray(source.metrics) ? source.metrics : [])
      .map((item) => [clean(asObject(item).key), asObject(item)]),
  );
  const metrics = (Array.isArray(metricDefs) && metricDefs.length ? metricDefs : LOVE_DNA_METRICS).map(({ key, label }) => {
    const raw = byKey.get(key) || {};
    const score = Math.max(0, Math.min(100, Math.round(Number(raw.score) || 0)));
    return { key, label, score, basis: clean(raw.basis, 300) };
  });
  return {
    typeName: clean(source.typeName, 40),
    typeSummary: clean(source.typeSummary, 200),
    metrics,
  };
}

/**
 * New reports may carry an editorial reading contract alongside their legacy
 * markdown body.  Keep every field optional: previously purchased reports and
 * safe fallbacks only have `body` and must remain readable forever.
 * Reader-facing prose never keeps evidence IDs; they live only in evidenceId / crossChecks.id.
 */
function normalizeChapterContent(parsed, fallbackBody = "", evidenceContract = null) {
  const source = asObject(parsed);
  const text = (value, limit) => stripCodexEvidenceIds(clean(value, limit), evidenceContract);
  const privateTexts = [evidenceContract?.consultation?.situation, ...(evidenceContract?.consultation?.questions || []).map(q => q.text), ...(evidenceContract?.consultation?.focusQuestions || [])].filter(Boolean);
  const shareText = (value, limit) => privateTexts.some(raw => String(value || "").includes(raw)) ? "" : text(value, limit);
  const id = (value, limit) => clean(value, limit);
  const list = (value, limit, max = 4) => (Array.isArray(value) ? value : [])
    .map((item) => text(item, limit))
    .filter(Boolean)
    .slice(0, max);
  const evidence = (Array.isArray(source.evidence) ? source.evidence : [])
    .map((item) => {
      const entry = asObject(item);
      const label = text(entry.label, 60);
      if (!label) return null;
      return {
        label,
        evidenceId: id(entry.evidenceId, 120),
        subject: text(entry.subject, 16),
        period: text(entry.period, 100),
        certainty: text(entry.certainty, 16),
        system: entry.system === "saju" ? "사주" : entry.system === "ziwei" ? "자미두수" : text(entry.system, 32),
        explanation: text(entry.explanation, 180),
      };
    })
    .filter(Boolean)
    .slice(0, 6);
  const visualization = asObject(source.visualization);
  const visualizationItems = (Array.isArray(visualization.items) ? visualization.items : [])
    .map((item) => {
      const entry = asObject(item);
      const label = text(entry.label, 48);
      const level = ["low", "balanced", "high", "watch", "opportunity"].includes(text(entry.level, 16))
        ? text(entry.level, 16) : "";
      return label && level ? { label, level, note: text(entry.note, 100) } : null;
    })
    .filter(Boolean)
    .slice(0, 6);
  const body = text(source.body, 12000) || text(fallbackBody, 12000);
  return {
    questionAnswers: (Array.isArray(source.questionAnswers) ? source.questionAnswers : []).map(a => ({
      questionId: id(a.questionId, 16), answer: text(a.answer, 1600), reasoning: text(a.reasoning, 3200),
      outlook: text(a.outlook, 1600), actions: list(a.actions, 800, 5), reassess: text(a.reassess, 1200),
      evidenceIds: Array.isArray(a.evidenceIds) ? a.evidenceIds : [],
    })),
    periodReadings: (Array.isArray(source.periodReadings) ? source.periodReadings : []).map(a => ({
      periodId: id(a.periodId, 32), interpretation: text(a.interpretation, 1600),
      action: text(a.action, 800), reassess: text(a.reassess, 800),
      evidenceIds: Array.isArray(a.evidenceIds) ? a.evidenceIds : [],
    })),
    narration: text(source.narration, 520),
    evidence,
    crossChecks: Array.isArray(source.crossChecks) ? source.crossChecks.map(item => ({
      id: id(item.id, 120), status: id(item.status, 24), explanation: text(item.explanation, 600),
    })) : [],
    insight: shareText(source.insight, 1200),
    keySentence: shareText(source.keySentence, 320),
    caution: text(source.caution, 900),
    actions: (Array.isArray(source.actions) ? source.actions : []).map(value => shareText(value, 240)).filter(Boolean).slice(0, 3),
    bridge: text(source.bridge, 360),
    visualization: visualizationItems.length
      ? { kind: text(visualization.kind, 32), title: text(visualization.title, 80), items: visualizationItems }
      : null,
    body,
  };
}

// 승인 판정 세션의 타고난 성향 근거. 세션을 시작할 때 한 번 만들어 deliveryMeta.traitLines 에 저장하고, 그 사람의 성향을 맡은 장만 읽는다.
// 십성 풀이는 근거 기록(evidence 의 temperament)에 이미 있어 compact 로 겹치는 줄을 뺀다.
const CODEX_TRAIT_SUBJECTS = Object.freeze({ gate: "self", self: "self", other: "partner" });
export function codexSessionTraitLines(env, { saju, partnerSaju = null, locale = "ko" } = {}) {
  if (locale !== "ko") return {};
  return Object.fromEntries(Object.entries({ self: saju, partner: partnerSaju }).flatMap(([subject, chart]) => {
    const lines = chart?.approvedSaju ? natalTraitLines(env, "love-codex", { pillars: lifeBookPillars(chart), compact: true }) : [];
    return lines.length ? [[subject, lines]] : [];
  }));
}

// 성향 묶음(2판, 2026-12-17 2-3a). 새 한국어 세션이 시작할 때 사람마다 하나씩 만들어 deliveryMeta.traitPacks 에 저장한다.
// 1장이 사람을 깊게 알아보고 뒤 장은 주제에 맞는 다른 성향 하나로 연다. 여기 없는 장(교차검증·지표·3년·편지 등)은 성향을 다시 소개하지 않는다.
const CODEX_TRAIT_PLAN = Object.freeze({
  solo: { self: [["gate"], ["temperament", "", "saju"], ["spouse-image", "people"], ["attraction", "love"], ["attachment", "love"], ["defense", "mind"], ["spark-to-bond", "decision"],
    ["temperature", "mind"], ["conflict-root", "people"], ["repair", "people"], ["jealousy", "love"], ["intimacy", "mind"], ["parting-reunion", "decision"], ["marriage", "money"]] },
  compat: { self: [["facing"], ["self", "", "saju"], ["daystem", "love"], ["temperature", "mind"], ["conflict", "people"], ["future", "money"]],
    partner: [["other"], ["pull", "love"], ["tengod", "people"], ["spouse", "love"], ["repair", "people"], ["future", "money"]] },
});
const CODEX_GATE_NEXT = "이어서 그 성향이 사랑할 때 어떤 모습으로 나오는지로 넘어간다. 질문에 대한 답은 질문이 배정된 장에서 한다.";
const CODEX_FACING_NEXT = "이어서 두 사람이 만났을 때 무엇이 먼저 보이는지로 넘어간다.";
export function codexSessionTraitPacks(env, { mode = "solo", charts = {}, birthInfo = {}, partnerInfo = null, locale = "ko" } = {}) {
  if (!traitPackOn(env, "love-codex", locale)) return null;
  const build = (subject, saju, ziwei, info) => buildTraitPack({
    // 태어난 시각을 모르면 명반은 정오 가정이라 성향 근거로 쓰지 않는다.
    profiles: [saju && systemTraitProfile("saju", { pillars: lifeBookPillars(saju), timeUnknown: info?.birthTimeUnknown === true }), info?.birthTimeUnknown ? null : systemTraitProfile("ziwei", ziwei)],
    chapters: (CODEX_TRAIT_PLAN[mode]?.[subject] || []).map(([id, topic, system]) => ({ id, ...(topic ? { topic } : {}), ...(system ? { system, deep: true } : {}) })),
    speech: "hamnida", subject,
  });
  try {
    const self = build("self", charts.saju, charts.ziweiChart, birthInfo);
    const partner = mode === "compat" ? build("partner", charts.partnerSaju, charts.partnerZiweiChart, partnerInfo) : null;
    return self ? { self, ...(partner ? { partner } : {}) } : null;
  } catch {
    return null;
  }
}
function codexTraitPackLines(packs, chapter, level = 0) {
  const { self, partner } = packs, id = chapter?.id;
  if (level > 2) return [];
  if (!partner) return traitPackLines(self, id, { level, then: CODEX_GATE_NEXT });
  const own = self.rows[id] || !partner.rows[id] ? traitPackLines(self, id, { level, whose: "상담자", then: CODEX_FACING_NEXT }) : [];
  return [...own, ...(partner.rows[id] ? traitPackLines(partner, id, { level, whose: "상대" }) : []),
    ...(id === self.opening ? [`- 상대의 대표 성향(3장에서 자세히 말하므로 이 장에서는 한 문장만 짚는다): ${partner.head.replace(/^- /u, "")}`] : [])];
}
// 받은 장에 성향이 빠졌으면 저장한 문장을 첫 소제목 아래에 더한다. 판정이 모두 끝난 뒤라 다시 쓰기로 이어지지 않고, 실패하면 본문은 그대로다.
export function supplementCodexTraits(chapter, packs, earlier = []) {
  if (!traitPackOf(packs?.self) || typeof chapter?.body !== "string") return chapter;
  const said = earlier.map(row => row?.body || "").join(" ");
  const add = ["self", "partner"].map(subject => missingTraitText(packs[subject], chapter.id, chapter.body, said)).filter(Boolean).join("\n\n");
  if (!add) return chapter;
  const [first, ...rest] = chapter.body.split("\n");
  const body = /^\s*(?:#{1,6}\s|●)/u.test(first) ? [first, add, "", ...rest].join("\n") : `${add}\n\n${chapter.body}`;
  return { ...chapter, body, chars: body.length, ...(chapter.content ? { content: { ...chapter.content, body } } : {}) };
}

// Trait-First(근거 주입만, 어조 기존 유지): 성향 장·한국어에만 사실 줄을 넣는다. 저장된 줄(traitLines)이 있으면 그 줄을 쓴다.
// 줄이 없는 옛 세션은 이전과 같다: 개인판 1장(gate)이고 승인 사주 권위가 없을 때만 만들고,
// 블록의 "사용 규칙" 줄(어조·서술 지시)은 빼고 사실만 넣는다.
export function codexTraitFacts(saju, chapter, { traitFirst = null, traitSeed = "", locale = "ko", traitLines = null, traitPacks = null, traitLevel = 0 } = {}) {
  if (traitPackOf(traitPacks?.self)) return codexTraitPackLines(traitPacks, chapter, traitLevel);
  const pinned = locale === "ko" ? pinnedNatalTraitLines(traitLines?.[CODEX_TRAIT_SUBJECTS[chapter?.id]]) : [];
  if (pinned.length) return pinned;
  if (traitFirst !== TRAIT_FIRST_META || chapter?.id !== "gate" || locale !== "ko" || saju?.approvedSaju) return [];
  return sajuTraitFirstLines(saju, { traitFirst, seed: traitSeed }).filter(line => !line.startsWith("사용 규칙:"));
}

// 신살 사실 블록(SAJU_SHINSAL_FACTS_V1, 소비처 id 'love-codex'): 개인판·한국어·sajuFocus 에 역마/공망이 있는 장(7장 만남의 자리·11장 갈등의 뿌리)에만
// 원국 신살을 붙인다. 블록에는 근거 id 를 두지 않고, 신살을 근거로 쓰면 늘 있는 기존 기록 id 로 적게 한다(근거 계약·검증기는 그대로).
// 블록은 프롬프트 때만 만든다(세션 meta·digest·snapshotKey 에 넣지 않는다). 실패하면 '' 이라 블록만 빠진다.
const CODEX_SHINSAL_MAX_CHARS = 400;
export const CODEX_SHINSAL_RULE = "신살 근거는 새 id 를 만들지 않고 evidence 의 evidenceId 에 self.saju.dayMaster 로 적는다.";
// 블록을 붙인 최종 프롬프트가 Workers AI 폴백 입력 상한의 95% 를 넘으면 블록만 뺀다. 거부가 아니라 생략이다.
export const CODEX_SHINSAL_PROMPT_BUDGET = Math.floor(WORKERS_AI_INPUT_TOKEN_HARD_LIMIT * 0.95);
const CODEX_SHINSAL_FOCUS_RULES = Object.freeze({ 역마: "yeokmasal", 공망: "gongmang" });
export function codexShinsalFacts(saju, chapter, { shinsalFacts = false, locale = "ko" } = {}) {
  try {
    const focus = (chapter?.sajuFocus || []).map(String);
    const focusIds = Object.entries(CODEX_SHINSAL_FOCUS_RULES).filter(([word]) => focus.some(item => item.includes(word))).map(([, id]) => id);
    if (shinsalFacts !== true || locale !== "ko" || !focusIds.length) return "";
    const timeUnknown = saju?.calculationMeta?.timeUnknown === true || !saju?.hourPillar;
    const chart = { pillars: { year: saju.yearPillar, month: saju.monthPillar, day: saju.dayPillar, hour: timeUnknown ? null : saju.hourPillar }, timeUnknown };
    const block = codexFocusedShinsalBlock(chart, focusIds, CODEX_SHINSAL_MAX_CHARS - CODEX_SHINSAL_RULE.length - 1);
    return block ? `${block}\n${CODEX_SHINSAL_RULE}` : "";
  } catch {
    return "";
  }
}

// 장이 특히 보라고 한 신살(역마·공망)이 원국에 있으면 줄 수·글자 상한에 잘리지 않게 맨 앞에 둔다.
// 헤더가 "이 목록 밖의 신살은 쓰지 않는다"라서, 잘린 채로 두면 있는 역마·공망을 없다고 쓰게 된다. 원국에 없으면 일반 블록 그대로다.
function codexFocusedShinsalBlock(chart, focusIds, maxChars) {
  const general = buildShinsalFactsBlock(chart, { maxChars });
  const others = [...new Set((computeShinsal(chart)?.hits || []).map(hit => hit.ruleId))].filter(id => !focusIds.includes(id));
  const bodyOf = (block) => (block ? block.split("\n").slice(1, -1).filter(line => line !== SHINSAL_TIME_UNKNOWN_LINE) : []);
  const focusLines = bodyOf(buildShinsalFactsBlock(chart, { maxChars, excludeRuleIds: others }));
  const generalLines = general.split("\n");
  if (!focusLines.length || focusLines.every(line => generalLines.includes(line))) return general;
  const focusChars = focusLines.reduce((sum, line) => sum + line.length + 1, 0);
  const rest = bodyOf(buildShinsalFactsBlock(chart, { maxChars: maxChars - focusChars, excludeRuleIds: focusIds }));
  const merged = [SHINSAL_PROMPT_HEADER, ...focusLines, ...rest, ...(chart.timeUnknown ? [SHINSAL_TIME_UNKNOWN_LINE] : []), SHINSAL_PROMPT_FOOTER].join("\n");
  return merged.length <= maxChars ? merged : general;
}

// 장 프롬프트 조립. shinsalFacts 가 비어 있으면(기본·옛 세션·대상 밖 장) 이전과 바이트가 같다.
export function codexChapterPrompt({ modeDef, saju, ziweiChart, partnerSaju, partnerZiweiChart, compatibility, birthInfo, partnerInfo, chapter, prologueChoice, memory,
  evidenceContract, answerVoice = null, locale = "ko", traitFirst = null, traitSeed = "", shinsalFacts = "", traitLines = null, traitPacks = null, traitLevel = 0 }) {
  const traitFacts = codexTraitFacts(saju, chapter, { traitFirst: modeDef.mode === "solo" ? traitFirst : null, traitSeed, locale, traitLines, traitPacks, traitLevel });
  const compose = (block) => {
    const basePrompt = modeDef.mode === "compat"
      ? buildMasterLoveCodexCompatChapterPrompt({
        selfSaju: saju, selfZiwei: ziweiChart, partnerSaju, partnerZiwei: partnerZiweiChart,
        compatibility, birthInfo, partnerInfo, chapter, memory, evidenceProvided: true, consultation: evidenceContract.consultation,
        traitFacts })
      : buildMasterLoveCodexChapterPrompt({ saju, ziweiChart, birthInfo, chapter, prologueChoice, memory, evidenceProvided: true, consultation: evidenceContract.consultation,
        traitFacts,
        ...(block ? { shinsalFacts: block } : {}) });
    return appendAnswerVoice(`${basePrompt}\n${formatCodexEvidence(evidenceContract)}\n${codexConsultationPrompt(evidenceContract)}`, answerVoice, { service:"master-love-codex", question:(evidenceContract.consultation?.questions||[]).filter(q=>typeof q==='string'||q.chapterOrder===chapter.order).map(q=>typeof q==='string'?q:q.text).filter(Boolean).join(" / ") || evidenceContract.consultation?.situation || '', owner:(evidenceContract.consultation?.questions||[]).length?'questionAnswers only at each assigned chapterOrder':'first chapter body: first paragraph', master: "hanbi", locale });
  };
  if (!shinsalFacts || modeDef.mode === "compat") return compose("");
  try {
    const withBlock = compose(shinsalFacts);
    if (workersAiInputTokenUpperBound([{ role: "user", content: withBlock }]) <= CODEX_SHINSAL_PROMPT_BUDGET) return withBlock;
  } catch {}
  return compose("");
}

function buildChapterLogContext(modeDef, chapter) {
  return {
    serviceId: modeDef.featureKey,
    sectionGroup: clean(chapter?.id, 80),
  };
}

async function generateChapter(env, {
  historyReader = null,
  mode = "solo", saju, ziweiChart, partnerSaju, partnerZiweiChart, compatibility,
  birthInfo, partnerInfo, chapter, prologueChoice, consultation, memory, previousError = "", snapshotKey, deadlineAt = Infinity, answerVoice = null, locale = "ko",
  finalAttempt = false, repairHint = "", providerFallback = false, traitFirst = null, traitSeed = "", shinsalFacts = false, traitLines = null, traitPacks = null,
}) {
  // 남은 예산이 한 장을 쓰기에도 모자라면 아예 시작하지 않는다(시작해도 못 끝낸다).
  const remainingMs = deadlineAt - Date.now();
  if (remainingMs < CHAPTER_MIN_BUDGET_MS) return { status: "deferred", chapter: null, loveDna: null };
  // 안쪽 타임아웃은 항상 바깥 예산보다 짧게 — 두 장치가 경합하지 않도록.
  const timeoutMs = Math.min(CHAPTER_TIMEOUT_MS, remainingMs);

  const modeDef = resolveMode(mode);
  const logContext = buildChapterLogContext(modeDef, chapter);
  const evidenceContract = buildCodexEvidence({ chapter, saju, ziweiChart, partnerSaju, partnerZiweiChart, compatibility, consultation });
  if (isStagingLlmMockEnabled(env)) {
    const parsed = { ...buildCodexStagingChapter(chapter, modeDef.dnaMetrics), ...buildCodexConsultationFixture(evidenceContract) };
    assertCodexConsultation(parsed, evidenceContract);
    assertCodexChapterQuality(parsed, chapter, modeDef.dnaMetrics);
    const content = normalizeChapterContent(parsed);
    return { status: "ok",
      chapter: { id: chapter.id, order: chapter.order, symbol: chapter.symbol, title: chapter.title, body: content.body,
        content, chars: content.body.length, provider: "staging-mock", ok: true },
      loveDna: chapter.jsonMode ? normalizeLoveDna(parsed, modeDef.dnaMetrics) : null };
  }
  const promptAt = traitLevel => codexChapterPrompt({ modeDef, saju, ziweiChart, partnerSaju, partnerZiweiChart, compatibility, birthInfo, partnerInfo, chapter, prologueChoice, memory,
    evidenceContract, answerVoice, locale, traitFirst, traitSeed, traitLines, traitPacks, traitLevel,
    shinsalFacts: modeDef.mode === "solo" ? codexShinsalFacts(saju, chapter, { shinsalFacts, locale }) : "" });
  let prompt = promptAt(0);
  // 성향 줄 때문에 예비 모델의 입력 상한을 넘으면 줄을 줄인다(1 짧게, 2 이름만, 3 없음). 줄이 없어도 넘던 장은 그대로 싣는다.
  const fits = text => workersAiInputTokenUpperBound([{ role: "user", content: text }]) <= CODEX_SHINSAL_PROMPT_BUDGET;
  if (traitPackOf(traitPacks?.self) && !fits(prompt) && fits(promptAt(3))) prompt = [1, 2, 3].map(promptAt).find(fits);
  const cache = chapterCache(env, modeDef.mode, chapter, evidenceContract);
  // S16: Workers AI 폴백은 장의 마지막 시도에서만 켠다. 짧은 폴백은 최소 분량 × 0.3 문턱으로 거른다.
  const fallback = providerFallback
    ? { fallbackToWorkersAI: true, fallbackMinChars: Math.ceil((Number(chapter?.minChars) || 2400) * 0.3) }
    : { fallbackToWorkersAI: false };
  // A reserved repair must reach the provider instead of replaying the short draft.
  if (previousError) cache.store.get = async () => null;
  try {
    if (chapter.structured !== false) {
      // 🔴 시간 예산은 timeoutMs 가 아니라 timeoutMs × attempts 다. 3시도는 예산을 혼자 다 먹는다.
      let usedHistory;
      const raced = await withDeadline(generateCodexChapterResponse(
        async (text, options) => {
          const history = historyReader && !providerFallback ? await historyReader() : null;
          if (history) {
            const enriched = text + "\n\n" + history.block + "\n이 경험은 해당 질문 답의 생활 예시에만 참고한다. 공유 문구에는 개인 경험을 넣지 않는다.";
            const tokens = workersAiInputTokenUpperBound([{role:"system",content:String(options.systemPrompt || "") + JSON.stringify(options.responseSchema || {})},{role:"user",content:enriched}]);
            if (tokens <= CODEX_SHINSAL_PROMPT_BUDGET) {
              const baseline = text;
              text = enriched;
              options = {...options, cache: undefined, optionalPrompt:{baseline,allow:async()=>Boolean(await historyReader()),onOmitted:()=>{usedHistory=null;}}};
              usedHistory = history;
            }
          }
          return callGeminiJsonWithRetry(env, text, options);
        }, prompt,
        { chapter, metricDefs: modeDef.dnaMetrics, evidenceContract, deadlineAt, minBudgetMs: CHAPTER_MIN_BUDGET_MS, maxAttempts: 1, previousError, allowShort: true, finalAttempt, repairHint,
          options: { temperature: 0.6, timeoutMs, cache, ...fallback, logContext } },
      ), deadlineAt);
      if (raced.deferred) throw Object.assign(new Error("LLM_TIMEOUT_UNCERTAIN"), { code: "LLM_TIMEOUT_UNCERTAIN" });
      if (raced.error) throw raced.error;
      const { ai, parsed } = raced.value;
      if (usedHistory) {
        for (const answer of parsed.questionAnswers || []) {
          for (const key of ["answer","reasoning","outlook","reassess"]) {
            if (typeof answer[key] === "string") answer[key] = guardLifeHistoryContradiction(answer[key],usedHistory.facts).text;
          }
        }
      }
      const content = normalizeChapterContent(parsed, "", evidenceContract);
      const body = content.body;
      // Trait-First shadow: 기록만 한다. 받은 장을 거르거나 다시 쓰게 하지 않는다.
      if (traitFirst && modeDef.mode === "solo" && chapter.id === "gate") {
        const shadow = traitFirstShadowCheck(saju, body, { traitFirst, seed: traitSeed });
        if (shadow) try { console[shadow.ok ? "info" : "warn"]("[MasterLoveCodex] Trait First Shadow", JSON.stringify({ ok: shadow.ok, issues: shadow.issues, headline: shadow.headline })); } catch {}
      }
      const result = {
        status: "ok",
        chapter: { id: chapter.id, order: chapter.order, symbol: chapter.symbol, title: chapter.title, body, content, chars: body.length, provider: clean(ai?.provider || "gemini", 40), ok: true, ...(usedHistory ? {usedLifeHistory:true} : {}) },
        loveDna: chapter.jsonMode ? normalizeLoveDna(parsed, modeDef.dnaMetrics) : null,
      };
      // A stable, quality-checked checkpoint survives a lost session write/response.
      // Its identity does not change when a later wave adds chapter summaries.
      if (snapshotKey && !usedHistory) await createLlmCacheStore(env).set(snapshotKey, { text: JSON.stringify({ ...result, parsed }), provider: ai?.provider }, 30 * 86400);
      return result;
    }

    // 기존 공급자 폴백은 유지하되 어느 공급자든 같은 분량·완결 기준을 적용한다.
    const raced = await withDeadline(callGeminiText(env, prompt, {
      // A cut-off chapter is not salvaged; its reserved retry gets twice the room.
      maxOutputTokens: previousError === "LLM_OUTPUT_TRUNCATED" ? 16000 : 8000,
      maxProviderAttempts: 1,
      temperature: 0.72,
      ...fallback,
      timeoutMs,
      cache,
      logContext,
    }), deadlineAt);
    if (raced.deferred) throw Object.assign(new Error("LLM_TIMEOUT_UNCERTAIN"), { code: "LLM_TIMEOUT_UNCERTAIN" });
    if (raced.error) throw raced.error;
    const ai = raced.value;
    if (ai?.ok === false) throw Object.assign(new Error(ai.message || ai.error || "LLM provider unavailable"), { code: "LLM_PROVIDER_UNAVAILABLE" });
    const body = clean(ai?.text || "");
    if (ai?.truncated) throw new Error("LLM_OUTPUT_TRUNCATED");
    assertCodexChapterQuality(body, chapter, modeDef.dnaMetrics, null, { allowShort: true });
    return {
      status: "ok",
      chapter: { id: chapter.id, order: chapter.order, symbol: chapter.symbol, title: chapter.title, body, chars: body.length, provider: clean(ai?.provider || "gemini", 40), ok: true },
      loveDna: null,
    };
  } catch (error) {
    // 오류 안내를 구매한 분석 결과로 완료 처리하지 않는다. 같은 회차로 재시도한다.
    console.error("[master-love-codex] chapter", chapter.id, clean(error?.message, 200));
    const body = fallbackChapterBody(chapter, birthInfo);
    const providerFailure = error?.code === "LLM_PROVIDER_UNAVAILABLE";
    const uncertain = /timeout|timed out|aborted|network|fetch failed/i.test(String(error?.message)) || error?.code === "LLM_TIMEOUT_UNCERTAIN" || (providerFailure && (!Number(error?.status) || [408, 504, 524].includes(Number(error.status))));
    return {
      status: providerFailure || uncertain ? "retryable" : "fallback",
      failure: { code: uncertain ? "LLM_TIMEOUT_UNCERTAIN" : providerFailure ? "LLM_PROVIDER_UNAVAILABLE" : clean(error?.message || "LLM_QUALITY_FAILED", 120),
        kind: uncertain ? "uncertain" : providerFailure ? "provider_rejected" : "quality" },
      chapter: { id: chapter.id, order: chapter.order, symbol: chapter.symbol, title: chapter.title, body, chars: body.length, provider: "fallback", ok: false },
      loveDna: null,
    };
  }
}

function dedupeChapterAgainst(chapter, priorRows) {
  const body = dedupeCodexBody(chapter.body, priorRows.filter(row => row.id !== chapter.id).map(row => row.body));
  return { ...chapter, body, chars: body.length, ...(chapter.content ? { content: { ...chapter.content, body } } : {}) };
}

/** 앞 장의 요약(첫 소제목 문장)만 모아 중복 서술을 줄인다. */
function buildMemory(chapters = []) {
  return buildCodexChapterMemory(chapters);
}

/**
 * 이 세션이 약속한 장 목록 — 생성·진행률·목차·완료 판정이 함께 보는 단일 정본.
 *
 * 🔴 저장된 매니페스트가 있으면 그것이 정본이다. 생성 도중 상품 구성이 바뀌어도 이미 결제된
 *    책의 구성은 변하지 않는다. 매니페스트가 없는 기존 세션은 구매 당시 모드 표로 폴백한다.
 * 🔴 **어느 경로에서도 "지금 저장된 장 수"로 전체 구성을 역산하지 않는다.**
 */
function expectedChapters(doc) {
  const specs = codexChaptersForPlan(doc?.mode, doc?.deliveryMeta?.chapterPlanVersion);
  const ids = doc?.deliveryMeta?.manifest?.chapterIds;
  if (!Array.isArray(ids) || !ids.length) return specs;
  const byId = new Map(specs.map(spec => [spec.id, spec]));
  const pinned = ids.map(id => byId.get(clean(id))).filter(Boolean);
  return pinned.length ? pinned : specs;
}

/** 기대 목록 기준으로 검증·저장이 끝난 장. 목차·진행률·크론 재개가 같은 규칙을 봐야 한다. */
function savedChapterRows(doc, expected) {
  return new Map([...(doc?.chapters || []), ...(doc?.deliveryMeta?.savedChapters || [])]
    .filter(row => row?.ok !== false && countPaidReportBodyChars(row.body) > 0
      && expected.some(spec => spec.id === row.id && (row.lengthDraft === true || row.body?.length >= codexDedupedChapterFloor(spec))))
    .map(row => [row.id, row]));
}

/** Bodies of chapters that come before this one in the plan — the near-repeat check (compact V2 solo) keeps the earliest copy. */
function codexEarlierBodies(expected, saved, chapter) {
  return expected.filter(spec => Number(spec.order) < Number(chapter.order) && saved.has(spec.id)).map(spec => saved.get(spec.id).body);
}

function codexTotalReady(expected, saved) {
  return expected.every(spec => saved.has(spec.id));
}

/**
 * 아직 본문이 없는 장을 "시도 가능"과 "시도 소진"으로 가른다.
 *
 * 🔴 이 판정이 두 벌이 되면 화면과 DB 가 갈라진다 — 웨이브·조회·크론 재개가 같은 함수를 본다.
 */
function codexNeedsRepair(row) {
  return row?.lengthDraft === true || (Array.isArray(row?.softIssues) && row.softIssues.length > 0);
}

/**
 * F19 (2026-11-08): at most this many chapter repairs (length or V2 soft issue) per book. Live V2 samples
 * repaired 16/20 and 14/20 chapters (~38 provider calls, 9~10 minutes). Length is guidance; delivery first.
 */
export const CODEX_SESSION_REPAIR_CAP = 4;

function codexRepairRatio(spec, row) {
  return countPaidReportBodyChars(row?.body || "") / (Number(spec?.minChars) || 2400);
}

function splitPendingChapters(expected, readyIds, attempts = {}, saved = new Map()) {
  // A saved length (or V2 soft-issue) draft gets its one repair (rule L2) only while the shared cap has room.
  // It is never "exhausted": the draft itself is deliverable, so it cannot close or refund the book.
  // Repairs wait until every chapter has a draft, then go shortest-first within CODEX_SESSION_REPAIR_CAP.
  const drafting = expected.some(spec => !readyIds.has(spec.id));
  const used = expected.filter(spec => attempts[`${spec.id}:lengthRepair`]).length;
  const repairIds = new Set(drafting ? [] : expected
    .filter(spec => codexNeedsRepair(saved.get(spec.id)) && !attempts[`${spec.id}:lengthRepair`] && Number(attempts[spec.id] || 0) < CHAPTER_ATTEMPT_LIMIT)
    .sort((a, b) => codexRepairRatio(a, saved.get(a.id)) - codexRepairRatio(b, saved.get(b.id)) || Number(a.order || 0) - Number(b.order || 0))
    .slice(0, Math.max(0, CODEX_SESSION_REPAIR_CAP - used))
    .map(spec => spec.id));
  const pending = expected.filter(spec => !readyIds.has(spec.id) || repairIds.has(spec.id));
  return {
    pending,
    actionable: pending.filter(spec => Number(attempts[spec.id] || 0) < CHAPTER_ATTEMPT_LIMIT),
    exhausted: pending.filter(spec => Number(attempts[spec.id] || 0) >= CHAPTER_ATTEMPT_LIMIT),
  };
}

/**
 * 크론·복구가 쓰는 세션 진단. **LLM 을 부르지 않는다** — 저장된 문서만 읽는다.
 *
 * 기대 목록은 세션에 고정된 매니페스트(없으면 구매 당시 모드 표)이고, 지금 저장된 장 수로
 * 원래 구성을 역산하지 않는다.
 */
export function diagnoseCodexSession(doc) {
  const expected = expectedChapters(doc);
  const saved = savedChapterRows(doc, expected);
  return { expected, saved, ...splitPendingChapters(expected, new Set(saved.keys()), doc?.deliveryMeta?.attempts, saved) };
}

/** S16 이전 규칙으로 부분 전달된 채 닫힌 옛 책(환불 없음). 이미 받은 장만 그대로 다시 연다. */
function isLegacyPartialCodex(doc) {
  return doc?.status === "generation_failed" && doc?.deliveryMeta?.reviewRequired === true
    && doc.deliveryMeta.reviewReason === "GENERATION_BUDGET_EXCEEDED"
    && !doc?.passRefund?.refundedAt && !doc?.billingRefund?.refundedAt;
}

const CODEX_FAILED_REFUNDED_REASON = "GENERATION_FAILED_REFUNDED";

// ─── R7 (2026-11-19) 다시 시도 먼저 ──────────────────────────────────────────
// 웹 결제의 최종 실패(장 상한 소진·크론 정체)는 창(결제·생성 시작 + 7일) 안이면 바로 환불하지 않고 다시 시도 보류로 둔다.
// 보류 = status generation_failed + reviewRequired + reviewReason RETRY_AVAILABLE + deliveryMeta.retryable{since, refundAt, code,
// exhaustedChapterIds, reopens}. refundAt 은 처음 정한 시각을 유지한다(다시 시도해도 늘지 않는다). reviewRequired 라 락·크론 회수·
// 옛 닫힘 재개(GENERATION_BUDGET_EXCEEDED 전용)가 모두 건너뛴다 — 다시 여는 길은 고객의 POST /retry 하나뿐이다.
// 고객이 환불을 고르면(POST /refund-request) 또는 창이 지나면(회수 크론·/retry) DELIVERY_FAILED 로 닫고 기존 환불(멱등 마커)을 1회 돈다.
// 토스 네이티브 구매·이미 환불이 시작된 세션은 보류하지 않는다(기존 즉시 정산).
const CODEX_RETRY_REASON = "RETRY_AVAILABLE";

/** 보류할 수 있으면 환불 시각, 아니면 null(호출부는 기존 즉시 정산으로 간다). */
function codexRetryHoldAt(doc, now) {
  const meta = doc?.deliveryMeta || {};
  const marker = meta.retryable;
  if (meta.tossIntentId || marker?.refundRequestedAt || marker?.closedAt || meta.refundSettledAt || meta.refundAdminReviewAt
    || doc?.passRefund?.refundedAt || doc?.billingRefund?.refundedAt) return null;
  const refundAt = marker?.refundAt ? new Date(marker.refundAt) : retryRefundAt(doc, now);
  return refundAt.getTime() > now ? refundAt : null;
}

/** 다시 시도 가능한 보류면 { available, refundAt, sessionId }, 아니면 null. */
export function codexRetryState(doc, now = Date.now()) {
  const meta = doc?.deliveryMeta || {};
  const marker = meta.retryable;
  if (doc?.status !== "generation_failed" || meta.reviewReason !== CODEX_RETRY_REASON || !marker || marker.refundRequestedAt || marker.closedAt) return null;
  if (meta.tossIntentId || meta.refundSettledAt || doc.passRefund?.refundedAt || doc.billingRefund?.refundedAt) return null;
  const refundAt = new Date(marker.refundAt ?? NaN).getTime();
  return refundAt > now ? { available: true, refundAt: new Date(refundAt).toISOString(), sessionId: clean(doc.id) } : null;
}

/** 창이 지났는데 아직 닫지 않은 보류. */
export function codexRetryDue(doc, now = Date.now()) {
  const meta = doc?.deliveryMeta || {};
  const marker = meta.retryable;
  if (doc?.status !== "generation_failed" || meta.reviewReason !== CODEX_RETRY_REASON || !marker || marker.refundRequestedAt || marker.closedAt) return false;
  return !(new Date(marker.refundAt ?? NaN).getTime() > now);
}

/**
 * 보류를 DELIVERY_FAILED 로 닫는다(조건부 원자 갱신 — 그 사이 다시 열렸거나 이미 닫혔으면 null). 환불은 호출부가
 * retryCodexFinalRefund 로 돈다. CUSTOMER_REQUEST 가 아니면 창이 지난 보류만 닫는다(fail-closed).
 * 반환값은 갱신을 반영한 문서 사본이다(환불기가 읽는 필드만 바뀐다).
 */
export async function closeCodexRetryHold(SessionModel, doc, reason, now = Date.now()) {
  if (!doc?.id || !doc.userId) return null;
  const at = new Date(now);
  const customer = reason === "CUSTOMER_REQUEST";
  const filter = { id: doc.id, userId: doc.userId, status: "generation_failed", "deliveryMeta.reviewReason": CODEX_RETRY_REASON,
    "deliveryMeta.retryable.refundRequestedAt": { $exists: false }, "deliveryMeta.retryable.closedAt": { $exists: false },
    ...(customer ? {} : { "deliveryMeta.retryable.refundAt": { $lte: at } }) };
  const closing = { closedAt: at, closeReason: clean(reason, 40), ...(customer ? { refundRequestedAt: at } : {}) };
  const saved = await SessionModel.updateOne(filter, { $set: { "deliveryMeta.reviewRequired": true, "deliveryMeta.reviewReason": "DELIVERY_FAILED",
    "deliveryMeta.finalFailureAt": at, ...Object.fromEntries(Object.entries(closing).map(([key, value]) => [`deliveryMeta.retryable.${key}`, value])) } });
  if (!(saved?.matchedCount || saved?.modifiedCount)) return null;
  return { ...doc, deliveryMeta: { ...doc.deliveryMeta, reviewRequired: true, reviewReason: "DELIVERY_FAILED", finalFailureAt: at,
    retryable: { ...doc.deliveryMeta?.retryable, ...closing } } };
}

/** 닫힌 세션의 고객 안내. 최종 실패(S16)는 환불 안내, 다시 시도 보류(R7)는 다시 시도 안내, 그 밖의 옛 닫힘은 기존 문구를 유지한다. */
function codexFailurePayload(doc) {
  if (doc?.deliveryMeta?.reviewReason === CODEX_RETRY_REASON) {
    const retry = codexRetryState(doc);
    // 창이 지났는데 크론이 아직 닫지 않았으면 환불 안내로 보인다(곧 정산된다).
    return retry ? { reason: CODEX_RETRY_REASON, message: MESSAGES.retryAvailable, retry }
      : { reason: CODEX_FAILED_REFUNDED_REASON, message: MESSAGES.generationFailedRefunded };
  }
  if (doc?.deliveryMeta?.reviewReason === "DELIVERY_FAILED") return { reason: CODEX_FAILED_REFUNDED_REASON, message: MESSAGES.generationFailedRefunded };
  return { reason: "GENERATION_BUDGET_EXCEEDED", message: "구매한 회차와 저장된 장은 보존되어 있습니다. 이어쓰기 상태의 확인이 필요합니다." };
}

function publicSession(doc) {
  const modeDef = resolveMode(doc?.mode);
  const expected = expectedChapters(doc);
  const saved = savedChapterRows(doc, expected);
  // 🔴 "1장부터 끊기지 않는 앞 구간"만 내보내면 2장이 막힌 책은 3장 이후가 저장돼도 사라진다
  //    (2026-09-19 장애의 원인 B). 검증·저장된 장은 중간에 구멍이 있어도 전부 order 순으로
  //    내보낸다 — 목차·탭은 outline 이 채우므로 희소 목록이 안전하다.
  // 완료 세션은 저장된 본문을 그대로 쓴다: 옛 계약으로 전달된 책을 지금의 하한으로 잘라내지 않는다.
  // 🔴 S16 (2026-11-19): 완료 전에는 본문을 싣지 않는다 — 진행 수·상태·장 id 만. 전체가 완성돼야 한 번에 전달한다.
  //    예외는 S16 이전 규칙으로 부분 전달된 채 닫힌(환불 없는) 옛 책뿐이다: 이미 받은 장을 거둬들이지 않는다.
  const done = doc?.status === "completed";
  const legacyPartial = isLegacyPartialCodex(doc);
  const chapters = (done ? (doc?.chapters || []) : legacyPartial ? [...saved.values()] : [])
    .slice()
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0))
    .map(({ id, order, symbol, title, body, content, chars, ok }) => ({ id, order, symbol, title, body, content, chars, ok }));
  const retryAfterMs = Math.max(0, new Date(doc?.deliveryMeta?.nextAttemptAt || 0).getTime() - Date.now());
  const attempts = doc?.deliveryMeta?.attempts || {};
  const errors = doc?.deliveryMeta?.errors || {};
  const readyIds = new Set(done ? chapters.map(row => row.id) : saved.keys());
  const { pending, actionable, exhausted: blocked } = splitPendingChapters(expected, readyIds, attempts, saved);
  // 락이 살아 있는 동안에만 저장된 step 을 믿는다. 끊긴 웨이브의 낡은 단계가 남지 않는다.
  const lockAlive = new Date(doc?.generationProgress?.lockedAt || 0).getTime() > Date.now() - BATCH_LOCK_TTL_MS;
  const storedStep = clean(doc?.generationProgress?.step);
  const writingIds = new Set(lockAlive ? actionable.slice(0, CHAPTER_BATCH_SIZE).map(spec => spec.id) : []);
  // K = 검증·저장된 고유 장 수, F = 최종 확정까지 끝난 경우에만 1. 재시도·호출 시작은 K 에 넣지 않는다.
  const validated = readyIds.size;
  const finalized = done ? 1 : 0;
  const step = done ? "complete"
    : doc?.deliveryMeta?.reviewRequired ? "failed"
    : lockAlive && CODEX_STEPS.includes(storedStep) ? storedStep
    : !pending.length ? "finalizing"
    : !actionable.length ? "failed"
    : Object.keys(errors).length ? "retrying"
    : "pending";
  const current = actionable[0] || null;
  return {
    ok: true,
    sessionId: clean(doc?.id),
    status: clean(doc?.status) || "generating",
    accessType: clean(doc?.accessType),
    mode: modeDef.mode,
    featureKey: modeDef.featureKey,
    label: modeDef.title,
    chapterPlanVersion: Number(doc?.deliveryMeta?.chapterPlanVersion) === 2 ? 2 : 1,
    narrator: MASTER_LOVE_CODEX_META.narrator,
    birthInfo: doc?.birthInfo || null,
    partnerInfo: doc?.partnerInfo || null,
    prologueChoice: clean(doc?.prologueChoice),
    consultation: doc?.consultation ? { ...doc.consultation, records: undefined } : null,
    sajuResult: doc?.sajuResult || null,
    ziweiChart: doc?.ziweiChart || null,
    partnerSajuResult: doc?.partnerSajuResult || null,
    partnerZiweiChart: doc?.partnerZiweiChart || null,
    compatibility: doc?.compatibility || null,
    chapters,
    generationProgress: {
      completed: validated, readable: chapters.length, total: expected.length,
      validated, finalized,
      // 전 장이 저장돼도 완료 확정(F) 전에는 100% 가 되지 않는다. N+1 의 마지막 1 이 그 확정 몫이다.
      percent: done ? 100 : Math.floor((100 * (validated + finalized)) / (expected.length + 1)),
      step,
      currentChapter: current ? { id: current.id, order: current.order, symbol: current.symbol, title: current.title } : null,
      blockedChapterIds: blocked.map(spec => spec.id),
    },
    // 목차·탭이 참조하는 전 장 목록. 본문은 state:"ready" 인 장만 chapters 에 있다.
    // 🔴 오류 코드·본문은 싣지 않는다(고객 화면에 내부 진단값을 노출하지 않는다).
    outline: expected.map(spec => ({
      id: spec.id, order: spec.order, symbol: spec.symbol, title: spec.title,
      state: readyIds.has(spec.id) ? "ready"
        : blocked.includes(spec) ? "blocked"
        : writingIds.has(spec.id) ? "writing"
        : errors[spec.id] ? "retrying"
        : "pending",
    })),
    retryAfterMs,
    retryable: doc?.deliveryMeta?.reviewRequired ? false : true,
    ...(doc?.deliveryMeta?.reviewRequired ? codexFailurePayload(doc) : {}),
    loveDna: done || legacyPartial ? doc?.loveDna || null : null,
    totalChapters: expected.length,
    totalCharCount: done || legacyPartial ? Number(doc?.totalCharCount || 0) : 0,
    createdAt: doc?.createdAt || null,
    updatedAt: doc?.updatedAt || null,
  };
}

// ─── 핸들러 ──────────────────────────────────────────────────────────────────

async function sessionWithAccessToken(env, doc, nativeAccess = null) {
  // Recheck after generation too: a cancellation may arrive while the LLM is running.
  const current = await recoverCodexSession({ userId: doc.userId, sessionId: doc.id, verifyNative:nativeAccess?.verify, nativeOnly:Boolean(nativeAccess) });
  if (!current || current.denied) return paymentVerifyFailed();
  doc = current.session;
  if(nativeAccess)return json({...publicSession(doc),done:doc.status==="completed"},{status:doc.status==="completed"?200:202});
  await syncCodexExecution(doc);
  return json({
    ...publicSession(doc),
    done: doc.status === "completed",
    accessToken: await createAccessToken(env, {
      userId: doc.userId, accessType: doc.accessType, sessionId: doc.id,
    }, sessionMode(doc)),
  }, { status: doc.status === "completed" ? 200 : 202 });
}

export async function syncCodexExecution(doc) {
  if(doc.deliveryMeta?.tossIntentId){
    if(doc.status==="completed"&&doc.deliveryMeta.executionSyncPending)await MasterLoveCodexSession.updateOne({id:doc.id,userId:doc.userId,"deliveryMeta.tossIntentId":doc.deliveryMeta.tossIntentId},{$set:{"deliveryMeta.executionSyncPending":false}});
    return true;
  }
  const saved = await PaidExecutionRecord.updateOne({
      userId: String(doc.userId), featureId: resolveMode(doc.mode).featureKey, requestId: doc.billingRequestId || doc.idempotencyKey,
    status: { $in: ["paid_pending_generation", "generating", "generation_failed", "completed"] },
  }, { $set: {
    resultId: doc.id, status: doc.status === "completed" ? "completed" : doc.status === "generation_failed" ? "generation_failed" : "generating",
    error: doc.deliveryMeta?.reviewRequired ? { code: ["DELIVERY_FAILED", CODEX_RETRY_REASON].includes(doc.deliveryMeta.reviewReason) ? doc.deliveryMeta.reviewReason : "GENERATION_BUDGET_EXCEEDED", chapterIds: doc.deliveryMeta.exhaustedChapterIds } : null,
    ...(doc.status === "completed" ? { completedAt: doc.updatedAt, consumedAt: doc.updatedAt } : {}),
  } }).catch(error => console.warn("[master-love-codex] usage record", clean(error?.message, 120)));
  if (saved?.matchedCount && doc.status === "completed" && doc.deliveryMeta?.executionSyncPending) {
    await MasterLoveCodexSession.updateOne({ id: doc.id, userId: doc.userId, status: "completed" }, {
      $set: { "deliveryMeta.executionSyncPending": false },
    }).catch(() => {});
  }
  return Boolean(saved?.matchedCount);
}

function handlePlan(request) {
  const mode = clean(new URL(request.url).searchParams.get("mode"));
  const plan = mode === "compat" ? getMasterLoveCodexCompatPlan() : getMasterLoveCodexPlan();
  return json({ ok: true, mode: resolveMode(mode).mode, plan });
}

/**
 * consumePassForFeature 가 이번 호출에서 실제로 monthlySpendCoin 을 새로 깎았을 때만
 * 되돌릴 정보를 만든다 — 재생(replayed)이거나 예산을 못 세는 상태(budgetApplies 없음)면
 * 애초에 차감이 없었으므로 undefined 를 돌려준다(환불 대상 아님).
 */
function passRefundFor(consumed, cost) {
  if (!consumed?.covered || consumed.replayed || !consumed.coverage?.budgetApplies || !(cost > 0)) return undefined;
  return { cycleKey: consumed.coverage.cycleKey, cost };
}

async function handleEnsureAccess(request, env) {
  const body = await readJson(request);
  const idempotencyKey = clean(body?.idempotencyKey || body?.requestId, 120) || sha256(String(Date.now()));
  const normalized = normalizeInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);

  try {
    buildCharts(normalized, new Date(), env);
  } catch (_) {
    return json({ ok: false, reason: "CALCULATION_FAILED", message: MESSAGES.calculationFailed }, { status: 422 });
  }

  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();

  await registerPreparedGgulDelivery(env, { service: 'master-love-codex', userId: auth.userId, featureKey: resolveMode(normalized.mode).featureKey, requestId: idempotencyKey, inputHash: normalized.inputHash, body });
  const pricing = getPricing(normalized.mode);
  const grant = async (accessType, passRefund) => json({
    ok: true,
    accessType,
    mode: normalized.mode,
    accessToken: await createAccessToken(
      env,
      { userId: auth.userId, accessType, idempotencyKey, inputHash: normalized.inputHash, ...(passRefund ? { passRefund } : {}) },
      normalized.mode,
    ),
  });

  if (isAdmin(auth)) return grant("admin");

  await connectDb(env);
  const user = await withMongoRetry(env, () => loadBillingUser(auth.userId));
  if (clean(user?.role).toLowerCase() === "admin") return grant("admin");
  if (await hasConsumedPassFeature(user, resolveMode(normalized.mode).featureKey, idempotencyKey)) return grant("pass");

  // 이용권 선검사 — 커버되면 결제창 없이 무료 통과한다.
  // canUseByPass(건당 상한)만 보면 상담 포함횟수(family 10회·vvip 3회)와 월 누적 한도를 우회할
  // 수 있어 두 검사를 나란히 돌린다(worker/lib/nakshatra-paid-access.js 의 같은 패턴 참고).
  {
    const canonicalEntitlement = resolveCanonicalEntitlement(user || {});
    const premiumQuota = resolvePremiumQuota(user?.profileSubscription || {}, canonicalEntitlement, pricing.coinPrice);
    // premiumQuota.eligible 인 건은 canUseByPass(건당 상한)를 통과 못해도 커버 대상이다 — VVIP는
    // 건당 상한(10,000원)이 상담 포함횟수 기준가(300코인=30,000원)보다 낮다. cycleKey를 못 구해도
    // (만료일 없음) 열어 둬야 하므로 applies가 아니라 eligible을 쓴다(profile-limits.js 참고).
    if (canUseByPass(normalizeHoneyPassEntitlement(user || {}), pricing.coinPrice) || premiumQuota.eligible) {
      // 🔴 예전에는 resolveMonthlySpendQuota 로 초과 여부를 읽기만 하고 grant("pass") 했다.
      //    이 경로는 monthlySpendCoin 을 증가시키는 곳이 아니므로 그 값이 영원히 0 이었고,
      //    한도에 도달하는 것 자체가 불가능했다. 이제 정본으로 판정하고 **실제로 차감**한다.
      //    차감 성공 후에만 통과시킨다 — 차감 실패는 결제 인계다.
      const consumed = !(premiumQuota.applies && premiumQuota.exhausted)
        ? await consumePassForFeature({
          user,
          entitlement: canonicalEntitlement,
          userId: auth.userId,
          featureKey: resolveMode(normalized.mode).featureKey,
          requestId: idempotencyKey,
          coinCost: pricing.coinPrice,
        })
        : null;
      // 🔴 차감이 된 건만 이용권으로 연다. 정본이 이용권을 못 보면(예전 "" 코드) 결제로 인계한다.
      if (consumed?.covered) {
        return grant("pass", passRefundFor(consumed, pricing.coinPrice));
      }
    }
  }

  return paymentRequired(pricing, idempotencyKey);
}

/** 이 요청의 모드가 궁합인지 — 세션 문서/정규화 결과 어느 쪽에서든 같은 기준으로 읽는다. */
function sessionMode(doc) {
  return resolveMode(asObject(doc).mode).mode;
}

async function resolveStartAccess(request, env, auth, body, normalized, idempotencyKey, requireExisting = false) {
  const token = clean(asObject(body).accessToken || request.headers.get("x-master-love-codex-token"));
  if (token) {
    try {
      const payload = await verifyAccessToken(env, token);
      if (clean(payload.userId) === clean(auth.userId)
        && clean(payload.idempotencyKey) === idempotencyKey
        && clean(payload.inputHash) === normalized.inputHash
        // 🔴 모드(=featureKey)가 다르면 거부한다. 개인판 토큰으로 궁합을 생성할 수 없다.
        && tokenMatchesMode(payload, normalized.mode)
        && ["admin", "pass"].includes(clean(payload.accessType))) {
        return { ok: true, accessType: clean(payload.accessType), paymentId: "", billingRequestId: idempotencyKey, passRefund: payload.passRefund || null };
      }
    } catch (_) { /* fall through */ }
  }
  if (isAdmin(auth)) return { ok: true, accessType: "admin", paymentId: "", billingRequestId: idempotencyKey };

  await connectDb(env);
  const evidence = await findBillingEvidence({
    env,
    userId: auth.userId,
    idempotencyKey,
    body,
    // 궁합판 결제는 `master-love-codex-compat` 로 기록된다 — 이 요청의 모드 키로 찾아야 한다.
    featureKey: resolveMode(normalized.mode).featureKey,
  });
  if (evidence?.ok) return evidence;

  const user = await withMongoRetry(env, () => loadBillingUser(auth.userId));
  if (clean(user?.role).toLowerCase() === "admin") return { ok: true, accessType: "admin", paymentId: "", billingRequestId: idempotencyKey };
  if (await hasConsumedPassFeature(user, resolveMode(normalized.mode).featureKey, idempotencyKey)) {
    return { ok: true, accessType: "pass", paymentId: "", billingRequestId: idempotencyKey };
  }
  if (requireExisting) return { ok: false };
  const startCoinCost = getPricing(normalized.mode).coinPrice;
  {
    const canonicalEntitlement = resolveCanonicalEntitlement(user || {});
    const premiumQuota = resolvePremiumQuota(user?.profileSubscription || {}, canonicalEntitlement, startCoinCost);
    // premiumQuota.eligible 인 건은 canUseByPass(건당 상한)를 통과 못해도 커버 대상이다 — VVIP는
    // 건당 상한(10,000원)이 상담 포함횟수 기준가(300코인=30,000원)보다 낮다. cycleKey를 못 구해도
    // (만료일 없음) 열어 둬야 하므로 applies가 아니라 eligible을 쓴다(profile-limits.js 참고).
    if (canUseByPass(normalizeHoneyPassEntitlement(user || {}), startCoinCost) || premiumQuota.eligible) {
      // 위 resolveBillingDecision 과 같은 2단계다. 🔴 마커가 (featureKey, idempotencyKey) 로
      // 같으므로, /decision 에서 이미 차감된 건이 /start 에서 다시 깎이지 않는다.
      const consumed = !(premiumQuota.applies && premiumQuota.exhausted)
        ? await consumePassForFeature({
          user,
          entitlement: canonicalEntitlement,
          userId: auth.userId,
          featureKey: resolveMode(normalized.mode).featureKey,
          requestId: idempotencyKey,
          coinCost: startCoinCost,
        })
        : null;
      if (consumed?.covered) {
        return { ok: true, accessType: "pass", paymentId: "", billingRequestId: idempotencyKey, passRefund: passRefundFor(consumed, startCoinCost) || null };
      }
    }
  }
  return { ok: false };
}

async function handleStart(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  return startCodexSession(request, env, auth, await readJson(request));
}

// Only authenticated HTTP and trusted, encrypted paid-order recovery call this core.
async function loadCodexHistory(env,args) {
  return (await import("../lib/life-calibration-compute.js")).loadSelfLifeCalibration(env,args);
}

export async function startCodexSession(request, env, auth, body, nativeAccess = null, requireExisting = false) {
  const idempotencyKey = clean(body?.idempotencyKey || body?.requestId, 120) || sha256(String(Date.now()));
  const normalized = normalizeInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);

  if (!nativeAccess) await assertPreparedGgulInput(env, { service: 'master-love-codex', userId: auth.userId, featureKey: resolveMode(normalized.mode).featureKey, requestId: idempotencyKey, inputHash: normalized.inputHash });
  await connectDb(env);
  const recovered = await recoverCodexSession({
    userId: auth.userId, requestId: idempotencyKey,
    inputHash: normalized.inputHash, mode: normalized.mode, verifyNative:nativeAccess?.verify, nativeOnly:Boolean(nativeAccess),
  });
  if (recovered?.denied) return json({ ok: false, reason: recovered.reason, message: "구매한 회차의 입력 또는 구매 상태를 확인해 주세요." }, { status: 409 });
  if (recovered?.session) return sessionWithAccessToken(env, recovered.session,nativeAccess);

  let charts, consultation;
  try {
    const now = new Date();
    charts = buildCharts(normalized, now, env);
    consultation = buildCodexConsultation(normalized.consultation, normalized.mode, charts, normalized.birthInfo, normalized.partnerInfo, now);
  } catch (_) {
    return json({ ok: false, reason: "CALCULATION_FAILED", message: MESSAGES.calculationFailed }, { status: 422 });
  }

  if(nativeAccess)await nativeAccess.verify();
  const access = nativeAccess?.access || await resolveStartAccess(request, env, auth, body, normalized, idempotencyKey, requireExisting);
  if (!access.ok) return paymentVerifyFailed();

  if (access.paymentId) {
    const funded = await recoverCodexSession({ userId: auth.userId, paymentId: access.paymentId,
      accessType: access.accessType, inputHash: normalized.inputHash, mode: normalized.mode, verifyNative:nativeAccess?.verify, nativeOnly:Boolean(nativeAccess) });
    if (funded?.denied) return json({ ok: false, reason: funded.reason, message: "구매한 회차와 입력이 일치하지 않습니다." }, { status: 409 });
    if (funded?.session) return sessionWithAccessToken(env, funded.session,nativeAccess);
  }

  // Mongo's built-in _id uniqueness also protects deployments where optional indexes lag.
  // A new browser request key must not turn the same payment into another analysis.
  const sessionIdentity = sha256(JSON.stringify([clean(auth.userId), normalized.mode,
    access.accessType, access.paymentId || idempotencyKey]));
  const sessionId = `mlc-${sessionIdentity}`;
  const historyProfileId = clean(body.historyProfileId, 80);
  const historyQuestion = consultation?.questions?.[0];
  const lifePin = !nativeAccess && normalized.mode === "solo" && historyQuestion && historyProfileId && env?.LIFE_CALIBRATION_V1
    ? await pinConsultationHistory(env,"love-codex",auth.userId,historyProfileId,loadCodexHistory) : undefined;
  const locale = resolveAiLocaleFromRequest(request, body);
  const traitPacks = codexSessionTraitPacks(env, { mode: normalized.mode, charts, birthInfo: normalized.birthInfo, partnerInfo: normalized.partnerInfo, locale });
  const traitLines = traitPacks ? {} : codexSessionTraitLines(env, { saju: charts.saju, partnerSaju: charts.partnerSaju, locale });
  const answerVoice = traitPacks ? TRAIT_PACK_VOICE : selectAnswerVoice(env);
  const doc = await MasterLoveCodexSession.findOneAndUpdate({
    _id: new mongoose.Types.ObjectId(sessionIdentity.slice(0, 24)),
  }, { $setOnInsert: {
    id: sessionId,
    userId: clean(auth.userId),
    mode: normalized.mode,
    birthInfo: normalized.birthInfo,
    partnerInfo: normalized.partnerInfo,
    prologueChoice: normalized.prologueChoice,
    consultation,
    consultationHash: consultation ? sha256(JSON.stringify(consultation)) : "",
    sajuResult: charts.saju,
    ziweiChart: charts.ziweiChart,
    partnerSajuResult: charts.partnerSaju,
    partnerZiweiChart: charts.partnerZiweiChart,
    compatibility: charts.compatibility,
    chapters: [],
    accessType: clean(access.accessType) || "paid",
    paymentId: clean(access.paymentId, 160),
    billingRequestId: clean(access.billingRequestId, 180),
    idempotencyKey,
    inputHash: normalized.inputHash,
    status: "generating",
    // 🔴 구매 시점의 장 구성을 세션에 **1회** 고정한다($setOnInsert 이므로 재요청이 덮지 않는다).
    //    이후 상품 구성이 바뀌어도 진행 중인 이 책의 기대 장 수·순서는 변하지 않는다.
    deliveryMeta: { ...(nativeAccess?{tossIntentId:nativeAccess.id,tossInputHash:nativeAccess.inputHash}:{}), locale, ...(answerVoice ? { answerVoice } : {}),
      // 묶음을 만든 세션만 2판이다. 만들지 못했으면 1판 방식 그대로 시작한다.
      ...(traitPacks ? { traitFirst: TRAIT_FIRST_META_V2, traitPacks } : selectTraitFirst(env) ? { traitFirst: TRAIT_FIRST_META } : {}),
      ...(Object.keys(traitLines).length ? { traitLines } : {}),
      // 신살 블록 핀(개인판만). 생성·재시도·재개는 shinsalFactsPinned 로 읽는다. 키 없는 옛 세션은 플래그를 켜도 꺼진 채다.
      ...(lifePin ? { ...lifePin, historyProfileId, historyChapterOrder:historyQuestion.chapterOrder } : {}),
      ...(normalized.mode === "solo" && selectShinsalFacts(env, "love-codex") ? { shinsalFacts: selectShinsalFacts(env, "love-codex") } : {}),
      chapterPlanVersion: CODEX_CHAPTER_PLAN_VERSION,
      manifest: { mode: normalized.mode, chapterIds: codexChaptersForPlan(normalized.mode, CODEX_CHAPTER_PLAN_VERSION).map(spec => spec.id),
        version: resolveMode(normalized.mode).cacheKeyExtra } },
    passRefund: access.passRefund || null,
  } }, { upsert: true, new: true }).lean().catch(() => { throw resultStorageUnavailable(sessionId); });

  if (!doc) throw resultStorageUnavailable(sessionId);
  const confirmed = await MasterLoveCodexSession.findOne({ id: sessionId, userId: clean(auth.userId) }).lean().catch(() => { throw resultStorageUnavailable(sessionId); });
  if (!confirmed || confirmed.inputHash !== doc.inputHash) throw resultStorageUnavailable(sessionId);

  if (doc.inputHash !== normalized.inputHash || sessionMode(doc) !== normalized.mode) {
    return json({ ok: false, reason: "PURCHASE_RUN_MISMATCH", message: "구매한 회차와 입력이 일치하지 않습니다." }, { status: 409 });
  }

  await deferStoredGgulDelivery(env, 'master-love-codex', auth.userId, sessionId, access.accessType);
  if(nativeAccess)return sessionWithAccessToken(env,confirmed,nativeAccess);
  return json({
    ...publicSession(doc.toObject ? doc.toObject() : doc),
    accessToken: await createAccessToken(
      env,
      { userId: auth.userId, accessType: clean(access.accessType), sessionId },
      normalized.mode,
    ),
  });
}

/**
 * 배치 락 확보 — 병렬 요청이 같은 구간을 중복 생성하지 않게 한다.
 *
 * 🔴 크론 회수 태스크(worker/lib/master-love-codex-recovery-task.js)도 **이 함수를 그대로**
 *    부른다. 필터에 status 조건이 들어 있어 완료 세션을 되살리지 않는 것이 여기서 보장된다 —
 *    태스크 쪽에 락 쿼리를 다시 쓰면 그 보장이 둘로 갈라진다.
 */
export async function acquireBatchLock(sessionId, userId) {
  const now = Date.now();
  const lockToken = `${now.toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const updated = await MasterLoveCodexSession.findOneAndUpdate(
    {
      id: sessionId,
      userId,
      status: { $in: ["generating", "delivery_pending", "generation_failed"] },
      "deliveryMeta.reviewRequired": { $ne: true },
      "passRefund.refundedAt": { $exists: false },
      "billingRefund.refundedAt": { $exists: false },
      $and: [{ $or: [{ "deliveryMeta.nextAttemptAt": { $exists: false } }, { "deliveryMeta.nextAttemptAt": null },
        { "deliveryMeta.nextAttemptAt": { $lte: new Date(now) } }] }],
      $or: [
        { "generationProgress.lockedAt": { $exists: false } },
        { "generationProgress.lockedAt": null },
        { "generationProgress.lockedAt": { $lt: new Date(now - BATCH_LOCK_TTL_MS) } },
      ],
    },
    // Legacy sessions store generationProgress:null. A dotted $set cannot create
    // a child of null (Mongo code 28), so initialize the lock object atomically.
    // step 은 락이 살아 있는 동안만 유효하다(publicSession 이 TTL 로 검증한다).
    { $set: { status: "generating", generationProgress: { lockedAt: new Date(now), lockToken, step: "writing" } } },
    { new: true },
  ).lean();
  return updated ? { ok: true, lockToken, doc: updated } : { ok: false };
}

/**
 * 이용권으로 차감된 몫을 최종 실패 때 되돌린다. S16 (2026-11-19): 저장된 장이 있어도 되돌린다 — 부분 전달은 없다.
 * refundedAt 마커와 refundId(`master-love-codex:<세션>`)로 재시도 시 이중 환불을 막는다.
 * 반환: { refunded } | { skipped } (되돌릴 몫 없음) | { error } (다음 크론이 다시 시도).
 */
async function refundSessionPassIfNeeded(sessionId, userId, doc, dependencies = {}) {
  const refund = doc?.passRefund;
  if (refund?.refundedAt) return { refunded: true, idempotent: true };
  // 차감 증빙 (기능, requestId): 실어 보내야 증빙에 환불 표시가 남아 다른 환불 경로와 겹치지 않는다.
  const sourceFeatureKey = resolveMode(doc?.mode).featureKey;
  const sourceRequestId = clean(doc?.billingRequestId || doc?.idempotencyKey, 180);
  if (!refund) {
    // 결제 화면(pass-check)이 미리 차감한 이용권은 세션에 passRefund 가 없다 — 증빙으로 되돌린다.
    if (!sourceRequestId || doc?.deliveryMeta?.tossIntentId) return { refunded: false, skipped: true };
    const evidenceFn = dependencies.refundPassUseEvidence || refundPassUseEvidence;
    try {
      const result = await evidenceFn({ userId, featureKey: sourceFeatureKey, requestId: sourceRequestId, refundId: `master-love-codex:${sessionId}` });
      return result?.refunded ? { refunded: true } : { refunded: false, skipped: true };
    } catch (error) {
      console.error("[master-love-codex] pass evidence refund", clean(error?.message, 300));
      return { refunded: false, error: true };
    }
  }
  const refundFn = dependencies.refundPassCoverage || refundPassCoverage;
  const SessionModel = dependencies.MasterLoveCodexSession || MasterLoveCodexSession;
  try {
    const result = await refundFn({ userId, cycleKey: refund.cycleKey, cost: refund.cost, refundId: `master-love-codex:${sessionId}`,
      ...(sourceRequestId ? { sourceFeatureKey, sourceRequestId } : {}) });
    if (!result?.refunded) return { refunded: false, skipped: true };
    await SessionModel.updateOne(
      { id: sessionId, userId, "passRefund.refundedAt": { $exists: false } },
      { $set: { "passRefund.refundedAt": new Date() } },
    ).catch(() => {});
    return { refunded: true };
  } catch (error) {
    console.error("[master-love-codex] pass refund", clean(error?.message, 300));
    return { refunded: false, error: true };
  }
}

/**
 * 최종 실패(generation_failed)로 확정된 세션의 결제 수단(코인·월정석·카드)을 되돌린다.
 *
 * 🔴 새 환불기를 만들지 않는다. worker/lib/service-execution-task.js 의 정본 3종을 그대로 부른다.
 *    그 함수들이 남기는 멱등 마커(metadata.refundedForServiceExecution 등)를 이 라우트의
 *    findBillingEvidence 가 이미 배제하고 있어서, 환급된 결제로는 /start 가 다시 열리지 않는다.
 * 🔴 execution 인자는 ServiceExecutionTransaction 문서가 아니라 필드 가방이다. 코덱스 세션에서
 *    같은 모양을 만들어 넘긴다 — executionId 는 세션 id 라 재시도해도 같은 환급 sourceId 로 수렴한다.
 * 🔴 S16 (2026-11-19): 부분 전달(PARTIAL_DELIVERY)·재시도 창(RETRY_WINDOW_OPEN) 건너뛰기를 없앴다.
 *    이 함수는 settleCodexFinalFailure 가 generation_failed 를 저장한 뒤에만 부른다 — 그 전에는 복구가 계속된다.
 */
async function refundSessionBillingIfNeeded(env, sessionId, userId, doc, dependencies = {}) {
  if (doc?.deliveryMeta?.tossIntentId) return { refunded: false, adminReviewRequired: true };
  if (doc?.billingRefund?.refundedAt) return { refunded: true, idempotent: true };
  const accessType = clean(doc?.accessType);
  if (accessType === "pass" || accessType === "admin") return { refunded: false, skipped: true, reason: "NOT_BILLED" };

  const modeDef = resolveMode(doc?.mode);
  const featureKey = modeDef.featureKey;
  const paymentId = clean(doc?.paymentId, 160);
  const cost = getPricing(modeDef.mode).coinPrice;
  const reason = `${modeDef.title} 생성 실패 — 자동 환급`;
  // service-execution-task 의 환불기들이 읽는 필드 가방. 세션이 가진 식별자를 전부 실어 준다.
  const execution = {
    userId, featureKey, serviceId: featureKey,
    sessionId, jobId: sessionId,
    paymentId, merchantUid: paymentId,
    idempotencyKey: clean(doc?.idempotencyKey, 180),
    sourceTransactionId: clean(doc?.billingRequestId, 180),
    metadata: {
      sessionId,
      requestId: clean(doc?.billingRequestId, 180),
      ledgerId: paymentId,
      idempotencyKey: clean(doc?.idempotencyKey, 180),
    },
  };
  const common = { userId, featureKey, executionId: sessionId, requestId: execution.sourceTransactionId, reason, execution };

  const coinFn = dependencies.runCoinRefund || runCoinRefund;
  const monthlyFn = dependencies.runMonthlyCreditRefund || runMonthlyCreditRefund;
  const cancelFn = dependencies.runPaymentCancel || runPaymentCancel;
  const SessionModel = dependencies.MasterLoveCodexSession || MasterLoveCodexSession;

  // 갈래마다 해당 없는 것은 스스로 skip 한다(코인 갈래는 paymentId 가 PointHistory _id 가
  // 아니면 빠지고, 카드 갈래는 Payment 문서가 없으면 빠진다). 순서는 결제 축의 정본
  // 오케스트레이터(service-execution-task.js)와 같다.
  const outcome = { coin: null, monthlyCredit: null, payment: null };
  try {
    if (accessType !== "monthly_credit" && accessType !== "membership_credit") {
      outcome.coin = await coinFn({ env, ...common, cost, sourceTransactionId: paymentId });
    }
    if (!outcome.coin?.refunded && !outcome.coin?.adminReviewRequired) {
      outcome.monthlyCredit = await monthlyFn({ env, ...common, sourceTransactionId: paymentId });
    }
    if (!outcome.coin?.refunded && !outcome.monthlyCredit?.refunded && !outcome.coin?.adminReviewRequired && !outcome.monthlyCredit?.adminReviewRequired) {
      outcome.payment = await cancelFn(env, { paymentId, merchantUid: paymentId }, reason, execution);
    }
  } catch (error) {
    console.error("[master-love-codex] billing refund", sessionId, clean(error?.message, 300));
    return { refunded: false, error: true };
  }

  if (Object.values(outcome).some(result => result?.adminReviewRequired)) {
    return { refunded: false, adminReviewRequired: true, outcome };
  }
  const refunded = Boolean(outcome.coin?.refunded || outcome.monthlyCredit?.refunded || outcome.payment?.cancelled);
  if (!refunded) return { refunded: false, skipped: true, outcome };

  const method = outcome.coin?.refunded ? "coin" : outcome.monthlyCredit?.refunded ? "monthly_credit" : "payment";
  try {
    await SessionModel.updateOne(
      { id: sessionId, userId, "billingRefund.refundedAt": { $exists: false } },
      { $set: { billingRefund: { refundedAt: new Date(), method, amount: cost, reason } } },
    );
  } catch {
    return { refunded: false, adminReviewRequired: true, reason: "REFUND_SESSION_MARKER_UNCONFIRMED", outcome };
  }
  console.warn("[master-love-codex] billing refunded", { sessionId, method });
  return { refunded: true, method };
}

/**
 * 최종 실패 세션의 환불을 (다시) 정산한다. 이용권 → 결제 수단 순서, 각 환불기의 멱등 마커가 이중 환불을 막는다.
 * 전부 끝나면 deliveryMeta.refundSettledAt 을 남겨 크론이 더 이상 줍지 않는다. 사람 확인이 필요한 결제(토스 앱 등)는
 * refundAdminReviewAt 을 남기고 경보 로그만 쓴다. 본문·결제 ID 는 로그에 남기지 않는다.
 */
export async function retryCodexFinalRefund(env, doc, dependencies = {}) {
  if (!doc?.id || !doc.userId) return { refundStatus: "pending" };
  if (doc.deliveryMeta?.refundSettledAt) return { refundStatus: "settled", idempotent: true };
  const sessionId = clean(doc.id, 120);
  const userId = clean(doc.userId);
  const SessionModel = dependencies.MasterLoveCodexSession || MasterLoveCodexSession;
  const pass = await refundSessionPassIfNeeded(sessionId, userId, doc, dependencies);
  const billing = await refundSessionBillingIfNeeded(env, sessionId, userId, doc, dependencies);
  const owner = { id: sessionId, userId, status: "generation_failed" };
  let refundStatus = "pending";
  if (pass?.error || billing?.error) refundStatus = "pending";
  else if (billing?.adminReviewRequired) {
    refundStatus = "admin_review";
    await SessionModel.updateOne({ ...owner, "deliveryMeta.refundAdminReviewAt": { $exists: false } },
      { $set: { "deliveryMeta.refundAdminReviewAt": new Date() } }).catch(() => {});
    console.warn("[master-love-codex] final failure refund needs admin review", { sessionId });
  } else {
    refundStatus = "settled";
    await SessionModel.updateOne({ ...owner, "deliveryMeta.refundSettledAt": { $exists: false } },
      { $set: { "deliveryMeta.refundSettledAt": new Date() } }).catch(() => { refundStatus = "pending"; });
  }
  await Promise.resolve((dependencies.syncCodexExecution || syncCodexExecution)(doc)).catch(() => {});
  return { refundStatus, pass, billing };
}

/**
 * S16 (2026-11-19) 최종 실패 확정: 장을 상한까지 다시 써도 못 채웠거나(웨이브) 복구가 진전 없이 멈췄을 때(크론 정체 감시).
 * generation_failed 로 닫고 기존 환불 경로를 한 번 돌린다(멱등 마커로 최대 1회). 저장된 장은 DB 에 남지만 고객에게는 내보내지 않는다.
 * filter 는 호출자가 쥔 락 조건이다 — 그 사이 완료·진전이 있으면 저장이 맞지 않아 확정하지 않는다.
 */
export async function settleCodexFinalFailure(env, { sessionId, userId, filter, doc, reason = "SERVICE_GENERATION_FAILED", exhaustedChapterIds = [], dependencies = {} }) {
  const at = new Date();
  // R7: 창 안의 웹 결제는 환불 대신 다시 시도 보류. 같은 락 조건으로 저장하고 환불기는 부르지 않는다.
  const holdAt = codexRetryHoldAt(doc, at.getTime());
  if (holdAt) {
    const kept = doc?.deliveryMeta?.retryable || {};
    const retryable = { ...kept, since: kept.since || at, refundAt: holdAt, code: clean(reason, 80),
      exhaustedChapterIds: exhaustedChapterIds.map(id => clean(id, 80)), reopens: Number(kept.reopens || 0) };
    const session = await saveCodexDelivery({ ...filter, status: { $ne: "completed" } }, {
      status: "generation_failed",
      deliveryMeta: { ...doc?.deliveryMeta, reviewRequired: true, reviewReason: CODEX_RETRY_REASON, finalFailureAt: at,
        finalFailureReason: clean(reason, 80), exhaustedChapterIds: exhaustedChapterIds.map(id => clean(id, 80)), nextAttemptAt: null,
        deliveryWatch: null, retryable },
      generationError: { code: clean(reason, 80), message: "retry available", at },
      generationProgress: { ...doc?.generationProgress, step: "failed", lockedAt: null, lockToken: "" },
    }, sessionId);
    await Promise.resolve((dependencies.syncCodexExecution || syncCodexExecution)(session)).catch(() => {});
    console.warn("[master-love-codex] final failure held for retry", { sessionId, reason: clean(reason, 80) });
    return { session, refundStatus: "held", held: true, retry: codexRetryState(session, at.getTime()) };
  }
  const session = await saveCodexDelivery({ ...filter, status: { $ne: "completed" } }, {
    status: "generation_failed",
    deliveryMeta: { ...doc?.deliveryMeta, reviewRequired: true, reviewReason: "DELIVERY_FAILED", finalFailureAt: at,
      finalFailureReason: clean(reason, 80), exhaustedChapterIds: exhaustedChapterIds.map(id => clean(id, 80)), nextAttemptAt: null },
    generationError: { code: clean(reason, 80), message: "final delivery failure", at },
    generationProgress: { ...doc?.generationProgress, step: "failed", lockedAt: null, lockToken: "" },
  }, sessionId);
  let refund;
  try { refund = await retryCodexFinalRefund(env, session, dependencies); }
  catch (error) {
    console.error("[master-love-codex] final failure refund", sessionId, clean(error?.message, 200));
    refund = { refundStatus: "pending" };
  }
  console.warn("[master-love-codex] final failure", { sessionId, userId: Boolean(userId), reason: clean(reason, 80), refundStatus: refund.refundStatus });
  return { session, refundStatus: refund.refundStatus };
}

/** 최종 실패로 환불까지 끝난 세션은 접근 판정(PURCHASE_REFUNDED)이 막는다 — 그때도 본문 없이 환불 안내만 돌려준다. */
async function codexFailedRefundedResponse(sessionId, userId) {
  const failed = await MasterLoveCodexSession.findOne({ id: sessionId, userId: clean(userId), status: "generation_failed",
    "deliveryMeta.reviewReason": "DELIVERY_FAILED" }).lean().catch(() => null);
  if (!failed) return paymentVerifyFailed();
  return json({ ok: false, sessionId, status: "generation_failed", retryable: false, reason: CODEX_FAILED_REFUNDED_REASON,
    message: MESSAGES.generationFailedRefunded, chapters: [], loveDna: null }, { status: 503 });
}

async function handleGenerate(request, env, dependencies = {}) {
  // 예산 시계는 핸들러 진입 시점부터 돈다 — 앞단의 인증·DB 왕복·락 획득이 자동으로 예산에서 빠진다.
  const deadlineAt = Date.now() + BATCH_BUDGET_MS;
  const body = await readJson(request);
  const sessionId = clean(asObject(body).sessionId, 120);
  if (!sessionId) return invalidInput("세션 정보가 없습니다. 처음부터 다시 시작해 주세요.");

  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();

  const token = clean(asObject(body).accessToken || request.headers.get("x-master-love-codex-token"));
  let tokenPayload = null;
  if (token) {
    try {
      const payload = await verifyAccessToken(env, token);
      if (clean(payload.userId) === clean(auth.userId) && clean(payload.sessionId) === sessionId) tokenPayload = payload;
    } catch (_) { tokenPayload = null; }
  }
  await connectDb(env);
  const recovered = await recoverCodexSession({ userId: auth.userId, sessionId });
  if (!recovered) return json({ ok: false, reason: "NOT_FOUND", message: MESSAGES.notFound }, { status: 404 });
  if (recovered.denied) return codexFailedRefundedResponse(sessionId, auth.userId);
  if (tokenPayload && !tokenMatchesMode(tokenPayload, sessionMode(recovered.session))) return paymentVerifyFailed();
  if (recovered.session.status === "completed") return sessionWithAccessToken(env, recovered.session);
  const waiting = publicSession(recovered.session);
  if (waiting.retryable === false || waiting.retryAfterMs > 0) return json({ ...waiting, ok: false,
    reason: waiting.retryable === false ? (waiting.reason || "GENERATION_BUDGET_EXCEEDED") : "LLM_PROVIDER_UNAVAILABLE" }, { status: 503 });
  if (await deferStoredGgulDelivery(env, 'master-love-codex', auth.userId, sessionId, recovered.session.accessType)) return json({ ...waiting, retryable: true }, { status: 202 });
  const lock = await acquireBatchLock(sessionId, clean(auth.userId));
  if (!lock.ok) {
    const current = await MasterLoveCodexSession.findOne({ id: sessionId, userId: clean(auth.userId) }).lean();
    if (!current) return json({ ok: false, reason: "NOT_FOUND", message: MESSAGES.notFound }, { status: 404 });
    if (clean(current.status) === "completed") return sessionWithAccessToken(env, current);
    return json({ ok: false, reason: "GENERATION_IN_PROGRESS", message: MESSAGES.busy, retryable: true }, { status: 409 });
  }

  const doc = lock.doc;
  const lockFilter = { id: sessionId, userId: clean(auth.userId), "generationProgress.lockToken": lock.lockToken };
  const modeDef = resolveMode(doc.mode);
  // 🔴 토큰이 이 세션의 모드용으로 발급된 것인지 여기서 확인한다(토큰 검증 시점엔 세션을 아직 못 읽는다).
  if (tokenPayload && !tokenMatchesMode(tokenPayload, modeDef.mode)) {
    await MasterLoveCodexSession.updateOne(
      lockFilter,
      { $set: { "generationProgress.lockedAt": null, "generationProgress.lockToken": "" } },
    ).catch(() => {});
    return paymentVerifyFailed();
  }

  const wave = await runCodexWave(env, {
    sessionId,
    userId: clean(auth.userId),
    doc,
    lockToken: lock.lockToken,
    dependencies,
    deadlineAt,
  });
  switch (wave.outcome) {
    case "denied": return paymentVerifyFailed();
    case "completed":
    case "committed": return sessionWithAccessToken(env, wave.session);
    // R7: 창 안이면 다시 시도 보류 안내(본문 없음, retry 표식). 그 밖은 S16 최종 실패 + 자동 환불 안내.
    case "generation_failed": if (wave.held) return json({ ...publicSession(wave.session), ok: false }, { status: 503 });
      return json({ ok: false, sessionId, status: "generation_failed", retryable: false,
      reason: CODEX_FAILED_REFUNDED_REASON, message: MESSAGES.generationFailedRefunded, chapters: [], loveDna: null }, { status: 503 });
    case "lock_lost": return json({ ok: false, reason: "GENERATION_IN_PROGRESS", retryable: true, message: MESSAGES.busy }, { status: 409 });
    case "storage_failed": return json(resultStorageFailurePayload(resultStorageUnavailable(sessionId)), { status: 503 });
    case "stalled": return json({
      ok: false,
      reason: wave.reason,
      retryable: wave.retryable !== false,
      retryAfterMs: wave.retryAfterMs || 0,
      message: "생성이 지연되고 있습니다. 잠시 후 자동으로 이어서 씁니다. 전체가 완성되면 한 번에 보여 드립니다.",
    }, { status: 503 });
    default: return serverError("이야기를 이어 쓰는 중 문제가 생겼습니다. 결제와 지금까지 쓰인 장은 보존되니 잠시 후 다시 시도해 주세요.", 503);
  }
}

/**
 * 락을 이미 쥔 상태에서 남은 장을 **한 웨이브**(최대 CHAPTER_BATCH_SIZE 장) 쓴다.
 *
 * HTTP 를 모른다 — 요청 핸들러와 크론 회수 태스크(worker/lib/master-love-codex-recovery-task.js)가
 * 같은 본문을 쓰기 위해 결과를 `outcome` 으로만 돌려준다.
 *
 * 🔴 웨이브 하나만 돈다. 한 락으로 두 웨이브(156초+)를 돌면 락 TTL(BATCH_LOCK_TTL_MS = 120초)을
 *    넘겨 클라이언트가 락을 훔치고, 두 주체가 같은 구간을 동시에 쓰게 된다. 해제는 아래 커밋
 *    갈래들이 모두 담당한다.
 * 🔴 진행 위치의 정본은 언제나 서버의 existingChapters 다 — 호출자가 준 값을 믿지 않는다.
 */
async function saveCodexDelivery(filter, fields, sessionId) {
  try {
    // Draft metadata belongs to deliveryMeta (Mixed), not the strict chapter schema.
    if (fields.chapters) fields = { ...fields, chapters: fields.chapters.map(row => {
      const chapter = { ...row };
      delete chapter.lengthDraft;
      delete chapter.softIssues;
      return chapter;
    }) };
    const saved = await MasterLoveCodexSession.updateOne(filter, { $set: fields });
    if (!saved?.matchedCount) throw resultStorageUnavailable(sessionId);
    const current = await MasterLoveCodexSession.findOne({ id: sessionId, userId: filter.userId }).lean();
    const matchesSaved = (expected, actual) => {
      if (expected instanceof Date) return new Date(actual).getTime() === expected.getTime();
      if (Array.isArray(expected)) return Array.isArray(actual) && expected.length === actual.length && expected.every((value, index) => matchesSaved(value, actual[index]));
      if (expected && typeof expected === "object") return Boolean(actual) && Object.keys(expected).every(key => matchesSaved(expected[key], actual[key]));
      return expected === actual;
    };
    if (!current || Object.keys(fields).some(key => !matchesSaved(fields[key], current[key]))) throw resultStorageUnavailable(sessionId);
    return current;
  } catch { throw resultStorageUnavailable(sessionId); }
}

export async function runCodexWave(env, options) {
  return runWithAiLocale(options.doc?.deliveryMeta?.locale || "ko", () => runCodexWaveInternal(env, options));
}

async function runCodexWaveInternal(env, { sessionId, userId, doc, lockToken, dependencies = {}, deadlineAt }) {
  const ownerId = clean(userId);
  const lockFilter = { id: sessionId, userId: ownerId, "generationProgress.lockToken": lockToken, status: { $ne: "completed" } };
  const modeDef = resolveMode(doc.mode);
  // 이 세션이 약속한 장 목록(매니페스트 우선). 생성 대상·완료 판정 모두 이 목록만 본다.
  const expected = expectedChapters(doc);
  const chapterFloor = new Map(expected.map(spec => [spec.id, codexDedupedChapterFloor(spec)]));
  let current = doc;
  try {
    const byId = savedChapterRows(doc, expected);
    const snapshotStore = dependencies.chapterSnapshotStore || (!dependencies.generateChapter ? createLlmCacheStore(env) : null);
    const snapshotKey = chapter => `codex-chapter:${sha256(JSON.stringify([sessionId, doc.inputHash, modeDef.mode, chapter.id, CODEX_EVIDENCE_VERSION, doc.deliveryMeta?.locale || "ko", "chapter-v2", ...(doc.consultationHash ? [doc.consultationHash] : [])]))}`;
    // Read committed storage first (the lock document), then a stable validated cache.
    // Even an exhausted uncertain reservation may already have a completed checkpoint.
    if (snapshotStore) for (const chapter of expected.filter(spec => (!byId.has(spec.id) || codexNeedsRepair(byId.get(spec.id))) && Number(doc.deliveryMeta?.attempts?.[spec.id]) > 0)) {
      const restored = await withDeadline(snapshotStore.get(snapshotKey(chapter)), deadlineAt);
      if (restored.deferred) break;
      try {
        const cached = JSON.parse(restored.value?.text || "null");
        if (!cached?.parsed || cached.chapter?.id !== chapter.id) continue;
        const cachedContract = buildCodexEvidence({ chapter,
          saju: doc.sajuResult, ziweiChart: doc.ziweiChart, partnerSaju: doc.partnerSajuResult,
          partnerZiweiChart: doc.partnerZiweiChart, compatibility: doc.compatibility, consultation: doc.consultation });
        assertCodexChapterQuality(cached.parsed, chapter, modeDef.dnaMetrics, cachedContract, { allowShort: true });
        const content = normalizeChapterContent(cached.parsed, "", cachedContract);
        const recovered = dedupeChapterAgainst({ id: chapter.id, order: chapter.order, title: chapter.title, symbol: chapter.symbol,
          body: content.body, content, provider: clean(cached.chapter.provider, 40), ok: true }, [...byId.values()]);
        recovered.lengthDraft = content.body.length < codexChapterRepairFloor(chapter) || recovered.body.length < chapterFloor.get(chapter.id);
        if (!countPaidReportBodyChars(recovered.body)
            || hasRepeatedReportPassage([...byId.values()].filter(row => row.id !== chapter.id).map(row => row.body).concat(recovered.body).join("\n"))) continue;
        if (byId.has(chapter.id) && countPaidReportBodyChars(byId.get(chapter.id).body) >= countPaidReportBodyChars(recovered.body)) continue;
        byId.set(chapter.id, supplementCodexTraits(recovered, doc.deliveryMeta?.traitPacks, [...byId.values()].filter(row => row.id !== chapter.id)));
        if (chapter.jsonMode) current.loveDna = normalizeLoveDna(cached.parsed, modeDef.dnaMetrics);
      } catch { /* Invalid caches never become purchased chapters. */ }
    }
    const attempts = { ...doc.deliveryMeta?.attempts };
    const errors = { ...doc.deliveryMeta?.errors };
    // 시도 가능한 장만 후보다 — 막힌 장이 웨이브 슬롯을 계속 물고 가지 않는다.
    // 판정은 조회·크론과 같은 함수를 쓴다(화면과 DB 가 갈라지지 않게).
    const { actionable, exhausted } = splitPendingChapters(expected, new Set(byId.keys()), attempts, byId);
    const missing = actionable.slice(0, CHAPTER_BATCH_SIZE);
    // 🔴 미완 장 **전부**가 소진됐을 때만 세션을 닫는다. 한 장의 소진으로 닫으면 클라이언트
    //    (retryable:false)·크론(reviewRequired 제외)·락이 모두 건너뛰어 나머지 장이 영구 정지한다.
    // S16 (2026-11-19): 닫힘은 곧 최종 실패다 — 부분 전달 없이 generation_failed + 자동 환불(1회), 본문 비노출.
    if (!actionable.length && exhausted.length) {
      const settled = await settleCodexFinalFailure(env, { sessionId, userId: ownerId, filter: lockFilter, doc: current,
        reason: "SERVICE_GENERATION_FAILED", exhaustedChapterIds: exhausted.map(row => row.id), dependencies });
      return { outcome: "generation_failed", reason: settled.held ? CODEX_RETRY_REASON : CODEX_FAILED_REFUNDED_REASON, retryable: false,
        refundStatus: settled.refundStatus, held: Boolean(settled.held), session: settled.session };
    }
    if (missing.length) {
      missing.forEach(chapter => {
        if (codexNeedsRepair(byId.get(chapter.id))) attempts[`${chapter.id}:lengthRepair`] = 1;
        attempts[chapter.id] = Number(attempts[chapter.id] || 0) + 1;
      });
      // Persist recovered drafts before a repair can replace the latest provider snapshot.
      const reservedChapters = expected.map(spec => byId.get(spec.id)).filter(Boolean);
      current = await saveCodexDelivery(lockFilter, { deliveryMeta: { ...current.deliveryMeta, attempts, savedChapters: reservedChapters }, chapters: reservedChapters,
        generationProgress: { ...current.generationProgress, step: "writing" } }, sessionId);
      const privateOrder = doc.deliveryMeta?.historyChapterOrder;
      const memory = buildMemory([...byId.values()].filter(row => !row.usedLifeHistory));
      let unavailable = false;
      let queue = Promise.resolve();
      const outcomes = await Promise.allSettled(missing.map(async chapter => {
        let result;
        try { result = await (dependencies.generateChapter || generateChapter)(env, {
          mode: modeDef.mode, saju: doc.sajuResult, ziweiChart: doc.ziweiChart,
          partnerSaju: doc.partnerSajuResult, partnerZiweiChart: doc.partnerZiweiChart, compatibility: doc.compatibility,
          birthInfo: doc.birthInfo, partnerInfo: doc.partnerInfo, chapter, prologueChoice: clean(doc.prologueChoice), consultation: doc.consultation, memory, deadlineAt,
          previousError: byId.has(chapter.id) ? (byId.get(chapter.id).lengthDraft !== true && byId.get(chapter.id).softIssues?.length ? "LLM_SOFT_ISSUES" : "LLM_OUTPUT_TOO_SHORT")
            : errors[chapter.id]?.kind === "quality" ? errors[chapter.id].code : "", snapshotKey: snapshotKey(chapter),
          repairHint: byId.has(chapter.id) && byId.get(chapter.id).lengthDraft !== true ? codexSoftIssueHint(detectCodexSoftIssues(byId.get(chapter.id).body, chapter, doc.consultation, codexEarlierBodies(expected, byId, chapter))) : "",
          // 🔴 2번째 시도부터는 실패 대신 손질(scrub·salvage)해 저장한다 — 분량·근거·반복 흠으로 책이 멈추지 않게
          //    (2026-11-08 사용자 규칙, S16 2026-11-19 에서 2번째 시도로 앞당김). 공급자 폴백은 마지막(상한) 시도에서만.
          finalAttempt: !byId.has(chapter.id) && Number(attempts[chapter.id] || 0) >= 2,
          providerFallback: !byId.has(chapter.id) && Number(attempts[chapter.id] || 0) >= CHAPTER_ATTEMPT_LIMIT,
          answerVoice: pinAnswerVoice(doc.deliveryMeta || {}, env), locale: doc.deliveryMeta?.locale || "ko",
          // Trait-First 는 세션 시작 때 저장한 값만 따른다. 키가 없는 옛 세션은 꺼진 채로 끝난다.
          ...(pinTraitFirst(doc.deliveryMeta || {}, env) ? { traitFirst: pinTraitFirst(doc.deliveryMeta || {}, env), traitSeed: `${clean(doc.userId)}|master-love-codex` } : {}),
          ...(doc.deliveryMeta?.traitLines ? { traitLines: doc.deliveryMeta.traitLines } : {}),
          ...(doc.deliveryMeta?.traitPacks ? { traitPacks: doc.deliveryMeta.traitPacks } : {}),
          ...(doc.deliveryMeta?.lifeHistoryRevision && chapter.order === privateOrder ? {
            historyReader: () => readConsultationHistory(env,"love-codex",doc.deliveryMeta,doc.userId,doc.deliveryMeta.historyProfileId,loadCodexHistory,
              analyzeQuestionIntent(doc.consultation.questions[0].text,{defaultCategory:"love"}).primary)
          } : {}),
          ...(shinsalFactsPinned(doc.deliveryMeta || {}, env, "love-codex") ? { shinsalFacts: true } : {}),
        }); } catch { result = { status: "retryable", failure: { code: "LLM_TIMEOUT_UNCERTAIN", kind: "uncertain" } }; }
        const write = queue.catch(() => {}).then(async () => {
          const failures = { ...current.deliveryMeta?.failures };
          // Sentences an earlier chapter already delivered are cut, not failed: the book
          // stays free of repeats without spending another paid attempt on the chapter.
          const rawChars = result?.status === "ok" ? Number(result.chapter?.body?.length || 0) : 0;
          const priorRows = [...byId.values()].filter(row => row.id !== chapter.id);
          if (result?.status === "ok" && typeof result.chapter?.body === "string") result = { ...result, chapter: dedupeChapterAgainst(result.chapter, priorRows) };
          if (result?.status === "ok" && typeof result.chapter?.body === "string"
              && hasRepeatedReportPassage(priorRows.map(row => row.body).concat(result.chapter.body).join("\n"))) {
            // A passage an earlier chapter already wrote is dropped sentence by sentence; the chapter still counts.
            const body = dropRepeatedReportSentences(result.chapter.body, priorRows.map(row => row.body).join("\n"));
            result = { ...result, chapter: { ...result.chapter, body, chars: body.length, ...(result.chapter.content ? { content: { ...result.chapter.content, body } } : {}) } };
          }
          const valid = result?.status === "ok" && result.chapter?.id === chapter.id && result.chapter.ok
            && typeof result.chapter.body === "string"
            && countPaidReportBodyChars(result.chapter.body) > 0;
          const softIssues = valid ? detectCodexSoftIssues(result.chapter.body, chapter, doc.consultation, codexEarlierBodies(expected, byId, chapter)).map(issue => issue.code) : [];
          const previous = byId.get(chapter.id);
          // 성향 보강은 분량·반복 판정에 넣지 않는다. 판정은 모델이 쓴 본문으로만 한다.
          const writtenChars = valid ? result.chapter.body.length : 0;
          if (valid) result = { ...result, chapter: supplementCodexTraits(result.chapter, doc.deliveryMeta?.traitPacks, priorRows) };
          const longer = valid && (!previous || countPaidReportBodyChars(result.chapter.body) > countPaidReportBodyChars(previous.body));
          // A soft-issue repair wins when it fixes the issue without falling under the floor; otherwise the longer copy wins.
          const fixesSoft = valid && previous && !previous.lengthDraft && previous.softIssues?.length && softIssues.length < previous.softIssues.length
            && writtenChars >= chapterFloor.get(chapter.id);
          const selected = valid && (longer || Boolean(fixesSoft));
          if (valid) {
            if (softIssues.length) result.chapter.softIssues = softIssues;
            result.chapter.lengthDraft = rawChars < codexChapterRepairFloor(chapter) || writtenChars < chapterFloor.get(chapter.id);
            if (selected) byId.set(chapter.id, result.chapter);
            delete errors[chapter.id];
          }
          else if (result?.status === "deferred") {
            // Only work deferred before a provider call releases its reservation.
            // Rejected and uncertain provider calls still consume the shared cap.
            attempts[chapter.id] = Math.max(0, attempts[chapter.id] - 1);
            unavailable = true;
          } else if (result?.status === "retryable") unavailable = true;
          else if (!byId.has(chapter.id)) failures[chapter.id] = Number(failures[chapter.id] || 0) + 1;
          if (!valid) errors[chapter.id] = { code: result?.failure?.code || (result?.status === "deferred" ? "CALL_DEFERRED" : result?.status === "ok" ? "LLM_OUTPUT_REPEATED" : "LLM_QUALITY_FAILED"),
            kind: result?.failure?.kind || (result?.status === "deferred" ? "deferred" : "quality"), at: new Date() };
          // 검증을 통과한 장은 앞 장의 성패와 무관하게 **개별로** 저장·노출된다.
          const savedChapters = expected.map(spec => byId.get(spec.id)).filter(Boolean);
          const fields = { deliveryMeta: { ...current.deliveryMeta, savedChapters, attempts, failures, errors,
            lastProgressAt: valid ? new Date() : current.deliveryMeta?.lastProgressAt || doc.createdAt || null }, chapters: savedChapters,
            totalCharCount: savedChapters.reduce((sum, row) => sum + Number(row.chars || row.body.length), 0),
            generationProgress: { ...current.generationProgress, completed: savedChapters.length, total: expected.length, step: "saving" },
            ...(result?.loveDna && selected ? { loveDna: result.loveDna } : current.loveDna ? { loveDna: current.loveDna } : {}),
          };
          current = await saveCodexDelivery(lockFilter, fields, sessionId);
        }); queue = write; await write;
      }));
      const failure = outcomes.find(outcome => outcome.status === "rejected");
      if (failure) throw failure.reason;
      if (unavailable) {
        const outages = Number(current.deliveryMeta?.outages || 0) + 1;
        const retryAfterMs = Math.min(600000, 30000 * 2 ** Math.min(outages - 1, 5));
        current = await saveCodexDelivery(lockFilter, { deliveryMeta: { ...current.deliveryMeta, outages,
          nextAttemptAt: new Date(Date.now() + retryAfterMs) }, generationError: { code: "LLM_PROVIDER_UNAVAILABLE", at: new Date() },
          generationProgress: { ...current.generationProgress, step: "retrying" } }, sessionId);
        return { outcome: "stalled", reason: "LLM_PROVIDER_UNAVAILABLE", retryAfterMs, session: current };
      }
    }
    if (splitPendingChapters(expected, new Set(byId.keys()), attempts, byId).pending.length) {
      if (current.deliveryMeta?.outages) current = await saveCodexDelivery(lockFilter, {
        deliveryMeta: { ...current.deliveryMeta, outages: 0, nextAttemptAt: null }, generationError: null,
      }, sessionId);
      return { outcome: "committed", session: current, done: false };
    }
    const assembled = [];
    const chapters = expected.map(chapter => {
      const saved = byId.get(chapter.id);
      // 정확한 챕터(2026-11-08, V2 개인판): id·제목·순서·기호는 모델 응답이 아니라 계획표 그대로 싣는다.
      const row = chapter.compact ? { ...saved, id: chapter.id, order: chapter.order, symbol: chapter.symbol, title: chapter.title }
        : saved.title ? saved : { ...saved, title: chapter.title };
      // V2 assembly scrub: re-quoted question sentences outside their chapter go, only while ≥85% of the body survives.
      const requoted = chapter.perspective ? scrubCodexSoftIssues(row.body, chapter, doc.consultation) : row.body;
      // V2 개인판 "반복 없이": 앞 장 문장을 거의 그대로 되풀이한 문장도 같은 85% 한도 안에서만 지운다.
      const scrubbed = scrubCodexCrossRepeats(requoted, chapter, assembled);
      assembled.push(scrubbed);
      if (scrubbed === row.body) return row;
      return { ...row, body: scrubbed, chars: scrubbed.length, ...(row.content ? { content: { ...row.content, body: scrubbed } } : {}) };
    });
    const body = chapters.map(chapter => chapter.body).join("\n");
    if (hasRepeatedReportPassage(body)) {
      // Chapters saved under an older contract can still collide. Keep the earliest copy.
      // 🔴 A chapter is never removed: if de-duplication would empty it, the original stays —
      //    a paid chapter that disappears sends the book back to generation and, at the cap, to a refund.
      const kept = [];
      for (const row of chapters) {
        const deduped = dedupeChapterAgainst(row, kept);
        kept.push(countPaidReportBodyChars(deduped.body) > 0 ? deduped : row);
      }
      chapters.splice(0, chapters.length, ...kept);
    }
    chapters.forEach(row => byId.set(row.id, row));
    // 🔴 정확한 챕터 검증: 빠진 장·순서·제목이 계획표와 다르면 완료하지 않는다(빠진 장은 다시 생성, 버리지 않는다).
    const outlineIssues = expected.some(spec => spec.compact) ? validateCodexChapterOutline(chapters, expected) : [];
    if (outlineIssues.length) console.warn("[master-love-codex] outline", outlineIssues.slice(0, 4).join(","));
    // S16: 완료는 전 장이 제목·본문을 갖춘 경우뿐이다(분량은 완료 조건이 아니다). 모자라면 완료로 넘기지 않고 다시 쓴다.
    if (outlineIssues.length || !codexTotalReady(expected, byId) || !isMasterLoveCodexComplete(chapters, expected)) {
      current = await saveCodexDelivery(lockFilter, { chapters, deliveryMeta: { ...current.deliveryMeta, savedChapters: chapters } }, sessionId);
      return { outcome: "committed", session: current, done: false };
    }
    if (current.status !== "delivery_pending") current = await saveCodexDelivery(lockFilter, { status: "delivery_pending", chapters,
      generationProgress: { ...current.generationProgress, step: "finalizing" } }, sessionId);
    const access = await recoverCodexDeliverySession(env, { userId: ownerId, sessionId, nativeOnly:Boolean(doc.deliveryMeta?.tossIntentId) });
    if (!access || access.denied) return { outcome: "denied" };
    current = await saveCodexDelivery(lockFilter, { status: "completed", generationError: null,
      loveDna: current.loveDna || null, totalCharCount: chapters.reduce((sum, row) => sum + row.body.length, 0),
      deliveryMeta: { ...current.deliveryMeta, lengthPolicy: "bounded-repair-v1", reviewRequired: false, nextAttemptAt: null, outages: 0, savedChapters: chapters, executionSyncPending: true, lastProgressAt: new Date() },
      generationProgress: { completed: chapters.length, total: chapters.length, step: "complete", lockedAt: null, lockToken: "" } }, sessionId);
    await syncCodexExecution(current);
    return { outcome: "completed", session: current, done: true };
  } catch (error) {
    // 모델/저장 예외를 생성 실패 환불로 보내지 않는다.
    console.warn("[master-love-codex] delivery", clean(error?.message, 160));
    return { outcome: "storage_failed" };
  } finally {
    await MasterLoveCodexSession.updateOne(lockFilter, { $set: { "generationProgress.lockedAt": null, "generationProgress.lockToken": "" } }).catch(() => {});
  }
}

async function handleSession(request, env) {
  const url = new URL(request.url);
  const sessionId = clean(url.searchParams.get("sessionId"), 120);
  if (!sessionId) return invalidInput("세션 정보가 없습니다.");

  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();

  await connectDb(env);
  const recovered = await recoverCodexSession({ userId: auth.userId, sessionId });
  if (!recovered) return json({ ok: false, reason: "NOT_FOUND", message: MESSAGES.notFound }, { status: 404 });
  if (recovered.denied) return codexFailedRefundedResponse(sessionId, auth.userId);
  return sessionWithAccessToken(env, recovered.session);
}

async function readCodexRetryTarget(request, env) {
  const body = asObject(await readJson(request));
  const sessionId = clean(body.sessionId, 120);
  if (!sessionId) return { response: invalidInput("세션 정보가 없습니다.") };
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return { response: loginRequired() };
  await connectDb(env);
  return { sessionId, userId: clean(auth.userId) };
}

/**
 * R7 POST /retry: 다시 시도 보류를 연다. 결제 확인·차감·증빙 청구 없이 남은 장의 시도 횟수만 새로 주고(:lengthRepair 기록은 유지),
 * 저장된 장과 환불 시각은 그대로 둔다. 생성은 응답의 accessToken 으로 클라이언트가 /generate 를 이어 밀거나 회수 크론이 잇는다.
 */
async function handleRetry(request, env, dependencies = {}) {
  const target = await readCodexRetryTarget(request, env);
  if (target.response) return target.response;
  const { sessionId, userId } = target;
  const recovered = await recoverCodexSession({ userId, sessionId });
  if (!recovered) return json({ ok: false, reason: "NOT_FOUND", message: MESSAGES.notFound }, { status: 404 });
  if (recovered.denied) return codexFailedRefundedResponse(sessionId, userId);
  const doc = recovered.session;
  const now = Date.now();
  const notAvailable = () => json({ ok: false, reason: "RETRY_NOT_AVAILABLE", sessionId, message: MESSAGES.retryNotAvailable }, { status: 409 });
  const retry = codexRetryState(doc, now);
  if (!retry) {
    if (codexRetryDue(doc, now)) {
      const closed = await closeCodexRetryHold(MasterLoveCodexSession, doc, "RETRY_WINDOW_EXPIRED", now);
      if (closed) await retryCodexFinalRefund(env, closed, dependencies).catch(() => null);
      return json({ ok: false, reason: "RETRY_WINDOW_EXPIRED", sessionId, retryable: false, message: MESSAGES.retryWindowExpired }, { status: 409 });
    }
    return notAvailable();
  }
  const attempts = { ...doc.deliveryMeta?.attempts };
  for (const spec of diagnoseCodexSession(doc).pending) attempts[spec.id] = 0;
  const at = new Date(now);
  const reopened = await MasterLoveCodexSession.updateOne({ id: sessionId, userId, status: "generation_failed",
    "deliveryMeta.reviewReason": CODEX_RETRY_REASON, "deliveryMeta.retryable.refundAt": { $gt: at },
    "deliveryMeta.retryable.refundRequestedAt": { $exists: false }, "deliveryMeta.retryable.closedAt": { $exists: false },
    "deliveryMeta.refundSettledAt": { $exists: false }, "passRefund.refundedAt": { $exists: false }, "billingRefund.refundedAt": { $exists: false } }, {
    $set: { status: "generating", "deliveryMeta.reviewRequired": false, "deliveryMeta.attempts": attempts, "deliveryMeta.deliveryWatch": null,
      "deliveryMeta.nextAttemptAt": null, "deliveryMeta.outages": 0, "deliveryMeta.retryable.reopenedAt": at,
      "deliveryMeta.retryable.reopens": Number(doc.deliveryMeta.retryable.reopens || 0) + 1, generationError: null },
    $unset: { "deliveryMeta.reviewReason": "" },
  });
  if (!(reopened?.matchedCount || reopened?.modifiedCount)) return notAvailable();
  const fresh = await MasterLoveCodexSession.findOne({ id: sessionId, userId }).lean();
  if (!fresh) return notAvailable();
  console.warn("[master-love-codex] retry reopened", { sessionId, reopens: Number(fresh.deliveryMeta?.retryable?.reopens || 0) });
  return sessionWithAccessToken(env, fresh);
}

/** R7 POST /refund-request: 보류 중 고객이 다시 시도 대신 환불을 고른다. 한 번만 닫고, 이미 요청한 건은 정산 상태만 돌려준다. */
async function handleRefundRequest(request, env, dependencies = {}) {
  const target = await readCodexRetryTarget(request, env);
  if (target.response) return target.response;
  const { sessionId, userId } = target;
  const doc = await MasterLoveCodexSession.findOne({ id: sessionId, userId }).lean();
  if (!doc) return json({ ok: false, reason: "NOT_FOUND", message: MESSAGES.notFound }, { status: 404 });
  const meta = doc.deliveryMeta || {};
  // 이미 요청한 건은 상태만 돌려준다. 미정산 재시도는 회수 크론(retryUnsettledRefunds)이 맡는다 — 요청 반복이 환불을 다시 돌리지 않게.
  if (doc.status === "generation_failed" && meta.retryable?.refundRequestedAt && meta.reviewReason === "DELIVERY_FAILED") {
    const refundStatus = meta.refundSettledAt ? "settled" : meta.refundAdminReviewAt ? "admin_review" : "pending";
    return json({ ok: true, sessionId, refundStatus, message: MESSAGES.refundRequested });
  }
  const notAvailable = () => json({ ok: false, reason: "REFUND_NOT_AVAILABLE", sessionId, message: MESSAGES.refundNotAvailable }, { status: 409 });
  if (doc.status !== "generation_failed" || meta.reviewReason !== CODEX_RETRY_REASON || meta.tossIntentId) return notAvailable();
  const closed = await closeCodexRetryHold(MasterLoveCodexSession, doc, "CUSTOMER_REQUEST", Date.now());
  if (!closed) return notAvailable();
  console.warn("[master-love-codex] refund requested instead of retry", { sessionId });
  const refund = await retryCodexFinalRefund(env, closed, dependencies).catch(() => null);
  return json({ ok: true, sessionId, refundStatus: refund?.refundStatus || "pending", message: MESSAGES.refundRequested });
}

async function handleSessions(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  await connectDb(env);
  const docs = await MasterLoveCodexSession.find({ userId: clean(auth.userId), status: "completed", "deliveryMeta.tossIntentId":{$exists:false} })
    .sort({ createdAt: -1 }).limit(20)
    .select("id mode status createdAt birthInfo.name partnerInfo.name chapters.id chapters.ok chapters.chars deliveryMeta.manifest deliveryMeta.chapterPlanVersion").lean();
  const pending = await MasterLoveCodexSession.findOne({ userId: clean(auth.userId), status: { $in: ["generating", "delivery_pending"] }, "deliveryMeta.tossIntentId":{$exists:false}, "deliveryMeta.reviewRequired": { $ne: true } })
    .sort({ createdAt: -1 }).select("id").lean();
  const recovery = pending ? await recoverCodexSession({ userId: auth.userId, sessionId: pending.id }) : null;
  // Library cards read chapter IDs and stored lengths, never the report bodies.
  return json({ ok: true, pendingSessionId: recovery && !recovery.denied ? pending.id : "", sessions: docs.filter(isCodexArchiveComplete).map(doc => {
    // 서재 카드의 전체 장 수도 세션에 고정된 구성에서 온다(결과 화면과 같은 정본).
    const expected = expectedChapters({ ...doc, mode: sessionMode(doc) });
    const total = expected.length;
    return { sessionId: doc.id, mode: sessionMode(doc), status: doc.status, createdAt: doc.createdAt,
      name: clean(doc.birthInfo?.name, 40), partnerName: clean(doc.partnerInfo?.name, 40),
      generationProgress: { completed: total, total } };
  }) });
}

export function isCodexArchiveComplete(doc) {
  if (doc?.status !== "completed") return false;
  const expected = expectedChapters({ ...doc, mode: sessionMode(doc) });
  if (doc.deliveryMeta?.lengthPolicy === "bounded-repair-v1") {
    const saved = new Map((doc.chapters || []).filter(row => row.ok !== false && typeof row.body === "string"
      && countPaidReportBodyChars(row.body) > 0 && expected.some(spec => spec.id === row.id)).map(row => [row.id, row]));
    return expected.every(spec => saved.has(spec.id)) && codexTotalReady(expected, saved)
      && !hasRepeatedReportPassage([...saved.values()].map(row => row.body).join("\n"));
  }
  return expected.every(spec => (doc.chapters || []).some(row =>
    row.id === spec.id && row.ok !== false && Number(row.chars ?? row.body?.length) >= codexDedupedChapterFloor(spec)));
}

export async function handleMasterLoveCodexRoutes(request, env = {}, dependencies = {}) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/master-love-codex");
  try {
    if (method === "GET" && (path === "/plan" || path === "")) return await handlePlan(request);
    if (method === "GET" && path === "/session") return await handleSession(request, env);
    if (method === "GET" && path === "/sessions") return await handleSessions(request, env);
    if (method === "POST" && (path === "/ensure-access" || path === "/prepare")) return await handleEnsureAccess(request, env);
    if (method === "POST" && path === "/start") return await handleStart(request, env);
    if (method === "POST" && path === "/generate") return await handleGenerate(request, env, dependencies);
    if (method === "POST" && path === "/retry") return await handleRetry(request, env, dependencies);
    if (method === "POST" && path === "/refund-request") return await handleRefundRequest(request, env, dependencies);
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    console.error("[master-love-codex]", clean(error?.code || error?.message || error, 300));
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    // 네 핸들러 모두 surfaceDbInfraError:true 로 인증 DB 장애를 throw 시킨다. 그걸 여기서
    // 하드 500 으로 굳히면 일시적 블립이 "생성 실패"로 확정되어 클라가 재시도하지 못한다.
    // (ziwei-ai.js 등 14개 라우트가 쓰는 것과 같은 판정을 재사용한다.)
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

export const __masterLoveCodexTestUtils = {
  FEATURE_KEY, COMPAT_FEATURE_KEY, SERVICE_KEY, MODES,
  normalizeInput, getPricing, buildBillingGatePayload, normalizeLoveDna, normalizeChapterContent,
  resolveMode, tokenMatchesMode, buildCharts, buildChapterLogContext,
  // 배치 시간 예산 — 검증 스크립트가 LLM 호출 없이 순수 함수로 확인한다.
  withDeadline, acquireBatchLock, runCodexWave,
  BATCH_BUDGET_MS, BATCH_LOCK_TTL_MS, CHAPTER_MIN_BUDGET_MS, EDGE_RESPONSE_DEADLINE_MS,
  CHAPTER_ATTEMPT_LIMIT, CHAPTER_TIMEOUT_MS, CHAPTER_BATCH_SIZE, CHAPTER_CONCURRENCY,
  passRefundFor, refundSessionPassIfNeeded, refundSessionBillingIfNeeded, retryCodexFinalRefund, settleCodexFinalFailure,
  CODEX_RETRY_REASON, codexRetryState, codexRetryDue, closeCodexRetryHold,
};

// Queue uses the same owner-scoped payment authority and native wave lease.
export async function resumeConsultationOnServer(env, row) {
  const userId = String(row.userId), sessionId = String(row.id);
  const { recoverCodexDeliverySession } = await import('../lib/master-love-codex-session-access.js');
  const recovered = await recoverCodexDeliverySession(env, { userId, sessionId });
  if (!recovered || recovered.denied) return paymentVerifyFailed();
  const waiting = publicSession(recovered.session);
  if (recovered.session.status === 'completed') return json(waiting);
  if (waiting.retryable === false || waiting.retryAfterMs > 0) return json(waiting, { status: 503 });
  const lock = await acquireBatchLock(sessionId, userId);
  if (!lock.ok) return json({ ...waiting, retryable: true }, { status: 202 });
  const wave = await runCodexWave(env, { sessionId, userId, doc: lock.doc, lockToken: lock.lockToken, deadlineAt: Date.now() + ggulNativeBudgetMs(BATCH_BUDGET_MS) });
  return json({ ok: wave.outcome !== 'denied', ...publicSession(wave.session || lock.doc) }, { status: wave.done ? 200 : 202 });
}

export async function startPreparedConsultationOnServer(env, intent) {
  if (intent.service !== 'master-love-codex' || !intent.userId) throw new Error('PREPARED_OWNER_REQUIRED');
  const request = preparedGgulRequest(env, intent, '/api/master-love-codex/start');
  return startCodexSession(request, env, { userId: intent.userId }, await request.json(), null, true);
}
