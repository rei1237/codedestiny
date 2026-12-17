import {
  HELP_BACKWARD,
  HELP_CONNECTIVE,
  counselSentences,
  helpKind,
  isActionSentence,
  isConcreteAction,
  isWeaknessSentence,
  unquoteHelp,
} from "../../lib/consultation/weakness-help.mjs";

/**
 * 2026-12-15 consultation-voice 2.1g: "단점이나 개선점을 언급한 이후 이런것을 하면 도움이 된다"(사용자 원문).
 * 프롬프트가 약점 → 도움 순서를 요청하고, 여기서는 모델이 잇지 않은 자리만 고친다. 결과를 거부하지 않는다(원칙 17).
 * 화면은 성향·흐름·조언(innerState·coreReading·topicAdvice)을 답 하나로, cautionPattern 을 다른 말풍선으로 보여 준다.
 * 그래서 답의 약점은 topicAdvice 가, 조심할 패턴은 cautionPattern 이 스스로 푼다. 판정은 채점기 규칙 6·영냥이 보강과 같은
 * lib/consultation/weakness-help.mjs 다.
 */
const PARAGRAPH_BREAK = "\n\n";
const PROSE_FIELDS = ["openingLine", "innerState", "coreReading", "topicAdvice", "cautionPattern", "luckyAction"];
const ANSWER_FIELDS = ["innerState", "coreReading", "topicAdvice"];

/** 주제마다 오늘 바로 할 수 있는 처방. advice·caution 은 '…하면' 꼴이라 말투에 맞는 맺음을 붙이고, signal 은 폴백 본문의 확인 신호다. */
export const GUARDIAN_TOPIC_HELP = Object.freeze({
  daily: Object.freeze({
    advice: "하루를 시작하기 전에 오늘 하지 않을 일 두 가지를 먼저 적어 두면",
    caution: "내일 걱정이 올라올 때 메모장에 적고 내일 볼 시각까지 정해 두면",
    signal: "저녁에 남은 일의 수보다 끝낸 일 하나가 먼저 떠오른다면 순서를 잘 잡고 있다는 신호예요.",
  }),
  love: Object.freeze({
    advice: "연락할 날과 시간을 미리 정해 두고 그때까지 내 일상을 먼저 챙기면",
    caution: "답이 늦는 날에는 휴대폰을 다른 방에 두고 밀린 내 일 하나를 먼저 끝내면",
    signal: "답을 기다리는 동안에도 내 하루가 멈추지 않는다면 두 사람의 속도가 맞아 가고 있다는 신호예요.",
  }),
  money_work: Object.freeze({
    advice: "한 주에 한 번 들어온 돈과 끝낸 일을 같은 줄에 적어 보면",
    caution: "급하게 결제하고 싶은 날에는 하루를 묵히고 사려는 이유를 한 줄로 적으면",
    signal: "한 주가 지났을 때 돈이 된 일과 그렇지 않은 일이 나뉘어 보인다면 힘을 맞는 곳에 쓰고 있다는 신호예요.",
  }),
  relationship: Object.freeze({
    advice: "부탁을 받으면 바로 답하지 않고 내일까지 알려 주겠다고 말하면",
    caution: "말투 하나가 마음에 걸린 날에는 그 말을 그대로 적고 다른 뜻을 두 가지 더 적어 보면",
    signal: "한 번 거절했는데도 사이가 그대로라면 경계를 알맞게 세웠다는 신호예요.",
  }),
  mind: Object.freeze({
    advice: "잠들기 한 시간 전에 알림을 끄고 오늘 마음에 남은 일을 한 줄로 적으면",
    caution: "감정이 커진 날에는 결정을 내일로 넘기고 물을 한 잔 마신 뒤 10분만 걸으면",
    signal: "같은 걱정이 떠올라도 하던 일로 돌아오는 시간이 짧아진다면 회복이 시작됐다는 신호예요.",
  }),
  decision: Object.freeze({
    advice: "두 선택지 앞에 되돌리는 데 드는 시간과 돈을 숫자로 적어 보면",
    caution: "결정을 넘기고 싶은 날에는 확인할 조건 하나와 답을 낼 날짜를 함께 적어 두면",
    signal: "조건을 적은 뒤에도 같은 쪽에 마음이 간다면 그 선택이 지금의 나에게 맞다는 신호예요.",
  }),
});
export const guardianTopicHelp = (topic) => GUARDIAN_TOPIC_HELP[topic] || GUARDIAN_TOPIC_HELP.daily;

/** 결과 본문이 실제로 쓰는 말투에 맞춘 맺음. 연이·네오 모두 모델 답의 문장 끝을 세어 정한다. */
function helpEnding(result) {
  const text = PROSE_FIELDS.map((field) => String(result?.[field] || "")).join("\n");
  const formal = (text.match(/니다(?=[.!?\n]|$)/gu) || []).length;
  const polite = (text.match(/[요죠](?=[.!?\n]|$)/gu) || []).length;
  if (!formal && !polite) return "돼";
  return formal > polite ? "됩니다" : "돼요";
}

const cellsOf = (paragraphs) => paragraphs.flatMap((paragraph, p) => counselSentences(paragraph)
  .map((part, s) => ({ at: `${p}/${s}`, text: part.text.trim() })).filter((cell) => cell.text));
const answersAt = (cells, index) => {
  const kind = helpKind(cells[index].text);
  return kind === "help" || (kind === "lead" && cells.slice(index + 1, index + 3).some((next) => isActionSentence(next.text) || helpKind(next.text) === "help"));
};

// 도입("그 순간에는 이렇게 하면 도움이 됩니다.")이 이미 때를 말하므로 행동 문장 머리의 같은 때 말은 뗀다.
// 2026-12-18 2-6c 실호출: "그 순간에는 이렇게 하면 도움이 됩니다. 이러한 순간이 오면 즉시 생각을 멈추고…"
const MOMENT_CLAUSE = /^(?:이러한|이런|그러한|그런)\s*(?:순간|때|날)(?:이|가)?\s*(?:오면|찾아오면|되면|생기면)\s*,?\s*(?=[가-힣])/u;

/** 첫 약점 뒤에 도움 문장이 없으면, 이미 쓴 행동 앞에 짧은 도입을 놓는다. 행동도 없으면 주제 처방 한 문장을 붙인다. */
function joinHelp(text, { lead, help, ending }) {
  const paragraphs = String(text).split(PARAGRAPH_BREAK);
  const cells = cellsOf(paragraphs);
  const weak = cells.findIndex((cell) => isWeaknessSentence(cell.text));
  if (cells.some((_cell, index) => index >= weak && answersAt(cells, index))) return text;
  const rest = cells.slice(weak + 1).filter((cell) => !HELP_BACKWARD.test(cell.text));
  const action = rest.find((cell) => isConcreteAction(cell.text)) || rest.find((cell) => isActionSentence(cell.text));
  // 행동 없이 "이렇게 하면 도움이 돼요"로 끝난 짧은 도입은 빈말이라 새 처방에 자리를 내준다.
  const dangling = new Set(cells.filter((cell, index) => cell.text.length <= 30 && helpKind(cell.text) === "lead" && !answersAt(cells, index)).map((cell) => cell.at));
  const joined = paragraphs.map((paragraph, p) => counselSentences(paragraph).map((part, s) => {
    const at = `${p}/${s}`;
    if (dangling.has(at)) return "";
    return at === action?.at ? `${lead} 도움이 ${ending}. ${part.text.trim().replace(HELP_CONNECTIVE, "").replace(MOMENT_CLAUSE, "")}${part.sep}` : part.text + part.sep;
  }).join("").trim()).filter(Boolean);
  if (!action) joined.push(`${joined.pop() || ""} ${help} 도움이 ${ending}.`.trim());
  return joined.join(PARAGRAPH_BREAK);
}

/** 짚은 약점을 도움 행동으로 잇는다. 이미 이어진 결과는 그대로 돌려준다(여러 번 걸어도 같다). 한국어 결과에만 쓴다. */
export function supplementGuardianHelp(result = {}, { topic } = {}) {
  const ending = helpEnding(result);
  const help = guardianTopicHelp(topic);
  const value = { ...result };
  for (const field of PROSE_FIELDS) if (typeof value[field] === "string") value[field] = unquoteHelp(value[field], ending);
  const weak = (field) => cellsOf(String(value[field] || "").split(PARAGRAPH_BREAK)).some((cell) => isWeaknessSentence(cell.text));
  if (value.topicAdvice && ANSWER_FIELDS.some(weak)) value.topicAdvice = joinHelp(value.topicAdvice, { lead: "이럴 때는 이렇게 하면", help: help.advice, ending });
  if (value.cautionPattern) value.cautionPattern = joinHelp(value.cautionPattern, { lead: "그 순간에는 이렇게 하면", help: help.caution, ending });
  return { value, changed: PROSE_FIELDS.filter((field) => value[field] !== result[field]) };
}
