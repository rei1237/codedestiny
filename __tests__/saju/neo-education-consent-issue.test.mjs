import test from 'node:test';
import assert from 'node:assert/strict';
import { ProfileCard } from '../../worker/lib/models.js';
import { NeoEducationConsent, NeoEducationSubject, NeoEducationVerification } from '../../worker/neo-education/privacy-models.js';
import { requestNeoEducationConsent, decideNeoEducationSubjectConsent, readNeoEducationSubjectConsent, issueNeoEducationCardConsent,
  isNeoEducationCardProof, neoEducationProfileSolarDate, parseNeoEducationConsentRequest } from '../../worker/neo-education/consent-issue.js';
import { assertNeoEducationProcessingAllowed } from '../../worker/neo-education/privacy.js';
import { createNeoEducationPrivacyDependencies } from '../../worker/neo-education/privacy-db.js';

const owner = 'a'.repeat(24), now = new Date('2026-12-13T03:00:00Z');
const settings = { consentRetentionDays: 1825, inputRetentionDays: 30 };
const get = (doc, path) => path.split('.').reduce((value, key) => value?.[key], doc);
const same = (a, b) => (a == null && b == null) || (a != null && b != null && String(a) === String(b));
function matches(doc, filter) {
  return Object.entries(filter).every(([key, cond]) => {
    const value = get(doc, key);
    if (cond && typeof cond === 'object' && !(cond instanceof Date) && Object.keys(cond).some(k => k.startsWith('$'))) {
      return Object.entries(cond).every(([op, arg]) => op === '$in' ? arg.some(item => same(value, item))
        : op === '$ne' ? !same(value, arg) : op === '$gt' ? value != null && new Date(value) > new Date(arg) : false);
    }
    return same(value, cond);
  });
}
function apply(doc, update) {
  for (const [key, value] of Object.entries(update.$set || {})) doc[key] = value;
  for (const key of Object.keys(update.$unset || {})) delete doc[key];
  for (const [key, value] of Object.entries(update.$inc || {})) doc[key] = (doc[key] || 0) + value;
}
function memoryDb(profiles) {
  const tables = new Map([[ProfileCard, profiles], [NeoEducationSubject, []], [NeoEducationVerification, []], [NeoEducationConsent, []]]);
  const rows = model => tables.get(model);
  const db = {
    tables, async findOne(model, filter) { return rows(model).filter(doc => matches(doc, filter)).at(-1) || null; },
    async find(model, filter) { return rows(model).filter(doc => matches(doc, filter)); },
    async insertOne(model, doc) { rows(model).push({ ...doc, createdAt: new Date(now) }); },
    async updateOne(model, filter, update) { const doc = rows(model).find(row => matches(row, filter)); if (doc) apply(doc, update); return { matchedCount: doc ? 1 : 0, modifiedCount: doc ? 1 : 0 }; },
    async updateMany(model, filter, update) { const docs = rows(model).filter(row => matches(row, filter)); docs.forEach(doc => apply(doc, update)); return { matchedCount: docs.length }; },
    async transaction(fn) { return fn(db); },
  };
  return db;
}
const profile = (profileId, birth) => ({ userId: owner, profileId, name: '우리 첫째', gender: 'F', birth: { calType: 'solar', timeUnknown: true, ...birth }, location: {} });
const request = (profileId, extra = {}) => ({ profileId, nickname: '작은별', agreeCollection: true, agreeOverseasTransfer: true,
  declareLegalRepresentative: true, subjectEmail: '', ...extra });

test('consent request input is exact; refusals and malformed email are rejected', async () => {
  assert.equal(parseNeoEducationConsentRequest({ ...request('p1'), extra: true }), null);
  assert.equal(parseNeoEducationConsentRequest(request('p1', { subjectEmail: 'not-an-email' })), null);
  const db = memoryDb([profile('p1', { year: 2018, month: 3, day: 1 })]);
  for (const key of ['agreeCollection', 'agreeOverseasTransfer', 'declareLegalRepresentative']) {
    const result = await requestNeoEducationConsent({ userId: owner, input: request('p1', { [key]: false }), db, now, settings });
    assert.equal(result.code, 'CONSENT_AGREEMENT_REQUIRED');
  }
  assert.equal(db.tables.get(NeoEducationConsent).length, 0);
});

test('under 14: consent waits for the card; only pre-payment steps accept it', async () => {
  const db = memoryDb([profile('p1', { year: 2018, month: 3, day: 1 })]);
  const result = await requestNeoEducationConsent({ userId: owner, input: request('p1'), db, now, settings });
  assert.equal(result.state, 'awaiting-card'); assert.equal(result.ageBand, 'under-14');
  const receipt = db.tables.get(NeoEducationConsent)[0];
  assert.equal(receipt.status, 'awaiting-card'); assert.equal(receipt.evidence, undefined);
  const dependencies = createNeoEducationPrivacyDependencies(db);
  const subjectId = receipt.subjectId, receiptId = receipt.receiptId;
  assert.equal((await assertNeoEducationProcessingAllowed({ userId: owner, subjectId, receiptId, now, dependencies })).code, 'CONSENT_INACTIVE');
  const pending = await assertNeoEducationProcessingAllowed({ userId: owner, subjectId, receiptId, now, dependencies, allowAwaitingCard: true });
  assert.equal(pending.ok, true); assert.equal(pending.awaitingCard, true);

  const row = { userId: owner, subject: { subjectId, ageBand: 'under-14' }, consent: { receiptId, revision: 1 } };
  const easyPay = { ref: 'cd' + '1'.repeat(38), payment: { paymentMethod: 'kakaopay', rawPortOne: { payMethod: 'paymentmethodeasypay' } } };
  assert.equal(isNeoEducationCardProof(easyPay), false);
  assert.equal(isNeoEducationCardProof({ ref: 'x', payment: { paymentMethod: 'card_general' } }), false); // no PG method, no evidence
  assert.equal(await issueNeoEducationCardConsent(db, row, easyPay, now), false);
  assert.equal(await issueNeoEducationCardConsent(db, row, { ref: 'pass-1', pass: {} }, now), false);
  const card = { ref: 'cd' + '2'.repeat(38), payment: { paymentMethod: 'card_general', rawPortOne: { payMethod: 'card' } } };
  assert.equal(await issueNeoEducationCardConsent(db, row, card, now), true);
  assert.equal(receipt.status, 'verified'); assert.equal(receipt.evidence.method, 'card-payment');
  assert.equal(receipt.evidence.legalRepresentativeVerified, true); assert.equal(receipt.evidence.reference, card.ref);
  assert.equal((await assertNeoEducationProcessingAllowed({ userId: owner, subjectId, receiptId, now, dependencies })).ok, true);
  // A later request for the same child reuses the verified consent.
  const again = await requestNeoEducationConsent({ userId: owner, input: request('p1'), db, now, settings });
  assert.equal(again.state, 'verified'); assert.equal(again.consentReceiptId, receiptId);
});

test('14 or older: the child consents through a one-time email link; the address is never stored', async () => {
  const db = memoryDb([profile('p2', { year: 2010, month: 5, day: 5 })]);
  assert.equal((await requestNeoEducationConsent({ userId: owner, input: request('p2'), db, now, settings })).code, 'SUBJECT_EMAIL_REQUIRED');
  const sent = [];
  const result = await requestNeoEducationConsent({ userId: owner, input: request('p2', { subjectEmail: 'child@example.com' }), db, now, settings,
    sendEmail: async (env, message) => { sent.push(message); return { ok: true }; } });
  assert.equal(result.state, 'awaiting-subject'); assert.equal(result.consentReceiptId, '');
  assert.equal(sent.length, 1); assert.equal(sent[0].to, 'child@example.com');
  const token = /#t=([a-f0-9]{64})/.exec(sent[0].html)[1];
  assert.doesNotMatch(JSON.stringify([...db.tables.values()].slice(1)), /child@example\.com/);
  const receipt = db.tables.get(NeoEducationConsent).at(-1);
  const dependencies = createNeoEducationPrivacyDependencies(db);
  const check = () => assertNeoEducationProcessingAllowed({ userId: owner, subjectId: receipt.subjectId, receiptId: receipt.receiptId, now, dependencies, allowAwaitingCard: true });
  assert.equal((await check()).ok, false);
  assert.equal((await readNeoEducationSubjectConsent({ token, db, now })).ok, true);
  assert.equal((await decideNeoEducationSubjectConsent({ token, decision: 'agree', db, now })).state, 'verified');
  assert.equal(receipt.evidence.method, 'subject-email-link'); assert.equal(receipt.legalBasis, 'verified-minor-subject-consent');
  assert.equal((await check()).ok, true);
  assert.equal((await decideNeoEducationSubjectConsent({ token, decision: 'agree', db, now })).code, 'LINK_INVALID');
});

test('a declined or expired child link never verifies, and a newer request supersedes the older one', async () => {
  const db = memoryDb([profile('p3', { year: 2009, month: 1, day: 1 })]);
  const tokens = [];
  const send = async (env, message) => { tokens.push(/#t=([a-f0-9]{64})/.exec(message.html)[1]); return { ok: true }; };
  await requestNeoEducationConsent({ userId: owner, input: request('p3', { subjectEmail: 'a@example.com' }), db, now, settings, sendEmail: send });
  await requestNeoEducationConsent({ userId: owner, input: request('p3', { subjectEmail: 'a@example.com' }), db, now, settings, sendEmail: send });
  assert.equal((await decideNeoEducationSubjectConsent({ token: tokens[0], decision: 'agree', db, now })).code, 'LINK_INVALID');
  const later = new Date(now.getTime() + 73 * 3600000);
  assert.equal((await decideNeoEducationSubjectConsent({ token: tokens[1], decision: 'agree', db, now: later })).code, 'LINK_INVALID');
  assert.equal((await decideNeoEducationSubjectConsent({ token: tokens[1], decision: 'decline', db, now })).state, 'declined');
  assert.ok(db.tables.get(NeoEducationConsent).every(row => row.status !== 'verified'));
});

test('lunar profiles use the Korean calendar for the age band; unknown dates fail closed', () => {
  assert.equal(neoEducationProfileSolarDate({ birth: { calType: 'lunar', year: 2015, month: 3, day: 1 } }), '2015-04-19');
  assert.equal(neoEducationProfileSolarDate({ birth: { calType: 'solar', year: 2015, month: 3, day: 1 } }), '2015-03-01');
  assert.equal(neoEducationProfileSolarDate({ birth: { calType: 'unknown', year: 2015, month: 3, day: 1 } }), null);
});
