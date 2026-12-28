/** @jest-environment node */
import { jest } from '@jest/globals';
// Stress fixture: preserve multi-part storage/lease failures at the former batch width.
// Production's one-part contract is covered by paid-llm-sequential.test.js.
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
 jest.unstable_mockModule('../../worker/lib/auth.js',()=>({...auth,requireAuth:async()=>({userId})}));
 jest.unstable_mockModule('../../worker/lib/access-control.js',()=>({requirePremiumReportAccess:async(_env,_owner,_type,body)=>{proofs.push(body);return {ok:mode!=='denied',status:402};}}));
 jest.unstable_mockModule('../../worker/lib/models.js',()=>({...models,ServiceExecutionTransaction:model,PaidExecutionRecord:{findOne:()=>query(revoked?{}:null)},Payment:{findOne:()=>query(null)},PointHistory:{findOne:()=>query(null)},MonthlyCreditLedger:{findOne:()=>query(null)}}));
 jest.unstable_mockModule('../../worker/lib/gemini.js',()=>({callGeminiText:(...args)=>provider(...args)}));
 ({handleOracleRoutes:route}=await import('../../worker/routes/oracle.js'));
});
let proofs=[];
beforeEach(()=>{docs=[];revoked=false;userId=owner;fault=null;lost=false;mode='pass';proofs=[];
 provider=jest.fn(async(_env,prompt,options)=>{expect(options.timeoutMs).toBeLessThanOrEqual(45000);expect(options.fallbackToWorkersAI).toBe(false);
 const evidenceHash=prompt.match(/evidenceHash":"([a-f0-9]{64})/)?.[1],label=prompt.split('[이번 호출 범위] ')[1].split('\n')[0];
 return {ok:true,provider:'gemini',text:JSON.stringify({evidenceHash,body:Array.from({length:65},(_,i)=>`${label} ${i}번째 해석은 세 형상의 관계에 비추어 지금의 선택을 검토하는 과정이며 확정된 사건을 예언하지 않습니다. ${label} ${i}번째 관찰에서는 생활 속 조건과 실천의 결과를 기록하며 자신에게 맞는 방향을 선택할 수 있습니다.`).join('\n\n')})};
 });external=jest.spyOn(globalThis,'fetch').mockImplementation(()=>{throw Error('external fetch forbidden');});
});
afterEach(()=>{expect(external).not.toHaveBeenCalled();external.mockRestore();});
const original=()=>({requestId:'original-paid-geomancy',transactionId:'paid-'+mode,question:'어떤 선택을 하는 것이 좋을까요?',theme:'sultan',cards:{judge:{english:'Fortuna Major',korean:'대길',meaning:'꾸준한 성장'},cause:{english:'Via',korean:'길'},flow:{english:'Populus',korean:'군중'}}});
const post=body=>route(new Request('https://mock.test/api/oracle/geomancy',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),{});
const start=()=>post(original()),resume=()=>post({resumeResultId:docs[0].executionKey});
const finish=async()=>{let result;for(let i=0;i<4;i++){result=await resume();if(result.status===200)return result;}return result;};
test.each(['timeout','short','shorter','repeated','cross-part','truncated','wrong-evidence','empty','mock','malformed'])('a usable first response never purchases a %s repair',async failure=>{
 const good=provider.getMockImplementation();
 let firstId, saved;
 provider.mockImplementation(async(...args)=>{
  const response=await good(...args), value=JSON.parse(response.text);
  const id=args[1].split('[이번 호출 범위] ')[1].split(':')[0];
  firstId ||= id;
  if(id===firstId){
   if(saved && failure==='timeout') throw Error('timeout');
   if(saved && failure==='repeated') return {...response,text:JSON.stringify({...value,body:value.body+'\n\n'+value.body})};
   if(saved && failure==='cross-part') return {...response,text:JSON.stringify({...value,body:Object.values(docs[0].metadata.paidNarrative.parts)[0]})};
   if(saved && failure==='truncated') return {...response,truncated:true};
   if(saved && failure==='wrong-evidence') return {...response,text:JSON.stringify({...value,evidenceHash:'wrong'})};
   if(saved && failure==='empty') return {...response,text:JSON.stringify({...value,body:''})};
   if(saved && failure==='mock') return {...response,isMock:true};
   if(saved && failure==='malformed') return {...response,text:'{'};
   value.body=value.body.split('\n\n').slice(0,saved && failure==='shorter'?2:10).join('\n\n');
   saved ||= value.body;
  }
  return {...response,text:JSON.stringify(value)};
 });
 await start();
 expect(docs[0].metadata.paidNarrative.parts[firstId]).toBe(saved);
 const result=await finish();
 expect(result.status).toBe(200);
 expect(docs[0].metadata.paidNarrative.parts[firstId]).toBe(saved);
 expect(provider).toHaveBeenCalledTimes(7);
 expect(docs[0].metadata.paidNarrative.attempts[firstId]).toBe(1);
});
test('a saved legacy short draft is adopted before any new generation',async()=>{
 const good=provider.getMockImplementation();let firstId;
 provider.mockImplementation(async(...args)=>{
  const response=await good(...args),value=JSON.parse(response.text),id=args[1].split('[이번 호출 범위] ')[1].split(':')[0];
  firstId ||= id;
  if(id===firstId)value.body=value.body.split('\n\n').slice(0,10).join('\n\n');
  return {...response,text:JSON.stringify(value)};
 });
 await start();
 // Simulate a draft written by the former policy.
 docs[0].metadata.paidNarrative.drafts={[firstId]:docs[0].metadata.paidNarrative.parts[firstId]};
 delete docs[0].metadata.paidNarrative.parts[firstId];
 expect((await resume()).status).toBe(200);
 expect(docs[0].metadata.paidNarrative.attempts[firstId]).toBe(1);
 expect(docs[0].metadata.paidNarrative.parts[firstId]).toBeTruthy();
 expect(provider).toHaveBeenCalledTimes(7);
});
test('an overlapping complete stored draft remains deliverable without another editorial repair',async()=>{
 const good=provider.getMockImplementation();let firstId,saved;
 provider.mockImplementation(async(...args)=>{
  const response=await good(...args),value=JSON.parse(response.text),id=args[1].split('[이번 호출 범위] ')[1].split(':')[0];
  firstId ||= id;
  if(id===firstId){value.body=value.body.split('\n\n').slice(0,10).join('\n\n');saved=value.body;}
  return {...response,text:JSON.stringify(value)};
 });
 await start();
 // A different part may have been accepted after this draft was checkpointed.
 saved=Object.entries(docs[0].metadata.paidNarrative.parts).find(([id])=>id!==firstId)[1];
 docs[0].metadata.paidNarrative.drafts[firstId]=saved;
 delete docs[0].metadata.paidNarrative.parts[firstId];
 expect((await finish()).status).toBe(200);
 expect(docs[0].metadata.paidNarrative.parts[firstId]).toBe(saved);
 expect(docs[0].metadata.paidNarrative.attempts[firstId]).toBe(1);
});
test.each(['wrong-evidence','empty','unfinished','mock','malformed'])('two %s responses without a valid draft still require review',async invalid=>{
 const good=provider.getMockImplementation();let firstId;
 provider.mockImplementation(async(...args)=>{
  const response=await good(...args),value=JSON.parse(response.text),id=args[1].split('[이번 호출 범위] ')[1].split(':')[0];
  firstId ||= id;
  if(id!==firstId)return response;
  if(invalid==='truncated')return {...response,truncated:true};
  if(invalid==='mock')return {...response,isMock:true};
  if(invalid==='malformed')return {...response,text:'{'};
  if(invalid==='wrong-evidence')value.evidenceHash='wrong';
  if(invalid==='empty')value.body='';
  if(invalid==='repeated')value.body+='\n\n'+value.body;
  if(invalid==='unfinished')value.body='계산된 근거를 살펴보면 아직';
  return {...response,text:JSON.stringify(value)};
 });
 await start();await resume();const result=await resume();
 expect(result.status).toBe(202);
 expect(await result.json()).toMatchObject({retryable:false,reviewRequired:true});
 expect(docs[0].metadata.paidNarrative.attempts[firstId]).toBe(2);
 expect(docs[0].metadata.paidNarrative.parts[firstId]).toBeUndefined();
 expect(docs[0].metadata.paidNarrative.drafts?.[firstId]).toBeUndefined();
 await resume();expect(provider).toHaveBeenCalledTimes(8);
});
test('a complete saved set below its target delivers without length regeneration',async()=>{
 await start();
 const state=docs[0].metadata.paidNarrative;
 for(const task of state.tasks)state.parts[task.id]=`${task.id}의 근거를 확인합니다.\n\n조건에 맞춰 선택하세요.`;
 const response=await resume();
 expect(response.status).toBe(200);
 expect(await response.json()).toMatchObject({status:'completed',saved:true});
 expect(docs[0].premiumStatus).toBe('completed');
});
test('an expired worker cannot commit late provider results even before another owner claims',async()=>{
 const good=provider.getMockImplementation();
 provider.mockImplementation(async(...args)=>{const response=await good(...args);docs[0].lock.until=new Date(0);return response;});
 expect((await start()).status).toBe(503);
 expect(Object.keys(docs[0].metadata.paidNarrative.parts)).toHaveLength(0);
 expect(docs[0].premiumStatus).not.toBe('completed');
});
test.each(['pass','monthly','single'])('%s saves and reopens all seven parts without regeneration',async pay=>{mode=pay;expect((await start()).status).toBe(202);const result=await finish();expect(result.status).toBe(200);const data=await result.json();expect(data.saved).toBe(true);expect(data.source).toBe('gemini');expect(provider).toHaveBeenCalledTimes(7);expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(7);expect(proofs.every(p=>p.requestId===original().requestId)).toBe(true);});
test.each(['pass','monthly','single'].flatMap(pay=>['throw','null','confirm'].map(kind=>[pay,kind])))('%s final storage %s retains generated parts',async(pay,kind)=>{mode=pay;await start();fault={kind};const failed=await resume();expect(failed.status).toBe(503);expect(await failed.json()).toMatchObject({ok:false,retryable:true,reason:'RESULT_STORAGE_UNAVAILABLE',resultId:docs[0].executionKey});expect((await finish()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(7);});
test.each(['throw','null','confirm'])('checkpoint %s stops before provider',async kind=>{fault={kind,metadata:true};expect((await start()).status).toBe(503);expect(provider).not.toHaveBeenCalled();expect((await resume()).status).toBe(202);});
test.each(['short','missing','wrong-facts','truncated','interrupted','mock'])('%s never becomes a completed fallback',async kind=>{const base=provider.getMockImplementation();provider.mockImplementationOnce(async(...args)=>{if(kind==='interrupted')throw Error('lost');const ai=await base(...args),value=JSON.parse(ai.text);if(kind==='short')value.body='짧음';if(kind==='missing')delete value.body;if(kind==='wrong-facts')value.evidenceHash='wrong';return {...ai,truncated:kind==='truncated',isMock:kind==='mock',text:JSON.stringify(value)};});expect((await start()).status).toBe(202);expect(Object.keys(docs[0].metadata.paidNarrative.parts)).toHaveLength(3);expect((await finish()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(8);});
test('original owner, input and revoked/denied evidence are enforced',async()=>{mode='denied';expect((await start()).status).toBe(402);expect(provider).not.toHaveBeenCalled();mode='pass';await start();userId='other';expect((await resume()).status).toBe(404);userId=owner;expect((await post({...original(),question:'변경한 질문입니다.'})).status).toBe(409);mode='denied';expect((await resume()).status).toBe(402);mode='pass';revoked=true;expect((await resume()).status).toBe(403);expect(provider).toHaveBeenCalledTimes(4);});
test('concurrent original requests share a lease and retain original locale',async()=>{const {runWithAiLocale,getAmbientAiLocale}=await import('../../worker/lib/ai-locale-context.js');let release;const hold=new Promise(resolve=>release=resolve),base=provider.getMockImplementation(),locales=[];provider.mockImplementation(async(...args)=>{locales.push(getAmbientAiLocale());await hold;return base(...args);});const first=runWithAiLocale('ja',start);for(let i=0;i<100&&provider.mock.calls.length<4;i++)await new Promise(resolve=>setImmediate(resolve));expect((await start()).status).toBe(202);release();await first;expect(locales).toEqual(['ja','ja','ja','ja']);const pending=await route(new Request('https://mock.test/api/oracle/result'),{});expect(pending.status).toBe(202);expect((await pending.json()).locale).toBe('ja');expect(provider).toHaveBeenCalledTimes(4);});
test('provider interruptions have two attempts per part without false refund or completion',async()=>{provider.mockResolvedValue({ok:false});await start();for(let i=0;i<8;i++)await resume();expect(provider).toHaveBeenCalledTimes(14);expect(docs[0].status).toBe('pending');expect(Object.values(docs[0].metadata.paidNarrative.attempts).every(n=>n===2)).toBe(true);});
test('part prompts carry no whole-oracle schema, later parts get the earlier gist, and targets total ~9,000 chars',async()=>{
 await start();expect((await finish()).status).toBe(200);
 const prompts=provider.mock.calls.map(call=>call[1]);
 for(const prompt of prompts)expect(prompt).not.toMatch(/JSON 스키마|"keyJudgement"|"answer":""|최소 5~7문장/);
 expect(prompts.at(-1)).toContain('[앞 부분 요지]');
 const timing=prompts.find(p=>p.includes('[이번 호출 범위] timing:'));expect(timing).toContain('7일·21일·40일을 각각 하나의 점검 단계');expect(timing).toContain('종합 해석을 다시 쓰지 마세요');
 expect(timing).toContain('선택을 이어 갈 때와 다시 살필 신호');
 expect(timing).toContain('날짜별 숙제는 만들지 마세요');
 const total=docs[0].metadata.paidNarrative.tasks.reduce((sum,task)=>sum+task.minChars,0);
 expect(total).toBeGreaterThanOrEqual(12000);expect(total).toBeLessThanOrEqual(14000);
});
test('a part cut at the token limit retries once with a doubled budget',async()=>{
 const {capturePaidGenerationRaw}=await import('../../worker/lib/paid-generation-context.js');
 const good=provider.getMockImplementation();let firstId,cut=false;
 provider.mockImplementation(async(...args)=>{
  const id=args[1].split('[이번 호출 범위] ')[1].split(':')[0];firstId ||= id;
  if(id===firstId&&!cut){cut=true;const text='{"body":"끊긴 본문은 문장 중간에서';capturePaidGenerationRaw(text);return {ok:true,provider:'gemini',truncated:true,finishReason:'MAX_TOKENS',text};}
  return good(...args);
 });
 await start();expect((await finish()).status).toBe(200);
 const budgets=provider.mock.calls.map(call=>[call[1].split('[이번 호출 범위] ')[1].split(':')[0],call[2].maxOutputTokens]);
 expect(budgets.filter(([id])=>id===firstId).map(([,tokens])=>tokens)).toEqual([11000,22000]);
 expect(budgets.filter(([id])=>id!==firstId).every(([,tokens])=>tokens===11000)).toBe(true);
});
// The part's last allowed call keeps a cut answer up to its last complete sentence; a cut answer
// with no complete sentence still goes to review.
test.each([['a sentence','{"body":"세 형상은 서두르지 않고 바라는 조건과 지켜야 할 경계를 하나씩 차분하게 확인하며 움직이라고 말합니다. 두 번째 문장은 토큰 한도에서 끊겨',true],
 ['no sentence','{"body":"계산된 근거를 살펴보면 아직',false]])('a part cut twice with %s %#',async(_name,text,delivered)=>{
 const {capturePaidGenerationRaw}=await import('../../worker/lib/paid-generation-context.js');
 const good=provider.getMockImplementation();let firstId;
 provider.mockImplementation(async(...args)=>{const id=args[1].split('[이번 호출 범위] ')[1].split(':')[0];firstId ||= id;
  if(id===firstId){capturePaidGenerationRaw(text);return {ok:true,provider:'gemini',truncated:true,finishReason:'MAX_TOKENS',text};}return good(...args);});
 await start();const result=await finish();const state=docs[0].metadata.paidNarrative;
 expect(provider.mock.calls.filter(call=>call[1].includes(`[이번 호출 범위] ${firstId}:`)).map(call=>call[2].maxOutputTokens)).toEqual([11000,22000]);
 if(delivered){expect(result.status).toBe(200);expect(state.parts[firstId]).toBe('세 형상은 서두르지 않고 바라는 조건과 지켜야 할 경계를 하나씩 차분하게 확인하며 움직이라고 말합니다.');expect(docs[0].status).toBe('success');}
 else{expect(state.parts[firstId]).toBeUndefined();expect(state.attempts[firstId]).toBe(2);expect(docs[0].status).not.toBe('success');}
});
