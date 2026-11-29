import { withMongoRetry } from './db.js';
import * as models from './models.js';
import { CONSULTATION_RECOVERY_ADAPTERS } from './consultation-recovery-registry.js';
import { loadConsultationRecoveryAdapter } from './consultation-recovery-task.js';
import { loadPaidNarrativeAdapter } from './paid-narrative-adapters.js';
import { resumePaidNarrativeOnServer } from './paid-narrative-delivery.js';
import { runWithAiLocale, storedAiLocale } from './ai-locale-context.js';

export const GGUL_QUEUE_SERVICES = Object.freeze(['paid-narrative', ...CONSULTATION_RECOVERY_ADAPTERS.map(([service]) => service)]);

export async function readGgulDelivery(env, job) {
  if (job.service === 'paid-narrative') return withMongoRetry(env, () => models.ServiceExecutionTransaction.findOne({
    userId: job.userId, executionKey: job.recordId, 'metadata.paidNarrative': { $exists: true },
  }).lean());
  const spec = CONSULTATION_RECOVERY_ADAPTERS.find(([service]) => service === job.service);
  if (!spec) return null;
  const [, modelName, extra] = spec;
  if (!modelName) {
    const adapter = await loadConsultationRecoveryAdapter(job.service);
    return adapter.readQueuedConsultation(env, job.userId, job.recordId);
  }
  const key = modelName === 'PaidExecutionRecord' ? 'executionId' : modelName === 'ServiceExecutionTransaction' ? 'executionKey' : 'id';
  return withMongoRetry(env, () => models[modelName].findOne({ ...extra, userId: job.userId, [key]: job.recordId }).lean());
}

export function ggulDeliveryState(row, now = Date.now()) {
  if (!row) return 'missing';
  if (['refunded', 'cancelled', 'canceled'].includes(row.status) ||
      ['pending', 'refunded', 'failed', 'refund_failed'].includes(row.refundStatus) || row.metadata?.paidNarrativeRetry?.refundApprovedAt ||
      row.llmMeta?.deliveryRefund || row.llmMeta?.refundEligibleAt) return 'cancelled';
  if (row.status === 'completed' || row.premiumStatus === 'completed' || row.deliveryStatus === 'delivered') return 'completed';
  if (['generation_failed', 'failed'].includes(row.status) || row.metadata?.paidNarrative?.exhaustionClaimed ||
      row.metadata?.paidNarrativeRecovery?.reviewRequired) return 'review_required';
  const created = new Date(row.createdAt || 0).getTime();
  if (created && now - created >= 6 * 86400000) return 'review_required';
  return 'pending';
}

export async function resumeGgulDelivery(env, job, row) {
  if (job.service === 'paid-narrative') {
    const adapter = await loadPaidNarrativeAdapter(env, row.featureKey, row.reportType, String(row.userId));
    if (!adapter) throw Object.assign(new Error('Delivery adapter unavailable'), { code: 'ADAPTER_UNAVAILABLE' });
    return resumePaidNarrativeOnServer(env, row, adapter);
  }
  const adapter = await loadConsultationRecoveryAdapter(job.service);
  return runWithAiLocale(storedAiLocale(row), () => adapter.resumeConsultationOnServer(env, row));
}
