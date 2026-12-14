import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
// 2026-12-15 consultation-voice 2.1b: the closing chapter of a new Korean 영냥이 book writes a practice plan as data.
const Module=createRequire(import.meta.url)('node:module');
const bundle=await build({stdin:{contents:`export * from './worker/yeongnyangi/fortune/practice-plan';export {lifeConsultationManifest} from './worker/yeongnyangi/fortune/life-consultation';export {products} from './worker/yeongnyangi/payments/catalog';export {questionManifest,QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';export {StructuredChapterProvider} from './worker/yeongnyangi/providers/chapter';export {deliverChapter} from './worker/yeongnyangi/providers/delivery';export {CHAPTER_DELIVERY_VERSION} from './worker/yeongnyangi/chapter-delivery-contract';export {CodeDestinyProvider,schemaRejected,withoutPracticeSchema} from './worker/yeongnyangi/providers/code-destiny';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false});
const loaded=new Module(path.resolve('practice-plan-test.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;
const decision={version:m.QUESTION_POLICY_VERSION,category:'money',target:'self',horizon:'current',situation:'수입을 늘리고 싶어요',options:'현재 일 또는 부업',period:'올해',constraints:'시간이 부족해요',confirmed:true};
const product=m.products.find(p=>p.id==='saju_mackerel');
const lifeRows=()=>m.lifeConsultationManifest(product,m.questionManifest(product.domain,product.fishId,decision),{decision});
const context={domain:'saju',engineVersion:'fixture',calculatedAt:'2026-12-15',limitations:[],facts:[{id:'saju.dayMaster',label:'dayMaster',value:'甲'}]};
const analysis={contexts:{saju:context},signals:[],themes:[]};

test('only the closing chapter of a new manifest carries the marker, and a stored manifest is never rewritten',()=>{
 const rows=lifeRows(),before=JSON.stringify(rows),marked=m.withPracticePlan(rows);
 assert.equal(JSON.stringify(rows),before);
 assert.deepEqual(marked.flatMap(r=>r.practiceVersion?[r.key]:[]),['life-priorities']);
 assert.deepEqual(m.withPracticePlan(marked),marked);
 const v6=[{key:'nature'},{key:'action'},{key:'closing'}];
 assert.equal(m.practiceChapterIndex(v6),1);assert.equal(m.practiceChapterIndex([{key:'a'},{key:'b'}]),1);
 assert.deepEqual(m.withPracticePlan([]),[]);
});
test('the provider schema stays small: no maxItems or string bounds, a few minItems, cards alone get only the table',()=>{
 const full=JSON.stringify(m.practicePlanSchema(['saju','ziwei'])),cards=m.practicePlanSchema(['tarot']);
 assert.doesNotMatch(full,/maxItems|minLength|maxLength|enum/);
 assert.ok((full.match(/"minItems":(\d+)/g)||[]).reduce((sum,hit)=>sum+Number(hit.split(':')[1]),0)<=4);
 assert.deepEqual(Object.keys(cards.properties),['actionPlan']);
 assert.match(m.practicePlanContract(['saju']),/strengths/);assert.doesNotMatch(m.practicePlanContract(['tarot']),/strengths/);
});
test('the marked chapter alone asks for the plan, and its cells are corrected instead of rejected',async()=>{
 const rows=m.withPracticePlan(lifeRows()),at=rows.findIndex(r=>r.practiceVersion);
 const practice={strengths:[{label:'꾸준히 지키는 힘',score:142,note:'정한 일을 끝까지 가져가요. 다만 이것은 정해진 미래가 아니에요.'}],
  improvements:[{label:'속도 조절',score:'38',help:'하루 일정에 쉬는 칸을 하나 넣어 봐요.'}],
  actionPlan:[{period:'이번 주',action:'수입 목록을 한 장에 적어 봐요.',why:'갑목 일간의 곧은 흐름이 정리에서 힘을 내요.'},{period:'',action:'시기 없는 줄',why:''},{period:'이번 달',action:'부업 후보 하나를 시험해 봐요.',why:''}]};
 for(const [index,expectPlan] of [[at,true],[0,false]]){
  const chapter=rows[index];let sent;
  const body={chapterId:chapter.id,title:chapter.title,summary:'확인할 선택을 정리해 봐요.',analysis:[],example:'',advice:'',persona:'',highlights:[],topics:[],sources:['saju.dayMaster'],
   blocks:chapter.sections.map(s=>({id:s.id,title:s.title,paragraphs:['지금 맡은 일의 범위를 확인해 봐요.'],sources:['saju.dayMaster']})),practice};
  const provider=new m.StructuredChapterProvider({generate:async value=>{sent=value;return {result:body,provider:'mock',model:'fixture'};}});
  const input={deliveryContract:m.CHAPTER_DELIVERY_VERSION,chapter,analysis,previous:[]};
  const result=m.deliverChapter(await provider.generateChapter(input),input);
  assert.equal(Boolean(sent.outputSchema.properties.practice),expectPlan);assert.equal(sent.outputSchema.required.includes('practice'),expectPlan);
  assert.equal('practicePlan' in JSON.parse(sent.domainRules),expectPlan);
  if(!expectPlan){assert.equal('practice' in result,false);continue;}
  assert.deepEqual(result.practice,{
   strengths:[{label:'꾸준히 지키는 힘',score:100,note:'정한 일을 끝까지 가져가요.'}],
   improvements:[{label:'속도 조절',score:38,help:'하루 일정에 쉬는 칸을 하나 넣어 봐요.'}],
   actionPlan:[{period:'이번 주',action:'수입 목록을 한 장에 적어 봐요.',why:'갑목 일간의 곧은 흐름이 정리에서 힘을 내요.'},{period:'이번 달',action:'부업 후보 하나를 시험해 봐요.',why:''}]});
 }
 assert.deepEqual(m.correctPracticePlan({actionPlan:[{period:'이번 주',action:'',why:''}]}).data,null);
});
test('a schema 400 sends the same chapter once more without the plan; other refusals are unchanged',async()=>{
 const request={system:'계산 근거만 사용한다.',domainRules:'{}',calculatedData:{},sectionTitles:[],userData:{},userQuestion:'',locale:'ko',maxOutputTokens:8192,
  outputSchema:{type:'object',required:['summary','practice'],properties:{summary:{type:'string'},practice:m.practicePlanSchema(['saju'])}}};
 const plain={...request,outputSchema:{type:'object',required:['summary'],properties:{summary:{type:'string'}}}};
 const original=globalThis.fetch,schemas=[];let refuseAll=false;
 globalThis.fetch=async(url,init)=>{
  if(String(url).includes(':countTokens'))return Response.json({totalTokens:500});
  const schema=JSON.parse(init.body).generationConfig.responseSchema;schemas.push(schema);
  return refuseAll||schema.properties.practice?Response.json({error:{code:400,message:'too many states',status:'INVALID_ARGUMENT'}},{status:400})
   :Response.json({candidates:[{content:{parts:[{text:'{"summary":"준비 조건을 확인해요."}'}]},finishReason:'STOP'}]});
 };
 const provider=()=>new m.CodeDestinyProvider({GEMINIF_API_KEY:'mock-only',LLM_DRY_RUN:'false'},{},{},240000);
 try{
  const response=await provider().generate(request);
  assert.equal(schemas.length,2);assert.ok(schemas[0].properties.practice);assert.equal(schemas[1].properties.practice,undefined);
  assert.deepEqual(schemas[1].required,['summary']);assert.match(JSON.stringify(response),/준비 조건을 확인해요/);
  refuseAll=true;schemas.length=0;
  await assert.rejects(provider().generate(plain),e=>e.code==='FORTUNE_PROVIDER_FAILED');assert.equal(schemas.length,1);
  schemas.length=0;
  await assert.rejects(provider().generate(request),e=>e.code==='FORTUNE_PROVIDER_FAILED');assert.equal(schemas.length,2);
 }finally{globalThis.fetch=original;}
 assert.equal(m.schemaRejected({ok:false,providerCode:'GEMINI_INVALID_REQUEST'}),true);assert.equal(m.schemaRejected({ok:false,status:400}),true);
 assert.equal(m.schemaRejected({ok:false,providerCode:'GEMINI_RATE_LIMITED',status:429}),false);assert.equal(m.schemaRejected({ok:true,status:200}),false);
 assert.equal(m.withoutPracticeSchema(plain.outputSchema),null);
});
