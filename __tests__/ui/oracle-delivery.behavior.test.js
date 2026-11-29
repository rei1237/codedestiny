const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync(require('node:path').join(__dirname, '../../app/_lib/oracle-delivery.ts'), 'utf8');
const exportsMock = {};
let intentFetcher;
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText, {
  exports: exportsMock, setTimeout, clearTimeout, AbortController,
  require: name => { assert.equal(name, './auth-client'); return { authFetch: (...args) => intentFetcher(...args) }; },
});
const { continueOracleDelivery, registerPaidNarrativeIntent } = exportsMock;
const original = { requestId: 'original-paid-request', cards: [{ cardId: 'M00' }], transactionId: 'original-evidence' };
const pending = { ok: true, status: 'partial', saved: false, resultId: 'saved-result', sections: [{ key: 'first', body: 'saved part' }] };
const complete = { ...pending, status: 'completed', saved: true, consultation: { coreQuestion: 'complete' } };
function harness(responses, active = () => true) {
  const calls = [], progress = [], waits = [];
  const run = () => continueOracleDelivery({ body: original, active, pause: async ms => waits.push(ms), progress: data => progress.push(data),
    fetcher: async (_url, init) => { calls.push(JSON.parse(init.body)); const response = responses.shift(); if (response instanceof Error) throw response;
      return new Response(JSON.stringify(response[1]), { status: response[0] }); } });
  return { run, calls, progress, waits };
}
test('202 partial remains visible and automatically continues original saved result', async () => {
  const h = harness([[202, pending], [200, complete]]);
  assert.equal((await h.run()).saved, true); assert.deepEqual(h.calls, [original, { resumeResultId: 'saved-result' }]);
  assert.equal(h.progress[0].saved, false); assert.deepEqual(h.waits, [1000]);
});
test('lost first response retries identical evidence without payment callback', async () => {
  const h = harness([Error('lost'), [200, complete]]); await h.run(); assert.deepEqual(h.calls, [original, original]);
});
test('storage failure retains result identity and retries saving', async () => {
  const h = harness([[503, { ok: false, reason: 'RESULT_STORAGE_UNAVAILABLE', resultId: 'saved-result', retryable: true }], [200, complete]]);
  await h.run(); assert.deepEqual(h.calls[1], { resumeResultId: 'saved-result' });
});
test('three lost responses preserve resumability instead of retrying forever', async () => {
  const h = harness([Error('lost'), Error('lost'), Error('lost')]); assert.equal((await h.run()).retryable, true); assert.equal(h.calls.length, 3);
});
test('generation limit stops, while a concurrent lease waits five seconds', async () => {
  const h = harness([[202, { ...pending, busy: true }], [202, { ...pending, retryable: false }]]);
  assert.equal((await h.run()).retryable, false); assert.deepEqual(h.waits, [5000]);
});
test('account changes discard a late result and stop continuation', async () => {
  let sameOwner = true;
  const h = harness([[202, pending]], () => { const current = sameOwner; sameOwner = false; return current; });
  assert.equal(await h.run(), null); assert.equal(h.progress.length, 0); assert.equal(h.calls.length, 1);
});
test('HTTP 200 without final saved confirmation is not accepted as completed', async () => {
  const h = harness([[200, { ...complete, saved: false }]]); assert.equal((await h.run()).saved, false);
});
test('mindscan uses its own route and waits for confirmed reading storage', async () => {
  let calls = 0;
  const result = await continueOracleDelivery({ endpoint: '/api/tarot/mindscan', body: original, active: () => true, pause: async () => {}, progress: () => {},
    fetcher: async (url, init) => {
      assert.equal(url, '/api/tarot/mindscan');
      assert.deepEqual(JSON.parse(init.body), calls ? { resumeResultId: 'saved-result' } : original);
      calls += 1;
      return new Response(JSON.stringify({ ...pending, status: calls === 1 ? 'partial' : 'completed', saved: calls > 1, reading: { sections: [] } }), { status: calls === 1 ? 202 : 200 });
    } });
  assert.equal(result.saved, true); assert.equal(calls, 2);
});

test('checkout preparation waits for the confirmed input and returns an existing purchase without a new gate', async () => {
  let release; const pendingSave = new Promise(resolve => { release = resolve; }), events = [];
  intentFetcher = async (url, init) => { events.push('save'); assert.match(url, /featureKey=tarot-mindscan$/); assert.deepEqual(JSON.parse(init.body), original); await pendingSave; return new Response(JSON.stringify({ok:true,registered:true})); };
  const prepared = registerPaidNarrativeIntent('tarot-mindscan', original).then(value => { events.push('confirmed'); return value; });
  await new Promise(resolve => setTimeout(resolve, 5)); assert.deepEqual(events, ['save']);
  release(); assert.equal((await prepared).alreadyPaid, false); assert.deepEqual(events, ['save','confirmed']);
  intentFetcher = async () => new Response(JSON.stringify({ok:true,registered:false,reason:'EXECUTION_EXISTS',alreadyPaid:true}));
  assert.equal((await registerPaidNarrativeIntent('tarot-mindscan', original)).alreadyPaid, true);
});

test('rejected, malformed and disconnected input saves never permit checkout', async () => {
  let gates = 0;
  for (const fetcher of [async () => new Response(JSON.stringify({ok:false}), {status:503}), async () => new Response(JSON.stringify({ok:true}), {status:200}),
    async () => new Response('not json'), async () => { throw Error('offline'); }]) {
    intentFetcher = fetcher;
    await assert.rejects(async () => { await registerPaidNarrativeIntent('tarot-mindscan', original); gates++; }, /상담 내용을 저장하지 못했어요/);
  }
  assert.equal(gates, 0);
});
