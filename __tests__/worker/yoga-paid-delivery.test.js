/** @jest-environment node */
import { jest } from '@jest/globals';
import { createHash } from "node:crypto";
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
 jest.unstable_mockModule('../../worker/lib/auth.js',()=>({...auth,requireAuth:async()=>({userId})}));
 jest.unstable_mockModule('../../worker/lib/access-control.js',()=>({requirePremiumReportAccess:async(_env,_owner,_type,body)=>{proofs.push(body);return {ok:mode!=='denied',status:402};}}));
 jest.unstable_mockModule('../../worker/lib/models.js',()=>({...models,ServiceExecutionTransaction:model,PaidExecutionRecord:{findOne:()=>query(revoked?{}:null)},Payment:{findOne:()=>query(null)},PointHistory:{findOne:()=>query(null)},MonthlyCreditLedger:{findOne:()=>query(null)}}));
 jest.unstable_mockModule('../../worker/lib/gemini.js',()=>({callGeminiText:(...args)=>provider(...args)}));
 const tossModels=await import('../../worker/toss/models.js');
 jest.unstable_mockModule('../../worker/toss/models.js',()=>({...tossModels,TossNativeConsultation:{findOne:filter=>query(nativeRows.find(row=>matches(row,filter))||null)}}));
 jest.unstable_mockModule('../../worker/toss/native-tea.js',()=>({
   nativeOwnerFilter:(auth,service)=>({nativeService:service,identityId:auth._id,ownerId:auth.ownerId,environment:auth.environment}),
   prepareNativeConsultation:async()=>{throw Error('New sales unavailable');},
   verifiedIntent:async(_env,auth,row)=>nativeVerified(auth,row),
 }));
 ({handleYogaGuruRoutes:route}=await import('../../worker/routes/yoga-guru.js'));
});
let proofs=[];
let nativeRows=[],nativeVerified;

let duration=30;
function course(){return {course_metadata:{title:'맞춤 수련 안내',deity_theme:'고요한 성찰의 상징',duration_min:duration,intensity:'Beginner',focus_area:'몸과 마음의 이완',chakra_focus:'상징으로 살펴보는 주의 집중'},sequence:['Warmup','Asana','Pranayama','Relaxation'].map((type,i)=>({step_number:i+1,type,sanskrit_name:'Sukha practice '+i,english_name:'Guided practice '+i,duration_seconds:duration*15,instructions:Array.from({length:6},(_,j)=>`${i+1}단계 ${j+1}번째 안내에서는 움직임을 강요하지 않고 편안한 범위에서 자신의 상태를 관찰하세요. ${i+1}단계 ${j+1}번째 감각을 살피며 불편하면 쉬고 자연스러운 호흡으로 돌아옵니다.`),breathing_guide:i+'단계에서 편안한 자연 호흡',benefits_physical:i+'단계에서 긴장을 살펴보는 연습',benefits_spiritual:i+'단계에서 주의를 모으는 상징',caution:i+'단계에서도 불편하면 중단하세요.',visual_cue_ui:i+'단계의 차분한 시각적 안내'})),closing_mantra:'고요한 마음으로 수련을 마무리합니다.'};}
beforeEach(()=>{docs=[];revoked=false;userId=owner;fault=null;lost=false;mode='pass';proofs=[];duration=30;provider=jest.fn(async(_env,_prompt,options)=>{expect(options.timeoutMs).toBeLessThanOrEqual(45000);expect(options.fallbackToWorkersAI).toBe(false);return {ok:true,provider:'gemini',text:JSON.stringify(course())};});external=jest.spyOn(globalThis,'fetch').mockImplementation(()=>{throw Error('external fetch forbidden');});});
afterEach(()=>{expect(external).not.toHaveBeenCalled();external.mockRestore();});
const original=()=>({requestId:'original-paid-yoga',transactionId:'paid-'+mode,systemPrompt:'개인화 코스를 JSON으로 만들어 주세요.',userPrompt:duration+'분 수련을 차분하게 안내해 주세요.',duration});
const post=body=>route(new Request('https://mock.test/api/yoga-guru',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),{});
const start=()=>post(original()),resume=()=>post({resumeResultId:docs[0].executionKey});
test.each(['pass','monthly','single'].flatMap(pay=>[30,60].map(minutes=>[pay,minutes])))('%s %i-minute course is saved and reopened without another provider',async(pay,minutes)=>{mode=pay;duration=minutes;const result=await start();expect(result.status).toBe(200);const data=await result.json();expect(data.saved).toBe(true);expect(data.course_metadata.duration_min).toBe(minutes);expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(1);expect(proofs.every(p=>p.requestId===original().requestId)).toBe(true);});
test.each(['pass','monthly','single'].flatMap(pay=>['throw','null','confirm'].map(kind=>[pay,kind])))('%s final storage %s preserves the course',async(pay,kind)=>{mode=pay;fault={kind};const result=await start();expect(result.status).toBe(503);expect(await result.json()).toMatchObject({ok:false,retryable:true,reason:'RESULT_STORAGE_UNAVAILABLE'});expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(1);});
test.each(['throw','null','confirm'])('checkpoint %s prevents any provider call',async kind=>{fault={kind,metadata:true};expect((await start()).status).toBe(503);expect(provider).not.toHaveBeenCalled();expect((await resume()).status).toBe(200);});
test.each(['missing','duration','order','interrupted','mock'])('%s is never presented as a fallback course',async kind=>{provider.mockImplementationOnce(async()=>{if(kind==='interrupted')throw Error('lost');const value=course();if(kind==='short')value.sequence.forEach(step=>step.instructions=['짧은 안내','아주 짧음']);if(kind==='missing')delete value.sequence[0].caution;if(kind==='duration')value.sequence[0].duration_seconds++;if(kind==='order')value.sequence[0].type='Asana';return {ok:true,truncated:kind==='truncated',isMock:kind==='mock',text:JSON.stringify(value)};});const partial=await start();expect(partial.status).toBe(202);expect((await partial.json()).source).toBe('pending');expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(2);});
test('owner, original request and payment revocation are checked again',async()=>{mode='denied';expect((await start()).status).toBe(402);expect(provider).not.toHaveBeenCalled();mode='pass';await start();userId='other';expect((await resume()).status).toBe(404);userId=owner;expect((await post({...original(),userPrompt:'다른 코스'})).status).toBe(409);revoked=true;expect((await resume()).status).toBe(403);expect(provider).toHaveBeenCalledTimes(1);});
test('concurrent requests and a different UI locale reuse the original course',async()=>{const {runWithAiLocale,getAmbientAiLocale}=await import('../../worker/lib/ai-locale-context.js');let release;const hold=new Promise(resolve=>release=resolve),base=provider.getMockImplementation(),locales=[];provider.mockImplementation(async(...args)=>{locales.push(getAmbientAiLocale());await hold;return base(...args);});const first=runWithAiLocale('ja',start);for(let i=0;i<100&&!provider.mock.calls.length;i++)await new Promise(resolve=>setImmediate(resolve));expect((await start()).status).toBe(202);release();expect((await first).status).toBe(200);expect(locales).toEqual(['ja']);expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(1);});
test('two interruptions remain recoverable without false completion or refund',async()=>{provider.mockResolvedValue({ok:false});await start();for(let i=0;i<5;i++)await resume();expect(provider).toHaveBeenCalledTimes(2);expect(docs[0].status).toBe('pending');});

test.each(['short','truncated','json-tail'])('%s usable course is saved on its first generation',async kind=>{
 provider.mockImplementationOnce(async()=>{const value=course();if(kind==='short')value.sequence.forEach((step,i)=>step.instructions=[`${i+1}단계에서는 편안한 범위에서 천천히 움직여 보세요.`,`${i+1}단계 중 불편하면 쉬면서 자연스러운 호흡을 유지해 주세요.`]);const text=JSON.stringify(value);return {ok:true,truncated:kind!=='short',text:kind==='json-tail'?text.slice(0,-1):text};});
 expect((await start()).status).toBe(200);expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(1);
});
test('a course cut at the token limit retries once with a doubled budget',async()=>{
 const {capturePaidGenerationRaw}=await import('../../worker/lib/paid-generation-context.js');
 provider.mockImplementationOnce(async()=>{const text=JSON.stringify(course()).slice(0,400);capturePaidGenerationRaw(text);return {ok:true,provider:'gemini',truncated:true,finishReason:'MAX_TOKENS',text};});
 expect((await start()).status).toBe(202);expect((await resume()).status).toBe(200);
 expect(provider.mock.calls.map(call=>call[2].maxOutputTokens)).toEqual([8192,16384]);
});

test.each([30,60])('Toss %i-minute original prompt, one delivery, resumed read and service/owner isolation',async minutes=>{
 const {yogaContract,readNativeYoga,nativeYogaLibraryItem}=await import('../../worker/toss/native-yoga.js');
 const {assertNativeIntent}=await import('../../worker/toss/native-consultation.js');
 const prompts=(await import('../../js/core/yoga-guru-prompts.js')).default;
 duration=minutes;
 const auth={_id:'identity-a',ownerId:owner,userId:owner,environment:'sandbox'};
 const input={mood:'테스트로 조용한 코스를 원해요.',duration,requestId:'yoga-01234567-89ab-cdef-0123-456789abcdef'};
 const {contract}=await yogaContract(input);
 await expect(yogaContract({...input,systemPrompt:'unsafe override'})).rejects.toMatchObject({code:'INVALID_INPUT'});
 const id='f'.repeat(64),orderId='native-yoga-payment';
 nativeRows=[{...contract,_id:id,input,identityId:auth._id,ownerId:owner,nativeService:'yoga',environment:'sandbox',orderId,status:'paid'}];
 nativeVerified=(session,row)=>{assertNativeIntent(row,session);if(row.orderId!==orderId||revoked)throw Error('ORDER_REVOKED');};
 const purchase={_id:orderId,requestId:id,featureKey:contract.featureKey,nativeService:'yoga',identityId:auth._id,ownerId:owner,environment:'sandbox'};
 const state=async generate=>(await readNativeYoga({},auth,id,generate)).json();
 expect((await state(false)).status).toBe('generating');
 expect(provider).not.toHaveBeenCalled();
 expect((await nativeYogaLibraryItem({},auth,purchase)).state).toBe('PENDING');
 fault={kind:'throw'};await expect(state(true)).rejects.toMatchObject({code:'RESULT_STORAGE_UNAVAILABLE'});
 expect((await state(true)).status).toBe('completed');
 const complete=await state(false);
 expect(complete.sequence).toHaveLength(4);
 expect(complete.course_metadata.duration_min).toBe(minutes);
 expect(provider.mock.calls[0][1]).toContain(prompts.buildSystemPrompt());
 expect(provider.mock.calls[0][1]).toContain(prompts.buildUserPrompt(input.mood,minutes));
 expect(await nativeYogaLibraryItem({},auth,purchase)).toMatchObject({state:'COMPLETED',href:'/yoga-guru?resultId='+id});
 expect((await resume()).status).toBe(404);
 await expect(readNativeYoga({},{...auth,ownerId:'owner-b',userId:'owner-b'},id,false)).rejects.toMatchObject({code:'RESULT_NOT_FOUND'});
 await expect(nativeYogaLibraryItem({},auth,{...purchase,nativeService:'nakshatra'})).rejects.toMatchObject({code:'RESULT_NOT_FOUND'});
 revoked=true;await expect(state(false)).rejects.toThrow('ORDER_REVOKED');
 expect(provider).toHaveBeenCalledTimes(1);
});

// 2026-12-17 2-5b: 성향 먼저(answer-voice-v6). 옛 판 해시는 2-5b 직전 소스(f2cfe6ed4a)로 만든 지시문에서 쟀다.
describe('성향 먼저(2026-12-17 2-5b)',()=>{
 const sha=value=>createHash('sha256').update(JSON.stringify(value).replace(/[a-f0-9]{64}/g,'H')).digest('hex');
 const seen=()=>provider.mock.calls.map(([,prompt,options])=>[prompt,options.systemPrompt??null]);
 const ownState=()=>original();
 test('스위치가 꺼졌을 때 시작한 기록의 지시문은 바꾸기 전과 글자까지 같다',async()=>{
  const mood={...ownState(),userPrompt:'수련자의 현재 상태: "어깨가 뭉치고 잠을 설쳤어요"\n\n선택한 코스: 30분 코스'};
  await start();docs=[];await post(mood);expect(provider).toHaveBeenCalledTimes(2);expect(sha(seen())).toBe('18cf9fb6981d7427bdac773d66e139713aa82a687ddc8c91263e4ea1e7fe7c98');
 });
 const ON={TRAIT_PROFILE_V2:'yoga-guru'};
 const postIn=(env,body)=>route(new Request('https://mock.test/api/yoga-guru',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),env);
 const moodBody=()=>({...ownState(),userPrompt:'수련자의 현재 상태: "어깨가 뭉치고 잠을 설쳤어요"\n\n선택한 코스: 30분 코스'});
 test('스위치를 켜면 몸 상태를 적은 새 코스만 첫 Warmup 에서 그 상태를 알아봐 준다',async()=>{
  await postIn(ON,moodBody());expect(seen()[0][0]).toContain('[알아봐 주기 근거 — 수련자가 적은 지금의 몸 상태]');expect(seen()[0][0]).toContain('어깨가 뭉치고 잠을 설쳤어요');
  expect(docs[0].metadata.paidNarrative.answerVoice).toBe('answer-voice-v6');
  docs=[];provider.mockClear();await postIn(ON,original());expect(seen()[0][0]).not.toContain('[알아봐 주기 근거');expect(docs[0].metadata.paidNarrative).not.toHaveProperty('answerVoice');
 });
 test('판은 시작할 때 정해지고 재개할 때 스위치를 다시 읽지 않는다',async()=>{
  const resumeIn=env=>postIn(env,{resumeResultId:docs[0].executionKey});
  provider.mockImplementationOnce(async()=>({ok:false}));await postIn({},moodBody());provider.mockClear();await resumeIn(ON);expect(seen()[0][0]).not.toContain('[알아봐 주기 근거');
  docs=[];provider.mockImplementationOnce(async()=>({ok:false}));await postIn(ON,moodBody());provider.mockClear();await resumeIn({});expect(seen()[0][0]).toContain('[알아봐 주기 근거');
 });
});
