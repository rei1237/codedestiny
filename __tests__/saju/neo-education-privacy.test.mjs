import test from 'node:test';
import assert from 'node:assert/strict';
import { createNeoEducationIntakeDefaults, parseNeoEducationIntake, toNeoEducationLearningContext, NEO_EDUCATION_SCHOOL_STAGES, getNeoEducationQuestions } from '../../lib/neo-education/intake.mjs';
import { neoEducationAgeOn, validateNeoEducationConsent, assertNeoEducationProcessingAllowed, revokeNeoEducationConsent, NEO_EDUCATION_CONSENT_SCOPES, NEO_EDUCATION_CONSENT_POLICY } from '../../worker/neo-education/privacy.js';
import { prepareNeoEducationIntake, serializeNeoEducationPreparation, neoEducationProfileFingerprint, listNeoEducationIntakeProfiles, saveNeoEducationProfileNickname } from '../../worker/neo-education/intake.js';
import { NEO_EDUCATION_POLICY, neoEducationPolicyActivation } from '../../lib/neo-education/policy.mjs';
import { createNeoEducationPrivacyDependencies, invalidateNeoEducationSubjects } from '../../worker/neo-education/privacy-db.js';

const now = '2026-11-29T12:00:00Z';
const settings = { inputRetentionDays: 1, consentRetentionDays: 1 }; // Test policy only, no production defaults.
function fixtures(birthDate = '2018-01-01') {
  const subject = { userId: 'parent', subjectId: 'subject-a', profileId: 'profile-a', nickname: '작은 별', verificationId: 'child-verification', status: 'active' };
  const base = { userId: 'parent', status: 'verified', method: 'verified-provider', evidenceReference: 'verified-proof', verifiedAt: '2026-01-01', expiresAt: '2027-01-01' };
  const purchaserVerification = { ...base, verificationId: 'parent-verification', kind: 'purchaser', solarBirthDate: '1985-01-01' };
  const subjectVerification = { ...base, verificationId: 'child-verification', subjectId: 'subject-a', kind: 'subject', solarBirthDate: birthDate };
  const receipt = { userId: 'parent', receiptId: 'receipt-a', subjectId: 'subject-a', profileId: 'profile-a', subjectVerificationId: 'child-verification', purchaserVerificationId: 'parent-verification',
    status: 'verified', revision: 1, policyVersion: NEO_EDUCATION_CONSENT_POLICY, ageBand: 'under-14', scopes: [...NEO_EDUCATION_CONSENT_SCOPES],
    legalBasis: 'verified-legal-representative', evidence: { reference: 'proof-a', method: 'verified-provider', confirmedAt: '2026-01-01', legalRepresentativeVerified: true },
    verifiedAt: '2026-01-01', expiresAt: '2027-01-01' };
  return { userId: 'parent', subject, receipt, purchaserVerification, subjectVerification, now };
}
function input() { return { ...createNeoEducationIntakeDefaults('profile-a'), consentReceiptId: 'receipt-a', schoolStage: 'primary-lower' }; }
async function harness() {
  const data = fixtures();
  const profile = { userId: 'parent', profileId: 'profile-a', name: 'DO_NOT_SEND_NAME', gender: 'F', birth: { year: 2018, month: 1, day: 1, calType: 'solar', timeUnknown: true } };
  data.subject.profileFingerprint = await neoEducationProfileFingerprint(profile);
  let touches = 0;
  const dependencies = {
    loadConsentReceipt: async () => data.receipt, loadSubject: async () => data.subject,
    loadPurchaser: async () => data.purchaserVerification, loadSubjectVerification: async () => data.subjectVerification,
    loadSubjectForProfile: async () => data.subject, loadProfile: async () => profile,
    touchConsent: async () => { touches++; return data.receipt.status === 'verified'; },
  };
  return { data, profile, dependencies, touches: () => touches };
}
test('six stages have optional questions; parent observation, child expression and parent concern stay separate', () => {
  assert.equal(NEO_EDUCATION_SCHOOL_STAGES.length, 6);
  for (const stage of NEO_EDUCATION_SCHOOL_STAGES) {
    const value = { ...input(), schoolStage: stage.value };
    assert.ok(parseNeoEducationIntake(value));
    assert.ok(getNeoEducationQuestions(stage.value).instruction);
    assert.deepEqual(toNeoEducationLearningContext(value).evidence, []);
  }
  const value = input(); value.parentObservations.learningApproach = 'hands-on'; value.childExpressions.interest = 'science'; value.parentConcerns.supportNeed = 'expectations';
  assert.deepEqual(toNeoEducationLearningContext(value).evidence.map(x => x.source), ['parent-observation', 'child-expression', 'parent-concern']);
  const serialized = JSON.stringify(toNeoEducationLearningContext(value));
  assert.doesNotMatch(serialized, /profile-a|receipt-a|birthDate|nickname/);
});
test('strict intake rejects raw sensitive inputs and forged consent flags at every level', () => {
  for (const extra of [{ name: 'name' }, { school: 'school' }, { birthDate: '2018-01-01' }, { consentVerified: true }, { guardianConsent: true }, { photo: 'url' }, { income: 1 }, { grades: [] }]) assert.equal(parseNeoEducationIntake({ ...input(), ...extra }), null);
  assert.equal(parseNeoEducationIntake({ ...input(), childExpressions: { ...input().childExpressions, interest: 'medical diagnosis' } }), null);
  assert.equal(parseNeoEducationIntake({ ...input(), parentConcerns: { freeText: 'anything' } }), null);
});
test('age uses full birthday in Korean calendar date and rejects impossible dates', () => {
  assert.equal(neoEducationAgeOn('2012-11-30', now), 13);
  assert.equal(neoEducationAgeOn('2012-11-29', now), 14);
  assert.equal(neoEducationAgeOn('2012-11-30', '2026-11-29T15:00:00Z'), 14);
  assert.equal(neoEducationAgeOn('2012-02-30', now), null);
  assert.equal(neoEducationAgeOn('2027-01-01', now), null);
});
test('purchaser must be verified adult; account guardianConsent cannot substitute', () => {
  const f = fixtures(); assert.equal(validateNeoEducationConsent(f).ok, true);
  f.purchaserVerification = { guardianConsent: { status: 'approved' }, ageVerified: true };
  assert.equal(validateNeoEducationConsent(f).code, 'PURCHASER_AGE_UNVERIFIED');
  f.purchaserVerification = { ...fixtures().purchaserVerification, solarBirthDate: '2010-01-01' };
  assert.equal(validateNeoEducationConsent(f).code, 'ADULT_PURCHASER_REQUIRED');
});
test('each age band needs its own verified basis and age transitions require renewed review', () => {
  const minor = fixtures('2010-01-01');
  assert.equal(validateNeoEducationConsent(minor).code, 'CONSENT_SCOPE_REVIEW_REQUIRED');
  minor.receipt.ageBand = '14-18';
  assert.equal(validateNeoEducationConsent(minor).code, 'MINOR_SUBJECT_CONSENT_REQUIRED');
  minor.receipt.legalBasis = 'verified-minor-subject-consent'; minor.receipt.evidence.subjectConsentVerified = true;
  assert.equal(validateNeoEducationConsent(minor).ok, true);
  const adult = fixtures('2000-01-01'); adult.receipt.ageBand = 'adult';
  assert.equal(validateNeoEducationConsent(adult).code, 'ADULT_SUBJECT_CONSENT_REQUIRED');
  adult.receipt.legalBasis = 'verified-adult-subject-consent'; adult.receipt.evidence.subjectConsentVerified = true;
  assert.equal(validateNeoEducationConsent(adult).ok, true);
});
test('owner, sibling, scope, stale revision, expiry and checkbox evidence fail closed', () => {
  for (const mutation of [
    f => { f.userId = 'other'; }, f => { f.receipt.subjectId = 'sibling'; }, f => { f.receipt.profileId = 'sibling'; },
    f => { f.receipt.scopes = ['education-analysis']; }, f => { f.expectedRevision = 2; },
    f => { f.receipt.expiresAt = '2026-01-01'; }, f => { f.receipt.evidence.method = 'checkbox'; },
    f => { f.receipt.evidence.legalRepresentativeVerified = false; }, f => { f.subject.status = 'deleted'; },
    f => { f.receipt.status = 'revoked'; }, f => { f.subjectVerification.method = 'self-attestation'; },
  ]) { const f = fixtures(); mutation(f); assert.equal(validateNeoEducationConsent(f).ok, false); }
});
test('missing verification infrastructure offers general example and makes no processing call', async () => {
  const result = await assertNeoEducationProcessingAllowed({ userId: 'parent', subjectId: 'subject-a', receiptId: 'receipt-a', now });
  assert.equal(result.code, 'CONSENT_VERIFICATION_UNAVAILABLE'); assert.equal(result.mode, 'general-example');
  assert.equal(result.personalizationAllowed, false);
});
test('conditional consent touch fences revocation between verification and order commit', async () => {
  const h = await harness(); h.dependencies.touchConsent = async () => false;
  assert.equal((await assertNeoEducationProcessingAllowed({ userId: 'parent', subjectId: 'subject-a', receiptId: 'receipt-a', now, dependencies: h.dependencies })).code, 'CONSENT_REVISION_CHANGED');
});
test('prepare returns only server-owned profile and HTTP serializer excludes raw identity', async () => {
  const h = await harness();
  const result = await prepareNeoEducationIntake({ userId: 'parent', input: input(), now, dependencies: h.dependencies, settings });
  assert.equal(result.ok, true); assert.equal(result.birthProfile.birthDate, '2018-01-01'); assert.equal(h.touches(), 1);
  const publicResult = serializeNeoEducationPreparation(result);
  assert.doesNotMatch(JSON.stringify(publicResult), /2018-01-01|DO_NOT_SEND_NAME|subject-a|birthProfile|profileFingerprint|userId/);
  assert.equal(publicResult.subject.nickname, '작은 별');
});
test('unset retention policy and changed profile block preparation', async () => {
  const h = await harness();
  const unset = { inputRetentionDays: null, consentRetentionDays: null };
  assert.equal((await prepareNeoEducationIntake({ userId: 'parent', input: input(), now, dependencies: h.dependencies, settings: unset })).code, 'RETENTION_POLICY_UNCONFIRMED');
  h.profile.birth.day = 2;
  assert.equal((await prepareNeoEducationIntake({ userId: 'parent', input: input(), now, dependencies: h.dependencies, settings })).code, 'PROFILE_CHANGED_RECONSENT_REQUIRED');
});
test('revocation stays durable if cleanup fails and repeated calls do not allow processing', async () => {
  const h = await harness();
  h.dependencies.revokeConsent = async () => { h.data.receipt.status = 'revoked'; return h.data.receipt; };
  h.dependencies.onRevoked = async () => { throw new Error('provider unavailable'); };
  for (let i = 0; i < 2; i++) {
    const result = await revokeNeoEducationConsent({ userId: 'parent', receiptId: 'receipt-a', now, dependencies: h.dependencies });
    assert.equal(result.state, 'revoked'); assert.equal(result.cleanupPending, true);
    assert.equal((await prepareNeoEducationIntake({ userId: 'parent', input: input(), now, dependencies: h.dependencies, settings })).code, 'CONSENT_INACTIVE');
  }
});
test('profile listing shows only the owner\'s own label, never birth data; consent comes before selection', async () => {
  const h = await harness(); h.dependencies.listProfiles = async () => [h.profile]; h.dependencies.loadSubjectForProfile = async () => null;
  const result = await listNeoEducationIntakeProfiles({ userId: 'parent', dependencies: h.dependencies, now });
  assert.equal(result.profiles[0].label, 'DO_NOT_SEND_NAME'); assert.equal(result.canCreateProfile, true);
  assert.equal(result.profiles[0].personalizationAllowed, false); assert.equal(result.profiles[0].status, 'consent-required');
  assert.doesNotMatch(JSON.stringify(result), /2018|birth|solar/);
  assert.equal((await saveNeoEducationProfileNickname({ userId: 'parent', input: { profileId: 'profile-a', consentReceiptId: 'receipt-a', nickname: '별이' }, dependencies: h.dependencies, now })).ok, false);
});
test('policy cannot be activated by supplied approval flags and preserves statutory rights', () => {
  const result = neoEducationPolicyActivation({ review: { status: 'effective', approved: true } });
  assert.equal(result.allowed, false); assert.equal(NEO_EDUCATION_POLICY.effectiveAt, '2026-12-13');
  assert.ok(result.blockers.includes('processor-contracts')); assert.ok(result.blockers.includes('site-terms-child-scope'));
  assert.match(JSON.stringify(NEO_EDUCATION_POLICY.sections), /소급하여 줄이지/);
  assert.match(JSON.stringify(NEO_EDUCATION_POLICY.sections), /생성 시작만으로/);
});
test('privacy DB adapter uses owner/subject/revision/status/expiry CAS on the caller transaction adapter', async () => {
  const writes = [];
  const db = { updateOne: async (model, filter, update) => { writes.push({ filter, update }); return { matchedCount: 1 }; } };
  const d = createNeoEducationPrivacyDependencies(db);
  assert.equal(await d.touchConsent({ userId: 'parent', subjectId: 'subject-a', receiptId: 'receipt-a', expectedRevision: 7, now }), true);
  assert.deepEqual(Object.keys(writes[0].filter), ['userId', 'subjectId', 'receiptId', 'revision', 'status', 'revokedAt', 'deletedAt', 'expiresAt']);
  assert.equal(writes[0].filter.revision, 7); assert.deepEqual(writes[0].update, { $inc: { processingFence: 1 } });
});
test('batch cleanup remains pending until all subject orders are processed', async () => {
  const h = await harness(); let marked = 0;
  h.dependencies.revokeConsent = async () => ({ ...h.data.receipt, status: 'revoked' });
  h.dependencies.onRevoked = async () => ({ processed: 100, more: true });
  h.dependencies.markCleanupComplete = async () => { marked++; };
  assert.equal((await revokeNeoEducationConsent({ userId: 'parent', receiptId: 'receipt-a', now, dependencies: h.dependencies })).cleanupPending, true);
  assert.equal(marked, 0);
  h.dependencies.onRevoked = async () => ({ processed: 1, more: false });
  assert.equal((await revokeNeoEducationConsent({ userId: 'parent', receiptId: 'receipt-a', now, dependencies: h.dependencies })).cleanupPending, false);
  assert.equal(marked, 1);
  h.dependencies.markCleanupComplete = async () => { throw new Error('storage unavailable'); };
  assert.equal((await revokeNeoEducationConsent({ userId: 'parent', receiptId: 'receipt-a', now, dependencies: h.dependencies })).cleanupPending, true);
});
test('profile deletion invalidates only that subject and removes verified raw birth data before cleanup', async () => {
  const filters = [], writes = [];
  const db = { find: async (model, filter) => { filters.push(filter); return [{ subjectId: 'subject-a' }]; },
    updateMany: async (model, filter, update) => { writes.push({ filter, update }); },
    updateOne: async (model, filter, update) => { writes.push({ filter, update }); } };
  const result = await invalidateNeoEducationSubjects(db, { userId: 'parent', profileId: 'profile-a', now });
  assert.deepEqual(filters, [{ userId: 'parent', profileId: 'profile-a' }]); assert.equal(result.invalidated, 1);
  assert.ok(writes.every(write => write.filter.subjectId === 'subject-a' && write.filter.userId === 'parent'));
  assert.equal(writes[0].update.$set.status, 'revoked'); assert.equal(writes[0].update.$set.cleanupState, 'pending');
  assert.ok(writes.some(write => Object.hasOwn(write.update.$unset || {}, 'solarBirthDate')));
});

test('a checkbox identity or self-attested consent cannot authorize an under-14 subject', () => {
  for (const key of ['purchaserVerification','subjectVerification']) {
    const ctx = fixtures();
    ctx[key].method = 'checkbox';
    assert.equal(validateNeoEducationConsent(ctx).ok, false);
  }
  for (const method of ['self-attestation',' CHECKBOX ',' ']) {
    const ctx = fixtures();
    ctx.receipt.evidence.method = method;
    assert.equal(validateNeoEducationConsent(ctx).code, 'CONSENT_EVIDENCE_REQUIRED');
  }
});
