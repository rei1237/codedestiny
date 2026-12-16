import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { EDITIONED_READINGS, READING_EDITIONS, decideReadingEdition, readingEvidenceKeys } from '../../lib/consultation/reading-edition.mjs';
import { applyReadingCopy, assertPrediction, readingCopy } from '../../worker/lib/reading-edition-copy.js';
import { EDITION_COPY } from '../../worker/lib/reading-edition-rules.js';
import { BROWSER_RENDERED, PEOPLE, SERVER_RENDERED, koreanLiterals, renderLegacyReading } from '../../scripts/lib/reading-edition-renders.mjs';

// 1판 = 예전에 산 사람이 다시 열 때 보는 글. 렌더러의 문구를 고치면 여기서 걸린다 —
// 새 문구는 렌더러가 아니라 worker/lib/reading-edition-rules.js(2판)에 쓴다.
// 계산 결함을 바로잡아 1판이 바뀌어야 할 때만 사용자 승인 뒤 READING_EDITION_WRITE=1 로 다시 만든다.
const FIXTURE = new URL('../fixtures/reading-edition-1.json', import.meta.url);
const sha = (text) => createHash('sha256').update(text).digest('hex').slice(0, 32);
const write = process.env.READING_EDITION_WRITE === '1';
const frozen = !write && existsSync(FIXTURE) ? JSON.parse(readFileSync(FIXTURE, 'utf8')) : {};
const fresh = {};

for (const featureKey of SERVER_RENDERED) {
  test(`${featureKey}: the first edition still renders the original words`, async () => {
    fresh[featureKey] = await Promise.all(PEOPLE.map(async (person) => sha(JSON.stringify(await renderLegacyReading(featureKey, person)))));
    if (!write) assert.deepEqual(fresh[featureKey], frozen[featureKey]);
  });
}
for (const featureKey of Object.keys(BROWSER_RENDERED)) {
  test(`${featureKey}: the original words in the browser renderer are unchanged`, async () => {
    const words = await koreanLiterals(featureKey);
    assert.ok(words.length > 12, `${featureKey} froze only ${words.length} strings`);
    fresh[featureKey] = [sha(JSON.stringify(words))];
    if (!write) assert.deepEqual(fresh[featureKey], frozen[featureKey]);
  });
}
test('every editioned product is frozen', () => {
  if (write) writeFileSync(FIXTURE, `${JSON.stringify(fresh, null, 2)}\n`);
  assert.deepEqual(Object.keys(fresh).sort(), Object.keys(EDITIONED_READINGS).sort());
});

test('a purchase keeps the edition on sale at that moment; one without a time keeps the first', () => {
  const second = Date.parse('2026-12-18T00:00:00+09:00'); const third = Date.parse('2027-01-10T00:00:00+09:00');
  const editions = [{ edition: 2, startsAt: '2026-12-18T00:00:00+09:00' }, { edition: 3, startsAt: '2027-01-10T00:00:00+09:00' }];
  for (const [times, edition] of [
    [[], 3], [[third], 3], [[new Date(third - 1)], 2], [[second], 2], [[second - 1], 1], [[third, second], 2], [[third, second - 1], 1],
    [[null], 1], [[third, undefined], 1], [['not a date'], 1], [[''], 1],
  ]) assert.equal(decideReadingEdition(times, editions), edition, JSON.stringify(times));
});

test('editions are listed oldest first with a start time in Korea, and only listed editions have copy', () => {
  READING_EDITIONS.forEach(({ edition, startsAt }, index) => {
    assert.equal(edition, index + 2);
    assert.match(startsAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+09:00$/);
    if (index) assert.ok(Date.parse(startsAt) > Date.parse(READING_EDITIONS[index - 1].startsAt), startsAt);
    assert.equal(decideReadingEdition([startsAt]), edition);
    assert.equal(decideReadingEdition([Date.parse(startsAt) - 1]), edition - 1);
  });
  for (const number of Object.keys(EDITION_COPY)) assert.ok(READING_EDITIONS.some(({ edition }) => edition === Number(number)), `${number}판이 READING_EDITIONS 에 없습니다.`);
});

test('a product uses the copy of its edition, or of the nearest edition below it', () => {
  assert.equal(readingCopy('rpt_quantumCard', 1), null);
  assert.equal(readingCopy('rpt_quantumCard', 2), EDITION_COPY[2].rpt_quantumCard);
  const newest = Math.max(...Object.keys(EDITION_COPY).filter((number) => Object.hasOwn(EDITION_COPY[number], 'rpt_quantumCard')).map(Number));
  assert.equal(readingCopy('rpt_quantumCard', 99), EDITION_COPY[newest].rpt_quantumCard);
  assert.equal(readingCopy('no-such-product', 99), null);
});

test('evidence keys cover the product, its bundle and the spelling variants', () => {
  const keys = readingEvidenceKeys('rpt_energyCoordCard');
  for (const key of ['rpt_energyCoordCard', 'unlock.rpt_energyCoordCard', 'saju_lifetime_bundle', 'allPaidSaju', 'travelDestiny', 'saju-lifetime-bundle']) assert.ok(keys.includes(key), key);
});

test('hedged predictions become statements; choices and quoted lines stay', () => {
  for (const [from, to] of [
    ['일정이 겹치면 지칠 수 있습니다.', '일정이 겹치면 지칩니다.'], ['마음이 어려울 수 있습니다.', '마음이 어렵습니다.'], ['기회가 있을 수 있어요.', '기회가 있어요.'], ['방향이 바뀔 수 있어요.', '방향이 바뀌어요.'],
    ['말이 엇갈릴 수 있고, 약속이 흔들릴 수 있습니다.', '말이 엇갈리고, 약속이 흔들립니다.'], ['속도가 느려질 수 있어요.', '속도가 느려져요.'], ['결과가 흐를 수 있지만 남습니다.', '결과가 흐르지만 남습니다.'],
    ['오늘부터 고칠 수 있습니다.', '오늘부터 고칠 수 있습니다.'], ['직접 고를 수 있어요.', '직접 고를 수 있어요.'],
  ]) assert.equal(assertPrediction(from), to);
});

test('the second edition changes words only: markup, styles and cells survive', () => {
  const rules = { replace: [['보완 후보', '채워 줄 기운']], keep: [/진료/] };
  const html = '<style>.a{content:"보완 후보"}</style><p title="보완 후보">보완 후보가 큽니다. 이 풀이는 참고 자료일 뿐입니다.</p><p>참고용으로만 봐 주세요.</p><p>저녁에는 물가를 천천히 걸어 보세요. 다음 날이 가볍습니다.</p><p>저녁에는 물가를 천천히 걸어 보세요. 잠이 깊어집니다.</p><p>저녁에는 물가를 천천히 걸어 보세요.</p>';
  assert.equal(applyReadingCopy('x', { html, css: 'a' }, rules).html, '<style>.a{content:"보완 후보"}</style><p title="보완 후보">채워 줄 기운가 큽니다.</p><p>참고용으로만 봐 주세요.</p><p>저녁에는 물가를 천천히 걸어 보세요. 다음 날이 가볍습니다.</p><p>잠이 깊어집니다.</p><p>저녁에는 물가를 천천히 걸어 보세요.</p>');
  assert.deepEqual(applyReadingCopy('x', { a: ['보완 후보'], n: 3, id: '보완 후보' }, { ...rules, skip: ['id'] }), { a: ['채워 줄 기운'], n: 3, id: '보완 후보' });
  assert.equal(applyReadingCopy('no-such-product', html), html);
});

test('a repeated line takes the next wording, and a new screen starts counting again', () => {
  const rules = { again: { '오늘은 물가를 걸으며 마음을 가라앉히세요.': ['이번에는 숲길을 걸으며 숨을 고르세요.'] }, fresh: /새 화면/, apart: ['list'] };
  const line = '<p>오늘은 물가를 걸으며 마음을 가라앉히세요.</p>';
  assert.equal(applyReadingCopy('x', line + line + '<h3>새 화면</h3>' + line, rules), line + '<p>이번에는 숲길을 걸으며 숨을 고르세요.</p><h3>새 화면</h3>' + line);
  assert.deepEqual(applyReadingCopy('x', { a: line, list: [line] }, rules), { a: line, list: [line] });
});

test('a particle baked into a template follows the word before it, and a dropped first sentence keeps the gap after its label', () => {
  const copy = (text) => applyReadingCopy('vedic_basic_reading', [text])[0];
  assert.equal(copy('Raja Yoga: 수성와 금성의 결합'), 'Raja Yoga: 수성과 금성의 결합');
  assert.equal(copy('수성의 요가 포인트는 라후과 이어집니다.'), '수성의 요가 포인트는 라후와 이어집니다.');
  assert.equal(copy('는 당신의 사회적 사명을 상징합니다. 자아과 아버지의 카르마를 세상에 펼칠 때'), '은 당신의 사회적 사명을 상징합니다. 자아와 아버지의 카르마를 세상에 펼칠 때');
  const line = '오늘은 물가를 걸으며 마음을 가라앉히세요.';
  assert.equal(applyReadingCopy('x', `<p>${line}</p><b>코칭:</b> ${line} 숲길도 좋습니다.`, {}), `<p>${line}</p><b>코칭:</b> 숲길도 좋습니다.`);
});
