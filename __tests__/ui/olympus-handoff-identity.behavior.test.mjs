import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey } from '../../lib/payment/free-fortune-policy.mjs';
const cutoff=Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const require=createRequire(import.meta.url),ts=require('typescript');
const source=fs.readFileSync('OlympusVIPLounge.jsx','utf8');
const code=ts.transpileModule(source.slice(source.indexOf('// A main-shell handoff')),{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
function storage(){const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function events(){const map=new Map();return {addEventListener(n,f){const s=map.get(n)||new Set();s.add(f);map.set(n,s)},removeEventListener(n,f){map.get(n)?.delete(f)},dispatch(n,extra={}){for(const f of [...(map.get(n)||[])])f({type:n,...extra})}};}
const placements={sun:{key:'aries',deg:1}};
const input={name:'private A',date:'1990-05-15',time:'12:00',placements};
function fixture({handoff=false,manualAccess,now=cutoff-1,response={ok:true,json:async()=>({ok:true,authenticated:true,user:{id:'user-one'}})},access}={}){
  const state=[],refs=[],effects=[],timers=[],calls=[];let slot=0,refSlot=0,mounted=false;
  const localStorage=storage(),sessionStorage=storage(),window=events(),document=events();
  localStorage.setItem('fortune_auth_user',JSON.stringify({id:'user-one'}));
  const c=vm.createContext({exports:{},window,document,localStorage,sessionStorage,Promise,JSON,console,
    useState:init=>{const i=slot++;if(!(i in state))state[i]=init;return[state[i],v=>state[i]=v]},
    useRef:init=>{const i=refSlot++;return refs[i]||(refs[i]={current:init})},useEffect:fn=>{if(!mounted)effects.push(fn)},
    React:{createElement:(type,props,...children)=>({type,props:props||{},children})},
    CSS:'',Cosmos:'Cosmos',Intro:'Intro',Input:'Input',OracleInput:'OracleInput',Loading:'Loading',TabResult:'TabResult',DailyOracleResult:'DailyOracleResult',
    calcPlacements:(_d,_t,name)=>({name}),buildSwissPayload:()=>({}),ensureOracleCompute:async()=>async()=>placements,
    getApiBaseUrl:()=>'',toAbsoluteApiUrl:p=>p,isMobileAppRuntime:()=>false,
    isFreeFortuneFeatureKey:key=>isFreeFortuneFeatureKey(key,now),
    fetchWithTimeout:async(...args)=>{calls.push(args);if(args[0].startsWith('/api/billing/'))return typeof access==='function'?access():access;return typeof response==='function'?response():response},
    setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length}
  });
  vm.runInContext(code,c);
  if(handoff){const owner={accountId:'user-one',storageIdentity:c.olympusStoredIdentity('user-one')};sessionStorage.setItem('OLYMPUS_ORACLE_PROFILE',JSON.stringify({...input,readingOwner:owner}));}
  let cleanups=[];
  const render=()=>{slot=0;refSlot=0;const tree=c.exports.default(manualAccess===undefined?undefined:{manualAccess});if(!mounted){mounted=true;cleanups=effects.map(f=>f())}return tree};
  function child(type){const walk=n=>{if(!n||typeof n!=='object')return null;if(n.type===type)return n;for(const v of n.children||[]){const found=walk(v);if(found)return found}return null};const n=walk(render());assert.ok(n,type+' must render');return n.props;}
  return {c,state,refs,window,document,localStorage,sessionStorage,calls,render,child,timers,runWait(){for(const t of timers.splice(0))t.fn()},cleanup(){cleanups.forEach(f=>f?.())},replay(){cleanups.forEach(f=>f?.());cleanups=effects.map(f=>f())}};
}
function settle(){return new Promise(resolve=>setImmediate(resolve))}
test('handoff-bound Olympus renders only after fresh exact-owner auth and clears result/daily on identity/navigation events',async()=>{
  for(const event of ['cd:auth-changed','cd:auth-session-invalidated','cd:profile-changed','destiny:profile-changed','cd:current-profile-changed','popstate','pagehide','storage','document-profile']){
    const h=fixture({handoff:true});h.render();h.runWait();await settle();assert.equal(h.state[0],'result');assert.equal(h.state[1].name,'private A');assert.equal(h.calls.length,1);assert.equal(h.calls[0][0],'/api/auth/me');assert.equal(h.calls[0][1].cache,'no-store');assert.equal(h.calls[0][1].headers['x-code-destiny-cache-refresh'],'1');
    if(event==='document-profile')h.document.dispatch('destinyProfileChanged');else h.window.dispatch(event,event==='storage'?{key:'fortune_auth_user'}:{});
    assert.equal(h.state[0],'intro',event);assert.equal(h.state[1],null,event);assert.equal(h.state[2],null,event);assert.equal(h.refs[1].current,null,event);
    h.child('Intro').onOracle();h.child('OracleInput').onSubmit({name:'daily A'});assert.equal(h.state[0],'daily');h.window.dispatch('cd:auth-session-invalidated');assert.equal(h.state[2],null);
  }
});
test('handoff auth failures do not display old data and direct manual Olympus remains public',async()=>{
  for(const response of [{ok:true,json:async()=>({user:{id:'user-one'}})},{ok:false,status:401},{ok:false,status:503},{ok:true,json:async()=>({ok:true,degraded:true,user:{id:'user-one'}})},{ok:true,json:async()=>({user:{id:'two'}})},{ok:true,json:async()=>({authenticated:false,user:{id:'user-one'}})}]){
    const h=fixture({handoff:true,response});h.render();h.runWait();await settle();assert.equal(h.state[0],'intro');assert.equal(h.state[1],null);assert.ok(h.state[3]);
    h.localStorage.removeItem('fortune_auth_user');h.child('Intro').onStart();h.child('Input').onSubmit({...input,name:'public manual'});h.runWait();await settle();assert.equal(h.state[0],'result');assert.equal(h.state[1].name,'public manual');assert.equal(h.calls.length,1,'Manual input performs no auth lookup');
  }
});
test('pending handoff auth/computation cannot reopen after auth/profile/back/unmount and newer input wins',async()=>{
  for(const event of ['cd:auth-session-invalidated','cd:profile-changed','popstate','unmount','silent-account','silent-profile']){
    let resolve;const h=fixture({handoff:true,response:()=>new Promise(r=>resolve=r)});h.render();await settle();
    if(event==='unmount')h.cleanup();else if(event==='silent-account')h.localStorage.setItem('fortune_auth_user',JSON.stringify({id:'two'}));else if(event==='silent-profile')h.localStorage.setItem('FORTUNE_APP_USER_PROFILES.current::user-one','new-profile');else h.window.dispatch(event);
    resolve({ok:true,json:async()=>({authenticated:true,user:{id:'user-one'}})});h.runWait();await settle();assert.notEqual(h.state[0],'result',event);assert.equal(h.state[1],null,event);
  }
  const h=fixture();h.render();h.child('Intro').onStart();const onSubmit=h.child('Input').onSubmit;onSubmit({...input,name:'old'});onSubmit({...input,name:'new'});h.runWait();await settle();assert.equal(h.state[1].name,'new');h.child('TabResult').onReset();assert.equal(h.state[1],null);assert.equal(h.state[0],'intro');
});
test('StrictMode effect replay preserves only the current handoff; public direct entry makes no auth request',async()=>{
  const h=fixture({handoff:true});h.render();h.replay();h.runWait();await settle();assert.equal(h.state[0],'result');assert.equal(h.state[1].name,'private A');
  const direct=fixture();direct.render();assert.equal(direct.calls.length,0);assert.equal(direct.state[0],'intro');
});
test('at the cutoff a profile handoff requires fresh access for Olympus, and manual input without a verifier stays locked',async()=>{
  for(const [decision,expected] of [[{pricing:{featureKey:'olympus-fc'},canAccess:true},'result'],[{pricing:{featureKey:'olympus-fc'},canAccess:false},'intro'],[{pricing:{featureKey:'flower-fc'},canAccess:true},'intro'],[null,'intro']]){
    const access=decision?{ok:true,json:async()=>({ok:true,data:decision})}:{ok:false,status:503};
    const h=fixture({handoff:true,now:cutoff,access});
    h.render();h.runWait();await settle();
    assert.equal(h.state[0],expected);
    assert.deepEqual(h.calls.map(([url])=>url),['/api/auth/me','/api/billing/unlock-status?featureKey=olympus-fc&scope=pass']);
    assert.ok(h.calls.every(([,init])=>init.method==='GET'&&init.cache==='no-store'));
  }
  const direct=fixture({now:cutoff});direct.render();
  direct.child('Intro').onStart();direct.child('Input').onSubmit(input);direct.runWait();await settle();
  assert.equal(direct.state[0],'input');assert.equal(direct.state[1],null);assert.ok(direct.state[5].text);
  direct.child('Input').onExample(input);direct.runWait();await settle();
  assert.equal(direct.state[0],'result','the fixed example stays free');assert.equal(direct.calls.length,0);
});
const manualFixture=(unlock,extra={})=>{const h=fixture({now:cutoff,manualAccess:{price:'5,000원',unlock,resumed:null},...extra});h.render();h.child('Intro').onStart?.();return h;};
test('after the cutoff manual input calculates only when unlocked and keeps the form otherwise',async()=>{
  const ok=manualFixture(async()=>({ok:true}));ok.child('Input').onSubmit(input);await settle();ok.runWait();await settle();
  assert.equal(ok.state[0],'result');assert.equal(ok.state[1].name,'private A');
  for(const [code,login,silent] of [['PAYMENT_CANCELLED',false,true],['AUTH_REQUIRED',true,false],['OWNERSHIP_UNKNOWN',false,false],['PRICE_CHANGED',false,false],['OTHER',false,false]]){
    const h=manualFixture(async()=>({ok:false,code}));h.child('Input').onSubmit(input);await settle();h.runWait();await settle();
    assert.equal(h.state[0],'input',code);assert.equal(h.state[1],null,code);assert.equal(h.state[4],false,code);
    assert.equal(h.state[5]===null,silent,code);assert.equal(Boolean(h.state[5]?.login),login,code);
  }
});
test('a pending unlock ignores repeat taps and checkout events, but never crosses accounts',async()=>{
  for(const [event,extra,expected] of [['popstate',{},'result'],['cd:profile-changed',{},'result'],['cd:auth-changed',{detail:{event:'login',user:{id:'user-one'}}},'result'],
    ['cd:auth-changed',{detail:{event:'logout'}},'intro'],['cd:auth-changed',{detail:{authenticated:true,user:{id:'other'}}},'intro'],['cd:auth-session-invalidated',{},'intro'],['silent-account',{},'intro']]){
    let done,asked=0;const h=manualFixture(()=>{asked++;return new Promise(r=>done=r)});const submit=h.child('Input').onSubmit;submit(input);submit(input);
    assert.equal(asked,1);assert.equal(h.child('Input').busy,true);
    if(event==='silent-account')h.localStorage.setItem('fortune_auth_user',JSON.stringify({id:'two'}));else h.window.dispatch(event,extra);
    done({ok:true});await settle();h.runWait();await settle();
    assert.equal(h.state[0],expected,event+JSON.stringify(extra));assert.equal(h.state[1]===null,expected==='intro',event);assert.equal(h.state[4],false);
  }
});
test('returning from checkout calculates the restored input without asking for access again',async()=>{
  const h=fixture({now:cutoff,manualAccess:{price:'5,000원',unlock:()=>assert.fail('must not unlock twice'),resumed:input}});
  h.render();h.runWait();await settle();assert.equal(h.state[0],'result');assert.equal(h.state[1].name,'private A');
});
test('an ownership read finishing in another account cannot display the previous profile',async()=>{
  let complete;const h=fixture({handoff:true,now:cutoff,access:()=>new Promise(r=>complete=r)});
  h.render();await settle();h.localStorage.setItem('fortune_auth_user',JSON.stringify({id:'user-two'}));
  complete({ok:true,json:async()=>({ok:true,data:{pricing:{featureKey:'olympus-fc'},canAccess:true}})});
  h.runWait();await settle();assert.equal(h.state[0],'intro');assert.equal(h.state[1],null);
});
test('same-account verified auth echo keeps a handoff, but logout and conflicting identity always clear it',async()=>{
  const h=fixture({handoff:true});h.render();h.window.dispatch('cd:auth-changed',{detail:{source:'auth-store',event:'login'}});h.runWait();await settle();assert.equal(h.state[0],'result');
  h.window.dispatch('cd:auth-changed',{detail:{authenticated:true,user:{id:'user-one'}}});assert.equal(h.state[0],'result');
  h.window.dispatch('cd:auth-changed',{detail:{authenticated:true,user:{id:'other'}}});assert.equal(h.state[0],'intro');assert.equal(h.state[1],null);
  const logout=fixture({handoff:true});logout.render();logout.runWait();await settle();logout.window.dispatch('cd:auth-changed',{detail:{source:'auth-store',event:'logout'}});assert.equal(logout.state[0],'intro');assert.equal(logout.state[1],null);
});
