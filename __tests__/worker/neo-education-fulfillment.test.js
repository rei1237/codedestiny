/** @jest-environment node */
import { jest } from '@jest/globals';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';

// Only the TS engine/provider boundary is replaced. Order/PG/ledger/queue/CAS logic below is real.
jest.unstable_mockModule('../../worker/neo-education/context.ts', () => ({ buildNeoEducationContext: () => { throw new Error('USE_EXPLICIT_SNAPSHOT'); } }));
jest.unstable_mockModule('../../worker/neo-education/generation.ts', () => ({
  generateNeoEducationReport: async () => { throw new Error('USE_EXPLICIT_MOCK_PROVIDER'); },
  isSavedNeoEducationReport: () => false,
  sealNeoEducationReport: report => ({ version: 'fixture-seal', digest: JSON.stringify(report) }),
}));












let  Payment, MonthlyCreditLedger, PointHistory ;
let  toObjectId ;
let  deriveOrderId ;
let  grantPurchaseEntitlement ;
let  ORDER_POLICY_VERSIONS ;
let  handlePaymentsContext ;
let  signWebhookPayload ;
let  signAuthToken ;
let  NeoEducationOrder, neoEducationIdentity, readNeoEducationDirectProof, prepareNeoEducationIntent, assertNeoEducationCheckout ;
let  createNeoEducationOrderService, processNeoEducationOrder, recoverNeoEducationOrders, enqueueNeoEducationPayment,
  stopNeoEducationSubjectOrders, neoEducationFulfillmentMetrics ;
let  settleNeoEducationRefund ;
let handleNeoEducationRoutes, readNeoEducationOperations;
beforeAll(async () => {
({ readNeoEducationOperations } = await import('../../worker/neo-education/operations.js'));
({ Payment, MonthlyCreditLedger, PointHistory } = await import('../../worker/lib/models.js'));
({ toObjectId } = await import('../../worker/payments/db.js'));
({ deriveOrderId } = await import('../../worker/payments/orders.js'));
({ grantPurchaseEntitlement } = await import('../../worker/payments/executions.js'));
({ ORDER_POLICY_VERSIONS } = await import('../../worker/payments/policy-versions.js'));
({ handlePaymentsContext } = await import('../../worker/payments/index.js'));
({ signWebhookPayload } = await import('../../worker/payments/webhook.js'));
({ signAuthToken } = await import('../../worker/lib/auth.js'));
({ NeoEducationOrder, neoEducationIdentity, readNeoEducationDirectProof, prepareNeoEducationIntent, assertNeoEducationCheckout } = await import('../../worker/neo-education/billing.js'));
({ createNeoEducationOrderService, processNeoEducationOrder, recoverNeoEducationOrders, enqueueNeoEducationPayment,
  stopNeoEducationSubjectOrders, neoEducationFulfillmentMetrics } = await import('../../worker/neo-education/work.js'));
({ settleNeoEducationRefund } = await import('../../worker/neo-education/refund.js'));
({ handleNeoEducationRoutes } = await import('../../worker/neo-education/routes.js'));
});
const key = 'neo-education-career', owner = '64b000000000000000000001', other = '64b000000000000000000002';
const secret = 'whsec_dGVzdC1zZWNyZXQtdmFsdWU=';
const clone = value => value == null || typeof value !== 'object' || value instanceof Date || value._bsontype === 'ObjectId' ? value
  : Array.isArray(value) ? value.map(clone) : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clone(v)]));

async function fixture(method = 'single_purchase', { ageBand, paymentMethod = 'card_general' } = {}) {
  const db = makeFakePaymentDb({ uniqueKeys: [['_id'], ['merchantUid'], ['provider', 'eventId'], ['userId', 'type', 'sourceId']] });
  for (const name of ['findOne', 'findOneAndUpdate']) {
    const read = db[name].bind(db); db[name] = async (...args) => clone(await read(...args));
  }
  let time = new Date(), consent = true;
  const now = () => time, advance = ms => { time = new Date(time.getTime() + ms); };
  const id = 'ne-' + crypto.randomUUID().replaceAll('-', ''), pgId = await deriveOrderId(owner, id);
  const quote = { deliveryRule: 'payment-day-asia-seoul-v1', label: '네오의 별빛 진로 지도', currency: 'KRW', amount: 30000, discount: 0, method,
    version: 'neo-education-operations-v1', inputVersion: 1, productVersion: 1,
    bindingDigest: 'a'.repeat(64), policyVersions: ORDER_POLICY_VERSIONS, passCost: 300, monthlyCost: 180 };
  await db.insertOne(NeoEducationOrder, { ...neoEducationIdentity(owner, id), id, featureKey: key, status: 'awaiting_payment',
    purchase: quote, subject: { subjectId: 'child-a', profileId: 'profile-a', nickname: '별이', ...(ageBand ? { ageBand } : {}) },
    consent: { receiptId: 'receipt-a', revision: 1 }, input: { snapshot: { server: true }, intake: { schoolStage: 'middle' } },
    createdAt: now(), updatedAt: now() });
  const env = { PORTONE_WEBHOOK_SECRET: secret, PORTONE_STORE_ID: 'store-test', PORTONE_CHANNEL_KEY: 'channel-test',
    PORTONE_API_SECRET: 'test-portone', JWT_ACCESS_SECRET: 'sample-integration-secret-only-0123456789',
    YEONGNYANGI_QUEUE: { send: jest.fn(async () => {}) }, GGUL_DELIVERY_QUEUE: { send: jest.fn(async () => {}) } };
  const deps = { now, withDb: (_env, _ctx, task) => task(db), assertConsent: jest.fn(async () => ({ ok: consent })),
    isSavedReport: result => result?.verified === true,
    generate: jest.fn(async (_env, _input, { onStage }) => { await onStage('generating'); await onStage('validating');
      return { report: { verified: true, content: '보관된 원문' }, generation: { provider: 'mock', model: 'mock' } }; }) };
  if (method === 'single_purchase') await db.insertOne(Payment, { _id: toObjectId('64b000000000000000000007'), merchantUid: pgId,
    requestId: id, userId: toObjectId(owner), status: 'pending', orderState: 'PENDING', featureKey: key, productId: key,
    paymentMethod, paymentType: 'digital_content', paymentAmount: quote.amount,
    pricingSnapshot: { currency: 'KRW', neoEducation: quote }, policyVersions: ORDER_POLICY_VERSIONS, createdAt: now() });
  const row = () => db.rows.find(r => r.id === id), payment = () => db.rows.find(r => r.merchantUid === pgId);
  const pg = extra => ({ paymentId: pgId, status: 'paid', amount: quote.amount, currency: 'KRW', pay_method: 'card', ...extra });
  async function paid() {
    await db.updateOne(Payment, { merchantUid: pgId }, { $set: { status: 'paid', orderState: 'PAID', 'metadata.purchaseGrantVersion': 1 } });
    await grantPurchaseEntitlement(db, payment(), { featureKey: key, productId: key }, now());
  }
  const http = (op, body = { orderId: id }, uid = owner) => handleNeoEducationRoutes(new Request(`https://code-destiny.com/api/neo-education/${op}`,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env,
  { ...deps, authenticate: async () => ({ userId: uid }) });
  async function confirm(extra) {
    const token = await signAuthToken({ _id: owner, email: 'mock@example.invalid', role: 'user' }, env);
    return handlePaymentsContext(new Request(`https://code-destiny.com/api/payments/orders/${pgId}/confirm`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}',
    }), env, { withDb: deps.withDb, pgDeps: { fetchPayment: async () => pg(extra) } });
  }
  async function webhook(eventId) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const body = JSON.stringify({ type: 'Transaction.Paid', data: { paymentId: pgId } });
    const signature = await signWebhookPayload(secret, eventId, timestamp, body);
    return handlePaymentsContext(new Request('https://code-destiny.com/api/payments/webhook', { method: 'POST', body, headers: {
      'content-type': 'application/json', 'webhook-id': eventId, 'webhook-timestamp': timestamp, 'webhook-signature': 'v1,' + signature,
    } }), env, { withDb: deps.withDb, pgDeps: { fetchPayment: async () => pg() } });
  }
  return { db, env, deps, now, advance, id, pgId, quote, row, payment, pg, paid, http, confirm, webhook,
    revoke: () => { consent = false; }, work: () => processNeoEducationOrder(env, owner, id, deps) };
}

test('normal mock PG confirm and duplicate signed webhook grant one immutable order; queue/read survive browser closure and sale-off', async () => {
  const f = await fixture();
  f.deps.canStartPurchase = () => false; // sale-off: existing orders keep working
  expect((await f.http('prepare', { input: {}, method: 'single_purchase' })).status).toBe(409);
  const returns = await Promise.all([f.confirm(), f.webhook('neo-paid'), f.webhook('neo-paid')]);
  expect(returns.every(r => r.ok)).toBe(true);
  expect(f.db.rows.filter(r => r.type === 'service_run')).toHaveLength(1);
  expect(f.env.YEONGNYANGI_QUEUE.send).toHaveBeenCalledWith({ neoEducationRequestId: f.id, userId: owner }, { delaySeconds: 0 });
  expect(f.env.GGUL_DELIVERY_QUEUE.send).not.toHaveBeenCalled();
  await Promise.all([f.work(), f.work()]);
  expect(f.deps.generate).toHaveBeenCalledTimes(1);
  expect(f.row().status).toBe('completed');
  expect(f.row().generation.savedAt).toBeTruthy();
  expect(f.row().delivery.availableAt).toBeTruthy();
  expect(f.row().delivery.firstViewedAt).toBeUndefined();
  const response = await f.http('read'), data = await response.json();
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  expect(data.result.content).toBe('보관된 원문');
  expect(data.firstViewedAt).toBeTruthy();
  expect(data.deliveryDueAt).toMatch(/T14:59:59.999Z$/);
  expect((await (await f.http('read')).json()).result).toEqual(data.result);
  expect((await (await f.http('latest', {})).json()).orderId).toBe(f.id);
  expect(f.deps.generate).toHaveBeenCalledTimes(1);
  for (const op of ['status', 'read', 'retry', 'cancel', 'erase', 'fund']) expect((await f.http(op, { orderId: f.id }, other)).status).toBe(404);
});

test('completed retained report uses server read basis without a second generation or weaker ownership/consent checks', async () => {
  const f = await fixture(); await f.paid(); await f.work();
  const basis = { version: 'fixture-read-basis', checked: true };
  await f.db.updateOne(NeoEducationOrder, { id: f.id }, { $unset: { input: '' }, $set: { readBasis: basis } });
  f.deps.isSavedReport = jest.fn((result, input, readBasis) => result?.verified === true && !input.snapshot && readBasis?.checked === true);
  const reader = createNeoEducationOrderService(f.env, f.deps);
  expect((await reader.read(owner, f.id)).data.result.content).toBe('보관된 원문');
  expect(f.deps.isSavedReport).toHaveBeenCalledWith(f.row().result, {}, basis, f.row().resultSeal);
  expect((await reader.read(other, f.id)).status).toBe(404);
  f.revoke();
  await expect(reader.read(owner, f.id)).rejects.toThrow('NEO_EDUCATION_CONSENT_REQUIRED');
  expect(f.deps.generate).toHaveBeenCalledTimes(1);
});

test.each([{ amount: 1 }, { currency: 'USD' }, { status: 'ready' }, { status: 'cancelled' }])('unverified PG fact cannot fund (%j)', async fact => {
  const f = await fixture();
  expect((await f.confirm(fact)).ok).toBe(false);
  expect((await f.work()).state).toBe('awaiting_payment');
  expect(f.deps.generate).not.toHaveBeenCalled();
});

test('server proof rejects snapshot substitution, owner/product/currency and revoked entitlement', async () => {
  const f = await fixture(); await f.paid();
  expect(await readNeoEducationDirectProof(f.db, f.row())).toBeTruthy();
  const original = f.payment().pricingSnapshot.neoEducation;
  f.payment().pricingSnapshot.neoEducation = { ...original, bindingDigest: 'b'.repeat(64) };
  expect(await readNeoEducationDirectProof(f.db, f.row())).toBeNull();
  f.payment().pricingSnapshot.neoEducation = original;
  f.payment().pricingSnapshot.currency = 'USD';
  expect(await readNeoEducationDirectProof(f.db, f.row())).toBeNull();
  f.payment().pricingSnapshot.currency = 'KRW';
  f.db.rows.find(r => r.type === 'service_run').status = 'refunded';
  expect(await readNeoEducationDirectProof(f.db, f.row())).toBeNull();
});

test('under 14: the confirmed card payment verifies the legal representative consent before generation', async () => {
  const { NeoEducationConsent } = await import('../../worker/neo-education/privacy-models.js');
  const f = await fixture('single_purchase', { ageBand: 'under-14' });
  await f.db.insertOne(NeoEducationConsent, { userId: owner, receiptId: 'receipt-a', subjectId: 'child-a', status: 'awaiting-card',
    revision: 1, ageBand: 'under-14', legalBasis: 'verified-legal-representative' });
  expect((await f.confirm()).ok).toBe(true);
  await f.work();
  const receipt = f.db.rows.find(r => r.receiptId === 'receipt-a');
  expect(receipt.status).toBe('verified');
  expect(receipt.evidence).toMatchObject({ method: 'card-payment', reference: f.pgId, legalRepresentativeVerified: true });
  expect(f.row().status).toBe('completed');
  expect(f.deps.generate).toHaveBeenCalledTimes(1);
});

test('under 14: a non-card payment never verifies consent; no generation and the original payment goes to refund', async () => {
  const { NeoEducationConsent } = await import('../../worker/neo-education/privacy-models.js');
  const f = await fixture('single_purchase', { ageBand: 'under-14', paymentMethod: 'kakaopay' });
  await f.db.insertOne(NeoEducationConsent, { userId: owner, receiptId: 'receipt-a', subjectId: 'child-a', status: 'awaiting-card',
    revision: 1, ageBand: 'under-14', legalBasis: 'verified-legal-representative' });
  await f.confirm({ pay_method: 'paymentmethodeasypay' });
  await f.work();
  expect(f.db.rows.find(r => r.receiptId === 'receipt-a').status).toBe('awaiting-card');
  expect(f.row().status).toBe('refund_pending');
  expect(f.row().generation.failure).toBe('consent');
  expect(f.deps.generate).not.toHaveBeenCalled();
});

test('lost queue publication is recovered from paid row without the browser', async () => {
  const f = await fixture(); await f.paid();
  f.env.YEONGNYANGI_QUEUE.send.mockRejectedValue(new Error('QUEUE_UNAVAILABLE'));
  expect(await enqueueNeoEducationPayment(f.env, f.payment())).toBe(false);
  await recoverNeoEducationOrders(f.env, f.deps);
  expect(f.row().status).toBe('completed');
  expect(f.deps.generate).toHaveBeenCalledTimes(1);
});

test('timeout and validation failure share auto budget; simultaneous auto/manual retries consume at most one extra attempt', async () => {
  const f = await fixture(); await f.paid();
  f.deps.generate.mockRejectedValueOnce(Object.assign(new Error('do not persist payload'), { code: 'NEO_EDUCATION_PROVIDER_TIMEOUT' }))
    .mockResolvedValueOnce({ report: { verified: false } });
  expect((await f.work()).state).toBe('queued');
  expect(f.row().generation.failure).toBe('timeout');
  f.advance(181000);
  expect((await f.work()).state).toBe('failed');
  expect(f.row().generation.failure).toBe('validation');
  await Promise.all([f.http('retry'), f.http('retry'), recoverNeoEducationOrders(f.env, f.deps)]);
  await Promise.all([f.work(), f.work()]);
  expect(f.deps.generate).toHaveBeenCalledTimes(3);
  expect(f.row().status).toBe('completed');
  expect(f.row().generation.attempts).toBe(3);
  expect(f.db.rows.filter(r => r.type === 'service_run')).toHaveLength(1);
});

// 🔴 2026-12-11: a provider request rejection (non-429 4xx, e.g. schema 400) repeats on every retry; stop auto retries.
test('provider request rejection fails without an automatic retry; manual retry stays available', async () => {
  const f = await fixture(); await f.paid();
  f.deps.generate.mockRejectedValueOnce(Object.assign(new Error('schema rejected'), { code: 'NEO_EDUCATION_PROVIDER_REJECTED' }))
    .mockResolvedValueOnce({ report: { verified: true, content: '보관된 원문' }, generation: { provider: 'mock', model: 'mock' } });
  expect((await f.work()).state).toBe('failed');
  expect(f.row().generation).toMatchObject({ attempts: 1, failure: 'provider', state: 'failed' });
  f.advance(181000);
  expect((await f.work()).state).toBe('failed');
  expect(f.deps.generate).toHaveBeenCalledTimes(1);
  await f.http('retry'); await f.work();
  expect(f.deps.generate).toHaveBeenCalledTimes(2);
  expect(f.row().status).toBe('completed');
});

// 2026-12-12 split generation: the schema fallback is recorded with the saved result; a part that still fails after the
// in-run retry surfaces as an ordinary retryable provider failure (no half report is ever persisted).
test('split generation: schema fallback is recorded; a part failure after the in-run retry re-queues without a result', async () => {
  const f = await fixture(); await f.paid();
  f.deps.generate.mockRejectedValueOnce(Object.assign(new Error('part timed out twice'), { code: 'NEO_EDUCATION_PROVIDER_TIMEOUT' }))
    .mockResolvedValueOnce({ report: { verified: true, content: '보관된 원문' },
      generation: { provider: 'mock', model: 'mock', corrections: ['provider-schema-simplified'] } });
  expect((await f.work()).state).toBe('queued');
  expect(f.row().result).toBeUndefined();
  expect(f.row().generation.failure).toBe('timeout');
  f.advance(181000);
  await f.work();
  expect(f.row().status).toBe('completed');
  expect(f.row().generation.corrections).toEqual(['provider-schema-simplified']);
  expect(f.deps.generate).toHaveBeenCalledTimes(2);
});

test('storage failure retains lease and error category; recovered saved result is never regenerated after response loss', async () => {
  const f = await fixture(); await f.paid();
  const save = f.db.findOneAndUpdate.bind(f.db);
  let fail = true;
  f.db.findOneAndUpdate = async (model, filter, change, options) => {
    if (fail && model === NeoEducationOrder && change.$set?.status === 'persisted') { fail = false; throw new Error('DB_WRITE_TIMEOUT'); }
    return save(model, filter, change, options);
  };
  await expect(f.work()).rejects.toThrow('DB_WRITE_TIMEOUT');
  expect(f.row().generation.failure).toBe('storage');
  f.advance(600001);
  const update = f.db.updateOne.bind(f.db);
  let lost = true;
  f.db.updateOne = async (model, filter, change) => {
    if (lost && model === NeoEducationOrder && change.$set?.status === 'completed') { lost = false; throw new Error('AVAILABILITY_RESPONSE_LOST'); }
    return update(model, filter, change);
  };
  await expect(f.work()).rejects.toThrow('AVAILABILITY_RESPONSE_LOST');
  expect(f.row().status).toBe('persisted');
  const report = clone(f.row().result);
  expect((await f.work()).state).toBe('completed');
  expect(f.row().result).toEqual(report);
  expect(f.deps.generate).toHaveBeenCalledTimes(2);
});

test('publish-time integrity mismatch marks the order for review and never deletes the stored result', async () => {
  const f = await fixture(); await f.paid();
  // Fresh output passes the strict pre-save check (no seal yet); the sealed copy then fails at publish.
  f.deps.isSavedReport = jest.fn((result, _input, _basis, seal) => result?.verified === true && !seal);
  expect((await f.work()).state).toBe('failed');
  expect(f.row().result).toEqual({ verified: true, content: '보관된 원문' });
  expect(f.row().resultSeal).toEqual({ version: 'fixture-seal', digest: JSON.stringify({ verified: true, content: '보관된 원문' }) });
  expect(f.row().generation).toMatchObject({ state: 'failed', failure: 'validation', reviewRequired: true });
  expect(f.row().delivery).toEqual({ state: 'pending' });
});

test('sealed completed result reopens on the stored seal even when a rebuild would no longer match', async () => {
  const f = await fixture(); await f.paid(); await f.work();
  expect(f.row().status).toBe('completed');
  const seal = f.row().resultSeal;
  f.deps.isSavedReport = jest.fn((result, _input, _basis, stored) => Boolean(stored) && stored.digest === JSON.stringify(result));
  const reader = createNeoEducationOrderService(f.env, f.deps);
  expect((await reader.read(owner, f.id)).data.result.content).toBe('보관된 원문');
  await f.db.updateOne(NeoEducationOrder, { id: f.id }, { $set: { 'result.content': '변조된 원문' } });
  expect((await reader.read(owner, f.id)).status).toBe(403);
  expect(f.row().resultSeal).toEqual(seal);
  expect(f.deps.generate).toHaveBeenCalledTimes(1);
});

test('cancel during generation fences late save; duplicate cash refunds reconcile PG once after uncertain response', async () => {
  const f = await fixture(); await f.paid();
  let unblock, entered;
  const started = new Promise(resolve => { entered = resolve; });
  f.deps.generate.mockImplementation(async () => { await new Promise(resolve => { unblock = resolve; entered(); }); return { report: { verified: true } }; });
  const runningWork = f.work(); await started;
  const cancels = await Promise.all([f.http('cancel'), f.http('cancel')]);
  expect(cancels.every(r => r.ok)).toBe(true);
  unblock();
  expect((await runningWork).state).toBe('contended');
  expect(f.row().input).toBeUndefined();
  let cancelled = false, uncertain = true;
  const pg = () => f.pg(cancelled ? { status: 'cancelled', rawV2: { currency: 'KRW', status: 'CANCELLED', amount: { total: 30000, cancelled: 30000 } } } : {});
  const cancelPayment = jest.fn(async () => { cancelled = true; if (uncertain) { uncertain = false; throw new Error('NETWORK_RESPONSE_LOST'); } });
  const deps = { ...f.deps, fetchPayment: async () => pg(), cancelPayment };
  expect(await settleNeoEducationRefund(f.env, f.row(), deps)).toBe(false);
  f.advance(180000);
  await Promise.all([settleNeoEducationRefund(f.env, f.row(), deps), settleNeoEducationRefund(f.env, f.row(), deps)]);
  expect(cancelPayment).toHaveBeenCalledTimes(1);
  expect(f.row().status).toBe('refunded');
  expect(f.payment().status).toBe('refunded');
  expect(f.row().cancellation.refund.amount).toBe(30000);
});

test('availability wins cancellation race only after publication, regardless of first view', async () => {
  const f = await fixture(); await f.paid(); await f.work();
  expect(f.row().delivery.firstViewedAt).toBeUndefined();
  expect((await f.http('cancel')).status).toBe(409);
  expect(f.row().status).toBe('completed');
});

test('saved but not accessible content remains cancellable and never leaks on retry', async () => {
  const f = await fixture(); await f.paid();
  const update = f.db.updateOne.bind(f.db);
  f.db.updateOne = async (model, filter, change) => {
    if (model === NeoEducationOrder && change.$set?.status === 'completed') throw new Error('PUBLISH_FAIL');
    return update(model, filter, change);
  };
  await expect(f.work()).rejects.toThrow('PUBLISH_FAIL');
  expect(f.row().status).toBe('persisted');
  expect((await (await f.http('read')).json()).result).toBeUndefined();
  expect((await f.http('cancel')).ok).toBe(true);
  expect(f.row().result).toBeUndefined();
  expect((await f.work()).state).toBe('refund_pending');
});

test('consent withdrawal during generation prevents storage and schedules original-funding refund', async () => {
  const f = await fixture(); await f.paid();
  f.deps.generate.mockImplementation(async () => { f.revoke(); return { report: { verified: true } }; });
  expect((await f.work()).state).toBe('refund_pending');
  expect(f.row().status).toBe('refund_pending');
  expect(f.row().result).toBeUndefined();
  expect(f.row().input).toBeUndefined();
});

test('unpaid cancellation followed by delayed PG confirmation reconciles refund, never generation', async () => {
  const f = await fixture();
  expect((await f.http('cancel')).ok).toBe(true);
  expect(f.row().status).toBe('cancelled_unpaid');
  await f.paid();
  expect((await f.work()).state).toBe('refund_pending');
  expect(f.deps.generate).not.toHaveBeenCalled();
});

test('expired lease cannot save even when no newer worker has claimed the order', async () => {
  const f = await fixture(); await f.paid();
  f.deps.generate.mockImplementation(async () => { f.advance(600001); return { report: { verified: true } }; });
  expect((await f.work()).state).toBe('contended');
  expect(f.row().result).toBeUndefined();
});

test.each(['membership_pass', 'moonlight_stone'])('original %s restoration is idempotent after final status write fails', async method => {
  const f = await fixture(method), ledgerId = toObjectId('64b000000000000000000011');
  const cost = method === 'membership_pass' ? f.quote.passCost : f.quote.monthlyCost;
  const cycle = new Date(Date.now() + 86400000).toISOString();
  const subscriber = { _id: toObjectId(owner), points: 0, profileSubscription: { premiumUseCycleKey: cycle,
    monthlySpendCoin: cost + 100, membershipCreditBalance: 0, membershipCreditUsed: cost, membershipCreditLots: [], recentConsumeRequestIds: [] } };
  f.db.rows.push(subscriber);
  f.deps.findPass = async () => ({ _id: ledgerId, kind: 'deduct', delta: 0,
    metadata: { accessMethod: 'FAMILY', passCycleKey: cycle, coinCost: cost } });
  f.deps.findMonthly = async () => ({ ledgerId: String(ledgerId), sourceId: f.id, amount: cost });
  const ledger = method === 'membership_pass'
    ? { _id: ledgerId, userId: toObjectId(owner), kind: 'deduct', featureKey: key,
      metadata: { requestId: f.id, accessMethod: 'FAMILY', passCycleKey: cycle, coinCost: cost } }
    : { _id: ledgerId, userId: toObjectId(owner), type: 'MONTHLY_CREDIT_SPEND', serviceKey: key, sourceId: f.id, amount: cost, settledAt: f.now() };
  await f.db.insertOne(method === 'membership_pass' ? PointHistory : MonthlyCreditLedger, ledger);
  expect((await f.http('cancel')).ok).toBe(true);
  const update = f.db.updateOne.bind(f.db); let fail = true;
  f.db.updateOne = async (model, filter, change) => {
    if (fail && model === NeoEducationOrder && change.$set?.status === 'refunded') { fail = false; throw new Error('LOST_STATE_WRITE'); }
    return update(model, filter, change);
  };
  await settleNeoEducationRefund(f.env, f.row(), f.deps); f.advance(180000);
  await Promise.all([settleNeoEducationRefund(f.env, f.row(), f.deps), settleNeoEducationRefund(f.env, f.row(), f.deps)]);
  expect(f.row().cancellation.refund).toMatchObject({ state: 'completed', method, amount: cost });
  expect(f.db.rows.find(doc => doc._id === ledgerId).metadata.refundedForServiceExecution).toBe(true);
  if (method === 'membership_pass') {
    expect(subscriber.profileSubscription.monthlySpendCoin).toBe(100);
    expect(f.db.rows.filter(doc => doc.metadata?.passQuotaRefund)).toHaveLength(1);
  } else {
    expect(subscriber.profileSubscription.membershipCreditBalance).toBe(cost);
    expect(f.db.rows.filter(doc => doc.type === 'MONTHLY_CREDIT_GRANT')).toHaveLength(1);
  }
});

test('withdrawal cleanup and explicit erase remove content while preserving transaction; metrics contain no PII', async () => {
  const f = await fixture(); await f.paid(); await f.work();
  const counts = neoEducationFulfillmentMetrics([f.row()], f.now());
  expect(counts).toMatchObject({ confirmed: 1, available: 1, viewed: 0, unprovided: 0 });
  expect(JSON.stringify(counts)).not.toMatch(/별이|profile|receipt|child|64b000/);
  expect((await stopNeoEducationSubjectOrders(f.env, owner, 'receipt-a', f.deps)).processed).toBe(1);
  expect(f.row().status).toBe('content_deleted');
  expect(f.row().purchase).toEqual(f.quote);
  expect((await f.http('erase')).ok).toBe(true);
  expect((await (await f.http('read')).json()).result).toBeUndefined();
});


test('prepared order pins subject, normalized input, policy, price and server context; client quote cannot substitute', async () => {
  const f = await fixture();
  const input = { profileId: 'child-two-profile', consentReceiptId: 'verified-receipt', schoolStage: 'middle', birthTimeCertainty: 'known' };
  const preparation = { ...f.deps, canStartPurchase: () => true,
    prepareIntake: async () => ({ ok: true, subject: { subjectId: 'child-two', profileId: input.profileId, nickname: '달이' },
      consent: { receiptId: input.consentReceiptId, revision: 2 }, intake: input, birthProfile: { birthDate: 'PRIVATE_BIRTH_DATE' } }),
    buildContext: () => ({ pinned: 'server-chart' }) };
  await expect(prepareNeoEducationIntent(f.db, owner, input, 'single_purchase', ORDER_POLICY_VERSIONS, f.now(), { ...f.deps, canStartPurchase: () => false }))
    .rejects.toMatchObject({ code: 'PRODUCT_SALE_DISABLED' });
  const result = await prepareNeoEducationIntent(f.db, owner, input, 'single_purchase', ORDER_POLICY_VERSIONS, f.now(), preparation);
  const saved = f.db.rows.find(row => row.id === result.id);
  expect(saved.subject.subjectId).toBe('child-two');
  expect(saved.purchase).toMatchObject({ amount: 30000, currency: 'KRW', method: 'single_purchase' });
  expect(saved.purchase.policyVersions.neoEducation).toBeTruthy();
  expect(saved.purchase.bindingDigest).toMatch(/^[a-f0-9]{64}$/);
  expect(JSON.stringify(saved)).not.toContain('PRIVATE_BIRTH_DATE');
  const args = { userId: owner, requestId: result.id, product: { priceKRW: 30000 }, paymentMethod: 'card_general' };
  expect(await assertNeoEducationCheckout(f.db, args, preparation)).toEqual(saved.purchase);
  await expect(assertNeoEducationCheckout(f.db, { ...args, product: { priceKRW: 1 } }, preparation))
    .rejects.toMatchObject({ code: 'ORDER_NOT_CONFIRMABLE' });
  await expect(assertNeoEducationCheckout(f.db, { ...args, userId: other }, preparation))
    .rejects.toMatchObject({ code: 'ORDER_NOT_CONFIRMABLE' });
  expect(saved.id).not.toBe(f.id);
});


test('commit succeeds but storage response is lost: recovery publishes original without regenerating', async () => {
  const f = await fixture(); await f.paid();
  const transact = f.db.transaction.bind(f.db); let lose = true;
  f.db.transaction = async task => {
    const result = await transact(task);
    if (lose && result?.status === 'persisted') { lose = false; throw new Error('COMMIT_RESPONSE_LOST'); }
    return result;
  };
  await expect(f.work()).rejects.toThrow('COMMIT_RESPONSE_LOST');
  expect(f.row().status).toBe('persisted');
  const original = clone(f.row().result);
  expect((await f.work()).state).toBe('completed');
  expect(f.row().result).toEqual(original);
  expect(f.deps.generate).toHaveBeenCalledTimes(1);
});

test('concurrent publication and cancellation have exactly one winner after persistence', async () => {
  const f = await fixture(); await f.paid();
  const update = f.db.updateOne.bind(f.db); let pause = true;
  f.db.updateOne = async (model, filter, change) => {
    if (pause && model === NeoEducationOrder && change.$set?.status === 'completed') throw new Error('PAUSE_PUBLICATION');
    return update(model, filter, change);
  };
  await expect(f.work()).rejects.toThrow('PAUSE_PUBLICATION'); pause = false;
  await Promise.all([f.work(), f.http('cancel')]);
  expect(['completed', 'refund_pending']).toContain(f.row().status);
  if (f.row().status === 'completed') {
    expect(f.row().delivery.state).toBe('available');
    expect(f.row().cancellation).toBeUndefined();
  } else {
    expect(f.row().result).toBeUndefined();
    expect(f.row().delivery?.state).not.toBe('available');
  }
  expect(f.deps.generate).toHaveBeenCalledTimes(1);
});

test('admin operations counts stalled delivery/refund age without any child or owner fields', async () => {
  const f = await fixture(); await f.paid();
  f.deps.generate.mockRejectedValue(Object.assign(new Error('private provider detail'), { code: 'NEO_EDUCATION_PROVIDER_TIMEOUT' }));
  await f.work(); f.advance(3600001);
  const backlog = await readNeoEducationOperations(f.env, f.deps);
  expect(backlog).toMatchObject({ confirmed: 1, unprovided: 1, stalled: { unprovided: 1, refunds: 0 } });
  expect(backlog.stalled.oldestUnprovidedMs).toBe(3600001);
  expect(backlog.stalled.purpose).toBe('operations-only-not-statutory-deadline');
  expect(JSON.stringify(backlog)).not.toMatch(/별이|profile-a|receipt-a|child-a|64b000|private provider detail/);
  await f.http('cancel'); f.advance(3600001);
  const refunds = await readNeoEducationOperations(f.env, f.deps);
  expect(refunds).toMatchObject({ unprovided: 0, refundPending: 1, stalled: { refunds: 1 } });
  expect(refunds.stalled.oldestRefundMs).toBe(3600001);
});

test('withdrawal scrubs content while unresolved original funding keeps cleanup pending', async () => {
  const f = await fixture(); await f.paid();
  f.deps.generate.mockRejectedValue(Object.assign(new Error('timeout'), { code: 'NEO_EDUCATION_PROVIDER_TIMEOUT' }));
  await f.work();
  f.payment().pricingSnapshot.neoEducation = { ...f.quote, bindingDigest: 'mismatch' };
  const cleanup = await stopNeoEducationSubjectOrders(f.env, owner, 'receipt-a', f.deps);
  expect(cleanup).toEqual({ processed: 0, more: true });
  expect(f.row().status).toBe('processing_blocked');
  expect(f.row().input).toBeUndefined();
  expect(f.row().subject.nickname).toBeUndefined();
  expect(f.row().purchase).toEqual(f.quote);
  f.payment().pricingSnapshot.neoEducation = f.quote;
  expect(await stopNeoEducationSubjectOrders(f.env, owner, 'receipt-a', f.deps)).toEqual({ processed: 1, more: false });
  expect(f.row().status).toBe('refund_pending');
});

test('consent failure with revoked funding reports actual blocked state, never a nonexistent refund reservation', async () => {
  const f = await fixture(); await f.paid();
  f.deps.generate.mockImplementation(async () => {
    f.revoke(); f.db.rows.find(r => r.type === 'service_run').status = 'refunded';
    return { report: { verified: true } };
  });
  expect((await f.work()).state).toBe('processing_blocked');
  expect(f.row().status).toBe('processing_blocked');
  expect(f.row().cancellation?.refund).toBeUndefined();
  expect(f.row().input).toBeUndefined();
});

test('funding revoked after first generation prevents semantic/repair provider work', async () => {
  const f = await fixture(); await f.paid(); let secondCall = false;
  f.deps.generate.mockImplementation(async (_env, _args, { onStage }) => {
    await onStage('generating');
    f.db.rows.find(r => r.type === 'service_run').status = 'refunded';
    await onStage('validating');
    secondCall = true; return { report: { verified: true } };
  });
  expect((await f.work()).state).toBe('processing_blocked');
  expect(secondCall).toBe(false);
  expect(f.row().generation.failure).toBe('funding');
  expect(f.row().input).toBeUndefined();
});

test('measured generation runtime excludes retry wait and keeps recorded failure counts', async () => {
  const f = await fixture(); await f.paid();
  f.deps.generate.mockImplementationOnce(async () => { f.advance(120); throw Object.assign(new Error('timeout'), { code: 'NEO_EDUCATION_PROVIDER_TIMEOUT' }); })
    .mockImplementationOnce(async () => { f.advance(230); return { report: { verified: true } }; });
  await f.work(); f.advance(181000); await f.work();
  expect(f.row().generation).toMatchObject({ attempts: 2, measuredAttempts: 2, providerRuntimeMs: 350,
    runtimeComplete: true, metricsVersion: 1, failures: { timeout: 1 } });
});

test('operations aggregate whitelists runtime/failure and PG duplicate counts; missing adapter is unavailable', async () => {
  const f = await fixture();
  const unavailable = await readNeoEducationOperations(f.env, f.deps);
  expect(unavailable.generationMetrics.available).toBe(false);
  expect(unavailable.duplicatePayments.duplicateOrderGroups).toBeNull();
  f.db.aggregate = jest.fn(async model => model === NeoEducationOrder ? [{ _id: 'PRIVATE', attempts: 5, retries: 2,
    validationFailures: 1, timeoutFailures: 2, saveFailures: 1, instrumentedOrders: 3, measuredCompletedOrders: 2, averageGenerationRuntimeMs: 450 }]
    : [{ _id: 'PRIVATE_OWNER', duplicateOrderGroups: 1, additionalPaidTransactions: 1 }]);
  const value = await readNeoEducationOperations(f.env, f.deps);
  expect(value.generationMetrics).toMatchObject({ available: true, attempts: 5, retries: 2, averageGenerationRuntimeMs: 450, measuredCompletedOrders: 2 });
  expect(value.duplicatePayments).toMatchObject({ available: true, duplicateOrderGroups: 1, crossFundingSourceCoverage: 'unavailable' });
  expect(JSON.stringify(value)).not.toContain('PRIVATE');
  expect(f.db.aggregate).toHaveBeenCalledTimes(2);
});

test('aggregate adapter carries transaction session/options and counts exactly one DB operation', async () => {
  const { __paymentDbTestUtils, createPaymentContext } = await import('../../worker/payments/db.js');
  const context = createPaymentContext({ route: 'mock-aggregate' }), session = { test: 'session' }, pipeline = [{ $count: 'count' }];
  const aggregate = jest.fn(() => ({ toArray: async () => [{ count: 2 }] }));
  const db = __paymentDbTestUtils.makeCountingDb(context, null, session);
  expect(await db.aggregate({ collection: { aggregate } }, pipeline, { maxTimeMS: 123 })).toEqual([{ count: 2 }]);
  expect(aggregate).toHaveBeenCalledWith(pipeline, { maxTimeMS: 123, session });
  expect(context.mongoOps).toBe(1);
});

test('paid PG cannot be prepared again before the queue links funding', async () => {
  const f = await fixture(); await f.paid();
  expect(f.row().status).toBe('awaiting_payment');
  await expect(assertNeoEducationCheckout(f.db, { userId: owner, requestId: f.id,
    product: { priceKRW: 30000 }, paymentMethod: 'card_general' }, { ...f.deps, canStartPurchase: () => true }))
    .rejects.toMatchObject({ code: 'ORDER_NOT_CONFIRMABLE' });
});
