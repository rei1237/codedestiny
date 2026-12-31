import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import { CONCEPT_CONSULT_SCREENS, PUBLIC_CONCEPT_IDS } from '../../lib/concept-consult/flags.mjs';
import { conceptCatalogItems, conceptSitemapPaths } from '../../lib/concept-consult/catalog.mjs';
import { CONCEPT_CONSULT_FLAG, conceptFeatureKey, isConceptSaleOpen, listConceptProducts } from '../../lib/concept-consult/registry.mjs';
import { PRODUCT_CATALOG, listConceptCatalog, listHomeCatalog } from '../../lib/catalog/product-catalog.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';
import { PAID_DELIVERY_PROMISE } from '../../js/core/delivery-promise.mjs';
import { cardArtUrl, questionPoster, questionThumb } from '../../lib/catalog/question-shelf.mjs';
import { FENG_SHUI_PRODUCT } from '../../lib/concept-consult/products/feng-shui.mjs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const screen = read('app/consultations/[slug]/_concept/ConceptProductScreen.tsx');
const result = read('app/consultations/[slug]/_concept/ConceptResultView.tsx');
const count = (text, needle) => text.split(needle).length - 1;

const LIVE = ['nine-charm', 'money-bowl', 'marriage-secret', 'reunion-reading', 'success-path', 'crush-reading', 'slump-reading', 'noble-and-foe', 'feng-shui'];

test('production build: only the approved products get a catalog item and a static path, none a sitemap path', () => {
  const items = conceptCatalogItems(false);
  assert.deepEqual(items.map((item) => item.id), LIVE);
  assert.equal(items.at(-1).price, 20000);
  assert.equal(items.at(-1).legacy.productId, 'concept-feng-shui');
  assert.deepEqual(conceptSitemapPaths(false), [], 'the purchase and result URL stays out of search');
  assert.equal(listConceptCatalog().length, CONCEPT_CONSULT_SCREENS ? 10 : LIVE.length);
  assert.equal(PRODUCT_CATALOG.some((item) => item.id === 'nine-charm'), true);
  assert.equal(PRODUCT_CATALOG.some((item) => item.id === 'egypt-oracle'), CONCEPT_CONSULT_SCREENS);
  assert.equal(listHomeCatalog().some((item) => item.concept), false, 'home grid never lists concept items');
});

test('production never sells a product whose screen is not built', () => {
  const values = [...read('worker/wrangler.toml').matchAll(new RegExp(`^${CONCEPT_CONSULT_FLAG}\\s*=\\s*"([^"]*)"`, 'gm'))].map((match) => match[1]);
  assert.equal(values.length, 1);
  const open = listConceptProducts().map((product) => product.id).filter((id) => isConceptSaleOpen({ [CONCEPT_CONSULT_FLAG]: values[0] }, id));
  assert.deepEqual(open.filter((id) => !PUBLIC_CONCEPT_IDS.includes(id)), []);
  if (values[0] !== '0') assert.deepEqual(open.map(conceptFeatureKey).sort(), values[0].split(',').sort(), 'every key names a real product');
});

test('all locale files cover the complete feng shui reading and illustration descriptions', () => {
  const shape = (value) => Object.keys(value).sort().flatMap((key) =>
    typeof value[key] === 'string' ? (value[key].trim() ? [key] : []) : shape(value[key]).map(field => key + '.' + field));
  const copy = lang => JSON.parse(read(`public/i18n/${lang}/concept.json`)).concept.fengShui;
  const expected = shape(copy('ko'));
  const authored = JSON.parse(read('i18n/authored/concept-10.json'));
  assert.equal(expected.filter(field => /^c\d+\.alt$/.test(field)).length, 12);
  for (const lang of ['ko', 'en', 'ja', 'zh-CN', 'zh-TW', 'vi', 'hi', 'es', 'fr', 'de', 'nl', 'ms']) {
    const reading = copy(lang.toLowerCase());
    assert.deepEqual(shape(reading), expected, lang);
    for (const key of expected) {
      const published = key.split('.').reduce((parent, part) => parent[part], reading);
      assert.equal(authored['concept.fengShui.' + key]?.[lang], published, lang + ' ' + key);
    }
  }
});

test('staging build: every product opens at the server price and stays out of the sitemap', () => {
  const items = conceptCatalogItems(true);
  assert.deepEqual(items.map((item) => item.id), ['nine-charm', 'money-bowl', 'marriage-secret', 'reunion-reading', 'success-path', 'crush-reading', 'slump-reading', 'noble-and-foe', 'egypt-oracle', 'feng-shui']);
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

test('feng shui has a four-panel story and one illustration per paid chapter', () => {
  const { chapters } = FENG_SHUI_PRODUCT;
  const copy = JSON.parse(read('public/i18n/ko/concept.json')).concept.fengShui;
  const art = (name) => assert.ok(existsSync(new URL(`../../public/images/feng-shui/${name}.webp`, import.meta.url)), name);
  art('cover');
  for (let at = 1; at <= 4; at++) {
    art(`story-${at}`);
    assert.ok(copy[`cut${at}`].line && copy[`cut${at}`].alt);
  }
  assert.equal(chapters.length, 12);
  assert.deepEqual(new Set(chapters.map(({ master }) => master)), new Set(['yun', 'neo']));
  chapters.forEach(({ titleKey }, index) => {
    const id = `c${index + 1}`;
    assert.equal(titleKey, `concept.fengShui.${id}.title`);
    assert.ok(copy[id].title && copy[id].alt && copy[id].tip);
    art(`chapter-${index + 1}`);
  });
});

test('question art exists for every offered size and never repeats the alt text source', () => {
  for (const id of ['money-bowl', 'nine-charm', 'reunion-reading', 'marriage-secret', 'success-path', 'crush-reading', 'slump-reading', 'noble-and-foe', 'feng-shui']) {
    for (const art of [questionPoster(id), questionThumb(id)]) {
      for (const entry of [...art.avif.split(', '), ...art.webp.split(', ')]) assert.ok(existsSync(new URL(`../../public${entry.split(/[ ?]/)[0]}`, import.meta.url)), entry);
    }
  }
  assert.equal(questionPoster('egypt-oracle'), null, 'no art keeps the text header');
  // 같은 이름으로 다시 그린 그림은 모든 크기에 새 번호가 붙어야 옛 그림이 캐시에서 다시 나오지 않는다.
  for (const { src, avif, webp } of [questionPoster('crush-reading'), questionThumb('crush-reading')]) {
    for (const url of [src, ...`${avif}, ${webp}`.split(', ').map(entry => entry.split(' ')[0])]) assert.match(url, /\?v=2$/);
  }
  assert.doesNotMatch(questionPoster('slump-reading').src, /\?/);
  // 두 얼굴이 떨어진 그림만 16:9 카드에서 가로 그림을 쓴다.
  assert.match(cardArtUrl('noble-and-foe', 360), /noble-and-foe-wide-360\.webp/);
  assert.match(cardArtUrl('success-path', 360), /success-path-360\.webp/);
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
