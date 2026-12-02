import { consultationChannel } from './consultation-products.js';
import { paymentError } from './errors.js';

// Called before a new debit/order, never while confirming money already paid.
// Each producer validates and confirms its immutable input before this gate.
export async function assertGgulDeliveryPrepared(env, purchase, options = {}) {
  const channel = consultationChannel(purchase);
  // Both released Worker configurations set NODE_ENV=production. Unbound local adapters are offline fixtures.
  if (options.cardCheckout && channel && env.NODE_ENV === 'production') {
    const binding = ['prepared', 'narrative'].includes(channel) ? env.GGUL_DELIVERY_QUEUE : env.YEONGNYANGI_QUEUE;
    if (!binding) throw paymentError('INTERNAL_ERROR', '상담을 준비하고 있어요. 잠시 후 다시 시도해 주세요.');
  }
  if (!env.GGUL_DELIVERY_QUEUE || purchase.purchaseType === 'GIFT' || channel === 'fortune') return;
  const narrative = options.narrative || await import('../lib/paid-narrative-intent.js');
  const prepared = options.prepared || await import('../lib/ggul-prepared-delivery.js');
  const supported = narrative.isPaidNarrativeIntentFeature(purchase.featureKey);
  const ready = supported ? await narrative.hasPaidNarrativeIntent(env, purchase)
    : prepared.supportedPreparedGgulFeature(purchase.featureKey) ? await prepared.hasPreparedGgulPurchase(env, purchase) : true;
  if (!ready) throw paymentError('INVALID_REQUEST', '상담 입력을 저장하지 못했어요. 상담 화면에서 입력을 확인한 뒤 다시 시도해 주세요.');
}

// Confirmation, webhook replay, reconciliation and pass/moonstone consumption
// share this trigger. Durable inputs remain the retry source if publishing fails.
export async function dispatchPaidGgulPurchase(env, purchase, options = {}) {
  if (!env.GGUL_DELIVERY_QUEUE || !purchase?.userId || !purchase?.requestId || purchase.purchaseType === 'GIFT') return;
  if (purchase.status && !['paid', 'success', 'fulfilled'].includes(purchase.status)) return;
  const identity = { userId: String(purchase.userId), featureKey: String(purchase.featureKey || ''), requestId: String(purchase.requestId) };
  try {
    const narrative = options.narrative || await import('../lib/paid-narrative-intent.js');
    const prepared = options.prepared || await import('../lib/ggul-prepared-delivery.js');
    const outcomes = await Promise.allSettled([
      narrative.promotePaidIntentForPurchase(env, identity), prepared.enqueuePreparedGgulPurchase(env, identity),
    ]);
    if (outcomes.some(result => result.status === 'rejected')) console.warn('[ggul-delivery]', JSON.stringify({ service: identity.featureKey, code: 'PAID_ADMISSION_PENDING' }));
  } catch {
    console.warn('[ggul-delivery]', JSON.stringify({ service: identity.featureKey, code: 'PAID_ADMISSION_PENDING' }));
  }
}
