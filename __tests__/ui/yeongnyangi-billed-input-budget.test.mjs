import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
import {ENGINE_ROLLOUT_FLAGS} from '../../worker/lib/engine-rollout.js';
// 2026-12-18 2-6b: 0.38/char undercounted Korean, so a chapter at the 40,000 target was really 45,000~48,000 billed tokens and
// a Korean-heavy one could pass Gemini's 50,000 countTokens limit (LLM_INPUT_TOKEN_LIMIT_EXCEEDED), failing every attempt.
// Pinned orders count with the billed rates and stay at or under 45,000; a refusal rebuilds the chapter smaller. Mock only.
process.env.TZ='UTC';
const require=createRequire(import.meta.url),Module=require('node:module');
globalThis.__invariance={rows:new Map()};
const replacements={
  'worker/lib/models.js':`export const CmsEntry={find:()=>({limit:()=>({lean:async()=>[]})})};export const ProfileCard={findOne:()=>({lean:async()=>({updatedAt:null,birth:{year:1997,month:2,day:10,hour:14,minute:30,timeUnknown:false,calType:'solar'},gender:'F',location:{label:'서울',lat:37.5665,lng:126.978,tz:'Asia/Seoul'}})})};`,
  'worker/lib/db.js':`export const connectDb=async()=>{};export const withMongoRetry=async(e,fn)=>fn();`,
  'worker/yeongnyangi/repository.js':`
  const db=()=>globalThis.__invariance.rows;
  export const commitTarotDraw=async(e,u,id,{context,draw})=>{const r=db().get(id);if(r.snapshot.tarotDraw)return r;r.state='CREATED';r.snapshot.analysis.contexts.tarot=context;r.snapshot.tarotDraw=draw;return r;};
  export const reserveQuestionSkyFollowup=async()=>{throw new Error('unexpected')};
  export const allowedChapterAttempts=()=>3;export const holdAutoResumes=()=>false;export const userCanRetry=()=>false;export const ownerId=x=>x;
  export const createRequest=async(e,u,id,v,o={})=>{if(!db().has(id))db().set(id,{...v,_id:id,userId:u,state:o.initialState||'CREATED',chapters:[],chapterAttempts:{}});return db().get(id)};
  export const readRequest=async(e,u,id)=>{if(!db().has(id))throw Object.assign(new Error('not found'),{code:'FORTUNE_NOT_FOUND'});return db().get(id)};
  export const attachPayment=async()=>{throw new Error('no payment in test')};
  export const claimChapter=0,saveChapterDraft=0,saveAskAnalysis=0,finishChapter=0,failChapter=0;`,
  'worker/yeongnyangi/queue.js':`export const enqueueConsultation=async()=>{};`,
  'worker/yeongnyangi/providers/code-destiny':`export class CodeDestinyProvider{async generate(){throw new Error('no provider in test')}}`,
};
const bundle=await build({stdin:{contents:[
  "export {prepareFortune,drawTarotSpread,snapshotAnalysis} from './worker/yeongnyangi/service';",
  "export {StructuredChapterProvider,INPUT_LIMIT_SHRINK} from './worker/yeongnyangi/providers/chapter';",
  "export * from './worker/yeongnyangi/providers/input-budget';",
  "export {selectChapterFacts} from './worker/yeongnyangi/fortune/chapter-facts';",
  "export {QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';",
  "export {CHAPTER_DELIVERY_VERSION} from './worker/yeongnyangi/chapter-delivery-contract.js';",
 ].join('\n'),resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,loader:{'.wasm':'binary'},
 plugins:[{name:'mock-boundaries',setup(b){b.onLoad({filter:/worker[\\/](?:lib|yeongnyangi)[\\/]/},args=>{const p=args.path.replaceAll('\\','/');const key=Object.keys(replacements).find(k=>p.endsWith(k)||p.endsWith(k+'.ts')||p.endsWith(k.replace(/\.js$/,'.ts')));return key?{contents:replacements[key],loader:'ts'}:undefined;});}}]});
const loaded=new Module(path.resolve('billed-input-budget-tests.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;
const HARD_LIMIT=50000;
const build_=f=>({system:'s',domainRules:'{}',calculatedData:f,outputSchema:{},userQuestion:'올해 일의 방향이 궁금해요'});
const ids=r=>r.calculatedData.facts.map(f=>f.id);

test('billed rates follow the 2026-12-15 live-call fit: Hangul 0.4945, ASCII 0.3801, other 1.3398 per character',()=>{
 assert.equal(Math.round(m.estimateTextTokens('가'.repeat(1000))*10),4945);
 assert.equal(Math.round(m.estimateTextTokens('a'.repeat(1000))*10),3801);
 assert.equal(Math.round(m.estimateTextTokens('乙'.repeat(100))*100),13398);
 assert.equal(m.BILLED_INPUT_TOKEN_TARGET,45000);
 assert.ok(m.BILLED_INPUT_TOKEN_TARGET*1.032<HARD_LIMIT,'the target plus the fit error stays under the hard limit');
});

test('a Korean request the 0.38 budget lets through over 50,000 billed tokens is cut under 45,000 for a pinned order',()=>{
 const facts={facts:[{id:'saju.pillars',label:'pillars',value:'갑자'},{id:'saju.todaySaju',label:'todaySaju',value:'가'.repeat(104000)}]};
 const before=build_(facts);
 assert.ok(m.estimateRequestTokens(before)<=m.CHAPTER_INPUT_TOKEN_TARGET,'the 0.38 estimate sees no problem');
 assert.ok(m.estimateBilledRequestTokens(before)>HARD_LIMIT,'the billed estimate is over the hard limit');
 const legacy=m.fitChapterFacts(facts,build_);
 assert.deepEqual(legacy.dropped,[]);
 assert.equal(JSON.stringify(legacy.request),JSON.stringify(before),'an unpinned order is unchanged');
 const pinned=m.fitChapterFacts(facts,build_,m.CHAPTER_INPUT_TOKEN_TARGET,m.BILLED_INPUT_TOKEN_TARGET);
 assert.deepEqual(pinned.dropped,['saju.todaySaju']);
 assert.ok(m.estimateBilledRequestTokens(pinned.request)<=m.BILLED_INPUT_TOKEN_TARGET);
 assert.equal(pinned.request.userQuestion,before.userQuestion);
});

test('the billed target is a boundary: at the limit nothing moves, one token over the ladder starts',()=>{
 const facts={facts:[{id:'saju.pillars',label:'pillars',value:'갑자'},{id:'saju.todaySaju',label:'todaySaju',value:'가나다'.repeat(9000)}]};
 const at=m.estimateBilledRequestTokens(build_(facts));
 const same=m.fitChapterFacts(facts,build_,m.CHAPTER_INPUT_TOKEN_TARGET,at);
 assert.deepEqual(same.dropped,[]);
 assert.equal(JSON.stringify(m.compactChapterEvidence(same,build_,at).request),JSON.stringify(build_(facts)));
 assert.deepEqual(m.fitChapterFacts(facts,build_,m.CHAPTER_INPUT_TOKEN_TARGET,at-1).dropped,['saju.todaySaju']);
});

test('a short request keeps every character when pinned',()=>{
 const facts={facts:[{id:'saju.pillars',label:'pillars',value:{year:'갑자',month:'을축'}},{id:'saju.monthlyLuck',label:'monthlyLuck',value:[{month:1,note:'조용한 달'}]}]};
 const fitted=m.compactChapterEvidence(m.fitChapterFacts(facts,build_,m.CHAPTER_INPUT_TOKEN_TARGET,m.BILLED_INPUT_TOKEN_TARGET),build_);
 assert.deepEqual(fitted.dropped,[]);
 assert.equal(JSON.stringify(fitted.request),JSON.stringify(build_(facts)));
});

test('a chapter whose only facts are its core evidence keeps every fact: prevention candidates by rank, then rows',()=>{
 // The life-signals shape: one preventionEvidence per system, so the fact ladder has nothing it may drop.
 const candidates=Array.from({length:20},(_,i)=>({rank:20-i,key:`c${i}`,guide:`g${i%4}`,note:'주의할 흐름 '.repeat(400)}));
 const guides=Object.fromEntries([0,1,2,3].map(i=>[`g${i}`,{text:`가이드 ${i}`}]));
 const facts={facts:[
  {id:'saju.preventionEvidence',label:'preventionEvidence',value:{system:'saju',anchors:[{id:'saju.pillars',value:'갑자'}],saju:{candidates,guides}}},
  {id:'tarot.preventionEvidence',label:'preventionEvidence',value:{system:'tarot',anchors:Array.from({length:12},(_,i)=>({id:`tarot.card${i}`,value:'카드 근거 '.repeat(1500)}))}},
  {id:'ziwei.preventionEvidence',label:'preventionEvidence',value:{system:'ziwei',anchors:[{id:'ziwei.palaces',value:'궁'.repeat(3000)}]}},
 ]};
 const first=m.fitChapterFacts(facts,build_,m.CHAPTER_INPUT_TOKEN_TARGET,m.BILLED_INPUT_TOKEN_TARGET);
 assert.ok(m.estimateBilledRequestTokens(first.request)>HARD_LIMIT,'the ladder alone cannot fit it');
 const fitted=m.compactChapterEvidence(first,build_);
 assert.ok(m.estimateBilledRequestTokens(fitted.request)<=m.BILLED_INPUT_TOKEN_TARGET);
 assert.deepEqual(ids(fitted.request),facts.facts.map(f=>f.id),'every fact and its order stay');
 const saju=fitted.request.calculatedData.facts[0].value.saju;
 assert.ok(saju.candidates.some(c=>c.rank===1),'rank 1 stays');
 assert.ok(saju.candidates.every(c=>c.rank<=Math.ceil(candidates.length/2)),'the lower half by rank goes first');
 assert.deepEqual(Object.keys(saju.guides).sort(),[...new Set(saju.candidates.map(c=>c.guide))].sort(),'only the guides still pointed at stay');
 assert.ok(fitted.dropped.includes('saju.preventionEvidence#preventionRank'));
 assert.ok(fitted.dropped.includes('tarot.preventionEvidence#rows'));
 assert.equal(fitted.request.calculatedData.facts[1].value.anchors[0].id,'tarot.card0','rows keep their first entries');
 assert.equal(fitted.request.userQuestion,'올해 일의 방향이 궁금해요');
});

const env={...ENGINE_ROLLOUT_FLAGS,GEMINIF_API_KEY:'mock-never-sent',LLM_DRY_RUN:'false'};
const prepare=async(flags,productId,kind,question)=>{globalThis.__invariance.rows=new Map();
 const body=kind==='ask'?{productId,profileId:'self',timezone:'Asia/Seoul',locale:'ko',topicId:'general',consultationKind:'ask',question,
  questionDecision:{version:m.QUESTION_POLICY_VERSION,category:'timing',target:'self',horizon:'transition',situation:'일의 방향을 바꾸려 해요',options:'',period:'앞으로 5년',constraints:'',confirmed:true}}
  :{productId,profileId:'self',timezone:'Asia/Seoul',locale:'ko',consultationKind:'personal',questionReportVersion:1,question,topicId:'general'};
 let row=await m.prepareFortune(flags,'owner',body);
 if(row.state==='AWAITING_DRAW')row=await m.drawTarotSpread(flags,'owner',row._id,{auto:true});
 return row;};
const chapterInput=(row,chapter)=>({deliveryContract:m.CHAPTER_DELIVERY_VERSION,locale:'ko',outputContext:row.snapshot.outputContext,chapter,
 analysis:m.snapshotAnalysis(row.snapshot),previous:[],persona:row.snapshot.persona,voiceStyle:row.snapshot.voiceStyle,answerVoice:row.snapshot.answerVoice??null,
 ...(row.snapshot.inputBudget?{inputBudget:row.snapshot.inputBudget}:{})});
async function capture(input){
 let sent;
 await new m.StructuredChapterProvider({generate:async request=>{sent=request;throw new Error('captured');}}).generateChapter(input).catch(error=>{if(error.message!=='captured')throw error;});
 return sent;
}

test('the rollout switch pins new orders; without it the snapshot has no budget key',async()=>{
 const pinned=await prepare(env,'saju_mackerel','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요');
 assert.equal(pinned.snapshot.inputBudget,m.INPUT_BUDGET_VERSION);
 const {YEONGNYANGI_BILLED_INPUT_BUDGET_V1:_off,...rest}=env;
 const legacy=await prepare(rest,'saju_mackerel','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요');
 assert.equal('inputBudget' in legacy.snapshot,false);
});

test('saju mackerel/tuna questions and the omakase report: chapters under 45,000 billed send the same bytes pinned or not',async(t)=>{
 t.mock.method(globalThis.crypto,'getRandomValues',array=>array.fill(0));
 const changed=[];
 for(const [productId,kind,question] of [['saju_mackerel','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요'],['saju_tuna','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요'],['fusion_all','personal','요즘 일과 관계에서 내가 어떤 사람인지 알고 싶어요']]){
  const row=await prepare(env,productId,kind,question);
  for(const chapter of row.snapshot.manifest){
   const input=chapterInput(row,chapter),{inputBudget:_pin,...legacyInput}=input;
   const pinned=await capture(input),legacy=await capture(legacyInput);
   assert.ok(m.estimateBilledRequestTokens(pinned)<=m.BILLED_INPUT_TOKEN_TARGET,`${productId} ${chapter.id}`);
   if(m.estimateBilledRequestTokens(legacy)<=m.BILLED_INPUT_TOKEN_TARGET)assert.equal(JSON.stringify(pinned),JSON.stringify(legacy),`${productId} ${chapter.id}`);
   else changed.push(`${productId} ${chapter.id}: ${m.estimateBilledRequestTokens(legacy)} -> ${m.estimateBilledRequestTokens(pinned)}`);
  }
 }
 t.diagnostic(`cut for the billed budget: ${changed.join('; ')||'none'}`);
});

test('omakase (fusion_all) personal report: every pinned chapter is at or under 45,000 billed tokens',async(t)=>{
 t.mock.method(globalThis.crypto,'getRandomValues',array=>array.fill(0));
 const row=await prepare(env,'fusion_all','personal','요즘 일과 관계에서 내가 어떤 사람인지 알고 싶어요');
 const over=[];let max=0;
 for(const chapter of row.snapshot.manifest){
  const tokens=m.estimateBilledRequestTokens(await capture(chapterInput(row,chapter)));
  max=Math.max(max,tokens);if(tokens>m.BILLED_INPUT_TOKEN_TARGET)over.push(`${chapter.id}:${tokens}`);
 }
 t.diagnostic(`largest pinned chapter: ${max} billed tokens`);
 assert.deepEqual(over,[]);
});

test('an input-limit refusal rebuilds a pinned chapter smaller in the same attempt, and every step refused fails as before',async()=>{
 const row=await prepare(env,'saju_mackerel','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요');
 const chapter=row.snapshot.manifest[0],refusal=()=>Object.assign(new Error('FORTUNE_PROVIDER_FAILED'),{code:'FORTUNE_PROVIDER_FAILED',inputLimitExceeded:true});
 const sent=[];
 await new m.StructuredChapterProvider({generate:async request=>{sent.push(request);if(sent.length===1)throw refusal();throw new Error('captured');}})
  .generateChapter(chapterInput(row,chapter)).catch(error=>{if(error.message!=='captured')throw error;});
 assert.equal(sent.length,2);
 assert.ok(m.estimateBilledRequestTokens(sent[1])<=Math.floor(m.estimateBilledRequestTokens(sent[0])*m.INPUT_LIMIT_SHRINK[0]));
 assert.equal(sent[1].userQuestion,sent[0].userQuestion,'the question stays');
 for(const id of ids(sent[1]))assert.ok(ids(sent[0]).includes(id));
 // Every step refused: the attempt fails with the provider error after the last step, as it did before.
 let calls=0;
 await assert.rejects(new m.StructuredChapterProvider({generate:async()=>{calls++;throw refusal();}}).generateChapter(chapterInput(row,chapter)),e=>e.inputLimitExceeded===true);
 assert.equal(calls,1+m.INPUT_LIMIT_SHRINK.length);
 // 2-6d: an order without the pin now also steps down after a refusal, then fails with the same error.
 const {inputBudget:_pin,...legacyInput}=chapterInput(row,chapter);calls=0;
 await assert.rejects(new m.StructuredChapterProvider({generate:async()=>{calls++;throw refusal();}}).generateChapter(legacyInput),e=>e.inputLimitExceeded===true);
 assert.equal(calls,1+m.INPUT_LIMIT_SHRINK.length,'an order without the pin steps down too');
});

// 2-6d (2026-12-18, user approval "안전망만 옛 주문에도 켬"): orders prepared without the inputBudget pin (in progress before 2-6b)
// get the refusal safety net, but not the 45,000 pre-cut, so a request Gemini accepted is sent byte for byte as before.
// The question-branch layout (2026-12-18) is a separate new-order pin; this fixture keeps the layout the hash was measured on.
const unpinnedFlags={...env,YEONGNYANGI_BILLED_INPUT_BUDGET_V1:'',YEONGNYANGI_QUESTION_BRANCHES_V1:''};
test('an order without the pin: after a refusal the same attempt succeeds with a smaller input',async()=>{
 const row=await prepare(unpinnedFlags,'saju_mackerel','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요');
 assert.equal(row.snapshot.inputBudget,undefined);
 const chapter=row.snapshot.manifest[0],sent=[];
 const refusal=()=>Object.assign(new Error('FORTUNE_PROVIDER_FAILED'),{code:'FORTUNE_PROVIDER_FAILED',inputLimitExceeded:true});
 const result=await new m.StructuredChapterProvider({generate:async request=>{sent.push(request);if(sent.length===1)throw refusal();return {provider:'mock',model:'fixture',result:'{"ok":true}'};}})
  .generateChapter(chapterInput(row,chapter));
 assert.equal(result,'{"ok":true}');
 assert.equal(sent.length,2);
 assert.ok(m.estimateBilledRequestTokens(sent[1])<=Math.floor(m.estimateBilledRequestTokens(sent[0])*m.INPUT_LIMIT_SHRINK[0]));
 assert.equal(sent[1].userQuestion,sent[0].userQuestion,'the question stays');
 for(const id of ids(sent[1]))assert.ok(ids(sent[0]).includes(id));
});
test('an order without the pin and no refusal sends exactly the earlier input',async(t)=>{
 t.mock.method(globalThis.crypto,'getRandomValues',array=>array.fill(0));
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-18T03:00:00Z')});
 const out=[];
 for(const [productId,kind,question] of [['saju_mackerel','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요'],['saju_tuna','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요']]){
  const row=await prepare(unpinnedFlags,productId,kind,question);
  delete row.snapshot.analysis.traitReading.terms; // an order prepared before the saju-terms pin (2027-01-01)
  for(const chapter of row.snapshot.manifest){
   let calls=0;
   const sent=await new m.StructuredChapterProvider({generate:async request=>{calls++;return {provider:'mock',model:'fixture',result:JSON.stringify(request)};}}).generateChapter(chapterInput(row,chapter));
   assert.equal(calls,1,`${productId} ${chapter.id}`);
   out.push(sent);
  }
 }
 const hash=createHash('sha256').update(out.join('\n')).digest('hex').slice(0,16);
 if(process.env.BUDGET_PRINT==='1')console.log('UNPINNED_HASH '+hash);
 // Measured with providers/chapter.ts of origin/main 1b73d0ec38 (before 2-6d) on the same fixed clock and random values.
 assert.equal(hash,'09cd0b3f0011e456');
});

test('a pinned tuna order sends the month clash rows only to chapters that chose monthly luck (2026-12-25)',async(t)=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-18T03:00:00Z')});
 const question='앞으로 5년 일의 흐름과 이직 시기가 궁금해요';
 const pinned=await prepare(env,'saju_tuna','ask',question);
 assert.ok(pinned.snapshot.manifest.every(ch=>ch.questionTier?.monthRows==='chosen'));
 const unpinned=await prepare(unpinnedFlags,'saju_tuna','ask',question);
 assert.ok(unpinned.snapshot.manifest.every(ch=>ch.questionTier?.monthRows===undefined),'an order without the pin keeps every row');
 const mackerel=await prepare(env,'saju_mackerel','ask',question);
 assert.ok(mackerel.snapshot.manifest.every(ch=>ch.questionTier?.monthRows===undefined),'other tiers are unchanged');
 const ctx=pinned.snapshot.analysis.contexts.saju;
 const seen={kept:0,dropped:0};
 for(const chapter of pinned.snapshot.manifest){
  const facts=m.selectChapterFacts(ctx,chapter,pinned.snapshot.analysis.topicId,pinned.snapshot.answerVoice);
  const judgement=JSON.stringify(facts.find(f=>f.label==='sajuJudgement')?.value||null);
  if(judgement==='null')continue;
  const month=/"layer":"month"/.test(judgement);
  assert.equal(month,facts.some(f=>f.label==='monthlyLuck'),chapter.id);
  seen[month?'kept':'dropped']++;
 }
 assert.ok(seen.kept>0&&seen.dropped>0,JSON.stringify(seen));
});
