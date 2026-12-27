// 귀인이 들어오는 해 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/noble-and-foe.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 귀인 글자는 근거 묶음의 nobleStars, 필요한 기운은 nobleType 과 같은 판독 함수로 읽는다. 이미 지난 해는 내지 않는다.
import { SAJU_LIFE_GROUPS, upcomingSajuLife } from "../evidence/saju-life.js";
import { nobleStarsOf, readNobleNeed } from "./noble-type.js";

export const NOBLE_WINDOWS_RULE = "nobleWindows";
export const NOBLE_WINDOWS_VERSION = 1;

/**
 * 세운의 지지가 천을귀인 글자이거나, 천간과 지지가 모두 나에게 필요한 기운이면 귀인이 들어오는 해다.
 * 천을귀인 해에 필요한 기운이 겹치거나, 그때의 대운 지지가 천을귀인 글자면 "강", 아니면 "보통".
 * @param {{ facts: object[], timing: Array<{ id: string, value: unknown }>, input: { targetDate?: string } }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function nobleWindowsRule({ facts = [], timing = [], input = {} } = {}) {
  const { letters } = nobleStarsOf(facts);
  const need = readNobleNeed(facts).need.map((kind) => SAJU_LIFE_GROUPS[kind]);
  const ahead = upcomingSajuLife(timing, input?.targetDate);
  if (!ahead) throw Object.assign(new Error("noble-windows: 세운이나 기준일이 없다"), { code: "CONCEPT_RULE_INPUT" });
  const noble = (row) => letters.includes([...String(row.pillar)][1]);
  const wanted = (group) => need.includes(group);
  const luck = ahead.cycles.filter(noble);

  const years = ahead.years.filter((row) => noble(row) || (wanted(row.stemGroup) && wanted(row.branchGroup))).map((row) => {
    const cycle = luck.find((item) => item.pillar === row.luck);
    const branch = [...row.pillar][1];
    return {
      year: row.year, pillar: row.pillar, strength: cycle || (noble(row) && wanted(row.branchGroup)) ? "강" : "보통",
      basis: `세운 ${row.pillar}: ${[
        ...(noble(row) ? [`지지 ${branch} 천을귀인`] : []),
        ...(wanted(row.stemGroup) ? [`천간 ${row.stemTenGod}(${row.stemGroup})`] : []),
        ...(wanted(row.branchGroup) ? [`지지 ${row.branchTenGod}(${row.branchGroup})`] : []),
      ].join(", ")}${cycle ? ` / 대운 ${cycle.pillar}: 지지 ${[...cycle.pillar][1]} 천을귀인` : ""}`,
    };
  });
  const span = ahead.years.length ? `${ahead.years[0].year}~${ahead.years[ahead.years.length - 1].year}년` : "앞으로 볼 수 있는 해";

  return {
    id: NOBLE_WINDOWS_RULE,
    version: NOBLE_WINDOWS_VERSION,
    value: {
      letters: letters.join("·"),
      need: need.join("·"),
      years,
      luck: luck.map(({ pillar, startYear, endYear }) => ({ pillar, startYear, endYear, basis: `대운 지지 ${[...pillar][1]} 천을귀인` })),
      summary: years.length
        ? `${span} 가운데 귀인이 들어오는 해: ${years.map((row) => `${row.year}년(${row.strength})`).join(", ")}`
        : `${span} 사이에는 귀인 글자가 지지로 오는 해가 없다`,
      ...(ahead.hasCycles ? {} : { note: "대운이 시작되는 나이를 알 수 없어 세운만으로 봤다" }),
    },
    from: ["nobleStars", ...["yearFlow", "luckCycle"].filter((id) => timing.some((row) => row?.id === id))],
  };
}
