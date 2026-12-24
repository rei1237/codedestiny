// 결혼을 서두르면 안 되는 해 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/marriage-secret.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 timing(세운)과 기준일뿐이다. 이미 지난 해는 내지 않는다. 이별·파혼을 단정하지 않는다.
import { upcomingSajuLife } from "../evidence/saju-life.js";

export const MARRIAGE_CAUTION_YEARS_RULE = "marriageCautionYears";
export const MARRIAGE_CAUTION_YEARS_VERSION = 1;

// 세운 지지가 배우자 자리(일지)를 충하거나 형하는 해.
const SEAT = "일지";

/**
 * @param {{ timing: Array<{ id: string, value: unknown }>, input: { targetDate?: string } }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function marriageCautionYearsRule({ timing = [], input = {} } = {}) {
  const ahead = upcomingSajuLife(timing, input?.targetDate);
  if (!ahead) throw Object.assign(new Error("marriage-caution-years: 세운이나 기준일이 없다"), { code: "CONCEPT_RULE_INPUT" });

  const years = ahead.years.map((row) => {
    const kinds = [(row.clash || []).includes(SEAT) ? "충" : "", (row.punish || []).includes(SEAT) ? "형" : ""].filter(Boolean);
    return kinds.length ? { year: row.year, pillar: row.pillar, kind: kinds.join("·"), basis: `세운 ${row.pillar}: 지지가 ${SEAT}를 ${kinds.join("·")}` } : null;
  }).filter(Boolean);
  const span = ahead.years.length ? `${ahead.years[0].year}~${ahead.years[ahead.years.length - 1].year}년` : "앞으로 볼 수 있는 해";

  return {
    id: MARRIAGE_CAUTION_YEARS_RULE,
    version: MARRIAGE_CAUTION_YEARS_VERSION,
    value: {
      years,
      summary: years.length
        ? `${span} 가운데 서두르면 안 되는 해: ${years.map((row) => `${row.year}년(${row.kind})`).join(", ")}`
        : `${span} 사이에는 일지를 충하거나 형하는 해가 없다`,
    },
    from: ["yearFlow"],
  };
}
