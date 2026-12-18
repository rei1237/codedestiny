/** @jest-environment node */
// 3-3b(2026-12-19): 숙요 전생 리딩·연간운 라우트가 판을 먼저 정하고 그 판으로 그리는지 본다.
// 판은 계정의 구매 기록으로 정한다(worker/lib/reading-edition.js). 기록이 없으면 무료로 여는 상품이라 가장 새 판(4),
// 4판 전에 산 기록이 있으면 산 때의 판(1)이다. 저장본이 있으면 판과 무관하게 저장본 그대로다.
import '../fixtures/free-fortune-campaign-clock.cjs';
import { jest } from '@jest/globals';
import { TEST_USER_ID, testCard, profileCardModel } from '../fixtures/profile-card-model.mjs';
import { buildSukuyoFromMoonLongitude } from '../../worker/lib/sukuyo-coordinate.js';

const OLD = new Date('2026-12-01T00:00:00+09:00');
let purchases = [];
const rows = () => ({ select: () => ({ lean: async () => purchases }) });
const auth = jest.fn();
const archive = jest.fn();
const write = jest.fn(() => { throw new Error('free calculation wrote a paid archive'); });
const yearlyBuild = jest.fn(async ({ edition }) => ({ marker: 'yearly', edition, totalFortune: { score: 1, text: '' }, monthlyFlow: [], yearlyTheme: {}, profileSummary: {} }));
const cards = profileCardModel([testCard('p1')]);

beforeAll(async () => {
  const db = await import('../../worker/lib/db.js');
  const models = await import('../../worker/lib/models.js');
  const yearly = await import('../../worker/lib/sukuyo-yearly.js');
  jest.unstable_mockModule('../../worker/lib/db.js', () => ({ ...db, connectDb: async () => {}, withMongoRetry: async (_e, fn) => fn() }));
  jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ requireAuth: auth, getOptionalUserFromRequest: auth, resolvePaidRouteAuth: auth }));
  jest.unstable_mockModule('../../worker/lib/access-control.js', () => ({ requirePremiumReportAccess: jest.fn(() => { throw new Error('free calculation called payment'); }) }));
  jest.unstable_mockModule('../../worker/lib/sukuyo-astronomy.js', () => ({ calculateSukuyoForMoment: async (_e, input) => buildSukuyoFromMoonLongitude(input.day === 17 ? 150 : 190) }));
  jest.unstable_mockModule('../../worker/lib/sukuyo-yearly.js', () => ({ ...yearly, buildSukuyoYearlyFortuneResultV2: yearlyBuild }));
  const find = { find: rows };
  jest.unstable_mockModule('../../worker/lib/models.js', () => ({
    ...models,
    ProfileCard: { modelName: 'ProfileCard', findOne: (...args) => cards.findOne(...args) },
    ContentEntitlement: find, BirthScopeLegacyClaim: find, Payment: find, PointHistory: find, MonthlyCreditLedger: find, PaidExecutionRecord: find,
    ServiceExecutionTransaction: { find: () => ({ select: () => ({ lean: async () => [] }) }), findOne: archive, findOneAndUpdate: write },
    User: { findById: () => ({ select: () => ({ lean: async () => null }) }) },
  }));
  ({ handleSukuyoRoutes } = await import('../../worker/routes/sukuyo.js'));
});
let handleSukuyoRoutes;

beforeEach(() => {
  purchases = [];
  auth.mockReset().mockResolvedValue({ userId: TEST_USER_ID });
  archive.mockReset().mockImplementation(() => { const q = { sort: () => q, lean: async () => null }; return q; });
  yearlyBuild.mockClear();
});

const pastLife = async (patch = {}) => (await handleSukuyoRoutes(new Request('https://example.test/api/sukuyo/past-life-reading', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ profileId: 'p1', partnerBirthDate: '1992-03-16', partnerName: 'Partner', ...patch }),
}), {})).json();

test('past-life: a visitor who never bought gets edition 4 — no hashed scores, the reading marks its edition', async () => {
  const body = await pastLife();
  expect(body.source).toBe('public');
  expect(body.data.readingEdition).toBe(4);
  expect(body.data).not.toHaveProperty('scores');
  expect(body.data.aiFollowupPrompt).not.toContain('[지표]');
  expect(body.data.pastLifeStory).toBeTruthy();
  expect(write).not.toHaveBeenCalled();
});

test('past-life: a buyer from before edition 4 keeps the original reading, scores and all', async () => {
  purchases = [{ createdAt: OLD, unlockedAt: OLD }];
  const body = await pastLife();
  expect(body.data).not.toHaveProperty('readingEdition');
  expect(Object.keys(body.data.scores)).toHaveLength(7);
  expect(body.data.aiFollowupPrompt).toContain('[지표]');
});

test('past-life: a saved reading opens exactly as stored, whatever the edition', async () => {
  const saved = { title: 'original', scores: { attraction: 77 }, pastLifeStory: 'immutable saved result' };
  archive.mockImplementation(() => { const q = { sort: () => q, lean: async () => ({ metadata: { archive: { result: saved } } }) }; return q; });
  expect((await pastLife()).data).toEqual(saved);
});

const yearly = async () => (await handleSukuyoRoutes(new Request('https://example.test/api/sukuyo/yearly-fortune?year=2027&profileId=p1', { method: 'GET' }), {})).json();

test('yearly: the route renders in the edition the account was sold — new visitors 4, earlier buyers their own', async () => {
  const fresh = await yearly();
  expect(fresh.unlocked).toBe(true);
  expect(yearlyBuild.mock.calls.at(-1)[0].edition).toBe(4);
  purchases = [{ createdAt: OLD, unlockedAt: OLD }];
  await yearly();
  expect(yearlyBuild.mock.calls.at(-1)[0].edition).toBe(1);
  expect(yearlyBuild.mock.calls.at(-1)[0].mansionRule).toBe(null);
});
