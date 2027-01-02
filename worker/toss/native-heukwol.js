import {ProfileCard} from '../lib/models.js';
import {HEUKWOL_SALE} from '../../lib/toss-fixed-native-sales.mjs';
import {getBillingFeaturePricing} from '../lib/billing-feature-registry.js';
import {buildHeukwolAnalysis,heukwolProfileBirth} from '../lib/heukwol-analysis.js';
import {HEUKWOL_FEATURE_KEY,HEUKWOL_CHAPTERS,HEUKWOL_MIN_CHARS,HEUKWOL_DELIVERY_PLAN_VERSION,HEUKWOL_TRANSIENT_ATTEMPTS,heukwolDeliveryV2Enabled,generateHeukwolChapter,isHeukwolTransientError,
  HEUKWOL_V3_CHAPTERS,HEUKWOL_DELIVERY_PLAN_VERSION_V3,HEUKWOL_V4_CHAPTERS,HEUKWOL_DELIVERY_PLAN_VERSION_V4,HEUKWOL_NEW_SESSION_PLAN_VERSION,
  heukwolReportV3Enabled,generateHeukwolChapterV3,classifyHeukwolQuestionDomain} from '../lib/heukwol-report.js';
import {buildHeukwolV3Analysis} from '../lib/heukwol-v3-analysis.js';
import {withMongoRetry} from '../lib/db.js';
import {TossNativeConsultation,TossIdentity} from './models.js';
import {nativeOwnerFilter,prepareNativeConsultation,verifiedIntent} from './native-tea.js';
import {TossError} from './policy.js';
import {hash,unseal} from './crypto.js';
import {retryRefundAt,RECOVERY_WINDOW_MS} from '../lib/paid-delivery-stuck.js';

const owner=auth=>nativeOwnerFilter(auth,'heukwol');
// 2027-01-02: 웹과 같은 판을 쓴다. 새 주문은 웹 새 세션과 같은 판(4판)에 핀하고, 진행 중인 옛 주문은 핀한 판으로 끝난다.
const planOf=input=>Number(input?.planVersion)||1;
const isV4=input=>planOf(input)===HEUKWOL_DELIVERY_PLAN_VERSION_V4;
const isV3=input=>planOf(input)===HEUKWOL_DELIVERY_PLAN_VERSION_V3||isV4(input);
const chaptersFor=input=>isV4(input)?HEUKWOL_V4_CHAPTERS:isV3(input)?HEUKWOL_V3_CHAPTERS:HEUKWOL_CHAPTERS;
// 3판 이상 장은 장면(scene)과 네오 작전(strategyPlan)까지 있어야 완성이다(웹 chapterComplete 와 같은 판정).
const chapterComplete=(c,input)=>Boolean(c)&&['warning','interpretation','strategy'].every(field=>typeof c[field]==='string'&&c[field].trim())
  &&(!isV3(input)||(typeof c.scene==='string'&&c.scene.trim()&&Boolean(c.strategyPlan)&&typeof c.strategyPlan==='object'));
export async function prepareHeukwol(env,auth,body,orderId){
  const requestId=String(body?.requestId||''),profileId=String(body?.profileId||''),year=Number(body?.year),question=String(body?.question||'').trim();
  if(!/^[A-Za-z0-9:_-]{8,120}$/.test(requestId)||!profileId||!Number.isInteger(year)||question.length<12||question.length>3000)throw new TossError('INVALID_INPUT',400);
  const input={requestId,profileId,year,question},inputHash=await hash(JSON.stringify(input));
  const previous=await TossNativeConsultation.findOne({...owner(auth),requestId}).lean();
  // Toss sells heukwol at its own console price, not the web price.
  const pricing={...getBillingFeaturePricing({featureKey:HEUKWOL_FEATURE_KEY}).pricing,amountKRW:HEUKWOL_SALE?.approvedPriceKRW};
  const contract={requestId,inputHash,resultId:requestId,featureKey:HEUKWOL_FEATURE_KEY,pricing};
  if(previous)return prepareNativeConsultation(env,auth,input,orderId,contract,'heukwol');
  const card=await ProfileCard.findOne({userId:auth.ownerId,profileId}).lean();
  if(!card)throw new TossError('PROFILE_REQUIRED',400);
  const v2=heukwolDeliveryV2Enabled(env),v3=v2&&heukwolReportV3Enabled(env);
  let analysis;
  try{
    const birth=heukwolProfileBirth(card);
    analysis=v3?buildHeukwolV3Analysis(birth,year,undefined,{env,temperament:HEUKWOL_NEW_SESSION_PLAN_VERSION===HEUKWOL_DELIVERY_PLAN_VERSION_V4})
      :buildHeukwolAnalysis(birth,year,undefined,{env});
  }catch(e){throw new TossError(e.message==='HEUKWOL_BIRTH_TIME_REQUIRED'?'BIRTH_TIME_REQUIRED':'INVALID_INPUT',400);}
  const planVersion=v3?HEUKWOL_NEW_SESSION_PLAN_VERSION:v2?HEUKWOL_DELIVERY_PLAN_VERSION:1;
  return prepareNativeConsultation(env,auth,{...input,analysis,planVersion,...(v3?{questionDomain:classifyHeukwolQuestionDomain(question)}:{})},orderId,contract,'heukwol');
}
function orderedCheckpoints(chapters,input){
  return chaptersFor(input).map(({key})=>chapters.find(c=>c?.key===key&&chapterComplete(c,input))).filter(Boolean);
}
export function heukwolView(row){
  const progress=row.savedResult||{},chapters=progress.completedAt?(progress.chapters||[]):orderedCheckpoints(progress.chapters||[],row.input);
  const report=progress.completedAt?{reportId:row._id,title:row.input.year+' 흑월의 경고',year:row.input.year,question:row.input.question,
    analysis:row.input.analysis,totalChars:chapters.reduce((sum,c)=>sum+c.totalChars,0),chapters,generatedAt:progress.completedAt,
    ...(isV3(row.input)?{deliveryPlanVersion:planOf(row.input),questionDomain:row.input.questionDomain||'general'}:{})}:null;
  const status=report?'completed':progress.failed?'failed':'generating';
  return {ok:true,id:row._id,year:row.input.year,status,
    completedChapters:chapters.length,totalChapters:chaptersFor(row.input).length,...(report?{report}:{}),
    // 3판 이상은 생성 중에도 저장된 장을 차례대로 돌려줘 화면이 도착한 장부터 보여 준다(웹 visible 과 같다).
    ...(status==='generating'&&isV3(row.input)?{partialChapters:chapters}:{}),
    ...(progress.failed&&progress.failedAt&&Date.parse(progress.retryUntil)>Date.now()?{retryGeneration:progress.failedAt}:{})};
}
// Only an explicit owner action reopens a terminal wave. A replay of the same action
// cannot reset a later failure or discard work written by a concurrent reader.
export async function retryHeukwolGeneration(env,auth,id,failure){
  const filter={...owner(auth),_id:id};
  const row=await verifiedIntent(env,auth,await TossNativeConsultation.findOne(filter).lean());
  const current=heukwolView(row);
  if(!current.retryGeneration||failure!==current.retryGeneration)return current;
  const savedResult={...row.savedResult,failed:false,failedAt:null,rounds:{},attempts:0,transient:0};
  const reopened=await TossNativeConsultation.findOneAndUpdate({...filter,status:'paid',generationStartedAt:null,savedResult:row.savedResult},
    {$set:{savedResult}},{new:true}).lean();
  const verified=await verifiedIntent(env,auth,reopened||await TossNativeConsultation.findOne(filter).lean());
  return heukwolView(verified);
}
export async function heukwolLibraryItem(env,auth,purchase){
  if(!purchase.requestId)return {state:'UNASSIGNED',href:'/heukwol/?consult=1&orderId='+encodeURIComponent(purchase._id)};
  const row=await TossNativeConsultation.findOne({...owner(auth),_id:purchase.requestId,orderId:purchase._id}).lean();
  await verifiedIntent(env,auth,row);
  const state=heukwolView(row).status;
  return {state:state==='completed'?'COMPLETED':state==='failed'?'GENERATION_FAILED':'PENDING',resultId:row._id,
    href:'/heukwol/?result='+encodeURIComponent(row._id),question:row.input.question};
}
// One bounded wave. A generation lease fences stale responses after timeout or refund.
export async function heukwolWave(env,auth,id,advance){
  const filter={...owner(auth),_id:id};
  const row=await TossNativeConsultation.findOne(filter).lean();
  await verifiedIntent(env,auth,row);
  const current=heukwolView(row);
  if(!advance||current.status!=='generating')return current;
  const started=new Date(),older=new Date(+started-180000);
  const locked=await TossNativeConsultation.findOneAndUpdate({...filter,status:'paid',savedResult:row.savedResult??null,
    $or:[{generationStartedAt:null},{generationStartedAt:{$lt:older}}]},{$set:{generationStartedAt:started}},{new:true}).lean();
  if(!locked)return current;
  // S16(2026-11-19): 2판도 장을 건너뛰지 않는다. 라운드(3번 시도)를 다 쓴 장은 다음 라운드에 다시 쓰고,
  // 라운드 3번을 넘기면 본문 없이 실패(GENERATION_FAILED)로 닫는다. 27장이 다 채워졌을 때만 완료로 전달한다.
  // 옛 진행 중 행의 skipped 장은 다시 대기 장으로 돌아간다. 이미 completedAt 이 있는 저장본은 heukwolView 가 그대로 연다.
  const input=locked.input,progress=locked.savedResult||{},chapters=orderedCheckpoints(progress.chapters||[],input),rounds={...(progress.rounds||{})};
  const next=chaptersFor(input).find(c=>!chapters.some(done=>done.key===c.key));
  const v2=planOf(input)>=HEUKWOL_DELIVERY_PLAN_VERSION;
  let attempts=progress.attempts||0,transient=Number(progress.transient||0),failed=false,lastIssue='';
  try{
    const options={relaxed:attempts>=1,finalAttempt:attempts>=2,repairIssue:progress.lastIssue||''};
    // 3판 이상: 질문 원문은 생성기 안에서 정해진 장 프롬프트에만 들어간다(웹 advanceHeukwol 과 같은 호출).
    if(next)chapters.push(isV3(input)
      ?await generateHeukwolChapterV3(env,input.analysis,next,input.question,chapters,undefined,{...options,questionDomain:input.questionDomain||'',
        ...(isV4(input)?{deliveryPlanVersion:HEUKWOL_DELIVERY_PLAN_VERSION_V4}:{})})
      :await generateHeukwolChapter(env,input.analysis,next,input.question,chapters,undefined,{...options,deliveryPlanVersion:input.planVersion}));
    attempts=0;transient=0;
  }catch(e){
    lastIssue=String(e.heukwolIssue||'').slice(0,120);
    // R6b: 공급자·일시 오류(응답 없음·타임아웃·JSON 파싱 실패)는 품질 시도를 깎지 않고 별도 상한 안에서 다시 시도한다.
    // 상한을 넘긴 일시 오류는 품질 시도로 센다(fail-closed, 무한 반복 없음).
    if(isHeukwolTransientError(e)&&transient<HEUKWOL_TRANSIENT_ATTEMPTS)transient++;
    else attempts++;
    if(attempts>=3){
      if(v2&&next){rounds[next.key]=(rounds[next.key]||0)+1;if(rounds[next.key]>=3)failed=true;else attempts=0;}
      else failed=true;
    }
  }
  // Reopening keeps the original delivery window. Older, ongoing orders use their
  // original intent timestamp when no first-wave checkpoint exists.
  const retryUntil=progress.retryUntil||retryRefundAt({createdAt:row.savedResult&&row.createdAt||started}).toISOString();
  const savedResult={chapters:orderedCheckpoints(chapters,input),rounds,attempts,transient,lastIssue,failed,retryUntil};
  if(failed&&next)savedResult.failedAt=new Date().toISOString();
  if(!failed&&savedResult.chapters.length===chaptersFor(input).length){
    const totalChars=chapters.reduce((sum,c)=>sum+c.totalChars,0);
    if(!v2&&totalChars<HEUKWOL_MIN_CHARS)savedResult.failed=true;
    else savedResult.completedAt=new Date().toISOString();
  }
  await verifiedIntent(env,auth,locked);
  const latest=await TossNativeConsultation.findOneAndUpdate({...filter,status:'paid',generationStartedAt:started},
    {$set:{savedResult,generationStartedAt:null}},{new:true}).lean();
  const verified=await verifiedIntent(env,auth,latest||await TossNativeConsultation.findOne(filter).lean());
  return heukwolView(verified);
}

// 2027-01-02: 토스 흑월은 앱이 화면을 열어 둘 때만 장이 쓰였다. 결제 뒤 앱을 닫으면 멈췄다.
// 복구 크론(10분)이 결제된 미완료 행 1건을 골라 앱과 같은 heukwolWave 를 서버에서 돌린다.
// 같은 생성 임대(generationStartedAt)를 써서 앱과 동시에 같은 장을 쓰지 않는다.
const SERVER_WAVE_MS=65000,SERVER_WAVES_PER_TICK=3,SERVER_RETRY_MS=600000;
export const nativeHeukwolRecoveryFilter=now=>({nativeService:'heukwol',status:'paid',
  createdAt:{$gt:new Date(now-RECOVERY_WINDOW_MS),$lt:new Date(now-120000)},
  'savedResult.completedAt':null,'savedResult.failed':{$ne:true},
  $and:[{$or:[{generationStartedAt:null},{generationStartedAt:{$lt:new Date(now-180000)}}]},
    {$or:[{recoveryNextAt:null},{recoveryNextAt:{$lte:new Date(now)}}]}]});
async function recoveryAuth(env,row){
  const identity=await TossIdentity.findOne({_id:row.identityId,ownerId:row.ownerId,active:true}).lean();
  if(!identity)return null;
  return {...identity,userId:String(identity.ownerId),environment:row.environment,userKey:await unseal(env,identity.encryptedKey,identity._id)};
}
export async function advanceNativeHeukwolOrders(env,{now=Date.now(),deadline=now+240000}={}){
  if(env.TOSS_RELEASE_READY!=='true'||Date.now()+SERVER_WAVE_MS>deadline)return [];
  const [row]=await withMongoRetry(env,()=>TossNativeConsultation.find(nativeHeukwolRecoveryFilter(now)).sort({recoveryNextAt:1,createdAt:1}).limit(1).lean());
  if(!row)return [];
  // 먼저 다음 차례를 미뤄 두어 실패한 행이 크론을 독차지하지 않게 한다.
  await withMongoRetry(env,()=>TossNativeConsultation.updateOne({_id:row._id,status:'paid'},{$set:{recoveryNextAt:new Date(now+SERVER_RETRY_MS)}}),{retries:0});
  const auth=await recoveryAuth(env,row);
  if(!auth)return [{service:'toss-heukwol',code:'TOSS_IDENTITY_INACTIVE'}];
  let view;
  for(let wave=0;wave<SERVER_WAVES_PER_TICK&&Date.now()+SERVER_WAVE_MS<=deadline;wave++){
    view=await heukwolWave(env,auth,row._id,true);
    if(view.status!=='generating')break;
  }
  // 재시도 기한 안에는 사용자가 앱에서 다시 시도할 수 있다. 운영자가 환불 여부를 볼 수 있게 남긴다.
  if(view?.status==='failed')console.error('[toss-heukwol] GENERATION_FAILED',String(row._id));
  return [{service:'toss-heukwol',status:view?.status||'generating',completedChapters:view?.completedChapters||0}];
}
