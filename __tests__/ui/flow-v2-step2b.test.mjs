import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

import { FLOW_V2 } from '../../lib/flow-v2/flags.mjs';
import { renderHomeWorries } from '../../lib/marketing/yehwa-home.mjs';
import { renderFooterDirectory, renderHomeHubCards, renderHomeDirectorySlot, SERVICES_DIRECTORY, SERVICES_PAGE_PATH, HOME_HUB_HREFS } from '../../lib/catalog/services-directory.mjs';

// FLOW_V2 STEP 2b (2026-12-19 확정): 하단 탭 4개 · 전체 보기 /ggulggul/services/ · 셸 고민 타일 해외 로케일.
const read = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('FLOW_V2 tab set is home · explore · ask · library and the renderer follows the flag', () => {
  const source = read('app/_lib/mobile-tabs.ts');
  const block = source.match(/export const FLOW_V2_MOBILE_TABS\b[^=]*=\s*\[([\s\S]*?)\n\] as const;/);
  assert.ok(block, 'FLOW_V2_MOBILE_TABS literal');
  const tabs = [...block[1].matchAll(/key: "([^"]+)"[\s\S]*?href: "([^"]+)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(tabs, [['home', '/'], ['explore', SERVICES_PAGE_PATH], ['ask', '/yeongnyangi/fortune/?flow=question'], ['library', '/records/']]);
  assert.match(source, /export const ACTIVE_MOBILE_TABS[^=]*= FLOW_V2 \? FLOW_V2_MOBILE_TABS : MOBILE_TABS;/);
  assert.ok(read('app/components/MobileBottomNav.tsx').includes('<ExploreItems'));
  assert.ok(read('app/components/ExploreNav.jsx').includes('{ACTIVE_MOBILE_TABS.map(tab => {'));
  // 마이는 상단 계정 아이콘으로 옮긴다(셸은 #cdhAccountBtn 이 이미 있다).
  assert.match(read('app/components/GlobalHeader.tsx'), /FLOW_V2 \? \([\s\S]*?href="\/ggulggul\/#cdAccountSheetTitle"/);
  assert.ok(read('index.html').includes('id="cdhAccountBtn"'));
});

test('footer directory: 43 links, byte-identical home slot while off, nine hub cards while on', () => {
  assert.equal(SERVICES_DIRECTORY.reduce((n, group) => n + group.links.length, 0), 43);
  assert.equal(renderHomeDirectorySlot({ enabled: false }), renderFooterDirectory());
  assert.equal(renderHomeDirectorySlot({ enabled: true }), renderHomeHubCards());
  const entry = new JSDOM(renderHomeHubCards()).window.document;
  assert.deepEqual([...entry.querySelectorAll('a')].map((a) => a.getAttribute('href')), [...HOME_HUB_HREFS]);
  const directoryHrefs = SERVICES_DIRECTORY.flatMap((group) => group.links.map((link) => link.href));
  assert.ok(HOME_HUB_HREFS.length === 9 && HOME_HUB_HREFS.every((href) => directoryHrefs.includes(href)), 'hub links stay a small subset of the directory');
  for (const a of entry.querySelectorAll('a')) assert.ok(a.querySelector('span[data-cd-trans]'), a.getAttribute('href') + ' keeps its shell translation key');
  const shell = new JSDOM(read('index.html')).window.document;
  const links = shell.querySelectorAll('.yh-footer-directory .cdh-directory a');
  assert.equal(links.length, FLOW_V2 ? 0 : 43);
  assert.equal(shell.querySelectorAll(`a[href="${SERVICES_PAGE_PATH}"]:not([data-nav-key]):not([data-key="home.nav.allServices"])`).length, FLOW_V2 ? 1 : 0);
  assert.equal(shell.querySelectorAll('.gk-home-hubs a').length, FLOW_V2 ? HOME_HUB_HREFS.length : 0);
});

test('/ggulggul/services/ is indexable and in the sitemap only while FLOW_V2 is on', () => {
  const page = read('app/ggulggul/services/page.tsx');
  assert.ok(page.includes("const url='https://code-destiny.com/ggulggul/services/'"));
  assert.ok(page.includes('alternates:{canonical:url}'));
  assert.ok(page.includes('robots:FLOW_V2?undefined:{index:false,follow:true}'));
  assert.ok(page.includes('<ExplorePage copy={ko.explore} conceptCopy={concept} directory={SERVICES_DIRECTORY}/>'));
  assert.ok(read('scripts/generate-sitemap.mjs').includes('...(FLOW_V2 ? [{ path: "/ggulggul/services"'));
  for (const file of ['sitemap.xml', 'public/sitemap.xml']) {
    assert.equal(read(file).includes('<loc>https://code-destiny.com/ggulggul/services/</loc>'), FLOW_V2, file);
  }
});

test('home worry tiles are keyed to the explore namespace so locale shells can translate them', () => {
  const html = renderHomeWorries(JSON.parse(read('public/i18n/ko/explore.json')).explore);
  const doc = new JSDOM(`<body>${html}</body>`).window.document;
  const section = doc.getElementById('homeExplore');
  // 화면에 보이는 한국어 글자는 전부 번역 키가 달린 요소 안에 있다.
  const walker = doc.createTreeWalker(section, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (/[가-힣]/.test(node.textContent)) assert.ok(node.parentElement.closest('[data-catalog-key],[data-cd-trans]'), `unkeyed text: ${node.textContent}`);
  }
  const keys = [...section.querySelectorAll('[data-catalog-key]')].map((el) => el.getAttribute('data-catalog-key'));
  assert.equal(keys.length, 9, 'title and eight tiles');
  for (const file of ['en', 'ja', 'zh-cn', 'zh-tw', 'vi', 'hi', 'es', 'fr', 'de', 'nl', 'ms']) {
    const dictionary = JSON.parse(read(`public/i18n/${file}/explore.json`));
    for (const key of keys) {
      const value = key.split('.').reduce((node, part) => node?.[part], dictionary);
      assert.ok(typeof value === 'string' && value && !/[가-힣]/.test(value), `${file} ${key}`);
    }
    assert.match(JSON.parse(read(`public/i18n/${file}/catalog.json`)).catalog.sheet.won, /\{amount\}/);
    const core = JSON.parse(read(`public/i18n/${file}.json`));
    assert.ok(core.home.gk.exploreAll && !/[가-힣]/.test(core.home.gk.exploreAll), file + ' home.gk.exploreAll');
  }
  const runtime = read('js/core/question-shelf-locale.js');
  assert.ok(runtime.includes("'/i18n/' + file + '/' + name + '.json'"));
  for (const name of ['catalog', 'concept', 'explore']) assert.ok(runtime.includes(`read(file, '${name}')`), name);
  const prerender = read('scripts/prerender-locale-shell-translations.mjs');
  assert.ok(prerender.includes('translateCatalogMarkers('));
  assert.ok(prerender.includes('explore.json'), 'the prerender step reads the explore dictionary');
});
