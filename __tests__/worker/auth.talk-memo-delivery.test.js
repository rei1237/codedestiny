/**
 * @jest-environment node
 *
 * 카카오톡 '나에게 보내기' 전체 왕복: 시작 → 카카오 동의 → 콜백 → 토큰 교환 → 프로필 → 발송 → 원래 화면.
 * 카카오로 가입하지 않은 계정(연결 없음)이 실제 휴대폰에서 받는 경로를 그대로 따라간다. 카카오 API 만 가짜다.
 * 라이브러리 단독 계약은 kakao-delivery.test.js 가 본다. 여기서는 auth.js 의 인가 경로와 이음새를 본다.
 */
import { jest } from '@jest/globals';

const mockCollectionFindOne = jest.fn();
let linkedKakaoId = '';
const rows = new Map();
const match = (row, filter) => Object.entries(filter).every(([key, want]) => want && typeof want === 'object' && '$gt' in want ? new Date(row[key]) > want.$gt : row[key] === want);
const lean = value => ({ select: () => lean(value), maxTimeMS: () => lean(value), lean: async () => value });
const find = filter => [...rows.values()].find(row => match(row, filter)) || null;
const apply = (row, update) => { Object.assign(row, update.$set || {}); for (const key of Object.keys(update.$unset || {})) delete row[key]; };
const DeliveryModel = {
  create: jest.fn(async doc => { rows.set(doc._id, { ...doc }); return doc; }),
  findOne: jest.fn(filter => lean(find(filter))),
  findOneAndUpdate: jest.fn((filter, update) => { const row = find(filter); if (row) apply(row, update); return lean(row && { ...row }); }),
  updateOne: jest.fn(async (filter, update) => { const row = find(filter); if (row) apply(row, update); return { matchedCount: row ? 1 : 0 }; }),
};
const readRecord = jest.fn();

jest.unstable_mockModule('../../worker/lib/db.js', () => ({
  connectDb: jest.fn(async () => undefined),
  mongoose: { connection: { name: 'test' }, Types: { ObjectId: class { constructor(id) { this.id = String(id || ''); } toString() { return this.id; } static isValid(value) { return /^[a-f0-9]{24}$/.test(String(value || '')); } } } },
  resetMongooseConnection: jest.fn(async () => undefined),
  requestPoolRecovery: jest.fn(async () => undefined),
  resolveMongoDbName: jest.fn(() => 'test'),
  withMongoRetry: jest.fn(async (env, fn) => fn()),
  isTransientMongoError: jest.fn(() => false),
}));
jest.unstable_mockModule('../../worker/lib/password.js', () => ({ hashPassword: jest.fn(async () => 'hashed'), verifyPassword: jest.fn(async () => true), needsPasswordRehash: jest.fn(() => false) }));
jest.unstable_mockModule('../../worker/lib/models.js', () => ({
  IdempotencyKey: {}, RESTORE_CREDENTIAL_CAP: 10,
  AbuseScore: {}, ContentOverride: {}, DailyFortuneSubscription: {}, DestinyBiasCard: {},
  Insight: {}, KarmaDestinyAiConsultation: {}, LifeBookAiConsultation: {}, LlmResponseCache: {},
  LoveSecretAiConsultation: {}, NewYearAiConsultation: {}, PaidExecutionRecord: {}, Payment: {},
  ProfileCard: {}, ServiceExecutionTransaction: {}, SukuyoCompatibilityAiConsultation: {},
  ZiweiAiConsultation: {}, MonthlyCreditLedger: {}, PointHistory: {},
  CONTENT_ENTITLEMENT_SOURCES: {}, CONTENT_ENTITLEMENT_STATUSES: {}, RECENT_CONSUME_REQUEST_ID_CAP: 200,
  RefreshTokenSession: { create: jest.fn(async doc => doc), findOne: jest.fn(() => lean(null)), findOneAndUpdate: jest.fn(() => lean(null)), updateMany: jest.fn(async () => ({})), updateOne: jest.fn(async () => ({})) },
  User: {
    findById: jest.fn(() => lean({ socialAccounts: linkedKakaoId ? { kakao: { id: linkedKakaoId } } : {} })),
    collection: { findOne: mockCollectionFindOne, findOneAndUpdate: jest.fn() },
  },
}));
jest.unstable_mockModule('../../worker/lib/kakao-delivery-model.js', () => ({ KakaoDeliveryRequest: DeliveryModel }));
jest.unstable_mockModule('../../worker/lib/kakao-channel-model.js', () => ({ KakaoChannelHandoff: {}, KakaoCompletionNotice: DeliveryModel }));
jest.unstable_mockModule('../../worker/lib/record-library.js', () => ({ readRecord }));

const ENV = {
  JWT_ACCESS_SECRET: 'test-access-secret', JWT_REFRESH_SECRET: 'test-refresh-secret', AUTH_SECRET: 'test-auth-secret',
  JWT_ISSUER: 'code-destiny-api', JWT_AUDIENCE: 'code-destiny-web',
  KAKAO_OAUTH_CLIENT_ID: 'k', KAKAO_OAUTH_CLIENT_SECRET: 'ks',
  AUTH_FRONTEND_BASE_URL: 'https://code-destiny.com', KAKAO_MEMO_SEND: 'true',
  // 테스트 전용 32바이트 키(운영 값 아님).
  PII_ENC_KEY: Buffer.alloc(32, 7).toString('base64'),
};
const USER_ID = '64f0a1b2c3d4e5f678901234';
const OTHER_ID = '64f0a1b2c3d4e5f678909999';
const CONSENTED_KAKAO = '424242';
const QUESTION = '그 사람에게 먼저 연락해도 될까요?';
let auth, lib, tokens;

const sign = async userId => (await import('../../worker/lib/jwt.js')).signJwt({ userId, email: `${userId}@example.com`, role: 'user' },
  ENV.JWT_ACCESS_SECRET, { expiresIn: '30m', issuer: ENV.JWT_ISSUER, audience: ENV.JWT_AUDIENCE });

beforeAll(async () => {
  auth = await import('../../worker/routes/auth.js');
  lib = await import('../../worker/lib/kakao-delivery.js');
  tokens = { [USER_ID]: await sign(USER_ID), [OTHER_ID]: await sign(OTHER_ID) };
});
beforeEach(() => {
  rows.clear(); jest.clearAllMocks(); linkedKakaoId = '';
  mockCollectionFindOne.mockImplementation(async filter => ({ _id: String(filter?._id || USER_ID), email: 'tester@example.com', role: 'user', status: 'active' }));
  readRecord.mockResolvedValue({ record: { status: 'completed', href: '/records/view/?source=fusion&id=abc', title: '비밀 제목', question: QUESTION }, content: { text: '본문' } });
});

/** 보관함의 "카카오톡으로 받기" → 요청 하나 → 화면이 이동하는 인가 시작 주소. */
async function start({ userId = USER_ID } = {}) {
  const { requestId } = await lib.createKakaoDeliveryRequest(ENV, userId, 'fusion', 'abc');
  const query = `?mode=talk-memo&delivery=${requestId}&next=${encodeURIComponent('/records/')}`;
  const response = await auth.__authTestUtils.handleOAuthStart(new Request(`https://code-destiny.com/api/auth/oauth/kakao/start${query}`,
    { headers: { cookie: `fortune_auth_token=${tokens[userId]}`, authorization: `Bearer ${tokens[userId]}` } }), ENV, 'kakao');
  const binding = (response.headers.get('set-cookie') || '').split(';')[0];
  return { requestId, response, binding, state: response.status === 302 ? new URL(response.headers.get('location')).searchParams.get('state') : '' };
}
function callback({ state, binding }, { userId = USER_ID, query } = {}) {
  const search = query || `code=auth-code-1&state=${encodeURIComponent(state)}`;
  return auth.__authTestUtils.handleOAuthCallback(new Request(`https://code-destiny.com/api/auth/oauth/kakao/callback?${search}`,
    { headers: { cookie: [binding, userId ? `fortune_auth_token=${tokens[userId]}` : ''].filter(Boolean).join('; ') } }), ENV, 'kakao');
}
/** 카카오 쪽: talk_message 만 동의한 사용자라 프로필에는 회원번호만 온다(이메일·닉네임 없음). */
function kakao({ memo = { status: 200, body: { result_code: 0 } } } = {}) {
  global.fetch = jest.fn(async (url, init) => {
    const target = String(url?.url || url);
    if (target.includes('kauth.kakao.com/oauth/token')) return Response.json({ access_token: 'provider-access-token', scope: 'talk_message', expires_in: 21599 });
    if (target.includes('kapi.kakao.com/v2/user/me')) return Response.json({ id: Number(CONSENTED_KAKAO) });
    if (target === lib.KAKAO_MEMO_ENDPOINT) return Response.json(memo.body, { status: memo.status });
    throw new Error(`unexpected fetch: ${target} ${init?.method || ''}`);
  });
  return global.fetch;
}
const memoCalls = fetch => fetch.mock.calls.filter(([url]) => String(url) === lib.KAKAO_MEMO_ENDPOINT);
const outcome = response => new URL(response.headers.get('location')).searchParams.get('kakaoSend');

test('카카오 미연결 계정: 동의 화면은 talk_message 만 묻고, 콜백 한 번에 나와의 채팅으로 한 통이 가며, 링크는 그 계정에서만 열린다', async () => {
  const flow = await start();
  expect(flow.response.status).toBe(302);
  const authorize = new URL(flow.response.headers.get('location'));
  expect(authorize.origin + authorize.pathname).toBe('https://kauth.kakao.com/oauth/authorize');
  expect(authorize.searchParams.get('scope')).toBe('talk_message');
  expect(authorize.searchParams.get('prompt')).toBeNull();

  const fetch = kakao();
  const back = await callback(flow);
  expect(back.status).toBe(302);
  expect(back.headers.get('location')).toBe('https://code-destiny.com/records/?kakaoSend=sent');

  const sent = memoCalls(fetch);
  expect(sent).toHaveLength(1);
  const [, init] = sent[0];
  expect(init.method).toBe('POST');
  expect(init.headers.Authorization).toBe('Bearer provider-access-token');
  const template = JSON.parse(init.body.get('template_object'));
  expect(template).toMatchObject({ object_type: 'text', text: lib.KAKAO_MEMO_TEXT, button_title: lib.KAKAO_MEMO_BUTTON });
  const link = new URL(template.link.web_url);
  expect(link.origin + link.pathname).toBe('https://code-destiny.com/records/open/');
  expect(template.link.mobile_web_url).toBe(template.link.web_url);
  // 잠금 화면 미리보기로 새지 않도록 질문·제목·본문은 싣지 않는다.
  expect(init.body.toString()).not.toContain(encodeURIComponent(QUESTION).slice(0, 12));
  expect(JSON.stringify(template)).not.toMatch(/비밀 제목|본문|그 사람/);

  // 연결도, 카카오 회원번호도, 토큰도 저장하지 않는다.
  const stored = JSON.stringify(rows.get(flow.requestId));
  expect(rows.get(flow.requestId).status).toBe('sent');
  expect(stored).not.toContain(CONSENTED_KAKAO);
  expect(stored).not.toContain('provider-access-token');

  const token = link.searchParams.get('t');
  expect(await lib.resolveKakaoDeliveryLink(ENV, OTHER_ID, token)).toEqual({ code: 'WRONG_ACCOUNT' });
  expect(await lib.resolveKakaoDeliveryLink(ENV, USER_ID, token)).toEqual({ code: 'OK', href: '/records/view/?source=fusion&id=abc' });

  // 같은 콜백이 한 번 더 와도(새로 고침·중복 이동) 두 번째 메시지는 없다. 중복 콜백 방지가 먼저 막는다.
  const again = await callback(flow);
  expect(outcome(again)).not.toBe('sent');
  expect(memoCalls(fetch)).toHaveLength(1);
});

test('동의 화면에서 취소하면 보던 화면으로 cancelled 를 들고 돌아오고 아무것도 보내지 않는다', async () => {
  const flow = await start();
  const fetch = kakao();
  const back = await callback(flow, { query: `error=access_denied&error_description=User%20denied&state=${encodeURIComponent(flow.state)}` });
  expect(back.headers.get('location')).toBe('https://code-destiny.com/records/?kakaoSend=cancelled');
  expect(fetch).not.toHaveBeenCalled();
});

test('메시지 동의가 빠진 토큰(-402)은 declined 로 돌아오고 링크를 남기지 않는다', async () => {
  const flow = await start();
  kakao({ memo: { status: 403, body: { code: -402, msg: 'insufficient scopes' } } });
  expect(outcome(await callback(flow))).toBe('declined');
  expect(rows.get(flow.requestId)).toMatchObject({ status: 'failed', failReason: 'declined' });
  expect(rows.get(flow.requestId).linkHash).toBeUndefined();
});

test('동의하는 사이 다른 계정으로 바뀌었거나 로그아웃했으면 카카오 API 를 부르지 않는다', async () => {
  const flow = await start();
  const fetch = kakao();
  expect(outcome(await callback(flow, { userId: OTHER_ID }))).toBe('account_mismatch');
  expect(outcome(await callback(await start(), { userId: '' }))).toBe('login');
  expect(fetch).not.toHaveBeenCalled();
});

test('카카오가 연결된 계정은 연결된 그 카카오 계정으로 동의했을 때만 보낸다', async () => {
  linkedKakaoId = '777';
  const flow = await start();
  const fetch = kakao();
  expect(outcome(await callback(flow))).toBe('account_mismatch');
  expect(memoCalls(fetch)).toHaveLength(0);
});

test('스위치가 꺼져 있으면 동의 화면으로 보내지 않는다', async () => {
  const { requestId } = await lib.createKakaoDeliveryRequest(ENV, USER_ID, 'fusion', 'abc');
  const response = await auth.__authTestUtils.handleOAuthStart(new Request(`https://code-destiny.com/api/auth/oauth/kakao/start?mode=talk-memo&delivery=${requestId}&next=%2Frecords%2F`,
    { headers: { cookie: `fortune_auth_token=${tokens[USER_ID]}` } }), { ...ENV, KAKAO_MEMO_SEND: 'false' }, 'kakao');
  expect(response.headers.get('location')).toBe('https://code-destiny.com/records/?kakaoSend=disabled');
});

test('완성 알림 신청: 동의 콜백은 메시지를 보내지 않고 토큰을 그 주문 행에 묶어 암호화해 두며, 남의 계정 id 로는 시작되지 않는다', async () => {
  const { createHash } = await import('node:crypto');
  const consentId = 'c'.repeat(32);
  rows.set('fusion:abc', { _id: 'fusion:abc', userId: USER_ID, source: 'fusion', recordId: 'abc', status: 'authorizing', consentId,
    consentExpiresAt: new Date(Date.now() + 600e3), recipientHash: createHash('sha256').update(consentId).digest('hex') });
  const begin = (userId, env = ENV) => auth.__authTestUtils.handleOAuthStart(new Request(`https://code-destiny.com/api/auth/oauth/kakao/start?mode=talk-memo&notice=${consentId}&next=%2Frecords%2F`,
    { headers: { cookie: `fortune_auth_token=${tokens[userId]}` } }), env, 'kakao');
  expect((await begin(OTHER_ID)).headers.get('location')).toBe('https://code-destiny.com/records/?kakaoSend=expired');
  expect((await begin(USER_ID, { ...ENV, KAKAO_COMPLETION_NOTICE: 'false' })).headers.get('location')).toBe('https://code-destiny.com/records/?kakaoSend=disabled');
  const response = await auth.__authTestUtils.handleOAuthStart(new Request(`https://code-destiny.com/api/auth/oauth/kakao/start?mode=talk-memo&notice=${consentId}&next=%2Frecords%2F`,
    { headers: { cookie: `fortune_auth_token=${tokens[USER_ID]}` } }), { ...ENV, KAKAO_COMPLETION_NOTICE: 'true' }, 'kakao');
  const authorize = new URL(response.headers.get('location'));
  expect(authorize.searchParams.get('scope')).toBe('talk_message');
  const flow = { binding: (response.headers.get('set-cookie') || '').split(';')[0], state: authorize.searchParams.get('state') };
  const fetch = kakao();
  const back = await auth.__authTestUtils.handleOAuthCallback(new Request(`https://code-destiny.com/api/auth/oauth/kakao/callback?code=auth-code-1&state=${encodeURIComponent(flow.state)}`,
    { headers: { cookie: `${flow.binding}; fortune_auth_token=${tokens[USER_ID]}` } }), { ...ENV, KAKAO_COMPLETION_NOTICE: 'true' }, 'kakao');
  expect(outcome(back)).toBe('notice_on');
  expect(memoCalls(fetch)).toHaveLength(0);
  const row = rows.get('fusion:abc');
  expect(row.status).toBe('requested');
  expect(row.consentId).toBeUndefined();
  expect(row.tokenCipher).toMatch(/^secret-v1:/);
  expect(row.tokenCipher).not.toContain('provider-access-token');
  const { decryptBoundSecret } = await import('../../worker/lib/pii-crypto.js');
  expect(await decryptBoundSecret(row.tokenCipher, 'kakao-notice-token', 'fusion:abc', ENV)).toBe('provider-access-token');
  await expect(decryptBoundSecret(row.tokenCipher, 'kakao-notice-token', 'fusion:other', ENV)).rejects.toThrow();
  expect(row.tokenExpiresAt.getTime() - Date.now()).toBeLessThanOrEqual(6 * 3600e3 - 5 * 60e3);
});
