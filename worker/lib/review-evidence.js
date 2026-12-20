import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import * as models from './models.js';

const all = list => [...new Set(list.filter(Boolean).map(String))];
const get = (r,path) => path.split('.').reduce((value,key)=>value?.[key],r);
const values = (r,paths) => all(paths.map(key=>get(r,key)));
const same = (actual,expected) => actual.length > 0 && actual.every(v=>expected.includes(v));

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
  if (row.paymentClaimOrderId && (p.kind !== 'toss' || String(row.paymentClaimOrderId) !== p.orderId)) return null;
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

export async function revokedBatch(db,matches,session) {
  const active = matches.filter(m=>m.row && m.purchase.payment === '결제 완료');
  const blocked = new Set();
  if (!active.length) return blocked;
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
