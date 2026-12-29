import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOME_SEARCH_COPY, HOME_SEARCH_LINES, homeSearchDescription } from '../../lib/marketing/home-search-copy.mjs';
import { catalogEntries, conceptEntries, searchCatalog } from '../../lib/marketing/explore-catalog.mjs';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import { buildSync } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';

const read = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url), 'utf8'));
const entries = catalogEntries(read('lib/marketing/yehwa-home.generated.json'), read('public/i18n/ko/catalog.json'));

test('홈의 한 줄은 현재 항목에 대응하고 화면에 표시할 때만 사용한다', () => {
  const before = structuredClone(entries);
  const lines = entries.map(homeSearchDescription);
  assert.equal(new Set(lines).size, entries.length);
  for (const item of entries) {
    assert.ok(Object.hasOwn(HOME_SEARCH_LINES, item.id), item.id);
    const line = homeSearchDescription(item);
    assert.ok(line.length > 0 && line.length <= 30, item.id);
    assert.doesNotMatch(line, /100%|무조건|반드시|절대|보장|무료 제공|무제한|평생 이용|자동 지급|코인|[0-9]원/);
  }
  assert.deepEqual(entries, before);
});

test('재회의 배경과 이직의 판단 기준을 보여 주고 기존 검색과 새 항목의 설명을 보존한다', () => {
  const find = (query, id) => searchCatalog(entries, query).find(item => item.id === id);
  assert.match(homeSearchDescription(find('재회', 'tarot-reunion')), /멈춘 이유/);
  assert.match(homeSearchDescription(find('이직', 'tarot-ijik')), /일일까, 회사일까/);
  assert.equal(homeSearchDescription({ id:'future-service', desc:'기존 안내' }), '기존 안내');
  assert.match(HOME_SEARCH_COPY.empty, /입력/);
});

test('홈 검색은 꽃정원 카드가 없어도 판매가 열린 상담만 찾고, 검색 전이나 다시 입력할 때는 조회하지 않는다', async () => {
  const { outputFiles } = buildSync({
    entryPoints: ['app/components/HomeGateSearch.jsx'], outfile: 'search.js', bundle: true, write: false, format: 'cjs',
    platform: 'node', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' }, alias: { '@': process.cwd() },
  });
  const require = createRequire(import.meta.url);
  const mod = { exports: {} };
  compileFunction(outputFiles[0].text, ['require', 'module', 'exports'])(require, mod, mod.exports);
  const questions = conceptEntries(read('public/i18n/ko/concept.json'));
  const { window } = new JSDOM('<div id="root"></div>', { url: 'https://example.com/' });
  const calls = [];
  window.fetch = async (url) => {
    calls.push(url);
    return { ok: true, json: async () => ({ open: ['feng-shui'] }) };
  };
  const prior = [globalThis.window, globalThis.document, globalThis.IS_REACT_ACT_ENVIRONMENT];
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const root = require('react-dom/client').createRoot(window.document.getElementById('root'));
  try {
    await act(async () => root.render(React.createElement(mod.exports.default, { questions })));
    assert.deepEqual(calls, []);
    const field = window.document.querySelector('input[type="search"]');
    const type = async value => act(async () => {
      field.focus();
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(field, value);
      field.dispatchEvent(new window.Event('input', { bubbles: true }));
      field.blur();
    });
    for (const term of ['풍수지리', '가구 배치', '색상', '반려동물']) {
      await type(term);
      const link = window.document.querySelector('[data-explore-service="feng-shui"]');
      assert.equal(link?.getAttribute('href'), '/consultations/feng-shui/', term);
    }
    await type('돈그릇');
    assert.equal(window.document.querySelector('[data-explore-service="money-bowl"]'), null);
    assert.deepEqual(calls, ['/api/concept-consult/status', '/consultations/feng-shui/']);
  } finally {
    await act(async () => root.unmount());
    [globalThis.window, globalThis.document, globalThis.IS_REACT_ACT_ENVIRONMENT] = prior;
    window.close();
  }
});
