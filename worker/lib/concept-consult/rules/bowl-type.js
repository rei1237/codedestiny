// 돈그릇 모양 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/money-bowl.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 facts 뿐이다(명식 네 기둥). 현재 시각·난수·네트워크를 쓰지 않는다.
import { STEM_KO, BRANCH_KO, STEM_EL, BRANCH_EL, relationOf, mainHidden } from "../../../../lib/saju/natal-core/tables.mjs";

export const BOWL_TYPE_RULE = "bowlType";
export const BOWL_TYPE_VERSION = 1;

// 위에서부터 먼저 맞는 것으로 정한다. 힘 = 비겁 + 인성 개수.
export const BOWL_TYPES = Object.freeze([
  { id: "wide", name: "넓은 그릇", line: "크게 벌고 크게 굴린다", when: "재성 3개 이상, 일간의 힘 3 이상", test: (c) => c.wealth >= 3 && c.strength >= 3 },
  { id: "overflow", name: "넘치는 그릇", line: "기회는 많은데 감당이 먼저다", when: "재성 3개 이상, 일간의 힘 2 이하", test: (c) => c.wealth >= 3 && c.strength <= 2 },
  { id: "spring", name: "샘이 있는 그릇", line: "재주가 돈으로 바뀐다", when: "식상 2개 이상, 재성 1개 이상", test: (c) => c.output >= 2 && c.wealth >= 1 },
  { id: "deep", name: "깊은 그릇", line: "천천히 쌓고 오래 지킨다", when: "재성 1~2개, 인성 2개 이상", test: (c) => c.wealth >= 1 && c.wealth <= 2 && c.parent >= 2 },
  { id: "empty", name: "때를 기다리는 그릇", line: "돈보다 일·사람이 먼저 오고, 대운에서 재성이 올 때 찬다", when: "재성 0개", test: (c) => c.wealth === 0 },
]);
// 어디에도 안 맞을 때의 기본 유형.
const FALLBACK = "deep";

const invert = (map) => Object.fromEntries(Object.entries(map).map(([han, ko]) => [ko, han]));
const STEM_OF = invert(STEM_KO);
const BRANCH_OF = invert(BRANCH_KO);
const PILLAR_IDS = Object.freeze(["yearPillar", "monthPillar", "dayPillar", "hourPillar"]);

// "경오"·"庚午" 둘 다 읽는다. 첫 글자는 천간, 둘째 글자는 지지다("신"은 자리로 구분한다).
function parsePillar(text) {
  const chars = [...String(text || "").trim()];
  if (chars.length < 2) return null;
  const stem = STEM_EL[chars[0]] ? chars[0] : STEM_OF[chars[0]];
  const branch = BRANCH_EL[chars[1]] ? chars[1] : BRANCH_OF[chars[1]];
  return stem && branch ? { stem, branch } : null;
}

/**
 * @param {{ facts: Array<{ id: string, value: unknown }> }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function bowlTypeRule({ facts = [] } = {}) {
  const fact = (id) => facts.find((row) => row?.id === id);
  const pillars = PILLAR_IDS.map((id) => [id, parsePillar(fact(id)?.value)]).filter(([, pillar]) => pillar);
  const day = pillars.find(([id]) => id === "dayPillar")?.[1];
  if (!day || pillars.length < 3) throw Object.assign(new Error("bowl-type: 명식 기둥이 모자라다"), { code: "CONCEPT_RULE_INPUT" });
  const dayEl = STEM_EL[day.stem];

  // 십성군 개수: 일간을 뺀 천간과 지지 본기를 한 글자씩 센다(가중치 없음).
  const group = { self: 0, output: 0, wealth: 0, officer: 0, parent: 0 };
  for (const [id, pillar] of pillars) {
    if (id !== "dayPillar") group[relationOf(dayEl, STEM_EL[pillar.stem])] += 1;
    group[relationOf(dayEl, STEM_EL[mainHidden(pillar.branch)])] += 1;
  }
  const counts = { wealth: group.wealth, output: group.output, self: group.self, parent: group.parent, strength: group.self + group.parent };
  const matched = BOWL_TYPES.find((type) => type.test(counts));
  const type = matched || BOWL_TYPES.find((row) => row.id === FALLBACK);

  return {
    id: BOWL_TYPE_RULE,
    version: BOWL_TYPE_VERSION,
    value: {
      type: type.name,
      line: type.line,
      basis: `재성 ${counts.wealth}개 · 식상 ${counts.output}개 · 일간의 힘 ${counts.strength}(비겁 ${counts.self} + 인성 ${counts.parent})`
        + `${fact("hourPillar") ? "" : " · 태어난 시간을 몰라 세 기둥으로 셌다"}`,
      when: matched ? matched.when : "맞는 조건이 없어 기본 유형으로 정했다",
    },
    from: PILLAR_IDS.filter((id) => fact(id)),
    counts,
  };
}
