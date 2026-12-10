/** @jest-environment node */
import { jest } from '@jest/globals';
import { makeFakePaymentDb, matches } from '../fixtures/fake-payment-db.mjs';
import { YEONI_BEAUTY_PRODUCT as product } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { Payment, MonthlyCreditLedger, PointHistory } from '../../worker/lib/models.js';
import { toObjectId } from '../../worker/payments/db.js';
import { handlePaymentsContext } from '../../worker/payments/index.js';
import { deriveOrderId } from '../../worker/payments/orders.js';
import { ORDER_POLICY_VERSIONS } from '../../worker/payments/policy-versions.js';
import { signWebhookPayload } from '../../worker/payments/webhook.js';
import { signAuthToken } from '../../worker/lib/auth.js';
import { BeautyOrder, prepareBeautyIntent, assertBeautyCheckout } from '../../worker/yeoni-beauty/billing.js';
import { createBeautyOrderService, processBeautyOrder, recoverBeautyOrders } from '../../worker/yeoni-beauty/work.js';
import { settleBeautyRefund } from '../../worker/yeoni-beauty/refund.js';
import { mockBeautyPlanner } from '../../worker/yeoni-beauty/generation.js';
import { consumeConsultationQueue } from '../../worker/yeongnyangi/queue.js';
import { handleYeoniBeautyRoutes } from '../../worker/routes/yeoni-beauty.js';
import { toLegacyOrderDetail } from '../../worker/payments/compat.js';
import { readRecord } from '../../worker/lib/record-library.js';

const owner = '64b000000000000000000001', other = '64b000000000000000000002';
const secret = 'whsec_dGVzdC1zZWNyZXQtdmFsdWU=';
const settings = { PORTONE_WEBHOOK_SECRET: secret, PORTONE_STORE_ID: 'store-test', PORTONE_CHANNEL_KEY: 'channel-test',
  PORTONE_API_SECRET: 'test-portone', JWT_ACCESS_SECRET: 'sample-integration-secret-only-0123456789' };
const input = { profileId: 'owned-card', goal: 'moisturizing', texturePreference: 'rich',
  fragrancePreference: 'fragrance_free', routineMinutes: 10, budgetKRW: null };
const profile = { userId: toObjectId(owner), profileId: input.profileId,
  birth: { year: 1992, month: 5, day: 17, hour: 12, minute: 30, timeUnknown: false, calType: 'solar' },
  location: { label: '가상 도시', tz: 'Asia/Seoul', lng: 126.978 },
  history: 'PRIVATE_PREVIOUS_CONSULTATION', healthFortune: 'PRIVATE_HEALTH_PROFILE' };

const clone = v => v == null || typeof v !== 'object' || v instanceof Date || v._bsontype === 'ObjectId' ? v
  : Array.isArray(v) ? v.map(clone) : Object.fromEntries(Object.entries(v).map(([k,x]) => [k,clone(x)]));

async function fixture(method = 'single_purchase', originalAmount = product.priceKRW) {
  const db = makeFakePaymentDb({ profileCards: [profile], uniqueKeys: [['_id'], ['merchantUid'], ['provider','eventId'], ['userId','type','sourceId']] });
  const origFind = db.findOne.bind(db), origUpdate = db.findOneAndUpdate.bind(db);
  db.findOne = async (...args) => clone(await origFind(...args));
  db.findOneAndUpdate = async (...args) => clone(await origUpdate(...args));
  let time = new Date();
  const now = () => time;
  const advance = ms => { time = new Date(time.getTime() + ms); };
  const withDb = (_env, _ctx, fn) => fn(db);
  const sent = [];
  const env = { ...settings, YEONGNYANGI_QUEUE: { send: jest.fn(async (body) => { sent.push(body); }) } };
  const deps = { withDb, now, mockPreview: true, planner: jest.fn(mockBeautyPlanner) };
  const { id, quote } = await prepareBeautyIntent(db, owner, input, method, ORDER_POLICY_VERSIONS, now());
  const row = () => db.rows.find(doc => doc.id === id);
  const pgId = await deriveOrderId(owner, id);
  if (method === 'single_purchase') {
    // Fixtures can model an intent and provider order created before the latest price was deployed.
    quote.amount = originalAmount;
    row().purchase.amount = originalAmount;
    const snapshot = await assertBeautyCheckout(db, { userId: owner, requestId: id, product: { priceKRW: originalAmount }, paymentMethod: 'card_general' });
    await db.insertOne(Payment, { _id: toObjectId('64b000000000000000000007'), merchantUid: pgId, requestId: id, userId: toObjectId(owner),
      status: 'pending', orderState: 'PENDING', featureKey: product.key, productId: product.key, paymentMethod: 'card_general',
      paymentType: 'digital_content', paymentAmount: quote.amount, pricingSnapshot: { currency: 'KRW', beauty: snapshot },
      policyVersions: ORDER_POLICY_VERSIONS, createdAt: now() });
  }
  const pg = extra => ({ paymentId: pgId, status: 'paid', amount: quote.amount, currency: 'KRW', pay_method: 'card', ...extra });
  const path = 'https://code-destiny.com/api';
  const http = (op, body = { orderId: id }, uid = owner) => handleYeoniBeautyRoutes(new Request(path + '/yeoni-beauty/' + op,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env,
    { ...deps, authenticate: async () => ({ userId: uid }) });
  async function confirm(extra) {
    const token = await signAuthToken({ _id: owner, email: 'mock@example.invalid', role: 'user' }, env);
    return handlePaymentsContext(new Request(path + '/payments/orders/' + pgId + '/confirm', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}',
    }), env, { withDb, pgDeps: { fetchPayment: async () => pg(extra) } });
  }
  async function webhook(eventId, { invalid = false } = {}) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const body = JSON.stringify({ type: 'Transaction.Paid', data: { paymentId: pgId } });
    const signature = invalid ? 'wrong' : await signWebhookPayload(secret, eventId, timestamp, body);
    return handlePaymentsContext(new Request(path + '/payments/webhook', { method: 'POST', body, headers: {
      'content-type': 'application/json', 'webhook-id': eventId, 'webhook-timestamp': timestamp, 'webhook-signature': 'v1,' + signature,
    } }), env, { withDb, pgDeps: { fetchPayment: async () => pg() } });
  }
  const work = () => processBeautyOrder(env, owner, id, deps);
  return { db, env, deps, owner, id, quote, pgId, now, advance, row, pg, sent, http, confirm, webhook, work };
}

test('duplicate signed webhook and payment return share a purchase, queue and private archive across clients', async () => {
  const f = await fixture();
  expect((await f.webhook('bad', { invalid: true })).status).toBe(401);
  // New sales are open, so a second intent is a separate order and does not disturb the funded one.
  expect((await f.http('prepare', { input, method: 'single_purchase' })).status).toBe(201);
  const returns = await Promise.all([f.confirm(), f.webhook('paid-beauty'), f.webhook('paid-beauty')]);
  expect(returns.every(response => response.ok)).toBe(true);
  expect(f.db.rows.filter(row => row.type === 'service_run')).toHaveLength(1);
  expect(f.sent.length).toBeGreaterThan(0);
  const messages = [f.sent[0], f.sent[0]].map(body => ({ body, ack: jest.fn(), retry: jest.fn() }));
  await consumeConsultationQueue({ messages }, f.env, { service: {}, processBeauty: (env, ownerId, id) => processBeautyOrder(env, ownerId, id, f.deps) });
  expect(messages.every(message => message.ack.mock.calls.length === 1)).toBe(true);
  expect(f.deps.planner).toHaveBeenCalledTimes(1);
  expect(f.row().status).toBe('completed');
  expect(f.row().delivery.firstViewedAt).toBeUndefined();
  expect(JSON.stringify(f.deps.planner.mock.calls)).not.toMatch(/PRIVATE|owned-card|1992|64b000|example/);
  expect(JSON.stringify(f.row())).not.toMatch(/owned-card|PRIVATE|mock@example/);
  const latest = await (await f.http('latest', {})).json();
  expect(latest.orderId).toBe(f.id);
  expect(latest.result).toBeUndefined();
  const owned = await f.http('read');
  expect(owned.headers.get('cache-control')).toBe('private, no-store');
  expect(owned.headers.get('x-robots-tag')).toMatch(/noindex/);
  const payload = await owned.json();
  expect(payload.result.homeCare).toMatchObject({ recommendation: null, alternative: { candidateId: 'basic-homecare' } });
  expect(payload.result.routine.morning).toHaveLength(3);
  expect(payload.result.version).toBe(3);
  expect(payload.result.letter.chapters).toHaveLength(8);
  expect(payload.result.letter.recipes).toHaveLength(2);
  const body = payload.result.letter.chapters.flatMap(chapter => chapter.sections.flatMap(section => section.paragraphs));
  expect(body.join('').length).toBeGreaterThanOrEqual(20000);
  expect(new Set(body).size).toBe(body.length);
  expect(payload.result).toEqual(f.row().result);
  expect(payload.firstViewedAt).toBeTruthy();
  const detail = await readRecord(owner, 'yeoni-beauty', f.id, f.env, {
    getCollection: () => ({ findOne: filter => f.db.rows.find(doc => doc.id === f.id && matches({ ...doc, userId: String(doc.userId) }, filter)) }),
    beautyService: createBeautyOrderService(f.env, f.deps),
  });
  expect(detail.content).toEqual(payload.result);
  expect(f.deps.planner).toHaveBeenCalledTimes(1);
  expect(toLegacyOrderDetail(f.db.rows.find(row => row.merchantUid === f.pgId)).consultationHref).toContain(f.id);
  for (const op of ['status','read','retry','cancel']) expect((await f.http(op, { orderId: f.id }, other)).status).toBe(404);
  expect((await f.http('cancel')).status).toBe(409);
});

test('a previously prepared 20,000 won card order still confirms and opens at its original paid amount', async () => {
  const f = await fixture('single_purchase', 20000);
  expect(f.quote.amount).toBe(20000);
  expect(product.priceKRW).toBe(10000);
  expect((await f.confirm()).ok).toBe(true);
  expect((await f.work()).state).toBe('completed');
  expect(await (await f.http('read')).json()).toMatchObject({ ok: true, state: 'completed', paymentConfirmed: true });
  const underpaid = await fixture('single_purchase', 20000);
  expect(await (await underpaid.confirm({ amount: product.priceKRW })).json()).toMatchObject({ code: 'AMOUNT_MISMATCH' });
  expect(underpaid.deps.planner).not.toHaveBeenCalled();
});

test.each([{ amount: 2 }, { currency: 'USD' }, { status: 'ready' }, { status: 'cancelled' }])(
  'an invalid, unpaid or cancelled PG fact cannot open generation (%j)', async extra => {
    const f = await fixture();
    expect((await f.confirm(extra)).ok).toBe(false);
    expect((await f.work()).state).toBe('awaiting_payment');
    expect(f.deps.planner).not.toHaveBeenCalled();
    expect((await f.http('cancel')).status).toBe(409);
  },
);

test('only the owner can erase a delivered result while keeping the confirmed trade', async () => {
  const f = await fixture();
  await f.confirm();
  expect((await f.http('erase')).status).toBe(409);
  await f.work();
  expect((await f.http('erase', { orderId: f.id }, other)).status).toBe(404);
  const removals = await Promise.all([f.http('erase'), f.http('erase')]);
  expect(removals.every(response => response.ok)).toBe(true);
  expect(f.row()).toMatchObject({ status: 'content_deleted', purchase: f.quote, delivery: { state: 'deleted' } });
  expect(f.row().input).toBeUndefined();
  expect(f.row().result).toBeUndefined();
  expect(f.row().generation.plan).toBeUndefined();
  expect((await (await f.http('read')).json()).result).toBeUndefined();
  expect((await f.work()).state).toBe('content_deleted');
  expect(f.deps.planner).toHaveBeenCalledTimes(1);
  expect((await (await f.http('cancel')).json()).code).toBe('CONTACT_SUPPORT_FOR_DELIVERED_RESULT');
});

test('a lost publish is recovered; malformed response, timeout, user retry and duplicate work share two attempts', async () => {
  const f = await fixture();
  f.env.YEONGNYANGI_QUEUE.send.mockRejectedValue(new Error('QUEUE_UNAVAILABLE'));
  f.deps.planner.mockRejectedValueOnce(new Error('TIMEOUT')).mockResolvedValueOnce('{"lead":"피부염 진단 및 레몬 팩 배합"}');
  expect((await f.confirm()).ok).toBe(true);
  expect(f.row().status).toBe('awaiting_payment');
  await recoverBeautyOrders(f.env, f.deps);
  expect(f.row().generation.attempts).toBe(1);
  expect((await f.http('retry')).ok).toBe(true);
  expect((await f.work()).state).toBe('queued');
  f.advance(61_000);
  await Promise.all([recoverBeautyOrders(f.env, f.deps), f.http('retry'), f.work()]);
  expect(f.row().status).toBe('failed');
  expect(f.row().result).toBeUndefined();
  expect(f.deps.planner).toHaveBeenCalledTimes(2);
  expect((await f.http('prepare', { input: { ...input, photo: 'private' }, method: 'single_purchase' })).status).toBe(400);
  expect(() => JSON.stringify(f.row())).not.toThrow();
});

test('a card order that ends failed is refunded to the original charge through the owner cancel path', async () => {
  const f = await fixture();
  f.deps.planner.mockResolvedValue('{"lead":"invalid"}');
  expect((await f.confirm()).ok).toBe(true);
  expect((await f.work()).state).toBe('queued');
  f.advance(61_000);
  expect((await f.work()).state).toBe('failed');
  expect(f.row().status).toBe('failed');
  // Retry cannot run a third attempt or create a new debit; the panel therefore hides it in this state.
  const sentBefore = f.env.YEONGNYANGI_QUEUE.send.mock.calls.length;
  expect(await (await f.http('retry')).json()).toMatchObject({ ok: true, state: 'failed', paymentConfirmed: true });
  expect(f.env.YEONGNYANGI_QUEUE.send.mock.calls.length).toBe(sentBefore);
  expect((await f.http('cancel', { orderId: f.id }, '64b000000000000000000009')).status).toBe(404);
  expect(await (await f.http('cancel')).json()).toMatchObject({ ok: true, state: 'refund_pending', cancel: 'accepted' });
  let cancelled = false;
  const pg = () => f.pg(cancelled ? { status: 'cancelled', rawV2: { currency: 'KRW', status: 'CANCELLED', amount: { total: f.quote.amount, cancelled: f.quote.amount } } } : {});
  const cancelPayment = jest.fn(async () => { cancelled = true; });
  const fetchPayment = jest.fn(async () => pg());
  await recoverBeautyOrders(f.env, { ...f.deps, fetchPayment, cancelPayment });
  expect(cancelPayment).toHaveBeenCalledTimes(1);
  // The PG payment reference (PortOne V2 paymentId = merchantUid) and the paid amount travel with the cancel request.
  const [, request] = cancelPayment.mock.calls[0];
  expect(request).toMatchObject({ merchantUid: f.pgId, checksum: f.quote.amount, idempotencyKey: 'beauty-refund:' + f.id });
  expect([undefined, f.pgId]).toContain(request.impUid);
  expect(fetchPayment.mock.calls.every(([, id]) => id === f.pgId)).toBe(true);
  expect(f.row()).toMatchObject({ status: 'refunded', cancellation: { refund: { state: 'completed', method: 'single_purchase', amount: f.quote.amount } } });
  expect(f.db.rows.find(doc => doc.merchantUid === f.pgId).status).toBe('refunded');
  expect(await (await f.http('status')).json()).toMatchObject({ state: 'refunded' });
});

test('a storage error can recover on lease expiry and a persisted valid result is sealed without regeneration', async () => {
  const f = await fixture();
  await f.confirm();
  const update = f.db.updateOne.bind(f.db);
  let fail = true;
  f.db.updateOne = async (model, filter, change) => {
    if (fail && model === BeautyOrder && change.$set?.status === 'completed') { fail = false; throw new Error('DB_WRITE_TIMEOUT'); }
    return update(model, filter, change);
  };
  await expect(f.work()).rejects.toThrow('DB_WRITE_TIMEOUT');
  expect(f.row().result).toBeUndefined();
  f.advance(91_000);
  expect((await f.work()).state).toBe('completed');
  const result = clone(f.row().result);
  Object.assign(f.row(), { status: 'queued', delivery: undefined });
  f.row().generation.nextAt = f.now();
  expect((await f.work()).state).toBe('completed');
  expect(f.row().result).toEqual(result);
  expect(f.deps.planner).toHaveBeenCalledTimes(2);
});

test('cancellation fences a running generation; uncertain and duplicate cash refund reconcile one PG cancellation', async () => {
  const f = await fixture();
  await f.confirm();
  let unblock, started;
  const entered = new Promise(resolve => { started = resolve; });
  f.deps.planner.mockImplementation(async args => {
    await new Promise(resolve => { unblock = resolve; started(); });
    return mockBeautyPlanner(args);
  });
  const work = f.work();
  await entered;
  const cancels = await Promise.all([f.http('cancel'), f.http('cancel')]);
  expect(cancels.every(r => r.ok)).toBe(true);
  unblock();
  expect((await work).state).toBe('contended');
  expect(f.row().input).toBeUndefined();
  const pendingAt = f.row().cancellation.requestedAt;
  let cancelled = false;
  const pg = () => f.pg(cancelled ? { status: 'cancelled', rawV2: { currency: 'KRW', status: 'CANCELLED', amount: { total: f.quote.amount, cancelled: f.quote.amount } } } : {});
  const cancelPayment = jest.fn(async () => { cancelled = true; throw new Error('LOST_CANCEL_RESPONSE'); });
  const deps = { ...f.deps, fetchPayment: async () => pg(), cancelPayment };
  expect(await settleBeautyRefund(f.env, f.row(), deps)).toBe(false);
  expect(f.row().status).toBe('refund_pending');
  f.advance(180_000);
  await Promise.all([settleBeautyRefund(f.env, f.row(), deps), settleBeautyRefund(f.env, f.row(), deps)]);
  expect(cancelPayment).toHaveBeenCalledTimes(1);
  expect(f.row().status).toBe('refunded');
  expect(f.row().cancellation.requestedAt).toEqual(pendingAt);
  expect((await (await f.http('read')).json()).result).toBeUndefined();
});

test.each(['membership_pass','moonlight_stone'])('settles only the original %s debit once after a lost final state write', async method => {
  const f = await fixture(method);
  const ledgerId = toObjectId('64b000000000000000000011');
  const cost = method === 'membership_pass' ? f.quote.passCost : f.quote.monthlyCost;
  const cycle = new Date(Date.now() + 86_400_000).toISOString();
  const subscriber = { _id: toObjectId(owner), points: 0, profileSubscription: {
    premiumUseCycleKey: cycle, monthlySpendCoin: cost + 100, membershipCreditBalance: 0, membershipCreditUsed: cost,
    membershipCreditLots: [], recentConsumeRequestIds: [],
  } };
  f.db.rows.push(subscriber);
  f.deps.findPass = async () => ({ _id: ledgerId, kind: 'deduct', delta: 0,
    metadata: { accessMethod: 'FAMILY', passCycleKey: cycle, coinCost: cost } });
  f.deps.findMonthly = async () => ({ ledgerId: String(ledgerId), sourceId: f.id, amount: cost });
  const ledger = method === 'membership_pass'
    ? { _id: ledgerId, userId: toObjectId(owner), kind: 'deduct', featureKey: product.key,
      metadata: { requestId: f.id, accessMethod: 'FAMILY', passCycleKey: cycle, coinCost: cost } }
    : { _id: ledgerId, userId: toObjectId(owner), type: 'MONTHLY_CREDIT_SPEND', serviceKey: product.key,
      sourceId: f.id, amount: cost, settledAt: f.now() };
  await f.db.insertOne(method === 'membership_pass' ? PointHistory : MonthlyCreditLedger, ledger);
  expect((await f.http('cancel')).ok).toBe(true);
  const patch = f.db.updateOne.bind(f.db);
  let fail = true;
  f.db.updateOne = async (model, filter, change) => {
    if (fail && model === BeautyOrder && change.$set?.status === 'refunded') { fail = false; throw new Error('LOST_SET_STATE'); }
    return patch(model, filter, change);
  };
  await settleBeautyRefund(f.env, f.row(), f.deps);
  f.advance(180_000);
  await Promise.all([settleBeautyRefund(f.env, f.row(), f.deps), settleBeautyRefund(f.env, f.row(), f.deps)]);
  expect(f.row().cancellation.refund).toMatchObject({ state: 'completed', method, amount: cost });
  const debited = f.db.rows.find(doc => doc._id === ledgerId);
  expect(debited.metadata.refundedForServiceExecution).toBe(true);
  if (method === 'membership_pass') {
    expect(subscriber.profileSubscription.monthlySpendCoin).toBe(100);
    expect(f.db.rows.filter(doc => doc.metadata?.passQuotaRefund)).toHaveLength(1);
  } else {
    expect(subscriber.profileSubscription.membershipCreditBalance).toBe(cost);
    expect(f.db.rows.filter(doc => doc.type === 'MONTHLY_CREDIT_GRANT')).toHaveLength(1);
  }
});

test('funded aura edition delivers a ten-chapter verified record without sending birth data to a provider', async () => {
  const f = await fixture();
  await f.confirm();
  const deps = {...f.deps, mockPreview:false};
  await processBeautyOrder(f.env, f.owner, f.id, deps);
  const order = f.row();
  expect(order.status).toBe('completed');
  expect(order.result.version).toBe(4);
  expect(order.result.contentVersion).toBe('yeoni-aura-v5');
  expect(order.result.letter.chapters.map(chapter => chapter.id)).toEqual(['letter','elements','theme','makeup','mood','stars','presence','styling','handmade','journal']);
  // A rich texture preference leads with the body bar; both water-free formulations stay in the record.
  expect(order.result.letter.recipes.map(recipe => recipe.id)).toEqual(['cocoa-body-bar','beeswax-lip-balm']);
  expect(order.result.letter.recipes.every(recipe => !/모의 결과/.test(recipe.review))).toBe(true);
  expect(order.result.letter.chapters.find(chapter=>chapter.id==='elements').sections[0].paragraphs[0]).toContain('아홉 칸');
  expect(order.input.aura.stars.length).toBeGreaterThan(0);
  expect(deps.planner).not.toHaveBeenCalled();
  const result = await (await f.http('read', {orderId:f.id})).json();
  expect(result.result).toEqual(order.result);
});
