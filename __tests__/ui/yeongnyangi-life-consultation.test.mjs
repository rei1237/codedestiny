import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
const Module=createRequire(import.meta.url)('node:module');
const auditBundle=await build({stdin:{contents:`export {editorialOverlap} from './worker/yeongnyangi/fortune/editorial-review';export {validateReadingLanguage} from './worker/yeongnyangi/fortune/reading-locale';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false});
const auditModule=new Module(path.resolve('life-editorial-test.cjs'));auditModule.paths=Module._nodeModulePaths(process.cwd());auditModule._compile(auditBundle.outputFiles[0].text,auditModule.id);
const bundle=await build({stdin:{contents:`export * from './worker/yeongnyangi/fortune/life-consultation'; export {products} from './worker/yeongnyangi/payments/catalog'; export {questionManifest,QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy'; export {consultationBudget,fusionPremiumManifest} from './worker/yeongnyangi/fortune/consultation-budget'; export {StructuredChapterProvider} from './worker/yeongnyangi/providers/chapter';export {deliverChapter} from './worker/yeongnyangi/providers/delivery'; export {CHAPTER_DELIVERY_VERSION,chapterDeliveryFailure} from './worker/yeongnyangi/chapter-delivery-contract'; export {LIFE_TIER_SCOPES,QUESTION_BRANCHES_VERSION,questionBranchesOn} from './worker/yeongnyangi/fortune/life-consultation-contract'; export {withQuestionTier} from './worker/yeongnyangi/fortune/question-tier';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false});
const loaded=new Module(path.resolve('life-consultation-test.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;
const decision={version:m.QUESTION_POLICY_VERSION,category:'money',target:'self',horizon:'current',situation:'수입을 늘리고 싶어요',options:'현재 일 또는 부업',period:'올해',constraints:'시간이 부족해요',confirmed:true};
// D6 (2026-12-15 사용자 결정 "일반 확장 장만 줄이기"): 단일 질문 상담 7/12/16/24장, 타로 6/11/15/24장. 모둠·오마카세는 그대로.
const counts=p=>p.readingKind!=='single'?{assorted:35,omakase:45}[p.fishId]:(p.domain==='tarot'?{mackerel:6,salmon:11,flounder:15,tuna:24}:{mackerel:7,salmon:12,flounder:16,tuna:24})[p.fishId];
const opening=p=>['life-nature','life-answer','life-work','life-money','life-relationships',...(p.readingKind!=='single'?['life-health','life-current']:p.domain==='tarot'?[]:['life-current'])];
const base=p=>p.readingKind==='single'?m.questionManifest(p.domain,p.fishId,decision):m.fusionPremiumManifest(p);
test('all 28 products retain price, paid total budget and distinct life roles without cyclic expansion',()=>{
 for(const p of m.products){
  const old=base(p),before=JSON.stringify(old),product=JSON.stringify(p);
  const rows=m.lifeConsultationManifest(p,old,{decision,question:'수입을 늘리려면 어떻게 해야 할까요?'});
  assert.equal(rows.length,counts(p),p.id);assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  assert.equal(new Set(rows.map(r=>r.title)).size,rows.length);
  assert.deepEqual(rows.slice(0,opening(p).length).map(r=>r.key),opening(p));
  assert.equal(rows.at(-1).key,'life-priorities');
  assert.ok(rows.every(r=>r.editorialVersion===m.LIFE_CONSULTATION_VERSION&&r.minimumChars===0));
  for(let i=0;i<2;i++)assert.ok(Math.abs(rows.reduce((sum,r)=>sum+r.targetChars[i],0)-m.consultationBudget(p.fishId).initial[i])<=rows.length);
  assert.ok(rows.every(r=>r.sections.length<=20&&r.sections.every(s=>s.minimumChars===0)));
  assert.equal(JSON.stringify(old),before);assert.equal(JSON.stringify(p),product);
 }
});
test('life areas receive native scoped facts; no health or timing engine is invented for symbolic readings',()=>{
 for(const domain of ['saju','ziwei','vedic','astrology','sukuyo','tarot']){
  const p=m.products.find(p=>p.id===domain+'_tuna'),rows=m.lifeConsultationManifest(p,base(p),{decision});
  for(const row of rows){assert.deepEqual(Object.keys(row.factSelectors),[domain]);assert.match(row.focus,/근거 없는 영역은 개인 운세로 꾸미지/);}
  // D6: a single question book has no health chapter; its tuna recovery chapter carries the rest signals and the no-diagnosis rule.
  assert.ok(!rows.some(r=>r.key==='life-health'));
  const recovery=rows.find(r=>r.key==='life-recovery');assert.match(recovery.focus,/소진.*질병.*진단/);assert.doesNotMatch(recovery.focus,/회복 장의 설명 대신/);
  if(['sukuyo','tarot'].includes(domain))assert.ok(!JSON.stringify(recovery.factSelectors).includes('healthBasis'));
  assert.match(rows.find(r=>r.key==='life-roadmap').focus,/예측과 생활 계획을 구분/);
 }
 for(const id of ['fusion_sukuyo_vedic','fusion_astrology_tarot','fusion_all']){
  const p=m.products.find(p=>p.id===id),rows=m.lifeConsultationManifest(p,base(p),{decision});
  const health=rows.find(r=>r.key==='life-health');assert.match(health.focus,/질병.*진단/);
  for(const domain of ['sukuyo','tarot'])assert.ok(!JSON.stringify(health.factSelectors[domain]||[]).includes('healthBasis'),id+' '+domain);
 }
});
test('D6 drops only generic overlapping chapters and keeps every tier-promised and closing chapter',()=>{
 const promised={mackerel:[],salmon:['life-choices'],flounder:['life-choices','life-conversation','life-signals'],tuna:['life-choices','life-conversation','life-signals','life-decade','life-roadmap','life-review']};
 for(const p of m.products.filter(p=>p.readingKind==='single')){
  const keys=m.lifeConsultationManifest(p,base(p),{decision}).map(r=>r.key);
  const dropped=m.QUESTION_LIFE_DROPS[p.domain==='tarot'?'tarot':'single'][p.fishId];
  for(const key of dropped)assert.ok(!keys.includes('life-'+key),p.id+' drops '+key);
  for(const key of [...promised[p.fishId],'life-priorities'])assert.ok(keys.includes(key),p.id+' keeps '+key);
  assert.equal(keys.includes('life-current'),p.domain!=='tarot',p.id+' current flow owns the timing base chapter');
 }
 const order=['mackerel','salmon','flounder','tuna'];
 for(const kind of ['single','tarot'])for(let i=1;i<order.length;i++)for(const key of m.QUESTION_LIFE_DROPS[kind][order[i-1]])assert.ok(m.QUESTION_LIFE_DROPS[kind][order[i]].includes(key),`${kind} ${order[i]} keeps dropping ${key}`);
 // The shared tier scope copy (checkout picker, FAQ, fish chooser) must not promise a chapter some system no longer delivers.
 const promisedDropped={health:'관계·회복',environment:'생활환경',scenarios:'상황별 대응',support:'도움 요청','career-growth':'장기 성장',current:'현재 흐름'};
 for(const fish of order)for(const kind of ['single','tarot'])for(const key of m.QUESTION_LIFE_DROPS[kind][fish])if(promisedDropped[key])assert.ok(!m.LIFE_TIER_SCOPES[fish].includes(promisedDropped[key]),`${fish} scope still names dropped ${key}`);
});
test('chat remains one paid call and its original budget, while gaining eight distinct sections',()=>{
 const p=m.products.find(p=>p.id==='saju_mackerel'),old=m.questionManifest(p.domain,p.fishId,decision,undefined,'',false);
 const rows=m.lifeConsultationManifest(p,old,{decision,compact:true});
 assert.equal(rows.length,1);assert.equal(rows[0].id,old[0].id);assert.deepEqual(rows[0].targetChars,old[0].targetChars);
 assert.equal(rows[0].sections.length,8);assert.equal(rows[0].sections[1].id,'meaning');
 assert.equal(rows[0].editorialShape,'sections');assert.deepEqual(rows[0].excludes,[]);
 assert.ok(rows[0].factSelectors.saju.includes('majorLuck'));
 assert.match(rows[0].focus,/별도 답변 장이나 다음 장은 없다/);
});
test('tarot positions keep one owner and original labels without inventing extra cards',()=>{
 const p=m.products.find(p=>p.id==='tarot_salmon');
 const spread={positions:['현재','선택','다음 행동'].map((label,i)=>({id:'p'+i,label,question:label,role:label,readOrder:i}))};
 const rows=m.lifeConsultationManifest(p,base(p),{decision,spread});
 assert.match(rows[0].title,/지금의 마음/);
 for(const position of spread.positions)assert.equal(rows.flatMap(r=>r.sections).filter(s=>s.title===position.label).length,1);
});
test('paid short complete chapters pass on the first call, including repeated editorial prose',async()=>{
 const p=m.products.find(p=>p.id==='saju_mackerel'),rows=m.lifeConsultationManifest(p,base(p),{decision});
 const context={domain:'saju',engineVersion:'fixture',calculatedAt:'2026-11-30',limitations:[],facts:[{id:'saju.dayMaster',label:'dayMaster',value:'甲'}]};
 let calls=0;const previous=[];
 for(const chapter of rows){
  const body={chapterId:chapter.id,title:chapter.title,summary:'확인할 선택을 정리해 봐요.',analysis:[],example:'',advice:'',persona:'',highlights:[],topics:[],sources:['saju.dayMaster'],blocks:chapter.sections.map(s=>({id:s.id,title:s.title,paragraphs:['지금 맡은 일의 범위를 확인해 봐요.'],sources:['saju.dayMaster']}))};
  const provider=new m.StructuredChapterProvider({generate:async()=>{calls++;return {result:body,provider:'mock',model:'fixture'};}});
  const input={deliveryContract:m.CHAPTER_DELIVERY_VERSION,chapter,analysis:{contexts:{saju:context},signals:[],themes:[]},previous};
  const result=m.deliverChapter(await provider.generateChapter(input),input);
  assert.equal(result.complete,true);assert.equal(m.chapterDeliveryFailure(result,chapter),'');previous.push(result);
 }
 assert.equal(calls,7);assert.equal(previous.length,7);
});
test('the same roles and bounded prior conclusions reach prompts in every supported language',async()=>{
 const p=m.products.find(p=>p.id==='saju_mackerel'),chapter=m.lifeConsultationManifest(p,base(p),{decision})[2];
 for(const locale of ['ko','en','ja','zh-CN','zh-TW','vi','hi','es','fr','de','nl','ms']){
  let sent;await new m.StructuredChapterProvider({generate:async value=>{sent=value;return {result:{},provider:'mock',model:'fixture'};}}).generateChapter({chapter,locale,analysis:{contexts:{saju:{domain:'saju',engineVersion:'fixture',calculatedAt:'2026-11-30',limitations:[],facts:[{id:'saju.dayMaster',label:'dayMaster',value:'甲'}]}},signals:[],themes:[]},previous:[{summary:'이전 결론',example:'',topics:['action:ask-scope'],highlights:['이전 결론']}]});
  assert.match(sent.system,/Each chapter owns one distinct life question/);
  assert.deepEqual(JSON.parse(sent.domainRules).lifeChapterCarry.usedActions,['ask-scope']);
 }
});

test('editorial diagnostics flag paraphrased concepts and opposing actions without mutating output',()=>{
 const before={highlights:['범위를 합의하라'],topics:['conclusion:agree-scope','action:ask-manager','scene:team-meeting','avoid:quit-now']};
 const current={highlights:['담당할 일을 먼저 정하세요'],topics:['conclusion:agree-scope','action:ask-manager','scene:team-meeting','action:quit-now']};
 const original=JSON.stringify(current);
 assert.deepEqual(auditModule.exports.editorialOverlap(current,[before]),{conclusions:1,scenes:1,actions:1,opposingActions:1});
 assert.equal(JSON.stringify(current),original);
 assert.doesNotThrow(()=>auditModule.exports.validateReadingLanguage({title:'今日',summary:'まず相談しましょう。',analysis:['役割を確認してみましょう。'],topics:['action:ask-manager-to-clarify-scope','conclusion:agree-scope-before-changing-career'],highlights:[]},'ja'));
});

test('compact tarot preserves every stored position in its answer task',()=>{
 const p=m.products.find(p=>p.id==='tarot_salmon');
 const spread={positions:Array.from({length:24},(_,i)=>({id:'p'+i,label:'자리 '+i,question:'질문 '+i,role:'해석',readOrder:i}))};
 for(const compact of [true,false]){
  const rows=m.lifeConsultationManifest(p,base(p),{decision,spread,compact});
  assert.ok(rows.every(r=>r.sections.length<=20));
  const instructions=rows.flatMap(r=>r.sections).map(s=>s.instruction).join('\n');
  for(const position of spread.positions)assert.ok(instructions.includes(position.label+' ('+position.id+')'));
 }
});

// 2026-12-18 사용자 선택 "질문 중심 7장", "고등어 먼저": 고등어 단일 체계 질문 상담만 질문 갈래 구성. 장 수·총 분량 그대로.
test('question branches: a new mackerel question book reads the question in three branch chapters, keeps a short evidence section and gathers the action once',()=>{
 const relation={...decision,category:'relationships'};
 for(const p of m.products.filter(p=>p.readingKind==='single'&&p.fishId==='mackerel')){
  const old=base(p),before=JSON.stringify(old);
  const rows=m.lifeConsultationManifest(p,old,{decision:relation,question:'동료와 자꾸 신경전이 생겨요',branches:true});
  const keys=rows.map(r=>r.key);
  assert.equal(rows.length,counts(p),p.id);
  assert.deepEqual(keys,['life-nature','life-answer','life-scene','life-hinge','life-moves',...(p.domain==='tarot'?[]:['life-current']),'life-priorities'],p.id);
  assert.deepEqual(rows.slice(2,5).map(r=>r.title),['부딪힘이 시작되는 순간','나와 상대가 다르게 움직이는 이유','꺼낼 말과 지킬 거리']);
  assert.ok(rows.every(r=>r.questionBranches===m.QUESTION_BRANCHES_VERSION),p.id);
  for(const row of rows.slice(0,-1)){
   const body=row.sections.filter(s=>!s.id.startsWith('position-'));
   assert.equal(row.sections.length>=2,true,row.key);assert.equal(body[0].title,row.title,row.key);
   if(!row.sections.some(s=>s.id.startsWith('position-')))assert.equal(body.length,2,row.key);
   assert.ok(!row.sections.some(s=>s.id==='action'),row.key);
   if(!row.sections.some(s=>s.id.startsWith('position-')))assert.deepEqual(row.sections.map(s=>s.id),[row.key==='life-nature'?'nature':'meaning','evidence'],row.key);
  }
  assert.deepEqual(rows.at(-1).sections.map(s=>s.id),['evidence','action']);
  for(let i=0;i<2;i++)assert.ok(Math.abs(rows.reduce((sum,r)=>sum+r.targetChars[i],0)-m.consultationBudget(p.fishId).initial[i])<=rows.length);
  const tiered=m.withQuestionTier(rows,p.fishId,{domain:p.domain,asOf:'2026-12-18'});
  assert.deepEqual(tiered.find(r=>r.key==='life-scene').baseChapters,['lens'],p.id);
  assert.equal(JSON.stringify(old),before);
 }
});
test('question branches stay off for bigger fish, fusion, the one-chapter chat and when the switch is off',()=>{
 for(const p of m.products){
  const plain=JSON.stringify(m.lifeConsultationManifest(p,base(p),{decision}));
  if(!(p.readingKind==='single'&&p.fishId==='mackerel'))assert.equal(JSON.stringify(m.lifeConsultationManifest(p,base(p),{decision,branches:true})),plain,p.id);
  assert.ok(!plain.includes(m.QUESTION_BRANCHES_VERSION),p.id);
 }
 const p=m.products.find(p=>p.id==='saju_mackerel');
 assert.equal(JSON.stringify(m.lifeConsultationManifest(p,base(p),{decision,compact:true,branches:true})),JSON.stringify(m.lifeConsultationManifest(p,base(p),{decision,compact:true})));
 assert.equal(m.questionBranchesOn('mackerel','mackerel'),true);assert.equal(m.questionBranchesOn('true','salmon'),true);
 assert.equal(m.questionBranchesOn('','mackerel'),false);assert.equal(m.questionBranchesOn(undefined,'mackerel'),false);assert.equal(m.questionBranchesOn('salmon','mackerel'),false);
});
test('tarot opening section takes the chapter title in the branch layout',()=>{
 const p=m.products.find(p=>p.id==='tarot_mackerel'),rows=m.lifeConsultationManifest(p,base(p),{decision,branches:true});
 assert.equal(rows[0].sections[0].title,'카드에 비친 지금의 마음과 태도');
});
