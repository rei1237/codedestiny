import { isV2OrderId } from '../payments/order-id.js';
import { createHash, randomUUID } from 'node:crypto';
import { connectDb, withMongoRetry } from './db.js';
import { GgulDeliveryJob } from './ggul-delivery-model.js';
import { GGUL_LEASE_MS, GGUL_DELIVERY_RETRY_HEADER, inGgulDeliveryWorker, runWithGgulDeliveryWorker } from './ggul-delivery-context.js';
import { GGUL_QUEUE_SERVICES, readGgulDelivery, resumeGgulDelivery, ggulDeliveryState, isTossGgulDelivery } from './ggul-delivery-adapters.js';
import { stagingLlmEnvForUser } from './staging-real-llm.js';

const MAX_DELAY_SECONDS = 43200;
// Thrown provider/storage/infrastructure failures wait this long before the next
// transport attempt; the explicit value overrides the consumer retry_delay.
export const GGUL_PROVIDER_RETRY_DELAY_SECONDS = 180;
// Only an explicit 'quality' retry header shortens the wait; anything else keeps
// the exponential provider/outage backoff below.
const GGUL_QUALITY_RETRY_MS = 10000;
const GGUL_QUALITY_RETRY_LIMIT = 12;
const retryKind = response => String(response?.headers?.get?.(GGUL_DELIVERY_RETRY_HEADER) || '').trim().toLowerCase();
const idFor = (service, userId, recordId) => createHash('sha256').update(JSON.stringify([service, String(userId), String(recordId)])).digest('hex');
const messageBody = job => ({ version: 1, jobId: job._id, dispatchToken: job.dispatchToken });
const codeOf = error => String(error?.code || 'DELIVERY_UNAVAILABLE').replace(/[^A-Z0-9_:-]/gi, '').slice(0, 80);
const delay = date => Math.min(MAX_DELAY_SECONDS, Math.max(1, Math.ceil((new Date(date).getTime() - Date.now()) / 1000)));
// Compare persisted content, not attempt counters or status-only transitions.
// Native services keep their checkpoints in different existing fields.
const progressVolatile = new Set(['status', 'attempts', 'updatedAt', 'createdAt', 'generatedAt', 'savedAt', 'lastError', 'errors', 'issues', 'qualityIssues', 'usage', 'latencyMs']);
const progress = row => createHash('sha256').update(JSON.stringify([
  row?.metadata?.paidNarrative?.parts, row?.metadata?.chapters, row?.metadata?.celestialDelivery?.delivery?.parts,
  row?.llmMeta?.savedSections, row?.llmMeta?.sections, row?.llmMeta?.delivery?.parts, row?.llmMeta?.refinement?.sections,
  row?.llmMeta?.checkpoints, row?.llmMeta?.drafts, row?.generationCheckpoint?.parts,
  row?.result, row?.chapters, row?.messages, row?.sections,
], (key, value) => progressVolatile.has(key) ? undefined : value)).digest('hex');

export async function enqueueGgulDelivery(env, { service, userId, recordId }, options = {}) {
  if (!env.GGUL_DELIVERY_QUEUE || inGgulDeliveryWorker()) return false;
  if (!GGUL_QUEUE_SERVICES.includes(service) || !userId || !recordId) throw new Error('DELIVERY_ID_REQUIRED');
  const reference = { service, userId: String(userId), recordId: String(recordId) };
  const original = await (options.read || readGgulDelivery)(env, reference);
  if (!original) throw new Error('DELIVERY_SOURCE_MISSING');
  if (await isTossGgulDelivery(env, reference, original)) return false;
  const model = options.model || GgulDeliveryJob, now = new Date(options.now ?? Date.now());
  const _id = idFor(service, userId, recordId);
  await withMongoRetry(env, () => model.updateOne({ _id }, { $setOnInsert: {
    service, userId: String(userId), recordId: String(recordId), status: 'pending', createdAt: now, updatedAt: now,
    expiresAt: new Date(now.getTime() + (service === 'paid-narrative' ? 6 : 7) * 86400000), nextAttemptAt: now, queuedUntil: null, leaseUntil: null,
  } }, { upsert: true }), { retries: 0 });
  let job = await withMongoRetry(env, () => model.findById(_id).lean());
  if (!job || job.service !== service || job.userId !== String(userId) || job.recordId !== String(recordId)) throw new Error('DELIVERY_SAVE_UNCONFIRMED');
  if (job.status === 'review_required') {
    const row = await (options.read || readGgulDelivery)(env, job);
    const reopened = Math.max(...[row?.llmMeta?.retryable?.reopenedAt, row?.metadata?.retryReopenedAt,
      row?.metadata?.paidNarrativeRetry?.reopenedAt, row?.result?.namingPrompt?.retryable?.reopenedAt,
      row?.deliveryMeta?.retryable?.reopenedAt].map(at => +new Date(at || 0)));
    // Before the tea adapter persisted its first checkpoint, resume returned 404.
    // Only an authenticated paid replay restoring that missing input can unstick
    // the original job. Preserve its deadline and never reset a spent budget.
    const restoredAt = +new Date(row?.generationCheckpoint?.recoveredAt || 0);
    const restored = service === 'fortune-tea-house' && job.code === 'DELIVERY_REVIEW_REQUIRED'
      && restoredAt > +new Date(job.updatedAt) && restoredAt <= +now && +new Date(job.expiresAt) > +now
      && !job.firstSavedAt && !job.lastProgressAt && !job.completedAt
      && row?.userId === job.userId && row.resultId === job.recordId && row.status === 'generating'
      && row.deliveryRequestId && row.generationCheckpoint.requestBody && !row.result
      && !row.refundedAt && !row.revokedAt && !row.passRefund && !row.llmMeta?.retryable;
    if ((restored || reopened > +new Date(job.updatedAt)) && ggulDeliveryState(row) === 'pending') {
      const resumed = await withMongoRetry(env, () => model.findOneAndUpdate({ _id, status: 'review_required', updatedAt: job.updatedAt }, {
        $set: { status: 'pending', updatedAt: now, nextAttemptAt: now, queuedUntil: null, leaseUntil: null, leaseToken: '',
          expiresAt: restored ? job.expiresAt : new Date(reopened + (service === 'paid-narrative' ? 6 : 7) * 86400000), alertedAt: null, code: '' },
      }, { new: true }).lean(), { retries: 0 });
      if (resumed) job = resumed;
    }
  }
  if (job.status === 'pending') await publish(env, job, model);
  return true; // a failed publish is still admitted: the persisted outbox is authoritative
}

async function publish(env, job, model = GgulDeliveryJob) {
  const at = new Date(), dispatchToken = randomUUID();
  const claim = await withMongoRetry(env, () => model.findOneAndUpdate({ _id: job._id, status: 'pending',
    $and: [
      { $or: [{ queuedUntil: null }, { queuedUntil: { $lte: at } }] },
      { $or: [{ leaseUntil: null }, { leaseUntil: { $lte: at } }] },
    ],
  }, { $set: { queuedUntil: new Date(at.getTime() + GGUL_LEASE_MS), dispatchToken } }, { new: true }).lean(), { retries: 0 });
  if (!claim) return true;
  try {
    await env.GGUL_DELIVERY_QUEUE.send(messageBody(claim), { delaySeconds: Math.max(0, delay(claim.nextAttemptAt) - 1) });
    return true;
  } catch {
    await withMongoRetry(env, () => model.updateOne({ _id: job._id, dispatchToken }, { $set: { queuedUntil: null } }), { retries: 0 });
    console.warn('[ggul-delivery]', JSON.stringify({ jobId: job._id, service: job.service, code: 'PUBLISH_PENDING' }));
    return false;
  }
}

// Each invocation owns one existing service wave; its own checkpoints, attempt
// limits and refund checks remain in force. Messages contain no customer data.
export async function consumeGgulDeliveryQueue(batch, env, options = {}) {
  const model = options.model || GgulDeliveryJob, read = options.read || readGgulDelivery;
  await (options.connectDb || connectDb)(env);
  for (const message of batch.messages) {
    if (message.body?.version === 1 && typeof message.body.fusionFollowupId === 'string' && /^[a-zA-Z0-9-]{8,120}$/.test(message.body.fusionFollowupId)) {
      try {
        const { deliverFusionFollowup } = await import('./fusion-followup.js');
        await deliverFusionFollowup(env, message.body.fusionFollowupId);
        message.ack();
      } catch { message.retry({ delaySeconds: GGUL_PROVIDER_RETRY_DELAY_SECONDS }); }
      continue;
    }
    if (message.body?.version === 1 && isV2OrderId(message.body.paidOrderId)) {
      try {
        const dispatch = options.dispatchOrder || (await import('../payments/consultation-dispatch.js')).dispatchConsultationOrder;
        await dispatch(env, message.body.paidOrderId);
        message.ack();
      } catch { message.retry({ delaySeconds: GGUL_PROVIDER_RETRY_DELAY_SECONDS }); }
      continue;
    }
    if (message.body?.version === 1 && /^[a-f0-9]{64}$/.test(message.body?.intentId || '')) {
      try {
        const process = options.processPrepared || (await import('./ggul-prepared-delivery.js')).processPreparedGgulDelivery;
        const outcome = await process(env, message.body.intentId);
        // An unpaid intent is not a failed delivery. Its durable nextAttemptAt
        // is checked by the outbox; transport retries would exhaust the DLQ
        // while a customer is still choosing a payment method.
        if (outcome === 'busy') {
          await env.GGUL_DELIVERY_QUEUE.send(message.body, { delaySeconds: 60 });
        }
        message.ack();
      } catch { message.retry({ delaySeconds: GGUL_PROVIDER_RETRY_DELAY_SECONDS }); }
      continue;
    }
    const id = message.body?.jobId;
    if (message.body?.version !== 1 || !/^[a-f0-9]{64}$/.test(id || '')) { message.ack(); continue; }
    let job, token;
    try {
      job = await withMongoRetry(env, () => model.findById(id).lean());
      if (!job || job.status !== 'pending') { message.ack(); continue; }
      // An older publication must not run, or enqueue a copy of, its successor.
      if (message.body.dispatchToken && message.body.dispatchToken !== job.dispatchToken) { message.ack(); continue; }
      const due = Math.max(new Date(job.nextAttemptAt || 0).getTime(), new Date(job.leaseUntil || 0).getTime());
      if (due > Date.now()) {
        await env.GGUL_DELIVERY_QUEUE.send(messageBody(job), { delaySeconds: delay(due) });
        message.ack(); continue;
      }
      token = randomUUID();
      job = await withMongoRetry(env, () => model.findOneAndUpdate({ _id: id, status: 'pending',
        dispatchToken: job.dispatchToken ?? null, nextAttemptAt: job.nextAttemptAt ?? null,
        $or: [{ leaseUntil: null }, { leaseUntil: { $lte: new Date() } }],
      }, { $set: { leaseToken: token, leaseUntil: new Date(Date.now() + GGUL_LEASE_MS), queuedUntil: null } }, { new: true }).lean(), { retries: 0 });
      // The replacement publication, active owner, or durable outbox now owns this schedule.
      if (!job) { message.ack(); continue; }
      const before = await read(env, job);
      let state = ggulDeliveryState(before), response;
      if (state === 'pending' && new Date(job.expiresAt).getTime() > Date.now()) {
        response = await runWithGgulDeliveryWorker(() => (options.resume || resumeGgulDelivery)(stagingLlmEnvForUser(env, job.userId), job, before));
      }
      const after = await read(env, job); // persistence, not HTTP success, decides delivery
      state = ggulDeliveryState(after);
      if (state === 'missing') throw Object.assign(new Error('Stored result missing'), { code: 'RESULT_STORAGE_UNAVAILABLE' });
      if (state === 'pending' && response?.status >= 500) throw Object.assign(new Error('Delivery temporarily unavailable'), { code: 'PROVIDER_OR_STORAGE_PENDING' });
      if (state === 'pending' && response?.status >= 400 && response.status !== 429) state = 'review_required';
      const advanced = progress(after) !== progress(before);
      // A validation reject spends a bounded quality round, not a provider
      // outage: retry it within seconds instead of growing the backoff.
      const quality = !advanced && state === 'pending' && retryKind(response) === 'quality'
        && (job.qualityStalls || 0) < GGUL_QUALITY_RETRY_LIMIT;
      const stalls = advanced ? 0 : quality ? (job.stalls || 0) : (job.stalls || 0) + 1;
      if (state === 'pending' && new Date(job.expiresAt).getTime() <= Date.now()) state = 'review_required';
      const fields = { status: state, leaseUntil: null, leaseToken: '', updatedAt: new Date(), stalls,
        ...(quality ? { qualityStalls: (job.qualityStalls || 0) + 1 } : advanced && job.qualityStalls ? { qualityStalls: 0 } : {}),
        ...(state !== job.status || advanced ? { alertedAt: null, alertedCode: '' } : {}),
        nextAttemptAt: new Date(Date.now() + (advanced ? 1000 : quality ? GGUL_QUALITY_RETRY_MS : Math.min(3600000, 30000 * 2 ** Math.min(stalls, 7)))),
        ...(advanced && !job.firstSavedAt ? { firstSavedAt: new Date() } : {}),
        ...(advanced ? { lastProgressAt: new Date() } : {}),
        ...(state === 'completed' ? { completedAt: new Date(), code: '' } : {}),
        ...(state === 'review_required' ? { code: 'DELIVERY_REVIEW_REQUIRED' } : {}),
      };
      await withMongoRetry(env, () => model.updateOne({ _id: id, leaseToken: token }, { $set: fields }), { retries: 0 });
      const confirmed = await withMongoRetry(env, () => model.findById(id).lean());
      if (confirmed?.leaseToken === token || confirmed?.status !== state) throw new Error('DELIVERY_SAVE_UNCONFIRMED');
      console.info('[ggul-delivery]', JSON.stringify({ jobId: id, service: job.service, state, advanced, response: response?.status }));
      if (state === 'pending' && !await publish(env, confirmed, model)) { message.retry({ delaySeconds: 30 }); continue; }
      message.ack();
      if (state === 'completed') {
        const notify = options.notifyCompleted || (async () => {
          const { sendGgulCompletionMail } = await import('./ggul-delivery-notifications.js');
          await sendGgulCompletionMail(env, confirmed);
        });
        const task = Promise.resolve().then(notify).catch(() => {});
        if (options.ctx?.waitUntil) options.ctx.waitUntil(task);
        else await task;
      }
    } catch (error) {
      if (token) await withMongoRetry(env, () => model.updateOne({ _id: id, leaseToken: token }, {
        $set: { leaseToken: '', leaseUntil: null, queuedUntil: null, code: codeOf(error), nextAttemptAt: new Date(Date.now() + GGUL_PROVIDER_RETRY_DELAY_SECONDS * 1000) },
      }), { retries: 0 }).catch(() => {});
      console.warn('[ggul-delivery]', JSON.stringify({ jobId: id, code: codeOf(error) }));
      message.retry({ delaySeconds: GGUL_PROVIDER_RETRY_DELAY_SECONDS });
    }
  }
}

export async function consumeGgulDeliveryDeadLetters(batch, env, options = {}) {
  const model = options.model || GgulDeliveryJob;
  await (options.connectDb || connectDb)(env);
  for (const message of batch.messages) {
    if (message.body?.version === 1 && /^[a-f0-9]{64}$/.test(message.body?.intentId || '')) {
      try {
        const { markPreparedGgulDeadLetter } = await import('./ggul-prepared-delivery.js');
        await markPreparedGgulDeadLetter(env, message.body.intentId, { messageTimestamp: message.timestamp, dispatchToken: message.body.dispatchToken }); message.ack();
      } catch { message.retry({ delaySeconds: 60 }); }
      continue;
    }
    const id = message.body?.jobId;
    if (message.body?.version !== 1 || !/^[a-f0-9]{64}$/.test(id || '')) { message.ack(); continue; }
    try {
      const job = await withMongoRetry(env, () => model.findById(id).lean());
      const sentAt = +new Date(message.timestamp || 0), now = Date.now();
      // A delayed failure from an older publication must not stop a newer wave.
      // Unknown/legacy messages leave recovery to the durable outbox.
      if (!job || job.status !== 'pending' || !message.body.dispatchToken || job.dispatchToken !== message.body.dispatchToken
        || !sentAt || +new Date(job.leaseUntil || 0) > now
        || Math.max(+new Date(job.lastProgressAt || 0), +new Date(job.updatedAt || 0)) > sentAt) {
        message.ack(); continue;
      }
      const row = await (options.read || readGgulDelivery)(env, job);
      const stored = ggulDeliveryState(row);
      if (stored === 'missing') throw new Error('RESULT_STORAGE_UNAVAILABLE');
      const status = ['completed', 'cancelled'].includes(stored) ? stored : 'review_required';
      await withMongoRetry(env, () => model.updateOne({ _id: id, status: 'pending', dispatchToken: job.dispatchToken,
        updatedAt: job.updatedAt, leaseUntil: job.leaseUntil, lastProgressAt: job.lastProgressAt,
      }, {
        $set: { status, code: status === 'review_required' ? 'QUEUE_RETRIES_EXHAUSTED' : '', updatedAt: new Date(now),
          leaseUntil: null, leaseToken: '', ...(status === 'completed' ? { completedAt: new Date(now) } : {}) },
      }), { retries: 0 });
      message.ack();
    } catch { message.retry({ delaySeconds: 60 }); }
  }
}

export async function dispatchGgulDeliveryOutbox(env, options = {}) {
  if (!env.GGUL_DELIVERY_QUEUE) return { queued: 0 };
  const model = options.model || GgulDeliveryJob;
  await (options.connectDb || connectDb)(env);
  const at = new Date();
  const jobs = await withMongoRetry(env, () => model.find({ status: 'pending', nextAttemptAt: { $lte: at },
    $and: [{ $or: [{ leaseUntil: null }, { leaseUntil: { $lte: at } }] }, { $or: [{ queuedUntil: null }, { queuedUntil: { $lte: at } }] }],
  }).sort({ nextAttemptAt: 1 }).limit(40).lean());
  let queued = 0;
  for (const job of jobs) if (await publish(env, job, model)) queued++;
  return { queued };
}
