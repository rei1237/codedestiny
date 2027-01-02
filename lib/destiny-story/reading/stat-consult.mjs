// 운명 서사 — 이야기 시작 전 "능력치 상담". 설계: docs/context/destiny-story.md 14장.
// 운명 프로필의 여섯 능력치를 한 개씩 읽어 줄 재료만 고른다. 새 명리 규칙은 없다:
// 값·근거는 compile.mjs buildStats 것 그대로이고, 장점·살펴볼 점은 healing.mjs 해설 그대로다.
// 결정론이다(LLM·난수·현재 시각 없음). 명식 글자·근거 원자료는 내보내지 않는다.
import { DESTINY_STAT_KEYS } from "../profile/compile.mjs";
import { buildDestinyReading } from "./healing.mjs";

export const DESTINY_STAT_CONSULT_VERSION = "destiny-stat-consult-v1";

/** 표시 등급(표시 규칙). 같은 값은 항상 같은 등급이다: 가장 높은 값 strong, 가장 낮은 값 room, 그 사이 steady. */
export const DESTINY_STAT_TIERS = Object.freeze(["strong", "steady", "room"]);

const tierOf = (base, max, min) => (base === max ? "strong" : base === min ? "room" : "steady");

const evidenceOf = (evidence) => {
  const source = String(evidence?.source || "");
  if (source === "strength.score") return { kind: "strength", strong: evidence.isStrong === true };
  return { kind: "group", group: source.replace("counts.byRel.", ""), count: Number(evidence?.value) || 0, total: Number(evidence?.total) || 0 };
};

export function buildStatConsult(profile) {
  const reading = buildDestinyReading(profile);
  const byKey = new Map(profile.stats.map((stat) => [stat.key, stat]));
  const list = DESTINY_STAT_KEYS.map((key) => byKey.get(key)).filter(Boolean);
  const bases = list.map((stat) => stat.base);
  const max = Math.max(...bases);
  const min = Math.min(...bases);
  return {
    version: DESTINY_STAT_CONSULT_VERSION,
    nature: reading.nature?.text || "",
    stats: list.map((stat) => ({ key: stat.key, base: stat.base, growth: stat.growth === true, tier: tierOf(stat.base, max, min), evidence: evidenceOf(stat.evidence) })),
    leadKey: reading.grow?.stat?.key || null,
    fillKey: reading.mend?.stat?.key || null,
    grow: reading.grow?.text || "",
    mend: reading.mend ? { text: reading.mend.text, help: reading.mend.help } : null,
    attitudeKey: reading.attitude?.key || null,
    timeUnknown: profile.dataGaps.includes("birth-time-unknown"),
  };
}
