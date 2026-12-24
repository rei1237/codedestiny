import test from 'node:test';
import assert from 'node:assert/strict';

import { listHomeCatalog, getCatalogItem } from '../../lib/catalog/product-catalog.mjs';
import { readFileSync } from 'node:fs';
import {
  RESULT_NEXT_STEP, LEGACY_PRODUCT_HREF, pickNextCatalogItem, catalogItemHref,
  RESULT_NEXT_CANDIDATES, RESULT_NEXT_CONCERN_PRODUCTS, RESULT_NEXT_CONCERN_REASON, RESULT_NEXT_DEFAULT_REASON, pickNextRecommendation,
} from '../../lib/catalog/result-next-step.mjs';
import { CONCERN_IDS } from '../../lib/marketing/home-concerns.mjs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const nextCopy = JSON.parse(read('public/i18n/ko/catalog.json')).catalog.nextStep;

const homeIds = listHomeCatalog().map((item) => item.id);

test('every home product maps to a different home product', () => {
  assert.deepEqual(Object.keys(RESULT_NEXT_STEP).sort(), [...homeIds].sort());
  for (const id of homeIds) {
    const next = pickNextCatalogItem(id);
    assert.ok(next, id);
    assert.notEqual(next.id, id, `${id} must not recommend itself`);
    assert.ok(next.homeVisible, `${id} → ${next.id} must be a home product`);
    assert.equal(next.id, RESULT_NEXT_STEP[id]);
  }
});

test('pick is deterministic and falls back to the first other home product', () => {
  assert.equal(pickNextCatalogItem('love-now').id, pickNextCatalogItem('love-now').id);
  assert.equal(pickNextCatalogItem('unknown-product').id, homeIds[0]);
  assert.equal(pickNextCatalogItem(homeIds[0]).id !== homeIds[0], true);
});

test('href follows FLOW_V2: product screen when on, legacy page when off', () => {
  const item = getCatalogItem('life-golden-map');
  assert.equal(catalogItemHref(item, true), '/consultations/life-golden-map/');
  assert.equal(catalogItemHref(item, false), '/life-book-ai/');
  for (const id of homeIds) assert.match(LEGACY_PRODUCT_HREF[id] || '', /^\/[a-z0-9\-/]+\/$/, `${id} legacy href`);
  assert.equal(catalogItemHref(null), '');
});

test('rule table: every home product has ordered candidates, first one is the legacy 1:1 pick', () => {
  assert.deepEqual(Object.keys(RESULT_NEXT_CANDIDATES).sort(), [...homeIds].sort());
  for (const id of homeIds) {
    const candidates = RESULT_NEXT_CANDIDATES[id];
    assert.equal(candidates[0].id, RESULT_NEXT_STEP[id], id);
    assert.equal(new Set(candidates.map((entry) => entry.id)).size, candidates.length, `${id} repeats a candidate`);
    for (const entry of candidates) {
      assert.notEqual(entry.id, id, `${id} lists itself`);
      assert.ok(getCatalogItem(entry.id)?.homeVisible, `${id} → ${entry.id}`);
      assert.ok(nextCopy.reasons[entry.reasonKey], `${id} → ${entry.id} reason copy ${entry.reasonKey}`);
    }
    // 옵션이 없으면 기존 함수와 같은 상품이 나온다.
    const picked = pickNextRecommendation(id);
    assert.equal(picked.item.id, pickNextCatalogItem(id).id);
    assert.equal(picked.reasonKey, candidates[0].reasonKey);
  }
  assert.equal(pickNextRecommendation('unknown-product').item.id, pickNextCatalogItem('unknown-product').id);
  assert.equal(pickNextRecommendation('unknown-product').reasonKey, RESULT_NEXT_DEFAULT_REASON);
});

test('concern table uses the home concern ids and home products only', () => {
  assert.deepEqual(Object.keys(RESULT_NEXT_CONCERN_PRODUCTS).sort(), [...CONCERN_IDS].sort());
  assert.deepEqual(Object.keys(RESULT_NEXT_CONCERN_REASON).sort(), [...CONCERN_IDS].sort());
  for (const [concern, ids] of Object.entries(RESULT_NEXT_CONCERN_PRODUCTS)) {
    for (const id of ids) assert.ok(homeIds.includes(id), `${concern} → ${id}`);
    assert.ok(nextCopy.reasons[RESULT_NEXT_CONCERN_REASON[concern]], concern);
  }
});

test('recommendation skips seen and dismissed products, then prefers the picked concern', () => {
  // 기본: 신년운세 → 올해 조심할 때
  assert.equal(pickNextRecommendation('new-year-2027').item.id, 'year-caution');
  // 고른 고민이 연애면 연애 후보가 먼저, 이유도 고민 문구
  assert.deepEqual(
    (({ item, reasonKey }) => [item.id, reasonKey])(pickNextRecommendation('new-year-2027', { concern: 'love' })),
    ['love-now', 'concernLove'],
  );
  // 고민과 맞는 후보가 없으면 남은 첫 후보(기존 폴백)
  assert.deepEqual(
    (({ item, reasonKey }) => [item.id, reasonKey])(pickNextRecommendation('baby-naming', { concern: 'love' })),
    ['saju-reading', 'wholeChart'],
  );
  // 허용 목록 밖 고민·문자열이 아닌 값은 무시
  assert.equal(pickNextRecommendation('new-year-2027', { concern: 'constructor' }).item.id, 'year-caution');
  assert.equal(pickNextRecommendation('new-year-2027', { concern: 7 }).item.id, 'year-caution');
  // 본 상품·닫은 상품은 건너뛴다(고민과 맞아도)
  assert.equal(pickNextRecommendation('new-year-2027', { seenIds: ['year-caution'] }).item.id, 'neo-direct-strategy');
  assert.equal(pickNextRecommendation('new-year-2027', { dismissedIds: ['year-caution', 'neo-direct-strategy'] }).item.id, 'love-now');
  assert.equal(pickNextRecommendation('love-now', { concern: 'love', seenIds: ['love-pattern'], dismissedIds: ['compatibility'] }).item.id, 'saju-question');
  // 후보가 다 빠지면 홈 순서의 남은 첫 상품, 지금 상품은 끝까지 나오지 않는다
  const candidateIds = RESULT_NEXT_CANDIDATES['love-now'].map((entry) => entry.id);
  const beyond = pickNextRecommendation('love-now', { dismissedIds: candidateIds });
  assert.equal(beyond.item.id, homeIds.find((id) => id !== 'love-now' && !candidateIds.includes(id)));
  assert.equal(beyond.reasonKey, RESULT_NEXT_DEFAULT_REASON);
  assert.equal(pickNextRecommendation('love-now', { seenIds: homeIds }), null);
  for (const id of homeIds) {
    for (const concern of ['', ...CONCERN_IDS]) {
      const picked = pickNextRecommendation(id, { concern, dismissedIds: [RESULT_NEXT_STEP[id]] });
      assert.notEqual(picked.item.id, id);
      assert.notEqual(picked.item.id, RESULT_NEXT_STEP[id]);
    }
  }
});

test('same input always gives the same card and inputs are not mutated', () => {
  const options = Object.freeze({ concern: 'money', seenIds: Object.freeze(['saju-question']), dismissedIds: Object.freeze([]) });
  const first = pickNextRecommendation('tarot-three', options);
  for (let i = 0; i < 5; i += 1) assert.deepEqual(pickNextRecommendation('tarot-three', options), first);
  assert.equal(first.item.id, 'neo-direct-strategy');
  assert.doesNotMatch(read('lib/catalog/result-next-step.mjs'), /Math\.random|Date\.now|new Date|fetch\(/);
});

test('reason copy is one short plain line without guarantees or numbers', () => {
  assert.ok(nextCopy.dismiss);
  assert.ok(nextCopy.reasons[RESULT_NEXT_DEFAULT_REASON]);
  for (const [key, text] of Object.entries(nextCopy.reasons)) {
    assert.ok(text.length >= 10 && text.length <= 40, `${key} length ${text.length}`);
    assert.doesNotMatch(text, /\d|%|보장|반드시|무조건|확실|100|최고|1위|인기/, key);
  }
});

test('result card wiring: rule pick, cross-sell mark, one impression event, labelled dismiss', () => {
  const component = read('components/fortune/ResultNextSteps.tsx');
  assert.match(component, /pickNextRecommendation\(catalogId, ready \?/);
  assert.match(component, /useSyncExternalStore\(subscribeNever, readNextInputs, \(\) => SERVER_INPUTS\)/);
  assert.match(component, /const CONCERN_KEY = "cd:home-concern";/);
  assert.match(read('app/_entry/ConcernPicker.tsx'), /const STORAGE_KEY = 'cd:home-concern';/);
  assert.match(component, /className=\{styles\.pick\} data-cd-cross-sell=\{`\/result\/\$\{catalogId\}\/`\}/);
  assert.equal(component.match(/trackEvent\("result_next_view"/g)?.length, 1);
  assert.match(component, /<button type="button" className=\{styles\.dismiss\} aria-label=\{NEXT_COPY\.dismiss\}/);
  // 새 한국어 문구는 컴포넌트가 아니라 카탈로그 문구 파일에 둔다.
  assert.doesNotMatch(component, new RegExp(Object.values(nextCopy.reasons).concat(nextCopy.dismiss).map((text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')));
  const css = read('components/fortune/ResultNextSteps.module.css');
  assert.match(css, /\.dismiss \{[^}]*width: 44px;[^}]*height: 44px;/);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-fA-F]{3,8}\b|rgba?\(/);
});
