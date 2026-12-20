import { accessProof, revokedBatch, resultIdentity, reviewVersion } from '../../worker/lib/review-evidence.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import mongoose from 'mongoose';
import sift from 'sift';
import {runReview,readReviewBody,updateReview} from '../../worker/routes/review-operations.js';
import {assess,queryOptions,checkChapters,page} from '../../worker/lib/review-assessment.js';
import {normalizePurchase,matchRow,searchPurchases,findPurchase} from '../../worker/lib/review-purchases.js';
import {recoveryActions,notify,recover} from '../../worker/lib/review-recovery.js';
import * as models from '../../worker/lib/models.js';

const actor={isAdmin:true,mode:'jwt',userId:'a'.repeat(24)};
const env={RESULT_REVIEW_ENABLED:'1',RESULT_REVIEW_ADMIN_IDS:actor.userId,GGUL_DELIVERY_QUEUE:{}};
const userId='c'.repeat(24);
const at=new Date('2026-12-19T15:01:00Z');
const order={_id:'b'.repeat(24),userId,merchantUid:'order-23',featureKey:'new-year-ai-consultation',requestId:'request-42',status:'paid',createdAt:at,paidAt:at,paymentAmount:19000};
const payment=normalizePurchase('pay',order);
const row={_id:'d'.repeat(24),userId,id:'reading-123',paymentId:order.merchantUid,idempotencyKey:order.requestId,status:'completed',accessType:'paid',hasBody:true,completedAt:at,createdAt:at,updatedAt:at};
function fixture(overrides={}) {
  const m={purchase:payment,row,source:payment.source,user:{status:'active',email:'fixture@example.invalid'},library:true,product:'new-year',accessEvidence:true,recordId:row.id,...overrides};
  return {...m,...assess(m.purchase,m,+at+86400)};
}
const request=(name,body,origin='https://code-destiny.com')=>new Request('https://code-destiny.com/api/admin/result-review/'+name,{
  headers:{'Content-Type':'application/json',origin},...(body ? {method:'POST',body:JSON.stringify(body)} : {})
});

test('requires named active operator, permission, origin and JSON before DB access',async()=>{
  for(const other of [{...actor,mode:'flower'},{...actor,isAdmin:false},{...actor,userId:userId}]) {
    assert.equal((await runReview(request('search',{}),env,other,{})).status,403);
  }
  assert.equal((await runReview(request('search',{}),{...env,RESULT_REVIEW_ENABLED:'0'},actor,{})).status,403);
  assert.equal((await runReview(request('review',{id:payment.id},'https://example.invalid'),env,actor,{})).status,403);
  assert.equal((await runReview(request('search',{q:'x'.repeat(9000)}),env,actor,{})).status,413);
  assert.equal((await runReview(request('notify'),env,actor,{})).status,405);
});

test('normalizes cash, pass, pack, settled moonstone and Toss without treating entitlement sales as consultations',()=>{
  assert.equal(payment.method,'단건 결제');
  assert.equal(normalizePurchase('pass',{...order,metadata:{accessMethod:'SERVICE_PACK'}}).method,'묶음 이용권');
  assert.equal(normalizePurchase('pass',order).method,'이용권');
  assert.equal(normalizePurchase('moon',order).method,'월정석');
  assert.equal(normalizePurchase('toss',{...order,status:'REFUNDED'}).payment,'환불');
  for(const override of [{purchaseType:'GIFT'},{pricingSnapshot:{fulfillmentType:'service_pack'}},{featureKey:'membership_pass'}])
    assert.equal(normalizePurchase('pay',{...order,...override}),null);
});

test('payment-first lookup, email search, no result, no body or user details in search response',async()=>{
  const uid = new mongoose.Types.ObjectId(userId);
  const tables = {
    [models.Payment.collection.collectionName]:[{...order,userId:uid,_id:new mongoose.Types.ObjectId(order._id)}],
    [models.User.collection.collectionName]:[{_id:uid,email:'fixture@example.invalid',nicknameDisplay:'가상회원',status:'active'}]
  };
  const db={collection:name=>({
    find:query=>({sort(){return this;},limit(){return this;},toArray:async()=> (tables[name]||[]).filter(sift(query))}),
    findOne:async query=>(tables[name]||[]).find(sift(query)),
    aggregate:()=>({toArray:async()=>[]})
  })};
  const result=await searchPurchases(db,queryOptions({q:'fixture@example.invalid',from:'2026-12-20',to:'2026-12-20'}));
  assert.equal(result.items.length,1);
  assert.equal(result.counts.missing,1);
  const direct=await searchPurchases(db,queryOptions({q:order.merchantUid,from:'2026-12-20',to:'2026-12-20'}));
  assert.equal(direct.items[0].orderId,order.merchantUid);
  assert.equal(result.items[0].payment,'결제 완료');
  assert.equal(result.items[0].generation,'생성 요청 전');
  assert.doesNotMatch(JSON.stringify(result),/fixture|가상회원|cccccccc/);
  assert.equal((await findPurchase(db,payment.id)).flags.missing,true);
});

test('KST, server paging and status separation',()=>{
  const m=fixture();
  assert.equal(m.flags.paid,true);
  assert.equal(m.flags.completed,true);
  assert.equal(m.item.viewed,'열람 여부 미확인');
  assert.equal(fixture({row:undefined}).flags.missing,true);
  assert.equal(fixture({row:{...row,expected:12,actual:11}}).flags.partial,true);
  assert.equal(fixture({row:{...row,status:'generation_failed'}}).flags.failed,true);
  assert.equal(fixture({row:{...row,deletedAt:at}}).flags.available,false);
  assert.equal(fixture({purchase:{...payment,payment:'환불'}}).flags.refunded,true);
  assert.equal(normalizePurchase('pay',{...order,status:'cancelled'}).payment,'취소');
  assert.equal(normalizePurchase('pay',{...order,status:'refunded'}).payment,'환불');
  assert.equal(fixture({library:false}).flags.available,false);
  assert.equal(fixture({accessEvidence:false}).flags.available,false);
  assert.equal(m.flags.available,true);
  assert.equal(page([m],queryOptions({service:m.item.service}),false).items.length,1);
  assert.equal(page([m],queryOptions({service:'다른 상담'}),false).items.length,0);
  const rows=Array.from({length:24},(_,i)=>({...m,item:{...m.item,id:'pay:'+i}}));
  const first=page(rows,queryOptions({}),false);
  assert.equal(first.items.length,20);
  assert.equal(page(rows,queryOptions({cursor:first.next}),false).items.length,4);
  assert.throws(()=>queryOptions({from:'2026-02-31'}));
  assert.throws(()=>queryOptions({q:{$gt:''}}));
});

test('owner, service, duplicate and mismatched prepared record are blocked',()=>{
  assert.equal(matchRow(payment,[row]).row,row);
  for (const candidates of [[{...row,userId:actor.userId}],[{...row,featureKey:'other'}],[row,row]]) {
    assert.ok(matchRow(payment,candidates).conflict);
  }
  assert.ok(matchRow(payment,[row],{resultRecordId:'different'}).conflict);
});

test('stored body requires fresh owner match and valid masking; audit failure withholds data',async()=>{
  const raw={llmMeta:{sections:[{label:'첫 장',text:'가상회원의 오늘'}]},birthInfo:{name:'가상회원'}};
  const chapters=[{title:'첫 장',paragraphs:['가상회원의 오늘']}];
  const store={detail:async(p,id,owner)=>{assert.equal(owner,userId);return {row:raw};},
    decision:async()=>({approved:true,version:1,digest:createHash('sha256').update(JSON.stringify(chapters)).digest('hex'),masks:[[],[[0,4]]]})};
  const deps={open:async()=>({db:{}}),audit:async()=>{},findPurchase:async()=>fixture(),revoked:async()=>false,reviewStore:()=>store};
  const url='purchase?id='+payment.id;
  const response=await runReview(request(url),env,actor,deps);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Cache-Control'),'private, no-store');
  const detail=await response.json();
  assert.equal(detail.chapters[0].paragraphs[0],'[가림]의 오늘');
  assert.doesNotMatch(JSON.stringify(detail),/가상회원|fixture|llmMeta/);
  assert.equal((await readReviewBody(fixture({conflict:'불일치'}),store)).chapters,null);
  assert.equal((await readReviewBody(fixture(),{...store,decision:async()=>({approved:false})})).reason,'privacy');
  const fail=await runReview(request(url),env,actor,{...deps,audit:async()=>{throw Error('fail');}});
  assert.equal(fail.status,500);
  assert.deepEqual(await fail.json(),{});
});

test('chapter checks separate definite errors, suspicious copies and missing sections',()=>{
  const checks=checkChapters([{title:'하나',paragraphs:['내용']},{title:'둘',paragraphs:['내용']},{title:'셋',paragraphs:['undefined']}],4);
  assert.deepEqual(checks.map(c=>c.status),['정상','확인 필요','오류','오류']);
});

test('operator notes avoid personal identifiers and cannot mark missing work complete',async()=>{
  const changes=[];
  const db={collection:name=>({updateOne:async(q,update)=>{changes.push({name,update});return {upsertedCount:1};}})};
  await updateReview(db,actor,fixture(),{status:'검수 완료',note:'목차 확인'},{chapters:[{}],checks:[{status:'정상'}]});
  assert.equal(changes[0].name,'result_review_cases');
  assert.equal(changes[0].update.$push.events.$each[0].note,'목차 확인');
  await assert.rejects(updateReview(db,actor,fixture({row:null}),{status:'검수 완료'}));
  await assert.rejects(updateReview(db,actor,fixture(),{note:'test@example.invalid'}));
  await assert.rejects(updateReview(db,actor,fixture(),{status:'복구 완료'}));
});

test('only verified retries are offered, retry does not replace completed books or touch credits',async()=>{
  const job={_id:'job-1',status:'review_required',updatedAt:at};
  const failure={...row,status:'generation_failed',hasBody:false,llmMeta:{retryable:{refundAt:new Date(Date.now()+600000)}}};
  const m=fixture({job,row:failure});
  assert.equal(recoveryActions(m,true)[0].id,'retry');
  for(const excluded of [{revoked:true},{conflict:'불일치'},{user:null},{row:{...failure,accessType:'pass'}},{review:{recovery:{action:'retry'}}}])
    assert.deepEqual(recoveryActions({...m,...excluded},true),[]);
  assert.equal(recoveryActions(fixture({job}),true)[0].id,'delivery');
  const writes=[];
  const session={withTransaction:async fn=>fn(),endSession:async()=>{}};
  const connection={startSession:async()=>session,db:{collection:name=>({
    find:()=>({limit:()=>({toArray:async()=>[]})}),findOne:async()=>name==='result_review_cases' ? null : failure,
    updateOne:async(q,u)=>{writes.push({name,fields:u.$set});return {modifiedCount:1};}
  })}};
  await recover(connection,env,actor,m,'retry');
  assert.deepEqual(writes.map(w=>w.name),[models.NewYearAiConsultation.collection.collectionName,'ggul_delivery_jobs','result_review_cases']);
  assert.equal(writes[0].fields.status,'partial');
  assert.equal(writes[1].fields['mail.skipped'],'operator_recovery');
  assert.equal(writes[1].fields.status,'pending');
  await assert.rejects(recover(connection,env,actor,fixture({job}),'retry'));
});

test('explicit notice claimed once, ambiguous result cannot be retried, no live provider',async()=>{
  const m=fixture({review:{status:'복구 완료',recovery:{key:'abc',resultId:row._id}}});
  m.review.reviewedIdentity=resultIdentity(m);
  let count=0, mailed=false;
  const db={collection:()=>({updateOne:async query=>{
    if (query.mail === null && mailed) return {modifiedCount:0};
    mailed=true;return {modifiedCount:1};
  }})};
  const send=async(_env,msg)=>{count++;assert.doesNotMatch(msg.text,/\/admin\//);return {ok:false};};
  await assert.rejects(notify(db,env,actor,m,send));
  await assert.rejects(notify(db,env,actor,m,send));
  assert.equal(count,1);
  assert.equal((await runReview(request('notify',{id:payment.id,version:reviewVersion(m)}),env,actor,{
    open:async()=>({db}),audit:async()=>{},findPurchase:async()=>m,revoked:async()=>false
  })).status,409);
});

test('mapped sale routes cover catalog LLM delivery kinds without using purchase labels as IDs',async()=>{
  const {buildPaidDeliveryInventory,LLM_DELIVERY_KINDS}=await import('../../scripts/lib/paid-delivery-inventory.mjs');
  const products=buildPaidDeliveryInventory().products.filter(p=>LLM_DELIVERY_KINDS.includes(p.deliveryKind));
  assert.ok(products.length>0);
  for(const {featureKey} of products) {
    const requestId=(featureKey.startsWith('fortune-chat-question-') ? 'fc-' : 'yn-')+'1'.repeat(64);
    const p=normalizePurchase('pay',{...order,featureKey,requestId});
    assert.ok(p?.source?.id,featureKey);
  }
  assert.equal(normalizePurchase('pay',{...order,featureKey:'sukuyo-compatibility-ai'}).source.id,'sukuyo-compat');
  assert.equal(normalizePurchase('pay',{...order,featureKey:'life-book-ai-consultation'}).master,'윤달');
  assert.equal(normalizePurchase('pay',{...order,featureKey:'palm-reading-general'}).source.id,'executions');
});

test('read-only extraction permits only final narrative fields and never passes customer questions or drafts',async()=>{
  const {storedSections}=await import('../../worker/lib/review-stored-sections.js');
  const sections=storedSections('vedic',{messages:[
    {role:'user',content:'질문'}, {role:'assistant',content:JSON.stringify({sections:{one:{title:'흐름',body:'상담 내용',raw:'내부'}}})}
  ]});
  assert.deepEqual(sections,[{title:'흐름',paragraphs:['상담 내용']}]);
  assert.equal(storedSections('ziwei-deep',{chapters:[{title:'재물',body:'임시 문구',ok:false}]}),null);
  assert.equal(storedSections('saju-compat-premium',{result:{chapters:[]}}),null);
  assert.deepEqual(storedSections('karma',{chapters:[{order:1,title:'첫 장',content:'완료',raw:'금지'}]}),[{title:'첫 장',paragraphs:['완료']}]);
});

test('receipt cursor moves beyond first 100 rows, including equal timestamps',async()=>{
  const uid = new mongoose.Types.ObjectId(userId);
  const list = Array.from({length:103},(_,i)=>({...order,userId:uid,_id:new mongoose.Types.ObjectId((103-i).toString(16).padStart(24,'0'))}));
  const db={collection:name=>({
    find:query=>({sort(){return this;},limit(n){this.n=n;return this;},async toArray(){
      if (name!==models.Payment.collection.collectionName) return [];
      const before=query.$or?.[1]?._id?.$lt;
      return list.filter(row=>!before || String(row._id)<String(before)).slice(0,this.n);
    }}),
    aggregate:()=>({toArray:async()=>[]})
  })};
  let cursor='', iterations=0;
  const ids=[];
  do{
    const result=await searchPurchases(db,queryOptions({cursor,from:'2026-12-20',to:'2026-12-20'}));
    cursor=result.next;
    ids.push(...result.items.map(x=>x.id));
    assert.ok(++iterations<10);
  }while(cursor);
  assert.equal(ids.length,103);
  assert.equal(new Set(ids).size,103);
});

test('recovered delivery preserves saved result and commits no write on stale identity',async()=>{
  const job={_id:'job-2',status:'review_required',updatedAt:at};
  const prepared={_id:'intent',state:'admitted',updatedAt:at};
  const m=fixture({job,prepared});
  const session={withTransaction:async fn=>fn(),endSession:async()=>{}};
  for(const [action,target] of [['link','ggul_prepared_deliveries'],['delivery','ggul_delivery_jobs']]) {
    const writes=[];
    const connection={startSession:async()=>session,db:{collection:name=>({
      find:()=>({limit:()=>({toArray:async()=>[]})}),findOne:async()=>name==='result_review_cases' ? null : row,
      updateOne:async(q,u)=>{writes.push({name,u});return {modifiedCount:1};}
    })}};
    await recover(connection,env,actor,m,action);
    assert.deepEqual(writes.map(w=>w.name),[target,'result_review_cases']);
    if(action==='link') assert.equal(writes[0].u.$set.resultRecordId,row.id);
    else assert.equal(writes[0].u.$set['mail.skipped'],'operator_recovery');
    connection.db.collection=()=>({findOne:async()=>null});
    await assert.rejects(recover(connection,env,actor,m,action));
  }
});

test('a reused session or report cannot attach another order, even for the same owner and service',()=>{
  const p=normalizePurchase('pay',{...order,sessionId:'shared',reportId:'historical'});
  const shared={...row,id:'shared',paymentId:null,idempotencyKey:null};
  for(const candidate of [shared,{...shared,orderId:'different'},{...shared,idempotencyKey:'other'},
    {...row,orderId:'other'},{...row,paymentId:'historical'},{...row,idempotencyKey:'other'},{...row,passEvidenceId:'different'}]) {
    assert.ok(matchRow(p,[candidate]).conflict);
    const m=fixture({purchase:p,row:candidate,job:{status:'review_required'}});
    assert.deepEqual(recoveryActions(m,true),[]);
  }
  assert.equal(matchRow(p,[row]).row,row);
  assert.equal(matchRow(p,[shared],{resultRecordId:'shared'}).row,shared);
  assert.equal(accessProof(fixture({row:{...row,paymentId:null}})),false);
  assert.equal(accessProof(fixture(),{status:'refunded'}),false);
  assert.equal(accessProof(fixture(),{status:'granted',expiresAt:new Date(0)}),false);
  assert.equal(accessProof(fixture({user:{status:'withdrawn'}})),false);
  assert.equal(accessProof(fixture()),true);
});

test('list checks revocation records with owner, product and transaction scope',async()=>{
  const m=fixture();
  const dbFor = marker=>({collection:name=>({find:()=>({limit:()=>({toArray:async()=>name===models.Payment.collection.collectionName ? [marker] : []})})})});
  const marker={userId,featureKey:order.featureKey,requestId:order.requestId};
  for(const wrong of [{userId:actor.userId},{featureKey:'other'},{requestId:'other'}]) {
    assert.equal((await revokedBatch(dbFor({...marker,...wrong}),[m])).size,0);
  }
  assert.ok((await revokedBatch(dbFor(marker),[m])).has(payment.id));
});

test('review completion requires a valid bill, current accessible source and readable, checked chapters',async()=>{
  const checked={chapters:[{}],checks:[{status:'정상'}]};
  for (const overrides of [{purchase:{...payment,payment:'미결제'}},{purchase:{...payment,payment:'환불'}},
    {library:false},{accessEvidence:false},{row:{...row,deletedAt:at}},{conflict:'소유자 불일치'}]) {
    await assert.rejects(updateReview({},actor,fixture(overrides),{status:'검수 완료'},checked),{reviewStatus:409});
  }
  for (const invalid of [null,{chapters:null,reason:'privacy'},{...checked,checks:[{status:'오류'}]}]) {
    await assert.rejects(updateReview({},actor,fixture(),{status:'검수 완료'},invalid),{reviewStatus:409});
  }
  await assert.rejects(updateReview({},actor,fixture(),{note:'비밀번호를 메모하지 않기'}),{reviewStatus:400});
  await assert.rejects(updateReview({},actor,fixture({user:null}),{note:'개인정보'}),{reviewStatus:409});
});

test('all changes require the current detail version; review state and note use compare-and-set',async()=>{
  let current=fixture({review:{revision:2,status:'검수 중',updatedAt:at}});
  let writes=0;
  const audits=[];
  const db={collection:name=>({updateOne:async(filter,update)=>{
    assert.equal(name,'result_review_cases');
    assert.equal(filter.revision,2);
    assert.equal(update.$inc.revision,1);
    writes++;
    return {modifiedCount:1};
  }})};
  const deps={open:async()=>({db}),audit:async(_db,_actor,action,outcome,id,result)=>audits.push({action,outcome,id,result}),
    findPurchase:async()=>current,revoked:async()=>false,reviewStore:()=>({detail:async()=>null})};
  const response=await runReview(request('purchase?id='+payment.id),env,actor,deps);
  const {version}=await response.json();
  assert.match(version,/^[a-f0-9]{64}$/);
  assert.ok(audits.some(e=>e.action==='purchase' && e.outcome==='granted' && e.id===payment.id && e.result===row._id));
  for(const method of ['review','notify','recover']) {
    assert.equal((await runReview(request(method,{id:payment.id,confirm:true}),env,actor,deps)).status,409);
  }
  const payload={id:payment.id,note:'추가 확인',version};
  assert.equal((await runReview(request('review',payload),env,actor,deps)).status,200);
  current={...current,review:{...current.review,revision:3}};
  for(const method of ['review','notify','recover']) {
    assert.equal((await runReview(request(method,{...payload,confirm:true}),env,actor,deps)).status,409);
  }
  assert.equal(writes,1);
});
