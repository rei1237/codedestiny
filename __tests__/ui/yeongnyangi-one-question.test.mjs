import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {legacyOneQuestionTarget} from '../../lib/marketing/one-question-entry.mjs';
const require=createRequire(import.meta.url),Module=require('node:module');
const built=await build({stdin:{contents:`export * from './worker/yeongnyangi/fortune/ask/one-question';export * from './worker/yeongnyangi/fortune/ask/question-policy';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
const mod=new Module('one-question.cjs');mod.paths=Module._nodeModulePaths(process.cwd());mod._compile(built.outputFiles[0].text,'one-question.cjs');const m=mod.exports;
const decision={version:m.QUESTION_POLICY_VERSION,category:'love',target:'self',horizon:'current',period:'이번 달',situation:'연락을 망설이는 중',options:'',constraints:'',confirmed:true};
const question='그 사람에게 먼저 연락해도 될까요?';
const spread={positions:[{id:'a',label:'현재',question:'q',role:'r',readOrder:1},{id:'b',label:'조언',question:'q',role:'r',readOrder:2},{id:'c',label:'결과',question:'q',role:'r',readOrder:3}]};
const roles=['foundation','question','answer','question','synthesis'];
const sum=(list,side)=>list.reduce((total,chapter)=>total+chapter.targetChars[side],0);

test('세 등급은 3,000원·3장·1회 / 5,000원·4장·2회 / 10,000원·5장·3회다',()=>{
 assert.deepEqual(m.ONE_QUESTION_PLAN_IDS.map(plan=>[m.ONE_QUESTION_PLANS[plan].priceKRW,m.ONE_QUESTION_PLANS[plan].chapters,m.oneQuestionTurns(plan)]),[[3000,3,1],[5000,4,2],[10000,5,3]]);
 assert.deepEqual(m.ONE_QUESTION_PLAN_IDS.map(m.oneQuestionFeatureKey),['yeongnyangi-one-question-core','yeongnyangi-one-question-flow','yeongnyangi-one-question-deep']);
 assert.equal(m.isOneQuestionPlan('tuna'),false);
});

for(const domain of ['saju','ziwei','astrology','sukuyo','vedic','tarot'])test(`${domain}: 성향 → 걸리는 지점 → 답 순서로 3·4·5장을 만든다`,()=>{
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
});

// 2026-12-28 사용자 결정: 장 수와 분량은 언제나 영냥이가 더 많다. 영냥이에서 가장 작은 등급이 고등어다.
for(const domain of ['saju','ziwei','astrology','sukuyo','vedic','tarot'])test(`${domain}: 한 질문 상담은 이어 묻기까지 더해도 영냥이 고등어보다 짧다`,()=>{
 const rest=[decision,domain==='tarot'?spread:undefined,question],mackerel=m.questionManifest(domain,'mackerel',...rest);
 for(const plan of m.ONE_QUESTION_PLAN_IDS){
  const list=m.yeoniQuestionManifest(domain,plan,...rest);
  assert.ok(list.length<mackerel.length,`${plan} ${list.length} < ${mackerel.length}`);
  for(const side of [0,1]){
   const total=sum(list,side)+m.ONE_QUESTION_PLANS[plan].followups*m.ONE_QUESTION_FOLLOWUP_TARGET[side];
   assert.ok(total<sum(mackerel,side),`${plan} ${total} < ${sum(mackerel,side)}`);
  }
 }
});

test('기존 고등어 질문 상담의 장 구성은 그대로다',()=>{
 const base=m.questionManifest('saju','mackerel',decision,undefined,question);
 assert.equal(base.length,7);
 assert.ok(!/오늘 바로 할 수 있는 행동 하나와 멈출 조건/.test(JSON.stringify(base)));
});
test('영냥이 질문 상담에는 한 질문 등급이 없고 옛 주소는 연이의 한 질문 상담으로 간다',async()=>{
 const {readFileSync}=await import('node:fs');
 const read=file=>readFileSync('app/yeongnyangi/_components/'+file,'utf8');
 const source=read('Consultation.tsx');
 assert.doesNotMatch(source,/questionPlan|oneQuestion|one-question\/products|oneq_/,'3,000원·5,000원 등급은 연이에게만 있다');
 assert.match(source,/available\.some\(p=>p\.id===productId\)/,'재고 확인은 기본 상품');
 assert.match(source,/fortuneApi<\{rows:ExperienceRow\[\]\}>\('saju\/experience-check',\{productId,|fortuneApi[^\n]{0,80}'saju\/experience-check',\{productId,/,'사전 설문은 기본 상품');
 assert.match(read('Experience.tsx'),/legacyOneQuestionTarget\(window\.location\.search\)/);
 const old='?flow=question&oneQuestion=1',home='/fortune-chat/question/';
 for(const domain of ['saju','ziwei','vedic','astrology','sukuyo','tarot'])assert.equal(legacyOneQuestionTarget(old+'&domain='+domain),home+'?domain='+domain);
 for(const suffix of ['','&domain=fusion','&domain=%3Cscript%3E','&utm_source=kakao'])assert.equal(legacyOneQuestionTarget(old+suffix),home);
 for(const search of ['','?flow=question','?oneQuestion=1','?flow=legacy&oneQuestion=1','?flow=question&oneQuestion=0'])assert.equal(legacyOneQuestionTarget(search),null,search);
 // 상품을 고른 주소와 결제창에서 돌아온 주소는 옮기지 않는다(결제한 상담을 잃지 않게).
 for(const name of ['product','fish','portone_redirect','paid_pass_resume','paymentId','payment_id','imp_uid'])assert.equal(legacyOneQuestionTarget(old+'&'+name+'=x'),null,name);
});
