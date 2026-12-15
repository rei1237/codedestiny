import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
process.env.TZ='UTC';
const require=createRequire(import.meta.url),Module=require('node:module');
globalThis.__invariance={rows:new Map()};
const replacements={
  'worker/lib/models.js':`export const CmsEntry={find:()=>({limit:()=>({lean:async()=>[]})})};export const ProfileCard={findOne:filter=>({lean:async()=>({updatedAt:null,isSelf:filter.profileId==="self",birth:{year:filter.profileId==='partner'?1994:1997,month:2,day:10,hour:12,minute:0,timeUnknown:filter.profileId==='notime',calType:'solar'},gender:'F',location:filter.profileId==='noplace'?{}:{label:'서울',lat:37.5665,lng:126.978,tz:'Asia/Seoul'}})})};`,
  'worker/lib/db.js':`export const connectDb=async()=>{};export const withMongoRetry=async(e,fn)=>fn();`,
  'worker/yeongnyangi/repository.js':`
  const db=()=>globalThis.__invariance.rows;
  export const commitTarotDraw=async()=>{throw new Error('unexpected tarot draw');};export const reserveQuestionSkyFollowup=async()=>{throw new Error('unexpected')};
  export const allowedChapterAttempts=()=>3; export const holdAutoResumes=()=>false;export const userCanRetry=()=>false;export const ownerId=x=>x;
  export const createRequest=async(e,u,id,v)=>{if(!db().has(id))db().set(id,{...v,_id:id,userId:u,state:'CREATED',chapters:[],chapterAttempts:{}});return db().get(id)};
  export const readRequest=async(e,u,id)=>{if(!db().has(id))throw Object.assign(new Error('not found'),{code:'FORTUNE_NOT_FOUND'});return db().get(id)};
  export const attachPayment=async()=>{throw new Error('no payment in test')};
  export const claimChapter=async(e,u,id)=>{const row=await readRequest(e,u,id);if(row.state==='COMPLETED')return {row};const i=row.chapters.length;if((row.chapterAttempts[i]||0)>=3)return {row};row.chapterAttempts[i]=(row.chapterAttempts[i]||0)+1;row.state='GENERATING';row.leaseToken='mock-lease';return {row,token:row.leaseToken}};
  export const saveChapterDraft=async(e,u,id,t,i,d,slot='chapterDrafts')=>{const r=await readRequest(e,u,id);r.generationCheckpoint||={};r.generationCheckpoint[slot]||={};r.generationCheckpoint[slot][i]=structuredClone(d)};
  export const saveAskAnalysis=async(e,u,id,t,a)=>{(await readRequest(e,u,id)).generationCheckpoint.analysis=a};
  export const finishChapter=async(e,u,id,t,i,body,total)=>{if(globalThis.__failStoreOnce){globalThis.__failStoreOnce=false;throw new Error('mock storage interruption')}const r=await readRequest(e,u,id);r.chapters.push(structuredClone(body));r.state=r.chapters.length===total?'COMPLETED':'PAID';return r};
  export const failChapter=async(e,u,id,t,code,n,stage)=>{const r=await readRequest(e,u,id);r.state='FORTUNE_FAILED';r.lastFailure={code,stage}};`,
  'worker/yeongnyangi/queue.js':`export const enqueueConsultation=async()=>{};`,
  'worker/yeongnyangi/providers/code-destiny':`export class CodeDestinyProvider{async generate(request){return globalThis.__fusionGenerate(request)}}`,
};
const bundle=await build({stdin:{contents:"export {prepareFortune,generateNextChapter,presentFortune} from './worker/yeongnyangi/service'; export * from './worker/yeongnyangi/fortune/consultation-kinds'; export {products} from './worker/yeongnyangi/payments/catalog'; export {selectChapterFacts} from './worker/yeongnyangi/fortune/chapter-facts'; export {topicIds} from './worker/yeongnyangi/fortune/topics'; export {readingLocale} from './worker/yeongnyangi/fortune/reading-locale'; export {analyzeAsk} from './worker/yeongnyangi/fortune/ask/analysis'; export {MockChapterProvider} from './__tests__/fixtures/yeongnyangi-chapter'; export {StructuredChapterProvider,validateChapter,lifeContinuationOrdinals,LIFE_CONTINUATION_MAX_PER_ORDER} from './worker/yeongnyangi/providers/chapter'; export {deliveredCharacterCount} from './worker/yeongnyangi/chapter-delivery-contract.js'; export {deliverChapter} from './worker/yeongnyangi/providers/delivery';",resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,loader:{'.wasm':'binary'},plugins:[{name:'mock-boundaries',setup(b){b.onLoad({filter:/worker[\\/](?:lib|yeongnyangi)[\\/]/},args=>{const key=Object.keys(replacements).find(k=>args.path.replaceAll('\\','/').endsWith(k)||args.path.replaceAll('\\','/').endsWith(k+'.ts'));return key?{contents:replacements[key],loader:'ts'}:undefined;});}}]});
const loaded=new Module(path.resolve('reading-invariance-tests.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;


// Real calculators, manifests, prompt construction, validation and delivery; only I/O is replaced.
const env={GEMINIF_API_KEY:'mock-never-sent',LLM_DRY_RUN:'false'};
const ids=['fusion_saju_ziwei','fusion_sukuyo_vedic','fusion_astrology_tarot','fusion_all'];
for(const productId of ids)test(`${productId}: engine -> snapshot -> every prompt -> durable resume`,async()=>{
 globalThis.__invariance.rows=new Map();
 const row=await m.prepareFortune(env,'owner',{productId,profileId:'self',timezone:'Asia/Seoul',consultationKind:'personal'});
 const snapshot=structuredClone(row.snapshot),product=row.snapshot.product;
 assert.deepEqual(Object.keys(snapshot.analysis.contexts).sort(),[...product.systems].sort());
 for(const system of product.systems){const c=snapshot.analysis.contexts[system];assert.equal(c.domain,system);assert.ok(c.engineVersion);assert.ok(c.facts.length);assert.ok(c.facts.every(f=>f.id.startsWith(system+'.')));}
 // New preparation stores the fixed life contract; saved snapshots remain authoritative on resume.
 assert.equal(snapshot.manifest.length,productId==='fusion_all'?45:35);
 assert.equal(snapshot.manifest[0].key,'life-nature');
 assert.equal(snapshot.manifest[1].key,'life-answer');
 assert.equal(snapshot.manifest.at(-1).key,'life-priorities');
 assert.ok(snapshot.manifest.every(chapter=>chapter.editorialVersion==='life-consultation-20261130'));
 assert.equal(product.manifestVersion,'destiny-book-v6');
 assert.equal(snapshot.questionContract.followups,productId==='fusion_all'?7:5);
 assert.ok(snapshot.questionContract.readingBudget.initial[0]>40000);
 assert.ok(snapshot.manifest.every(chapter=>chapter.systems.length>0));
 assert.ok(snapshot.manifest.every(chapter=>chapter.sections.some(section=>section.id==='evidence')));
 assert.deepEqual(snapshot.manifest.at(-1).systems,product.systems);
 const seen=[],outputs=[];
 globalThis.__fusionGenerate=async request=>{
  const chapter=row.snapshot.manifest[row.chapters.length];
  const facts=request.calculatedData.facts;
  assert.deepEqual([...new Set(facts.map(f=>f.id.split('.')[0]))].sort(),[...chapter.systems].sort(),chapter.title);
  const rules=JSON.parse(request.domainRules);
  assert.equal(rules.chapter.id,chapter.id);
  assert.deepEqual(rules.chapter.systems,chapter.systems);
  // 문단 계획이 켜진 새 장(2.1g)은 프롬프트 소절 목표를 그 계획 이상으로, 하한은 목표 하한의 80%로 싣는다. manifest 는 그대로다.
  const plain=sections=>sections.map(({minimumChars,targetChars,...rest})=>rest);
  assert.deepEqual(plain(rules.sectionContract),plain(chapter.sections));
  for(const [index,section] of rules.sectionContract.entries()){
   const own=chapter.sections[index].targetChars;
   assert.ok(section.targetChars[0]>=own[0]&&section.targetChars[1]>=own[1]&&section.targetChars[0]>=rules.readingDepth.sections[section.id]*230,section.id);
   assert.equal(section.minimumChars,Math.floor(section.targetChars[0]*.8),section.id);
  }
  // Gemini refused a schema whose minItems add up to 51 and accepted 31 (reading-depth.ts).
  const minItems=(node,times=1)=>!node||typeof node!=='object'?0:Object.entries(node).reduce((sum,[key,value])=>sum+minItems(value,key==='items'&&node.minItems?times*node.minItems:times),node.type==='array'?(node.minItems||0)*times:0);
  assert.ok(minItems(request.outputSchema)<=31&&request.outputSchema.properties.blocks.items.properties.paragraphs.minItems>1,`${chapter.key}: ${minItems(request.outputSchema)}`);
  for(const system of chapter.systems){
   const selected=m.selectChapterFacts(snapshot.analysis.contexts[system],chapter);
   assert.ok(selected.length,`${chapter.title}: ${system} facts`);
   assert.ok(facts.some(f=>selected.some(s=>s.id===f.id)),`${chapter.title}: ${system} prompt`);
  }
  seen.push(chapter.id);
  const input={chapter,analysis:row.snapshot.analysis,previous:row.chapters};
  // The fixture supplies provider output. Repeat checks belong to the real delivery path below.
  const body=await new m.MockChapterProvider().generateChapter({...input,previous:[]});
  outputs.push(body);
  return {provider:'mock',model:'fixture',result:{...body,chapterId:chapter.id,complete:true}};
 };
 row.paymentId='mock-access';row.state='PAID';
 // Fail after durable draft, before final chapter commit. Resume must reuse it without a provider call.
 globalThis.__failStoreOnce=true;
 await assert.rejects(()=>m.generateNextChapter(env,'owner',row._id),/storage interruption/);
 assert.equal(row.chapters.length,0);assert.ok(row.generationCheckpoint.chapterDrafts[0]);
 await m.generateNextChapter(env,'owner',row._id);
 assert.equal(seen.length,1);assert.equal(row.chapters.length,1);
 for(let i=1;i<snapshot.manifest.length;i++)await m.generateNextChapter(env,'owner',row._id);
 assert.equal(row.state,'COMPLETED');assert.equal(new Set(seen).size,snapshot.manifest.length);assert.equal(seen.length,snapshot.manifest.length);
 assert.equal(new Set(row.chapters.map(c=>c.summary)).size,snapshot.manifest.length);
 const count=seen.length;await m.generateNextChapter(env,'owner',row._id);assert.equal(seen.length,count);
 assert.deepEqual(row.snapshot,snapshot);
 assert.deepEqual(m.presentFortune(row).chapters,row.chapters);
 assert.equal(m.presentFortune(row).recovery.nextAction,'reread');
 // Same-body and foreign/missing-system evidence cannot pass as a new chapter.
 const c=snapshot.manifest.at(-1),input={chapter:c,analysis:snapshot.analysis,previous:[]};
 const good=outputs.at(-1);
 assert.throws(()=>m.validateChapter({...good,sources:['invented.fact']},input),/INVALID_EVIDENCE/);
 assert.throws(()=>m.validateChapter(good,{...input,previous:[good]}),/DUPLICATE_CHAPTER/);
 const missing=structuredClone(good);missing.blocks.find(b=>b.id==='evidence').sources=good.sources.filter(id=>!id.startsWith(product.systems.at(-1)+'.'));
 assert.throws(()=>m.validateChapter(missing,input),/CHAPTER_EVIDENCE_INCOMPLETE/);
 // 8B: the fallback still delivers that draft. A system another block cites, or the prose names, gets its source back
 // on the evidence block; one the chapter never uses stays uncited.
 const system=product.systems.at(-1),own=ids=>(ids||[]).some(id=>id.startsWith(system+'.'));
 assert.ok(own(m.deliverChapter(missing,input).blocks.find(b=>b.id==='evidence').sources));
 const uncited=structuredClone(missing);for(const b of uncited.blocks)b.sources=b.sources.filter(id=>!id.startsWith(system+'.'));
 uncited.sources=uncited.sources.filter(id=>!id.startsWith(system+'.'));
 const unused=m.deliverChapter(uncited,input);
 assert.ok(!own(unused.sources)&&unused.blocks.every(b=>!own(b.sources)));
 const named=structuredClone(uncited);named.blocks[0].paragraphs.push(`${{ziwei:'자미두수',vedic:'베다 점성술',tarot:'타로'}[system]}로 보면 흐름이 이어져.`);
 assert.ok(own(m.deliverChapter(named,input).blocks.find(b=>b.id==='evidence').sources));
});
for(const productId of ids)test(`${productId}: ask retry keeps the original snapshot and tarot draw`,async()=>{
 globalThis.__invariance.rows=new Map();
 const body={productId,profileId:'self',timezone:'Asia/Seoul',consultationKind:'ask',question:'일과 관계에서 무엇부터 살펴볼까요?'};
 const row=await m.prepareFortune(env,'owner',body),snapshot=structuredClone(row.snapshot);
 assert.equal(row.generationCheckpoint.version,'ask-generation-v1');
 const repeated=await m.prepareFortune(env,'owner',body);
 assert.equal(repeated._id,row._id);assert.deepEqual(repeated.snapshot,snapshot);
 assert.deepEqual(repeated.snapshot.manifest[0].systems,repeated.snapshot.product.systems);
 if(snapshot.analysis.contexts.tarot){
  const cards=snapshot.analysis.contexts.tarot.facts.find(f=>f.label==='cards');
  assert.ok(cards.value.length);assert.deepEqual(repeated.snapshot.analysis.contexts.tarot.facts.find(f=>f.label==='cards'),cards);
 }
});

test('single question preparation fixes life roles for paraphrases, multiple concerns, unknown birth time and every locale',async()=>{
 const decision={version:'question-consultation-20261007',category:'money',target:'self',horizon:'current',period:'올해',situation:'일과 수입을 살펴보고 싶어요',options:'현재 역할 또는 다른 일',constraints:'생활비',confirmed:true};
 for(const locale of ['ko','en','ja','zh-CN','zh-TW','vi','hi','es','fr','de','nl','ms']){
  globalThis.__invariance.rows=new Map();
  for(const question of ['수입을 늘리려면 어떻게 할까요?','돈과 일, 관계가 함께 고민이에요. 무엇부터 정리할까요?']){
   const body={productId:'saju_mackerel',profileId:'notime',locale,question,questionDecision:decision};
   const row=await m.prepareFortune(env,'owner',body),snapshot=structuredClone(row.snapshot);
   assert.equal(snapshot.manifest.length,7);assert.equal(snapshot.manifest[0].key,'life-nature'); // D6 (2026-12-15): 7 chapters
   assert.equal(snapshot.manifest[1].key,'life-answer');assert.equal(snapshot.manifest.at(-1).key,'life-priorities');
   assert.equal(snapshot.locale,locale);assert.equal(snapshot.product.priceKRW,10000);
   assert.equal(snapshot.questionContract.followups,0);
   // A retry must use a saved historical outline too; it never upgrades that order in place.
   row.snapshot.manifest=[{...snapshot.manifest[0],id:'historical-first',editorialVersion:undefined}];
   const historical=structuredClone(row.snapshot);
   const resumed=await m.prepareFortune(env,'owner',body);assert.deepEqual(resumed.snapshot,historical);
  }
 }
});

test('server history pins only the revision after purchase identity is determined',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date('2026-12-01T00:00:00Z')});
 const input={productId:'fusion_saju_ziwei',profileId:'self',timezone:'Asia/Seoul',consultationKind:'personal'};
 const revisions=[];
 const loadLifeHistory=async(_env,params)=>{revisions.push(params);return {status:'ok',sourceHash:'owned-revision'};};
 globalThis.__invariance.rows=new Map();
 const off=await m.prepareFortune(env,'owner',input,{loadLifeHistory});
 assert.equal(revisions.length,0);
 globalThis.__invariance.rows=new Map();
 const on=await m.prepareFortune({...env,LIFE_CALIBRATION_V1:'yeongnyangi'},'owner',input,{loadLifeHistory});
 assert.deepEqual(revisions,[{uid:'owner',profileId:'self'}]);
 assert.equal(on.snapshot.lifeHistoryRevision,'owned-revision');
 assert.equal(on._id,off._id);
 assert.equal(on.fingerprint,off.fingerprint);
 assert.equal(on.amountKRW,off.amountKRW);
 assert.deepEqual(on.snapshot.analysis,off.snapshot.analysis);
 assert.deepEqual(on.snapshot.manifest,off.snapshot.manifest);
});
// 2026-12-04 live fusion_all (20261203 path): 33 of 45 chapters fell back on CHAPTER_EVIDENCE_INCOMPLETE. Chapter 0's
// evidence block cited saju, ziwei and tarot only; sukuyo, vedic and astrology were in the prompt but cited nowhere.
test('fusion_all accuracy chapters: the live evidence gap is still rejected, a cited or named system is corrected, the prompt lists each system',async()=>{
 globalThis.__invariance.rows=new Map();
 const row=await m.prepareFortune({...env,YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED:'true'},'owner',{productId:'fusion_all',profileId:'self',timezone:'Asia/Seoul',consultationKind:'personal'});
 const c=row.snapshot.manifest[0];
 assert.equal(c.accuracyVersion,'life-consultation-20261203');
 // A stored order from before both markers (2026-12-03 accuracy, 2.1g reading depth).
 const offChapter={...c};delete offChapter.accuracyVersion;delete offChapter.depthVersion;
 const input={chapter:c,analysis:row.snapshot.analysis,previous:[]},offInput={...input,chapter:offChapter};
 const good=await new m.MockChapterProvider().generateChapter(input);
 const gap=['sukuyo','vedic','astrology'],own=(ids,s)=>(ids||[]).some(id=>id.startsWith(s+'.'));
 // Live shape: the three systems appear in no block and the prose never names them. The rule is not loosened.
 const live=structuredClone(good);
 for(const b of live.blocks)b.sources=b.sources.filter(id=>!gap.some(s=>id.startsWith(s+'.')));
 live.sources=live.sources.filter(id=>!gap.some(s=>id.startsWith(s+'.')));
 for(const b of live.blocks)b.paragraphs=b.paragraphs.map(p=>p.replace(/숙요|베다|다샤|서양\s?점성/gu,'흐름'));
 assert.throws(()=>m.validateChapter(live,input),{code:'CHAPTER_EVIDENCE_INCOMPLETE'});
 assert.throws(()=>m.validateChapter(live,offInput),{code:'CHAPTER_EVIDENCE_INCOMPLETE'});
 // Cited in another block, or named in the prose: the old path rejects, the accuracy path moves the ID onto evidence.
 const cited=structuredClone(good);const ev=cited.blocks.find(b=>b.id==='evidence');
 ev.sources=ev.sources.filter(id=>!gap.some(s=>id.startsWith(s+'.')));
 if(!gap.every(s=>cited.blocks.some(b=>b.id!=='evidence'&&own(b.sources,s))))cited.blocks.find(b=>b.id!=='evidence').sources.push(...good.sources.filter(id=>gap.some(s=>id.startsWith(s+'.'))));
 assert.throws(()=>m.validateChapter(cited,offInput),{code:'CHAPTER_EVIDENCE_INCOMPLETE'});
 const fixed=m.validateChapter(cited,input),fixedEvidence=fixed.blocks.find(b=>b.id==='evidence').sources;
 assert.ok(gap.every(s=>own(fixedEvidence,s)),fixedEvidence.join(','));
 const named=structuredClone(live);named.blocks.find(b=>b.id==='evidence').paragraphs.push('숙요로 보면 거리 조절이 먼저다. 베다 점성술의 시기와 서양 점성술의 배치도 같은 쪽을 가리킨다.');
 assert.throws(()=>m.validateChapter(named,offInput),{code:'CHAPTER_EVIDENCE_INCOMPLETE'});
 assert.ok(gap.every(s=>own(m.validateChapter(named,input).blocks.find(b=>b.id==='evidence').sources,s)));
 // The prompt names every system of the chapter with its own IDs; the old path sends no such key.
 let sent;const capture=new m.StructuredChapterProvider({generate:async r=>{sent=r;return {provider:'mock',model:'fixture',result:{}};}});
 await capture.generateChapter(input).catch(()=>{});
 const rules=JSON.parse(sent.domainRules),promptIds=new Set(sent.calculatedData.facts.map(f=>f.id));
 assert.deepEqual(rules.lifeEvidenceSlots.slots.map(s=>s.system),c.systems);
 for(const slot of rules.lifeEvidenceSlots.slots){assert.equal(slot.minimum,1);assert.ok(slot.sources.length&&slot.sources.every(id=>id.startsWith(slot.system+'.')&&promptIds.has(id)),slot.system);}
 // 2.1g: a new order plans its paragraphs, so readingDepth and lengthContract carry the floor lifeDepth used to repeat.
 assert.deepEqual(Object.keys(rules).filter(key=>/^(?:lifeEvidenceSlots|lifeDepth|readingDepth)$/.test(key)),['lifeEvidenceSlots','readingDepth']);
 assert.ok(rules.lengthContract.minimum>=Math.floor(c.targetChars[0]*0.8));
 assert.deepEqual(Object.keys(rules.readingDepth.sections),c.sections.map(section=>section.id));
 assert.ok(!sent.system.includes('짧게 끝내며')&&!rules.narrativeTask.includes('짧게 끝내며'));
 await capture.generateChapter(offInput).catch(()=>{});
 const offRules=JSON.parse(sent.domainRules);
 assert.ok(!('lifeEvidenceSlots' in offRules)&&!('lifeDepth' in offRules)&&!('readingDepth' in offRules)&&sent.system.includes('짧게 끝내며'));
});

test('fusion_all accuracy chapters: a short chapter gets one continuation, a retry or re-entry never calls again, at most 10 per order, a failure keeps the chapter',async()=>{
 globalThis.__invariance.rows=new Map();
 const flagged={...env,YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED:'true'};
 const row=await m.prepareFortune(flagged,'owner',{productId:'fusion_all',profileId:'self',timezone:'Asia/Seoul',consultationKind:'personal'});
 const eligible=m.lifeContinuationOrdinals(row.snapshot.manifest);
 assert.equal(eligible.length,m.LIFE_CONTINUATION_MAX_PER_ORDER);
 assert.deepEqual(eligible.slice(0,2),[0,1]);
 const calls={chapter:[],cont:[]},added={};
 const syllables=(n,k)=>Array.from({length:30},(_,j)=>String.fromCharCode(0xac00+((n*131+k*977+j*53)%11172)).repeat(3)+'다.').join(' ');
 globalThis.__fusionGenerate=async request=>{
  const i=globalThis.__invariance.rows.get(row._id).chapters.length,chapter=row.snapshot.manifest[i];
  if(request.outputSchema?.properties?.content){
   calls.cont.push(i);
   const rules=JSON.parse(request.domainRules);
   assert.ok(rules.continuation.writtenBody.length>0&&/약 \d+자 더/.test(rules.continuation.instruction));
   assert.ok(request.maxOutputTokens>=Math.ceil((rules.continuation.instruction.match(/약 (\d+)자/)[1]*1+1500)*1.5));
   if(i===1)throw Object.assign(new Error('provider down'),{code:'FORTUNE_PROVIDER_FAILED'});
   added[i]=syllables(i,0);
   return {provider:'mock',model:'fixture',result:JSON.stringify({content:`${added[i]}\n\n${syllables(i,1)}`})};
  }
  calls.chapter.push(i);
  const body=await new m.MockChapterProvider().generateChapter({chapter,analysis:row.snapshot.analysis,previous:[]});
  for(const b of body.blocks)b.paragraphs=b.paragraphs.slice(0,1).map(p=>p.slice(0,240));
  return {provider:'mock',model:'fixture',result:{...body,chapterId:chapter.id,complete:true}};
 };
 row.paymentId='mock-access';row.state='PAID';
 // The marker is stored before the call; the storage retry reuses the continued draft without any provider call.
 globalThis.__failStoreOnce=true;
 await assert.rejects(()=>m.generateNextChapter(flagged,'owner',row._id),/storage interruption/);
 assert.ok(row.generationCheckpoint.lifeContinuations[0]);
 await m.generateNextChapter(flagged,'owner',row._id);
 assert.deepEqual(calls,{chapter:[0],cont:[0]});
 assert.ok(row.chapters[0].blocks.some(b=>b.paragraphs.includes(added[0])));
 // Re-entry without a stored draft (the queue retried before the draft was saved): the chapter is rewritten, not continued again.
 const reentry=structuredClone(row);reentry.chapters=[];reentry.state='PAID';delete reentry.generationCheckpoint.chapterDrafts;
 globalThis.__invariance.rows.set(row._id,reentry);
 await m.generateNextChapter(flagged,'owner',row._id);
 assert.deepEqual(calls,{chapter:[0,0],cont:[0]});
 for(let i=1;i<row.snapshot.manifest.length;i++)await m.generateNextChapter(flagged,'owner',row._id);
 assert.equal(reentry.state,'COMPLETED');
 assert.deepEqual(calls.cont,[0,...eligible.slice(1)]);
 // The failed continuation delivered the first draft unchanged in length.
 assert.ok(m.deliveredCharacterCount(reentry.chapters[1])<m.deliveredCharacterCount(reentry.chapters[2]));
 assert.ok(eligible.slice(2).every(i=>reentry.chapters[i].blocks.some(b=>b.paragraphs.includes(added[i]))));
});
