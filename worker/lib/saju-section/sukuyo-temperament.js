// 숙요 고정 문구 결과의 4판 "타고난 결"(2026-12-19, docs/handoff/innate-temperament-first-2026-12-17.md 3-3).
// 27숙 원고는 LLM 상담이 쓰는 숙요 성향 프로필 2판(worker/lib/trait-profile/sukuyo-profile.js, kb/sukuyo-mansions.js) 한 벌로 모은다.
// 화면 원고(js/saju-engine-tarot-sukuyo-quantum.js)와 본성 심화의 옛 표는 1~3판을 산 사람의 글이라 그대로 두고, 4판부터 여기 글만 쓴다.
// 🔴 순수 함수다(DB·LLM·난수·해시 없음). 월숙표로 정한 숙만 받는다 — 달 황경으로 정한 옛 숙이면 null 이고, 호출한 곳은 옛 본문을 낸다.
import { NATAL_MANSION_META, natalMansionFromSukuyo } from "../natal-mansion.js";
import { SUKUYO_MANSIONS } from "../sukuyo-premium.js";
import { leadFacts, traitCustomerParagraphs, traitSpeech } from "../trait-profile/frame.js";
import { buildSukuyoTraitProfileV2 } from "../trait-profile/sukuyo-profile.js";

const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const BOX = "background:rgba(15,23,42,0.62);border:1px solid rgba(248,231,183,0.32);border-radius:14px;padding:14px 15px;margin-bottom:14px;color:#e2e8f0;font-size:0.9rem;line-height:1.78;word-break:keep-all;overflow-wrap:break-word;";
const TITLE = "display:block;color:#f8e7b7;font-size:0.98rem;margin-bottom:8px;";
const P = "margin:0 0 9px;";
const NOTE = "color:#cbd5e1;font-size:0.76rem;line-height:1.6;";
const TOPIC_TITLES = Object.freeze({ love: "사랑할 때", work: "일할 때", money: "돈을 쓸 때" });

/** 서버 천문 계산 결과(calculateSukuyoForMoment, 월숙표)에서 성향 프로필 입력을 꺼낸다. 월숙표가 아니면 null. */
export const sukuyoMansionFromResult = (sukuyo) => natalMansionFromSukuyo(sukuyo);

/** 화면이 정한 숙 번호(0~26)만 있을 때. 음력 날짜·칠요는 모른다. */
export function sukuyoMansionByIndex(index) {
  const item = Number.isInteger(index) ? SUKUYO_MANSIONS[index] : null;
  return item ? { ...item, index, mansionIdx: index, name: item.nameKo, mansionCh: item.nameHan, mansion: `${item.nameKo}(${item.nameHan})`, rule: NATAL_MANSION_META } : null;
}

const profileOf = (mansion) => {
  try {
    return buildSukuyoTraitProfileV2(mansion);
  } catch {
    return null;
  }
};

/**
 * 한 사람의 타고난 결. compact 는 대표 성향 한 문단(궁합·도감), 아니면 대표 성향 두 문단과 가까운 자리의 성향 한 문단.
 * @returns {null | { label: string, evidence: string[], paragraphs: string[], profile: object }}
 */
export function sukuyoTemperament(mansion, { compact = false, used = new Set() } = {}) {
  const profile = mansion ? profileOf(mansion) : null;
  if (!profile?.headline) return null;
  const facts = compact ? [profile.headline] : leadFacts(profile);
  const paragraphs = traitCustomerParagraphs(profile, { facts, compact, used });
  return paragraphs.length ? { label: profile.headline.label, evidence: facts.map((fact) => fact.evidence), paragraphs, profile } : null;
}

const box = (title, paragraphs, evidence, attr) => `<div ${attr} style="${BOX}"><b style="${TITLE}">${esc(title)}</b>`
  + paragraphs.map((line) => `<p style="${P}">${esc(line)}</p>`).join("")
  + (evidence.length ? `<div style="${NOTE}">근거: ${evidence.map(esc).join(" · ")}</div>` : "") + "</div>";

/** 본문 앞에 둘 한 사람의 "타고난 결" 칸. */
export function sukuyoTemperamentHtml(temperament, { title = "타고난 결" } = {}) {
  if (!temperament) return "";
  return box(`${title} · ${temperament.label}`, temperament.paragraphs, temperament.evidence, 'data-sukuyo-temperament="v4"');
}

/**
 * 숙요 본성 심화 해석 4판 본문. 옛 본문(두 벌 원고를 섞고, 하루 점수·리듬을 해시로 만들던 글) 대신 한 벌 원고로 쓴다.
 * 순서: 본명숙과 그 날짜 → 타고난 결(대표 성향, 가까운 사람 앞의 얼굴) → 숙의 무리 → 사랑·일·돈 → 근거.
 * @returns {null | { html: string, mansion: string, mansionIdx: number }}
 */
export function sukuyoNatureDeepDiveHtml(sukuyo) {
  const mansion = sukuyoMansionFromResult(sukuyo);
  const used = new Set();
  const temperament = mansion ? sukuyoTemperament(mansion, { used }) : null;
  if (!temperament) return null;
  const { profile } = temperament;
  const shown = new Set(leadFacts(profile).map((fact) => fact.key));
  const rest = profile.facts.filter((fact) => !shown.has(fact.key));
  const date = `음력 ${mansion.isLeapMonth ? "윤" : ""}${mansion.lunarMonth}월 ${mansion.lunarDay}일`;
  const head = `<div data-sukuyo-nature="v4" style="${BOX}"><b style="${TITLE}">본명숙 ${esc(mansion.name)}숙(${esc(mansion.mansionCh)}宿)</b>`
    + `<p style="${P}">${esc(date)}에 태어나 ${esc(mansion.name)}숙(${esc(mansion.mansionCh)}宿)을 본명숙으로 받았어요. 음력 달마다 초하루에 정해진 숙에서 태어난 날짜만큼 세어 찾은 자리예요.</p></div>`;
  const lead = box(`타고난 결 · ${temperament.label}`, temperament.paragraphs, temperament.evidence, 'data-sukuyo-temperament="v4"');
  const more = rest.map((fact) => box(`${fact.layer} · ${fact.label}`, traitCustomerParagraphs(profile, { facts: [fact], compact: true, used }), [fact.evidence], 'data-sukuyo-fact="v4"')).join("");
  const topics = Object.entries(TOPIC_TITLES).map(([topic, title]) => {
    const row = profile.headline.topics[topic];
    return row ? `<p style="${P}"><b style="color:#f8e7b7;">${title}</b> · ${esc([row.line, row.help].filter(Boolean).map((line) => traitSpeech(line)).join(" "))}</p>` : "";
  }).join("");
  const topicBox = topics ? `<div data-sukuyo-topics="v4" style="${BOX}"><b style="${TITLE}">사랑·일·돈에서 드러나는 모습</b>${topics}</div>` : "";
  return { html: head + lead + more + topicBox, mansion: mansion.mansion, mansionIdx: mansion.index };
}

/**
 * 궁합 본문 앞에 둘 두 사람의 타고난 결. 관계를 말하기 전에 두 사람이 각각 어떤 사람인지 먼저 짚는다.
 * 한쪽이라도 계산이 안 되면 빈 문자열(본문만 나간다).
 */
export function sukuyoPairTemperamentHtml(mine, partner, { myTitle = "나의 타고난 결", partnerTitle = "상대의 타고난 결" } = {}) {
  const used = new Set();
  const a = mine ? sukuyoTemperament(mine, { compact: true, used }) : null;
  const b = partner ? sukuyoTemperament(partner, { compact: true, used }) : null;
  if (!a || !b) return "";
  const same = a.profile.headline.key === b.profile.headline.key;
  const intro = same
    ? "두 사람은 같은 숙에서 태어났어요. 관계를 보기 전에, 거울처럼 닮은 바탕부터 짚어 볼게요."
    : "관계를 보기 전에, 두 사람이 각자 어떤 결로 태어났는지부터 짚어 볼게요. 서로 다르게 움직이는 이유가 여기서 먼저 보여요.";
  return `<div data-sukuyo-pair-temperament="v4"><p style="margin:0 0 10px;color:#e2e8f0;font-size:0.9rem;line-height:1.7;word-break:keep-all;">${esc(intro)}</p>`
    + sukuyoTemperamentHtml(a, { title: same ? "두 사람의 타고난 결" : myTitle })
    + (same ? "" : sukuyoTemperamentHtml(b, { title: partnerTitle })) + "</div>";
}
