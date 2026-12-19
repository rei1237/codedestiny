import test from 'node:test';
import assert from 'node:assert/strict';

import { listHomeCatalog, getCatalogItem } from '../../lib/catalog/product-catalog.mjs';
import { RESULT_NEXT_STEP, LEGACY_PRODUCT_HREF, pickNextCatalogItem, catalogItemHref } from '../../lib/catalog/result-next-step.mjs';

const homeIds = listHomeCatalog().map((item) => item.id);

test('every home product maps to a different home product', () => {
  assert.deepEqual(Object.keys(RESULT_NEXT_STEP).sort(), [...homeIds].sort());
  for (const id of homeIds) {
    const next = pickNextCatalogItem(id);
    assert.ok(next, id);
    assert.notEqual(next.id, id, `${id} must not recommend itself`);
    assert.ok(next.homeVisible, `${id} → ${next.id} must be a home product`);
    assert.equal(next.id, RESULT_NEXT_STEP[id]);
  }
});

test('pick is deterministic and falls back to the first other home product', () => {
  assert.equal(pickNextCatalogItem('love-now').id, pickNextCatalogItem('love-now').id);
  assert.equal(pickNextCatalogItem('unknown-product').id, homeIds[0]);
  assert.equal(pickNextCatalogItem(homeIds[0]).id !== homeIds[0], true);
});

test('href follows FLOW_V2: product screen when on, legacy page when off', () => {
  const item = getCatalogItem('life-golden-map');
  assert.equal(catalogItemHref(item, true), '/consultations/life-golden-map/');
  assert.equal(catalogItemHref(item, false), '/life-book-ai/');
  for (const id of homeIds) assert.match(LEGACY_PRODUCT_HREF[id] || '', /^\/[a-z0-9\-/]+\/$/, `${id} legacy href`);
  assert.equal(catalogItemHref(null), '');
});
