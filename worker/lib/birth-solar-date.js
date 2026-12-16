import { lunarToSolar } from "../../lib/korean-calendar/index.js";

/**
 * 천체력(베다·서양 점성)에 넣을 양력 생일. 음력·윤달 생일만 한국 음양력으로 바꾸고 양력은 그대로 돌려준다.
 * 🔴 여기서 던지지 않는다 — 없는 윤달은 평달로, 작은달 30일은 29일로 읽고, 그래도 못 찾으면 적힌 날짜로 이어 간다.
 * @param {{ birthDate?: string, calendarType?: string, isLeapMonth?: boolean }} birthInfo
 * @returns {string} YYYY-MM-DD
 */
export function solarBirthDate(birthInfo = {}) {
  const entered = String(birthInfo.birthDate || "").trim().slice(0, 10);
  const calendar = String(birthInfo.calendarType || "").trim().toLowerCase();
  if (calendar !== "lunar" && calendar !== "lunar_leap") return entered;
  const [year, month, day] = entered.split("-").map(Number);
  const leap = birthInfo.isLeapMonth === true || calendar === "lunar_leap";
  for (const [isLeap, lunarDay] of [[leap, day], [false, day], [leap, 29], [false, 29]]) {
    if (lunarDay !== day && day !== 30) continue;
    const solar = lunarToSolar(year, month, lunarDay, isLeap);
    if (solar) return [String(solar.year).padStart(4, "0"), String(solar.month).padStart(2, "0"), String(solar.day).padStart(2, "0")].join("-");
  }
  console.warn("[birth-solar-date] lunar birth date could not be converted; using the entered date");
  return entered;
}
