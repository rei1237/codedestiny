import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { CONCEPT_CONSULT_SCREENS } from '../../lib/concept-consult/flags.mjs';
import { conceptCatalogItems, conceptSitemapPaths } from '../../lib/concept-consult/catalog.mjs';
import { PRODUCT_CATALOG, listConceptCatalog, listHomeCatalog } from '../../lib/catalog/product-catalog.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const screen = read('app/consultations/[slug]/_concept/ConceptProductScreen.tsx');
const result = read('app/consultations/[slug]/_concept/ConceptResultView.tsx');
const count = (text, needle) => text.split(needle).length - 1;

test('switch off: no catalog item, no static path, no sitemap path', () => {
  assert.deepEqual(conceptCatalogItems(false), []);
  assert.deepEqual(conceptSitemapPaths(false), []);
  assert.equal(listConceptCatalog().length, CONCEPT_CONSULT_SCREENS ? 5 : 0);
  assert.equal(PRODUCT_CATALOG.some((item) => item.id === 'nine-charm'), CONCEPT_CONSULT_SCREENS);
  assert.equal(listHomeCatalog().some((item) => item.concept), false, 'home grid never lists concept items');
});

test('switch on: nine-charm opens at the server price, stays out of the sitemap until marked indexable', () => {
  const items = conceptCatalogItems(true);
  assert.deepEqual(items.map((item) => item.id), ['nine-charm', 'money-bowl', 'marriage-secret', 'reunion-reading', 'egypt-oracle']);
  for (const item of items) assert.equal(item.price, FEATURE_KEY_PRICE_TABLE[item.legacy.productId].amountKRW);
  assert.equal(items[0].legacy.productId, 'concept-nine-charm');
  assert.equal(items[0].price, FEATURE_KEY_PRICE_TABLE['concept-nine-charm'].amountKRW);
  assert.equal(items[0].homeVisible, false);
  assert.deepEqual(conceptSitemapPaths(true), []);
  const page = read('app/consultations/[slug]/page.tsx');
  assert.match(page, /\.\.\.listConceptCatalog\(\)\.map\(/, 'static params come from the switched catalog');
  assert.match(page, /seo\.indexable\s*===\s*true/, 'noindex unless the definition opts in');
});

test('product screen has one pay button and shows the price before it', () => {
  assert.equal(count(screen, 'data-concept-pay'), 1);
  assert.equal(count(screen, '<Button '), 1, 'no second action competes with payment');
  // 금액은 두 곳: 제목 바로 아래(첫 화면)와 결제 버튼 바로 위.
  assert.equal(count(screen, '<PriceTag '), 2);
  assert.ok(screen.indexOf('<h1') < screen.indexOf('<PriceTag '));
  assert.ok(screen.indexOf('<PriceTag ') < screen.indexOf('</header>'), 'the price is on the first screen');
  assert.ok(screen.lastIndexOf('<PriceTag ') > screen.indexOf('</header>'));
  assert.ok(screen.lastIndexOf('<PriceTag ') < screen.indexOf('data-concept-pay'));
  assert.match(screen, /ensurePaidAccess\(/, 'payment goes through the existing coin gate');
});

test('copy never promises a length, a review count, a discount or a disclaimer', () => {
  const banned = /\d[\d,]*\s*(자|글자|characters|字|文字)|후기|명이 |마감|적중|할인|보장하지|참고용/;
  const ko = read('public/i18n/ko/concept.json');
  assert.doesNotMatch(ko, banned);
  assert.doesNotMatch(read('content/product-details/nine-charm/manifest.json'), banned);
  for (const lang of ['en', 'ja', 'zh-cn', 'zh-tw']) assert.doesNotMatch(read(`public/i18n/${lang}/concept.json`), /\d[\d,]*\s*(characters|字|文字)/);
  assert.match(ko, /\{chapters\}장 · 이어서 묻기 \{followUps\}회/);
});

test('share line carries the two tail types only; reopening uses the saved result', () => {
  assert.match(read('public/i18n/ko/concept.json'), /내 꼬리는 \{main\}, 숨은 꼬리는 \{sub\}\./);
  assert.doesNotMatch(result, /birth|pillars|profile/i, 'result view never touches birth data');
  assert.match(screen, /api\.open\(/, 'a resultId in the address reopens without paying again');
});
