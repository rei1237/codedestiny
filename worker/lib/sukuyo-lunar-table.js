// 음력 월숙표(2026-12-17 사용자 승인: 본명숙·오늘의 숙·달력·월운을 이 표 하나로 정한다).
// 일본 표준시의 삭으로 초하루를 잡은 음력 달을 1899-12-03(11월 초하루)부터 2101-01 까지 미리 세어 둔 것이다.
// 글자 하나가 한 달이다: a 29일, b 30일, A 윤달 29일, B 윤달 30일. 달 번호는 윤달이 아닐 때만 올라간다.
// 원천 계산은 nakshatra-japanese-calendar.js(천문 계산)이고 __tests__/ui/sukuyo-lunar-table.test.mjs 가 모든 날짜를 대조한다.
// 브라우저 사본은 js/core/sukuyo-astronomy.js 에 있고 같은 시험이 글자까지 대조한다. 한쪽만 고치지 않는다.
export const LUNAR_TABLE_RULE = 'lunar-table-v1';
export const LUNAR_TABLE_FIRST_DAY = -25596;
/** 1월부터 12월까지 초하루 숙(0 = 각): 室 奎 胃 畢 參 鬼 張 角 氐 心 斗 虛. */
export const LUNAR_MONTH_START_MANSIONS = Object.freeze([11, 13, 15, 17, 19, 21, 24, 0, 2, 4, 7, 9]);
export const LUNAR_MONTHS = [
  'ababaaBabbabbababaabababbbababaabababbbababaAbababbabbabaababababbbabaababababbaBababababababbababababababababbababAabab',
  'babbababaabababbbababaabAabbbabbabaabaabbabbbabaabaababbbabbAababaabbabbabababababababbabababaAbabbabbababaabababbbababa',
  'aBababbabbabaabaabbabbbabaabaababbbabbaAbaababbabbabababaabbababbababaababbAbabbababaabababbabbabaabababbabbabAabaabbabb',
  'babaabaababbbabbaabAababbabbbaabaabababbbababaabababbabBababaabababbabbababaabababbabbabaaBabababbbabaabaababbbabbaaBaab',
  'abbabbbaabaabababbbababaabababbabbaBaababababbabbabaababababbabbabaabaBababbabbaabaababbbabbaabaababbabbbAabaabababbbaba',
  'baabababbbababaAbababbabbabaababababbababababababaBbababababaabbabbabbaabaababbabbbaaBaabababbbababaabababbbabaBaabababb',
  'abbabaababababbabababababababbAbababababababbabababaababbabbababaAbababbbababaabababbbababaabaabbbabbAbaabaabbabbabbaaba',
  'bababbababAbabababababbabababaabbababbababaabAbabbbababaabababbbababaabaabbbabbabAabaabbabbbabaabaababbbabAbababaabbabba',
  'bababaabbababbabababaababBabbababaabababbabbabaabaabbabbbabaAbaabbabbbabaabaababbbabbAabaababbabbababaabababbabbababaaba',
  'bbAbabbababaabababbabbabaabababbabbabaabAabbabbbabaabaababbbabbaabaababbabbAbabaabababbbababaabababbaBbababaabababbababb',
  'abaabababbabbabaabaAbbabbbabaabaababbbabbaabaababbabbbaAbaabababbbababaabababbabbabaabababAbbabababababababbabbaabababab',
  'AbbabbaabaababbbabbaabaababbabbbaabAabababbbababaabababbabbabaababababBbabaababababbababababababAbabbabababaababbbababab',
  'aababbabbababaAbababbbababaabababbbababaabababbabbAbaababababbabababababababbababababAbababbabababaababbabbababaabAbabbb',
  'ababaabababbbababaabaabbbabbabAabaabbabbabbaabaabbababbabababababAbabbabababaababbabbababaabababbbAbabaabababbbababaabaa',
  'bbabbbabaaBaabbabbbabaabaababbbabababaababbabbAbababaababbabbabababaababbabbababAabababbabbabaabaabbabbbabaabaAbabbbbaba',
  'abaababbbabbaabaababbabbaBabaabababbabbababaabababbabbababaaBababbabbabaababababbbabaaBaabbabbbabaabaababbbabbaabaababba',
  'bbabaBaabababbbababaabababbababbaabababaBbababbaababababbabbabaabaabbabbbabaAbaababbbabbaabaababbabbababaAbababbbababaab',
  'ababbabbabaababababbAbababababababbabababababababbabbaabAababbbabbaabaababbabbbaaBaabababbbababaabababbabbabaababababbab',
  'AbabababababbabababababababbabababaAbabbbabababaababbabbababaabababbbabAbaabababbbababaabaabbabbbAbaababababbabababababa',
  'babbababababaabBabbabababaababbabbababaabababbbababAabaabbbbababaabaabbabbbaBaabaabbabbabababaabbababbababababababaBbaba',
  'babaababbabbababaabababbbababaAbababbbababaabaabbabbbabaabaabbabbbAbaabaababbbabababaabab',
].join('');

let starts = null;
function monthRows() {
  if (starts) return starts;
  let day = LUNAR_TABLE_FIRST_DAY, month = 10;
  starts = Array.from(LUNAR_MONTHS, (mark) => {
    const isLeapMonth = mark === 'A' || mark === 'B';
    if (!isLeapMonth) month = (month % 12) + 1;
    const row = { start: day, month, isLeapMonth };
    day += mark.toLowerCase() === 'a' ? 29 : 30;
    return row;
  });
  starts.push({ start: day });
  return starts;
}

/**
 * 양력 날짜의 월숙표 숙. 표 밖이거나 없는 날짜면 null(던지지 않는다).
 * @returns {null|{index:number, lunarMonth:number, lunarDay:number, isLeapMonth:boolean, weekday:number}} weekday 0 일 … 6 토
 */
export function lunarTableDay(year, month, day) {
  const at = new Date(Date.UTC(year, month - 1, day));
  if (at.getUTCFullYear() !== year || at.getUTCMonth() !== month - 1 || at.getUTCDate() !== day) return null;
  return lunarTableCivilDay(at.getTime() / 86400000);
}

function lunarTableCivilDay(civil) {
  const rows = monthRows();
  if (!(civil >= rows[0].start && civil < rows[rows.length - 1].start)) return null;
  let low = 0, high = rows.length - 2;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (rows[middle].start <= civil) low = middle; else high = middle - 1;
  }
  const { start, month, isLeapMonth } = rows[low];
  const lunarDay = civil - start + 1;
  return { index: (LUNAR_MONTH_START_MANSIONS[month - 1] + lunarDay - 1) % 27, lunarMonth: month, lunarDay, isLeapMonth, weekday: (((civil + 4) % 7) + 7) % 7 };
}

/** 그해 한국 표준시(서머타임 포함)로 적은 시계인가. 부르는 곳마다 1988년 여름을 9로도 10으로도 넘기므로 값이 갈리지 않게 한다. */
export const isKoreanClock = (year, offset) => offset === 9 || (offset === 8.5 && year <= 1961) || (offset === 9.5 && year >= 1955 && year <= 1960)
  || (offset === 10 && ((year >= 1948 && year <= 1951) || year === 1987 || year === 1988));

/**
 * 한 순간의 월숙표 숙. 한국 시계로 적은 생일은 적힌 날짜 그대로 센다(서머타임·UTC+8:30 시기도 같다).
 * 해외 출생은 시각을 알면 그 순간의 UTC+9 날짜, 모르면 적힌 날짜를 쓴다. 자정에 바뀐다.
 * @param {{year:number,month:number,day:number,hour?:number,minute?:number,timezoneOffsetHours?:number,birthTimeKnown?:boolean}} moment 양력 벽시계 시각
 */
export function lunarTableMoment({ year, month, day, hour = 12, minute = 0, timezoneOffsetHours = 9, birthTimeKnown = true }) {
  if (birthTimeKnown === false || isKoreanClock(Number(year), Number(timezoneOffsetHours))) return lunarTableDay(Number(year), Number(month), Number(day));
  if (!lunarTableDay(Number(year), Number(month), Number(day))) return null;
  const utc = Date.UTC(year, month - 1, day, hour, minute) - timezoneOffsetHours * 3600000;
  return Number.isFinite(utc) ? lunarTableCivilDay(Math.floor((utc + 9 * 3600000) / 86400000)) : null;
}
