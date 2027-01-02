// 운명 서사 — 서사 생성기(LLM)가 한 턴에 내는 출력의 계약과 정규화. 설계: docs/context/destiny-story.md 12.4.
// 이용자가 보낸 말(자유 입력 포함)을 읽고 생성기가 ① 그 말에 대한 판정 ② 다음 장면 본문 ③ 다음 선택지 3개를 낸다.
// 🔴 형식이 어긋난 출력은 거부하지 않고 고쳐 쓴다(결과가 안 나오는 것이 최악). 본문이 비었을 때만 실패로 돌려 호출부가 다시 요청한다.
import { DESTINY_STAT_KEYS } from "../profile/compile.mjs";
import { STORY_STANCES, STORY_INTENSITY, normalizeJudgment } from "./play.mjs";

export const STORY_TURN_LIMITS = Object.freeze({ narration: 2400, choiceLabel: 60, choices: 3, userMessage: 300 });

/** Gemini responseSchema 로 넘길 모양(callGeminiText 의 responseSchema 인자). */
export const STORY_TURN_RESPONSE_SCHEMA = Object.freeze({
  type: "object",
  properties: {
    judgment: {
      type: "object",
      properties: {
        stat: { type: "string", enum: [...DESTINY_STAT_KEYS] },
        stance: { type: "string", enum: [...STORY_STANCES] },
        intensity: { type: "integer", minimum: STORY_INTENSITY.min, maximum: STORY_INTENSITY.max },
      },
      required: ["stat", "stance", "intensity"],
    },
    narration: { type: "string" },
    choices: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          stat: { type: "string", enum: [...DESTINY_STAT_KEYS] },
          stance: { type: "string", enum: [...STORY_STANCES] },
          intensity: { type: "integer", minimum: STORY_INTENSITY.min, maximum: STORY_INTENSITY.max },
        },
        required: ["label", "stat", "stance", "intensity"],
      },
    },
  },
  required: ["judgment", "narration", "choices"],
});

/** 팩에 그림 목록이 있으면 scene(그림 키)을 더한 스키마를 돌려준다. 없으면 기본 스키마 그대로다. */
export function storyTurnResponseSchema(sceneTags = []) {
  if (!sceneTags.length) return STORY_TURN_RESPONSE_SCHEMA;
  const { judgment, narration, choices } = STORY_TURN_RESPONSE_SCHEMA.properties;
  return {
    type: "object",
    properties: { judgment, narration, scene: { type: "string", enum: [...sceneTags] }, choices },
    required: ["judgment", "narration", "scene", "choices"],
  };
}

const clipText = (value, max) => {
  const text = typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
  return text.length > max ? text.slice(0, max).trimEnd() : text;
};

// 모델이 문단을 나누지 않고 한 덩어리로 낼 때만 문장 경계에서 나눈다(거부 대신 결정적 교정). 따옴표 안에서는 끊지 않는다.
const PARAGRAPH_TARGET = 140;
export function splitNarrationParagraphs(text) {
  if (text.includes("\n") || text.length <= PARAGRAPH_TARGET * 2) return text;
  const sentences = text.split(/(?<=[.!?…]["”’']?)\s+/);
  const paragraphs = [];
  let current = "";
  let open = false;
  for (const sentence of sentences) {
    current = current ? `${current} ${sentence}` : sentence;
    const straight = (sentence.match(/"/g) || []).length;
    if (straight % 2) open = !open;
    if (/[“]/.test(sentence) && !/[”]/.test(sentence)) open = true;
    else if (/[”]/.test(sentence) && !/[“]/.test(sentence)) open = false;
    if (!open && current.length >= PARAGRAPH_TARGET) { paragraphs.push(current); current = ""; }
  }
  if (current) paragraphs.push(current);
  return paragraphs.join("\n\n");
}

/** 이용자가 보낸 자유 입력. 길이만 자르고 내용은 바꾸지 않는다. 비면 null. */
export const clipUserMessage = (value) => clipText(value, STORY_TURN_LIMITS.userMessage) || null;

/**
 * @param raw 생성기 출력(JSON 파싱 뒤)
 * @param state 현재 상태(createStoryState / applyStoryTurn 결과)
 * @param options.pickedChoice 이용자가 선택지를 눌렀다면 그 선택지(서버가 보관한 판정이 생성기 판정보다 우선한다)
 * @param options.lastTurn 마지막 턴이면 선택지를 비운다
 * @param options.sceneTags 팩의 그림 키 목록. 목록에 없는 값·빠진 값은 null 로 고쳐 쓴다(그림 없이 본문만 나간다)
 */
export function normalizeTurnOutput(raw, state, { pickedChoice = null, lastTurn = false, sceneTags = [] } = {}) {
  const narration = splitNarrationParagraphs(clipText(raw?.narration, STORY_TURN_LIMITS.narration));
  if (!narration) return { ok: false, code: "EMPTY_NARRATION" };
  const judgment = normalizeJudgment(pickedChoice || raw?.judgment, state);
  const choices = [];
  if (!lastTurn) {
    for (const item of Array.isArray(raw?.choices) ? raw.choices : []) {
      const label = clipText(item?.label, STORY_TURN_LIMITS.choiceLabel).replace(/\n+/g, " ");
      if (!label || choices.some((choice) => choice.label === label)) continue;
      choices.push({ label, ...normalizeJudgment(item, state) });
      if (choices.length === STORY_TURN_LIMITS.choices) break;
    }
  }
  // 선택지가 모자라도 자유 입력으로 이어 갈 수 있으므로 실패로 보지 않는다.
  const scene = typeof raw?.scene === "string" && sceneTags.includes(raw.scene.trim()) ? raw.scene.trim() : null;
  return { ok: true, narration, judgment, choices, scene };
}
