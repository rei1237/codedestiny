// Read-only operational summary. No customer input, identifiers, email or
// provider calls. Unpaid preparation is distinct from stalled generation.
import { config } from 'dotenv';
import { connectDb, mongoose } from '../worker/lib/db.js';
import { buildMongoEnv, requireMongoUri } from './lib/migration-before-image.mjs';
const at = process.argv.indexOf('--db'), database = at < 0 ? '' : process.argv[at + 1];
if (!['code_destiny', 'code_destiny_staging'].includes(database)) throw Error('Explicit --db is required');
config({ path: '.env.local', quiet: true }); config({ path: '.env', quiet: true });
globalThis.fetch = () => { throw Error('HTTP forbidden in read-only delivery audit'); };
const env = { ...buildMongoEnv(), MONGO_DB_NAME: database, MONGODB_DB_NAME: database };
requireMongoUri(env);
try {
  await connectDb(env);
  if (mongoose.connection.name !== database) throw Error('Database mismatch');
  const db = mongoose.connection.db, now = new Date();
  const summarize = (collection, field) => db.collection(collection).aggregate([
    { $group: { _id: { service: '$service', status: '$' + field }, count: { $sum: 1 }, oldest: { $min: '$createdAt' } } },
    { $sort: { '_id.service': 1, '_id.status': 1 } },
  ], { maxTimeMS: 8000 }).toArray();
  const count = (collection, query) => db.collection(collection).countDocuments(query, { maxTimeMS: 8000 });
  const [jobs, prepared, withoutFirstSave, stalled, mailPending, paidAdmissionPending] = await Promise.all([
    summarize('ggul_delivery_jobs', 'status'), summarize('ggul_prepared_deliveries', 'state'),
    count('ggul_delivery_jobs', {status:'pending',firstSavedAt:null,createdAt:{$lte:new Date(+now-300000)}}),
    count('ggul_delivery_jobs', {status:'pending',lastProgressAt:{$lte:new Date(+now-1800000)}}),
    count('ggul_delivery_jobs', {status:'completed','mail.sentAt':null,'mail.code':{$in:['MAIL_PENDING','MAIL_CONFIG_ERROR']}}),
    count('ggul_prepared_deliveries', {state:'awaiting_payment',paidConfirmedAt:{$ne:null}}),
  ]);
  console.log(JSON.stringify({database,observedAt:now,jobs,prepared,withoutFirstSave,stalled,mailPending,paidAdmissionPending},null,2));
} catch (error) { console.error('Delivery audit failed:', error.code || error.name); process.exitCode=1; }
finally { await mongoose.disconnect(); }
