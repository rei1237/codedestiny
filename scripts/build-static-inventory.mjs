// Read the same allow-listed prose as the build CMS. Never import this script,
// its TS loader or complete engine objects into the Worker or the public app.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { loadTsModule } from "./lib/load-ts-module.mjs";
import { ZODIAC_SIGN_KO } from "../lib/fortune/zodiac-sky-reading.mjs";

const output = new URL("../lib/cms/static-prose.generated.mjs", import.meta.url);
const require = createRequire(import.meta.url);
const { loadBaseEntries } = loadTsModule("app/admin/cms/_lib/base-values.ts");
const { FORTUNE_PERIOD_IDS, PERIOD_LABEL } = require("../lib/fortune/periods.ts");
const { PERIOD_READINGS } = require("../lib/fortune/period-readings.ts");
const { buildPeriodFaqs } = require("../lib/fortune/period-faqs.ts");
const { SIGN_PROFILE_DEFAULTS } = require("../lib/fortune/sign-profiles.ts");
const { koreanDailyText } = require("../lib/fortune/daily-copy.ts");
const { SUKUYO_CALENDAR_MANSIONS } = require("../lib/sukuyo-calendar.ts");
const { MANSION_DAY_ADVICE, DAY_TIER_LABEL } = require("../worker/lib/sukuyo-relation-core.js");
const { YEAR_KEYWORD_BY_TEN_GOD, WEAPON_BY_DAY_STEM, LIFE_STAGE_LINE, WEALTH_SECRET_BY_DAY_STEM } =
  require("../lib/free-saju/copy.ts");

// Two UI exports import styles. Only the four Nakshatra JS modules depend on
// extensionless TS imports that native Node ESM cannot load directly.
const ext = require.extensions;
const oldJs = ext[".js"], oldCss = ext[".css"];
ext[".css"] = () => {};
ext[".js"] = (mod, path) => /[\\/]constants[\\/]nakshatra-(?:attributes|crosswalk|expert-prose|fusion)\.js$/.test(path)
  ? ext[".ts"](mod, path) : oldJs(mod, path);

const fields = {
  personality:"성향", career:"직업", wealth:"재물", love:"연애", luckAmplification:"운의 변화", loveMarriage:"연애와 결혼",
  category:"분류", meaning:"의미", manifestation:"나타나는 모습", animalName:"동물 이름", title:"제목", subtitle:"한 줄 설명",
  attractionPoint:"매력", weakPoint:"주의점", workStyle:"업무 방식", moneyFlow:"재물 흐름", spendingPattern:"지출 습관",
  bestFit:"어울리는 상대", axis:"기질", protection:"보호", shadow:"주의점", relation:"관계", work:"일", ritual:"실천",
  core:"핵심", usagePoint:"활용", caution:"주의점", workMoney:"일과 재물", advice:"조언", symbolLine:"상징",
  archetype:"기질", attractionType:"끌리는 사람", loveStyle:"연애 방식", deepeningMoment:"가까워지는 순간",
  anxietyPoint:"불안", longTermAdvice:"오래 만나는 법", avoidPattern:"주의할 습관", spendingHabit:"소비 습관",
  savingPoint:"저축", workStrength:"일의 강점", workCaution:"일의 주의점", collaborationTip:"협업",
  essence:"본성", self:"나의 모습", people:"인간관계", money:"재물", spouse:"배우자", spousePath:"인연",
  loveNeed:"연애 욕구", loveFriction:"갈등", name:"이름", definition:"의미", focus:"핵심", strength:"강점",
  instinct:"본능", theme:"주제", opportunity:"기회", luckyHabit:"생활 습관", reading:"해석",
  nickname:"별칭", arrival:"첫 만남", temperament:"기질", relationship:"관계", secret:"비밀", keepsake:"기념품",
  convergence:"만나는 지점", divergence:"갈라지는 지점", fusionReading:"종합", line:"풀이",
};
const categories = {
  "saju-reading": ["사주", "/saju/animal-destiny/", "/saju-guardian/"],
  "saju-animal": ["동물 사주", "/saju/animal-destiny/", "/ziwei/animal-destiny/"],
  "saju-guardian": ["사주 수호신", "/saju-guardian/"],
  "sukuyo-calendar": ["숙요 달력", "/sukuyo/calendar/"],
  "sukuyo-mansion": ["숙요 본명숙", "/ggulggul/", "/sukuyo/"],
  "ziwei-basic": ["자미두수", "/ggulggul/", "/ziwei/"],
  "ziwei-deep": ["자미두수 심화", "/ziwei/chart/"],
  "vedic-reading": ["베다점", "/vedic-ai/result/", "/ggulggul/"],
  "hat-reading": ["영냥이 모자", "/yeongnyangi/room/"],
};
const roles = {
  gwan:"관성", jae:"재성", siksang:"식상", in:"인성", bigyeop:"비겁", default:"기본", Ashwini:"아슈비니",
  Sun:"태양", Moon:"달", Mars:"화성", Mercury:"수성", Jupiter:"목성", Venus:"금성", Saturn:"토성", Rahu:"라후", Ketu:"케투",
};
const groups = [];
function group(service, pages) {
  const rows = [];
  groups.push([service, pages, rows]);
  return (key, label, text) => {
    if (typeof text !== "string") throw Error("정적 문구 타입 확인 필요 " + service + "." + key);
    rows.push([key, label, text]);
  };
}
function roleName(id) {
  const parts = id.split("/");
  if (parts[0] === "faqs") return "자주 묻는 " + (parts[2] === "question" ? "질문 " : "답변 ") + (+parts[1] + 1);
  if (parts[0] === "choices") return "선택 " + (+parts[1] + 1) + (parts[2] === "label" ? " · 대사" : " · 답변");
  return fields[id] || roles[id] || ZODIAC_SIGN_KO[id.toLowerCase()] || id;
}
async function load(ns) {
  const entries = await loadBaseEntries(ns);
  if (!entries.length) throw Error("해설 원본 누락 " + ns);
  return entries;
}
try {
  for (const [service, [title, ...pages]] of Object.entries(categories)) {
    for (const { key, label, fields: data } of await load(service)) {
      const add = group(service, service === "saju-reading" && key !== "ten-god" ? pages.slice(0, 1) : pages);
      for (const [id, row] of Object.entries(data.record)) {
        const name = service.startsWith("sukuyo-") ? SUKUYO_CALENDAR_MANSIONS[id].koreanName
          : row.animalName || row.name || roleName(id);
        for (const [field, text] of Object.entries(row)) {
          const part = field === "text" ? "" : " · " + (fields[field] || field);
          add([key,id,field].join("."), title + " / " + label + " · " + name + part, text);
        }
      }
    }
  }
  // Match the crosswalk and selected override used in app/nakshatra/codex/[index].
  const { crosswalkFromSukuyo } = require("../constants/nakshatra-crosswalk.js");
  const { getFusionBySukuyo } = require("../constants/nakshatra-fusion.js");
  const { getNakshatraAttributes } = require("../constants/nakshatra-attributes.js");
  for (const [i, mansion] of SUKUYO_CALENDAR_MANSIONS.entries()) {
    const add = group("vedic-nakshatra", ["/nakshatra/codex/" + i + "/"]);
    const fusion = getFusionBySukuyo(i);
    const attrs = getNakshatraAttributes(crosswalkFromSukuyo(i).nakshatraIdx);
    const label = "나크샤트라 / " + mansion.koreanName + " · " + attrs.nameKo + " · ";
    add("eastern." + i, label + "숙요점", fusion.easternExpert);
    add("indian." + i, label + "베다점", attrs.indianExpert);
    for (const key of ["convergence", "divergence", "fusionReading"]) {
      add("fusion." + i + "." + key, label + fields[key], fusion[key]);
    }
  }
} finally {
  ext[".js"] = oldJs;
  if (oldCss) ext[".css"] = oldCss;
  else delete ext[".css"];
}

const advice = group("sukuyo-day", ["/sukuyo/calendar/"]);
for (const [id, tiers] of Object.entries(MANSION_DAY_ADVICE)) {
  for (const [tier, text] of Object.entries(tiers)) {
    advice("mansion." + id + "." + tier, "숙요 일진 / " + SUKUYO_CALENDAR_MANSIONS[id].koreanName + " · " + DAY_TIER_LABEL[tier], text);
  }
}
const signPage = (period, id) => "/fortune/" + period + "/" + id + "/";
for (const {key, label, fields: data} of await load("fortune-sign")) {
  const add = group("fortune-sign", FORTUNE_PERIOD_IDS.filter(p => p !== "tomorrow").map(p => signPage(p,key)));
  for (const [field, row] of Object.entries(data.record)) {
    if (field !== "reading" && !field.startsWith("faqs/")) add(key + "." + field, label + " / " + roleName(field), row.text);
  }
  for (const [period, text] of Object.entries(PERIOD_READINGS[key])) {
    const pages = [signPage(period, key)];
    if (period === "tomorrow") pages.push("/fortune/tomorrow/");
    group("fortune-sign", pages)(key + "." + period, label + " / " + PERIOD_LABEL[period] + " 해석", text);
  }
}
// Shared background questions are already included in buildPeriodFaqs. Group
// identical answers by their actual pages so a single edit can cover all uses.
const questions = new Map();
for (const profile of SIGN_PROFILE_DEFAULTS) {
  for (const period of FORTUNE_PERIOD_IDS) {
    buildPeriodFaqs(profile, period).forEach((faq, i) => {
      for (const field of ["question", "answer"]) {
        const value = faq[field];
        if (!questions.has(value)) questions.set(value, {
          id: [profile.id,period,i,field].join("."), pages: [], label: roleName("faqs/" + i + "/" + field),
        });
        questions.get(value).pages.push(signPage(period,profile.id));
      }
    });
  }
}
for (const [text, {id, pages, label}] of questions) group("fortune-faq", pages)(id, "띠·별자리 운세 / " + label, text);
for (const {key, label, fields: data} of await load("daily-fortune")) {
  const sky = key === "overall" || key === "planet";
  const signs = SIGN_PROFILE_DEFAULTS.filter(s => !sky || s.kind === "zodiac");
  for (const [i, row] of Object.entries(data.record)) {
    const next = koreanDailyText(row.text, "tomorrow");
    const paths = period => signs.map(s => signPage(period, s.id));
    const pages = paths("today");
    if (next === row.text) pages.push(...paths("tomorrow"));
    const title = "날짜별 운세 / " + label + " · " + (+i + 1);
    group("daily-fortune", pages)(key + "." + i, title, row.text);
    if (next !== row.text) group("daily-fortune", paths("tomorrow"))(key + "." + i + ".tomorrow", title + " · 내일", next);
  }
}
for (const {key, label, fields: data} of await load("phrase-pool")) {
  const pages = ["/lock-screen-fortune/"];
  if (key === "affirmations") pages.push("/app/home-widget/");
  const add = group("phrase-pool", pages);
  const widget = key === "flowers" ? group("phrase-pool", ["/app/home-widget/"]) : null;
  data.items.forEach((item, i) => {
    const [first, second] = item.split("|");
    const text = key === "flowers" ? second : first;
    add(key + "." + i, "잠금화면 / " + label + " · " + (key === "flowers" ? first : i + 1), text);
    if (widget) widget("widget." + i, "홈 위젯 / " + label + " · " + first, first + " · " + second);
  });
}
const free = group("free-saju", ["/saju/free/"]);
for (const [key, label, table] of [
  ["year","올해의 기운",YEAR_KEYWORD_BY_TEN_GOD], ["weapon","일간",WEAPON_BY_DAY_STEM],
  ["stage","십이운성",LIFE_STAGE_LINE], ["wealth","재물",WEALTH_SECRET_BY_DAY_STEM],
]) {
  for (const [id, row] of Object.entries(table)) {
    for (const field of ["title", "line"]) {
      free([key,id,field].join("."), "만세력 / " + label + " · " + id + " · " + fields[field], row[field]);
    }
  }
}

// Keep per-group paths shared in the Worker module, and one sentence per line in the diff.
const source = "// Generated by scripts/build-static-inventory.mjs. Korean display prose only.\nexport const proseGroups = [\n" +
  groups.map(([service, pages, rows]) => "  [" + JSON.stringify(service) + "," + JSON.stringify(pages) + ",[\n" +
    rows.map(row => "    " + JSON.stringify(row)).join(",\n") + "\n  ]]").join(",\n") + "\n];\n";
if (process.argv.includes("--check")) {
  if (readFileSync(output, "utf8").replaceAll("\r\n", "\n") !== source) throw Error("node scripts/build-static-inventory.mjs 실행 필요");
} else writeFileSync(output, source);
console.log("빌드 CMS 원문 " + groups.reduce((count, group) => count + group[2].length, 0) + "건 확인");
