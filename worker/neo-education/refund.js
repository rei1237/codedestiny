import { NEO_EDUCATION_PRODUCT } from '../../lib/neo-education/product.mjs';
import { MonthlyCreditLedger, PointHistory } from '../lib/models.js';
import { createPaymentContext, toObjectId, withPaymentDb } from '../payments/db.js';
import { claimRefund, settleRefund } from '../payments/orders.js';
import { revokePurchaseEntitlement } from '../payments/executions.js';
import { releaseOrderMoonstones } from '../payments/moonstone.js';
import { assertPgAmount, restoreMonthly, restorePass } from '../lib/consultation-delivery-refund.js';
import { cancelPortOnePayment, fetchPortOnePayment } from '../lib/portone.js';
import { NeoEducationOrder, neoEducationIdentity, neoEducationPaidStatuses, readNeoEducationDirectProof } from './billing.js';

const err = code => Object.assign(new Error(code), { code });

export async function settleNeoEducationRefund(env, row, deps = {}) {
  if (!row || row.featureKey !== NEO_EDUCATION_PRODUCT.key || row.status !== 'refund_pending') return false;
  const ctx = createPaymentContext({ route: 'neo-education-refund' });
  const run = task => (deps.withDb || withPaymentDb)(env, ctx, task);
  const now = deps.now?.() || new Date();
  const id = { ...neoEducationIdentity(row.userId, row.id), featureKey: row.featureKey, status: 'refund_pending' };
  const token = crypto.randomUUID();
  const claim = await run(db => db.findOneAndUpdate(NeoEducationOrder, { ...id, 'cancellation.nextAt': { $lte: now },
    $or: [{ 'cancellation.leaseUntil': null }, { 'cancellation.leaseUntil': { $lte: now } }] },
    { $set: { 'cancellation.token': token, 'cancellation.leaseUntil': new Date(now.getTime() + 120000) },
      $inc: { 'cancellation.attempts': 1 } }, { returnDocument: 'after' }));
  if (!claim) return false;
  const owned = { ...id, 'cancellation.token': token };
  const method = claim.purchase.method;
  const identity = { id: claim.id, idempotencyKey: claim.id, userId: claim.userId };
  try {
    let amount, restoredAmount = 0;
    if (method === 'single_purchase') {
      const linked = await run(db => (deps.readDirectProof || readNeoEducationDirectProof)(db, claim, { allowRefund: true }));
      const payment = linked?.payment;
      if (!payment || payment.merchantUid !== claim.payment?.ref || payment.metadata?.paypalCharge
        || payment.metadata?.googlePlay || payment.metadata?.appStore || payment.orderState === 'PARTIAL_CANCELLED') throw err('REFUND_PROOF_REVIEW');
      const fetch = deps.fetchPayment || fetchPortOnePayment;
      let pg = await fetch(env, payment.merchantUid);
      const check = (fact, cancelled) => {
        if (fact?.paymentId !== payment.merchantUid) throw err('REFUND_PROOF_REVIEW');
        assertPgAmount(fact, payment, cancelled);
      };
      check(pg, pg.status === 'cancelled');
      if (pg.status !== 'cancelled') {
        if (pg.status !== 'paid' || !neoEducationPaidStatuses.includes(payment.status)) throw err('REFUND_STATE_REVIEW');
        const reserved = await run(db => claimRefund(db, { orderId: payment.merchantUid, now }));
        if (!reserved) throw err('REFUND_PENDING');
        await (deps.cancelPayment || cancelPortOnePayment)(env, { merchantUid: payment.merchantUid,
          impUid: payment.impUid || undefined, checksum: Number(payment.paymentAmount),
          reason: '네오의 별빛 진로 지도 미제공 취소', idempotencyKey: `neo-education-refund:${claim.id}` });
        pg = await fetch(env, payment.merchantUid);
      }
      if (pg.status !== 'cancelled') throw err('REFUND_PENDING');
      check(pg, true);
      await run(db => db.transaction(async tx => {
        await settleRefund(tx, { orderId: payment.merchantUid, now });
        await revokePurchaseEntitlement(tx, payment.merchantUid, now);
      }));
      restoredAmount = Number(payment.pricingSnapshot?.moonstoneDiscount?.quantity || 0);
      if (restoredAmount && !await run(db => (deps.releaseDiscount || releaseOrderMoonstones)(db, payment.merchantUid)))
        throw err('REFUND_DISCOUNT_PENDING');
      amount = Number(payment.paymentAmount);
    } else if (method === 'membership_pass') {
      const pass = await run(db => db.findOne(PointHistory, { _id: toObjectId(claim.cancellation.pass?.id), userId: claim.userId,
        featureKey: claim.featureKey, 'metadata.requestId': claim.id, kind: 'deduct' }));
      if (!pass || String(pass._id) !== claim.payment?.ref || Number(pass.metadata?.coinCost) !== claim.purchase.passCost
        || !['PASS', 'FAMILY'].includes(pass.metadata?.accessMethod) || pass.metadata?.passBudgetExempt) throw err('REFUND_PROOF_REVIEW');
      await run(db => (deps.restorePass || restorePass)(db, identity, pass));
      amount = Number(pass.metadata.coinCost);
    } else if (method === 'moonlight_stone') {
      const snapshot = claim.cancellation.monthly;
      const original = await run(db => db.findOne(MonthlyCreditLedger, { _id: toObjectId(snapshot?.ledgerId), userId: claim.userId,
        serviceKey: claim.featureKey, sourceId: claim.id, type: 'MONTHLY_CREDIT_SPEND', amount: snapshot?.amount }));
      if (!original || String(original._id) !== claim.payment?.ref || snapshot.amount !== claim.purchase.monthlyCost) throw err('REFUND_PROOF_REVIEW');
      await run(db => (deps.restoreMonthly || restoreMonthly)(db, identity, snapshot, claim.featureKey, now));
      amount = snapshot.amount;
    } else throw err('REFUND_PROOF_REVIEW');
    const result = await run(db => db.updateOne(NeoEducationOrder, owned, { $set: { status: 'refunded', updatedAt: now,
      'cancellation.refund': { state: 'completed', method, amount, discountMoonstoneUnits: restoredAmount, completedAt: now } },
      $unset: { 'cancellation.token': '', 'cancellation.leaseUntil': '' } }));
    return result.modifiedCount === 1;
  } catch (error) {
    const code = String(error?.code || '');
    const manual = /REVIEW$/.test(code) || ['REFUND_PASS_SOURCE_REVIEW'].includes(code);
    const delay = Math.min(3600000, 60000 * 2 ** Math.min(claim.cancellation.attempts, 6));
    await run(db => db.updateOne(NeoEducationOrder, owned, { $set: { status: manual ? 'refund_review' : 'refund_pending',
      'cancellation.refund.state': manual ? 'manual_review' : 'pending',
      'cancellation.nextAt': new Date(now.getTime() + delay), updatedAt: now },
      $unset: { 'cancellation.token': '', 'cancellation.leaseUntil': '' } }));
    return false;
  }
}


