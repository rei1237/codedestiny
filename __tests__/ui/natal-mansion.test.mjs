import '../../scripts/lib/mock-network-guard.cjs';
// 본명숙 산출법의 단일 입구: 음력 월숙표, 새 기록에만 저장되는 핀, 기본 꺼짐.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ENGINE_ROLLOUT_FLAGS, engineRolloutEnv, natalMansionLunarTableOn } from '../../worker/lib/engine-rollout.js';
import { NATAL_MANSION_META, natalMansionFromBirth, pinNatalMansionRule, selectNatalMansionRule } from '../../worker/lib/natal-mansion.js';

const ORDER = '角亢氐房心尾箕斗女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫';
// 宿曜経 월숙표 초하루 숙(1월 室 … 12월 虛).
const FIRST = '室奎胃畢參鬼張角氐心斗虛';

test('every lunar month starts on its traditional mansion and counts one mansion a day', () => {
  for (let month = 1; month <= 12; month++) for (const day of [1, 2, 15, 28, 29]) {
    const row = natalMansionFromBirth({ birthDate: `1990-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`, calendarType: 'lunar' });
    assert.deepEqual([row.lunarMonth, row.lunarDay, row.mansionCh, row.rule], [month, day, ORDER[(ORDER.indexOf(FIRST[month - 1]) + day - 1) % 27], NATAL_MANSION_META], `${month}/${day}`);
  }
});

test('a leap month counts from the same first day as its own month, and solar and lunar input agree', () => {
  const plain = natalMansionFromBirth({ birthDate: '2020-04-10', calendarType: 'lunar' }), leap = natalMansionFromBirth({ birthDate: '2020-04-10', calendarType: 'lunar', isLeapMonth: true });
  assert.deepEqual([leap.isLeapMonth, leap.lunarMonth, leap.mansionCh], [true, 4, plain.mansionCh]);
  assert.notEqual(leap.weekday, plain.weekday);
  const solar = natalMansionFromBirth({ birthDate: '1990-05-15', birthTime: '10:30' });
  assert.deepEqual([solar.mansionCh, solar.lunarMonth, solar.lunarDay, solar.weekday], ['危', 4, 21, 2]);
  assert.deepEqual(natalMansionFromBirth({ birthDate: '1990-04-21', birthTime: '10:30', calendarType: 'lunar' }), solar);
});

test('the day changes at midnight, an unknown time keeps the written birthday, and only a different offset moves the date', () => {
  const at = (birthTime, extra) => natalMansionFromBirth({ birthDate: '1990-05-15', birthTime, ...extra }).mansionCh;
  assert.deepEqual([at('00:00'), at('23:59'), at('', { birthTimeUnknown: true })], ['危', '危', '危']);
  assert.equal(at('', { birthTimeUnknown: true, timezoneOffset: -5 }), '危');
  // 뉴욕 5월 15일 20시는 일본 표준시로 16일이다.
  assert.equal(at('20:00', { timezoneOffset: -4 }), '室');
  // 서머타임(UTC+10) 자정 직후는 하루 앞이다.
  assert.equal(at('00:30', { timezoneOffset: 10 }), '虛');
  for (const bad of [undefined, {}, { birthDate: '1990-02-31' }, { birthDate: 'x' }]) assert.equal(natalMansionFromBirth(bad), null);
});

test('the rule is on for every product, can be narrowed by id, and is pinned to new records only', () => {
  assert.equal(ENGINE_ROLLOUT_FLAGS.NATAL_MANSION_LUNAR_TABLE_V1, 'true');
  for (const id of ['sukuyo-ai', 'tea-house', 'fusion']) {
    assert.equal(selectNatalMansionRule(engineRolloutEnv({}), id), NATAL_MANSION_META);
    assert.equal(selectNatalMansionRule(engineRolloutEnv({ NATAL_MANSION_LUNAR_TABLE_V1: 'false' }), id), null);
  }
  const on = engineRolloutEnv({ NATAL_MANSION_LUNAR_TABLE_V1: 'sukuyo-ai, tea-house' });
  assert.deepEqual(['sukuyo-ai', 'tea-house', 'sukuyo', ''].map((id) => natalMansionLunarTableOn(on, id)), [true, true, false, false]);
  assert.equal(natalMansionLunarTableOn({ NATAL_MANSION_LUNAR_TABLE_V1: 'true' }, 'anything'), true);
  assert.equal(pinNatalMansionRule(undefined, on, 'sukuyo-ai'), NATAL_MANSION_META);
  for (const legacy of [{}, { natalMansionRule: null }, { natalMansionRule: 'lunar-table-v2' }]) assert.equal(pinNatalMansionRule(legacy, on, 'sukuyo-ai'), null);
  assert.equal(pinNatalMansionRule({ natalMansionRule: NATAL_MANSION_META }, engineRolloutEnv({}), 'sukuyo-ai'), NATAL_MANSION_META);
});
