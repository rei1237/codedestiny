/**
 * Read-only backfill audit (2026-12-11). Per-use card / easy-pay runs of heukwol, ziwei-deep-report and
 * relationship-boundary-test opened their execution ledger without the PG reference (fixed in d9e3367bb2,
 * fd57f9666f, 553d318bdf). When such a run failed, runPaymentCancel found no key, skipped the card cancel,
 * and the ledger ended refund_failed while the Payment stayed paid.
 *
 * Counts only: no writes, no HTTP, no PG calls, no names, e-mails, user ids, payment ids or birth data in
 * the output. Ledger _ids may be written to a local file (--ids-out) for a later, separately approved action.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

// Ledger featureKey (= serviceexecutiontransactions.featureKey) per service, read from the routes:
// worker/lib/heukwol-report.js HEUKWOL_FEATURE_KEY, worker/routes/ziwei-deep-report.js FEATURE_KEY
// (ZIWEI_DEEP_PDF_META.featureKey), worker/routes/relationship-boundary-test.js FEATURE_KEY.
export const SERVICES = Object.freeze({
  'heukwol-warning-consultation': 'heukwol',
  'ziwei-deep-pdf': 'ziwei-deep-report',
  'relationship-boundary-test': 'relationship-boundary-test',
});
const PAID = new Set(['paid', 'success', 'fulfilled']);
const LEDGER = 'serviceexecutiontransactions';
const text = value => (value == null ? '' : String(value).trim());
const KST_MS = 9 * 3600000;
const month = value => { const t = new Date(value ?? NaN).getTime(); return Number.isFinite(t) ? new Date(t + KST_MS).toISOString().slice(0, 7) : 'unknown'; };

/** runPaymentCancel reads paymentRef.{impUid,paymentId,merchantUid} and execution.{merchantUid,paymentId}. */
export function hasPgRef(row = {}) {
  const ref = row.paymentRef || {};
  return [ref.impUid, ref.paymentId, ref.merchantUid, row.merchantUid, row.paymentId, row.impUid].some(value => text(value));
}

/** A failed ledger whose refund did not complete (refund_failed, or failed and never refunded). */
export function isStuckRefund(row = {}) {
  if (['success', 'refunded'].includes(row.status) || row.refundStatus === 'refunded') return false;
  return row.status === 'failed' || row.refundStatus === 'refund_failed';
}

/** Pure join. The Payment must be the ledger's sourceTransactionId and belong to the same account. */
export function classifyLedgers({ ledgers = [], payments = [] } = {}) {
  const byId = new Map(payments.map(row => [text(row._id), row]));
  const empty = () => ({ count: 0, amountKRW: 0, byRefundStatus: {}, byPaymentStatus: {}, byMonth: {}, firstAt: null, lastAt: null });
  const report = {};
  const ids = { stuckStillPaid: [], inProgressAtRisk: [] };
  const bump = (bucket, row, payment, amount) => {
    bucket.count += 1; bucket.amountKRW += amount;
    const refund = text(row.refundStatus) || 'none', status = text(payment?.status) || 'payment_not_found', m = month(row.createdAt);
    bucket.byRefundStatus[refund] = (bucket.byRefundStatus[refund] || 0) + 1;
    bucket.byPaymentStatus[status] = (bucket.byPaymentStatus[status] || 0) + 1;
    bucket.byMonth[m] = (bucket.byMonth[m] || 0) + 1;
    const at = new Date(row.createdAt ?? NaN);
    if (Number.isFinite(at.getTime())) {
      if (!bucket.firstAt || at < bucket.firstAt) bucket.firstAt = at;
      if (!bucket.lastAt || at > bucket.lastAt) bucket.lastAt = at;
    }
  };
  for (const service of Object.values(SERVICES)) {
    report[service] = { ledgersScanned: 0, cardFundedMissingRef: 0, stuckStillPaid: empty(), stuckPaymentClosed: empty(),
      inProgressAtRisk: empty(), accessTypePaymentWithoutJoin: 0, stuckStillPaidWithRef: 0 };
  }
  for (const row of ledgers) {
    const service = SERVICES[row.featureKey];
    if (!service) continue;
    const out = report[service];
    out.ledgersScanned += 1;
    const payment = byId.get(text(row.sourceTransactionId));
    const owned = payment && text(payment.userId) === text(row.userId);
    const stillPaid = Boolean(owned) && PAID.has(payment.status) && payment.metadata?.refundStatus !== 'refunded';
    if (hasPgRef(row)) {
      // Control bucket: a reference was stored but the refund still stuck with the Payment paid (not this defect's signature).
      if (stillPaid && isStuckRefund(row)) out.stuckStillPaidWithRef += 1;
      continue;
    }
    if (!owned) {
      // A card proof is a Payment _id in sourceTransactionId; pass/moonstone proofs point at PointHistory instead.
      if (text(row.metadata?.accessType) === 'payment') out.accessTypePaymentWithoutJoin += 1;
      continue;
    }
    out.cardFundedMissingRef += 1;
    const amount = Number(payment.paymentAmount ?? payment.amount ?? row.amountKRW ?? 0) || 0;
    if (isStuckRefund(row)) {
      bump(stillPaid ? out.stuckStillPaid : out.stuckPaymentClosed, row, payment, amount);
      if (stillPaid) ids.stuckStillPaid.push(text(row._id));
    } else if (row.status === 'pending' && row.refundStatus !== 'refund_failed') {
      bump(out.inProgressAtRisk, row, payment, amount);
      ids.inProgressAtRisk.push(text(row._id));
    }
  }
  return { report, ids };
}

const HELP = `Usage: node scripts/admin/audit-per-use-card-refund-failed.mjs --db code_destiny[_staging] [--ids-out <file>]
       node scripts/admin/audit-per-use-card-refund-failed.mjs --plan | --help
Read-only. Counts per-use card ledgers (heukwol, ziwei-deep-report, relationship-boundary-test) that lack a PG
reference: refund-stuck ledgers whose Payment is still paid, and in-progress ledgers at risk. Aggregates only.
--ids-out writes ledger _ids (no other fields) to a local file.`;

const PLAN = [
  `1. find ${LEDGER} {featureKey in [${Object.keys(SERVICES).join(', ')}]} (projection: status fields, refs, sourceTransactionId, userId, amountKRW, createdAt)`,
  '2. split ledgers by PG reference presence (paymentRef.impUid/paymentId/merchantUid, merchantUid, paymentId, impUid)',
  '3. find payments {_id in sourceTransactionId ObjectIds}; join only when Payment.userId equals the ledger userId',
  '4. classify: refund-stuck (failed / refund_failed) by Payment still paid vs closed; pending ledgers as at-risk',
  '5. print per-service counts, KRW sums, refundStatus / paymentStatus / KST month buckets. No writes, no HTTP.',
].join('\n');

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help')) { console.log(HELP); return; }
  if (args.includes('--plan')) { console.log(PLAN); return; }
  const option = name => (args.includes(name) ? args[args.indexOf(name) + 1] : '');
  const database = option('--db'), idsOut = option('--ids-out');
  if (!['code_destiny', 'code_destiny_staging'].includes(database)
      || args.some(arg => arg.startsWith('--') && !['--db', '--ids-out'].includes(arg))) throw Error(HELP);
  const { config } = await import('dotenv');
  config({ path: '.env.local', quiet: true }); config({ path: '.env', quiet: true });
  globalThis.fetch = () => { throw Error('HTTP is forbidden in this read-only audit'); };
  const { connectDb, mongoose } = await import('../../worker/lib/db.js');
  const { buildMongoEnv, requireMongoUri } = await import('../lib/migration-before-image.mjs');
  const env = { ...buildMongoEnv(), MONGO_DB_NAME: database, MONGODB_DB_NAME: database, MONGO_MAX_POOL_SIZE: '3' };
  requireMongoUri(env);
  const cap = 20000, opts = { maxTimeMS: 30000 };
  try {
    await connectDb(env);
    if (mongoose.connection.name !== database) throw Error('Database mismatch');
    const db = mongoose.connection.db;
    const ledgers = await db.collection(LEDGER).find({ featureKey: { $in: Object.keys(SERVICES) } }, { ...opts, projection: {
      userId: 1, featureKey: 1, status: 1, refundStatus: 1, sourceTransactionId: 1, paymentRef: 1, paymentId: 1, merchantUid: 1,
      impUid: 1, amountKRW: 1, createdAt: 1, 'metadata.accessType': 1 } }).limit(cap + 1).toArray();
    if (ledgers.length > cap) throw Error('ledger cap reached; refusing to report partial totals');
    const sourceIds = [...new Set(ledgers.map(row => text(row.sourceTransactionId))
      .filter(value => mongoose.Types.ObjectId.isValid(value) && value.length === 24))].map(value => new mongoose.Types.ObjectId(value));
    const payments = [];
    for (let i = 0; i < sourceIds.length; i += 500) {
      payments.push(...await db.collection('payments').find({ _id: { $in: sourceIds.slice(i, i + 500) } }, { ...opts, projection: {
        userId: 1, status: 1, paymentAmount: 1, amount: 1, 'metadata.refundStatus': 1 } }).toArray());
    }
    const { report, ids } = classifyLedgers({ ledgers, payments });
    if (idsOut) {
      mkdirSync(dirname(idsOut), { recursive: true });
      writeFileSync(idsOut, `${JSON.stringify({ database, observedAt: new Date(), ledgerCollection: LEDGER, ...ids }, null, 2)}\n`);
    }
    console.log(JSON.stringify({ database, readOnly: true, observedAt: new Date(), monthTimezone: 'KST',
      scanned: { ledgers: ledgers.length, joinedPayments: payments.length }, idsWritten: Boolean(idsOut), report }, null, 2));
  } finally { await mongoose.disconnect(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main().catch(error => { console.error('Audit failed:', error.code || error.message); process.exitCode = 1; });
}
