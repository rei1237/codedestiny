import test from 'node:test';
import assert from 'node:assert/strict';
import { neoEducationIndexSpecs, provisionNeoEducationIndexes } from '../../scripts/provision-neo-education-indexes.mjs';

test('specs come from the declared schemas without TTL', async () => {
  const specs = await neoEducationIndexSpecs();
  assert.equal(specs.length, 12);
  assert.ok(specs.some(s => s.collection === 'neo_education_orders'));
  assert.ok(specs.every(s => s.options.expireAfterSeconds === undefined));
});

test('dry-run writes nothing; apply creates only missing indexes; mismatches are conflicts', async () => {
  const writes = [];
  const specs = [{ collection: 'a', key: { x: 1 }, options: { unique: true } }, { collection: 'a', key: { y: 1 }, options: {} },
    { collection: 'b', key: { z: 1 }, options: { unique: true } }];
  const db = { collection: name => ({
    indexes: async () => name === 'a' ? [{ key: { y: 1 }, name: 'y_1' }] : [{ key: { z: 1 }, name: 'z_1' }],
    createIndex: async (key, options) => { writes.push({ name, key, options }); return 'x_1'; },
  }) };
  assert.deepEqual((await provisionNeoEducationIndexes(db, specs)).map(r => r.state), ['missing', 'exists', 'conflict']);
  assert.equal(writes.length, 0);
  assert.deepEqual((await provisionNeoEducationIndexes(db, specs, { apply: true })).map(r => r.state), ['created', 'exists', 'conflict']);
  assert.deepEqual(writes.map(w => [w.name, w.options.unique]), [['a', true]]);
});
