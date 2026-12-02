import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consultationDeliveryFields, SAME_DAY_DELIVERY } from '../../lib/consultation-delivery.mjs';
import { resolveYeoniBeautySaleTerms, matchesYeoniBeautySaleTerms } from '../../lib/lifestyle/yeoni-beauty-sale.mjs';

test('payment day ends at Korean midnight including month and year boundaries', () => {
  for (const [paid, due] of [
    ['2026-12-31T14:59:59.998Z','2026-12-31T14:59:59.999Z'],
    ['2026-12-31T15:00:00.000Z','2027-01-01T14:59:59.999Z'],
    ['2028-02-28T20:18:00.000Z','2028-02-29T14:59:59.999Z'],
  ]) assert.deepEqual(consultationDeliveryFields(SAME_DAY_DELIVERY, paid), { deliveryDueAt: due });
  assert.deepEqual(consultationDeliveryFields(undefined, '2026-12-01'), {});
  assert.deepEqual(consultationDeliveryFields(SAME_DAY_DELIVERY, undefined), {});
});

test('same-day beauty checkout accepts the pinned rule only after other terms are published', () => {
  const saleTerms = {deliveryRule:SAME_DAY_DELIVERY, policyVersion:'published-test', processorNoticeVersion:'test-notice', retention:'service_lifetime', methods:['single_purchase']};
  const settings = {priceKRW:10000, newSalesEnabled:true, externalAiEnabled:true, saleTerms};
  const policy = {published:true, version:'published-test'};
  const approved = resolveYeoniBeautySaleTerms(settings, policy);
  assert.ok(approved);
  const quote = {...approved, version:policy.version, method:'single_purchase'};
  assert.equal(matchesYeoniBeautySaleTerms(quote, approved), true);
  assert.equal(matchesYeoniBeautySaleTerms({...quote, deliveryRule:undefined}, approved), false);
  assert.equal(resolveYeoniBeautySaleTerms({...settings, saleTerms:{...saleTerms, providedWithinMinutes:1440}}, policy), null);
  assert.equal(resolveYeoniBeautySaleTerms(settings, {...policy, published:false}), null);
});
