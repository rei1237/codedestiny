// L1(2026-11-21): /today/ 비회원 무료 결과와 /manse/ 안내 문구가 FREE_READING_GUEST_ENABLED 하나로 켜고 꺼진다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from 'esbuild';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
import {FREE_FORTUNE_PROMO_EXPIRES_AT} from '../../lib/payment/free-fortune-policy.mjs';
import { FREE_READING_GUEST_ENABLED, FREE_RESULT_GUEST_ENABLED } from '../../lib/guided-flow/flags.mjs';
import { SEO_LANDING_PAGES } from '../../lib/seo-landing-pages.js';

const read = (p) => fs.readFileSync(p, 'utf8');

async function loadAccess(flagValue) {
  const out = await build({
    stdin: { contents: "export * from './app/_lib/free-reading-access';", resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, write: false, format: 'cjs', platform: 'node',
    plugins: [{ name: 'mocks', setup(b) {
      b.onResolve({ filter: /auth-client$/ }, () => ({ path: 'auth', namespace: 'mock' }));
      b.onResolve({ filter: /guided-flow\/flags\.mjs$/ }, (args) => (flagValue === undefined ? undefined : { path: 'flags', namespace: 'mock' }));
      b.onLoad({ filter: /^auth$/, namespace: 'mock' }, () => ({ contents: 'export const authFetch=(...a)=>globalThis.__l1Auth(...a);' }));
      b.onLoad({ filter: /^flags$/, namespace: 'mock' }, () => ({ contents: `export const FREE_READING_GUEST_ENABLED=${JSON.stringify(flagValue)};` }));
    } }],
  });
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', out.outputFiles[0].text)(() => ({}), mod, mod.exports);
  return mod.exports;
}

test('flag defaults on and the boundary re-exports the shared constant', async () => {
  assert.equal(FREE_READING_GUEST_ENABLED, true);
  const real = await loadAccess(undefined);
  assert.equal(real.FREE_READING_GUEST_ENABLED, true);
  assert.equal(real.freeReadingGuestAllowed(), true);
});

test('guest pass follows the flag only; session check stays fail-closed', async () => {
  for (const [flag, expected] of [[true, true], [false, false], ['true', false], [1, false]]) {
    const mod = await loadAccess(flag);
    assert.equal(mod.freeReadingGuestAllowed(), expected, `flag=${JSON.stringify(flag)}`);
    globalThis.__l1Auth = async () => ({ ok: true, json: async () => ({ authenticated: false }) });
    assert.equal(await mod.hasFreeReadingSession(), false, 'guest is never reported as signed in');
  }
});

// Run the real /today/ component, checkout hook, date policy and authenticated resume handler.
// UI-only children and external boundaries (auth, transaction and report retrieval) use local fixtures.
const require=createRequire(import.meta.url);
const React=require('react');
const {act}=React, {createRoot}=require('react-dom/client');
const cutoff=Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const feature='daily-fortune-reading';
async function loadToday(flag){
  const mocks={
    'guided-flow/flags.mjs':`export const FREE_READING_GUEST_ENABLED=${flag}, GUIDED_DAILY_TAROT_ENABLED=false;`,
    'auth-client':"export const AUTH_SESSION_INVALIDATED_EVENT='cd:auth-session-invalidated';export const authFetch=(...args)=>globalThis.__today.auth(...args);",
    'auth-store':'export const getAuthState=()=>globalThis.__today.identity;export const refreshAuth=async()=>getAuthState();export const handleSessionInvalidated=()=>{};',
    'billing-client':'export const hasClientAuthSessionHint=()=>false;export const prefetchPaidServiceRuntimeGate=()=>{};export const runPaidAccessGate=input=>globalThis.__today.checkout(input);',
    'user-session-cache':'export const refreshUserAccessAfterPayment=async()=>{};',
    'paid-attempt-session':'export const logPaidAttemptEvent=()=>{},markPaidAttemptFailed=()=>{},markPaidAttemptGenerationCompleted=()=>{},markPaidAttemptGenerationStarted=()=>{};',
    'usePayment':'export const usePayment=()=>({startPayment(){},endPayment(){},setPaymentMessage(){}});',
    'checkout-entry.js':'export default {consumePaidGrantReceipt:()=>null,registerPaidResumeHandler:(key,fn)=>globalThis.__today.handlers.set(key,fn),unregisterPaidResumeHandler:key=>globalThis.__today.handlers.delete(key)};',
    'useServerPrice':'export const useServerPrice=()=>({label:"등록 가격"});',
    'useAiProfileSeed':'export const useAiProfileSeed=()=>({seed:null,seedVersion:0,choose(){}});',
    'api-config':'export const getApiUrl=path=>path;',
    'i18n/dictionary':'export const detectLocale=()=>"ko";',
    loadingMessages:'export const getCurrentLoadingLocale=()=>"ko";',
    'next/dynamic':'export default ()=>()=>null;',
    leaf:'export default ()=>null;export const FusionCrossSell=()=>null, FreeQuestionNext=()=>null, ArrowLeft=()=>null, Home=()=>null, Download=()=>null, Link2=()=>null, Share2=()=>null, X=()=>null, moodForScore=()=>"";',
    style:'export default {};',
  };
  const out=await build({entryPoints:['app/today/TodayHubClient.tsx'],bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',external:['react','react/jsx-runtime'],plugins:[{name:'today-fixtures',setup(b){
    b.onResolve({filter:/.*/},({path})=>{
      const named=Object.keys(mocks).find(key=>path===key||path.endsWith('/'+key));
      const leaf=/^(next\/(link|image)|lucide-react|html2canvas)$|\/(SavedBirthProfilePicker|QuestionJourney|FortuneScroll|RemedyCaseCards|ScrollActions|YeoniPortrait|DailyTarotGuided|DailyTarot|FusionCrossSell)$/.test(path);
      const key=named || (leaf?'leaf':path.endsWith('.css')?'style':null);
      return key?{path:key,namespace:'fixture'}:undefined;
    });
    b.onLoad({filter:/.*/,namespace:'fixture'},({path})=>({contents:mocks[path]}));
  }}]});
  const mod={exports:{}};
  new Function('require','module','exports',out.outputFiles[0].text)(require,mod,mod.exports);
  return mod.exports.default;
}

test('/today/ guest flag and campaign clock govern the actual start, paid return, and account reset',async t=>{
  let clock=cutoff-1;
  t.mock.method(Date,'now',()=>clock);
  const pages=await Promise.all([loadToday(false),loadToday(true)]);
  const fetches=[];
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    assert.match(url,/^\/api\/fortune\/today-hub\?/);
    assert.equal(init.credentials,'omit');assert.ok(init.signal);assert.equal(init.method||'GET','GET');
    fetches.push(url);
    return {ok:true,json:async()=>({ok:true,systems:{},date:'2026-12-31',personalized:false})};
  });
  for(const flag of [false,true]){
    clock=cutoff-1;
    const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost/today/'});
    globalThis.window=dom.window;globalThis.document=dom.window.document;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
    let accept=false,sessionReads=0;
    const payments=[];
    const identity={authReady:true,isAuthenticated:false,status:'guest',user:null};
    const signedIn=(yes)=>Object.assign(identity,{isAuthenticated:yes,status:yes?'authenticated':'guest',user:yes?{id:'fixture-owner'}:null});
    globalThis.__today={identity,handlers:new Map(),auth:async(url,init)=>{
      assert.equal(url,'/api/auth/me');assert.equal(init.method,'GET');sessionReads++;
      return {ok:true,json:async()=>({authenticated:identity.isAuthenticated,user:identity.user})};
    },checkout:async input=>{
      payments.push(input);
      return accept?{ok:true,raw:{},data:{pricing:{featureKey:feature},consume:{transactionId:'fixture-order',chargedCoins:0},freeBySubscription:true}}
        :{ok:false,status:402,raw:{},error:{code:'PAYMENT_REQUIRED'}};
    }};
    const root=createRoot(document.getElementById('root'));
    const cta=()=>document.querySelector('[data-cd-reading-action="primary"]');
    const click=async el=>act(async()=>el.click());
    const reset=async()=>act(async()=>window.dispatchEvent(new window.Event('cd:auth-session-invalidated')));
    try{
      await act(async()=>root.render(React.createElement(pages[Number(flag)])));
      let previous=fetches.length;
      await click(cta());
      assert.equal(Boolean(cta()),!flag,'signed-out free access follows the flag');
      assert.equal(fetches.length-previous,flag?1:0);
      if(!flag){
        assert.equal(sessionReads,1);
        signedIn(true);await click(cta());assert.equal(cta(),null);
      }
      assert.equal(payments.length,0);
      await reset();signedIn(false);assert.ok(cta());
      clock=cutoff;
      await act(async()=>window.dispatchEvent(new window.Event('pageshow')));
      assert.doesNotMatch(cta().textContent,/무료/);
      previous=fetches.length;
      await click(document.querySelector('[role="tab"]'));
      await click(cta());
      assert.ok(cta());assert.equal(payments.length,0);assert.equal(fetches.length,previous);
      assert.match(document.querySelector('[role="alert"]').textContent,/로그인/);
      const resume=globalThis.__today.handlers.get(feature);
      assert.equal(await resume({kind:feature,args:{}},{requestId:'original'}),false);
      signedIn(true);
      await click(cta());assert.ok(cta());assert.equal(fetches.length,previous);
      accept=true;await click(cta());assert.equal(cta(),null);assert.equal(fetches.length,previous+1);
      assert.equal(payments.length,2);assert.equal(payments[1].featureKey,feature);assert.ok(payments[1].amountKRW>0);
      assert.equal(payments[1].resume.kind,feature);
      await reset();assert.ok(cta());
      await act(async()=>assert.equal(await resume(payments[1].resume,{requestId:'original'}),true));
      assert.equal(cta(),null);assert.equal(payments.length,2,'existing purchase returns without a new checkout');
    } finally {await act(async()=>root.unmount());dom.window.close();delete globalThis.__today;}
  }
});

test('/today/ summary, detail and guest birth reads have bounded public requests', () => {
  const s = read('app/today/TodayHubClient.tsx');
  assert.equal(s.split('fetchLimit(controller)').length - 1, 3, 'every public read has a time limit');
  // Every computation stays a cookie-less public call (no guest server writes).
  const fetches = s.split('fetch(getApiUrl(').length - 1;
  const omits = s.split('credentials: "omit"').length - 1;
  assert.ok(fetches >= 3 && omits >= fetches, `fetch=${fetches} omit=${omits}`);
});

test('/today/ guest hero lead replaces exactly the trailing sign-in sentence in every locale', () => {
  const s = read('app/today/TodayHubClient.tsx');
  const leads = [...s.matchAll(/heroLead: "([^"]*)"/g)].map((m) => m[1]);
  assert.equal(leads.length, 12);
  const table = s.slice(s.indexOf('const TODAY_GUEST_HERO_LEAD_TAIL'), s.indexOf('function guestHeroLead'));
  const tails = [...table.matchAll(/\["([^"]+)", "([^"]+)"\]/g)].map((m) => [m[1], m[2]]);
  assert.equal(tails.length, 12);
  for (const lead of leads) assert.ok(tails.some(([from]) => lead.endsWith(from)), `no guest tail for: ${lead.slice(-40)}`);
  for (const [, to] of tails) assert.ok(!/로그인 후|after sign-in|ログイン後|登录后|登入後/.test(to), to);
});

test('/manse/ scope copy says "no login" only while both guest flags are on; the old text is kept for flag off', () => {
  const page = SEO_LANDING_PAGES.manse;
  const paragraph = page.sections[0].paragraphs[0];
  const src = read('lib/seo-landing-pages.js');
  const oldText = src.match(/"seoLanding\.manse\.scope\.answer": "([^"]*)"/)[1];
  const guestText = src.match(/"seoLanding\.manse\.scope\.answerGuest": "([^"]*)"/)[1];
  assert.ok(oldText.includes('십성 배치는 로그인 후 무료 기본 풀이에서'), 'flag-off text unchanged');
  assert.ok(guestText.includes('로그인 없이') && guestText.includes('보관함 저장은 로그인 후'));
  assert.equal(paragraph, FREE_READING_GUEST_ENABLED && FREE_RESULT_GUEST_ENABLED ? guestText : oldText);
  assert.equal(page.ctaHref, '/ggulggul/?action=cdOneStepFreeSajuEntry', 'manse still hands off to the W2 shell flow');
});
