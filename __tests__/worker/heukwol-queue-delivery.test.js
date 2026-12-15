/** @jest-environment node */
// A2/A3 (2026-12-03): 탭을 닫은 뒤(클라이언트 요청 없음) 큐 소비만으로 흑월 27장을 끝내는지, 실패 종류별 재시도 간격,
// 리스 만료 뒤 재개, 동시 소비자, 결정적 기본 장 플래그 ON/OFF 를 실제 큐 소비자·실제 흑월 라우트로 확인한다. LLM 은 mock.
import {jest} from '@jest/globals';
const rows=new Map();let calls=0,refunds=0,failKeys=new Map(),transient=[],failArchive=0;
const clone=v=>v?structuredClone(v):v;
function set(row,values){for(const [path,value] of Object.entries(values||{})){const parts=path.split('.');let at=row;while(parts.length>1){const k=parts.shift();at[k]||={};at=at[k];}at[parts[0]]=value;}}
function match(q){const row=rows.get(`${q.userId}:${q.executionKey}`);if(!row||q.featureKey&&row.featureKey!==q.featureKey)return null;if(q.status&&row.status!==q.status)return null;if(q['lock.token']&&row.lock?.token!==q['lock.token'])return null;return row;}
const Model={findOne:q=>({lean:async()=>clone(match(q))}),findOneAndUpdate:(q,u)=>({lean:async()=>{const row=match(q);if(!row||q.$or&&row.lock?.until>new Date())return null;set(row,u.$set);return clone(row);}}),
 updateOne:async(q,u)=>{const row=match(q);if(!row)return {modifiedCount:0,matchedCount:0};set(row,u.$set);return {modifiedCount:1,matchedCount:1};}};
// GgulDeliveryJob 메모리 저장소(ggul-delivery-queue.test.js 와 같은 규칙).
function matches(doc,filter){return Object.entries(filter).every(([key,value])=>{
 if(key==='$or')return value.some(part=>matches(doc,part));if(key==='$and')return value.every(part=>matches(doc,part));
 if(value&&typeof value==='object'&&'$lte' in value)return doc[key]!=null&&+new Date(doc[key])<=+new Date(value.$lte);
 return value==null?doc[key]==null:String(doc[key])===String(value);});}
const query=value=>({lean:async()=>structuredClone(value),sort(){return this;},limit(){return this;}});
const jobs=[];
const Jobs={docs:jobs,findById:id=>query(jobs.find(r=>r._id===id)),find:f=>query(jobs.filter(r=>matches(r,f))),
 updateOne:async(f,u,o={})=>{let row=jobs.find(d=>matches(d,f));if(!row&&o.upsert){row={...f,...structuredClone(u.$setOnInsert)};jobs.push(row);}if(row)Object.assign(row,structuredClone(u.$set||{}));return {modifiedCount:row?1:0};},
 findOneAndUpdate:(f,u)=>{const row=jobs.find(d=>matches(d,f));if(row)Object.assign(row,structuredClone(u.$set));return query(row||null);}};
jest.unstable_mockModule('../../worker/lib/db.js',()=>({connectDb:async()=>{},withMongoRetry:async(_env,run)=>run()}));
jest.unstable_mockModule('../../worker/lib/models.js',()=>({ServiceExecutionTransaction:Model,ProfileCard:{findOne:()=>({lean:async()=>({profileId:'profile'})})},PointHistory:{findOne:()=>({lean:async()=>null})}}));
jest.unstable_mockModule('../../worker/lib/ggul-delivery-model.js',()=>({GgulDeliveryJob:Jobs}));
jest.unstable_mockModule('../../worker/lib/staging-real-llm.js',()=>({stagingLlmEnvForUser:env=>env}));
jest.unstable_mockModule('../../worker/lib/paid-narrative-adapters.js',()=>({loadPaidNarrativeAdapter:async()=>null}));
jest.unstable_mockModule('../../worker/lib/paid-narrative-delivery.js',()=>({resumePaidNarrativeOnServer:async()=>{throw Error('unused');}}));
jest.unstable_mockModule('../../worker/lib/consultation-recovery-task.js',()=>({loadConsultationRecoveryAdapter:async service=>{if(service!=='heukwol')throw Error('DELIVERY_ADAPTER_UNAVAILABLE');return import('../../worker/routes/heukwol.js');}}));
jest.unstable_mockModule('../../worker/lib/ggul-prepared-model.js',()=>({GgulPreparedDelivery:{findById:()=>({lean:async()=>null})}}));
jest.unstable_mockModule('../../worker/lib/paid-result-revocation.js',()=>({isStoredPaidResultRevoked:async()=>false,isPaidResultRevoked:async()=>false,neverPaidExpiredOrder:()=>false}));
jest.unstable_mockModule('../../worker/lib/auth.js',()=>({requireAuth:async()=>({userId:'owner'})}));
jest.unstable_mockModule('../../worker/lib/paid-content-read-access.js',()=>({profileCardSolarBirth:()=>({date:'1990-05-15',time:'14:30',timeKnown:true,gender:'female'})}));
jest.unstable_mockModule('../../worker/lib/nakshatra-paid-access.js',()=>({verifyPerUsePayment:async()=>({proven:true,source:'payment',transactionId:'proof'})}));
jest.unstable_mockModule('../../worker/lib/billing-evidence-claim.js',()=>({claimRequestBillingEvidence:async()=>({ok:true})}));
jest.unstable_mockModule('../../worker/lib/service-execution-task.js',()=>({
 startServiceExecution:async(_env,userId,p)=>{const key=`${userId}:${p.executionKey}`;if(!rows.has(key))rows.set(key,{...p,userId,status:'pending',lock:{}});return {ok:true};},
 completeServiceExecution:async(_env,userId,p)=>{if(failArchive>0){failArchive--;throw Error('mock storage unavailable');}const row=rows.get(`${userId}:${p.executionKey}`);Object.assign(row,{status:'success',premiumStatus:'completed',deliveryStatus:'delivered',metadata:p.metadata});return {ok:true};},
 failServiceExecution:async(_env,userId,p)=>{refunds++;rows.get(`${userId}:${p.executionKey}`).status='failed';return {ok:true};},
}));
const CHAPTERS=Array.from({length:27},(_,i)=>({key:`chapter-${i}`,title:`${i}장`}));
jest.unstable_mockModule('../../worker/lib/heukwol-report.js',()=>({HEUKWOL_FEATURE_KEY:'heukwol-warning-consultation',HEUKWOL_CHAPTERS:CHAPTERS,HEUKWOL_MIN_CHARS:40000,
 HEUKWOL_DELIVERY_PLAN_VERSION:2,HEUKWOL_V3_CHAPTERS:[],HEUKWOL_DELIVERY_PLAN_VERSION_V3:3,HEUKWOL_V4_CHAPTERS:[],HEUKWOL_DELIVERY_PLAN_VERSION_V4:4,HEUKWOL_NEW_SESSION_PLAN_VERSION:4,finishHeukwolV4Chapter:c=>c,heukwolReportV3Enabled:()=>false,generateHeukwolChapterV3:async()=>{throw Error('unused');},classifyHeukwolQuestionDomain:()=>'general',heukwolV3ChapterEvidence:()=>({items:[],missing:[],missingLabels:[]}),heukwolV3MonthAnchor:()=>null,heukwolV3ChapterTitle:(_a,c)=>c.title,HEUKWOL_TRANSIENT_ATTEMPTS:4,isHeukwolTransientError:e=>e?.heukwolTransient===true,heukwolDeliveryV2Enabled:()=>true,heukwolRemedyCases:()=>null,
 generateHeukwolChapter:async(_env,_analysis,c)=>{calls++;
  if(transient.length)throw Object.assign(new Error(transient[0]),{heukwolTransient:true,heukwolIssue:transient.shift()});
  if(failKeys.get(c.key)>0){failKeys.set(c.key,failKeys.get(c.key)-1);throw Object.assign(new Error('mock reject'),{heukwolIssue:'HEUKWOL_CHAPTER_REGISTER'});}
  return {...c,warning:`경고 ${c.key}`,interpretation:`해석 ${c.key}`,strategy:`대응 ${c.key}`,checkpoints:[],evidenceIds:['natal-saju'],content:`본문 ${c.key}`,totalChars:2000};}}));
let handleHeukwolRoutes,consumeGgulDeliveryQueue,dispatchGgulDeliveryOutbox;
beforeAll(async()=>{
 ({handleHeukwolRoutes}=await import('../../worker/routes/heukwol.js'));
 ({consumeGgulDeliveryQueue,dispatchGgulDeliveryOutbox}=await import('../../worker/lib/ggul-delivery-queue.js'));
});
const T0=Date.parse('2026-12-03T00:00:00Z');
let queue,notified,env;
beforeEach(()=>{jest.spyOn(console,'info').mockImplementation(()=>{});jest.spyOn(console,'warn').mockImplementation(()=>{});rows.clear();jobs.length=0;calls=0;refunds=0;failKeys=new Map();transient=[];failArchive=0;queue=[];notified=0;
 jest.useFakeTimers({doNotFake:['setTimeout','clearTimeout','setInterval','clearInterval','setImmediate','clearImmediate','nextTick','queueMicrotask']});jest.setSystemTime(T0);
 env={GGUL_DELIVERY_QUEUE:{send:async(body,o={})=>{queue.push({body,at:Date.now()+(o.delaySeconds||0)*1000});}}};});
afterEach(()=>{jest.useRealTimers();jest.restoreAllMocks();});
const input={profileId:'profile',year:new Date(T0).getUTCFullYear()+1,question:'지인과 새 일을 시작해도 될까요?',requestId:'heukwol-queue-1234'};
const start=async(extra={})=>{Object.assign(env,extra);const res=await handleHeukwolRoutes(new Request('https://test.invalid/api/heukwol/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}),env);return res.json();};
const row=()=>[...rows.values()][0];
const job=()=>jobs[0];
// 가장 이른 메시지부터 그 시각으로 시계를 옮겨 하나씩 소비한다. message.retry 는 Cloudflare 처럼 지연 뒤 다시 넣는다.
async function drain(limit=400){
 const waits=[];
 for(let i=0;i<limit&&queue.length;i++){
  queue.sort((a,b)=>a.at-b.at);const next=queue.shift();
  if(next.at>Date.now()){waits.push(next.at-Date.now());jest.setSystemTime(next.at);}
  const message={body:next.body,ack:()=>{},retry:o=>queue.push({body:next.body,at:Date.now()+(o?.delaySeconds||0)*1000,retried:true})};
  await consumeGgulDeliveryQueue({messages:[message]},env,{model:Jobs,notifyCompleted:async()=>{notified++;}});
 }
 return waits;
}
const keys=()=>row().metadata.chapters.map(c=>c.key);

test('with the tab closed, queue consumption alone completes all 27 chapters and notifies once',async()=>{
 const started=await start();
 expect(started.completedChapters).toBe(0);expect(calls).toBe(0);expect(queue).toHaveLength(1);
 const waits=await drain();
 expect(row().status).toBe('success');expect(new Set(keys()).size).toBe(27);expect(calls).toBe(27);
 expect(job().status).toBe('completed');expect(notified).toBe(1);expect(refunds).toBe(0);
 expect(Math.max(0,...waits)).toBeLessThanOrEqual(1000);
 expect(row().metadata).not.toHaveProperty('deterministicFallback');expect(job()).not.toHaveProperty('qualityStalls');
});
test.each(['HEUKWOL_GENERATION_UNAVAILABLE','HEUKWOL_JSON_INVALID'])('%s backs off exponentially without spending quality attempts',async code=>{
 await start();transient=[code,code];
 const waits=await drain();
 expect(waits.filter(w=>w>=59000)).toEqual([59000,119000]);
 expect(row().status).toBe('success');expect(calls).toBe(29);expect(job()).not.toHaveProperty('qualityStalls');
});
test('provider errors past the transient budget still back off as provider errors',async()=>{
 await start();transient=Array(6).fill('HEUKWOL_GENERATION_UNAVAILABLE');
 const waits=await drain();
 expect(waits.filter(w=>w<30000&&w>1000)).toHaveLength(0);expect(row().status).toBe('success');expect(job().qualityStalls).toBeUndefined();
});
test('a storage 5xx while pending is retried by the transport, not counted as a failure',async()=>{
 await start();failArchive=1;
 await drain();
 expect(row().status).toBe('success');expect(calls).toBe(27);expect(refunds).toBe(0);expect(job().status).toBe('completed');
});
test('quality rejects retry within seconds and the chapter still completes',async()=>{
 await start();failKeys.set('chapter-3',5);
 const waits=await drain();
 expect(waits.filter(w=>w===9000)).toHaveLength(5);expect(Math.max(...waits)).toBeLessThanOrEqual(9000);
 expect(row().status).toBe('success');expect(calls).toBe(32);expect(job().qualityStalls).toBe(0);expect(job().stalls).toBe(0);
});
test('three exhausted quality rounds take minutes, not hours, then hold for free retry (fallback OFF)',async()=>{
 await start();failKeys.set('chapter-3',99);
 const before=Date.now();await drain();
 expect(Date.now()-before).toBeLessThan(5*60000);
 expect(row().metadata.retryable).toBeTruthy();expect(refunds).toBe(0);expect(job().status).toBe('review_required');
 expect(keys()).not.toContain('chapter-3');expect(calls).toBe(3+9);
});
test('a lease left by a dead consumer is resumed by the 10-minute outbox cron',async()=>{
 await start();await drain(3);
 const done=keys().length;queue=[];
 Object.assign(job(),{leaseToken:'dead',leaseUntil:new Date(Date.now()+330000),queuedUntil:null});
 row().lock={token:'dead',until:new Date(Date.now()+180000)};
 expect(await dispatchGgulDeliveryOutbox(env,{model:Jobs})).toEqual({queued:0});
 jest.setSystemTime(Date.now()+600000);
 expect(await dispatchGgulDeliveryOutbox(env,{model:Jobs})).toEqual({queued:1});
 await drain();
 expect(done).toBeGreaterThan(0);expect(row().status).toBe('success');expect(new Set(keys()).size).toBe(27);expect(calls).toBe(27);
});
test('concurrent consumers of the same job never generate a chapter twice',async()=>{
 await start();
 for(let i=0;i<40&&queue.length;i++){
  queue.sort((a,b)=>a.at-b.at);const next=queue.shift();if(next.at>Date.now())jest.setSystemTime(next.at);
  const twin=()=>({body:next.body,ack:()=>{},retry:o=>queue.push({body:next.body,at:Date.now()+(o?.delaySeconds||0)*1000})});
  await Promise.all([twin(),twin()].map(m=>consumeGgulDeliveryQueue({messages:[m]},env,{model:Jobs,notifyCompleted:async()=>{}})));
 }
 // 쌍둥이 메시지는 사본을 남기므로(리스가 중복 생성을 막는다) 소비 횟수만 넉넉히 준다.
 await drain(4000);
 expect(row().status).toBe('success');expect(calls).toBe(27);expect(keys()).toHaveLength(27);
});
describe('deterministic fallback chapter flag',()=>{
 test('ON at start: an exhausted chapter is filled from evidence instead of a refund or hold',async()=>{
  await start({HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED:'true'});failKeys.set('chapter-3',99);
  await drain();
  expect(row().metadata.deterministicFallback).toBe('heukwol-fallback-v1');
  expect(row().status).toBe('success');expect(refunds).toBe(0);expect(row().metadata.retryable).toBeUndefined();
  const filled=row().metadata.chapters.find(c=>c.key==='chapter-3');
  expect(filled.fallback).toBe(true);expect(filled.content).not.toContain(input.question);expect(calls).toBe(26+9);
  expect(row().metadata.archive.chapters.map(c=>c.key)).toEqual(CHAPTERS.map(c=>c.key));
 });
 test.each([['TRUE'],['1'],['yes'],[' true ']])('only the exact string true enables it (%p)',async value=>{
  await start({HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED:value});
  if(value.trim()==='true')expect(row().metadata.deterministicFallback).toBe('heukwol-fallback-v1');
  else expect(row().metadata).not.toHaveProperty('deterministicFallback');
 });
 test('turning the flag off after the pin stops it (hold as before); a late ON without a pin does nothing',async()=>{
  await start({HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED:'true'});failKeys.set('chapter-3',99);
  env.HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED='false';await drain();
  expect(row().metadata.retryable).toBeTruthy();expect(keys()).not.toContain('chapter-3');
  rows.clear();jobs.length=0;queue=[];failKeys.set('chapter-3',99);delete env.HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED;
  await start();env.HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED='true';await drain();
  expect(row().metadata.retryable).toBeTruthy();expect(keys()).not.toContain('chapter-3');
 });
});
