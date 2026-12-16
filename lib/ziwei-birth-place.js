// 명반 시각 보정에 쓰는 출생지 — 화면과 워커가 함께 쓴다. 달력 표를 끌고 오지 않도록 ziwei-birth-clock.js 와 나눴다.
// 보정(lib/ziwei-birth-clock.js)에는 시간대와 경도만 필요하므로 그 둘만 남긴다.

const SEOUL_LONGITUDE = 126.978;

/** @param {unknown} value */
const numberOrNull = (value) => (value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? null : Number(value));

/**
 * 출생지가 없거나 서울 기본값과 같거나 읽을 수 없으면 null 이다(엔진이 서울로 본다). 거절하지 않는다.
 * @param {unknown} value { timezone|tz, longitude|lng } 꼴의 출생지
 * @returns {{ timezone: string, longitude?: number } | null}
 */
export function ziweiBirthPlace(value) {
  if (!value || typeof value !== "object") return null;
  const place = /** @type {Record<string, unknown>} */ (value);
  const longitude = numberOrNull(place.longitude ?? place.lng);
  const hasLongitude = longitude !== null && Math.abs(longitude) <= 180;
  const timezone = String(place.timezone || place.tz || "").trim().slice(0, 64);
  if (!timezone) return null;
  try { new Intl.DateTimeFormat("en-US", { timeZone: timezone }); } catch { return null; }
  if (timezone === "Asia/Seoul" && (!hasLongitude || Math.abs(Number(longitude) - SEOUL_LONGITUDE) < 0.001)) return null;
  return hasLongitude ? { timezone, longitude: Number(longitude) } : { timezone };
}
