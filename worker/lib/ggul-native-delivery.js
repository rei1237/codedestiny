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
