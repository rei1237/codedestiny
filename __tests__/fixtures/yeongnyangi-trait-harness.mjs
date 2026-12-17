// 영냥이 주문 준비 → 장별 프롬프트 → 보강까지를 실제 코드로 돌리는 시험 도구. 모델·DB·결제 호출은 없다.
import '../../scripts/lib/mock-network-guard.cjs';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';

const require=createRequire(import.meta.url),Module=require('node:module');
const state=globalThis.__traitHarness={rows:new Map()};
const replacements={
  'worker/lib/models.js':`const birth={year:1990,month:5,day:15,hour:10,minute:30,timeUnknown:false,calType:'solar'};
export const CmsEntry={find:()=>({limit:()=>({lean:async()=>[]})})};
export const ProfileCard={findOne:filter=>({lean:async()=>({updatedAt:null,birth:{...birth,...(filter.profileId==='partner'?{year:1988,month:11,day:2}:{}),timeUnknown:filter.profileId==='notime'},gender:filter.profileId==='partner'?'M':'F',location:{label:'서울',lat:37.5665,lng:126.978,tz:'Asia/Seoul'}})})};`,
  'worker/lib/db.js':`export const connectDb=async()=>{};export const withMongoRetry=async(e,fn)=>fn();`,
  'worker/yeongnyangi/repository.js':`const rows=()=>globalThis.__traitHarness.rows;
export const YeongnyangiRequest={};
export const allowedChapterAttempts=()=>3;export const holdAutoResumes=()=>false;export const userCanRetry=()=>false;export const saveChapterDraft=async()=>{};export const saveAskAnalysis=async()=>{};export const ownerId=x=>x;
export const reserveQuestionSkyFollowup=async()=>{throw new Error('unexpected followup');};export const attachPayment=async()=>{throw new Error('unexpected payment');};
export const claimChapter=async()=>{throw new Error('unexpected claim');};export const finishChapter=async()=>{};export const failChapter=async()=>{};
export const createRequest=async(e,u,id,v,o={})=>{if(!rows().has(id))rows().set(id,structuredClone({...v,_id:id,userId:u,state:o.initialState||'CREATED',chapters:[]}));return rows().get(id);};
export const readRequest=async(e,u,id)=>{const row=rows().get(id);if(!row)throw Object.assign(new Error('not found'),{code:'FORTUNE_NOT_FOUND'});return row;};
export const commitTarotDraw=async(e,u,id,{context,draw,traitReading})=>{const row=rows().get(id);row.state='CREATED';row.snapshot.analysis.contexts.tarot=context;row.snapshot.tarotDraw=draw;if(traitReading)row.snapshot.analysis.traitReading=traitReading;return row;};`,
  'worker/yeongnyangi/queue.js':`export const enqueueConsultation=async()=>{};`,
  'worker/yeongnyangi/providers/code-destiny':`export class CodeDestinyProvider{async generate(){throw new Error('UNEXPECTED_PROVIDER_CALL')}}`,
};
const entry=`export {prepareFortune,presentFortune,snapshotAnalysis,drawTarotSpread} from './worker/yeongnyangi/service';
export {products} from './worker/yeongnyangi/payments/catalog';
export {consultationKinds,consultationDomain,supportsKind} from './worker/yeongnyangi/fortune/consultation-kinds';
export {StructuredChapterProvider,validateChapter} from './worker/yeongnyangi/providers/chapter';
export {finishCounselChapter} from './worker/yeongnyangi/fortune/counsel-finish';
export {analyzeAsk} from './worker/yeongnyangi/fortune/ask/analysis';
export * from './worker/yeongnyangi/fortune/trait-reading';
export {calculateFree} from './worker/yeongnyangi/fortune/free/readings';
export {persona,honorificPersona,recognitionPersona} from './worker/yeongnyangi/prompts/persona/yeongnyangi';
export {messages} from './worker/yeongnyangi/fortune/shared/prompt';
export {settleRecognitionRequest} from './lib/fortune/consultation-counsel.mjs';
export {ENGINE_ROLLOUT_FLAGS} from './worker/lib/engine-rollout.js';
export {MockChapterProvider} from './__tests__/fixtures/yeongnyangi-chapter';`;
const bundle=await build({stdin:{contents:entry,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,logLevel:'error',loader:{'.wasm':'binary'},plugins:[{name:'mock-boundaries',setup(b){
  b.onLoad({filter:/worker[\\/](?:lib|yeongnyangi)[\\/]/},args=>{const file=args.path.replaceAll('\\','/'),key=Object.keys(replacements).find(k=>file.endsWith(k)||file.endsWith(`${k}.ts`));return key?{contents:replacements[key],loader:'ts'}:undefined;});}}]});
const loaded=new Module(path.resolve('yeongnyangi-trait-harness.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
export const m=loaded.exports;
const FLAGS={GEMINIF_API_KEY:'mock-never-sent',LLM_DRY_RUN:'false',...m.ENGINE_ROLLOUT_FLAGS};
/** 운영과 같은 스위치 값. off 면 이 기능 하나만 끈다. */
export const env={...FLAGS},offEnv={...FLAGS,TRAIT_PROFILE_V2:''};
const NOW=Date.parse('2026-12-17T03:00:00Z');
export async function order(productId,{kind='ask',topicId='work',question='이직해도 될까요?',flags=env,...extra}={}){
  state.rows=new Map();
  const Real=globalThis.Date;globalThis.Date=class extends Real{constructor(...a){super(...(a.length?a:[NOW]));}static now(){return NOW;}};
  try{return await m.prepareFortune(flags,'owner',{productId,profileId:'self',timezone:'Asia/Seoul',topicId,question,...(kind?{consultationKind:kind}:{}),...extra});}finally{globalThis.Date=Real;}
}
/** 모델이 실제로 받는 요청(v6 문장 정리까지 끝난 것). */
export async function request(row,index=0,{previous=[],analysis}={}){
  const {snapshot}=row,chapter=snapshot.manifest[index],checkpoint=row.generationCheckpoint;
  const ask=checkpoint&&index===0?{analysis:await m.analyzeAsk(snapshot.analysis.consultation,async()=>{throw new Error('mock: rules only');}),evidence:checkpoint.evidence}:undefined;
  const input={locale:'ko',chapter,analysis:analysis||m.snapshotAnalysis(snapshot),previous,repair:undefined,ask,answerVoice:snapshot.answerVoice,voiceStyle:snapshot.voiceStyle};
  let seen;
  await new m.StructuredChapterProvider({async generate(value){seen=value;throw new Error('captured');}}).generateChapter(input).catch(error=>{if(!seen)throw error;});
  return {seen,input,chapter,text:m.settleRecognitionRequest({systemPrompt:seen.system,prompt:m.messages(seen)[1].content})};
}
