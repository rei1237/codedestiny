import { jest } from '@jest/globals';
import { handlePaymentsContext } from '../../worker/payments/index.js';
import { signWebhookPayload } from '../../worker/payments/webhook.js';
import { dispatchConsultationOrder } from '../../worker/payments/consultation-dispatch.js';
import { consultationChannel } from '../../worker/payments/consultation-products.js';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';

const secret = 'whsec_' + Buffer.from(crypto.randomUUID()).toString('base64');
test.each(['tarot-mindscan', 'yeongnyangi-test'])('signed webhook survives lost publication, %s', async featureKey => {
  const db = makeFakePaymentDb(), id = 'cd' + 'a'.repeat(38), userId = '64b000000000000000000001';
  const fortune = featureKey.startsWith('yeongnyangi');
  const requestId = fortune ? 'yn-' + 'b'.repeat(64) : 'saved-input-9';
  if (fortune) featureKey = 'yeongnyangi-saju-tuna';
  const order = { merchantUid: id, _id: '64b000000000000000000002', userId, featureKey, requestId,
    paymentType: 'digital_content', paymentAmount: 1000, status: 'pending', idempotencyKey: requestId };
  db.rows.push(order);
  if (fortune) db.rows.push({ _id: requestId.slice(3), userId, featureKey });
  const raw = JSON.stringify({ type: 'Transaction.Paid', data: { paymentId: id } }), stamp = String(Math.floor(Date.now()/1000));
  const req = new Request('https://example.com/api/payments/webhook', { method: 'POST', body: raw, headers: {
    'webhook-id': 'evt-1', 'webhook-timestamp': stamp, 'webhook-signature': 'v1,' + await signWebhookPayload(secret,'evt-1',stamp,raw),
  } });
  const env = { PORTONE_WEBHOOK_SECRET: secret, PORTONE_STORE_ID: "store-test", PORTONE_API_SECRET: "mock", PORTONE_CHANNEL_KEY: "mock", GGUL_DELIVERY_QUEUE: { send: jest.fn().mockRejectedValue(Error('offline')) } };
  const options = { prefix: '/api/payments', withDb: (_env,_ctx,fn) => fn(db), pgDeps: {
    fetchPayment: async () => ({ paymentId: id, status: 'paid', currency: 'KRW', amount: 1000, paid_at: +stamp }),
  } };
  const response = await handlePaymentsContext(req.clone(),env,options);
  expect(await response.json()).toMatchObject({ok:true});
  expect(order.consultationDispatch.state).toBe('pending');
  expect((await handlePaymentsContext(req.clone(),env,options)).status).toBe(200);
  expect(order.entitlementGrantedAt).toBeTruthy();
  const model = { findOneAndUpdate: (f,u) => ({ lean: () => db.findOneAndUpdate(null,f,u,{ returnDocument:'after' }) }),
    updateOne: (f,u) => db.updateOne(null,f,u) };
  const library = new Map();
  const admit = jest.fn(async (_env, purchase) => { library.set(String(purchase.userId), purchase.requestId); return 'admitted'; });
  const worker = { model, admit, run: fn => fn() };
  expect(await dispatchConsultationOrder(env,id,worker)).toBe('admitted');
  expect(await dispatchConsultationOrder(env,id,worker)).toBe('skipped');
  expect(admit).toHaveBeenCalledTimes(1);
  expect(library.get(userId)).toBe(requestId);
  expect(library.get('other')).toBeUndefined();
});
test('interactive chat and guardian use their own saved inputs', () => {
  expect(consultationChannel({ featureKey:'fortune-chat-consultation',requestId:'fc-'+ 'a'.repeat(64) })).toBe('fortune');
  expect(consultationChannel({ featureKey:'fortune-chat-consultation',requestId:'guardian-123' })).toBe('narrative');
  expect(consultationChannel({ featureKey:'fortune-chat-consultation',purchaseType:'GIFT' })).toBe('');
});

test('paid web consultation requires a configured delivery queue before checkout', async () => {
  const { assertGgulDeliveryPrepared } = await import('../../worker/payments/ggul-delivery.js');
  await expect(assertGgulDeliveryPrepared({ NODE_ENV: 'production' }, { featureKey: 'fusion-fortune-consultation' }, { cardCheckout: true })).rejects.toThrow();
});

test('historical recovery requires the exact saved draft and defers ambiguous orders to review', async () => {
  const { inspectConsultationOrder } = await import('../../scripts/recover-consultation-order.mjs');
  const merchantUid = 'cd' + 'a'.repeat(38);
  const order = { merchantUid, impUid:merchantUid, userId:'660000000000000000000001', featureKey:'fusion-fortune-consultation',
    requestId:'saved-draft', entitlementGrantedAt:new Date(), paymentAmount:5000, rawPortOne:{status:'paid',paymentId:merchantUid,amount:5000} };
  const input = { body:{}, inputHash:'hash', state:'review_required', code:'ADMISSION_WINDOW_EXPIRED' };
  let duplicate = null;
  const db = { collection: name => ({ findOne: async filter => name === 'payments' ? duplicate
    : (filter.userId === order.userId && filter.requestId === 'saved-draft' ? input : null) }) };
  await expect(inspectConsultationOrder(db,order)).resolves.toEqual({state:'recoverable',inputHash:'hash'});
  await expect(inspectConsultationOrder(db,{...order,requestId:'another-request'})).resolves.toEqual({state:'review_required'});
  await expect(inspectConsultationOrder(db,{...order,paymentAmount:1000})).resolves.toEqual({state:'review_required'});
  duplicate = {merchantUid:'another-paid-order'};
  await expect(inspectConsultationOrder(db,order)).resolves.toEqual({state:'review_required'});
});
