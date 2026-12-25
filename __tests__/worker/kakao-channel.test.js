/** @jest-environment node */
// 채널 챗봇 안내와 완료 알림 계약: 기본 꺼짐, 스킬은 헤더 값 없이는 거부, 채팅 사용자를 저장하지 않음,
// 인계 코드는 한 번만, 완료 알림은 신청한 주문에 한 통.
import { jest } from '@jest/globals';
import { createHash } from 'node:crypto';
const tables = { handoff: new Map(), notice: new Map() };
const ok = (row, filter) => Object.entries(filter).every(([key, want]) => want && typeof want === 'object'
  ? ('$exists' in want ? (key in row) === want.$exists : '$gt' in want ? new Date(row[key]) > want.$gt : true) : row[key] === want);
const model = rows => ({
  create: jest.fn(async doc => { rows.set(doc._id, { ...doc }); return doc; }),
  findOneAndUpdate: jest.fn((filter, update) => { const row = [...rows.values()].find(item => ok(item, filter)); if (row) Object.assign(row, update.$set); return { lean: async () => row && { ...row } }; }),
  find: jest.fn(filter => { const list = [...rows.values()].filter(item => ok(item, filter)).sort((a, b) => a.createdAt - b.createdAt);
    const chain = { select: () => chain, sort: () => chain, limit: n => { list.length = Math.min(list.length, n); return chain; }, lean: async () => list.map(row => ({ ...row })) };
    return chain; }),
  updateOne: jest.fn(async (filter, update, options) => {
    const row = [...rows.values()].find(item => ok(item, filter));
    if (row) Object.assign(row, update.$set || {}); else if (options?.upsert) rows.set(filter._id, { _id: filter._id, ...update.$setOnInsert });
    return { matchedCount: row ? 1 : 0 };
  }),
});
const Handoff = model(tables.handoff), Notice = model(tables.notice);
const readRecord = jest.fn();
const alimtalk = { ready: false, phone: '' };
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: jest.fn(), withMongoRetry: jest.fn((_env, fn) => fn()) }));
jest.unstable_mockModule('../../worker/lib/models.js', () => ({ User: {} }));
jest.unstable_mockModule('../../worker/lib/kakao-channel-model.js', () => ({ KakaoChannelHandoff: Handoff, KakaoCompletionNotice: Notice }));
jest.unstable_mockModule('../../worker/lib/kakao-delivery-model.js', () => ({ KakaoDeliveryRequest: {} }));
jest.unstable_mockModule('../../worker/lib/record-library.js', () => ({ readRecord }));
jest.unstable_mockModule('../../worker/lib/kakao-alimtalk.js', () => ({ completionNoticeReady: () => alimtalk.ready, noticePhone: async () => alimtalk.phone }));
jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ requireUserFromRequest: jest.fn(async () => ({ userId: 'user-1' })) }));
jest.unstable_mockModule('../../worker/lib/security/index.js', () => ({ enforceSensitiveEndpointSecurity: jest.fn(async () => ({ ok: true })) }));

let lib, route;
beforeAll(async () => {
  lib = await import('../../worker/lib/kakao-channel.js');
  ({ handleKakaoDeliveryRoutes: route } = await import('../../worker/routes/kakao-delivery.js'));
});
beforeEach(() => { tables.handoff.clear(); tables.notice.clear(); jest.clearAllMocks(); alimtalk.ready = false; alimtalk.phone = ''; });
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

test('완료 알림 신청은 꺼져 있으면 받지 않고, 이미 끝난 결과에는 소급 신청을 받지 않는다', async () => {
  expect((await route(post('/completion-notice', { source: 'fusion', id: 'a' }), {})).status).toBe(503);
  // 스위치만 켜고 승인 템플릿이 없으면(준비 안 됨) 받지 않는다.
  expect((await route(post('/completion-notice', { source: 'fusion', id: 'a' }), { KAKAO_COMPLETION_NOTICE: 'true' })).status).toBe(503);
  alimtalk.ready = true;
  readRecord.mockResolvedValue({ record: { status: 'pending' } });
  const noPhone = await route(post('/completion-notice', { source: 'fusion', id: 'a' }), { KAKAO_COMPLETION_NOTICE: 'true' });
  expect([noPhone.status, (await noPhone.json()).code]).toEqual([409, 'NO_PHONE']);
  alimtalk.phone = '01000000000';
  readRecord.mockResolvedValue({ record: { status: 'completed' } });
  expect((await route(post('/completion-notice', { source: 'fusion', id: 'a' }), { KAKAO_COMPLETION_NOTICE: 'true' })).status).toBe(409);
  readRecord.mockResolvedValue(null);
  expect((await route(post('/completion-notice', { source: 'fusion', id: 'a' }), { KAKAO_COMPLETION_NOTICE: 'true' })).status).toBe(404);
  expect(tables.notice.size).toBe(0);
});

test('완료 알림은 신청한 주문에만, 여러 번 불려도 한 통만 나간다', async () => {
  readRecord.mockResolvedValue({ record: { status: 'pending' } });
  const send = jest.fn(async () => true);
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'none' }, { send })).toBe('none');
  await lib.requestCompletionNotice({}, 'user-1', 'fusion', 'a');
  expect(readRecord).toHaveBeenCalledWith('user-1', 'fusion', 'a', {});
  await lib.requestCompletionNotice({}, 'user-1', 'fusion', 'a');
  expect(tables.notice.size).toBe(1);
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'a' }, { send })).toBe('sent');
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'a' }, { send })).toBe('none');
  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith({ userId: 'user-1', source: 'fusion', recordId: 'a' });
});

test('공급자가 없거나 실패하면 보내지 않고 닫으며 다시 보내지 않는다', async () => {
  readRecord.mockResolvedValue({ record: { status: 'pending' } });
  await lib.requestCompletionNotice({}, 'user-1', 'fusion', 'b');
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'b' })).toBe('skipped');
  expect(tables.notice.get('fusion:b').status).toBe('skipped');
  await lib.requestCompletionNotice({}, 'user-1', 'fusion', 'c');
  const send = jest.fn(async () => { throw new Error('down'); });
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'c' }, { send })).toBe('failed');
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'c' }, { send })).toBe('none');
  expect(send).toHaveBeenCalledTimes(1);
});

test('크론 정리는 꺼져 있으면 DB 를 보지 않고, 완성된 결과에만 한 통, 오래된·회수된·사라진 신청은 닫는다', async () => {
  const send = jest.fn(async () => ({ ok: true }));
  expect(await lib.runCompletionNoticeSweep({}, { send })).toEqual({ scanned: 0, outcomes: [] });
  expect(Notice.find).not.toHaveBeenCalled();
  const ON_NOTICE = { KAKAO_COMPLETION_NOTICE: 'true' };
  const now = Date.parse('2026-12-25T00:00:00Z');
  const add = (id, hoursAgo) => tables.notice.set(`fusion:${id}`, { _id: `fusion:${id}`, userId: 'user-1', source: 'fusion', recordId: id, status: 'requested', createdAt: new Date(now - hoursAgo * 3600e3) });
  add('old', 73); add('gone', 3); add('revoked', 2); add('wait', 1); add('done', 0.5);
  readRecord.mockImplementation(async (_u, _s, id) => {
    if (id === 'gone') return null;
    if (id === 'revoked') { const error = new Error('revoked'); error.code = 'RESULT_REVOKED'; throw error; }
    return { record: { status: id === 'wait' ? 'generating' : 'completed' } };
  });
  const first = await lib.runCompletionNoticeSweep(ON_NOTICE, { send, now });
  expect(first.outcomes).toEqual(['expired', 'not_found', 'revoked', 'waiting', 'sent']);
  expect(Object.fromEntries([...tables.notice.values()].map(row => [row.recordId, [row.status, row.reason]]))).toEqual({
    old: ['skipped', 'expired'], gone: ['skipped', 'not_found'], revoked: ['skipped', 'revoked'], wait: ['requested', undefined], done: ['sent', undefined] });
  expect(send).toHaveBeenCalledTimes(1);
  // 다음 주기: 남은 것은 기다리던 한 건뿐이고, 이미 보낸 주문은 다시 보내지 않는다.
  expect((await lib.runCompletionNoticeSweep(ON_NOTICE, { send, now })).outcomes).toEqual(['waiting']);
  expect(send).toHaveBeenCalledTimes(1);
});

test('발송 결과의 이유를 남기고, 번호가 없으면 실패로 닫는다', async () => {
  readRecord.mockResolvedValue({ record: { status: 'pending' } });
  await lib.requestCompletionNotice({}, 'user-1', 'fusion', 'd');
  expect(await lib.dispatchCompletionNotice({}, { source: 'fusion', recordId: 'd' }, { send: async () => ({ ok: false, reason: 'no_phone' }) })).toBe('failed');
  expect(tables.notice.get('fusion:d')).toMatchObject({ status: 'failed', reason: 'no_phone' });
});
