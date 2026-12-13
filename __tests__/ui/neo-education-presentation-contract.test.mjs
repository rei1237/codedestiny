import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { verifyNeoEducationPresentation } from '../../scripts/lib/neo-education-presentation-contract.mjs';
import { NEO_EDUCATION_PRODUCT as product, NEO_EDUCATION_SETTINGS as settings, canStartNeoEducationPurchase } from '../../lib/neo-education/product.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const current = {
  page: read('app/neo-education/page.tsx'),
  client: read('app/neo-education/NeoEducationClient.tsx'),
  homeHtml: read('index.html'), product, settings,
  registry: FEATURE_KEY_PRICE_TABLE[product.key], canPurchase: canStartNeoEducationPurchase(),
};
test('the existing dedicated presentation matches its product and server policy', () => {
  assert.deepEqual(verifyNeoEducationPresentation(current), []);
});
for (const [name, mutate] of [
  ['server price drift', input => { input.registry = { ...input.registry, amountKRW: settings.priceKRW + 1 }; }],
  ['server sale-state drift', input => { input.registry = { ...input.registry, saleEnabled: !input.canPurchase }; }],
  ['page price detached from the settings', input => { input.page = input.page.replace("NEO_EDUCATION_SETTINGS.priceKRW.toLocaleString('ko-KR')", '30000'); }],
  ['missing description of the reading scope', input => { input.page = input.page.replace('전공과 진로 탐색', ''); }],
  ['missing purchase-disabled guard', input => { input.client = input.client.replace('disabled={!saleEnabled ||', 'disabled={'); }],
  ['missing home entry', input => { input.homeHtml = input.homeHtml.replace('data-neo-education-entry', 'data-unrelated-entry'); }],
  ['home price drift', input => { input.homeHtml = input.homeHtml.replace(new RegExp(`(data-neo-education-entry[\\s\\S]*?)${settings.priceKRW.toLocaleString('ko-KR')}원`), (_, head) => head + '1원'); }],
  ['premature indexability', input => { input.page = input.page.replace('index: false', 'index: true'); }],
]) {
  test(`rejects ${name}`, () => {
    const input = { ...current };
    mutate(input);
    assert.ok(verifyNeoEducationPresentation(input).length > 0);
  });
}
