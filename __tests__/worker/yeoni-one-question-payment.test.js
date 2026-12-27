/**
 * @jest-environment node
 *
 * 연이 한 질문 상담(fc-<id>)의 결제 계약: 카드로만 열리고, 상담 하나에 결제할 수 있는 주문은 언제나 하나다.
 * 등록소의 판매 스위치는 꺼져 있을 수 있으므로(전환 전, 급히 멈춘 뒤) 이 파일에서만 연 상태로 바꿔 시험한다.
 */
import { jest } from '@jest/globals';
import { makeFakePaymentDb, matches, applyUpdate } from '../fixtures/fake-payment-db.mjs';
import { testCard } from '../fixtures/profile-card-model.mjs';

const userId = '64b000000000000000000001', other = '64b000000000000000000002';
const id = 'a'.repeat(64), requestId = 'fc-' + id;
const ENV = { JWT_ACCESS_SECRET: 'test-access-secret-value-0123456789', PORTONE_STORE_ID: 'store-test-1', PORTONE_CHANNEL_KEY: 'channel-test-1',
  PORTONE_API_SECRET: 'portone-secret-test', GEMINIF_API_KEY: 'fixture-no-call', LLM_DRY_RUN: 'false' };
const STAGING = { ...ENV, APP_ENV: 'staging', PAYMENT_TEST_AMOUNT_KRW: '1000' };
const PLANS = [['core', 3000], ['flow', 5000], ['deep', 10000]];
const keyOf = plan => 'fortune-chat-one-question-' + plan;

let createPayableOrder, markOrderPaid, markOrderFailed, resolveProduct, reconcileFortuneCheckout, advanceFortunePaymentGeneration;
let handlePaymentsContext, YeongnyangiRequest, signAuthToken;
beforeAll(async () => {
  const registry = await import('../../worker/lib/billing-feature-registry.js');
  jest.unstable_mockModule('../../worker/lib/billing-feature-registry.js', () => ({ ...registry,
    assertFeatureEnabled: (pricing, env) => String(pricing?.featureKey || '').startsWith('fortune-chat-one-question-') ? { ok: true } : registry.assertFeatureEnabled(pricing, env) }));
  ({ createPayableOrder, markOrderPaid, markOrderFailed } = await import('../../worker/payments/orders.js'));
  ({ resolveProduct } = await import('../../worker/payments/catalog.js'));
  ({ reconcileFortuneCheckout, advanceFortunePaymentGeneration } = await import('../../worker/yeongnyangi/payment-intent.js'));
  ({ handlePaymentsContext } = await import('../../worker/payments/index.js'));
  ({ YeongnyangiRequest } = await import('../../worker/lib/yeongnyangi-models.js'));
  ({ signAuthToken } = await import('../../worker/lib/auth.js'));
});

// 워커는 요청의 env 를 비어 있는 process.env 에 채운다(worker/lib/env.js). 스테이징 값이 다음 테스트로 새지 않게 되돌린다.
const initialEnv = { ...process.env };
afterEach(() => {
  for (const key of Object.keys(process.env)) if (!(key in initialEnv)) delete process.env[key];
});

function setup(plan = 'core', overrides = {}) {
  const db = makeFakePaymentDb({ profileCards: [testCard('shared-profile', { userId })] }), read = db.findOne, write = db.findOneAndUpdate;
  const product = resolveProduct({ featureKey: keyOf(plan) });
  const chat = { _id: id, userId, persona: 'yeoni', profileId: 'shared-profile', featureKey: product.featureKey, amountKRW: product.priceKRW,
    state: 'CREATED', paymentId: null, accessMethod: null, paymentClaimOrderId: '', paymentGeneration: 0, ...overrides };
  const user = { _id: userId, points: 0, destinyProfilesCurrentId: 'shared-profile' };
  db.rows.push(user);
  db.findOne = async (Model, filter, options) => Model === YeongnyangiRequest ? (matches(chat, filter) ? { ...chat } : null) : read(Model, filter, options);
  db.findOneAndUpdate = async (Model, filter, update, options) => {
    if (Model !== YeongnyangiRequest) return write(Model, filter, update, options);
    if (!matches(chat, filter)) return null;
    applyUpdate(chat, update);
    return { ...chat };
  };
  const orders = () => db.rows.filter(row => row.merchantUid);
  const input = { userId, requestId, product, env: ENV };
  const reconcile = (fetchPayment, confirmPaid) => reconcileFortuneCheckout({ ...input, withDb: fn => fn(db), fetchPayment, confirmPaid });
  return { db, chat, user, product, orders, input, reconcile };
}
async function post(db, path, body, env = ENV, account = userId, pgDeps) {
  const token = await signAuthToken({ _id: account, email: 't@e.st', role: 'user', name: 't' }, ENV);
  const response = await handlePaymentsContext(new Request('https://code-destiny.com/api/payments' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body),
  }), env, { prefix: '/api/payments', ...(path === '/prepare' ? { legacyEnvelope: 'prepare' } : {}), withDb: (_env, _ctx, fn) => fn(db), pgDeps });
  return { status: response.status, payload: await response.json() };
}
const prepareBody = (product, extra = {}) => ({ paymentType: 'digital_content', featureKey: product.featureKey, productId: product.productId,
  profileId: 'shared-profile', requestId, idempotencyKey: 'tab-one', paymentAmount: product.priceKRW, paymentMethod: 'CARD', ...extra });
const activePass = tier => ({ tier, passTier: tier, isActive: true, expiresAt: new Date(Date.now() + 864e6), membershipCreditBalance: 100000 });

describe('카드로만 열린다', () => {
  test.each(PLANS)('%s 등급은 등록소 가격 그대로이고 이용권·월정석 대상이 아니다', (plan, priceKRW) => {
    expect(resolveProduct({ featureKey: keyOf(plan) })).toMatchObject({ priceKRW, directOnly: true, passExcluded: true, monthlyExcluded: true, allowedPaymentMethods: ['DIRECT_KRW'] });
  });

  test.each(PLANS)('%s 등급은 패밀리 이용권과 월정석이 있어도 차감 없이 거절한다', async plan => {
    const { db, chat, user, product } = setup(plan);
    user.profileSubscription = activePass('family');
    const before = JSON.stringify(user.profileSubscription);
    const pass = await post(db, '/coin-gate/pass-check', { featureKey: product.featureKey, requestId, paymentMode: 'MEMBERSHIP_PASS' });
    const stones = await post(db, '/coin-gate/moonstone', { featureKey: product.featureKey, requestId, profileId: 'shared-profile', paymentMode: 'MOONLIGHT_STONE' });
    expect(pass.status).toBe(402);
    expect(stones.status).toBe(402);
    expect(stones.payload.code).toBe('DIRECT_ONLY_PAYMENT_REQUIRED');
    expect(JSON.stringify(user.profileSubscription)).toBe(before);
    expect(db.rows).toHaveLength(1);
    expect(chat).toMatchObject({ state: 'CREATED', accessMethod: null, paymentId: null });
  });
});

describe('상담 하나에 주문 하나', () => {
  test.each(PLANS)('%s 등급: 두 탭이 서로 다른 멱등키로 눌러도 주문은 하나다', async (plan, amount) => {
    const { db, chat, orders, input } = setup(plan);
    const [a, b] = await Promise.all([createPayableOrder(db, { ...input, idempotencyKey: 'first' }), createPayableOrder(db, { ...input, idempotencyKey: 'second' })]);
    expect(a.merchantUid).toBe(b.merchantUid);
    expect(orders()).toHaveLength(1);
    expect(a).toMatchObject({ requestId, paymentAmount: amount, status: 'pending', metadata: { paymentType: 'ONE_TIME', fortuneRequestId: id, fortunePaymentGeneration: 0 } });
    expect(a.pricingSnapshot.profileId).toBe('shared-profile');
    expect(chat.paymentClaimOrderId).toBe('card:fc-' + id);
  });

  test('실제 결제 준비 요청도 화면이 만든 멱등키를 쓰지 않는다', async () => {
    const { db, orders, product } = setup();
    const pgDeps = { fetchPayment: async () => { throw Object.assign(new Error(), { status: 404, code: 'PAYMENT_NOT_FOUND' }); } };
    const first = await post(db, '/prepare', prepareBody(product), ENV, userId, pgDeps);
    const second = await post(db, '/prepare', prepareBody(product, { idempotencyKey: 'tab-two' }), ENV, userId, pgDeps);
    expect([first.status, second.status]).toEqual([201, 201]);
    expect(second.payload.order.merchantUid).toBe(first.payload.order.merchantUid);
    const direct = await post(db, '/orders', { ...prepareBody(product), idempotencyKey: 'tab-three', paymentMethod: 'card_general' });
    expect(direct.status).toBeLessThan(300);
    expect(orders()).toHaveLength(1);
  });

  test('다른 계정, 다른 상담, 위조 금액, 다른 등급은 주문을 만들지 못한다', async () => {
    const { db, orders, input, product } = setup();
    const invalid = { code: 'INVALID_REQUEST' };
    await expect(createPayableOrder(db, { ...input, userId: other })).rejects.toMatchObject(invalid);
    await expect(createPayableOrder(db, { ...input, requestId: 'fc-' + 'b'.repeat(64) })).rejects.toMatchObject(invalid);
    await expect(createPayableOrder(db, { ...input, requestId: 'yn-' + id })).rejects.toMatchObject(invalid);
    await expect(createPayableOrder(db, { ...input, product: { ...product, priceKRW: 1000 } })).rejects.toMatchObject(invalid);
    await expect(createPayableOrder(db, { ...input, product: resolveProduct({ featureKey: keyOf('deep') }) })).rejects.toMatchObject(invalid);
    expect((await post(db, '/prepare', prepareBody(product, { paymentAmount: 100 }))).payload.code).toBe('CLIENT_AMOUNT_MISMATCH');
    expect(orders()).toHaveLength(0);
  });

  test('글을 쓸 수 없는 상태에서는 돈을 받지 않는다', async () => {
    for (const env of [{ ...ENV, LLM_DRY_RUN: 'true' }, { ...ENV, GEMINIF_API_KEY: '' }]) {
      const { db, chat, orders, input } = setup();
      await expect(createPayableOrder(db, { ...input, env })).rejects.toMatchObject({ code: 'FORTUNE_UNAVAILABLE' });
      expect(orders()).toHaveLength(0);
      expect(chat.paymentClaimOrderId).toBe('');
    }
  });

  test('결제한 상담은 다시 결제창을 열지 않는다', async () => {
    const { db, orders, input } = setup();
    const order = await createPayableOrder(db, input);
    await markOrderPaid(db, { orderId: order.merchantUid, order, pg: { paidAt: new Date(), method: 'card', summary: {} } });
    await expect(createPayableOrder(db, { ...input, idempotencyKey: 'new' })).rejects.toMatchObject({ code: 'FORTUNE_ALREADY_PAID' });
    expect(orders()).toHaveLength(1);
  });
});

describe('다시 결제하기 전에 결제사에 확인한다', () => {
  test.each(['ready', 'pending', 'unknown'])('%s 이면 새 결제창을 열지 않는다', async status => {
    const { db, orders, input, reconcile } = setup();
    const a = await createPayableOrder(db, input);
    await expect(reconcile(async () => ({ paymentId: a.merchantUid, status }))).rejects.toMatchObject({ code: 'PG_PAYMENT_NOT_PAID' });
    expect(orders()).toHaveLength(1);
    expect(orders()[0].status).toBe('pending');
  });

  test.each(['failed', 'cancelled'])('%s 가 확인되면 새 주문 하나를 두 탭이 함께 쓴다', async status => {
    const { db, chat, orders, input, reconcile } = setup();
    const a = await createPayableOrder(db, input);
    await reconcile(async () => ({ paymentId: a.merchantUid, status }));
    expect(chat).toMatchObject({ paymentGeneration: 1, paymentClaimOrderId: '' });
    const [b, c] = await Promise.all([createPayableOrder(db, { ...input, idempotencyKey: 'x' }), createPayableOrder(db, { ...input, idempotencyKey: 'y' })]);
    expect(b.merchantUid).not.toBe(a.merchantUid);
    expect(b.merchantUid).toBe(c.merchantUid);
    expect(b.requestId).toBe(requestId);
    expect(orders()).toHaveLength(2);
  });

  test('실패 웹훅이 먼저 와도 결제사 확인 뒤 새 주문으로 이어진다', async () => {
    const { db, orders, input, product } = setup();
    const a = await createPayableOrder(db, input);
    await markOrderFailed(db, { orderId: a.merchantUid, code: 'pg_webhook_failed', message: 'fixture', stage: 'webhook' });
    const next = await post(db, '/prepare', prepareBody(product), ENV, userId, { fetchPayment: async () => ({ paymentId: a.merchantUid, status: 'failed' }) });
    expect(next.status).toBe(201);
    expect(next.payload.order.merchantUid).not.toBe(a.merchantUid);
    expect(orders()).toHaveLength(2);
  });

  test('응답이 없으면 기다리게 하고, 나중에 승인된 결제는 그 주문으로 확정한다', async () => {
    const { db, orders, input, reconcile } = setup();
    const a = await createPayableOrder(db, input);
    await expect(reconcile(async () => { throw new Error('timeout'); })).rejects.toMatchObject({ code: 'PG_UNAVAILABLE' });
    const confirmPaid = jest.fn(async () => {});
    await expect(reconcile(async () => ({ paymentId: a.merchantUid, status: 'paid' }), confirmPaid)).rejects.toMatchObject({ code: 'FORTUNE_ALREADY_PAID' });
    expect(confirmPaid.mock.calls.map(([orderId]) => orderId)).toEqual([a.merchantUid]);
    expect(orders()).toHaveLength(1);
  });

  test('여러 번 실패해도 다음 주문은 언제나 하나로 정해진다', async () => {
    const { db, orders, input, reconcile } = setup();
    for (let attempt = 0; attempt < 5; attempt++) {
      const order = await createPayableOrder(db, input);
      await reconcile(async () => ({ paymentId: order.merchantUid, status: 'failed' }));
    }
    const [a, b] = await Promise.all([createPayableOrder(db, input), createPayableOrder(db, input)]);
    expect(a.merchantUid).toBe(b.merchantUid);
    expect(orders()).toHaveLength(6);
  });

  test('이미 열린 상담의 세대는 올라가지 않는다', async () => {
    for (const row of [{ accessMethod: 'PER_USE' }, { paymentClaimOrderId: 'access:pass:fc-' + id }, { state: 'PAID' }]) {
      const { db, chat } = setup('core', row);
      expect(await advanceFortunePaymentGeneration(db, userId, requestId, 0)).toBeNull();
      expect(chat.paymentGeneration).toBe(0);
    }
  });
});

describe('스테이징 테스트 청구가', () => {
  test('스테이징에서는 1,000원 주문을 받는다', async () => {
    const staging = setup('deep');
    const prepared = await post(staging.db, '/prepare', prepareBody(staging.product), STAGING);
    expect(prepared.status).toBe(201);
    expect(staging.orders()).toHaveLength(1);
    expect(staging.orders()[0].paymentAmount).toBe(1000);
  });

  test('운영에서는 같은 1,000원을 거절한다', async () => {
    const production = setup('deep');
    await expect(createPayableOrder(production.db, { ...production.input, product: { ...production.product, priceKRW: 1000 } })).rejects.toMatchObject({ code: 'INVALID_REQUEST' });
    expect(production.orders()).toHaveLength(0);
  });
});
