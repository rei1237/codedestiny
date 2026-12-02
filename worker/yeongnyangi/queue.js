import {chapterLeaseMs} from './chapter-delivery-contract.js';
import { connectDb, withMongoRetry } from '../lib/db.js';
import { YeongnyangiRequest } from './repository.js';
import { hasRequestAccess } from './access-methods.js';
import {deliveryRefundPending} from './terminal-refund-policy.js';
import { stagingLlmEnvForUser } from '../lib/staging-real-llm.js';

const terminal = row => !row || deliveryRefundPending(row) || ['COMPLETED','REFUNDED','AWAITING_FOLLOWUP','AWAITING_DRAW'].includes(row.state) || ['PAYMENT_NOT_ACTIVE','GENERATION_REVIEW_REQUIRED','ASK_LIMITED_REVIEW_REQUIRED'].includes(row.errorCode) ||
  (row.errorCode==='AUTOMATIC_RECOVERY_STOPPED' && !(row.snapshot?.manifest?.length && row.chapters.length===row.snapshot.manifest.length));

// Payment confirmation only publishes an identifier. The consumer re-reads the
// owner, original input and payment proof; no browser context is trusted here.
export async function enqueuePaidConsultation(env, order) {
  if (!env.YEONGNYANGI_QUEUE || !/^yn-[a-f0-9]{64}$/.test(order?.requestId || '') ||
      !['paid','success','fulfilled'].includes(order?.status) || order.purchaseType === 'GIFT') return;
  try { await env.YEONGNYANGI_QUEUE.send({requestId:order.requestId.slice(3)}); }
  catch { console.warn('[yeongnyangi-queue]', JSON.stringify({outcome:'enqueue_failed'})); }
  // The durable paid order is the outbox if publishing fails. Cron repairs it.
}

export async function enqueueConsultation(env, row) {
  if (!env.YEONGNYANGI_QUEUE || terminal(row) || !hasRequestAccess(row)) return false;
  const now = new Date();
  const claimed = await withMongoRetry(env, () => YeongnyangiRequest.findOneAndUpdate({
    _id:row._id, state:{$in:['PAID','GENERATING','FORTUNE_FAILED']},
    $or:[{queuedUntil:null},{queuedUntil:{$lte:now}},{queuedChapter:{$ne:row.chapters.length}}],
  }, {$set:{queuedChapter:row.chapters.length,queuedUntil:new Date(now.getTime()+chapterLeaseMs(row))}}, {new:true}).lean());
  if (!claimed) {
    const pending=await withMongoRetry(env,()=>YeongnyangiRequest.findOne({
      _id:row._id,queuedChapter:row.chapters.length,queuedUntil:{$gt:now},
    }).select('_id').lean());
    return Boolean(pending);
  }
  try {
    const delaySeconds = Math.max(0, Math.ceil((new Date(row.nextAttemptAt || 0).getTime()-now.getTime())/1000));
    await env.YEONGNYANGI_QUEUE.send({requestId:String(row._id)}, {delaySeconds});
    return true;
  } catch {
    // Release only this dispatch marker; a newer chapter's dispatch wins.
    await withMongoRetry(env, () => YeongnyangiRequest.updateOne({_id:row._id,queuedChapter:row.chapters.length,queuedUntil:claimed.queuedUntil},{$set:{queuedUntil:null}}));
    console.warn('[yeongnyangi-queue]', JSON.stringify({outcome:'enqueue_failed'}));
    return false;
  }
}

// Waiting for a backoff or another worker's lease is not a failure: ack and publish a delayed copy so it never
// spends max_retries (S9-Y). Without the binding or when publishing fails, the old retry keeps the message.
const MAX_QUEUE_DELAY_SECONDS = 43200;
async function deferUntilDue(env, message, id, due) {
  const delaySeconds = Math.min(MAX_QUEUE_DELAY_SECONDS, Math.max(1, Math.ceil((due-Date.now())/1000)));
  if (env?.YEONGNYANGI_QUEUE) {
    try { await env.YEONGNYANGI_QUEUE.send({requestId:id}, {delaySeconds}); message.ack(); return; }
    catch { console.warn('[yeongnyangi-queue]', JSON.stringify({requestId:id,outcome:'defer_send_failed'})); }
  }
  message.retry({delaySeconds});
}

// Completion mail runs beside generation, never inside it: its failure cannot touch the stored result or the ack.
// With ctx it outlives this message; without ctx (tests, scripts) it is awaited. The 10-minute sweep retries misses.
function notifyCompleted(env, row, dependencies) {
  const task = Promise.resolve().then(async () => {
    const notify = dependencies.notifyCompleted || (await import('./completion-mail.js')).sendCompletionMail;
    return notify(env, row);
  }).catch(() => { console.warn('[yeongnyangi-queue]', JSON.stringify({ outcome: 'completion_mail_failed' })); });
  if (typeof dependencies.ctx?.waitUntil === 'function') { dependencies.ctx.waitUntil(task); return undefined; }
  return task;
}

export async function consumeConsultationQueue(batch, env, dependencies = {}) {
  const service = dependencies.service || await import('./service');
  const read = dependencies.read || (async id => {
    await connectDb(env);
    return withMongoRetry(env, () => YeongnyangiRequest.findById(id).lean());
  });
  const enqueue = dependencies.enqueue || enqueueConsultation;
  for (const message of batch.messages) {
    if (/^[a-f0-9]{64}$/.test(message.body?.followupRequestId || '')) {
      try {
        const { recoverPremiumFollowup } = await import('./question-followup.ts');
        await recoverPremiumFollowup(env,message.body.followupRequestId,
          async (env,args)=>(await import('../lib/life-calibration-compute.js')).loadSelfLifeCalibration(env,args));
        message.ack();
      } catch { message.retry({delaySeconds:60}); }
      continue;
    }
    if (message.body?.neoEducationRequestId) {
      const { neoEducationRequestId, userId } = message.body;
      if (!/^ne-[a-f0-9]{32}$/.test(neoEducationRequestId) || !/^[a-f0-9]{24}$/.test(userId || '')) { message.ack(); continue; }
      try {
        const processNeo = dependencies.processNeoEducation || (await import('../neo-education/work.js')).processNeoEducationOrder;
        await processNeo(env, userId, neoEducationRequestId);
        message.ack();
      } catch { message.retry({ delaySeconds: 30 }); }
      continue;
    }
    if (message.body?.beautyRequestId) {
      const { beautyOrderId } = await import('../yeoni-beauty/billing.js');
      const { beautyRequestId, userId } = message.body;
      if (!beautyOrderId.test(beautyRequestId) || !/^[a-f0-9]{24}$/.test(userId || '')) { message.ack(); continue; }
      try {
        const processBeauty = dependencies.processBeauty || (await import('../yeoni-beauty/work.js')).processBeautyOrder;
        await processBeauty(env, userId, beautyRequestId);
        message.ack();
      } catch { message.retry({ delaySeconds: 30 }); }
      continue;
    }
    const id = message.body?.requestId;
    if (!/^[a-f0-9]{64}$/.test(id || '')) { message.ack(); continue; }
    try {
      let row = await read(id);
      if (terminal(row)) { message.ack(); continue; }
      // Staging only: allowlisted owners get the production LLM view; production is a no-op.
      const rowEnv = stagingLlmEnvForUser(env, String(row.userId));
      if (!hasRequestAccess(row)) row = await service.activateFortune(rowEnv,String(row.userId),id);
      if (terminal(row)) { message.ack(); continue; }
      const due = Math.max(new Date(row.nextAttemptAt || 0).getTime(), new Date(row.leaseUntil || 0).getTime());
      if (due > Date.now()) { await deferUntilDue(env, message, id, due); continue; }
      row = await service.generateNextChapter(rowEnv,String(row.userId),id,'queue', ...(row.snapshot?.lifeHistoryRevision ? [async (env, args) => (await import('../lib/life-calibration-compute.js')).loadSelfLifeCalibration(env,args)] : []));
      if (row?.state === 'COMPLETED') await notifyCompleted(env, row, dependencies);
      if (!terminal(row)) {
        // Requeue after *every* saved chapter. No single invocation owns a book.
        if (!await enqueue(rowEnv,row)) { message.retry({delaySeconds:30}); continue; }
      }
      message.ack();
    } catch (error) {
      let row;
      try { row = await read(id); }
      catch { message.retry({delaySeconds:30}); continue; }
      console.warn('[yeongnyangi-queue]',JSON.stringify({requestId:id,chapter:row?.chapters?.length || 0,outcome:String(error?.code || 'GENERATION_FAILED')}));
      if (terminal(row) || ['PAYMENT_REQUIRED','PAYMENT_NOT_ACTIVE','FORTUNE_NOT_FOUND'].includes(error?.code || error?.payload?.code)) message.ack();
      else {
        // Only this delivery's own recorded quality failure skips the 30s floor; a stale one never shortens other errors.
        const quality=row?.state==='FORTUNE_FAILED'&&row?.lastFailure?.stage==='quality'&&row.lastFailure.code===String(error?.code || 'GENERATION_FAILED').slice(0,80);
        message.retry({delaySeconds:Math.max(quality?1:30,Math.ceil((new Date(row?.nextAttemptAt || 0).getTime()-Date.now())/1000))});
      }
    }
  }
}
