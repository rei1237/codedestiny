"use client";
import { chapterAdviceTopics } from '@/js/recommendations-context.mjs';
import { RecommendationResult } from "@/app/components/recommendations/RecommendationResult";
import {useCallback,useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {PawPrint,RefreshCw} from 'lucide-react';
import {fortuneApi,FortuneApiError,loginForCurrentPage,checkoutPath,type FortuneRecord} from '../_lib/api';
import {friendlyErrorMessage} from '@/app/_lib/friendly-error';
import {chromeCopy} from '../_lib/chrome-copy';
import {resolveCheckoutPolicyHrefs} from '@/app/checkout/checkout-copy';
import {readingCopy} from '../_lib/reading-copy';
import {resultStateCopy,deliveryRefundCopy,autoRefundCopy,heldRefundHint} from '../_lib/result-state-copy';
import {readingLanguageNames} from '@/worker/yeongnyangi/fortune/reading-locale';
import ReadingBook from './ReadingBook';
import FusionBookExtras,{FusionBookIntroduction} from './FusionBookExtras';
import QuestionConversation,{QuestionConversationEntry} from './QuestionConversation';
import ReadingIdentity from './ReadingIdentity';
import QuestionMemo from './QuestionMemo';
import {CONSULTATION_DRAFT_KEY} from '@/lib/fortune/question-entry';
import {questionMemoCopy} from '../_lib/question-memo-copy';
const SpiritResult = dynamic(() => import('./SpiritResult'), { ssr: false, loading: () => <p className={styles.spiritPending} role="status" suppressHydrationWarning data-cd-copy="yn.reading.loading">상담 풀이를 준비하고 있어요.</p> });
import ReportIllustration from './ReportIllustration';
import ReviewRewardBanner from '@/app/components/ReviewRewardBanner';
import ResultBenefits from '@/app/components/activation/ResultBenefits';
import {shouldInvitePaidReview} from '@/js/review-reward-copy.mjs';
import styles from '../yeongnyangi.module.css';
import {trackFortuneDelivery,trackFortuneView} from '@/lib/analytics';
import {RoomSoundControls,useRoomSoundtrack} from '../_home/RoomSoundtrack';
import YeongnyangiRoomScene from './YeongnyangiRoomScene';
import ReadingLoading from './ReadingLoading';
const ResultSharing = dynamic(() => import('./ResultSharing'), { ssr: false });
const KakaoSendToMe = dynamic(() => import('@/app/components/KakaoSendToMe'), { ssr: false });
import {YEONGNYANGI_AI_RESULT_NOTE} from '../_lib/report-promise';
const ImageReport = dynamic(() => import('./ImageReport'), { ssr: false });
const SummaryReportView = dynamic(() => import('./SummaryReport'), { ssr: false });
import FishReceipt from './FishReceipt';
import {OrderReference} from './OrderRecovery';
import {tarotRitualCompleted,spreadCards} from '../_lib/tarot-presentation-state';
function TarotPresentationLoading(){const {siteLocale}=useReadingLanguage();return <p role="status" className={styles.loading}>{readingCopy(siteLocale).loading}</p>;}
const TarotDrawRitual=dynamic(()=>import('./TarotDrawRitual'),{ssr:false,loading:TarotPresentationLoading});
const TarotCardPick=dynamic(()=>import('./tarot/TarotCardPick'),{ssr:false,loading:TarotPresentationLoading});
const TarotSpreadReveal=dynamic(()=>import('./tarot/TarotSpreadReveal'),{ssr:false,loading:TarotPresentationLoading});
import {useReadingLanguage} from '../_lib/use-reading-language';
import {localizedSystem,localizedTier} from '../_lib/consultation-locale-copy';
import {freeFeatureForDomain} from '@/lib/records/saved-record-next.mjs';
// Completed-reading tools load after the record selects them. The reading body
// keeps its original mount timing and space ahead of the benefits section.
function RecoveryNotice({message,busy,onRetry,locale}:{message:string;busy:boolean;onRetry:()=>void;locale?:FortuneRecord['locale']}){
 const copy=resultStateCopy(locale);
 return <div className={styles.recoveryNotice}>
  <img src="/assets/yeongnyangi/original/signup.webp" width={116} height={116} alt={copy.retryAlt}/>
  <div><h2>{copy.retryTitle}</h2><p role="alert">{message}</p><p className={styles.recoveryHint}>{copy.retryHint}</p>
   <button className={styles.retryButton} disabled={busy} onClick={onRetry}><RefreshCw size={18} aria-hidden="true"/>{busy?copy.retryBusy:copy.retry}<PawPrint size={18} aria-hidden="true"/></button>
  </div>
 </div>;
}
function resultBridgeCopy(locale?:FortuneRecord['locale']){
 if(locale==='ko')return {
  title:'상담을 다 읽은 뒤, 이어갈 길',
  body:'영냥이가 펼친 이야기를 먼저 천천히 읽어보세요. 같은 질문을 더 구체적으로 묻고 싶을 때만, 실제 상담 구성 안에서 이어갈 수 있어요.',
  related:'관련 상담 1개 보기',
  garden:'연이의 정원으로 돌아가기',
 };
 if(locale==='ja')return {
  title:'読み終えたあとに進める道',
  body:'まずは今の鑑定をゆっくり読んでください。同じテーマをもう少し具体的に聞きたいときだけ、実際の鑑定メニューから続けられます。',
  related:'関連する鑑定を1件見る',
  garden:'ヨニの庭へ戻る',
 };
 return {
  title:'After you finish this reading',
  body:'Take your time with the result first. If you want to ask a more specific question on the same theme, you can continue through an actual Yeongnyangi reading option.',
  related:'View one related reading',
  garden:"Return to Yeoni's garden",
 };
}
function ResultBridge({row,locale,paymentSurface}:{row:FortuneRecord;locale?:FortuneRecord['locale'];paymentSurface?:'toss'}){
 const oneQuestion=row.product.questionPlan&&paymentSurface!=='toss'&&(locale||'ko')==='ko';
 const copy=oneQuestion?{...resultBridgeCopy(locale),title:'다른 고민도 있으세요?',body:row.conversation?.ready&&!row.conversation.closed&&row.conversation.remaining>0?'이번 상담에서 더 궁금한 점은 위에서 이어 물어보세요. 새 질문은 별도 상담으로 진행해요.':'새 질문은 별도 상담으로 진행해요. 다음 화면에서 상담 방식과 가격을 확인하세요.',related:'새 질문으로 상담하기'}:resultBridgeCopy(locale);
 const domain=row.product.systems.length>1?'fusion':row.product.domain;
 const href=oneQuestion?'/yeongnyangi/fortune/?flow=question&oneQuestion=1&domain='+encodeURIComponent(domain):`/yeongnyangi/fortune/?domain=${encodeURIComponent(domain)}&lang=${encodeURIComponent(locale||'ko')}`;
 function startNewQuestion(){
  // 직전에 결제한 질문의 입력 초안만 비운다. 다른 상담의 초안과 서버에 보관된 주문은 유지한다.
  try{
   const draft=JSON.parse(sessionStorage.getItem(CONSULTATION_DRAFT_KEY)||'null');
   if(draft?.path===href&&draft.questionPlan===row.product.questionPlan&&draft.question===row.consultation?.question)sessionStorage.removeItem(CONSULTATION_DRAFT_KEY);
  }catch{/* 저장소가 없어도 새 질문을 열 수 있다. */}
 }
 // 무료 기능 1개: 한국어 꿀꿀운세 진입점이라 ko 이고 토스 표면이 아닐 때만.
 const free=locale==='ko'&&paymentSurface!=='toss'?freeFeatureForDomain(row.product.domain):null;
 return <section className={styles.resultBridge} aria-labelledby="yn-result-bridge-title" data-cd-cross-sell="yeongnyangi_result_complete">
  <div>
   <h2 id="yn-result-bridge-title">{copy.title}</h2>
   <p>{copy.body}</p>
  </div>
  <nav aria-label={copy.title}>
   <a className={styles.button} href={href} onClick={oneQuestion?startNewQuestion:undefined}>{copy.related}</a>
   {free && <span data-cd-cross-sell="/yeongnyangi/result/"><a href={free.href} data-cd-cta-placement="free_result" data-cd-target-service={free.service}>{free.label}</a></span>}
   {paymentSurface !== 'toss' && <a href={`/ggulggul/?lang=${encodeURIComponent(locale||'ko')}`}>{copy.garden}</a>}
  </nav>
 </section>;
}
const RESULT_POLL_MS=1500;
// 결제 확정(웹훅·PG 복귀)보다 먼저 열린 결과 화면이 새로고침 없이 넘어가도록 /activate 를 RESULT_POLL_MS 간격으로 다시 확인하는 상한(약 3분).
const PAY_CHECK_LIMIT=Math.ceil(180000/RESULT_POLL_MS);
// 멈춤·보류 주문은 서버(크론·운영자)가 이어서 완성한다. 창을 열어 둔 구매자도 새로고침 없이 넘어가도록 느리게 계속 확인한다.
const HELD_POLL_MS=30000;
// A generating order that shows no new chapter backs off to this interval; any progress resets it to RESULT_POLL_MS.
const IDLE_POLL_MAX_MS=6000;
// The server keeps these holds moving on its own (stored draft, one final retry, then the automatic refund) (S9-Y).
const heldRefundable=(row:FortuneRecord)=>['GENERATION_REVIEW_REQUIRED','AUTOMATIC_RECOVERY_STOPPED'].includes(row.errorCode||'');
function sameRequest(fortune:FortuneRecord,id:string){
 if(fortune.id!==id||(fortune.recovery?.requestId&&fortune.recovery.requestId!==id))throw new FortuneApiError('RECOVERY_ID_MISMATCH','원래 상담과 복구 응답이 일치하지 않아요. 다시 결제하지 말고 주문번호와 함께 문의해 주세요.',409,false);
 return fortune;
}
function ReadingSoundtrack() {
 const sound=useRoomSoundtrack('room',undefined,'cd:yn:room-sound');
 return <RoomSoundControls sound={sound}/>;
}

export default function Result({paymentSurface}:{paymentSurface?:"toss"}={}){
 const {siteLocale}=useReadingLanguage();
 const siteLanguage=useRef(siteLocale);siteLanguage.current=siteLocale;
 const [row,setRow]=useState<FortuneRecord|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const lock=useRef(false),mounted=useRef(true),permissionEpoch=useRef(0),idlePolls=useRef({key:'',count:0});
 const [reload,setReload]=useState(0);
 const [ritualGate,setRitualGate]=useState<{id:string;done:boolean}|null>(null);
 const requestId=useRef('');
 const payChecks=useRef(0),[payWatching,setPayWatching]=useState(true);
 useEffect(()=>{if(row){trackFortuneDelivery(row);trackFortuneView(row,new URLSearchParams(window.location.search).get('source')||'direct');}},[row]);
 // 다른 탭에 있는 동안 생성이 끝나면 탭 제목으로 알리고, 돌아오면 원래 제목으로 되돌린다.
 const lastState=useRef('');
 useEffect(()=>{
  const previous=lastState.current;lastState.current=row?.state||'';
  if(!row||row.state!=='COMPLETED'||!previous||previous==='COMPLETED'||!document.hidden)return;
  const original=document.title;
  document.title=`✓ ${resultStateCopy(row.locale).result} · ${original}`;
  const restore=()=>{if(!document.hidden){document.title=original;document.removeEventListener('visibilitychange',restore);}};
  document.addEventListener('visibilitychange',restore);
  return ()=>{document.removeEventListener('visibilitychange',restore);document.title=original;};
 },[row]);
 function hideDeniedTossResult(e:unknown){
  if(paymentSurface !== 'toss')return false;
  if(!(e instanceof FortuneApiError)){if(mounted.current){setRow(null);setError('구매 상태를 확인할 수 없어요. 다시 결제하지 말고 주문 내역을 확인해 주세요.');}return true;}
  const orderUnverified=e.status===0||[402,404,408,429].includes(e.status)||e.status>=500||['ORDER_REFUNDED','ORDER_NOT_PAID','PAYMENT_REVIEW_REQUIRED','INVALID_RESPONSE','RECOVERY_ID_MISMATCH'].includes(e.code);
  if(![401,403].includes(e.status)&&!orderUnverified)return false;
  if(!mounted.current)return true;
  setRow(null);setError(e.status===401?'기록과 구매를 확인하려면 토스 로그인이 필요해요.':e.code==='ORDER_REFUNDED'?'환불된 주문이에요. 주문 내역을 확인해 주세요.':orderUnverified?'구매 상태를 확인할 수 없어요. 다시 결제하지 말고 주문 내역을 확인해 주세요.':'구매 내역에 접근할 권한을 확인할 수 없어요. 구매한 계정과 주문 내역을 확인해 주세요.');return true;
 }
 function startTossFollowup(){return ++permissionEpoch.current;}
 function finishTossFollowup(next:FortuneRecord,epoch:number){if(mounted.current&&epoch===permissionEpoch.current&&row)setRow(sameRequest(next,row.id));}
 function failTossFollowup(error:unknown,epoch:number){
  if(!mounted.current||epoch!==permissionEpoch.current)return true;
  if(hideDeniedTossResult(error)){if(error instanceof FortuneApiError&&error.status===401)loginForCurrentPage();return true;}
  return false;
 }
 async function generate(id:string){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');
  const permission=paymentSurface==='toss'?++permissionEpoch.current:0;
  try{
    const {fortune}=await fortuneApi<{fortune:FortuneRecord}>(`requests/${id}/generate`,{});
    if(mounted.current&&(paymentSurface!=='toss'||permission===permissionEpoch.current))setRow(sameRequest(fortune,id));
  }catch(e){if((paymentSurface==='toss'&&permission!==permissionEpoch.current))return;if(hideDeniedTossResult(e)){if(e instanceof FortuneApiError&&e.status===401)loginForCurrentPage();}else if(e instanceof FortuneApiError&&e.status===401)loginForCurrentPage();else if(mounted.current)setError(row?.locale&&row.locale!=='ko'?resultStateCopy(row.locale).generateFailed:friendlyErrorMessage(e,resultStateCopy().generateFailed));}
  finally{lock.current=false;if(mounted.current)setBusy(false);}
 }
 useEffect(()=>{
  mounted.current=true;
  const id=new URLSearchParams(window.location.search).get('id')||'';
  if(!/^[a-f0-9]{64}$/.test(id)){setError(resultStateCopy().notFound);return;}
  requestId.current=id;
  let cancelled=false,timer:ReturnType<typeof setTimeout>|undefined;
  async function load(attempt=0){
   const permission=paymentSurface==='toss'?++permissionEpoch.current:0;
   try{
    let {fortune}=await fortuneApi<{fortune:FortuneRecord}>(`requests/${id}`);if((paymentSurface==='toss'&&permission!==permissionEpoch.current))return;fortune=sameRequest(fortune,id);
    let notice='';
    // A v3 tarot order waiting for the buyer's card pick is not payable yet, so there is no payment to attach.
    if(!fortune.paid && fortune.state!=='REFUNDED' && fortune.state!=='AWAITING_DRAW'){
     // 이미 읽은 상담은 결제 연결(activate) 실패로 버리지 않는다. 일시 오류는 아래 결제 대기 폴링이 다시 시도하고,
     // 기다려도 바뀌지 않는 답(가격 변경 등)만 안내한다.
     try{fortune=sameRequest((await fortuneApi<{fortune:FortuneRecord}>(`requests/${id}/activate`,{})).fortune,id);}
     catch(e){
      if(e instanceof FortuneApiError&&(e.status===401||(paymentSurface==='toss'&&(e.status===403||['ORDER_REFUNDED','ORDER_NOT_PAID','PAYMENT_REVIEW_REQUIRED'].includes(e.code)))||e.code==='RECOVERY_ID_MISMATCH'))throw e;
      if(e instanceof FortuneApiError&&e.status!==402&&!e.retryable&&e.code!=='PAYMENT_ATTACH_CONFLICT')notice=fortune.locale&&fortune.locale!=='ko'?resultStateCopy(fortune.locale).paymentRequired:friendlyErrorMessage(e,resultStateCopy().paymentRequired);
     }
    }
    if(!cancelled&&(paymentSurface!=='toss'||permission===permissionEpoch.current)){setRow(fortune);setError(notice);}
   }catch(e){
    if(cancelled||(paymentSurface==='toss'&&permission!==permissionEpoch.current))return;
    if(hideDeniedTossResult(e)){if(e instanceof FortuneApiError&&e.status===401)loginForCurrentPage();return;}
    if(e instanceof FortuneApiError&&e.status===401){loginForCurrentPage();return;}
    setError(siteLanguage.current==='ko'?friendlyErrorMessage(e,resultStateCopy().loadFailed):resultStateCopy(siteLanguage.current).loadFailed);
    if(attempt<3 && (!(e instanceof FortuneApiError)||e.retryable))timer=setTimeout(()=>void load(attempt+1),Math.max(2000*2**attempt,e instanceof FortuneApiError?e.retryAfterSeconds*1000:0));
   }
  }
  if(paymentSurface==='toss')setRow(null);
  void load();
  return ()=>{cancelled=true;mounted.current=false;if(timer)clearTimeout(timer);};
 },[reload]);
 useEffect(()=>{
  if(!row?.paid || ['COMPLETED','REFUNDED','AWAITING_FOLLOWUP'].includes(row.state) || row.errorCode==='PAYMENT_NOT_ACTIVE')return;
  const held=['GENERATION_REVIEW_REQUIRED','AUTOMATIC_RECOVERY_STOPPED','ASK_LIMITED_REVIEW_REQUIRED','DELIVERY_REFUND_PENDING'].includes(row.errorCode || '');
  let cancelled=false;
  const progress=`${row.state}:${row.chapters.length}:${row.errorCode||''}`,idle=idlePolls.current;
  idle.count=idle.key===progress?idle.count+1:0;idle.key=progress;
  let polled=false;
  const poll=async()=>{
   if(polled)return;polled=true;
   const permission=paymentSurface==='toss'?++permissionEpoch.current:0;
   try{
    const {fortune}=await fortuneApi<{fortune:FortuneRecord}>(`requests/${row.id}`);
    if(!cancelled&&(paymentSurface!=='toss'||permission===permissionEpoch.current)){setRow(sameRequest(fortune,row.id));setError('');}
   }catch(e){if(!cancelled&&(paymentSurface!=='toss'||permission===permissionEpoch.current)){if(hideDeniedTossResult(e)){if(e instanceof FortuneApiError&&e.status===401)loginForCurrentPage();}else if(e instanceof FortuneApiError&&e.status===401)loginForCurrentPage();else {setError(resultStateCopy(row.locale).pollFailed);setRow({...row});}}}
  };
  const timer=setTimeout(poll,held?HELD_POLL_MS:Math.min(IDLE_POLL_MAX_MS,RESULT_POLL_MS*2**Math.min(idle.count,2)));
  // 다른 탭·오프라인에서 돌아오면 남은 대기 시간을 기다리지 않고 바로 다시 확인한다.
  const wake=()=>{if(document.hidden||navigator.onLine===false)return;clearTimeout(timer);void poll();};
  document.addEventListener('visibilitychange',wake);window.addEventListener('online',wake);
  return ()=>{cancelled=true;clearTimeout(timer);document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake);};
 },[row]);
 useEffect(()=>{
  if(!row || row.paid || row.state==='REFUNDED' || row.state==='AWAITING_DRAW' || !payWatching)return;
  if(payChecks.current>=PAY_CHECK_LIMIT){setPayWatching(false);return;}
  let cancelled=false;
  const timer=setTimeout(async()=>{
   payChecks.current+=1;
   const permission=paymentSurface==='toss'?++permissionEpoch.current:0;
   try{
    const {fortune}=await fortuneApi<{fortune:FortuneRecord}>(`requests/${row.id}/activate`,{});
    if(!cancelled&&(paymentSurface!=='toss'||permission===permissionEpoch.current))setRow(sameRequest(fortune,row.id));
   }catch(e){
    if(cancelled||(paymentSurface==='toss'&&permission!==permissionEpoch.current))return;
    if(hideDeniedTossResult(e)){if(e instanceof FortuneApiError&&e.status===401)loginForCurrentPage();return;}
    if(e instanceof FortuneApiError&&e.status===401){loginForCurrentPage();return;}
    // 402·일시 네트워크 오류는 아직 확정 전이라는 뜻이다. 단, Family 월 한도 초과는 기다려도 바뀌지 않는 확정 답이다.
    const waiting=!(e instanceof FortuneApiError)||((e.status===402&&e.code!=='MONTHLY_PASS_LIMIT_EXCEEDED')||e.retryable||e.code==='PAYMENT_ATTACH_CONFLICT');
    if(waiting)setRow({...row});else setPayWatching(false);
   }
  },RESULT_POLL_MS);
  return ()=>{cancelled=true;clearTimeout(timer);};
 },[row,payWatching]);
 const tarotChart=row?.charts?.find(chart=>chart.domain==='tarot');
 const ritualEligible=!!row?.paid&&row.state!=='COMPLETED'&&row.state!=='REFUNDED'&&!!tarotChart;
 const spreadReveal=row?.tarotSpread?spreadCards(row.tarotSpread,tarotChart):undefined;
 const ritualRequestId=row?.id;
 useEffect(()=>{
  if(!ritualEligible||!ritualRequestId)return;
  setRitualGate({id:ritualRequestId,done:tarotRitualCompleted(ritualRequestId)});
 },[ritualEligible,ritualRequestId]);
 const finishRitual=useCallback(()=>{if(ritualRequestId)setRitualGate({id:ritualRequestId,done:true});},[ritualRequestId]);
 // 결제 전에는 챕터가 하나도 없다 — "0 / N개 챕터 저장됨"·진행률·목차("준비 중")를 그리면 결제가 끝난 화면처럼 보인다.
 const locale=row?.locale||siteLocale;
 const copy=readingCopy(locale);
 const stateCopy=resultStateCopy(locale);

 const soundControl=row?.paid && row.state!=='REFUNDED' && locale==='ko'
  ? <ReadingSoundtrack/> : null;
 const needsSupport=!!row?.paid&&row.state!=='COMPLETED'&&row.state!=='REFUNDED'&&!row.recovery?.canRetryNow&&['GENERATION_REVIEW_REQUIRED','AUTOMATIC_RECOVERY_STOPPED','ASK_LIMITED_REVIEW_REQUIRED','PAYMENT_NOT_ACTIVE'].includes(row.errorCode||'');
 const supportLink=needsSupport?<p><a href={resolveCheckoutPolicyHrefs(row?.locale||'ko').support}>{locale==='ko'?'주문번호로 상담 문의하기':chromeCopy(locale).contact}</a></p>:null;
  const askReading=!!row?.consultation?.questions?.length;
 const unpaid=!!row&&!row.paid&&row.state!=='REFUNDED';
 const interpreting=!!row?.paid&&['PAID','GENERATING'].includes(row.state)&&!row.errorCode&&!row.recovery?.canRetryNow&&!error;
 // A paid reading the server is still writing or resumes by itself (a transient poll error, FORTUNE_FAILED awaiting the automatic retry)
 // keeps its waiting film mounted so it does not restart from the poster; the status and error copy render below it (2026-11-25).
 const serverWorking=!!row?.paid&&['PAID','GENERATING','FORTUNE_FAILED'].includes(row.state)&&!row.recovery?.canRetryNow&&!['GENERATION_REVIEW_REQUIRED','AUTOMATIC_RECOVERY_STOPPED','ASK_LIMITED_REVIEW_REQUIRED','DELIVERY_REFUND_PENDING','PAYMENT_NOT_ACTIVE'].includes(row.errorCode||'');
 // While a paid reading is written the buyer may leave: the completion mail and My readings carry it, so the card says so (2026-11-23).
 const waitedFor=useRef("");
 useEffect(()=>{if(interpreting && row)waitedFor.current=row.id;},[interpreting,row]);
 const justCompleted=row?.state==="COMPLETED" && row.paid && waitedFor.current===row.id;
 const loading=interpreting||serverWorking?<ReadingLoading stage={row!.manifest.length>0&&row!.chapters.length===row!.manifest.length?'verifying':'generating'} saved={row!.chapters.length} total={row!.manifest.length} product={row!.product} locale={row!.locale} leaveNote={paymentSurface==='toss'?undefined:row!.state==='FORTUNE_FAILED'?stateCopy.serverResume:interpreting?questionMemoCopy(row!.locale).leaveOk:undefined} compact={row!.chapters.length>0} manifest={row!.manifest} timing arrived={row!.chapters.length>0&&(row!.locale||'ko')==='ko'&&row!.manifest[0]&&!row!.consultation?.spirit&&!row!.consultation?.questionSky?{saved:row!.chapters.length,href:`#chapter-${row!.manifest[0].id}`,title:row!.manifest[0].title,summary:row!.chapters[0]?.summary}:undefined} libraryHref={paymentSurface==='toss'?undefined:`/records/?source=yeongnyangi&lang=${siteLocale}`}/>:null;
 if(row?.consultation?.spirit||row?.consultation?.questionSky)return <section className={styles.reader}>
  {row.paid&&row.chapters.length>0&&(paymentSurface==='toss'||(row.locale||'ko')==='ko')&&<p role="note" data-ai-result-note>{YEONGNYANGI_AI_RESULT_NOTE}</p>}
  {row.paid&&row.state!=='REFUNDED'&&row.state!=='COMPLETED'&&<FishReceipt product={row.product} locale={row.locale}/>}
  {loading}
  {soundControl}
  <SpiritResult row={row} onRow={setRow} paymentSurface={paymentSurface} {...(paymentSurface === "toss" ? {onFollowupStart:startTossFollowup,onFollowupResult:finishTossFollowup,onFollowupError:failTossFollowup} : {})}/>
  {row.state==='COMPLETED'&&<>{row.paid&&<FishReceipt product={row.product} locale={row.locale}/>}{shouldInvitePaidReview(row)&&<ReviewRewardBanner afterResult brand="yeongnyangi" locale={row.locale||'ko'} reviewProductId="yeongnyangi"/>}<ResultBenefits requestId={row.id} locale={row.locale||'ko'}/><ResultBridge row={row} locale={row.locale} paymentSurface={paymentSurface}/><ImageReport key={`report-${row.id}`} row={row}/><ResultSharing key={row.id} row={row}/>{row.paid&&(row.locale||'ko')==='ko'&&<KakaoSendToMe key={`kakao-${row.id}`} source="yeongnyangi" id={row.id}/>}<RecommendationResult service={row.product.id} locale={row.locale} brand="yeongnyangi" practiceTags={chapterAdviceTopics(row.chapters)}/></>}
  {row.state==='REFUNDED'?<p>{autoRefundCopy(row.locale,row.errorCode)||stateCopy.refunded}</p>:!row.paid?<><p>{stateCopy.paymentRequired}</p>{payWatching&&<p role="status">{stateCopy.paymentWaiting}</p>}<button onClick={()=>window.location.reload()}>{stateCopy.checkPayment}</button>{!error&&<a className={styles.primaryAction} href={checkoutPath(row,siteLocale)}>{copy.checkout}</a>}</>:!['COMPLETED','AWAITING_FOLLOWUP'].includes(row.state)&&<>
    {row.errorCode==='DELIVERY_REFUND_PENDING'?<p role="status">{deliveryRefundCopy(row.locale)}</p>:row.recovery?.canRetryNow?<><p role="alert">{copy.recoveryStopped}</p><button className={styles.retryButton} disabled={busy} onClick={()=>void generate(row.id)}><PawPrint size={18} aria-hidden="true"/>{copy.recovery}</button></>:['GENERATION_REVIEW_REQUIRED','AUTOMATIC_RECOVERY_STOPPED','ASK_LIMITED_REVIEW_REQUIRED','DELIVERY_REFUND_PENDING'].includes(row.errorCode||'')?<><p role="status">{copy.held}</p>{paymentSurface!=='toss'&&heldRefundable(row)&&<p role="note">{heldRefundHint(row.locale)}</p>}</>:row.errorCode==='PAYMENT_NOT_ACTIVE'?<p role="alert">{copy.support}</p>:<p>{stateCopy.serverResume}</p>}
  </>}
  {supportLink}
  {error&&<><p role="alert">{row.locale&&row.locale!=='ko'?stateCopy.loadFailed:error} {stateCopy.paidWarning}</p><button className={styles.retryButton} disabled={busy} onClick={()=>void generate(row.id)}><PawPrint size={18} aria-hidden="true"/>{stateCopy.retry}</button></>}<OrderReference id={row.id} locale={row.locale}/>
 </section>;
 return <section className={styles.reader} lang={locale}>
  {row?.paid&&row.chapters.length>0&&(paymentSurface==='toss'||(row.locale||'ko')==='ko')&&<p role="note" data-ai-result-note>{YEONGNYANGI_AI_RESULT_NOTE}</p>}
  {(row || error) && <header className={row?.state==='COMPLETED' && row.chapters.length ? styles.bookCover : undefined}>
   <h1>{row?(locale==='ko'?`${row.product.name} · ${row.product.fishName}`:`${localizedSystem(row.product.readingKind==='single'?row.product.domain:'fusion',locale)} · ${localizedTier(row.product.fishId,locale)}`):stateCopy.result}</h1>
   {row?.state==='COMPLETED' && row.paid && row.chapters.length>0 && <>
    {row.completedAt && !Number.isNaN(Date.parse(row.completedAt)) && <time className={styles.coverDate} dateTime={row.completedAt}>{new Date(row.completedAt).toLocaleDateString(locale)}</time>}
    {row.consultation?.relationship?.participants?.self && <p className={styles.coverMeta}>{row.consultation.relationship.participants.self}</p>}
    {row.consultation?.question && <p className={styles.coverQuestion}>{row.consultation.question}</p>}
    {justCompleted?<YeongnyangiRoomScene domain={row.product.readingKind === "single" ? row.product.domain : "fusion"} shot="complete"/>:<ReportIllustration scene="cover" header/>}{locale==='ko'&&row.manifest[0]&&<a className={`${styles.primaryAction} ${styles.coverAction}`} href={`#chapter-${row.manifest[0].id}`} suppressHydrationWarning data-cd-copy="yn.reading.open">첫 장 읽기</a>}</>}
  </header>}
  {/* While the paid reading is being written the waiting card leads; the order number moves below it (2026-12-06). */}
  {row&&row.state!=='COMPLETED'&&!(row.paid&&loading)&&<OrderReference id={row.id} locale={row.locale}/>}

  {row&&<QuestionConversationEntry row={row}/>}
  {!row&&!error&&<p className={styles.readingPending} role="status">{copy.loading}</p>}
  {row&&row.state==='AWAITING_DRAW'&&row.tarotSpread?<TarotCardPick row={row} spread={row.tarotSpread} siteLocale={siteLocale} onRow={setRow}/>:row&&<>
   {ritualEligible&&ritualGate?.id!==row.id?(loading||<ReadingLoading stage="generating" product={row.product} locale={row.locale}/>):ritualEligible&&!ritualGate?.done&&tarotChart?row.tarotSpread&&spreadReveal?<TarotSpreadReveal requestId={row.id} locale={row.locale} spread={row.tarotSpread} cards={spreadReveal} onComplete={finishRitual}/>:<TarotDrawRitual requestId={row.id} chart={tarotChart} locale={row.locale} onComplete={finishRitual}/>:<>
   {loading}
  {soundControl}
   <div id="reading-progress" className={styles.progress} data-state={row.state} hidden={interpreting&&!row.correction}>
     <div>{row.correction&&<p role="status">{row.correction.reason}</p>}{!unpaid&&!interpreting&&row.state!=='REFUNDED'&&!(row.errorCode==='DELIVERY_REFUND_PENDING'&&askReading)&&<p>{row.state==='COMPLETED'?copy.complete:askReading?stateCopy.answering:stateCopy.saved(row.chapters.length,row.manifest.length)}</p>}
      {/* The waiting card draws the chapter graph itself; one progress display is enough (2026-11-25). */}{!unpaid&&!(loading&&row.manifest.length>0)&&<progress value={row.chapters.length+(row.state==='COMPLETED'?1:0)} max={row.manifest.length+1} aria-label={askReading?stateCopy.answerProgress:stateCopy.progress}/>}
     {row.paid&&!interpreting&&row.state!=='REFUNDED'&&row.state!=='COMPLETED'&&(row.errorCode==='DELIVERY_REFUND_PENDING'?<p role="status">{deliveryRefundCopy(row.locale)}</p>:row.recovery?.canRetryNow?<><p role="alert">{stateCopy.recoveryStopped}</p><button className={styles.retryButton} disabled={busy} onClick={()=>void generate(row.id)}><PawPrint size={18} aria-hidden="true"/>{busy?stateCopy.recovering:copy.recovery}</button></>:['GENERATION_REVIEW_REQUIRED','AUTOMATIC_RECOVERY_STOPPED','ASK_LIMITED_REVIEW_REQUIRED','DELIVERY_REFUND_PENDING'].includes(row.errorCode||'')?<><p role="status">{stateCopy.reviewRequired}</p>{paymentSurface!=='toss'&&heldRefundable(row)&&<p role="note">{heldRefundHint(row.locale)}</p>}</>:<p role="status">{row.errorCode==='PAYMENT_NOT_ACTIVE'?copy.support:row.chapters.length===row.manifest.length?copy.reviewing:copy.generating}</p>)}
     {row.state==='REFUNDED'&&<p>{autoRefundCopy(row.locale,row.errorCode)||stateCopy.refunded}</p>}
     {(row.state==='REFUNDED'||row.errorCode==='DELIVERY_REFUND_PENDING')&&paymentSurface!=='toss'&&<p><a className={styles.libraryLink} href={`/records/?source=yeongnyangi&lang=${siteLocale}`}>{copy.library}</a></p>}
     {!row.paid&&row.state!=='REFUNDED'&&<><p>{stateCopy.unpaid}</p>{payWatching&&<p role="status">{stateCopy.paymentWaiting}</p>}<button onClick={()=>window.location.reload()}>{stateCopy.checkPayment}</button>{!error&&<a className={styles.primaryAction} href={checkoutPath(row,siteLocale)}>{copy.checkout}</a>}</>}
    </div>
   </div>
   {supportLink}
   {/* The progress card leads; the question follows as a folded memo. Once a chapter is saved the memo moves into the reading's opening (2026-11-23). */}
   {row.state!=='COMPLETED'&&!row.chapters.length&&<QuestionMemo row={row} context/>}
   {!unpaid&&<><FusionBookIntroduction row={row}/><ReadingBook row={row}/><FusionBookExtras row={row}/></>}
   {row.conversation&&<QuestionConversation row={row} onRow={setRow}/>}
   {row.state==='COMPLETED'&&<SummaryReportView row={row}/>}
   {row.state==='COMPLETED'&&<ResultBenefits requestId={row.id} locale={row.locale||'ko'}/>}
   {row.state==='COMPLETED'&&<>{shouldInvitePaidReview(row)&&<ReviewRewardBanner afterResult brand="yeongnyangi" locale={row.locale||'ko'} reviewProductId="yeongnyangi"/>}<ResultBridge row={row} locale={row.locale} paymentSurface={paymentSurface}/><ImageReport key={`report-${row.id}`} row={row}/><ResultSharing key={row.id} row={row}/>{row.paid&&(row.locale||'ko')==='ko'&&<KakaoSendToMe key={`kakao-${row.id}`} source="yeongnyangi" id={row.id}/>}<RecommendationResult service={row.product.id} locale={row.locale} brand="yeongnyangi" practiceTags={chapterAdviceTopics(row.chapters)}/><OrderReference id={row.id} locale={row.locale}/></>}
   {row.paid&&row.state!=='REFUNDED'&&<><ReadingIdentity product={row.product} locale={row.locale}/><FishReceipt product={row.product} locale={row.locale}/></>}
   </>}
  </>}
  {error&&!row&&requestId.current?<RecoveryNotice message={locale==='ko'?error:stateCopy.loadFailed} locale={locale} busy={busy} onRetry={()=>{setError('');setReload(n=>n+1);}}/>:error&&<p role="alert">{locale==='ko'?error:requestId.current?stateCopy.loadFailed:stateCopy.notFound} {stateCopy.paidWarningKnown}</p>}
  {row&&<p>{copy.language}: {readingLanguageNames[row.locale || 'ko']}</p>}
  {/* 2-7: while the paid reading is written, the order number moves here in small type; the arrived chapters lead. */}
  {row&&row.paid&&loading&&row.state!=='COMPLETED'&&!row.consultation?.spirit&&!row.consultation?.questionSky&&<OrderReference id={row.id} locale={row.locale} quiet/>}
  {!row&&requestId.current&&<OrderReference id={requestId.current} locale={siteLocale}/>}
  <a className={styles.libraryReport} href={'/records/?source=yeongnyangi&lang='+siteLocale}>{copy.library}</a>
 </section>;
}
