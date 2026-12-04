import '../fixtures/free-fortune-campaign-clock.cjs';
import { jest } from '@jest/globals';
import { createHttpError } from '../../worker/lib/http.js';

const findUnlock = jest.fn(), findProfile = jest.fn(), findResult = jest.fn(), saveArchive = jest.fn();
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: async () => {}, withMongoRetry: async (_env, run) => run() }));
jest.unstable_mockModule('../../worker/lib/models.js', () => ({ ProfileCard: { findOne: query => ({ lean: () => findProfile(query) }) }, ServiceExecutionTransaction: { findOne: query => ({ lean: () => findResult(query) }) } }));
jest.unstable_mockModule('../../worker/lib/content-unlocks.js', () => ({ findActivePaidContentUnlock: findUnlock }));
jest.unstable_mockModule('../../worker/lib/paid-result-archive.js', () => ({ upsertPaidResultArchive: saveArchive }));
jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ requireUserFromRequest: async request => {
  if (request.headers.get('Authorization') !== 'Bearer owner') throw createHttpError(401, '로그인이 필요해요.', { code: 'UNAUTHORIZED' });
  return { userId: 'owner' };
} }));
jest.unstable_mockModule('../../worker/lib/security/index.js', () => ({ enforceSensitiveEndpointSecurity: async () => ({ ok: true }) }));
let readCareerStyle, careerCardInput, handleCareerStyle;
beforeAll(async () => {
  ({ readCareerStyle, careerCardInput } = await import('../../worker/lib/career-style-access.js'));
  ({ handleCareerStyle } = await import('../../worker/routes/career-style.js'));
});
const card = { profileId: 'one', name: 'private', gender: 'F', birth: { year: 2000, month: 3, day: 15, hour: 12, minute: 30, calType: 'solar' } };
function fixture() {
  const results = new Map(); let owned = true;
  const store = {
    findProfile: async ({ userId, profileId }) => userId === 'owner' && ['one', 'same-birth'].includes(profileId) ? structuredClone(card) : null,
    findUnlock: jest.fn(async () => owned ? { _id: 'entitlement', source: 'PAID', birthKey: 'birth' } : null),
    findResult: async ({ userId, executionKey }) => results.get(`${userId}:${executionKey}`),
    saveResult: jest.fn(async input => {
      const key = `${input.userId}:${input.executionKey}`;
      if (!results.has(key)) results.set(key, { metadata: { careerReport: input.report } });
      return results.get(key);
    }),
  };
  return { store, results, own: value => { owned = value; }, run: (input = {}) => readCareerStyle({ userId: 'owner', profileId: 'one', ...input }, store) };
}

test('Public career uses owned birth and does not create paid archives or entitlement evidence', async () => {
 const f=fixture();f.own(false);
 const result=await f.run({unlocked:true,priceKRW:1,birth:{year:1900},freeViewed:true});
 expect(result).toMatchObject({unlocked:true,priceKRW:0,accessSource:'public',saved:false});
 expect(result.report.sections).toHaveLength(8);
 expect(f.store.saveResult).not.toHaveBeenCalled();expect(f.results.size).toBe(0);
 const status=await f.run({statusOnly:true});expect(status).toMatchObject({unlocked:true,priceKRW:0,accessSource:'public'});
 expect(status.honeyCost).toBeUndefined();expect(status.report).toBeUndefined();
 expect(result.transactionId).toBeUndefined();expect(result.accessGrant).toBeUndefined();
});

test.each([{ userId: 'other' }, { profileId: 'foreign' }, { profileId: 'birth:forged' }, { profileId: '' }])('소유하지 않은 프로필과 합성 신원을 거부한다: %j', async change => {
  const f = fixture(); await expect(f.run(change)).rejects.toMatchObject({ status: expect.any(Number) });
  expect(f.store.findUnlock).not.toHaveBeenCalled(); expect(f.results.size).toBe(0);
});
test('Existing paid originals keep owner and active entitlement protection after public launch', async () => {
 const f=fixture(),first=await f.run();
 expect(first.report.sections).toHaveLength(8);
 const lookup=jest.spyOn(f.store,'findResult');await f.run();
 const args=lookup.mock.calls[0][0];
 f.results.set(`owner:${args.executionKey}`,{metadata:{careerReport:first.report}});
 f.store.buildReport=()=>{throw Error('must not regenerate archived original');};
 const relogged=await readCareerStyle({userId:'owner',profileId:'same-birth'},f.store);
 expect(relogged.report).toEqual(first.report);expect(relogged.saved).toBe(true);
 expect(f.store.saveResult).not.toHaveBeenCalled();
 f.own(false);lookup.mockClear();
 await expect(f.run()).rejects.toMatchObject({status:400,payload:{code:'INVALID_BIRTH_INPUT'}});
 expect(lookup).not.toHaveBeenCalled();
 delete f.store.buildReport;expect((await f.run()).saved).toBe(false);expect(f.results.size).toBe(1);
});

test('마감 뒤 무료 열람만 한 프로필은 권리가 없고, 기존 구매자의 원문은 재생성하지 않는다', async () => {
  const f = fixture();
  f.own(false);
  expect((await f.run()).saved).toBe(false);
  jest.setSystemTime(new Date('2027-02-13T00:00:00+09:00'));
  const { getBillingFeaturePricing } = await import('../../worker/lib/billing-feature-registry.js');
  const bundleFeatureKey = 'saju_lifetime_bundle';
  const priceKRW = getBillingFeaturePricing({ featureKey: bundleFeatureKey }).pricing.amountKRW;
  const offer = { unlocked:false, featureKey:'saju-career-style', bundleFeatureKey, priceKRW };
  expect(await f.run({statusOnly:true})).toMatchObject(offer);
  await expect(f.run({ freeViewed: true, unlocked: true, now: '2027-02-12' })).rejects.toMatchObject({ status: 402, payload:offer });
  expect(f.store.saveResult).not.toHaveBeenCalled();
  f.own(true);
  const original = { sections: [{ title: '보관된 원문' }] };
  f.store.findResult = jest.fn(async () => ({ metadata: { careerReport: original } }));
  f.store.buildReport = jest.fn(() => { throw Error('기존 결과를 재생성했다'); });
  expect(await f.run()).toMatchObject({ unlocked: true, saved: true, report: original });
  expect(f.store.buildReport).not.toHaveBeenCalled();
  expect(f.store.saveResult).not.toHaveBeenCalled();
});

test('Concurrent public reads remain deterministic and never require paid archive storage', async () => {
 const f=fixture();f.store.saveResult.mockRejectedValue(Error('must not write'));
 const rows=await Promise.all([f.run(),f.run()]);
 expect(f.results.size).toBe(0);expect(rows[0].report).toEqual(rows[1].report);
 expect(f.store.saveResult).not.toHaveBeenCalled();
});

test('서버 카드의 음력 윤달·자정·출생지·시간 미상은 계산 입력에 보존된다', () => {
  const input = careerCardInput({ ...card, birth: { ...card.birth, calType: 'lunar_leap', hour: 0, minute: 0 }, location: { tz: 'America/New_York', lng: -74.006, lat: 40.7128 } });
  expect(input).toMatchObject({ calendarType: 'lunar_leap', birthTime: '00:00', birthPlace: { timezone: 'America/New_York', longitude: -74.006 } });
  expect(careerCardInput({ ...card, birth: { ...card.birth, timeUnknown: true } }).birthTimeUnknown).toBe(true);
});

test('HTTP 직접 호출은 인증·저장 프로필·서버 권리가 필요하며 서버 입력만 계산하고 원문을 보관한다', async () => {
  const f = fixture(); findProfile.mockImplementation(f.store.findProfile); findUnlock.mockImplementation(f.store.findUnlock); findResult.mockImplementation(f.store.findResult);
  saveArchive.mockImplementation(async (_env, input) => f.store.saveResult({ ...input, report: input.metadata.careerReport }));
  const req = (body, auth = true) => new Request('https://example.test/api/saju/career-style', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer owner' } : {}) }, body: JSON.stringify(body) });
  const anonymous = await handleCareerStyle(req({ profileId: 'one' }, false), {});
  expect(anonymous.status).toBe(401);
  f.own(false);
  const locked = await handleCareerStyle(req({ profileId: 'one', userId: 'victim', unlocked: true, freeViewed: true }), {});
  expect(locked.status).toBe(200); expect(await locked.json()).toMatchObject({accessSource:'public',saved:false,priceKRW:0});
  expect(findProfile).toHaveBeenCalledWith({userId:'owner',profileId:'one'});
  const foreign=await handleCareerStyle(req({profileId:'foreign'}),{});expect(foreign.status).toBeGreaterThanOrEqual(400);
  f.own(true);
  findUnlock.mockRejectedValueOnce(Object.assign(new Error('network error'),{name:'MongoNetworkError'}));
  const unavailable=await handleCareerStyle(req({profileId:'one'}),{});
  expect(unavailable.status).toBe(503);expect((await unavailable.json()).report).toBeUndefined();
  const response = await handleCareerStyle(req({ profileId: 'one', birth: { year: 1900 }, priceKRW: 0 }), {});
  expect(response.status).toBe(200); expect(response.headers.get('Cache-Control')).toContain('no-store');
  const data = await response.json(); expect(data.report.analysis.natal).toEqual((await f.run()).report.analysis.natal);
  expect(saveArchive).not.toHaveBeenCalled(); expect(f.store.saveResult).not.toHaveBeenCalled();
});

test('말투 선택은 렌더 매개변수일 뿐 권리·가격을 바꾸지 않고 낯선 값은 연이로 돌아간다', async () => {
  const f = fixture(); f.own(false); findProfile.mockImplementation(f.store.findProfile); findUnlock.mockImplementation(f.store.findUnlock); findResult.mockImplementation(f.store.findResult);
  const req = body => new Request('https://example.test/api/saju/career-style', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify({ profileId: 'one', ...body }) });
  const neo = await (await handleCareerStyle(req({ mode: 'neo' }), {})).json();
  const pig = await (await handleCareerStyle(req({ mode: 'admin' }), {})).json();
  expect(neo).toMatchObject({ accessSource: 'public', priceKRW: 0, saved: false }); expect(pig).toMatchObject({ accessSource: 'public', priceKRW: 0, saved: false });
  expect(neo.report.mode).toBe('neo'); expect(pig.report.mode).toBe('pig');
  expect(neo.report.analysis.natal).toEqual(pig.report.analysis.natal);
  expect(neo.report.sections.map(s => s.title)).toEqual(pig.report.sections.map(s => s.title));
});
