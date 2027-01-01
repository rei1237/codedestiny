import {jest} from '@jest/globals';
import {createHttpError} from '../../worker/lib/http.js';

const userId='507f1f77bcf86cd799439011', id='b'.repeat(64);
const auth=jest.fn(),security=jest.fn(),prepare=jest.fn(),activate=jest.fn(),retry=jest.fn(),read=jest.fn(),resume=jest.fn(),usage=jest.fn();
const draw=jest.fn(),conversation=jest.fn(),openQuestions=jest.fn(()=>[]);
const find=jest.fn(),lean=jest.fn();
const query={select:()=>query,sort:()=>query,limit:()=>query,lean};
jest.unstable_mockModule('../../worker/lib/auth.js',()=>({requireUserFromRequest:auth,getOptionalUserFromRequest:jest.fn()}));
jest.unstable_mockModule('../../worker/lib/db.js',()=>({connectDb:async()=>{},mongoose:{},withMongoRetry:async(_env,fn)=>fn()}));
jest.unstable_mockModule('../../worker/lib/models.js',()=>({FortuneChatSession:{}}));
jest.unstable_mockModule('../../worker/lib/fusion-fortune.js',()=>({buildFusionFortuneStatus:jest.fn(),createMongoFusionFortuneStore:jest.fn(),isFusionFortuneApiEnabled:()=>false}));
jest.unstable_mockModule('../../worker/lib/security/index.js',()=>({enforceSensitiveEndpointSecurity:security}));
jest.unstable_mockModule('../../worker/lib/guardian-fortune-usage.js',()=>({buildGuardianFortuneUsageStatus:usage,createMongoGuardianFortuneStore:()=>({}),buildGuardianFortuneGuestCookie:jest.fn(),createGuardianFortuneGuestId:jest.fn(),
  hashGuardianFortuneGuestId:jest.fn(),mergeGuardianFortuneAnonymousUsage:jest.fn(),GUARDIAN_FORTUNE_ACCOUNT_FREE_LIMIT:1,GUARDIAN_FORTUNE_PAID_FEATURE_KEY:"fortune-chat-consultation"}));
jest.unstable_mockModule('../../worker/yeongnyangi/delivery.js',()=>({readAndContinueFortune:resume}));
jest.unstable_mockModule('../../worker/yeongnyangi/retry.js',()=>({retryFortune:retry}));
jest.unstable_mockModule('../../worker/yeongnyangi/per-use-access.js',()=>({CHAT_ACCESS_CHOICES:['pass','checkout','honey']}));
jest.unstable_mockModule('../../worker/yeongnyangi/repository.js',()=>({readRequest:read,ownerId:value=>value,YeongnyangiRequest:{find}}));
jest.unstable_mockModule('../../worker/yeongnyangi/service.ts',()=>({prepareFortune:prepare,activateFortune:activate,drawTarotSpread:draw,presentFortune:row=>({id:row._id,state:row.state})}));
jest.unstable_mockModule('../../worker/yeongnyangi/payments/catalog.ts',()=>({chatQuestionProducts:()=>[],yeoniQuestionProducts:openQuestions}));
jest.unstable_mockModule('../../worker/yeongnyangi/question-followup.ts',()=>({questionConversation:conversation}));
jest.unstable_mockModule('../../worker/yeongnyangi/fortune/ask/question-policy.ts',()=>({QUESTION_POLICY_VERSION:'question-consultation-20261007',FOLLOWUP_LIMITS:{},questionScopes:{}}));
jest.unstable_mockModule('../../worker/yeongnyangi/fortune/ask/one-question.ts',()=>({ONE_QUESTION_PLANS:{core:{name:'핵심 상담',followups:0},flow:{name:'흐름 상담',followups:1},deep:{name:'심층 상담',followups:2}}}));
const decision={version:'question-consultation-20261007'};
let handleFortuneChatRoutes;
beforeAll(async()=>{({handleFortuneChatRoutes}=await import('../../worker/routes/fortune-chat.js'));});

const on={ENABLE_FORTUNE_CHAT_CONSULTATIONS:'true'};
const chatRow={_id:id,persona:'yeoni',featureKey:'fortune-chat-consultation',state:'CREATED'};
const request=(path,method='GET',body)=>new Request('https://code-destiny.com/api/fortune-chat/consultations'+path,{
  method,headers:method==='GET'?{}:{'Content-Type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{}),
});
beforeEach(()=>{
  jest.clearAllMocks();auth.mockResolvedValue({userId});security.mockResolvedValue({ok:true});
  for(const fn of [prepare,activate,retry,read,resume,draw,conversation])fn.mockResolvedValue(chatRow);
  usage.mockResolvedValue({dailyFreeRemaining:1});find.mockReturnValue(query);lean.mockResolvedValue([]);
});

test.each([['','POST'],[`/${id}/activate`,'POST']])('flag off hides %s %s without creating or charging',async(path,method)=>{
  expect((await handleFortuneChatRoutes(request(path,method,{persona:'yeoni',access:'pass'}),{})).status).toBe(404);
  expect(prepare).not.toHaveBeenCalled();expect(activate).not.toHaveBeenCalled();
});
test('flag off still reads and continues a consultation already started',async()=>{
  const response=await handleFortuneChatRoutes(request(`/${id}`),{});
  expect(response.status).toBe(200);expect(resume).toHaveBeenCalledWith({},userId,id);
  expect((await handleFortuneChatRoutes(request(`/${id}/generate`,'POST',{}),{})).status).toBe(202);
});
test('reading one consultation reports how it was opened',async()=>{
  for(const [perUseSource,expected] of [['honey','honey'],['payment','payment'],[undefined,'']]){
    resume.mockResolvedValueOnce({...chatRow,perUseSource});
    expect((await (await handleFortuneChatRoutes(request(`/${id}`),on)).json()).consultation.perUseSource).toBe(expected);
  }
});
test('create passes the persona as a server option and reports no new free use for unpaid rows',async()=>{
  const response=await handleFortuneChatRoutes(request('','POST',{persona:'neo',question:'이직해도 될까요?',fishId:'salmon',questionDecision:decision}),on);
  expect(response.status).toBe(201);
  expect(prepare).toHaveBeenCalledWith(on,userId,expect.objectContaining({question:'이직해도 될까요?'}),{persona:'neo',loadLifeHistory:expect.any(Function)});
  expect((await response.json()).consultation).toMatchObject({paidFeatureKey:'fortune-chat-consultation',paymentRequestId:`fc-${id}`,freeTrialAvailable:false});
  expect((await handleFortuneChatRoutes(request('','POST',{persona:'yeongnyangi'}),on)).status).toBe(400);
});
test('the catalog lists only the open one-question plans with their own follow-up counts',async()=>{
  expect((await (await handleFortuneChatRoutes(request('/catalog'),on)).json()).oneQuestion).toEqual([]);
  openQuestions.mockReturnValueOnce([{id:'yeoniq_saju_flow',domain:'saju',questionPlan:'flow',cdFeatureKey:'fortune-chat-one-question-flow',priceKRW:5000,chapterCount:4,fishId:'mackerel'}]);
  expect((await (await handleFortuneChatRoutes(request('/catalog'),on)).json()).oneQuestion).toEqual([
    {id:'yeoniq_saju_flow',domain:'saju',plan:'flow',name:'흐름 상담',featureKey:'fortune-chat-one-question-flow',priceKRW:5000,chapters:4,followups:1}]);
});
test('a one-question order needs the current question decision and reports a closed sale in its own words',async()=>{
  const body={persona:'yeoni',domain:'saju',questionPlan:'core',question:'이직해도 될까요?'};
  const missing=await handleFortuneChatRoutes(request('','POST',body),on);
  expect(missing.status).toBe(400);expect((await missing.json()).code).toBe('QUESTION_SCOPE_REQUIRED');expect(prepare).not.toHaveBeenCalled();
  await handleFortuneChatRoutes(request('','POST',{...body,questionDecision:decision}),on);
  expect(prepare).toHaveBeenCalledWith(on,userId,expect.objectContaining({questionPlan:'core'}),{persona:'yeoni',loadLifeHistory:expect.any(Function)});
  prepare.mockRejectedValueOnce(Object.assign(new Error('PRODUCT_SALE_DISABLED'),{code:'PRODUCT_SALE_DISABLED',status:409}));
  const closed=await handleFortuneChatRoutes(request('','POST',{...body,questionDecision:decision}),on);
  expect(closed.status).toBe(409);
  expect(await closed.json()).toMatchObject({code:'PRODUCT_SALE_DISABLED',message:expect.stringContaining('새 한 질문 상담을 받지 않아요')});
});
test.each([['pass','pass'],['free_trial',''],['checkout','checkout'],['honey','honey'],['family',''],[undefined,'']])('activate forwards access %p as %p',async(access,expected)=>{
  await handleFortuneChatRoutes(request(`/${id}/activate`,'POST',{access}),on);
  expect(activate).toHaveBeenCalledWith(on,userId,id,{access:expected});
});
test('payment required keeps the order id for the payment window',async()=>{
  activate.mockRejectedValue(createHttpError(402,'PAYMENT_REQUIRED',{code:'PAYMENT_REQUIRED',paidFeatureKey:'fortune-chat-consultation',paymentRequestId:`fc-${id}`}));
  const response=await handleFortuneChatRoutes(request(`/${id}/activate`,'POST',{}),on);
  expect(response.status).toBe(402);
  expect(await response.json()).toMatchObject({code:'PAYMENT_REQUIRED',paymentRequestId:`fc-${id}`});
});
test('a Yeongnyangi request is never served, activated or continued here',async()=>{
  read.mockResolvedValue({_id:id,featureKey:'yeongnyangi-saju-mackerel',state:'CREATED'});
  expect((await handleFortuneChatRoutes(request(`/${id}`),on)).status).toBe(404);
  expect((await handleFortuneChatRoutes(request(`/${id}/activate`,'POST',{access:'pass'}),on)).status).toBe(404);
  expect((await handleFortuneChatRoutes(request(`/${id}/generate`,'POST',{}),on)).status).toBe(404);
  expect(resume).not.toHaveBeenCalled();expect(activate).not.toHaveBeenCalled();expect(retry).not.toHaveBeenCalled();
});
test('history is per persona and limited to fortune-chat consultations',async()=>{
  expect((await handleFortuneChatRoutes(request(''),on)).status).toBe(400);
  const listed=await handleFortuneChatRoutes(request('?persona=neo'),on);
  expect(listed.status).toBe(200);expect(await listed.json()).toMatchObject({enabled:true,consultations:[]});
  expect(await (await handleFortuneChatRoutes(request('?persona=yeoni'),{})).json()).toMatchObject({enabled:false});
  expect(find).toHaveBeenCalledWith({userId,persona:'neo',featureKey:{$in:expect.arrayContaining(['fortune-chat-consultation','fortune-chat-question-tuna'])}});
});
test('guests read only the flag: status needs no login and touches no consultation',async()=>{
  auth.mockRejectedValue(createHttpError(401,'AUTH_REQUIRED',{code:'AUTH_REQUIRED'}));
  const on_=await handleFortuneChatRoutes(request('/status'),on);
  expect(on_.status).toBe(200);expect(on_.headers.get('Cache-Control')).toMatch(/no-store/);expect(await on_.json()).toEqual({ok:true,enabled:true});
  expect(await (await handleFortuneChatRoutes(request('/status'),{})).json()).toEqual({ok:true,enabled:false});
  expect((await handleFortuneChatRoutes(request('/status','POST',{}),on)).status).toBe(404);
  expect(auth).not.toHaveBeenCalled();expect(find).not.toHaveBeenCalled();expect(prepare).not.toHaveBeenCalled();
  expect((await handleFortuneChatRoutes(request('?persona=yeoni'),on)).status).toBe(401);
});

test('new requests require current scope before preparing any consultation',async()=>{
 for(const questionDecision of [undefined,{version:'old'}]){
  const response=await handleFortuneChatRoutes(request('','POST',{persona:'yeoni',fishId:'salmon',questionDecision}),on);
  expect(response.status).toBe(400);expect((await response.json()).code).toBe('QUESTION_SCOPE_REQUIRED');
 }
 expect(prepare).not.toHaveBeenCalled();
});
test.each(['draw','conversation'])('question action %s verifies chat identity before execution',async action=>{
 read.mockResolvedValue({...chatRow,featureKey:'fortune-chat-question-salmon'});
 expect((await handleFortuneChatRoutes(request('/'+id+'/'+action,'POST',{}),on)).status).toBe(200);
 const operation=action==='draw'?draw:conversation;expect(operation).toHaveBeenCalledWith(on,userId,id,{},...(action==='draw'?[]:[expect.any(Function)]));
 operation.mockClear();read.mockResolvedValue({...chatRow,featureKey:'yeongnyangi-saju-salmon'});
 expect((await handleFortuneChatRoutes(request('/'+id+'/'+action,'POST',{}),on)).status).toBe(404);
 expect(operation).not.toHaveBeenCalled();
});
test('conversation continuation stays in the owned consultation and never opens a new purchase',async()=>{
 read.mockResolvedValue({...chatRow,featureKey:'fortune-chat-question-salmon'});
 const continuationId='44444444-4444-4444-8444-444444444444';
 const response=await handleFortuneChatRoutes(request('/'+id+'/conversation/continue','POST',{id:continuationId}),on);
 expect(response.status).toBe(200);
 expect(conversation).toHaveBeenCalledWith(on,userId,id,{id:continuationId,action:'continue'},expect.any(Function));
 expect(prepare).not.toHaveBeenCalled();expect(activate).not.toHaveBeenCalled();
});
