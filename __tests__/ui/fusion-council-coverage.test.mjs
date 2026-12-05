import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditCoverage, coreCoverageItems, COVERAGE_MAP, COVERAGE_NO_REPEAT_RULE, COVERAGE_SYSTEMS,
  coverageFocusText, coverageItemsForChapter, FUSION_COUNCIL_CHAPTER_KEY, resolveLifeChapterKey, TAROT_ORACLE_PARTS,
} from '../../lib/fusion-council/coverage-matrix.mjs';
import { fusionChapterCatalog, lifeProductCatalogs, tarotGeneralFromSource } from '../../scripts/lib/fusion-coverage-catalogs.mjs';

const fusionChapters = fusionChapterCatalog();
const lifeProducts = await lifeProductCatalogs();
const items = coreCoverageItems();

test('every standalone core item is mapped to existing chapters of products that include its system', () => {
  for (const system of COVERAGE_SYSTEMS) assert.ok(items.some((item) => item.system === system), system);
  assert.deepEqual(auditCoverage({ items, fusionChapters, lifeProducts }), []);
  assert.ok(fusionChapters.some((chapter) => chapter.key === FUSION_COUNCIL_CHAPTER_KEY));
  assert.deepEqual(lifeProducts.map((product) => product.id).sort(), ['fusion_all', 'fusion_astrology_tarot', 'fusion_saju_ziwei', 'fusion_sukuyo_vedic']);
});

test('audit fails closed on unmapped items, missing chapters, wrong-system chapters and stale entries', () => {
  const { 'saju:ch3': _removed, ...withoutOne } = COVERAGE_MAP;
  assert.ok(auditCoverage({ items, map: withoutOne, fusionChapters, lifeProducts }).some((e) => e.startsWith('unmapped core item: saju:ch3')));
  const badKey = { ...COVERAGE_MAP, 'saju:ch3': { topic: 't', fusion: ['nopeSection'], life: ['structure'] } };
  assert.ok(auditCoverage({ items, map: badKey, fusionChapters, lifeProducts }).some((e) => e.includes('nopeSection (no such chapter)')));
  const wrongSystem = { ...COVERAGE_MAP, 'saju:ch3': { topic: 't', fusion: ['ziweiSection'], life: ['structure'] } };
  assert.ok(auditCoverage({ items, map: wrongSystem, fusionChapters, lifeProducts }).some((e) => e.includes('does not cover saju')));
  const badLife = { ...COVERAGE_MAP, 'saju:ch3': { topic: 't', fusion: ['sajuSection'], life: ['disagreement'] } };
  assert.ok(auditCoverage({ items, map: badLife, fusionChapters, lifeProducts }).some((e) => e.startsWith('life fusion_saju_ziwei: saju:ch3 → life-disagreement')));
  const stale = { ...COVERAGE_MAP, 'saju:ch99': { topic: 't', fusion: ['sajuSection'], life: ['structure'] } };
  assert.ok(auditCoverage({ items, map: stale, fusionChapters, lifeProducts }).some((e) => e.startsWith('stale mapping: saju:ch99')));
  assert.notDeepEqual(auditCoverage({ items, fusionChapters: [], lifeProducts: [] }), []);
});

test('the duplicated tarot GENERAL list matches its source', () => {
  assert.deepEqual(TAROT_ORACLE_PARTS.map((part) => [...part]), tarotGeneralFromSource());
});

test('life tokens resolve to manifest keys; pair products only see their own systems', () => {
  assert.equal(resolveLifeChapterKey('saju', 'structure'), 'life-saju-structure');
  assert.equal(resolveLifeChapterKey('vedic', 'transition'), 'life-decade');
  assert.equal(resolveLifeChapterKey('tarot', 'answer'), 'life-answer');
  const rows = coverageItemsForChapter({ scope: 'life', chapterKey: 'life-relationships', systems: ['saju', 'ziwei'] });
  assert.ok(rows.length > 0);
  assert.ok(rows.every((row) => row.system === 'saju' || row.system === 'ziwei'));
});

test('focus text carries the no-repeat rule plus the items owned by the chapter', () => {
  const text = coverageFocusText({ scope: 'fusion', chapterKey: FUSION_COUNCIL_CHAPTER_KEY });
  assert.ok(text.includes(COVERAGE_NO_REPEAT_RULE));
  assert.ok(COVERAGE_NO_REPEAT_RULE.includes('반복하지 않는다') && COVERAGE_NO_REPEAT_RULE.includes('합의 결론'));
  assert.ok(text.includes('사주(') && text.includes('타로('));
  assert.ok(text.includes(COVERAGE_MAP['tarot:tension'].topic));
  assert.equal(coverageFocusText({ scope: 'fusion', chapterKey: 'shareText' }), '');
  assert.throws(() => coverageItemsForChapter({ scope: 'other', chapterKey: 'x' }));
});
