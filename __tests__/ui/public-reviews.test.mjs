import '../../scripts/lib/mock-network-guard.cjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import { mountPublicReviews, normalizePublicReviews, renderReviewShell, renderPublicReviewState } from '../../js/public-reviews.mjs';
const item={id:'review',authorName:'mi***@example.com',dayPillar:'甲子',productName:'연애 비책',rating:4,body:'상담 후기',isVerifiedPurchase:true,displayedAt:'2026-11-28T00:00:00Z'};
const normalize=(items=[item])=>normalizePublicReviews({ok:true,total:items.length,average:items.length?4:0},{ok:true,items});
test('public cards show only public author, pillar and actual purchase/reward flags; content is escaped',()=>{
 const data=normalize([{...item,body:'<img src=x onerror=alert(1)>',rewarded:false}]);
 const doc=new JSDOM(renderPublicReviewState({status:'ready',...data})).window.document;
 assert.match(doc.body.textContent,/mi\*\*\*@example\.com.*갑자일주/s);
 assert.equal(doc.querySelector('img'),null);
 assert.match(doc.body.textContent,/<img src=x/);
 assert.match(doc.body.textContent,/구매 인증/);
 assert.doesNotMatch(doc.body.textContent,/지급 후기/);
 const anonymous=new JSDOM(renderPublicReviewState({status:'ready',...normalize([{...item,authorName:'',dayPillar:'',isVerifiedPurchase:false}])})).window.document;
 assert.match(anonymous.body.textContent,/익명의 운세손님/);assert.doesNotMatch(anonymous.body.textContent,/구매 인증|갑자일주/);
});
test('home reviews link the product image and name once, only for a known local product',()=>{
 const render=productHref=>new JSDOM(renderPublicReviewState({status:'ready',linkFeature:true,...normalize([{...item,productName:'신년운세',productImage:'/images/report.webp',productHref}])})).window.document;
 const doc=render('/new-year-ai-consultation/');
 const link=doc.querySelector('.cd-review-feature img').closest('a');
 assert.equal(link.getAttribute('href'),'/new-year-ai-consultation/');
 assert.match(link.textContent,/신년운세/);
 assert.equal(doc.querySelectorAll('a.cd-review-destination').length,1);
 for(const href of ['', 'https://example.com/']) assert.equal(render(href).querySelector('a'),null);
});
test('linked review copy separates every product name from the action without a Korean particle',()=>{
 for(const productName of ['영냥이 사주 연어','영냥이 사주 고등어','영냥이 사주 광어','영냥이 사주 참치','모둠','오마카세','신년운세','상담 3','']){
  const doc=new JSDOM(renderPublicReviewState({status:'ready',linkFeature:true,...normalize([{...item,productName,productHref:'/yeongnyangi/fortune/'}])})).window.document;
  const link=doc.querySelector('.cd-review-destination');
  assert.equal(link.textContent.trim(),(productName||'상담 후기')+' · 상담 살펴보기 →');
  assert.equal(link.getAttribute('href'),'/yeongnyangi/fortune/');
  assert.equal(doc.querySelectorAll('a.cd-review-destination').length,1);
 }
});
// 2026-12-05 결정 2: 공개 후기가 10개 미만이면 개수·평균 줄 없이 본문만, 10개부터 원래 요약으로 돌아간다.
test('summary line (count and average) appears only from ten public reviews',()=>{
 const ready=total=>new JSDOM(renderPublicReviewState({status:'ready',...normalizePublicReviews({ok:true,total,average:4.9},{ok:true,items:[item]})})).window.document;
 const few=ready(9);
 assert.equal(few.querySelector('.cd-public-reviews__summary'),null);
 assert.doesNotMatch(few.body.textContent,/평균|개의 공개 후기/);
 assert.match(few.querySelector('.cd-public-reviews__body').textContent,/상담 후기/);
 const many=ready(10);
 assert.match(many.querySelector('.cd-public-reviews__summary').textContent,/10개의 공개 후기.*평균 4\.9 \/ 5/s);
});
test('empty, error and long reviews have distinct accessible actions and service links',()=>{
 const empty=new JSDOM(renderPublicReviewState({status:'ready',...normalize([])})).window.document;
 assert.match(empty.body.textContent,/첫 이야기/);assert.equal(empty.querySelector('a').getAttribute('href'),'/reviews/?write=1');
 const failure=new JSDOM(renderPublicReviewState({status:'error'})).window.document;
 assert.match(failure.querySelector('button').textContent,/다시/);assert.doesNotMatch(failure.body.textContent,/첫 이야기/);
 const long=new JSDOM(renderPublicReviewState({status:'ready',...normalize([{...item,body:'긴 후기 '.repeat(80)}])})).window.document;
 assert.ok(long.querySelector('details summary'));assert.match(long.querySelector('details p').textContent,/긴 후기/);
 for(const service of ['ggulggul','yeongnyangi'])assert.ok(renderReviewShell(service).includes('/reviews/?service='+service));
});
test('returning to the tab fetches approval changes, no-store, error retry recovers, teardown removes listeners',async()=>{
 const dom=new JSDOM('<section>'+renderReviewShell('ggulggul')+'</section>',{url:'http://localhost',pretendToBeVisual:true});
 const old={window:globalThis.window,document:globalThis.document,fetch:globalThis.fetch};
 globalThis.window=dom.window;globalThis.document=dom.window.document;
 let count=0,approved=false,fail=false,revision=0;
 globalThis.fetch=async(url,options)=>{count++;assert.equal(options.cache,'no-store');assert.match(String(url),/service=ggulggul/);return {ok:!fail,json:async()=>String(url).includes('/summary')?{ok:true,total:approved?1:0,average:approved?4:0}:{ok:true,items:approved?[{...item,body:"긴 후기 ".repeat(80),title:String(revision)}]:[]}}};
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 let stop;
 try{
  const host=dom.window.document.querySelector('section');stop=mountPublicReviews(host,{service:'ggulggul'});await settle();assert.match(host.textContent,/첫 이야기/);
  approved=true;dom.window.dispatchEvent(new dom.window.Event('focus'));await settle();assert.match(host.textContent,/갑자일주/);assert.equal(count,4);
  const details=host.querySelector("details"),summary=details.querySelector("summary");details.open=true;summary.focus();
  dom.window.dispatchEvent(new dom.window.Event("focus"));await settle();assert.equal(host.querySelector("summary"),summary);assert.equal(details.open,true);
  revision++;dom.window.dispatchEvent(new dom.window.Event("focus"));await settle();assert.equal(host.querySelector("details").open,true);assert.equal(dom.window.document.activeElement,host.querySelector("summary"));
  fail=true;dom.window.document.dispatchEvent(new dom.window.Event('visibilitychange'));await settle();assert.ok(host.querySelector('[data-review-retry]'));
  fail=false;host.querySelector('[data-review-retry]').click();await settle();assert.match(host.textContent,/mi\*\*\*/);
  stop();const before=count;dom.window.dispatchEvent(new dom.window.Event('focus'));await settle();assert.equal(count,before);
 }finally{stop?.();Object.assign(globalThis,old);dom.window.close();}
});

test('offscreen reviews wait for approach and each return refreshes only once while in flight',async()=>{
 const dom=new JSDOM('<section>'+renderReviewShell('yeongnyangi')+'</section>',{pretendToBeVisual:true});
 const old={window:globalThis.window,document:globalThis.document,fetch:globalThis.fetch};
 const {window}=dom,host=window.document.querySelector('section');
 let intersect,disconnected=false,stop;
 const calls=[];
 window.IntersectionObserver=class {
  constructor(callback){intersect=isIntersecting=>callback([{target:host,isIntersecting}]);}
  observe(node){assert.equal(node,host);}
  disconnect(){disconnected=true;}
 };
 Object.assign(globalThis,{window,document:window.document,fetch:async(url,{signal})=>{
  calls.push({url,signal});
  return {ok:true,json:async()=>url.includes('/summary')?{ok:true,total:1,average:4}:{ok:true,items:[item]}};
 }});
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 const focus=()=>window.dispatchEvent(new window.Event('focus'));
 const visibility=state=>{
  Object.defineProperty(window.document,'visibilityState',{configurable:true,value:state});
  window.document.dispatchEvent(new window.Event('visibilitychange'));
 };
 try{
  stop=mountPublicReviews(host,{service:'yeongnyangi'});
  focus();visibility('visible');intersect(false);await settle();
  assert.equal(calls.length,0);
  intersect(true);await settle();
  assert.equal(calls.length,2);assert.match(host.textContent,/갑자일주/);
  intersect(false);intersect(true);await settle();
  assert.equal(calls.length,2);
  visibility('visible');focus();await settle();
  assert.equal(calls.length,4);assert.equal(calls[2].signal.aborted,false);
  intersect(false);focus();await settle();assert.equal(calls.length,4);
  intersect(true);assert.equal(calls.length,6);
  visibility('hidden');assert.equal(calls[4].signal.aborted,true);
  visibility('visible');focus();assert.equal(calls.length,8);
  stop();assert.equal(disconnected,true);assert.equal(calls[6].signal.aborted,true);
  intersect(true);focus();await settle();assert.equal(calls.length,8);
 }finally{stop?.();Object.assign(globalThis,old);window.close();}
});

test('React home retains loaded reviews when the parent rerenders after a viewport change',async()=>{
 const {build}=await import('esbuild'),{createRequire}=await import('node:module');const require=createRequire(import.meta.url),Module=require('node:module');
 const React=require('react'),{createRoot}=require('react-dom/client');
 const bundle=await build({entryPoints:['app/components/HomePublicReviews.tsx'],bundle:true,platform:'node',format:'cjs',write:false,jsx:'automatic',loader:{'.css':'empty'},external:['react','react/jsx-runtime'],plugins:[{name:'local-api',setup(b){b.onResolve({filter:/api-config/},()=>({path:'api',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const getApiBaseUrl=()=>""'}));}}]});
 const mod=new Module('home-reviews');mod.paths=Module._nodeModulePaths(process.cwd());mod._compile(bundle.outputFiles[0].text,'home-reviews.js');
 const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost',pretendToBeVisual:true});
 const old={window:globalThis.window,document:globalThis.document,fetch:globalThis.fetch};Object.assign(globalThis,{window:dom.window,document:dom.window.document,IS_REACT_ACT_ENVIRONMENT:true});
 globalThis.fetch=async url=>({ok:true,json:async()=>String(url).includes('/summary')?{ok:true,total:1,average:4}:{ok:true,items:[item]}});
 const root=createRoot(dom.window.document.getElementById('root'));
 try{
  await React.act(async()=>root.render(React.createElement(mod.exports.default,{service:'yeongnyangi'})));
  assert.match(dom.window.document.body.textContent,/갑자일주/);
  await React.act(async()=>root.render(React.createElement(mod.exports.default,{service:'yeongnyangi'})));
  assert.equal(dom.window.document.querySelectorAll('.cd-public-reviews__letter').length,1);assert.doesNotMatch(dom.window.document.body.textContent,/펼치고 있어요/);
 }finally{await React.act(async()=>root.unmount());Object.assign(globalThis,old);dom.window.close();}
});
