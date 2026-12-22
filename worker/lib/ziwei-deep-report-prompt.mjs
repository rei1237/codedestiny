import {appendQuestionFit} from './question-fit.js';
/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  심화 자미두수 PDF  (ZIWEI_DEEP_PDF)
 * ───────────────────────────────────────────────────────────────────────────
 *  회당 결제(per-use) LLM PDF 심층 리포트 프롬프트/스키마 모듈.
 *
 *  - 상품: "심화 자미두수 PDF" — featureKey: `ziwei-deep-pdf`
 *  - 결제: 회당 결제(B유형), 300코인 = 30,000원 (worker/lib/paid-feature-registry.js)
 *  - 잠금 콘텐츠 "심화 자미두수"(웹, premium-ziwei 200코인=20,000원 영구잠금)와는 별개의 SKU다.
 *    가격 정본은 worker/lib/paid-feature-registry.js 의 `unlock.premium_ziwei` 다.
 *  - 구성: 명궁부터 복덕궁까지 12궁 전체 + 사화/삼방사정 + 대한/유년 마스터플랜 = 15챕터.
 *  - 생성 전략: 챕터별 개별 LLM 콜(15콜). 챕터당 목표 2,200~3,000자 → 총 34,000~40,000자+.
 *  - 명반(성요 배치·사화)은 로컬 결정론 계산(worker/lib/ziwei-ai-chart.js) 결과를 주입한다.
 *    LLM은 해석 텍스트만 생성하며, 제공된 명반 밖의 성요를 지어내면 안 된다.
 *
 *  ▶ 앞으로 이 기능(심화 자미두수 PDF)을 찾을 때 키워드: `ZIWEI_DEEP_PDF`, `ziwei-deep-pdf`
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { formatStarWithBrightness } from "./ziwei-ai-chart.js";
import { ZIWEI_STRENGTH_LEGEND } from "../../lib/ziwei-star-strength.js";
import { buildZiweiBusinessBasis, formatZiweiBusinessLines } from "./ziwei-derived-signals.js";
import { expertPersonaText } from "./expert-character-persona-text.js";
import { TRAIT_PACK_VOICE, traitPackLines, traitPackOf } from "./consultation-trait-lines.js";
import { appendAnswerVoice } from "./consultation-answer-contract.js";
import { ziweiPropertyLines } from "./ziwei-property-evidence.js";
import { ziweiTimeFacts, ziweiTimeLines } from "./ziwei-time-facts.js";

export const ZIWEI_DEEP_PDF_META = Object.freeze({
  featureKey: "ziwei-deep-pdf",
  label: "심화 자미두수 PDF",
  paymentType: "per-use", // 회당 결제 (B유형)
  costCoins: 300,
  amountKRW: 30000,
  totalCharTarget: 36000, // 3.4만~4만자 목표(하한 34,000)
  minTotalChars: 34000,
});

/**
 * 15챕터 정의.
 *  - id: 내부 키
 *  - palaceKey: 명반 palaces[].name 과 매칭할 궁 이름(궁 챕터에 한함)
 *  - title: PDF 목차/제목
 *  - scope: LLM에 주는 이 챕터의 해석 범위
 *  - minChars: 이 챕터 최소 분량(자)
 *  - companionPalaces: 삼방사정 등 함께 볼 궁(해석 깊이용 힌트)
 */
export const ZIWEI_DEEP_CHAPTERS = Object.freeze([
  {
    id: "overview",
    title: "제1장 · 내 질문에 명반은 어떤 답을 줄까요?",
    palaceKey: null,
    scope:
      "개인 질문이 있으면 첫 문장에서 그 질문에 직접 답하고, 이어서 타고난 성향과 반복 패턴을 짚는다. 명궁 주성과 별 세기(묘·왕·득·리·평·함)를 근거로 이 사람의 타고난 기질과 성향을 전반적으로 소개해, 상담자가 '나를 정확히 봤다'고 느끼도록 신뢰를 먼저 세운다. " +
      "그 위에 명궁·신궁의 위치와 오행국(五行局), 명반 전체의 격국(格局) 성향, 12궁 세력의 균형을 개관한다. " +
      "이 리포트 전체를 여는 서장으로, 이 사람의 인생을 관통하는 큰 축과 테마를 제시한다.",
    minChars: 2600,
    companionPalaces: ["명궁", "신궁", "관록궁", "재백궁", "복덕궁"],
  },
  {
    id: "ming",
    title: "제2장 · 나는 어떤 사람인가요?",
    palaceKey: "명궁",
    scope: "타고난 성향·자아상·세상을 대하는 기본 태도·핵심 동기. 명궁 주성/보좌성/사화의 조합으로 읽는다.",
    minChars: 2400,
    companionPalaces: ["천이궁", "재백궁", "관록궁"],
  },
  {
    id: "siblings",
    title: "제3장 · 함께할 때 왜 마음이 엇갈릴까요?",
    palaceKey: "형제궁",
    scope: "형제·또래·동료·협업 관계의 패턴, 지지받는 방식과 마찰 지점.",
    minChars: 2200,
    companionPalaces: ["노복궁", "부부궁"],
  },
  {
    id: "spouse",
    title: "제4장 · 사랑에서 반복하는 패턴은 무엇일까요?",
    palaceKey: "부부궁",
    scope: "연애 성향, 배우자상, 결혼의 시기적 흐름과 관계 운영 방식, 약속과 갈등의 결.",
    minChars: 2600,
    companionPalaces: ["복덕궁", "천이궁", "자녀궁"],
  },
  {
    id: "children",
    title: "제5장 · 돌보고 만들어내는 힘은 어디에 있나요?",
    palaceKey: "자녀궁",
    scope: "자녀 인연, 창작·프로젝트를 낳는 힘, 후배·제자와의 관계, 성적(性的)·생산적 에너지.",
    minChars: 2200,
    companionPalaces: ["부부궁", "전택궁"],
  },
  {
    id: "wealth",
    title: "제6장 · 돈을 어떻게 벌고 지켜야 할까요?",
    palaceKey: "재백궁",
    scope: "돈이 들어오고 머무는 방식, 수입 구조, 재물 관리 스타일, 재물운의 강약과 리스크.",
    minChars: 2500,
    companionPalaces: ["관록궁", "전택궁", "복덕궁"],
  },
  {
    id: "health",
    title: "제7장 · 덜 지치려면 어떤 리듬이 필요할까요?",
    palaceKey: "질액궁",
    scope: "타고난 체질과 취약 지점, 스트레스 반응, 정신 건강의 리듬, 회복을 위한 생활 조율.",
    minChars: 2200,
    companionPalaces: ["복덕궁", "명궁"],
  },
  {
    id: "travel",
    title: "제8장 · 새로운 환경에서 무엇이 달라질까요?",
    palaceKey: "천이궁",
    scope: "이동·이사·해외·사회활동에서 운이 넓어지는 방식, 바깥에서 만나는 기회와 인상.",
    minChars: 2200,
    companionPalaces: ["명궁", "관록궁"],
  },
  {
    id: "friends",
    title: "제9장 · 어떤 관계에서 마음이 편안할까요?",
    palaceKey: "노복궁",
    scope: "친구·동료·아랫사람·인맥의 질, 곁에 둘 사람과 거리를 둘 인연, 사람으로 얻고 잃는 결.",
    minChars: 2200,
    companionPalaces: ["형제궁", "부부궁"],
  },
  {
    id: "career",
    title: "제10장 · 어떤 일을 할 때 내 힘이 살아날까요?",
    palaceKey: "관록궁",
    scope: "직업 적성, 커리어의 궤도, 사회적 지위와 성취 방식, 일에서 빛나는 역할과 조심할 지점.",
    minChars: 2600,
    companionPalaces: ["명궁", "재백궁", "천이궁"],
  },
  {
    id: "property",
    title: "제11장 · 오래 머물 기반을 어떻게 만들까요?",
    palaceKey: "전택궁",
    scope: "부동산·거주환경·가정의 기반, 재산이 쌓이는 자리, 안정과 확장의 리듬.",
    minChars: 2200,
    companionPalaces: ["재백궁", "부모궁"],
  },
  {
    id: "fortune",
    title: "제12장 · 내 마음은 무엇으로 회복될까요?",
    palaceKey: "복덕궁",
    scope: "정신적 만족·취향·여가·복의 결, 내면의 평온과 소진, 즐거움을 얻는 방식.",
    minChars: 2400,
    companionPalaces: ["명궁", "질액궁", "부부궁"],
  },
  {
    id: "parents",
    title: "제13장 · 가족의 기대와 내 선택을 어떻게 나눌까요?",
    palaceKey: "부모궁",
    scope: "부모·윗사람·귀인과의 인연, 뿌리에서 이어진 지원과 과제, 권위와의 관계.",
    minChars: 2200,
    companionPalaces: ["전택궁", "관록궁"],
  },
  {
    id: "sihua",
    title: "제14장 · 내 삶의 기회와 부담은 어떻게 이어질까요?",
    palaceKey: null,
    scope:
      "생년사화(록·권·과·기)가 어느 궁을 밝히고 어느 궁에 부담을 주는지, 명궁 기준 삼방사정(三方四正)의 호응 구조를 심층 해석한다. " +
      "궁과 궁이 서로 힘을 빌려주고 견제하는 관계의 역학을 드러낸다.",
    minChars: 2800,
    companionPalaces: ["명궁", "재백궁", "관록궁", "천이궁"],
  },
  {
    id: "masterplan",
    title: "제15장 · 앞으로 어떤 방향을 선택하면 좋을까요?",
    palaceKey: null,
    scope:
      "10년 단위 대한(大限)의 흐름과 변곡점, 올해 유년(流年)의 테마, 그리고 지금 붙잡을 것과 기다릴 것을 " +
      "명반 근거로 정리한 종합 실행 전략(마스터플랜)을 제시한다. 리포트를 닫는 결장.",
    minChars: 3000,
    companionPalaces: ["명궁", "관록궁", "재백궁", "복덕궁"],
  },
]);

/** 성향 묶음(2026-12-17 2-4b)의 장 배정. 1장이 사람을 깊게 알아보고, 뒤 장은 그 장의 주제에 맞는 다른 성향 하나로 연다. 사화 장은 성향 소개 없이 시작한다. */
export const ZIWEI_DEEP_TRAIT_CHAPTERS = Object.freeze(Object.entries({
  overview: "", ming: "mind", siblings: "people", spouse: "love", children: "people", wealth: "money", health: "mind", travel: "decision",
  friends: "people", career: "work", property: "money", fortune: "mind", parents: "people", masterplan: "decision",
}).map(([id, topic]) => Object.freeze(topic ? { id, topic } : { id })));

// 묶음이 있는 장에서만 바꾸는 예전 지시.
const TRAIT_SETTLE = [
  ["2. 과장된 예언·단정(반드시/절대) 대신, 성향과 확률·경향으로 서술하고 스스로 선택할 여지를 남겨라.", "2. 과장된 예언(반드시/절대)은 쓰지 마라. 타고난 성향은 현재형으로 분명히 말하고, 앞일은 스스로 선택할 여지를 남겨라."],
  ["개인 질문이 있으면 첫 문장에서 그 질문에 직접 답하고, 이어서 타고난 성향과 반복 패턴을 짚는다.", "타고난 성향 근거로 이 사람을 먼저 알아보고, 개인 질문이 있으면 이어서 그 질문에 직접 답한다."],
  ["● 이런 순간이 있었을 수 있어요", "● 일상에서는 이렇게 나와요"],
];
const TRAIT_UNKNOWN_TIME = "- 태어난 시각을 몰라 명궁·신궁과 12궁의 자리는 정오로 놓아 본 배치다. 이 사람의 성격은 [타고난 성향 근거]와 태어난 해의 사화에서만 말하고, 궁은 그 궁이 맡는 삶의 주제와 할 일로 풀어라.";
const TIME_RULE = "- 출생년 간지와 생년사화는 타고난 패턴이다. 실제 연도와 산출 출처가 제공되지 않은 세운·대한의 연도, 나이 구간, 사건은 생성하지 마라.";

/** 명반 데이터를 프롬프트용 텍스트로 정리 */
export function formatZiweiChartForPrompt(chart) {
  const c = chart || {};
  const palaces = Array.isArray(c.palaces) ? c.palaces : [];
  const lines = [];
  lines.push(`- 명궁(命宮): ${c.lifePalace || "미상"}`);
  lines.push(`- 신궁(身宮): ${c.bodyPalace || "미상"}`);
  const ft = c.fourTransformations || {};
  const ftText = Object.entries(ft)
    .map(([type, star]) => `${type}:${star || "-"}`)
    .join(", ");
  if (ftText) lines.push(`- 생년사화(四化): ${ftText}`);
  lines.push(`- 강약 표기 범례: ${ZIWEI_STRENGTH_LEGEND}`);
  lines.push("- 12궁 배치(강약 포함):");
  for (const p of palaces) {
    if (!p || !p.name) continue;
    const brightness = p.brightness && typeof p.brightness === "object" ? p.brightness : {};
    const withBrightness = (names) => (names || []).map((name) => formatStarWithBrightness(name, brightness[name])).join("·");
    const main = withBrightness(p.mainStars) || "공궁(空宮)";
    const aux = withBrightness(p.assistantStars);
    const mal = withBrightness(p.maleficStars);
    const trans = (p.transformations || []).join("·");
    let row = `  · ${p.name}(${p.earthlyBranch || "-"}): 주성 ${main}`;
    if (aux) row += ` / 보좌 ${aux}`;
    if (mal) row += ` / 흉성 ${mal}`;
    if (trans) row += ` / 사화 ${trans}`;
    lines.push(row);
  }
  return lines.join("\n");
}

function formatBirthLine(birthInfo) {
  const b = birthInfo || {};
  const cal = b.calendarType === "lunar" ? "음력" : "양력";
  const parts = [b.name || "내담자"];
  if (b.gender) parts.push(b.gender);
  if (b.birthDate) parts.push(`${cal} ${b.birthDate}`);
  if (b.birthTimeUnknown) parts.push("출생시간 모름(정오 기준)");
  else if (b.birthTime) parts.push(b.birthTime);
  return parts.join(" · ");
}

/** 리포트 전체 공통 톤/규칙 가이드 (모든 챕터 프롬프트에 삽입) */
export function buildZiweiDeepSystemGuide() {
  return [
    "당신은 자미두수(紫微斗數) 명리 상담가다. 아래 규칙을 반드시 지켜라.",
    "1. 제공된 [명반 데이터]에 실제로 배치된 성요·사화만 근거로 삼아라. 명반에 없는 별을 지어내지 마라.",
    "2. 과장된 예언·단정(반드시/절대) 대신, 성향과 확률·경향으로 서술하고 스스로 선택할 여지를 남겨라.",
    "3. 추상적 미사여구만 나열하지 말고, 일상·관계·일·돈의 구체적 장면과 실행 조언으로 연결하라.",
    "4. 존댓말, 따뜻하지만 명료한 문체. 한국어. 소제목(●)으로 단락을 구조화하라.",
    "5. 좋은 별/나쁜 별을 단순 이분하지 말고, 자리·밝기·삼방사정·시간의 흐름 속에서 강약이 켜지는 순서를 읽어라.",
    "6. [명반 데이터]의 각 별 뒤 괄호의 강약 등급(묘·왕·득·리·평·불·함)을 반드시 해석 근거로 삼아라. 강약은 길흉이 아니다 — 묘·왕은 그 별의 성질이 또렷하게 살아나는 지점으로, 불·함은 성질이 흐려져 동궁·사화·삼방사정의 보완 조건을 함께 봐야 하는 지점으로 명시적으로 구분해 서술하라. 괄호 등급이 없는 별의 강약은 지어내지 마라.",
  ].join("\n");
}

/**
 * 상담 블록. 통합 이전에는 "🔮 별궁 전문가 상담"이 별도 상품으로 이 질문을 받았다.
 * 두 상품을 하나로 합치면서, 관심분야·자유질문을 15챕터 전체가 공유하는 맥락으로 넘긴다.
 * 값이 없으면 빈 배열을 돌려 기존 프롬프트와 완전히 동일한 문자열을 유지한다.
 */
function buildConsultationLines(consultation) {
  const topic = String(consultation?.topic ?? "").trim();
  const question = String(consultation?.question ?? "").trim();
  if (!topic && !question) return [];

  const lines = ["[내담자의 상담 요청]"];
  if (topic) lines.push(`- 관심분야: ${topic}`);
  if (question) lines.push(`- 질문: ${question}`);
  lines.push(
    "- 이 장의 해석 범위를 지키되, 위 관심분야·질문과 이 장이 닿는 지점을 반드시 한 단락 이상 다뤄라.",
    "- 이 장에서 실제로 말할 수 있는 만큼만 연결하라. 무관한 장에 질문을 억지로 끌어오지 마라.",
    "- 질문에 답한다고 이 장의 원래 범위를 축소하지 마라. 분량 목표는 그대로다.",
  );
  return lines;
}

/**
 * 판 2 상담 블록. 질문 원문은 1장(overview)에만 넣고 답도 거기서 한 번만 한다(질문 반복 최소화).
 * 다른 장은 관심분야만 받고 질문을 다시 옮겨 적지 않는다.
 */
function buildConsultationLinesV2(consultation, ownsQuestion) {
  const topic = String(consultation?.topic ?? "").trim();
  const question = String(consultation?.question ?? "").trim();
  if (!topic && !question) return [];
  const lines = ["[내담자의 상담 요청]"];
  if (topic) lines.push(`- 관심분야: ${topic}`);
  if (ownsQuestion && question) {
    lines.push(`- 질문: ${question}`, "- 질문의 답은 이 장에서 한 번만, 분명하게 한다. 뒤의 장들은 이 질문을 다시 다루지 않는다.");
  } else {
    lines.push(
      "- 개인 질문의 답은 1장에서 이미 했다. 질문 문장을 다시 옮겨 적거나 같은 답을 되풀이하지 마라.",
      ...(topic ? ["- 이 장의 해석 범위를 지키되, 관심분야와 이 장이 닿는 지점이 있으면 한 단락 안에서 짚어라."] : []),
    );
  }
  return lines;
}

// 사업운 근거(궁간 비화)는 재백·자녀·전택·관록 네 장에만 넣는다. 명반 JSON·다른 장은 그대로.
const BUSINESS_BASIS_CHAPTERS = Object.freeze(["children", "wealth", "career", "property"]);
function buildBusinessBasisLines(chart, chapter) {
  if (!BUSINESS_BASIS_CHAPTERS.includes(chapter?.id)) return [];
  const lines = formatZiweiBusinessLines(buildZiweiBusinessBasis(chart?.palaces, chart?.uncertainty?.birthTimeUnknown === true));
  return lines.length
    ? ["", "[사업운 근거 — 재백궁·자녀궁·전택궁·관록궁의 궁간 비화 계산값. 이 장에서 근거로 쓰고, 여기 없는 연결은 만들지 마라]", ...lines.map((line) => `- ${line}`)]
    : [];
}

/**
 * 특정 챕터의 LLM 프롬프트를 만든다.
 * @param {object} chart  calculateZiweiAiChart(...) 결과
 * @param {object} birthInfo  { name, gender, birthDate, birthTime, birthTimeUnknown, calendarType }
 * @param {object} chapter  ZIWEI_DEEP_CHAPTERS 항목
 * @param {object} [consultation]  { topic, question } — 통합된 전문가 상담 입력(선택)
 * @param {string} [locale]  리포트 생성 언어. 한국어는 무성 페르소나 전체, 그 밖은 영어 스타일 메모를 붙인다.
 * @param {{ planVersion?: number, traitPack?: object|null, traitLevel?: 0|1|2 }} [options]  traitPack 은 시작할 때 저장한 성향 묶음(새 한국어 리포트만). planVersion 2면 판 2 지시(1장 본성·공감, 질문은 1장만). 없으면 판 1 바이트 그대로.
 */
export function buildZiweiDeepChapterPrompt(chart, birthInfo, chapter, consultation = null, locale = "ko", options = {}) {
  const chartText = formatZiweiChartForPrompt(chart);
  const birthLine = formatBirthLine(birthInfo);
  const min = chapter.minChars || 2200;
  const companions = (chapter.companionPalaces || []).join(", ");
  const v2 = Number(options?.planVersion) === 2;
  const opening = chapter.id === "overview";
  const hasQuestion = Boolean(String(consultation?.question || "").trim());
  const consultationLines = v2 ? buildConsultationLinesV2(consultation, opening) : buildConsultationLines(consultation);
  const pack = v2 ? traitPackOf(options?.traitPack) : null;
  const firstInstruction = pack
    ? opening
      ? `- 첫 문단은 [타고난 성향 근거]의 대표 성향으로 이 사람을 알아보는 장면에서 연다. 위로나 별 이름으로 시작하지 마라.${hasQuestion ? " 알아본 뒤 바로 다음 문단에서 개인 질문에 직접, 한 번만 답하라." : ""}`
      : `- ${pack.rows[chapter.id] ? "배정된 성향 하나를 한두 문장으로 짚고 바로" : "첫 문단은"} 이 장 제목의 질문에 직접 답하라. 궁의 사전 정의로 시작하지 마라. 1장의 성격 소개나 질문의 답을 다시 요약하지 마라.`
    : !v2
    ? (opening && hasQuestion ? '- 첫 문단의 첫 두 문장은 개인 질문에 직접 답하라. 일반 성격 소개로 답을 미루지 마라.' : '- 첫 문단은 이 장 제목의 질문에 직접 답하라. 궁의 사전 정의로 시작하지 마라.')
    : opening
      ? `- 첫 문단은 명궁 주성으로 본 타고난 본성과, 지금 이 사람이 품고 있을 마음에 공감하는 말로 연다.${hasQuestion ? " 바로 다음 문단에서 개인 질문에 직접, 한 번만 답하라." : ""}`
      : '- 첫 문단은 이 장 제목의 질문에 직접 답하라. 궁의 사전 정의로 시작하지 마라. 1장의 성격 소개나 질문의 답을 다시 요약하지 마라.';
  const lengthLine = v2
    ? `- 분량: 제목·마크다운·공백을 제외한 본문 ${Math.ceil(min / 0.8)}~${Math.ceil(min * 1.5)}자를 목표로 넉넉하게 쓴다. 얕게 끝내지 말고 ${opening ? "타고난 본성→질문의 답" : "이 장의 답"}→구체적 생활 장면→명반 근거→실행 조언 순으로 충분히 전개하라.`
    : `- 분량: 제목·마크다운·공백을 제외한 본문 ${Math.ceil(min / 0.8)}~${Math.ceil(min * 1.5)}자를 목표로 작성한다. 얕게 끝내지 말고 질문에 대한 답변→구체적 생활 장면→명반 근거→실행 조언 순으로 충분히 전개하라.`;
  const headingLine = !v2
    ? "- 다음 소제목 흐름을 참고해 4~6개 단락으로 구성하라: ● 질문에 대한 답 / ● 이런 순간이 있었을 수 있어요 / ● 명반이 보여주는 이유 / ● 강점과 부담 / ● 지금 해볼 일."
    : opening
      ? `- 다음 소제목 흐름을 참고해 4~6개 단락으로 구성하라: ● 타고난 본성${hasQuestion ? " / ● 질문에 대한 답" : ""} / ● 이런 순간이 있었을 수 있어요 / ● 명반이 보여주는 이유 / ● 지금 해볼 일.`
      : "- 다음 소제목 흐름을 참고해 4~6개 단락으로 구성하라: ● 이 장의 답 / ● 이런 순간이 있었을 수 있어요 / ● 명반이 보여주는 이유 / ● 강점과 부담 / ● 지금 해볼 일.";

  const palaceFocus = chapter.palaceKey
    ? `이번 장은 [${chapter.palaceKey}]을 중심 궁으로 삼아, 그 궁의 주성·보좌성·흉성·사화 조합을 정밀하게 해석한다.`
    : "이번 장은 특정 한 궁이 아니라 명반 전체를 가로지르는 주제를 다룬다.";

  const unknownTime = chart?.uncertainty?.birthTimeUnknown === true;
  // 시기 근거는 시기를 다루는 마지막 장에, 오행국은 서장에 싣는다. 값은 명반에 이미 있는 계산이다.
  const traitLines = pack ? [
    "", ...traitPackLines(pack, chapter.id, { level: options.traitLevel || 0, then: hasQuestion ? "다음 문단에서 질문에 답한다." : "이어서 이 사람의 인생을 관통하는 큰 축으로 넘어간다." }),
    ...(unknownTime ? [TRAIT_UNKNOWN_TIME] : []),
    ...(opening && ziweiTimeFacts(chart)?.bureau ? ["", `- ${ziweiTimeFacts(chart).bureau}`] : []),
    ...(chapter.id === "masterplan" ? ["", ...ziweiTimeLines(chart)] : []),
  ] : [];
  const build = () => appendQuestionFit([
    buildZiweiDeepSystemGuide(),
    "",
    `[내담자] ${birthLine}`,
    "",
    "[명반 데이터]",
    chartText,
    ...buildBusinessBasisLines(chart, chapter),
    ...(v2 && (opening || (pack && chapter.id === 'property')) ? ziweiPropertyLines(chart, {
      question: opening ? consultation?.question : '', focus: chapter.id,
      gender: birthInfo?.gender, knownTime: birthInfo?.birthTimeUnknown !== true, allowAnnual: opening,
    }) : []),
    ...traitLines,
    "",
    `[이번 장] ${chapter.title}`,
    `[해석 범위] ${chapter.scope}`,
    palaceFocus,
    companions ? `[함께 볼 궁(삼방사정·호응)] ${companions}` : "",
    ...(consultationLines.length ? ["", ...consultationLines] : []),
    "",
    "[작성 지시]",
    firstInstruction,
    '- 당신의 반응과 반복되는 장면, 강점과 부담을 구분하라. 같은 조언을 다른 말로 늘려 분량을 채우지 마라. 행동 제안은 최대 3개이며 무엇을 적거나 조정할지 구체적으로 써라.',
    '- 다음과 같은 관점, 이 항목은 분석, 이를 기반으로, 종합해보면 같은 내부 분석 절차를 결과 문장에 쓰지 마라.',
    '- 무주성은 결핍이나 불행으로 해석하지 마라. 밝기가 약한 별은 환경에 따라 쓰기 까다로운 힘으로 풀고 개선 방향을 제시하라.',
    TIME_RULE,
    `- 이 장 하나만 작성한다. 다른 장의 내용은 쓰지 않는다.`,
    lengthLine,
    headingLine,
    "- 명반 근거를 인용할 때 실제 배치된 성요 이름을 명시하라(예: '명궁의 자미·천부가…').",
    "- 마크다운 표/코드블록 없이, 소제목(●)과 문단만으로 작성하라.",
    "",
    // 캐릭터(무성) 페르소나 — 위 지시 전체 뒤에 두어 말투만 정한다.
    expertPersonaText("musung", locale),
    "",
    `이제 "${chapter.title}"를 작성하라.`,
  ]
    .filter((line) => line !== "")
    .join("\n"), {service:'ziwei-deep-report',question:v2?consultation?.question:'',owner:"overview",locale:locale});
  if (!pack) return build();
  return appendAnswerVoice(TRAIT_SETTLE.reduce((text, [from, to]) => text.split(from).join(to), build()), TRAIT_PACK_VOICE, { master: "musung", locale, domains: ["ziwei"] });
}

/** 리포트 전체 챕터 수 / 목표 분량 요약 (검증·진행률 표시에 사용) */
/* 관리자 프롬프트 랩 전용(lib/admin/prompt-lab-registry.mjs 참고).
   장별 사용자 프롬프트는 계산된 명반(chart)을 입력으로 받으므로 생년 정보만으로는 조립되지 않는다. */
export function buildAdminLabPrompt(body = {}, options = {}) {
  const chapter = ZIWEI_DEEP_CHAPTERS.find((item) => item.id === options.variant) || ZIWEI_DEEP_CHAPTERS[0];

  return {
    systemPrompt: [buildZiweiDeepSystemGuide(), expertPersonaText("musung")].filter(Boolean).join("\n\n"),
    prompt: "",
    partial: true,
    partialReason: "장별 사용자 프롬프트는 계산된 자미두수 명반을 입력으로 받습니다. 시스템 지침만 표시합니다.",
    variantKey: chapter?.id || "",
    variants: ZIWEI_DEEP_CHAPTERS.map((item) => ({ key: item.id, label: item.title || item.id })),
    notes: chapter?.scope ? [`${chapter.title} 범위: ${chapter.scope}`] : [],
  };
}

export function getZiweiDeepReportPlan() {
  const chapters = ZIWEI_DEEP_CHAPTERS.map((ch) => ({
    id: ch.id,
    title: ch.title,
    minChars: ch.minChars,
  }));
  const minTotal = chapters.reduce((sum, ch) => sum + (ch.minChars || 0), 0);
  return {
    featureKey: ZIWEI_DEEP_PDF_META.featureKey,
    chapterCount: chapters.length,
    minTotalChars: minTotal,
    chapters,
  };
}
