// 귀인과 악연 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/noble-and-foe.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 facts 뿐이다. 필요한 기운과 넘치는 기운은 사주 티어와 같은 저울(scoreSajuTier)로 읽는다.
// 🔴 띠·생일·직업으로 사람을 가르지 않는다. 돕는 사람도 지치게 하는 사람도 행동 유형으로만 말한다.
import { STEM_EL, mainHidden, relationOf } from "../../../../lib/saju/natal-core/tables.mjs";
import { SAJU_LIFE_GROUPS as GROUP } from "../evidence/saju-life.js";
import { readSajuPillars, scoreSajuTier } from "./saju-tier.js";

export const NOBLE_TYPE_RULE = "nobleType";
export const NOBLE_TYPE_VERSION = 1;

// 돕는 사람: 필요한 기운 두 묶음 가운데 명식에 더 많이 보이는 쪽. 같으면 월지에 있는 쪽, 일지에 있는 쪽, 나를 낳아 주는 인성 순서로 고른다.
export const HELPERS = Object.freeze({
  self: { name: "옆에서 같이 뛰는 사람", line: "같은 목표를 두고 함께 움직이며 무거운 일을 나눠 든다" },
  output: { name: "내 이야기를 끌어내는 사람", line: "끝까지 듣고 나서 한번 해 보라고 판을 깔아 준다" },
  wealth: { name: "기회를 눈앞에 놓아 주는 사람", line: "위로보다 일감과 자리, 구체적인 제안을 들고 온다" },
  officer: { name: "기준을 세워 주는 사람", line: "기한과 역할을 분명히 정해 주고 틀린 것을 제때 짚어 준다" },
  parent: { name: "먼저 알려 주는 사람", line: "묻기 전에 아는 것을 나눠 주고 서툴러도 기다려 준다" },
});
// 지치게 하는 사람: 필요하지 않은 묶음 가운데 명식에 가장 많은 쪽.
export const FOES = Object.freeze({
  self: { name: "네 것 내 것을 흐리는 사람", line: "친하다는 이유로 시간과 돈의 경계를 넘고 자꾸 견준다" },
  output: { name: "끝없이 챙겨 주길 바라는 사람", line: "들어 주고 해결해 줄수록 바라는 것이 늘어난다" },
  wealth: { name: "만날 때마다 셈이 먼저인 사람", line: "안부보다 부탁이 앞서고 준 것과 받은 것을 따진다" },
  officer: { name: "재촉하고 평가하는 사람", line: "내 사정은 묻지 않고 기준부터 들이민다" },
  parent: { name: "대신 정해 주려는 사람", line: "걱정이라는 말로 내가 정할 일까지 가져간다" },
});
// 놓치는 버릇: 월지와 일지의 충이 먼저, 아니면 명식에 가장 많은 묶음.
export const MISSES = Object.freeze({
  clash: { name: "가까워질 만하면 자리를 옮기는 버릇", line: "도움이 닿기 직전에 연락과 자리를 바꿔 인연이 끊긴다" },
  self: { name: "혼자 해내려다 부탁할 때를 넘기는 버릇", line: "다 끝나고서야 힘들었다고 말해 도울 틈이 없다" },
  output: { name: "듣기보다 설명이 앞서는 버릇", line: "도와주려던 사람이 할 말을 잃고 물러난다" },
  wealth: { name: "호의를 빚으로 셈하는 버릇", line: "갚을 것부터 따져서 편하게 건넨 도움이 부담이 된다" },
  officer: { name: "폐가 될까 봐 사양하는 버릇", line: "괜찮다는 말이 먼저 나와 내민 손이 그냥 돌아간다" },
  parent: { name: "고맙다는 답을 미루는 버릇", line: "마음은 있어도 표현이 늦어 두 번째 도움이 이어지지 않는다" },
});
// 만나는 자리: 귀인이 가장 많이 모인 기둥(천을귀인 2점, 나머지 1점) → 돕는 기운이 있는 기둥. 같으면 나와 가까운 일·시·월·연 순서.
export const PLACES = Object.freeze({
  month: { name: "일하고 배우는 자리", line: "함께 일하는 사람, 선배, 같은 것을 배우는 모임" },
  day: { name: "날마다 오가는 가까운 자리", line: "배우자와 단짝, 이웃처럼 생활이 겹치는 사이" },
  hour: { name: "새로 시작하는 자리", line: "처음 나가는 모임, 새로 맡은 일, 나보다 어린 사람들 사이" },
  year: { name: "오래된 인연이 있는 자리", line: "집안 어른, 옛 친구, 예전에 다니던 곳에서 이어지는 소개" },
  outside: { name: "아직 가 보지 않은 낯선 자리", line: "늘 만나던 사람 밖에서, 소개나 여행으로 닿는 곳" },
});

const KINDS = Object.freeze(["output", "wealth", "officer", "parent", "self"]); // 개수가 같을 때 먼저 보는 순서(사주 티어와 같다)
const PILLAR_ORDER = Object.freeze(["day", "hour", "month", "year"]);
const PILLAR_KO = Object.freeze({ year: "연주", month: "월주", day: "일주", hour: "시주" });

/** 필요한 기운 두 묶음과 그 까닭. 시기 규칙(noble-windows.js)도 같은 값을 쓴다. */
export function readNobleNeed(facts = []) {
  const pillars = readSajuPillars(facts);
  const score = scoreSajuTier({ pillars, luck: [] });
  return { ...score, pillars, needText: `${score.need.map((kind) => GROUP[kind]).join("·")}${score.lean < 0 ? "(나를 돕는 기운)" : score.lean > 0 ? "(힘을 꺼내 쓰는 기운)" : "(가장 적은 기운)"}` };
}

export function nobleStarsOf(facts = []) {
  const detail = facts.find((row) => row?.id === "nobleStars")?.detail;
  if (!Array.isArray(detail?.letters) || !detail.letters.length) {
    throw Object.assign(new Error("noble: 귀인 신살 근거가 없다"), { code: "CONCEPT_RULE_INPUT" });
  }
  return { letters: detail.letters, found: Array.isArray(detail.found) ? detail.found : [] };
}

function placeOf({ found, helper, pillars }) {
  const weight = (name) => found.filter((row) => row.pillar === name).reduce((sum, row) => sum + (row.name === "천을귀인" ? 2 : 1), 0);
  const seat = [...PILLAR_ORDER].sort((a, b) => weight(b) - weight(a))[0];
  if (weight(seat)) {
    return { ...PLACES[seat], basis: found.filter((row) => row.pillar === seat).map((row) => `${row.seat} ${row.char} ${row.name}`).join(", ") };
  }
  const dayStem = pillars.find((row) => row.id === "dayPillar").stem;
  const holds = (row) => [...(row.id === "dayPillar" ? [] : [row.stem]), mainHidden(row.branch)].some((stem) => relationOf(STEM_EL[dayStem], STEM_EL[stem]) === helper);
  const pillar = PILLAR_ORDER.find((name) => pillars.some((row) => row.id === `${name}Pillar` && holds(row)));
  return pillar
    ? { ...PLACES[pillar], basis: `원국에 귀인 신살은 없고 ${GROUP[helper]}이 ${PILLAR_KO[pillar]}에 있다` }
    : { ...PLACES.outside, basis: `원국에 귀인 신살도 ${GROUP[helper]}도 없어 밖에서 들어온다` };
}

/**
 * @param {{ facts: Array<{ id: string, value: unknown, detail?: object }> }} args
 * @returns {{ id: string, version: number, value: object, from: string[] }}
 */
export function nobleTypeRule({ facts = [] } = {}) {
  const { group, need, needText, season, top, meet, pillars } = readNobleNeed(facts);
  const { found } = nobleStarsOf(facts);
  const day = pillars.find((row) => row.id === "dayPillar");
  const near = [season, relationOf(STEM_EL[day.stem], STEM_EL[mainHidden(day.branch)]), "parent"];
  const nearness = (kind) => (near.includes(kind) ? near.indexOf(kind) : near.length);
  const helper = [...need].sort((a, b) => group[b] - group[a] || nearness(a) - nearness(b))[0];
  const rest = KINDS.filter((kind) => !need.includes(kind));
  const most = Math.max(...rest.map((kind) => group[kind]));
  const foe = rest.includes(season) && group[season] === most ? season : rest.find((kind) => group[kind] === most);
  const clash = meet.bad.find((row) => row.core);

  return {
    id: NOBLE_TYPE_RULE,
    version: NOBLE_TYPE_VERSION,
    value: {
      label: HELPERS[helper].name,
      line: `나를 지치게 하는 쪽은 ${FOES[foe].name}이다`,
      helper: { ...HELPERS[helper], basis: `필요한 기운은 ${needText}이고, ${group[helper] ? `그 가운데 ${GROUP[helper]}이 명식에 ${group[helper]}개 있다` : `${GROUP[helper]}이 명식에 없어 곁의 사람이 채워 준다`}` },
      place: placeOf({ found, helper, pillars }),
      foe: { ...FOES[foe], basis: `이미 ${GROUP[foe]}이 ${group[foe]}개 있어 같은 기운을 가진 사람을 만나면 넘친다` },
      habit: clash ? { ...MISSES.clash, basis: clash.text } : { ...MISSES[top], basis: `${GROUP[top]} ${group[top]}개로 가장 많다` },
      meaning: "띠나 생일, 직업이 아니라 나를 대하는 행동으로 알아본다",
    },
    from: [...pillars.map((row) => row.id), "nobleStars"],
  };
}
