/** @jest-environment node */
import { createHash } from 'node:crypto';
import { jest } from '@jest/globals';
// Stress fixture: preserve multi-part storage/lease failures at the former batch width.
// Production's one-part contract is covered by paid-llm-sequential.test.js.
const timeoutPolicy = jest.requireActual('../../worker/lib/sync-llm-timeout.js');
jest.unstable_mockModule('../../worker/lib/sync-llm-timeout.js', () => ({ ...timeoutPolicy, PAID_LLM_PARTS_PER_REQUEST: 4 }));

let settleStuck,docs,fault,lostConfirmation,route,provider,refund,owner,fetchBlock,revokedSource,specs,access,complete,realContract,passRefund;
const uid='64b7f2a1c3d4e5f601234567';
const clone = value => value == null ? value : structuredClone(value);
function query(value) { const result = Promise.resolve(value); result.lean = async () => clone(value); result.select = result.sort = () => result; return result; }
const get = (doc, key) => key.split(".").reduce((value, field) => value?.[field], doc);
function assign(doc, fields) { for (const [key,value] of Object.entries(fields)) { const keys=key.split("."); let target=doc; for(const part of keys.slice(0,-1)) target=target[part] ||= {}; target[keys.at(-1)]=clone(value); } }
function matches(doc, filter) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === "$or") return value.some(row => matches(doc, row));
    if (value && typeof value === "object" && !(value instanceof Date)) {
      if ("$ne" in value) return get(doc, key) !== value.$ne;
      if ("$nin" in value) return !value.$nin.includes(get(doc, key));
      if ("$in" in value) return value.$in.includes(get(doc, key));
      if ("$exists" in value) return (get(doc, key) !== undefined) === value.$exists;
      if ("$lt" in value) return new Date(get(doc, key)) < value.$lt;
    }
    return String(get(doc, key)) === String(value);
  });
}
const model = {
  findOne: filter => { if (lostConfirmation) { lostConfirmation = false; return query(null); } return query(docs.find(doc => matches(doc, filter)) || null); },
  create: async fields => {
    if (docs.some(doc => doc.userId === fields.userId && doc.idempotencyKey === fields.idempotencyKey)) throw Object.assign(new Error("duplicate"), { code: 11000 });
    const doc = { ...clone(fields), createdAt: new Date(), updatedAt: new Date() }; docs.push(doc); return clone(doc);
  },
  find: () => ({ sort() { return this; }, limit() { return this; }, select() { return this; }, lean: async () => [] }),
  findOneAndUpdate: (filter, update) => {
    if (fault?.refinementStatus && update.$set.refinementStatus === fault.refinementStatus) {
      const current=fault; fault=null;
      if(current.kind==='throw') throw new Error('mock refinement storage');
      if(current.kind==='null') return query(null);
      if(current.kind==='confirm') lostConfirmation=true;
    }
    if (fault && (fault.status || fault.chapterCount) && fault.kind !== "usage" && (fault.chapterCount ? update.$set.sections?.length === fault.chapterCount : update.$set?.status === fault.status)) {
      const current = fault; fault = null;
      if (current.kind === "throw") throw new Error("mock storage");
      if (current.kind === "null") return query(null);
      if (current.kind === "confirm") lostConfirmation = true;
    }
    const doc = docs.find(row => matches(row, filter));
    if (doc) { assign(doc, { ...update.$set, updatedAt: new Date() }); if(update.$inc) for(const [key,value] of Object.entries(update.$inc)) doc[key]=(doc[key]||0)+value; }
    return query(doc || null);
  },
  updateOne: async (filter, update) => {
    if (fault && (fault.status ? update.$set?.status === fault.status : update.$set.sections?.filter(row=>row.status==='ok').length === fault.count)) {
      const value=fault; fault=null;
      if(value.kind==='throw') throw new Error('storage unavailable');
      if(value.kind==='null') return null;
      if(value.kind==='confirm') lostConfirmation=true;
    }
    let doc=docs.find(row=>matches(row,filter));
    if(!doc && update.$setOnInsert) { doc=clone(update.$setOnInsert); docs.push(doc); return{upsertedCount:1}; }
    if(doc && update.$set) assign(doc,update.$set);
    return{matchedCount:doc?1:0,modifiedCount:doc&&update.$set?1:0};
  },
};



beforeAll(async()=>{
 const db=await import('../../worker/lib/db.js'); const auth=await import('../../worker/lib/auth.js'); const models=await import('../../worker/lib/models.js'); const contract=await import('../../worker/lib/destiny-compass-report-contract.js'); specs=contract.COMPASS_SECTIONS;realContract=contract;
  const passConsumption = await import('../../worker/lib/pass-consumption.js');
  jest.unstable_mockModule('../../worker/lib/pass-consumption.js',()=>({...passConsumption,refundPassUseEvidence:(...args)=>passRefund(...args)}));
 jest.unstable_mockModule('../../worker/lib/db.js',()=>({...db,connectDb:async()=>{}}));
 jest.unstable_mockModule('../../worker/lib/auth.js',()=>({...auth,requireAuth:async()=>({userId:owner})}));
 jest.unstable_mockModule('../../worker/lib/models.js',()=>({...models,DestinyCompassReport:model,
 PaidExecutionRecord:{findOne:()=>query(revokedSource===0?{}:null)},Payment:{findOne:()=>query(revokedSource===1?{}:null)},PointHistory:{findOne:()=>query(revokedSource===2?{}:null)},MonthlyCreditLedger:{findOne:()=>query(revokedSource===3?{}:null)}}));
 jest.unstable_mockModule('../../worker/lib/gemini.js',()=>({callGeminiText:(...args)=>provider(...args)}));
 jest.unstable_mockModule('../../worker/lib/access-control.js',()=>({requirePremiumReportAccess:(...args)=>access(...args)}));
 jest.unstable_mockModule('../../worker/lib/service-execution-task.js',()=>({startServiceExecution:async()=>({execution:{}}),completeServiceExecution:(...args)=>complete(...args),failServiceExecution:(...args)=>refund(...args)}));
 jest.unstable_mockModule('../../worker/lib/llm-cache-store.js',()=>({createLlmCacheStore:()=>null}));
 jest.unstable_mockModule('../../worker/lib/cms-prompts.js',()=>({cmsPromptText:(_env,_key,value)=>value}));
 jest.unstable_mockModule('../../worker/lib/destiny-compass-report-contract.js',()=>({...contract,buildCompassSectionPrompt:({spec})=>spec.key,validateCompassSection:()=>[],buildAllowedLabels:()=>[],buildCompassBasisPayload:()=>({}),computeSystemStars:()=>[],resolveGrounds:()=>[],splitGroundsLine:text=>({body:text,evidenceIds:[]})}));
 ({handleDestinyCompassAiRoutes:route,settleStuckDelivery:settleStuck}=await import('../../worker/routes/destiny-compass-ai.js'));
});
const requestInput=()=>({idempotencyKey:'original-request',requestId:'original-request',transactionId:'original-receipt',question:'생활의 선택',emotion:'calm',field:{seed:'sensitive-seed',primary:{key:'career',score:60,band:'steady'},directions:[]},evidencePack:{systems:[{system:'saju',items:[{id:'saju.dayMaster',term:'일간',detail:'갑'}]},
  // 체계 섹션(사주·자미·숙요·타로)의 근거는 다 있어야 한다 — 하나라도 비면 라우트가 생성 전에 끊는다.
  {system:'ziwei',items:[{id:'ziwei.ming',term:'명궁',detail:'자미'}]},{system:'sukuyo',items:[{id:'sukuyo.mansion',term:'본명숙',detail:'각수'}]},
  {system:'tarot',items:[{id:'tarot.card',term:'태양',detail:'정위'}]},{system:'vedic',items:[{id:'vedic.vara',term:'바라',detail:'수요일'}]}]}});
beforeEach(()=>{owner=uid;passRefund=jest.fn(async()=>({refunded:false,skipped:true}));fault=null;lostConfirmation=false;revokedSource=-1;refund=jest.fn(async()=>({ok:true,status:200,idempotent:false,execution:{status:'refunded'},settlement:{ok:true,status:'refunded'}}));complete=jest.fn(async()=>({}));access=jest.fn(async()=>({ok:true,accessType:'pass',matchedTransactionId:'original-receipt'}));
 docs=[{id:'saved-compass',userId:uid,idempotencyKey:'original-request',status:'generating',lock:null,sections:[],llmMeta:{attempts:{},failures:{}},...requestInput()}];
 provider=jest.fn(async(_env,key,options)=>{expect(options.timeoutMs).toBe(42000);expect(options.fallbackToWorkersAI).toBe(false);const spec=specs.find(row=>row.key===key);let text='';for(let i=0;text.replace(/\s/g,'').length<spec.minChars+100;i++)text+=`${key}의 ${i}번째 계산 근거와 생활 선택을 살펴보며 반대 조건과 구체적인 행동을 함께 설명합니다.\n`;return{ok:true,text}});
 fetchBlock=jest.spyOn(globalThis,'fetch').mockImplementation(()=>{throw Error('External fetch blocked')});
});
afterEach(()=>{expect(fetchBlock).not.toHaveBeenCalled();fetchBlock.mockRestore()});
async function generate(){return route(new Request('https://mock.test/api/destiny-compass-ai/report/continue',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({reportId:'saved-compass'})}),{})}
for(const accessType of ['pass','membership_credit','paid'])it(`${accessType} delivers ten sections in three bounded requests`,async()=>{docs[0].accessType=accessType;for(let i=0;i<3;i++)expect((await generate()).status).toBe(i<2?202:200);expect(provider).toHaveBeenCalledTimes(10);expect(complete).toHaveBeenCalledTimes(1);expect((await generate()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(10);expect(access).not.toHaveBeenCalled();expect(refund).not.toHaveBeenCalled()});
for(const status of ['delivery_pending','completed'])for(const kind of ['throw','null','confirm'])it(`${status} ${kind} reuses all saved text`,async()=>{await generate();await generate();fault={status,kind};const response=await generate();expect(response.status).toBe(503);expect(await response.json()).toMatchObject({reason:'RESULT_STORAGE_UNAVAILABLE',resultId:'saved-compass'});expect(refund).not.toHaveBeenCalled();expect((await generate()).status).toBe(200);expect(provider).toHaveBeenCalledTimes(10)});
for(const kind of ['throw','confirm'])it(`checkpoint ${kind} preserves siblings`,async()=>{fault={count:1,kind};expect((await generate()).status).toBe(503);expect(docs[0].sections.filter(row=>row.status==='ok')).toHaveLength(4);await generate();await generate();expect(docs[0].status).toBe('completed');expect(provider).toHaveBeenCalledTimes(10)});
for(const source of [0,1,2,3])it(`revoked source ${source} is denied`,async()=>{revokedSource=source;expect((await generate()).status).toBe(402);expect(provider).not.toHaveBeenCalled()});
it('other account cannot read or resume',async()=>{owner='other';expect((await generate()).status).toBe(404);expect(provider).not.toHaveBeenCalled()});
it('concurrent generation is locked',async()=>{const responses=await Promise.all([generate(),generate()]);expect(responses.map(row=>row.status).sort()).toEqual([202,409]);expect(provider).toHaveBeenCalledTimes(4)});
it('unknown exhausted attempts never refund or generate',async()=>{docs[0].llmMeta.attempts={[specs[0].key]:3};const response=await generate();expect(response.status).toBe(503);expect(await response.json()).toMatchObject({reason:'RESULT_STORAGE_UNAVAILABLE'});expect(refund).not.toHaveBeenCalled();expect(provider).not.toHaveBeenCalled()});
it('short results remain partial and complete bookkeeping never runs',async()=>{provider.mockImplementation(async()=>({ok:true,text:'짧은 본문'}));expect((await generate()).status).toBe(202);expect(docs[0].sections.every(row=>row.status==='degraded')).toBe(true);expect(complete).not.toHaveBeenCalled()});
it('new request is seeded before provider work and reused before another access check',async()=>{docs=[];const req=()=>new Request('https://mock.test/api/destiny-compass-ai/report',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(requestInput())});expect((await route(req(),{})).status).toBe(202);expect(docs[0].field.seed).not.toBe('sensitive-seed');expect(docs[0].llmMeta.requestId).toBe('original-request');expect((await route(req(),{})).status).toBe(202);expect(access).toHaveBeenCalledTimes(1);expect(provider).toHaveBeenCalledTimes(8)});
it('historical completion bypasses new quality limits',async()=>{docs[0].status='completed';expect((await generate()).status).toBe(200);expect(provider).not.toHaveBeenCalled()});

it('null initial storage never starts a provider call',async()=>{docs=[];const original=model.updateOne;model.updateOne=async()=>null;try{const response=await route(new Request('https://mock.test/api/destiny-compass-ai/report',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(requestInput())}),{});expect(response.status).toBe(503);expect(await response.json()).toMatchObject({reason:'RESULT_STORAGE_UNAVAILABLE'});expect(provider).not.toHaveBeenCalled()}finally{model.updateOne=original}});
it('completion bookkeeping failure does not hide the saved result',async()=>{complete.mockRejectedValueOnce(Error('bookkeeping offline'));await generate();await generate();expect((await generate()).status).toBe(200);expect(docs[0].status).toBe('completed');expect(refund).not.toHaveBeenCalled()});
it('known empty failures use the original bounded failure refund',async()=>{docs[0].llmMeta={attempts:{[specs[0].key]:3},failures:{[specs[0].key]:3}};expect((await generate()).status).toBe(503);expect(refund).toHaveBeenCalledTimes(1);expect(provider).not.toHaveBeenCalled()});
it('known empty failures also restore a pass pre-deducted at checkout without an execution',async()=>{refund.mockResolvedValueOnce(null);passRefund.mockResolvedValueOnce({refunded:true});docs[0].llmMeta={attempts:{[specs[0].key]:3},failures:{[specs[0].key]:3}};const response=await generate();expect(response.status).toBe(503);expect(await response.json()).toMatchObject({refunded:true});expect(passRefund).toHaveBeenCalledWith(expect.objectContaining({featureKey:'destiny-compass-deep-report',requestId:'original-request'}))});
// 2026-11-18 S3-L: ok:true 는 '처리됨'일 뿐 환불 완료가 아니다 — 실행 건이 실제로 환불됐을 때만 refunded 로 알린다.
for(const [label,settled] of [['settled with nothing to refund',{ok:true,status:200,idempotent:false,execution:{status:'failed'},settlement:{ok:true,status:'failed'}}],['found it already completed',{ok:true,status:200,idempotent:true,execution:{status:'success'}}],['deferred the settlement',{ok:true,status:202,idempotent:false,execution:{status:'pending'},settlement:{ok:false,status:'pending'}}],['had no execution',{ok:false,status:404}]])it(`known empty failures do not report a refund when the execution guard ${label}`,async()=>{refund.mockResolvedValueOnce(settled);docs[0].llmMeta={attempts:{[specs[0].key]:3},failures:{[specs[0].key]:3}};const response=await generate();expect(response.status).toBe(503);expect(await response.json()).toMatchObject({refunded:false});expect(docs[0].generationError?.refunded).not.toBe(true)});
it('known empty failures report the refund an earlier settlement already made',async()=>{refund.mockResolvedValueOnce({ok:true,status:200,idempotent:true,execution:{status:'refunded'}});docs[0].llmMeta={attempts:{[specs[0].key]:3},failures:{[specs[0].key]:3}};const response=await generate();expect(await response.json()).toMatchObject({refunded:true})});
function p3Text(key, size) { return key + Array.from({ length: size - key.length }, (_, i) => String.fromCharCode(0xac00 + i % 11172)).join(''); }
it('complete saved sections under the old 120-character floor remain deliverable without regeneration',async()=>{
 docs[0].sections=specs.map(spec=>({key:spec.key,title:spec.title,order:spec.order,body:`${spec.key} 이 영역의 조건을 확인하세요.`,status:'ok'}));
 const response=await generate();expect(response.status).toBe(200);expect(docs[0].status).toBe('completed');expect(provider).not.toHaveBeenCalled();
});
for (const repair of ['shorter', 'empty', 'truncated', 'repeat']) it(`P3 retains the longest short draft after ${repair} reinforcement`, async () => {
 docs[0].sections=specs.map((spec,i)=>({key:spec.key,title:spec.title,order:spec.order,body:p3Text(spec.key,i?2300:500),status:'ok'}));
 docs[0].llmMeta.attempts={[specs[0].key]:1};
 provider.mockImplementation(async()=>({ok:repair!=='empty',truncated:repair==='truncated',text:repair==='empty'?'':repair==='repeat'?docs[0].sections[1].body:p3Text(specs[0].key,400)}));
 expect((await generate()).status).toBe(200); expect(docs[0].sections[0].body).toBe(p3Text(specs[0].key,500));
 expect(docs[0].llmMeta.attempts[specs[0].key]).toBe(1);expect(provider).not.toHaveBeenCalled();expect(refund).not.toHaveBeenCalled();
});
it('P3 total-only repair uses remaining budget, then stops without completion or refund',async()=>{
 docs[0].sections=specs.map(spec=>({key:spec.key,title:spec.title,order:spec.order,body:p3Text(spec.key,1999),status:'ok'}));
 docs[0].llmMeta.attempts=Object.fromEntries(specs.map(spec=>[spec.key,3]));
 expect((await generate()).status).toBe(200); expect(provider).not.toHaveBeenCalled();expect(complete).toHaveBeenCalledTimes(1);expect(refund).not.toHaveBeenCalled();
 docs[0].llmMeta.attempts[specs[0].key]=2;docs[0].llmMeta.attempts[`${specs[0].key}:lengthRepair`]=1;
 provider.mockResolvedValue({ok:true,text:p3Text(specs[0].key,2500)});
 expect((await generate()).status).toBe(200);expect(provider).not.toHaveBeenCalled();
});
it('P3 bounds oversized text and rejects repetition hidden beyond the ceiling',async()=>{
 const spec=specs[0]; const good=p3Text(spec.key,5000);
 provider.mockImplementation(async(_env,key)=>({ok:true,text:key===spec.key?good:p3Text(key,2300)}));
 await generate();expect(docs[0].sections.find(row=>row.key===spec.key).body.length).toBe(spec.maxChars);
 docs[0].sections=[];docs[0].llmMeta={attempts:{},failures:{}};
 provider.mockImplementation(async(_env,key)=>({ok:true,text:key===spec.key?`${good}.\n${good}.`:p3Text(key,2300)}));
 await generate();expect(docs[0].sections.find(row=>row.key===spec.key).status).toBe('degraded');
});
it('P3 lost repair checkpoint resumes from the reserved repair without another provider call', async()=>{
 docs[0].sections=specs.map((spec,i)=>({key:spec.key,title:spec.title,order:spec.order,body:p3Text(spec.key,i?2300:500),status:'ok'}));
 docs[0].llmMeta.attempts={[specs[0].key]:1};fault={status:'completed',kind:'throw'};
 expect((await generate()).status).toBe(503);expect(docs[0].llmMeta.attempts[specs[0].key]).toBe(1);
 expect((await generate()).status).toBe(200);expect(provider).not.toHaveBeenCalled();expect(refund).not.toHaveBeenCalled();
});
it('a section cut at the token limit retries once with a doubled budget',async()=>{
 const {COMPASS_SECTION_MAX_OUTPUT_TOKENS:tokens}=await import('../../worker/lib/destiny-compass-report-contract.js');
 const base=provider.getMockImplementation(),key=specs[0].key;let cut=false;
 provider.mockImplementation(async(...args)=>{if(args[1]===key&&!cut){cut=true;return {ok:true,truncated:true,text:'잘린 본문은 문장 중간에서'};}return base(...args);});
 for(let i=0;i<4&&docs[0].status!=='completed';i++)await generate();
 expect(docs[0].status).toBe('completed');expect(refund).not.toHaveBeenCalled();
 expect(provider.mock.calls.filter(call=>call[1]===key).map(call=>call[2].maxOutputTokens)).toEqual([tokens,tokens*2]);
 expect(provider.mock.calls.filter(call=>call[1]!==key).every(call=>call[2].maxOutputTokens===tokens)).toBe(true);
});
it('destiny compass delivers a result at the new target',async()=>{
 expect(specs).toHaveLength(10);for(const spec of specs){expect(spec.targetMinChars).toBe(1200);expect(spec.minChars).toBeLessThanOrEqual(960);}
 provider.mockImplementation(async(_env,key)=>{let text='';for(let i=0;text.replace(/\s/g,'').length<1200;i++)text+=`${key}의 ${i}번째 계산 근거와 생활 선택을 살펴보며 반대 조건과 구체적인 행동을 함께 설명합니다.\n`;return{ok:true,text}});
 for(let i=0;i<3;i++)await generate();
 expect(docs[0].status).toBe('completed');expect(provider).toHaveBeenCalledTimes(10);expect(refund).not.toHaveBeenCalled();
});

describe('delivery plan 2 (new sessions only)',()=>{
 const long=(key,size)=>{let text='';for(let i=0;text.replace(/\s/g,'').length<size;i++)text+=`${key}의 ${i}번째 계산 근거와 생활 선택을 살펴보며 반대 조건과 구체적인 행동을 함께 설명합니다.\n`;return text;};
 async function run(max=20){let response;for(let i=0;i<max;i++){response=await generate();if(response.status!==202)break;}return response;}
 beforeEach(()=>{docs[0].llmMeta.deliveryPlanVersion=2;});
 it('accepts complete short sections without exhausting structural retries',async()=>{
  provider.mockImplementation(async(_env,key)=>({ok:true,text:`${key} 짧은 본문입니다.`}));
  const response=await run();expect(response.status).toBe(200);
  expect(docs[0].status).toBe('completed');expect(docs[0].sections).toHaveLength(10);expect(docs[0].sections.every(row=>row.status==='ok')).toBe(true);
  expect(provider).toHaveBeenCalledTimes(13);expect(complete).toHaveBeenCalledTimes(1);expect(refund).not.toHaveBeenCalled();
  expect((await response.json()).degraded).toBe(false);
 });
 it('gives an empty section one rescue call, then delivers without dropping the others',async()=>{
  const base=provider.getMockImplementation();provider.mockImplementation(async(...args)=>args[1]==='opening'?{ok:false,text:''}:base(...args));
  expect((await run()).status).toBe(200);
  expect(provider.mock.calls.filter(call=>call[1]==='opening')).toHaveLength(3);
  expect(docs[0].sections).toHaveLength(9);expect(docs[0].llmMeta.qualityIssues).toContain('section_missing:opening');expect(refund).not.toHaveBeenCalled();
 });
 it('refunds only when every section is empty',async()=>{
  provider.mockImplementation(async()=>({ok:false,text:''}));
  const response=await run();expect(response.status).toBe(503);expect(docs[0].status).toBe('generation_failed');expect(refund).toHaveBeenCalledTimes(1);expect(complete).not.toHaveBeenCalled();
 });
 it('repairs only sections below the length floor, shortest first, at most three',async()=>{
  const sizes={opening:300,saju_reading:400,ziwei_reading:500,sukuyo_reading:600};
  provider.mockImplementation(async(_env,key,options)=>({ok:true,text:long(key,(sizes[key]&&!provider.mock.calls.filter(call=>call[1]===key).slice(0,-1).length)?sizes[key]:1100)}));
  expect((await run()).status).toBe(200);
  expect(provider).toHaveBeenCalledTimes(13);
  const repaired=Object.keys(docs[0].llmMeta.attempts).filter(key=>key.endsWith(':softRepair')).map(key=>key.split(':')[0]).sort();
  expect(repaired).toEqual(['opening','saju_reading','ziwei_reading'].sort());expect(docs[0].llmMeta.softRepairsUsed).toBe(3);
  expect(docs[0].sections.find(row=>row.key==='sukuyo_reading').status).toBe('ok');expect(refund).not.toHaveBeenCalled();
 });
 it('drops a sentence repeated across sections instead of blocking completion',async()=>{
  const shared='모든 섹션에 똑같이 붙은 이 문장은 리포트 전체에서 한 번만 남아야 하는 반복 문장입니다.';
  provider.mockImplementation(async(_env,key)=>({ok:true,text:`${long(key,1100)}${shared}`}));
  expect((await run()).status).toBe(200);
  expect(docs[0].sections.filter(row=>row.body.includes(shared))).toHaveLength(1);expect(complete).toHaveBeenCalledTimes(1);
 });
 it('new sessions are seeded as plan 2 and the raw question stays in the opening prompt only',()=>{
  const input={field:{seed:'x',primary:{key:'career',score:60,band:'steady'},directions:[],timeline:{}},evidencePack:requestInput().evidencePack,question:'이직해도 될까요',emotion:'calm',questionOpeningOnly:true};
  input.basisPayload=realContract.buildCompassBasisPayload(input);
  const prompts=specs.map(spec=>realContract.buildCompassSectionPrompt({...input,spec}));
  expect(prompts.filter(prompt=>prompt.includes('이직해도 될까요'))).toHaveLength(1);expect(prompts[0]).toContain('이직해도 될까요');
  expect(prompts.slice(1).every(prompt=>prompt.includes('첫 장에서 이미 다뤘다'))).toBe(true);
 });
 it('seeds plan 2 for a new request',async()=>{docs=[];await route(new Request('https://mock.test/api/destiny-compass-ai/report',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(requestInput())}),{});expect(docs[0].llmMeta.deliveryPlanVersion).toBe(2);
  docs=[];await route(new Request('https://mock.test/api/destiny-compass-ai/report',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(requestInput())}),{COMPASS_REPORT_DELIVERY_V2_ENABLED:'false'});expect(docs[0].llmMeta.deliveryPlanVersion).toBeUndefined();});
});

it('reopens native chapters with the same native authority and no web payment or regeneration',async()=>{
  docs=[];
  const {deliverNativeCompassReport,normalizeCompassReportInput}=await import('../../worker/routes/destiny-compass-ai.js');
  const raw=normalizeCompassReportInput(requestInput());
  const auth={userId:uid,nativeReportId:'tossdc_123',inputHash:'native-proof',assertTossReport:jest.fn(async doc=>{
    expect(doc.accessType).toBe('toss');
    expect(doc.llmMeta.tossInputHash).toBe('native-proof');
    expect(doc.llmMeta.transactionId).toBe('toss-order');
  })};
  const run=async write=>deliverNativeCompassReport({},auth,raw,'toss-order',write);
  expect((await run(false)).status).toBe(202);
  for(let i=0;i<3;i++)await run(true);
  const saved=await (await run(false)).json();
  expect(saved.status).toBe('completed');
  expect(saved.sections).toHaveLength(10);
  expect(provider).toHaveBeenCalledTimes(10);
  expect(complete).not.toHaveBeenCalled();expect(refund).not.toHaveBeenCalled();expect(access).not.toHaveBeenCalled();
  expect(auth.assertTossReport).toHaveBeenCalled();
  const web=await route(new Request('https://mock.test/api/destiny-compass-ai/result?id='+saved.reportId),{});
  expect(web.status).toBe(404);
  const forged=await route(new Request('https://mock.test/api/destiny-compass-ai/report/continue',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({reportId:saved.reportId})}),{});
  expect(forged.status).toBe(402);
  await expect(deliverNativeCompassReport({}, {...auth,assertTossReport:async()=>{throw Error('ORDER_REFUNDED');}}, raw,'toss-order',false)).rejects.toThrow('ORDER_REFUNDED');
});

describe('settleStuckDelivery', () => {
  const now = Date.parse('2026-11-22T00:00:00Z');
  const stale = () => new Date(now - 60 * 60 * 1000);
  const settle = () => settleStuck({}, { doc: { id: 'saved-compass', userId: uid }, now, model });
  for (const status of ['generating', 'partial']) it(`${status} stalled report fails first and refunds exactly once`, async () => {
    Object.assign(docs[0], { status, updatedAt: stale(), lock: { at: stale(), token: 'old' } });
    refund.mockImplementationOnce(async () => { expect(docs[0].status).toBe('generation_failed'); return { ok: true, execution: { status: 'refunded' }, settlement: { status: 'refunded' } }; });
    expect(await settle()).toMatchObject({ outcome: 'generation_failed', refundStatus: 'refunded' });
    expect(docs[0].status).toBe('generation_failed');
    expect(docs[0].generationError).toMatchObject({ code: 'DELIVERY_STUCK', refunded: true });
    expect(docs[0].lock).toBe(null);
    expect(refund).toHaveBeenCalledTimes(1);
    expect(refund.mock.calls[0][2]).toMatchObject({ executionKey: 'destiny-compass-deep-report:original-request', forceRefundOnClose: true });
    expect(passRefund).toHaveBeenCalledTimes(1);
    expect(await settle()).toMatchObject({ outcome: 'progressed' });
    expect(refund).toHaveBeenCalledTimes(1);
    expect(provider).not.toHaveBeenCalled();
  });
  it('pass restored by evidence counts as refunded and guard failure stays pending', async () => {
    Object.assign(docs[0], { updatedAt: stale() });
    refund.mockRejectedValueOnce(new Error('guard down'));
    passRefund.mockResolvedValueOnce({ refunded: true });
    expect(await settle()).toMatchObject({ outcome: 'generation_failed', refundStatus: 'refunded' });
    docs[0] = { ...docs[0], status: 'generating', updatedAt: stale(), generationError: null };
    refund.mockRejectedValueOnce(new Error('guard down'));
    expect(await settle()).toMatchObject({ outcome: 'generation_failed', refundStatus: 'pending' });
    expect(docs[0].generationError.refunded).not.toBe(true);
  });
  it('delivery_pending with intact payment is rescued as completed without a refund', async () => {
    Object.assign(docs[0], { status: 'delivery_pending', updatedAt: stale() });
    expect(await settle()).toMatchObject({ outcome: 'rescued' });
    expect(docs[0].status).toBe('completed');
    expect(docs[0].usageAppliedAt).toBeTruthy();
    expect(complete).toHaveBeenCalledTimes(1);
    expect(refund).not.toHaveBeenCalled();
  });
  for (const status of ['generating', 'delivery_pending']) it(`${status} with revoked payment is only alerted and never refunded again`, async () => {
    revokedSource = 1;
    Object.assign(docs[0], { status, updatedAt: stale() });
    expect(await settle()).toMatchObject({ outcome: 'unsettled' });
    expect(docs[0].status).toBe(status);
    expect(refund).not.toHaveBeenCalled();
    expect(passRefund).not.toHaveBeenCalled();
    expect(complete).not.toHaveBeenCalled();
  });
  it('leased, toss, settled and incomplete inputs are left alone', async () => {
    Object.assign(docs[0], { updatedAt: new Date(now - 1000) });
    expect(await settle()).toMatchObject({ outcome: 'leased' });
    Object.assign(docs[0], { updatedAt: stale(), lock: { at: new Date(now - 1000), token: 'live' } });
    expect(await settle()).toMatchObject({ outcome: 'leased' });
    Object.assign(docs[0], { lock: null, accessType: 'toss' });
    expect(await settle()).toMatchObject({ outcome: 'unsettled' });
    Object.assign(docs[0], { accessType: 'pass', status: 'completed' });
    expect(await settle()).toMatchObject({ outcome: 'progressed' });
    expect(await settleStuck({}, {})).toMatchObject({ outcome: 'unsupported' });
    expect(refund).not.toHaveBeenCalled();
    expect(docs[0].status).toBe('completed');
  });
});

describe('성향 먼저(2026-12-17 2-3b)',()=>{
  const items=(system,rows)=>({system,items:rows.map(([id,term,detail])=>({id:`${system}.${id}`,term,detail}))});
  const natal=()=>({...requestInput(),question:'이직해도 될까요',
    field:{seed:'1990-05-15~10:30~female~solar~0~compass-grounded-20261216~9~calm~~2026-12-17',primary:{key:'career',score:60,band:'steady'},directions:[],timeline:{}},
    evidencePack:{systems:[items('saju',[['pillars','사주 명식','연주 경오 · 월주 신사 · 일주 경진 · 시주 신사'],['dayMaster','일간 경(금)','신강도 판정 보류 · yang'],['yongshin','용신','후보 금·토 / 조후 후보 수']]),
      items('ziwei',[['ming','명궁 파군','명궁 · 자']]),items('sukuyo',[['mansion','위수(危宿)','월요']]),items('tarot',[['card','은둔자(정위)','성찰·고요']]),items('vedic',[['vara','화요일','바라']])]}});
  const ON={TRAIT_PROFILE_V2:'destiny-compass'};
  const start=async(env,input=natal())=>route(new Request('https://mock.test/api/destiny-compass-ai/report',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)}),env);
  const resume=async env=>route(new Request('https://mock.test/api/destiny-compass-ai/report/continue',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({reportId:docs[0].id})}),env);
  const finish=async env=>{let response;for(let i=0;i<4;i++){response=await resume(env);if(response.status===200)break;}return response;};
  const prompts=(traitReading,source=natal())=>specs.map(spec=>realContract.buildCompassSectionPrompt({...source,basisPayload:realContract.buildCompassBasisPayload(source),spec,questionOpeningOnly:true,...(traitReading?{traitReading}:{})}));
  const hash=value=>createHash('sha256').update(value).digest('hex');

  it('묶음이 없는 세션의 지시문은 바꾸기 전과 글자까지 같다',()=>{
    expect(hash([realContract.buildCompassSystemPrompt(),...prompts()].join('\n'))).toBe('a4524fbeddb0674068da28ed6dd963e8f1188154c9a1a665eb9c757936191efb');
  });
  it('새 세션은 네 체계의 성향 묶음을 저장하고 생년월일시는 남기지 않는다',async()=>{
    docs=[];await start(ON);const {traitReading}=docs[0].llmMeta;
    expect(traitReading.answerVoice).toBe('answer-voice-v6');expect(traitReading.traitPack.systems).toEqual(['saju','ziwei','sukuyo','tarot']);
    expect(Object.keys(traitReading.traitPack.rows)).toEqual(['opening','saju_reading','ziwei_reading','sukuyo_reading','tarot_vara_reading','blocked_and_care','action_plan']);
    expect(JSON.stringify(docs[0])).not.toMatch(/1990-05-15|10:30/);
    const [opening,saju,,,tarot,cross]=prompts(traitReading);
    expect(opening).toContain('- 대표 성향: 헌 집을 허물고 새로 짓는 사람');expect(opening).toContain('여러 체계가 함께 가리키는 것:');
    expect(opening.indexOf('[타고난 성향 근거]')).toBeLessThan(opening.indexOf('[사주 확정값]'));expect(saju).toContain('- 용신: 금·토 / 조후 수');expect(saju).toContain('- 일간 경(금): yang');
    expect(tarot).toContain('[카드가 비추는 지금의 태도]');expect(tarot).not.toContain('임을 분명히 밝힌다');expect(cross).not.toContain('· 장면:');
    expect(prompts(traitReading).every(prompt=>prompt.includes('answer-voice-v6'))).toBe(true);
  });
  it('화면 명반과 다르거나 시각을 모르면 그 체계의 성향만 뺀다',async()=>{
    docs=[];const other=natal();other.evidencePack.systems[1].items[0].term='명궁 자미';other.evidencePack.systems[2].items[0].term='실수(室宿)';await start(ON,other);
    expect(docs[0].llmMeta.traitReading.traitPack.systems).toEqual(['saju','tarot']);
    docs=[];await start(ON,requestInput());expect(docs[0].llmMeta.traitReading.traitPack.systems).toEqual(['tarot']);
  });
  it('빠진 성향은 완성본에 한 번 채우고, 스위치를 꺼도 시작한 판으로 끝난다',async()=>{
    docs=[];await start(ON);const saved=clone(docs[0].llmMeta.traitReading);
    expect((await finish({})).status).toBe(200);expect(docs[0].llmMeta.traitReading).toEqual(saved);
    const body=key=>docs[0].sections.find(row=>row.key===key).body;
    expect(body('opening')).toMatch(/^먼저 어떤 분인지부터 말할게요\./);expect(body('opening')).toContain('opening의 0번째');
    expect(body('cross_synthesis')).toMatch(/^cross_synthesis의 0번째/);expect(docs[0].llmMeta.qualityIssues).toEqual([]);
    expect(provider).toHaveBeenCalledTimes(10);expect(provider.mock.calls[0][2].cache.keyExtra).toMatch(/:p2:t/);
    expect(JSON.stringify(await (await resume({})).json())).not.toContain('traitPack');
  });
  it('스위치가 꺼졌을 때 시작한 세션은 켠 뒤에도 예전 본문 그대로다',async()=>{
    docs=[];await start({});expect(docs[0].llmMeta.traitReading).toBeUndefined();expect((await finish(ON)).status).toBe(200);
    expect(docs[0].llmMeta.traitReading).toBeUndefined();expect(docs[0].sections[0].body).toMatch(/^opening의 0번째/);expect(provider.mock.calls[0][2].cache.keyExtra).toMatch(/:p2$/);
    docs=[];await start({...ON,COMPASS_REPORT_DELIVERY_V2_ENABLED:'false'});expect(docs[0].llmMeta.traitReading).toBeUndefined();
  });
});
