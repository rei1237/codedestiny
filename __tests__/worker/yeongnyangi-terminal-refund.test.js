import {jest} from '@jest/globals';
import {Payment} from '../../worker/lib/models.js';
import {YeongnyangiRequest} from '../../worker/lib/yeongnyangi-models.js';
import {makeFakePaymentDb,matches} from '../fixtures/fake-payment-db.mjs';
import {reserveDeliveryRefund,settlePendingDeliveryRefund,settleDeliveryRefunds} from '../../worker/yeongnyangi/terminal-refund.js';
import {canReserveDeliveryRefund,deliveryRefundPending} from '../../worker/yeongnyangi/terminal-refund-policy.js';
import {releaseOrderMoonstones} from '../../worker/payments/moonstone.js';
import {User,MonthlyCreditLedger} from '../../worker/lib/models.js';
import {findPerUseEvidence} from '../../worker/yeongnyangi/per-use-access.js';
import {userCanRetryHold} from '../../worker/yeongnyangi/repository.js';
const USER='507f1f77bcf86cd799439011',OTHER='507f1f77bcf86cd799439012',ID='a'.repeat(64),PAY='507f1f77bcf86cd799439019';
const now=new Date('2026-10-05T00:00:00Z');
function fixture(method='DIRECT_KRW') {
 const db=makeFakePaymentDb();
 db.rows.push({_id:ID,userId:USER,featureKey:'yeongnyangi-saju-mackerel',accessMethod:method,
  paymentId:method==='DIRECT_KRW'?PAY:null,state:'FORTUNE_FAILED',errorCode:'GENERATION_REVIEW_REQUIRED',
  leaseUntil:null,chapters:[{summary:'saved'}],completedChapters:1,snapshot:{manifest:[{},{}]},chapterAttempts:{1:4},
  manualRecoveryGrants:{1:1},systemRecoveryGrants:{1:1},generationCheckpoint:{chapterDrafts:{0:{body:{summary:'old saved draft'}}}}},
  {_id:PAY,userId:USER,featureKey:'yeongnyangi-saju-mackerel',paymentType:'digital_content',status:'paid',
    metadata:{consumedBy:ID},paymentAmount:1000,merchantUid:'fixture-payment',refundLock:null});
 return {db,get row(){return db.rows.find(row=>row._id===ID)},get payment(){return db.rows.find(row=>row._id===PAY)}};
}
test.each(['completed','lease','draft','retry'])('%s is never refunded before delivery recovery is final',async kind=>{
 const f=fixture();if(kind==='completed')f.row.state='COMPLETED';if(kind==='lease')f.row.leaseUntil=new Date(now.getTime()+60000);
 if(kind==='draft')f.row.generationCheckpoint.chapterDrafts[1]={body:{summary:'current deliverable draft'}};
 expect(await reserveDeliveryRefund(f.db,f.row,{now,retryable:kind==='retry'})).toBeNull();
 expect(f.payment.metadata.yeongnyangiRefundPending).toBeUndefined();
});
test('historical drafts do not prevent a partial final failure reservation',async()=>{
 const f=fixture();const row=await reserveDeliveryRefund(f.db,f.row,{now});
 expect(deliveryRefundPending(row)).toBe(true);expect(row.chapters).toHaveLength(1);
 expect(f.payment.metadata.yeongnyangiRefundPending).toBe(true);
});
test.each(['owner','request','partial-cancel','refunded-partial'])('invalid %s payment proof cannot start a refund',async kind=>{
 const f=fixture();if(kind==='owner')f.payment.userId=OTHER;if(kind==='request')f.payment.metadata.consumedBy='b'.repeat(64);
 if(kind==='partial-cancel')f.payment.orderState='PARTIAL_CANCELLED';
 if(kind==='refunded-partial'){f.payment.status='refunded';f.payment.orderState='PARTIAL_CANCELLED';}
 expect(await reserveDeliveryRefund(f.db,f.row,{now})).toBeNull();expect(deliveryRefundPending(f.row)).toBe(false);
});
test('webhook-confirmed full cancellation can reserve the remaining delivery settlement',async()=>{
 const f=fixture();f.payment.status='refunded';f.payment.orderState='CANCELLED';
 expect(deliveryRefundPending(await reserveDeliveryRefund(f.db,f.row,{now}))).toBe(true);
});
test('a recovery grant added after the scan wins over stale refund eligibility',async()=>{
 const f=fixture(),scanned=structuredClone(f.row);f.row.manualRecoveryGrants[1]++;
 expect(await reserveDeliveryRefund(f.db,scanned,{now})).toBeNull();
});
test('losing the request CAS rolls back the payment reservation',async()=>{
 const f=fixture(),write=f.db.findOneAndUpdate;f.db.findOneAndUpdate=async(Model,...args)=>Model===YeongnyangiRequest?null:write(Model,...args);
 await expect(reserveDeliveryRefund(f.db,f.row,{now})).rejects.toThrow('REFUND_RESERVATION_CONFLICT');
 expect(f.payment.metadata.yeongnyangiRefundPending).toBeUndefined();
});
test('duplicate reservations and overlapping cash settlement call the provider once',async()=>{
 const f=fixture(),scanned=structuredClone(f.row);
 const reservations=await Promise.all([reserveDeliveryRefund(f.db,scanned,{now}),reserveDeliveryRefund(f.db,scanned,{now})]);
 expect(reservations.filter(Boolean)).toHaveLength(1);
 const cancel=jest.fn(async()=>({ok:true,orderState:'CANCELLED'}));
 const outcomes=await Promise.all([settlePendingDeliveryRefund({},f.db,f.row,{now,refundCash:cancel}),settlePendingDeliveryRefund({},f.db,f.row,{now,refundCash:cancel})]);
 expect(cancel).toHaveBeenCalledTimes(1);expect(outcomes.map(row=>row.outcome)).toContain('delivery_refunded');expect(f.row.state).toBe('REFUNDED');
});
test('a pending or failed PG response retains the reservation and saved content',async()=>{
 const f=fixture();await reserveDeliveryRefund(f.db,f.row,{now});
 expect(await settlePendingDeliveryRefund({},f.db,f.row,{now,refundCash:async()=>({ok:false,orderState:'ERROR'})})).toEqual({outcome:'delivery_refund_pending'});
 expect(f.row.state).toBe('FORTUNE_FAILED');expect(deliveryRefundPending(f.row)).toBe(true);expect(f.row.chapters).toHaveLength(1);
 expect(f.row.generationCheckpoint.deliveryRefund.nextAttemptAt.getTime()).toBeGreaterThan(now.getTime());
});
test('PG success with a lost request write retries the same payment without a second cancellation',async()=>{
 const f=fixture();await reserveDeliveryRefund(f.db,f.row,{now});let calls=0,failOnce=true;
 const cancel=async({payment})=>{if(payment.status!=='cancelled'){calls++;await f.db.updateOne(Payment,{_id:PAY},{$set:{status:'cancelled',orderState:'CANCELLED'}});}return {ok:true,orderState:'CANCELLED'};};
 const write=f.db.updateOne;f.db.updateOne=async(Model,filter,update,...rest)=>{if(Model===YeongnyangiRequest&&update.$set?.state==='REFUNDED'&&failOnce){failOnce=false;throw new Error('lost write');}return write(Model,filter,update,...rest);};
 expect((await settlePendingDeliveryRefund({},f.db,f.row,{now,refundCash:cancel})).outcome).toBe('delivery_refund_pending');
 const later=new Date(now.getTime()+180000);
 expect((await settlePendingDeliveryRefund({},f.db,f.row,{now:later,refundCash:cancel})).outcome).toBe('delivery_refunded');
 expect(calls).toBe(1);expect(f.row.state).toBe('REFUNDED');
});

test('mixed cash and discount stones restore the settled discount once before completion',async()=>{
 const f=fixture();f.payment.pricingSnapshot={moonstoneDiscount:{quantity:500}};
 f.db.rows.push({_id:USER,profileSubscription:{membershipCreditBalance:0,membershipCreditUsed:500,membershipCreditLotsVersion:0,membershipCreditLots:[]}},
  {_id:'discount-spend',userId:USER,type:'MONTHLY_CREDIT_SPEND',sourceId:'order-discount:fixture-payment',amount:500,settledAt:now});
 await reserveDeliveryRefund(f.db,f.row,{now});
 const cancel=async()=>{await f.db.updateOne(Payment,{_id:PAY},{$set:{status:'cancelled',orderState:'CANCELLED'}});return {ok:true,orderState:'CANCELLED'};};
 expect((await settlePendingDeliveryRefund({},f.db,f.row,{now,refundCash:cancel})).outcome).toBe('delivery_refunded');
 expect((await f.db.findOne(User,{_id:USER})).profileSubscription.membershipCreditBalance).toBe(500);
 expect(await releaseOrderMoonstones(f.db,'fixture-payment')).toBe(true);
 expect((await f.db.findOne(User,{_id:USER})).profileSubscription.membershipCreditBalance).toBe(500);
 expect((await f.db.find(MonthlyCreditLedger,{type:'MONTHLY_CREDIT_GRANT'}))).toHaveLength(1);
});
test('discount restoration failure remains pending after PG cancellation and is retried',async()=>{
 const f=fixture();f.payment.pricingSnapshot={moonstoneDiscount:{quantity:500}};await reserveDeliveryRefund(f.db,f.row,{now});
 let pgCalls=0;const cancel=async({payment})=>{if(payment.status!=='cancelled'){pgCalls++;await f.db.updateOne(Payment,{_id:PAY},{$set:{status:'cancelled',orderState:'CANCELLED'}});}return {ok:true,orderState:'CANCELLED'};};
 const release=jest.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
 expect((await settlePendingDeliveryRefund({},f.db,f.row,{now,refundCash:cancel,releaseDiscount:release})).outcome).toBe('delivery_refund_pending');
 expect(f.row.state).toBe('FORTUNE_FAILED');
 expect((await settlePendingDeliveryRefund({},f.db,f.row,{now:new Date(now.getTime()+180000),refundCash:cancel,releaseDiscount:release})).outcome).toBe('delivery_refunded');
 expect(pgCalls).toBe(1);expect(release).toHaveBeenCalledTimes(2);
});
test('webhook-first full refund retries failed discount restoration without another PG cancellation',async()=>{
 const f=fixture();f.payment.pricingSnapshot={moonstoneDiscount:{quantity:500}};await reserveDeliveryRefund(f.db,f.row,{now});
 let pgCalls=0;
 const cancel=async({payment})=>{
  if(payment.orderState!=='CANCELLED'){pgCalls++;await f.db.updateOne(Payment,{_id:PAY},{$set:{status:'refunded',orderState:'CANCELLED'}});}
  return {ok:true,orderState:'CANCELLED'};
 };
 const release=jest.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
 expect((await settlePendingDeliveryRefund({},f.db,f.row,{now,refundCash:cancel,releaseDiscount:release})).outcome).toBe('delivery_refund_pending');
 expect(f.payment.status).toBe('refunded');expect(f.row.state).toBe('FORTUNE_FAILED');
 expect((await settlePendingDeliveryRefund({},f.db,f.row,{now:new Date(now.getTime()+180000),refundCash:cancel,releaseDiscount:release})).outcome).toBe('delivery_refunded');
 expect(pgCalls).toBe(1);expect(release).toHaveBeenCalledTimes(2);
});
test('provider and queue unavailability do not stop an already reserved refund',async()=>{
 const f=fixture();await reserveDeliveryRefund(f.db,f.row,{now});
 const repository={userCanRetry:()=>false,userCanRetryHold:()=>false,holdAutoResumes:()=>false};
 expect(await settleDeliveryRefunds({}, {db:f.db,repository,now:now.getTime(),refundCash:async()=>({ok:true,orderState:'CANCELLED'})})).toContainEqual({outcome:'delivery_refunded'});
});
test('the final bounded recovery is scheduled before refunding a held partial result',async()=>{
 const f=fixture('MOONLIGHT_STONE');
 const resumeHeldByUser=jest.fn(async(_env,_user,_id,source)=>{expect(source).toBe('scheduled');f.row.state='PAID';return f.row;});
 const repository={userCanRetry:()=>true,userCanRetryHold:()=>true,holdAutoResumes:()=>false,resumeHeldByUser};
 expect(await settleDeliveryRefunds({}, {db:f.db,repository,now:now.getTime()})).toContainEqual({outcome:'system_final_retry'});
 expect(deliveryRefundPending(f.row)).toBe(false);expect(resumeHeldByUser).toHaveBeenCalledTimes(1);
});
test('a current durable draft resumes storage without granting a new provider attempt',async()=>{
 const f=fixture('MOONLIGHT_STONE');f.row.generationCheckpoint.chapterDrafts[1]={body:{summary:'saved final draft'}};
 const resumeHeldStoredChapter=jest.fn(async()=>({...f.row,state:'PAID'})),enqueue=jest.fn();
 const repository={resumeHeldStoredChapter,userCanRetryHold:jest.fn()};
 expect(await settleDeliveryRefunds({YEONGNYANGI_QUEUE:{}},{db:f.db,repository,enqueue,now:now.getTime()})).toContainEqual({outcome:'stored_draft_recovery'});
 expect(repository.userCanRetryHold).not.toHaveBeenCalled();expect(enqueue).toHaveBeenCalledTimes(1);
 expect(deliveryRefundPending(f.row)).toBe(false);expect(f.row.chapterAttempts[1]).toBe(4);
});
test('an invalid full-size result is still a failed delivery, and ordinary chat is outside this policy',()=>{
 const f=fixture();f.row.chapters.push({summary:'unusable final chapter'});
 expect(canReserveDeliveryRefund(f.row,{now:now.getTime()})).toBe(true);
 f.row.featureKey='fortune-chat-consultation';expect(matches(f.row,{featureKey:'yeongnyangi-saju-mackerel'})).toBe(false);
});

// Yeoni's one-question consultation is paid by card under `fc-<id>` and pinned as per-use evidence, never consumedBy.
function yeoniFixture(patch={},paymentPatch={}) {
 const f=fixture();
 Object.assign(f.row,{featureKey:'fortune-chat-one-question-core',persona:'yeoni',accessMethod:'PER_USE',perUseSource:'payment',perUseEvidenceId:PAY,paymentId:null,...patch});
 Object.assign(f.payment,{featureKey:f.row.featureKey,requestId:'fc-'+ID,metadata:{},paymentAmount:3000,...paymentPatch});
 return f;
}
const final={userCanRetry:()=>false,userCanRetryHold:()=>false,holdAutoResumes:()=>false};
test.each(['core','flow','deep'])('a card-paid Yeoni %s question that can never finish is refunded once by the cron',async plan=>{
 const f=yeoniFixture({featureKey:'fortune-chat-one-question-'+plan,chapters:[],completedChapters:0,generationCheckpoint:{}});
 const cancel=jest.fn(async()=>({ok:true,orderState:'CANCELLED'}));
 const run=()=>settleDeliveryRefunds({},{db:f.db,repository:final,now:now.getTime(),refundCash:cancel});
 expect(await run()).toEqual([{outcome:'delivery_refunded'}]);
 expect(f.row.state).toBe('REFUNDED');expect(f.payment.metadata.yeongnyangiRefundPending).toBe(true);
 expect(cancel).toHaveBeenCalledTimes(1);
 const call=cancel.mock.calls[0][0];
 expect(String(call.payment._id)).toBe(PAY);expect(call.amount).toBeUndefined();
 expect(call.reason).toContain('연이');expect(call.reason).not.toContain('영냥이');
 expect(await run()).toEqual([]);expect(cancel).toHaveBeenCalledTimes(1);
});
test('a failed card cancellation stays reserved and the next cron finishes it',async()=>{
 const f=yeoniFixture();let ok=false;const cancel=jest.fn(async()=>ok?{ok:true,orderState:'CANCELLED'}:{ok:false,orderState:'ERROR'});
 expect(await settleDeliveryRefunds({},{db:f.db,repository:final,now:now.getTime(),refundCash:cancel})).toEqual([{outcome:'delivery_refund_pending'}]);
 expect(deliveryRefundPending(f.row)).toBe(true);expect(f.row.chapters).toHaveLength(1);
 ok=true;
 expect(await settleDeliveryRefunds({},{db:f.db,repository:final,now:now.getTime()+180000,refundCash:cancel})).toEqual([{outcome:'delivery_refunded'}]);
 expect(f.row.state).toBe('REFUNDED');
});
test('a saved draft or a remaining retry delivers the Yeoni question instead of refunding it',async()=>{
 const cancel=jest.fn();
 const drafted=yeoniFixture();drafted.row.generationCheckpoint.chapterDrafts[1]={body:{summary:'saved final draft'}};
 expect(await settleDeliveryRefunds({},{db:drafted.db,now:now.getTime(),refundCash:cancel,
  repository:{...final,resumeHeldStoredChapter:async()=>({...drafted.row,state:'PAID'})}})).toEqual([{outcome:'stored_draft_recovery'}]);
 const retried=yeoniFixture();
 expect(await settleDeliveryRefunds({},{db:retried.db,now:now.getTime(),refundCash:cancel,
  repository:{...final,userCanRetryHold:()=>true,resumeHeldByUser:async()=>{retried.row.state='PAID';return retried.row;}}})).toEqual([{outcome:'system_final_retry'}]);
 for(const f of [drafted,retried]){expect(deliveryRefundPending(f.row)).toBe(false);expect(f.payment.metadata.yeongnyangiRefundPending).toBeUndefined();}
 expect(cancel).not.toHaveBeenCalled();
});
// The buyer's card has no pass to restore, so even a reading without one saved chapter gets its last retry before the refund.
const spentHold=(patch={})=>({chapters:[],completedChapters:0,generationCheckpoint:{},hold:{reason:'SYSTEM_RECOVERY_EXHAUSTED'},
 snapshot:{deliveryContract:'chapter-delivery-20261004',manifest:[{},{},{}]},...patch});
test('the real retry rule gives a card-paid question one last attempt and refunds it only after that',async()=>{
 const f=yeoniFixture(spentHold()),cancel=jest.fn(async()=>({ok:true,orderState:'CANCELLED'}));
 const repository={...final,userCanRetryHold,resumeHeldByUser:jest.fn(async()=>{f.row.hold.userRetries={0:1};return {...f.row,state:'PAID'};})};
 const run=()=>settleDeliveryRefunds({},{db:f.db,repository,now:now.getTime(),refundCash:cancel});
 expect(await run()).toEqual([{outcome:'system_final_retry'}]);expect(cancel).not.toHaveBeenCalled();
 expect(await run()).toEqual([{outcome:'delivery_refunded'}]);
 expect(repository.resumeHeldByUser).toHaveBeenCalledTimes(1);expect(cancel).toHaveBeenCalledTimes(1);
});
test.each([['a pass',{perUseSource:'point'}],['a graded chat question',{featureKey:'fortune-chat-question-mackerel'}],['a family pass',{accessMethod:'FAMILY',featureKey:'yeongnyangi-saju-mackerel'}]])(
 '%s without a saved chapter still restores its own access instead of a hold retry',(_name,patch)=>{
 expect(userCanRetryHold(yeoniFixture(spentHold(patch)).row)).toBe(false);
});
test('a delivery refund takes over the hold an operator refund left behind',async()=>{
 const f=yeoniFixture({}, {metadata:{operatorRefundHold:'operator-token'}});
 expect(deliveryRefundPending(await reserveDeliveryRefund(f.db,f.row,{now}))).toBe(true);
 expect(f.payment.metadata).toEqual({yeongnyangiRefundPending:true});
});
test.each([['owner',{},{userId:OTHER}],['order',{},{requestId:'fc-'+'b'.repeat(64)}],['product',{},{featureKey:'fortune-chat-one-question-deep'}],
 ['partial cancel',{},{orderState:'PARTIAL_CANCELLED'}],['another refund',{},{refundLock:{at:now}}],['evidence',{perUseEvidenceId:'507f1f77bcf86cd799439018'},{}]])(
 'a Yeoni refund never starts on a mismatched %s',async(_name,patch,paymentPatch)=>{
 const f=yeoniFixture(patch,paymentPatch);
 expect(await reserveDeliveryRefund(f.db,f.row,{now})).toBeNull();expect(deliveryRefundPending(f.row)).toBe(false);
});
test.each([['a non-card source',{perUseSource:'point'}],['an administrator reading',{perUseSource:'admin'}],
 ['the standing chat product',{featureKey:'fortune-chat-consultation'}],['a graded chat question',{featureKey:'fortune-chat-question-mackerel'}]])(
 'automatic card refund leaves %s to its existing policy',async(_name,patch)=>{
 const f=yeoniFixture(patch),cancel=jest.fn();
 expect(await reserveDeliveryRefund(f.db,f.row,{now})).toBeNull();
 expect(await settleDeliveryRefunds({},{db:f.db,repository:final,now:now.getTime(),refundCash:cancel})).toEqual([]);
 expect(cancel).not.toHaveBeenCalled();
});
test('generation cannot start again on a payment whose refund is reserved',async()=>{
 const f=yeoniFixture(),spy=jest.spyOn(Payment,'findOne').mockImplementation(filter=>({session(){return this;},lean:()=>f.db.findOne(Payment,filter)}));
 try {
  expect(String((await findPerUseEvidence(f.row,USER))?._id)).toBe(PAY);
  await reserveDeliveryRefund(f.db,f.row,{now});
  expect(await findPerUseEvidence(f.row,USER)).toBeNull();
 } finally {spy.mockRestore();}
});
