// 사주 티어 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/saju-tier.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 근거 묶음의 facts 뿐이다(명식 기둥, 평생 대운). 기준일을 읽지 않으므로 같은 생일은 언제 보아도 같은 티어다.
// 티어는 사람의 가치가 아니라 명식의 힘이 한곳에 모이는 정도다. 비율(상위 몇 %)은 내지 않는다.
import {
  STEM_KO, BRANCH_KO, STEM_EL, BRANCH_EL, EL_KO, relationOf, mainHidden, BRANCH_LIUHE, BRANCH_CHUNG, SAMHAP,
} from "../../../../lib/saju/natal-core/tables.mjs";
import { SAJU_LIFE_GROUPS as GROUP } from "../evidence/saju-life.js";

export const SAJU_TIER_RULE = "sajuTier";
export const SAJU_TIER_VERSION = 1;

// 네 칸(각 0~4점)의 합 0~16점을 다섯 단계로 나눈다. full 은 네 기둥, noTime 은 시간을 모르는 세 기둥의 경계다.
export const SAJU_TIERS = Object.freeze([
  { name: "SS 티어", full: 13, noTime: 12, line: "힘이 한 방향으로 잘 모여 있어 하던 일을 키울수록 커진다" },
  { name: "S 티어", full: 12, noTime: 11, line: "힘이 대체로 모여 있고 쓸 자리도 분명하다" },
  { name: "A 티어", full: 11, noTime: 10, line: "힘은 충분하고, 모을 자리 하나를 정하면 바로 오른다" },
  { name: "B 티어", full: 9, noTime: 8, line: "힘이 두세 갈래로 나뉘어 있어 순서를 정할수록 오른다" },
  { name: "C 티어", full: 0, noTime: 0, line: "힘이 아직 흩어져 있어 한곳에 모으는 만큼 가장 크게 오른다" },
]);

// 무기: 원국에 가장 많은 십성군. 개수가 같으면 월지의 십성군이 먼저다.
export const TIER_WEAPONS = Object.freeze({
  self: { name: "밀고 나가는 힘", line: "내 기준이 뚜렷하고, 겨룰 상대가 생길수록 힘이 난다" },
  output: { name: "만들어 보여 주는 힘", line: "생각을 말과 결과물로 바꾸는 속도가 빠르다" },
  wealth: { name: "기회를 쥐는 힘", line: "사람과 돈이 어디로 움직이는지 먼저 알아보고 챙긴다" },
  officer: { name: "맡은 자리를 지키는 힘", line: "약속과 책임을 감당해 믿음을 쌓는다" },
  parent: { name: "배워서 쌓는 힘", line: "이해하고 준비해서 깊이를 만든다" },
});
// 버릇: 넘치는 십성군 → 월지와 일지의 충 → 비어 있는 십성군 순서로 먼저 맞는 것 하나.
export const TIER_HABITS = Object.freeze({
  over: {
    self: { name: "혼자 다 떠안는 버릇", line: "나눠 맡기면 될 일까지 직접 쥐고 있다가 지친다" },
    output: { name: "벌여 놓고 마무리를 미루는 버릇", line: "새로 시작하는 재미가 커서 끝내는 힘이 모자란다" },
    wealth: { name: "기회를 다 잡으려는 버릇", line: "여러 갈래를 한꺼번에 쫓다가 하나도 크게 만들지 못한다" },
    officer: { name: "눈치 보느라 내 몫을 미루는 버릇", line: "해야 할 일을 먼저 하느라 하고 싶은 일이 뒤로 밀린다" },
    parent: { name: "준비만 하다 시작이 늦는 버릇", line: "더 알고 나서 하려다가 때를 넘긴다" },
  },
  clash: { name: "자리 잡을 만하면 판을 바꾸는 버릇", line: "쌓이기 직전에 방향을 틀어 다시 처음부터 시작한다" },
  empty: {
    self: { name: "도움을 청하지 않고 버티는 버릇", line: "내 편을 만들어 두지 않아 힘든 일을 혼자 넘긴다" },
    output: { name: "생각을 속에만 담아 두는 버릇", line: "보여 주지 않아서 실력만큼 알아봐 주지 않는다" },
    wealth: { name: "수고한 만큼 챙기지 않는 버릇", line: "일은 다 해 놓고 값과 몫을 말하지 않는다" },
    officer: { name: "기한과 약속을 느슨하게 두는 버릇", line: "정해 둔 틀이 없어 좋은 흐름이 오래가지 않는다" },
    parent: { name: "확인하지 않고 바로 뛰어드는 버릇", line: "준비 없이 움직여 같은 일을 두 번 하게 된다" },
  },
  even: { name: "잘되던 방식만 되풀이하는 버릇", line: "두루 갖춘 만큼 익숙한 길에 오래 머문다" },
});

const KINDS = Object.freeze(["output", "wealth", "officer", "parent", "self"]); // 개수가 같을 때 먼저 보는 순서
const SUPPORT = Object.freeze(["self", "parent"]);
const SPEND = Object.freeze(["output", "wealth", "officer"]);
const PILLAR_IDS = Object.freeze(["yearPillar", "monthPillar", "dayPillar", "hourPillar"]);
const PLACE = Object.freeze({ yearPillar: "연지", monthPillar: "월지", dayPillar: "일지", hourPillar: "시지" });
const PART_MAX = 4;
const invert = (map) => Object.fromEntries(Object.entries(map).map(([han, ko]) => [ko, han]));
const STEM_OF = invert(STEM_KO);
const BRANCH_OF = invert(BRANCH_KO);
const clamp = (value) => Math.max(0, Math.min(PART_MAX, value));

// "경오"·"庚午" 둘 다 읽는다. 첫 글자는 천간, 둘째 글자는 지지다("신"은 자리로 구분한다).
function parsePillar(text) {
  const chars = [...String(text || "").trim()];
  if (chars.length < 2) return null;
  const stem = STEM_EL[chars[0]] ? chars[0] : STEM_OF[chars[0]];
  const branch = BRANCH_EL[chars[1]] ? chars[1] : BRANCH_OF[chars[1]];
  return stem && branch ? { stem, branch } : null;
}

const least = (kinds, group) => [...kinds].sort((a, b) => group[a] - group[b] || KINDS.indexOf(a) - KINDS.indexOf(b)).slice(0, 2);
const names = (kinds) => kinds.map((kind) => GROUP[kind]).join("·");

// 지지 두 글자의 만남: 충은 -1(월지와 일지면 -2), 육합·반합·삼합은 +1. 반합은 왕지를 낀 두 글자만 본다.
function meetings(branches) {
  const good = [];
  const bad = [];
  let score = 2;
  const triad = SAMHAP.find(({ members }) => members.every((member) => branches.some((row) => row.branch === member)))?.members || [];
  for (let i = 0; i < branches.length; i += 1) {
    for (let j = i + 1; j < branches.length; j += 1) {
      const [a, b] = [branches[i], branches[j]];
      const where = `${PLACE[a.id]} ${BRANCH_KO[a.branch]}·${PLACE[b.id]} ${BRANCH_KO[b.branch]}`;
      if (BRANCH_CHUNG[a.branch] === b.branch) {
        const core = a.id === "monthPillar" && b.id === "dayPillar";
        score -= core ? 2 : 1;
        bad.push({ core, text: `${where} 충` });
      } else if (BRANCH_LIUHE[a.branch]?.[0] === b.branch) {
        score += 1;
        good.push(`${where} 육합`);
      } else if (a.branch !== b.branch && !(triad.includes(a.branch) && triad.includes(b.branch))
        && SAMHAP.some(({ members }) => members.includes(a.branch) && members.includes(b.branch) && [a.branch, b.branch].includes(members[1]))) {
        score += 1;
        good.push(`${where} 반합`);
      }
    }
  }
  if (triad.length) {
    score += 2;
    good.push(`${triad.map((branch) => BRANCH_KO[branch]).join("·")} 삼합`);
  }
  return { score: clamp(score), good, bad, core: bad.some((row) => row.core) };
}

/**
 * 명식과 평생 대운을 점수로 읽는다. 티어 규칙과 시기 규칙(tier-windows.js)이 함께 쓴다.
 * @param {{ pillars: Array<{ id: string, stem: string, branch: string }>, luck: Array<{ stem: string, branch: string }> }} chart 연·월·일(·시) 순서.
 */
export function scoreSajuTier({ pillars, luck }) {
  const day = pillars.find((row) => row.id === "dayPillar");
  const month = pillars.find((row) => row.id === "monthPillar");
  const kindOf = (element) => relationOf(STEM_EL[day.stem], element);
  const branchKind = (branch) => kindOf(STEM_EL[mainHidden(branch)]);
  const season = branchKind(month.branch);
  const group = { self: 0, output: 0, wealth: 0, officer: 0, parent: 0 };
  const elements = new Set();
  for (const row of pillars) {
    elements.add(STEM_EL[row.stem]).add(BRANCH_EL[row.branch]);
    if (row !== day) group[kindOf(STEM_EL[row.stem])] += 1;
    group[branchKind(row.branch)] += 1;
  }

  // 돕는 쪽(비겁·인성)과 쓰는 쪽(식상·재성·관성)의 저울. 월지는 한 번 더 센다.
  const weighed = pillars.length * 2;
  const support = group.self + group.parent + (SUPPORT.includes(season) ? 1 : 0);
  const lean = support - weighed / 2;
  const need = lean < 0 ? ["self", "parent"] : lean > 0 ? least(SPEND, group) : least(KINDS, group);

  const most = Math.max(...Object.values(group));
  const top = group[season] === most ? season : KINDS.find((kind) => group[kind] === most);

  const meet = meetings(pillars);
  // 대운 여덟 칸 가운데 필요한 기운이 들어오는 칸: 지지 2점, 천간 1점(최대 24점).
  const helped = luck.filter((row) => need.includes(branchKind(row.branch)));
  const helpPoints = helped.length * 2 + luck.filter((row) => need.includes(kindOf(STEM_EL[row.stem]))).length;

  return {
    group, top, season, need, lean, support, weighed, meet, helped, elements,
    parts: {
      balance: elements.size - 1,
      lean: clamp(PART_MAX - Math.round(Math.abs(lean) * (PART_MAX / (weighed / 2)))),
      meet: meet.score,
      luck: clamp(Math.floor(helpPoints / 4)),
    },
  };
}

/** 근거 묶음의 facts 에서 명식 기둥만 읽는다. 귀인과 악연 규칙(noble-type.js)도 쓴다. */
export function readSajuPillars(facts = []) {
  const valueOf = (id) => facts.find((row) => row?.id === id)?.value;
  const pillars = PILLAR_IDS.map((id) => ({ id, ...parsePillar(valueOf(id)) })).filter((row) => row.stem);
  if (pillars.length < 3 || !["monthPillar", "dayPillar"].every((id) => pillars.some((row) => row.id === id))) {
    throw Object.assign(new Error("saju-tier: 명식 기둥이 모자라다"), { code: "CONCEPT_RULE_INPUT" });
  }
  return pillars;
}

/** 근거 묶음의 facts 에서 명식과 대운을 읽는다. 모자라면 CONCEPT_RULE_INPUT 으로 던진다. */
export function readSajuTier(facts = []) {
  const pillars = readSajuPillars(facts);
  const luck = String(facts.find((row) => row?.id === "luckPath")?.value || "").trim().split(/\s+/).map(parsePillar).filter(Boolean);
  if (!luck.length) throw Object.assign(new Error("saju-tier: 대운이 모자라다"), { code: "CONCEPT_RULE_INPUT" });
  return { ...scoreSajuTier({ pillars, luck }), pillars, luck };
}

export function tierOf(parts, timeKnown) {
  const total = parts.balance + parts.lean + parts.meet + parts.luck;
  return SAJU_TIERS.find((tier) => total >= (timeKnown ? tier.full : tier.noTime));
}

export function tierHabitOf({ group, top, meet }) {
  if (group[top] >= 4) return { ...TIER_HABITS.over[top], basis: `${GROUP[top]} ${group[top]}개로 한쪽에 몰렸다` };
  if (meet.core) return { ...TIER_HABITS.clash, basis: meet.bad.find((row) => row.core).text };
  const empty = KINDS.find((kind) => group[kind] === 0);
  if (empty) return { ...TIER_HABITS.empty[empty], basis: `${GROUP[empty]}이 원국의 천간과 지지 본기에 없다` };
  return { ...TIER_HABITS.even, basis: "다섯 묶음이 모두 보인다" };
}

/**
 * @param {{ facts: Array<{ id: string, value: unknown }> }} args
 * @returns {{ id: string, version: number, value: object, from: string[], counts: object }}
 */
export function sajuTierRule({ facts = [] } = {}) {
  const read = readSajuTier(facts);
  const { group, top, need, lean, support, weighed, meet, helped, elements, parts, pillars, luck } = read;
  const timeKnown = pillars.length === 4;
  const tier = tierOf(parts, timeKnown);
  const month = pillars.find((row) => row.id === "monthPillar");
  const lacking = Object.keys(EL_KO).filter((element) => !elements.has(element)).map((element) => EL_KO[element]);
  const part = (name, score, basis) => ({ name, score, max: PART_MAX, basis });

  return {
    id: SAJU_TIER_RULE,
    version: SAJU_TIER_VERSION,
    value: {
      type: tier.name,
      line: tier.line,
      parts: [
        part("오행의 균형", parts.balance, `다섯 오행 가운데 ${elements.size}가지가 보인다${lacking.length ? ` · 없는 오행 ${lacking.join("·")}` : ""}`),
        part("십성의 쏠림", parts.lean, `나를 돕는 쪽(비겁·인성) ${support} 대 내가 쓰는 쪽(식상·재성·관성) ${weighed - support} · 월지(${BRANCH_KO[month.branch]})는 두 번 셌다`),
        part("합과 충", parts.meet, [...meet.good, ...meet.bad.map((row) => row.text)].join(", ") || "지지끼리 합도 충도 없다"),
        part("대운의 도움", parts.luck, helped.length
          ? `대운 ${luck.length}칸 가운데 ${helped.length}칸의 지지에 필요한 기운이 온다(${helped.map((row) => `${STEM_KO[row.stem]}${BRANCH_KO[row.branch]}`).join(", ")})`
          : `대운 ${luck.length}칸의 지지에는 필요한 기운이 오지 않는다`),
      ],
      weapon: { ...TIER_WEAPONS[top], basis: `${GROUP[top]} ${group[top]}개로 가장 많다` },
      habit: tierHabitOf(read),
      need: `${names(need)}${lean < 0 ? "(나를 돕는 기운)" : lean > 0 ? "(힘을 꺼내 쓰는 기운)" : "(가장 적은 기운)"}`,
      meaning: "티어는 사람의 가치가 아니라 사주의 힘이 한곳에 모이는 정도다. 필요한 기운이 오는 해에 올라간다",
      ...(timeKnown ? {} : { note: "태어난 시간을 몰라 연·월·일 세 기둥으로 셌다" }),
    },
    from: [...pillars.map((row) => row.id), "luckPath"],
    counts: { ...group, ...parts },
  };
}
