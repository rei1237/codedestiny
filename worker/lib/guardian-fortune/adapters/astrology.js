import { expertSolarBirthDate, pickExpertFields, westernTransitAspects } from "../expert-evidence.js";
import { getSwissWesternChart } from "../../swiss-ephemeris.js";
import { nonEmptyText, text } from "../../guardian-fortune-adapter-utils.js";

function planetSign(chart, name) {
  const planet = chart?.planets?.[name] || chart?.planets?.[name.toLowerCase()] || {};
  return nonEmptyText(planet.signKo || planet.sign || planet.rashiKo || planet.rashi, 80);
}

function timezoneOffsetHours(year, month, day, hour, minute, timezone) {
  try {
    const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(utcGuess).map((part) => [part.type, part.value]));
    const wallUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    return (wallUtc - utcGuess.getTime()) / 3600000;
  } catch {
    return 9;
  }
}

// 생시나 출생지를 모르면 태어난 순간이 하나로 정해지지 않는다. 가능한 범위의 처음과 끝을 같이 계산해
// 별자리가 같을 때만 그 별자리로 읽는다. 출생지를 대신 채우지 않으며, 이때는 시간대도 모르는 값이다.
async function birthRangeCharts(calculate, input, options, date) {
  const place = input.hasBirthPlace ? input.birthPlace : null;
  return Promise.all([["00:00", 14], ["23:59", -12]].map(async ([edge, widestOffset]) => {
    const [hour, minute] = (input.hasBirthTime ? input.birthTime : edge).split(":").map(Number);
    return calculate(options.env, {
      ...date, hour, minute,
      timezone: place ? timezoneOffsetHours(date.year, date.month, date.day, hour, minute, place.timezone) : widestOffset,
      // 행성의 별자리는 관측 위치와 무관하다. 이 좌표로 나오는 상승궁과 하우스는 읽지 않는다.
      lat: place ? place.latitude : 0,
      lon: place ? place.longitude : 0,
    }, { requestUrl: options.requestUrl });
  }));
}

export async function buildAstrologyAdapter(input, options = {}) {
  const uncertain = options.fusionExpert !== true && (!input.hasBirthTime || !input.hasBirthPlace);
  if (!input.hasBirthPlace && !uncertain) {
    const error = new Error("ASTROLOGY_BIRTH_PLACE_REQUIRED");
    error.code = "BIRTH_PLACE_REQUIRED";
    throw error;
  }

  const [year, month, day] = expertSolarBirthDate(input).split("-").map(Number);
  const [hour, minute] = (input.birthTime || "12:00").split(":").map(Number);
  const calculate = options.calculator || getSwissWesternChart;
  const range = uncertain ? await birthRangeCharts(calculate, input, options, { year, month, day }) : null;
  const payload = range ? null : {
    year,
    month,
    day,
    hour: input.hasBirthTime ? hour : 12,
    minute: input.hasBirthTime ? minute : 0,
    timezone: timezoneOffsetHours(year, month, day, input.hasBirthTime ? hour : 12, input.hasBirthTime ? minute : 0, input.birthPlace.timezone),
    lat: input.birthPlace.latitude,
    lon: input.birthPlace.longitude,
  };
  const raw = range ? range[0] : await calculate(options.env, payload, { requestUrl: options.requestUrl });
  const later = range ? range[1] : raw;
  options.onTraitSource?.('astrology', range || !input.hasBirthTime ? { chart: raw, later: range?.[1], timeUnknown: true } : { chart: raw });
  const border = {};
  const signOf = (name) => {
    const first = planetSign(raw, name), last = planetSign(later, name);
    if (first === last) return first;
    border[name] = first && last ? `${first}와 ${last}` : undefined;
    return undefined;
  };
  const sun = signOf("Sun");
  const moon = signOf("Moon");
  const venus = signOf("Venus");
  const mars = signOf("Mars");
  const saturn = signOf("Saturn");
  // 출생지까지 모르면 달이 지날 수 있는 별자리가 셋이 되기도 해서 아예 말하지 않는다.
  if (!input.hasBirthPlace) border.Moon = undefined;
  const ascendant = input.hasBirthTime && input.hasBirthPlace
    ? nonEmptyText(raw?.ascendant?.signKo || raw?.ascendant?.sign || raw?.ascendant?.rashiKo || raw?.ascendant?.rashi, 80)
    : undefined;

  if (!sun && !border.Sun && !moon && !ascendant) {
    const error = new Error("ASTROLOGY_PROJECTION_EMPTY");
    error.code = "ASTROLOGY_PROJECTION_EMPTY";
    throw error;
  }

  const now = options.now instanceof Date ? options.now : new Date();
  const transit = options.fusionExpert ? await calculate(options.env, {
    year: now.getUTCFullYear(), month: now.getUTCMonth() + 1, day: now.getUTCDate(),
    hour: now.getUTCHours(), minute: now.getUTCMinutes(), timezone: 0,
    lat: input.birthPlace.latitude, lon: input.birthPlace.longitude,
  }, { requestUrl: options.requestUrl }) : null;
  return {
    ...(options.fusionExpert ? { expertEvidence: {
      ...pickExpertFields(raw, ["planets", "houseCusps", "houseSystem", "aspects", "ascendant", "midheaven"]),
      transits: westernTransitAspects(raw, transit, now.toISOString().slice(0, 10)),
    } } : {}),
    sunSummary: sun ? `태양은 ${sun}의 방식으로 목표와 행동 기준을 드러냅니다.`
      : border.Sun ? `태양은 ${border.Sun}의 경계에 있어, 목표와 행동 기준에 두 방식이 함께 드러납니다.` : undefined,
    moonSummary: moon ? `달은 ${moon}의 결로 감정 반응과 안정감을 찾는 방식을 보여줍니다.`
      : border.Moon ? `태어난 날 달은 ${border.Moon}를 이어서 지나, 감정 반응과 안정감을 찾는 방식에 두 결이 함께 있습니다.` : undefined,
    ascendantSummary: ascendant ? `상승궁은 ${ascendant}의 인상과 첫 대응 방식을 살펴보는 단서입니다.` : undefined,
    venusSummary: venus ? `금성은 ${venus}의 방식으로 관계에서 좋아하는 것과 편안함을 느끼는 결을 보여줍니다.`
      : border.Venus ? `금성은 ${border.Venus}의 경계에 있어, 관계에서 좋아하는 것에 두 결이 함께 드러납니다.` : undefined,
    marsSummary: mars ? `화성은 ${mars}의 방식으로 밀어붙이는 힘과 행동의 속도를 보여줍니다.`
      : border.Mars ? `화성은 ${border.Mars}의 경계에 있어, 밀어붙이는 힘과 행동의 속도에 두 방식이 함께 드러납니다.` : undefined,
    saturnSummary: saturn ? `토성은 ${saturn}의 방식으로 부담, 책임, 배워야 할 과제를 드러냅니다.`
      : border.Saturn ? `토성은 ${border.Saturn}의 경계에 있어, 부담과 책임을 다루는 데 두 방식이 함께 드러납니다.` : undefined,
    currentMoodSummary: moon || venus
      ? `오늘은 ${moon ? `${moon}${venus ? `와 ${venus}의 관계 감각` : "의 감정 리듬"}` : `${venus}의 관계 감각`}을 서두르지 않고 확인하는 편이 좋습니다.`
      : "오늘의 분위기는 타고난 행동 기준을 따라 움직일 때 가장 편안하게 풀립니다.",
    evidence: [
      sun || border.Sun ? "astrology.sun" : null,
      moon || border.Moon ? "astrology.moon" : null,
      ascendant ? "astrology.ascendant" : null,
      venus || border.Venus ? "astrology.venus" : null,
      mars || border.Mars ? "astrology.mars" : null,
      saturn || border.Saturn ? "astrology.saturn" : null,
    ].filter(Boolean),
    engine: text(raw?.source || "swiss-ephemeris", 80),
  };
}
