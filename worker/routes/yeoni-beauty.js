import { requireUserFromRequest } from '../lib/auth.js';
import { readBoundedText } from '../lib/request-body.js';
import { getRoutePath } from '../lib/http.js';
import { withPaymentDb, createPaymentContext } from '../payments/db.js';
import { classify, PaymentError } from '../payments/errors.js';
import { ORDER_POLICY_VERSIONS } from '../payments/policy-versions.js';
import { YEONI_BEAUTY_PRODUCT as PRODUCT } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_SALE_TERMS } from '../../lib/lifestyle/yeoni-beauty-sale.mjs';
import { beautyOrderId, prepareBeautyIntent } from '../yeoni-beauty/billing.js';
import { createBeautyOrderService, fundBeautyOrder } from '../yeoni-beauty/work.js';
import { YEONI_BEAUTY_PRIVATE_HEADERS } from '../yeoni-beauty/data.js';
import { ProfileCard } from '../lib/models.js';
import { toObjectId } from '../payments/db.js';

const response = (status, body) => Response.json(body, { status, headers: YEONI_BEAUTY_PRIVATE_HEADERS });
const fail = (status, code) => response(status, { ok: false, code });
const operations = new Set(['profiles','status','read','latest','retry','cancel','fund','prepare','erase']);

export async function handleYeoniBeautyRoutes(request, env, deps = {}) {
  if (request.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED');
  if (new URL(request.url).search) return fail(400, 'INVALID_REQUEST');
  const op = getRoutePath(request, '/api/yeoni-beauty').replace(/^\//, '');
  if (!operations.has(op)) return fail(404, 'NOT_FOUND');
  let owner;
  try {
    owner = String((await (deps.authenticate || requireUserFromRequest)(request, env)).userId || '');
    if (!/^[a-f0-9]{24}$/.test(owner)) return fail(401, 'LOGIN_REQUIRED');
  } catch { return fail(401, 'LOGIN_REQUIRED'); }
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return fail(415, 'JSON_REQUIRED');
  let body;
  try { body = JSON.parse(await readBoundedText(request, 4096)); }
  catch (error) { return fail(error?.code === 'REQUEST_BODY_TOO_LARGE' ? 413 : 400, 'INVALID_INPUT'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'INVALID_INPUT');
  try {
    if (op === 'profiles') {
      if (!YEONI_BEAUTY_SALE_TERMS) return fail(409, 'PRODUCT_SALE_DISABLED');
      if (Object.keys(body).length !== 0) return fail(400, 'INVALID_INPUT');
      const ctx = createPaymentContext({ route: 'yeoni-beauty-profiles' });
      const profiles = await (deps.withDb || withPaymentDb)(env, ctx, db => db.find(ProfileCard,
        { userId: toObjectId(owner) }, { projection: { _id: 0, profileId: 1, name: 1 }, sort: { updatedAt: -1 } }));
      return response(200, { ok: true, profiles: profiles.map(({ profileId, name }) => ({ profileId, name })) });
    }
    if (op === 'prepare') {
      if (!YEONI_BEAUTY_SALE_TERMS) return fail(409, 'PRODUCT_SALE_DISABLED');
      if (Object.keys(body).length !== 2 || !Object.hasOwn(body, 'input') || !Object.hasOwn(body, 'method')) return fail(400, 'INVALID_INPUT');
      if (!YEONI_BEAUTY_SALE_TERMS.methods.includes(body.method)) return fail(400, 'INVALID_PAYMENT_METHOD');
      const { assertProductSaleNotPaused } = await import('../payments/catalog.js');
      assertProductSaleNotPaused(PRODUCT.key, env);
      const ctx = createPaymentContext({ route: 'yeoni-beauty-prepare' });
      const quote = await (deps.withDb || withPaymentDb)(env, ctx, db => prepareBeautyIntent(db, owner, body.input, body.method, ORDER_POLICY_VERSIONS));
      return response(201, { ok: true, ...quote });
    }
    if (op === 'latest' ? Object.keys(body).length !== 0 :
      Object.keys(body).length !== 1 || typeof body.orderId !== 'string' || !beautyOrderId.test(body.orderId)) return fail(400, 'INVALID_REQUEST');
    const result = op === 'fund'
      ? await fundBeautyOrder(env, owner, body.orderId, deps)
      : await createBeautyOrderService(env, deps)[op](owner, body.orderId);
    return response(result.status, result.data);
  } catch (error) {
    if (error instanceof PaymentError) {
      const { status, code } = classify(error);
      return fail(status, code);
    }
    return fail(503, 'REQUEST_UNAVAILABLE');
  }
}
