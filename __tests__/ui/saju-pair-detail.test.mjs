import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { pairDetailFields } from '../../lib/cms/pair-detail.mjs';
import { getCatalogItem } from '../../lib/catalog/product-catalog.mjs';
import { SAJU_COMPAT_PREMIUM_GROUPS } from '../../worker/lib/saju-compat-premium-prompt.js';

// Use the actual route and form with server rendering only. There is no login, checkout or generation request.
const { outputFiles } = await build({
  entryPoints: ['app/saju/compatibility/page.js'],
  bundle: true, write: false, platform: 'node', format: 'cjs',
  packages: 'external', external: ['/images/*'], jsx: 'automatic',
  loader: { '.js': 'jsx', '.css': 'local-css' }, outdir: '.tmp/pair-test',
});
const mod = { exports: {} };
compileFunction(outputFiles.find(file => file.path.endsWith('.js')).text, ['require', 'module', 'exports'])(
  createRequire(import.meta.url), mod, mod.exports,
);
const Page = mod.exports.default;
const doc = JSDOM.fragment(renderToStaticMarkup(React.createElement(Page)));
const { page } = Page().props;

test('사주 궁합은 기본 점수, 라이트와 고급을 기존 가격과 입력 경로로 구분한다', () => {
  const product = getCatalogItem('compatibility');
  const [base, light, premium] = doc.querySelectorAll('#pair-plans article');
  assert.match(base.textContent, /무료.*궁합 점수와 한 줄 요약/);
  assert.equal(light.querySelector('strong').textContent, '단건 결제 ' + product.price.toLocaleString('ko-KR') + '원');
  assert.equal(premium.querySelector('strong').textContent, '단건 결제 ' + product.deep.price.toLocaleString('ko-KR') + '원');
  for (const item of [base, light]) assert.equal(item.querySelector('a').hash, '#pair-birth');
  assert.equal(premium.querySelector('a').getAttribute('href'), '/saju/compatibility/premium/#compat-form');
  assert.equal(doc.querySelectorAll('form #cd-landing-birthdate').length, 1);
  assert.equal(page.ctaHref, '/ggulggul/?action=cdOneStepFreeSajuEntry&section=compatCard');
  assert.deepEqual([...doc.querySelectorAll('#pair-topics summary span')].map(el => el.textContent),
    SAJU_COMPAT_PREMIUM_GROUPS.map(group => group.label));
});

test('사주 궁합의 모든 편집 문구에 원문이 있고 금액과 결과 예문에는 편집 표식이 없다', () => {
  const nodes = [...doc.querySelectorAll('[data-cd-copy^="detail.pair."]')];
  assert.deepEqual(new Set(nodes.map(node => node.dataset.cdCopy)), new Set(Object.keys(pairDetailFields)));
  for (const node of nodes) {
    const field = pairDetailFields[node.dataset.cdCopy];
    assert.equal(field.page, page.path + '/');
    assert.equal(node.textContent, field.base);
    assert.ok(field.base.length <= field.max);
    assert.equal(node.childElementCount, 0);
    assert.equal(node.closest('[data-price]'), null);
    assert.doesNotMatch(node.textContent, /[0-9,]+원/);
  }
  assert.equal(doc.querySelectorAll('[data-price] [data-cd-copy]').length, 0);
});

test('두 사람의 기존 가상 예문, SEO 제목과 접이식 읽기 안내를 함께 렌더한다', () => {
  assert.equal(doc.querySelectorAll('h1').length, 1);
  assert.equal(doc.querySelector('#sajuIntroduction').textContent, page.h1);
  assert.match(doc.querySelector('#pair-example').textContent, /가상의 두 사람/);
  const guide = doc.querySelector('details#landing-guide');
  for (const { question, answer } of page.faqs) {
    assert.ok(guide.textContent.includes(question));
    assert.ok(guide.textContent.includes(answer));
  }
  const structured = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(el => JSON.parse(el.textContent));
  assert.equal(structured.find(value => value['@type'] === 'FAQPage').mainEntity.length, page.faqs.length);
});
