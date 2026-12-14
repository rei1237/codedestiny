import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Declared indexes come from the Mongoose schemas (autoIndex is off in the worker), so this script can
// never create an index the code does not declare. Additive only: no drop, no TTL, no document writes.
export async function neoEducationIndexSpecs() {
  const { NeoEducationOrder } = await import('../worker/neo-education/models.js');
  const { NeoEducationSubject, NeoEducationVerification, NeoEducationConsent } = await import('../worker/neo-education/privacy-models.js');
  return [NeoEducationOrder, NeoEducationSubject, NeoEducationVerification, NeoEducationConsent].flatMap(Model =>
    Model.schema.indexes().map(([key, options = {}]) => ({ collection: Model.collection.collectionName, key,
      options: { ...(options.unique ? { unique: true } : {}), ...(options.sparse ? { sparse: true } : {}) } })));
}

const sameKey = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// An existing index with the same key but different unique/sparse is reported as a conflict and left alone.
export async function provisionNeoEducationIndexes(db, specs, { apply = false } = {}) {
  const report = [];
  const existingBy = new Map();
  for (const spec of specs) {
    if (spec.options.expireAfterSeconds !== undefined) throw Error('TTL indexes are not provisioned here');
    const collection = db.collection(spec.collection);
    if (!existingBy.has(spec.collection)) {
      existingBy.set(spec.collection, await collection.indexes().catch(error => { if (error.code === 26) return []; throw error; }));
    }
    const found = existingBy.get(spec.collection).find(index => sameKey(index.key, spec.key));
    if (found) {
      const matches = Boolean(found.unique) === Boolean(spec.options.unique) && Boolean(found.sparse) === Boolean(spec.options.sparse);
      report.push({ collection: spec.collection, index: found.name, state: matches ? 'exists' : 'conflict' });
      continue;
    }
    const name = apply ? await collection.createIndex(spec.key, { ...spec.options, maxTimeMS: 30000 }) : undefined;
    report.push({ collection: spec.collection, key: spec.key, ...(name ? { index: name } : {}), state: apply ? 'created' : 'missing' });
  }
  return report;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] || '')).href) {
  const { config } = await import('dotenv');
  const { connectDb, mongoose } = await import('../worker/lib/db.js');
  const { buildMongoEnv, requireMongoUri } = await import('./lib/migration-before-image.mjs');
  try {
    const at = process.argv.indexOf('--db'), database = at < 0 ? '' : process.argv[at + 1];
    if (!['code_destiny', 'code_destiny_staging'].includes(database)) throw Error('Explicit --db is required');
    config({ path: '.env.local', quiet: true }); config({ path: '.env', quiet: true });
    const env = { ...buildMongoEnv(), MONGO_DB_NAME: database, MONGODB_DB_NAME: database };
    requireMongoUri(env);
    await connectDb(env);
    if (mongoose.connection.name !== database) throw Error('Database mismatch');
    const apply = process.argv.includes('--apply');
    const indexes = await provisionNeoEducationIndexes(mongoose.connection.db, await neoEducationIndexSpecs(), { apply });
    console.log(JSON.stringify({ database, apply, indexes }));
    if (indexes.some(row => row.state === 'conflict' || (!apply && row.state === 'missing'))) process.exitCode = 1;
  } catch (error) { console.error('Neo education index provisioning failed:', error.code || error.name); process.exitCode = 1; }
  finally { await mongoose.disconnect(); }
}
