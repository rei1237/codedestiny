/** @jest-environment node */
import { jest } from '@jest/globals';
import { createHash } from 'node:crypto';
import { newYearOrderStore } from '../fixtures/new-year-order-store.mjs';

jest.setTimeout(60000);

const ownerId = '64b000000000000000000081';
const otherId = '64b000000000000000000082';
const reviewerId = '64b000000000000000000083';
const requestId = 'synthetic-new-year-order-20261204';
const featureKey = 'new-year-ai-consultation';
const customerName = '가상고객';
const digest = value => createHash('sha256').update(value, 'utf8').digest('hex');
const store = newYearOrderStore();
const messages = [];
const env = {
  APP_ENV: 'staging', STAGING_LLM_MOCK_ENABLED: '1', WORKERS_AI_ENABLED: 'false',
  JWT_ACCESS_SECRET: 'synthetic-order-journey-jwt-secret',
  PORTONE_STORE_ID: 'store-test', PORTONE_CHANNEL_KEY: 'channel-test', PORTONE_API_SECRET: 'test',
  RESULT_REVIEW_ENABLED: '1', RESULT_REVIEW_ADMIN_IDS: reviewerId,
  GGUL_DELIVERY_QUEUE: { send: async body => { messages.push(body); } },
};
const provider = jest.fn(async (_env, prompt) => {
  const label = prompt.match(/이번에는 완성 상담문 중 "([^"]+)" 부분만/u)?.[1];
  if (!label) throw new Error('Expected a new-year section prompt');
  return { ok: true, provider: 'mock', model: 'mock', isMock: true,
    text: `**${label}**\n${customerName}의 ${label}에서는 선택을 돌아봅니다.\n${label}에 맞춰 작은 행동을 하나 정해 보세요.` };
});
const mail = jest.fn(async () => ({ ok: true, id: 'synthetic-mail' }));
let mongoose, handlePaymentsContext, runPaymentsV2Reconcile, handleNewYearAiRoutes, newYear;
let handleAdminRoutes, handleRecordRoutes, consumeGgulDeliveryQueue, resolveProduct, signAuthToken;
let Payment, PurchaseEntitlement, PointHistory, User, NewYearAiConsultation, AdminAuditLog, GgulDeliveryJob, GgulPreparedDelivery;
let previousDb;
const rows = Model => store.collection(Model.collection.collectionName).rows;
const sessions = new Map();

function request(path, userId, body) {
  return new Request('https://synthetic.invalid' + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(userId ? { Authorization: 'Bearer ' + sessions.get(userId) } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
async function payload(response, status = 200) {
  const data = await response.json();
  if (response.status !== status) throw new Error(`Expected HTTP ${status}, received ${response.status}: ${JSON.stringify(data)}`);
  return data;
}
beforeAll(async () => {
  const dbModule = await import('../../worker/lib/db.js');
  mongoose = dbModule.mongoose;
  jest.unstable_mockModule('../../worker/lib/db.js', () => ({
    ...dbModule, connectDb: async () => mongoose.connection, withMongoRetry: async (_env, op) => op(),
  }));
  const geminiModule = await import('../../worker/lib/gemini.js');
  const resendModule = await import('../../worker/lib/resend.js');
  jest.unstable_mockModule('../../worker/lib/gemini.js', () => ({ ...geminiModule, callGeminiText: provider }));
  jest.unstable_mockModule('../../worker/lib/resend.js', () => ({ ...resendModule, sendEmail: mail }));
  ({ handlePaymentsContext, runPaymentsV2Reconcile } = await import('../../worker/payments/index.js'));
  ({ handleNewYearAiRoutes, __newYearAiTestUtils: newYear } = await import('../../worker/routes/new-year-ai.js'));
  ({ handleAdminRoutes } = await import('../../worker/routes/admin.js'));
  ({ handleRecordRoutes } = await import('../../worker/routes/records.js'));
  ({ consumeGgulDeliveryQueue } = await import('../../worker/lib/ggul-delivery-queue.js'));
  ({ Payment, PointHistory, User, NewYearAiConsultation, AdminAuditLog } = await import('../../worker/lib/models.js'));
  ({ PurchaseEntitlement } = await import('../../worker/payments/purchase-entitlement-model.js'));
  ({ GgulDeliveryJob } = await import('../../worker/lib/ggul-delivery-model.js'));
  ({ GgulPreparedDelivery } = await import('../../worker/lib/ggul-prepared-model.js'));
  ({ resolveProduct } = await import('../../worker/payments/catalog.js'));
  ({ signAuthToken } = await import('../../worker/lib/auth.js'));
  previousDb = mongoose.connection.db;
  mongoose.connection.db = store;
  for (const op of ['insertOne', 'findOne', 'find', 'countDocuments', 'updateOne', 'findOneAndUpdate', 'aggregate']) {
    jest.spyOn(mongoose.Collection.prototype, op).mockImplementation(function (...args) {
      return store.collection(this.name)[op](...args);
    });
  }
  jest.spyOn(globalThis, 'fetch').mockImplementation(async () => { throw new Error('Unexpected outbound request'); });
  jest.useFakeTimers({ now: new Date('2026-12-04T03:00:00Z'), doNotFake: [
    'hrtime','performance','nextTick','queueMicrotask','setImmediate','clearImmediate','setInterval','clearInterval','setTimeout','clearTimeout',
  ] });
});
beforeEach(async () => {
  store.clear();
  sessions.clear();
  messages.length = 0;
  provider.mockClear();
  mail.mockClear();
  jest.setSystemTime(new Date('2026-12-04T03:00:00Z'));
  for (const id of [ownerId, otherId, reviewerId]) {
    const user = { _id: new mongoose.Types.ObjectId(id), email: id + '@example.invalid', role: id === reviewerId ? 'admin' : 'user', name: customerName, points: 90 };
    rows(User).push(user);
    sessions.set(id, await signAuthToken(user, env));
  }
});
afterAll(() => { jest.useRealTimers(); jest.restoreAllMocks(); mongoose.connection.db = previousDb; });

test('one approved new-year order is visible while held, recovers once, and reopens its stored and masked chapters', async () => {
  const admin = (query, user = reviewerId) => handleAdminRoutes(request('/api/admin/' + query, user), env);
  const archive = (path, user = ownerId) => handleRecordRoutes(request('/api/records' + path, user), env);
  const product = resolveProduct({ featureKey });
  const input = { requestId, idempotencyKey: requestId, year: 2027, locale: 'ko', name: customerName, gender: 'female',
    birthDate: '1991-05-06', birthTimeUnknown: true, calendarType: 'solar', question: '올해 운세가 궁금해요' };
  const gate = await handleNewYearAiRoutes(request('/api/new-year-ai/ensure-access', ownerId, input), env);
  expect(await payload(gate, 402)).toMatchObject({ reason: 'PAYMENT_REQUIRED' });
  const prepare = await handlePaymentsContext(request('/api/payments/prepare', ownerId, { featureKey, requestId, idempotencyKey: requestId }), env);
  const orderId = (await payload(prepare, 201)).order.merchantUid;
  const lookup = 'orders?q=' + encodeURIComponent(orderId);
  const heldLookup = lookup + '&fulfillment=held';
  const pg = jest.fn(async () => ({ paymentId: orderId, status: 'paid', currency: 'KRW', amount: product.priceKRW, paid_at: Date.now() / 1000 }));
  const confirm = () => handlePaymentsContext(request('/api/payments/orders/' + orderId + '/confirm', ownerId, {}), env, { pgDeps: { fetchPayment: pg } });
  const grants = store.collection(PurchaseEntitlement.collection.collectionName);
  const failure = jest.spyOn(grants, 'findOneAndUpdate').mockRejectedValueOnce(new Error('Synthetic grant write unavailable'));
  expect(await payload(await confirm())).toMatchObject({ code: 'GRANT_PENDING', entitlementStatus: 'pending' });
  failure.mockRestore();
  expect(pg).toHaveBeenCalledTimes(1);
  expect(grants.rows).toHaveLength(0);
  expect(messages).toEqual([]);
  expect(await payload(await archive('?source=new-year'))).toMatchObject({ items: [] });
  expect(await payload(await admin('result-review?product=new-year'))).toMatchObject({ items: [] });
  expect((await payload(await admin(lookup))).items.map(r => r.merchantUid)).toEqual([orderId]);
  expect((await payload(await admin(heldLookup))).items.map(r => r.merchantUid)).toEqual([orderId]);
  expect((await admin(heldLookup, ownerId)).status).toBe(403);

  jest.setSystemTime(Date.now() + 120000);
  const recovery = await runPaymentsV2Reconcile(env);
  expect(recovery).toMatchObject({ regrant: { scanned: 1, repaired: 1, failed: 0 }, regrantDispatched: 1 });
  expect(grants.rows).toMatchObject([{ orderId, userId: ownerId, featureKey, requestId, status: 'granted' }]);
  expect(await payload(await admin(heldLookup))).toMatchObject({ items: [] });
  expect((await payload(await admin(lookup))).items.map(r => r.merchantUid)).toEqual([orderId]);
  expect(messages).toEqual([{ version: 1, paidOrderId: orderId }]);
  expect(await payload(await confirm())).toMatchObject({ entitlementStatus: 'granted' });
  expect(pg).toHaveBeenCalledTimes(1);
  expect(grants.rows).toHaveLength(1);

  // Process real queue messages, including the duplicate confirmation. Advance only the local clock.
  for (let wave = 0; messages.length && wave < 40; wave++) {
    const body = messages.shift();
    const ack = jest.fn(), retry = jest.fn();
    await consumeGgulDeliveryQueue({ messages: [{ body, ack, retry }] }, env);
    expect({ body, retry: retry.mock.calls.length, ack: ack.mock.calls.length }).toMatchObject({ retry: 0, ack: 1 });
    jest.setSystemTime(Date.now() + 120000);
  }
  expect(messages).toEqual([]);
  expect(rows(Payment)).toHaveLength(1);
  expect(rows(NewYearAiConsultation)).toHaveLength(1);
  const [saved] = rows(NewYearAiConsultation);
  expect(saved).toMatchObject({ status: 'completed', userId: ownerId, paymentId: orderId, idempotencyKey: requestId });
  expect(rows(GgulPreparedDelivery)).toMatchObject([{ requestId, userId: ownerId, resultRecordId: saved.id, state: 'admitted' }]);
  expect(rows(GgulDeliveryJob)).toMatchObject([{ recordId: saved.id, userId: ownerId, status: 'completed', mail: { sentAt: expect.any(Date) } }]);
  const [job] = rows(GgulDeliveryJob);
  expect(await runPaymentsV2Reconcile(env)).toMatchObject({ regrant: { scanned: 0, repaired: 0 }, regrantDispatched: 0 });
  expect(messages).toEqual([]);
  const sent = mail.mock.calls.filter(([, message]) => message.idempotencyKey === 'ggul-complete:' + job._id);
  expect(sent).toHaveLength(1);
  const original = saved.llmMeta.sections;
  expect(original.map(s => s.key)).toEqual(newYear.NEW_YEAR_AI_SECTIONS_V2.map(s => s.key));
  expect(original.every(s => s.text.includes(customerName))).toBe(true);
  const raw = original.map(s => s.text).join('\n\n');
  const originalHash = digest(raw);
  expect(digest(saved.messages.find(m => m.role === 'assistant').content)).toBe(originalHash);
  // Reopen in fresh sessions after the background delivery finishes.
  for (const user of rows(User)) sessions.set(String(user._id), await signAuthToken(user, env));
  const listing = await payload(await archive('?source=new-year'));
  expect(listing.items).toMatchObject([{ id: saved.id, status: 'completed', source: 'new-year' }]);
  const query = new URL(listing.items[0].href, 'https://synthetic.invalid').search;
  const readsBefore = { model: provider.mock.calls.length, mail: mail.mock.calls.length, grantTime: rows(Payment)[0].entitlementGrantedAt.getTime() };
  for (let read = 0; read < 2; read++) {
    const detail = await payload(await archive('/detail' + query));
    const reopened = detail.content.messages.find(m => m.role === 'assistant').content;
    expect(digest(reopened)).toBe(originalHash);
    expect(detail.content.llmMeta).toBeUndefined();
    const native = await payload(await handleNewYearAiRoutes(request('/api/new-year-ai/result?sessionId=' + saved.id, ownerId), env));
    expect(native.sections.map(s => [s.key, s.label, digest(s.text)])).toEqual(original.map(s => [s.key, s.label, digest(s.text)]));
  }
  expect(await payload(await archive('?source=new-year', otherId))).toMatchObject({ items: [] });
  expect((await archive('/detail' + query, otherId)).status).toBe(404);
  const reviewList = await payload(await admin('result-review?product=new-year'));
  expect(reviewList.items).toMatchObject([{ product: 'new-year', id: String(saved._id) }]);
  const reviewPath = 'result-review/detail?product=new-year&id=' + reviewList.items[0].id;
  expect((await admin(reviewPath, ownerId)).status).toBe(403);
  const review = await payload(await admin(reviewPath));
  expect(review.evidence).toEqual({ saved: true, library: true, viewed: false, mail: true });
  expect(review.chapters).toEqual(original.map(s => ({ title: s.label, paragraphs: [s.text.replaceAll(customerName, '[가림]')] })));
  expect(rows(AdminAuditLog)).toEqual(expect.arrayContaining([expect.objectContaining({ actorUserId: expect.anything(), meta: { product: 'new-year', id: String(saved._id) } })]));
  expect(provider.mock.calls.length).toBeGreaterThan(0);
  expect({ model: provider.mock.calls.length, mail: mail.mock.calls.length, grantTime: rows(Payment)[0].entitlementGrantedAt.getTime() }).toEqual(readsBefore);
  expect(pg).toHaveBeenCalledTimes(1);
  expect(rows(Payment)).toHaveLength(1);
  expect(rows(PointHistory)).toHaveLength(0);
  expect(rows(User).find(user => String(user._id) === ownerId).points).toBe(90);
  expect(grants.rows).toHaveLength(1);
  expect(globalThis.fetch).not.toHaveBeenCalled();
  if (process.env.CD_NEW_YEAR_TRACE === '1') {
    console.info('Synthetic new-year order', { orderId, requestId, jobId: job._id, sessionId: saved.id, originalHash,
      chapterKeys: original.map(section => section.key), completionMails: sent.length });
  }
});

test('held orders include manual review and missing V2 grants and respect the order search', async () => {
  const manual = 'delivery_failed_manual_review';
  const granted = new Date();
  const prefix = 'synthetic-held-filter-';
  const cases = [
    ['manual', { status: 'failed', failureCode: manual }],
    ['per-use', { entitlementGrantedAt: granted }],
    ['gift-pending', { purchaseType: 'GIFT' }],
    ['gift-complete', { purchaseType: 'GIFT', entitlementGrantedAt: granted }],
    ['complete', { entitlementGrantedAt: granted, metadata: { purchaseGrantVersion: 1 } }],
    ['legacy', { status: 'success' }],
    ['unpaid', { status: 'pending' }],
    ['refunded', { status: 'refunded' }],
  ];
  for (const [name, fields] of cases) {
    await store.collection(Payment.collection.collectionName).insertOne({
      merchantUid: prefix + name, createdAt: granted, status: 'paid', paymentType: 'digital_content', featureKey, ...fields,
    });
  }
  const matches = async query => {
    const res = await handleAdminRoutes(request('/api/admin/orders?' + query, reviewerId), env);
    return (await payload(res)).items.map(item => item.merchantUid.slice(prefix.length)).sort();
  };
  expect(await matches('q=' + prefix + '&fulfillment=held')).toEqual(['gift-pending', 'manual', 'per-use']);
  expect(await matches('q=' + prefix + 'complete&fulfillment=held')).toEqual([]);
  expect(await matches('q=' + prefix + '&failureCode=' + manual)).toEqual(['manual']);
});
