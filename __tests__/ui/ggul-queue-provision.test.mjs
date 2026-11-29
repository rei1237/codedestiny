import test from 'node:test';
import assert from 'node:assert/strict';
import { provisionGgulQueues } from '../../scripts/provision-ggul-delivery-queues.mjs';

test('inspection never creates resources; apply creates only missing dedicated queues', async () => {
  const calls = [], fetchImpl = async (url, init) => {
    calls.push({ url, ...init });
    return { ok: true, status: 200, json: async () => ({ success: true, result: init.method === 'POST' ? {} : [{ queue_name: 'yeongnyangi-consultation-production' }, { queue_name: 'ggul-delivery-production' }] }) };
  };
  const options = { target: 'production', accountId: 'account', token: 'test-only', fetchImpl };
  const preview = await provisionGgulQueues(options);
  assert.equal(preview[1].state, 'missing'); assert.equal(calls.filter(call => call.method === 'POST').length, 0);
  const applied = await provisionGgulQueues({ ...options, apply: true });
  assert.equal(applied[1].state, 'created');
  assert.deepEqual(calls.filter(call => call.method === 'POST').map(call => JSON.parse(call.body).queue_name), ['ggul-delivery-dlq-production']);
});
test('ambiguous target fails before any network operation', async () => {
  await assert.rejects(provisionGgulQueues({ target: 'all', fetchImpl: () => { throw Error('must not fetch'); } }), /Explicit/);
});
