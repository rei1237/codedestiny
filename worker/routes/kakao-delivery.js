import { requireUserFromRequest } from '../lib/auth.js';
import { connectDb } from '../lib/db.js';
import { getRoutePath, handleRouteError, json, methodNotAllowed, notFound, readJson } from '../lib/http.js';
import { enforceSensitiveEndpointSecurity } from '../lib/security/index.js';
import { kakaoDeliveryOn } from '../lib/kakao-delivery-flags.js';
import { createKakaoDeliveryRequest, kakaoLinkedId, resolveKakaoDeliveryLink } from '../lib/kakao-delivery.js';
import { channelIntent, consumeChannelHandoff, createChannelHandoff, requestCompletionNotice, sameSecret, skillResponse } from '../lib/kakao-channel.js';
import { getEnv } from '../lib/env.js';
import { completionNoticeReady, noticePhone } from '../lib/kakao-alimtalk.js';

const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' };
// 챗봇 스킬 서버. 카카오가 부르므로 로그인 세션이 없다. 스킬 설정에 넣어 둔 헤더 값으로만 받아들인다.
// 채팅 사용자 식별자와 발화는 읽고 버린다. 저장하지도, 회원과 잇지도 않는다.
async function skill(request, env) {
  if (request.method !== 'POST') return methodNotAllowed(['POST']);
  if (!kakaoDeliveryOn(env, 'KAKAO_CHATBOT_SKILL')) return notFound();
  // Never share the channel admin credential with a bot skill or its editors.
  const key = String(env.KAKAO_CHATBOT_SKILL_SECRET || '');
  if (!key) return json({ ok: false, code: 'SKILL_NOT_CONFIGURED' }, { status: 503, headers });
  if (!sameSecret(request.headers.get('Authorization'), `Bearer ${key}`)) return json({ ok: false, code: 'UNAUTHORIZED' }, { status: 401, headers });
  const body = await readJson(request).catch(() => ({}));
  const intent = channelIntent(body?.action?.params?.intent) || channelIntent(body?.userRequest?.utterance);
  const base = getEnv(env, 'SITE_BASE_URL') || 'https://code-destiny.com';
  if (!intent) return json(skillResponse(base, '', ''), { headers });
  await connectDb(env);
  return json(skillResponse(base, intent, await createChannelHandoff(env, intent)), { headers });
}
// 인계 코드 사용. 링크 미리보기가 코드를 써 버리지 않도록 POST 로만 받는다.
async function handoff(request, env) {
  if (request.method !== 'POST') return methodNotAllowed(['POST']);
  if (!kakaoDeliveryOn(env, 'KAKAO_CHATBOT_SKILL')) return notFound();
  const body = await readJson(request).catch(() => ({}));
  await connectDb(env);
  const result = await consumeChannelHandoff(env, body?.code);
  return json(result.code === 'OK' ? { ok: true, href: result.href } : { ok: false, code: result.code }, { status: result.code === 'OK' ? 200 : 404, headers });
}

const STATUS = { KAKAO_SEND_DISABLED: 503, RECORD_NOT_FOUND: 404, RESULT_REVOKED: 403, RESULT_NOT_READY: 409, LINK_UNAVAILABLE: 404, LINK_EXPIRED: 410, WRONG_ACCOUNT: 403 };

export async function handleKakaoDeliveryRoutes(request, env) {
  try {
    const path = getRoutePath(request, '/api/kakao-delivery');
    if (path === '/skill') return await skill(request, env);
    if (path === '/handoff') return await handoff(request, env);
    const auth = await requireUserFromRequest(request, env);
    const memo = kakaoDeliveryOn(env, 'KAKAO_MEMO_SEND');
    if (path === '/status') {
      if (request.method !== 'GET') return methodNotAllowed(['GET']);
      // 꺼져 있으면 DB 도 보지 않는다. 화면은 이 값으로 버튼을 감춘다.
      if (!memo) return json({ ok: true, memo: false, kakaoLinked: false, completionNotice: completionNoticeReady(env) }, { headers });
      await connectDb(env);
      return json({ ok: true, memo: true, kakaoLinked: !!(await kakaoLinkedId(env, auth.userId)), completionNotice: completionNoticeReady(env) }, { headers });
    }
    if (path === '/requests') {
      if (request.method !== 'POST') return methodNotAllowed(['POST']);
      const guard = await enforceSensitiveEndpointSecurity({ env, request, userId: auth.userId, endpoint: 'kakao-delivery:request',
        allowedMethods: ['POST'], requireJson: true, maxPayloadBytes: 1024, rateLimit: { limit: 10, windowSeconds: 3600 }, rateLimitKey: `kakao-delivery:${auth.userId}` });
      if (!guard.ok) return guard.response;
      if (!memo) return json({ ok: false, code: 'KAKAO_SEND_DISABLED' }, { status: 503, headers });
      const body = await readJson(request);
      const { source, id, sendToMe } = body || {};
      if (sendToMe !== true || typeof source !== 'string' || !source || source.length > 60 || typeof id !== 'string' || !id || id.length > 240) return json({ ok: false, code: 'INVALID_REQUEST' }, { status: 400, headers });
      await connectDb(env);
      const result = await createKakaoDeliveryRequest(env, auth.userId, source, id);
      if (result.code !== 'OK') return json({ ok: false, code: result.code }, { status: STATUS[result.code] || 400, headers });
      return json({ ok: true, requestId: result.requestId }, { status: 201, headers });
    }
    if (path === '/completion-notice') {
      if (request.method !== 'POST') return methodNotAllowed(['POST']);
      const guard = await enforceSensitiveEndpointSecurity({ env, request, userId: auth.userId, endpoint: 'kakao-delivery:notice',
        allowedMethods: ['POST'], requireJson: true, maxPayloadBytes: 1024, rateLimit: { limit: 20, windowSeconds: 3600 }, rateLimitKey: `kakao-notice:${auth.userId}` });
      if (!guard.ok) return guard.response;
      // 승인된 알림톡 템플릿과 발송 계약이 없으면 신청도 받지 않는다. 받아 두고 못 보내는 약속을 만들지 않는다.
      if (!completionNoticeReady(env)) return json({ ok: false, code: 'KAKAO_NOTICE_DISABLED' }, { status: 503, headers });
      const body = await readJson(request);
      const source = String(body?.source || ''), id = String(body?.id || '');
      if (!source || source.length > 60 || !id || id.length > 240) return json({ ok: false, code: 'INVALID_REQUEST' }, { status: 400, headers });
      await connectDb(env);
      // 알림톡은 계정 휴대폰 번호로 간다. 번호가 없으면 받아 두고 못 보내는 신청을 만들지 않는다.
      if (!(await noticePhone(env, auth.userId))) return json({ ok: false, code: 'NO_PHONE' }, { status: 409, headers });
      const result = await requestCompletionNotice(env, auth.userId, source, id);
      return json(result.code === 'OK' ? { ok: true } : { ok: false, code: result.code }, { status: result.code === 'OK' ? 201 : result.code === 'ALREADY_DELIVERED' ? 409 : 404, headers });
    }
    if (path === '/resolve') {
      if (request.method !== 'POST') return methodNotAllowed(['POST']);
      const guard = await enforceSensitiveEndpointSecurity({ env, request, userId: auth.userId, endpoint: 'kakao-delivery:resolve',
        allowedMethods: ['POST'], requireJson: true, maxPayloadBytes: 1024, rateLimit: { limit: 60, windowSeconds: 600 }, rateLimitKey: `kakao-delivery-open:${auth.userId}` });
      if (!guard.ok) return guard.response;
      await connectDb(env);
      const { token } = await readJson(request) || {};
      const result = await resolveKakaoDeliveryLink(env, auth.userId, typeof token === 'string' ? token : '');
      if (result.code !== 'OK') return json({ ok: false, code: result.code }, { status: STATUS[result.code] || 404, headers });
      return json({ ok: true, href: result.href }, { headers });
    }
    return notFound();
  } catch (error) { return handleRouteError(error, { request, env, trace: { route: 'kakao-delivery' } }); }
}
