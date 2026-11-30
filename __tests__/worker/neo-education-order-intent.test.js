/** @jest-environment node */
import { jest } from '@jest/globals';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';
let createPayableOrder, markOrderPaid;
const key = 'neo-education-career', owner = '64b000000000000000000001', id = 'ne-' + 'e'.repeat(32);
const product = { featureKey: key, productId: key, priceKRW: 30000, priceCoins: 300, monthlyCost: 180, billingType: 'per_use' };
beforeAll(async () => {
  const registry = await import('../../worker/lib/billing-feature-registry.js');
  const catalog = await import('../../worker/payments/catalog.js');
  jest.unstable_mockModule('../../worker/lib/billing-feature-registry.js', () => ({ ...registry, assertFeatureEnabled: () => ({ ok: true }) }));
  jest.unstable_mockModule('../../worker/payments/catalog.js', () => ({ ...catalog, assertProductSaleOpen: () => {}, assertProductSaleNotPaused: () => {} }));
  jest.unstable_mockModule('../../worker/neo-education/billing.js', () => ({ assertNeoEducationCheckout: async () => ({
    amount: 30000, currency: 'KRW', method: 'single_purchase', bindingDigest: 'fixed-server-binding', policyVersions: {},
  }) }));
  ({ createPayableOrder, markOrderPaid } = await import('../../worker/payments/orders.js'));
});
function fixture() {
  const db = makeFakePaymentDb({ uniqueKeys: [['merchantUid'], ['userId', 'idempotencyKey', 'paymentType']] });
  const args = { userId: owner, product, requestId: id, idempotencyKey: 'client-cannot-change-this', paymentMethod: 'card_general' };
  return { db, args };
}

test('concurrent repeated preparation binds one PG id to one neo intent', async () => {
  const { db, args } = fixture();
  const orders = await Promise.all([createPayableOrder(db, args), createPayableOrder(db, { ...args, idempotencyKey: 'other-key' })]);
  expect(orders[0].merchantUid).toBe(orders[1].merchantUid);
  expect(db.rows).toHaveLength(1);
  expect(db.rows[0].idempotencyKey).toBe(id);
});

test.each(['failed', 'cancelled', 'paid', 'refunded'])('closed %s PG cannot create a replacement generation', async status => {
  const { db, args } = fixture();
  const original = await createPayableOrder(db, args);
  original.status = status; original.failureCode = 'PG_PAYMENT_NOT_PAID';
  await expect(createPayableOrder(db, { ...args, idempotencyKey: 'try-new-generation' })).rejects.toMatchObject({ code: 'ORDER_NOT_CONFIRMABLE' });
  expect(db.rows).toHaveLength(1);
  expect(db.rows[0].merchantUid).toBe(original.merchantUid);
});

test('late verified PG payment races repeated prepare without a second payable transaction', async () => {
  const { db, args } = fixture();
  const original = await createPayableOrder(db, args);
  const results = await Promise.allSettled([
    markOrderPaid(db, { orderId: original.merchantUid, order: original,
      pg: { pgTransactionId: original.merchantUid, method: 'card', summary: {}, paidAt: new Date() } }),
    createPayableOrder(db, { ...args, idempotencyKey: 'new-key-after-browser-close' }),
  ]);
  expect(results[0].status).toBe('fulfilled');
  expect(db.rows).toHaveLength(1);
  expect(db.rows[0].status).toBe('paid');
  await expect(createPayableOrder(db, args)).rejects.toMatchObject({ code: 'ORDER_NOT_CONFIRMABLE' });
});
