import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { FACT_PRACTICES, LUCKY_COLOR_NAMES, PRACTICE_POOLS, luckyForCard, practiceFor, swatchFor } from '../../lib/fortune/scroll-lucky.mjs';
import { allYeoniScrollLines, toneForScore, yeoniScrollSay } from '../../lib/fortune/yeoni-scroll-say.mjs';

const BANNED = /반드시|절대|틀림없|무조건|100%|운명|저주|재앙/u;
const EMOJI = /\p{Extended_Pictographic}/u;
const sentences = (text) => text.split(/(?<=[.!?])\s+/u).filter(Boolean);

test('두루마리 연이 한마디·실천 문구는 60자·2문장·해요체·단정어 금지 규칙을 지킨다', () => {
  const lines = [
    ...allYeoniScrollLines().map((row) => row.text),
    ...Object.values(PRACTICE_POOLS).flat(),
    ...FACT_PRACTICES,
  ];
  for (const text of lines) {
    assert.ok(text.length <= 60, `60자 초과: ${text}`);
    assert.ok(sentences(text).length <= 2, `2문장 초과: ${text}`);
    assert.ok(/(요|죠)[.!]?$/u.test(text), `해요체 아님: ${text}`);
    assert.doesNotMatch(text, BANNED, `단정어: ${text}`);
    assert.doesNotMatch(text, EMOJI, `이모지: ${text}`);
  }
  for (const pool of Object.values(PRACTICE_POOLS)) assert.ok(pool.length >= 6);
});

test('같은 날짜·키는 같은 값이고, 이웃한 두 날짜는 같은 문구를 받지 않는다', () => {
  const a = { dateKey: '2026-11-21', key: 'rat' };
  assert.deepEqual(yeoniScrollSay({ ...a, score: 8 }), yeoniScrollSay({ ...a, score: 8 }));
  for (let day = 1; day < 30; day += 1) {
    const d1 = `2026-11-${String(day).padStart(2, '0')}`;
    const d2 = `2026-11-${String(day + 1).padStart(2, '0')}`;
    assert.notEqual(yeoniScrollSay({ dateKey: d1, key: 'rat', score: 6 }).text, yeoniScrollSay({ dateKey: d2, key: 'rat', score: 6 }).text);
    assert.notEqual(practiceFor({ dateKey: d1, key: 'rat' }), practiceFor({ dateKey: d2, key: 'rat' }));
  }
});

const root = fileURLToPath(new URL('../../', import.meta.url));
const bundle = await build({
  stdin: { contents: "export { buildTodaySajuPublic } from './worker/lib/today-saju-detail.js'; export { buildTodaySukuyoPublic } from './worker/lib/today-sukuyo-detail.js'; export { buildTodayVedicPublic } from './worker/lib/today-vedic-detail.js'; export { buildTodayNumberPublic, buildTodayNumberDetail } from './worker/lib/today-number-detail.js'; export { getSukuyoByIndex } from './worker/lib/sukuyo-premium.js'; export { GRAHA_KO } from './worker/lib/vedic-derived-calculations.js'; export { getNakshatraAttributes } from './constants/nakshatra-attributes.js';", resolveDir: root },
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent',
});
const worker = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const usable = (luck, label) => {
  assert.ok(luck, label);
  assert.ok(LUCKY_COLOR_NAMES.includes(luck.colorKr) && luck.swatch, label);
  assert.ok(Number.isInteger(luck.number) && luck.number >= 1 && luck.number <= 33, label);
  assert.match(luck.why, /(요|죠)\.$/u, label);
  assert.doesNotMatch(luck.why, /undefined|null|수 있|보여요/u, label);
};

test('실제 카드의 근거 줄에서 색·숫자·실천이 나온다', () => {
  for (const [index, stem] of [...'甲乙丙丁戊己庚辛壬癸'].entries()) usable(luckyForCard({ system: 'saju', ...worker.buildTodaySajuPublic({ stem, branch: [...'子丑寅卯辰巳午未申酉'][index] }) }), stem);
  for (let index = 0; index < 27; index += 1) {
    const mansion = worker.getSukuyoByIndex(index);
    usable(luckyForCard({ system: 'sukuyo', ...worker.buildTodaySukuyoPublic({ ...mansion, index }) }), mansion.nameKo);
    const attrs = worker.getNakshatraAttributes(index);
    usable(luckyForCard({ system: 'vedic', anchor: `오늘의 달자리 · ${attrs.nameKo} (지배성 ${worker.GRAHA_KO[attrs.lord]})` }), attrs.nameKo);
  }
  for (let day = 1; day <= 28; day += 1) {
    const today = { year: 2026, month: 11, day };
    const card = { system: 'number', personalized: true, ...worker.buildTodayNumberDetail({ month: 4, day: 17 }, today) };
    const luck = luckyForCard(card);
    usable(luck, card.anchor);
    assert.ok(card.anchor.includes(`· ${luck.number}`), '오늘의 수를 그대로 쓴다');
  }
  assert.deepEqual([toneForScore(9), toneForScore(6), toneForScore(2), toneForScore(undefined)], ['high', 'mid', 'low', 'mid']);
  assert.equal(swatchFor('없는 색'), null);
});

test('사주의 색과 수는 서버가 고른 보완할 기운의 것이다', () => {
  // 갑목 일간에 경금(편관)이 무거우면 그 힘을 물(인성)로 흘린다.
  const officer = luckyForCard({ system: 'saju', anchor: '오늘의 일진 · 경자일 (금)', detail: '내 일간 갑(甲) · 오늘 편관', remedy: { element: '수', how: 'flow', against: '금', from: 'stem', hourKnown: true } });
  assert.deepEqual([officer.colorKr, officer.number], ['딥 네이비', 1]);
  assert.match(officer.why, /쇠의 기운이 내 명식에는 무거워요\. 그 힘을 흘려보내는 물의/u);
  for (const how of ['flow', 'hold', 'need']) for (const from of ['stem', 'branch']) for (const hourKnown of [true, false]) {
    usable(luckyForCard({ system: 'saju', anchor: '오늘의 일진 · 기축일 (토)', detail: '내 일간 갑(甲) · 오늘 정재', remedy: { element: '목', how, against: '토', from, hourKnown } }), [how, from, hourKnown].join());
  }
  // 보완할 기운을 정하지 못한 명식은 날짜의 기운만 말하고, 내 명식이 반긴다고 하지 않는다.
  const open = luckyForCard({ system: 'saju', anchor: '오늘의 일진 · 무자일 (토)', detail: '내 일간 갑(甲) · 오늘 편재' }, { tomorrow: true });
  assert.deepEqual([open.colorKr, open.number], ['샴페인 골드', 5]);
  assert.doesNotMatch(open.why, /내 명식/u);
});

test('근거 줄이 없으면 지어내지 않고, 해시로 고르는 길이 없다', () => {
  for (const system of ['saju', 'sukuyo', 'vedic', 'number', 'zodiac']) assert.equal(luckyForCard({ system, anchor: '' }), null);
  const source = readFileSync(new URL('../../lib/fortune/scroll-lucky.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /hash32|Math\.imul|Math\.random|birthKey/u);
});
