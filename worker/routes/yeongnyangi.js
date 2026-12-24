const loadYeongnyangiHistory = async (env, args) => (await import("../lib/life-calibration-compute.js")).loadSelfLifeCalibration(env, args);
import {retryFortune} from '../yeongnyangi/retry.js';
import {prepareHoraryPrompt} from '../yeongnyangi/fortune/free/horary.ts';
import {resolveCurrentLocation} from '../yeongnyangi/fortune/question-sky.ts';
import { requireUserFromRequest } from '../lib/auth.js';
import { connectDb, withMongoRetry } from '../lib/db.js';
import { Payment } from '../lib/models.js';
import { json, readJson, createHttpError, handleRouteError, notFound } from '../lib/http.js';
import { enforceSensitiveEndpointSecurity } from '../lib/security/index.js';
import { products, oneQuestionProducts } from '../yeongnyangi/payments/catalog.ts';
import { ONE_QUESTION_PLANS } from '../yeongnyangi/fortune/ask/one-question.ts';
import { readAndContinueFortune } from '../yeongnyangi/delivery.js';
import { touchViewed } from '../yeongnyangi/view-heartbeat.js';
import { activateFortune, drawTarotSpread, experienceCheckFortune, jongCheckFortune, prepareFortune, presentFortune, providerReady, submitQuestionSkyFollowup } from '../yeongnyangi/service.ts';
import { ownerId, YeongnyangiRequest, userCanRetry } from '../yeongnyangi/repository.js';
import { hasRequestAccess } from '../yeongnyangi/access-methods.js';
import {LIBRARY_BASE_WHERE,UNATTACHED_ORDER_LIMIT,keptRequestIds,unattachedPaidOrderFilter,unpaidVisibilityCondition} from '../yeongnyangi/library-visibility.js';
import {attendanceStatus,attend,unlockToday,getFreeReading,prepareFreeReading} from '../yeongnyangi/free-service.ts';

const messages={
  HAT_BIRTH_REQUIRED:'배정에 필요한 계산 근거가 아직 없어요. 프로필의 출생지·시간대와 생년월일을 확인해 주세요.',
  HAT_CALCULATION_UNAVAILABLE:'모자가 계산을 마치지 못했어요. 잠시 후 다시 시도해 주세요. 이용권이나 멸치는 차감되지 않아요.',
  HAT_CALCULATION_PENDING:'모자가 이미 배정을 준비하고 있어요. 잠시 기다린 뒤 다시 확인해 주세요.',
  QUESTION_EVIDENCE_UNAVAILABLE:'핵심 질문에 필요한 시기 근거를 확인할 수 없어요. 출생정보 또는 지원 범위를 확인해 주세요. 결제는 진행되지 않았어요.',
  QUESTION_SCOPE_REQUIRED:'질문의 대상·주제·기간과 필요한 상황을 확인해 주세요.',
  QUESTION_SCOPE_UNSUPPORTED:'이 체계에서 제공할 수 없는 범위예요. 먼저 다룰 질문이나 계산 체계를 선택해 주세요.',
  QUESTION_PRODUCT_MISMATCH:'질문 범위와 선택한 상담이 달라요. 안내된 상담과 가격을 확인해 주세요.',
  QUESTION_CONVERSATION_CLOSED:'상담이 마무리됐어요. 기존 답변은 계속 다시 볼 수 있어요.',
  QUESTION_FOLLOWUP_BUSY:'같은 상담의 질문을 처리하고 있어요. 잠시 뒤 이 화면에서 확인해 주세요.',
  QUESTION_FOLLOWUP_SUPPORT:'자동 재시도 범위를 넘어 확인이 필요해요. 추가 질문은 차감되지 않았어요. 지원 문의로 알려 주세요.',
  INVALID_TAROT_SPREAD:'카드 배열을 다시 골라 주세요.',
  SPREAD_TIER_UNAVAILABLE:'고른 배열은 이 등급에서 볼 수 없어요. 배열이나 등급을 다시 골라 주세요.',
  INVALID_TAROT_PICKS:'배열에 필요한 장수만큼 서로 다른 카드를 골라 주세요.',
  TAROT_DRAW_NOT_AVAILABLE:'이 상담은 카드를 새로 고를 수 없어요. 상담 화면을 새로고침해 주세요.',
  TAROT_DRAW_REQUIRED:'카드를 먼저 골라 주세요. 고른 카드는 결제 뒤에 공개돼요.',
  PARTICIPANT_NAMES_REQUIRED:'두 사람의 이름 또는 별칭을 40자 이내로 입력해 주세요.',
  INVALID_RELATIONSHIP_QUESTION:'궁합 질문을 다시 선택해 주세요.',
  READING_LOCALE_UNAVAILABLE:'선택한 상담은 해당 언어를 지원하지 않아요. 상담 언어를 한국어로 바꾸거나 다른 상담을 선택해 주세요.',
  AMBIGUOUS_BIRTH_TIME:'출생지의 서머타임 전환으로 해당 시각을 하나로 확정할 수 없어요. 출생기록과 시간대를 확인하거나 출생정보가 필요 없는 타로 궁합을 선택해 주세요.',
  INVALID_CONSULTATION_KIND:'상담 종류를 다시 선택해 주세요.',
  CONSULTATION_TIER_REQUIRED:'선택한 전문 상담을 제공하는 등급을 골라 주세요.',
  PARTNER_REQUIRED:'궁합 상대 프로필을 선택해 주세요.',
  DISTINCT_PARTNER_REQUIRED:'본인과 다른 상대 프로필을 선택해 주세요.',
  QUESTION_REQUIRED:'궁금한 이야기를 남겨 주세요.',
  INVALID_JONG_CHECK:'지난 해 확인 질문에 다시 답해 주세요.',
  GENERATION_QUEUE_UNAVAILABLE:'상담 재개를 접수하지 못했어요. 잠시 후 같은 상담에서 다시 시도해 주세요.',
  PAYMENT_NOT_ACTIVE:'결제 또는 환불 상태 확인이 필요해요. 다시 결제하지 말고 결제 내역을 확인해 주세요.',
  FAMILY_OR_DIRECT_PAYMENT_REQUIRED:'이용권으로 쓸 수 없는 상담이에요. 단건 결제로 이용해 주세요.',
  MONTHLY_PASS_LIMIT_EXCEEDED:'이용권의 남은 한도로는 이 상담을 열 수 없어요. 이번 상담은 단건 결제로 이용해 주세요.',
  PASS_QUOTA_RESTORED:'상담 결과가 저장되지 않아 이용권 한도를 복구했어요.',
  PRICE_CHANGED:'상담 가격이 변경되었어요. 상담 선택 화면에서 바뀐 가격을 확인한 뒤 다시 시작해 주세요.',
  HORARY_FREE_PROMPT_REQUIRED:'호라리는 무료 프롬프트 화면에서 이용해 주세요.',
  QUESTION_LOCATION_REQUIRED:'위치 사용에 동의하거나 질문 당시 도시를 선택해 주세요.',
  QUESTION_SKY_INPUT:'5자 이상인 한 가지 질문과 질문자 도시를 확인해 주세요.',
  FOLLOWUP_INPUT_INVALID:'심화 질문은 5자 이상 600자 이하의 한 가지 질문으로 적어 주세요.',
  FOLLOWUP_NOT_AVAILABLE:'지금은 심화 질문을 받을 수 없어요. 첫 결과를 다시 확인해 주세요.',
  FOLLOWUP_ALREADY_USED:'이번 상담에 포함된 심화 질문은 이미 사용했어요.',
  FOLLOWUP_NOT_SUBMITTED:'심화 질문을 먼저 제출해 주세요.',
  QUESTION_TIME_REQUIRED:'질문이 떠오른 날짜와 시각을 정확히 입력해 주세요.',
  QUESTION_TIME_AMBIGUOUS:'이 도시에서는 서머타임 전환으로 해당 시각을 하나로 확정할 수 없어요. 다른 명확한 질문 시각으로 상담해 주세요.',
  QUESTION_TIME_RANGE:'질문 시각은 최근 5년 이내이며 미래가 아니어야 해요.',
  QUESTION_CALCULATION_UNAVAILABLE:'질문 순간의 계산을 확인하지 못했어요. 결제 전 다시 시도해 주세요.',
  SPIRIT_INPUT_REQUIRED:'질문, 관계와 상담 주제를 확인해 주세요.',
  SPIRIT_PRODUCT_REQUIRED:'영감 상담은 기존 사주 고등어 상담으로 이용할 수 있어요.',
  SPIRIT_EVIDENCE_UNAVAILABLE:'이번 정보로는 해석 근거를 확인하지 못했어요. 출생정보를 확인해 주세요.',
  "BIRTH_TIME_REQUIRED": "이 운세에는 출생시간이 필요해요. 프로필의 시간을 확인해 주세요.",
  "BIRTH_PLACE_REQUIRED": "이 운세에는 출생지역이 필요해요. 도시와 국가를 입력해 주세요.",
  "PREMIUM_BIRTH_REQUIRED": "선택한 깊이의 상담에는 출생시간, 성별, 출생지역이 모두 필요해요.",
  "INVALID_BIRTH_DATE": "생년월일을 다시 확인해 주세요.",
  "INVALID_LUNAR_DATE": "음력 날짜와 윤달 여부를 다시 확인해 주세요.",
  "INVALID_BIRTH_TIME": "출생시간을 시와 분으로 입력해 주세요.",
  "PROFILE_REQUIRED": "CODE DESTINY 프로필을 선택해 주세요.",
  "PROFILE_NOT_FOUND": "이 계정에서 프로필을 찾지 못했어요. 다시 선택해 주세요.",
  "LLM_NOT_CONFIGURED": "지금은 상담을 준비하고 있어요. 결제는 진행되지 않아요.",
  "GENERATION_REVIEW_REQUIRED": "남은 항목을 이어서 만드는 중이에요. 이미 저장된 항목은 지금 볼 수 있고, 운영팀에 자동으로 전달돼 추가 결제 없이 복구해요.",
  "DELIVERY_REFUND_PENDING": "복구 후에도 전체 상담을 제공하지 못해 환불을 확인하고 있어요. 다시 결제하지 말고 결제 내역에서 처리 상태를 확인해 주세요.",
  "FORTUNE_PROVIDER_FAILED": "상담을 잠시 멈췄어요. 다시 결제하지 말고 같은 상담에서 이어가 주세요.",
  "PARTNER_NOT_SUPPORTED": "상대 프로필은 두 사람 궁합 상담에서 선택해 주세요.",
  "ANCHOVY_REQUIRED": "멸치가 한 마리 필요해요. 먼저 오늘 출석을 확인해 주세요.",
  "DAILY_PASS_REQUIRED": "오늘의 16종을 먼저 열어 주세요. 멸치 한 마리면 모두 볼 수 있어요.",
  "FREE_PROFILE_REQUIRED": "이 운세에는 본인 프로필이 필요해요. 프로필을 선택하거나 새로 만들어 주세요.",
  "INVALID_CATEGORY": "선택한 무료 운세를 찾지 못했어요. 목록에서 다시 골라 주세요.",
  "FREE_READING_PENDING": "영냥이가 같은 이야기를 정리하고 있어요. 잠시 후 다시 확인해 주세요."
};
// 멈춤·보류된 결제 상담은 서버가 이어서 완성한다. 목록에서도 '이어보기' 대신 복구 중임을 보여 준다.
const libraryRecovering=row=>hasRequestAccess(row)&&!['COMPLETED','REFUNDED'].includes(row.state)
  &&['GENERATION_REVIEW_REQUIRED','ASK_LIMITED_REVIEW_REQUIRED','AUTOMATIC_RECOVERY_STOPPED'].includes(row.errorCode);
// 미결제 상담 숨김·일반 영냥이 조건은 꿀꿀운세 보관함(/records/?source=yeongnyangi)과 같은 규칙을 쓴다(worker/yeongnyangi/library-visibility.js).

export async function handleYeongnyangiRoutes(request, env) {
  try {
    const url=new URL(request.url), method=request.method.toUpperCase();
    const path=url.pathname.replace(/^\/api\/yeongnyangi\/?/,'').replace(/\/$/,'');
    const reportShare=path.match(/^report-shares\/([a-f0-9]{64})$/);
    if(reportShare&&method==='GET'){
      const {readReportShare}=await import('../yeongnyangi/report-share.js');
      return readReportShare(env,reportShare[1]);
    }
    // 한 질문 상담: 판매가 열린 등급만 돌려준다. 꺼져 있으면 빈 목록이라 화면이 선택지를 내지 않는다.
    if(path==='one-question/products' && method==='GET') return json({ok:true,products:oneQuestionProducts().map(p=>({id:p.id,domain:p.domain,plan:p.questionPlan,name:p.name,priceKRW:p.priceKRW,chapters:p.chapterCount,followups:ONE_QUESTION_PLANS[p.questionPlan].followups,available:providerReady(env)}))});
    if(path==='products' && method==='GET') return json({ok:true,products:products.map(p=>({...p,available:providerReady(env)}))});
    if(['free/horary','location'].includes(path)&&method==='POST'){
      const security=await enforceSensitiveEndpointSecurity({env,request,endpoint:`yeongnyangi:${path}`,allowedMethods:['POST'],requireJson:true,rateLimit:{limit:15,windowSeconds:60},maxPayloadBytes:12000});
      if(!security.ok)return security.response;
      const body=await readJson(request);
      return json({ok:true,...(path==='location'?{location:resolveCurrentLocation(body)}:{result:await prepareHoraryPrompt(env,body)})},{headers:{'Cache-Control':'no-store'}});
    }
    if(path==='profiles' && ['GET','POST'].includes(method)) {
      const {handleYeongnyangiProfiles}=await import('./yeongnyangi-profiles.js');
      return handleYeongnyangiProfiles(request,env);
    }
    const authStart=performance.now();
    const auth=await requireUserFromRequest(request,env);
    const authMs=performance.now()-authStart;
    if(method!=='GET') {
      const security=await enforceSensitiveEndpointSecurity({env,request,userId:auth.userId,endpoint:`yeongnyangi:${method}:${path}`,
        allowedMethods:['POST'],requireJson:true,rateLimit:{limit:30,windowSeconds:60},rateLimitKey:`${auth.userId}:yeongnyangi:write`});
      if(!security.ok) return security.response;
    }
    if(path==='support'&&method==='POST'){
      // S9 고객센터 2층. 무료·로그인 전용, 본인 주문 요약만 주입한다(worker/yeongnyangi/support.ts).
      const {handleSupportQuestion}=await import('../yeongnyangi/support.ts');
      return handleSupportQuestion(request,env,auth.userId);
    }
    if(path==='free/hat'&&method==='POST'){
      const security=await enforceSensitiveEndpointSecurity({env,request,userId:auth.userId,endpoint:'yeongnyangi:hat',allowedMethods:['POST'],requireJson:true,maxPayloadBytes:1024,rateLimit:{limit:6,windowSeconds:600},rateLimitKey:`${auth.userId}:yeongnyangi:hat`});
      if(!security.ok)return security.response;
      const {prepareHat}=await import('../yeongnyangi/hat/service.ts');
      return json({ok:true,result:await prepareHat(env,auth.userId,await readJson(request))},{headers:{'Cache-Control':'no-store'}});
    }
    if(path==='attendance' && method==='GET') return json({ok:true,...await attendanceStatus(env,auth.userId)});
    if(path==='attendance' && method==='POST') return json({ok:true,...await attend(env,auth.userId)});
    if(path==='free/unlock' && method==='POST') return json({ok:true,...await unlockToday(env,auth.userId)});
    if(path==='free/reading' && method==='GET') return json({ok:true,...await getFreeReading(env,auth.userId,url.searchParams.get('category')||'basic')});
    if(path==='free/reading' && method==='POST') return json({ok:true,result:await prepareFreeReading(env,auth.userId,await readJson(request))});
    if(path==='report-shares'&&method==='POST'){
      const {createReportShare}=await import('../yeongnyangi/report-share.js');
      const body=await readJson(request);
      return createReportShare(env,auth.userId,body?.requestId,body?.token);
    }
    const revokeShare=path.match(/^report-shares\/([a-f0-9]{64})\/revoke$/);
    if(revokeShare&&method==='POST'){
      const {revokeReportShare}=await import('../yeongnyangi/report-share.js');
      return revokeReportShare(env,auth.userId,revokeShare[1]);
    }
    if(path==='requests' && method==='POST') {
      const body=await readJson(request);
      if(!body || typeof body!=='object' || Array.isArray(body)) {
        throw createHttpError(400,'상담 요청 정보를 확인해 주세요.',{code:'INVALID_REQUEST'});
      }
      return json({ok:true,fortune:presentFortune(await prepareFortune(env,auth.userId,body,{loadLifeHistory: loadYeongnyangiHistory,requireReportQuestion:true}))},{status:201});
    }
    if(path==='saju/jong-check' && method==='POST') {
      const body=await readJson(request);
      if(!body || typeof body!=='object' || Array.isArray(body)) {
        throw createHttpError(400,'상담 요청 정보를 확인해 주세요.',{code:'INVALID_REQUEST'});
      }
      return json({ok:true,...await jongCheckFortune(env,auth.userId,body)},{headers:{'Cache-Control':'private, no-store'}});
    }
    if(path==='saju/experience-check' && method==='POST') {
      const body=await readJson(request);
      if(!body || typeof body!=='object' || Array.isArray(body)) {
        throw createHttpError(400,'상담 요청 정보를 확인해 주세요.',{code:'INVALID_REQUEST'});
      }
      return json({ok:true,...await experienceCheckFortune(env,auth.userId,body)},{headers:{'Cache-Control':'private, no-store'}});
    }
    if(path==='requests' && method==='GET') {
      const dbStart=performance.now();
      await connectDb(env);
      const dbMs=performance.now()-dbStart;
      const cursor=url.searchParams.get('cursor');
      let before={};
      if(cursor){
        const match=cursor.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)_([a-f0-9]{64})$/);
        if(!match||!Number.isFinite(Date.parse(match[1])))throw createHttpError(400,'잘못된 페이지 위치입니다.',{code:'INVALID_CURSOR'});
        const stamp=new Date(match[1]);
        before={$or:[{createdAt:{$lt:stamp}},{createdAt:stamp,_id:{$lt:match[2]}}]};
      }
      const queryStart=performance.now();
      const readOptions={retries:1,retryOnOperationTimeout:true,retryAdmissionOnOverload:true};
      const now=Date.now();
      // 카드를 고르기 전 타로 주문(AWAITING_DRAW)은 결제가 붙을 수 없으므로 항상 숨긴다.
      // keep=null 이면 숨기지 않는다(결제 주문 조회 실패 — 결제한 상담이 사라져 보이는 쪽보다 취소 건이 보이는 쪽이 안전하다).
      const listPage=keep=>withMongoRetry(env,()=>YeongnyangiRequest.find({userId:ownerId(auth.userId),...LIBRARY_BASE_WHERE,...before,...unpaidVisibilityCondition(keep,now)})
        .select('_id productId state paymentId accessMethod passEvidenceId moonstoneLedgerId packEntitlementId createdAt completedAt snapshot.product snapshot.manifest.id snapshot.locale snapshot.analysis.consultation.consultationKind snapshot.analysis.consultation.kindLabel snapshot.analysis.consultation.relationship.participants completedChapters errorCode manualRecoveryGrants systemRecoveryGrants hold').sort({createdAt:-1,_id:-1}).limit(31).maxTimeMS(4000).lean(),readOptions);
      const [firstRows,unattached]=await Promise.all([listPage([]),withMongoRetry(env,()=>Payment.find(unattachedPaidOrderFilter(ownerId(auth.userId))).select('requestId').limit(UNATTACHED_ORDER_LIMIT).maxTimeMS(4000).lean(),readOptions).catch(()=>null)]);
      const keep=keptRequestIds(unattached);
      const rows=!keep?await listPage(null):keep.length?await listPage(keep):firstRows;
      const page=rows.slice(0,30),last=page.at(-1);
      return json({ok:true,nextCursor:rows.length>30?`${new Date(last.createdAt).toISOString()}_${last._id}`:null,
        fortunes:page.map(row=>({id:row._id,locale:row.snapshot?.locale || 'ko',product:row.snapshot?.product || null,state:row.state,paid:hasRequestAccess(row),accessMethod:row.accessMethod || (row.paymentId?'DIRECT_KRW':undefined),completedChapters:row.completedChapters,totalChapters:row.snapshot?.manifest?.length,recovering:libraryRecovering(row),canRetry:userCanRetry(row),createdAt:row.createdAt,consultationKind:row.snapshot?.analysis?.consultation?.consultationKind,kindLabel:row.snapshot?.analysis?.consultation?.kindLabel,participants:row.snapshot?.analysis?.consultation?.relationship?.participants}))},{headers:{'Cache-Control':'private, no-store','Server-Timing':`auth;dur=${authMs.toFixed(1)}, db;dur=${dbMs.toFixed(1)}, query;dur=${(performance.now()-queryStart).toFixed(1)}`}});
    }
    const match=path.match(/^requests\/([a-f0-9]{64})(?:\/(activate|generate|follow-up|conversation|correction|tarot-draw)(?:\/(continue))?)?$/);
    if(!match) return notFound();
    const [,id,action,conversationAction]=match;
    if(conversationAction&&action!=='conversation')return notFound();
    if(action==='correction' && (method==='GET'||method==='POST')) {
      const {reviewSajuCorrection}=await import('../yeongnyangi/saju-correction.js');
      return json({ok:true,correction:await reviewSajuCorrection(env,auth.userId,id,{enqueue:method==='POST'})});
    }
    if(!action && method==='GET') {
      // The heartbeat is owner-scoped and never rejects, so it cannot fail or delay the read beyond one write.
      const [row]=await Promise.all([readAndContinueFortune(env,auth.userId,id),touchViewed(env,auth.userId,id)]);
      return json({ok:true,fortune:presentFortune(row)});
    }
    if(action==='tarot-draw' && method==='POST') {
      const body=await readJson(request);
      if(!body || typeof body!=='object' || Array.isArray(body))throw createHttpError(400,'고른 카드 정보를 확인해 주세요.',{code:'INVALID_TAROT_PICKS'});
      return json({ok:true,fortune:presentFortune(await drawTarotSpread(env,auth.userId,id,body))},{headers:{'Cache-Control':'private, no-store'}});
    }
    if(action==='activate' && method==='POST') return json({ok:true,fortune:presentFortune(await activateFortune(env,auth.userId,id))});
    if(action==='generate' && method==='POST') {
      const row=await retryFortune(env,auth.userId,id);
      return json({ok:true,fortune:presentFortune(row)},{status:row.state==='COMPLETED'?200:202});
    }
    if(action==='conversation' && method==='POST') {
      const body=await readJson(request);
      if(!body||typeof body!=='object'||Array.isArray(body))throw createHttpError(400,'질문 내용을 확인해 주세요.',{code:'FOLLOWUP_INPUT_INVALID'});
      const {questionConversation}=await import('../yeongnyangi/question-followup.ts');
      return json({ok:true,fortune:presentFortune(await questionConversation(env,auth.userId,id,conversationAction==='continue'?{...body,action:'continue'}:body, loadYeongnyangiHistory,true))},{headers:{'Cache-Control':'private, no-store'}});
    }
    if(action==='follow-up' && method==='POST') {
      const body=await readJson(request);
      if(!body || typeof body!=='object' || Array.isArray(body))throw createHttpError(400,'심화 질문 정보를 확인해 주세요.',{code:'FOLLOWUP_INPUT_INVALID'});
      const row=await submitQuestionSkyFollowup(env,auth.userId,id,body.question);
      return json({ok:true,fortune:presentFortune(row)},{status:202});
    }
    return notFound();
  } catch(error) {
    const code=error?.code || error?.payload?.code;
    if(code==='GENERATION_QUEUE_UNAVAILABLE')return json({ok:false,code,message:messages[code],retryable:true,retryAfterSeconds:30},{status:503,headers:{'Retry-After':'30'}});
    if(code && messages[code] && error?.status)return handleRouteError(createHttpError(error.status,messages[code],{...error.payload,code}),{request,env});
    if(error?.code && error?.status && !error.payload) {
      return handleRouteError(createHttpError(error.status,messages[error.code] || '영냥이가 상담을 이어가지 못했어요. 잠시 후 다시 확인해 주세요.',{code:error.code}),{request,env});
    }
    return handleRouteError(error,{request,env});
  }
}
