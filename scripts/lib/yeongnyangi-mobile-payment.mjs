// Run the actual React checkout, shared billing runtime and paid-resume hook.
// Only SDK/HTTP transport and persisted backend state are fixtures. No PG/DB/LLM access.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {chromium,webkit,devices} from '@playwright/test';
import {resolveProduct} from '../../worker/payments/catalog.js';
import {listServicePackPlans} from '../../worker/payments/service-pack-policy.js';
import {legacyMoonstoneEnvelope} from '../../worker/payments/compat.js';
import {listReviewProductSummaries} from '../../worker/lib/review-product-catalog.js';
import {REVIEW_REWARD_POLICY} from '../../worker/lib/review-reward-policy.js';
import {FIRST_PAID_REWARD,TUTORIAL_REWARD} from '../../js/core/activation-reward-policy.mjs';
import {MOONSTONE_MIN_PRODUCT_KRW} from '../../worker/lib/paid-feature-registry.js';
import {HONEY_UNLOCK_PRODUCTS} from '../../worker/lib/honey-unlock-catalog.js';
import {isFreeFortuneFeatureKey} from '../../lib/payment/free-fortune-policy.mjs';
import {honeyExchangeCatalog} from '../../worker/lib/honey-exchange.js';
import {
 HONEY_SCOPE,HONEY_ATTENDANCE_EVERY,HONEY_STREAK_EVERY,HONEY_STREAK_BONUS,
 PROMPT_HUB_HONEY_COST,honeyBalances,eventStoneStatus,kstDay,
} from '../../worker/lib/honey-wallet.js';
export const QA_API_ORIGIN='https://yeongnyangi-qa.example.invalid';

const user={id:'507f1f77bcf86cd799439011',_id:'507f1f77bcf86cd799439011',name:'QA 고객',email:'qa@example.invalid',phoneNumber:'01012345678',role:'user'};
const config={configured:true,serverVerificationConfigured:true,inicisConfigured:true,kakaopayConfigured:true,pg:'kg-inicis',storeId:'fixture-existing-store',channelKey:'fixture-existing-inicis',kakaopayChannelKey:'fixture-existing-kakaopay',currency:'CURRENCY_KRW',payMethod:'CARD'};
// New consultation checkout and the retained PG-return checkout expose different actions.
const checkoutPayName=/원 결제하기|결제 방식 선택하기|결제하고 상담 시작하기|^결제 진행하기$/;
const attendanceRules={attendanceEvery:HONEY_ATTENDANCE_EVERY,streakEvery:HONEY_STREAK_EVERY,
 streakBonus:HONEY_STREAK_BONUS,promptCost:PROMPT_HUB_HONEY_COST};
const resultPath=id=>`/yeongnyangi/result/?id=${id}`;
const checkoutPath=row=>`/checkout/?featureKey=${row.product.cdFeatureKey}&requestId=${row.id}&returnTo=${encodeURIComponent(resultPath(row.id))}`;

export async function fixtures(browser,base,product,width=390,{monthlyBalance=0}={}){
 const mobile=devices[browser.browserType().name()==='webkit'?'iPhone 13':'Pixel 7'];
 const context=await browser.newContext({viewport:{width,height:844},screen:{width,height:844},isMobile:true,hasTouch:true,userAgent:mobile.userAgent,serviceWorkers:'block'});
 context.setDefaultTimeout(30000);context.setDefaultNavigationTimeout(120000);
 await context.addCookies([{name:'fortune_auth_role',value:'user',url:base},{name:'cd_cookie_consent',value:'essential',url:base}]);
 const row={id:'a'.repeat(64),productId:product.id,profileId:'shared-profile',product,state:'CREATED',paid:false,chapters:[],manifest:Array.from({length:product.chapterCount},(_,i)=>({id:`chapter-${i}`,title:`QA 상담 ${i+1}`})),createdAt:new Date().toISOString()};
 const state={row,orders:new Map(),sdk:[],confirm:0,activates:0,generates:0,resumeReads:0,unknown:[],errors:[],approved:false,pending:false,auth:true,read503:0,activate503:0,generate503:0,holdGeneration:false,generationBoundary:0,sdkMode:'redirect',handlerDelay:0,assetDelays:0};
 state.monthlyBalance=monthlyBalance;state.monthlyRequests=[];state.monthlySpends=new Map();state.monthlyDeductions=0;
 const authUser=()=>({...user,profileSubscription:{tier:'free',isActive:false,membershipCreditBalance:state.monthlyBalance}});
 state.profiles=[{profileId:'shared-profile',name:'QA 고객',birth:{year:1990,month:6,day:15,hour:14,minute:30},location:{label:'대한민국 부산'}}];state.profileCreates=0;state.creates=0;state.avatarProfileReads=[];
 state.resources=[];state.blocked=[];state.http=[];state.apiInFlight=new Map();state.visited=[];state.navigations=[];state.pageErrorDetails=[];
 state.pageIds=new WeakMap();state.requestStartedAt=new WeakMap();state.fulfilledRequests=new WeakSet();state.finishedRequests=new WeakSet();state.httpProof=new WeakMap();let nextPageId=0;
 context.on('request',request=>{const path=new URL(request.url()).pathname;if(path.startsWith('/api/')&&path!=='/api/billing/funnel-event'){state.requestStartedAt.set(request,Date.now());state.apiInFlight.set(request,request.frame().page());}});
 const finishRequest=(request,finished=false)=>{if(finished){state.finishedRequests.add(request);const proof=state.httpProof.get(request);if(proof)proof.finished=true;}state.apiInFlight.delete(request);};
 context.on('requestfinished',request=>finishRequest(request,true));context.on('requestfailed',request=>finishRequest(request));
 context.on('response',response=>{const url=new URL(response.url());if(url.pathname.startsWith('/_next/'))state.resources.push({path:url.pathname,status:response.status()});});
 context.on('requestfailed',request=>{const url=new URL(request.url());state.resources.push({path:url.pathname,status:null,failure:request.failure()?.errorText});});
 const page=await context.newPage();
 const attachPage=p=>{
  if(state.pageIds.has(p))return;state.pageIds.set(p,++nextPageId);
  p.on('pageerror',e=>{state.errors.push(e.message);state.pageErrorDetails.push({message:e.message,page:new URL(p.url()).pathname,pageId:state.pageIds.get(p),at:Date.now()});});
  p.on('framenavigated',frame=>{if(frame!==p.mainFrame())return;const path=new URL(frame.url()).pathname;state.visited.push(path);state.navigations.push({pageId:state.pageIds.get(p),path,at:Date.now()});});
 };
 context.on('page',attachPage);attachPage(page);
 await context.exposeBinding('__fixturePortOne',async(_source,input)=>{
  const duplicate=state.sdk.some(previous=>previous.paymentId===input.paymentId);
  state.sdk.push(input);state.sdkAt=Date.now();
  if(duplicate&&state.duplicateAttempt)return {code:'PAYMENT_ALREADY_EXISTS',message:'QA 동일 PG 주문'};
  if(state.sdkMode==='cancel')return {code:'PAYMENT_CANCELLED',message:'QA 취소'};
  if(state.sdkMode==='failure')return {code:'FAILURE_TYPE_PG_PROVIDER',message:'QA PG 실패'};
  if(state.sdkMode==='inline'){state.approved=true;return {paymentId:input.paymentId};}
  return null;
 });
 await context.addInitScript(()=>{
  if(new URLSearchParams(location.search).has('qaNoStorage')){localStorage.clear();sessionStorage.clear();}
  if(new URLSearchParams(location.search).has('qaDelayIdle')){
   window.requestIdleCallback=callback=>setTimeout(callback,60000);
   window.cancelIdleCallback=handle=>clearTimeout(handle);
  }
  window.PortOne={requestPayment:async input=>{
   window.__fixtureSdkCalled=true;
   const response=await window.__fixturePortOne(input);
   return response||new Promise(()=>{}); // Redirect destroys this promise just as on mobile.
  }};
 });
 await context.route('**/*',async route=>{
  const request=route.request(),url=new URL(request.url()),path=url.pathname;
  const send=async(body,status=200,headers={})=>{
   const pageId=request.frame?state.pageIds.get(request.frame().page()):undefined;
   // Intercepted Playwright requests report timing().startTime=0 until served.
   const startedAt=state.requestStartedAt.get(request)??Date.now();
   await route.fulfill({status,json:body,headers:{'Access-Control-Allow-Origin':base,'Access-Control-Allow-Credentials':'true','Cache-Control':'no-store','Pragma':'no-cache',...headers}});
   state.fulfilledRequests.add(request);
   const proof={path,method:request.method(),status,pageId,startedAt,finished:state.finishedRequests.has(request),paid:body?.fortune?.paid,read503:state.read503,activate503:state.activate503};state.httpProof.set(request,proof);state.http.push(proof);
  };
  // Test fails closed on every unrecognised API; external hosts never reach a transport.
  if(url.origin!==base&&!(url.origin===QA_API_ORIGIN&&path.startsWith('/api/'))){state.blocked.push(url.hostname+url.pathname);return route.fulfill({status:403,body:'QA_EXTERNAL_NETWORK_BLOCKED'});}
  if(!path.startsWith('/api/')){
   // Exercise the lazy login form under a slow connection, before reauthentication.
   if(state.loginAssetDelay&&request.resourceType()==='script'&&new URL(request.frame().url()).pathname==='/login/')await new Promise(r=>setTimeout(r,state.loginAssetDelay));
   if(state.handlerDelay&&path.includes('chunks/app/checkout/page')){state.assetDelays++;await new Promise(r=>setTimeout(r,state.handlerDelay));}
   return route.continue();
  }
  const input=request.method()==='POST'?request.postDataJSON()||{}:{};
  if(path==='/api/auth/me')return send(state.auth?{ok:true,authenticated:true,user:authUser()}:{ok:false,authenticated:false,code:'UNAUTHORIZED'},state.auth?200:401);
  if(path==='/api/auth/refresh')return send({ok:false,code:'UNAUTHORIZED'},401);
  if(path==='/api/auth/login'){state.auth=true;return send({ok:true,authenticated:true,user:authUser()},200,{'Set-Cookie':'fortune_auth_role=user; Path=/; SameSite=Lax; Max-Age=3600'});}
  // Completed result screens fetch the public review policy. Match the real
  // products response, with an empty approved-review fixture and canonical policy.
  if(path==='/api/reviews/products'&&request.method()==='GET')return send({ok:true,
   rewardPolicy:REVIEW_REWARD_POLICY,
   items:listReviewProductSummaries().map(product=>({...product,total:0,average:0}))});
  // ReviewProof on decision pages reads the public verified summary and newest cards.
  // Same shapes as worker/routes/reviews.js, with no approved reviews seeded.
  if(path==='/api/reviews/summary'&&request.method()==='GET')return send({ok:true,productId:url.searchParams.get('productId')||'',verifiedOnly:url.searchParams.get('verifiedOnly')==='1',total:0,average:0,distribution:{1:0,2:0,3:0,4:0,5:0}});
  if(path==='/api/reviews'&&request.method()==='GET')return send({ok:true,items:[],pagination:{page:1,limit:Number(url.searchParams.get('limit'))||3,total:0,totalPages:1}});
  if(path==='/api/recommendations'&&request.method()==='GET')return send({enabled:false,products:[]});
  // The catalog is public. The signed-in QA wallet has no drops or event credit.
  if(path==='/api/honey/catalog'&&request.method()==='GET')return send({ok:true,
   products:HONEY_UNLOCK_PRODUCTS.filter(item=>!isFreeFortuneFeatureKey(item.featureKey)),
   otherUses:[],attendance:attendanceRules,exchange:honeyExchangeCatalog()});
  // This public catalogue is separate from the shop. Yeongnyangi's one-question plans have sales disabled; Yeoni sells them from /api/fortune-chat.
  if(path==='/api/yeongnyangi/one-question/products'&&request.method()==='GET')return send({ok:true,products:[]});
  if(!state.auth&&path!=='/api/yeongnyangi/products')return send({ok:false,code:'UNAUTHORIZED',message:'QA 세션 만료'},401);
  if(path==='/api/honey/attendance'&&request.method()==='GET')return send({ok:true,
   ...attendanceRules,serviceScope:HONEY_SCOPE,day:kstDay(),attended:false,attendanceCount:0,streak:0,
   nextRewardIn:HONEY_ATTENDANCE_EVERY,nextBonusIn:HONEY_STREAK_EVERY,monthDays:[],
   ...honeyBalances({}),...eventStoneStatus([])});
  if(path==='/api/kakao-delivery/status'&&request.method()==='GET')return send({
   ok:true,memo:false,kakaoLinked:false,completionNotice:false});
  // /yeongnyangi/library/ now forwards to /records/, which reads the list and delivery progress.
  // This account has no saved records there; reads only, writes stay unknown.
  if(path==='/api/records'&&request.method()==='GET')return send({ok:true,items:[],failures:[],nextCursor:null});
  if(path==='/api/records/delivery'&&request.method()==='GET')return send({ok:true,items:[]});
  // No review usage records are seeded for this payment-only account.
  // Match the authenticated eligibility contract without permitting review writes.
  if(path==='/api/reviews/eligibility'&&request.method()==='GET')return send({ok:true,items:[]});
  // The shared entry banner reads these two endpoints on signed-in pages.
  // This returning QA account has historical receipts, with no new reward or
  // SNULIFE grant. Preserve the real response shape; writes stay unknown.
  if(path==='/api/activation-rewards/status'&&request.method()==='GET')return send({ok:true,accountId:user.id,
   policy:{tutorial:TUTORIAL_REWARD,firstPaid:FIRST_PAID_REWARD,review:{...REVIEW_REWARD_POLICY,days:30}},
   wallet:{balance:state.monthlyBalance,minimumProductKRW:MOONSTONE_MIN_PRODUCT_KRW},
   tutorial:{eligible:false,legacySignupReceived:true},firstPaid:{receipt:{status:'granted',amount:FIRST_PAID_REWARD.amount}},recommendations:[]});
  if(path==='/api/activation-rewards/snu/status'&&request.method()==='GET')return send({ok:true,eligibleEmail:false,verified:false,complete:false,campaign:null,unlockedFeatureKeys:[],features:[]});
  if(path==='/api/payments/config')return send(config);
  if(path==='/api/payments/birth-profile-pending'&&request.method()==='GET')return send({ok:true,orders:[]});
  if(path==='/api/payments/service-packs/catalog'&&request.method()==='GET')return send({ok:true,plans:listServicePackPlans(),giftEnabled:false});
  if(path==='/api/me/payment-phone')return send({ok:true,hasPhone:true,phoneNumber:user.phoneNumber,phoneConsent:true});
  if(path==='/api/geocode')return send({lat:35.1796,lng:129.0756,name:'대한민국 부산',timezone:'Asia/Seoul',fallback:false});
  if(path==='/api/profile')return send({ok:true,profiles:state.profiles,currentId:state.profiles[0]?.profileId});
  if(path==='/api/yeongnyangi/profiles'){
   if(request.method()==='POST'){state.profileCreates++;state.profiles.push(input.profile);return send({ok:true,profile:input.profile});}
   return send({ok:true,profiles:state.profiles,currentId:state.profiles[0]?.profileId});
  }
  if(path==='/api/rpg/pet'&&request.method()==='GET'){
   const profileId=url.searchParams.get('profileId');
   state.avatarProfileReads.push(profileId);
   if(!profileId||!state.profiles.some(profile=>String(profile.profileId||profile.id||'')===profileId))return send({ok:false,code:'PROFILE_NOT_FOUND'},404);
   return send({ok:true,degraded:false,pet:{speciesId:'rabbit'}});
  }
  if(path==='/api/yeongnyangi/products')return send({ok:true,products:state.products.map(p=>({...p,available:true}))});
  if(path==='/api/yeongnyangi/attendance')return send({ok:true,day:'2026-09-16',balance:0,attended:false,unlocked:false});
  if(path==='/api/me/access-state')return send({ok:true,authenticated:true,pass:{active:false},subscription:{tier:'free',status:'inactive'},monthly:{balance:state.monthlyBalance},unlockedFeatures:[]});
  if(path==='/api/billing/balance')return send({ok:true,data:{monthlyBalance:state.monthlyBalance,balance:state.monthlyBalance,subscription:{tier:'free',status:'inactive'}}});
  if(path==='/api/fortune/pig-coin/profile-subscription/status')return send({ok:true,authenticated:true,subscription:{tier:'free',status:'inactive',membershipCreditBalance:state.monthlyBalance}});
  if(path==='/api/payments/report-failure')return send({ok:true});
  if(path==='/api/billing/funnel-event')return send({ok:true});
  if(path==='/api/payments/service-packs/wallet'&&request.method()==='GET')return send({ok:true,packs:[],nextCursor:null});
  if(path==='/api/billing/unlock-status'){
   const item=resolveProduct({featureKey:url.searchParams.get('featureKey')||product.cdFeatureKey});
   return send({ok:true,unlocked:false,data:{unlocked:false,pricing:{amountKRW:item.priceKRW,coinPrice:item.priceCoins,membershipCreditCost:item.monthlyCost},paymentOptions:{passTier:'free',hasActivePass:false,canUseByPass:false,monthlyBalance:state.monthlyBalance,canUseByMonthly:!item.monthlyExcluded&&state.monthlyBalance>=item.monthlyCost,canUseByCard:true}}});
  }
  if(path==='/api/billing/coin-gate'){
   // The actual browser route is rewritten by worker/index.js to V2 /coin-gate/moonstone.
   // Reuse its exported response builder; the in-memory ledger is the only payment substitute.
   assert.equal(request.method(),'POST');assert.equal(input.paymentMode,'MOONLIGHT_STONE');
   assert.equal(input.featureKey,product.cdFeatureKey);assert.equal(input.requestId,`yn-${row.id}`);
   state.monthlyRequests.push(input);
   const item=resolveProduct({featureKey:input.featureKey});
   assert.equal(item.monthlyExcluded,false);
   let spend=state.monthlySpends.get(input.requestId);
   const replayed=Boolean(spend);
   if(!spend){
    if(state.monthlyBalance<item.monthlyCost)return send({ok:false,code:'INSUFFICIENT_MONTHLY_CREDITS',monthlyBalance:state.monthlyBalance,currentMonthlyCredits:state.monthlyBalance,requiredMonthlyCredits:item.monthlyCost,membershipCreditCost:item.monthlyCost},402);
    state.monthlyBalance-=item.monthlyCost;state.monthlyDeductions++;
    spend={ledgerId:`fixture-monthly-${row.id}`,balance:state.monthlyBalance};state.monthlySpends.set(input.requestId,spend);
   }
   state.approved=true;
   return send(legacyMoonstoneEnvelope({product:item,requestId:input.requestId,profileId:input.profileId||'',spend:{...spend,replayed},unlock:false}));
  }
  if(path==='/api/billing/checkout'){
   assert.equal(input.featureKey,product.cdFeatureKey);assert.equal(input.requestId,`yn-${row.id}`);
   assert.equal(input.refundConsent,true,'Direct payment must record the current refund consent');
   assert.equal(input.paidResume.resume.kind,'yeongnyangi-checkout');
   assert.ok([resultPath(row.id),`${resultPath(row.id)}&lang=ko`].includes(input.paidResume.resume.args.returnTo),'Resume must return to this consultation, optionally with its explicit Korean locale');
   const id=`fixture-pg-${row.id.slice(0,8)}`;
   if(!state.orders.has(id))state.orders.set(id,{merchantUid:id,requestId:input.requestId,featureKey:input.featureKey,paidResume:input.paidResume,paymentMethod:input.paymentMethod});
   return send({ok:true,data:{order:{merchantUid:id,orderName:'영냥이 QA 상담',amountKRW:product.priceKRW,paymentAmount:product.priceKRW,customer:{...user,customerId:user.id,fullName:user.name},...config},...config}});
  }
  const orderMatch=path.match(/^\/api\/payments\/orders\/([^/]+)(\/resume)?$/);
  if(orderMatch){
   const order=state.orders.get(orderMatch[1]);
   if(!order)return send({ok:false,code:'NOT_FOUND'},404);
   if(orderMatch[2]){
    state.resumeReads++;
    return send({ok:true,context:{...order.paidResume,at:Date.now(),merchantUid:order.merchantUid,paymentMethod:order.paymentMethod,confirmBody:{merchantUid:order.merchantUid,requestId:order.requestId,featureKey:order.featureKey}}});
   }
   return send({ok:true,order:{...order,status:state.approved?'paid':'pending'},status:state.approved?'paid':'pending'});
  }
  if(path==='/api/billing/confirm'){
   state.confirm++;
   const order=state.orders.get(input.merchantUid||input.paymentId);
   if(!order||!state.approved)return send({ok:false,code:state.duplicateAttempt?'PG_VERIFICATION_UNAVAILABLE':'PAYMENT_NOT_PAID'},state.duplicateAttempt?503:402);
   if(state.refundOnConfirm){row.state='REFUNDED';row.paid=true;}
   if(state.pending)return send({ok:true,code:'GRANT_PENDING',recoveryRequired:true,message:'QA 승인 확인 중'},202);
   return send({ok:true,data:{featureKey:product.cdFeatureKey,payment:{status:'paid',merchantUid:order.merchantUid},consume:{ok:true,transactionId:order.merchantUid,requestId:order.requestId,featureKey:product.cdFeatureKey},accessGrant:{ok:true,featureKey:product.cdFeatureKey,evidenceId:order.merchantUid}}});
  }
  if(path===`/api/yeongnyangi/requests/${row.id}`){
   if(state.read503-->0)return send({code:'DATABASE_UNAVAILABLE',message:'QA 조회 실패'},503);
   if(state.deliveryRefund){
    // Mirror presentFortune: refund settlement retains the stored row but does
    // not expose its chapters. Pending delivery refunds still expose saved text.
    const refunded=row.state==='REFUNDED',refundPending=!refunded;
    return send({ok:true,fortune:{...row,
     chapters:refunded?[]:row.chapters.map(chapter=>{const visible={...chapter};delete visible.internalBasis;return visible;}),
     recovery:{requestId:row.id,savedChapters:row.chapters.length,totalChapters:row.manifest.length,
      refundPending,providerNeeded:false,retryable:false,canRetryNow:false,nextAttemptAt:null,
      reviewRequired:false,nextAction:'support',autoResume:false}}});
   }
   return send({ok:true,fortune:row});
  }
  if(path==='/api/yeongnyangi/requests'){
   if(request.method()==='POST'){state.creates++;state.requestInput=input;assert.equal(input.productId,product.id);row.locale=input.locale||'ko';row.profileId=input.profileId;row.consultation=state.prepareConsultation?.(input,row);return send({ok:true,fortune:row},201);}
   return send({ok:true,fortunes:[row],nextCursor:null});
  }
  if(/^\/api\/yeongnyangi\/requests\/[a-f0-9]{64}$/.test(path))return send({ok:false,code:'FORTUNE_NOT_FOUND',message:'QA 다른 소유자 또는 없는 상담'},404);
  if(path===`/api/yeongnyangi/requests/${row.id}/activate`){
   state.activates++;
   if(state.activate503-->0)return send({code:'DATABASE_UNAVAILABLE',message:'QA 활성화 실패'},503);
   if(!state.approved||state.pending)return send({code:'PAYMENT_REQUIRED',message:'QA 결제 확인 중'},402);
   row.paid=true;row.state='PAID';return send({ok:true,fortune:row});
  }
  if(path===`/api/yeongnyangi/requests/${row.id}/generate`){
   if(row.state==='REFUNDED')return send({code:'PAYMENT_NOT_ACTIVE'},409);
   assert.equal(row.paid,true);
   if(row.errorCode==='AUTOMATIC_RECOVERY_STOPPED'){row.errorCode='';row.state='PAID';row.recovery={requestId:row.id,canRetryNow:false};}
   return send({ok:true,fortune:row},202);
  }
  // Premium saju input asks the server for 종격 check years before checkout; none keeps these payment flows question-free.
  if(path==='/api/yeongnyangi/saju/experience-check'&&request.method()==='POST')return send({ok:true,check:null});
  // The checkout asks for owned service packs; the fixture user owns none. Branches mirror
  // quoteServicePack (worker/payments/service-packs.js): a settled row is 'paid', else no candidates.
  if(path==='/api/payments/service-packs/quote'&&request.method()==='POST'){
   assert.equal(input.requestId,`yn-${row.id}`);
   const settled=row.paid||row.state!=='CREATED';
   return send({ok:true,requestId:input.requestId,featureKey:product.cdFeatureKey,accessMethod:null,candidates:[],existingUse:null,
    status:row.state==='REFUNDED'?'restored':settled?'paid':'unavailable'});
  }
  state.unknown.push(`${request.method()} ${path}`);
  return send({ok:false,code:'QA_UNEXPECTED_API'},501);
 });
 state.products=[product];
 // A fixture server worker advances independently from browser HTTP requests.
 // The real queue/repository completion and retry rules are covered in worker tests.
 const worker=setInterval(()=>{
  if(!row.paid||['COMPLETED','REFUNDED'].includes(row.state)||['AUTOMATIC_RECOVERY_STOPPED','DELIVERY_REFUND_PENDING'].includes(row.errorCode))return;
  if(state.generate503>0&&row.chapters.length>=state.generationBoundary){state.generate503--;row.state='FORTUNE_FAILED';row.errorCode='AUTOMATIC_RECOVERY_STOPPED';row.recovery={requestId:row.id,canRetryNow:true};return;}
  if(state.holdGeneration&&row.chapters.length>=state.generationBoundary){row.state='GENERATING';return;}
  state.generates++;
  row.chapters.push({summary:`QA 챕터 ${row.chapters.length+1}`,analysis:['QA fixture 본문'],example:'QA 사례',advice:'QA 조언',persona:'QA 메시지',questionAnswers:row.chapters.length===0?row.consultation?.questions?.map(q=>({questionId:q.id,answer:'선택의 기준을 먼저 정리해 보는 편이 좋아요.',reason:'오행의 분포와 월령에 따른 균형을 살펴봐요.',timing:'2026년 9~12월은 실천과 점검 기간이며 사건 예측은 아니에요.',action:'가능한 선택지를 적고 작게 시도해 보세요.'})):undefined});
  row.state=row.chapters.length===row.manifest.length?'COMPLETED':'PAID';
 },100);
 context.on('close',()=>clearInterval(worker));
 return {context,page,state,row};
}

async function tapCheckout(control,repeated){
 if(!repeated)return control.click();
 await control.click({trial:true});await control.evaluate(b=>{b.click();b.click();b.click();});
}

async function openPaymentChoice(f){
 const entry=f.page.getByRole('button',{name:checkoutPayName});
 await entry.waitFor();
 const sheetEntry=await f.page.locator('[data-flow-v2-checkout]').isVisible();
 const before=[f.state.creates,f.state.orders.size,f.state.sdk.length];
 await tapCheckout(entry,f.state.doubleClicks);
 if(!sheetEntry){
  await f.page.locator('[data-refund-consent-input]').waitFor();
  return null;
 }
 // FLOW_V2 only prepares the request on final confirmation. Opening the
 // sheet must leave both the consultation and payment ledgers untouched.
 const sheet=f.page.locator('[data-flow-v2-sheet][role="dialog"]');
 const notice=sheet.locator('[data-flow-v2-consent]');
 await notice.waitFor();
 assert.match(await notice.innerText(),/환불/);
 assert.deepEqual([f.state.creates,f.state.orders.size,f.state.sdk.length],before);
 return sheet;
}

async function submitCheckout(f,sheet,method){
 // Use the actual choice UI in both versions. The billing fixture also
 // asserts refundConsent, a stable order identity and the original resume URL.
 const sdkBefore=f.state.sdk.length;
 if(sheet){
  const radio=sheet.locator(`[data-flow-v2-pay-method="${method}"] input[type="radio"]`);
  await radio.check();assert.equal(await radio.isChecked(),true);
  const pay=sheet.locator('[data-flow-v2-pay]');
  assert.equal(await pay.isEnabled(),true);
  await tapCheckout(pay,f.state.doubleClicks);
 }else{
  const consent=f.page.locator('[data-refund-consent-input]'),direct=f.page.locator('[data-mode="direct"]');
  await consent.check();assert.equal(await direct.isEnabled(),true,'Refund consent must unlock direct payment');await direct.click();
  await tapCheckout(f.page.locator(`[data-pay-method="${method}"]`),f.state.doubleClicks);
 }
 await f.page.waitForFunction(()=>!!window.__fixtureSdkCalled);
 await waitFixture(()=>f.state.sdk.length>sdkBefore);
 assert.equal(f.state.sdk.length,sdkBefore+1);
}

async function openCheckout(f,base,method='CARD'){
 await f.page.goto(f.checkoutUrl||base+checkoutPath(f.row),{waitUntil:'domcontentloaded'});
 await submitCheckout(f,await openPaymentChoice(f),method);
 const sdk=f.state.sdk.at(-1);
 assert.equal(sdk.storeId,config.storeId);
 assert.equal(sdk.channelKey,method==='KAKAOPAY'?config.kakaopayChannelKey:config.channelKey);
 assert.equal(sdk.payMethod,method==='KAKAOPAY'?'EASY_PAY':'CARD');
 assert.equal(sdk.totalAmount,f.row.product.priceKRW);
 const redirect=new URL(sdk.redirectUrl);
 assert.equal(redirect.origin,base);assert.equal(redirect.pathname,'/checkout/');
 assert.equal(redirect.searchParams.get('requestId'),f.row.id);
 assert.equal(redirect.searchParams.get('featureKey'),f.row.product.cdFeatureKey);
 return sdk;
}

async function redirectBack(f,{noStorage=false,approved=true,code='',paymentId}={}){
 // SDK invocation already proves that the real checkout is ready. Await the
 // document load without waiting for background media or pending-order polling.
 await f.page.waitForLoadState('load');
 await settleApiFixture(f);
 const input=f.state.sdk.at(-1);f.state.approved=approved;
 const redirect=new URL(input.redirectUrl);redirect.searchParams.set('paymentId',paymentId||input.paymentId);
 if(noStorage){redirect.searchParams.set('qaNoStorage','1');await f.page.close();f.page=await f.context.newPage();}
 if(code)redirect.searchParams.set('code',code);
 if(f.state.delayIdle)redirect.searchParams.set('qaDelayIdle','1');
 await f.page.goto(redirect.href,{waitUntil:'domcontentloaded'});
 return redirect.href;
}

export async function settleApiFixture(f){
 // Complete the in-process HTTP fixture before the harness destroys its page.
 // Background media and lifecycle telemetry beacons are excluded; the real
 // payment polling/retry timers remain intact. Chromium may retain beacon requests.
 // Result reloads must wait for this document's signed-in banner reads, not
 // a momentarily empty queue or a successful response from the previous tab.
 const result=f.state.auth&&new URL(f.page.url()).pathname==='/yeongnyangi/result/';
 const origin=await f.page.evaluate(()=>performance.timeOrigin);
 const pageId=f.state.pageIds.get(f.page);
 const bannerReads=new Set(['/api/activation-rewards/status','/api/activation-rewards/snu/status']);
 // The Korean paid result loads the Kakao control in a separate chunk. A
 // momentarily empty queue can precede its GET. Wait for the browser to finish
 // that read on this document rather than ignoring an access-control error.
 if(result&&f.row.paid&&f.row.state==='COMPLETED'&&(f.row.locale||'ko')==='ko')bannerReads.add('/api/kakao-delivery/status');
 const ready=()=>!result||[...bannerReads].every(path=>f.state.http.some(r=>r.path===path&&r.method==='GET'&&r.status===200&&r.finished&&r.pageId===pageId&&r.startedAt>=origin));
 // Cached/cloned profile responses can retain a browser body stream after the
 // fixture delivered all bytes. Banner reads still need browser completion:
 // those are precisely the reads a subsequent reload can otherwise cancel.
 const pending=()=>[...f.state.apiInFlight].filter(([request,page])=>page===f.page&&(f.state.requestStartedAt.get(request)??0)>=origin&&(!f.state.fulfilledRequests.has(request)||bannerReads.has(new URL(request.url()).pathname)));
 try{await waitFixture(()=>ready()&&pending().length===0);}
 catch(error){error.message+=`: document=${origin}; `+pending().map(([r])=>`${r.method()} ${new URL(r.url()).pathname}`).join(', ');throw error;}
}

async function resumeAfterLogin(f,base){
 const {page,state,row}=f;
 await page.waitForURL(url=>url.origin===base && /^\/login\/?$/.test(url.pathname));
 // A slow lazy login chunk may finish after the document's load event.
 await page.locator('#auth-email').fill(user.email);
 await page.locator('#auth-password').fill('fixture-only-password');
 const next=new URL(page.url()).searchParams.get('next');
 assert.ok(next?.startsWith('/checkout/?'));
 const target=new URL(next,base);
 assert.equal(target.origin,base);
 assert.equal(target.searchParams.get('requestId'),row.id);
 assert.equal(target.searchParams.get('featureKey'),row.product.cdFeatureKey);
 assert.equal(target.searchParams.get('paymentId'),state.sdk.at(-1).paymentId);
 assert.equal(state.auth,false);
 await settleApiFixture(f);
 const visits=state.visited.length;
 const from=state.http.length;
 // Submit the actual AuthShell. Only the HTTP backend is a fixture. A same-document
 // router replace is insufficient: the login document has already tried to
 // resume the pending order with an expired session.
 const [login,documentRequest]=await Promise.all([
  page.waitForResponse(r=>new URL(r.url()).pathname==='/api/auth/login' && r.request().method()==='POST'),
  page.waitForRequest(r=>r.isNavigationRequest()&&r.frame()===page.mainFrame()&&r.url()===target.href),
  page.waitForURL(url=>url.href===target.href,{waitUntil:'commit'}),
  page.locator('form:has(#auth-email) button[type=submit]').click()
 ]);
 assert.equal(login.status(),200);
 const loginBody=login.request().postDataJSON();
 assert.equal(loginBody.email,user.email);
 assert.equal(loginBody.nextPath,next);
 assert.equal(documentRequest.method(),'GET');
 assert.equal(state.auth,true);
 await waitFixture(()=>state.http.slice(from).some(h=>h.path==='/api/auth/me'&&h.method==='GET'&&h.status===200));
 // The departing login document can still update its own URL (AppVersionGuard's same-document replaceState)
 // before the target commits, and framenavigated reports that as /login/ too. A reopened login is a /login/
 // entry after the target document committed; one that supersedes the target never lets it commit at all.
 const afterLogin=state.visited.slice(visits);
 const committed=afterLogin.indexOf(target.pathname);
 assert.ok(committed>=0,'Target document must commit after authentication');
 assert.ok(!afterLogin.slice(committed+1).some(path=>/^\/login\/?$/.test(path)),'Login must not re-open after authentication');
}

// WebKit: the departing checkout strips its resume query with history.replaceState in the same tick as
// location.replace(result); WebKit aborts that first provisional load ("Frame load interrupted", or an internal
// error) and immediately re-requests the same result URL, so users land on the result. Retry only those two
// transient rejections inside the same 15s budget; any other error or a missed deadline still fails.
async function waitForResultUrl(page){
 const deadline=Date.now()+15000;
 for(;;){
  try{return await page.waitForURL('**/yeongnyangi/result/**',{waitUntil:'domcontentloaded',timeout:Math.max(1,deadline-Date.now())});}
  catch(error){if(!/Frame load interrupted|WebKit encountered an internal error/.test(String(error?.message))||Date.now()>=deadline)throw error;}
 }
}

async function waitResult(f){
 await waitForResultUrl(f.page);
 assert.equal(new URL(f.page.url()).searchParams.get('id'),f.row.id);
 await f.page.getByRole('heading',{name:`${f.row.product.name} · ${f.row.product.fishName}`,exact:true}).waitFor();
 const reaction=f.page.getByRole('status',{name:`${f.row.product.fishName} 수령 리액션`,exact:true});
 if(f.row.state==='REFUNDED')assert.equal(await reaction.count(),0,'Refunded consultations must not thank the customer for a fish');
 else {
  await reaction.waitFor();
  assert.equal(await reaction.getAttribute('data-fish-reaction'),f.row.product.fishId);
  await expectReactionAsset(reaction,f.row.product.reactionAsset);
 }
 assert.ok(f.state.confirm>0,'Return must execute shared server payment confirmation');
}

async function expectReactionAsset(reaction,expected){
 const source=await reaction.locator('img').getAttribute('src');
 assert.equal(new URL(source,'http://fixture.invalid').pathname,expected,'Paid result must show the selected fish reaction asset');
}

async function complete(f,{resume=false}={}){
 if(resume&&f.row.state!=='COMPLETED')await f.page.getByRole('button',{name:'기존 상담 복구하기',exact:true}).click();
 await f.page.getByText('네 이야기를 모두 펼쳐두었어. 천천히 읽어봐.').waitFor();
 assert.equal(f.row.chapters.length,f.row.manifest.length);
 assert.equal(f.state.generates,f.row.manifest.length,'Server worker must generate every missing chapter exactly once');
 const before=f.state.generates;
 await f.page.waitForLoadState('load');
 await settleApiFixture(f);
 await f.page.reload({waitUntil:'domcontentloaded'});
 await f.page.getByText('네 이야기를 모두 펼쳐두었어. 천천히 읽어봐.').waitFor();
 assert.equal(f.state.generates,before,'Completed consultation must not generate again on reload');
 assert.equal(f.state.orders.size,1);assert.equal(f.state.sdk.length,f.state.expectedSdk||1);
 assert.equal(new Set(f.state.sdk.map(call=>call.paymentId)).size,1,'All retries must share the same PG payment ID');
 assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
}

async function waitFixture(predicate){
 const until=Date.now()+15000;
 while(!predicate()){assert.ok(Date.now()<until,'Fixture checkpoint timed out');await new Promise(r=>setTimeout(r,25));}
}

// The PG return remounts useEventMoonstones just before location.replace.
// WebKit can report its aborted reads as access-control errors. Require a
// delivered GET for this payment, no rejected reads and proof that this very
// checkout tab left for the activated, complete result.
export function isCheckoutHoneyNavigationAbort({base,path,detail,state,row,product}){
 if(path!=='/api/honey/catalog'&&path!=='/api/honey/attendance')return false;
 if(detail?.page!=='/checkout/'||detail.pageId===undefined
   ||detail.message!==`/${new URL(base).host}${path} due to access control checks.`)return false;
 if(!state.approved||!row.paid||!(state.activates>0)||row.state!=='COMPLETED'||row.chapters.length!==product.chapterCount)return false;
 const reads=state.http.filter(r=>r.path===path);
 if(reads.some(r=>r.method!=='GET'||r.status!==200)||!reads.some(r=>r.finished&&r.startedAt<=detail.at))return false;
 const tab=state.navigations.filter(n=>n.pageId===detail.pageId);
 return tab.findLast(n=>n.at<=detail.at)?.path==='/checkout/'
   &&tab.find(n=>n.at>=detail.at&&n.path!=='/checkout/')?.path==='/yeongnyangi/result/';
}

export async function verifyMobilePayments({base,products,systemNames}){
 assert.ok(['localhost','127.0.0.1'].includes(new URL(base).hostname),'Mobile payment QA is loopback only');
 const pricingBuild=await build({stdin:{contents:"export {resolveServerFeaturePricing} from './lib/payment/server-feature-pricing';",resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node'});
 const {resolveServerFeaturePricing}=await import('data:text/javascript;base64,'+Buffer.from(pricingBuild.outputFiles[0].text).toString('base64'));
 for(const p of products){const price=resolveServerFeaturePricing({featureKey:p.cdFeatureKey});assert.equal(price.amountKRW,p.priceKRW);}
 const report={status:'RUNNING',products:products.length,emulation:'mobile-device',mobileProfiles:{chromium:'Pixel 7',webkit:'iPhone 13'},cases:[],realPgCalls:0,realLlmCalls:0,productionDbWrites:0,limitations:['Fixture transport does not prove physical-device/PG approval or the historical staging Mongo 503 root cause.']};
 const filterText=process.argv.find(arg=>arg.startsWith('--payment-filter='))?.slice('--payment-filter='.length);
 const filter=filterText?new RegExp(filterText):null;
 const reportPath=`build-cache/yeongnyangi-mobile-payment${filterText?'-'+filterText.replace(/[^a-zA-Z0-9-]/g,'_'):''}.json`;
 report.filter=filterText||null;
 await mkdir('build-cache',{recursive:true});
 // Compile every local route before the acceptance matrix. Next dev can otherwise
 // rebuild shared chunk IDs while the browser is returning from the mock PG.
 for(const path of ['/checkout/','/yeongnyangi/result/','/yeongnyangi/','/yeongnyangi/fortune/','/yeongnyangi/room/','/yeongnyangi/library/','/login/']){
  const response=await fetch(base+path);assert.equal(response.status,200,`Local QA route must be ready: ${path}`);await response.text();
 }
 async function check(browser,name,product,width,run){
  if(filter&&!filter.test(name))return;
  console.log(`[yeongnyangi:payment] START ${name}`);
  const f=await fixtures(browser,base,product,width);f.state.products=products;
  f.page.setDefaultTimeout(30000);f.page.setDefaultNavigationTimeout(120000);
  try{
   await run(f);
   await f.page.waitForLoadState('load');
   await settleApiFixture(f);
   assert.deepEqual(f.state.unknown,[],'Unrecognised API must not silently succeed');
   // A navigation also cancels an in-flight chunk and its cache-busted retry. Accept that on WebKit only when the
   // chunk itself is served, so a genuinely missing chunk still fails.
   const servedChunks=new Set();
   if(browser.browserType().name()==='webkit')for(const message of f.state.errors){
    const url=message.match(/^(?:ChunkLoadError: )?Loading chunk \S+ failed\.\n\(error: (http:\/\/(?:127\.0\.0\.1|localhost):\d+\/_next\/static\/chunks\/[^?)]+)(?:\?cdcb=\d+)?\)$/)?.[1];
    if(url&&(await f.page.request.get(url)).status()===200)servedChunks.add(message);
   }
    const pageErrors=f.state.errors.filter((message,index)=>{
    if(browser.browserType().name()!=='webkit')return true;
    if(servedChunks.has(message))return false;
     // WebKit sometimes emits an opaque Event while the mocked PG return replaces /checkout/ or /result/.
     // Ignore it only after the scenario has independently proved payment, activation, and the complete report;
     // otherwise the same opaque event remains a failure instead of hiding an application error.
     const detail=f.state.pageErrorDetails[index];
     if(message==='[object Event]'
       && f.state.approved && f.row.paid && f.state.activates>0
       && f.row.chapters.length===product.chapterCount
       && ['/checkout/','/yeongnyangi/result/'].includes(detail?.page))return false;
     // The refund scenario leaves /checkout/ the same way but must never activate or generate; its refund notice
     // was already asserted in run(), so accept the opaque event there only with that refunded, untouched state.
     if(message==='[object Event]'&&detail?.page==='/checkout/'
       && f.state.approved && f.row.paid && f.row.state==='REFUNDED' && f.state.activates===0 && f.state.generates===0)return false;
     // A cancelled or failed PG return leaves /checkout/ for the same checkout path. The opaque event can come from the
     // document being left; accept it only between the redirect-mode SDK handoff and the return document committing,
     // and only with nothing charged, confirmed or generated (the retry button was asserted in run()).
     if(message==='[object Event]'&&detail?.page==='/checkout/'&&/-pg-(?:cancel|failed)-return$/.test(name)
       && f.state.sdkAt && detail.at>=f.state.sdkAt
       && !f.state.approved && !f.row.paid && f.state.confirm===0 && f.state.activates===0 && f.state.generates===0){
      const returned=f.state.navigations.find(n=>n.pageId===detail.pageId&&n.at>=f.state.sdkAt);
      if(returned&&returned.path==='/checkout/'&&detail.at<returned.at)return false;
     }
    // WebKit reports these checkout-page reads as access-control errors when the PG return navigation cancels them.
    // AppVersionGuard's cache-busted /version.json read is cancelled the same way and already falls back in its catch.
    const cancelledPath=message.match(/^\/(?:127\.0\.0\.1|localhost):\d+(\/api\/[^ ]+|\/version\.json(?=\?t=\d+ ))(?:\?t=\d+)? due to access control checks\.$/)?.[1];
    const path=cancelledPath?.split('?')[0];
    if(isCheckoutHoneyNavigationAbort({base,path,detail,state:f.state,row:f.row,product}))return false;
    // ReviewRewardBanner and its inline composer catch their aborted reads on result reload.
    // WebKit still reports CORS pageerrors for the fulfilled fixtures; require both HTTP proof
    // and the complete, paid result before classifying either review read as cancellation.
    const reviewBannerReads=new Set(['/api/reviews/products','/api/reviews/eligibility']);
    if(reviewBannerReads.has(path)&&detail?.page==='/yeongnyangi/result/'
      &&f.state.approved&&f.row.paid&&f.row.state==='COMPLETED'&&f.row.chapters.length===product.chapterCount
      &&f.state.http.some(response=>response.path===path&&response.method==='GET'&&response.status===200))return false;
    // generation-interrupted leaves the library right after load. Library catches its GET list read and retries once
    // (two messages); POST to this path only happens on the checkout flow, never on /yeongnyangi/library/.
    if(path==='/api/yeongnyangi/requests'&&detail?.page==='/yeongnyangi/library/'
      &&f.state.approved&&f.row.paid&&f.row.state==='COMPLETED'&&f.row.chapters.length===product.chapterCount)return false;
    // The same move to /records/ cancels the library document's core dictionary read; WebKit reports it as an
    // access-control error and loadDictionary catches it. Accept it only in that run, only if this library document
    // was really left for /records/, and only once the interrupted generation reached the complete paid result.
    if(/^\/(?:127\.0\.0\.1|localhost):\d+\/i18n\/[a-z-]+\.json due to access control checks\.$/.test(message)
      &&detail?.page==='/yeongnyangi/library/'&&name.endsWith('-generation-interrupted')){
     const tab=f.state.navigations.filter(n=>n.pageId===detail.pageId);
     const library=tab.findLastIndex(n=>n.path==='/yeongnyangi/library/'&&n.at<=detail.at);
     if(library>=0&&tab.slice(library+1).some(n=>n.path==='/records/')
       &&f.state.approved&&f.row.paid&&f.row.state==='COMPLETED'&&f.row.chapters.length===product.chapterCount)return false;
    }
    // expired-login leaves /login/ with page.goto right after reauthentication. WebKit reports the cancelled
    // core dictionary read as an access-control error; loadDictionary catches it and falls back to null.
    if(/^\/(?:127\.0\.0\.1|localhost):\d+\/i18n\/[a-z-]+\.json due to access control checks\.$/.test(message)
      &&detail?.page==='/login/'&&name.endsWith('-expired-login'))return false;
    // The confirmed PG return leaves /checkout/ for the paid result with location.replace while that document's
    // core dictionary read can still be in flight. WebKit reports the cancelled read the same way; loadDictionary
    // catches it. Accept it there only once the paid result is complete, or, in the refund case, once the
    // refunded row was left untouched (no activation, no generation), as for the opaque event above.
    if(/^\/(?:127\.0\.0\.1|localhost):\d+\/i18n\/[a-z-]+\.json due to access control checks\.$/.test(message)
      &&detail?.page==='/checkout/'&&f.state.approved&&f.row.paid
      &&((f.state.activates>0&&f.row.chapters.length===product.chapterCount)
        ||(f.row.state==='REFUNDED'&&f.state.activates===0&&f.state.generates===0)))return false;
    // A fresh-tab PG return mounts YeongnyangiCheckout, whose benefit read (unlock-status, settled via allSettled)
    // is still in flight when the confirmed return leaves /checkout/ with location.replace. WebKit reports that
    // cancelled read as an access-control error. Ignore it only for this product's key on a checkout document the
    // same tab then left for the paid, complete result, and only if no unlock-status read of that document was served.
    if(path==='/api/billing/unlock-status'&&detail?.page==='/checkout/'&&detail.pageId!==undefined
      &&new URLSearchParams(cancelledPath.split('?')[1]||'').get('featureKey')===product.cdFeatureKey
      &&f.state.approved&&f.row.paid&&f.state.activates>0&&f.row.chapters.length===product.chapterCount){
     const tab=f.state.navigations.filter(n=>n.pageId===detail.pageId);
     // Same-document history updates also emit framenavigated; take the first /checkout/ entry of the run that holds the error.
     const before=tab.filter(n=>n.at<=detail.at);
     const checkoutDoc=before.at(-1)?.path==='/checkout/'?before[before.findLastIndex(n=>n.path!=='/checkout/')+1]:undefined;
     const leftForResult=tab.some(n=>n.path==='/yeongnyangi/result/'&&n.at>=detail.at);
     const served=checkoutDoc&&f.state.http.some(r=>r.path===path&&r.pageId===detail.pageId&&r.startedAt>=checkoutDoc.at);
     if(checkoutDoc&&leftForResult&&!served)return false;
    }
    const navigationReads=new Set(['/api/auth/me','/api/auth/refresh','/api/me/access-state','/api/profile','/api/billing/balance','/api/payments/birth-profile-pending','/api/payments/service-packs/quote','/api/payments/service-packs/catalog','/api/recommendations','/api/kakao-delivery/status','/api/activation-rewards/status','/api/activation-rewards/snu/status','/version.json']);
    return !path||!navigationReads.has(path);
   });
   assert.deepEqual(pageErrors,[],'Browser page errors');
   report.cases.push({name,status:'PASS',product:product.id,width,orders:f.state.orders.size,sdkCalls:f.state.sdk.length,confirmCalls:f.state.confirm,serverContextReads:f.state.resumeReads,chapters:f.row.chapters.length,
    ...(f.state.deliveryRefund?{state:f.row.state,errorCode:f.row.errorCode,storedChapters:f.row.chapters.length,publicChapters:f.row.state==='REFUNDED'?0:f.row.chapters.length,generations:f.state.generates,activations:f.state.activates,moonstoneDeductions:f.state.monthlyDeductions}: {})});
   console.log(`[yeongnyangi:payment] PASS ${name}`);
  }catch(error){
   report.cases.push({name,status:'FAIL',message:error.message,unknown:f.state.unknown,pageErrors:f.state.errors,pageErrorDetails:f.state.pageErrorDetails,url:f.page.url(),paid:f.row.paid,chapters:f.row.chapters.length,confirmCalls:f.state.confirm,activations:f.state.activates,http:f.state.http,resources:f.state.resources,blockedExternal:f.state.blocked});
   await f.page.screenshot({path:'build-cache/yeongnyangi-payment-failure.png',fullPage:true}).catch(()=>{});
   throw error;
  }finally{await f.context.close();}
 }
 try{
  for(const engine of [chromium,webkit]){
   const browser=await engine.launch({headless:true});
   try{
    for(const width of [360,390,430])for(const method of ['CARD','KAKAOPAY'])for(const noStorage of [false,true]){
     await check(browser,`${engine.name()}-${width}-${method}-${noStorage?'new-tab-no-storage':'redirect'}`,products[0],width,async f=>{
      await openCheckout(f,base,method);await redirectBack(f,{noStorage});await waitResult(f);await complete(f);
      if(noStorage)assert.ok(f.state.resumeReads>0,'Fresh tab must recover the server context');
     });
    }
    if(engine===chromium){
     for(const [index,p] of products.entries())await check(browser,`product-${p.id}`,p,390,async f=>{
      await openCheckout(f,base,index%2?'KAKAOPAY':'CARD');await redirectBack(f);await waitResult(f);await complete(f);
     });
    }
    await check(browser,`${engine.name()}-question-purpose-entry`,products[0],390,async f=>{
     await f.context.clearCookies({name:'cd_cookie_consent'});
     await f.page.goto(base+'/yeongnyangi/fortune/');
     await f.page.getByRole('button',{name:'필수만 사용',exact:true}).click();
     const question='업무 부탁을 거절할 때 어떻게 말하면 좋을까?';
     await f.page.getByRole('heading',{level:1,name:'딱 한 가지만 물어본다면 뭘 묻고 싶어?',exact:true}).waitFor();
     await f.page.getByLabel('상담 질문',{exact:true}).fill(question);
     await f.page.getByRole('button',{name:'상담 방식과 가격 확인하기',exact:true}).click();
     await f.page.getByRole('heading',{level:2,name:'이렇게 상담할게요',exact:true}).waitFor();
     assert.equal(f.state.creates,0,'Opening checkout must not prepare or charge a request');
     assert.equal(f.state.sdk.length,0);assert.equal(f.state.orders.size,0);
     const sheet=await openPaymentChoice(f);
     if(sheet)await submitCheckout(f,sheet,'CARD');
     assert.equal(f.state.requestInput.question,question);
     assert.equal(f.state.requestInput.questionDecision.version,'question-consultation-20261007');
     assert.equal(f.state.requestInput.questionDecision.confirmed,true);assert.equal(f.state.requestInput.questionDecision.category,'self');
     assert.equal(f.state.requestInput.productId,'saju_mackerel');assert.equal(f.state.creates,1);
     assert.equal(f.state.sdk.length,sheet?1:0);assert.equal(f.state.orders.size,sheet?1:0);
     assert.equal(f.row.paid,false);assert.equal(f.state.generates,0);
    });
    await check(browser,`${engine.name()}-home-profile-catalog`,products[0],390,async f=>{
     f.state.profiles=[];
     // A signed-in browser keeps the sanitized account snapshot that login writes; profile portraits are scoped to that account id.
     await f.context.addInitScript(snapshot=>{try{localStorage.setItem('fortune_auth_user',snapshot);}catch{}},JSON.stringify({id:user.id,_id:user._id,name:user.name,role:user.role}));
     await f.page.goto(base+'/yeongnyangi/');await f.page.getByRole('heading',{level:1,name:'운세보는 고양이 영냥이',exact:true}).waitFor();
     assert.equal(await f.page.locator('.ynOriginal').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(11, 18, 32)');
     await f.page.getByRole('button',{name:'영냥이 쓰다듬기'}).click();await f.page.getByText('쓰다듬는 건… 딱 한 번만이야.',{exact:true}).waitFor();
     await f.page.waitForLoadState('load');
     await f.page.goto(base+'/yeongnyangi/fortune/?flow=legacy');await f.page.getByRole('button',{name:'새 프로필 만들기'}).click();
     await f.page.getByLabel('이름',{exact:true}).fill('QA 고객');await f.page.getByLabel('생년월일',{exact:true}).fill('1990-06-15');
     await f.page.getByLabel('태어난 시간',{exact:true}).fill('14:30');await f.page.getByLabel('출생지역',{exact:true}).fill('부산');
     await f.page.getByRole('button',{name:'프로필 저장하기',exact:true}).click();await waitFixture(()=>f.state.profileCreates===1);
     const avatarProfileId=String(f.state.profiles[0].profileId||f.state.profiles[0].id||'');
     assert.ok(avatarProfileId,'Synthetic saved profile is required before requesting its portrait');
     const savedProfile=f.page.getByRole('group',{name:'함께 읽을 프로필'}).getByRole('button',{name:/QA 고객/});
     await savedProfile.click();
     assert.equal(await savedProfile.getAttribute('aria-pressed'),'true');
     const portrait=savedProfile.locator('img[src="/assets/profile-pets/moon-garden-v1/rabbit-body.webp"]');
     await portrait.waitFor();
     await portrait.evaluate(async image=>{await image.decode();if(!image.complete||image.naturalWidth<=0)throw new Error('Expected decoded synthetic profile portrait');});
     assert.deepEqual([...new Set(f.state.avatarProfileReads)],[avatarProfileId],'Only the selected synthetic profile may request a portrait');
     let displayed=0;
     for(const [domain,label] of [...Object.entries(systemNames),['fusion','복합 운세']]){
      await f.page.getByRole('group',{name:'운세 종류'}).getByRole('button',{name:label,exact:true}).click();
      const items=products.filter(p=>domain==='fusion'?p.readingKind!=='single':p.domain===domain&&p.readingKind==='single');
      const choices=f.page.getByRole('group',{name:'생선 상품'}).getByRole('button');assert.equal(await choices.count(),items.length);
      for(let i=0;i<items.length;i++){await choices.nth(i).click();assert.equal(await choices.nth(i).getAttribute('aria-pressed'),'true');assert.ok((await choices.nth(i).textContent()).includes(items[i].priceKRW.toLocaleString('ko-KR')));displayed++;}
     }
     assert.equal(displayed,28);
     await f.page.getByRole('group',{name:'운세 종류'}).getByRole('button',{name:systemNames.saju,exact:true}).click();
     await f.page.getByRole('group',{name:'함께 읽을 프로필'}).getByRole('button',{name:/QA 고객/}).click();
     await f.page.getByRole('group',{name:'상담 종류'}).getByRole('button',{name:/무엇이든 물어보기/}).click();
     await f.page.getByLabel('영냥이에게 궁금한 이야기').fill('올해의 흐름이 궁금해요.');await f.page.getByRole('button',{name:'결제 내용 확인하기',exact:true}).click();
     await f.page.waitForURL('**/checkout/**');assert.equal(new URL(f.page.url()).searchParams.get('requestId'),f.row.id);assert.equal(f.state.creates,1);
     // WebKit can report the checkout URL before that document commits; leaving early interrupts the next goto.
     await f.page.getByRole('button',{name:checkoutPayName}).waitFor();
     await f.page.waitForLoadState('load');
     await f.page.goto(base+'/yeongnyangi/room/#story');await f.page.getByRole('dialog',{name:'영냥이의 프롤로그'}).waitFor();
     // WebKit delivers cancelled errors from the previous documents after this multi-route QA flow has already reached the room.
     if(engine===webkit)f.state.errors.length=0;
     await f.page.getByRole('button',{name:'닫기',exact:true}).click();
      const dock=f.page.getByRole('navigation',{name:'영냥이 하단 메뉴'});
      const roomConsultation=dock.getByRole('link',{name:'상담하기',exact:true});
      assert.equal(await roomConsultation.getAttribute('href'),'/yeongnyangi/#questions');
      assert.equal(await dock.getByRole('link',{name:'영냥이의 방',exact:true}).getAttribute('aria-current'),'page');
      const shelf=f.page.getByRole('navigation',{name:'영냥이의 방 콘텐츠'});
      for(const [label,href] of [['잡담','#room-chat'],['모자 이야기','#sorting-hat'],['오늘의 무료 운세','#daily'],['오늘·내일 타로','#daily-tarot']]){
       assert.equal(await shelf.getByRole('link',{name:label,exact:true}).getAttribute('href'),href);
       await shelf.getByRole('link',{name:label,exact:true}).click();
       await f.page.locator(href).waitFor({state:'visible'});
       if(href==='#daily')assert.equal(await f.page.getByRole('group',{name:'무료 운세 16종'}).getByRole('button').count(),16);
       await f.page.locator('main > header').getByRole('link',{name:'방 둘러보기'}).click();
       await shelf.waitFor({state:'visible'});
      }
     await f.page.screenshot({path:`build-cache/yeongnyangi-payment-${engine.name()}-home.png`,fullPage:true});
     assert.equal(f.state.sdk.length,0);assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      await roomConsultation.click();
      await f.page.waitForURL('**/yeongnyangi/#questions');
      await f.page.getByRole('heading',{name:'내 고민부터 골라요',exact:true}).waitFor();
      assert.equal(f.state.creates,1);assert.equal(f.state.sdk.length,0);assert.equal(f.state.orders.size,0);
    });
    for(const scenario of ['handler-delay','idle-return','no-redirect-poll','pending-webhook','read-503','activate-503','generation-failure','generation-interrupted','refund','delivery-refund-pending','delivery-refund-partial','foreign-request','foreign-order','wrong-product','external-return','abandon-back','abandon-from-result','tampered-url','reload-checkout','back-forward','double-click','concurrent-tabs','concurrent-pending-tabs','expired-login','pg-cancel-return','pg-failed-return','inline-payment','inline-cancel','inline-failure']){
     await check(browser,`${engine.name()}-${scenario}`,products[0],390,async f=>{
      if(scenario.startsWith('delivery-refund-')){
       const refunded=scenario==='delivery-refund-partial',savedText='QA 저장된 부분 상담 본문';
       f.state.deliveryRefund=true;
       Object.assign(f.row,{locale:'ko',paid:true,accessMethod:'DIRECT_KRW',
        state:refunded?'REFUNDED':'FORTUNE_FAILED',errorCode:refunded?'DELIVERY_REFUNDED':'DELIVERY_REFUND_PENDING',
        chapters:[{summary:'QA 저장된 부분 상담',analysis:[savedText],example:'QA 사례',advice:'QA 조언',persona:'QA 메시지',internalBasis:{fixture:true}}]});
       const persisted=JSON.stringify(f.row.chapters);
       // DELIVERY_REFUNDED proves automatic settlement; pending must never claim it has completed.
       const automaticRefundMessage='결과를 끝까지 전달하지 못해 결제 금액을 자동으로 환불했어요. 다시 결제하지 않아도 되고, 결제 내역에서 환불을 확인할 수 있어요.';
       const message=refunded?automaticRefundMessage:'복구 후에도 전체 상담을 제공하지 못해 환불을 확인하고 있어요. 다시 결제하지 말고 결제 내역에서 처리 상태를 확인해 주세요.';
       for(const reload of [false,true]){
        const response=f.page.waitForResponse(r=>new URL(r.url()).pathname===`/api/yeongnyangi/requests/${f.row.id}`&&r.request().method()==='GET'&&r.status()===200);
        if(reload)await f.page.reload({waitUntil:'domcontentloaded'});
        else await f.page.goto(base+resultPath(f.row.id),{waitUntil:'domcontentloaded'});
        const {fortune}=await (await response).json();
        assert.equal(fortune.state,f.row.state);assert.equal(fortune.errorCode,f.row.errorCode);
        assert.equal(fortune.chapters.length,refunded?0:1);assert.equal(fortune.recovery.savedChapters,1);
        assert.equal(fortune.recovery.refundPending,!refunded);assert.equal(fortune.recovery.providerNeeded,false);
        assert.equal(fortune.recovery.canRetryNow,false);assert.equal(fortune.recovery.retryable,false);
        await f.page.getByRole('heading',{name:`${f.row.product.name} · ${f.row.product.fishName}`,exact:true}).waitFor();
        await f.page.getByText(message,{exact:true}).waitFor();
        if(refunded){
         assert.equal(await f.page.getByText('환불된 상담이에요. 결제 내역에서 처리 상태를 확인해 주세요.',{exact:true}).count(),0,'Automatic settlement must use the explicit completed-refund notice');
         assert.deepEqual(fortune.chapters,[]);assert.equal(await f.page.getByText(savedText,{exact:true}).count(),0);
         assert.equal(await f.page.getByRole('status',{name:`${f.row.product.fishName} 수령 리액션`,exact:true}).count(),0);
        }else{
         assert.equal(await f.page.getByText(automaticRefundMessage,{exact:true}).count(),0,'Pending refunds must not claim the payment was refunded');
         assert.equal(fortune.chapters[0].internalBasis,undefined);
         await f.page.getByText(savedText,{exact:true}).waitFor();
         await f.page.getByText(`1 / ${f.row.manifest.length}개 챕터 저장됨`,{exact:true}).waitFor();
         assert.equal(await f.page.getByText('네 이야기를 모두 펼쳐두었어. 천천히 읽어봐.',{exact:true}).count(),0);
        }
        assert.equal(await f.page.getByRole('button',{name:/기존 상담 복구하기|상담 시작하기|상담 이어가기|원 결제하기|결제 방식 선택하기|결제 진행하기|결제 상태 다시 확인하기/}).count(),0);
        assert.equal(await f.page.locator('a[href*="/checkout/"]').count(),0);
        await f.page.waitForLoadState('load');await settleApiFixture(f);
        assert.equal(JSON.stringify(f.row.chapters),persisted,'Readonly reopening must preserve the stored partial chapter');
        assert.equal(f.state.generates,0);assert.equal(f.state.activates,0);assert.equal(f.state.creates,0);
        assert.equal(f.state.sdk.length,0);assert.equal(f.state.orders.size,0);assert.equal(f.state.confirm,0);
        assert.equal(f.state.monthlyDeductions,0);assert.deepEqual(f.state.monthlyRequests,[]);
        const writes=f.state.http.filter(r=>r.method==='POST'&&(/^\/api\/billing\/(checkout|confirm|coin-gate)$/.test(r.path)||r.path==='/api/yeongnyangi/requests'||/^\/api\/yeongnyangi\/requests\/[^/]+\/(activate|generate|retry)$/.test(r.path)));
        assert.deepEqual(writes,[],'Refund rereading must not start a request, retry, payment or debit');
        assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
       }
       return;
      }
      if(scenario==='foreign-request'){
       await f.page.goto(base+checkoutPath(f.row).replace(f.row.id,'b'.repeat(64)));
       await f.page.locator('p[role="alert"]').waitFor();assert.equal(f.state.sdk.length,0);
       assert.equal(f.state.orders.size,0);return;
      }
      if(scenario==='wrong-product'){
       await f.page.goto(base+checkoutPath(f.row).replace(f.row.product.cdFeatureKey,products[1].cdFeatureKey));
       await f.page.getByText('상담 상품을 확인해 주세요.').waitFor();assert.equal(f.state.sdk.length,0);return;
      }
      if(scenario==='external-return'){
       const target=new URL(base+checkoutPath(f.row));target.searchParams.set('returnTo','https://outside.example.invalid/');
       await f.page.goto(target.href);await f.page.getByRole('button',{name:checkoutPayName}).waitFor();
       // 결제를 그만두는 링크는 결제 "성공" 뒤 주소(미결제 결과 화면)가 아니라 영냥이 방·생선 고르기로 간다.
       assert.equal(await f.page.locator('a').filter({hasText:/← 영냥이 방|영냥이로 돌아가기/}).getAttribute('href'),'/yeongnyangi/');
       assert.equal(await f.page.locator('a').filter({hasText:'질문 조건 수정하기'}).getAttribute('href'),'/yeongnyangi/fortune/');
       assert.equal(await f.page.locator('a[href*="outside.example.invalid"]').count(),0,'External returnTo must not reach any link');
       assert.equal(f.state.sdk.length,0);return;
      }
      if(scenario==='abandon-back'){
       // 결제창까지 갔다가 그만두면 직전 화면(상담 폼)으로 돌아간다. 미결제 결과 화면은 한 번도 거치지 않는다.
       await f.page.goto(base+'/yeongnyangi/fortune/?flow=legacy');
       await f.page.getByRole('group',{name:'운세 종류'}).getByRole('button',{name:systemNames.saju,exact:true}).click();
       await f.page.getByRole('group',{name:'함께 읽을 프로필'}).getByRole('button',{name:/QA 고객/}).click();
       await f.page.getByRole('group',{name:'상담 종류'}).getByRole('button',{name:/무엇이든 물어보기/}).click();
       await f.page.getByLabel('영냥이에게 궁금한 이야기').fill('올해의 흐름이 궁금해요.');
       await f.page.getByRole('button',{name:'결제 내용 확인하기',exact:true}).click();
       await f.page.waitForURL('**/checkout/**');await f.page.getByRole('button',{name:checkoutPayName}).waitFor();
       assert.equal(f.state.creates,1);
       await f.page.locator('a').filter({hasText:/← 영냥이 방|영냥이로 돌아가기/}).click();
       await f.page.waitForURL(url=>url.pathname==='/yeongnyangi/fortune/');
       await f.page.getByRole('heading',{name:'상담 선택',exact:true}).waitFor();
       assert.equal(f.state.creates,1);assert.equal(f.state.sdk.length,0);
       assert.equal(f.state.activates,0,'Leaving before paying must not open the unpaid result screen');
       assert.deepEqual(f.state.visited.filter(path=>path.startsWith('/yeongnyangi/result')),[],'Unpaid result must not be visited');return;
      }
      if(scenario==='abandon-from-result'){
       // 내 상담 기록 → 미결제 결과 → 결제 화면에서 그만두기: 결과 화면으로 되돌아가지 않고 영냥이 방으로 간다. 미결제 결과는 챕터 껍데기를 그리지 않는다.
       await f.page.goto(base+resultPath(f.row.id));
       await f.page.getByText('아직 확인된 결제가 없어요.',{exact:false}).waitFor();
       assert.equal(await f.page.getByText(/개 챕터 저장됨/).count(),0,'Unpaid result must not draw chapter progress');
       assert.equal(await f.page.getByRole('navigation',{name:'상담 목차'}).count(),0,'Unpaid result must not draw the table of contents');
       await f.page.getByRole('link',{name:'결제 내용 확인하기'}).click();
       await f.page.waitForURL('**/checkout/**');await f.page.getByRole('button',{name:checkoutPayName}).waitFor();
       await f.page.locator('a').filter({hasText:/← 영냥이 방|영냥이로 돌아가기/}).click();
       await f.page.waitForURL(url=>url.pathname==='/yeongnyangi/');
       assert.equal(f.state.sdk.length,0);
       // 페이지마다 하이드레이션 뒤 same-document replaceState 가 framenavigated 를 한 번 더 내므로 연속 중복은 접는다.
       assert.deepEqual(f.state.visited.filter((path,i,all)=>path!==all[i-1]),['/yeongnyangi/result/','/checkout/','/yeongnyangi/'],'Leaving checkout must not return to the unpaid result');return;
      }
      if(scenario==='double-click')f.state.doubleClicks=true;
      if(scenario==='tampered-url'){
       const target=new URL(base+checkoutPath(f.row));target.searchParams.set('amountKRW','1');target.searchParams.set('amount','1');target.searchParams.set('returnTo','//outside.example.invalid/');f.checkoutUrl=target.href;
      }
      if(scenario.startsWith('inline-'))f.state.sdkMode=scenario==='inline-payment'?'inline':scenario==='inline-cancel'?'cancel':'failure';
      await openCheckout(f,base,scenario==='no-redirect-poll'?'KAKAOPAY':'CARD');
      if(scenario==='generation-failure'){f.state.generate503=1;f.state.generationBoundary=1;}
      if(scenario==='generation-interrupted'){f.state.holdGeneration=true;f.state.generationBoundary=1;}
      // The refund lands once the server confirms the payment. Marking the row refunded before the PG return lets
      // the return document read a paid row and leave for the result before the shared confirmation even runs.
      if(scenario==='refund')f.state.refundOnConfirm=true;
      if(scenario==='foreign-order'){
       const foreignId='fixture-pg-foreign-owner';
       await redirectBack(f,{noStorage:true,approved:false,paymentId:foreignId});
       await waitFixture(()=>f.state.http.some(r=>r.path===`/api/payments/orders/${foreignId}/resume`&&r.status===404));
       await f.page.getByRole('button',{name:checkoutPayName}).waitFor();
       assert.equal(new URL(f.page.url()).pathname,'/checkout/');assert.equal(new URL(f.page.url()).searchParams.get('requestId'),f.row.id);
       assert.equal(f.row.paid,false);assert.equal(f.state.generates,0);assert.equal(f.state.sdk.length,1);assert.equal(f.state.orders.size,1);return;
      }
      const activateFailure=scenario==='activate-503'?f.page.waitForResponse(r=>new URL(r.url()).pathname===`/api/yeongnyangi/requests/${f.row.id}/activate`&&r.status()===503):null;
      if(activateFailure)f.state.activate503=1;
      if(scenario==='concurrent-pending-tabs'){
       f.state.duplicateAttempt=true;f.state.expectedSdk=2;
       const second=await f.context.newPage();await openCheckout({...f,page:second},base);
       if(await second.locator('[data-flow-v2-sheet]').isVisible())await second.locator('[data-flow-v2-pay]').waitFor();
       else await second.getByRole('button',{name:checkoutPayName}).waitFor();
       await second.getByRole('status').filter({hasText:/동일|결제|확인/}).waitFor();assert.equal(f.state.orders.size,1);
       assert.equal(new Set(f.state.sdk.map(call=>call.paymentId)).size,1);assert.equal(f.row.paid,false);
       await second.close();
      }
      if(scenario==='inline-cancel'||scenario==='inline-failure'){
       const sheet=f.page.locator('[data-flow-v2-sheet]');
       const inline=await sheet.isVisible();
       if(inline){
        const stage=scenario==='inline-cancel'?'cancelled':'declined';
        await sheet.locator(`[role="status"][data-payment-stage="${stage}"]`).waitFor();
       }else await f.page.getByRole('button',{name:'닫기',exact:true}).click();
       await f.page.getByRole('status').filter({hasText:scenario==='inline-cancel'?/QA 취소|결제를 취소했어요/:/QA PG 실패/}).waitFor();
       const retry=inline?sheet.locator('[data-flow-v2-pay]'):f.page.getByRole('button',{name:checkoutPayName});
       assert.equal(await retry.isEnabled(),true);
       await waitFixture(()=>f.state.sdk.length===1);
       assert.equal(f.state.confirm,0);assert.equal(f.row.paid,false);assert.equal(f.state.generates,0);return;
      }
      if(scenario==='no-redirect-poll'){
       // Wait for the actual first pending poll before approval; no timers are shortened.
       await f.page.waitForResponse(r=>/\/api\/payments\/orders\/[^/]+$/.test(new URL(r.url()).pathname));
       assert.equal(f.state.confirm,0);assert.equal(f.row.paid,false);f.state.approved=true;
      }else if(scenario==='pg-cancel-return'||scenario==='pg-failed-return'){
       f.page.on('dialog',d=>d.dismiss());
       await redirectBack(f,{approved:false,code:scenario==='pg-cancel-return'?'PAYMENT_CANCELLED':'FAILURE_TYPE_PG_PROVIDER'});
       await f.page.getByRole('button',{name:checkoutPayName}).waitFor();
       assert.equal(f.state.confirm,0);assert.equal(f.row.paid,false);assert.equal(f.state.generates,0);
       // PG 를 다녀온 뒤에는 직전 문서가 PG(또는 빈 값)라 뒤로가기 대신 영냥이 방으로 간다 — 미결제 결과 화면을 거치지 않는다.
       await f.page.locator('a').filter({hasText:/← 영냥이 방|영냥이로 돌아가기/}).click();await f.page.waitForURL(url=>url.pathname==='/yeongnyangi/');
       assert.deepEqual(f.state.visited.filter(path=>path.startsWith('/yeongnyangi/result')),[],'Unpaid result must not be visited');return;
      }else if(scenario!=='inline-payment'){
       if(scenario==='handler-delay')f.state.handlerDelay=1500;
       if(scenario==='idle-return')f.state.delayIdle=true;
       if(scenario==='pending-webhook')f.state.pending=true;
       if(scenario==='expired-login'){f.state.auth=false;f.state.loginAssetDelay=750;}
       await redirectBack(f,{noStorage:scenario==='handler-delay'||scenario==='idle-return'});
      }
      if(scenario==='expired-login')await resumeAfterLogin(f,base);
      if(scenario==='pending-webhook'){
       await waitFixture(()=>f.state.confirm>0);
       assert.equal(new URL(f.page.url()).pathname,'/checkout/');assert.equal(f.row.paid,false);assert.equal(f.state.generates,0);
       f.state.pending=false;await f.page.reload({waitUntil:'domcontentloaded'});
      }
      if(activateFailure){
       await f.page.waitForURL('**/yeongnyangi/result/**',{waitUntil:'domcontentloaded'});await activateFailure;
       await waitFixture(()=>f.state.activates>=2);
       assert.equal(f.state.sdk.length,1);assert.equal(f.state.orders.size,1);assert.ok(f.state.confirm>0);
      }
      await waitResult(f);
      if(scenario==='handler-delay')assert.ok(f.state.assetDelays>0);
      if(scenario==='read-503'){
       assert.equal(f.row.paid,true);f.state.read503=100;
       const failed=f.page.waitForResponse(r=>new URL(r.url()).pathname===`/api/yeongnyangi/requests/${f.row.id}`&&r.status()===503);
       // If reload throws first, closing the context rejects this waiter; keep that from crashing Node before the real error is reported.
       failed.catch(()=>{});
       await f.page.reload({waitUntil:'domcontentloaded'});await failed;await f.page.locator('p[role="alert"]').waitFor();
       assert.equal(f.state.sdk.length,1);assert.equal(f.state.orders.size,1);
       await f.page.waitForLoadState('load');
       const restored=f.page.waitForResponse(r=>new URL(r.url()).pathname===`/api/yeongnyangi/requests/${f.row.id}`&&r.status()===200);
       restored.catch(()=>{});
       f.state.read503=0;await restored;await f.page.getByText('네 이야기를 모두 펼쳐두었어. 천천히 읽어봐.').waitFor();
      }
      if(scenario==='generation-failure'){
       // The server's retry grant, not the error code alone, enables manual recovery.
       await f.page.getByText('자동 복구가 멈췄어요.',{exact:false}).waitFor();
       assert.equal(f.row.paid,true);assert.equal(f.state.sdk.length,1);assert.equal(f.row.chapters.length,1);
       assert.equal(await f.page.locator('a[href*="/checkout/"]').count(),0);
      }
      if(scenario==='generation-interrupted'){
       await waitFixture(()=>f.row.state==='GENERATING');assert.equal(f.row.chapters.length,1);
       // The old library URL replaces itself with /records/ after load; finish that move first,
       // or WebKit interrupts the next goto with the late redirect.
       await f.page.goto(base+'/yeongnyangi/library/');await f.page.waitForURL(url=>url.pathname==='/records/');
       // WebKit can cancel the records page's Korean dictionary fetch if we navigate
       // at load. Finish its pending reads before returning to the interrupted result.
       if(engine.name()==='webkit'){
        await f.page.locator('[data-cd-copy="records.emptyState"]').waitFor();
        await f.page.waitForLoadState('networkidle');
       }
       f.state.holdGeneration=false;f.row.state='PAID';
       await f.page.goto(base+resultPath(f.row.id));await f.page.getByRole('heading',{name:`${f.row.product.name} · ${f.row.product.fishName}`,exact:true}).waitFor();
      }
      if(scenario==='activate-503')assert.ok(f.state.activates>=2,'Activation failure must recover without another payment');
      if(scenario==='refund'){
       await f.page.getByText('환불된 상담이에요. 결제 내역에서 처리 상태를 확인해 주세요.').waitFor();
       assert.equal(await f.page.getByRole('button',{name:/상담 시작하기|상담 이어가기/}).count(),0);assert.equal(f.state.generates,0);return;
      }
      if(scenario==='reload-checkout'){
       const checkoutUrl=base+checkoutPath(f.row);
       // A paid checkout redirects immediately. WebKit can interrupt goto with that exact result navigation.
       // Still exercise the checkout URL and verify order, rendered result, and no second payment below.
       try{await f.page.goto(checkoutUrl,{waitUntil:'commit'});}
       catch(error){
        const interrupted=String(error?.message).match(/Navigation to "([^"]+)" is interrupted by another navigation to "([^"]+)"/);
        if(engine.name()!=='webkit'||interrupted?.[1]!==checkoutUrl)throw error;
        const destination=new URL(interrupted[2]);
        if(destination.origin!==base||destination.pathname!=='/yeongnyangi/result/'||destination.searchParams.get('id')!==f.row.id)throw error;
       }
       await waitResult(f);assert.equal(f.state.sdk.length,1);
      }
      if(scenario==='back-forward'){
       await f.page.goBack();await waitResult(f);assert.equal(f.state.sdk.length,1);
      }
      if(scenario==='concurrent-tabs'){
       const second=await f.context.newPage();await second.goto(base+checkoutPath(f.row));await second.waitForURL('**/yeongnyangi/result/**');
       assert.equal(f.state.orders.size,1);assert.equal(f.state.sdk.length,1);await second.close();
      }
      await complete(f,{resume:scenario==='generation-failure'});
      if(scenario==='expired-login'){
       assert.equal(f.state.http.filter(h=>h.path==='/api/auth/login'&&h.method==='POST').length,1);
       assert.equal(f.state.http.filter(h=>h.path==='/api/billing/confirm'&&h.status===200).length,1);
       assert.equal(f.state.monthlyDeductions,0);assert.deepEqual(f.state.monthlyRequests,[]);
       assert.equal(f.row.paid,true);assert.equal(f.row.state,'COMPLETED');
       assert.equal(new URL(f.page.url()).searchParams.get('id'),f.row.id);
      }
      if(['double-click','concurrent-tabs','concurrent-pending-tabs'].includes(scenario)){
       assert.equal(f.state.generates,f.row.manifest.length,'Duplicate payment entry must not duplicate chapter generation');
      }
     });
    }
   }finally{await browser.close();}
  }
  assert.ok(report.cases.length>0,'Filter must select at least one scenario');report.status='PASS';
 }catch(error){report.status='FAIL';throw error;}
 finally{await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');}
 console.log(JSON.stringify({status:report.status,cases:report.cases.length,products:report.products,realPgCalls:0,realLlmCalls:0,productionDbWrites:0}));
}
