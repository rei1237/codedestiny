import {createHash} from 'node:crypto';
import mongoose from 'mongoose';
import * as models from './models.js';
import { mongoTransactionOptions } from './db.js';
import { publicRetryState, reopenRetryableConsultation } from './paid-delivery-stuck.js';
import { fundingEvidence, resultIdentity, revokedBatch, accessProof } from './review-evidence.js';
import { reject } from './review-assessment.js';
import { sendEmail } from './resend.js';
import { BRAND_FACTS } from '../../lib/brand/brand-facts.mjs';
import { savedRecordPath } from '../../lib/records/service-registry.js';

const resets = {
  'new-year':async()=> (await import('../routes/new-year-ai.js')).newYearRetryReset,
  'life-book':async()=> (await import('../routes/life-book-ai.js')).lifeBookRetryReset,
  'saju-compat-premium':async()=> (await import('../routes/saju-compat-premium.js')).sajuCompatPremiumRetryReset,
  astrology:async()=> (await import('../routes/astrology-ai.js')).astrologyRetryReset,
  vedic:async()=> (await import('../routes/vedic-ai.js')).vedicRetryReset,
  ziwei:async()=> (await import('../routes/ziwei-ai.js')).ziweiRetryReset,
  karma:async()=> (await import('../routes/karma-destiny-ai.js')).karmaRetryReset,
  'sukuyo-compat':async()=> (await import('../routes/sukuyo-compatibility-ai.js')).sukuyoRetryReset,
  'love-secret':async()=> (await import('../routes/love-secret-ai.js')).loveSecretRetryReset,
  neo:async()=> (await import('../routes/neo-operation-room.js')).neoRetryReset
};

const digest = values => createHash('sha256').update(JSON.stringify(values)).digest('hex');
const idle = (job, now) => ![job?.leaseUntil,job?.queuedUntil,job?.mail?.leaseUntil].some(d=>d && +new Date(d)>now);
export const caseEvent = (actor, action, note='',at=new Date()) => ({actor:actor.userId,action,at,...(note ? {note} : {})});
export const pushEvent = event => ({events:{$each:[event],$slice:-200}});

export function recoveryActions(m, queueReady, now=Date.now()) {
  const {user,row,job,purchase:p,source,prepared,review} = m;
  if (!m.settled || m.revoked || m.conflict || !user || !row || !m.recordId || !fundingEvidence(p,row,prepared)?.request ||
      !idle(job,now) || p.kind !== 'pay' || !row.updatedAt || !p.requestId || !source.model ||
      row.accessSource === 'toss' || row.llmMeta?.refundEligibleAt || row.llmMeta?.billingCleanupPending ||
      row.llmMeta?.deferredUsage || row.accessType !== 'paid' || !m.accessEvidence) return [];
  const actions = [];
  if (m.completed && m.library && prepared?.state === 'admitted' && !prepared.resultRecordId &&
      (row.idempotencyKey === p.requestId || row.requestId === p.requestId)) {
    actions.push({id:'link',label:'결과 연결 복구',impact:'구매 당시 상담 신청에 같은 계정의 저장 결과 번호를 연결합니다. 본문과 결제 내역은 유지됩니다.'});
  }
  if (m.completed && m.library && job && ['pending','review_required'].includes(job.status)) {
    actions.push({id:'delivery',label:'결과 제공 상태 복구',impact:'저장된 결과와 보관함을 확인한 뒤 상담 작업을 완료로 표시합니다. 안내 메일은 발송되지 않습니다.'});
  }
  if (queueReady && !m.completed && job?.status === 'review_required' && !job.mail?.sentAt &&
      publicRetryState(row,now) && Object.hasOwn(resets,source.id) && review?.recovery?.action !== 'retry' &&
      (row.idempotencyKey === p.requestId || row.requestId === p.requestId) &&
      (!row.paymentId || p.evidence.includes(String(row.paymentId)))) {
    actions.push({id:'retry',label:'생성 작업 재시도',impact:'저장된 장은 유지하고 실패한 작업을 이어갑니다. 모델 호출 비용이 발생할 수 있으며 정확한 금액은 실행 전에 알 수 없습니다. 고객 추가 결제와 자동 메일은 없습니다.'});
  }
  return actions;
}

export function communication(m) {
  const ready = m.item.access === '열람 가능' && !m.conflict && !m.revoked && m.completed && m.library && m.purchase.kind !== 'toss';
  const source = m.source;
  const id = m.row?.[source.idField];
  if (!ready || !id) return {customerUrl:'',mailPreview:'',sendAllowed:false};
  const path = source.id === 'yn' ? '/yeongnyangi/result/?id='+encodeURIComponent(id) : savedRecordPath(source.id,id);
  const url = new URL(path,BRAND_FACTS.service.siteUrl).href;
  const sendAllowed = !!(m.item.review === '복구 완료' && m.review?.reviewedIdentity === resultIdentity(m) &&
    m.review?.recovery?.resultId === m.item.resultId && !m.item.issues.length && !m.review.mail &&
    m.user?.email && !m.row.completionMailSentAt && !m.job?.mail?.sentAt && idle(m.job, Date.now()) &&
    (!m.job || m.job.mail?.skipped === 'operator_recovery'));
  return {customerUrl:url,mailPreview:'상담 결과를 다시 확인하실 수 있어요. 구매하신 계정으로 로그인한 뒤 아래 링크를 열어 주세요.\n\n'+url,sendAllowed};
}

export async function recover(connection,env,actor,m,action) {
  const {purchase:p,row,job,prepared,source} = m;
  const selected = recoveryActions(m,!!env.GGUL_DELIVERY_QUEUE).find(a=>a.id === action);
  if (!selected) reject(409);
  const db = connection.db;
  const now = new Date();
  const key = digest([p.id,action,String(row._id),row.updatedAt]);
  const reset = action === 'retry' ? await resets[source.id]() : null;
  const session = await connection.startSession();
  try {
    await session.withTransaction(async()=>{
      // Recheck the funding receipt, owner and exact result version in the same snapshot.
      const uid = new mongoose.Types.ObjectId(p.userId);
      const valid = await db.collection(models.Payment.collection.collectionName).findOne({
        _id:new mongoose.Types.ObjectId(p.id.slice(4)),userId:uid,featureKey:p.featureKey,requestId:p.requestId,
        merchantUid:p.merchantUid || null,purchaseType:{$ne:'GIFT'},'pricingSnapshot.fulfillmentType':{$ne:'service_pack'},
        status:{$in:['paid','success','fulfilled']},orderState:{$nin:['CANCELLED','PARTIAL_CANCELLED']},
        'pricingSnapshot.unlockRevoked':{$ne:true},'metadata.unlockRevoked':{$ne:true}
      },{projection:{_id:1},session});
      if (!valid || !await db.collection(models.User.collection.collectionName).findOne({_id:uid,status:'active',withdrawnAt:null},{projection:{_id:1},session})) reject(409);
      const col = db.collection(models[source.model].collection.collectionName);
      const identity = {_id:row._id,userId:row.userId,updatedAt:row.updatedAt,status:row.status,deletedAt:null,revokedAt:null};
      const fresh = await col.findOne(identity,{session,...(reset ? {} : {projection:{userId:1,accessType:1,paymentId:1,idempotencyKey:1,requestId:1,orderId:1,
        merchantUid:1,[source.idField]:1,'llmMeta.requestId':1,'llmMeta.access.paymentId':1,'metadata.accessEntitlementId':1}})});
      if (!fresh || !fundingEvidence(p,fresh,prepared)?.request || fresh.accessType !== 'paid') reject(409);
      const rights = await db.collection('payment_entitlements').find({orderId:p.orderId},
        {session,projection:{userId:1,featureKey:1,status:1,expiresAt:1}}).limit(2).toArray();
      if (rights.length > 1 || rights.some(r=>String(r.userId)!==p.userId || r.featureKey!==p.featureKey) ||
          !accessProof({...m,row:fresh},rights[0]) || (await revokedBatch(db,[m],session)).has(p.id)) reject(409);
      const evt = caseEvent(actor,selected.label,'',now);
      const recovery = {action,key,resultId:String(row._id),at:now};
      const cases = db.collection('result_review_cases');
      const previous = await cases.findOne({_id:p.id},{session,projection:{recovery:1,revision:1,updatedAt:1}});
      if (previous?.revision !== m.review?.revision || String(previous?.updatedAt) !== String(m.review?.updatedAt)) reject(409);
      if (previous?.recovery?.key === key || action === 'retry' && previous?.recovery?.action === 'retry') reject(409);

      if (action === 'link') {
        const changed = await db.collection('ggul_prepared_deliveries').updateOne({
          _id:prepared._id,userId:p.userId,requestId:p.requestId,featureKey:p.featureKey,updatedAt:prepared.updatedAt,
          state:'admitted',resultRecordId:{$in:[null,'']}
        },{$set:{resultRecordId:m.recordId,updatedAt:now}},{session});
        if (changed.modifiedCount !== 1) reject(409);
      } else {
        if (reset) {
          // Adapt the existing bounded retry to this transaction. Preserve the original
          // payment proof, entitlement, deadline and completed sections.
          const model = {findOne:()=>({lean:async()=>fresh}),updateOne:(_query,mutation)=>
            col.updateOne(identity,{$set:{...mutation.$set,deliveryWatch:null,updatedAt:now}},{session})};
          const reopened = await reopenRetryableConsultation(model,{id:row[source.idField],userId:p.userId},+now,{idKey:source.idField,reset});
          if (!reopened.ok) reject(409);
        }
        const state = reset ? {status:'pending',nextAttemptAt:now,queuedUntil:null,leaseUntil:null,leaseToken:'',dispatchToken:'',alertedAt:null,
          expiresAt:new Date(row.llmMeta.retryable.refundAt)} : {status:'completed',completedAt:row.completedAt || now};
        const changed = await db.collection('ggul_delivery_jobs').updateOne({
          _id:job._id,userId:p.userId,recordId:m.recordId,service:p.delivery,status:job.status,updatedAt:job.updatedAt,
          leaseUntil:job.leaseUntil || null,queuedUntil:job.queuedUntil || null,'mail.leaseUntil':job.mail?.leaseUntil || null
        },{$set:{...state,code:'',updatedAt:now,'mail.skipped':'operator_recovery'}},{session});
        if (changed.modifiedCount !== 1) reject(409);
      }
      await cases.updateOne({_id:p.id},{$set:{status:reset ? '검수 중' : '추가 확인 필요',recovery,reviewedIdentity:null,updatedAt:now},$inc:{revision:1},$push:pushEvent(evt)},{session,upsert:true});
    },mongoTransactionOptions(env));
  } finally { await session.endSession(); }
}

export async function notify(db,env,actor,m,send=sendEmail) {
  const {mailPreview,sendAllowed} = communication(m);
  if (!sendAllowed) reject(409);
  const key = digest(['review-notice',m.purchase.id]);
  const cases = db.collection('result_review_cases');
  const claim = await cases.updateOne({_id:m.purchase.id,status:'복구 완료','recovery.key':m.review.recovery.key,mail:null,
    reviewedIdentity:resultIdentity(m),revision:m.review.revision ?? {$exists:false}},
    {$set:{mail:{key,state:'pending',at:new Date()}},$inc:{revision:1}});
  if (claim.modifiedCount !== 1) reject(409);
  let sent = false;
  try {
    const result = await send(env,{to:m.user.email,subject:'[꿀꿀운세] 상담 결과 확인 안내',text:mailPreview,
      privateErrors:true,idempotencyKey:'review-recovery:'+key});
    sent = result?.ok === true;
  } finally {
    // A timeout can follow acceptance. Never re-send an ambiguous message.
    await cases.updateOne({_id:m.purchase.id,'mail.key':key},{$set:{'mail.state':sent ? 'sent' : 'unconfirmed','mail.at':new Date()},
      $push:pushEvent(caseEvent(actor,sent ? '안내 메일 발송' : '메일 발송 확인 필요'))});
  }
  if (!sent) reject(503);
}
