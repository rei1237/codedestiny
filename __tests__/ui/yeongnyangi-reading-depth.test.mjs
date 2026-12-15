import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
// 2026-12-15 consultation-voice 2.1g: a new Korean book tells the model how many paragraphs each section needs. The request is
// captured before any provider call; no model is called.
const Module=createRequire(import.meta.url)('node:module');
const bundle=await build({stdin:{contents:`export * from './worker/yeongnyangi/fortune/reading-depth';export {lifeConsultationManifest} from './worker/yeongnyangi/fortune/life-consultation';export {products} from './worker/yeongnyangi/payments/catalog';export {questionManifest,QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';export {withPracticePlan,practicePlanSchema} from './worker/yeongnyangi/fortune/practice-plan';export {StructuredChapterProvider} from './worker/yeongnyangi/providers/chapter';export {CodeDestinyProvider,withoutParagraphFloor} from './worker/yeongnyangi/providers/code-destiny';export {tokensRequiredForChars} from './worker/lib/llm-budget.js';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'});
const loaded=new Module(path.resolve('reading-depth-test.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;
const decision={version:m.QUESTION_POLICY_VERSION,category:'money',target:'self',horizon:'current',situation:'수입을 늘리고 싶어요',options:'현재 일 또는 부업',period:'올해',constraints:'시간이 부족해요',confirmed:true};
const rowsOf=id=>{const product=m.products.find(p=>p.id===id);return m.withPracticePlan(m.lifeConsultationManifest(product,m.questionManifest(product.domain,product.fishId,decision),{decision}));};
const label={saju:'dayMaster',ziwei:'palaces',vedic:'ascendant',astrology:'ascendant',sukuyo:'personA'};
const analysisOf=domain=>({contexts:{[domain]:{domain,engineVersion:'fixture',calculatedAt:'2026-12-15',limitations:[],facts:[{id:`${domain}.${label[domain]}`,label:label[domain],value:'fixture'}]}},signals:[],themes:[]});
async function capture(chapter,domain,previous=[]){
 let sent;
 await new m.StructuredChapterProvider({generate:async request=>{sent=request;throw new Error('captured');}}).generateChapter({locale:'ko',chapter,analysis:analysisOf(domain),previous}).catch(error=>{if(error.message!=='captured')throw error;});
 return {...sent,rules:JSON.parse(sent.domainRules)};
}
const minItems=schema=>{let sum=0;const walk=(node,times)=>{if(!node||typeof node!=='object')return;const own=node.type==='array'&&node.minItems?node.minItems:0;sum+=own*times;for(const [key,value] of Object.entries(node))walk(value,key==='items'&&own?times*own:times);};walk(schema,1);return sum;};

test('the marker never changes the chapter plan, and its paragraph count follows each section target',()=>{
 const rows=rowsOf('saju_salmon'),before=JSON.stringify(rows),marked=m.withReadingDepth(rows);
 assert.equal(JSON.stringify(rows),before);
 assert.ok(marked.every(row=>row.depthVersion===m.READING_DEPTH_VERSION));
 assert.deepEqual(marked.map(({depthVersion:_marker,...row})=>row),rows);assert.deepEqual(m.withReadingDepth(marked),marked);
 assert.deepEqual(m.withReadingDepth([{key:'old',version:'destiny-book-v3',sections:[{id:'a'}]},{key:'flat',version:'destiny-book-v6'}]).filter(row=>row.depthVersion),[]);
 for(const row of marked)for(const [index,plan] of m.depthSections(row).entries()){
  const target=row.sections[index].targetChars;
  assert.equal(plan.id,row.sections[index].id);
  assert.ok(plan.paragraphs===6||plan.paragraphs*m.DEPTH_PARAGRAPH_CHARS[1]>=target[0],`${row.key}/${plan.id}`);
 }
 assert.deepEqual(m.depthSections(rows[0]),[]);
});
test('every planned request keeps the provider schema small and leaves output room for all of its paragraphs',async()=>{
 for(const domain of Object.keys(label))for(const fish of ['mackerel','salmon','flounder','tuna']){
  for(const chapter of m.withReadingDepth(rowsOf(`${domain}_${fish}`))){
   const name=`${domain}_${fish}/${chapter.key}`,{outputSchema,maxOutputTokens,rules}=await capture(chapter,domain);
   const plan=m.depthSections(chapter),count=plan.reduce((sum,row)=>sum+row.paragraphs,0);
   assert.ok(minItems(outputSchema)<=31,`${name}: ${minItems(outputSchema)}`);
   // A count is the only bound: no maxItems and no string length (the neo book was refused for those).
   assert.deepEqual(outputSchema.properties.blocks.items.properties.paragraphs,{type:'array',minItems:m.depthMinParagraphs(chapter,0),items:{type:'string'}},name);
   if(plan.length<=4)assert.ok(m.depthMinParagraphs(chapter,0)>1,`${name}: one paragraph per section is the old request`);
   // All paragraphs at their upper length plus the headings and the summary; code-destiny.ts adds the thinking budget on top.
   assert.ok(maxOutputTokens>=Math.min(24576,m.tokensRequiredForChars(count*m.DEPTH_PARAGRAPH_CHARS[1]+600)),`${name}: ${maxOutputTokens}`);
   assert.ok(maxOutputTokens<=24576,name);
   assert.deepEqual(rules.readingDepth.sections,Object.fromEntries(plan.map(row=>[row.id,row.paragraphs])),name);
   assert.match(rules.readingDepth.help,/이렇게 하면 도움이 된다/);
   // The numbers beside the plan agree with it, and the prompt floor stays at 80% of the target (principle 17).
   assert.ok(rules.lengthContract.target[0]>=Math.max(chapter.targetChars[0],count*m.DEPTH_PARAGRAPH_CHARS[0]),name);
   assert.ok(rules.lengthContract.minimum<=Math.ceil(rules.lengthContract.target[0]*.8),name);
   // Nothing left in the request tells a planned chapter to stop early or to merge its paragraphs.
   assert.doesNotMatch(JSON.stringify(rules),/짧게 끝내며|문단은 합친다|적으면 합친다/,name);
  }
 }
});
test('a chapter that plans more paragraphs than the schema can ask for lowers the floor, not the plan',async()=>{
 const closing=m.withReadingDepth(rowsOf('saju_mackerel')).find(row=>row.practiceVersion);
 const long={...closing,sections:[...closing.sections,{...closing.sections[0],id:'review'}].map(section=>({...section,targetChars:[1400,1800]}))};
 const {outputSchema,rules}=await capture(long,'saju');
 assert.deepEqual(Object.values(rules.readingDepth.sections),[6,6,6,6]);
 assert.ok(outputSchema.properties.practice);assert.ok(minItems(outputSchema)<=31,String(minItems(outputSchema)));
 assert.equal(outputSchema.properties.blocks.items.properties.paragraphs.minItems,4);
});
test('a stored chapter without the marker keeps its request',async()=>{
 for(const chapter of rowsOf('saju_mackerel')){
  const {rules,outputSchema,promptVersion}=await capture(chapter,'saju');
  assert.ok(!('readingDepth' in rules)&&!('timingVoice' in rules)&&!('astrologyAspectContract' in rules));
  assert.ok(rules.depth&&rules.expertSubchapterContract&&rules.conciseReading.explanation);
  assert.equal(outputSchema.properties.blocks.items.properties.paragraphs.minItems,1);
  const planned=await capture(m.withReadingDepth([chapter])[0],'saju');
  assert.notEqual(planned.promptVersion,promptVersion);assert.ok(planned.promptVersion.startsWith(promptVersion),'the version says which request was sent');
 }
});
test('later chapters are told which actions and spoken lines are used up',async()=>{
 const [first,second]=m.withReadingDepth(rowsOf('saju_mackerel'));
 const previous=[{summary:'',topics:[],highlights:[],example:'',blocks:[{id:first.sections.at(-1).id,title:'행동',sources:[],paragraphs:["이럴 때는 이렇게 하면 도움이 돼. 회의 전에 순서를 세 줄로 적어 봐. '이 부분은 어디까지 진행되었을까요?' 하고 물어봐."]}]}];
 const {used}=(await capture(second,'saju',previous)).rules.readingDepth;
 assert.deepEqual(used.actions,['회의 전에 순서를 세 줄로 적어 봐.']);assert.deepEqual(used.quotes,['이 부분은 어디까지 진행되었을까요?']);
 assert.equal((await capture(first,'saju')).rules.readingDepth.used,undefined);
});
test('a schema 400 loses the paragraph floor first and the practice plan second, never the chapter',async()=>{
 const paragraphs=minimum=>({blocks:{type:'array',minItems:3,items:{type:'object',properties:{paragraphs:{type:'array',minItems:minimum,items:{type:'string'}}}}}});
 const schema={type:'object',required:['summary','practice'],properties:{summary:{type:'string'},...paragraphs(4),practice:m.practicePlanSchema(['saju'])}};
 const request={system:'계산 근거만 사용한다.',domainRules:'{}',calculatedData:{},sectionTitles:[],userData:{},userQuestion:'',locale:'ko',maxOutputTokens:8192,outputSchema:schema};
 const original=globalThis.fetch,sent=[];let accept=()=>false;
 globalThis.fetch=async(url,init)=>{
  if(String(url).includes(':countTokens'))return Response.json({totalTokens:500});
  const value=JSON.parse(init.body).generationConfig.responseSchema;sent.push(value);
  return accept(value)?Response.json({candidates:[{content:{parts:[{text:'{"summary":"준비 조건을 확인해."}'}]},finishReason:'STOP'}]}):Response.json({error:{code:400,message:'too many states',status:'INVALID_ARGUMENT'}},{status:400});
 };
 const floor=value=>value.properties.blocks.items.properties.paragraphs.minItems;
 try{
  const provider=()=>new m.CodeDestinyProvider({GEMINIF_API_KEY:'mock-only',LLM_DRY_RUN:'false'},{},{},240000);
  accept=value=>floor(value)===1;
  assert.match(JSON.stringify(await provider().generate(request)),/준비 조건을 확인해/);
  assert.deepEqual(sent.map(value=>[floor(value),Boolean(value.properties.practice)]),[[4,true],[1,true]],'the plan survives the first lighter schema');
  sent.length=0;accept=value=>!value.properties.practice;
  await provider().generate(request);
  assert.deepEqual(sent.map(value=>[floor(value),Boolean(value.properties.practice)]),[[4,true],[1,true],[1,false]]);
 }finally{globalThis.fetch=original;}
 assert.equal(m.withoutParagraphFloor({properties:paragraphs(1)}),null);
});
