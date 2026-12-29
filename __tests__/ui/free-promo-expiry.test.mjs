import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import { buildSync } from 'esbuild';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { FREE_FORTUNE_FEATURE_KEYS, FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey } from '../../lib/payment/free-fortune-policy.mjs';
import { FEATURE_KEY_PRICE_TABLE, UNLOCK_PRODUCT_BY_FEATURE_KEY } from '../../worker/lib/paid-feature-registry.js';
import { FREE_PROMO, FREE_PROMO_GROUPS, freePromoItemIsFree, freePromoItemStaysFree } from '../../lib/marketing/free-promo.mjs';
import { expiredFortuneOffers, renderFreePromoShellBanner } from '../../lib/marketing/free-promo-shell.mjs';
import { renderPassBenefits } from '../../lib/marketing/pass-benefits.mjs';
import { renderServiceCard } from '../../lib/marketing/yehwa-home.mjs';

const cutoff = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('every promoted item returns to a backed sale, bundle, saved result or continuing free access', () => {
  const offers = expiredFortuneOffers();
  for (const key of FREE_FORTUNE_FEATURE_KEYS) {
    assert.equal(isFreeFortuneFeatureKey(key, cutoff - 1), true, key);
    const offer = offers[key];
    if (isFreeFortuneFeatureKey(key, cutoff)) { assert.equal(offer, undefined, key); continue; }
    assert.ok(offer, key);
    if (offer.kind !== 'sale') { assert.ok(['bundle', 'owned'].includes(offer.kind), key); continue; }
    const source = FEATURE_KEY_PRICE_TABLE[key] || UNLOCK_PRODUCT_BY_FEATURE_KEY[key];
    assert.notEqual(source.saleEnabled, false, key);
    assert.equal(offer.amountKRW, source.amountKRW, key);
    assert.ok(offer.cost > 0 && offer.amountKRW > 0, key);
  }
  assert.equal(offers['nakshatra-compat'].kind, 'sale');
  assert.equal(offers['rpt_skillTreeCard'].kind, 'bundle');
  assert.equal(offers['fun.quantumLotto.ritualReport'].kind, 'owned');
  assert.equal(offers['ziwei-island-deep-report'].kind, 'owned');
  assert.equal(offers['flower-fc'], undefined);
  const catalog = FREE_PROMO_GROUPS.flatMap(group => group.items);
  assert.ok(catalog.every(item => freePromoItemIsFree(item, cutoff - 1)));
  for (const item of catalog) assert.equal(freePromoItemStaysFree(item), freePromoItemIsFree(item, cutoff), item.id);
  assert.ok(catalog.some(item => item.id === 'manse' && freePromoItemStaysFree(item)));
  assert.ok(catalog.some(item => item.id === 'bias' && !freePromoItemStaysFree(item)));
});

test('the same built shell changes at KST midnight, including a resumed tab and native-price markers', () => {
  const olympusTile = read('index.html').match(/<button class="tarot-tile tarot-tile--olympus-oracle"[^]*?<\/button>/)[0];
  const html = renderFreePromoShellBanner() + renderPassBenefits('honey', 'example') + olympusTile + `
    <button class="tarot-tile" data-feature-key="tarot-year-fortune" data-coin-cost="0"><span class="tarot-tile__coin-badge" data-cd-price-key="tarot-year-fortune" data-key="home.concernPick.price.free" data-price-krw="0">무료</span></button>
    <a class="cd-picker-main" data-cd-promo-key="animal-destiny-unlock" data-cd-price-free="true"><span class="cd-sig-card__price">무료</span></a>
    <a class="cd-picker-main" data-cd-promo-key="fun.quantumLotto.ritualReport"><span class="cd-sig-card__price">무료</span></a>
    <a class="cd-picker-main" data-cd-promo-key="flower-fc" data-cd-price-free="true"><span class="cd-sig-card__price">무료</span></a>`
    + renderServiceCard({ id:'royal-tea-oracle', name:'로열 티 오라클', featureKey:'royal-tea-oracle', price:'3,000원', href:'/royal-tea-oracle/' });
  const dom = new JSDOM(html, { runScripts: 'outside-only', url:'http://localhost/' });
  const { window } = dom;
  const { document } = window;
  let now = cutoff - 1;
  const scheduled = new Map();
  let sequence = 0;
  window.Date.now = () => now;
  window.setTimeout = (callback, delay) => { scheduled.set(++sequence, {callback, delay}); return sequence; };
  window.clearTimeout = id => scheduled.delete(id);
  window.matchMedia = () => ({matches:true, addEventListener() {}});
  window.IntersectionObserver = class { observe() {} disconnect() {} };
  const evaluate = source => window.eval(source);
  try {
    evaluate(read('js/core/free-fortune-policy.js'));
    evaluate(document.querySelector('#cdhFreePromo script').textContent);
    evaluate(read('js/core/feature-pricing-store.js'));
    evaluate(read('js/core/pass-duet.js'));
    document.dispatchEvent(new window.Event('DOMContentLoaded'));
    const banner = document.getElementById('cdhFreePromo');
    const olympus = document.querySelector('.tarot-tile--olympus-oracle');
    const gateSource = read('js/core/index-inline-runtime.js').match(/function __cdRequireTileLockGate\(actionEl\)[^]*?\n\}/)[0];
    evaluate(gateSource);
    assert.equal(window.__cdRequireTileLockGate(olympus), true);
    const tile = document.querySelector('[data-feature-key="tarot-year-fortune"]');
    const badge = tile.querySelector('span');
    assert.equal(Date.parse(FREE_PROMO.endsAt), cutoff - 1);
    assert.equal(banner.hidden, false);
    assert.equal(badge.textContent, '무료');
    const comparison = document.querySelector('.pb__comparison s');
    assert.equal(comparison.querySelector('[data-pass-period="during"]').hidden, false);
    assert.equal(comparison.querySelector('[data-pass-period="after"]').hidden, true);
    const deadlines = [...scheduled.values()].filter(timer => timer.delay === 1);
    assert.ok(deadlines.length >= 2);
    now = cutoff;
    deadlines.forEach(timer => timer.callback());
    assert.equal(banner.hidden, false);
    assert.equal(banner.querySelector('[data-garden-event]').hidden, true);
    assert.equal(banner.querySelectorAll('#cdQuickServices a').length, 7);
    assert.equal(banner.querySelector('[data-cd-free-promo-item="ziwei"]').getAttribute('href'), '/ziwei/chart/');
    assert.equal(olympus.dataset.tileLockCost, String(expiredFortuneOffers()['olympus-fc'].cost));
    window.__cdHasAuthToken = () => true;
    window.__cdIsTileLockUnlocked = () => false;
    let previewed;
    window._cdOpenTilePreview = node => { previewed = node; return true; };
    assert.equal(window.__cdRequireTileLockGate(olympus), false);
    assert.equal(previewed, olympus);
    window.__cdIsTileLockUnlocked = () => true;
    assert.equal(window.__cdRequireTileLockGate(olympus), true);
    const product = FEATURE_KEY_PRICE_TABLE['tarot-year-fortune'];
    assert.equal(tile.dataset.coinCost, String(product.cost));
    assert.equal(badge.dataset.priceKrw, String(product.amountKRW));
    assert.equal(badge.textContent, product.amountKRW.toLocaleString('ko-KR') + '원');
    assert.ok(!badge.hasAttribute('data-key'));
    assert.equal(document.querySelector('[data-cd-promo-key="animal-destiny-unlock"] span').textContent, '라이트 사주 풀이');
    assert.equal(document.querySelector('[data-cd-promo-key="fun.quantumLotto.ritualReport"] span').textContent, '내 결과 다시 보기');
    assert.equal(document.querySelector('[data-cd-promo-key="flower-fc"] span').textContent, '무료');
    // 홈 gk 카드(renderServiceCard)의 무료 배지도 같은 자정에 실제 가격으로 돌아간다.
    const gkCard = document.querySelector('a.gk-card[data-cd-promo-key="royal-tea-oracle"]');
    assert.equal(gkCard.hasAttribute('data-cd-price-free'), false);
    assert.equal(gkCard.querySelector('.gk-card__badge--free'), null);
    assert.equal(gkCard.querySelector('.gk-card__price').textContent, FEATURE_KEY_PRICE_TABLE['royal-tea-oracle'].amountKRW.toLocaleString('ko-KR') + '원');
    assert.equal(comparison.querySelector('[data-pass-period="after"]').hidden, false);
    assert.equal(comparison.querySelector('[data-pass-period="during"]').hidden, true);
    window.__cdPlayDisplayPrice = { isApp:()=>true, label:()=> 'Play 가격 확인 중', refresh() {} };
    window.dispatchEvent(new window.Event('pageshow'));
    assert.equal(badge.dataset.cdPlayFeature, 'tarot-year-fortune');
    assert.equal(badge.textContent, 'Play 가격 확인 중');
  } finally { window.close(); }
});

test('standalone reading buttons change from free to the price of the actual product without reloading', async () => {
  const entryFiles = {
    'ifa-oracle':'public/ifa-oracle.html',
    'royal-tea-oracle':'royal-tea-oracle.html',
    'neville-meditation':'neville-meditation.html',
    'vedic-compatibility-per-use':'vedic-astrology.html',
    'physiognomy-compatibility':'PhysiognomyUI.js',
    'physiognomy-ogwan-mole-deep':'PhysiognomyUI.js',
  };
  const prices = Object.keys(entryFiles).map(featureKey => ({featureKey, ...FEATURE_KEY_PRICE_TABLE[featureKey]}));
  const markup = Object.entries(entryFiles).map(([key, path]) => read(path).match(new RegExp('<cd-fortune-price feature="' + key + '"></cd-fortune-price>'))[0]).join('');
  const dom = new JSDOM(markup, {runScripts:'outside-only', url:'http://localhost/'});
  const {window} = dom;
  let now = cutoff - 1;
  let fetches = 0;
  window.Date.now = () => now;
  window.fetch = async url => { ++fetches; assert.equal(url, '/api/billing/features'); return {ok:true, json:async () => ({legacyFeatureTable:prices})}; };
  try {
    window.eval(read('js/core/free-fortune-policy.js'));
    window.eval(read('js/core/feature-pricing-store.js'));
    const nodes = [...window.document.querySelectorAll('cd-fortune-price')];
    assert.equal(fetches, 0);
    for (const node of nodes) assert.equal(node.textContent, '무료');
    now = cutoff;
    window.dispatchEvent(new window.Event('pageshow'));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(fetches, 1);
    for (const node of nodes) {
      const key = node.getAttribute('feature');
      assert.equal(node.textContent, FEATURE_KEY_PRICE_TABLE[key].amountKRW.toLocaleString('ko-KR') + '원', key);
    }
  } finally {window.close();}
});

test('a statically exported /free/ only promises lasting entries before hydration and updates its mounted catalog at expiry', async t => {
  const { outputFiles } = buildSync({
    entryPoints:['app/free/page.tsx'], outfile:'page.js', bundle:true, write:false, format:'cjs',
    platform:'node', packages:'external', jsx:'automatic', loader:{'.css':'empty','.module.css':'empty'},
    alias:{'@':process.cwd()},
  });
  const require = createRequire(import.meta.url);
  const pageModule = {exports:{}};
  const load = id => id === 'next/image' ? () => null : require(id);
  compileFunction(outputFiles.find(file => file.path.endsWith('.js')).text, ['require','module','exports'])(load,pageModule,pageModule.exports);
  const Page = pageModule.exports.default;
  const first = JSDOM.fragment(renderToStaticMarkup(React.createElement(Page)));
  const total = first.querySelectorAll('[data-explore-service]').length;
  const lasting = [...first.querySelectorAll('[data-explore-service]')].filter(card => !card.closest('[data-dated]')).length;
  assert.ok(lasting > 30 && total > lasting, `${lasting}/${total}`);
  assert.ok(first.querySelector('[data-dated] [data-explore-service="destiny-bias"]'));
  assert.ok(!first.querySelector('main').hasAttribute('data-promo-hold'));
  const dom = new JSDOM('<div id="root"></div>', {url:'http://localhost/free/'});
  const prior = [globalThis.window, globalThis.document, globalThis.IS_REACT_ACT_ENVIRONMENT];
  let now = cutoff - 60000;
  t.mock.method(Date, 'now', () => now);
  Object.assign(globalThis, {window:dom.window, document:dom.window.document, IS_REACT_ACT_ENVIRONMENT:true});
  const mount = dom.window.document.getElementById('root');
  const root = createRoot(mount);
  try {
    await act(async () => { root.render(React.createElement(Page)); });
    assert.equal(mount.querySelectorAll('[data-explore-service]').length, total);
    assert.equal(mount.querySelectorAll('[data-dated]').length, 0);
    assert.ok(mount.querySelector('[data-explore-service="destiny-bias"]'));
    now = cutoff;
    await act(async () => { dom.window.dispatchEvent(new dom.window.Event('pageshow')); });
    assert.equal(mount.querySelectorAll('[data-explore-service]').length, lasting);
    assert.equal(mount.querySelector('[data-explore-service="destiny-bias"]'), null);
    assert.equal(mount.querySelector('[data-explore-service="manse"]').getAttribute('href'), '/manse/');
    assert.ok(!mount.textContent.includes('기간 한정'));
    // 묶음이 사라지면 그 묶음으로 가는 버튼도 사라진다.
    const jumps = [...mount.querySelectorAll('nav a[href^="#"]')].map(link => link.getAttribute('href').slice(1));
    assert.deepEqual(jumps, [...mount.querySelectorAll('section[id]')].map(section => section.id));
  } finally {
    await act(async () => { root.unmount(); });
    [globalThis.window, globalThis.document, globalThis.IS_REACT_ACT_ENVIRONMENT] = prior;
    dom.window.close();
  }
});
