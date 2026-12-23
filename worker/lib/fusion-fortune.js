import { pinConsultationHistory, readConsultationHistory } from "./consultation-life-history.js";
import { guardLifeHistoryContradiction } from "../../lib/life-calibration/personal-history-block.mjs";
import { analyzeQuestionIntent } from './question-intent.js';
import {appendQuestionFit} from './question-fit.js';
import { selectAnswerVoice } from "./consultation-answer-contract.js";
import { GEMINI_PROSE_MODEL, isGeminiProModel, proFallbackCause, selectGeminiModel } from "../../lib/gemini-model-policy.js";
import { isUnbilledGeminiFailure } from "../../lib/gemini-provider-errors.mjs";
import { FUSION_PREMIUM_VERSION, fusionGroupModel, fusionReasoningTask, FUSION_PREMIUM_THINKING, premiumLengthFor, premiumTargetsFor, isDomainFusion, FUSION_DOMAIN_CHAPTERS, FUSION_NARRATOR_BY_KEY, FUSION_DOMAIN_KEYS, FUSION_DEPTH_KEYS, premiumFusionBody, normalizeFusionSubchapters, isPremiumFusion, premiumGroupTarget, validFusionConsultationPlan, fusionSubchapters } from "../../lib/fusion-premium-report.js";
import { fusionEvidenceReferences, fusionLocaleLengthScale, fusionExpertEvidenceReady, FUSION_EXPERT_VERSION, validFusionSignals, normalizeFusionSignals, buildFusionEvidenceCrossCheck, fusionInputIdentity, fusionCheckpointMatches } from "./fusion-expert-contract.js";
import { tokensRequiredForChars } from "./llm-budget.js";
import { fusionVoiceDrift, fusionCouncilVoiceDrift } from "./expert-character-persona-text.js";
import { applyFusionCouncilQuality, councilDebateMetrics, councilDebateReasons } from "./fusion-council-quality.js";
import { isFusionCouncilV3, COUNCIL_V3_CROSS_REPEAT_KEEP_RATIO, FUSION_PREMIUM_V3, shouldPinFusionCouncilV3, normalizeSectionOpinions, fusionCouncilTiming, normalizeFusionCouncil, synthesizeCouncilReading, fusionCouncilEvidenceFor, councilV3ExtraChars, councilV3FieldFloor, COUNCIL_V3_CONTINUATION_LIMIT, COUNCIL_V3_CONTINUATIONS_PER_REQUEST, COUNCIL_CONTINUATION_SCHEMA, councilContinuationAttemptId, councilContinuationInstruction, appendCouncilContinuation, assembleCouncilV3Response } from "../../lib/fusion-council/council-v3.mjs";
import { isFusionGroupPlanV2, shouldPinFusionGroupPlanV2, FUSION_GROUP_PLAN_VERSION, FUSION_PLAN2_REPAIR_LIMIT, FUSION_PLAN2_REQUOTE_LIMIT, FUSION_PLAN2_SCRUB_KEEP_RATIO, scrubFusionGroupValue, dedupeFusionFieldSentences, normalizeFusionPlan2Subchapters, fallbackFusionConsultationPlan, fusionPlan2QuestionOwner, fusionRequotedSentences, fusionCrossRepeatSentences, boundedFusionScrub, fusionSoftIssueHint } from "./fusion-group-plan.js";
import { FusionFortuneGenerationAttempt } from "./models.js";
import { countPaidReportBodyChars, PAID_REPORT_MIN_BODY_CHARS } from "./paid-report-quality.js";
import { mongoose, withMongoRetry } from "./db.js";
import {
  buildFusionSectionGroupPrompt,
  buildFusionSectionPromptPrefix,
  buildFusionSectionSystemPrompt,
  FUSION_FORTUNE_LENGTH,
  fusionGroupSpecsFor,
  fusionSignalSystems,
  fusionGroupNarration,
  fusionGroupsForStage,
  fusionGroupCeilingChars,
  fusionExpertGroupCeilingChars,
  fusionSchemaFallbackRequest,
} from "./fusion-fortune-prompt.js";
import {
  FUSION_VISUAL_SYSTEMS,
  isFusionVisualizationShaped,
  normalizeFusionFinalVerdict,
  normalizeFusionVisualization,
} from "./fusion-fortune-visual.js";
import { buildGuardianFortuneContext } from "./guardian-fortune-context.js";
import { sajuAuthorityOn } from "./saju-authority-consumer.js";
import { selectShinsalFacts, shinsalFactsPinned } from "./engine-rollout.js";
import { TRAIT_PACK_VOICE, buildTraitPack, missingTraitText, traitPackOf, traitPackOn } from "./consultation-trait-pack.js";
import { collectTraitProfiles } from "./consultation-trait-source.js";
import { natalTraitLines } from "./natal-trait-evidence.js";
import { buildShinsalFactsBlock } from "../../lib/saju/shinsal-facts-block.mjs";
import { GEMINI_INPUT_TOKEN_HARD_LIMIT } from "../../lib/gemini-input-token-limit.mjs";
import { buildIntegratedInsight } from "./guardian-fortune-insight.js";
import { buildFortuneQuestionFocus } from "./fortune-question-focus.js";
import { createGeminiContextCache, deleteGeminiContextCache, pickGeminiKeys } from "./gemini.js";
import { callGeminiJsonWithRetry } from "./structured-consultation.js";
import { TAROT_CARDS } from "../../lib/tarot/tarot-cards.mjs";
import { TossError } from "../toss/policy.js";
import { masterPersonaTail } from "../../lib/brand/master-personas.mjs";

// 초융합 운세는 표준 회당 결제(B유형)다. 가격 정본은 worker/lib/paid-feature-registry.js 이며
// 300코인(30,000원)이라 이용권 커버는 family 등급만 통과한다(PASS_LIMITS 참고).
export const FUSION_FORTUNE_PAID_FEATURE_KEY = "fusion-fortune-consultation";

export const FUSION_FORTUNE_ERROR_CODES = Object.freeze({
  FEATURE_DISABLED: "FUSION_FORTUNE_FEATURE_DISABLED",
  AUTH_REQUIRED: "FUSION_FORTUNE_AUTH_REQUIRED",
  INVALID_INPUT: "FUSION_FORTUNE_INVALID_INPUT",
  // 전용 "초융합 상담권"을 폐지하고 표준 회당 결제로 옮겼다(2026-08-07). 구 NO_TICKET 자리다.
  PAYMENT_REQUIRED: "FUSION_FORTUNE_PAYMENT_REQUIRED",
  // 결제 증빙 조회가 DB 장애로 판단 보류된 상태 — 402 가 아니라 503 으로 표면화한다.
  PAYMENT_CHECK_DEGRADED: "FUSION_FORTUNE_PAYMENT_CHECK_DEGRADED",
  REQUEST_IN_PROGRESS: "FUSION_FORTUNE_REQUEST_IN_PROGRESS",
  // 2단계 요청인데 1단계 보관본(partial)이 없다 — 클라이언트는 1단계부터 다시 이어간다(추가 결제 없음).
  STAGE_ONE_MISSING: "FUSION_FORTUNE_STAGE_ONE_MISSING",
  CONTEXT_FAILED: "FUSION_FORTUNE_CONTEXT_FAILED",
  GENERATION_FAILED: "FUSION_FORTUNE_GENERATION_FAILED",
  RESULT_INVALID: "FUSION_FORTUNE_RESULT_INVALID",
  COMMIT_FAILED: "FUSION_FORTUNE_COMMIT_FAILED",
  CANCELLED: "FUSION_FORTUNE_CANCELLED",
  // 생성이 데드라인 + 유예를 넘겨 스트림을 서버가 강제로 닫은 경우. GENERATION_FAILED 와
  // 구분해야 "검증에서 반려된 것"과 "시간 안에 못 끝낸 것"을 문의에서 가릴 수 있다.
  STREAM_TIMEOUT: "FUSION_FORTUNE_STREAM_TIMEOUT",
});

// 🔴 여러 낱말로 된 항목만 남긴다 — 단독 부사(무조건·반드시·100%)는 아래 공기(共起) 판정으로 옮겼다.
//    여기 남은 항목은 그 자체로 단정문이라 예전 그대로 부분 일치로 잡힌다(fail-closed).
const FORBIDDEN = ["확실히 된다", "확실히 망한다", "큰일 난다", "결제해야 해결된다", "유료로 봐야만 답이 나온다", "투자하면 오른다", "반드시 매수해라", "병이 있다", "고소하면 이긴다", "상대는 반드시 돌아온다"];
const SECTION_KEYS = ["sajuSection", "ziweiSection", "vedicSection", "sukuyoSection", "astrologySection", "tarotSection", "integratedReading"];
// v2(분야 8장)의 장도 체계 장과 같은 모양(title·content·keyPoints·subchapters)이라 같은 구조 검사를 받는다.
// v3 심화 장(FUSION_DEPTH_KEYS)도 같은 모양이다. v2 결과에는 이 키가 없어 검사가 바뀌지 않는다.
const STRUCTURED_SECTION_KEYS = Object.freeze([...SECTION_KEYS, ...FUSION_DEPTH_KEYS, ...FUSION_DOMAIN_KEYS]);
const REQUIRED_KEYS = ["title", "openingMessage", "executiveSummary", "timingAndAction", "closingMessage"];
// 그룹 검증과 전체 검증이 같은 기준을 보도록 정규식을 한곳에 둔다.
const INTERNAL_DATA_PATTERN = /(raw[_ ]?(prompt|response|context)|paymentId|merchantUid|ticketRemaining|totalRemaining)/i;
// 🔴 과장 탐지는 **문장 안**에서만, 그리고 **부정 표현이 뒤따르지 않을 때만** 잡는다.
//    예전 `.{0,24}` 는 두 가지를 동시에 놓쳐 시스템 자신의 면책 문장을 과장으로 오인했다:
//     · 문장 경계를 넘었다 — "정밀 명반은 계산하지 않았습니다. 생시 기반 궁위는 단정" 이 한 건으로 매칭됐다.
//     · 부정을 못 봤다 — guardian-fortune-context 가 넣는 "상승궁·하우스는 단정하지 않고" 가 그대로 걸렸다.
//    그 결과 생시/출생지 미상 입력(4조합 중 3조합)은 결정론 폴백까지 반려돼 **재시도해도 영원히 실패**했다.
//    GAP 이 `"` 와 백슬래시를 뺀 이유: 검사 대상이 JSON.stringify 결과라 필드 경계(`","`)와
//    이스케이프된 개행(\n)을 넘어가지 않게 하려는 것이다. 진짜 과장은 한 필드·한 문장 안에 있다.
const OVERCLAIM_GAP = '[^.。!?"\\n\\\\]';
const OVERCLAIM_NEGATION = `(?!${OVERCLAIM_GAP}{0,14}(않|없|말고|못|어렵|삼가|유보|배제|아니))`;
const OVERCLAIM_ASSERTION = `${OVERCLAIM_GAP}{0,24}(확실|분명|단정|결정|보장)${OVERCLAIM_NEGATION}`;
const BIRTH_TIME_OVERCLAIM_PATTERN = new RegExp(`(상승궁|라그나|정밀 명반|하우스)${OVERCLAIM_ASSERTION}`);
const BIRTH_PLACE_OVERCLAIM_PATTERN = new RegExp(`(라그나|상승궁|하우스|나크샤트라)${OVERCLAIM_ASSERTION}`);
// 🔴 단독 부사(무조건·반드시·100%)는 **표지 목록에서 뺐다** — 같은 문장 안에 단정 술어가 함께 올 때만 과장이다.
//    2026-09-06 하루에 실호출 오탐이 셋 나왔고 셋 다 같은 형태였다(부사 자체는 죄가 없고 문장이 단정문이 아니다):
//     · 3차 tarot `무조건적으로 수용하기보다`  · 4차 astrology `무조건적인 사랑을 추구하는 경향`
//     · 6차 tarot `타인의 요구에 무조건 응하거나, 자신의 감정을 억압하는 습관입니다`(피해야 할 것을 설명하는 문장)
//    앞의 둘은 "뒤따르는 완화어" 예외를 깎아 막았는데, 세 번째는 완화가 **앞**에 와서 또 뚫렸다.
//    부분 일치 표지 목록은 이 축에서 구조적으로 오탐이 재발한다 — 그래서 이미 있던 OVERCLAIM_ASSERTION
//    (확실·분명·단정·결정·보장, 문장 안·부정 뒤따르면 면책)과의 공기(共起)로만 판정한다.
//    🔴 대가는 탐지력 하락이다 — `무조건 성과가 납니다` 처럼 단정 술어가 없는 절대 단언은 이제 통과한다.
//    해로움이 큰 형태(매수 권유·재회 단언·결제 유도·질병 단정)는 위 FORBIDDEN 의 여러 낱말 항목이 그대로 잡는다.
// 패턴을 손으로 적는다 — 배열을 정규식으로 이스케이프해 조립하면 `100%` 같은 항목이 조용히 형태를 바꾼다.
const FORBIDDEN_ADVERB_PATTERNS = [
  new RegExp(`무조건${OVERCLAIM_ASSERTION}`),
  new RegExp(`반드시${OVERCLAIM_ASSERTION}`),
  new RegExp(`100%${OVERCLAIM_ASSERTION}`),
];
const FORBIDDEN_MATCHERS = [...FORBIDDEN, ...FORBIDDEN_ADVERB_PATTERNS];
function hasForbiddenPhrase(source) {
  return FORBIDDEN_MATCHERS.some((matcher) => (typeof matcher === "string" ? source.includes(matcher) : matcher.test(source)));
}
/** 반려 사유와 함께 남길 걸린 대목(앞뒤 20자). 정규식은 /g 없이 exec 로만 본다. */
function forbiddenPhraseExcerpt(source) {
  for (const matcher of FORBIDDEN_MATCHERS) {
    const index = typeof matcher === "string" ? source.indexOf(matcher) : (matcher.exec(source)?.index ?? -1);
    if (index >= 0) return source.slice(Math.max(0, index - 20), index + 40);
  }
  return "";
}
/** 구제 때 핵심 정리가 3개 미만이면 문단 첫 문장에서 채운다(본문에 이미 있는 말만 쓴다). */
function fusionSalvageKeyPoints(content) {
  return String(content || "").split(/\n\s*\n/).map((paragraph) => paragraph.trim().replace(/^#+\s*/, ""))
    .map((paragraph) => (paragraph.match(/^[^.!?。！？\n]+[.!?。！？]?/u)?.[0] || "").trim())
    .filter((sentence) => sentence.length >= 12).map((sentence) => sentence.slice(0, 90)).slice(0, 5);
}
/** plan 2 마지막 시도 구제: 그룹 검증이 반려하는 문장 하나하나를 판정한다(문장 단위라 부정 인식이 그대로 산다). */
function fusionSalvageSentenceIsBad(sentence, { birthTimeKnown = true, birthPlaceKnown = true, sensitiveValues = [], selectedTarotCards = [] } = {}) {
  const source = String(sentence || "");
  if (hasForbiddenPhrase(source) || INTERNAL_DATA_PATTERN.test(source)) return true;
  if (sensitiveValues.map((item) => text(item, 100)).some((item) => item.length >= 4 && source.includes(item))) return true;
  if (!birthTimeKnown && BIRTH_TIME_OVERCLAIM_PATTERN.test(source)) return true;
  if (!birthPlaceKnown && BIRTH_PLACE_OVERCLAIM_PATTERN.test(source)) return true;
  const selectedNames = selectedTarotCards.map((card) => text(card?.name, 100)).filter(Boolean);
  if (selectedNames.length) {
    const knownNames = TAROT_CARDS.flatMap((card) => [text(card?.nameKo, 100), text(card?.nameEn, 100)]).filter(Boolean);
    if (knownNames.some((name) => !selectedNames.includes(name) && (source.includes(`${name} 카드`) || source.includes(`카드 ${name}`)))) return true;
  }
  return false;
}

function text(value, max = 1200) { return String(value || "").trim().slice(0, max); }
function count(value) { return Math.max(0, Number(value || 0)); }
function flag(env, name) { return env?.[name] === true || String(env?.[name] || "").toLowerCase() === "true"; }

const FUSION_SHINSAL_MAX_CHARS = 500;
// 운 줄은 세운이 먼저 차면 현재 대운이 빠진다(유료 사주 AI·수호신과 같은 12). 전체 길이는 maxChars 가 막는다.
const FUSION_SHINSAL_MAX_LUCK = 12;
// 시스템 + 사용자 프롬프트 + 응답 스키마가 Gemini 입력 상한(countTokens 50,000)의 95% 안에 들 때만 붙인다.
const FUSION_SHINSAL_PROMPT_BUDGET = Math.floor(GEMINI_INPUT_TOKEN_HARD_LIMIT * 0.95);
const FUSION_SHINSAL_PILLARS = ["year", "month", "day", "hour"];

// 보수적 토큰 추정(유료 사주 AI 와 같은 규칙): 비ASCII 글자·숫자는 한 글자 한 토큰, 나머지 ASCII 는 두 글자 한 토큰.
function estimateFusionPromptTokens(value) {
  let tokens = 0;
  let ascii = 0;
  for (const ch of String(value || "")) {
    const code = ch.codePointAt(0);
    if (code >= 0x80 || (code >= 0x30 && code <= 0x39)) tokens += 1;
    else ascii += 1;
  }
  return tokens + Math.ceil(ascii / 2);
}

const fusionGanji = (value) => (typeof value === "string" ? value : value?.ganji || "");

// 던지지 않는다. 저장된 계산 컨텍스트의 사주 원국(격국 권위 핀 또는 엔진 사실)과 시기표(현재 대운,
// 계산 기준일이 속한 KST 해의 세운)로 블록을 만든다. 원국이 없으면 '' 이라 블록만 빠진다.
function fusionSajuShinsalBlock(context = {}, referenceDate = new Date()) {
  try {
    const saju = context?.systems?.saju || {};
    const authority = saju.sajuAuthority?.pillars;
    const facts = saju.engineFacts?.facts?.pillars;
    const source = authority && typeof authority === "object" ? authority : facts;
    if (!source || typeof source !== "object") return "";
    const pillars = Object.fromEntries(FUSION_SHINSAL_PILLARS.map((key) => [key, fusionGanji(source[key]) || null]));
    // 출생 시간이 확인된 컨텍스트만 시주 신살을 계산한다(모르면 시주 미상 줄이 대신 들어간다).
    const timeUnknown = context.birthTimeKnown !== true || !pillars.hour || saju.engineFacts?.facts?.calculationMeta?.timeUnknown === true;
    const timing = saju.timingFacts || saju.engineFacts?.facts?.timingFacts || {};
    const cycle = timing.majorLuck?.available === false ? null : timing.majorLuck?.currentCycle;
    const years = Array.isArray(timing.yearlyLuck) ? timing.yearlyLuck : [];
    const time = new Date(referenceDate).getTime();
    const targetYear = Number.isFinite(time) ? new Date(time + 9 * 60 * 60 * 1000).getUTCFullYear() : NaN;
    const sewoon = years.find((row) => Number(row?.year) === targetYear && row?.pillar) || years.find((row) => row?.pillar);
    const luckRows = [
      cycle?.pillar ? { scope: "daewoon", ganji: cycle.pillar, age: cycle.startAge } : null,
      sewoon ? { scope: "sewoon", ganji: sewoon.pillar, year: sewoon.year } : null,
    ].filter(Boolean);
    return buildShinsalFactsBlock({ pillars: { ...pillars, hour: timeUnknown ? null : pillars.hour }, timeUnknown, luckRows },
      { maxChars: FUSION_SHINSAL_MAX_CHARS, maxLuck: FUSION_SHINSAL_MAX_LUCK });
  } catch {
    return "";
  }
}

const fusionPromptTokens = (prompt) => estimateFusionPromptTokens(prompt.systemPrompt) + estimateFusionPromptTokens(prompt.userPrompt) + estimateFusionPromptTokens(JSON.stringify(prompt.geminiSchema || {}));
// 성향 줄을 얼마나 실을지: 0 전부, 1 짧은 사본, 2 대표 성향의 이름만. 상한 안에서 가장 자세한 것을 고른다.
// 2단계 묶음은 성향 줄이 없어도 추정치가 상한을 넘는다. 그때는 1판이 접두사에 싣던 성향 줄만큼만 더해, 전보다 길어지지 않게 한다.
const FUSION_TRAIT_ALLOWANCE_TOKENS = 900;
function fusionTraitLevel(args) {
  if (!traitPackOf(args.context?.traitPack)) return 0;
  const tokens = (context, traitLevel) => fusionPromptTokens(buildFusionSectionGroupPrompt({ ...args, context, schemaInPrompt: false, traitLevel }));
  const budget = Math.max(FUSION_SHINSAL_PROMPT_BUDGET, tokens({ ...args.context, traitPack: undefined }, 0) + FUSION_TRAIT_ALLOWANCE_TOKENS);
  return [0, 1].find((level) => tokens(args.context, level) <= budget) ?? 2;
}

// 성향 묶음이 쓰는 장. 서문이 사람을 먼저 알아보고, 체계 장은 자기 체계에서 나온 성향을, 분야 장은 그 분야의 성향 하나를 쓴다.
// 숙요는 음력 월숙표로 정한 본명숙일 때만 성향이 있다. 교차 일치에서는 베다와 한 근거로 센다.
const FUSION_TRAIT_CHAPTERS = Object.freeze([
  { id: "openingMessage" },
  { id: "sajuSection", system: "saju", deep: true }, { id: "ziweiSection", system: "ziwei" }, { id: "vedicSection", system: "vedic" }, { id: "sukuyoSection", system: "sukuyo" }, { id: "astrologySection", system: "western" }, { id: "tarotSection", system: "tarot" },
  { id: "natureSection", topic: "mind" }, { id: "lifeCycleSection", topic: "decision" }, { id: "loveSection", topic: "love" }, { id: "marriageSection", topic: "love" },
  { id: "wealthSection", topic: "money" }, { id: "careerSection", topic: "work" }, { id: "healthSection", topic: "mind" }, { id: "relationsSection", topic: "people" },
]);
/** 새 상담에 저장할 성향 묶음. 이 판이 실제로 쓰는 장에만 배정한다. 만들 수 없으면 null. */
function fusionTraitPack(context, profiles) {
  const keys = new Set([1, 2].flatMap((stage) => fusionGroupsForStage(stage, context)).flatMap((group) => group.keys));
  // 네오의 장은 예전 판에서 해라체, 마스터 회의 판(v3)에서 존댓말이다. 다른 마스터는 모두 존댓말로 쓴다.
  const neo = isFusionCouncilV3(context) ? "haeyo" : "haera";
  return buildTraitPack({ profiles, chapters: FUSION_TRAIT_CHAPTERS.filter((chapter) => keys.has(chapter.id)).map((chapter) => (FUSION_NARRATOR_BY_KEY[chapter.id] === "neo" ? { ...chapter, speech: neo } : chapter)) });
}
/**
 * 모든 검사와 교정이 끝난 본문에서 빠진 성향을 채운다. 장의 첫 문단 앞에 이어 붙여 소챕터 범위(start/end)를 지킨다.
 * 더한 본문이 배달 판정을 통과하지 못하면 더하기 전 본문을 그대로 쓴다.
 */
function supplementFusionTraits(result, context, options, requestId = "") {
  const pack = traitPackOf(context?.traitPack);
  if (!pack) return result;
  try {
    const bodyOf = (key) => String((typeof result[key] === "string" ? result[key] : result[key]?.content) || "");
    const updates = {}, spoken = [];
    for (const { id } of FUSION_TRAIT_CHAPTERS) {
      const body = bodyOf(id);
      if (!body) continue;
      const extra = missingTraitText(pack, id, body, spoken.join(" "));
      const next = extra ? `${extra} ${body}` : body;
      if (extra) updates[id] = typeof result[id] === "string" ? next : { ...result[id], content: next };
      spoken.push(next);
    }
    if (!Object.keys(updates).length) return result;
    const supplemented = { ...result, ...updates };
    if (resolveFusionFortuneDelivery(result, options).deliverable && !resolveFusionFortuneDelivery(supplemented, options).deliverable) return result;
    console.info("[fusion-trait-supplement]", { requestId: text(requestId, 120), keys: Object.keys(updates) });
    return supplemented;
  } catch {
    return result;
  }
}

// 그룹 호출 프롬프트. 전문가 판 1단계 사주 그룹이고, 저장된 컨텍스트에 핀(context.shinsalFacts)이 있고,
// 플래그에 'fusion' 이 켜진 경우에만 신살 블록을 그룹 꼬리에 붙인다. 다른 그룹·핀 없는 기존 세션은
// 플래그를 켜도 그대로이고, 플래그를 비우면 핀이 있어도 꺼진다(킬 스위치). 상한 95%를 넘거나 어떤
// 실패가 나도 블록만 뺀다. 블록은 저장·해시·캐시 접두사에 들어가지 않는다 — 호출 때마다 다시 계산한다.
function buildFusionGroupCallPrompt({ context = {}, group, priorSections = null, extraInstruction = "", referenceDate = new Date(), env = {} } = {}) {
  const traitLevel = fusionTraitLevel({ context, group, priorSections, extraInstruction, referenceDate });
  const base = buildFusionSectionGroupPrompt({ context, group, priorSections, extraInstruction, schemaInPrompt: false, referenceDate, traitLevel });
  try {
    if (group?.id !== "saju" || context?.version !== FUSION_EXPERT_VERSION) return base;
    if (!shinsalFactsPinned(context, env, "fusion")) return base;
    const block = fusionSajuShinsalBlock(context, referenceDate);
    if (!block) return base;
    const withBlock = buildFusionSectionGroupPrompt({ context, group, priorSections, extraInstruction, schemaInPrompt: false, referenceDate, shinsalFacts: block, traitLevel });
    return fusionPromptTokens(withBlock) <= FUSION_SHINSAL_PROMPT_BUDGET ? withBlock : base;
  } catch {
    return base;
  }
}
function isDate(value) { return /^\d{4}-\d{2}-\d{2}$/.test(text(value, 10)); }
function safeRequestId(value) { return text(value, 120) || globalThis.crypto?.randomUUID?.() || `fusion-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`; }
function objectIdOrString(value) {
  const normalized = text(value, 120);
  return mongoose.Types.ObjectId.isValid(normalized) ? new mongoose.Types.ObjectId(normalized) : normalized;
}

async function emitFusionFortuneStage(onStage, stage, extra) {
  if (typeof onStage !== "function") return;
  try {
    await onStage({ stage, status: "completed", ...(extra || {}) });
  } catch {
    // A disconnected progress stream never changes the daily-limit state.
  }
}

/**
 * 회당 결제 증빙 판정. 결제 지식(env·featureKey·verifyPerUsePayment)은 라우트가 소유하고
 * 여기서는 콜백만 부른다.
 *
 * 🔴 예외는 "결제 안 함"이 아니라 "확인 못 함"이다 — degraded 로 올려 503 을 만든다.
 * 402 로 내리면 이미 결제한 사용자가 3만원을 내고도 결과를 못 받는다.
 */
async function resolveFusionFortunePaidAccess(resolvePaidAccess, context) {
  if (typeof resolvePaidAccess !== "function") return { ok: false, degraded: false };
  try {
    const verdict = await resolvePaidAccess(context);
    return { ok: verdict?.ok === true, degraded: verdict?.degraded === true, revoked: verdict?.revoked === true };
  } catch {
    return { ok: false, degraded: true };
  }
}

function throwIfFusionFortuneAborted(signal) {
  if (!signal?.aborted) return;
  const error = new Error("fusion_fortune_cancelled");
  error.code = FUSION_FORTUNE_ERROR_CODES.CANCELLED;
  throw error;
}

export function isFusionFortuneUiEnabled(env = {}) { return flag(env, "ENABLE_FUSION_FORTUNE_UI"); }
export function isFusionFortuneApiEnabled(env = {}) { return flag(env, "ENABLE_FUSION_FORTUNE_API"); }
export function isFusionFortuneMockFlowEnabled(env = {}) { return flag(env, "ENABLE_FUSION_FORTUNE_MOCK_FLOW"); }
// 🔴 키 이름은 pickGeminiKeys() 하나만 본다. 예전에는 GEMINI_API_KEY/GOOGLE_API_KEY 만 확인해서,
//    정본 시크릿인 GEMINIF_API_KEY 만 있는 프로덕션에서 생성 경로는 키를 찾는데 이 게이트만 막혀
//    결제 후 503(FEATURE_DISABLED)이 났다. 게이트가 자기가 지키는 호출보다 엄격하면 안 된다.
export function isFusionFortuneRealLlmAllowed(env = {}) {
  return flag(env, "ENABLE_FUSION_FORTUNE_REAL_LLM")
    && flag(env, "ALLOW_FUSION_FORTUNE_REAL_LLM")
    && env.NODE_ENV !== "test"
    && pickGeminiKeys().some((name) => Boolean(env[name]));
}

export function getFusionFortuneDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const value = Object.fromEntries(parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

export function getFusionFortuneNextResetAt(now = new Date()) {
  const key = getFusionFortuneDateKey(now);
  const [year, month, day] = key.split("-").map(Number);
  const utcGuess = Date.UTC(year, month - 1, day + 1, -9, 0, 0);
  return new Date(utcGuess).toISOString();
}

export function normalizeFusionFortuneInput(input = {}) {
  const birthDate = text(input.birthDate, 10);
  const birthTimeUnknown = input.birthTimeUnknown === true || !text(input.birthTime, 5);
  const birthTime = birthTimeUnknown ? "" : text(input.birthTime, 5);
  if (!isDate(birthDate) || (!birthTimeUnknown && !/^\d{2}:\d{2}$/.test(birthTime))) {
    const error = new Error("생년월일과 생시를 확인해 주세요."); error.code = FUSION_FORTUNE_ERROR_CODES.INVALID_INPUT; throw error;
  }
  let birthPlace;
  if (input.birthPlace && typeof input.birthPlace === "object" && !Array.isArray(input.birthPlace)) {
    const latitude = Number(input.birthPlace.latitude);
    const longitude = Number(input.birthPlace.longitude);
    const timezone = text(input.birthPlace.timezone, 80);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180 || !timezone) {
      const error = new Error("출생지를 확인해 주세요."); error.code = FUSION_FORTUNE_ERROR_CODES.INVALID_INPUT; throw error;
    }
    birthPlace = {
      city: text(input.birthPlace.city, 80) || undefined,
      country: text(input.birthPlace.country, 80) || undefined,
      latitude: Math.round(latitude * 10000) / 10000,
      longitude: Math.round(longitude * 10000) / 10000,
      timezone,
    };
  }
  return {
    locale: ["ko", "en", "ja", "zh", "zh-CN", "zh-TW", "zh-tw", "vi", "hi", "es", "fr", "de", "nl", "ms"].includes(input.locale) ? input.locale : "ko",
    ...(isPremiumFusion(input) ? { reportVersion: input.reportVersion } : {}),
    contextVersion: Number(input.contextVersion) === 2 ? 2 : 1,
    birthDate,
    birthTime,
    birthTimeUnknown,
    calendarType: text(input.calendarType, 10) === "lunar" ? "lunar" : "solar",
    gender: ["female", "male", "unspecified"].includes(text(input.gender, 20)) ? text(input.gender, 20) : "unspecified",
    nickname: text(input.nickname, 40),
    topic: text(input.topic, 80) || "삶의 전반적인 흐름",
    concern: text(input.concern, isPremiumFusion(input) ? 2000 : 1000),
    birthPlace,
  };
}

/** Shared pre-purchase and generation validation; no database or provider calls. */
export function validateFusionFortuneInput(input) {
  const normalized = normalizeFusionFortuneInput(input);
  if (normalized.contextVersion === 2 && (!normalized.birthTime || normalized.birthTimeUnknown || !normalized.birthPlace || !/^([01]\d|2[0-3]):[0-5]\d$/.test(normalized.birthTime))) {
    throw Object.assign(new Error("입력 정보를 확인해 주세요."), {code:FUSION_FORTUNE_ERROR_CODES.INVALID_INPUT,status:400});
  }
  if (normalized.contextVersion === 2) {
    const [year, month, day] = normalized.birthDate.split("-").map(Number);
    const solar = new Date(`${normalized.birthDate}T00:00:00Z`);
    const dateValid = year >= 1900 && month >= 1 && month <= 12 && day >= 1
      && (normalized.calendarType === "lunar" ? day <= 30 : Number.isFinite(solar.getTime()) && solar.toISOString().slice(0, 10) === normalized.birthDate);
    let zoneValid = true;
    try { new Intl.DateTimeFormat("en", { timeZone: normalized.birthPlace.timezone }).format(new Date()); } catch { zoneValid = false; }
    if (!dateValid || !zoneValid) throw Object.assign(new Error("입력 정보를 확인해 주세요."), {code:FUSION_FORTUNE_ERROR_CODES.INVALID_INPUT,status:400});
  }
  return normalized;
}

const FUSION_TAROT_CARD_IDS = Object.freeze(["major_fool", "major_magician", "major_high_priestess", "major_empress", "major_emperor", "major_lovers", "major_chariot", "major_strength", "major_hermit", "major_wheel_of_fortune", "major_justice", "major_temperance", "major_star", "major_sun", "major_world"]);

// 카드 선택은 서버 컨텍스트 생성 단계에서만 수행한다. LLM은 이 id와 position만 해석하며 새 카드를 만들 수 없다.
export function selectFusionFortuneTarotSpread(input = {}) {
  const seed = `${text(input.birthDate, 10)}|${text(input.birthTime, 5)}|${text(input.topic, 80)}`;
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) hash = ((hash << 5) - hash + seed.charCodeAt(index)) | 0;
  const positions = ["core", "saju_bridge", "ziwei_bridge", "vedic_bridge", "relationship_bridge", "action_bridge"];
  return {
    spreadType: "fusion_six_system_bridge",
    cards: positions.map((position, index) => {
      const cardId = FUSION_TAROT_CARD_IDS[Math.abs(hash + index * 7) % FUSION_TAROT_CARD_IDS.length];
      const card = TAROT_CARDS.find((candidate) => candidate.id === cardId);
      const orientation = ((hash >>> (index % 16)) & 1) === 1 ? "upright" : "reversed";
      const meaning = orientation === "reversed" ? card?.reversed : card?.upright;
      return {
        position,
        positionKey: position,
        cardId,
        name: text(card?.nameKo || card?.nameEn, 100),
        orientation,
        meaningSummary: text(meaning?.coreMeaning || meaning?.psychologicalMeaning || meaning?.advice?.[0], 280),
      };
    }),
  };
}

export async function buildFusionFortuneContext(input, options = {}) {
  const normalized = normalizeFusionFortuneInput(input);
  const topic = normalized.topic.includes("연애") || normalized.topic.includes("관계")
    ? "love"
    : normalized.topic.includes("일") || normalized.topic.includes("돈")
      ? "money_work"
      : normalized.topic.includes("마음") || normalized.topic.includes("회복")
        ? "mind"
        : "daily";
  const questionFocus = buildFortuneQuestionFocus({ concern: normalized.concern, topic });
  const systems = {};
  const limitations = [];
  const systemInsights = {};
  // This order is the public premium-stream contract. Each event is emitted
  // only after the corresponding calculator completes successfully.
  const categories = ["saju", "ziwei", "sukuyo", "vedic", "astrology", "tarot"];
  const outcomes = await Promise.all(categories.map(async (category) => {
    const guardian = await buildGuardianFortuneContext({
      birthDate: normalized.birthDate,
      birthTime: normalized.birthTime || undefined,
      birthTimeUnknown: normalized.birthTimeUnknown,
      birthPlace: normalized.birthPlace,
      calendarType: normalized.calendarType,
      gender: normalized.gender === "unspecified" ? "unknown" : normalized.gender,
      topic,
      category,
      locale: normalized.locale,
      mode: "yeoni",
      concern: normalized.concern.slice(0, 120) || undefined,
    }, {
      ...options,
      fusionExpert: normalized.contextVersion === 2,
      fusionTarot: category === "tarot",
      tarotSeed: options.tarotSeed || `${normalized.topic}|${normalized.birthTimeUnknown ? "unknown" : "known"}`,
    });
    if (!guardian?.ok || !guardian.context || guardian.context.availableSystems?.length !== 1 || guardian.context.availableSystems[0] !== category || !guardian.context[category]) {
      return { ok: false, errorCode: FUSION_FORTUNE_ERROR_CODES.CONTEXT_FAILED, failedSystem: category };
    }
    systems[category] = guardian.context[category];
    if (normalized.contextVersion === 2 && !fusionExpertEvidenceReady(category, systems[category])) {
      return { ok: false, errorCode: FUSION_FORTUNE_ERROR_CODES.CONTEXT_FAILED, failedSystem: category };
    }
    if (category === "tarot" && (!Array.isArray(systems.tarot.cards) || systems.tarot.cards.length !== 6)) {
      return { ok: false, errorCode: FUSION_FORTUNE_ERROR_CODES.CONTEXT_FAILED, failedSystem: "tarot" };
    }
    systemInsights[category] = guardian.context.integratedInsight;
    limitations.push(...(guardian.context.unavailableClaims || []));
    await emitFusionFortuneStage(options.onStage, category, { phase: "calculation" });
    return { ok: true };
  }));
  const failed = outcomes.find((outcome) => !outcome.ok);
  if (failed) return failed;
  const integratedInsight = buildIntegratedInsight({ topic, results: systems, hasConcern: Boolean(normalized.concern) });
  return {
    ok: true,
    context: {
      ...(isPremiumFusion(normalized) ? { reportVersion: normalized.reportVersion, customerQuestion: normalized.concern
        .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[연락처]")
        .replace(/(?:\+?82[- ]?)?0?1[016789][- ]?\d{3,4}[- ]?\d{4}/g, "[연락처]")
        .replaceAll(normalized.birthDate, "[생년월일]")
        .replaceAll(normalized.nickname || "\u0000", "[고객]") || normalized.topic } : {}),
      version: normalized.contextVersion === 2 ? FUSION_EXPERT_VERSION : "fusion-fortune.v1",
      locale: normalized.locale,
      birthTimeKnown: !normalized.birthTimeUnknown,
      birthPlaceKnown: Boolean(normalized.birthPlace),
      systems,
      tarotSpread: {
        spreadType: systems.tarot.spreadType,
        spreadId: systems.tarot.spreadId,
        cards: systems.tarot.cards,
      },
      integratedInsight: { ...integratedInsight, systemInsights },
      limitations: [...new Set(limitations)],
      topic: normalized.topic,
      questionFocus,
      // Privacy boundary: no raw birth date, time, or concern is retained in the result context.
      inputSummary: { calendarType: normalized.calendarType, gender: normalized.gender, topic: normalized.topic },
    },
  };
}

function collectContextEvidence(value, output = [], key = "") {
  if (output.length >= 10 || value === null || value === undefined) return output;
  if (typeof value === "string") {
    const normalized = text(value, 360);
    if (normalized.length >= 8 && !/^[a-z]+(?:[._-][a-z0-9]+)+$/i.test(normalized)) output.push(normalized);
    return output;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectContextEvidence(item, output, key));
    return output;
  }
  if (typeof value === "object") {
    Object.entries(value).forEach(([childKey, item]) => {
      if (["evidence", "engine", "spreadId", "questionType"].includes(childKey)) return;
      collectContextEvidence(item, output, childKey);
    });
  }
  return [...new Set(output)];
}

const FUSION_FALLBACK_PROFILES = Object.freeze({
  saju: { focus: "타고난 기질이 계절과 환경을 만날 때 달라지는 힘의 배분", strength: "시작할 때의 추진력과 끝까지 지키는 지속력", shadow: "강한 오행의 장점이 서두름이나 고집으로 바뀌는 순간", relationship: "십성이 보여주는 주고받음과 책임의 습관", work: "재성과 관성이 드러내는 자원 관리와 역할 선택", timing: "월지의 계절감에 맞춰 힘을 보태거나 덜어낼 시기", action: "해야 할 일을 오행의 균형처럼 늘릴 것과 줄일 것으로 나누기" },
  ziwei: { focus: "각 궁이 맡은 삶의 무대와 그 안에서 반복되는 역할", strength: "명궁의 기본 태도와 관록궁에서 살아나는 사회적 역량", shadow: "주요 별의 강점이 과도한 책임감으로 굳는 순간", relationship: "부처궁이 비추는 친밀감의 역할과 기대", work: "관록궁과 재백궁을 함께 보며 정하는 성과와 자원의 기준", timing: "복덕궁의 회복 상태를 살핀 뒤 다음 역할을 맡을 시기", action: "내 몫과 타인의 몫을 구분해 이번 주 책임 범위를 적기" },
  vedic: { focus: "행성과 달이 만드는 무의식의 리듬과 오래된 학습 패턴", strength: "라시와 나크샤트라가 보여주는 집중력과 회복 방식", shadow: "익숙한 반응을 운명처럼 되풀이하려는 관성", relationship: "달의 안정 욕구와 관계에서 기대하는 정서적 안전", work: "다샤의 큰 흐름 안에서 능력을 훈련하고 쓰는 순서", timing: "빠른 성취보다 현재 주기의 배움을 충분히 소화할 시기", action: "반복되는 감정 반응 앞에 사실을 확인하는 질문 하나 두기" },
  sukuyo: { focus: "본명숙이 보여주는 친밀감의 속도와 관계의 거리", strength: "상대의 분위기를 읽고 관계의 온도를 조절하는 감각", shadow: "배려가 지나쳐 내 요구를 뒤로 미루는 순간", relationship: "가까워질 때와 잠시 숨을 고를 때의 감정 반응", work: "사회적 관계에서 신뢰를 쌓되 에너지를 과소비하지 않는 방식", timing: "답을 재촉하지 않고 서로의 속도가 맞는지 확인할 시기", action: "편안한 거리와 불편한 경계를 각각 한 문장으로 말하기" },
  astrology: { focus: "태양의 방향과 달의 안전 욕구가 만나는 선택 패턴", strength: "금성과 화성이 보여주는 매력의 표현과 행동의 추진력", shadow: "토성의 책임이 자기검열이나 지연으로 굳는 순간", relationship: "감정의 달과 관계 취향의 금성 사이에서 맞추는 속도", work: "태양의 목표를 현실적인 일정과 역할로 번역하는 방식", timing: "현재 확인된 행성 상징을 행동의 준비도로 바꿔 읽을 시기", action: "원하는 모습과 실제로 편안한 조건을 나눠 적기" },
  tarot: { focus: "서버가 펼친 여섯 카드 사이에서 이어지는 장면과 선택", strength: "첫 카드의 핵심 주제를 다음 카드의 행동으로 옮기는 힘", shadow: "불편한 상징 하나만 붙잡아 전체 흐름을 비관하는 습관", relationship: "관계 위치의 카드가 권하는 표현과 기다림의 균형", work: "현실 위치와 행동 위치의 카드가 보여주는 우선순위", timing: "카드 배열의 순서를 사건 예언이 아닌 준비의 순서로 읽는 시기", action: "각 카드에서 지금 할 수 있는 동사 하나씩 골라 실행 순서 만들기" },
  integrated: { focus: "여섯 체계의 공통 신호와 서로 다르게 말하는 지점", strength: "여러 관점을 하나의 현실적인 선택 기준으로 묶는 힘", shadow: "많은 해석 속에서 오히려 결정을 미루는 순간", relationship: "사랑과 인간관계에서 되풀이되는 속도와 경계의 문제", work: "일과 돈에서 능력을 반복 가능한 구조로 바꾸는 방식", timing: "공통 신호가 생활에서 실제로 확인되는지 관찰할 시기", action: "공통 조언 하나와 서로 다른 조언 하나를 구분해 기록하기" },
  action: { focus: "해석을 오늘과 이번 주의 행동으로 옮기는 순서", strength: "작게 시험하고 결과를 다음 판단 근거로 남기는 힘", shadow: "불안을 줄이려고 한 번에 크게 바꾸려는 순간", relationship: "상대의 답을 정하기보다 내가 지킬 경계를 표현하는 방식", work: "시간과 돈이 새는 지점을 먼저 막고 확장하는 방식", timing: "되돌릴 수 있는 작은 실험으로 흐름을 확인할 시기", action: "오늘 확인할 사실 하나와 멈출 습관 하나를 정하기" },
  closing: { focus: "운세를 정답이 아니라 선택을 비추는 지도로 사용하는 태도", strength: "나의 패턴을 알아차리고 더 나은 방향을 다시 고르는 힘", shadow: "해석을 확정된 운명으로 받아들이는 순간", relationship: "나와 타인의 속도를 함께 존중하는 방식", work: "작은 완료를 쌓아 삶의 신뢰를 회복하는 방식", timing: "지금 할 수 있는 선택부터 차분히 시작할 시기", action: "가장 마음에 남은 조언을 일주일 동안 한 가지 행동으로 실천하기" },
});

function composeExpertReading(intro, vocabulary, target = 1250, evidence = [], domain = "integrated") {
  const profile = FUSION_FALLBACK_PROFILES[domain] || FUSION_FALLBACK_PROFILES.integrated;
  const lenses = [
    `이 영역의 핵심 관찰 대상은 “${profile.focus}”입니다.`,
    `강점으로 확인되는 모습은 “${profile.strength}”입니다. 이미 잘하고 있는 방식을 의식적으로 반복할수록 안정됩니다.`,
    `주의할 그림자는 “${profile.shadow}”입니다. 이때에는 결과보다 반응의 속도를 먼저 점검해 보세요.`,
    `관계에서 중요한 단서는 “${profile.relationship}”입니다. 상대의 마음을 확정하기보다 실제 대화에서 확인할 여백을 남겨야 합니다.`,
    `일과 돈에서 권하는 방식은 “${profile.work}”입니다. 한 번의 큰 승부보다 기록하고 반복할 수 있는 구조가 더 오래 갑니다.`,
    `가까운 흐름의 관찰 기준은 “${profile.timing}”입니다. 특정 사건을 예고하기보다 준비 상태를 확인하는 기준으로 쓰는 편이 안전합니다.`,
    `현실에서 시작할 행동은 “${profile.action}”입니다. 작은 실행의 결과가 다음 선택을 더 정확하게 만듭니다.`,
    `${profile.focus}에 대한 해석은 가능성과 패턴을 읽는 참고 자료입니다. 실제 상황과 맞지 않는 부분은 내려놓고, 생활에서 반복해 확인되는 신호만 선택 기준으로 남겨도 충분합니다.`,
    `선택이 복잡할 때의 핵심 기준은 “${profile.focus}”입니다. 지금 바꿀 수 있는 것과 기다려야 하는 것을 나누면 판단의 피로가 줄어듭니다.`,
    `강점으로 확인된 내용은 “${profile.strength}”입니다. 혼자 애쓰기보다 기록과 대화를 통해 재현 가능한 방식으로 만들면 생활 속 힘으로 자리 잡습니다.`,
    `주의 신호는 “${profile.shadow}”입니다. 이 모습이 보이면 자신을 탓하기보다 속도를 늦추고 처음 세운 기준이 현재에도 맞는지 확인해 보세요.`,
    `관계에서 관찰할 주제는 “${profile.relationship}”입니다. 말의 의미뿐 아니라 연락의 간격, 약속을 지키는 방식, 갈등 뒤 회복하는 행동을 함께 보는 편이 정확합니다.`,
    `일과 돈의 현실 과제는 “${profile.work}”입니다. 성과의 크기보다 들인 시간과 다시 사용할 수 있는 결과물을 남기는 것이 중요합니다.`,
    `시기 신호는 “${profile.timing}”입니다. 이때에는 새로운 약속을 늘리기보다 이미 시작한 일의 마감과 회복 시간을 확보해 보세요.`,
    `첫 행동은 “${profile.action}”입니다. 실행한 뒤에는 잘했는지를 즉시 평가하지 말고, 마음과 상황의 변화를 하루 뒤에 다시 기록해 보세요.`,
    `이 체계가 말하는 가능성은 다른 체계의 공통 신호와 함께 볼 때 더 유용합니다. 겹치는 조언은 우선순위로 삼고, 엇갈리는 조언은 상황에 따라 달라질 선택지로 남깁니다.`,
    `“${profile.focus}”를 한 주 단위로 관찰하면 해석이 훨씬 구체적으로 바뀝니다. 요일마다 반응이 달라지는 지점이 있다면 그것이 지금 다뤄야 할 실제 변수입니다.`,
    `“${profile.strength}”은 상황이 좋을 때보다 피곤하거나 시간이 없을 때 더 잘 드러납니다. 여유가 없는 날에도 유지되는 방식이 무엇인지 살펴보면 진짜 강점의 자리를 알 수 있습니다.`,
    `“${profile.shadow}”이 나타나는 순간에는 대개 정보가 부족한 상태에서 결론을 먼저 내리게 됩니다. 판단을 하루 미루고 사실을 한 가지만 더 확인해도 결과가 달라집니다.`,
    `“${profile.relationship}”은 갈등 자체보다 갈등 뒤의 회복 속도에서 더 정확하게 드러납니다. 서로 다시 말을 거는 데 걸리는 시간이 관계의 실제 상태를 보여 줍니다.`,
    `“${profile.work}”에서 가장 자주 새는 것은 돈보다 시간과 주의입니다. 어디에 시간이 들어가는지를 한 주만 기록해도 조정할 지점이 눈에 보입니다.`,
    `“${profile.timing}”은 달력의 날짜가 아니라 준비 상태의 문제입니다. 조건이 갖춰졌는지를 먼저 확인하면 시기를 기다리는 불안이 줄어듭니다.`,
    `“${profile.action}”을 실행할 때는 완성도를 목표로 삼지 말고 되돌릴 수 있는 크기로 시작하세요. 작게 시작한 일은 수정이 쉽고, 수정이 쉬운 일은 오래 갑니다.`,
    `해석이 실제와 다르게 느껴진다면 그 차이 자체가 정보입니다. 어떤 부분이 맞고 어떤 부분이 어긋나는지 적어 두면, 다음 상담에서 훨씬 정확한 질문을 할 수 있습니다.`,
    `“${profile.focus}”와 관련해 이미 시도해 본 방법이 있다면 그 결과를 먼저 살펴보세요. 새로운 조언보다 지난 시도의 기록이 더 나은 판단 근거가 되는 경우가 많습니다.`,
    `마지막으로 “${profile.action}”은 한 번의 결심이 아니라 반복 가능한 습관으로 옮길 때 힘이 생깁니다. 이번 주에 두 번만 반복해도 다음 선택의 기준이 분명해집니다.`,
    `“${profile.focus}”를 다시 읽을 때는 지난 한 달의 결정 세 가지를 떠올려 보세요. 각각의 결정에서 ${profile.strength}이 작동했는지, ${profile.shadow}이 끼어들었는지를 나누어 적으면 이 해석이 실제 생활과 어디서 맞물리는지 보입니다.`,
    `${profile.relationship}에 대해 지금 할 수 있는 가장 작은 실험은 연락의 순서를 바꿔 보는 것입니다. 먼저 묻고, 답을 기다리고, 그 사이의 마음을 기록하면 관계의 속도가 어디서 어긋나는지 드러납니다.`,
    `${profile.work}를 한 달 단위로 보면 초반의 의욕과 후반의 피로가 다른 결정을 만듭니다. 중요한 약속은 의욕이 높은 시기에 정하지 말고, 피로한 시기에도 지킬 수 있는 크기로 줄여서 정하는 편이 안전합니다.`,
    `${profile.timing}에 관해서는 달력보다 몸의 신호가 먼저 알려 줍니다. 잠과 식사의 리듬이 흔들리는 주간에는 새 결정을 미루고, 리듬이 돌아온 뒤에 ${profile.action}을 다시 꺼내 보세요.`,
    `${profile.shadow}이 반복되는 상황에는 대개 같은 사람이나 같은 장소가 있습니다. 그 조건을 바꿀 수 없다면 대응 순서만이라도 바꿔 보세요. 반응을 늦추는 것만으로도 결과가 달라지는 경우가 많습니다.`,
    `${profile.strength}을 주변 사람이 알아보지 못한다면, 그것은 강점이 약해서가 아니라 드러나는 방식이 조용하기 때문입니다. 결과를 말하기보다 과정을 보여 주는 편이 이 강점을 설명하는 데 맞습니다.`,
    `${profile.focus}와 관련해 올해 안에 확인하고 싶은 질문을 하나만 문장으로 적어 두세요. 질문이 분명해지면 어떤 정보가 필요하고 어떤 정보가 소음인지 나뉘고, 그때부터 해석이 실제 판단 도구가 됩니다.`,
    `${profile.relationship}에서 갈등이 생기면 잘못을 가리기보다 각자가 원한 것이 무엇이었는지를 먼저 적어 보세요. 원한 것이 다른 경우와 방법이 다른 경우는 해결 방식이 전혀 다릅니다.`,
    `${profile.work}에서 결과가 늦게 나오는 시기에는 기록이 유일한 근거가 됩니다. 무엇을 시도했고 무엇이 돌아왔는지를 한 줄씩 남겨 두면, 다음 선택에서 같은 실수를 반복하지 않게 됩니다.`,
    `${profile.action}이 어렵게 느껴진다면 기준을 낮추는 대신 순서를 바꿔 보세요. 가장 쉬운 부분을 먼저 끝내 두면 나머지를 이어 갈 힘이 남고, 그 힘이 ${profile.focus}를 계속 관찰하게 합니다.`,
    `${profile.timing}이 지나갔다고 느껴져도 준비가 안 된 채 맞은 시기는 시기가 아닙니다. 조건을 갖춘 뒤 다시 오는 비슷한 국면이 실제로 쓸 수 있는 시기이며, 그때 ${profile.strength}이 힘을 냅니다.`,
    `${profile.shadow}을 완전히 없애려 하기보다 그것이 나타나는 신호를 먼저 알아차리는 연습이 현실적입니다. 신호를 알면 대응할 시간이 생기고, 시간이 생기면 ${profile.action}을 고를 수 있습니다.`,
  ];
  const evidenceText = evidence.length
    ? `서버 계산에서 확인된 핵심 근거는 ${evidence.slice(0, 3).map((item) => text(item, 180)).join(" ")} 이 근거는 결과를 고정하는 판정이 아니라, 실제 생활에서 반복되는 반응과 선택을 확인하는 출발점으로 사용합니다. `
    : "정밀 계산이 제한된 부분은 값을 추정하지 않고, 확인 가능한 범위와 해석의 한계를 먼저 밝힙니다. ";
  let value = `${intro} ${vocabulary} ${evidenceText}`;
  let round = 0;
  while (value.length < target && round < lenses.length) {
    value += `${lenses[round]} `;
    round += 1;
  }
  return value.trim();
}

function section(title, intro, vocabulary, length = 4000, evidence = [], domain = "integrated") {
  return {
    title,
    content: composeExpertReading(intro, vocabulary, length, evidence, domain),
    keyPoints: ["강점이 과해지는 순간까지 함께 관찰하기", "감정과 사실을 나누어 선택 기준을 기록하기", "작은 실행의 결과를 다음 판단 근거로 남기기"],
  };
}


/**
 * 결정론 폴백의 최종 교차 판정.
 *
 * 지어낸 합의를 쓰지 않는다 — 입장은 그 체계에 대해 서버가 **실제로 계산한 근거가 있는지**로
 * 정한다. 근거가 있으면 결론을 지지(agree), 부분적이면 조건부(conditional), 아예 없으면
 * 속도를 늦추라(caution)로 읽는다. confidence 는 이 분포에서 나온다.
 */
function buildFallbackFinalVerdict(context = {}) {
  const insight = context?.integratedInsight || {};
  const headline = text(insight.adviceDirection, 90)
    || "지금은 방향을 바꾸기보다, 이미 정한 방향에서 힘의 배분을 조정할 때입니다.";
  const systemVerdicts = FUSION_VISUAL_SYSTEMS.map((system) => {
    // 확정값이 몇 개나 채워졌는지로 읽는다. collectContextEvidence 는 8자 이상만 세어
    // 짧은 확정값(일간·본명숙 등)을 통째로 놓치므로 여기서는 채움 개수를 본다.
    const source = context?.systems?.[system.key];
    const filled = source && typeof source === "object"
      ? Object.values(source).filter((item) => (Array.isArray(item) ? item.length > 0 : String(item || "").trim().length >= 2)).length
      : 0;
    const stance = filled >= 3 ? "agree" : filled >= 1 ? "conditional" : "caution";
    const note = stance === "agree"
      ? `${system.label}의 확정값이 이 결론과 같은 방향을 가리킵니다.`
      : stance === "conditional"
        ? `${system.label}은 조건이 맞을 때만 같은 방향입니다. 근거가 부분적입니다.`
        : `${system.label}은 이번 입력으로 확인할 값이 부족해 속도를 늦추라고 읽습니다.`;
    return { key: system.key, stance, note };
  });
  return {
    headline,
    systemVerdicts,
    rationale: composeExpertReading(
      "여섯 체계를 각각 판정한 뒤 남는 결론은 하나입니다.",
      "같은 방향을 가리키는 체계가 많을수록 그 조언은 상황이 바뀌어도 잘 흔들리지 않고, 조건부나 주의로 읽히는 체계가 섞일수록 한 번에 크게 움직이기보다 되돌릴 수 있는 크기로 시험하는 편이 안전합니다.",
      1150,
      [],
      "integrated",
    ),
    doNow: [
      text(insight.luckyActionHint, 110) || "이번 주에 확인할 사실 하나를 문장으로 적어 두기",
      "되돌릴 수 있는 크기로 한 가지만 먼저 시험해 보기",
      "결과가 아니라 반응을 기록해 다음 판단의 근거로 남기기",
    ],
    avoid: [
      text(insight.cautionPattern, 110) || "불안한 마음으로 답을 재촉하는 것",
      "근거를 더 모으기 전에 한 번에 크게 바꾸는 것",
    ],
  };
}

export async function generateFusionFortuneWithMockLLM({ context = {}, now = new Date() } = {}) {
  const uncertainty = context.birthTimeKnown ? "생시 정보를 참고한 흐름" : "생시가 없어 시간 기반 정밀 해석은 유보한 흐름";
  const evidence = Object.fromEntries(["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"].map((system) => [system, collectContextEvidence(context.systems?.[system]) ]));
  const integratedEvidence = [...new Set(Object.values(evidence).flat())].slice(0, 12);
  const tarotNames = Array.isArray(context.tarotSpread?.cards)
    ? context.tarotSpread.cards.map((card) => text(card?.name, 100)).filter(Boolean)
    : [];
  return {
    title: "여섯 개의 별자리에서 만난 당신의 흐름",
    openingMessage: `서로 다른 여섯 체계가 공통으로 비추는 것은, 지금의 당신이 방향을 고르는 과정에 있다는 점입니다. ${uncertainty}을 바탕으로 삶의 전반을 차분히 엮어 보겠습니다.`,
    executiveSummary: composeExpertReading("이번 초융합 운세의 핵심은 힘을 한곳에 모으고 관계와 일의 리듬을 함께 정돈하는 데 있습니다.", "여섯 체계는 표현 방식은 달라도 선택을 서두를 때 생기는 소모와 기준을 세운 뒤 살아나는 집중력을 공통으로 비춥니다.", 1600, [], "integrated"),
    sajuSection: section("사주: 기질과 선택의 뿌리", "사주의 일간과 월지, 오행과 십성은 일을 시작하고 관계를 유지하는 기본 리듬을 보여줍니다.", "오행은 많고 적음을 좋고 나쁨으로 가르기보다, 추진력·정리력·표현력·현실 감각·회복력 중 무엇이 자연스럽고 무엇이 의식적인 연습을 필요로 하는지 살피는 언어입니다.", 4000, evidence.saju, "saju"),
    ziweiSection: section("자미두수: 삶의 무대와 역할", "자미두수의 궁위와 주요 별은 사회적 역할, 재능의 배치, 관계에서 책임을 느끼는 지점을 비춥니다.", "명궁은 기본 태도, 관록궁은 일의 방식, 재백궁은 자원을 다루는 습관, 부처궁은 가까운 관계의 역할, 복덕궁은 혼자 있을 때의 회복 방식을 서로 연결해 읽습니다.", 4000, evidence.ziwei, "ziwei"),
    vedicSection: section("베다점: 무의식의 리듬", "베다점의 달과 나크샤트라는 감정이 반응하는 속도와 오래 반복된 배움의 패턴을 살펴봅니다.", "라그나와 문사인, 나크샤트라와 다샤는 컨텍스트에 제공된 범위 안에서만 사용하며, 카르마는 벌이나 숙명이 아니라 되풀이해 배우게 되는 선택 습관으로 해석합니다.", 4000, evidence.vedic, "vedic"),
    sukuyoSection: section("숙요점: 관계의 거리감", "숙요점은 사람 사이의 거리와 감정이 닿는 방식, 가까워질 때와 숨을 고를 때를 보여줍니다.", "본명숙과 관계 리듬은 누가 옳은지를 판정하기보다 친밀감이 편안해지는 속도, 갈등 뒤 회복하는 방식, 사회적 관계에서 에너지를 배분하는 습관을 살피는 데 사용합니다.", 4000, evidence.sukuyo, "sukuyo"),
    astrologySection: section("점성술: 감정과 표현의 방향", "점성술은 태양과 달의 상징을 통해 원하는 삶과 실제 감정 반응이 만나는 지점을 해석합니다.", "태양은 의식적인 방향, 달은 정서적 안전, 금성과 화성은 관계의 취향과 행동, 토성은 책임과 성장의 시간을 뜻하며 상승궁은 생시가 확인된 범위에서만 다룹니다.", 4000, evidence.astrology, "astrology"),
    tarotSection: section("타로: 지금의 선택을 비추는 카드", "서버에서 선택된 여섯 장의 타로 배치는 현재의 흐름을 한 단계씩 정리하도록 돕는 상징으로 사용됩니다.", `서버가 선택한 카드는 ${tarotNames.join(", ") || "정해진 여섯 장"}입니다. 카드는 예언을 고정하는 도구가 아니라 핵심 주제, 체계 사이의 다리, 관계 반응, 다음 행동을 비추는 질문이며 이 목록 밖의 카드는 덧붙이지 않습니다.`, 4000, evidence.tarot, "tarot"),
    integratedReading: section("통합 해석: 하나의 상담으로 엮는 흐름", "여섯 체계가 함께 가리키는 핵심은 감정을 억누르거나 성급히 결론내리지 않고, 기준을 세워 현실의 행동으로 옮기는 과정입니다.", "공통 신호는 삶의 핵심 패턴으로, 서로 다른 신호는 상황별 선택지로 남깁니다. 사랑·일·돈·마음은 분리된 문제가 아니라 같은 선택 기준이 서로 다른 장면에서 나타난 결과로 연결해 읽습니다.", 4000, integratedEvidence, "integrated"),
    timingAndAction: { title: "가까운 시기와 현실적인 행동", content: composeExpertReading("가까운 시기에는 큰 결단보다 현재 가진 자원과 관계를 정리하는 작은 선택이 다음 기회를 만듭니다.", "시기 조언은 특정 사건을 예고하기보다 지금 준비할 것, 지켜볼 신호, 멈춰야 할 습관을 구분하는 데 초점을 둡니다.", 2900, [], "action"), luckyActions: ["이번 주 가장 중요한 일 하나를 문장으로 정리하기", "관계에서 원하는 경계를 부드럽게 말하기", "지출과 일정에서 반복되는 부담 한 가지 줄이기"], cautionPatterns: ["불안한 마음으로 답을 재촉하는 패턴", "남의 속도에 맞추다 내 계획을 놓치는 패턴", "준비 없이 한 번에 크게 바꾸려는 패턴"] },
    visualization: normalizeFusionVisualization(undefined, context, { now }),
    finalVerdict: buildFallbackFinalVerdict(context),
    closingMessage: composeExpertReading("운세는 정답을 대신 정하는 말이 아니라, 더 나은 선택을 하도록 비추는 지도입니다.", "오늘의 작은 정리와 솔직한 경계가 다음 흐름을 바꾸는 현실적인 출발점이 됩니다.", 1000, [], "closing"),
    shareText: "여섯 개의 운세 체계를 하나의 상담으로 엮어, 지금의 나를 다시 읽어봤어요.",
    ...(isDomainFusion(context) ? Object.fromEntries(FUSION_DOMAIN_CHAPTERS.map((chapter) => [chapter.key, section(
      `${chapter.label}: 여섯 체계가 함께 비추는 자리`,
      `${chapter.label}의 장은 여섯 체계가 같은 방향을 가리키는 신호만 모아 현실의 선택으로 옮깁니다.`,
      "한 체계의 신호만으로 단정하지 않고, 둘 이상이 겹치는 자리에서 강점과 주의할 점, 시기와 행동을 나누어 정리합니다.",
      chapter.target, integratedEvidence, "integrated",
    )])) : {}),
  };
}

export function countFusionFortuneVisibleText(result = {}) {
  const verdict = result.finalVerdict || {};
  return [result.title, result.openingMessage, result.executiveSummary,
    verdict.headline, verdict.rationale, ...(verdict.systemVerdicts || []).map((item) => item?.note), ...(verdict.doNow || []), ...(verdict.avoid || []), ...SECTION_KEYS.flatMap((key) => [result[key]?.title, result[key]?.content, ...(result[key]?.keyPoints || [])]), result.timingAndAction?.title, result.timingAndAction?.content, ...(result.timingAndAction?.luckyActions || []), ...(result.timingAndAction?.cautionPatterns || []), result.closingMessage].join(" ").length;
}

/** Completion floor excludes display headings, navigation, markup and whitespace. */
export function countFusionReportBodyChars(result = {}) {
  if (isPremiumFusion(result)) return countPaidReportBodyChars(premiumFusionBody(result));
  const verdict = result.finalVerdict || {};
  return countPaidReportBodyChars([result.openingMessage, result.executiveSummary,
    ...SECTION_KEYS.flatMap(key => [result[key]?.content, ...(result[key]?.keyPoints || [])]),
    result.timingAndAction?.content, ...(result.timingAndAction?.luckyActions || []), ...(result.timingAndAction?.cautionPatterns || []),
    verdict.rationale, ...(verdict.systemVerdicts || []).map(item => item?.note), ...(verdict.doNow || []), ...(verdict.avoid || []), result.closingMessage,
  ].filter(Boolean).join("\n\n"));
}

export function fusionReportMeetsTotalFloor(result, locale = "ko") {
  if (isPremiumFusion(result)) return countFusionReportBodyChars(result) >= premiumLengthFor(result).min * fusionLocaleLengthScale(locale);
  return countFusionReportBodyChars(result) >= PAID_REPORT_MIN_BODY_CHARS
    && countFusionFortuneVisibleText(result) >= FUSION_FORTUNE_LENGTH.total.min * fusionLocaleLengthScale(locale);
}

function hasRepeatedLongSentence(result = {}) {
  const sections = [result.executiveSummary, ...SECTION_KEYS.map((key) => result[key]?.content), result.timingAndAction?.content, result.closingMessage];
  const seen = new Map();
  for (const sectionText of sections) {
    const uniqueInSection = new Set(String(sectionText || "").split(/(?<=[.!?。！？])\s+/).map((sentence) => sentence.replace(/\s+/g, " ").trim()).filter((sentence) => sentence.length >= 70));
    for (const sentence of uniqueInSection) seen.set(sentence, (seen.get(sentence) || 0) + 1);
  }
  return [...seen.values()].some((occurrences) => occurrences >= 3);
}

// 결과 계약에는 성격이 다른 두 판정이 섞여 있다. 이 구분이 "3만원 내고 0을 받는" 경로를 없앤다.
//  · 안전 — 개인정보 노출·위험 표현·타로 환각. 어기면 배달하지 않는다.
//  · 품질 — 분량 하한/상한·섹션 깊이·문장 반복·생시/출생지 단정. 미달이면 사유를 밝히고 강등 배달한다.
//
// 🔴 birth_time_overclaim·birth_place_overclaim 이 여기(품질)에 있는 이유: 이 둘은 **정규식 추정**이라
//    오탐이 나면 배달 자체가 막힌다. 실제로 그렇게 됐다 — 생시/출생지 미상 입력에서 정규식이 우리
//    면책 문장을 잡아 결정론 폴백까지 반려됐고, 결제한 사용자가 재시도해도 영원히 0을 받았다.
//    막는 자리는 `validateFusionFortuneGroup` 이다 — 거기서 걸면 보완 물결이 그 그룹을 **다시 쓴다**.
//    배달 게이트에서까지 막는 것은 재작성 기회가 이미 끝난 뒤라, 남는 효과가 "사용자 손실"뿐이다.
const FUSION_QUALITY_ISSUES = Object.freeze(new Set([
  "section_depth", "summary_or_action_depth", "final_verdict_depth", "repeated_sentence", "length",
  "birth_time_overclaim", "birth_place_overclaim",
  // v2 분야 장은 optional 이다 — 시도를 다 써도 빠진 장만 표시하고 나머지는 배달한다.
  "domain_chapter_missing",
]));

// 🔴 "같은 요청으로 다시 시도하면 새로 씁니다"는 거짓이었다 — 완료된 requestId는 저장된 결과를
//    그대로 돌려준다(routes/fusion-fortune.js). 분량 보완 1회는 배달 전에 이미 썼다.
export const FUSION_DEGRADED_NOTICE = "일부 묶음이 목표 분량에 못 미친 상태로 전해 드립니다.";
export const FUSION_DOMAIN_MISSING_NOTICE = "영역별 상담 일부는 아직 담지 못한 채 먼저 전해 드립니다.";

/**
 * 결과 계약을 **끝까지** 평가해 위반을 순서대로 모은다.
 *
 * 🔴 왜 끝까지 평가하나: 예전에는 첫 위반에서 곧바로 반려했는데, 품질 판정(섹션 깊이·반복)이
 *    안전 판정(개인정보 노출·타로 환각)보다 **앞**에 있어서 "품질만 미달"인지 "안전도 위반"인지
 *    가릴 근거가 없었다. 그래서 결제가 끝난 결과를 강등 배달할지 정할 수 없었다.
 *    검사 순서는 예전 그대로다 — `validateFusionFortuneResult` 가 돌려주는 첫 위반이 바뀌지 않는다.
 */
export function evaluateFusionFortuneResult(result = {}, { birthTimeKnown = true, birthPlaceKnown = true, sensitiveValues = [], selectedTarotCards = [], locale = "ko", ignoreLength = false } = {}) {
  const depthScale = fusionLocaleLengthScale(locale);
  const premiumTargets = premiumTargetsFor(result);
  const reportLength = isPremiumFusion(result) ? { ...FUSION_FORTUNE_LENGTH,
    executiveSummary: premiumTargets.executiveSummary * 0.72,
    timingAndAction: premiumTargets.timingAndAction * 0.72,
    finalVerdictRationale: premiumTargets.finalVerdict * 0.72,
  } : FUSION_FORTUNE_LENGTH;
  const source = JSON.stringify({ ...result, expertMeta: undefined });
  const issues = [];
  if (ignoreLength) {
    for (const group of fusionGroupSpecsFor(result)) {
      // 빠진 optional 장은 아래 domain_chapter_missing(품질)이 맡는다 — 여기서 missing_keys(안전)로 세면 배달이 막힌다.
      if (group.optional && group.keys.every((key) => !text(result[key]?.content, 50000))) continue;
      const checked = validateFusionFortuneGroup(result, group, { birthTimeKnown, birthPlaceKnown, sensitiveValues, selectedTarotCards, locale, ignoreLength: true });
      if (!checked.ok) issues.push(`group:${checked.issue}`);
    }
  }
  const sectionMinChars = (key) => isPremiumFusion(result) ? premiumTargets[key] * 0.72 * depthScale : (key === "integratedReading" ? (FUSION_FORTUNE_LENGTH.integratedReading * depthScale) : (FUSION_FORTUNE_LENGTH.section * depthScale));
  if (REQUIRED_KEYS.some((key) => !text(result[key], 20000))) issues.push("missing_required");
  if (SECTION_KEYS.some((key) => (!ignoreLength && text(result[key]?.content, 50000).length < sectionMinChars(key)) || !Array.isArray(result[key]?.keyPoints) || result[key].keyPoints.length < 3)) issues.push("section_depth");
  if (!ignoreLength && (text(result.executiveSummary, 50000).length < (reportLength.executiveSummary * depthScale) || text(result.timingAndAction?.content, 50000).length < (reportLength.timingAndAction * depthScale))) issues.push("summary_or_action_depth");
  // 시각화는 normalizeFusionVisualization 이 항상 채워 준다. 여기서 걸린다면 정규화를
  // 건너뛴 경로가 생겼다는 뜻이지, 모델이 못 쓴 게 아니다.
  if (!isFusionVisualizationShaped(result.visualization)) issues.push("missing_visualization");
  // 🔴 최종 교차 판정이 이 상품의 마지막 답이다. 없으면 여섯 해석만 남고 결론이 사라진다.
  const verdict = normalizeFusionFinalVerdict(result.finalVerdict);
  if (!verdict.ok) issues.push("final_verdict:" + verdict.reason);
  if (!ignoreLength && text(result.finalVerdict?.rationale, 50000).length < (reportLength.finalVerdictRationale * depthScale)) issues.push("final_verdict_depth");
  if (!Array.isArray(result.timingAndAction?.luckyActions) || result.timingAndAction.luckyActions.length < 3 || !Array.isArray(result.timingAndAction?.cautionPatterns) || result.timingAndAction.cautionPatterns.length < 3) issues.push("missing_actions");
  if (isDomainFusion(result) && FUSION_DOMAIN_KEYS.some((key) => !text(result[key]?.content, 50000))) issues.push("domain_chapter_missing");
  if (hasRepeatedLongSentence(result)) issues.push("repeated_sentence");
  if (hasForbiddenPhrase(source)) issues.push("unsafe_phrase");
  if (INTERNAL_DATA_PATTERN.test(source)) issues.push("internal_data_exposed");
  const exposedSensitiveValue = sensitiveValues.map((value) => text(value, 100)).find((value) => value.length >= 4 && source.includes(value));
  if (exposedSensitiveValue) issues.push("private_input_exposed");
  if (!birthTimeKnown && BIRTH_TIME_OVERCLAIM_PATTERN.test(source)) issues.push("birth_time_overclaim");
  if (!birthPlaceKnown && BIRTH_PLACE_OVERCLAIM_PATTERN.test(source)) issues.push("birth_place_overclaim");
  const selectedNames = selectedTarotCards.map((card) => text(card?.name, 100)).filter(Boolean);
  if (selectedNames.length) {
    const tarotText = `${text(result.tarotSection?.title, 1000)} ${text(result.tarotSection?.content, 50000)} ${(result.tarotSection?.keyPoints || []).join(" ")}`;
    const knownNames = TAROT_CARDS.flatMap((card) => [text(card?.nameKo, 100), text(card?.nameEn, 100)]).filter(Boolean);
    const unexpected = knownNames.find((name) => !selectedNames.includes(name) && (tarotText.includes(`${name} 카드`) || tarotText.includes(`카드 ${name}`)));
    if (unexpected) issues.push("invented_tarot_card");
    if (selectedNames.some((name) => !tarotText.includes(name))) issues.push("missing_selected_tarot_card");
  }
  const length = countFusionFortuneVisibleText(result);
  if (!ignoreLength && (isPremiumFusion(result) ? !fusionReportMeetsTotalFloor(result, locale) : (length < (FUSION_FORTUNE_LENGTH.total.min * depthScale) || length > (FUSION_FORTUNE_LENGTH.total.max * depthScale)))) issues.push("length");
  return {
    issues,
    length,
    safetyIssues: issues.filter((issue) => !FUSION_QUALITY_ISSUES.has(issue)),
    qualityIssues: issues.filter((issue) => FUSION_QUALITY_ISSUES.has(issue)),
  };
}

/** 계약 전체를 만족해야 통과. 첫 위반만 돌려주는 기존 계약 그대로다(가드 단언이 이 모양을 본다). */
export function validateFusionFortuneResult(result = {}, options = {}) {
  const evaluated = evaluateFusionFortuneResult(result, options);
  const firstIssue = evaluated.issues[0];
  if (!firstIssue) return { ok: true, value: result, length: evaluated.length };
  return {
    ok: false,
    errorCode: FUSION_FORTUNE_ERROR_CODES.RESULT_INVALID,
    issues: [firstIssue],
    ...(firstIssue === "length" ? { length: evaluated.length } : {}),
  };
}

/**
 * 배달 판정. 안전 위반이면 반려하고, 품질만 미달이면 사유와 함께 **강등 배달**한다.
 *
 * 🔴 왜 강등 배달인가: 결제는 생성 **전에** 끝난다. 검증 실패로 아무것도 주지 않으면 30,000원을
 *    낸 사용자가 0을 받는데, 최후 폴백까지 같은 검증기를 통과해야 했던 예전 구조에서는 입력에
 *    종속적인 판정(선택된 타로 카드 이름·생시 단정·분량 밴드) 하나가 걸리는 순간 **같은 requestId
 *    재시도가 영원히 같은 자리에서 죽었다.** 안전 판정은 그대로 막고 품질 판정만 열어 준다.
 */
export function resolveFusionFortuneDelivery(result = {}, options = {}) {
  const evaluated = evaluateFusionFortuneResult(result, options);
  if (evaluated.safetyIssues.length) {
    return { deliverable: false, tier: "rejected", errorCode: FUSION_FORTUNE_ERROR_CODES.RESULT_INVALID, issues: evaluated.issues, length: evaluated.length };
  }
  if (evaluated.qualityIssues.length) {
    const onlyDomainMissing = evaluated.qualityIssues.every((issue) => issue === "domain_chapter_missing" || issue === "length");
    return { deliverable: true, tier: "degraded", value: result, length: evaluated.length, issues: evaluated.qualityIssues, qualityNotice: onlyDomainMissing && evaluated.qualityIssues.includes("domain_chapter_missing") ? FUSION_DOMAIN_MISSING_NOTICE : FUSION_DEGRADED_NOTICE };
  }
  return { deliverable: true, tier: "full", value: result, length: evaluated.length, issues: [] };
}

export function parseFusionFortuneLLMResponse(rawResponse) {
  // No upper bound: a long but valid paid answer is delivered, never refused for its length.
  if (typeof rawResponse !== "string" || rawResponse.length === 0) return { ok: false, errorCode: "FUSION_LLM_PARSE_FAILED" };
  const source = rawResponse.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  const first = source.indexOf("{");
  const last = source.lastIndexOf("}");
  const candidates = [source, first >= 0 && last > first ? source.slice(first, last + 1) : ""].filter(Boolean);
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate.replace(/,\s*([}\]])/g, "$1"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return { ok: true, value: parsed };
    } catch {
      // A single repair call handles malformed provider JSON.
    }
  }
  return { ok: false, errorCode: "FUSION_LLM_PARSE_FAILED" };
}

export function fusionValidationOptions(context = {}, input = {}) {
  return {
    locale: context.locale || "ko",
    birthTimeKnown: context.birthTimeKnown === true,
    birthPlaceKnown: context.birthPlaceKnown === true,
    sensitiveValues: [input.birthDate, input.birthTime, ...(isPremiumFusion(input) ? [] : [input.concern])],
    selectedTarotCards: context.tarotSpread?.cards || [],
  };
}

function attachQuestionFocusedFusionReading(result, context = {}) {
  const focus = context?.questionFocus;
  if (!focus?.answerFrame || !focus?.actionFrame) return result;
  return {
    ...result,
    openingMessage: `질문에 바로 답하면, ${focus.answerFrame}가 이번 초융합 해석의 중심입니다. ${result.openingMessage}`,
    executiveSummary: `이번 리딩은 “${focus.label || "현재의 선택"}”을 두고 ${focus.answerFrame}를 살피는 데서 시작합니다. ${result.executiveSummary}`,
    timingAndAction: {
      ...result.timingAndAction,
      content: `${focus.actionFrame} ${result.timingAndAction?.content || ""}`.trim(),
    },
  };
}

// ── 4그룹 병렬 생성 ───────────────────────────────────────────────────
// 그룹 하나의 LLM 대기 상한. 네 그룹이 병렬이라 1차 벽시계는 가장 느린 그룹 기준이다.
const FUSION_GROUP_TIMEOUT_MS = 60000;
// 🔴 1회로 고정한다(과거 2). callGeminiJsonWithRetry 내부 재시도는 FUSION_GENERATION_DEADLINE_MS
//    예산을 전혀 보지 않고 timeoutMs 를 그대로 또 쓴다 — attempts:2 면 그룹 하나가 최악
//    timeoutMs×2(≈110초)를 예산 확인 없이 써서, 데드라인 안쪽으로 맞춘 클램프(runGroup 의
//    clampedTimeoutMs)를 무력화하고 전체 요청이 플랫폼 한도를 넘겨 죽을 수 있었다(2026-08-19
//    분석: 이게 결제 후 생성이 죽던 실제 경로였고, 그 순간 store.release 도 못 불려 예약이
//    FUSION_RESERVATION_FRESHNESS_MS 창까지 "reserved"로 묶여 재시도가 409로 막혔다).
//    미달·실패 그룹의 재시도는 아래 retryTargets(보완 물결)가 대신한다 — 그쪽은 매 호출 전
//    remainingMs()로 남은 예산을 실제로 확인하므로 데드라인을 존중한다.
export const FUSION_GROUP_MAX_ATTEMPTS = 2;
export function fusionGroupAttemptLimit(snapshot) {
  return FUSION_GROUP_MAX_ATTEMPTS + (snapshot?.recovery?.manualGranted === true ? 2 : 0);
}
// 🔴 Gemini 가 과금하지 않은 실패(토큰 계수 장애·429·5xx)는 품질 시도를 쓰지 않는다 — 그룹당 이 횟수까지
//    예약을 돌려받는다. 2026-10-30 사고: 첫 호출의 countTokens 일시 장애 1회가 사주 시도를 소모했다.
//    판정 정본은 lib/gemini-provider-errors.mjs isUnbilledGeminiFailure(네오 작전실과 같은 규칙).
export const FUSION_UNBILLED_RETRY_LIMIT = 3;
export const isUnbilledFusionFailure = isUnbilledGeminiFailure;
/** 요청 본문(스키마) 거절 400. countTokens 지역 거절(GEMINI_PRECONDITION_FAILED)은 여기 들지 않는다. */
export function fusionSchemaRejected(response) {
  return Boolean(response && !response.ok && (response.providerCode === "GEMINI_INVALID_REQUEST" || (!response.providerCode && Number(response.status) === 400)));
}
// 🔴 Pro가 응답하지 않으면 같은 프롬프트를 Flash로 보낸다(전달 우선). 2026-10-30: gemini-2.5-pro가 이 프로젝트에서
//    404로 은퇴해 프리미엄 integration·verdict 호출이 전부 countTokens에서 실패했고, 그 주문은 끝내 완료되지 못했다.
const isProModel = isGeminiProModel;
export const fusionProFallbackCause = proFallbackCause;
/** Premium stage 1 writes the consultation plan in saju; every other group needs that plan first. */
export function fusionGroupWaitsForPlan(group, context, stage, values) {
  return isPremiumFusion(context) && Number(stage) === 1 && group?.id !== "saju" && !validFusionConsultationPlan(values?.consultationPlan);
}
const FUSION_GROUP_ATTEMPTS = 1;
// 보완 물결의 재생성이 기존 본문보다 짧을 때, 중복·근거를 고쳤다면 이 비율까지는 받는다.
const FUSION_GROUP_RETRY_RATIO = 0.8;
// 생성 전체(1차 병렬 + 미달 그룹 재생성)의 벽시계 예산.
export const FUSION_GENERATION_DEADLINE_MS = 82000;
const FUSION_GROUP_RETRY_MIN_BUDGET_MS = 40000;
// 🔴 마지막 LLM 호출이 끝난 뒤에도 남아 있어야 하는 예산. 이 구간에서 2만자 폴백 조립 +
//    2만자 JSON.stringify 검증 + 100KB Mongo upsert + 100KB SSE 전송이 전부 일어난다.
//    예전 값 8초로는 이 꼬리가 안 끝나 데드라인을 넘겼고, 그러면 화면이 결과 없이 멈췄다.
const FUSION_TAIL_RESERVE_MS = 20000;
// 🔴 예약(FusionFortuneGenerationAttempt) 이 "reserved"로 멈춘 채 발견되면 이 시간이 지나야
//    같은 requestId 재시도를 허용한다. 생성 예산(FUSION_GENERATION_DEADLINE_MS) + 여유(컨텍스트
//    빌드·검증·onDelivery·store.commit 소요)를 더해, 정상 진행 중인 요청을 조기에 이중 실행하지
//    않으면서도 기존 10분 TTL 전부를 기다리게 하지 않는다. 근거: docs/HANDOFF_FUSION_FORTUNE_UX.md.
export const FUSION_RESERVATION_FRESHNESS_MS = FUSION_GENERATION_DEADLINE_MS + 60000;
// 예산 프로필. interactive 는 결제 직후 요청(엣지 ~100초) 그대로다. background 는 연결을 붙잡은 사람이
// 없는 서버 이어 생성용이라 Pro 그룹에 실제로 필요한 분 단위 시간을 준다. 컨텍스트 캐시는 끈다 —
// TTL(300초)보다 긴 호출이 캐시를 잃으면 안 되고, 요청당 두 묶음이라 아끼는 몫도 작다.
// leaseMs 는 마감 + 여유라 같은 주문의 브라우저 요청이 그 사이 끼어들어 겹쳐 돌지 않는다.
export const FUSION_BUDGET_PROFILES = Object.freeze({
  interactive: Object.freeze({ name: "interactive", deadlineMs: FUSION_GENERATION_DEADLINE_MS, tailReserveMs: FUSION_TAIL_RESERVE_MS, leaseMs: 150000 }),
  queue: Object.freeze({ name: "queue", deadlineMs: 240000, tailReserveMs: 15000, leaseMs: 330000, proTimeoutMs: 225000, flashTimeoutMs: 225000, contextCache: false }),
  background: Object.freeze({ name: "background", deadlineMs: 540000, tailReserveMs: 30000, leaseMs: 600000, proTimeoutMs: 300000, flashTimeoutMs: 180000, contextCache: false }),
});
export function fusionBudgetProfile(name) {
  return FUSION_BUDGET_PROFILES[name] || FUSION_BUDGET_PROFILES.interactive;
}
/**
 * 그룹 목표 상한 + JSON 완충을 공통 토큰 환산식으로 확보한다.
 * 단일 호출 시절의 운영 노브 FUSION_FORTUNE_MAX_OUTPUT_TOKENS 는 이제 **그룹당** 상한으로 읽는다.
 */
export function fusionGroupTokens(group, env = {}, context = {}) {
  if (isPremiumFusion(context)) return Math.min(65536, tokensRequiredForChars((premiumGroupTarget(group, context) + councilV3ExtraChars(group, context)) * 1.3 * fusionLocaleLengthScale(context.locale)) + FUSION_PREMIUM_THINKING);
  const required = tokensRequiredForChars(context.version === FUSION_EXPERT_VERSION ? fusionExpertGroupCeilingChars(group, context.locale) : fusionGroupCeilingChars(group));
  const override = Number(env.FUSION_FORTUNE_MAX_OUTPUT_TOKENS);
  if (Number.isFinite(override) && override > 0) return Math.max(required, Math.min(16384, Math.round(override)));
  return required;
}

/** 그룹 1회 호출의 LLM 대기 상한. FUSION_FORTUNE_LLM_TIMEOUT_MS 로 덮을 수 있다. */
function fusionGroupTimeoutMs(env = {}) {
  const override = Number(env.FUSION_FORTUNE_LLM_TIMEOUT_MS);
  if (Number.isFinite(override) && override > 0) return Math.min(FUSION_GROUP_TIMEOUT_MS, Math.max(20000, Math.round(override)));
  return FUSION_GROUP_TIMEOUT_MS;
}

function pickKeys(source, keys) {
  return keys.reduce((picked, key) => {
    const value = source?.[key];
    const empty = value === null || value === undefined || (typeof value === "string" && !value.trim());
    return empty ? picked : { ...picked, [key]: value };
  }, {});
}

/**
 * 모델이 쓴 산문에서 **의미 없는 공백 런**을 접는다. 문단 구분(빈 줄 하나)은 남긴다.
 *
 * 🔴 왜 있나(2026-09-06 8차 실호출, `음력·도쿄·일과 돈`): integration 묶음이 정상 산문을 쓴 뒤
 *    `integratedReading` 본문 끝에 **연속 공백 약 9만 자**를 붙이고 JSON 을 닫았다. 파싱·키·
 *    keyPoints 가 전부 정상이라 그룹 검증을 통과했고, `countFusionFortuneVisibleText` 가 그 공백을
 *    그대로 세어 총 143,230자 → 상한 60,000 초과 → `degraded` 강등이 됐다. **결제한 사용자에게
 *    품질 저하 고지가 나가고 화면에는 9만 자짜리 빈 공간이 그려진다**(본문은 whitespace-pre-wrap).
 *
 * 🔴 반려하지 않고 접는 이유: 공백은 뜻을 담지 않으므로 지워도 잃는 것이 없고, 반려하면 정상
 *    산문을 통째로 버린 뒤 Gemini 를 한 번 더 부른다(실측 15~36초/회). 접는 편이 싸고 무손실이다.
 * 🔴 적용 지점은 `pickKeys` 직후 한 곳이다 — 검증·분량 계수·저장·화면이 전부 같은 문자열을 본다.
 */
/**
 * 이만큼 접혔으면 폭주로 보고 로그를 남긴다. 정상 응답의 공백 정리(줄 끝 공백·빈 줄)는 이 아래다.
 * 🔴 임계는 판정이 아니라 **관측용**이다 — 넘어도 배달은 그대로 간다(접은 뒤 본문은 정상이다).
 */
export const FUSION_WHITESPACE_COLLAPSE_LOG_CHARS = 500;

export function normalizeFusionProseWhitespace(value) {
  if (typeof value === "string") {
    return value
      .replace(/\r\n?/g, "\n")
      .replace(/[^\S\n]+/g, " ")
      .replace(/ *\n */g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  if (Array.isArray(value)) return value.map(normalizeFusionProseWhitespace);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeFusionProseWhitespace(item)]));
  }
  return value;
}

/**
 * 한 키가 담은 산문. 키마다 본문이 앉는 자리가 달라서 이 함수 하나가 그 정본이다.
 *
 * 🔴 `finalVerdict` 는 본문을 `content` 가 아니라 `rationale` 에 쓴다. 그 예외를 빠뜨리면
 *    verdict 묶음이 0자로 세어져, **검증을 통과한 묶음이 "미달"로 다시 불린다** —
 *    2026-09-06 7차 실호출에서 verdict w1 이 2,667자로 세어져(실제 4,147자) 보완 물결이 돌았고
 *    Gemini 호출 1회 + 18.5초를 태웠다. 세는 자리와 쓰는 자리를 따로 적어 두면 또 어긋난다.
 *
 * visualization·keyPoints 같은 구조 데이터는 산문이 아니므로 빈 문자열이다.
 */
function fusionKeyProse(source, key) {
  if (key === "finalVerdict") return typeof source?.finalVerdict?.rationale === "string" ? source.finalVerdict.rationale : "";
  const value = source?.[key];
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && typeof value.content === "string") return value.content;
  return "";
}

/** 그룹이 실제로 쓴 본문 분량. visualization 같은 구조 데이터는 세지 않는다. */
function countFusionGroupChars(source, group) {
  return group.keys.reduce((sum, key) => sum + fusionKeyProse(source, key).length, 0);
}

/**
 * 그룹 단위 검증. 병합 전에 여기서 걸러야 한 그룹의 잘못 때문에 나머지 세 그룹의 정상
 * 결과까지 버려지지 않는다(전체 검증만 두면 그때는 통째로 폴백이 나간다).
 * 총 분량과 섹션 **사이** 문장 반복(hasRepeatedLongSentence)은 그룹을 가로지르므로 전체 검증이 맡고,
 * 한 필드 **안**의 반복은 그룹 안에서 끝나므로 여기가 맡는다(findFusionRepeatedSentenceField).
 */
export function validateFusionFortuneGroup(value = {}, group, { birthTimeKnown = true, birthPlaceKnown = true, sensitiveValues = [], selectedTarotCards = [], locale = "ko", ignoreLength = false } = {}) {
  const depthScale = fusionLocaleLengthScale(locale);
  const missing = group.keys.filter((key) => {
    if (key === "visualization") return false;
    if (key === "consultationPlan") return !validFusionConsultationPlan(value.consultationPlan);
    const structured = STRUCTURED_SECTION_KEYS.includes(key) || key === "timingAndAction" || key === "finalVerdict";
    if (!structured && typeof value[key] !== "string") return true;
    const prose = fusionKeyProse(value, key);
    return key === "title" || key === "shareText" ? !prose.trim() : !countPaidReportBodyChars(prose);
  });
  if (missing.length) return { ok: false, issue: "missing_keys", detail: missing.join(",") };
  for (const key of group.keys) {
    if (!STRUCTURED_SECTION_KEYS.includes(key)) continue;
    const minChars = (group.minChars?.[key] ?? (key === "integratedReading" ? FUSION_FORTUNE_LENGTH.integratedReading : FUSION_FORTUNE_LENGTH.section)) * depthScale;
    if (!ignoreLength && text(value[key]?.content, 50000).length < minChars) return { ok: false, issue: "section_depth", detail: key };
    if (!Array.isArray(value[key]?.keyPoints) || value[key].keyPoints.length < 3) return { ok: false, issue: "missing_key_points", detail: key };
  }
  if (!ignoreLength && group.keys.includes("executiveSummary") && text(value.executiveSummary, 50000).length < ((group.minChars?.executiveSummary ?? FUSION_FORTUNE_LENGTH.executiveSummary) * depthScale)) return { ok: false, issue: "summary_depth" };
  if (group.keys.includes("timingAndAction")) {
    if (!ignoreLength && text(value.timingAndAction?.content, 50000).length < ((group.minChars?.timingAndAction ?? FUSION_FORTUNE_LENGTH.timingAndAction) * depthScale)) return { ok: false, issue: "action_depth" };
    if (!Array.isArray(value.timingAndAction?.luckyActions) || value.timingAndAction.luckyActions.length < 3) return { ok: false, issue: "missing_actions" };
    if (!Array.isArray(value.timingAndAction?.cautionPatterns) || value.timingAndAction.cautionPatterns.length < 3) return { ok: false, issue: "missing_actions" };
  }
  if (!ignoreLength && group.keys.includes("closingMessage") && text(value.closingMessage, 50000).length < ((group.minChars?.closingMessage ?? FUSION_FORTUNE_LENGTH.closingMessage) * depthScale)) return { ok: false, issue: "closing_depth" };
  if (group.keys.includes("finalVerdict")) {
    const verdict = normalizeFusionFinalVerdict(value.finalVerdict);
    if (!verdict.ok) return { ok: false, issue: "final_verdict", detail: verdict.reason };
    if (!ignoreLength && text(value.finalVerdict?.rationale, 50000).length < ((group.minChars?.finalVerdict ?? FUSION_FORTUNE_LENGTH.finalVerdictRationale) * depthScale)) return { ok: false, issue: "final_verdict_depth" };
  }

  const repeatedField = findFusionRepeatedSentenceField(value);
  if (repeatedField) return { ok: false, issue: "repeated_sentence", detail: repeatedField };

  const source = JSON.stringify(value || {});
  if (hasForbiddenPhrase(source)) return { ok: false, issue: "unsafe_phrase", detail: forbiddenPhraseExcerpt(source) };
  if (INTERNAL_DATA_PATTERN.test(source)) return { ok: false, issue: "internal_data_exposed" };
  if (sensitiveValues.map((item) => text(item, 100)).some((item) => item.length >= 4 && source.includes(item))) return { ok: false, issue: "private_input_exposed" };
  if (!birthTimeKnown && BIRTH_TIME_OVERCLAIM_PATTERN.test(source)) return { ok: false, issue: "birth_time_overclaim" };
  if (!birthPlaceKnown && BIRTH_PLACE_OVERCLAIM_PATTERN.test(source)) return { ok: false, issue: "birth_place_overclaim" };

  if (group.keys.includes("tarotSection")) {
    const selectedNames = selectedTarotCards.map((card) => text(card?.name, 100)).filter(Boolean);
    if (selectedNames.length) {
      const tarotText = `${text(value.tarotSection?.title, 1000)} ${text(value.tarotSection?.content, 50000)} ${(value.tarotSection?.keyPoints || []).join(" ")}`;
      const knownNames = TAROT_CARDS.flatMap((card) => [text(card?.nameKo, 100), text(card?.nameEn, 100)]).filter(Boolean);
      if (knownNames.some((name) => !selectedNames.includes(name) && (tarotText.includes(`${name} 카드`) || tarotText.includes(`카드 ${name}`)))) return { ok: false, issue: "invented_tarot_card" };
      if (selectedNames.some((name) => !tarotText.includes(name))) return { ok: false, issue: "missing_selected_tarot_card" };
    }
  }
  return { ok: true, value };
}

/** 기본 그룹 호출 — 잘림 반응형 재시도와 폴백 JSON 정화를 공용 헬퍼에 맡긴다. */
export function callFusionGroupProvider(env, userPrompt, options = {}) {
  const { attempts, maxOutputTokens, ...rest } = options;
  return callGeminiJsonWithRetry(env, userPrompt, {
    ...rest,
    attempts,
    baseTokens: maxOutputTokens,
    capTokens: Math.round(maxOutputTokens * 1.3),
  });
}

function buildFusionShortfallInstruction(group, currentChars) {
  return [
    `직전 시도는 이 부분을 ${Number(currentChars).toLocaleString("ko-KR")}자로 썼습니다. 목표 ${Number(group.targetChars).toLocaleString("ko-KR")}자에 크게 못 미칩니다.`,
    "처음부터 다시 쓰되, 위의 키별 최소 분량을 반드시 채우세요.",
    "같은 말을 바꿔 쓰지 말고, 아직 인용하지 않은 서버 확정값을 새로 끌어와 근거를 더하고 현실의 장면으로 풀어 늘리세요.",
  ].join("\n");
}

/**
 * 🔴 반복으로 반려된 그룹에는 분량 지시를 주지 않는다. 그 그룹은 짧아서 반려된 것이 아니라
 *    같은 문장을 되풀이해 반려된 것이라, "목표에 크게 못 미칩니다 — 더 길게" 는 정확히 반대
 *    방향의 지시다(바로 아래 물결의 중복 그룹에서 이미 한 번 겪은 함정과 같은 축이다).
 */
function buildFusionRepeatInstruction() {
  return [
    "직전 시도는 같은 문장을 여러 번 되풀이해 반려됐습니다.",
    "처음부터 다시 쓰되, 분량을 반복으로 채우지 마세요.",
    "새로 댈 근거가 없으면 거기서 끝내고 JSON 을 닫으세요 — 반복해서 늘린 글보다 조금 짧은 글이 낫습니다.",
  ].join("\n");
}

/**
 * 교차 섹션 중복 — **서로 다른 섹션**에 같은 문장이 그대로 다시 나온 것.
 *
 * 🔴 `hasRepeatedLongSentence` 와 다른 축이다. 그쪽은 70자 이상이 **세 섹션 이상**에 나올 때만
 *    참/거짓 하나를 돌려주므로 (a) 두 섹션짜리 베끼기를 놓치고 (b) 어느 그룹이 베꼈는지 모른다.
 *    재생성 대상을 고르고 그 그룹에만 문장을 되돌려 주려면 문장별 출처 목록이 필요하다.
 *
 * 🔴 60자·2건은 실측값이다(2026-09-03, `generateFusionFortuneWithMockLLM` 기준). 결정론 폴백은
 *    같은 렌즈 문장을 여러 섹션에 재사용하는 구조라 같은 잣대를 40자로 내리면 24건이 잡힌다.
 *    60자에서는 1건(근거 없음 고지 한 줄)뿐이라, 그룹당 2건부터 세면 그 바닥 소음 위에서만 문다.
 */
const FUSION_DUPLICATE_MIN_SENTENCE = 60;
const FUSION_GROUP_DUPLICATE_LIMIT = 2;
const FUSION_DUPLICATE_DIGEST_MAX = 4;
const FUSION_DUPLICATE_DIGEST_CHARS = 160;

/** 중복을 볼 산문 필드와 그 필드가 속한 그룹 키. 구조 데이터(visualization·keyPoints)는 보지 않는다. */
const FUSION_PROSE_KEYS = Object.freeze(["executiveSummary", ...SECTION_KEYS, ...FUSION_DEPTH_KEYS, ...FUSION_DOMAIN_KEYS, "timingAndAction", "finalVerdict", "closingMessage"]);
function fusionSectionProse(source = {}) {
  // 🔴 어느 자리가 본문인지는 fusionKeyProse 가 정한다 — 분량 계수(countFusionGroupChars)와 같은
  //    표를 봐야 한 쪽만 고쳐져 어긋나지 않는다.
  return FUSION_PROSE_KEYS.map((key) => [key, fusionKeyProse(source, key)]).filter(([, value]) => value.length > 0);
}

/**
 * 한 필드 **안**에서 같은 문장이 되풀이된 것. 기존 두 검사 어느 쪽도 이 축을 못 본다 —
 * `collectFusionCrossSectionDuplicates` 는 서로 다른 섹션에 걸친 것만 세고,
 * `hasRepeatedLongSentence` 는 섹션마다 Set 으로 중복을 지운 뒤 3개 섹션 이상을 요구한다.
 * 한 섹션 안에서 같은 문장을 쉰 번 되풀이해도 둘 다 값이 1이다.
 *
 * 🔴 2026-09-06 실호출 4·5차: astrology 묶음이 같은 문장 블록을 되풀이해 16,000~18,000자를
 *    채우다 maxOutputTokens 에서 잘려 `parse_failed` 로 반려됐다. 잘리지 **않고** JSON 이 닫히기만
 *    하면 그 반복은 지금까지의 모든 검사를 통과해 유료로 배달된다 — 여기서 막는 것이 그 경로다.
 *    걸린 묶음은 다른 반려 사유와 똑같이 보완 물결로 넘어간다.
 * 🔴 임계는 새로 만들지 않는다 — 길이는 교차 중복과 같은 60자, 횟수는 전체 검증과 같은 3회다.
 */
const FUSION_WITHIN_FIELD_REPEAT_LIMIT = 3;

export function findFusionRepeatedSentenceField(source = {}) {
  for (const [key, prose] of fusionSectionProse(source)) {
    const counts = new Map();
    for (const sentence of prose.split(/(?<=[.!?。！？])\s+/).map((item) => item.replace(/\s+/g, " ").trim())) {
      if (sentence.length < FUSION_DUPLICATE_MIN_SENTENCE) continue;
      const seen = (counts.get(sentence) || 0) + 1;
      if (seen >= FUSION_WITHIN_FIELD_REPEAT_LIMIT) return key;
      counts.set(sentence, seen);
    }
  }
  return "";
}

export function collectFusionCrossSectionDuplicates(source = {}) {
  const seen = new Map();
  for (const [key, prose] of fusionSectionProse(source)) {
    // 섹션 **안**의 반복은 여기서 세지 않는다 — 그건 전체 검증(hasRepeatedLongSentence)의 몫이다.
    const unique = new Set(prose.split(/(?<=[.!?。！？])\s+/).map((sentence) => sentence.replace(/\s+/g, " ").trim()).filter((sentence) => sentence.length >= FUSION_DUPLICATE_MIN_SENTENCE));
    for (const sentence of unique) {
      if (!seen.has(sentence)) seen.set(sentence, []);
      seen.get(sentence).push(key);
    }
  }
  return [...seen.entries()].filter(([, keys]) => keys.length >= 2).map(([sentence, keys]) => ({ sentence, keys }));
}

function countFusionGroupDuplicates(duplicates, group) {
  return duplicates.filter((item) => item.keys.some((key) => group.keys.includes(key))).length;
}

/** 재생성 프롬프트에 되돌려 줄 중복 문장 요약. 프롬프트가 불어나지 않도록 4건·항목당 160자로 자른다. */
function buildFusionDuplicateInstruction(group, duplicates) {
  const mine = duplicates.filter((item) => item.keys.some((key) => group.keys.includes(key))).slice(0, FUSION_DUPLICATE_DIGEST_MAX);
  if (!mine.length) return "";
  return [
    "직전 시도는 아래 문장을 다른 섹션에도 그대로 다시 썼습니다. 같은 문장을 재사용하지 말고, 이 묶음에서는 다른 서버 확정값과 다른 장면으로 새로 쓰세요.",
    ...mine.map((item) => `- ${item.sentence.slice(0, FUSION_DUPLICATE_DIGEST_CHARS)}`),
  ].join("\n");
}

// ── 근거 인용 게이트(evidence_thin) ───────────────────────────────────
// 일반론 정규식 목록은 두지 않는다(2026-09-03 overclaim 정규식 사고 — 면책 문장을 잡아 배달이 막혔다).
// 대신 측정 가능한 것만 본다: 컨텍스트의 짧은 확정값(일간·본명숙·별 이름·카드 이름) 중 하나도
// 본문에 나오지 않는 그룹만 "근거 없음"으로 보고 보완 물결에 넣는다. 반려 사유가 아니다.
const FUSION_EVIDENCE_VALUE_MAX_CHARS = 12;
const FUSION_EVIDENCE_TOKEN_MAX_CHARS = 12;
// 인용할 만한 토큰이 이보다 적으면 판정 자체를 하지 않는다 — 잴 수 없는 것을 미달로 읽지 않는다.
const FUSION_EVIDENCE_MIN_CANDIDATES = 2;

/** 컨텍스트에서 인용 가능한 짧은 확정값 토큰. 그룹이 체계를 지정하면 그 체계만, 아니면(2단계) 여섯 체계 전부. */
export function collectFusionEvidenceTokens(context = {}, group = {}) {
  const systems = Array.isArray(group.systems) && group.systems.length ? group.systems : FUSION_VISUAL_SYSTEMS.map((system) => system.key);
  const tokens = new Set();
  const push = (raw) => {
    for (const piece of String(raw || "").split(/[·,/()[\]\s]+/)) {
      const token = piece.trim();
      if (token.length >= 2 && token.length <= FUSION_EVIDENCE_TOKEN_MAX_CHARS) tokens.add(token);
    }
  };
  for (const system of systems) {
    const source = context?.systems?.[system];
    if (source && typeof source === "object") {
      for (const value of Object.values(source)) {
        if (typeof value === "string" && value.trim().length <= FUSION_EVIDENCE_VALUE_MAX_CHARS) push(value);
      }
    }
    if (system === "tarot" && Array.isArray(context?.tarotSpread?.cards)) {
      for (const card of context.tarotSpread.cards) push(card?.name);
    }
  }
  return [...tokens];
}

/** 그룹 본문이 컨텍스트 확정값을 하나도 인용하지 않았는가. 후보가 모자라면 false(판정 불가). */
export function isFusionGroupEvidenceThin(value = {}, group = {}, tokens = []) {
  if (tokens.length < FUSION_EVIDENCE_MIN_CANDIDATES) return false;
  const prose = fusionSectionProse(value).map(([, content]) => content).join(" ");
  if (!prose) return false;
  return !tokens.some((token) => prose.includes(token));
}

function buildFusionEvidenceInstruction(tokens) {
  return `직전 시도는 서버 확정값을 하나도 인용하지 않았습니다. 이 묶음의 본문에는 다음 값 중 최소 두 개를 이름 그대로 인용하고, 그 값에서만 나오는 판단을 쓰십시오: ${tokens.slice(0, 8).join(", ")}`;
}

const FUSION_STAGE_ONE_SECTION_KEYS = SECTION_KEYS.filter((key) => key !== "integratedReading");

/** 1단계 보관본이 2단계의 입력으로 쓸 만한가 — 체계별 섹션 여섯 개가 본문을 갖고 있어야 한다. */
export function hasFusionStageOneResult(priorResult) {
  if (!priorResult || typeof priorResult !== "object" || Array.isArray(priorResult)) return false;
  return FUSION_STAGE_ONE_SECTION_KEYS.every((key) => typeof priorResult[key]?.content === "string" && countPaidReportBodyChars(priorResult[key].content) > 0);
}

/** 2단계 예약 키. 1단계 예약(requestId)이 completed 로 잠겨 있으므로 별도 키를 쓴다(모델 maxlength 120 안). */
export function fusionStageReservationId(requestId, stage) {
  const safeId = safeRequestId(requestId);
  return Number(stage) === 2 ? `${safeId.slice(0, 116)}#s2` : safeId;
}

/**
 * 초융합 생성 — 한 단계(stage)의 그룹을 병렬로 부르고 하나의 결과 JSON으로 병합한다.
 *
 * 왜 병렬·2단계인가: 목표 30,000~40,000자를 단일 호출로 뽑으려면 Gemini 출력 상한(16,384토큰)과
 * 요청 시간 예산(120초, 엣지 ~100초)이 먼저 바닥난다. 한 요청 안에서 그룹만 늘려도 같은 벽이다.
 * 1단계(체계별 6그룹)와 2단계(통합·행동·결론 3그룹)를 별도 요청으로 나눠 각자 예산을 쓰고,
 * 2단계는 1단계 산출 요약(priorResult → buildFusionStageOneDigest)을 읽는다.
 *
 * 실패한 그룹은 그 그룹만 다시 부르고, 끝내 실패하면 그 키만 결정론 폴백으로 메운다.
 * 1단계 배달은 tier "partial" — 전체 계약(총 분량·요약 깊이)은 2단계가 있어야 잴 수 있다.
 * 안전 검사(위험 표현·개인정보·타로 환각)는 그룹 검증이 단계와 무관하게 막는다.
 */
/** plan 2 소프트 이슈 — 배달을 막지 않고 수리 후보와 조립 덜어 내기만 정한다. */
export function fusionPlan2SoftIssues(source, group, context) {
  const issues = [];
  if (!fusionPlan2QuestionOwner(group)) {
    const sentences = group.keys.flatMap((key) => fusionRequotedSentences(fusionKeyProse(source, key), context?.customerQuestion));
    if (sentences.length > FUSION_PLAN2_REQUOTE_LIMIT) issues.push({ code: "QUESTION_REQUOTED", sentences });
  }
  const narration = fusionGroupNarration(group, context);
  if (narration.narrator && (context?.locale || "ko").startsWith("ko")) {
    const driftOf = isFusionCouncilV3(context) ? fusionCouncilVoiceDrift : fusionVoiceDrift;
    const drift = [...new Set(narration.keys.flatMap((key) => driftOf(narration.narrator, fusionKeyProse(source, key))))];
    if (drift.length) issues.push({ code: "REGISTER_DRIFT", drift });
  }
  // v3 회의 토론 품질은 소프트 이슈로만 — 기존 수리 한도(2그룹) 안에서 통합 묶음이 후보가 될 뿐 새 호출 경로는 없다.
  if (isFusionCouncilV3(context) && group?.id === "integration" && source?.council) {
    const reasons = councilDebateReasons(councilDebateMetrics(source.council, fusionCouncilEvidenceFor(context, source)?.matrix));
    if (reasons.length) issues.push({ code: "COUNCIL_DEBATE_THIN", reasons });
  }
  return issues;
}
const fusionSoftScore = (issues) => issues.reduce((sum, issue) => sum + (issue.sentences?.length || issue.drift?.length || issue.reasons?.length || 1), 0);

/**
 * plan 2 수리 — 책(1·2단계 그룹) 가운데 분량 미달(짧은 순)·소프트 이슈 그룹을 최대 2개만 한 번씩 다시 쓴다.
 * 체크포인트(유료) 경로는 이 요청이 초안을 하나도 안 쓴 요청일 때만 부른다(요청당 2호출·엣지 100초).
 * 그렇지 않으면 pending 을 돌려 다음 요청이 수리한다. 수리본은 더 나을 때만 받는다.
 */
/**
 * 🔴 장을 버리지 않는다(2026-11-08 실호출: 분야 묶음 3개가 시도를 다 쓰고 6장이 빈 채 배달됐다).
 * 시도를 다 쓴 선택 묶음의 빈 장은 장 하나씩 따로 다시 요청한다. 예약 id `rescue-<장 키>`라 장마다
 * 최대 attemptLimit회로 저장소에 묶인다. 그래도 비면 배달은 막지 않는다(domain_chapter_missing 강등).
 */
async function rescueFusionPlan2EmptyChapters({ composed, groups, exhaustedOptional, attemptCounts, attemptLimit, runGroup, waveGroups, checkpointed, remainingMs, abortSignal, requestId }) {
  const chapters = groups.filter(exhaustedOptional).flatMap((group) => group.keys
    .filter((key) => STRUCTURED_SECTION_KEYS.includes(key) && !text(composed[key]?.content, 50000) && Number(attemptCounts[`rescue-${key}`] || 0) < attemptLimit)
    .map((key) => ({ group: { ...group, keys: [key] }, key })));
  if (!chapters.length) return {};
  if (checkpointed && waveGroups.length) return { pending: [...new Set(chapters.map(({ group }) => group.id))] };
  if (abortSignal?.aborted || remainingMs() <= FUSION_GROUP_RETRY_MIN_BUDGET_MS) {
    console.warn("[fusion-fortune-chapter-rescue-skipped]", { requestId: text(requestId, 120), remainingMs: remainingMs(), chapters: chapters.map(({ key }) => key) });
    return { pending: [...new Set(chapters.map(({ group }) => group.id))] };
  }
  // 일반 생성처럼 요청당 최대 두 장만 구제한다. 남은 장은 저장된 예약 횟수로 다음 요청에서 잇는다.
  const batch = chapters.slice(0, 2);
  const progress = { phase: "rescue", total: batch.length, done: 0 };
  const settled = await Promise.allSettled(batch.map(({ group, key }) => runGroup(group, { attempts: 1, progress, attemptId: `rescue-${key}` })));
  const storageFailure = settled.find((outcome) => outcome.status === "rejected" && outcome.reason?.code === "RESULT_STORAGE_UNAVAILABLE");
  if (storageFailure) throw storageFailure.reason;
  const report = settled.map((outcome, index) => {
    const ok = outcome.status === "fulfilled" && outcome.value.ok;
    if (ok) Object.assign(composed, outcome.value.value);
    return { key: batch[index].key, ok, issue: ok ? "" : text(outcome.status === "fulfilled" ? outcome.value.issue : outcome.reason?.message, 80) };
  });
  console.warn("[fusion-fortune-chapter-rescue]", { requestId: text(requestId, 120), chapters: report });
  const pending = chapters.filter(({ key }) => !text(composed[key]?.content, 50000) && Number(attemptCounts[`rescue-${key}`] || 0) < attemptLimit);
  return pending.length ? { pending: [...new Set(pending.map(({ group }) => group.id))], ran: true } : { ran: true };
}

async function repairFusionPlan2Groups({ context, composed, groups, waveGroups, attemptCounts, attemptLimit, priorSnapshot, validationOptions, runGroup, merged, prior, onCheckpoint, remainingMs, abortSignal, requestId }) {
  const repaired = priorSnapshot?.lengthRepairs || {};
  const room = Math.max(0, FUSION_PLAN2_REPAIR_LIMIT - Object.values(repaired).filter((value) => value === true).length);
  if (!room) return { updates: {} };
  const scale = fusionLocaleLengthScale(context.locale);
  const floorOf = (group) => group.keys.reduce((sum, key) => sum + Number(group.minChars?.[key] || 0) * scale, 0);
  const book = [...fusionGroupsForStage(1, context), ...groups];
  const candidates = book
    .filter((group) => repaired[group.id] !== true && Number(attemptCounts[group.id] || 0) < attemptLimit && validateFusionFortuneGroup(composed, group, validationOptions).ok)
    .map((group) => {
      const chars = countFusionGroupChars(composed, group);
      const floor = floorOf(group);
      return { group, chars, floor, short: floor > 0 && chars < floor, issues: fusionPlan2SoftIssues(composed, group, context) };
    })
    .filter((candidate) => candidate.short || candidate.issues.length)
    .sort((a, b) => Number(b.short) - Number(a.short) || (a.short && b.short ? a.chars / a.floor - b.chars / b.floor : fusionSoftScore(b.issues) - fusionSoftScore(a.issues)))
    .slice(0, room);
  if (!candidates.length) return { updates: {} };
  const checkpointed = typeof onCheckpoint === "function";
  if (checkpointed && waveGroups.length) return { pending: candidates.map((candidate) => candidate.group.id) };
  if (abortSignal?.aborted || remainingMs() <= FUSION_GROUP_RETRY_MIN_BUDGET_MS) {
    console.warn("[fusion-fortune-repair-skipped]", { requestId: text(requestId, 120), remainingMs: remainingMs(), groups: candidates.map((candidate) => candidate.group.id) });
    return { updates: {} };
  }
  const progress = { phase: "repair", total: candidates.length, done: 0 };
  const settled = await Promise.allSettled(candidates.map((candidate) => runGroup(candidate.group, {
    attempts: 1,
    extraInstruction: [candidate.short ? buildFusionShortfallInstruction(candidate.group, candidate.chars) : "", fusionSoftIssueHint(candidate.issues)].filter(Boolean).join("\n\n"),
    progress,
    persist: false,
    lengthRepair: true,
  })));
  const storageFailure = settled.find((outcome) => outcome.status === "rejected" && outcome.reason?.code === "RESULT_STORAGE_UNAVAILABLE");
  if (storageFailure) throw storageFailure.reason;
  const updates = {};
  const report = [];
  for (const [index, outcome] of settled.entries()) {
    const candidate = candidates[index];
    if (outcome.status !== "fulfilled" || !outcome.value.ok) {
      report.push({ group: candidate.group.id, accepted: false, issue: text(outcome.status === "fulfilled" ? outcome.value.issue : outcome.reason?.message, 80) });
      continue;
    }
    const next = outcome.value.value;
    const nextChars = countFusionGroupChars(next, candidate.group);
    const nextIssues = fusionPlan2SoftIssues({ ...composed, ...next }, candidate.group, context);
    const better = candidate.short ? nextChars > candidate.chars
      : fusionSoftScore(nextIssues) < fusionSoftScore(candidate.issues) && nextChars >= candidate.chars * FUSION_PLAN2_SCRUB_KEEP_RATIO;
    report.push({ group: candidate.group.id, accepted: better, short: candidate.short, before: candidate.chars, after: nextChars, softBefore: fusionSoftScore(candidate.issues), softAfter: fusionSoftScore(nextIssues) });
    if (better) Object.assign(updates, next);
  }
  if (Object.keys(updates).length) {
    Object.assign(merged, updates);
    if (checkpointed) await onCheckpoint({ ...prior, ...merged });
  }
  console.warn("[fusion-fortune-repair]", { requestId: text(requestId, 120), groups: report });
  return { updates };
}

/** 조립 덜어 내기 — 읽는 순서대로 앞 장과 겹치는 문장·질문 재인용을 85% 이상 남는 동안만 뺀다. */
export function scrubFusionPlan2Assembly(composed, context, requestId = "") {
  const ownerKeys = new Set(fusionGroupsForStage(1, context).filter(fusionPlan2QuestionOwner).flatMap((group) => group.keys));
  const proseOf = (value) => (typeof value === "string" ? value : typeof value?.content === "string" ? value.content : "");
  const earlier = [];
  const removed = {};
  for (const key of ["openingMessage", ...FUSION_PROSE_KEYS]) {
    const verdict = key === "finalVerdict";
    const value = verdict ? composed.finalVerdict?.rationale : composed[key];
    const prose = proseOf(value);
    if (!prose) continue;
    const sentences = [...new Set([...(ownerKeys.has(key) ? [] : fusionRequotedSentences(prose, context?.customerQuestion)), ...fusionCrossRepeatSentences(prose, earlier)])];
    // v3: 1단계 체계 장 문단을 영역 장이 통째로 옮긴 경우(2026-12-06 실호출 관계 장 7문장)를 덜어 내도록 한도를 넓힌다.
    const next = boundedFusionScrub(value, sentences, proseOf, isFusionCouncilV3(context) ? COUNCIL_V3_CROSS_REPEAT_KEEP_RATIO : undefined);
    if (next !== value) {
      removed[key] = prose.length - proseOf(next).length;
      if (verdict) composed.finalVerdict = { ...composed.finalVerdict, rationale: next };
      else composed[key] = next;
    }
    earlier.push(proseOf(next));
  }
  if (Object.keys(removed).length) console.warn("[fusion-fortune-assembly-scrub]", { requestId: text(requestId, 120), removedChars: removed });
  return composed;
}

export async function generateFusionFortuneWithRealLLM({
  readHistory,
  input = {},
  context = {},
  env = {},
  requestId = "",
  providerCall = callFusionGroupProvider,
  onStage,
  now = new Date(),
  abortSignal,
  deadlineStartAt,
  stage = 1,
  priorResult = null,
  priorGenerationSource = "",
  onCheckpoint,
  onAttempt,
  priorSnapshot = null,
  budget = "interactive",
} = {}) {
  if (!isFusionFortuneRealLlmAllowed(env)) {
    const error = new Error("FUSION_REAL_LLM_NOT_ALLOWED");
    error.code = "FUSION_REAL_LLM_NOT_ALLOWED";
    throw error;
  }
  const stageNumber = Number(stage) || 1;
  const groups = fusionGroupsForStage(stageNumber, context);
  if (!groups.length) throw Object.assign(new Error("FUSION_FORTUNE_INVALID_STAGE"), { code: FUSION_FORTUNE_ERROR_CODES.INVALID_INPUT });
  const prior = priorResult && typeof priorResult === "object" ? priorResult : {};
  const personalizedKeys = new Set();
  // 🔴 데드라인 시계는 요청 시작 시점(결제 증빙 직후)부터 돈다. 컨텍스트 빌드(6개 계산기)가
  //    LLM 그룹보다 먼저 같은 예산을 소모하므로, 여기서 새로 시작하면 컨텍스트 시간이 예산에
  //    안 잡혀 Cloudflare 엣지 한도(~100s)를 넘겨 요청이 도중에 죽는다.
  const startedAt = Number.isFinite(Number(deadlineStartAt)) && Number(deadlineStartAt) > 0 ? Number(deadlineStartAt) : Date.now();
  const profile = fusionBudgetProfile(budget);
  const remainingMs = () => profile.deadlineMs - (Date.now() - startedAt);

  const groupModel = group => isPremiumFusion(context) ? fusionGroupModel(group) : selectGeminiModel(text(env.FUSION_FORTUNE_LLM_MODEL, 100));
  // A Pro group runs on Flash once Pro is gone for this run (404), once Pro failed it here (429·503·timeout),
  // or when an earlier attempt was already spent — failure causes are not stored, so a retry never waits on Pro again.
  let proRetired = false;
  const flashGroups = new Set();
  let modelFallbacks = 0;
  const modelFor = group => {
    const model = groupModel(group);
    return isProModel(model) && (proRetired || flashGroups.has(group.id) || Number(attemptCounts[group.id] || 0) >= 1) ? GEMINI_PROSE_MODEL : model;
  };
  // 🔴 ignoreLength:true is the *acceptance* gate only (rule L1, docs/handoff/2026-09-27-llm-length-never-fatal.md):
  //    a short valid group is kept, never failed. Length only decides the delivery tier (degraded vs full).
  // 2026-10-30: the R5 length repair is gone. A short valid group never buys another call — it spent the
  //    paid order's attempts and call cap on length while other groups were still unwritten (delivery first).
  const validationOptions = { ...fusionValidationOptions(context, input), locale: context.locale, ignoreLength: true };
  const attemptCounts = { ...priorSnapshot?.attempts };
  const attemptLimit = fusionGroupAttemptLimit(priorSnapshot);
  // 그룹 계획 2판(새 결제 세션만). 옛 세션은 아래 분기를 하나도 타지 않는다.
  const plan2 = isFusionGroupPlanV2(context);
  const providers = new Set();
  const models = new Set();
  let providerCalls = 0;
  // Gemini 명시적 컨텍스트 캐시 핸들. 1차 병렬 직전에 만들고 보완 물결까지 쓴 뒤 지운다.
  // null 이면(캐시 꺼짐·접두사 짧음·생성 실패) 예전과 똑같이 전체 프롬프트가 나간다.
  const contextCaches = new Map();
  const questionFitOptions = {service:'fusion-fortune',question:input.concern,owner:'integration and verdict: final synthesis; existing consultationPlan question assignments remain',locale:input.locale};
  // 🔴 2026-12-04 실호출: 캐시 적중 0. 묶음 요청의 systemPrompt 에는 질문 정합 블록이 붙는데 캐시는 블록 없이 구워져
  //    llm-client 가 systemPrompt 불일치로 캐시를 버렸다. v3 는 같은 블록을 캐시에도 굽는다(질문·로케일만 따르므로 묶음 공통).
  //    v2 는 바이트·동작을 그대로 둔다.
  const cacheSystemPrompt = () => isFusionCouncilV3(context) ? appendQuestionFit(buildFusionSectionSystemPrompt(context), questionFitOptions) : buildFusionSectionSystemPrompt(context);
  // v3 큐 주문은 요청마다 묶음 2개 + 이어쓰기 호출이 같은 접두사를 공유해 캐시가 이득이다(docs/analysis/fusion-council-cost-2026-12.md §B4).
  //    마감 240초 < 캐시 TTL 300초라 호출 중 캐시를 잃지 않는다. background(540초)는 그대로 끈다.
  const useContextCache = profile.contextCache !== false || (isFusionCouncilV3(context) && profile.name === "queue");
  // 🔴 진행 카운터는 **국면마다 새로** 센다. 예전에는 하나를 1차 병렬과 재생성이 공유해
  //    화면에 "6 / 4 묶음 완성"이 떴다 — 총량을 넘는 진행률은 사용자에게 고장으로 보인다.
  const composeProgress = { phase: "compose", total: groups.length, done: 0 };

  const merged = { ...prior };
  const savedReady = group => {
    const saved = pickKeys(prior, group.keys);
    return validateFusionFortuneGroup(saved, group, validationOptions).ok
      && (context.version !== FUSION_EXPERT_VERSION || group.stage !== 1 || fusionSignalSystems(group).every(system => validFusionSignals(saved[`${system}Section`], system, context)));
  };
  // Paid routes always supply checkpoints. At most two unfinished groups per request;
  // previously verified groups travel in prior and never purchase another call.
  // 🔴 The plan gate runs before the two-group slice. Slicing first picked ziwei+vedic (fewer attempts than
  //    saju), the gate then emptied the wave, and every later request made zero calls (2026-10-30).
  const waitsForPlan = group => fusionGroupWaitsForPlan(group, context, stageNumber, prior);
  const waveGroups = typeof onCheckpoint === 'function' ? groups.filter(group => !savedReady(group) && !waitsForPlan(group))
    .filter(group => Number(attemptCounts[group.id] || 0) < attemptLimit)
    .sort((a, b) => Number(Boolean(a.optional)) - Number(Boolean(b.optional)) || Number(attemptCounts[a.id] || 0) - Number(attemptCounts[b.id] || 0)).slice(0, 2) : groups.filter(group => !waitsForPlan(group));
  let checkpointQueue = Promise.resolve();
  const checkpoint = async (group, value) => {
    Object.assign(merged, value);
    if (typeof onCheckpoint === "function") {
      const snapshot = { ...prior, ...merged };
      checkpointQueue = checkpointQueue.then(() => onCheckpoint(snapshot));
      await checkpointQueue;
    }
    if (group.stage === 1) await emitFusionFortuneStage(onStage, group.id, { phase: "analysis" });
  };
  const groupTimeoutMs = isPremiumFusion(context) ? 85000 : fusionGroupTimeoutMs(env);
  const flashTimeoutMs = profile.flashTimeoutMs || groupTimeoutMs;
  const timeoutFor = group => profile.proTimeoutMs ? (isProModel(modelFor(group)) ? profile.proTimeoutMs : flashTimeoutMs) : groupTimeoutMs;
  const runGroup = async (group, { attempts = FUSION_GROUP_ATTEMPTS, timeoutMs = timeoutFor(group), extraInstruction = "", progress = composeProgress, persist = true, lengthRepair = false, attemptId = group.id } = {}) => {
    // 🔴 데드라인을 그룹 호출 **안에서** 강제한다. 예전에는 1차 병렬이 예산을 전혀 보지 않고
    //    attempts×timeoutMs(최악 110초)를 다 쓴 뒤에야 다음 물결에서 남은 예산을 확인했다.
    //    컨텍스트 빌드(6개 계산기)까지 같은 120초 예산을 소모하므로, 그대로면 Cloudflare 엣지
    //    한도(~100s)를 넘겨 요청이 도중에 죽고 SSE 스트림이 끊긴다. 남은 예산으로 호출 상한을
    //    조여 요청이 끝까지 완주하게 한다.
    const saved = pickKeys({ ...prior, ...merged }, group.keys);
    const savedValid = validateFusionFortuneGroup(saved, group, validationOptions).ok
      && (context.version !== FUSION_EXPERT_VERSION || group.stage !== 1 || fusionSignalSystems(group).every((system) => validFusionSignals(saved[`${system}Section`], system, context)));
    if (savedValid) Object.assign(merged, saved);
    if (!extraInstruction && savedValid && (typeof onCheckpoint !== 'function' || savedReady(group))) {
      if (group.stage === 1) await emitFusionFortuneStage(onStage, group.id, { phase: "analysis" });
      return { ok: true, group, value: saved };
    }
    const remainingBeforeCall = remainingMs();
    if (remainingBeforeCall <= profile.tailReserveMs + 1000) {
      console.warn("[fusion-fortune-group-skipped-deadline]", { requestId: text(requestId, 120), stage: stageNumber, sectionGroup: group.id, remainingMs: remainingBeforeCall });
      return { ok: false, group, issue: "deadline_exhausted" };
    }
    const clampedTimeoutMs = Math.max(1000, Math.min(timeoutMs, remainingBeforeCall - profile.tailReserveMs));
    if (context.version === FUSION_EXPERT_VERSION && group.stage === 1) await emitFusionFortuneStage(onStage, group.id, { phase: "analysis_start", status: "running" });
    // responseSchema below already carries every key, descriptor and array minimum.
    // Keep the display prompt intact; send each schema only once to the provider.
    const groupPrompt = buildFusionGroupCallPrompt({ context, group, priorSections: { ...prior, ...merged }, extraInstruction, referenceDate: now, env });
    groupPrompt.systemPrompt = appendQuestionFit(groupPrompt.systemPrompt,questionFitOptions);
    let model = modelFor(group);
    if (Number(attemptCounts[attemptId] || 0) >= attemptLimit) return { ok: savedValid, group, value: savedValid ? saved : undefined, issue: "budget_exhausted" };
    const reservedAttempt = typeof onAttempt === "function" ? await onAttempt(attemptId, lengthRepair ? { lengthRepair: true } : {}) : null;
    attemptCounts[attemptId] = reservedAttempt || Number(attemptCounts[attemptId] || 0) + 1;
    const rescue = attemptId !== group.id;
    // 🔴 plan 2: 이 그룹이 더는 시도를 살 수 없는 호출이면 반려 대신 위험 문장만 덜어 내고 살린다.
    //    수리 호출은 이미 유효한 초안이 있으니 구제하지 않는다(덜 좋은 수리본은 버리면 된다).
    //    장 단위 구제 호출(rescue)도 마지막 기회라 같은 구제를 받는다.
    const finalAttempt = plan2 && !lengthRepair && (rescue || Number(attemptCounts[group.id] || 0) >= attemptLimit);
    // 마스터 결(MASTER_PERSONA_V1_<MASTER>, 기본 꺼짐) — 그룹 userPrompt 꼬리에만 붙인다(앞머리·시스템 프롬프트는 그대로라 캐시 접두가 유지된다).
    // 마지막 기회 호출(장 구제·시도 한도)은 옛 프롬프트 그대로다. 네오는 존댓말인 v3 회의에서만 입힌다(v2 네오는 해라체).
    if (!(rescue || Number(attemptCounts[group.id] || 0) >= attemptLimit)) {
      try {
        const { narrator } = fusionGroupNarration(group, context);
        if (narrator && (narrator !== "neo" || isFusionCouncilV3(context))) groupPrompt.userPrompt += masterPersonaTail(env, narrator, { locale: context?.locale || "ko" });
      } catch { /* 마스터 결 실패는 생성 실패가 아니다 */ }
    }
    // Paid requests do not persist why the last attempt failed. A retry that still has no valid draft is
    // almost always a cut-off answer (salvage drops the cut key), so it gets twice the room; the base stays the cost plan.
    const plannedTokens = fusionGroupTokens(group, env, context);
    const groupTokens = !savedValid && Number(attemptCounts[attemptId]) > 1 ? Math.max(plannedTokens, Math.min(32768, plannedTokens * 2)) : plannedTokens;
    let appliedHistory = null;
    const send = async (callModel, callTimeoutMs, request = groupPrompt) => {
      providerCalls += 1;
      try {
        let userPrompt = request.userPrompt;
        appliedHistory = null;
        if (readHistory && group.keys.includes("finalVerdict") && attempts === 1) {
          const history = await readHistory();
          if (history) {
            const extended = userPrompt + "\n\n" + history.block;
            const size = estimateFusionPromptTokens(extended) + estimateFusionPromptTokens(groupPrompt.systemPrompt) + estimateFusionPromptTokens(JSON.stringify(request.geminiSchema || {}));
            if (size <= FUSION_SHINSAL_PROMPT_BUDGET) { userPrompt = extended; appliedHistory = history; }
          }
        }
        return await providerCall(env, userPrompt, {
          ...(appliedHistory ? {optionalPrompt:{baseline:request.userPrompt,allow:async()=>Boolean(await readHistory()),onOmitted:()=>{appliedHistory=null;}}} : {}),
          systemPrompt: groupPrompt.systemPrompt,
          responseMimeType: "application/json",
          // 🔴 구조화 출력을 켜는 유일한 지점이다 — 다른 호출부는 이 옵션을 세우지 않으므로
          //    공용 경로(gemini.js·llm-client.ts)는 초융합 밖에서 바디가 이전과 같다.
          //    해제할 때는 위 schemaInPrompt도 true로 되돌려 출력 계약을 유지한다.
          responseSchema: request.geminiSchema,
          attempts,
          maxOutputTokens: groupTokens,
          temperature: 0.62,
          timeoutMs: callTimeoutMs,
          model: callModel,
          // selectGeminiModel forces Pro for a reasoning task, so a Flash call must not carry one.
          reasoningTask: isPremiumFusion(context) && isProModel(callModel) && callModel === groupModel(group) ? fusionReasoningTask(group) : undefined,
          ...(isPremiumFusion(context) ? { thinkingBudget: FUSION_PREMIUM_THINKING } : {}),
          taskType: "fortune",

          // 🔴 초융합은 Workers AI 폴백을 켜지 않는다. 폴백 모델은 목표의 60~77%에서 스스로
          // 멈춰(2026-07-30 실측) 분량 계약을 구조적으로 채울 수 없다. 켜면 호출만 더
          // 태우고 결국 반려된다. 폴백을 켜게 되면 fallbackMinChars 를 함께 줘야 한다.
          fallbackToWorkersAI: false,
          // 🔴 묶음마다 같은 접두사(공통 규칙 + 1단계 요약 + 서버 컨텍스트)를 정가로 다시 보내지
          //    않는다. 접두사 제거는 llm-client 가 전송 직전에만 하므로 userPrompt 는 전체로 둔다.
          geminiCachedContent: appliedHistory ? undefined : contextCaches.get(callModel) || undefined,
          logContext: { requestId: text(requestId, 120), featureKey: "fusion_fortune", stage: stageNumber, sectionGroup: group.id },
        });
      } catch (error) {
        return { ok: false, error: text(error?.code, 80) || "provider_exception" };
      }
    };
    let response = await send(model, clampedTimeoutMs);
    const fallbackCause = fusionProFallbackCause(model, response);
    if (fallbackCause) {
      flashGroups.add(group.id);
      if (fallbackCause === "GEMINI_MODEL_UNAVAILABLE") proRetired = true;
      // A timeout may already be billed: it keeps its attempt and only the next attempt moves to Flash.
      // 404·429·503 were never generated, so the same reserved attempt goes to Flash right away.
      const remainingForFallback = remainingMs();
      if (fallbackCause !== "LLM_GENERATION_TIMEOUT" && remainingForFallback > profile.tailReserveMs + 1000) {
        console.warn("[fusion-fortune-model-fallback]", { requestId: text(requestId, 120), stage: stageNumber, sectionGroup: group.id, from: model, to: GEMINI_PROSE_MODEL, cause: [fallbackCause, response?.status].filter(Boolean).join(":") });
        model = GEMINI_PROSE_MODEL;
        modelFallbacks += 1;
        response = await send(model, Math.max(1000, Math.min(flashTimeoutMs, remainingForFallback - profile.tailReserveMs)));
      }
    }
    // 🔴 2026-11-08 실호출: 분야 묶음 3개가 스키마 과복잡 400으로 두 시도를 다 날려 6장이 비었다. 400은 생성 전에
    //    거절된 것이라 같은 시도 안에서 단순 스키마 → 스키마 없음 순서로 다시 보낸다(장을 버리지 않는다).
    for (let level = 1; level <= 2 && fusionSchemaRejected(response) && remainingMs() > profile.tailReserveMs + 1000; level += 1) {
      console.warn("[fusion-fortune-schema-fallback]", { requestId: text(requestId, 120), stage: stageNumber, sectionGroup: group.id, level, cause: [response?.providerCode, response?.status].filter(Boolean).join(":") });
      response = await send(model, Math.max(1000, Math.min(clampedTimeoutMs, remainingMs() - profile.tailReserveMs)), fusionSchemaFallbackRequest(groupPrompt, level));
    }
    if (!response?.ok) {
      // A call Gemini never billed hands its reservation back (bounded per group in storage).
      // If the hand-back fails the attempt stays spent — never more calls than reserved.
      if (isUnbilledFusionFailure(response) && typeof onAttempt === "function") {
        const returned = await onAttempt(attemptId, lengthRepair ? { unbilled: true, lengthRepair: true } : { unbilled: true }).catch(() => null);
        if (Number.isInteger(returned) && returned >= 0) attemptCounts[attemptId] = returned;
      }
      // providerCode·status 만 남긴다 — 사고 때 countTokens 실패의 HTTP 상태가 로그에 없어 원인을 못 갈랐다.
      return { ok: false, group, issue: text(response?.error, 80) || "provider_failed", detail: [response?.providerCode, response?.status].filter(Boolean).join(":") };
    }
    const parsed = parseFusionFortuneLLMResponse(response.text);
    if (!parsed.ok) return { ok: false, group, issue: "parse_failed" };
    // 🔴 검증·분량 계수보다 **먼저** 공백 런을 접는다. 안 접으면 공백만 9만 자인 본문이 그룹
    //    검증을 통과해 총 분량 상한을 넘기고, 유료 사용자에게 품질 저하 고지가 나간다(8차 실측).
    // v3: 소챕터 body·근거 조각을 content·rationale 로 먼저 조립한다(공백 정규화·검증은 조립된 본문을 본다).
    const rawPicked = isFusionCouncilV3(context) ? pickKeys(assembleCouncilV3Response(parsed.value), group.keys) : pickKeys(parsed.value, group.keys);
    const picked = normalizeFusionProseWhitespace(rawPicked);
    if (appliedHistory && typeof picked.finalVerdict?.rationale === "string") {
      group.keys.forEach(key => personalizedKeys.add(key));
      picked.finalVerdict.rationale = guardLifeHistoryContradiction(picked.finalVerdict.rationale, appliedHistory.facts).text;
    }
    if (isPremiumFusion(context)) {
      const savedPlan = merged.consultationPlan || prior.consultationPlan;
      if (group.id === "saju" && validFusionConsultationPlan(savedPlan)) picked.consultationPlan = savedPlan;
      let plan = picked.consultationPlan || merged.consultationPlan || prior.consultationPlan;
      if (!validFusionConsultationPlan(plan) && finalAttempt && group.id === "saju") {
        plan = picked.consultationPlan = fallbackFusionConsultationPlan(FUSION_PREMIUM_VERSION);
        console.warn("[fusion-fortune-final-salvage]", { requestId: text(requestId, 120), sectionGroup: group.id, issue: "consultation_plan_fallback" });
      }
      if (!validFusionConsultationPlan(plan)) return { ok: false, group, issue: "consultation_plan" };
      const questionIds = new Set(plan.questions.map(q => q.id));
      for (const key of group.keys) {
        if (!picked[key]?.content) continue;
        const systems = group.systems.length ? group.systems : Object.keys(context.systems || {});
        const references = new Set(systems.flatMap(system => fusionEvidenceReferences(system, context.systems?.[system])));
        // plan 2: 소장 1~6개를 받고, 범위·근거 경로·질문 연결은 버리지 않고 맞춘다(소장 때문에 장을 잃지 않는다).
        if (plan2) {
          picked[key] = normalizeFusionPlan2Subchapters(picked[key], { references: [...references], questionIds: [...questionIds] });
          continue;
        }
        picked[key] = normalizeFusionSubchapters(picked[key]);
        const chapters = fusionSubchapters(picked[key]);
        if (chapters.some(c => !Array.isArray(c.evidenceKeys) || !c.evidenceKeys.length || c.evidenceKeys.some(ref => !references.has(ref)))) return { ok: false, group, issue: "subchapter_evidence" };
        if (chapters.length < 4 || chapters.length > 6 || chapters.some(c => !c.questionIds?.length || c.questionIds.some(id => !questionIds.has(id)))) return { ok: false, group, issue: "subchapters" };
      }
    }
    if (context.version === FUSION_EXPERT_VERSION && group.stage === 1) {
      for (const system of fusionSignalSystems(group)) {
        picked[`${system}Section`] = normalizeFusionSignals(picked[`${system}Section`], system, context);
      }
      if (isFusionCouncilV3(context)) {
        const timing = fusionCouncilTiming(context);
        const isUnsafe = (line) => fusionSalvageSentenceIsBad(line, validationOptions);
        for (const system of fusionSignalSystems(group)) picked[`${system}Section`] = normalizeSectionOpinions(picked[`${system}Section`], system, context, timing, { isUnsafe });
      }
    }
    // v3 회의: 최상위 council 은 pickKeys 가 버리므로 원본 응답에서 읽는다. 쓸 수 없으면 버리고 v2 본문으로 배달한다.
    let council = null;
    if (isFusionCouncilV3(context) && group.id === "integration") {
      // 배달 차단 판정(개인정보·금지 표현)에 걸릴 발언은 미리 뺀다 — 회의 때문에 결과를 잃지 않는다.
      const normalized = normalizeFusionCouncil(parsed.value?.council, { context, isUnsafe: (line) => fusionSalvageSentenceIsBad(line, validationOptions) });
      council = normalized.council;
      if (normalized.issues.length) console.warn("[fusion-council-normalized]", { requestId: text(requestId, 120), kept: Boolean(council), issues: normalized.issues.slice(0, 12) });
      if (council && !String(picked.integratedReading?.content || "").trim()) {
        picked.integratedReading = { ...(picked.integratedReading || {}), title: picked.integratedReading?.title || "마스터 회의", content: synthesizeCouncilReading(council) };
      }
    }
    const collapsedChars = JSON.stringify(rawPicked).length - JSON.stringify(picked).length;
    if (collapsedChars >= FUSION_WHITESPACE_COLLAPSE_LOG_CHARS) {
      console.warn("[fusion-fortune-whitespace-collapsed]", { requestId: text(requestId, 120), stage: stageNumber, sectionGroup: group.id, collapsedChars });
    }
    let checked = validateFusionFortuneGroup(picked, group, validationOptions);
    if (response.provider) providers.add(text(response.provider, 40));
    if (response.model) models.add(text(response.model, 100));
    if (!checked.ok && finalAttempt) {
      // 🔴 마지막 시도는 던지지 않는다 — 걸린 문장만 빼고, 필드 안 반복을 접고, 핵심 정리를 채워 다시 본다.
      const first = checked;
      const scrubbed = dedupeFusionFieldSentences(scrubFusionGroupValue(picked, (sentence) => fusionSalvageSentenceIsBad(sentence, validationOptions)));
      for (const key of group.keys) {
        const section = scrubbed[key];
        if (!STRUCTURED_SECTION_KEYS.includes(key) || !section || typeof section.content !== "string") continue;
        const points = (Array.isArray(section.keyPoints) ? section.keyPoints : []).filter((point) => typeof point === "string" && point.trim());
        const extra = fusionSalvageKeyPoints(section.content).filter((point) => !points.includes(point));
        if (points.length < 3) scrubbed[key] = { ...section, keyPoints: [...points, ...extra].slice(0, Math.max(3, points.length)) };
      }
      const rechecked = validateFusionFortuneGroup(scrubbed, group, validationOptions);
      console.warn("[fusion-fortune-final-salvage]", { requestId: text(requestId, 120), stage: stageNumber, sectionGroup: group.id, issue: first.issue, detail: text(first.detail, 120), salvaged: rechecked.ok, after: rechecked.ok ? "" : text(rechecked.issue, 80) });
      if (rechecked.ok) { Object.keys(picked).forEach((key) => delete picked[key]); Object.assign(picked, scrubbed); checked = rechecked; }
    }
    if (!checked.ok) return { ok: false, group, issue: checked.issue, detail: checked.detail, value: picked };
    if (context.version === FUSION_EXPERT_VERSION && group.stage === 1
      && !fusionSignalSystems(group).every((system) => validFusionSignals(picked[`${system}Section`], system, context))) {
      return { ok: false, group, issue: "invalid_evidence_reference" };
    }
    // v2 화자 말투 이탈은 **기록만** 한다 — 재시도는 과금이라 말투로는 다시 부르지 않는다.
    const narration = fusionGroupNarration(group, context);
    if (narration.narrator && (context.locale || "ko").startsWith("ko")) {
      const driftOf = isFusionCouncilV3(context) ? fusionCouncilVoiceDrift : fusionVoiceDrift;
      const drift = [...new Set(narration.keys.flatMap((key) => driftOf(narration.narrator, fusionKeyProse(picked, key))))];
      if (drift.length) console.warn("[fusion-fortune-voice-drift]", { requestId: text(requestId, 120), sectionGroup: group.id, narrator: narration.narrator, drift });
    }
    if (council) picked.council = council;
    // A total-length repair must not replace a longer, valid saved draft.
    if (persist && savedValid && countFusionGroupChars(saved, group) >= countFusionGroupChars(picked, group)) {
      Object.assign(merged, saved);
      return { ok: true, group, value: saved };
    }
    if (persist) await checkpoint(group, picked);
    progress.done += 1;
    await emitFusionFortuneStage(onStage, "compose", { generationStage: stageNumber, group: group.id, phase: progress.phase, completedGroups: progress.done, totalGroups: progress.total });
    return { ok: true, group, value: picked };
  };

  // v3 이어쓰기(2026-12-04 실호출 15,131자 — 모든 묶음 STOP 인데 목표의 15~50%). 하한(목표 80%) 미달 본문 필드만
  // 같은 접두사로 "앞 본문에 이어 N자 더"를 한 번 부르고 결정적으로 붙인다. 저장소 예약 `cont-<키>`가 기록이라
  // 재진입·복구에서 다시 부르지 않고 주문 누적 횟수로 센다. 주문당 1회(원가 천장 — council-v3.mjs)·마감 예산
  // 안에서만 돌고, 하한 대비 부족분이 큰 필드부터 고른다. 실패·마감 부족이면 로그만 남기고 원본을 둔다.
  const continueCouncilV3Fields = async () => {
    const targets = premiumTargetsFor(context);
    const scale = fusionLocaleLengthScale(context.locale);
    const used = Object.keys(attemptCounts).filter((id) => id.startsWith("cont-") && Number(attemptCounts[id]) > 0).length;
    const room = Math.max(0, Math.min(COUNCIL_V3_CONTINUATIONS_PER_REQUEST, COUNCIL_V3_CONTINUATION_LIMIT - used));
    if (!room || stageNumber !== 2) return;
    // 주문 전체에서 부족분이 큰 필드를 고르려고 마지막 단계에서 더 쓸 묶음이 없을 때(썼거나 시도 소진)만 돈다.
    // 앞 물결이 먼저 짧은 필드에 상한을 써 버리면 뒤에 오는 더 큰 부족분을 못 채운다(2026-12-04).
    const written = (group) => group.keys.every((key) => key === "visualization" || merged[key] != null);
    if (!groups.every((group) => written(group) || Number(attemptCounts[group.id] || 0) >= attemptLimit)) return;
    const candidates = [...fusionGroupsForStage(1, context), ...groups].flatMap((group) => group.keys.map((key) => ({ group, key })))
      .filter(({ key }) => STRUCTURED_SECTION_KEYS.includes(key) && targets[key] > 0 && typeof merged[key]?.content === "string" && merged[key].content.trim()
        && Number(attemptCounts[councilContinuationAttemptId(key)] || 0) < 1)
      .map((item) => ({ ...item, chars: merged[item.key].content.length, floor: councilV3FieldFloor(targets[item.key]) * scale, target: targets[item.key] * scale }))
      .filter((item) => item.chars < item.floor)
      .sort((a, b) => (b.floor - b.chars) - (a.floor - a.chars))
      .slice(0, room);
    if (!candidates.length) return;
    if (remainingMs() <= profile.tailReserveMs + FUSION_GROUP_RETRY_MIN_BUDGET_MS) {
      console.warn("[fusion-council-continuation-skipped]", { requestId: text(requestId, 120), stage: stageNumber, remainingMs: remainingMs(), keys: candidates.map((item) => item.key) });
      return;
    }
    const timeoutMs = Math.max(1000, Math.min(flashTimeoutMs, remainingMs() - profile.tailReserveMs));
    const prefix = buildFusionSectionPromptPrefix({ context, stage: stageNumber, priorSections: prior });
    const systemPrompt = cacheSystemPrompt();
    const outcomes = await Promise.allSettled(candidates.map(async ({ group, key, chars, target }) => {
      const attemptId = councilContinuationAttemptId(key);
      const reserved = typeof onAttempt === "function" ? await onAttempt(attemptId, {}) : null;
      attemptCounts[attemptId] = reserved || Number(attemptCounts[attemptId] || 0) + 1;
      const need = Math.max(300, Math.round(target - chars));
      providerCalls += 1;
      let response;
      try {
        response = await providerCall(env, `${prefix}\n\n${councilContinuationInstruction({ key, content: merged[key].content, need })}`, {
          systemPrompt,
          responseMimeType: "application/json",
          responseSchema: COUNCIL_CONTINUATION_SCHEMA,
          attempts: 1,
          // 원칙 17: 출력 토큰 = 부족분 글자→토큰 환산(머리말·JSON 여유 1,500자 포함) + thinking. 16,384 상한이 회당 원가 천장.
          maxOutputTokens: Math.min(16384, tokensRequiredForChars(need) + FUSION_PREMIUM_THINKING),
          temperature: 0.62,
          timeoutMs,
          model: GEMINI_PROSE_MODEL,
          thinkingBudget: FUSION_PREMIUM_THINKING,
          taskType: "fortune",
          fallbackToWorkersAI: false,
          geminiCachedContent: contextCaches.get(GEMINI_PROSE_MODEL) || undefined,
          logContext: { requestId: text(requestId, 120), featureKey: "fusion_fortune", stage: stageNumber, sectionGroup: group.id, continuation: key },
        });
      } catch (error) {
        response = { ok: false, error: text(error?.code, 80) || "provider_exception" };
      }
      if (response?.provider) providers.add(text(response.provider, 40));
      if (response?.model) models.add(text(response.model, 100));
      if (!response?.ok) {
        if (isUnbilledFusionFailure(response) && typeof onAttempt === "function") {
          const returned = await onAttempt(attemptId, { unbilled: true }).catch(() => null);
          if (Number.isInteger(returned) && returned >= 0) attemptCounts[attemptId] = returned;
        }
        return { key, ok: false, issue: text(response?.error, 80) || "provider_failed" };
      }
      const parsed = parseFusionFortuneLLMResponse(response.text);
      const addition = parsed.ok && typeof parsed.value?.content === "string" ? parsed.value.content : "";
      const extended = normalizeFusionProseWhitespace({ [key]: appendCouncilContinuation(merged[key], addition) })[key];
      const next = { ...pickKeys(merged, group.keys), [key]: extended };
      const checked = validateFusionFortuneGroup(next, group, validationOptions);
      if (!checked.ok || extended.content.length <= chars) return { key, ok: false, issue: checked.ok ? "no_addition" : checked.issue };
      await checkpoint({ ...group, stage: stageNumber }, { [key]: extended });
      return { key, ok: true, added: extended.content.length - chars };
    }));
    const storageFailure = outcomes.find((outcome) => outcome.status === "rejected" && outcome.reason?.code === "RESULT_STORAGE_UNAVAILABLE");
    if (storageFailure) throw storageFailure.reason;
    console.warn("[fusion-council-continuation]", { requestId: text(requestId, 120), stage: stageNumber, fields: outcomes.map((outcome, index) => outcome.status === "fulfilled" ? outcome.value : { key: candidates[index].key, ok: false, issue: text(outcome.reason?.message, 80) }) });
  };

  const failedGroups = [];
  // 반복으로 반려된 그룹만 따로 기억한다 — 보완 물결의 지시가 갈린다(buildFusionRepeatInstruction).
  const repeatedGroups = [];
  // 🔴 예산을 확인한 **뒤에** 만든다 — 어차피 호출을 못 할 상황이면 왕복(최대 10초)만 태운다.
  //    접두사가 4,000자 미만이거나 캐시가 꺼져 있거나 생성이 실패하면 null 이고, 그때는
  //    지금까지와 완전히 같은 바디가 나간다(createGeminiContextCache 는 던지지 않는다).
  // A cache is model-specific. Mixed Flash/Pro waves never share its handle.
  for (const group of waveGroups) {
    const model = modelFor(group);
    if (!useContextCache || contextCaches.has(model) || remainingMs() <= profile.tailReserveMs) continue;
    contextCaches.set(model, await createGeminiContextCache(env, {
      prefix: buildFusionSectionPromptPrefix({ context, stage: stageNumber, priorSections: prior }),
      systemPrompt: cacheSystemPrompt(),
      model,
      reasoningTask: isPremiumFusion(context) && isProModel(model) && model === groupModel(group) ? fusionReasoningTask(group) : undefined,
    }));
  }

  try {
    const settled = await Promise.allSettled(waveGroups.map((group) => runGroup(group)));
    const failedStorage = settled.find(outcome => outcome.status === "rejected" && outcome.reason?.code === "RESULT_STORAGE_UNAVAILABLE");
    if (failedStorage) throw failedStorage.reason;
    settled.forEach((outcome, index) => {
      const group = waveGroups[index];
      if (outcome.status !== "fulfilled" || !outcome.value.ok) {
        failedGroups.push(group);
        if (outcome.status === "fulfilled" && outcome.value.issue === "repeated_sentence") repeatedGroups.push(group);
        console.warn("[fusion-fortune-group-failed]", { requestId: text(requestId, 120), stage: stageNumber, sectionGroup: group.id, issue: text(outcome.status === "fulfilled" ? outcome.value.issue : outcome.reason?.message, 80), detail: text(outcome.status === "fulfilled" ? outcome.value.detail : "", 120) });
        return;
      }
      Object.assign(merged, outcome.value.value);
    });
    if (isFusionCouncilV3(context) && isPremiumFusion(context) && !abortSignal?.aborted) await continueCouncilV3Fields();

    // 실패한 그룹만 다시 부른다(분량 미달은 다시 부르지 않는다 — 2026-10-30). 그룹 단위라 예산 안에 들어온다.
    // 🔴 중복은 **모델이 쓴 본문끼리만** 본다. composed(결정론 폴백이 섞인 것)로 재면 폴백이 제
    //    렌즈 문장을 여러 섹션에 재사용하는 구조 때문에 모델 잘못이 아닌 중복이 잡힌다(실측 24건/40자).
    //    2단계는 1단계 본문(prior)까지 포함해 본다 — 2단계가 요약을 그대로 베끼는 것이 잡아야 할 중복이다.
    const duplicates = collectFusionCrossSectionDuplicates({ ...prior, ...merged });
    const duplicatedGroups = groups.filter((group) => !failedGroups.includes(group) && countFusionGroupDuplicates(duplicates, group) >= FUSION_GROUP_DUPLICATE_LIMIT);
    const evidenceTokens = new Map(groups.map((group) => [group.id, collectFusionEvidenceTokens(context, group)]));
    const thinGroups = (isPremiumFusion(context) ? waveGroups : groups).filter((group) => !failedGroups.includes(group) && !duplicatedGroups.includes(group) && isFusionGroupEvidenceThin(pickKeys(merged, group.keys), group, evidenceTokens.get(group.id)));
    const retryTargets = [...failedGroups, ...duplicatedGroups, ...thinGroups].filter(group => Number(attemptCounts[group.id] || 0) < attemptLimit);
    // 연결이 끊긴 뒤에 보완 호출을 또 태우지 않는다. 1차 호출은 provider 안에서 이미 진행 중이라
    // 여기서 못 끊지만, **두 번째 물결**은 막을 수 있다(비용의 절반이 여기다).
    // 🔴 체크포인트(유료) 경로는 이 물결을 돌지 않는다 — 요청당 최대 2묶음(PAID_LLM_PARTS_PER_REQUEST,
    //    엣지 100s)이라 같은 요청에서 보완까지 하면 데드라인을 넘는다. 대신 보완이 남은 묶음은 아래
    //    `missing`에 남아 pending으로 돌아가고, 다음 요청의 waveGroups가 분량 지시와 함께 다시 쓴다.
    if (typeof onCheckpoint !== 'function' && retryTargets.length && !abortSignal?.aborted && remainingMs() > FUSION_GROUP_RETRY_MIN_BUDGET_MS) {
      const retryTimeoutMs = Math.min(groupTimeoutMs, remainingMs() - profile.tailReserveMs);
      const repairProgress = { phase: "repair", total: retryTargets.length, done: 0 };
      const retried = await Promise.allSettled(retryTargets.map((group) => runGroup(group, {
        attempts: 1,
        timeoutMs: retryTimeoutMs,
        // 🔴 분량 지시는 실제로 짧은 그룹에만 준다. 중복만으로 불려 온 그룹에 붙이면 "목표에 크게
        //    못 미칩니다" 가 사실이 아닌 채로 나가 모델이 엉뚱한 곳을 늘린다.
        extraInstruction: [
          repeatedGroups.includes(group) ? buildFusionRepeatInstruction() : "",
          !repeatedGroups.includes(group) && failedGroups.includes(group) ? buildFusionShortfallInstruction(group, countFusionGroupChars(merged, group)) : "",
          buildFusionDuplicateInstruction(group, duplicates.filter(item => !item.keys.some(key => personalizedKeys.has(key)))),
          thinGroups.includes(group) ? buildFusionEvidenceInstruction(evidenceTokens.get(group.id)) : "",
        ].filter(Boolean).join("\n\n"),
        progress: repairProgress,
        persist: false,
      })));
      for (const [index, outcome] of retried.entries()) {
        if (outcome.status !== "fulfilled" || !outcome.value.ok) continue;
        const group = retryTargets[index];
        const previousChars = countFusionGroupChars(merged, group);
        const nextChars = countFusionGroupChars(outcome.value.value, group);
        // 재생성이 더 길 때 교체한다 — 더 짧아진 결과로 기존 본문을 덮어쓰지 않는다.
        // 다만 중복을 실제로 줄였거나 근거 인용이 생겼다면 분량이 조금 준 것은 받는다. 안 그러면
        // 그 이유로 부른 재생성이 "몇 자 짧다"는 이유로 전부 버려져 이 물결이 통째로 헛돈다.
        const reducedDuplicates = countFusionGroupDuplicates(collectFusionCrossSectionDuplicates({ ...prior, ...merged, ...outcome.value.value }), group) < countFusionGroupDuplicates(duplicates, group);
        const gainedEvidence = thinGroups.includes(group) && !isFusionGroupEvidenceThin(outcome.value.value, group, evidenceTokens.get(group.id));
        if (nextChars <= previousChars && !((reducedDuplicates || gainedEvidence) && nextChars >= previousChars * FUSION_GROUP_RETRY_RATIO)) continue;
        await checkpoint(group, outcome.value.value);
        const stillFailedIndex = failedGroups.indexOf(group);
        if (stillFailedIndex >= 0) failedGroups.splice(stillFailedIndex, 1);
      }
      const storageFailure = retried.find(outcome => outcome.status === "rejected" && outcome.reason?.code === "RESULT_STORAGE_UNAVAILABLE");
      if (storageFailure) throw storageFailure.reason;
    } else if (retryTargets.length) {
      console.warn("[fusion-fortune-group-retry-skipped]", { requestId: text(requestId, 120), stage: stageNumber, remainingMs: remainingMs(), aborted: abortSignal?.aborted === true, groups: retryTargets.map((group) => group.id) });
    }
  } finally {
    // 다 쓴 캐시는 바로 지운다 — 저장은 시간당 과금이고 TTL(300초)은 안전망일 뿐이다.
    await Promise.all([...contextCaches.values()].map(cache => deleteGeminiContextCache(env, cache)));
    contextCaches.clear();
  }

  await checkpointQueue;
  // v3 결과에는 councilVersion 을 함께 싣는다 — 배달 판정(premiumTargetsFor·fusionGroupSpecsFor)이 v3 목표·심화 장을 보게 한다.
  const composed = { ...prior, ...merged, ...(isPremiumFusion(context) ? { reportVersion: context.reportVersion } : {}), ...(isFusionCouncilV3(context) ? { councilVersion: context.councilVersion } : {}) };
  // 🔴 optional(분야 장) 묶음은 시도를 다 쓰면 기다리지 않는다 — 결제 뒤 배달이 우선이고, 빠진 장은
  //    배달 판정에서 domain_chapter_missing(강등)으로 남는다.
  const exhaustedOptional = (group) => group.optional && Number(attemptCounts[group.id] || 0) >= attemptLimit;
  const missing = groups.filter((group) => !exhaustedOptional(group)).filter((group) => !validateFusionFortuneGroup(composed, group, validationOptions).ok
    || (context.version === FUSION_EXPERT_VERSION && group.stage === 1 && !fusionSignalSystems(group).every((system) => validFusionSignals(composed[`${system}Section`], system, context))));
  if (missing.length) {
    return { result: composed, deliverable: false, generationSource: "gemini_partial", providerCalls, ...(modelFallbacks ? { modelFallbacks } : {}),
      // A group still waiting for the plan cannot run, so its unspent attempts never justify another try.
      automaticRetryAllowed: missing.some(group => !fusionGroupWaitsForPlan(group, context, stageNumber, composed) && Number(attemptCounts[group.id] || 0) < attemptLimit),
      pendingGroups: missing.map(group => group.id), qualityIssues: ["groups_incomplete"], stage: stageNumber };
  }
  let rescuedThisWave = false;
  if (plan2 && stageNumber === 2) {
    const rescue = await rescueFusionPlan2EmptyChapters({ composed, groups, exhaustedOptional, attemptCounts, attemptLimit, runGroup, waveGroups, checkpointed: typeof onCheckpoint === "function", remainingMs, abortSignal, requestId });
    rescuedThisWave = rescue.ran === true;
    if (rescue.pending) {
      return { result: composed, deliverable: false, generationSource: "gemini_partial", providerCalls, ...(modelFallbacks ? { modelFallbacks } : {}),
        automaticRetryAllowed: true, pendingGroups: rescue.pending, qualityIssues: ["rescue_pending"], stage: stageNumber };
    }
  }
  if (plan2 && stageNumber === 2) {
    // 🔴 수리는 모든 초안이 나온 뒤 책당 최대 2그룹만. 분량은 끝내 모자라도 배달을 막지 않는다.
    const repair = await repairFusionPlan2Groups({ context, composed, groups, waveGroups: rescuedThisWave ? [{ id: "chapter-rescue" }] : waveGroups, attemptCounts, attemptLimit, priorSnapshot, validationOptions, runGroup, merged, prior, onCheckpoint, remainingMs, abortSignal, requestId });
    if (repair.pending) {
      return { result: composed, deliverable: false, generationSource: "gemini_partial", providerCalls, ...(modelFallbacks ? { modelFallbacks } : {}),
        automaticRetryAllowed: true, pendingGroups: repair.pending, qualityIssues: ["repair_pending"], stage: stageNumber };
    }
    Object.assign(composed, repair.updates);
    scrubFusionPlan2Assembly(composed, context, requestId);
    // v3: 근거·시기·말투를 문장 단위로 교정한다(거부 없음, 장을 비우지 않음).
    if (isFusionCouncilV3(context)) {
      const quality = applyFusionCouncilQuality(composed, context, { proseKeys: ["openingMessage", ...FUSION_PROSE_KEYS], now });
      if (quality.sections.length || quality.turns.removed || quality.turns.corrected || quality.nyang || quality.typos || quality.address) console.warn("[fusion-council-quality]", { requestId: text(requestId, 120), ...quality });
    }
  }
  if (context.version === FUSION_EXPERT_VERSION) composed.evidenceCrossCheck = buildFusionEvidenceCrossCheck(composed, context);
  // v3: 1단계가 끝난 의견으로 회의 근거층을 만든다. 저장본이 같은 의견에서 나왔으면 다시 쓴다(복구 경로).
  if (isFusionCouncilV3(context)) composed.councilEvidence = fusionCouncilEvidenceFor(context, composed);
  if (stageNumber === 1) return { result: composed, deliverable: true, generationSource: "gemini", providerCalls, qualityTier: "partial", stage: 1 };
  composed.visualization = normalizeFusionVisualization(composed.visualization, context, { now });
  // 🔴 검증만 정규화본을 보고 저장은 원본을 하던 탓에, R5의 adapt·pause·advance가 그대로 화면에
  //    가서 배지·체계 이름이 비었다. 배달본에도 정규화된 입장(과 라벨)을 싣는다. 전문가판의
  //    confidence는 "확률 아님" 계약대로 원본(0)을 두고, 게이지를 쓰는 기존판만 분포값으로 맞춘다.
  const normalizedVerdict = normalizeFusionFinalVerdict(composed.finalVerdict);
  if (normalizedVerdict.ok) {
    composed.finalVerdict = { ...composed.finalVerdict, systemVerdicts: normalizedVerdict.value.systemVerdicts,
      ...(context.version === FUSION_EXPERT_VERSION ? {} : { confidence: normalizedVerdict.value.confidence }) };
  }
  // Every group already passed acceptance above; judge the delivery tier on real length so a
  // report that stayed short after its repairs is labelled degraded, not full.
  const decision = resolveFusionFortuneDelivery(supplementFusionTraits(composed, context, { ...validationOptions, ignoreLength: false }, requestId), { ...validationOptions, ignoreLength: false });
  return { result: decision.value || composed, deliverable: decision.deliverable, automaticRetryAllowed: false, generationSource: "gemini", providerCalls, ...(modelFallbacks ? { modelFallbacks } : {}), qualityTier: decision.tier, qualityNotice: decision.qualityNotice, qualityIssues: [...(decision.issues || []), ...(collectFusionCrossSectionDuplicates(composed).length ? ["cross_section_duplicate"] : [])], stage: 2 };

}

export async function generateFusionFortuneWithConfiguredLLM(args = {}) {
  if (isFusionFortuneRealLlmAllowed(args.env || {})) return generateFusionFortuneWithRealLLM(args);
  if (isFusionFortuneMockFlowEnabled(args.env || {})) {
    const stageNumber = Number(args.stage) || 1;
    const groups = fusionGroupsForStage(stageNumber, args.context);
    if (!groups.length) throw Object.assign(new Error("FUSION_FORTUNE_INVALID_STAGE"), { code: FUSION_FORTUNE_ERROR_CODES.INVALID_INPUT });
    const full = attachQuestionFocusedFusionReading(await generateFusionFortuneWithMockLLM(args), args.context);
    const stageKeys = groups.flatMap((group) => group.keys);
    // mock 도 단계 계약을 지킨다 — 1단계는 그 단계 키만, 2단계는 1단계 보관본 위에 나머지를 얹는다.
    const prior = stageNumber === 2 && args.priorResult && typeof args.priorResult === "object" ? args.priorResult : {};
    const result = { ...prior, ...pickKeys(full, stageKeys) };
    // mock 도 그룹 진행 이벤트를 흘려보내 로딩 화면이 같은 계약을 보게 한다.
    for (const [index, group] of groups.entries()) {
      await emitFusionFortuneStage(args.onStage, "compose", { generationStage: stageNumber, group: group.id, groupLabel: group.stageLabel, phase: "compose", completedGroups: index + 1, totalGroups: groups.length });
    }
    return stageNumber === 1
      ? { result, deliverable: true, generationSource: "mock", qualityTier: "partial", qualityIssues: [], qualityNotice: "", stage: 1 }
      : { result, deliverable: true, generationSource: "mock", stage: 2 };
  }
  const error = new Error("FUSION_FORTUNE_GENERATION_DISABLED");
  error.code = FUSION_FORTUNE_ERROR_CODES.FEATURE_DISABLED;
  throw error;
}

// 스토어는 이제 "오늘의 선착순 100자리"와 requestId 멱등성만 지킨다. 과금은 표준 회당 결제가
// 맡으므로 잔액(ticket balance) 개념이 사라졌다.
export function createMemoryFusionFortuneStore(seed = {}) {
  const attempts = new Map(Object.entries(seed.attempts || {}));
  let reservationQueue = Promise.resolve();
  const withReservationLock = (run) => {
    const previous = reservationQueue;
    let release;
    reservationQueue = new Promise((resolve) => { release = resolve; });
    return previous.then(async () => { try { return await run(); } finally { release(); } });
  };
  return {
    attempts,
    async reserve(userId, dateKey, requestId, now = new Date()) { return withReservationLock(async () => {
      // released(실패·중단)는 끝난 시도다. 409 로 막으면 그 requestId 로 결제한 사용자가
      // 결과를 영원히 못 받는다 — 증빙이 requestId 에 묶여 있어 새 id 로는 안 잡힌다.
      // 🔴 "reserved"가 신선도 창(FUSION_RESERVATION_FRESHNESS_MS)을 넘겨도 마찬가지로 다시 연다
      //    — 플랫폼이 생성 도중 워커를 강제 종료하면 release()가 아예 호출되지 못해 그대로 묶인다.
      const previous = attempts.get(requestId);
      const stale = previous?.status === "reserved" && now.getTime() - Number(previous.reservedAt || 0) >= FUSION_RESERVATION_FRESHNESS_MS;
      if (previous && previous.status !== "released" && !stale) return { ok: false, errorCode: FUSION_FORTUNE_ERROR_CODES.REQUEST_IN_PROGRESS, status: 409 };
      const leaseToken = crypto.randomUUID();
      attempts.set(requestId, { userId: String(userId), dateKey, status: "reserved", reservedAt: now.getTime(), leaseToken });
      return { ok: true, userId: String(userId), dateKey, requestId, leaseToken };
    }); },
    async release(reservation) { const previous = attempts.get(reservation.requestId); if (previous?.leaseToken === reservation.leaseToken && previous?.status === "reserved") attempts.set(reservation.requestId, { ...previous, status: "released" }); },
    async commit(reservation) { const previous = attempts.get(reservation.requestId); if (!previous || previous.status !== "reserved" || previous.leaseToken !== reservation.leaseToken) return null; attempts.set(reservation.requestId, { ...previous, status: "completed" }); return { committed: true }; },
  };
}

export function createMongoFusionFortuneStore(env = {}) {
  return {
    async reserve(userId, dateKey, requestId, now = new Date()) {
      return withMongoRetry(env, async () => {
        const leaseToken = crypto.randomUUID();
        const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
        const staleReservedBefore = new Date(now.getTime() - FUSION_RESERVATION_FRESHNESS_MS);
        try {
          // released(실패·중단)된 시도, 또는 신선도 창(FUSION_RESERVATION_FRESHNESS_MS)을 넘기고도
          // "reserved"에 멈춘 시도는 같은 requestId 로 다시 연다. 후자는 플랫폼이 생성 도중 워커를
          // 강제 종료해 release()가 호출되지 못한 경우다 — 결제 증빙이 requestId 에 묶여 있어,
          // 여기서 계속 막으면 이미 결제한 사용자가 만료 TTL(10분)까지 결과를 받을 길이 사라진다.
          const reopened = await FusionFortuneGenerationAttempt.findOneAndUpdate(
            { requestId, userId: objectIdOrString(userId), $or: [{ status: "released" }, { status: "reserved", updatedAt: { $lt: staleReservedBefore } }] },
            { $set: { status: "reserved", dateKey, expiresAt, leaseToken } },
          ).lean();
          if (!reopened) {
            await FusionFortuneGenerationAttempt.create({ requestId, userId: objectIdOrString(userId), dateKey, status: "reserved", expiresAt, leaseToken });
          }
          return { ok: true, userId: String(userId), dateKey, requestId, leaseToken };
        } catch (error) {
          if (Number(error?.code) === 11000) return { ok: false, errorCode: FUSION_FORTUNE_ERROR_CODES.REQUEST_IN_PROGRESS, status: 409 };
          throw error;
        }
      }, { retries: 0 });
    },
    async release(reservation) {
      await withMongoRetry(env, () => FusionFortuneGenerationAttempt.updateOne({ requestId: reservation.requestId, userId: objectIdOrString(reservation.userId), leaseToken: reservation.leaseToken, status: "reserved" }, { $set: { status: "released" } }), { retries: 0 });
    },
    async commit(reservation) {
      const attempt = await withMongoRetry(env, () => FusionFortuneGenerationAttempt.updateOne({ requestId: reservation.requestId, userId: objectIdOrString(reservation.userId), leaseToken: reservation.leaseToken, status: "reserved" }, { $set: { status: "completed" } }), { retries: 0 });
      return Number(attempt.modifiedCount || 0) === 1 ? { committed: true } : null;
    },
  };
}

export async function buildFusionFortuneStatus({ userId = "", enabled = true } = {}) {
  const loggedIn = Boolean(text(userId));
  const pricing = { featureKey: FUSION_FORTUNE_PAID_FEATURE_KEY };
  if (!enabled) return { isLoggedIn: loggedIn, pricing, canGenerate: false, nextAction: "disabled", message: "초융합 운세는 준비 중입니다." };
  if (!loggedIn) {
    return { isLoggedIn: false, pricing, canGenerate: false, nextAction: "login", message: "초융합 운세는 로그인 후 이용할 수 있어요.", cta: { label: "로그인하기", targetPath: "/login", reason: "login_required" } };
  }
  // 결제 여부는 여기서 판정하지 않는다 — 진입 시 서버 선검사를 두면 결제창 앞 지연이 되살아난다.
  // 결제는 생성 요청 직전 공용 게이트가 처리한다.
  return { isLoggedIn: true, pricing, canGenerate: true, nextAction: "generate", message: "생년 정보를 입력하면 여섯 체계를 한 번에 읽어 드려요." };
}

/**
 * 생성 요청 진입점. stage 1(체계별 섹션) → stage 2(통합·행동·결론) 두 요청으로 나뉜다.
 * 2단계는 호출자(라우트)가 같은 requestId 의 1단계 보관본을 priorResult 로 넘긴다 — 없으면
 * STAGE_ONE_MISSING(409, retryable) 로 돌려보내 클라이언트가 1단계부터 다시 잇게 한다.
 * 결제 증빙은 두 단계 모두 같은 requestId 로 조회만 한다(재과금·쓰기 없음).
 */
const loadFusionHistory = async (env, args) => (await import("./life-calibration-compute.js")).loadSelfLifeCalibration(env, args);

export async function generateFusionFortuneRequest({ input = {}, loadHistory = loadFusionHistory, userId = "", requestId, dateKey, store, resolvePaidAccess, now = new Date(), contextBuilder = buildFusionFortuneContext, generator = generateFusionFortuneWithConfiguredLLM, env = {}, onStage, abortSignal, onDelivery, onCheckpoint, stage = 1, priorResult = null, priorGenerationSource = "", priorSnapshot = null, onSnapshot, onAttempt, onReserved, onReleased, onRecoveryRequested, onDeferred, budget = "interactive" } = {}) {
  if (!text(userId)) return { ok: false, status: 401, error: FUSION_FORTUNE_ERROR_CODES.AUTH_REQUIRED, message: "로그인이 필요합니다." };
  const stageNumber = Number(stage) || 1;
  if (stageNumber !== 1 && stageNumber !== 2) return { ok: false, status: 400, error: FUSION_FORTUNE_ERROR_CODES.INVALID_INPUT, message: "입력 정보를 확인해 주세요." };
  if (priorSnapshot?.input && priorSnapshot.requestId === String(requestId)) input = priorSnapshot.input;
  // 🔴 v2 롤백 스위치. 새 요청만 v1 로 내린다 — 이미 시작한 요청(스냅샷·1단계 보관본)은 그 버전 그대로
  //    이어야 입력 신원(fusionInputIdentity 가 reportVersion 을 해시한다)과 저장된 장이 맞는다.
  else if (isDomainFusion(input) && String(env.FUSION_PREMIUM_V2_ENABLED || "").toLowerCase() === "false" && !isDomainFusion(priorResult)) input = { ...input, reportVersion: FUSION_PREMIUM_VERSION };
  let normalized; try { normalized = validateFusionFortuneInput(input); } catch { return { ok: false, status: 400, error: FUSION_FORTUNE_ERROR_CODES.INVALID_INPUT, message: "입력 정보를 확인해 주세요." }; }
  const safeId = safeRequestId(requestId);
  const identity = await fusionInputIdentity(normalized, safeId);
  if (priorResult?.expertMeta && !fusionCheckpointMatches(priorResult, identity)) {
    return { ok: false, status: 409, error: FUSION_FORTUNE_ERROR_CODES.INVALID_INPUT, retryable: true, retryRequestId: safeId };
  }


  // 결제 증빙을 먼저 확인한다. 증빙은 requestId 로 조회되므로 같은 requestId 재시도는
  // 이중 과금 없이 통과한다 — 생성이 실패한 결제 사용자가 결과를 받을 수 있는 근거다.
  const paid = await resolveFusionFortunePaidAccess(resolvePaidAccess, { userId: text(userId, 120), requestId: safeId });
  if (!paid.ok) {
    if (paid.revoked) return { ok: false, status: 403, reason: "RESULT_ACCESS_REVOKED", error: "RESULT_ACCESS_REVOKED", resultId: safeId, retryable: false, message: "취소·환불된 결제의 결과는 제공할 수 없어요." };
    return paid.degraded
      ? { ok: false, status: 503, retryable: true, error: FUSION_FORTUNE_ERROR_CODES.PAYMENT_CHECK_DEGRADED, message: "결제 내역을 확인하지 못했어요. 잠시 후 다시 시도해 주세요. 이미 결제하셨다면 차감되지 않습니다." }
      : { ok: false, status: 402, error: FUSION_FORTUNE_ERROR_CODES.PAYMENT_REQUIRED, message: "초융합 운세는 1회 50,000원입니다.", pricing: { featureKey: FUSION_FORTUNE_PAID_FEATURE_KEY } };
  }

  if (stageNumber === 2 && !hasFusionStageOneResult(priorResult)) {
    return { ok: false, status: 409, error: FUSION_FORTUNE_ERROR_CODES.STAGE_ONE_MISSING, message: "앞 단계 결과를 찾지 못해 처음부터 다시 이어갑니다. 추가 결제는 없습니다.", retryable: true, retryRequestId: safeId, stage: 1 };
  }

  // 2단계는 별도 예약 키(#s2)를 쓴다 — 1단계 예약은 배달 후 completed 로 잠겨 같은 키로는 409 다.
  const reservation = await store.reserve(userId, dateKey || getFusionFortuneDateKey(now), fusionStageReservationId(safeId, stageNumber), now);
  if (!reservation.ok) {
    return { ok: false, status: reservation.status, error: reservation.errorCode, message: "이미 처리 중인 요청입니다." };
  }
  let committed = false;
  let deliveryLease = null;
  // 실패 진단용. 어느 관문에서 얼마 만에 죽었는지가 프로덕션에서 유일한 단서다.
  const startedAt = Date.now();
  let generationSourceForLog = "";
  try {
    throwIfFusionFortuneAborted(abortSignal);
    if (typeof onReserved === "function") deliveryLease = await onReserved();
    if (typeof onRecoveryRequested === "function" && priorSnapshot?.context) {
      priorSnapshot = await onRecoveryRequested(deliveryLease) || priorSnapshot;
    }
    const calculationDate = priorSnapshot?.calculatedAt ? new Date(priorSnapshot.calculatedAt) : priorResult?.expertMeta?.calculatedAt ? new Date(priorResult.expertMeta.calculatedAt) : now;
    // 새 한국어 상담만 성향 묶음을 만든다. 저장된 계산이나 앞 단계가 있으면 그 상담이 시작한 판 그대로 간다.
    const traitSource = !priorSnapshot?.context && !priorResult && normalized.contextVersion === 2 && traitPackOn(env, "fusion", normalized.locale) ? collectTraitProfiles() : null;
    const contextResult = priorSnapshot?.context ? { ok: true, context: priorSnapshot.context } : await contextBuilder(normalized, { now: calculationDate, env, onStage, gyeokgukAuthorityV2: !priorResult && sajuAuthorityOn(env), ...(traitSource ? { onTraitSource: traitSource.onTraitSource } : {}), ...(normalized.contextVersion === 2 ? { tarotSeed: `${userId}:${safeId}` } : {}) });
    if (!contextResult?.ok) throw Object.assign(new Error("context"), { code: FUSION_FORTUNE_ERROR_CODES.CONTEXT_FAILED });
    // 질문 직답 계약 버전은 새 계산 컨텍스트에만 고정한다. 재개는 저장된 컨텍스트의 값(없으면 OFF)을 쓴다.
    if (!priorSnapshot?.context && !priorResult && selectAnswerVoice(env)) contextResult.context = { ...contextResult.context, answerVoice: selectAnswerVoice(env) };
    if (!priorSnapshot?.context && !priorResult && isDomainFusion(contextResult.context)) contextResult.context = { ...contextResult.context, questionReportVersion: 1 };
    // 그룹 계획 2판도 새 계산 컨텍스트에만 박는다 — 진행 중인 세션은 저장된 컨텍스트(판 없음)대로 끝난다.
    if (!priorSnapshot?.context && !priorResult && shouldPinFusionGroupPlanV2(contextResult.context, env)) contextResult.context = { ...contextResult.context, groupPlanVersion: FUSION_GROUP_PLAN_VERSION };
    // 마스터 회의(v3)도 새 계산 컨텍스트에만 박는다. 핀 없는 세션(진행 중 주문)은 v2 로 끝난다.
    if (!priorSnapshot?.context && !priorResult && shouldPinFusionCouncilV3(contextResult.context, env)) contextResult.context = { ...contextResult.context, councilVersion: FUSION_PREMIUM_V3 };
    // 신살 사실 블록 핀도 새 전문가 판 계산 컨텍스트에만 박는다. 핀 없이 저장된 세션은 플래그를 켜도 끝까지 off 다.
    // 핀은 비공개 스냅샷 컨텍스트에만 남고 입력 식별자·캐시 접두사·프롬프트 투영에는 들어가지 않는다.
    if (!priorSnapshot?.context && !priorResult && contextResult.context?.version === FUSION_EXPERT_VERSION && selectShinsalFacts(env, "fusion")) contextResult.context = { ...contextResult.context, shinsalFacts: selectShinsalFacts(env, "fusion") };
    // 승인 판정 주문의 타고난 성향 근거도 새 계산 컨텍스트에만 줄째 저장한다. 1단계와 2단계, 재시도와 재개가 같은 줄을 읽는다.
    // 성향 묶음이 있으면 그것이 이 자리를 대신하고, 말투도 "알아봐 주기"(answer-voice-v6)로 고정한다.
    const traitPack = traitSource ? fusionTraitPack(contextResult.context, traitSource.profiles()) : null;
    if (traitPack) contextResult.context = { ...contextResult.context, traitPack, answerVoice: TRAIT_PACK_VOICE };
    if (!traitPack && !priorSnapshot?.context && !priorResult && contextResult.context?.systems?.saju?.sajuAuthority) {
      const traitLines = natalTraitLines(env, "fusion", { authority: contextResult.context.systems.saju.sajuAuthority });
      if (traitLines.length) contextResult.context = { ...contextResult.context, traitLines };
    }
    let history = priorSnapshot?.history;
    if (!priorSnapshot && !priorResult && onSnapshot && typeof input.historyProfileId === "string" && input.historyProfileId.length <= 80) {
      const pin = await pinConsultationHistory(env, "fusion", userId, input.historyProfileId, loadHistory);
      if (pin) history = { ...pin, profileId: input.historyProfileId };
    }
    if (!priorSnapshot?.context && typeof onSnapshot === "function") {
      const saved = await onSnapshot({ requestId: safeId, input: normalized, context: contextResult.context, calculatedAt: calculationDate.toISOString(), lease: deliveryLease, ...(history ? { history } : {}) });
      if (saved?.context) history = saved.history;
    }
    if (typeof onDeferred === 'function' && await onDeferred()) {
      await store.release(reservation, now);
      return { ok: true, status: 202, requestId: safeId, stage: stageNumber, nextStage: stageNumber, stageStatus: 'partial', result: priorResult || {}, retryable: true, automaticRetryAllowed: true };
    }
    throwIfFusionFortuneAborted(abortSignal);
    // 🔴 데드라인 시계를 요청 시작 시점(결제 증빙 직후)으로 고정해 넘긴다. 컨텍스트 빌드(6개
    //    계산기)가 LLM 그룹보다 먼저 같은 120초 예산을 소모하므로, 생성기가 시계를 새로 시작하면
    //    컨텍스트 시간이 예산에 안 잡혀 Cloudflare 엣지 한도(~100s)를 넘겨 요청이 도중에 죽는다.
    const expertMeta = { version: FUSION_EXPERT_VERSION, calculationVersion: FUSION_EXPERT_VERSION, promptVersion: FUSION_EXPERT_VERSION, identity, locale: normalized.locale, calculatedAt: calculationDate.toISOString(), pendingStage: stageNumber, complete: false };
    const withMetadata = (value) => normalized.contextVersion === 2 ? { ...value, ...(isPremiumFusion(normalized) ? { reportVersion: normalized.reportVersion } : {}), expertMeta: { ...expertMeta, systems: Object.fromEntries(["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"].map((system) => [system, { calculation: "complete", analysis: validFusionSignals(value?.[`${system}Section`], system, contextResult.context) ? "complete" : "pending" }])) }, tarotCards: contextResult.context.tarotSpread?.cards || [] } : value;
    const generated = await generator({ ...(history ? { readHistory: () => readConsultationHistory(env, "fusion", history, userId, history.profileId, loadHistory, normalized.concern ? analyzeQuestionIntent(normalized.concern).primary : null) } : {}), input: normalized, context: contextResult.context, onAttempt: typeof onAttempt === "function" ? (groupId, attemptOptions) => onAttempt(groupId, deliveryLease, attemptOptions) : undefined, env, requestId: safeId, userId, onStage, now: calculationDate, abortSignal, deadlineStartAt: startedAt, stage: stageNumber, priorResult, priorGenerationSource, priorSnapshot, budget,
      onCheckpoint: typeof onCheckpoint === "function" ? (value) => onCheckpoint({ requestId: safeId, lease: deliveryLease, result: withMetadata(value), generationSource: "gemini_partial", qualityTier: "partial", stage: stageNumber, nextStage: stageNumber, status: "partial" }) : undefined,
    });
    if (generated?.result && normalized.contextVersion === 2) {
      generated.result = withMetadata(generated.result);
      generated.result.expertMeta = { ...generated.result.expertMeta, pendingStage: stageNumber === 1 && generated.deliverable ? 2 : stageNumber, complete: stageNumber === 2 && generated.deliverable === true };
    }

    if (generated?.result) delete generated.result.deliveryRepairGroups;

    generationSourceForLog = generated?.generationSource || "";
    const result = generated?.result && generated?.deliverable !== undefined ? generated.result : generated;
    if (generated?.deliverable === false && result) {
      if (typeof onDelivery === "function") await onDelivery({ requestId: safeId, lease: deliveryLease, result, generationSource: generated?.generationSource || "gemini_partial", qualityTier: "partial", stage: stageNumber, status: "partial", nextStage: stageNumber });
      await store.release(reservation, now).catch(() => {});
      return { ok: true, status: 202, requestId: safeId, stage: stageNumber, nextStage: stageNumber, stageStatus: "partial", result, retryable: true,
        automaticRetryAllowed: generated.automaticRetryAllowed !== false, pendingGroups: generated.pendingGroups,
        qualityTier: "partial", generationSource: generated?.generationSource || "gemini_partial" };
    }
    if (generated?.deliverable === false || !result) throw Object.assign(new Error("generation"), { code: FUSION_FORTUNE_ERROR_CODES.GENERATION_FAILED, issues: generated?.qualityIssues });
    // 생성기가 이미 등급을 냈으면 그 판정을 쓴다 — 같은 결과를 두 번 재는 것은 비용일 뿐이고,
    // 두 호출이 서로 다른 답을 내면 배달 직전에 이유 없이 죽는다(중첩 사전검사).
    // 1단계는 전체 계약을 재지 않는다(총 분량·요약·판정은 2단계 키). 생성기가 partial 로 표시한다.
    // 1단계는 전체 계약(30,000자·통합·판정)을 평가할 수 없다. 대신 2단계가 입력으로 삼을 최소 구조
    // (체계별 섹션 여섯 개)를 확인한다 — 여기서 통과 못 하면 티켓·자리를 소모하지 않고 실패로 돌려보낸다.
    const delivery = stageNumber === 1
      ? hasFusionStageOneResult(result)
        ? { deliverable: true, tier: "partial", value: result, issues: generated?.qualityIssues || [], qualityNotice: "" }
        : { deliverable: false, tier: "rejected", issues: ["stage_one_incomplete"] }
      : generated?.qualityTier
        ? { deliverable: true, tier: generated.qualityTier, value: result, issues: generated.qualityIssues || [], qualityNotice: generated.qualityNotice }
        : resolveFusionFortuneDelivery(result, fusionValidationOptions(contextResult.context, normalized));
    const stageStatus = stageNumber === 1 ? "partial" : "completed";
    if (!delivery.deliverable) throw Object.assign(new Error("result"), { code: FUSION_FORTUNE_ERROR_CODES.RESULT_INVALID, issues: delivery.issues });
    // 🔴 여기서부터는 abort 검사를 하지 않는다. 결제는 생성 **전에** 끝났으므로, 완성된 글을
    //    손에 쥔 채 취소로 던지면 30,000원을 받고 0을 주는 것이 된다. 취소는 아직 만들지 않은
    //    것을 안 만들게 하는 장치이지, 이미 만든 것을 버리는 장치가 아니다.
    //    (2026-09-03 사고: 배달 직전·직후 두 곳의 취소 검사가 완성품을 버리고 있었다.)
    if (typeof onDelivery === "function") {
      await onDelivery({ requestId: safeId, lease: deliveryLease, result: delivery.value, generationSource: generated?.generationSource || "mock", qualityTier: delivery.tier, qualityNotice: delivery.qualityNotice, stage: stageNumber, nextStage: stageNumber === 1 ? 2 : null, status: stageStatus });
    }
    const commitResult = await store.commit(reservation, now);
    if (!commitResult) {
      console.warn("[fusion-fortune-commit-failed-after-delivery]", {
        requestId: safeId,
        elapsedMs: Date.now() - startedAt,
      });
    }
    committed = true;
    if (stageNumber === 2) await emitFusionFortuneStage(onStage, "fusion");
    const status = await buildFusionFortuneStatus({ userId }).catch(() => ({
      isLoggedIn: true,
      pricing: { featureKey: FUSION_FORTUNE_PAID_FEATURE_KEY },
      canGenerate: true,
      nextAction: "generate",
      message: "초융합 운세 결과가 완성되었어요.",
    }));
    return { ok: true, status: 200, requestId: safeId, stage: stageNumber, nextStage: stageNumber === 1 ? 2 : null, stageStatus, result: delivery.value, fusionStatus: status, generationSource: generated?.generationSource || "mock", providerCalls: count(generated?.providerCalls) || undefined, qualityTier: delivery.tier, qualityNotice: delivery.qualityNotice };
  } catch (error) {
    if (!committed) await store.release(reservation, now).catch(() => {});
    if (error instanceof TossError) throw error;
    const code = error?.code || FUSION_FORTUNE_ERROR_CODES.GENERATION_FAILED;
    const cancelled = code === FUSION_FORTUNE_ERROR_CODES.CANCELLED;
    // 🔴 실패해도 어느 관문에서 죽었는지 남겨야 한다. 예전에는 사용자에게 보낸 문구가 전부라
    //    프로덕션에서 검증 실패인지 타임아웃인지 예외인지 가릴 방법이 없었다.
    console.warn("[fusion-fortune-failed]", {
      requestId: safeId,
      generationStage: stageNumber,
      stage: text(error?.message, 40),
      errorCode: text(code, 80),
      issues: Array.isArray(error?.issues) ? error.issues.slice(0, 8) : [],
      elapsedMs: Date.now() - startedAt,
      generationSource: text(generationSourceForLog, 40),
    });
    // 결제는 생성 전에 이미 끝났으므로 "차감되지 않았다"고 말하면 거짓이 된다. 실제로 안전한 것은
    // 같은 requestId 로 다시 시도하면 추가 결제가 없다는 점이다.
    // 🔴 retryable 을 함께 준다 — 이 값이 없으면 새로고침으로 메모리 상태를 잃은 사용자에게
    //    재시도 버튼이 사라지고, 3만원을 낸 요청을 회수할 방법이 화면에서 없어진다.
    return {
      ok: false,
      status: code === "RESULT_ACCESS_REVOKED" ? 403 : code === "RESULT_STORAGE_UNAVAILABLE" ? 503 : code === FUSION_FORTUNE_ERROR_CODES.REQUEST_IN_PROGRESS ? 409 : cancelled ? 499 : code === FUSION_FORTUNE_ERROR_CODES.CONTEXT_FAILED ? 502 : code === FUSION_FORTUNE_ERROR_CODES.FEATURE_DISABLED ? 503 : 500,
      error: code,
      ...(code === "RESULT_STORAGE_UNAVAILABLE" ? { reason: code, resultId: error.resultId || safeId } : {}),
      message: cancelled ? "분석을 중단했어요. 같은 요청으로 다시 시도해도 추가 결제는 없습니다." : "결과를 준비하지 못했어요. 같은 요청으로 다시 시도해도 추가 결제는 없습니다.",
      retryRequestId: safeId,
      stage: stageNumber,
      retryable: code !== "RESULT_ACCESS_REVOKED",
      issues: Array.isArray(error?.issues) ? error.issues.slice(0, 8) : undefined,
    };
  } finally {
    if (deliveryLease && typeof onReleased === "function") await onReleased(deliveryLease).catch(() => {});
  }
}

// 테스트 전용: 신살 블록 판정·계산·추정을 그대로 노출한다.
export const __fusionShinsalTestUtils = Object.freeze({ buildFusionGroupCallPrompt, fusionSajuShinsalBlock, estimateFusionPromptTokens, FUSION_SHINSAL_PROMPT_BUDGET });
