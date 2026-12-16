// 나침반 점수는 계산된 사실에서만 나온다(2026-12-16). 해시·글자·고정 순서가 다시 들어오면 실패한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compassRuntime } from '../../scripts/lib/static-voice-families.mjs';

const m = await compassRuntime();
const input = (birthDate, extra = {}) => ({ birth: { birthDate, birthTime: '08:20', gender: 'female', calendarType: 'solar' }, answers: [], dateSeed: '2026-12-16', tarotCard: 17, ...extra });
const move = { direction: 'career', stance: 'move' };
const stay = { direction: 'career', stance: 'stay' };

test('같은 입력은 같은 결과, 다른 명식은 다른 점수', async () => {
  const [a, again, b] = await Promise.all([m.computeDirectionField(input('1992-04-17')), m.computeDirectionField(input('1992-04-17')), m.computeDirectionField(input('1981-09-03'))]);
  assert.deepEqual(a, again);
  assert.notDeepEqual(a.directions.map((d) => [d.key, d.score]), b.directions.map((d) => [d.key, d.score]));
  assert.notDeepEqual(a.timeline, b.timeline);
});

test('고민 글·감정은 점수를 바꾸지 않고, 카드는 뽑은 번호만 읽는다', async () => {
  const base = await m.computeDirectionField(input('1992-04-17'));
  const other = await m.computeDirectionField(input('1992-04-17', { situation: '전혀 다른 고민', emotion: 'tired' }));
  assert.deepEqual(base.directions, other.directions);
  assert.deepEqual(base.timeline, other.timeline);
  const noCard = await m.computeDirectionField(input('1992-04-17', { tarotCard: undefined }));
  assert.ok(!noCard.sources.includes('tarot'), '뽑은 카드가 없으면 타로를 지어내지 않는다');
});

test('순항도와 사주 점수는 근거 점수의 합이다', async () => {
  const field = await m.computeDirectionField(input('1992-04-17'));
  const saju = field.raw.saju.saju;
  assert.equal(field.now.momentum, saju.phases.now.momentum);
  for (const key of ['now', 'd30', 'd90', 'y1', 'y3']) {
    assert.equal(saju.phases[key].momentum, m.totalOf(saju.phases[key].facts));
    assert.equal((key === 'now' ? field.now : field.timeline[key]).momentum, saju.phases[key].momentum);
  }
  const result = m.computeCrossroad(field, '이직', '잔류', { a: move, b: stay });
  for (const option of result.options) assert.equal(option.systemScores.saju, m.totalOf(option.facts));
});

test('갈림길: 글자를 바꿔도 점수가 같고, 순서를 바꿔도 권하는 길이 같고, 같은 성격의 두 길은 견주지 않는다', async () => {
  const field = await m.computeDirectionField(input('1992-04-17'));
  const one = m.computeCrossroad(field, '이직한다', '남는다', { a: move, b: stay });
  const renamed = m.computeCrossroad(field, 'ㄱ', '완전히 다른 긴 이름', { a: move, b: stay });
  const swapped = m.computeCrossroad(field, '남는다', '이직한다', { a: stay, b: move });
  assert.deepEqual(one.options.map((o) => [o.total, o.systemScores]), renamed.options.map((o) => [o.total, o.systemScores]));
  assert.equal(one.options.find((o) => o.id === one.recommended).stance, swapped.options.find((o) => o.id === swapped.recommended).stance);
  assert.throws(() => m.computeCrossroad(field, 'a', 'b', { a: move, b: move }), /CROSSROAD_PATHS_IDENTICAL/);
});

test('적은 말에서 길의 성격을 짐작하고, 모르면 비워 둔다', () => {
  assert.deepEqual(m.guessPathKind('이직한다'), { direction: 'career', stance: 'move' });
  assert.deepEqual(m.guessPathKind('지금 회사에 남는다'), { direction: 'career', stance: 'stay' });
  assert.deepEqual(m.guessPathKind('고백한다'), { direction: 'love', stance: 'move' });
  assert.deepEqual(m.guessPathKind('파란 문'), { direction: null, stance: null });
});

test('근거 문장에 얼버무림이 없고, 점수 경로에 해시가 없다', async () => {
  const field = await m.computeDirectionField(input('1981-09-03'));
  const { directions, stance, phases } = field.raw.saju.saju;
  const facts = [...Object.values(directions), ...Object.values(stance), ...Object.values(phases).map((p) => p.facts)].flat();
  assert.ok(facts.length > 30);
  for (const fact of facts) assert.doesNotMatch(fact.ko, /수 있어요|수도 있|아마|같아요|undefined|NaN/, fact.ko);
  for (const file of ['directionScore', 'crossroad', 'sajuReading', 'adapters/tarotAdapter']) {
    const source = fs.readFileSync(new URL(`../../app/destiny-compass/_engine/${file}.ts`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    assert.doesNotMatch(source, /hash|jitter|charCodeAt|Math\.random|new Date/i, file);
  }
});
