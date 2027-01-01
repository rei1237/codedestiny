// 성공으로 가는 길 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/success-path.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 명식을 세는 방법은 saju-tier.js 의 판독 함수를 그대로 쓴다. 점수와 단계 이름은 여기서도, 손님에게도 내지 않는다.
// 능력은 인생 스킬 트리와 같은 순서(주력 → 이미 켜진 능력 → 잠긴 능력 → 여는 법)로 놓는다.
import { BRANCH_KO } from "../../../../lib/saju/natal-core/tables.mjs";
import { SAJU_LIFE_GROUPS as GROUP } from "../evidence/saju-life.js";
import { TIER_WEAPONS as SKILL, readSajuTier, tierHabitOf } from "./saju-tier.js";

export const SUCCESS_PATH_RULE = "successPath";
export const SUCCESS_PATH_VERSION = 1;

const KINDS = Object.freeze(["output", "wealth", "officer", "parent", "self"]);

// 주력 능력이 정하는 길: 이름, 핵심 행동, 맞는 분야(앞 두 개는 주력, 셋째는 받쳐 주는 능력에서 온다), 맞지 않는 자리.
export const SUCCESS_PATHS = Object.freeze({
  self: {
    type: "내 이름을 걸고 직접 이끄는 길", action: "내 이름으로 맡은 일을 끝까지 직접 이끌 때",
    fields: ["자영업·프리랜서처럼 내가 결정하는 일", "현장이나 팀을 앞에서 끄는 일"],
    avoid: ["작은 것도 결재를 기다려야 하는 자리", "누가 했는지 드러나지 않는 자리"],
  },
  output: {
    type: "만들어서 보여 주는 길", action: "생각을 결과물로 만들어 사람들에게 보여 줄 때",
    fields: ["글·영상·디자인·상품처럼 결과물이 남는 일", "강의·상담·발표처럼 말로 풀어 주는 일"],
    avoid: ["정해진 양식을 그대로 옮기기만 하는 자리", "만든 것을 보여 줄 기회가 없는 자리"],
  },
  wealth: {
    type: "사람과 기회를 이어 값으로 바꾸는 길", action: "필요한 사람에게 필요한 것을 이어 주고 값을 받을 때",
    fields: ["영업·유통·매장 운영처럼 손님을 직접 만나는 일", "상품 기획·마케팅처럼 수요를 읽는 일"],
    avoid: ["성과가 숫자로 드러나지 않는 자리", "바깥 사람을 만날 일이 없는 자리"],
  },
  officer: {
    type: "책임을 맡아 믿음을 쌓는 길", action: "맡은 자리의 기준을 지키며 책임을 넓혀 갈 때",
    fields: ["행정·운영·인사처럼 조직을 굴리는 일", "품질·안전·법무처럼 기준을 지키는 일"],
    avoid: ["역할과 기준이 날마다 바뀌는 자리", "약속을 가볍게 여기는 사람들과 일하는 자리"],
  },
  parent: {
    type: "한 분야를 깊이 파서 전문가가 되는 길", action: "한 분야를 오래 배우고 그 깊이로 인정받을 때",
    fields: ["자격이나 전문 기술이 필요한 일", "연구·교육·분석처럼 아는 것을 정리하는 일"],
    avoid: ["배울 틈 없이 당장 결과만 내야 하는 자리", "해도 실력이 쌓이지 않는 단순 반복 자리"],
  },
});

// 받쳐 주는 능력이 정하는 방식. 같은 주력이라도 이 능력에 따라 일하는 방법이 달라진다.
const METHOD = Object.freeze({
  self: { way: "혼자 정할 수 있는 몫을 먼저 확보하고", field: "작은 규모라도 직접 책임지고 끝내는 일" },
  output: { way: "완성 전에도 중간 결과를 자주 내놓으면서", field: "설명하고 표현하는 몫이 큰 일" },
  wealth: { way: "누구에게 얼마를 받을지 먼저 정해 놓고", field: "거래와 협상이 들어 있는 일" },
  officer: { way: "기한과 역할을 분명히 정해 놓고", field: "규칙과 일정이 또렷한 조직과 함께하는 일" },
  parent: { way: "필요한 공부와 준비를 앞에 두고", field: "배운 것을 바로 써먹는 전문 분야의 일" },
});

// 잠긴 능력을 여는 법. 인생 스킬 트리의 여는 법과 뜻이 같다(worker/lib/saju-section/paid-skill.src.js).
const UNLOCK = Object.freeze({
  self: "같은 목표를 가진 사람 한 명을 정해 매주 진행을 나눈다",
  output: "배운 것이나 만든 것을 일주일에 한 번 남에게 보여 준다",
  wealth: "한 달 수입과 지출을 적고, 내가 한 일의 값을 숫자로 말해 본다",
  officer: "작은 약속 하나를 정한 날에 끝내는 기록을 쌓는다",
  parent: "한 가지 주제를 정해 매일 같은 시간에 읽고 한 줄로 정리한다",
});

// 관록궁 주성이 가리키는 일하는 방식. 좋은 별·나쁜 별로 나누지 않고 어느 능력과 닿는지만 본다.
const CAREER_STARS = Object.freeze({
  자미: ["officer", "중심에서 책임을 맡는 방식"], 천기: ["parent", "궁리하고 계획을 짜는 방식"], 태양: ["officer", "앞에 나서 여러 사람을 돕는 방식"],
  무곡: ["wealth", "숫자와 성과로 끝을 내는 방식"], 천동: ["output", "사람을 편하게 하며 풀어 가는 방식"], 염정: ["self", "한 가지에 몰입해 승부하는 방식"],
  천부: ["wealth", "가진 것을 지키고 불리는 방식"], 태음: ["wealth", "꼼꼼히 살피며 차곡차곡 모으는 방식"], 탐랑: ["output", "재주와 매력으로 사람을 끄는 방식"],
  거문: ["output", "말과 분석으로 설득하는 방식"], 천상: ["officer", "중간에서 조율하고 정리하는 방식"], 천량: ["parent", "원칙을 세워 조언하는 방식"],
  칠살: ["self", "어려운 일을 혼자 뚫고 나가는 방식"], 파군: ["self", "낡은 것을 바꾸고 새로 여는 방식"],
});

/** 관록궁의 주성을 읽는다. 빈 궁이면 맞은편 궁의 주성을 빌려 본다. 시간을 몰라 명반이 없으면 null 이다. */
function careerOf(facts, held) {
  const detail = facts.find((row) => row?.id === "ziweiCareerStars")?.detail;
  if (!detail) return null;
  const own = Array.isArray(detail.main) ? detail.main : [];
  const rows = own.length ? own : detail.opposite?.main || [];
  const stars = rows.map((row) => row?.name).filter((name) => CAREER_STARS[name]);
  if (!stars.length) return null;
  const agree = stars.some((name) => held.includes(CAREER_STARS[name][0]));
  return {
    seat: own.length ? "관록궁" : `관록궁이 비어 맞은편 ${detail.opposite?.palace || "궁"}에서 빌려 봄`,
    stars: stars.join("·"),
    way: stars.map((name) => CAREER_STARS[name][1]).join(", "),
    meets: agree ? "사주가 고른 길과 같은 쪽을 가리킨다" : "사주가 고른 길에 더하면 좋은 다른 방식을 알려 준다",
  };
}

// 수가 같은 묶음이 있으면 "가장 많다"고 하지 않는다. 십성 분포와 어긋난 말이 본문에 나온다.
function mainBasis({ group, top, season }) {
  const tied = KINDS.filter((kind) => kind !== top && group[kind] === group[top]).map((kind) => GROUP[kind]);
  if (!tied.length) return `${GROUP[top]} ${group[top]}개로 가장 많다`;
  return `${GROUP[top]} ${group[top]}개로 ${tied.join("·")}과 수가 같${season === top ? "고, 태어난 달의 힘이라 앞세운다" : "아 함께 가장 많다"}`;
}

/**
 * @param {{ facts: Array<{ id: string, value: unknown, detail?: object }> }} args
 * @returns {{ id: string, version: number, value: object, from: string[], counts: object }}
 */
export function successPathRule({ facts = [] } = {}) {
  const read = readSajuTier(facts);
  const { group, top, season, need, pillars } = read;
  const timeKnown = pillars.length === 4;
  // 받쳐 주는 능력: 태어난 달(월지)의 힘을 먼저 보고, 그것이 주력이면 그다음으로 많은 능력, 하나도 없으면 먼저 키울 능력이다.
  const others = KINDS.filter((kind) => kind !== top && group[kind] > 0).sort((a, b) => group[b] - group[a] || KINDS.indexOf(a) - KINDS.indexOf(b));
  const second = season !== top ? season : others[0] || need.find((kind) => kind !== top) || KINDS.find((kind) => kind !== top);
  const path = SUCCESS_PATHS[top];
  const locked = KINDS.filter((kind) => group[kind] === 0);
  const month = pillars.find((row) => row.id === "monthPillar");
  const career = careerOf(facts, [top, second]);
  const skill = (kind) => ({ name: SKILL[kind].name, line: SKILL[kind].line });

  return {
    id: SUCCESS_PATH_RULE,
    version: SUCCESS_PATH_VERSION,
    value: {
      type: path.type,
      line: `${METHOD[second].way}, ${path.action} 성공에 가까워진다`,
      mainSkill: { ...skill(top), basis: mainBasis(read) },
      supportSkill: { ...skill(second), basis: second === season ? `태어난 달의 글자가 ${BRANCH_KO[month.branch]}, 곧 ${GROUP[second]}이다` : group[second] ? `${GROUP[second]} ${group[second]}개가 뒤를 받친다` : `${GROUP[second]}이 없어 먼저 키울 힘이다` },
      openSkills: others.filter((kind) => kind !== second).map((kind) => SKILL[kind].name),
      lockedSkills: locked.map((kind) => ({ ...skill(kind), basis: `${GROUP[kind]}이 원국의 천간과 지지 본기에 없다` })),
      growOrder: need.map((kind, at) => ({ order: at + 1, name: SKILL[kind].name, state: group[kind] ? "이미 켜져 있어 더 키울 힘" : "아직 잠겨 있어 새로 열 힘" })),
      // 연습은 할 일 장만 읽는다. 능력 설명에 붙여 두면 장마다 같은 연습을 권한다.
      practices: need.map((kind) => ({ name: SKILL[kind].name, practice: UNLOCK[kind] })),
      fits: [...path.fields, METHOD[second].field],
      avoids: [...path.avoid],
      habit: tierHabitOf(read),
      ...(career ? { career } : {}),
      ...(timeKnown ? {} : { note: "태어난 시간을 몰라 연·월·일 세 기둥으로 보았고, 자미두수는 쓰지 않았다" }),
    },
    from: [...pillars.map((row) => row.id), "luckPath", ...(career ? ["ziweiCareerStars"] : [])],
    counts: { ...group },
  };
}
