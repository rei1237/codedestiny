import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { prepare as localPrepare } from '../../scripts/neo-briefing.mjs';
import { prepareWithEngine } from '../../worker/neo-consultation/briefing-core.js';

const day='2026-12-20';
const sample={
  state:'received',payment:{status:'paid'},deliveryMode:'manual_email',locale:'ko',
  birth:{date:'1990-01-01',calendar:'lunar',leapMonth:false,time:'13:30',timeUnknown:false},
  questions:[{readingMode:'saju',text:'이직을 언제 준비할까요?'}],
  context:'연락처 010-0000-0000',email:'fiction@example.invalid',
};

test('결제 확인 전, 취소와 기발송 주문은 엔진을 열기 전에 중단한다',async()=>{
  let calls=0;
  for (const change of [{payment:{status:'pending'}},{cancellationRequestedAt:day},{manualDelivery:{sentAt:day}}]) {
    await assert.rejects(prepareWithEngine({...sample,...change},day,()=>{calls++;}),/CHECK_ORDER/);
  }
  assert.equal(calls,0);
});

test('관리자 Worker와 내부 도구는 일반·성별 미상·상대방·부동산 심층 주문에서 같은 계산과 편집 지침을 제공한다',async()=>{
  // The existing relationship module exports Western chart helpers too.
  // Make them unavailable so this test fails if their dependencies are actually used.
  const bundle=await build({
    entryPoints:['worker/neo-consultation/prepare-briefing.js'],format:'esm',platform:'browser',
    bundle:true,write:false,metafile:true,external:['*.wasm'],
    plugins:[{name:'exclude-western-ephemeris',setup(b) {
      b.onResolve({filter:/^(sweph-wasm|astronomy-engine)(\/|$)/},({path})=>
        ({path,external:true,sideEffects:false}));
    }}],
  });
  assert.deepEqual(Object.values(bundle.metafile.outputs)[0].imports,[]);
  assert.equal(Object.keys(bundle.metafile.inputs).some(k=>k.startsWith('scripts/') || k.includes('playwright')),false);
  const {prepare}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
  for (const order of [
    sample,
    {...sample,birth:{...sample.birth,gender:'female'},
      partnerBirth:{date:'1992-10-20',calendar:'solar',time:null,timeUnknown:true}},
    {...sample,birth:{...sample.birth,gender:'male',birthPlace:{
      name:'부산',latitude:35.18,longitude:129.08,timezone:'Asia/Seoul'}},
      questions:[...sample.questions,{readingMode:'saju_ziwei',text:'부동산 매매 계약 시기는 언제인가요?'}]},
  ]) {
    const packet=await prepare(order,day);
    assert.deepEqual(packet,await localPrepare(order,day));
    assert.doesNotMatch(JSON.stringify(packet),/010-0000|fiction@example/);
  }
});
