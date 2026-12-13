import { requireUserFromRequest } from '../lib/auth.js';
import { json, handleRouteError, methodNotAllowed, notFound } from '../lib/http.js';
import { readBoundedText } from '../lib/request-body.js';
import { createPaymentContext, withPaymentDb } from '../payments/db.js';
import { createNeoEducationPrivacyDependencies } from './privacy-db.js';
import { revokeNeoEducationConsent, neoEducationPrivacyDenied } from './privacy.js';
import { listNeoEducationIntakeProfiles, prepareNeoEducationIntake, saveNeoEducationProfileNickname, serializeNeoEducationPreparation } from './intake.js';
import { requestNeoEducationConsent, readNeoEducationSubjectConsent, decideNeoEducationSubjectConsent } from './consent-issue.js';

// The parent dispatcher owns authentication conventions and CSRF/origin middleware.
// No request field, header, feature flag, or checkbox can issue verified consent evidence here: the legal
// representative's declaration is stored as 'declared'; verification is the card payment or the child's link.
export async function handleNeoEducationIntakeRoutes(request, env, { onRevoked } = {}) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  try {
    const path = new URL(request.url).pathname.replace(/\/$/, '');
    const root = '/api/neo-education/intake';
    if (![`${root}/profiles`, `${root}/prepare`, `${root}/consent`, `${root}/consent/revoke`, `${root}/subject-consent`].includes(path)) return notFound();
    const methods = path.endsWith('/profiles') ? ['GET', 'POST'] : ['POST'];
    if (!methods.includes(request.method)) return methodNotAllowed(methods);
    // The child's own consent link: token only, no account session. The token travels in the body, never the URL.
    if (path.endsWith('/subject-consent')) {
      let body;
      try { body = JSON.parse(await readBoundedText(request, 1024)); } catch { return json({ ok: false, code: 'INVALID_REQUEST' }, { status: 400, headers }); }
      const keys = body && typeof body === 'object' ? Object.keys(body) : [];
      if (!keys.includes('token') || keys.some(key => !['token', 'decision'].includes(key))) return json({ ok: false, code: 'INVALID_REQUEST' }, { status: 400, headers });
      const context = createPaymentContext({ requestId: crypto.randomUUID(), route: 'neo-education-subject-consent' });
      const result = await withPaymentDb(env, context, db => body.decision === undefined
        ? readNeoEducationSubjectConsent({ token: body.token, db })
        : decideNeoEducationSubjectConsent({ token: body.token, decision: body.decision, db }));
      return json(result, { status: result.ok ? 200 : 410, headers });
    }
    const auth = await requireUserFromRequest(request, env);
    let input;
    if (request.method === 'POST') {
      try { input = JSON.parse(await readBoundedText(request, 8192)); }
      catch { return json(neoEducationPrivacyDenied('INTAKE_INVALID'), { status: 400, headers }); }
    }
    const context = createPaymentContext({ requestId: crypto.randomUUID(), route: 'neo-education-intake' });
    const result = await withPaymentDb(env, context, async db => {
      if (request.method === 'GET') return listNeoEducationIntakeProfiles({ userId: auth.userId, dependencies: createNeoEducationPrivacyDependencies(db) });
      if (path.endsWith('/consent')) return requestNeoEducationConsent({ userId: auth.userId, input, db, env });
      if (path.endsWith('/consent/revoke')) {
        if (!input || Object.keys(input).length !== 1) return neoEducationPrivacyDenied('INTAKE_INVALID');
        return revokeNeoEducationConsent({ userId: auth.userId, receiptId: input.receiptId,
          dependencies: createNeoEducationPrivacyDependencies(db, { onRevoked }) });
      }
      return db.transaction(async tx => {
        const dependencies = createNeoEducationPrivacyDependencies(tx);
        if (path.endsWith('/profiles')) return saveNeoEducationProfileNickname({ userId: auth.userId, input, dependencies });
        return serializeNeoEducationPreparation(await prepareNeoEducationIntake({ userId: auth.userId, input, dependencies, allowAwaitingCard: true }));
      });
    });
    return json(result, { status: result.ok ? 200 : 409, headers });
  } catch (error) { return handleRouteError(error, { request, env, trace: { route: 'neo-education-intake' } }); }
}
