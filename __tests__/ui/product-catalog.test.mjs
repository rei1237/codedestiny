import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  PRODUCT_CATALOG, CATALOG_NARRATORS, CATALOG_CATEGORIES, CATALOG_INPUTS, HOME_VISIBLE_LIMIT,
  listHomeCatalog, getCatalogItem, resolveCatalogPurchase,
} from '../../lib/catalog/product-catalog.mjs';
import { resolvePassApplicability, pickBestCoupon, pickAutoBenefit } from '../../lib/catalog/benefit-eligibility.mjs';
import { resolveDisplayPrice } from '../../lib/catalog/display-price.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';
import { FLOW_V2 } from '../../lib/flow-v2/flags.mjs';

const LOCALE_FILES = ['ko', 'en', 'ja', 'zh-cn', 'zh-tw', 'vi', 'hi', 'es', 'fr', 'de', 'nl', 'ms'];
const ENGLISH_COPY = ['vi', 'hi', 'es', 'fr', 'de', 'nl', 'ms'];
const dictFile = (lang, name) => JSON.parse(readFileSync(new URL(`../../public/i18n/${lang}/${name}.json`, import.meta.url), 'utf8'));
// 컨셉 상담 항목(화면 스위치가 켜졌을 때만 카탈로그에 있다)의 키는 concept.json 에 있다.
const dict = (lang) => dictFile(lang, 'catalog');
const keyDict = (lang) => ({ ...dict(lang), ...dictFile(lang, 'concept') });
const lookup = (obj, key) => key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), obj);

const purchases = (item) => [resolveCatalogPurchase(item, 'base'), item.deep ? resolveCatalogPurchase(item, 'deep') : null].filter(Boolean);

test('FLOW_V2 flag ships on (2026-12-19 owner: "V2는 ON으로 해서 운영에 반영")', () => {
  assert.equal(FLOW_V2, true);
});

test('catalog ids are unique and fields use the fixed enums', () => {
  const ids = PRODUCT_CATALOG.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const item of PRODUCT_CATALOG) {
    assert.ok(item.narrator === null || CATALOG_NARRATORS.includes(item.narrator), `${item.id} narrator`);
    assert.ok(CATALOG_CATEGORIES.includes(item.category), `${item.id} category`);
    assert.ok(CATALOG_INPUTS.includes(item.inputs), `${item.id} inputs`);
    assert.equal(getCatalogItem(item.id), item);
  }
});

test('every legacy product key exists in the server price registry', () => {
  const missing = PRODUCT_CATALOG.flatMap((item) => purchases(item)
    .filter((p) => !FEATURE_KEY_PRICE_TABLE[p.legacy.productId])
    .map((p) => `${item.id}/${p.depth}: ${p.legacy.productId}`));
  assert.deepEqual(missing, [], `legacy keys missing from paid-feature-registry:\n${missing.join('\n')}`);
});

test('catalog prices match the server price registry (fix the catalog, not the server)', () => {
  const mismatches = PRODUCT_CATALOG.flatMap((item) => purchases(item)
    .filter((p) => FEATURE_KEY_PRICE_TABLE[p.legacy.productId]
      && FEATURE_KEY_PRICE_TABLE[p.legacy.productId].amountKRW !== p.price)
    .map((p) => `${item.id}/${p.depth}: catalog ${p.price} != server ${FEATURE_KEY_PRICE_TABLE[p.legacy.productId].amountKRW} (${p.legacy.productId})`));
  assert.deepEqual(mismatches, [], `price mismatches:\n${mismatches.join('\n')}`);
});

test('home shows at most 12 items, each with at most one deep option, in sort order', () => {
  const home = listHomeCatalog();
  assert.ok(home.length <= HOME_VISIBLE_LIMIT);
  assert.equal(home.length, 12);
  assert.deepEqual(home.map((item) => item.sortOrder), [...home.map((item) => item.sortOrder)].sort((a, b) => a - b));
  for (const item of PRODUCT_CATALOG) {
    assert.ok(item.deep === null || (typeof item.deep === 'object' && !Array.isArray(item.deep)), `${item.id} deep≤1`);
    if (item.deep) assert.ok(item.deep.price > item.price, `${item.id} deep costs more`);
  }
});

test('every referenced i18n key exists in all 12 locales; copied locales mirror English', () => {
  const en = keyDict('en');
  for (const lang of LOCALE_FILES) {
    const d = keyDict(lang);
    for (const item of PRODUCT_CATALOG) {
      for (const key of [item.titleKey, item.hookKey, item.worldNameKey, item.deep?.labelKey].filter(Boolean)) {
        const value = lookup(d, key);
        assert.equal(typeof value, 'string', `${lang}: ${key}`);
        assert.ok(value.trim(), `${lang}: ${key} empty`);
        if (ENGLISH_COPY.includes(lang)) assert.equal(value, lookup(en, key), `${lang}: ${key} should copy en`);
      }
    }
  }
});

test('copy never says "부터" or uses "~" price ranges', () => {
  for (const lang of LOCALE_FILES) {
    const text = JSON.stringify(dict(lang));
    assert.ok(!text.includes('부터'), `${lang} contains 부터`);
    assert.ok(!text.includes('~'), `${lang} contains ~`);
  }
});

test('display price: web = catalog, android = Play tier, toss = approved SKUs only', () => {
  const saju = getCatalogItem('saju-reading');
  assert.deepEqual(resolveDisplayPrice(saju, { channel: 'web' }).amountKRW, 10000);
  assert.equal(resolveDisplayPrice(saju, { channel: 'toss' }).amountKRW, 9900);
  assert.equal(resolveDisplayPrice(saju, { channel: 'toss', depth: 'deep' }).amountKRW, 29700);
  assert.equal(resolveDisplayPrice(getCatalogItem('compatibility'), { channel: 'toss' }).available, false);
  for (const item of listHomeCatalog()) {
    const android = resolveDisplayPrice(item, { channel: 'android' });
    assert.ok(android.available && android.amountKRW > 0, `${item.id} android tier`);
  }
});

test('pass applicability follows tier caps and payment scope', () => {
  const featureKey = 'saju-compat-premium';
  assert.equal(resolvePassApplicability({ featureKey, priceKRW: 10000, pass: null }).reason, 'no-pass');
  assert.equal(resolvePassApplicability({ featureKey, priceKRW: 10000, pass: { tier: 'standard' } }).reason, 'over-cap');
  assert.equal(resolvePassApplicability({ featureKey, priceKRW: 10000, pass: { tier: 'premium' } }).applies, true);
  assert.equal(resolvePassApplicability({ featureKey, priceKRW: 10000, pass: { tier: 'premium', usedCoinThisMonth: 550 } }).reason, 'monthly-exhausted');
  assert.equal(resolvePassApplicability({ featureKey: 'neo-email-consultation', priceKRW: 30000, pass: { tier: 'vvip' } }).reason, 'not-allowed');
});

test('best coupon picks the largest valid discount and keeps 1,000 KRW for the PG', () => {
  const now = new Date('2026-12-19T00:00:00+09:00');
  const coupons = [
    { id: 'small', kind: 'amount', amountKRW: 1000 },
    { id: 'big', kind: 'amount', amountKRW: 3000 },
    { id: 'expired', kind: 'amount', amountKRW: 5000, expiresAt: '2026-12-01T00:00:00+09:00' },
    { id: 'too-much', kind: 'amount', amountKRW: 9500 },
  ];
  assert.equal(pickBestCoupon(coupons, { featureKey: 'saju-compat-premium', priceKRW: 10000, now }).coupon.id, 'big');
  assert.equal(pickBestCoupon([], { featureKey: 'saju-compat-premium', priceKRW: 10000, now }), null);
  const auto = pickAutoBenefit({ featureKey: 'saju-compat-premium', priceKRW: 10000, pass: { tier: 'premium' }, coupons, now });
  assert.deepEqual(auto, { kind: 'pass', discountKRW: 10000, finalKRW: 0 });
});
