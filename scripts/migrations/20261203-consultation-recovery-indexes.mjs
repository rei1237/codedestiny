// Dry-run by default. --apply creates only the three sparse recovery indexes.
import { config } from 'dotenv';
import { connectDb, mongoose } from '../../worker/lib/db.js';
import { Payment, FusionFortuneConsultation } from '../../worker/lib/models.js';
import { YeongnyangiRequest } from '../../worker/lib/yeongnyangi-models.js';
import { buildMongoEnv, requireMongoUri } from '../lib/migration-before-image.mjs';

const args = process.argv.slice(2);
const database = args.includes('--db') && args[args.indexOf('--db') + 1];
if (!['code_destiny','code_destiny_staging'].includes(database)) throw Error('Specify --db code_destiny or code_destiny_staging');
config({ path: '.env.local', quiet: true });
const env = { ...buildMongoEnv(), MONGO_DB_NAME: database, MONGODB_DB_NAME: database };
requireMongoUri(env);
try {
  await connectDb(env);
  if (mongoose.connection.name !== database) throw Error('Database mismatch');
  for (const [model, field] of [[Payment,'consultationDispatch.dueAt'], [FusionFortuneConsultation,'followupPending.dueAt'],
    [YeongnyangiRequest,'generationCheckpoint.conversation.pending.recoverAt']]) {
    const spec = model.schema.indexes().find(([keys, opts]) => Object.keys(keys).length === 1 && keys[field] === 1 && opts.sparse);
    if (!spec) throw Error('Missing schema index for ' + field);
    const collection = model.collection;
    let indexes;
    try { indexes = await collection.listIndexes().toArray(); } catch (error) { if (error.code !== 26) throw error; indexes = []; }
    const found = indexes.some(index => Object.keys(index.key).length === 1 && index.key[field] === 1 && index.sparse && !index.partialFilterExpression);
    if (!found && args.includes('--apply')) await collection.createIndex(spec[0], spec[1]);
    console.log(collection.name, field, found ? 'present' : args.includes('--apply') ? 'created' : 'missing');
  }
} finally { await mongoose.disconnect(); }
