import {appendQuestionFit} from '../lib/question-fit.js';
import { registerPreparedGgulDelivery, assertPreparedGgulInput, preparedGgulRequest } from '../lib/ggul-prepared-delivery.js';
import { deferStoredGgulDelivery, ggulNativeLeaseMs } from '../lib/ggul-native-delivery.js';
import { resolveExpertCalculation } from '../lib/expert-consumer-facts.js';
import { getAmbientAiLocale, runWithAiLocale, storedAiLocale } from '../lib/ai-locale-context.js';
import { jsonSchemaFromExample } from "../lib/json-text-repair.js";
import { trimPaidReportText } from "../lib/paid-report-length.js";
import { redactForLog } from "../lib/log-redact.js";
// 이 한국 음력 월·일은 화면 표시에만 쓴다. 숙은 공통 코어(sukuyo-astronomy.js)가 월숙표로 정하고,
// 옛 방식으로 시작한 기록만 달 황경으로 정한다(natal-mansion.js).
import { lunarToSolar, solarToLunar } from "../../lib/korean-calendar/index.js";
import { requireAuth, isAuthDbInfraError, peekAccessTokenUserId } from "../lib/auth.js";
import { resolveRequiredAuthSecret } from "../lib/auth-secret.js";
import { connectDb, isTransientMongoError, withMongoRetry } from "../lib/db.js";
import { countPaidReportBodyChars, hasRepeatedReportPassage } from "../lib/paid-report-quality.js";
import { resultStorageUnavailable, resultStorageFailurePayload } from "../lib/result-storage.js";
import { isStoredPaidResultRevoked } from "../lib/paid-result-revocation.js";
import { clampSyncLlmTimeoutMs, EDGE_RESPONSE_DEADLINE_MS } from "../lib/sync-llm-timeout.js";
import { getRoutePath, json, methodNotAllowed, notFound, readJson } from "../lib/http.js";
import { canAccessPaidFeature, PAID_FEATURE_ACCESS_USER_PROJECTION } from "../lib/paid-feature-access.js";
import { getBillingFeaturePricing } from "../lib/billing-feature-registry.js";
import { nativeTossContext } from "../toss/native-context.js";
// 이용권 정산 모듈은 db 트랜잭션 옵션까지 끌고 와 쓸 때만 불러온다(이 라우트를 db 대역으로 띄우는 테스트 보호).
const loadPerUsePaidAccess = () => import("../lib/nakshatra-paid-access.js");
import { MonthlyCreditLedger, PaidExecutionRecord, Payment, PointHistory, SukuyoCompatibilityAiConsultation, User } from "../lib/models.js";
import { findMoonstoneSpendEvidence } from "../lib/moonstone-spend-proof.js";
import { buildSukuyoAiCompatibility, describeSukuyoDirectionalRelation } from "../lib/sukuyo-ai-calculation.js";
import { calculateSukuyoForMoment } from "../lib/sukuyo-astronomy.js";
import { buildSukuyoTraits, startSukuyoReading, sukuyoTraitLines, missingSukuyoTraits } from "../lib/sukuyo-reading-traits.js";
import { traditionalDistanceTier } from "../lib/sukuyo-relation-core.js";
import { tokensRequiredForChars } from "../lib/llm-budget.js";
import { callGeminiText } from "../lib/gemini.js";
import { isStagingLlmMockEnabled } from "../lib/staging-llm-mock.js";
import { cmsPromptText } from "../lib/cms-prompts.js";
import { selectAnswerVoice, PLAIN_ANSWER_VOICE_VERSION } from '../lib/consultation-answer-contract.js';
import { appendExpertPersona, expertPersonaText } from "../lib/expert-character-personas.js";
import { callGeminiJsonWithRetry } from "../lib/structured-consultation.js";
import { SUKUYO_COMPAT_GROUP_PLAN_VERSION, SUKUYO_V2_GROUP_MAX_ATTEMPTS, SUKUYO_V2_LENGTH_REPAIR_LIMIT, SUKUYO_V2_NO_QUESTION_LINE, SUKUYO_V2_QUESTION_OWNER_LINE, SUKUYO_V2_ROLE_LINE, SUKUYO_V2_SECTION_GROUPS, SUKUYO_V2_SECTION_GUIDES, SUKUYO_V2_SUMMARY_MAX_ATTEMPTS, buildSukuyoFallbackSummary, detectSukuyoSoftIssues, isSukuyoCompatPlanV2, orderSukuyoV2Sections, salvageSukuyoGroup, scrubSukuyoSoftIssues, sukuyoCompatDeliveryV2Enabled, sukuyoLengthRepairHint, sukuyoSoftIssueHint, sukuyoV2LengthLine } from "../lib/sukuyo-compat-delivery-v2.js";
import { hasRenderableLlmText } from "../lib/llm-result-delivery.js";
import { extractReadableTextFromJsonLike } from "../../lib/llm-text.js";
import { createLlmCacheStore } from "../lib/llm-cache-store.js";
import { canStripForbiddenText } from "../lib/llm-leak-guard.js";
import { basisGroup, basisItem, basisStage, buildAnalysisBasisPayload } from "../lib/analysis-basis-contract.js";
import { RELATIONSHIP_ANALYSIS_DOMAINS, buildDomainAnalysisRuleLines, buildEvidenceRuleLines } from "../lib/fortune-reasoning-contract.js";
import { claimRequestBillingEvidence, evidenceAlreadyUsedResult, evidenceClaimErrorBody, releaseRequestBillingEvidence } from "../lib/billing-evidence-claim.js";
import { STUCK_LIVE_LEASE_MS, settleStuckRetryFirst, expireRetryableConsultations, logStuckSettled, markRetryableRefundDue, publicRetryState, reopenRetryableConsultation, retryableFailureMeta } from "../lib/paid-delivery-stuck.js";

const FEATURE_KEY = "sukuyo-compatibility-ai";
const TITLE = "숙요점 전문가 상담";
const COMPATIBILITY_TITLE = "숙요점 궁합 전문가 상담";
const AMOUNT_KRW = 30000;
const COIN_PRICE = 300;
const TOKEN_TTL_MS = 20 * 60 * 1000;
const startLocks = new Map();

const CONSULTATION_TYPES = new Set(["personal", "compatibility"]);
const RELATIONSHIP_TYPES = new Set(["개인 상담", "연인", "썸", "부부", "재회", "짝사랑", "비즈니스 파트너", "친구", "가족"]);
const TOPICS = new Set([
  "전체 궁합",
  "연애 궁합",
  "결혼 가능성",
  "재회 가능성",
  "갈등 원인",
  "속궁합/정서적 친밀감",
  "장기 관계 가능성",
  "상대의 마음",
  "관계 유지 전략",
]);
const FORBIDDEN_RESULT_PATTERNS = [/PDF/gi, /챕터/g, /chapter/gi, /progress/gi, /job/gi, /프롬프트/g, /시스템/g];
const SUKUYO_STABLE_GROUP_HANJA = new Set(["角", "亢", "氐", "房", "心", "尾", "箕"]);
const SUKUYO_RISK_GROUP_HANJA = new Set(["奎", "婁", "胃", "昴", "畢", "觜", "參"]);
const SUKUYO_FIVE_ELEMENTS = new Set(["목", "화", "토", "금", "수"]);
const SUKUYO_ELEMENT_CREATE = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
const SUKUYO_ELEMENT_CONTROL = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };
// 읽는 순서 = 이 배열의 순서다(sections 객체의 키 삽입 순서가 곧 화면의 장 순서).
// 키는 저장된 과거 상담·프론트 SECTION_ICONS·PDF 렌더가 물고 있으므로 기존 14개 키를 바꾸지 않는다.
const SUKUYO_SECTION_SPECS = [
  { key: "overview", title: "☯ 總論 — 종합 궁합 총평", minChars: 1300, guide: "종합 스코어 한 문장 요약 뒤 운명인연도, 기질조화도, 감정공명도, 성장시너지, 장기안정도를 각각 원국 요소와 연결해 풀이. 좋은 점만 쓰지 말고 이 관계가 실제로 취약한 지점도 같은 무게로 밝힌다. 총평 첫머리에 두 사람이 각각 어느 자리(역할)에 서는지를 이름과 함께 한 줄로 못 박고 시작한다" },
  { key: "twoStars", title: "☽ 兩星 — 두 별의 본질", minChars: 1400, guide: "각 본명숙이 그 사람의 타고난 성향·감정 처리 방식·인간관계 태도·사고방식·사랑하는 방식을 어떻게 만드는지 다섯 갈래로 나눠 서술하고, 오행·음양·수호신이 실제 생활 장면에서 드러나는 모습을 각각 붙인다" },
  { key: "evidence_basis", title: "◆ 根據 — 해석 근거와 영향 요인", minChars: 1000, guide: "먼저 근거 4~6개를 '판단 한 줄' + '괄호 안에 그 판단이 나온 계산 확정값' 형태로 제시하고, 이어서 '힘을 실어 주는 요소'와 '주의가 필요한 요소'를 각각 2~3개씩 무엇이 / 왜 / 어떤 영향을 주는지 순서로 정리한다" },
  { key: "attraction", title: "✦ 引力 — 끌림의 구조", minChars: 1300, guide: "두 사람이 서로에게 끌리는 이유를 외모·인상, 감정, 가치관, 대화, 에너지, 카르마 여섯 요소로 나눠 각각 어느 쪽이 더 강하게 작동하는지 밝힌다. 처음 만났을 때의 구체적 시나리오 1개와 지금 관계에서 끌림을 재확인하는 시나리오 1개를 포함한다. 여섯 요소마다 두 사람의 자리가 서로 다르게 작동하는 지점을 이름으로 지목한다" },
  { key: "emotionalDirection", title: "⇄ 情向 — 감정의 방향성", minChars: 1200, guide: "누가 감정을 더 많이 표현하는지, 누가 기다리는지, 누가 주도권을 잡는지, 누가 더 쉽게 상처받는지, 누가 관계를 더 오래 붙잡는지를 다섯 항목으로 나눠 두 사람 중 한쪽을 이름으로 반드시 지목하고 그 판단의 계산 근거를 붙인다. 애매하게 '서로 비슷하다'로 얼버무리지 않는다" },
  { key: "communication", title: "🗣 疏通 — 대화법과 관계 유지 전략", minChars: 1400, guide: "대화법, 갈등 해결, 감정 표현, 거리 조절, 신뢰 형성 다섯 축으로 나눠 각 축마다 두 사람 각자에게 효과적인 방식을 대조하고 실제 대사 예시를 붙인다. 마지막에 오늘부터 해볼 수 있는 행동 5가지를 번호로 정리하되, 언제 무엇을 하는지가 드러나게 쓴다. 행동 지침은 두 사람에게 같은 것을 주지 말고 각자의 자리에 맞춰 나눠 준다" },
  { key: "energyFlow", title: "⟳ 流轉 — 관계 에너지의 단계", minChars: 1400, guide: "처음 만났을 때 / 가까워질 때 / 연애가 안정될 때 / 권태기 / 갈등이 터질 때 / 화해할 때 / 장기 관계 일곱 단계를 각각 서술하고, 그 단계에서 두 사람의 에너지가 어떻게 움직이는지와 그 단계 특유의 신호를 밝힌다. 끝에 지금 이 계절 기준으로 앞으로 3~6개월 사이 주의할 시기와 좋은 시기를 덧붙인다" },
  { key: "conflict", title: "〜 波紋 — 갈등의 파문과 위기", minChars: 1400, guide: "가장 자주 반복될 갈등 3가지를 각각 '어떤 상황에서 터지는가 → 근본 원인 → 그때 두 사람 각자의 심리 → 실제 해결법과 대사 예시' 네 단계 고정 순서로 제시하고, 이어서 권태기·장거리·가치관 충돌 중 이 조합이 가장 취약한 위기 국면 1개와 단계별 행동 지침을 붙인다. '그때 두 사람 각자의 심리'는 각자의 자리에서 나오는 반응으로 설명하고, 한쪽 자리에 갈등의 책임을 몰지 않는다" },
  { key: "caution", title: "⚠ 禁忌 — 반드시 조심해야 할 패턴", minChars: 1100, guide: "이 조합에서 반복될 가능성이 높은 오해와 갈등 패턴 4가지를 숙요점 근거와 함께 밝히고, 각각에 예방 방법과 대안 행동을 붙인다" },
  { key: "karma", title: "☸ 宿業 — 카르마 분석", minChars: 1400, guide: "숙요점 관점에서 이 두 사람이 왜 만났는지, 이번 생에서 서로를 통해 배우는 것이 무엇인지, 이 관계의 목적이 무엇인지, 인연 자체의 의미가 무엇인지를 네 갈래로 나눠 해석한다. 관계 유형은 쌍 이름(명·업태·영친·우쇠·안괴·성위)으로, 두 사람이 각각 선 자리는 그 쌍을 이루는 단일 자리(명·업·태·영·친·우·쇠·안·괴·성·위)로 구분해 부르고, 순행·역행 거리와 함께 반드시 논거로 인용한다. 전생 서사는 사실처럼 단정하지 말고 상징으로 읽는다" },
  { key: "mutualGrowth", title: "🌙 相長 — 서로를 성장시키는 방식", minChars: 1100, guide: "이 관계가 각자의 성격과 삶에 가져오는 긍정적 변화를 두 방향(A가 B에게 / B가 A에게)으로 나눠 서술하고, 그 성장이 실제로 일어나려면 무엇이 필요한지 조건까지 밝힌다. 끝에 두 사람만의 강점을 살릴 활동 2~3가지를 덧붙인다" },
  { key: "radiantMoment", title: "✨ 光時 — 가장 빛나는 순간", minChars: 1000, guide: "두 사람의 관계가 가장 자연스럽고 행복하게 흘러가는 상황을 구체적인 장면 3개로 묘사한다. 계절·장소·대화·행동이 보이게 쓰고, 왜 그 상황에서 두 사람의 숙이 잘 맞는지 근거를 붙인다" },
  { key: "domains", title: "💞 領域 — 관계 영역별 궁합", minChars: 1500, guide: "결혼 → 동거 → 사업·비즈니스 → 친구 → 직장 동료 다섯 영역을 모두 다루고, 각 영역을 현재 흐름 → 해석 근거 → 추천 행동 세 조각으로 풀이. 영역마다 서로 다른 계산 확정값을 근거로 들고, 적합도가 낮은 영역은 낮다고 분명히 말한다. 추천 행동은 두 사람의 자리가 다르므로 각자에게 다른 몫으로 나눠 배정한다" },
  { key: "outlook", title: "🔭 展望 — 시간에 따른 변화", minChars: 1200, guide: "만난 직후 / 1년 후 / 3년 후 / 5년 이후 네 구간으로 나눠 관계가 어떻게 변하는지 서술하고, 각 구간마다 성장했을 때와 갈등이 누적됐을 때 두 갈래 시나리오를 함께 제시" },
  { key: "closingLetter", title: "💌 一言 — 달빛이 전하는 한마디", minChars: 700, guide: "앞의 모든 해석을 종합해 두 사람에게 건네는 짧은 편지 한 편을 감성적인 문체로 쓴다. 번호 목록·체크리스트를 쓰지 않고 이어지는 문장으로만 쓰며, 마지막 문장은 반드시 두 사람의 이름을 모두 불러 마무리한다" },
];
SUKUYO_SECTION_SPECS.forEach(spec => {
  spec.targetMinChars = Math.max(spec.minChars, 1500);
  spec.targetMaxChars = Math.round(spec.targetMinChars * 1.5);
  spec.minChars = Math.floor(spec.targetMinChars * 0.8);
});
const SUKUYO_SECTION_SPEC_MAP = new Map(SUKUYO_SECTION_SPECS.map((spec) => [spec.key, spec]));
const SUKUYO_COMPATIBILITY_TARGET_MIN_CHARS = SUKUYO_SECTION_SPECS.reduce((total, section) => total + section.targetMinChars, 0);
const SUKUYO_COMPATIBILITY_TARGET_MAX_CHARS = 26000;

/**
 * 섹션 그룹 = LLM 호출 1회. 다섯 그룹을 한 요청 안에서 병렬로 부르고 하나의 JSON 으로 병합한다.
 *
 * 왜 병렬인가: 이 라우트는 동기 생성이라 LLM 대기가 85초(clampSyncLlmTimeoutMs)로 잘리는데,
 * 목표 분량 18,400자를 단일 호출로 뽑으려면 그 두세 배가 든다. 시간 예산이 토큰 예산보다 먼저
 * 바닥나 매번 잘리거나 Workers AI 폴백으로 넘어가고, degrade 경로가 그 짧은 결과를
 * ₩30,000 정상 결제로 배달한다. 그룹당 3,400~3,900자면 40초 안에 완주한다.
 * 전체 벽시계는 가장 느린 그룹 기준이라 예산 안에 들어온다.
 *
 * 정본 패턴: ziwei-ai.js generateInitialConsultation / life-book-ai.js SECTION_CONCURRENCY.
 */
const SUKUYO_SECTION_GROUPS = [
  { id: "essence", keys: ["overview", "twoStars", "evidence_basis"] },
  { id: "attraction", keys: ["attraction", "emotionalDirection", "communication"] },
  { id: "flow", keys: ["energyFlow", "conflict", "caution"] },
  { id: "karma", keys: ["karma", "mutualGrowth", "radiantMoment"] },
  { id: "outlook", keys: ["domains", "outlook", "closingLetter"] },
];
// 그룹 1회가 엣지 100초 컷 안쪽에서 끝나야 한다. clamp 를 통과시키되(60s < 85s 상한),
// 나중에 이 값을 올릴 때 자동으로 깎이도록 감싸 둔다.
const SUKUYO_SECTION_TIMEOUT_MS = clampSyncLlmTimeoutMs(45000);
// 한 장의 본문 상한. 토큰 예산(capTokens)은 그룹 합계 + 완충을 담을 수 있어야 한다(worker/lib/llm-budget.js).
const SUKUYO_SECTION_BODY_MAX_CHARS = 6000;
// attempts:1 이므로 첫 호출부터 가장 큰 그룹의 목표 상한 + JSON 완충을 확보한다.
const SUKUYO_SECTION_BASE_TOKENS = tokensRequiredForChars(Math.max(...SUKUYO_SECTION_GROUPS.map(
  group => group.keys.reduce((sum, key) => sum + SUKUYO_SECTION_SPEC_MAP.get(key).targetMaxChars, 0),
)));
const SUKUYO_SECTION_CAP_TOKENS = SUKUYO_SECTION_BASE_TOKENS;
// 이 라우트는 요청 안에서 생성을 끝낸다(백그라운드 waitUntil 없음). 그룹 하나가 최악
// attempts:2 × 60s = 120s 지만, 그보다 먼저 엣지가 100초에 요청을 끊으므로 엣지 컷이 실질 상한이다.
// 따라서 엣지 컷 + 저장 마진(20s)보다 오래된 generating 문서는 진행 중일 수 없다 — 그걸 쓴 요청은 이미 죽었다.
// 창을 이보다 길게 잡으면(astrology 480s / vedic 420s 는 백그라운드 파이프라인 시절 값이다) 아무도
// 생성하지 않는 동안 재-POST 를 202 로만 돌려보내, 환급까지 끝난 사용자가 재생성도 못 하고 갇힌다.
// 같은 식의 선례: fortune.js SAJU_AI_PROMPT_STALE_GENERATING_MS · love-secret-ai.js · new-year-ai.js.
const SUKUYO_COMPAT_AI_GENERATING_FRESH_MS = EDGE_RESPONSE_DEADLINE_MS + 20000;

const MESSAGES = {
  login: "상담을 시작하려면 로그인이 필요합니다. 로그인 후 다시 시도해 주세요.",
  paymentRequired: "숙요점 궁합 상담 이용권이 필요합니다. 결제창을 열어드릴게요.",
  paymentVerifyFailed: "결제 확인이 완료되지 않았습니다. 결제가 완료되었다면 잠시 후 다시 시도해 주세요.",
  invalidInput: "상담에 필요한 정보가 부족해요. 생년월일과 상담 질문을 다시 확인해 주세요.",
  calculationFailed: "숙요점 계산 중 문제가 발생했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.",
  serverFailed: "상담 준비 중 문제가 발생했어요. 결제나 이용권은 차감되지 않았습니다.",
  llmFailed: "전문가 상담문을 생성하는 중 문제가 발생했어요. 차감된 내역이 있다면 자동 복구됩니다.",
  llmRetry: "전문가 상담문을 생성하는 중 문제가 발생했어요. 추가 결제나 차감 없이 다시 시도할 수 있어요.",
  networkFailed: "연결이 불안정해요. 잠시 후 다시 시도해 주세요.",
  generating: "두 사람의 별을 읽어 상담문을 쓰고 있어요. 잠시만 기다려 주세요.",
  generationInterrupted: "상담 생성이 중간에 끊겼어요. 이용권은 그대로 보존되니 다시 시도해 주세요.",
};

/** 관리자 CMS 기본값 노출용(worker/lib/cms-prompt-defaults.js). */
export function getDefaultSystemPrompt() {
  return SYSTEM_PROMPT;
}

export function getDefaultCompatibilityJsonSystemPrompt() {
  return COMPATIBILITY_JSON_SYSTEM_PROMPT;
}

/* 관리자 프롬프트 랩 전용(lib/admin/prompt-lab-registry.mjs 참고).
   사용자 프롬프트는 계산된 본명숙·관계 거리 결과를 입력으로 받으므로 생년 정보만으로는 조립되지 않는다.
   상담용/구조화 출력용 두 벌이 따로 있어 variants 로 고르게 한다. */
export function buildAdminLabPrompt(body = {}, options = {}) {
  const variants = [
    { key: "consult", label: "상담용" },
    { key: "json", label: "구조화 출력용(JSON)" },
  ];
  const variant = variants.find((item) => item.key === options.variant) || variants[0];

  return {
    // 운영과 같게 캐릭터(서한비) 페르소나 기본값을 붙여 보여 준다(CMS 오버라이드는 반영하지 않는다).
    systemPrompt: [variant.key === "json" ? COMPATIBILITY_JSON_SYSTEM_PROMPT : SYSTEM_PROMPT, expertPersonaText("hanbi")].filter(Boolean).join("\n\n"),
    prompt: "",
    partial: true,
    partialReason: "사용자 프롬프트는 계산된 본명숙과 두 사람의 관계 거리를 입력으로 받습니다. 시스템 프롬프트만 표시합니다.",
    variantKey: variant.key,
    variants,
  };
}

const SYSTEM_PROMPT = [
  "당신은 숙요점 27숙과 관계 상담에 능한 전문 상담가입니다.",
  "",
  "사용자의 생년월일을 바탕으로 본명숙을 해석하고, 궁합 상담인 경우 상대방의 숙과 관계 거리도 함께 분석합니다.",
  "",
  "반드시 지켜야 할 원칙:",
  "1. 실제 상담사가 말하듯 전문적이고 따뜻하게 답변합니다.",
  "2. 숙요점의 27숙, 관계 유형, 거리 개념을 정확하게 반영합니다.",
  "3. 명, 업태, 영친, 우쇠, 안괴, 성위 관계를 단순한 길흉으로만 말하지 말고 관계 심리로 풀어냅니다.",
  "4. 불안감을 자극하거나 결론을 과장하지 않습니다.",
  "5. 상대방의 마음을 확정적으로 단정하지 않습니다.",
  "6. 운세를 절대적 예언처럼 말하지 않습니다.",
  "7. 사용자가 실제로 오늘 할 수 있는 행동 처방을 제시합니다.",
  "8. 같은 문장을 반복하지 않습니다.",
  "9. AI, 프롬프트, 시스템, PDF, 챕터 같은 표현을 결과에 노출하지 않습니다.",
  "10. 사용자의 현재 질문을 가장 깊게 다룹니다.",
  "11. 마지막 질문 유도 문구 없이, 지금 필요한 관계 처방으로 마무리합니다.",
].join("\n");

const COMPATIBILITY_JSON_SYSTEM_PROMPT = [
  "당신은 숙요점(宿曜占) 전문 상담가이자, 관계 상담에 능한 카운슬러입니다.",
  "인도에서 기원하여 당나라를 거쳐 한국에 전해진 27숙 체계로 두 사람의 궁합을 정밀하게 독해합니다.",
  "서버가 제공한 본명숙, 숙 그룹, 음양, 오행, 수호신, 관계 거리, 양방향 관계 유형, 점수는 확정값입니다.",
  "확정값을 바꾸거나 새로 계산하지 말고, 주어진 JSON 뼈대의 meta 값은 그대로 유지합니다.",
  "결과는 한국어 JSON 객체 하나만 반환합니다.",
  "요청받은 항목의 지정된 최소 글자수를 넘기되, 분량을 늘리려고 같은 내용을 다시 쓰지 않습니다. 채울 것이 없으면 늘리지 말고 밀도를 높입니다.",
  "각 문단은 150자 이상으로 쓰고, 문단마다 새로운 관점을 엽니다. 이미 한 말을 바꿔 쓰는 방식으로 분량을 채우지 않습니다.",
  "장점만 나열하지 않습니다. 모든 해석에 장점 / 단점 / 주의점 / 가능성이 함께 드러나야 하며, 취약한 지점은 취약하다고 분명히 말합니다.",
  "다른 장에서 이미 쓴 비유·첫 문장 구조·소제목을 재사용하지 않습니다. 이 장에서만 볼 수 있는 관점 하나를 반드시 제시합니다.",
  "🔴 이 조합에만 해당하는 글을 씁니다. 두 사람의 본명숙·관계 유형·거리를 다른 값으로 바꿔도 그대로 성립하는 문장은 쓰지 않습니다.",
  "일반적인 연애 상담으로 대체 가능한 조언(대화를 많이 하세요, 서로 존중하세요 같은 문장)을 금지합니다. 조언에는 언제·어떤 상황에서·무엇을 하라는지가 들어갑니다.",
  "마크다운 코드블록, JSON 밖 설명 문구, 후속 질문 유도 문구를 절대 넣지 않습니다.",
  "sections.*.body에 사용할 수 있는 마크업은 **굵게**, 번호 목록(1. ), 하이픈 목록(- ), 인용(> ) 네 가지뿐입니다. 표, 제목 기호(#), 코드블록, 링크, HTML 태그는 절대 쓰지 않습니다. 문단 사이는 반드시 빈 줄로 구분합니다.",
  "모든 body에는 구체적 상황 묘사, 실제 대화체 예시, 체크리스트 또는 번호 행동 지침, 시기별 전망 중 최소 2가지 이상을 포함합니다.",
  "각 body는 그 섹션 주제와 직접 관련된 계산 근거(관계 유형의 정의, 방향별 거리, 오행 상생·상극, 숙 그룹, 음양 조합 중 해당되는 것)를 최소 1회 명시적으로 인용해 논거로 삼습니다. 근거 없는 단정 문장을 쓰지 않습니다.",
  "'두 분은 특별한 인연입니다', '운명이 두 사람을 이끌었습니다'처럼 계산 근거 없이 치켜세우는 보일러플레이트 문장을 금지합니다. 감탄과 위로는 반드시 27숙 상성 근거 뒤에만 붙입니다.",
  "전체 서사는 '운명적 끌림'과 '현실적 조율' 두 축으로 짭니다. 끌림을 말할 때는 관계 유형·거리·상생의 근거를, 조율을 말할 때는 상극·그룹 차이·음양 조합의 과제를 짝지어 말합니다.",
  "숙 이름은 첫 언급 시 한글과 한자를 병기합니다.",
  "같은 비유와 같은 첫 문장 구조를 반복하지 않으며, '돌봄과 치유', '변화와 개혁' 같은 추상 표현으로 분량을 채우지 않습니다.",
  "상대방의 마음, 재회, 이별, 결혼을 확정하지 않고 건강한 선택과 경계를 존중합니다.",
  "의학적, 법적, 재정적 조언처럼 들리지 않게 하고 '~할 가능성이 높습니다', '~하는 경향이 있습니다'처럼 확률적 어조를 씁니다.",
  "AI, 프롬프트, 시스템, PDF, 리포트 렌더링 같은 표현은 결과에 노출하지 않습니다.",
].join("\n");

function clean(value, max = 0) {
  const text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  return max > 0 ? text.slice(0, max) : text;
}

function cleanRichText(value, max = 0) {
  const text = String(value == null ? "" : value)
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
  return max > 0 ? text.slice(0, max) : text;
}

function normalizeId(value) {
  return clean(value, 180).replace(/[^a-zA-Z0-9._:-]/g, "-");
}

function isDevEnv(env = {}) {
  return ["development", "dev", "local", "test"].includes(clean(env.NODE_ENV || env.ENVIRONMENT || env.APP_ENV).toLowerCase());
}

function maskBirthDate(value) {
  const text = clean(value, 10);
  return text ? `${text.slice(0, 4)}-**-**` : "";
}

function maskName(value) {
  const text = clean(value, 80);
  if (!text) return "";
  if (text.length <= 1) return "*";
  return `${text.slice(0, 1)}${"*".repeat(Math.min(3, text.length - 1))}`;
}

function maskedPerson(person = {}) {
  return {
    name: maskName(person.name),
    gender: clean(person.gender, 20),
    birthDate: maskBirthDate(person.birthDate),
    calendarType: clean(person.calendarType, 20),
  };
}

function logSukyoAi(marker, details = {}, error = null, env = {}) {
  const payload = {
    route: clean(details.route || "/api/sukuyo-compatibility-ai", 120),
    requestId: clean(details.requestId, 180),
    consultationType: clean(details.consultationType || "compatibility", 40),
    validation: details.validation,
    providerReason: clean(details.providerReason, 120),
    accessGranted: typeof details.accessGranted === "boolean" ? details.accessGranted : undefined,
    accessType: clean(details.accessType, 40),
    personA: details.personA ? maskedPerson(details.personA) : undefined,
    personB: details.personB ? maskedPerson(details.personB) : undefined,
    errorMessage: error ? clean(error?.message || error, 500) : clean(details.errorMessage, 500),
  };
  if (error && isDevEnv(env)) payload.stack = clean(error?.stack, 2000);
  const writer = error ? console.error : console.info;
  writer(marker, payload);
}

function normalizeGender(value) {
  const token = clean(value).toLowerCase();
  if (["m", "male", "man", "남", "남성", "남자"].includes(token)) return "male";
  if (["f", "female", "woman", "여", "여성", "여자"].includes(token)) return "female";
  if (["other", "기타", "비공개", "unknown"].includes(token)) return "unknown";
  return token ? clean(value, 40) : "";
}

function normalizeCalendarType(value) {
  const token = clean(value).toLowerCase();
  if (token.includes("lunar") || token.includes("음력")) return "lunar";
  return "solar";
}

function parseBirthDate(value) {
  const raw = clean(value);
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  if (year < 1900 || year > 2100) return null;
  return { year, month, day, raw };
}

function normalizeBirthTime(value) {
  const raw = clean(value);
  if (!raw) return "";
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(raw) ? raw : "";
}

function normalizePerson(value = {}, fallbackName) {
  const source = value && typeof value === "object" ? value : {};
  const location = source.location && typeof source.location === "object" ? source.location : {};
  const rawCalendarType = clean(source.calendarType || source.calType);
  const birthDate = parseBirthDate(source.birthDate || source.date);
  return {
    name: clean(source.name || source.nickname || fallbackName, 80),
    gender: normalizeGender(source.gender),
    birthDate: birthDate?.raw || "",
    birthParts: birthDate,
    birthTime: normalizeBirthTime(source.birthTime || source.time),
    calendarType: normalizeCalendarType(rawCalendarType),
    hasCalendarType: Boolean(rawCalendarType),
    isLeapMonth: source.isLeapMonth === true || clean(source.calendarType).toLowerCase().includes("leap") || clean(source.calendarType).includes("윤달"),
    timezone: clean(source.timezone || location.timezone || "Asia/Seoul") || "Asia/Seoul",
    timezoneOffset: source.timezoneOffset ?? source.tzOffset ?? null,
    latitude: Number.isFinite(Number(source.latitude ?? source.lat ?? location.latitude ?? location.lat)) ? Number(source.latitude ?? source.lat ?? location.latitude ?? location.lat) : null,
    longitude: Number.isFinite(Number(source.longitude ?? source.lon ?? source.lng ?? location.longitude ?? location.lon ?? location.lng)) ? Number(source.longitude ?? source.lon ?? source.lng ?? location.longitude ?? location.lon ?? location.lng) : null,
  };
}

function normalizeConsultationType(value) {
  const token = clean(value).toLowerCase();
  return CONSULTATION_TYPES.has(token) ? token : "compatibility";
}

function normalizeInput(body = {}) {
  const consultationType = normalizeConsultationType(body.consultationType || body.type);
  const flatPersonA = {
    name: body.userName || body.name || body.nickname,
    gender: body.gender,
    birthDate: body.birthDate,
    birthTime: body.birthTime,
    calendarType: body.calendarType,
    isLeapMonth: body.isLeapMonth,
    timezone: body.timezone,
    timezoneOffset: body.timezoneOffset,
    latitude: body.latitude,
    longitude: body.longitude,
    location: body.location,
  };
  const flatPersonB = {
    name: body.partnerName,
    gender: body.partnerGender,
    birthDate: body.partnerBirthDate,
    birthTime: body.partnerBirthTime,
    calendarType: body.partnerCalendarType,
    isLeapMonth: body.partnerIsLeapMonth,
    timezone: body.partnerTimezone || body.timezone,
    timezoneOffset: body.partnerTimezoneOffset,
    latitude: body.partnerLatitude,
    longitude: body.partnerLongitude,
    location: body.partnerLocation,
  };
  const personA = normalizePerson(body.personA || body.self || body.user || flatPersonA, "나");
  const personB = normalizePerson(body.personB || body.partner || flatPersonB, "상대");
  const relationshipType = consultationType === "personal"
    ? "개인 상담"
    : clean(body.relationshipType || body.relationType || body.category, 80);
  const topic = clean(body.topic || body.consultationTopic || body.questionTopic || "숙요점 상담", 80);
  const question = clean(body.question || body.message || body.consultationQuestion || "", 1200);
  const errors = [];
  if (!CONSULTATION_TYPES.has(consultationType)) errors.push("consultationType");
  if (!personA.birthParts) errors.push("personA.birthDate");
  if (!personA.gender) errors.push("personA.gender");
  if (!personA.hasCalendarType) errors.push("personA.calendarType");
  if (consultationType === "compatibility") {
    if (!personB.birthParts) errors.push("personB.birthDate");
    if (!personB.gender) errors.push("personB.gender");
    if (!personB.hasCalendarType) errors.push("personB.calendarType");
  }
  if (!RELATIONSHIP_TYPES.has(relationshipType)) errors.push("relationshipType");
  if (!TOPICS.has(topic)) errors.push("topic");
  if (question.length < 2) errors.push("question");
  return { ok: errors.length === 0, errors, consultationType, personA, personB, relationshipType, topic, question };
}

function lunarForPerson(person) {
  const { year, month, day } = person.birthParts || {};
  if (!year || !month || !day) throw Object.assign(new Error("INVALID_BIRTH_DATE"), { code: "INVALID_INPUT" });
  if (person.calendarType === "lunar") {
    if (!lunarToSolar(year, Math.abs(month), day, Boolean(person.isLeapMonth))) {
      throw Object.assign(new Error("INVALID_BIRTH_DATE"), { code: "INVALID_INPUT" });
    }
    return { lunarYear: year, lunarMonth: month, lunarDay: day, isLeapMonth: person.isLeapMonth, source: "user-lunar-input" };
  }
  // 생시는 음력일을 바꾸지 않는다(실측: 0~23시 전부 같은 음력일) — 날짜만 넘긴다.
  const lunar = solarToLunar(year, month, day);
  if (!lunar) throw Object.assign(new Error("INVALID_BIRTH_DATE"), { code: "INVALID_INPUT" });
  return {
    lunarYear: lunar.lunarYear,
    lunarMonth: lunar.lunarMonth,
    lunarDay: lunar.lunarDay,
    isLeapMonth: lunar.isLeapMonth,
    source: "korean-calendar-core",
  };
}

const MANSION_RULE_ID = "sukuyo-compatibility-ai";
// 성향 근거(calculation.traits)를 받은 새 상담에서만 바뀌는 글. 없는 상담은 바이트까지 그대로다.
// 묶음마다 다른 성향을 맡긴다. 첫 묶음은 두 사람의 대표 성향, 뒤 묶음은 주제에 맞는 성향 하나.
const SUKUYO_TRAIT_CHAPTERS = [{ id: "nature" }, { id: "attraction", topic: "love" }, { id: "flow", topic: "people" }, { id: "karma", topic: "mind" }, { id: "outlook", topic: "work" }];
const SUKUYO_TRAIT_GUIDES = {
  twoStars: "이 상담의 첫 장입니다. 첫 문단부터 질문한 사람의 타고난 성향을 생활 장면으로 알아봐 주고, 이어서 상대의 타고난 성향을 같은 분량으로 알아봅니다. 두 사람 모두 장면 → 남들이 오해하는 점 → 지키려던 마음 → 장점 → 같은 뿌리의 약점 → 도움이 되는 행동을 한 흐름으로 잇습니다. 그다음 두 성향이 한자리에서 만나면 생기는 장면으로 질문에 짧게 답하고, 남은 분량은 감정 처리·인간관계·사랑하는 방식이 실제 생활에서 드러나는 새 장면으로 채웁니다",
  overview: "앞에서 알아본 두 사람의 성향을 이어받아, 그 성향 때문에 두 사람이 각각 어느 자리(역할)에 서게 되는지를 이름과 함께 말하고 질문에 대한 답을 자세히 풉니다. 운명인연도, 기질조화도, 감정공명도, 성장시너지, 장기안정도를 관계 이름·자리·거리와 연결해 풀이하고, 이 관계가 실제로 힘든 지점도 같은 무게로 말합니다",
};
/** 새 상담의 시스템 프롬프트. 운영자가 고친 문구(CMS)에도 같은 자리만 바꾼다. */
function traitSystemPrompt(prompt, calculation) {
  if (!calculation?.traits) return prompt;
  return String(prompt)
    .replace("본명숙, 숙 그룹, 음양, 오행, 수호신, 관계 거리", "본명숙, 오행, 수호신, 관계 거리")
    .replace("오행 상생·상극, 숙 그룹, 음양 조합 중", "오행 상생·상극 중")
    .replace("상극·그룹 차이·음양 조합의 과제", "두 성향이 부딪히는 지점과 상극의 과제")
    .replace("'~할 가능성이 높습니다', '~하는 경향이 있습니다'처럼 확률적 어조를 씁니다.", "타고난 성향과 관계의 모습은 분명한 현재형으로 말합니다.");
}
const traitNames = (input) => [input.personA?.name, input.personB?.name].map((name, index) => clean(name, 80) || ["나", "상대"][index]);

async function calculatePersonSukuyo(person, label, env = {}, requestUrl = "", mansionRule = null) {
  try {
    const parts = person.birthParts;
    if (!parts) throw Object.assign(new Error("INVALID_BIRTH_DATE"), { code: "INVALID_INPUT" });
    const timeMatch = person.birthTime.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
    const sukuyo = await calculateSukuyoForMoment(env, {
      calendarType: person.calendarType,
      year: parts.year,
      month: parts.month,
      day: parts.day,
      hour: timeMatch ? Number(timeMatch[1]) : 12,
      minute: timeMatch ? Number(timeMatch[2]) : 0,
      timezone: person.timezone,
      timezoneOffset: person.timezoneOffset,
      latitude: person.latitude,
      longitude: person.longitude,
      birthTimeKnown: Boolean(timeMatch),
    }, { requestUrl, mansionRule });
    if (!sukuyo) throw new Error("SUKUYO_EMPTY");
    return { ...sukuyo, lunarYear: sukuyo.lunarYear };
  } catch (error) {
    console.warn("[sukuyo-compatibility-ai] calculation failed", redactForLog({
      label,
      birthDate: person.birthDate,
      calendarType: person.calendarType,
      isLeapMonth: person.isLeapMonth,
      error: clean(error?.message || error),
    }));
    throw Object.assign(new Error(MESSAGES.calculationFailed), { code: "CALCULATION_FAILED", status: 422 });
  }
}

function normalizeDistance(compatibility = {}) {
  const label = clean(compatibility.distanceLabel || compatibility.distanceMetrics?.distanceLabel);
  const tier = clean(compatibility.distanceMetrics?.tier).toLowerCase();
  if (tier === "near" || label.includes("근")) return "near";
  if (tier === "middle" || label.includes("중")) return "middle";
  if (tier === "far" || label.includes("원")) return "far";
  return "";
}

function shukuName(sukuyo = {}) {
  const name = clean(sukuyo.nameKo || sukuyo.name || "");
  return name ? `${name}숙` : "";
}

function sukuyoHanjaName(sukuyo = {}) {
  const han = clean(sukuyo.nameHan || sukuyo.hanja || "");
  return han ? `${han}宿` : "";
}

function normalizeSukuyoFiveElement(value) {
  const element = clean(value);
  if (SUKUYO_FIVE_ELEMENTS.has(element)) return element;
  if (element === "일") return "화";
  if (element === "월") return "수";
  return "토";
}

function sukuyoGroup(sukuyo = {}) {
  const han = clean(sukuyo.nameHan || sukuyo.hanja || "");
  if (SUKUYO_STABLE_GROUP_HANJA.has(han)) return "안숙";
  if (SUKUYO_RISK_GROUP_HANJA.has(han)) return "위험숙";
  return "성숙";
}

function sukuyoGuardian(sukuyo = {}) {
  const direction = clean(sukuyo.direction);
  if (direction.includes("동")) return "청룡";
  if (direction.includes("남")) return "주작";
  if (direction.includes("서")) return "백호";
  if (direction.includes("북")) return "현무";
  const index = Number(sukuyo.index);
  if (Number.isFinite(index)) {
    if (index <= 6) return "청룡";
    if (index <= 13) return "현무";
    if (index <= 20) return "백호";
    return "주작";
  }
  return "청룡";
}

function sukuyoYinYang(sukuyo = {}) {
  const index = Number(sukuyo.index);
  return Number.isFinite(index) && index % 2 === 0 ? "양" : "음";
}

function sukuyoKeyword(sukuyo = {}) {
  const words = []
    .concat(Array.isArray(sukuyo.keywords) ? sukuyo.keywords : [])
    .concat(Array.isArray(sukuyo.strengths) ? sukuyo.strengths : [])
    .map((item) => clean(item, 20))
    .filter(Boolean);
  return words.slice(0, 3).join("·") || "직관·조율·성장";
}

function sukuyoDegreeStrength(sukuyo = {}) {
  const index = Number(sukuyo.index);
  if (!Number.isFinite(index)) return 12;
  return 8 + ((Math.abs(index) * 7 + 3) % 12);
}

function currentKstSeason(date = new Date()) {
  const month = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", month: "numeric" }).format(date));
  if ([3, 4, 5].includes(month)) return "봄";
  if ([6, 7, 8].includes(month)) return "여름";
  if ([9, 10, 11].includes(month)) return "가을";
  return "겨울";
}

function seasonElement(season) {
  if (season === "봄") return "목";
  if (season === "여름") return "화";
  if (season === "가을") return "금";
  if (season === "겨울") return "수";
  return "토";
}

function seasonalStrength(element, season) {
  const ruling = seasonElement(season);
  if (element === ruling) return "왕";
  if (SUKUYO_ELEMENT_CREATE[element] === ruling || SUKUYO_ELEMENT_CREATE[ruling] === element) return "상";
  return "평";
}

// 방향별 관계는 정본 링 매핑(sukuyo-ai-calculation.js)에서만 파생한다.
// (옛 12항 근사표 + min(,11) 클램프는 한쪽 방향을 늘 "비(非)"로 고정하고 정본과 어긋나던 버그였음)
function buildCompatibilityRelationMeta(compatibility = {}, traditionalOnly = false) {
  const forwardDistance = Number(compatibility.forwardDistance);
  const reverseDistance = Number(compatibility.reverseDistance);
  const shortestDistance = Number(compatibility.shortestDistance ?? compatibility.distanceMetrics?.shortestDistance);
  const directional = describeSukuyoDirectionalRelation(
    Number.isFinite(forwardDistance) ? forwardDistance : 0,
    Number.isFinite(reverseDistance) ? reverseDistance : 0,
  ) || {
    aRole: "",
    aRoleLabel: "확인된 자리",
    aRoleMeaning: "확인된 방향의 결",
    aRoleExperience: "",
    aRoleAdvice: "",
    bRole: "",
    bRoleLabel: "확인된 자리",
    bRoleMeaning: "확인된 방향의 결",
    bRoleExperience: "",
    bRoleAdvice: "",
    forwardDistance: 0,
    reverseDistance: 0,
    directionalDistanceGuide: "두 사람의 거리 계산이 열리는 대로 다가감과 회복의 간격을 함께 살핍니다.",
  };
  const distance = Number.isFinite(shortestDistance)
    ? Math.min(Math.max(0, Math.floor(shortestDistance)), 13)
    : Math.min(directional.forwardDistance, directional.reverseDistance);
  const traditional = clean(compatibility.relationType || "");
  const tier = traditionalDistanceTier(distance);
  const intensity = (traditionalOnly ? tier === "same" || tier === "near" : distance <= 3) || ["안괴", "업태"].includes(traditional)
    ? "강렬"
    : (traditionalOnly ? tier === "far" : distance >= 9)
      ? "잔잔"
      : "보통";
  return {
    type_a_to_b: directional.aRoleLabel,
    type_b_to_a: directional.bRoleLabel,
    distance,
    intensity,
    role_a: directional.aRole,
    role_b: directional.bRole,
    directional_meaning: {
      a_to_b: directional.aRoleMeaning,
      b_to_a: directional.bRoleMeaning,
      a_experience: directional.aRoleExperience || "",
      b_experience: directional.bRoleExperience || "",
      a_advice: directional.aRoleAdvice || "",
      b_advice: directional.bRoleAdvice || "",
    },
    directional_distance_guide: directional.directionalDistanceGuide,
    traditional_relation: traditional,
    traditional_relation_hanja: clean(compatibility.relationTypeHan || ""),
  };
}

function elementRelation(aElement, bElement) {
  if (aElement === bElement) return "동류";
  if (SUKUYO_ELEMENT_CREATE[aElement] === bElement || SUKUYO_ELEMENT_CREATE[bElement] === aElement) return "상생";
  if (SUKUYO_ELEMENT_CONTROL[aElement] === bElement || SUKUYO_ELEMENT_CONTROL[bElement] === aElement) return "상극";
  return "보완";
}

function clampSukuyoAreaScore(value) {
  return Math.max(12, Math.min(18, Math.round(Number(value) || 15)));
}

function normalizeSukuyoScoreTotal(scores) {
  const keys = ["destiny", "harmony", "emotion", "growth", "stability"];
  const normalized = {};
  keys.forEach((key) => {
    normalized[key] = clampSukuyoAreaScore(scores[key]);
  });
  let total = keys.reduce((sum, key) => sum + normalized[key], 0);
  while (total > 80) {
    const key = keys.find((name) => normalized[name] > 14);
    if (!key) break;
    normalized[key] -= 1;
    total -= 1;
  }
  while (total < 70) {
    const key = keys.find((name) => normalized[name] < 16);
    if (!key) break;
    normalized[key] += 1;
    total += 1;
  }
  normalized.total = total;
  return normalized;
}

function buildSukuyoScoreMeta(personA, personB, relation, compatibility = {}) {
  const harmonyType = elementRelation(personA.element, personB.element);
  const distance = Number(relation.distance) || 0;
  const chemistryScore = Number(compatibility.chemistryScore || 75);
  const stabilityScore = Number(compatibility.stabilityScore || 74);
  const relationBoost = relation.intensity === "강렬" ? 1 : relation.intensity === "잔잔" ? -1 : 0;
  return normalizeSukuyoScoreTotal({
    destiny: 15 + relationBoost + (distance === 0 ? 2 : distance <= 4 ? 1 : 0),
    harmony: 15 + (harmonyType === "상생" ? 2 : harmonyType === "동류" ? 1 : harmonyType === "상극" ? -2 : 0),
    emotion: 15 + (personA.yin_yang && personA.yin_yang !== personB.yin_yang ? 1 : 0) + (personA.guardian === personB.guardian ? 1 : 0) - (distance >= 9 ? 1 : 0),
    growth: 15 + (["안괴", "업태"].includes(relation.traditional_relation) ? 2 : 0) + (chemistryScore >= 82 ? 1 : 0),
    stability: 15 + (stabilityScore >= 82 ? 2 : stabilityScore <= 66 ? -2 : 0) - (relation.intensity === "강렬" ? 1 : 0),
  });
}

/**
 * 화면의 별점 8축. score 는 0~100 이고, 프론트가 Math.max(1, Math.round(score/20)) 로 별 1~5개를 만든다.
 *
 * polarity: "inverse" 는 "높을수록 나쁨"이다(갈등 위험도 하나뿐). 총점 평균에서는 반전해 넣고,
 * 화면에서는 caution 톤과 "낮을수록 좋아요" 캡션을 반드시 함께 보여준다 —
 * 그러지 않으면 별 다섯 개가 좋은 뜻으로 읽힌다.
 */
const SUKUYO_AXIS_SPECS = [
  { key: "emotionBond", label: "감정 궁합", polarity: "positive" },
  { key: "trust", label: "신뢰", polarity: "positive" },
  { key: "dialogue", label: "대화", polarity: "positive" },
  { key: "longevity", label: "장기 지속성", polarity: "positive" },
  { key: "marriage", label: "결혼 적합도", polarity: "positive" },
  { key: "conflictRisk", label: "갈등 위험도", polarity: "inverse" },
  { key: "growth", label: "상호 성장", polarity: "positive" },
  { key: "karmaBond", label: "카르마 연결", polarity: "positive" },
];

function clampAxisScore(value) {
  return Math.max(10, Math.min(98, Math.round(Number(value) || 50)));
}

/**
 * 8축 점수는 전부 이미 확정된 계산값에서만 유도한다(LLM 이 만들지 않는다).
 *
 * 기존 5축(buildSukuyoScoreMeta)의 총점은 70~80 으로 강제 클램프돼 있어 어떤 조합이든 사실상
 * 같은 점수가 나왔다. 별점으로 보여 주려면 실제 편차가 필요하므로 여기서는 클램프를 두지 않고
 * 축마다 자기 근거로 흩어지게 둔다. 총점만 45~97 로 자른다.
 */
function buildSukuyoRelationAxes(personA, personB, relation, compatibility = {}) {
  const harmonyType = elementRelation(personA.element, personB.element);
  const distance = Number(relation.distance) || 0;
  const traditional = clean(relation.traditional_relation || "");
  const chemistry = Number(compatibility.chemistryScore) || 74;
  const stability = Number(compatibility.stabilityScore) || 72;
  const friction = Number(compatibility.conflictScore) || 40;
  const intensity = clean(relation.intensity || "");

  const yinYangComplement = Boolean(personA.yin_yang) && personA.yin_yang !== personB.yin_yang;
  const sameGuardian = Boolean(personA.guardian) && personA.guardian === personB.guardian;
  const bothStable = SUKUYO_STABLE_GROUP_HANJA.has(personA.sukuyo_hanja) && SUKUYO_STABLE_GROUP_HANJA.has(personB.sukuyo_hanja);
  const anyRisk = SUKUYO_RISK_GROUP_HANJA.has(personA.sukuyo_hanja) || SUKUYO_RISK_GROUP_HANJA.has(personB.sukuyo_hanja);
  const sameGroup = Boolean(personA.group) && personA.group === personB.group;
  const karmicType = ["안괴", "업태"].includes(traditional);
  const friendlyType = ["영친", "명"].includes(traditional);

  const harmonyBonus = harmonyType === "상생" ? 10 : harmonyType === "동류" ? 5 : harmonyType === "상극" ? -12 : 0;
  const nearBonus = distance === 0 ? 10 : distance <= 4 ? 6 : distance >= 9 ? -6 : 0;

  const raw = {
    emotionBond: chemistry + (yinYangComplement ? 6 : personA.yin_yang ? -2 : 0) + (sameGuardian ? 5 : 0) + nearBonus * 0.6,
    trust: stability + harmonyBonus + (bothStable ? 8 : 0) + (anyRisk ? -6 : 0) + (friendlyType ? 5 : 0),
    dialogue: 62 + harmonyBonus + (sameGroup ? 8 : 0) + (yinYangComplement ? 4 : 0) + (distance >= 9 ? -5 : 3),
    longevity: stability + (friendlyType ? 8 : 0) + (intensity === "잔잔" ? 5 : intensity === "강렬" ? -6 : 0) + (harmonyType === "상극" ? -8 : 0),
    marriage: (stability * 0.55) + (chemistry * 0.25) + 18 + (friendlyType ? 7 : 0) + (karmicType ? -5 : 0) + harmonyBonus * 0.5,
    conflictRisk: friction + (harmonyType === "상극" ? 14 : 0) + (karmicType ? 10 : 0) + (anyRisk ? 6 : 0) + (intensity === "강렬" ? 8 : intensity === "잔잔" ? -8 : 0) - (bothStable ? 8 : 0),
    growth: 58 + (karmicType ? 16 : 0) + (harmonyType === "상극" ? 9 : 0) + (chemistry >= 82 ? 6 : 0) + (sameGroup ? -5 : personA.group ? 4 : 0),
    karmaBond: 52 + (traditional === "명" ? 20 : 0) + (karmicType ? 18 : 0) + nearBonus + (intensity === "강렬" ? 8 : 0),
  };

  const axes = {};
  SUKUYO_AXIS_SPECS.forEach((spec) => {
    axes[spec.key] = { score: clampAxisScore(raw[spec.key]), label: spec.label, polarity: spec.polarity };
  });
  const effective = SUKUYO_AXIS_SPECS.map((spec) => (spec.polarity === "inverse" ? 100 - axes[spec.key].score : axes[spec.key].score));
  const total = Math.max(45, Math.min(97, Math.round(effective.reduce((sum, value) => sum + value, 0) / effective.length)));
  return { axes, total };
}

function buildSukuyoPromptPersonMeta(person = {}, sukuyo = {}, traits = null, side = "personA") {
  const element = normalizeSukuyoFiveElement(sukuyo.element);
  // 근거 없는 안숙·위험숙·성숙 분류와 번호 홀짝 음양은 새 상담에 싣지 않는다.
  if (traits) return {
    name: clean(person.name || "나", 80), sukuyo: shukuName(sukuyo), sukuyo_hanja: sukuyoHanjaName(sukuyo), element,
    guardian: sukuyoGuardian(sukuyo), keyword: traits[side]?.headline?.label || sukuyoKeyword(sukuyo),
  };
  return {
    name: clean(person.name || "나", 80),
    sukuyo: shukuName(sukuyo),
    sukuyo_hanja: sukuyoHanjaName(sukuyo),
    group: sukuyoGroup(sukuyo),
    element,
    yin_yang: sukuyoYinYang(sukuyo),
    guardian: sukuyoGuardian(sukuyo),
    keyword: sukuyoKeyword(sukuyo),
  };
}

// 서버가 계산한 두 본명숙과 방위 관계를 화면과 프롬프트가 함께 쓰는 근거 형태로 옮긴다.
function buildSukuyoAnalysisBasis(input, calculation) {
  const personA = buildSukuyoPromptPersonMeta(input.personA, calculation.personASukuyo, calculation.traits);
  const personB = buildSukuyoPromptPersonMeta(input.personB, calculation.personBSukuyo, calculation.traits, "personB");
  const relation = buildCompatibilityRelationMeta(calculation.compatibility, Boolean(calculation.traits));
  const compat = calculation.compatibility || {};
  const aElement = normalizeSukuyoFiveElement(calculation.personASukuyo?.element);
  const bElement = normalizeSukuyoFiveElement(calculation.personBSukuyo?.element);
  const harmony = elementRelation(aElement, bElement);

  const personItems = (person) => [
    basisItem("본명숙", `${person.sukuyo}${person.sukuyo_hanja ? `(${person.sukuyo_hanja})` : ""}`, { term: "본명숙" }),
    calculation.traits ? basisItem("오행", person.element, { term: "오행" }) : basisItem("오행·음양", `${person.element} · ${person.yin_yang}`, { term: "오행" }),
    person.guardian ? basisItem("수호신", person.guardian, { term: "수호신" }) : null,
    person.keyword ? basisItem("결", person.keyword) : null,
  ];

  return buildAnalysisBasisPayload({
    featureKey: FEATURE_KEY,
    groups: [
      basisGroup("personA", `${personA.name}의 별`, personItems(personA), { hint: calculation.traits ? "태어난 날의 음력 달과 날짜로 정한 숙이 그 사람의 타고난 성향을 말해 줍니다." : "태어난 날 달이 머문 자리가 그 사람의 기본 결이 됩니다." }),
      basisGroup("personB", `${personB.name}의 별`, personItems(personB), { hint: "두 사람의 숙을 나란히 놓고 거리와 방향을 봅니다." }),
      basisGroup("relation", "두 별 사이의 방위", [
        relation.traditional_relation ? basisItem("방위 관계", `${relation.traditional_relation}${relation.traditional_relation_hanja ? `(${relation.traditional_relation_hanja})` : ""}`, { term: "방위 관계" }) : null,
        basisItem(`${personA.name} → ${personB.name}`, `${relation.type_a_to_b} · 순행 ${compat.forwardDistance ?? "-"}칸`),
        basisItem(`${personB.name} → ${personA.name}`, `${relation.type_b_to_a} · 역행 ${compat.reverseDistance ?? "-"}칸`),
        basisItem("가까움", `최단 ${compat.shortestDistance ?? "-"}칸 · 결의 세기 ${relation.intensity}`),
        // 자리 의미·거리 안내가 인용 가능 목록에 없어, 모델이 방향 서술을 피하고 대칭 문장으로 뭉개 왔다.
        relation.directional_meaning?.a_to_b ? basisItem(`${personA.name}이(가) 선 자리`, `${relation.type_a_to_b} · ${relation.directional_meaning.a_to_b}`, { term: "자리" }) : null,
        relation.directional_meaning?.b_to_a ? basisItem(`${personB.name}이(가) 선 자리`, `${relation.type_b_to_a} · ${relation.directional_meaning.b_to_a}`, { term: "자리" }) : null,
        relation.directional_distance_guide ? basisItem("방향별 거리", relation.directional_distance_guide) : null,
        basisItem("오행 관계", harmony, { tone: harmony === "상극" ? "caution" : "positive" }),
      ], { hint: "두 숙 사이의 거리로 관계 이름과 각자의 자리가 정해집니다. 방향에 따라 자리가 다를 수 있습니다." }),
      basisGroup("scores", "계산된 지표", [
        Number.isFinite(Number(compat.chemistryScore)) ? basisItem("끌림", `${compat.chemistryScore}점`, { tone: "positive" }) : null,
        Number.isFinite(Number(compat.stabilityScore)) ? basisItem("안정", `${compat.stabilityScore}점`, { tone: "positive" }) : null,
        Number.isFinite(Number(compat.conflictScore)) ? basisItem("마찰", `${compat.conflictScore}점`, { tone: "caution" }) : null,
      ], { hint: "거리와 관계 유형에서 곧바로 계산된 값입니다. 높고 낮음보다 어디에 힘이 쏠렸는지를 봅니다." }),
    ],
    stages: [
      basisStage("personA", "첫 번째 별을 찾는 중", calculation.traits ? "태어난 날의 숙" : "태어난 날의 달자리", ["personA"]),
      basisStage("personB", "두 번째 별을 찾는 중", "상대의 본명숙", ["personB"]),
      basisStage("relation", "두 별의 거리를 재는 중", "순행·역행 방위 관계", ["relation"]),
      basisStage("scores", "관계의 결을 재는 중", "끌림·안정·마찰", ["scores"]),
    ],
  });
}

function buildSukuyoCompatibilityJsonSchema(input, calculation) {
  const personA = buildSukuyoPromptPersonMeta(input.personA, calculation.personASukuyo, calculation.traits);
  const personB = buildSukuyoPromptPersonMeta(input.personB, calculation.personBSukuyo, calculation.traits, "personB");
  const relation = buildCompatibilityRelationMeta(calculation.compatibility, Boolean(calculation.traits));
  const scores = buildSukuyoScoreMeta(personA, personB, relation, calculation.compatibility);
  // 기존 5축(scores)은 그대로 둔다 — 과거 저장 결과와 레이더·게이지가 그 키에 물려 있다.
  // 별점 8축(axes)은 그 옆에 새로 붙인다.
  const { axes, total: axesTotal } = buildSukuyoRelationAxes(personA, personB, relation, calculation.compatibility);
  return {
    meta: {
      person_a: personA,
      person_b: personB,
      relation: {
        type_a_to_b: relation.type_a_to_b,
        type_b_to_a: relation.type_b_to_a,
        distance: relation.distance,
        intensity: relation.intensity,
      },
      scores,
      axes,
      axesTotal,
    },
    sections: Object.fromEntries(SUKUYO_SECTION_SPECS.map((section) => [section.key, {
      title: section.title,
      minChars: section.targetMinChars,
      guide: section.guide,
      body: `최소 ${section.targetMinChars.toLocaleString("ko-KR")}자 상담문`,
    }])),
  };
}

function omitKeys(source, keys) {
  if (!source || typeof source !== "object") return source;
  const drop = new Set(keys);
  return Object.fromEntries(Object.entries(source).filter(([key]) => !drop.has(key)));
}

function buildSukuyoCompatibilityPromptContext(input, calculation) {
  const season = currentKstSeason();
  const personAElement = normalizeSukuyoFiveElement(calculation.personASukuyo?.element);
  const personBElement = normalizeSukuyoFiveElement(calculation.personBSukuyo?.element);
  const relationMeta = buildCompatibilityRelationMeta(calculation.compatibility, Boolean(calculation.traits));
  return {
    user_input: {
      relationshipType: input.relationshipType,
      topic: input.topic,
      question: input.question,
    },
    calculation: {
      personA: {
        ...buildSukuyoPromptPersonMeta(input.personA, calculation.personASukuyo, calculation.traits),
        index: calculation.personASukuyo?.index,
        lunarMonth: calculation.personASukuyo?.lunarMonth,
        lunarDay: calculation.personASukuyo?.lunarDay,
        ...(calculation.traits ? {} : { degree_strength: sukuyoDegreeStrength(calculation.personASukuyo) }),
        seasonal_strength: seasonalStrength(personAElement, season),
        ...(calculation.traits?.personA ? {} : { keywords: calculation.personASukuyo?.keywords,
        strengths: calculation.personASukuyo?.strengths,
        shadows: calculation.personASukuyo?.shadows }),
      },
      personB: {
        ...buildSukuyoPromptPersonMeta(input.personB, calculation.personBSukuyo, calculation.traits, "personB"),
        index: calculation.personBSukuyo?.index,
        lunarMonth: calculation.personBSukuyo?.lunarMonth,
        lunarDay: calculation.personBSukuyo?.lunarDay,
        ...(calculation.traits ? {} : { degree_strength: sukuyoDegreeStrength(calculation.personBSukuyo) }),
        seasonal_strength: seasonalStrength(personBElement, season),
        ...(calculation.traits?.personB ? {} : { keywords: calculation.personBSukuyo?.keywords,
        strengths: calculation.personBSukuyo?.strengths,
        shadows: calculation.personBSukuyo?.shadows }),
      },
      // relationLogic 은 relation 을 통째로 다시 적고 있었다(역할·의미·거리 안내가 전부 중복).
      // 장별로 20번 보내는 프롬프트라 중복이 그대로 20배가 된다 — 고유한 해석 지침 한 줄만 남긴다.
      relation: {
        ...relationMeta,
        guide: "관계 유형과 두 사람의 방향별 자리(역할)는 두 본명숙 사이의 순행/역행 거리로 확정된 값이다. 이 정의를 논거로 인용하되, 정의에 없는 의미를 지어내지 않는다. 순행 방향과 역행 방향의 자리가 다르면 방향별로 다르게 해석한다.",
      },
      // distanceMetrics 는 바로 위 forwardDistance·reverseDistance·shortestDistance·distanceLabel 의 사본이다.
      traditionalCompatibility: omitKeys(calculation.compatibility, ["distanceMetrics"]),
      elementHarmony: {
        personAElement,
        personBElement,
        relation: elementRelation(personAElement, personBElement),
      },
      timing: {
        currentSeason: season,
        nextThreeToSixMonths: "현재 계절을 기준으로 앞으로 3~6개월의 주의 시기와 좋은 시기를 서술",
      },
    },
  };
}

async function calculateSukuyo(input, env = {}, requestUrl = "", mansionRule = null, withTraits = false) {
  const personASukuyo = await calculatePersonSukuyo(input.personA, "personA", env, requestUrl, mansionRule);
  if (input.consultationType === "personal") {
    return {
      ...(withTraits ? { traits: buildSukuyoTraits(personASukuyo) } : {}),
      personASukuyo,
      personBSukuyo: null,
      compatibility: null,
      sukuyoResult: {
        personAShuku: shukuName(personASukuyo),
        personBShuku: "개인 상담",
        relationType: "본명숙",
        distance: "",
        distanceLabel: "",
        direction: "",
        forwardDistance: null,
        reverseDistance: null,
      },
    };
  }
  const personBSukuyo = await calculatePersonSukuyo(input.personB, "personB", env, requestUrl, mansionRule);
  const compatibility = buildSukuyoAiCompatibility(personASukuyo, personBSukuyo, { traditional: withTraits });
  const relationType = clean(compatibility.relationType || "명");
  return {
    ...(withTraits ? { traits: buildSukuyoTraits(personASukuyo, personBSukuyo) } : {}),
    personASukuyo,
    personBSukuyo,
    compatibility,
    sukuyoResult: {
      personAShuku: shukuName(personASukuyo),
      personBShuku: shukuName(personBSukuyo),
      relationType,
      distance: normalizeDistance(compatibility),
      distanceLabel: clean(compatibility.distanceLabel || compatibility.distanceMetrics?.distanceLabel),
      direction: [compatibility.directionFromAToB, compatibility.directionFromBToA].map(clean).filter(Boolean).join(" / "),
      forwardDistance: Number.isFinite(Number(compatibility.forwardDistance)) ? Number(compatibility.forwardDistance) : null,
      reverseDistance: Number.isFinite(Number(compatibility.reverseDistance)) ? Number(compatibility.reverseDistance) : null,
    },
  };
}

function textToBytes(text) {
  return new TextEncoder().encode(text);
}

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToText(value) {
  const padded = String(value || "").replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (String(value || "").length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function sha256Text(text) {
  return bytesToBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", textToBytes(text))));
}

function tokenSecret(env = {}) {
  // 운영(명시적 로컬 개발이 아닌 환경)에서는 공개 문자열 폴백 없이 시크릿 누락 시 서명·검증을 거부한다.
  return resolveRequiredAuthSecret(
    env,
    ["SUKUYO_COMPAT_AI_ACCESS_SECRET", "JWT_ACCESS_SECRET", "AUTH_SECRET"],
    "Sukuyo compatibility AI access secret is required in production.",
  );
}

async function signTokenPayload(env, payload) {
  const body = bytesToBase64Url(textToBytes(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("raw", textToBytes(tokenSecret(env)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, textToBytes(body));
  return `${body}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

async function verifyToken(env, token) {
  try {
    const [body, signature] = clean(token).split(".");
    if (!body || !signature) return null;
    const parsed = JSON.parse(base64UrlToText(body));
    const expected = await signTokenPayload(env, parsed);
    if (expected !== `${body}.${signature}`) return null;
    if (Number(parsed.exp || 0) < Date.now()) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

async function inputHash(input) {
  return sha256Text(JSON.stringify({
    consultationType: input.consultationType,
    personA: input.personA,
    personB: input.consultationType === "compatibility" ? input.personB : null,
    relationshipType: input.relationshipType,
    topic: input.topic,
    question: input.question,
  }));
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

function buildPaymentPayload(idempotencyKey) {
  return {
    provider: "PORTONE_V2",
    featureKey: FEATURE_KEY,
    title: COMPATIBILITY_TITLE,
    reason: COMPATIBILITY_TITLE,
    orderName: COMPATIBILITY_TITLE,
    amountKRW: AMOUNT_KRW,
    coinPrice: COIN_PRICE,
    currency: "KRW",
    allowedPaymentModes: ["pass", "monthly", "direct"],
    membershipCreditCost: COIN_PRICE * 10,
    requestId: idempotencyKey,
    idempotencyKey,
    checkoutEndpoint: "/api/billing/checkout",
    confirmEndpoint: "/api/billing/confirm",
    runtimeGate: {
      title: COMPATIBILITY_TITLE,
      reason: COMPATIBILITY_TITLE,
      featureKey: FEATURE_KEY,
      categoryKey: "premium-consultation",
      subFeatureKey: FEATURE_KEY,
      serviceKey: FEATURE_KEY,
      cost: COIN_PRICE,
      coinPrice: COIN_PRICE,
      amountKRW: AMOUNT_KRW,
      amountKrw: AMOUNT_KRW,
      allowedPaymentModes: ["pass", "monthly", "direct"],
      membershipCreditCost: COIN_PRICE * 10,
      requestId: idempotencyKey,
      idempotencyKey,
    },
  };
}

async function resolveUser(auth, env) {
  // 풀 초기화(MongoPoolClearedError) 순간에도 접근 판정 read가 1회 실패로 죽지 않도록 재시도
  // (withMongoRetry가 내부에서 connectDb 호출).
  return withMongoRetry(env, () => User.findById(auth.userId).select("role").lean());
}

function paymentIdFromBody(body = {}) {
  const billingGate = body.billingGate && typeof body.billingGate === "object" ? body.billingGate : {};
  const payment = body.payment && typeof body.payment === "object" ? body.payment : {};
  const accessGrant = body.accessGrant && typeof body.accessGrant === "object" ? body.accessGrant : billingGate.accessGrant && typeof billingGate.accessGrant === "object" ? billingGate.accessGrant : {};
  const consume = body.consume && typeof body.consume === "object" ? body.consume : billingGate.consume && typeof billingGate.consume === "object" ? billingGate.consume : {};
  return clean(
    body.paymentId
      || body.transactionId
      || body.purchaseId
      || body.ledgerId
      || body.impUid
      || body.merchantUid
      || billingGate.paymentId
      || billingGate.transactionId
      || billingGate.purchaseId
      || billingGate.ledgerId
      || payment.paymentId
      || payment.impUid
      || payment.merchantUid
      || accessGrant.paymentId
      || accessGrant.purchaseId
      || accessGrant.transactionId
      || accessGrant.ledgerId
      || accessGrant.evidenceId
      || consume.paymentId
      || consume.purchaseId
      || consume.transactionId
      || consume.ledgerId,
    160,
  );
}

// 찾은 결제 문서의 _id 를 돌려준다(증빙 claim 은 본문 토큰이 아니라 이 정본 ID 에 건다).
async function findPaidPaymentId(env, auth, paymentId) {
  if (!paymentId) return "";
  await connectDb(env);
  const payment = await withMongoRetry(env, () => Payment.exists({
    userId: auth.userId,
    $or: [
      { impUid: paymentId },
      { merchantUid: paymentId },
      { requestId: paymentId },
      { idempotencyKey: paymentId },
    ],
    featureKey: FEATURE_KEY,
    paymentType: "digital_content",
    status: { $in: ["paid", "success", "fulfilled"] },
  }));
  return payment?._id ? String(payment._id) : "";
}

function collectBillingEvidenceIds(body = {}) {
  const ids = new Set();
  const add = (value) => {
    const id = clean(value, 180);
    if (id) ids.add(id);
  };
  const billingGate = body.billingGate && typeof body.billingGate === "object" ? body.billingGate : {};
  const payment = body.payment && typeof body.payment === "object" ? body.payment : {};
  const accessGrant = body.accessGrant && typeof body.accessGrant === "object" ? body.accessGrant : billingGate.accessGrant && typeof billingGate.accessGrant === "object" ? billingGate.accessGrant : {};
  const consume = body.consume && typeof body.consume === "object" ? body.consume : billingGate.consume && typeof billingGate.consume === "object" ? billingGate.consume : {};
  const sources = [
    body.paymentId,
    body.transactionId,
    body.purchaseId,
    body.ledgerId,
    body.requestId,
    body.idempotencyKey,
    body.orderId,
    billingGate.paymentId,
    billingGate.transactionId,
    billingGate.purchaseId,
    billingGate.ledgerId,
    billingGate.requestId,
    billingGate.idempotencyKey,
    payment.paymentId,
    payment.impUid,
    payment.merchantUid,
    payment.transactionId,
    payment.purchaseId,
    payment.requestId,
    accessGrant.paymentId,
    accessGrant.purchaseId,
    accessGrant.transactionId,
    accessGrant.ledgerId,
    accessGrant.evidenceId,
    accessGrant.requestId,
    consume.paymentId,
    consume.purchaseId,
    consume.transactionId,
    consume.ledgerId,
    consume.evidenceId,
    consume.requestId,
  ];
  sources.forEach(add);
  return [...ids];
}

function isObjectIdLike(value) {
  return /^[a-f0-9]{24}$/i.test(String(value || ""));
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
      { impUid: id },
      { merchantUid: id },
    );
    if (isObjectIdLike(id)) or.push({ _id: id }, { paymentId: id });
  });
  return or;
}

async function resolveBillingUsageEvidence(env, auth, body = {}) {
  const ids = collectBillingEvidenceIds(body);
  if (!ids.length) return null;
  await connectDb(env);
  const pointOr = buildPointHistoryEvidenceQuery(ids);
  const pointHistory = pointOr.length
    ? await PointHistory.findOne({
      userId: auth.userId,
      kind: "deduct",
      featureKey: FEATURE_KEY,
      $and: [
        { $or: pointOr },
        {
          $or: [
            { "metadata.accessType": { $in: ["membership_credit", "membership_pass", "family", "coin", "single_purchase"] } },
            { "metadata.transactionType": { $in: ["membership_credit", "membership_pass", "family_pass", "coin", "single_purchase"] } },
            { "metadata.accessMethod": { $in: ["MONTHLY", "PASS", "FAMILY", "COIN", "DIRECT_KRW"] } },
            { "metadata.paymentMethod": { $in: ["MONTHLY", "PASS", "FAMILY", "COIN", "DIRECT_KRW"] } },
          ],
        },
      ],
    }).select("_id metadata").lean()
    : null;
  if (pointHistory) {
    const accessType = clean(pointHistory?.metadata?.accessType).toLowerCase();
    return {
      ok: true,
      accessType: accessType === "membership_credit" ? "subscription" : accessType === "membership_pass" || accessType === "family" ? "pass" : "paid",
      paymentId: String(pointHistory._id || paymentIdFromBody(body) || ""),
      claimEvidenceId: String(pointHistory._id || ""),
    };
  }
  // 월정석 증빙 정본은 worker/lib/moonstone-spend-proof.js 하나다(미정산 예약행 배제·구 원장 호환 포함).
  const monthlyEvidence = await findMoonstoneSpendEvidence(env, {
    userId: auth.userId,
    featureKeys: [FEATURE_KEY],
    tokens: ids,
  });
  if (monthlyEvidence) {
    return { ok: true, accessType: "subscription", paymentId: String(monthlyEvidence.ledgerId || paymentIdFromBody(body) || ""), claimEvidenceId: clean(monthlyEvidence.ledgerId, 160) };
  }
  return null;
}

// 계산 근거만 즉시 돌려준다 — LLM 미호출, DB 접근 없음, 과금 없음.
// 신원 확인은 로컬 JWT 검증만 써서 Mongo를 한 번도 건드리지 않는다.
async function handleBasis(request, env) {
  const native = nativeTossContext(request);
  const userId = native ? native.auth?.userId : await peekAccessTokenUserId(request, env);
  if (!userId) return json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.login }, { status: 401 });

  const normalized = normalizeInput(await readJson(request));
  if (!normalized.ok) return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput, errors: normalized.errors }, { status: 422 });
  // 개인 상담은 상대 축이 없어 궁합 근거를 만들 수 없다.
  if (normalized.consultationType === "personal") return json({ ok: false, reason: "NOT_APPLICABLE" }, { status: 404 });

  try {
    const reading = startSukuyoReading(null, env, MANSION_RULE_ID, getAmbientAiLocale());
    return json(buildSukuyoAnalysisBasis(normalized, await calculateSukuyo(normalized, env, request.url, reading.mansionRule, reading.traits)));
  } catch (error) {
    logSukyoAi("[Sukyo AI Basis Error]", { route: "/api/sukuyo-compatibility-ai/basis", errorMessage: clean(error?.message || error, 300) }, error, env);
    return json({ ok: false, reason: "CALCULATION_FAILED" }, { status: 503 });
  }
}

async function handleEnsureAccess(request, env) {
  const body = await readJson(request);
  const idempotencyKey = normalizeId(body.idempotencyKey || request.headers.get("idempotency-key") || `sukuyo-ai-${Date.now().toString(36)}`);
  logSukyoAi("[Sukyo AI LLM Prepare Start]", {
    route: "/api/sukuyo-compatibility-ai/prepare",
    requestId: idempotencyKey,
    consultationType: normalizeConsultationType(body.consultationType || body.type),
  });
  let auth = null;
  try {
    auth = nativeTossContext(request) ? nativeTossContext(request).auth : await requireAuth(request, env, { userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION });
  } catch (error) {
    // 일시적 DB 장애는 로그아웃 유발 401이 아니라 재시도 가능한 503으로 흘려보낸다.
    if (isTransientMongoError(error)) throw error;
    return json({ ok: false, reason: "LOGIN_REQUIRED" }, { status: 401 });
  }
  if (nativeTossContext(request) && !auth?.userId) return json({ ok: false, reason: "LOGIN_REQUIRED" }, { status: 401 });
  const normalized = normalizeInput(body);
  logSukyoAi("[Sukyo AI LLM Payload Validated]", {
    route: "/api/sukuyo-compatibility-ai/prepare",
    requestId: idempotencyKey,
    consultationType: normalized.consultationType,
    validation: { ok: normalized.ok, errors: normalized.errors },
    personA: normalized.personA,
    personB: normalized.consultationType === "compatibility" ? normalized.personB : null,
  });
  if (!normalized.ok) return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput, errors: normalized.errors }, { status: 422 });
  logSukyoAi("[Sukyo AI LLM Access Check Start]", {
    route: "/api/sukuyo-compatibility-ai/prepare",
    requestId: idempotencyKey,
    consultationType: normalized.consultationType,
  });
  const toss = nativeTossContext(request);
  if (toss) {
    const access = await toss.access(body, normalized, idempotencyKey);
    return access?.ok ? json({ ok: true, accessType: "paid" }) : json({ ok: false, reason: "PAYMENT_REQUIRED" }, { status: 402 });
  }
  const user = await resolveUser(auth, env);
  const accessHash = await inputHash(normalized);
  await registerPreparedGgulDelivery(env, { service: 'sukuyo-compatibility-ai', userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: accessHash, body });
  if (clean(user?.role).toLowerCase() === "admin") {
    logSukyoAi("[Sukyo AI LLM Access Check Success]", {
      route: "/api/sukuyo-compatibility-ai/prepare",
      requestId: idempotencyKey,
      consultationType: normalized.consultationType,
      accessGranted: true,
      accessType: "admin",
    });
    return json({
      ok: true,
      accessToken: await signTokenPayload(env, { userId: String(auth.userId), accessType: "admin", inputHash: accessHash, idempotencyKey, exp: Date.now() + TOKEN_TTL_MS }),
      accessType: "admin",
    });
  }
  // 회당 결제라 이번 요청(idempotencyKey)의 결제만 근거가 된다. 402 가 이 키로 결제하라고
  // 지시하므로(buildPaymentPayload), 결제 후 같은 키로 돌아오면 통과한다.
  const decision = await canAccessPaidFeature(auth.userId, FEATURE_KEY, { env, reason: TITLE, userDoc: auth.authUserDoc, requestId: idempotencyKey });
  if (decision.allowed) {
    const accessType = mapAccessType(decision, user || {});
    logSukyoAi("[Sukyo AI LLM Access Check Success]", {
      route: "/api/sukuyo-compatibility-ai/prepare",
      requestId: idempotencyKey,
      consultationType: normalized.consultationType,
      accessGranted: true,
      accessType,
    });
    return json({
      ok: true,
      accessToken: await signTokenPayload(env, { userId: String(auth.userId), accessType, inputHash: accessHash, idempotencyKey, exp: Date.now() + TOKEN_TTL_MS }),
      accessType,
    });
  }
  logSukyoAi("[Sukyo AI LLM Access Check Success]", {
    route: "/api/sukuyo-compatibility-ai/prepare",
    requestId: idempotencyKey,
    consultationType: normalized.consultationType,
    accessGranted: false,
  });
  return json({ ok: false, reason: "PAYMENT_REQUIRED", paymentPayload: buildPaymentPayload(idempotencyKey) }, { status: 402 });
}

async function resolveStartAccess(request, env, auth, body, normalized, accessHash) {
  const idempotencyKey = normalizeId(body.idempotencyKey || request.headers.get("idempotency-key"));
  if (nativeTossContext(request)) return nativeTossContext(request).access(body, normalized, idempotencyKey);
  const token = clean(body.accessToken || body.access_token);
  const tokenPayload = token ? await verifyToken(env, token).catch(() => null) : null;
  if (tokenPayload && (tokenPayload.userId !== String(auth.userId) || tokenPayload.inputHash !== accessHash || (tokenPayload.idempotencyKey && tokenPayload.idempotencyKey !== idempotencyKey))) return { ok: false };
  await connectDb(env);
  const ids = collectBillingEvidenceIds({ ...body, idempotencyKey });
  const clauses = ids.flatMap(id => [{ requestId: id }, { idempotencyKey: id }, { merchantUid: id }, { impUid: id }, { paymentId: id }]);
  const markers = ["refundedForServiceExecution", "monthlyCreditRefundedForServiceExecution", "refundedForUnlockFailure", "monthlyCreditRefundedForUnlockFailure", "monthlyCreditRefundedForLedgerFailure"].map(key => ({ [`metadata.${key}`]: true }));
  const revoked = ["cancelled", "canceled", "refunded", "CANCELLED", "REFUNDED"];
  if (!ids.length) return { ok: false };
  const blocked = await Promise.all([
    PaidExecutionRecord.findOne({ userId: String(auth.userId), featureId: FEATURE_KEY, status: { $in: revoked }, $or: clauses }).lean(),
    Payment.findOne({ userId: auth.userId, featureKey: FEATURE_KEY, status: { $in: revoked }, $or: clauses }).lean(),
    PointHistory.findOne({ userId: auth.userId, featureKey: FEATURE_KEY, $and: [{ $or: buildPointHistoryEvidenceQuery(ids) }, { $or: markers }] }).lean(),
    MonthlyCreditLedger.findOne({ userId: auth.userId, $and: [{ $or: [{ serviceKey: FEATURE_KEY }, { "metadata.featureKey": FEATURE_KEY }] }, { $or: [...buildPointHistoryEvidenceQuery(ids), ...ids.map(id => ({ sourceId: id }))] }, { $or: markers }] }).lean(),
  ]);
  if (blocked.some(Boolean)) return { ok: false };
  const user = await resolveUser(auth, env);
  const billingEvidence = await withMongoRetry(env, () => resolveBillingUsageEvidence(env, auth, { ...body, idempotencyKey }));
  if (billingEvidence?.ok) return billingEvidence;
  if (auth.requireExisting) {
    const { verifyPerUsePayment } = await loadPerUsePaidAccess();
    const proof = await verifyPerUsePayment(env, { userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, requireExisting: true });
    if (proof.proven === null) throw resultStorageUnavailable(idempotencyKey);
    if (!proof.proven || proof.source === 'admin') return { ok: false };
    return { ok: true, accessType: proof.source === 'payment' ? 'paid' : proof.source === 'monthly' ? 'subscription' : 'pass', paymentId: proof.transactionId || '', claimEvidenceId: proof.source === 'pass' ? undefined : proof.transactionId };
  }
  const decision = await canAccessPaidFeature(auth.userId, FEATURE_KEY, { env, reason: TITLE, userDoc: auth.authUserDoc, requestId: idempotencyKey });
  // 🔴 이용권·라이선스·월구독 허용은 읽기 전용이다(2026-10-16). 이번 키로 결제를 찾거나 이용권을 실제로 차감해야 연다.
  //    재확인·재개는 같은 키라 이미 차감한 기록을 인정한다(acceptSettled).
  const { settlePerUseAccessDecision } = await loadPerUsePaidAccess();
  const settled = await settlePerUseAccessDecision(env, { decision, userId: auth.userId, featureKey: FEATURE_KEY,
    coinPrice: COIN_PRICE, requestId: idempotencyKey, acceptSettled: true });
  if (settled.allowed === null) throw resultStorageUnavailable(idempotencyKey);
  if (settled.allowed) return { ok: true, accessType: mapAccessType(decision, user || {}), paymentId: paymentIdFromBody(body) };
  const paidPaymentId = paymentIdFromBody(body);
  const paidPaymentDocId = await findPaidPaymentId(env, auth, paidPaymentId);
  if (paidPaymentDocId) return { ok: true, accessType: "paid", paymentId: paidPaymentId, claimEvidenceId: paidPaymentDocId };
  return { ok: false };
}

/**
 * 그룹 하나(장 3개)를 쓰게 하는 프롬프트. LLM 호출 1회의 단위다.
 *
 * 그룹별로 호출이 갈리면 서로가 뭘 썼는지 모른 채 같은 비유를 반복할 위험이 커진다.
 * 그래서 (1) 다른 그룹이 맡은 주제를 알려 주고 건드리지 말라고 못 박고,
 * (2) 시스템 프롬프트에 반복 금지 규칙을 따로 넣었다.
 */
function buildSectionGroupPrompt(input, calculation, group, options = {}) {
  // 판 2(options.planVersion = 2)만 장 요구 사항·분량 줄·질문 줄이 바뀐다. 판 1 바이트는 v1 해시 테스트가 지킨다.
  const v2 = isSukuyoCompatPlanV2(options.planVersion);
  const specs = group.keys.map((key) => {
    const spec = SUKUYO_SECTION_SPEC_MAP.get(key);
    if (!spec) throw new Error(`알 수 없는 숙요 섹션: ${key}`);
    return spec;
  });
  const groupKeySet = new Set(group.keys);
  const otherTitles = SUKUYO_SECTION_SPECS
    .filter((section) => !groupKeySet.has(section.key))
    .map((section) => section.title.replace(/^\S+\s+/, ""))
    .join(" / ");
  const includesDomains = groupKeySet.has("domains");
  const shape = `{${group.keys.map((key) => `"${key}":{"body":"..."}`).join(",")}}`;
  return appendQuestionFit([
    `아래 숙요점 계산값만 근거로, 두 사람의 궁합 상담문 가운데 아래 ${specs.length}개 장을 작성하십시오.`,
    "본명숙 산출, 관계 거리, 양방향 관계 유형, 기질 속성, 점수는 이미 확정된 값입니다. 다시 계산하거나 바꾸지 마십시오.",
    ...(v2 ? [group.questionOwner ? SUKUYO_V2_QUESTION_OWNER_LINE : SUKUYO_V2_NO_QUESTION_LINE, SUKUYO_V2_ROLE_LINE] : []),
    "",
    "[이번에 쓸 장]",
    ...specs.map((spec) => [
      `● ${spec.title}  (키: ${spec.key})`,
      `   요구 사항: ${(calculation.traits && SUKUYO_TRAIT_GUIDES[spec.key]) || (v2 && SUKUYO_V2_SECTION_GUIDES[spec.key]) || spec.guide}`,
      v2 ? sukuyoV2LengthLine(spec) : `   분량: 제목·공백·마크다운을 제외한 본문 최소 ${spec.targetMinChars.toLocaleString("ko-KR")}자, 상한 ${spec.targetMaxChars.toLocaleString("ko-KR")}자. 늘리는 것보다 밀도를 높이는 쪽이 낫습니다.`,
    ].join("\n")),
    "",
    "각 장 본문은 3~6개 소단락으로 나누고, 마크업은 **굵게**, 번호 목록(1. ), 하이픈 목록(- ), 인용(> ) 네 가지만 사용합니다.",
    `🔴 각 장은 그 주제와 직접 관련된 계산 근거를 **서로 다른 것으로 최소 2개** 인용해 논거로 삼습니다(${calculation.traits ? "두 사람의 성향, 관계 유형 정의, 순행·역행 거리, 오행 상생·상극, 끌림·안정·마찰 수치" : "관계 유형 정의, 순행·역행 거리, 오행 상생·상극, 숙 그룹, 음양 조합, 끌림·안정·마찰 수치"} 중에서). 근거 없는 찬사 문장은 쓰지 않습니다.`,
    "🔴 각 장에서 두 사람의 이름을 실제로 부르며, 이 조합에서만 나올 수 있는 구체적인 장면을 최소 1개 씁니다. 다른 커플에게 그대로 옮겨도 말이 되는 문장은 지우고 다시 쓰십시오.",
    "🔴 이 요청 안의 장들끼리도 같은 비유·같은 첫 문장 구조·같은 사례를 재사용하지 않습니다. 장마다 다른 각도로 접근합니다.",
    "🔴 두 사람이 선 자리(역할)는 방향에 따라 서로 다릅니다. 각 장에서 두 사람을 각각 이름으로 지목하고 그 사람의 자리를 함께 부르며, 자리가 다르면 두 사람에 대한 서술도 실질적으로 달라야 합니다. '서로·둘 다·함께'로 자리 서술을 대체하지 마십시오.",
    "🔴 관계 이름과 자리 이름의 한자는 처음 나올 때 한 줄로 풀어 줍니다(예: 안괴(安壞) — 한쪽은 안(安)의 자리에, 다른 쪽은 괴(壞)의 자리에 섭니다).",
    "🔴 괴(壞)·쇠(衰)·위(危)처럼 무거운 자리도 그 사람을 단정하거나 겁주지 말고, 그 자리에 선 사람이 실제로 할 수 있는 일을 함께 제시합니다.",
    `서사는 '운명적 끌림'(관계 유형·거리·상생 근거)과 '현실적 조율'(${calculation.traits ? "두 성향이 부딪히는 지점·상극 과제" : "상극·그룹 차이·음양 과제"})의 두 축을 오가며 짭니다.`,
    "각 장에 구체적 상황 묘사, 실제 대화체 예시, 번호 행동 지침, 시기별 전망 중 최소 2가지 이상을 넣습니다. 추상어로 분량을 채우지 마십시오.",
    "",
    "[다른 장이 맡은 주제 — 여기서 다루지 않습니다]",
    otherTitles,
    "",
    `아래 형식의 JSON 객체 하나만 반환하십시오: ${shape}`,
    "JSON 외 다른 텍스트를 절대 포함하지 마세요.",
    "",
    ...(calculation.traits ? [...sukuyoTraitLines(calculation.traits, { names: traitNames(input), chapters: SUKUYO_TRAIT_CHAPTERS, chapter: group.id === "essence" ? "nature" : group.id }), ""] : []),
    // 들여쓰기 없이 보낸다 — 그룹마다 반복되는 블록이라 공백이 그대로 5배가 된다.
    "[숙요점 계산 context]",
    JSON.stringify(v2 ? buildSukuyoV2PromptContext(input, calculation, group.questionOwner === true) : buildSukuyoCompatibilityPromptContext(input, calculation)),
    "",
    // 아래 확정값은 그대로 사용자 화면의 근거 패널로도 나간다. 본문이 그 표를 벗어나지 않게 못 박는다.
    ...buildEvidenceRuleLines(buildSukuyoAnalysisBasis(input, calculation)),
    // 궁합은 두 사람의 관계만 다루므로, 개인 운세용 6분야가 아니라 관계가 실제로 작동하는 무대로 나눈다.
    // 영역별 궁합 장이 든 그룹에만 붙인다(나머지 그룹에 붙이면 프롬프트만 불어난다).
    ...(includesDomains ? ["", ...buildDomainAnalysisRuleLines(RELATIONSHIP_ANALYSIS_DOMAINS)] : []),
    ...(v2 && options.hint ? ["", "[보정]", options.hint] : []),
  ].join("\n"), {service:'sukuyo-compatibility-ai',question:v2?input.question:'',owner:"nature.overview (v2); overview (v1)",locale:input.locale});
}

/** 판 2 계산 context. 질문 담당 묶음이 아니면 user_input.question 을 뺀다(질문 인용은 첫 장 한 번뿐). */
function buildSukuyoV2PromptContext(input, calculation, questionOwner = false) {
  const context = buildSukuyoCompatibilityPromptContext(input, calculation);
  return questionOwner ? context : { ...context, user_input: omitKeys(context.user_input, ["question"]) };
}

/**
 * 마지막 웨이브에서 한 번 더 부르는 종합 콜.
 * 별점 8축은 서버가 이미 확정했으므로 LLM 은 "왜 그 점수인지" 한 줄만 쓴다.
 */
function buildSummaryPrompt(input, calculation, options = {}) {
  const v2 = isSukuyoCompatPlanV2(options.planVersion);
  const schema = buildSukuyoCompatibilityJsonSchema(input, calculation);
  const axisLines = SUKUYO_AXIS_SPECS
    .map((spec) => `- ${spec.key} (${spec.label}): ${schema.meta.axes[spec.key].score}점${spec.polarity === "inverse" ? " ※ 높을수록 위험이 크다는 뜻" : ""}`)
    .join("\n");
  return [
    "아래 숙요점 계산값과 이미 확정된 점수를 근거로, 궁합 상담의 요약부를 작성하십시오.",
    "점수는 서버가 계산한 확정값입니다. 점수를 바꾸거나 새로 매기지 마십시오.",
    ...(v2 ? [SUKUYO_V2_NO_QUESTION_LINE] : []),
    "",
    "반환할 JSON 형식:",
    '{"headline": "…", "insight": "…", "scoreNotes": {"emotionBond": "…", "trust": "…", "dialogue": "…", "longevity": "…", "marriage": "…", "conflictRisk": "…", "growth": "…", "karmaBond": "…"}}',
    "",
    "- headline: 이 관계를 한 문장으로 요약합니다. 40~70자. 좋은 말만 쓰지 말고 이 관계의 핵심 긴장까지 담습니다. 예시 형식 — '강한 인연이지만 감정 표현 방식의 차이가 반복되는 관계입니다.'",
    "- insight: 이 관계의 본질을 한 문단으로 설명합니다. 300~450자. 관계 유형과 거리, 오행 관계를 근거로 인용하고, 장점과 취약점을 함께 말합니다.",
    `- scoreNotes: 여덟 축 각각에 대해 '왜 이 점수가 나왔는지'를 60~90자 한 줄로 씁니다. 계산 근거(${calculation.traits ? "두 사람의 성향·관계 유형·거리·오행" : "관계 유형·거리·오행·음양·숙 그룹"})를 반드시 하나 이상 인용하고, 점수를 그대로 반복해 읽지 마십시오.`,
    "  conflictRisk 는 점수가 높을수록 갈등 위험이 크다는 뜻이므로, 높으면 위험 요인을 낮으면 안정 요인을 설명합니다.",
    "",
    "JSON 외 다른 텍스트를 절대 포함하지 마세요.",
    "",
    "[확정된 별점 8축]",
    axisLines,
    "",
    ...(calculation.traits ? [...sukuyoTraitLines(calculation.traits, { names: traitNames(input) }), "headline 과 insight 는 관계 이름이 아니라 두 사람의 성향이 만나 생기는 장면으로 시작합니다.", ""] : []),
    "[숙요점 계산 context]",
    JSON.stringify(v2 ? buildSukuyoV2PromptContext(input, calculation, false) : buildSukuyoCompatibilityPromptContext(input, calculation)),
    "",
    ...buildEvidenceRuleLines(buildSukuyoAnalysisBasis(input, calculation)),
  ].join("\n");
}

function buildFirstPrompt(input, calculation) {
  const personal = input.consultationType === "personal";
  return [
    "아래 계산 데이터만 근거로 숙요점 AI 첫 상담 답변을 작성하세요.",
    "없는 사실을 지어내지 말고, 계산된 27숙과 관계 유형을 중심으로 말하세요.",
    "",
    "[사용자 입력]",
    `- 상담 유형: ${personal ? "개인 상담" : "궁합 상담"}`,
    `- 사용자: ${input.personA.name || "나"} · 성별 ${input.personA.gender || "미입력"} · ${input.personA.birthDate} · ${input.personA.calendarType === "lunar" ? "음력" : "양력"} · 출생시간 ${input.personA.birthTime || "미입력"}`,
    personal ? "" : `- 상대방: ${input.personB.name || "상대"} · 성별 ${input.personB.gender || "미입력"} · ${input.personB.birthDate} · ${input.personB.calendarType === "lunar" ? "음력" : "양력"} · 출생시간 ${input.personB.birthTime || "미입력"}`,
    `- 관계 유형: ${input.relationshipType}`,
    `- 상담 주제: ${input.topic}`,
    `- 사용자의 현재 질문: ${input.question}`,
    "",
    "[숙요점 계산 결과]",
    JSON.stringify({
      personA: {
        shuku: calculation.sukuyoResult.personAShuku,
        index: calculation.personASukuyo.index,
        ...(calculation.traits?.personA ? {} : { keywords: calculation.personASukuyo.keywords,
        strengths: calculation.personASukuyo.strengths,
        shadows: calculation.personASukuyo.shadows }),
      },
      personB: personal ? null : {
        shuku: calculation.sukuyoResult.personBShuku,
        index: calculation.personBSukuyo.index,
        keywords: calculation.personBSukuyo.keywords,
        strengths: calculation.personBSukuyo.strengths,
        shadows: calculation.personBSukuyo.shadows,
      },
      relation: calculation.sukuyoResult,
      compatibility: calculation.compatibility,
    }),
    "",
    ...(calculation.traits ? [...sukuyoTraitLines(calculation.traits, { names: traitNames(input) }), "첫 문단은 이 사람의 타고난 성향을 생활 장면으로 알아봐 주는 말로 시작하고, 장점과 약점, 도움이 되는 행동을 말한 뒤 현재 질문에 답하세요. 아래 흐름은 그다음에 잇습니다.", ""] : []),
    "첫 답변은 Markdown으로 작성하되 다음 흐름을 자연스럽게 모두 포함하세요.",
    "오늘의 달빛 결론, 나의 본명숙, 숙요점 기질, 현재 질문의 흐름, 지금 가장 강하게 작용하는 감정 패턴, 가까운 시기의 변화 가능성, 조심해야 할 관계 습관, 오늘의 행동 처방, 마지막 한 줄 조언.",
    personal ? "" : "궁합 상담이므로 상대방의 본명숙, 관계의 별자리, 관계 거리 또는 관계 유형, 두 사람의 관계 흐름도 반드시 포함하세요.",
  ].filter(Boolean).join("\n");
}

function sanitizeConsultationText(text) {
  let result = clean(text, 60000);
  // 🔴 삭제는 ko 에서만. FORBIDDEN_RESULT_PATTERNS 의 /chapter/gi·/progress/gi·/job/gi·/PDF/gi 가
  // 비-ko 에서는 영어 상담문의 정상 단어를 본문에서 잘라낸다.
  if (canStripForbiddenText()) {
    for (const pattern of FORBIDDEN_RESULT_PATTERNS) result = result.replace(pattern, "");
  }
  return result.replace(/\n{3,}/g, "\n\n").trim();
}

function parseJsonObjectFromText(text) {
  const normalized = String(text || "").replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const start = normalized.indexOf("{");
  const end = normalized.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(normalized.slice(start, end + 1));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch (_) {
    return null;
  }
}

/**
 * 장 하나의 응답에서 본문을 뽑는다. 순수 함수라 가드(verify:llm-generation-resilience)가 직접 돌린다.
 *
 * 🔴 경량 보장 계약: 던지지 않는다. 읽을 수 있는 텍스트가 남아 있는 한 버리지 않고,
 * 정말 아무것도 없을 때만 "" 을 돌려준다 — 호출부가 그때만 실패로 판정해 환급 경로를 돌린다.
 * 여기서 예외를 던지면 결제는 됐는데 결과가 사라진다.
 */
function extractSectionBody(text) {
  const raw = String(text == null ? "" : text).trim();
  if (!raw) return "";
  const parsed = parseJsonObjectFromText(raw);
  const fromJson = cleanRichText(parsed?.body);
  if (fromJson.length >= 240) return fromJson.slice(0, SUKUYO_SECTION_BODY_MAX_CHARS);
  // JSON 이 아니거나 잘렸으면 원문에서 읽을 수 있는 문장을 살린다.
  if (!hasRenderableLlmText(raw, { minChars: 400 })) return fromJson;
  const recovered = looksLikeJsonish(raw) ? (extractReadableTextFromJsonLike(raw) || raw) : raw;
  return cleanRichText(recovered).slice(0, SUKUYO_SECTION_BODY_MAX_CHARS);
}

function looksLikeJsonish(text) {
  const head = String(text || "").trimStart().slice(0, 2);
  return head.startsWith("{") || head.startsWith("[");
}

// 장별 결정론 캐시. 프롬프트 구조가 v1(단일 대형 JSON)과 완전히 달라졌으므로 keyExtra 를 v2 로 올린다 —
// 안 올리면 7일 TTL 캐시가 옛 구조 JSON 을 그대로 돌려준다.
function sukuyoSectionCache(env, keyExtra) {
  return {
    store: createLlmCacheStore(env),
    deterministic: true,
    ttlSeconds: 7 * 24 * 60 * 60,
    keyExtra: `sukuyo-compat-ai-v2-${keyExtra}`,
  };
}

/** 그룹 하나(장 3개)를 생성한다. 실패하면 빈 객체를 돌려주고 나머지 그룹을 죽이지 않는다. */
async function generateSectionGroup(env, input, calculation, group, systemPrompt, attempt = 1, existingSections = {}, truncationRetry = false, options = {}) {
  const v2 = isSukuyoCompatPlanV2(options.planVersion);
  const groupMinChars = group.keys.reduce((sum, key) => sum + SUKUYO_SECTION_SPEC_MAP.get(key).targetMinChars, 0);
  // 직전 시도가 MAX_TOKENS 로 잘렸으면 같은 예산 재시도는 또 잘려 환불된다 — 재시도만 2배(≤32768). 기본 예산(원가 예약)은 그대로.
  const tokens = truncationRetry ? Math.max(SUKUYO_SECTION_BASE_TOKENS, Math.min(32768, SUKUYO_SECTION_BASE_TOKENS * 2)) : SUKUYO_SECTION_BASE_TOKENS;
  try {
    const prompt = v2 ? buildSectionGroupPrompt(input, calculation, group, { planVersion: options.planVersion, hint: options.hint }) : null;
    const ai = await callGeminiJsonWithRetry(env, prompt || buildSectionGroupPrompt(input, calculation, group) + (attempt > 1 ?"\n직전 초안의 빠진 근거와 행동 조언을 보강하여 목표 분량의 완결된 본문을 작성하세요. 같은 문장을 반복하지 마세요." : ""), {
      systemPrompt,
      taskType: "fortune",
      temperature: 0.74,
      attempts: 1,
      baseTokens: tokens,
      capTokens: Math.max(tokens, SUKUYO_SECTION_CAP_TOKENS),
      responseMimeType: "application/json",
      responseSchema: jsonSchemaFromExample(Object.fromEntries(group.keys.map(key => [key, { body: "" }]))),
      timeoutMs: SUKUYO_SECTION_TIMEOUT_MS,
      // 🔴 유료 라우트에서 폴백을 켰으면 fallbackMinChars 는 필수다(관례: 최소 분량 × 0.3).
      // 없으면 Workers AI 폴백이 8% 분량을 정상 결제로 통과시킨다.
      fallbackMinChars: Math.round(groupMinChars * 0.3),
      cache: attempt === 1 ? sukuyoSectionCache(env, v2 ? `plan2-${group.id}` : group.id) : undefined,
    });
    const provider = clean(ai?.provider || "");
    const model = clean(ai?.model || "");
    if (!ai?.ok || ((/mock/i.test(provider) || /mock/i.test(model) || ai?.isMock === true) && !isStagingLlmMockEnabled(env))) return { sections: {}, provider: "", model: "" };
    const raw = sanitizeConsultationText(ai?.text || "");
    const parsed = parseJsonObjectFromText(raw) || {};
    const sections = {};
    const sourceBodies = {};
    // 판 2 구제용: 반복 검사로 거절된 장도 초안으로 남긴다(마지막 시도에서만 겹친 문장을 걷어 내고 쓴다).
    const drafts = {};
    group.keys.forEach((key) => {
      const spec = SUKUYO_SECTION_SPEC_MAP.get(key);
      const rawBody = typeof parsed[key]?.body === "string" ? parsed[key].body : "";
      if (countPaidReportBodyChars(rawBody)) drafts[key] = { title: spec.title, body: trimPaidReportText(cleanRichText(rawBody), spec.targetMaxChars) };
      const others = Object.entries({ ...existingSections, ...sourceBodies }).filter(([other]) => other !== key).map(([, row]) => row.body).join("\n");
      if (!countPaidReportBodyChars(rawBody) || hasRepeatedReportPassage(`${others}\n${rawBody}`)) return;
      const body = trimPaidReportText(cleanRichText(rawBody), spec.targetMaxChars);
      if (countPaidReportBodyChars(body) > 0 && !hasRepeatedReportPassage(body)) {
        sections[key] = { title: spec.title, body };
        sourceBodies[key] = { body: rawBody };
      }
    });
    return { sections, drafts, provider, model, rawText: ai.rawText || ai.text, truncated: ai.truncated === true };
  } catch (error) {
    logSukyoAi("[Sukyo AI Section Group Failed]", {
      route: "/api/sukuyo-compatibility-ai/generate",
      requestId: input.idempotencyKey,
      sectionGroup: group.id,
      errorMessage: clean(error?.message || error, 300),
    });
    return { sections: {}, provider: "", model: "" };
  }
}

/** 요약부(한 줄 요약·핵심 인사이트·축별 근거). 실패해도 상담 자체는 성립하므로 null 을 허용한다. */
async function generateSummary(env, input, calculation, systemPrompt, options = {}) {
  const v2 = isSukuyoCompatPlanV2(options.planVersion);
  try {
    const ai = await callGeminiJsonWithRetry(env, v2 ? buildSummaryPrompt(input, calculation, { planVersion: options.planVersion }) : buildSummaryPrompt(input, calculation), {
      systemPrompt,
      taskType: "fortune",
      temperature: 0.7,
      attempts: 1,
      baseTokens: 4000,
      capTokens: 5200,
      responseMimeType: "application/json",
      responseSchema: jsonSchemaFromExample({ headline: "", insight: "", scoreNotes: Object.fromEntries(SUKUYO_AXIS_SPECS.map(spec => [spec.key, ""])) }),
      timeoutMs: SUKUYO_SECTION_TIMEOUT_MS,
      fallbackMinChars: 400,
      // 판 2 두 번째 시도는 캐시를 건너뛴다(첫 시도가 캐시된 실패 응답이면 그대로 되돌아온다).
      cache: v2 && options.attempt > 1 ? undefined : sukuyoSectionCache(env, v2 ? "plan2-summary" : "summary"),
    });
    if (!ai?.ok) return null;
    const parsed = parseJsonObjectFromText(sanitizeConsultationText(ai?.text || ""));
    if (!parsed) return null;
    const scoreNotes = {};
    SUKUYO_AXIS_SPECS.forEach((spec) => {
      const note = clean(parsed?.scoreNotes?.[spec.key], 200);
      if (note) scoreNotes[spec.key] = note;
    });
    const headline = clean(parsed.headline, 160);
    const insight = cleanRichText(parsed.insight, 1200);
    if (!headline && !insight && !Object.keys(scoreNotes).length) return null;
    return { headline, insight, scoreNotes };
  } catch (error) {
    logSukyoAi("[Sukyo AI Summary Failed]", {
      route: "/api/sukuyo-compatibility-ai/generate",
      requestId: input.idempotencyKey,
      errorMessage: clean(error?.message || error, 300),
    });
    return null;
  }
}

/**
 * 저장된 섹션을 보존하고 한 요청에 한 그룹을 만든다. 요약은 본문이 끝난 다음 요청에서 쓴다.
 */
function sukuyoVoice(env, meta) {
  return { domains:['sukuyo'], answerVoice: Object.hasOwn(meta || {}, 'answerVoice') ? meta.answerVoice : selectAnswerVoice(env) && PLAIN_ANSWER_VOICE_VERSION };
}

async function createCompatibilityAnswer(env, input, calculation, options = {}) {
  const sections = { ...(options.sections || {}) };
  const attempts = { ...(options.attempts || {}) };
  const valid = key => typeof sections[key]?.body === "string" && countPaidReportBodyChars(sections[key].body) > 0 && !hasRepeatedReportPassage(sections[key].body);
  const rawResponses = { ...(options.rawResponses || {}) };
  const isComplete = key => valid(key) && countPaidReportBodyChars(sections[key].body) >= 40;
  const groupComplete = group => group.keys.every(isComplete);
  const pending = SUKUYO_SECTION_GROUPS.filter(group => !groupComplete(group));
  const group = pending[0];
  if (group && Number(attempts[group.id] || 0) >= 2) throw Object.assign(new Error(MESSAGES.llmFailed), { code: "LLM_FAILED", status: 503 });
  let provider = "", model = "";
  let summary = options.summary || null;
  if (group) {
    const attempt = Number(attempts[group.id] || 0) + 1;
    const lengthRepair = group.keys.some(valid);
    if (lengthRepair) attempts[`${group.id}:lengthRepair`] = 1;
    attempts[group.id] = attempt;
    await options.onReserve?.(group.id, attempt, lengthRepair);
    const systemPrompt = await appendExpertPersona(env, "hanbi", traitSystemPrompt(await cmsPromptText(env, "sukuyo-compatibility-json", COMPATIBILITY_JSON_SYSTEM_PROMPT), calculation), options.voice);
    const generated = await generateSectionGroup(env, input, calculation, group, systemPrompt, attempt, sections, Boolean(attempts[`${group.id}:truncated`]));
    if (generated.truncated) attempts[`${group.id}:truncated`] = 1;
    for (const [key, row] of Object.entries(generated.sections)) {
      const others = Object.entries(sections).filter(([other]) => other !== key).map(([, value]) => value.body).join("\n");
      if (hasRepeatedReportPassage(`${others}\n${row.body}`)) continue;
      if (!isComplete(key) && (!valid(key) || countPaidReportBodyChars(row.body) > countPaidReportBodyChars(sections[key].body))) sections[key] = row;
    }
    rawResponses[group.id] = generated.rawText || "";
    provider = generated.provider; model = generated.model;
    await options.onCheckpoint?.({ sections, summary, rawResponses, truncatedGroup: generated.truncated ? group.id : "" });
  }
  if (!group && !summary && !attempts.summary) {
    attempts.summary = 1;
    await options.onReserve?.('summary', 1, false);
    const systemPrompt = await appendExpertPersona(env, "hanbi", traitSystemPrompt(await cmsPromptText(env, "sukuyo-compatibility-json", COMPATIBILITY_JSON_SYSTEM_PROMPT), calculation), options.voice);
    summary = await generateSummary(env, input, calculation, systemPrompt);
    await options.onCheckpoint?.({ sections, summary, rawResponses });
  }
  const summaryPending = !summary && !attempts.summary;
  const complete = !summaryPending && SUKUYO_SECTION_GROUPS.every(groupComplete)
    && !hasRepeatedReportPassage(Object.values(sections).map(row => row.body).join("\n"));
  const result = { meta: buildSukuyoCompatibilityJsonSchema(input, calculation).meta, ...(summary || {}), sections };
  return { content: JSON.stringify(result, null, 2), provider, model, complete, sections, attempts, retryable: summaryPending || SUKUYO_SECTION_GROUPS.some(row => Number(attempts[row.id] || 0) < 2 && row.keys.some(key => !isComplete(key))) };
}

/**
 * 판 2(llmMeta.groupPlanVersion = 2). 한 요청에 공급자 호출 하나: 정리되지 않은 첫 묶음 하나, 다 정리되면 요약 하나.
 * - 장이 비면 다시 쓴다. 말투 이탈·질문 재인용은 [보정] 힌트로 한 번, 분량 미달은 상담 전체 2번까지 다시 쓴다.
 * - 시도를 다 쓰면 거절된 초안까지 구제해 받고(빈 장은 건너뜀) 던지지 않는다. 짧은 것은 배달을 막지 않는다.
 * - 요약은 두 번, 그래도 없으면 확정 점수로 만든 요약을 쓴다.
 * - 모든 묶음이 정리됐는데 본문이 하나도 없을 때만 LLM_FAILED(호출부가 환불한다).
 * attempts 키: <묶음> 시도 수, <묶음>:settled, :softRepair, :lengthRepair, :salvaged, :skipped, :truncated, lengthRepairs, summary, summary:fallback.
 */
async function createCompatibilityAnswerV2(env, input, calculation, options = {}) {
  const planVersion = SUKUYO_COMPAT_GROUP_PLAN_VERSION;
  const sections = { ...(options.sections || {}) };
  const attempts = { ...(options.attempts || {}) };
  const rawResponses = { ...(options.rawResponses || {}) };
  let summary = options.summary || null;
  const chars = (key, from = sections) => typeof from[key]?.body === "string" ? countPaidReportBodyChars(from[key].body) : 0;
  const settled = (group) => attempts[`${group.id}:settled`] === 1;
  const bodiesExcept = (keys) => Object.entries(sections).filter(([key]) => !keys.includes(key)).map(([, row]) => row.body).join("\n");
  const systemPrompt = async () => appendExpertPersona(env, "hanbi", traitSystemPrompt(await cmsPromptText(env, "sukuyo-compatibility-json", COMPATIBILITY_JSON_SYSTEM_PROMPT), calculation), options.voice);
  const group = SUKUYO_V2_SECTION_GROUPS.find((row) => !settled(row));
  let provider = "", model = "";
  if (group) {
    const attempt = Number(attempts[group.id] || 0) + 1;
    const pick = () => Object.fromEntries(group.keys.filter((key) => sections[key]).map((key) => [key, sections[key]]));
    const softContext = { questionOwner: group.questionOwner === true, question: input.question };
    const shortRows = group.keys.filter((key) => chars(key) > 0 && chars(key) < SUKUYO_SECTION_SPEC_MAP.get(key).minChars)
      .map((key) => ({ key, chars: chars(key), target: SUKUYO_SECTION_SPEC_MAP.get(key).targetMinChars }));
    const priorIssues = attempt > 1 ? detectSukuyoSoftIssues(pick(), softContext) : [];
    const hint = [attempt > 1 ? sukuyoLengthRepairHint(shortRows) : "", priorIssues.length ? sukuyoSoftIssueHint(priorIssues) : ""].filter(Boolean).join("\n");
    attempts[group.id] = attempt;
    await options.onReserve?.(group.id, attempt, shortRows.length > 0);
    const generated = await generateSectionGroup(env, input, calculation, group, await systemPrompt(), attempt, sections, Boolean(attempts[`${group.id}:truncated`]), { planVersion, hint });
    if (generated.truncated) attempts[`${group.id}:truncated`] = 1;
    for (const key of group.keys) {
      const row = generated.sections?.[key];
      if (!row) continue;
      if (hasRepeatedReportPassage(`${bodiesExcept([key])}\n${row.body}`)) continue;
      const current = chars(key);
      const next = countPaidReportBodyChars(row.body);
      const currentDrift = current > 0 && detectSukuyoSoftIssues({ [key]: sections[key] }, softContext).length > 0;
      const nextDrift = detectSukuyoSoftIssues({ [key]: row }, softContext).length > 0;
      if (!current || (next >= current && !(nextDrift && !currentDrift)) || (currentDrift && !nextDrift && next >= current * 0.85)) sections[key] = row;
    }
    const issues = detectSukuyoSoftIssues(pick(), softContext);
    const missing = group.keys.filter((key) => !chars(key));
    const short = group.keys.filter((key) => chars(key) > 0 && chars(key) < SUKUYO_SECTION_SPEC_MAP.get(key).minChars);
    const last = attempt >= SUKUYO_V2_GROUP_MAX_ATTEMPTS;
    let retry = false;
    if (!last && missing.length) retry = true;
    else if (!last && issues.length && !attempts[`${group.id}:softRepair`]) { attempts[`${group.id}:softRepair`] = 1; retry = true; }
    else if (!last && short.length && Number(attempts.lengthRepairs || 0) < SUKUYO_V2_LENGTH_REPAIR_LIMIT) {
      attempts.lengthRepairs = Number(attempts.lengthRepairs || 0) + 1;
      attempts[`${group.id}:lengthRepair`] = 1;
      retry = true;
    }
    if (!retry) {
      // 정리: 말투·재인용 문장을 걷어 내고, 빈 장은 이번 초안에서 겹친 문장을 걷어 낸 뒤 구제한다.
      const scrubbed = scrubSukuyoSoftIssues(pick(), issues);
      let finalRows = scrubbed;
      if (missing.length) {
        const pool = Object.fromEntries(group.keys.map((key) => [key, scrubbed[key] || generated.drafts?.[key]]).filter(([, row]) => row));
        finalRows = salvageSukuyoGroup(pool, group.keys, bodiesExcept(group.keys));
        if (missing.some((key) => finalRows[key])) attempts[`${group.id}:salvaged`] = 1;
      }
      // 첫 묶음에 두 사람의 대표 성향이 빠졌으면 첫 장 앞에 덧붙인다(거절하지 않는다).
      if (group.questionOwner && calculation.traits) {
        const added = missingSukuyoTraits(group.keys.map((key) => finalRows[key]?.body || "").join("\n\n"), calculation.traits, traitNames(input));
        if (added) finalRows = { ...finalRows, twoStars: { title: SUKUYO_SECTION_SPEC_MAP.get("twoStars").title, body: [added, finalRows.twoStars?.body].filter(Boolean).join("\n\n") } };
      }
      for (const key of group.keys) delete sections[key];
      Object.assign(sections, finalRows);
      const skipped = group.keys.filter((key) => !finalRows[key]).length;
      if (skipped) attempts[`${group.id}:skipped`] = skipped;
      attempts[`${group.id}:settled`] = 1;
    }
    rawResponses[group.id] = generated.rawText || "";
    provider = generated.provider; model = generated.model;
    await options.onCheckpoint?.({ sections: orderSukuyoV2Sections(sections), summary, rawResponses, attempts });
  }
  const allSettled = SUKUYO_V2_SECTION_GROUPS.every(settled);
  const hasBody = Object.keys(sections).some((key) => chars(key) > 0);
  if (allSettled && !hasBody) throw Object.assign(new Error(MESSAGES.llmFailed), { code: "LLM_FAILED", status: 503 });
  if (!group && !summary) {
    const attempt = Number(attempts.summary || 0) + 1;
    attempts.summary = attempt;
    await options.onReserve?.("summary", attempt, false);
    summary = await generateSummary(env, input, calculation, await systemPrompt(), { planVersion, attempt });
    if (!summary && attempt >= SUKUYO_V2_SUMMARY_MAX_ATTEMPTS) {
      const { fallback: _fallback, ...rest } = buildSukuyoFallbackSummary(buildSukuyoCompatibilityJsonSchema(input, calculation).meta, SUKUYO_AXIS_SPECS);
      summary = rest;
      attempts["summary:fallback"] = 1;
    }
    await options.onCheckpoint?.({ sections: orderSukuyoV2Sections(sections), summary, rawResponses, attempts });
  }
  const ordered = orderSukuyoV2Sections(sections);
  const complete = allSettled && Boolean(summary);
  const result = { planVersion, meta: buildSukuyoCompatibilityJsonSchema(input, calculation).meta, ...(summary || {}), sections: ordered };
  return { content: JSON.stringify(result, null, 2), provider, model, complete, sections: ordered, attempts, retryable: !complete };
}

async function saveSukuyoCheckpoint(sessionId, userId, generationLease, values) {
  try {
    const saved = await SukuyoCompatibilityAiConsultation.findOneAndUpdate({ _id: sessionId, userId, status: "generating", generationLease }, { $set: values }, { new: true }).lean();
    const confirmed = saved && await SukuyoCompatibilityAiConsultation.findOne({ _id: sessionId, userId }).lean();
    if (!confirmed || Object.entries(values).some(([key, value]) => JSON.stringify(key.split('.').reduce((at, part) => at?.[part], confirmed)) !== JSON.stringify(value))) throw resultStorageUnavailable(sessionId);
    return confirmed;
  } catch { throw resultStorageUnavailable(sessionId); }
}

/** 개인 상담(단일 텍스트)은 예전 그대로 한 번에 만든다 — 분량이 4천 토큰대라 배치가 필요 없다. */
async function createPersonalAnswer(env, input, calculation, options = {}) {
  if (isSukuyoCompatPlanV2(options.planVersion)) return createPersonalAnswerV2(env, input, calculation, options);
  const ai = await callGeminiText(env, buildFirstPrompt(input, calculation), {
    systemPrompt: await appendExpertPersona(env, "hanbi", await cmsPromptText(env, "sukuyo-compatibility", SYSTEM_PROMPT), options.voice),
    taskType: "fortune",
    temperature: 0.74,
    timeoutMs: clampSyncLlmTimeoutMs(Number(env.SUKUYO_COMPAT_AI_TIMEOUT_MS) || 55000),
    maxOutputTokens: 4096,
    cache: sukuyoSectionCache(env, "personal"),
  });
  const provider = clean(ai?.provider || "");
  const model = clean(ai?.model || "");
  const isMock = (/mock/i.test(provider) || /mock/i.test(model) || ai?.isMock === true) && !isStagingLlmMockEnabled(env);
  const content = sanitizeConsultationText(ai?.text || "");
  if (!ai?.ok || isMock || content.length < 240) {
    const llmError = Object.assign(new Error(MESSAGES.llmFailed), { code: "LLM_FAILED", status: 503 });
    logSukyoAi("[Sukyo AI LLM Error]", {
      route: "/api/sukuyo-compatibility-ai/generate",
      requestId: input.idempotencyKey,
      consultationType: input.consultationType,
      providerReason: isMock ? "mock_provider_blocked" : provider || model || "llm_failed",
      errorMessage: clean(ai?.error || ai?.message || "LLM_FAILED"),
    }, llmError, env);
    throw llmError;
  }
  return { content, provider, model };
}

/**
 * 판 2 개인 상담. 비지 않은 글이면 받는다(240자 하한 없음). 첫 호출이 빈손이고 엣지 컷까지 시간이 남으면
 * 같은 요청에서 캐시 없이 한 번 더 부른다. 둘 다 비면 LLM_FAILED(호출부가 환불한다).
 */
async function createPersonalAnswerV2(env, input, calculation, options = {}) {
  const startedAt = Date.now();
  const systemPrompt = await appendExpertPersona(env, "hanbi", await cmsPromptText(env, "sukuyo-compatibility", SYSTEM_PROMPT), options.voice);
  const baseTimeout = clampSyncLlmTimeoutMs(Number(env.SUKUYO_COMPAT_AI_TIMEOUT_MS) || 55000);
  let last = {};
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const remaining = EDGE_RESPONSE_DEADLINE_MS - 20000 - (Date.now() - startedAt);
    if (attempt > 1 && remaining < 20000) break;
    const ai = await callGeminiText(env, buildFirstPrompt(input, calculation), {
      systemPrompt,
      taskType: "fortune",
      temperature: 0.74,
      timeoutMs: attempt === 1 ? baseTimeout : clampSyncLlmTimeoutMs(Math.min(baseTimeout, remaining)),
      maxOutputTokens: 4096,
      // 판 1의 240자 하한이 없으니 짧은 Workers AI 폴백 스텁만 막는다(관례: 240 × 0.3).
      fallbackMinChars: 72,
      cache: attempt === 1 ? sukuyoSectionCache(env, "plan2-personal") : undefined,
    }).catch((error) => ({ ok: false, error: error?.message || String(error) }));
    const provider = clean(ai?.provider || "");
    const model = clean(ai?.model || "");
    const isMock = (/mock/i.test(provider) || /mock/i.test(model) || ai?.isMock === true) && !isStagingLlmMockEnabled(env);
    const content = sanitizeConsultationText(ai?.text || "");
    if (ai?.ok && !isMock && countPaidReportBodyChars(content) > 0) return { content: [missingSukuyoTraits(content, calculation.traits, traitNames(input)), content].filter(Boolean).join("\n\n"), provider, model };
    last = { provider, model, isMock, error: ai?.error || ai?.message };
  }
  const llmError = Object.assign(new Error(MESSAGES.llmFailed), { code: "LLM_FAILED", status: 503 });
  logSukyoAi("[Sukyo AI LLM Error]", {
    route: "/api/sukuyo-compatibility-ai/generate",
    requestId: input.idempotencyKey,
    consultationType: input.consultationType,
    groupPlanVersion: SUKUYO_COMPAT_GROUP_PLAN_VERSION,
    providerReason: last.isMock ? "mock_provider_blocked" : last.provider || last.model || "llm_failed",
    errorMessage: clean(last.error || "LLM_FAILED"),
  }, llmError, env);
  throw llmError;
}

// 저장된 상담 문서에서 근거를 다시 계산한다. 궁합 상담(두 사람)만 대상이며,
// 옛 문서에 생년월일이 빠져 있는 등의 이유로 계산이 안 되면 근거 없이 넘어간다(결과 조회 자체는 막지 않는다).
async function safeSukuyoAnalysisBasis(raw) {
  try {
    if (!raw?.personA?.birthDate || !raw?.personB?.birthDate) return null;
    // 저장된 사람 정보에는 birthParts가 없으므로 normalizeInput을 다시 태워 계산 가능한 형태로 되돌린다.
    const input = normalizeInput({
      consultationType: "compatibility",
      personA: raw.personA,
      personB: raw.personB,
      relationshipType: raw.relationshipType,
      topic: raw.topic,
    });
    if (!input.ok) return null;
    const reading = startSukuyoReading(raw.llmMeta || {}, {}, MANSION_RULE_ID);
    return buildSukuyoAnalysisBasis(input, await calculateSukuyo(input, {}, "", reading.mansionRule, reading.traits));
  } catch {
    return null;
  }
}

// 🔴 시드가 생기기 전에 저장된 문서에는 status 필드 자체가 없다(스키마에 없었다). 그 문서들은 전부
// "생성이 끝난 뒤에만" 저장됐으므로 완료로 읽어야 한다. status 를 그대로 비교하면
// (undefined === "completed") 가 거짓이라 옛 상담이 전부 미완료로 분류되고, 재-POST 가 결제된 본문을
// 빈 시드(messages: [])로 덮어쓴 뒤 6회 생성을 다시 태운다. 상담문은 사본이 없어 복구도 안 된다.
// 그래서 status 를 읽는 모든 지점이 이 함수만 쓴다 — doc.status 를 직접 비교하지 말 것.
function consultationStatus(doc) {
  return clean(doc?.status) || "completed";
}

// 창을 넘긴 generating 은 아무도 만들고 있지 않다(그 요청은 엣지 컷에 이미 죽었다).
// 타임스탬프가 없으면 stale 로 보지 않는다 — 살아 있는 생성을 오판으로 죽이는 쪽이 더 나쁘다.
function isStaleGenerating(doc) {
  const stampedAt = doc?.updatedAt || doc?.createdAt;
  if (!stampedAt) return false;
  const stampedMs = new Date(stampedAt).getTime();
  if (!Number.isFinite(stampedMs)) return false;
  return Date.now() - stampedMs >= SUKUYO_COMPAT_AI_GENERATING_FRESH_MS;
}

async function serializeConsultation(doc) {
  const raw = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: String(raw._id || raw.id || ""),
    status: consultationStatus(raw),
    personA: raw.personA,
    personB: raw.personB,
    sukuyoResult: raw.sukuyoResult,
    // 두 사람의 생년월일은 예전부터 저장돼 있으므로 근거를 다시 계산해 붙인다
    // (이 변경 이전에 만들어진 상담도 근거 패널을 그대로 얻는다). 순수 계산이라 실패는 조용히 넘긴다.
    analysisBasis: raw.llmMeta?.calculation && raw.llmMeta?.resumeBody ? buildSukuyoAnalysisBasis(normalizeInput(raw.llmMeta.resumeBody), raw.llmMeta.calculation) : await safeSukuyoAnalysisBasis(raw),
    idempotencyKey: raw.idempotencyKey,
    saved: consultationStatus(raw) === "completed",
    relationshipType: raw.relationshipType,
    topic: raw.topic,
    accessType: raw.accessType,
    consultationType: raw.relationshipType === "개인 상담" ? "personal" : "compatibility",
    groupPlanVersion: isSukuyoCompatPlanV2(raw.llmMeta?.groupPlanVersion) ? SUKUYO_COMPAT_GROUP_PLAN_VERSION : 1,
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function executionAccessMethod(accessType) {
  if (accessType === "paid") return "single";
  if (accessType === "subscription") return "monthly";
  return "pass";
}

// 선차감(코인/월정석)된 접근에서 생성이 실패하면 차감을 되돌린다.
// vedic-ai.js의 restorePrepaidAccessOnFailure와 동일한 멱등 환급 규약을 따른다.
async function restorePrepaidAccessOnFailure(env, auth, access, error, requestId = "") {
  const accessType = clean(access?.accessType).toLowerCase();
  // 이용권 커버: 결제 화면(pass-check)이나 접근 판정이 이 requestId 로 차감한 한도를 증빙으로 되돌린다.
  // 증빙(delta 0, PASS/FAMILY)이 없으면 아무것도 하지 않으므로 관리자·토큰 접근은 그대로 제외된다.
  if (accessType === "pass" && requestId) {
    try {
      const { refundPassUseEvidence } = await import("../lib/pass-consumption.js");
      const result = await refundPassUseEvidence({ userId: String(auth?.userId || ""), featureKey: FEATURE_KEY,
        requestId, refundId: `sukuyo-compatibility-ai:${requestId}` });
      return result?.refunded === true;
    } catch (restoreError) {
      logSukyoAi("[Sukyo AI LLM Refund Failed]", { route: "/api/sukuyo-compatibility-ai/generate", accessType, requestId,
        errorMessage: clean(restoreError?.message || restoreError, 300) }, restoreError, env);
      return false;
    }
  }
  // 월정석 이외 커버(family/license)·관리자·토큰 접근은 차감이 없으므로 환급 대상 아님.
  if (!["paid", "subscription"].includes(accessType)) return false;
  const evidenceId = clean(access?.paymentId, 160);
  if (!isObjectIdLike(evidenceId)) return false; // PG 직접결제(merchantUid 문자열)는 재시도로 자가복구되므로 제외.

  const userId = String(auth?.userId || "");
  const failureMessage = clean(error?.message || error || "sukuyo compatibility generation failed", 500);

  try {
    const { canRestoreSukuyoDebit } = await import("../lib/sukuyo-refund-eligibility.js");
    if (!await canRestoreSukuyoDebit(env, { userId, evidenceId, requestId })) return false;
    if (accessType === "subscription") {
      const { restoreSukuyoMonthlyRefund } = await import("../lib/sukuyo-monthly-refund.js");
      return await restoreSukuyoMonthlyRefund(env, { userId, evidenceId, failureMessage });
    }

    const { restoreSukuyoLegacyRefund } = await import("../lib/sukuyo-legacy-refund.js");
    return await restoreSukuyoLegacyRefund(env, { userId, evidenceId, failureMessage });
  } catch (restoreError) {
    logSukyoAi("[Sukyo AI LLM Refund Failed]", {
      route: "/api/sukuyo-compatibility-ai/generate",
      accessType,
      evidenceId,
      errorMessage: clean(restoreError?.message || restoreError, 300),
    }, restoreError, env);
    return false;
  }
}

async function recordSuccessfulUsage(auth, idempotencyKey, access, consultation, now) {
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
        amountCoins: accessMethod === "single" ? COIN_PRICE : 0,
        amountKRW: accessMethod === "single" ? AMOUNT_KRW : 0,
        monthlyDeductedAmount: accessMethod === "monthly" ? COIN_PRICE : 0,
        paymentId: access.paymentId || "",
        orderId: access.paymentId || idempotencyKey,
        consumedAt: now,
        idempotencyKey: `${FEATURE_KEY}:${auth.userId}:${idempotencyKey}`.slice(0, 180),
      },
      $set: {
        status: "completed",
        completedAt: now,
        resultId: String(consultation._id || ""),
        result: {
          consultationId: String(consultation._id || ""),
          featureKey: FEATURE_KEY,
          accessType: access.accessType,
        },
      },
    },
    { upsert: true },
  );
}

async function confirmSukuyoDelivery(userId, sessionId, messages, lease) {
  try {
    const completed = await SukuyoCompatibilityAiConsultation.findOneAndUpdate(
      { _id: sessionId, userId, status: "delivery_pending", generationLease: lease },
      { $set: { status: "completed", generationError: null } }, { new: true },
    ).lean();
    const confirmed = await SukuyoCompatibilityAiConsultation.findOne({ _id: sessionId, userId }).lean();
    const messageBodies = (items) => JSON.stringify((items || []).map(({ role, content }) => ({ role, content })));
    if ((!completed && confirmed?.status !== "completed") || confirmed?.status !== "completed" || messageBodies(confirmed.messages) !== messageBodies(messages)) throw resultStorageUnavailable(sessionId);
    return confirmed;
  } catch { throw resultStorageUnavailable(sessionId); }
}

// 2026-11-20 R10 다시 시도 우선(사용자 결정 "다시 시도+7일 환불 도입", 베다점·점성술·자미두수 R10 과 같은 정책).
// 웹 생성 실패는 바로 환불하지 않고 추가 결제·차감 없는 다시 시도를 연다. 환불 시각 = 생성 + 7일(연장 없음),
// 고객이 환불을 요청하면 즉시. 토스 미니앱·계산 실패·표지 저장 실패·창이 지난 실패는 기존 즉시 경로를 그대로 탄다.
function sukuyoRetryMeta(request, doc, error, access) {
  if (nativeTossContext(request) || !doc || doc.accessSource === "toss") return null;
  const meta = retryableFailureMeta(doc, Date.now(), clean(error?.code || "LLM_GENERATION_FAILED", 40));
  if (!meta) return null;
  // 보류 뒤 정산이 요청 없이도 같은 증빙을 되돌릴 수 있게 실패 당시의 접근 증빙만 남긴다(토큰·결제 원문 없음).
  return { ...meta, access: { accessType: clean(access?.accessType, 40), paymentId: clean(access?.paymentId, 180), claimEvidenceId: clean(access?.claimEvidenceId, 180) } };
}
// 응답용 다시 시도 상태. 최상위 retryable 은 클라이언트에서 "자동으로 계속 조회"라는 뜻이라 쓰지 않는다.
function sukuyoRetryPayload(request, doc) {
  if (nativeTossContext(request) || !doc || doc.accessSource === "toss") return {};
  const state = publicRetryState(doc, Date.now());
  const sessionId = String(doc._id || "");
  return state ? { message: MESSAGES.llmRetry, sessionId, refunded: false, retry: { available: true, refundAt: state.refundAt, sessionId } } : {};
}
// 본문 없이 실패한 건만 보류되므로(본문이 있으면 partial 로 이어 쓴다) 시도 기록을 모두 새로 연다 — 토스 다시 시도와 같은 처리.
export const sukuyoRetryReset = () => ({ "llmMeta.attempts": {} });
async function sukuyoRetryOwner(request, env) {
  let auth;
  try { auth = await requireAuth(request, env, { userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION }); }
  catch (error) {
    if (isTransientMongoError(error)) throw error;
    return { response: json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.login }, { status: 401 }) };
  }
  const body = await readJson(request);
  const sessionId = clean(body?.sessionId || body?.resultId, 60);
  if (!isObjectIdLike(sessionId)) return { response: notFound() };
  await connectDb(env);
  const stored = await SukuyoCompatibilityAiConsultation.findOne({ _id: sessionId, userId: auth.userId }).lean();
  if (!stored || stored.accessSource === "toss") return { response: notFound() };
  return { owner: { id: sessionId, userId: auth.userId }, auth };
}
// 다시 시도(무료): 같은 소유자의 보류 건만 이어쓰기(partial)로 되돌리고 기존 재개 경로(resumeSessionId)로 돈다.
async function handleRetry(request, env) {
  if (nativeTossContext(request)) return json({ ok: false, reason: "RETRY_NOT_AVAILABLE", message: MESSAGES.llmFailed }, { status: 409 });
  const { response, owner, auth } = await sukuyoRetryOwner(request, env);
  if (response) return response;
  const reopened = await reopenRetryableConsultation(SukuyoCompatibilityAiConsultation, owner, Date.now(), { reset: sukuyoRetryReset, idKey: "_id" });
  if (!reopened.ok && reopened.reason !== "CONFLICT") {
    const latest = await SukuyoCompatibilityAiConsultation.findOne({ _id: owner.id, userId: owner.userId }).lean().catch(() => null);
    if (!latest) return notFound();
    if (consultationStatus(latest) === "completed") return json({ ok: true, consultation: await serializeConsultation(latest), reused: true });
    return json({ ok: false, reason: reopened.reason, message: MESSAGES.llmFailed, ...sukuyoRetryPayload(request, latest) }, { status: 409 });
  }
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  headers.delete("content-length");
  return handleStart(new Request(request.url, { method: "POST", headers, body: JSON.stringify({ resumeSessionId: owner.id }) }), env, auth);
}
// 고객 환불 요청: 보류 건을 환불 대상으로 넘기고 바로 정산을 시도한다(실패해도 환불 크론이 이어 정산).
async function handleRefundRequest(request, env) {
  if (nativeTossContext(request)) return json({ ok: false, reason: "REFUND_REQUEST_NOT_AVAILABLE" }, { status: 409 });
  const { response, owner } = await sukuyoRetryOwner(request, env);
  if (response) return response;
  const marked = await markRetryableRefundDue(SukuyoCompatibilityAiConsultation, owner, Date.now(), "CUSTOMER_REQUEST", { idKey: "_id" });
  if (!marked.ok) return json({ ok: false, reason: marked.reason || "NOT_RETRYABLE" }, { status: 409 });
  let refundStatus = "pending";
  try { refundStatus = (await settleSukuyoRetryRefund(env, owner)).refundStatus; }
  catch (error) {
    logSukyoAi("[Sukyo AI Retry Refund Failed]", { route: "/api/sukuyo-compatibility-ai/refund-request", errorMessage: clean(error?.message || error, 300) }, error, env);
  }
  return json({ ok: true, sessionId: owner.id, refunded: refundStatus === "refunded", refundStatus });
}
// PG 카드 단건은 접근 판정에서 이용권(pass)으로 돌아오기도 한다(requestId 로 증명된 카드). 그래서 접근 종류가 아니라
// 이 상담의 증빙 ID(요청 키·주문 번호·claim 한 결제 문서)로 같은 기능의 결제 완료 카드를 직접 찾는다.
async function findSukuyoCardPayment(userId, access, idempotencyKey, resumeBody) {
  const ids = new Set(collectBillingEvidenceIds({ ...(resumeBody && typeof resumeBody === "object" ? resumeBody : {}), idempotencyKey }));
  for (const value of [access?.paymentId, idempotencyKey]) { const id = clean(value, 180); if (id) ids.add(id); }
  const clauses = [...ids].flatMap(id => [{ requestId: id }, { idempotencyKey: id }, { merchantUid: id }, { impUid: id }]);
  const claimId = clean(access?.claimEvidenceId, 160);
  if (isObjectIdLike(claimId)) clauses.push({ _id: claimId });
  if (!clauses.length) return null;
  return Payment.findOne({ userId, featureKey: FEATURE_KEY, paymentType: "digital_content",
    status: { $in: ["paid", "success", "fulfilled"] }, $or: clauses }).lean();
}
// 보류 건의 환불 1건(고객 요청·창 만료 공용). refundEligibleAt 이 붙은 건만, 정산 표시 전까지만 처리한다.
// 순서는 기존 즉시 환불과 같다: 이용권·코인·월정석 복원 → (복원이 없을 때만) 카드. 카드 환불이 실패하면 증빙 claim 을
// 풀지 않고 표시도 하지 않아 다음 크론이 다시 시도한다. 복원은 각자 표지로 멱등이다.
async function settleSukuyoRetryRefund(env, { id, userId }, model = SukuyoCompatibilityAiConsultation, now = Date.now()) {
  const owner = { _id: clean(id, 60), userId };
  const fresh = await model.findOne(owner).lean();
  const meta = fresh?.llmMeta;
  if (!fresh || fresh.status !== "generation_failed" || !meta?.retryable || !meta.refundEligibleAt || fresh.accessSource === "toss") return { refundStatus: "skipped" };
  if (meta.retryable.refundSettledAt) return { refundStatus: clean(meta.retryable.refundStatus, 40) || "requested" };
  const access = meta.retryable.access || {};
  const idempotencyKey = clean(fresh.idempotencyKey, 180);
  const error = Object.assign(new Error("retry closed without delivery"), { code: clean(meta.retryable.refundReason || "RETRY_REFUND", 80) });
  const settle = async (refundStatus) => {
    await model.updateOne({ ...owner, status: "generation_failed" }, { $set: {
      "llmMeta.retryable.refundSettledAt": new Date(now).toISOString(), "llmMeta.retryable.refundStatus": refundStatus } });
    logStuckSettled({ service: FEATURE_KEY, sessionId: owner._id, outcome: "retry_refund", refundStatus });
    return { refundStatus };
  };
  const restored = await restorePrepaidAccessOnFailure(env, { userId: fresh.userId }, access, error, idempotencyKey).catch(() => false);
  const prepaid = ["paid", "subscription"].includes(clean(access.accessType).toLowerCase()) && isObjectIdLike(clean(access.paymentId));
  if (prepaid && !restored) {
    // 기존 즉시 경로와 같다: 코인·월정석 복원 자격을 확인하지 못하면 원 증빙을 붙잡아 두고 검토로 넘긴다.
    await model.updateOne({ ...owner, status: "generation_failed" }, { $set: { "generationError.code": "REFUND_REVIEW_REQUIRED" } });
    return settle("review_required");
  }
  let card = null;
  if (!restored) {
    try {
      const payment = await findSukuyoCardPayment(fresh.userId, access, idempotencyKey, meta.resumeBody);
      // 결제 환불 모듈은 쓸 때만 불러온다(이 라우트를 models 대역으로 띄우는 테스트 보호 — 이용권 정산 모듈과 같은 이유).
      const { autoRefundSinglePaymentDeliveryFailure } = payment ? await import("../lib/payment-refund.js") : {};
      if (payment) card = await autoRefundSinglePaymentDeliveryFailure(env, payment, error.code, MESSAGES.llmFailed, "sukuyo_compatibility_ai_generation");
    } catch (refundError) {
      card = { refunded: false, refundFailed: true, reason: clean(refundError?.message || refundError, 300) };
    }
    if (card?.refundFailed) {
      logSukyoAi("[Sukyo AI Retry Card Refund Failed]", { route: "/api/sukuyo-compatibility-ai/refund", requestId: idempotencyKey, errorMessage: clean(card.reason, 300) }, null, env);
      return { refundStatus: "failed" };
    }
  }
  await releaseRequestBillingEvidence(env, { userId: clean(fresh.userId), requestId: idempotencyKey, evidenceIds: [clean(access.claimEvidenceId, 160)] })
    .catch(releaseError => logSukyoAi("[Sukyo AI Retry Evidence Release Failed]", { route: "/api/sukuyo-compatibility-ai/refund", requestId: idempotencyKey, errorMessage: clean(releaseError?.message || releaseError, 300) }, releaseError, env));
  return settle(restored || card?.refunded ? "refunded" : "not_required");
}
// 환불 크론: 창이 지난 보류(다시 연 뒤 방치된 건 포함)를 닫고, 환불 대상으로 넘어간 건을 한 번씩 정산한다.
// 숙요 궁합은 lockedAt 대신 generationLease + updatedAt 으로 생성 중을 표시하므로 isLive 로 살아 있는 생성을 제외한다.
export async function settleDueSukuyoRetryRefunds(env, { now = Date.now(), model = SukuyoCompatibilityAiConsultation, limit = 5 } = {}) {
  await connectDb(env);
  const outcomes = [];
  const isLive = (doc, at) => ["generating", "partial"].includes(doc.status) && at - new Date(doc.updatedAt || 0).getTime() < STUCK_LIVE_LEASE_MS;
  try { await expireRetryableConsultations(model, now, { isLive, idKey: "_id" }); }
  catch { outcomes.push({ service: FEATURE_KEY, refundStatus: "pending" }); }
  const due = await model.find({ status: "generation_failed", "llmMeta.retryable": { $exists: true }, "llmMeta.refundEligibleAt": { $exists: true },
    "llmMeta.retryable.refundSettledAt": { $exists: false }, accessSource: { $ne: "toss" }, userId: { $exists: true, $ne: null } })
    .sort({ updatedAt: 1 }).limit(limit).select("_id userId").lean();
  for (const doc of due) {
    try { outcomes.push({ service: FEATURE_KEY, refundStatus: (await settleSukuyoRetryRefund(env, { id: String(doc._id), userId: doc.userId }, model, now)).refundStatus }); }
    catch { outcomes.push({ service: FEATURE_KEY, refundStatus: "pending" }); }
  }
  return outcomes;
}

async function handleStart(request, env, recoveryAuth = null) {
  let auth = null;
  try {
    auth = nativeTossContext(request) ? nativeTossContext(request).auth : recoveryAuth || await requireAuth(request, env, { userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION });
  } catch (error) {
    // 일시적 DB 장애는 로그아웃 유발 401이 아니라 재시도 가능한 503으로 흘려보낸다.
    if (isTransientMongoError(error)) throw error;
    return json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.login }, { status: 401 });
  }
  if (nativeTossContext(request) && !auth?.userId) return json({ ok: false, reason: "LOGIN_REQUIRED" }, { status: 401 });
  let body = await readJson(request);
  const nativeRetryRequested = Boolean(nativeTossContext(request) && body.resumeSessionId && body.retryGeneration === true);
  if (body.resumeSessionId) {
    if (!isObjectIdLike(body.resumeSessionId)) return notFound();
    await connectDb(env);
    const saved = await SukuyoCompatibilityAiConsultation.findOne({ _id: normalizeId(body.resumeSessionId), userId: auth.userId }).lean();
    if (!saved) return notFound();
    if (nativeTossContext(request)) await nativeTossContext(request).assertStored(saved);
    else if (saved.accessSource === "toss") return notFound();
    if (consultationStatus(saved) === "completed") return json({ ok: true, saved: true, consultation: await serializeConsultation(saved) });
    if (!saved.llmMeta?.resumeBody) return json({ ok: false, reason: "REQUEST_CONFLICT" }, { status: 409 });
    body = { ...saved.llmMeta.resumeBody, idempotencyKey: saved.idempotencyKey };
    delete body.accessToken; delete body.access_token;
  }
  const normalized = normalizeInput(body);
  const idempotencyKey = normalizeId(body.idempotencyKey || request.headers.get("idempotency-key"));
  if (!idempotencyKey) return json({ ok: false, reason: "INVALID_INPUT" }, { status: 422 });
  logSukyoAi("[Sukyo AI LLM Generate Start]", {
    route: "/api/sukuyo-compatibility-ai/generate",
    requestId: idempotencyKey,
    consultationType: normalized.consultationType,
  });
  logSukyoAi("[Sukyo AI LLM Payload Validated]", {
    route: "/api/sukuyo-compatibility-ai/generate",
    requestId: idempotencyKey,
    consultationType: normalized.consultationType,
    validation: { ok: normalized.ok, errors: normalized.errors },
    personA: normalized.personA,
    personB: normalized.consultationType === "compatibility" ? normalized.personB : null,
  });
  if (!normalized.ok) return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput, errors: normalized.errors }, { status: 422 });
  if (!nativeTossContext(request)) await assertPreparedGgulInput(env, { userId: auth.userId, featureKey: FEATURE_KEY, requestId: idempotencyKey, inputHash: await inputHash(normalized) });
  const tossAuth = nativeTossContext(request)?.auth;
  const lockKey = `${tossAuth ? `toss:${tossAuth.identityId}:${tossAuth.environment}:` : ""}${auth.userId}:${idempotencyKey}`;
  if (startLocks.has(lockKey)) {
    // A shared in-flight result is still private. Verify this exact immutable
    // input and order again after waiting, including refund/session changes.
    const response = await startLocks.get(lockKey);
    if (tossAuth && !(await nativeTossContext(request).access(body, normalized, idempotencyKey))?.ok) {
      return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
    }
    return response.clone();
  }

  let activeLease = "";
  const pending = (async () => {
    await connectDb(env);
    const existing = await SukuyoCompatibilityAiConsultation.findOne({ userId: auth.userId, idempotencyKey }).lean();
    if (existing && nativeTossContext(request)) {
      await nativeTossContext(request).assertStored(existing);
      if (existing.inputHash !== await inputHash(normalized)) return json({ ok: false, reason: "REQUEST_CONFLICT" }, { status: 409 });
    } else if (existing?.accessSource === "toss") return notFound();
    const existingStatus = existing ? consultationStatus(existing) : "";
    // 완료본(그리고 status 가 없던 옛 문서)은 지금까지처럼 그대로 재사용한다.
    if (existingStatus === "completed") {
      return json({ ok: true, consultation: await serializeConsultation(existing), reused: true });
    }
    // 진행 중 생성에 대한 재-POST 는 재생성하지 않고 202 로 안내한다(클라가 /result 를 폴링한다).
    // 클라 authFetch 가 22초에 요청을 끊으므로(app/_lib/auth-client.ts) 이 분기는 예외가 아니라
    // 정상 경로다 — 첫 POST 가 끊긴 뒤 같은 키로 오는 재시도가 여기로 들어온다.
    if (existingStatus === "generating" && !isStaleGenerating(existing)) {
      return json(
        { ok: true, sessionId: String(existing._id), status: "generating", message: MESSAGES.generating },
        { status: 202 },
      );
    }
    const failedRetry = existingStatus === "generation_failed" && nativeRetryRequested && existing?.generationError?.code !== "REFUND_REVIEW_REQUIRED";
    const manualRetryCount = Number(existing?.llmMeta?.manualRetryCount || 0);
    if (existingStatus === "generation_failed" && (!failedRetry || !Number.isSafeInteger(manualRetryCount) || manualRetryCount < 0 || manualRetryCount >= 2)) return json({ ok: false,
      reason: existing?.generationError?.code === "REFUND_REVIEW_REQUIRED" ? "REFUND_REVIEW_REQUIRED" : manualRetryCount >= 2 ? "GENERATION_REVIEW_REQUIRED" : "LLM_FAILED", ...sukuyoRetryPayload(request, existing) }, { status: 409 });
    const accessHash = await inputHash(normalized);
    if (existing?.inputHash && existing.inputHash !== accessHash) return json({ ok: false, reason: "REQUEST_CONFLICT", message: "기존 상담과 입력이 달라요. 저장된 상담에서 이어서 시도해 주세요." }, { status: 409 });
    logSukyoAi("[Sukyo AI LLM Access Check Start]", {
      route: "/api/sukuyo-compatibility-ai/generate",
      requestId: idempotencyKey,
      consultationType: normalized.consultationType,
    });
    const access = await resolveStartAccess(request, env, auth, body, normalized, accessHash);
    if (!access.ok) {
      logSukyoAi("[Sukyo AI LLM Access Check Success]", {
        route: "/api/sukuyo-compatibility-ai/generate",
        requestId: idempotencyKey,
        consultationType: normalized.consultationType,
        accessGranted: false,
      });
      return json({ ok: false, reason: "PAYMENT_REQUIRED", paymentPayload: buildPaymentPayload(idempotencyKey), message: MESSAGES.paymentRequired }, { status: 402 });
    }
    if (existingStatus === "partial" && existing?.llmMeta?.recoveryReviewRequired === true) {
      return json({ ok: true, saved: false, status: "partial", retryable: false, reviewRequired: true,
        sessionId: String(existing._id), resumeSessionId: String(existing._id), idempotencyKey,
        consultation: await serializeConsultation(existing) }, { status: 202 });
    }
    if (existingStatus === "delivery_pending") {
      const completed = await confirmSukuyoDelivery(auth.userId, String(existing._id), existing.messages, existing.generationLease);
      if (nativeTossContext(request)) await nativeTossContext(request).assertStored(completed);
      if (!nativeTossContext(request)) await recordSuccessfulUsage(auth, idempotencyKey, access, completed, new Date()).catch(() => {});
      return json({ ok: true, consultation: await serializeConsultation(completed), reused: true });
    }
    // 결제 증빙 1건 = 상담 1건. 이용권 차감은 이미 이번 키에 묶여 있어 claim 할 ID 가 없다.
    const evidenceIds = [clean(access.claimEvidenceId, 160)];
    const evidenceClaim = await claimRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds, featureKey: FEATURE_KEY });
    if (!evidenceClaim.ok) return json(evidenceClaimErrorBody(evidenceClaim), { status: evidenceClaim.status });
    const releaseEvidence = () => releaseRequestBillingEvidence(env, { userId: clean(auth.userId), requestId: idempotencyKey, evidenceIds }).catch(() => null);
    if (access.claimEvidenceId) {
      try {
        const { findOtherSukuyoDelivery } = await import("../lib/sukuyo-refund-eligibility.js");
        const linked = await findOtherSukuyoDelivery({ userId: auth.userId,
          evidenceIds: [access.claimEvidenceId, access.paymentId], requestId: idempotencyKey });
        if (linked) { await releaseEvidence(); return json(evidenceClaimErrorBody(evidenceAlreadyUsedResult()), { status: 409 }); }
      } catch {
        await releaseEvidence();
        throw resultStorageUnavailable(idempotencyKey);
      }
    }
    logSukyoAi("[Sukyo AI LLM Access Check Success]", {
      route: "/api/sukuyo-compatibility-ai/generate",
      requestId: idempotencyKey,
      consultationType: normalized.consultationType,
      accessGranted: true,
      accessType: access.accessType,
    });
    let calculation;
    let calculationFacts;
    // 새 상담만 지금 산출법을 고르고 기록에 남긴다. 시작한 상담은 저장된 값(없으면 달 황경)으로 끝난다.
    const reading = startSukuyoReading(existing ? existing.llmMeta || {} : null, env, MANSION_RULE_ID, getAmbientAiLocale());
    try {
      const basis = await resolveExpertCalculation('sukuyo', existing?.llmMeta?.calculation, () => calculateSukuyo(normalized, env, request.url, reading.mansionRule, reading.traits), { env, snapshot: existing?.llmMeta?.engineFacts, existing: Boolean(existing), input: normalized });
      calculation = basis.value;
      calculationFacts = basis.engineFacts;
    } catch (calcError) {
      if (['EXPERT_CALCULATION_MISMATCH', 'ENGINE_FACT_SNAPSHOT_INVALID'].includes(calcError?.code)) return json({ ok: false, reason: calcError.code }, { status: 409 });
      // 아직 시드가 없다 — 뒤집을 문서가 없으므로 기존과 동일하게 환급 후 전파한다.
      const restored = await restorePrepaidAccessOnFailure(env, auth, access, calcError, idempotencyKey).catch(() => false);
      const prepaid = ["paid", "subscription"].includes(clean(access.accessType).toLowerCase()) && isObjectIdLike(clean(access.paymentId));
      if (restored || !prepaid) await releaseEvidence();
      logSukyoAi("[Sukyo AI LLM Refund Or Restore]", {
        route: "/api/sukuyo-compatibility-ai/generate",
        requestId: idempotencyKey,
        consultationType: normalized.consultationType,
        restored,
      }, restored ? null : calcError, env);
      if (prepaid && !restored) return json({ ok: false, reason: "REFUND_REVIEW_REQUIRED" }, { status: 409 });
      throw calcError;
    }
    const now = new Date();
    const storedPersonB = normalized.consultationType === "personal" ? {
      name: "",
      gender: "unknown",
      birthDate: normalized.personA.birthDate,
      birthTime: "",
      calendarType: normalized.personA.calendarType,
      isLeapMonth: normalized.personA.isLeapMonth,
      shuku: "개인 상담",
      shukuIndex: null,
    } : {
      name: normalized.personB.name,
      gender: normalized.personB.gender,
      birthDate: normalized.personB.birthDate,
      birthTime: normalized.personB.birthTime,
      calendarType: normalized.personB.calendarType,
      isLeapMonth: normalized.personB.isLeapMonth,
      shuku: calculation.sukuyoResult.personBShuku,
      shukuIndex: calculation.personBSukuyo.index,
    };
    // 시드 = 완성본에서 messages·provider·model 만 빠진 문서. 계산이 끝난 지금이 스키마상 가능한
    // 가장 이른 지점이다(personA·personB·sukuyoResult 가 전부 required 라 계산 전에는 못 쓴다).
    const seedFields = {
      userId: auth.userId,
      idempotencyKey,
      inputHash: accessHash,
      accessSource: nativeTossContext(request) ? "toss" : "",
      generationLease: crypto.randomUUID(),
      personA: {
        name: normalized.personA.name,
        gender: normalized.personA.gender,
        birthDate: normalized.personA.birthDate,
        birthTime: normalized.personA.birthTime,
        calendarType: normalized.personA.calendarType,
        isLeapMonth: normalized.personA.isLeapMonth,
        shuku: calculation.sukuyoResult.personAShuku,
        shukuIndex: calculation.personASukuyo.index,
      },
      personB: storedPersonB,
      sukuyoResult: calculation.sukuyoResult,
      relationshipType: normalized.relationshipType,
      topic: normalized.topic,
      accessType: access.accessType,
      paymentId: access.paymentId || paymentIdFromBody(body),
      messages: existing?.messages || [],
      // 판 2는 새 상담에만 고정한다. 이미 있는 상담은 llmMeta 를 그대로 이어받아 처음 판으로 끝난다.
      llmMeta: { ...(!existing ? {answerVoice:selectAnswerVoice(env), ...reading.meta} : {}), ...(!existing && sukuyoCompatDeliveryV2Enabled(env) ? { groupPlanVersion: SUKUYO_COMPAT_GROUP_PLAN_VERSION } : {}), ...(existing?.llmMeta || {}), ...(failedRetry ? { attempts: {}, manualRetryCount: manualRetryCount + 1 } : {}), calculation, ...(calculationFacts ? { engineFacts: calculationFacts } : {}), resumeBody: existing?.llmMeta?.resumeBody || { ...body, accessToken: undefined, access_token: undefined } },
      provider: "",
      model: "",
      status: "generating",
      generationError: null,
    };
    // 🔴 여기부터 중복 생성 창이 닫힌다. 예전에는 LLM 6회를 다 태운 뒤에야 문서가 생겨서,
    // 그 60~100초 사이에 들어온 같은 키의 요청이 findOne 에서 아무것도 못 찾고 또 생성했다.
    let sessionId = "";
    activeLease = seedFields.generationLease;
    if (existing) {
      // 재시드(실패했거나 창을 넘긴 문서). 조건부 갱신이라, 그 사이 다른 isolate 가 먼저 재시드했으면
      // matchedCount 가 0 이 되어 이중 생성 대신 202 로 합류한다. modifiedCount 는 $set 이 no-op 일 때
      // 거짓 신호가 되므로 쓰지 않는다.
      const staleCutoff = new Date(Date.now() - ggulNativeLeaseMs(env,SUKUYO_COMPAT_AI_GENERATING_FRESH_MS));
      const claimed = await SukuyoCompatibilityAiConsultation.updateOne(
        {
          _id: existing._id,
          userId: auth.userId,
          status: { $nin: ["completed", "delivery_pending"] },
          $or: [{ status: "partial" }, { status: "generating", updatedAt: { $lt: staleCutoff } }, ...(failedRetry ? [{ status: "generation_failed", "generationError.code": { $ne: "REFUND_REVIEW_REQUIRED" }, "llmMeta.manualRetryCount": existing?.llmMeta?.manualRetryCount === undefined ? { $exists: false } : existing.llmMeta.manualRetryCount }] : [])],
        },
        { $set: { ...seedFields, updatedAt: now } },
      );
      sessionId = String(existing._id);
      if (!claimed?.matchedCount) {
        return json(
          { ok: true, sessionId, status: "generating", message: MESSAGES.generating },
          { status: 202 },
        );
      }
    } else {
      try {
        const seeded = await SukuyoCompatibilityAiConsultation.create(seedFields);
        sessionId = String(seeded._id);
      } catch (seedError) {
        if (Number(seedError?.code) !== 11000) throw resultStorageUnavailable(idempotencyKey);
        // 같은 키의 시드를 다른 isolate 가 방금 먼저 넣었다 — 우리는 생성하지 않고 합류한다.
        // LLM 6회가 실제로 절약되는 지점이다(예전에는 생성이 끝난 뒤에야 이 에러를 만났다).
        const duplicate = await SukuyoCompatibilityAiConsultation.findOne({ userId: auth.userId, idempotencyKey }).lean();
        if (nativeTossContext(request)) {
          if (!duplicate) throw resultStorageUnavailable(idempotencyKey);
          await nativeTossContext(request).assertStored(duplicate);
          if (duplicate.inputHash !== accessHash) return json({ ok: false, reason: "REQUEST_CONFLICT" }, { status: 409 });
        } else if (duplicate?.accessSource === "toss") return notFound();
        if (duplicate && consultationStatus(duplicate) === "completed") {
          return json({ ok: true, consultation: await serializeConsultation(duplicate), reused: true });
        }
        return json(
          { ok: true, sessionId: String(duplicate?._id || ""), status: "generating", message: MESSAGES.generating },
          { status: 202 },
        );
      }
    }
    if (await deferStoredGgulDelivery(env, 'sukuyo-compatibility-ai', auth.userId, sessionId, access.accessType)) {
      await saveSukuyoCheckpoint(sessionId, auth.userId, seedFields.generationLease, { status: 'partial', generationLease: '' });
      return json({ ok: true, sessionId, status: 'generating', retryable: true, message: MESSAGES.generating }, { status: 202 });
    }
    let firstAnswer;
    const planV2 = isSukuyoCompatPlanV2(seedFields.llmMeta.groupPlanVersion);
    try {
      firstAnswer = normalized.consultationType === "compatibility"
        // 궁합은 웨이브 1만 만들고 응답한다. 나머지 4웨이브는 /continue 가 이어 받는다 —
        // 20장을 한 요청에 몰면 엣지 100초 컷에 걸려 결제만 되고 결과가 사라진다.
        ? await runWithAiLocale(storedAiLocale(existing || seedFields), async () => (planV2 ? createCompatibilityAnswerV2 : createCompatibilityAnswer)(env, { ...normalized, idempotencyKey }, calculation, {
          voice: sukuyoVoice(env, seedFields.llmMeta), sections: existing?.llmMeta?.sections || {}, attempts: seedFields.llmMeta.attempts || {}, summary: existing?.llmMeta?.summary, rawResponses: existing?.llmMeta?.rawResponses,
          onReserve: (groupId, attempt, lengthRepair) => saveSukuyoCheckpoint(sessionId, auth.userId, seedFields.generationLease, { [`llmMeta.attempts.${groupId}`]: attempt, ...(lengthRepair ? { [`llmMeta.attempts.${groupId}:lengthRepair`]: 1 } : {}) }),
          // 판 2는 attempts 전체(정리·구제 표시 포함)를 함께 넘긴다. 판 1은 넘기지 않는다.
          onCheckpoint: ({ sections, summary, rawResponses, truncatedGroup, attempts }) => saveSukuyoCheckpoint(sessionId, auth.userId, seedFields.generationLease, { 'llmMeta.sections': sections, 'llmMeta.summary': summary, 'llmMeta.rawResponses': rawResponses, ...(attempts ? { 'llmMeta.attempts': attempts } : {}), ...(truncatedGroup ? { [`llmMeta.attempts.${truncatedGroup}:truncated`]: 1 } : {}) }),
        }))
        : await runWithAiLocale(storedAiLocale(existing || seedFields), async () => createPersonalAnswer(env, { ...normalized, idempotencyKey }, calculation, { planVersion: seedFields.llmMeta.groupPlanVersion, voice:sukuyoVoice(env, seedFields.llmMeta) }));
    } catch (genError) {
      if (genError?.code === "RESULT_STORAGE_UNAVAILABLE") throw genError;
      // A later group can exhaust its attempts after earlier groups were saved.
      // Retain the original payment and checkpoint for review instead of refunding
      // or discarding already-delivered material.
      let checkpoint;
      try { checkpoint = await SukuyoCompatibilityAiConsultation.findOne({ _id: sessionId, userId: auth.userId }).lean(); }
      catch { throw resultStorageUnavailable(sessionId); }
      if (!checkpoint) throw resultStorageUnavailable(sessionId);
      const savedSections = checkpoint.llmMeta?.sections || {};
      const hasSavedBody = Object.values(savedSections).some(row => typeof row?.body === "string" && row.body.trim());
      // 판 2는 저장된 본문이 있으면 검토 보류 없이 partial 로 두고 이어서 만든다(다음 요청이 남은 묶음을 잇는다).
      if (planV2 && hasSavedBody) {
        const partial = await saveSukuyoCheckpoint(sessionId, auth.userId, seedFields.generationLease, {
          status: "partial", generationLease: "",
          generationError: { code: clean(genError?.code || "LLM_GENERATION_FAILED", 80), at: new Date().toISOString() },
        });
        if (nativeTossContext(request)) await nativeTossContext(request).assertStored(partial);
        return json({ ok: true, saved: false, status: "partial", retryable: true,
          sessionId, resumeSessionId: sessionId, idempotencyKey, consultation: await serializeConsultation(partial) }, { status: 202 });
      }
      if (hasSavedBody) {
        const partial = await saveSukuyoCheckpoint(sessionId, auth.userId, seedFields.generationLease, {
          status: "partial", generationLease: "", "llmMeta.recoveryReviewRequired": true,
          generationError: { code: clean(genError?.code || "LLM_GENERATION_FAILED", 80), at: new Date().toISOString() },
        });
        if (nativeTossContext(request)) await nativeTossContext(request).assertStored(partial);
        return json({ ok: true, saved: false, status: "partial", retryable: false, reviewRequired: true,
          sessionId, resumeSessionId: sessionId, idempotencyKey, consultation: await serializeConsultation(partial) }, { status: 202 });
      }
      // R10: 웹 결제 건은 바로 환불하지 않고 다시 시도를 연다. 복원·카드 환불·증빙 해제는 보류 정산(settleSukuyoRetryRefund)이 맡는다.
      // 표지 저장이 실패하면 아래 기존 즉시 경로로 내려간다(그 경로의 저장도 실패하면 저장 장애 503).
      const retryable = sukuyoRetryMeta(request, checkpoint, genError, access);
      if (retryable) {
        const held = await saveSukuyoCheckpoint(sessionId, auth.userId, seedFields.generationLease, { status: "generation_failed",
          generationError: { code: clean(genError?.code || "LLM_GENERATION_FAILED", 80), message: clean(genError?.message || genError, 500), at: new Date().toISOString() },
          "llmMeta.retryable": retryable }).catch(() => null);
        if (held) {
          logSukyoAi("[Sukyo AI LLM Retry Held]", { route: "/api/sukuyo-compatibility-ai/generate", requestId: idempotencyKey,
            consultationType: normalized.consultationType, providerReason: clean(genError?.code, 120) }, genError, env);
          return json({ ok: false, reason: "LLM_ERROR", ...sukuyoRetryPayload(request, held) }, { status: 503 });
        }
      }
      // 실패 확정도 현재 생성 잠금을 소유한 요청만 수행한다. 저장 장애는 환불로 보내지 않는다.
      const prepaid = ["paid", "subscription"].includes(clean(access.accessType).toLowerCase()) && isObjectIdLike(clean(access.paymentId));
      await saveSukuyoCheckpoint(sessionId, auth.userId, seedFields.generationLease, { status: "generation_failed", generationError: {
        code: prepaid ? "REFUND_REVIEW_REQUIRED" : clean(genError?.code || "LLM_GENERATION_FAILED", 80), message: clean(genError?.message || genError, 500), at: new Date().toISOString(),
      } });
      const restored = await restorePrepaidAccessOnFailure(env, auth, access, genError, idempotencyKey).catch(() => false);
      if (prepaid && !restored) {
        return json({ ok: false, reason: "REFUND_REVIEW_REQUIRED", sessionId }, { status: 409 });
      }
      if (prepaid && restored) {
        const marked = await SukuyoCompatibilityAiConsultation.updateOne({ _id: sessionId, userId: auth.userId, status: "generation_failed" },
          { $set: { "generationError.code": clean(genError?.code || "LLM_GENERATION_FAILED", 80) } });
        if (!marked?.matchedCount) throw resultStorageUnavailable(sessionId);
      }
      await releaseEvidence();
      throw genError;
    }
    const messages = [
      { role: "user", content: normalized.question, createdAt: now },
      { role: "assistant", content: firstAnswer.content, createdAt: now },
    ];
    if (normalized.consultationType === "compatibility" && !firstAnswer.complete) {
      const partial = await saveSukuyoCheckpoint(sessionId, auth.userId, seedFields.generationLease, { status: "partial", messages, generationLease: "" });
      if (nativeTossContext(request)) await nativeTossContext(request).assertStored(partial);
      return json({ ok: true, saved: false, status: "partial", retryable: firstAnswer.retryable, sessionId, resumeSessionId: sessionId, idempotencyKey, consultation: await serializeConsultation(partial) }, { status: 202 });
    }
    const freshAccess = await resolveStartAccess(request, env, auth, body, normalized, accessHash).catch(error => { if (nativeTossContext(request) && error?.status) throw error; throw resultStorageUnavailable(sessionId); });
    if (!freshAccess.ok) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
    const pendingDelivery = await SukuyoCompatibilityAiConsultation.findOneAndUpdate(
      { _id: sessionId, userId: auth.userId, status: "generating", generationLease: seedFields.generationLease },
      {
        $set: {
          status: "delivery_pending",
          generationError: null,
          messages,
          provider: firstAnswer.provider,
          model: firstAnswer.model,
        },
      },
      { new: true },
    ).lean().catch(() => { throw resultStorageUnavailable(sessionId); });
    if (!pendingDelivery) throw resultStorageUnavailable(sessionId);
    const completed = await confirmSukuyoDelivery(auth.userId, sessionId, messages, seedFields.generationLease);
    if (nativeTossContext(request)) await nativeTossContext(request).assertStored(completed);
    if (!nativeTossContext(request)) await recordSuccessfulUsage(auth, idempotencyKey, access, { _id: sessionId }, now).catch(() => {});
    return json({
      ok: true,
      consultation: await serializeConsultation(completed),
    });
  })().catch((error) => {
    if (error?.code === "RESULT_STORAGE_UNAVAILABLE") return json(resultStorageFailurePayload(error), { status: 503 });
    const status = Number(error?.status || 500);
    const code = clean(error?.code || "SERVER_ERROR");
    const message = nativeTossContext(request) && code === "ACCESS_DENIED"
      ? "이 상담의 접근 권한을 확인할 수 없어요. 구매한 계정을 확인해 주세요."
      : nativeTossContext(request) && ["LOGIN_REQUIRED", "SESSION_EXPIRED"].includes(code)
        ? "토스 로그인 상태를 다시 확인해 주세요."
        : code === "LLM_FAILED"
      ? MESSAGES.llmFailed
      : code === "CALCULATION_FAILED"
        ? MESSAGES.calculationFailed
        : MESSAGES.serverFailed;
    logSukyoAi("[Sukyo AI LLM Error]", {
      route: "/api/sukuyo-compatibility-ai/generate",
      requestId: idempotencyKey,
      consultationType: normalized.consultationType,
      errorMessage: clean(error?.message || ""),
    }, error, env);
    return json({ ok: false, reason: code, message }, { status: status >= 400 && status < 600 ? status : 500 });
  }).finally(async () => {
    if (activeLease) await SukuyoCompatibilityAiConsultation.updateOne({ userId: auth.userId, idempotencyKey, status: "generating", generationLease: activeLease }, { $set: { status: "partial", generationLease: "" } }).catch(() => {});
    startLocks.delete(lockKey);
  });
  startLocks.set(lockKey, pending);
  return pending;
}

function buildFollowupPrompt(consultation, userMessage) {
  return [
    "아래 기존 숙요점 궁합 상담 맥락을 이어서 답변하세요.",
    "계산된 27숙과 관계 유형을 바꾸지 마세요.",
    "상대방의 마음을 확정하지 말고, 건강한 관계 선택을 돕는 상담으로 답하세요.",
    "",
    "[숙요점 계산 요약]",
    JSON.stringify({
      personA: consultation.personA,
      personB: consultation.personB,
      sukuyoResult: consultation.sukuyoResult,
      relationshipType: consultation.relationshipType,
      topic: consultation.topic,
    }),
    "",
    ...(consultation.llmMeta?.calculation?.traits ? [...sukuyoTraitLines(consultation.llmMeta.calculation.traits, { names: traitNames(consultation) }), ""] : []),
    "[최근 상담 흐름]",
    (consultation.messages || []).slice(-6).map((item) => `${item.role}: ${clean(item.content, 1800)}`).join("\n\n"),
    "",
    `[사용자 추가 질문]\n${userMessage}`,
  ].join("\n");
}

async function handleMessage(request, env) {
  let auth = null;
  try {
    auth = nativeTossContext(request) ? nativeTossContext(request).auth : await requireAuth(request, env, { userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION });
  } catch (error) {
    // 일시적 DB 장애는 로그아웃 유발 401이 아니라 재시도 가능한 503으로 흘려보낸다.
    if (isTransientMongoError(error)) throw error;
    return json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.login }, { status: 401 });
  }
  if (nativeTossContext(request) && !auth?.userId) return json({ ok: false, reason: "LOGIN_REQUIRED" }, { status: 401 });
  const body = await readJson(request);
  const sessionId = clean(body.sessionId || body.consultationId || body.id);
  const content = clean(body.message || body.content || body.question, 1600);
  if (!/^[0-9a-f]{24}$/i.test(sessionId) || content.length < 2) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput }, { status: 422 });
  }
  await connectDb(env);
  const consultation = await SukuyoCompatibilityAiConsultation.findOne({ _id: sessionId, userId: auth.userId });
  if (!consultation) return json({ ok: false, reason: "NOT_FOUND", message: "상담 내역을 찾지 못했습니다." }, { status: 404 });
  if (nativeTossContext(request)) await nativeTossContext(request).assertStored(consultation);
  else if (consultation.accessSource === "toss") return notFound();
  // 시드/실패본에는 이어 붙일 맥락이 없다. 빈 messages 로 만든 프롬프트는 근거 없는 답을 내고,
  // 그 답이 시드에 append 되어 미완성 문서가 "결과 있는 문서"로 둔갑한다. LLM 호출 앞에서 막는다.
  // 옛 문서(status 없음)는 completed 로 읽혀 그대로 통과한다.
  const consultationState = consultationStatus(consultation);
  if (consultationState === "delivery_pending") return json(resultStorageFailurePayload(resultStorageUnavailable(sessionId)), { status: 503 });
  if (consultationState === "generating") {
    return json({ ok: false, sessionId, status: consultationState, reason: "GENERATION_IN_PROGRESS", message: MESSAGES.generating }, { status: 409 });
  }
  if (consultationState === "generation_failed") {
    return json({ ok: false, sessionId, status: consultationState, reason: "LLM_FAILED", message: MESSAGES.llmFailed }, { status: 409 });
  }
  const ai = await callGeminiText(env, buildFollowupPrompt(consultation, content), {
    systemPrompt: await appendExpertPersona(env, "hanbi", await cmsPromptText(env, "sukuyo-compatibility", SYSTEM_PROMPT), sukuyoVoice(env, consultation.llmMeta)),
    taskType: "fortune",
    temperature: 0.72,
    maxOutputTokens: 2600,
    // PREMIUM_GEMINI_TIMEOUT_MS(운영 45초)를 || 체인에서 뺀다 — 초기 상담 경로(위)와 동일한 45초 단락 함정 방지.
    timeoutMs: Number(env.SUKUYO_COMPAT_AI_TIMEOUT_MS) || 55000,
  });
  const provider = clean(ai?.provider || "");
  const model = clean(ai?.model || "");
  const isMock = (/mock/i.test(provider) || /mock/i.test(model) || ai?.isMock === true) && !isStagingLlmMockEnabled(env);
  const answer = sanitizeConsultationText(ai?.text || "");
  if (!ai?.ok || isMock || answer.length < 80) {
    logSukyoAi("[Sukyo AI LLM Error]", {
      route: "/api/sukuyo-compatibility-ai/message",
      requestId: sessionId,
      consultationType: consultation.relationshipType === "개인 상담" ? "personal" : "compatibility",
      providerReason: isMock ? "mock_provider_blocked" : provider || model || "llm_failed",
      errorMessage: clean(ai?.error || ai?.message || "LLM_FAILED"),
    }, null, env);
    return json({ ok: false, reason: "LLM_FAILED", message: MESSAGES.llmFailed }, { status: 503 });
  }
  const now = new Date();
  if (nativeTossContext(request)) await nativeTossContext(request).assertStored(consultation);
  consultation.messages.push({ role: "user", content, createdAt: now });
  consultation.messages.push({ role: "assistant", content: answer, createdAt: now });
  consultation.provider = provider || consultation.provider;
  consultation.model = model || consultation.model;
  await consultation.save();
  return json({ ok: true, consultation: await serializeConsultation(consultation), message: { role: "assistant", content: answer, createdAt: now } });
}

async function handleResult(request, env) {
  let auth = null;
  try {
    auth = nativeTossContext(request) ? nativeTossContext(request).auth : await requireAuth(request, env, { userProjection: PAID_FEATURE_ACCESS_USER_PROJECTION });
  } catch (error) {
    // 일시적 DB 장애는 로그아웃 유발 401이 아니라 재시도 가능한 503으로 흘려보낸다.
    if (isTransientMongoError(error)) throw error;
    return json({ ok: false, reason: "LOGIN_REQUIRED", message: MESSAGES.login }, { status: 401 });
  }
  if (nativeTossContext(request) && !auth?.userId) return json({ ok: false, reason: "LOGIN_REQUIRED" }, { status: 401 });
  const url = new URL(request.url);
  const sessionId = clean(url.searchParams.get("id") || url.searchParams.get("sessionId"), 60);

  await connectDb(env);
  if (!sessionId) {
    if (nativeTossContext(request)) return json({ ok: true, pendingSessionId: "", consultations: [] });
    const rows = await SukuyoCompatibilityAiConsultation.find({
      userId: auth.userId,
      accessSource: { $ne: "toss" },
      // Preserve pre-status completed manuscripts, but never admit unknown/failed states or empty seeds.
      $or: [{ status: "completed" }, { status: { $exists: false },
        messages: { $elemMatch: { role: "assistant", content: { $type: "string", $regex: "\\S" } } } }],
    })
      // createdAt 정렬은 기존 {userId,createdAt:-1} 인덱스를 그대로 탄다. updatedAt 에는 인덱스가
      // 없어 해당 사용자의 문서를 전부 FETCH 한 뒤 메모리 정렬하므로 아래 select 가 무력화된다.
      .sort({ createdAt: -1 })
      .limit(10)
      .select("personA.name personA.shuku personB.name personB.shuku sukuyoResult.relationType relationshipType createdAt updatedAt")
      .lean();
    const pending = await SukuyoCompatibilityAiConsultation.findOne({ userId: auth.userId, accessSource: { $ne: "toss" }, status: { $in: ["generating", "partial", "delivery_pending"] } }).sort({ createdAt: -1 }).lean();
    return json({
      ok: true,
      pendingSessionId: pending ? String(pending._id) : "",
      consultations: rows.map((row) => ({
        id: String(row._id),
        personAName: clean(row.personA?.name, 80) || "나",
        personAShuku: clean(row.personA?.shuku, 20),
        personBName: clean(row.personB?.name, 80) || "상대",
        personBShuku: clean(row.personB?.shuku, 20),
        relationType: clean(row.sukuyoResult?.relationType, 20),
        relationshipType: clean(row.relationshipType, 40),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
    });
  }

  if (!/^[0-9a-f]{24}$/i.test(sessionId)) {
    return json({ ok: false, reason: "INVALID_INPUT", message: MESSAGES.invalidInput }, { status: 422 });
  }
  const consultation = await SukuyoCompatibilityAiConsultation.findOne({ _id: sessionId, userId: auth.userId }).lean();
  if (!consultation) return json({ ok: false, reason: "NOT_FOUND", message: "상담 내역을 찾지 못했습니다." }, { status: 404 });
  if (nativeTossContext(request)) await nativeTossContext(request).assertStored(consultation);
  else if (consultation.accessSource === "toss") return notFound();
  const status = consultationStatus(consultation);
  if (["generating", "partial", "delivery_pending"].includes(status)) {
    const body = consultation.llmMeta?.resumeBody;
    if (body) {
      const normalized = normalizeInput(body);
      if (!(await resolveStartAccess(request, env, auth, { ...body, idempotencyKey: consultation.idempotencyKey }, normalized, consultation.inputHash)).ok) return json({ ok: false, reason: "PAYMENT_VERIFY_FAILED" }, { status: 402 });
    }
    return json({ ok: true, saved: false, sessionId, resumeSessionId: sessionId, idempotencyKey: consultation.idempotencyKey,
      status: status === "generating" && isStaleGenerating(consultation) ? "partial" : status, consultation: await serializeConsultation(consultation) }, { status: 202 });
  }
  if (status === "generation_failed") {
    if (nativeTossContext(request)) {
      const retries = Number(consultation.llmMeta?.manualRetryCount || 0);
      const resumeBody = consultation.llmMeta?.resumeBody;
      const normalizedResume = resumeBody ? normalizeInput(resumeBody) : null;
      const validResume = normalizedResume?.ok && await inputHash(normalizedResume) === consultation.inputHash;
      const retryable = Boolean(validResume && consultation.generationError?.code !== "REFUND_REVIEW_REQUIRED" && Number.isSafeInteger(retries) && retries >= 0 && retries < 2);
      return json({ ok: true, sessionId, idempotencyKey: consultation.idempotencyKey, status, retryable, reviewRequired: !retryable });
    }
    return json({ ok: false, sessionId, status, reason: "LLM_FAILED", message: MESSAGES.llmFailed, ...sukuyoRetryPayload(request, consultation) }, { status: 503 });
  }
  if (!nativeTossContext(request) && await isStoredPaidResultRevoked(auth.userId, FEATURE_KEY, consultation)) {
    return json({ ok: false, reason: "PAYMENT_REVOKED", retryable: false }, { status: 403 });
  }
  return json({ ok: true, consultation: await serializeConsultation(consultation) });
}

// 2026-11-22 D: 복구 크론의 정체 확정(다시 시도 우선). 창 안은 다시 시도 가능 상태로 두고(묶음 보존), 창이 지나면 기존 보류 환불로 1회 정산.
// 크론 문서에는 접근 증빙이 없어 읽기 전용 증빙 조회로 실패 당시와 같은 모양(sukuyoRetryMeta)을 다시 만든다. 이용권 정산(차감) 경로는 타지 않는다.
// 선결제(코인·월정석·카드) 증빙을 못 찾으면 확정하지 않는다(pending).
export async function settleStuckDelivery(env, { doc, now = Date.now(), model } = {}) {
  await connectDb(env);
  const target = model || SukuyoCompatibilityAiConsultation;
  return settleStuckRetryFirst({ service: FEATURE_KEY, model: target, doc, now, idKey: "_id", failedFields: { generationLease: "" },
    isLive: (fresh, at) => at - new Date(fresh.updatedAt || 0).getTime() < STUCK_LIVE_LEASE_MS,
    hold: fresh => fresh.accessSource !== "toss",
    snapshot: async fresh => {
      const idempotencyKey = clean(fresh.idempotencyKey, 180);
      const resumeBody = fresh.llmMeta?.resumeBody && typeof fresh.llmMeta.resumeBody === "object" ? fresh.llmMeta.resumeBody : {};
      const pick = access => ({ accessType: clean(access?.accessType, 40), paymentId: clean(access?.paymentId, 180), claimEvidenceId: clean(access?.claimEvidenceId, 180) });
      const evidence = await withMongoRetry(env, () => resolveBillingUsageEvidence(env, { userId: fresh.userId }, { ...resumeBody, idempotencyKey }));
      if (evidence?.ok) return pick(evidence);
      const accessType = clean(fresh.accessType, 40).toLowerCase();
      if (accessType === "paid") {
        const payment = await findSukuyoCardPayment(fresh.userId, { paymentId: fresh.paymentId }, idempotencyKey, resumeBody);
        if (payment) return pick({ accessType, paymentId: fresh.paymentId, claimEvidenceId: String(payment._id || "") });
      }
      if (["paid", "subscription", ""].includes(accessType)) throw new Error("billing evidence not found");
      return pick({ accessType, paymentId: fresh.paymentId });
    },
    settleRefund: owner => settleSukuyoRetryRefund(env, { id: String(owner._id), userId: owner.userId }, target, now) });
}

export async function handleSukuyoCompatibilityAiRoutes(request, env = {}) {
  const method = request.method.toUpperCase();
  const path = getRoutePath(request, "/api/sukuyo-compatibility-ai");
  if (method === "GET" && path === "/result") {
    try {
      return await handleResult(request, env);
    } catch (error) {
      logSukyoAi("[Sukyo AI LLM Error]", { route: "/api/sukuyo-compatibility-ai/result", errorMessage: clean(error?.message || error, 500) }, error, env);
      // 폴링은 이미 인가된 세션의 결과 조회다. 일시적 DB/인증 장애를 하드 500으로 내리면 폴링이 종료돼
      // 로그아웃/실패로 굳으므로, 재시도 가능한 503으로 흘려보내 클라가 자가복구하게 한다(전 AI 라우트 정본).
      if (nativeTossContext(request) && error?.status) return json({ ok: false, reason: error.code || "ACCESS_DENIED" }, { status: error.status });
      if (isTransientMongoError(error) || isAuthDbInfraError(error)) {
        return json({ ok: false, retryable: true, reason: "DB_DEGRADED", message: "일시적인 연결 문제가 있어요. 잠시 후 다시 시도해 주세요." }, { status: 503 });
      }
      return json({ ok: false, reason: "SERVER_ERROR", message: MESSAGES.serverFailed }, { status: 500 });
    }
  }
  if (method !== "POST") return methodNotAllowed();
  try {
    if (path === "/basis") return await handleBasis(request, env);
    if (path === "/ensure-access" || path === "/prepare") return await handleEnsureAccess(request, env);
    if (path === "/start" || path === "/generate") return await handleStart(request, env);
    if (path === "/message") return await handleMessage(request, env);
    if (path === "/retry") return await handleRetry(request, env);
    if (path === "/refund-request") return await handleRefundRequest(request, env);
    return notFound();
  } catch (error) {
    logSukyoAi("[Sukyo AI LLM Error]", {
      route: `/api/sukuyo-compatibility-ai${path}`,
      requestId: request.headers.get("idempotency-key") || request.headers.get("x-idempotency-key"),
      errorMessage: clean(error?.message || error, 500),
    }, error, env);
    // 풀 초기화 버스트/인증 조회 중 일시 DB 장애는 재시도 신호와 함께 503으로 — 하드 500 방지(전 AI 라우트 정본).
    if (nativeTossContext(request) && error?.status) return json({ ok: false, reason: error.code || "ACCESS_DENIED" }, { status: error.status });
    if (isTransientMongoError(error) || isAuthDbInfraError(error)) {
      return json({
        ok: false,
        retryable: true,
        reason: "DB_DEGRADED",
        message: "일시적인 연결 문제가 있어요. 잠시 후 다시 시도해 주세요.",
      }, { status: 503 });
    }
    return json({ ok: false, reason: "SERVER_ERROR", message: MESSAGES.serverFailed }, { status: 500 });
  }
}

// 검증 하네스(verify-analysis-basis-contract)가 순수 계산 경로만 따로 돌려 보기 위한 노출.
export const __sukuyoCompatibilityAiTestUtils = {
  restorePrepaidAccessOnFailure,
  FEATURE_KEY,
  normalizeInput,
  calculateSukuyo,
  buildSukuyoAnalysisBasis,
  buildFirstPrompt,
  buildSectionGroupPrompt,
  buildSummaryPrompt,
  SYSTEM_PROMPT,
  COMPATIBILITY_JSON_SYSTEM_PROMPT,
  buildSukuyoRelationAxes,
  extractSectionBody,
  SUKUYO_SECTION_SPECS,
  SUKUYO_AXIS_SPECS,
  SUKUYO_SECTION_GROUPS,
  SUKUYO_SECTION_BASE_TOKENS,
  SUKUYO_SECTION_CAP_TOKENS,
  generateSectionGroup,
  createCompatibilityAnswer,
  createCompatibilityAnswerV2,
  createPersonalAnswer,
  SUKUYO_COMPATIBILITY_TARGET_MIN_CHARS,
  SUKUYO_COMPATIBILITY_TARGET_MAX_CHARS,
  SUKUYO_COMPAT_AI_GENERATING_FRESH_MS,
  consultationStatus,
  isStaleGenerating,
  // 테스트 전용: 두 요청이 서로 다른 isolate 에 떨어진 상황을 재현한다. 이 훅이 없으면 인메모리
  // startLocks 가 두 번째 요청을 먹어 DB 경로를 한 번도 안 밟고, 테스트가 통과하면서 아무것도 증명하지 못한다.
  clearStartLocks: () => startLocks.clear(),
};

// Validate and bind the original two-person input before a Toss purchase.
// This does not register a product, grant access or change the web payment path.
export async function nativeSukuyoContract(body = {}) {
  const invalid = () => Object.assign(new Error("상담 입력을 다시 확인해 주세요."), { status: 400, code: "INVALID_INPUT" });
  if (!body || typeof body !== "object" || Array.isArray(body)) throw invalid();
  const normalized = normalizeInput(body);
  const requestId = normalizeId(body.idempotencyKey || body.requestId);
  if (!normalized.ok || requestId.length < 12) throw invalid();
  const people = [body.personA || body.self || body.user || body];
  if (normalized.consultationType === "compatibility") people.push(body.personB || body.partner || { calendarType: body.partnerCalendarType, birthTime: body.partnerBirthTime });
  for (const person of people) {
    const calendar = clean(person?.calendarType || person?.calType).toLowerCase();
    const time = clean(person?.birthTime || person?.time);
    if (!["solar", "lunar", "lunar_leap", "양력", "음력", "음력 윤달"].includes(calendar) || (time && !normalizeBirthTime(time))) throw invalid();
  }
  try {
    lunarForPerson(normalized.personA);
    if (normalized.consultationType === "compatibility") lunarForPerson(normalized.personB);
  } catch { throw invalid(); }
  const pricing = getBillingFeaturePricing({ featureKey: FEATURE_KEY }).pricing;
  if (!pricing || !Number.isSafeInteger(pricing.amountKRW) || pricing.amountKRW <= 0) throw Object.assign(new Error("상담 상품을 확인할 수 없어요."), { status: 503, code: "PRICING_UNAVAILABLE" });
  return { requestId, resultId: requestId, featureKey: FEATURE_KEY, inputHash: await inputHash(normalized), pricing: { ...pricing, productId: FEATURE_KEY } };
}

// Only the account verified for the recovered purchase can see this decision
// summary. Keep it aligned with the exact normalized input used by inputHash.
export function nativeSukuyoRecoverySummary(body) {
  const normalized = normalizeInput(body);
  if (!normalized.ok) throw Object.assign(new Error("INVALID_INPUT"), { status: 400, code: "INVALID_INPUT" });
  const person = value => {
    const offset = value.timezoneOffset;
    if (offset !== null && typeof offset !== "string" && !(typeof offset === "number" && Number.isFinite(offset))) {
      throw Object.assign(new Error("INVALID_INPUT"), { status: 400, code: "INVALID_INPUT" });
    }
    return { name:value.name, gender:value.gender, birthDate:value.birthDate, birthTime:value.birthTime,
      calendarType:value.calendarType, isLeapMonth:value.isLeapMonth, timezone:value.timezone,
      timezoneOffset:offset, latitude:value.latitude, longitude:value.longitude };
  };
  return { consultationType:normalized.consultationType, personA:person(normalized.personA),
    personB:normalized.consultationType === "compatibility" ? person(normalized.personB) : null,
    relationshipType:normalized.relationshipType, topic:normalized.topic, question:normalized.question };
}

export async function nativeSukuyoStoredState(env, userId, value, lookup = "request") {
  if (lookup === "id" && !isObjectIdLike(value)) return null;
  const filter = lookup === "id"
    ? { userId: String(userId), _id: value }
    : { userId: String(userId), idempotencyKey: value };
  return withMongoRetry(env, () => SukuyoCompatibilityAiConsultation.findOne(filter).lean());
}

// Internal cron continuation: only a stored owner/id is accepted, never client input.
// The normal handler rereads that owner's record and rechecks existing payment proof.
export async function resumeConsultationOnServer(env, doc) {
  if (!doc?.userId || !doc._id) throw new Error("RECOVERY_doc._id_REQUIRED");
  const request = new Request("https://internal.invalid/api/sukuyo-compatibility-ai/resume", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ resumeSessionId: String(doc._id) }) });
  const stored = await nativeSukuyoStoredState(env, String(doc.userId), String(doc._id), "id");
  if (stored?.accessSource === "toss") {
    const { bindNativeSukuyoRecovery } = await import("../toss/native-sukuyo.js");
    if (!await bindNativeSukuyoRecovery(request, env, stored)) throw new Error("TOSS_RECOVERY_INTENT_MISSING");
  }
  return handleStart(request, env, nativeTossContext(request)?.auth || { userId: String(doc.userId) });
}

export async function recoverUnstartedNativeConsultations(env, options) {
  const { bootstrapNativeSukuyoOrders } = await import("../toss/native-sukuyo.js");
  return bootstrapNativeSukuyoOrders(env, options);
}

export async function startPreparedConsultationOnServer(env, intent) {
  if (intent?.service !== 'sukuyo-compatibility-ai' || !intent.userId) throw new Error('PREPARED_DELIVERY_OWNER_REQUIRED');
  return handleStart(preparedGgulRequest(env, intent, '/api/sukuyo-compatibility-ai/start'), env, { userId: intent.userId, requireExisting: true });
}
