// 운명 서사 — 타고난 팔자 해설(힐링 해설). 설계: docs/context/destiny-story.md 11장.
// 이야기만 읽으면 게임으로 끝나므로, 장이 끝날 때마다 "키울 장점 · 고칠 점과 도움 행동 · 태도 한 줄"을 붙인다.
// 운명 프로필(lib/destiny-story/profile/compile.mjs)의 출력만 다시 묶는다. 새 명리 규칙·LLM·난수·현재 시각을 쓰지 않는다.
// 문장 원문은 프로필이 준 것(근거 포함)을 그대로 쓰고, 화면 문구(능력치 이름·태도 한 줄)는 키로만 돌려준다.
import { DESTINY_PROFILE_VERSION, DESTINY_STAT_KEYS, DESTINY_TOPIC_KEYS } from "../profile/compile.mjs";
import { DESTINY_STORY_WORKS } from "../catalog.mjs";

export const DESTINY_READING_VERSION = "destiny-reading-v1";

/** 태도 한 줄의 문구 키. 기류 세 가지에 하나씩이고, 어느 쪽이든 "태도가 방향을 정한다"로 끝난다. */
export const DESTINY_ATTITUDE_KEYS = Object.freeze({
  tailwind: "attitude.tailwind",
  crosswind: "attitude.crosswind",
  headwind: "attitude.headwind",
});

export class DestinyReadingInputError extends Error {
  constructor(code) {
    super(`destiny reading: ${code}`);
    this.name = "DestinyReadingInputError";
    this.code = code;
  }
}

const deepFreeze = (value) => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
};

const line = (profile, key) => {
  const found = profile.narrative.find((item) => item.key === key);
  return found ? { text: found.text, evidence: found.evidence } : null;
};

const statView = (stat) => (stat ? { key: stat.key, base: stat.base, growth: stat.growth } : null);

// 가장 두드러진 능력치: base 가 가장 큰 것, 같으면 DESTINY_STAT_KEYS 순서. 표시용 선택이며 해석을 더하지 않는다.
const leadStat = (stats) =>
  [...stats].sort((a, b) => b.base - a.base || DESTINY_STAT_KEYS.indexOf(a.key) - DESTINY_STAT_KEYS.indexOf(b.key))[0] || null;

function focusOf(profile, workKey) {
  if (!workKey) return { work: null, topic: null, stats: [] };
  const work = DESTINY_STORY_WORKS.find((item) => item.key === workKey);
  if (!work) throw new DestinyReadingInputError("unknown-work");
  const refs = work.profileRefs;
  const topicKey = DESTINY_TOPIC_KEYS.find((key) => refs.includes(`narrative.topic:${key}`)) || null;
  const topicLine = topicKey ? line(profile, `topic:${topicKey}`) : null;
  return {
    work: work.key,
    topic: topicLine ? { key: topicKey, ...topicLine } : null,
    stats: profile.stats.filter((stat) => refs.includes(`stats.${stat.key}`)).map(statView),
  };
}

/**
 * 운명 프로필 → 힐링 해설.
 * @param {object} profile compileDestinyProfile() 의 결과
 * @param {{ workKey?: string|null }} [options] 작품 키를 주면 그 작품이 읽는 주제·능력치를 함께 돌려준다
 */
export function buildDestinyReading(profile, { workKey = null } = {}) {
  if (!profile || profile.version !== DESTINY_PROFILE_VERSION) throw new DestinyReadingInputError("profile-version");
  const strength = line(profile, "strength");
  const weakness = line(profile, "weakness");
  const help = line(profile, "help");
  const growthStat = profile.stats.find((stat) => stat.growth) || null;
  const year = profile.timing.year;
  const wind = DESTINY_ATTITUDE_KEYS[year?.wind] ? year.wind : "crosswind";
  return deepFreeze({
    version: DESTINY_READING_VERSION,
    profileHash: profile.inputHash,
    nature: line(profile, "temperament"),
    // 키울 장점: 타고난 장점 문장 + 가장 두드러진 능력치
    grow: strength ? { ...strength, stat: statView(leadStat(profile.stats)) } : null,
    // 고칠 점: 약점 문장은 반드시 도움 행동과 짝으로만 내보낸다(약점만 말하고 끝내지 않는다)
    mend: weakness && help ? { text: weakness.text, help: help.text, evidence: weakness.evidence, stat: statView(growthStat) } : null,
    focus: focusOf(profile, workKey),
    wind: year
      ? { year: year.year, wind, sufficient: year.sufficient, headline: year.headline, reasons: [...year.reasons] }
      : null,
    attitude: { key: DESTINY_ATTITUDE_KEYS[wind], mottoKey: "attitude.motto" },
    dataGaps: [...profile.dataGaps],
  });
}
