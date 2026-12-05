import { selectGeminiModel, GEMINI_PROSE_MODEL } from "./gemini-model-policy.js";
/** Shared editorial contract. Calculation/entitlement versions remain independent. */
export const FUSION_PREMIUM_VERSION = "fusion-premium.v1";
/** v2 = 체계 6장 + 영역별 8장(마스터 화자). 상담 계획(consultationPlan.version)은 형식 계약이라 v1 값을 그대로 쓴다. */
export const FUSION_PREMIUM_V2 = "fusion-premium.v2";
export const FUSION_PREMIUM_VERSIONS = Object.freeze([FUSION_PREMIUM_VERSION, FUSION_PREMIUM_V2]);
export const FUSION_PREMIUM_MODEL = GEMINI_PROSE_MODEL;
export const fusionReasoningTask = group => ({ integration: "fusion-integration", verdict: "fusion-verdict" })[group.id];
// 🔴 2026-12-04 실호출: gemini-2.5-pro 는 이 프로젝트에서 은퇴(404)라 integration·verdict 가 요청마다 Pro 404 → Flash 폴백을
//    왕복했다(캐시 생성·countTokens 포함). 실제 생성은 언제나 Flash 폴백 요청과 같으므로 처음부터 Flash 로 보낸다.
//    fusionReasoningTask 는 Pro 가 다시 열릴 때를 위해 남기되, 전송층은 Pro 모델일 때만 넘긴다(아니면 selectGeminiModel 이 Pro 를 강제).
export const fusionGroupModel = () => selectGeminiModel(FUSION_PREMIUM_MODEL);
export const FUSION_PREMIUM_THINKING = 4096;
export const FUSION_PREMIUM_LENGTH = Object.freeze({ min: 36000, targetMin: 45000, targetMax: 60000 });
export const FUSION_PREMIUM_TARGETS = Object.freeze({
  openingMessage: 400, executiveSummary: 1600,
  sajuSection: 5000, ziweiSection: 5000, vedicSection: 5000,
  sukuyoSection: 5000, astrologySection: 5000, tarotSection: 5000,
  integratedReading: 8000, timingAndAction: 6000, finalVerdict: 4000, closingMessage: 1000,
});
export const FUSION_ART_KEYS = Object.freeze(["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot", "fusion", "action", "choice"]);
/** 영역별 장: 한 그룹(=한 마스터 화자)이 한두 장을 쓴다. 무성은 10대 중반이라 연애·결혼·건강 장을 맡지 않는다. */
export const FUSION_DOMAIN_CHAPTERS = Object.freeze([
  { key: "natureSection", id: "nature", label: "타고난 성향", narrator: "musung", group: "domainMusung", target: 4000 },
  { key: "lifeCycleSection", id: "lifeCycle", label: "인생의 시기", narrator: "yun", group: "domainYun", target: 3500 },
  { key: "loveSection", id: "love", label: "연애", narrator: "yeoni", group: "domainYeoni", target: 4000 },
  { key: "marriageSection", id: "marriage", label: "결혼·배우자", narrator: "hanbi", group: "domainHanbi", target: 3500 },
  { key: "wealthSection", id: "wealth", label: "재물", narrator: "neo", group: "domainNeo", target: 3500 },
  { key: "careerSection", id: "career", label: "직업·일", narrator: "neo", group: "domainNeo", target: 3500 },
  { key: "healthSection", id: "health", label: "건강·생활 리듬", narrator: "yun", group: "domainYun", target: 3000 },
  { key: "relationsSection", id: "relations", label: "인간관계", narrator: "hanbi", group: "domainHanbi", target: 3500 },
].map(chapter => Object.freeze(chapter)));
export const FUSION_DOMAIN_KEYS = Object.freeze(FUSION_DOMAIN_CHAPTERS.map(chapter => chapter.key));
export const FUSION_DOMAIN_ART_KEYS = Object.freeze(FUSION_DOMAIN_CHAPTERS.map(chapter => chapter.id));
/**
 * v3 전용 체계 심화 장. 1단계 체계 장을 둘로 나눠 얇게 다뤄지던 핵심 항목을 맡긴다.
 * 엔진이 실제로 계산하는 값만 근거로 쓴다 — 점성 12개월 트랜짓·숙요 연간 점수·타로 시기·자미 월운은 계산이 없어 넣지 않는다.
 * 화자는 그 체계 장의 화자와 같다(무성=자미두수 구조만, 미성년 금지 주제 없음).
 */
export const FUSION_DEPTH_CHAPTERS = Object.freeze([
  { system: "saju", label: "사주 심화 · 십성 구조와 오행 균형", narrator: "neo", focus: "십성이 반복해서 만드는 선택 패턴과, 오행 균형·조후가 생활 리듬과 컨디션에 주는 조건" },
  { system: "ziwei", label: "자미두수 심화 · 사화와 삼방사정", narrator: "musung", focus: "사화(화록·화권·화과·화기)의 흐름과 삼방사정이 여는 축, 12궁의 연결 구조" },
  { system: "vedic", label: "베다점 심화 · 바바와 행성 재능", narrator: "yun", focus: "하우스(바바)별 인생 영역, 행성이 말하는 재능, 라후·케투의 성장 과제" },
  { system: "sukuyo", label: "숙요점 심화 · 기운의 주고받음", narrator: "hanbi", focus: "본명숙과 오늘의 기운(dayFortune)으로 본 기운의 주고받음과 숙요가 경고하는 조건" },
  { system: "astrology", label: "점성술 심화 · 하우스와 어스펙트", narrator: "yun", focus: "하우스로 본 인생 영역, 어스펙트의 긴장과 재능, 목성·토성의 성장 과제" },
  { system: "tarot", label: "타로 심화 · 카드 짝과 긴장", narrator: "yeoni", focus: "카드 짝의 상호작용, 카드 사이의 긴장과 반대 조건, 주의점과 현실의 확인 기준(시기 예언 없음)" },
].map(chapter => Object.freeze({ ...chapter, key: `${chapter.system}DepthSection`, id: `${chapter.system}Depth`, target: 2500 })));
export const FUSION_DEPTH_KEYS = Object.freeze(FUSION_DEPTH_CHAPTERS.map(chapter => chapter.key));
/**
 * v2 장별 화자. 여기 없는 키(서두·종합·판정·맺음·요약)는 중립적인 초융합 상담자가 쓴다.
 * 서버 프롬프트(화자 지시)와 결과 화면(화자 이름표)이 같은 표를 본다.
 * 🔴 무성은 미성년 캐릭터라 연애·결혼·건강 장을 맡기지 않는다(자미두수·타고난 성향만).
 */
export const FUSION_NARRATOR_BY_KEY = Object.freeze({
  sajuSection: "neo", ziweiSection: "musung", sukuyoSection: "hanbi", vedicSection: "yun", astrologySection: "yun", tarotSection: "yeoni",
  timingAndAction: "neo",
  ...Object.fromEntries(FUSION_DOMAIN_CHAPTERS.map(chapter => [chapter.key, chapter.narrator])),
  ...Object.fromEntries(FUSION_DEPTH_CHAPTERS.map(chapter => [chapter.key, chapter.narrator])),
});
export const FUSION_PREMIUM_LENGTH_V2 = Object.freeze({ min: 48000, targetMin: 60000, targetMax: 80000 });
export const FUSION_PREMIUM_TARGETS_V2 = Object.freeze({
  openingMessage: 400, executiveSummary: 1600,
  sajuSection: 4000, ziweiSection: 4000, vedicSection: 4000,
  sukuyoSection: 4000, astrologySection: 4000, tarotSection: 4000,
  integratedReading: 7000, timingAndAction: 5000, finalVerdict: 3500, closingMessage: 800,
  ...Object.fromEntries(FUSION_DOMAIN_CHAPTERS.map(chapter => [chapter.key, chapter.target])),
});
export const isPremiumFusion = value => FUSION_PREMIUM_VERSIONS.includes(value?.reportVersion);
export const isDomainFusion = value => value?.reportVersion === FUSION_PREMIUM_V2;
/**
 * v3 = v2 리포트 위의 마스터 회의 편집 버전. reportVersion 은 v2 그대로 두고, 새 계산 컨텍스트의
 * councilVersion 에만 박는다(플래그 FUSION_COUNCIL_V3_ENABLED, lib/fusion-council/council-v3.mjs).
 */
export const FUSION_PREMIUM_V3 = "fusion-premium.v3";
export const isFusionCouncilV3 = value => value?.councilVersion === FUSION_PREMIUM_V3 && isDomainFusion(value);
const questionReportTargets = Object.freeze({ ...FUSION_PREMIUM_TARGETS_V2, integratedReading: 8000 });
/** v3: 체계 장을 본 장(2,500자)+심화 장(2,500자)으로 나눈다. 합계 약 77.8k(v2 상한 80k 안). */
const councilV3SystemTargets = Object.freeze(Object.fromEntries(FUSION_DEPTH_CHAPTERS.flatMap(chapter => [[`${chapter.system}Section`, 2500], [chapter.key, chapter.target]])));
const councilV3Targets = Object.freeze({ ...questionReportTargets, ...councilV3SystemTargets });
const councilV3TargetsLegacy = Object.freeze({ ...FUSION_PREMIUM_TARGETS_V2, ...councilV3SystemTargets });
export function premiumTargetsFor(value) {
  if (!isDomainFusion(value)) return FUSION_PREMIUM_TARGETS;
  if (isFusionCouncilV3(value)) return value.questionReportVersion === 1 ? councilV3Targets : councilV3TargetsLegacy;
  return value.questionReportVersion === 1 ? questionReportTargets : FUSION_PREMIUM_TARGETS_V2;
}
/**
 * v3 총량 하한. 하한은 공백 제외 글자 수(countPaidReportBodyChars)로 재고, 장 목표 합계 약 77.8k 는 공백 포함이다
 * (실측 비율 약 0.76 → 공백 제외 약 58.9k). 46k 는 그 약 78% — 원칙 17(하한 ≤ 목표 × 0.8). v2 는 48k 그대로다.
 */
export const FUSION_PREMIUM_LENGTH_V3 = Object.freeze({ min: 46000, targetMin: 60000, targetMax: 80000 });
export const premiumLengthFor = value => isFusionCouncilV3(value) ? FUSION_PREMIUM_LENGTH_V3 : isDomainFusion(value) ? FUSION_PREMIUM_LENGTH_V2 : FUSION_PREMIUM_LENGTH;
export const fusionParagraphs = section => String(section?.content || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

/** Ranges point into the one canonical content string; no duplicate paid prose. */
export function fusionSubchapters(section) {
  const paragraphs = fusionParagraphs(section);
  const chapters = section?.subchapters;
  if (!Array.isArray(chapters) || !chapters.length) return [];
  let cursor = 0;
  const valid = chapters.every(c => typeof c.title === "string" && c.title.trim()
    && Number.isInteger(c.start) && Number.isInteger(c.end)
    && c.start === cursor && c.end > c.start && c.end <= paragraphs.length && (cursor = c.end));
  if (!valid || cursor !== paragraphs.length) return [];
  return chapters.map(c => ({ ...c, paragraphs: paragraphs.slice(c.start, c.end) }));
}

export function validFusionConsultationPlan(plan) {
  return plan?.version === FUSION_PREMIUM_VERSION && typeof plan.question === "string" && plan.question.trim().length > 0
    && Array.isArray(plan.questions) && plan.questions.length >= 3 && plan.questions.length <= 5
    && plan.questions.every((q, i) => q.id === `q${i + 1}` && typeof q.title === "string" && q.title.trim().length > 0);
}

export function premiumGroupTarget(group, value) {
  const targets = premiumTargetsFor(value);
  return group.keys.reduce((sum, key) => sum + (targets[key] || 0), 0);
}

export function premiumFusionBody(result) {
  return [result.openingMessage, result.executiveSummary,
    ...["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"].flatMap(key => [result[`${key}Section`]?.content, result[`${key}DepthSection`]?.content]),
    result.integratedReading?.content, ...FUSION_DOMAIN_KEYS.map(key => result[key]?.content), result.timingAndAction?.content,
    result.finalVerdict?.rationale, result.closingMessage].filter(Boolean).join("\n\n");
}

/** Numeric range formatting is repairable without rewriting or dropping paid prose. */
export function normalizeFusionSubchapters(section) {
  if (fusionSubchapters(section).length || !Array.isArray(section?.subchapters)) return section;
  const chapters = section.subchapters;
  const total = fusionParagraphs(section).length;
  if (chapters.length < 4 || chapters.length > 6 || total < chapters.length) return section;
  return { ...section, subchapters: chapters.map((chapter, index) => ({ ...chapter,
    start: Math.floor(index * total / chapters.length), end: Math.floor((index + 1) * total / chapters.length),
  })) };
}
