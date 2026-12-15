import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const run=(...args)=>spawnSync(process.execPath,['--require','./scripts/lib/mock-network-guard.cjs','scripts/heukwol-v3-golden.mjs',...args],
 {cwd:process.cwd(),encoding:'utf8',timeout:60000,windowsHide:true});

test('heukwol golden mock run is deterministic and scores v3 against the B0 defects',()=>{
 const a=fs.mkdtempSync(path.join(os.tmpdir(),'heukwol-golden-a-')),b=fs.mkdtempSync(path.join(os.tmpdir(),'heukwol-golden-b-'));
 try{
  const first=run('--profiles','customer','--out',a),second=run('--profiles','customer','--out',b);
  assert.equal(first.status,0,first.stderr);assert.equal(second.status,0,second.stderr);
  assert.deepEqual(fs.readFileSync(path.join(a,'summary.json')),fs.readFileSync(path.join(b,'summary.json')));
  const {profiles:[customer],networkCalls}=JSON.parse(fs.readFileSync(path.join(a,'summary.json'),'utf8'));
  assert.equal(networkCalls,0);
  assert.deepEqual(customer.engine.unavailable,[]);
  assert.equal(customer.engine.monthsV3,12);
  const {['v2-defect']:v2,['v3-defect']:v3}=customer.runs;
  assert.equal(v3.delivered,27);
  assert.ok(v2.questionEchoChapters>0&&v3.questionEchoChapters===0);
  assert.ok(v2.evidenceErrors>0&&v3.evidenceErrors===0);
  assert.ok(v2.internalTerms>0&&v3.internalTerms===0);
  assert.equal(v3.monthAnchorOk,12);
  // 4판(새 세션): 성향 장이 판결 다음에 오고, 실천표 두 장이 표로 남고, 면책·유보 문장이 없다.
  const v4=customer.runs['v4-clean'];
  assert.equal(v4.delivered,27);
  assert.equal(v4.temperamentFirst,true);
  assert.deepEqual(v4.practiceRows,{weakness:3,'action-plan':12});
  assert.equal(v4.hedges,0);
  // 분량은 문단 수로 건다: 초안이 문단 배열로 오면 장마다 정한 수만큼 문단이 남는다.
  assert.deepEqual([v4.paragraphs.written,v4.paragraphs.shortChapters],[v4.paragraphs.planned,[]]);
  assert.ok(v4.internalTerms===0&&v4.evidenceErrors===0&&v4.questionEchoChapters===0);
  assert.equal(v4.monthAnchorOk,12);
  const mock4=JSON.parse(fs.readFileSync(path.join(a,'customer-v4-mock-report.json'),'utf8'));
  assert.equal(mock4.deliveryPlanVersion,4);
 }finally{fs.rmSync(a,{recursive:true,force:true});fs.rmSync(b,{recursive:true,force:true});}
});

test('heukwol golden live path refuses without the bound approval token or env file and creates nothing',()=>{
 const out=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'heukwol-golden-live-')),'live');
 try{
  for(const args of [[],['--approve=0123456789abcdef']]){
   const refused=run('--live','--out',out,...args);
   assert.notEqual(refused.status,0);
   assert.match(refused.stderr,/approve|Approval token/);
  }
  const plan=run('--plan',`--live-out=${out}`);
  assert.equal(plan.status,0,plan.stderr);
  const {approval}=JSON.parse(plan.stdout);
  assert.match(approval.token,/^[a-f0-9]{16}$/);
  const {scope,usd}=JSON.parse(plan.stdout);
  assert.equal(scope.deliveryPlanVersion,4);
  assert.ok(usd.cap===2&&usd.worstCase<=2&&usd.uncappedCeiling81>usd.worstCase,JSON.stringify(usd));
  const noEnv=run('--live','--out',out,`--approve=${approval.token}`);
  assert.notEqual(noEnv.status,0);
  assert.match(noEnv.stderr,/--env-file/);
  assert.equal(fs.existsSync(out),false);
 }finally{fs.rmSync(path.dirname(out),{recursive:true,force:true});}
});
