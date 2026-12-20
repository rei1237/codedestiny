import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { JSDOM } from 'jsdom';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';

const read = path => readFileSync(path, 'utf8');
const require = createRequire(import.meta.url);
const source = read('app/components/ExploreNav.jsx');
const code = ts.transpileModule(source, {
  fileName: 'ExploreNav.jsx',
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function load(window = {}) {
  const exports = {};
  vm.runInNewContext(code, {
    window, exports,
    require: path => path.endsWith('.css') ? { default: {} } : require(path),
  });
  return exports;
}

const tabs = [
  ['home', '홈', '/'],
  ['play', '놀이터', '/#play'],
  ['ask', '질문하기', '/yeongnyangi/fortune/?flow=question'],
  ['search', '검색', '/#search'],
  ['library', '보관함', '/records/'],
];
const entries = markup => Array.from(JSDOM.fragment(markup).querySelectorAll('[data-explore-key]'),
  a => [a.dataset.exploreKey, a.textContent.trim(), a.getAttribute('href')]);

test('한국어 탐색 탭은 루트·보관함·영냥이·정적 셸에서 같은 순서와 목적지를 쓴다', () => {
  const Nav = load().default;
  for (const [active] of tabs) {
    const html = renderToStaticMarkup(createElement(Nav, { active }));
    assert.deepEqual(entries(html), tabs);
    const current = JSDOM.fragment(html).querySelectorAll('[aria-current="page"]');
    assert.equal(current.length, 1);
    assert.equal(current[0].dataset.exploreKey, active);
  }
  for (const file of ['index.html', 'public/ggulggul/index.html']) {
    const html = read(file);
    const nav = html.match(/<div data-explore-nav[^>]*>[\s\S]*?<\/div>/);
    assert.ok(nav, file);
    assert.deepEqual(entries(nav[0]), tabs);
    assert.match(html, /#cdMobileBottomNav:lang\(ko\) \.cd-mobile-bottom-nav__main\{display:none\}/);
  }
  assert.match(read('app/components/MobileBottomNav.tsx'), /locale === "ko" && !pathLocale[\s\S]+?<ExploreItems/);
  assert.match(read('app/yeongnyangi/_home/YeongnyangiBottomDock.tsx'), /<ExploreItems active="ask"/);
  assert.match(read('app/components/ShellHomeHardNavGuard.tsx'), /anchor\.closest\("\[data-explore-nav\]"\)/);
});

test('해시로만 탭을 옮기며 기존 유입 경로, 뒤로가기, 수정키 클릭을 보존한다', async () => {
  const { window } = new JSDOM('', { url: 'https://example.test/?utm_source=qa' });
  let scrolls = 0;
  window.scrollTo = () => { scrolls++; };
  const { ExploreItems } = load(window);
  const click = (active, key, options = {}) => {
    let prevented = false;
    const links = ExploreItems({ active }).props.children;
    links.find(link => link.key === key).props.onClick({ ...options, preventDefault: () => { prevented = true; } });
    return prevented;
  };
  assert.equal(click('home', 'search', { ctrlKey: true }), false);
  assert.equal(click('home', 'ask'), false);
  assert.equal(click('home', 'library'), false);
  const changed = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }));
  assert.equal(click('home', 'play'), true);
  await changed;
  assert.equal(window.location.href, 'https://example.test/?utm_source=qa#play');
  const length = window.history.length;
  assert.equal(click('play', 'play'), true);
  assert.equal(scrolls, 1);
  assert.equal(window.history.length, length);
  const back = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }));
  window.history.back();
  await back;
  assert.equal(window.location.href, 'https://example.test/?utm_source=qa');
  window.history.replaceState(null, '', '/records/?source=yeongnyangi');
  assert.equal(click('library', 'library'), true);
  assert.equal(window.location.search, '?source=yeongnyangi');
  assert.equal(scrolls, 2);
  window.close();
});
