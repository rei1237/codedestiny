// Server-side allowlist. Only authored display prose is indexed. Leave the
// selection rules, birth data, card identities, scores and prices in the engines.
import { proseGroups } from "./static-prose.generated.mjs";
import { MASTER_READING_CARDS } from "../../js/core/tarot/master-reading-data.mjs";
import { SUN_RECOVERY_CARD_COPY } from "../tarot/sun-recovery-card-copy.mjs";
import { MAJOR_ANNUAL_SEEDS, getAnnualCardProfile } from "../tarot/tarot-year-data.mjs";
import { getTarotCardByAnyId } from "../tarot/tarot-cards.mjs";
import { GOD_WORK, AXIS_QUESTIONS, AXIS_MODES, COMBINATION_WORK } from "../saju/career-style/depth-copy.mjs";
import { ZODIAC_SIGN_IDS, ZODIAC_SIGN_KO, ZODIAC_SKY_COPY_KO, signAspect, elementOfSign } from "../fortune/zodiac-sky-reading.mjs";

const fields = Object.create(null);
const seen = new Map();
function add(serviceId, pages, id, label, value, fragment = false) {
  const base = value.trim();
  // Never infer that a single technical term (e.g. 명궁) is a passage.
  if (base.length < 4 || !/[가-힣]/.test(base)) return;
  const key = "static." + serviceId + "." + id.replace(/[^a-zA-Z0-9._-]/gu, c => "_" + c.codePointAt(0).toString(16));
  if (fields[key]) throw Error("중복된 결과 문구 번호 " + key);
  const normalized = base.replace(/\s+/g, " ");
  const unique = pages.filter(page => {
    const token = page + "\n" + normalized;
    const previous = seen.get(token);
    if (previous) {
      // One matching sentence on one page cannot distinguish two draw conditions.
      // Make that scope visible to the editor rather than suggesting a single card.
      if (previous !== key && !fields[previous].label.endsWith(" · 여러 조건에 공통")) {
        fields[previous].label += " · 여러 조건에 공통";
      }
      return false;
    }
    seen.set(token, key);
    return true;
  });
  if (!unique.length) return;
  fields[key] = {
    type: "text", literal: true, serviceId, page: unique[0], pages: unique,
    label, base, max: Math.max(80, base.length * 3),
    ...(fragment && base.length >= 12 ? { fragment: true } : {}),
  };
}

for (const [serviceId, pages, rows] of proseGroups) {
  // The corresponding result composers interpolate some sentences inside paragraphs.
  const combines = ["saju-reading", "saju-guardian", "ziwei-basic", "ziwei-deep", "vedic-reading", "sukuyo-day"].includes(serviceId);
  for (const [id, label, base] of rows) add(serviceId, pages, id, label, base, combines);
}

const masterParts = {
  line:"장면", core:"기본 해석", mind:"마음", daily:"오늘", love:"연애", people:"관계", reunion:"재회",
  career:"직업", money:"재물", advice:"조언", caution:"주의점",
};
const recoveryParts = { shortMessage:"한마디", meaning:"의미", shadow:"주의점", recoveryAdvice:"회복 조언" };
const annualParts = {
  annualTheme:"올해의 주제", light:"기회", shadow:"주의점", money:"재물", career:"직업", love:"연애",
  relationship:"관계", health:"건강", annualAdvice:"조언", avoid:"피할 선택",
};
for (const [code, card] of Object.entries(MASTER_READING_CARDS)) {
  for (const [dir, orientation, direction] of [["u","upright","정방향"], ["r","reversed","역방향"]]) {
    const name = card.name + " " + direction + " · ";
    const key = code + "." + dir + ".";
    for (const [part, title] of Object.entries(masterParts)) {
      add("tarot-mingri", ["/tarot/mingri/", "/ggulggul/"], key + part, "명리 타로 / " + name + title, card[dir][part], true);
    }
    for (const [part, title] of Object.entries(recoveryParts)) {
      const text = SUN_RECOVERY_CARD_COPY[code][orientation][part];
      add("tarot-healing", ["/tarot/healing/"], key + part, "태양 회복 타로 / " + name + title, text, true);
    }
    const rich = getTarotCardByAnyId(code)[orientation];
    for (const [field, title, text] of [
      ["core", "심리", rich.selfEsteemMeaning],
      ["wound", "상처", rich.woundPattern[0]],
      ["recovery", "회복", rich.recoveryAdvice[0]],
    ]) {
      add("tarot-self-esteem", ["/tarot/self-esteem/"], key + field, "자기 기준 회복 타로 / " + name + title, text, true);
    }
    if (Object.hasOwn(MAJOR_ANNUAL_SEEDS, code)) {
      // tarot-year-premium chooses the last authored sentence in each topical pool.
      for (const part of ["money", "career", "love", "caution", "advice"]) {
        const text = rich[part].at(-1);
        if (text) add("tarot-year", ["/tarot/year/"], key + "rich." + part, "천운 타로 / " + name + masterParts[part], text, true);
      }
      const annual = getAnnualCardProfile(code, orientation);
      for (const [part, title] of Object.entries(annualParts)) {
        add("tarot-year", ["/tarot/year/"], key + part, "천운 타로 / " + name + title, annual[part], true);
      }
    }
  }
}

// Materialise the same finite sign combinations as zodiacDailyReadingKo.
// Date rotation only selects a row and does not enter the editor or its keys.
const { MOON_SCENE_KO, SUN_SEASON_KO, ELEMENT_ACTION_KO, MOON_RELATION_KO, SUN_RELATION_KO } = ZODIAC_SKY_COPY_KO;
for (const sign of ZODIAC_SIGN_IDS) {
  const name = ZODIAC_SIGN_KO[sign];
  const pages = ["/fortune/today/" + sign + "/", "/fortune/tomorrow/" + sign + "/"];
  for (const other of ZODIAC_SIGN_IDS) {
    const { key, name: aspect } = signAspect(other, sign);
    for (const [body, pool] of [["달", MOON_SCENE_KO], ["태양", SUN_SEASON_KO]]) {
      pool[key].forEach((template, index) => {
        const text = template.replaceAll("{sign}", name).replace(/\{(?:moon|sun)\}/g, ZODIAC_SIGN_KO[other]);
        const label = name + " / " + body + " · " + ZODIAC_SIGN_KO[other] + " · " + aspect + " " + (index + 1);
        add("zodiac-sky", pages, [sign, body, other, index].join("."), label, text, body === "달");
      });
    }
  }
}
for (const [element, tones] of Object.entries(ELEMENT_ACTION_KO)) {
  const signs = ZODIAC_SIGN_IDS.filter(id => elementOfSign(id) === element);
  const pages = signs.flatMap(id => ["/fortune/today/" + id + "/", "/fortune/tomorrow/" + id + "/"]);
  const title = signs.map(id => ZODIAC_SIGN_KO[id]).join(" · ");
  for (const [tone, actions] of Object.entries(tones)) {
    actions.forEach((text, i) => add("zodiac-sky", pages, [element,tone,i].join("."), title + " / 행동 조언", text, true));
  }
}
for (const [body, pool] of [["달", MOON_RELATION_KO], ["태양", SUN_RELATION_KO]]) {
  const pages = ZODIAC_SIGN_IDS.flatMap(id => ["/fortune/today/" + id + "/", "/fortune/tomorrow/" + id + "/"]);
  for (const [aspect, text] of Object.entries(pool)) {
    add("zodiac-sky", pages, body + "." + aspect, "별자리 / " + body + " 관계 해설", text, true);
  }
}

for (const [id, item] of [...Object.entries(GOD_WORK), ...COMBINATION_WORK.map(row => [row.id, row])]) {
  for (const [part, label] of [["scene","일하는 모습"],["condition","조건"],["action","실천"]]) {
    add("career-style", ["/saju/career-style/"], id + "." + part, "진로 사주 / " + (item.title || id) + " · " + label, item[part], true);
  }
}
for (const [id, text] of Object.entries(AXIS_QUESTIONS)) {
  add("career-style", ["/saju/career-style/"], id + ".question", "진로 사주 / 확인 질문", text, true);
  for (const [mode, parts] of Object.entries(AXIS_MODES[id])) {
    parts.forEach((base, i) => add("career-style", ["/saju/career-style/"], [id,mode,i].join("."),
      "진로 사주 / " + (i ? "실천" : "조건"), base));
  }
}

seen.clear();
export const staticFields = Object.freeze(fields);
