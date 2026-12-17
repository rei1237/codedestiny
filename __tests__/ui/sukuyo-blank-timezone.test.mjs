// 본명숙 시간대(2026-12-17 2-5b). 빈 시간대를 UTC 0 으로 읽어 한국 15시 이후 출생의 월숙표 숙이 하루 밀리던 결함.
// 정정은 월숙표 판(새 기록·새 판)에만 적용하고, 판이 없는 예전 계산은 그대로 둔다. 실제로 UTC 0 을 준 해외 입력은 0 이다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateSukuyoForMoment, localMomentToUtc } from '../../worker/lib/sukuyo-astronomy.js';
import { NATAL_MANSION_META, natalMansionFromBirth } from '../../worker/lib/natal-mansion.js';

const moment = { year: 1990, month: 5, day: 15, hour: 15, minute: 30, calendarType: 'solar', birthTimeKnown: true };
const lunar = { mansionRule: NATAL_MANSION_META };
const name = async (extra, options = lunar) => { const row = await calculateSukuyoForMoment({}, { ...moment, ...extra }, options); return [row.mansion, row.timezoneOffsetHours]; };

test('1990-05-15 15:30 서울: 월숙표 정답은 위수(危宿)', () => {
  assert.equal(natalMansionFromBirth({ birthDate: '1990-05-15', birthTime: '15:30', calendarType: 'solar' }).nameHan, '危');
});

test('월숙표 판: 시간대가 비어 있으면 한국 시각으로 읽는다', async () => {
  for (const extra of [{}, { timezone: '' }, { timezone: '  ' }, { timezone: null }, { timezoneOffset: '' }, { timezone: 'Asia/Seoul' }, { timezoneOffset: 9 }]) {
    assert.deepEqual(await name(extra), ['위(危)', 9], JSON.stringify(extra));
  }
});

test('월숙표 판: 실제로 UTC 0 을 준 해외 출생은 0 으로 읽는다', async () => {
  for (const extra of [{ timezoneOffset: 0 }, { timezone: 0 }, { timezone: '0' }, { timezone: 'UTC' }, { timezone: 'Europe/London', month: 1 }]) {
    const [, offset] = await name(extra);
    assert.equal(offset, 0, JSON.stringify(extra));
  }
  assert.deepEqual(await name({ timezoneOffset: 0 }), ['실(室)', 0]);
});

test('판이 없는 예전 계산은 빈 시간대를 예전처럼 0 으로 둔다(이미 산 결과 보존)', async () => {
  assert.deepEqual(await name({}, {}), ['허(虛)', 0]);
  assert.equal(localMomentToUtc({ ...moment }).timezoneOffsetHours, 0);
  assert.equal(localMomentToUtc({ ...moment }, { blankAsKst: true }).timezoneOffsetHours, 9);
});

test('달력 날짜만 넘기는 호출(시각 미상)은 어느 쪽이든 같은 날이다', async () => {
  const row = await calculateSukuyoForMoment({}, { ...moment, hour: 12, minute: 0, birthTimeKnown: false }, lunar);
  assert.equal(row.mansion, '위(危)');
});
