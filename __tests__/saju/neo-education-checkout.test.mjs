import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';
const { createNeoEducationCheckout } = loadTsModule('app/neo-education/checkout.ts');
const id = 'ne-' + 'a'.repeat(32), feature = 'neo-education-career';
const input = { profileId: 'PRIVATE_CHILD_PROFILE', consentReceiptId: 'PRIVATE_CONSENT', schoolStage: 'middle' };
function fixture(method = 'single_purchase', sale = true) {
  const calls = [], pg = [], events = [];
  const quote = { amount: 30000, currency: 'KRW', method };
  const current = { ok: true, orderId: id, state: 'awaiting_payment', paymentConfirmed: false, quote, checkoutOrderId: '' };
  const call = async (path, body) => {
    calls.push({ path, body });
    if (path === '/api/neo-education/prepare') return { ok: true, orderId: id, quote };
    if (path === '/api/neo-education/status' || path === '/api/neo-education/retry') return { ...current };
    if (path === '/api/neo-education/fund') { Object.assign(current, { state: 'queued', paymentConfirmed: true }); return { ...current }; }
    if (path === '/api/payments/prepare') {
      events.push('pg-prepare'); current.checkoutOrderId = 'merchant-1';
      return { order: { merchantUid: 'merchant-1', paymentAmount: 30000, featureKey: feature, currency: 'KRW',
        customer: { fullName: 'ADULT_BUYER', email: 'adult@example.invalid', phoneNumber: 'adult-phone', unexpected: 'DROP_THIS' } } };
    }
    if (path === '/api/payments/orders/merchant-1/confirm') {
      Object.assign(current, { state: 'queued', paymentConfirmed: true }); return { ok: true };
    }
    throw new Error('UNEXPECTED_ROUTE');
  };
  const deps = { call, canStart: () => sale, isApp: () => false,
    requestPayment: async options => { pg.push(options); return { ok: true, paymentId: 'merchant-1' }; } };
  return { current, quote, calls, pg, events, deps, create: () => createNeoEducationCheckout(deps) };
}

test('closed sale gate prevents any input submission or PG invocation', async () => {
  let calls = 0;
  const helper = createNeoEducationCheckout({ canStart: () => false, call: async () => { calls++; throw new Error('unexpected'); } });
  await assert.rejects(helper.purchaseNeoEducation({ input, method: 'single_purchase' }), { code: 'PRODUCT_SALE_DISABLED' });
  assert.equal(calls, 0);
});
for (const method of ['membership_pass', 'moonlight_stone']) test(`${method} uses dedicated prepared order/fund without generic debit`, async () => {
  const f = fixture(method), helper = f.create();
  const result = await helper.purchaseNeoEducation({ input, method, onPrepared: value => { f.events.push(value); } });
  assert.equal(result.state, 'queued');
  assert.equal(f.calls.filter(c => c.path === '/api/neo-education/prepare').length, 1);
  assert.equal(f.calls.filter(c => c.path === '/api/neo-education/fund').length, 1);
  assert.equal(f.calls.some(c => c.path.includes('coin-gate')), false);
  assert.equal(f.pg.length, 0);
  assert.equal(f.events[0], id);
});

test('direct checkout sends adult buyer only and false refund consent; server confirms delivery state', async () => {
  const f = fixture(), helper = f.create();
  const result = await helper.purchaseNeoEducation({ input, method: 'single_purchase', onPrepared: () => { f.events.push('prepared'); } });
  assert.deepEqual(f.events, ['prepared', 'pg-prepare']);
  const prepare = f.calls.find(c => c.path === '/api/payments/prepare');
  assert.equal(prepare.body.refundConsent, false);
  assert.equal(prepare.body.requestId, id);
  assert.equal(prepare.body.idempotencyKey, id);
  assert.equal(JSON.stringify(prepare.body).includes('PRIVATE'), false);
  assert.equal(JSON.stringify(f.pg).includes('PRIVATE'), false);
  assert.equal(JSON.stringify(f.pg).includes('DROP_THIS'), false);
  assert.deepEqual(f.pg[0].customData, { featureKey: feature });
  assert.equal(f.pg[0].customer.fullName, 'ADULT_BUYER');
  assert.equal(result.state, 'queued');
  assert.notEqual(result.state, 'completed');
  assert.equal(f.calls.some(c => c.path.endsWith('/merchant-1/confirm')), true);
});

test('double click and same input reentry reuse one intent and one PG transaction', async () => {
  const f = fixture(), helper = f.create();
  const args = { input, method: 'single_purchase' };
  await Promise.all([helper.purchaseNeoEducation(args), helper.purchaseNeoEducation(args)]);
  await helper.purchaseNeoEducation(args);
  assert.equal(f.calls.filter(c => c.path === '/api/neo-education/prepare').length, 1);
  assert.equal(f.pg.length, 1);
});

test('existing paid order resumes with sales closed and no checkout or debit', async () => {
  const f = fixture('single_purchase', false);
  Object.assign(f.current, { state: 'completed', paymentConfirmed: true });
  const result = await f.create().resumeNeoEducationCheckout(id, 'single_purchase');
  assert.equal(result.state, 'completed');
  assert.deepEqual(f.calls.map(c => c.path), ['/api/neo-education/status']);
  assert.equal(f.pg.length, 0);
});

test('redirect return reconciles existing PG before sale gate, without creating another intent', async () => {
  const f = fixture('single_purchase', false); f.current.checkoutOrderId = 'merchant-1';
  const result = await f.create().resumeNeoEducationCheckout(id, 'single_purchase');
  assert.equal(result.paymentConfirmed, true);
  assert.equal(f.calls.some(c => c.path.endsWith('/merchant-1/confirm')), true);
  assert.equal(f.calls.some(c => c.path.endsWith('/prepare')), false);
  assert.equal(f.pg.length, 0);
});

test('SDK close preserves intent and resumed server confirmation does not reopen the PG', async () => {
  const f = fixture();
  f.deps.requestPayment = async () => ({ ok: false, code: 'USER_CANCELLED', message: 'closed' });
  const helper = f.create();
  await assert.rejects(helper.purchaseNeoEducation({ input, method: 'single_purchase' }), { code: 'USER_CANCELLED' });
  assert.equal((await helper.resumeNeoEducationCheckout(id, 'single_purchase')).state, 'queued');
  assert.equal(f.calls.filter(c => c.path === '/api/neo-education/prepare').length, 1);
});

test('wrong stored method, quote or PG identifier stops checkout', async () => {
  const f = fixture();
  await assert.rejects(f.create().resumeNeoEducationCheckout(id, 'membership_pass'), { code: 'ORDER_QUOTE_INVALID' });
  await assert.rejects(f.create().resumeNeoEducationCheckout(id, 'single_purchase', { ...f.quote, amount: 1 }), { code: 'ORDER_QUOTE_CHANGED' });
  f.deps.requestPayment = async () => ({ ok: true, paymentId: 'wrong' });
  await assert.rejects(f.create().purchaseNeoEducation({ input, method: 'single_purchase' }), { code: 'ORDER_MISMATCH' });
  assert.equal(f.calls.some(c => c.path.endsWith('/wrong/confirm')), false);
});
