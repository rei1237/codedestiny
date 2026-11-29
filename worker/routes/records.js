import { requireUserFromRequest } from '../lib/auth.js';
import { connectDb, withMongoRetry } from '../lib/db.js';
import { getRoutePath, handleRouteError, json, methodNotAllowed, notFound, readJson } from '../lib/http.js';
import { enforceSensitiveEndpointSecurity } from '../lib/security/index.js';
import { listRecords, readRecord } from '../lib/record-library.js';

export async function handleRecordRoutes(request, env) {
  try {
    const path = getRoutePath(request, '/api/records');
    if (request.method !== 'GET' && !(request.method === 'POST' && path === '/delivery/viewed')) return methodNotAllowed(['GET']);
    const auth = await requireUserFromRequest(request, env);
    await connectDb(env);
    const url = new URL(request.url);
    const headers = { 'Cache-Control': 'private, no-store' };
    if (path === '/delivery/viewed') {
      const guard = await enforceSensitiveEndpointSecurity({ env, request, userId: auth.userId, endpoint: 'records:delivery-viewed',
        allowedMethods: ['POST'], requireJson: true, maxPayloadBytes: 1024, rateLimit: { limit: 60, windowSeconds: 60 }, rateLimitKey: `delivery-viewed:${auth.userId}` });
      if (!guard.ok) return guard.response;
      const body = await readJson(request);
      if (!/^[a-f0-9]{64}$/.test(body?.id || '')) return json({ ok: false }, { status: 400, headers });
      const { GgulDeliveryJob } = await import('../lib/ggul-delivery-model.js');
      await withMongoRetry(env, () => GgulDeliveryJob.updateOne({ _id: body.id, userId: String(auth.userId), status: 'completed' }, { $set: { lastViewedAt: new Date() } }), { retries: 0 });
      return json({ ok: true }, { headers });
    }
    if (path === '/delivery') {
      const { listGgulDeliveryStatuses } = await import('../lib/ggul-delivery-status.js');
      return json({ ok: true, items: await listGgulDeliveryStatuses(env, auth.userId) }, { headers });
    }
    if (path === '/' || path === '') {
      const result = await listRecords(auth.userId, url.searchParams);
      return json(result, { status: result.ok ? 200 : 503, headers });
    }
    if (path === '/detail') {
      const result = await readRecord(auth.userId, url.searchParams.get('source'), url.searchParams.get('id'), env);
      return result ? json({ ok: true, ...result }, { headers }) : notFound();
    }
    return notFound();
  } catch (error) { return handleRouteError(error, { request, env, trace: { route: 'records' } }); }
}
