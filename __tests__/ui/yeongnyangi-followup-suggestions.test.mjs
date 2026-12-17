// 2-7 (2026-12-18) 이어 묻기 추천 질문: 정규화·채우기·저장 판 고정·화면 노출과 누르면 바로 보내기. mock 만 쓴다(LLM·DB·결제 없음).
import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {
  FOLLOWUP_SUGGEST_VERSION,FOLLOWUP_PREPARED_TOPICS,cleanSuggestion,normalizeFollowUpSuggestions,attachFollowUpSuggestions,visibleFollowUpSuggestions,followUpSuggestContract,
} from '../../lib/fortune/follow-up-suggestions.mjs';
import {ENGINE_ROLLOUT_FLAGS} from '../../worker/lib/engine-rollout.js';
const require=createRequire(import.meta.url);
require('../../scripts/lib/mock-network-guard.cjs');

test('prepared lines cover the 15 question topics and each obeys the suggestion rules',()=>{
  assert.equal(FOLLOWUP_PREPARED_TOPICS.length,15);
  for(const topic of FOLLOWUP_PREPARED_TOPICS){
    for(const register of ['hae','haeyo']){
      const list=normalizeFollowUpSuggestions([],{category:topic,register});
      assert.equal(list.length,3,topic);
      for(const text of list)assert.equal(cleanSuggestion(text),text,`${topic} ${text}`);
      if(register==='haeyo')assert.ok(list.every(text=>text.endsWith('요?')),topic);
    }
  }
  assert.equal(ENGINE_ROLLOUT_FLAGS.YEONGNYANGI_FOLLOWUP_SUGGESTIONS_V1,'true');
  assert.match(followUpSuggestContract('haeyo'),/해요체/);
});

test('model suggestions are kept when valid, dropped when not, and the rest is filled; never more than three',()=>{
  const question='헤어진 뒤 연락이 없어요. 제가 먼저 연락해도 될까요?';
  const list=normalizeFollowUpSuggestions([
    '정의 역방향이 말한 걸림돌을 먼저 풀려면 뭘 해야 해?',
    '짧아?',                                                    // too short
    '이 상담을 이용권으로 한 번 더 받으면 정확해질까?',             // product push
    '너는 언제 연락하는 게 좋을까?',                               // second person
    '헤어진 뒤 연락이 없어요. 제가 먼저 연락해도 될까요?',          // two sentences and the original question
    '정의 역방향이 말한 걸림돌을 먼저 풀려면 뭘 해야 해?',          // duplicate
    'F12 근거로 보면 언제 연락할까?',                              // internal id
    42,
  ],{category:'reunion',asked:[question]});
  assert.equal(list.length,3);
  assert.equal(list[0],'정의 역방향이 말한 걸림돌을 먼저 풀려면 뭘 해야 해?');
  assert.ok(list.slice(1).every(text=>normalizeFollowUpSuggestions([],{category:'reunion'}).includes(text)));
  assert.equal(normalizeFollowUpSuggestions(['a','b','c','d'].map(x=>`${x} 행동을 오늘 바로 해 보려면 무엇부터 할까?`)).length,3);
  // Unknown topics fall back to the personality frame and the general lines; a model line equal to a prepared one is not repeated.
  const other=normalizeFollowUpSuggestions(['내 성향으로 보면 이 고민에서 먼저 조심할 점은 무엇일까?'],{category:'general'});
  assert.equal(new Set(other).size,3);
});

test('only the question chapter receives suggestions; a saved draft keeps its own',()=>{
  const consultation={question:'요즘 쉽게 지쳐요. 생활 리듬을 어떻게 바꿀까요?',questions:[],questionDecision:{category:'health'}};
  const plain={summary:'요지'};
  assert.equal(attachFollowUpSuggestions(plain,{followUpSuggestions:['아무 질문이나 길게 적어 보면 어떻게 될까?']},{consultation}),plain);
  const body={summary:'요지',questionAnswers:[{questionId:'q1',answer:'답'}]};
  const first=attachFollowUpSuggestions(body,JSON.stringify({followUpSuggestions:['퇴근 뒤 10분, 무엇부터 끊어 내면 좋을까?']}),{consultation});
  assert.equal(first.followUpSuggestions.length,3);
  assert.equal(first.followUpSuggestions[0],'퇴근 뒤 10분, 무엇부터 끊어 내면 좋을까?');
  assert.deepEqual(attachFollowUpSuggestions(first,'not json',{consultation}).followUpSuggestions,first.followUpSuggestions,'idempotent on reopen or redelivery');
  assert.ok(attachFollowUpSuggestions(body,{},{consultation,persona:'yeoni'}).followUpSuggestions.every(text=>text.endsWith('요?')),'연이 letters ask in 해요체');
});

test('suggestions show only on pinned orders and hide once asked',()=>{
  const chapters=[{summary:'a',followUpSuggestions:['첫 번째 추천 질문은 무엇일까?','두 번째 추천 질문은 무엇일까?','세 번째 추천 질문은 무엇일까?']}];
  assert.equal(visibleFollowUpSuggestions({},chapters),undefined,'unpinned (older) orders keep today\'s screen');
  assert.deepEqual(visibleFollowUpSuggestions({followUpSuggest:FOLLOWUP_SUGGEST_VERSION},chapters,['두 번째 추천 질문은 무엇일까?']),['첫 번째 추천 질문은 무엇일까?','세 번째 추천 질문은 무엇일까?']);
});

test('the conversation view lists suggestions for an open, pinned order and drops the asked one',async()=>{
  const {build}=require('esbuild');
  const out=await build({stdin:{contents:"export {conversationView} from './worker/yeongnyangi/fortune/ask/conversation';export {QUESTION_POLICY_VERSION} from './worker/yeongnyangi/fortune/ask/question-policy';",resolveDir:process.cwd(),loader:'ts'},
    bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent',plugins:[{name:'stub',setup(b){b.onResolve({filter:/(?:terminal-refund-policy|access-methods)\.js$/},args=>({path:args.path,namespace:'stub'}));
      b.onLoad({filter:/.*/,namespace:'stub'},args=>({contents:args.path.includes('terminal')?'export const deliveryRefundPending=()=>false;':'export const hasRequestAccess=()=>true;',loader:'js'}));}}]});
  const mod={exports:{}};new Function('require','module','exports',out.outputFiles[0].text)(require,mod,mod.exports);
  const {conversationView,QUESTION_POLICY_VERSION}=mod.exports;
  const suggestions=['첫 번째 추천 질문은 무엇일까?','두 번째 추천 질문은 무엇일까?','세 번째 추천 질문은 무엇일까?'];
  const row=(pin,conversation)=>({state:'COMPLETED',snapshot:{questionContract:{version:QUESTION_POLICY_VERSION,followups:2},...(pin?{followUpSuggest:FOLLOWUP_SUGGEST_VERSION}:{})},
    chapters:[{summary:'a',questionAnswers:[{}],followUpSuggestions:suggestions}],generationCheckpoint:conversation?{conversation}:undefined});
  assert.deepEqual(conversationView(row(true)).suggestions,suggestions);
  assert.equal('suggestions' in conversationView(row(false)),false,'older orders: no key at all');
  const asked={revision:1,used:1,closed:false,calls:1,exchanges:[{id:'x',question:suggestions[0],reply:{kind:'answer',text:'답',sources:[]},intentId:'x'}]};
  assert.deepEqual(conversationView(row(true,asked)).suggestions,suggestions.slice(1));
  assert.equal('suggestions' in conversationView(row(true,{...asked,used:2})),false,'no question left');
});

test('a suggested question sends at once with its own id, cannot be sent twice and disappears once answered',async t=>{
  const React=require('react'),{act}=React,{JSDOM}=require('jsdom'),{build}=require('esbuild');
  const bundle=await build({entryPoints:[fileURLToPath(new URL('../../app/yeongnyangi/_components/QuestionConversation.tsx',import.meta.url))],bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic',external:['react','react/jsx-runtime'],plugins:[{name:'mock-boundaries',setup(b){
      b.onResolve({filter:/^\.\.\/_lib\/api$/},()=>({path:'api',namespace:'mock'}));
      b.onResolve({filter:/\.css$/},()=>({path:'css',namespace:'mock'}));
      b.onLoad({filter:/.*/,namespace:'mock'},args=>({contents:args.path==='api'?'export const fortuneApi=(...args)=>globalThis.__conversationRequest(...args);':'export default {};',loader:'js'}));
    }}]});
  const dom=new JSDOM('<div id="root"></div>',{url:'https://test.invalid/yeongnyangi/result/'});
  const keys=['window','document','navigator','IS_REACT_ACT_ENVIRONMENT','__conversationRequest'];
  const saved=new Map(keys.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  for(const key of keys)Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:key==='IS_REACT_ACT_ENVIRONMENT'?true:dom.window[key]});
  const {createRoot}=require('react-dom/client');
  const mod={exports:{}};new Function('require','module','exports',bundle.outputFiles[0].text)(require,mod,mod.exports);
  const Conversation=mod.exports.default;
  const suggestions=['연락한다면 첫 문장은 어떻게 시작하는 게 좋을까?','답이 없을 때 어디까지 기다리는 게 좋을까?','같은 이유로 멀어지지 않으려면 무엇을 먼저 바꿀까?'];
  let row={id:'b'.repeat(64),conversation:{limit:2,used:0,remaining:2,closed:false,ready:true,exchanges:[],suggestions}};
  const calls=[];let release;
  globalThis.__conversationRequest=async(path,body)=>{
    calls.push({path,body});await new Promise(resolve=>{release=resolve;});
    const c=row.conversation,used=c.used+1;
    row={...row,conversation:{...c,used,remaining:c.limit-used,exchanges:[...c.exchanges,{id:body.id,question:body.question,kind:'answer',text:'저장된 답변'}],suggestions:c.suggestions.filter(s=>s!==body.question)}};
    return {fortune:row};
  };
  function Page(){const [value,setValue]=React.useState(row);return React.createElement(Conversation,{row:value,onRow:setValue});}
  const root=createRoot(document.getElementById('root'));
  t.after(async()=>{await act(async()=>root.unmount());dom.window.close();for(const [key,descriptor]of saved)descriptor?Object.defineProperty(globalThis,key,descriptor):delete globalThis[key];});
  await act(async()=>root.render(React.createElement(Page)));
  const chip=text=>[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith(text));
  assert.match(document.body.textContent,/영냥이에게 이어서 묻기/);
  assert.match(document.body.textContent,/추가 질문 1회를 써요/);
  assert.equal(document.querySelector('ol'),null,'the step list gives way to the suggestions');
  assert.ok(document.querySelector('details summary').textContent.includes('직접 적어서 묻기'));
  await act(async()=>{chip(suggestions[0]).click();chip(suggestions[0]).click();chip(suggestions[1]).click();});
  assert.equal(calls.length,1,'one question at a time');
  assert.equal(calls[0].body.question,suggestions[0]);
  assert.match(calls[0].body.id,/^[-a-f0-9]{36}$/i);
  assert.ok(chip(suggestions[1]).disabled,'other suggestions wait for the answer');
  await act(async()=>{release();await Promise.resolve();});
  await act(async()=>{});
  assert.equal(chip(suggestions[0]),undefined,'the used suggestion is hidden');
  assert.equal(chip(suggestions[1]).disabled,false);
  assert.match(document.body.textContent,/저장된 답변/);
  await act(async()=>chip(suggestions[1]).click());
  await act(async()=>{release();await Promise.resolve();});
  await act(async()=>{});
  assert.equal(calls.length,2);
  assert.notEqual(calls[1].body.id,calls[0].body.id);
});
