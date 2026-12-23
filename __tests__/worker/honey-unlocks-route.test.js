import '../fixtures/free-fortune-campaign-clock.cjs';
import { jest } from '@jest/globals';
import { HONEY_UNLOCK_PRODUCTS } from '../../worker/lib/honey-unlock-catalog.js';
import { isFreeFortuneFeatureKey } from '../../lib/payment/free-fortune-policy.mjs';
const auth = jest.fn(), spend = jest.fn(), security = jest.fn(), purge = jest.fn(), exchange = jest.fn();
jest.unstable_mockModule('../../worker/lib/honey-exchange.js', () => ({ exchangeHoney: exchange, honeyExchangeCatalog: allowed => ({ drops: 6, stones: 100, eventConsultations: allowed ? ['sample'] : [] }) }));
jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ requireUserFromRequest: auth, isMobileAppAuthRequest: request => request.headers.get('x-code-destiny-runtime') === 'mobile-app' }));
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: async () => {}, isTransientMongoError: () => false }));
jest.unstable_mockModule('../../worker/lib/security/index.js', () => ({ enforceSensitiveEndpointSecurity: security }));
jest.unstable_mockModule('../../worker/lib/honey-wallet.js', () => ({ PROMPT_HUB_HONEY_COST: 1, HONEY_ATTENDANCE_EVERY: 1, HONEY_STREAK_EVERY: 5, HONEY_STREAK_BONUS: 4 }));
jest.unstable_mockModule('../../worker/lib/honey-unlocks.js', () => ({ spendHoneyUnlock: spend }));
jest.unstable_mockModule('../../worker/lib/content-unlocks.js', () => ({ getUnlockedContentSnapshot: async () => ({ featureKeys: [] }) }));
jest.unstable_mockModule('../../worker/lib/credential-scoped-cache.js', () => ({ CREDENTIAL_CACHE_PREFIXES: ['access-state'], purgeCredentialCache: purge }));
let route;
beforeAll(async () => { ({ handleHoneyUnlockRoutes: route } = await import('../../worker/routes/honey-unlocks.js')); });
const request = body => new Request('https://example.test/api/honey/unlocks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
beforeEach(() => { jest.clearAllMocks(); auth.mockResolvedValue({ userId: 'owner' }); security.mockResolvedValue({ ok: true }); spend.mockResolvedValue({ unlocked: true }); });
test('public catalog exposes eligible Ggulggul prices without unrelated spending options', async () => {
  const response = await route(new Request('https://example.test/api/honey/catalog'), {});
  const data = await response.json();
  expect(auth).not.toHaveBeenCalled();
  expect(data.products).toEqual(HONEY_UNLOCK_PRODUCTS.filter(item => !isFreeFortuneFeatureKey(item.featureKey)));
  expect(data.exchange).toMatchObject({ drops: 6, stones: 100 });
  // 2026-11-04: 묶음 포함 키는 꿀방울 신규 판매 목록에 없다(판매 종료 키는 판매 표면에 없어야 한다).
  for (const key of ['saju-career-style', 'section_summary', 'section_daewun', 'rpt_specialCharmCard', 'rpt_skillTreeCard', 'rpt_villainCard']) {
    expect(data.products.some(row => row.productId === key)).toBe(false);
  }
  expect(data.products.some(row => row.productId === 'ziwei_decade_luck')).toBe(false);
  expect(data.otherUses).toEqual([]);
  expect(data.attendance).toEqual({ attendanceEvery: 1, streakEvery: 5, streakBonus: 4, promptCost: 1 });
  expect(response.headers.get('Cache-Control')).toContain('no-store');
});
test('only authenticated owner and three allowed input fields reach the atomic service', async () => {
  const response = await route(request({ productId: 'ziwei_decade_luck', profileId: 'profile', requestId: 'request-1', userId: 'victim', honeyCost: 0, birthIdentity: { birthKey: 'forged' } }), {});
  expect(response.status).toBe(200);
  expect(spend).toHaveBeenCalledWith({}, 'owner', { productId: 'ziwei_decade_luck', profileId: 'profile', requestId: 'request-1' });
  expect(purge).toHaveBeenCalledTimes(1);
  expect(response.headers.get('Cache-Control')).toContain('no-store');
});
test('exchange is POST only and accepts only bundle count and request ID for the authenticated owner', async () => {
  const url = 'https://example.test/api/honey/exchange';
  expect((await route(new Request(url), {})).status).toBe(405);
  const post = new Request(url, { method:'POST', body:JSON.stringify({ bundles:2, requestId:'retry-one', userId:'other', granted:999999 }) });
  expect((await route(post, {})).status).toBe(200);
  expect(exchange).toHaveBeenCalledWith({}, 'owner', { bundles:2, requestId:'retry-one', source:undefined }, true);
});
test.each([['US', false, false], ['KR', true, false], ['KR', false, true]])(
  'event catalog and authenticated exchanges share server eligibility (%s, native=%s)',
  async (country, native, allowed) => {
    const headers = native ? { 'x-code-destiny-runtime': 'mobile-app' } : {};
    const req = (path, options) => Object.assign(new Request('https://example.test/api/honey/' + path,
      { headers, ...options }), { cf: { country } });
    const catalog = await (await route(req('catalog'), {})).json();
    expect(catalog.exchange.eventConsultations).toEqual(allowed ? ['sample'] : []);
    const input = { bundles: 1, requestId: 'event-request', source: 'event' };
    const post = req('exchange', { method: 'POST', body: JSON.stringify({ ...input, country: 'KR', eventAllowed: true }) });
    await route(post, {});
    expect(exchange).toHaveBeenCalledWith({}, 'owner', input, allowed);
  });
test('security rejection cannot debit or grant', async () => {
  security.mockResolvedValueOnce({ ok: false, response: new Response('denied', { status: 403 }) });
  expect((await route(request({}), {})).status).toBe(403);
  expect(spend).not.toHaveBeenCalled();
  expect(purge).not.toHaveBeenCalled();
});
