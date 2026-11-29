/** @jest-environment node */
import { jest } from '@jest/globals';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';
import { CURRENT_PASS_POLICY_VERSION } from '../../lib/payment/pass-policy.js';

let actual, createPayableOrder, toObjectId, resolveProduct, prepareBeautyIntent, ORDER_POLICY_VERSIONS, handleYeoniBeautyRoutes;
beforeAll(async () => {
  actual = await import('../../lib/lifestyle/yeoni-beauty-contract.mjs');
  jest.unstable_mockModule('../../lib/lifestyle/yeoni-beauty-contract.mjs', () => ({
    ...actual, YEONI_BEAUTY_PRODUCT: { ...actual.YEONI_BEAUTY_PRODUCT, newSalesEnabled: true, externalAiEnabled: true },
  }));
  ({ createPayableOrder } = await import('../../worker/payments/orders.js'));
  ({ toObjectId } = await import('../../worker/payments/db.js'));
  ({ resolveProduct } = await import('../../worker/payments/catalog.js'));
  ({ prepareBeautyIntent } = await import('../../worker/yeoni-beauty/billing.js'));
  ({ ORDER_POLICY_VERSIONS } = await import('../../worker/payments/policy-versions.js'));
  ({ handleYeoniBeautyRoutes } = await import('../../worker/routes/yeoni-beauty.js'));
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
  expect(orders[0]).toMatchObject({ paymentAmount: 20000, pricingSnapshot: { currency: 'KRW', beauty: first.quote, returnPath: '/yeoni-beauty/' }, policyVersions: ORDER_POLICY_VERSIONS });
  expect(JSON.stringify(orders[0])).not.toMatch(/untrusted|sample-private|1992/);
  await expect(createPayableOrder(db, { ...base, product: { ...product, priceKRW: 1 } })).rejects.toMatchObject({ code: 'ORDER_NOT_CONFIRMABLE' });
  await expect(createPayableOrder(db, { ...base, paymentMethod: 'paypal' })).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
  await expect(createPayableOrder(db, { ...base, env: { PAYMENT_SALE_PAUSED_FEATURE_KEYS: product.featureKey } })).rejects.toMatchObject({ code: 'PRODUCT_SALE_PAUSED' });
  const next = await request();
  expect((await createPayableOrder(db, { ...base, requestId: next.id })).merchantUid).not.toBe(orders[0].merchantUid);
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
