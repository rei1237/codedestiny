import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {approvalToken,assertLiveAllowed,claimRunState,loadTariff,worstCaseUsd} from '../../scripts/lib/live-run-gate.mjs';

// consultation-voice 2.1f 실호출 도구: 승인 게이트와 mock 경로만 본다(LLM·네트워크 0).
const run=(script,...args)=>spawnSync(process.execPath,['--require','./scripts/lib/mock-network-guard.cjs',`scripts/${script}`,...args],
 {cwd:process.cwd(),encoding:'utf8',timeout:60000,windowsHide:true});
const tmp=prefix=>fs.mkdtempSync(path.join(os.tmpdir(),prefix));
const readJson=file=>JSON.parse(fs.readFileSync(file,'utf8'));

test('live gate refuses unsafe runs, binds the token to scope and folder, and claims one run only',()=>{
 const dir=tmp('live-gate-');
 try{
  const envFile=path.join(dir,'fake.env');fs.writeFileSync(envFile,'GEMINIF_API_KEY=fake-test-key\n');
  const noKey=path.join(dir,'nokey.env');fs.writeFileSync(noKey,'OTHER=1\n');
  const out=path.join(dir,'out'),ok={approve:'abc',token:'abc',envFile,outDir:out,worstUsd:1.5};
  assert.equal(assertLiveAllowed(ok),'fake-test-key');
  for(const [patch,reason] of [[{outDir:'relative/out'},/absolute directory/],[{approve:'abd'},/token mismatch/],[{worstUsd:2.01},/exceeds/],
   [{envFile:'fake.env'},/--env-file/],[{envFile:path.join(dir,'missing.env')},/--env-file/],[{envFile:noKey},/GEMINIF_API_KEY unavailable/]])
   assert.throws(()=>assertLiveAllowed({...ok,...patch}),reason);
  claimRunState(out,{phase:'live'});
  assert.throws(()=>claimRunState(out,{phase:'again'}),/EEXIST/);
  assert.throws(()=>assertLiveAllowed(ok),/re-running is forbidden/);
  const root=process.cwd(),codeFiles=['scripts/lib/live-run-gate.mjs'],token=approvalToken({scope:{a:1},outDir:out,root,codeFiles});
  assert.match(token,/^[a-f0-9]{16}$/);
  assert.notEqual(token,approvalToken({scope:{a:2},outDir:out,root,codeFiles}));
  assert.notEqual(token,approvalToken({scope:{a:1},outDir:path.join(dir,'other'),root,codeFiles}));
  const flash=loadTariff(root,'gemini-2.5-flash');
  assert.equal(worstCaseUsd([{tariff:flash,inputTokens:999999,outputCap:0}]),worstCaseUsd([{tariff:flash,inputTokens:50000,outputCap:0}]));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('yeongnyangi live tool: a mock question order completes, the live path rehearses with fixtures, --plan prices it, --live refuses without -- or the bound token',()=>{
 const dir=tmp('yeong-live-'),out=path.join(dir,'live'),envFile=path.join(dir,'fake.env');
 const args=['--kind=ask','--product=saju_mackerel','--question=지금 회사에 남을지 이직할지 고민이에요.','--category=job_change','--situation=입사 4년차이고 다른 회사에서 제안을 받았어요',
  '--options=지금 회사에 남기 / 이직','--period=2027년 상반기까지','--constraints=연봉이 낮아지면 안 돼요'];
 try{
  const mock=run('yeongnyangi-life-live.mjs',...args,`--out-dir=${path.join(dir,'mock')}`);
  assert.equal(mock.status,0,mock.stderr);
  const meta=readJson(path.join(dir,'mock','run-meta.json'));
  assert.equal(meta.state,'COMPLETED');
  assert.deepEqual(meta.chapters,{delivered:7,total:7,planned:7});
  assert.equal(meta.network.generateCalls,0);
  for(const file of ['attempts-full.md','report-full.md','run.json']) assert.ok(fs.existsSync(path.join(dir,'mock',file)),file);
  // 실호출 경로 리허설: 실제 제공자·llm-client 를 지나되 Gemini 응답만 fixture 로 바꾼다(네트워크 0).
  const rehearse=run('yeongnyangi-life-live.mjs',...args,'--rehearse-live',`--out-dir=${path.join(dir,'rehearse')}`);
  assert.equal(rehearse.status,0,rehearse.stderr);
  const rehearsed=readJson(path.join(dir,'rehearse','run-meta.json'));
  assert.equal(rehearsed.mode,'rehearse-live');
  assert.deepEqual(rehearsed.chapters,{delivered:7,total:7,planned:7});
  assert.equal(rehearsed.network.generateCalls,7);
  assert.equal(rehearsed.costUsd,0);
  assert.equal(fs.readFileSync(path.join(dir,'rehearse','attempts-full.md'),'utf8').match(/^## #/gm).length,7);
  const plan=run('yeongnyangi-life-live.mjs',...args,`--out-dir=${out}`,'--plan');
  assert.equal(plan.status,0,plan.stderr);
  const {approve,estimate}=readJson(path.join(out,'plan.json'));
  assert.match(approve,/^[a-f0-9]{16}$/);
  assert.equal(estimate.chapters,7);
  assert.ok(estimate.worstUsd>0&&estimate.worstUsd<=2);
  fs.writeFileSync(envFile,'GEMINIF_API_KEY=fake-test-key\n');
  const noSeparator=run('yeongnyangi-life-live.mjs',...args,`--out-dir=${out}`,'--live',`--approve=${approve}`);
  assert.equal(noSeparator.status,2);
  assert.match(noSeparator.stderr,/-- 구분자/);
  const wrong=run('yeongnyangi-life-live.mjs','--',...args,`--out-dir=${out}`,'--live','--approve=0000000000000000',`--env-file=${envFile}`);
  assert.equal(wrong.status,2);
  assert.match(wrong.stderr,/token mismatch/);
  assert.equal(fs.existsSync(path.join(out,'run-state.json')),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

// 2.1g: 모둠 35장은 최악 $4.10 이라 게이트를 넘지 못한다. 부분집합은 실제 장 계획에서 고른 장만 남기고 토큰·비용에 묶인다.
test('yeongnyangi live tool: --chapters keeps chosen chapters of the real fusion plan, prices and binds them, and refuses a wrong pick',()=>{
 const dir=tmp('yeong-subset-'),out=path.join(dir,'live');
 const args=['--kind=personal','--product=fusion_saju_ziwei','--question=앞으로 3년, 일과 돈의 흐름을 어떻게 잡으면 좋을까요?'];
 const plan=(...more)=>{const result=run('yeongnyangi-life-live.mjs',...args,...more,`--out-dir=${out}`,'--plan');
  return {status:result.status,stderr:result.stderr,...(fs.existsSync(path.join(out,'plan.json'))?readJson(path.join(out,'plan.json')):{})};};
 try{
  const full=plan();
  assert.equal(full.status,1);
  assert.equal(full.estimate.chapters,35);
  assert.ok(full.estimate.worstUsd>2);
  // 적은 순서와 상관없이 원래 순서로 남고, 고른 장의 요청은 전체 계획과 같은 크기다.
  const two=plan('--chapters=life-priorities,life-nature');
  assert.equal(two.status,0,two.stderr);
  assert.deepEqual(two.scope.manifest,['life-nature','life-priorities']);
  assert.equal(two.scope.plannedChapters,35);
  // 부분집합은 ordinal을 새로 매기므로(예: 34 → 1) 글자 하나가 줄어 추정 토큰이 올림 경계에서 1 다를 수 있다.
  assert.equal(two.requests.length,2);
  for(const request of two.requests){const row=full.requests.find(({id})=>id===request.id);
   assert.equal(request.outputCap,row.outputCap);
   assert.ok(Math.abs(request.estimatedInputTokens-row.estimatedInputTokens)<=1,`${request.id}: ${request.estimatedInputTokens} vs ${row.estimatedInputTokens}`);}
  assert.ok(two.estimate.worstUsd<0.3);
  assert.notEqual(two.approve,full.approve);
  assert.notEqual(two.approve,plan('--chapters=life-nature,life-work').approve);
  // 실제 서비스 루프가 고른 장만 만들고 주문을 닫는다.
  const mock=run('yeongnyangi-life-live.mjs',...args,'--chapters=life-nature,life-priorities',`--out-dir=${path.join(dir,'mock')}`);
  assert.equal(mock.status,0,mock.stderr);
  const meta=readJson(path.join(dir,'mock','run-meta.json'));
  assert.equal(meta.state,'COMPLETED');
  assert.deepEqual(meta.chapters,{delivered:2,total:2,planned:35});
  assert.match(fs.readFileSync(path.join(dir,'mock','report-full.md'),'utf8'),/장 부분집합: 실제 주문 35장 계획 중 2장/);
  for(const [pick,reason] of [['--chapters=life-nature,life-nope',/없는 장이나 중복.*life-nope/],['--chapters=life-nature,life-nature',/없는 장이나 중복/],
   ['--chapters=',/빈 값/],['--chapters=life-work,life-priorities',/첫 장 life-nature/]]){
   const refused=run('yeongnyangi-life-live.mjs',...args,pick,`--out-dir=${path.join(dir,'refused')}`,'--plan');
   assert.equal(refused.status,2,pick);
   assert.match(refused.stderr,reason);
  }
  assert.equal(fs.existsSync(path.join(dir,'refused','plan.json')),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('guardian live tool: a mock paid turn delivers through the real adapter, --plan prices two calls, --live refuses',()=>{
 const dir=tmp('guardian-live-'),out=path.join(dir,'live');
 try{
  const mock=run('guardian-fortune-live.mjs',`--out-dir=${path.join(dir,'mock')}`);
  assert.equal(mock.status,0,mock.stderr);
  const meta=readJson(path.join(dir,'mock','run-meta.json'));
  assert.equal(meta.mode,'mock');
  assert.equal(meta.delivered,true);
  assert.equal(meta.network.generateCalls,1);
  assert.equal(meta.costUsd,0);
  assert.match(fs.readFileSync(path.join(dir,'mock','report-full.md'),'utf8'),/## 타고난 성향/);
  const plan=run('guardian-fortune-live.mjs',`--out-dir=${out}`,'--plan');
  assert.equal(plan.status,0,plan.stderr);
  const {approve,estimate}=readJson(path.join(out,'plan.json'));
  assert.match(approve,/^[a-f0-9]{16}$/);
  assert.equal(estimate.worstBilledCalls,2);
  assert.ok(estimate.worstUsd>0&&estimate.worstUsd<=2);
  const wrong=run('guardian-fortune-live.mjs','--',`--out-dir=${out}`,'--live','--approve=0000000000000000');
  assert.equal(wrong.status,2);
  assert.match(wrong.stderr,/token mismatch/);
  assert.equal(fs.existsSync(path.join(out,'run-state.json')),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
