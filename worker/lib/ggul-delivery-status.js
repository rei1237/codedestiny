import { GgulDeliveryJob } from './ggul-delivery-model.js';
import { withMongoRetry } from './db.js';
import { RECORD_SERVICES, savedRecordPath } from '../../lib/records/service-registry.js';
import { CONSULTATION_RECOVERY_ADAPTERS } from './consultation-recovery-registry.js';

export function ggulDeliveryLink(job) {
  const spec = CONSULTATION_RECOVERY_ADAPTERS.find(([service]) => service === job.service);
  const sourceId = { 'paid-narrative': 'executions', 'fortune-tea-house': 'tea',
    'master-love-codex': 'codex', 'fusion-fortune': 'fusion', 'ziwei-deep-report': 'ziwei-deep' }[job.service];
  const source = sourceId ? RECORD_SERVICES.find(item => item.id === sourceId)
    : spec?.[1] ? RECORD_SERVICES.find(item => item.model === spec[1]) : undefined;
  // PaidExecutionRecord's library id is its Mongo id, not executionId. The
  // library can resolve the original there without inventing a result URL.
  const href = source && source.id !== 'paid-results' ? savedRecordPath(source.id, job.recordId) : '/records/';
  return { serviceName: source?.name || '상담', href };
}

async function listOrderAdmissions(env, userId) {
  const { Payment } = await import('./models.js');
  const { activePaidOrder } = await import('../payments/consultation-dispatch.js');
  const { consultationChannel, PREPARED_PRODUCTS } = await import('../payments/consultation-products.js');
  const rows = await withMongoRetry(env, () => Payment.find({ ...activePaidOrder, userId,
    'consultationDispatch.state': { $in: ['pending', 'review_required'] } })
    .select('merchantUid featureKey requestId paidAt pricingSnapshot.productName consultationDispatch.state').sort({ paidAt: -1 }).limit(20).lean());
  return rows.filter(row => ['prepared','narrative'].includes(consultationChannel(row))).map(row => ({
    id: row.merchantUid, service: PREPARED_PRODUCTS[row.featureKey] || 'paid-narrative', serviceName: row.pricingSnapshot?.productName || '상담',
    status: row.consultationDispatch.state, createdAt: row.paidAt, href: '/records/',
  }));
}

export async function listGgulDeliveryStatuses(env, userId, options = {}) {
  const model = options.model || GgulDeliveryJob;
  const jobs = await withMongoRetry(env, () => model.find({ userId: String(userId),
    $or: [{ status: { $in: ['pending', 'review_required'] } }, { status: 'completed', completedAt: { $gte: new Date(Date.now() - 86400000) } }],
  }).sort({ createdAt: -1 }).limit(20).lean());
  const prepared = await (options.listPrepared || (await import('./ggul-prepared-delivery.js')).listPreparedGgulStatuses)(env, userId);
  const admissions = await (options.listOrders || listOrderAdmissions)(env, userId);
  return [...admissions, ...jobs.map(job => ({ id: job._id, service: job.service, status: job.status,
    createdAt: job.createdAt, completedAt: job.completedAt || null, ...ggulDeliveryLink(job) })),
    ...prepared.map(row => ({ id: row.id, service: row.service, status: row.status, createdAt: row.createdAt,
      serviceName: ggulDeliveryLink(row).serviceName, href: '/records/' }))]
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 20);
}
