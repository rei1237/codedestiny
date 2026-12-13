import { isNeoEducationId } from '../../lib/neo-education/intake.mjs';

export const NEO_EDUCATION_CONSENT_POLICY = 'neo-education-child-data-v1';
export const NEO_EDUCATION_CONSENT_SCOPES = Object.freeze(['profile-storage', 'education-analysis', 'external-ai-processing', 'result-storage']);
export const neoEducationPrivacyDenied = code => ({ ok: false, code, mode: 'general-example', personalizationAllowed: false,
  message: '자녀 정보 처리에 필요한 연령·동의 확인이 완료되지 않았어요. 개인정보 없이 일반 예시를 먼저 살펴보세요.',
  examplePath: '/neo-education/#example' });

// Dates are from a verified server record, never a browser declaration or profile's lunar date.
export function neoEducationAgeOn(solarBirthDate, now) {
  if (typeof solarBirthDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(solarBirthDate)) return null;
  const birth = new Date(`${solarBirthDate}T00:00:00Z`), instant = new Date(now);
  if (!Number.isFinite(birth.getTime()) || !Number.isFinite(instant.getTime()) || birth.toISOString().slice(0, 10) !== solarBirthDate) return null;
  // Korea service: legal calendar date uses Asia/Seoul, independent of worker region.
  const day = new Date(instant.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (solarBirthDate > day) return null;
  const age = Number(day.slice(0, 4)) - birth.getUTCFullYear() - (day.slice(5) < solarBirthDate.slice(5) ? 1 : 0);
  return age >= 0 && age <= 120 ? age : null;
}
const ageBand = age => age < 14 ? 'under-14' : age < 19 ? '14-18' : 'adult';
const validInstant = value => value != null && Number.isFinite(new Date(value).getTime());
function independentlyVerified(method) {
  return typeof method === 'string' && Boolean(method.trim()) && !['checkbox', 'self-attestation'].includes(method.trim().toLowerCase());
}
// 2026-12-13: the purchaser's role is a legal-representative declaration made on the consent screen.
// It never verifies consent by itself: an under-14 receipt still needs the server-confirmed card payment,
// and a 14+ receipt needs the child's own email-link consent (see consent-issue.js).
export const NEO_EDUCATION_PURCHASER_DECLARATION = 'legal-representative-declaration';
// The child's birth date comes from the legal representative's saved ProfileCard (fingerprinted).
export const NEO_EDUCATION_SUBJECT_PROFILE_METHOD = 'legal-representative-profile';
export const NEO_EDUCATION_AWAITING_CARD = 'awaiting-card';
function validVerification(record, userId, now, allowedMethod) {
  const status = allowedMethod === NEO_EDUCATION_PURCHASER_DECLARATION && record?.method === NEO_EDUCATION_PURCHASER_DECLARATION ? 'declared' : 'verified';
  return record && String(record.userId) === String(userId) && record.status === status
    && !record.revokedAt && isNeoEducationId(record.verificationId)
    && typeof record.evidenceReference === 'string' && record.evidenceReference.length > 0
    && (record.method === allowedMethod || independentlyVerified(record.method))
    && validInstant(record.verifiedAt) && new Date(record.verifiedAt) <= new Date(now)
    && validInstant(record.expiresAt) && new Date(record.expiresAt) > new Date(now);
}
function adultPurchaser(record, now) {
  if (record.method === NEO_EDUCATION_PURCHASER_DECLARATION) return record.declaredAdult === true && record.declaredLegalRepresentative === true;
  const age = neoEducationAgeOn(record.solarBirthDate, now);
  return age != null && age >= 19;
}
export function validateNeoEducationConsent({ userId, receipt, subject, purchaserVerification, subjectVerification, now, expectedRevision, allowAwaitingCard = false }) {
  const deny = neoEducationPrivacyDenied;
  if (!userId || !validInstant(now)) return deny('PRIVACY_CONTEXT_INVALID');
  if (!validVerification(purchaserVerification, userId, now, NEO_EDUCATION_PURCHASER_DECLARATION) || purchaserVerification.kind !== 'purchaser') return deny('PURCHASER_AGE_UNVERIFIED');
  if (!adultPurchaser(purchaserVerification, now)) return deny('ADULT_PURCHASER_REQUIRED');
  if (!subject || String(subject.userId) !== String(userId) || subject.status !== 'active' || subject.deletedAt
    || !isNeoEducationId(subject.subjectId) || !isNeoEducationId(subject.profileId)) return deny('SUBJECT_UNAVAILABLE');
  if (!validVerification(subjectVerification, userId, now, NEO_EDUCATION_SUBJECT_PROFILE_METHOD) || subjectVerification.kind !== 'subject'
    || subjectVerification.subjectId !== subject.subjectId || subjectVerification.verificationId !== subject.verificationId) return deny('SUBJECT_AGE_UNVERIFIED');
  const age = neoEducationAgeOn(subjectVerification.solarBirthDate, now);
  if (age == null) return deny('SUBJECT_AGE_UNVERIFIED');
  const band = ageBand(age);
  if (!receipt || String(receipt.userId) !== String(userId) || receipt.subjectId !== subject.subjectId
    || receipt.profileId !== subject.profileId || receipt.subjectVerificationId !== subject.verificationId
    || receipt.purchaserVerificationId !== purchaserVerification.verificationId) return deny('CONSENT_SUBJECT_MISMATCH');
  // Before payment only: an under-14 legal-representative consent waits for its card confirmation.
  const awaitingCard = allowAwaitingCard === true && receipt.status === NEO_EDUCATION_AWAITING_CARD && band === 'under-14'
    && receipt.legalBasis === 'verified-legal-representative';
  if ((receipt.status !== 'verified' && !awaitingCard) || receipt.revokedAt || receipt.deletedAt) return deny('CONSENT_INACTIVE');
  if (!isNeoEducationId(receipt.receiptId) || !Number.isSafeInteger(receipt.revision) || receipt.revision < 1
    || (expectedRevision != null && expectedRevision !== receipt.revision)) return deny('CONSENT_REVISION_CHANGED');
  if (receipt.policyVersion !== NEO_EDUCATION_CONSENT_POLICY || receipt.ageBand !== band
    || !Array.isArray(receipt.scopes) || !NEO_EDUCATION_CONSENT_SCOPES.every(scope => receipt.scopes.includes(scope))) return deny('CONSENT_SCOPE_REVIEW_REQUIRED');
  if (!validInstant(receipt.expiresAt) || new Date(receipt.expiresAt) <= new Date(now)) return deny('CONSENT_EXPIRED');
  const success = { ok: true, mode: 'personalized', personalizationAllowed: true, awaitingCard,
    subject: { subjectId: subject.subjectId, profileId: subject.profileId, nickname: subject.nickname || '우리 아이', ageBand: band },
    consent: { receiptId: receipt.receiptId, revision: receipt.revision, policyVersion: receipt.policyVersion } };
  if (awaitingCard) return success;
  if (!validInstant(receipt.verifiedAt) || new Date(receipt.verifiedAt) > new Date(now)) return deny('CONSENT_EXPIRED');
  const proof = receipt.evidence;
  if (!proof || !isNeoEducationId(proof.reference) || !independentlyVerified(proof.method)
    || !validInstant(proof.confirmedAt) || new Date(proof.confirmedAt) > new Date(now)) return deny('CONSENT_EVIDENCE_REQUIRED');
  if (band === 'under-14' && (receipt.legalBasis !== 'verified-legal-representative'
    || proof.legalRepresentativeVerified !== true)) return deny('LEGAL_REPRESENTATIVE_VERIFICATION_REQUIRED');
  if (band === '14-18' && (receipt.legalBasis !== 'verified-minor-subject-consent'
    || proof.subjectConsentVerified !== true)) return deny('MINOR_SUBJECT_CONSENT_REQUIRED');
  if (band === 'adult' && (receipt.legalBasis !== 'verified-adult-subject-consent'
    || proof.subjectConsentVerified !== true)) return deny('ADULT_SUBJECT_CONSENT_REQUIRED');
  return success;
}

export async function assertNeoEducationProcessingAllowed({ userId, subjectId, receiptId, expectedRevision, now = new Date(), dependencies = {}, allowAwaitingCard = false }) {
  if (!isNeoEducationId(receiptId) || !isNeoEducationId(subjectId)) return neoEducationPrivacyDenied('CONSENT_REFERENCE_REQUIRED');
  if (!['loadConsentReceipt', 'loadSubject', 'loadPurchaser', 'loadSubjectVerification', 'touchConsent'].every(key => typeof dependencies[key] === 'function')) return neoEducationPrivacyDenied('CONSENT_VERIFICATION_UNAVAILABLE');
  // Mongo transaction adapters share a session; do not parallelize these reads.
  const receipt = await dependencies.loadConsentReceipt({ userId, receiptId });
  const subject = await dependencies.loadSubject({ userId, subjectId });
  const purchaserVerification = await dependencies.loadPurchaser({ userId });
  const subjectVerification = subject ? await dependencies.loadSubjectVerification({ userId, verificationId: subject.verificationId }) : null;
  const result = validateNeoEducationConsent({ userId, receipt, subject, purchaserVerification, subjectVerification, now, expectedRevision, allowAwaitingCard });
  if (!result.ok) return result;
  // The caller passes the same transaction adapter used to write the order/result.
  // A concurrent revocation writes this row too, so the transaction cannot commit on stale consent.
  const touched = await dependencies.touchConsent({ userId, subjectId, receiptId, expectedRevision: receipt.revision, now,
    status: result.awaitingCard ? NEO_EDUCATION_AWAITING_CARD : 'verified' });
  return touched ? result : neoEducationPrivacyDenied('CONSENT_REVISION_CHANGED');
}

export async function revokeNeoEducationConsent({ userId, receiptId, now = new Date(), dependencies = {} }) {
  if (!userId || !isNeoEducationId(receiptId) || !validInstant(now)) return neoEducationPrivacyDenied('PRIVACY_CONTEXT_INVALID');
  if (typeof dependencies.revokeConsent !== 'function') return neoEducationPrivacyDenied('CONSENT_VERIFICATION_UNAVAILABLE');
  // Persist the deny fence FIRST. A cleanup/provider failure must never restore processing.
  const receipt = await dependencies.revokeConsent({ userId, receiptId, now });
  if (!receipt) return neoEducationPrivacyDenied('CONSENT_NOT_FOUND');
  let cleanupPending = true;
  if (typeof dependencies.onRevoked === 'function') {
    try {
      const result = await dependencies.onRevoked({ userId, subjectId: receipt.subjectId, receiptId, now });
      cleanupPending = result?.more !== false;
      if (!cleanupPending && typeof dependencies.markCleanupComplete === 'function') {
        await dependencies.markCleanupComplete({ userId, receiptId, now });
      }
    }
    catch { cleanupPending = true; /* Durable revocation stays effective; scheduled cleanup can retry it. */ }
  }
  return { ok: true, state: 'revoked', personalizationAllowed: false, cleanupPending };
}
