// 이집트 신탁 근거(수호신·고민·뽑은 카드 세 장). 정의서: docs/plans/concept-consult/03-products/egypt-oracle.md 2·3절.
// 순수 함수만 둔다(현재 시각·난수·네트워크 없음). 카드는 사용자가 뽑은 것만 받는다 — 서버가 대신 뽑거나 바꾸지 않는다.
import { solarBirthDate } from "../../birth-solar-date.js";
import {
  EGYPT_DECK_SOURCE, EGYPT_LEANS, EGYPT_POSITIONS, egyptCard, egyptGuardianForMonth, egyptPosition,
} from "../../../../lib/concept-consult/egypt-deck.mjs";

export const CONCEPT_EGYPT_FIELDS = Object.freeze(["guardianDeity", "question", "cardPast", "cardPresent", "cardFuture"]);
// 고민은 근거 묶음에 이만큼만 싣는다.
export const EGYPT_QUESTION_MAX = 200;
export const EGYPT_QUESTION_MIN = 2;

const textOf = (value) => (typeof value === "string" ? value.trim() : "");
// reason: 어느 입력이 틀렸는지(birthDate·question·cards_count·position·unknown_card·duplicate_card).
const invalid = (message, reason) => Object.assign(new Error(message), { code: "CONCEPT_INPUT_INVALID", status: 400, reason });

/** 뽑은 카드 세 장을 검증해 자리 순서(지나온 무게 → 지금의 저울 → 앞의 문)로 돌려준다. 카드는 바꾸지 않는다. */
export function normalizeEgyptDraw(cards) {
  if (!Array.isArray(cards) || cards.length !== EGYPT_POSITIONS.length) throw invalid("카드 세 장을 자리마다 한 장씩 뽑아 주세요.", "cards_count");
  const drawn = new Map();
  for (const card of cards) {
    const position = textOf(card?.position);
    const id = textOf(card?.id);
    if (!egyptPosition(position) || drawn.has(position)) throw invalid("카드 자리를 확인해 주세요.", "position");
    if (!egyptCard(id)) throw invalid("뽑은 카드를 확인해 주세요.", "unknown_card");
    if ([...drawn.values()].includes(id)) throw invalid("같은 카드를 두 번 뽑을 수 없어요.", "duplicate_card");
    drawn.set(position, id);
  }
  return EGYPT_POSITIONS.map((position) => ({ position: position.id, id: drawn.get(position.id) }));
}

/** 고객이 적은 고민을 한 줄로 정리하고 길이를 자른다(제어 문자·줄바꿈은 빈칸 하나로). */
export function cleanEgyptQuestion(question) {
  const flat = textOf(question).replace(/[\p{Cc}\u200b\ufeff]+/gu, " ").replace(/\s+/g, " ").trim();
  const chars = [...flat];
  return { text: chars.slice(0, EGYPT_QUESTION_MAX).join("").trim(), truncated: chars.length > EGYPT_QUESTION_MAX };
}

// 양력은 실제로 있는 날짜인지, 음력은 달·날 범위만 본다(음력 → 양력 변환은 solarBirthDate 가 한다).
function birthMonth(input) {
  const birthDate = textOf(input?.birthDate);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) throw invalid("생년월일을 확인해 주세요.", "birthDate");
  const [year, month, day] = match.slice(1).map(Number);
  const lunar = /^lunar/.test(textOf(input?.calendarType).toLowerCase());
  const real = new Date(Date.UTC(year, month - 1, day));
  const exists = lunar ? month >= 1 && month <= 12 && day >= 1 && day <= 30 : real.getUTCMonth() === month - 1 && real.getUTCDate() === day;
  if (!exists) throw invalid("생년월일을 확인해 주세요.", "birthDate");
  const solarDate = solarBirthDate({ birthDate, calendarType: input?.calendarType, isLeapMonth: input?.isLeapMonth });
  return { solarDate, month: Number(solarDate.slice(5, 7)) };
}

/**
 * @param {{ input: { birthDate: string, calendarType?: string, isLeapMonth?: boolean, targetDate?: string, question?: string, cards?: Array<{position:string,id:string}> }, preview?: boolean }} args
 * preview: 맛보기(생일만 받은 상태). 수호신만 내고 고민·카드는 unknown 에 적는다. 본 상담은 고민·카드가 틀리면 던진다.
 * @returns {{ engine: "egypt", source: string, facts: object[], timing: object[], unknown: string[] }} finalizeConceptEvidence 의 parts 한 칸.
 */
export function buildEgyptEvidence({ input, preview = false } = {}) {
  const { solarDate, month } = birthMonth(input);
  const guardian = egyptGuardianForMonth(month);
  if (!guardian) throw invalid("생년월일을 확인해 주세요.", "birthDate");
  const part = { engine: "egypt", source: EGYPT_DECK_SOURCE, facts: [], timing: [], unknown: [] };
  part.facts.push({
    id: "guardianDeity", label: "수호신", value: guardian.name, plain: `${guardian.role}. ${guardian.meaning}.`,
    source: "egypt.guardian", detail: { deityId: guardian.id, role: guardian.role, month, solarDate },
  });
  if (preview) {
    part.unknown.push(...CONCEPT_EGYPT_FIELDS.filter((id) => id !== "guardianDeity"));
    return part;
  }

  const question = cleanEgyptQuestion(input?.question);
  if ([...question.text].length < EGYPT_QUESTION_MIN) throw invalid("고민을 한두 문장으로 적어 주세요.", "question");
  part.facts.push({
    id: "question", label: "고민", value: question.text, source: "input.question",
    detail: { userText: true, truncated: question.truncated },
  });

  for (const drawn of normalizeEgyptDraw(input?.cards)) {
    const position = egyptPosition(drawn.position);
    const card = egyptCard(drawn.id);
    part.facts.push({
      id: position.evidenceId, label: position.name, value: card.name, plain: `${card.role}. ${card.meaning}.`,
      source: `egypt.draw.${position.id}`,
      detail: { position: position.id, cardId: card.id, role: card.role, lean: card.lean, leanLabel: EGYPT_LEANS[card.lean] },
    });
  }
  return part;
}
