import { jest } from '@jest/globals';
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: async () => {}, withMongoRetry: async (_env, run) => run() }));
jest.unstable_mockModule('../../worker/lib/ggul-prepared-model.js', () => ({ GgulPreparedDelivery: {} }));
jest.unstable_mockModule('../../worker/lib/paid-narrative-delivery.js', () => ({ cleanPaidNarrativeBody: ({ accessToken, ...body }) => body }));
jest.unstable_mockModule('../../worker/lib/nakshatra-paid-access.js', () => ({ verifyPerUsePayment: () => { throw new Error('test must inject proof'); } }));
jest.unstable_mockModule('../../worker/lib/paid-result-revocation.js', () => ({ isPaidResultRevoked: () => { throw new Error('test must inject revocation'); } }));
let register, assertInput, processIntent, enqueue, hasPrepared, markDead, supports, listStatuses;
beforeAll(async () => {
  const api = await import('../../worker/lib/ggul-prepared-delivery.js');
  ({ registerPreparedGgulDelivery: register, assertPreparedGgulInput: assertInput, processPreparedGgulDelivery: processIntent,
    enqueuePreparedGgulPurchase: enqueue, hasPreparedGgulPurchase: hasPrepared, markPreparedGgulDeadLetter: markDead, supportsPreparedGgulFeature: supports, listPreparedGgulStatuses: listStatuses } = api);
});
const q = value => ({ lean: async () => structuredClone(value), sort() { return this; }, select() { return this; }, limit(n) { return q(value.slice(0, n)); } });
function matches(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$and') return value.every(f => matches(doc, f));
    if (key === '$or') return value.some(f => matches(doc, f));
    if (value && typeof value === 'object' && !(value instanceof Date)) return Object.entries(value).every(([op, arg]) =>
      op === '$ne' ? (arg == null ? doc[key] != null : doc[key] !== arg) : op === '$in' ? arg.includes(doc[key]) : op === '$lte' ? doc[key] != null && +new Date(doc[key]) <= +new Date(arg)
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
  expect(await enqueue(env, input, { model })).toBe(true); expect(send).toHaveBeenLastCalledWith({ version: 1, intentId, dispatchToken: row.dispatchToken });
});
test.each([false, null])('missing or uncertain proof (%s) never starts a provider', async proven => {
  const { model, env, intentId, row } = await setup(), starter = jest.fn();
  const run = processIntent(env, intentId, { model, prove: async () => ({ proven }), adapter: { startPreparedConsultationOnServer: starter } });
  if (proven === null) await expect(run).rejects.toMatchObject({ code: 'PAYMENT_VERIFY_UNAVAILABLE' }); else await expect(run).resolves.toBe('unpaid');
  expect(starter).not.toHaveBeenCalled(); expect(row.state).toBe('awaiting_payment'); expect(row.body.question).toBe('original');
});
test('server bootstrap rechecks exact existing payment and admits once', async () => {
  const { model, env, intentId, row } = await setup(), prove = jest.fn(async () => ({ proven: true, source: 'payment' }));
  const starter = jest.fn(async (_env, intent) => { expect(intent.body.question).toBe('original'); return new Response(JSON.stringify({ ok: true, sessionId: "stored-session" }), { status: 202 }); });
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
  await enqueue(env, input, { model });
  await markDead(env, intentId, { model, dispatchToken: row.dispatchToken, messageTimestamp: new Date() });
  expect(row.state).toBe('review_required'); expect(row.alertPending).toBe(true); expect(row.body.question).toBe('original');
  expect(row.refundStatus).toBeUndefined();
});

test('unpaid rechecks back off up to one day and paid callback wakes immediately', async () => {
  const { model, env, intentId, row } = await setup();
  const opts = { model, prove: async () => ({ proven: false }) };
  for (let i = 0; i < 12; i++) {
    const before = Date.now();
    await processIntent(env, intentId, opts);
    const expected = Math.min(86400000, 600000 * 2 ** Math.min(i, 8));
    expect(+row.nextAttemptAt - before).toBeGreaterThanOrEqual(expected);
    expect(+row.nextAttemptAt - before).toBeLessThan(expected + 2000);
  }
  expect(row.unpaidAttempts).toBe(12);
  await enqueue(env, input, { model });
  expect(+row.nextAttemptAt).toBeLessThanOrEqual(Date.now());
  expect(row.body.question).toBe('original');
});
test('unpaid null timestamp is never displayed as a paid pending result', async () => {
  const { model, env, row } = await setup(); row.paidConfirmedAt = null;
  expect(await listStatuses(env, input.userId, { model })).toEqual([]);
  row.paidConfirmedAt = new Date();
  expect(await listStatuses(env, input.userId, { model })).toHaveLength(1);
});
test.each(['sukuyo-compatibility-ai','nakshatra-ai-consultation','human-design-report','destiny-compass-deep-report','relationship-boundary-test','premium-naming-prompt','heukwol-warning-consultation','tarot-celestial-harmony','saju_ai_question_prompt','karma-destiny-ai-consultation','fortune-tea-house-tarot-consultation','fortune-tea-house-saju-joint-consultation','master-love-codex','master-love-codex-compat','fusion-fortune-consultation','ziwei-deep-pdf'])('registered native product %s requires immutable preparation', feature => { expect(supports(feature)).toBe(true); });

test.each([new Response(JSON.stringify({ ok: false }), { status: 200 }), new Response('not json', { status: 202 }), new Response(null, { status: 202 })])('HTTP success without explicit saved admission stays retryable', async response => {
  const { model, env, intentId, row } = await setup();
  await expect(processIntent(env, intentId, { model, prove: async () => ({ proven: true, source: 'payment' }), revoked: async () => false,
    adapter: { startPreparedConsultationOnServer: async () => response } })).rejects.toMatchObject({ code: 'ADMISSION_PENDING' });
  expect(row.state).toBe('awaiting_payment'); expect(row.body.question).toBe('original'); expect(row.leaseUntil).toBeNull();
});


test.each(['republished', 'payment-confirmed', 'backoff-progress', 'live-lease', 'legacy', 'invalid-time', 'admitted'])('stale prepared dead letter preserves %s', async kind => {
  const { model, env, intentId, row } = await setup();
  await enqueue(env, input, { model });
  const messageTimestamp = new Date(), dispatchToken = row.dispatchToken;
  if (kind === 'republished') row.dispatchToken = 'new-publication';
  if (kind === 'payment-confirmed') row.paidConfirmedAt = new Date(+messageTimestamp + 1000);
  if (kind === 'backoff-progress') row.updatedAt = new Date(+messageTimestamp + 1000);
  if (kind === 'live-lease') row.leaseUntil = new Date(Date.now() + 60000);
  if (kind === 'admitted') row.state = 'admitted';
  await markDead(env, intentId, { model, dispatchToken: kind === 'legacy' ? undefined : dispatchToken,
    messageTimestamp: kind === 'invalid-time' ? 'bad-date' : messageTimestamp });
  expect(row.state).toBe(kind === 'admitted' ? 'admitted' : 'awaiting_payment');
  expect(row.alertPending).toBeUndefined(); expect(row.body.question).toBe('original');
});

test('prepared DLQ compare-and-set preserves payment confirmed after the snapshot', async () => {
  const { model, env, intentId, row } = await setup();
  await enqueue(env, input, { model });
  const update = model.updateOne;
  model.updateOne = async (...args) => { row.paidConfirmedAt = new Date(Date.now() + 1000); return update(...args); };
  await markDead(env, intentId, { model, dispatchToken: row.dispatchToken, messageTimestamp: new Date() });
  expect(row.state).toBe('awaiting_payment'); expect(row.alertPending).toBeUndefined();
});

test('a competing request is not proof of durable admission', async () => {
  const { model, env, intentId, row } = await setup();
  const adapter = { startPreparedConsultationOnServer: jest.fn()
    .mockResolvedValueOnce(Response.json({ ok: true, busy: true, resultId: 'original' }, { status: 202 }))
    .mockResolvedValueOnce(Response.json({ ok: true, resultId: 'original' }, { status: 202 })) };
  const options = { model, prove: async () => ({ proven: true, source: 'payment' }), revoked: async () => false, adapter };
  expect(await processIntent(env, intentId, options)).toBe('busy');
  expect(row.state).toBe('awaiting_payment');
  expect(row.leaseUntil).toBeNull();
  expect(await processIntent(env, intentId, options)).toBe('admitted');
  expect(row.resultRecordId).toBe('original');
});

test('active publications and leases cannot crowd out other due purchases', async () => {
  const { dispatchPreparedGgulOutbox } = await import('../../worker/lib/ggul-prepared-delivery.js');
  const { model, env, row, send, intentId } = await setup();
  row.nextAttemptAt = new Date(Date.now() - 5000);
  const active = new Date(Date.now() + 60000);
  for (let i = 0; i < 20; i++) model.docs.unshift({ ...row, _id: 'prior-' + i, requestId: 'prior-' + i,
    ...(i % 2 ? { leaseUntil: active } : { queuedUntil: active }) });
  expect(await dispatchPreparedGgulOutbox(env, { model })).toEqual({ queued: 1 });
  expect(send).toHaveBeenCalledWith(expect.objectContaining({ intentId }));
});
// 2026-12-24 흑월 결제 "Internal server error": 준비 단계 거절이 일반 Error 라 handleRouteError 가 500 으로 뭉갰다.
// 거절은 상태 코드와 사람이 읽을 안내를 그대로 화면까지 가져가야 한다.
test('preparation refusals keep their status and message through the route error handler', async () => {
  const { handleRouteError } = await import('../../worker/lib/http.js');
  const model = store(), env = { GGUL_DELIVERY_QUEUE: {} }, at = Date.now();
  for (let i = 0; i < 20; i++) model.docs.push({ _id: 'p' + i, userId: 'owner', state: 'awaiting_payment', createdAt: new Date(at - 60000), inputHash: 'h' + i });
  const pending = await register(env, input, { model, now: at }).catch(e => e);
  expect(pending).toMatchObject({ code: 'TOO_MANY_PENDING_REQUESTS', status: 429 });
  const res = await handleRouteError(pending);
  expect(res.status).toBe(429);
  const body = await res.json();
  expect(body).toMatchObject({ ok: false, code: 'TOO_MANY_PENDING_REQUESTS' });
  expect(body.message).not.toMatch(/internal/i);
  const broken = store(); broken.updateOne = async () => { throw new Error('db unavailable'); };
  const storage = await register(env, input, { model: broken }).catch(e => e);
  const storageRes = await handleRouteError(storage);
  expect(storageRes.status).toBe(503);
  expect((await storageRes.json()).code).toBe('DELIVERY_INPUT_STORAGE_UNAVAILABLE');
  const changed = await register(env, { ...input, inputHash: 'other' }, { model: (() => { const m = store(); m.docs.push({ _id: 'x', inputHash: 'z' }); m.findById = () => q({ inputHash: 'z' }); return m; })() }).catch(e => e);
  expect((await handleRouteError(changed)).status).toBe(409);
});
