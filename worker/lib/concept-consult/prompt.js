// 컨셉 상담 공통 프롬프트 조립기(순수 함수, LLM·DB 를 부르지 않는다).
// 문구 정본: docs/plans/concept-consult/02-framework.md 7절. 여기서 문구를 바꾸면 문서도 함께 고친다.
import { expertPersonaText } from "../expert-character-persona-text.js";

// 등록소 마스터 이름 → 레포 페르소나 키. neo·yeongnyangi 원문은 .ts 라 여기서 가져오지 않는다(호출자가 persona 로 넘긴다).
const PERSONA_KEYS = Object.freeze({ yun: "yun", musung: "musung", hanbi: "hanbi", yeoni: "yeoni" });

// 7절 "보충" 말투를 마스터별 한 줄로 나눈 것.
const VOICE_NOTES = Object.freeze({
  neo: "네오는 사실을 돌려 말하지 않되 잘되길 바라는 마음이 보이게, 본문은 존댓말로.",
  yeoni: "연이는 따뜻하게, 정해진 운명처럼 말하지 않게.",
  hanbi: "서한비는 여유 있고 지혜로운 연애 고수로.",
  yun: "윤달은 가볍게 말하되 핵심을 놓치지 않게.",
  musung: "무성은 고요하고 사유하는 말투로, 친밀감·외모 표현 없이.",
});

const RULES = `[지킬 것]
1. 근거 묶음에 없는 사실을 만들지 않습니다. 날짜·별·살·숫자는 근거 묶음의 값만 씁니다.
   unknown 에 적힌 항목(예: 태어난 시간)에 기대는 말은 하지 않습니다.
2. 장마다 이 장에 배정된 근거 가운데 2개 이상을 이름과 값으로 짚고, 그것이 생활에서 어떤 모습으로 나타나는지 이어서 말합니다.
3. 첫 두 문장 안에 이 장 질문의 답을 분명하게 말합니다. 이어서 그렇게 본 근거, 이 사람의 성향이 생활에서 드러나는 모습, 오늘 할 수 있는 행동 순서로 씁니다. "그럴 수도 있고 아닐 수도 있다" 같은 양다리 답은 쓰지 않습니다. 약점을 말했으면 같은 장에서 도울 방법을 줍니다.
4. 읽는 사람이 "나를 알아보는구나" 하고 느끼도록, 누구에게나 맞는 말 대신 이 근거에서만 나오는 말을 합니다.
5. 장 제목은 주어진 질문 그대로이며 본문에 제목·목차·마크다운 기호를 쓰지 않습니다. 짧은 문단으로 나눕니다.
6. 같은 문장과 같은 근거 설명을 다른 장에서 되풀이하지 않습니다. [앞 부분 요지]에 있는 내용은 한 줄로만 잇습니다.
7. derived 의 값(예: 유형)은 이미 정해진 결과입니다. 바꾸거나 다른 유형을 제안하지 않습니다.
8. lifeHistory 가 있으면 좋았던 해·힘들었던 해를 예시와 행동 조언에만 씁니다. 계산 결과를 그것에 맞춰 바꾸지 않습니다.

[하지 않는 것]
- 불행을 단정하는 예언("반드시 헤어진다", "크게 다친다").
- 건강·임신·수명·법률·투자에 대한 확정 판단. 물으면 살필 방향만 말합니다.
- 특정인·집단 비방, 외모 평가, 겁을 줘서 결제·추가 구매를 권하는 말.
- "참고용입니다", "정확하지 않을 수 있습니다" 같은 면책·유보 문장, 글자 수 언급.
- 운명이 정해져 바꿀 수 없다는 말. 흐름을 말하고 선택은 사람에게 둡니다.`;

// 상대 생일을 함께 받는 상품에만 붙는다. 둘째 줄은 worker/lib/consultation-answer-contract.js 의 관계 안전 문장과 같은 뜻이다.
const PAIR_RULES = `[두 사람 상담에서 지킬 것]
- 상대의 속마음을 사실처럼 단정하지 않습니다. 두 사람의 구조에서 보이는 끌림과 속도로 답하되, 판정은 분명하게 말합니다.
- 폭력·협박·통제·스토킹이 보이는 관계에서는 화해나 재회 방법보다 질문자의 안전을 지키는 행동을 먼저 말합니다. 차단했거나 거절한 상대에게 연락하거나 찾아가라고 권하지 않습니다.`;

const FOLLOWUP_RULES = `아래 질문에 [근거 묶음]과 [이미 한 상담 요약] 범위에서 답합니다.
근거로 답할 수 없는 부분은 "이 상담이 본 근거로는 여기까지 보입니다"라고 한 문장으로 말한 뒤, 근거로 볼 수 있는 쪽을 이어서 답합니다.
새 계산·새 유형·새 날짜를 만들지 않습니다. 4~6문단.`;

export const CONCEPT_FOLLOWUP_QUESTION_MAX = 1200;

/** 마스터 페르소나 원문. 원문을 가져올 수 없는 마스터(neo·yeongnyangi)와 모르는 이름은 빈 문자열. */
export function conceptPersona(master) {
  const key = PERSONA_KEYS[master];
  return key ? expertPersonaText(key, "ko") : "";
}

/** 7절 "보충" 가운데 그 마스터의 한 줄. 없으면 빈 문자열. */
export function conceptVoiceNote(master) {
  return VOICE_NOTES[master] || "";
}

/** 공통 규칙(두 사람 상품은 관계 규칙 포함) + 말투. persona 를 주지 않으면 상품 마스터의 레포 원문을 쓴다. */
export function buildConceptSystemPrompt({ product, masterName, persona } = {}) {
  const master = product?.master;
  const voice = typeof persona === "string" ? persona.trim() : conceptPersona(master);
  const note = conceptVoiceNote(master);
  const tone = [voice, note && `보충: ${note}`].filter(Boolean).join("\n");
  return [
    `당신은 「${masterName}」입니다. 아래 [근거 묶음]만 보고 한 사람에게 직접 상담합니다.`,
    RULES,
    ...(product?.inputs?.includes("partner") ? [PAIR_RULES] : []),
    `[말투]\n${tone}`,
  ].join("\n\n");
}

const pickByIds = (rows, ids) => (Array.isArray(rows) ? rows.filter((row) => ids.has(row?.id)) : []);

/** 그 장에 배정된 근거만 남긴 묶음. unknown·lifeHistory 는 그대로 전한다(지어내기 방지 규칙이 기대는 값). */
export function conceptChapterEvidence(evidence, chapter) {
  const ids = new Set(chapter?.evidence || []);
  return {
    schema: evidence?.schema,
    product: evidence?.product,
    facts: pickByIds(evidence?.facts, ids),
    derived: pickByIds(evidence?.derived, ids),
    timing: pickByIds(evidence?.timing, ids),
    unknown: Array.isArray(evidence?.unknown) ? evidence.unknown : [],
    lifeHistory: evidence?.lifeHistory ?? null,
  };
}

/**
 * 서술 엔진 task.prompt 로 넘길 [이번 장] 블록.
 * 분량·앞 장 요지·JSON 출력 지시는 서술 엔진이 붙이므로 여기 넣지 않는다(paid-narrative-delivery.js:253).
 * budget 은 그 이유로 쓰지 않는다(호출부 모양을 맞추려고 받는다).
 */
export function buildConceptChapterTask({ product, chapter, chapterTitle, budget, evidence } = {}) {
  void product; void budget;
  return [
    "[이번 장]",
    `질문(제목): ${chapterTitle}`,
    `이 장의 목적: ${chapter.purpose}`,
    `이 장의 근거: ${(chapter.evidence || []).join(", ")}`,
    "",
    "[근거 묶음]",
    JSON.stringify(conceptChapterEvidence(evidence, chapter)),
  ].join("\n");
}

/** 후속 질문 프롬프트. 공통 규칙·말투 뒤에 7절 후속 지시, 저장된 근거 묶음, 상담 요약을 붙인다. */
export function buildConceptFollowupPrompt({ product, masterName, persona, evidence, summary, question } = {}) {
  const asked = String(question ?? "").replace(/\s+/g, " ").trim().slice(0, CONCEPT_FOLLOWUP_QUESTION_MAX);
  return [
    buildConceptSystemPrompt({ product, masterName, persona }),
    `${FOLLOWUP_RULES}\n질문: ${asked}`,
    `[근거 묶음]\n${JSON.stringify(evidence ?? null)}`,
    `[이미 한 상담 요약]\n${String(summary ?? "").trim()}`,
  ].join("\n\n");
}
