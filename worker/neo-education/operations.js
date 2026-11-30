import { NEO_EDUCATION_PRODUCT, getNeoEducationSaleReadiness } from '../../lib/neo-education/product.mjs';
import { createPaymentContext, withPaymentDb } from '../payments/db.js';
import { Payment } from '../lib/models.js';
import { NeoEducationOrder } from './models.js';

const states = Object.freeze(['awaiting_payment', 'funding_pending', 'queued', 'generating', 'validating', 'persisted',
  'completed', 'failed', 'processing_blocked', 'refund_pending', 'refund_review', 'refunded', 'cancelled_unpaid', 'content_deleted']);
const unprovided = ['queued', 'generating', 'validating', 'persisted', 'failed', 'processing_blocked'];
// Operational backlog thresholds, NOT a legal refund deadline or a delivery promise.
export const NEO_EDUCATION_OPERATIONS_THRESHOLDS = Object.freeze({ unprovidedMinutes: 30, refundMinutes: 60 });
const age = (now, value) => {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? Math.max(0, now.getTime() - time) : null;
};

/** Trusted admin caller only. Expose via the EXISTING authenticated admin route.
 * Uses projections/counts only; no child/owner IDs, names, birth data, reports or amounts leave this function.
 */
export async function readNeoEducationOperations(env, deps = {}) {
  const now = deps.now?.() || new Date();
  const context = createPaymentContext({ route: 'neo-education-operations' });
  return (deps.withDb || withPaymentDb)(env, context, async db => {
    const spec = { featureKey: NEO_EDUCATION_PRODUCT.key, id: { $exists: true } };
    const funded = { ...spec, 'payment.confirmedAt': { $exists: true, $ne: null } };
    const outstanding = { ...funded, status: { $in: unprovided } };
    const refunds = { ...funded, status: { $in: ['refund_pending', 'refund_review'] } };
    const count = filter => db.countDocuments(NeoEducationOrder, filter);
    const [counts, total, confirmed, viewed, stalledUnprovided, stalledRefunds, oldestUnprovided, oldestRefund, generationMetrics, duplicatePayments] = await Promise.all([
      Promise.all(states.map(async state => [state, await count({ ...spec, status: state })])),
      count(spec), count(funded), count({ ...funded, 'delivery.firstViewedAt': { $exists: true, $ne: null } }),
      count({ ...outstanding, 'payment.confirmedAt': { $lte: new Date(now.getTime() - NEO_EDUCATION_OPERATIONS_THRESHOLDS.unprovidedMinutes * 60000) } }),
      count({ ...refunds, 'cancellation.requestedAt': { $lte: new Date(now.getTime() - NEO_EDUCATION_OPERATIONS_THRESHOLDS.refundMinutes * 60000) } }),
      db.find(NeoEducationOrder, outstanding, { projection: { _id: 0, 'payment.confirmedAt': 1 }, sort: { 'payment.confirmedAt': 1 }, limit: 1 }),
      db.find(NeoEducationOrder, { ...refunds, 'cancellation.requestedAt': { $exists: true, $ne: null } },
        { projection: { _id: 0, 'cancellation.requestedAt': 1 }, sort: { 'cancellation.requestedAt': 1 }, limit: 1 }),
      readGenerationMetrics(db, spec), readDuplicatePayments(db),
    ]);
    const stateCounts = Object.fromEntries(counts);
    return { ok: true, product: NEO_EDUCATION_PRODUCT.key, observedAt: now.toISOString(), source: 'persisted-order-state',
      saleReadiness: getNeoEducationSaleReadiness(undefined, { now }),
      total, confirmed, stateCounts, generationMetrics, duplicatePayments, available: stateCounts.completed, viewed,
      unprovided: unprovided.reduce((sum, state) => sum + stateCounts[state], 0),
      refundPending: stateCounts.refund_pending + stateCounts.refund_review,
      stalled: { unprovided: stalledUnprovided, refunds: stalledRefunds,
        oldestUnprovidedMs: oldestUnprovided[0] ? age(now, oldestUnprovided[0].payment.confirmedAt) : null,
        oldestRefundMs: oldestRefund[0] ? age(now, oldestRefund[0].cancellation.requestedAt) : null,
        thresholdsMinutes: NEO_EDUCATION_OPERATIONS_THRESHOLDS, purpose: 'operations-only-not-statutory-deadline' },
      deliveryRate: confirmed ? stateCounts.completed / confirmed : null,
      failureRate: confirmed ? stateCounts.failed / confirmed : null,
    };
  });
}

async function readGenerationMetrics(db, spec) {
  const base = { available: false, scope: 'recorded-attempts-only', attempts: null, retries: null,
    validationFailures: null, timeoutFailures: null, saveFailures: null, averageGenerationRuntimeMs: null,
    measuredCompletedOrders: null, instrumentedOrders: null, runtimeScope: 'observed-generation-attempt-runtime-excludes-retry-wait-and-incomplete-attempts' };
  if (typeof db.aggregate !== 'function') return base;
  const measured = { $and: [{ $in: ['$status', ['completed', 'content_deleted']] }, { $eq: ['$generation.runtimeComplete', true] }] };
  const rows = await db.aggregate(NeoEducationOrder, [{ $match: spec }, { $group: {
    _id: null, attempts: { $sum: { $ifNull: ['$generation.attempts', 0] } },
    retries: { $sum: { $max: [{ $subtract: [{ $ifNull: ['$generation.attempts', 0] }, 1] }, 0] } },
    validationFailures: { $sum: { $ifNull: ['$generation.failures.validation', 0] } },
    timeoutFailures: { $sum: { $ifNull: ['$generation.failures.timeout', 0] } },
    saveFailures: { $sum: { $ifNull: ['$generation.failures.storage', 0] } },
    instrumentedOrders: { $sum: { $cond: [{ $eq: ['$generation.metricsVersion', 1] }, 1, 0] } },
    measuredCompletedOrders: { $sum: { $cond: [measured, 1, 0] } },
    averageGenerationRuntimeMs: { $avg: { $cond: [measured, '$generation.providerRuntimeMs', null] } },
  } }], { maxTimeMS: 2500 });
  if (!Array.isArray(rows)) return base;
  const row = rows[0] || { attempts: 0, retries: 0, validationFailures: 0, timeoutFailures: 0,
    saveFailures: 0, instrumentedOrders: 0, measuredCompletedOrders: 0, averageGenerationRuntimeMs: null };
  const result = { ...base, available: true };
  for (const key of ['attempts', 'retries', 'validationFailures', 'timeoutFailures', 'saveFailures',
    'instrumentedOrders', 'measuredCompletedOrders', 'averageGenerationRuntimeMs']) result[key] = Number.isFinite(row[key]) ? row[key] : null;
  return result;
}
async function readDuplicatePayments(db) {
  const result = { available: false, scope: 'currently-paid-pg-records-per-owner-and-neo-order',
    crossFundingSourceCoverage: 'unavailable', duplicateOrderGroups: null, additionalPaidTransactions: null };
  if (typeof db.aggregate !== 'function') return result;
  const rows = await db.aggregate(Payment, [{ $match: { featureKey: NEO_EDUCATION_PRODUCT.key,
    paymentType: 'digital_content', status: { $in: ['paid', 'success', 'fulfilled'] }, requestId: { $type: 'string' } } },
  { $group: { _id: { owner: '$userId', order: '$requestId' }, transactions: { $sum: 1 } } },
  { $match: { transactions: { $gt: 1 } } },
  { $group: { _id: null, duplicateOrderGroups: { $sum: 1 }, additionalPaidTransactions: { $sum: { $subtract: ['$transactions', 1] } } } }],
  { maxTimeMS: 2500 });
  if (!Array.isArray(rows)) return result;
  const row = rows[0] || { duplicateOrderGroups: 0, additionalPaidTransactions: 0 };
  return { ...result, available: true,
    duplicateOrderGroups: Number.isFinite(row.duplicateOrderGroups) ? row.duplicateOrderGroups : null,
    additionalPaidTransactions: Number.isFinite(row.additionalPaidTransactions) ? row.additionalPaidTransactions : null };
}
