import { LUNAR_TABLE_RULE, lunarTableMoment } from "./sukuyo-lunar-table.js";
import { SUKUYO_MANSIONS } from "./sukuyo-premium.js";

const DAY_MS = 86400000;
const UNIX_EPOCH_JD = 2440587.5;
const KST_OFFSET_HOURS = 9;
const MANSION_COUNT = 27;
const MANSION_SPAN_DEGREES = 360 / MANSION_COUNT;
// 27숙 배열의 황도 원점. 날짜별 보정이 아니라 모든 시각에 동일한 좌표 정의다.
const SUKUYO_LONGITUDE_OFFSET = 16;
export const SUKUYO_ASTRONOMY_VERSION = "sukuyo-astronomy-v1";

function positiveModulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function normalizeLongitude(value) {
  const longitude = Number(value);
  if (!Number.isFinite(longitude)) return null;
  return positiveModulo(longitude, 360);
}

/** 항성 달 황경을 27숙 배열의 진행 방향으로 매핑한다. */
export function buildSukuyoFromMoonLongitude(moonLongitude, metadata = {}) {
  const longitude = normalizeLongitude(moonLongitude);
  if (longitude == null) return null;
  // 경계의 IEEE-754 표현 오차만 흡수하고 실제 황경 차이는 보존한다.
  const nakshatraIndex = Math.floor((longitude + 1e-12) / MANSION_SPAN_DEGREES);
  const mansionIdx = positiveModulo(nakshatraIndex + SUKUYO_LONGITUDE_OFFSET, MANSION_COUNT);
  const segmentStart = nakshatraIndex * MANSION_SPAN_DEGREES;
  const segmentFraction = (longitude - segmentStart) / MANSION_SPAN_DEGREES;
  const item = SUKUYO_MANSIONS[mansionIdx];
  if (!item) return null;
  return {
    index: mansionIdx,
    mansionIdx,
    ...item,
    mansion: `${item.nameKo}(${item.nameHan})`,
    mansionCh: item.nameHan,
    name: item.nameKo,
    nameKo: item.nameKo,
    nameHan: item.nameHan,
    moonEclipticLongitude: longitude,
    moonSiderealLongitude: longitude,
    nakshatraIndex,
    mansionSpanDegrees: MANSION_SPAN_DEGREES,
    segmentFraction,
    calculationBasis: "geocentric-sidereal-moon-longitude-lahiri",
    longitudeOriginOffset: SUKUYO_LONGITUDE_OFFSET,
    astronomyVersion: SUKUYO_ASTRONOMY_VERSION,
    ...metadata,
  };
}

/**
 * 계산 결과의 숙을 음력 월숙표 숙으로 바꾼다(2026-12-17). rule 이 월숙표가 아니면 받은 값을 그대로 돌려준다.
 * 달 황경·낙샤트라 번호는 실제 하늘의 값이라 그대로 둔다. 숙을 정한 음력 날짜는 lunarTable 에 따로 적는다 —
 * lunarMonth·lunarDay 는 한국 음양력이고, 초하루가 하루 다른 달이 드물게 있다(1900~2100년 날짜의 2.0%).
 * 표 밖 날짜(1899년 이전·2101년 이후)는 표식 없이 원래 값으로 남긴다. 숙을 못 정해 상담이 막히는 일은 없다.
 * @param {object|null} sukuyo buildSukuyoFromMoonLongitude 결과
 * @param {string|null|undefined} rule natal-mansion.js 의 핀 값
 * @param {object} [moment] 양력 벽시계 시각. 비우면 결과에 적힌 시각을 쓴다
 */
export function applyMansionRule(sukuyo, rule, moment = null) {
  if (!sukuyo || rule !== LUNAR_TABLE_RULE) return sukuyo;
  const found = lunarTableMoment(moment || { ...sukuyo, year: sukuyo.solarYear, month: sukuyo.solarMonth, day: sukuyo.solarDay });
  return found ? mansionByTable(sukuyo, found) : sukuyo;
}

function mansionByTable(sukuyo, { index, weekday, ...lunar }) {
  const item = SUKUYO_MANSIONS[index];
  return {
    ...sukuyo,
    index,
    mansionIdx: index,
    ...item,
    mansion: `${item.nameKo}(${item.nameHan})`,
    mansionCh: item.nameHan,
    name: item.nameKo,
    nameKo: item.nameKo,
    nameHan: item.nameHan,
    calculationBasis: "lunar-month-mansion-table-jst",
    rule: LUNAR_TABLE_RULE,
    weekday,
    lunarTable: lunar,
  };
}

/**
 * 달 황경만 들고 다니는 화면·어댑터가 숙을 되살리는 입구. 월숙표로 정한 결과(rule·mansionIdx)가 함께 오면 그 숙을 쓴다.
 * @param {object} source 서버 천문 계산 결과(moonEclipticLongitude, rule, mansionIdx, lunarTable, weekday)
 */
export function rebuildSukuyo(source = {}, metadata = {}) {
  const built = buildSukuyoFromMoonLongitude(source.moonEclipticLongitude ?? source.moonSiderealLongitude, metadata);
  const index = Number(source.mansionIdx ?? source.index);
  if (!built || source.rule !== LUNAR_TABLE_RULE || !SUKUYO_MANSIONS[index]) return built;
  return mansionByTable(built, { index, weekday: source.weekday, ...source.lunarTable });
}

export const SUKUYO_ASTRONOMY_CONSTANTS = Object.freeze({
  DAY_MS,
  UNIX_EPOCH_JD,
  KST_OFFSET_HOURS,
  MANSION_COUNT,
  MANSION_SPAN_DEGREES,
  SUKUYO_LONGITUDE_OFFSET,
});
