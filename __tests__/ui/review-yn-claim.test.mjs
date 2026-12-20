import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import sift from 'sift';
import * as models from '../../worker/lib/models.js';
import { resolveProduct } from '../../worker/payments/catalog.js';
import { passUsageEvidenceId } from '../../worker/payments/passes.js';
import { paidExecutionDocumentId } from '../../worker/payments/executions.js';
import { fundingEvidence, revokedBatch } from '../../worker/lib/review-evidence.js';
import { findPurchase, normalizePurchase, matchRow } from '../../worker/lib/review-purchases.js';
import { readReviewBody } from '../../worker/routes/review-operations.js';
import { recoveryActions } from '../../worker/lib/review-recovery.js';
import { reviewStore } from '../../worker/lib/result-review-store.js';

const oid=hex=>new mongoose.Types.ObjectId(hex.repeat(24));
const uid=oid('a'), userId=String(uid);
const id='e'.repeat(64), requestId='yn-'+id;
const featureKey='yeongnyangi-saju-salmon', product=resolveProduct({featureKey});
const at=new Date('2026-10-11T10:00:00Z');
const payments=models.Payment.collection.collectionName;
const methods=['DIRECT_KRW','FAMILY','MOONLIGHT_STONE','SERVICE_PACK'];

function project(row,projection) {
  if (!row || !projection) return row;
  const out={_id:row._id};
  for(const path of Object.keys(projection)) {
    const parts=path.split('.');
    const value=parts.reduce((x,k)=>x?.[k],row);
    if (value===undefined) continue;
    const tail=parts.pop();
    const obj=parts.reduce((x,k)=>x[k]??={},out);
    obj[tail]=value;
  }
  return out;
}

function fixture(method) {
  const direct=method==='DIRECT_KRW', pack=method==='SERVICE_PACK', moon=method==='MOONLIGHT_STONE';
  const kind=direct ? 'pay' : moon ? 'moon' : 'pass';
  const receiptId=direct ? oid('b') : moon ? oid('c') : pack ?
    paidExecutionDocumentId('service-pack-use:'+userId+':'+requestId) : passUsageEvidenceId(userId,featureKey,requestId);
  const orderId='synthetic-sale', grantId=paidExecutionDocumentId('purchase:'+orderId);
  const claim=direct ? orderId : 'alliance:'+(method==='FAMILY'?'PASS':method)+':'+requestId;
  const row={_id:id,userId:uid,featureKey,productId:'saju_salmon',amountKRW:product.priceKRW,accessMethod:method,paymentClaimOrderId:claim,
    state:'COMPLETED',createdAt:at,updatedAt:at,completedAt:at,actual:1,expected:1,hasBody:true,
    ...(direct ? {paymentId:receiptId} : moon ? {moonstoneLedgerId:receiptId} :
      {passEvidenceId:receiptId,...(pack?{packEntitlementId:grantId}:{})}),
    snapshot:{product:{domain:'saju',readingKind:'single'},manifest:[{title:'처음 읽는 장'}],
      natalInput:{personA:{name:'가상회원'}}},chapters:[{analysis:'가상회원의 흐름입니다.'}]};
  const order={_id:oid('b'),userId:uid,merchantUid:orderId,impUid:'synthetic-transaction',requestId,
    featureKey,productId:product.productId,paymentType:'digital_content',status:'paid',orderState:'PAID_VERIFIED',
    paymentAmount:product.priceKRW,createdAt:at,paidAt:at,pricingSnapshot:{billingType:'per_use',...(pack?{fulfillmentType:'service_pack'}:{})},
    metadata:{consumedBy:id,yeongnyangiCompletionCommit:id}};
  const right={_id:grantId,entitlementId:'purchase:'+orderId,orderId,requestId,userId,featureKey,
    productId:product.productId,paymentId:orderId,status:'granted',type:pack?'service_pack':'service_run'};
  const receipt=direct?order:{_id:receiptId,userId:uid,createdAt:at,...(moon?
    {sourceId:requestId,serviceKey:featureKey,type:'MONTHLY_CREDIT_SPEND',settledAt:at,amount:product.monthlyCost,
      metadata:{yeongnyangiRequestId:id,yeongnyangiCommit:'complete:'+id}}:
    {kind:'deduct',featureKey,metadata:{requestId,accessMethod:pack?'SERVICE_PACK':'PASS',
      ...(pack ? {orderId,packEntitlementId:String(grantId)}:{}),yeongnyangiCommit:'complete:'+id}})};
  const tables={
    yeongnyangi_requests:[row],[payments]:direct || pack ? [order] : [],
    [models.User.collection.collectionName]:[{_id:uid,status:'active'}],
    [models.PointHistory.collection.collectionName]:kind==='pass'?[receipt]:[],
    [models.MonthlyCreditLedger.collection.collectionName]:moon?[receipt]:[],
    payment_entitlements:direct || pack ? [right] : []
  };
  // This adapter has no mutations, auth, network or generation hooks.
  const db={collection:name=>{
    const docs=tables[name]||[];
    return {
      find(q,{projection}={}) {
        assert.equal(projection?.chapters,undefined);
        return {limit(){return this;},toArray:async()=>docs.filter(sift(q)).map(x=>project(x,projection))};
      },
      async findOne(q,opts) {
        if (q.settledAt?.$type==='date') q.settledAt.$type='timestamp';
        if (q.$and?.[0]?.createdAt?.$type==='date') q.$and[0].createdAt.$type='timestamp';
        const found=docs.find(sift(q));
        return name==='yeongnyangi_requests' ? found : project(found,opts?.projection);
      },
      aggregate:pipe=>({toArray:async()=>docs.filter(sift(pipe[0].$match)).map(x=>project(x,pipe[2].$project))})
    };
  }};
  const p=normalizePurchase(kind,receipt);
  return {row,order,receipt,right,tables,p,db,detail:()=>findPurchase(db,p.id)};
}

test('verified Yeongnyangi claims join the exact completed reading, retaining customer masking',async()=>{
  for(const method of methods) {
    const f=fixture(method);
    assert.equal(matchRow(f.p,[f.row]).row,f.row,method);
    const m=await f.detail();
    assert.equal(m.item.access,'열람 가능',method);
    assert.deepEqual(recoveryActions(m,true),[]);
    const result=await readReviewBody(m,reviewStore(f.db,async()=>false),f.db);
    assert.equal(result.reason,null,method);
    assert.deepEqual(result.chapters,[{title:'처음 읽는 장',paragraphs:['[가림]의 흐름입니다.']}]);
    const hold=await readReviewBody(m,{...reviewStore(f.db,async()=>false),decision:async()=>({approved:false})},f.db);
    assert.equal(hold.reason,'privacy');
  }
});

test('owner, product, intent, proof ID and funding method must match independently',()=>{
  for(const method of methods) {
    const {p,row}=fixture(method);
    for(const change of [{_id:'f'.repeat(64)},{userId:oid('d')},{featureKey:'yeongnyangi-tarot-salmon'},
      {paymentClaimOrderId:'other'},{accessMethod:'ACCOUNT_FREE_TRIAL'},{accessMethod:'TOSS_IAP'},
      {paymentId:oid('f')},{passEvidenceId:oid('f')},{moonstoneLedgerId:oid('f')},{perUseSource:'admin'},
      {persona:'neo'},{perUseEvidenceId:p.receiptId},{paymentId:null,moonstoneLedgerId:null,passEvidenceId:null}]) {
      assert.equal(fundingEvidence(p,{...row,...change}),null,method+' '+Object.keys(change)[0]);
    }
    assert.equal(fundingEvidence({...p,requestId:'yn-'+'f'.repeat(64)},row),null);
    assert.ok(matchRow(p,[row,row]).conflict);
  }
  const {row}=fixture('DIRECT_KRW');
  const toss=normalizePurchase('toss',{_id:'toss-sale',requestId:id,featureKey,ownerId:uid,serviceId:'yeongnyangi'});
  const native={...row,accessMethod:'TOSS_IAP',paymentClaimOrderId:toss.orderId,paymentId:null};
  assert.equal(fundingEvidence(toss,native)?.receipt,true);
  assert.equal(fundingEvidence(toss,row),null);
  assert.equal(fundingEvidence(toss,{...native,paymentId:oid('b')}),null);
});

test('stale, reversed, wrong-source and incomplete receipts cannot establish customer access',async()=>{
  const cases={
    DIRECT_KRW:[f=>{f.order.status='refunded';},f=>{f.order.metadata.consumedBy='another';},
      f=>{f.order.metadata.yeongnyangiCompletionCommit=null;},f=>{f.order.metadata.yeongnyangiRefundPending=true;},
      f=>{f.order.metadata.duplicatePaymentReviewRequired=true;},f=>{f.order.refundLock=at;},
      f=>{f.order.impUid='different';},f=>{f.order.orderState='PARTIAL_CANCELLED';}],
    FAMILY:[f=>{f.receipt.metadata.accessMethod='SERVICE_PACK';},f=>{f.receipt.metadata.yeongnyangiCommit=null;}],
    MOONLIGHT_STONE:[f=>{f.receipt.settledAt=null;},f=>{f.receipt.amount=0;},
      f=>{f.receipt.metadata.yeongnyangiRequestId='another';},f=>{f.receipt.metadata.monthlyCreditRefundedForServiceExecution=true;}],
    SERVICE_PACK:[f=>{f.right.status='refunded';},f=>{f.order.status='cancelled';},f=>{f.right.userId=String(oid('f'));},
      f=>{f.row.packEntitlementId=oid('f');},f=>{f.right.giftId='different-owner';}]
  };
  for(const method of methods) {
    for(const change of [...cases[method],f=>{f.receipt.userId=oid('d');},f=>{f.receipt.metadata.refundedForServiceExecution=true;},
      f=>{f.row.state='REFUNDED';}]) {
      const f=fixture(method);
      const match={purchase:f.p,row:{...f.row}};
      change(f);
      assert.equal((await revokedBatch(f.db,[match])).has(f.p.id),true,method+' '+String(change));
    }
    const f=fixture(method);
    f.row.generationCheckpoint={deliveryRefund:{status:'pending'}};
    const m=await f.detail();
    assert.equal(m.revoked,true);
    assert.equal((await readReviewBody(m,{},f.db)).chapters,null);
  }
});

test('pending, misbound, deleted, refunded and incomplete readings never expose recovery or a review body',async()=>{
  for(const method of methods) {
    for(const change of [
      f=>{f.row.state='GENERATING';},f=>{f.row.state='FORTUNE_FAILED';},f=>{f.row.state='REFUNDED';},
      f=>{f.row.deletedAt=at;},f=>{f.row.revokedAt=at;},f=>{f.row.actual=0;},f=>{f.row.paymentClaimOrderId='other';},
      f=>{f.row.productId='tarot_salmon';},f=>{f.row.snapshot.product.domain='tarot';},
      f=>{f.row.snapshot.product.id='saju_mackerel';},f=>{f.row.snapshot.product.cdFeatureKey='yeongnyangi-saju-mackerel';}
    ]) {
      const f=fixture(method);
      change(f);
      const m=await f.detail();
      assert.notEqual(m.item.access,'열람 가능',method+' '+String(change));
      assert.equal((await readReviewBody(m,{},f.db)).chapters,null);
      assert.deepEqual(recoveryActions(m,true),[]);
    }
  }
});
