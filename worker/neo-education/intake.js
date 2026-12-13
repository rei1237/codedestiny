import { parseNeoEducationIntake, toNeoEducationLearningContext, isNeoEducationId } from '../../lib/neo-education/intake.mjs';
import { NEO_EDUCATION_SETTINGS } from '../../lib/neo-education/product.mjs';
import { assertNeoEducationProcessingAllowed, neoEducationPrivacyDenied } from './privacy.js';

export async function neoEducationProfileFingerprint(profile) {
  const b = profile?.birth || {}, p = profile?.location || {};
  const value = JSON.stringify([profile?.profileId, b.year, b.month, b.day, b.hour, b.minute, b.timeUnknown,
    b.calType, profile?.gender, p.tz, p.lng, p.lat]);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}
export function neoEducationBirthFromProfile(profile, certainty) {
  const b = profile?.birth || {}, p = profile?.location || {}, pad = n => String(n).padStart(2, '0');
  if (![b.year, b.month, b.day].every(Number.isInteger) || b.year < 1900 || b.month < 1 || b.month > 12 || b.day < 1 || b.day > 31
    || !['solar', 'lunar', 'lunar_leap'].includes(b.calType)) return null;
  const birthDate = `${b.year}-${pad(b.month)}-${pad(b.day)}`;
  const timed = certainty === 'known' && b.timeUnknown !== true && Number.isInteger(b.hour) && b.hour >= 0 && b.hour <= 23
    && Number.isInteger(b.minute) && b.minute >= 0 && b.minute <= 59;
  return { birthDate, calendarType: b.calType === 'solar' ? 'solar' : 'lunar',
    originalCalendar: { date: birthDate, type: b.calType === 'solar' ? 'solar' : 'lunar', leapMonth: b.calType === 'lunar_leap' },
    birthTimeUnknown: !timed, ...(timed ? { birthTime: `${pad(b.hour)}:${pad(b.minute)}` } : {}),
    gender: profile.gender === 'M' ? 'male' : profile.gender === 'F' ? 'female' : undefined,
    ...(p.tz && Number.isFinite(p.lat) && Number.isFinite(p.lng)
      ? { birthPlace: { latitude: p.lat, longitude: p.lng, timezone: p.tz } } : {}) };
}
export async function prepareNeoEducationIntake({ userId, input, now = new Date(), dependencies = {}, settings = NEO_EDUCATION_SETTINGS, allowAwaitingCard = false }) {
  const intake = parseNeoEducationIntake(input);
  if (!intake) return neoEducationPrivacyDenied('INTAKE_INVALID');
  if (!userId) return neoEducationPrivacyDenied('AUTH_REQUIRED');
  if (!['loadProfile', 'loadSubjectForProfile'].every(key => typeof dependencies[key] === 'function')) return neoEducationPrivacyDenied('CONSENT_VERIFICATION_UNAVAILABLE');
  const subject = await dependencies.loadSubjectForProfile({ userId, profileId: intake.profileId });
  if (!subject) return neoEducationPrivacyDenied('CONSENT_VERIFICATION_UNAVAILABLE');
  const permission = await assertNeoEducationProcessingAllowed({ userId, subjectId: subject.subjectId, receiptId: intake.consentReceiptId, now, dependencies, allowAwaitingCard });
  if (!permission.ok) return permission;
  if (![settings.inputRetentionDays, settings.consentRetentionDays].every(value => Number.isSafeInteger(value) && value > 0)) return neoEducationPrivacyDenied('RETENTION_POLICY_UNCONFIRMED');
  const profile = await dependencies.loadProfile({ userId, profileId: intake.profileId });
  if (!profile || String(profile.userId) !== String(userId)) return neoEducationPrivacyDenied('PROFILE_NOT_FOUND');
  if (!subject.profileFingerprint || subject.profileFingerprint !== await neoEducationProfileFingerprint(profile)) return neoEducationPrivacyDenied('PROFILE_CHANGED_RECONSENT_REQUIRED');
  const birthProfile = neoEducationBirthFromProfile(profile, intake.birthTimeCertainty);
  if (!birthProfile) return neoEducationPrivacyDenied('PROFILE_BIRTH_INVALID');
  return { ...permission, profile, birthProfile, intake, learningContext: toNeoEducationLearningContext(intake) };
}

// The internal success object contains raw birth data. HTTP callers MUST use this whitelist.
export function serializeNeoEducationPreparation(result) {
  if (!result?.ok) return neoEducationPrivacyDenied(result?.code || 'CONSENT_VERIFICATION_UNAVAILABLE');
  return { ok: true, mode: 'personalized', personalizationAllowed: true, cardOnly: result.awaitingCard === true,
    subject: { profileId: result.subject.profileId, nickname: result.subject.nickname, ageBand: result.subject.ageBand },
    consent: { receiptId: result.consent.receiptId, policyVersion: result.consent.policyVersion },
    schoolStage: result.intake.schoolStage };
}

export async function listNeoEducationIntakeProfiles({ userId, dependencies = {}, now = new Date() }) {
  if (!userId || typeof dependencies.listProfiles !== 'function') return neoEducationPrivacyDenied('AUTH_REQUIRED');
  const profiles = await dependencies.listProfiles({ userId });
  const items = [];
  for (const profile of profiles) {
    const subject = await dependencies.loadSubjectForProfile({ userId, profileId: profile.profileId });
    const active = subject?.status === 'active' ? subject : null;
    const receipt = active && typeof dependencies.loadLatestConsent === 'function'
      ? await dependencies.loadLatestConsent({ userId, subjectId: active.subjectId })
      : active && typeof dependencies.loadActiveConsent === 'function' ? await dependencies.loadActiveConsent({ userId, subjectId: active.subjectId }) : null;
    const waitingForChild = receipt?.status === 'awaiting-subject';
    let permission = receipt && !waitingForChild ? await assertNeoEducationProcessingAllowed({ userId, subjectId: active.subjectId,
      receiptId: receipt.receiptId, now, dependencies, allowAwaitingCard: true }) : neoEducationPrivacyDenied(waitingForChild ? 'SUBJECT_CONSENT_PENDING' : 'CONSENT_REQUIRED');
    if (permission.ok && ![NEO_EDUCATION_SETTINGS.inputRetentionDays, NEO_EDUCATION_SETTINGS.consentRetentionDays].every(value => Number.isSafeInteger(value) && value > 0)) permission = neoEducationPrivacyDenied('RETENTION_POLICY_UNCONFIRMED');
    // The owner's own profile label lets them pick the right child. Birth data never leaves the server.
    const label = typeof profile.name === 'string' ? profile.name.trim().slice(0, 20) : '';
    items.push({ profileId: profile.profileId, nickname: active?.nickname || label || `프로필 ${items.length + 1}`, label,
      personalizationAllowed: permission.ok, consentReceiptId: permission.ok ? receipt.receiptId : '',
      ageBand: permission.ok ? permission.subject.ageBand : '', cardOnly: permission.ok && permission.awaitingCard === true,
      status: permission.ok ? (permission.awaitingCard ? 'awaiting-card' : 'verified') : waitingForChild ? 'awaiting-subject' : 'consent-required',
      code: permission.ok ? null : permission.code });
  }
  return { ok: true, profiles: items, canCreateProfile: true, creationCode: null,
    message: '별명으로 구분하며, 자녀별 동의를 받은 뒤 개인화 상담을 준비합니다.' };
}

export async function saveNeoEducationProfileNickname({ userId, input, now = new Date(), dependencies = {} }) {
  // Linking an EXISTING ProfileCard only. A new child birth profile requires a verified issuance flow.
  if (!input || Object.keys(input).length !== 3 || !isNeoEducationId(input.profileId) || !isNeoEducationId(input.consentReceiptId)
    || typeof input.nickname !== 'string' || !/^[\p{L}\p{N} ]{1,16}$/u.test(input.nickname.trim())) return neoEducationPrivacyDenied('PROFILE_ALIAS_INVALID');
  if (typeof dependencies.loadSubjectForProfile !== 'function') return neoEducationPrivacyDenied('CONSENT_VERIFICATION_UNAVAILABLE');
  const subject = await dependencies.loadSubjectForProfile({ userId, profileId: input.profileId });
  if (!subject) return neoEducationPrivacyDenied('CONSENT_VERIFICATION_UNAVAILABLE');
  const permission = await assertNeoEducationProcessingAllowed({ userId, subjectId: subject.subjectId, receiptId: input.consentReceiptId, now, dependencies });
  if (!permission.ok) return permission;
  if (![NEO_EDUCATION_SETTINGS.inputRetentionDays, NEO_EDUCATION_SETTINGS.consentRetentionDays].every(value => Number.isSafeInteger(value) && value > 0)) return neoEducationPrivacyDenied('RETENTION_POLICY_UNCONFIRMED');
  if (typeof dependencies.saveNickname !== 'function') return neoEducationPrivacyDenied('CONSENT_VERIFICATION_UNAVAILABLE');
  await dependencies.saveNickname({ userId, subjectId: subject.subjectId, nickname: input.nickname.trim() });
  return { ok: true, profile: { profileId: subject.profileId, nickname: input.nickname.trim() } };
}
