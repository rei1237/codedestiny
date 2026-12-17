import { lunarToSolar, solarToLunar } from "../../lib/korean-calendar/index.js";
import { buildBirthTimeContext } from "./birth-time-context.js";
import {
  SUKUYO_ASTRONOMY_CONSTANTS,
  SUKUYO_ASTRONOMY_VERSION,
  applyMansionRule,
  buildSukuyoFromMoonLongitude,
} from "./sukuyo-coordinate.js";
import { LUNAR_TABLE_RULE } from "./sukuyo-lunar-table.js";
import { verifiedSukuyoForCivilTime } from "./sukuyo-verified-provider.js";
import { getSwissMoonLongitudes } from "./swiss-ephemeris.js";
const {
  DAY_MS,
  UNIX_EPOCH_JD,
  KST_OFFSET_HOURS,
} = SUKUYO_ASTRONOMY_CONSTANTS;

export { SUKUYO_ASTRONOMY_CONSTANTS, SUKUYO_ASTRONOMY_VERSION, applyMansionRule, buildSukuyoFromMoonLongitude };

function parseTimezoneOffset(value, fallback = KST_OFFSET_HOURS, { blankAsMissing = false } = {}) {
  // 🔴 Number("")·Number(null) 은 0 이다. 예전 판은 빈 시간대를 UTC 0 으로 읽어 한국 15시 이후 출생의 월숙표 숙이 하루 밀렸다.
  //    blankAsMissing 이면 빈 값은 fallback(KST)이고, 숫자 0·"0"·"UTC" 처럼 실제로 0 을 준 입력만 0 이다.
  if (blankAsMissing && (value == null || typeof value === "boolean" || String(value).trim() === "")) return fallback;
  if (Number.isFinite(Number(value))) return Number(value);
  const text = String(value || "").trim();
  const match = /^(?:GMT|UTC)\s*([+-])(\d{1,2})(?::?(\d{2}))?$/i.exec(text);
  if (!match) return fallback;
  const hours = Number(match[2]);
  const minutes = Number(match[3] || 0);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes > 59) return fallback;
  return (match[1] === "-" ? -1 : 1) * (hours + minutes / 60);
}

function offsetFromTimeZoneName(value) {
  const label = String(value || "").trim();
  if (/^(?:GMT|UTC)$/i.test(label)) return 0;
  const match = /^(?:GMT|UTC)([+-])(\d{1,2})(?::?(\d{2}))?$/i.exec(label);
  if (!match) return null;
  const hours = Number(match[2]);
  const minutes = Number(match[3] || 0);
  return Number.isFinite(hours) && Number.isFinite(minutes) && minutes <= 59
    ? (match[1] === "-" ? -1 : 1) * (hours + minutes / 60)
    : null;
}

function resolveIanaTimezoneOffset(moment, timezone) {
  if (typeof Intl === "undefined" || typeof Intl.DateTimeFormat !== "function") return null;
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "longOffset",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false,
    });
    const localAsUtc = Date.UTC(Number(moment.year), Number(moment.month) - 1, Number(moment.day), Number(moment.hour ?? 12), Number(moment.minute ?? 0), Number(moment.second ?? 0));
    let timestamp = localAsUtc;
    for (let iteration = 0; iteration < 2; iteration += 1) {
      const zoneName = formatter.formatToParts(new Date(timestamp)).find((part) => part.type === "timeZoneName")?.value;
      const offset = offsetFromTimeZoneName(zoneName);
      if (offset == null) return null;
      timestamp = localAsUtc - offset * 3600000;
    }
    const finalZoneName = formatter.formatToParts(new Date(timestamp)).find((part) => part.type === "timeZoneName")?.value;
    return offsetFromTimeZoneName(finalZoneName);
  } catch {
    return null;
  }
}

function resolveTimezoneOffset(moment, { blankAsKst = false } = {}) {
  if (moment?.timezoneOffset != null && moment.timezoneOffset !== "" && Number.isFinite(Number(moment.timezoneOffset))) return Number(moment.timezoneOffset);
  if (moment?.tzOffset != null && moment.tzOffset !== "" && Number.isFinite(Number(moment.tzOffset))) return Number(moment.tzOffset);
  if (moment?.timezoneOffsetHours != null && moment.timezoneOffsetHours !== "" && Number.isFinite(Number(moment.timezoneOffsetHours))) return Number(moment.timezoneOffsetHours);
  if (blankAsKst) {
    // 숫자 시간대(해외 UTC 0 포함)는 그대로 쓰고, 비어 있으면 한국 시각이다.
    const raw = moment?.timezone;
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : KST_OFFSET_HOURS;
    const label = String(raw ?? "").trim();
    return label ? parseTimezoneOffset(label, resolveIanaTimezoneOffset(moment, label) ?? KST_OFFSET_HOURS, { blankAsMissing: true }) : KST_OFFSET_HOURS;
  }
  const timezone = String(moment?.timezone || "").trim();
  return parseTimezoneOffset(timezone, resolveIanaTimezoneOffset(moment, timezone) ?? KST_OFFSET_HOURS);
}

function assertDateParts(year, month, day, hour, minute) {
  if (![year, month, day, hour, minute].every(Number.isFinite)) {
    throw new RangeError("숙요 천문 계산에는 유효한 연월일시분이 필요합니다.");
  }
  if (!Number.isInteger(year) || year < 1582 || year > 2400) throw new RangeError("숙요 천문 계산 연도 범위를 확인해 주세요.");
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError("숙요 천문 계산 월을 확인해 주세요.");
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new RangeError("숙요 천문 계산 일을 확인해 주세요.");
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new RangeError("숙요 천문 계산 시를 확인해 주세요.");
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) throw new RangeError("숙요 천문 계산 분을 확인해 주세요.");

  const dayCheck = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (dayCheck.getUTCFullYear() !== year || dayCheck.getUTCMonth() !== month - 1 || dayCheck.getUTCDate() !== day) {
    throw new RangeError("숙요 천문 계산 날짜가 유효하지 않습니다.");
  }
}

/**
 * 현지 벽시계 입력을 실제 발생 순간의 UTC timestamp로 바꾼다.
 * options.blankAsKst: 시간대가 비어 있으면 한국 시각으로 읽는다(2026-12-17 2-5b). 끄면 예전처럼 빈 시간대가 UTC 0 이다.
 */
export function localMomentToUtc(input = {}, { blankAsKst = false } = {}) {
  const year = Number(input.year);
  const month = Number(input.month);
  const day = Number(input.day);
  const hour = Number(input.hour ?? 12);
  const minute = Number(input.minute ?? 0);
  const second = Number(input.second ?? 0);
  const millisecond = Number(input.millisecond ?? 0);
  assertDateParts(year, month, day, hour, minute);
  const timezoneOffsetHours = resolveTimezoneOffset({ ...input, year, month, day, hour, minute, second }, { blankAsKst });
  if (!Number.isFinite(second) || second < 0 || second >= 60 || !Number.isFinite(millisecond) || millisecond < 0 || millisecond >= 1000) {
    throw new RangeError("숙요 천문 계산 초·밀리초를 확인해 주세요.");
  }

  const utcTimestamp = Date.UTC(year, month - 1, day, hour, minute, second, millisecond)
    - timezoneOffsetHours * 3600000;
  const utc = new Date(utcTimestamp);
  if (!Number.isFinite(utcTimestamp) || Number.isNaN(utc.getTime())) {
    throw new RangeError("숙요 천문 계산 UTC 변환에 실패했습니다.");
  }
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    millisecond,
    timezoneOffsetHours,
    utcTimestamp,
    utcIso: utc.toISOString(),
  };
}

export function julianDateFromUtcTimestamp(utcTimestamp) {
  const timestamp = Number(utcTimestamp);
  if (!Number.isFinite(timestamp)) throw new RangeError("유효한 UTC timestamp가 필요합니다.");
  return timestamp / DAY_MS + UNIX_EPOCH_JD;
}

function resolveSolarMoment(moment = {}) {
  const calendarType = String(moment.calendarType || moment.calendar || "solar").trim().toLowerCase();
  if (calendarType !== "lunar" && calendarType !== "lunar_leap") {
    return { ...moment, calendarType: "solar" };
  }
  const converted = lunarToSolar(Number(moment.year), Number(moment.month), Number(moment.day), calendarType === "lunar_leap");
  if (!converted) throw new RangeError("한국 음양력 코어가 음력 생년월일을 양력으로 변환하지 못했습니다.");
  return {
    ...moment,
    year: converted.year,
    month: converted.month,
    day: converted.day,
    calendarType: "solar",
  };
}

/**
 * 항성 달 황경을 27개 동일 구간으로 옮긴다.
 * 0° 항성 황경 구간을 숙요 배열의 고정 원점에 맞춘 뒤, 진행 방향으로 +1 한다.
 * options.mansionRule 이 월숙표면(natal-mansion.js) 숙만 음력 월숙표로 정하고 달 황경은 그대로 돌려준다.
 * 🔴 호출부는 mansionRule 을 빼먹지 않는다(__tests__/ui/sukuyo-mansion-rule-wiring.test.mjs 가 센다).
 */
export async function calculateSukuyoForMoment(env, rawMoment = {}, options = {}) {
  const moment = resolveSolarMoment(rawMoment);
  // 빈 시간대를 한국 시각으로 읽는 정정은 월숙표 판(새 기록·새 판)에만 적용한다. 판이 없는 예전 계산은 그대로 둔다.
  const normalized = localMomentToUtc(moment, { blankAsKst: options.mansionRule === LUNAR_TABLE_RULE });
  const julianDate = julianDateFromUtcTimestamp(normalized.utcTimestamp);
  const birthTimeContext = buildBirthTimeContext(moment, normalized, julianDate, options);
  if (options.useVerifiedNatal && moment.birthTimeKnown && !normalized.second && !normalized.millisecond) {
    const verified = verifiedSukuyoForCivilTime({...moment,...normalized}, { natal: true });
    if (verified) return applyMansionRule({...verified,birthTimeContext}, options.mansionRule);
  }
  const [moonLongitude] = await getSwissMoonLongitudes(env, [
    {
      year: normalized.year,
      month: normalized.month,
      day: normalized.day,
      hour: normalized.hour,
      minute: normalized.minute,
      timezone: normalized.timezoneOffsetHours,
    },
  ], options);
  const lunar = solarToLunar(normalized.year, normalized.month, normalized.day);
  const result = buildSukuyoFromMoonLongitude(moonLongitude, {
    solarYear: normalized.year,
    solarMonth: normalized.month,
    solarDay: normalized.day,
    hour: normalized.hour,
    minute: normalized.minute,
    timezoneOffsetHours: normalized.timezoneOffsetHours,
    utcTimestamp: normalized.utcTimestamp,
    utcIso: normalized.utcIso,
    julianDate,
    birthTimeContext,
    birthTimeKnown: rawMoment.birthTimeKnown !== false && rawMoment.unknownTime !== true,
    latitude: Number.isFinite(Number(rawMoment.latitude ?? rawMoment.lat)) ? Number(rawMoment.latitude ?? rawMoment.lat) : null,
    longitude: Number.isFinite(Number(rawMoment.longitude ?? rawMoment.lon)) ? Number(rawMoment.longitude ?? rawMoment.lon) : null,
    lunarYear: lunar?.lunarYear ?? null,
    lunarMonth: lunar?.lunarMonth ?? null,
    lunarDay: lunar?.lunarDay ?? null,
    isLeapMonth: Boolean(lunar?.isLeapMonth),
  });
  if (!result) throw new Error("SUKUYO_ASTRONOMY_CALCULATION_FAILED");
  return applyMansionRule(result, options.mansionRule);
}

export async function calculateSukuyoForMoments(env, moments = [], options = {}) {
  if (!Array.isArray(moments) || moments.length === 0) return [];
  const resolved = await Promise.all(moments.map((moment) => calculateSukuyoForMoment(env, moment, options)));
  return resolved;
}
