import { createHash } from 'node:crypto';
import { Payment } from './models.js';
import { resolveProduct } from '../payments/catalog.js';
import { grantPurchaseEntitlement, paidExecutionDocumentId } from '../payments/executions.js';
import { PurchaseEntitlement } from '../payments/purchase-entitlement-model.js';
import { sourceCondition, recordPageQuery } from './record-library.js';
import { SAJU_COMPAT_PREMIUM_GROUPS, isSajuCompatPremiumGroupUsable } from './saju-compat-premium-prompt.js';
import { fundingEvidence } from './review-evidence.js';
import { reject } from './review-assessment.js';

const digest = parts=>createHash('sha256').update(JSON.stringify(parts)).digest('hex');
const validDate = value=>value instanceof Date && Number.isFinite(+value);
const scalarId = value=>typeof value==='string' && /^[a-zA-Z0-9:_-]{1,160}$/.test(value);
const live = row=>row && !row.deletedAt && !row.revokedAt && !row.removedAt && !row.anonymizedAt &&
  !row.withdrawnAt && !row.erasedAt && !row.archivedAt && !row.refundedAt && !row.refundLock && !row.refundRequestedAt &&
  !row.llmMeta?.retryable?.settledAt && !row.llmMeta?.retryable?.refundRequestedAt &&
  !row.passRefund?.refundedAt && !row.billingRefund?.refundedAt && !row.llmMeta?.deliveryRefund &&
  !row.llmMeta?.refundEligibleAt && !row.llmMeta?.billingCleanupPending && !row.llmMeta?.deferredUsage &&
  (!row.refundStatus || ['none','not_requested'].includes(row.refundStatus));

export const grantFields = ['userId','featureKey','orderId','status','expiresAt','requestId','productId','type',
  'paymentId','entitlementId','grantedAt','updatedAt','deletedAt','revokedAt','removedAt','refundedAt','giftId','anonymizedAt','withdrawnAt','erasedAt','archivedAt','refundStatus','refundLock','refundRequestedAt'];
export const grantProjection = Object.fromEntries(grantFields.map(k=>[k,1]));
export const grantKey = orderId=>paidExecutionDocumentId('purchase:'+orderId);

export function activeGrant(p,right) {
  return !!(right && live(right) && !right.giftId && right.type==='service_run' && right.status==='granted' &&
    String(right._id)===String(grantKey(p.orderId)) && right.entitlementId==='purchase:'+p.orderId &&
    String(right.userId)===p.userId && right.featureKey===p.featureKey && right.orderId===p.orderId &&
    right.paymentId===p.orderId && right.requestId===p.requestId && (!p.productId || right.productId===p.productId) &&
    (!right.expiresAt || validDate(right.expiresAt) && +right.expiresAt>Date.now()));
}

export function previousGrant(order) {
  if (!live(order) || order.paymentType !== 'digital_content' || order.accessType !== 'single_purchase' ||
      order.purchaseType === 'GIFT' || order.pricingSnapshot?.fulfillmentType === 'service_pack' ||
      order.pricingSnapshot?.billingType !== 'per_use' || order.pricingSnapshot?.unlockRevoked || order.metadata?.unlockRevoked ||
      !['paid','success','fulfilled'].includes(order.status) || order.orderState !== 'PAID_VERIFIED' ||
      !validDate(order.paidAt) || !validDate(order.entitlementGrantedAt) || +order.entitlementGrantedAt < +order.paidAt ||
      +order.entitlementGrantedAt > Date.now() || order.metadata?.reviewGrantRestoredAt || order.metadata?.purchaseGrantVersion !== 1 ||
      !scalarId(order.merchantUid) || !scalarId(order.requestId) || !order.impUid || !order.productId ||
      !(order.paymentAmount > 0) || order.paymentAmount !== order.pricingSnapshot?.priceKRW) return null;
  try {
    const product = resolveProduct({featureKey:order.featureKey,productId:order.productId});
    return product.billingType === 'per_use' && product.featureKey === order.featureKey &&
      product.productId === order.productId ? order.entitlementGrantedAt : null;
  } catch { return null; }
}

function bound(m) {
  const {row,purchase:p,prepared} = m;
  const proof=fundingEvidence(p,row,prepared);
  return !!(m.completed && m.settled && !m.conflict && !m.revoked && m.user?.status === 'active' && !m.user.withdrawnAt &&
    p.kind==='pay' && m.source.model && m.source.idField==='id' && proof?.request && proof.receipt && live(row) &&
    row.status==='completed' && row.accessType==='paid' && row.accessSource!=='toss' && row.paymentId===p.merchantUid &&
    scalarId(m.recordId) && m.recordId === (row.id || prepared?.resultRecordId));
}

export function canRestoreAccess(m) {
  return !!(bound(m) && m.eligibleSource && m.library && m.purchase.originalGrantAt && m.missingGrant && !m.right && !m.review?.accessRestoredAt &&
    m.job?.status==='completed' && m.job.recordId===m.recordId && m.prepared?.state==='admitted' &&
    m.prepared.resultRecordId===m.recordId && m.row.id===m.recordId);
}

export function libraryRepair(m,now=Date.now()) {
  if (!bound(m) || m.review?.libraryRestoredAt || !m.accessEvidence || !m.eligibleSource || m.job?.status !== 'completed' ||
      m.job.recordId!==m.recordId || m.prepared?.state!=='admitted' || m.prepared.resultRecordId!==m.recordId) return null;
  const {createdAt,id} = m.row;
  const repair={};
  // Mongo's Date comparison in recordPageQuery excludes historical string dates.
  // Preserve the exact instant; never manufacture a date or change the owner.
  if (typeof createdAt==='string') {
    const date=new Date(createdAt);
    if (!validDate(m.row.updatedAt) || !validDate(date) || date.toISOString()!==createdAt || +date>now || +date>+new Date(m.row.updatedAt)) return null;
    repair.createdAt=date;
  } else if (createdAt!=null && (!validDate(createdAt) || +createdAt>now)) return null;
  if (id==null || id==='') repair.id=m.recordId;
  return Object.keys(repair).length ? repair : null;
}

export async function restoreLibrary(col,session,m,fresh,identity,now) {
  const repair=libraryRepair({...m,row:fresh},+now);
  if (!repair || !await col.findOne({$and:[identity,sourceCondition(m.source)]},{session,projection:{_id:1}})) reject(409);
  if (repair.id && await col.findOne({id:repair.id,_id:{$ne:fresh._id}},{session,projection:{_id:1}})) reject(409);
  const changed=await col.updateOne({...identity,id:fresh.id ?? null,createdAt:fresh.createdAt ?? null},
    {$set:{...repair,updatedAt:now}},{session});
  if (changed.modifiedCount!==1) reject(409);
  const pageQuery=recordPageQuery(m.source,m.purchase.userId,{cutoff:now.toISOString(),positions:{}},'');
  if (!await col.findOne({$and:[pageQuery,{_id:fresh._id,id:m.recordId}]},{session,projection:{_id:1}})) reject(409);
  return Object.keys(repair);
}

export async function restoreAccess(db,session,m,order,fresh,now) {
  const p=m.purchase;
  const grantedAt=previousGrant(order);
  if (!grantedAt || +grantedAt!==+p.originalGrantAt || !canRestoreAccess({...m,row:fresh}) ||
      p.transactionId!==order.impUid || p.orderId!==order.merchantUid || p.productId!==order.productId ||
      order.requestId!==p.requestId || String(order.userId)!==p.userId || order.featureKey!==p.featureKey) reject(409);
  const rights=db.collection(PurchaseEntitlement.collection.collectionName);
  const _id=grantKey(p.orderId);
  // A missing or damaged binding at a known ID is different from a missing row.
  // Never turn a tombstone, an existing right or an unrelated grant into a sale.
  if (await rights.findOne({$or:[{_id},{orderId:p.orderId},{paymentId:p.orderId},{entitlementId:'purchase:'+p.orderId},
    {userId:p.userId,featureKey:p.featureKey,requestId:p.requestId}]},{session,projection:{_id:1}})) reject(409);
  // A concurrent payment cancellation must conflict on the same order. A transaction
  // snapshot with only a read of Payment cannot provide that guarantee.
  const locked=await db.collection(Payment.collection.collectionName).updateOne({
    _id:order._id,status:order.status,merchantUid:p.orderId,entitlementGrantedAt:grantedAt,
    'metadata.purchaseGrantVersion':1,'metadata.reviewGrantRestoredAt':null
  },{$set:{'metadata.reviewGrantRestoredAt':now}},{session});
  if (locked.modifiedCount!==1) reject(409);
  const adapter={
    async findOne(model,where) {
      if (model===Payment && where.merchantUid===order.merchantUid) return order;
      if (model!==PurchaseEntitlement || String(where._id)!==String(_id)) reject(409);
      return rights.findOne(where,{session,projection:grantProjection});
    },
    async findOneAndUpdate(model,where,mutation) {
      if (model!==PurchaseEntitlement || String(where._id)!==String(_id) ||
          !activeGrant(p,mutation.$setOnInsert) || Object.keys(mutation).length!==1) reject(409);
      // The deterministic primary key makes simultaneous attempts mutually exclusive.
      await rights.insertOne(mutation.$setOnInsert,{session});
      return rights.findOne(where,{session,projection:grantProjection});
    }
  };
  const restored=await grantPurchaseEntitlement(adapter,order,resolveProduct({productId:p.productId,featureKey:p.featureKey}),grantedAt);
  if (!activeGrant(p,restored)) reject(409);
}

export function missingChapterPlan(source,row) {
  if (row.status!=='generation_failed' || row.llmMeta?.supportRecovery || !live(row) || !row.llmMeta?.retryable || !row.llmMeta.resumeBody) return null;
  const meta=row.llmMeta;
  let plan;
  if (source.id==='saju-compat-premium' && !row.result) {
    plan=SAJU_COMPAT_PREMIUM_GROUPS.map(g=>[g.key,isSajuCompatPremiumGroupUsable(meta.groups?.[g.key],g)]);
  } else if (source.id==='new-year' && meta.quality?.ok!==true && Array.isArray(meta.savedSections)) {
    plan=meta.savedSections.map(s=>[s?.key,!!(s?.ok && !s.failure && !s.truncated && typeof s.text==='string' && s.text.trim())]);
  } else if (source.id==='life-book' && !meta.reportJson && Array.isArray(meta.plan)) {
    plan=meta.plan.map(s=>{
      const section=meta.sections?.[s?.id];
      return [s?.id,!!(section?.ok && !section.needsRepair)];
    });
  }
  if (!plan?.length || plan.some(([id])=>!scalarId(id)) || new Set(plan.map(([id])=>id)).size!==plan.length) return null;
  const missing=plan.flatMap(([key,ok])=>ok ? [] : [key]);
  if (!missing.length || missing.length===plan.length) return null;
  return {total:plan.length,missing:missing.length,signature:digest([plan,
    source.id==='new-year' ? meta.savedSections : source.id==='life-book' ? meta.sections : meta.groups])};
}
