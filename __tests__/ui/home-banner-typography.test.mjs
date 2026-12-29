import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import postcss from 'postcss';
import { renderYehwaHome } from '../../lib/marketing/yehwa-home.mjs';
import { ONE_QUESTION_HREF } from '../../lib/marketing/one-question-entry.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';
import { assertFeatureEnabled } from '../../worker/lib/billing-feature-registry.js';

const html = readFileSync('index.html', 'utf8');
const heroStart = html.indexOf('<div class="yh-hero yh-entry-scene"');
const heroEnd = html.indexOf('<nav class="gk-home-band gk-home-worries"');
assert.ok(heroStart > 0 && heroEnd > heroStart, '히어로 구간의 시작과 끝 표식을 찾지 못했다');
const hero = html.slice(heroStart, heroEnd);
const document = new JSDOM(hero).window.document;
test('꽃정원은 판매 중인 한 질문 상담의 시작가를 표시하고 앱인토스와 판매 중지 시 기존 동선을 지킨다', () => {
  const prices = Object.entries(FEATURE_KEY_PRICE_TABLE)
    .filter(([featureKey]) => featureKey.startsWith('fortune-chat-one-question-') && assertFeatureEnabled({ featureKey }).ok)
    .map(([, row]) => row.amountKRW);
  const link = document.querySelector('.yh-space-swap');
  const expected = prices.length ? ONE_QUESTION_HREF : '/fortune-chat/';
  assert.equal(link.getAttribute('href'), expected);
  if (prices.length) {
    assert.equal(link.firstElementChild.textContent, `한 질문 상담 · ${Math.min(...prices).toLocaleString('ko-KR')}원부터`);
    assert.equal(link.querySelector('[data-cd-copy="garden.home.shelf.askYeoni"]').textContent, '한 질문 상담');
  }
  for (const options of [{ paymentSurface: 'toss', oneQuestionPrice: 6789 }, { oneQuestionPrice: Infinity }]) {
    const fallback = renderYehwaHome(options);
    assert.match(fallback, /class="yh-space-swap" href="\/fortune-chat\/"/);
    assert.doesNotMatch(fallback, /oneQuestion=1|\/fortune-chat\/question\//);
  }
});
const css = postcss.parse(readFileSync('styles/yehwa-home.css', 'utf8'));
const declarations = selector => {
  const result = [];
  css.walkRules(selector, rule => result.push(Object.fromEntries(rule.nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value]))));
  return result;
};

// 2026-12-11 홈 재구성(설계 B): 히어로의 유일한 골드 행동은 "무료로 내 사주 보기"이고, 예전 홈 무료 카드(natal)와 같은 목적지로 간다.
test('the welcome area starts the free saju directly without a loading gate', () => {
  assert.equal(document.querySelector('#cdhTitle').textContent.replace(/\s/g,''), '오늘은어떤이야기가궁금하세요?');
  const cta = document.querySelector('.yh-hero-cta');
  assert.equal(cta.getAttribute('href'), '/ggulggul/?action=cdOneStepFreeSajuEntry&section=sajuCard');
  assert.equal(cta.dataset.action, 'cdOneStepFreeSajuEntry');
  assert.equal(cta.textContent.trim(), '무료로 내 사주 보기');
  assert.ok(cta.classList.contains('gk-cta'));
});

test('the hero action keeps its paired ink even after the link has been visited', () => {
  const home = postcss.parse(readFileSync('styles/home-funnel.css', 'utf8'));
  const rules = [];
  home.walkRules(/\.yh-hero-cta:visited/, rule => rules.push(Object.fromEntries(rule.nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value]))));
  assert.ok(rules.some(rule => rule.color === 'var(--gk-cta-ink)'));
});

test('each visit selects one correctly sized original character with a static fallback', () => {
  const loader = readFileSync('js/core/home-yeoni-portrait.js', 'utf8');
  for (const [number, form, suffix, width, height] of [
    [0.1, 'human', '/images/home/yeoni-expressions/human-portrait-320.webp', 600, 720],
    [0.9, 'pig', '/images/home/illustrated/yeoni-character-480.webp', 800, 800]
  ]) {
    const dom = new JSDOM('<div data-home-yeoni><script></script></div>', { runScripts: 'outside-only' });
    try {
      const stage = dom.window.document.querySelector('[data-home-yeoni]');
      Object.defineProperty(dom.window.document,'currentScript',{value:stage.querySelector('script')});
      dom.window.Math.random = () => number;
      dom.window.eval(loader);
      dom.window.eval(loader);
      assert.equal(stage.dataset.form, form);
      assert.equal(stage.querySelectorAll('img').length, 1);
      const image = stage.querySelector('img');
      assert.equal(image.getAttribute('src'), suffix);
      assert.equal(image.width, width);
      assert.equal(image.height, height);
    } finally { dom.window.close(); }
  }
  assert.ok(document.querySelector('noscript img[src$="yeoni-character-480.webp"]'));
  assert.equal(new URL(document.querySelector('[data-home-yeoni] script[src]').getAttribute('src'), 'https://example.test').pathname, '/js/core/home-yeoni-portrait.js');
  const backdrop = document.querySelector('picture.yh-garden-picture');
  assert.equal(backdrop.querySelector('img').fetchPriority || backdrop.querySelector('img').getAttribute('fetchpriority'), 'high');
  assert.ok(backdrop.querySelector('source[data-yh-garden-night][srcset$="night-1280.webp"]'));
  assert.ok(backdrop.querySelector('source[media="(max-width:600px)"][srcset$="garden-640.webp"]'));
});

test('banner typography and layout stay fluid instead of clipping enlarged or translated copy', () => {
  assert.equal(declarations('.yh-greeting')[0]['min-width'], '0');
  assert.equal(declarations('.yh-greeting h1')[0]['line-height'], '1.32');
  assert.equal(declarations('.yh-greeting h1')[0]['font-family'], 'var(--font-display, "Nanum Myeongjo", Batang, serif)');
  assert.equal(declarations('.yh-greeting h1')[0]['font-weight'], '700');
  assert.ok(declarations('.yh-entry-scene .yh-greeting h1').some(rule => rule['font-size'] === 'calc(26rem / 14)'));
  assert.equal(declarations('.yh-greeting p')[0]['line-height'], '1.72');
  assert.equal(declarations('.yh-greeting p')[0]['margin-top'], '12px');
  assert.equal(declarations('.yh-hero')[0]['grid-template-columns'], 'minmax(0,1.2fr) minmax(0,1fr)');
  assert.ok(declarations('.yh-entry-scene').some(rule => rule.padding === '26px 24px 14px' && rule['grid-template-columns'] === 'minmax(0,1fr)'));
  css.walkRules(rule => {
    if (!/yh-(?:greeting|entry-scene|free-start)/.test(rule.selector) || /(?: svg|\.yh-art)$/.test(rule.selector)) return;
    rule.walkDecls(decl => {
      assert.notEqual(decl.prop, 'height', rule.selector + ' must grow with its content');
      assert.ok(!(decl.prop === 'white-space' && decl.value === 'nowrap'), rule.selector + ' must allow wrapping');
      assert.ok(!(decl.prop === 'overflow' && /hidden|clip/.test(decl.value)), rule.selector + ' must not clip enlarged copy');
    });
  });
});


test('the welcome action remains available without catalog data or character frames', () => {
  const rendered = new JSDOM(renderYehwaHome()).window.document;
  const link = rendered.querySelector('.yh-hero-cta');
  assert.match(link.getAttribute('href'), /^\/ggulggul\/\?action=cdOneStepFreeSajuEntry/);
});
