import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
import {ENGINE_ROLLOUT_FLAGS} from '../../worker/lib/engine-rollout.js';
// 2-7 (2026-12-18): 판이 고정된 한국어 질문 주문만 질문 답 장에 추천 필드·계약·출력 토큰 +200 을 붙인다. 고정되지 않은 주문의 요청은 그대로다. mock 만.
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
  "export {QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';",
  "export {CHAPTER_DELIVERY_VERSION} from './worker/yeongnyangi/chapter-delivery-contract.js';",
  "export {FOLLOWUP_SUGGEST_VERSION,FOLLOWUP_SUGGEST_TOKENS} from './lib/fortune/follow-up-suggestions.mjs';",
 ].join('\n'),resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,loader:{'.wasm':'binary'},
 plugins:[{name:'mock-boundaries',setup(b){b.onLoad({filter:/worker[\\/](?:lib|yeongnyangi)[\\/]/},args=>{const p=args.path.replaceAll('\\','/');const key=Object.keys(replacements).find(k=>p.endsWith(k)||p.endsWith(k+'.ts')||p.endsWith(k.replace(/\.js$/,'.ts')));return key?{contents:replacements[key],loader:'ts'}:undefined;});}}]});
const loaded=new Module(path.resolve('followup-suggestions-request-tests.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const m=loaded.exports;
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

test('a pinned question order asks the answer chapter for optional suggestions with 200 more output tokens; nothing else moves',async t=>{
 t.mock.method(globalThis.crypto,'getRandomValues',array=>array.fill(0));
 const row=await prepare(env,'saju_salmon','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요');
 assert.equal(row.snapshot.followUpSuggest,m.FOLLOWUP_SUGGEST_VERSION);
 const {YEONGNYANGI_FOLLOWUP_SUGGESTIONS_V1:_off,...rest}=env;
 assert.equal('followUpSuggest' in (await prepare(rest,'saju_salmon','ask','앞으로 5년 일의 흐름과 이직 시기가 궁금해요')).snapshot,false,'switch off: not pinned');
 let asked=0;
 for(const chapter of row.snapshot.manifest){
  const base=chapterInput(row,chapter),plain=await capture(base),pinned=await capture({...base,followUpSuggest:row.snapshot.followUpSuggest});
  const rules=JSON.parse(pinned.domainRules);
  if(!pinned.outputSchema.properties.followUpSuggestions){assert.equal(JSON.stringify(pinned),JSON.stringify(plain),chapter.id);continue;}
  asked++;
  assert.ok(!pinned.outputSchema.required.includes('followUpSuggestions'),'optional field');
  assert.match(rules.followUpSuggestContract,/0~3개/);
  assert.equal(pinned.maxOutputTokens,plain.maxOutputTokens+m.FOLLOWUP_SUGGEST_TOKENS);
  const {followUpSuggestions:_field,...properties}=pinned.outputSchema.properties;
  const {followUpSuggestContract:_contract,...restRules}=rules;
  assert.equal(JSON.stringify(properties),JSON.stringify(plain.outputSchema.properties));
  assert.equal(JSON.stringify(restRules),JSON.stringify(JSON.parse(plain.domainRules)));
 }
 assert.equal(asked,1,'only the question chapter');
});
