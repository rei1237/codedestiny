import test from 'node:test';
import assert from 'node:assert/strict';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';
import { LifeCalibration, LifeCalibrationConsent, LifeEvent } from '../../worker/lib/life-calibration-models.js';
import { Payment, ProfileCard, User, PointHistory } from '../../worker/lib/models.js';
import { toObjectId } from '../../worker/payments/db.js';
import { NeoEducationOrder } from '../../worker/neo-education/models.js';
import { NeoEducationConsent, NeoEducationSubject, NeoEducationVerification } from '../../worker/neo-education/privacy-models.js';
import { deleteNeoEducationProfileWithConsent, prepareNeoEducationAccountWithdrawal, completeNeoEducationAccountWithdrawal, recoverNeoEducationPrivacy } from '../../worker/neo-education/privacy-cleanup.js';

const owner = '64b000000000000000000001', other = '64b000000000000000000002', oid = toObjectId(owner);
const featureKey = 'neo-education-career';
async function fixture() {
  const base = makeFakePaymentDb({ uniqueKeys: [['_model', '_id']] }), db = {};
  for (const name of ['find', 'findOne', 'updateOne', 'findOneAndUpdate', 'deleteOne']) db[name] = (model, filter, ...rest) => base[name](model, { ...filter, _model: model.modelName }, ...rest);
  db.insertOne = (model, value) => base.insertOne(model, { ...value, _model: model.modelName });
  db.updateMany = async (model, filter, update) => {
    const rows = await db.find(model, filter); for (const row of rows) await db.updateOne(model, { _id: row._id }, update);
    return { modifiedCount: rows.length };
  };
  db.transaction = fn => base.transaction(() => fn(db));
  const deps = { withDb: async (_env, _ctx, fn) => fn(db), stopSubjectOrders: async () => ({ more: false, processed: 0 }) };
  await db.insertOne(User, { _id: oid, status: 'active', destinyProfiles: [{ name: 'child-private' }] });
  await db.insertOne(LifeCalibrationConsent, { _id: owner, mutationSequence: 7 });
  await db.insertOne(LifeEvent, { _id: 'foreign', userId: other, profileId: 'profile-a' });
  for (const suffix of ['a', 'b']) {
    const profileId = 'profile-' + suffix;
    await db.insertOne(LifeEvent, { _id: 'event-' + suffix, userId: owner, profileId });
    await db.insertOne(LifeCalibration, { _id: owner + ':' + profileId, userId: owner, profileId });
    await db.insertOne(ProfileCard, { _id: `profile-${suffix}`, userId: oid, profileId: `profile-${suffix}`, name: 'private-name', birth: { year: 2018 } });
    await db.insertOne(NeoEducationSubject, { _id: `subject-${suffix}`, userId: owner, subjectId: `subject-${suffix}`, profileId: `profile-${suffix}`, status: 'active', nickname: 'private-nickname' });
    await db.insertOne(NeoEducationConsent, { _id: `consent-${suffix}`, userId: owner, subjectId: `subject-${suffix}`, receiptId: `receipt-${suffix}`, status: 'verified', revision: 1 });
    await db.insertOne(NeoEducationVerification, { _id: `verify-${suffix}`, userId: owner, subjectId: `subject-${suffix}`, kind: 'subject', status: 'verified', solarBirthDate: '2018-01-01' });
  }
  return { base, db, deps };
}
test('profile deletion commits receipt fence and only the selected child card atomically', async () => {
  const { db, deps } = await fixture();
  for (const key of ['a', 'b']) await db.insertOne(NeoEducationOrder, { _id: `order-${key}`, userId: oid, featureKey,
    subject: { profileId: `profile-${key}` }, status: 'queued', input: { private: true }, readBasis: { private: true } });
  assert.ok(await deleteNeoEducationProfileWithConsent({}, { userId: owner, profileId: 'profile-a' }, deps));
  assert.equal(await db.findOne(ProfileCard, { profileId: 'profile-a' }), null);
  assert.ok(await db.findOne(ProfileCard, { profileId: 'profile-b' }));
  assert.equal((await db.find(LifeEvent, { userId: owner })).length, 1);
  assert.equal((await db.find(LifeCalibration, { userId: owner }))[0].profileId, 'profile-b');
  assert.ok(await db.findOne(LifeEvent, { _id: 'foreign' }));
  assert.equal((await db.findOne(LifeCalibrationConsent, { _id: owner })).mutationSequence, 8);
  assert.equal((await db.findOne(NeoEducationConsent, { receiptId: 'receipt-a' })).revision, 2);
  assert.equal((await db.findOne(NeoEducationConsent, { receiptId: 'receipt-b' })).status, 'verified');
  assert.equal((await db.findOne(NeoEducationVerification, { subjectId: 'subject-a' })).solarBirthDate, undefined);
  assert.equal((await db.findOne(NeoEducationOrder, { _id: 'order-a' })).input, undefined);
  assert.equal((await db.findOne(NeoEducationOrder, { _id: 'order-a' })).readBasis, undefined);
  assert.ok((await db.findOne(NeoEducationOrder, { _id: 'order-b' })).readBasis);
  assert.deepEqual((await db.findOne(NeoEducationOrder, { _id: 'order-b' })).input, { private: true });
  assert.equal(await deleteNeoEducationProfileWithConsent({}, { userId: other, profileId: 'profile-b' }, deps), null);
});
test('failed card deletion rolls back receipt revocation instead of splitting the states', async () => {
  const { db, deps } = await fixture(); db.deleteOne = async () => { throw new Error('write unavailable'); };
  await assert.rejects(deleteNeoEducationProfileWithConsent({}, { userId: owner, profileId: 'profile-a' }, deps), /write unavailable/);
  assert.equal((await db.findOne(NeoEducationConsent, { receiptId: 'receipt-a' })).status, 'verified');
  assert.ok(await db.findOne(ProfileCard, { profileId: 'profile-a' }));
  assert.ok(await db.findOne(LifeEvent, { _id: 'event-a' }));
  assert.equal((await db.findOne(LifeCalibrationConsent, { _id: owner })).mutationSequence, 7);
});
test('pending settlement erases private payload now while retaining original payment and pass proof', async () => {
  const { db, deps } = await fixture();
  await db.insertOne(NeoEducationOrder, { _id: 'order-a', id: 'order-a', userId: oid, featureKey, status: 'refund_pending', input: { birth: 'private' }, result: { content: 'private' }, subject: { nickname: 'private' }, generation: { token: 'late-response' } });
  await db.insertOne(Payment, { _id: 'payment-a', userId: oid, featureKey, status: 'paid', requestId: 'order-a' });
  await db.insertOne(PointHistory, { _id: 'original-pass-proof', userId: oid, featureKey, kind: 'deduct' });
  const result = await prepareNeoEducationAccountWithdrawal({}, owner, deps);
  assert.equal(result.code, 'ACCOUNT_SETTLEMENT_PENDING'); assert.equal(result.contactPath, '/contact/');
  const order = await db.findOne(NeoEducationOrder, { _id: 'order-a' });
  assert.equal(order.input, undefined); assert.equal(order.result, undefined); assert.equal(order.subject.nickname, undefined); assert.equal(order.generation.token, undefined);
  assert.equal((await db.findOne(User, { _id: oid })).status, 'active');
  assert.deepEqual((await db.findOne(User, { _id: oid })).destinyProfiles, []);
  assert.equal((await db.find(ProfileCard, { userId: oid })).length, 0);
  assert.equal(String((await db.findOne(Payment, { _id: 'payment-a' })).userId), owner);
  assert.ok(await db.findOne(PointHistory, { _id: 'original-pass-proof' }));
});
test('cleanup failure cannot erase original money evidence or revive private processing', async () => {
  const { db, deps } = await fixture(); deps.stopSubjectOrders = async () => { throw new Error('cleanup unavailable'); };
  const result = await prepareNeoEducationAccountWithdrawal({}, owner, deps);
  assert.equal(result.ok, false);
  assert.equal((await db.findOne(NeoEducationConsent, { receiptId: 'receipt-a' })).status, 'revoked');
  assert.equal((await db.findOne(NeoEducationConsent, { receiptId: 'receipt-a' })).cleanupState, 'pending');
});
test('final withdrawal rechecks settlement inside transaction; anonymization failure rolls back card deletion', async () => {
  const { db, deps } = await fixture();
  await db.insertOne(NeoEducationOrder, { _id: 'unsettled', userId: oid, featureKey, status: 'refund_pending' });
  let called = false;
  await assert.rejects(completeNeoEducationAccountWithdrawal({}, owner, async () => { called = true; }, deps), { code: 'ACCOUNT_SETTLEMENT_PENDING' });
  assert.equal(called, false);
  await db.deleteOne(NeoEducationOrder, { _id: 'unsettled' });
  await assert.rejects(completeNeoEducationAccountWithdrawal({}, owner, async () => { throw new Error('anonymize failed'); }, deps), /anonymize failed/);
  assert.ok(await db.findOne(ProfileCard, { profileId: 'profile-a' }));
  assert.equal((await db.findOne(NeoEducationConsent, { receiptId: 'receipt-a' })).status, 'verified');
});
test('successful final withdrawal keeps the user mutation and profile/subject removal in one transaction', async () => {
  const { db, deps } = await fixture();
  await completeNeoEducationAccountWithdrawal({}, owner, tx => tx.updateOne(User, { _id: oid }, { $set: { status: 'withdrawn' } }), deps);
  assert.equal((await db.findOne(User, { _id: oid })).status, 'withdrawn');
  assert.equal(await db.findOne(LifeCalibrationConsent, { _id: owner }), null);
  assert.equal((await db.find(LifeEvent, { userId: owner })).length, 0);
  assert.equal((await db.find(LifeCalibration, { userId: owner })).length, 0);
  assert.ok(await db.findOne(LifeEvent, { _id: 'foreign' }));
  assert.equal((await db.find(ProfileCard, { userId: oid })).length, 0);
  assert.equal((await db.findOne(NeoEducationSubject, { subjectId: 'subject-a' })).status, 'deleted');
});
test('a locally cancelled intent with pending PG confirmation still blocks account erasure', async () => {
  const { db, deps } = await fixture();
  await db.insertOne(NeoEducationOrder, { _id: 'local-cancel', userId: oid, featureKey, status: 'cancelled_unpaid' });
  await db.insertOne(Payment, { _id: 'in-flight-payment', userId: oid, featureKey, status: 'pending', requestId: 'local-cancel' });
  assert.equal((await prepareNeoEducationAccountWithdrawal({}, owner, deps)).code, 'ACCOUNT_SETTLEMENT_PENDING');
  await db.updateOne(Payment, { _id: 'in-flight-payment' }, { $set: { status: 'cancelled', failureCode: 'ORDER_EXPIRED' } });
  assert.equal((await prepareNeoEducationAccountWithdrawal({}, owner, deps)).code, 'ACCOUNT_SETTLEMENT_PENDING');
});
test('privacy recovery retries partial and failed cleanup and only marks explicit completion', async () => {
  const { db, deps } = await fixture();
  // Input-retention minimization runs after recovery once the policy is effective; it has its own tests.
  deps.policyActivation = () => ({ allowed: false, policyVersion: 'privacy-recovery-fixture' });
  await deleteNeoEducationProfileWithConsent({}, { userId: owner, profileId: 'profile-a' }, deps);
  await deleteNeoEducationProfileWithConsent({}, { userId: owner, profileId: 'profile-b' }, deps);
  deps.stopSubjectOrders = async (_env, _user, receiptId) => receiptId === 'receipt-a' ? { more: true } : Promise.reject(new Error('temporary'));
  assert.deepEqual(await recoverNeoEducationPrivacy({}, deps), { processed: 0, pending: 1, failed: 1 });
  deps.stopSubjectOrders = async () => ({ more: false });
  assert.deepEqual(await recoverNeoEducationPrivacy({}, deps), { processed: 2, pending: 0, failed: 0 });
  assert.deepEqual(await recoverNeoEducationPrivacy({}, deps), { processed: 0, pending: 0, failed: 0 });
  assert.equal((await db.findOne(NeoEducationConsent, { receiptId: 'receipt-a' })).status, 'revoked');
});

test('late deletion for a reused profile id preserves the replacement card and its events', async () => {
  const { db, deps } = await fixture();
  assert.equal(await deleteNeoEducationProfileWithConsent({}, { userId: owner, profileId: 'profile-a', cardId: 'previous-card-id' }, deps), null);
  assert.ok(await db.findOne(ProfileCard, { profileId: 'profile-a' }));
  assert.ok(await db.findOne(LifeEvent, { _id: 'event-a' }));
});
