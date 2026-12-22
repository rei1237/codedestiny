import {appendQuestionFit} from '../lib/question-fit.js';
import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { existingGgulPassAccess, deferStoredGgulDelivery, ggulNativeLeaseMs, ggulNativeTimeoutMs } from '../lib/ggul-native-delivery.js';
import { pinAnswerVoice, selectAnswerVoice } from "../lib/consultation-answer-contract.js";
import { runWithAiLocale, storedAiLocale } from '../lib/ai-locale-context.js';
import { jsonSchemaFromExample } from "../lib/json-text-repair.js";
import { normalizeNarrativeBody } from '../lib/paid-narrative-candidate.js';
import { salvageTruncatedJsonObject } from '../../lib/llm-text.js';
import { trimPaidReportSections } from "../lib/paid-report-length.js";
import { SYSTEM_INSTRUCTION_TERM_PATTERN } from "../lib/system-instruction-term.js";
import { koreanizeExpertTerms } from "../lib/korean-term-gloss.js";
import { createHash, randomUUID } from "node:crypto";
import { getRoutePath, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { resolveForbiddenPatterns } from "../lib/llm-leak-guard.js";
import { getAccessTokenSecret, getJwtAudience, getJwtIssuer, getOptionalUserFromRequest as webOptionalUser, isAuthDbInfraError, peekAccessTokenUserId } from "../lib/auth.js";
import { nativeTossContext } from "../toss/native-context.js";
const getOptionalUserFromRequest = (request, ...args) => nativeTossContext(request)?.auth || webOptionalUser(request, ...args);
import { signJwt, verifyJwt } from "../lib/jwt.js";
import { connectDb, isTransientMongoError, mongoose, withMongoRetry } from "../lib/db.js";
import { clampSyncLlmTimeoutMs } from "../lib/sync-llm-timeout.js";
import { cmsPromptModelConfig, cmsPromptText } from "../lib/cms-prompts.js";
import { appendExpertPersona } from "../lib/expert-character-personas.js";
import { tokensRequiredForChars } from "../lib/llm-budget.js";
import { MonthlyCreditLedger, Payment, PointHistory, PaidExecutionRecord, User, ZiweiAiConsultation, ZiweiCalculationPreparation } from "../lib/models.js";
import { findMoonstoneSpendEvidence } from "../lib/moonstone-spend-proof.js";
import { decryptPhoneNumber } from "../lib/pii-crypto.js";
import { restoreMonthlyCreditLot } from "../lib/monthly-credit-store.js";
import { autoRefundSinglePaymentDeliveryFailure } from "../lib/payment-refund.js";
import { getBillingFeaturePricing } from "../lib/billing-feature-registry.js";
import { calculateMembershipCreditCost } from "../lib/billing-policy.js";
import { claimRequestBillingEvidence, evidenceClaimErrorBody, releaseRequestBillingEvidence } from "../lib/billing-evidence-claim.js";
import { isAllowedConsultTokenAccessType, normalizeConsultAccessType, resolveCanonicalEntitlement, resolveFeatureAccessPolicy } from "../lib/entitlement-policy.js";
import { consumePassForFeature, passDenialCode, refundPassUseEvidence } from "../lib/pass-consumption.js";
import { lateAccessDenialSettlement, lateUsageSettlementFailure } from "../lib/late-usage-settlement.js";
import { getPortOnePublicConfig } from "../lib/portone.js";
import { verifyPgPayment } from "../payments/pg.js";
import { callGeminiText } from "../lib/gemini.js";
import { isStagingLlmMockEnabled } from "../lib/staging-llm-mock.js";
import { callGeminiJsonWithRetry } from "../lib/structured-consultation.js";
import { hasRenderableLlmText, isCompleteLlmResponse } from "../lib/llm-result-delivery.js";
import { createLlmCacheStore } from "../lib/llm-cache-store.js";
import { calculateZiweiAiChart, formatStarWithBrightness } from "../lib/ziwei-ai-chart.js";
import { selectRemedyFacts, remedyFactsPinned } from "../lib/engine-rollout.js";
import { computeRemedyCases, serializeRemedyForPrompt } from "../../lib/saju/remedy/index.mjs";
import { traitPackLines, traitPackOf } from "../lib/consultation-trait-lines.js";
import { traitAdditions, traitPromptWithinBudget, traitStartMeta, withOpeningTrait } from "../lib/consultation-trait-start.js";
import { ziweiTraitProfileV2 } from "../lib/trait-profile/index.js";
import { ziweiTimeLines } from "../lib/ziwei-time-facts.js";
import { GEMINI_INPUT_TOKEN_HARD_LIMIT } from "../../lib/gemini-input-token-limit.mjs";
import { readZiweiExecutionSnapshot } from "../lib/ziwei-execution-adapter.js";
import { resolveZiweiPreparation, ziweiPreparationExists } from "../lib/ziwei-calculation-preparation.js";
import { ZIWEI_BIRTH_TIME_NOTICE, ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE, ZIWEI_BIRTH_TIME_REQUIRED_REASON, hasZiweiBirthTimeNotice } from "../../lib/ziwei/birth-time-requirement.mjs";
import { ZIWEI_STRENGTH_LEGEND } from "../../lib/ziwei-star-strength.js";
import { basisGroup, basisItem, basisStage, buildAnalysisBasisPayload } from "../lib/analysis-basis-contract.js";
import {
  buildDomainAnalysisRuleLines,
  buildEvidenceRuleLines,
  buildReasoningSectionSchema,
  REASONING_SECTION_SPECS,
} from "../lib/fortune-reasoning-contract.js";
import { applyZiweiHanjaToStructuredText, stripEmptyParens } from "../lib/ziwei-hanja.js";
import { ziweiPropertyLines } from "../lib/ziwei-property-evidence.js";
import { buildZiweiDomainBriefLines, getZiweiPromptTemplate, resolveZiweiDomainFromFocus } from "../lib/ziwei-ai-prompt-templates.mjs";
import { buildZiweiPersonalityContextLines } from "../lib/ziwei-personality-context.js";
import { ZIWEI_CHART_EDITION } from "../lib/chart-edition.js";
import { ziweiBirthPlace } from "../../lib/ziwei-birth-place.js";
import { buildZiweiBusinessBasis, formatZiweiBusinessLines } from "../lib/ziwei-derived-signals.js";

import { countPaidReportBodyChars, hasRepeatedReportPassage } from "../lib/paid-report-quality.js";
import { ZIWEI_AI_GROUP_PLAN_VERSION, ZIWEI_V2_GROUP_SPECS, ZIWEI_V2_NO_QUESTION_LINE, ZIWEI_V2_NO_QUESTION_RULE, ZIWEI_V2_SECTION_RULES, ZIWEI_TRAIT_CARRIER, ZIWEI_TRAIT_CHAPTERS, ZIWEI_TRAIT_FOCUS, ZIWEI_TRAIT_SECTION_RULES, ZIWEI_TRAIT_THEN, ZIWEI_TRAIT_UNKNOWN_TIME, buildZiweiFallbackMeta, detectZiweiSoftIssues, salvageZiweiGroup, scrubZiweiSoftIssues, ziweiAiDeliveryV2Enabled, ziweiSoftIssueHint } from "../lib/ziwei-ai-delivery-v2.js";
import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { isStoredPaidResultRevoked, neverPaidExpiredOrder } from "../lib/paid-result-revocation.js";
import { STUCK_LIVE_LEASE_MS, settleStuckRetryFirst, logStuckSettled, retryableFailureMeta, publicRetryState, reopenRetryableConsultation, markRetryableRefundDue, expireRetryableConsultations } from "../lib/paid-delivery-stuck.js";

const SERVICE_KEY = "ziwei-ai";
const FEATURE_KEY = "ziwei-ai-consultation";
const ACCESS_TOKEN_TYPE = "ziwei-ai-access";
const ACCESS_TOKEN_TTL = "45m";
const ORDER_NAME = "자미두수 전문가 상담";
const COIN_PRICE = 300;
const AMOUNT_KRW = 30000;
// personality_profile 섹션 신설분(+700자)을 essence 그룹 목표에 더하며 하한도 함께 올렸다(2026-08-19).
const MIN_INITIAL_CONSULTATION_BODY_CHARS = 20700;
const MAX_INITIAL_CONSULTATION_BODY_CHARS = 38000;
// 초기 상담 body 합산 20,000~30,000자 JSON 요구(한국어 1자≈1~1.5토큰) — 구 상한 26000은
// 최소 분량도 여유가 없어 상시 잘림→JSON 파싱 실패→degraded 결과를 유발했다.
// 구 45000은 상한 30,000자를 최악 비율로 채우면 정확히 소진돼 완충이 0이었다(JSON 키·제목 몫도 없음).
// tokensRequiredForChars(30000) = 47,250 이상을 확보한다.
// 2026-09-25 그룹 목표를 올리며(CLAUDE.md 코딩 원칙 17) 상한을 38,000자, 총 예산을 72,000토큰(그룹당 12,000)으로
// 넓혔다 — 그룹 하나가 거부 상한(목표 × SECTION_GROUP_MAX_OVER_TARGET)까지 써도 잘리지 않아야 한다.
//
// 🔴 이 예산은 "한 번의 호출"이 아니라 아래 SECTION_GROUP_SPECS 6그룹이 나눠 쓰는 총량이다.
// 예전에는 단일 호출에 48,000토큰을 걸었는데, 동기 라우트라 LLM 대기가 85초(clampSyncLlmTimeoutMs)로
// 잘리는 반면 20,000자를 뽑으려면 그 3~4배의 시간이 필요했다. 시간 예산 < 토큰 예산이라
// 매번 잘리거나 Workers AI 폴백으로 넘어갔고(70B는 목표의 60~77%만 쓰고 멈춘다),
// 최종적으로 degrade 경로가 그 짧은 결과를 ₩30,000 정상 결제로 배달했다.
// 그룹으로 쪼개 병렬로 부르면 각 호출이 시간 예산 안에 완주해 실제 분량이 나온다.
const INITIAL_CONSULTATION_MAX_OUTPUT_TOKENS = 72000;

// ── 초기 상담 섹션 그룹(병렬 생성 단위) ──────────────────────────────
// 그룹 하나가 담당하는 분량은 40초 안에 Gemini 가 완주할 수 있는 크기로 잡았다.
// targetChars 합계는 MIN_INITIAL_CONSULTATION_BODY_CHARS 를 넘도록 배분한다.
const SECTION_GROUP_TARGET_TOKENS = Math.floor(INITIAL_CONSULTATION_MAX_OUTPUT_TOKENS / 6);
// 그룹 본문이 목표의 이 배수를 넘으면 저장 전에 결정적으로 자른다. 목표에 바짝 붙이면 목표대로 쓴 응답도 넘친다고 버려진다.
const SECTION_GROUP_MAX_OVER_TARGET = 1.25;
// 그룹 1회 호출의 LLM 대기 상한. 잘림 재시도(attempts)까지 겹쳐도 아래 총 예산 안에 들도록 짧게 잡는다.
const SECTION_GROUP_TIMEOUT_MS = 40000;
// callGeminiJsonWithRetry 기본값은 attempts=3 이라 한 호출이 최악 timeout×3 을 쓴다.
// 동기 라우트에서 그건 엣지 100초를 그냥 넘긴다 — 그룹 호출은 2회로 묶는다.
const SECTION_GROUP_ATTEMPTS = 2;
// 생성 전체(1차 병렬 + 미달 그룹 재생성)의 벽시계 예산. 엣지 100초 앞에서 스스로 멈춘다.
const INITIAL_CONSULTATION_DEADLINE_MS = 88000;
// 재생성을 걸 가치가 있는 최소 잔여 시간.
const SECTION_GROUP_RETRY_MIN_BUDGET_MS = 18000;
// 그룹이 목표의 이 비율에 못 미치면 다시 부른다. 낮게 잡으면(구 0.6) 목표의 65%짜리 그룹들이
// 그대로 통과해 합계가 MIN_INITIAL_CONSULTATION_BODY_CHARS 아래로 내려앉는다.
const SECTION_GROUP_RETRY_RATIO = 0.8;
// `generating` 문서를 "아직 누가 만들고 있다"고 믿어 줄 창.
// 생성은 요청 안에서 INITIAL_CONSULTATION_DEADLINE_MS(88초) 예산으로 끝나고 엣지는 100초에 요청을 끊으므로,
// 이 창은 그 둘보다 조금만 길면 된다. 예전 값 540초는 "초기 240s + repair 240s" 순차 파이프라인 시절의
// 계산인데 그 파이프라인이 사라진 뒤에도 남아 있었다 — 엣지에 잘린 세션이 9분간 좀비로 남고, 그동안
// /start 는 202만 돌려주고 /result 는 창을 보지도 않아, 아무도 생성하지 않는 채로 클라이언트 폴링이
// 통째로 헛돌았다(최대 65회·약 8분).
const GENERATING_FRESHNESS_MS = 150000;

// targetChars 합계는 MIN_INITIAL_CONSULTATION_BODY_CHARS(20,000)보다 넉넉히 위여야 한다.
// 딱 맞춰 두면 모델이 목표의 90%만 써도 곧바로 미달로 떨어진다. 대신 그룹 하나의 몫은
// 한 호출 대기 상한(45초) 안에 완주할 크기(5,100자 ≈ 6,100 출력 토큰)를 넘기지 않는다.
//
// minChars 는 판정 하한, targetChars 는 프롬프트 목표다. 하한은 목표 × 0.8 이하로 둔다 — 예전 하한(목표 × 0.9)은
// 목표 가까이 쓴 응답도 조금만 모자라면 미달로 떨어졌다(CLAUDE.md 코딩 원칙 17, verify:llm-generation-resilience 7절).
// 2026-09-25 하한은 구 하한(구 목표 × 0.9) 그대로 두고 목표만 올렸다.
const SECTION_GROUP_SPECS = Object.freeze([
  {
    id: "foundation",
    sections: ["reading_guide", "structure_core", "influence_factors"],
    minChars: 3240,
    targetChars: 4100,
    focus: "이 명반을 어떤 순서로 읽어야 하는지와, 이번 흐름을 만드는 핵심 구조·영향 요인",
  },
  {
    id: "essence",
    sections: ["evidence_basis", "personality_profile", "essence"],
    minChars: 4050,
    targetChars: 5100,
    focus: "판단의 근거를 먼저 드러내고, 이 명반 전체를 종합한 핵심 성향으로 이어, 명궁·신궁이 말하는 타고난 본질로 잇는 흐름",
  },
  {
    id: "flow",
    sections: ["flow", "triad_axis", "twelve_palaces"],
    minChars: 3960,
    targetChars: 5000,
    focus: "사화의 흐름, 삼방사정이 여는 축, 12궁이 서로 주고받는 연결 구조",
  },
  {
    id: "achievement",
    sections: ["career", "wealth", "domain_matrix"],
    minChars: 3960,
    targetChars: 5000,
    focus: "사회적 성취와 금전 — 관록궁·재백궁을 중심으로 한 현실 영역",
  },
  {
    id: "relation",
    sections: ["relationship", "dayun_now", "timing_strategy"],
    minChars: 3780,
    targetChars: 4800,
    focus: "인연과 환경 — 부부궁·천이궁을 중심으로 한 관계, 그리고 현재 대운과 세운의 시기 전략",
  },
  {
    id: "closing",
    sections: ["caution", "core_answer", "action_plan", "prescription"],
    minChars: 3600,
    targetChars: 4500,
    focus: "반복되는 함정과 전환점, 질문에 대한 핵심 답, 지금 실행할 처방",
  },
]);

const SECTION_TITLES = Object.freeze({
  reading_guide: "이 명반을 읽는 순서",
  personality_profile: "이 사람의 핵심 성향",
  essence: "명궁이 말하는 본질",
  flow: "사화와 흐름의 물결",
  triad_axis: "삼방사정이 여는 축",
  twelve_palaces: "12궁의 연결 지도",
  career: "일과 사업의 지도",
  wealth: "재물이 머무는 방식",
  relationship: "관계와 인연의 결",
  dayun_now: "지금의 대운",
  timing_strategy: "대한과 세운의 선택 전략",
  caution: "반복되는 함정과 전환점",
  core_answer: "지금 질문에 대한 별궁의 답",
  prescription: "지금의 처방",
});

// 섹션별 작성 규칙. 그룹 프롬프트는 자기가 맡은 섹션의 규칙만 싣는다.
const SECTION_RULES = Object.freeze({
  reading_guide: "reading_guide는 3~4문장입니다. 첫 문장은 사용자의 질문에 대한 답을 결론부터 한 문장으로 말하고, 이어서 이 명반을 어떤 순서로 읽으면 좋은지 안내하세요. '한 폭의 그림처럼'류의 상투적·일반론적 도입 대신, 실제 명궁 주성·신궁 위치·현재 대운궁을 직접 짚어 '먼저 명궁의 OO별로 타고난 성향을, 신궁으로 후천의 힘을 보고, 질문과 가까운 OO궁과 삼방사정으로 이어 읽으세요'처럼 이 사람의 명반에 맞춘 구체적 길잡이로 쓰세요. 이 문단만은 3단 구조를 적용하지 않습니다.",
  personality_profile: "personality_profile은 [핵심 성향 Context]에 따라 이 명반 전체를 종합해 '이 사람은 기본적으로 어떤 사람인가'를 서술하는 자리입니다. 명궁 주성·강약을 출발점으로 신궁·명궁 삼방사정·사화에서 같은 방향으로 반복되는 신호와 서로 다른 욕구를 우선하여, 핵심 성격 → 겉과 속의 차이 → 장점이 그림자로 뒤집히는 조건 → 인간관계를 맺는 방식과 화났을 때·상처받았을 때의 반응 → 사고방식과 결정 속도 → 에너지를 회복하는 방식 순으로 자연스럽게 엮으세요. 실제 생활에서 확인할 수 있는 서로 다른 장면을 최소 2개 넣고 마지막에는 계산 근거를 압축한 한 문장 요약과 스스로 대조할 질문을 붙이세요. 이후 essence 이하 섹션들이 참조할 전제이므로, 개별 별의 사전적 정의 나열이나 다른 명반에도 붙는 일반론으로 마무리하지 마세요.",
  essence: "essence는 personality_profile에서 정리한 핵심 성향을 전제로, 명궁 주성과 강약을 첫 흐름에 자연스럽게 밝히고 신궁·보성·살성의 영향까지 통합하세요.",
  flow: "flow는 화록·화권·화과·화기 네 별을 모두 별 이름으로 직접 언급하고, 계산 확정값의 궁 위치 그대로 각 사화가 놓인 궁의 욕망, 힘, 인정, 막힘을 현실적인 언어로 풀어주세요.",
  triad_axis: "triad_axis는 질문과 가장 가까운 궁의 삼방사정, 대궁, 협조궁을 함께 읽어 에너지가 들어오고 새는 길을 밝히세요. [계산 확정값]의 '삼방사정 회조' 줄에 적힌 궁과 별을 이름으로 인용하고, 회조하는 별의 강약 표기(별 이름 뒤 괄호의 묘·왕·득·리·평·불·함)를 근거로 그 축이 실제로 힘을 들여보내는지 새게 하는지 판정하세요.",
  twelve_palaces: "twelve_palaces는 12궁 전체를 단순 나열하지 말고 명궁·재백궁·관록궁·부부궁·복덕궁·질액궁의 상호작용을 중심으로 연결해 주세요. 각 궁의 강약 표기를 근거로 삼고, [계산 확정값]에 '자화' 줄이 있으면 그 궁은 힘이 밖으로 비입하지 않고 제자리에서 흩어진다는 뜻으로 구분해 읽으세요.",
  career: "career는 관록궁의 주성 강약과 삼방사정, 대운·세운 흐름을 질문 주제와 연결해 일의 성질과 지속 가능성을 밝히세요.",
  wealth: "wealth는 재백궁을 복덕궁·전택궁과 함께 읽어 버는 힘과 새는 통로를 나누어 말하세요.",
  relationship: "relationship은 부부궁과 그 삼방사정(관록·천이·복덕)을 함께 읽고, 노복궁의 관계망까지 이어 인연의 결을 밝히세요.",
  dayun_now: "dayun_now는 현재 대운궁의 주성과 사화를 근거로 지금 구간의 성격을 규정하세요.",
  timing_strategy: "timing_strategy는 현재 대한, 올해 세운, 가까운 4주와 6개월의 선택 리듬을 분리해 말하세요.",
  caution: "caution은 반복되는 패턴 1~2개와 전환 방법을 흐름 있게 말하되, 겁을 주는 예언형 문장은 피하세요. 화기가 앉은 궁이 있으면 그 주의점이 직관적으로 드러나게 짚되, 반드시 대처법을 함께 제시하세요.",
  core_answer: "core_answer는 사용자의 질문에 대해 자미두수 전문가가 마지막으로 짚어 줄 핵심 답을 명확하게 전하세요.",
  prescription: "prescription은 지금 집중할 방향을 3가지 이내의 자연스러운 문단으로 마무리하세요.",
  domain_matrix: "domain_matrix에서 건강을 다룰 때는 질병을 단정하지 말고 질액궁의 긴장, 회복 습관, 생활 리듬의 취약 경향으로 조심스럽게 말하세요.",
});
const GEMINI_ENV_KEYS = [
  "GEMINIF_API_KEY",
  "GEMINI_API_KEY",
  "GOOGLE_GEMINI_API_KEY",
];

const MESSAGES = Object.freeze({
  login: "상담을 시작하려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.",
  paymentRequired: "이용권 또는 결제가 필요한 상담입니다. 결제 정보를 확인해 주세요.",
  paymentVerifyFailed: "결제 확인이 완료되지 않았습니다. 결제가 완료되었다면 잠시 후 다시 시도해 주세요.",
  invalidInput: "자미두수 상담에 필요한 정보가 부족해요. 생년월일, 성별, 출생시간 정보를 다시 확인해 주세요.",
  birthTimeMissing: "자미두수는 출생시간이 중요해요. 출생시간을 입력하거나 ‘출생시간 모름’을 선택해 주세요.",
  customQuestionRequired: "별궁에 묻고 싶은 질문을 조금 더 구체적으로 적어 주세요.",
  calculationFailed: "자미두수 명반 계산 중 문제가 발생했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.",
  serverFailed: "자미두수 상담을 준비하는 중 문제가 발생했어요. 결제나 이용권은 차감되지 않았습니다.",
  llmFailed: "전문가 상담문을 생성하는 중 문제가 발생했어요. 차감된 내역이 있다면 자동으로 복구됩니다.",
  // 2026-11-20 R10: 웹 결제 건 생성 실패를 무료 다시 시도로 보류했을 때의 안내(환불은 고객 요청 또는 생성 + 7일).
  llmRetry: "전문가 상담문을 생성하는 중 문제가 발생했어요. 추가 결제나 차감 없이 다시 시도할 수 있어요.",
});

const TOPICS = new Set([
  "전체 명반 해석",
  "타고난 성향",
  "인생의 큰 흐름",
  "인생 방향",
  "직업/사업운",
  "학업/시험운",
  "재물운",
  "부동산/전택운",
  "연애/결혼운",
  "인간관계",
  "가족/부모운",
  "부모/가족운",
  "자녀/출산운",
  "건강/멘탈",
  "이동/이주운",
  "송사/분쟁",
  "이직/창업",
  "올해 운세",
  "대운 흐름",
  "현재 고민 상담",
]);
// 🔴 아래 표는 ziwei-ai-prompt-templates.mjs 의 FOCUS_AREA_TO_DOMAIN, 위 TOPICS,
// app/ziwei-ai/ZiweiAiClient.tsx 의 FOCUS_OPTIONS 와 **네 벌로 손을 맞춘 목록**이다.
// 한 곳만 늘리면 조용히 어긋난다 — lawsuit·life_direction 이 템플릿은 다 쓰여 있는데도
// 선택지에 없어 도달 불가였던 게 정확히 그 사고다. verify:ziwei-consult-categories 가 막는다.
const FOCUS_AREA_LABELS = Object.freeze({
  overall: "전체 명반 해석",
  personality: "타고난 성향",
  life_direction: "인생 방향",
  career: "직업/사업운",
  study: "학업/시험운",
  money: "재물운",
  property: "부동산/전택운",
  love: "연애/결혼운",
  relationship: "인간관계",
  family: "부모/가족운",
  children: "자녀/출산운",
  health: "건강/멘탈",
  move: "이동/이주운",
  lawsuit: "송사/분쟁",
  custom: "현재 고민 상담",
});
const FOCUS_AREAS = new Set(Object.keys(FOCUS_AREA_LABELS));

const FORBIDDEN_RESULT_PATTERN = /\bAI\b|PDF|챕터|chapter|\bjob\b|\bprogress\b|프롬프트|시스템/i;

// 🔴 위 패턴은 **ko 전용**이다. `\bjob\b`·`\bprogress\b`·`\bAI\b`·`chapter` 는 영어·독일어
//    상담문에서 자연스러운 단어라, 비-ko 응답에 그대로 돌리면 모델이 정상적으로 답해도 반려된다
//    (실측 2026-08-20: "Your job situation improves and progress comes steadily" → 반려).
//    llm-leak-guard 가 정확히 이 상황을 위해 있다 — ko 면 넘긴 패턴을 그대로 돌려주므로
//    **한국어 판정은 한 글자도 바뀌지 않고**, 비-ko 면 보편 패턴 + 로케일 패턴으로 갈아탄다.
function hasForbiddenResult(value) {
  const body = String(value ?? "");
  return resolveForbiddenPatterns(FORBIDDEN_RESULT_PATTERN).some((pattern) => pattern.test(body));
}

function clean(value, maxLength = 0) {
  const text = String(value ?? "").trim();
  return maxLength > 0 ? text.slice(0, maxLength) : text;
}

function extractJsonObjectText(text) {
  const normalized = clean(text).replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
  const start = normalized.indexOf("{");
  const end = normalized.lastIndexOf("}");
  if (start < 0 || end <= start) return "";
  return normalized.slice(start, end + 1);
}

/**
 * JSON 문자열 리터럴 안에 들어온 raw 제어문자를 이스케이프해 되살린다.
 *
 * 🔴 실측(2026-08-01, 6그룹 병렬 라이브 호출): `responseMimeType: "application/json"` 을 줘도
 * gemini-2.5-flash 는 긴 한국어 상담문에서 문단을 나누며 **문자열 안에 raw 개행을 그대로** 넣는다.
 * 그러면 JSON.parse 가 `Bad control character in string literal` 로 죽고, 토큰은 정상 생성됐는데도
 * (2,000토큰 안팎) 그 그룹이 통째로 0자로 집계된다. 6그룹 중 2그룹이 이렇게 날아가
 * 합계가 목표의 66%에 머물렀다 — 분량 미달의 가장 큰 원인이었다.
 * 파싱은 값을 버리는 자리라, 되살릴 수 있으면 되살리는 편이 항상 낫다.
 */
function escapeRawControlCharsInJsonStrings(jsonText) {
  let out = "";
  let inString = false;
  let escaped = false;
  for (const ch of jsonText) {
    if (escaped) { out += ch; escaped = false; continue; }
    if (ch === "\\") { out += ch; escaped = true; continue; }
    if (ch === '"') { inString = !inString; out += ch; continue; }
    if (inString && ch.charCodeAt(0) < 0x20) {
      // 개행·탭은 의미가 있으니 이스케이프해 살리고, 나머지 제어문자는 버린다.
      if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      continue;
    }
    out += ch;
  }
  return out;
}

function parseStructuredConsultationResult(text) {
  const jsonText = extractJsonObjectText(text);
  if (!jsonText) return null;
  const isUsable = (value) => (
    value && typeof value === "object" && value.sections && typeof value.sections === "object" ? value : null
  );
  try {
    return isUsable(JSON.parse(jsonText));
  } catch {
    // 1차 실패는 대개 문자열 안 raw 개행이다. 이스케이프해서 한 번 더 시도한다.
    try {
      return isUsable(JSON.parse(escapeRawControlCharsInJsonStrings(jsonText)));
    } catch {
      return null;
    }
  }
}

function countStructuredConsultationBodyChars(text) {
  const parsed = parseStructuredConsultationResult(text);
  if (!parsed) return 0;
  return Object.values(parsed.sections || {}).reduce((sum, section) => {
    if (!section || typeof section !== "object") return sum;
    return sum + clean(section.body).length;
  }, 0);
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
  const mode = clean(env?.NODE_ENV || env?.ENVIRONMENT || env?.APP_ENV || readProcessEnv("NODE_ENV"), 40).toLowerCase();
  return mode && mode !== "production";
}

function maskBirthDate(value) {
  const text = clean(value, 10);
  const match = text.match(/^(\d{4})-/);
  return match ? `${match[1]}-**-**` : "";
}

function maskName(value) {
  const text = clean(value, 80);
  if (!text) return "";
  if (text.length <= 1) return "*";
  return `${text.slice(0, 1)}${"*".repeat(Math.min(3, text.length - 1))}`;
}

function safeLogPayload({ route = "", requestId = "", body = {}, normalized = null, validation = "", access = "", env = {}, error = null, providerReason = "" } = {}) {
  const input = normalized?.input || {};
  const birthInfo = input.birthInfo || body.birthInfo || {};
  const question = clean(input.userQuestion ?? input.question ?? body.userQuestion ?? body.question ?? body.message, 1200);
  return {
    route: clean(route || "/api/ziwei-ai", 120),
    requestId: clean(requestId || body.requestId || body.idempotencyKey, 180),
    serviceType: clean(input.serviceType || body.serviceType || body.featureKey || FEATURE_KEY, 80),
    consultationType: clean(input.consultationType || body.consultationType || "ziwei", 40),
    focusArea: clean(input.focusArea || body.focusArea || "overall", 40),
    validation,
    access,
    name: maskName(input.birthInfo?.name || birthInfo.name || body.userName || body.name),
    gender: clean(input.birthInfo?.gender || birthInfo.gender || body.gender, 20),
    birthDate: maskBirthDate(input.birthInfo?.birthDate || birthInfo.birthDate || body.birthDate),
    calendarType: clean(input.birthInfo?.calendarType || birthInfo.calendarType || body.calendarType, 20),
    questionLength: question.length,
    ...getProviderDiagnostics(env),
    providerReason: providerReason || getProviderDiagnostics(env).providerReason,
    ...(error ? {
      errorMessage: clean(error?.message || error, 500),
      ...(isDevelopmentEnv(env) ? { stack: clean(error?.stack, 2000) } : {}),
    } : {}),
  };
}

function logZiweiAi(marker, details = {}, level = "info") {
  const method = level === "error" ? "error" : level === "warn" ? "warn" : "info";
  console[method](`[Ziwei AI LLM ${marker}]`, details);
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
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes).map((byte) => byte.toString(36).padStart(2, "0")).join("").slice(0, length);
}

function buildPaymentId(userId) {
  const suffix = clean(userId, 40).replace(/[^a-zA-Z0-9_-]/g, "").slice(-10) || "guest";
  return `cd-zwai-${suffix}-${Date.now()}-${randomToken(8)}`;
}

function normalizeGender(value) {
  const text = clean(value, 20).toLowerCase();
  if (["m", "male", "man", "남", "남성", "남자"].includes(text)) return "male";
  if (["f", "female", "woman", "여", "여성", "여자"].includes(text)) return "female";
  if (["unknown", "other", "기타", "비공개"].includes(text)) return "unknown";
  return text || "";
}

function normalizeCalendarType(value) {
  const text = clean(value, 20).toLowerCase();
  if (text === "lunar" || text === "음력") return "lunar";
  return "solar";
}

function isValidDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function normalizeFocusArea(value, fallbackTopic = "") {
  const token = clean(value, 40).toLowerCase();
  if (FOCUS_AREAS.has(token)) return token;
  const topic = clean(fallbackTopic, 80);
  const matched = Object.entries(FOCUS_AREA_LABELS).find(([, label]) => label === topic);
  return matched?.[0] || "overall";
}

function normalizeConsultationInput(body = {}) {
  const birthSource = body.birthInfo && typeof body.birthInfo === "object" ? body.birthInfo : body;
  const name = clean(body.userName ?? body.name ?? body.nickname ?? birthSource.name ?? birthSource.nickname, 80);
  const gender = normalizeGender(body.gender ?? birthSource.gender);
  const birthDate = clean(body.birthDate ?? birthSource.birthDate, 10);
  const birthTimeUnknown = body.birthTimeUnknown === true || birthSource.birthTimeUnknown === true;
  const birthTime = birthTimeUnknown ? "" : clean(body.birthTime ?? birthSource.birthTime, 5);
  const calendarType = normalizeCalendarType(body.calendarType ?? birthSource.calendarType);
  const isLeapMonth = body.isLeapMonth === true || birthSource.isLeapMonth === true;
  // 명반 시각은 출생지로 보정한다. 🔴 출생지가 있을 때만 싣는다 — 늘 실으면 해시가 바뀌어 지난 결제와 진행 중인 상담을 못 찾는다.
  const birthPlace = birthTimeUnknown ? null : ziweiBirthPlace(birthSource.birthPlace);
  const focusArea = normalizeFocusArea(body.focusArea, body.topic ?? body.consultationTopic);
  const topic = clean(body.topic ?? body.consultationTopic ?? FOCUS_AREA_LABELS[focusArea], 80);
  const userQuestion = clean(body.userQuestion ?? body.question ?? body.message, 1200);
  const serviceType = clean(body.serviceType || FEATURE_KEY, 80);
  const consultationType = clean(body.consultationType || "ziwei", 40);
  const locale = clean(body.locale || "ko", 12);

  if (!gender) return { ok: false, message: MESSAGES.invalidInput };
  if (!isValidDateKey(birthDate)) return { ok: false, message: MESSAGES.invalidInput };
  if (!birthTimeUnknown && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(birthTime)) return { ok: false, message: MESSAGES.birthTimeMissing };
  if (!TOPICS.has(topic)) return { ok: false, message: "상담 주제를 다시 선택해 주세요." };
  if (!FOCUS_AREAS.has(focusArea)) return { ok: false, message: "상담 주제를 다시 선택해 주세요." };
  if (focusArea === "custom" && userQuestion.length < 2) return { ok: false, message: MESSAGES.customQuestionRequired };
  if (userQuestion && userQuestion.length < 2) return { ok: false, message: "현재 가장 궁금한 질문을 조금 더 구체적으로 적어 주세요." };

  const normalized = {
    serviceType,
    consultationType,
    focusArea,
    locale,
    birthInfo: {
      name,
      gender,
      birthDate,
      birthTime,
      birthTimeUnknown,
      calendarType,
      isLeapMonth,
      ...(birthPlace ? { birthPlace } : {}),
    },
    topic,
    userQuestion,
  };

  return {
    ok: true,
    input: normalized,
    inputHash: sha256(stableJson(normalized)),
  };
}

// 2026-12-17 자미 단독 상품은 생시 필수. 같은 키로 시작한 상담이나 계산 준비가 없는 새 요청만
// 결제 전에 돌려보낸다. 결제 뒤 생성(/start·/generate)과 이어받기는 이 검사를 타지 않는다.
async function unknownBirthTimeBlocked(env, userId, normalized, requestId) {
  if (normalized?.input?.birthInfo?.birthTimeUnknown !== true || clean(requestId, 180).length < 12) return false;
  await connectDb(env);
  const owner = clean(userId), key = clean(requestId, 180);
  const [doc, prepared] = await Promise.all([
    withMongoRetry(env, () => ZiweiAiConsultation.findOne({ userId: owner, idempotencyKey: key }).lean()),
    withMongoRetry(env, () => ziweiPreparationExists(ZiweiCalculationPreparation, owner, key)),
  ]);
  return !doc && !prepared;
}

function birthTimeRequired() {
  return json({ ok: false, reason: ZIWEI_BIRTH_TIME_REQUIRED_REASON, message: ZIWEI_BIRTH_TIME_REQUIRED_MESSAGE }, { status: 422 });
}

function invalidInput(message = MESSAGES.invalidInput, status = 422) {
  return json({ ok: false, reason: "INVALID_INPUT", message: clean(message) || MESSAGES.invalidInput }, { status });
}

function loginRequired() {
  return json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.login }, { status: 401 });
}

function serverError(message = MESSAGES.serverFailed, status = 500) {
  return json({ ok: false, reason: "SERVER_ERROR", message }, { status });
}

function paymentVerifyFailed() {
  return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED", message: MESSAGES.paymentVerifyFailed }, { status: 402 });
}

function calculationFailed() {
  return json({ ok: false, reason: "CALCULATION_FAILED", message: MESSAGES.calculationFailed }, { status: 422 });
}

function getPricing() {
  const resolved = getBillingFeaturePricing({ featureKey: FEATURE_KEY });
  const pricing = resolved?.pricing || {};
  const coinPrice = Number(pricing.coinPrice || pricing.cost || COIN_PRICE);
  const amountKRW = Number(pricing.amountKRW || pricing.paymentAmount || AMOUNT_KRW);
  return {
    pricing: {
      ...pricing,
      featureKey: FEATURE_KEY,
      cost: coinPrice,
      coinPrice,
      amountKRW,
      paymentAmount: amountKRW,
      reason: pricing.reason || ORDER_NAME,
    },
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

async function loadBillingUser(userId, env) {
  if (!mongoose.Types.ObjectId.isValid(String(userId || ""))) return null;
  const user = await User.findById(userId)
    .select("email name phoneNumber points role profileSubscription subscription membership pass entitlement paidFeatures unlockedFeatures recentConsumeRequestIds")
    .lean();
  // 저장값이 암호화 봉투일 수 있으므로 여기서 평문으로 되돌린다(worker/lib/pii-crypto.js).
  // 아래 customerFromUser 는 동기 함수라 그대로 두고, 로드 지점 한 곳에서만 푼다.
  if (user) user.phoneNumber = await decryptPhoneNumber(user.phoneNumber, env);
  return user;
}

function hasMonthlyCredit(user = {}, membershipCreditCost = 0) {
  const balance = Math.max(0, Math.floor(Number(user?.profileSubscription?.membershipCreditBalance || user?.profileSubscription?.monthlyStoneBalance || 0)));
  return membershipCreditCost > 0 && balance >= membershipCreditCost;
}

async function findPaidPayment({ userId, idempotencyKey = "", paymentId = "" }) {
  const clauses = [];
  if (idempotencyKey) clauses.push({ idempotencyKey });
  if (paymentId) clauses.push({ merchantUid: paymentId }, { impUid: paymentId });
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

function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function uniq(values = []) {
  return [...new Set(values.map((value) => clean(value, 180)).filter(Boolean))];
}

function readBillingContext(body = {}) {
  const billing = asObject(body.billingEvidence || body.billing || body.paymentEvidence);
  const consume = asObject(body.consume || billing.consume);
  const accessGrant = asObject(body.accessGrant || billing.accessGrant);
  const payment = asObject(body.payment || billing.payment);
  return { billing, consume, accessGrant, payment };
}

function collectBillingTokens(body = {}, idempotencyKey = "") {
  const ctx = readBillingContext(body);
  return uniq([
    idempotencyKey,
    body.paymentId,
    body.merchantUid,
    body.merchant_uid,
    body.impUid,
    body.imp_uid,
    body.transactionId,
    body.purchaseId,
    ctx.billing.transactionId,
    ctx.billing.purchaseId,
    ctx.billing.paymentId,
    ctx.billing.requestId,
    ctx.consume.transactionId,
    ctx.consume.purchaseId,
    ctx.consume.requestId,
    ctx.consume.receiptId,
    ctx.consume.pointHistoryId,
    ctx.consume.ledgerId,
    ctx.consume.monthlyCreditLedgerId,
    ctx.accessGrant.evidenceId,
    ctx.accessGrant.purchaseId,
    ctx.accessGrant.paymentId,
    ctx.accessGrant.merchantUid,
    ctx.accessGrant.impUid,
    ctx.accessGrant.requestId,
    ctx.payment.paymentId,
    ctx.payment.merchantUid,
    ctx.payment.impUid,
    ctx.payment.id,
    ctx.payment._id,
  ]);
}

function readBillingAccessSignal(body = {}) {
  const ctx = readBillingContext(body);
  return [
    body.accessType,
    body.accessMethod,
    body.paymentMode,
    ctx.billing.accessType,
    ctx.billing.accessMethod,
    ctx.billing.paymentMode,
    ctx.consume.accessType,
    ctx.consume.accessMethod,
    ctx.consume.paymentMethod,
    ctx.consume.paymentMode,
    ctx.consume.transactionType,
    ctx.accessGrant.accessType,
    ctx.accessGrant.accessMethod,
    ctx.accessGrant.paymentMethod,
  ].map((value) => clean(value).toLowerCase()).filter(Boolean).join("|");
}

function billingTokenClauses(tokens = []) {
  const clauses = [];
  tokens.forEach((token) => {
    clauses.push({ requestId: token });
    clauses.push({ idempotencyKey: token });
    clauses.push({ merchantUid: token });
    clauses.push({ impUid: token });
    if (mongoose.Types.ObjectId.isValid(token)) clauses.push({ _id: token });
  });
  return clauses;
}

function pointHistoryTokenClauses(tokens = []) {
  const clauses = [];
  tokens.forEach((token) => {
    clauses.push({ "metadata.requestId": token });
    clauses.push({ "metadata.purchaseId": token });
    clauses.push({ "metadata.idempotencyKey": token });
    clauses.push({ "metadata.orderId": token });
    clauses.push({ "metadata.transactionId": token });
    clauses.push({ "metadata.pointHistoryId": token });
    if (mongoose.Types.ObjectId.isValid(token)) clauses.push({ _id: token });
  });
  return clauses;
}

async function resolveBillingGateAccess({ env, auth, user, body, pricing, idempotencyKey }) {
  const signal = readBillingAccessSignal(body);
  const tokens = collectBillingTokens(body, idempotencyKey);
  const featureKeys = [FEATURE_KEY];
  const hasEvidencePayload = tokens.length > 0 || signal.includes("pass") || signal.includes("monthly") || signal.includes("credit") || signal.includes("coin");
  if (!hasEvidencePayload) return null;

  if (/usage[-_]pass/.test(signal)) return null;

  if (!auth.requireExisting && (signal.includes("pass") || signal.includes("membership_pass"))) {
    const featureAccess = resolveFeatureAccessPolicy({ user: user || {}, pricing, coinCost: pricing.coinPrice });
    if (featureAccess.allowed) {
      return {
        ok: true,
        accessType: normalizeConsultAccessType(featureAccess.accessType) || "pass",
        paymentId: tokens[0] || "",
        prepaid: true,
        evidenceType: "pass",
      };
    }
  }

  const paymentClauses = billingTokenClauses(tokens);
  if (paymentClauses.length) {
    const payment = await Payment.findOne({
      userId: auth.userId,
      paymentType: "digital_content",
      featureKey: { $in: featureKeys },
      status: { $in: ["paid", "success", "fulfilled"] },
      $or: paymentClauses,
    }).sort({ updatedAt: -1, paidAt: -1, createdAt: -1 }).lean();
    if (payment) {
      return {
        ok: true,
        accessType: "paid",
        paymentId: clean(payment.merchantUid || payment.impUid || payment._id, 160),
        prepaid: true,
        evidenceType: "direct_payment",
        evidenceId: clean(payment._id, 160),
        claimEvidenceIds: [clean(payment._id, 160), clean(payment.requestId || payment.idempotencyKey, 180)],
      };
    }
  }

  const pointClauses = pointHistoryTokenClauses(tokens);
  if (pointClauses.length) {
    const pointHistory = await PointHistory.findOne({
      userId: auth.userId,
      kind: "deduct",
      featureKey: { $in: featureKeys },
      "metadata.coinRefundedForUnlockFailure": { $ne: true },
      "metadata.refundedForServiceExecution": { $ne: true },
      $or: pointClauses,
    }).sort({ createdAt: -1 }).lean();
    if (pointHistory) {
      return {
        ok: true,
        accessType: "paid",
        paymentId: clean(pointHistory._id, 160),
        prepaid: true,
        evidenceType: "coin",
        evidenceId: clean(pointHistory._id, 160),
        amount: Math.max(0, Math.floor(Math.abs(Number(pointHistory.delta || pointHistory?.metadata?.chargedCoins || pricing.coinPrice || 0)))),
        purchaseId: clean(pointHistory?.metadata?.purchaseId || pointHistory?.metadata?.idempotencyKey || pointHistory?.metadata?.orderId || "", 180),
        claimEvidenceIds: [clean(pointHistory._id, 160), clean(pointHistory?.metadata?.requestId, 180)],
      };
    }
  }

  // 월정석 증빙은 정본 하나로 판정한다(worker/lib/moonstone-spend-proof.js) — 미정산 예약행 배제와
  // 구 원장 호환이 거기 모여 있다. 라우트마다 쿼리를 따로 두면 writer 가 바뀔 때 조용히 죽는다.
  const monthlyEvidence = await findMoonstoneSpendEvidence(env, {
    userId: auth.userId,
    featureKeys: [FEATURE_KEY, SERVICE_KEY],
    tokens,
  });
  if (monthlyEvidence) {
    return {
      ok: true,
      accessType: "subscription",
      paymentId: clean(monthlyEvidence.ledgerId, 160),
      prepaid: true,
      evidenceType: "monthly_credit",
      evidenceId: clean(monthlyEvidence.ledgerId, 160),
      amount: Math.max(0, Math.floor(Number(monthlyEvidence.amount || pricing.membershipCreditCost || 0))),
      purchaseId: clean(monthlyEvidence.sourceId, 180),
      claimEvidenceIds: [clean(monthlyEvidence.ledgerId, 160), clean(monthlyEvidence.sourceId, 180)],
    };
  }

  if (auth.requireExisting) return existingGgulPassAccess({ userId: auth.userId, user, featureKey: FEATURE_KEY, requestId: idempotencyKey });
  return null;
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
    return { ok: true, accessType: "paid", paymentId: clean(paidPayment.merchantUid || paidPayment.impUid || paymentId, 160) };
  }

  const featureAccess = resolveFeatureAccessPolicy({ user: user || {}, pricing, coinCost: pricing.coinPrice });
  if (featureAccess.allowed) {
    return { ok: true, accessType: normalizeConsultAccessType(featureAccess.accessType) || "pass", paymentId: "" };
  }

  if (hasMonthlyCredit(user, pricing.membershipCreditCost)) {
    return { ok: true, accessType: "subscription", paymentId: "" };
  }

  return { ok: false, reason: "PAYMENT_REQUIRED" };
}

function customerFromUser(user, userId) {
  const email = clean(user?.email).toLowerCase();
  const safeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ? email
    : `buyer-${clean(userId).slice(-10) || "guest"}@code-destiny.com`;
  return {
    fullName: clean(user?.name, 40) || "Code Destiny",
    email: safeEmail,
    phoneNumber: clean(user?.phoneNumber).replace(/\D/g, "").slice(0, 11),
  };
}

function buildPaymentPayload({ config, paymentId, pricing, user, userId, idempotencyKey }) {
  return {
    storeId: config.storeId || "",
    channelKey: config.channelKey || "",
    kakaopayChannelKey: config.kakaopayChannelKey || "",
    paymentId,
    merchantUid: paymentId,
    orderName: ORDER_NAME,
    totalAmount: pricing.amountKRW,
    paymentAmount: pricing.amountKRW,
    amountKRW: pricing.amountKRW,
    currency: config.currency || "CURRENCY_KRW",
    payMethod: config.payMethod || "CARD",
    customer: customerFromUser(user, userId),
    featureKey: FEATURE_KEY,
    serviceId: SERVICE_KEY,
    serviceKey: SERVICE_KEY,
    contentId: FEATURE_KEY,
    contentType: SERVICE_KEY,
    idempotencyKey,
    noticeUrl: config.noticeUrl || "",
    customData: {
      serviceKey: SERVICE_KEY,
      featureKey: FEATURE_KEY,
      idempotencyKey,
    },
    runtimeGate: {
      title: ORDER_NAME,
      reason: ORDER_NAME,
      featureKey: FEATURE_KEY,
      categoryKey: "premium-consultation",
      subFeatureKey: FEATURE_KEY,
      serviceKey: SERVICE_KEY,
      cost: pricing.coinPrice,
      coinPrice: pricing.coinPrice,
      amountKRW: pricing.amountKRW,
      amountKrw: pricing.amountKRW,
      membershipCreditCost: pricing.membershipCreditCost,
      requestId: idempotencyKey,
      idempotencyKey,
    },
  };
}

async function createOrReusePaymentPayload({ env, auth, user, pricing, idempotencyKey, inputHash }) {
  const config = getPortOnePublicConfig(env || {});

  // 결제 read만 재시도 — Payment.create(쓰기)는 이중결제 위험으로 래핑하지 않는다.
  const existing = await withMongoRetry(env, () => Payment.findOne({
    userId: auth.userId,
    idempotencyKey,
    paymentType: "digital_content",
  }).sort({ createdAt: -1 }).lean());

  if (existing) {
    if (clean(existing.featureKey) !== FEATURE_KEY || clean(existing?.pricingSnapshot?.inputHash) !== inputHash) {
      return { ok: false, message: "같은 요청 키로 다른 결제 요청을 만들 수 없습니다." };
    }
    const paymentId = clean(existing.merchantUid || existing.impUid, 160);
    return {
      ok: true,
      paymentPayload: buildPaymentPayload({ config, paymentId, pricing, user, userId: auth.userId, idempotencyKey }),
    };
  }

  if (!config.configured) {
    return {
      ok: true,
      paymentPayload: buildPaymentPayload({ config, paymentId: idempotencyKey, pricing, user, userId: auth.userId, idempotencyKey }),
    };
  }

  const paymentId = buildPaymentId(auth.userId);
  await Payment.create({
    userId: auth.userId,
    merchantUid: paymentId,
    idempotencyKey,
    paymentAmount: pricing.amountKRW,
    expectedChargedPoints: pricing.coinPrice,
    chargedPoints: 0,
    featureKey: FEATURE_KEY,
    productId: SERVICE_KEY,
    coinPrice: pricing.coinPrice,
    membershipCreditCost: pricing.membershipCreditCost,
    accessType: "single_purchase",
    requestId: idempotencyKey,
    pricingSnapshot: {
      ...pricing.pricing,
      serviceKey: SERVICE_KEY,
      serviceId: SERVICE_KEY,
      featureKey: FEATURE_KEY,
      contentId: FEATURE_KEY,
      contentType: SERVICE_KEY,
      inputHash,
      idempotencyKey,
      paymentId,
      orderName: ORDER_NAME,
      amountKRW: pricing.amountKRW,
      coinPrice: pricing.coinPrice,
      createdAt: new Date().toISOString(),
      returnPath: "/ziwei-ai",
    },
    paymentMethod: "CARD",
    status: "pending",
    orderState: "PENDING",
    source: "prepare",
    paymentType: "digital_content",
  });

  return {
    ok: true,
    paymentPayload: buildPaymentPayload({ config, paymentId, pricing, user, userId: auth.userId, idempotencyKey }),
  };
}

async function verifyPaymentForStart({ env, auth, paymentId, idempotencyKey, inputHash, pricing }) {
  const normalizedPaymentId = clean(paymentId, 160);
  if (!normalizedPaymentId) return { ok: false };

  const order = await withMongoRetry(env, () => Payment.findOne({
    userId: auth.userId,
    merchantUid: normalizedPaymentId,
    featureKey: FEATURE_KEY,
    paymentType: "digital_content",
    accessType: "single_purchase",
  }).lean());
  if (!order) return { ok: false };
  if (clean(order?.pricingSnapshot?.inputHash) !== inputHash || clean(order.idempotencyKey) !== idempotencyKey) return { ok: false };

  // 🔴 확정된 주문도 verifyPgPayment 를 통과한 흔적(rawPortOne.channelCheck — 이 검증기와 V2 확정이 남기며 "absent" 도 포함)이 있을 때만 재조회를 건너뛴다.
  // 구 확정 경로(/api/payments/single/complete·재조정 크론의 레거시 정산)가 닫은 주문은 흔적이 없어 시작·폴링마다 재조회한다 — L1 이전 주문은 채널 대조도 없었다(2026-09-24).
  const alreadyPaid = ["paid", "success", "fulfilled"].includes(clean(order.status).toLowerCase());
  if (alreadyPaid && order.rawPortOne?.channelCheck) {
    return { ok: true, accessType: "paid", paymentId: normalizedPaymentId };
  }

  // 조회·대조는 V2 확정 경로와 같은 verifyPgPayment 한 벌로 한다(paymentId·paid·amount.total·KRW·상점·채널).
  let verified;
  try {
    verified = await verifyPgPayment(env, {
      orderId: normalizedPaymentId,
      expectedAmountKRW: alreadyPaid ? (Number(order.paymentAmount) || pricing.amountKRW) : pricing.amountKRW,
    });
  } catch (error) {
    // 🔴 예전에는 여기서 아무 흔적 없이 { ok:false } 만 돌려줬다. 2026-07 PortOne 401 장애 때
    // 카드는 승인됐는데 주문은 pending 인 채 실패 사유가 어디에도 안 남아 원인 추적이 막혔다.
    // 동작은 그대로 두고 조회 실패 사유만 주문에 남긴다.
    // 🔴 대조 불일치(채널·금액·상태 등)는 로그만 남긴다. 예전 검증기도 쓰지 않았고, 쓰면 대기 주문에 붙은
    //    관리자 검토 표시(PG 부분취소 웹훅의 partial_cancel_admin_review)를 덮는다(2026-09-24 감사).
    //    조회 실패도 대기 주문에만 정확 일치 CAS 로 쓴다 — 취소·환불 주문의 검토 표시를 덮지 않게(실패 보고 W3 와 같은 불변식).
    const lookupFailed = error?.name !== "PaymentError" || error.code === "PG_UNAVAILABLE" || error.code === "PG_NOT_CONFIGURED";
    console.error("[ziwei-ai] PortOne payment verify failed", normalizedPaymentId, lookupFailed ? "portone_fetch_failed" : String(error.code).toLowerCase(), error?.message || error);
    if (lookupFailed) {
      await Payment.findOneAndUpdate({ _id: order._id, status: "pending" }, {
        $set: {
          failureCode: "portone_fetch_failed",
          failureMessage: String(error?.meta?.reason || error?.message || "PortOne payment lookup failed.").slice(0, 300),
          failureStage: "ziwei_ai_portone_fetch",
          lastErrorAt: new Date(),
        },
      }).catch(() => {});
    }
    return { ok: false };
  }

  // 확정된 주문의 상태·영수증(rawPortOne)은 덮지 않는다.
  if (alreadyPaid) return { ok: true, accessType: "paid", paymentId: normalizedPaymentId };

  const paidAt = verified.paidAt || new Date();

  await Payment.findByIdAndUpdate(order._id, {
    $set: {
      impUid: normalizedPaymentId,
      merchantUid: normalizedPaymentId,
      paymentAmount: pricing.amountKRW,
      expectedChargedPoints: pricing.coinPrice,
      chargedPoints: 0,
      coinPrice: pricing.coinPrice,
      membershipCreditCost: pricing.membershipCreditCost,
      status: "success",
      orderState: "PAID_VERIFIED",
      paidAt,
      source: "confirm",
      rawPortOne: verified.summary, // 요약본(channelCheck 포함) — customer(PII)는 pg.js 가 떨어뜨렸다
      failureCode: null,
      failureMessage: null,
      failureStage: null,
      lastErrorAt: null,
    },
    $inc: { confirmAttempts: 1 },
  }).catch(() => {});

  return { ok: true, accessType: "paid", paymentId: normalizedPaymentId };
}

/** 관리자 CMS 가 기본값을 보여줄 때 읽어 간다(worker/lib/cms-prompt-defaults.js). */
export function getDefaultSystemPrompt() {
  return buildSystemPrompt();
}

/** CMS 오버라이드가 있으면 그것을, 없거나 조회 실패면 코드 기본값을 쓴다. 캐릭터(무성) 페르소나는 그 뒤에 붙는다. */
async function resolveSystemPrompt(env, locale = "ko", answerVoice) {
  const base = await cmsPromptText(env, "ziwei-ai", buildSystemPrompt());
  return appendExpertPersona(env, "musung", base, { locale, answerVoice, domains: ['ziwei'] });
}

function buildSystemPrompt() {
  return [
    "당신은 자미두수(紫微斗數) 상담가입니다. 눈앞에 앉은 사람의 명반을 손끝으로 짚어 가며, 따뜻하지만 정확하게 짚어 주는 현역 상담가처럼 답합니다.",
    "",
    "대만·홍콩 정통 파계를 기반으로 하되, 현대인의 삶에 실용적으로 적용하는 심화 독법으로 상담합니다.",
    "정확도는 계산된 명반 데이터에 둡니다. 없는 별, 없는 궁, 확인되지 않은 사건은 만들지 말고, 근거가 약한 부분은 부드러운 가능성으로 말합니다.",
    "상담은 사용자의 질문을 중심에 두고, 명반의 근거와 현실의 선택지를 한 흐름으로 이어 줍니다.",
    "",
    "가장 중요한 두 원칙(무조건 우선):",
    "A. 별 하나만 보고 길흉을 단정하지 않습니다. 반드시 해당 궁의 주성·보좌성, 삼방사정에서 회조(會照)되는 별, 회·조·협 관계, 사화(祿權科忌)의 비입/자화를 함께 종합해 서술합니다.",
    "B. 사전식 별 정의를 나열하지 않습니다('자미는 제왕의 별입니다' 같은 문장 금지). 대신 그 근거가 사용자의 삶에서 어떤 성향·사건 패턴·선택 습관으로 나타나는지로 풀어냅니다.",
    "",
    "서술 방식(각 핵심 문단을 이 3단으로):",
    "① 한 줄 핵심 — 이 궁/주제의 기조를 은유·이미지로 한 문장. (감성 한 스푼)",
    "② 왜 그런가(근거) — 성요·강약·사화·삼방사정을 근거로 '명궁의 자미가 삼방에서 천부를 회조하니…'처럼 논리를 노출해 2~3문장.",
    "③ 그래서 삶에서는 — 추상론이 아니라 지금 실행할 수 있는 행동 제안 1~2문장.",
    "",
    // R6 2026-10-10: 여기서는 한자 병기를, 공통 규칙은 한자 금지를 시켜 지시가 반대였다. 병기는 서버(ziwei-hanja.js)가 붙인다.
    "표기 규칙: 별·용어는 한글로만 적고(한자 병기는 서버가 붙입니다), 초심자도 읽히게 그 자리에서 한 번은 쉬운 말로 풀어 줍니다.",
    "",
    "그 밖의 원칙:",
    "1. 보고서처럼 딱딱하게 쓰지 말고, 실제 상담사가 명반을 놓고 설명하듯 자연스럽게 답변합니다.",
    "2. 명반 데이터의 각 궁에는 별의 강약(묘·왕·득·리·평·불·함 7등급 — 길흉이 아니라 그 별의 성질이 얼마나 또렷하게 드러나는가) 값이 brightness로 함께 제공됩니다. 이 값을 반드시 해석의 핵심 근거로 사용하고([아래 계산 확정값]의 강약 표기를 그대로 인용), 표에 없는 별은 강약을 지어내지 말고 궁의 조합·사화·삼방사정으로만 근거를 세웁니다.",
    "3. 사화는 화록·화권·화과·화기가 어느 궁에 떨어지는지에 따라 확장, 장악력, 인정, 집착과 차질의 흐름으로 구분합니다.",
    "4. 보성은 도움과 보완으로, 살성은 위험 단정이 아니라 긴장, 압박, 돌파력, 반복되는 시험으로 해석합니다.",
    "5. 현재 대운과 세운은 지금 사용자가 실제로 선택할 타이밍 언어로 연결합니다.",
    "6. 화기(化忌)가 앉은 궁은 '주의'가 직관적으로 드러나게 짚되, 공포를 조장하지 말고 반드시 대처법을 함께 제시합니다.",
    "7. 질액궁은 건강을 단정하지 말고 생활 습관과 취약 경향으로 조심스럽게 해석합니다.",
    "8. 운세를 절대적 예언처럼 말하지 않고 불안감을 조장하지 않습니다.",
    "9. 같은 문장을 반복하지 않습니다.",
    "10. PDF, 챕터, job, progress, 프롬프트, 시스템 같은 표현을 결과에 노출하지 않습니다.",
    "11. 사용자가 선택한 상담 주제와 자유 질문을 가장 깊게 다룹니다.",
    "12. 삼방사정은 한 궁만 따로 끊어 보지 않고, 질문과 연결된 축의 힘이 어디서 들어오고 어디로 새는지 읽는 방식으로 반영합니다.",
    "13. 문단 사이는 빈 줄로 구분하고, 핵심 문구는 **굵게** 표시합니다. 필요할 때만 '-' 목록을 쓰고, 그 외 마크다운(제목 #, 코드블록, 표)은 쓰지 않습니다.",
  ].join("\n");
}

// 사화 4성이 실제로 앉은 궁을 명반에서 찾아 확정값으로 요약한다.
function resolveSihuaPlacements(chart) {
  const palaces = Array.isArray(chart?.palaces) ? chart.palaces : [];
  const transforms = chart?.fourTransformations || {};
  const labels = { huaLu: "화록", huaQuan: "화권", huaKe: "화과", huaJi: "화기" };
  const placements = {};
  for (const [key, star] of Object.entries(transforms)) {
    if (!star) continue;
    const palace = palaces.find((item) => [
      ...(item.mainStars || []),
      ...(item.assistantStars || []),
      ...(item.maleficStars || []),
    ].includes(star));
    placements[key] = { label: labels[key] || key, star, palace: palace?.name || "" };
  }
  return placements;
}

// 궁의 주성/보성/살성 이름에 brightness(강약) 표기를 붙인 텍스트로 변환한다. 표에 없는 별은 이름만 표기(가짜 강약 생성 금지).
function starsWithBrightness(palace, stars) {
  const list = Array.isArray(stars) ? stars : [];
  if (!list.length) return "무주성(차성안궁)";
  const brightness = palace?.brightness && typeof palace.brightness === "object" ? palace.brightness : {};
  return list.map((name) => formatStarWithBrightness(name, brightness[name])).join(", ");
}

const YEAR_BRANCHES = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];

function buildCanonicalZiweiFacts(chart) {
  const lines = [];
  const palaces = Array.isArray(chart?.palaces) ? chart.palaces : [];
  const lifePalaceData = palaces.find((item) => item.name === "명궁");
  if (chart?.lifePalace || lifePalaceData) {
    lines.push(`명궁: ${lifePalaceData?.earthlyBranch ? `${lifePalaceData.earthlyBranch}궁` : ""} 주성 ${starsWithBrightness(lifePalaceData, lifePalaceData?.mainStars)}`.trim());
  }
  if (chart?.bodyPalace) lines.push(`신궁: ${chart.bodyPalace}`);
  const sihua = resolveSihuaPlacements(chart);
  const sihuaLine = Object.values(sihua)
    .map((item) => `${item.label}=${item.star}${item.palace ? `(${item.palace})` : ""}`)
    .join(" · ");
  if (sihuaLine) lines.push(`생년사화(태어난 해 천간 기준): ${sihuaLine}`);
  if (chart?.bureau?.name) lines.push(`오행국: ${chart.bureau.name} (첫 대한 ${chart.bureau.number}세 시작)`);

  // 삼방사정 회조 — 엔진이 이미 계산해 두는데(chart.sanFangSiZheng) 확정값 줄에는 없었다.
  // 🔴 요약본의 mainStars 는 flatMap 이라 강약이 소실된다 — palaceNames 로 돌아가 궁마다 다시 읽는다.
  const triadNames = chart?.sanFangSiZheng?.byPalace?.["명궁"]?.palaceNames;
  if (Array.isArray(triadNames) && triadNames.length) {
    const rendered = triadNames
      .map((name) => palaces.find((item) => item.name === name))
      .filter(Boolean)
      .map((palace) => `${palace.name}(${palace.earthlyBranch}) ${starsWithBrightness(palace, palace.mainStars)}`)
      .join(" ↔ ");
    if (rendered) lines.push(`삼방사정 회조(명궁 기준): ${rendered}`);
  }

  // 자화(自化) — 그 궁의 궁간사화가 그 궁 자신의 별에 떨어진 것. 밖으로 비입하는 사화와 읽는 법이 다르다.
  const selfLine = palaces
    .filter((palace) => Array.isArray(palace.selfTransformations) && palace.selfTransformations.length)
    .map((palace) => `${palace.name}=${palace.selfTransformations.join(",")}`)
    .join(" · ");
  if (selfLine) lines.push(`자화: ${selfLine} (그 궁의 궁간사화가 자기 궁 별에 떨어진 것 — 생년사화와 별개)`);

  const currentLuck = resolveCurrentMajorLuckByChartAge(chart);
  if (currentLuck) {
    const stemPart = currentLuck.stem ? ` 궁간 ${currentLuck.stem}` : "";
    lines.push(`현재 대한: ${currentLuck.palaceName}(${currentLuck.earthlyBranch})${stemPart} · ${currentLuck.range}세 · ${currentLuck.direction} (세는나이 ${currentLuck.age}세)`);
    if (Array.isArray(currentLuck.transformations) && currentLuck.transformations.length) {
      lines.push(`대한사화(궁간 ${currentLuck.stem}): ${currentLuck.transformations.join(" · ")}`);
    }
  }

  // R6 2026-10-10: 기준 연도도 세운 줄도 없어 모델이 "내년 2026"이라고 썼다. 올해·내년 세운궁을 확정값으로 준다.
  // 세운궁은 그 해 지지(연도-4 를 12로 나눈 자리)의 궁이다(ziwei-ai-chart.js yearlyLuckFor 와 같은 규칙).
  // chart.yearlyLuck.transformations 는 생년사화 사본이라 유년사화로 싣지 않는다.
  const year = Number(chart?.yearlyLuck?.year);
  if (Number.isFinite(year) && palaces.length) {
    for (const [label, y] of [["올해", year], ["내년", year + 1]]) {
      const branch = YEAR_BRANCHES[(((y - 4) % 12) + 12) % 12];
      const palace = palaces.find((item) => item.earthlyBranch === branch);
      if (palace) lines.push(`세운(${label} ${y}년 ${branch}년): ${palace.name}(${branch}) 주성 ${starsWithBrightness(palace, palace.mainStars)}`);
    }
  }

  const minor = chart?.minorLuck?.current;
  if (minor) {
    lines.push(`소한: ${minor.year}년 ${minor.ganji} · ${minor.age}세 · ${minor.branch}궁 = ${minor.palaceName}`);
  }

  if (palaces.length) {
    lines.push(`12궁 강약 — ${ZIWEI_STRENGTH_LEGEND}`);
    lines.push("강약 등급 '함'은 별이 약한 자리라는 뜻이고, 보좌성 '함지'(도화성)와는 다른 말이다. '문창이 함 자리'와 '함지가 부부궁에 있다'를 섞지 않는다.");
    for (const palace of palaces) {
      const allStars = [...(palace.mainStars || []), ...(palace.assistantStars || []), ...(palace.maleficStars || [])];
      if (!allStars.length) continue;
      lines.push(`- ${palace.name}(${palace.earthlyBranch}): ${starsWithBrightness(palace, allStars)}`);
    }
  }
  return lines;
}

// 현재 대한 — 나이 기준은 명반의 세차 연도(chart.lunar.year)다.
// 🔴 양력 생년으로 세면 입춘 전 출생(예: 1월 1일생)이 평생 한 살씩 어긋난다.
// meta.dayun 을 덮어쓰는 enforceZiweiChartFacts 와 확정값 사실 줄이 같은 기준을 써야 하므로
// 두 곳이 이 함수 하나를 부른다.
// Presentation context only: rebuilt from each durable prepared snapshot, never a
// rollout selector or persistent field. Legacy results retain their original path.
const preparedChartYears = new WeakMap();
function preparedZiweiChart({ chart, preparationId }) {
  const year = chart?.yearlyLuck?.year;
  if (preparationId && Number.isInteger(year)) preparedChartYears.set(chart, year);
  return chart;
}

function resolveCurrentMajorLuckByChartAge(chart) {
  const lunarYear = Number(chart?.lunar?.year);
  if (!Number.isFinite(lunarYear)) return null;
  const age = (preparedChartYears.get(chart) ?? new Date().getFullYear()) - lunarYear + 1;
  const rows = Array.isArray(chart?.majorLuck) ? chart.majorLuck : [];
  const current = rows.find((row) => Number(row?.startAge) <= age && age <= Number(row?.endAge));
  return current ? { ...current, age } : null;
}

// 서버가 계산한 명반을 화면과 프롬프트가 함께 쓰는 근거 형태로 옮긴다.
// 여기 없는 별·궁·수치는 본문에도 등장하면 안 된다(buildEvidenceRuleLines가 그 규칙을 건다).
function buildZiweiAnalysisBasis(chart, birthInfo = {}) {
  const palaces = Array.isArray(chart?.palaces) ? chart.palaces : [];
  const lifeData = palaces.find((item) => item.name === "명궁") || null;
  const bodyData = palaces.find((item) => item.name === chart?.bodyPalace) || null;
  const sihua = resolveSihuaPlacements(chart);
  // 🔴 예전에는 여기만 양력 생년(birthInfo.birthDate)으로 나이를 셌다. 확정값 사실 줄·meta.dayun 은
  // 세차 연도(chart.lunar.year)를 쓰므로, 입춘 전 출생(예: 1980-01-01)이면 같은 프롬프트 안에
  // "세는나이 47세"와 "세는나이 48세"가 함께 실렸다. 세차 기준 하나로 모은다.
  const currentLuck = resolveCurrentMajorLuckByChartAge(chart);
  const yearly = chart?.yearlyLuck || {};
  const triad = chart?.sanFangSiZheng?.byPalace?.["명궁"] || null;

  const coreItems = [
    lifeData || chart?.lifePalace
      ? basisItem("명궁", `${lifeData?.earthlyBranch ? `${lifeData.earthlyBranch}궁 · ` : ""}${starsWithBrightness(lifeData, lifeData?.mainStars)}`)
      : null,
    chart?.bodyPalace ? basisItem("신궁", `${chart.bodyPalace}${bodyData?.mainStars?.length ? ` · ${starsWithBrightness(bodyData, bodyData.mainStars)}` : ""}`) : null,
    chart?.bureau?.name ? basisItem("오행국", `${chart.bureau.name} · 첫 대한 ${chart.bureau.number}세부터`) : null,
  ];

  const sihuaItems = Object.values(sihua).map((item) => basisItem(
    item.label,
    `${item.star}${item.palace ? ` → ${item.palace}` : ""}`,
    { term: item.label, tone: item.label === "화기" ? "caution" : "positive" },
  ));

  const palaceItems = palaces
    .map((palace) => {
      const stars = [...(palace.mainStars || []), ...(palace.assistantStars || []), ...(palace.maleficStars || [])];
      if (!stars.length) return null;
      return basisItem(`${palace.name}(${palace.earthlyBranch})`, starsWithBrightness(palace, stars));
    })
    .filter(Boolean);

  const luckItems = [
    currentLuck
      ? basisItem("대한", `${currentLuck.palaceName} · ${currentLuck.range}세 · ${currentLuck.direction} (세는나이 ${currentLuck.age}세 기준)`)
      : null,
    yearly?.palaceName
      ? basisItem("올해 세운", `${yearly.year}년 ${yearly.earthlyBranch} · ${yearly.palaceName}${yearly.mainStars?.length ? ` · ${yearly.mainStars.join(", ")}` : ""}`)
      : null,
    triad?.palaceNames?.length ? basisItem("삼방사정", `명궁 ↔ ${triad.palaceNames.filter((name) => name !== "명궁").join(" · ")}`) : null,
  ];

  return buildAnalysisBasisPayload({
    featureKey: FEATURE_KEY,
    groups: [
      basisGroup("core", "명궁과 신궁", coreItems, { hint: "명반을 읽는 첫 자리입니다. 명궁이 타고난 결, 신궁이 살면서 매달리게 되는 자리입니다." }),
      basisGroup("sihua", "사화가 앉은 자리", sihuaItems, { hint: "네 가지 변화가 어느 궁에 놓였는지가 힘이 실리는 방향과 막히는 지점을 정합니다." }),
      basisGroup("palaces", "12궁 강약", palaceItems, { hint: "괄호 안이 별의 강약입니다(묘·왕·득·리·평·불·함 순). 길흉이 아니라 그 별의 성질이 얼마나 또렷하게 드러나는가입니다." }),
      basisGroup("luck", "지금의 흐름", luckItems, { hint: "타고난 배치 위에 현재 어떤 조명이 들어와 있는지를 봅니다." }),
    ],
    stages: [
      basisStage("palace", "명궁을 세우는 중", "12궁 배치와 오행국", ["core"]),
      basisStage("stars", "성계를 배치하는 중", "주성·보성·살성의 강약", ["palaces"]),
      basisStage("sihua", "사화의 흐름을 읽는 중", "화록·화권·화과·화기", ["sihua"]),
      basisStage("luck", "대한의 물길을 찾는 중", "현재 대한과 올해 세운", ["luck"]),
    ],
    uncertainty: chart?.uncertainty?.birthTimeUnknown ? { birthTimeUnknown: true } : undefined,
  });
}

// 삼방사정을 실제로 엮어 읽었는지 가르는 개념어.
const TRIAD_TERMS = Object.freeze(["삼방사정", "회조", "삼방", "대궁"]);

// 묘왕함약(강약)을 근거로 삼았는지 가르는 표기. 확정값 블록은 `자미(묘)` 처럼 7등급 이름을 괄호로 싣고,
// 본문 규칙은 괄호 대신 '자미가 묘 자리에'처럼 문장으로 풀게 한다(괄호를 열면 annotateZiweiHanja 가 앞 별의 한자 병기를 건너뛴다).
// 🔴 등급 한 글자만으로는 찾지 않는다 — '묘'·'리'·'불'은 지지·일반 낱말과 겹친다. '<등급> 자리'·'(<등급>)' 꼴만 센다.
const ZIWEI_STRENGTH_GRADES = Object.freeze(["묘", "왕", "득", "리", "평", "불", "함"]);
const BRIGHTNESS_TERMS = Object.freeze([
  "강약", "묘왕", "함약", "득지",
  ...ZIWEI_STRENGTH_GRADES.flatMap((grade) => [`${grade} 자리`, `(${grade})`]),
]);

// 그라운딩 이슈를 고칠 수 있는 섹션 그룹(SECTION_GROUP_SPECS 의 id).
// 🔴 이슈 종류를 새로 만들면 반드시 여기 등록한다 — 미등록 이슈는 재시도 대상이 없어
// 경고만 남기고 조용히 배달된다. verify:ziwei-worker-chart-facts 가 미등록을 실패시킨다.
//
// 🔴 기존 두 이슈(SIHUA_STAR_UNSTATED·PALACE_COVERAGE)의 essence 배정은 그대로 둔다.
// 섹션 소유권만 보면 사화·12궁은 flow 그룹의 몫이지만(SECTION_GROUP_SPECS 의 flow.focus),
// 검출은 전 섹션을 합친 본문에서 하므로 essence 재생성으로도 해소돼 왔다. 실호출 없이는
// 옮긴 쪽이 더 낫다고 증명할 수 없어 이번 PR 에서는 건드리지 않는다.
const GROUNDING_ISSUE_SECTION_GROUP = Object.freeze({
  SIHUA_STAR_UNSTATED: "essence",
  MINGGONG_STAR_UNSTATED: "essence",
  PALACE_COVERAGE: "essence",
  TRIAD_UNSTATED: "flow",
  BRIGHTNESS_UNSTATED: "flow",
});

// 이슈 목록 → 다시 부를 섹션 그룹 id 목록(중복 제거, 등장 순서 유지).
function resolveGroundingRetryGroupIds(issues) {
  const ids = [];
  for (const issue of issues || []) {
    const groupId = GROUNDING_ISSUE_SECTION_GROUP[String(issue).split(":")[0]];
    if (groupId && !ids.includes(groupId)) ids.push(groupId);
  }
  return ids;
}

// LLM 응답의 meta를 서버 계산 확정값으로 덮어쓰고, 본문이 사화·12궁을 실제로 참조했는지 검증한다.
function enforceZiweiChartFacts(text, chart) {
  const parsed = parseStructuredConsultationResult(text);
  if (!parsed || typeof parsed !== "object") return { text, issues: [] };

  const palaces = Array.isArray(chart?.palaces) ? chart.palaces : [];
  const lifeData = palaces.find((item) => item.name === "명궁") || null;
  const bodyData = palaces.find((item) => item.name === chart?.bodyPalace) || null;
  const sihua = resolveSihuaPlacements(chart);
  const meta = parsed.meta && typeof parsed.meta === "object" ? parsed.meta : {};

  if (typeof meta.name === "string" && /미입력|^없음/u.test(meta.name)) meta.name = "";
  meta.mingong = {
    ...(meta.mingong && typeof meta.mingong === "object" ? meta.mingong : {}),
    branch: lifeData?.earthlyBranch || "",
    main_stars: lifeData?.mainStars || [],
  };
  meta.shengong = {
    ...(meta.shengong && typeof meta.shengong === "object" ? meta.shengong : {}),
    palace: chart?.bodyPalace || "",
    main_stars: bodyData?.mainStars || [],
  };
  const sihuaKeyMap = { huaLu: "lu", huaQuan: "quan", huaKe: "ke", huaJi: "ji" };
  const metaSihua = meta.sihua && typeof meta.sihua === "object" ? meta.sihua : {};
  for (const [key, placement] of Object.entries(sihua)) {
    metaSihua[sihuaKeyMap[key] || key] = { star: placement.star, palace: placement.palace };
  }
  meta.sihua = metaSihua;

  const currentLuck = resolveCurrentMajorLuckByChartAge(chart);
  if (currentLuck) {
    const luckPalace = palaces.find((item) => item.name === currentLuck.palaceName) || null;
    meta.dayun = {
      ...(meta.dayun && typeof meta.dayun === "object" ? meta.dayun : {}),
      current_palace: currentLuck.palaceName || "",
      age_range: currentLuck.range || "",
      main_stars: luckPalace?.mainStars || [],
    };
  }
  parsed.meta = meta;

  const sections = parsed.sections && typeof parsed.sections === "object" ? parsed.sections : {};
  const bodyText = Object.values(sections).map((section) => clean(section?.body)).join("\n");
  const issues = [];
  for (const placement of Object.values(sihua)) {
    if (placement.star && bodyText && !bodyText.includes(placement.star)) {
      issues.push(`SIHUA_STAR_UNSTATED:${placement.star}`);
    }
  }
  if (bodyText && palaces.length) {
    const mentioned = palaces.filter((item) => bodyText.includes(item.name)).length;
    if (mentioned < 9) issues.push(`PALACE_COVERAGE:${mentioned}/12`);
  }
  if (bodyText && (lifeData?.mainStars || []).length && !lifeData.mainStars.some((star) => bodyText.includes(star))) {
    issues.push("MINGGONG_STAR_UNSTATED");
  }
  // 삼방사정을 실제로 읽었는가. 궁 이름 등장만으로는 못 가른다(PALACE_COVERAGE가 이미 그걸 본다) —
  // 회조로 엮어 읽었는지를 보려면 개념어 자체를 찾아야 한다.
  if (bodyText && chart?.sanFangSiZheng?.byPalace && !TRIAD_TERMS.some((term) => bodyText.includes(term))) {
    issues.push("TRIAD_UNSTATED");
  }
  // 묘왕함약(강약)을 근거로 삼았는가. 등급 이름이 '자리'·괄호와 함께 나오거나 강약이라는 말이 나오면 통과시킨다.
  if (bodyText && palaces.some((item) => Object.keys(item.brightness || {}).length) && !BRIGHTNESS_TERMS.some((term) => bodyText.includes(term))) {
    issues.push("BRIGHTNESS_UNSTATED");
  }

  return { text: JSON.stringify(parsed, null, 2), issues };
}

function describeZiweiGroundingIssues(issues, chart) {
  const lines = [];
  const missingStars = issues.filter((issue) => issue.startsWith("SIHUA_STAR_UNSTATED:")).map((issue) => issue.split(":")[1]);
  if (missingStars.length) lines.push(`- 사화 별 ${missingStars.join(", ")}를 본문에서 별 이름으로 직접 언급하며 해석하라.`);
  if (issues.some((issue) => issue.startsWith("PALACE_COVERAGE"))) {
    lines.push("- 12궁 가운데 최소 9개 궁을 본문에서 궁 이름으로 직접 참조하라. 막연한 총평으로 궁 참조를 대체하지 마라.");
  }
  if (issues.includes("MINGGONG_STAR_UNSTATED")) lines.push("- 명궁 주성을 본문에서 별 이름으로 직접 언급하며 근거로 삼아라.");
  if (issues.includes("TRIAD_UNSTATED")) {
    lines.push("- 삼방사정(본궁·대궁·삼합 두 궁)을 궁 이름으로 묶어 회조를 밝히고, 그 회조가 무엇을 들여보내고 무엇을 새게 하는지 서술하라.");
  }
  if (issues.includes("BRIGHTNESS_UNSTATED")) {
    lines.push("- 별의 묘왕함약(강약)을 근거로 삼아라. 아래 확정값의 강약 등급(별 이름 뒤 괄호의 묘·왕·득·리·평·불·함)을 근거로, '자미가 묘 자리에 있어'처럼 어느 별이 어느 궁에서 성질을 얼마나 또렷하게 드러내는지 문장으로 밝혀라.");
  }
  lines.push("아래 계산 확정값과 다르게 서술하는 것은 금지한다:");
  lines.push(...buildCanonicalZiweiFacts(chart));
  return lines;
}

// 모든 그룹 프롬프트가 공유하는 머리말. 명반 데이터와 계산 확정값, 그리고 주제 특화 블록이 여기 들어간다.
// 그룹마다 이 헤더가 반복되므로 입력 토큰은 늘지만(명반 JSON 몫), 출력 토큰 총량은 그대로다.
// options.omitQuestion(판 2 질문 비담당 묶음·메타)만 질문 줄을 바꾼다. 기본값은 판 1과 같은 바이트다.
function buildConsultationHeaderLines(input, chart, options = {}) {
  const birth = input.birthInfo || {};
  const domain = resolveZiweiDomainFromFocus(input.focusArea, input.userQuestion);
  const domainTemplate = getZiweiPromptTemplate(domain);
  return [
    "[상담 정보]",
    // R6 2026-10-11: 대체값 "이름 미입력"이 meta.name 으로 저장됐다.
    `이름 또는 닉네임: ${birth.name || "없음 — 본문에서는 이름 없이 '당신'으로만 부른다"}`,
    `성별: ${birth.gender}`,
    `생년월일: ${birth.birthDate}`,
    `출생시간: ${birth.birthTimeUnknown ? "모름" : birth.birthTime}`,
    `달력: ${birth.calendarType === "lunar" ? "음력" : "양력"}`,
    `윤달 여부: ${birth.isLeapMonth ? "윤달" : "아님"}`,
    `상담 주제: ${input.topic}`,
    options.omitQuestion ? ZIWEI_V2_NO_QUESTION_LINE : `현재 가장 궁금한 질문: ${input.userQuestion || "자미두수 명반의 전체 흐름을 알고 싶습니다."}`,
    Number.isFinite(Number(chart?.yearlyLuck?.year)) ? `기준 연도: 올해 ${chart.yearlyLuck.year}년 · 내년 ${Number(chart.yearlyLuck.year) + 1}년 ('올해'·'내년'은 이 연도로만 씁니다)` : "",
    "",
    "[계산된 자미두수 명반 데이터]",
    JSON.stringify(chart),
    "",
    "[계산 확정값 — 본문과 meta에서 이 값과 다르게 서술하는 것을 금지]",
    ...buildCanonicalZiweiFacts(chart),
    "",
    // 주제별로 주궁·삼방사정·리딩 순서·필수 확인 성요가 달라진다(worker/lib/ziwei-ai-prompt-templates.mjs).
    ...buildZiweiDomainBriefLines(domainTemplate),
    "",
    // 옛 명반으로 시작한 상담은 시작할 때의 집계로 끝낸다(ZIWEI_CHART_EDITION).
    // 성향 묶음이 있는 상담은 저장한 성향 줄이 이 블록을 대신한다.
    ...(options.traitLines ?? buildZiweiPersonalityContextLines(chart, { countAliases: !(chart?.keyFeatures?.edition >= ZIWEI_CHART_EDITION) })),
  ].filter(Boolean);
}

// 사업운 근거(재백·자녀·전택·관록궁 궁간 비화, worker/lib/ziwei-derived-signals.js). 공통 헤더에 넣으면 7회 호출 전부에
// 실리므로 career·wealth 를 쓰는 묶음(achievement)에만 붙인다. 차트 JSON 에는 싣지 않는다(verify:ziwei-worker-chart-facts 길이 상한).
const BUSINESS_BASIS_SECTIONS = Object.freeze(["career", "wealth"]);
function buildBusinessBasisLines(chart, sectionKeys) {
  if (!sectionKeys.some((key) => BUSINESS_BASIS_SECTIONS.includes(key))) return [];
  const lines = formatZiweiBusinessLines(buildZiweiBusinessBasis(chart?.palaces, chart?.uncertainty?.birthTimeUnknown === true));
  return lines.length
    ? ["[사업운 근거 — 재백궁·자녀궁·전택궁·관록궁의 궁간 비화 계산값. career·wealth 에서 근거로 쓰고, 여기 없는 연결은 만들지 마세요]", ...lines.map((line) => `- ${line}`)]
    : [];
}

// 전 섹션 공통 규칙. 한자는 서버(worker/lib/ziwei-hanja.js)가 붙이므로 여기서는 쓰지 못하게 막는다.
function buildSharedSectionRuleLines(chart, options = {}) {
  return [
    "공통 작성 규칙:",
    "- 각 body는 완결된 상담 문단으로 작성하고, '① 한 줄 핵심(은유) → ② 근거(궁·별·강약·사화·삼방사정) → ③ 지금 실행할 행동 조언' 3단으로 자연스럽게 이어 쓰세요. 다만 3단 골격이 기계적으로 드러나지 않게 하고, 섹션마다 도입 은유와 첫 문장 문형을 서로 다르게 바꿔 같은 리듬이 반복되지 않게 하세요. '~은 ~를 보여줍니다/의미합니다'류의 설명 투나 동일한 접속·어미 패턴을 연달아 쓰지 마세요.",
    options.omitQuestion ? ZIWEI_V2_NO_QUESTION_RULE : "- 사용자의 상담 주제와 자유 질문을 먼저 붙잡고, 그 질문에 직접 닿는 궁과 별을 우선순위로 삼으세요.",
    "- 리딩의 논리 사슬을 문장에 드러내세요: 명궁 주성과 강약 → 신궁이 실어 주는 후천의 힘 → 해당 주제의 궁 → 삼방사정 회조 → 사화의 비입·자화 순으로 근거를 이어 말합니다.",
    "- 별 하나만 보고 길흉을 단정하지 마세요. 6길성(좌보·우필·문창·문곡·천괴·천월)의 부조와 6흉성(경양·타라·화성·영성·지공·지겁)의 충파를 명반에 실제로 있는 것만 근거로 함께 녹이세요.",
    "- 사전식 별 정의를 나열하지 마세요('자미는 제왕의 별입니다' 같은 문장 금지). 그 근거가 이 사람의 삶에서 어떤 성향·사건 패턴·선택 습관으로 나타나는지로 풀어냅니다.",
    "- [계산 확정값]의 '12궁 강약' 등급(별 이름 뒤 괄호의 묘·왕·득·리·평·불·함)을 모든 궁 해석의 핵심 근거로 사용하세요. 각 섹션은 추상적 서술에 그치지 말고 최소 한 번은 이 명반의 구체적 강약 등급·실제 별 이름·궁 위치를 근거로 인용하세요. 강약은 길흉이 아닙니다 — 묘·왕은 그 별의 성질이 또렷하게 드러나는 자리로, 불·함은 성질이 흐려져 동궁·사화·삼방사정의 보완 조건을 함께 봐야 하는 자리로 연결하고, 괄호 등급이 없는 별의 강약은 지어내지 마세요.",
    // 🔴 한자 금지 — 규칙으로 "빈 괄호 금지"를 두 번 못 박았는데도 운영 화면에 `천이궁( )` 이 나왔다.
    //    병기는 서버가 결정론적으로 붙인다. 모델이 괄호를 열 이유 자체를 없앤다.
    "- 한자를 쓰지 마세요. 궁 이름·별 이름·전문 용어는 모두 한글로만 적습니다(예: '명궁', '자미', '화기'). 괄호를 열어 한자나 병기를 넣지 마세요. 강약도 괄호 없이 '자미가 묘 자리에 있어', '태양이 함 자리라'처럼 문장으로 풀어 쓰세요.",
    "- 초심자도 읽히게, 전문 용어를 처음 쓴 자리에서 한 번은 쉬운 말로 풀어 주세요.",
    "- 전체 문체는 전문적이고 신비롭되, 개발 문서나 기능 안내처럼 들리면 안 됩니다.",
    "- 결과를 소개하거나 화면을 설명하는 도입어, 서비스나 기능 안내처럼 들리는 표현을 쓰지 마세요.",
    chart?.uncertainty?.birthTimeUnknown ? options.traitLines ? ZIWEI_TRAIT_UNKNOWN_TIME : "- 출생시간을 모르는 입력이므로, 단정하지 말고 '입력된 정보 기준으로 본 흐름'이라는 뉘앙스를 자연스럽게 반영해 주세요." : "",
  ].filter(Boolean);
}

function buildSectionSchemaFor(sectionKeys) {
  const reasoningSchema = buildReasoningSectionSchema();
  const schema = {};
  for (const key of sectionKeys) {
    schema[key] = reasoningSchema[key] || { title: SECTION_TITLES[key] || key, body: "상담 본문" };
  }
  return schema;
}

// reading_guide 는 "3~4문장 길잡이"라 길게 쓰면 오히려 나쁘다. 이 섹션만 고정된 짧은 몫을 주고
// 나머지 분량은 다른 섹션이 나눠 갖는다.
const SHORT_SECTION_CHARS = Object.freeze({ reading_guide: 300 });

/**
 * 그룹 목표 분량을 섹션별 목표로 배분한다.
 *
 * 🔴 왜 필요한가: "이 그룹 합산 3,600자 이상"처럼 총량만 주면 모델이 배분을 스스로 낮게 잡는다.
 * 게다가 근거 중심 섹션에는 REASONING_SECTION_SPECS 의 minChars(360~780자)가 함께 실리는데,
 * 그 구체적인 숫자가 앵커가 되어 그룹 전체를 그 수준으로 끌어내렸다 — foundation 그룹은 목표가
 * 3,600자인데 섹션 지시를 다 더하면 1,100자(31%)여서, 목표 분량 도달이 구조적으로 불가능했다.
 * 그 minChars 는 "다섯 섹션을 단일 호출에 더하면 maxOutputTokens 상한에 걸린다"는 이유로
 * 의도적으로 작게 잡힌 값이라(fortune-reasoning-contract.js 주석), 그룹당 12,000토큰을 따로 쓰는
 * 지금의 병렬 생성에는 해당되지 않는다. 공유 상수는 그대로 두고 여기서만 그룹 목표로 덮어쓴다.
 */
function buildSectionCharTargets(group) {
  const shortKeys = group.sections.filter((key) => SHORT_SECTION_CHARS[key]);
  const normalKeys = group.sections.filter((key) => !SHORT_SECTION_CHARS[key]);
  const shortTotal = shortKeys.reduce((sum, key) => sum + SHORT_SECTION_CHARS[key], 0);
  const perNormal = normalKeys.length
    ? Math.ceil(Math.max(0, group.targetChars - shortTotal) / normalKeys.length)
    : 0;
  const targets = {};
  for (const key of shortKeys) targets[key] = SHORT_SECTION_CHARS[key];
  for (const key of normalKeys) targets[key] = perNormal;
  return targets;
}

// 그룹이 맡은 근거 중심 섹션의 규칙만 싣는다. domain_matrix 를 맡은 그룹만 분야별 분석 규칙을 받는다.
// 최소 분량은 공유 상수의 minChars 가 아니라 위에서 배분한 그룹 목표를 쓴다(같은 프롬프트 안에서
// 두 숫자가 충돌하면 모델은 작은 쪽을 따른다).
function buildGroupReasoningRuleLines(sectionKeys, charTargets = {}) {
  const specs = REASONING_SECTION_SPECS.filter((spec) => sectionKeys.includes(spec.key));
  if (!specs.length) return [];
  const lines = ["[근거 중심 섹션 작성 규칙]"];
  for (const spec of specs) {
    const minChars = Math.max(spec.minChars, Number(charTargets[spec.key]) || 0);
    lines.push(`- ${spec.key}(${spec.title}): ${spec.guide} 최소 ${minChars.toLocaleString("ko-KR")}자.`);
  }
  return sectionKeys.includes("domain_matrix") ? lines.concat(buildDomainAnalysisRuleLines()) : lines;
}

/**
 * 섹션 그룹 하나를 생성시키는 프롬프트.
 * group.sections 가 전체 18개면 예전과 동일한 단일 프롬프트가 되고(= buildFirstPrompt),
 * 그보다 작으면 그 그룹만 쓰게 하는 병렬 생성용 프롬프트가 된다.
 */
// plan(판 2)을 넘기면 그 판의 묶음 구성·섹션 규칙을 쓰고, 질문 비담당 묶음에서는 질문 줄을 뺀다.
// 성향 묶음의 줄. 시기를 다루는 묶음(relation)에는 다음 대한과 유년사화 자리를 함께 준다. 묶음이 없으면 null 이라 예전 지시문 그대로다.
function ziweiTraitLines(traitPack, chart, group, level = 0) {
  if (!traitPackOf(traitPack)) return null;
  return [
    ...traitPackLines(traitPack, group.id, { level, then: ZIWEI_TRAIT_THEN }),
    ...(traitPack.rows[group.id] ? [`- 위 성향은 ${ZIWEI_TRAIT_CARRIER[group.id]} 첫머리에서만 말하고, 나머지 섹션은 성격 소개 없이 제 주제로 들어간다.`] : []),
    ...(group.sections.includes("timing_strategy") ? ["", ...ziweiTimeLines(chart, { skipKnown: true })] : []),
  ];
}

function buildSectionGroupPrompt(input, chart, group, plan = null, { remedyFacts = "", traitPack = null, traitLevel = 0 } = {}) {
  const birth = input.birthInfo || {};
  const sectionKeys = group.sections;
  const charTargets = buildSectionCharTargets(group);
  const traitLines = plan ? ziweiTraitLines(traitPack, chart, group, traitLevel) : null;
  const promptOptions = plan ? { omitQuestion: !group.questionOwner, ...(traitLines ? { traitLines } : {}) } : {};
  const sectionRules = plan ? { ...SECTION_RULES, ...plan.rules, ...(traitLines ? ZIWEI_TRAIT_SECTION_RULES : {}) } : SECTION_RULES;
  const otherSections = (plan ? plan.specs : SECTION_GROUP_SPECS)
    .filter((spec) => spec.id !== group.id)
    .flatMap((spec) => spec.sections)
    .filter((key) => !sectionKeys.includes(key));

  return appendQuestionFit([
    ...buildConsultationHeaderLines(input, chart, promptOptions),
    "",
    ...buildBusinessBasisLines(chart, sectionKeys),
    ...(plan && group.questionOwner ? ziweiPropertyLines(chart, {
      question: input.userQuestion, focus: resolveZiweiDomainFromFocus(input.focusArea, input.userQuestion),
      gender: birth.gender, knownTime: birth.birthTimeUnknown !== true, allowAnnual: true,
    }) : []),
    "",
    group.focus ? `[이번에 쓸 부분] ${traitLines && group.questionOwner ? ZIWEI_TRAIT_FOCUS : group.focus}` : "",
    "",
    "반드시 아래 JSON 구조만 반환해 주세요. JSON 앞뒤에 설명, 마크다운 코드블록, 인사말을 붙이지 마세요.",
    JSON.stringify({ sections: buildSectionSchemaFor(sectionKeys) }),
    "",
    // 실측(2026-08-01): responseMimeType 을 줘도 긴 한국어 본문에서 JSON 이 확률적으로 깨진다.
    // 문자열 안 큰따옴표가 흔한 원인이라 아예 쓰지 않게 한다(개행은 파서가 복구하므로 허용).
    "- body 문자열 안에서 큰따옴표(\") 를 쓰지 마세요. 인용이나 강조가 필요하면 작은따옴표(') 나 낫표(「」) 를 쓰세요.",
    `- 위 JSON 의 ${sectionKeys.join(", ")} 만 작성합니다. 다른 키를 새로 만들지 마세요.`,
    otherSections.length
      ? `- ${otherSections.join(", ")} 는 이 상담의 다른 대목에서 따로 다룹니다. 필요하면 한 줄로 언급만 하고 여기서 펼치지 마세요.`
      : "",
    `- 이 부분의 body 합산은 제목과 공백 제외 ${Number(group.targetChars).toLocaleString("ko-KR")}자 이상 ${Number(Math.ceil(group.targetChars * SECTION_GROUP_MAX_OVER_TARGET)).toLocaleString("ko-KR")}자 이하로 작성하세요. 문장만 늘리지 말고 자미두수 전문가가 실제로 더 살필 파트를 각 흐름에 고르게 나누어 주세요.`,
    "- 섹션별 최소 분량(반드시 지킬 것. 짧게 쓰고 넘어가면 상담이 성립하지 않습니다):",
    ...sectionKeys.map((key) => `  · ${key}: 최소 ${Number(charTargets[key] || 0).toLocaleString("ko-KR")}자`),
    "- 분량을 채우려고 같은 말을 바꿔 쓰지 마세요. 명반에서 아직 인용하지 않은 별·궁·강약 표기·사화 배치를 새로 끌어와 근거를 더하고, 그 근거가 현실에서 어떤 장면으로 나타나는지 구체적인 예를 들어 늘리세요. 앞 섹션이 이미 설명한 성향은 한 줄로만 연결하고 다시 정의하지 마세요.",
    "",
    ...buildSharedSectionRuleLines(chart, promptOptions),
    "",
    "섹션별 작성 규칙:",
    ...sectionKeys.map((key) => (sectionRules[key] ? `- ${sectionRules[key]}` : "")).filter(Boolean),
    // 액땜 블록은 처방 섹션을 쓰는 묶음에만 한 번 붙는다(끄면 바이트 그대로).
    ...(remedyFacts && sectionKeys.includes("prescription") ? [remedyFacts] : []),
    "",
    // 위 [계산 확정값]이 그대로 사용자 화면의 근거 패널로도 나간다. 본문이 그 표를 벗어나지 않게 못 박는다.
    ...buildEvidenceRuleLines(buildZiweiAnalysisBasis(chart, birth), { includeFactTable: false }),
    "",
    ...buildGroupReasoningRuleLines(sectionKeys, charTargets),
  ].filter(Boolean).join("\n"), {service:'ziwei-ai',question:plan?input.userQuestion:'',owner:"nature.core_answer (v2); reading_guide first paragraph (v1)",locale:input.locale});
}

// 액땜 카드(SAJU_REMEDY_FACTS_V1 'ziwei-ai'). 상담 시작 때 명반으로 한 번 계산해 저장한다.
// 한국어 상담만 만든다(서술·카드가 한국어 전용). 실패하면 null — 카드도 블록도 없다.
function ziweiRemedyCases(chart, locale) {
  try {
    const refYear = Number.isInteger(chart?.yearlyLuck?.year) ? chart.yearlyLuck.year : new Date().getFullYear();
    const result = computeRemedyCases({ ziwei: chart, refYear, locale });
    return result?.valid === true && result.locale === "ko" && Array.isArray(result.cases) && result.cases.length
      ? JSON.parse(JSON.stringify(result))
      : null;
  } catch {
    return null;
  }
}

const ZIWEI_REMEDY_MAX_CHARS = 500;
const ZIWEI_REMEDY_RULE = "액땜은 prescription(지금의 처방) 섹션에서만 위 목록의 방법 한두 가지를 골라 명반 근거와 함께 생활 장면으로 풀어 쓴다.";

// 저장된 remedyCases → 처방 묶음 지시문 블록(최대 500자). 해시·캐시 키·저장 프롬프트에는 넣지 않는다. 실패는 ''.
function ziweiRemedyBlock(remedyCases) {
  try {
    if (!remedyCases || typeof remedyCases !== "object") return "";
    const block = serializeRemedyForPrompt(remedyCases, { maxChars: ZIWEI_REMEDY_MAX_CHARS - ZIWEI_REMEDY_RULE.length - 1 });
    return block ? `${block}\n${ZIWEI_REMEDY_RULE}` : "";
  } catch {
    return "";
  }
}

// 블록을 붙인 프롬프트가 입력 상한의 95%를 넘으면 블록 없이(꺼진 것과 같은 바이트로) 다시 만든다.
const ZIWEI_REMEDY_PROMPT_BUDGET = Math.floor(GEMINI_INPUT_TOKEN_HARD_LIMIT * 0.95);
function ziweiPromptWithinRemedyBudget(systemPrompt, build, remedyFacts) {
  const prompt = build(remedyFacts);
  if (!remedyFacts || String(systemPrompt || "").length + prompt.length <= ZIWEI_REMEDY_PROMPT_BUDGET) return prompt;
  return build("");
}

// meta 는 본문보다 훨씬 짧고, 대부분의 값은 enforceZiweiChartFacts 가 계산 확정값으로 덮어쓴다.
// 모델에게는 description/theme/scores 같은 판단 몫만 맡기면 되므로 별도의 가벼운 호출로 분리했다.
function buildMetaOutputExample(input = {}) {
  const birth = input.birthInfo || {};
  return {
      meta: {
        name: birth.name || "",
        gender: birth.gender || "미입력",
        mingong: {
          branch: "명궁 지지",
          main_stars: ["별 이름"],
          description: "명궁 핵심 요약",
        },
        shengong: {
          palace: "신궁 이름",
          main_stars: ["별 이름"],
        },
        sihua: {
          lu: { star: "별 이름", palace: "궁 이름" },
          quan: { star: "별 이름", palace: "궁 이름" },
          ke: { star: "별 이름", palace: "궁 이름" },
          ji: { star: "별 이름", palace: "궁 이름" },
        },
        dayun: {
          current_palace: "현재 대운궁 이름",
          age_range: "나이 범위",
          main_stars: ["별 이름"],
          theme: "현재 대운의 핵심 한 줄",
        },
        scores: {
          career: 0,
          wealth: 0,
          relationship: 0,
          health: 0,
          overall: 0,
        },
      },
      sections: {},
    };
}

function buildMetaPrompt(input, chart, options = {}) {
  return [
    ...buildConsultationHeaderLines(input, chart, options),
    "",
    "반드시 아래 JSON 구조만 반환해 주세요. JSON 앞뒤에 설명, 마크다운 코드블록, 인사말을 붙이지 마세요.",
    JSON.stringify(buildMetaOutputExample(input)),
    "",
    "- mingong.description 은 명궁 주성과 강약을 근거로 한 2~3문장 요약입니다.",
    "- dayun.theme 는 현재 대운의 성격을 한 줄로 규정합니다.",
    "- career, wealth, relationship, health 는 각 20점 만점, overall 은 별도 종합 판단으로 100점 만점에 맞추세요.",
    "- 점수는 계산 확정값의 강약 표기와 사화 배치를 근거로 매기고, 근거 없이 후하게 주지 마세요.",
    "- sections 는 빈 객체 그대로 두세요.",
    "- 한자를 쓰지 마세요. 궁 이름과 별 이름은 한글로만 적습니다.",
  ].filter(Boolean).join("\n");
}

// 전 섹션을 한 프롬프트에 담은 형태. 병렬 생성 이전의 계약(근거 규칙·분야별 분석 규칙·근거 섹션 키가
// 하나의 프롬프트 안에 모두 있어야 한다)을 그대로 유지하며, verify:analysis-basis-contract 가 이 함수를 본다.
function buildFirstPrompt(input, chart) {
  const allSections = SECTION_GROUP_SPECS.flatMap((group) => group.sections);
  return buildSectionGroupPrompt(input, chart, {
    id: "__all__",
    sections: allSections,
    targetChars: MIN_INITIAL_CONSULTATION_BODY_CHARS,
    focus: "명반 전체 — 읽는 순서와 근거부터 본질·성취·인연·마무리까지",
  });
}

function cleanForbiddenResult(text) {
  return koreanizeExpertTerms(clean(text))
    .replace(/\bAI\b/gi, "상담")
    .replace(/PDF/gi, "상담")
    .replace(/챕터/g, "흐름")
    .replace(/chapter/gi, "흐름")
    .replace(/\bprogress\b/gi, "흐름")
    .replace(/\bjob\b/gi, "상담")
    .replace(/프롬프트/g, "질문")
    .replace(SYSTEM_INSTRUCTION_TERM_PATTERN, "상담 흐름");
}

function bodyCharRangeProblem(bodyChars, minBodyChars, maxBodyChars) {
  if (minBodyChars && bodyChars < minBodyChars) return "short";
  if (maxBodyChars && bodyChars > maxBodyChars) return "long";
  return "";
}

async function generateConsultationText(env, prompt, options = {}) {
  const logContext = options.logContext || {};
  logZiweiAi("Provider Selected", {
    ...logContext,
    ...getProviderDiagnostics(env),
  });
  // 자미두수 상담(자유질문 포함) → 캐시 키가 프롬프트 전체(질문 포함)로 잡혀 동일 입력만 히트.
  // 재제출/더블클릭 dedup + 결정적 재열람.
  // 🔴 keyExtra 는 생성 방식을 바꿀 때마다 올린다. v1 시절의 짧은 결과가 30일 TTL 캐시에 남아 있어
  //    그대로 두면 병렬 생성으로 바꿔도 옛 결과가 계속 히트해 변경이 통째로 무효가 된다.
  //    그룹 병렬 생성은 그룹마다 다른 프롬프트를 쓰므로 keyExtra 에 그룹 id 까지 실어 서로 섞이지 않게 한다.
  //    v3(2026-08-01): 섹션별 목표 배분 + JSON 파손 복구 이전에 v2 로 캐시된 결과는 목표의 66% 분량이라
  //    같은 입력에서 30일간 그대로 히트한다. 프롬프트가 바뀌어 키가 달라지는 그룹도 있지만, 파싱 실패로
  //    0자였던 그룹은 프롬프트가 같아 옛 결과를 그대로 집는다 — 버전을 올려 일괄로 끊는다.
  const ziweiLlmCache = {
    store: createLlmCacheStore(env),
    deterministic: true,
    ttlSeconds: 30 * 24 * 60 * 60,
    // v4(2026-08-19): essence 그룹에 personality_profile 섹션을 추가하고 공유 헤더에 성향 Context를
    // 삽입했다. v3 캐시는 옛 섹션 구성으로 남아 있어 그대로 두면 30일간 새 구조 없이 히트한다.
    keyExtra: `ziwei-ai-v5${options.cacheKeyExtra ? `-${options.cacheKeyExtra}` : ""}`,
  };
  // 초기 상담은 대형 구조화 JSON이라 JSON 모드(responseMimeType) + 잘림 반응형 재시도로
  // 첫 생성이 잘리지 않게 보장한다. follow-up 등 프로즈 응답은 기존 단발 호출을 유지한다.
  const baseMaxOutputTokens = options.maxOutputTokens || 7000;
  // PREMIUM_GEMINI_TIMEOUT_MS(운영 45s)를 || 체인에 넣으면 큰 기본값이 죽는다(45s 단락 함정).
  // 이 라우트는 동기 생성이라(아래 handleStart 참고) 엣지가 100초에 요청을 끊는다. 구 240s는 그 한계의
  // 2.4배여서, 오래 걸리는 생성은 라우트가 실패를 판정하기도 전에 잘려 나갔다 — 생성 실패 기록도
  // 선차감 접근권 복원도 실행되지 못한 채 사용자만 정체불명의 오류를 봤다.
  // clamp를 걸면 라우트가 먼저 타임아웃을 판정해, 짧아진 결과라도 아래 degrade 경로로 반드시 전달한다.
  // 초기 상담의 그룹 호출은 이보다 더 짧은 상한을 넘겨받는다(SECTION_GROUP_TIMEOUT_MS) —
  // callGeminiJsonWithRetry 가 잘림 재시도를 하므로 한 그룹이 timeout×attempts 를 쓸 수 있기 때문이다.
  const ziweiTimeoutMs = clampSyncLlmTimeoutMs(Number(options.timeoutMs) || Number(env?.ZIWEI_AI_TIMEOUT_MS) || 240000);
  const ziweiCallOptions = {
    systemPrompt: await resolveSystemPrompt(env, options.locale),
    taskType: "fortune",
    // 호출부가 CMS 오버라이드(클램프 후)를 넘기면 그 값을 쓴다. follow-up 처럼 안 넘기면 기본값.
    temperature: options.temperature ?? 0.72,
    timeoutMs: ziweiTimeoutMs,
    cache: ziweiLlmCache,
  };
  const ai = options.responseMimeType
    ? await callGeminiJsonWithRetry(env, prompt, {
        ...ziweiCallOptions,
        ...(options.attempts ? { attempts: options.attempts } : {}),
        baseTokens: baseMaxOutputTokens,
        capTokens: Math.round(baseMaxOutputTokens * 1.3),
        responseMimeType: options.responseMimeType,
        responseSchema: options.responseSchema,
        // 폴백 허용(폴백 JSON 은 structured-consultation 이 정화). 너무 짧으면 실패로 돌린다.
        // 관례는 그 호출의 최소 분량 × 0.4 — 그룹 호출은 그룹 목표 기준으로 넘겨받는다.
        fallbackMinChars: Number(options.fallbackMinChars) || 2000,
      })
    : await callGeminiText(env, prompt, { ...ziweiCallOptions, maxOutputTokens: baseMaxOutputTokens });
  const provider = clean(ai?.provider || ai?.model || "gemini");
  const isMock = (/mock/i.test(provider) || ai?.isMock === true) && !isStagingLlmMockEnabled(env);
  let text = clean(ai?.text);
  if (!isCompleteLlmResponse(ai) || isMock || text.length < (options.minLength || 180)) {
    const error = new Error(clean(ai?.message || ai?.error || "LLM generation failed."));
    error.code = isMock ? "MOCK_PROVIDER_BLOCKED" : "LLM_GENERATION_FAILED";
    throw error;
  }
  const minBodyChars = Number(options.minBodyChars || 0);
  const maxBodyChars = Number(options.maxBodyChars || 0);
  // 경량 보장 계약의 통과 하한. 기본 400자는 follow-up 처럼 짧은 응답을 위한 값이다.
  // 초기 상담은 ₩30,000 상품이라 이 하한을 그대로 두면 목표의 2%짜리 결과가 정상 결제로 배달된다 —
  // 호출부(generateInitialConsultation)가 목표 분량에 비례한 값을 명시적으로 넘긴다.
  const renderableMinChars = Number(options.renderableMinChars) || 400;
  // 분량 미달을 한 번 더 부르는 "range repair"는 없앴다. 이 함수는 초기 상담에서 그룹 단위로 불리는데,
  // 그룹 안에서 추가 호출을 하면 한 그룹이 timeout×attempts + repair 를 써 엣지 100초를 넘긴다.
  // 분량 보강은 상위(generateInitialConsultation)가 미달 그룹만 골라 다시 부르는 쪽으로 일원화했다.
  if (!hasForbiddenResult(text)) {
    const cleanText = cleanForbiddenResult(text);
    const finalBodyChars = countStructuredConsultationBodyChars(cleanText);
    const rangeProblem = bodyCharRangeProblem(finalBodyChars, minBodyChars, maxBodyChars);
    if (rangeProblem) {
      // 경량 보장 계약: 목표 분량 범위를 벗어나도 렌더 가능한 상담문이면 버리지 않고 degrade로 전달한다.
      if (hasRenderableLlmText(cleanText, { minChars: renderableMinChars })) {
        return { text: cleanText, provider, model: clean(ai?.model), degraded: true };
      }
      const error = new Error("Generated consultation body is outside required range.");
      error.code = rangeProblem === "short" ? "INSUFFICIENT_RESULT_LENGTH" : "EXCESSIVE_RESULT_LENGTH";
      throw error;
    }
    return { text: cleanText, provider, model: clean(ai?.model) };
  }

  const repair = await callGeminiText(env, [
    "다음 상담 답변에서 개발 또는 제작 과정처럼 들리는 표현을 모두 빼고, 자연스러운 자미두수 상담문으로만 다시 써 주세요.",
    minBodyChars && maxBodyChars ? `sections의 모든 body 합산은 ${Number(minBodyChars).toLocaleString("ko-KR")}자 이상 ${Number(maxBodyChars).toLocaleString("ko-KR")}자 이하로 유지해 주세요.` : "",
    "금지 표현: AI, PDF, 챕터, chapter, job, progress, 프롬프트, 시스템",
    "",
    text,
  ].filter(Boolean).join("\n"), {
    systemPrompt: await resolveSystemPrompt(env, options.locale),
    taskType: "fortune",
    // 금칙어 재작성 웨이브는 본 생성보다 뜨겁지 않아야 한다 — 오버라이드가 낮게 내려와도 그 관계를 지킨다.
    temperature: Math.min(ziweiCallOptions.temperature, 0.58),
    maxOutputTokens: options.maxOutputTokens || INITIAL_CONSULTATION_MAX_OUTPUT_TOKENS,
    // 45,000토큰 재작성은 90s에 잘린다 — 초기 생성과 동일한 상한을 쓴다.
    timeoutMs: ziweiTimeoutMs,
    cache: ziweiLlmCache,
  });
  const repaired = clean(repair?.text);
  const finalText = cleanForbiddenResult(repair?.ok && repaired.length >= 120 ? repaired : text);
  const finalBodyChars = countStructuredConsultationBodyChars(finalText);
  const finalRangeProblem = bodyCharRangeProblem(finalBodyChars, minBodyChars, maxBodyChars);
  if (finalRangeProblem) {
    // 경량 보장 계약: 수선 후에도 분량 범위를 벗어나나, 렌더 가능한 상담문이면 degrade로 전달한다.
    if (hasRenderableLlmText(finalText, { minChars: renderableMinChars })) {
      return {
        text: finalText,
        provider: clean(repair?.provider || provider),
        model: clean(repair?.model || ai?.model),
        degraded: true,
      };
    }
    const error = new Error("Generated consultation body is outside required range.");
    error.code = finalRangeProblem === "short" ? "INSUFFICIENT_RESULT_LENGTH" : "EXCESSIVE_RESULT_LENGTH";
    throw error;
  }
  return {
    text: finalText,
    provider: clean(repair?.provider || provider),
    model: clean(repair?.model || ai?.model),
  };
}

function parseSectionsFromGroupText(text) {
  const parsed = parseStructuredConsultationResult(text);
  return parsed?.sections && typeof parsed.sections === "object" ? parsed.sections : {};
}

function parseMetaFromText(text) {
  const jsonText = extractJsonObjectText(text);
  if (!jsonText) return null;
  try {
    const parsed = JSON.parse(jsonText);
    return parsed?.meta && typeof parsed.meta === "object" ? parsed.meta : null;
  } catch {
    return null;
  }
}

function countSectionChars(sections, keys) {
  return keys.reduce((sum, key) => sum + clean(sections?.[key]?.body).length, 0);
}

// 분량 계약(20,700자)만 보면 같은 문장을 두 섹션에 그대로 옮겨 적어도 통과한다. ₩30,000 을 낸
// 사용자가 실제로 받는 내용은 그만큼 줄어든다. 아래 도구는 그 중복을 재생성으로 되돌리는 데만 쓴다 —
// 🔴 배달 차단 사유로 승격하지 않는다(생성 실패는 환불·접근권 복원 경로를 태우므로 무게가 다르다).
const CROSS_SECTION_DUPLICATE_MIN_SENTENCE = 60;
const GROUP_DUPLICATE_LIMIT = 2;
const DUPLICATE_DIGEST_MAX = 4;
const DUPLICATE_DIGEST_CHARS = 160;

/** 같은 문장이 서로 다른 섹션 둘 이상에 실린 경우만 센다(한 섹션 안의 반복은 대상이 아니다). */
function collectZiweiCrossSectionDuplicates(sections = {}) {
  const seen = new Map();
  for (const [key, section] of Object.entries(sections || {})) {
    const body = clean(section?.body);
    if (!body) continue;
    const unique = new Set(
      body.split(/(?<=[.!?。！？])\s+/)
        .map((sentence) => sentence.replace(/\s+/g, " ").trim())
        .filter((sentence) => sentence.length >= CROSS_SECTION_DUPLICATE_MIN_SENTENCE),
    );
    for (const sentence of unique) {
      if (!seen.has(sentence)) seen.set(sentence, []);
      seen.get(sentence).push(key);
    }
  }
  return [...seen.entries()]
    .filter(([, keys]) => keys.length >= 2)
    .map(([sentence, keys]) => ({ sentence, keys }));
}

function countGroupDuplicates(duplicates, group) {
  return duplicates.filter((item) => item.keys.some((key) => group.sections.includes(key))).length;
}

/** 재생성 웨이브에만 붙는다 — 1차 병렬 호출은 서로의 결과를 모르므로 붙일 중복이 없다. */
function buildZiweiDuplicateInstruction(duplicates, group) {
  const mine = duplicates
    .filter((item) => item.keys.some((key) => group.sections.includes(key)))
    .slice(0, DUPLICATE_DIGEST_MAX);
  if (!mine.length) return "";
  return [
    "직전 시도는 아래 문장을 다른 섹션에도 그대로 다시 썼습니다. 같은 문장을 재사용하지 말고, 이 묶음에서는 아직 인용하지 않은 별·궁·강약 표기·사화 배치를 근거로 새로 쓰세요.",
    ...mine.map((item) => `  · ${item.sentence.slice(0, DUPLICATE_DIGEST_CHARS)}`),
  ].join("\n");
}

/**
 * 초기 상담 생성 — meta 1회 + 섹션 그룹 5회를 병렬로 부르고 하나의 구조화 JSON으로 병합한다.
 *
 * 왜 병렬인가: 이 라우트는 동기 생성이라 LLM 대기가 85초(clampSyncLlmTimeoutMs)로 잘리는데,
 * 목표 분량 20,000자를 단일 호출로 뽑으려면 그 3~4배의 시간이 든다. 시간 예산이 토큰 예산보다
 * 먼저 바닥나 매번 잘리거나 Workers AI 폴백으로 넘어갔고, degrade 경로가 그 짧은 결과를
 * ₩30,000 정상 결제로 배달했다. 그룹당 3,600~4,600자면 40초 안에 완주하므로 폴백을 타지 않는다.
 * 전체 벽시계는 가장 느린 그룹 기준이라 예산 안에 들어온다.
 */
const ZIWEI_GROUP_MAX_ATTEMPTS = 2;
const ziweiSectionBody = sections => Object.values(sections).map(row => String(row?.body || "")).join("\n");
async function generateCheckpointedZiwei(env, { input, chart, logContext, checkpoint, groups = {}, attempts = {}, meta = {}, rawResponses = {}, answerVoice, remedyFacts = "" }) {
  groups = { ...groups }; attempts = { ...attempts }; rawResponses = { ...rawResponses };
  const merge = () => Object.assign({}, ...Object.values(groups));
  let sections = merge();
  const grounding = enforceZiweiChartFacts(JSON.stringify({ meta: {}, sections }), chart);
  const repairIds = []; // Chart facts are corrected locally; no paid rewrite for minor discrepancies.
  const valid = (group, value) => Object.keys(value || {}).some(key => group.sections.includes(key)
    && typeof value[key]?.body === 'string' && countPaidReportBodyChars(value[key].body) >= 40)
    && !hasRepeatedReportPassage(ziweiSectionBody(value)) && !collectZiweiCrossSectionDuplicates(value).length;
  // A group under minChars gets one length repair within its attempts; after that it is delivered as is
  // (ai-and-db.md: length shortfall is never fatal). R6 2026-10-10 shipped short groups without one.
  const accepted = group => valid(group, groups[group.id])
    && (countPaidReportBodyChars(ziweiSectionBody(groups[group.id])) >= group.minChars
      || Boolean(attempts[`${group.id}:lengthRepair`]) || Number(attempts[group.id] || 0) >= ZIWEI_GROUP_MAX_ATTEMPTS);
  const group = SECTION_GROUP_SPECS.find(row => !accepted(row) || repairIds.includes(row.id));
  if (group) {
    if (Number(attempts[group.id] || 0) >= ZIWEI_GROUP_MAX_ATTEMPTS) {
      const error = new Error("필수 분량과 계산 근거를 갖춘 결과를 완성하지 못했습니다.");
      error.code = "REPORT_QUALITY_FAILED"; throw error;
    }
    const repairing = valid(group, groups[group.id]);
    if (repairing && !repairIds.includes(group.id)) attempts[`${group.id}:lengthRepair`] = 1;
    attempts[group.id] = Number(attempts[group.id] || 0) + 1;
    await checkpoint({ groups, attempts, meta, rawResponses }); // Reserve before the provider; a lost response consumes this attempt.
    const config = await cmsPromptModelConfig(env, "ziwei-ai", { minTokens: tokensRequiredForChars(MIN_INITIAL_CONSULTATION_BODY_CHARS), maxTokens: INITIAL_CONSULTATION_MAX_OUTPUT_TOKENS });
    // 직전 시도가 MAX_TOKENS 로 잘렸으면 같은 예산 재시도는 또 잘려 환불된다 — 재시도만 2배(≤32768). 기본 예산(원가 예약)은 그대로.
    const groupTokens = attempts[`${group.id}:truncated`] ? Math.max(SECTION_GROUP_TARGET_TOKENS, Math.min(32768, SECTION_GROUP_TARGET_TOKENS * 2)) : SECTION_GROUP_TARGET_TOKENS;
    let generated;
    try {
      const systemPrompt = await resolveSystemPrompt(env, input.locale, answerVoice);
      generated = await callGeminiJsonWithRetry(env, ziweiPromptWithinRemedyBudget(systemPrompt, (remedy) => [
        buildSectionGroupPrompt(input, chart, group, null, { remedyFacts: remedy }),
        `제목과 공백을 제외한 본문 목표 ${group.targetChars}자, 최소 ${group.minChars}자. 각 필수 섹션을 빠짐없이 작성하세요.`,
        ...(repairIds.includes(group.id) ? describeZiweiGroundingIssues(grounding.issues, chart) : []),
        ...(repairing ? [`직전 본문은 공백 제외 ${countPaidReportBodyChars(ziweiSectionBody(groups[group.id]))}자입니다. 같은 문장 반복 없이 계산 근거와 행동 조언을 보강해 완결된 JSON으로 다시 작성하세요.`] : []),
      ].join("\n"), remedyFacts), {
        systemPrompt, taskType: "fortune", responseMimeType: "application/json",
        responseSchema: jsonSchemaFromExample({ sections: buildSectionSchemaFor(group.sections) }),
        temperature: config.temperature ?? 0.72, attempts: 1, timeoutMs: ggulNativeTimeoutMs(env?.ZIWEI_AI_TIMEOUT_MS, 45000),
        baseTokens: Math.max(groupTokens, Math.floor(Number(config.maxOutputTokens || INITIAL_CONSULTATION_MAX_OUTPUT_TOKENS) / SECTION_GROUP_SPECS.length)),
        capTokens: groupTokens, fallbackToWorkersAI: false,
        cache: { store: createLlmCacheStore(env), deterministic: true, keyExtra: `ziwei-delivery-v1-${group.id}`, skipRead: attempts[group.id] > 1 },
        logContext: { ...logContext, sectionGroup: group.id },
      });
    } catch (error) {
      logZiweiAi("Group interrupted", { sectionGroup: group.id, code: error?.code }, "warn");
    }
    const mockBlocked = (generated?.isMock === true || /mock/i.test(generated?.provider || "")) && !isStagingLlmMockEnabled(env);
    rawResponses[group.id] = generated?.rawText || generated?.text || '';
    if (generated?.truncated) attempts[`${group.id}:truncated`] = 1;
    await checkpoint({ groups, attempts, meta, rawResponses });
    const parsed = generated?.ok && !mockBlocked ? (salvageTruncatedJsonObject(generated.text)?.sections || parseSectionsFromGroupText(generated.text)) : {};
    const source = Object.fromEntries(group.sections.filter(key => typeof parsed[key]?.body === "string").map(key => [key, { ...parsed[key], title: clean(parsed[key].title) || key, body: normalizeNarrativeBody(parsed[key].body) }]));
    const next = trimPaidReportSections(source, Math.ceil(group.targetChars * SECTION_GROUP_MAX_OVER_TARGET));
    const candidate = { ...sections, ...next };
    const candidateIssues = enforceZiweiChartFacts(JSON.stringify({ meta, sections: candidate }), chart).issues;
    const candidateRepairIds = resolveGroundingRetryGroupIds(candidateIssues);
    const priorIssueCodes = new Set(grounding.issues.map(issue => issue.split(":")[0]));
    const candidateValid = valid(group, source) && valid(group, next)
      && (!repairing || !candidateIssues.some(issue => !priorIssueCodes.has(issue.split(":")[0])))
      && !hasRepeatedReportPassage(ziweiSectionBody({ ...sections, ...source }))
      && !hasRepeatedReportPassage(ziweiSectionBody(candidate))
      && !collectZiweiCrossSectionDuplicates(candidate).length;
    // A grounding repair must fix its own issues; otherwise retain the saved draft.
    const groundingImproved = repairIds.includes(group.id)
      && !candidateRepairIds.includes(group.id);
    if (candidateValid && (!repairing || groundingImproved
      || (!repairIds.includes(group.id) && countPaidReportBodyChars(ziweiSectionBody(next)) > countPaidReportBodyChars(ziweiSectionBody(groups[group.id]))))) {
      groups[group.id] = next;
      await checkpoint({ groups, attempts, meta, rawResponses });
      sections = merge();
    }
    if (!valid(group, groups[group.id]) && attempts[group.id] >= ZIWEI_GROUP_MAX_ATTEMPTS) {
      const error = new Error("해당 챕터의 품질 검사를 통과하지 못했습니다."); error.code = "REPORT_QUALITY_FAILED"; throw error;
    }
  }
  // Optional introduction gets its own request after all body groups are saved.
  // Reserve it before calling so a lost response cannot purchase it again.
  if (!group && !Object.keys(meta).length && !attempts.meta) {
    attempts.meta = 1;
    await checkpoint({ groups, attempts, meta, rawResponses });
    const generated = await callGeminiJsonWithRetry(env, buildMetaPrompt(input, chart), {
      systemPrompt: await resolveSystemPrompt(env, input.locale, answerVoice), attempts: 1, timeoutMs: ggulNativeTimeoutMs(env?.ZIWEI_AI_TIMEOUT_MS, 45000),
      baseTokens: 2600, capTokens: 2600, fallbackToWorkersAI: false,
      responseMimeType: "application/json", responseSchema: jsonSchemaFromExample({ meta: buildMetaOutputExample(input).meta }), logContext: { ...logContext, sectionGroup: "meta" },
    }).catch(() => null); // Optional meta failure keeps the saved body deliverable.
    if (generated?.ok) meta = parseMetaFromText(generated.text) || meta;
    await checkpoint({ groups, attempts, meta, rawResponses });
  }
  const metaPending = !Object.keys(meta).length && !attempts.meta;
  const checked = enforceZiweiChartFacts(JSON.stringify({ meta, sections }), chart);
  const text = applyZiweiHanjaToStructuredText(cleanForbiddenResult(checked.text));
  const chars = countPaidReportBodyChars(ziweiSectionBody(parseSectionsFromGroupText(text)));
  // 분량 초과로 막지 않는다 — 그룹마다 문장 경계에서 이미 잘랐고, 여기서 막으면 결제본이 partial 에 영영 묶인다.
  return { text, complete: !metaPending && SECTION_GROUP_SPECS.every(accepted), meta: { groups, attempts, reportMeta: meta, bodyChars: chars } };
}

// ───────── 판 2 (llmMeta.groupPlanVersion = 2, 새 상담만) ─────────
// 판 1과 다른 점: 첫 묶음이 본성·공감과 질문의 답을 맡고 질문 원문은 그 묶음만 받는다(P5),
// 시도를 다 쓴 묶음은 환불 대신 반복을 걷어 내 배달한다(P1, 본문이 하나도 없을 때만 실패),
// 메타 소개는 2회까지 부르고 그래도 없으면 결정적 소개를 쓴다(P2), 말투 이탈·질문 재인용은 1회 힌트 수리한다(P4).
const ZIWEI_V2_PLAN = Object.freeze({ specs: ZIWEI_V2_GROUP_SPECS, rules: ZIWEI_V2_SECTION_RULES });
const ZIWEI_META_MAX_ATTEMPTS = 2;

function ziweiGroupSectionsFromText(group, text) {
  if (!text) return {};
  const parsed = salvageTruncatedJsonObject(text)?.sections || parseSectionsFromGroupText(text);
  const source = Object.fromEntries(group.sections.filter(key => typeof parsed?.[key]?.body === "string").map(key => [key, { ...parsed[key], title: clean(parsed[key].title) || key, body: normalizeNarrativeBody(parsed[key].body) }]));
  return { source, next: trimPaidReportSections(source, Math.ceil(group.targetChars * SECTION_GROUP_MAX_OVER_TARGET)) };
}

// 다 쓴 상담에 성향이 빠졌으면 저장한 문장을 그 대목 첫머리에 더한다. 모든 검사 뒤에 부르고, 실패하면 원문 그대로 낸다.
function supplementZiweiTraits(sections, traitPack) {
  try {
    const rows = ZIWEI_V2_GROUP_SPECS.map((spec) => ({ id: spec.id, text: ziweiSectionBody(Object.fromEntries(spec.sections.filter((key) => sections[key]).map((key) => [key, sections[key]]))) }));
    const next = { ...sections };
    for (const [id, extra] of Object.entries(traitAdditions(traitPack, rows))) {
      const key = ZIWEI_TRAIT_CARRIER[id];
      if (typeof next[key]?.body === "string") next[key] = { ...next[key], body: withOpeningTrait(next[key].body, extra) };
    }
    return next;
  } catch {
    return sections;
  }
}

async function generateCheckpointedZiweiV2(env, { input, chart, logContext, checkpoint, groups = {}, attempts = {}, meta = {}, rawResponses = {}, answerVoice, remedyFacts = "", traitPack = null }) {
  groups = { ...groups }; attempts = { ...attempts }; rawResponses = { ...rawResponses };
  const specs = ZIWEI_V2_GROUP_SPECS;
  const question = clean(input.userQuestion);
  const merge = () => Object.assign({}, ...specs.map(row => groups[row.id] || {}));
  const priorFor = id => ziweiSectionBody(Object.assign({}, ...specs.filter(row => row.id !== id).map(row => groups[row.id] || {})));
  const chars = value => countPaidReportBodyChars(ziweiSectionBody(value || {}));
  const valid = (group, value) => Object.keys(value || {}).some(key => group.sections.includes(key)
    && typeof value[key]?.body === 'string' && countPaidReportBodyChars(value[key].body) >= 40)
    && !hasRepeatedReportPassage(ziweiSectionBody(value)) && !collectZiweiCrossSectionDuplicates(value).length;
  const soft = (group, value) => detectZiweiSoftIssues(value, { questionOwner: group.questionOwner === true, question });
  const missingSections = group => group.sections.filter(key => typeof groups[group.id]?.[key]?.body !== 'string'
    || countPaidReportBodyChars(groups[group.id][key].body) < 40);
  const needsEmptyRescue = group => Number(attempts[group.id] || 0) >= ZIWEI_GROUP_MAX_ATTEMPTS
    && !attempts[`${group.id}:emptyRescue`] && missingSections(group).length > 0;
  const settled = group => Boolean(attempts[`${group.id}:salvaged`] || attempts[`${group.id}:skipped`]);
  const exhausted = group => Number(attempts[group.id] || 0) >= ZIWEI_GROUP_MAX_ATTEMPTS;
  const accepted = group => !needsEmptyRescue(group) && (settled(group) || (valid(group, groups[group.id])
    && (exhausted(group) || (chars(groups[group.id]) >= group.minChars && !soft(group, groups[group.id]).length))));
  // 시도를 다 쓰고도 쓸 수 없는 묶음: 저장본과 마지막 응답 중 반복을 걷어 낸 뒤 더 긴 쪽을 배달한다.
  const salvage = async group => {
    const prior = priorFor(group.id);
    const drafts = [groups[group.id], ziweiGroupSectionsFromText(group, rawResponses[group.id]).next].filter(Boolean)
      .map(draft => salvageZiweiGroup(draft, group.sections, prior)).sort((a, b) => chars(b) - chars(a));
    if (drafts[0] && Object.keys(drafts[0]).length) { groups[group.id] = drafts[0]; attempts[`${group.id}:salvaged`] = 1; }
    else { delete groups[group.id]; attempts[`${group.id}:skipped`] = 1; }
    logZiweiAi("Group salvaged", { ...logContext, sectionGroup: group.id, skipped: Boolean(attempts[`${group.id}:skipped`]), bodyChars: chars(groups[group.id]) }, "warn");
    await checkpoint({ groups, attempts, meta, rawResponses });
  };
  let group = specs.find(row => !accepted(row));
  while (group && exhausted(group) && !needsEmptyRescue(group)) { await salvage(group); group = specs.find(row => !accepted(row)); }
  if (group) {
    const emptyRescue = needsEmptyRescue(group);
    const generationGroup = emptyRescue ? { ...group, sections: missingSections(group) } : group;
    const saved = groups[group.id];
    const savedValid = valid(group, saved);
    const lengthShort = savedValid && chars(saved) < group.minChars;
    const savedSoft = savedValid && !lengthShort ? soft(group, saved) : [];
    if (lengthShort) attempts[`${group.id}:lengthRepair`] = 1;
    if (savedSoft.length) attempts[`${group.id}:softRepair`] = 1;
    if (emptyRescue) attempts[`${group.id}:emptyRescue`] = 1;
    else attempts[group.id] = Number(attempts[group.id] || 0) + 1;
    await checkpoint({ groups, attempts, meta, rawResponses }); // Reserve before the provider; a lost response consumes this attempt.
    const config = await cmsPromptModelConfig(env, "ziwei-ai", { minTokens: tokensRequiredForChars(MIN_INITIAL_CONSULTATION_BODY_CHARS), maxTokens: INITIAL_CONSULTATION_MAX_OUTPUT_TOKENS });
    const groupTokens = attempts[`${group.id}:truncated`] ? Math.max(SECTION_GROUP_TARGET_TOKENS, Math.min(32768, SECTION_GROUP_TARGET_TOKENS * 2)) : SECTION_GROUP_TARGET_TOKENS;
    const duplicates = collectZiweiCrossSectionDuplicates({ ...merge(), ...(ziweiGroupSectionsFromText(group, rawResponses[group.id]).next || {}) });
    let generated;
    try {
      const systemPrompt = await resolveSystemPrompt(env, input.locale, answerVoice);
      generated = await callGeminiJsonWithRetry(env, traitPromptWithinBudget(systemPrompt, (traitLevel) => ziweiPromptWithinRemedyBudget(systemPrompt, (remedy) => [
        buildSectionGroupPrompt(input, chart, generationGroup, ZIWEI_V2_PLAN, { remedyFacts: remedy, traitPack, traitLevel }),
        `제목과 공백을 제외한 본문 목표 ${group.targetChars}자, 최소 ${group.minChars}자. 각 필수 섹션을 빠짐없이 작성하세요.`,
        ...(lengthShort ? [`직전 본문은 공백 제외 ${chars(saved)}자입니다. 같은 문장 반복 없이 계산 근거와 행동 조언을 보강해 완결된 JSON으로 다시 작성하세요.`] : []),
        ...(savedSoft.length ? [ziweiSoftIssueHint(savedSoft)] : []),
        ...(!savedValid && attempts[group.id] > 1 ? [buildZiweiDuplicateInstruction(duplicates, group)].filter(Boolean) : []),
      ].join("\n"), remedyFacts)), {
        systemPrompt, taskType: "fortune", responseMimeType: "application/json",
        responseSchema: jsonSchemaFromExample({ sections: buildSectionSchemaFor(generationGroup.sections) }),
        temperature: config.temperature ?? 0.72, attempts: 1, timeoutMs: ggulNativeTimeoutMs(env?.ZIWEI_AI_TIMEOUT_MS, 45000),
        baseTokens: Math.max(groupTokens, Math.floor(Number(config.maxOutputTokens || INITIAL_CONSULTATION_MAX_OUTPUT_TOKENS) / specs.length)),
        capTokens: groupTokens, fallbackToWorkersAI: false,
        cache: { store: createLlmCacheStore(env), deterministic: true, keyExtra: `ziwei-delivery-v2-${group.id}`, skipRead: attempts[group.id] > 1 },
        logContext: { ...logContext, sectionGroup: group.id, groupPlanVersion: ZIWEI_AI_GROUP_PLAN_VERSION },
      });
    } catch (error) {
      logZiweiAi("Group interrupted", { sectionGroup: group.id, code: error?.code }, "warn");
    }
    const mockBlocked = (generated?.isMock === true || /mock/i.test(generated?.provider || "")) && !isStagingLlmMockEnabled(env);
    rawResponses[group.id] = generated?.ok && !mockBlocked ? (generated?.rawText || generated?.text || '') : '';
    if (generated?.truncated) attempts[`${group.id}:truncated`] = 1;
    await checkpoint({ groups, attempts, meta, rawResponses });
    const parsedGroup = ziweiGroupSectionsFromText(generationGroup, rawResponses[group.id]);
    const source = emptyRescue ? { ...(saved || {}), ...(parsedGroup.source || {}) } : (parsedGroup.source || {});
    const next = emptyRescue ? { ...(saved || {}), ...(parsedGroup.next || {}) } : (parsedGroup.next || {});
    const others = Object.assign({}, ...specs.filter(row => row.id !== group.id).map(row => groups[row.id] || {}));
    const candidate = { ...others, ...next };
    const candidateValid = valid(group, source) && valid(group, next)
      && !hasRepeatedReportPassage(ziweiSectionBody(candidate))
      && !collectZiweiCrossSectionDuplicates(candidate).length;
    const priorIssueCodes = new Set(enforceZiweiChartFacts(JSON.stringify({ meta: {}, sections: { ...others, ...(saved || {}) } }), chart).issues.map(issue => issue.split(":")[0]));
    const noNewGrounding = !enforceZiweiChartFacts(JSON.stringify({ meta: {}, sections: candidate }), chart).issues.some(issue => !priorIssueCodes.has(issue.split(":")[0]));
    const softCount = value => soft(group, value).reduce((sum, issue) => sum + issue.sentences.length, 0);
    const better = emptyRescue || !savedValid
      || (lengthShort && noNewGrounding && chars(next) > chars(saved))
      || (savedSoft.length > 0 && noNewGrounding && softCount(next) < softCount(saved) && chars(next) >= chars(saved) * 0.85);
    if (candidateValid && better) {
      groups[group.id] = next;
      await checkpoint({ groups, attempts, meta, rawResponses });
    }
    if (!valid(group, groups[group.id]) && exhausted(group)) await salvage(group);
  }
  const pending = specs.find(row => !accepted(row));
  // 본문이 한 줄도 없을 때만 실패로 넘긴다(환불·복원 경로). 일부 묶음이 비어도 나머지는 배달한다.
  if (!pending && !specs.some(row => Object.keys(groups[row.id] || {}).length)) {
    const error = new Error("필수 분량과 계산 근거를 갖춘 결과를 완성하지 못했습니다."); error.code = "REPORT_QUALITY_FAILED"; throw error;
  }
  // 한 요청에는 공급자 호출이 하나뿐이다: 이번 요청에서 묶음을 불렀으면 메타는 다음 요청으로 넘긴다.
  if (!group && !pending && !Object.keys(meta).length && Number(attempts.meta || 0) < ZIWEI_META_MAX_ATTEMPTS) {
    attempts.meta = Number(attempts.meta || 0) + 1;
    await checkpoint({ groups, attempts, meta, rawResponses });
    const generated = await callGeminiJsonWithRetry(env, buildMetaPrompt(input, chart, { omitQuestion: true }), {
      systemPrompt: await resolveSystemPrompt(env, input.locale, answerVoice), attempts: 1, timeoutMs: ggulNativeTimeoutMs(env?.ZIWEI_AI_TIMEOUT_MS, 45000),
      baseTokens: 2600, capTokens: 2600, fallbackToWorkersAI: false,
      responseMimeType: "application/json", responseSchema: jsonSchemaFromExample({ meta: buildMetaOutputExample(input).meta }), logContext: { ...logContext, sectionGroup: "meta", groupPlanVersion: ZIWEI_AI_GROUP_PLAN_VERSION },
    }).catch(() => null);
    if (generated?.ok) meta = parseMetaFromText(generated.text) || meta;
    if (!Object.keys(meta).length && attempts.meta >= ZIWEI_META_MAX_ATTEMPTS) meta = buildZiweiFallbackMeta(input, chart);
    await checkpoint({ groups, attempts, meta, rawResponses });
  }
  const metaPending = !Object.keys(meta).length;
  const complete = !metaPending && !pending;
  // 시도를 다 쓴 뒤에도 남은 말투 이탈·질문 재인용 문장은 전달본에서만 걷어 낸다(85% 하한).
  const delivered = Object.assign({}, ...specs.map(row => groups[row.id] ? scrubZiweiSoftIssues(groups[row.id], soft(row, groups[row.id])) : {}));
  const checked = enforceZiweiChartFacts(JSON.stringify({ meta, sections: complete ? supplementZiweiTraits(delivered, traitPack) : delivered }), chart);
  const text = applyZiweiHanjaToStructuredText(cleanForbiddenResult(checked.text));
  const bodyChars = countPaidReportBodyChars(ziweiSectionBody(parseSectionsFromGroupText(text)));
  const degradedGroups = specs.filter(settled).map(row => row.id);
  return { text, complete, meta: { groups, attempts, reportMeta: meta, bodyChars, groupPlanVersion: ZIWEI_AI_GROUP_PLAN_VERSION, ...(degradedGroups.length ? { degradedGroups } : {}) } };
}

async function saveZiweiDelivery(filter, fields, resultId) {
  try {
    const written = await ZiweiAiConsultation.findOneAndUpdate(filter, { $set: fields }, { new: true }).lean();
    if (!written) throw resultStorageUnavailable(resultId);
    const confirmed = await ZiweiAiConsultation.findOne({ id: resultId, userId: filter.userId }).lean();
    if (!confirmed || Object.entries(fields).some(([key, value]) => JSON.stringify(confirmed[key]) !== JSON.stringify(value))) throw resultStorageUnavailable(resultId);
    return confirmed;
  } catch { throw resultStorageUnavailable(resultId); }
}

async function generateInitialConsultation(env, { input, chart, logContext = {}, checkpoint, groups, attempts, meta: checkpointMeta, rawResponses, answerVoice, planVersion, remedyFacts = "", traitPack = null }) {
  if (checkpoint && Number(planVersion) === ZIWEI_AI_GROUP_PLAN_VERSION) return generateCheckpointedZiweiV2(env, { input, chart, logContext, checkpoint, groups, attempts, meta: checkpointMeta, rawResponses, answerVoice, remedyFacts, traitPack });
  if (checkpoint) return generateCheckpointedZiwei(env, { input, chart, logContext, checkpoint, groups, attempts, meta: checkpointMeta, rawResponses, answerVoice, remedyFacts });
  const startedAt = Date.now();
  const remainingMs = () => INITIAL_CONSULTATION_DEADLINE_MS - (Date.now() - startedAt);
  const retryTimeoutMs = () => Math.max(18000, Math.min(SECTION_GROUP_TIMEOUT_MS, remainingMs() - 6000));

  // CMS 오버라이드는 이 라우트의 계약 하한과 코드 기본값 사이에서만 움직인다(clampPromptModelConfig 주석).
  // 오버라이드는 총량으로 받고 그룹 몫은 SECTION_GROUP_TARGET_TOKENS 와 같은 방식으로 나눈다 —
  // 관리자가 그룹 수를 알 필요가 없어야 하고, 총량으로 잡아야 20,700자 계약과 직접 대응한다.
  const modelConfig = await cmsPromptModelConfig(env, "ziwei-ai", {
    minTokens: tokensRequiredForChars(MIN_INITIAL_CONSULTATION_BODY_CHARS),
    maxTokens: INITIAL_CONSULTATION_MAX_OUTPUT_TOKENS,
  });
  const groupTargetTokens = modelConfig.maxOutputTokens
    ? Math.floor(modelConfig.maxOutputTokens / SECTION_GROUP_SPECS.length)
    : SECTION_GROUP_TARGET_TOKENS;

  const runGroup = (group, { attempts = SECTION_GROUP_ATTEMPTS, timeoutMs = SECTION_GROUP_TIMEOUT_MS, extraPrompt = "" } = {}) => {
    const basePrompt = buildSectionGroupPrompt(input, chart, group);
    // 재생성은 프롬프트가 달라지므로 캐시 키도 달라진다 — 직전의 짧은 결과를 다시 집지 않는다.
    const prompt = extraPrompt ? `${basePrompt}\n\n${extraPrompt}` : basePrompt;
    const groupMinChars = Math.round(group.targetChars * 0.4);
    return generateConsultationText(env, prompt, {
      minLength: 200,
      maxOutputTokens: groupTargetTokens,
      temperature: modelConfig.temperature,
      responseMimeType: "application/json",
      attempts,
      responseSchema: jsonSchemaFromExample({ sections: buildSectionSchemaFor(group.sections) }),
      timeoutMs,
      fallbackMinChars: groupMinChars,
      renderableMinChars: groupMinChars,
      cacheKeyExtra: group.id,
      locale: input.locale,
      logContext: { ...logContext, sectionGroup: group.id },
    });
  };

  const settled = await Promise.allSettled([
    generateConsultationText(env, buildMetaPrompt(input, chart), {
      minLength: 120,
      // meta 는 점수·표제만 담는 작은 호출이라 총량 오버라이드를 나눠 받지 않는다(온도만 따른다).
      maxOutputTokens: 2600,
      temperature: modelConfig.temperature,
      responseMimeType: "application/json",
      attempts: SECTION_GROUP_ATTEMPTS,
      timeoutMs: SECTION_GROUP_TIMEOUT_MS,
      fallbackMinChars: 200,
      renderableMinChars: 120,
      responseSchema: jsonSchemaFromExample({ meta: buildMetaOutputExample(input).meta }),
      cacheKeyExtra: "meta",
      locale: input.locale,
      logContext: { ...logContext, sectionGroup: "meta" },
    }),
    ...SECTION_GROUP_SPECS.map((group) => runGroup(group)),
  ]);

  const [metaSettled, ...groupSettled] = settled;
  const meta = metaSettled.status === "fulfilled" ? parseMetaFromText(metaSettled.value.text) : null;
  if (metaSettled.status !== "fulfilled") {
    // meta 대부분은 아래 enforceZiweiChartFacts 가 계산 확정값으로 덮어쓴다. 점수만 빠지므로 실패 처리하지 않는다.
    logZiweiAi("Meta Group Failed", { ...logContext, errorMessage: clean(metaSettled.reason?.message || metaSettled.reason, 300) }, "warn");
  }

  const sections = {};
  const providers = new Set();
  const models = new Set();
  const failedGroups = [];
  let degraded = metaSettled.status !== "fulfilled";

  groupSettled.forEach((result, index) => {
    const group = SECTION_GROUP_SPECS[index];
    if (result.status !== "fulfilled") {
      failedGroups.push(group);
      logZiweiAi("Section Group Failed", {
        ...logContext,
        sectionGroup: group.id,
        errorMessage: clean(result.reason?.message || result.reason, 300),
      }, "warn");
      return;
    }
    Object.assign(sections, parseSectionsFromGroupText(result.value.text));
    if (result.value.degraded) degraded = true;
    if (result.value.provider) providers.add(clean(result.value.provider));
    if (result.value.model) models.add(clean(result.value.model));
  });

  // 실패했거나 목표를 크게 밑돈 그룹만 다시 부른다. 전체 재생성이 아니라 그룹 단위라 예산 안에 들어온다.
  // 임계가 낮으면(구 0.6) 목표의 65%짜리 그룹이 그대로 통과해 합계가 MIN 아래로 내려앉는다.
  const shortGroups = SECTION_GROUP_SPECS.filter((group) => (
    !failedGroups.includes(group) && countSectionChars(sections, group.sections) < group.targetChars * SECTION_GROUP_RETRY_RATIO
  ));
  // 🔴 그룹별 비율만 보면 합계를 보장하지 못한다. 목표 합계(24,400)는 MIN(20,000) 대비 여유가 22%뿐이라,
  // 모든 그룹이 임계 바로 위(80%)를 써도 합계는 19,520자로 MIN 아래다. 합계가 모자라면 부족분이 있는
  // 그룹을 부족한 순서로 더 담는다. 재생성은 병렬이라 대상이 늘어도 벽시계는 그대로다.
  const mergedChars = () => SECTION_GROUP_SPECS.reduce((sum, group) => sum + countSectionChars(sections, group.sections), 0);
  if (mergedChars() < MIN_INITIAL_CONSULTATION_BODY_CHARS) {
    const extra = SECTION_GROUP_SPECS
      .filter((group) => !failedGroups.includes(group) && !shortGroups.includes(group))
      .map((group) => ({ group, deficit: group.targetChars - countSectionChars(sections, group.sections) }))
      .filter((item) => item.deficit > 0)
      .sort((a, b) => b.deficit - a.deficit)
      .map((item) => item.group);
    shortGroups.push(...extra);
  }
  // 분량은 채웠지만 다른 섹션의 문장을 그대로 옮겨 적은 그룹도 다시 부른다. 재생성은 병렬이라
  // 대상이 늘어도 벽시계는 그대로다. 한 그룹에 한 건은 우연일 수 있어 2건부터 문다.
  const duplicates = collectZiweiCrossSectionDuplicates(sections);
  const duplicatedGroups = SECTION_GROUP_SPECS.filter((group) => (
    !failedGroups.includes(group) && !shortGroups.includes(group)
    && countGroupDuplicates(duplicates, group) >= GROUP_DUPLICATE_LIMIT
  ));
  const retryTargets = [...failedGroups, ...shortGroups, ...duplicatedGroups];
  if (retryTargets.length && remainingMs() > SECTION_GROUP_RETRY_MIN_BUDGET_MS) {
    const retried = await Promise.allSettled(retryTargets.map((group) => {
      const currentChars = countSectionChars(sections, group.sections);
      const perSection = buildSectionCharTargets(group);
      // duplicatedGroups 는 failed·short 와 서로소다 — 여기 걸린 그룹은 분량이 아니라 중복 때문에 왔다.
      const duplicateOnly = duplicatedGroups.includes(group);
      return runGroup(group, {
        attempts: 1,
        timeoutMs: retryTimeoutMs(),
        extraPrompt: [
          // 얼마나 모자란지 숫자로 알려 준다. "더 촘촘하게" 같은 정성적 지시만으로는 분량이 안 는다.
          // 🔴 목표를 이미 채운 그룹에 "크게 못 미칩니다"를 붙이면 사실이 아닌 지시가 나간다.
          ...(duplicateOnly ? [] : [
            `직전 시도는 이 부분을 ${currentChars.toLocaleString("ko-KR")}자로 썼습니다. 목표 ${Number(group.targetChars).toLocaleString("ko-KR")}자에 크게 못 미칩니다.`,
            "처음부터 다시 쓰되, 아래 섹션별 최소 분량을 반드시 채우세요:",
            ...group.sections.map((key) => `  · ${key}: 최소 ${Number(perSection[key] || 0).toLocaleString("ko-KR")}자`),
            "같은 말을 바꿔 쓰지 말고, 아직 인용하지 않은 별·궁·강약 표기·사화 배치를 새로 끌어와 근거를 더하고 현실의 장면으로 풀어 늘리세요.",
          ]),
          buildZiweiDuplicateInstruction(duplicates, group),
        ].filter(Boolean).join("\n"),
      });
    }));
    retried.forEach((result, index) => {
      if (result.status !== "fulfilled") return;
      const group = retryTargets[index];
      const next = parseSectionsFromGroupText(result.value.text);
      const previousChars = countSectionChars(sections, group.sections);
      const nextChars = countSectionChars(next, group.sections);
      // 중복이 줄었으면 몇 자 짧아도 받는다. 안 그러면 중복 때문에 부른 재생성이 "덜 베꼈지만
      // 조금 짧다"는 이유로 전부 버려져 물결이 헛돈다. 대신 SECTION_GROUP_RETRY_RATIO 아래로는 안 받는다.
      const reducedDuplicates = countGroupDuplicates(collectZiweiCrossSectionDuplicates({ ...sections, ...next }), group)
        < countGroupDuplicates(duplicates, group);
      // 재생성이 더 길 때만 교체한다 — 더 짧아진 결과로 기존 본문을 덮어쓰지 않는다.
      if (nextChars > previousChars || (reducedDuplicates && nextChars >= previousChars * SECTION_GROUP_RETRY_RATIO)) {
        Object.assign(sections, next);
        if (result.value.provider) providers.add(clean(result.value.provider));
      }
    });
  } else if (retryTargets.length) {
    logZiweiAi("Section Group Retry Skipped", {
      ...logContext,
      remainingMs: remainingMs(),
      groups: retryTargets.map((group) => group.id),
    }, "warn");
    degraded = true;
  }

  let grounding = enforceZiweiChartFacts(JSON.stringify({ meta: meta || {}, sections }, null, 2), chart);
  // 근거 미달을 고칠 수 있는 그룹만 다시 부른다(상담 전체 재생성이 아니다).
  // 🔴 예전에는 이슈 종류와 무관하게 essence 만 다시 불렀다. 삼방사정·명암 이슈는 flow 그룹
  //    (triad_axis·twelve_palaces) 의 몫이라, 매핑 없이 새 이슈를 넣으면 영영 안 고쳐진 채
  //    Grounding Residual 경고만 쌓인다. GROUNDING_ISSUE_SECTION_GROUP 이 그 매핑이다.
  for (const groupId of resolveGroundingRetryGroupIds(grounding.issues)) {
    if (!grounding.issues.length || remainingMs() <= SECTION_GROUP_RETRY_MIN_BUDGET_MS) break;
    const targetGroup = SECTION_GROUP_SPECS.find((group) => group.id === groupId);
    if (!targetGroup) continue;
    logZiweiAi("Grounding Retry", { ...logContext, issues: grounding.issues, sectionGroup: targetGroup.id }, "warn");
    try {
      const regenerated = await runGroup(targetGroup, {
        attempts: 1,
        timeoutMs: retryTimeoutMs(),
        extraPrompt: [
          "직전 답변이 아래 근거 기준을 지키지 못해 반려되었다. 전부 지켜 처음부터 다시 작성하라:",
          ...describeZiweiGroundingIssues(grounding.issues, chart),
        ].join("\n"),
      });
      const next = parseSectionsFromGroupText(regenerated.text);
      if (Object.keys(next).length) {
        Object.assign(sections, next);
        grounding = enforceZiweiChartFacts(JSON.stringify({ meta: meta || {}, sections }, null, 2), chart);
      }
    } catch (retryError) {
      logZiweiAi("Grounding Retry Failed", { ...logContext, sectionGroup: targetGroup.id, errorMessage: clean(retryError?.message || retryError, 300) }, "warn");
    }
  }
  // meta 는 서버 확정값으로 덮어썼으므로, 본문 인용이 여전히 부족해도 실패 처리하지 않고 경고만 남긴다.
  if (grounding.issues.length) logZiweiAi("Grounding Residual", { ...logContext, issues: grounding.issues }, "warn");

  // 한자는 여기서 서버가 붙인다(worker/lib/ziwei-hanja.js). 모델이 남긴 빈 괄호도 함께 사라진다.
  const finalText = applyZiweiHanjaToStructuredText(cleanForbiddenResult(grounding.text));
  const finalBodyChars = countStructuredConsultationBodyChars(finalText);
  const rangeProblem = bodyCharRangeProblem(finalBodyChars, MIN_INITIAL_CONSULTATION_BODY_CHARS, MAX_INITIAL_CONSULTATION_BODY_CHARS);
  // 경량 보장 계약의 하한. 구 400자는 ₩30,000 상품에 비해 터무니없이 낮아, 목표의 2%짜리 결과도
  // 정상 결제로 배달됐다. 목표의 55% 아래면 실패로 돌려 기존 환불·접근권 복원 경로를 그대로 타게 한다.
  const minDeliverableChars = Math.round(MIN_INITIAL_CONSULTATION_BODY_CHARS * 0.55);

  // 재생성해도 계속 베끼는 모델이라면 여기 남는다. 배달은 그대로 하고 사유만 관측한다.
  const remainingDuplicates = collectZiweiCrossSectionDuplicates(sections);

  logZiweiAi("Section Groups Merged", {
    ...logContext,
    bodyChars: finalBodyChars,
    elapsedMs: Date.now() - startedAt,
    failedGroups: failedGroups.map((group) => group.id),
    retriedGroups: retryTargets.map((group) => group.id),
    duplicateGroups: SECTION_GROUP_SPECS
      .filter((group) => countGroupDuplicates(remainingDuplicates, group) >= GROUP_DUPLICATE_LIMIT)
      .map((group) => group.id),
  });

  if (finalBodyChars < minDeliverableChars) {
    const error = new Error(`Generated consultation body is too short (${finalBodyChars} chars, need ${minDeliverableChars}).`);
    error.code = "INSUFFICIENT_RESULT_LENGTH";
    throw error;
  }

  return {
    text: finalText,
    provider: Array.from(providers).filter(Boolean).join(",") || "gemini",
    model: Array.from(models).filter(Boolean).join(","),
    degraded: degraded || rangeProblem === "short",
  };
}

async function restorePrepaidAccessOnFailure({ userId, access = {}, idempotencyKey = "", pricing = getPricing(), error = null }) {
  if (!access?.prepaid) return false;
  const evidenceType = clean(access.evidenceType, 80);
  const evidenceId = clean(access.evidenceId || access.paymentId, 160);
  const failureMessage = clean(error?.message || error || "service execution failed", 500);
  const now = new Date();
  // 결제 화면 pass-check 가 미리 차감한 이용권은 같은 (기능, requestId) 의 사용 증빙으로 한도를 되돌린다.
  const refundPass = async () => (await refundPassUseEvidence({ userId, featureKey: FEATURE_KEY, requestId: idempotencyKey,
    refundId: `ziwei-ai:${idempotencyKey}` }))?.refunded === true;

  try {
    if (evidenceType === "pass") return await refundPass();
    if (evidenceType === "coin" && mongoose.Types.ObjectId.isValid(evidenceId)) {
      const history = await PointHistory.findOne({
        _id: evidenceId,
        userId,
        kind: "deduct",
        featureKey: FEATURE_KEY,
        "metadata.refundedForServiceExecution": { $ne: true },
      }).lean();
      if (!history) return false;
      // 이용권 사용 증빙(delta 0)은 코인 차감이 아니다 — 코인으로 환급하지 않고 이용권 한도를 되돌린다.
      if (!Number(history.delta || 0) && ["PASS", "FAMILY"].includes(String(history.metadata?.accessMethod || "").toUpperCase())) return await refundPass();

      const refundCoins = Math.max(0, Math.floor(Math.abs(Number(history.delta || access.amount || pricing.coinPrice || 0))));
      if (!refundCoins) return false;

      const marked = await PointHistory.updateOne(
        { _id: history._id, userId, "metadata.refundedForServiceExecution": { $ne: true } },
        {
          $set: {
            "metadata.refundedForServiceExecution": true,
            "metadata.serviceExecutionRefundedAt": now,
            "metadata.serviceExecutionFailureMessage": failureMessage,
          },
        },
      );
      if (!marked.modifiedCount) return false;

      const purchaseId = clean(access.purchaseId || history?.metadata?.purchaseId || history?.metadata?.idempotencyKey || idempotencyKey, 180);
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
          refundedForServiceExecution: true,
          originalPointHistoryId: clean(history._id, 160),
          idempotencyKey,
          purchaseId,
          failureMessage,
        },
      }).catch(() => {});
      return true;
    }

    if (evidenceType === "monthly_credit") {
      const ledgerQuery = mongoose.Types.ObjectId.isValid(evidenceId)
        ? { _id: evidenceId }
        : { sourceId: access.purchaseId || idempotencyKey };
      const ledger = await MonthlyCreditLedger.findOne({
        ...ledgerQuery,
        userId,
        type: "MONTHLY_CREDIT_SPEND",
        serviceKey: { $in: [FEATURE_KEY, SERVICE_KEY] },
        "metadata.refundedForServiceExecution": { $ne: true },
      }).lean();
      if (!ledger) return false;

      const refundCredit = Math.max(0, Math.floor(Number(ledger.amount || access.amount || pricing.membershipCreditCost || 0)));
      if (!refundCredit) return false;

      const marked = await MonthlyCreditLedger.updateOne(
        { _id: ledger._id, userId, "metadata.refundedForServiceExecution": { $ne: true } },
        {
          $set: {
            "metadata.refundedForServiceExecution": true,
            // 키 해제 계약 표식 — billing.js 의 readIdempotentSpendResult 는 이 표식만 배제하고,
            // releaseRefundedSpendSourceId 도 이것으로만 환불 원장을 골라 sourceId 를 비운다. 없으면
            // 재구매가 "이미 결제됨"으로 replay 돼 재차감 없이 통과하는데, 증빙 정본
            // (moonstone-spend-proof.js)은 환불분을 배제하므로 생성이 402 로 막힌다.
            "metadata.refundedForUnlockFailure": true,
            "metadata.serviceExecutionRefundedAt": now,
            "metadata.serviceExecutionFailureMessage": failureMessage,
          },
        },
      );
      if (!marked.modifiedCount) return false;

      const purchaseId = clean(access.purchaseId || ledger.sourceId || idempotencyKey, 180);
      // 복원분은 신규 30일 lot으로 재적립(lotId=원장 id로 멱등). recentConsumeRequestIds도 정리.
      // 원장 환불 표지는 이미 붙었으므로 여기서 실패하면 다시 시도로 되살릴 수 없다 — 삼키지 않고 경보를 남긴다.
      await restoreMonthlyCreditLot({
        userId,
        lotId: `ziwei-ai-refund:${String(ledger._id)}`,
        amount: refundCredit,
        pullRequestId: purchaseId || "",
      }).catch(lotError => alertPrepaidRestoreFailed("monthly_credit_lot_restore", { userId, evidenceType, evidenceId, idempotencyKey, error: lotError }));

      const clauses = pointHistoryTokenClauses([purchaseId, evidenceId, idempotencyKey].filter(Boolean));
      if (clauses.length) {
        await PointHistory.updateMany(
          {
            userId,
            kind: "deduct",
            featureKey: FEATURE_KEY,
            "metadata.refundedForServiceExecution": { $ne: true },
            $or: clauses,
          },
          {
            $set: {
              "metadata.refundedForServiceExecution": true,
              "metadata.serviceExecutionRefundedAt": now,
              "metadata.serviceExecutionFailureMessage": failureMessage,
            },
          },
        ).catch(() => {});
      }
      return true;
    }
  } catch (restoreError) {
    // 복원 시도 자체가 실패했다(되돌릴 것이 없다는 false 와 다르다). null 로 알려 다시 시도 정산이 환불을 닫지 않게 하고 경보를 남긴다.
    alertPrepaidRestoreFailed("prepaid_access_restore", { userId, evidenceType, evidenceId, idempotencyKey, error: restoreError });
    return null;
  }
  return false;
}
// 공용 자동 환불 실패 표지와 같은 마커로 남긴다(service-execution-task.js·payment-refund.js). 결제 ID·본문은 남기지 않는다.
function alertPrepaidRestoreFailed(stage, { userId, evidenceType, evidenceId, idempotencyKey, error }) {
  console.error("[PaidService Auto Refund Failed]", JSON.stringify({ service: SERVICE_KEY, featureKey: FEATURE_KEY, stage,
    userId: clean(userId, 80), evidenceType: clean(evidenceType, 80), evidenceId: clean(evidenceId, 160), requestId: clean(idempotencyKey, 180),
    refundStatus: "refund_failed", failureReason: clean(error?.message || error, 300) }));
}

// 카드 단건 결제로 연 상담이 실패했을 때의 자동 환불. 위 restorePrepaidAccessOnFailure 는
// evidenceType coin·monthly_credit 만 처리해 카드는 분기에 안 걸리고 조용히 통과된다 — 과금만
// 되고 환불도 재시도 봉쇄도 없다. 카드 판정은 :2503(완료 경로)과 같은 식별자(merchantUid ==
// access.paymentId)를 쓴다 — verifyPaymentForStart 로 들어온 카드 access 에는 evidenceType 이
// 아예 없어서 evidenceType 만으로는 못 가린다. 정본 패턴: worker/routes/astrology-ai.js
// refundCardPaymentOnFailure. 환불하면 같은 결제 문서로의 무료 재시도가 닫힌다(같은 트레이드오프).
async function refundCardPaymentOnFailure(env, auth, access, error) {
  if (access?.accessType !== "paid" || !access?.paymentId || ["coin", "monthly_credit", "pass"].includes(access?.evidenceType)) {
    return { refunded: false, skipped: true, reason: "NOT_CARD_PAYMENT" };
  }
  try {
    const payment = await Payment.findOne({
      userId: auth.userId,
      merchantUid: access.paymentId,
      featureKey: FEATURE_KEY,
      status: { $in: ["paid", "success", "fulfilled"] },
    }).lean();
    if (!payment) return { refunded: false, reason: "PAYMENT_NOT_FOUND" };

    return await autoRefundSinglePaymentDeliveryFailure(
      env,
      payment,
      clean(error?.code || "LLM_GENERATION_FAILED", 80),
      clean(error?.message, 300) || MESSAGES.llmFailed,
      "ziwei_ai_generation",
    );
  } catch (refundError) {
    logZiweiAi("Card auto-refund failed", { message: clean(refundError?.message || refundError, 300) }, "warn");
    return { refunded: false, refundFailed: true, reason: clean(refundError?.message || refundError, 300) };
  }
}

async function applyUsageOnce({ userId, sessionId, accessType, pricing, prepaid = false, requestId = "" }) {
  const existing = await ZiweiAiConsultation.findOne({ id: sessionId, userId: clean(userId) }).select("usageAppliedAt").lean();
  if (existing?.usageAppliedAt) return true;
  if (prepaid && normalizeConsultAccessType(accessType) !== "pass") {
    await ZiweiAiConsultation.updateOne(
      { id: sessionId, userId: clean(userId), usageAppliedAt: null },
      { $set: { usageAppliedAt: new Date() } },
    );
    return true;
  }

  const tokenAccessType = normalizeConsultAccessType(accessType);
  if (tokenAccessType === "subscription") {
    const error = new Error("A Payment Service access grant is required for monthly usage.");
    error.code = "PAYMENT_ACCESS_GRANT_REQUIRED";
    throw error;
  }

  if (tokenAccessType === "pass") {
    const passUser = await User.findById(userId).select("profileSubscription recentConsumeRequestIds").lean();
    const consumed = await consumePassForFeature({
      user: passUser || {},
      entitlement: resolveCanonicalEntitlement(passUser || {}),
      userId,
      featureKey: FEATURE_KEY,
      requestId,
      coinCost: pricing.coinPrice,
    });
    const denial = consumed.covered ? "" : (passDenialCode(consumed.reason) || "PAYMENT_REQUIRED");
    if (!consumed.covered) {
      const error = new Error(denial);
      error.code = denial;
      throw error;
    }
  }


  await ZiweiAiConsultation.updateOne(
    { id: sessionId, userId: clean(userId), usageAppliedAt: null },
    { $set: { usageAppliedAt: new Date() } },
  );
  return true;
}

function buildSummaryCards(chart = {}, topic = "") {
  const palaces = Array.isArray(chart.palaces) ? chart.palaces : [];
  const life = palaces.find((item) => item.name === chart.lifePalace) || palaces.find((item) => item.name === "명궁") || {};
  const keyStars = chart.keyFeatures?.edition >= ZIWEI_CHART_EDITION ? (chart.keyFeatures.keyStars || []).slice(0, 4) : [...new Set([
    ...(life.mainStars || []),
    ...palaces.flatMap((item) => item.mainStars || []),
  ])].slice(0, 4);
  const keywords = [
    topic,
    life.mainStars?.[0] ? `${life.mainStars[0]}의 중심성` : "명궁의 방향",
    chart.fourTransformations?.huaJi ? `${chart.fourTransformations.huaJi} 화기 조율` : "삼방사정 균형",
  ].filter(Boolean).slice(0, 3);
  return {
    lifePalace: chart.lifePalace || "",
    bodyPalace: chart.bodyPalace || "",
    keyStars,
    keywords,
  };
}

function publicConsultation(doc) {
  const chart = preparedZiweiChart({ chart: doc.llmMeta?.chartSnapshot || doc.ziweiChart || {}, preparationId: doc.llmMeta?.calculationPreparationId });
  return {
    ok: true,
    sessionId: clean(doc.id),
    consultation: {
      id: clean(doc.id),
      saved: doc.status === "completed",
      completedGroups: Object.keys(doc.llmMeta?.groups || {}),
      // 판 2 상담은 화면이 성향 섹션부터 보이고 차례를 단다. 판 1(값 없음)은 기존 순서 그대로다.
      groupPlanVersion: Number(doc.llmMeta?.groupPlanVersion) === ZIWEI_AI_GROUP_PLAN_VERSION ? ZIWEI_AI_GROUP_PLAN_VERSION : 1,
      // 결과 첫머리 생시 안내는 2026-12-17 뒤에 시작한 상담만 단다. 옛 상담의 첫머리는 그대로 둔다.
      ...(hasZiweiBirthTimeNotice(doc.llmMeta?.birthTimeNotice) ? { birthTimeNotice: doc.llmMeta.birthTimeNotice } : {}),
      accessType: clean(doc.accessType),
      status: clean(doc.status),
      birthInfo: doc.birthInfo || {},
      topic: clean(doc.topic),
      userQuestion: clean(doc.userQuestion),
      summaryCards: buildSummaryCards(chart, doc.topic),
      // 명반은 예전부터 저장돼 있었으므로, 이 변경 이전에 생성된 상담도 근거 패널을 그대로 얻는다.
      analysisBasis: buildZiweiAnalysisBasis(chart, doc.birthInfo),
      ziweiChart: chart,
      // 액땜 카드: 시작 때 저장한 값만 내보낸다(재계산 없음, 옛 상담에는 없다).
      ...(doc?.remedyCases && typeof doc.remedyCases === "object" ? { remedyCases: doc.remedyCases } : {}),
      messages: Array.isArray(doc.messages)
        ? doc.messages.map((message) => ({
          role: message.role,
          // 이 변경 이전에 저장된 상담에는 모델이 남긴 빈 괄호(`천이궁( ) 거문( )`)가 그대로 들어 있다.
          // 재열람 응답에서 지워야 과거 상담도 화면에서 깨끗해진다(생성 경로는 이미 정화된 텍스트를 저장한다).
          content: stripEmptyParens(message.content),
          createdAt: message.createdAt,
        }))
        : [],
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    },
  };
}

async function handleEnsureAccess(request, env, route = "/api/ziwei-ai/prepare") {
  // Toss purchase preparation goes through its own immutable intent endpoint.
  if (nativeTossContext(request)) return notFound();
  logZiweiAi("Prepare Start", safeLogPayload({ route, env }));
  const body = await readJson(request);
  const idempotencyKey = readIdempotencyKey(request, body);
  logZiweiAi("Payload Received", safeLogPayload({ route, requestId: idempotencyKey, body, env }));
  const normalized = normalizeConsultationInput(body);
  if (!normalized.ok) {
    logZiweiAi("Error", safeLogPayload({ route, requestId: idempotencyKey, body, validation: "failed", env, error: new Error(normalized.message) }), "warn");
    return invalidInput(normalized.message);
  }
  logZiweiAi("Payload Validated", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "ok", env }));
  if (idempotencyKey.length < 12) return invalidInput("요청 키가 누락되었습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.");

  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  let birthTimeBlocked = false;
  try { birthTimeBlocked = await unknownBirthTimeBlocked(env, auth.userId, normalized, idempotencyKey); }
  catch { return json({ ok: false, retryable: true, reason: "DB_DEGRADED", message: "일시적인 연결 문제가 있어요. 잠시 후 다시 시도해 주세요." }, { status: 503 }); }
  if (birthTimeBlocked) return birthTimeRequired();
  if (!nativeTossContext(request)) await registerPreparedGgulDelivery(env, { service: 'ziwei-ai', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash, body });

  try {
    await connectDb(env);
    logZiweiAi("Chart Data Start", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "ok", env }));
    const existing = await ZiweiAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey }).lean();
    if (existing?.accessSource === 'toss') return notFound();
    if (existing && (existing.inputHash !== normalized.inputHash || (existing.serviceType && existing.serviceType !== SERVICE_KEY))) return invalidInput(MESSAGES.invalidInput, 409);
    if (existing?.status === "completed") return json({ ...publicConsultation(existing), ...(body.calculationProtocol ? { calculationReady: true } : {}) });
    await resolveZiweiPreparation({ model: ZiweiCalculationPreparation, userId: clean(auth.userId), requestId: idempotencyKey, inputHash: normalized.inputHash, input: normalized.input, rawBody: body, existing, action: "prepare", year: new Date().getFullYear(), calendarAuthorityV2: env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true' });
    logZiweiAi("Chart Data Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "ok", env }));
  } catch (error) {
    logZiweiAi("Error", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, validation: "chart_data_failed", env, error }), "error");
    return preparationFailed(error);
  }

  const pricing = getPricing();
  logZiweiAi("Access Check Start", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: "checking", env }));
  if (isAdmin(auth)) {
    logZiweiAi("Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: "admin", env }));
    return json({
      ok: true,
      ...(body.calculationProtocol ? { calculationReady: true } : {}),
      accessToken: await createAccessToken(env, {
        userId: auth.userId,
        accessType: "admin",
        idempotencyKey,
        inputHash: normalized.inputHash,
      }),
      accessType: "admin",
    });
  }

  const user = await withMongoRetry(env, () => loadBillingUser(auth.userId, env));
  if (!user) return loginRequired();

  const access = await withMongoRetry(env, () => resolveServerAccess({ auth, user, pricing, idempotencyKey, inputHash: normalized.inputHash }));
  // 이용권(pass)·월정석(subscription)·결제(paid) 등 커버되는 접근은 네오 작전실과 동일하게
  // prepare에서 곧바로 접근 토큰을 발급한다. 이용권 보유자가 결제 게이트로 새어
  // "이용권 상태를 일시적으로 확인하지 못했습니다"로 막히던 문제를 차단한다.
  if (access.ok) {
    const tokenAccessType = normalizeConsultAccessType(access.accessType) || access.accessType;
    logZiweiAi("Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: tokenAccessType, env }));
    return json({
      ok: true,
      ...(body.calculationProtocol ? { calculationReady: true } : {}),
      accessToken: await createAccessToken(env, {
        userId: auth.userId,
        accessType: tokenAccessType,
        idempotencyKey,
        inputHash: normalized.inputHash,
        paymentId: access.paymentId || "",
      }),
      accessType: tokenAccessType,
    });
  }
  if (access.reason === "INVALID_INPUT") return invalidInput(access.message, 409);

  const payment = await createOrReusePaymentPayload({
    env,
    auth,
    user,
    pricing,
    idempotencyKey,
    inputHash: normalized.inputHash,
  });
  if (!payment.ok) {
    if (payment.serverError) return serverError(payment.message, 503);
    return invalidInput(payment.message, 409);
  }

  logZiweiAi("Access Check Success", safeLogPayload({ route, requestId: idempotencyKey, body, normalized, access: "payment_required", env }));
  return json({
    ok: false,
    reason: "PAYMENT_REQUIRED",
    ...(body.calculationProtocol ? { calculationReady: true } : {}),
    message: MESSAGES.paymentRequired,
    paymentPayload: payment.paymentPayload,
  }, { status: 402 });
}

async function resolveStartAccess({ request, env, auth, body, normalized, pricing, idempotencyKey }) {
  const token = clean(body?.accessToken || request.headers.get("x-ziwei-ai-access-token"));
  if (token) {
    const payload = await verifyAccessToken(env, token);
    if (clean(payload.userId) !== clean(auth.userId) || clean(payload.idempotencyKey) !== idempotencyKey || clean(payload.inputHash) !== normalized.inputHash) {
      return { ok: false, reason: "INVALID_INPUT", message: "상담 접근 정보가 현재 입력값과 일치하지 않습니다." };
    }
    const accessType = normalizeConsultAccessType(payload.accessType);
    // prepare에서 발급한 이용권/월정석/결제/관리자 토큰을 모두 신뢰한다(네오와 동일).
    // 월정석(subscription)은 아래 handleStart의 applyUsageOnce에서 실제 차감된다.
    if (!isAllowedConsultTokenAccessType(payload.accessType)) return { ok: false, reason: "PAYMENT_REQUIRED" };
    body = { ...body, accessType, paymentId: clean(payload.paymentId, 160) || body.paymentId };
  }

  const tokens = collectBillingTokens(body, idempotencyKey);
  const revoked = ["refunded", "cancelled", "canceled", "REFUNDED", "CANCELLED"];
  const clauses = billingTokenClauses(tokens);
  const metadataIds = [...pointHistoryTokenClauses(tokens), ...tokens.map(sourceId => ({ sourceId }))];
  const markers = ["refundedForServiceExecution", "coinRefundedForUnlockFailure", "monthlyCreditRefundedForServiceExecution", "refundedForUnlockFailure", "monthlyCreditRefundedForUnlockFailure", "monthlyCreditRefundedForLedgerFailure"].map(key => ({ [`metadata.${key}`]: true }));
  // 같은 탭 재결제는 요청 키 K 를 그대로 쓰고 새 회차(K#1)로 결제한다. 결제창만 열고 떠나 만료된 옛 회차가
  // K 를 들고 있다고 막으면 "결제됐는데 402" 가 된다(2026-09-24). 환불·PG 취소는 그대로 막는다.
  const blocked = await Promise.all([
    PaidExecutionRecord.findOne({ userId: clean(auth.userId), featureId: FEATURE_KEY, status: { $in: revoked }, $or: clauses }).lean(),
    Payment.findOne({ userId: auth.userId, featureKey: FEATURE_KEY, status: { $in: revoked }, $or: clauses, $nor: [neverPaidExpiredOrder()] }).lean(),
    PointHistory.findOne({ userId: auth.userId, featureKey: FEATURE_KEY, $and: [{ $or: metadataIds }, { $or: markers }] }).lean(),
    MonthlyCreditLedger.findOne({ userId: auth.userId, $and: [{ $or: [{ serviceKey: FEATURE_KEY }, { "metadata.featureKey": FEATURE_KEY }] }, { $or: metadataIds }, { $or: markers }] }).lean(),
  ]);
  if (blocked.some(Boolean)) return { ok: false, reason: "PAYMENT_REQUIRED" };
  if (isAdmin(auth)) return { ok: true, accessType: "admin" };
  const paymentId = clean(body?.paymentId || body?.merchantUid || body?.merchant_uid, 160);
  if (paymentId) {
    const directVerify = await verifyPaymentForStart({ env, auth, paymentId, idempotencyKey, inputHash: normalized.inputHash, pricing });
    if (directVerify.ok) return directVerify;
  }

  const user = await withMongoRetry(env, () => loadBillingUser(auth.userId, env));
  if (!user && !isAdmin(auth)) return { ok: false, reason: "LOGIN_REQUIRED" };
  const billingAccess = await withMongoRetry(env, () => resolveBillingGateAccess({ env, auth, user, body, pricing, idempotencyKey }));
  if (billingAccess?.ok) return billingAccess;
  return { ok: false, reason: "PAYMENT_REQUIRED" };
}

async function resolveZiweiRequestAccess(args) {
  const native = nativeTossContext(args.request);
  return native ? native.access(args.body, args.normalized, args.idempotencyKey) : resolveStartAccess(args);
}

async function handleStart(request, env, route = "/api/ziwei-ai/generate", recoveryAuth = null) {
  let body = await readJson(request);
  const auth = recoveryAuth || await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return loginRequired();
  await connectDb(env);
  let idempotencyKey = readIdempotencyKey(request, body);
  if (body.resumeSessionId) {
    const saved = await ZiweiAiConsultation.findOne({ id: clean(body.resumeSessionId, 120), userId: clean(auth.userId) }).lean();
    if (!saved || (saved.serviceType && saved.serviceType !== SERVICE_KEY)) return notFound();
    if (nativeTossContext(request)) await nativeTossContext(request).assertStored(saved);
    else if (saved.accessSource === 'toss') return notFound();
    if (saved.status === "completed") return json(publicConsultation(saved));
    if (!saved.llmMeta?.resumeBody) return invalidInput("원래 상담 요청으로 다시 시도해 주세요.", 409);
    body = { ...saved.llmMeta.resumeBody }; idempotencyKey = saved.idempotencyKey;
  }
  const normalized = normalizeConsultationInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);
  if (idempotencyKey.length < 12) return invalidInput();
  const pricing = getPricing();
  if (!nativeTossContext(request)) await assertPreparedGgulInput(env, { service: 'ziwei-ai', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: normalized.inputHash });
  const existing = await ZiweiAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey }).lean();
  if (existing && nativeTossContext(request)) await nativeTossContext(request).assertStored(existing);
  else if (existing?.accessSource === 'toss') return notFound();
  if (existing && (existing.inputHash !== normalized.inputHash || (existing.serviceType && existing.serviceType !== SERVICE_KEY))) return invalidInput("같은 요청 키로 다른 상담 정보를 사용할 수 없습니다.", 409);
  if (existing?.status === "completed") return json(publicConsultation(existing));
  if (existing?.status === "generation_failed" && !nativeTossContext(request)) {
    const retry = ziweiRetryPayload(request, existing);
    return json({ ok: false, reason: "GENERATION_FAILED", message: retry.retry ? MESSAGES.llmRetry : MESSAGES.llmFailed, ...retry }, { status: 409 });
  }
  let initialChart, preparationId;
  try {
    if (existing?.status !== "delivery_pending") {
      const selection = await resolveZiweiPreparation({ model: ZiweiCalculationPreparation, userId: clean(auth.userId), requestId: idempotencyKey, inputHash: normalized.inputHash, input: normalized.input, rawBody: body, existing, action: "generate", year: new Date().getFullYear(), calendarAuthorityV2: env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true' });
      initialChart = preparedZiweiChart(selection); preparationId = selection.preparationId;
    }
  } catch (error) {
    return preparationFailed(error);
  }
  // 거절 분기에서만 만든다 — 정상 경로는 모델 참조를 늘리지 않는다.
  const settlementModels = () => ({ User, Payment, PaidExecutionRecord, PointHistory, MonthlyCreditLedger });
  const startAccess = await resolveZiweiRequestAccess({ request, env, auth, body, normalized, pricing, idempotencyKey });
  // 이용권으로 시작해 본문까지 만든 상담(delivery_pending)은 그 뒤 한도 소진으로 재확인이 거절돼도 전달한다(환불·탈퇴·취소 증빙은 제외, fail-closed).
  const resumeSettlement = !startAccess.ok && !nativeTossContext(request) ? await lateAccessDenialSettlement({ fresh: startAccess, doc: existing, userId: auth.userId, idempotencyKey, service: "ziwei-ai", models: settlementModels() }) : null;
  if (!startAccess.ok && !resumeSettlement) return paymentVerifyFailed();
  const access = startAccess.ok ? startAccess : { ok: true, accessType: existing.accessType, paymentId: clean(existing.paymentId, 160), source: "late-access-settlement" };
  logZiweiAi("Payment Guard Passed", { route, requestId: idempotencyKey, access: access.accessType });
  const sessionId = existing?.id || `zwai_${randomUUID()}`;
  const owner = { id: sessionId, userId: clean(auth.userId) };
  const lease = randomUUID();
  const now = new Date();
  const pending = doc => json({ ...publicConsultation(doc), status: doc.status, retryable: true }, { status: 202 });
  if (existing?.status === "generating" && !existing.llmMeta?.resumeBody && Date.now() - new Date(existing.updatedAt || existing.createdAt).getTime() < ggulNativeLeaseMs(env, GENERATING_FRESHNESS_MS)) return pending(existing);
  // 결제창 증빙 1건 = 상담 1건. 카드 직접 결제(verifyPaymentForStart)는 이미 이번 키에 묶여 있고, 이용권은 전달 때 이번 키로 차감한다.
  const evidenceIds = access.claimEvidenceIds;
  if (!nativeTossContext(request)) {
    const evidenceClaim = await claimRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds, featureKey: FEATURE_KEY });
    if (!evidenceClaim.ok) return json(evidenceClaimErrorBody(evidenceClaim), { status: evidenceClaim.status });
  }
  let doc;
  try {
    if (existing) {
      doc = await ZiweiAiConsultation.findOneAndUpdate({ ...owner, status: nativeTossContext(request) ? { $ne: "completed" } : { $nin: ["completed", "generation_failed"] }, $or: [{ generationLease: "" }, { generationLease: { $exists: false } }, { updatedAt: { $lt: new Date(Date.now() - ggulNativeLeaseMs(env, 120000)) } }] }, { $set: { generationLease: lease, ...(nativeTossContext(request) && existing.status === 'generation_failed' ? { status: 'generating', generationError: null } : {}) } }, { new: true }).lean();
      if (!doc) return pending(existing);
    } else {
      const resumeBody = { ...body, idempotencyKey, accessType: access.accessType };
      delete resumeBody.accessToken;
      // 액땜(SAJU_REMEDY_FACTS_V1 'ziwei-ai'): 시작 때 한 번 계산해 저장한다. 재시도·재개는 이 저장본과 고정값만 읽는다.
      const remedyPin = selectRemedyFacts(env, "ziwei-ai");
      const remedyCases = remedyPin ? ziweiRemedyCases(initialChart, storedAiLocale({ llmMeta: { resumeBody } })) : null;
      // 성향 묶음(TRAIT_PROFILE_V2 'ziwei-ai'): 새 한국어 상담만 시작할 때 한 번 저장하고 끝까지 그것만 읽는다.
      const traitMeta = ziweiAiDeliveryV2Enabled(env) ? traitStartMeta(env, SERVICE_KEY, storedAiLocale({ llmMeta: { resumeBody } }), { profile: () => ziweiTraitProfileV2(initialChart), chapters: ZIWEI_TRAIT_CHAPTERS }) : {};
      doc = await ZiweiAiConsultation.create({ ...owner, serviceType: SERVICE_KEY, idempotencyKey, inputHash: normalized.inputHash, birthInfo: normalized.input.birthInfo, topic: normalized.input.topic, userQuestion: normalized.input.userQuestion, accessType: access.accessType, ...(nativeTossContext(request) ? { accessSource: 'toss' } : {}), paymentId: clean(access.paymentId, 160), status: "generating", generationLease: lease, messages: [], llmMeta: { resumeBody, groups: {}, attempts: {}, chartSnapshot: initialChart, ...(ziweiAiDeliveryV2Enabled(env) ? { groupPlanVersion: ZIWEI_AI_GROUP_PLAN_VERSION, birthTimeNotice: ZIWEI_BIRTH_TIME_NOTICE } : {}), ...(preparationId ? { calculationPreparationId: preparationId } : {}), ...(selectAnswerVoice(env) ? { answerVoice: selectAnswerVoice(env) } : {}), ...(remedyPin ? { remedyFacts: remedyPin } : {}), ...traitMeta }, ...(remedyCases ? { remedyCases } : {}) });
      doc = typeof doc.toObject === "function" ? doc.toObject() : doc;
    }
  } catch (error) {
    if (error?.code === 11000) {
      const duplicate = await ZiweiAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey }).lean();
      if (duplicate) {
        if (nativeTossContext(request)) await nativeTossContext(request).assertStored(duplicate);
        else if (duplicate.accessSource === 'toss') return notFound();
        if (nativeTossContext(request) && (duplicate.inputHash !== normalized.inputHash || (duplicate.serviceType && duplicate.serviceType !== SERVICE_KEY))) return invalidInput(MESSAGES.invalidInput, 409);
        return duplicate.status === "completed" ? json(publicConsultation(duplicate)) : pending(duplicate);
      }
    }
    return json(resultStorageFailurePayload(resultStorageUnavailable(sessionId)), { status: 503 });
  }
  const locked = { ...owner, generationLease: lease, status: { $ne: "completed" } };
  // 명반(계산)까지 확보한 뒤의 실패만 다시 시도로 보류한다. 계산·준비 실패는 기존 즉시 환불·안내.
  let calculated = doc.status === "delivery_pending";
  try {
    if (await deferStoredGgulDelivery(env, 'ziwei-ai', auth.userId, sessionId, access.accessType)) return pending(doc);
    if (doc.status !== "delivery_pending") {
      // A concurrent lease holder's persisted snapshot wins over our preflight candidate.
      const chart = doc.llmMeta?.calculationPreparationId
        ? preparedZiweiChart(await resolveZiweiPreparation({ model: ZiweiCalculationPreparation, userId: clean(auth.userId), requestId: idempotencyKey, inputHash: normalized.inputHash, input: normalized.input, rawBody: body, existing: doc, action: "generate", year: new Date().getFullYear(), calendarAuthorityV2: env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true' }))
        : readZiweiExecutionSnapshot(doc) || initialChart;
      calculated = Boolean(chart);
      const resumeBody = { ...body, idempotencyKey, accessType: access.accessType }; delete resumeBody.accessToken;
      doc = await saveZiweiDelivery(locked, { llmMeta: { ...doc.llmMeta, chartSnapshot: chart, resumeBody: doc.llmMeta?.resumeBody || resumeBody } }, sessionId);
      const generated = await runWithAiLocale(storedAiLocale(doc), async () => generateInitialConsultation(env, { input: normalized.input, chart, groups: doc.llmMeta.groups, attempts: doc.llmMeta.attempts, meta: doc.llmMeta.reportMeta, rawResponses: doc.llmMeta.rawResponses, answerVoice: pinAnswerVoice(doc.llmMeta || {}, env), planVersion: doc.llmMeta?.groupPlanVersion, remedyFacts: remedyFactsPinned(doc.llmMeta, env, "ziwei-ai") ? ziweiRemedyBlock(doc.remedyCases) : "", traitPack: doc.llmMeta?.traitPack,
        checkpoint: async ({ groups, attempts, meta, rawResponses }) => {
          const sections = Object.assign({}, ...Object.values(groups));
          const content = enforceZiweiChartFacts(JSON.stringify({ meta, sections }), chart).text;
          doc = await saveZiweiDelivery(locked, { llmMeta: { ...doc.llmMeta, groups, attempts, reportMeta: meta, rawResponses }, messages: [{ role: "assistant", content, createdAt: now }] }, sessionId);
        },
      }));
      doc = await saveZiweiDelivery(locked, { status: generated.complete ? "delivery_pending" : "partial", llmMeta: { ...doc.llmMeta, ...generated.meta }, messages: [{ role: "user", content: normalized.input.userQuestion || normalized.input.topic, createdAt: now }, { role: "assistant", content: generated.text, createdAt: now }] }, sessionId);
      if (!generated.complete) return pending(doc);
    }
    const fresh = resumeSettlement ? null : await resolveZiweiRequestAccess({ request, env, auth, body: doc.llmMeta.resumeBody, normalized, pricing, idempotencyKey });
    // 늦은 이용권 차감이 한도·자격 사유로 거절돼도 만든 결과는 전달한다. 일시 장애는 그대로 던져 재시도시킨다.
    // 재확인이 이미 한도 거절로 정산(usageSettlement)됐으면 차감을 다시 시도하지 않는다.
    let usageSettlement = resumeSettlement || (fresh.ok || nativeTossContext(request) ? null : await lateAccessDenialSettlement({ fresh, doc, userId: auth.userId, idempotencyKey, service: "ziwei-ai", models: settlementModels() }));
    if (!fresh?.ok && !usageSettlement) return paymentVerifyFailed();
    if (!nativeTossContext(request) && !usageSettlement) await applyUsageOnce({ userId: auth.userId, sessionId, accessType: access.accessType, paymentId: access.paymentId || "", pricing, prepaid: access.prepaid === true, requestId: idempotencyKey }).catch(settleError => {
      usageSettlement = lateUsageSettlementFailure(settleError, { service: "ziwei-ai", sessionId, accessType: access.accessType });
      if (!usageSettlement) throw settleError;
    });
    doc = await saveZiweiDelivery(locked, { status: "completed", generationLease: "", generationError: null, ...(usageSettlement ? { llmMeta: { ...doc.llmMeta, ...usageSettlement } } : {}) }, sessionId);
    if (!nativeTossContext(request) && access.accessType === "paid" && access.paymentId) await Payment.updateOne({ userId: auth.userId, featureKey: FEATURE_KEY, merchantUid: access.paymentId, status: { $in: ["paid", "success", "fulfilled"] } }, { $set: { status: "fulfilled", sessionId, reportId: sessionId, orderState: "UNLOCKED" } }).catch(() => {});
    return json(publicConsultation(doc));
  } catch (error) {
    if (error?.code === "CALCULATION_SNAPSHOT_REQUIRED") return calculationFailed();
    if (String(error?.code || "").startsWith("CALCULATION_PREPARATION_")) return preparationFailed(error);
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    if (nativeTossContext(request) && error?.status) return json({ ok: false, reason: error.code || 'ACCESS_DENIED' }, { status: error.status });
    // Once a complete body exists, payment/apply uncertainty must retry that same delivery, never refund or regenerate.
    if (doc.status === "delivery_pending") return json(resultStorageFailurePayload(resultStorageUnavailable(sessionId)), { status: 503 });
    const generationError = { code: clean(error?.code || "LLM_GENERATION_FAILED", 80), message: clean(error?.message, 500) };
    // 2026-11-20 R10 다시 시도 우선(베다점·점성술 R10 과 같은 정책): 웹 결제 건은 바로 환불·복원하지 않고 창(생성 + 7일)
    // 안에서 무료 다시 시도를 연다. 증빙 claim·이용권·월정석·코인·카드는 보류 동안 그대로 둔다(다시 시도가 같은 증빙을 재확인).
    // 표지를 못 남기면 아래 기존 즉시 환불로 간다(fail-closed). Toss 네이티브·계산 실패·창 경과는 기존 즉시 환불.
    const retryable = calculated ? ziweiRetryMeta(request, doc, error, access) : null;
    if (retryable) {
      try {
        const failed = await saveZiweiDelivery(locked, { status: "generation_failed", generationError, llmMeta: { ...doc.llmMeta, retryable } }, sessionId);
        logZiweiAi("Generation held for retry", { route, requestId: idempotencyKey, code: generationError.code }, "warn");
        return json({ ok: false, reason: "LLM_ERROR", message: MESSAGES.llmRetry, ...ziweiRetryPayload(request, failed) }, { status: 503 });
      } catch { /* 아래 즉시 환불 */ }
    }
    // 보류 표지 저장이 실패했으면 표지 없는 llmMeta 로 덮는다(환불된 건이 다시 시도로 열리지 않게).
    await saveZiweiDelivery(locked, { status: "generation_failed", generationError, ...(retryable ? { llmMeta: doc.llmMeta } : {}) }, sessionId);
    const restored = !nativeTossContext(request) && await restorePrepaidAccessOnFailure({ userId: auth.userId, access, idempotencyKey, pricing, error });
    if (!nativeTossContext(request)) await releaseRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds }).catch(() => null);
    const refund = nativeTossContext(request) ? {} : await refundCardPaymentOnFailure(env, auth, access, error);
    logZiweiAi("Refund Or Restore", { route, requestId: idempotencyKey, restored, refunded: refund.refunded === true });
    return json({ ok: false, reason: "LLM_ERROR", message: MESSAGES.llmFailed }, { status: 503 });
  } finally {
    await ZiweiAiConsultation.updateOne({ ...owner, generationLease: lease }, { $set: { generationLease: "" } }).catch(() => {});
  }
}

// Web identities and Toss identities are separate; still fail closed if an ID
// collision ever makes a Toss record visible to the web lookup.
async function handleWebZiweiResult(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth) return handleResult(request, env);
  const url = new URL(request.url);
  const id = clean(url.searchParams.get("id") || url.searchParams.get("sessionId"), 120);
  await connectDb(env);
  const tossRecord = await ZiweiAiConsultation.findOne({ userId: clean(auth.userId), accessSource: 'toss', ...(id ? { id } : {}) }).lean();
  if (tossRecord) return id ? notFound() : json({ ok: true, pendingSessionId: '', consultations: [] });
  const response = await handleResult(request, env);
  // 2026-11-20 R10: handleResult 는 실행 수명주기 기준선으로 고정돼 있어(ziwei-execution-lifecycle 테스트) 여기서 덧붙인다.
  // 생성 실패(409)가 무료 다시 시도 보류면 다시 시도·환불 요청 상태를 함께 돌려준다(소유자·서비스 확인은 handleResult 가 마쳤다).
  if (response.status !== 409 || !id) return response;
  const held = await ZiweiAiConsultation.findOne({ id, userId: clean(auth.userId), status: "generation_failed" }).lean().catch(() => null);
  const retry = held && (!held.serviceType || held.serviceType === SERVICE_KEY) ? ziweiRetryPayload(request, held) : {};
  return retry.retry ? json({ ok: false, reason: "GENERATION_FAILED", message: MESSAGES.llmRetry, ...retry }, { status: 409 }) : response;
}

async function handleTossZiweiResult(request, env) {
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
  const url = new URL(request.url);
  const sessionId = clean(url.searchParams.get("id") || url.searchParams.get("sessionId"), 120);

  await connectDb(env);
  if (!sessionId) {
    if (nativeTossContext(request)) return json({ ok: true, pendingSessionId: '', consultations: [] });
    const rows = await ZiweiAiConsultation.find({ userId: clean(auth.userId), accessSource: { $ne: 'toss' }, status: "completed" })
      // createdAt 정렬은 기존 {userId,createdAt:-1} 인덱스를 그대로 탄다. updatedAt 에는 인덱스가
      // 없어 해당 사용자의 문서를 전부 FETCH 한 뒤 메모리 정렬하므로 아래 select 가 무력화된다.
      .sort({ createdAt: -1 })
      .limit(10)
      .select("id topic birthInfo ziweiChart.lifePalace ziweiChart.chartSummary createdAt updatedAt")
      .lean();
    return json({
      ok: true,
      pendingSessionId: (await ZiweiAiConsultation.findOne({ userId: clean(auth.userId), accessSource: { $ne: 'toss' }, serviceType: SERVICE_KEY, status: { $in: ["generating", "partial", "delivery_pending"] } }).sort({ createdAt: -1 }).select("id").lean())?.id || "",
      consultations: rows.map((row) => ({
        id: clean(row.id),
        topic: clean(row.topic),
        name: clean(row.birthInfo?.name, 80),
        lifePalace: clean(row.ziweiChart?.lifePalace, 20),
        chartSummary: clean(row.ziweiChart?.chartSummary, 200),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
    });
  }

  const consultation = await ZiweiAiConsultation.findOne({
    id: sessionId,
    userId: clean(auth.userId),
  }).lean();
  if (!consultation) return notFound();
  if (consultation.serviceType && consultation.serviceType !== SERVICE_KEY) return notFound();
  if (nativeTossContext(request)) await nativeTossContext(request).assertStored(consultation);
  else if (consultation.accessSource === 'toss') return notFound();
  if (["generating", "partial", "delivery_pending"].includes(consultation.status)) {
    if (consultation.llmMeta?.resumeBody) {
      const body = consultation.llmMeta.resumeBody;
      const access = await resolveZiweiRequestAccess({ request, env, auth, body, normalized: normalizeConsultationInput(body), pricing: getPricing(), idempotencyKey: consultation.idempotencyKey });
      if (!access.ok) return paymentVerifyFailed();
    }
    return json({ ...publicConsultation(consultation), status: consultation.status, retryable: true }, { status: 202, headers: { "Retry-After": "3" } });
  }
  if (consultation.status !== "completed") {
    return json({ ok: false, reason: "GENERATION_FAILED", message: MESSAGES.llmFailed }, { status: 409 });
  }
  if (!nativeTossContext(request) && await isStoredPaidResultRevoked(auth.userId, FEATURE_KEY, consultation, { ignoreNeverPaidExpiry: true })) {
    return json({ ok: false, reason: "PAYMENT_REVOKED", retryable: false }, { status: 403 });
  }
  return json(publicConsultation(consultation));
}

async function handleResult(request, env) {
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
  const url = new URL(request.url);
  const sessionId = clean(url.searchParams.get("id") || url.searchParams.get("sessionId"), 120);

  await connectDb(env);
  if (!sessionId) {
    const rows = await ZiweiAiConsultation.find({ userId: clean(auth.userId), serviceType: { $in: [SERVICE_KEY, null] }, status: "completed" })
      // createdAt 정렬은 기존 {userId,createdAt:-1} 인덱스를 그대로 탄다. updatedAt 에는 인덱스가
      // 없어 해당 사용자의 문서를 전부 FETCH 한 뒤 메모리 정렬하므로 아래 select 가 무력화된다.
      .sort({ createdAt: -1 })
      .limit(10)
      .select("id topic birthInfo ziweiChart.lifePalace ziweiChart.chartSummary createdAt updatedAt")
      .lean();
    return json({
      ok: true,
      pendingSessionId: (await ZiweiAiConsultation.findOne({ userId: clean(auth.userId), serviceType: SERVICE_KEY, status: { $in: ["generating", "partial", "delivery_pending"] } }).sort({ createdAt: -1 }).select("id").lean())?.id || "",
      consultations: rows.map((row) => ({
        id: clean(row.id),
        topic: clean(row.topic),
        name: clean(row.birthInfo?.name, 80),
        lifePalace: clean(row.ziweiChart?.lifePalace, 20),
        chartSummary: clean(row.ziweiChart?.chartSummary, 200),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
    });
  }

  const consultation = await ZiweiAiConsultation.findOne({
    id: sessionId,
    userId: clean(auth.userId),
  }).lean();
  if (!consultation) return notFound();
  if (consultation.serviceType && consultation.serviceType !== SERVICE_KEY) return notFound();
  if (["generating", "partial", "delivery_pending"].includes(consultation.status)) {
    if (consultation.llmMeta?.resumeBody) {
      const body = consultation.llmMeta.resumeBody;
      const access = await resolveStartAccess({ request, env, auth, body, normalized: normalizeConsultationInput(body), pricing: getPricing(), idempotencyKey: consultation.idempotencyKey });
      if (!access.ok) return paymentVerifyFailed();
    }
    return json({ ...publicConsultation(consultation), status: consultation.status, retryable: true }, { status: 202, headers: { "Retry-After": "3" } });
  }
  if (consultation.status !== "completed") {
    return json({ ok: false, reason: "GENERATION_FAILED", message: MESSAGES.llmFailed }, { status: 409 });
  }
  if (await isStoredPaidResultRevoked(auth.userId, FEATURE_KEY, consultation, { ignoreNeverPaidExpiry: true })) {
    return json({ ok: false, reason: "PAYMENT_REVOKED", retryable: false }, { status: 403 });
  }
  return json(publicConsultation(consultation));
}

function preparationFailed(error) {
  if (error?.code === "CALCULATION_SNAPSHOT_REQUIRED") return calculationFailed();
  const code = String(error?.code || "");
  const reason = code.startsWith("CALCULATION_PREPARATION_") ? code : "CALCULATION_PREPARATION_UNAVAILABLE";
  const status = reason.endsWith("CONFLICT") ? 409 : reason.endsWith("INVALID") ? 422 : 503;
  return json({ ok: false, reason, message: MESSAGES.calculationFailed, retryable: status === 503 }, { status });
}

// New protocol reads the prepared basis; legacy no-key previews retain their pure calculation contract.
async function handleBasis(request, env) {
  const userId = nativeTossContext(request)?.auth?.userId || await peekAccessTokenUserId(request, env);
  if (!userId) return loginRequired();

  const body = await readJson(request);
  const normalized = normalizeConsultationInput(body);
  if (!normalized.ok) return invalidInput(normalized.message);

  const requestId = readIdempotencyKey(request, body);
  const legacyPreview = !requestId && !body.calculationProtocol;
  try {
    let chart;
    if (legacyPreview) chart = calculateZiweiAiChart(normalized.input, { year: new Date().getFullYear() });
    else {
      await connectDb(env);
      const existing = await ZiweiAiConsultation.findOne({ userId: clean(userId), idempotencyKey: requestId }).lean();
      if (existing && nativeTossContext(request)) await nativeTossContext(request).assertStored(existing);
      else if (existing?.accessSource === 'toss') return notFound();
      if (existing && (existing.inputHash !== normalized.inputHash || (existing.serviceType && existing.serviceType !== SERVICE_KEY))) return invalidInput(MESSAGES.invalidInput, 409);
      chart = preparedZiweiChart(await resolveZiweiPreparation({ model: ZiweiCalculationPreparation, userId: clean(userId), requestId, inputHash: normalized.inputHash, input: normalized.input, rawBody: body, existing, action: "basis", year: new Date().getFullYear(), calendarAuthorityV2: env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true' }));
    }
    return json(buildZiweiAnalysisBasis(chart, normalized.input.birthInfo));
  } catch (error) {
    if (nativeTossContext(request) && error?.status) throw error;
    console.warn("[ziwei-ai] basis failed", clean(error?.message || error, 200));
    if (legacyPreview) return calculationFailed();
    return preparationFailed(error);
  }
}

// 2026-11-20 R10 다시 시도 우선(베다점·점성술 R10 과 같은 정책). 환불 시각 = 생성 + 7일, 고객 요청 때는 즉시.
function ziweiRetryMeta(request, doc, error, access) {
  if (nativeTossContext(request) || doc?.accessSource === "toss") return null;
  const meta = retryableFailureMeta(doc || {}, Date.now(), clean(error?.code || "LLM_ERROR", 40));
  return meta ? { ...meta, access: ziweiRefundAccessSnapshot(access) } : null;
}
// 보류 뒤 정산이 요청 없이도 같은 증빙을 되돌릴 수 있게 실패 당시의 접근 증빙만 남긴다(토큰·결제 원문 없음).
function ziweiRefundAccessSnapshot(access = {}) {
  const out = {};
  for (const key of ["accessType", "paymentId", "evidenceType", "evidenceId", "purchaseId", "source"]) if (access?.[key]) out[key] = clean(access[key], 180);
  if (access?.prepaid === true) out.prepaid = true;
  if (Number.isFinite(Number(access?.amount)) && Number(access.amount) > 0) out.amount = Math.floor(Number(access.amount));
  if (Array.isArray(access?.claimEvidenceIds)) out.claimEvidenceIds = access.claimEvidenceIds.map(value => clean(value, 180));
  return out;
}
// 응답용 다시 시도 상태. 최상위 retryable 은 클라이언트에서 "자동으로 계속 조회"라는 뜻이라 쓰지 않는다.
function ziweiRetryPayload(request, doc) {
  if (nativeTossContext(request) || doc?.accessSource === "toss") return {};
  const state = publicRetryState(doc, Date.now());
  const sessionId = String(doc?.id || "");
  return state ? { sessionId, refunded: false, retry: { available: true, refundAt: state.refundAt, sessionId } } : {};
}
// 다시 시도는 상한(2)을 다 쓰고도 쓸 수 있는 본문이 없는 묶음만 시도 수와 건너뜀·구제 표지를 새로 연다.
// 받아들인 묶음·분량 보완 기록(key:lengthRepair)·메타 시도는 그대로 둔다.
export function ziweiRetryReset(fresh) {
  const attempts = { ...(fresh?.llmMeta?.attempts || {}) };
  const groups = fresh?.llmMeta?.groups || {};
  const usable = value => Object.values(value || {}).some(row => typeof row?.body === "string" && countPaidReportBodyChars(row.body) >= 40)
    && !hasRepeatedReportPassage(ziweiSectionBody(value)) && !collectZiweiCrossSectionDuplicates(value).length;
  for (const [key, value] of Object.entries(attempts)) {
    if (key.includes(":") || key === "meta" || Number(value || 0) < ZIWEI_GROUP_MAX_ATTEMPTS || usable(groups[key])) continue;
    attempts[key] = 0;
    for (const flag of ["skipped", "salvaged", "emptyRescue"]) delete attempts[`${key}:${flag}`];
  }
  return { "llmMeta.attempts": attempts };
}
async function ziweiRetryOwner(request, env) {
  const auth = await getOptionalUserFromRequest(request, env, { surfaceDbInfraError: true });
  if (!auth?.userId) return { response: loginRequired() };
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId || body?.resultId, 120);
  if (!sessionId) return { response: notFound() };
  await connectDb(env);
  const owner = { id: sessionId, userId: clean(auth.userId) };
  const stored = await ZiweiAiConsultation.findOne(owner).lean();
  if (!stored || stored.accessSource === "toss" || (stored.serviceType && stored.serviceType !== SERVICE_KEY)) return { response: notFound() };
  return { owner };
}
// 다시 시도(무료): 같은 소유자의 보류 건만 이어쓰기(partial)로 되돌리고 기존 재개 경로(resumeSessionId)로 돈다.
async function handleRetry(request, env) {
  if (nativeTossContext(request)) return json({ ok: false, reason: "RETRY_NOT_AVAILABLE", message: MESSAGES.llmFailed }, { status: 409 });
  const { response, owner } = await ziweiRetryOwner(request, env);
  if (response) return response;
  const reopened = await reopenRetryableConsultation(ZiweiAiConsultation, owner, Date.now(), { reset: ziweiRetryReset });
  if (!reopened.ok && reopened.reason !== "CONFLICT") {
    const latest = await ZiweiAiConsultation.findOne(owner).lean().catch(() => null);
    if (!latest) return notFound();
    if (latest.status === "completed") return json(publicConsultation(latest));
    return json({ ok: false, reason: reopened.reason, message: MESSAGES.llmFailed, ...ziweiRetryPayload(request, latest) }, { status: 409 });
  }
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  return handleStart(new Request(request.url, { method: "POST", headers, body: JSON.stringify({ resumeSessionId: owner.id }) }), env, "/api/ziwei-ai/retry");
}
// 고객 환불 요청: 보류 건을 환불 대상으로 넘기고 바로 정산을 시도한다(실패해도 환불 크론이 이어 정산).
async function handleRefundRequest(request, env) {
  if (nativeTossContext(request)) return json({ ok: false, reason: "REFUND_REQUEST_NOT_AVAILABLE" }, { status: 409 });
  const { response, owner } = await ziweiRetryOwner(request, env);
  if (response) return response;
  const marked = await markRetryableRefundDue(ZiweiAiConsultation, owner, Date.now(), "CUSTOMER_REQUEST");
  if (!marked.ok) return json({ ok: false, reason: marked.reason || "NOT_RETRYABLE" }, { status: 409 });
  let refundStatus = "pending";
  try { refundStatus = (await settleZiweiRetryRefund(env, owner)).refundStatus; }
  catch (error) { logZiweiAi("Retry refund failed", { message: clean(error?.message || error, 300) }, "warn"); }
  return json({ ok: true, sessionId: owner.id, refunded: refundStatus === "refunded", refundStatus });
}
// 보류 건의 환불 1건(고객 요청·창 만료 공용). refundEligibleAt 이 붙은 건만, 정산 표시 전까지만 처리한다.
// 순서는 기존 즉시 환불과 같다: 결제 화면 이용권·월정석·코인 복원 → 카드. 카드 환불이 실패하면 증빙 claim 을 풀지 않고
// 표시도 하지 않아 다음 크론이 다시 시도한다. 이용권·월정석·코인 복원은 각자 표지로 멱등이다.
async function settleZiweiRetryRefund(env, { id, userId }, model = ZiweiAiConsultation, now = Date.now()) {
  const owner = { id: clean(id, 120), userId };
  const fresh = await model.findOne(owner).lean();
  const meta = fresh?.llmMeta;
  if (!fresh || fresh.status !== "generation_failed" || !meta?.retryable || !meta.refundEligibleAt || fresh.accessSource === "toss"
    || (fresh.serviceType && fresh.serviceType !== SERVICE_KEY)) return { refundStatus: "skipped" };
  if (meta.retryable.refundSettledAt) return { refundStatus: clean(meta.retryable.refundStatus) || "requested" };
  const access = meta.retryable.access || {};
  const auth = { userId: fresh.userId };
  const idempotencyKey = clean(fresh.idempotencyKey, 180);
  const error = Object.assign(new Error("retry closed without delivery"), { code: clean(meta.retryable.refundReason || "RETRY_REFUND", 80) });
  const restored = await restorePrepaidAccessOnFailure({ userId: fresh.userId, access, idempotencyKey, pricing: getPricing(), error });
  const card = await refundCardPaymentOnFailure(env, auth, access, error);
  // restored === null: 이용권·월정석·코인 복원이 실패했다 — 카드 실패와 같이 표시·claim 해제 없이 두어 다음 크론이 다시 시도한다.
  if (card?.refundFailed || restored === null) return { refundStatus: "failed" };
  await releaseRequestBillingEvidence(env, { userId: clean(fresh.userId), requestId: idempotencyKey, evidenceIds: access.claimEvidenceIds })
    .catch(releaseError => logZiweiAi("Retry evidence release failed", { message: clean(releaseError?.message || releaseError, 300) }, "warn"));
  const refundStatus = restored || card?.refunded ? "refunded" : "not_required";
  await model.updateOne({ ...owner, status: "generation_failed" }, { $set: {
    "llmMeta.retryable.refundSettledAt": new Date(now).toISOString(), "llmMeta.retryable.refundStatus": refundStatus } });
  logStuckSettled({ service: "ziwei-ai", sessionId: owner.id, outcome: "retry_refund", refundStatus });
  return { refundStatus };
}
// 환불 크론: 창이 지난 보류(다시 연 뒤 방치된 건 포함)를 닫고, 환불 대상으로 넘어간 건을 한 번씩 정산한다.
// 자미두수는 lockedAt 대신 generationLease(120초) + updatedAt 으로 생성 중을 표시하므로 isLive 로 살아 있는 생성을 제외한다.
export async function settleDueZiweiRetryRefunds(env, { now = Date.now(), model = ZiweiAiConsultation, limit = 5 } = {}) {
  await connectDb(env);
  const outcomes = [];
  const isLive = (doc, at) => ["generating", "partial"].includes(doc.status) && at - new Date(doc.updatedAt || 0).getTime() < STUCK_LIVE_LEASE_MS;
  try { await expireRetryableConsultations(model, now, { isLive }); }
  catch { outcomes.push({ service: "ziwei-ai", refundStatus: "pending" }); }
  const due = await model.find({ status: "generation_failed", "llmMeta.retryable": { $exists: true }, "llmMeta.refundEligibleAt": { $exists: true },
    "llmMeta.retryable.refundSettledAt": { $exists: false }, accessSource: { $ne: "toss" }, userId: { $exists: true, $ne: null } })
    .sort({ updatedAt: 1 }).limit(limit).select("id userId").lean();
  for (const doc of due) {
    try { outcomes.push({ service: "ziwei-ai", refundStatus: (await settleZiweiRetryRefund(env, doc, model, now)).refundStatus }); }
    catch { outcomes.push({ service: "ziwei-ai", refundStatus: "pending" }); }
  }
  return outcomes;
}

// 2026-11-22 D: 복구 크론의 정체 확정(다시 시도 우선). 창 안은 다시 시도 가능 상태로 두고(묶음 보존), 창이 지나면 기존 보류 환불로 1회 정산.
// 크론 문서에는 접근 증빙이 없어 저장된 요청 본문으로 기존 접근 판정을 다시 돌린다. 증빙을 못 찾은 선결제 건은 확정하지 않는다(pending).
export async function settleStuckDelivery(env, { doc, now = Date.now(), model } = {}) {
  await connectDb(env);
  const target = model || ZiweiAiConsultation;
  return settleStuckRetryFirst({ service: "ziwei-ai", model: target, doc, now, failedFields: { generationLease: "" },
    isLive: (fresh, at) => at - new Date(fresh.updatedAt || 0).getTime() < STUCK_LIVE_LEASE_MS,
    hold: fresh => fresh.accessSource !== "toss",
    snapshot: async fresh => {
      const body = { ...(fresh.llmMeta?.resumeBody || {}), accessToken: undefined };
      const normalized = normalizeConsultationInput(body);
      if (!normalized.ok) throw new Error("stored request invalid");
      const request = new Request("https://internal.invalid/api/ziwei-ai/stuck", { method: "POST" });
      const access = await resolveStartAccess({ request, env, auth: { userId: String(fresh.userId) }, body, normalized, pricing: getPricing(), idempotencyKey: clean(fresh.idempotencyKey, 180) });
      if (access?.ok) return ziweiRefundAccessSnapshot(access);
      if (fresh.accessType !== "pass") throw new Error("billing evidence not found");
      // 감사 B1: 재판정이 거절돼도 결제창이 이미 차감한 이용권은 요청 키로 되돌릴 수 있게 남긴다(refundId 멱등).
      return { accessType: "pass", prepaid: true, evidenceType: "pass" };
    },
    settleRefund: owner => settleZiweiRetryRefund(env, owner, target, now) });
}

export async function handleZiweiAiRoutes(request, env = {}, ctx = null) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/ziwei-ai");

  try {
    if (method === "GET" && path === "/result") return await (nativeTossContext(request) ? handleTossZiweiResult(request, env) : handleWebZiweiResult(request, env));
    if (method === "POST" && path === "/basis") return await handleBasis(request, env);
    if (method === "POST" && (path === "/prepare" || path === "/ensure-access")) {
      return await handleEnsureAccess(request, env, path === "/prepare" ? "/api/ziwei-ai/prepare" : "/api/ziwei-ai/ensure-access");
    }
    // 🔴 ctx(ExecutionContext)를 넘기지 않는다 — handleStart 의 4번째 인자는 recoveryAuth 라서 ctx 가 로그인 사용자 자리에 들어간다(2026-11-21).
    if (method === "POST" && (path === "/generate" || path === "/start")) {
      return await handleStart(request, env, path === "/generate" ? "/api/ziwei-ai/generate" : "/api/ziwei-ai/start");
    }
    if (method === "POST" && path === "/retry") return await handleRetry(request, env);
    if (method === "POST" && path === "/refund-request") return await handleRefundRequest(request, env);
    if (["GET", "POST"].includes(method)) return notFound();
    return methodNotAllowed();
  } catch (error) {
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    if (nativeTossContext(request) && error?.status) return json({ ok: false, reason: error.code || 'ACCESS_DENIED' }, { status: error.status });
    console.error("[ziwei-ai]", clean(error?.code || error?.message || error, 500));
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

// Validate the original input and retain the existing price before any Toss purchase.
// This contract alone does not approve or enable an in-app product.
export function nativeZiweiContract(body) {
  const normalized = normalizeConsultationInput(body || {});
  const requestId = clean(body?.idempotencyKey || body?.requestId, 180);
  if (!normalized.ok || requestId.length < 12) throw Object.assign(new Error('상담 입력을 다시 확인해 주세요.'), { status: 400 });
  return { requestId, resultId: requestId, featureKey: FEATURE_KEY, inputHash: normalized.inputHash, pricing: getPricing().pricing };
}
// Persist the same calculation snapshot used by the original web protocol before
// returning a purchasable intent. No payment or consultation generation occurs.
// Toss 구매 의도를 만들기 전에 같은 생시 규칙을 본다. 같은 키로 이미 시작한 요청은 통과한다.
export async function nativeZiweiBirthTimeBlocked(env, auth, body) {
  const normalized = normalizeConsultationInput(body || {});
  if (!normalized.ok) return false;
  return unknownBirthTimeBlocked(env, auth.userId, normalized, clean(body?.idempotencyKey || body?.requestId, 180));
}
export async function prepareNativeZiweiCalculation(env, auth, body) {
  const contract = nativeZiweiContract(body);
  const normalized = normalizeConsultationInput(body);
  await connectDb(env);
  const existing = await ZiweiAiConsultation.findOne({ userId: clean(auth.userId), idempotencyKey: contract.requestId }).lean();
  if (existing && (existing.accessSource !== 'toss' || existing.inputHash !== contract.inputHash || (existing.serviceType && existing.serviceType !== SERVICE_KEY))) {
    throw Object.assign(new Error('REQUEST_INPUT_MISMATCH'), { code: 'REQUEST_INPUT_MISMATCH', status: 409 });
  }
  await resolveZiweiPreparation({ model: ZiweiCalculationPreparation, userId: clean(auth.userId), requestId: contract.requestId, inputHash: normalized.inputHash, input: normalized.input, rawBody: body, existing, action: 'prepare', year: new Date().getFullYear(), calendarAuthorityV2: env?.ZIWEI_CALENDAR_AUTHORITY_V2 === 'true' });
}
export async function nativeZiweiStoredState(env, userId, resultId, lookup = 'either') {
  const owner = { userId: String(userId), serviceType: SERVICE_KEY };
  const filter = lookup === 'request' ? { ...owner, idempotencyKey: resultId } : lookup === 'id' ? { ...owner, id: resultId } : { ...owner, $or: [{ id: resultId }, { idempotencyKey: resultId }] };
  return withMongoRetry(env, () => ZiweiAiConsultation.findOne(filter).lean());
}

export const __ziweiAiTestUtils = {
  FEATURE_KEY,
  SERVICE_KEY,
  verifyPaymentForStart,
  normalizeConsultationInput,
  buildFirstPrompt,
  buildSystemPrompt,
  buildCanonicalZiweiFacts,
  buildZiweiAnalysisBasis,
  resolveSihuaPlacements,
  enforceZiweiChartFacts,
  describeZiweiGroundingIssues,
  GROUNDING_ISSUE_SECTION_GROUP,
  resolveGroundingRetryGroupIds,
  cleanForbiddenResult,
  countStructuredConsultationBodyChars,
  MIN_INITIAL_CONSULTATION_BODY_CHARS,
  MAX_INITIAL_CONSULTATION_BODY_CHARS,
  // 섹션 그룹 병렬 생성
  SECTION_GROUP_SPECS,
  ZIWEI_V2_GROUP_SPECS,
  ZIWEI_V2_PLAN,
  SECTION_GROUP_TARGET_TOKENS,
  SECTION_GROUP_MAX_OVER_TARGET,
  SECTION_GROUP_TIMEOUT_MS,
  SECTION_GROUP_RETRY_RATIO,
  INITIAL_CONSULTATION_DEADLINE_MS,
  GENERATING_FRESHNESS_MS,
  buildSectionCharTargets,
  buildSectionGroupPrompt,
  supplementZiweiTraits,
  resolveSystemPrompt,
  buildMetaPrompt,
  ziweiRemedyCases,
  ziweiRemedyBlock,
  ziweiPromptWithinRemedyBudget,
  ZIWEI_REMEDY_MAX_CHARS,
  ZIWEI_REMEDY_PROMPT_BUDGET,
  parseSectionsFromGroupText,
  countSectionChars,
  collectZiweiCrossSectionDuplicates,
  buildZiweiDuplicateInstruction,
  GROUP_DUPLICATE_LIMIT,
  CROSS_SECTION_DUPLICATE_MIN_SENTENCE,
};

// Internal cron continuation: only a stored owner/id is accepted, never client input.
// The normal handler rereads that owner's record and rechecks existing payment proof.
export async function resumeConsultationOnServer(env, doc) {
  if (!doc?.userId || !doc.id) throw new Error("RECOVERY_doc.id_REQUIRED");
  const request = new Request("https://internal.invalid/api/ziwei-ai/resume", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ resumeSessionId: String(doc.id) }) });
  const stored = await nativeZiweiStoredState(env, String(doc.userId), String(doc.id), 'id');
  if (stored?.accessSource === 'toss') {
    const { bindNativeZiweiRecovery } = await import('../toss/native-ziwei.js');
    if (!await bindNativeZiweiRecovery(request, env, stored)) throw new Error('TOSS_RECOVERY_INTENT_MISSING');
  }
  return handleStart(request, env, undefined, nativeTossContext(request)?.auth || { userId: String(doc.userId) });
}
export async function recoverUnstartedNativeConsultations(env, options) {
  const { bootstrapNativeZiweiOrders } = await import('../toss/native-ziwei.js');
  return bootstrapNativeZiweiOrders(env, options);
}

// Trusted server entry: input and owner come from the immutable preparation, never queue claims.
export async function startPreparedConsultationOnServer(env, intent) {
  if (intent?.service !== 'ziwei-ai' || !intent.userId) throw new Error('PREPARED_DELIVERY_OWNER_REQUIRED');
  const request = preparedGgulRequest(env, intent, '/api/ziwei-ai/start');
  return handleStart(request, env, undefined, { userId: intent.userId, requireExisting: true });
}
