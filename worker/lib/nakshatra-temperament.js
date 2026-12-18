// 나크샤트라 고정 문구 결과의 4판 "타고난 결"(2026-12-19, docs/handoff/innate-temperament-first-2026-12-17.md 3-3b).
// 원고는 LLM 상담이 쓰는 베다 성향 프로필 2판(worker/lib/trait-profile/vedic-profile.js, kb/vedic-stars.js) 한 벌이다.
// 대표 성향은 달이 머문 낙샤트라다. 생시를 몰라 그날 달이 낙샤트라를 넘으면 프로필이 그 사실을 빼고 달 라시·태양 라시를 앞에 세운다.
// 🔴 순수 함수다(DB·LLM·난수·해시 없음). 계산을 못 하면 null 이고, 호출한 곳은 옛 본문만 낸다(거부하지 않는다).
import { vedicTraitSource } from "./consultation-trait-source.js";
import { leadFacts, traitCustomerParagraphs, traitSpeech } from "./trait-profile/frame.js";
import { buildVedicTraitProfileV2 } from "./trait-profile/vedic-profile.js";

export const NAKSHATRA_TEMPERAMENT_VERSION = "nakshatra-temperament-v4";
const TOPIC_TITLES = Object.freeze({ love: "사랑할 때", work: "일할 때", money: "돈을 쓸 때" });

/**
 * getSwissVedicPlanets 결과 → 베다 성향 프로필. 다시 계산하지 않는다.
 * @param {any} swiss
 * @param {{ timeUnknown?: boolean, moonRange?: number[] | null }} [options] moonRange 는 생시 미상일 때 그날 0시·23시 59분의 달 항성 황경
 */
export function nakshatraTraitProfile(swiss, { timeUnknown = false, moonRange = null } = {}) {
  if (!swiss?.planets || typeof swiss.planets !== "object") return null;
  try {
    const range = Array.isArray(moonRange) && moonRange.length === 2 && moonRange.every(Number.isFinite) ? moonRange : null;
    return buildVedicTraitProfileV2(vedicTraitSource(swiss, { timeUnknown, moonRange: range }), range ? { moonRange: range } : undefined);
  } catch {
    return null;
  }
}

const person = (profile, who, used) => ({
  who,
  layer: profile.headline.layer,
  label: profile.headline.label,
  evidence: profile.headline.evidence,
  paragraphs: traitCustomerParagraphs(profile, { facts: [profile.headline], compact: true, used }),
});

/**
 * 동서 통합 궁합의 첫 장: 두 사람이 각자 어떤 결로 태어났는지. 같은 대표 성향이면 한 칸.
 * 한쪽이라도 프로필이 없으면 null(궁합 본문만 나간다).
 */
export function nakshatraPairTemperaments(profileA, profileB) {
  if (!profileA?.headline || !profileB?.headline) return null;
  const used = new Set();
  const same = profileA.headline.key === profileB.headline.key;
  const people = same ? [person(profileA, "both", used)] : [person(profileA, "a", used), person(profileB, "b", used)];
  if (!people.every((row) => row.paragraphs.length)) return null;
  return {
    version: NAKSHATRA_TEMPERAMENT_VERSION,
    same,
    intro: same
      ? "두 사람은 같은 별자리의 결을 타고났어요. 관계를 보기 전에, 거울처럼 닮은 바탕부터 짚어 볼게요."
      : "관계를 보기 전에, 두 사람이 각자 어떤 결로 태어났는지부터 짚어 볼게요. 서로 다르게 움직이는 이유가 여기서 먼저 보여요.",
    people,
  };
}

/**
 * VVIP 통합서 4판 제1장 맨 앞의 "타고난 결" 절. 대표 성향과 그 곁의 성향, 사랑·일·돈에서 드러나는 모습, 근거.
 * @returns {null | { id: string, icon: string, title: string, keyInsight: string, paragraphs: string[] }}
 */
export function vvipTemperamentSection(profile) {
  if (!profile?.headline) return null;
  const used = new Set();
  const lead = leadFacts(profile);
  const paragraphs = traitCustomerParagraphs(profile, { facts: lead, used });
  if (!paragraphs.length) return null;
  const topics = Object.entries(TOPIC_TITLES).map(([topic, title]) => {
    const row = profile.headline.topics?.[topic];
    const text = row ? [row.line, row.help].filter(Boolean).map((line) => traitSpeech(line)).join(" ") : "";
    return text ? `${title} · ${text}` : "";
  }).filter(Boolean);
  const note = profile.timeUnknown
    ? "태어난 시각을 몰라, 하루 안에 바뀔 수 있는 자리(라그나·하우스·파다)는 빼고 그날 내내 같았던 별만 읽었어요."
    : "";
  return {
    id: "temperament",
    icon: "✧",
    title: "타고난 결",
    keyInsight: profile.headline.label,
    paragraphs: [...paragraphs, ...topics, `근거: ${lead.map((fact) => fact.evidence).join(" · ")}`, note].filter(Boolean),
  };
}
