import { Readable } from 'node:stream';
import { randomBytes, randomUUID } from 'node:crypto';
import { YEONI_BEAUTY_PRODUCT } from '../../lib/lifestyle/yeoni-beauty-contract.mjs';
import { createYeoniBeautyDataService, handleYeoniBeautyDataRequest, YEONI_BEAUTY_PRIVATE_HEADERS } from '../../worker/yeoni-beauty/data.js';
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

export function createYeoniBeautyMockHandler() {
  const sessions = new Set();
  const receipts = new Map();
  const orders = new Map();
  const key = (owner, order) => `${owner}:${order}`;
  const service = createYeoniBeautyDataService({
    planner: mockBeautyPlanner,
    provider: 'mock',
    loadProfile: (_owner, profileId) => Object.hasOwn(profiles, profileId) ? profiles[profileId] : null,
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

  return async function handleMockYeoniBeauty(req, res, url, path) {
    if (path !== MOCK_PATH && !path.startsWith(`${MOCK_PATH}/`)) return false;
    const operation = path === MOCK_PATH ? 'submit' : path.slice(MOCK_PATH.length + 1);
    const origin = req.headers.origin;
    if (origin && !/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin)) {
      res.writeHead(403, YEONI_BEAUTY_PRIVATE_HEADERS).end();
      return true;
    }
    const cookie = req.headers.cookie?.match(/(?:^|; )cd_mock_yeoni_beauty=([a-f0-9]{24})(?:;|$)/)?.[1];
    const existingSession = sessions.has(cookie);
    const owner = existingSession ? cookie : operation === 'submit' ? randomBytes(12).toString('hex') : null;
    const orderId = operation === 'submit' ? randomUUID() : null;
    if (orderId) receipts.set(key(owner, orderId), {
      userId: owner,
      orderId,
      ref: `mock-${orderId}`,
      featureKey: YEONI_BEAUTY_PRODUCT.key,
      productVersion: YEONI_BEAUTY_PRODUCT.productVersion,
      inputVersion: YEONI_BEAUTY_PRODUCT.inputVersion,
      amount: YEONI_BEAUTY_PRODUCT.priceKRW,
      currency: 'KRW',
      method: 'single_purchase',
      state: 'verified',
      policyVersions: ORDER_POLICY_VERSIONS,
    });

    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const request = new Request(url, {
      method: req.method,
      headers: { 'content-type': req.headers['content-type'] || '', 'content-length': req.headers['content-length'] || '' },
      ...(hasBody ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
    });
    const result = await handleYeoniBeautyDataRequest(request, { service, userId: owner, operation, orderId });
    const headers = { ...Object.fromEntries(result.headers), 'X-Code-Destiny-Mock': '1' };
    const hasOrder = orderId && orders.has(key(owner, orderId));
    if (orderId && !hasOrder) receipts.delete(key(owner, orderId));
    if (hasOrder && !existingSession) {
      sessions.add(owner);
      headers['Set-Cookie'] = `${SESSION_COOKIE}=${owner}; Path=${MOCK_PATH}; HttpOnly; SameSite=Strict`;
    }
    res.writeHead(result.status, headers);
    res.end(await result.text());
    return true;
  };
}
