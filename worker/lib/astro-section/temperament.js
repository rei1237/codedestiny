// 점성 심화 4종·별의 방 4종의 첫머리 "타고난 결"(4판, 한국어, 2026-12-18 docs/handoff/innate-temperament-first-2026-12-17.md 3-2).
// LLM 상담이 쓰는 서양 성향 프로필 2판(worker/lib/trait-profile/western-profile.js)을 그대로 읽어, 본문 앞에 대표 성향(태양·달·상승)과
// 이 방의 주제에서 그 성향이 드러나는 모습을 먼저 말한다. 문장은 모두 원고(trait-profile/kb)에서 오고 근거는 계산 사실이다.
// 🔴 순수 함수다(DB·LLM·난수 없음). 계산할 수 없으면 null 이고, 그때 칸 없이 본문만 나간다.
import { toNatalReadingChart } from "../astro-basic-deep-report.js";
import { assignTraitFacts, traitChapterParagraphs, traitCustomerParagraphs, traitSpeech } from "../trait-profile/frame.js";
import { buildWesternTraitProfileV2 } from "../trait-profile/western-profile.js";

// 방마다 성향이 드러나는 주제(trait-profile frame TRAIT_TOPICS).
export const ASTRO_SECTION_TOPICS = Object.freeze({
  astro_career_talent_deep: "work",
  astro_stellar_career_room: "work",
  astro_talent_attraction_deep: "people",
  astro_stellar_talent_room: "people",
  astro_relationship_deep: "love",
  astro_stellar_relationship_room: "love",
  astro_growth_shadow_deep: "mind",
  astro_stellar_growth_room: "mind",
});

const LEAD_ROOMS = new Set(["astro_career_talent_deep", "astro_stellar_career_room"]);
const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * @param {{ featureKey: string, chart: object, timeKnown?: boolean, daySigns?: Record<string,[number,number]>|null }} input
 *   chart 는 서버 Swiss 차트(getSwissWesternChart). 생시를 모르면 정오 차트이고 daySigns 에 그날 0시·23시 59분 달 별자리를 준다.
 * @returns {null | { label: string, evidence: string, paragraphs: string[] }}
 */
export function astroSectionTemperament({ featureKey, chart, timeKnown = true, daySigns = null }) {
  const topic = ASTRO_SECTION_TOPICS[featureKey];
  if (!topic) return null;
  try {
    const natal = toNatalReadingChart(chart, timeKnown !== false);
    const profile = buildWesternTraitProfileV2({ chart: natal, timeUnknown: timeKnown === false, daySigns });
    if (!profile?.headline) return null;
    const used = new Set();
    // 같은 화면에 네 방이 함께 열리므로 대표 성향 전체(장면부터 도움까지)는 일의 방에서만 말하고, 나머지 방은 장면 한 문장으로 잇는다.
    const [lead] = LEAD_ROOMS.has(featureKey)
      ? traitCustomerParagraphs(profile, { facts: [profile.headline], compact: true, used })
      : [traitSpeech(profile.headline.scene[0])];
    const [, part] = assignTraitFacts(profile, [{ id: "lead" }, { id: featureKey, topic }]);
    // 주제 칸은 대표 성향 다음 사실이 맡는다(근거가 다른 별이라 같은 말이 되풀이되지 않는다).
    const more = part && part.role !== "lead" ? traitChapterParagraphs(profile, part, { used }) : [];
    const paragraphs = [lead, ...more].filter(Boolean);
    if (!paragraphs.length) return null;
    return { label: profile.headline.label, evidence: profile.headline.evidence, paragraphs };
  } catch {
    return null;
  }
}

/** 본문 HTML 앞에 "타고난 결" 칸을 붙인다. 성향을 못 구하면 본문 그대로. 별의 방은 본문 칸 맨 앞에, 심화는 단계 목록 모양으로 맨 앞에 둔다. */
export function withAstroTemperament(html, temperament) {
  if (!temperament || typeof html !== "string") return html;
  const [first, ...rest] = temperament.paragraphs.map(esc);
  const title = `타고난 결 · ${esc(temperament.label)}`;
  const body = '<div class="astro-stellar-reading__body">';
  if (html.includes(body)) return html.replace(body, `${body}<p data-astro-temperament="v4"><b>${title}</b>${[first, ...rest].join(" ")}</p>`);
  return `<div class="astro-counsel-career-steps" data-astro-temperament="v4"><p><b>${title}</b> ${first}${rest.map((line) => `<span>${line}</span>`).join("")}</p></div>${html}`;
}
