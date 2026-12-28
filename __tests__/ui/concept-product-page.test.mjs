import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { CONCEPT_CONSULT_SCREENS, CONCEPT_LIVE_PRODUCT_IDS } from '../../lib/concept-consult/flags.mjs';
import { conceptCatalogItems, conceptSitemapPaths } from '../../lib/concept-consult/catalog.mjs';
import { CONCEPT_CONSULT_FLAG, conceptFeatureKey, isConceptSaleOpen, listConceptProducts } from '../../lib/concept-consult/registry.mjs';
import { PRODUCT_CATALOG, listConceptCatalog, listHomeCatalog } from '../../lib/catalog/product-catalog.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';
import { PAID_DELIVERY_PROMISE } from '../../js/core/delivery-promise.mjs';
import { questionPoster, questionThumb } from '../../lib/catalog/question-shelf.mjs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const screen = read('app/consultations/[slug]/_concept/ConceptProductScreen.tsx');
const result = read('app/consultations/[slug]/_concept/ConceptResultView.tsx');
const count = (text, needle) => text.split(needle).length - 1;

const LIVE = ['nine-charm', 'money-bowl', 'marriage-secret', 'reunion-reading'];

test('production build: only the four live products get a catalog item and a static path, none a sitemap path', () => {
  assert.deepEqual(conceptCatalogItems(false).map((item) => item.id), LIVE);
  assert.deepEqual(conceptSitemapPaths(), [], "/consultations/* is noindex in the ledger and _headers");
  assert.equal(listConceptCatalog().length, CONCEPT_CONSULT_SCREENS ? 9 : LIVE.length);
  assert.equal(PRODUCT_CATALOG.some((item) => item.id === 'nine-charm'), true);
  assert.equal(PRODUCT_CATALOG.some((item) => item.id === 'saju-tier'), CONCEPT_CONSULT_SCREENS);
  assert.equal(listHomeCatalog().some((item) => item.concept), false, 'home grid never lists concept items');
});

test('production sells exactly the products whose screens are built', () => {
  const values = [...read('worker/wrangler.toml').matchAll(new RegExp(`^${CONCEPT_CONSULT_FLAG}\\s*=\\s*"([^"]*)"`, 'gm'))].map((match) => match[1]);
  assert.equal(values.length, 1);
  assert.deepEqual(values[0].split(',').sort(), CONCEPT_LIVE_PRODUCT_IDS.map(conceptFeatureKey).sort());
  const open = listConceptProducts().map((product) => product.id).filter((id) => isConceptSaleOpen({ [CONCEPT_CONSULT_FLAG]: values[0] }, id));
  assert.deepEqual(open.sort(), [...CONCEPT_LIVE_PRODUCT_IDS].sort());
});

test('staging build: every product opens at the server price and stays out of the sitemap', () => {
  const items = conceptCatalogItems(true);
  assert.deepEqual(items.map((item) => item.id), ['nine-charm', 'money-bowl', 'marriage-secret', 'reunion-reading', 'saju-tier', 'crush-reading', 'slump-reading', 'noble-and-foe', 'egypt-oracle']);
  for (const item of items) assert.equal(item.price, FEATURE_KEY_PRICE_TABLE[item.legacy.productId].amountKRW);
  assert.equal(items[0].legacy.productId, 'concept-nine-charm');
  assert.equal(items[0].price, FEATURE_KEY_PRICE_TABLE['concept-nine-charm'].amountKRW);
  assert.equal(items[0].homeVisible, false);
  for (const product of listConceptProducts()) assert.notEqual(product.seo?.indexable, true, product.id);
  const page = read('app/consultations/[slug]/page.tsx');
  assert.match(page, /\.\.\.listConceptCatalog\(\)\.map\(/, 'static params come from the switched catalog');
  assert.match(page, /seo\.indexable\s*===\s*true/, 'noindex unless the definition opts in');
});

test('product screen has one button and shows the price before it', () => {
  assert.equal(count(screen, 'data-concept-pay'), 1);
  assert.equal(count(screen, '<Button '), 1, 'no second action competes with payment');
  // 금액은 두 곳: 제목 바로 아래(첫 화면)와 결제 전 확인 칸.
  assert.equal(count(screen, '<PriceTag '), 2);
  assert.ok(screen.indexOf('<h1') < screen.indexOf('<PriceTag '));
  assert.ok(screen.indexOf('<PriceTag ') < screen.indexOf('</header>'), 'the price is on the first screen');
  assert.ok(screen.lastIndexOf('<PriceTag ') > screen.indexOf('</header>'));
  assert.ok(screen.lastIndexOf('<PriceTag ') < screen.indexOf('data-concept-pay'));
  assert.match(screen, /ensurePaidAccess\(/, 'payment goes through the existing coin gate');
});

test('the button only pays with a complete input, and a paid or unknown payment sends to the archive', () => {
  assert.match(screen, /if \(input\) \{ void pay\(input\); return; \}/);
  assert.equal(count(screen, 'void pay('), 1, 'no other path starts a payment');
  assert.match(screen, /settled = paymentStageForbidsRepay\(stage\)/);
  assert.match(screen, /href=\{settled \? "\/records\/" : undefined\}/);
});

test('measurement sends the price key only and leaves payment events to the shared path', () => {
  assert.match(screen, /trackDiscovery\("view_item", \{ itemId: featureKey, itemListId: "landing", intentId: "consultation" \}\)/);
  assert.match(screen, /trackEvent\("concept_input_complete", \{ item_id: featureKey \}\)/);
  assert.match(result, /trackEvent\("fortune_result_view", \{ item_id: featureKey, result_state: shown,/);
  assert.doesNotMatch(screen + result, /"(purchase|purchase_complete|checkout_opened|purchase_attempt)"/);
});

test('question art exists for every offered size and never repeats the alt text source', () => {
  for (const id of ['money-bowl', 'nine-charm', 'reunion-reading', 'marriage-secret', 'saju-tier', 'crush-reading', 'slump-reading', 'noble-and-foe']) {
    for (const art of [questionPoster(id), questionThumb(id)]) {
      for (const entry of [...art.avif.split(', '), ...art.webp.split(', ')]) assert.ok(existsSync(new URL(`../../public${entry.split(' ')[0]}`, import.meta.url)), entry);
    }
  }
  assert.equal(questionPoster('egypt-oracle'), null, 'no art keeps the text header');
});

test('delivery promise and founder line stay word for word with their source', () => {
  const ui = JSON.parse(read('public/i18n/ko/concept.json')).concept.ui;
  assert.equal(ui.refundPromise, PAID_DELIVERY_PROMISE);
  assert.ok(read('lib/brand/founder.ts').includes(JSON.stringify(ui.trust).slice(1, -1)));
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
