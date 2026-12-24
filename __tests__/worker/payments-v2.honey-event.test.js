/** @jest-environment node */
import { jest } from '@jest/globals';
import { getEventConsultations, quoteEventDiscount } from '../../worker/lib/honey-event-policy.js';
import { reserveOrderMoonstones, releaseOrderMoonstones } from '../../worker/payments/moonstone.js';
import { findMoonstoneSpendEvidence } from '../../worker/lib/moonstone-spend-proof.js';
import { User, Payment } from '../../worker/lib/models.js';
import { makeFakePaymentDb } from '../fixtures/fake-payment-db.mjs';
import { signAuthToken } from '../../worker/lib/auth.js';
import { resolveProduct } from '../../worker/payments/catalog.js';
import { YeongnyangiRequest } from '../../worker/lib/yeongnyangi-models.js';

const key = 'yeongnyangi-saju-mackerel';
const uid = '507f1f77bcf86cd799439011';
const floor = { priceKRW: 10000, minimumPayableKRW: 6500, evidence: 'test fixture only', validUntil: '2099-01-01T00:00:00Z' };
const verified = { [key]: floor };

test('catalog and order share a rounded-down ceiling, no private cost data in catalog', () => {
  const [offer] = getEventConsultations(verified);
  expect(offer).toMatchObject({ featureKey: key, maxQuantity: 200, maxDiscountKRW: 2000 });
  expect(offer).not.toHaveProperty('minimumPayableKRW');
  expect(quoteEventDiscount(key, 200, 8000, verified)).toMatchObject({ source:'event', payableKRW:8000 });
  expect(() => quoteEventDiscount(key, 201, 7990, verified)).toThrow();
  const limited = { [key]: { ...floor, minimumPayableKRW: 8501 } };
  expect(getEventConsultations(limited)[0]).toMatchObject({ maxQuantity: 149, maxDiscountKRW: 1490 });
  expect(() => quoteEventDiscount(key, 150, 8500, limited)).toThrow();
  expect(() => quoteEventDiscount(key, 149, 8501, limited)).toThrow();
});

test('approved option A floors open all 28 eligible consultations within their cost floors', () => {
  const offers = getEventConsultations(undefined, Date.parse('2027-01-01T00:00:00Z'));
  expect(offers).toHaveLength(28);
  const byPrice = Object.fromEntries(offers.map(o => [o.price, o.maxDiscountKRW]));
  expect(byPrice).toEqual({ 10000: 2000, 15000: 2260, 20000: 2940, 30000: 2880, 50000: 10000, 70000: 14000 });
  expect(getEventConsultations(undefined, Date.parse('2027-04-01T00:00:00Z'))).toEqual([]);
});

test.each([null, {}, { evidence: '' }, { validUntil: '2020-01-01' }, { priceKRW: 5000 },
  { minimumPayableKRW: 0 }, { minimumPayableKRW: 10000 }, { minimumPayableKRW: 9999 },
])('missing, stale, changed, or unusable cost review fails closed: %p', overrides => {
  const floors = overrides && Object.keys(overrides).length ? { [key]: { ...floor, ...overrides } } : {};
  expect(getEventConsultations(floors)).toEqual([]);
  expect(() => quoteEventDiscount(key, 1, 9990, floors)).toThrow();
});

const lot = (lotId, remaining, days) => ({
  lotId, remaining, amount:remaining, grantedAt:new Date(Date.now() + (days - 30) * 86400000),
  expiresAt:new Date(Date.now() + days * 86400000),
});
const user = db => db.rows.find(row => String(row._id) === uid);
async function setup(lots = [lot('first',100,5), lot('second',100,10)]) {
  const db = makeFakePaymentDb();
  await db.insertOne(User, { _id:uid, honeyEventLots:lots, recentConsumeRequestIds:[],
    profileSubscription:{ membershipCreditBalance:800, membershipCreditLots:[lot('general',800,10)] } });
  const order = { merchantUid:'honey-order', featureKey:key, userId:uid, status:'pending', metadata:{},
    paymentAmount:8500, pricingSnapshot:{ moonstoneDiscount:quoteEventDiscount(key,150,8500,verified) } };
  return { db, order };
}

test('reserving twice debits event FIFO once, never grants access, cancellation restores original expiries once', async () => {
  const { db, order } = await setup();
  const original = structuredClone(user(db).honeyEventLots);
  await db.insertOne(Payment, order);
  for (let n=0;n<2;n++) await db.transaction(tx => reserveOrderMoonstones(tx,order));
  expect(user(db).honeyEventLots).toEqual([{...original[1],remaining:50}]);
  expect(user(db).profileSubscription.membershipCreditBalance).toBe(800);
  expect(await findMoonstoneSpendEvidence({}, {db,userId:uid,featureKeys:[key],tokens:[order.merchantUid]})).toBeNull();
  expect(await releaseOrderMoonstones(db,order.merchantUid)).toBe(false);
  await db.updateOne(Payment,{merchantUid:order.merchantUid},{$set:{status:'cancelled'}});
  for (let n=0;n<2;n++) expect(await releaseOrderMoonstones(db,order.merchantUid)).toBe(true);
  expect(user(db).honeyEventLots).toEqual(expect.arrayContaining(original));
  expect(user(db).honeyEventLots).toHaveLength(2);
  expect(user(db).profileSubscription.membershipCreditBalance).toBe(800);
  expect(db.rows.filter(r=>r.type==='MONTHLY_CREDIT_GRANT')).toHaveLength(1);
});

test('an expired reservation is not revived at cancellation', async () => {
  jest.useFakeTimers();
  try {
    const { db, order } = await setup();
    await db.insertOne(Payment,order);
    await db.transaction(tx=>reserveOrderMoonstones(tx,order));
    jest.setSystemTime(Date.now()+6*86400000);
    await db.updateOne(Payment,{merchantUid:order.merchantUid},{$set:{status:'refunded'}});
    await releaseOrderMoonstones(db,order.merchantUid);
    expect(user(db).honeyEventLots).toMatchObject([{lotId:'second',remaining:100}]);
    expect(user(db).profileSubscription.membershipCreditBalance).toBe(800);
  } finally { jest.useRealTimers(); }
});

test('expired event lots and regular credit cannot cover a shortfall', async () => {
  const { db, order } = await setup([lot('expired',200,-1),lot('active',149,1)]);
  await expect(db.transaction(tx=>reserveOrderMoonstones(tx,order))).rejects.toMatchObject({code:'INSUFFICIENT_MOONSTONE'});
  expect(user(db).profileSubscription.membershipCreditBalance).toBe(800);
  expect(user(db).honeyEventLots[1].remaining).toBe(149);
});

test('failed transaction and concurrent orders cannot burn or overspend event credit', async () => {
  const { db, order } = await setup();
  const second={ ...order, merchantUid:'second-order' };
  await db.insertOne(Payment,order);
  await db.insertOne(Payment,second);
  await expect(db.transaction(async tx=>{await reserveOrderMoonstones(tx,order);throw Error('interrupted');})).rejects.toThrow('interrupted');
  const results=await Promise.allSettled([order,second].map(o=>db.transaction(tx=>reserveOrderMoonstones(tx,o))));
  expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
  expect(user(db).honeyEventLots).toMatchObject([{lotId:'second',remaining:50}]);
  expect(db.rows.filter(r=>r.type==='MONTHLY_CREDIT_SPEND')).toHaveLength(1);
});

test('prepare binds a verified quote to one source, refuses stale amounts and mixed retries', async () => {
  // Only this test enables the fixture SKU. The HTTP body never supplies a cost floor.
  jest.unstable_mockModule('../../worker/lib/honey-event-policy.js',()=>({
    EVENT_MAX_PERCENT:20, getEventConsultations:()=>getEventConsultations(verified),
    quoteEventDiscount:(feature,q,expected)=>quoteEventDiscount(feature,q,expected,verified),
  }));
  const { handlePaymentsContext } = await import('../../worker/payments/index.js');
  const { db } = await setup();
  const id = 'e'.repeat(64);
  const product = resolveProduct({ featureKey:key });
  await db.insertOne(YeongnyangiRequest,{_id:id,userId:uid,featureKey:key,amountKRW:product.priceKRW,profileId:'test',state:'CREATED',paymentId:null,paymentGeneration:0});
  const env={ JWT_ACCESS_SECRET:'fixture-secret-not-real-0123456789',GEMINIF_API_KEY:'fixture-no-call',LLM_DRY_RUN:'false',
    PORTONE_STORE_ID:'fixture-store',PORTONE_CHANNEL_KEY:'fixture-channel',PORTONE_API_SECRET:'fixture-secret' };
  const token=await signAuthToken({_id:uid,email:'test@example.invalid',role:'user',name:'sample'},env);
  async function prepare(extra={}) {
    const req=new Request('https://example.com/api/payments/prepare',{method:'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
      body:JSON.stringify({featureKey:key,productId:product.productId,requestId:'yn-'+id,moonstoneSource:'event',
        moonstoneQuantity:200,expectedPayableKRW:8000,paymentAmount:10000,...extra})});
    const res=await handlePaymentsContext(req,env,{prefix:'/api/payments',legacyEnvelope:'prepare',withDb:(_e,_c,fn)=>fn(db),
      pgDeps:{fetchPayment:async()=>{throw Object.assign(Error('unregistered'),{status:404,code:'PAYMENT_NOT_FOUND'});}}});
    return {status:res.status,body:await res.json()};
  }
  for(const invalid of [{moonstoneSource:'both'},{paymentMethod:'paypal'},{currency:'USD'},{moonstoneQuantity:0},
    {moonstoneQuantity:201,expectedPayableKRW:7990},{expectedPayableKRW:7999}]) expect((await prepare(invalid)).status).toBe(400);
  const ok=await prepare();
  expect(ok.status).toBe(201);
  expect(ok.body.order.paymentAmount).toBe(8000);
  expect((await prepare()).status).toBe(201);
  expect((await prepare({moonstoneSource:undefined})).status).toBe(409);
  expect(user(db).honeyEventLots).toEqual([]);
  expect(user(db).profileSubscription.membershipCreditBalance).toBe(800);
});
