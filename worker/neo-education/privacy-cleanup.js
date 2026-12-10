import { LifeCalibration, LifeCalibrationConsent, LifeEvent } from '../lib/life-calibration-models.js';
import { Payment, ProfileCard, User } from '../lib/models.js';
import { createPaymentContext, toObjectId, withPaymentDb } from '../payments/db.js';
import { revivableClosedOrderFilter } from '../payments/orders.js';
import { NeoEducationOrder } from './models.js';
import { NeoEducationConsent, NeoEducationSubject } from './privacy-models.js';
import { createNeoEducationPrivacyDependencies, invalidateNeoEducationSubjects } from './privacy-db.js';
import { minimizeNeoEducationCompletedInputs } from './retention.js';

const featureKey = 'neo-education-career';
const settled = ['refunded', 'content_deleted', 'cancelled_unpaid', 'consent_withdrawn'];
const runner = (env, deps, route) => fn => (deps.withDb || withPaymentDb)(env, createPaymentContext({ route }), fn);
const pendingResponse = () => ({ ok: false, code: 'ACCOUNT_SETTLEMENT_PENDING',
  message: '자녀 정보 처리와 생성을 중단하고 네오 상담 입력·원문을 삭제했습니다. 네오의 별빛 진로 지도에 확인 중인 결제 또는 환급 정산이 있어 계정 탈퇴 완료를 보류했습니다. 구매 내역을 확인하거나 고객센터에 정산 상태를 문의해 주세요. 정산 후 다시 탈퇴할 수 있습니다.',
  contactPath: '/contact/', recordsPath: '/records/', accountWithdrawalState: 'settlement-pending' });
async function stop(env, row, deps) {
  const handler = deps.stopSubjectOrders || (await import('./work.js')).stopNeoEducationSubjectOrders;
  return handler(env, String(row.userId), row.receiptId, deps);
}
// Event replacement / cache fills also write this account's consent document.
// A concurrent delete therefore either sees their committed rows or makes them retry after the card is gone.
async function deleteLifeRows(tx, userId, profileId, removeConsent = false) {
  const uid = String(userId);
  if (removeConsent) await tx.deleteOne(LifeCalibrationConsent, { _id: uid });
  else await tx.updateOne(LifeCalibrationConsent, { _id: uid }, { $inc: { mutationSequence: 1 } });
  const filter = profileId ? { userId: uid, profileId } : { userId: uid };
  for (const model of [LifeEvent, LifeCalibration]) {
    const rows = await tx.find(model, filter, { projection: { _id: 1 } });
    for (const row of rows) await tx.deleteOne(model, { _id: row._id, ...filter });
  }
}

async function deleteProfiles(tx, userId, profileId) {
  const filter = { userId: toObjectId(userId), ...(profileId ? { profileId } : {}) };
  const rows = await tx.find(ProfileCard, filter, { projection: { _id: 1, profileId: 1 } });
  for (const row of rows) await tx.deleteOne(ProfileCard, { ...filter, profileId: row.profileId });
}
async function unsettledAccount(tx, userId) {
  const user = toObjectId(userId);
  if (await tx.findOne(NeoEducationOrder, { userId: user, featureKey, status: { $nin: settled } })) return true;
  // A cancelled local intent is not evidence that an in-flight PG payment was cancelled.
  const payments = await tx.find(Payment, { userId: user, featureKey,
    $or: [{ status: { $nin: ['refunded', 'cancelled', 'failed'] } }, revivableClosedOrderFilter()] },
    { projection: { requestId: 1, status: 1, merchantUid: 1 } });
  for (const payment of payments) {
    const delivered = await tx.findOne(NeoEducationOrder, { userId: user, featureKey, id: payment.requestId,
      status: 'content_deleted', 'payment.ref': payment.merchantUid });
    if (!delivered || !['paid', 'success', 'fulfilled'].includes(payment.status)) return true;
  }
  return Boolean(await tx.findOne(NeoEducationConsent, { userId: String(userId), status: 'revoked', cleanupState: 'pending' }));
}

/** Receipt fence and ProfileCard mutation commit atomically. Failure leaves the card intact. */
export async function deleteNeoEducationProfileWithConsent(env, { userId, profileId, cardId, now = new Date() }, deps = {}) {
  const run = runner(env, deps, 'neo-education-profile-delete');
  return run(db => db.transaction(async tx => {
    const profile = await tx.findOne(ProfileCard, { userId: toObjectId(userId), profileId, ...(cardId ? { _id: cardId } : {}) });
    if (!profile) return null;
    await invalidateNeoEducationSubjects(tx, { userId, profileId, now });
    await tx.updateMany(NeoEducationOrder, { userId: toObjectId(userId), featureKey, 'subject.profileId': profileId }, {
      $unset: { input: '', result: '', resultSeal: '', readBasis: '', 'subject.nickname': '', 'generation.token': '', 'generation.leaseUntil': '' },
      $set: { 'generation.state': 'stopped-for-withdrawal', updatedAt: now },
    });
    await deleteLifeRows(tx, userId, profileId);
    const result = await tx.deleteOne(ProfileCard, { _id: profile._id, userId: toObjectId(userId), profileId });
    if (result.deletedCount !== 1) throw new Error('PROFILE_DELETE_STATE_CHANGED');
    return profile;
  }));
}

/** Revocation persists even if fulfillment cleanup fails. No refund/LLM call is made here. */
export async function recoverNeoEducationPrivacy(env, deps = {}) {
  const run = runner(env, deps, 'neo-education-privacy-recovery');
  const rows = await run(db => createNeoEducationPrivacyDependencies(db).listPendingRevocations(6));
  const summary = { processed: 0, pending: 0, failed: 0 };
  for (const row of rows) {
    try {
      const result = await stop(env, row, deps);
      if (result?.more !== false) { summary.pending++; continue; }
      await run(db => createNeoEducationPrivacyDependencies(db).markCleanupComplete({ userId: row.userId, receiptId: row.receiptId }));
      summary.processed++;
    } catch { summary.failed++; } // No subject IDs, proofs or private content in logs/metrics.
  }
  const retention = await minimizeNeoEducationCompletedInputs(env, deps);
  if (retention.enabled) summary.inputRetention = retention;
  return summary;
}

/** Called only AFTER withdrawal reauthentication and explicit irreversible-delete confirmation. */
export async function prepareNeoEducationAccountWithdrawal(env, userId, deps = {}) {
  const now = deps.now?.() || new Date(), run = runner(env, deps, 'neo-education-withdraw-prepare');
  const receipts = await run(db => db.transaction(async tx => {
    const subjects = await tx.find(NeoEducationSubject, { userId: String(userId) }, { projection: { subjectId: 1 } });
    const order = await tx.findOne(NeoEducationOrder, { userId: toObjectId(userId), featureKey });
    if (!subjects.length && !order) return [];
    await invalidateNeoEducationSubjects(tx, { userId, now });
    // Privacy erasure never waits for PG or funding proof. Monetary evidence stays separate.
    await tx.updateMany(NeoEducationOrder, { userId: toObjectId(userId), featureKey }, {
      $unset: { input: '', result: '', resultSeal: '', readBasis: '', 'subject.nickname': '', 'generation.token': '', 'generation.leaseUntil': '' },
      $set: { 'generation.state': 'stopped-for-withdrawal', updatedAt: now },
    });
    await deleteLifeRows(tx, userId);
    await deleteProfiles(tx, userId);
    // Legacy embedded child profiles must not survive a pending account settlement.
    await tx.updateOne(User, { _id: toObjectId(userId) }, { $set: { destinyProfiles: [], destinyProfilesCurrentId: '', destinyProfilesLockedCurrentId: '' } });
    return tx.find(NeoEducationConsent, { userId: String(userId), status: 'revoked', cleanupState: 'pending' });
  }));
  for (const row of receipts) {
    try {
      const result = await stop(env, row, deps);
      if (result?.more === false) await run(db => createNeoEducationPrivacyDependencies(db).markCleanupComplete({ userId, receiptId: row.receiptId }));
    } catch { /* The deny fence stays in place and cron retries the durable pending receipt. */ }
  }
  return await run(db => unsettledAccount(db, userId)) ? pendingResponse() : { ok: true };
}

/** Re-check pending money inside the same transaction as final account anonymization. */
export async function completeNeoEducationAccountWithdrawal(env, userId, anonymize, deps = {}) {
  const now = deps.now?.() || new Date(), run = runner(env, deps, 'neo-education-withdraw-complete');
  return run(db => db.transaction(async tx => {
    if (await unsettledAccount(tx, userId)) throw Object.assign(new Error('ACCOUNT_SETTLEMENT_PENDING'), { code: 'ACCOUNT_SETTLEMENT_PENDING', payload: pendingResponse() });
    await invalidateNeoEducationSubjects(tx, { userId, now });
    await deleteLifeRows(tx, userId, null, true);
    await deleteProfiles(tx, userId);
    return anonymize(tx);
  }));
}
