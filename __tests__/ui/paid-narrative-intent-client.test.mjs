import test from 'node:test';
import assert from 'node:assert/strict';
import { preparePaidNarrativeIntent } from '../../js/core/paid-narrative-intent.mjs';

test('preparation saves the exact route body with owner auth before admitting checkout', async () => {
  const body = { requestId: 'paid-question-original', question: '어떤 선택을 준비할까요?', chartResult: { palace: '명궁' } };
  let recorded;
  const result = await preparePaidNarrativeIntent('ziwei_ai_prompt_generator', body, { headers: { Authorization: 'Bearer mock' }, fetcher: async (url, init) => {
    recorded = { url, init }; return { ok: true, json: async () => ({ ok: true, registered: true }) };
  } });
  assert.equal(result.registered, true); assert.match(recorded.url, /intent\?featureKey=ziwei_ai_prompt_generator$/);
  assert.deepEqual(JSON.parse(recorded.init.body), body); assert.equal(recorded.init.credentials, 'include'); assert.equal(recorded.init.headers.Authorization, 'Bearer mock');
});
for (const payload of [{ ok: false }, { ok: true }, { ok: true, registered: false }]) test('unconfirmed write cannot admit checkout: '+JSON.stringify(payload), async () => {
  await assert.rejects(preparePaidNarrativeIntent('geomancy', { requestId: 'cast-original' }, { fetcher: async () => ({ ok: true, json: async () => payload }) }), /저장하지 못했어요/);
});
test('existing delivery skips another payment while network/storage errors reject', async () => {
  assert.equal((await preparePaidNarrativeIntent('geomancy', {}, { fetcher: async () => ({ ok: true, json: async () => ({ ok: true, reason: 'EXECUTION_EXISTS', alreadyPaid: true }) }) })).alreadyPaid, true);
  await assert.rejects(preparePaidNarrativeIntent('geomancy', {}, { fetcher: async () => { throw Error('offline'); } }), /offline/);
  await assert.rejects(preparePaidNarrativeIntent('geomancy', {}, { fetcher: async () => ({ ok: false, json: async () => ({ ok: true, registered: true }) }) }), /저장하지 못했어요/);
});
