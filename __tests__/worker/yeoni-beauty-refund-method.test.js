/** @jest-environment node */
// Refund-method guard and the failed-order refund sweep for yeoni-beauty single purchases.
import { jest } from '@jest/globals';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';

const buyer = '64b000000000000000000001';
const profileId = 'qa-private-profile';
const approved = { policyVersion: 'qa-only-v1', processorNoticeVersion: 'qa-only-processor-v1',
  deliveryRule: 'payment-day-asia-seoul-v1', retention: 'service_lifetime', methods: ['single_purchase', 'membership_pass', 'moonlight_stone'] };
let actual, toObjectId, handleYeoniBeautyRoutes, handlePaymentsContext, settleBeautyRefund, recoverBeautyOrders;
beforeAll(async () => {
  actual = await import('../../lib/lifestyle/yeoni-beauty-contract.mjs');
  const policy = await import('../../lib/lifestyle/yeoni-beauty-policy.mjs');
  const auth = await import('../../worker/lib/auth.js');
  jest.unstable_mockModule('../../lib/lifestyle/yeoni-beauty-contract.mjs', () => ({
    ...actual, YEONI_BEAUTY_PRODUCT: { ...actual.YEONI_BEAUTY_PRODUCT, newSalesEnabled: true, externalAiEnabled: true, saleTerms: approved },
  }));
  jest.unstable_mockModule('../../lib/lifestyle/yeoni-beauty-policy.mjs', () => ({
    ...policy, YEONI_BEAUTY_POLICY: { ...policy.YEONI_BEAUTY_POLICY, version: approved.policyVersion, published: true },
  }));
  jest.unstable_mockModule('../../worker/lib/auth.js', () => ({
    ...auth, resolvePaidRouteAuth: async () => ({ userId: buyer }), peekAccessTokenUserId: async () => buyer,
  }));
  ({ toObjectId } = await import('../../worker/payments/db.js'));
  ({ handleYeoniBeautyRoutes } = await import('../../worker/routes/yeoni-beauty.js'));
  ({ handlePaymentsContext } = await import('../../worker/payments/index.js'));
  ({ settleBeautyRefund } = await import('../../worker/yeoni-beauty/refund.js'));
  ({ recoverBeautyOrders } = await import('../../worker/yeoni-beauty/work.js'));
});

function harness() {
  const db = makeFakePaymentDb({ uniqueKeys: [['_id'], ['merchantUid'], ['userId','paymentType','idempotencyKey']] });
  db.rows.push({ _id: 'qa-profile', userId: toObjectId(buyer), profileId,
    birth: { year: 1992, month: 5, day: 17, hour: 12, minute: 30, timeUnknown: false, calType: 'solar' },
    location: { label: '가상 도시', tz: 'Asia/Seoul', lng: 126.978 } }, { _id: toObjectId(buyer), name: '가상 구매자' });
  // No queue: orders stay queued until a test moves them.
  const env = { PORTONE_STORE_ID: 'store-fixture', PORTONE_CHANNEL_KEY: 'channel-fixture', PORTONE_API_SECRET: 'unused-fixture' };
  const withDb = (_env, _ctx, fn) => fn(db);
  const approvals = new Map();
  const fetchPayment = jest.fn(async (_env, id) => {
    if (!approvals.has(id)) throw new Error('UNEXPECTED_PAYMENT_LOOKUP');
    return approvals.get(id);
  });
  const cancelPayment = jest.fn(async (_env, { merchantUid }) => {
    const pg = approvals.get(merchantUid);
    approvals.set(merchantUid, { ...pg, status: 'cancelled',
      rawV2: { ...pg.rawV2, currency: 'KRW', status: 'CANCELLED', amount: { total: pg.amount, cancelled: pg.amount } } });
  });
  const request = (path, body) => new Request('http://127.0.0.1/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const beauty = (op, body) => handleYeoniBeautyRoutes(request('yeoni-beauty/' + op, body), env,
    { withDb, authenticate: async () => ({ userId: buyer }) });
  const payment = (op, body) => handlePaymentsContext(request('payments/' + op, body), env, { withDb, pgDeps: { fetchPayment } });
  const buy = async (paymentMethod, pgMethod) => {
    const { id, quote } = await (await beauty('prepare', { input: { profileId }, method: 'single_purchase' })).json();
    const data = await (await payment('prepare', { featureKey: actual.YEONI_BEAUTY_PRODUCT.key, requestId: id,
      paymentAmount: quote.amount, paymentMethod: 'card_general' })).json();
    const pgId = data.order.merchantUid;
    approvals.set(pgId, { paymentId: pgId, status: 'paid', amount: quote.amount, currency: 'KRW',
      pay_method: 'card', paid_at: Math.floor(Date.now() / 1000) });
    expect(await (await payment('orders/' + pgId + '/confirm', {})).json()).toMatchObject({ ok: true });
    // The method reported at refund time is what the guard reads.
    const pg = approvals.get(pgId);
    approvals.set(pgId, { ...pg, pay_method: pgMethod, rawV2: { method: { type: pgMethod } } });
    db.rows.find(row => row.merchantUid === pgId).paymentMethod = paymentMethod;
    return { id, pgId, row: () => db.rows.find(row => row.id === id) };
  };
  const pgDeps = { withDb, fetchPayment, cancelPayment };
  return { db, env, beauty, buy, approvals, cancelPayment, pgDeps };
}

describe('refund method guard', () => {
  test.each([
    ['card_general', 'PaymentMethodCard', 'refunded', 1],
    ['transfer', 'PaymentMethodTransfer', 'refunded', 1],
    ['gift_cultureland', 'PaymentMethodGiftCertificate', 'refunded', 1],
    ['virtual_account', 'PaymentMethodVirtualAccount', 'refund_review', 0],
    ['card_general', 'vbank', 'refund_review', 0],
  ])('%s (%s) settles to %s with %i PG cancel', async (method, pgMethod, state, cancels) => {
    const h = harness();
    const order = await h.buy(method, pgMethod);
    expect(await (await h.beauty('cancel', { orderId: order.id })).json()).toMatchObject({ state: 'refund_pending' });
    await settleBeautyRefund(h.env, order.row(), h.pgDeps);
    expect(order.row().status).toBe(state);
    expect(h.cancelPayment).toHaveBeenCalledTimes(cancels);
    if (state === 'refund_review') {
      expect(order.row().cancellation.refund.state).toBe('manual_review');
      // The order is not left silently pending and the PG order keeps no refund reservation.
      expect(h.db.rows.find(row => row.merchantUid === order.pgId).refundLock ?? null).toBeNull();
      expect(await (await h.beauty('status', { orderId: order.id })).json()).toMatchObject({ state: 'refund_review' });
    }
  });

  test('a virtual-account order an operator already cancelled at PortOne still settles', async () => {
    const h = harness();
    const order = await h.buy('virtual_account', 'PaymentMethodVirtualAccount');
    await h.beauty('cancel', { orderId: order.id });
    await h.cancelPayment(h.env, { merchantUid: order.pgId });
    h.cancelPayment.mockClear();
    await settleBeautyRefund(h.env, order.row(), h.pgDeps);
    expect(order.row().status).toBe('refunded');
    expect(h.cancelPayment).not.toHaveBeenCalled();
  });
});

describe('failed-order refund sweep', () => {
  const minutes = n => n * 60000;
  // The queue attaches funding before generation fails, so a failed row carries its payment ref.
  const fail = (order, failedAt) => Object.assign(order.row(), { status: 'failed', payment: { ref: order.pgId, confirmedAt: failedAt },
    generation: { ...order.row().generation, state: 'failed', attempts: 2, failedAt } });

  test('refunds a stale failed card order exactly once and leaves fresh, cancelled and delivered orders alone', async () => {
    const h = harness();
    const now = new Date();
    const stale = await h.buy('card_general', 'PaymentMethodCard');
    const fresh = await h.buy('card_general', 'PaymentMethodCard');
    const cancelled = await h.buy('card_general', 'PaymentMethodCard');
    const delivered = await h.buy('card_general', 'PaymentMethodCard');
    fail(stale, new Date(now.getTime() - minutes(31)));
    fail(fresh, new Date(now.getTime() - minutes(5)));
    fail(cancelled, new Date(now.getTime() - minutes(90)));
    await h.beauty('cancel', { orderId: cancelled.id });
    const userCancellation = structuredClone(cancelled.row().cancellation);
    Object.assign(delivered.row(), { status: 'completed', delivery: { state: 'available', availableAt: now },
      generation: { ...delivered.row().generation, state: 'saved', failedAt: new Date(now.getTime() - minutes(90)) } });
    const deliveredBefore = structuredClone(delivered.row());
    // The owner's cancel above used the real clock, so the cron runs a moment later.
    const deps = { ...h.pgDeps, now: () => new Date(Date.now() + 1000) };
    await recoverBeautyOrders(h.env, deps);
    await recoverBeautyOrders(h.env, deps);
    expect(stale.row()).toMatchObject({ status: 'refunded', cancellation: { origin: 'auto_failed', refund: { state: 'completed' } } });
    expect(fresh.row().status).toBe('failed');
    expect(cancelled.row().status).toBe('refunded');
    expect(cancelled.row().cancellation.origin).toBe(userCancellation.origin);
    expect(delivered.row()).toEqual(deliveredBefore);
    const cancelledIds = h.cancelPayment.mock.calls.map(([, call]) => call.merchantUid);
    expect(cancelledIds.filter(id => id === stale.pgId)).toHaveLength(1);
    expect(cancelledIds).not.toContain(fresh.pgId);
    expect(cancelledIds).not.toContain(delivered.pgId);
  });

  test('routes a stale failed virtual-account order to manual review without a PG cancel', async () => {
    const h = harness();
    const now = new Date();
    const order = await h.buy('virtual_account', 'PaymentMethodVirtualAccount');
    fail(order, new Date(now.getTime() - minutes(45)));
    await recoverBeautyOrders(h.env, { ...h.pgDeps, now: () => now });
    expect(order.row()).toMatchObject({ status: 'refund_review', cancellation: { origin: 'auto_failed', refund: { state: 'manual_review' } } });
    expect(h.cancelPayment).not.toHaveBeenCalled();
  });

  test('an order the sweep cannot cancel does not block the next one', async () => {
    const h = harness();
    const now = new Date();
    const orders = [];
    for (let i = 0; i < 5; i += 1) orders.push(await h.buy('card_general', 'PaymentMethodCard'));
    // Four orders without funding proof (already locked at the PG side) are older than the refundable one.
    for (const [i, order] of orders.entries()) fail(order, new Date(now.getTime() - minutes(200 - i)));
    for (const order of orders.slice(0, 4)) h.db.rows.find(row => row.merchantUid === order.pgId).refundLock = { at: now };
    const deps = { ...h.pgDeps, now: () => now };
    await recoverBeautyOrders(h.env, deps);
    await recoverBeautyOrders(h.env, { ...deps, now: () => new Date(now.getTime() + minutes(5)) });
    expect(orders.slice(0, 4).map(order => order.row().status)).toEqual(['failed', 'failed', 'failed', 'failed']);
    expect(orders[4].row().status).toBe('refunded');
  });
});
