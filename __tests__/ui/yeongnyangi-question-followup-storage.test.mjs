import '../../scripts/lib/mock-network-guard.cjs';
import {RUNTIME_LOCALES} from '../../lib/i18n/locale-normalize.js';
import {test,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
const require=createRequire(import.meta.url),Module=require('node:module');
globalThis.__conversationTest={};
const mocks={
 'worker/lib/db.js':`export const connectDb=async()=>{};export const withMongoRetry=async(e,f)=>f();`,
 'worker/yeongnyangi/repository.js':`export const ownerId=x=>x;export const readRequest=async(e,u,id)=>{const t=globalThis.__conversationTest;if(u!==t.row.userId||id!==t.row._id)throw Error('NOT_FOUND');if(t.revoked)throw Error('PAYMENT_NOT_ACTIVE');return structuredClone(t.row);};export const YeongnyangiRequest={findOne:()=>({lean:async()=>structuredClone(globalThis.__conversationTest.row)}),findOneAndUpdate:(q,update)=>({lean:async()=>{const t=globalThis.__conversationTest,c=t.row.generationCheckpoint?.conversation,rev=q['generationCheckpoint.conversation.revision'];if(q.userId!==t.row.userId||q.state!==t.row.state||(typeof rev==='number'?c?.revision!==rev:c!==undefined))return null;const after=update.$set['generationCheckpoint.conversation'];if(t.failBeforeSave&&after.exchanges.length)throw Error('STORAGE_FAILED');t.row.generationCheckpoint={...t.row.generationCheckpoint,conversation:structuredClone(after)};if(t.failAfterSave&&after.exchanges.length)throw Error('WRITE_RESPONSE_LOST');return structuredClone(t.row);}})};`,
 'worker/lib/gemini.js':`export const callGeminiText=async(e,input,options)=>{const t=globalThis.__conversationTest;t.sent={input:JSON.parse(input),options};t.calls++;if(t.barrier)await t.barrier;if(t.blocked)return {ok:false,error:'LLM_CONTENT_BLOCKED'};if(t.providerFailed)throw Error('PROVIDER_FAILED');return {ok:true,text:JSON.stringify(t.reply),finishReason:'STOP'};};`,
};
const bundle=await build({stdin:{contents:"export {compactFollowupEvidence} from './worker/yeongnyangi/question-followup-evidence'; export {questionConversation,recoverPremiumFollowup} from './worker/yeongnyangi/question-followup';",resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'cjs',write:false,plugins:[{name:'isolated-paid-boundaries',setup(b){b.onLoad({filter:/worker[\\/]/},args=>{const key=Object.keys(mocks).find(k=>args.path.replaceAll('\\','/').endsWith(k));return key?{contents:mocks[key],loader:'ts'}:undefined;});}}]});
const loaded=new Module(path.resolve('question-storage-test.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(bundle.outputFiles[0].text,loaded.id);
const {questionConversation}=loaded.exports;
const id='a'.repeat(64),user='owner',body={id:'11111111-1111-4111-8111-111111111111',question:'이 조언을 어떻게 표현할까?'};
beforeEach(()=>{globalThis.__conversationTest={calls:0,reply:{kind:'answer',answered:true,text:'계산된 근거를 행동으로 옮기는 답변입니다.',reason:'저장된 일간은 표현의 방식을 살펴볼 근거입니다.',action:'오늘은 부탁의 범위를 정리해서 말해 보세요.',sources:['saju.pillars']},row:{_id:id,userId:user,state:'COMPLETED',accessMethod:'FAMILY',chapters:[{summary:'저장된 기본 답변'}],snapshot:{questionContract:{version:'question-consultation-20261007',followups:1},manifest:[{version:'reading-v6',questionPolicy:'question-consultation-20261007',systems:['saju'],factSelectors:{saju:['pillars']}}],analysis:{contexts:{saju:{domain:'saju',facts:[{id:'saju.pillars',label:'pillars',value:{day:'甲子'}}],limitations:[]}}}}}};});
test('concurrent posts reserve one slot; duplicate retry returns saved answer without a call',async()=>{
 const t=globalThis.__conversationTest;let release;t.barrier=new Promise(r=>release=r);
 const first=questionConversation({},user,id,body);
 await new Promise(r=>setImmediate(r));
 await assert.rejects(questionConversation({},user,id,{...body,id:'22222222-2222-4222-8222-222222222222'}),/QUESTION_FOLLOWUP_BUSY/);
 release();await first;
 assert.equal(t.row.generationCheckpoint.conversation.used,1);
 const original=structuredClone(t.row.chapters);
 await questionConversation({},user,id,body);
 assert.equal(t.calls,1);assert.deepEqual(t.row.chapters,original);
});
test('a blocked model answer stores only a support notice without consuming a follow-up',async()=>{
 const t=globalThis.__conversationTest;t.blocked=true;
 await questionConversation({},user,id,body);
 const saved=t.row.generationCheckpoint.conversation;
 assert.equal(saved.used,0);assert.equal(saved.exchanges[0].reply.kind,'support');
 assert.match(saved.exchanges[0].reply.text,/다른 질문/);
 await questionConversation({},user,id,body);assert.equal(t.calls,1);
});

test('a lost save response rereads durable answer and does not charge twice',async()=>{
 const t=globalThis.__conversationTest;t.failAfterSave=true;
 const saved=await questionConversation({},user,id,body);
 assert.equal(saved.generationCheckpoint.conversation.used,1);
 await questionConversation({},user,id,body);assert.equal(t.calls,1);
});
test('generation and storage failure retain quota; only same pending request may retry',async()=>{
 for(const failure of ['providerFailed','failBeforeSave']){
  const t=globalThis.__conversationTest;t[failure]=true;
  await assert.rejects(questionConversation({},user,id,body));
  assert.equal(t.row.generationCheckpoint.conversation.used,0);
  t[failure]=false;t.row.generationCheckpoint.conversation.pending.until=0;
  await questionConversation({},user,id,body);
  assert.equal(t.row.generationCheckpoint.conversation.used,1);
  // New iteration starts another isolated saved consultation.
  t.row.generationCheckpoint=undefined;t.calls=0;
 }
});
test('insufficient evidence and clarification are persisted without spending a question',async()=>{
 const t=globalThis.__conversationTest;
 t.reply={kind:'clarification',answered:false,text:'현재 상황 중 어느 부분을 먼저 적용할까요?',sources:[]};
 await questionConversation({},user,id,body);
 assert.equal(t.row.generationCheckpoint.conversation.used,0);
 t.reply={kind:'insufficient',answered:false,text:'이 계산만으로 핵심 질문에 답할 수 없어요.',sources:[]};
 await questionConversation({},user,id,{...body,id:'33333333-3333-4333-8333-333333333333',question:'요청한 정보의 보충이에요'});
 assert.equal(t.row.generationCheckpoint.conversation.used,0);
 assert.equal(t.row.generationCheckpoint.conversation.exchanges[1].intentId,body.id);
});
test('2.1e: a Korean answer loses its disclaimer sentence; an insufficient reply keeps its limit as written',async()=>{
 const t=globalThis.__conversationTest;t.row.snapshot.questionContract.followups=2;
 t.reply={...t.reply,text:'계산된 근거를 오늘의 행동으로 옮기는 방법을 차근차근 정리한 답변입니다. 물론 사주는 정해진 미래가 아니에요.'};
 await questionConversation({},user,id,body);
 const [answer]=t.row.generationCheckpoint.conversation.exchanges.map(e=>e.reply);
 assert.deepEqual(answer.text.split('\n\n'),['계산된 근거를 오늘의 행동으로 옮기는 방법을 차근차근 정리한 답변입니다.',t.reply.reason,t.reply.action]);
 const limit='이 계산만으로 핵심 질문에 답할 수 없어요. 사주는 정해진 미래가 아니에요.';
 t.reply={kind:'insufficient',answered:false,text:limit,sources:[]};
 await questionConversation({},user,id,{...body,id:'44444444-4444-4444-8444-444444444444',question:'다른 질문이에요'});
 assert.equal(t.row.generationCheckpoint.conversation.exchanges[1].reply.text,limit);
});
test('owner and historical funding proof protect followups; close never removes original result',async()=>{
 const t=globalThis.__conversationTest;
 await assert.rejects(questionConversation({},'other',id,body),/NOT_FOUND/);assert.equal(t.calls,0);
 t.revoked=true;await assert.rejects(questionConversation({},user,id,body),/PAYMENT_NOT_ACTIVE/);assert.equal(t.calls,0);
 t.revoked=false;await questionConversation({},user,id,{action:'close'});
 assert.equal(t.row.generationCheckpoint.conversation.used,0);assert.equal(t.row.chapters.length,1);
 await assert.rejects(questionConversation({},user,id,body),/QUESTION_CONVERSATION_CLOSED/);
});


test('pending refund and revocation during generation never store or consume a followup',async()=>{
 const t=globalThis.__conversationTest;
 t.row.generationCheckpoint={deliveryRefund:{status:'pending'}};
 await assert.rejects(questionConversation({},user,id,body),/FOLLOWUP_NOT_AVAILABLE/);assert.equal(t.calls,0);
 delete t.row.generationCheckpoint;
 let release;t.barrier=new Promise(r=>release=r);
 const pending=questionConversation({},user,id,body);await new Promise(r=>setImmediate(r));
 t.row.state='REFUNDED';release();
 await assert.rejects(pending,/FOLLOWUP_NOT_AVAILABLE/);
 assert.equal(t.row.generationCheckpoint.conversation.used,0);assert.equal(t.row.generationCheckpoint.conversation.exchanges.length,0);
});


test('stored persona and grounded recognition reach followups without changing the quota contract',async()=>{
 const t=globalThis.__conversationTest;let common;
 for(const persona of [undefined,'yeoni','neo']){
  t.row.snapshot.persona=persona;
  t.row.snapshot.manifest[0].factSelectors.saju.push('tenGodsByPillar');
  t.row.snapshot.analysis.contexts.saju.facts.push({id:'saju.tenGodsByPillar',label:'tenGodsByPillar',value:{month:'정관'}});
  t.row.snapshot.manifest[0].factSelectors.saju.push('tenGods');
  t.row.snapshot.analysis.contexts.saju.facts.push({id:'saju.tenGods',label:'tenGods',value:{비견:2.35,겁재:1}});
  t.row.generationCheckpoint=undefined;
  await questionConversation({},user,id,body);
  assert.ok(t.sent.input.recognition.lenses.length);
  assert.equal(t.sent.input.recognition.version,'grounded-recognition-20261007');
  assert.match(t.sent.options.systemPrompt,/전체 성향 분석을 반복하지 않고/);
  assert.match(t.sent.options.systemPrompt,/다른 주제도 저장된 체계와 근거가 뒷받침하면 답한다/);
  assert.match(t.sent.options.systemPrompt,/새로운 차트·카드·시기 계산이 반드시 필요하면 new_consultation/);
  assert.doesNotMatch(JSON.stringify(t.sent.input.evidence),/2\.35/);
  assert.equal(t.row.snapshot.analysis.contexts.saju.facts.find(f=>f.label==='tenGods').value.비견,2.35);
  assert.ok(t.sent.options.systemPrompt.includes(persona==='yeoni'?'연이':persona==='neo'?'네오':'영냥이'));
  if(persona)assert.ok(!t.sent.options.systemPrompt.includes('너는 영냥이'));
  assert.equal(t.sent.options.maxProviderAttempts,1);
  assert.equal(t.row.generationCheckpoint.conversation.used,1);
  assert.equal(t.sent.input.recognition.placement,'followup');
  assert.ok(t.sent.options.systemPrompt.includes('계산 사실 → 쉬운 의미'));
  const rules=t.sent.options.systemPrompt.split('계산 사실 → 쉬운 의미')[1];
  if(common)assert.equal(rules,common);else common=rules;
 }
});

test('separate chapters retain their own fact IDs for a different follow-up concern',async()=>{
 const t=globalThis.__conversationTest;
 t.row.snapshot.manifest[0].factIds=['saju.pillars'];
 t.row.snapshot.manifest.push({...t.row.snapshot.manifest[0],factIds:['saju.tenGodsByPillar'],factSelectors:{saju:['tenGodsByPillar']}});
 t.row.snapshot.analysis.contexts.saju.facts.push({id:'saju.tenGodsByPillar',label:'tenGodsByPillar',value:{month:'정관'}});
 await questionConversation({},user,id,{...body,question:'다른 고민인 직장에서는 무엇을 살펴볼까요?'});
 assert.ok(t.sent.input.evidence.some(f=>f.id==='saju.pillars'));
 assert.ok(t.sent.input.evidence.some(f=>f.id==='saju.tenGodsByPillar'));
});

for(const limit of [5,7])test('fusion '+limit+' followups use all saved chapter evidence and the stored total budget',async()=>{
 const t=globalThis.__conversationTest;
 t.row.snapshot.questionContract={...t.row.snapshot.questionContract,followups:limit,readingBudget:{followup:[2400,3000]}};
 t.row.snapshot.manifest.push({...t.row.snapshot.manifest[0],factSelectors:{saju:['tenGodsByPillar']}});
 t.row.snapshot.analysis.contexts.saju.facts.push({id:'saju.tenGodsByPillar',label:'tenGodsByPillar',value:{month:'정관'}});
 for(let i=0;i<limit;i++)await questionConversation({},user,id,{...body,id:crypto.randomUUID(),question:'실행 계획의 '+(i+1)+'번째 조건을 구체적으로 설명해 주세요.'});
 assert.deepEqual(t.sent.input.answerTargetChars,[2400,3000]);
 assert.ok(t.sent.input.evidence.some(f=>f.id==='saju.tenGodsByPillar'));
 assert.equal(t.row.generationCheckpoint.conversation.used,limit);
 assert.equal(t.sent.options.maxProviderAttempts,1);
 await assert.rejects(questionConversation({},user,id,{...body,id:crypto.randomUUID()}));
 assert.equal(t.calls,limit);
});

const COPIED='일간 갑목은 곧게 뻗는 나무처럼 원칙을 먼저 세우고 그 안에서 움직이려는 성향을 보여 줍니다.';
const REASON='월지 정관은 정해진 질서 안에서 인정을 받을 때 힘이 난다는 뜻이라 범위를 정하면 판단이 쉬워집니다.';
const repeatReply=(text,reason=REASON)=>({kind:'answer',answered:true,text,reason,action:'오늘은 부탁할 일을 한 문장으로 적고 상대가 바로 답할 수 있게 마감까지 함께 말해 보세요.',sources:['saju.pillars']});
function repeatOrder(t,repeatPolicy){
 t.row.chapters=[{summary:'저장된 기본 답변',blocks:[{title:'성향',paragraphs:[COPIED+' 짧은 맺음.']}]}];
 t.row.snapshot.questionContract={...t.row.snapshot.questionContract,followups:2,readingBudget:{followup:[100,200]}};
 if(repeatPolicy)t.row.snapshot.manifest[0].repeatPolicy=repeatPolicy;
 t.reply=repeatReply(COPIED+' 그래서 이번 질문에서는 부탁할 범위를 먼저 정해 두는 편이 마음을 덜 소모하게 해 줍니다.');
}
test('sentence-v1 followups drop sentences copied from chapters and earlier answers, keeping every paragraph and the floor',async()=>{
 const t=globalThis.__conversationTest;repeatOrder(t,'sentence-v1');
 await questionConversation({},user,id,body);
 t.reply=repeatReply('두 번째 질문에서는 상대의 속도를 먼저 확인하고 그 속도에 맞춰 요청 시점을 고르는 쪽이 편합니다.','앞선 기준은 그대로 두되 시점만 조정하면 됩니다. '+REASON);
 await questionConversation({},user,id,{...body,id:crypto.randomUUID(),question:'언제 말하면 좋을까?'});
 const [first,second]=t.row.generationCheckpoint.conversation.exchanges.map(e=>e.reply);
 assert.equal(t.calls,2);
 assert.equal(first.kind,'answer');assert.deepEqual(first.sources,['saju.pillars']);
 assert.ok(!first.text.includes(COPIED));assert.match(first.text,/부탁할 범위를 먼저 정해/);
 assert.equal(second.text.split(REASON).length,1);assert.match(second.text,/시점만 조정하면 됩니다\./);
 for(const reply of [first,second]){
  assert.equal(reply.text.split('\n\n').length,3);
  assert.ok(Array.from(reply.text.replace(/\s+/g,' ')).length>=70);
 }
});
test('followups of orders without repeatPolicy are stored byte for byte',async()=>{
 const t=globalThis.__conversationTest;repeatOrder(t);
 await questionConversation({},user,id,body);
 const saved=t.row.generationCheckpoint.conversation.exchanges[0].reply;
 assert.equal(saved.text,[t.reply.text,t.reply.reason,t.reply.action].join('\n\n'));
 assert.equal(t.calls,1);
});

test('D8: single-system follow-ups keep the 60-second timeout; assorted and omakase follow-ups get 90 seconds',async()=>{
 const t=globalThis.__conversationTest;
 for(const [fishId,ms] of [[undefined,60000],['mackerel',60000],['tuna',60000],['assorted',90000],['omakase',90000]]){
  t.row.snapshot.product={...t.row.snapshot.product,fishId};t.row.generationCheckpoint=undefined;
  await questionConversation({},user,id,{...body,id:crypto.randomUUID()});
  assert.equal(t.sent.options.timeoutMs,ms,String(fishId));
 }
});

test('oversized history offers a same-entitlement thread before provider call and resumes with the saved draft',async()=>{
 const t=globalThis.__conversationTest;
 const previous=Array.from({length:2},(_,index)=>({id:`old-${index}`,question:`이전 질문 ${index}`,intentId:`old-${index}`,reply:{kind:'answer',text:'이전 답변입니다. '.repeat(1500),sources:['saju.pillars']}}));
 t.row.snapshot.questionContract={...t.row.snapshot.questionContract,followups:4};
 t.row.chapters=Array.from({length:20},(_,index)=>({id:`long-${index}`,title:`기존 상담 ${index}`,summary:'기존 상담의 정확한 요약입니다. '.repeat(300),highlights:[]}));
 t.row.generationCheckpoint={conversation:{revision:2,used:2,closed:false,calls:2,exchanges:previous,threadId:'thread-0',threadIndex:0}};
 const rolloverId='44444444-4444-4444-8444-444444444444';
 await questionConversation({},user,id,{id:rolloverId,question:'이 맥락에서 다음 행동을 알려 주세요.'});
 assert.equal(t.calls,0,'provider must not run before rollover');
 let c=t.row.generationCheckpoint.conversation;
 assert.equal(c.used,2);assert.equal(c.calls,2);assert.equal(c.continuation.id,rolloverId);assert.equal(c.pending,undefined);
 await questionConversation({},user,id,{action:'continue',id:rolloverId});
 c=t.row.generationCheckpoint.conversation;
 assert.equal(c.used,2);assert.equal(c.archivedThreads.length,1);assert.deepEqual(c.draft,{id:rolloverId,question:'이 맥락에서 다음 행동을 알려 주세요.'});
 assert.equal(c.exchanges.length,0);
 await questionConversation({},user,id,{id:c.draft.id,question:c.draft.question});
 assert.equal(t.calls,1);assert.equal(t.row.generationCheckpoint.conversation.used,3);
 assert.equal(t.row.generationCheckpoint.conversation.archivedThreads[0].exchanges.length,2);
});

// 2026-11 참치 장애: 기록 0건이어도 기본 맥락(계산 근거·장 요약)이 50,000자를 넘으면 같은 이어가기가 반복 제안됐다.
const bigChapters=count=>Array.from({length:count},(_,index)=>({id:`big-${index}`,title:`장 ${index}`,summary:'기존 상담의 정확한 요약입니다. '.repeat(120),highlights:Array.from({length:6},()=>'하이라이트 문장입니다. '.repeat(30))}));
test('large base context with no history answers directly instead of re-offering a new thread',async()=>{
 const t=globalThis.__conversationTest;
 t.row.snapshot.questionContract={...t.row.snapshot.questionContract,followups:6};
 t.row.chapters=bigChapters(24);
 t.row.generationCheckpoint={conversation:{revision:5,used:4,closed:false,calls:4,exchanges:[],threadId:'thread-1',threadIndex:1,archivedThreads:[{id:'thread-0',index:0,exchanges:[],closedAt:1}]}};
 await questionConversation({},user,id,{id:'55555555-5555-4555-8555-555555555555',question:'제가 가장 먼저 바꿔 볼 행동은 무엇인가요?'});
 const c=t.row.generationCheckpoint.conversation;
 assert.ok(JSON.stringify(t.sent.input).length>50000,'fixture must exceed the safe context');
 assert.equal(t.calls,1);assert.equal(c.used,5);assert.equal(c.continuation,undefined);assert.equal(c.threadIndex,1);
});
test('a customer stuck on a re-offered continuation gets the draft back without another archived thread',async()=>{
 const t=globalThis.__conversationTest;
 const stuckId='66666666-6666-4666-8666-666666666666',question='주의해야 할 선택의 종류를 알려 주세요.';
 t.row.snapshot.questionContract={...t.row.snapshot.questionContract,followups:6};
 t.row.chapters=bigChapters(24);
 t.row.generationCheckpoint={conversation:{revision:6,used:4,closed:false,calls:4,exchanges:[],threadId:'thread-1',threadIndex:1,
  archivedThreads:[{id:'thread-0',index:0,exchanges:[],closedAt:1}],continuation:{id:stuckId,reason:'context_limit',question,createdAt:2},lastContinuation:{id:stuckId,threadId:'thread-1'}}};
 await questionConversation({},user,id,{action:'continue',id:stuckId});
 let c=t.row.generationCheckpoint.conversation;
 assert.equal(c.continuation,undefined);assert.deepEqual(c.draft,{id:stuckId,question});assert.equal(c.archivedThreads.length,1);assert.equal(c.threadIndex,1);
 await questionConversation({},user,id,{id:stuckId,question});
 c=t.row.generationCheckpoint.conversation;
 assert.equal(t.calls,1);assert.equal(c.used,5);assert.equal(c.continuation,undefined);
});
test('context above the hard limit routes to support without a provider call or used count',async()=>{
 const t=globalThis.__conversationTest;
 t.row.snapshot.questionContract={...t.row.snapshot.questionContract,followups:6};
 t.row.chapters=bigChapters(60);
 t.row.generationCheckpoint={conversation:{revision:1,used:1,closed:false,calls:1,exchanges:[],threadId:'thread-0',threadIndex:0}};
 await assert.rejects(questionConversation({},user,id,{id:'77777777-7777-4777-8777-777777777777',question:'다음 행동을 알려 주세요.'}),/QUESTION_FOLLOWUP_SUPPORT/);
 assert.equal(t.calls,0);assert.equal(t.row.generationCheckpoint.conversation.used,1);
});

test('a money followup switches a stored love consultation without dropping evidence',async()=>{
 const t=globalThis.__conversationTest;
 t.row.snapshot.analysis.topicId='love';
 t.row.snapshot.manifest[0].version='destiny-book-v6';
 t.row.snapshot.manifest[0].factSelectors.saju=['pillars','healthBasis'];
 t.row.snapshot.analysis.contexts.saju.facts.unshift({id:'saju.healthBasis',label:'healthBasis',value:{rest:'daily'}});
 t.row.generationCheckpoint={analysis:{version:'ask-analysis-v1',questions:[{category:'love'}]}};
 await questionConversation({},user,id,{...body,question:'그럼 올해 돈은 어때요?'});
 assert.equal(t.sent.input.topic.relation,'switch');assert.equal(t.sent.input.topic.intent.primary,'money');
 assert.match(t.sent.options.systemPrompt,/followup-topic-v1/);
 assert.match(t.sent.options.systemPrompt,/돈|수입/);
 assert.ok(t.sent.input.focusFactIds.includes('saju.pillars'));
 assert.equal(t.sent.input.evidence.length,2);assert.equal(t.sent.input.evidence[0].id,'saju.pillars');
 assert.deepEqual(t.sent.input.evidence.map(f=>f.id).sort(),['saju.healthBasis','saju.pillars']);
 assert.equal(t.row.generationCheckpoint.conversation.exchanges[0].intent.primary,'money');
 assert.equal(t.row.generationCheckpoint.analysis.version,'ask-analysis-v1');
});
test('a pair without partner facts supplies needs_new but preserves model kind validation',async()=>{
 const t=globalThis.__conversationTest;t.reply={kind:'new_consultation',text:'두 사람 비교에는 상대의 정보가 필요합니다.',sources:[]};
 await questionConversation({},user,id,{...body,question:'남친이랑 궁합은요?'});
 assert.equal(t.sent.input.topic.relation,'needs_new');assert.equal(t.sent.input.topic.reason,'partner');
 assert.equal(t.row.generationCheckpoint.conversation.used,0);
});
test('multiple intentions ask for clarification without charging',async()=>{
 const t=globalThis.__conversationTest;t.reply={kind:'clarification',text:'연애와 이직 중 먼저 볼 질문 하나를 골라 주세요.',sources:[]};
 await questionConversation({},user,id,{...body,question:'연애랑 이직 둘 다요'});
 assert.equal(t.sent.input.topic.intent.multiIntent,true);assert.equal(t.row.generationCheckpoint.conversation.used,0);
});
test('crisis uses existing localized support without a model request or spent answer',async()=>{
 const t=globalThis.__conversationTest;t.row.snapshot.locale='en';
 const chapters=structuredClone(t.row.chapters);
 await questionConversation({},user,id,{...body,question:'죽고 싶어요'});
 assert.equal(t.calls,0);assert.equal(t.sent,undefined);
 const saved=t.row.generationCheckpoint.conversation;
 assert.equal(saved.used,0);assert.equal(saved.calls,1);assert.equal(saved.exchanges[0].reply.kind,'support');
 assert.match(saved.exchanges[0].reply.text,/safety/);assert.deepEqual(t.row.chapters,chapters);
});

test('the next followup uses the last saved topic without another classification call',async()=>{
 const t=globalThis.__conversationTest;t.row.snapshot.analysis.topicId='love';t.row.snapshot.questionContract.followups=3;
 await questionConversation({},user,id,{...body,question:'올해 돈은 어때요?'});
 await questionConversation({},user,id,{id:'33333333-3333-4333-8333-333333333333',question:'저축은 어떻게 시작할까요?'});
 assert.equal(t.sent.input.topic.previous,'money');assert.equal(t.sent.input.topic.relation,'same');
 assert.equal(t.row.generationCheckpoint.conversation.used,2);
});

test('a pinned followup selects only matching events and drops previous private prose after withdrawal',async()=>{
 const t=globalThis.__conversationTest,env={LIFE_CALIBRATION_V1:'yeongnyangi'};
 t.row.profileId='self';Object.assign(t.row.snapshot,{lifeCalibration:'life-calibration-v1',lifeHistoryRevision:'original'});
 t.row.snapshot.analysis.topicId='love';t.row.snapshot.questionContract.followups=3;
 let consent=true;const calls=[];
 const load=async(_env,args)=>{calls.push(args);return consent?{status:'ok',sourceHash:'original',calibration:{
   engines:{saju:{status:'available',overall:{status:'applied'},used:[{year:2016,domain:'relationship',outcome:'bad'},{year:2018,domain:'money',outcome:'good'}]}}}}:{status:'consent-required'};};
 await questionConversation(env,user,id,{...body,question:'올해 돈은 어때요?'},load);
 assert.deepEqual(calls,[{uid:user,profileId:'self',cacheOnly:true}]);
 assert.match(t.sent.input.personalHistory,/2018년 재정/);assert.doesNotMatch(t.sent.input.personalHistory,/2016년/);
 assert.equal(t.sent.input.originalAnswers.length,1);
 t.row.generationCheckpoint.historyChapter=0;
 assert.equal(t.sent.input.topic.relation,'switch');const evidence=t.sent.input.evidence;
 assert.equal(t.row.generationCheckpoint.conversation.exchanges[0].reply.usedLifeHistory,true);
 consent=false;
 assert.equal(await t.sent.options.optionalPrompt.allow(),false);assert.equal(JSON.parse(t.sent.options.optionalPrompt.baseline).personalHistory,undefined);
 await questionConversation(env,user,id,{id:crypto.randomUUID(),question:'저축은 어떻게 시작할까요?'},load);
 assert.equal(t.sent.input.personalHistory,undefined);assert.equal(t.sent.input.history[0].text,'');assert.equal(t.sent.input.originalAnswers.length,0);
 assert.deepEqual(t.sent.input.evidence,evidence);assert.equal(t.row.generationCheckpoint.conversation.used,2);
 assert.equal(t.row.generationCheckpoint.conversation.calls,2);assert.equal(t.calls,2);
});

test('large followup evidence expands to every original value in order, including conflicting variants of one source',()=>{
 const charts=Array.from({length:8},(_,i)=>({periodYear:2026+i,houseNumber:i+1,interpretation:'the same detailed interpretation from the permitted calculation',optional:undefined}));
 const facts=[{id:'chart.periods',label:'short period',value:charts.slice(0,5)},{id:'chart.periods',label:'full period',value:charts},{id:'tarot.reading',label:'draw',value:{positions:charts,card:'Queen of Cups'}}];
 const {evidence,evidenceDictionary}=loaded.exports.compactFollowupEvidence(facts);
 assert.ok(evidenceDictionary.values.length);
 assert.ok(evidenceDictionary.fields.length);
 const decode=value=>{
   if(typeof value==='string'&&/^#\d+$/.test(value))return decode(evidenceDictionary.values[Number(value.slice(1))]);
   if(Array.isArray(value)){
     if(typeof value[0]==='string'&&/^@\d+$/.test(value[0])){
       const fields=evidenceDictionary.fields[Number(value[0].slice(1))];
       return Object.fromEntries(fields.map((key,index)=>[key,decode(value[index+1])]));
     }
     return value.map(decode);
   }
   if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,child])=>[key,decode(child)]));
   return value;
 };
 assert.deepEqual(decode(evidence),JSON.parse(JSON.stringify(facts)));
 for(const value of ['#13',['@7','ordinary text']]){
   const withLiteral=[...facts,{id:'source',label:'literal',value}];
   assert.equal(loaded.exports.compactFollowupEvidence(withLiteral).evidenceDictionary,undefined);
 }
});

test('large base and history can continue with the original question when history alone exceeds the hard limit',async()=>{
 const t=globalThis.__conversationTest;
 t.row.snapshot.questionContract.followups=5;
 t.row.chapters=bigChapters(35);
 t.row.generationCheckpoint={conversation:{revision:2,used:2,closed:false,calls:2,exchanges:Array.from({length:2},(_,i)=>({
   id:'old-'+i,question:'이전 질문',intentId:'old-'+i,reply:{kind:'answer',sources:['saju.pillars'],text:'앞에서 설명한 판단 기준입니다. '.repeat(700)}
 }))}};
 await questionConversation({},user,id,body);
 assert.equal(t.calls,0);
 assert.equal(t.row.generationCheckpoint.conversation.continuation.id,body.id);
 await questionConversation({},user,id,{action:'continue',id:body.id});
 const row=await questionConversation({},user,id,body);
 assert.equal(t.sent.input.question,body.question);
 assert.equal(row.generationCheckpoint.conversation.used,3);
 assert.equal(t.calls,1);
});

test('blocked followups keep the purchased language and entitlement in every supported locale',async()=>{
 const t=globalThis.__conversationTest;
 t.blocked=true;
 const notices=new Set();
 for(const locale of RUNTIME_LOCALES){
   t.row.snapshot.locale=locale;
   t.row.generationCheckpoint=undefined;
   const row=await questionConversation({},user,id,{...body,id:crypto.randomUUID()});
   const chat=row.generationCheckpoint.conversation;
   assert.equal(t.sent.options.locale,locale);
   assert.equal(t.sent.options.outputRegister,'persona');
   assert.doesNotMatch(t.sent.options.systemPrompt,/한국어로 짧은 문단/);
   assert.equal(chat.used,0);
   assert.equal(chat.exchanges[0].reply.kind,'support');
   const notice=chat.exchanges[0].reply.text;
   if(locale!=='ko')assert.doesNotMatch(notice,/[가-힣]/);
   notices.add(notice);
 }
 assert.equal(notices.size,RUNTIME_LOCALES.length);
});

test('a slow fusion answer keeps its reservation through the provider and storage deadline',async()=>{
 const t=globalThis.__conversationTest;
 t.row.snapshot.product={fishId:'omakase'};
 let release;
 t.barrier=new Promise(resolve=>{release=resolve;});
 const start=Date.now(),now=Date.now;
 const first=questionConversation({},user,id,body);
 try{
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(t.row.generationCheckpoint.conversation.pending.until>=start+120000);
  Date.now=()=>start+91000;
  await assert.rejects(questionConversation({},user,id,body),/QUESTION_FOLLOWUP_BUSY/);
  assert.equal(t.calls,1);
 }finally{Date.now=now;release();await first;}
 assert.equal(t.row.generationCheckpoint.conversation.used,1);
});

test('followup sends candidate-only saju rules from the purchase and preserves the legacy evidence path',async()=>{
 const t=globalThis.__conversationTest;
 const context=t.row.snapshot.analysis.contexts.saju;
 context.approvedSajuRules=['용신 후보는 확정 용신이 아닙니다.'];
 context.facts.push({id:'saju.seasonalBalance',label:'seasonalBalance',value:{season:'여름'}});
 context.facts[0].value={year:'庚午',month:'辛巳',day:'庚辰',hour:'庚辰'};
 t.row.snapshot.manifest[0].tier='tuna';
 t.row.snapshot.manifest[0].factSelectors.saju.push('seasonalBalance');
 for(const pinned of [true,false]){
   if(pinned)context.approvedSajuProjection='candidate-facts-v1';else delete context.approvedSajuProjection;
   t.row.generationCheckpoint=undefined;
   const row=await questionConversation({},user,id,{...body,id:crypto.randomUUID()});
   const request=t.sent.input;
   const judge=request.evidence.find(f=>f.id==='saju.luckJudgement').value;
   if(pinned){
     assert.deepEqual(request.approvedSajuRules,context.approvedSajuRules);
     assert.equal(judge.periodVerdict,'not-evaluated');
     assert.equal(judge.natal.yongsin,undefined);
   }else{
     assert.equal(request.approvedSajuRules,undefined);
     assert.ok(judge.natal.yongsin.yongsin);
   }
   assert.equal(row.generationCheckpoint.conversation.used,1);
 }
});

for(const fishId of ['tuna','assorted','omakase']) test(fishId+' delayed worker resumes the original followup after an interrupted provider call',async()=>{
 const t=globalThis.__conversationTest, sent=[];
 t.row.snapshot.product={fishId};t.providerFailed=true;
 const env={YEONGNYANGI_QUEUE:{send:async msg=>sent.push(msg)}};
 await assert.rejects(questionConversation(env,user,id,body,undefined,true),/PROVIDER_FAILED/);
 const c=t.row.generationCheckpoint.conversation;
 assert.equal(c.used,0);assert.equal(sent[0].followupRequestId,id);
 c.pending.until=c.pending.recoverAt=Date.now()-1;t.providerFailed=false;
 await loaded.exports.recoverPremiumFollowup(env,id);
 assert.equal(t.row.generationCheckpoint.conversation.used,1);
 assert.equal(t.row.generationCheckpoint.conversation.exchanges[0].id,body.id);
 assert.equal(t.calls,2);
});

test('yeoni one-question followups resume on the queue and hand the question back after the last failure',async()=>{
 const t=globalThis.__conversationTest, sent=[];
 t.row.snapshot.product={};t.row.featureKey='fortune-chat-one-question-flow';t.providerFailed=true;
 const env={YEONGNYANGI_QUEUE:{send:async msg=>sent.push(msg)}};
 const expire=()=>{const p=t.row.generationCheckpoint.conversation.pending;p.until=p.recoverAt=Date.now()-1;};
 await assert.rejects(questionConversation(env,user,id,body),/PROVIDER_FAILED/);
 assert.equal(sent[0].followupRequestId,id);
 for(let attempt=2;attempt<=3;attempt++){expire();await assert.rejects(loaded.exports.recoverPremiumFollowup(env,id),/PROVIDER_FAILED/);}
 let c=t.row.generationCheckpoint.conversation;
 assert.equal(c.pending,undefined);assert.equal(c.used,0);assert.deepEqual(c.draft,{id:body.id,question:body.question});
 t.providerFailed=false;
 await questionConversation(env,user,id,{id:'99999999-9999-4999-8999-999999999999',question:'그럼 무엇부터 준비하면 좋을까요?'});
 c=t.row.generationCheckpoint.conversation;
 assert.equal(c.used,1);assert.equal(c.exchanges.length,1);
});

test('long omakase reports preserve every chapter reference and calculation when submitting a followup',async()=>{
 const t=globalThis.__conversationTest;
 t.row.snapshot.product={fishId:'omakase'}; t.row.chapters=bigChapters(65);
 const row=await questionConversation({YEONGNYANGI_QUEUE:{send:async()=>{}}},user,id,body,undefined,true);
 assert.equal(row.generationCheckpoint.conversation.used,1);
 assert.equal(t.sent.input.originalAnswers.length,65);
 assert.equal(t.sent.input.question,body.question);
 assert.ok(t.sent.input.evidence.some(f=>f.id==='saju.pillars'));
});
