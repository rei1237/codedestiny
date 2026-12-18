// 점성 시나스트리 2종(유명인·직접 입력)의 4판 첫머리 "두 사람의 타고난 결"(2026-12-19, docs/handoff/innate-temperament-first-2026-12-17.md 3-2b1).
// 궁합을 말하기 전에 두 사람이 각자 어떻게 사랑하고 움직이는지부터 짚는다. 근거는 두 사람의 달(마음이 쉬는 방식)·금성(사랑하는 방식)·화성(움직이는 방식)이고,
// 문장은 서양 성향 프로필 2판과 같은 원고(worker/lib/trait-profile/kb/western-signs.js)에서 온다. 별자리 판정은 그 프로필과 같다:
// 생시를 모르면 정오 차트의 자리가 하루 동안 바뀌지 않을 만큼 별자리 안쪽에 있을 때만 쓴다(western-profile.js HALF_DAY).
// 상대에게는 '…해 보세요' 같은 도움 문장을 쓰지 않는다(읽는 사람은 나다). 도움은 내 금성에서 한 문장만 둔다.
// 🔴 순수 함수다(DB·LLM·난수 없음). 계산할 수 없으면 null 이고, 그때 칸 없이 본문만 나간다.
import natalReading from "../../../js/core/astro/natal-reading.js";
import { MARS_CELLS, MOON_CELLS, VENUS_CELLS } from "../trait-profile/kb/western-signs.js";

const { SIGN } = natalReading._shared;
// western-profile.js HALF_DAY 와 같은 값(정오 앞뒤 열두 시간 동안 가장 많이 움직이는 각도).
const HALF_DAY = Object.freeze({ Moon: 7.7, Venus: 0.65, Mars: 0.45 });
const BODIES = Object.freeze([
  ["Moon", "달", "마음이 쉬는 방식", MOON_CELLS],
  ["Venus", "금성", "사랑하는 방식", VENUS_CELLS],
  ["Mars", "화성", "움직이는 방식", MARS_CELLS],
]);
const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** 한 별의 자리. 생시를 모르고 하루 안에 별자리를 옮길 수 있으면 null. */
function placed(chart, body, timeKnown) {
  const value = chart?.planets?.[body]?.longitude;
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const lon = ((value % 360) + 360) % 360;
  const index = Math.floor(lon / 30);
  const deg = lon - index * 30;
  if (!timeKnown && !(deg > HALF_DAY[body] && deg < 30 - HALF_DAY[body])) return null;
  return index;
}

/**
 * 한 사람의 달·금성·화성 성향.
 * @param {object} chart 서버 Swiss 차트(getSwissWesternChart 모양: planets.<별>.longitude)
 * @param {{ timeKnown?: boolean, self?: boolean }} options self 는 읽는 사람 본인(도움 문장을 한 번 둔다)
 */
export function synastryPersonTemperament(chart, { timeKnown = true, self = false } = {}) {
  const rows = [];
  const unsure = [];
  for (const [body, ko, theme, cells] of BODIES) {
    const index = placed(chart, body, timeKnown);
    if (index === null) { unsure.push(ko); continue; }
    const [label, , scene, need, strength, weakness, help] = cells[index];
    // 달은 장면과 속마음, 금성은 장면과 장점·약점(내 금성만 도움까지), 화성은 장면과 약점.
    const lines = body === "Moon" ? [scene, need]
      : body === "Venus" ? [scene, strength, weakness, ...(self ? [help] : [])]
        : [scene, weakness];
    rows.push({ body, theme, evidence: `${ko} ${SIGN[index]}`, label, lines });
  }
  return rows.length ? { rows, unsure } : null;
}

/**
 * @param {{ chart: object, otherChart: object, otherName: string, myTimeKnown?: boolean, otherTimeKnown?: boolean }} input
 * @returns {null | { me: object, other: object|null, otherName: string, myTimeKnown: boolean, otherTimeKnown: boolean }}
 */
export function synastryTemperament({ chart, otherChart, otherName, myTimeKnown = true, otherTimeKnown = true }) {
  try {
    const me = synastryPersonTemperament(chart, { timeKnown: myTimeKnown !== false, self: true });
    const other = synastryPersonTemperament(otherChart, { timeKnown: otherTimeKnown !== false });
    if (!me && !other) return null;
    return { me, other, otherName: String(otherName || "상대방"), myTimeKnown: myTimeKnown !== false, otherTimeKnown: otherTimeKnown !== false };
  } catch {
    return null;
  }
}

function personHtml(title, person, timeKnown) {
  if (!person) return "";
  const rows = person.rows.map((row) => `<li style="margin:0 0 8px;"><b style="color:#fde68a;">${esc(row.theme)} · ${esc(row.label)}</b> <span style="color:#cbd5e1;font-size:12px;">(${esc(row.evidence)})</span><br>${row.lines.map(esc).join(" ")}</li>`).join("");
  const note = person.unsure.length
    ? `<p style="margin:0;color:#cbd5e1;font-size:13px;">태어난 시각을 알 수 없어, 그날 하루 사이에 별자리를 옮길 수 있는 ${esc(person.unsure.join("·"))}의 성향은 말하지 않았어요.</p>`
    : (timeKnown ? "" : '<p style="margin:0;color:#cbd5e1;font-size:13px;">태어난 시각을 알 수 없어도 그날 하루 내내 같은 별자리에 있던 별만 골라 읽었어요.</p>');
  return `<div style="margin-top:10px;"><div style="font-weight:700;color:#a5b4fc;margin-bottom:4px;">${esc(title)}</div><ul style="margin:0 0 6px;padding-left:18px;">${rows}</ul>${note}</div>`;
}

/** 시나스트리 본문 앞에 둘 칸. 성향을 못 구하면 빈 문자열. 스타일은 셸이 이미 싣는 시나스트리 칸(.astro-syn-data)의 모양을 빌린다. */
export function synastryTemperamentHtml(temperament) {
  if (!temperament) return "";
  const { me, other, otherName, myTimeKnown, otherTimeKnown } = temperament;
  return '<div class="astro-syn-data astro-syn-temperament" data-astro-synastry-temperament="v4">'
    + '<div class="astro-syn-data-title">🌙 두 사람의 타고난 결</div>'
    + '<div class="astro-syn-data-copy" style="word-break:keep-all;overflow-wrap:break-word;">'
    + `<p style="margin:0;">궁합을 보기 전에, 두 사람이 각자 어떻게 마음을 쉬고 사랑하고 움직이는 사람인지부터 짚을게요. 이 결을 알면 아래 각도와 방이 왜 그렇게 맞물리는지 보여요.</p>`
    + personHtml("나", me, myTimeKnown)
    + personHtml(otherName, other, otherTimeKnown)
    + "</div></div>";
}

/** 본문 HTML 의 첫 안내 문장(.astro-neon-mz-tip) 바로 뒤, "한눈에 보기" 앞에 칸을 끼운다. 자리를 못 찾으면 맨 앞에 둔다. */
export function withSynastryTemperament(html, temperament) {
  const block = synastryTemperamentHtml(temperament);
  if (!block || typeof html !== "string") return html;
  const at = html.indexOf('<div class="astro-syn-quick">');
  return at >= 0 ? html.slice(0, at) + block + html.slice(at) : block + html;
}
