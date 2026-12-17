/** @jest-environment node */
import { withSettle } from "../fixtures/per-use-settle-mock.mjs";
import { jest } from '@jest/globals';
import { createHash } from "node:crypto";
let route,docs,provider,revoked,userId,fault,lost,external,kind,mode;
let serial=0;let owner='64b7f2a1c3d4e5f601234567',clone=value=>structuredClone(value);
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
 const db=await import('../../worker/lib/db.js'),auth=await import('../../worker/lib/auth.js'),models=await import('../../worker/lib/models.js'),structured=await import('../../worker/lib/structured-consultation.js');
 jest.unstable_mockModule('../../worker/lib/db.js',()=>({...db,connectDb:async()=>{},withMongoRetry:async(_env,fn)=>fn()}));
 jest.unstable_mockModule('../../worker/lib/auth.js',()=>({...auth,requireAuth:async()=>({userId})}));
 jest.unstable_mockModule('../../worker/lib/nakshatra-paid-access.js',()=>withSettle({verifyPerUsePayment:async(_env,input)=>{proofs.push(input);return {proven:mode==='denied'?false:true,source:mode};},logPerUsePaymentProof:()=>{}}));
 jest.unstable_mockModule('../../worker/lib/cms-prompts.js',()=>({cmsPromptText:async(_env,_key,fallback)=>fallback}));
 jest.unstable_mockModule('../../worker/lib/models.js',()=>({...models,ServiceExecutionTransaction:model,PaidExecutionRecord:{findOne:()=>query(revoked?{}:null)},Payment:{findOne:()=>query(null)},PointHistory:{findOne:()=>query(null)},MonthlyCreditLedger:{findOne:()=>query(null)}}));
 jest.unstable_mockModule('../../worker/lib/structured-consultation.js',()=>({...structured,callGeminiJsonWithRetry:(...args)=>provider(...args)}));
 ({handleAnimalTotemRoutes:route}=await import('../../worker/routes/animal-totem.js'));
});
let proofs=[];
const prose=(label,n)=>Array.from({length:n},(_,i)=>`${label} ${i}번째 상황에서는 자신의 감정을 살피고 대화의 속도와 생활의 리듬을 확인하며 서로에게 필요한 간격을 선택해 보세요.`).join('\n\n');
beforeEach(()=>{docs=[];revoked=false;owner='64b7f2a1c3d4e5f6'+String(++serial).padStart(8,'0');userId=owner;fault=null;lost=false;kind='three';mode='pass';proofs=[];
 provider=jest.fn(async(_env,_prompt,options)=>{expect(options.attempts).toBe(1);expect(options.timeoutMs).toBeLessThanOrEqual(45000);expect(options.fallbackToWorkersAI).toBe(false);
 const input=docs[0].metadata.paidNarrative.input;
 return {ok:true,provider:'gemini',text:JSON.stringify({opening:prose('시작',2),question_answer:prose('본문',30),closing:prose('맺음',2),card_bridges:input.cards.map(card=>({slot:card.slot,line:prose(card.animalName,1)})),action_plan:[prose('메모',1),prose('산책',1),prose('휴식',1)],shadow_gift_synthesis:input.mode==='five'?prose('통합',3):''})};
 });external=jest.spyOn(globalThis,'fetch').mockImplementation(()=>{throw Error('external fetch forbidden');});
});
afterEach(()=>{expect(external).not.toHaveBeenCalled();external.mockRestore();});
const slots={one:['today_guide'],three:['past_wound','present_energy','integration_path'],five:['mind','heart','shadow','gift','next_action']};
const ids=['cat','squirrel','bluebird','puppy','rabbit'];
const original=()=>({mode:kind,requestId:'original-paid-request',transactionId:'paid-'+mode,question:'관계에서 나를 지키는 방법',cards:slots[kind].map((slot,i)=>({slot,animalId:ids[i],essence:'관찰과 여유',actions:['산책하기']}))});
const post=body=>route(new Request('https://mock.test/api/animal-totem/reading',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),{});
const start=()=>post(original()),resume=()=>post({mode:kind,resumeResultId:docs[0].executionKey});
const getResult=()=>route(new Request('https://mock.test/api/animal-totem/result?mode='+kind),{});
test.each(['one','three','five'].flatMap(kind=>['pass','monthly','single'].map(mode=>[kind,mode])))('%s %s persists the complete LLM narrative and reuses the same result',async(type,access)=>{
 kind=type;mode=access;const response=await start();expect(response.status).toBe(200);expect(await response.json()).toMatchObject({saved:true,status:'completed',source:'llm'});expect((await start()).status).toBe(200);expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(1);expect(proofs.every(proof=>proof.requestId==='original-paid-request')).toBe(true);
});
test.each(['pass','monthly','single'].flatMap(mode=>['throw','null','confirm'].map(fault=>[mode,fault])))('%s final storage %s returns 503 and retries without another provider call',async(access,fail)=>{
 mode=access;fault={kind:fail};const response=await start();expect(response.status).toBe(503);expect(await response.json()).toMatchObject({ok:false,retryable:true,reason:'RESULT_STORAGE_UNAVAILABLE',resultId:docs[0].executionKey});expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(1);
});
test.each(['throw','null','confirm'])('checkpoint %s stops before provider execution',async fail=>{
 fault={kind:fail,metadata:true};expect((await start()).status).toBe(503);expect(provider).not.toHaveBeenCalled();expect((await resume()).status).toBe(200);
});
test.each(['interrupted'])('%s is pending and never a completed template',async fail=>{
 const base=provider.getMockImplementation();provider.mockImplementationOnce(async(...args)=>{if(fail==='interrupted')throw Error('lost');const ai=await base(...args),value=JSON.parse(ai.text);if(fail==='short')value.question_answer='짧음';if(fail==='missing')delete value.action_plan;if(fail==='wrong-slot')value.card_bridges[0].slot='invented';if(fail==='invented-animal')value.closing=prose('호랑이',2);return {...ai,truncated:fail==='truncated',text:JSON.stringify(value)};});
 const first=await start();expect(first.status).toBe(202);expect(await first.json()).toMatchObject({source:'pending',narrative:null,saved:false});expect((await getResult()).status).toBe(202);expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(2);
});
test('two attempts are bounded and preserve a pending result without refund',async()=>{
 provider.mockImplementation(async()=>({ok:false}));await start();await resume();const result=await resume();expect(result.status).toBe(202);expect(await result.json()).toMatchObject({retryable:false});await resume();expect(provider).toHaveBeenCalledTimes(2);expect(docs[0].status).toBe('pending');
});
test('ownership, product, changed input and revoked proofs are enforced',async()=>{
 await start();userId='another';expect((await resume()).status).toBe(404);userId=owner;kind='five';expect((await resume()).status).toBe(404);kind='three';expect((await post({...original(),question:'다른 질문'})).status).toBe(409);revoked=true;expect((await resume()).status).toBe(403);expect(provider).toHaveBeenCalledTimes(1);
});
test('initial and resumed payment rejection prevent provider execution',async()=>{
 mode='denied';expect((await start()).status).toBe(402);expect(provider).not.toHaveBeenCalled();mode='single';await start();mode='denied';expect((await resume()).status).toBe(402);expect(provider).toHaveBeenCalledTimes(1);
});
test('concurrent requests share the lease and original locale',async()=>{
 const {runWithAiLocale,getAmbientAiLocale}=await import('../../worker/lib/ai-locale-context.js');let release;const pause=new Promise(resolve=>{release=resolve;}),base=provider.getMockImplementation(),locales=[];provider.mockImplementation(async(...args)=>{locales.push(getAmbientAiLocale());await pause;return base(...args);});const first=runWithAiLocale('ja',start);for(let i=0;i<100&&!provider.mock.calls.length;i++)await new Promise(resolve=>setImmediate(resolve));expect((await start()).status).toBe(202);release();expect((await first).status).toBe(200);expect(provider).toHaveBeenCalledTimes(1);expect(locales).toEqual(['ja']);
});
// A clean answer under its floor is a draft that its one repair receives, not an empty result.
test('a short valid answer is delivered without a repair',async()=>{
 const base=provider.getMockImplementation();let repairPrompt='';
 provider.mockImplementation(async(...args)=>{const ai=await base(...args),value=JSON.parse(ai.text);
  if(args[1].includes('[저장된 초안 보완]'))repairPrompt=args[1];else value.question_answer=prose('초안표식',2);
  return {...ai,text:JSON.stringify(value)};});
 expect((await start()).status).toBe(200);expect(docs[0].metadata.paidNarrative.parts.narrative).toContain('초안표식');
 expect((await resume()).status).toBe(200);expect(repairPrompt).toBe('');expect(provider).toHaveBeenCalledTimes(1);
});
test('a short answer remains the saved result on repeated reads',async()=>{
 const base=provider.getMockImplementation();
 provider.mockImplementation(async(...args)=>{const ai=await base(...args),value=JSON.parse(ai.text);
  value.question_answer=prose(args[1].includes('[저장된 초안 보완]')?'보강표식':'초안표식',args[1].includes('[저장된 초안 보완]')?3:2);return {...ai,text:JSON.stringify(value)};});
 await start();const held=await resume();expect(held.status).toBe(200);expect(await held.json()).toMatchObject({saved:true});
 expect(docs[0].metadata.paidNarrative.parts.narrative).toContain('초안표식');expect(docs[0].premiumStatus).toBe('completed');
 await resume();expect(provider).toHaveBeenCalledTimes(1);
});

test.each(['missing','wrong-slot','invented-animal','truncated'])('%s optional defect retains the original answer without buying a repair',async fail=>{
 const base=provider.getMockImplementation();provider.mockImplementationOnce(async(...args)=>{const ai=await base(...args),value=JSON.parse(ai.text);if(fail==='missing')delete value.action_plan;if(fail==='wrong-slot')value.card_bridges[0].slot='invented';if(fail==='invented-animal')value.closing=prose('호랑이',2);return {...ai,truncated:fail==='truncated',text:JSON.stringify(value)};});
 expect((await start()).status).toBe(200);expect((await resume()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(1);
 const value=JSON.parse(docs[0].metadata.paidNarrative.parts.narrative);expect(value.question_answer).toContain('본문');if(fail==='wrong-slot')expect(value.card_bridges).toBeUndefined();if(fail==='invented-animal')expect(value.closing).toBeUndefined();
});

// B3: one 913-char paragraph, hurt feelings blamed on the user's stubbornness, weak counter-conditions.
const cardNames=()=>docs[0].metadata.paidNarrative.input.cards.map(card=>card.animalName);
const answerWith=answer=>{const base=provider.getMockImplementation();provider.mockImplementation(async(...args)=>{const ai=await base(...args),value=JSON.parse(ai.text);value.question_answer=answer(cardNames());return {...ai,text:JSON.stringify(value)};});};
const savedAnswer=()=>JSON.parse(docs[0].metadata.paidNarrative.parts.narrative).question_answer;
test('the prompt contract asks for card paragraphs, a relational pattern instead of blame, and explicit change conditions',async()=>{
 await start();const prompt=provider.mock.calls[0][1];
 expect(prompt).toMatch(/- question_answer:[^\n]*문단/);expect(prompt).toMatch(/- question_answer:[^\n]*\(\\n\\n\)/);
 expect(prompt).toMatch(/[^\n]*(고집|성격|잘못)[^\n]*돌리지 않는다/);expect(prompt).toContain('관계의 패턴');
 expect(prompt).toMatch(/[^\n]*라면[^\n]*달라집니다/);
});
test('a single-paragraph answer is split at each card and gains a change condition without another provider call',async()=>{
 answerWith(names=>['요즘 정말 많이 지치셨겠어요.',...names.flatMap((name,i)=>[`${name} 카드는 ${i+1}번째 자리에서 일의 속도와 사람 사이의 거리를 다시 살피라고 말합니다.`,...Array.from({length:4},(_,j)=>`${i+1}-${j+1} 장면에서 서로의 기대가 어긋나는 순간을 적어 보면 마음이 조금 가벼워집니다.`)])].join(' '));
 expect((await start()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(1);
 const names=cardNames(),paragraphs=savedAnswer().split(/\n\s*\n/);
 expect(paragraphs.length).toBeGreaterThanOrEqual(names.length+1);names.forEach(name=>expect(paragraphs.some(text=>text.startsWith(`${name} 카드는`))).toBe(true));
 expect(paragraphs.at(-1)).toMatch(/면[\s,][^.]*달라/);
});
test('an answer that already has paragraphs and a change condition is kept as written',async()=>{
 const written=names=>[...names.map((name,i)=>`${name} 카드는 ${i+1}번째 자리에서 일과 관계의 속도를 다시 맞추라고 말합니다. ${'서로의 역할이 어긋나는 장면을 하나씩 짚어 봅니다'} ${i+1}번째로요.`),'다만 한 주가 지나도 피로가 줄지 않는다면 이 방향은 달라집니다. 그때는 맡은 일의 범위부터 다시 정해 보세요.'].join('\n\n');
 answerWith(written);expect((await start()).status).toBe(200);expect(savedAnswer()).toBe(written(cardNames()));
});

// 2026-12-17 2-5b: 성향 먼저(answer-voice-v6). 옛 판 해시는 2-5b 직전 소스(f2cfe6ed4a)로 만든 지시문에서 쟀다.
describe('성향 먼저(2026-12-17 2-5b)',()=>{
 const sha=value=>createHash('sha256').update(JSON.stringify(value).replace(/[a-f0-9]{64}/g,'H')).digest('hex');
 const birth={birthDate:'1990-05-15',birthTime:'15:30',gender:'female',calendarType:'solar'};
 const postIn=(env,body)=>route(new Request('https://mock.test/api/animal-totem/reading',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),env);
 const seen=()=>provider.mock.calls.map(([,prompt,options])=>[prompt,options.systemPrompt]);
 test('스위치가 꺼졌을 때 시작한 기록의 지시문은 바꾸기 전과 글자까지 같다',async()=>{
  for(const type of ['one','three','five'])for(const withBirth of [false,true]){docs=[];kind=type;await postIn({},{...original(),...(withBirth?{birth}:{})});}
  expect(provider).toHaveBeenCalledTimes(6);expect(sha(seen())).toBe('80fc31084486b611e5629f54e9a95647de7d1c50c2198de096a7e1e66fd13b75');
 });
 const ON={TRAIT_PROFILE_V2:'animal-totem'},V6='[알아봐 주기 상담 계약 answer-voice-v6]';
 const resumeIn=env=>postIn(env,{mode:kind,resumeResultId:docs[0].executionKey});
 test('스위치를 켜면 새 상담은 알아봐 주기로 시작하고, 출생 정보를 주면 사주 대표 성향을 근거 이름 없이 싣고 빠지면 채운다',async()=>{
  await postIn(ON,original());let [prompt,system]=seen()[0];
  expect(system).toContain(V6);expect(prompt).toContain('[알아봐 주기 근거 — 뽑힌 동물이 비추는 지금의 마음]');expect(prompt).not.toContain('질문을 받아 안는 인사');
  expect(docs[0].metadata.paidNarrative.answerVoice).toBe('answer-voice-v6');
  docs=[];provider.mockClear();const response=await postIn(ON,{...original(),birth});[prompt,system]=seen()[0];
  expect(prompt).toContain('초여름 불 앞에 놓인 쇠');expect(prompt).not.toMatch(/사주|庚|巳/);expect(docs[0].metadata.paidNarrative.traitPack).toBeTruthy();
  expect((await response.json()).narrative.opening).toContain('손이 먼저 나가요');
 });
 test('판은 시작할 때 정해지고 재개할 때 스위치를 다시 읽지 않는다',async()=>{
  provider.mockImplementationOnce(async()=>({ok:false}));await postIn({},original());provider.mockClear();await resumeIn(ON);
  expect(seen()[0][1]).not.toContain(V6);
  docs=[];provider.mockImplementationOnce(async()=>({ok:false}));await postIn(ON,original());provider.mockClear();await resumeIn({});
  expect(seen()[0][1]).toContain(V6);
 });
});
