// 자미두수 고정 문구 4장(대한·12궁·연애 심화·상징)의 4판 첫머리(2026-12-18, docs/handoff/innate-temperament-first-2026-12-17.md 3-2).
// - 생시를 알면: LLM 상담이 쓰는 자미 성향 프로필 2판(worker/lib/trait-profile/ziwei-profile.js)으로 "타고난 결"을 본문 앞에 먼저 둔다.
//   대표 성향은 명궁 주성(쌍성은 조합, 빈 궁은 맞은편 천이궁의 별)이고, 장마다 그 주제에 맞는 다음 사실 하나를 잇는다.
// - 생시를 모르면: 정오 명반을 그리지 않는다(2026-12-17 사용자 지시). 명반 대신 "자미두수는 태어난 시간이 정확해야 하며…" 안내와,
//   태어난 해만으로 정해지는 생년 사화 성향 하나, 시간 없이도 되는 상담을 보인다. 거절(오류)이 아니라 200 본문이다.
// 🔴 순수 함수다(DB·LLM·난수 없음). 명반은 서버 엔진(calculateZiweiAiChart)으로 같은 보정 시각을 다시 계산한다. 실패하면 첫머리 없이 본문만 나간다.
import { ZIWEI_BIRTH_TIME_STATEMENT, ZIWEI_TIME_FREE_ALTERNATIVES } from "../../../lib/ziwei/birth-time-requirement.mjs";
import { assignTraitFacts, traitChapterParagraphs, traitCustomerParagraphs, traitSpeech } from "../trait-profile/frame.js";
import { buildZiweiTraitProfileV2 } from "../trait-profile/ziwei-profile.js";
import { calculateZiweiAiChart } from "../ziwei-ai-chart.js";

// 장마다 성향이 드러나는 주제(trait-profile frame TRAIT_TOPICS). 12궁 해설이 대표 성향 전체를 맡는다.
export const ZIWEI_SECTION_TOPICS = Object.freeze({
  ziwei_twelve_palaces: "decision",
  ziwei_love_deep: "love",
  ziwei_decade_luck: "work",
  ziwei_symbolic_layer: "mind",
});
const LEAD_SECTION = "ziwei_twelve_palaces";

const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const two = (n) => String(n).padStart(2, "0");
const BOX = "background:rgba(15,23,42,0.62);border:1px solid rgba(250,204,21,0.32);border-radius:12px;padding:13px 14px;margin-bottom:14px;color:#e2e8f0;font-size:0.86rem;line-height:1.72;word-break:keep-all;overflow-wrap:break-word;";

/**
 * 정적 장이 그린 명반과 같은 명반. clock 은 report.js 가 window._ziweiBirth 에 심은 진태양시 보정 시각(양력)이다.
 * 생시를 모르면 입력 날짜(calendarDate·calType)로 태어난 해의 사화만 쓰는 명반을 만든다.
 */
export function ziweiSectionChart({ clock, gender, timeUnknown = false, calendarDate = "", calType = "solar" }) {
  try {
    if (timeUnknown) return calculateZiweiAiChart({ birthDate: calendarDate, calendarType: calType, birthTimeUnknown: true, gender: gender === "M" ? "male" : "female" });
    return calculateZiweiAiChart({
      birthDate: `${clock.year}-${two(clock.month)}-${two(clock.day)}`, calendarType: "solar", birthTime: `${two(clock.hour)}:${two(clock.minute)}`, gender: gender === "M" ? "male" : "female",
    }, { birthClock: "corrected" });
  } catch {
    return null;
  }
}

/** @returns {null | { label: string, evidence: string, paragraphs: string[] }} */
export function ziweiSectionTemperament(featureKey, chart, { timeUnknown = false } = {}) {
  const topic = ZIWEI_SECTION_TOPICS[featureKey];
  if (!topic || !chart) return null;
  try {
    const profile = buildZiweiTraitProfileV2(chart, { timeUnknown });
    if (!profile?.headline) return null;
    const used = new Set();
    if (timeUnknown) return { label: profile.headline.label, evidence: profile.headline.evidence, paragraphs: traitCustomerParagraphs(profile, { facts: [profile.headline], compact: true, used }) };
    // 같은 화면에 네 장이 함께 열리므로 대표 성향 전체는 12궁 해설에서만 말하고, 나머지 장은 장면 한 문장으로 잇는다.
    const lead = featureKey === LEAD_SECTION
      ? traitCustomerParagraphs(profile, { facts: [profile.headline], compact: true, used })[0]
      : traitSpeech(profile.headline.scene[0]);
    const [, part] = assignTraitFacts(profile, [{ id: "lead" }, { id: featureKey, topic }]);
    const more = part && part.role !== "lead" ? traitChapterParagraphs(profile, part, { used }) : [];
    const paragraphs = [lead, ...more].filter(Boolean);
    return paragraphs.length ? { label: profile.headline.label, evidence: profile.headline.evidence, paragraphs } : null;
  } catch {
    return null;
  }
}

/** 본문 앞에 둘 "타고난 결" 칸. 근거(명궁 주성 등)를 함께 적는다. */
export function ziweiTemperamentHtml(temperament) {
  if (!temperament) return "";
  return `<div data-ziwei-temperament="v4" style="${BOX}"><b style="display:block;color:#fde68a;margin-bottom:6px;">타고난 결 · ${esc(temperament.label)}</b>`
    + temperament.paragraphs.map((line) => `<p style="margin:0 0 8px;">${esc(line)}</p>`).join("")
    + `<div style="color:#cbd5e1;font-size:0.76rem;">근거: ${esc(temperament.evidence)}</div></div>`;
}

/**
 * 생시를 모르는 사람의 4판 본문. 명반을 그리지 않고 안내·생년 사화 성향·시간 없이 되는 상담을 보인다.
 * @returns {{ html: string, decadeHtml?: string }}
 */
export function ziweiTimeUnknownSection(featureKey, chart) {
  const temperament = ziweiSectionTemperament(featureKey, chart, { timeUnknown: true });
  const links = ZIWEI_TIME_FREE_ALTERNATIVES.map((item) => `<li><a href="${esc(item.href)}" style="color:#fde68a;">${esc(item.label)}</a> · ${esc(item.note)}</li>`).join("");
  const notice = `<div data-ziwei-birth-time="required" style="${BOX}"><b style="display:block;color:#fde68a;margin-bottom:6px;">${esc(ZIWEI_BIRTH_TIME_STATEMENT)}</b>`
    + '<p style="margin:0 0 8px;">태어난 시간을 몰라 명궁과 12궁, 10년마다 바뀌는 대한을 정하지 않았어요. 정오로 대신 그린 명반은 실제 명반과 다를 수 있어 보여 드리지 않아요.</p>'
    + '<p style="margin:0 0 8px;">태어난 시간을 넣은 프로필로 다시 열면 이 장이 그 명반으로 채워져요. 시간 없이도 풀 수 있는 상담은 아래에 있어요.</p>'
    + `<ul style="margin:0;padding-left:18px;">${links}</ul></div>`;
  const html = `${notice}${temperament ? ziweiTemperamentHtml({ ...temperament, label: temperament.label }) : ""}`;
  return featureKey === "ziwei_decade_luck" ? { html, decadeHtml: `<div style="${BOX}">${esc(ZIWEI_BIRTH_TIME_STATEMENT)}</div>` } : { html };
}
