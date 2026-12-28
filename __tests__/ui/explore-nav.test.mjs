import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { JSDOM } from 'jsdom';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';

const read = path => readFileSync(path, 'utf8');
const require = createRequire(import.meta.url);
const code = ts.transpileModule(read('app/components/ExploreNav.jsx'), {
  fileName: 'ExploreNav.jsx',
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function load({ window = {}, path = '/', locale = 'ko' } = {}) {
  const exports = {};
  const stubs = {
    'next/navigation': { usePathname: () => path },
    '@/lib/i18n/useT': { useLocale: () => locale, useTPick: () => (key, original) => original },
  };
  vm.runInNewContext(code, {
    window, exports,
    require: id => {
      if (id.endsWith('.css')) return { default: {} };
      if (stubs[id]) return stubs[id];
      return id.startsWith('@/') ? loadTsModule(id.slice(2) + '.ts') : require(id);
    },
  });
  return exports;
}

const tabs = [
  ['home', '홈', '/'],
  ['explore', '둘러보기', '/ggulggul/services/'],
  ['ask', '질문하기', '/yeongnyangi/fortune/?flow=question'],
  ['library', '보관함', '/records/'],
];
const entries = root => Array.from(root.querySelectorAll('a[data-nav-key]'),
  a => [a.dataset.navKey, a.textContent.trim(), a.getAttribute('href')]);

test('하단 메뉴 4칸은 루트·보관함·영냥이·정적 셸에서 같은 순서와 목적지를 쓴다', () => {
  const Nav = load().default;
  for (const [active] of tabs) {
    const html = JSDOM.fragment(renderToStaticMarkup(createElement(Nav, { active })));
    assert.deepEqual(entries(html), tabs);
    const current = html.querySelectorAll('[aria-current="page"]');
    assert.equal(current.length, 1);
    assert.equal(current[0].dataset.navKey, active);
  }
  for (const file of ['index.html', 'public/ggulggul/index.html']) {
    const nav = new JSDOM(read(file)).window.document.querySelector('#cdMobileBottomNav .cd-mobile-bottom-nav__main');
    assert.ok(nav, file);
    assert.deepEqual(entries(nav), tabs, file);
  }
  assert.match(read('app/components/MobileBottomNav.tsx'), /<ExploreItems[^>]+active=\{resolveActiveTabKey\(pathname\)/);
  assert.match(read('app/yeongnyangi/_home/YeongnyangiBottomDock.tsx'), /<ExploreItems active="ask"/);
  assert.match(read('app/components/ShellHomeHardNavGuard.tsx'), /anchor\.closest\("\[data-explore-nav\]"\)/);
});

test('현재 칸 강조는 한국어와 외국어 주소에서 같다', () => {
  const { resolveActiveTabKey } = loadTsModule('app/_lib/mobile-tabs.ts');
  for (const prefix of ['', '/en', '/ja', '/zh', '/zh-tw']) {
    assert.equal(resolveActiveTabKey(prefix + '/ggulggul/services/'), 'explore', prefix);
    assert.equal(resolveActiveTabKey(prefix + '/'), 'home', prefix);
  }
});

test('언어 주소에서는 홈·둘러보기만 그 언어로 가고 나머지 목적지는 같다', () => {
  const hrefs = options => entries(JSDOM.fragment(renderToStaticMarkup(createElement(load(options).default)))).map(entry => entry[2]);
  for (const [path, locale, segment] of [['/en/saju/', 'en', 'en'], ['/zh/', 'zh-CN', 'zh'], ['/zh-tw/tarot/', 'zh-TW', 'zh-tw']]) {
    assert.deepEqual(hrefs({ path, locale }), ['/' + segment + '/', '/' + segment + '/ggulggul/services/', tabs[2][2], tabs[3][2]], path);
  }
  // 언어 주소가 없는 화면의 외국어 홈은 언어를 이어 가는 다국어 셸이다.
  assert.deepEqual(hrefs({ path: '/records/', locale: 'ja' }), ['/ggulggul/', tabs[1][2], tabs[2][2], tabs[3][2]]);
});

test('같은 화면을 다시 누를 때만 이동 대신 맨 위로 올린다', () => {
  const press = (url, active, key, options = {}) => {
    const { window } = new JSDOM('', { url: 'https://example.test' + url });
    let scrolls = 0;
    let prevented = false;
    window.scrollTo = () => { scrolls++; };
    const links = load({ window }).ExploreItems({ active }).props.children;
    const link = links.find(item => item.key === key);
    link.props.onClick({ ...options, currentTarget: new URL(link.props.href, window.location.href), preventDefault: () => { prevented = true; } });
    window.close();
    assert.equal(scrolls, prevented ? 1 : 0);
    return prevented;
  };
  assert.equal(press('/?utm_source=qa', 'home', 'home'), true);
  assert.equal(press('/records/?source=yeongnyangi', 'library', 'library'), true);
  assert.equal(press('/ggulggul/services/', 'explore', 'explore'), true);
  assert.equal(press('/ggulggul/services/?topic=love', 'explore', 'explore'), false, '조건이 걸린 둘러보기는 이동해서 조건을 푼다');
  assert.equal(press('/', 'home', 'home', { ctrlKey: true }), false);
  assert.equal(press('/', 'home', 'explore'), false);
  assert.equal(press('/ggulggul/', 'home', 'home'), false, '꽃돼지 메인에서 홈은 첫 화면으로 간다');
  assert.equal(press('/yeongnyangi/fortune/?flow=question', 'ask', 'ask'), false);
});
