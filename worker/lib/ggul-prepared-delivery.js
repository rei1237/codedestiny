import { createHash, randomUUID } from 'node:crypto';
import { connectDb, withMongoRetry } from './db.js';
import { GgulPreparedDelivery } from './ggul-prepared-model.js';


import { getAmbientAiLocale, runWithAiLocale } from './ai-locale-context.js';

import { BRAND_FACTS } from '../../lib/brand/brand-facts.mjs';

const PRODUCTS = Object.freeze({
  'new-year-ai-consultation': 'new-year-ai',
  'life-book-ai-consultation': 'life-book-ai', 'life-fortune-ai-consultation': 'life-book-ai',
  'saju-compat-premium': 'saju-compat-premium', 'astrology-ai-consultation': 'astrology-ai',
  'vedic-ai-consultation': 'vedic-ai', 'ziwei-ai-consultation': 'ziwei-ai',
  'love-secret-ai-consultation': 'love-secret-ai', 'neo-operation-room-consultation': 'neo-operation-room',
});
const LOADERS = {
  'new-year-ai': () => import('../routes/new-year-ai.js'), 'life-book-ai': () => import('../routes/life-book-ai.js'),
  'saju-compat-premium': () => import('../routes/saju-compat-premium.js'), 'astrology-ai': () => import('../routes/astrology-ai.js'),
  'vedic-ai': () => import('../routes/vedic-ai.js'), 'ziwei-ai': () => import('../routes/ziwei-ai.js'),
  'love-secret-ai': () => import('../routes/love-secret-ai.js'), 'neo-operation-room': () => import('../routes/neo-operation-room.js'),
};
const key = ({ userId, featureKey, requestId }) => createHash('sha256').update(JSON.stringify([String(userId), featureKey, requestId])).digest('hex');
const failure = (code, status = 503) => Object.assign(new Error('상담 정보를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'), { code, status, payload: { ok: false, reason: code } });
export const supportsPreparedGgulFeature = featureKey => Boolean(PRODUCTS[featureKey]);
export const supportedPreparedGgulFeature = supportsPreparedGgulFeature;
export function preparedGgulRequest(env, intent, path) {
  return new Request(new URL(path, BRAND_FACTS.service.siteUrl), { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...intent.body, requestId: intent.requestId, idempotencyKey: intent.requestId, locale: intent.locale }) });
}

export async function hasPreparedGgulPurchase(env, purchase, options = {}) {
  const model = options.model || GgulPreparedDelivery;
  return Boolean(await withMongoRetry(env, () => model.exists({ _id: key(purchase), userId: String(purchase.userId),
    featureKey: purchase.featureKey, requestId: purchase.requestId, state: { $in: ['awaiting_payment', 'admitted'] },
    createdAt: { $gte: new Date(Date.now() - 6 * 86400000) } })));
}

// Called only after the service's own validation and authentication, before any
// access function that can consume quota or open checkout. The same input hash
// is checked again by start; payment metadata never replaces the original body.
export async function registerPreparedGgulDelivery(env, input, options = {}) {
  if (!env.GGUL_DELIVERY_QUEUE) return;
  const { service, userId, featureKey, requestId, inputHash, body } = input;
  if (PRODUCTS[featureKey] !== service || !userId || !inputHash || typeof requestId !== 'string' || requestId.length < 12) throw failure('DELIVERY_INPUT_INVALID', 400);
  const model = options.model || GgulPreparedDelivery, at = new Date(options.now ?? Date.now()), _id = key(input);
  await (options.connectDb || connectDb)(env);
  const existing = await withMongoRetry(env, () => model.findById(_id).lean());
  if (existing && existing.inputHash !== inputHash) throw failure('INPUT_MISMATCH', 409);
  if (!existing) {
    const active = await withMongoRetry(env, () => model.countDocuments({ userId: String(userId), state: 'awaiting_payment', createdAt: { $gte: new Date(at.getTime() - 86400000) } }));
    if (active >= 20) throw failure('TOO_MANY_PENDING_REQUESTS', 429);
    const { cleanPaidNarrativeBody } = await import('./paid-narrative-delivery.js');
    try {
      await withMongoRetry(env, () => model.updateOne({ _id }, { $setOnInsert: {
        service, userId: String(userId), featureKey, requestId, inputHash, body: cleanPaidNarrativeBody(body),
        locale: getAmbientAiLocale() || body.locale || 'ko', state: 'awaiting_payment', createdAt: at, updatedAt: at,
        nextAttemptAt: new Date(at.getTime() + 300000), queuedUntil: null, leaseUntil: null,
      } }, { upsert: true }), { retries: 0 });
    } catch (error) { if (error?.code !== 11000) throw failure('DELIVERY_INPUT_STORAGE_UNAVAILABLE'); }
  }
  const confirmed = await withMongoRetry(env, () => model.findById(_id).lean());
  if (!confirmed || confirmed.userId !== String(userId) || confirmed.featureKey !== featureKey || confirmed.inputHash !== inputHash) throw failure('INPUT_MISMATCH', 409);
  return { intentId: _id };
}

export async function assertPreparedGgulInput(env, input, options = {}) {
  if (!env.GGUL_DELIVERY_QUEUE || !PRODUCTS[input.featureKey]) return;
  const model = options.model || GgulPreparedDelivery;
  const existing = await withMongoRetry(env, () => model.findById(key(input)).lean());
  if (existing && existing.inputHash !== input.inputHash) throw failure('INPUT_MISMATCH', 409);
}

export async function enqueuePreparedGgulPurchase(env, purchase, options = {}) {
  if (!env.GGUL_DELIVERY_QUEUE || !PRODUCTS[purchase?.featureKey] || !purchase.userId || !purchase.requestId) return false;
  const model = options.model || GgulPreparedDelivery, _id = key(purchase), now = new Date();
  const intent = await withMongoRetry(env, () => model.findOneAndUpdate({ _id, state: 'awaiting_payment',
    $or: [{ queuedUntil: null }, { queuedUntil: { $lte: now } }],
  }, { $set: { queuedUntil: new Date(now.getTime() + 330000), nextAttemptAt: now } }, { new: true }).lean(), { retries: 0 });
  if (!intent) return false;
  try { await env.GGUL_DELIVERY_QUEUE.send({ version: 1, intentId: _id }); return true; }
  catch {
    await withMongoRetry(env, () => model.updateOne({ _id, queuedUntil: intent.queuedUntil }, { $set: { queuedUntil: null } }), { retries: 0 });
    return false;
  }
}

export async function processPreparedGgulDelivery(env, intentId, options = {}) {
  if (!env.GGUL_DELIVERY_QUEUE || !/^[a-f0-9]{64}$/.test(intentId || '')) return 'review_required';
  const model = options.model || GgulPreparedDelivery, now = new Date(), token = randomUUID();
  await (options.connectDb || connectDb)(env);
  let intent = await withMongoRetry(env, () => model.findById(intentId).lean());
  if (!intent || intent.state === 'review_required') return 'review_required';
  if (intent.state === 'admitted') return 'admitted';
  if (new Date(intent.leaseUntil || 0) > now) return 'busy';
  intent = await withMongoRetry(env, () => model.findOneAndUpdate({ _id: intentId, state: 'awaiting_payment',
    $or: [{ leaseUntil: null }, { leaseUntil: { $lte: now } }],
  }, { $set: { leaseToken: token, leaseUntil: new Date(now.getTime() + 330000), queuedUntil: null } }, { new: true }).lean(), { retries: 0 });
  if (!intent) return 'busy';
  const owner = { _id: intentId, leaseToken: token };
  try {
    const proof = await (options.prove || (await import('./nakshatra-paid-access.js')).verifyPerUsePayment)(env, { userId: intent.userId, featureKey: intent.featureKey, requestId: intent.requestId, requireExisting: true });
    if (proof.proven === null) throw failure('PAYMENT_VERIFY_UNAVAILABLE');
    if (!proof.proven || proof.source === 'admin') {
      await withMongoRetry(env, () => model.updateOne(owner, { $set: { nextAttemptAt: new Date(Date.now() + 600000) } }), { retries: 0 });
      return 'unpaid';
    }
    await withMongoRetry(env, () => model.updateOne(owner, { $set: { paidConfirmedAt: intent.paidConfirmedAt || new Date() } }), { retries: 0 });
    const { isPaidResultRevoked } = await import('./paid-result-revocation.js');
    const revoked = await (options.revoked || ((env, intent) => withMongoRetry(env, () => isPaidResultRevoked(intent.userId, intent.featureKey, [intent.requestId]))))(env, intent);
    if (revoked || Date.now() - new Date(intent.createdAt).getTime() >= 6 * 86400000) {
      await withMongoRetry(env, () => model.updateOne(owner, { $set: { state: 'review_required', alertPending: true, code: revoked ? 'PAYMENT_REVOKED' : 'ADMISSION_WINDOW_EXPIRED' } }), { retries: 0 });
      return 'review_required';
    }
    const adapter = options.adapter || await LOADERS[intent.service]();
    const response = await runWithAiLocale(intent.locale, () => adapter.startPreparedConsultationOnServer(env, intent));
    if (!response || ![200, 202].includes(response.status)) throw failure('ADMISSION_PENDING');
    await withMongoRetry(env, () => model.updateOne(owner, { $set: { state: 'admitted', admittedAt: new Date(), updatedAt: new Date(), code: '' } }), { retries: 0 });
    const confirmed = await withMongoRetry(env, () => model.findById(intentId).lean());
    if (confirmed?.state !== 'admitted') throw failure('ADMISSION_SAVE_UNCONFIRMED');
    return 'admitted';
  } finally {
    await withMongoRetry(env, () => model.updateOne(owner, { $set: { leaseToken: '', leaseUntil: null } }), { retries: 0 }).catch(() => {});
  }
}

export async function dispatchPreparedGgulOutbox(env, options = {}) {
  if (!env.GGUL_DELIVERY_QUEUE) return { queued: 0 };
  const model = options.model || GgulPreparedDelivery;
  await (options.connectDb || connectDb)(env);
  const intents = await withMongoRetry(env, () => model.find({ state: 'awaiting_payment', nextAttemptAt: { $lte: new Date() } }).sort({ nextAttemptAt: 1 }).limit(20).lean());
  let queued = 0;
  for (const intent of intents) if (await enqueuePreparedGgulPurchase(env, intent, { model })) queued++;
  return { queued };
}

export async function markPreparedGgulDeadLetter(env, intentId, options = {}) {
  const model = options.model || GgulPreparedDelivery;
  await (options.connectDb || connectDb)(env);
  await withMongoRetry(env, () => model.updateOne({ _id: intentId, state: 'awaiting_payment' }, {
    $set: { state: 'review_required', code: 'ADMISSION_DEAD_LETTER', alertPending: true, queuedUntil: null, updatedAt: new Date() },
  }), { retries: 0 });
}

export async function listPreparedGgulStatuses(env, userId, { limit = 20, model = GgulPreparedDelivery } = {}) {
  const rows = await withMongoRetry(env, () => model.find({ userId: String(userId), state: { $in: ['awaiting_payment', 'review_required'] }, paidConfirmedAt: { $exists: true } })
    .select('_id service state code createdAt').sort({ createdAt: -1 }).limit(Math.min(50, Math.max(1, limit))).lean());
  // Waiting for payment is not described as paid or as generation in progress.
  return rows.map(row => ({ id: String(row._id), service: row.service, status: row.state === 'awaiting_payment' ? 'pending' : 'review_required', code: row.code || '', createdAt: row.createdAt }));
}
