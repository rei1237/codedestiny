import test from 'node:test';
import assert from 'node:assert/strict';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';
import { loadTsModule } from '../../scripts/lib/load-ts-module.mjs';
import { NeoEducationOrder } from '../../worker/neo-education/models.js';
import { minimizeNeoEducationCompletedInputs } from '../../worker/neo-education/retention.js';
import { createNeoEducationSampleIntake, createNeoEducationSampleNarrative } from '../../lib/neo-education/sample.mjs';
import { assembleNeoEducationReport } from '../../lib/neo-education/report.mjs';
const generation = loadTsModule('worker/neo-education/generation.ts');
const { buildNeoEducationContext } = loadTsModule('worker/neo-education/context.ts');
const now = new Date('2026-11-30T00:00:00Z');
const input = { snapshot: buildNeoEducationContext({ birthDate: '2012-05-17', birthTime: '10:30', calendarType: 'solar', gender: 'female' },
  { asOf: '2026-11-29T12:00:00Z', birthTimeCertainty: 'known' }), intake: createNeoEducationSampleIntake() };
// A timed chart carries Zi Wei palaces and decade cycles; the v3 chapters cite them.
const narrative = createNeoEducationSampleNarrative();
narrative.ziweiCareerAptitude[0] = { basis: 'traditional', references: ['neo-education.ziwei.career'], content: '관록궁의 주성은 배우는 방식의 전통 단서입니다.' };
narrative.luckFlow[0] = { basis: 'traditional', references: ['neo-education.majorLuck', 'neo-education.ziwei.decades'], content: '대운과 대한은 서로 다른 계산이라 각각 따로 읽습니다.' };
const report = assembleNeoEducationReport(narrative, generation.prepareNeoEducationGeneration(input));
const policyActivation = () => ({ allowed: true, policyVersion: 'fixture-reviewed-policy' });
const settings = { version: 'fixture-operations', inputRetentionDays: 30, inputRetentionCleanupEnabled: true };
const completed = id => ({ _id: id, featureKey: 'neo-education-career', status: 'completed', input, result: report,
  purchase: { version: settings.version, policyVersions: { neoEducation: 'fixture-reviewed-policy' }, bindingDigest: 'original-proof' }, consent: { receiptId: 'protected-reference' },
  delivery: { state: 'available', availableAt: new Date('2026-10-01T00:00:00Z') },
  generation: { state: 'completed', savedAt: new Date('2026-10-01T00:00:00Z') } });
const setup = () => {
  const db = makeFakePaymentDb({ uniqueKeys: [['_id']] });
  return { db, deps: { withDb: async (_env, _context, fn) => fn(db), generation, settings, policyActivation, now: () => now } };
};

test('disabled, unreviewed or invalid retention never reads or writes a DB', async () => {
  const withDb = () => { throw new Error('DB_MUST_NOT_BE_CALLED'); };
  for (const config of [{}, { settings }, { settings: { ...settings, inputRetentionDays: null }, policyActivation },
    { settings: { ...settings, inputRetentionCleanupEnabled: false }, policyActivation }]) {
    assert.equal((await minimizeNeoEducationCompletedInputs({}, { ...config, withDb, now: () => now })).enabled, false);
  }
});

test('expired completed input is minimized once while report, proof, consent and strict validation survive', async () => {
  const { db, deps } = setup();
  await db.insertOne(NeoEducationOrder, completed('done'));
  assert.deepEqual(await minimizeNeoEducationCompletedInputs({}, deps), { enabled: true, minimized: 1, skipped: 0, failed: 0 });
  const row = await db.findOne(NeoEducationOrder, { _id: 'done' });
  assert.equal(row.input, undefined);
  assert.deepEqual(row.result, report);
  assert.equal(row.purchase.bindingDigest, 'original-proof');
  assert.equal(row.consent.receiptId, 'protected-reference');
  assert.equal(generation.isSavedNeoEducationReport(row.result, {}, row.readBasis), true);
  assert.equal(JSON.stringify(row.readBasis).includes('profileId'), false);
  assert.equal(JSON.stringify(row.readBasis).includes('consentReceiptId'), false);
  const corrupted = structuredClone(row.result); corrupted.careerCandidates.reverse();
  assert.equal(generation.isSavedNeoEducationReport(corrupted, {}, row.readBasis), false);
  const brokenBasis = structuredClone(row.readBasis); brokenBasis.learning.schoolStage = 'preschool';
  assert.equal(generation.isSavedNeoEducationReport(row.result, {}, brokenBasis), false);
  assert.equal(generation.isSavedNeoEducationReport(row.result, {}, undefined), false);
  assert.equal((await minimizeNeoEducationCompletedInputs({}, deps)).minimized, 0);
});

test('pending/refund-review/recent/malformed/active-lease orders retain their recovery input', async () => {
  const { db, deps } = setup();
  for (const status of ['queued', 'generating', 'validating', 'persisted', 'failed', 'refund_pending', 'refund_review']) {
    await db.insertOne(NeoEducationOrder, { ...completed(status), status });
  }
  await db.insertOne(NeoEducationOrder, { ...completed('recent'), delivery: { state: 'available', availableAt: now } });
  await db.insertOne(NeoEducationOrder, { ...completed('bad'), result: { fabricated: true } });
  await db.insertOne(NeoEducationOrder, { ...completed('leased'), generation: { ...completed('').generation, token: 'active' } });
  await db.insertOne(NeoEducationOrder, { ...completed('old-policy'), purchase: { ...completed('').purchase, policyVersions: { neoEducation: 'old-policy' } } });
  await db.insertOne(NeoEducationOrder, { ...completed('old-operations'), purchase: { ...completed('').purchase, version: 'old-operations' } });
  const result = await minimizeNeoEducationCompletedInputs({}, deps);
  assert.equal(result.minimized, 0); assert.equal(result.skipped, 1);
  for (const row of await db.find(NeoEducationOrder, {})) assert.ok(row.input);
});

test('concurrent cleanup and withdrawal use CAS; write failures leave original inputs recoverable', async () => {
  const { db, deps } = setup();
  await db.insertOne(NeoEducationOrder, completed('race'));
  const results = await Promise.all([minimizeNeoEducationCompletedInputs({}, deps), minimizeNeoEducationCompletedInputs({}, deps)]);
  assert.equal(results.reduce((n, r) => n + r.minimized, 0), 1);
  await db.insertOne(NeoEducationOrder, completed('withdrawn'));
  const update = db.updateOne.bind(db);
  db.updateOne = async (model, filter, patch) => {
    await update(model, { _id: 'withdrawn' }, { $set: { status: 'content_deleted' }, $unset: { result: '', input: '', readBasis: '' } });
    return update(model, filter, patch);
  };
  assert.equal((await minimizeNeoEducationCompletedInputs({}, deps)).minimized, 0);
  assert.equal((await db.findOne(NeoEducationOrder, { _id: 'withdrawn' })).readBasis, undefined);
  await db.insertOne(NeoEducationOrder, completed('failure'));
  db.updateOne = async () => { throw new Error('private DB detail'); };
  assert.equal((await minimizeNeoEducationCompletedInputs({}, deps)).failed, 1);
  assert.ok((await db.findOne(NeoEducationOrder, { _id: 'failure' })).input);
});
