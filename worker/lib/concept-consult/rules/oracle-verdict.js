// 신탁의 답 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/egypt-oracle.md 2절 (c). 🔴 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 facts 뿐이다(세 자리 카드의 기울기는 fact 의 detail.lean). 현재 시각·난수·네트워크를 쓰지 않는다.
import { EGYPT_LEANS } from "../../../../lib/concept-consult/egypt-deck.mjs";

export const ORACLE_VERDICT_RULE = "verdict";
export const ORACLE_VERDICT_VERSION = 1;

// 기울기 점수. 세 장의 합이 1 이상이면 간다, −1 이하면 지금은 멈춘다, 0이면 조건을 채우고 간다.
export const ORACLE_LEAN_SCORES = Object.freeze({ forward: 1, stay: 0, back: -1 });
export const ORACLE_VERDICTS = Object.freeze([
  { id: "go", name: "간다" },
  { id: "conditional", name: "조건을 채우고 간다" },
  { id: "hold", name: "지금은 멈춘다" },
]);

const CARD_FACTS = Object.freeze([["past", "cardPast"], ["scale", "cardPresent"], ["door", "cardFuture"]]);

/**
 * @param {{ facts: Array<{ id: string, value: unknown, detail?: { lean?: string } }> }} args
 * @returns {{ id: string, version: number, value: object, from: string[], scores: object }}
 */
export function oracleVerdictRule({ facts = [] } = {}) {
  const leans = CARD_FACTS.map(([key, id]) => [key, facts.find((row) => row?.id === id)?.detail?.lean]);
  if (leans.some(([, lean]) => !Object.hasOwn(ORACLE_LEAN_SCORES, lean ?? ""))) {
    throw Object.assign(new Error("oracle-verdict: 세 자리 카드의 기울기가 모자라다"), { code: "CONCEPT_RULE_INPUT" });
  }

  const scores = Object.fromEntries(leans.map(([key, lean]) => [key, ORACLE_LEAN_SCORES[lean]]));
  const sum = scores.past + scores.scale + scores.door;
  const verdict = ORACLE_VERDICTS[sum >= 1 ? 0 : sum <= -1 ? 2 : 1];
  const count = (lean) => leans.filter(([, own]) => own === lean).length;
  const label = Object.fromEntries(leans.map(([key, lean]) => [key, EGYPT_LEANS[lean]]));

  return {
    id: ORACLE_VERDICT_RULE,
    version: ORACLE_VERDICT_VERSION,
    value: {
      answer: verdict.name,
      past: label.past, scale: label.scale, door: label.door,
      basis: Object.keys(ORACLE_LEAN_SCORES).map((lean) => `${EGYPT_LEANS[lean]} ${count(lean)}장`).join(" · "),
    },
    from: CARD_FACTS.map(([, id]) => id),
    scores: { ...scores, sum },
  };
}
