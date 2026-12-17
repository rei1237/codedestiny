/** @jest-environment node */
import { withSettle } from "../fixtures/per-use-settle-mock.mjs";
import { jest } from '@jest/globals';
import { createHash } from "node:crypto";
// Multi-part stress fixture; the default one-part contract has separate coverage.
const timeoutPolicy = jest.requireActual('../../worker/lib/sync-llm-timeout.js');
jest.unstable_mockModule('../../worker/lib/sync-llm-timeout.js', () => ({ ...timeoutPolicy, PAID_LLM_PARTS_PER_REQUEST: 4 }));

let route,docs,provider,revoked,userId,fault,lost,external,kind,mode;
let owner='64b7f2a1c3d4e5f601234567',clone=value=>structuredClone(value);
const get=(doc,key)=>key.split('.').reduce((value,key)=>value?.[key],doc);
function matches(doc,filter){return Object.entries(filter).every(([key,value])=>{
 if(key==='$or')return value.some(item=>matches(doc,item));const actual=get(doc,key);
 if(value&&typeof value==='object'&&!(value instanceof Date)){if('$exists'in value)return Boolean(actual!==undefined)===value.$exists;if('$in'in value)return value.$in.includes(actual);if('$gt'in value)return new Date(actual)>new Date(value.$gt);}
 return value===null?actual==null:JSON.stringify(actual)===JSON.stringify(value);
});}
const query=value=>({lean:async()=>clone(value),select(){return this;},sort(){return this;}});
function patch(doc,fields){for(const[key,value]of Object.entries(fields)){const keys=key.split('.'),end=keys.pop();let target=doc;for(const part of keys)target=target[part]??={};target[end]=clone(value);}}
const model={findOne:filter=>{if(lost){lost=false;return query(null);}return query(docs.find(doc=>matches(doc,filter))||null);},
 findOneAndUpdate:(filter,update,options={})=>{
  if(fault&&(fault.metadata?Boolean(update.$set?.metadata):update.$set?.premiumStatus==='completed')){const failure=fault;fault=null;if(failure.kind==='throw')throw Error('storage');if(failure.kind==='null')return query(null);if(failure.kind==='confirm')lost=true;}
  let doc=docs.find(doc=>matches(doc,filter));if(!doc&&options.upsert){doc={...clone(update.$setOnInsert),_id:'record'};docs.push(doc);}if(doc)patch(doc,update.$set||{});return query(doc||null);
 },updateOne:async(filter,update)=>{const doc=docs.find(doc=>matches(doc,filter));if(doc)patch(doc,update.$set||{});return {modifiedCount:doc?1:0};}};
beforeAll(async()=>{
 const db=await import('../../worker/lib/db.js'),auth=await import('../../worker/lib/auth.js'),models=await import('../../worker/lib/models.js');
 jest.unstable_mockModule('../../worker/lib/db.js',()=>({...db,connectDb:async()=>{},withMongoRetry:async(_env,fn)=>fn()}));
 jest.unstable_mockModule('../../worker/lib/auth.js',()=>({...auth,getOptionalUserFromRequest:async()=>({userId})}));
 jest.unstable_mockModule('../../worker/lib/paid-feature-access.js',()=>({PAID_FEATURE_ACCESS_USER_PROJECTION:{},canAccessPaidFeature:async()=>({allowed:false,reason:'PAYMENT_REQUIRED'})}));
 jest.unstable_mockModule('../../worker/lib/nakshatra-paid-access.js',()=>withSettle({verifyPerUsePayment:async(_env,input)=>{proofs.push(input);return {proven:mode==='denied'?false:true,source:mode};}}));
 jest.unstable_mockModule('../../worker/lib/models.js',()=>({...models,ServiceExecutionTransaction:model,PaidExecutionRecord:{findOne:()=>query(revoked?{}:null)},Payment:{findOne:()=>query(null)},PointHistory:{findOne:()=>query(null)},MonthlyCreditLedger:{findOne:()=>query(null)}}));
 jest.unstable_mockModule('../../worker/lib/gemini.js',()=>({callGeminiText:(...args)=>provider(...args)}));
 ({handleDreamRoutes:route}=await import('../../worker/routes/dream.js'));
});
let proofs=[];
beforeEach(()=>{docs=[];revoked=false;userId=owner;fault=null;lost=false;mode='pass';proofs=[];
 provider=jest.fn(async(_env,prompt,options)=>{expect(options.timeoutMs).toBeLessThanOrEqual(45000);expect(options.fallbackToWorkersAI).toBe(false);expect(options.thinkingBudget).toBe(0);
 const evidenceHash=prompt.match(/evidenceHash":"([a-f0-9]{64})/)?.[1],label=prompt.split('[이번 호출]\n')[1].split('\n')[0].replace(/[.!?]/g,'');
 return {ok:true,provider:'gemini',text:JSON.stringify({evidenceHash,body:Array.from({length:25},(_,i)=>`${label} ${i}번째 관찰에서는 꿈의 장면과 마음의 리듬을 함께 살펴보며 안정과 회복의 조건을 확인할 수 있습니다. ${label} ${i}번째 성찰은 현실에서 경험한 감정과 꿈속 표현의 차이를 기록하고 여러 가능한 의미를 비교해 보는 방법입니다.`).join('\n\n')})};
 });external=jest.spyOn(globalThis,'fetch').mockImplementation(()=>{throw Error('external fetch forbidden');});
});
afterEach(()=>{expect(external).not.toHaveBeenCalled();external.mockRestore();});
const original=()=>({requestId:'original-paid-dream',transactionId:'paid-'+mode,dreamText:'따뜻한 봄 햇살 아래에서 친구를 만나 행복하고 평온했던 꿈입니다.',intake:{desiredOutcome:'마음을 이해하기',relationshipContext:'오래된 친구'}});
const post=body=>route(new Request('https://mock.test/api/dream/psycho-analysis',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),{});
const start=()=>post(original()),resume=()=>post({resumeResultId:docs[0].executionKey});
async function finish(){let response;for(let i=0;i<8;i++){response=await resume();if(response.status!==202)break;}return response;}
test.each(['pass','monthly','single'])('%s creates five saved chapters and reopens without new generation',async access=>{
 mode=access;expect((await start()).status).toBe(202);const response=await finish();expect(response.status).toBe(200);const data=await response.json();expect(data).toMatchObject({status:'completed',saved:true,quality:{ok:true,fallbackUsed:false}});expect(data.chapters).toHaveLength(5);expect(data.record.markdown).toContain('Chapter 5. 현실 조언과 치유의 방향');expect(provider).toHaveBeenCalledTimes(10);expect((await start()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(10);expect(proofs.every(proof=>proof.requestId==='original-paid-dream'&&proof.coinPrice===50)).toBe(true);
});
test.each(['pass','monthly','single'].flatMap(mode=>['throw','null','confirm'].map(fault=>[mode,fault])))('%s final save %s reuses all chapters without regeneration',async(access,fail)=>{
 mode=access;await start();fault={kind:fail};const response=await finish();expect(response.status).toBe(503);expect(await response.json()).toMatchObject({reason:'RESULT_STORAGE_UNAVAILABLE',retryable:true,ok:false,resultId:docs[0].executionKey});const calls=provider.mock.calls.length;expect((await finish()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(calls);
});
test.each(['throw','null','confirm'])('checkpoint %s stops before any provider call',async fail=>{
 fault={kind:fail,metadata:true};expect((await start()).status).toBe(503);expect(provider).not.toHaveBeenCalled();expect((await resume()).status).toBe(202);
});
test.each(['short','missing','wrong-facts','interrupted','mock'])('%s chapter remains pending while valid parts are preserved',async fail=>{
 const base=provider.getMockImplementation();provider.mockImplementationOnce(async(...args)=>{if(fail==='interrupted')throw Error('network lost');const ai=await base(...args),value=JSON.parse(ai.text);if(fail==='short')value.body='짧음';if(fail==='missing')delete value.body;if(fail==='wrong-facts')value.evidenceHash='wrong';if(fail==='tone')value.body=value.body.replaceAll('안정과 회복','불안과 붕괴');return {...ai,truncated:fail==='truncated',isMock:fail==='mock',text:JSON.stringify(value)};});
 expect((await start()).status).toBe(202);expect(Object.keys(docs[0].metadata.paidNarrative.parts)).toHaveLength(3);expect((await finish()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(11);
});
test('owner, input, revoked payment and rejected new/resumed access are enforced',async()=>{
 mode='denied';expect((await start()).status).toBe(402);expect(provider).not.toHaveBeenCalled();mode='pass';await start();userId='other';expect((await resume()).status).toBe(404);userId=owner;expect((await post({...original(),dreamText:'달라진 꿈의 내용을 적어 봅니다.'})).status).toBe(409);mode='denied';expect((await resume()).status).toBe(402);mode='pass';revoked=true;expect((await resume()).status).toBe(403);expect(provider).toHaveBeenCalledTimes(4);
});
test('server pending lookup, original locale and concurrent requests preserve the same four provider calls',async()=>{
 const {runWithAiLocale,getAmbientAiLocale}=await import('../../worker/lib/ai-locale-context.js');let release;const pause=new Promise(resolve=>{release=resolve;}),base=provider.getMockImplementation(),locales=[];provider.mockImplementation(async(...args)=>{locales.push(getAmbientAiLocale());await pause;return base(...args);});const first=runWithAiLocale('ja',start);for(let i=0;i<100&&provider.mock.calls.length<4;i++)await new Promise(resolve=>setImmediate(resolve));expect((await start()).status).toBe(202);release();await first;expect(locales).toEqual(['ja','ja','ja','ja']);const response=await route(new Request('https://mock.test/api/dream/psycho-result'),{});expect(response.status).toBe(202);expect((await response.json()).record.markdown).toContain('Chapter 1.');expect(provider).toHaveBeenCalledTimes(4);
});
test('unknown interruption has a per-part two-call limit without false completion or refund',async()=>{
 provider.mockImplementation(async()=>({ok:false}));await start();for(let i=0;i<10;i++)await resume();expect(provider).toHaveBeenCalledTimes(20);expect(Object.values(docs[0].metadata.paidNarrative.attempts).every(count=>count===2)).toBe(true);expect(docs[0].status).toBe('pending');expect(docs[0].premiumStatus).toBe('generating');
});

test('provider model override, bounded timeout and original intake survive checkpointing',async()=>{
 const response=await route(new Request('https://mock.test/api/dream/psycho-analysis',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(original())}),{DREAM_PSYCHO_GEMINI_MODEL:'configured-model',DREAM_PSYCHO_PROVIDER_TIMEOUT_MS:999999});
 expect(response.status).toBe(202);expect(provider.mock.calls[0][1]).toContain('오래된 친구');expect(provider.mock.calls[0][2]).toMatchObject({model:'configured-model',timeoutMs:45000,thinkingBudget:0,maxOutputTokens:9500});
});

test.each(['short-readable','truncated','tone','json-tail','missing-hash'])('%s text completes with only the ten initial parts',async fail=>{
 const base=provider.getMockImplementation();provider.mockImplementationOnce(async(...args)=>{const ai=await base(...args),value=JSON.parse(ai.text);
 if(fail==='short-readable')value.body=value.body.slice(0,value.body.indexOf('。')+1)||'지금 마음에 남아 있는 장면을 떠올리고 그때 느낀 감정을 천천히 적어 보세요. 꿈에서 느낀 긴장과 현실의 고민이 연결되는 지점을 살피면 다음 선택에 도움이 됩니다.';
 if(fail==='tone')value.body=value.body.replaceAll('안정과 회복','불안과 붕괴');if(fail==='missing-hash')delete value.evidenceHash;
 const text=JSON.stringify(value);return {...ai,truncated:fail==='truncated',text:fail==='json-tail'?text.slice(0,-1):text};});
 await start();expect((await finish()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(10);
});
test('a markdown heading inside a part body is not saved, and later parts get the earlier gist',async()=>{
 const base=provider.getMockImplementation();provider.mockImplementation(async(...args)=>{const response=await base(...args),value=JSON.parse(response.text),paragraphs=value.body.split('\n\n');paragraphs.splice(3,0,'### 3. 꿈이 보여 주는 관계의 거리');value.body=paragraphs.join('\n\n');return {...response,text:JSON.stringify(value)};});
 await start();expect((await finish()).status).toBe(200);const {parts}=docs[0].metadata.paidNarrative;
 for(const body of Object.values(parts))expect(body).not.toMatch(/^#{1,6}\s/m);
 expect(provider.mock.calls.at(-1)[1]).toContain('[앞 부분 요지]');
});
test('part targets add up to about 12,000–14,000 chars for a 5,000-won product',async()=>{
 const {seedDreamPsychoNarrative}=await import('../../worker/routes/dream.js');const {tasks}=seedDreamPsychoNarrative(original());
 const total=tasks.reduce((sum,task)=>sum+task.minChars,0);expect(total).toBeGreaterThanOrEqual(12000);expect(total).toBeLessThanOrEqual(14000);
});

// 2026-12-17 2-5b: 성향 먼저(answer-voice-v6). 옛 판 해시는 2-5b 직전 소스(f2cfe6ed4a)로 만든 지시문에서 쟀다.
describe('성향 먼저(2026-12-17 2-5b)',()=>{
 const sha=value=>createHash('sha256').update(JSON.stringify(value).replace(/[a-f0-9]{64}/g,'H')).digest('hex');
 const seen=()=>provider.mock.calls.map(([,prompt,options])=>[prompt,options.systemPrompt]);
 test('스위치가 꺼졌을 때 시작한 기록의 지시문은 바꾸기 전과 글자까지 같다',async()=>{
  await start();expect(provider).toHaveBeenCalledTimes(4);expect(sha(seen())).toBe('710d4874fb20003720b885fb5f3b285f2d77ceca0cef10e627557f047063524c');
 });
 const ON={TRAIT_PROFILE_V2:'dream'},V6='[알아봐 주기 상담 계약 answer-voice-v6]';
 const postIn=(env,body)=>route(new Request('https://mock.test/api/dream/psycho-analysis',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),env);
 const resumeIn=env=>postIn(env,{resumeResultId:docs[0].executionKey});
 test('스위치를 켜면 새 해몽은 꿈이 비추는 지금의 마음을 먼저 알아본다',async()=>{
  await postIn(ON,original());const [prompt,system]=seen()[0];
  expect(system).toContain(V6);expect(prompt).toContain('[알아봐 주기 근거 — 꿈이 비추는 지금의 마음]');expect(prompt).toContain('꿈의 정서: 기쁨이 앞선 꿈');
  expect(prompt).toContain('그 장면이 비추는 지금의 마음');expect(docs[0].metadata.paidNarrative.answerVoice).toBe('answer-voice-v6');
 });
 test('판은 시작할 때 정해지고 재개할 때 스위치를 다시 읽지 않는다',async()=>{
  provider.mockImplementationOnce(async()=>({ok:false}));await postIn({},original());provider.mockClear();await resumeIn(ON);expect(seen()[0][1]).not.toContain(V6);
  docs=[];provider.mockImplementationOnce(async()=>({ok:false}));await postIn(ON,original());provider.mockClear();await resumeIn({});expect(seen()[0][1]).toContain(V6);
 });
});
