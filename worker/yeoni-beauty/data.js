import {
  isYeoniBeautyResult,
  parseYeoniBeautyInput,
  YEONI_BEAUTY_PRODUCT,
} from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { readBoundedText } from '../lib/request-body.js';
import { deriveYeoniBeautyTheme } from './profile.js';
import { generateBeautyResult, isSavedBeautyResult } from './generation.js';

const PRODUCT = YEONI_BEAUTY_PRODUCT;
const ORDER_ID = /^[a-z0-9_-]{1,120}$/i;
const OWNER_ID = /^[a-f0-9]{24}$/;
const POLICY_DATE = /^\d{4}-\d{2}-\d{2}$/;
const PAYMENT_METHODS = ['single_purchase', 'membership_pass', 'moonlight_stone'];

function response(status, data) {
  return { status, data };
}

const failure = (status, code) => response(status, { ok: false, code });
const notFound = () => failure(404, 'NOT_FOUND');

function purchaseSnapshot(receipt, owner, orderId) {
  if (!receipt || receipt.userId !== owner || receipt.orderId !== orderId || receipt.featureKey !== PRODUCT.key
    || !Number.isSafeInteger(receipt.productVersion) || receipt.productVersion < 1
    || !Number.isSafeInteger(receipt.inputVersion) || receipt.inputVersion < 1
    || receipt.state !== 'verified' || receipt.currency !== 'KRW' || !PAYMENT_METHODS.includes(receipt.method)
    || !Number.isSafeInteger(receipt.amount) || receipt.amount < 0
    || (receipt.method === 'single_purchase' && receipt.amount === 0)
    || typeof receipt.ref !== 'string' || !ORDER_ID.test(receipt.ref)
    || typeof receipt.policyVersions?.terms !== 'string' || !POLICY_DATE.test(receipt.policyVersions.terms)
    || typeof receipt.policyVersions?.privacy !== 'string' || !POLICY_DATE.test(receipt.policyVersions.privacy)) return null;
  const { amount, currency, method, productVersion, inputVersion, policyVersions: { terms, privacy } } = receipt;
  return { orderId, featureKey: PRODUCT.key, productVersion, inputVersion, amount, currency, method, policyVersions: { terms, privacy } };
}

// The composition root supplies a planner. There is no implicit delivery fallback.
export function createYeoniBeautyDataService({ store, loadProfile, readReceipt, planner, provider, readTheme = deriveYeoniBeautyTheme, clock = () => new Date() }) {
  async function present(record, userId, orderId) {
    if (!record) return notFound();
    if (record.delivery.state === 'deleted') return response(200, { ok: true, orderId, state: 'deleted' });
    const receipt = await readReceipt(userId, orderId);
    const purchase = purchaseSnapshot(receipt, userId, orderId);
    if (!purchase || purchase.productVersion !== record.purchase.productVersion
      || purchase.inputVersion !== record.purchase.inputVersion || purchase.amount !== record.purchase.amount
      || purchase.currency !== record.purchase.currency || purchase.method !== record.purchase.method
      || receipt.ref !== record.payment.receiptRef) {
      return response(200, { ok: true, orderId, state: 'unavailable' });
    }
    if (record.delivery.state === 'generating') return response(202, { ok: true, orderId, state: 'generating' });
    if (record.delivery.state === 'failed') return response(503, { ok: false, orderId, state: 'failed', code: 'RESULT_UNAVAILABLE' });
    const oldMockResult = record.result?.contentVersion === 'mock-beauty-content-v1'
      && isYeoniBeautyResult(record.result, { theme: record.input?.theme, candidateIds: ['mock-product-label'] });
    if (record.delivery.state !== 'delivered' || !(oldMockResult || isSavedBeautyResult(record.result, {
      ...record.input, plan: record.generation?.plan,
    }))) return response(200, { ok: true, orderId, state: 'unavailable' });
    return response(200, { ok: true, orderId, state: 'delivered', result: record.result });
  }

  return {
    async submit(userId, orderId, body) {
      const input = parseYeoniBeautyInput(body);
      if (!input) return failure(400, 'INVALID_INPUT');
      const existing = await store.read(userId, orderId);
      if (existing) return present(existing, userId, orderId);
      const receipt = await readReceipt(userId, orderId);
      const purchase = purchaseSnapshot(receipt, userId, orderId);
      if (!purchase || purchase.productVersion !== PRODUCT.productVersion || purchase.inputVersion !== PRODUCT.inputVersion) return notFound();
      if (typeof planner !== 'function') return failure(503, 'GENERATION_DISABLED');
      const { profileId, ...preferences } = input;
      const profile = await loadProfile(userId, profileId);
      if (!profile) return failure(404, 'PROFILE_NOT_FOUND');
      const theme = await readTheme(profile);
      if (!theme) return failure(409, 'THEME_PENDING');
      const runId = crypto.randomUUID();
      const record = {
        purchase,
        input: { version: PRODUCT.inputVersion, preferences, theme },
        payment: { stateAtPurchase: receipt.state, receiptRef: receipt.ref },
        generation: { state: 'running', provider, runId, startedAt: clock(), attempts: [] },
        delivery: { state: 'generating' },
        settlement: { historyRef: receipt.ref },
      };
      const reservation = await store.insertOnce(userId, orderId, record);
      if (reservation.generation?.runId !== runId) return present(reservation, userId, orderId);
      const { result, plan, attempts } = await generateBeautyResult({ choices: preferences, theme, planner, clock, mockPreview: provider === 'mock' });
      const finishedAt = clock();
      const finished = result ? {
        generation: { state: 'completed', provider, attempts, plan },
        delivery: { state: 'delivered', deliveredAt: finishedAt },
        result,
      } : {
        generation: { state: 'failed', provider, attempts },
        delivery: { state: 'failed', failedAt: finishedAt },
      };
      const stored = await store.finishGeneration(userId, orderId, runId, finished);
      return present(stored || await store.read(userId, orderId), userId, orderId);
    },
    async read(userId, orderId) {
      return present(await store.read(userId, orderId), userId, orderId);
    },
    async delete(userId, orderId) {
      return await store.deleteContent(userId, orderId, clock())
        ? response(200, { ok: true, orderId, state: 'deleted' }) : notFound();
    },
  };
}

export const YEONI_BEAUTY_PRIVATE_HEADERS = Object.freeze({
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
});

function privateResponse(result) {
  return Response.json(result.data, { status: result.status, headers: YEONI_BEAUTY_PRIVATE_HEADERS });
}

// Identity, operation and submit order ID are provided by the server. The body never sets them.
export async function handleYeoniBeautyDataRequest(request, { service, userId, operation, orderId }) {
  if (request.method !== 'POST') return privateResponse(failure(405, 'METHOD_NOT_ALLOWED'));
  if (new URL(request.url).search) return privateResponse(failure(400, 'INVALID_REQUEST'));
  if (!OWNER_ID.test(userId ?? '')) return privateResponse(failure(401, 'LOGIN_REQUIRED'));
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return privateResponse(failure(415, 'JSON_REQUIRED'));
  }
  let payload;
  try {
    payload = JSON.parse(await readBoundedText(request, 4096));
  } catch (error) {
    return privateResponse(error?.code === 'REQUEST_BODY_TOO_LARGE'
      ? failure(413, 'PAYLOAD_TOO_LARGE') : failure(400, 'INVALID_INPUT'));
  }
  try {
    if (operation === 'submit' && typeof orderId === 'string' && ORDER_ID.test(orderId)) {
      return privateResponse(await service.submit(userId, orderId, payload));
    }
    if (!['read', 'delete'].includes(operation) || !payload || Object.keys(payload).length !== 1
      || !Object.hasOwn(payload, 'orderId') || typeof payload.orderId !== 'string' || !ORDER_ID.test(payload.orderId)) {
      return privateResponse(failure(400, 'INVALID_REQUEST'));
    }
    return privateResponse(await service[operation](userId, payload.orderId));
  } catch {
    return privateResponse(failure(503, 'REQUEST_UNAVAILABLE'));
  }
}
