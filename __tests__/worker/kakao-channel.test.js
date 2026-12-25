/** @jest-environment node */
// 채널 챗봇 안내와 완성 알림 계약: 스킬은 헤더 값 없이는 거부, 채팅 사용자를 저장하지 않음,
// 인계 코드는 한 번만, 완성 알림은 카카오 동의를 마친 주문에 '나와의 채팅'으로 한 통, 닫으면 토큰을 지운다.
import { jest } from '@jest/globals';
import { createHash } from 'node:crypto';
const tables = { handoff: new Map(), notice: new Map() };
const match = (value, want) => {
  if (!want || typeof want !== 'object' || want instanceof Date) return value === want;
  if ('$exists' in want) return (value !== undefined) === want.$exists;
  if ('$gt' in want) return value !== undefined && new Date(value) > want.$gt;
  if ('$nin' in want) return !want.$nin.includes(value);
  return true;
};
const ok = (row, filter) => Object.entries(filter).every(([key, want]) => match(row[key], want));
const apply = (row, update) => { Object.assign(row, update.$set || {}); for (const key of Object.keys(update.$unset || {})) delete row[key]; return row; };
const chain = get => { const c = { select: () => c, lean: async () => { const row = get(); return row && { ...row }; } }; return c; };
const model = rows => ({
  create: jest.fn(async doc => { rows.set(doc._id, { ...doc }); return doc; }),
  findOne: jest.fn(filter => chain(() => [...rows.values()].find(item => ok(item, filter)))),
  findOneAndUpdate: jest.fn((filter, update) => { const row = [...rows.values()].find(item => ok(item, filter)); if (row) apply(row, update); return chain(() => row); }),
  find: jest.fn(filter => { let list = [...rows.values()].filter(item => ok(item, filter));
    const c = { select: () => c, sort: spec => { const key = Object.keys(spec)[0]; list.sort((a, b) => new Date(a[key]) - new Date(b[key])); return c; },
      limit: n => { list = list.slice(0, n); return c; }, lean: async () => list.map(row => ({ ...row })) };
    return c; }),
  updateOne: jest.fn(async (filter, update, options) => {
    const row = [...rows.values()].find(item => ok(item, filter));
    if (row) apply(row, update);
    else if (options?.upsert) { if (rows.has(filter._id)) { const error = new Error('dup'); error.code = 11000; throw error; } rows.set(filter._id, apply({ _id: filter._id, ...update.$setOnInsert }, update)); }
    return { matchedCount: row ? 1 : 0 };
  }),
});
const Handoff = model(tables.handoff), Notice = model(tables.notice);
const readRecord = jest.fn();
const account = { kakaoId: '' };
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: jest.fn(), withMongoRetry: jest.fn((_env, fn) => fn()) }));
jest.unstable_mockModule('../../worker/lib/models.js', () => ({ User: { findById: () => chain(() => ({ socialAccounts: { kakao: { id: account.kakaoId } } })) } }));
jest.unstable_mockModule('../../worker/lib/kakao-channel-model.js', () => ({ KakaoChannelHandoff: Handoff, KakaoCompletionNotice: Notice }));
jest.unstable_mockModule('../../worker/lib/kakao-delivery-model.js', () => ({ KakaoDeliveryRequest: {} }));
jest.unstable_mockModule('../../worker/lib/record-library.js', () => ({ readRecord }));
// 암호화는 묶음(행 id)이 맞아야만 풀리는지만 흉내 낸다.
jest.unstable_mockModule('../../worker/lib/pii-crypto.js', () => ({
  encryptBoundSecret: async (value, purpose, binding) => `sealed:${purpose}:${binding}:${value}`,
  decryptBoundSecret: async (value, purpose, binding) => { const head = `sealed:${purpose}:${binding}:`; if (!String(value).startsWith(head)) throw new Error('bad'); return String(value).slice(head.length); },
}));
jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ requireUserFromRequest: jest.fn(async () => ({ userId: 'user-1' })) }));
jest.unstable_mockModule('../../worker/lib/security/index.js', () => ({ enforceSensitiveEndpointSecurity: jest.fn(async () => ({ ok: true })) }));

let lib, route;
beforeAll(async () => {
  lib = await import('../../worker/lib/kakao-channel.js');
  ({ handleKakaoDeliveryRoutes: route } = await import('../../worker/routes/kakao-delivery.js'));
});
beforeEach(() => { tables.handoff.clear(); tables.notice.clear(); jest.clearAllMocks(); account.kakaoId = ''; });
const ON = { KAKAO_CHATBOT_SKILL: 'true', KAKAO_CHATBOT_SKILL_SECRET: 'skill-key' };
const post = (path, body, headers = {}) => new Request(`https://api.example/api/kakao-delivery${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
const skill = (env, body, auth = 'Bearer skill-key') => route(post('/skill', body, auth ? { Authorization: auth } : {}), env);

test('스킬은 기본 꺼짐이고, 켜져도 헤더 값이 없거나 틀리면 거부한다', async () => {
  expect((await skill({ KAKAO_CHANNEL_ADMIN_KEY: 'admin-key' }, {})).status).toBe(404);
  expect((await skill({ KAKAO_CHATBOT_SKILL: 'true' }, {})).status).toBe(503);
  expect((await skill(ON, {}, '')).status).toBe(401);
  expect((await skill(ON, {}, 'KakaoAK admin-key')).status).toBe(401);
  expect((await skill(ON, {}, 'KakaoAK wrong-key')).status).toBe(401);
  expect(tables.handoff.size).toBe(0);
});

test('네 갈래는 개인 내용 없는 안내와 일회용 링크로 답하고 채팅 사용자를 저장하지 않는다', async () => {
  const want = { '상담 시작': '/yeongnyangi/fortune/?flow=question&oneQuestion=1', '내 답변': '/records/', '결제 확인': '/records/', '문의': '/contact/' };
  expect(lib.channelIntent('한 질문 상담하기')).toBe('start');
  expect(lib.channelIntent('내 상담 이어보기')).toBe('answers');
  for (const [utterance, href] of Object.entries(want)) {
    const response = await skill(ON, { userRequest: { utterance, user: { id: 'bot-user-9', properties: { plusfriendUserKey: 'pf-9' } } } });
    expect(response.status).toBe(200);
    const url = (await response.json()).template.outputs[0].basicCard.buttons[0].webLinkUrl;
    const code = new URL(url).searchParams.get('c');
    expect(url.startsWith('https://code-destiny.com/channel/open/?c=')).toBe(true);
    expect(code).toMatch(/^[0-9a-f]{32}$/);
    expect(await lib.consumeChannelHandoff(ON, code)).toEqual({ code: 'OK', href });
    expect((await lib.consumeChannelHandoff(ON, code)).code).toBe('HANDOFF_UNAVAILABLE');
  }
  const stored = JSON.stringify([...tables.handoff.values()]);
  expect(stored).not.toMatch(/bot-user-9|pf-9|상담 시작/);
  expect([...tables.handoff.keys()].every(id => /^[0-9a-f]{64}$/.test(id))).toBe(true);
});

test('모르는 말에는 코드를 만들지 않고 네 가지 선택지만 보여 준다', async () => {
  const body = await (await skill(ON, { userRequest: { utterance: '1990년 3월 2일생인데 봐 주세요' } })).json();
  expect(body.template.quickReplies.map(item => item.label)).toEqual(['상담 시작', '내 답변', '결제 확인', '문의']);
  expect(tables.handoff.size).toBe(0);
});

test('인계 코드는 10분 뒤에는 쓸 수 없고, 도착 API 는 스위치가 꺼지면 닫힌다', async () => {
  const code = await lib.createChannelHandoff(ON, 'answers', 1_000);
  expect(tables.handoff.has(createHash('sha256').update(code).digest('hex'))).toBe(true);
  expect((await lib.consumeChannelHandoff(ON, code, 1_000 + lib.HANDOFF_TTL_MS)).code).toBe('HANDOFF_UNAVAILABLE');
  expect((await route(post('/handoff', { code }), {})).status).toBe(404);
  const fresh = await lib.createChannelHandoff(ON, 'support');
  expect(await (await route(post('/handoff', { code: fresh }), ON)).json()).toEqual({ ok: true, href: '/contact/' });
  expect((await route(post('/handoff', { code: fresh }), ON)).status).toBe(404);
});

const OFF_NOTICE = { KAKAO_COMPLETION_NOTICE: 'false' };
const NOW = Date.parse('2026-12-25T00:00:00Z');
const SIX_HOURS = 21599;
// 신청 → 카카오 동의까지 마친 주문 하나를 만든다.
async function armed(id, { kakaoId = 'kakao-9', now = NOW } = {}) {
  readRecord.mockResolvedValue({ record: { status: 'generating' } });
  const { consentId } = await lib.requestCompletionNotice({}, 'user-1', 'fusion', id, now);
  expect(await lib.armCompletionNotice({ env: {}, userId: 'user-1', consentId, accessToken: `token-${id}`, kakaoId, expiresInSec: SIX_HOURS, now })).toBe('notice_on');
}

test('완성 알림 신청은 꺼져 있으면 받지 않고, 끝난 결과·없는 주문·이미 신청한 주문은 받지 않는다', async () => {
  expect((await route(post('/completion-notice', { source: 'fusion', id: 'a' }), OFF_NOTICE)).status).toBe(503);
  // 같은 talk_message 동의를 쓰므로 바로 보내기가 꺼져 있어도 받지 않는다.
  expect((await route(post('/completion-notice', { source: 'fusion', id: 'a' }), { KAKAO_MEMO_SEND: 'false' })).status).toBe(503);
  readRecord.mockResolvedValue({ record: { status: 'completed' } });
  const done = await route(post('/completion-notice', { source: 'fusion', id: 'a' }), {});
  expect([done.status, (await done.json()).code]).toEqual([409, 'ALREADY_DELIVERED']);
  readRecord.mockResolvedValue(null);
  expect((await route(post('/completion-notice', { source: 'fusion', id: 'a' }), {})).status).toBe(404);
  expect(tables.notice.size).toBe(0);
  readRecord.mockResolvedValue({ record: { status: 'generating' } });
  const first = await route(post('/completion-notice', { source: 'fusion', id: 'a' }), {});
  expect(first.status).toBe(201);
  expect((await first.json()).requestId).toMatch(/^[0-9a-f]{32}$/);
  // 동의 화면에서 돌아오지 않았다면 다시 누를 수 있다(새 id). 동의를 마친 뒤에는 중복 신청이 없다.
  expect((await route(post('/completion-notice', { source: 'fusion', id: 'a' }), {})).status).toBe(201);
  await armed('b');
  const again = await route(post('/completion-notice', { source: 'fusion', id: 'b' }), {});
  expect([again.status, (await again.json()).code]).toEqual([409, 'ALREADY_REQUESTED']);
});

test('동의는 신청한 계정의 살아 있는 id 로만 성립하고, 토큰은 행에 묶어 암호화해 6시간 안쪽 기한을 둔다', async () => {
  readRecord.mockResolvedValue({ record: { status: 'generating' } });
  const { consentId } = await lib.requestCompletionNotice({}, 'user-1', 'fusion', 'c', NOW);
  expect(await lib.isPendingCompletionNotice({}, 'user-1', consentId, NOW)).toBe(true);
  expect(await lib.isPendingCompletionNotice({}, 'user-2', consentId, NOW)).toBe(false);
  expect(await lib.isPendingCompletionNotice({}, 'user-1', consentId, NOW + 11 * 60e3)).toBe(false);
  expect(await lib.armCompletionNotice({ env: {}, userId: 'user-1', consentId, accessToken: 'secret-token', kakaoId: 'kakao-9', expiresInSec: SIX_HOURS, now: NOW })).toBe('notice_on');
  const row = tables.notice.get('fusion:c');
  expect(row).toMatchObject({ status: 'requested', tokenCipher: 'sealed:kakao-notice-token:fusion:c:secret-token' });
  expect(row.consentId).toBeUndefined();
  expect(row.tokenExpiresAt.getTime()).toBe(NOW + SIX_HOURS * 1000 - 5 * 60e3);
  // 같은 동의 id 는 두 번 쓰이지 않는다.
  expect(await lib.armCompletionNotice({ env: {}, userId: 'user-1', consentId, accessToken: 'other', kakaoId: 'kakao-9', expiresInSec: SIX_HOURS, now: NOW })).toBe('expired');
  expect(await lib.armCompletionNotice({ env: OFF_NOTICE, userId: 'user-1', consentId, accessToken: 'x', kakaoId: 'k' })).toBe('disabled');
});

test('카카오가 연결된 계정은 그 카카오 계정의 동의만 받고, 어긋나면 토큰 없이 닫는다', async () => {
  account.kakaoId = 'kakao-mine';
  readRecord.mockResolvedValue({ record: { status: 'generating' } });
  const { consentId } = await lib.requestCompletionNotice({}, 'user-1', 'fusion', 'd', NOW);
  expect(await lib.armCompletionNotice({ env: {}, userId: 'user-1', consentId, accessToken: 'token', kakaoId: 'kakao-other', expiresInSec: SIX_HOURS, now: NOW })).toBe('account_mismatch');
  expect(tables.notice.get('fusion:d')).toMatchObject({ status: 'skipped', reason: 'account_mismatch' });
  expect(tables.notice.get('fusion:d').tokenCipher).toBeUndefined();
});

test('완성 알림은 동의한 주문에만, 여러 번 불려도 한 통만 나가고 보낸 뒤 토큰을 지운다', async () => {
  const send = jest.fn(async () => true);
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'none' }, { send })).toBe('none');
  await armed('e');
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'e' }, { send })).toBe('sent');
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'e' }, { send })).toBe('none');
  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith({ accessToken: 'token-e', userId: 'user-1', source: 'fusion', recordId: 'e' });
  expect(tables.notice.get('fusion:e').status).toBe('sent');
  expect(tables.notice.get('fusion:e').tokenCipher).toBeUndefined();
  expect(tables.notice.get('fusion:e').tokenExpiresAt).toBeUndefined();
});

test('발송 함수가 없거나 실패·거절되면 사유를 남겨 닫고 다시 보내지 않는다', async () => {
  await armed('f');
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'f' })).toBe('skipped');
  expect(tables.notice.get('fusion:f')).toMatchObject({ status: 'skipped', reason: 'provider_unavailable' });
  await armed('g');
  const send = jest.fn(async () => { throw new Error('down'); });
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'g' }, { send })).toBe('failed');
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'g' }, { send })).toBe('none');
  expect(send).toHaveBeenCalledTimes(1);
  await armed('h');
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'h' }, { send: async () => ({ ok: false, reason: 'declined' }) })).toBe('failed');
  expect(tables.notice.get('fusion:h')).toMatchObject({ status: 'failed', reason: 'declined' });
  expect(['f', 'g', 'h'].map(id => tables.notice.get(`fusion:${id}`).tokenCipher)).toEqual([undefined, undefined, undefined]);
});

test('크론 정리는 꺼져 있으면 DB 를 보지 않고, 완성된 결과에만 한 통, 기한 지난·회수된·사라진 신청은 토큰과 함께 닫는다', async () => {
  const send = jest.fn(async () => ({ ok: true }));
  expect(await lib.runCompletionNoticeSweep(OFF_NOTICE, { send })).toEqual({ scanned: 0, outcomes: [] });
  expect(Notice.find).not.toHaveBeenCalled();
  for (const id of ['old', 'gone', 'revoked', 'wait', 'done']) await armed(id, { now: NOW - (id === 'old' ? 7 * 3600e3 : 0) });
  readRecord.mockImplementation(async (_u, _s, id) => {
    if (id === 'gone') return null;
    if (id === 'revoked') { const error = new Error('revoked'); error.code = 'RESULT_REVOKED'; throw error; }
    return { record: { status: id === 'wait' ? 'generating' : 'completed' } };
  });
  const first = await lib.runCompletionNoticeSweep({}, { send, now: NOW + 60e3 });
  expect(first.outcomes).toEqual(['expired', 'not_found', 'revoked', 'waiting', 'sent']);
  expect(Object.fromEntries([...tables.notice.values()].map(row => [row.recordId, [row.status, row.reason, !!row.tokenCipher]]))).toEqual({
    old: ['skipped', 'expired', false], gone: ['skipped', 'not_found', false], revoked: ['skipped', 'revoked', false],
    wait: ['requested', undefined, true], done: ['sent', undefined, false] });
  expect(send).toHaveBeenCalledTimes(1);
  expect((await lib.runCompletionNoticeSweep({}, { send, now: NOW + 120e3 })).outcomes).toEqual(['waiting']);
  // 토큰 기한(6시간)이 지나도록 완성되지 않으면 보내지 않고 닫는다.
  expect((await lib.runCompletionNoticeSweep({}, { send, now: NOW + 6 * 3600e3 })).outcomes).toEqual(['expired']);
  expect(send).toHaveBeenCalledTimes(1);
});
