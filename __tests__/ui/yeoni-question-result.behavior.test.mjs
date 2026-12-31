import '../../scripts/lib/mock-network-guard.cjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {build} from 'esbuild';
import {JSDOM} from 'jsdom';

// 연이 한 질문 상담의 기다림·결과·다시 보기. 실제 화면 부품을 브라우저 대신 jsdom 에서 돌린다. 실제 결제와 생성 호출은 없다.
const require=createRequire(import.meta.url),Module=require('node:module');
const ID='a'.repeat(64),NEXT_ID='b'.repeat(64),QUESTION='지금 회사를 옮겨도 될까요?';
const STUBS={
 'next/navigation':'export const useSearchParams=()=>new URLSearchParams(globalThis.window?.location.search);',
 'next/link':'import {createElement} from "react";export default ({prefetch,...props})=>createElement("a",props);',
 '@/app/_lib/auth-client':'export const authFetch=(url,init)=>globalThis.__api(url,init);',
 '@/app/_lib/auth-store':'export const getAuthState=()=>({});export const refreshAuth=async()=>{};',
 '@/lib/catalog/checkout-auth-gate':'export const decideCheckoutAuth=()=>"proceed";',
 '@/app/components/auth/LoginSheet':'export default ()=>null;',
 '@/app/hooks/useCoinGate':'export const useCoinGate=()=>({ensurePaidAccess:async input=>{globalThis.__calls.push("결제창 "+input.requestId);return {ok:true};}});',
 '@/app/hooks/usePaidResume':'export const usePaidResume=()=>args=>args;',
 '@/app/yeongnyangi/_lib/use-profiles':`const card={profileId:'p1',name:'하늘',birthDate:'1990-01-01',birthTime:'10:00',gender:'F'};export const profileKey=p=>p.profileId;export const useProfiles=()=>({profiles:[card],profileId:'p1',loading:false,error:'',guest:false,saved:true,select(){}});`,
};
const stubs={name:'stubs',setup(b){
 b.onResolve({filter:/^(next|@)\//},args=>args.path in STUBS?{path:args.path,namespace:'stub'}:undefined);
 b.onLoad({filter:/.*/,namespace:'stub'},args=>({contents:STUBS[args.path],loader:'js',resolveDir:process.cwd()}));
}};
const dom=new JSDOM('<!doctype html><body><div id="root"></div></body>',{url:'https://example.com/fortune-chat/question/'});
dom.window.scrollTo=()=>{};
for(const key of ['window','document','HTMLElement','HTMLInputElement','HTMLTextAreaElement','Element','Node','Event','PopStateEvent','sessionStorage','localStorage'])globalThis[key]=key==='window'?dom.window:dom.window[key];
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const bundle=await build({stdin:{contents:`export {default as Client} from './app/fortune-chat/question/QuestionConsultClient';export {default as Result} from './app/fortune-chat/question/QuestionResult';`,resolveDir:process.cwd(),loader:'tsx'},
 bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',loader:{'.css':'empty','.module.css':'empty'},external:['react','react/jsx-runtime','next/image'],plugins:[stubs],logLevel:'error'});
const loaded=new Module(path.resolve('yeoni-question-result-tests.cjs'));loaded.paths=Module._nodeModulePaths(process.cwd());const plain=loaded.require.bind(loaded);loaded.require=id=>id==='next/image'?plain(id).default:plain(id);loaded._compile(bundle.outputFiles[0].text,loaded.id);
const {Client,Result}=loaded.exports,React=require('react'),{createRoot}=require('react-dom/client');
const {act}=React;

const ROLES={core:['foundation','question','answer'],flow:['foundation','question','answer','foundation']};
const LIMITS={core:0,flow:1};
function consultation({plan='core',written=ROLES[plan].length,...extra}={}){
 const manifest=ROLES[plan].map((layoutRole,index)=>({id:'c'+index,title:'장 '+index,layoutRole}));
 const chapters=manifest.slice(0,written).map((spec,index)=>({id:spec.id,title:spec.title,summary:'',analysis:['본문 '+index],example:'',advice:'',
  ...(index?{}:{questionAnswers:[{question:QUESTION,answer:'지금은 옮기지 않는 쪽이 좋아요.',reason:'일지의 토가 강해요.',timing:'여름 뒤에 다시 보세요.',action:'이력서를 한 줄 고쳐 두세요.',mode:'guidance'}]})}));
 const done=written===manifest.length;
 return {id:ID,persona:'yeoni',paidFeatureKey:'fortune-chat-one-question-'+plan,paymentRequestId:'fc-'+ID,productId:'yeoniq_saju_'+plan,state:done?'COMPLETED':'GENERATING',paid:true,errorCode:null,recovery:{},locale:'ko',
  product:{priceKRW:3000,domain:'saju'},consultation:{question:QUESTION},manifest,chapters,charts:[],conversation:{ready:done,closed:LIMITS[plan]===0,limit:LIMITS[plan],remaining:LIMITS[plan],exchanges:[],draft:null,pending:null},...extra};
}
let root;
async function mount(element,url='/fortune-chat/question/'){
 dom.reconfigure({url:'https://example.com'+url});sessionStorage.clear();globalThis.__calls=[];
 if(root)await act(async()=>root.unmount());
 root=createRoot(document.getElementById('root'));await act(async()=>root.render(element));await settle();
}
const settle=()=>act(async()=>{for(let i=0;i<6;i+=1)await new Promise(resolve=>setTimeout(resolve,0));});
const text=()=>document.getElementById('root').textContent;
const headings=()=>[...document.querySelectorAll('h2')].map(item=>item.textContent);
const press=async label=>{const button=[...document.querySelectorAll('button')].find(item=>item.textContent.startsWith(label));assert.ok(button,'버튼 없음: '+label);await act(async()=>button.click());await settle();};
const pick=async selector=>{await act(async()=>document.querySelector(selector).click());await settle();};
const type=async(selector,value)=>{const field=document.querySelector(selector);await act(async()=>{Object.getOwnPropertyDescriptor(field.constructor.prototype,'value').set.call(field,value);field.dispatchEvent(new dom.window.Event('input',{bubbles:true}));});await settle();};

test('완성된 상담은 내 질문과 연이의 답을 먼저, 답 장을 첫 장으로 보인다',async()=>{
 await mount(React.createElement(Result,{row:consultation(),onRow(){},onNew(){}}));
 assert.equal(document.querySelector('h1').textContent,QUESTION);
 assert.deepEqual(headings(),['연이의 답','장 2','장 0','장 1']);
 const answer=document.querySelector('[aria-labelledby="yeoni-answer"]').textContent;
 for(const part of ['지금은 옮기지 않는 쪽이 좋아요.','일지의 토가 강해요.','여름 뒤에 다시 보세요.','이력서를 한 줄 고쳐 두세요.'])assert.ok(answer.includes(part));
});

test('쓰는 중에는 끝난 장 수를 그대로 말하고 끝난 장부터 읽힌다',async()=>{
 const show=written=>mount(React.createElement(Result,{row:consultation({written}),onRow(){},onNew(){}}));
 await show(0);assert.match(text(),/3장 중 첫 장을 쓰고 있어요/);assert.match(text(),/화면을 닫아도 계속 써 둘게요\. 보관함에서 볼 수 있어요\./);assert.doesNotMatch(text(),/%/);
 await show(2);assert.match(text(),/3장 중 2장을 썼어요/);assert.deepEqual(headings(),['연이의 답','장 0','장 1']);assert.doesNotMatch(text(),/%/);
});

test('이어 묻기 횟수는 서버 값이고, 이어 묻기가 없는 등급에는 입력칸이 없다',async()=>{
 await mount(React.createElement(Result,{row:consultation(),onRow(){},onNew(){}}));
 assert.equal(document.querySelector('textarea'),null);
 await mount(React.createElement(Result,{row:consultation({plan:'flow'}),onRow(){},onNew(){}}));
 assert.ok(document.querySelector('textarea'));assert.match(text(),/1번 더 물어볼 수 있어요/);
});

test('이어 묻기 답을 끝내 못 받으면 질문이 입력칸으로 돌아오고 횟수는 그대로다',async()=>{
 const row=consultation({plan:'flow'}),asked='언제 움직이면 좋을까요?';row.conversation.pending={id:'q1',question:asked,retryAt:Date.now()+60000};
 const back=consultation({plan:'flow'});back.conversation.draft={id:'q1',question:asked};
 const realApi=globalThis.__api,realTimeout=window.setTimeout;let poll;
 globalThis.__api=async()=>Response.json({ok:true,consultation:back});window.setTimeout=(run,ms)=>ms===5000?(poll=run,1):realTimeout(run,ms);
 const Holder=()=>{const [now,setNow]=React.useState(row);return React.createElement(Result,{row:now,onRow:setNow,onNew(){}});};
 try{
  await mount(React.createElement(Holder));assert.equal(document.querySelector('textarea'),null);
  await act(async()=>{poll();await new Promise(done=>realTimeout(done,20));});
  assert.equal(document.querySelector('textarea').value,asked);assert.match(text(),/횟수는 줄지 않았으니/);assert.match(text(),/1번 더 물어볼 수 있어요/);
 }finally{globalThis.__api=realApi;window.setTimeout=realTimeout;}
});

test('결과는 표지에서 첫 장으로 가고, 차례와 저장된 근거·정리·한마디로 읽힌다',async()=>{
 localStorage.clear();
 const row=consultation({plan:'flow',createdAt:'2026-12-28T03:00:00.000Z',charts:[{domain:'saju',title:'사주',limitations:[],groups:[{id:'day',label:'일주',items:[{label:'일주',value:'무오'}],chapterIds:['c2']}]}]});
 row.chapters[2]={...row.chapters[2],title:QUESTION+' · 남을지 옮길지',highlights:['먼저 남는 쪽을 보세요'],persona:'연이가 곁에서 함께 볼게요.'};
 row.chapters[3]={...row.chapters[3],persona:'오늘은 여기까지예요.'};
 await mount(React.createElement(Result,{row,onRow(){},onNew(){}}));
 const cover=document.querySelector('header');
 assert.match(cover.textContent,/사주 상담/);assert.match(cover.textContent,/2026년 12월 28일/);
 const start=cover.querySelector('a');assert.deepEqual([start.textContent,start.getAttribute('href')],['첫 장부터 읽기','#chapter-c2']);
 assert.deepEqual([...document.querySelectorAll('nav[aria-label="차례"] a')].map(item=>item.getAttribute('href')),['#chapter-c2','#chapter-c0','#chapter-c1','#chapter-c3']);
 assert.deepEqual(headings().slice(0,2),['연이의 답','한눈에 보는 내 사주'],'답 바로 아래에 표가 온다');
 assert.equal(headings()[2],'남을지 옮길지','표지에 있는 질문을 장 제목에서 되풀이하지 않는다');
 assert.deepEqual([...document.querySelectorAll('figure')].map(item=>Boolean(item.querySelector('img'))),[false,true],'연이 얼굴은 마지막 한마디에만 나온다');
 const answer=document.getElementById('chapter-c2').textContent,other=document.getElementById('chapter-c0').textContent;
 for(const part of ['무오','먼저 남는 쪽을 보세요','연이가 곁에서 함께 볼게요.'])assert.ok(answer.includes(part),part);
 assert.doesNotMatch(other,/핵심 정리|연이의 한마디|명식 근거/,'저장된 것이 없으면 빈 칸을 만들지 않는다');
});

test('읽던 장이 있으면 그 장부터 잇고, 없어진 자리는 첫 장으로 돌아간다',async()=>{
 const link=async place=>{localStorage.setItem('yeoni:reading-position:'+ID,place);await mount(React.createElement(Result,{row:consultation(),onRow(){},onNew(){}}));const item=document.querySelector('header a');return [item.textContent,item.getAttribute('href')];};
 assert.deepEqual(await link('chapter-c1'),['3장부터 이어 읽기','#chapter-c1']);
 assert.deepEqual(await link('chapter-gone'),['첫 장부터 읽기','#chapter-c2']);
 localStorage.clear();
});

test('답이 아직 없어도 먼저 끝난 장은 읽을 수 있다',async()=>{
 const row=consultation({written:1});delete row.chapters[0].questionAnswers;
 await mount(React.createElement(Result,{row,onRow(){},onNew(){}}));
 assert.match(text(),/3장 중 1장을 썼어요/);assert.match(text(),/본문 0/);assert.deepEqual(headings(),['장 0']);
});

test('마지막 행동은 다른 질문 하기와 보관함 둘이다',async()=>{
 await mount(React.createElement(Result,{row:consultation(),onRow(){},onNew(){}}));
 const ends=document.querySelector('nav[aria-label="다음에 할 일"]');
 assert.deepEqual([...ends.children].map(item=>[item.textContent,item.getAttribute('href')]),[['다른 질문 하기',null],['보관함','/records/']]);
});

test('브라우저가 없는 정적 생성에서도 질문 칸이 그려진다',()=>{
 const {renderToString}=require('react-dom/server'),browser=['window','document','HTMLElement','HTMLTextAreaElement','localStorage','sessionStorage'].map(key=>[key,globalThis[key]]);
 for(const [key] of browser)delete globalThis[key];
 try{assert.match(renderToString(React.createElement(Client)),/id="yeoni-question"/);}finally{for(const [key,value] of browser)globalThis[key]=value;}
});
test('산 상담을 다시 열면 읽기만 하고, 다른 질문은 새 번호로 새 주문이 된다',async()=>{
 const orders=[];
 globalThis.fetch=async()=>Response.json({ok:true,enabled:true,oneQuestion:[{id:'yeoniq_saju_core',domain:'saju',plan:'core',priceKRW:3000,chapters:3,followups:0}]});
 globalThis.__api=async(url,init)=>{
  const route=url.replace('/api/fortune-chat/consultations','');globalThis.__calls.push((init.method||'GET')+' '+route);
  if(route===''){orders.push(JSON.parse(init.body));return Response.json({ok:true,consultation:consultation({id:NEXT_ID,state:'CREATED',paid:false,written:0,paymentRequestId:'fc-'+NEXT_ID})});}
  if(route.startsWith('/'+NEXT_ID))return Response.json(route.endsWith('/activate')&&JSON.parse(init.body).access!=='checkout'?{ok:false,code:'PAYMENT_REQUIRED'}:{ok:true,consultation:consultation({id:NEXT_ID,state:route.endsWith('/activate')?'PAID':'CREATED',paid:route.endsWith('/activate'),written:0,paymentRequestId:'fc-'+NEXT_ID})},{status:route.endsWith('/activate')&&JSON.parse(init.body).access!=='checkout'?402:200});
  return Response.json({ok:true,consultation:consultation()});
 };
 await mount(React.createElement(Client),'/fortune-chat/question/?consultation='+ID);
 assert.deepEqual(globalThis.__calls,['GET /'+ID],'재열람은 읽기 한 번뿐이다');
 assert.equal(document.querySelector('h1').textContent,QUESTION);

 const ask=async question=>{
  await type('textarea',question);await press('상담 방식과 가격 확인하기');
  await act(async()=>[...document.querySelectorAll('button')].find(item=>/결제하고 답 받기/.test(item.textContent)).click());await settle();
 };
 await press('다른 질문 하기');assert.equal(new URL(window.location.href).searchParams.get('consultation'),null);
 await ask('그 사람에게 먼저 연락해도 될까요?');
 assert.equal(orders.length,1);assert.equal(globalThis.__calls.filter(item=>item.startsWith('결제창')).length,1);
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
 assert.match(orders[0].consultationAttemptId,uuid);
 await act(async()=>root.unmount());root=null;
});

const item=(label,value)=>({label,value});
test('답 바로 아래에 네 기둥 표, 다섯 기운 막대, 근거 표, 지금 지나는 때를 저장된 값으로 그린다',async()=>{
 const pillar=(label,ganji)=>({id:label,label,items:[item('천간·지지',ganji)],chapterIds:['c2']});
 const year=new Date().getFullYear();
 const timing=(id,label,...items)=>({id,label,kind:'timing',items,chapterIds:['c2']});
 const luck=[item('주기','乙巳'),item('시작',(year-2)+'-01-01'),item('끝',(year+8)+'-01-01'),item('수월한 일','꾸준히 만들기'),item('해석 근거','정재으로 읽혀요')];
 const groups=[pillar('년주','丁丑'),pillar('월주','壬寅'),pillar('일주','癸未'),pillar('시주','미상'),
  {id:'five',label:'오행 분포 · 보이는 글자 기준',items:[item('목','1'),item('화','1'),item('토','4'),item('금','0'),item('수','2')],chapterIds:['c2']},
  timing('l1','대운',...luck),timing('l2','대운',...luck),timing('y','세운',item('주기','丙午'),item('연도',String(year))),timing('m','월운',item('주기','己丑'),item('절입일',year+'-01-05'))];
 const row=consultation({charts:[{domain:'saju',title:'사주',limitations:[],groups,basis:[{name:'축미충',place:'태어난 해·날 사이',meaning:'두 글자가 맞부딪혀요.'}]}]});
 await mount(React.createElement(Result,{row,onRow(){},onNew(){}}));
 assert.deepEqual(headings().slice(0,2),['연이의 답','한눈에 보는 내 사주']);
 const glance=document.querySelector('[aria-labelledby="yeoni-glance"]'),[pillars,basis]=glance.querySelectorAll('table');
 assert.deepEqual([...pillars.querySelectorAll('th')].map(cell=>cell.textContent),['태어난 시','태어난 날','태어난 달','태어난 해']);
 assert.deepEqual([...pillars.querySelectorAll('td')].map(cell=>cell.textContent),['모름','癸계 · 물나','壬임 · 물','丁정 · 불','모름','未미 · 흙','寅인 · 나무','丑축 · 흙']);
 assert.match(glance.textContent,/흙 기운이 가장 많아요\. 품고 지키는 힘이 두드러지는 사주예요\. 쇠 기운은 겉에 보이는 글자에는 없어요\./);
 assert.match(basis.textContent,/축미충태어난 해·날 사이두 글자가 맞부딪혀요\./);
 const times=[...glance.querySelectorAll('ul')].at(-1);
 assert.equal(times.children.length,2);assert.match(times.textContent,/을사 10년 흐름 가운데 3년째/);assert.match(times.textContent,/병오 올해의 흐름/);
 assert.equal(times.querySelectorAll('i').length,1,'올해에는 점수처럼 보이는 막대를 그리지 않는다');
 assert.doesNotMatch(glance.textContent,/정재으로|기축/);
});

test('사주가 아닌 상담은 답 장의 자리를 표로 보여 주고, 자료가 없으면 구역을 만들지 않는다',async()=>{
 const groups=[['명궁','천량'],['재백궁','태음']].map(([label,star])=>({id:label,label,items:[item('주성',star)],chapterIds:['c2']}));
 await mount(React.createElement(Result,{row:consultation({charts:[{domain:'ziwei',title:'자미두수',limitations:[],groups}]}),onRow(){},onNew(){}}));
 assert.ok(headings().includes('한눈에 보는 내 자미두수'));
 assert.match(document.querySelector('[aria-labelledby="yeoni-glance"]').textContent,/명궁나의 중심천량재백궁돈을 벌고 쓰는 방식태음/);
 for(const charts of [[],undefined]){
  await mount(React.createElement(Result,{row:consultation({charts}),onRow(){},onNew(){}}));
  assert.equal(document.querySelector('[aria-labelledby="yeoni-glance"]'),null);
 }
});
