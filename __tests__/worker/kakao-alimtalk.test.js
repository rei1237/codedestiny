/** @jest-environment node */
// 상담 완료 알림톡 발송 어댑터 계약: 스위치·승인 템플릿·자격 증명이 모두 있어야 만들어지고,
// 계정 번호로만, 본문 없이 등록 템플릿 번호로, 문자 대체 없이 한 번 요청한다. 실제 대행사는 부르지 않는다.
import { jest } from '@jest/globals';
import { createHmac } from 'node:crypto';
let storedPhone = 'enc-phone';
jest.unstable_mockModule('../../worker/lib/db.js', () => ({ connectDb: jest.fn(), withMongoRetry: jest.fn((_env, fn) => fn()) }));
jest.unstable_mockModule('../../worker/lib/models.js', () => ({ User: { findById: jest.fn(() => ({ select: () => ({ lean: async () => ({ phoneNumber: storedPhone }) }) })) } }));
jest.unstable_mockModule('../../worker/lib/pii-crypto.js', () => ({ decryptPhoneNumber: value => (value === 'enc-phone' ? '01012345678' : '') }));

let lib;
beforeAll(async () => { lib = await import('../../worker/lib/kakao-alimtalk.js'); });
beforeEach(() => { storedPhone = 'enc-phone'; });
const ON = { KAKAO_COMPLETION_NOTICE: 'true', ALIMTALK_SOLAPI_KEY: 'key-1:secret-1' };
const reply = (status, body) => jest.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

test('스위치·자격 증명·승인 템플릿 중 하나라도 없으면 어댑터가 없다(지금 코드 값은 승인 전이라 비어 있다)', () => {
  const template = { ...lib.COMPLETION_ALIMTALK, pfId: 'pf-1', templateId: 'tpl-1' };
  expect(lib.createCompletionAlimtalkSender({ ...ON, KAKAO_COMPLETION_NOTICE: 'false' }, { template })).toBeNull();
  expect(lib.createCompletionAlimtalkSender({ KAKAO_COMPLETION_NOTICE: 'true' }, { template })).toBeNull();
  expect(lib.createCompletionAlimtalkSender({ ...ON, ALIMTALK_SOLAPI_KEY: 'no-colon' }, { template })).toBeNull();
  expect(lib.createCompletionAlimtalkSender(ON, { template: { ...template, templateId: '' } })).toBeNull();
  expect(lib.createCompletionAlimtalkSender(ON)).toBeNull();
  expect(lib.completionNoticeReady(ON)).toBe(false);
  expect(typeof lib.createCompletionAlimtalkSender(ON, { template })).toBe('function');
});

test('템플릿 본문에는 질문·이름·주문번호 자리가 없고 보관함으로만 안내한다', () => {
  const { text, button } = lib.COMPLETION_ALIMTALK;
  expect(text).not.toMatch(/#\{/);
  expect(text.length).toBeLessThanOrEqual(1000);
  expect(button).toMatchObject({ buttonType: 'WL', linkMo: 'https://code-destiny.com/records/', linkPc: 'https://code-destiny.com/records/' });
});

test('계정 번호로 등록 템플릿만 지정해 한 번 요청하고, 접수(2000)만 성공으로 본다', async () => {
  const fetchImpl = reply(200, { statusCode: '2000' });
  const send = lib.createCompletionAlimtalkSender(ON, { fetchImpl, template: { ...lib.COMPLETION_ALIMTALK, pfId: 'pf-1', templateId: 'tpl-1' } });
  expect(await send({ userId: 'user-1', source: 'fusion', recordId: 'a' })).toEqual({ ok: true });
  expect(fetchImpl).toHaveBeenCalledTimes(1);
  const [url, init] = fetchImpl.mock.calls[0];
  expect(url).toBe(lib.ALIMTALK_ENDPOINT);
  expect(JSON.parse(init.body)).toEqual({ message: { to: '01012345678', kakaoOptions: { pfId: 'pf-1', templateId: 'tpl-1', disableSms: true } } });
  // 주문 정보는 요청 어디에도 실리지 않는다.
  expect(init.body).not.toMatch(/fusion|user-1/);
  const auth = init.headers.Authorization.match(/^HMAC-SHA256 apiKey=key-1, date=(\S+), salt=([0-9a-f]{32}), signature=([0-9a-f]{64})$/);
  expect(auth).not.toBeNull();
  expect(auth[3]).toBe(createHmac('sha256', 'secret-1').update(auth[1] + auth[2]).digest('hex'));
  expect(init.headers.Authorization).not.toContain('secret-1');
});

test('번호가 없으면 부르지 않고, 거절·오류 응답은 재시도 없이 실패로 돌려준다', async () => {
  const template = { ...lib.COMPLETION_ALIMTALK, pfId: 'pf-1', templateId: 'tpl-1' };
  storedPhone = '';
  const idle = reply(200, { statusCode: '2000' });
  expect(await lib.createCompletionAlimtalkSender(ON, { fetchImpl: idle, template })({ userId: 'user-1' })).toEqual({ ok: false, reason: 'no_phone' });
  expect(idle).not.toHaveBeenCalled();
  storedPhone = 'enc-phone';
  for (const fetchImpl of [reply(200, { statusCode: '3059' }), reply(500, { statusCode: '2000' }), jest.fn(async () => new Response('oops', { status: 200 }))]) {
    expect(await lib.createCompletionAlimtalkSender(ON, { fetchImpl, template })({ userId: 'user-1' })).toEqual({ ok: false, reason: 'provider_rejected' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  }
});
