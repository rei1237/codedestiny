// 본명숙 산출법의 단일 입구(2026-12-17 사용자 승인: "음력 월숙표로 통일", 새 결과부터. 이미 산 결과는 저장된 숙 그대로).
// 옛 방식은 달의 항성 황경 낙샤트라 번호 + 16(sukuyo-coordinate.js)이고, 새 방식은 음력 달의 초하루 숙에서 날짜만큼 세는 월숙표(nakshatra-japanese-calendar.js)다.
//
// 🔴 아직 아무 상품도 부르지 않는다. 2-4 에서 LLM·무료·정적을 한꺼번에 켠다(engine-rollout.js NATAL_MANSION_LUNAR_TABLE_V1).
//    옛 방식을 쓰는 곳의 목록은 docs/handoff/innate-temperament-2026-12-17/results/2-1c.md 에 있다. 상품 일부만 켜면 같은 고객이 다른 숙을 받는다.
//
// 규약(모든 상품이 같은 값을 내도록 하나로 못 박는다. 이미 월숙표를 쓰는 나크샤트라 상품과 같다)
//  - 날짜: 태어난 시각을 알면 그 순간의 일본 표준시(UTC+9) 날짜, 모르면 적힌 생일 그대로. 자정에 날이 바뀐다.
//    서울 출생은 적힌 생일과 같다. 예외는 서머타임(1948~1960 일부, 1987~1988)과 UTC+8:30(1954~1961)의 자정 앞뒤 한 시간 안쪽, 그리고 해외 출생이다.
//  - 달의 경계: 삭이 든 날이 초하루다. 13개월이 되는 해는 중기가 없는 첫 달이 윤달이고, 윤달은 본달과 같은 초하루 숙에서 센다.
//  - 음력으로 적은 생일은 한국 음양력으로 양력을 찾은 뒤 다시 센다(한국과 일본의 초하루가 하루 다른 달이 드물게 있다).
import { natalMansionLunarTableOn } from './engine-rollout.js';
import { solarBirthDate } from './birth-solar-date.js';
import { japaneseSukuyoFromDate } from './nakshatra-japanese-calendar.js';

/** 기록에 저장하는 값. 키가 없는 기록은 옛 방식으로 만들어진 것이다. */
export const NATAL_MANSION_META = 'lunar-table-v1';
const DAY = 86400000, JST = 9 * 3600000;

/** 요청 시점 선택: 스위치에 있는 상품이면 월숙표, 아니면 null(지금까지와 같은 방식). */
export const selectNatalMansionRule = (env, id = '') => (id && natalMansionLunarTableOn(env, id) ? NATAL_MANSION_META : null);

/**
 * 기록에 고정할 값. existing(그 기록의 meta)이 있으면 저장된 값만 따르고, 키가 없으면 옛 방식(null)이다.
 * 스위치를 켜거나 꺼도 시작한 기록과 이미 산 결과의 숙은 바뀌지 않는다.
 */
export function pinNatalMansionRule(existing, env, id = '') {
  if (existing && typeof existing === 'object') return existing.natalMansionRule === NATAL_MANSION_META ? NATAL_MANSION_META : null;
  return selectNatalMansionRule(env, id);
}

/**
 * 월숙표 본명숙. 계산할 수 없으면 null(던지지 않는다).
 * @param {{birthDate:string, birthTime?:string, birthTimeUnknown?:boolean, calendarType?:string, isLeapMonth?:boolean, timezoneOffset?:number}} birth
 *   birthDate 는 적힌 생일(YYYY-MM-DD, 음력이면 calendarType:'lunar'). timezoneOffset 은 태어난 순간의 UTC 차이(시간, 서머타임 포함). 기본 9.
 * @returns {null|{index:number, name:string, mansionCh:string, mansion:string, lunarMonth:number, lunarDay:number, isLeapMonth:boolean, weekday:number, rule:string}}
 *   weekday 는 같은 날짜의 칠요(0 일 … 6 토).
 */
export function natalMansionFromBirth(birth = {}) {
  try {
    const [year, month, day] = solarBirthDate(birth).split('-').map(Number);
    const time = /^(\d{1,2}):(\d{2})/u.exec(String(birth.birthTime || ''));
    const known = birth.birthTimeUnknown !== true && Boolean(time);
    const offset = Number.isFinite(birth.timezoneOffset) ? birth.timezoneOffset : 9;
    const midnight = Date.UTC(year, month - 1, day);
    if (new Date(midnight).getUTCDate() !== day) return null;
    const at = new Date(known ? midnight + (Number(time[1]) - offset) * 3600000 + Number(time[2]) * 60000 : midnight + 3 * 3600000);
    const civil = Math.floor((at.getTime() + JST) / DAY);
    const found = japaneseSukuyoFromDate(at);
    return { ...found, rule: NATAL_MANSION_META, weekday: (((civil + 4) % 7) + 7) % 7 };
  } catch {
    return null;
  }
}
