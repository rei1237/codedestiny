import { withMongoRetry } from './db.js';
import * as models from './models.js';
import { CONSULTATION_RECOVERY_ADAPTERS } from './consultation-recovery-registry.js';
import { loadConsultationRecoveryAdapter } from './consultation-recovery-task.js';
import { loadPaidNarrativeAdapter } from './paid-narrative-adapters.js';
import { resumePaidNarrativeOnServer } from './paid-narrative-delivery.js';
import { runWithAiLocale, storedAiLocale } from './ai-locale-context.js';

const DEDICATED = {
  'master-love-codex': ['MasterLoveCodexSession', () => import('../routes/master-love-codex.js')],
  'fusion-fortune': ['FusionFortuneConsultation', () => import('../routes/fusion-fortune.js')],
  'ziwei-deep-report': ['ZiweiDeepReport', () => import('../routes/ziwei-deep-report.js')],
};
export const GGUL_QUEUE_SERVICES = Object.freeze(['paid-narrative', ...Object.keys(DEDICATED), ...CONSULTATION_RECOVERY_ADAPTERS.map(([service]) => service)]);

// Shared result collections also contain Toss purchases. Keep their existing
// server-bound purchase checks and recovery runners outside the web outbox.
export async function isTossGgulDelivery(env, job, row) {
  if (row.accessSource === 'toss' || row.accessType === 'toss' || row.tossNative === true ||
      row.deliveryMeta?.tossIntentId || row.result?.namingPrompt?.tossIntentId ||
      row.metadata?.tossPaidNarrative === true || row.metadata?.paidNarrative?.input?.accessSource === 'toss') return true;
  // Fusion keeps provenance in its immutable native purchase, not the shared report.
  if (job.service !== 'fusion-fortune') return false;
  if (!row.idempotencyKey) throw new Error('DELIVERY_SOURCE_REQUEST_REQUIRED');
  const { TossNativeConsultation } = await import('../toss/models.js');
  return Boolean(await withMongoRetry(env, () => TossNativeConsultation.findOne({
    nativeService: 'fusion', ownerId: String(job.userId), requestId: row.idempotencyKey,
  }).select('_id').lean()));
}

export async function readGgulDelivery(env, job) {
  if (job.service === 'paid-narrative') return withMongoRetry(env, () => models.ServiceExecutionTransaction.findOne({
    userId: job.userId, executionKey: job.recordId, 'metadata.paidNarrative': { $exists: true },
  }).lean());
  if (DEDICATED[job.service]) return withMongoRetry(env, () => models[DEDICATED[job.service][0]].findOne({ userId: job.userId, id: job.recordId }).lean());
  const spec = CONSULTATION_RECOVERY_ADAPTERS.find(([service]) => service === job.service);
  if (!spec) return null;
  const [, modelName, extra] = spec;
  if (!modelName) {
    const adapter = await loadConsultationRecoveryAdapter(job.service);
    return adapter.readQueuedConsultation(env, job.userId, job.recordId);
  }
  const key = modelName === 'SukuyoCompatibilityAiConsultation' ? '_id' : modelName === 'PaidExecutionRecord' ? 'executionId' : modelName === 'ServiceExecutionTransaction' ? 'executionKey' : 'id';
  const identity = Object.fromEntries(Object.entries(extra).filter(([field]) => ['featureId', 'featureKey', 'serviceType'].includes(field)));
  return withMongoRetry(env, () => models[modelName].findOne({ ...identity, userId: job.userId, [key]: job.recordId }).lean());
}

export function ggulDeliveryState(row, now = Date.now()) {
  if (!row) return 'missing';
  if (['refunded', 'cancelled', 'canceled'].includes(row.status) ||
      row.refundStatus === 'refunded' || ['refunded', 'cancelled', 'canceled'].includes(row.llmMeta?.deliveryRefund?.status)) return 'cancelled';
  if (['pending', 'failed', 'refund_failed'].includes(row.refundStatus) || row.metadata?.paidNarrativeRetry?.refundApprovedAt || row.llmMeta?.deliveryRefund || row.llmMeta?.refundEligibleAt) return 'review_required';
  if (row.status === 'completed' || row.premiumStatus === 'completed' || row.deliveryStatus === 'delivered') return 'completed';
  if (['generation_failed', 'failed'].includes(row.status) || row.metadata?.paidNarrative?.exhaustionClaimed ||
      row.metadata?.paidNarrativeRecovery?.reviewRequired || row.deliveryMeta?.reviewRequired || row.generationSnapshot?.recovery?.reviewRequired || row.llmMeta?.recovery?.reviewRequired || row.metadata?.retryable || (row.status === 'partial' && row.basis?.snapshot && row.contractVersion)) return 'review_required';
  const created = Math.max(...[row.createdAt, row.llmMeta?.retryable?.reopenedAt, row.metadata?.retryReopenedAt, row.metadata?.paidNarrativeRetry?.reopenedAt, row.result?.namingPrompt?.retryable?.reopenedAt, row.deliveryMeta?.retryable?.reopenedAt].map(value => new Date(value || 0).getTime() || 0));
  if (created && now - created >= (row.metadata?.paidNarrative ? 6 : 7) * 86400000) return 'review_required';
  return 'pending';
}

export async function resumeGgulDelivery(env, job, row) {
  if (job.service === 'paid-narrative') {
    const adapter = await loadPaidNarrativeAdapter(env, row.featureKey, row.reportType, String(row.userId));
    if (!adapter) throw Object.assign(new Error('Delivery adapter unavailable'), { code: 'ADAPTER_UNAVAILABLE' });
    return resumePaidNarrativeOnServer(env, row, adapter);
  }
  const adapter = DEDICATED[job.service] ? await DEDICATED[job.service][1]() : await loadConsultationRecoveryAdapter(job.service);
  return runWithAiLocale(storedAiLocale(row), () => adapter.resumeConsultationOnServer(env, row));
}
