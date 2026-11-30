import { requireUserFromRequest } from '../lib/auth.js';
import { readBoundedText } from '../lib/request-body.js';
import { getRoutePath } from '../lib/http.js';
import { withPaymentDb, createPaymentContext } from '../payments/db.js';
import { classify, PaymentError } from '../payments/errors.js';
import { ORDER_POLICY_VERSIONS } from '../payments/policy-versions.js';
import { NEO_EDUCATION_PRODUCT as PRODUCT, canStartNeoEducationPurchase } from '../../lib/neo-education/product.mjs';
import { neoEducationOrderId, prepareNeoEducationIntent } from './billing.js';
import { createNeoEducationOrderService, fundNeoEducationOrder } from './work.js';

export const NEO_EDUCATION_PRIVATE_HEADERS = Object.freeze({ 'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Vary': 'Cookie, Authorization' });
const response = (status, body) => Response.json(body, { status, headers: NEO_EDUCATION_PRIVATE_HEADERS });
const fail = (status, code) => response(status, { ok: false, code });
const operations = new Set(['status', 'read', 'latest', 'list', 'retry', 'cancel', 'fund', 'prepare', 'erase']);

export async function handleNeoEducationRoutes(request, env, deps = {}) {
  if (request.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED');
  if (new URL(request.url).search) return fail(400, 'INVALID_REQUEST');
  const op = getRoutePath(request, '/api/neo-education').replace(/^\//, '');
  if (!operations.has(op)) return fail(404, 'NOT_FOUND');
  let owner;
  try {
    owner = String((await (deps.authenticate || requireUserFromRequest)(request, env)).userId || '');
    if (!/^[a-f0-9]{24}$/.test(owner)) return fail(401, 'LOGIN_REQUIRED');
  } catch { return fail(401, 'LOGIN_REQUIRED'); }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return fail(415, 'JSON_REQUIRED');
  let body;
  try { body = JSON.parse(await readBoundedText(request, 12288)); }
  catch (error) { return fail(error?.code === 'REQUEST_BODY_TOO_LARGE' ? 413 : 400, 'INVALID_INPUT'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'INVALID_INPUT');
  try {
    if (op === 'prepare') {
      if (!canStartNeoEducationPurchase()) return fail(409, 'PRODUCT_SALE_DISABLED');
      if (Object.keys(body).length !== 2 || !Object.hasOwn(body, 'input') || !Object.hasOwn(body, 'method')) return fail(400, 'INVALID_INPUT');
      const { assertProductSaleNotPaused } = await import('../payments/catalog.js');
      assertProductSaleNotPaused(PRODUCT.key, env);
      const ctx = createPaymentContext({ route: 'neo-education-prepare' });
      const quote = await (deps.withDb || withPaymentDb)(env, ctx,
        db => prepareNeoEducationIntent(db, owner, body.input, body.method, ORDER_POLICY_VERSIONS, deps.now?.() || new Date(), deps));
      return response(201, { ok: true, ...quote });
    }
    if (['latest', 'list'].includes(op) ? Object.keys(body).length !== 0 :
      Object.keys(body).length !== 1 || typeof body.orderId !== 'string' || !neoEducationOrderId.test(body.orderId)) return fail(400, 'INVALID_REQUEST');
    const result = op === 'fund' ? await fundNeoEducationOrder(env, owner, body.orderId, deps)
      : await createNeoEducationOrderService(env, deps)[op](owner, body.orderId);
    return response(result.status, result.data);
  } catch (error) {
    if (error?.code === 'NEO_EDUCATION_CONSENT_REQUIRED') return fail(403, error.code);
    if (error instanceof PaymentError) { const { status, code } = classify(error); return fail(status, code); }
    return fail(503, 'REQUEST_UNAVAILABLE');
  }
}
