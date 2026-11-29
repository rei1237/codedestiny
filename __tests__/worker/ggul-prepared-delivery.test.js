import { jest } from '@jest/globals';
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: async () => {}, withMongoRetry: async (_env, run) => run() }));
jest.unstable_mockModule('../../worker/lib/ggul-prepared-model.js', () => ({ GgulPreparedDelivery: {} }));
jest.unstable_mockModule('../../worker/lib/paid-narrative-delivery.js', () => ({ cleanPaidNarrativeBody: ({ accessToken, ...body }) => body }));
jest.unstable_mockModule('../../worker/lib/nakshatra-paid-access.js', () => ({ verifyPerUsePayment: () => { throw new Error('test must inject proof'); } }));
jest.unstable_mockModule('../../worker/lib/paid-result-revocation.js', () => ({ isPaidResultRevoked: () => { throw new Error('test must inject revocation'); } }));
let register, assertInput, processIntent, enqueue, hasPrepared, markDead;
beforeAll(async () => {
  const api = await import('../../worker/lib/ggul-prepared-delivery.js');
  ({ registerPreparedGgulDelivery: register, assertPreparedGgulInput: assertInput, processPreparedGgulDelivery: processIntent,
    enqueuePreparedGgulPurchase: enqueue, hasPreparedGgulPurchase: hasPrepared, markPreparedGgulDeadLetter: markDead } = api);
});
const q = value => ({ lean: async () => structuredClone(value), sort() { return this; }, select() { return this; }, limit() { return this; } });
function matches(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some(f => matches(doc, f));
    if (value && typeof value === 'object' && !(value instanceof Date)) return Object.entries(value).every(([op, arg]) =>
      op === '$in' ? arg.includes(doc[key]) : op === '$lte' ? doc[key] != null && +new Date(doc[key]) <= +new Date(arg)
        : op === '$gte' ? doc[key] != null && +new Date(doc[key]) >= +new Date(arg) : false);
    return value == null ? doc[key] == null : String(value) === String(doc[key]);
  });
}
function store() {
  const docs = [];
  return { docs, findById: id => q(docs.find(d => d._id === id)), find: filter => q(docs.filter(d => matches(d, filter))),
    countDocuments: async filter => docs.filter(d => matches(d, filter)).length,
    exists: async filter => docs.some(d => matches(d, filter)),
    updateOne: async (filter, update, options = {}) => {
      let doc = docs.find(d => matches(d, filter));
      if (!doc && options.upsert) { doc = { ...filter, ...structuredClone(update.$setOnInsert) }; docs.push(doc); }
      if (doc) Object.assign(doc, structuredClone(update.$set || {}));
      return { matchedCount: doc ? 1 : 0 };
    },
    findOneAndUpdate: (filter, update) => {
      const doc = docs.find(d => matches(d, filter));
      if (doc) Object.assign(doc, structuredClone(update.$set));
      return q(doc || null);
    },
  };
}
const input = { service: 'new-year-ai', userId: 'owner', featureKey: 'new-year-ai-consultation', requestId: 'request-000001', inputHash: 'hash-original', body: { question: 'original', accessToken: 'secret' } };
async function setup() {
  const model = store(), send = jest.fn().mockResolvedValue(undefined), env = { GGUL_DELIVERY_QUEUE: { send } };
  const { intentId } = await register(env, input, { model });
  return { model, send, env, intentId, row: model.docs[0] };
}
test('immutable input is confirmed before checkout and does not keep credentials or TTL', async () => {
  const { model, env, row } = await setup();
  await register(env, input, { model });
  expect(model.docs).toHaveLength(1); expect(row.body).toEqual({ question: 'original' }); expect(row.retentionUntil).toBeUndefined();
  expect(await hasPrepared(env, input, { model })).toBe(true);
  await expect(register(env, { ...input, inputHash: 'changed' }, { model })).rejects.toMatchObject({ status: 409 });
  await expect(assertInput(env, { ...input, inputHash: 'changed' }, { model })).rejects.toMatchObject({ status: 409 });
  expect(row.body.question).toBe('original');
});
test('preparation storage failure blocks checkout readiness', async () => {
  const model = store(); model.updateOne = async () => { throw new Error('db unavailable'); };
  await expect(register({ GGUL_DELIVERY_QUEUE: {} }, input, { model })).rejects.toMatchObject({ code: 'DELIVERY_INPUT_STORAGE_UNAVAILABLE' });
  expect(await hasPrepared({}, input, { model })).toBe(false);
});
test('owner and feature are part of preparation identity', async () => {
  const { model, env } = await setup();
  expect(await hasPrepared(env, { ...input, userId: 'other' }, { model })).toBe(false);
  expect(await hasPrepared(env, { ...input, featureKey: 'life-book-ai-consultation' }, { model })).toBe(false);
});
test('paid callback enqueues only immutable identifier and outbox survives failed publish', async () => {
  const { model, env, send, intentId, row } = await setup(); send.mockRejectedValueOnce(new Error('queue down'));
  expect(await enqueue(env, input, { model })).toBe(false); expect(row.queuedUntil).toBeNull();
  expect(await enqueue(env, input, { model })).toBe(true); expect(send).toHaveBeenLastCalledWith({ version: 1, intentId });
});
test.each([false, null])('missing or uncertain proof (%s) never starts a provider', async proven => {
  const { model, env, intentId, row } = await setup(), starter = jest.fn();
  const run = processIntent(env, intentId, { model, prove: async () => ({ proven }), adapter: { startPreparedConsultationOnServer: starter } });
  if (proven === null) await expect(run).rejects.toMatchObject({ code: 'PAYMENT_VERIFY_UNAVAILABLE' }); else await expect(run).resolves.toBe('unpaid');
  expect(starter).not.toHaveBeenCalled(); expect(row.state).toBe('awaiting_payment'); expect(row.body.question).toBe('original');
});
test('server bootstrap rechecks exact existing payment and admits once', async () => {
  const { model, env, intentId, row } = await setup(), prove = jest.fn(async () => ({ proven: true, source: 'payment' }));
  const starter = jest.fn(async (_env, intent) => { expect(intent.body.question).toBe('original'); return { status: 202 }; });
  const opts = { model, prove, revoked: async () => false, adapter: { startPreparedConsultationOnServer: starter } };
  expect(await processIntent(env, intentId, opts)).toBe('admitted'); expect(await processIntent(env, intentId, opts)).toBe('admitted');
  expect(starter).toHaveBeenCalledTimes(1); expect(prove).toHaveBeenCalledWith(env, { userId: input.userId, featureKey: input.featureKey, requestId: input.requestId, requireExisting: true });
  expect(row.leaseUntil).toBeNull();
});
test('revoked and expired purchases stay reviewable without generation or deletion', async () => {
  for (const revoked of [true, false]) {
    const { model, env, intentId, row } = await setup(); if (!revoked) row.createdAt = new Date(Date.now() - 7 * 86400000);
    const starter = jest.fn();
    expect(await processIntent(env, intentId, { model, prove: async () => ({ proven: true, source: 'payment' }), revoked: async () => revoked, adapter: { startPreparedConsultationOnServer: starter } })).toBe('review_required');
    expect(starter).not.toHaveBeenCalled(); expect(row.alertPending).toBe(true); expect(row.body.question).toBe('original');
  }
});
test('failed bootstrap preserves original input and may safely retry', async () => {
  const { model, env, intentId, row } = await setup();
  await expect(processIntent(env, intentId, { model, prove: async () => ({ proven: true, source: 'payment' }), revoked: async () => false, adapter: { startPreparedConsultationOnServer: async () => ({ status: 503 }) } })).rejects.toMatchObject({ code: 'ADMISSION_PENDING' });
  expect(row.state).toBe('awaiting_payment'); expect(row.leaseToken).toBe(''); expect(row.body.question).toBe('original');
});
test('dead-letter is an operational hold and never a refund or body deletion', async () => {
  const { model, env, intentId, row } = await setup();
  await markDead(env, intentId, { model });
  expect(row.state).toBe('review_required'); expect(row.alertPending).toBe(true); expect(row.body.question).toBe('original');
  expect(row.refundStatus).toBeUndefined();
});
