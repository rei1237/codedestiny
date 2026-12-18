import { jest } from '@jest/globals';
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: async () => {}, withMongoRetry: async (_env, run) => run() }));
jest.unstable_mockModule('../../worker/lib/ggul-delivery-model.js', () => ({ GgulDeliveryJob: {} }));
jest.unstable_mockModule('../../worker/lib/ggul-delivery-adapters.js', () => ({
  GGUL_QUEUE_SERVICES: ['new-year-ai', 'paid-narrative', 'fortune-tea-house'], readGgulDelivery: jest.fn(async () => ({ status: 'pending' })), resumeGgulDelivery: jest.fn(),
  isTossGgulDelivery: async (_env, _job, row) => row.accessSource === 'toss',
  ggulDeliveryState: row => row?.status === 'generating' ? 'pending' : row?.status || 'missing',
}));
let GGUL_PROVIDER_RETRY_DELAY_SECONDS, enqueueGgulDelivery, consumeGgulDeliveryQueue, consumeGgulDeliveryDeadLetters, dispatchGgulDeliveryOutbox, inGgulDeliveryWorker;
beforeAll(async () => {
  ({ GGUL_PROVIDER_RETRY_DELAY_SECONDS, enqueueGgulDelivery, consumeGgulDeliveryQueue, consumeGgulDeliveryDeadLetters, dispatchGgulDeliveryOutbox } = await import('../../worker/lib/ggul-delivery-queue.js'));
  ({ inGgulDeliveryWorker } = await import('../../worker/lib/ggul-delivery-context.js'));
});
function matches(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some(part => matches(doc, part));
    if (key === '$and') return value.every(part => matches(doc, part));
    if (value && typeof value === 'object' && '$lte' in value) return doc[key] != null && +new Date(doc[key]) <= +new Date(value.$lte);
    return value == null ? doc[key] == null : String(doc[key]) === String(value);
  });
}
const query = value => ({ lean: async () => structuredClone(value), sort() { return this; }, limit() { return this; } });
function store() {
  const docs = [];
  return { docs,
    findById: id => query(docs.find(row => row._id === id)),
    find: filter => query(docs.filter(row => matches(row, filter))),
    updateOne: async (filter, update, options = {}) => {
      let row = docs.find(doc => matches(doc, filter));
      if (!row && options.upsert) { row = { ...filter, ...structuredClone(update.$setOnInsert) }; docs.push(row); }
      if (row) Object.assign(row, structuredClone(update.$set || {}));
      return { modifiedCount: row ? 1 : 0 };
    },
    findOneAndUpdate: (filter, update) => {
      const row = docs.find(doc => matches(doc, filter));
      if (row) Object.assign(row, structuredClone(update.$set));
      return query(row || null);
    },
  };
}
const reference = { service: 'new-year-ai', userId: 'owner', recordId: 'stored-result' };
test('Toss originals never create web jobs; missing or unreadable originals fail before publication', async () => {
  const model = store(), send = jest.fn(), env = { GGUL_DELIVERY_QUEUE: { send } };
  expect(await enqueueGgulDelivery(env, reference, { model, read: async () => ({accessSource:'toss'}) })).toBe(false);
  await expect(enqueueGgulDelivery(env, reference, { model, read: async () => null })).rejects.toThrow('DELIVERY_SOURCE_MISSING');
  await expect(enqueueGgulDelivery(env, reference, { model, read: async () => { throw new Error('unavailable'); } })).rejects.toThrow('unavailable');
  expect(model.docs).toHaveLength(0); expect(send).not.toHaveBeenCalled();
});
const message = id => ({ body: { version: 1, jobId: id }, ack: jest.fn(), retry: jest.fn() });
async function setup(send = jest.fn().mockResolvedValue(undefined)) {
  const model = store(), env = { GGUL_DELIVERY_QUEUE: { send } };
  await enqueueGgulDelivery(env, reference, { model });
  return { model, env, send, job: model.docs[0] };
}
test('duplicate admission retains one original job; message carries no owner or input', async () => {
  const { model, env, send, job } = await setup();
  await enqueueGgulDelivery(env, reference, { model });
  expect(model.docs).toHaveLength(1); expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][0]).toEqual({ version: 1, jobId: job._id, dispatchToken: job.dispatchToken });
});
test('publish outage retains confirmed outbox and the next dispatch repairs it', async () => {
  const { model, env, send, job } = await setup(jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined));
  expect(job.status).toBe('pending'); expect(job.queuedUntil).toBeNull();
  expect(await dispatchGgulDeliveryOutbox(env, { model })).toEqual({ queued: 1 });
  expect(send).toHaveBeenCalledTimes(2);
});
test('reopening a paid result during an active generation keeps the current publication', async () => {
  const { model, env, send, job } = await setup();
  const token = job.dispatchToken;
  job.queuedUntil = null;
  job.leaseUntil = new Date(Date.now() + 120_000);
  await enqueueGgulDelivery(env, reference, { model });
  expect(job.dispatchToken).toBe(token);
  expect(send).toHaveBeenCalledTimes(1);
});
test('admission storage failure fails closed', async () => {
  const model = store(), send = jest.fn(); model.updateOne = async () => { throw new Error('db'); };
  await expect(enqueueGgulDelivery({ GGUL_DELIVERY_QUEUE: { send } }, reference, { model })).rejects.toThrow('db');
  expect(send).not.toHaveBeenCalled();
});
test('one saved wave requeues; duplicated delivery resumes only after its due time', async () => {
  const { model, env, job, send } = await setup();
  let row = { status: 'pending', messages: [] };
  const read = async () => structuredClone(row);
  const resume = jest.fn(async () => { expect(inGgulDeliveryWorker()).toBe(true); row.messages = ['saved']; return { status: 202 }; });
  const first = message(job._id);
  await consumeGgulDeliveryQueue({ messages: [first] }, env, { model, read, resume });
  expect(first.ack).toHaveBeenCalled(); expect(Number.isFinite(+new Date(job.firstSavedAt))).toBe(true); expect(send).toHaveBeenCalledTimes(2);
  const duplicate = message(job._id);
  await consumeGgulDeliveryQueue({ messages: [duplicate] }, env, { model, read, resume });
  expect(resume).toHaveBeenCalledTimes(1); expect(duplicate.ack).toHaveBeenCalled();
});
test.each(['waiting', 'due'])('superseded publication cannot requeue or resume a %s wave', async timing => {
  const { model, env, job, send } = await setup();
  const old = { ...message(job._id), body: send.mock.calls[0][0] };
  job.queuedUntil = null;
  await enqueueGgulDelivery(env, reference, { model });
  expect(old.body.dispatchToken).not.toBe(job.dispatchToken);
  job.nextAttemptAt = new Date(Date.now() + (timing === 'waiting' ? 60_000 : -60_000));
  const read = jest.fn(async () => ({ status: 'pending' })), resume = jest.fn();
  await consumeGgulDeliveryQueue({ messages: [old] }, env, { model, read, resume });
  expect(old.ack).toHaveBeenCalled();
  expect(read).not.toHaveBeenCalled();
  expect(resume).not.toHaveBeenCalled();
  expect(send).toHaveBeenCalledTimes(2);
});
test.each(['dispatchToken', 'nextAttemptAt'])('a changed %s between read and claim preserves the new schedule', async field => {
  const { model, env, job, send } = await setup();
  const msg = { ...message(job._id), body: send.mock.calls[0][0] };
  const claim = model.findOneAndUpdate;
  model.findOneAndUpdate = (filter, update) => {
    if (update.$set?.leaseToken) job[field] = field === 'dispatchToken' ? 'new-publication' : new Date(Date.now() + 60_000);
    return claim(filter, update);
  };
  const read = jest.fn(async () => ({ status: 'pending' }));
  await consumeGgulDeliveryQueue({ messages: [msg] }, env, { model, read });
  expect(read).not.toHaveBeenCalled();
  expect(msg.ack).toHaveBeenCalled();
  expect(msg.retry).not.toHaveBeenCalled();
});
test('HTTP success without a completed stored record never delivers', async () => {
  const { model, env, job } = await setup(), msg = message(job._id);
  await consumeGgulDeliveryQueue({ messages: [msg] }, env, { model, read: async () => ({ status: 'pending' }), resume: async () => ({ status: 200 }) });
  expect(job.status).toBe('pending'); expect(job.completedAt).toBeUndefined();
});

test.each([
  'sections', 'metadata.chapters', 'metadata.celestialDelivery.delivery.parts',
  'llmMeta.delivery.parts', 'llmMeta.refinement.sections', 'llmMeta.checkpoints', 'llmMeta.drafts', 'generationCheckpoint.parts',
])('saved %s checkpoints promptly continue instead of accumulating stall backoff', async path => {
  const { model, env, job } = await setup(); job.stalls = 6;
  const row = { status: 'pending' };
  await consumeGgulDeliveryQueue({ messages: [message(job._id)] }, env, { model, read: async () => structuredClone(row), resume: async () => {
    const keys = path.split('.'), last = keys.pop(); let part = row;
    for (const key of keys) part = part[key] ||= {};
    part[last] = [{ body: 'saved customer narrative' }]; return { status: 202 };
  } });
  expect(job.stalls).toBe(0); expect(Number.isFinite(+new Date(job.firstSavedAt))).toBe(true);
  expect(+job.nextAttemptAt - Date.now()).toBeLessThanOrEqual(1000);
});

test('attempt counters and status changes without saved content are not progress', async () => {
  const { model, env, job } = await setup();
  const row = { status: 'pending', sections: [{ body: '', attempts: 0, status: 'pending' }] };
  await consumeGgulDeliveryQueue({ messages: [message(job._id)] }, env, { model, read: async () => structuredClone(row), resume: async () => {
    row.sections[0].attempts++; row.sections[0].status = 'failed'; return { status: 202 };
  } });
  expect(job.stalls).toBe(1); expect(job.firstSavedAt).toBeUndefined();
});

// A2 (2026-12-03): 검증 거부는 짧게, 제공자 장애는 지수 백오프. 헤더가 없는 다른 서비스의 회전은 그대로다.
const retried = kind => async () => ({ status: 202, headers: new Headers(kind ? { 'X-Ggul-Delivery-Retry': kind } : {}) });
test.each([[undefined], ['provider'], ['Provider-ish']])('retry kind %p keeps the exponential stall backoff', async kind => {
  const { model, env, job } = await setup();
  await consumeGgulDeliveryQueue({ messages: [message(job._id)] }, env, { model, read: async () => ({ status: 'pending' }), resume: retried(kind) });
  expect(job.stalls).toBe(1); expect(job).not.toHaveProperty('qualityStalls');
  expect(+job.nextAttemptAt - Date.now()).toBeGreaterThan(55000);
});
test('a quality retry waits seconds without growing stalls, is bounded, and resets on progress', async () => {
  const { model, env, job } = await setup(); job.stalls = 3;
  const row = { status: 'pending' }, read = async () => structuredClone(row), consume = resume => consumeGgulDeliveryQueue({ messages: [message(job._id)] }, env, { model, read, resume });
  await consume(retried('quality'));
  expect(job.stalls).toBe(3); expect(job.qualityStalls).toBe(1); expect(+job.nextAttemptAt - Date.now()).toBeLessThanOrEqual(10000);
  Object.assign(job, { qualityStalls: 12, nextAttemptAt: new Date(0), queuedUntil: null });
  await consume(retried('quality'));
  expect(job.stalls).toBe(4); expect(job.qualityStalls).toBe(12); expect(+job.nextAttemptAt - Date.now()).toBeGreaterThan(400000);
  Object.assign(job, { nextAttemptAt: new Date(0), queuedUntil: null });
  await consume(async () => { row.sections = [{ body: 'saved' }]; return { status: 202 }; });
  expect(job.stalls).toBe(0); expect(job.qualityStalls).toBe(0);
});
test.each(['completed', 'cancelled', 'review_required'])('stored %s is terminal and never calls LLM', async status => {
  const { model, env, job } = await setup(), msg = message(job._id), resume = jest.fn();
  await consumeGgulDeliveryQueue({ messages: [msg] }, env, { model, read: async () => ({ status }), resume });
  expect(resume).not.toHaveBeenCalled(); expect(job.status).toBe(status); expect(msg.ack).toHaveBeenCalled();
});
test('expired generation retains an operational review job without calling provider', async () => {
  const { model, env, job } = await setup(); job.expiresAt = new Date(0); const resume = jest.fn();
  await consumeGgulDeliveryQueue({ messages: [message(job._id)] }, env, { model, read: async () => ({ status: 'pending' }), resume });
  expect(resume).not.toHaveBeenCalled(); expect(job.status).toBe('review_required'); expect(model.docs).toHaveLength(1);
});
test('live lease delays delivery without spending transport retries', async () => {
  const { model, env, job } = await setup(); job.leaseUntil = new Date(Date.now() + 300000);
  const msg = message(job._id), read = jest.fn();
  await consumeGgulDeliveryQueue({ messages: [msg] }, env, { model, read });
  expect(read).not.toHaveBeenCalled(); expect(msg.ack).toHaveBeenCalled(); expect(msg.retry).not.toHaveBeenCalled();
});
test('checkpoint reread failure keeps transport retry and releases only its own lease', async () => {
  const { model, env, job } = await setup(), msg = message(job._id);
  const read = jest.fn().mockResolvedValueOnce({ status: 'pending' }).mockRejectedValueOnce(new Error('storage'));
  await consumeGgulDeliveryQueue({ messages: [msg] }, env, { model, read, resume: async () => ({ status: 200 }) });
  expect(msg.ack).not.toHaveBeenCalled(); expect(msg.retry).toHaveBeenCalled(); expect(job.leaseToken).toBe(''); expect(job.completedAt).toBeUndefined();
  expect(msg.retry).toHaveBeenCalledWith({ delaySeconds: 180 });
});
test('provider 5xx waits 180s on both the transport retry and the durable outbox schedule', async () => {
  expect(GGUL_PROVIDER_RETRY_DELAY_SECONDS).toBe(180);
  const { model, env, job } = await setup(), msg = message(job._id), started = Date.now();
  await consumeGgulDeliveryQueue({ messages: [msg] }, env, { model, read: async () => ({ status: 'pending' }), resume: async () => ({ status: 503 }) });
  expect(msg.ack).not.toHaveBeenCalled(); expect(msg.retry).toHaveBeenCalledWith({ delaySeconds: 180 });
  expect(job.code).toBe('PROVIDER_OR_STORAGE_PENDING'); expect(+job.nextAttemptAt - started).toBeGreaterThanOrEqual(180000);
});
test('a failed republication after a saved schedule keeps the short transport retry', async () => {
  const send = jest.fn().mockResolvedValueOnce(undefined).mockRejectedValue(new Error('queue'));
  const { model, env, job } = await setup(send), msg = message(job._id);
  await consumeGgulDeliveryQueue({ messages: [msg] }, env, { model, read: async () => ({ status: 'pending' }), resume: async () => ({ status: 429 }) });
  expect(msg.retry).toHaveBeenCalledWith({ delaySeconds: 30 });
});
test('another owner cannot share a delivery id', async () => {
  const { model, env, job } = await setup();
  await enqueueGgulDelivery(env, { ...reference, userId: 'other' }, { model });
  expect(model.docs).toHaveLength(2); expect(model.docs[1]._id).not.toBe(job._id);
});

test.each(['unpaid', 'admitted', 'review_required', 'busy'])('prepared %s admission does not consume transport retries', async outcome => {
  const send = jest.fn(), processPrepared = jest.fn().mockResolvedValue(outcome);
  const msg = {body:{version:1,intentId:'a'.repeat(64)},ack:jest.fn(),retry:jest.fn()};
  await consumeGgulDeliveryQueue({messages:[msg]},{GGUL_DELIVERY_QUEUE:{send}},{processPrepared});
  expect(msg.ack).toHaveBeenCalled(); expect(msg.retry).not.toHaveBeenCalled();
  expect(send).toHaveBeenCalledTimes(outcome==='busy'?1:0);
});

test('prepared admission outage retries without acknowledging an unconfirmed result', async () => {
  const msg = {body:{version:1,intentId:'a'.repeat(64)},ack:jest.fn(),retry:jest.fn()};
  await consumeGgulDeliveryQueue({messages:[msg]},{},{processPrepared:async()=>{throw Error('db');}});
  expect(msg.ack).not.toHaveBeenCalled(); expect(msg.retry).toHaveBeenCalledWith({ delaySeconds: 180 });
});
test('paid order dispatch outage retries after the provider delay', async () => {
  const msg = {body:{version:1,paidOrderId:'cd'+'a'.repeat(38)},ack:jest.fn(),retry:jest.fn()};
  await consumeGgulDeliveryQueue({messages:[msg]},{},{dispatchOrder:async()=>{throw Error('db');}});
  expect(msg.ack).not.toHaveBeenCalled(); expect(msg.retry).toHaveBeenCalledWith({ delaySeconds: 180 });
});

test('a held job reopens only after the existing service explicitly accepts a later manual retry', async () => {
  const { model, env, job, send } = await setup(); job.status = 'review_required'; job.updatedAt = new Date(Date.now() - 10000);
  await enqueueGgulDelivery(env, reference, { model, read: async () => ({ status: 'pending' }) });
  expect(job.status).toBe('review_required'); expect(send).toHaveBeenCalledTimes(1);
  await enqueueGgulDelivery(env, reference, { model, read: async () => ({ status: 'pending', llmMeta: { retryable: { reopenedAt: new Date() } } }) });
  expect(job.status).toBe('pending'); expect(send).toHaveBeenCalledTimes(2);
});

test('a server accepted master-love retry releases its held queue job', async () => {
  const { model, env, job, send } = await setup(); job.status = 'review_required'; job.updatedAt = new Date(Date.now() - 10000);
  await enqueueGgulDelivery(env, reference, { model, read: async () => ({ status: 'pending', deliveryMeta: { retryable: { reopenedAt: new Date() } } }) });
  expect(job.status).toBe('pending'); expect(send).toHaveBeenCalledTimes(2);
});

test.each(['active', 'progressed', 'republished', 'legacy'])('late dead letter preserves %s work for the durable outbox', async kind => {
  const { model, env, job } = await setup();
  const msg = { ...message(job._id), timestamp: new Date(Date.now() - 600000) };
  msg.body.dispatchToken = job.dispatchToken;
  job.updatedAt = new Date(Date.now() - 1200000);
  if (kind === 'active') job.leaseUntil = new Date(Date.now() + 300000);
  if (kind === 'progressed') job.lastProgressAt = new Date();
  if (kind === 'republished') msg.body.dispatchToken = 'old-publication';
  if (kind === 'legacy') delete msg.body.dispatchToken;
  const read = jest.fn();
  await consumeGgulDeliveryDeadLetters({ messages: [msg] }, env, { model, read });
  expect(job.status).toBe('pending'); expect(read).not.toHaveBeenCalled(); expect(msg.ack).toHaveBeenCalled();
});

test.each(['pending','completed','cancelled'])('current dead letter retains the original %s outcome', async status => {
  const { model, env, job } = await setup();
  job.updatedAt = new Date(Date.now() - 1200000);
  const msg = { ...message(job._id), timestamp: new Date(Date.now() - 600000) };
  msg.body.dispatchToken = job.dispatchToken;
  await consumeGgulDeliveryDeadLetters({ messages: [msg] }, env, { model, read: async () => ({ status }) });
  expect(job.status).toBe(status === 'pending' ? 'review_required' : status);
  expect(msg.ack).toHaveBeenCalled();
});

test('only a newly restored paid tea checkpoint reopens an untouched review job once, within its deadline', async () => {
  const model = store(), send = jest.fn().mockResolvedValue(undefined), env = { GGUL_DELIVERY_QUEUE: { send } };
  const ref = { ...reference, service: 'fortune-tea-house' };
  const now = Date.now();
  const row = { status: 'generating', resultId: ref.recordId, userId: ref.userId,
    deliveryRequestId: 'original', generationCheckpoint: { requestBody: {} } };
  const enqueue = () => enqueueGgulDelivery(env, ref, { model, read: async () => row, now });
  await enqueue();
  const job = model.docs[0], deadline = job.expiresAt;
  Object.assign(job, { status: 'review_required', code: 'DELIVERY_REVIEW_REQUIRED', updatedAt: new Date(now - 1000) });
  await enqueue();
  row.generationCheckpoint.recoveredAt = new Date(now - 500);
  for (const [target, field, value] of [
    [row, 'userId', 'other'], [row, 'resultId', 'another'], [row, 'revokedAt', new Date()],
    [job, 'code', 'QUEUE_RETRIES_EXHAUSTED'], [job, 'firstSavedAt', new Date()], [job, 'expiresAt', new Date(now - 1)],
  ]) {
    const original = target[field];
    target[field] = value;
    await enqueue();
    expect(job.status).toBe('review_required');
    target[field] = original;
  }
  expect(send).toHaveBeenCalledTimes(1);
  await enqueue();
  expect(job.status).toBe('pending');
  expect(job.expiresAt).toEqual(deadline);
  Object.assign(job, { status: 'review_required', code: 'DELIVERY_REVIEW_REQUIRED' });
  await enqueue();
  expect(job.status).toBe('review_required');
  expect(send).toHaveBeenCalledTimes(2);
});
