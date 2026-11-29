import { Readable } from 'node:stream';
import { randomBytes, randomUUID } from 'node:crypto';
import { parseYeoniBeautyInput, YEONI_BEAUTY_PRODUCT } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { readBoundedText } from '../../worker/lib/request-body.js';
import { createYeoniBeautyDataService, handleYeoniBeautyDataRequest, YEONI_BEAUTY_PRIVATE_HEADERS } from '../../worker/yeoni-beauty/data.js';
import { deriveYeoniBeautyTheme } from '../../worker/yeoni-beauty/profile.js';
import { ORDER_POLICY_VERSIONS } from '../../worker/payments/policy-versions.js';
import { mockBeautyPlanner } from '../../worker/yeoni-beauty/generation.js';

const MOCK_PATH = '/api/mock/yeoni-beauty';
const SESSION_COOKIE = 'cd_mock_yeoni_beauty';
const profiles = {
  'mock-beauty-ready': {
    birth: { year: 1992, month: 5, day: 17, hour: 12, minute: 30, timeUnknown: false, calType: 'solar' },
    location: { label: '개발용 서울', tz: 'Asia/Seoul', lng: 126.978 },
  },
  'mock-beauty-pending': {
    birth: { year: 1992, month: 5, day: 17, timeUnknown: true, calType: 'solar' },
    location: { label: '개발용 서울', tz: 'Asia/Seoul', lng: 126.978 },
  },
};

function purchase(owner, orderId) {
  return {
    userId: owner, orderId, ref: `mock-${orderId}`,
    featureKey: YEONI_BEAUTY_PRODUCT.key,
    productVersion: YEONI_BEAUTY_PRODUCT.productVersion,
    inputVersion: YEONI_BEAUTY_PRODUCT.inputVersion,
    amount: YEONI_BEAUTY_PRODUCT.priceKRW,
    currency: 'KRW', method: 'single_purchase', state: 'verified',
    policyVersions: ORDER_POLICY_VERSIONS,
  };
}

const flowOperations = new Set(['checkout', 'confirm', 'status', 'latest', 'cancel']);

export function createYeoniBeautyMockHandler() {
  const sessions = new Set();
  const receipts = new Map();
  const orders = new Map();
  const drafts = new Map();
  const latestOrders = new Map();
  const latestDelivered = new Map();
  const key = (owner, order) => `${owner}:${order}`;
  const serviceFor = (onPhase = () => {}, failGeneration = false) => createYeoniBeautyDataService({
    planner: (...args) => {
      onPhase('generating');
      return failGeneration ? '{}' : mockBeautyPlanner(...args);
    },
    provider: 'mock',
    loadProfile: (_owner, profileId) => {
      onPhase('checkingInput');
      return Object.hasOwn(profiles, profileId) ? profiles[profileId] : null;
    },
    readReceipt: (owner, orderId) => receipts.get(key(owner, orderId)),
    store: {
      read: (owner, orderId) => orders.get(key(owner, orderId)),
      insertOnce(owner, orderId, record) {
        const id = key(owner, orderId);
        if (!orders.has(id)) orders.set(id, record);
        return orders.get(id);
      },
      finishGeneration(owner, orderId, runId, changes) {
        const id = key(owner, orderId);
        const record = orders.get(id);
        if (record?.generation.runId !== runId || record.delivery.state !== 'generating') return null;
        if (changes.delivery.state === 'delivered') onPhase('saving');
        const written = { ...record, ...changes };
        orders.set(id, written);
        return written;
      },
      deleteContent(owner, orderId, now) {
        const record = orders.get(key(owner, orderId));
        if (!record) return false;
        if (record.delivery.state !== 'deleted') {
          delete record.input;
          delete record.result;
          delete record.generation.plan;
          record.delivery = { ...record.delivery, state: 'deleted', deletedAt: now };
        }
        return true;
      },
    },
  });

  function setPhase(draft, state) {
    if (draft.state === 'cancelled') return;
    draft.state = state;
    if (draft.phases.at(-1) !== state) draft.phases.push(state);
  }

  async function finishOrder(owner, draft, id) {
    if (draft.state !== 'paymentChecking') return;
    const input = draft.input;
    delete draft.input;
    receipts.set(id, purchase(owner, draft.orderId));
    // The mock confirms its own receipt. No gateway, production DB, or network.
    draft.payment = 'verified';
    try {
      const service = serviceFor(state => setPhase(draft, state), draft.failGeneration);
      const result = await service.submit(owner, draft.orderId, input);
      setPhase(draft, result.data.state === 'delivered' ? 'delivered' : 'failed');
      if (draft.state === 'delivered') latestDelivered.set(owner, draft.orderId);
    } catch {
      setPhase(draft, 'failed');
    }
  }

  const orderView = draft => ({
    ok: true, orderId: draft.orderId, state: draft.state, payment: draft.payment, phases: [...draft.phases],
    amount: YEONI_BEAUTY_PRODUCT.priceKRW, currency: 'KRW', method: 'single_purchase', mock: true,
  });

  async function handleFlow(operation, request, owner, failGeneration) {
    if (request.method !== 'POST') return [405, { ok: false, code: 'METHOD_NOT_ALLOWED' }];
    if (new URL(request.url).search) return [400, { ok: false, code: 'INVALID_REQUEST' }];
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return [415, { ok: false, code: 'JSON_REQUIRED' }];
    }
    let input;
    try { input = JSON.parse(await readBoundedText(request, 4096)); }
    catch { return [400, { ok: false, code: 'INVALID_INPUT' }]; }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return [400, { ok: false, code: 'INVALID_INPUT' }];

    if (operation === 'checkout') {
      const choices = parseYeoniBeautyInput(input);
      if (!choices) return [400, { ok: false, code: 'INVALID_INPUT' }];
      const profile = Object.hasOwn(profiles, choices.profileId) && profiles[choices.profileId];
      if (!profile) return [404, { ok: false, code: 'PROFILE_NOT_FOUND' }];
      if (!deriveYeoniBeautyTheme(profile)) return [409, { ok: false, code: 'THEME_PENDING' }];
      const orderId = randomUUID();
      const draft = { orderId, state: 'review', payment: 'unconfirmed', phases: [], input: choices, failGeneration };
      drafts.set(key(owner, orderId), draft);
      return [201, orderView(draft)];
    }

    if (!owner) return [404, { ok: false, code: 'NOT_FOUND' }];
    const id = operation === 'latest' ? latestDelivered.get(owner) || latestOrders.get(owner) : input.orderId;
    if (operation === 'latest' ? Object.keys(input).length !== 0 :
      Object.keys(input).length !== 1 || typeof id !== 'string' || !/^[a-z0-9_-]{1,120}$/i.test(id)) {
      return [400, { ok: false, code: 'INVALID_REQUEST' }];
    }
    const orderKey = key(owner, id);
    const draft = drafts.get(orderKey);
    if (!draft) return [404, { ok: false, code: 'NOT_FOUND' }];
    if (operation === 'confirm' && draft.state === 'review') {
      setPhase(draft, 'paymentChecking');
      latestOrders.set(owner, draft.orderId);
      setImmediate(() => void finishOrder(owner, draft, orderKey));
      return [202, orderView(draft)];
    }
    if (operation === 'cancel') {
      if (draft.state === 'delivered') return [409, { ok: false, code: 'ALREADY_DELIVERED' }];
      setPhase(draft, 'cancelled');
      if (draft.payment === 'verified') draft.payment = 'restored';
      delete draft.input;
      receipts.delete(orderKey);
      await serviceFor().delete(owner, draft.orderId);
    }
    if (draft.state === 'delivered') {
      const result = await serviceFor().read(owner, draft.orderId);
      return [200, { ...orderView(draft), ...result.data }];
    }
    return [200, orderView(draft)];
  }

  return async function handleMockYeoniBeauty(req, res, url, path) {
    if (path !== MOCK_PATH && !path.startsWith(`${MOCK_PATH}/`)) return false;
    const operation = path === MOCK_PATH ? 'submit' : path.slice(MOCK_PATH.length + 1);
    const headers = { ...YEONI_BEAUTY_PRIVATE_HEADERS, 'Content-Type': 'application/json', 'X-Code-Destiny-Mock': '1' };
    const respond = (status, data) => {
      res.writeHead(status, headers);
      res.end(JSON.stringify(data));
      return true;
    };
    const origin = req.headers.origin;
    if (origin && !/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin)) {
      return respond(403, { ok: false, code: 'INVALID_ORIGIN' });
    }
    if (operation === 'entry' && req.method === 'GET') return respond(200, { ok: true, mock: true });
    const cookie = req.headers.cookie?.match(/(?:^|; )cd_mock_yeoni_beauty=([a-f0-9]{24})(?:;|$)/)?.[1];
    const existingSession = sessions.has(cookie);
    const startsOrder = operation === 'checkout' || operation === 'submit';
    const owner = existingSession ? cookie : startsOrder ? randomBytes(12).toString('hex') : null;
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const request = new Request(url, {
      method: req.method,
      headers: { 'content-type': req.headers['content-type'] || '', 'content-length': req.headers['content-length'] || '' },
      ...(hasBody ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
    });
    const attachSession = () => {
      if (existingSession) return;
      sessions.add(owner);
      headers['Set-Cookie'] = `${SESSION_COOKIE}=${owner}; Path=${MOCK_PATH}; HttpOnly; SameSite=Strict`;
    };
    if (flowOperations.has(operation)) {
      const [status, body] = await handleFlow(operation, request, owner, req.headers['x-mock-scenario'] === 'beauty-generation-failure');
      if (operation === 'checkout' && status === 201) attachSession();
      return respond(status, body);
    }

    // Keep the earlier fixture protocol available for development checks.
    const orderId = operation === 'submit' ? randomUUID() : null;
    if (orderId) receipts.set(key(owner, orderId), purchase(owner, orderId));
    const result = await handleYeoniBeautyDataRequest(request, { service: serviceFor(), userId: owner, operation, orderId });
    const hasOrder = orderId && orders.has(key(owner, orderId));
    if (orderId && !hasOrder) receipts.delete(key(owner, orderId));
    if (hasOrder) attachSession();
    const payload = await result.json();
    if (operation === 'delete' && payload.state === 'deleted' && latestDelivered.get(owner) === payload.orderId) {
      latestDelivered.delete(owner);
    }
    return respond(result.status, payload);
  };
}
