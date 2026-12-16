import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';
const require=createRequire(import.meta.url), React=require('react'), {act}=React,{createRoot}=require('react-dom/client');
const read=p=>fs.readFileSync(p,'utf8');
const before = Date.parse('2027-02-12T23:59:59.999+09:00');
const after = before + 1;
const kinds={kindA:{direction:'career',stance:'move'},kindB:{direction:'career',stance:'stay'}};
const field={primary:{score:70,key:'north'},sources:['saju'],raw:{},now:{momentum:70,weather:'clear'},timeline:Object.fromEntries(['d30','d90','y1','y3'].map(k=>[k,{momentum:70,weather:'clear'}]))};
const bundled=await build({stdin:{contents:['LifeVoyage','FutureSim','Crossroads'].map(n=>`export {${n}} from './app/destiny-compass/_components/${n}';`).join('\n'),resolveDir:process.cwd()},bundle:true,write:false,jsx:'automatic',format:'cjs',platform:'node',external:['react','react/jsx-runtime'],plugins:[{name:'fixtures',setup(b){
 b.onResolve({filter:/\.module\.css$/},()=>({path:'css',namespace:'fixture'}));
 b.onResolve({filter:/CraftedProductDisclosure|\/Starfield$|\/PigFace$/},()=>({path:'empty',namespace:'fixture'}));
 b.onResolve({filter:/_lib\/copy$/},()=>({path:'copy',namespace:'fixture'}));
 b.onResolve({filter:/_lib\/archive$/},()=>({path:'archive',namespace:'fixture'}));
 b.onResolve({filter:/i18n\/dictionary$/},()=>({path:'locale',namespace:'fixture'}));
 b.onResolve({filter:/auth-client$/},()=>({path:'auth',namespace:'fixture'}));
 for (const hook of ['useCoinGate','useServerPrice','useFortunePromo']) {
   b.onResolve({filter:new RegExp('/'+hook+'$')},()=>({path:hook,namespace:'payment-fixture'}));
 }
 b.onLoad({filter:/.*/,namespace:'payment-fixture'},({path})=>({contents:{
   useCoinGate:'export const useCoinGate=()=>({ensurePaidAccess:(...args)=>globalThis.__paid(...args)});',
   useServerPrice:'export const useServerPrice=()=>({label:globalThis.__shownFree?"무료":"server price"});',
   useFortunePromo:'export const useFreeFortuneFeature=()=>globalThis.__shownFree;',
 }[path]}));
 b.onResolve({filter:/_engine\/crossroad$/},()=>({path:'crossroad',namespace:'fixture'}));
 b.onLoad({filter:/.*/,namespace:'fixture'},({path})=>({loader:'js',contents:{css:'export default new Proxy({}, {get:(_,k)=>k});',empty:'export default ()=>null;export const Starfield=()=>null;export const PigFace=()=>null;',locale:'export const detectLocale=()=>"ko";',archive:'export const saveCompassArchive=(...a)=>globalThis.__archives.push(a);',auth:'export const AUTH_SESSION_INVALIDATED_EVENT="cd:auth-session-invalidated";export const authFetch=(...a)=>globalThis.__session(...a);',crossroad:'export const samePath=(a,b)=>a.direction===b.direction&&a.stance===b.stance;export const computeCrossroad=()=>({recommended:"a",options:[{id:"a",labelKey:"A",total:70,direction:"career",stance:"move",facts:[],systemScores:{saju:70}},{id:"b",labelKey:"B",total:60,direction:"career",stance:"stay",facts:[],systemScores:{saju:60}}]});',copy:`const weather={clear:{label:'clear',head:'forecast'}};const c={lifeVoyageWeather:weather,futureSimWeather:weather,voyagePeriodLabel:{d30:'30',d90:'90',y1:'1',y3:'3'},futureSimStopLabel:{now:'now',d30:'30',d90:'90',y1:'1'},futureSimStopAriaLabel:()=>'',crossroadsHints:[],crossroadsResultPigLine:()=>'',systemLabel:{saju:'saju'},directionLabel:{career:'career'}};export const useDestinyCompassCopy=()=>new Proxy(c,{get:(o,k)=>o[k]??k});`}[path]}));
}}]});const mod={exports:{}};new Function('require','module','exports',bundled.outputFiles[0].text)(require,mod,mod.exports);
for(const name of ['LifeVoyage','FutureSim','Crossroads']) test(name+' free clicks need login, reject late identity replies, and never create a paid archive',async t=>{
 t.mock.method(Date,'now',()=>before); globalThis.__shownFree=true; globalThis.__paid=()=>{throw new Error('free reading reached checkout')};
 const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost'});globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.__archives=[];let resolve,calls=0;globalThis.__session=()=>{calls++;return new Promise(r=>resolve=r)};
 const root=createRoot(document.getElementById('root'));const props={field,onBack:()=>{},...(name==='Crossroads'?{resumed:{a:'A',b:'B',...kinds}}:{})};
 await act(async()=>root.render(React.createElement(mod.exports[name],props)));
 if(name==='Crossroads')await act(async()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='compareAgainButton').click());
 let button=document.querySelector('[data-cd-reading-action]');await act(async()=>{button.click();button.click();});assert.equal(calls,1);
 await act(async()=>window.dispatchEvent(new window.Event('cd:auth-session-invalidated')));await act(async()=>resolve({ok:true,json:async()=>({authenticated:true,user:{id:'owner'}})}));assert.ok(document.querySelector('[data-cd-reading-action]'),'late old response remains closed');assert.equal(globalThis.__archives.length,0);
 if(name!=='Crossroads'){await act(async()=>document.querySelector('[data-cd-reading-action]').click());await act(async()=>resolve({ok:true,json:async()=>({authenticated:true,user:{id:'owner'}})}));assert.equal(document.querySelector('[data-cd-reading-action]'),null);assert.equal(globalThis.__archives.length,0);await act(async()=>document.dispatchEvent(new window.Event('destinyProfileChanged')));assert.ok(document.querySelector('[data-cd-reading-action]'));}
 await act(async()=>root.unmount());dom.window.close();
});
for (const name of ['LifeVoyage', 'FutureSim', 'Crossroads']) test(name+' restores the checkout, grant and archive after the last free millisecond', async t => {
  t.mock.method(Date, 'now', () => after);
  globalThis.__shownFree = false;
  globalThis.__archives = [];
  globalThis.__session = () => { throw new Error('paid start uses existing checkout'); };
  const payments = [];
  let accepted = false;
  globalThis.__paid = async input => {
    payments.push(input);
    return accepted ? {ok:true, code:'PASS_FREE'} : {ok:false, code:'PAYMENT_CANCELLED'};
  };
  const dom = new JSDOM('<div id="root"></div>', {url:'http://localhost'});
  globalThis.window=dom.window; globalThis.document=dom.window.document; globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const owner = createRoot(document.getElementById('root'));
  const props = {field,onBack:()=>{},buildResume:args=>({kind:name,action:'restore',args}),...(name==='Crossroads'?{resumed:{a:'A',b:'B',...kinds}}:{})};
  try {
    await act(async () => owner.render(React.createElement(mod.exports[name], props)));
    if (name==='Crossroads') await act(async () => [...document.querySelectorAll('button')].find(b=>b.textContent==='compareAgainButton').click());
    const button = () => document.querySelector('[data-cd-reading-action]');
    await act(async () => button().click());
    assert.ok(button(), 'cancelled checkout leaves the action available');
    assert.equal(globalThis.__archives.length, 0);
    accepted = true;
    await act(async () => { button().click(); button().click(); });
    assert.equal(payments.length, 2, 'one cancelled attempt and one approved attempt');
    assert.equal(payments[1].resume.kind,name);
    assert.ok(payments[1].amountKRW > 0);
    assert.equal(globalThis.__archives.length, 1);
    const [feature, saved] = globalThis.__archives[0];
    assert.equal(feature,payments[1].featureKey);
    assert.equal(saved.requestId,payments[1].requestId);
    assert.equal(saved.accessMethod,'pass');
    if(name==='Crossroads') assert.deepEqual(payments[1].resume.args, {a:'A',b:'B',directionA:'career',stanceA:'move',directionB:'career',stanceB:'stay'});
  } finally { await act(async () => owner.unmount()); dom.window.close(); }
});

test('a sign-in which crosses the cutoff requires a new choice without opening checkout', async t => {
  let clock = before, completeSignIn, counted = 0;
  t.mock.method(Date,'now',()=>clock);
  globalThis.__shownFree = true;
  globalThis.__paid = () => { counted++; return {ok:true,code:'PASS_FREE'}; };
  globalThis.__session = () => new Promise(resolve => { completeSignIn=resolve; });
  const dom = new JSDOM('<div id="root"></div>',{url:'http://localhost'});
  globalThis.window=dom.window; globalThis.document=dom.window.document;
  const owner = createRoot(document.getElementById('root'));
  try {
    await act(async()=>owner.render(React.createElement(mod.exports.LifeVoyage,{field,onBack:()=>{}})));
    const button=()=>document.querySelector('[data-cd-reading-action]');
    await act(async()=>button().click());
    clock=after;
    await act(async()=>completeSignIn({ok:true,json:async()=>({authenticated:true,user:{id:'own'}})}));
    assert.ok(button());
    await act(async()=>button().click());
    assert.equal(counted,0);
  } finally { await act(async()=>owner.unmount()); dom.window.close(); }
});

test('the five direct starts share the timed policy and preserve paid resume handlers',()=>{
 const compass=read('app/destiny-compass/_components/CompassApp.tsx');
 for(const key of ['crossroads','future-sim','life-voyage','deep-report'])assert.ok(compass.includes('usePaidResume("destiny-compass-'+key+'"'));
 for(const file of ['app/saju/destiny-bias/DestinyBiasClient.tsx','app/today/TodayHubClient.tsx']){
   const source=read(file);
   for(const contract of ['usePaidResume(', 'useReadingAccess(', 'startReading(', 'if (!request.valid()) return;', 'useReadingIdentityReset(']) assert.ok(source.includes(contract),file+' '+contract);
 }
 assert.ok(read('app/destiny-compass/_components/CompassReport.tsx').includes('destiny-compass-deep-report'));
 assert.ok(read('app/today/TodayHubClient.tsx').includes('DEEPER_LINKS'));
});
test('returning card payment archives against its original merchant reference',async t=>{
 t.mock.method(Date,'now',()=>after);
 globalThis.__shownFree=false;globalThis.__archives=[];
 const merchantId='original-merchant-identifier';
 globalThis.__paid=async input=>{
   assert.notEqual(input.requestId,merchantId);
   await input.onPaid({accessType:'redirect_receipt',transactionId:merchantId});
   return {ok:true,code:'OK',chargedCoins:0};
 };
 const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost'});
 globalThis.window=dom.window;globalThis.document=dom.window.document;
 const owner=createRoot(document.getElementById('root'));
 try {
   await act(async()=>owner.render(React.createElement(mod.exports.LifeVoyage,{field,onBack:()=>{}})));
   await act(async()=>document.querySelector('[data-cd-reading-action]').click());
   assert.equal(globalThis.__archives.length,1);
   assert.equal(globalThis.__archives[0][1].requestId,merchantId);
 } finally { await act(async()=>owner.unmount());dom.window.close(); }
});
