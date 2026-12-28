import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {ENGINE_ROLLOUT_FLAGS} from '../../worker/lib/engine-rollout.js';
// 한 질문 상담(2026-12-23): 판매가 꺼져 있으면 주문을 만들지 않고, 열린 등급은 결제한 장 수와 이어 묻기 횟수를 주문에 고정한다. mock 만.
process.env.TZ='UTC';
const require=createRequire(import.meta.url),Module=require('node:module');
globalThis.__invariance={rows:new Map()};
const replacements={
  'worker/lib/models.js':`export const CmsEntry={find:()=>({limit:()=>({lean:async()=>[]})})};export const ProfileCard={findOne:()=>({lean:async()=>({updatedAt:null,birth:{year:1997,month:2,day:10,hour:14,minute:30,timeUnknown:false,calType:'solar'},gender:'F',location:{label:'서울',lat:37.5665,lng:126.978,tz:'Asia/Seoul'}})})};`,
  'worker/lib/db.js':`export const connectDb=async()=>{};export const withMongoRetry=async(e,fn)=>fn();`,
  'worker/yeongnyangi/repository.js':`
  const db=()=>globalThis.__invariance.rows;
  export const commitTarotDraw=async(e,u,id,{context,draw,traitReading})=>{const r=db().get(id);if(r.snapshot.tarotDraw)return r;r.state='CREATED';r.snapshot.analysis.contexts.tarot=context;r.snapshot.tarotDraw=draw;if(traitReading)r.snapshot.analysis.traitReading=traitReading;return r;};
  export const reserveQuestionSkyFollowup=async()=>{throw new Error('unexpected')};
  export const allowedChapterAttempts=()=>3;export const holdAutoResumes=()=>false;export const userCanRetry=()=>false;export const ownerId=x=>x;
  export const createRequest=async(e,u,id,v,o={})=>{if(!db().has(id))db().set(id,{...v,_id:id,userId:u,state:o.initialState||'CREATED',chapters:[],chapterAttempts:{}});return db().get(id)};
  export const readRequest=async(e,u,id)=>{if(!db().has(id))throw Object.assign(new Error('not found'),{code:'FORTUNE_NOT_FOUND'});return db().get(id)};
  export const attachPayment=async()=>{throw new Error('no payment in test')};
  export const claimChapter=0,saveChapterDraft=0,saveAskAnalysis=0,finishChapter=0,failChapter=0;`,
  'worker/yeongnyangi/queue.js':`export const enqueueConsultation=async()=>{};`,
  'worker/yeongnyangi/providers/code-destiny':`export class CodeDestinyProvider{async generate(){throw new Error('no provider in test')}}`,
};

// 2026-12-28 신규 판매를 닫았다. load(false)는 출시 등록소 그대로이고, load(true)는 판매 당시 주문을 다시 만들 때만 세 줄을 메모리에서 연다.
async function load(open){
 const bundle=await build({stdin:{contents:[
  "export {prepareFortune,drawTarotSpread,snapshotAnalysis} from './worker/yeongnyangi/service';",
  "export {StructuredChapterProvider} from './worker/yeongnyangi/providers/chapter';",
  "export {TRAIT_ANSWER_VOICE,TAROT_STANCE_VERSION} from './worker/yeongnyangi/fortune/trait-reading';",
  "export {QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';",
  "export {ONE_QUESTION_PLANS,ONE_QUESTION_VERSION} from './worker/yeongnyangi/fortune/ask/one-question';",
  "export {conversationView,reserveConversation,finishConversation} from './worker/yeongnyangi/fortune/ask/conversation';",
  "export {oneQuestionProducts,resolveStoredProduct} from './worker/yeongnyangi/payments/catalog';",
 ].join('\n'),resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,loader:{'.wasm':'binary'},
 plugins:[{name:'mock-boundaries',setup(b){b.onLoad({filter:/worker[\\/](?:lib|yeongnyangi)[\\/]/},args=>{const p=args.path.replaceAll('\\','/');
  if(open&&p.endsWith('worker/lib/paid-feature-registry.js')){const text=readFileSync(args.path,'utf8'),opened=text.replaceAll(/("yeongnyangi-one-question-\w+": \{ )saleEnabled: false, /g,'$1saleEnabled: true, ');assert.notEqual(opened,text);return {contents:opened,loader:'js'};}
  const key=Object.keys(replacements).find(k=>p.endsWith(k)||p.endsWith(k+'.ts')||p.endsWith(k.replace(/\.js$/,'.ts')));return key?{contents:replacements[key],loader:'ts'}:undefined;});}}]});
 const loaded=new Module(path.resolve(`one-question-order-${open?'open':'closed'}-tests.cjs`));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
 return loaded.exports;
}
const env={...ENGINE_ROLLOUT_FLAGS,GEMINIF_API_KEY:'mock-never-sent',LLM_DRY_RUN:'false'};
const QUESTION='그 사람에게 먼저 연락해도 될지 궁금해요';
const order=(m,productId,extra={})=>({productId,profileId:'self',timezone:'Asia/Seoul',locale:'ko',topicId:'general',consultationKind:'ask',question:QUESTION,
 questionDecision:{version:m.QUESTION_POLICY_VERSION,category:'love',target:'self',horizon:'current',situation:'연락을 망설이고 있어요',options:'',period:'',constraints:'',confirmed:true},...extra});
async function prepare(m,productId,extra){globalThis.__invariance.rows=new Map();
 let row=await m.prepareFortune(env,'owner',order(m,productId,extra));
 if(row.state==='AWAITING_DRAW')row=await m.drawTarotSpread(env,'owner',row._id,{auto:true});
 return row;}

test('출시 등록소에서 영냥이 한 질문 세 등급은 새 주문을 만들지 않고 상품 목록도 비어 있다',async()=>{
 const m=await load(false);
 assert.deepEqual(m.oneQuestionProducts(),[]);
 for(const plan of Object.keys(m.ONE_QUESTION_PLANS)){
  await assert.rejects(prepare(m,`oneq_saju_${plan}`),error=>error.code==='PRODUCT_SALE_DISABLED'&&error.status===409);
  assert.equal(globalThis.__invariance.rows.size,0);
 }
 // 판매 상태와 무관하게 저장된 주문의 상품은 계속 풀린다.
 assert.equal(m.resolveStoredProduct('oneq_saju_deep').priceKRW,10000);
 await assert.rejects(prepare(m,'oneq_saju_premium'),error=>error.code==='PRODUCT_NOT_FOUND');
 await assert.rejects(prepare(m,'oneq_saju_core_x'),error=>error.code==='PRODUCT_NOT_FOUND');
});

test('판매 당시 산 18개 한 질문 상품의 가격·장 수·이어 묻기와 첫 장의 성향 근거를 검증한다',async t=>{
 t.mock.method(globalThis.crypto,'getRandomValues',array=>array.fill(0));
 const m=await load(true);
 assert.equal(m.oneQuestionProducts().length,18);
 for(const domain of ['saju','ziwei','sukuyo','vedic','astrology','tarot'])for(const [plan,spec] of Object.entries(m.ONE_QUESTION_PLANS)){
  const row=await prepare(m,`oneq_${domain}_${plan}`,domain==='tarot'?{tarotSpreadId:'yn_contact_first'}:{});
  assert.equal(row.productId,`oneq_${domain}_${plan}`);
  assert.equal(row.featureKey,`yeongnyangi-one-question-${plan}`);
  assert.equal(row.amountKRW,spec.priceKRW);
  assert.equal(row.snapshot.manifest.length,spec.chapters,`${domain} ${plan}`);
  assert.equal(row.snapshot.questionContract.followups,spec.followups);
  // 모델 호출 직전까지만 실행해 주문에 저장된 체계별 근거가 실제 첫 장 요청까지 도달하는지 검사한다.
  const {analysis,manifest,answerVoice}=row.snapshot,traits=analysis.traitReading;
  assert.equal(answerVoice,m.TRAIT_ANSWER_VOICE,row.productId);
  assert.deepEqual(traits.systems,[domain]);
  assert.ok(!traits.pending&&traits.head.length,row.productId);
  assert.equal(traits.stance,domain==='tarot'?m.TAROT_STANCE_VERSION:undefined);
  let captured;
  const provider=new m.StructuredChapterProvider({async generate(request){captured=request;throw new Error('captured');}});
  await assert.rejects(provider.generateChapter({locale:'ko',chapter:manifest[0],analysis:m.snapshotAnalysis(row.snapshot),previous:[],answerVoice}),/captured/);
  const rules=JSON.parse(captured.domainRules);
  assert.ok(rules.innateTraits?.lines?.length,row.productId);
  assert.ok(rules.innateTraits?.forThisQuestion?.length,row.productId);
  const completed={...row,state:'COMPLETED',paymentId:'paid'};
  let conversation;
  for(let i=0;i<spec.followups;i++){
   const pending=m.reserveConversation(conversation,spec.followups,'id-'+i,'이어 묻기 '+i,100,'token');
   conversation=m.finishConversation(pending,'token',{kind:'answer',text:'답변'},spec.followups);
   assert.equal(m.reserveConversation(conversation,spec.followups,'id-'+i,'이어 묻기 '+i,110,'token'),conversation);
  }
  const view=m.conversationView({...completed,generationCheckpoint:{conversation}});
  assert.equal(view.closed,true);
  assert.equal(view.remaining,0);
  assert.throws(()=>m.reserveConversation(conversation,spec.followups,'excess','추가 질문',120,'token'),error=>error.code==='QUESTION_CONVERSATION_CLOSED');
  assert.deepEqual(row.snapshot.questionContract.oneQuestion,{version:m.ONE_QUESTION_VERSION,plan,chapters:spec.chapters});
  assert.equal(row.snapshot.manifest.some(chapter=>String(chapter.id).startsWith('life-')),false,'인생 상담 구성으로 바뀌지 않는다');
 }
});

test('질문 판정이 없는 주문과 기존 고등어 주문은 그대로다',async t=>{
 t.mock.method(globalThis.crypto,'getRandomValues',array=>array.fill(0));
 const m=await load(true);
 await assert.rejects(prepare(m,'oneq_saju_core',{questionDecision:undefined}),error=>error.code==='QUESTION_PRODUCT_MISMATCH');
 for(const question of [42,'   ',null])await assert.rejects(prepare(m,'oneq_saju_core',{question}),error=>error.code==='QUESTION_REQUIRED');
 await assert.rejects(prepare(m,'oneq_saju_core',{question:'가'.repeat(1001)}),error=>error.code==='INVALID_QUESTION');
 const row=await prepare(m,'saju_mackerel');
 assert.equal(row.snapshot.questionContract.followups,0);
 assert.equal('oneQuestion' in row.snapshot.questionContract,false);
 assert.ok(row.snapshot.analysis.traitReading);
 for(const flags of [{TRAIT_PROFILE_V2:'yeongnyangi-ziwei-mackerel'},{CONSULTATION_ANSWER_VOICE_V1:''}]){
  globalThis.__invariance.rows=new Map();
  const disabled=await m.prepareFortune({...env,...flags},'owner',order(m,'oneq_saju_core'));
  assert.equal(disabled.snapshot.analysis.traitReading,undefined);
 }
});

test('판매 중지 후 같은 시도는 기존 상담을 열고 새 시도는 받지 않는다',async()=>{
 const open=await load(true),closed=await load(false);
 const body=order(open,'oneq_saju_deep',{consultationAttemptId:'11111111-1111-4111-8111-111111111111'});
 globalThis.__invariance.rows=new Map();
 const row=await open.prepareFortune(env,'owner',body);
 row.state='COMPLETED';row.paymentId='paid';
 assert.equal(await closed.prepareFortune({},'owner',body),row);
 await assert.rejects(closed.prepareFortune(env,'owner',{...body,consultationAttemptId:'22222222-2222-4222-8222-222222222222'}),error=>error.code==='PRODUCT_SALE_DISABLED');
 assert.equal(globalThis.__invariance.rows.size,1);
});
