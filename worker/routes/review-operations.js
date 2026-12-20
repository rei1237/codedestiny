import { resultIdentity, reviewVersion } from '../lib/review-evidence.js';
import mongoose from 'mongoose';
import { connectDb } from '../lib/db.js';
import { scopeConnection } from '../lib/db-scope-connection.js';
import { allowedWrite, permissionsFor } from '../lib/operator-access.js';
import { reviewProducts } from '../../lib/records/review-products.mjs';
import { reviewStore, validReviewId } from '../lib/result-review-store.js';
import { reviewChapters } from '../lib/result-review-body.js';
import { reviewReading } from '../lib/review-reading.js';
import { extendedFormat, readStoredSections, addFormatChecks } from '../lib/review-stored-sections.js';
import { isStoredPaidResultRevoked } from '../lib/paid-result-revocation.js';
import { checkChapters, reject, queryOptions, reviewStates } from '../lib/review-assessment.js';
import { searchPurchases, findPurchase } from '../lib/review-purchases.js';
import { recoveryActions, communication, notify, recover, pushEvent, caseEvent } from '../lib/review-recovery.js';

const respond = (status,data={})=>Response.json(data,{status,headers:{
  'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'
}});
const rights = {search:'results.read',purchase:'results.read',review:'results.review',recover:'results.recover',notify:'results.recover'};

async function bodyOf(request) {
  const reader = request.body?.getReader();
  if (!reader) reject();
  const decoder = new TextDecoder();
  let size = 0, text = '';
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 8192) { await reader.cancel(); reject(413); }
    text += decoder.decode(value,{stream:true});
  }
  let body;
  try { body = JSON.parse(text+decoder.decode()); } catch { reject(); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) reject();
  return body;
}

async function open(env) {
  await connectDb(env);
  return scopeConnection() || mongoose.connection;
}

async function audit(db,actor,action,outcome,order,result) {
  // No customer search terms, user input, notes or result text in this collection.
  await db.collection('adminauditlogs').insertOne({
    actorUserId:new mongoose.Types.ObjectId(actor.userId),mode:actor.mode === 'owner' ? 'flower' : 'jwt',
    action:'result-review/'+action,outcome,createdAt:new Date(),meta:{order:order || null,id:result || null}
  });
}

export async function readReviewBody(m,store,db,requested=false) {
  const product = reviewProducts.find(p=>p.id === m.product);
  const id = m.item.resultId;
  const empty = {chapters:null,reason:'unavailable',checks:[]};
  if (!id || !m.accessEvidence || m.item.access !== '열람 가능' || m.conflict || m.revoked || !m.user || !m.settled || !m.library || !m.completed) return empty;
  if (product && !validReviewId(product,id)) return empty;
  if (!product && (!db || !extendedFormat(m.source.id))) return empty;
  const found = product ? await store.detail(product,id,m.row.userId,m.row.updatedAt) : await readStoredSections(db,m);
  if (!found) return empty;
  const chapters = product ? reviewChapters(product,found.row) : found.chapters;
  if (!chapters?.length) return empty;
  const decision = await store.decision(product?.id || m.source.id,id);
  const reading = reviewReading(chapters,found.row,product?.id || m.source.id,decision,requested);
  const safe = reading.chapters;
  if (!safe) return {...empty,...reading,reason:'privacy'};
  return {...reading,reason:null,checks:addFormatChecks(m.source,checkChapters(safe),safe,found.emptySubsections)};
}

function closingPermissions(m,inspected) {
  const canMarkReviewed=!!(m.user && !m.user.withdrawnAt && !m.conflict && m.settled && m.completed && m.library &&
    m.accessEvidence && !m.revoked && m.item.access==='열람 가능' &&
    m.item.issues.every(issue=>issue==='검수 후 결과 또는 이용 상태 변경') &&
    inspected?.maskReview!=='partial' && inspected?.chapters?.length && inspected.checks?.length && inspected.checks.every(c=>c.status!=='오류'));
  return {canMarkReviewed,canMarkRecovered:canMarkReviewed && !!m.review?.recovery && m.review.recovery.resultId===m.item.resultId};
}

export function detailView(m,body,canRecover,queueReady) {
  const {item,purchase:p,review,prepared,job,row} = m;
  const events = review?.events || [];
  const timeline = [
    {at:p.date,action:item.payment},
    {at:prepared?.admittedAt,action:'상담 신청 접수'},
    {at:job?.createdAt,action:'생성 작업 등록'},
    {at:row?.createdAt,action:'상담 기록 생성'},
    {at:row?.completedAt || job?.completedAt || row?.llmMeta?.completedAt || row?.generatedAt,action:'생성 완료 기록'},
    {at:row?.generationError?.at,action:'본문 생성 실패'},
    {at:m.openRequestedAt,action:'고객이 결과 열기 요청 · 본문 표시 여부 미확인'},
    {at:job?.status === 'review_required' && job.updatedAt,action:'생성 작업 중단 · 확인 필요'},
    {at:job?.mail?.sentAt,action:'완료 메일 발송 확인'},
    ...events.map(({at,action})=>({at,action}))
  ].filter(e=>e.at).sort((a,b)=>+new Date(b.at)- +new Date(a.at));
  const notes = events.filter(e=>e.note).map(e=>({at:e.at,text:e.note})).reverse();
  const actions = canRecover ? recoveryActions(m,queueReady) : [];
  const contact = communication(m);
  const checks = body.checks.length || !row?.expected ? body.checks :
    Array.from({length:Math.min(300,row.expected)},(_,i)=>({
      title:String(i+1)+'장',status:'확인 필요',issues:[i>=row.actual ? '장 수 부족 · 위치 확인 필요' : '본문 확인 필요']
    }));
  const options = [p.method];
  if (p.source.id === 'codex') options.push(p.featureKey.endsWith('-compat') ? '궁합판' : '개인판');
  const input = [];
  if (prepared) input.push('구매 당시 상담 신청 저장됨');
  if (row?.expected) input.push('예정된 장 '+row.expected+'개 · 저장된 장 '+row.actual+'개');
  if (job?.stalls > 0) input.push('진행 정체 '+job.stalls+'회');
  if (m.chapterPlan) input.push('저장된 진행 기록 '+m.chapterPlan.total+'개 중 '+m.chapterPlan.missing+'개 보완 필요');
  return {...item,...closingPermissions(m,body),version:reviewVersion(m),...body,checks,timeline,notes,actions,options,input,...contact,sendAllowed:canRecover && contact.sendAllowed};
}

export async function updateReview(db,actor,m,body,inspected=null) {
  const status = body.status || m.item.review;
  if (m.user?.withdrawnAt || !m.user || m.row?.deletedAt || m.row?.revokedAt || m.conflict) reject(409);
  const note = typeof body.note === 'string' ? body.note.trim() : '';
  if (!reviewStates.includes(status) || (body.note != null && typeof body.note !== 'string') ||
      note.length > 1000 || /(?:password|token|authorization|cookie|비밀번호|비밀키|주민번호|연락처|전화번호|생년월일|[A-Za-z0-9_-]{28,}|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f])/i.test(note) || (!note && status === m.item.review) ||
      /[<>@]|\d{6}[- ]?\d{7}|01\d[- .]?\d{3,4}[- .]?\d{4}|\d{4}[-./년]\s*\d{1,2}[-./월]\s*\d{1,2}|https?:|bearer\s/i.test(note)) reject();
  const closing = ['검수 완료','복구 완료'].includes(status);
  const {canMarkReviewed,canMarkRecovered}=closingPermissions(m,inspected);
  if (closing && !canMarkReviewed || status==='복구 완료' && !canMarkRecovered) reject(409);
  const at = new Date();
  const event = caseEvent(actor,status === m.item.review ? '관리자 메모 추가' : status,note,at);
  const result = await db.collection('result_review_cases').updateOne({_id:m.purchase.id,status:m.review?.status || null,revision:m.review?.revision ?? {$exists:false},updatedAt:m.review?.updatedAt || null},
    {$set:{status,updatedAt:at,reviewedIdentity:closing ? resultIdentity(m) : null},$inc:{revision:1},$push:pushEvent(event)},{upsert:!m.review});
  if (!result.modifiedCount && !result.upsertedCount) reject(409);
}

const dependencies = {open,audit,searchPurchases,findPurchase,revoked:isStoredPaidResultRevoked,reviewStore,notify,recover};
export async function runReview(request,env,actor,deps=dependencies) {
  const url = new URL(request.url);
  const action = /^\/api\/admin\/result-review\/(search|purchase|review|recover|notify)\/?$/.exec(url.pathname)?.[1];
  if (!action) return respond(404);
  if (request.method !== (action === 'purchase' ? 'GET' : 'POST')) return respond(405);
  const permissions = permissionsFor(env,actor);
  if (!permissions.includes(rights[action]) || !allowedWrite(request)) return respond(403);
  let db, order, result;
  try {
    const body = action === 'purchase' ? {id:url.searchParams.get('id')} : await bodyOf(request);
    const options = action === 'search' ? queryOptions(body) : null;
    if (!options && (typeof body.id !== 'string' || !/^(pay|pass|moon|toss):[A-Za-z0-9._:-]{1,180}$/.test(body.id))) reject(404);
    const connection = await deps.open(env);
    db = connection.db;
    let data = {ok:true};
    if (options) data = await deps.searchPurchases(db,options);
    else {
      const m = await deps.findPurchase(db,body.id);
      order = m.purchase.id;
      result = m.item.resultId;
      await deps.audit(db,actor,action,'attempted',order,result);
      if (m.row && !m.revoked && await deps.revoked(m.purchase.userId,m.purchase.featureKey,m.row)) {
        m.revoked = true;
        m.item.access = '열람 불가';
        m.openRequestedAt = null;
        m.item.viewed = '열람 여부 미확인';
        m.item.issues.push('이용 권한 회수 확인');
      }
      if (action !== 'purchase' && body.version !== reviewVersion(m)) reject(409);
      if (action === 'purchase') {
        const requested = url.searchParams.get('maskReview')==='1';
        if (requested && !permissions.includes('results.review')) reject(403);
        const detail = await readReviewBody(m,deps.reviewStore(db),db,requested);
        if (requested) await deps.audit(db,actor,'mask-'+(detail.maskReview || 'standard'),'granted',order,result);
        data = detailView(m,detail,permissions.includes('results.recover'),!!env.GGUL_DELIVERY_QUEUE);
      } else if (action === 'review') {
        const inspected = ['검수 완료','복구 완료'].includes(body.status || m.item.review)
          ? await readReviewBody(m,deps.reviewStore(db),db) : null;
        await updateReview(db,actor,m,body,inspected);
      } else {
        if (body.confirm !== true || m.revoked || m.conflict || !m.user) reject(409);
        if (action === 'notify') await deps.notify(db,env,actor,m);
        else await deps.recover(connection,env,actor,m,body.action);
      }
    }
    await deps.audit(db,actor,action,'granted',order,result);
    return respond(200,data);
  } catch (error) {
    if (db) await deps.audit(db,actor,action,'denied',order,result).catch(()=>{});
    return respond(error?.reviewStatus || (error?.code === 11000 ? 409 : 500));
  }
}

export async function reviewOperations(request,env,actor) {
  return runReview(request,env,actor);
}
