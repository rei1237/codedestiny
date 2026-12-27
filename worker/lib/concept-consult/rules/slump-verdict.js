// 권태기 판독 판정(결정적 규칙). LLM 은 이 결과를 바꾸지 못하고 풀이만 쓴다.
// 규칙 표 정본: docs/plans/concept-consult/03-products/slump-reading.md 3절. 🔴 명리 검수 전 초안 — 표를 바꾸면 VERSION 을 올린다.
// 입력은 facts 의 pairElementFit·pairClash, timing 의 yearFlow, input.targetDate(기준일)뿐이다. 현재 시각·난수·네트워크를 쓰지 않는다.
// 두 사람의 맞음(재회 판독과 같은 점수표)과 올해에서 다음 해로 넘어가는 흐름을 겹쳐 본다. 상대의 마음이 떠났다·남았다를 말하지 않는다.
import { BRANCH_KO } from "../../../../lib/saju/natal-core/tables.mjs";
import { branchPairRelations } from "../evidence/saju-pair.js";
import { reunionFit } from "./reunion-verdict.js";

export const SLUMP_VERDICT_RULE = "slumpVerdict";
export const SLUMP_VERDICT_VERSION = 1;

export const SLUMP_VERDICTS = Object.freeze({ rest: "쉬어 간다", adjust: "다시 맞춘다", distance: "거리를 둔다", close: "정리를 준비한다" });
export const SLUMP_FLOWS = Object.freeze({ easing: "풀리는 흐름", steady: "그대로 이어지는 흐름", tightening: "굳어지는 흐름" });
export const SLUMP_COOLED = Object.freeze({
  life: "식은 쪽은 마음보다 생활",
  heart: "식은 쪽은 생활보다 마음",
  both: "마음과 생활이 함께 지침",
  season: "마음도 생활도 아니라 지나는 때에 눌림",
});

// 행: 두 사람의 맞음, 열: 다음 해로 넘어가는 흐름.
export const SLUMP_VERDICT_TABLE = Object.freeze({
  good: Object.freeze({ easing: "rest", steady: "rest", tightening: "adjust" }),
  mid: Object.freeze({ easing: "rest", steady: "adjust", tightening: "distance" }),
  clash: Object.freeze({ easing: "adjust", steady: "distance", tightening: "close" }),
});
export const SLUMP_VERDICT_LINES = Object.freeze({
  rest: "사이가 끝난 게 아니라 힘이 빠진 때라, 몰아붙이지 말고 숨을 고르면 돌아올 사이",
  adjust: "그냥 두면 멀어지고 손을 대면 나아지는 때라, 생활의 규칙을 다시 짤 사이",
  distance: "붙어 있을수록 닳는 때라, 만나는 횟수와 기대를 줄이고 각자 서 볼 사이",
  close: "맞추는 힘이 많이 드는 데다 흐름도 굳어 가니, 마음과 생활을 나눌 준비를 할 사이",
});

// 한 해의 지지가 배우자 자리(일지)를 붙잡으면 더하고 흔들면 뺀다. 재회 판독의 일지 점수와 같은 값이다.
const PULL = Object.freeze({ 육합: 2, 삼합: 1, 충: -2, 형: -1, 자형: -1 });
const BRANCH_OF = Object.fromEntries(Object.entries(BRANCH_KO).map(([han, ko]) => [ko, han]));
const branchOf = (text) => { const ch = String(text || "").trim(); return BRANCH_KO[ch] ? ch : BRANCH_OF[ch] || null; };
const fail = (message) => { throw Object.assign(new Error(`slump-verdict: ${message}`), { code: "CONCEPT_RULE_INPUT" }); };

const pull = (yearBranch, seat) => {
  const names = branchPairRelations(yearBranch, seat).filter((name) => name in PULL);
  // 충과 형이 겹치면 센 쪽 하나만 센다.
  const score = names.reduce((worst, name) => (Math.abs(PULL[name]) > Math.abs(worst) ? PULL[name] : worst), 0);
  return { score, names };
};

/** 올해와 다음 해의 지지가 두 사람의 배우자 자리를 붙잡는지 흔드는지 견준다. */
export function slumpFlow({ facts = [], timing = [], input = {} } = {}) {
  const targetDate = String(input?.targetDate || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) fail("기준일이 없다");
  const day = facts.find((row) => row?.id === "pairClash")?.detail?.day;
  const mine = branchOf(day?.me);
  const theirs = branchOf(day?.partner);
  if (!mine || !theirs) fail("두 사람의 일지 근거가 모자라다");
  const rows = timing.find((row) => row?.id === "yearFlow")?.value;
  const ahead = (Array.isArray(rows) ? rows : []).filter((row) => Number.isInteger(row?.year) && String(row.until || "") > targetDate)
    .sort((a, b) => a.year - b.year).slice(0, 2);
  if (ahead.length < 2) fail("올해와 다음 해의 운이 모자라다");
  const years = ahead.map((row) => {
    const branch = branchOf([...String(row.pillar || "").trim()][1]);
    if (!branch) fail("해의 간지가 어긋났다");
    const me = pull(branch, mine);
    const partner = pull(branch, theirs);
    const say = (seat, who, tie) => (tie.names.length ? [`해의 지지(${BRANCH_KO[branch]})와 ${who} 일지(${BRANCH_KO[seat]}) ${tie.names.join("·")}`] : []);
    return { year: row.year, pillar: row.pillar, score: me.score + partner.score, basis: [...say(mine, "내", me), ...say(theirs, "상대", partner)] };
  });
  const [now, next] = years.map((row) => row.score);
  const level = next >= 2 ? "easing" : next <= -2 ? "tightening" : next > now ? "easing" : next < now ? "tightening" : "steady";
  return { level, label: SLUMP_FLOWS[level], years };
}

/** 식은 쪽: 일간이 서로 누르면 마음, 일지·월지가 부딪히면 생활. */
export function slumpCooled({ facts = [] } = {}) {
  const relation = facts.find((row) => row?.id === "pairElementFit")?.detail?.relation;
  const clash = facts.find((row) => row?.id === "pairClash")?.detail;
  if (!relation || !clash?.day || !clash?.month) fail("마음과 생활을 가를 근거가 모자라다");
  const heart = relation === "극";
  const life = clash.day.relations.some((name) => name === "충" || name === "형" || name === "자형") || clash.month.relations.includes("충");
  const id = heart && life ? "both" : heart ? "heart" : life ? "life" : "season";
  return { id, label: SLUMP_COOLED[id] };
}

export function slumpVerdictRule({ facts = [], timing = [], input = {} } = {}) {
  const fit = reunionFit({ facts });
  const flow = slumpFlow({ facts, timing, input });
  const verdict = SLUMP_VERDICT_TABLE[fit.level][flow.level];
  return {
    id: SLUMP_VERDICT_RULE,
    version: SLUMP_VERDICT_VERSION,
    value: {
      verdict, label: SLUMP_VERDICTS[verdict], line: SLUMP_VERDICT_LINES[verdict], cooled: slumpCooled({ facts }), fit, flow,
      note: "판정은 지금 두 사람 사이를 다루는 방향이다. 상대의 마음이 떠났다거나 남았다고 말하지 않는다. 겁을 주거나 함부로 대하는 일이 있다면 판정과 상관없이 안전이 먼저다.",
    },
    from: ["pairElementFit", "pairClash", "yearFlow"],
  };
}
