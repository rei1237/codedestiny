import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { JSDOM } from 'jsdom';

import { FLOW_V2 } from '../../lib/flow-v2/flags.mjs';
import { renderFlowV2Home } from '../../lib/catalog/render-flow-v2-home.mjs';
import { renderFooterDirectory, renderServicesEntry, renderHomeDirectorySlot, SERVICES_DIRECTORY, SERVICES_PAGE_PATH, HOME_HUB_HREFS } from '../../lib/catalog/services-directory.mjs';

// FLOW_V2 STEP 2b (2026-12-19 확정): 하단 탭 4개 · 전체 보기 /ggulggul/services/ · 셸 그리드 해외 로케일.
const read = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const registryWindow = {};
runInNewContext(read('js/core/service-registry.js'), { window: registryWindow });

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

test('footer directory: 30 links, byte-identical home slot while off, services link plus minimal hub links while on', () => {
  assert.equal(SERVICES_DIRECTORY.reduce((n, group) => n + group.links.length, 0), 30);
  assert.equal(renderHomeDirectorySlot({ enabled: false }), renderFooterDirectory());
  assert.equal(renderHomeDirectorySlot({ enabled: true }), renderServicesEntry());
  const entry = new JSDOM(renderServicesEntry()).window.document;
  assert.deepEqual([...entry.querySelectorAll('a')].map((a) => a.getAttribute('href')), [SERVICES_PAGE_PATH, ...HOME_HUB_HREFS]);
  const directoryHrefs = SERVICES_DIRECTORY.flatMap((group) => group.links.map((link) => link.href));
  assert.ok(HOME_HUB_HREFS.length <= 9 && HOME_HUB_HREFS.every((href) => directoryHrefs.includes(href)), 'hub links stay a small subset of the directory');
  for (const a of entry.querySelectorAll('.yh-services-hubs a')) assert.ok(a.getAttribute('data-cd-trans'), a.getAttribute('href') + ' keeps its shell translation key');
  const shell = new JSDOM(read('index.html')).window.document;
  const links = shell.querySelectorAll('.yh-footer-directory .cdh-directory a');
  assert.equal(links.length, FLOW_V2 ? 0 : 30);
  assert.equal(shell.querySelectorAll(`a[href="${SERVICES_PAGE_PATH}"]:not([data-nav-key]):not([data-key="home.nav.allServices"])`).length, FLOW_V2 ? 1 : 0);
  assert.equal(shell.querySelectorAll('.yh-services-hubs a').length, FLOW_V2 ? HOME_HUB_HREFS.length : 0);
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

test('home grid text is keyed to the catalog namespace so locale shells can translate it', () => {
  const html = renderFlowV2Home({ registry: registryWindow.__cdServiceRegistry, enabled: true });
  const doc = new JSDOM(`<body>${html}</body>`).window.document;
  const section = doc.getElementById('flowV2Home');
  // 상품 구간과 하단 버튼은 사전 번역(no-trans), 뒤따르는 운세 카드는 홈 분류 카드와 같은 역조회 번역을 받는다.
  const keyedRoots = [...section.querySelectorAll('.gk-flow-v2__core, .gk-flow-v2__foot')];
  assert.equal(keyedRoots.length, 2);
  for (const root of keyedRoots) assert.ok(root.hasAttribute('data-cd-no-trans'), 'shell Korean repair must skip the keyed grid');
  assert.equal(doc.getElementById('flowV2HomeMore').closest('[data-cd-no-trans]'), null, 'registry cards stay translatable by the shell');
  // 화면에 보이는 한국어 글자는 전부 data-catalog-key 또는 data-catalog-won 요소 안에 있다.
  const walker = doc.createTreeWalker(section, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!/[가-힣]/.test(node.textContent) || node.parentElement.closest('script') || !node.parentElement.closest('[data-cd-no-trans]')) continue;
    assert.ok(node.parentElement.closest('[data-catalog-key],[data-catalog-won]'), `unkeyed text: ${node.textContent}`);
  }
  const keys = [...section.querySelectorAll('[data-catalog-key]')].map((el) => el.getAttribute('data-catalog-key'));
  keys.push(...[...section.querySelectorAll('[data-catalog-attr]')].map((el) => el.getAttribute('data-catalog-attr').split(':').slice(1).join(':')));
  for (const file of ['en', 'ja', 'zh-cn', 'zh-tw']) {
    const dictionary = JSON.parse(read(`public/i18n/${file}/catalog.json`));
    for (const key of keys) {
      const value = key.split('.').reduce((node, part) => node?.[part], dictionary);
      assert.ok(typeof value === 'string' && value && !/[가-힣]/.test(value), `${file} ${key}`);
    }
    assert.match(dictionary.catalog.sheet.won, /\{amount\}/);
  }
  const runtime = read('js/core/question-shelf-locale.js');
  assert.ok(runtime.includes("'/i18n/' + file + '/' + name + '.json'"));
  assert.ok(runtime.includes("read(file, 'catalog')"));
  assert.ok(read('scripts/prerender-locale-shell-translations.mjs').includes('translateCatalogMarkers('));
});
