import { correctedFortune } from '../yeongnyangi/reading-correction.js';
import mongoose from 'mongoose';
import * as models from './models.js';
import { scopeConnection } from './db-scope-connection.js';
import { recordService } from '../../lib/records/service-registry.js';
import { sourceCondition } from './record-library.js';
import { isStoredPaidResultRevoked } from './paid-result-revocation.js';
import { privateReviewPaths } from './result-review-privacy.js';

const data = {
  'new-year': ['new-year-ai', 'llmMeta.sections'],
  'life-book': ['life-book-ai', 'llmMeta.reportJson'],
  codex: ['master-love-codex', 'chapters'],
  fusion: ['fusion-fortune', 'result'],
};
const pageSize = 20;
const sort = (a,b) => b.date.localeCompare(a.date) || a.product.localeCompare(b.product,'en') || b.id.localeCompare(a.id);
const ynId = /^[a-f0-9]{64}$/;
const mongoId = /^[a-f0-9]{24}$/;
export const validReviewId = (p,id) => (p.brand === 'yn' ? ynId : mongoId).test(id);
const toId = (p,id) => p.brand === 'yn' ? id : new mongoose.Types.ObjectId(id);
const fields = (...paths) => Object.fromEntries(paths.map(k => [k,1]));

export function reviewStore(db = (scopeConnection() || mongoose.connection).db, revoked = isStoredPaidResultRevoked) {
  function source(p) {
    const s = recordService(p.id);
    return db.collection(s ? models[s.model].collection.collectionName : 'yeongnyangi_requests');
  }
  function eligible(p) {
    const common = { deletedAt:null, revokedAt:null, createdAt:{$type:'date'}, userId:{$ne:null} };
    if (p.brand === 'yn') return { ...common, persona:null, state:'COMPLETED', 'snapshot.product.domain':p.domain,
      'snapshot.product.readingKind':'single', 'chapters.0':{$exists:true}, 'generationCheckpoint.deliveryRefund':null,
      accessMethod:{$nin:['ACCOUNT_FREE_TRIAL']}, perUseSource:{$nin:['admin','honey']},
      $or:[...['paymentId','passEvidenceId','moonstoneLedgerId','packEntitlementId'].map(key=>({[key]:{$exists:true,$nin:[null,'']}})),
        {accessMethod:'TOSS_IAP',paymentClaimOrderId:{$type:'string',$ne:''}},
        {accessMethod:'PER_USE',perUseSource:{$in:['payment','point','ledger']},perUseEvidenceId:{$type:'string',$ne:''}}] };
    const variant = p.id === 'life-book' ? {featureKey:{$in:[null,'life-book-ai-consultation']},consultationType:{$ne:'lifeFortune'},'llmMeta.input.consultationType':{$ne:'lifeFortune'}} :
      p.id === 'fusion' ? {stage:{$ne:1}, 'result.expertMeta.complete':{$ne:false}} : {};
    // Match the reader's final fields on an actual array element. Numeric
    // dotted paths with $ne:null do not establish that a chapter contains text.
    const text = {$type:'string',$ne:''};
    const finalBody = {
      'new-year':{$or:[
        {'llmMeta.sections':{$elemMatch:{text}}},
        {messages:{$elemMatch:{role:'assistant',content:text}}}
      ]},
      'life-book':{'llmMeta.reportJson.chapters':{$elemMatch:{content:text}}},
      codex:{chapters:{$elemMatch:{$or:[{body:text},{content:text}]}}},
      fusion:{'result.finalVerdict':{$ne:null}}
    }[p.id];
    return { ...common, ...variant, ...finalBody, status:'completed', id:{$type:'string',$ne:''}, refundStatus:{$nin:['refunded','pending']},
      'billingRefund.refundedAt':null, 'passRefund.refundedAt':null,
      accessType:{$in:['paid','pass','monthly_credit','membership_credit','subscription','toss']},
      'llmMeta.deliveryRefund':null, $and:[sourceCondition(recordService(p.id))] };
  }
  async function page(products, dates, after) {
    const rows = await Promise.all(products.map(async p => {
      const conditions = [eligible(p), {createdAt:dates}];
      if (after) {
        const date = new Date(after.date);
        const tie = p.id === after.product ? {createdAt:date,_id:{$lt:toId(p,after.id)}} : {createdAt:date};
        conditions.push({$or:[{createdAt:{$lt:date}}, ...(p.id >= after.product ? [tie] : [])]});
      }
      const docs = await source(p).find({$and:conditions},{projection:fields('_id','createdAt'),maxTimeMS:5000})
        .sort({createdAt:-1,_id:-1}).limit(pageSize+1).toArray();
      return docs.map(d => ({product:p.id,id:String(d._id),date:d.createdAt.toISOString()})).filter(r => validReviewId(p,r.id));
    }));
    const sorted = rows.flat().sort(sort);
    return {items:sorted.slice(0,pageSize), next:sorted.length>pageSize ? sorted[pageSize-1] : null};
  }
  async function detail(p,id,owner = null,version = null) {
    const yn = p.brand === 'yn';
    const paths = yn ? ['snapshot.manifest.title','snapshot.manifest.titleKey','snapshot.product.name','snapshot.product.domain','snapshot.product.readingKind','snapshot.locale','chapters','chapterAttempts'] :
      [data[p.id][1],'llmMeta.locale','locale','llmMeta.promptVersion','id','userId','mode','featureKey','idempotencyKey','requestId','paymentId','orderId','attemptId','transactionId','executionId','billingRequestId','purchaseId','sessionId','reportId','llmMeta.requestId','llmMeta.transactionId','llmMeta.access','metadata.accessEntitlementId'];
    if (yn) paths.push('state','profileId','fingerprint','correction.version','correction.status',
      'correction.requestId','correction.profileId','correction.fingerprint','correction.chapters',
      'correction.analysis.contexts','correction.analysis.question','correction.analysis.consultation.question',
      'correction.analysis.consultation.questions.text','correction.analysis.consultation.relationship.participants');
    if (p.id==='new-year') paths.push('year','messages.role','messages.content');
    if (!yn) paths.push('deliveryMeta.locale','llmMeta.resumeBody.locale','llmMeta.input.locale');
    if (p.id === 'new-year' || p.id === 'life-book') paths.push('llmMeta.model');
    const row = await source(p).findOne({$and:[eligible(p),{_id:toId(p,id)},...(owner ? [{userId:owner}] : []),...(version ? [{updatedAt:version}] : [])]},{projection:fields(...paths,...privateReviewPaths),maxTimeMS:5000});
    if (!row) return null;
    if (p.id==='new-year' && Array.isArray(row.messages)) {
      // User input is available exclusively to the masking checks.
      const questions=row.messages.filter(m=>m?.role==='user').map(m=>m.content);
      if (questions.some(text=>typeof text!=='string')) return null;
      row.consultation={...row.consultation,questions:[...(row.consultation?.questions || []),...questions]};
    }
    if (!yn) {
      const feature = row.featureKey || (p.id === 'codex' && row.mode === 'compat' ? 'master-love-codex-compat' : recordService(p.id).featureKey);
      if (await revoked(row.userId,feature,row)) return null;
    }
    const job = yn ? null : await db.collection('ggul_delivery_jobs').findOne({
      service:data[p.id][0],recordId:row.id,userId:String(row.userId),status:'completed'
    },{projection:fields('mail.sentAt'),maxTimeMS:3000});
    // Yeongnyangi's timestamp is acquired before sending and is not a send receipt.
    const presented = yn ? correctedFortune(row) : row;
    if (presented!==row) presented.previousReviewInput = row.snapshot.analysis;
    return {row:presented, mailed:job?.mail?.sentAt instanceof Date};
  }
  return {page, detail,
    decision:(product,id) => db.collection('result_review_masks').findOne({product,id},{projection:fields('approved','version','digest','masks'),maxTimeMS:3000}),
    audit:(actor,meta) => models.AdminAuditLog.create({action:'result-review',actorUserId:actor,mode:'jwt',outcome:'granted',meta}),
  };
}
