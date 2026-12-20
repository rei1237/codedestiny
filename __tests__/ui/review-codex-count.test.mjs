import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import sift from 'sift';
import {recordStatus} from '../../worker/lib/record-library.js';
import {codexChaptersForPlan,isCodexArchiveComplete} from '../../worker/routes/master-love-codex.js';
import {codexDedupedChapterFloor} from '../../worker/lib/master-love-codex-quality.js';
import {findPurchase,normalizePurchase} from '../../worker/lib/review-purchases.js';
import {Payment,User,MasterLoveCodexSession} from '../../worker/lib/models.js';

const userId='a'.repeat(24);
const paidAt=new Date('2026-11-20T01:00:00Z');
const id=hex=>new mongoose.Types.ObjectId(hex.repeat(24));
function sample(mode='solo',version=1) {
  const order={_id:id('b'),userId,merchantUid:'isolated-codex-order',requestId:'isolated-request',
    featureKey:mode==='compat'?'master-love-codex-compat':'master-love-codex',status:'paid',createdAt:paidAt,paidAt};
  const chapters=codexChaptersForPlan(mode,version).map((spec,index)=>({
    id:spec.id,ok:true,title:spec.title,body:String.fromCharCode(44032+index).repeat(codexDedupedChapterFloor(spec))
  }));
  const report={_id:id('c'),userId,id:'isolated-book',paymentId:order.merchantUid,idempotencyKey:order.requestId,
    mode,chapters,deliveryMeta:{chapterPlanVersion:version},status:'completed',accessType:'paid',createdAt:paidAt,updatedAt:paidAt};
  return {order,report};
}

// Assert real aggregation paths before simulating only the metadata returned by Mongo.
function project(report,fields) {
  assert.equal(fields.chapters,undefined);
  assert.equal(fields.deliveryMeta,undefined);
  assert.equal(fields.chapterPlanVersion,'$deliveryMeta.chapterPlanVersion');
  assert.equal(fields.chapterIds,'$deliveryMeta.manifest.chapterIds');
  assert.equal(fields.lengthPolicy,'$deliveryMeta.lengthPolicy');
  const map=fields.chapterManifest.$map;
  assert.equal(map.as,'chapter');
  assert.deepEqual(map.input,{$cond:[{$isArray:'$chapters'},'$chapters',[]]});
  assert.deepEqual(Object.keys(map.in).sort(),['chars','id','ok']);
  assert.equal(map.in.id,'$$chapter.id');
  assert.equal(map.in.ok,'$$chapter.ok');
  assert.deepEqual(map.in.chars.$strLenCP.$trim.input.$let.vars.text,{$ifNull:['$$chapter.body','$$chapter.content']});
  const {chapters,deliveryMeta,...stored}=report;
  return {...stored,hasBody:!!chapters.length,chapterPlanVersion:deliveryMeta?.chapterPlanVersion,
    chapterIds:deliveryMeta?.manifest?.chapterIds,lengthPolicy:deliveryMeta?.lengthPolicy,
    chapterManifest:chapters.map(c=>({id:c.id,ok:c.ok,chars:Array.from((c.body??c.content??'').trim()).length}))};
}

async function inspect({order,report}) {
  const payment=normalizePurchase('pay',order);
  const tables={
    [Payment.collection.collectionName]:[order],[User.collection.collectionName]:[{_id:id('a'),status:'active'}],
    [MasterLoveCodexSession.collection.collectionName]:[report]
  };
  const db={collection:name=>{
    const docs=tables[name]||[];
    return {
      findOne:async filter=>docs.find(sift(filter)),
      find:filter=>({limit(){return this;},toArray:async()=>docs.filter(sift(filter))}),
      aggregate:pipe=>({toArray:async()=>docs.filter(sift(pipe[0].$match)).map(doc=>project(doc,pipe[2].$project))})
    };
  }};
  const detail=await findPurchase(db,payment.id);
  assert.equal(detail.row?.chapterManifest,undefined);
  assert.equal(detail.row?.chapters,undefined);
  return detail;
}

test('기존 개인판과 궁합판은 보관함과 같은 유효 장 수 기준으로 누락을 의심한다',async()=>{
  for(const mode of ['solo','compat'])for(const version of [1,2]) {
    const input=sample(mode,version);
    const {report}=input;
    if(mode==='solo' && version===1) {delete report.mode; delete report.deliveryMeta;}
    const compact=mode==='solo' && version===2;
    if(compact) report.chapters[0].body='짧은 본문';
    const state=()=>recordStatus({status:'completed',mode:report.mode,chapterPlanVersion:report.deliveryMeta?.chapterPlanVersion,
      chapterManifest:report.chapters.map(c=>({id:c.id,ok:c.ok,chars:Array.from(c.body).length}))},{id:'codex'});
    const full=await inspect(input);
    assert.equal(state(),'completed');
    assert.equal(full.flags.partial,false);
    assert.equal(full.row.actual,20);
    assert.equal(full.row.expected,20);
    assert.equal(full.flags.available,true);
    report.chapters[0].body=compact?'':report.chapters[0].body.slice(1);
    assert.equal(state(),'partial');
    const partial=await inspect(input);
    assert.equal(partial.flags.partial,true);
    assert.equal(partial.row.actual,19);
    assert.equal(partial.flags.available,false);
    assert.ok(partial.item.issues.includes('일부 장 누락 의심'));
  }
});

test('구매 당시 8장짜리 목차와 bounded-repair-v1의 짧은 완료 장은 고객용 판정과 일치한다',async()=>{
  const input=sample('compat',2);
  const {report}=input;
  report.chapters=report.chapters.slice(0,8).map((c,i)=>({...c,body:String.fromCharCode(44032+i).repeat(120)}));
  report.deliveryMeta.manifest={mode:report.mode,chapterIds:report.chapters.map(c=>c.id)};
  report.deliveryMeta.lengthPolicy='bounded-repair-v1';
  assert.equal(isCodexArchiveComplete(report),true);
  const valid=await inspect(input);
  assert.deepEqual([valid.row.expected,valid.row.actual,valid.flags.partial],[8,8,false]);
  report.chapters.pop();
  assert.equal(isCodexArchiveComplete(report),false);
  const missing=await inspect(input);
  assert.deepEqual([missing.row.expected,missing.row.actual,missing.flags.partial],[8,7,true]);
});

test('다른 장·중복 장·실패한 장은 빠진 장을 대신하지 못하며 환불·소유자·판본 보호를 유지한다',async()=>{
  const input=sample('solo',2);
  const {report}=input;
  report.chapters[1]={...report.chapters[0]};
  report.chapters[2].ok=false;
  report.chapters[3].id='unknown-section';
  const partial=await inspect(input);
  assert.deepEqual([partial.row.expected,partial.row.actual,partial.flags.partial],[20,17,true]);
  const refunded=sample();
  refunded.report.refundStatus='refunded';
  assert.equal((await inspect(refunded)).flags.available,false);
  const foreign=sample();
  foreign.report.userId='d'.repeat(24);
  assert.equal((await inspect(foreign)).flags.available,false);
  const wrong=sample();
  wrong.report.mode='compat';
  assert.equal((await inspect(wrong)).flags.available,false);
});

test('비어 있는 장만 있는 구매는 본문이 저장된 것으로 표시하지 않는다',async()=>{
  const input=sample('solo',2);
  for (const chapter of input.report.chapters) chapter.body='   ';
  const detail=await inspect(input);
  assert.equal(detail.row.hasBody,false);
  assert.equal(detail.row.actual,0);
  assert.equal(detail.flags.available,false);
});
