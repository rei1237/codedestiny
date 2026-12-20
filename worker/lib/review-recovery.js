import { canRestoreAccess, libraryRepair, restoreLibrary, restoreAccess, missingChapterPlan, grantKey, grantProjection, activeGrant } from './review-repairs.js';
import { receiptProjection } from './review-purchases.js';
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
      row.llmMeta?.deferredUsage || row.accessType !== 'paid') return [];
  if (canRestoreAccess(m)) return [{id:'access',label:'열람 권한 복구',impact:'지급 기록과 완료된 상담이 일치하는 단건 구매의 누락된 권한만 다시 연결합니다. 결제 금액과 이용권 잔액은 유지됩니다.'}];
  if (!m.accessEvidence || m.missingGrant) return [];
  if (libraryRepair(m,now)) return [{id:'library',label:'보관함 복구',impact:'구매 당시의 결과 번호 또는 저장 날짜 형식을 바로잡습니다. 상담 내용과 소유자는 유지됩니다.'}];
  const actions = [];
  if (m.completed && m.library && prepared?.state === 'admitted' && !prepared.resultRecordId &&
      (row.idempotencyKey === p.requestId || row.requestId === p.requestId)) {
    actions.push({id:'link',label:'결과 연결 복구',impact:'구매 당시 상담 신청에 같은 계정의 저장 결과 번호를 연결합니다. 본문과 결제 내역은 유지됩니다.'});
  }
  if (m.completed && m.library && job && ['pending','review_required'].includes(job.status)) {
    actions.push({id:'delivery',label:'결과 제공 상태 복구',impact:'저장된 결과와 보관함을 확인한 뒤 상담 작업을 완료로 표시합니다. 안내 메일은 발송되지 않습니다.'});
  }
  if (queueReady && !m.completed && !row.llmMeta?.supportRecovery && !row.llmMeta?.retryable?.settledAt &&
      !row.llmMeta?.retryable?.refundRequestedAt && job?.status === 'review_required' && !job.mail?.sentAt &&
      publicRetryState(row,now) && Object.hasOwn(resets,source.id) && !review?.retryAt && !['retry','chapters'].includes(review?.recovery?.action) &&
      (row.idempotencyKey === p.requestId || row.requestId === p.requestId) &&
      (!row.paymentId || p.evidence.includes(String(row.paymentId)))) {
    if (m.chapterPlan) actions.push({id:'chapters',label:'누락 챕터 재생성',impact:
      '저장된 '+m.chapterPlan.total+'개 작업 중 누락되거나 보완이 필요한 '+m.chapterPlan.missing+'개를 다시 요청합니다. 저장된 정상 부분을 남긴 채 이어갑니다. 최종 품질 검사에서 문구가 달라질 수 있습니다. 모델 호출 비용은 실행량에 따라 달라지며 고객 추가 결제와 자동 메일은 없습니다.'});
    else actions.push({id:'retry',label:'생성 작업 재시도',impact:'저장된 장은 유지하고 실패한 작업을 이어갑니다. 모델 호출 비용이 발생할 수 있으며 정확한 금액은 실행 전에 알 수 없습니다. 고객 추가 결제와 자동 메일은 없습니다.'});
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
  const reset = ['retry','chapters'].includes(action) ? await resets[source.id]() : null;
  const session = await connection.startSession();
  try {
    await session.withTransaction(async()=>{
      // Recheck the funding receipt, owner and exact result version in the same snapshot.
      const uid = new mongoose.Types.ObjectId(p.userId);
      const valid = await db.collection(models.Payment.collection.collectionName).findOne({
        _id:new mongoose.Types.ObjectId(p.id.slice(4)),userId:uid,featureKey:p.featureKey,requestId:p.requestId,
        merchantUid:p.merchantUid || null,purchaseType:{$ne:'GIFT'},'pricingSnapshot.fulfillmentType':{$ne:'service_pack'},
        status:{$in:['paid','success','fulfilled']},orderState:{$nin:['CANCELLED','PARTIAL_CANCELLED']},
        'pricingSnapshot.unlockRevoked':{$ne:true},'metadata.unlockRevoked':{$ne:true},
        refundedAt:null,refundLock:null,refundRequestedAt:null,deletedAt:null,revokedAt:null,removedAt:null,archivedAt:null,withdrawnAt:null,erasedAt:null,anonymizedAt:null
      },{projection:action==='access' ? receiptProjection : {_id:1},session});
      if (!valid || !await db.collection(models.User.collection.collectionName).findOne({_id:uid,status:'active',withdrawnAt:null},{projection:{_id:1},session})) reject(409);
      const col = db.collection(models[source.model].collection.collectionName);
      const identity = {_id:row._id,userId:row.userId,updatedAt:row.updatedAt,status:row.status,deletedAt:null,revokedAt:null,removedAt:null,
        refundedAt:null,refundLock:null,refundRequestedAt:null,archivedAt:null,withdrawnAt:null,erasedAt:null,anonymizedAt:null};
      const fresh = await col.findOne(identity,{session,...(reset ? {} : {projection:{userId:1,accessType:1,accessSource:1,status:1,
        createdAt:1,updatedAt:1,refundStatus:1,'passRefund.refundedAt':1,'billingRefund.refundedAt':1,'llmMeta.deliveryRefund':1,
        'llmMeta.refundEligibleAt':1,'llmMeta.billingCleanupPending':1,'llmMeta.deferredUsage':1,paymentId:1,idempotencyKey:1,requestId:1,orderId:1,
        merchantUid:1,[source.idField]:1,'llmMeta.requestId':1,'llmMeta.access.paymentId':1,'metadata.accessEntitlementId':1}})});
      if (!fresh || !fundingEvidence(p,fresh,prepared)?.request || fresh.accessType !== 'paid') reject(409);
      if (fresh.accessSource==='toss' || fresh.llmMeta?.refundEligibleAt || fresh.llmMeta?.billingCleanupPending ||
          fresh.llmMeta?.deferredUsage || fresh.llmMeta?.deliveryRefund || fresh.passRefund?.refundedAt || fresh.billingRefund?.refundedAt ||
          fresh.refundStatus && !['none','not_requested'].includes(fresh.refundStatus)) reject(409);
      const rights = await db.collection('payment_entitlements').find({$or:[{orderId:p.orderId},{_id:grantKey(p.orderId)}]},
        {session,projection:grantProjection}).limit(2).toArray();
      if (rights.length>1 || rights.some(r=>String(r.userId)!==p.userId || r.featureKey!==p.featureKey || p.expectsGrant && !activeGrant(p,r)) ||
          (await revokedBatch(db,[m],session)).has(p.id)) reject(409);
      if (action==='access') {
        if (rights.length || !canRestoreAccess({...m,row:fresh})) reject(409);
      } else if (p.expectsGrant && !rights.length || !accessProof({...m,row:fresh},rights[0])) reject(409);
      if (action==='access' || action==='library') {
        if (!await db.collection('ggul_delivery_jobs').findOne({_id:job._id,userId:p.userId,service:p.delivery,recordId:m.recordId,
          status:'completed',updatedAt:job.updatedAt},{session,projection:{_id:1}}) ||
          !await db.collection('ggul_prepared_deliveries').findOne({_id:prepared._id,userId:p.userId,featureKey:p.featureKey,
            requestId:p.requestId,service:p.delivery,state:'admitted',resultRecordId:m.recordId,updatedAt:prepared.updatedAt},
            {session,projection:{_id:1}})) reject(409);
      }
      if (reset && (fresh.llmMeta?.supportRecovery || fresh.llmMeta?.retryable?.settledAt || fresh.llmMeta?.retryable?.refundRequestedAt ||
          fresh.llmMeta?.quality?.ok===true || source.id==='life-book' && fresh.llmMeta?.reportJson ||
          source.id==='saju-compat-premium' && fresh.result ||
          missingChapterPlan(source,fresh)?.signature!==m.chapterPlan?.signature)) reject(409);
      const evt = caseEvent(actor,selected.label,'',now);
      const recovery = {action,key,resultId:String(row._id),at:now};
      const cases = db.collection('result_review_cases');
      const previous = await cases.findOne({_id:p.id},{session,projection:{recovery:1,revision:1,updatedAt:1,retryAt:1,accessRestoredAt:1,libraryRestoredAt:1}});
      if (previous?.revision !== m.review?.revision || String(previous?.updatedAt) !== String(m.review?.updatedAt)) reject(409);
      if (previous?.recovery?.key === key || reset && (previous?.retryAt || ['retry','chapters'].includes(previous?.recovery?.action)) ||
          action==='access' && previous?.accessRestoredAt || action==='library' && previous?.libraryRestoredAt) reject(409);

      const evidence={};
      if (action==='access') {
        await restoreAccess(db,session,m,valid,fresh,now);
        evidence.accessRestoredAt=now;
      } else if (action==='library') {
        evidence.libraryRestoredAt=now;
        recovery.fields=await restoreLibrary(col,session,m,fresh,identity,now);
      } else if (action === 'link') {
        const changed = await db.collection('ggul_prepared_deliveries').updateOne({
          _id:prepared._id,userId:p.userId,requestId:p.requestId,featureKey:p.featureKey,updatedAt:prepared.updatedAt,
          state:'admitted',resultRecordId:{$in:[null,'']}
        },{$set:{resultRecordId:m.recordId,updatedAt:now}},{session});
        if (changed.modifiedCount !== 1) reject(409);
      } else {
        if (reset) {
          evidence.retryAt=now;
          if (m.chapterPlan) recovery.missing=m.chapterPlan.missing;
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
      await cases.updateOne({_id:p.id},{$set:{...evidence,status:reset ? '검수 중' : '추가 확인 필요',recovery,reviewedIdentity:null,updatedAt:now},$inc:{revision:1},$push:pushEvent(evt)},{session,upsert:true});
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
