// Default is read-only. --enqueue applies to exactly one explicitly selected order.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { connectDb, mongoose } from '../worker/lib/db.js';
import { Payment, ServiceExecutionTransaction } from '../worker/lib/models.js';
import { buildMongoEnv, requireMongoUri } from './lib/migration-before-image.mjs';
import { consultationChannel, canonicalPaidIntentFeatureKey } from '../worker/payments/consultation-products.js';
import { activePaidOrder } from '../worker/payments/consultation-dispatch.js';
import { isV2OrderId } from '../worker/payments/order-id.js';
import { preparedPurchaseId } from '../worker/lib/ggul-prepared-delivery.js';
import { paidIntentKey } from '../worker/lib/paid-narrative-intent.js';
import { paidNarrativeExecutionKey } from '../worker/lib/paid-narrative-delivery.js';

export async function inspectConsultationOrder(db, order) {
  const review = { state: 'review_required' }, delivered = { state: 'already_delivered' };
  const requestId = order.requestId || order.idempotencyKey, channel = consultationChannel({ ...order, requestId });
  if (!channel) return { state: 'outside_scope' };
  if (!order.userId || !requestId || !order.entitlementGrantedAt || !isV2OrderId(order.merchantUid) ||
      !order.impUid || String(order.rawPortOne?.status).toLowerCase() !== 'paid' ||
      order.rawPortOne.paymentId !== order.merchantUid || order.rawPortOne.amount !== order.paymentAmount ||
      !(order.paymentAmount > 0)) return review;
  const userId = order.userId, featureKey = order.featureKey;
  const identity = { userId, featureKey, requestId };
  const duplicate = await db.collection('payments').findOne({ userId, featureKey,
    merchantUid: { $ne: order.merchantUid }, status: { $in: ['paid','success','fulfilled'] },
    $or: [{ requestId }, { idempotencyKey: requestId }] }, { projection: { _id: 1 } });
  if (duplicate) return review;
  if (channel === 'narrative') {
    const feature = canonicalPaidIntentFeatureKey(featureKey);
    const executions = db.collection(ServiceExecutionTransaction.collection.name);
    const filter = { userId: { $in: [userId, String(userId)] }, featureKey: feature };
    const existing = await executions.findOne({ ...filter, executionKey: paidNarrativeExecutionKey(userId, feature, requestId) });
    if (existing?.premiumStatus === 'completed' && existing.metadata?.result) return delivered;
    if (existing) return review; // Existing executions have their own retry and refund budgets.
    const intent = await executions.findOne({ ...filter, executionKey: paidIntentKey(userId, feature, requestId), status: 'awaiting_payment' });
    const input = intent?.metadata?.paidIntent;
    return input?.body?.requestId === requestId && input.inputHash && !input.reviewRequired ? { state: 'recoverable' } : review;
  }
  if (channel === 'prepared') {
    const intent = await db.collection('ggul_prepared_deliveries').findOne({ _id: preparedPurchaseId(identity), ...identity, userId: String(userId) });
    if (!intent?.body || !intent.inputHash) return review;
    if (intent.state === 'admitted' && intent.resultRecordId) {
      const job = await db.collection('ggul_delivery_jobs').findOne({ userId: String(userId), service: intent.service,
        recordId: intent.resultRecordId, status: 'completed', completedAt: { $ne: null } });
      if (job) return delivered;
    }
    return intent.state === 'awaiting_payment' || (intent.state === 'review_required' && intent.code === 'ADMISSION_WINDOW_EXPIRED')
      ? { state: 'recoverable', inputHash: intent.inputHash } : review;
  }
  if (channel === 'fortune') {
    const row = await db.collection('yeongnyangi_requests').findOne({ _id: requestId.slice(3), userId, featureKey });
    if (!row?.snapshot?.manifest?.length || row.errorCode || row.refundStatus) return review;
    if (row.state === 'COMPLETED' && row.chapters?.length === row.snapshot.manifest.length) return delivered;
    if (row.paymentId && String(row.paymentId) !== String(order._id)) return review;
    return ['CREATED','PAID','GENERATING'].includes(row.state) ? { state: 'recoverable' } : review;
  }
  const collection = channel === 'beauty' ? 'yeoni_beauty_deliveries' : 'neo_education_orders';
  const row = await db.collection(collection).findOne({ _id: String(userId) + ':' + requestId, userId, featureKey });
  if (row?.status === 'completed' && row.result) return delivered;
  return row?.input && row.purchase?.method === 'single_purchase' && ['awaiting_payment','funding_pending','queued'].includes(row.status)
    ? { state: 'recoverable' } : review;
}

async function main(args) {
  const arg = name => args.includes(name) ? args[args.indexOf(name) + 1] : '';
  const database = arg('--db'), orderId = arg('--order'), apply = args.includes('--enqueue');
  if (!['code_destiny','code_destiny_staging'].includes(database) || (orderId && !isV2OrderId(orderId)) || (apply && !orderId))
    throw Error('Specify --db and a single --order for --enqueue');
  config({ path: '.env.local', quiet: true });
  const env = { ...buildMongoEnv(), MONGO_DB_NAME: database, MONGODB_DB_NAME: database };
  requireMongoUri(env);
  await connectDb(env);
  if (mongoose.connection.name !== database) throw Error('Database mismatch');
  const db = mongoose.connection.db, payments = db.collection(Payment.collection.name);
  const filter = { ...activePaidOrder, paymentType: 'digital_content', consultationDispatch: { $exists: false }, ...(orderId ? { merchantUid: orderId } : {}) };
  for await (const order of payments.find(filter).batchSize(50)) {
    const check = await inspectConsultationOrder(db, order);
    if (check.state === 'outside_scope' && !orderId) continue;
    let enqueued = false;
    if (apply && check.state === 'recoverable') {
      const write = await payments.updateOne({ ...filter, _id: order._id, userId: order.userId, updatedAt: order.updatedAt },
        { $set: { consultationDispatch: { state: 'pending', dueAt: new Date(), attempts: 0, approvedInputHash: check.inputHash || '' } } });
      enqueued = write.modifiedCount === 1;
    }
    console.log(JSON.stringify({ orderId: order.merchantUid, featureKey: order.featureKey, state: check.state, enqueued }));
  }
}
if (import.meta.url === pathToFileURL(resolve(process.argv[1] || '')).href) {
  try { await main(process.argv.slice(2)); }
  finally { await mongoose.disconnect(); }
}
