import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),Module=require('node:module');
const built=await build({stdin:{contents:`export * from './worker/yeongnyangi/fortune/ask/one-question';export * from './worker/yeongnyangi/fortune/ask/question-policy';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
const mod=new Module('one-question.cjs');mod.paths=Module._nodeModulePaths(process.cwd());mod._compile(built.outputFiles[0].text,'one-question.cjs');const m=mod.exports;
const decision={version:m.QUESTION_POLICY_VERSION,category:'love',target:'self',horizon:'current',period:'이번 달',situation:'연락을 망설이는 중',options:'',constraints:'',confirmed:true};
const question='그 사람에게 먼저 연락해도 될까요?';
const spread={positions:[{id:'a',label:'현재',question:'q',role:'r',readOrder:1},{id:'b',label:'조언',question:'q',role:'r',readOrder:2},{id:'c',label:'결과',question:'q',role:'r',readOrder:3}]};
const roles=['foundation','question','answer','foundation','question','question','synthesis'];

test('세 등급은 3,000원·3장·1회 / 5,000원·5장·2회 / 10,000원·7장·3회다',()=>{
 assert.deepEqual(m.ONE_QUESTION_PLAN_IDS.map(plan=>[m.ONE_QUESTION_PLANS[plan].priceKRW,m.ONE_QUESTION_PLANS[plan].chapters,m.oneQuestionTurns(plan)]),[[3000,3,1],[5000,5,2],[10000,7,3]]);
 assert.deepEqual(m.ONE_QUESTION_PLAN_IDS.map(m.oneQuestionFeatureKey),['yeongnyangi-one-question-core','yeongnyangi-one-question-flow','yeongnyangi-one-question-deep']);
 assert.equal(m.isOneQuestionPlan('tuna'),false);
});

for(const domain of ['saju','ziwei','astrology','sukuyo','vedic','tarot'])test(`${domain}: 성향 → 걸리는 지점 → 답 순서로 3·5·7장을 만든다`,()=>{
 for(const plan of m.ONE_QUESTION_PLAN_IDS){
  const count=m.ONE_QUESTION_PLANS[plan].chapters,list=m.oneQuestionManifest(domain,plan,decision,domain==='tarot'?spread:undefined,question);
  assert.equal(list.length,count);
  assert.deepEqual(list.map(chapter=>chapter.layoutRole),roles.slice(0,count));
  assert.deepEqual(list.map(chapter=>chapter.ordinal),list.map((_,index)=>index));
  assert.equal(new Set(list.map(chapter=>chapter.id)).size,count);
  assert.equal(new Set(list.map(chapter=>chapter.key)).size,count);
  for(const chapter of list){
   assert.equal(chapter.tier,'mackerel');
   // 분량 하한은 목표 하한의 80% 이하(결과가 안 나오는 것이 최악).
   assert.ok(chapter.minimumChars<=chapter.targetChars[0]*.8,chapter.id);
   assert.ok(chapter.factSelectors[domain].length>0,chapter.id);
  }
  assert.match(list[2].sections.find(section=>section.id==='meaning').instruction,/오늘 바로 할 수 있는 행동 하나와 멈출 조건/);
 }
 const deep=m.oneQuestionManifest(domain,'deep',decision,domain==='tarot'?spread:undefined,question);
 assert.equal(deep[5].title,'두 선택을 나란히 놓고 보기');
 assert.deepEqual(deep[5].sections.map(section=>section.id),['compare','evidence']);
});

test('기존 고등어 질문 상담의 장 구성은 그대로다',()=>{
 const base=m.questionManifest('saju','mackerel',decision,undefined,question);
 assert.equal(base.length,7);
 assert.ok(!base.some(chapter=>chapter.id==='question-detail-6'));
 assert.ok(!/오늘 바로 할 수 있는 행동 하나와 멈출 조건/.test(JSON.stringify(base)));
});
