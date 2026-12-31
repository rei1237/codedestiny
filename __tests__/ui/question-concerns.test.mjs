import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),Module=require('node:module');
const compiled=await build({stdin:{contents:"export * from './lib/fortune/question-journey';export {questionOffer} from './lib/fortune/question-offer';export * from './lib/fortune/question-entry';export {default as QuestionJourney} from './app/components/QuestionJourney';",resolveDir:process.cwd(),loader:'tsx'},jsx:'automatic',bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom'],plugins:[{name:'ui-mocks',setup(b){b.onLoad({filter:/\.css$/},()=>({contents:'export default new Proxy({},{get:(_,k)=>k})',loader:'js'}));b.onLoad({filter:/lib[\\/]analytics\.ts$/},()=>({contents:'export const trackEvent=(...args)=>globalThis.__events.push(args)',loader:'js'}));}}]});
test('browser question suggestions do not bundle the consultation and tarot engines',async()=>{
 const {metafile}=await build({entryPoints:['lib/fortune/question-journey.ts'],bundle:true,platform:'browser',format:'esm',write:false,metafile:true});
 const modules=Object.keys(metafile.inputs).map(file=>file.replaceAll('\\','/'));
 assert.ok(modules.includes('lib/fortune/question-concerns.ts'));
 assert.deepEqual(modules.filter(file=>/\/(consultation-kinds\.ts|rich-card-meanings\.mjs)$/.test(file)),[]);
});
const loaded=new Module(path.resolve('concerns-tests.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());loaded._compile(compiled.outputFiles[0].text,loaded.id);const m=loaded.exports;
test('103 unique concerns keep legacy identifiers, valid catalog contracts and searchable categories',()=>{
 assert.equal(m.concernGuides.length,103);assert.equal(new Set(m.concernGuides.map(q=>q.id)).size,103);assert.equal(new Set(m.concernGuides.map(q=>q.question)).size,103);
 // 2026-10-02 질문 우선: 대표 질문 8개는 꿀꿀 홈 질문 타일과 같은 카테고리·순서다.
 assert.deepEqual(m.questionGuides.map(q=>q.group),['사랑','재회','결혼','돈','일','미래','나 자신','인간관계']);assert.equal(m.concernGroups.length,10);
 for(const id of ['mind','reconnect','partner','money','career','ahead','choice','distance','money-ziwei','career-astrology','career-vedic'])assert.ok(m.getQuestionGuide(id));
 for(const q of m.concernGuides){assert.ok(m.questionOffer(q).chapters.length);assert.equal(m.getQuestionGuide(q.id),q);const params=new URL(m.questionCheckoutHref(q),'https://example.test').searchParams;assert.equal(params.get('questionId'),q.id);assert.equal(params.get('flow'),'question');assert.equal(params.get('domain'),m.questionOffer(q).product.domain);assert.equal(params.has('consultationKind'),false);}
 assert.equal(m.filterConcerns('').length,103);assert.equal(m.filterConcerns('없는검색어xyz').length,0);assert.ok(m.filterConcerns('이직').length>0);assert.equal(m.concernGroups.reduce((n,g)=>n+m.filterConcerns('',g).length,0),103);
 for(const q of m.concernGuides.filter(q=>q.id!=='marriage-compatibility').slice(m.questionGuides.length))assert.equal(m.questionOffer(q).kind.question,true);
});
test('question entry quotes the scope price and leaves confirmation to the user',()=>{
 for(const [id,fish,price] of [['mind','mackerel',10000],['career','salmon',15000],['money','salmon',15000],['distance','flounder',20000]]){
  const entry=m.questionScopeEntry(m.getQuestionGuide(id));
  assert.equal(entry.product.fishId,fish);assert.equal(entry.product.priceKRW,price);
  assert.equal(entry.decision.confirmed,false);assert.ok(entry.plan.missing.length>0);
 }
 assert.equal(m.anythingConsultationHref,'/yeongnyangi/fortune/');
});

test('direct recommended questions keep the old solo marriage link and use the existing pair intake for the new one',()=>{
 const questions=m.homeRecommendedQuestions;
 assert.deepEqual(questions.map(q=>q.id),['money','marriage-compatibility','career','reconnect']);
 assert.deepEqual(questions.map(q=>q.question),['내가 어떻게 하면 돈을 많이 벌 수 있을까?','그 사람과 나는 결혼할 궁합일까?','이직은 지금 하는 게 좋을까, 조금 더 기다릴까?','그 사람은 다시 연락해올까?']);
 const solo=m.getQuestionGuide('partner');
 assert.equal(solo.question,'오래 함께할 사람은 어떤 사람일까?');
 assert.equal(m.questionScopeEntry(solo).decision.target,'self');
 const pair=m.getQuestionGuide('marriage-compatibility');
 assert.equal(pair,questions[1]);
 assert.ok(m.filterConcerns('결혼할 궁합','결혼·동행').includes(pair));
 assert.equal(m.questionOffer(pair).kind.partner,true);
 for(const domain of [undefined,'saju','ziwei','sukuyo','vedic','astrology','tarot']){
  const {decision,plan,product}=m.questionScopeEntry(pair,domain);
  assert.equal(decision.category,'compatibility');
  assert.equal(decision.target,'pair');
  assert.equal(decision.relationshipType,undefined);
  assert.equal(decision.confirmed,false);
  assert.equal(plan.fish,'flounder');
  assert.ok(plan.missing.some(message=>message.includes('관계 유형')));
  assert.equal(plan.unsupported,undefined);
  assert.equal(product.id,(domain||'saju')+'_flounder');
  const params=new URL(m.questionCheckoutHref(pair,domain),'https://example.test').searchParams;
  assert.deepEqual(Object.fromEntries(params),{flow:'question',domain:domain||'saju',questionId:pair.id});
 }
 assert.equal(m.questionScopeEntry(questions[0]).decision.category,'money');
 assert.equal(m.questionScopeEntry(questions[2]).decision.category,'job_change');
 const reconnect=m.questionScopeEntry(questions[3]);
 assert.equal(reconnect.decision.category,'reunion');
 assert.equal(reconnect.decision.target,'self');
 assert.equal(reconnect.plan.fish,'mackerel');
 assert.equal(reconnect.product.id,'tarot_mackerel');
 assert.deepEqual(Object.fromEntries(new URL(m.questionCheckoutHref(questions[3]),'https://example.test').searchParams),{flow:'question',domain:'tarot',questionId:'reconnect'});
 assert.match(readFileSync('app/yeongnyangi/_components/Consultation.tsx','utf8'),/setQuestion\(entryQuestion.question\);setScopeDraft\(entry.decision\)/);
 assert.match(readFileSync('app/yeongnyangi/_components/QuestionCheckout.tsx','utf8'),/decision.target==='pair'&&<label>두 사람의 관계<select/);
});
test('home question links quote the same recommended product as the question entry',()=>{
 const html=readFileSync('index.html','utf8');
 const links=[...html.matchAll(/<a\b[^>]*href="\/yeongnyangi\/\?question=([^"&#]+)[^"]*"[^>]*data-cd-price-key="([^"]+)"[^>]*>/g)];
 // 2026-10-17 "직관성": 홈의 질문 링크는 걷어냈다. 다시 생기면 질문 입구와 같은 상품을 가리켜야 한다.
 for(const [,id,key] of links)assert.equal(key,m.questionScopeEntry(m.getQuestionGuide(id)).product.cdFeatureKey,id);
});
test('영냥이는 고민을 한 번 고르면 상담 세 가지와 이유를 보여 주고 검색 전 선택을 유지한다',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/yeongnyangi/'});
 globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.HTMLElement=dom.window.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.__events=[];
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client');
 const root=createRoot(document.getElementById('root'));
 try{
  await act(async()=>root.render(React.createElement(m.QuestionJourney)));
  const panel=document.querySelector('[aria-label="영냥이의 상담 추천"]');
  const links=()=>[...panel.querySelectorAll('li a')].map(a=>a.pathname);
  assert.deepEqual(links(),['/new-year-ai-consultation/','/heukwol/','/fusion-fortune/']);
  assert.equal(panel.querySelector('[data-yn-pose]').dataset.ynPose,'greet');
  const poses={'올해 흐름':'read','연애·재회':'tarot','일과 돈':'discover','나의 기질':'comfort'};
  for(const button of panel.querySelectorAll('button')){
   await act(async()=>button.click());
   assert.equal(button.getAttribute('aria-pressed'),'true');
   assert.equal(panel.querySelectorAll('[data-yn-pose]').length,1);
   assert.equal(panel.querySelector('[data-yn-pose]').dataset.ynPose,poses[button.textContent]);
   assert.equal(new Set(links()).size,3);
   assert.equal(panel.querySelectorAll('li small').length,3);
  }
  const previous=links();
  const search=document.getElementById('concern-search');
  const type=async text=>act(async()=>{
   Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(search,text);
   search.dispatchEvent(new window.Event('input',{bubbles:true}));
  });
  for(const [query,path] of [['흑 월','/heukwol/'],['초융합 운세','/fusion-fortune/'],['신년','/new-year-ai-consultation/']]){
   await type(query);
   assert.deepEqual(links(),[path]);
   assert.equal(new URL(panel.querySelector('a').href).searchParams.get('q'),query);
  }
  await type('');
  assert.deepEqual(links(),previous);
  assert.equal(panel.querySelector('button[aria-pressed="true"]').textContent,'나의 기질');
 }finally{
  await act(async()=>root.unmount());
  dom.window.close();
 }
});
test('search, empty state, categories, pagination and selected consultation work without logging search text',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/yeongnyangi/'});
 globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.HTMLElement=dom.window.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.__events=[];
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client');const root=createRoot(document.getElementById('root'));
 await act(async()=>root.render(React.createElement(m.QuestionJourney)));
 const click=async el=>act(async()=>el.dispatchEvent(new window.MouseEvent('click',{bubbles:true})));
 assert.equal(document.querySelectorAll('.results button').length,12);
 const visible=[...document.querySelectorAll('.choices button')];
 const questions=()=>[...document.querySelectorAll('.choices .questionText > span,.results .questionText > span')].map(el=>el.textContent);
 assert.equal(document.querySelector('.choiceHeading h3').textContent,'추천 질문');
 assert.equal(document.querySelector('#question-finder .choices, #question-finder .results'),document.querySelector('.choices'));
 assert.equal(new Set(questions()).size,16);
 assert.deepEqual(visible.map(button=>button.querySelector('.questionText > span').textContent),m.homeRecommendedQuestions.map(q=>q.question));
 await click(visible[1]);
 assert.equal(document.querySelector('#question-reading h3').textContent,'그 사람과 나는 결혼할 궁합일까?');
 visible[1].focus();
 await click(visible[1]);
 assert.equal(document.activeElement,document.querySelector('#question-reading'));
 const pairHref=new URL(document.querySelector('#question-reading a').href);
 assert.deepEqual(Object.fromEntries(pairHref.searchParams),{flow:'question',domain:'saju',questionId:'marriage-compatibility'});
 await click(document.querySelector('.more'));assert.equal(document.querySelectorAll('.results button').length,24);
 while(document.querySelector('.more')) await click(document.querySelector('.more'));
 assert.equal(questions().length,m.concernGuides.length);
 assert.deepEqual(new Set(questions()),new Set(m.concernGuides.map(q=>q.question)));
 const search=document.querySelector('#concern-search');
 async function type(value){await act(async()=>{Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(search,value);search.dispatchEvent(new window.Event('input',{bubbles:true}));});}
 await type('없는검색어xyz');assert.equal(document.querySelectorAll('.results button').length,0);assert.match(document.body.textContent,/검색어를 줄이거나/);
 await type('이직');assert.ok(document.querySelectorAll('.results button').length>0);
 assert.equal(document.querySelector('#question-finder .choices, #question-finder .results'),document.querySelector('.results'));
 assert.equal(new Set(questions()).size,questions().length);
 const career=m.getQuestionGuide('career');
 const matchingButton=[...document.querySelectorAll('.results button')].find(b=>b.textContent.includes(career.question));
 await click(matchingButton);
 assert.equal(document.querySelector('.results #question-reading h3').textContent,career.question);
 await type('');
 assert.equal(document.querySelectorAll('#question-reading').length,1);
 assert.equal(document.querySelector('.choices button[aria-pressed=true] .questionText > span').textContent,career.question);
 assert.equal(document.querySelector('#question-reading h3').textContent,career.question);
 await type('');const chip=[...document.querySelectorAll('.groups button')].find(button=>button.textContent.startsWith('일상·균형'));assert.equal(chip.getAttribute('aria-pressed'),'false');await click(chip);assert.equal(chip.getAttribute('aria-pressed'),'true');assert.equal(document.querySelectorAll('.groups button').length,m.concernGroups.length+1);assert.equal(document.querySelectorAll('.results button').length,9);
 await click(document.querySelector('.results button'));assert.equal(document.querySelectorAll('.results button[aria-pressed=true]').length,1);assert.match(document.querySelector('#question-reading').textContent,/하루가 바쁜데/);assert.match(document.querySelector('#question-reading a').href,/questionId=daily-01/);
 assert.ok(!JSON.stringify(globalThis.__events).includes('없는검색어xyz'));assert.ok(!JSON.stringify(globalThis.__events).includes('하루가 바쁜데'));
 await act(async()=>root.unmount());dom.window.close();
});

test('a question deep link focuses one offer without replacing the four editorial recommendations',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/yeongnyangi/?question=daily-01'});
 globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.HTMLElement=dom.window.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.__events=[];
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client');
 const root=createRoot(document.getElementById('root'));
 try{
  await act(async()=>root.render(React.createElement(m.QuestionJourney)));
  const target=m.getQuestionGuide('daily-01');
  assert.equal(document.querySelector('.results .questionText > span').textContent,target.question);
  assert.equal(document.querySelectorAll('#question-reading').length,1);
  assert.equal(document.activeElement,document.getElementById('question-reading'));
  assert.match(document.querySelector('#question-reading a').href,/questionId=daily-01/);
  assert.deepEqual([...document.querySelectorAll('.choices .questionText > span')].map(el=>el.textContent),m.homeRecommendedQuestions.map(q=>q.question));
 }finally{
  await act(async()=>root.unmount());
  dom.window.close();
 }
});

test('switching question modes keeps the search, draft and reading system while filtering never leaves a broken offer link',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/yeongnyangi/'});
 globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.HTMLElement=dom.window.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.__events=[];
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client');
 const root=createRoot(document.getElementById('root'));
 const find=selector=>document.querySelector(selector);
 const click=async el=>act(async()=>el.click());
 const type=async(el,value)=>act(async()=>{
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);
  el.dispatchEvent(new window.Event('input',{bubbles:true}));
 });
 try{
  await act(async()=>root.render(React.createElement(m.QuestionJourney)));
  const finder=find('#question-finder'),writer=find('#question-writer');
  const browse=find('[aria-controls="question-finder"]'),write=find('[aria-controls="question-writer"]');
  assert.equal(browse.getAttribute('aria-pressed'),'true');
  assert.equal(finder.hidden,false);
  assert.equal(writer.hidden,true);
  await click(find('.filters summary'));
  await click([...document.querySelectorAll('.groups button')].find(b=>b.textContent.startsWith('일상·균형')));
  assert.equal(find('.filters').open,false);
  assert.match(find('.filters summary').textContent,/일상·균형 · 9개/);
  await click(find('.results button'));
  assert.equal(document.activeElement,find('#question-reading'));
  find('.results button').focus();
  await click(find('.results button'));
  assert.equal(document.activeElement,find('#question-reading'));
  assert.ok(find('a[href="#question-reading"]'));
  await type(find('#concern-search'),'해당없음zz');
  assert.equal(find('#question-reading'),null);
  assert.equal(find('a[href="#question-reading"]'),null);
  await click(find('.writeLink'));
  assert.equal(write.getAttribute('aria-pressed'),'true');
  assert.equal(finder.hidden,true);
  assert.equal(writer.hidden,false);
  assert.equal(writer.querySelectorAll('input[type=radio]').length,7);
  await type(find('#home-question'),'새로운 질문 초안');
  await click(find('.systems input[value="tarot"]'));
  await click(browse);
  assert.equal(find('#concern-search').value,'해당없음zz');
  assert.match(find('.filters summary').textContent,/일상·균형/);
  await click(find('[aria-label="검색과 분야 초기화"]'));
  assert.equal(find('#concern-search').value,'');
  assert.equal(document.activeElement,find('#concern-search'));
  assert.equal(document.querySelectorAll('.results button').length,12);
  await click(write);
  assert.equal(find('#home-question').value,'새로운 질문 초안');
  assert.equal(find('.systems input:checked').value,'tarot');
  assert.doesNotMatch(JSON.stringify(globalThis.__events),/해당없음zz|새로운 질문 초안/);
 }finally{
  await act(async()=>root.unmount());
  dom.window.close();
 }
});

test('entry links reveal their input and returning from the cinema keeps the draft',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/yeongnyangi/#home-question',pretendToBeVisual:true});
 globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.HTMLElement=dom.window.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client');
 const root=createRoot(document.getElementById('root'));
 const frame=()=>new Promise(resolve=>window.requestAnimationFrame(resolve));
 try{
  await act(async()=>root.render(React.createElement(m.QuestionJourney)));
  await frame();
  const input=document.getElementById('home-question');
  assert.equal(document.activeElement,input);
  assert.equal(input.form.hidden,false);
  await act(async()=>{
   Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,'value').set.call(input,'입력 중인 고민');
   input.dispatchEvent(new window.Event('input',{bubbles:true}));
   window.history.replaceState(null,'','#concern-search');
   window.dispatchEvent(new window.HashChangeEvent('hashchange'));
  });
  await frame();
  assert.equal(document.activeElement,document.getElementById('concern-search'));
  assert.equal(input.form.hidden,true);
  await act(async()=>document.getElementById('question-write-mode').click());
  assert.equal(input.form.hidden,false);
  assert.equal(input.value,'입력 중인 고민');
 }finally{
  await act(async()=>root.unmount());
  dom.window.close();
 }
});

test('explicit inline system applies to prepared and curated questions without placing typed text in the URL',()=>{
 const dom=new JSDOM('',{url:'https://example.test/yeongnyangi/'});
 globalThis.sessionStorage=dom.window.sessionStorage;
 const question='유지해야 하는 가상의 고민';
 for(const domain of ['saju','ziwei','sukuyo','vedic','astrology','tarot']){
  assert.equal(m.saveQuestionEntry(question,domain),true);
  const url=new URL(m.questionEntryHref(domain),'https://example.test');
  const draft=JSON.parse(dom.window.sessionStorage.getItem(m.CONSULTATION_DRAFT_KEY));
  assert.equal(url.searchParams.get('domain'),domain);assert.equal(url.searchParams.get('flow'),'question');
  assert.deepEqual([...url.searchParams.keys()],['flow','domain']);
  assert.equal(draft.path,url.pathname+url.search);assert.equal(draft.question,question);
  const q=m.getQuestionGuide('reconnect'),entry=m.questionScopeEntry(q,domain);
  assert.equal(entry.product.domain,domain);assert.equal(entry.decision.confirmed,false);
  const href=new URL(m.questionCheckoutHref(q,domain),'https://example.test');
  assert.equal(href.searchParams.get('questionId'),q.id);assert.equal(href.searchParams.get('domain'),domain);
 }
 assert.equal(m.questionEntryHref(),m.QUESTION_ENTRY_HREF);
 assert.equal(m.questionScopeEntry(m.getQuestionGuide('reconnect')).domain,'tarot');
 assert.match(readFileSync('app/yeongnyangi/_components/Consultation.tsx','utf8'),/questionScopeEntry\(entryQuestion,selected.readingKind==='single'&&params.has\('domain'\)\?selected.domain:undefined\)/);
 delete globalThis.sessionStorage;dom.window.close();
});
