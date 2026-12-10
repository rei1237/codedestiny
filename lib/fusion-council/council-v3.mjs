// 초융합 v3(마스터 회의) — 플래그 FUSION_COUNCIL_V3_ENABLED 로 새 컨텍스트에만 고정한다.
//
// v3 는 v2(fusion-premium.v2) 리포트 위에 얹는 편집 버전이다. reportVersion 은 v2 그대로 두고 컨텍스트의
// councilVersion 만 "fusion-premium.v3" 으로 박는다(렌더러·PDF·가격·검증기는 v2 계약을 그대로 본다).
// 핀이 없는 컨텍스트(진행 중 주문·옛 결과)는 끝까지 v2 로 끝난다.
//
// 1단계 체계 그룹: `${system}Section.opinions[]` 를 추가로 받는다(호출 수 불변).
// 1단계 뒤: 의견 교정 → 합의 매트릭스 → 시기 행 → 동조 구간을 만들어 결과의 councilEvidence 에 저장한다.
//   복구 경로는 저장된 값을 다시 쓰고, 의견이 바뀌었거나 저장본이 없으면 같은 입력에서 결정적으로 다시 만든다.
// 통합 그룹: 최상위 `council` {turns, consensus, split} 을 받는다. integratedReading 본문은 그대로 둔다(렌더·PDF 호환).
//   회의를 읽지 못하면 council 만 버리고 v2 와 같은 본문으로 배달한다 — 결과가 비는 일은 없다.
// 🔴 이 파일의 문자열은 그룹별 userPrompt **끝**에만 붙는다. 공유 접두사·시스템 프롬프트(캐시)는 바이트 그대로다.
import { FUSION_DOMAIN_CHAPTERS, FUSION_NARRATOR_BY_KEY, isDomainFusion, isFusionCouncilV3, FUSION_PREMIUM_V3 } from "../fusion-premium-report.js";
import { FUSION_EXPERT_VERSION, FUSION_SYSTEM_KEYS } from "../../worker/lib/fusion-expert-contract.js";
import { COUNCIL_DOMAINS, COUNCIL_DOMAIN_LABELS, OPINION_STANCES, OPINION_STRENGTHS, councilDomainOf, normalizeCouncilOpinions, ownedEvidenceId } from "./opinion-schema.mjs";
import { buildAgreementMatrix } from "./agreement-matrix.mjs";
import { buildConcordanceZones, buildTimingRows, timingRowRange } from "./timing-concordance.mjs";
import { chartsFromFusionContext } from "./chart-facts.mjs";
import { FUSION_COVERAGE_FOCUS } from "./fusion-coverage-focus.generated.mjs";
import { splitIntoParagraphs } from "../llm-text.js";

export { FUSION_PREMIUM_V3, isFusionCouncilV3 };
export const COUNCIL_EVIDENCE_VERSION = 1;
export const COUNCIL_V3_FLAG = "FUSION_COUNCIL_V3_ENABLED";
/** 회의 발언 한 줄·합의·갈림 상한. 넘치면 거부하지 않고 자른다. */
export const COUNCIL_LIMITS = Object.freeze({ turns: 16, split: 6, line: 360, consensus: 600, summary: 240, opinionsPerSystem: 8, claim: 160 });
/** v3 가 그룹 출력에 더하는 글자 수(토큰 예산용). v3 가 아니면 0 이라 v2 숫자는 그대로다. */
export const COUNCIL_V3_EXTRA_CHARS = Object.freeze({ stage1PerSystem: 1200, integration: 2400 });
/**
 * v3 본문 필드 하한·머리말 (CLAUDE.md 원칙 17). 2026-12-04 실호출은 모든 묶음이 STOP 인데 목표의 15~50%(총 15,131자)였다 —
 * 설명자의 "짧아도 핵심이 완결되면 마무리한다"가 일찍 멈출 근거가 됐다. v3 는 목표의 80% 를 필드 하한으로 밝히고
 * 하한 미달 필드만 이어쓰기 1회로 채운다(fusion-fortune.js). 머리말은 제목·핵심 정리·소챕터·신호 메타데이터 몫이다.
 */
export const COUNCIL_V3_FIELD_FLOOR_RATIO = 0.8;
export const COUNCIL_V3_FIELD_PREAMBLE_CHARS = 600;
export function councilV3FieldFloor(target) {
  return Math.floor((Number(target) || 0) * COUNCIL_V3_FIELD_FLOOR_RATIO / 100) * 100;
}
/** v3 본문 필드 설명자. v2 설명자는 fusion-fortune-prompt.js 에 바이트 그대로 남는다. */
export function councilV3ContentDescriptor(target) {
  return `string (한국어 약 ${target}자 목표, 최소 ${councilV3FieldFloor(target)}자. 근거와 질문의 답, 판단 조건과 행동을 완결한다. 최소 분량에 못 미치면 아직 쓰지 않은 계산 근거·서로 다른 생활 장면·선택 조건·확인 기준으로 넓힌다. 같은 말을 바꿔 쓰거나 다른 장의 내용을 재설명해 채우지 않는다.)`;
}

/**
 * v3 소챕터 본문 분할(2026-12-05). 2026-12-04 실호출에서 Flash 는 문자열 필드 하나를 출력 약 1.4k 토큰에서 끝냈다
 * (목표 3.5k~8k자 필드가 0.8~3.6k자). 그래서 v3 는 장 본문(content)을 한 필드로 받지 않고 소챕터마다 body 를 받아
 * 서버가 content·start/end 로 조립한다. 필드 하나의 목표가 약 800~1,400자로 줄어 모델이 끝낼 수 있는 크기가 된다.
 */
/**
 * 🔴 2026-12-05 실호출(장 합계 42,898/77,800자): Flash 는 문자열 항목 하나를 약 300~750자(평균 약 480자)에서 끝냈고,
 *    소챕터 수는 허용 최소(3)를 골랐다 — "약 833자, 문단 2~4개" 지시와 무관하게 소챕터 body 가 문단 1개였다.
 *    그래서 분량을 글자 수 지시가 아니라 **스키마 항목 수**로 정한다: 소챕터 수(minItems)와 소챕터당 문단 수
 *    (paragraphs minItems)를 장 목표에서 계산하고, 문단 항목 하나는 실측 길이(약 450자)를 목표로 한다.
 */
export const COUNCIL_V3_PARAGRAPH_CHARS = 450;
export const COUNCIL_V3_SUBCHAPTER_CHARS = COUNCIL_V3_PARAGRAPH_CHARS * 2;
export const COUNCIL_V3_SUBCHAPTER_MIN = 3;
export const COUNCIL_V3_SUBCHAPTER_MAX = 6;
export const COUNCIL_V3_VERDICT_PARTS = 3;
/**
 * 🔴 2026-12-06 실호출(47,311자·degraded): 항목 수는 스키마대로 나왔다(판정 근거 8·요약 4·맺음 2·사주 3×2·성향 4×2).
 *    그러나 항목 하나가 "약 450자" 지시와 달리 약 190~330자였다(소챕터 문단 평균 약 260자, 판정 근거 조각 약 193자).
 *    그래서 지시 길이(450자)는 그대로 두고, **개수만** 실측 길이로 나눠 계산한다. 지시를 다 따르면 목표의 약 1.7배라
 *    잘리면 기존 재시도(토큰 2배)가 맡는다.
 */
export const COUNCIL_V3_ITEM_COUNT_CHARS = 260;
export const COUNCIL_V3_VERDICT_ITEM_COUNT_CHARS = 220;
/**
 * 🔴 2026-12-10 진단(12-06 실호출 2회, Claude outputs/live-2026-12-06): 두 번 다 같은 세 장이 짧았다 —
 *    서문 50%·42%, 회의 장(integratedReading) 77%·65%, 성향 장(natureSection) 60%·72%.
 *  - 회의 장 문단은 평균 253·191자(두 회 평균 약 222자)로 다른 장(약 240~430자)보다 짧다 → 개수 계산 길이만 225자로 둔다
 *    (6×5 → 6×6). 6×7 은 253자 문단이면 회의 발언까지 합쳐 maxOutputTokens(27,796)에 거의 닿아 잘림 재시도 위험이 커서 피했다.
 *  - 성향 장은 두 번 다 소챕터마다 실제 문단 2개(평균 298·349자)에서 멈췄다. 2회차는 minItems 4 를 채우려고 문단 칸에
 *    스키마 키 이름("artKey"·"questionIds"…)을 적었다 → 소챕터 수를 상한(6)으로 고정한다(4×4 → 6×3; 2개씩만 써도 12×349≈4.2k).
 *  지시 길이(450자)·maxOutputTokens 는 그대로다(하드 원가 상한 불변 — 원가 문서 §B9).
 * 🔴 2026-12-11 진단(12-10 실호출, Claude outputs/live-2026-12-10): 6×6 에서도 회의 장은 66%였다. 첫 응답 약 5,150자 =
 *    35문단 × 약 147자(덜어 내기 전 추정: 최종 5,287 − 이어쓰기 1,117 + 덜어 낸 985). 세 번 실측 평균 약 197자 →
 *    개수 계산 길이를 170자로 내린다(6×6 → 6×8). 147자면 약 7.1k(88%), 253자면 약 12.1k. 450자를 다 지켜도
 *    48×450 + 회의 2.4k ≈ 24k자 ≈ 실측 0.66토큰/자로 약 16k 토큰이라 maxOutputTokens(27,796) 안이다 — 토큰·원가 천장 불변(§B10).
 */
export const COUNCIL_V3_ITEM_COUNT_CHARS_BY_KEY = Object.freeze({ integratedReading: 170 });
export const COUNCIL_V3_SUBCHAPTER_COUNT_BY_KEY = Object.freeze({ natureSection: 6 });
export function councilV3ItemCountChars(key) {
  return COUNCIL_V3_ITEM_COUNT_CHARS_BY_KEY[key] || COUNCIL_V3_ITEM_COUNT_CHARS;
}
/** v3 조립 단계에서 다른 장 문장을 그대로 옮긴 문장을 덜어 낼 때 남겨야 하는 비율(v2 는 0.85 그대로). */
export const COUNCIL_V3_CROSS_REPEAT_KEEP_RATIO = 0.7;
export function councilV3SubchapterCount(target, key) {
  if (COUNCIL_V3_SUBCHAPTER_COUNT_BY_KEY[key]) return COUNCIL_V3_SUBCHAPTER_COUNT_BY_KEY[key];
  return Math.min(COUNCIL_V3_SUBCHAPTER_MAX, Math.max(COUNCIL_V3_SUBCHAPTER_MIN, Math.round((Number(target) || 0) / COUNCIL_V3_SUBCHAPTER_CHARS)));
}
/** 소챕터 하나의 문단 항목 수(최소 2). 장 목표 ≈ 소챕터 수 × 문단 수 × 실측 문단 길이(약 260자, 장별 예외는 위 표). */
export function councilV3ParagraphCount(target, key) {
  return Math.max(2, Math.round((Number(target) || 0) / councilV3SubchapterCount(target, key) / councilV3ItemCountChars(key)));
}
/** 글 조각 항목 수(최종 판정 근거·요약·맺음). 최소 2, 판정 근거는 최소 3. perItem 은 실측 항목 길이. */
export function councilV3PartCount(target, min = 2, perItem = COUNCIL_V3_ITEM_COUNT_CHARS) {
  return Math.max(min, Math.round((Number(target) || 0) / perItem));
}
const roundTo50 = (value) => Math.max(50, Math.round(value / 50) * 50);
const paragraphFloor = roundTo50(COUNCIL_V3_PARAGRAPH_CHARS * COUNCIL_V3_FIELD_FLOOR_RATIO);
/** 소챕터 문단 항목 설명자. 항목 하나 = 문단 하나(약 450자). */
export function councilV3ParagraphDescriptor() {
  return `string (이 소챕터의 한 문단. 한국어 약 ${COUNCIL_V3_PARAGRAPH_CHARS}자, 최소 ${paragraphFloor}자. 문단마다 다른 근거·생활 장면·판단 조건·행동 중 하나를 맡고, 앞 문단과 다른 소챕터의 문장을 되풀이하지 않는다.)`;
}
/** 최종 판정 근거 조각 설명자. rationale 하나 대신 문단 조각을 받아 서버가 이어 붙인다. */
export function councilV3VerdictPartDescriptor() {
  return `string (최종 판정 근거의 한 문단. 한국어 약 ${COUNCIL_V3_PARAGRAPH_CHARS}자, 최소 ${paragraphFloor}자. 배열 앞쪽부터 ① 질문에 대한 직접 답과 여러 체계가 겹친 근거 → ② 갈린 부분과 판단 기준 → ③ 실행 순서와 확인 신호 순서로 이어진다.)`;
}
/** 문자열 장(요약·맺음)의 문단 조각 설명자. 서버가 `<키>Parts` 를 이어 붙여 원래 키로 저장한다. */
/**
 * 🔴 2026-12-10: 서문(openingMessage)은 문자열 한 필드로 받아 두 번 다 166·198자(목표 400)였다 — 요약·맺음도 문자열일 때는
 *    84%·50%였다가 조각으로 받은 뒤 137%·116%가 됐다. 서문도 조각으로 받는다(약 200자 × 3, 개수 계산 길이 150자).
 */
export const COUNCIL_V3_STRING_PART_KEYS = Object.freeze(["openingMessage", "executiveSummary", "closingMessage"]);
export const COUNCIL_V3_OPENING_ITEM_COUNT_CHARS = 150;
export function councilV3StringPartCount(key, target) {
  return key === "openingMessage" ? councilV3PartCount(target, 2, COUNCIL_V3_OPENING_ITEM_COUNT_CHARS) : councilV3PartCount(target, 2);
}
export function councilV3StringPartDescriptor(key) {
  if (key === "openingMessage") return "string (서문의 한 문단. 한국어 약 200자, 최소 150자. 앞 문단은 사용자가 결정하려는 일과 중요하게 여기는 기준을, 뒤 문단은 이번 해석이 살필 질문과 읽는 순서를 짚는다. 결론을 미리 말하지 않고 앞 문단을 되풀이하지 않는다.)";
  const role = key === "executiveSummary" ? "핵심 요약" : "맺음말";
  return `string (${role}의 한 문단. 한국어 약 ${COUNCIL_V3_PARAGRAPH_CHARS}자, 최소 ${paragraphFloor}자. 앞 문단을 되풀이하지 않는다.)`;
}
/** v3 프롬프트 안내 한 줄(공용 프리미엄 지시의 content·start/end 문장을 v3 에서만 대신한다). */
export const COUNCIL_V3_BODY_INSTRUCTION = "본문은 content 필드 없이 subchapters 배열의 paragraphs 에 소챕터별 문단으로 직접 쓴다. 소챕터 수와 소챕터마다의 문단 수는 응답 스키마의 최소 개수를 그대로 채운다 — 문단 항목 하나가 한 문단(약 450자)이다. start/end 는 쓰지 않는다 — 서버가 문단 순서대로 이어 붙여 범위를 계산한다. finalVerdict 근거는 rationaleParts, 서문·핵심 요약·맺음말은 openingMessageParts·executiveSummaryParts·closingMessageParts 에 문단 조각으로 나눠 쓴다. 다른 장(특히 1단계 체계 장)의 문장을 그대로 옮겨 쓰지 않는다 — 같은 근거도 이 장의 질문과 생활 장면으로 새로 쓴다.";
/**
 * v3 호칭. 프롬프트가 읽는 사람을 3인칭(사용자·고객)으로 가리켜, 2026-12-06 실호출 2회차 본문에 "질문자께서/질문자님" 8건이 섞였다.
 * v3 묶음의 프리미엄 지시에만 붙는다(v2·플래그 OFF 프롬프트는 바이트 그대로). 남은 이탈은 fixFusionAddress 가 결정적으로 고친다.
 */
export const COUNCIL_V3_ADDRESS_RULE = "호칭: 지시문의 '사용자'·'고객'은 이 결과를 읽는 사람이다. 본문과 회의 발언에서 그 사람을 부를 때는 존댓말로 '당신'이라고 하고, '질문자(님)'·'고객(님)'·'사용자'·'내담자' 같은 3인칭 호칭은 쓰지 않는다.";

/**
 * 🔴 2026-12-06 실호출: 모델이 문단 칸 minItems 를 채우려고 스키마 키 이름을 문단으로 적었다
 *    ("artKey"·"questionIds"·"evidenceKeys"·"paragraphs[1] added note" — 타로·성향·사주 심화 장 17칸, 화면에 그대로 나갔다).
 *    거부하지 않고 조립 때 결정적으로 버린다(원칙 17). 60자 이상이거나 키 이름으로 시작하지 않는 문단은 건드리지 않는다.
 */
const SCHEMA_KEY_LEAK = /^[\s"'`]*(?:(?:questionIds|evidenceKeys|artKey|keyPoints|subchapters|rationaleParts)(?![A-Za-z])[\w\s[\].:'"`-]*|paragraphs?\s*\[\d*\][\w\s[\].:'"`-]*|(?:title|paragraphs?|body|content|start|end|signals|opinions)[\s"'`]*:?[\s"'`]*)$/i;
export function isCouncilSchemaKeyLeak(value) {
  const text = String(value || "").trim();
  return text.length > 0 && text.length < 60 && SCHEMA_KEY_LEAK.test(text);
}
const splitParagraphs = (value) => String(value || "").split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter((paragraph) => paragraph && !isCouncilSchemaKeyLeak(paragraph));
/**
 * v3 응답 조립(결정적). subchapters[].body → content + start/end, rationaleParts → rationale.
 * 조립 결과가 모델이 직접 준 content/rationale 보다 길 때만 바꾼다(mock·구형 응답은 그대로). body·rationaleParts 는 저장하지 않는다.
 */
export function assembleCouncilV3Section(section) {
  if (!section || typeof section !== "object" || Array.isArray(section)) return section;
  let next = section;
  const chapters = Array.isArray(section.subchapters) ? section.subchapters : null;
  if (chapters && chapters.some((chapter) => typeof chapter?.body === "string" || Array.isArray(chapter?.paragraphs))) {
    const paragraphs = [];
    const assembled = [];
    for (const chapter of chapters) {
      if (!chapter || typeof chapter !== "object") continue;
      const { body, paragraphs: items, ...meta } = chapter;
      const parts = Array.isArray(items) ? items.filter((item) => typeof item === "string").flatMap(splitParagraphs) : splitParagraphs(body);
      if (!parts.length) continue;
      assembled.push({ ...meta, start: paragraphs.length, end: paragraphs.length + parts.length });
      paragraphs.push(...parts);
    }
    const content = paragraphs.join("\n\n");
    next = content.length > String(section.content || "").length
      ? { ...section, content, subchapters: assembled }
      : { ...section, subchapters: chapters.map((chapter) => {
        if (!chapter || typeof chapter !== "object") return chapter;
        const { body, paragraphs: _items, ...meta } = chapter;
        return meta;
      }) };
  }
  if (Array.isArray(next.rationaleParts)) {
    const { rationaleParts, ...rest } = next;
    const rationale = rationaleParts.filter((part) => typeof part === "string").flatMap(splitParagraphs).join("\n\n");
    next = rationale.length > String(rest.rationale || "").length ? { ...rest, rationale } : rest;
  }
  return next;
}
export function assembleCouncilV3Response(picked) {
  if (!picked || typeof picked !== "object") return picked;
  const out = Object.fromEntries(Object.entries(picked).map(([key, value]) => [key, assembleCouncilV3Section(value)]));
  // 요약·맺음 조각(<키>Parts) → 원래 문자열 키. 조립본이 모델이 직접 준 문자열보다 길 때만 바꾼다.
  for (const key of COUNCIL_V3_STRING_PART_KEYS) {
    const parts = out[`${key}Parts`];
    if (!Array.isArray(parts)) continue;
    delete out[`${key}Parts`];
    const joined = parts.filter((part) => typeof part === "string").flatMap(splitParagraphs).join("\n\n");
    if (joined.length > String(out[key] || "").length) out[key] = joined;
  }
  return out;
}

/**
 * v3 이어쓰기 상한. 주문당 1회(2026-12-05 사용자 결정 (b)) — 1회 천장 약 66.5원(출력 16,384토큰 상한 57.3원 + 캐시 없는
 * 입력 약 9.2원). 영역 장 1장 1호출(+3호출, 천장 +90원)을 더해 하드 상한이 약 430원이다
 * (2회면 약 496원 — docs/analysis/fusion-council-cost-2026-12.md §B6). 필드마다 최대 1회이며 저장된 예약 id
 * `cont-<키>`가 그 기록이라 재진입·복구에서도 주문 누적으로 센다.
 */
export const COUNCIL_V3_CONTINUATION_LIMIT = 1;
export const COUNCIL_V3_CONTINUATIONS_PER_REQUEST = 1;
export const COUNCIL_CONTINUATION_SCHEMA = Object.freeze({ type: "OBJECT", properties: { content: { type: "STRING" } }, required: ["content"] });
export const councilContinuationAttemptId = (key) => `cont-${key}`.slice(0, 60);

/** 이어쓰기 지시. 공유 접두사 뒤에 붙으므로 캐시를 그대로 쓴다. */
export function councilContinuationInstruction({ key, content, need }) {
  return [
    `[이어쓰기 — ${key}]`,
    `아래는 이 장(${key})에 이미 쓴 본문이다. 앞 본문에 바로 이어지는 문단을 약 ${need}자 더 쓴다.`,
    "- 앞 본문의 문장·예시·결론을 반복하거나 바꿔 말하지 않는다. 아직 쓰지 않은 계산 근거·다른 생활 장면·선택 조건·확인 기준으로 넓힌다.",
    "- 제목·머리말·요약·인사 없이 본문 문단만 쓴다. 문단은 빈 줄로 나눈다. 다른 장의 내용을 재설명하지 않는다.",
    "- 엔진이 계산해 준 값만 근거로 쓰고, 앞 본문의 화자와 말투를 그대로 잇는다.",
    '- 응답은 JSON {"content": "이어 쓴 문단"} 하나다.',
    "[이미 쓴 본문]",
    String(content || ""),
  ].join("\n\n");
}

/**
 * 🔴 2026-12-10 실호출: 이어쓰기가 "문단은 빈 줄로 나눈다" 지시를 어기고 약 1,100자를 한 문단으로 돌려줬다.
 *    거부하지 않고(원칙 17) 문단 길이의 1.5배를 넘는 이어쓰기 문단만 문장 경계에서 약 450자씩 나눈다(외톨이 한 문장은 앞 조각에 붙는다).
 */
export const COUNCIL_V3_CONTINUATION_SPLIT_OVER = Math.round(COUNCIL_V3_PARAGRAPH_CHARS * 1.5);
function splitContinuationParagraph(paragraph) {
  if (paragraph.length <= COUNCIL_V3_CONTINUATION_SPLIT_OVER) return [paragraph];
  const pieces = splitIntoParagraphs(paragraph, { maxSentences: 99, maxChars: COUNCIL_V3_PARAGRAPH_CHARS });
  return pieces.length > 1 ? pieces : [paragraph];
}

/** 이어 쓴 문단을 결정적으로 붙인다. 이미 있는 문단은 버리고, 소챕터는 마지막 소챕터 끝을 늘려 범위를 유지한다. */
export function appendCouncilContinuation(section, addition) {
  if (!section || typeof section.content !== "string") return section;
  const split = (value) => String(value || "").split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const existing = split(section.content);
  const seen = new Set(existing);
  const extra = split(addition).flatMap(splitContinuationParagraph).filter((paragraph) => !seen.has(paragraph) && seen.add(paragraph));
  if (!extra.length) return section;
  const next = { ...section, content: [...existing, ...extra].join("\n\n") };
  const chapters = Array.isArray(section.subchapters) ? section.subchapters : [];
  if (chapters.length && chapters[chapters.length - 1]?.end === existing.length) {
    next.subchapters = chapters.map((chapter, index) => index === chapters.length - 1 ? { ...chapter, end: chapter.end + extra.length } : chapter);
  }
  return next;
}

/** 체계 장 화자 → 그 화자가 대변하는 체계. 윤은 베다·점성 두 체계를 맡는다. */
export const COUNCIL_SPEAKER_SYSTEMS = Object.freeze(FUSION_SYSTEM_KEYS.reduce((table, system) => {
  const speaker = FUSION_NARRATOR_BY_KEY[`${system}Section`];
  if (speaker) table[speaker] = Object.freeze([...(table[speaker] || []), system]);
  return table;
}, {}));
export const COUNCIL_SPEAKERS = Object.freeze([...Object.keys(COUNCIL_SPEAKER_SYSTEMS), "chair"]);
export const COUNCIL_SPEAKER_NAMES = Object.freeze({ neo: "네오", musung: "무성", hanbi: "한비", yun: "윤", yeoni: "연이", chair: "의장" });
const SPEAKER_ALIASES = new Map([
  ...COUNCIL_SPEAKERS.map((key) => [key, key]),
  ...Object.entries(COUNCIL_SPEAKER_NAMES).map(([key, name]) => [name, key]),
  ["사회자", "chair"], ["진행자", "chair"],
]);

// 🔴 무성은 미성년 캐릭터라 연애·결혼·건강 장을 맡지 않는다(FUSION_DOMAIN_CHAPTERS 화자 배정과 같은 규칙).
//    회의에서도 같은 주제로는 발언하지 않는다. 회의 영역으로는 건강 리듬(health)·관계(relationship)를 막고,
//    다른 영역 발언이라도 그 장들의 이름이나 같은 뜻의 낱말이 나오면 버린다.
const MUSUNG_EXCLUDED_CHAPTER_IDS = Object.freeze(["love", "marriage", "health"]);
export const MUSUNG_EXCLUDED_DOMAINS = Object.freeze(["relationship", "health"]);
const MUSUNG_EXCLUDED_WORDS = Object.freeze([...new Set([
  ...FUSION_DOMAIN_CHAPTERS.filter((chapter) => MUSUNG_EXCLUDED_CHAPTER_IDS.includes(chapter.id)).flatMap((chapter) => chapter.label.split("·")),
  "연인", "이성", "혼인", "질병", "배우자", "생활 리듬", "궁합", "몸",
].map((word) => word.trim()).filter(Boolean))]);
export const musungMayDiscuss = (domain, text = "") => !MUSUNG_EXCLUDED_DOMAINS.includes(domain)
  && !MUSUNG_EXCLUDED_WORDS.some((word) => String(text).includes(word));

/** 새 계산 컨텍스트에만 박는다. 전문가 판·영역별(v2) 리포트이고 플래그가 "true" 일 때만. */
export function shouldPinFusionCouncilV3(context, env = {}) {
  return String(env?.[COUNCIL_V3_FLAG] || "").toLowerCase() === "true"
    && context?.version === FUSION_EXPERT_VERSION && isDomainFusion(context);
}

const clip = (value, max) => {
  const s = String(value ?? "").replace(/\s+/g, " ").trim();
  return s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`;
};

/** 컨텍스트에서 시기 행을 만든다(재계산 없음, 엔진 값만 옮긴다). */
export function fusionCouncilTiming(context) {
  return buildTimingRows(chartsFromFusionContext(context));
}

/** 1단계 그룹 응답의 opinions 를 그 체계 소유로 고정해 교정한다. 그룹을 실패시키지 않는다. */
export function normalizeSectionOpinions(section, system, context, timing = fusionCouncilTiming(context), { isUnsafe = () => false } = {}) {
  if (!section || typeof section !== "object") return section;
  // 안전 검사(개인정보·금지 표현)에 걸린 주장은 그룹 반려 대신 그 의견만 뺀다.
  const raw = (Array.isArray(section.opinions) ? section.opinions : []).filter((item) => !isUnsafe(String(item?.claim ?? "")));
  const { opinions } = normalizeCouncilOpinions(raw.map((item) => (item && typeof item === "object" ? { ...item, system } : item)), { context, timing });
  return { ...section, opinions: opinions.slice(0, COUNCIL_LIMITS.opinionsPerSystem).map((opinion) => ({ ...opinion, claim: clip(opinion.claim, COUNCIL_LIMITS.claim) })) };
}

// 의견 원본의 지문(FNV-1a). 저장된 근거층을 다시 쓸지 정한다 — 수리로 1단계 장이 바뀌면 다시 만든다.
function sourceKeyOf(result) {
  const text = JSON.stringify(FUSION_SYSTEM_KEYS.map((system) => result?.[`${system}Section`]?.opinions || []));
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** 1단계 결과에서 회의 근거층(의견·매트릭스·동조 구간)을 결정적으로 만든다. */
export function buildFusionCouncilEvidence(context, result) {
  const timing = fusionCouncilTiming(context);
  const raw = FUSION_SYSTEM_KEYS.flatMap((system) => {
    const list = result?.[`${system}Section`]?.opinions;
    return Array.isArray(list) ? list.map((item) => (item && typeof item === "object" ? { ...item, system } : item)) : [];
  });
  const { opinions } = normalizeCouncilOpinions(raw, { context, timing });
  const matrix = buildAgreementMatrix(opinions);
  const zones = buildConcordanceZones(opinions, timing);
  const timingStatus = Object.fromEntries(Object.entries(timing.status).map(([system, value]) => [system, value.status]));
  // 화면 시기표용: 의견이 가리킨 시기 행만 옮긴다(프롬프트 꼬리 compactCouncilEvidence 는 이 키를 읽지 않는다).
  const windows = new Set(opinions.map((opinion) => opinion.window).filter(Boolean));
  const timingRows = timing.rows.filter((row) => windows.has(row.id)).map((row) => ({
    id: row.id, system: row.system, kind: row.kind, label: row.label, start: row.start ?? null, end: row.end ?? null,
    precision: row.precision, ...(row.precision === "age" ? { startAge: row.startAge, endAge: row.endAge } : {}),
    ...(row.approximate ? { approximate: true } : {}),
  }));
  return { version: COUNCIL_EVIDENCE_VERSION, sourceKey: sourceKeyOf(result), opinions, matrix: { domains: matrix.domains }, zones, timingStatus, timingRows };
}

/** 저장된 근거층이 같은 의견에서 나왔으면 그대로 쓰고, 아니면 다시 만든다. */
export function fusionCouncilEvidenceFor(context, prior) {
  const stored = prior?.councilEvidence;
  if (stored?.version === COUNCIL_EVIDENCE_VERSION && Array.isArray(stored.opinions) && stored.matrix?.domains
    && stored.sourceKey === sourceKeyOf(prior)) return stored;
  return buildFusionCouncilEvidence(context, prior);
}

/** 회의 장 꼬리에 넣는 간결한 근거층(근거 경로는 둘까지). */
export function compactCouncilEvidence(evidence) {
  const domains = Object.fromEntries(Object.entries(evidence?.matrix?.domains || {})
    .filter(([, value]) => value.status !== "none")
    .map(([domain, value]) => [domain, {
      status: value.status, conclusion: value.conclusion, basis: value.basisSystems, priority: value.prioritySystems,
      ...(value.splitReason ? { splitReason: value.splitReason } : {}),
      cells: Object.fromEntries(Object.entries(value.cells).filter(([, cell]) => cell !== "none")),
    }]));
  return {
    opinions: (evidence?.opinions || []).map((o) => ({ s: o.system, d: o.domain, st: o.stance || "", k: o.strength, c: o.claim, ...(o.window ? { w: o.window } : {}), e: o.evidenceIds.slice(0, 2) })),
    matrix: domains,
    zones: (evidence?.zones || []).map((z) => ({ kind: z.kind, d: z.domain, from: z.start, to: z.end, systems: z.systems })),
    timing: evidence?.timingStatus || {},
  };
}

// 1단계 꼬리에 줄 시기 행: 기준일 앞 1년~뒤 3년과 겹치는 행 우선, 체계당 20행.
function timingRowsFor(system, timing, referenceDate) {
  const rows = (timing?.rows || []).filter((row) => row.system === system);
  const ref = referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime()) ? referenceDate.getTime() : Date.now();
  const lo = ref - 365 * 86400000, hi = ref + 3 * 365 * 86400000;
  const near = rows.filter((row) => { const range = timingRowRange(row); return range && range[0] < hi && lo < range[1]; });
  return (near.length ? near : rows).slice(0, 20);
}
const rowLine = (row) => `${row.id} | ${row.label} | ${row.start ?? (row.startAge != null ? `${row.startAge}세` : "?")}~${row.end ?? (row.endAge != null ? `${row.endAge}세` : "")}`;

export function councilFocusLines(keys = []) {
  return keys.filter((key) => FUSION_COVERAGE_FOCUS[key]).map((key) => `[${key} 커버리지 초점] ${FUSION_COVERAGE_FOCUS[key]}`).join("\n");
}

/** 1단계 체계 그룹 꼬리. */
export function councilStageOneTail(systems, context, referenceDate) {
  const timing = fusionCouncilTiming(context);
  const domainList = COUNCIL_DOMAINS.map((domain) => `${domain}(${COUNCIL_DOMAIN_LABELS[domain]})`).join("·");
  return [
    "[마스터 회의 준비 — 체계 의견]",
    `- 각 ${systems.map((s) => `${s}Section`).join(", ")}.opinions 에 이 체계의 독립 의견을 1~${COUNCIL_LIMITS.opinionsPerSystem}개 적는다. 이 의견은 다음 단계의 마스터 회의 안건이 된다.`,
    `- domain 은 ${domainList} 중 하나다. claim 은 이 체계 근거로만 말할 수 있는 한 줄 주장(120자 이내)이며 본문 문장을 복사하지 않는다.`,
    `- stance 는 ${OPINION_STANCES.join("·")}(밀어붙임·멈춤·조율), strength 는 ${OPINION_STRENGTHS.join("·")}(근거가 직접적일수록 강)이다.`,
    "- window 는 아래 시기 행 id 를 그대로 하나 적는다. 맞는 행이 없거나 시기 계산이 없는 체계면 빈 문자열로 둔다.",
    "- evidenceIds 는 signals.evidenceKeys 와 같은 근거 경로 목록에서만 고른다. 목록에 없는 경로를 만들지 않는다.",
    ...systems.map((system) => {
      const rows = timingRowsFor(system, timing, referenceDate);
      return `${system} 시기 행: ${rows.length ? `\n${rows.map(rowLine).join("\n")}` : `해당 계산 없음(${timing.status?.[system]?.reason || "시기 값 없음"})`}`;
    }),
    `- 같은 체계의 심화 장(${systems.map((s) => `${s}DepthSection`).join(", ")})이 따로 쓰인다. 이 장은 기질 총론·질문에 대한 체계의 직답·근거 개관을 맡고, 심화 장의 초점 항목은 한두 문장으로만 짚는다.`,
    councilFocusLines(systems.map((system) => `${system}Section`)),
  ].filter(Boolean).join("\n");
}

/** 1단계 체계 심화 장 꼬리. 같은 물결에서 본 장과 나란히 쓰이므로 역할을 나눈다. */
export function councilDepthTail(system, depthKey, focus) {
  return [
    `[체계 심화 장 — ${depthKey}]`,
    `- 이 장은 ${system}Section 과 같은 체계의 심화 장이다. 본 장이 맡는 기질 총론·질문 직답·근거 개관을 다시 쓰지 않고, 아래 초점 항목을 계산 근거로 깊게 판다.`,
    `- 초점: ${focus}`,
    "- 엔진이 계산해 준 값만 근거로 쓴다. 계산에 없는 월별 트랜짓·연간 점수·카드의 시기 예언·월운을 만들지 않는다.",
    "- 소챕터마다 계산 근거 → 생활에서 드러나는 장면 → 질문에 주는 판단 조건 → 확인 기준 순서로 쓴다.",
    councilFocusLines([depthKey]),
  ].filter(Boolean).join("\n");
}

/** v3 판정 순서(:1036 직답 규칙의 v3 확장). v2 문장은 바꾸지 않는다. */
export const COUNCIL_V3_VERDICT_RULE = "v3 판정 순서: executiveSummary 와 finalVerdict.rationale 은 (1) 질문에 대한 직답 → (2) 여러 체계가 겹치는 결론(합의 매트릭스 resolved 영역) → (3) 체계가 갈린 영역과, 어느 쪽을 택할지 가르는 현실 기준 → (4) 실행 계획 순서로 쓴다. 갈린 영역을 합의처럼 뭉개지 않는다.";

export function councilSpeakerMapLine() {
  return Object.entries(COUNCIL_SPEAKER_SYSTEMS).map(([speaker, systems]) => `${speaker}(${COUNCIL_SPEAKER_NAMES[speaker]})=${systems.join("+")}`).join(", ");
}

/**
 * 상충 영역(갈림이거나 conflict 칸이 있는 영역 — councilDebateMetrics 와 같은 정의).
 * 🔴 2026-12-10 진단: 12-06 2회차 회의는 발언 6개(평균 약 50자)였고 상충 영역 work 에 반론이 없어 COUNCIL_DEBATE_THIN 이었다.
 *    발언 하한을 상충 영역 수에 맞춘다: 의장 개회 1 + 마스터 다섯 의견 5 + 상충 영역마다 반론 2 + 의장 정리 1 (스키마 minItems 는
 *    "too many states" 예산 때문에 걸지 않고 프롬프트로만 준다).
 */
export function councilContestedDomains(matrix) {
  return Object.entries(matrix?.domains || {})
    .filter(([, entry]) => entry?.status === "split" || Object.values(entry?.cells || {}).includes("conflict"))
    .map(([domain]) => domain);
}
export const COUNCIL_TURNS_MAX_PROMPT = 14;
export function councilMinTurns(matrix) {
  return Math.min(COUNCIL_TURNS_MAX_PROMPT, 7 + 2 * councilContestedDomains(matrix).length);
}
function councilTurnCountLine(evidence) {
  const contested = councilContestedDomains(evidence?.matrix);
  return `council.turns: ${councilMinTurns(evidence?.matrix)}~${COUNCIL_TURNS_MAX_PROMPT}개 발언 — 의장 개회 1개, 마스터 다섯이 각자 의견 1개씩, ${contested.length ? `상충 영역(${contested.join("·")})마다 서로 다른 체계 마스터의 반론 2개, ` : ""}의장 정리 1개.`;
}

/**
 * 🔴 2026-12-10 실호출: 회의 장 끝 소챕터("최종 요약과 실천 지침")가 "~바랍니다/응원합니다" 맺음 문단을 5~6번 되풀이했다.
 *    맺음은 장 맨 끝 한 문단으로 묶고, 마지막 소챕터도 새 근거로 채우게 한다(v3 통합 꼬리에만 붙는다).
 */
export const COUNCIL_V3_INTEGRATION_CLOSING_RULE = "맺음: 정리·당부·응원 문단은 integratedReading 맨 끝에 한 문단(2~3문장)만 쓴다. 마지막 소챕터도 요약·다짐으로 채우지 말고 아직 다루지 않은 교차 검증 근거·판단 조건·확인 신호·행동으로 쓴다. '마지막으로'·'결국'으로 시작하거나 '바랍니다'·'응원합니다'로 끝나는 마무리 문단을 여러 번 쓰지 않는다.";

/** 통합(회의) 그룹 꼬리. voiceCommon·styleLines 는 persona 모듈에서 받는다(워커 의존을 여기로 끌어오지 않는다). */
export function councilIntegrationTail(evidence, { voiceCommon = "", styleLines = "" } = {}) {
  return [
    "[마스터 회의 — integratedReading 장]",
    "이 장은 다섯 마스터가 한 안건을 두고 여는 회의다. 아래 근거층(의견·합의 매트릭스·동조 구간)만 근거로 쓴다. 근거층에 없는 결론·사건·수치를 만들지 않는다.",
    "회의 흐름: (1) 의장이 안건(고객 질문의 핵심)을 연다 → (2) 체계별 마스터가 자기 의견을 말한다 → (3) 매트릭스에서 conflict 이거나 status 가 split 인 영역에서만 반박을 주고받는다 → (4) 합의하거나, 합의가 안 되면 갈린다고 명시한다 → (5) 의장이 중립적으로 정리한다.",
    councilTurnCountLine(evidence),
    `council.turns 의 speaker 는 ${COUNCIL_SPEAKERS.join("·")} 중 하나(${councilSpeakerMapLine()}; chair=중립 의장). line 은 한 발언(120~200자): 자기 체계의 근거 하나와 그 근거가 생활에서 드러나는 장면 하나를 담는다. evidenceIds 는 그 화자가 대변하는 체계의 근거 경로만 적고, 의장은 비워도 된다. domain 은 ${COUNCIL_DOMAINS.join("·")} 중 하나다.`,
    "council.consensus: 의장의 중립 정리(300자 안팎, 합니다체). 합의된 결론과 그 기준 체계를 밝힌다. council.split: 갈린 영역마다 {domain, summary(무엇이 갈렸는지), criterion(어느 쪽을 택할지 가르는 현실 기준)}. 갈린 영역이 없으면 빈 배열이다.",
    "integratedReading.content 는 이 회의를 읽는 사람을 위한 본문이다. 회의의 흐름(안건 → 의견 → 반박 → 합의/갈림 → 정리)을 따라 쓰되 발언을 그대로 옮겨 적지 않는다.",
    COUNCIL_V3_INTEGRATION_CLOSING_RULE,
    "🔴 무성(musung)은 미성년 캐릭터다. 연애·결혼·배우자·건강·생활 리듬 주제와 relationship·health 영역에서는 발언하지 않는다. 그 영역의 자미두수 의견은 의장이 대신 요약한다.",
    voiceCommon,
    styleLines ? `회의 화자별 말투(각자 자기 말투만 쓴다):\n${styleLines}\n- chair(의장): 중립적인 합니다체. 어느 마스터 편도 들지 않는다.` : "",
    `회의 근거층: ${JSON.stringify(compactCouncilEvidence(evidence))}`,
    councilFocusLines(["integratedReading"]),
  ].filter(Boolean).join("\n");
}

/** 판정 그룹 꼬리. 저장된 회의가 있으면 합의·갈림을 함께 준다. */
export function councilVerdictTail(evidence, council, keys = []) {
  const resolved = Object.entries(evidence?.matrix?.domains || {}).filter(([, v]) => v.status === "resolved" || v.status === "single").map(([d, v]) => `${d}:${v.conclusion}(${v.basisSystems.join("+")})`);
  const split = Object.entries(evidence?.matrix?.domains || {}).filter(([, v]) => v.status === "split").map(([d, v]) => `${d}:${v.splitReason}`);
  return [
    COUNCIL_V3_VERDICT_RULE,
    `합의 매트릭스 요약: 겹치는 결론 [${resolved.join(", ") || "없음"}], 갈린 영역 [${split.join(", ") || "없음"}]`,
    council?.consensus ? `마스터 회의 정리: ${JSON.stringify({ consensus: council.consensus, split: council.split || [] })}` : "",
    councilFocusLines(keys),
  ].filter(Boolean).join("\n");
}

const speakerOf = (value) => SPEAKER_ALIASES.get(String(value ?? "").trim().toLowerCase()) || SPEAKER_ALIASES.get(String(value ?? "").trim()) || null;

/**
 * 통합 그룹 응답의 council 을 교정한다. 거부하지 않고 고치며, 쓸 수 없으면 null(→ v2 본문으로 배달).
 * @returns {{ council: object|null, issues: string[] }}
 */
export function normalizeFusionCouncil(raw, { context, isUnsafe = () => false } = {}) {
  const issues = [];
  if (!raw || typeof raw !== "object") return { council: null, issues: ["council_missing"] };
  const turns = [];
  for (const [index, item] of (Array.isArray(raw.turns) ? raw.turns : []).entries()) {
    const speaker = speakerOf(item?.speaker);
    const line = clip(item?.line, COUNCIL_LIMITS.line);
    if (!speaker) { issues.push(`turn${index}:speaker`); continue; }
    if (!line) { issues.push(`turn${index}:line`); continue; }
    if (isUnsafe(line)) { issues.push(`turn${index}:unsafe`); continue; }
    const domain = councilDomainOf(item?.domain) || "";
    if (speaker === "musung" && !musungMayDiscuss(domain, line)) { issues.push(`turn${index}:musung_excluded`); continue; }
    const allowed = speaker === "chair" ? FUSION_SYSTEM_KEYS : COUNCIL_SPEAKER_SYSTEMS[speaker];
    const evidenceIds = [];
    for (const id of Array.isArray(item?.evidenceIds) ? item.evidenceIds : []) {
      const system = String(id ?? "").split(".")[0];
      const owned = allowed.includes(system) ? ownedEvidenceId(id, system, context) : null;
      if (owned && !evidenceIds.includes(owned)) evidenceIds.push(owned);
      else if (!owned) issues.push(`turn${index}:evidence`);
    }
    turns.push({ speaker, ...(domain ? { domain } : {}), line, evidenceIds });
  }
  const consensusRaw = clip(raw.consensus, COUNCIL_LIMITS.consensus);
  const consensus = consensusRaw && isUnsafe(consensusRaw) ? "" : consensusRaw;
  if (consensusRaw && !consensus) issues.push("consensus:unsafe");
  const split = (Array.isArray(raw.split) ? raw.split : []).map((item) => ({
    domain: councilDomainOf(item?.domain) || "", summary: clip(item?.summary, COUNCIL_LIMITS.summary), criterion: clip(item?.criterion, COUNCIL_LIMITS.summary),
  })).filter((item) => item.summary && !isUnsafe(`${item.summary} ${item.criterion}`)).slice(0, COUNCIL_LIMITS.split);
  if (turns.filter((turn) => turn.speaker !== "chair").length < 2) return { council: null, issues: [...issues, "council_too_few_turns"] };
  if (!consensus) return { council: null, issues: [...issues, "council_no_consensus"] };
  const kept = turns.slice(0, COUNCIL_LIMITS.turns);
  if (kept.length < turns.length) issues.push("council_turns_trimmed");
  // 의장 정리 발언이 없으면 합의문으로 하나 붙인다(흐름의 마지막은 늘 중립 정리).
  if (kept[kept.length - 1]?.speaker !== "chair") {
    if (kept.length >= COUNCIL_LIMITS.turns) kept.pop();
    kept.push({ speaker: "chair", line: clip(consensus, COUNCIL_LIMITS.line), evidenceIds: [] });
  }
  return { council: { version: FUSION_PREMIUM_V3, turns: kept, consensus, split }, issues };
}

/** 회의만 있고 본문이 비었을 때 쓰는 결정적 본문(렌더·PDF 호환용). */
export function synthesizeCouncilReading(council) {
  if (!council?.turns?.length) return "";
  const paragraphs = council.turns.map((turn) => `${COUNCIL_SPEAKER_NAMES[turn.speaker] || turn.speaker}: ${turn.line}`);
  if (council.split?.length) paragraphs.push(`갈린 지점: ${council.split.map((item) => `${item.summary}${item.criterion ? ` — 판단 기준: ${item.criterion}` : ""}`).join(" / ")}`);
  paragraphs.push(`정리: ${council.consensus}`);
  return paragraphs.join("\n\n");
}

/** 응답 스키마(사람이 읽는 형태)에 넣을 회의·의견 모양. */
export const COUNCIL_OPINION_SCHEMA = Object.freeze({
  domain: `${COUNCIL_DOMAINS.join("|")}`, claim: "string (이 체계의 한 줄 주장, 120자 이내)", stance: OPINION_STANCES.join("|"),
  strength: OPINION_STRENGTHS.join("|"), window: "string (이 체계 시기 행 id. 없으면 빈 문자열)", evidenceIds: ["string (제공된 근거 경로)"],
});
export const COUNCIL_SCHEMA = Object.freeze({
  turns: [{ speaker: COUNCIL_SPEAKERS.join("|"), domain: COUNCIL_DOMAINS.join("|"), line: "string (한 발언, 120~200자. 자기 체계 근거 하나 + 생활 장면 하나)", evidenceIds: ["string (그 화자 체계의 근거 경로)"] }],
  consensus: "string (의장의 중립 정리, 300자 안팎)",
  split: [{ domain: COUNCIL_DOMAINS.join("|"), summary: "string (무엇이 갈렸는지)", criterion: "string (어느 쪽을 택할지 가르는 현실 기준)" }],
});

/** v3 가 그룹 출력에 더하는 글자 수. v3 가 아니면 0. */
export function councilV3ExtraChars(group, context) {
  if (!isFusionCouncilV3(context)) return 0;
  const preamble = COUNCIL_V3_FIELD_PREAMBLE_CHARS * (group?.keys?.length || 0);
  if (group?.stage === 1) return preamble + (group.depth ? 0 : COUNCIL_V3_EXTRA_CHARS.stage1PerSystem * (group.systems?.length || 0));
  return preamble + (group?.id === "integration" ? COUNCIL_V3_EXTRA_CHARS.integration : 0);
}
