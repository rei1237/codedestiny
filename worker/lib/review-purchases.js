import { grantKey, grantProjection, activeGrant, previousGrant, missingChapterPlan } from './review-repairs.js';
import { fundingEvidence, accessProof, revokedBatch, resultIdentity } from './review-evidence.js';
import {createHash} from 'node:crypto';
import mongoose from 'mongoose';
import * as models from './models.js';
import { RECORD_SERVICES, recordService } from '../../lib/records/service-registry.js';
import { reviewProducts } from '../../lib/records/review-products.mjs';
import { HD_REPORT_SECTIONS, HD_REPORT_VERSION } from './human-design-report-contract.js';
import { SAJU_COMPAT_PREMIUM_GROUPS } from './saju-compat-premium-prompt.js';
import { isChatFeatureKey } from '../../lib/fortune/chat-products.js';
import { PREPARED_PRODUCTS, consultationChannel, canonicalPaidIntentFeatureKey } from '../payments/consultation-products.js';
import { resolveProduct } from '../payments/catalog.js';
import { getMasterLoveCodexPlan, MASTER_LOVE_CODEX_CHAPTERS_V2 } from './master-love-codex-prompt.mjs';
import { getMasterLoveCodexCompatPlan } from './master-love-codex-compat-prompt.mjs';
import { codexDedupedChapterFloor } from './master-love-codex-quality.js';
import { sourceCondition } from './record-library.js';
import { safeKey, reject, assess, page } from './review-assessment.js';

const hash = values => createHash('sha256').update(JSON.stringify(values)).digest('hex');
const oid = value => /^[a-f0-9]{24}$/i.test(String(value)) ? new mongoose.Types.ObjectId(String(value)) : null;
const keys = fields => Object.fromEntries(fields.split(' ').map(key=>[key,1]));
const collection = name => models[name].collection.collectionName;
const receipts = {
  pay:{model:'Payment',where:{purchaseType:{$ne:'GIFT'},'pricingSnapshot.fulfillmentType':{$ne:'service_pack'}},date:'createdAt'},
  pass:{model:'PointHistory',where:{kind:'deduct','metadata.accessMethod':{$in:['FAMILY','PASS','SERVICE_PACK']}},date:'createdAt'},
  moon:{model:'MonthlyCreditLedger',where:{type:'MONTHLY_CREDIT_SPEND',settledAt:{$type:'date'},sourceId:{$not:/^order-discount:/}},date:'createdAt'},
  toss:{name:'toss_purchases',where:{environment:'DEFAULT'},date:'verifiedAt'}
};
export const receiptProjection = keys('_id pricingSnapshot.billingType pricingSnapshot.priceKRW metadata.purchaseGrantVersion metadata.reviewGrantRestoredAt entitlementGrantedAt accessType refundedAt refundStatus refundLock refundRequestedAt deletedAt revokedAt removedAt erasedAt archivedAt anonymizedAt withdrawnAt merchantUid impUid userId ownerId featureKey serviceKey productId serviceId paymentType paymentMethod pricingSnapshot.productName pricingSnapshot.fulfillmentType pricingSnapshot.unlockRevoked consultationDispatch.state purchaseType paymentAmount approvedPriceKRW orderState status requestId sourceId metadata.requestId metadata.orderId metadata.accessMethod metadata.refundedForServiceExecution metadata.monthlyCreditRefundedForServiceExecution metadata.unlockRevoked paidAt verifiedAt createdAt reportId sessionId executionId');
const yn = {id:'yn',name:'영냥이',collection:'yeongnyangi_requests',idField:'_id'};
const related = {
  'sukuyo-compatibility-ai':'sukuyo-compat','palm-reading-general':'executions','compat-saju-compatibility':'executions',
  'master-love-codex-compat':'codex', 'life-fortune-ai-consultation':'life-book',
  'heukwol-warning-consultation':'executions','tarot-celestial-harmony':'executions',
  'premium-naming-prompt':'paid-results','saju_ai_question_prompt':'paid-results'
};
export function normalizePurchase(kind, r) {
  const key = safeKey(r.featureKey || r.serviceKey);
  const userId = String(r.userId || r.ownerId || '');
  const requestId = r.requestId || r.metadata?.requestId || r.sourceId || '';
  if (!key || !oid(userId) || !safeKey(r._id) || r.purchaseType === 'GIFT' || r.pricingSnapshot?.fulfillmentType === 'service_pack') return null;
  const channel = consultationChannel({...r,requestId,featureKey:key}) || (key === 'compat-saju-compatibility' ? 'narrative' : '');
  const isYn = key.startsWith('yeongnyangi-') || (kind === 'toss' && r.serviceId === 'yeongnyangi' && !channel);
  const source = isYn ? yn : channel === 'fortune' || isChatFeatureKey(key) && key !== 'fortune-chat-consultation' ? recordService('chat-consultation') : channel === 'narrative' ? recordService('executions') :
    key.startsWith('fortune-tea-house-') ? recordService('tea') : recordService(related[key]) ||
      RECORD_SERVICES.find(s=>s.featureKey === key && s.group !== 'chart');
  let label = '';
  try { label = resolveProduct({featureKey:key}).label; } catch { /* discontinued catalog item */ }
  if (!source || source.id === 'saju-bundle' || source.id === 'legacy-naming') return null;
  const service = String(r.pricingSnapshot?.productName || label || source.name).slice(0,120);
  const speakers = {'new-year':'네오','life-book':'윤달',codex:'마스터',karma:'네오 · 서한비',
    'love-secret':'연이 · 서한비',vedic:'윤달',astrology:'윤달',ziwei:'무성','ziwei-deep':'무성','sukuyo-compat':'서한비',
    fusion:'네오 · 연이 · 윤달 · 무성 · 서한비'};
  const master = (key === 'palm-reading-general' ? '연이' : speakers[source.id]) || (isYn ? '영냥이' : source.character === 'yeoni' || /^연이/.test(service) ? '연이' :
    source.character === 'neo' || /^네오/.test(service) ? '네오' : '미확인');
  const cancelled = ['cancelled','canceled'].includes(r.status) || r.orderState === 'CANCELLED';
  const refunded = ['refunded','REFUNDED'].includes(r.status) || r.metadata?.refundedForServiceExecution ||
    r.metadata?.monthlyCreditRefundedForServiceExecution || r.metadata?.unlockRevoked || r.pricingSnapshot?.unlockRevoked;
  const payment = cancelled ? '취소' : r.orderState === 'PARTIAL_CANCELLED' ? '부분 취소' : refunded ? '환불' :
    kind !== 'pay' || ['paid','success','fulfilled'].includes(r.status) ? '결제 완료' : r.status === 'failed' ? '미결제' : '결제 대기';
  const method = {pass:r.metadata?.accessMethod === 'SERVICE_PACK' ? '묶음 이용권' : '이용권', moon:'월정석',toss:'앱인토스',
    pay:({card_general:'카드',card:'카드',kakaopay:'카카오페이',paypal:'PayPal',naverpay:'네이버페이'})[r.paymentMethod] || '단건 결제'}[kind];
  const delivery = source.id === 'executions' && channel === 'narrative' ? 'paid-narrative' : PREPARED_PRODUCTS[key];
  const id = kind+':'+r._id;
  const orderId = safeKey(r.merchantUid || r.metadata?.orderId || r._id);
  const amount = kind === 'pay' ? r.paymentAmount : kind === 'toss' ? r.approvedPriceKRW : null;
  const derivedKey = !requestId ? null : channel === 'narrative' ? 'paid-narrative:'+hash([userId,canonicalPaidIntentFeatureKey(key),requestId])
    : key === 'palm-reading-general' ? 'palm-analysis:'+hash([userId,requestId]) : null;
  return {kind,id,source,orderId,service,featureKey:key,userId,master,method,payment,requestId,delivery,
    productId:r.productId, originalGrantAt:kind==='pay' ? previousGrant(r) : null,
    expectsGrant:kind==='pay' && r.paymentType==='digital_content' && r.pricingSnapshot?.billingType==='per_use',
    removed:!!(r.refundedAt || r.refundLock || r.refundRequestedAt || r.deletedAt || r.revokedAt || r.removedAt ||
      r.erasedAt || r.archivedAt || r.anonymizedAt || r.withdrawnAt),
    receiptId:String(r._id),merchantUid:r.merchantUid,transactionId:r.impUid,executionId:r.executionId,derivedKey,
    date:r.paidAt || r.verifiedAt || r.createdAt, dispatch:r.consultationDispatch?.state,
    amount:Number.isFinite(amount) ? amount : null,
    preparedId:channel === 'prepared' && requestId ? hash([userId,key,requestId]) : null,
    evidence:[r._id,r.merchantUid,r.impUid,requestId,r.reportId,r.sessionId,r.executionId,
      ...(/^(yn|fc)-[a-f0-9]{64}$/.test(requestId) ? [requestId.slice(3)] : []),
      derivedKey
    ].filter(Boolean).map(String)};
}

const paths = ['_id','id','idempotencyKey','requestId','orderId','paymentId','merchantUid','resultId','executionId','executionKey','sessionId',
  'billingRequestId','transactionId','deliveryRequestId','sourceTransactionId','passEvidenceId','moonstoneLedgerId','paymentClaimOrderId',
  'perUseEvidenceId','llmMeta.requestId','llmMeta.transactionId','llmMeta.access.purchaseId','llmMeta.access.evidenceId','llmMeta.access.paymentId','attemptId','reportId','purchaseId','payment.requestId','payment.paymentId'];
const field = (r,path) => path.split('.').reduce((a,k)=>a?.[k],r);
const size = path => ({$cond:[{$isArray:'$'+path},{$size:'$'+path},0]});
const has = path => ({$not:[{$in:[{$type:'$'+path},['missing','null']]}]});
const bodyBySource = {
  astrology:['messages'],vedic:['messages'],ziwei:['messages'],'sukuyo-compat':['messages'],
  neo:['initialBriefing'],'saju-compat-premium':['result.chapters'],
  'new-year':['llmMeta.sections'], 'life-book':['llmMeta.reportJson.chapters'], codex:['chapters'], fusion:['result.finalVerdict'],
  yn:['chapters'],'chat-consultation':['chapters'], executions:['metadata.result','metadata.archive','metadata.palmResult','metadata.paidNarrative.parts'],
  'paid-results':['result.report','result.namingPrompt','result.result','result.content','result.text','result.sajuAi']
};
// chapterManifest is computed by record-library, not stored on a codex session.
// Project lengths and stable chapter IDs only; a list query must not fetch the book.
const codexMetadata = {
  chapterPlanVersion:'$deliveryMeta.chapterPlanVersion',
  chapterIds:'$deliveryMeta.manifest.chapterIds',
  lengthPolicy:'$deliveryMeta.lengthPolicy',
  chapterManifest:{$map:{
    input:{$cond:[{$isArray:'$chapters'},'$chapters',[]]},as:'chapter',
    in:{id:'$$chapter.id',ok:'$$chapter.ok',chars:{$strLenCP:{$trim:{input:{$let:{
      vars:{text:{$ifNull:['$$chapter.body','$$chapter.content']}},
      in:{$cond:[{$eq:[{$type:'$$text'},'string']},'$$text','']}
    }}}}}}
  }}
};
const soloPlan=getMasterLoveCodexPlan().chapters;
const compatPlan=getMasterLoveCodexCompatPlan().chapters;
function countCodexChapters({chapterPlanVersion,chapterIds,lengthPolicy,chapterManifest,...row}) {
  const compact = row.mode!=='compat' && Number(chapterPlanVersion)===2;
  const plan = row.mode==='compat' ? compatPlan : compact ? MASTER_LOVE_CODEX_CHAPTERS_V2 : soloPlan;
  // A valid purchase-time manifest can be shorter than today's catalogue.
  const pinned = new Set(Array.isArray(chapterIds) ? chapterIds : []);
  const selected = plan.filter(spec=>pinned.has(spec.id));
  const expected = selected.length && selected.length===pinned.size ? selected : plan;
  const lengths = new Map();
  for (const chapter of chapterManifest || []) {
    if (chapter.ok!==false && chapter.chars>0)
      lengths.set(chapter.id,Math.max(lengths.get(chapter.id) || 0,chapter.chars));
  }
  const shortAllowed = compact || lengthPolicy==='bounded-repair-v1';
  const actual = expected.filter(spec=>(lengths.get(spec.id) || 0) >= (shortAllowed ? 1 : codexDedupedChapterFloor(spec))).length;
  return {...row,expected:expected.length,actual,hasBody:lengths.size>0};
}

// A new report has 18 placeholders before the first body is saved. Return
// only verified section keys and the contract version in purchase queries.
const humanDesignMetadata = {
  contractVersion:1,
  readyKeys:{$map:{
    input:{$filter:{
      input:{$cond:[{$isArray:'$sections'},'$sections',[]]},as:'part',
      cond:{$and:[
        {$in:['$$part.status',['ok','degraded']]},
        {$ne:[{$trim:{input:{$cond:[{$eq:[{$type:'$$part.body'},'string']},'$$part.body','']}}},'']}
      ]}
    }},
    as:'part',in:'$$part.key'
  }}
};
export function countHumanDesignSections({contractVersion,readyKeys,...row}) {
  const present=new Set(readyKeys || []);
  const actual=HD_REPORT_SECTIONS.filter(spec=>present.has(spec.key)).length;
  const known=contractVersion===HD_REPORT_VERSION;
  return {...row,expected:known ? HD_REPORT_SECTIONS.length : 0,actual,
    hasBody:known ? actual>0 : present.size>0,incomplete:row.incomplete || !known};
}

function shape(source) {
  const manifest = ['yn','chat-consultation'].includes(source.id) ? 'snapshot.manifest' : 'chapterManifest';
  const assistant = ['astrology','vedic','ziwei','sukuyo-compat'].includes(source.id);
  const hasAnswer = {$gt:[{$size:{$filter:{input:{$cond:[{$isArray:'$messages'},'$messages',[]]},as:'reply',
    cond:{$and:[{$eq:['$$reply.role','assistant']},{$eq:[{$type:'$$reply.content'},'string']},{$ne:['$$reply.content','']}]}}}},0]};
  const hasNewYearBody = {$or:[hasAnswer,{$gt:[{$size:{$filter:{
    input:{$cond:[{$isArray:'$llmMeta.sections'},'$llmMeta.sections',[]]},as:'part',
    cond:{$and:[{$eq:[{$type:'$$part.text'},'string']},{$ne:['$$part.text','']},{$ne:['$$part.ok',false]},{$ne:['$$part.truncated',true]}]}
  }}},0]}]};
  const body = bodyBySource[source.id] || ['result','llmMeta.sections','llmMeta.reportJson','sections','chapters','report','resultText'];
  return {...keys([...paths,'userId','featureId','featureKey','state','status','premiumStatus','llmMeta.completedAt','generatedAt','generationError.code','generationError.at','llmMeta.retryable.settledAt','llmMeta.retryable.refundRequestedAt','generationStatus','deliveryStatus',
    'stage','mode','accessMethod','perUseSource','accessType','accessSource','persona','createdAt','updatedAt','completedAt','deletedAt','revokedAt','refundedAt','refundLock','refundRequestedAt','removedAt','erasedAt','archivedAt','anonymizedAt','withdrawnAt',
    'refundStatus','llmMeta.deliveryRefund.status','generationCheckpoint.deliveryRefund.status','billingRefund.refundedAt','passRefund.refundedAt',
    'llmMeta.deferredUsage','llmMeta.supportRecovery.active','llmMeta.billingCleanupPending','llmMeta.retryable.refundAt','llmMeta.refundEligibleAt','snapshot.product.domain','snapshot.product.readingKind','completionMailSentAt',
    'metadata.accessEntitlementId','consultationType','llmMeta.input.consultationType'].join(' ')),
    ...(source.id==='codex' ? codexMetadata : source.id==='human-design' ? humanDesignMetadata : {
      expected:source.id === 'saju-compat-premium' ? {$literal:SAJU_COMPAT_PREMIUM_GROUPS.length} : size(manifest),
      actual:size(source.id === 'saju-compat-premium' ? 'result.chapters' : 'chapters')
    }),
    incomplete:{$or:[{$eq:['$result.expertMeta.complete',false]},{$eq:['$storageStatus','failed']}]},
    storageFailed:{$eq:['$storageStatus','failed']},
    hasBody:source.id==='new-year' ? hasNewYearBody : assistant ? hasAnswer :
      {$or:body.map(p=>({$cond:[{$isArray:'$'+p},{$gt:[size(p),0]},{$and:[has(p),{$ne:['$'+p,'']},{$ne:['$'+p,{}]}]}]}))}};
}
const read = (db,name,query,projection,limit=500) => db.collection(name).find(query,{projection,maxTimeMS:4000}).limit(limit).toArray();
const getSource = (db,s) => db.collection(s.collection || collection(s.model));
const values = v => [...new Set(v.filter(Boolean))];
const ids = strings => [...strings,...strings.map(oid).filter(Boolean)];

export function matchRow(p, rows, prepared) {
  const strong = prepared?.resultRecordId;
  const candidates = rows.filter(row=>paths.some(k=>{
    const token = String(field(row,k) || '');
    return token && (p.evidence.includes(token) || strong && k === p.source.idField && token === strong);
  }));
  const valid = candidates.filter(row=> fundingEvidence(p,row,prepared) &&
    (!(row.featureKey || row.featureId) || canonicalPaidIntentFeatureKey(row.featureKey || row.featureId) === canonicalPaidIntentFeatureKey(p.featureKey)) &&
    (p.source.id !== 'yn' || !row.persona) &&
    (p.source.id !== 'codex' || (row.mode === 'compat') === (p.featureKey === 'master-love-codex-compat')) &&
    (p.source.id !== 'life-book' || (row.consultationType === 'lifeFortune' || row.llmMeta?.input?.consultationType === 'lifeFortune') === (p.featureKey === 'life-fortune-ai-consultation')));
  if (valid.length && candidates.some(row=>row !== valid[0] && String(row.userId) === p.userId &&
      (p.requestId && [row.requestId,row.idempotencyKey].includes(p.requestId) || p.orderId === row.orderId))) return {conflict:'동일 구매에 결과 여러 건 연결'};
  if (valid.length > 1) return {conflict:'동일 구매에 결과 여러 건 연결'};
  if (!valid.length && candidates.length) return {conflict:'소유자·서비스·결과 연결 불일치 의심'};
  return {row:valid[0]};
}

async function loadRecords(db, group, prepared) {
  const source = group[0].source;
  const tokens = ids(values(group.flatMap(p=>[...p.evidence,prepared.get(p.id)?.resultRecordId])));
  const owners = ids(values(group.map(p=>p.userId)));
  const query = {$and:[{userId:{$in:owners}},{$or:paths.map(key=>({[key]:{$in:tokens}}))}]};
  const col = getSource(db,source);
  const projected = await col.aggregate([{$match:query},{$limit:group.length*3+1},{$project:shape(source)}],{maxTimeMS:5000}).toArray();
  if (projected.length > group.length*3) reject(409);
  const rows = source.id==='codex' ? projected.map(countCodexChapters) :
    source.id==='human-design' ? projected.map(countHumanDesignSections) : projected;
  const visible = source.id !== 'yn' && rows.length ? await col.find({$and:[{_id:{$in:rows.map(r=>r._id)}},sourceCondition(source)]},
    {projection:{_id:1},maxTimeMS:3000}).toArray() : [];
  const allowed = new Set(visible.map(r=>String(r._id)));
  return group.map(p=>{
    const prep = prepared.get(p.id);
    const match = matchRow(p,rows,prep);
    const row = match.row;
    const productId = source.id === 'yn' ? 'yn-'+row?.snapshot?.product?.domain : source.id;
    const product = reviewProducts.find(v=>v.id === productId)?.id;
    if (row?.persona === 'yeoni' || row?.persona === 'neo') p.master = row.persona === 'yeoni' ? '연이' : '네오';
    const recordId = safeKey(row?.[source.id === 'paid-results' ? 'executionId' : source.idField] || prep?.resultRecordId);
    const jobId = p.delivery && recordId ? hash([p.delivery,p.userId,recordId]) : null;
    const eligibleSource = source.id === 'yn' ? !!(row?.snapshot?.product?.readingKind === 'single' && !row?.persona && row?.state === 'COMPLETED') :
      allowed.has(String(row?._id));
    const library = eligibleSource && (source.id==='yn' || (row.createdAt == null ||
      row.createdAt instanceof Date && +row.createdAt<=Date.now()) && !(source.idField==='id' && prep?.resultRecordId && !row.id));
    return {purchase:p,source,prepared:prep,product,recordId,jobId,eligibleSource,library,...match};
  });
}

const byId = rows => new Map(rows.map(r=>[String(r._id),r]));
async function enrich(db, purchases, detail) {
  if (!purchases.length) return [];
  const userIds = values(purchases.map(p=>p.userId)).map(oid);
  const preparedIds = values(purchases.map(p=>p.preparedId));
  const users = byId(await read(db,collection('User'),{_id:{$in:userIds}},detail ? {_id:1,status:1,withdrawnAt:1,email:1} : {_id:1,status:1,withdrawnAt:1}));
  const review = byId(await read(db,'result_review_cases',{_id:{$in:purchases.map(p=>p.id)}},
    detail ? keys('status events mail recovery retryAt accessRestoredAt libraryRestoredAt revision updatedAt reviewedIdentity') : keys('status recovery.resultId reviewedIdentity')));
  const prep = preparedIds.length ? byId(await read(db,'ggul_prepared_deliveries',{_id:{$in:preparedIds}},
    keys('userId featureKey requestId state service resultRecordId createdAt updatedAt admittedAt'))) : new Map();
  const linked = new Map(), groups = new Map();
  for (const p of purchases) {
    const intent = prep.get(p.preparedId);
    if (intent && intent.userId === p.userId && intent.featureKey === p.featureKey && intent.requestId === p.requestId && intent.service === p.delivery)
      linked.set(p.id,intent);
    if (!groups.has(p.source.id)) groups.set(p.source.id,[]);
    groups.get(p.source.id).push(p);
  }
  const matches = [], batches = [...groups.values()];
  for (let i=0;i<batches.length;i+=3) {
    matches.push(...(await Promise.all(batches.slice(i,i+3).map(group=>loadRecords(db,group,linked)))).flat());
  }
  const jobs = byId(await read(db,'ggul_delivery_jobs',{_id:{$in:values(matches.map(m=>m.jobId))}},
    keys('service userId recordId status code stalls mail.sentAt mail.skipped mail.leaseUntil leaseUntil queuedUntil updatedAt createdAt lastProgressAt completedAt lastViewedAt expiresAt')));
  const orderIds=purchases.filter(p=>p.kind==='pay').map(p=>p.orderId);
  const rights = await read(db,'payment_entitlements',{$or:[{orderId:{$in:orderIds}},{_id:{$in:orderIds.map(grantKey)}}]},grantProjection,501);
  if (rights.length>500) reject(409);
  const blocked = await revokedBatch(db,matches);
  return matches.map(m=>{
    const p = m.purchase;
    const job = jobs.get(m.jobId);
    if (job && job.userId === p.userId && job.service === p.delivery && job.recordId === m.recordId) m.job = job;
    const grantId = p.kind==='pay' && String(grantKey(p.orderId));
    const grants = grantId ? rights.filter(r=>r.orderId === p.orderId || String(r._id)===grantId) : [];
    const right = grants.find(r=>String(r.userId) === p.userId && r.featureKey === p.featureKey);
    if (p.kind === 'pay' && grants.length && (grants.length !== 1 || !right || p.expectsGrant && !activeGrant(p,right))) m.conflict = '이용 권한 소유자·서비스 확인 필요';
    if (blocked.has(p.id)) m.conflict = '구매 취소 또는 이용 권한 회수 확인';
    m.user = users.get(p.userId);
    if (m.user?.status && m.user.status !== 'active') m.user = null;
    m.review = review.get(p.id);
    m.right=right;
    m.missingGrant=!!p.expectsGrant && !grants.length;
    m.accessEvidence = accessProof(m,right);
    if (right?.status === 'refunded') m.conflict = '이용 권한 환불 확인';
    if (m.review?.recovery?.resultId && m.review.recovery.resultId !== String(m.row?._id)) m.conflict = '복구 대상 변경 확인';
    const result = {...m,...assess(p,m)};
    if (['검수 완료','복구 완료'].includes(result.item.review) && m.review?.reviewedIdentity !== resultIdentity(result)) {
      result.item.review = '추가 확인 필요';
      result.item.issues.push('검수 후 결과 또는 이용 상태 변경');
      result.flags.reviewed = result.flags.recovered = false;
      result.flags.pending = true;
    }
    return result;
  });
}

function receiptCollection(db, spec) { return db.collection(spec.name || collection(spec.model)); }

export async function findPurchase(db,id) {
  const parts = /^(pay|pass|moon|toss):([A-Za-z0-9._:-]{1,180})$/.exec(id);
  if (!parts) reject(404);
  const [,kind,key] = parts;
  const spec = receipts[kind];
  const row = await receiptCollection(db,spec).findOne({...spec.where,_id:kind === 'toss' ? key : oid(key)},
    {projection:receiptProjection,maxTimeMS:3000});
  const p = row && normalizePurchase(kind,row);
  if (!p || p.id !== id) reject(404);
  const [detail] = await enrich(db,[p],true);
  if (detail.job?.status==='review_required' && detail.row?.status==='generation_failed' &&
      detail.accessEvidence && !detail.revoked && !detail.conflict && p.kind==='pay' &&
      ['saju-compat-premium','life-book','new-year'].includes(detail.source.id)) {
    const finalGuard=detail.source.id==='life-book' ? {'llmMeta.reportJson':null} :
      detail.source.id==='new-year' ? {'llmMeta.quality.ok':{$ne:true}} : {result:null};
    const checkpoint=detail.source.id==='new-year' ? 'llmMeta.savedSections' :
      detail.source.id==='life-book' ? 'llmMeta.plan llmMeta.sections' : 'llmMeta.groups';
    const progress=await getSource(db,detail.source).findOne({_id:detail.row._id,userId:detail.row.userId,
      updatedAt:detail.row.updatedAt,status:'generation_failed','llmMeta.resumeBody':{$type:'object'},...finalGuard},
      {projection:keys(checkpoint),maxTimeMS:3000});
    if (progress) detail.chapterPlan=missingChapterPlan(detail.source,{...detail.row,
      llmMeta:{...detail.row.llmMeta,...progress.llmMeta,resumeBody:true}});
  }
  return detail;
}

export async function searchPurchases(db,options) {
  const {q,dates,sort} = options;
  const text = q.toLowerCase();
  const users = q ? await read(db,collection('User'),{$or:[{email:text},{nicknameDisplay:q},...(oid(q) ? [{_id:oid(q)}] : [])]}, {_id:1},101) : [];
  const userIds = new Set(users.map(r=>String(r._id)));
  const limit = 100;
  const {edge} = options;
  const dir = sort === 'oldest' ? 1 : -1;
  const op = dir === 1 ? '$gt' : '$lt';
  const batch = [];
  let truncated = users.length > 100;
  const rows = [];
  for (const [kind,spec] of Object.entries(receipts)) {
    const query = {...spec.where,[spec.date]:dates};
    if (userIds.size) query[kind==='toss' ? 'ownerId' : 'userId'] = {$in:users.map(r=>r._id)};
    if (edge) {
      const stamp = new Date(edge.time);
      const edgeKind = edge.id.split(':')[0];
      const edgeKey = edge.id.slice(edgeKind.length+1);
      const same = {[spec.date]:stamp};
      if (kind === edgeKind) same._id = {[op]:kind === 'toss' ? edgeKey : oid(edgeKey)};
      query.$or = [{[spec.date]:{[op]:stamp}},...(kind === edgeKind || (kind > edgeKind ? 1 : -1)*dir > 0 ? [same] : [])];
    }
    const records = await receiptCollection(db,spec).find(query,{projection:receiptProjection,maxTimeMS:5000})
      .sort({[spec.date]:dir,_id:dir}).limit(limit+1).toArray();
    for (const r of records) batch.push({raw:r,kind,time:+new Date(r[spec.date]),id:kind+':'+r._id});
  }
  // Merge four indexed receipt windows by source timestamp, then apply delivery
  // filters to bounded metadata. Do not drop rows beyond the first window.
  batch.sort((a,b)=>dir * (a.time - b.time || (a.id === b.id ? 0 : a.id < b.id ? -1 : 1)));
  truncated ||= !!edge || batch.length > limit;
  const window = batch.slice(0,limit);
  for (const entry of window) {
    const purchase = normalizePurchase(entry.kind,entry.raw);
    if (purchase) rows.push(purchase);
  }
  const enriched = await enrich(db,rows,false);
  const output = page(enriched.filter(m=>{
    const p = m.purchase;
    return !q || userIds.has(p.userId) || [p.id,p.orderId,p.featureKey,p.service,m.item.resultId,m.recordId,...p.evidence].some(s=>String(s || '').toLowerCase().includes(text));
  }),options,truncated);
  if (output.next && edge) output.next += '|'+edge.time+'|'+edge.id;
  else if (!output.next && batch.length > limit) {
    const last = window.at(-1);
    output.next = '|'+last.time+'|'+last.id;
  }
  return output;
}
