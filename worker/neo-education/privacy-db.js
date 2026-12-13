import { ProfileCard } from '../lib/models.js';
import { toObjectId, toUserIdString } from '../payments/db.js';
import { NeoEducationConsent, NeoEducationSubject, NeoEducationVerification } from './privacy-models.js';

// Accepts the existing withPaymentDb adapter (including its transactional form).
export function createNeoEducationPrivacyDependencies(db, { onRevoked } = {}) {
  const owner = userId => toUserIdString(userId);
  return {
    loadProfile: ({ userId, profileId }) => db.findOne(ProfileCard, { userId: toObjectId(userId), profileId }),
    listProfiles: ({ userId }) => db.find(ProfileCard, { userId: toObjectId(userId) }, { projection: { profileId: 1, name: 1 }, limit: 100 }),
    loadSubjectForProfile: ({ userId, profileId }) => db.findOne(NeoEducationSubject, { userId: owner(userId), profileId }),
    loadSubject: ({ userId, subjectId }) => db.findOne(NeoEducationSubject, { userId: owner(userId), subjectId }),
    loadPurchaser: ({ userId }) => db.findOne(NeoEducationVerification, { userId: owner(userId), kind: 'purchaser', status: { $in: ['verified', 'declared'] }, revokedAt: null }, { sort: { verifiedAt: -1 } }),
    loadSubjectVerification: ({ userId, verificationId }) => db.findOne(NeoEducationVerification, { userId: owner(userId), verificationId }),
    loadConsentReceipt: ({ userId, receiptId }) => db.findOne(NeoEducationConsent, { userId: owner(userId), receiptId }),
    loadActiveConsent: ({ userId, subjectId }) => db.findOne(NeoEducationConsent, { userId: owner(userId), subjectId, status: 'verified' }, { sort: { verifiedAt: -1 } }),
    loadLatestConsent: ({ userId, subjectId }) => db.findOne(NeoEducationConsent, { userId: owner(userId), subjectId,
      status: { $in: ['verified', 'awaiting-card', 'awaiting-subject'] }, revokedAt: null, deletedAt: null }, { sort: { createdAt: -1 } }),
    async touchConsent({ userId, subjectId, receiptId, expectedRevision, now, status = 'verified' }) {
      const result = await db.updateOne(NeoEducationConsent, { userId: owner(userId), subjectId, receiptId,
        revision: expectedRevision, status: status === 'awaiting-card' ? 'awaiting-card' : 'verified', revokedAt: null, deletedAt: null, expiresAt: { $gt: new Date(now) } },
      { $inc: { processingFence: 1 } });
      return result.matchedCount === 1;
    },
    async revokeConsent({ userId, receiptId, now }) {
      const filter = { userId: owner(userId), receiptId };
      await db.updateOne(NeoEducationConsent, { ...filter, status: { $ne: 'revoked' } },
        { $set: { status: 'revoked', revokedAt: new Date(now), cleanupState: 'pending' }, $inc: { revision: 1, processingFence: 1 } });
      return db.findOne(NeoEducationConsent, filter);
    },
    async saveNickname({ userId, subjectId, nickname }) {
      await db.updateOne(NeoEducationSubject, { userId: owner(userId), subjectId, status: 'active' }, { $set: { nickname } });
    },
    listPendingRevocations: (limit = 6) => db.find(NeoEducationConsent, { status: 'revoked', cleanupState: 'pending' }, { limit, sort: { revokedAt: 1 } }),
    markCleanupComplete: ({ userId, receiptId }) => db.updateOne(NeoEducationConsent,
      { userId: owner(userId), receiptId, status: 'revoked' }, { $set: { cleanupState: 'complete' } }),
    onRevoked,
  };
}

/** Use the SAME transaction as ProfileCard/account deletion. Keeps only the deny fence
 * required to prevent delayed jobs restoring deleted data; order payload cleanup follows it. */
export async function invalidateNeoEducationSubjects(db, { userId, profileId, now = new Date() }) {
  const filter = { userId: toUserIdString(userId), ...(profileId ? { profileId } : {}) };
  const subjects = await db.find(NeoEducationSubject, filter, { projection: { subjectId: 1 } });
  for (const subject of subjects) {
    const owned = { userId: toUserIdString(userId), subjectId: subject.subjectId };
    await db.updateMany(NeoEducationConsent, { ...owned, status: { $ne: 'revoked' } }, {
      $set: { status: 'revoked', revokedAt: new Date(now), cleanupState: 'pending' }, $inc: { revision: 1, processingFence: 1 },
    });
    await db.updateMany(NeoEducationConsent, owned, { $set: { deletedAt: new Date(now) },
      $unset: { evidence: '', subjectVerificationId: '', purchaserVerificationId: '' } });
    await db.updateMany(NeoEducationVerification, { ...owned, kind: 'subject' }, {
      $set: { status: 'revoked', revokedAt: new Date(now) }, $unset: { solarBirthDate: '', evidenceReference: '', method: '' },
    });
    await db.updateOne(NeoEducationSubject, owned, {
      $set: { status: 'deleted', deletedAt: new Date(now) }, $unset: { nickname: '', profileFingerprint: '' },
    });
  }
  if (!profileId) await db.updateMany(NeoEducationVerification, { userId: toUserIdString(userId), kind: 'purchaser' }, {
    $set: { status: 'revoked', revokedAt: new Date(now) }, $unset: { solarBirthDate: '', evidenceReference: '', method: '' },
  });
  return { invalidated: subjects.length, cleanupPending: subjects.length > 0 };
}
