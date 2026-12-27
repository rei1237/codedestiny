// 컨셉 상담 사주 근거 — 귀인 신살과 귀인 글자. 순수 함수만 둔다(LLM·네트워크·현재 시각 없음).
// 정의서: docs/plans/concept-consult/03-products/noble-and-foe.md 2절.
// 판정은 정본(lib/saju/natal-core/shinsal computeShinsal)이 하고 여기서는 읽기만 한다. 조견표를 베끼지 않으려고
// 천을귀인 글자도 정본에 열두 지지를 물어 얻는다. 표가 비어 있는 문곡귀인·관귀학관은 다루지 않는다.
import { computeShinsal, normalizeShinsalChart } from "../../../../lib/saju/natal-core/shinsal/index.mjs";
import { STEM_KO, BRANCH_KO, STEM_ORDER, BRANCH_ORDER } from "../../../../lib/saju/natal-core/tables.mjs";

export const CONCEPT_SAJU_NOBLE_FIELDS = Object.freeze(["nobleStars"]);

// 적은 순서가 보여 주는 순서다.
const NOBLES = Object.freeze({
  cheoneul: { name: "천을귀인", plain: "어려울 때 도움의 손길이 닿는 자리" },
  cheondeok: { name: "천덕귀인", plain: "큰 탈을 비켜 가게 돕는 자리" },
  woldeok: { name: "월덕귀인", plain: "너그러움으로 사람을 얻는 자리" },
  taegeuk: { name: "태극귀인", plain: "한 가지를 깊게 파서 인정받는 자리" },
  munchang: { name: "문창귀인", plain: "글과 배움으로 사람을 만나는 자리" },
  hakdang: { name: "학당귀인", plain: "배우는 곳에서 인연이 자라는 자리" },
  cheonju: { name: "천주귀인", plain: "함께 먹고 챙기며 가까워지는 자리" },
});
const SEATS = Object.freeze({ year: "연", month: "월", day: "일", hour: "시" });
const TWELVE = Object.freeze(BRANCH_ORDER.map((branch, index) => ({ scope: "wolwoon", ganji: `${STEM_ORDER[index % 10]}${branch}` })));

/**
 * @param {{ pillars: object, timeKnown?: boolean }} args
 * @returns {{ facts: object[] }} 명식을 읽을 수 없으면 빈 묶음.
 */
export function buildSajuNobleEvidence({ pillars, timeKnown = true } = {}) {
  const natal = { pillars: { ...(pillars || {}), hour: timeKnown ? pillars?.hour : null }, timeUnknown: !timeKnown };
  if (!normalizeShinsalChart(natal).valid) return { facts: [] };
  const result = computeShinsal({ ...natal, luckRows: TWELVE }, { twelveBasis: "both" });
  if (!result.valid) return { facts: [] };

  const letters = [...new Set(result.hits.filter((hit) => hit.ruleId === "cheoneul" && hit.luckIndex !== undefined).map((hit) => hit.char))]
    .sort((a, b) => BRANCH_ORDER.indexOf(a) - BRANCH_ORDER.indexOf(b)).map((char) => BRANCH_KO[char]);
  const found = Object.entries(NOBLES).flatMap(([ruleId, { name, plain }]) => Object.keys(SEATS).flatMap((pillar) => result.hits
    .filter((hit) => hit.ruleId === ruleId && hit.luckIndex === undefined && hit.pillar === pillar)
    .map((hit) => ({
      name, pillar, seat: `${SEATS[pillar]}${hit.position === "stem" ? "간" : "지"}`,
      char: hit.position === "stem" ? STEM_KO[hit.char] : BRANCH_KO[hit.char], plain,
    }))));

  return {
    facts: [{
      id: "nobleStars", label: "귀인 신살",
      value: `${found.length ? found.map((row) => `${row.seat} ${row.char} ${row.name}`).join(", ") : "원국에는 없음"} · 천을귀인 글자 ${letters.join("·")}`,
      plain: `${found.length ? `원국의 귀인은 ${found.map((row) => `${row.name}(${row.plain})`).filter((text, index, all) => all.indexOf(text) === index).join(", ")}입니다.` : "태어난 여덟 글자에는 귀인 신살이 없습니다."} ${letters.join("·")}의 해가 오면 천을귀인이 들어옵니다.`,
      source: "saju.shinsal", detail: { letters, found },
    }],
  };
}
