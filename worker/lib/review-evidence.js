import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import * as models from './models.js';
import { isMoonstoneSpendRefunded } from './moonstone-spend-proof.js';
import { calculatePaidFeatureMembershipCreditCost } from './paid-feature-registry.js';
import { paidExecutionDocumentId } from '../payments/executions.js';
import { activeOrderFilter } from '../payments/service-packs.js';
import { passUsageEvidenceId } from '../payments/passes.js';

const all = list => [...new Set(list.filter(Boolean).map(String))];
const get = (r,path) => path.split('.').reduce((value,key)=>value?.[key],r);
const values = (r,paths) => all(paths.map(key=>get(r,key)));
const same = (actual,expected) => actual.length > 0 && actual.every(v=>expected.includes(v));

// A claim reserves the payment method. It is never a receipt by itself.
// Keep the direct, alliance and Toss namespaces separate, even for one owner.
function matchesClaim(p,row) {
  const key=row.paymentClaimOrderId;
  if (p.source.id!=='yn') return p.kind==='toss' && key===p.orderId;
  if (typeof key!=='string' || typeof row._id!=='string' || !/^[a-f0-9]{64}$/.test(row._id) || row.persona ||
      (row.packEntitlementId && row.accessMethod!=='SERVICE_PACK') ||
      row.featureKey!==p.featureKey || row.perUseEvidenceId || row.perUseSource) return false;
  if (p.kind==='toss') return row.accessMethod==='TOSS_IAP' && key===p.orderId &&
    p.requestId===row._id && !row.paymentId && !row.passEvidenceId && !row.moonstoneLedgerId;
  if (!p.featureKey?.startsWith('yeongnyangi-') || p.requestId!=='yn-'+row._id ||
      !/^[a-f0-9]{24}$/.test(p.receiptId) || p.id!==p.kind+':'+p.receiptId) return false;
  if (p.kind==='pay') return row.accessMethod==='DIRECT_KRW' && key===p.merchantUid && key===p.orderId &&
    String(row.paymentId)===p.receiptId && !row.passEvidenceId && !row.moonstoneLedgerId;
  if (row.paymentId) return false;
  if (p.kind==='moon') return row.accessMethod==='MOONLIGHT_STONE' && !row.passEvidenceId &&
    key==='alliance:MOONLIGHT_STONE:'+p.requestId && String(row.moonstoneLedgerId)===p.receiptId;
  if (p.kind!=='pass' || row.moonstoneLedgerId || String(row.passEvidenceId)!==p.receiptId) return false;
  if (row.accessMethod==='FAMILY') return key==='alliance:PASS:'+p.requestId &&
    String(passUsageEvidenceId(p.userId,p.featureKey,p.requestId))===p.receiptId;
  return row.accessMethod==='SERVICE_PACK' && key==='alliance:SERVICE_PACK:'+p.requestId &&
    String(paidExecutionDocumentId('service-pack-use:'+p.userId+':'+p.requestId))===p.receiptId;
}

// The same string in a session/report ID is not evidence of this payment.
// Each populated funding identifier must agree with its own source namespace.
export function fundingEvidence(p,row,prepared) {
  if (!row || String(row.userId) !== p.userId) return null;
  const direct = values(row,['paymentId','payment.paymentId','llmMeta.access.paymentId']);
  const orders = values(row,['orderId','merchantUid']);
  const requests = values(row,['requestId','idempotencyKey','payment.requestId','llmMeta.requestId']);
  const proof = values(row,['passEvidenceId','moonstoneLedgerId','perUseEvidenceId','llmMeta.access.evidenceId']);
  const payment = p.kind === 'pay' || p.kind === 'toss';
  const directIds = all([p.receiptId,p.merchantUid,p.transactionId]);
  const orderIds = all([p.merchantUid,p.orderId]);
  const requestKeys = all([p.requestId,...(/^(yn|fc)-[a-f0-9]{64}$/.test(p.requestId) ? [p.requestId.slice(3)] : [])]);
  if (payment && direct.length && !same(direct,directIds)) return null;
  if (orders.length && !same(orders,orderIds)) return null;
  if (requestKeys.length && requests.length && !same(requests,requestKeys)) return null;
  if (row.paymentClaimOrderId && !matchesClaim(p,row)) return null;
  if (row.passEvidenceId && p.kind !== 'pass' || row.moonstoneLedgerId && p.kind !== 'moon') return null;
  if (proof.length && !same(proof,directIds)) return null;
  if (!payment && direct.length && !same(direct,all([...directIds,p.orderId]))) return null;
  const preparedId = prepared?.resultRecordId;
  if (preparedId && String(row[p.source.idField]) !== preparedId && !(
    !row.id && p.source.idField==='id' && p.kind==='pay' && prepared.state==='admitted' &&
    p.merchantUid && row.paymentId===p.merchantUid && same(requests,requestKeys)
  )) return null;
  const receipt = payment ? same(direct,directIds) || same(orders,orderIds) || !!row.paymentClaimOrderId || same(proof,directIds)
    : same(proof,directIds) || same(direct,[p.receiptId]);
  const request = same(requests,requestKeys);
  const derived = (p.source.id === 'yn' || p.source.id === 'chat-consultation') && requestKeys.includes(String(row._id)) ||
    !!p.derivedKey && p.derivedKey === row.executionKey || !!p.executionId && p.executionId === row.executionId;
  return receipt || request || derived || preparedId ? {receipt,request,derived:!!derived} : null;
}

export function accessProof(m, right, now=Date.now()) {
  const p = m.purchase, row = m.row;
  if (!row || m.missingGrant || !m.user || m.user.withdrawnAt || m.user.status !== 'active' || m.conflict || m.revoked ||
    p.payment !== '결제 완료' || ['free','free_trial','admin'].includes(row.accessType) ||
    ['ACCOUNT_FREE_TRIAL'].includes(row.accessMethod) || ['admin','honey'].includes(row.perUseSource)) return false;
  const link = fundingEvidence(p,row,m.prepared);
  if (!link || right && (right.status !== 'granted' || right.expiresAt && +new Date(right.expiresAt) <= now)) return false;
  if (p.source.id === 'yn' || p.source.id === 'chat-consultation') return link.receipt;
  if (p.kind === 'pay') return row.accessType === 'paid' && (link.receipt || right?.status === 'granted');
  if (p.kind === 'pass') return ['pass','subscription'].includes(row.accessType) && (link.receipt || link.request);
  if (p.kind === 'moon') return ['monthly_credit','membership_credit'].includes(row.accessType) && (link.receipt || link.request);
  return false;
}

// The detail endpoint additionally uses the customer reader's revocation guard.
// For the list, project only revocation identifiers for this batch of owners.
const revoked = ['cancelled','canceled','CANCELLED','refunded','REFUNDED','revoked'];
const markers = ['refundedForServiceExecution','coinRefundedForUnlockFailure','monthlyCreditRefundedForServiceExecution',
  'refundedForUnlockFailure','monthlyCreditRefundedForUnlockFailure','monthlyCreditRefundedForLedgerFailure'];
const receiptFields = ['requestId','idempotencyKey','paymentId','orderId','executionId','merchantUid','impUid'];
const ledgerFields = ['sourceId','metadata.requestId','metadata.idempotencyKey','metadata.transactionId'];
const flags = {$or:markers.map(k=>({['metadata.'+k]:true}))};
const objectIds = list=>list.filter(v=>/^[0-9a-f]{24}$/i.test(v)).map(v=>new mongoose.Types.ObjectId(v));

// The purchase list deliberately omits private payment metadata. Recheck only
// claimed Yeongnyangi receipts by indexed IDs, without reading any answer text.
// Missing, reversed and inconsistent proofs all fail closed.
async function checkYnClaims(db,active,blocked,session) {
  const claims=active.filter(m=>m.purchase.source?.id==='yn' && m.purchase.kind!=='toss' && m.row.paymentClaimOrderId);
  if (!claims.length) return;
  const fetchRows=async (name,filter,fields)=>{
    const projection=Object.fromEntries(fields.split(' ').map(key=>[key,1]));
    return db.collection(name).find(filter,{projection,session,maxTimeMS:3000}).limit(claims.length+1).toArray();
  };
  const byId=rows=>new Map(rows.map(r=>[String(r._id),r]));
  const requests=byId(await fetchRows('yeongnyangi_requests',{_id:{$in:claims.map(m=>m.row._id)}},
    'userId featureKey deletedAt revokedAt productId snapshot.product.id snapshot.product.cdFeatureKey snapshot.product.domain snapshot.product.readingKind amountKRW state accessMethod paymentClaimOrderId paymentId passEvidenceId moonstoneLedgerId packEntitlementId perUseSource perUseEvidenceId persona updatedAt'));
  const receipts={};
  const specs={
    pay:['Payment','merchantUid impUid paymentType paymentAmount status orderState purchaseType metadata.consumedBy metadata.yeongnyangiCompletionCommit metadata.yeongnyangiRefundPending metadata.duplicatePaymentReviewRequired metadata.cancellationReviewRequired pricingSnapshot.cancellationReviewRequired metadata.unlockRevoked pricingSnapshot.unlockRevoked'],
    pass:['PointHistory','kind metadata.requestId metadata.accessMethod metadata.packEntitlementId metadata.orderId metadata.yeongnyangiCommit'],
    moon:['MonthlyCreditLedger','type settledAt amount serviceKey sourceId metadata.requestId metadata.yeongnyangiRequestId metadata.yeongnyangiCommit metadata.refundedForLoveSecretAiFailure']
  };
  const shared='userId featureKey requestId refundedAt refundLock refundRequestedAt deletedAt revokedAt metadata.refundedAt '+markers.map(k=>'metadata.'+k).join(' ');
  for (const [kind,[model,fields]] of Object.entries(specs)) {
    const ids=objectIds(claims.filter(m=>m.purchase.kind===kind).map(m=>m.purchase.receiptId));
    if (ids.length) receipts[kind]=byId(await fetchRows(models[model].collection.collectionName,{_id:{$in:ids}},shared+' '+fields));
  }
  const packs=[];
  for (const {purchase:p,row} of claims) {
    const request=requests.get(row._id), receipt=receipts[p.kind]?.get(p.receiptId);
    const meta=receipt?.metadata;
    const complete=row.state==='COMPLETED';
    let ok=request && receipt && meta && !p.removed && !receipt.refundedAt && !receipt.refundLock &&
      !receipt.refundRequestedAt && !receipt.deletedAt && !receipt.revokedAt && !meta.refundedAt &&
      !markers.some(k=>meta[k]) && String(request.userId)===p.userId && String(receipt.userId)===p.userId &&
      !request.deletedAt && !request.revokedAt &&
      request.updatedAt instanceof Date && +request.updatedAt===+row.updatedAt && request.state===row.state && matchesClaim(p,request) &&
      typeof request.productId==='string' && 'yeongnyangi-'+request.productId.replaceAll('_','-')===p.featureKey &&
      (!request.snapshot?.product?.id || request.snapshot.product.id===request.productId) &&
      (!request.snapshot?.product?.cdFeatureKey || request.snapshot.product.cdFeatureKey===p.featureKey) &&
      (request.snapshot?.product?.readingKind!=='single' || p.featureKey.startsWith('yeongnyangi-'+request.snapshot.product.domain+'-')) &&
      request.accessMethod===row.accessMethod && !['REFUNDED','CANCELLED'].includes(row.state);
    if (ok && p.kind==='pay') {
      ok=receipt.featureKey===p.featureKey && receipt.requestId===p.requestId && receipt.merchantUid===p.merchantUid &&
        receipt.impUid===p.transactionId && receipt.paymentType==='digital_content' && receipt.purchaseType!=='GIFT' &&
        receipt.paymentAmount===p.amount && p.amount>0 && ['paid','fulfilled','success'].includes(receipt.status) &&
        !['CANCELLED','PARTIAL_CANCELLED'].includes(receipt.orderState) && !meta.duplicatePaymentReviewRequired &&
        !meta.unlockRevoked && !receipt.pricingSnapshot?.unlockRevoked && !meta.yeongnyangiRefundPending &&
        !meta.cancellationReviewRequired && !receipt.pricingSnapshot?.cancellationReviewRequired &&
        meta.consumedBy===row._id && (!complete || meta.yeongnyangiCompletionCommit===row._id);
    } else if (ok && p.kind==='moon') {
      ok=receipt.type==='MONTHLY_CREDIT_SPEND' && receipt.serviceKey===p.featureKey && receipt.sourceId===p.requestId &&
        receipt.settledAt instanceof Date && Number.isFinite(+receipt.settledAt) && !isMoonstoneSpendRefunded(receipt) &&
        (!meta.requestId || meta.requestId===p.requestId) && request.amountKRW>0 && receipt.amount>0 &&
        receipt.amount>=calculatePaidFeatureMembershipCreditCost(p.featureKey,request.amountKRW/100) &&
        (!meta.yeongnyangiRequestId || meta.yeongnyangiRequestId===row._id) &&
        (!complete || meta.yeongnyangiRequestId===row._id && meta.yeongnyangiCommit==='complete:'+row._id);
    } else if (ok && p.kind==='pass') {
      ok=receipt.kind==='deduct' && receipt.featureKey===p.featureKey && meta.requestId===p.requestId &&
        (!complete || meta.yeongnyangiCommit==='complete:'+row._id);
      if (row.accessMethod==='SERVICE_PACK') {
        ok=ok && meta.accessMethod==='SERVICE_PACK' && meta.orderId===p.orderId &&
          /^[a-f0-9]{24}$/.test(meta.packEntitlementId) && String(request.packEntitlementId)===meta.packEntitlementId;
        if (ok) packs.push({p,id:meta.packEntitlementId});
      } else ok=ok && ['FAMILY','PASS'].includes(meta.accessMethod) && !meta.packEntitlementId && !request.packEntitlementId;
    }
    if (!ok) blocked.add(p.id);
  }
  if (!packs.length) return;
  // The buyer's own pack requires both the original paid order and the live
  // grant. Gift funding has a different ownership chain and is not inferred.
  const rights=byId(await fetchRows('payment_entitlements',{_id:{$in:objectIds(packs.map(r=>r.id))}},
    'userId orderId status type giftId revokedAt deletedAt refundedAt'));
  const orders=await fetchRows(models.Payment.collection.collectionName,
    {$or:packs.map(({p})=>activeOrderFilter(p.userId,p.orderId))},'userId merchantUid refundedAt deletedAt pricingSnapshot.unlockRevoked');
  for (const {p,id} of packs) {
    const right=rights.get(id);
    const paid=orders.filter(o=>o.merchantUid===p.orderId && String(o.userId)===p.userId);
    if (!right || right.userId!==p.userId || right.orderId!==p.orderId || right.status!=='granted' ||
        right.type!=='service_pack' || right.giftId || right.revokedAt || right.deletedAt || right.refundedAt ||
        paid.length!==1 || paid[0].refundedAt || paid[0].deletedAt || paid[0].pricingSnapshot?.unlockRevoked) blocked.add(p.id);
  }
}

export async function revokedBatch(db,matches,session) {
  const active = matches.filter(m=>m.row && m.purchase.payment === '결제 완료');
  const blocked = new Set();
  if (!active.length) return blocked;
  await checkYnClaims(db,active,blocked,session);
  const users = all(active.map(m=>m.purchase.userId));
  const features = all(active.map(m=>m.purchase.featureKey));
  const byOwner = new Map(active.map(m=>[m.purchase.id,new Set(all([...m.purchase.evidence,
    ...values(m.row,[...receiptFields,'_id','id','executionKey','sessionId','transactionId','billingRequestId','purchaseId',
      'attemptId','reportId','llmMeta.requestId','llmMeta.transactionId','llmMeta.access.evidenceId','llmMeta.access.purchaseId',
      'llmMeta.access.paymentId','payment.paymentId','payment.requestId'])]))]));
  const tokens = [...new Set([...byOwner.values()].flatMap(set=>[...set]))];
  const grants = all(active.map(m=>m.row.metadata?.accessEntitlementId));
  const specs = [
    ['Payment','featureKey',receiptFields,{$or:[{status:{$in:revoked}},{'metadata.unlockRevoked':true},{'pricingSnapshot.unlockRevoked':true}]}],
    ['PaidExecutionRecord','featureId',receiptFields,{status:{$in:revoked}}],
    ['PointHistory','featureKey',ledgerFields,flags],
    ['MonthlyCreditLedger','serviceKey',ledgerFields,flags]
  ];
  if (grants.length) specs.push(['ContentEntitlement',null,['_id'],{status:{$ne:'ACTIVE'}}]);
  for (const [model,feature,fields,gate] of specs) {
    const keys = feature ? tokens : grants;
    const refs = [...keys,...objectIds(keys)];
    const condition = {userId:{$in:[...users,...objectIds(users)]},
      $and:[gate,{$or:fields.map(field=>({[field]:{$in:refs}}))}]};
    if (feature) condition.$and.push({$or:[{[feature]:{$in:features}},{'metadata.featureKey':{$in:features}}]});
    const projection = Object.fromEntries(['userId',feature,'metadata.featureKey',...fields].filter(Boolean).map(k=>[k,1]));
    const docs = await db.collection(models[model].collection.collectionName).find(condition,{projection,maxTimeMS:3500,session}).limit(501).toArray();
    if (docs.length > 500) return new Set(active.map(m=>m.purchase.id));
    for (const doc of docs) for (const m of active) {
      const p=m.purchase;
      if (String(doc.userId) !== p.userId) continue;
      if (!feature ? String(doc._id) === String(m.row.metadata?.accessEntitlementId) :
        [doc[feature],doc.metadata?.featureKey].includes(p.featureKey) && values(doc,fields).some(v=>byOwner.get(p.id).has(v))) blocked.add(p.id);
    }
  }
  return blocked;
}

export function resultIdentity(m) {
  return createHash('sha256').update(JSON.stringify([m.purchase.id,m.purchase.userId,m.purchase.featureKey,m.purchase.requestId,
    m.item.resultId,m.row?.updatedAt,m.item.payment,m.item.access,m.item.storage,m.item.generation])).digest('hex');
}

export function reviewVersion(m) {
  return createHash('sha256').update(JSON.stringify([resultIdentity(m),m.user?.email,m.review?.updatedAt,m.review?.status,
    m.review?.revision,m.review?.mail?.state,m.review?.recovery?.key,m.job?.updatedAt,m.job?.status,m.prepared?.updatedAt,
    m.prepared?.resultRecordId,m.missingGrant,m.right?.updatedAt,m.purchase.originalGrantAt,m.chapterPlan?.signature,m.item.issues])).digest('hex');
}
