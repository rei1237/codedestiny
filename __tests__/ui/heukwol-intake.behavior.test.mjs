import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';

const require=createRequire(import.meta.url),React=require('react');
const {act}=React,{Simulate}=require('react-dom/test-utils'),{createRoot}=require('react-dom/client');
// Real profile form, picker, date/time inputs and session draft. Never call login or a payment provider.
const mocks={
 'auth-client':'export const authFetch=(...args)=>globalThis.__intake.fetch(...args);',
 'billing-client':'export const runPaidAccessGate=input=>globalThis.__intake.gate(input);export const resolveSnapshotPassVerdict=()=>({coversNow:false});',
 'user-session-cache':'export const invalidateProfileCache=()=>{};',
 'checkout-entry.js':'export default {registerPaidResumeHandler(){},unregisterPaidResumeHandler(){}};',
 'useServerPrice':'export const useServerPrice=()=>({source:"registry"});',
 'PurchaseFacts':'import React from "react";export const PurchaseSummary=({before,priceLabel})=>React.createElement("output",null,before.map(row=>row.value).join(" "), priceLabel);',
 'api':'export const loginForCurrentPage=()=>{throw Error("Unexpected login");};',
 'empty':'export default ()=>null;export const HeukwolV3Partial=()=>null;',
 // FLOW_V2 on: the CTA opens the one-page sheet; its [결제하기] is the only gate caller (prepare → gate → onGateResult).
 'PaymentSheet':'import React from "react";export default function PaymentSheet(props){if(!props.open)return null;return React.createElement("button",{type:"button","data-flow-v2-sheet":"",onClick:()=>{globalThis.__intake.sheetPay=(async()=>{const args=await props.prepare();if(!args)return;const result=await globalThis.__intake.gate(args);props.onGateResult(result);})();}},"결제하기");}',
 'css':'export default {};',
};
const bundle=await build({entryPoints:['app/heukwol/HeukwolClient.tsx'],bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic',
 external:['react','react/jsx-runtime','lucide-react'],plugins:[{name:'intake-only',setup(b){
  b.onResolve({filter:/.*/},({path})=>{
   const name=path.split('/').at(-1);
   if(path.endsWith('.css'))return {path:'css',namespace:'mock'};
   if(['FateWarningEpisode','HeukwolResult','HeukwolV3Result','GenerationProgress','CurrentLocationButton','ProfileChatFields','ResultNextSteps'].includes(name))return {path:'empty',namespace:'mock'};
   if(mocks[name])return {path:name,namespace:'mock'};
  });
  b.onLoad({filter:/.*/,namespace:'mock'},({path})=>({contents:mocks[path],loader:'js'}));
 }}]});
const compiled={exports:{}};
new Function('require','module','exports',bundle.outputFiles[0].text)(require,compiled,compiled.exports);

const question='중요한 일을 앞두고 무엇을 먼저 확인해야 할까요?';
const price={amountKRW:17000,cost:170,displayPrice:'검증용 17,000원'};
const button=text=>[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith(text));
const change=(el,value)=>act(async()=>{el.value=value;Simulate.change(el);});
const picker=()=>document.querySelector('[data-saved-birth-profile] select');
const submit=()=>act(async()=>Simulate.submit(document.querySelector('form')));
const field=name=>document.querySelector('[name="'+name+'"]');
const timeInput=()=>document.querySelector('[data-cd-birth-time] input[type="text"]');
const user='member';
// FLOW_V2 on: "이용 조건 확인하기" opens the sheet, then the user taps [결제하기] (the sheet's gate call).
const checkout=async()=>{
 await act(async()=>button('이용 조건 확인하기').click());
 const pay=document.querySelector('[data-flow-v2-sheet]');assert.ok(pay,'FLOW_V2 sheet opens after prepare');
 await act(async()=>{pay.click();await globalThis.__intake.sheetPay;});
};
const loginDraftKey='cd:feature-draft:v1:heukwol-warning-consultation:login-wall:%2Fheukwol%2F';

async function mount(t,{profiles=[],cachedProfiles=profiles,guest=false,draft=null,suffix=''}={}){
 const dom=new JSDOM('<div id="root"></div>',{url:'https://mock.test/heukwol/'+suffix});
 const requests=[],gates=[],oldFormData=globalThis.FormData;
 for(const key of ['window','document','location','history','localStorage','sessionStorage','FormData'])globalThis[key]=dom.window[key];
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 if(!guest){
  localStorage.setItem('fortune_auth_user',JSON.stringify({id:user}));
  localStorage.setItem('FORTUNE_APP_USER_PROFILES.list::'+user,JSON.stringify(cachedProfiles));
 }
 if(draft)sessionStorage.setItem(loginDraftKey,JSON.stringify({version:1,featureKey:'heukwol-warning-consultation',profileId:'login-wall',route:'/heukwol/',savedAt:Date.now(),value:draft}));
 globalThis.__intake={
  async fetch(url,init){
   const body=init?.body&&JSON.parse(init.body);
   requests.push({url,body});
   if(url==='/api/heukwol/pricing'||url==='/api/heukwol/prepare')return {ok:true,json:async()=>({pricing:price})};
   if(url==='/api/profile')return {ok:true,json:async()=>({profiles})};
   if(url==='/api/yeongnyangi/profiles'||url==='/api/yeongnyangi/profiles/update'){
    const profile={...body.profile,updatedAt:'2026-12-18T10:00:00Z'};
    return {ok:true,json:async()=>({profile})};
   }
   throw Error('Unexpected network call '+url);
  },
  async gate(input){gates.push(input);return {ok:false};},
 };
 const root=createRoot(document.getElementById('root'));
 t.after(async()=>{await act(async()=>root.unmount());dom.window.close();globalThis.FormData=oldFormData;delete globalThis.__intake;});
 await act(async()=>root.render(React.createElement(compiled.exports.default)));
 return {requests,gates};
}

test('first visit offers direct time-required entry without unrelated consultation text',async t=>{
 const {requests}=await mount(t,{guest:true});
 assert.ok(field('name'));assert.equal(field('gender').value,'');
 assert.equal(document.querySelector('[type=checkbox]'),null);
 assert.equal(timeInput().required,true);
 assert.doesNotMatch(document.body.textContent,/영냥|고등어|연어|시간을 몰라요|남겨줘/);
 assert.ok(button('로그인하고 계속하기'));
 assert.ok(button('로그인하고 저장된 프로필 불러오기'));
 assert.equal(document.querySelector('[data-saved-birth-profile]'),null);
 assert.equal(button('이용 조건 확인하기').disabled,true);
 assert.deepEqual(requests.map(r=>r.url),['/api/heukwol/pricing']);
});

for(const suffix of ['?consult=1','#heukwol-profile'])test('a direct intake link focuses birth details '+suffix,async t=>{
 const {requests,gates}=await mount(t,{guest:true,suffix});
 assert.equal(document.activeElement.id,'heukwol-profile');
 assert.ok(field('date'));
 assert.equal(gates.length,0);
 assert.deepEqual(requests.map(r=>r.url),['/api/heukwol/pricing']);
});

test('a just-saved card remains available after temporarily choosing a different subject',async t=>{
 const prior={profileId:'prior',name:'해솔',gender:'F',birthDate:'1990-04-04',birthTime:'07:30',updatedAt:'2026-12-03T12:00:00Z'};
 const {requests,gates}=await mount(t,{profiles:[prior]});
 await act(async()=>button('새 프로필 만들기').click());
 await change(field('name'),'별');await change(field('gender'),'F');
 await change(field('date'),'19970712');await change(timeInput(),'2300');await submit();
 const saved=requests.at(-1).body.profile;
 assert.equal(picker().value,saved.profileId);
 await change(picker(),prior.profileId);
 assert.match(document.querySelector('output').textContent,/해솔/);
 assert.ok([...picker().options].some(option=>option.value===saved.profileId));
 await change(picker(),saved.profileId);await change(document.querySelector('textarea'),question);
 assert.match(document.querySelector('output').textContent,/별 · 여성 · 양력 · 1997-07-12 · 23:00/);
 await checkout();
 assert.equal(gates[0].profileId,saved.profileId);
});

test('re-entering with an empty local list still offers profiles saved on the server',async t=>{
 const card={profileId:'saved',name:'수연',gender:'F',birthDate:'1995-06-07',birthTime:'09:00'};
 const {requests,gates}=await mount(t,{profiles:[card],cachedProfiles:[]});
 assert.equal(document.querySelector('form'),null);
 assert.equal(requests.filter(request=>request.url==='/api/profile').length,1);
 assert.equal(localStorage.getItem('FORTUNE_APP_USER_PROFILES.list::'+user),'[]');
 await change(picker(),card.profileId);
 assert.match(document.querySelector('output').textContent,/수연 · 여성 · 양력 · 1995-06-07 · 09:00/);
 assert.equal(gates.length,0);
});

test('new saved card immediately matches the visible selection, order quote and checkout payload',async t=>{
 const {requests,gates}=await mount(t);
 await change(field('name'),'구름');await change(field('gender'),'M');
 await change(field('date'),'20170501');await change(field('calendar'),'lunar_leap');
 await change(timeInput(),'1430');await change(document.querySelector('textarea'),question);
 assert.equal(field('date').value,'2017-05-01');assert.equal(field('time').value,'14:30');
 await submit();
 const saved=requests.find(r=>r.url==='/api/yeongnyangi/profiles').body.profile;
 assert.equal(saved.birth.calType,'lunar_leap');assert.equal(saved.birth.timeUnknown,false);
 assert.equal(picker().value,saved.profileId);
 assert.match(document.querySelector('output').textContent,/구름 · 남성 · 음력 윤달 · 2017-05-01 · 14:30/);
 assert.ok(document.querySelector('output').textContent.includes(price.displayPrice));
 assert.equal(document.querySelector('form'),null);
 await checkout();
 assert.equal(gates.length,1);assert.equal(gates[0].profileId,saved.profileId);
 assert.equal(requests.at(-1).body.profileId,saved.profileId);assert.equal(requests.at(-1).body.question,question);
});

test('unknown time in a saved card needs correction before checkout, including an explicit midnight',async t=>{
 const card={profileId:'prior',name:'노을',gender:'F',birthDate:'1990-07-14',timeUnknown:true,updatedAt:'2026-12-03T12:00:00Z'};
 const {requests,gates}=await mount(t,{profiles:[card]});
 assert.equal(document.querySelector('form'),null);
 await change(picker(),card.profileId);await change(document.querySelector('textarea'),question);
 assert.equal(button('이용 조건 확인하기').disabled,true);
 assert.match(document.body.textContent,/성별과 태어난 시각/);
 await act(async()=>button('출생 정보 수정하기').click());
 assert.equal(field('date').value,card.birthDate);assert.equal(field('time').value,'');
 await change(timeInput(),'0000');await submit();
 assert.equal(requests.at(-1).url,'/api/yeongnyangi/profiles/update');
 assert.equal(requests.at(-1).body.expectedUpdatedAt,card.updatedAt);
 assert.equal(picker().value,card.profileId);
 assert.match(document.querySelector('output').textContent,/00:00/);
 assert.equal(button('이용 조건 확인하기').disabled,false);
 assert.equal(gates.length,0);
});

test('same-tab login returns to editable fields only, then forgets them on account change',async t=>{
 const profile={name:'가을',date:'1994-08-25',gender:'F',calendar:'lunar',time:'11:30',place:'부산'};
 const {requests,gates}=await mount(t,{draft:{profile,question,account:'',year:2027,paid:true,profileId:'untrusted'}});
 assert.equal(field('name').value,profile.name);assert.equal(field('date').value,profile.date);
 assert.equal(field('calendar').value,'lunar');assert.equal(field('time').value,'11:30');
 assert.equal(document.querySelector('textarea').value,question);
 assert.equal(sessionStorage.getItem(loginDraftKey),null);
 assert.equal(button('이용 조건 확인하기').disabled,true);
 assert.deepEqual(requests.map(r=>r.url).sort(),['/api/heukwol/pricing','/api/profile']);
 await act(async()=>{localStorage.removeItem('fortune_auth_user');window.dispatchEvent(new window.Event('cd:auth-changed'));});
 assert.equal(field('name').value,'');assert.equal(document.querySelector('textarea').value,'');
 assert.equal(gates.length,0);
});
