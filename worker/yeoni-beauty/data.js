import {
  buildYeoniBeautyAiInput,
  isYeoniBeautyResult,
  parseYeoniBeautyInput,
  YEONI_BEAUTY_PRODUCT,
} from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { readBoundedText } from '../lib/request-body.js';
import { deriveYeoniBeautyTheme } from './profile.js';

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

const CONTENT_VERSION = 'mock-beauty-content-v1';
const candidate = Object.freeze({
  id: 'mock-product-label',
  reviewedText: '보유 제품의 표시에서 용도와 사용법을 확인해요.',
});

// The local fixture takes only the wire payload, with no provider or network dependency.
function mockReading(wire, theme) {
  return {
    version: PRODUCT.schemaVersion,
    summary: '가지고 있는 제품의 표시를 살펴보고, 오늘 이어갈 관리 순서를 정해 보세요.',
    theme: { ...theme, explanation: '오행은 관리 순서를 떠올리는 문화적 테마로 풀어요.' },
    routine: [{ candidateId: wire.candidates[0].id, guidance: wire.candidates[0].reviewedText }],
    selectionCriteria: ['제품 표시의 용도와 선택한 사용감·향 선호를 확인해요.'],
    precautions: ['제품에 표시된 사용 부위와 사용법을 확인해요.'],
    alternative: { candidateId: candidate.id, guidance: '시간이나 선호를 정하지 않았다면 익숙한 관리 순서 한 가지만 골라요.' },
    contentVersion: CONTENT_VERSION,
  };
}

// Stage 2 exercises the same owner-scoped storage contract with an explicitly mock generator.
// No production route, provider adapter, charge, or refund call is wired here.
export function createYeoniBeautyDataService({ store, loadProfile, readReceipt, readTheme = deriveYeoniBeautyTheme, clock = () => new Date() }) {
  async function present(record, userId, orderId) {
    if (!record) return notFound();
    if (record.delivery.state === 'deleted') return response(200, { ok: true, orderId, state: 'deleted' });
    const receipt = await readReceipt(userId, orderId);
    const purchase = purchaseSnapshot(receipt, userId, orderId);
    if (!purchase || purchase.productVersion !== record.purchase.productVersion
      || purchase.inputVersion !== record.purchase.inputVersion || receipt.ref !== record.payment.receiptRef
      || record.delivery.state !== 'delivered'
      || !isYeoniBeautyResult(record.result, { theme: record.input?.theme, candidateIds: [candidate.id] })) {
      return response(200, { ok: true, orderId, state: 'unavailable' });
    }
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
      const { profileId, ...preferences } = input;
      const profile = await loadProfile(userId, profileId);
      if (!profile) return failure(404, 'PROFILE_NOT_FOUND');
      const theme = await readTheme(profile);
      if (!theme) return failure(409, 'THEME_PENDING');
      const wire = buildYeoniBeautyAiInput(preferences, [candidate], theme);
      const startedAt = clock();
      if (!wire) return failure(503, 'RESULT_UNAVAILABLE');
      const result = mockReading(wire, theme);
      if (!isYeoniBeautyResult(result, { theme, candidateIds: [candidate.id] })) return failure(503, 'RESULT_UNAVAILABLE');
      const finishedAt = clock();
      const record = {
        purchase,
        input: { version: PRODUCT.inputVersion, preferences, theme },
        payment: { stateAtPurchase: receipt.state, receiptRef: receipt.ref },
        generation: { state: 'completed', provider: 'mock', attempts: [{ number: 1, state: 'completed', startedAt, finishedAt }] },
        result,
        delivery: { state: 'delivered', deliveredAt: finishedAt },
        settlement: { historyRef: receipt.ref },
      };
      return present(await store.insertOnce(userId, orderId, record), userId, orderId);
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
