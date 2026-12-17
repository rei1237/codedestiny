// 음력 월숙표(2026-12-17): 전통 표 대조, 천문 계산 대조, 서버와 브라우저 일치, 경계.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { japaneseLunarFromDate, japaneseSukuyoFromDate } from '../../worker/lib/nakshatra-japanese-calendar.js';
import { LUNAR_MONTHS, LUNAR_TABLE_RULE, lunarTableDay, lunarTableMoment } from '../../worker/lib/sukuyo-lunar-table.js';
import { applyMansionRule, buildSukuyoFromMoonLongitude, rebuildSukuyo } from '../../worker/lib/sukuyo-coordinate.js';
import { natalMansionFromBirth, natalMansionFromSukuyo } from '../../worker/lib/natal-mansion.js';
import { ENGINE_ROLLOUT_FLAGS } from '../../worker/lib/engine-rollout.js';
import { lunarToSolar } from '../../lib/korean-calendar/index.js';

const DAY = 86400000;
const source = fs.readFileSync(new URL('../../js/core/sukuyo-astronomy.js', import.meta.url), 'utf8');
/** 브라우저 코어를 그대로 실행한다. 달 황경만 고정한 대역을 쓴다. */
function browserCore(on) {
  const window = { swisseph: { swe_julday: () => 2451545, swe_calc_ut: () => [100], SE_MOON: 1, SE_GREG_CAL: 1 } };
  vm.runInNewContext(on == null ? source : source.replace(/var LUNAR_TABLE_ON = (?:true|false);/, `var LUNAR_TABLE_ON = ${on};`), { window, Intl, Date, Object, Math, Number, String, RegExp });
  return window;
}

test('the stored month table equals the astronomical calendar on every day from 1900 to 2100', () => {
  let checked = 0;
  for (let at = Date.UTC(1900, 0, 1); at <= Date.UTC(2100, 11, 31); at += DAY) {
    const date = new Date(at), [y, m, d] = [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()];
    const row = lunarTableDay(y, m, d);
    // 천문 계산은 달의 첫날과 끝날 이틀만 봐도 달의 경계와 윤달이 갈린다. 나머지 날은 다섯째 날마다 본다.
    if (row.lunarDay > 2 && row.lunarDay < 29 && row.lunarDay % 5) continue;
    const truth = japaneseLunarFromDate(new Date(at + 3 * 3600000));
    assert.deepEqual([row.lunarMonth, row.lunarDay, row.isLeapMonth], [truth.month, truth.day, truth.isLeap], date.toISOString());
    assert.equal(row.weekday, date.getUTCDay());
    checked += 1;
  }
  assert.ok(checked > 20000, String(checked));
});

test('each lunar month opens on its traditional mansion', () => {
  const first = '室奎胃畢參鬼張角氐心斗虛', seen = {};
  for (let at = Date.UTC(1990, 0, 1); at < Date.UTC(1995, 0, 1); at += DAY) {
    const found = japaneseSukuyoFromDate(new Date(at + 3 * 3600000)), date = new Date(at);
    const row = lunarTableDay(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
    assert.equal(row.index, found.index);
    if (row.lunarDay === 1) seen[row.lunarMonth] = found.nameHan;
  }
  assert.equal(Array.from({ length: 12 }, (_, i) => seen[i + 1]).join(''), first);
});

test('the browser core carries the same table, the same switch and the same mansion as the server', async () => {
  const shipped = browserCore(null);
  assert.equal(shipped.__cdSukuyoLunarTable.months, LUNAR_MONTHS);
  assert.equal(shipped.__cdSukuyoLunarTable.on, ENGINE_ROLLOUT_FLAGS.NATAL_MANSION_LUNAR_TABLE_V1 === 'true', '브라우저 스위치와 서버 스위치가 다르다');
  const on = browserCore(true), off = browserCore(false);
  let seed = 20261217;
  const pick = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const offsets = [9, 9, 9, 8.5, 10, 0, -5, -8, 1, 5.5, 12];
  for (let i = 0; i < 4000; i += 1) {
    const moment = { year: 1900 + pick(201), month: 1 + pick(12), day: 1 + pick(28), hour: pick(24), minute: pick(60), timezoneOffset: offsets[pick(offsets.length)], birthTimeKnown: pick(4) !== 0 };
    const server = lunarTableMoment({ ...moment, timezoneOffsetHours: moment.timezoneOffset });
    const browser = on.__cdSukuyoLunarTable.mansionFor(moment);
    assert.deepEqual({ ...browser }, { ...server }, JSON.stringify(moment));
  }
  const moment = { year: 1990, month: 5, day: 15, hour: 10, minute: 30, timezoneOffset: 9 };
  const lit = await on.__cdCalculateSukuyoAstronomy(moment), dark = await off.__cdCalculateSukuyoAstronomy(moment);
  const server = applyMansionRule(buildSukuyoFromMoonLongitude(100), LUNAR_TABLE_RULE, { ...moment, timezoneOffsetHours: 9 });
  assert.equal(lit.mansionIdx, server.mansionIdx);
  assert.equal(lit.rule, server.rule);
  assert.equal(lit.moonMansionIdx, dark.mansionIdx);
  assert.equal(dark.rule, undefined);
  assert.equal(dark.mansionIdx, buildSukuyoFromMoonLongitude(100).mansionIdx);
});

test('a Korean clock keeps the written birthday, an unknown time needs only the date, and the day turns at midnight', () => {
  const at = (hour, minute, offset, extra = {}) => lunarTableMoment({ year: 1988, month: 7, day: 10, hour, minute, timezoneOffsetHours: offset, ...extra }).index;
  // 1988년 여름은 서머타임이라 부르는 곳마다 9 또는 10 을 넘긴다. 0시 30분에 태어나도 같은 숙이다.
  assert.equal(at(0, 30, 10), at(0, 30, 9));
  assert.equal(at(0, 0, 9), at(23, 59, 9));
  assert.equal((at(0, 0, 9) + 1) % 27, lunarTableDay(1988, 7, 11).index);
  assert.equal(at(12, 0, -5, { birthTimeKnown: false }), at(0, 0, 9));
  assert.equal(at(12, 0, -5), lunarTableDay(1988, 7, 11).index);
  assert.equal(natalMansionFromBirth({ birthDate: '1990-05-15', birthTimeUnknown: true }).index, natalMansionFromBirth({ birthDate: '1990-05-15', birthTime: '10:30' }).index);
});

test('a leap month starts on the same mansion as its own month and the first day turns the month', () => {
  // 1990년 윤5월 초하루 = 양력 6월 23일, 그해 5월 초하루 = 5월 24일
  const leap = lunarToSolar(1990, 5, 1, true), own = lunarToSolar(1990, 5, 1, false);
  const [a, b] = [leap, own].map(({ year, month, day }) => lunarTableDay(year, month, day));
  assert.deepEqual([a.lunarMonth, a.isLeapMonth, b.lunarMonth, b.isLeapMonth], [5, true, 5, false]);
  assert.equal(a.index, b.index);
});

test('a date outside the table falls back to the moon longitude without a marker, so a reading is never blocked', () => {
  const moon = buildSukuyoFromMoonLongitude(100);
  assert.deepEqual(applyMansionRule(moon, LUNAR_TABLE_RULE, { year: 1850, month: 1, day: 1 }), moon);
  assert.equal(applyMansionRule(moon, null, { year: 1990, month: 5, day: 15 }), moon);
  assert.equal(natalMansionFromSukuyo(moon), null);
});

test('a screen that only carries the calculation result rebuilds the same mansion, and an old result keeps the moon mansion', () => {
  const full = applyMansionRule(buildSukuyoFromMoonLongitude(100), LUNAR_TABLE_RULE, { year: 1990, month: 5, day: 15, birthTimeKnown: false });
  const wire = JSON.parse(JSON.stringify(full));
  assert.equal(rebuildSukuyo(wire).index, full.index);
  assert.deepEqual(rebuildSukuyo(wire).lunarTable, full.lunarTable);
  assert.equal(rebuildSukuyo({ moonEclipticLongitude: 100 }).index, buildSukuyoFromMoonLongitude(100).index);
  assert.equal(natalMansionFromSukuyo(full).index, natalMansionFromBirth({ birthDate: '1990-05-15' }).index);
});
