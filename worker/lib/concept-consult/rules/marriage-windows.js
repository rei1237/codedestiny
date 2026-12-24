// 인연이 들어오는 시기 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/marriage-secret.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 timing(세운·대운)·배우자 별·성별·기준일뿐이다. 이미 지난 해는 내지 않는다. 확률·"반드시"는 말하지 않는다.
import { SAJU_LIFE_GROUPS, upcomingSajuLife } from "../evidence/saju-life.js";

export const MARRIAGE_WINDOWS_RULE = "marriageWindows";
export const MARRIAGE_WINDOWS_VERSION = 1;

// ① 운의 천간이나 지지가 배우자 별(남성 재성, 여성 관성)과 같은 오행 ② 운의 지지가 일지와 합(육합·반합·삼합).
// 세운이 둘 다면 "강", 하나면 "보통". 대운은 같은 조건으로 배경 구간만 적는다.
const SEAT = "일지";
const STAR_BY_GENDER = Object.freeze({ male: SAJU_LIFE_GROUPS.wealth, female: SAJU_LIFE_GROUPS.officer });

function reasonsOf(row, star) {
  const starHits = star ? [
    row?.stemGroup === star ? `천간 ${row.stemTenGod}` : "",
    row?.branchGroup === star ? `지지 ${row.branchTenGod}` : "",
  ].filter(Boolean) : [];
  const combine = (Array.isArray(row?.combine) ? row.combine : []).find((item) => item?.with === SEAT);
  return [
    starHits.length ? `배우자 별 ${star}(${starHits.join(", ")})` : "",
    combine ? `지지가 ${SEAT}와 ${combine.kind}` : "",
  ].filter(Boolean);
}

/**
 * @param {{ facts: Array<{ id: string, detail?: object }>, timing: Array<{ id: string, value: unknown }>, input: { targetDate?: string, gender?: string } }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function marriageWindowsRule({ facts = [], timing = [], input = {} } = {}) {
  const ahead = upcomingSajuLife(timing, input?.targetDate);
  if (!ahead) throw Object.assign(new Error("marriage-windows: 세운이나 기준일이 없다"), { code: "CONCEPT_RULE_INPUT" });
  const starFact = facts.find((row) => row?.id === "spouseStar");
  const star = starFact?.detail?.group || STAR_BY_GENDER[String(input?.gender || "").toLowerCase()] || null;

  const years = ahead.years.map((row) => {
    const reasons = reasonsOf(row, star);
    return reasons.length ? { year: row.year, pillar: row.pillar, strength: reasons.length >= 2 ? "강" : "보통", basis: `세운 ${row.pillar}: ${reasons.join(" + ")}` } : null;
  }).filter(Boolean);
  const luck = ahead.cycles.map((cycle) => ({ cycle, reasons: reasonsOf(cycle, star) })).filter((row) => row.reasons.length)
    .map(({ cycle, reasons }) => ({ pillar: cycle.pillar, startYear: cycle.startYear, endYear: cycle.endYear, basis: reasons.join(" + ") }));
  const span = ahead.years.length ? `${ahead.years[0].year}~${ahead.years[ahead.years.length - 1].year}년` : "앞으로 볼 수 있는 해";

  return {
    id: MARRIAGE_WINDOWS_RULE,
    version: MARRIAGE_WINDOWS_VERSION,
    value: {
      years,
      luck,
      summary: years.length
        ? `${span} 가운데 인연이 들어오는 해: ${years.map((row) => `${row.year}년(${row.strength})`).join(", ")}`
        : `${span} 사이에는 배우자 별이 들어오거나 일지와 합하는 해가 없다`,
      ...(star ? {} : { note: "성별을 알 수 없어 일지와 합하는 해만 봤다" }),
    },
    from: ["yearFlow", "luckCycle"].filter((id) => timing.some((row) => row?.id === id)).concat(starFact ? ["spouseStar"] : []),
  };
}
