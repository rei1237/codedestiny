/** @jest-environment node */
// 카카오톡 '나에게 보내기' 계약: 본인 명시 요청만, 연결된 카카오 계정만, 요청당 한 통, 링크는 보낸 계정만.
import { jest } from '@jest/globals';
import { createHash } from 'node:crypto';
const rows = new Map();
const match = (row, filter) => Object.entries(filter).every(([key, want]) => want && typeof want === 'object' && '$gt' in want ? new Date(row[key]) > want.$gt : row[key] === want);
const query = value => ({ select: () => query(value), lean: async () => value });
const find = filter => [...rows.values()].find(row => match(row, filter)) || null;
const apply = (row, update) => { Object.assign(row, update.$set || {}); for (const key of Object.keys(update.$unset || {})) delete row[key]; };
const Model = {
  create: jest.fn(async doc => { rows.set(doc._id, { ...doc }); return doc; }),
  findOne: jest.fn(filter => query(find(filter))),
  findOneAndUpdate: jest.fn((filter, update) => { const row = find(filter); if (row) apply(row, update); return query(row && { ...row }); }),
  updateOne: jest.fn(async (filter, update) => { const row = find(filter); if (row) apply(row, update); return { matchedCount: row ? 1 : 0 }; }),
};
const readRecord = jest.fn();
let linkedKakaoId = '777';
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: jest.fn(), withMongoRetry: jest.fn((_env, fn) => fn()) }));
jest.unstable_mockModule('../../worker/lib/models.js', () => ({ User: { findById: jest.fn(() => query({ socialAccounts: { kakao: { id: linkedKakaoId } } })) } }));
jest.unstable_mockModule('../../worker/lib/kakao-delivery-model.js', () => ({ KakaoDeliveryRequest: Model }));
jest.unstable_mockModule('../../worker/lib/record-library.js', () => ({ readRecord }));
jest.unstable_mockModule('../../worker/lib/kakao-channel-model.js', () => ({ KakaoChannelHandoff: {}, KakaoCompletionNotice: {} }));
jest.unstable_mockModule('../../worker/lib/auth.js', () => ({ requireUserFromRequest: jest.fn(async () => ({ userId: 'user-1' })) }));
jest.unstable_mockModule('../../worker/lib/security/index.js', () => ({ enforceSensitiveEndpointSecurity: jest.fn(async () => ({ ok: true })) }));

let lib, handleKakaoDeliveryRoutes, flags;
beforeAll(async () => {
  lib = await import('../../worker/lib/kakao-delivery.js');
  flags = await import('../../worker/lib/kakao-delivery-flags.js');
  ({ handleKakaoDeliveryRoutes } = await import('../../worker/routes/kakao-delivery.js'));
});
const record = (status = 'completed') => ({ record: { status, href: '/records/view/?source=fusion&id=abc', title: '비밀 제목', question: '그 사람에게 연락해도 될까요?' }, content: { text: '본문' } });
const ok = () => jest.fn(async () => new Response('{"result_code":0}', { status: 200 }));
const ON = { KAKAO_MEMO_SEND: 'true' };
beforeEach(() => { rows.clear(); jest.clearAllMocks(); linkedKakaoId = '777'; readRecord.mockResolvedValue(record()); });

test('저장 원문 없이 다시 계산하는 사주 묶음 이용기록은 메시지로 보내지 않는다', async () => {
  expect(await lib.createKakaoDeliveryRequest(ON, 'user-1', 'saju-bundle', 'receipt')).toEqual({ code: 'RESULT_NOT_READY' });
  expect(rows.size).toBe(0);
});
const send = (requestId, extra = {}) => lib.sendKakaoMemoDelivery({ env: ON, userId: 'user-1', requestId, accessToken: 'tok', kakaoId: '777', frontendBase: 'https://code-destiny.com', fetchImpl: ok(), ...extra });

test('본인이 요청한 바로 보내기와 완성 알림만 켜고, 완성 알림은 바로 보내기가 꺼지면 함께 꺼진다', () => {
  expect(flags.KAKAO_DELIVERY_FLAGS.KAKAO_MEMO_SEND).toBe('true');
  expect(flags.KAKAO_DELIVERY_FLAGS.KAKAO_COMPLETION_NOTICE).toBe('true');
  expect(flags.KAKAO_DELIVERY_FLAGS.KAKAO_CHATBOT_SKILL).toBe('false');
  expect(flags.kakaoDeliveryOn({ KAKAO_MEMO_SEND: 'false' }, 'KAKAO_MEMO_SEND')).toBe(false);
  expect(flags.kakaoDeliveryOn({ KAKAO_COMPLETION_NOTICE: 'false' }, 'KAKAO_COMPLETION_NOTICE')).toBe(false);
  expect(flags.kakaoDeliveryOn({ UNKNOWN: 'true' }, 'UNKNOWN')).toBe(false);
});

test('꺼져 있으면 요청을 만들지 않고 화면에는 버튼을 감추라고 알린다', async () => {
  const OFF = { KAKAO_MEMO_SEND: 'false' };
  const status = await (await handleKakaoDeliveryRoutes(new Request('https://code-destiny.com/api/kakao-delivery/status'), OFF)).json();
  expect(status).toEqual({ ok: true, memo: false, kakaoLinked: false, completionNotice: false });
  const response = await handleKakaoDeliveryRoutes(new Request('https://code-destiny.com/api/kakao-delivery/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: 'fusion', id: 'abc' }) }), OFF);
  expect(response.status).toBe(503);
  expect(Model.create).not.toHaveBeenCalled();
});

test('메시지에는 서비스 이름과 버튼, 불투명 링크만 실리고 토큰은 저장되지 않는다', async () => {
  const { requestId } = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc');
  const fetchImpl = ok();
  expect(await send(requestId, { fetchImpl })).toBe('sent');
  const [url, init] = fetchImpl.mock.calls[0];
  expect(url).toBe(lib.KAKAO_MEMO_ENDPOINT);
  const template = JSON.parse(init.body.get('template_object'));
  expect(template).toEqual({ object_type: 'text', text: '꿀꿀운세 · 저장해 둔 결과', button_title: '내 결과 보기', link: { web_url: expect.any(String), mobile_web_url: expect.any(String) } });
  expect(template.link.web_url).toMatch(/^https:\/\/code-destiny\.com\/records\/open\/\?t=[a-f0-9]{96}$/);
  const sent = JSON.stringify(template);
  for (const leak of ['id=abc', 'fusion', '비밀 제목', '연락', 'user-1']) expect(sent).not.toContain(leak);
  const stored = rows.get(requestId);
  expect(stored.status).toBe('sent');
  expect(JSON.stringify(stored)).not.toContain('tok');
  const token = new URL(template.link.web_url).searchParams.get('t');
  expect(stored.linkHash).toBe(createHash('sha256').update(token.slice(32)).digest('hex'));
  expect(await lib.resolveKakaoDeliveryLink(ON, 'user-1', token)).toEqual({ code: 'OK', href: '/records/view/?source=fusion&id=abc' });
  expect(await lib.resolveKakaoDeliveryLink(ON, 'user-2', token)).toEqual({ code: 'WRONG_ACCOUNT' });
  expect(await lib.resolveKakaoDeliveryLink(ON, 'user-1', token.slice(0, 95) + (token.endsWith('0') ? '1' : '0'))).toEqual({ code: 'LINK_UNAVAILABLE' });
  stored.expiresAt = new Date(Date.now() - 1);
  expect(await lib.resolveKakaoDeliveryLink(ON, 'user-1', token)).toEqual({ code: 'LINK_EXPIRED' });
});

test('같은 요청으로 콜백이 두 번 와도 한 통만 보낸다', async () => {
  const { requestId } = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc');
  const fetchImpl = ok();
  expect(await Promise.all([send(requestId, { fetchImpl }), send(requestId, { fetchImpl })])).toEqual(expect.arrayContaining(['sent', 'expired']));
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});

test('동의한 카카오 계정이 연결된 계정과 다르면 보내지 않는다', async () => {
  const { requestId } = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc');
  const fetchImpl = ok();
  expect(await send(requestId, { fetchImpl, kakaoId: '999' })).toBe('account_mismatch');
  expect(fetchImpl).not.toHaveBeenCalled();
  expect(rows.get(requestId).linkHash).toBeUndefined();
});

test('메시지 전송 동의를 거부하면 링크를 남기지 않고 declined 로 끝난다', async () => {
  const { requestId } = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc');
  const fetchImpl = jest.fn(async () => new Response('{"code":-402}', { status: 403 }));
  expect(await send(requestId, { fetchImpl })).toBe('declined');
  expect(rows.get(requestId)).toEqual(expect.objectContaining({ status: 'failed', failReason: 'declined' }));
  expect(rows.get(requestId).linkHash).toBeUndefined();
});

test('남의 결과·없는 결과·환불된 결과·미완성 결과는 요청 자체가 만들어지지 않는다', async () => {
  readRecord.mockResolvedValueOnce(null);
  expect(await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'other')).toEqual({ code: 'RECORD_NOT_FOUND' });
  readRecord.mockRejectedValueOnce(Object.assign(new Error('revoked'), { code: 'RESULT_REVOKED' }));
  expect(await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc')).toEqual({ code: 'RESULT_REVOKED' });
  readRecord.mockResolvedValueOnce(record('partial'));
  expect(await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc')).toEqual({ code: 'RESULT_NOT_READY' });
  expect(Model.create).not.toHaveBeenCalled();
});

test('보낸 뒤 환불된 결과는 링크로도 열리지 않고, 시한이 지난 요청은 보내지 않는다', async () => {
  const { requestId } = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc');
  const fetchImpl = ok();
  await send(requestId, { fetchImpl });
  const token = new URL(JSON.parse(fetchImpl.mock.calls[0][1].body.get('template_object')).link.web_url).searchParams.get('t');
  readRecord.mockRejectedValueOnce(Object.assign(new Error('revoked'), { code: 'RESULT_REVOKED' }));
  expect(await lib.resolveKakaoDeliveryLink(ON, 'user-1', token)).toEqual({ code: 'RESULT_REVOKED' });
  const late = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc');
  rows.get(late.requestId).expiresAt = new Date(Date.now() - 1);
  expect(await send(late.requestId)).toBe('expired');
});

test('카카오로 가입하지 않은 계정은 방금 동의한 카카오 계정으로 받고, 링크는 요청한 계정만 연다', async () => {
  linkedKakaoId = '';
  const response = await handleKakaoDeliveryRoutes(new Request('https://code-destiny.com/api/kakao-delivery/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source: 'fusion', id: 'abc', sendToMe: true }) }), ON);
  expect(response.status).toBe(201);
  const { requestId } = await response.json();
  const fetchImpl = ok();
  expect(await send(requestId, { fetchImpl, kakaoId: '424242' })).toBe('sent');
  expect(fetchImpl).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(rows.get(requestId))).not.toContain('424242');
  const token = new URL(JSON.parse(fetchImpl.mock.calls[0][1].body.get('template_object')).link.web_url).searchParams.get('t');
  expect(await lib.resolveKakaoDeliveryLink(ON, 'user-2', token)).toEqual({ code: 'WRONG_ACCOUNT' });
  expect(await lib.resolveKakaoDeliveryLink(ON, 'user-1', token)).toEqual({ code: 'OK', href: '/records/view/?source=fusion&id=abc' });
});

test('연결 없는 계정이라도 카카오 계정을 확인하지 못했거나 요청 뒤 연결이 생기면 보내지 않는다', async () => {
  linkedKakaoId = '';
  const first = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc');
  const fetchImpl = ok();
  expect(await send(first.requestId, { fetchImpl, kakaoId: '' })).toBe('account_mismatch');
  const second = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc');
  linkedKakaoId = '777';
  expect(await send(second.requestId, { fetchImpl, kakaoId: '777' })).toBe('account_mismatch');
  expect(fetchImpl).not.toHaveBeenCalled();
});

const post = (path, body) => handleKakaoDeliveryRoutes(new Request('https://code-destiny.com/api/kakao-delivery/' + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
}), ON);

test('상태 조회·동의 없는 요청은 발송을 준비하지 않고 명시 요청만 저장한다', async () => {
  const status = await handleKakaoDeliveryRoutes(new Request('https://code-destiny.com/api/kakao-delivery/status'), ON);
  expect(await status.json()).toEqual({ ok: true, memo: true, kakaoLinked: true, completionNotice: true });
  for (const sendToMe of [undefined, false, 'true']) {
    expect((await post('requests', { source: 'fusion', id: 'abc', sendToMe })).status).toBe(400);
  }
  expect(Model.create).not.toHaveBeenCalled();
  const response = await post('requests', { source: 'tea', id: 'abc', sendToMe: true });
  expect(response.status).toBe(201);
  const { requestId } = await response.json();
  expect(await lib.isPendingKakaoDelivery(ON, 'user-2', requestId)).toBe(false);
  expect(await lib.isPendingKakaoDelivery(ON, 'user-1', requestId)).toBe(true);
  const fetchImpl = ok();
  expect(await send(requestId, { env: { KAKAO_MEMO_SEND: 'false' }, fetchImpl })).toBe('disabled');
  linkedKakaoId = '999';
  expect(await send(requestId, { kakaoId: '999', fetchImpl })).toBe('account_mismatch');
  expect(fetchImpl).not.toHaveBeenCalled();
});

test.each([[200, '{}'], [200, '{"result_code":-1}'], [403, '{"code":-5}'], [502, 'offline']])('카카오의 성공 코드 없는 %i 응답을 발송 성공으로 처리하지 않는다 (%s)', async (status, body) => {
  const { requestId } = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'fusion', 'abc');
  const fetchImpl = jest.fn(async () => new Response(body, { status }));
  expect(await send(requestId, { fetchImpl })).toBe('provider_error');
  expect(await send(requestId, { fetchImpl })).toBe('expired');
  expect(fetchImpl).toHaveBeenCalledTimes(1);
  expect(rows.get(requestId).linkHash).toBeUndefined();
});

test('전용 화면까지 이어지는 링크는 POST 본문으로만 확인하고 외부 주소는 거부한다', async () => {
  const href = '/yeongnyangi/result/?id=yn-001&source=library';
  readRecord.mockResolvedValue({ record: { status: 'completed', href } });
  const { requestId } = await lib.createKakaoDeliveryRequest(ON, 'user-1', 'yeongnyangi', 'yn-001');
  const fetchImpl = ok();
  await send(requestId, { fetchImpl });
  const token = new URL(JSON.parse(fetchImpl.mock.calls[0][1].body.get('template_object')).link.web_url).searchParams.get('t');
  const resolved = await post('resolve', { token });
  expect(resolved.headers.get('cache-control')).toMatch(/no-store/);
  expect(await resolved.json()).toEqual({ ok: true, href });
  expect((await handleKakaoDeliveryRoutes(new Request('https://code-destiny.com/api/kakao-delivery/resolve?t=' + token), ON)).status).toBe(405);
  for (const unsafe of ['/\\example.com/', '//example.com/', 'https://example.com/']) {
    readRecord.mockResolvedValueOnce({ record: { status: 'completed', href: unsafe } });
    expect((await post('resolve', { token })).status).toBe(404);
  }
});
