/** @jest-environment node */
import { jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
let library, route, mongoose, stores, failures, user, revoked;
const owner = '64b7f2a1c3d4e5f601234567';
const foreign = '64b7f2a1c3d4e5f601234568';
const path = (doc, key) => key.split('.').reduce((value, part) => value?.[part], doc);
const comparable = value => value instanceof Date ? value.getTime() : value?.toHexString ? value.toHexString() : value;
function matches(doc, filter) {
  return Object.entries(filter).every(([key, test]) => {
    if (key === '$and') return test.every(item => matches(doc,item));
    if (key === '$or') return test.some(item => matches(doc,item));
    if (key === '$nor') return !test.some(item => matches(doc,item));
    const actual = path(doc,key);
    if (test && typeof test === 'object' && !(test instanceof Date) && !test.toHexString) {
      return Object.entries(test).every(([op, value]) => {
        if (op === '$exists') return (actual !== undefined) === value;
        if (op === '$in') return value.some(item => comparable(item) === comparable(actual));
        if (op === '$nin') return !value.some(item => comparable(item) === comparable(actual));
        if (op === '$ne') return comparable(actual) !== comparable(value);
        if (op === '$lte') return comparable(actual) <= comparable(value);
        if (op === '$lt') return comparable(actual) < comparable(value);
        if (op === '$regex') return new RegExp(value, test.$options).test(String(actual || ''));
        if (op === '$options') return true;
        if (op === '$elemMatch') return Array.isArray(actual) && actual.some(item => matches(item,value));
        throw new Error(`Unhandled mock operator ${op}`);
      });
    }
    return test === null ? actual == null : comparable(actual) === comparable(test);
  });
}
const collection = name => ({
  findOne: jest.fn(async filter => (stores[name] || []).find(doc => matches(doc,filter)) || null),
  find: jest.fn(filter => ({ toArray: async () => { if (failures.has(name)) throw new Error('Storage unavailable'); return (stores[name] || []).filter(doc => matches(doc,filter)); } })),
  aggregate: jest.fn(pipeline => ({ toArray: async () => {
    if (failures.has(name)) throw new Error('Storage unavailable');
    let rows = (stores[name] || []).filter(doc => matches(doc,pipeline[0].$match));
    for (const stage of pipeline.filter(stage => stage.$lookup)) {
      const lookup = stage.$lookup;
      if (lookup.as === '_mirror') rows = rows.filter(doc => !(stores[lookup.from] || []).some(other => matches(other, library.ownerQuery(user)) && other.featureId === 'premium-naming-prompt' && doc.merchantUid && doc.merchantUid === other.paymentId));
      if (lookup.as === '_canonical') { const { $expr, ...base } = lookup.pipeline[0].$match; rows = rows.filter(doc => !(stores[lookup.from] || []).some(other => matches(other, base) && doc.orderId && other.orderId === doc.orderId && String(other._id) < String(doc._id))); }
      if (lookup.as === '_profile') rows = rows.map(doc => { const ref = doc.purchaseProfileId || (doc.scope === 'PROFILE' ? doc.profileId : undefined); const card = (stores[lookup.from] || []).find(other => matches(other, library.ownerQuery(user)) && other.profileId === ref); return { ...doc, profileName: card?.name, profileCardId: card?.profileId }; });
      if (lookup.as === '_conversation') rows = rows.filter(doc => !(stores[lookup.from] || []).some(other => matches(other, library.ownerQuery(user)) && doc.featureKey === 'fortune-chat-consultation' && doc.metadata?.paidNarrative?.body?.requestId && other.messages?.some(message => message.id === doc.metadata.paidNarrative.body.requestId + ':1')));
    }
    rows.sort((a,b) => (+b.createdAt || 0) - (+a.createdAt || 0) || String(b._id).localeCompare(String(a._id)));
    return rows.slice(0,pipeline.find(stage=>stage.$limit).$limit).map(doc => {
      const result = {};
      for (const [field, include] of Object.entries(pipeline.find(stage=>stage.$project).$project)) if (include === 1 && path(doc,field) !== undefined) {
        const parts = field.split('.'), last = parts.pop(); let target = result;
        for (const part of parts) target = target[part] ||= {};
        target[last] = path(doc,field);
      }
      if (doc.messages) {const first=doc.messages.find(message => message.role === 'user' || message.speaker === 'user');result.questionExcerpt = (first?.content || first?.text || '').slice(0,600);}
      if (doc.chapters) result.chapterManifest = doc.chapters.map(row => ({id:row.id,ok:row.ok,chars:row.body?.length||0}));
      if (doc.snapshot?.manifest) result.manifestCount = doc.snapshot.manifest.length;
      result.partCount = Object.keys(doc.metadata?.paidNarrative?.parts || doc.generationCheckpoint?.parts || {}).length;
      return result;
    });
  }})),
  insertOne: jest.fn(() => { throw new Error('Writes forbidden'); }), updateOne: jest.fn(() => { throw new Error('Writes forbidden'); }),
});
let collections;
beforeAll(async () => {
  const db = await import('../../worker/lib/db.js'); mongoose = db.mongoose;
  const auth = await import('../../worker/lib/auth.js');
  // jest 는 상담 서비스의 타입 전용 import 를 해석하지 못한다. 여기서는 링크·소유권만 보므로 표시 함수만 대신한다.
  jest.unstable_mockModule('../../worker/yeongnyangi/service.ts',()=>({presentFortune:doc=>({id:doc._id,state:doc.state})}));
  jest.unstable_mockModule('../../worker/lib/db.js',()=>({...db,connectDb:async()=>{}}));
  jest.unstable_mockModule('../../worker/lib/auth.js',()=>({...auth, requireUserFromRequest:async()=>{
    if (!user) { const {createHttpError} = await import('../../worker/lib/http.js'); throw createHttpError(401,'Login required'); }
    return {userId:user};
  }}));
  jest.unstable_mockModule('../../worker/lib/paid-result-revocation.js',()=>({isStoredPaidResultRevoked:async()=>revoked}));
  library = await import('../../worker/lib/record-library.js');
  ({handleRecordRoutes:route}=await import('../../worker/routes/records.js'));
});
beforeEach(()=>{
  stores={}; failures=new Set(); collections=new Map(); user=owner; revoked=false;
  mongoose.connection.db={collection:name=>{if(!collections.has(name))collections.set(name,collection(name));return collections.get(name);}};
});
afterEach(()=>{for(const value of collections.values()){expect(value.insertOne).not.toHaveBeenCalled();expect(value.updateOne).not.toHaveBeenCalled();}});
const request = (path='',method='GET')=>new Request(`https://test.invalid/api/records${path}`,{method});
const seed = (id, day, extra={})=>({_id:new mongoose.Types.ObjectId(id.padStart(24,'0')),id:`record-${id}`,userId:owner,createdAt:new Date(`2026-10-${day}T01:00:00Z`),status:'completed',topic:'비식별 질문',...extra});

test('ordinary Yeongnyangi readings join the archive as their own read-only source, never as Yeoni/Neo rooms',async()=>{
 stores.yeongnyangi_requests=[seed('1','01',{_id:'a'.repeat(64),state:'COMPLETED',paymentId:'pay-1',snapshot:{product:{id:'saju_mackerel',name:'사주 고등어'},analysis:{consultation:{kindLabel:'사주 상담'}}}}),
  seed('2','02',{_id:'b'.repeat(64),state:'COMPLETED',featureKey:'fortune-chat-consultation',persona:'yeoni'})];
 const body=await(await route(request(),{})).json();
 expect(body.items.map(item=>[item.source,item.id])).toEqual([['chat-consultation','b'.repeat(64)],['yeongnyangi','a'.repeat(64)]]);
 expect(body.items[1]).toMatchObject({title:'사주 상담',status:'completed',character:'yeongnyangi',href:`/yeongnyangi/result/?id=${'a'.repeat(64)}&source=library`});
 const only=await(await route(request('?source=yeongnyangi'),{})).json();
 expect(only.items.map(item=>item.id)).toEqual(['a'.repeat(64)]);
 expect((await route(request('/detail?source=chat-consultation&id='+ 'a'.repeat(64)),{})).status).toBe(404);
 const detail=await(await route(request('/detail?source=yeongnyangi&id='+'a'.repeat(64)),{})).json();
 expect(detail.content).toEqual({});expect(detail.record.nativeHref).toBe(detail.record.href);
 expect((await route(request('/detail?source=yeongnyangi&id='+'b'.repeat(64)),{})).status).toBe(404);
 user=foreign;expect((await(await route(request('?source=yeongnyangi'),{})).json()).items).toEqual([]);
 expect((await route(request('/detail?source=yeongnyangi&id='+'a'.repeat(64)),{})).status).toBe(404);
});
test('a Yeoni one-question consultation lives in the Yeoni archive and reopens on its own result screen',async()=>{
 const id='d'.repeat(64),screen='/fortune-chat/question/?consultation='+id;
 stores.yeongnyangi_requests=[seed('4','04',{_id:id,state:'COMPLETED',featureKey:'fortune-chat-one-question-core',persona:'yeoni',manifest:[{id:'c1',title:'첫 장'}],chapters:[{id:'c1',title:'첫 장'}]})];
 const body=await(await route(request(),{})).json();
 expect(body.items).toHaveLength(1);
 expect(body.items[0]).toMatchObject({source:'chat-consultation',serviceId:'fortune-chat-one-question-core',serviceName:'연이 한 질문 상담',character:'yeoni',href:screen,recoveryHref:screen,startHref:'/fortune-chat/question/'});
 expect((await(await route(request('?source=yeongnyangi'),{})).json()).items).toEqual([]);
 expect((await route(request('/detail?source=yeongnyangi&id='+id),{})).status).toBe(404);
 expect((await(await route(request('/detail?source=chat-consultation&id='+id),{})).json()).record.nativeHref).toBe(screen);
 user=foreign;expect((await(await route(request(),{})).json()).items).toEqual([]);
 expect((await route(request('/detail?source=chat-consultation&id='+id),{})).status).toBe(404);
});

test('Yeongnyangi archive hides the same stale unpaid orders as the Yeongnyangi library, and hides nothing when orders cannot be read',async()=>{
 const visibility=await import('../../worker/yeongnyangi/library-visibility.js');
 const {RECORD_SERVICES}=await import('../../lib/records/service-registry.js');
 expect(RECORD_SERVICES.find(source=>source.id==='yeongnyangi').where).toEqual(visibility.LIBRARY_BASE_WHERE);
 const id=letter=>letter.repeat(64),recent=new Date(Date.now()-5*60*1000);
 stores.yeongnyangi_requests=[
  seed('1','01',{_id:id('a'),state:'CREATED',paymentId:null}),
  seed('2','02',{_id:id('b'),state:'CREATED',paymentId:null}),
  seed('3','03',{_id:id('c'),state:'CREATED',paymentId:null,createdAt:recent}),
  seed('4','04',{_id:id('d'),state:'CREATED',paymentId:null,moonstoneLedgerId:'ledger'}),
  seed('5','05',{_id:id('e'),state:'AWAITING_DRAW',paymentId:null}),
  seed('6','06',{_id:id('f'),state:'GENERATING',paymentId:'pay',completedChapters:2}),
 ];
 stores.payments=[{userId:owner,requestId:'yn-'+id('b'),paymentType:'digital_content',status:'paid',metadata:{consumedBy:null}},
  {userId:foreign,requestId:'yn-'+id('a'),paymentType:'digital_content',status:'paid',metadata:{consumedBy:null}}];
 const listed=async()=>Object.fromEntries((await(await route(request('?source=yeongnyangi'),{})).json()).items.map(item=>[item.id[0],item.status]));
 // a: 30분이 지난 미결제(숨김) · b: 결제는 됐지만 아직 안 붙은 주문(보임) · c: 30분 안(결제 전) · d: 월정석 결제 · e: 카드 고르기 전(항상 숨김)
 expect(await listed()).toEqual({b:'awaiting_payment',c:'awaiting_payment',d:'generating',f:'partial'});
 expect((await route(request('/detail?source=yeongnyangi&id='+id('a')),{})).status).toBe(404);
 failures.add('payments');
 expect(await listed()).toEqual({a:'awaiting_payment',b:'awaiting_payment',c:'awaiting_payment',d:'generating',f:'partial'});
});
test('Neo source selection pages only owned Neo records and isolates its cursor', async()=>{
  stores.neoOperationRoomConsultations=[seed('1','01'),seed('2','02'),seed('3','03',{userId:foreign})];
  const first=await (await route(request('?source=neo&limit=1'),{})).json();
  expect(first.items).toHaveLength(1); expect(first.items[0].source).toBe('neo'); expect(first.nextCursor).toBeTruthy();
  const next=await (await route(request(`?source=neo&limit=1&cursor=${encodeURIComponent(first.nextCursor)}`),{})).json();
  expect(next.items).toHaveLength(1); expect(next.items[0].id).not.toBe(first.items[0].id);
  expect((await route(request(`?cursor=${encodeURIComponent(first.nextCursor)}`),{})).status).toBe(400);
  expect((await route(request('?source=unknown'),{})).status).toBe(400);
});
test('Sibyl archives preserve old years and incomplete recovery stays with its original record',async()=>{
  const archive={title:'2020 시빌라 연간 대비 리포트',year:2020,chapters:[{key:'coreMatrix',content:'당시 저장한 상담 원문'}],analysis:{version:'annual-v1'}};
  stores.serviceexecutiontransactions=[seed('1','01',{featureKey:'premium-sibyl-dominator',executionKey:'sibyl:birth:2020',status:'success',premiumStatus:'completed',metadata:{archive}})];
  const result=await (await route(request('/detail?source=executions&id=sibyl%3Abirth%3A2020'))).json();
  expect(result.content).toMatchObject(archive);expect(result.record.status).toBe('completed');
  stores.serviceexecutiontransactions[0].status='failed';stores.serviceexecutiontransactions[0].premiumStatus='generating';
  const pending=await (await route(request('/detail?source=executions&id=sibyl%3Abirth%3A2020'))).json();
  expect(pending.record.status).toBe('generating');expect(pending.record.recoveryHref).toBe(pending.record.href);
  user=foreign;expect((await route(request('/detail?source=executions&id=sibyl%3Abirth%3A2020'))).status).toBe(404);
});

test('coverage: every owned consultation model and raw result store is registered',async()=>{
  const {RECORD_SERVICES}=await import('../../lib/records/service-registry.js');
  expect(new Set(RECORD_SERVICES.map(source=>source.id)).size).toBe(RECORD_SERVICES.length);
  const required=['NewYearAiConsultation','KarmaDestinyAiConsultation','ZiweiAiConsultation','ZiweiDeepReport','LoveSecretAiConsultation','MasterLoveCodexSession','LifeBookAiConsultation','SukuyoCompatibilityAiConsultation','SajuCompatPremiumConsultation','VedicAiConsultation','AstrologyAiConsultation','NeoOperationRoomConsultation','NakshatraAiConsultation','HumanDesignCalculation','HumanDesignInterpretation','HumanDesignReport','DestinyCompassReport','RelationshipBoundaryTest','FortuneChatSession','FusionFortuneConsultation','ServiceExecutionTransaction','PaidExecutionRecord','Payment'];
  const excludedFreeModels=['DestinyBiasCard'];
  expect(RECORD_SERVICES.some(source=>source.model==='DestinyBiasCard')).toBe(false);
  expect(new Set(RECORD_SERVICES.filter(source=>source.model).map(source=>source.model))).toEqual(new Set(required));
  expect(RECORD_SERVICES.filter(source=>source.collection).map(source=>source.collection)).toEqual(expect.arrayContaining(['fortune_tea_house_results','yeongnyangi_requests']));
  // Newly added result-bearing schemas must make this contract fail until classified.
  const schemas=readFileSync(new URL('../../worker/lib/models.js',import.meta.url),'utf8');
  const exported=[...schemas.matchAll(/export const (\w*(?:Consultation|Report|Calculation|Interpretation|CodexSession))\s*= scopedModel/g)].map(match=>match[1]);
  for(const model of exported)expect([...required,...excludedFreeModels]).toContain(model);
});
test('list and detail enforce ownership on the server, including legacy String/ObjectId owner types',async()=>{
  stores.neoOperationRoomConsultations=[seed('1','01'),seed('2','02',{userId:new mongoose.Types.ObjectId(owner)}),seed('3','03',{userId:foreign})];
  const listed=await (await route(request())).json();expect(listed.items.map(item=>item.id)).toEqual(['record-2','record-1']);
  expect((await route(request('/detail?source=neo&id=record-3'))).status).toBe(404);
  expect((await route(request('/detail?source=neo&id=record-1'))).status).toBe(200);
  user=foreign;expect((await route(request('/detail?source=neo&id=record-1'))).status).toBe(404);
});
test('anonymous reads and all write methods are refused',async()=>{
  user='';expect((await route(request())).status).toBe(401);
  user=owner;expect((await route(request('','POST'))).status).toBe(405);
});
test('completed reread returns full chapters/structured facts without provider, calculation or payment writes',async()=>{
  const external=jest.spyOn(globalThis,'fetch').mockImplementation(()=>{throw new Error('External calls forbidden');});
  stores.karmaDestinyAiConsultations=[seed('1','01',{chapters:[{title:'첫 장',body:'첫 장 전체 내용'},{title:'둘째 장',body:'둘째 장 전체 내용'}],integratedResult:{pillars:[{ganji:'甲子'}]},accessToken:'must-not-leak'})];
  const body=await (await route(request('/detail?source=karma&id=record-1'))).json();
  expect(body.content.chapters).toHaveLength(2);expect(body.content.integratedResult.pillars[0].ganji).toBe('甲子');expect(body.content.accessToken).toBeUndefined();expect(external).not.toHaveBeenCalled();external.mockRestore();
});
test('keyset merge preserves date ties and never skips or duplicates later pages',async()=>{
  stores.neoOperationRoomConsultations=[seed('1','01'),seed('2','02'),seed('3','02')];
  stores.fusionFortuneConsultations=[seed('4','01'),seed('5','02'),seed('6','02')];
  let cursor=null;const ids=[];
  do {const query=new URLSearchParams({limit:'2'});if(cursor)query.set('cursor',cursor);const page=await library.listRecords(owner,query);ids.push(...page.items.map(item=>item.key));cursor=page.nextCursor;}while(cursor);
  expect(ids).toHaveLength(6);expect(new Set(ids).size).toBe(6);
});
test('a failed store keeps its cursor and can recover records after successful stores have finished',async()=>{
  stores.neoOperationRoomConsultations=[seed('1','01'),seed('2','02')];stores.fusionFortuneConsultations=[seed('3','03')];failures.add('fusionFortuneConsultations');
  const page=await library.listRecords(owner,new URLSearchParams());expect(page.items).toHaveLength(2);expect(page.failures[0].source).toBe('fusion');
  failures.clear();const retryPage=await library.listRecords(owner,new URLSearchParams({cursor:page.nextCursor}));expect(retryPage.items.map(item=>item.id)).toEqual(['record-3']);expect(retryPage.nextCursor).toBeNull();
});
test('all-store failure is 503, never an empty-success archive',async()=>{
  const {RECORD_SERVICES}=await import('../../lib/records/service-registry.js');const models=await import('../../worker/lib/models.js');
  for(const source of RECORD_SERVICES)failures.add(source.collection||models[source.model].collection.collectionName);
  const response=await route(request());expect(response.status).toBe(503);expect((await response.json()).ok).toBe(false);
});
test('search is literal and runs before pagination; filters span all pages',async()=>{
  stores.neoOperationRoomConsultations=[seed('1','01',{topic:'a.b'}),seed('2','02',{topic:'axb'})];
  const search=await library.listRecords(owner,new URLSearchParams({q:'a.b',limit:'1'}));expect(search.items.map(item=>item.id)).toEqual(['record-1']);
  const chats=await library.listRecords(owner,new URLSearchParams({group:'chat'}));expect(chats.items).toHaveLength(0);
});
test('old empty-id astrology records open by _id and preserve message ordering',async()=>{
  stores.astrologyAiConsultations=[seed('1','01',{id:'',messages:[{role:'user',content:'질문'},{role:'assistant',content:'답변'}]})];
  const response=await route(request('/detail?source=astrology&id=000000000000000000000001'));expect(response.status).toBe(200);
  const detail=await response.json();expect(detail.record.nativeHref).toBe('');expect(detail.content.messages.map(item=>item.role)).toEqual(['user','assistant']);
});
test('partial, generating, failed and revoked states never masquerade as completed',async()=>{
  const {recordService}=await import('../../lib/records/service-registry.js');const source=recordService('fusion');
  expect(library.recordStatus({status:'completed',stage:1},source)).toBe('partial');
  for(const status of ['generating','partial','generation_failed','refunded'])expect(library.recordMetadata(source,seed('1','01',{status})).nativeHref).toBe('');
  stores.neoOperationRoomConsultations=[seed('1','01')];revoked=true;expect((await route(request('/detail?source=neo&id=record-1'))).status).toBe(403);
});

test('consultation refund reservation and settlement remain visible without a result link',async()=>{
  const {recordService}=await import('../../lib/records/service-registry.js');
  for (const id of ['new-year','life-book']) {
    const source=recordService(id);
    for (const [refund,status] of [['pending','refund_pending'],['manual_review','refund_pending'],['refunded','revoked']]) {
      const doc=seed('1','01',{status:'completed',llmMeta:{deliveryRefund:{status:refund}}});
      const item=library.recordMetadata(source,doc);
      expect(item.status).toBe(status);
      expect(item.nativeHref).toBe('');
    }
  }
});
test('foreign, malformed and search-mismatched cursors are rejected',async()=>{
  const page=await library.listRecords(owner,new URLSearchParams({limit:'1'}),async source=>source.id==='neo'?[seed('1','01'),seed('2','02')]:[]);
  await expect(library.listRecords(foreign,new URLSearchParams({cursor:page.nextCursor}))).rejects.toMatchObject({status:400});
  await expect(library.listRecords(owner,new URLSearchParams({cursor:'broken'}))).rejects.toMatchObject({status:400});
  await expect(library.listRecords(owner,new URLSearchParams({q:'changed',cursor:page.nextCursor}))).rejects.toMatchObject({status:400});
});
test('list projection never downloads complete reports or private birth fields',()=>{
  for(const field of ['messages','chapters','result','birthInfo','personA','personB','snapshot'])expect(library.RECORD_METADATA_PROJECTION[field]).toBeUndefined();
});
test('legacy Payment pricingSnapshot is visible once, with a canonical paid result taking precedence before paging',async()=>{
  stores.payments=[seed('1','01',{merchantUid:'fixture-payment',pricingSnapshot:{namingPrompt:{generatedResult:'이전 작명 결과'}}}),seed('3','01',{merchantUid:'older-payment',namingPrompt:{generatedResult:'오래된 작명 결과'}})];
  stores.paid_execution_records=[seed('2','02',{featureId:'premium-naming-prompt',paymentId:'fixture-payment',result:{namingPrompt:{generatedResult:'이전 작명 결과'}}})];
  const keys=[];let cursor;
  do {const page=await library.listRecords(owner,new URLSearchParams({limit:'1',...(cursor?{cursor}:{})}));keys.push(...page.items.map(item=>item.source));cursor=page.nextCursor;}while(cursor);
  expect(keys).toEqual(['paid-results','legacy-naming']);
  const response=await route(request('/detail?source=legacy-naming&id=000000000000000000000001'));
  expect((await response.json()).content.generatedResult).toBe('이전 작명 결과');
});
test('stored chat text questions search correctly and do not duplicate their paid delivery',async()=>{
  stores.fortuneChatSessions=[seed('1','01',{sessionId:'chat-fixture',messages:[{id:'ask',speaker:'user',text:'계획을 정리하고 싶어요'},{id:'paid-fixture:1',speaker:'assistant',text:'답변',detail:'전체 저장 답변'}]})];
  stores.serviceexecutiontransactions=[seed('2','02',{featureKey:'fortune-chat-consultation',executionKey:'execution-fixture',metadata:{paidNarrative:{body:{requestId:'paid-fixture'},parts:{answer:'{"coreReading":"전체 저장 답변"}'}}}})];
  const page=await library.listRecords(owner,new URLSearchParams({group:'chat'}));expect(page.items.map(item=>item.source)).toEqual(['chat']);
  const searched=await library.listRecords(owner,new URLSearchParams({q:'계획'}));expect(searched.items[0].question).toContain('계획');
  const detail=await library.readRecord(owner,'chat','chat-fixture');expect(detail.content.messages[1].detail).toBe('전체 저장 답변');
  user=foreign;const query=library.recordPageQuery({id:'chat'},foreign,library.decodeRecordCursor('',foreign,'all:'),'계획');expect(matches(stores.fortuneChatSessions[0],query)).toBe(false);
});
test('partial shared deliveries expose accepted parts and stored cards, without prompts',async()=>{
  stores.serviceexecutiontransactions=[seed('1','01',{featureKey:'tarot-prompt-maker',executionKey:'part-fixture',premiumStatus:'generating',metadata:{paidNarrative:{body:{question:'질문'},tasks:[{id:'one',title:'첫 장',prompt:'never expose'}],parts:{one:'저장된 첫 장'},input:{cards:[{cardId:'0',nameKo:'바보'}]}}}})];
  const detail=await library.readRecord(owner,'executions','part-fixture');expect(detail.content.chapters[0].body).toBe('저장된 첫 장');expect(detail.content.cards[0].nameKo).toBe('바보');expect(JSON.stringify(detail.content)).not.toContain('never expose');
  revoked=true;expect((await route(request('/detail?source=executions&id=part-fixture'))).status).toBe(403);
});
test('tea archives keep the follow-up answer read-only, without its lease or provider',async()=>{
  stores.fortune_tea_house_results=[seed('1','01',{resultId:'tea-follow-up',featureKey:'fortune-tea-house-tarot-consultation',result:{questionSummary:'질문'},followUps:[{id:'f1',question:'언제 움직일까요?',answer:{directAnswer:'다음 달이 좋아요.'},provider:'gemini'}],leaseFollowUp:{token:'lease-token',clientQuestionId:'client-question-1'}})];
  const {content}=await library.readRecord(owner,'tea','tea-follow-up');
  expect(content.followUps[0]).toEqual({id:'f1',question:'언제 움직일까요?',answer:{directAnswer:'다음 달이 좋아요.'}});expect(content.leaseFollowUp).toBeUndefined();
});
test('sukuyo per-use compat archives are listed by product name and reopen with the saved sections',async()=>{
  // worker/routes/sukuyo-archive.js 가 쓰는 저장 모양.
  const result={title:'숙요점 궁합',summary:'안괴 · 근거리',sukuyoResult:{mansion:'나 각숙 · 상대 항숙',relation:'안괴'},sections:[{title:'인연 요약',body:'저장된 궁합 본문'}]};
  stores.serviceexecutiontransactions=[seed('1','01',{featureKey:'compat-sukuyo-compatibility',executionKey:'compat:owner:card-a:sig',status:'success',premiumStatus:'completed',profileId:'card-a',idempotencyKey:'sukuyo-paid:compat-sukuyo-compatibility|card-a',metadata:{accessType:'payment',archive:{reportType:'sukuyo-compatibility',title:'숙요점 궁합',result,payload:{}}}})];
  const listed=await library.listRecords(owner,new URLSearchParams());
  expect(listed.items.map(row=>[row.serviceId,row.serviceName,row.title])).toEqual([['compat-sukuyo-compatibility','숙요점 궁합','숙요점 궁합']]);
  const detail=await library.readRecord(owner,'executions','compat:owner:card-a:sig');
  expect(JSON.stringify(detail.content)).toContain('저장된 궁합 본문');
  revoked=true;expect((await route(request('/detail?source=executions&id='+encodeURIComponent('compat:owner:card-a:sig')))).status).toBe(403);
});
test('heukwol rereads keep the stored remedy cards as saved; older archives have none',async()=>{
  // worker/routes/heukwol.js completeHeukwol 이 쓰는 저장 모양. 카드는 시작 때 저장한 계산값 그대로이고 다시 계산하지 않는다.
  const {buildHeukwolAnalysis,heukwolProfileBirth}=await import('../../worker/lib/heukwol-analysis.js');
  const {heukwolRemedyCases}=await import('../../worker/lib/heukwol-report.js');
  const analysis=buildHeukwolAnalysis(heukwolProfileBirth({gender:'M',birth:{year:1984,month:2,day:3,hour:4,minute:10,timeUnknown:false,calType:'solar'}}),2026,new Date('2026-11-06T00:00:00Z'));
  const remedyCases=heukwolRemedyCases(analysis);expect(remedyCases?.cases.length).toBeGreaterThan(0);
  const archive=extra=>({title:'2026 흑월의 주의 시기',year:2026,analysis:{months:[]},chapters:[{key:'closing',title:'마무리',strategy:'저장된 대응'}],totalChars:10,reportId:'x',...extra});
  stores.serviceexecutiontransactions=[
    seed('1','01',{featureKey:'heukwol-warning-consultation',executionKey:'heukwol:new',status:'success',premiumStatus:'completed',metadata:{remedyFacts:'remedy-facts-v1',remedyCases,archive:archive({remedyCases})}}),
    seed('2','02',{featureKey:'heukwol-warning-consultation',executionKey:'heukwol:old',status:'success',premiumStatus:'completed',metadata:{archive:archive({})}})];
  expect((await library.readRecord(owner,'executions','heukwol:new')).content.remedyCases).toEqual(remedyCases);
  expect((await library.readRecord(owner,'executions','heukwol:old')).content).not.toHaveProperty('remedyCases');
});
test('saved HTML preserves tables and removes script, handlers and unsafe URLs',async()=>{
  const {sanitizePublicInsightHtml}=await import('../../app/insights/_lib/sanitizePublicHtml.js');
  const safe=sanitizePublicInsightHtml('<table onclick="danger()"><tr><td>저장된 표</td></tr></table><script>danger()</script><a href="javascript:danger()">링크</a><img src="/fixture.webp" onerror="danger()">',{tables:true});
  expect(safe).toContain('<table>');expect(safe).toContain('<td>저장된 표</td>');expect(safe).not.toMatch(/script|onclick|onerror|javascript:/);
  expect(sanitizePublicInsightHtml('<table><tr><td>표</td></tr></table>')).toBe('표');
});
test('index maintenance plan is repeatable and never connected from a read route',async()=>{
  const {recordIndexPlan,ensureRecordIndexes}=await import('../../worker/lib/record-indexes.js');
  const plan=recordIndexPlan(),names=new Map();
  const db={collection:name=>({createIndex:async(keys,options)=>{const key=name+':'+options.name;expect(keys).toEqual({userId:1,createdAt:-1,_id:-1});names.set(key,keys);}})};
  await ensureRecordIndexes(db);await ensureRecordIndexes(db);expect(names.size).toBe(plan.length);
  expect(readFileSync(new URL('../../worker/routes/records.js',import.meta.url),'utf8')).not.toContain('ensureRecordIndexes');
});
test('new consultation snapshots remain read-only and partial chapter counts stay visible',async()=>{
  const source=(await import('../../lib/records/service-registry.js')).recordService('chat-consultation');
  expect(library.recordStatus({state:'COMPLETED',manifestCount:3,completedChapters:1},source)).toBe('partial');
  expect(library.recordStatus({state:'FORTUNE_FAILED'},source)).toBe('failed');
  expect(library.recordStatus({state:'PAID'},source)).toBe('generating');
  // 끊긴 연이·네오 상담의 복구 진입은 결제 내역이 아니라 그 상담실이다(상담실의 이어서 쓰기 버튼이 재시도를 맡는다).
  expect(library.recordMetadata(source,{_id:'c'.repeat(64),state:'FORTUNE_FAILED'}).recoveryHref).toBe('/fortune-chat/?consultation='+'c'.repeat(64));
});

test('love secret and new year rereads add only the stored practice table; older records and the rest of the meta stay out',async()=>{
  const actionPlan=[{period:'1일차',action:'저녁에 산책한다.',why:'일지 묘목'}];
  stores.loveSecretAiConsultations=[
    seed('1','01',{id:'love-new',status:'completed',sections:[{title:'7일 실천 가이드',body:'본문'}],llmMeta:{reading:{actionPlan},delivery:{groupPlanVersion:3}}}),
    seed('2','02',{id:'love-old',status:'completed',sections:[{title:'7일 실천 가이드',body:'본문'}],llmMeta:{reading:{oneLineDiagnosis:'한 줄'}}})];
  const fresh=(await library.readRecord(owner,'love-secret','love-new')).content;
  expect(fresh.actionPlan).toEqual(actionPlan);expect(fresh).not.toHaveProperty('llmMeta');
  expect((await library.readRecord(owner,'love-secret','love-old')).content).not.toHaveProperty('actionPlan');
  stores.newYearAiConsultations=[seed('3','03',{id:'ny-new',status:'completed',messages:[{role:'assistant',content:'본문'}],llmMeta:{sectionPlanVersion:3,actionPlan}}),seed('4','04',{id:'ny-old',status:'completed',messages:[{role:'assistant',content:'본문'}],llmMeta:{sectionPlanVersion:2}})];
  const year=(await library.readRecord(owner,'new-year','ny-new')).content;
  expect(year.actionPlan).toEqual(actionPlan);expect(year).not.toHaveProperty('llmMeta');
  expect((await library.readRecord(owner,'new-year','ny-old')).content).not.toHaveProperty('actionPlan');
});
test('shared Codex and life-book stores retain the actual billing variant and display identity',async()=>{
  const {recordService}=await import('../../lib/records/service-registry.js');
  expect(library.recordMetadata(recordService('codex'),{id:'compat',mode:'compat'}).serviceId).toBe('master-love-codex-compat');
  const legacy=library.recordMetadata(recordService('life-book'),{id:'legacy',llmMeta:{input:{consultationType:'lifeFortune'}},featureKey:'life-book-ai-consultation'});
  expect(legacy.serviceName).toBe('인생 총운');expect(legacy.serviceId).toBe('life-book-ai-consultation');
});

test('a V2 solo Codex book with short (1,000-char plan) chapters is completed, V1 still checks its floor',async()=>{
  const {recordService}=await import('../../lib/records/service-registry.js');
  const {MASTER_LOVE_CODEX_CHAPTERS_V2}=await import('../../worker/lib/master-love-codex-prompt.mjs');
  const source=recordService('codex');
  const chapterManifest=MASTER_LOVE_CODEX_CHAPTERS_V2.map(spec=>({id:spec.id,ok:true,chars:700}));
  expect(library.recordStatus({status:'completed',mode:'solo',chapterPlanVersion:2,chapterManifest},source)).toBe('completed');
  expect(library.recordStatus({status:'completed',mode:'solo',chapterManifest},source)).toBe('partial');
  expect(library.recordStatus({status:'completed',mode:'solo',chapterPlanVersion:2,chapterManifest:chapterManifest.slice(1)},source)).toBe('partial');
});

test('records carry the review catalog slug for the review-write link, never a content id',async()=>{
  const {recordService}=await import('../../lib/records/service-registry.js');
  const {getReviewProduct}=await import('../../worker/lib/review-product-catalog.js');
  const codex=library.recordMetadata(recordService('codex'),{id:'compat',mode:'compat'});
  expect(codex.reviewProductId).toBe('master-love-codex');expect(getReviewProduct(codex.reviewProductId)).toBeTruthy();
  const lifeBook=library.recordMetadata(recordService('life-book'),{id:'r1',featureKey:'life-book-ai-consultation'});
  expect(lifeBook.reviewProductId).toBe('life-book');expect(lifeBook.reviewProductId).not.toContain('r1');
  expect(library.recordMetadata(recordService('life-book'),{id:'r2',featureKey:'unknown-feature-key'}).reviewProductId).toBe('');
});

test('compass AI reports carry the deep-report billing key so refund revocation checks the right product',async()=>{
  const {recordService}=await import('../../lib/records/service-registry.js');
  const {FEATURE_KEY_PRICE_TABLE}=await import('../../worker/lib/paid-feature-registry.js');
  const compass=library.recordMetadata(recordService('compass'),{id:'r1',status:'completed'});
  expect(compass.serviceId).toBe('destiny-compass-deep-report');expect(FEATURE_KEY_PRICE_TABLE[compass.serviceId]).toBeTruthy();
});

test('풍수 상담 보관함은 해당 주문의 원본 화면으로 연결하고 환불된 기록은 제외한다', async () => {
  const { recordService } = await import('../../lib/records/service-registry.js');
  const row = { executionKey: 'concept:123&user=ignored', featureKey: 'concept-feng-shui', status: 'success' };
  const source = recordService('executions');
  const href = '/consultations/feng-shui/?resultId=concept%3A123%26user%3Dignored';
  expect(library.recordMetadata(source, row)).toMatchObject({ serviceName: '풍수 인테리어', status: 'completed', href });
  expect(library.recordMetadata(source, { ...row, status: 'pending' }).href).toBe(href);
  expect(library.recordMetadata(source, { ...row, status: 'refunded' }).href).not.toBe(href);
  expect(library.recordMetadata(source, { ...row, featureKey: 'concept-nine-charm' }).href).not.toBe(href);
});

test('every shared product retains its display identity and complete saved body',async()=>{
  const { SAVED_FEATURES }=await import('../../lib/records/service-registry.js');
  for(const [featureId,feature] of Object.entries(SAVED_FEATURES)) {
    const chapters=Array.from({length:7},(_,index)=>({title:`저장된 장 ${index+1}`,body:`저장된 본문 ${index+1}`}));
    stores.paid_execution_records=[seed('1','01',{featureId,result:{report:{chapters}}})];
    const detail=await library.readRecord(owner,'paid-results','000000000000000000000001');
    expect(detail.record.serviceId).toBe(featureId);
    expect(detail.record.serviceName).toBe(feature.name);
    expect(detail.content.report.chapters).toEqual(chapters);
    expect(detail.content.report.chapters[6].body).toBe('저장된 본문 7');
  }
});


test('free results are absent from lists and direct detail URLs while paid results remain readable',async()=>{
  stores.destinyBiasCards=[seed('1','01')];
  stores.humanDesignCalculations=[seed('2','02',{accessType:'free'}),seed('3','03',{accessType:'paid'})];
  stores.serviceexecutiontransactions=[seed('4','04',{executionKey:'free',featureKey:'destiny-bias-analyze',metadata:{archive:{title:'무료'}}}),seed('5','05',{executionKey:'paid',featureKey:'tarot-prompt-maker',metadata:{archive:{title:'유료'}}}),seed('6','06',{executionKey:'trial',featureKey:'tarot-prompt-maker',accessType:'free_trial',metadata:{archive:{title:'체험'}}})];
  stores.paid_execution_records=[seed('7','06',{featureId:'free-unknown',result:{report:'무료'}}),seed('8','06',{featureId:'tarot-prompt-maker',result:{report:'유료'}})];
  const listed=await library.listRecords(owner,new URLSearchParams());
  expect(listed.items.map(row=>row.id)).toEqual(['000000000000000000000008','paid','record-3']);
  for(const [source,id] of [['destiny-bias','000000000000000000000001'],['human-design-chart','record-2'],['executions','free'],['executions','trial'],['paid-results','000000000000000000000007']])expect((await route(request('/detail?'+new URLSearchParams({source,id})))).status).toBe(404);
  expect((await route(request('/detail?source=human-design-chart&id=record-3'))).status).toBe(200);
  expect((await route(request('/detail?source=executions&id=paid'))).status).toBe(200);
});

test('unfinished Heukwol records resume their existing consultation rather than payment history',()=>{
 const record=library.recordMetadata({id:'executions',idField:'executionKey',dynamic:true,href:'/ggulggul/',group:'report'},{executionKey:'heukwol:existing',featureKey:'heukwol-warning-consultation',status:'pending',metadata:{archive:{title:'흑월의 경고'}}});
 expect(record.recoveryHref).toBe('/heukwol/?result=heukwol%3Aexisting');
});

test('R7b: held retries show as retry_available with the service retry entry, never as plain failure',async()=>{
  const {recordService}=await import('../../lib/records/service-registry.js');
  const now=Date.parse('2026-11-20T00:00:00Z'),later=new Date(now+86400000),earlier=new Date(now-1000);
  const heukwol={id:'executions',idField:'executionKey',dynamic:true,href:'/ggulggul/',group:'report'};
  const llmHeld=extra=>({status:'generation_failed',llmMeta:{retryable:{since:new Date(now-1000),refundAt:later,...extra}}});
  for(const id of ['new-year','life-book','love-secret','neo','tea']){
    const source=recordService(id);
    expect(library.recordStatus(llmHeld(),source,now)).toBe('retry_available');
    for(const extra of [{refundAt:earlier},{refundRequestedAt:earlier},{settledAt:earlier}])expect(library.recordStatus(llmHeld(extra),source,now)).toBe('failed');
    for(const meta of [{refundEligibleAt:earlier},{billingCleanupPending:true}]){
      const doc=llmHeld();Object.assign(doc.llmMeta,meta);expect(library.recordStatus(doc,source,now)).toBe('failed');
    }
    const refunding=llmHeld();refunding.llmMeta.deliveryRefund={status:'pending'};expect(library.recordStatus(refunding,source,now)).toBe('refund_pending');
    expect(library.recordStatus({status:'partial',llmMeta:{retryable:{refundAt:later,reopenedAt:earlier}}},source,now)).toBe('partial');
  }
  const pending={executionKey:'heukwol:held',featureKey:'heukwol-warning-consultation',status:'pending',metadata:{archive:{title:'흑월'},retryable:{since:earlier,refundAt:later}}};
  expect(library.recordStatus(pending,heukwol,now)).toBe('retry_available');
  // 실제 원장 모양: startServiceExecution 이 premiumStatus:'generating' 을 넣는다. 보류 중이면 생성 중이 아니라 다시 시도 가능이다.
  expect(library.recordStatus({...pending,premiumStatus:'generating'},heukwol,now)).toBe('retry_available');
  expect(library.recordStatus({...pending,premiumStatus:'generating',metadata:{retryable:{refundAt:earlier}}},heukwol,now)).toBe('generating');
  expect(library.recordStatus({...pending,metadata:{retryable:{refundAt:earlier,refundRequestedAt:earlier}}},heukwol,now)).toBe('generating');
  expect(library.recordStatus({...pending,refundStatus:'pending'},heukwol,now)).toBe('refund_pending');
  const codex=recordService('codex');
  const codexHeld=extra=>({id:'c1',status:'generation_failed',deliveryMeta:{reviewRequired:true,reviewReason:'RETRY_AVAILABLE',retryable:{since:earlier,refundAt:later,...extra}}});
  expect(library.recordStatus(codexHeld(),codex,now)).toBe('retry_available');
  for(const extra of [{refundAt:earlier},{closedAt:earlier},{refundRequestedAt:earlier}])expect(library.recordStatus(codexHeld(extra),codex,now)).toBe('failed');
  expect(library.recordStatus({...codexHeld(),deliveryMeta:{reviewReason:'DELIVERY_FAILED',retryable:{refundAt:later,closedAt:earlier}}},codex,now)).toBe('failed');
  // 다시 시도 진입은 각 서비스의 기존 결과·복구 화면이다(결제·결제 내역이 아니다).
  const realNow=Date.now,clock=now;Date.now=()=>clock;
  try{
    expect(library.recordMetadata(codex,codexHeld())).toMatchObject({status:'retry_available',recoveryHref:'/master-love-codex/result/?sessionId=c1',nativeHref:''});
    expect(library.recordMetadata(heukwol,pending)).toMatchObject({status:'retry_available',recoveryHref:'/heukwol/?result=heukwol%3Aheld'});
    expect(library.recordMetadata(recordService('tea'),{resultId:'t1',...llmHeld()})).toMatchObject({status:'retry_available',recoveryHref:'/fortune-tea-house/?recoverResultId=t1'});
    expect(library.recordMetadata(recordService('neo'),{id:'n1',...llmHeld()}).recoveryHref).toBe('/neo-operation-room/result/?attemptId=n1');
    // R10 전문가 상담: 베다점 보류 건은 결과 화면(다시 시도·환불 요청 버튼)으로 간다.
    expect(library.recordMetadata(recordService('vedic'),{id:'v1',...llmHeld()})).toMatchObject({status:'retry_available',recoveryHref:'/vedic-ai/result/?id=v1'});
    expect(library.recordMetadata(recordService('astrology'),{id:'a1',...llmHeld()})).toMatchObject({status:'retry_available',recoveryHref:'/astrology-ai/result/?id=a1'});
    expect(library.recordMetadata(recordService('ziwei'),{id:'z1',...llmHeld()})).toMatchObject({status:'retry_available',recoveryHref:'/ziwei-ai/?cid=z1'});
    expect(library.recordMetadata(recordService('karma'),{id:'k1',...llmHeld()})).toMatchObject({status:'retry_available',recoveryHref:'/karma-destiny-ai/result/?sessionId=k1'});
    // R10 작명: 보관함 원본(paid-results, id=_id)에는 결과 경로가 없어 작명 결과 화면(executionId)으로 보낸다.
    const namingHeld=extra=>({_id:'p1',executionId:'exec-1',featureId:'premium-naming-prompt',status:'generation_failed',result:{namingPrompt:{retryable:{since:earlier,refundAt:later,...extra}}}});
    const paid=recordService('paid-results');
    expect(library.recordMetadata(paid,namingHeld())).toMatchObject({status:'retry_available',recoveryHref:'/naming-ai/result?executionId=exec-1'});
    for(const extra of [{refundAt:earlier},{refundSettledAt:earlier}])expect(library.recordStatus(namingHeld(extra),paid,now)).toBe('failed');
    const due=namingHeld();due.result.namingPrompt.refundEligibleAt=earlier;expect(library.recordStatus(due,paid,now)).toBe('failed');
    const toss=namingHeld();toss.result.namingPrompt.tossIntentId='t';expect(library.recordStatus(toss,paid,now)).toBe('failed');
  }finally{Date.now=realNow;}
  for(const field of ['result.namingPrompt.retryable','result.namingPrompt.refundEligibleAt','result.namingPrompt.tossIntentId','executionId','llmMeta.retryable','llmMeta.refundEligibleAt','llmMeta.billingCleanupPending','metadata.retryable','deliveryMeta.retryable','deliveryMeta.reviewReason'])expect(library.RECORD_METADATA_PROJECTION[field]).toBe(1);
});
test('light saju bundle unlocks are listed for their owner and reopen the saju result without a stored body',async()=>{
  const models=await import('../../worker/lib/models.js');
  const cards=models.ProfileCard.collection.collectionName, href='/ggulggul/?action=cdOneStepFreeSajuEntry&section=summaryCard';
  stores[cards]=[{userId:owner,profileId:'p-me',name:'나'},{userId:foreign,profileId:'p-me',name:'남의 프로필'}];
  stores.content_entitlements=[
    seed('1','01',{topic:undefined,featureKey:'saju_lifetime_bundle',status:'ACTIVE',scope:'BIRTH',profileId:'birth:secret',purchaseProfileId:'p-me',orderId:'order-1'}),
    seed('2','02',{featureKey:'saju_lifetime_bundle',status:'REFUNDED',purchaseProfileId:'p-me'}),
    seed('3','03',{featureKey:'other_feature',status:'ACTIVE'}),
    seed('4','04',{featureKey:'saju_lifetime_bundle',status:'ACTIVE',userId:foreign}),
  ];
  const body=await (await route(request('?source=saju-bundle'),{})).json();
  expect(body.items).toHaveLength(1);
  expect(body.items[0]).toMatchObject({source:'saju-bundle',status:'saved',href:href+'&profile=p-me',nativeHref:href+'&profile=p-me',serviceName:'라이트 사주 풀이',title:'나 프로필',question:'',reviewProductId:expect.any(String)});
  expect(JSON.stringify(body.items[0])).not.toMatch(/birth:secret|order-1/);
  const detail=await (await route(request('/detail?source=saju-bundle&id='+body.items[0].id),{})).json();
  expect(detail.content).toEqual({});expect(detail.record.nativeHref).toBe(href+'&profile=p-me');
  user=foreign;
  const other=await (await route(request('?source=saju-bundle'),{})).json();
  expect(other.items.map(item=>item.id)).not.toContain(body.items[0].id);
  expect((await route(request('/detail?source=saju-bundle&id='+body.items[0].id),{})).status).toBe(404);
});
test('light saju bundle migration copies list one purchase once and reopen only the owner card',async()=>{
  const models=await import('../../worker/lib/models.js');
  const cards=models.ProfileCard.collection.collectionName, href='/ggulggul/?action=cdOneStepFreeSajuEntry&section=summaryCard';
  stores[cards]=[{userId:owner,profileId:'p-mom',name:'엄마'},{userId:foreign,profileId:'p-other',name:'남의 프로필'}];
  const bundle=extra=>({topic:undefined,featureKey:'saju_lifetime_bundle',status:'ACTIVE',...extra});
  stores.content_entitlements=[
    // 같은 주문 A: 원 PROFILE 행 + 출생 기반 BACKFILL 사본 → 원 행(가장 작은 _id) 하나만.
    seed('11','05',bundle({scope:'PROFILE',profileId:'p-mom',orderId:'order-A'})),
    seed('12','09',bundle({scope:'BIRTH',profileId:'birth:aaa',purchaseProfileId:'p-mom',orderId:'order-A',source:'BACKFILL'})),
    // 원 행이 환불되면 남은 열람 가능 사본이 대표가 된다(구매가 사라지지 않는다).
    seed('13','06',bundle({status:'REFUNDED',scope:'PROFILE',profileId:'p-mom',orderId:'order-B'})),
    seed('14','10',bundle({scope:'BIRTH',profileId:'birth:bbb',purchaseProfileId:'p-mom',orderId:'order-B'})),
    // 주문 번호가 없으면 묶지 않는다.
    seed('15','07',bundle({scope:'BIRTH',profileId:'birth:ccc',purchaseProfileId:'p-gone'})),
    seed('16','08',bundle({scope:'BIRTH',profileId:'birth:ddd',purchaseProfileId:'p-gone'})),
    // 다른 계정의 같은 주문 번호·작은 _id 는 이 계정 행을 가리지 않고, 남의 카드 id 를 링크에 싣지 않는다.
    seed('10','04',bundle({userId:foreign,scope:'BIRTH',purchaseProfileId:'p-other',orderId:'order-C'})),
    seed('17','11',bundle({scope:'BIRTH',profileId:'birth:eee',purchaseProfileId:'p-other',orderId:'order-C'})),
  ];
  const body=await (await route(request('?source=saju-bundle'),{})).json();
  expect(body.items.map(item=>item.id).sort()).toEqual(['11','14','15','16','17'].map(id=>id.padStart(24,'0')).sort());
  const byId=Object.fromEntries(body.items.map(item=>[item.id.replace(/^0+/,''),item]));
  expect(byId['11']).toMatchObject({href:href+'&profile=p-mom',title:'엄마 프로필'});
  expect(byId['14'].href).toBe(href+'&profile=p-mom');
  expect(byId['15']).toMatchObject({href,title:'라이트 사주 풀이'});
  expect(byId['17'].href).toBe(href);
  expect(JSON.stringify(body.items)).not.toMatch(/birth:|order-|p-other|p-gone/);
  // 가려진 사본도 소유자의 직접 열람은 막지 않는다(숨김이 아니라 목록 중복 제거).
  const copy=await (await route(request('/detail?source=saju-bundle&id='+'12'.padStart(24,'0')),{})).json();
  expect(copy.record.nativeHref).toBe(href+'&profile=p-mom');
});
