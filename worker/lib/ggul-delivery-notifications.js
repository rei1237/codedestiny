import { randomUUID } from 'node:crypto';
import { GgulDeliveryJob } from './ggul-delivery-model.js';
import { User } from './models.js';
import { withMongoRetry, connectDb } from './db.js';
import { sendEmail } from './resend.js';
import { ggulDeliveryLink } from './ggul-delivery-status.js';
import { BRAND_FACTS } from '../../lib/brand/brand-facts.mjs';

const DAY = 86400000;
const mailDue = now => ({ $and: [
  { $or: [{ 'mail.leaseUntil': null }, { 'mail.leaseUntil': { $lte: new Date(now) } }] },
  { $or: [{ 'mail.nextAttemptAt': null }, { 'mail.nextAttemptAt': { $lte: new Date(now) } }] },
] });
const retryAt = (now, attempts) => new Date(now + Math.min(3600000, 60000 * 2 ** Math.min(Math.max(0, attempts - 1), 6)));
function withMailTimeout(promise, ms) {
  let timer;
  return Promise.race([
    Promise.resolve(promise).finally(() => clearTimeout(timer)),
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('MAIL_TIMEOUT')), ms); }),
  ]);
}
export async function sendGgulCompletionMail(env, job, options = {}) {
  const model = options.model || GgulDeliveryJob, send = options.send || sendEmail, now = options.now ?? Date.now();
  if (job?.status !== 'completed' || !job.completedAt || now - new Date(job.completedAt).getTime() >= DAY) return 'ineligible';
  const token = randomUUID();
  let nextAttemptAt = retryAt(now, 1);
  try {
    const claimed = await withMongoRetry(env, () => model.findOneAndUpdate({ _id: job._id, status: 'completed',
      'mail.sentAt': null, 'mail.skipped': null,
      ...mailDue(now),
    }, { $set: { 'mail.token': token, 'mail.leaseUntil': new Date(now + 90000),
      'mail.lastAttemptAt': new Date(now), 'mail.nextAttemptAt': new Date(now + 90000) },
      $inc: { 'mail.attempts': 1 },
    }, { new: true }).lean(), { retries: 0 });
    if (!claimed) return 'taken';
    nextAttemptAt = retryAt(now, Number(claimed.mail?.attempts) || 1);
    const owner = { _id: job._id, 'mail.token': token };
    if (claimed.lastViewedAt && +new Date(claimed.lastViewedAt) >= +new Date(claimed.completedAt)) {
      await withMongoRetry(env, () => model.updateOne(owner, { $set: { 'mail.skipped': 'viewed', 'mail.leaseUntil': null } }), { retries: 0 });
      return 'viewed';
    }
    const user = options.readUser ? await options.readUser(claimed.userId)
      : await withMongoRetry(env, () => User.findById(claimed.userId).select('email').lean());
    if (!user?.email) {
      await withMongoRetry(env, () => model.updateOne(owner, { $set: { 'mail.skipped': 'no_email', 'mail.leaseUntil': null } }), { retries: 0 });
      return 'no_email';
    }
    const { serviceName, href } = ggulDeliveryLink(claimed);
    const url = new URL(href, BRAND_FACTS.service.siteUrl).href;
    const text = `${serviceName} 결과가 준비되었어요.\n\n결제하신 계정으로 로그인해 결과를 확인해 주세요.\n${url}\n\n보관함: ${BRAND_FACTS.service.siteUrl}/records/`;
    const result = await withMailTimeout(send(env, { to: user.email, subject: '[꿀꿀 운세] 상담 결과가 준비되었어요', text,
      idempotencyKey: `ggul-complete:${job._id}` }), options.sendTimeoutMs ?? 8000);
    await withMongoRetry(env, () => model.updateOne(owner, { $set: { 'mail.leaseUntil': null,
      ...(result?.ok ? { 'mail.sentAt': new Date(now), 'mail.code': '', 'mail.nextAttemptAt': null }
        : { 'mail.code': result?.configError ? 'MAIL_CONFIG_ERROR' : 'MAIL_PENDING', 'mail.nextAttemptAt': nextAttemptAt }),
    } }), { retries: 0 });
    return result?.ok ? 'sent' : 'pending';
  } catch {
    await withMongoRetry(env, () => model.updateOne({ _id: job._id, 'mail.token': token },
      { $set: { 'mail.code': 'MAIL_PENDING', 'mail.nextAttemptAt': nextAttemptAt } }), { retries: 0 }).catch(() => {});
    return 'pending'; // lease expiry retries a crash; result state is never changed
  }
}

export function ggulDeliveryAlertCode(job, now = Date.now()) {
  if (job.status === 'review_required') return job.code || 'DELIVERY_REVIEW_REQUIRED';
  if (job.status === 'pending' && !job.firstSavedAt && now - +new Date(job.createdAt) >= 300000) return 'PAID_WITHOUT_FIRST_SAVE';
  if (job.status === 'pending' && job.leaseUntil && now - +new Date(job.leaseUntil) >= 300000) return 'STALE_DELIVERY_LEASE';
  if (job.status === 'pending' && job.firstSavedAt && now - +new Date(job.lastProgressAt || job.firstSavedAt) >= 1800000
    && (!job.leaseUntil || +new Date(job.leaseUntil) <= now)) return 'DELIVERY_PROGRESS_STALLED';
  if (job.status === 'completed' && job.mail?.code && !job.mail?.sentAt && now - +new Date(job.completedAt) >= 300000) return job.mail.code;
  return '';
}

export async function runGgulDeliveryNotifications(env, options = {}) {
  const model = options.model || GgulDeliveryJob, now = options.now ?? Date.now();
  await (options.connectDb || connectDb)(env);
  const mail = await withMongoRetry(env, () => model.find({ status: 'completed', completedAt: { $gte: new Date(now - DAY) },
    'mail.sentAt': null, 'mail.skipped': null, ...mailDue(now),
  // Untouched and least recently attempted jobs go first. A few permanent
  // recipient failures must not monopolize every sweep until the 24h cutoff.
  }).sort({ 'mail.lastAttemptAt': 1, completedAt: 1 }).limit(5).lean());
  for (const job of mail) await sendGgulCompletionMail(env, job, { ...options, now, model });
  const jobs = await withMongoRetry(env, () => model.find({ $or: [
    { status: { $in: ['pending', 'review_required'] } },
    { status: 'completed', 'mail.code': { $in: ['MAIL_CONFIG_ERROR', 'MAIL_PENDING'] }, 'mail.sentAt': null },
  ],
    alertedAt: null,
  }).sort({ createdAt: 1 }).limit(40).lean());
  const alerts = jobs.map(job => ({ job, code: ggulDeliveryAlertCode(job, now) })).filter(row => row.code).slice(0, 10);
  const preparedModel = options.preparedModel || (await import('./ggul-prepared-model.js')).GgulPreparedDelivery;
  const held = (await withMongoRetry(env, () => preparedModel.find({ alertPending: true, alertedAt: null })
    .select('_id service code updatedAt').sort({ createdAt: 1 }).limit(10).lean())).slice(0, 10 - alerts.length);
  if (!alerts.length && !held.length) return { mailed: mail.length, alerted: 0 };
  const notify = options.notify || (await import('../payments/fulfillment-alert.js')).createOperatorAlertSender(env);
  const sent = await notify({ subject: `[결제 전달] 확인 필요 ${alerts.length + held.length}건`,
    text: [...alerts.map(({ job, code }) => `${job._id.slice(0, 12)} · ${job.service} · ${code}`),
      ...held.map(job => `${job._id.slice(0, 12)} · ${job.service} · ${job.code || 'ADMISSION_REVIEW_REQUIRED'}`)].join('\n'),
  });
  if (!sent?.delivered) return { mailed: mail.length, alerted: 0 };
  for (const { job, code } of alerts) await withMongoRetry(env, () => model.updateOne({ _id: job._id, status: job.status, updatedAt: job.updatedAt, alertedAt: null },
    { $set: { alertedAt: new Date(now), alertedCode: code } }), { retries: 0 });
  for (const job of held) await withMongoRetry(env, () => preparedModel.updateOne({ _id: job._id, updatedAt: job.updatedAt, alertPending: true },
    { $set: { alertedAt: new Date(now), alertPending: false } }), { retries: 0 });
  return { mailed: mail.length, alerted: alerts.length + held.length };
}
