// 티어가 오르는 해(판매를 마친 상품)와 성과가 나는 해 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/saju-tier.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 필요한 기운은 티어 규칙과 같은 판독 함수로 구하고, 시기는 근거 묶음의 세운·대운과 기준일로 본다. 이미 지난 해는 내지 않는다.
import { SAJU_LIFE_GROUPS, upcomingSajuLife } from "../evidence/saju-life.js";
import { readSajuTier } from "./saju-tier.js";

export const TIER_WINDOWS_RULE = "tierWindows";
export const TIER_WINDOWS_VERSION = 1;

/**
 * 세운의 지지에 필요한 기운이 오면 오르는 해다. 그 해의 천간이나 대운 지지도 같은 편이면 "강", 아니면 "보통".
 * @param {{ facts: object[], timing: Array<{ id: string, value: unknown }>, input: { targetDate?: string } }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function tierWindowsRule(args = {}) {
  return windowsRule(args, { id: TIER_WINDOWS_RULE, version: TIER_WINDOWS_VERSION, name: "티어가 오르는 해" });
}

/** 성공으로 가는 길 상담의 "성과가 나는 해". 계산은 같고 부르는 이름만 다르다. */
export const SUCCESS_WINDOWS_RULE = "successWindows";
export const SUCCESS_WINDOWS_VERSION = 1;
export function successWindowsRule(args = {}) {
  return windowsRule(args, { id: SUCCESS_WINDOWS_RULE, version: SUCCESS_WINDOWS_VERSION, name: "성과가 나는 해" });
}

function windowsRule({ facts = [], timing = [], input = {} }, { id, version, name }) {
  const need = readSajuTier(facts).need.map((kind) => SAJU_LIFE_GROUPS[kind]);
  const ahead = upcomingSajuLife(timing, input?.targetDate);
  if (!ahead) throw Object.assign(new Error("tier-windows: 세운이나 기준일이 없다"), { code: "CONCEPT_RULE_INPUT" });
  const wanted = (group) => need.includes(group);

  const years = ahead.years.filter((row) => wanted(row.branchGroup)).map((row) => {
    const cycle = ahead.cycles.find((item) => item.pillar === row.luck && wanted(item.branchGroup));
    return {
      year: row.year, pillar: row.pillar, strength: wanted(row.stemGroup) || cycle ? "강" : "보통",
      basis: `세운 ${row.pillar}: ${[
        ...(wanted(row.stemGroup) ? [`천간 ${row.stemTenGod}(${row.stemGroup})`] : []), `지지 ${row.branchTenGod}(${row.branchGroup})`,
      ].join(", ")}${cycle ? ` / 대운 ${cycle.pillar}: 지지 ${cycle.branchTenGod}(${cycle.branchGroup})` : ""}`,
    };
  });
  const span = ahead.years.length ? `${ahead.years[0].year}~${ahead.years[ahead.years.length - 1].year}년` : "앞으로 볼 수 있는 해";

  return {
    id,
    version,
    value: {
      need: need.join("·"),
      years,
      summary: years.length
        ? `${span} 가운데 ${name}: ${years.map((row) => `${row.year}년(${row.strength})`).join(", ")}`
        : `${span} 사이에는 필요한 기운이 지지로 오는 해가 없다`,
      ...(ahead.hasCycles ? {} : { note: "대운이 시작되는 나이를 알 수 없어 세운만으로 봤다" }),
    },
    from: ["luckPath", ...["yearFlow", "luckCycle"].filter((key) => timing.some((row) => row?.id === key))],
  };
}
