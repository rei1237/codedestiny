import { randomUUID } from 'node:crypto';
import { connectDb, withMongoRetry } from '../lib/db.js';
import { Payment } from '../lib/models.js';
import { createOperatorAlertSender } from './fulfillment-alert.js';
import { maskId } from './log.js';
import { consultationChannel } from './consultation-products.js';

export const activePaidOrder = {
  status: { $in: ['paid', 'success', 'fulfilled'] }, purchaseType: { $ne: 'GIFT' },
  refundLock: null, 'metadata.unlockRevoked': { $ne: true },
  'metadata.duplicatePaymentReviewRequired': { $ne: true },
  'metadata.yeongnyangiRefundPending': { $ne: true },
  'metadata.refundStatus': { $nin: ['pending', 'refund_pending', 'refunded', 'refund_failed'] },
};

async function admit(env, order) {
  const purchase = { ...order, requestId: order.requestId || order.idempotencyKey };
  switch (consultationChannel(purchase)) {
    case 'prepared': {
      if (!env.GGUL_DELIVERY_QUEUE) return 'retry';
      const { preparedPurchaseId, processPreparedGgulDelivery } = await import('../lib/ggul-prepared-delivery.js');
      const state = await processPreparedGgulDelivery(env, preparedPurchaseId(purchase), { approvedInputHash: order.consultationDispatch.approvedInputHash });
      return ['admitted', 'review_required'].includes(state) ? state : 'retry';
    }
    case 'narrative': {
      if (!env.GGUL_DELIVERY_QUEUE) return 'retry';
      const { promotePaidIntentForPurchase } = await import('../lib/paid-narrative-intent.js');
      const { outcome } = await promotePaidIntentForPurchase(env, purchase);
      if (['promoted', 'execution_exists'].includes(outcome)) return 'admitted';
      return ['not_found', 'INPUT_MISMATCH', 'revoked'].includes(outcome) ? 'review_required' : 'retry';
    }
    case 'fortune':
      if (!env.YEONGNYANGI_QUEUE) return 'retry';
      await env.YEONGNYANGI_QUEUE.send({ requestId: purchase.requestId.slice(3) });
      return 'admitted';
    case 'beauty':
      return await (await import('../yeoni-beauty/work.js')).enqueueBeautyPayment(env, purchase) ? 'admitted' : 'retry';
    case 'education':
      return await (await import('../neo-education/work.js')).enqueueNeoEducationPayment(env, purchase) ? 'admitted' : 'retry';
    default: return 'review_required';
  }
}

// dueAt doubles as the expiring claim. A late writer cannot acknowledge its successor.
export async function dispatchConsultationOrder(env, orderId, options = {}) {
  const model = options.model || Payment, now = new Date(options.now ?? Date.now());
  const run = options.run || (fn => withMongoRetry(env, fn, { retries: 0 }));
  const token = randomUUID();
  const order = await run(() => model.findOneAndUpdate({ ...activePaidOrder, merchantUid: orderId,
    entitlementGrantedAt: { $ne: null }, 'consultationDispatch.state': { $in: ['pending', 'review_required'] },
    'consultationDispatch.dueAt': { $lte: now },
  }, { $set: { 'consultationDispatch.token': token, 'consultationDispatch.dueAt': new Date(+now + 600000) },
    $inc: { 'consultationDispatch.attempts': 1 } }, { new: true }).lean());
  if (!order) return 'skipped';
  const owner = { ...activePaidOrder, merchantUid: orderId, 'consultationDispatch.token': token };
  const attempts = order.consultationDispatch.attempts;
  let state = order.consultationDispatch.state;
  if (state === 'pending') {
    try { state = await (options.admit || admit)(env, order); }
    catch { state = 'retry'; }
  }
  let due = state === 'retry' ? new Date(+now + Math.min(3600000, 60000 * 2 ** Math.min(attempts, 6))) : null;
  const set = { 'consultationDispatch.state': state === 'retry' ? 'pending' : state };
  if ((state === 'review_required' || (state === 'retry' && attempts >= 3)) && !order.consultationDispatch.alertedAt) {
    const notify = options.notify || createOperatorAlertSender(env);
    const reported = await notify({ subject: '[결제 전달] 상담 생성 접수 확인 필요',
      text: [maskId(orderId), order.featureKey, attempts + '회'].join(' · ') }).catch(() => null);
    if (reported?.delivered) set['consultationDispatch.alertedAt'] = now;
    else due ||= new Date(+now + 3600000);
  }
  const unset = { 'consultationDispatch.token': '' };
  if (due) set['consultationDispatch.dueAt'] = due;
  else unset['consultationDispatch.dueAt'] = '';
  await run(() => model.updateOne(owner, { $set: set, $unset: unset }));
  return state;
}

export async function recoverConsultationOrders(env, options = {}) {
  const model = options.model || Payment;
  await (options.connectDb || connectDb)(env);
  const due = await withMongoRetry(env, () => model.find({ ...activePaidOrder, entitlementGrantedAt: { $ne: null },
    'consultationDispatch.dueAt': { $lte: new Date() } }).select('merchantUid').sort({ 'consultationDispatch.dueAt': 1 }).limit(20).lean());
  // One failed order must not prevent later orders from being claimed.
  for (const order of due) {
    try { await dispatchConsultationOrder(env, order.merchantUid, options); }
    catch { console.warn('[order-delivery] recovery pending', maskId(order.merchantUid)); }
  }
}
