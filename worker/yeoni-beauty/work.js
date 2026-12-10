import { SAME_DAY_DELIVERY, consultationDeliveryFields } from '../../lib/consultation-delivery.mjs';
import { YEONI_BEAUTY_PRODUCT as PRODUCT } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { matchesYeoniBeautySaleTerms, YEONI_BEAUTY_SALE_TERMS } from '../../lib/lifestyle/yeoni-beauty-sale.mjs';
import { Payment, User } from '../lib/models.js';
import { createPaymentContext, withPaymentDb } from '../payments/db.js';
import { findPassUsageEvidence } from '../payments/passes.js';
import { findMoonstoneSpendEvidence } from '../lib/moonstone-spend-proof.js';
import { BeautyOrder, beautyIdentity, beautyOrderId, beautyPaidStatuses, readBeautyDirectProof } from './billing.js';
import { createBeautyGeminiPlanner, generateAuraResult, generateBeautyResult, isSavedBeautyResult } from './generation.js';

const MAX_ATTEMPTS = 2;
const RETRY_MS = 60000;
const LEASE_MS = 90000;
// A failed order is refunded without waiting for the buyer. The cancel button only makes it sooner.
const FAILED_REFUND_AFTER_MS = 30 * 60000;
const FAILED_REFUND_RECHECK_MS = 10 * 60000;
const FAILED_REFUND_BATCH = 4;
const statesBeforeDelivery = ['queued', 'generating', 'failed'];
const bad = (status, code) => ({ status, data: { ok: false, code } });
const ok = data => ({ status: 200, data: { ok: true, ...data } });
const spec = { featureKey: PRODUCT.key };
const plannedCost = (row, key) => Number(row.purchase?.[key]);
const clock = deps => deps.now?.() || new Date();
const newView = (env, deps, route) => {
  const ctx = createPaymentContext({ route });
  return fn => (deps.withDb || withPaymentDb)(env, ctx, fn);
};

export async function readBeautyFunding(db, row, deps = {}) {
  if (!row || row.featureKey !== PRODUCT.key) return null;
  if (row.purchase.method === 'single_purchase') return (deps.readDirectProof || readBeautyDirectProof)(db, row);
  if (row.purchase.method === 'membership_pass') {
    const pass = await (deps.findPass || findPassUsageEvidence)(db, String(row.userId), PRODUCT.key, row.id);
    if (pass && pass.kind === 'deduct' && Number(pass.delta) === 0 && ['PASS','FAMILY'].includes(pass.metadata?.accessMethod)
      && !pass.metadata?.passBudgetExempt && Number(pass.metadata?.coinCost) === plannedCost(row, 'passCost')
      && pass.metadata?.passCycleKey && (!row.payment?.ref || row.payment.ref === String(pass._id))) return { ref: String(pass._id), pass };
  }
  if (row.purchase.method === 'moonlight_stone') {
    const monthly = await (deps.findMonthly || findMoonstoneSpendEvidence)(null, { db, userId: row.userId,
      featureKeys: [PRODUCT.key], tokens: [row.id], includeFundingTime: true, minimumAmount: plannedCost(row, 'monthlyCost') });
    if (monthly?.sourceId === row.id && monthly.amount === plannedCost(row, 'monthlyCost')
      && (!row.payment?.ref || row.payment.ref === monthly.ledgerId)) return { ref: monthly.ledgerId, monthly };
  }
  return null;
}

async function publish(env, owner, id, delaySeconds = 0) {
  if (!env.YEONGNYANGI_QUEUE) return false;
  try {
    await env.YEONGNYANGI_QUEUE.send({ beautyRequestId: id, userId: String(owner) }, { delaySeconds });
    return true;
  } catch { return false; } // Durable paid rows are the outbox.
}

export function enqueueBeautyPayment(env, order) {
  if (order?.featureKey !== PRODUCT.key || !beautyPaidStatuses.includes(order.status) || !beautyOrderId.test(order.requestId)) return false;
  return publish(env, order.userId, order.requestId);
}

async function attachFunding(db, row, now, deps) {
  if (!row || !['awaiting_payment','funding_pending'].includes(row.status)) return row;
  const proof = await readBeautyFunding(db, row, deps);
  if (!proof) return row;
  const confirmedAt = proof.payment?.paidAt || proof.pass?.createdAt || (row.purchase?.deliveryRule === SAME_DAY_DELIVERY && proof.monthly?.settledAt) || now;
  const attached = await db.findOneAndUpdate(BeautyOrder, { ...beautyIdentity(row.userId, row.id), ...spec, status: row.status },
    { $set: { status: 'queued', payment: { ref: proof.ref, confirmedAt },
      ...consultationDeliveryFields(row.purchase?.deliveryRule, confirmedAt),
      generation: { state: 'queued', attempts: 0, nextAt: now }, updatedAt: now } },
    { returnDocument: 'after' });
  if (attached && proof.payment) {
    await db.updateOne(Payment, { _id: proof.payment._id }, { $set: { 'metadata.yeoniBeautyLinkedAt': now } });
  }
  return attached || await db.findOne(BeautyOrder, beautyIdentity(row.userId, row.id));
}

function canClaim(row, now) {
  return row?.status === 'queued' && new Date(row.generation.nextAt) <= now
    || row?.status === 'generating' && new Date(row.generation.leaseUntil) <= now;
}

export async function processBeautyOrder(env, owner, id, deps = {}) {
  const run = newView(env, deps, 'yeoni-beauty-queue');
  const identity = { ...beautyIdentity(owner, id), ...spec };
  const now = clock(deps);
  const row = await run(async db => attachFunding(db, await db.findOne(BeautyOrder, identity), now, deps));
  if (!canClaim(row, now)) return { state: row?.status, nextAt: row?.generation?.nextAt };
  // A persisted valid result is the recovery source, even if a previous state write was lost.
  if (isSavedBeautyResult(row.result, { ...row.input, plan: row.generation.plan })) {
    const saved = await run(db => sealDelivery(db, identity, row, row.result, row.generation.plan, now, deps));
    return { state: saved ? 'completed' : row.status };
  }
  if (row.generation.attempts >= MAX_ATTEMPTS) {
    await run(db => db.updateOne(BeautyOrder, { ...identity, status: row.status, 'generation.attempts': row.generation.attempts,
      ...(row.status === 'generating' ? { 'generation.token': row.generation.token, 'generation.leaseUntil': { $lte: now } } : {}) },
    { $set: { status: 'failed', 'generation.state': 'failed', 'generation.failedAt': now, updatedAt: now } }));
    return { state: 'failed' };
  }
  const localEdition = Boolean(row.input?.aura) && !deps.mockPreview;
  const planner = localEdition ? null : deps.planner || createBeautyGeminiPlanner(env);
  if (!localEdition && !planner) return { state: 'paused' };
  const token = crypto.randomUUID();
  const attempt = await run(async db => {
    if (!await readBeautyFunding(db, row, deps)) return null;
    return db.findOneAndUpdate(BeautyOrder, { ...identity, status: row.status, 'generation.attempts': row.generation.attempts,
      ...(row.status === 'generating' ? { 'generation.token': row.generation.token, 'generation.leaseUntil': { $lte: now } } : { 'generation.nextAt': { $lte: now } }) },
    { $set: { status: 'generating', 'generation.state': 'running', 'generation.token': token,
      'generation.startedAt': now, 'generation.leaseUntil': new Date(now.getTime() + LEASE_MS), updatedAt: now },
      $inc: { 'generation.attempts': 1 } }, { returnDocument: 'after' });
  });
  if (!attempt) return { state: 'contended' };
  let generated;
  try {
    generated = localEdition ? generateAuraResult(attempt.input) : await generateBeautyResult({ choices: attempt.input.preferences, theme: attempt.input.theme,
      planner, clock: () => clock(deps), singleAttempt: true, mockPreview: deps.mockPreview === true });
  } catch { generated = {}; }
  const finish = clock(deps);
  if (generated.result) {
    const saved = await run(db => sealDelivery(db, identity, attempt, generated.result, generated.plan, finish, deps));
    return { state: saved ? 'completed' : 'contended' };
  }
  const nextAt = new Date(finish.getTime() + RETRY_MS);
  const state = attempt.generation.attempts < MAX_ATTEMPTS ? 'queued' : 'failed';
  const written = await run(db => db.updateOne(BeautyOrder, { ...identity, status: 'generating', 'generation.token': token },
    { $set: { status: state, 'generation.state': state, 'generation.nextAt': nextAt,
      'generation.failedAt': finish, updatedAt: finish },
      $unset: { 'generation.token': '', 'generation.leaseUntil': '' } }));
  if (written.modifiedCount && state === 'queued') await publish(env, owner, id, RETRY_MS / 1000);
  return { state: written.modifiedCount ? state : 'contended', nextAt };
}

async function sealDelivery(db, identity, row, result, plan, now, deps) {
  return db.transaction(async tx => {
    const proof = await readBeautyFunding(tx, row, deps);
    if (!proof) return false;
    const saved = await tx.updateOne(BeautyOrder, {
      ...identity, status: row.status, 'generation.attempts': row.generation.attempts,
      ...(row.generation.token ? { 'generation.token': row.generation.token } : {}),
    }, { $set: { result, status: 'completed', 'generation.state': 'saved', 'generation.plan': plan,
      'generation.savedAt': now, delivery: { state: 'available', availableAt: now }, updatedAt: now },
      $unset: { 'generation.token': '', 'generation.leaseUntil': '', 'generation.nextAt': '' } });
    if (saved.modifiedCount !== 1) return false;
    if (proof.payment) {
      // Serialize publication with changes to the original Payment as well as the delivery row.
      const payment = await tx.updateOne(Payment, { _id: proof.payment._id, status: { $in: beautyPaidStatuses },
        refundLock: null, orderState: { $nin: ['CANCELLED','PARTIAL_CANCELLED'] } },
        { $set: { 'metadata.yeoniBeautyAvailableAt': now } });
      if (payment.matchedCount !== 1) throw new Error('BEAUTY_PAYMENT_STATE_CHANGED');
    }
    return true;
  });
}

export function createBeautyOrderService(env, deps = {}) {
  const run = newView(env, deps, 'yeoni-beauty-order');
  const scoped = (owner, id) => ({ ...beautyIdentity(owner, id), ...spec });
  const stateOf = row => ({ orderId: row.id, state: row.status, ...(row.deliveryDueAt ? { deliveryDueAt: row.deliveryDueAt } : {}), paymentConfirmed: Boolean(row.payment),
    firstViewedAt: row.delivery?.firstViewedAt || null, cancel: row.cancellation?.state || '', refund: row.cancellation?.refund || null });

  return {
    async status(owner, id) {
      return run(async db => {
        const row = await db.findOne(BeautyOrder, scoped(owner, id));
        if (row?.status === 'completed' && !await readBeautyFunding(db, row, deps)) return ok({ ...stateOf(row), state: 'unavailable' });
        return row ? ok(stateOf(row)) : bad(404, 'NOT_FOUND');
      });
    },
    async latest(owner) {
      return run(async db => {
        const [row] = await db.find(BeautyOrder, { userId: beautyIdentity(owner, '').userId, ...spec,
          status: { $in: ['queued','generating','failed','completed','refund_pending','refund_review','refunded'] } },
          { sort: { createdAt: -1 }, limit: 1 });
        return row ? ok(stateOf(row)) : bad(404, 'NOT_FOUND');
      });
    },
    async read(owner, id) {
      return run(async db => {
        const filter = scoped(owner, id);
        const row = await db.findOne(BeautyOrder, filter);
        if (!row) return bad(404, 'NOT_FOUND');
        if (row.status !== 'completed' || row.delivery?.state !== 'available') return ok(stateOf(row));
        if (!await readBeautyFunding(db, row, deps) || !isSavedBeautyResult(row.result, { ...row.input, plan: row.generation?.plan }))
          return bad(403, 'RESULT_REVOKED');
        if (!row.delivery.firstViewedAt) {
          const firstViewedAt = clock(deps);
          const viewed = await db.findOneAndUpdate(BeautyOrder, { ...filter, status: 'completed',
            'delivery.state': 'available', 'delivery.firstViewedAt': { $exists: false } },
            { $set: { 'delivery.firstViewedAt': firstViewedAt } }, { returnDocument: 'after' });
          const current = viewed || await db.findOne(BeautyOrder, { ...filter, status: 'completed', 'delivery.state': 'available' });
          if (!current?.delivery?.firstViewedAt) return bad(409, 'READ_STATE_CHANGED');
          return ok({ ...stateOf(current), result: current.result });
        }
        return ok({ ...stateOf(row), result: row.result });
      });
    },
    async erase(owner, id) {
      const now = clock(deps);
      return run(async db => {
        const filter = scoped(owner, id);
        const deleted = await db.findOneAndUpdate(BeautyOrder, { ...filter, status: 'completed', 'delivery.state': 'available' },
          { $set: { status: 'content_deleted', 'delivery.state': 'deleted', 'delivery.deletedAt': now, updatedAt: now },
            $unset: { input: '', result: '', 'generation.plan': '' } }, { returnDocument: 'after' });
        const row = deleted || await db.findOne(BeautyOrder, filter);
        if (!row) return bad(404, 'NOT_FOUND');
        return row.status === 'content_deleted' ? ok(stateOf(row)) : bad(409, 'RESULT_NOT_AVAILABLE');
      });
    },
    async retry(owner, id) {
      const now = clock(deps);
      const row = await run(db => db.findOne(BeautyOrder, scoped(owner, id)));
      if (!row) return bad(404, 'NOT_FOUND');
      if (['awaiting_payment','funding_pending'].includes(row.status) || canClaim(row, now)) await publish(env, owner, id);
      return ok(stateOf(row)); // Same budget, same due timestamp, no new debit.
    },
    async cancel(owner, id, { origin } = {}) {
      const now = clock(deps);
      return run(db => db.transaction(async tx => {
        const filter = scoped(owner, id);
        const row = await attachFunding(tx, await tx.findOne(BeautyOrder, filter), now, deps);
        if (!row) return bad(404, 'NOT_FOUND');
        if (['refund_pending','refund_review','refunded'].includes(row.status)) return ok(stateOf(row));
        if (['completed','content_deleted'].includes(row.status)) return bad(409, 'CONTACT_SUPPORT_FOR_DELIVERED_RESULT');
        if (!statesBeforeDelivery.includes(row.status)) return bad(409, 'PAYMENT_CONFIRMATION_REQUIRED');
        const proof = await readBeautyFunding(tx, row, deps);
        if (!proof) return bad(409, 'PAYMENT_CONFIRMATION_REQUIRED');
        const reservation = await tx.findOneAndUpdate(BeautyOrder, { ...filter, status: { $in: statesBeforeDelivery }, 'payment.ref': proof.ref },
          { $set: { status: 'refund_pending', cancellation: { state: 'accepted', requestedAt: now, ...(origin ? { origin } : {}),
            nextAt: now, refund: { state: 'pending' }, ...(proof.pass ? { pass: { id: String(proof.pass._id) } } : {}),
            ...(proof.monthly ? { monthly: { ledgerId: proof.monthly.ledgerId, amount: proof.monthly.amount } } : {}) },
            'generation.state': 'cancelled', updatedAt: now },
            $unset: { input: '', result: '', 'generation.plan': '', 'generation.token': '', 'generation.leaseUntil': '' } },
          { returnDocument: 'after' });
        return reservation ? ok(stateOf(reservation)) : bad(409, 'ORDER_STATE_CHANGED');
      }));
    },
  };
}

export async function recoverBeautyOrders(env, deps = {}) {
  const run = newView(env, deps, 'yeoni-beauty-recovery');
  const now = clock(deps);
  const { settleBeautyRefund } = await import('./refund.js');
  // Failed orders move through the owner's cancel path, so funding proof, method review and
  // the refund settlement below stay the single refund route. Only 'failed' rows are read.
  const failed = await run(db => db.find(BeautyOrder, { ...spec, status: 'failed', cancellation: { $exists: false },
    'generation.failedAt': { $lte: new Date(now.getTime() - FAILED_REFUND_AFTER_MS) },
    $or: [{ autoRefundCheckedAt: { $exists: false } }, { autoRefundCheckedAt: { $lte: new Date(now.getTime() - FAILED_REFUND_RECHECK_MS) } }] },
  { sort: { updatedAt: 1 }, limit: FAILED_REFUND_BATCH }));
  for (const row of failed) {
    // Stamp first: a row the cancel cannot take waits for the recheck instead of holding the batch.
    const stamped = await run(db => db.updateOne(BeautyOrder, { ...beautyIdentity(row.userId, row.id), ...spec, status: 'failed' },
      { $set: { autoRefundCheckedAt: now } }));
    if (!stamped.modifiedCount || isSavedBeautyResult(row.result, { ...row.input, plan: row.generation?.plan })) continue;
    // One bad row must not stop the settlement loops below; it is retried after the recheck delay.
    try { await createBeautyOrderService(env, deps).cancel(String(row.userId), row.id, { origin: 'auto_failed' }); }
    catch { console.error('[yeoni-beauty-recovery] failed-order refund deferred'); }
  }
  const refundRows = await run(db => db.find(BeautyOrder, { ...spec, status: 'refund_pending', 'cancellation.nextAt': { $lte: now } },
    { sort: { 'cancellation.nextAt': 1 }, limit: 6 }));
  for (const row of refundRows) await settleBeautyRefund(env, row, deps);
  const paid = await run(db => db.find(Payment, { ...spec, status: { $in: beautyPaidStatuses },
    'metadata.purchaseGrantVersion': 1, 'metadata.yeoniBeautyLinkedAt': { $exists: false } },
    { sort: { 'metadata.yeoniBeautyCheckedAt': 1, _id: 1 }, limit: 8 }));
  for (const payment of paid) {
    await run(db => db.updateOne(Payment, { _id: payment._id }, { $set: { 'metadata.yeoniBeautyCheckedAt': now } }));
    await processBeautyOrder(env, String(payment.userId), payment.requestId, deps);
  }
  const pending = await run(db => db.find(BeautyOrder, { ...spec, $or: [
    { status: 'queued', 'generation.nextAt': { $lte: now } },
    { status: 'generating', 'generation.leaseUntil': { $lte: now } },
    { status: 'funding_pending', fundingCheckAt: { $lte: now } },
  ] }, { sort: { updatedAt: 1 }, limit: 8 }));
  for (const row of pending) {
    if (row.status === 'funding_pending') await run(db => db.updateOne(BeautyOrder, { ...beautyIdentity(row.userId, row.id), status: row.status },
      { $set: { fundingCheckAt: new Date(now.getTime() + RETRY_MS), updatedAt: now } }));
    if (!await publish(env, row.userId, row.id)) await processBeautyOrder(env, String(row.userId), row.id, deps);
  }
}

export async function fundBeautyOrder(env, owner, id, deps = {}) {
  const now = clock(deps);
  const run = newView(env, deps, 'yeoni-beauty-fund');
  const filter = { ...beautyIdentity(owner, id), ...spec };
  const { assertFeatureEnabled } = await import('../lib/billing-feature-registry.js');
  const { resolveProduct, assertProductSaleNotPaused } = await import('../payments/catalog.js');
  const enabled = assertFeatureEnabled(spec);
  const row = await run(db => db.findOne(BeautyOrder, filter));
  if (!row || row.purchase.method === 'single_purchase') return bad(404, 'NOT_FOUND');
  if (!['awaiting_payment','funding_pending'].includes(row.status)) return createBeautyOrderService(env, deps).status(owner, id);
  const existing = await run(db => attachFunding(db, row, now, deps));
  if (existing?.status === 'queued') {
    await publish(env, owner, id);
    return createBeautyOrderService(env, deps).status(owner, id);
  }
  if (!enabled.ok || !YEONI_BEAUTY_SALE_TERMS) return bad(409, 'PRODUCT_SALE_DISABLED');
  if (!matchesYeoniBeautySaleTerms(row.purchase)) return bad(409, 'ORDER_TERMS_CHANGED');
  assertProductSaleNotPaused(PRODUCT.key, env);
  const product = resolveProduct(spec);
  if (row.purchase.passCost !== product.priceCoins || row.purchase.monthlyCost !== product.monthlyCost)
    return bad(409, 'ORDER_PRICE_CHANGED');
  const outcome = await run(db => db.transaction(async tx => {
    const claimed = await tx.findOneAndUpdate(BeautyOrder, { ...filter, status: { $in: ['awaiting_payment','funding_pending'] } },
      { $set: { status: 'funding_pending', fundingCheckAt: now, updatedAt: now } }, { returnDocument: 'after' });
    if (!claimed) return bad(409, 'ORDER_STATE_CHANGED');
    if (claimed.purchase.method === 'membership_pass') {
      const { resolveCanonicalEntitlement } = await import('../lib/entitlement-policy.js');
      const { evaluatePassCoverage, buildPassConsumeMarker, consumePassCoverage, recordPassUsageEvidence } = await import('../payments/passes.js');
      const user = await tx.findOne(User, { _id: claimed.userId });
      const coverage = evaluatePassCoverage({ user, entitlement: resolveCanonicalEntitlement(user || {}), coinCost: product.priceCoins });
      if (!coverage.covered) return bad(402, 'PASS_NOT_COVERED');
      const marker = buildPassConsumeMarker(PRODUCT.key, id);
      const existingMarkers = user?.recentConsumeRequestIds || [];
      if (!await consumePassCoverage(tx, { userId: owner, coverage, marker, existingMarkers })) return bad(402, 'PASS_NOT_COVERED');
      await recordPassUsageEvidence(tx, { userId: owner, product, requestId: id, coverage, user });
    } else {
      const { spendMoonstone } = await import('../payments/moonstone.js');
      await spendMoonstone(tx, { userId: owner, product, purchaseId: id });
    }
    const linked = await attachFunding(tx, claimed, now, deps);
    if (linked.status !== 'queued') throw new Error('PAYMENT_EVIDENCE_PENDING');
    return ok({ orderId: id, state: linked.status, paymentConfirmed: true });
  }));
  if (outcome.data.ok) {
    const { invalidateAccessStateCacheForUser } = await import('../lib/access-state-cache.js');
    invalidateAccessStateCacheForUser(owner);
    await publish(env, owner, id);
  }
  return outcome;
}
