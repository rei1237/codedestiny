import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const runtime = readFileSync(new URL('../../js/cd-lang-native.js', import.meta.url), 'utf8');
// 질문 진열대와 고민 타일은 셸 코어 사전이 아니라 /i18n/<locale>/catalog.json·concept.json 을 읽는 별도 런타임이 옮긴다.
const shelfLocaleRuntime = readFileSync(new URL('../../js/core/question-shelf-locale.js', import.meta.url), 'utf8');
const selectors = '#cdHomeFunnel, #cdMobileBottomNav, .cd-footer-legal';
const korean = value => /[가-힣]/.test(String(value).replace(/꿀꿀\s?운세/g, ''));

for (const locale of ['en', 'ja', 'zh-CN', 'zh-TW', 'vi', 'hi', 'es', 'fr', 'de', 'nl', 'ms']) test(`home ${locale}: native translation covers collapsed guides and accessible names without removing actions`, async () => {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  // JSDOM does not parse all production CSS; script failures still fail the test.
  virtualConsole.on('jsdomError', error => { if (error.message !== 'Could not parse CSS stylesheet') errors.push(error.message); });
  const dom = new JSDOM(html, { url: `https://example.invalid/?lang=${locale}`, runScripts: 'outside-only', virtualConsole });
  const win = dom.window;
  const controls = () => Array.from(win.document.querySelectorAll(selectors.split(',').map(s => s.trim() + ' a[href], ' + s.trim() + ' button').join(', '))).map(el => [el.tagName, el.hasAttribute('data-cd-localized-route') ? el.getAttribute('href')?.replace(/^\/(en|ja|zh|zh-tw)\//, '/').replace(/\?lang=(vi|hi|es|fr|de|nl|ms)$/, '') : el.getAttribute('href'), el.getAttribute('data-action')]);
  const before = controls();
  const benefits = () => win.document.querySelector('[data-pass-benefits="honey"]').textContent.replace(/\s+/g, ' ').trim();
  const originalBenefits = benefits();
  const storyCopy = () => Array.from(win.document.querySelectorAll(
    '.cd-home-install-entry, .cd-expert-stories, .cd-story-entry__link, .yh-story-link, .yh-story-option .yh-card-copy > span:not(.yh-card-foot), .cd-sig-card__q, .cd-sig-card__desc'
  )).map(el => ({
    text: el.textContent.replace(/\s+/g, ' ').trim(),
    names: [el, ...el.querySelectorAll('[aria-label]')].map(node => node.getAttribute('aria-label')),
  }));
  const originalStoryCopy = storyCopy();
  win.fetch = async input => {
    const path = new URL(input, 'https://example.invalid').pathname;
    assert.match(path, /^\/i18n\/[a-z-]+(?:\/[A-Za-z0-9_-]+)?\.json$/);
    return { ok: true, json: async () => JSON.parse(readFileSync(new URL('../../public' + path, import.meta.url), 'utf8')) };
  };
  try {
    win.eval(runtime);
    assert.equal(win.document.querySelectorAll('#cdHomeFunnel .gk-home-worries__tile [data-catalog-key]').length, 8, 'worry tiles ship in the home funnel');
    assert.equal(win.document.querySelectorAll('#cdHomeFunnel .gk-home-hubs__card').length, 9, 'hub cards ship in the home funnel');
    win.eval(shelfLocaleRuntime);
    await win.cdApplyNativeTranslations(locale);
    await new Promise(resolve => win.setTimeout(resolve, 150));
    const leftovers = [];
    for (const root of win.document.querySelectorAll(selectors)) for (const el of [root, ...root.querySelectorAll('*')]) {
      // 라이트 운세 상품명 목록은 비한국어에서 통째로 숨는 .pb 안에만 있다(pass-benefits-light.test.mjs가 확인).
      if (el.closest('script,style,svg,template,[data-cd-korean-only]')) continue;
      for (const child of el.childNodes) if (child.nodeType === 3 && korean(child.textContent)) leftovers.push(child.textContent.trim());
      for (const attr of ['aria-label', 'title', 'placeholder', 'alt']) if (korean(el.getAttribute(attr))) leftovers.push(attr + ': ' + el.getAttribute(attr));
    }
    assert.deepEqual(leftovers, []);
    const expectedRoute = ['en', 'ja', 'zh-CN', 'zh-TW'].includes(locale) ? '/' + ({'zh-CN':'zh','zh-TW':'zh-tw'}[locale] || locale) + '/yeongnyangi/' : '/yeongnyangi/?lang=' + locale;
    assert.equal(win.document.querySelector('[data-cd-localized-route="yeongnyangi"]').getAttribute('href'), expectedRoute);
    assert.deepEqual(controls(), before);
    assert.equal(win.document.querySelectorAll('#cdHoneyUnlockSheet [data-honey-confirm]').length, 1);
    const amount = win.document.querySelector('.cdh-neo-letter__price [data-cd-vars]').dataset.cdVars;
    assert.ok(win.document.querySelector('.cdh-neo-letter__price').textContent.includes(JSON.parse(amount).amount));
    await win.cdApplyNativeTranslations('ko');
    assert.equal(benefits(), originalBenefits, 'language switching preserves the original pass copy and registry amounts');
    assert.deepEqual(storyCopy(), originalStoryCopy, 'language switching restores story, install and accessible copy to Korean');
    assert.match(win.document.querySelector('#cdHoneySheetTitle').textContent, /꿀방울/);
    assert.deepEqual(controls(), before);
    assert.deepEqual(errors, []);
  } finally { win.close(); }
});
