/** @jest-environment node */
import {
  CONCEPT_SUKUYO_PAIR_FIELDS, SUKUYO_PAIR_MANSION_ID, buildSukuyoPairEvidence, loadSukuyoPair,
} from '../../worker/lib/concept-consult/evidence/sukuyo-pair.js';

// 두 사람 숙요 근거 — 본명숙 계산은 주입한 계산기로 대신한다(천문 엔진·네트워크 없음).
const MANSIONS = [{ index: 0, nameKo: '각', nameHan: '角', keywords: ['시작', '돌파'] }, { index: 1, nameKo: '항', nameHan: '亢', keywords: ['버팀'] }];
const input = (patch = {}) => ({
  birthDate: '1990-05-17', birthTime: '08:30', hasBirthTime: true, calendarType: 'solar', targetDate: '2026-12-24',
  partner: { birthDate: '1991-03-02', birthTime: '', hasBirthTime: false, calendarType: 'lunar', isLeapMonth: true },
  ...patch,
});
function calculator() {
  const calls = [];
  const run = async (env, moment, options) => { calls.push({ moment, options }); return { ...MANSIONS[calls.length - 1], birthTimeKnown: moment.birthTimeKnown }; };
  return { calls, run };
}
const pair = (me = MANSIONS[0], partner = MANSIONS[1], patch = {}) => ({ me, partner, mansionRule: 'lunar-table-v1', source: 'sukuyo-natal:lunar-table-v1', ...patch });
const factOf = (part, id) => part.facts.find((row) => row.id === id);

test('두 사람의 생일을 같은 산출법으로 한 번씩 계산한다', async () => {
  const { calls, run } = calculator();
  const raw = await loadSukuyoPair(input(), { calculator: run, mansionRule: 'lunar-table-v1' });
  expect(calls.map((call) => call.options)).toEqual([{ mansionRule: 'lunar-table-v1' }, { mansionRule: 'lunar-table-v1' }]);
  expect(calls[0].moment).toMatchObject({ year: 1990, month: 5, day: 17, hour: 8, minute: 30, calendarType: 'solar', birthTimeKnown: true, timezone: 'Asia/Seoul' });
  // 시간을 모르면 정오로 두고, 음력 윤달은 윤달로 넘긴다.
  expect(calls[1].moment).toMatchObject({ year: 1991, month: 3, day: 2, hour: 12, minute: 0, calendarType: 'lunar_leap', birthTimeKnown: false });
  expect(raw).toMatchObject({ me: { index: 0 }, partner: { index: 1 }, mansionRule: 'lunar-table-v1', source: 'sukuyo-natal:lunar-table-v1' });
});

test('산출법을 주지 않으면 스위치에서 고른다', async () => {
  const off = await loadSukuyoPair(input(), { calculator: calculator().run, env: {} });
  const on = await loadSukuyoPair(input(), { calculator: calculator().run, env: { NATAL_MANSION_LUNAR_TABLE_V1: SUKUYO_PAIR_MANSION_ID } });
  expect([off.mansionRule, on.mansionRule]).toEqual([null, 'lunar-table-v1']);
});

test('생년월일을 읽을 수 없으면 계산하지 않고 막는다', async () => {
  await expect(loadSukuyoPair(input({ partner: { birthDate: '' } }), { calculator: calculator().run, mansionRule: null }))
    .rejects.toMatchObject({ code: 'CONCEPT_EVIDENCE_INVALID' });
});

test('같은 입력은 언제나 같은 근거를 내고 필드 목록과 맞는다', () => {
  const part = buildSukuyoPairEvidence(pair());
  expect(part).toEqual(buildSukuyoPairEvidence(pair()));
  expect(part.facts.map((row) => row.id)).toEqual([...CONCEPT_SUKUYO_PAIR_FIELDS]);
  expect(part).toMatchObject({ engine: 'sukuyo', source: 'sukuyo-natal:lunar-table-v1', timing: [], unknown: [] });
});

test('두 숙 사이의 상성과 각자의 자리, 거리를 적는다', () => {
  const part = buildSukuyoPairEvidence(pair());
  expect(factOf(part, 'sukuyoMine')).toMatchObject({ value: '각(角)', detail: { index: 0, keywords: ['시작', '돌파'] } });
  expect(factOf(part, 'sukuyoPartner')).toMatchObject({ value: '항(亢)', source: 'sukuyo.natal.partner' });
  expect(factOf(part, 'sukuyoRelation')).toMatchObject({ value: '영친(榮親)', detail: { relationType: '영친', myRole: '친', partnerRole: '영' } });
  expect(factOf(part, 'sukuyoDistance')).toMatchObject({ value: '근거리(1칸)', detail: { shortest: 1, forward: 1, reverse: 26 } });
  // 같은 숙이면 명(命) 관계다.
  expect(factOf(buildSukuyoPairEvidence(pair(MANSIONS[0], MANSIONS[0])), 'sukuyoRelation').detail.relationType).toBe('명');
});

test('숙을 읽을 수 없으면 근거를 지어내지 않고, 시각에 따라 달라질 수 있으면 모름으로 남긴다', () => {
  expect(buildSukuyoPairEvidence(pair(MANSIONS[0], { nameKo: '항' })).facts).toEqual([]);
  expect(buildSukuyoPairEvidence().facts).toEqual([]);
  const byMoon = pair(MANSIONS[0], { ...MANSIONS[1], birthTimeKnown: false }, { mansionRule: null });
  expect(buildSukuyoPairEvidence(byMoon).unknown).toEqual(['partnerBirthTime']);
  expect(buildSukuyoPairEvidence({ ...byMoon, mansionRule: 'lunar-table-v1' }).unknown).toEqual([]);
});
