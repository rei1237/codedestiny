import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { EDITIONED_READINGS, PROMO_ENDS_BEFORE_CUTOFF, READING_EDITION_CUTOFF, decideReadingEdition, readingEvidenceKeys } from '../../lib/consultation/reading-edition.mjs';
import { applyReadingCopy, assertPrediction } from '../../worker/lib/reading-edition-copy.js';
import { isFreeFortuneFeatureKey, FREE_FORTUNE_PROMO_EXPIRES_AT } from '../../lib/payment/free-fortune-policy.mjs';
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

test('a purchase before the cutoff, or one without a time, keeps the first edition', () => {
  const before = new Date(Date.parse(READING_EDITION_CUTOFF) - 1); const at = new Date(READING_EDITION_CUTOFF);
  assert.equal(decideReadingEdition([]), 2);
  assert.equal(decideReadingEdition([at]), 2);
  for (const times of [[before], [at, before], [null], [at, undefined], ['not a date'], ['']]) assert.equal(decideReadingEdition(times), 1, JSON.stringify(times));
});

test('the cutoff is not earlier than the end of the free period, except for products still on sale', () => {
  assert.ok(PROMO_ENDS_BEFORE_CUTOFF, `무료 기간이 ${FREE_FORTUNE_PROMO_EXPIRES_AT}로 늘었습니다. READING_EDITION_CUTOFF 를 함께 정하세요.`);
  // 무료 목록에 없어 지금도 팔리는 상품. 기준 전에 산 사람은 1판을 받는다(옛 글 쪽으로 안전하다).
  assert.deepEqual(Object.keys(EDITIONED_READINGS).filter((key) => !isFreeFortuneFeatureKey(key)), ['saju-guardian-unlock']);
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
