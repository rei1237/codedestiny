// 돈을 지켜야 할 해 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/money-bowl.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 timing(세운)과 기준일뿐이다. 이미 지난 해는 내지 않는다. 금액·손실 크기는 말하지 않는다.
import { SAJU_LIFE_GROUPS, upcomingSajuLife } from "../evidence/saju-life.js";

export const WEALTH_CAUTION_YEARS_RULE = "wealthCautionYears";
export const WEALTH_CAUTION_YEARS_VERSION = 1;

// 세운이 재성을 극하는 비겁 오행이면서, 그 해 지지가 월지를 충하는 해.
const RIVAL = SAJU_LIFE_GROUPS.self;
const SEAT = "월지";

/**
 * @param {{ timing: Array<{ id: string, value: unknown }>, input: { targetDate?: string } }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function wealthCautionYearsRule({ timing = [], input = {} } = {}) {
  const ahead = upcomingSajuLife(timing, input?.targetDate);
  if (!ahead) throw Object.assign(new Error("wealth-caution-years: 세운이나 기준일이 없다"), { code: "CONCEPT_RULE_INPUT" });

  const years = ahead.years.filter((row) => [row.stemGroup, row.branchGroup].includes(RIVAL) && (row.clash || []).includes(SEAT)).map((row) => ({
    year: row.year, pillar: row.pillar,
    basis: `세운 ${row.pillar}: ${[row.stemGroup === RIVAL ? `천간 ${row.stemTenGod}` : "", row.branchGroup === RIVAL ? `지지 ${row.branchTenGod}` : ""].filter(Boolean).join(", ")}(${RIVAL}), 지지가 ${SEAT}를 충`,
  }));
  const span = ahead.years.length ? `${ahead.years[0].year}~${ahead.years[ahead.years.length - 1].year}년` : "앞으로 볼 수 있는 해";

  return {
    id: WEALTH_CAUTION_YEARS_RULE,
    version: WEALTH_CAUTION_YEARS_VERSION,
    value: {
      years,
      summary: years.length
        ? `${span} 가운데 지켜야 할 해: ${years.map((row) => `${row.year}년`).join(", ")}`
        : `${span} 사이에는 비겁이 들어오면서 월지를 충하는 해가 없다`,
    },
    from: ["yearFlow"],
  };
}
