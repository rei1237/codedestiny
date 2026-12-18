import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

import { renderFlowV2Home } from '../../lib/catalog/render-flow-v2-home.mjs';
import { listHomeCatalog } from '../../lib/catalog/product-catalog.mjs';

const root = new URL('../../', import.meta.url);
const registryWindow = {};
runInNewContext(readFileSync(new URL('js/core/service-registry.js', root), 'utf8'), { window: registryWindow });
const registry = registryWindow.__cdServiceRegistry;

test('flag off renders an empty block and the template slot leaves the shell unchanged', () => {
  assert.equal(renderFlowV2Home({ registry }), '');
  const template = readFileSync(new URL('templates/home-funnel.html', root), 'utf8');
  assert.match(template, /\{\{flowV2Home\}\}\{\{categorySections\}\}/);
  assert.ok(!readFileSync(new URL('index.html', root), 'utf8').includes('id="flowV2Home"'));
});

test('flag on renders 12 crawlable gk-card links with server feature keys and a filter tablist', () => {
  const html = renderFlowV2Home({ registry, enabled: true });
  const cards = [...html.matchAll(/<a class="gk-card" href="([^"]+)"[^>]*data-cd-catalog-id="([^"]+)"[^>]*data-cd-price-key="([^"]+)"/g)];
  const home = listHomeCatalog();
  assert.equal(cards.length, home.length);
  assert.deepEqual(cards.map((m) => m[2]), home.map((item) => item.id));
  for (const [, href, id, key] of cards) {
    assert.equal(href, `/consultations/${id}/`, `${id} href goes to the FLOW_V2 product screen`);
    assert.equal(key, home.find((item) => item.id === id).legacy.productId);
  }
  assert.match(html, /role="tablist"/);
  assert.match(html, /data-flow-v2-filter="all" aria-selected="true"/);
  assert.ok(!html.includes('부터'));
  assert.match(html, /<script src="\/js\/core\/flow-v2-home\.js" defer><\/script>/);
});

test('legacy link mode keeps the existing product page destinations', () => {
  const html = renderFlowV2Home({ registry, enabled: true, linkTo: 'legacy' });
  const hrefs = [...html.matchAll(/<a class="gk-card" href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(hrefs.length, listHomeCatalog().length);
  for (const href of hrefs) {
    assert.match(href, /^\/[a-z0-9/_-]*\/$/);
    assert.ok(!href.startsWith('/consultations/'), href);
  }
});
