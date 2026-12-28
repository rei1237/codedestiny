// Per-use access for fortune-chat (Yeoni/Neo) consultations on the shared consultation pipeline.
// Activation accepts exactly what the existing fortune-chat route accepts (verifyPerUsePayment), then pins the
// durable record it found to the request. Every later claim re-reads that record in the caller's transaction,
// so a refund that commits first stops generation the same way it does for the Yeongnyangi access methods.
import { Payment, PointHistory, User } from '../lib/models.js';
import { createHttpError } from '../lib/http.js';
import { withMongoRetry } from '../lib/db.js';
import { verifyPerUsePayment } from '../lib/nakshatra-paid-access.js';
import { findMoonstoneSpendEvidence, moonstoneSpendRefundFilter } from '../lib/moonstone-spend-proof.js';
import { calculatePaidFeatureMembershipCreditCost } from '../lib/paid-feature-registry.js';
import { findGuardianFortuneFreeTrial } from '../lib/guardian-fortune-usage.js';
import { YeongnyangiRequest } from '../lib/yeongnyangi-models.js';
import { isChatOneQuestionKey } from '../../lib/fortune/chat-products.js';
import { chatCardClaim, chatPassClaim, chatPaymentMatch, chatPaymentRequestId } from './access-methods.js';
export { PER_USE_SOURCES } from './access-methods.js';

const paidStatuses = ['paid','success','fulfilled'];
// What the buyer chose on the consultation screen. Only `pass` lets the server spend pass quota
// (payment-gating: pass coverage only on an explicit pass command); `checkout` follows a payment window.
// `honey` spends 30 drops, only after no existing evidence was found (repository.js attachChatHoney).
export const CHAT_ACCESS_CHOICES = Object.freeze(['pass','checkout','honey']);
const readOptions = { retries: 1, retryOnOperationTimeout: true, retryAdmissionOnOverload: true };

const failure = (status, code, payload = {}) => {
  const error = createHttpError(status, code, { code, ...payload });
  error.code = code;
  return error;
};

const requestKeys = (rid, fields) => ({ $or: fields.map(field => ({ [field]: rid })) });
const pointFilter = (row, owner, rid) => ({
  _id: String(row.perUseEvidenceId || ''), userId: owner, featureKey: row.featureKey, kind: 'deduct',
  ...moonstoneSpendRefundFilter(), 'metadata.coinRefundedForUnlockFailure': { $ne: true },
  ...requestKeys(rid, ['metadata.requestId','metadata.idempotencyKey','metadata.purchaseId','metadata.orderId']),
});
const passRefundFrom = evidence => {
  const cycleKey = String(evidence?.metadata?.passCycleKey || ''), cost = Math.floor(Number(evidence?.metadata?.coinCost) || 0);
  return cycleKey && cost > 0 ? { cycleKey, cost } : undefined;
};
const minimumStones = row =>calculatePaidFeatureMembershipCreditCost(row.featureKey, Math.floor(Number(row.amountKRW) / 100));

/**
 * The stored per-use record, still active. Null means it is gone or revoked (the caller answers 409).
 * Database errors throw, so the caller never reports an outage as a missing payment.
 */
export async function findPerUseEvidence(row, owner, session = null, commitMarker = '') {
  const id = String(row._id), rid = chatPaymentRequestId(id), source = row.perUseSource;
  const mark = commitMarker ? { $set: { 'metadata.yeongnyangiCommit': commitMarker } } : null;
  const read = (model, filter, writable = true) => {
    const query = mark && writable ? model.findOneAndUpdate(filter, mark, { new: true }) : model.findOne(filter);
    if (session) query.session(session);
    return query.lean();
  };
  if (source === 'payment') {
    return read(Payment, { _id: String(row.perUseEvidenceId || ''), userId: owner, featureKey: row.featureKey,
      status: { $in: paidStatuses }, refundLock: null, 'metadata.unlockRevoked': { $ne: true },
      // A reserved delivery refund and a new generation cannot both hold the same payment.
      'metadata.yeongnyangiRefundPending': { $ne: true }, ...chatPaymentMatch(id) });
  }
  if (source === 'point') return read(PointHistory, pointFilter(row, owner, rid));
  if (source === 'ledger') {
    return findMoonstoneSpendEvidence(null, { userId: String(owner), featureKeys: [row.featureKey],
      tokens: [row.perUseEvidenceId, rid], session, minimumAmount: minimumStones(row),
      ...(commitMarker ? { claimRequestId: id, commitMarker } : {}) });
  }
  if (source === 'admin') return read(User, { _id: owner, role: { $regex: /^admin$/i } }, false);
  if (source === 'honey') {
    const { honeyCollections } = await import('../lib/honey-wallet.js');
    const { ledgers } = honeyCollections(), options = session ? { session } : {};
    const filter = { _id: String(row.perUseEvidenceId || ''), userId: String(owner), type: 'spend', featureKey: row.featureKey,
      refundedAt: { $exists: false } };
    const found = mark ? await ledgers.findOneAndUpdate(filter, mark, { ...options, returnDocument: 'after' }) : await ledgers.findOne(filter, options);
    return (found && Object.prototype.hasOwnProperty.call(found, 'value') ? found.value : found) || null;
  }
  return null;
}

// A card payment window for this consultation that has not failed yet can still approve; spending a pass or
// the free use meanwhile would charge twice. Same rule as the Yeongnyangi funding claim (payment-funding.js).
export async function assertNoOpenCheckout(env, owner, rid, featureKey) {
  const open = await withMongoRetry(env, () => Payment.findOne({ userId: owner, requestId: rid, paymentType: 'digital_content',
    $nor: [{ status: 'failed', failureStage: 'pg-retry-check', failureCode: { $in: ['PG_PAYMENT_FAILED','PG_PAYMENT_CANCELLED'] } }] }).select('_id').lean(), readOptions);
  if (open) throw failure(409, 'PG_PAYMENT_NOT_PAID', { paidFeatureKey: featureKey, paymentRequestId: rid });
}

// The pass spend runs outside any transaction, so the consultation is claimed first: card prepare cannot reserve it
// meanwhile (payment-intent.js assertChatPaymentIntent). Only a spend known not to have happened gives it back.
async function holdForPass(env, row, owner, rid) {
  const id = String(row._id), card = chatCardClaim(id), key = chatPassClaim(id);
  const unattached = { _id: id, userId: owner, featureKey: row.featureKey, state: 'CREATED', paymentId: null,
    $or: [{ accessMethod: null }, { accessMethod: { $exists: false } }] };
  const held = await withMongoRetry(env, () => YeongnyangiRequest.findOneAndUpdate({ ...unattached, paymentClaimOrderId: { $ne: card } },
    { $set: { paymentClaimOrderId: key } }, { new: true }).lean());
  if (!held) {
    const carded = await withMongoRetry(env, () => YeongnyangiRequest.findOne({ ...unattached, paymentClaimOrderId: card }).select('_id').lean(), readOptions);
    throw carded ? failure(409, 'PG_PAYMENT_NOT_PAID', { paidFeatureKey: row.featureKey, paymentRequestId: rid }) : failure(409, 'ACCESS_ALREADY_ATTACHED');
  }
  return () => withMongoRetry(env, () => YeongnyangiRequest.updateOne({ ...unattached, paymentClaimOrderId: key }, { $set: { paymentClaimOrderId: '' } }));
}

/**
 * Proves access for a fortune-chat consultation and returns what to store on it.
 * An existing payment, coin, moonlight-stone or pass use under `fc-<id>` wins, then a free use this request
 * already spent. New free access is retired; only an explicit pass choice can spend quota.
 * Historical free evidence can still resume its original request without a new spend.
 * Outages answer 503, never 402.
 */
export async function proveChatAccess(env, { row, userId, owner, coinPrice, choice = '' }) {
  const rid = chatPaymentRequestId(String(row._id)), featureKey = row.featureKey;
  const input = { userId, featureKey, coinPrice, requestId: rid };
  const required = () => failure(402, 'PAYMENT_REQUIRED', { paidFeatureKey: featureKey, paymentRequestId: rid });
  // 한 질문 상담은 카드로만 연다. 이용권을 고르면 증빙을 찾기 전에 거절하고, 카드(또는 관리자) 말고는 어떤 사용 기록도 받지 않는다.
  const cardOnly = isChatOneQuestionKey(featureKey);
  if (cardOnly && choice === 'pass') throw failure(402, 'DIRECT_ONLY_PAYMENT_REQUIRED', { paidFeatureKey: featureKey, paymentRequestId: rid });
  let proof = await verifyPerUsePayment(env, { ...input, requireExisting: true });
  if (proof?.proven === null) throw failure(503, 'PAYMENT_EVIDENCE_PENDING');
  if (cardOnly && !(proof?.proven === true && ['payment', 'admin'].includes(proof.source))) {
    throw choice === 'checkout' ? failure(503, 'PAYMENT_EVIDENCE_PENDING') : required();
  }
  if (proof?.proven !== true) {
    if (await withMongoRetry(env, () => findGuardianFortuneFreeTrial({ userId: owner, requestId: rid }), readOptions)) {
      return { accessMethod: 'ACCOUNT_FREE_TRIAL', consumeTrial: false };
    }
    if (choice === 'checkout') throw failure(503, 'PAYMENT_EVIDENCE_PENDING');
    if (choice !== 'pass') throw required();
    const release = await holdForPass(env, row, owner, rid);
    // Card orders prepared before the claim existed are still read once (nothing was spent, so the claim goes back).
    await assertNoOpenCheckout(env, owner, rid, featureKey).catch(async error => { await release(); throw error; });
    proof = await verifyPerUsePayment(env, input);
    if (proof?.proven === null) throw failure(503, 'PAYMENT_EVIDENCE_PENDING');
    if (proof?.proven !== true) { await release(); throw required(); }
  }
  const passRefund = proof.passRefund ? { cycleKey: proof.passRefund.cycleKey, cost: proof.passRefund.cost } : undefined;
  let stored;
  if (proof.source === 'admin') stored = { perUseSource: 'admin', perUseEvidenceId: '' };
  else if (proof.source === 'payment') stored = { perUseSource: 'payment', perUseEvidenceId: proof.transactionId };
  else if (proof.source === 'pass') {
    const { passUsageEvidenceId } = await import('../payments/passes.js');
    stored = { perUseSource: 'point', perUseEvidenceId: String(passUsageEvidenceId(userId, featureKey, rid)) };
  }
  else if (proof.transactionId) stored = { perUseSource: 'point', perUseEvidenceId: proof.transactionId };
  else {
    const ledger = await withMongoRetry(env, () => findMoonstoneSpendEvidence(env, { userId, featureKeys: [featureKey], tokens: [rid], minimumAmount: minimumStones(row) }), readOptions);
    stored = { perUseSource: 'ledger', perUseEvidenceId: ledger?.ledgerId || '' };
  }
  // The proof exists but its durable record is not readable yet (unsettled stone, receipt write pending).
  // Storing it unpinned would fail every later claim, so the buyer retries activation instead.
  const evidence = stored.perUseSource === 'admin' || stored.perUseEvidenceId
    ? await withMongoRetry(env, () => findPerUseEvidence({ ...row, ...stored }, owner), readOptions) : null;
  if (!evidence) throw failure(503, 'PAYMENT_EVIDENCE_PENDING');
  // A retry after the first activation spent the pass is proven by the stored use (requireExisting), which
  // carries no passRefund. The usage record holds the same cycle and cost, so the restore is not lost.
  const restore = passRefund || (proof.source === 'pass' ? passRefundFrom(evidence) : undefined);
  return { accessMethod: 'PER_USE', ...stored, ...(restore ? { perUsePassRefund: restore } : {}) };
}
