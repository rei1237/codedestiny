import { createNeoEducationSampleReport } from '../../lib/neo-education/sample.mjs';

// Imported exclusively by scripts/mock-dev-api.mjs. Never import worker authorization or billing here.
// The second order returns a pre-v4 (schemaVersion 3) report so the saved-report layout can be checked next to v4.
export const NEO_EDUCATION_MOCK_ORDER_IDS = Object.freeze([
  'ne-11111111111111111111111111111111', 'ne-22222222222222222222222222222222',
]);
const fakeProfiles = () => [
  { profileId: 'mock-child-star', nickname: '별이 · 모의', personalizationAllowed: true,
    consentReceiptId: 'mock-only-not-a-consent-star', verification: 'mock-only-unverified' },
  { profileId: 'mock-child-moon', nickname: '달이 · 모의', personalizationAllowed: true,
    consentReceiptId: 'mock-only-not-a-consent-moon', verification: 'mock-only-unverified' },
];
const states = ['queued', 'generating', 'validating', 'persisted', 'completed', 'failed', 'cancelled', 'content_deleted'];
export function createNeoEducationMock({ enabled = process.env.CD_MOCK_DEV === '1' && process.env.NODE_ENV !== 'production' } = {}) {
  let profiles = fakeProfiles();
  const orders = new Map(NEO_EDUCATION_MOCK_ORDER_IDS.map((orderId, index) => [orderId, {
    orderId, nickname: profiles[index].nickname, state: 'completed', stage: 'completed', retryAllowed: false,
    createdAt: `2026-11-${28 - index}T09:00:00.000Z`, paymentConfirmed: false,
  }]));
  return function handle(route, body, owner, send) {
    const [method, path] = route.split(' ');
    if (path !== '/api/mock/neo-education' && !path.startsWith('/api/neo-education/')) return false;
    const reply = (status, value) => {
      send(status, { ...value, mock: true, mockOnly: true, personalizationVerified: false,
        notice: '로컬 화면 검수용 허구 데이터입니다. 결제·동의·LLM·운영 저장은 실행하지 않았습니다.' });
      return true;
    };
    if (!enabled) return reply(404, { ok: false, code: 'MOCK_DISABLED' });
    if (!owner) return reply(401, { ok: false, code: 'LOGIN_REQUIRED' });
    if (path === '/api/neo-education/intake/profiles' && method === 'GET') return reply(200, { ok: true, profiles });
    if (method !== 'POST') return reply(405, { ok: false, code: 'METHOD_NOT_ALLOWED' });
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, { ok: false, code: 'INVALID_INPUT' });
    if (path === '/api/mock/neo-education') {
      const row = orders.get(body.orderId || NEO_EDUCATION_MOCK_ORDER_IDS[0]);
      if (!row || !states.includes(body.state) || Object.keys(body).some(key => !['orderId', 'state'].includes(key))) {
        return reply(400, { ok: false, code: 'INVALID_MOCK_SCENARIO' });
      }
      row.state = body.state; row.stage = body.state; row.retryAllowed = body.state === 'failed';
      return reply(200, { ok: true, ...row });
    }
    if (['/api/neo-education/intake/prepare', '/api/neo-education/prepare', '/api/neo-education/fund'].includes(path)) {
      return reply(409, { ok: false, code: 'PRODUCT_SALE_DISABLED' });
    }
    if (path === '/api/neo-education/intake/consent/revoke') {
      const profile = profiles.find(item => item.consentReceiptId === body.receiptId);
      if (!profile || Object.keys(body).length !== 1) return reply(404, { ok: false, code: 'NOT_FOUND' });
      profiles = profiles.map(item => item.profileId === profile.profileId ? { ...item, personalizationAllowed: false, consentReceiptId: '' } : item);
      const row = [...orders.values()].find(item => item.nickname === profile.nickname);
      row.state = 'content_deleted'; row.stage = 'content_deleted'; row.retryAllowed = false;
      return reply(200, { ok: true, state: 'mock-revoked' });
    }
    const operation = path.slice('/api/neo-education/'.length);
    if (['list', 'latest'].includes(operation)) {
      if (Object.keys(body).length) return reply(400, { ok: false, code: 'INVALID_REQUEST' });
      return reply(200, operation === 'list' ? { ok: true, orders: [...orders.values()] }
        : { ok: true, ...orders.get(NEO_EDUCATION_MOCK_ORDER_IDS[0]) });
    }
    if (!['read', 'status', 'retry', 'cancel', 'erase'].includes(operation)) return reply(404, { ok: false, code: 'NOT_FOUND' });
    if (Object.keys(body).length !== 1 || typeof body.orderId !== 'string') return reply(400, { ok: false, code: 'INVALID_REQUEST' });
    const row = orders.get(body.orderId);
    if (!row) return reply(404, { ok: false, code: 'NOT_FOUND' });
    if (operation === 'read') return row.state === 'completed'
      ? reply(200, { ok: true, ...row, result: createNeoEducationSampleReport(row.orderId === NEO_EDUCATION_MOCK_ORDER_IDS[1] ? 3 : undefined) })
      : reply(409, { ok: false, code: 'RESULT_UNAVAILABLE' });
    if (operation === 'retry') {
      if (row.state !== 'failed') return reply(409, { ok: false, code: 'RETRY_UNAVAILABLE' });
      row.state = 'queued'; row.stage = 'queued'; row.retryAllowed = false;
    }
    if (operation === 'cancel') {
      if (row.state === 'completed') return reply(409, { ok: false, code: 'RESULT_ALREADY_AVAILABLE' });
      row.state = 'cancelled'; row.stage = 'cancelled'; row.retryAllowed = false;
    }
    if (operation === 'erase') {
      row.state = 'content_deleted'; row.stage = 'content_deleted'; row.retryAllowed = false;
    }
    return reply(200, { ok: true, ...row });
  };
}
