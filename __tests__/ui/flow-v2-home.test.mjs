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

test('flag on (default) renders the grid into the template slot and the shell ships it with 12 cards', () => {
  const html = renderFlowV2Home({ registry });
  assert.equal(html, renderFlowV2Home({ registry, enabled: true }));
  assert.equal(renderFlowV2Home({ registry, enabled: false }), '', 'rollback switch still empties the block');
  const template = readFileSync(new URL('templates/home-funnel.html', root), 'utf8');
  assert.match(template, /\{\{flowV2Home\}\}\{\{categorySections\}\}/);
  const shell = readFileSync(new URL('index.html', root), 'utf8');
  assert.equal(shell.split('id="flowV2Home"').length - 1, 1, 'shell ships exactly one grid');
  const shellCards = [...shell.matchAll(/<a class="gk-card" href="\/consultations\/([^"/]+)\/"[^>]*data-cd-catalog-id="([^"]+)"/g)];
  assert.equal(shellCards.length, listHomeCatalog().length);
  assert.equal(listHomeCatalog().length, 12);
  assert.deepEqual(shellCards.map((m) => m[2]), listHomeCatalog().map((item) => item.id));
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
  // 상품 카드 구간에는 '부터' 가격이 없다. 뒤따르는 운세 카드는 레지스트리 가격 표기를 그대로 쓴다.
  assert.ok(!html.split('id="flowV2HomeMore"')[0].includes('부터'));
  assert.ok(!html.split('id="flowV2HomeMore"')[0].includes('data-pvw-paid'), 'product-screen cards navigate directly; the shared preview sheet must not intercept them');
  assert.match(html, /<script src="\/js\/core\/flow-v2-home\.js" defer><\/script>/);
});

test('legacy link mode keeps the existing product page destinations', () => {
  const html = renderFlowV2Home({ registry, enabled: true, linkTo: 'legacy' });
  const hrefs = [...html.matchAll(/<a class="gk-card" href="([^"]+)"/g)].map((m) => m[1]);
  assert.equal((html.match(/data-pvw-paid="1"/g) || []).length, listHomeCatalog().length, 'legacy mode keeps the preview sheet');
  assert.equal(hrefs.length, listHomeCatalog().length);
  for (const href of hrefs) {
    assert.match(href, /^\/[a-z0-9/_-]*\/$/);
    assert.ok(!href.startsWith('/consultations/'), href);
  }
});

// 2026-12-25 사용자 요청: 그리드에서 빠진 운세 없이 누구나 찾게 한다. 상품 12개 뒤에 홈 분류 정본의 나머지 운세가 붙는다.
test('grid appends every remaining registry fortune from the home category source, collapsed until asked', async () => {
  const { listFlowV2Extras, FLOW_V2_GRID_CATEGORIES } = await import('../../lib/catalog/render-flow-v2-home.mjs');
  const { CATEGORY_BY_SERVICE } = await import('../../lib/marketing/home-categories.mjs');
  const { FOLDED_SERVICES } = await import('../../lib/catalog/service-discovery.mjs');
  const extras = listFlowV2Extras(registry);
  const represented = new Set(listHomeCatalog().map((item) => item.legacy.productId));
  const expected = [...registry].filter((service) => CATEGORY_BY_SERVICE[service.id] && !(service.featureKey && represented.has(service.featureKey)) && !(service.id in FOLDED_SERVICES));
  const missing = expected.filter((service) => !extras.some((extra) => extra.service.id === service.id)).map((service) => service.id);
  assert.deepEqual([...missing], [], 'a categorised registry fortune is missing from the grid');
  const html = renderFlowV2Home({ registry, enabled: true });
  const more = html.split('id="flowV2HomeMore"')[1];
  assert.match(html, /<ul class="gk-grid gk-flow-v2__more" id="flowV2HomeMore" hidden>/);
  assert.equal((more.match(/<li data-flow-v2-category="/g) || []).length, extras.length);
  assert.ok(extras.length >= 40, `expected the remaining fortunes, got ${extras.length}`);
  // 가격 표기는 레지스트리 정본(servicePrice)에서만 온다. 렌더러가 '무료'를 직접 적지 않는다(무료 정책 2027-01-01 종료).
  assert.ok(!readFileSync(new URL('lib/catalog/render-flow-v2-home.mjs', root), 'utf8').includes('무료'));
  const chips = [...html.matchAll(/data-flow-v2-filter="([^"]+)"/g)].map((m) => m[1]);
  for (const chip of ['today', 'self', 'ask', 'family']) assert.ok(chips.includes(chip), `missing chip ${chip}`);
  for (const chip of chips) assert.ok(chip === 'all' || FLOW_V2_GRID_CATEGORIES.includes(chip));
  assert.match(html, /data-flow-v2-more aria-controls="flowV2HomeMore" aria-expanded="false"/);
  assert.match(html, /href="\/ggulggul\/\?action=cdOpenAllFortunes"/);
});

test('three dedicated reading cards use distinct new art in the real registry and shell', () => {
  const expected = {
    'saju-reading': 'saju-reading-card-320.webp',
    'saju-question': 'saju-question-card-320.webp',
    compatibility: 'saju-compatibility-card-320.webp',
  };
  const renderer = renderFlowV2Home({ registry, enabled: true });
  const shell = readFileSync(new URL('index.html', root), 'utf8');
  for (const html of [renderer, shell.split('id="flowV2HomeGrid"')[1].split('</ul>')[0]]) {
    for (const [id, file] of Object.entries(expected)) {
      const card = html.split('data-cd-catalog-id="' + id + '"')[1]?.split('</a>')[0];
      assert.ok(card?.includes('src="/images/service-introductions/' + file + '"'), id + ': dedicated art missing');
      assert.equal(html.split('src="/images/service-introductions/' + file + '"').length - 1, 1, id + ': art reused');
    }
  }
});
