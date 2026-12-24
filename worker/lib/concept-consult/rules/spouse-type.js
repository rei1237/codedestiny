// 배우자 유형 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/marriage-secret.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 facts 뿐이다(배우자 자리 = 일지). 현재 시각·난수·네트워크를 쓰지 않는다.
import { SAJU_LIFE_GROUPS } from "../evidence/saju-life.js";

export const SPOUSE_TYPE_RULE = "spouseType";
export const SPOUSE_TYPE_VERSION = 1;

// 일지 본기가 일간에게 어떤 십성군인가로 주 유형을 정한다.
export const SPOUSE_TYPES = Object.freeze([
  { group: SAJU_LIFE_GROUPS.self, name: "친구 같은 사람" },
  { group: SAJU_LIFE_GROUPS.output, name: "표현이 많은 사람" },
  { group: SAJU_LIFE_GROUPS.wealth, name: "생활력이 있는 사람" },
  { group: SAJU_LIFE_GROUPS.officer, name: "기준이 분명한 사람" },
  { group: SAJU_LIFE_GROUPS.parent, name: "돌봐 주는 사람" },
]);
// 원국의 다른 지지가 일지를 충하면 붙는 부 유형.
export const SPOUSE_SUB_TYPE = "거리 두는 사람";

/**
 * @param {{ facts: Array<{ id: string, value: unknown, detail?: object }> }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function spouseTypeRule({ facts = [] } = {}) {
  const seat = facts.find((row) => row?.id === "spouseSeat")?.detail;
  const type = SPOUSE_TYPES.find((row) => row.group === seat?.group);
  if (!type) throw Object.assign(new Error("spouse-type: 배우자 자리(일지) 근거가 없다"), { code: "CONCEPT_RULE_INPUT" });
  const clash = Array.isArray(seat.clash) ? seat.clash : [];

  return {
    id: SPOUSE_TYPE_RULE,
    version: SPOUSE_TYPE_VERSION,
    value: {
      main: type.name, mainBasis: `일지 ${seat.branch}의 본기 ${seat.mainStem}이 ${seat.tenGod}(${seat.group})`,
      sub: clash.length ? SPOUSE_SUB_TYPE : "없음", subBasis: clash.length ? `원국의 ${clash.join("·")}가 일지를 충` : "",
    },
    from: ["spouseSeat"],
  };
}
