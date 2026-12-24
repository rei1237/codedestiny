// 그릇이 차는 시기 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/money-bowl.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 timing(세운·대운)과 기준일뿐이다. 이미 지난 해는 내지 않는다. 금액·수익률은 말하지 않는다.
import { SAJU_LIFE_GROUPS, upcomingSajuLife } from "../evidence/saju-life.js";

export const WEALTH_WINDOWS_RULE = "wealthWindows";
export const WEALTH_WINDOWS_VERSION = 1;

// 재성이나 식상이 들어오는 운을 본다. 세운만 해당하면 "보통", 그 해의 대운도 해당하면 "강".
const WANTED = Object.freeze([SAJU_LIFE_GROUPS.wealth, SAJU_LIFE_GROUPS.output]);
const hitsOf = (row) => [
  WANTED.includes(row?.stemGroup) ? `천간 ${row.stemTenGod}(${row.stemGroup})` : "",
  WANTED.includes(row?.branchGroup) ? `지지 ${row.branchTenGod}(${row.branchGroup})` : "",
].filter(Boolean);

/**
 * @param {{ timing: Array<{ id: string, value: unknown }>, input: { targetDate?: string } }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function wealthWindowsRule({ timing = [], input = {} } = {}) {
  const ahead = upcomingSajuLife(timing, input?.targetDate);
  if (!ahead) throw Object.assign(new Error("wealth-windows: 세운이나 기준일이 없다"), { code: "CONCEPT_RULE_INPUT" });

  const luck = ahead.cycles.map((cycle) => ({ cycle, hits: hitsOf(cycle) })).filter((row) => row.hits.length);
  const years = ahead.years.map((row) => {
    const hits = hitsOf(row);
    if (!hits.length) return null;
    const behind = luck.find(({ cycle }) => cycle.pillar === row.luck);
    return {
      year: row.year, pillar: row.pillar, strength: behind ? "강" : "보통",
      basis: `세운 ${row.pillar}: ${hits.join(", ")}${behind ? ` / 대운 ${behind.cycle.pillar}: ${behind.hits.join(", ")}` : ""}`,
    };
  }).filter(Boolean);
  const span = ahead.years.length ? `${ahead.years[0].year}~${ahead.years[ahead.years.length - 1].year}년` : "앞으로 볼 수 있는 해";

  return {
    id: WEALTH_WINDOWS_RULE,
    version: WEALTH_WINDOWS_VERSION,
    value: {
      years,
      luck: luck.map(({ cycle, hits }) => ({ pillar: cycle.pillar, startYear: cycle.startYear, endYear: cycle.endYear, basis: hits.join(", ") })),
      summary: years.length
        ? `${span} 가운데 그릇이 차는 해: ${years.map((row) => `${row.year}년(${row.strength})`).join(", ")}`
        : `${span} 사이에는 재성·식상이 들어오는 해가 없다`,
      ...(ahead.hasCycles ? {} : { note: "대운을 알 수 없어 세운만으로 봤다" }),
    },
    from: ["yearFlow", "luckCycle"].filter((id) => timing.some((row) => row?.id === id)),
  };
}
