// 매력 아홉 유형 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/nine-charm.md 3절. 🔴 명리 검수 전 초안이다 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 facts 뿐이다(명식 네 기둥, 도화·홍염). 현재 시각·난수·네트워크를 쓰지 않는다.
import { STEM_KO, BRANCH_KO, STEM_EL, BRANCH_EL, ELEMENTS, EL_KO, relationOf, mainHidden } from "../../../../lib/saju/natal-core/tables.mjs";

export const CHARM_TAIL_RULE = "charmTail";
export const CHARM_TAIL_VERSION = 1;

// 동점이면 이 순서가 앞선 유형이 이긴다.
export const CHARM_TAIL_TYPES = Object.freeze([
  { id: "dohwa", name: "눈길 꼬리", basis: "도화" },
  { id: "hongyeom", name: "홀림 꼬리", basis: "홍염" },
  { id: "output", name: "말맛 꼬리", basis: "식상" },
  { id: "wealth", name: "센스 꼬리", basis: "재성" },
  { id: "officer", name: "기품 꼬리", basis: "관성" },
  { id: "parent", name: "깊이 꼬리", basis: "인성" },
  { id: "self", name: "당당 꼬리", basis: "비겁" },
  { id: "focus", name: "한결 꼬리", basis: "오행 편중" },
  { id: "balance", name: "어울림 꼬리", basis: "오행 균형" },
]);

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
 * @param {{ facts: Array<{ id: string, value: unknown, detail?: object }> }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function charmTailRule({ facts = [] } = {}) {
  const fact = (id) => facts.find((row) => row?.id === id);
  const pillars = PILLAR_IDS.map((id) => [id, parsePillar(fact(id)?.value)]).filter(([, pillar]) => pillar);
  const day = pillars.find(([id]) => id === "dayPillar")?.[1];
  if (!day || pillars.length < 3) throw Object.assign(new Error("charm-tail: 명식 기둥이 모자라다"), { code: "CONCEPT_RULE_INPUT" });
  const dayEl = STEM_EL[day.stem];

  // 십성군 점수: 일간을 뺀 천간 1점, 지지 본기 1점, 월지는 2점.
  const group = { self: 0, output: 0, wealth: 0, officer: 0, parent: 0 };
  const element = Object.fromEntries(ELEMENTS.map((el) => [el, 0]));
  for (const [id, pillar] of pillars) {
    element[STEM_EL[pillar.stem]] += 1;
    element[BRANCH_EL[pillar.branch]] += 1;
    if (id !== "dayPillar") group[relationOf(dayEl, STEM_EL[pillar.stem])] += 1;
    group[relationOf(dayEl, STEM_EL[mainHidden(pillar.branch)])] += id === "monthPillar" ? 2 : 1;
  }

  // 도화: 있는 자리마다 2점, 일지·월지면 1점 더. 홍염: 있으면 3점, 일지면 1점 더.
  const found = (id) => (Array.isArray(fact(id)?.detail?.found) ? fact(id).detail.found : []);
  const dohwa = found("dohwa").reduce((sum, hit) => sum + 2 + (["일지", "월지"].includes(hit.pillar) ? 1 : 0), 0);
  const hongyeomHits = found("hongyeom");
  const hongyeom = hongyeomHits.length ? 3 + (hongyeomHits.some((hit) => hit.pillar === "일지") ? 1 : 0) : 0;

  // 편중: 한 오행이 4글자 이상이면 그 글자 수 − 1. 균형: 다섯 오행이 모두 있고 가장 많은 것이 3글자 이하면 3점.
  const counts = Object.values(element);
  const top = Math.max(...counts);
  const focus = top >= 4 ? top - 1 : 0;
  const balance = counts.every((count) => count > 0) && top <= 3 ? 3 : 0;

  const scores = { dohwa, hongyeom, ...group, focus, balance };
  const ranked = CHARM_TAIL_TYPES.map((type, order) => ({ ...type, score: scores[type.id], order }))
    .sort((a, b) => b.score - a.score || a.order - b.order);
  const [main, second] = ranked;
  const sub = second.score > 0 ? second : null;
  const topElement = ELEMENTS.find((el) => element[el] === top);
  const why = (type) => {
    if (type.id === "focus") return `오행 ${EL_KO[topElement]}이 ${top}글자`;
    if (type.id === "balance") return "다섯 오행이 고르게 있음";
    return `${type.basis} ${type.score}점`;
  };

  return {
    id: CHARM_TAIL_RULE,
    version: CHARM_TAIL_VERSION,
    value: {
      main: main.name, mainBasis: why(main),
      sub: sub ? sub.name : "없음", subBasis: sub ? why(sub) : "",
    },
    from: ["dayPillar", "monthPillar", "yearPillar", "hourPillar", "dohwa", "hongyeom"].filter((id) => fact(id)),
    scores,
  };
}
