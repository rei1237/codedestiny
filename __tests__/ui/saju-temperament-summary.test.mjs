import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { possibleHourPillars } from '../../lib/saju/natal-core/relations.mjs';
import { STEM_ORDER, BRANCH_ORDER } from '../../lib/saju/natal-core/tables.mjs';
import { classifyHedgeSentence } from '../../lib/consultation/hedge-scrub.mjs';
import { buildTemperamentSummary, TEMPERAMENT_SUMMARY_VERSION } from '../../lib/saju/temperament-summary.mjs';
import { buildTemperamentHeadline } from '../../lib/saju/temperament-headline.mjs';
import { buildSajuTraitProfileV2 } from '../../worker/lib/trait-profile/saju-profile.js';

const WOMAN_1990 = { year: '庚午', month: '辛巳', day: '庚辰', hour: '辛巳' };
function charts(count, seed = 23) {
  const next = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x7fffffff) * n); };
  return Array.from({ length: count }, () => {
    const y = next(60), d = next(60), m = next(12), hour = possibleHourPillars(STEM_ORDER[d % 10])[next(12)];
    return { year: STEM_ORDER[y % 10] + BRANCH_ORDER[y % 12], month: STEM_ORDER[((y % 5) * 2 + 2 + m) % 10] + BRANCH_ORDER[(2 + m) % 12], day: STEM_ORDER[d % 10] + BRANCH_ORDER[d % 12], hour: hour.g + hour.j };
  });
}

test('the summary opens with the same headline the LLM trait profile uses', () => {
  const summary = buildTemperamentSummary({ pillars: WOMAN_1990 });
  assert.equal(summary.version, TEMPERAMENT_SUMMARY_VERSION);
  assert.equal(summary.label, '초여름 불 앞에 놓인 쇠');
  assert.equal(summary.evidence, '庚 일간이 巳월에 태어남');
  assert.ok(summary.paragraphs[0].startsWith('맡은 일이 생기면 힘들다는 말보다 손이 먼저 나가요.'));
  assert.equal(summary.paragraphs.length, 3);
  for (const chart of charts(300)) {
    const profile = buildSajuTraitProfileV2({ pillars: chart });
    const row = buildTemperamentSummary({ pillars: chart });
    assert.equal(row.label, profile.headline.label);
    assert.deepEqual(row.facts.map((fact) => fact.key)[0], profile.headline.key);
  }
});

test('an unknown birth hour keeps only facts true for every hour and still gives a paragraph', () => {
  const { hour, ...noHour } = WOMAN_1990;
  const summary = buildTemperamentSummary({ pillars: noHour, compact: true });
  assert.equal(summary.timeUnknown, true);
  assert.equal(summary.paragraphs.length, 1);
  assert.equal(summary.facts.length, 1);
  assert.equal(buildTemperamentSummary({ pillars: WOMAN_1990, timeUnknown: true }).timeUnknown, true);
});

test('bad input gives null instead of throwing', () => {
  assert.equal(buildTemperamentSummary(), null);
  assert.equal(buildTemperamentSummary({ pillars: { year: 'xx', month: '辛巳', day: '庚辰' } }), null);
  assert.equal(buildTemperamentHeadline(), null);
  assert.equal(buildTemperamentHeadline({ dayStem: '庚', monthBranch: 'x' }), null);
});

test('the light browser headline is the compact server summary, letter for letter', () => {
  for (const chart of charts(1200, 5)) {
    const server = buildTemperamentSummary({ pillars: chart, compact: true });
    const browser = buildTemperamentHeadline({ dayStem: chart.day[0], monthBranch: chart.month[1] });
    assert.equal(browser.paragraph, server.paragraphs[0], `${chart.day}/${chart.month}`);
    assert.equal(browser.label, server.label);
  }
  assert.deepEqual(buildTemperamentHeadline({ dayStem: '경', monthBranch: '사' }), buildTemperamentHeadline({ dayStem: '庚', monthBranch: '巳' }));
});

test('every one of the 120 headlines is plain, confident and free of hedges or length promises', () => {
  for (const stem of STEM_ORDER) for (const branch of BRANCH_ORDER) {
    const row = buildTemperamentHeadline({ dayStem: stem, monthBranch: branch });
    assert.ok(row && row.paragraph.length > 80, `${stem}${branch}`);
    assert.doesNotMatch(row.paragraph, /\d+\s*(?:자|글자)(?![가-힣])|글자\s*수/u);
    for (const sentence of row.paragraph.split(/(?<=[.!?])\s+/u)) assert.notEqual(classifyHedgeSentence(sentence)?.kind, 'generic', sentence);
  }
});
