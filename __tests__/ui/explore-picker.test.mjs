import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import { buildSync } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { exploreCards } from '../../lib/marketing/explore-cards.mjs';

const require = createRequire(import.meta.url);
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const cards = exploreCards(json('lib/marketing/yehwa-home.generated.json'), json('public/i18n/ko/catalog.json'));
const copy = json('public/i18n/ko/explore.json').explore;

test('연이의 추천은 섞는 동안 탭을 막고 한 장과 전체 보기 사이에서 같은 추천·링크·가격을 유지한다', async () => {
  const { outputFiles } = buildSync({
    entryPoints:['app/components/explore/ExplorePicker.jsx'], outfile:'picker.js', bundle:true, write:false,
    format:'cjs', platform:'node', packages:'external', jsx:'automatic', loader:{ '.module.css':'empty' }, alias:{ '@':process.cwd() },
  });
  const mod = { exports:{} };
  compileFunction(outputFiles[0].text, ['require', 'module', 'exports'])(require, mod, mod.exports);
  const { window } = new JSDOM('<div id="root"></div>');
  const { document } = window;
  const env = { window, document, innerHeight:844, getComputedStyle:window.getComputedStyle,
    matchMedia:() => ({ matches:false }), IS_REACT_ACT_ENVIRONMENT:true };
  const before = Object.fromEntries(Object.keys(env).map(key => [key, globalThis[key]]));
  Object.assign(globalThis, env);
  const root = require('react-dom/client').createRoot(document.querySelector('#root'));
  let finish;
  let motion = true;
  window.Element.prototype.getAnimations = () => motion ? [{ finished:new Promise(resolve => { finish = resolve; }) }] : [];
  const first = { concern:null, mode:null, ids:[], seen:[], round:1 };
  let pick;
  const render = value => {
    pick = value;
    root.render(React.createElement(mod.exports.default, { cards, copy, promo:false, pick, onPick:render }));
  };
  const stage = () => document.querySelector('#yeoni-card-pick').dataset.stage;
  const byName = name => [...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === name || b.textContent.startsWith(name));
  const press = name => act(async () => byName(name).click());
  const linkIds = () => [...document.querySelectorAll('a')].map(link => link.dataset.exploreService);
  try {
    await act(async () => render(first));
    await press(copy.pick.concerns.people);
    await press(copy.pick.modes.deep);
    assert.equal(stage(), 'deck');
    const ids = pick.ids;
    assert.equal(ids.length, 3);
    assert.equal(byName('1번 카드 열기').disabled, true);
    await act(async () => finish());
    await act(async () => {
      byName('2번 카드 열기').click();
      byName('1번 카드 열기').click();
    });
    assert.deepEqual(linkIds(), []);
    await act(async () => finish());
    assert.equal(stage(), 'prize');
    assert.deepEqual(linkIds(), [ids[1]]);
    const link = document.querySelector('a');
    assert.equal(link.getAttribute('href'), cards.find(c => c.id === ids[1]).href);
    assert.equal(link.dataset.cdCard, 'home.explore.pick.' + ids[1]);
    assert.ok(Number(link.querySelector('[data-catalog-won]').dataset.catalogWon) > 0);
    await press(copy.pick.back);
    assert.equal(stage(), 'deck');
    assert.equal(byName('1번 카드 열기').disabled, false);
    await press(copy.pick.all);
    assert.deepEqual(linkIds(), ids);

    // 상품을 다녀오면 다시 섞지 않는다. 동작 줄이기에서는 애니메이션을 기다리지 않는다.
    motion = false;
    await act(async () => render({ ...pick, round:0 }));
    assert.deepEqual(linkIds(), ids);
    await press(copy.pick.again);
    assert.equal(stage(), 'deck');
    assert.equal(pick.ids.some(id => ids.includes(id)), false);
    await press('3번 카드 열기');
    assert.deepEqual(linkIds(), [pick.ids[2]]);
    await press(copy.pick.all);
    await press(copy.pick.restart);
    assert.equal(stage(), 'concern');

    // 섞이는 도중 이전 화면으로 돌아가도 늦게 끝난 애니메이션이 화면을 가로채지 않는다.
    motion = true;
    await press(copy.pick.concerns.work);
    await press(copy.pick.modes.friend);
    await press(copy.pick.back);
    await act(async () => finish());
    assert.equal(stage(), 'mode');
  } finally {
    await act(async () => root.unmount());
    Object.assign(globalThis, before);
    window.close();
  }
});
