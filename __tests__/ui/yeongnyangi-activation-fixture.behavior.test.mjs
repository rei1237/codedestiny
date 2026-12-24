import assert from 'node:assert/strict';
import test from 'node:test';
import {EventEmitter} from 'node:events';
import {fixtures,settleApiFixture,isCheckoutHoneyNavigationAbort} from '../../scripts/lib/yeongnyangi-mobile-payment.mjs';

test('checkout honey cancellation requires a successful read, same-tab return and complete paid result',()=>{
 const base='http://127.0.0.1:31999';
 for(const path of ['/api/honey/catalog','/api/honey/attendance']){
  const detail={message:`/127.0.0.1:31999${path} due to access control checks.`,page:'/checkout/',pageId:2,at:200};
  const read={path,method:'GET',status:200,finished:true,pageId:1,startedAt:100};
  const checkout={pageId:2,path:'/checkout/',at:150},result={pageId:2,path:'/yeongnyangi/result/',at:210};
  const state={approved:true,activates:1,http:[read],navigations:[checkout,result]};
  const row={paid:true,state:'COMPLETED',chapters:[{}]};
  const matches=overrides=>isCheckoutHoneyNavigationAbort({base,path,detail,state,row,product:{chapterCount:1},...overrides});
  assert.equal(matches({}),true);
  assert.equal(matches({base:'http://127.0.0.1:3100'}),false);
  assert.equal(matches({path:'/api/honey/exchange'}),false);
  assert.equal(matches({detail:{...detail,page:'/login/'}}),false);
  assert.equal(matches({detail:{...detail,message:'Unauthorized'}}),false);
  for(const http of [[],[{...read,finished:false}],[{...read,startedAt:201}],[{...read,method:'POST'}],
   [read,{...read,status:401}],[read,{...read,status:403}],[read,{...read,status:503}]]){
   assert.equal(matches({state:{...state,http}}),false);
  }
  for(const navigations of [[checkout],[result],[checkout,{...result,pageId:1}],[checkout,{...result,path:'/login/',at:205},result]]){
   assert.equal(matches({state:{...state,navigations}}),false);
  }
  assert.equal(matches({state:{...state,approved:false}}),false);
  assert.equal(matches({state:{...state,activates:0}}),false);
  assert.equal(matches({state:{...state,activates:undefined}}),false);
  for(const override of [{paid:false},{state:'REFUNDED'},{chapters:[]}]){
   assert.equal(matches({row:{...row,...override}}),false);
  }
 }
});

test('payment fixture recognises activation reads without granting rights or accepting writes',async()=>{
 const base='http://127.0.0.1:31999';
 let handler;
 const page=Object.assign(new EventEmitter(),{mainFrame:()=>frame,url:()=>base+'/yeongnyangi/result/',evaluate:async()=>300});
 const frame={url:()=>base+'/yeongnyangi/result/'};
 const context=Object.assign(new EventEmitter(),{
  setDefaultTimeout(){},setDefaultNavigationTimeout(){},
  async addCookies(){},async exposeBinding(){},async addInitScript(){},
  async newPage(){return page;},
  async route(_pattern,callback){handler=callback;},
  async close(){this.emit('close');},
 });
 const browser={browserType:()=>({name:()=> 'chromium'}),newContext:async()=>context};
 const f=await fixtures(browser,base,{id:'fixture-no-purchase',chapterCount:0});
 const request=async(path,method='GET')=>{
  let result;
  await handler({request:()=>({url:()=>base+path,method:()=>method,postDataJSON:()=>({})}),fulfill:async response=>{result=response;}});
  return result;
 };
 try{
  let release;
  const hold=new Promise(resolve=>{release=resolve;});
  const pending=handler({request:()=>({url:()=>base+'/api/activation-rewards/status',method:()=> 'GET'}),fulfill:()=>hold});
  await Promise.resolve();assert.equal(f.state.http.length,0,'HTTP proof requires completed fulfillment');release();await pending;
  const tracked={url:()=>base+'/api/activation-rewards/status',frame:()=>({page:()=>page}),failure:()=>({errorText:'net::ERR_ABORTED'})};
  context.emit('request',tracked);page.emit('framenavigated',frame);
  assert(f.state.apiInFlight.has(tracked),'Navigation is not request completion');context.emit('requestfailed',tracked);
  assert.equal(f.state.apiInFlight.size,0);
  const pageId=f.state.pageIds.get(page);
  const previousDocument={};f.state.apiInFlight.set(previousDocument,page);f.state.requestStartedAt.set(previousDocument,100);
  const paths=['/api/activation-rewards/status','/api/activation-rewards/snu/status'];
  f.state.http=paths.map(path=>({path,method:'GET',status:200,finished:true,pageId,startedAt:100}));
  let settled=false;const drain=settleApiFixture(f).then(()=>{settled=true;});
  await new Promise(resolve=>setTimeout(resolve,30));assert.equal(settled,false,'Prior document responses cannot release a reload');
  const deliveredProfile={url:()=>base+'/api/profile'};f.state.apiInFlight.set(deliveredProfile,page);f.state.requestStartedAt.set(deliveredProfile,301);f.state.fulfilledRequests.add(deliveredProfile);
  const currentDocument={url:()=>base+'/api/activation-rewards/status'};f.state.apiInFlight.set(currentDocument,page);f.state.requestStartedAt.set(currentDocument,301);f.state.fulfilledRequests.add(currentDocument);
  f.state.http.push(...paths.map(path=>({path,method:'GET',status:200,finished:true,pageId,startedAt:301})));
  await new Promise(resolve=>setTimeout(resolve,30));assert.equal(settled,false,'Current document requests still block reload');
  f.state.apiInFlight.delete(currentDocument);await drain;assert(f.state.apiInFlight.has(previousDocument),'Old-document requests remain recorded without blocking the current one');assert(f.state.apiInFlight.has(deliveredProfile),'A delivered cached read does not require draining an unused clone');
  const original={paid:f.row.paid,state:f.row.state};
  Object.assign(f.row,{paid:true,state:'COMPLETED'});
  const kakaoRead={path:'/api/kakao-delivery/status',method:'GET',status:200,pageId,startedAt:302,finished:false};
  f.state.http.push({...kakaoRead,startedAt:100,finished:true},{...kakaoRead,pageId:pageId+1,finished:true},kakaoRead);
  let paidReady=false;
  const paidDrain=settleApiFixture(f).then(()=>{paidReady=true;});
  await new Promise(resolve=>setTimeout(resolve,45));
  assert.equal(paidReady,false,'An earlier tab or pending Kakao response must not release the paid result reload');
  kakaoRead.finished=true;
  await paidDrain;
  Object.assign(f.row,original);
  const reward=await request('/api/activation-rewards/status');
  assert.equal(reward.status,200);assert.equal(reward.json.tutorial.eligible,false);
  assert.equal(reward.json.policy.review.trigger,'approved');assert.equal(typeof reward.json.policy.review.amount,'number');
  assert.equal(reward.json.firstPaid.receipt.status,'granted');assert.equal(reward.json.wallet.balance,0);
  const campus=await request('/api/activation-rewards/snu/status');
  assert.equal(campus.status,200);assert.equal(campus.json.verified,false);assert.equal(campus.json.complete,false);
  assert.deepEqual(campus.json.unlockedFeatureKeys,[]);assert.deepEqual(f.state.unknown,[]);
  const eligibility=await request('/api/reviews/eligibility');
  assert.equal(eligibility.status,200);assert.deepEqual(eligibility.json,{ok:true,items:[]});
  const catalog=await request('/api/honey/catalog');
  assert.equal(catalog.status,200);assert.equal(catalog.json.ok,true);
  assert.ok(Array.isArray(catalog.json.exchange.eventConsultations));
  assert.equal(catalog.json.exchange.minimumPrice,reward.json.wallet.minimumProductKRW);
  const wallet=await request('/api/honey/attendance');
  assert.equal(wallet.status,200);assert.equal(wallet.json.attended,false);
  assert.equal(wallet.json.nextRewardIn,catalog.json.attendance.attendanceEvery);
  assert.equal(wallet.json.nextBonusIn,catalog.json.attendance.streakEvery);
  for(const key of ['balance','legacyBalance','eventBalance','eventStoneBalance'])assert.equal(wallet.json[key],0,key);
  assert.equal(wallet.json.eventStoneExpiresAt,null);
  const delivery=await request('/api/kakao-delivery/status');
  assert.equal(delivery.status,200);
  assert.deepEqual(delivery.json,{ok:true,memo:false,kakaoLinked:false,completionNotice:false});
  const questionProducts=await request('/api/yeongnyangi/one-question/products');
  assert.equal(questionProducts.status,200);
  assert.deepEqual(questionProducts.json,{ok:true,products:[]});
  assert.deepEqual(f.state.unknown,[]);
  assert.equal(f.state.orders.size,0);assert.equal(f.state.monthlyDeductions,0);
  assert.equal((await request('/api/activation-rewards/status','POST')).status,501);
  assert.equal((await request('/api/activation-rewards/snu/status','POST')).status,501);
  assert.equal((await request('/api/activation-rewards/not-fixtured')).status,501);
  assert.deepEqual(f.state.unknown,['POST /api/activation-rewards/status','POST /api/activation-rewards/snu/status','GET /api/activation-rewards/not-fixtured']);
  for(const [path,method] of [['/api/reviews/eligibility','POST'],['/api/reviews/not-fixtured','GET']]){
   const rejected=await request(path,method);
   assert.equal(rejected.status,501);assert.equal(rejected.json.code,'QA_UNEXPECTED_API');
  }
  assert.deepEqual(f.state.unknown,['POST /api/activation-rewards/status','POST /api/activation-rewards/snu/status','GET /api/activation-rewards/not-fixtured','POST /api/reviews/eligibility','GET /api/reviews/not-fixtured']);
  for(const path of ['/api/honey/catalog','/api/honey/attendance','/api/honey/exchange','/api/kakao-delivery/status','/api/kakao-delivery/requests','/api/yeongnyangi/one-question/products']){
   const rejected=await request(path,'POST');
   assert.equal(rejected.status,501);assert.equal(rejected.json.code,'QA_UNEXPECTED_API');
   assert.equal(f.state.unknown.at(-1),'POST '+path);
  }
  f.state.auth=false;
  assert.deepEqual(await request('/api/honey/catalog'),catalog);
  assert.deepEqual(await request('/api/yeongnyangi/one-question/products'),questionProducts);
  assert.equal((await request('/api/honey/attendance')).status,401);
  assert.equal((await request('/api/kakao-delivery/status')).status,401);
  assert.equal((await request('/api/reviews/eligibility')).status,401);
  assert.equal((await request('/api/activation-rewards/status')).status,401);
  assert.equal((await request('/api/activation-rewards/snu/status')).status,401);
 }finally{await context.close();}
});
