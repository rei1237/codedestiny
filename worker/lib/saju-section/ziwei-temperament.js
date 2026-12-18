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

// ── 자미두수 궁합(compat-ziwei-compatibility)의 4판 첫 장 "두 사람의 타고난 결"(2026-12-19, 3-2b1) ──
// 궁합 점수를 말하기 전에 두 사람이 각자 어떤 사람인지부터 짚는다. 대표 성향은 정적 4장과 같은 자미 성향 프로필 2판의 명궁 주성이다.
// 상대에게는 '…해 보세요' 같은 도움 문장을 쓰지 않는다(읽는 사람은 나다).
// 생시: 내 생시를 모르면(결제 전 셸이 막지만, 결제 복귀·옛 화면은 그대로 들어온다) 명궁 대신 태어난 해의 사화로 읽는다.
//       상대 시각이 입력 칸의 기본값 12:00 이면 실제 시각인지 알 수 없어 같은 방식으로 읽는다. 정오 명반으로 성향을 단정하지 않는다.

/**
 * 궁합 상대의 명반. 셸 궁합 생성기(paid-ziwei.src.js renderZiweiCompatPaid)와 같은 정본 보정 시각(경도·과거 서머타임)을 쓴다.
 * 보정 시각을 구하지 못하면(생성기가 옛 식으로 대신 계산한 경우) null — 본문과 다른 명반으로 말하지 않는다.
 * @param {{ bDate: string, bTime: string, city: { name: string, timezone: string, longitude: number, latitude: number } }} partner report.js normalizeZiweiPartner 결과
 * @param {{ gender: string, clockOf: (partner: object) => object|null, timeUnknown?: boolean }} options
 */
export function ziweiCompatPartnerChart(partner, { gender, clockOf, timeUnknown = false }) {
  try {
    if (timeUnknown) return calculateZiweiAiChart({ birthDate: partner.bDate, calendarType: "solar", birthTimeUnknown: true, gender: gender === "M" ? "male" : "female" });
    const clock = clockOf(partner);
    return clock ? ziweiSectionChart({ clock, gender }) : null;
  } catch {
    return null;
  }
}

function ziweiPersonHtml(title, chart, { timeUnknown, self }) {
  const profile = chart ? buildZiweiTraitProfileV2(chart, { timeUnknown }) : null;
  const head = profile?.headline;
  if (!head) return "";
  const first = (list) => (Array.isArray(list) ? list[0] : list) || "";
  const lines = [first(head.scene), first(head.need), first(head.strength), first(head.weakness), ...(self ? [first(head.help)] : [])].filter(Boolean);
  return `<h4>${esc(title)} · ${esc(head.label)}</h4>`
    + `<p class="fr-report-note">해석 근거 · ${esc(head.evidence)}</p>`
    + `<p>${lines.map(esc).join(" ")}</p>`;
}

/**
 * 궁합 본문 앞에 둘 장. 두 사람 모두 성향을 못 구하면 빈 문자열.
 * @param {{ meChart: object|null, partnerChart: object|null, meTimeUnknown?: boolean, partnerTimeDefaulted?: boolean, userLabel?: string, partnerLabel?: string }} input
 */
export function ziweiCompatTemperamentHtml({ meChart, partnerChart, meTimeUnknown = false, partnerTimeDefaulted = false, userLabel = "나", partnerLabel = "상대" }) {
  const me = ziweiPersonHtml(userLabel || "나", meChart, { timeUnknown: meTimeUnknown, self: true });
  const partner = ziweiPersonHtml(partnerLabel || "상대", partnerChart, { timeUnknown: partnerTimeDefaulted, self: false });
  if (!me && !partner) return "";
  const notes = [];
  if (meTimeUnknown) notes.push(`${ZIWEI_BIRTH_TIME_STATEMENT} 내 태어난 시간을 몰라 내 성향은 명궁 대신 태어난 해의 사화로 읽었어요. 아래 표의 내 명반은 정오로 둔 임시 배치라 실제 명반과 다를 수 있어요.`);
  if (partnerTimeDefaulted) notes.push("상대의 태어난 시각이 입력 칸의 기본값인 12:00으로 들어왔어요. 실제 시각인지 알 수 없어 상대의 성향은 명궁 대신 태어난 해의 사화로 읽었어요. 실제 시각을 넣어 다시 보면 상대의 명궁부터 정확해져요.");
  return '<section class="fr-compat-chapter" id="zwCompatChapter-temperament" data-ziwei-compat-temperament="v4"><h3>두 사람의 타고난 결</h3>'
    + "<p>궁합을 보기 전에, 두 사람이 각자 어떤 결을 타고났는지부터 짚을게요. 이 결을 알면 아래 궁의 별이 왜 그렇게 맞물리는지 보여요.</p>"
    + me + partner
    + notes.map((note) => `<p class="fr-report-note">${esc(note)}</p>`).join("")
    + "</section>";
}

/** 궁합 리포트 HTML 의 목차 뒤, 1장 앞에 끼운다. 목차 맨 앞에도 이 장의 링크를 둔다. 자리를 못 찾으면 그대로 돌려준다. */
export function withZiweiCompatTemperament(html, section) {
  if (!section || typeof html !== "string") return html;
  const navOpen = '<nav class="fr-compat-contents" aria-label="궁합 리포트 목차">';
  const at = html.indexOf("</nav>");
  if (!html.includes(navOpen) || at < 0) return html;
  const linked = html.replace(navOpen, `${navOpen}<a href="#zwCompatChapter-temperament">두 사람의 타고난 결</a>`);
  const end = linked.indexOf("</nav>") + "</nav>".length;
  return linked.slice(0, end) + section + linked.slice(end);
}
