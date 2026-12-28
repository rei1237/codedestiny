/**
 * @jest-environment node
 *
 * 영냥이 한 질문 상담은 2026-12-28 신규 판매를 닫았다. 닫기 전에 결제창을 연 주문은 승인까지 가고, 새 주문만 거절된다.
 */
import {jest} from '@jest/globals';
import {makeFakePaymentDb,matches,applyUpdate} from '../fixtures/fake-payment-db.mjs';
import {testCard} from '../fixtures/profile-card-model.mjs';

const userId='507f1f77bcf86cd799439011',id='a'.repeat(64),requestId='yn-'+id;
const ENV={JWT_ACCESS_SECRET:'test-access-secret-value-0123456789',PORTONE_STORE_ID:'store-test-1',PORTONE_CHANNEL_KEY:'channel-test-1',PORTONE_API_SECRET:'portone-secret-test',GEMINIF_API_KEY:'fixture-no-call',LLM_DRY_RUN:'false'};
let saleOpen,createPayableOrder,markOrderPaid,resolveProduct,claimFortunePayment,YeongnyangiRequest,handlePaymentsContext,signAuthToken;
beforeAll(async()=>{
 const registry=await import('../../worker/lib/billing-feature-registry.js');
 // saleOpen 은 판매를 닫기 전의 시점만 흉내 낸다. 닫힌 뒤는 출시 등록소의 판정을 그대로 쓴다.
 jest.unstable_mockModule('../../worker/lib/billing-feature-registry.js',()=>({...registry,assertFeatureEnabled:(...args)=>saleOpen?{ok:true}:registry.assertFeatureEnabled(...args)}));
 ({createPayableOrder,markOrderPaid}=await import('../../worker/payments/orders.js'));
 ({resolveProduct}=await import('../../worker/payments/catalog.js'));
 ({claimFortunePayment}=await import('../../worker/yeongnyangi/payment-intent.js'));
 ({YeongnyangiRequest}=await import('../../worker/lib/yeongnyangi-models.js'));
 ({handlePaymentsContext}=await import('../../worker/payments/index.js'));
 ({signAuthToken}=await import('../../worker/lib/auth.js'));
});
// 워커는 요청의 env 를 비어 있는 process.env 에 채운다(worker/lib/env.js). 다음 테스트로 새지 않게 되돌린다.
const initialEnv={...process.env};
afterEach(()=>{for(const key of Object.keys(process.env))if(!(key in initialEnv))delete process.env[key];});
function setup(featureKey){
 const db=makeFakePaymentDb({profileCards:[testCard('shared-profile',{userId})]}),read=db.findOne,write=db.findOneAndUpdate,product=resolveProduct({featureKey});
 const fortune={_id:id,userId,profileId:'shared-profile',featureKey,amountKRW:product.priceKRW,state:'CREATED',paymentId:null,paymentGeneration:0};
 db.findOne=async(Model,filter,options)=>Model===YeongnyangiRequest
  ? (String(filter.userId)===fortune.userId&&filter._id===fortune._id?fortune:null):read(Model,filter,options);
 db.findOneAndUpdate=async(Model,filter,update,options)=>{
  if(Model!==YeongnyangiRequest)return write(Model,filter,update,options);
  if(!matches(fortune,filter))return null;
  applyUpdate(fortune,update);return {...fortune};
 };
 return {db,fortune,product,input:{userId,requestId,product,env:{GEMINIF_API_KEY:'fixture-no-call',LLM_DRY_RUN:'false'}}};
}

test.each([['core',3000],['flow',5000],['deep',10000]])('한 질문 %s: 닫기 전에 연 결제는 본인 주문과 금액을 확인해 한 번만 승인하고, 새 주문은 받지 않는다',async(plan,amountKRW)=>{
 saleOpen=true;
 const featureKey='yeongnyangi-one-question-'+plan;
 const {db,fortune,product,input}=setup(featureKey);
 expect(product).toMatchObject({priceKRW:amountKRW,passExcluded:true,monthlyExcluded:true,directOnly:true,allowedPaymentMethods:['DIRECT_KRW']});
 for(const changed of [{userId:'507f1f77bcf86cd799439012'},{product:resolveProduct({featureKey:'yeongnyangi-saju-mackerel'})},{product:{...product,priceKRW:1}}]){
  await expect(createPayableOrder(db,{...input,...changed})).rejects.toMatchObject({code:'INVALID_REQUEST'});
 }
 expect(db.rows).toHaveLength(0);
 const [a,b]=await Promise.all([createPayableOrder(db,input),createPayableOrder(db,{...input,idempotencyKey:'retry'})]);
 expect(a.merchantUid).toBe(b.merchantUid);
 expect(a).toMatchObject({paymentAmount:amountKRW,featureKey,requestId,metadata:{fortuneRequestId:id,paymentType:'ONE_TIME'}});

 saleOpen=false;
 const fresh=setup(featureKey);
 await expect(createPayableOrder(fresh.db,fresh.input)).rejects.toMatchObject({code:'PRODUCT_SALE_DISABLED'});
 expect(fresh.db.rows).toHaveLength(0);

 await markOrderPaid(db,{orderId:a.merchantUid,order:a,pg:{paidAt:new Date(),method:'card',summary:{}}});
 expect(await claimFortunePayment(db,a)).toBe(true);
 expect(fortune.paymentClaimOrderId).toBe(a.merchantUid);
 await expect(createPayableOrder(db,input)).rejects.toMatchObject({code:'PRODUCT_SALE_DISABLED'});
 saleOpen=true;
 await expect(createPayableOrder(db,input)).rejects.toMatchObject({code:'FORTUNE_ALREADY_PAID'});
 expect(db.rows).toHaveLength(1);
});

async function prepare(db,product,fetchPayment){
 const token=await signAuthToken({_id:userId,email:'t@e.st',role:'user',name:'t'},ENV);
 const response=await handlePaymentsContext(new Request('https://code-destiny.com/api/payments/prepare',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
  body:JSON.stringify({paymentType:'digital_content',featureKey:product.featureKey,productId:product.productId,profileId:'shared-profile',requestId,idempotencyKey:'again',paymentAmount:product.priceKRW,paymentMethod:'CARD'})}),
  ENV,{prefix:'/api/payments',legacyEnvelope:'prepare',withDb:(_env,_ctx,fn)=>fn(db),pgDeps:{fetchPayment}});
 return {status:response.status,payload:await response.json()};
}
test('닫기 전에 연 결제가 결제사에서 승인됐으면, 다시 눌렀을 때 거절보다 그 결제를 먼저 확정한다',async()=>{
 saleOpen=true;
 const {db,fortune,product,input}=setup('yeongnyangi-one-question-core');
 db.rows.push({_id:userId,points:0,destinyProfilesCurrentId:'shared-profile'});
 const order=await createPayableOrder(db,input);
 saleOpen=false;
 const fetchPayment=jest.fn(async()=>({paymentId:order.merchantUid,status:'paid',currency:'KRW',amount:3000,paid_at:Date.now()}));
 const again=await prepare(db,product,fetchPayment);
 expect(again).toMatchObject({status:409,payload:{code:'FORTUNE_ALREADY_PAID'}});
 const orders=db.rows.filter(row=>row.merchantUid);
 expect(orders).toHaveLength(1);
 expect(orders[0].status).toBe('paid');
 expect(fortune.paymentClaimOrderId).toBe(order.merchantUid);
});
test('닫힌 뒤 처음 여는 결제는 결제사를 부르지 않고 주문 없이 거절한다',async()=>{
 saleOpen=false;
 const {db,product}=setup('yeongnyangi-one-question-core'),fetchPayment=jest.fn();
 db.rows.push({_id:userId,points:0,destinyProfilesCurrentId:'shared-profile'});
 expect(await prepare(db,product,fetchPayment)).toMatchObject({status:409,payload:{code:'PRODUCT_SALE_DISABLED'}});
 expect(fetchPayment).not.toHaveBeenCalled();
 expect(db.rows.filter(row=>row.merchantUid)).toHaveLength(0);
});
