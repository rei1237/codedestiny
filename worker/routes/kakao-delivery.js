import { requireUserFromRequest } from '../lib/auth.js';
import { connectDb } from '../lib/db.js';
import { getRoutePath, handleRouteError, json, methodNotAllowed, notFound, readJson } from '../lib/http.js';
import { enforceSensitiveEndpointSecurity } from '../lib/security/index.js';
import { kakaoDeliveryOn } from '../lib/kakao-delivery-flags.js';
import { createKakaoDeliveryRequest, kakaoLinkedId, resolveKakaoDeliveryLink } from '../lib/kakao-delivery.js';

const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' };
const STATUS = { RECORD_NOT_FOUND: 404, RESULT_REVOKED: 403, RESULT_NOT_READY: 409, LINK_UNAVAILABLE: 404, LINK_EXPIRED: 410, WRONG_ACCOUNT: 403 };

export async function handleKakaoDeliveryRoutes(request, env) {
  try {
    const path = getRoutePath(request, '/api/kakao-delivery');
    const auth = await requireUserFromRequest(request, env);
    const memo = kakaoDeliveryOn(env, 'KAKAO_MEMO_SEND');
    if (path === '/status') {
      if (request.method !== 'GET') return methodNotAllowed(['GET']);
      // 꺼져 있으면 DB 도 보지 않는다. 화면은 이 값으로 버튼을 감춘다.
      if (!memo) return json({ ok: true, memo: false, kakaoLinked: false, completionNotice: false }, { headers });
      await connectDb(env);
      return json({ ok: true, memo: true, kakaoLinked: !!(await kakaoLinkedId(env, auth.userId)), completionNotice: kakaoDeliveryOn(env, 'KAKAO_COMPLETION_NOTICE') }, { headers });
    }
    if (path === '/requests') {
      if (request.method !== 'POST') return methodNotAllowed(['POST']);
      const guard = await enforceSensitiveEndpointSecurity({ env, request, userId: auth.userId, endpoint: 'kakao-delivery:request',
        allowedMethods: ['POST'], requireJson: true, maxPayloadBytes: 1024, rateLimit: { limit: 10, windowSeconds: 3600 }, rateLimitKey: `kakao-delivery:${auth.userId}` });
      if (!guard.ok) return guard.response;
      if (!memo) return json({ ok: false, code: 'KAKAO_SEND_DISABLED' }, { status: 503, headers });
      const body = await readJson(request);
      const source = String(body?.source || ''), id = String(body?.id || '');
      if (!source || source.length > 60 || !id || id.length > 240) return json({ ok: false, code: 'INVALID_REQUEST' }, { status: 400, headers });
      await connectDb(env);
      if (!(await kakaoLinkedId(env, auth.userId))) return json({ ok: false, code: 'KAKAO_NOT_LINKED' }, { status: 409, headers });
      const result = await createKakaoDeliveryRequest(env, auth.userId, source, id);
      if (result.code !== 'OK') return json({ ok: false, code: result.code }, { status: STATUS[result.code] || 400, headers });
      return json({ ok: true, requestId: result.requestId }, { status: 201, headers });
    }
    if (path === '/resolve') {
      if (request.method !== 'GET') return methodNotAllowed(['GET']);
      const guard = await enforceSensitiveEndpointSecurity({ env, request, userId: auth.userId, endpoint: 'kakao-delivery:resolve',
        allowedMethods: ['GET'], requireJson: false, rateLimit: { limit: 60, windowSeconds: 600 }, rateLimitKey: `kakao-delivery-open:${auth.userId}` });
      if (!guard.ok) return guard.response;
      await connectDb(env);
      const result = await resolveKakaoDeliveryLink(env, auth.userId, new URL(request.url).searchParams.get('t'));
      if (result.code !== 'OK') return json({ ok: false, code: result.code }, { status: STATUS[result.code] || 404, headers });
      return json({ ok: true, href: result.href }, { headers });
    }
    return notFound();
  } catch (error) { return handleRouteError(error, { request, env, trace: { route: 'kakao-delivery' } }); }
}
