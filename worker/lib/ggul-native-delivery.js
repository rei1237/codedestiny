import { GGUL_GENERATION_MS, GGUL_LEASE_MS, inGgulDeliveryWorker } from './ggul-delivery-context.js';

// HTTP callers must respect the longer lease too, even though only the queue
// gets the longer generation budget. Otherwise a browser can steal its lease.
export const ggulNativeLeaseMs = (env, ordinary) => env.GGUL_DELIVERY_QUEUE ? Math.max(ordinary, GGUL_LEASE_MS) : ordinary;
export const ggulNativeBudgetMs = ordinary => inGgulDeliveryWorker() ? GGUL_GENERATION_MS : ordinary;
export const ggulNativeTimeoutMs = (configured, ordinary) => inGgulDeliveryWorker()
  ? Math.min(GGUL_GENERATION_MS, Number(configured) > 0 ? Number(configured) : GGUL_GENERATION_MS) : ordinary;
export async function deferStoredGgulDelivery(env, service, userId, recordId, accessType) {
  if (!env.GGUL_DELIVERY_QUEUE || inGgulDeliveryWorker() || accessType === 'admin') return false;
  const { enqueueGgulDelivery } = await import('./ggul-delivery-queue.js');
  try { return await enqueueGgulDelivery(env, { service, userId: String(userId), recordId: String(recordId) }); }
  catch { throw Object.assign(new Error('Result storage unavailable'), { code: 'RESULT_STORAGE_UNAVAILABLE', resultId: String(recordId) }); }
}

// Only trusted server admission supplies requireExisting. A vanished receipt must
// never turn admission into a new pass purchase based on current entitlement.
export async function existingGgulPassAccess({ userId, user, featureKey, requestId }, options = {}) {
  const receipt = options.receipt || (await import('./pass-consumption.js')).hasConsumedPassFeature;
  if (!await receipt(user || { _id: userId }, featureKey, requestId)) return { ok: false, reason: 'PAYMENT_REQUIRED' };
  return { ok: true, accessType: 'pass', accessSource: 'license_pass', source: 'pass-receipt',
    paymentId: '', featureKey, usageAlreadyApplied: true, prepaid: true };
}
