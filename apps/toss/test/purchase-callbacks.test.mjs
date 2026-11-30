import '../../../scripts/lib/mock-network-guard.cjs';
import test,{beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import { APPROVED_TOSS_PRODUCTS, approvedProduct } from '../../../worker/toss/catalog.js';
import { grantFixture, auth } from './consultation-grant-fixture.mjs';
import { mockSaleModule } from './mock-sale-module.mjs';

import {createRequire} from 'node:module';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'../../..');
const require=createRequire(import.meta.url);const Module=require('node:module'),{build}=require('esbuild');
const sdk=`const create=options=>{const s=globalThis.__purchaseCallbacks;if(s.throwOnCreate)throw Error('SDK unavailable');s.options=options;return ()=>{s.cleaned++}};create.isSupported=()=>true;const pending=async()=>({orders:[]});pending.isSupported=()=>true;const complete=async()=>true;complete.isSupported=()=>true;export const IAP={createOneTimePurchaseOrder:create,getPendingOrders:pending,completeProductGrant:complete};export const Environment={environment:'sandbox'},isMinVersionSupported=()=>true;export const TossAuth={login:async()=>({authorizationCode:'mock'})},Storage={setItem:async()=>{}},Share={};`;
const bundle=await build({entryPoints:[path.join(root,'apps/toss/src/platform.ts')],bundle:true,platform:'node',format:'cjs',write:false,plugins:[{name:'mock-sdk',setup(b){
 b.onResolve({filter:/^@apps-in-toss\/web-framework$/},()=>({path:'sdk',namespace:'fixture'}));
 b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:sdk,loader:'js'}));
 b.onLoad({filter:/[\\/]release\.ts$/},()=>({contents:'export const SERVICE_AVAILABLE=true;export const NEW_PURCHASES_AVAILABLE=true;',loader:'ts'}));
}}]});
let loaded,purchase,purchaseTarot;const tick=()=>new Promise(resolve=>setImmediate(resolve));
beforeEach(async()=>{
 loaded=new Module(path.join(root,'toss-purchase-callback-test.cjs'));
 loaded._compile(bundle.outputFiles[0].text,loaded.id);
 const previous=globalThis.fetch;globalThis.fetch=async()=>Response.json({token:'fixture-token'});try{await loaded.exports.login();}finally{globalThis.fetch=previous;}
 await loaded.exports.restorePurchases();
 const withSession=buy=>(...args)=>{const previous=globalThis.fetch;globalThis.fetch=(url,...rest)=>new URL(url).pathname.endsWith('/session')?Promise.resolve(Response.json({authenticated:true})):previous(url,...rest);try{return buy(...args);}finally{globalThis.fetch=previous;}};
 purchase=withSession(loaded.exports.purchase);purchaseTarot=withSession(loaded.exports.purchaseTarotLibrary);
});
const product={sku:'test-only'};

const { grantVerifiedOrder } = await mockSaleModule('worker/toss/grant.js');
for (const item of APPROVED_TOSS_PRODUCTS) {
 test(`approved ${item.productId} SDK callback acknowledges its stored consultation once`, async () => {
  const requestId = 'a'.repeat(64);
  const orderId = '01900000-1111-7111-8111-000000000001';
  const ledger = grantFixture(item, requestId);
  const sdkState = globalThis.__purchaseCallbacks = { cleaned: 0 };
  const originalFetch = globalThis.fetch;
  const queued = [];
  globalThis.fetch = async (url, options) => {
    assert.equal(new URL(url).pathname, '/api/toss/orders/grant');
    const input = JSON.parse(options.body);
    assert.deepEqual(input, { sku: item.sku, orderId, requestId });
    const receipt = await grantVerifiedOrder({
      store: ledger.store, auth, product: approvedProduct(input.sku), requestId: input.requestId,
      order: { orderId, sku: item.sku, status: 'PAYMENT_COMPLETED', purchaserMatched: true },
      enqueue: async id => queued.push(id),
    });
    return Response.json(receipt);
  };
  try {
    let completed = 0;
    purchase(item, requestId, () => completed++, error => assert.fail(error));
    await tick();
    assert.equal(sdkState.options.options.sku, item.sku);
    for (let i = 0; i < 2; i++) {
      assert.equal(await sdkState.options.options.processProductGrant({ orderId }), true);
      assert.equal(ledger.get().requests[requestId].paymentClaimOrderId, orderId);
    }
    assert.deepEqual(Object.keys(ledger.get().purchases), [orderId]);
    assert.equal(ledger.get().purchases[orderId].approvedPriceKRW, item.approvedPriceKRW);
    assert.deepEqual([...new Set(queued)], [requestId]);
    sdkState.options.onEvent({ type: 'success', data: { orderId } });
    assert.equal(completed, 1);
  } finally {
    globalThis.fetch = originalFetch;
    delete globalThis.__purchaseCallbacks;
  }
 });
}

for(const kind of ['consultation','tarot'])test(`${kind} grant failure is reported once despite later SDK events`,async()=>{
 const state=globalThis.__purchaseCallbacks={cleaned:0};
 const originalFetch=globalThis.fetch;
 globalThis.fetch=async()=>{throw new Error('offline grant failure');};
 const errors=[];let completed=0;
 try{
  if(kind==='tarot')purchaseTarot(product,{},()=>completed++,error=>errors.push(error));
  else purchase(product,'request',()=>completed++,error=>errors.push(error));await tick();
  assert.equal(await state.options.options.processProductGrant({orderId:'order'}),false);
  state.options.onEvent({});state.options.onError(new Error('late SDK error'));
  assert.equal(errors.length,1);assert.equal(errors[0].message,'offline grant failure');
  assert.equal(completed,0);assert.equal(state.cleaned,1);
 }finally{globalThis.fetch=originalFetch;delete globalThis.__purchaseCallbacks;}
});

test('media resumes if the SDK cannot open the purchase sheet',async()=>{
 globalThis.__purchaseCallbacks={cleaned:0,throwOnCreate:true};
 const originalDocument=globalThis.document;
 const media={paused:false,isConnected:true,plays:0,pause(){this.paused=true;},play(){this.plays++;this.paused=false;return Promise.resolve();}};
 globalThis.document={visibilityState:'visible',querySelectorAll:()=>[media]};
 try{let failure;purchase(product,'request',()=>{},error=>{failure=error});await tick();assert.match(failure.message,/SDK unavailable/);assert.equal(media.plays,1);}
 finally{globalThis.document=originalDocument;delete globalThis.__purchaseCallbacks;}
});

test('media resumes after a durable grant and is not restarted twice',async()=>{
 const state=globalThis.__purchaseCallbacks={cleaned:0};
 const originalDocument=globalThis.document,originalFetch=globalThis.fetch;
 const media={paused:false,isConnected:true,plays:0,pause(){this.paused=true;},play(){this.plays++;this.paused=false;return Promise.resolve();}};
 globalThis.document={visibilityState:'visible',querySelectorAll:()=>[media]};
 globalThis.fetch=async()=>Response.json({orderId:'order',requestId:'request',entitlement:'granted',durable:true});
 try{
  let done=0;purchase(product,'request',()=>done++,()=>assert.fail('unexpected error'));await tick();
  assert.equal(await state.options.options.processProductGrant({orderId:'order'}),true);
  state.options.onEvent({type:'success',data:{orderId:'order'}});state.options.onEvent({type:'success',data:{orderId:'order'}});assert.equal(done,1);assert.equal(media.plays,1);
 }finally{globalThis.document=originalDocument;globalThis.fetch=originalFetch;delete globalThis.__purchaseCallbacks;}
});

test('media waits for the app to become visible before resuming',async()=>{
 const state=globalThis.__purchaseCallbacks={cleaned:0},originalDocument=globalThis.document;
 const media={paused:false,isConnected:true,plays:0,pause(){this.paused=true;},play(){this.plays++;this.paused=false;return Promise.resolve();}};
 let listener;
 const document={visibilityState:'visible',querySelectorAll:()=>[media],addEventListener:(_event,fn)=>{listener=fn;},removeEventListener:()=>{listener=null;}};
 globalThis.document=document;
 try{
  purchase(product,'request',()=>{},()=>{});await tick();document.visibilityState='hidden';state.options.onError(new Error('cancelled'));
  assert.equal(media.plays,0);assert.equal(typeof listener,'function');
  document.visibilityState='visible';listener();assert.equal(media.plays,1);assert.equal(listener,null);
 }finally{globalThis.document=originalDocument;delete globalThis.__purchaseCallbacks;}
});

for(const kind of ['consultation','tarot'])test(`${kind} pauses playing media until the payment flow ends`,async()=>{
 const state=globalThis.__purchaseCallbacks={cleaned:0};
 const originalDocument=globalThis.document;
 const media=(paused)=>({paused,isConnected:true,pauses:0,plays:0,pause(){this.pauses++;this.paused=true;},play(){this.plays++;this.paused=false;return Promise.resolve();}});
 const playing=media(false),alreadyPaused=media(true);
 globalThis.document={visibilityState:'visible',querySelectorAll:()=>[playing,alreadyPaused]};
 try{
  const errors=[];
  if(kind==='tarot')purchaseTarot(product,{},()=>assert.fail('unexpected success'),error=>errors.push(error));
  else purchase(product,'request',()=>assert.fail('unexpected success'),error=>errors.push(error));await tick();
  assert.equal(playing.pauses,1);assert.equal(playing.plays,0);assert.equal(alreadyPaused.pauses,0);
  state.options.onError(new Error('cancelled'));state.options.onError(new Error('duplicate'));
  assert.equal(playing.plays,1);assert.equal(alreadyPaused.plays,0);assert.equal(errors.length,1);
 }finally{globalThis.document=originalDocument;delete globalThis.__purchaseCallbacks;}
});
