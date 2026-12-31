/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { jest } from '@jest/globals';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '../../lib/payment/free-fortune-policy.mjs';
import { CURRENT_READING_EDITION, LUNAR_MANSION_EDITION, READING_EDITIONS } from '../../lib/consultation/reading-edition.mjs';

// 문구 판 핀: 옛 글을 산 사람은 옛 글, 산 적 없는 사람은 새 글. 모르면 옛 글.
const auth = jest.fn();
const connectDb = jest.fn(async () => undefined);
const rows = {};
const queries = [];
const model = (name) => ({
  find: (filter) => ({ select: () => ({ lean: async () => { queries.push([name, filter]); const found = rows[name]; if (found instanceof Error) throw found; return found || []; } }) }),
  findById: () => ({ select: () => ({ lean: async () => rows.User || null }) }),
  create: () => { throw new Error('write'); }, updateOne: () => { throw new Error('write'); }, findOneAndUpdate: () => { throw new Error('write'); },
});
jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ getOptionalUserFromRequest: auth, isAuthDbInfraError: () => false }));
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb, withMongoRetry: async (_env, run) => run() }));
jest.unstable_mockModule('../../worker/lib/models.js', () => Object.fromEntries(['ContentEntitlement', 'BirthScopeLegacyClaim', 'Payment', 'PointHistory', 'MonthlyCreditLedger', 'ServiceExecutionTransaction', 'PaidExecutionRecord', 'User'].map((name) => [name, model(name)])));
jest.unstable_mockModule('../../worker/lib/reading-edition-rules.js', () => ({ EDITION_COPY: { 2: { rpt_quantumCard: { replace: [['옛 글', '새 글']] }, vedic_basic_reading: { replace: [['옛 글', '새 글']] }, 'saju-guardian-unlock': { replace: [['옛 글', '새 글']] } } } }));
jest.unstable_mockModule('../../worker/lib/paid-content-read-access.js', () => ({ readProfileBirthUnlock: jest.fn(), readAccountLegacyUnlock: jest.fn(async () => ({ ok: true, unlocked: true })), hasLegacyBundlePurchase: jest.fn() }));
jest.unstable_mockModule('../../worker/lib/billing-feature-registry.js', () => ({ getBillingFeaturePricing: () => ({ pricing: {} }) }));
jest.unstable_mockModule('../../worker/lib/nakshatra-paid-access.js', () => ({ verifyPerUsePayment: jest.fn(), logPerUsePaymentProof: jest.fn() }));
jest.unstable_mockModule('../../worker/lib/billing-evidence-claim.js', () => ({ claimRequestBillingEvidence: jest.fn(), evidenceClaimErrorBody: jest.fn() }));
jest.unstable_mockModule('../../worker/lib/honey-per-use.js', () => ({ honeyUseInputHash: jest.fn() }));
jest.unstable_mockModule('../../worker/lib/sukuyo-astronomy.js', () => ({ calculateSukuyoForMoment: jest.fn() }));
jest.unstable_mockModule('../../worker/lib/saju-section/report.js', () => ({
  SAJU_SECTION_FEATURE_KEYS: ['rpt_quantumCard', 'rpt_villainCard'], SUKUYO_COMPAT_FEATURE_KEYS: [], ZIWEI_COMPAT_FEATURE_KEYS: [],
  SajuSectionInputError: class extends Error {}, buildSajuSectionHtml: () => ({ html: '<p>옛 글입니다.</p>' }), sukuyoNatureMoment: () => ({}),
}));

let resolveReadingEdition, hasCredentials, AUTH_COOKIE_NAMES, handleSajuSection, handleReadingEdition;
beforeAll(async () => {
  ({ resolveReadingEdition, hasCredentials, AUTH_COOKIE_NAMES } = await import('../../worker/lib/reading-edition.js'));
  ({ handleSajuSection } = await import('../../worker/routes/saju-section.js'));
  ({ handleReadingEdition } = await import('../../worker/routes/reading-edition.js'));
});
const USER = { userId: '6710f0000000000000000001' };
beforeEach(() => { jest.clearAllMocks(); queries.length = 0; for (const key of Object.keys(rows)) delete rows[key]; auth.mockResolvedValue(USER); jest.spyOn(console, 'warn').mockImplementation(() => {}); });
const call = (path, body, headers = { Authorization: 'Bearer t' }) => new Request(`https://example.test${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const KEY = 'rpt_quantumCard';
const NEW = new Date(READING_EDITIONS[0].startsAt); const OLD = new Date(NEW.getTime() - 1);
// The timeout test restores real timers. Pin only the free-route cases, independently of test order.
const duringPromotion = () => jest.spyOn(Date, 'now').mockReturnValue(Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT) - 1);
afterEach(() => jest.restoreAllMocks());

test('the cookie names are the ones auth.js uses', () => {
  const source = readFileSync('worker/lib/auth.js', 'utf8');
  expect(AUTH_COOKIE_NAMES).toEqual(['ACCESS', 'REFRESH'].map((name) => new RegExp(`${name}_COOKIE_NAME = "([^"]+)"`).exec(source)[1]));
});

test('a visitor without credentials gets the new copy and is never looked up', async () => {
  duringPromotion();
  for (const headers of [{}, { Authorization: 'Bearer ' }, { Authorization: 'Bearer null' }, { Cookie: 'theme=dark; fortune_auth_token=' }]) {
    expect(hasCredentials(call('/x', {}, headers))).toBe(false);
    expect(await resolveReadingEdition(call('/x', {}, headers), {}, KEY)).toBe(CURRENT_READING_EDITION);
  }
  expect(auth).not.toHaveBeenCalled(); expect(connectDb).not.toHaveBeenCalled();
  expect(hasCredentials(call('/x', {}, { Cookie: 'a=b; fortune_auth_refresh=abc==' }))).toBe(true);
});

test.each([
  ['ContentEntitlement', { unlockedAt: NEW, grantedAt: NEW, createdAt: OLD }], ['BirthScopeLegacyClaim', { createdAt: OLD }], ['Payment', { paidAt: OLD, createdAt: OLD }],
  ['PointHistory', { createdAt: OLD }], ['MonthlyCreditLedger', { createdAt: OLD }], ['ServiceExecutionTransaction', { createdAt: OLD }], ['PaidExecutionRecord', { createdAt: OLD }], ['ContentEntitlement', {}],
])('an earlier purchase in %s keeps the original copy', async (name, row) => {
  rows[name] = [row];
  expect(await resolveReadingEdition(call('/x', {}), {}, KEY)).toBe(1);
  for (const [, filter] of queries) expect(filter.userId).toBe(USER.userId);
});

test('legacy feature arrays have no time, so they keep the original copy', async () => {
  rows.User = { unlockedFeatures: ['saju_lifetime_bundle'] };
  expect(await resolveReadingEdition(call('/x', {}), {}, KEY)).toBe(1);
});

test('a purchase after the cutoff, or no purchase at all, gets the new copy', async () => {
  duringPromotion();
  expect(await resolveReadingEdition(call('/x', {}), {}, KEY)).toBe(CURRENT_READING_EDITION);
  rows.ContentEntitlement = [{ unlockedAt: NEW, createdAt: NEW }];
  expect(await resolveReadingEdition(call('/x', {}), {}, KEY)).toBe(2);
});

test('anything we cannot confirm keeps the original copy', async () => {
  auth.mockResolvedValueOnce(null);
  expect(await resolveReadingEdition(call('/x', {}), {}, KEY)).toBe(1);
  auth.mockRejectedValueOnce(new Error('db'));
  expect(await resolveReadingEdition(call('/x', {}), {}, KEY)).toBe(1);
  rows.Payment = new Error('db');
  expect(await resolveReadingEdition(call('/x', {}), {}, KEY)).toBe(1);
  expect(await resolveReadingEdition(call('/x', {}, {}), {}, 'unknown-product')).toBe(1);
});

test('a lookup that hangs falls back to the original copy', async () => {
  jest.useFakeTimers({ doNotFake: ['queueMicrotask', 'nextTick'] });
  try {
    connectDb.mockImplementationOnce(() => new Promise(() => {}));
    const pending = resolveReadingEdition(call('/x', {}), {}, KEY);
    await jest.advanceTimersByTimeAsync(6001);
    expect(await pending).toBe(1);
  } finally { jest.useRealTimers(); }
});

const section = async (body, headers) => (await (await handleSajuSection(call('/api/saju/section', { birth: { date: '1990-05-15' }, ...body }, headers), {})).json()).html;
test('the free public route serves new copy to visitors and the original to earlier buyers', async () => {
  duringPromotion();
  expect(await section({ featureKey: KEY }, {})).toBe('<p>새 글입니다.</p>');
  expect(await section({ featureKey: KEY })).toBe('<p>새 글입니다.</p>');
  rows.ContentEntitlement = [{ createdAt: OLD }];
  expect(await section({ featureKey: KEY })).toBe('<p>옛 글입니다.</p>');
  expect(await section({ featureKey: KEY, lang: 'en' }, {})).toBe('<p>옛 글입니다.</p>');
  connectDb.mockClear();
  expect(await section({ featureKey: 'rpt_villainCard' })).toBe('<p>옛 글입니다.</p>');
  expect(connectDb).not.toHaveBeenCalled();
});

test('/api/reading-edition rewrites only what the page sent, and only for the new edition', async () => {
  const clock = duringPromotion();
  const ask = async (body, headers) => { const response = await handleReadingEdition(call('/api/reading-edition', body, headers), {}); expect(response.headers.get('Cache-Control')).toContain('no-store'); return [response.status, await response.json()]; };
  const body = { featureKey: 'vedic_basic_reading', texts: ['옛 글입니다.', '제목'] };
  expect(await ask(body, {})).toEqual([200, { ok: true, featureKey: 'vedic_basic_reading', edition: CURRENT_READING_EDITION, texts: ['새 글입니다.', '제목'] }]);
  rows.Payment = [{ createdAt: OLD }];
  expect(await ask(body)).toEqual([200, { ok: true, featureKey: 'vedic_basic_reading', edition: 1 }]);
  for (const bad of [{ ...body, featureKey: KEY }, { ...body, texts: [] }, { ...body, texts: [1] }, { ...body, texts: ['가'.repeat(2_001)] }, { ...body, texts: Array(31).fill('가'.repeat(2_000)) }]) expect((await ask(bad, {}))[0]).toBe(400);
  // 지금도 파는 상품은 기준 뒤 구매 기록이 있어야 새 문구를 받는다.
  clock.mockRestore();
  const sold = { featureKey: 'saju-guardian-unlock', texts: ['옛 글입니다.'] };
  delete rows.Payment;
  expect((await ask(sold, {}))[1].edition).toBe(1); expect((await ask(sold))[1].edition).toBe(1);
  rows.ContentEntitlement = [{ unlockedAt: NEW, createdAt: NEW }];
  expect((await ask(sold))[1].edition).toBe(2);
  expect((await handleReadingEdition(new Request('https://example.test/api/reading-edition'), {})).status).toBe(405);
});

test('every route that renders an editioned product passes through the edition', () => {
  for (const [file, count] of [['worker/routes/saju-section.js', 2], ['worker/routes/astro-section.js', 2], ['worker/routes/sukuyo.js', 3]]) {
    expect([file, readFileSync(file, 'utf8').split('await withReadingEdition(').length - 1]).toEqual([file, count]);
  }
  // VVIP 통합서는 판을 한 번 정해 본명숙 산출법·문구·4판 제1장에 함께 쓴다(3-3b).
  const vvip = readFileSync('worker/routes/nakshatra-premium.js', 'utf8');
  expect(vvip.split('await resolveReadingEdition(request, env, "nakshatra-vvip-codex"').length - 1).toBe(1);
  expect(vvip.split('readingInEdition("nakshatra-vvip-codex", report, edition)').length - 1).toBe(1);
  for (const [file, key] of [['js/entertain-engine.js', 'TETOGEN_DEEP_REPORT_FEATURE_KEY'], ['js/saju-engine.js', "'ziwei_life_yearly_flow'"], ['vedic-astrology.html', 'VEDIC_BASIC_FEATURE_KEY']]) {
    expect(readFileSync(file, 'utf8')).toContain(`applyReadingEdition(${key}`);
  }
  expect(readFileSync('app/saju-guardian/SajuGuardianClient.tsx', 'utf8')).toContain('useReadingEdition(');
});

test('the lunar mansion table reaches only readings bought from its edition on', async () => {
  duringPromotion();
  const { editionMansionRule } = await import('../../worker/lib/reading-edition.js');
  const on = { NATAL_MANSION_LUNAR_TABLE_V1: 'true' }, key = 'sukuyo-nature-deep-dive';
  const since = new Date(READING_EDITIONS.find(({ edition }) => edition === LUNAR_MANSION_EDITION).startsAt);
  expect(await editionMansionRule(call('/x', {}), on, key)).toBe('lunar-table-v1');
  expect(await editionMansionRule(call('/x', {}), { NATAL_MANSION_LUNAR_TABLE_V1: '' }, key)).toBe(null);
  rows.ContentEntitlement = [{ unlockedAt: new Date(since.getTime() - 1), createdAt: OLD }];
  expect(await editionMansionRule(call('/x', {}), on, key)).toBe(null);
  rows.ContentEntitlement = [{ unlockedAt: since, createdAt: since }];
  expect(await editionMansionRule(call('/x', {}), on, key)).toBe('lunar-table-v1');
  // 조회가 실패하면 이미 산 사람의 숙을 바꾸지 않는다.
  rows.ContentEntitlement = new Error('db');
  expect(await editionMansionRule(call('/x', {}), on, key)).toBe(null);
});
