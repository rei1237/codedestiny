import '../fixtures/free-fortune-node-clock.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { buildSync } from 'esbuild';
import { JSDOM } from 'jsdom';
import { renderToStaticMarkup } from 'react-dom/server';
import { isFreeFortuneFeatureKey } from '../../lib/payment/free-fortune-policy.mjs';

// 2026-11-12: the free (public) year reading is not stored server-side (stored:false), so a refresh
// lost the result and offered a new draw. The client keeps it per account/year and restores it.
const source = readFileSync('js/tarot-year-fortune-experience.js', 'utf8');
function slice(name) {
  const start = source.indexOf('  function ' + name + '(');
  assert.ok(start > 0, name);
  const end = source.indexOf('\n  }\n', start) >= 0 ? source.indexOf('\n  }\n', start) : source.indexOf('\n  }\r\n', start);
  return source.slice(start, end + 4);
}
function harness(serverResult) {
  const store = new Map();
  const applied = [];
  const context = {
    state: { year: 2026 },
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    callTarotYearResult: () => (serverResult instanceof Error ? Promise.reject(serverResult) : Promise.resolve(serverResult)),
    applyYearResultData: data => { applied.push(data); return true; },
    console: { info() {} },
    Date, JSON, String, Number, Promise,
  };
  vm.createContext(context);
  for (const name of ['getPublicYearResultKey', 'savePublicYearResult', 'readPublicYearResult', 'restoreStoredYearResult']) vm.runInContext(slice(name), context);
  return { context, store, applied };
}
const year = new Date().getFullYear();
const publicResult = { ok: true, stored: false, accessSource: 'public', year, cards: [{ cardId: 'a' }], reading: { year } };

test('public year result is saved per account and restored when the server has none', async () => {
  const h = harness(null);
  h.store.set('fortune_auth_user', JSON.stringify({ id: 'u1' }));
  h.context.savePublicYearResult(publicResult);
  assert.ok(h.store.has('cd:tarot-year:public-result:u1:' + year));
  assert.equal(await h.context.restoreStoredYearResult(), true);
  assert.deepEqual(h.applied[0].cards, publicResult.cards);
  h.store.set('fortune_auth_user', JSON.stringify({ id: 'u2' }));
  h.applied.length = 0;
  assert.equal(await h.context.restoreStoredYearResult(), false);
});

test('paid/stored results are not copied locally and the server copy wins', async () => {
  const stored = { ok: true, stored: true, resultId: 'r', year, cards: [{ cardId: 'b' }] };
  const h = harness(stored);
  h.context.savePublicYearResult(stored);
  assert.equal(h.store.size, 0);
  h.context.savePublicYearResult(publicResult);
  assert.equal(await h.context.restoreStoredYearResult(), true);
  assert.equal(h.applied[0], stored);
});

test('guest (401) falls back to the local public copy', async () => {
  const h = harness(Object.assign(new Error('401'), { status: 401 }));
  h.context.savePublicYearResult(publicResult);
  assert.ok(h.store.has('cd:tarot-year:public-result:guest:' + year));
  assert.equal(await h.context.restoreStoredYearResult(), true);
});

test('the yearly result shows the recorded card and uses a neutral back for unavailable artwork', () => {
  const dom = JSDOM.fragment('<div id="tarotYearPremiumTop"></div><div id="tarotYearPremiumBottom"></div>');
  const context = vm.createContext({
    byId: id => dom.querySelector('#' + id),
    document: dom.ownerDocument,
    getTarotApiBase: () => '',
  });
  const imageHelpers = source.slice(source.indexOf('  var TAROT_LOCAL_BASES'), source.indexOf('  function bindTarotYearStaticActions'));
  vm.runInContext(imageHelpers, context);
  vm.runInContext(slice('renderPremiumYearSections'), context);
  const image = () => dom.querySelector('.ty-premium-hero-card-img');
  const back = () => dom.querySelector('.ty-premium-hero-mark .ty-result-card-back');
  const saved = { nameKo: '태양', basicMeaning: '저장한 카드 해석' };
  for (const [sourceKey, orientation] of [['annualSummary', 'upright'], ['yearTheme', 'reversed']]) {
    context.renderPremiumYearSections({
      [sourceKey]: { mainCard: { cardId: 'M19', orientation } },
      mainCardReading: saved,
    });
    assert.equal(image().getAttribute('src'), '/tarot-cards/thesun.webp');
    assert.equal(image().getAttribute('data-reversed'), orientation === 'reversed' ? '1' : null);
    assert.match(dom.textContent, /저장한 카드 해석/);
  }
  context.renderPremiumYearSections({ mainCardReading: { ...saved, imageUrl: '/tarot-cards/legacy-sun.webp' } });
  assert.equal(image().getAttribute('src'), '/tarot-cards/legacy-sun.webp');
  const failed = image();
  for (let attempt = 0; failed.onerror && attempt < 8; attempt++) failed.onerror();
  assert.equal(image(), null);
  assert.ok(back());
  context.renderPremiumYearSections({ mainCardReading: saved });
  assert.equal(image(), null);
  assert.equal(back().getAttribute('aria-hidden'), 'true');
  assert.match(dom.textContent, /저장한 카드 해석/);
});

test('the annual landing shows the public price and explains where a reading can be reopened', () => {
  assert.equal(isFreeFortuneFeatureKey('tarot-year-fortune'), true);
  const { outputFiles } = buildSync({
    entryPoints: ['app/tarot/year/page.tsx'], bundle: true, write: false, format: 'cjs',
    outdir: 'out', loader: { '.css': 'local-css' },
    platform: 'node', packages: 'external', jsx: 'automatic', alias: { '@': process.cwd() },
  });
  let pathname = '/tarot/year';
  const require = createRequire(import.meta.url);
  const load = (id) => id === 'next/navigation' ? { usePathname: () => pathname } : require(id);
  const mod = { exports: {} };
  vm.compileFunction(outputFiles[0].text, ['require', 'module', 'exports'])(load, mod, mod.exports);
  const page = mod.exports.default();
  const service = page.props.service;
  const locales = {
    ko: ['무료', '브라우저'], en: ['Free', 'browser'], ja: ['無料', 'ブラウザ'],
    'zh-CN': ['免费', '浏览器'], 'zh-TW': ['免費', '瀏覽器'], vi: ['Miễn phí', 'trình duyệt'],
    hi: ['निःशुल्क', 'ब्राउज़र'], es: ['Gratis', 'navegador'], fr: ['Gratuit', 'navigateur'],
    de: ['Kostenlos', 'Browser'], nl: ['Gratis', 'browser'], ms: ['Percuma', 'pelayar'],
  };
  for (const [locale, [free, browser]] of Object.entries(locales)) {
    const content = locale === 'ko' ? service : service.localized[locale];
    const guide = [content.seoText, content.valueGuideTitle,
      ...(content.valueSections || []).flatMap(section => [section.title, section.body])].join(' ');
    assert.ok(!content.description.startsWith(free), locale + ' static text must survive the cutoff');
    assert.ok(guide.includes(browser), locale);
    assert.doesNotMatch(guide, /5,?000\s*원|프리미엄|premium|プレミアム|高级阅读|高級閱讀/iu, locale);
  }

  for (const [prefix, locale] of [['', 'ko'], ['/en', 'en'], ['/ja', 'ja'], ['/zh', 'zh-CN']]) {
    pathname = prefix + '/tarot/year';
    const dom = JSDOM.fragment(renderToStaticMarkup(page));
    const prose = Array.from(dom.querySelectorAll('p'), p => p.textContent).join(' ');
    assert.ok(!prose.includes(locales[locale][0] + ' · '), locale + ' static markup has an evergreen description');
    assert.ok(prose.includes(locales[locale][1]), locale);
    assert.ok(dom.querySelector('a[href="/ggulggul/?action=openTarotYearFortuneModal"]'), locale);
    if (locale === 'ko') {
      assert.match(prose, /같은 계정/);
      assert.match(prose, /로그아웃 상태/);
      assert.match(prose, /이전에 계정에 저장한 올해의 결과가 있으면 그 결과가 먼저/);
    }
  }
});
