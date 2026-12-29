// 홈 "오늘의 운세" 허브 — GET /api/fortune/today-hub
//
// 프로필 카드의 생년 정보를 받아 사주·숙요점·베다점·수비학 **네 점술의 기존 엔진을 그대로 돌려**
// 오늘의 길흉을 낸다. 이 파일에는 점술 로직이 없다 — 배선만 한다.
//
//   사주   calculateLifeBookAiSaju(명식 정본) + judgeSajuDayFortune(일진 길흉)
//   숙요점 음력 월숙표(selectNatalMansionRule) + judgeDayFortune — 본명숙과 오늘의 숙이 같은 방식이다
//   베다점 Swiss Ephemeris 시데리얼 달 + assembleTodayMoon(= /api/nakshatra/today 와 동일 경로)
//   수비학 lib/numerology/personal-day.mjs(= Threads 20:30 수비학 글과 같은 계산)
//
// 무료·무인증이다. 결제 게이트도 로그인 요구도 걸지 않는다(홈 퍼널 최상단).
// 개인 생년이 쿼리에 실리므로 응답은 private 캐시만 허용한다.
//
// 🔴 베다는 Swiss WASM 이 필요해 실패할 수 있다. 그때 세 장을 통째로 버리지 않고
//    vedic: null 로 내려 나머지 두 장은 살린다(홈 첫 화면이 통째로 비는 것을 막는다).
//
// 응답의 두 축:
//   birth 유무   있으면 개인 길흉(등급·점수·십성 관계·타라발라), 없으면 날짜만으로 참인 부분만.
//                birth 를 아예 안 준 것은 공개 모드이고, **형식이 틀린 것만** 400 이다.
//   detail=1     각 점술의 sections(전문 상세)를 함께 싣는다. 플래그가 없으면 홈 카드용
//                highlights(≤3)까지만 실어 홈 payload 를 가볍게 유지한다.
//   only=number  birth 가 있을 때만 읽는다. /today 수비학 탭에서 프로필 없는 방문자가 생년월일만 넣었을 때
//                수비학 카드 하나만 계산한다(사주·숙요·베다는 그 입력으로 개인화하지 않는다 — 생시·성별이 없다).
//                birth 없는 요청에서는 무시한다: 공개 모드 캐시 키에 only 가 없어 한 장짜리 응답이 전체 키에 굳는다.

// 🔴 음력일은 화면 표시 메타데이터에만 사용한다. 27수는 공통 코어가 월숙표로 정한다(sukuyo-lunar-table.js).
// 🔴 일주는 한국 음양력 코어에서 잡는다. 값은 안 움직인다 — 정오 일주는 lunar-javascript 와
// 코어가 표본 7,224건(1950~2035)에서 전건 일치한다(실측 2026-08-27). 달력 축을 하나로 두는 것이 목적이다.
import { BRANCH_HANJA, STEM_HANJA, ganji, lunarToSolar, solarToLunar } from "../../lib/korean-calendar/index.js";
import { getRoutePath, json, methodNotAllowed, notFound } from "../lib/http.js";
import { calculateLifeBookAiSaju } from "../lib/life-book-ai-saju.js";
import { judgeSajuDayFortune } from "../lib/saju-day-fortune.js";
import { hubVoice } from "../lib/today-hub-voice.js";
import { sajuAuthorityOn } from "../lib/saju-authority-consumer.js";
import { remedyFactsOn } from "../lib/engine-rollout.js";
import { applyMansionRule, buildSukuyoFromMoonLongitude, calculateSukuyoForMoment } from "../lib/sukuyo-astronomy.js";
import { selectNatalMansionRule } from "../lib/natal-mansion.js";
import { judgeDayFortune } from "../lib/sukuyo-relation-core.js";
import { assembleTodayMoon } from "../lib/nakshatra-codex.js";
import { computeTodaySky } from "../lib/today-sky.js";
import { primeCmsRecords } from "../lib/cms-records.js";
import { readCmsThroughCache } from "../lib/cms-cache.js";
import { buildTodaySajuDetail, buildTodaySajuPublic } from "../lib/today-saju-detail.js";
import { buildTodaySukuyoDetail, buildTodaySukuyoPublic } from "../lib/today-sukuyo-detail.js";
import { buildTodayVedicDetail, buildTodayVedicPublic } from "../lib/today-vedic-detail.js";
import { buildTodayNumberDetail, buildTodayNumberPublic } from "../lib/today-number-detail.js";
import { getNakshatraAttributes } from "../../constants/nakshatra-attributes.js";
import { CROSSWALK_OFFSET } from "../../constants/nakshatra-crosswalk.js";

import { hubDay, labelHubPeriod } from "../../lib/fortune/hub-period.mjs";
import { buildTemperamentParts } from "../../lib/saju/temperament-headline.mjs";
import { STATIC_JUDGEMENT_EDITION, decideReadingEdition } from "../../lib/consultation/reading-edition.mjs";


// 공개 모드(생년 없음) 응답의 엣지 캐시 수명. 아래 Cache-Control: public, max-age=1800 과 같은 값이라
// 클라이언트가 보던 신선도 계약은 그대로다. 이 라우트는 DB 를 안 쓰지만 스위스 천문 서브리퀘스트와
// 사주·숙요 계산 때문에 콜드 3.2초·웜 0.8초가 걸린다(실측 2026-08-21, code-destiny.com).
const PUBLIC_HUB_CACHE_TTL_SECONDS = 1800;
const PUBLIC_HUB_STALE_TTL_SECONDS = 3600;

const TODAY_LOCALE_COPY = {
  en: {
    "사주": "Saju", "숙요점": "Sukuyo", "베다점": "Vedic", "오늘의 수": "Today's mansion",
    "오늘의 달자리": "Today's Moon mansion", "오늘의 운세": "Today's Fortune", "오늘 하루의 흐름": "Today's overall flow",
    "대길": "Very auspicious", "길": "Auspicious", "중립": "Neutral", "주의": "Caution", "흉": "Challenging",
    "지금의 흐름": "Current flow", "오늘의 핵심": "Today's focus", "관계": "Relationship", "조언": "Advice",
    "본명수": "birth mansion", "지배성": "ruling planet", "운세": "fortune", "화(化) 기운": "transformation energy",
  },
  ja: {
    "사주": "四柱推命", "숙요점": "宿曜", "베다점": "ヴェーダ占星術", "오늘의 수": "今日の宿",
    "오늘의 달자리": "今日の月宿", "오늘의 운세": "今日の運勢", "오늘 하루의 흐름": "今日の流れ",
    "대길": "大吉", "길": "吉", "중립": "中立", "주의": "注意", "흉": "慎重に",
    "지금의 흐름": "今の流れ", "오늘의 핵심": "今日のポイント", "관계": "関係", "조언": "アドバイス",
    "본명수": "本命宿", "지배성": "支配星", "운세": "運勢", "화(化) 기운": "化の気",
  },
  "zh-CN": {
    "사주": "四柱推命", "숙요점": "宿曜", "베다점": "吠陀占星术", "오늘의 수": "今日宿曜",
    "오늘의 달자리": "今日月宿", "오늘의 운세": "今日运势", "오늘 하루의 흐름": "今日整体走势",
    "대길": "大吉", "길": "吉", "중립": "中立", "주의": "注意", "흉": "谨慎",
    "지금의 흐름": "当前走势", "오늘의 핵심": "今日重点", "관계": "关系", "조언": "建议",
    "본명수": "本命宿", "지배성": "守护星", "운세": "运势", "화(化) 기운": "化气",
  },
  "zh-TW": {
    "사주": "四柱推命", "숙요점": "宿曜", "베다점": "吠陀占星術", "오늘의 수": "今日宿曜",
    "오늘의 달자리": "今日月宿", "오늘의 운세": "今日運勢", "오늘 하루의 흐름": "今日整體走勢",
    "대길": "大吉", "길": "吉", "중립": "中立", "주의": "注意", "흉": "謹慎",
    "지금의 흐름": "目前走勢", "오늘의 핵심": "今日重點", "관계": "關係", "조언": "建議",
    "본명수": "本命宿", "지배성": "守護星", "운세": "運勢", "화(化) 기운": "化氣",
  },
};

function requestLocale(request) {
  const url = new URL(request.url);
  const raw = request.headers.get("x-code-destiny-locale") || url.searchParams.get("locale") || "ko";
  const normalized = String(raw).toLowerCase();
  if (normalized === "en" || normalized.startsWith("en-")) return "en";
  if (normalized === "ja" || normalized.startsWith("ja-")) return "ja";
  if (["zh-tw", "zh_hant", "zh-hant"].includes(normalized)) return "zh-TW";
  if (["zh", "zh-cn", "zh_hans", "zh-hans"].includes(normalized)) return "zh-CN";
  return "ko";
}

function localizeTodayPayload(value, locale) {
  if (locale === "ko" || !value || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => localizeTodayPayload(item, locale));
  const replacements = TODAY_LOCALE_COPY[locale] || {};
  const translate = (text) => Object.entries(replacements).reduce((out, [from, to]) => out.split(from).join(to), text);
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, typeof child === "string" ? translate(child) : localizeTodayPayload(child, locale)]));
}

// 타라발라 9구간 tier → 숙요·사주와 같은 5티어 어휘. 세 점술이 서로 다른 등급 이름을
// 쓰면 한 화면에서 비교가 안 된다. Janma(mixed)는 "본디 자리"라 양날 — pivotal 로 읽는다.
const TARA_TIER_TO_DAY_TIER = {
  mixed: "pivotal",
  auspicious: "auspicious",
  caution: "caution",
  "great-caution": "great-caution",
};

const DAY_TIER_LABEL = {
  pivotal: "특별한 날",
  "great-auspicious": "대길일",
  auspicious: "길일",
  caution: "주의일",
  "great-caution": "흉일",
};

// 타라발라 구간별 점수. judgeDayFortune(22~92)·judgeSajuDayFortune(12~96)과 같은 스케일로
// 맞춰 세 카드의 점수를 나란히 읽을 수 있게 한다.
const TARA_SCORE = {
  Janma: 78, Sampat: 90, Vipat: 34, Kshema: 84, Pratyari: 38,
  Sadhaka: 82, Vadha: 22, Mitra: 80, "Ati-Mitra": 88,
};


function dateKey({ year, month, day }) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// 본명 나크샤트라 이름. assembleTodayMoon 이 타라발라를 잴 때 쓰는 것과 같은 대응
// (본명수 index + CROSSWALK_OFFSET) % 27 을 그대로 따른다 — 여기서 다른 규칙을 쓰면 두 값이 어긋난다.
// 월숙표로 정한 본명숙은 달 자리와 다른 달력이므로 그때는 실제 본명 나크샤트라(natalNakshatraIndex)를 쓴다.
function natalNakshatraNameKo(natalMansionIndex, natalNakshatraIndex = null) {
  if (!Number.isInteger(natalMansionIndex)) return "";
  const attrs = getNakshatraAttributes(natalNakshatraIndex ?? (natalMansionIndex + CROSSWALK_OFFSET) % 27);
  return attrs ? attrs.nameKo : "";
}

function clean(value) {
  return String(value == null ? "" : value).trim();
}

// 프로필 카드가 넘기는 값만 받는다(양력/음력/윤달). 그 외는 양력으로 읽는다.
function normalizeCalendarType(raw) {
  const token = clean(raw).toLowerCase();
  if (token === "lunar_leap" || token === "lunar-leap") return "lunar_leap";
  if (token === "lunar" || token.includes("음")) return "lunar";
  return "solar";
}

// birth 가 아예 없으면 공개 모드(null), 있는데 형식이 틀리면 거부(false).
// 두 경우를 한 값으로 뭉뚱그리면 "생년 없이 들어온 방문자"와 "잘못 만든 링크"를 구분할 수 없다.
function parseBirthQuery(query) {
  const birth = clean(query.get("birth"));
  if (!birth) return null;
  const match = birth.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) return false;

  const timeRaw = clean(query.get("time"));
  const timeMatch = timeRaw.match(/^(\d{1,2}):(\d{2})$/);
  const hour = timeMatch ? Number(timeMatch[1]) : 12;
  const minute = timeMatch ? Number(timeMatch[2]) : 0;
  const timeUnknown = !timeMatch || hour > 23 || minute > 59;

  return {
    year,
    month,
    day,
    hour: timeUnknown ? 12 : hour,
    minute: timeUnknown ? 0 : minute,
    timeUnknown,
    birthDate: birth,
    birthTime: timeUnknown ? "" : `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    calendarType: normalizeCalendarType(query.get("cal")),
    gender: clean(query.get("gender")).toLowerCase() === "male" ? "male" : "female",
  };
}

// 화면 표시용 음력 변환. 숙요 판정 자체는 공통 Swiss 황경 계산 결과를 사용한다.
// 프로필이 음력으로 입력됐으면 변환하지 않고 그대로 쓴다.
function toLunarParts(input) {
  if (input.calendarType === "lunar" || input.calendarType === "lunar_leap") {
    return { month: input.month, day: input.day, isLeap: input.calendarType === "lunar_leap" };
  }
  // 생시는 음력일을 바꾸지 않는다(실측: 0~23시 전부 같은 음력일) — 날짜만 넘긴다.
  const lunar = solarToLunar(input.year, input.month, input.day);
  if (!lunar) throw new Error(`korean-calendar core returned no lunar date for ${input.year}-${input.month}-${input.day}`);
  return { month: lunar.lunarMonth, day: lunar.lunarDay, isLeap: lunar.isLeapMonth };
}

function todayDayPillar(today) {
  // 일주는 정오 기준으로 잡는다(자시 경계에서 하루가 튀지 않게 — 숙요 달력과 같은 관례).
  const core = ganji({ year: today.year, month: today.month, day: today.day, hour: 12, minute: 0 });
  if (!core) {
    // today 는 지금 날짜라 코어 지원 범위(1900~2100) 안이다. 여기 오면 표가 깨진 것이다.
    throw new Error(`korean-calendar core returned no ganji for ${today.year}-${today.month}-${today.day}`);
  }
  return { stem: STEM_HANJA[core.day.stemIndex], branch: BRANCH_HANJA[core.day.branchIndex] };
}

// detail=1 이 아니면 sections 를 싣지 않는다(홈 payload 를 가볍게 유지).
function withDepth(card, depth, wantDetail) {
  if (!card) return null;
  const out = { ...card, highlights: depth?.highlights || [] };
  if (wantDetail) out.sections = depth?.sections || [];
  return out;
}

// 오늘 카드 위에 얹는 타고난 결 한 줄(월령 기준 일간, 상담·종합 사주와 같은 원본). 판정은 바꾸지 않는다(3-1b).
function natalTemperament(natal) {
  const parts = buildTemperamentParts({ dayStem: String(natal?.dayPillar || "")[0], monthBranch: String(natal?.monthPillar || "")[1] });
  return parts ? { label: parts.label, line: parts.scene } : null;
}

function buildSaju(input, today, wantDetail, { approvedStrength = false, remedyCase = false, remedyElement = false, favoured = false, temperament = false, sajuBirthPlace } = {}) {
  const dayPillar = todayDayPillar(today);
  if (!input) {
    const publicCard = buildTodaySajuPublic(dayPillar);
    if (!publicCard) return null;
    return {
      system: "saju",
      label: "사주",
      anchor: publicCard.anchor,
      headline: publicCard.headline,
      body: publicCard.body,
      tier: null,
      tierLabel: null,
      score: null,
      detail: "",
      personalized: false,
      highlights: publicCard.highlights,
      ...(wantDetail ? { sections: publicCard.sections } : {}),
    };
  }

  const natal = calculateLifeBookAiSaju({
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    birthTimeUnknown: input.timeUnknown,
    ...(sajuBirthPlace && { birthPlace: sajuBirthPlace }),
    calendarType: input.calendarType === "solar" ? "solar" : "lunar",
    isLeapMonth: input.calendarType === "lunar_leap",
    gender: input.gender,
  });
  const verdict = judgeSajuDayFortune(natal, dayPillar, { approvedStrength, favoured });
  if (!verdict) return null;
  const depth = buildTodaySajuDetail({ verdict, natal, remedyYear: remedyCase && wantDetail ? today.year : null, favoured });
  const natalLine = temperament ? natalTemperament(natal) : null;
  return withDepth({
    system: "saju",
    label: "사주",
    anchor: verdict.anchor,
    headline: verdict.headline,
    body: verdict.advice,
    tier: verdict.tier,
    tierLabel: verdict.tierLabel,
    score: verdict.score,
    detail: `내 일간 ${verdict.dayMasterKo}(${verdict.dayMaster}) · 오늘 ${verdict.tenGod}`,
    personalized: true,
    // 두루마리의 색·숫자가 "보완할 기운"과 같은 오행을 쓰게 하는 근거. 그 화면은 한국어에만 있다(lib/fortune/scroll-lucky.mjs).
    ...(remedyElement && depth.remedy ? { remedy: depth.remedy } : {}),
    ...(natalLine ? { temperament: natalLine } : {}),
  }, depth, wantDetail);
}

function buildSukuyo(natalIndex, natalSukuyo, todaySukuyo, wantDetail) {
  if (!todaySukuyo) return null;

  if (natalIndex == null) {
    const publicCard = buildTodaySukuyoPublic(todaySukuyo);
    if (!publicCard) return null;
    return {
      system: "sukuyo",
      label: "숙요점",
      anchor: publicCard.anchor,
      // 오늘(12:00 KST) 달의 숙 0-based 인덱스 — 잠금화면이 자체 추정 대신 이 값을 쓴다.
      mansionIndex: todaySukuyo.index,
      headline: publicCard.headline,
      body: publicCard.body,
      tier: null,
      tierLabel: null,
      score: null,
      detail: "",
      personalized: false,
      highlights: publicCard.highlights,
      ...(wantDetail ? { sections: publicCard.sections } : {}),
    };
  }

  const verdict = judgeDayFortune(natalIndex, todaySukuyo.index);
  if (!verdict) return null;
  return withDepth({
    system: "sukuyo",
    label: "숙요점",
    anchor: `오늘의 수(宿) · ${todaySukuyo.nameKo}(${todaySukuyo.nameHan})`,
    mansionIndex: todaySukuyo.index,
    headline: verdict.headline,
    body: verdict.advice,
    tier: verdict.tier,
    tierLabel: verdict.tierLabel,
    score: verdict.score,
    detail: `내 본명수 대비 ${verdict.relationType}(${verdict.relationTypeHan})`,
    personalized: true,
  }, buildTodaySukuyoDetail({ verdict, todayMansion: todaySukuyo, natalMansion: natalSukuyo }), wantDetail);
}

function buildVedic(sky, natalSukuyoName, wantDetail) {
  if (!sky) return null;
  const tara = sky.todayMoon?.personal?.taraBala;
  const nakshatra = sky.todayMoon?.todayNakshatra;

  // 판창가는 태양 황경이 있어야 나온다. 없으면 개인 카드는 타라 발라만으로 그대로 살리고
  // (기존 동작), 공개 모드만 포기한다.
  if (!tara || !nakshatra) {
    if (!sky.panchanga) return null;
    const publicCard = buildTodayVedicPublic({ panchanga: sky.panchanga, moonLon: sky.moonLon });
    if (!publicCard) return null;
    return {
      system: "vedic",
      label: "베다점",
      anchor: publicCard.anchor,
      headline: publicCard.headline,
      body: publicCard.body,
      tier: null,
      tierLabel: null,
      score: null,
      detail: "",
      personalized: false,
      highlights: publicCard.highlights,
      ...(wantDetail ? { sections: publicCard.sections } : {}),
    };
  }

  const tier = TARA_TIER_TO_DAY_TIER[tara.tier] || "auspicious";
  return withDepth({
    system: "vedic",
    label: "베다점",
    anchor: `오늘의 달자리 · ${nakshatra.nameKo || nakshatra.nameEn} (지배성 ${nakshatra.lordKo})`,
    headline: `${tara.ko} — ${DAY_TIER_LABEL[tier]}`,
    body: tara.desc,
    tier,
    tierLabel: DAY_TIER_LABEL[tier],
    score: TARA_SCORE[tara.key] || 60,
    detail: `내 본명 별자리에서 ${tara.count}번째 자리${natalSukuyoName ? ` · 본명수 ${natalSukuyoName}` : ""}`,
    personalized: true,
  }, buildTodayVedicDetail({
    panchanga: sky.panchanga,
    moonLon: sky.moonLon,
    taraBala: tara,
    natalNakshatraKo: sky.natalNakshatraKo,
  }), wantDetail);
}

// 수비학은 양력 날짜의 수를 쓴다. 음력 프로필은 양력으로 바꾼 생월·생일로 계산한다.
function solarBirthMonthDay(input) {
  if (input.calendarType === "solar") return { month: input.month, day: input.day };
  const solar = lunarToSolar(input.year, input.month, input.day, input.calendarType === "lunar_leap");
  return solar ? { month: solar.month, day: solar.day } : null;
}

function buildNumber(input, today, wantDetail) {
  const base = { system: "number", label: "수비학", tier: null, tierLabel: null, score: null };
  if (!input) {
    const publicCard = buildTodayNumberPublic(today);
    if (!publicCard) return null;
    return withDepth({ ...base, anchor: publicCard.anchor, headline: publicCard.headline, body: publicCard.body, detail: "", personalized: false }, publicCard, wantDetail);
  }
  const birth = solarBirthMonthDay(input);
  const card = birth ? buildTodayNumberDetail(birth, today) : null;
  if (!card) return null;
  return withDepth({ ...base, anchor: card.anchor, headline: card.headline, body: card.body, detail: card.detail, personalized: true }, card, wantDetail);
}

// 오늘 하늘(해·달의 시데리얼 황경 + 판창가 + 타라발라).
// Swiss 가 죽어도 나머지 두 점술은 살려야 하므로 예외를 삼킨다.
async function resolveTodaySky(env, today, natalIndex, requestUrl, natalNakshatraIndex = null) {
  try {
    const sky = await computeTodaySky(env, today, { requestUrl });
    if (!sky) return null;
    const { moonLon, sunLon, panchanga } = sky;
    const lunar = solarToLunar(today.year, today.month, today.day);
    if (!lunar) return null;
    const todayMoon = assembleTodayMoon({
      moonLon,
      lunar: { month: lunar.lunarMonth, day: lunar.lunarDay, isLeap: lunar.isLeapMonth },
      myMansionIndex: natalIndex,
      myNakshatraIndex: natalNakshatraIndex,
    });
    return { moonLon, sunLon, todayMoon, panchanga, natalNakshatraKo: natalNakshatraNameKo(natalIndex, natalNakshatraIndex) };
  } catch (error) {
    console.warn("[today-hub-vedic-skip]", String(error?.message || error).slice(0, 200));
    return null;
  }
}

// 세 체계가 모두 실패하면 null 을 돌려준다(호출부가 503 으로 바꾼다).
// 🔴 실패를 payload 로 돌려주면 안 된다 — 공개 모드는 이 반환값을 30분 캐시하므로 실패가 굳는다.
async function buildTodayHubPayload(request, env, input, wantDetail, onlyNumber = false, today = hubDay()) {
  if (onlyNumber) {
    const number = buildNumber(input, today, wantDetail);
    if (!number) return null;
    return localizeTodayPayload({ ok: true, date: dateKey(today), personalized: true, systems: { number } }, requestLocale(request));
  }
  // 액땜 카드는 한국어 화면만 그린다(components/fortune/remedy). 다른 로케일 응답에는 섹션을 싣지 않는다.
  const remedy = requestLocale(request) === "ko";
  const { saju, sukuyo, vedic, number } = await buildTodayFortunes(env, input, today, { requestUrl: request.url, wantDetail, remedy, hub: true });

  // 수비학은 계산이 실패할 일이 거의 없어 "모두 실패" 판정에 넣지 않는다 — 넣으면 Swiss·사주가 다 죽어도
  // 한 장짜리 응답이 공개 캐시에 30분 굳는다.
  if (!saju && !sukuyo && !vedic) return null;

  return localizeTodayPayload({
    ok: true,
    date: dateKey(today),
    personalized: Boolean(input),
    systems: { saju, sukuyo, vedic, number },
  }, requestLocale(request));
}

// 네 점술의 오늘 카드(한국어 원문). 허브와 영냥이 자유질문 근거가 같은 하늘과 명식을 쓴다.
// hub 는 오늘의 운세 화면만 켠다 — 사주 길흉과 보완할 기운이 승인 엔진의 용신을 따르고, 문장을 화면 말투로 바꾼다.
// 영냥이 근거는 켜지 않는다: 질문 근거가 바뀌면 상담 결과가 바뀐다(__tests__/ui/yeongnyangi-reading-invariance.test.mjs).
// 체계별 실패는 null 로 돌려주고, 모두 실패했는지는 호출부가 판정한다.
// remedy 는 한국어 허브 화면만 켠다 — 보완할 기운(saju.remedy)은 늘 붙고, 액땜 섹션은 SAJU_REMEDY_FACTS_V1 의 today-saju 가 켜졌을 때 detail=1 개인 응답에만 붙고,
// 영냥이 자유질문 근거(daily-cross)는 이 옵션을 넘기지 않아 섹션이 들어가지 않는다.
// 타고난 결 한 줄(saju.temperament)은 한국어 허브 화면에서 4판(고정 판정 판)이 팔리기 시작한 뒤에만 붙는다(3-1b).
export async function buildTodayFortunes(env, input, today, { requestUrl, wantDetail = false, remedy = false, hub = false, now = Date.now(), sajuBirthPlace } = {}) {
  // 숙요 본명수별 조언 표의 CMS 오버라이드를 judgeDayFortune 호출 전에 채운다.
  // 실패해도 내부에서 삼키고 코드 기본값으로 진행한다(기본 숙요점과 같은 관례).
  await primeCmsRecords(env);

  let saju = null;
  try {
    saju = buildSaju(input, today, wantDetail, {
      sajuBirthPlace,
      approvedStrength: sajuAuthorityOn(env),
      remedyCase: remedy && remedyFactsOn(env, "today-saju"),
      remedyElement: remedy,
      favoured: hub,
      temperament: hub && remedy && decideReadingEdition([now]) >= STATIC_JUDGEMENT_EDITION,
    });
  } catch (error) {
    console.warn("[today-hub-saju-skip]", String(error?.message || error).slice(0, 200));
  }

  // 본명숙 계산도 천문 자료를 읽는다. 이 단계가 실패해도 독립적인 사주와 수비학은 유지한다.
  let sukuyo = null;
  let vedic = null;
  try {
    const todayLunar = toLunarParts({ ...today, hour: 12, minute: 0, calendarType: "solar" });
    const mansionRule = selectNatalMansionRule(env, hub ? "fortune-today" : "yeongnyangi");
    const natalSukuyo = input
      ? await calculateSukuyoForMoment(env, {
        ...input,
        timezoneOffset: 9,
        birthTimeKnown: !input.timeUnknown,
      }, { requestUrl, mansionRule })
      : null;
    const natalIndex = Number.isInteger(Number(natalSukuyo?.index)) ? Number(natalSukuyo.index) : null;
    const sky = await resolveTodaySky(env, today, natalIndex, requestUrl, natalSukuyo?.rule ? natalSukuyo.nakshatraIndex : null);
    const todaySukuyo = sky?.moonLon != null
      ? applyMansionRule(buildSukuyoFromMoonLongitude(sky.moonLon, { lunarMonth: todayLunar.month, lunarDay: todayLunar.day, isLeapMonth: todayLunar.isLeap }), mansionRule, { ...today, birthTimeKnown: false })
      : null;
    sukuyo = buildSukuyo(natalIndex, natalSukuyo, todaySukuyo, wantDetail);
    vedic = buildVedic(sky, natalSukuyo?.nameKo ? `${natalSukuyo.nameKo}수` : "", wantDetail);
  } catch {
    console.warn("[today-hub-astronomy-skip]");
  }
  let number = null;
  try {
    number = buildNumber(input, today, wantDetail);
  } catch (error) {
    console.warn("[today-hub-number-skip]", String(error?.message || error).slice(0, 200));
  }
  const cards = { saju, sukuyo, vedic, number };
  return hub ? hubVoice(cards) : cards;
}

function todayHubUnavailable(request) {
  const locale = requestLocale(request);
  return json({
    ok: false,
    code: "TODAY_HUB_UNAVAILABLE",
    message: ({ en: "Today's fortune could not be calculated. Please try again shortly.", ja: "今日の運勢を計算できませんでした。しばらくしてからもう一度お試しください。", "zh-CN": "无法计算今日运势，请稍后再试。", "zh-TW": "無法計算今日運勢，請稍後再試。" }[locale] || "오늘의 운세를 계산하지 못했습니다. 잠시 후 다시 시도해 주세요."),
  }, { status: 503 });
}

async function handleTodayHub(request, env) {
  const url = new URL(request.url);
  const input = parseBirthQuery(url.searchParams);
  // 형식이 틀린 birth 만 거부한다. 아예 없는 것(null)은 공개 모드다.
  if (input === false) {
    return json({
      ok: false,
      code: "INVALID_BIRTH",
      message: "생년월일 형식이 올바르지 않습니다(birth=YYYY-MM-DD).",
    }, { status: 400 });
  }
  const wantDetail = clean(url.searchParams.get("detail")) === "1";
  const period = url.searchParams.get("period") || "today";
  if (!["today", "tomorrow"].includes(period)) return json({ ok: false, code: "INVALID_PERIOD" }, { status: 400 });
  const targetDay = hubDay(period);
  const label = payload => labelHubPeriod(payload, period, requestLocale(request));

  // 🔴 생년이 쿼리에 실린 개인화 응답은 공유 캐시에 **절대** 올리지 않는다. 올리는 순간 다음 방문자가
  //    남의 사주를 받는다. 캐시 분기는 input 이 없을 때 하나뿐이며 verify:public-api-edge-cache 가
  //    이 조건을 단언한다.
  if (input) {
    const onlyNumber = clean(url.searchParams.get("only")) === "number";
    const payload = label(await buildTodayHubPayload(request, env, input, wantDetail, onlyNumber, targetDay));
    if (!payload) return todayHubUnavailable(request);
    return json(payload, { headers: { "Cache-Control": "private, max-age=1800" } });
  }

  // 공개 모드는 개인 정보가 없어 모두에게 같은 응답이다. 날짜(KST)가 키에 들어가므로 자정이 지나면
  // 자연히 새 키가 되고, 옛 키는 TTL 로 사라진다.
  let loaded = false;
  try {
    const locale = requestLocale(request);
    const { value, stale } = await readCmsThroughCache({
      key: `today-hub:v1:${locale}:${period}:${dateKey(targetDay)}:${wantDetail ? "detail" : "summary"}`,
      ttlSeconds: PUBLIC_HUB_CACHE_TTL_SECONDS,
      staleTtlSeconds: PUBLIC_HUB_STALE_TTL_SECONDS,
      load: async () => {
        loaded = true;
        const payload = await buildTodayHubPayload(request, env, null, wantDetail, false, targetDay);
        // throw 해야 캐시에 안 들어간다. 직전에 성공한 값이 있으면 아래 stale 로 살아난다.
        if (!payload) throw new Error("TODAY_HUB_UNAVAILABLE");
        return label(payload);
      },
    });
    return json(value, {
      headers: {
        "Cache-Control": "public, max-age=1800",
        // stale 은 "계산이 실패해 옛 값을 냈다" 는 뜻이다. 안 붙이면 캐시가 장애를 정상처럼 가린다.
        "X-CD-Cache": loaded ? "miss" : stale ? "stale" : "hit",
      },
    });
  } catch (error) {
    // 위 sentinel 만 503 으로 바꾼다. 나머지 예외는 handleFortuneTodayRoutes 의 500 경로로 보낸다.
    if (String(error?.message || "") === "TODAY_HUB_UNAVAILABLE") return todayHubUnavailable(request);
    throw error;
  }
}

export async function handleFortuneTodayRoutes(request, env) {
  const path = getRoutePath(request, "/api/fortune");
  if (path !== "/today-hub") return notFound();
  if (request.method !== "GET") return methodNotAllowed();
  try {
    return await handleTodayHub(request, env);
  } catch (error) {
    console.error("[today-hub-error]", error);
    const locale = requestLocale(request);
    return json({
      ok: false,
      code: "TODAY_HUB_FAILED",
      message: ({ en: "Today's fortune could not be calculated. Please try again shortly.", ja: "今日の運勢を計算できませんでした。しばらくしてからもう一度お試しください。", "zh-CN": "无法计算今日运势，请稍后再试。", "zh-TW": "無法計算今日運勢，請稍後再試。" }[locale] || "오늘의 운세를 계산하지 못했습니다. 잠시 후 다시 시도해 주세요."),
    }, { status: 500 });
  }
}
