// 운명 서사 — 규칙 엔진(결정론). 설계: docs/context/destiny-story.md 12장.
// 이용자가 보낸 말(선택지든 자유 입력이든)은 "어느 힘을, 어떤 태도로, 얼마나 썼는가"라는 판정 하나로 바뀌어 들어온다.
// 판정은 서사 생성기(LLM)가 제안하고, 이 엔진이 허용 범위로 고정한 뒤 상태·갈래·점수·엔딩을 정한다.
// 🔴 순수 함수다(DB·LLM·난수·현재 시각 없음). 점수는 팔자가 아니라 이야기 속 태도에 매긴다. 새 명리 규칙을 만들지 않는다.
import { DESTINY_PROFILE_VERSION, DESTINY_STAT_KEYS, DESTINY_STAT_SCALE } from "../profile/compile.mjs";

export const STORY_STATE_VERSION = "destiny-story-state-v1";
/** 태도 세 가지. practice = 힘을 실제로 써 봄, lean = 익숙한 쪽에 기댐, avoid = 미루거나 피함. */
export const STORY_STANCES = Object.freeze(["practice", "lean", "avoid"]);
export const STORY_INTENSITY = Object.freeze({ min: 1, max: 3 });
/** 점수 배점(합 100)과 만점 기준. 한 이야기의 practice 최대치 가운데 이 비율을 그 힘에 쓰면 그 항목이 만점이다. */
export const STORY_SCORE_RULE = Object.freeze({ strength: 35, balance: 35, steadiness: 30, fullShare: 0.3, leanWeight: 0.5 });
export const STORY_GRADES = Object.freeze([
  { key: "grade.bloom", min: 80 },
  { key: "grade.grow", min: 55 },
  { key: "grade.sprout", min: 30 },
  { key: "grade.seed", min: 0 },
]);

export class StoryEngineError extends Error {
  constructor(code) {
    super(`destiny story engine: ${code}`);
    this.name = "StoryEngineError";
    this.code = code;
  }
}

const isInt = Number.isInteger;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const byStatOrder = (a, b) => DESTINY_STAT_KEYS.indexOf(a) - DESTINY_STAT_KEYS.indexOf(b);

export function validateStoryPack(pack) {
  const fail = (code) => { throw new StoryEngineError(`pack:${code}`); };
  if (!pack || typeof pack.key !== "string" || !pack.key) fail("key");
  if (!isInt(pack.version) || pack.version < 1) fail("version");
  if (typeof pack.goal !== "string" || !pack.goal) fail("goal");
  if (!Array.isArray(pack.acts) || pack.acts.length < 1) fail("acts");
  const actKeys = new Set();
  for (const act of pack.acts) {
    if (typeof act.key !== "string" || !act.key || actKeys.has(act.key)) fail("act-key");
    actKeys.add(act.key);
    if (typeof act.title !== "string" || !act.title || typeof act.brief !== "string" || !act.brief) fail(`act-text:${act.key}`);
    if (!isInt(act.turns) || act.turns < 1 || act.turns > 20) fail(`act-turns:${act.key}`);
    if (typeof act.scene !== "string" || !act.scene.startsWith("/")) fail(`act-scene:${act.key}`);
    if (act.branches) {
      for (const key of DESTINY_STAT_KEYS) if (typeof act.branches[key] !== "string" || !act.branches[key]) fail(`act-branch:${act.key}:${key}`);
      if (Object.keys(act.branches).length !== DESTINY_STAT_KEYS.length) fail(`act-branch-extra:${act.key}`);
    }
  }
  if (!Array.isArray(pack.endings) || pack.endings.length < 1) fail("endings");
  const endingKeys = new Set();
  for (const ending of pack.endings) {
    if (typeof ending.key !== "string" || !ending.key || endingKeys.has(ending.key)) fail("ending-key");
    endingKeys.add(ending.key);
    if (typeof ending.title !== "string" || !ending.title || typeof ending.brief !== "string" || !ending.brief) fail(`ending-text:${ending.key}`);
    if (!isInt(ending.minScore) || ending.minScore < 0 || ending.minScore > 100) fail(`ending-score:${ending.key}`);
  }
  // 어떤 점수로도 엔딩에 닿아야 한다(결과가 안 나오는 것이 최악).
  if (!pack.endings.some((ending) => ending.minScore === 0)) fail("ending-floor");
  return pack;
}

export const totalTurns = (pack) => pack.acts.reduce((sum, act) => sum + act.turns, 0);

const leadStatKey = (stats) =>
  Object.keys(stats).sort((a, b) => stats[b] - stats[a] || byStatOrder(a, b))[0];

export function createStoryState(profile, pack) {
  if (!profile || profile.version !== DESTINY_PROFILE_VERSION) throw new StoryEngineError("profile-version");
  validateStoryPack(pack);
  const base = Object.fromEntries(profile.stats.map((stat) => [stat.key, stat.base]));
  return {
    version: STORY_STATE_VERSION,
    packKey: pack.key,
    packVersion: pack.version,
    profileHash: profile.inputHash,
    base,
    stats: { ...base },
    leadStat: leadStatKey(base),
    growthStat: profile.stats.find((stat) => stat.growth)?.key || null,
    turn: 0,
    routes: [],
    log: [],
    ended: false,
  };
}

/** 지금 막과 남은 기한. 막이 끝났으면 act 는 null 이다. */
export function storyPosition(state, pack) {
  let passed = 0;
  for (let index = 0; index < pack.acts.length; index += 1) {
    const act = pack.acts[index];
    if (state.turn < passed + act.turns) {
      const route = index > 0 ? state.routes[index - 1] || null : null;
      return { actIndex: index, act, turnInAct: state.turn - passed + 1, turnsLeft: totalTurns(pack) - state.turn, route, branch: route && act.branches ? act.branches[route] : null };
    }
    passed += act.turns;
  }
  return { actIndex: pack.acts.length, act: null, turnInAct: 0, turnsLeft: 0, route: state.routes.at(-1) || null, branch: null };
}

/**
 * 서사 생성기가 낸 판정을 허용 범위로 고정한다. 모르는 값은 거부하지 않고 가장 약한 판정으로 바꾼다.
 * 이용자가 "점수를 올려 줘" 같은 말을 써도 한 턴에 바뀌는 폭은 이 범위를 넘지 못한다.
 */
export function normalizeJudgment(raw, state) {
  const stat = DESTINY_STAT_KEYS.includes(raw?.stat) ? raw.stat : state.leadStat;
  const known = DESTINY_STAT_KEYS.includes(raw?.stat) && STORY_STANCES.includes(raw?.stance);
  const stance = known ? raw.stance : "lean";
  const intensity = known && isInt(raw?.intensity) ? clamp(raw.intensity, STORY_INTENSITY.min, STORY_INTENSITY.max) : STORY_INTENSITY.min;
  return { stat, stance, intensity };
}

const routeOfAct = (entries, fallback) => {
  const weight = {};
  for (const entry of entries) if (entry.stance === "practice") weight[entry.stat] = (weight[entry.stat] || 0) + entry.intensity;
  const keys = Object.keys(weight);
  return keys.length ? keys.sort((a, b) => weight[b] - weight[a] || byStatOrder(a, b))[0] : fallback;
};

/** 한 턴 진행. 새 상태를 돌려주고 입력 상태는 바꾸지 않는다. */
export function applyStoryTurn(state, pack, rawJudgment) {
  if (state.packKey !== pack.key || state.packVersion !== pack.version) throw new StoryEngineError("pack-mismatch");
  if (state.ended) throw new StoryEngineError("ended");
  const position = storyPosition(state, pack);
  const judgment = normalizeJudgment(rawJudgment, state);
  // practice 만 힘을 키운다. 채우면 균형이 잡히는 힘(growthStat)은 한 칸 더 오른다.
  const gain = judgment.stance === "practice" ? judgment.intensity * 2 + (judgment.stat === state.growthStat ? 1 : 0) : 0;
  const stats = { ...state.stats, [judgment.stat]: clamp(state.stats[judgment.stat] + gain, DESTINY_STAT_SCALE.min, 100) };
  const entry = { turn: state.turn + 1, act: position.act.key, ...judgment, gain };
  const log = [...state.log, entry];
  const turn = state.turn + 1;
  const actDone = position.turnInAct === position.act.turns;
  const routes = actDone
    ? [...state.routes, routeOfAct(log.filter((item) => item.act === position.act.key), state.leadStat)]
    : state.routes;
  return { ...state, stats, log, turn, routes, ended: turn >= totalTurns(pack) };
}

/**
 * 끝난 막마다의 돌아보기 재료(막 끝 해설 카드용). 판정 원문이 아니라 집계만 낸다.
 * how 는 그 막에서 가장 자주 고른 태도(동률이면 practice → lean → avoid), stat 은 그 태도로 가장 많이 쓴 힘,
 * grew 는 타고난 장점(leadStat)을, filled 는 채우면 균형이 잡히는 힘(growthStat)을 직접 써 본 횟수다(없으면 null).
 */
export function storyActNotes(state, pack) {
  return state.routes.map((_, index) => {
    const act = pack.acts[index];
    const entries = state.log.filter((entry) => entry.act === act.key);
    const count = (stance) => entries.filter((entry) => entry.stance === stance).length;
    const how = [...STORY_STANCES].sort((a, b) => count(b) - count(a) || STORY_STANCES.indexOf(a) - STORY_STANCES.indexOf(b))[0];
    const weight = {};
    for (const entry of entries) if (entry.stance === how) weight[entry.stat] = (weight[entry.stat] || 0) + entry.intensity;
    const stat = Object.keys(weight).sort((a, b) => weight[b] - weight[a] || byStatOrder(a, b))[0] || state.leadStat;
    const practiced = (key) => entries.filter((entry) => entry.stance === "practice" && entry.stat === key).length;
    return { act: act.key, stat, how, grew: practiced(state.leadStat), filled: state.growthStat ? practiced(state.growthStat) : null };
  });
}

/** 마지막 점수(0~100). 팔자의 좋고 나쁨이 아니라 이야기에서 고른 태도를 센다. 진행 중에도 지금까지의 값으로 계산된다. */
export function scoreStory(state, pack) {
  const rule = STORY_SCORE_RULE;
  const turns = totalTurns(pack);
  const full = turns * STORY_INTENSITY.max * rule.fullShare;
  const practiced = state.log.filter((entry) => entry.stance === "practice");
  const sumFor = (key) => practiced.filter((entry) => entry.stat === key).reduce((sum, entry) => sum + entry.intensity, 0);
  const strengthRatio = Math.min(1, sumFor(state.leadStat) / full);
  // 채울 힘이 따로 없는 명식은 여러 힘을 고루 써 본 폭으로 센다.
  const balanceRatio = state.growthStat
    ? Math.min(1, sumFor(state.growthStat) / full)
    : new Set(practiced.map((entry) => entry.stat)).size / DESTINY_STAT_KEYS.length;
  const leaned = state.log.filter((entry) => entry.stance === "lean").length;
  const steadinessRatio = Math.min(1, (practiced.length + leaned * rule.leanWeight) / turns);
  const parts = {
    strength: Math.round(strengthRatio * rule.strength),
    balance: Math.round(balanceRatio * rule.balance),
    steadiness: Math.round(steadinessRatio * rule.steadiness),
  };
  const total = parts.strength + parts.balance + parts.steadiness;
  const growth = Object.fromEntries(DESTINY_STAT_KEYS.filter((key) => key in state.stats).map((key) => [key, state.stats[key] - state.base[key]]));
  return { total, parts, max: { strength: rule.strength, balance: rule.balance, steadiness: rule.steadiness }, grade: STORY_GRADES.find((grade) => total >= grade.min).key, growth };
}

/** 엔딩 판정: 점수 하한이 가장 높은 것부터 본다. 이야기가 끝나야만 부를 수 있다. */
export function resolveStoryEnding(state, pack) {
  if (!state.ended) throw new StoryEngineError("not-ended");
  const score = scoreStory(state, pack);
  const ending = [...pack.endings].sort((a, b) => b.minScore - a.minScore).find((item) => score.total >= item.minScore);
  return { ending: { key: ending.key, title: ending.title, brief: ending.brief }, score, routes: [...state.routes] };
}
