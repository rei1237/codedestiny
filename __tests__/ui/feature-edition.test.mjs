import '../fixtures/free-fortune-node-clock.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { renderFeatureDetailPanels } from '../../js/feature-detail-panels.mjs';
import { featureDetailFields, featureEditions } from '../../lib/cms/feature-detail.mjs';
import { editionDetail } from "../../app/features/edition-detail.mjs";
import { liveFields } from '../../lib/cms/live-registry.mjs';

const { items } = JSON.parse(fs.readFileSync('lib/marketing/feature-visual-details.generated.json', 'utf8'));
const details = Object.values(items).filter(d => d.verification === 'verified').map(editionDetail);
const render = (detail, opts = {}) => renderFeatureDetailPanels(detail, {
  headingLevel: 2, liveCopy: true, edition: featureEditions[detail.slug], startPriceLabel: '이용 조건 확인 중', ...opts,
});

test('Every public feature has its own focus, navigable sections and the original launch URL', () => {
  const prompts = new Set();
  for (const detail of details) {
    const fragment = JSDOM.fragment(render(detail));
    const prompt = fragment.querySelector('.featureScene h2')?.textContent;
    assert.ok(prompt && !prompts.has(prompt), detail.slug);
    prompts.add(prompt);
    assert.equal(fragment.querySelector('[data-fortune-hero-action] a')?.getAttribute('href'), detail.href, detail.slug);
    for (const nav of fragment.querySelectorAll('.featureChapterNav a')) {
      assert.equal(fragment.querySelectorAll(nav.getAttribute('href')).length, 1, detail.slug);
    }
    if (detail.sample?.text && !detail.consultationGuide) assert.ok(fragment.textContent.includes(detail.sample.text), detail.slug);
    if (detail.consultationGuide) assert.ok(fragment.querySelector('.consultation-guide__example'), detail.slug);
    assert.equal(fragment.querySelectorAll('.craftedDetail').length, detail.crafted?.length || 0, detail.slug);
    assert.equal(fragment.querySelectorAll('.featureDetailFaq').length, detail.journey?.faq?.length || 0, detail.slug);
  }
  assert.equal(prompts.size, Object.keys(featureEditions).length);
});

test('No dangling text fields, unregistered markers or price overrides on any feature page', () => {
  const seen = new Set();
  for (const detail of details) {
    const fragment = JSDOM.fragment(render(detail));
    for (const node of fragment.querySelectorAll('[data-cd-copy]')) {
      const key = node.getAttribute('data-cd-copy');
      const field = featureDetailFields[key] || liveFields[key];
      assert.ok(field, key);
      assert.equal(field.page, '/features/' + detail.slug + '/', key);
      assert.equal(node.textContent, field.base, key);
      assert.equal(node.children.length, 0, key);
      if (!featureDetailFields[key]) continue;
      assert.equal(seen.has(key), false, key);
      seen.add(key);
    }
    assert.equal(fragment.querySelector('.fortuneAction p[data-cd-copy], .fortunePriceOptions [data-cd-copy], .craftedDetailNotice [data-cd-copy]'), null);
  }
  assert.deepEqual(seen, new Set(Object.keys(featureDetailFields)));
});

test('Escaped prompts never appear in promo pending screens or cross-page purchase sheets', () => {
  const detail = items['tarot-reunion'];
  assert.doesNotMatch(render(detail, { introOnly: true }), /<a |<button |detail\.feature\./);
  assert.doesNotMatch(render(detail, { summary: true }), /detail\.feature\./);
  const fragment = JSDOM.fragment(render(detail, { edition: { focus: '<a>읽기</a>', approach: '<script>x</script>', editable: [] } }));
  assert.equal(fragment.querySelector('.featureScene h2').textContent, '<a>읽기</a>');
  assert.equal(fragment.querySelector('.featureScene script, .featureScene a'), null);
});

test('Each feature question and introduction reaches its original editor fields and public detail', () => {
  const copy = JSON.parse(fs.readFileSync('lib/marketing/feature-introduction-copy.json', 'utf8'));
  const overrides = JSON.parse(fs.readFileSync('app/_content/cms.generated.json', 'utf8')).entries?.['feature-detail'] || {};
  // The red thread has its own approved two-question cover in the editorial source.
  const routes = details.filter(d => d.slug !== 'karma-destiny-ai').map(d => d.slug);
  assert.deepEqual(Object.keys(copy).sort(), routes.sort());
  assert.equal(new Set(Object.values(copy).map(row => row.headline)).size, routes.length);
  for (const slug of routes) {
    assert.match(copy[slug].headline, /^[^?]+\?$/, slug);
    const published = JSON.parse(fs.readFileSync('public/feature-details/' + slug + '.json', 'utf8'));
    for (const field of ['headline', 'description']) {
      const key = 'service.' + slug + '.' + field;
      const override = overrides[slug]?.record?.[field]?.text;
      const expected = override?.trim() ? override : copy[slug][field];
      assert.ok(copy[slug][field].trim() && copy[slug][field].length <= liveFields[key].max, key);
      assert.equal(items[slug][field], expected, key);
      assert.equal(published[field], expected, key);
      assert.equal(liveFields[key].base, expected, key);
    }
  }
});
