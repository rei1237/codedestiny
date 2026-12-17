/** @jest-environment node */
import { withSettle } from "../fixtures/per-use-settle-mock.mjs";
import { jest } from '@jest/globals';
// Stress fixture: preserve multi-part storage/lease failures at the former batch width.
// Production's one-part contract is covered by paid-llm-sequential.test.js.
const timeoutPolicy = jest.requireActual('../../worker/lib/sync-llm-timeout.js');
jest.unstable_mockModule('../../worker/lib/sync-llm-timeout.js', () => ({ ...timeoutPolicy, PAID_LLM_PARTS_PER_REQUEST: 4 }));

let settleStuck, route, resumeOnServer, bindNative, nativeRecovery, docs, provider, accessMode, revoked, userId, fault, lost, fetchBlock, refunds, closes, executionMetadata, refundOutcome, webVerifications, executionInput, proofRef;
const user='64b7f2a1c3d4e5f601234567';
const clone=value=>structuredClone(value);
const get=(doc,key)=>key.split('.').reduce((value,key)=>value?.[key],doc);
function matches(doc,filter){return Object.entries(filter).every(([key,value])=>{
 if(key==='$or')return value.some(item=>matches(doc,item));const actual=get(doc,key);
 if(value&&typeof value==='object'&&!(value instanceof Date)){if('$exists'in value)return Boolean(actual!==undefined)===value.$exists;if('$in'in value)return value.$in.includes(actual);}
 return value===null?actual==null:JSON.stringify(actual)===JSON.stringify(value);
});}
const query=value=>({lean:async()=>clone(value),select(){return this;},sort(){return this;}});
function patch(doc,fields){for(const[key,value]of Object.entries(fields)){const keys=key.split('.'),end=keys.pop();let target=doc;for(const part of keys)target=target[part]??={};target[end]=clone(value);}
 if(doc.sections)doc.sections.forEach((section,i)=>{section._id='mongo-subdoc-'+i;});
 if(doc.character)doc.character._id='mongo-character';
}
const model={
 findOne:filter=>{if(lost){lost=false;return query(null);}return query(docs.find(doc=>matches(doc,filter))||null);},
 findOneAndUpdate:(filter,update,options={})=>{
  if(fault&&(fault.metadata?Boolean(update.$set?.llmMeta):update.$set?.status===fault.status)){const failure=fault;fault=null;if(failure.kind==='throw')throw Error('storage');if(failure.kind==='null')return query(null);if(failure.kind==='confirm')lost=true;}
  let doc=docs.find(doc=>matches(doc,filter));
  if(!doc&&options.upsert){doc={...clone(update.$setOnInsert),_id:'record'};docs.push(doc);}
  if(doc){patch(doc,update.$set||{});doc.updatedAt=new Date();}return query(doc||null);
 },
 updateOne:async(filter,update)=>{const doc=docs.find(doc=>matches(doc,filter));if(doc)patch(doc,update.$set||{});return {modifiedCount:doc?1:0};},
};
function prose(id){return Array.from({length:50},(_,n)=>`${id}의 ${n}번째 상황에서는 관계를 바라보는 관점과 감정을 표현하는 조건을 구체적으로 살펴봅니다. ${id}에서 ${n}번째 사례를 단정하지 않고 서로 다른 생활 리듬과 대화를 확인하는 행동을 제시합니다.`).join('\n\n');}
beforeAll(async()=>{
 const db=await import('../../worker/lib/db.js'),auth=await import('../../worker/lib/auth.js'),models=await import('../../worker/lib/models.js'),structured=await import('../../worker/lib/structured-consultation.js');
 jest.unstable_mockModule('../../worker/lib/db.js',()=>({...db,connectDb:async()=>{}}));
 jest.unstable_mockModule('../../worker/lib/auth.js',()=>({...auth,getOptionalUserFromRequest:async()=>({userId})}));
 jest.unstable_mockModule('../../worker/lib/nakshatra-paid-access.js',()=>withSettle({verifyPerUsePayment:async()=>{webVerifications++;return {proven:true,source:accessMode,...(accessMode==='pass'?{passRefund:docs.length?undefined:{cycleKey:'2026-10-01',cost:300}}:{transactionId:'original-'+accessMode}),...(proofRef?{paymentRef:proofRef}:{})};}}));
 jest.unstable_mockModule('../../worker/lib/models.js',()=>({...models,RelationshipBoundaryTest:model,
  PaidExecutionRecord:{findOne:()=>query(revoked?{}:null)},Payment:{findOne:()=>query(null)},PointHistory:{findOne:()=>query(null)},MonthlyCreditLedger:{findOne:()=>query(null)},
 }));
 jest.unstable_mockModule('../../worker/lib/structured-consultation.js',()=>({...structured,callGeminiJsonWithRetry:(...args)=>provider(...args)}));
 jest.unstable_mockModule('../../worker/lib/service-execution-task.js',()=>({startServiceExecution:async(_env,_user,input)=>{executionMetadata=input.metadata;executionInput=input;return {};},completeServiceExecution:async()=>{expect(docs[0].status).toBe('completed');closes++;},failServiceExecution:async()=>{expect(docs[0].status).toBe('generation_failed');refunds++;return refundOutcome;}}));
 jest.unstable_mockModule('../../worker/toss/native-relationship.js',()=>({bindNativeRelationshipRecovery:(...args)=>nativeRecovery(...args)}));
 ({handleRelationshipBoundaryTestRoutes:route,resumeConsultationOnServer:resumeOnServer,settleStuckDelivery:settleStuck}=await import('../../worker/routes/relationship-boundary-test.js'));
 ({bindNativeTossRequest:bindNative}=await import('../../worker/toss/native-context.js'));
});
// failServiceExecution 의 실제 반환 모양(worker/lib/service-execution-task.js failServiceExecution·toSummary).
const REFUNDED_OUTCOME={ok:true,status:200,idempotent:false,execution:{status:"refunded",refundStatus:"refunded"},settlement:{ok:true,status:"refunded"}};
const FAILED_OUTCOME={ok:true,status:202,idempotent:false,execution:{status:"failed",refundStatus:"refund_failed"},settlement:{ok:false,status:"failed"}};
const ALREADY_REFUNDED_OUTCOME={ok:true,status:200,idempotent:true,execution:{status:"refunded",refundStatus:"refunded"}};
const HELD_OUTCOME={ok:true,status:202,idempotent:false,execution:{status:"pending",refundStatus:"pending"},settlement:{ok:true,status:"pending",deferred:true}};
beforeEach(()=>{docs=[];accessMode='pass';revoked=false;userId=user;fault=null;lost=false;refunds=0;closes=0;executionMetadata=null;refundOutcome=REFUNDED_OUTCOME;webVerifications=0;executionInput=null;proofRef=null;nativeRecovery=async()=>{throw new Error('native recovery evidence required');};
 provider=jest.fn(async(_env,prompt,options)=>{
  expect(options.timeoutMs).toBe(45000);expect(options.attempts).toBe(1);expect(options.fallbackToWorkersAI).toBe(false);
  const evidenceHash=prompt.match(/evidenceHash[":\s]+([a-f0-9]{64})/)[1];
  const part=prompt.match(/이번 호출은 (\d+)장 중 (\d)\/2/);
  // 본문은 프롬프트가 실어 보낸 확정 점수를 그대로 인용한다(장 앞부분은 인용이 통과 조건이다).
  const score=prompt.match(/\[확정 점수\] (\d{1,3})\/100/)[1];
  return {ok:true,provider:'gemini',text:JSON.stringify(part?{evidenceHash,body:`확정 점수 ${score}점을 기준으로 읽습니다. `+prose(part[1]+'-'+part[2])}:{evidenceHash,character:{title:'대화를 이어 가는 사람',caption:'계산된 근거와 관계의 조건을 살펴봅니다.'},summary:'사주의 근거를 바탕으로 선택 조건을 살펴봅니다.',finalMessage:'상대를 단정하지 말고 함께 대화해 보세요.'})};
 });
 fetchBlock=jest.spyOn(globalThis,'fetch').mockImplementation(()=>{throw Error('external fetch forbidden');});
});
afterEach(()=>{expect(fetchBlock).not.toHaveBeenCalled();fetchBlock.mockRestore();});
const body={idempotencyKey:'original-paid-request',targetInfo:{gender:'female',birthDate:'1990-01-01',birthTime:'12:00',calendarType:'solar',birthTimeUnknown:false,isLeapMonth:false}};
const post=value=>route(new Request('https://mock.test/api/relationship-boundary-test/generate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(value)}),{});
const start=()=>post(body);
const resume=()=>post({resumeSessionId:docs[0].id});
function nativeRequest(path,value,context,method='POST'){
 const request=new Request('https://mock.test/api/relationship-boundary-test/'+path,{method,...(method==='POST'?{headers:{'content-type':'application/json'},body:JSON.stringify(value)}:{})});
 bindNative(request,context);return route(request,{});
}
function nativeFixture(){
 const orderId='01900000-1111-7111-8111-000000000001';
 return {auth:{userId:user,tossNative:true},access:jest.fn(async(requestId,input)=>{expect(requestId).toBe(body.idempotencyKey);expect(input.inputHash).toMatch(/^[a-f0-9]{64}$/);return {proven:true,source:'toss',transactionId:orderId};}),assertStored:jest.fn(async doc=>{expect(doc.userId).toBe(user);expect(doc.idempotencyKey).toBe(body.idempotencyKey);expect(doc.paymentId).toBe(orderId);expect(doc.inputHash).toMatch(/^[a-f0-9]{64}$/);})};
}
test('Toss report uses only its verified authority for generation, resumption and reread',async()=>{
 const native=nativeFixture();expect((await nativeRequest('prepare',body,native)).status).toBe(404);
 expect((await nativeRequest('generate',body,native)).status).toBe(202);expect(docs[0].accessType).toBe('toss');
 expect((await post({resumeSessionId:docs[0].id})).status).toBe(404);expect(webVerifications).toBe(0);
 await expect(resumeOnServer({},docs[0])).rejects.toThrow('native recovery evidence required');expect(webVerifications).toBe(0);
 expect((await nativeRequest('generate',{resumeSessionId:docs[0].id},native)).status).toBe(202);
 expect((await nativeRequest('generate',{resumeSessionId:docs[0].id},native)).status).toBe(200);
 const web=await route(new Request('https://mock.test/api/relationship-boundary-test/result?sessionId='+docs[0].id),{});expect(web.status).toBe(404);
 const reread=await nativeRequest('result?sessionId='+docs[0].id,null,native,'GET');expect(reread.status).toBe(200);expect((await reread.json()).sessionId).toBe(docs[0].id);
 expect(webVerifications).toBe(0);expect(refunds).toBe(0);expect(closes).toBe(0);expect(provider).toHaveBeenCalledTimes(11);
});
test('server recovery must bind native authority before it can resume a Toss report',async()=>{
 const native=nativeFixture();expect((await nativeRequest('generate',body,native)).status).toBe(202);
 nativeRecovery=async request=>{bindNative(request,native);};expect((await resumeOnServer({},docs[0])).status).toBe(202);
 expect(webVerifications).toBe(0);expect(native.access).toHaveBeenCalledTimes(2);
});
test('Toss authority denial is retained and never invokes the web gate or provider',async()=>{
 const native=nativeFixture();native.access.mockRejectedValue(Object.assign(new Error('denied'),{status:403,code:'ACCESS_DENIED'}));
 const response=await nativeRequest('generate',body,native);expect(response.status).toBe(403);expect(await response.json()).toMatchObject({reason:'ACCESS_DENIED'});expect(provider).not.toHaveBeenCalled();expect(webVerifications).toBe(0);expect(docs).toHaveLength(0);
});
test('native authority cannot accidentally return a web payment source',async()=>{
 const native=nativeFixture();native.access.mockResolvedValue({proven:true,source:'pass',transactionId:'web-payment'});
 expect((await nativeRequest('generate',body,native)).status).toBe(402);expect(provider).not.toHaveBeenCalled();expect(webVerifications).toBe(0);expect(docs).toHaveLength(0);
});
test('a Toss order denied during generation does not expose a saved partial result',async()=>{
 const native=nativeFixture();native.assertStored.mockImplementation(async()=>{if(docs.length)throw Object.assign(new Error('refund'),{status:409,code:'ORDER_REFUNDED'});});
 const response=await nativeRequest('generate',body,native);expect(response.status).toBe(409);expect(await response.json()).toMatchObject({reason:'ORDER_REFUNDED'});expect(docs[0].status).toBe('partial');expect(webVerifications).toBe(0);expect(refunds).toBe(0);
});
test.each(['pass','monthly','single'])('%s checkpoints eleven parts and reopens completed without generation',async mode=>{
 accessMode=mode;expect((await start()).status).toBe(202);expect((await resume()).status).toBe(202);expect((await resume()).status).toBe(200);
 expect(provider).toHaveBeenCalledTimes(11);expect((await start()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(11);expect(refunds).toBe(0);expect(closes).toBe(1);
});
test.each(['pass','monthly','single'].flatMap(mode=>['throw','null','confirm'].map(kind=>[mode,kind])))('%s final storage %s never refunds or regenerates',async(mode,kind)=>{
 accessMode=mode;await start();await resume();fault={kind,status:'completed'};
 const response=await resume();expect(response.status).toBe(503);expect(await response.json()).toMatchObject({ok:false,retryable:true,reason:'RESULT_STORAGE_UNAVAILABLE',resultId:docs[0].id});expect(refunds).toBe(0);
 expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(11);
});
test.each(['throw','null','confirm'])('checkpoint %s starts no provider before verified persistence',async kind=>{
 fault={kind,metadata:true};expect((await start()).status).toBe(503);expect(provider).not.toHaveBeenCalled();expect(refunds).toBe(0);
 expect((await resume()).status).toBe(202);expect(provider).toHaveBeenCalledTimes(4);
});
test.each(['fact','repeat','interrupted'])('%s part alone is regenerated',async kind=>{
 const base=provider.getMockImplementation();provider.mockImplementationOnce(async(...args)=>{
  if(kind==='interrupted')throw Error('connection lost');
  const response=await base(...args),value=JSON.parse(response.text);
  if(kind==='fact')value.evidenceHash='changed';if(kind==='repeat')value.body='반복되는 문장을 분량으로 인정하지 않습니다. '.repeat(150);
  return {...response,text:JSON.stringify(value)};
 });
 await start();expect(Object.keys(docs[0].llmMeta.delivery.parts)).toHaveLength(3);await resume();await resume();
 expect(docs[0].status).toBe('completed');expect(provider).toHaveBeenCalledTimes(12);expect(refunds).toBe(0);
});
test('original owner, input, language and cancelled proof survive resume',async()=>{
 const {runWithAiLocale,getAmbientAiLocale}=await import('../../worker/lib/ai-locale-context.js');const locales=[],base=provider.getMockImplementation();provider.mockImplementation((...args)=>{locales.push(getAmbientAiLocale());return base(...args);});
 await runWithAiLocale('en',start);userId='other';expect((await resume()).status).toBe(404);userId=user;
 expect((await post({...body,targetInfo:{...body.targetInfo,birthDate:'1991-01-01'}})).status).toBe(409);
 await runWithAiLocale('ko',resume);expect(locales).toEqual(Array(8).fill('en'));revoked=true;expect((await resume()).status).toBe(403);expect(provider).toHaveBeenCalledTimes(8);
});
test('server-only recovery and concurrent resumes preserve one lease',async()=>{
 await start();const found=await route(new Request('https://mock.test/api/relationship-boundary-test/result?pending=1'),{});expect(found.status).toBe(202);expect((await found.json()).resumeBody).toEqual({resumeSessionId:docs[0].id});
 let release;const pause=new Promise(resolve=>{release=resolve;}),base=provider.getMockImplementation();provider.mockImplementation(async(...args)=>{await pause;return base(...args);});
 const first=resume(),second=resume();for(let n=0;n<100&&provider.mock.calls.length<8;n++)await new Promise(resolve=>setImmediate(resolve));expect(provider).toHaveBeenCalledTimes(8);release();expect((await first).status).toBe(202);expect((await second).status).toBe(202);
});
test('historical short completed result retains its original contract',async()=>{
 await start();docs[0].status='completed';docs[0].summary='old short';docs[0].llmMeta=null;provider.mockClear();const response=await resume();expect(response.status).toBe(200);expect((await response.json()).summary).toBe('old short');expect(provider).not.toHaveBeenCalled();
});
test('unknown provider interruption is bounded without a generation-failure refund',async()=>{
 provider.mockImplementation(()=>{throw Error('response lost');});await start();await resume();const response=await resume();
 expect(response.status).toBe(202);expect((await response.json()).retryable).toBe(false);expect(provider).toHaveBeenCalledTimes(12);expect(refunds).toBe(0);
});
test('known invalid generation refunds only after failure state is verified',async()=>{
 provider.mockImplementation(async()=>({ok:true,provider:'gemini',text:'{}'}));await start();await resume();const response=await resume();
 expect(response.status).toBe(503);expect((await response.json()).reason).toBe('GENERATION_FAILED');expect(refunds).toBe(1);
});

test('reviewed repair preserves the original debit when remaining generation fails',async()=>{
 await start();const saved=clone(docs[0].llmMeta.delivery.parts);docs[0].llmMeta.recoveryNoRefund=true;
 provider.mockImplementation(async()=>({ok:true,provider:'gemini',text:'{}'}));
 await resume();const response=await resume();expect(response.status).toBe(202);
 expect(docs[0].status).toBe('partial');expect(refunds).toBe(0);
 for(const [id,part] of Object.entries(saved))expect(docs[0].llmMeta.delivery.parts[id]).toEqual(part);
});

test('one shared sentence is locally removed without buying a replacement response',async()=>{
 const shared='서로 다른 상황을 충분히 살펴보고 실제로 확인한 대화의 조건을 중심으로 판단하는 것이 좋습니다.';
 const base=provider.getMockImplementation();provider.mockImplementation(async(...args)=>{
  const response=await base(...args),value=JSON.parse(response.text);
  if(value.body)value.body=shared+'\n'+value.body;
  return {...response,text:JSON.stringify(value)};
 });
 await start();await resume();expect((await resume()).status).toBe(200);
 expect(provider).toHaveBeenCalledTimes(11);expect(refunds).toBe(0);
 const parts=docs[0].llmMeta.delivery.parts;
 expect(parts['0'].body).toContain(shared);expect(parts['1'].body).not.toContain(shared);
 expect(docs[0].llmMeta.delivery.localEdits['1']).toBe('DUPLICATE_SENTENCES_REMOVED');
});
test('pass evidence survives separate requests without a payment transaction id',async()=>{
 provider.mockImplementation(async()=>({ok:true,provider:'gemini',text:'{}'}));
 await start();expect(docs[0].paymentId).toBe('');const response=await resume();
 expect(executionMetadata.passRefund).toEqual({cycleKey:'2026-10-01',cost:300});
 expect((await response.json()).refunded).toBe(true);expect(refunds).toBe(1);
 await resume();expect(refunds).toBe(1);
});
// 2026-12-10: 카드 주문의 실행 원장에 PG 참조가 없어 생성 실패 때 카드 취소(runPaymentCancel)가 결제를 못 찾고 refund_failed 로 굳었다(흑월 d9e3367bb2 와 같은 결함).
// 참조는 카드·간편결제 증빙에만 싣는다. 다른 증빙에 참조가 섞여 와도 원장 모양은 그대로다.
test.each([['payment',true],['pass',false],['monthly',false],['single',false]])('%s proof carries the PG reference to the ledger only for card payments',async(mode,card)=>{
 accessMode=mode;proofRef={merchantUid:'cd-order-rbt-1',impUid:'pg-tx-rbt-1'};
 await start();
 expect(executionInput).not.toBeNull();
 if(card)expect(executionInput.payment).toEqual(proofRef);else expect(executionInput).not.toHaveProperty('payment');
});
test('unsuccessful settlement is never reported as refunded',async()=>{
 refundOutcome=FAILED_OUTCOME;
 provider.mockImplementation(async()=>({ok:true,provider:'gemini',text:'{}'}));
 await start();expect((await (await resume()).json()).refunded).toBe(false);
});
test.each([['already refunded execution',ALREADY_REFUNDED_OUTCOME,true],['held settlement',HELD_OUTCOME,false],['missing execution',{ok:false,status:404},false]])('%s maps to the real refund outcome',async(_name,outcome,refunded)=>{
 refundOutcome=outcome;
 provider.mockImplementation(async()=>({ok:true,provider:'gemini',text:'{}'}));
 await start();expect((await (await resume()).json()).refunded).toBe(refunded);
});
test('query-shaped ids are rejected before storage lookup',async()=>{
 expect((await post({resumeSessionId:{$ne:null}})).status).toBe(422);
 expect((await post({...body,idempotencyKey:{$ne:null}})).status).toBe(422);expect(docs).toHaveLength(0);
});
test('completion requires all saved parts and does not regenerate at a length boundary',async()=>{
 const {relationshipDeliveryComplete}=await import('../../worker/lib/relationship-report-delivery.js');
 const parts=Object.fromEntries(Array.from({length:10},(_,i)=>[String(i),{body:'가'.repeat(2000)}]));parts.frame={summary:'요약'};
 expect(relationshipDeliveryComplete({parts})).toBe(true);parts['0'].body=parts['0'].body.slice(1);expect(relationshipDeliveryComplete({parts})).toBe(true);delete parts['1'];expect(relationshipDeliveryComplete({parts})).toBe(false);
});
// A part that cites the fixed score but is under 2,000 characters is a draft, not a failure.
const shortPart=async(base,args,tag,count)=>{const response=await base(...args),value=JSON.parse(response.text);value.body=value.body.split('\n').slice(0,count).join('\n')+'\n'+tag;return {...response,text:JSON.stringify(value)};};
const partOf=prompt=>(prompt.match(/이번 호출은 (\d+)장 중 (\d)\/2/)||[]).slice(1).join('/');
test('a short valid part delivers without a repair',async()=>{
 const base=provider.getMockImplementation();let repairPrompt='';
 provider.mockImplementation(async(...args)=>{
  if(partOf(args[1])!=='1/1')return base(...args);
  if(args[1].includes('[저장된 초안 보완]')){repairPrompt=args[1];return base(...args);}
  return shortPart(base,args,'초안 표식입니다.',3);
 });
 await start();expect(Object.keys(docs[0].llmMeta.delivery.parts)).toHaveLength(4);expect(docs[0].llmMeta.delivery.short['0']).toBe(true);
 await resume();expect((await resume()).status).toBe(200);
 expect(repairPrompt).toBe('');expect(docs[0].llmMeta.delivery.short['0']).toBe(true);
 expect(docs[0].status).toBe('completed');expect(provider).toHaveBeenCalledTimes(11);expect(refunds).toBe(0);expect(closes).toBe(1);
});
test('one short part is retained on subsequent reads without another generation',async()=>{
 const base=provider.getMockImplementation();
 provider.mockImplementation(async(...args)=>partOf(args[1])==='1/1'?shortPart(base,args,args[1].includes('[저장된 초안 보완]')?'보강 표식입니다.':'초안 표식입니다.',args[1].includes('[저장된 초안 보완]')?5:3):base(...args));
 await start();await resume();expect((await resume()).status).toBe(200);
 expect(docs[0].llmMeta.delivery.parts['0'].body).toContain('초안 표식입니다.');expect(docs[0].llmMeta.delivery.attempts['0']).toBe(1);
 expect(docs[0].status).toBe('completed');expect(provider).toHaveBeenCalledTimes(11);expect(refunds).toBe(0);
});
test('a usable report under its target completes without extra generation or refund',async()=>{
 const base=provider.getMockImplementation();
 provider.mockImplementation(async(...args)=>partOf(args[1])?shortPart(base,args,'호출 '+provider.mock.calls.length+' 표식입니다.',3):base(...args));
 let last=await start();for(let n=0;n<9;n++)last=await resume();
 expect(last.status).toBe(200);expect(docs[0].status).toBe('completed');
 expect(provider).toHaveBeenCalledTimes(11);expect(refunds).toBe(0);expect(docs[0].status).toBe('completed');
 await resume();expect(provider).toHaveBeenCalledTimes(11);
});

const coupleBody = () => ({ ...body, selfInfo: { ...body.targetInfo, gender:'male', birthDate:'1988-03-21', birthTimeUnknown:true, birthTime:'' } });
test.each(['pass','monthly','single'])('%s couple input survives interruption and delivers all five chapters once',async mode=>{
 accessMode=mode;const request=coupleBody();expect((await post(request)).status).toBe(202);
 expect(docs[0].llmMeta.resumeBody.selfInfo).toEqual(request.selfInfo);
 expect(docs[0].llmMeta.mode).toBe('couple');expect(docs[0].llmMeta.facts.relationshipEvidence.cross).toHaveLength(12);
 const saved=JSON.stringify(docs[0].llmMeta.delivery.parts);const prompts=docs[0].llmMeta.sectionPrompts.slice();
 expect((await post({...request,selfInfo:{...request.selfInfo,birthDate:'1989-03-21'}})).status).toBe(409);
 expect(JSON.stringify(docs[0].llmMeta.delivery.parts)).toBe(saved);
 expect((await resume()).status).toBe(202);const result=await resume();expect(result.status).toBe(200);
 expect(await result.json()).toMatchObject({mode:'couple',status:'completed',schemaVersion:2,sceneIds:['overview','communication','boundary','trust','future']});
 expect(docs[0].sections.map(s=>s.title)).toEqual(['우리 관계의 큰 흐름','끌림과 소통의 결','긴장과 관계의 경계','생활을 나누고 신뢰를 쌓는 법','함께할 미래와 오늘의 선택']);
 expect(docs[0].llmMeta.sectionPrompts).toEqual(prompts);expect(provider).toHaveBeenCalledTimes(11);
 expect((await post(request)).status).toBe(200);expect(provider).toHaveBeenCalledTimes(11);expect(refunds).toBe(0);
});
test('invalid optional self information is rejected before generation',async()=>{
 const result=await post({...body,selfInfo:{birthDate:'invalid'}});expect(result.status).toBe(422);expect(provider).not.toHaveBeenCalled();expect(docs).toHaveLength(0);
});
test('relationship boundary test delivers a result at the new target',async()=>{
 const base=provider.getMockImplementation();
 provider.mockImplementation(async(...args)=>{const response=await base(...args),value=JSON.parse(response.text);if(typeof value.body==='string'){const kept=[];for(const line of value.body.split('\n')){kept.push(line);if(kept.join('').replace(/\s/g,'').length>=1100)break;}value.body=kept.join('\n');}return {...response,text:JSON.stringify(value)};});
 await start();for(let i=0;i<5&&docs[0].status!=='completed';i++)await resume();
 expect(docs[0].status).toBe('completed');expect(Object.values(docs[0].llmMeta.delivery.short||{}).filter(Boolean)).toHaveLength(0);expect(refunds).toBe(0);
 const bodyPrompt=provider.mock.calls.map(call=>call[1]).find(prompt=>prompt.includes('이 장면의 본문만'));
 expect(bodyPrompt).toContain('이 장면의 본문만 2200~2500자로');expect(bodyPrompt).toContain('목표 1100~1250자');
});

describe('settleStuckDelivery', () => {
  const now = () => Date.now();
  const stale = () => new Date(Date.now() - 60 * 60 * 1000);
  const settle = () => settleStuck({}, { doc: { id: docs[0].id, userId: user }, now: now(), model });
  async function stalled(status) { expect((await start()).status).toBe(202); Object.assign(docs[0], { status, updatedAt: stale() }); return provider.mock.calls.length; }
  for (const status of ['generating', 'partial']) test(`${status} stalled report fails first and refunds exactly once`, async () => {
    const calls = await stalled(status);
    expect(await settle()).toEqual({ outcome: 'generation_failed', refundStatus: 'refunded' });
    expect(docs[0]).toMatchObject({ status: 'generation_failed', generationError: { code: 'DELIVERY_STUCK' } });
    expect(docs[0].llmMeta.lease.token).toBe('');
    expect(refunds).toBe(1);
    expect(await settle()).toEqual({ outcome: 'progressed' });
    expect(refunds).toBe(1);
    expect(provider.mock.calls.length).toBe(calls);
  });
  test('complete delivery_pending is rescued as completed without a refund', async () => {
    for (let i = 0; i < 8 && docs[0]?.status !== 'completed'; i++) await (i ? resume() : start());
    expect(docs[0].status).toBe('completed');
    closes = 0;
    Object.assign(docs[0], { status: 'delivery_pending', updatedAt: stale() });
    expect(await settle()).toEqual({ outcome: 'rescued' });
    expect(docs[0].status).toBe('completed');
    expect(closes).toBe(1);
    expect(refunds).toBe(0);
  });
  test('incomplete delivery_pending is failed and refunded', async () => {
    await stalled('delivery_pending');
    expect(await settle()).toMatchObject({ outcome: 'generation_failed' });
    expect(docs[0].status).toBe('generation_failed');
    expect(refunds).toBe(1);
  });
  test('unsettled refund keeps the stuck report pending for the timeout sweep', async () => {
    await stalled('partial');
    refundOutcome = FAILED_OUTCOME;
    expect(await settle()).toEqual({ outcome: 'generation_failed', refundStatus: 'pending' });
    expect(refunds).toBe(1);
  });
  test('revoked payment and reviewed no-refund repairs are only alerted', async () => {
    await stalled('partial');
    revoked = true;
    expect(await settle()).toEqual({ outcome: 'unsettled' });
    revoked = false;
    docs[0].llmMeta.recoveryNoRefund = true;
    expect(await settle()).toEqual({ outcome: 'unsettled' });
    expect(docs[0].status).toBe('partial');
    expect(refunds).toBe(0);
  });
  test('leased, toss, settled and incomplete inputs are left alone', async () => {
    await stalled('partial');
    docs[0].llmMeta.lease = { token: 'live', until: new Date(Date.now() + 60000).toISOString() };
    expect(await settle()).toEqual({ outcome: 'leased' });
    docs[0].llmMeta.lease = { token: '', until: null };
    docs[0].updatedAt = new Date();
    expect(await settle()).toEqual({ outcome: 'leased' });
    Object.assign(docs[0], { updatedAt: stale(), accessType: 'toss' });
    expect(await settle()).toEqual({ outcome: 'unsettled' });
    Object.assign(docs[0], { accessType: 'pass', status: 'completed' });
    expect(await settle()).toEqual({ outcome: 'progressed' });
    expect(await settleStuck({}, {})).toEqual({ outcome: 'unsupported' });
    expect(refunds).toBe(0);
  });
});

// 2026-12-17 2-3b: 새 상담은 시작할 때 성향 묶음과 answer-voice-v6 를 저장하고, 묶음이 없는 기록은 예전 지시문을 글자 그대로 쓴다.
const traitEnv={TRAIT_PROFILE_V2:'relationship-boundary-test'};
const postTraits=(value,env=traitEnv)=>route(new Request('https://mock.test/api/relationship-boundary-test/generate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(value)}),env);
const selfInfo={gender:'male',birthDate:'1988-11-03',birthTime:'21:00',calendarType:'solar',birthTimeUnknown:false,isLeapMonth:false};
test('records without a stored trait reading keep the previous prompts byte for byte',async()=>{
 const {createHash}=await import('node:crypto');
 const {__relationshipBoundaryTestTestUtils:u}=await import('../../worker/routes/relationship-boundary-test.js');
 const chart=day=>({dayMaster:day[0],dayPillar:day,yearPillar:'庚午',monthPillar:'辛巳',hourPillar:'辛巳',majorLuck:{currentCycle:{pillar:'丁丑'}}});
 const boundary={score:38,grade:'low',scoreFactors:['근거 하나.','근거 둘.'],storyDirection:u.storyDirectionFor(38)};
 const solo={myChart:chart('庚辰')},pair={...solo,partnerChart:chart('壬戌'),compatibility:{axis:1},relationshipEvidence:{version:'v'}};
 const prompts=[solo,pair].flatMap(saju=>[u.prompt(saju,boundary,'female'),...[0,1,2,3,4].map(i=>u.buildSectionPrompt(saju,boundary,'female',i))]);
 expect(createHash('sha256').update(prompts.join('\u0000')).digest('hex')).toBe('87beaefff797cd13576801f3f9315b255d7cd08bd40c01a8c6f5f102cdfea58c');
 await start();expect(docs[0].llmMeta).not.toHaveProperty('traitReading');
 expect(provider.mock.calls.map(call=>call[1]).join('')).not.toContain('answer-voice-v6');
 // 예전 방식으로 시작한 상담은 스위치가 켜진 뒤 이어 써도 예전 지시문을 쓴다.
 const saved=clone(docs[0].llmMeta.sectionPrompts);provider.mockClear();await postTraits({resumeSessionId:docs[0].id});
 expect(docs[0].llmMeta.sectionPrompts).toEqual(saved);expect(provider.mock.calls[0][1]).toContain('적용 조건과 출생시각 미상 등 계산 한계를 명시하고');
 expect(docs[0].llmMeta.delivery.parts['0'].body).toMatch(/^확정 점수/);
});
test.each([['target',undefined],['couple',selfInfo]])('a new %s reading opens on innate temperament and fills what the prose left out',async(mode,own)=>{
 expect((await postTraits({...body,...(own?{selfInfo:own}:{})})).status).toBe(202);
 const meta=docs[0].llmMeta,packs=meta.traitReading.traitPacks;
 expect(meta.traitReading).toMatchObject({traitFirst:'v2',answerVoice:'answer-voice-v6'});
 expect(Object.keys(packs)).toEqual(own?['self','partner']:['partner']);
 expect(meta.framePrompt).toContain('answer-voice-v6');expect(meta.sectionPrompts[0]).toContain('[타고난 성향 근거');
 for(const text of [meta.framePrompt,...meta.sectionPrompts]){expect(text).toContain('바람을 피웠다·피운다·피울 것이라는 말');expect(text).not.toContain('출생시각 미상·절입 경계');}
 if(!own)expect(meta.sectionPrompts[0]).toContain('손님의 성향은 명식이 없으니 지어내지 않습니다');
 const first=provider.mock.calls.map(call=>call[1]);
 expect(first[0]).toContain('면책이나 계산 한계를 알리는 문장은 쓰지 말고');expect(first[1]).toContain('성향 문장을 다시 옮기지 않습니다');
 // 저장한 묶음으로 끝까지 쓴다. 스위치가 꺼져도 바뀌지 않는다.
 expect((await resume()).status).toBe(202);expect((await resume()).status).toBe(200);
 const parts=docs[0].llmMeta.delivery.parts;
 expect(parts['0'].body.indexOf('확정 점수')).toBeGreaterThan(0);
 for(const id of ['1','3','5','7','9'])expect(parts[id].body).toMatch(/^확정 점수/);
 const opening=parts['0'].body.split('확정 점수')[0];
 if(own)expect(opening.indexOf('상대는')).toBeGreaterThan(0);else expect(opening.startsWith('상대는')||opening.startsWith('그 사람')).toBe(true);
 // 보강할 원고가 있는 장만 채우고, 같은 문장은 두 번 나오지 않는다.
 const filled=['0','2','4','6','8'].map(id=>parts[id].body.split('확정 점수')[0]).filter(Boolean);
 expect(filled).toHaveLength(Object.keys(packs.partner.rows).filter(id=>Object.values(packs).some(pack=>pack.rows[id].say)).length);
 expect(new Set(filled).size).toBe(filled.length);
 expect(provider).toHaveBeenCalledTimes(11);expect(refunds).toBe(0);
});
test('a supplement that would break the score rule is dropped and the paid prose is kept',async()=>{
 const base=provider.getMockImplementation();
 await postTraits({...body});const pack=docs[0].llmMeta.traitReading.traitPacks.partner;
 expect(Object.keys(pack.rows)).toEqual(['0','1','2','3','4']);
 for(const row of Object.values(pack.rows))row.say='7점이라는 다른 점수를 말하는 문장이에요.';
 provider.mockImplementation(base);await resume();
 expect(docs[0].llmMeta.delivery.parts['4'].body).toMatch(/^확정 점수/);
});
