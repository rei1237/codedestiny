import { createHash, createHmac } from 'node:crypto';
import { getEnv } from './env.js';

const scopes = ['daily', 'monthly', 'recipientDaily'];
const stopped = error => ({ ok: false, status: 503, error });
const dayOf = now => new Date(now).toISOString().slice(0, 10);

// Reserve every recipient and both calendar limits in one transaction. No
// provider request is made inside a retriable transaction.
async function reserve(env, buckets) {
  const { mongoose, withMongoRetry, mongoTransactionOptions } = await import('./db.js');
  const { scopeConnection } = await import('./db-scope-connection.js');
  const { AbuseScore } = await import('./models.js');
  return withMongoRetry(env, async () => {
    const connection = scopeConnection() || mongoose.connection;
    return connection.transaction(async session => {
      const counts = [];
      for (const { scope, key, limit, amount, expiresAt } of buckets) {
        const digest = createHash('sha256').update('resend-budget/' + key).digest('hex');
        const row = await AbuseScore.collection.findOneAndUpdate({
          _id: new mongoose.Types.ObjectId(digest.slice(0, 24)),
          subjectHash: digest, kind: 'rate_limit', endpoint: 'resend:' + scope,
          score: { $lte: limit - amount },
        }, {
          $inc: { score: amount }, $setOnInsert: { expiresAt }, $currentDate: { updatedAt: true },
        }, { session, upsert: true, returnDocument: 'after', includeResultMetadata: false });
        if (!row || !Number.isSafeInteger(row.score) || row.score < amount || row.score > limit) throw Error('invalid_resend_counter');
        counts.push(row.score);
      }
      return counts;
    }, mongoTransactionOptions(env));
  }, { retries: 0 });
}

async function notifyThreshold(env, reached) {
  const { notifyOperators } = await import('./feedback-notify.js');
  const { sendOperatorAlert } = await import('./ops-alert.js');
  const text = reached.map(({ scope, used, limit }) =>
    `${scope === 'monthly' ? '월간' : '일간'} 발송 예약 ${used}/${limit}건 (UTC)`).join('\n');
  console.warn('[resend-budget] threshold', reached);
  await sendOperatorAlert(env, notifyOperators, { subject: '[메일] 발송량 한도 확인', text, skipEmail: true });
}

// The existing account configuration stays in force until operations supplies
// actual limits. "paused" can stop sends even when storage is unavailable.
export async function reserveResendBudget(env, recipients, options = {}) {
  const raw = getEnv(env, 'RESEND_SEND_LIMITS');
  if (!raw) return { ok: true };
  if (raw === 'paused') return stopped('mail_paused');
  let limits;
  try { limits = JSON.parse(raw); } catch { return stopped('mail_budget_invalid'); }
  if (!limits || Object.keys(limits).length !== scopes.length ||
      scopes.some(key => !Number.isSafeInteger(limits[key]) || limits[key] < 0)) return stopped('mail_budget_invalid');

  const clock = options.clock || Date.now, now = clock(), day = dayOf(now), month = day.slice(0, 7);
  const nextDay = new Date(Date.parse(day + 'T00:00:00Z') + 86_400_000);
  const nextMonth = new Date(month + '-01T00:00:00Z');
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const amounts = new Map();
  const secret = getEnv(env, 'SECURITY_LOG_HASH_SECRET') || getEnv(env, 'JWT_SECRET') || getEnv(env, 'RESEND_API_KEY');
  if (!secret) return stopped('mail_budget_invalid');
  for (const entry of recipients) {
    const match = typeof entry === 'string' && /^(?:[^<>,;\r\n]*<([^<>\s,;@]+@[^<>\s,;@]+)>|([^<>\s,;@]+@[^<>\s,;@]+))$/u.exec(entry.trim());
    if (!match) return stopped('mail_recipient_invalid');
    const address = (match[1] || match[2]).toLowerCase();
    const hash = createHmac('sha256', secret).update(day + '/' + address).digest('hex');
    amounts.set(hash, (amounts.get(hash) || 0) + 1);
  }
  if (!amounts.size) return stopped('mail_recipient_invalid');
  const buckets = [
    { scope: 'monthly', key: 'month/' + month, amount: recipients.length, expiresAt: nextMonth },
    { scope: 'daily', key: 'day/' + day, amount: recipients.length, expiresAt: nextDay },
    ...Array.from(amounts, ([hash, amount]) => ({ scope: 'recipientDaily', key: 'recipient/' + hash, amount, expiresAt: nextDay })),
  ].map(b => ({ ...b, limit: limits[b.scope] }));
  if (buckets.some(b => b.amount > b.limit)) return stopped('mail_budget_exhausted');
  let counts;
  try { counts = await (options.reserve || reserve)(env, buckets); }
  catch (error) { return stopped(error?.code === 11000 ? 'mail_budget_exhausted' : 'mail_budget_unavailable'); }
  const reached = [];
  for (const [i, { scope, limit, amount }] of buckets.entries()) {
    if (scope === 'recipientDaily') continue;
    const used = counts[i];
    if ([0.8, 1].some(level => used - amount < Math.ceil(limit * level) && used >= Math.ceil(limit * level))) {
      reached.push({ scope, used, limit });
    }
  }
  if (reached.length) {
    try { await (options.notify || notifyThreshold)(env, reached); }
    catch { console.warn('[resend-budget] threshold notification unavailable'); }
  }
  return dayOf(clock()) === day ? { ok: true } : stopped('mail_budget_window_changed');
}
