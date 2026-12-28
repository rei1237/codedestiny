import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {loadTsModule} from '../../scripts/lib/load-ts-module.mjs';
import {FEATURE_KEY_PRICE_TABLE} from '../../worker/lib/paid-feature-registry.js';
import {resolveProduct} from '../../worker/payments/catalog.js';
import {ENGINE_ROLLOUT_FLAGS} from '../../worker/lib/engine-rollout.js';
import {ONE_QUESTION_HREF,oneQuestionHref} from '../../lib/marketing/one-question-entry.mjs';
import {CHAT_FEATURE_KEYS,CHAT_ONE_QUESTION_KEYS,CHAT_ONE_QUESTION_PATH,CHAT_ONE_QUESTION_PLANS,CHAT_QUESTION_FISH,chatOneQuestionFeatureKey,isChatOneQuestionKey} from '../../lib/fortune/chat-products.js';
// 연이의 한 질문 상담(2026-12-27): 연이 상담실로만 주문하고, 영냥이 한 질문과 같은 가격·장 수·이어 묻기를 주문에 고정한다. mock 만.
process.env.TZ='UTC';
const require=createRequire(import.meta.url),Module=require('node:module');
globalThis.__yeoniOrders={rows:new Map()};
const replacements={
  'worker/lib/models.js':`export const CmsEntry={find:()=>({limit:()=>({lean:async()=>[]})})};export const ProfileCard={findOne:()=>({lean:async()=>({updatedAt:null,birth:{year:1997,month:2,day:10,hour:14,minute:30,timeUnknown:false,calType:'solar'},gender:'F',location:{label:'서울',lat:37.5665,lng:126.978,tz:'Asia/Seoul'}})})};`,
  'worker/lib/db.js':`export const connectDb=async()=>{};export const withMongoRetry=async(e,fn)=>fn();`,
  'worker/yeongnyangi/repository.js':`
  const db=()=>globalThis.__yeoniOrders.rows;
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
// 판매 상태는 등록소 원문의 세 줄만 메모리에서 바꿔 모의한다. 출시 상태가 열림이든 닫힘이든 두 시나리오를 모두 돌린다.
const SALE_LINES=/("fortune-chat-one-question-\w+": \{ )saleEnabled: (?:true|false), /g;
async function load(open){
 const bundle=await build({stdin:{contents:[
  "export {prepareFortune,drawTarotSpread} from './worker/yeongnyangi/service';",
  "export {QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';",
  "export {ONE_QUESTION_FOLLOWUP_TARGET,ONE_QUESTION_PLANS,ONE_QUESTION_PLAN_IDS,ONE_QUESTION_VERSION} from './worker/yeongnyangi/fortune/ask/one-question';",
  "export {conversationView,reserveConversation,finishConversation} from './worker/yeongnyangi/fortune/ask/conversation';",
  "export {yeoniQuestionProducts,oneQuestionProducts,resolveStoredProduct,getOrderProduct} from './worker/yeongnyangi/payments/catalog';",
  "export {getPaidFeaturePaymentPolicy} from './worker/lib/paid-feature-registry';",
 ].join('\n'),resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,loader:{'.wasm':'binary'},
 plugins:[{name:'mock-boundaries',setup(b){b.onLoad({filter:/worker[\\/](?:lib|yeongnyangi)[\\/]/},args=>{const p=args.path.replaceAll('\\','/');
  if(p.endsWith('worker/lib/paid-feature-registry.js')){const text=readFileSync(args.path,'utf8');assert.equal(text.match(SALE_LINES)?.length,3);return {contents:text.replaceAll(SALE_LINES,`$1saleEnabled: ${open}, `),loader:'js'};}
  const key=Object.keys(replacements).find(k=>p.endsWith(k)||p.endsWith(k+'.ts')||p.endsWith(k.replace(/\.js$/,'.ts')));return key?{contents:replacements[key],loader:'ts'}:undefined;});}}]});
 const loaded=new Module(path.resolve(`yeoni-one-question-${open?'open':'closed'}-tests.cjs`));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
 return loaded.exports;
}
const loaded={};
const loadOnce=open=>loaded[open]??=load(open);
const env={...ENGINE_ROLLOUT_FLAGS,GEMINIF_API_KEY:'mock-never-sent',LLM_DRY_RUN:'false'};
const DOMAINS=['saju','ziwei','sukuyo','vedic','astrology','tarot'];
const order=(m,domain,questionPlan,extra={})=>({persona:'yeoni',domain,questionPlan,profileId:'self',timezone:'Asia/Seoul',locale:'ko',topicId:'general',consultationKind:'ask',question:'그 사람에게 먼저 연락해도 될지 궁금해요',
 questionDecision:{version:m.QUESTION_POLICY_VERSION,category:'love',target:'self',horizon:'current',situation:'연락을 망설이고 있어요',options:'',period:'',constraints:'',confirmed:true},
 ...(domain==='tarot'?{tarotSpreadId:'yn_contact_first'}:{}),...extra});
async function prepare(m,domain,plan,extra,persona='yeoni'){globalThis.__yeoniOrders.rows=new Map();
 let row=await m.prepareFortune(env,'owner',order(m,domain,plan,extra),{persona});
 if(row.state==='AWAITING_DRAW')row=await m.drawTarotSpread(env,'owner',row._id,{auto:true});
 return row;}
const rejects=(promise,code,status)=>assert.rejects(promise,error=>error.code===code&&(status===undefined||error.status===status),code);

test('세 결제 키는 한 질문 등급과 하나씩 짝을 이루고 생선 등급에는 섞이지 않는다',async()=>{
 const m=await loadOnce(true);
 assert.deepEqual([...CHAT_ONE_QUESTION_PLANS],m.ONE_QUESTION_PLAN_IDS);
 assert.deepEqual([...CHAT_ONE_QUESTION_KEYS],['fortune-chat-one-question-core','fortune-chat-one-question-flow','fortune-chat-one-question-deep']);
 for(const key of CHAT_ONE_QUESTION_KEYS){
  assert.ok(CHAT_FEATURE_KEYS.includes(key)&&isChatOneQuestionKey(key),key);
  assert.equal(m.getPaidFeaturePaymentPolicy(key).directOnly,true,key);
 }
 assert.equal(isChatOneQuestionKey('fortune-chat-consultation'),false);
 assert.equal(isChatOneQuestionKey('yeongnyangi-one-question-core'),false);
 for(const plan of CHAT_ONE_QUESTION_PLANS)assert.equal(CHAT_QUESTION_FISH.includes(plan),false);
});

test('출시 등록소는 한 질문 상담을 연이만 팔고 영냥이 단건은 고등어 10,000원부터다',()=>{
 for(const plan of ['core','flow','deep']){
  assert.equal(FEATURE_KEY_PRICE_TABLE[chatOneQuestionFeatureKey(plan)].saleEnabled,true,plan);
  assert.equal(FEATURE_KEY_PRICE_TABLE['yeongnyangi-one-question-'+plan].saleEnabled,false,plan);
 }
 const singles=Object.entries(FEATURE_KEY_PRICE_TABLE).filter(([key,row])=>/^yeongnyangi-(?!one-question-)/.test(key)&&row.saleEnabled!==false);
 assert.ok(singles.length>=24);
 assert.equal(Math.min(...singles.map(([,row])=>row.amountKRW)),10000);
});

test('들어오는 링크는 아는 체계만 지니고 나머지는 사주로 열리는 기본 주소로 간다',()=>{
 assert.equal(ONE_QUESTION_HREF,CHAT_ONE_QUESTION_PATH);
 for(const domain of DOMAINS)assert.equal(oneQuestionHref(domain),`${ONE_QUESTION_HREF}?domain=${domain}`);
 for(const domain of ['fusion','constructor','<script>','',null,undefined])assert.equal(oneQuestionHref(domain),ONE_QUESTION_HREF);
});

test('판매가 닫혀 있으면 새 주문을 만들지 않고 저장된 상품만 읽는다',async()=>{
 const m=await loadOnce(false);
 assert.deepEqual(m.yeoniQuestionProducts(),[]);
 for(const plan of m.ONE_QUESTION_PLAN_IDS){
  await rejects(prepare(m,'saju',plan),'PRODUCT_SALE_DISABLED',409);
  assert.equal(globalThis.__yeoniOrders.rows.size,0);
 }
 const stored=m.resolveStoredProduct('yeoniq_saju_deep');
 assert.equal(stored.priceKRW,10000);
 assert.equal(stored.cdFeatureKey,'fortune-chat-one-question-deep');
 for(const id of ['yeoniq_saju_premium','yeoniq_saju_core_x','yeoniq_fusion_core'])assert.throws(()=>m.resolveStoredProduct(id),error=>error.code==='PRODUCT_NOT_FOUND',id);
});

test('여섯 운세의 세 등급은 정해진 가격·장 수·이어 묻기로 연이 상담이 된다',async t=>{
 t.mock.method(globalThis.crypto,'getRandomValues',array=>array.fill(0));
 const m=await loadOnce(true),expected={core:[3000,3,0],flow:[5000,4,1],deep:[10000,5,2]};
 assert.equal(m.yeoniQuestionProducts().length,18);
 for(const domain of DOMAINS)for(const [plan,[price,chapters,followups]] of Object.entries(expected)){
  const row=await prepare(m,domain,plan),label=`${domain} ${plan}`;
  assert.equal(row.persona,'yeoni',label);
  assert.equal(row.productId,`yeoniq_${domain}_${plan}`);
  assert.equal(row.featureKey,chatOneQuestionFeatureKey(plan));
  assert.equal(row.amountKRW,price,label);
  assert.equal(row.snapshot.manifest.length,chapters,label);
  assert.equal(row.snapshot.manifest.some(chapter=>String(chapter.id).startsWith('life-')),false,label);
  assert.equal(row.snapshot.questionContract.followups,followups,label);
  assert.deepEqual(row.snapshot.questionContract.oneQuestion,{version:m.ONE_QUESTION_VERSION,plan,chapters});
  assert.deepEqual(row.snapshot.questionContract.readingBudget,followups?{followup:[...m.ONE_QUESTION_FOLLOWUP_TARGET]}:undefined,label);
  let conversation;
  for(let i=0;i<followups;i++)conversation=m.finishConversation(m.reserveConversation(conversation,followups,'id-'+i,'이어 묻기 '+i,100,'token'),'token',{kind:'answer',text:'답변'},followups);
  const view=m.conversationView({...row,state:'COMPLETED',accessMethod:'PER_USE',perUseSource:'payment',perUseEvidenceId:'paid',generationCheckpoint:{conversation}});
  assert.equal(view.remaining,0,label);
  assert.throws(()=>m.reserveConversation(conversation,followups,'excess','추가 질문',120,'token'),error=>error.code==='QUESTION_CONVERSATION_CLOSED',label);
 }
});

test('허용하지 않는 조합은 주문 전에 거절한다',async()=>{
 const m=await loadOnce(true);
 await rejects(prepare(m,'saju','core',{},'neo'),'QUESTION_PRODUCT_MISMATCH');
 for(const plan of ['premium','','mackerel','__proto__',null,1,['core']])await rejects(prepare(m,'saju',plan),'PRODUCT_NOT_FOUND');
 await rejects(prepare(m,'fusion','core'),'PRODUCT_NOT_FOUND');
 await rejects(prepare(m,'saju','core',{fishId:'mackerel'}),'QUESTION_PRODUCT_MISMATCH');
 await rejects(prepare(m,'saju','core',{mode:'letter'}),'INVALID_READING_MODE');
 await rejects(prepare(m,'saju','core',{productId:'yeoniq_saju_deep'}),'QUESTION_PRODUCT_MISMATCH');
 await rejects(prepare(m,'saju','core',{questionDecision:undefined}),'QUESTION_PRODUCT_MISMATCH');
 for(const question of [undefined,42,'   ',null])await rejects(prepare(m,'saju','core',{question}),'QUESTION_REQUIRED');
 await rejects(prepare(m,'saju','core',{question:'가'.repeat(1001)}),'INVALID_QUESTION');
 assert.equal(globalThis.__yeoniOrders.rows.size,0);
 // 영냥이 공개 주문은 연이 상품 번호를 받지 않는다.
 assert.throws(()=>m.getOrderProduct('yeoniq_saju_core'),error=>error.code==='PRODUCT_NOT_FOUND');
 await rejects(m.prepareFortune(env,'owner',{...order(m,'saju','core'),productId:'yeoniq_saju_core'}),'PRODUCT_NOT_FOUND');
});

test('기존 연이 상담은 등급을 보내지 않으면 전과 같은 상품이다',async()=>{
 const m=await loadOnce(true);
 const row=await prepare(m,'saju',undefined,{fishId:'mackerel'});
 assert.equal(row.featureKey,'fortune-chat-question-mackerel');
 assert.equal('oneQuestion' in row.snapshot.questionContract,false);
});

test('같은 시도는 같은 상담을 열고 새 시도는 새 주문이 된다',async()=>{
 const open=await loadOnce(true),closed=await loadOnce(false),first='11111111-1111-4111-8111-111111111111',second='22222222-2222-4222-8222-222222222222';
 globalThis.__yeoniOrders.rows=new Map();
 const place=(m,consultationAttemptId)=>m.prepareFortune(env,'owner',order(open,'saju','deep',{consultationAttemptId}),{persona:'yeoni'});
 const row=await place(open,first);
 assert.equal((await place(open,first))._id,row._id);
 assert.notEqual((await place(open,second))._id,row._id);
 assert.equal(globalThis.__yeoniOrders.rows.size,2);
 // 판매를 멈춰도 이미 만든 상담은 그대로 열린다.
 assert.equal((await place(closed,first))._id,row._id);
 await rejects(place(closed,'33333333-3333-4333-8333-333333333333'),'PRODUCT_SALE_DISABLED',409);
 assert.equal(globalThis.__yeoniOrders.rows.size,2);
});

test('화면 쪽 이용권 판정은 모든 상품에서 서버와 같다',()=>{
 // 다르면 이용권이 있는 사람이 단건 전용 상품에서 결제창을 보지 못하고 멈춘다.
 const {resolveServerFeaturePricing}=loadTsModule('lib/payment/server-feature-pricing.ts');
 let compared=0;
 for(const featureKey of [...Object.keys(FEATURE_KEY_PRICE_TABLE),...CHAT_ONE_QUESTION_KEYS]){
  const screen=resolveServerFeaturePricing({featureKey});
  if(!screen)continue;
  let server;try{server=resolveProduct({featureKey});}catch{continue;}
  assert.equal(screen.passExcluded,server.passExcluded,featureKey);compared+=1;
 }
 assert.ok(compared>100,String(compared));
 for(const featureKey of CHAT_ONE_QUESTION_KEYS)assert.equal(resolveServerFeaturePricing({featureKey}).passExcluded,true,featureKey);
});

test('결제 훅은 카드만 보이기 옵션을 결제창에 그대로 넘긴다',()=>{
 const hook=readFileSync('app/hooks/useCoinGate.ts','utf8').replaceAll('\r\n','\n');
 const from=hook.indexOf('runPaidAccessGate({'),to=hook.indexOf('\n      });',from);
 assert.ok(from>0&&to>from);
 const call=vm.runInNewContext('input=>('+hook.slice(from+'runPaidAccessGate('.length,to)+'\n})');
 const cardOnly={allowedPaymentModes:['direct'],disablePassFirst:true,disablePassChoice:true};
 const passed=call({featureKey:'fortune-chat-one-question-core',requestId:'fc-1',...cardOnly});
 for(const [name,value] of Object.entries(cardOnly))assert.deepEqual(passed[name],value,name);
 // 옵션을 넘기지 않는 기존 화면에는 값이 생기지 않는다.
 const before=call({featureKey:'fortune-chat-question-mackerel',requestId:'fc-1'});
 for(const name of Object.keys(cardOnly))assert.equal(before[name],undefined,name);
});
