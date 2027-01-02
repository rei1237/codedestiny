import '../../../scripts/lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import {isDeepStrictEqual} from 'node:util';
import {fileURLToPath} from 'node:url';
import {retryRefundAt} from '../../../worker/lib/paid-delivery-stuck.js';

// The adapter is real. Only side effects (Mongo, order lookup and LLM) use local doubles.
const voices={warning:'경고',interpretation:'해석',strategy:'대응'};
const mocks=globalThis.__tossHeukwol={retryRefundAt};
const bundled=await build({
  entryPoints:[fileURLToPath(new URL('../../../worker/toss/native-heukwol.js',import.meta.url))],
  bundle:true,format:'esm',platform:'node',write:false,
  plugins:[{name:'heukwol-offline-dependencies',setup(build){
    const stubs={
      '../lib/models.js':'export const ProfileCard={findOne:q=>({lean:async()=>globalThis.__tossHeukwol.card?.(q)??null})};',
      '../lib/paid-delivery-stuck.js':'export const {retryRefundAt}=globalThis.__tossHeukwol;export const RECOVERY_WINDOW_MS=7*86400000;',
      '../lib/db.js':'export const withMongoRetry=(env,fn)=>fn();',
      '../lib/heukwol-analysis.js':'export const buildHeukwolAnalysis=()=>{},heukwolProfileBirth=()=>{};',
      '../lib/heukwol-report.js':`export const HEUKWOL_CHAPTERS=[{key:"a"},{key:"b"}],HEUKWOL_FEATURE_KEY="heukwol-warning-consultation",HEUKWOL_DELIVERY_PLAN_VERSION=2,HEUKWOL_MIN_CHARS=40000,HEUKWOL_TRANSIENT_ATTEMPTS=4,isHeukwolTransientError=e=>e?.heukwolTransient===true,heukwolDeliveryV2Enabled=()=>true,generateHeukwolChapter=(...args)=>globalThis.__tossHeukwol.generate(...args),HEUKWOL_V3_CHAPTERS=[{key:"v3"}],HEUKWOL_DELIVERY_PLAN_VERSION_V3=3,HEUKWOL_V4_CHAPTERS=[{key:"x"},{key:"y"}],HEUKWOL_DELIVERY_PLAN_VERSION_V4=4,HEUKWOL_NEW_SESSION_PLAN_VERSION=4,heukwolReportV3Enabled=()=>globalThis.__tossHeukwol.v3===true,classifyHeukwolQuestionDomain=()=>"money",generateHeukwolChapterV3=(...args)=>globalThis.__tossHeukwol.generateV3(...args);`,
      '../lib/heukwol-v3-analysis.js':'export const buildHeukwolV3Analysis=(b,y,n,o)=>({version:"heukwol-v3",temperament:o.temperament});',
      './models.js':'export const TossNativeConsultation=globalThis.__tossHeukwol;export const TossIdentity={findOne:q=>({lean:async()=>globalThis.__tossHeukwol.identity?.(q)||null})};',
      './native-tea.js':`export const prepareNativeConsultation=(...args)=>{globalThis.__tossHeukwol.prepared=args;return args[4];},nativeOwnerFilter=(auth,nativeService)=>({ownerId:auth.ownerId,nativeService}),verifiedIntent=async(env,auth,row)=>{if(!row||row.ownerId!==auth.ownerId||!globalThis.__tossHeukwol.active)throw Error("NO_ACCESS");return row;};`,
    };
    build.onResolve({filter:/.*/},args=>args.importer.endsWith('native-heukwol.js')&&Object.hasOwn(stubs,args.path)?{path:args.path,namespace:'offline'}:null);
    build.onLoad({filter:/.*/,namespace:'offline'},args=>({contents:stubs[args.path]}));
  }}],
});
const {prepareHeukwol,heukwolWave,heukwolLibraryItem,retryHeukwolGeneration,advanceNativeHeukwolOrders,nativeHeukwolRecoveryFilter}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));

test('a Toss heukwol order is priced at the console listing, not the web price',async()=>{
  mocks.findOne=()=>({lean:async()=>({requestId:'heukwol-request-1'})});
  const contract=await prepareHeukwol({},{ownerId:'test-a'},{requestId:'heukwol-request-1',profileId:'p1',year:2027,question:'올해 조심할 시기를 알려 주세요.'});
  assert.equal(contract.featureKey,'heukwol-warning-consultation');
  assert.equal(contract.pricing.amountKRW,49995);
});

test('paid waves freeze chapter evidence, fence competing writers and recheck ownership after generation',async()=>{
  const auth={ownerId:'test-a'},row={_id:'test-intent',orderId:'test-order',nativeService:'heukwol',...auth,status:'paid',
    generationStartedAt:null,savedResult:null,input:{planVersion:2,year:2027,question:'모의 질문',analysis:{months:[]}}};
  const query=(read)=>({lean:async()=>structuredClone(read())});
  const matches=filter=>Object.entries(filter).every(([k,v])=>{
    if(k==='$or')return !row.generationStartedAt||row.generationStartedAt<v[1].generationStartedAt.$lt;
    return isDeepStrictEqual(row[k],v);
  });
  mocks.findOne=filter=>query(()=>matches(filter)?row:null);
  mocks.findOneAndUpdate=(filter,update)=>query(()=>matches(filter)?Object.assign(row,update.$set):null);
  mocks.active=true;
  let count=0,started,release;
  const stop=new Promise(resolve=>{release=resolve;}),locked=new Promise(resolve=>{started=resolve;});
  mocks.generate=async(env,basis,chapter,question,previous)=>{
    count++;assert.deepEqual(basis,row.input.analysis);assert.equal(question,row.input.question);
    if(!previous.length){started();await stop;}
    return {...chapter,...voices,content:'모의 저장본 '+chapter.key,totalChars:8};
  };
  const generate=()=>heukwolWave({},auth,row._id,true);
  assert.equal((await heukwolWave({},auth,row._id,false)).completedChapters,0);
  const pending=generate();await locked;
  assert.equal((await generate()).completedChapters,0);
  release();assert.equal((await pending).completedChapters,1);
  const completed=await generate();
  assert.deepEqual(completed.report.chapters.map(c=>c.key),['a','b']);
  assert.deepEqual(await generate(),completed);assert.equal(count,2);
  assert.equal((await heukwolLibraryItem({},auth,{requestId:row._id,_id:row.orderId})).state,'COMPLETED');
  await assert.rejects(heukwolWave({},{ownerId:'test-b'},row._id,false),/NO_ACCESS/);
  row.savedResult=null;
  mocks.generate=async()=>{mocks.active=false;return {key:'a',totalChars:1};};
  await assert.rejects(generate(),/NO_ACCESS/);
  assert.equal(row.savedResult,null);
});

test('v2 never skips an exhausted chapter: rounds retry it, then the order closes as failed without a report',async()=>{
  const auth={ownerId:'test-c'},row={_id:'test-intent-2',orderId:'test-order-2',nativeService:'heukwol',...auth,status:'paid',
    generationStartedAt:null,savedResult:{chapters:[{key:'a',...voices,totalChars:8},{key:'a',...voices,totalChars:8},{key:'b',warning:'미완성'}],skipped:['b'],attempts:0},input:{planVersion:2,year:2027,question:'모의 질문',analysis:{}}};
  const query=read=>({lean:async()=>structuredClone(read())});
  const matches=filter=>Object.entries(filter).every(([k,v])=>k==='$or'?!row.generationStartedAt:isDeepStrictEqual(row[k],v));
  mocks.findOne=filter=>query(()=>matches(filter)?row:null);
  mocks.findOneAndUpdate=(filter,update)=>query(()=>matches(filter)?Object.assign(row,update.$set):null);
  mocks.active=true;
  const seen=[];
  mocks.generate=async(env,basis,chapter,question,previous,u,options)=>{seen.push([chapter.key,options.relaxed,options.finalAttempt]);throw Object.assign(Error('weak'),{heukwolIssue:'모의 이슈'});};
  let view;
  for(let i=0;i<8;i++){view=await heukwolWave({},auth,row._id,true);assert.equal(view.status,'generating');assert.equal(view.report,undefined);}
  view=await heukwolWave({},auth,row._id,true);
  assert.equal(view.status,'failed');assert.equal(view.report,undefined);
  assert.equal(seen.length,9);assert.ok(seen.every(([key])=>key==='b'));
  assert.deepEqual(seen.slice(0,3),[['b',false,false],['b',true,false],['b',true,true]]);
  assert.equal((await heukwolLibraryItem({},auth,{requestId:row._id,_id:row.orderId})).state,'GENERATION_FAILED');
  assert.equal((await heukwolWave({},auth,row._id,true)).status,'failed');assert.equal(seen.length,9);
  const failure=view.retryGeneration,deadline=row.savedResult.retryUntil;
  assert.ok(failure);
  await assert.rejects(retryHeukwolGeneration({},{ownerId:'test-other'},row._id,failure),/NO_ACCESS/);
  assert.equal((await retryHeukwolGeneration({},auth,row._id,'old-attempt')).status,'failed');
  row.savedResult.retryUntil='2000-01-01T00:00:00.000Z';
  assert.equal((await retryHeukwolGeneration({},auth,row._id,failure)).status,'failed');
  row.savedResult.retryUntil=deadline;mocks.active=false;
  await assert.rejects(retryHeukwolGeneration({},auth,row._id,failure),/NO_ACCESS/);
  mocks.active=true;
  const reopened=await retryHeukwolGeneration({},auth,row._id,failure);
  assert.equal(reopened.status,'generating');assert.equal(reopened.completedChapters,1);
  assert.deepEqual(await retryHeukwolGeneration({},auth,row._id,failure),reopened);
  mocks.generate=async(env,basis,chapter)=>({...chapter,...voices,totalChars:8});
  const complete=await heukwolWave({},auth,row._id,true);
  assert.equal(complete.status,'completed');assert.deepEqual(complete.report.chapters.map(chapter=>chapter.key),['a','b']);
  assert.equal(row.savedResult.retryUntil,deadline);assert.equal(row.orderId,'test-order-2');
});

// R6b: 공급자·일시 오류(응답 없음·JSON 파싱 실패)는 품질 시도를 깎지 않는다. 별도 상한(4회)을 넘기면 품질 시도로 센다.
test('transient provider failures use their own bounded counter and keep the JSON repair hint',async()=>{
  const auth={ownerId:'test-f'},row={_id:'test-intent-4',orderId:'test-order-4',nativeService:'heukwol',...auth,status:'paid',
    generationStartedAt:null,savedResult:{chapters:[{key:'a',...voices,totalChars:8}],attempts:0},input:{planVersion:2,year:2027,question:'모의 질문',analysis:{}}};
  const query=read=>({lean:async()=>structuredClone(read())});
  const matches=filter=>Object.entries(filter).every(([k,v])=>k==='$or'?!row.generationStartedAt:isDeepStrictEqual(row[k],v));
  mocks.findOne=filter=>query(()=>matches(filter)?row:null);
  mocks.findOneAndUpdate=(filter,update)=>query(()=>matches(filter)?Object.assign(row,update.$set):null);
  mocks.active=true;
  const seen=[];
  mocks.generate=async(env,basis,chapter,question,previous,u,options)=>{seen.push([options.relaxed,options.finalAttempt,options.repairIssue]);
    throw Object.assign(Error('HEUKWOL_JSON_INVALID'),{heukwolTransient:true,heukwolIssue:'HEUKWOL_JSON_INVALID'});};
  for(let i=0;i<4;i++){const view=await heukwolWave({},auth,row._id,true);assert.equal(view.status,'generating');}
  assert.equal(row.savedResult.attempts,0);assert.equal(row.savedResult.transient,4);
  assert.deepEqual(seen.map(([r,f])=>[r,f]),[[false,false],[false,false],[false,false],[false,false]]);
  assert.deepEqual(seen.slice(1).map(x=>x[2]),['HEUKWOL_JSON_INVALID','HEUKWOL_JSON_INVALID','HEUKWOL_JSON_INVALID']);
  await heukwolWave({},auth,row._id,true);
  assert.equal(row.savedResult.attempts,1);assert.equal(row.savedResult.transient,4);
  mocks.generate=async(env,basis,chapter)=>({...chapter,...voices,content:'모의 저장본',totalChars:8});
  assert.equal((await heukwolWave({},auth,row._id,true)).status,'completed');
  assert.equal(row.savedResult.attempts,0);assert.equal(row.savedResult.transient,0);
});

// 2027-01-02: 결제 뒤 앱을 닫아도 복구 크론이 서버에서 장을 이어 쓴다.
test('the recovery cron continues a paid Toss heukwol order without the app and skips inactive identities',async()=>{
  const {seal}=await import('../../../worker/toss/crypto.js');
  const env={TOSS_RELEASE_READY:'true',TOSS_DATA_KEY:Buffer.alloc(32,7).toString('base64')};
  const now=Date.now();
  const filter=nativeHeukwolRecoveryFilter(now);
  assert.equal(filter.nativeService,'heukwol');assert.equal(filter.status,'paid');assert.equal(filter['savedResult.completedAt'],null);
  assert.ok(filter.createdAt.$lt<=new Date(now-120000));
  const auth={_id:'identity-r',ownerId:'test-r'},row={_id:'test-intent-r',orderId:'test-order-r',identityId:auth._id,nativeService:'heukwol',ownerId:auth.ownerId,status:'paid',
    generationStartedAt:null,savedResult:null,createdAt:new Date(now-600000),input:{planVersion:2,year:2027,question:'모의 질문',analysis:{}}};
  const query=read=>({lean:async()=>structuredClone(read())});
  const matches=f=>Object.entries(f).every(([k,v])=>k==='$or'?!row.generationStartedAt||row.generationStartedAt<v[1].generationStartedAt.$lt:isDeepStrictEqual(row[k],v));
  let found=0;const deferred=[];
  mocks.find=()=>({sort:()=>({limit:()=>({lean:async()=>{found++;return row.savedResult?.completedAt?[]:[structuredClone(row)];}})})});
  mocks.updateOne=async(f,u)=>{deferred.push(u.$set.recoveryNextAt);Object.assign(row,u.$set);return {matchedCount:1};};
  mocks.findOne=f=>query(()=>matches(f)?row:null);
  mocks.findOneAndUpdate=(f,u)=>query(()=>matches(f)?Object.assign(row,u.$set):null);
  mocks.active=true;
  let calls=0;mocks.generate=async(e,basis,chapter)=>{calls++;return {...chapter,...voices,content:'모의 '+chapter.key,totalChars:8};};
  assert.deepEqual(await advanceNativeHeukwolOrders({...env,TOSS_RELEASE_READY:'false'},{now}),[]);
  assert.equal(found,0);
  mocks.identity=()=>null;
  assert.deepEqual(await advanceNativeHeukwolOrders(env,{now}),[{service:'toss-heukwol',code:'TOSS_IDENTITY_INACTIVE'}]);
  assert.equal(calls,0);assert.equal(deferred.length,1);assert.ok(deferred[0]>new Date(now));
  const encryptedKey=await seal(env,'user-key-r',auth._id);
  mocks.identity=q=>q._id===auth._id&&q.ownerId===auth.ownerId&&q.active===true?{...auth,active:true,encryptedKey}:null;
  const [outcome]=await advanceNativeHeukwolOrders(env,{now});
  assert.deepEqual(outcome,{service:'toss-heukwol',status:'completed',completedChapters:2});
  assert.equal(calls,2);assert.ok(row.savedResult.completedAt);
  assert.deepEqual(await advanceNativeHeukwolOrders(env,{now}),[]);
  assert.deepEqual(await advanceNativeHeukwolOrders(env,{now,deadline:now+1000}),[]);
});

// 2027-01-02: 새 토스 주문은 웹 새 세션과 같은 4판으로 쓰고, 생성 중에도 저장된 장을 돌려준다.
test('new Toss heukwol orders pin the web plan 4 and require scene and strategy before a chapter counts',async()=>{
  mocks.v3=true;
  mocks.findOne=()=>({lean:async()=>null});mocks.card=q=>q.userId==='test-v4'&&q.profileId==='p4'?{profileId:'p4'}:null;
  await prepareHeukwol({},{ownerId:'test-v4'},{requestId:'heukwol-request-v4',profileId:'p4',year:2027,question:'올해 돈 문제로 조심할 달은 언제인가요?'});
  const pinned=mocks.prepared[2];
  assert.equal(pinned.planVersion,4);assert.equal(pinned.questionDomain,'money');assert.deepEqual(pinned.analysis,{version:'heukwol-v3',temperament:true});
  const auth={ownerId:'test-v4'},row={_id:'test-intent-v4',orderId:'test-order-v4',nativeService:'heukwol',...auth,status:'paid',
    generationStartedAt:null,savedResult:null,input:{planVersion:4,year:2027,question:'모의 질문',questionDomain:'money',analysis:{version:'heukwol-v3'}}};
  const query=read=>({lean:async()=>structuredClone(read())});
  const matches=f=>Object.entries(f).every(([k,v])=>k==='$or'?!row.generationStartedAt:isDeepStrictEqual(row[k],v));
  mocks.findOne=f=>query(()=>matches(f)?row:null);
  mocks.findOneAndUpdate=(f,u)=>query(()=>matches(f)?Object.assign(row,u.$set):null);
  mocks.active=true;
  const seen=[];let legacy=0;
  mocks.generate=async()=>{legacy++;throw Error('legacy generator must not run');};
  mocks.generateV3=async(env,basis,chapter,question,previous,u,options)=>{seen.push([chapter.key,options.deliveryPlanVersion,options.questionDomain]);
    return chapter.key==='x'&&seen.length===1?{key:'x',...voices,totalChars:8}:{key:chapter.key,...voices,scene:'장면',strategyPlan:{steps:[]},totalChars:8};};
  let view=await heukwolWave({},auth,row._id,true);
  assert.equal(view.totalChapters,2);assert.equal(view.completedChapters,0);assert.deepEqual(view.partialChapters,[]);
  view=await heukwolWave({},auth,row._id,true);
  assert.equal(view.completedChapters,1);assert.deepEqual(view.partialChapters.map(c=>c.key),['x']);
  view=await heukwolWave({},auth,row._id,true);
  assert.equal(view.status,'completed');assert.equal(view.report.deliveryPlanVersion,4);assert.equal(view.report.questionDomain,'money');
  assert.equal(view.partialChapters,undefined);
  assert.deepEqual(seen,[['x',4,'money'],['x',4,'money'],['y',4,'money']]);assert.equal(legacy,0);
  mocks.v3=false;
});
