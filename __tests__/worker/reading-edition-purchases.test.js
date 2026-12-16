/** @jest-environment node */
import '../fixtures/free-fortune-campaign-clock.cjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { jest } from '@jest/globals';
import { READING_EDITIONS } from '../../lib/consultation/reading-edition.mjs';
import { readingCopy } from '../../worker/lib/reading-edition-copy.js';
import { PEOPLE, SERVER_RENDERED, renderLegacyReading } from '../../scripts/lib/reading-edition-renders.mjs';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';

// 문구 판 핀을 결제 경로마다 확인한다. 기록은 실제 지급 함수가 쓰고, 판은 실제 조회 필터로 정한다.
// 기준 전에 산 사람은 옛 글(1판), 뒤에 산 사람은 새 글(2판). 지급은 시각 없는 계정 배열·소비 표식도 함께 남긴다.
const USER = '6710f0000000000000000001';
const START = Date.parse(READING_EDITIONS[0].startsAt);
const birthIdentity = { entitlementProfileId: `birth:${'a'.repeat(64)}`, birthKey: 'a'.repeat(64), profileId: 'p1' };
let models, stores, resolveReadingEdition, withReadingEdition, grantEntitlement, markUserFeatureUnlocked, passes;
// 운영처럼 컬렉션을 나눈다. 한 배열에 섞으면 다른 컬렉션의 기록이 필터에 걸린다.
const storeOf = (Model) => (stores[Model.modelName] ||= makeFakePaymentDb());
const db = new Proxy({}, { get: (_target, op) => (Model, ...args) => storeOf(Model)[op](Model, ...args) });

beforeAll(async () => {
  const actual = await import('../../worker/lib/db.js');
  jest.unstable_mockModule('../../worker/lib/db.js', () => ({ ...actual, connectDb: async () => undefined }));
  models = await import('../../worker/lib/models.js');
  ({ resolveReadingEdition, withReadingEdition } = await import('../../worker/lib/reading-edition.js'));
  ({ grantEntitlement, markUserFeatureUnlocked } = await import('../../worker/payments/entitlements.js'));
  passes = await import('../../worker/payments/passes.js');
});
beforeEach(async () => {
  stores = {};
  await db.insertOne(models.User, { _id: USER, unlockedFeatures: [], paidFeatures: [], recentConsumeRequestIds: [] });
  for (const name of ['ContentEntitlement', 'BirthScopeLegacyClaim', 'Payment', 'PointHistory', 'MonthlyCreditLedger', 'ServiceExecutionTransaction', 'PaidExecutionRecord']) {
    jest.spyOn(models[name], 'find').mockImplementation((filter) => ({ select: () => ({ lean: () => db.find(models[name], filter) }) }));
  }
  jest.spyOn(models.User, 'findById').mockImplementation((id) => ({ select: () => ({ lean: () => db.findOne(models.User, { _id: id }) }) }));
});
afterEach(() => jest.restoreAllMocks());

const account = () => stores.User.rows[0];
const unlock = async (featureKey, orderId, source) => {
  await grantEntitlement(db, { userId: USER, product: { featureKey }, orderId, profileId: 'p1', birthIdentity, source });
  await markUserFeatureUnlocked(db, { userId: USER, featureKey });
};
const mark = (id) => db.updateOne(models.User, { _id: USER }, { $addToSet: { recentConsumeRequestIds: id } });
const buy = {
  card: async (featureKey, id) => {
    await db.insertOne(models.Payment, { userId: USER, merchantUid: id, status: 'paid', productId: featureKey, featureKey, paidAt: new Date(), createdAt: new Date() });
    await unlock(featureKey, id, 'PAYMENT');
  },
  pass: async (featureKey, id) => {
    await unlock(featureKey, id, 'PASS');
    await mark(passes.buildPassConsumeMarker(featureKey, id));
    await passes.recordPassUsageEvidence(db, { userId: USER, product: { featureKey }, requestId: id, profileId: 'p1' });
  },
  // 원장 행의 모양은 worker/payments/moonstone.js spendMoonstone 과 같다(지금 이 상품들은 월정석 대상이 아니라 옛 구매만 있다).
  moonstone: async (featureKey, id) => {
    await db.insertOne(models.MonthlyCreditLedger, { userId: USER, type: 'MONTHLY_CREDIT_SPEND', serviceKey: featureKey, sourceId: id, createdAt: new Date() });
    await unlock(featureKey, id, 'MONTHLY');
    await mark(id);
  },
};
const at = async (time, way, featureKey) => { jest.setSystemTime(time); await buy[way](featureKey, `${way}-${featureKey}-${time}`); };
const edition = (featureKey) => resolveReadingEdition(new Request('https://example.test/x'), {}, featureKey, { auth: { userId: USER } });

test.each([
  ['saju-guardian-unlock', 'card', 'saju-guardian-unlock'], ['saju-guardian-unlock', 'pass', 'saju-guardian-unlock'], ['saju-guardian-unlock', 'moonstone', 'saju-guardian-unlock'],
  ['saju_lifetime_bundle', 'card', 'rpt_quantumCard'], ['saju_lifetime_bundle', 'card', 'tetogen_deep_report'], ['saju_lifetime_bundle', 'moonstone', 'rpt_villainCard'],
  ['ziwei_love_deep', 'card', 'ziwei_love_deep'], ['astro_yearly_transit', 'pass', 'astro_yearly_transit'], ['sukuyo-extreme-t-relationship', 'moonstone', 'sukuyo-extreme-t-relationship'],
])('%s bought by %s: %s keeps the words that were on sale then', async (bought, way, reading) => {
  await at(START - 1, way, bought);
  expect(account().unlockedFeatures).toContain(bought);
  expect(await edition(reading)).toBe(1);
  // 다음 날 다시 사거나 다른 방법으로 또 사도 처음 산 글 그대로다.
  await at(START + 86_400_000, 'card', bought);
  expect(await edition(reading)).toBe(1);
});

test.each([
  ['saju-guardian-unlock', 'card', 'saju-guardian-unlock'], ['saju-guardian-unlock', 'pass', 'saju-guardian-unlock'], ['saju_lifetime_bundle', 'card', 'rpt_quantumCard'],
  ['ziwei_love_deep', 'pass', 'ziwei_love_deep'], ['astro_yearly_transit', 'moonstone', 'astro_yearly_transit'],
])('%s bought by %s after the new words went on sale: %s is the new edition', async (bought, way, reading) => {
  await at(START, way, bought);
  expect(account().unlockedFeatures).toContain(bought);
  expect(await edition(reading)).toBe(2);
});

// 고정 해시(__tests__/fixtures/reading-edition-1.json)는 이 장치가 들어오기 전 운영 커밋 a22fe7ea8d 의 렌더러가 그린 글과 같다(2026-12-17 대조).
const frozen = JSON.parse(readFileSync('__tests__/fixtures/reading-edition-1.json', 'utf8'));
const sha = (text) => createHash('sha256').update(text).digest('hex').slice(0, 32);
test.each(SERVER_RENDERED)('%s: an earlier buyer reopens the same words to the letter, a later buyer the new ones', async (featureKey) => {
  const rendered = await Promise.all(PEOPLE.map((person) => renderLegacyReading(featureKey, person)));
  const served = () => Promise.all(rendered.map(async (value) => sha(JSON.stringify(await withReadingEdition(new Request('https://example.test/x'), {}, featureKey, value, { auth: { userId: USER } })))));
  await at(START - 1, 'card', featureKey);
  expect(await served()).toEqual(frozen[featureKey]);
  stores = { User: stores.User };
  await at(START, 'card', featureKey);
  if (readingCopy(featureKey)) expect(await served()).not.toEqual(frozen[featureKey]);
  else expect(await served()).toEqual(frozen[featureKey]);
});

test('an account array without a dated purchase of the same key means an old buyer, even after another purchase', async () => {
  account().unlockedFeatures.push('saju_lifetime_bundle');
  expect(await edition('rpt_quantumCard')).toBe(1);
  await at(START, 'card', 'rpt_quantumCard');
  expect(await edition('rpt_quantumCard')).toBe(1);
  // 무료 기간에 다시 열어 남은 실행 기록은 산 기록이 아니다.
  account().unlockedFeatures.push('ziwei_love_deep');
  await db.insertOne(models.ServiceExecutionTransaction, { userId: USER, featureKey: 'ziwei_love_deep', createdAt: new Date(START) });
  expect(await edition('ziwei_love_deep')).toBe(1);
});

test('a purchase moved over from before birth-scoped unlocks is an old one, whenever the row was written', async () => {
  await db.insertOne(models.BirthScopeLegacyClaim, { userId: USER, sourceKind: 'user_array', featureKey: 'rpt_quantumCard', contentKey: 'rpt_quantumCard', paidAt: null, createdAt: new Date(START + 1) });
  await at(START + 2, 'card', 'rpt_quantumCard');
  expect(await edition('rpt_quantumCard')).toBe(1);
});

test('an order closed without paying is not a purchase; a refunded one still is', async () => {
  const order = { userId: USER, merchantUid: 'o1', productId: 'saju-guardian-unlock', featureKey: 'saju-guardian-unlock', createdAt: new Date(START - 1) };
  await db.insertOne(models.Payment, { ...order, status: 'cancelled', paidAt: null });
  await db.insertOne(models.Payment, { ...order, merchantUid: 'o2', status: 'pending' });
  await at(START, 'card', 'saju-guardian-unlock');
  expect(await edition('saju-guardian-unlock')).toBe(2);
  await db.insertOne(models.Payment, { ...order, merchantUid: 'o3', status: 'cancelled', paidAt: new Date(START - 1) });
  expect(await edition('saju-guardian-unlock')).toBe(1);
});

test('an old order that names the product only in its price snapshot still counts', async () => {
  await db.insertOne(models.Payment, { userId: USER, merchantUid: 'o1', status: 'paid', pricingSnapshot: { contentKey: 'ziwei.loveDeep' }, paidAt: new Date(START - 1) });
  expect(await edition('ziwei_love_deep')).toBe(1);
});
