/** @jest-environment node */
import { jest } from '@jest/globals';
import { makeFakePaymentDb, matches } from '../fixtures/fake-payment-db.mjs';
import { CURRENT_PASS_POLICY_VERSION } from '../../lib/payment/pass-policy.js';

const buyer = '64b000000000000000000001';
const other = '64b000000000000000000002';
const profileId = 'qa-private-profile';
const approved = { policyVersion: 'qa-only-v1', processorNoticeVersion: 'qa-only-processor-v1',
  deliveryRule: 'payment-day-asia-seoul-v1', retention: 'service_lifetime', methods: ['single_purchase', 'membership_pass', 'moonlight_stone'] };
let actual, createPayableOrder, toObjectId, resolveProduct, prepareBeautyIntent, ORDER_POLICY_VERSIONS, handleYeoniBeautyRoutes;
let handlePaymentsContext, readRecord, consumeConsultationQueue, createBeautyOrderService, processBeautyOrder, settleBeautyRefund, mockBeautyPlanner;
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
    ...auth, resolvePaidRouteAuth: async () => ({ userId: buyer }),
    peekAccessTokenUserId: async () => buyer,
  }));
  ({ createPayableOrder } = await import('../../worker/payments/orders.js'));
  ({ toObjectId } = await import('../../worker/payments/db.js'));
  ({ resolveProduct } = await import('../../worker/payments/catalog.js'));
  ({ prepareBeautyIntent } = await import('../../worker/yeoni-beauty/billing.js'));
  ({ ORDER_POLICY_VERSIONS } = await import('../../worker/payments/policy-versions.js'));
  ({ handleYeoniBeautyRoutes } = await import('../../worker/routes/yeoni-beauty.js'));
  ({ handlePaymentsContext } = await import('../../worker/payments/index.js'));
  ({ readRecord } = await import('../../worker/lib/record-library.js'));
  ({ consumeConsultationQueue } = await import('../../worker/yeongnyangi/queue.js'));
  ({ createBeautyOrderService, processBeautyOrder } = await import('../../worker/yeoni-beauty/work.js'));
  ({ settleBeautyRefund } = await import('../../worker/yeoni-beauty/refund.js'));
  ({ mockBeautyPlanner } = await import('../../worker/yeoni-beauty/generation.js'));
});

test('common checkout pins the server quote and deduplicates only the same intent', async () => {
  const owner = '64b000000000000000000001';
  const profileId = 'sample-private-card';
  const db = makeFakePaymentDb({ uniqueKeys: [['_id'], ['merchantUid'], ['userId','paymentType','idempotencyKey']],
    profileCards: [{ userId: toObjectId(owner), profileId, name: 'sample private name',
      birth: { year: 1992, month: 5, day: 17, hour: 12, minute: 30, timeUnknown: false, calType: 'solar' },
      location: { label: 'sample private city', tz: 'Asia/Seoul', lng: 126.978 } }] });
  const product = resolveProduct({ featureKey: actual.YEONI_BEAUTY_PRODUCT.key });
  const request = async (user = owner) => prepareBeautyIntent(db, user, { profileId }, 'single_purchase', ORDER_POLICY_VERSIONS);
  await expect(request('64b000000000000000000002')).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  await expect(prepareBeautyIntent(db, owner, { profileId, disease: 'private input' }, 'single_purchase', ORDER_POLICY_VERSIONS))
    .rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  const first = await request();
  const base = { userId: owner, product, requestId: first.id, paymentMethod: 'card_general', idempotencyKey: 'untrusted-client-key',
    profileId, contentKey: 'untrusted-content', returnPath: '/untrusted/' };
  const orders = await Promise.all([createPayableOrder(db, base), createPayableOrder(db, { ...base, idempotencyKey: 'other-key' })]);
  expect(orders[0].merchantUid).toBe(orders[1].merchantUid);
  expect(orders[0]).toMatchObject({ paymentAmount: 10000, pricingSnapshot: { currency: 'KRW', beauty: first.quote, returnPath: '/yeoni-beauty/?orderId=' + first.id }, policyVersions: ORDER_POLICY_VERSIONS });
  expect(first.quote).toMatchObject({ version: approved.policyVersion, processorNoticeVersion: approved.processorNoticeVersion,
    deliveryRule: approved.deliveryRule, providedWithinMinutes: null, retention: approved.retention, contentRetentionDays: null });
  expect(JSON.stringify(orders[0])).not.toMatch(/untrusted|sample-private|1992/);
  await expect(createPayableOrder(db, { ...base, product: { ...product, priceKRW: 1 } })).rejects.toMatchObject({ code: 'ORDER_NOT_CONFIRMABLE' });
  await expect(createPayableOrder(db, { ...base, paymentMethod: 'paypal' })).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  for (const paymentMethod of ['kakaopay', 'transfer', 'gift_cultureland', 'gift_booknlife', 'gift_smart_munsang']) {
    const intent = await request();
    const input = { ...base, requestId: intent.id, paymentMethod };
    const order = await createPayableOrder(db, input);
    expect(order).toMatchObject({ paymentMethod, paymentAmount: 10000, requestId: intent.id });
    expect((await createPayableOrder(db, input)).merchantUid).toBe(order.merchantUid);
    await expect(createPayableOrder(db, { ...input, paymentMethod: 'card_general' })).rejects.toMatchObject({ code: 'IDEMPOTENCY_CONFLICT' });
  }
  await expect(createPayableOrder(db, { ...base, paymentMethod: 'mobile' })).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  await expect(createPayableOrder(db, { ...base, env: { PAYMENT_SALE_PAUSED_FEATURE_KEYS: product.featureKey } })).rejects.toMatchObject({ code: 'PRODUCT_SALE_PAUSED' });
  const next = await request();
  expect((await createPayableOrder(db, { ...base, requestId: next.id })).merchantUid).not.toBe(orders[0].merchantUid);
  const stale = await request();
  db.rows.find(row => row.id === stale.id).purchase.providedWithinMinutes += 1;
  await expect(createPayableOrder(db, { ...base, requestId: stale.id })).rejects.toMatchObject({ code: 'ORDER_NOT_CONFIRMABLE' });
});

test('isolated purchase through common HTTP approval, queue, private library and pre-delivery cancellation', async () => {
  const profile = { _id: 'qa-profile', userId: toObjectId(buyer), profileId,
    birth: { year: 1992, month: 5, day: 17, hour: 12, minute: 30, timeUnknown: false, calType: 'solar' },
    location: { label: '가상 도시', tz: 'Asia/Seoul', lng: 126.978 }, healthFortune: 'QA_PRIVATE_TEXT' };
  const db = makeFakePaymentDb({ uniqueKeys: [['_id'], ['merchantUid'], ['userId','paymentType','idempotencyKey']] });
  db.rows.push(profile, { _id: toObjectId(buyer), name: '가상 구매자', email: 'qa@example.invalid' });
  const messages = [];
  const env = { PORTONE_STORE_ID: 'store-fixture', PORTONE_CHANNEL_KEY: 'channel-fixture', PORTONE_API_SECRET: 'unused-fixture',
    YEONGNYANGI_QUEUE: { send: async body => { messages.push({ body, ack: jest.fn(), retry: jest.fn() }); } } };
  const withDb = (_env, _ctx, fn) => fn(db);
  const deps = { withDb, mockPreview: true, planner: jest.fn(mockBeautyPlanner) };
  const request = (path, body) => new Request('http://127.0.0.1/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const beauty = (op, body, userId = buyer) => handleYeoniBeautyRoutes(request('yeoni-beauty/' + op, body), env,
    { ...deps, authenticate: async () => ({ userId }) });
  const approvals = new Map();
  const fetchPayment = jest.fn(async (_env, id) => {
    if (!approvals.has(id)) throw new Error('UNEXPECTED_PAYMENT_LOOKUP');
    return approvals.get(id);
  });
  const payment = (op, body) => handlePaymentsContext(request('payments/' + op, body), env, { withDb, pgDeps: { fetchPayment } });
  expect(await (await beauty('profiles', {})).json()).toEqual({ ok: true, profiles: [{ profileId }] });
  expect(await (await beauty('profiles', {}, other)).json()).toEqual({ ok: true, profiles: [] });
  const drain = () => consumeConsultationQueue({ messages: messages.splice(0) }, env,
    { service: {}, processBeauty: (settings, owner, id) => processBeautyOrder(settings, owner, id, deps) });
  const prepareAndApprove = async () => {
    const response = await beauty('prepare', { input: { profileId, goal: 'moisturizing', routineMinutes: 3 }, method: 'single_purchase' });
    expect(response.status).toBe(201);
    const { id, quote } = await response.json();
    const pending = await payment('prepare', { featureKey: actual.YEONI_BEAUTY_PRODUCT.key, requestId: id,
      paymentAmount: quote.amount, paymentMethod: 'card_general' });
    const data = await pending.json();
    expect(data).toMatchObject({ order: { idempotencyKey: id, paymentAmount: actual.YEONI_BEAUTY_PRODUCT.priceKRW } });
    const pgId = data.order.merchantUid;
    approvals.set(pgId, { paymentId: pgId, status: 'paid', amount: quote.amount, currency: 'KRW',
      pay_method: 'card', paid_at: Math.floor(Date.now() / 1000) });
    expect(await (await payment('orders/' + pgId + '/confirm', {})).json()).toMatchObject({ ok: true, entitlementStatus: 'granted' });
    return { orderId: id, pgId, amount: quote.amount };
  };
  const completed = await prepareAndApprove();
  await drain();
  const ownedBody = { orderId: completed.orderId };
  const read = await beauty('read', ownedBody);
  expect(read.headers.get('cache-control')).toBe('private, no-store');
  const saved = await read.json();
  expect(saved).toMatchObject({ ok: true, state: 'completed', paymentConfirmed: true });
  const metadata = db.rows.find(row => row.id === completed.orderId);
  expect(metadata.delivery.availableAt.getTime()).toBeGreaterThanOrEqual(metadata.payment.confirmedAt.getTime());
  expect(metadata.payment.confirmedAt).toEqual(new Date(approvals.get(completed.pgId).paid_at * 1000));
  expect(JSON.stringify(deps.planner.mock.calls)).not.toMatch(/1992|qa-private-profile|QA_PRIVATE_TEXT|qa@example/);
  const archive = await readRecord(buyer, 'yeoni-beauty', completed.orderId, env, {
    getCollection: () => ({ findOne: filter => matches({ ...metadata, userId: buyer }, filter) ? metadata : null }),
    beautyService: createBeautyOrderService(env, deps),
  });
  expect(archive.content).toEqual(saved.result);
  expect((await beauty('read', ownedBody, other)).status).toBe(404);

  const cancelled = await prepareAndApprove();
  env.PAYMENT_SALE_PAUSED_FEATURE_KEYS = actual.YEONI_BEAUTY_PRODUCT.key;
  expect((await beauty('prepare', { input: { profileId }, method: 'single_purchase' })).status).toBe(409);
  const cancelledBody = { orderId: cancelled.orderId };
  expect((await beauty('cancel', cancelledBody, other)).status).toBe(404);
  expect(await (await beauty('cancel', cancelledBody)).json()).toMatchObject({ state: 'refund_pending' });
  await drain();
  const cancelledOrder = db.rows.find(row => row.id === cancelled.orderId);
  const cancelPayment = jest.fn(async () => {
    approvals.set(cancelled.pgId, { ...approvals.get(cancelled.pgId), status: 'cancelled',
      rawV2: { currency: 'KRW', status: 'CANCELLED', amount: { total: cancelled.amount, cancelled: cancelled.amount } } });
  });
  const refund = { ...deps, fetchPayment, cancelPayment };
  await settleBeautyRefund(env, cancelledOrder, refund);
  await settleBeautyRefund(env, cancelledOrder, refund);
  expect(cancelPayment).toHaveBeenCalledTimes(1);
  expect(await (await beauty('read', cancelledBody)).json()).toMatchObject({ state: 'refunded' });
  expect(cancelledOrder.result).toBeUndefined();
  expect((await (await beauty('read', ownedBody)).json()).result).toEqual(saved.result);
  expect(deps.planner).toHaveBeenCalledTimes(1);
  console.info('[yeoni-beauty-qa] synthetic approval to available (ms)', metadata.delivery.availableAt - metadata.payment.confirmedAt);
});

test.each(['membership_pass', 'moonlight_stone'])('creates one original %s debit and cancellation cannot rearm it', async method => {
  const buyer = '64b000000000000000000001';
  const profileId = 'sample-private-card';
  const db = makeFakePaymentDb({ uniqueKeys: [['_id'], ['userId','type','sourceId']],
    profileCards: [{ userId: toObjectId(buyer), profileId,
      birth: { year: 1992, month: 5, day: 17, hour: 12, minute: 30, timeUnknown: false, calType: 'solar' },
      location: { label: 'sample private city', tz: 'Asia/Seoul', lng: 126.978 } }] });
  const product = resolveProduct({ featureKey: actual.YEONI_BEAUTY_PRODUCT.key });
  const balance = product.monthlyCost * 2;
  const expiresAt = new Date(Date.now() + 86_400_000);
  const subscription = { tier: 'family', passTier: 'family', isActive: true, expiresAt, passPolicyVersion: CURRENT_PASS_POLICY_VERSION,
    premiumUseCycleKey: expiresAt.toISOString(), monthlySpendCoin: 0, membershipCreditLotsVersion: 0,
    membershipCreditBalance: balance, membershipCreditUsed: 0,
    membershipCreditLots: [{ lotId: 'sample-credit', amount: balance, remaining: balance, grantedAt: new Date(), expiresAt }] };
  db.rows.push({ _id: toObjectId(buyer), profileSubscription: subscription, recentConsumeRequestIds: [] });
  const env = { YEONGNYANGI_QUEUE: { send: jest.fn(async () => {}) } };
  const call = (op, body, userId = buyer) => handleYeoniBeautyRoutes(new Request('https://code-destiny.com/api/yeoni-beauty/' + op,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env,
  { withDb: (_env, _ctx, fn) => fn(db), authenticate: async () => ({ userId }) });
  const prepared = await call('prepare', { method, input: { profileId, allergies: 'PRIVATE' } });
  expect(prepared.status).toBe(400);
  const { id } = await (await call('prepare', { method, input: { profileId } })).json();
  const order = { orderId: id };
  expect((await call('fund', order, '64b000000000000000000002')).status).toBe(404);
  const results = await Promise.all([call('fund', order), call('fund', order)]);
  expect(results.some(result => result.ok)).toBe(true);
  expect(await (await call('status', order)).json()).toMatchObject({ state: 'queued', paymentConfirmed: true });
  expect((await call('cancel', order)).ok).toBe(true);
  expect(await (await call('fund', order)).json()).toMatchObject({ state: 'refund_pending' });
  expect(db.rows.filter(row => row.sourceId === id || row.metadata?.requestId === id)).toHaveLength(1);
  const state = db.rows.find(row => String(row._id) === buyer).profileSubscription;
  expect(state.monthlySpendCoin).toBe(method === 'membership_pass' ? product.priceCoins : 0);
  expect(state.membershipCreditBalance).toBe(method === 'moonlight_stone' ? balance - product.monthlyCost : balance);
});
