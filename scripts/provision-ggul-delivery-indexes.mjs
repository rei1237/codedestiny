import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const GGUL_DELIVERY_INDEXES = {
  ggul_delivery_jobs: [
    { key: { status: 1, nextAttemptAt: 1 }, name: 'status_1_nextAttemptAt_1' },
    { key: { userId: 1, createdAt: -1 }, name: 'userId_1_createdAt_-1' },
  ],
  ggul_prepared_deliveries: [
    { key: { state: 1, nextAttemptAt: 1 }, name: 'state_1_nextAttemptAt_1' },
    { key: { userId: 1, createdAt: -1 }, name: 'userId_1_createdAt_-1' },
  ],
};

// Only additive query indexes on the two new outboxes. No TTL, financial
// collection, customer-document mutation or automatic index deletion.
export async function provisionGgulDeliveryIndexes(db, { apply = false } = {}) {
  const report = [];
  for (const [name, specs] of Object.entries(GGUL_DELIVERY_INDEXES)) {
    const collection = db.collection(name);
    const existing = await collection.indexes().catch(error => { if (error.code === 26) return []; throw error; });
    for (const spec of specs) {
      const found = existing.find(index => JSON.stringify(index.key) === JSON.stringify(spec.key));
      if (found) { report.push({ collection: name, index: found.name, state: 'exists' }); continue; }
      if (apply) await collection.createIndex(spec.key, { name: spec.name, maxTimeMS: 30000 });
      report.push({ collection: name, index: spec.name, state: apply ? 'created' : 'missing' });
    }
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
    console.log(JSON.stringify({ database, apply: process.argv.includes('--apply'),
      indexes: await provisionGgulDeliveryIndexes(mongoose.connection.db, { apply: process.argv.includes('--apply') }) }));
  } catch (error) { console.error('Delivery index provisioning failed:', error.code || error.name); process.exitCode = 1; }
  finally { await mongoose.disconnect(); }
}
