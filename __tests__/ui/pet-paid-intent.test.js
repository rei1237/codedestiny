const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('pet-saju.html', 'utf8');
const code = source.slice(source.indexOf('async function registerPetPaidIntent('), source.indexOf('function paidRequestBody('));

function setup(fetcher) {
  const calls = [];
  const sandbox = { AbortController, setTimeout, clearTimeout, apiFetch: fetcher, kstToday: () => '2026-11-29', petAccount: () => 'owner',
    paidRequestBody: (gate, extra) => ({requestId:gate.requestId, date:gate.date, ...extra}),
    window: {_cdOpenPaidServiceGate: input => {calls.push(input); input.onGranted('test-payment', {ok:true}); return Promise.resolve({ok:true});}},
  };
  vm.createContext(sandbox); vm.runInContext(code, sandbox);
  return {calls, run: () => sandbox.runPaidGateOnce({key:'pet-saju-ai-consultation',title:'test',coin:1,krw:100}, null, {pet:'original'})};
}

test('pet checkout waits for a confirmed original-input save', async () => {
  let release; const saved = new Promise(resolve => {release=resolve;});
  let original;
  const env = setup(async (url, init) => {assert.match(url, /featureKey=pet-saju-ai-consultation$/); original=JSON.parse(init.body); await saved; return {status:200,payload:{ok:true,registered:true}};});
  const flight=env.run(); await new Promise(resolve => setTimeout(resolve,5)); assert.equal(env.calls.length,0);
  release(); const result=await flight; assert.equal(env.calls.length,1); assert.equal(result.requestId,original.requestId); assert.equal(original.pet,'original');
});

test('pet storage rejection and network failure never open checkout', async () => {
  for(const fetcher of [async()=>({status:503,payload:{ok:false}}),async()=>({status:200,payload:{ok:true}}),async()=>{throw Error('offline');}]) {
    const env=setup(fetcher); await assert.rejects(env.run(),/상담 내용을 저장하지 못했어요/); assert.equal(env.calls.length,0);
  }
});

test('pet known purchase is reused without another gate', async () => {
  const env=setup(async()=>({status:200,payload:{ok:true,registered:false,reason:'EXECUTION_EXISTS',alreadyPaid:true}}));
  assert.ok((await env.run()).requestId); assert.equal(env.calls.length,0);
});
