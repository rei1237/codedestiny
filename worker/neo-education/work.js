import { SAME_DAY_DELIVERY, consultationDeliveryFields } from '../../lib/consultation-delivery.mjs';
import { NEO_EDUCATION_PRODUCT as PRODUCT, canStartNeoEducationPurchase } from '../../lib/neo-education/product.mjs';
import { Payment, User } from '../lib/models.js';
import { createPaymentContext, withPaymentDb } from '../payments/db.js';
import { findPassUsageEvidence } from '../payments/passes.js';
import { findMoonstoneSpendEvidence } from '../lib/moonstone-spend-proof.js';
import { NeoEducationOrder, neoEducationIdentity, neoEducationOrderId, neoEducationPaidStatuses,
  readNeoEducationDirectProof, assertNeoEducationOrderConsent, assertNeoEducationDeliveredConsent } from './billing.js';
import { generateNeoEducationReport, isSavedNeoEducationReport, sealNeoEducationReport } from './generation.ts';
import { issueNeoEducationCardConsent } from './consent-issue.js';

// RETRY_MS matches the shared consultation queue retry delay.
const AUTO_ATTEMPTS = 2, MAX_ATTEMPTS = 3, RETRY_MS = 180000, LEASE_MS = 600000;
const spec = { featureKey: PRODUCT.key };
const preDelivery = ['queued', 'generating', 'validating', 'persisted', 'failed', 'processing_blocked'];
const awaiting = ['awaiting_payment', 'funding_pending', 'cancelled_unpaid', 'consent_withdrawn'];
const running = ['generating', 'validating'];
const bad = (status, code) => ({ status, data: { ok: false, code } });
const ok = data => ({ status: 200, data: { ok: true, ...data } });
const clock = deps => deps.now?.() || new Date();
const scoped = (owner, id) => ({ ...neoEducationIdentity(owner, id), ...spec });
const newView = (env, deps, route) => {
  const ctx = createPaymentContext({ route });
  return fn => (deps.withDb || withPaymentDb)(env, ctx, fn);
};
// A sealed row is checked by its stored digest only; it is never rebuilt from the current catalog.
const savedReport = (row, deps) => (deps.isSavedReport || isSavedNeoEducationReport)(row.result, row.input || {},
  row.status === 'completed' ? row.readBasis : undefined, row.resultSeal);
const stateOf = row => ({ orderId: row.id, state: row.status, stage: row.generation?.state || row.status,
  ...(row.deliveryDueAt ? { deliveryDueAt: row.deliveryDueAt } : {}), paymentConfirmed: Boolean(row.payment), quote: { amount: row.purchase?.amount, currency: row.purchase?.currency,
    method: row.purchase?.method, productVersion: row.purchase?.productVersion, inputVersion: row.purchase?.inputVersion }, nickname: row.subject?.nickname || '', createdAt: row.createdAt,
  availableAt: row.delivery?.availableAt || null, firstViewedAt: row.delivery?.firstViewedAt || null,
  retryAllowed: row.status === 'failed' && Number(row.generation?.attempts) < MAX_ATTEMPTS,
  failure: row.generation?.failure || null, cancel: row.cancellation?.state || '', refund: row.cancellation?.refund || null });
const clearedContent = { input: '', result: '', resultSeal: '', readBasis: '', 'generation.token': '', 'generation.leaseUntil': '' };

export async function readNeoEducationFunding(db, row, deps = {}) {
  if (!row || row.featureKey !== PRODUCT.key) return null;
  if (row.purchase.method === 'single_purchase') return (deps.readDirectProof || readNeoEducationDirectProof)(db, row);
  if (row.purchase.method === 'membership_pass') {
    const pass = await (deps.findPass || findPassUsageEvidence)(db, String(row.userId), PRODUCT.key, row.id);
    if (pass && pass.kind === 'deduct' && Number(pass.delta) === 0 && ['PASS', 'FAMILY'].includes(pass.metadata?.accessMethod)
      && !pass.metadata?.passBudgetExempt && Number(pass.metadata?.coinCost) === row.purchase.passCost
      && pass.metadata?.passCycleKey && (!row.payment?.ref || row.payment.ref === String(pass._id))) return { ref: String(pass._id), pass };
  }
  if (row.purchase.method === 'moonlight_stone') {
    const monthly = await (deps.findMonthly || findMoonstoneSpendEvidence)(null, { db, userId: row.userId,
      featureKeys: [PRODUCT.key], tokens: [row.id], includeFundingTime: true, minimumAmount: row.purchase.monthlyCost });
    if (monthly?.sourceId === row.id && monthly.amount === row.purchase.monthlyCost
      && (!row.payment?.ref || row.payment.ref === monthly.ledgerId)) return { ref: monthly.ledgerId, monthly };
  }
  return null;
}

async function publish(env, owner, id, delaySeconds = 0) {
  if (!env.YEONGNYANGI_QUEUE) return false;
  try { await env.YEONGNYANGI_QUEUE.send({ neoEducationRequestId: id, userId: String(owner) }, { delaySeconds }); return true; }
  catch { return false; } // The durable order is the outbox; cron republishes lost messages.
}
export function enqueueNeoEducationPayment(env, order) {
  if (order?.featureKey !== PRODUCT.key || !neoEducationPaidStatuses.includes(order.status) || !neoEducationOrderId.test(order.requestId)) return false;
  return publish(env, order.userId, order.requestId);
}
const refundReservation = (proof, now) => ({ state: 'accepted', requestedAt: now, nextAt: now, refund: { state: 'pending' },
  ...(proof.pass ? { pass: { id: String(proof.pass._id) } } : {}),
  ...(proof.monthly ? { monthly: { ledgerId: proof.monthly.ledgerId, amount: proof.monthly.amount } } : {}) });

async function attachFunding(db, row, now, deps) {
  if (!row || !awaiting.includes(row.status)) return row;
  const proof = await readNeoEducationFunding(db, row, deps);
  if (!proof) return row;
  const confirmedAt = row.purchase?.deliveryRule === SAME_DAY_DELIVERY
    ? proof.payment?.paidAt || proof.pass?.createdAt || proof.monthly?.settledAt || now : now;
  // Under 14: the confirmed card payment is the legal representative's verification. Without it no generation
  // starts and the original payment is returned through the normal refund path.
  const withdrawn = ['cancelled_unpaid', 'consent_withdrawn'].includes(row.status);
  const unverified = !withdrawn && row.subject?.ageBand === 'under-14'
    && !await (deps.issueCardConsent || issueNeoEducationCardConsent)(db, row, proof, now);
  const cancelled = withdrawn || unverified;
  const attached = await db.findOneAndUpdate(NeoEducationOrder, { ...scoped(row.userId, row.id), status: row.status },
    { $set: { status: cancelled ? 'refund_pending' : 'queued', payment: { ref: proof.ref, confirmedAt },
      ...consultationDeliveryFields(row.purchase?.deliveryRule, confirmedAt),
      generation: { state: cancelled ? 'cancelled' : 'queued', attempts: 0, nextAt: now,
        ...(unverified ? { failure: 'consent' } : {}) }, updatedAt: now,
      ...(cancelled ? { cancellation: refundReservation(proof, now) } : {}) } }, { returnDocument: 'after' });
  if (attached && proof.payment) await db.updateOne(Payment, { _id: proof.payment._id }, { $set: { 'metadata.neoEducationLinkedAt': now } });
  return attached || await db.findOne(NeoEducationOrder, scoped(row.userId, row.id));
}
const canClaim = (row, now) => row?.status === 'queued' && new Date(row.generation.nextAt) <= now
  || running.includes(row?.status) && new Date(row.generation.leaseUntil) <= now;
const ownedLease = (identity, token, now) => ({ ...identity, status: { $in: running },
  'generation.token': token, 'generation.leaseUntil': { $gt: now } });

async function makeAvailable(run, row, now, deps) {
  if (!savedReport(row, deps)) {
    // Never delete a stored result on a publish-time mismatch. Mark the order for review; a manual retry may regenerate.
    await run(db => db.updateOne(NeoEducationOrder, { ...scoped(row.userId, row.id), status: 'persisted', 'generation.savedAt': row.generation.savedAt },
      { $set: { status: 'failed', 'generation.state': 'failed', 'generation.failure': 'validation', 'generation.reviewRequired': true, updatedAt: now } }));
    return false;
  }
  return run(db => db.transaction(async tx => {
    await assertNeoEducationOrderConsent(tx, row, now, deps);
    const proof = await readNeoEducationFunding(tx, row, deps);
    if (!proof) {
      await tx.updateOne(NeoEducationOrder, { ...scoped(row.userId, row.id), status: 'persisted' },
        { $set: { status: 'processing_blocked', 'generation.state': 'cancelled', 'generation.failure': 'funding', updatedAt: now }, $unset: clearedContent });
      return false;
    }
    const saved = await tx.updateOne(NeoEducationOrder, { ...scoped(row.userId, row.id), status: 'persisted',
      'generation.savedAt': row.generation.savedAt, 'delivery.state': 'pending' },
    { $set: { status: 'completed', 'generation.state': 'completed', 'delivery.state': 'available',
      'delivery.availableAt': now, updatedAt: now } });
    if (saved.modifiedCount !== 1) return false;
    if (proof.payment) {
      const payment = await tx.updateOne(Payment, { _id: proof.payment._id, status: { $in: neoEducationPaidStatuses },
        refundLock: null, orderState: { $nin: ['CANCELLED', 'PARTIAL_CANCELLED'] } },
      { $set: { 'metadata.neoEducationAvailableAt': now } });
      if (payment.matchedCount !== 1) throw new Error('NEO_EDUCATION_PAYMENT_STATE_CHANGED');
    }
    return true;
  }));
}
function failureCode(error) {
  const code = String(error?.code || '');
  if (code.includes('CONSENT')) return 'consent';
  if (code.includes('FUNDING_REVOKED')) return 'funding';
  if (code.includes('TIMEOUT')) return 'timeout';
  if (code.includes('INVALID') || code.includes('SEMANTIC')) return 'validation';
  if (code.includes('PROVIDER')) return 'provider';
  return 'generation';
}

async function stopAfterConsent(env, owner, id, deps) {
  const service = createNeoEducationOrderService(env, deps);
  const cancelled = await service.cancel(owner, id);
  if (cancelled?.data?.ok) return { state: cancelled.data.state };
  const run = newView(env, deps, 'neo-education-consent-stop');
  await run(db => db.updateOne(NeoEducationOrder, { ...scoped(owner, id), status: { $in: [...preDelivery, ...awaiting] } },
    { $set: { status: 'processing_blocked', 'generation.state': 'cancelled', 'generation.failure': 'consent', updatedAt: clock(deps) },
      $unset: { ...clearedContent, 'subject.nickname': '' } }));
  const erased = await service.erase(owner, id);
  if (erased?.data?.ok) return { state: erased.data.state };
  const current = await service.status(owner, id);
  return { state: current?.data?.state || 'missing' };
}
const measuredRuntime = (attempt, finish) => ({ 'generation.measuredAttempts': 1,
  'generation.providerRuntimeMs': Math.max(0, finish.getTime() - new Date(attempt.generation.startedAt).getTime()) });
async function blockFunding(run, identity, token, now) {
  const blocked = await run(db => db.updateOne(NeoEducationOrder, ownedLease(identity, token, now),
    { $set: { status: 'processing_blocked', 'generation.state': 'cancelled', 'generation.failure': 'funding', updatedAt: now },
      $unset: clearedContent }));
  return { state: blocked.modifiedCount ? 'processing_blocked' : 'contended' };
}
export async function processNeoEducationOrder(env, owner, id, deps = {}) {
  const run = newView(env, deps, 'neo-education-queue'), identity = scoped(owner, id), now = clock(deps);
  const row = await run(db => db.transaction(async tx => attachFunding(tx, await tx.findOne(NeoEducationOrder, identity), now, deps)));
  if (!row) return { state: 'missing' };
  if (row.status === 'refund_pending') return { state: row.status };
  if (row.status === 'persisted') {
    try { return { state: await makeAvailable(run, row, now, deps) ? 'completed' : (await run(db => db.findOne(NeoEducationOrder, identity)))?.status || 'missing' }; }
    catch (error) {
      if (failureCode(error) === 'consent') { return stopAfterConsent(env, owner, id, deps); }
      throw error;
    }
  }
  if (!canClaim(row, now)) return { state: row.status, nextAt: row.generation?.nextAt };
  if (row.generation.attempts >= (row.generation.manualRetry ? MAX_ATTEMPTS : AUTO_ATTEMPTS)) {
    await run(db => db.updateOne(NeoEducationOrder, { ...identity, status: row.status, 'generation.attempts': row.generation.attempts,
      ...(running.includes(row.status) ? { 'generation.token': row.generation.token, 'generation.leaseUntil': { $lte: now } } : {}) },
    { $set: { status: 'failed', 'generation.state': 'failed', 'generation.failure': 'timeout', updatedAt: now }, $inc: { 'generation.failures.timeout': 1 } }));
    return { state: 'failed' };
  }
  const token = crypto.randomUUID();
  let attempt;
  try {
    attempt = await run(db => db.transaction(async tx => {
      await assertNeoEducationOrderConsent(tx, row, now, deps);
      if (!await readNeoEducationFunding(tx, row, deps)) {
        await tx.updateOne(NeoEducationOrder, { ...identity, status: row.status, 'generation.attempts': row.generation.attempts },
          { $set: { status: 'processing_blocked', 'generation.state': 'cancelled', 'generation.failure': 'funding', updatedAt: now }, $unset: clearedContent });
        return null;
      }
      return tx.findOneAndUpdate(NeoEducationOrder, { ...identity, status: row.status, 'generation.attempts': row.generation.attempts,
        ...(running.includes(row.status) ? { 'generation.token': row.generation.token, 'generation.leaseUntil': { $lte: now } }
          : { 'generation.nextAt': { $lte: now } }) },
      { $set: { status: 'generating', 'generation.state': 'generating', 'generation.token': token,
        'generation.metricsVersion': 1, 'generation.firstStartedAt': row.generation.firstStartedAt || now,
        'generation.startedAt': now, 'generation.leaseUntil': new Date(now.getTime() + LEASE_MS), updatedAt: now },
        $inc: { 'generation.attempts': 1 } }, { returnDocument: 'after' });
    }));
  } catch (error) {
    if (failureCode(error) !== 'consent') throw error;
    return stopAfterConsent(env, owner, id, deps);
  }
  if (!attempt) return { state: (await run(db => db.findOne(NeoEducationOrder, identity)))?.status || 'missing' };
  let generated;
  try {
    generated = await (deps.generate || generateNeoEducationReport)(env, { ...attempt.input, requestId: id }, {
      ...(deps.provider ? { provider: deps.provider } : {}),
      onStage: async stage => {
        if (!running.includes(stage)) throw new Error('NEO_EDUCATION_STAGE_INVALID');
        const at = clock(deps);
        const touched = await run(db => db.transaction(async tx => {
          await assertNeoEducationOrderConsent(tx, attempt, at, deps);
          if (!await readNeoEducationFunding(tx, attempt, deps)) throw Object.assign(new Error('FUNDING_REVOKED'), { code: 'FUNDING_REVOKED' });
          return tx.updateOne(NeoEducationOrder, ownedLease(identity, token, at),
            { $set: { status: stage, 'generation.state': stage, updatedAt: at } });
        }));
        if (touched.matchedCount !== 1) throw Object.assign(new Error('LEASE_LOST'), { code: 'LEASE_LOST' });
      },
    });
    // Fresh output gets the full strict check against the current inputs before it is sealed.
    if (!generated?.report || !savedReport({ ...attempt, result: generated.report, resultSeal: undefined }, deps))
      throw Object.assign(new Error('NEO_EDUCATION_REPORT_INVALID'), { code: 'NEO_EDUCATION_REPORT_INVALID' });
  } catch (error) {
    const failure = failureCode(error), finish = clock(deps);
    if (failure === 'funding') return blockFunding(run, identity, token, finish);
    if (failure === 'consent') { return stopAfterConsent(env, owner, id, deps); }
    // A request the provider rejected (non-429 4xx) fails the same way again: stop auto retries. A manual retry stays
    // available (retryAllowed) for after a fix ships.
    const retryable = !String(error?.code || '').includes('PROVIDER_REJECTED');
    const state = retryable && attempt.generation.attempts < AUTO_ATTEMPTS ? 'queued' : 'failed';
    const nextAt = new Date(finish.getTime() + RETRY_MS);
    const written = await run(db => db.updateOne(NeoEducationOrder, ownedLease(identity, token, finish),
      { $set: { status: state, 'generation.state': state, 'generation.failure': failure, 'generation.nextAt': nextAt,
        'generation.failedAt': finish, updatedAt: finish },
        $inc: { ...measuredRuntime(attempt, finish), ['generation.failures.' + failure]: 1 }, $unset: { 'generation.token': '', 'generation.leaseUntil': '' } }));
    if (written.modifiedCount && state === 'queued') await publish(env, owner, id, RETRY_MS / 1000);
    return { state: written.modifiedCount ? state : 'contended', nextAt };
  }
  // Storage failures are distinct from provider failures. A saved result is recovered without another LLM call.
  const finish = clock(deps);
  let persisted;
  try {
    persisted = await run(db => db.transaction(async tx => {
      await assertNeoEducationOrderConsent(tx, attempt, finish, deps);
      if (!await readNeoEducationFunding(tx, attempt, deps)) throw Object.assign(new Error('FUNDING_REVOKED'), { code: 'FUNDING_REVOKED' });
      return tx.findOneAndUpdate(NeoEducationOrder, ownedLease(identity, token, finish),
        { $set: { status: 'persisted', result: generated.report, resultSeal: sealNeoEducationReport(generated.report), 'generation.state': 'persisted',
          'generation.corrections': generated.generation?.corrections || [],
          'generation.savedAt': finish, 'generation.runtimeComplete': Number(attempt.generation.measuredAttempts || 0) + 1 === attempt.generation.attempts,
          'generation.provider': generated.generation?.provider || '',
          'generation.model': generated.generation?.model || '', delivery: { state: 'pending' }, updatedAt: finish },
          $inc: measuredRuntime(attempt, finish),
          $unset: { 'generation.token': '', 'generation.leaseUntil': '', 'generation.failure': '' } }, { returnDocument: 'after' });
    }));
  } catch (error) {
    if (failureCode(error) === 'consent') { return stopAfterConsent(env, owner, id, deps); }
    if (failureCode(error) === 'funding') return blockFunding(run, identity, token, finish);
    // Best effort diagnostic; leave lease/budget intact so uncertain writes reconcile on recovery.
    await run(db => db.updateOne(NeoEducationOrder, ownedLease(identity, token, finish),
      { $set: { 'generation.failure': 'storage' }, $inc: { ...measuredRuntime(attempt, finish), 'generation.failures.storage': 1 } })).catch(() => {});
    throw error;
  }
  if (!persisted) return { state: 'contended' };
  try { return { state: await makeAvailable(run, persisted, clock(deps), deps) ? 'completed' : (await run(db => db.findOne(NeoEducationOrder, identity)))?.status || 'missing' }; }
  catch (error) {
    if (failureCode(error) === 'consent') { return stopAfterConsent(env, owner, id, deps); }
    throw error;
  }
}

export function createNeoEducationOrderService(env, deps = {}) {
  const run = newView(env, deps, 'neo-education-order');
  return {
    async status(owner, id) {
      return run(async db => {
        const row = await db.findOne(NeoEducationOrder, scoped(owner, id));
        if (!row) return bad(404, 'NOT_FOUND');
        if (row.status === 'completed' && !await readNeoEducationFunding(db, row, deps)) return ok({ ...stateOf(row), state: 'unavailable' });
        let checkoutOrderId = '';
        if (row.purchase?.method === 'single_purchase' && ['awaiting_payment', 'funding_pending'].includes(row.status)) {
          const payment = await db.findOne(Payment, { userId: row.userId, featureKey: PRODUCT.key, requestId: row.id,
            'pricingSnapshot.neoEducation.bindingDigest': row.purchase.bindingDigest,
            status: { $in: ['pending', ...neoEducationPaidStatuses] } }, { sort: { createdAt: -1 } });
          checkoutOrderId = payment?.merchantUid || '';
        }
        return ok({ ...stateOf(row), checkoutOrderId });
      });
    },
    async latest(owner) {
      return run(async db => {
        const [row] = await db.find(NeoEducationOrder, { userId: neoEducationIdentity(owner, '').userId, ...spec,
          status: { $nin: ['awaiting_payment', 'cancelled_unpaid', 'consent_withdrawn'] } }, { sort: { createdAt: -1 }, limit: 1 });
        return row ? ok(stateOf(row)) : bad(404, 'NOT_FOUND');
      });
    },
    async list(owner) {
      return run(async db => ok({ orders: (await db.find(NeoEducationOrder, {
        userId: neoEducationIdentity(owner, '').userId, ...spec, 'payment.ref': { $exists: true },
      }, { sort: { createdAt: -1 }, limit: 100 })).map(stateOf) }));
    },
    async read(owner, id) {
      return run(db => db.transaction(async tx => {
        const row = await tx.findOne(NeoEducationOrder, scoped(owner, id));
        if (!row) return bad(404, 'NOT_FOUND');
        if (row.status !== 'completed' || row.delivery?.state !== 'available') return ok(stateOf(row));
        await assertNeoEducationDeliveredConsent(tx, row, deps);
        if (!await readNeoEducationFunding(tx, row, deps) || !savedReport(row, deps)) return bad(403, 'RESULT_REVOKED');
        const at = clock(deps);
        const current = await tx.findOneAndUpdate(NeoEducationOrder, { ...scoped(owner, id), status: 'completed',
          'delivery.state': 'available' }, { $set: { 'delivery.firstViewedAt': row.delivery.firstViewedAt || at,
          'delivery.lastViewedAt': at } }, { returnDocument: 'after' });
        return current ? ok({ ...stateOf(current), result: current.result }) : bad(409, 'READ_STATE_CHANGED');
      }));
    },
    async erase(owner, id) {
      const now = clock(deps);
      return run(async db => {
        const erased = await db.findOneAndUpdate(NeoEducationOrder, { ...scoped(owner, id), status: 'completed' },
          { $set: { status: 'content_deleted', 'delivery.state': 'deleted', 'delivery.deletedAt': now, updatedAt: now },
            $unset: { ...clearedContent, 'subject.nickname': '' } }, { returnDocument: 'after' });
        const row = erased || await db.findOne(NeoEducationOrder, scoped(owner, id));
        if (!row) return bad(404, 'NOT_FOUND');
        return row.status === 'content_deleted' ? ok(stateOf(row)) : bad(409, 'RESULT_NOT_AVAILABLE');
      });
    },
    async retry(owner, id) {
      const now = clock(deps);
      const row = await run(db => db.transaction(async tx => {
        const current = await attachFunding(tx, await tx.findOne(NeoEducationOrder, scoped(owner, id)), now, deps);
        if (current?.status !== 'failed' || current.generation.attempts >= MAX_ATTEMPTS) return current;
        await assertNeoEducationOrderConsent(tx, current, now, deps);
        if (!await readNeoEducationFunding(tx, current, deps)) return current;
        return await tx.findOneAndUpdate(NeoEducationOrder, { ...scoped(owner, id), status: 'failed',
          'generation.attempts': current.generation.attempts, 'generation.manualRetry': { $ne: true } },
        { $set: { status: 'queued', 'generation.state': 'queued', 'generation.manualRetry': true,
          'generation.nextAt': now, updatedAt: now } }, { returnDocument: 'after' }) || current;
      }));
      if (!row) return bad(404, 'NOT_FOUND');
      if (canClaim(row, now) || row.status === 'persisted') await publish(env, owner, id);
      return ok(stateOf(row)); // No new consume; never resets attempt budget.
    },
    async cancel(owner, id) {
      const now = clock(deps);
      return run(db => db.transaction(async tx => {
        const row = await attachFunding(tx, await tx.findOne(NeoEducationOrder, scoped(owner, id)), now, deps);
        if (!row) return bad(404, 'NOT_FOUND');
        if (['refund_pending', 'refund_review', 'refunded', 'cancelled_unpaid', 'consent_withdrawn'].includes(row.status)) return ok(stateOf(row));
        if (['completed', 'content_deleted'].includes(row.status)) return bad(409, 'CONTACT_SUPPORT_FOR_DELIVERED_RESULT');
        if (![...preDelivery, ...awaiting].includes(row.status)) return bad(409, 'ORDER_STATE_CHANGED');
        const proof = await readNeoEducationFunding(tx, row, deps);
        if (!proof && !awaiting.includes(row.status)) return bad(409, 'PAYMENT_CONFIRMATION_REQUIRED');
        const reserved = await tx.findOneAndUpdate(NeoEducationOrder, { ...scoped(owner, id), status: row.status,
          ...(row.payment?.ref ? { 'payment.ref': row.payment.ref } : {}) },
        { $set: { status: proof ? 'refund_pending' : 'cancelled_unpaid',
          cancellation: proof ? refundReservation(proof, now) : { state: 'accepted', requestedAt: now },
          ...(proof ? { payment: row.payment || { ref: proof.ref, confirmedAt: now } } : {}),
          'generation.state': 'cancelled', updatedAt: now }, $unset: { ...clearedContent, 'subject.nickname': '' } }, { returnDocument: 'after' });
        return reserved ? ok(stateOf(reserved)) : bad(409, 'ORDER_STATE_CHANGED');
      }));
    },
  };
}

export async function fundNeoEducationOrder(env, owner, id, deps = {}) {
  const now = clock(deps), run = newView(env, deps, 'neo-education-fund'), filter = scoped(owner, id);
  const row = await run(db => db.transaction(async tx => attachFunding(tx, await tx.findOne(NeoEducationOrder, filter), now, deps)));
  if (!row || row.purchase.method === 'single_purchase') return bad(404, 'NOT_FOUND');
  if (!['awaiting_payment', 'funding_pending'].includes(row.status)) {
    if (row.status === 'queued') await publish(env, owner, id);
    return createNeoEducationOrderService(env, deps).status(owner, id);
  }
  if (!(deps.canStartPurchase || canStartNeoEducationPurchase)()) return bad(409, 'PRODUCT_SALE_DISABLED');
  const { assertFeatureEnabled } = await import('../lib/billing-feature-registry.js');
  const { resolveProduct, assertProductSaleNotPaused } = await import('../payments/catalog.js');
  if (!assertFeatureEnabled(spec).ok) return bad(409, 'PRODUCT_SALE_DISABLED');
  assertProductSaleNotPaused(PRODUCT.key, env);
  const product = resolveProduct(spec);
  if (row.purchase.amount !== product.priceKRW || row.purchase.passCost !== product.priceCoins || row.purchase.monthlyCost !== product.monthlyCost)
    return bad(409, 'ORDER_PRICE_CHANGED');
  const outcome = await run(db => db.transaction(async tx => {
    const claimed = await tx.findOneAndUpdate(NeoEducationOrder, { ...filter, status: { $in: ['awaiting_payment', 'funding_pending'] } },
      { $set: { status: 'funding_pending', fundingCheckAt: now, updatedAt: now } }, { returnDocument: 'after' });
    if (!claimed) return bad(409, 'ORDER_STATE_CHANGED');
    await assertNeoEducationOrderConsent(tx, claimed, now, deps);
    // Any funding receipt already committed under this order is linked before a second consume is attempted.
    const recovered = await attachFunding(tx, claimed, now, deps);
    if (recovered.status === 'queued') return ok(stateOf(recovered));
    if (claimed.purchase.method === 'membership_pass') {
      const { resolveCanonicalEntitlement } = await import('../lib/entitlement-policy.js');
      const { evaluatePassCoverage, buildPassConsumeMarker, consumePassCoverage, recordPassUsageEvidence } = await import('../payments/passes.js');
      const user = await tx.findOne(User, { _id: claimed.userId });
      const coverage = evaluatePassCoverage({ user, entitlement: resolveCanonicalEntitlement(user || {}), coinCost: product.priceCoins });
      if (!coverage.covered) return bad(402, 'PASS_NOT_COVERED');
      const marker = buildPassConsumeMarker(PRODUCT.key, id);
      if (!await consumePassCoverage(tx, { userId: owner, coverage, marker, existingMarkers: user?.recentConsumeRequestIds || [] })) return bad(402, 'PASS_NOT_COVERED');
      await recordPassUsageEvidence(tx, { userId: owner, product, requestId: id, coverage, user });
    } else {
      const { spendMoonstone } = await import('../payments/moonstone.js');
      await spendMoonstone(tx, { userId: owner, product, purchaseId: id });
    }
    const linked = await attachFunding(tx, claimed, now, deps);
    if (linked.status !== 'queued') throw new Error('NEO_EDUCATION_PAYMENT_EVIDENCE_PENDING');
    return ok(stateOf(linked));
  }));
  if (outcome.data.ok) {
    const { invalidateAccessStateCacheForUser } = await import('../lib/access-state-cache.js');
    invalidateAccessStateCacheForUser(owner);
    await publish(env, owner, id);
  }
  return outcome;
}

export async function recoverNeoEducationOrders(env, deps = {}) {
  const now = clock(deps), run = newView(env, deps, 'neo-education-recovery');
  const { settleNeoEducationRefund } = await import('./refund.js');
  const refunds = await run(db => db.find(NeoEducationOrder, { ...spec, status: 'refund_pending', 'cancellation.nextAt': { $lte: now } },
    { sort: { 'cancellation.nextAt': 1 }, limit: 6 }));
  for (const row of refunds) await settleNeoEducationRefund(env, row, deps);
  const paid = await run(db => db.find(Payment, { ...spec, status: { $in: neoEducationPaidStatuses },
    'metadata.purchaseGrantVersion': 1, 'metadata.neoEducationLinkedAt': { $exists: false } },
  { sort: { 'metadata.neoEducationCheckedAt': 1, _id: 1 }, limit: 8 }));
  for (const payment of paid) {
    await run(db => db.updateOne(Payment, { _id: payment._id }, { $set: { 'metadata.neoEducationCheckedAt': now } }));
    await processNeoEducationOrder(env, String(payment.userId), payment.requestId, deps);
  }
  const pending = await run(db => db.find(NeoEducationOrder, { ...spec, $or: [
    { status: 'queued', 'generation.nextAt': { $lte: now } }, { status: { $in: running }, 'generation.leaseUntil': { $lte: now } },
    { status: 'persisted' }, { status: 'funding_pending', fundingCheckAt: { $lte: now } },
  ] }, { sort: { updatedAt: 1 }, limit: 8 }));
  for (const row of pending) {
    if (row.status === 'funding_pending') await run(db => db.updateOne(NeoEducationOrder, { ...scoped(row.userId, row.id), status: row.status },
      { $set: { fundingCheckAt: new Date(now.getTime() + RETRY_MS), updatedAt: now } }));
    if (!await publish(env, row.userId, row.id)) await processNeoEducationOrder(env, String(row.userId), row.id, deps);
  }
}

// Called after a server receipt revocation. Transactional receipt fencing blocks any late save immediately.
export async function stopNeoEducationSubjectOrders(env, owner, receiptId, deps = {}) {
  const run = newView(env, deps, 'neo-education-consent-stop');
  const rows = await run(db => db.find(NeoEducationOrder, { userId: neoEducationIdentity(owner, '').userId, ...spec,
    'consent.receiptId': receiptId, status: { $in: ['awaiting_payment', 'funding_pending', ...preDelivery, 'completed'] } }, { limit: 101 }));
  const service = createNeoEducationOrderService(env, deps);
  let processed = 0;
  for (const row of rows) {
    const outcome = row.status === 'completed' ? await service.erase(owner, row.id) : await service.cancel(owner, row.id);
    if (outcome?.data?.ok) processed++;
    else {
      // Withdrawal is effective even when trade proof needs manual recovery. Preserve only
      // the transaction binding; do not retain child content while waiting for a refund.
      await run(db => db.updateOne(NeoEducationOrder, { ...scoped(owner, row.id), status: { $in: [...preDelivery, ...awaiting] } },
        { $set: { status: 'processing_blocked', 'generation.state': 'cancelled', updatedAt: clock(deps) },
          $unset: { ...clearedContent, 'subject.nickname': '' } }));
      // A delivery could have won between the initial read and cancellation. Its content
      // still belongs to the revoked subject and must be erased without automatic refund.
      const erased = await service.erase(owner, row.id);
      if (erased?.data?.ok) processed++;
    }
  }
  return { processed, more: rows.length === 101 || processed !== rows.length };
}

// Aggregate only, never log subject IDs, names, profile snapshots or generated content.
export function neoEducationFulfillmentMetrics(rows, now = new Date()) {
  const counts = { confirmed: 0, unprovided: 0, failed: 0, refundPending: 0, available: 0, viewed: 0, oldestUnprovidedMs: 0 };
  for (const row of rows) {
    if (row.featureKey !== PRODUCT.key || !row.payment?.confirmedAt) continue;
    counts.confirmed++;
    if (preDelivery.includes(row.status)) {
      counts.unprovided++;
      counts.oldestUnprovidedMs = Math.max(counts.oldestUnprovidedMs, now - new Date(row.payment.confirmedAt));
    }
    if (row.status === 'failed') counts.failed++;
    if (['refund_pending', 'refund_review'].includes(row.status)) counts.refundPending++;
    if (row.status === 'completed') counts.available++;
    if (row.delivery?.firstViewedAt) counts.viewed++;
  }
  return counts;
}
