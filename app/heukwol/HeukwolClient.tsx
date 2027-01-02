'use client';
import FateWarningEpisode from './FateWarningEpisode';
import {useCallback,useEffect,useRef,useState} from 'react';
import ProfileForm,{type ProfileInputDraft} from '@/app/yeongnyangi/_components/ProfileForm';
import SavedBirthProfilePicker from '@/app/components/SavedBirthProfilePicker';
import {PurchaseSummary} from '@/app/components/purchase-flow/PurchaseFacts';
import {useServerPrice} from '@/app/hooks/useServerPrice';
import {authFetch} from '@/app/_lib/auth-client';
import {readDestinyProfileAccountId,normalizeDestinyProfileCard,consumeSeoLandingProfile,type DestinyProfileCard} from '@/app/_lib/profile-card-storage';
import {selectedBirthProfileSeed} from '@/app/_lib/ai-prefill-seed';
import {clearLoginWallDraft,keepLoginWallDraft,loginHrefForCurrentPage,takeLoginWallDraft,mergeDraftShape} from '@/app/_lib/login-wall-draft';
import {runPaidAccessGate,resolveSnapshotPassVerdict} from '@/app/_lib/billing-client';
import {resolveServerFeaturePricing} from '@/lib/payment/server-feature-pricing';
import {FLOW_V2} from '@/lib/flow-v2/flags.mjs';
import PaymentSheet,{type PaymentSheetGateArgs} from '@/app/consultations/[slug]/_flow-v2/PaymentSheet';
import checkoutEntry from '@/js/core/checkout-entry.js';
import HeukwolResult from './HeukwolResult';
import GenerationProgress from '@/components/fortune/GenerationProgress';
import ResultNextSteps from '@/components/fortune/ResultNextSteps';
import { HeukwolV3Partial } from './v3/HeukwolV3Result';
import type {HeukwolState} from './types';
import styles from './heukwol.module.css';

const FEATURE='heukwol-warning-consultation';
const RECEIPT_RETRY_DELAYS=[1000,2500,5000];
const INPUT_ERRORS=new Set(['INVALID_REQUEST','INVALID_INPUT','INVALID_QUESTION','PROFILE_REQUIRED','BIRTH_TIME_REQUIRED']);
type Input={profileId:string;year:number;question:string;requestId:string};
type Pricing={cost:number;amountKRW:number;displayPrice:string};
type ApiError=Error&{code?:string;status?:number};
type LoginDraft={account:string;year:number;question:string;profile?:ProfileInputDraft};
const blankProfile:ProfileInputDraft={name:'',gender:'',date:'',calendar:'',time:'',place:''};
// 생성이 종결 실패로 닫히면 서버가 결제·이용권을 자동 환불한다. 진행 단계마다 안내를 나눈다.
const REFUND_NOTICE={
 refunded:'상담서를 완성하지 못해 결제·이용권을 자동으로 되돌렸어요. 처리 내역은 보관함에서 확인할 수 있어요.',
 pending:'상담서를 완성하지 못해 결제·이용권 자동 환불을 진행하고 있어요. 처리 상태는 보관함에서 확인할 수 있어요.',
 manual_review:'상담서를 완성하지 못했고 자동 환불을 마무리하지 못했어요. 운영자가 결제·이용권 복원을 확인하고 있어요.',
} as const;
// 2026-11-19 R6 다시 시도 우선: 일시 장애로 멈춘 상담은 서버가 환불하지 않고 보류한다(retry.available).
// 고객이 무료 다시 시도 또는 환불 요청을 고른다. 기한(일수·날짜)은 화면에서 약속하지 않는다.
// 생성 중 안내(2026-12-03 문구 확정). 창을 닫아도 서버 큐가 이어 쓰고 보관함에 저장한다.
const LEAVE_NOTICE='창을 닫아도 괜찮아요. 완성되면 보관함(/records/)에 저장되고 알림을 보내 드려요.';
const RETRY_NOTICE='상담서 작성이 중간에 멈췄어요. 완성된 장은 그대로 두고 남은 장만 다시 써 드려요. 추가 결제·차감은 없어요.';
// 서버의 일반 500 본문은 영문 고정이다. 고객에게는 한국어 안내와 문의용 번호만 보여 준다.
function serverMessage(data:{message?:string;code?:string;requestId?:string;error?:{requestId?:string}}){
 if(String(data.code||'')!=='INTERNAL_SERVER_ERROR')return data.message||'';
 const ref=String(data.requestId||data.error?.requestId||'').slice(0,40);
 return `일시적인 오류가 생겼어요. 잠시 후 다시 시도해 주세요.${ref?` (문의 번호 ${ref})`:''}`;
}
async function api(path:string,body?:unknown){
 const response=await authFetch(`/api/heukwol/${path}`,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 const data=await response.json();if(!response.ok)throw Object.assign(new Error(serverMessage(data)||'상담 정보를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'),{code:String(data.code||''),status:response.status});return data;
}
export default function HeukwolClient(){
 const [year,setYear]=useState(()=>Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Seoul',year:'numeric'}).format(new Date())));
 const firstYear=useRef(year),[question,setQuestion]=useState(''),[pricing,setPricing]=useState<Pricing|null>(null);
 const [profile,setProfile]=useState<DestinyProfileCard|null>(null);
 const [hasProfiles,setHasProfiles]=useState<boolean|null>(null);
 const [editor,setEditor]=useState<'auto'|'choose'|'create'|'edit'>('auto');
 const [initialDraft,setInitialDraft]=useState<ProfileInputDraft>();
 const [draftUnavailable,setDraftUnavailable]=useState(false);
 const [ready,setReady]=useState(false);
 const seed=profile&&selectedBirthProfileSeed(profile);
 const profileId=seed?.profileId||'';
 const editing=editor==='edit';
 const adding=editing||editor==='create'||(editor==='auto'&&hasProfiles===false);
 const complete=Boolean(profileId&&seed?.gender&&seed.birthDate&&seed.birthTime&&!seed.birthTimeUnknown);
 const calendar=seed?.calendarType==='lunar'?(seed.isLeapMonth?'음력 윤달':'음력'):'양력';
 const profileLabel=[seed?.name,seed?.gender==='male'?'남성':seed?.gender==='female'?'여성':'',calendar,seed?.birthDate,seed?.birthTime].filter(Boolean).join(' · ');
 const editorProfile=editing&&profile&&seed?{
  ...profile,birthTime:seed.birthTime,gender:seed.gender==='male'?'M':seed.gender==='female'?'F':'',
  calendarType:seed.isLeapMonth?'lunar_leap':seed.calendarType,
 }:undefined;
 const [state,setState]=useState<HeukwolState|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[showForm,setShowForm]=useState(false);
 // 개인 결과·생성 화면(?result=)은 색인하지 않는다. 랜딩(/heukwol/)의 index·canonical 은 그대로 두고, 결과를 여는 동안만 noindex 메타를 더한다(서로 다른 robots 지시는 더 엄격한 쪽이 적용된다).
 const [resultView,setResultView]=useState('');
 const hasReport=Boolean(state?.report);
 const [priceFailed,setPriceFailed]=useState(false);
 const storePrice=useServerPrice({featureKey:FEATURE});
 const usesStore=storePrice.source==='google-play';
 const priceLabel=(usesStore?storePrice.label:pricing?.displayPrice)||(priceFailed?'가격 조회 실패':'가격 확인 중');
 const priceReady=!!pricing&&(!usesStore||!!storePrice.label);
 // 결제가 확인된 뒤 첫 장이 저장되기 전까지 보이는 생성 화면. 질문 입력 폼으로 돌아가지 않게 한다.
 const [paid,setPaid]=useState(false);
 const operation=useRef(0),mounted=useRef(true),pending=useRef<Input|null>(null),owner=useRef(''),flight=useRef(false),authEpoch=useRef(0),sheetOpen=useRef(false);
 // latest: 화면에 보인 마지막 상태. looping/following: 이어쓰기 루프와 그 직전 상태 조회가 하나만 돌게 하는 가드.
 const latest=useRef<HeukwolState|null>(null),looping=useRef(0),following=useRef(false);
 const delivery=useRef<{requestId:string;account:string;epoch:number;promise:Promise<boolean>}|null>(null);
 const capture=()=>{const account=readDestinyProfileAccountId(),epoch=authEpoch.current;return ()=>mounted.current&&epoch===authEpoch.current&&account===readDestinyProfileAccountId();};
 const validOwner=useCallback(()=>mounted.current && owner.current===readDestinyProfileAccountId(),[]);
 const receive=useCallback(async(initial:HeukwolState)=>{
  const ticket=++operation.current;let current=initial,misses=0;
  const isCurrent=()=>validOwner() && ticket===operation.current;
  looping.current=ticket;
  try{
   while(isCurrent()){
    latest.current=current;setState(current);setShowForm(true);
    if(current.id){
     clearLoginWallDraft(FEATURE);
     const url=new URL(location.href);url.searchParams.set('result',current.id);
     if(url.hash==='#heukwol-profile'||url.hash==='#heukwol-story')url.hash='';
     history.replaceState(history.state,'',url);
    }
    if(current.status!=='generating')break;
    if(document.visibilityState==='hidden'||!navigator.onLine){setMessage('완성된 장은 저장했어요. 화면으로 돌아오면 이어서 작성해요.');break;}
    await new Promise(resolve=>setTimeout(resolve,1200*(misses+1)));if(!isCurrent())return;
    try{current=await api('continue',{id:current.id});if(misses)setMessage('');misses=0;}
    catch(e){
     const {code,status}=e as ApiError;
     // 종결 실패는 서버가 닫은 상태(다시 시도 보류 또는 환불)를 다시 읽어 그 안내로 바꾼다.
     if(code==='HEUKWOL_DELIVERY_FAILED'){const id=current.id;current=await api(`result?id=${encodeURIComponent(id)}`);continue;}
     // 일시 장애(5xx·네트워크·진행 상태 경합)는 생성 화면을 유지한 채 몇 번 더 이어 간다. 서버 복구 cron 도 같은 상담을 이어 쓴다.
     if(status&&status<500&&code!=='EXECUTION_CHANGED'||++misses>3)throw e;
     setMessage('연결을 다시 확인하고 있어요. 완성된 장은 보관돼 있어요.');
    }
   }
  }finally{if(looping.current===ticket)looping.current=0;}
 },[validOwner]);
 // 승인된 주문 복구는 PG 창 응답을 기다리는 start()와 독립적으로 시작한다.
 // 복구 폴링·수동 재개·뒤늦은 PG 콜백은 같은 요청의 실행 하나를 공유한다.
 const deliver=useCallback((input:Input)=>{
  const account=readDestinyProfileAccountId(),epoch=authEpoch.current,existing=delivery.current;
  if(existing?.requestId===input.requestId&&existing.account===account&&existing.epoch===epoch)return existing.promise;
  const current=()=>mounted.current&&epoch===authEpoch.current&&account===readDestinyProfileAccountId();
  setShowForm(true);setPaid(true);setMessage('상담을 준비하고 있어요. 완성된 장은 차례로 저장해요.');
  const promise=(async()=>{
   for(let attempt=0;current();attempt++){
    let started:HeukwolState;
    try{started=await api('start',input);}
    catch(error){
     const {code,status}=error as ApiError;
     if(code!=='PAYMENT_REQUIRED'||(status!==402&&status!==503))throw error;
     if(!current())return false;
     if(attempt>=RECEIPT_RETRY_DELAYS.length)throw new Error('이 주문의 이용 내역을 아직 확인하지 못했어요. 잠시 후 같은 주문으로 다시 확인해 주세요.');
     setMessage('이 주문의 이용 내역을 확인한 뒤 상담을 이어갈게요.');
     await new Promise(resolve=>setTimeout(resolve,RECEIPT_RETRY_DELAYS[attempt]));
     continue;
    }
    if(!current())return false;
    setMessage('');
    await receive(started);return current();
   }
   return false;
  })().catch(error=>{
   if(delivery.current?.promise===promise)delivery.current=null;
   // 입력을 고쳐야 하는 거절(4xx)만 폼으로 돌린다. 일시 장애는 생성 화면에서 같은 요청으로 다시 시도한다.
   if(current()&&INPUT_ERRORS.has((error as ApiError).code||''))setPaid(false);
   throw error;
  });
  delivery.current={requestId:input.requestId,account,epoch,promise};return promise;
 },[receive]);
 // 탭 복귀·재방문·이어서 작성하기: 서버의 현재 상태를 읽고 생성 중이면 같은 루프로 이어 쓴다. 이미 돌고 있으면 새로 시작하지 않는다.
 const follow=useCallback(async(id:string)=>{
  if(following.current||looping.current)return;following.current=true;const current=capture();setBusy(true);setMessage('');
  try{const data=await api(`result?id=${encodeURIComponent(id)}`);if(current())await receive(data);}
  catch(e){if(current())setMessage((e as Error).message);}
  finally{if(current()){following.current=false;if(!flight.current)setBusy(false);}}
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[receive]);
 const loadPrice=useCallback(async()=>{
  setPriceFailed(false);
  try { const data=await api('pricing'); if(!data.pricing?.displayPrice)throw Error('Missing price'); if(mounted.current)setPricing(data.pricing); }
  catch { if(mounted.current)setPriceFailed(true); }
 },[]);
 useEffect(()=>{
  mounted.current=true;owner.current=readDestinyProfileAccountId();
  // 새로고침·뒤로 가기·결제 리다이렉트 뒤 재방문: 완성본은 그대로 보여 주고, 생성 중이면 자동으로 이어 쓴다.
  const url=new URL(location.href),id=url.searchParams.get('result');
  if(id){setShowForm(true);setResultView(id);void follow(id);}
  else{
   void loadPrice();
   const draft=takeLoginWallDraft<LoginDraft>(FEATURE);
   // 상품 화면(FLOW_V2)이 넘긴 한 번짜리 프로필 인계(cd:seo-landing-entry:v1, path·10분·계정 일치). 읽으면 지워진다.
   // 로그인 벽에서 작성하던 초안이 있으면 그 초안이 우선한다.
   const handoff=consumeSeoLandingProfile(url.pathname);
   let restored=false;
   if(draft){
    clearLoginWallDraft(FEATURE);
    if(!draft.account||draft.account===owner.current){
     restored=true;
     if(Number.isInteger(draft.year)&&draft.year>=firstYear.current&&draft.year<firstYear.current+10)setYear(draft.year);
     if(typeof draft.question==='string')setQuestion(draft.question.slice(0,3000));
     if(draft.profile){setInitialDraft(mergeDraftShape(blankProfile,draft.profile));setEditor('create');}
     setShowForm(true);setMessage('작성하던 내용을 불러왔어요. 상담 정보를 확인해 주세요.');
    }
   }
   if(handoff&&!restored){
    const handed=selectedBirthProfileSeed(handoff);
    // 저장한 프로필을 골라 왔으면 그 프로필을 선택해 두고, 직접 입력했으면 새 프로필 입력칸에 채워 둔다(흑월은 저장된 프로필로만 상담한다).
    if(handed.profileId){setProfile(prev=>prev||handoff);setEditor('choose');}
    else{
     setInitialDraft(mergeDraftShape(blankProfile,{name:handed.name,gender:handed.gender==='male'?'M':handed.gender==='female'?'F':'',
      date:handed.birthDate,time:handed.birthTimeUnknown?'':handed.birthTime,calendar:handed.isLeapMonth?'lunar_leap':handed.calendarType==='lunar'?'lunar':'solar',place:''}));
     setEditor('create');
    }
    setShowForm(true);
   }
   // Direct links from service cards bypass the story. Its own CTA still scrolls
   // within the page, so the reader can go back to the previous panel.
   if(url.hash==='#heukwol-profile'||(!url.hash&&url.searchParams.get('consult')==='1'))setShowForm(true);
  }
  setReady(true);
  const changed=()=>{
   if(owner.current===readDestinyProfileAccountId())return;
   operation.current++;authEpoch.current++;owner.current=readDestinyProfileAccountId();
   pending.current=null;delivery.current=null;flight.current=false;latest.current=null;looping.current=0;following.current=false;
   setState(null);setPaid(false);setProfile(null);setInitialDraft(undefined);setEditor('auto');setDraftUnavailable(false);
   setYear(firstYear.current);setQuestion('');setBusy(false);clearLoginWallDraft(FEATURE);
   const result=new URL(location.href).searchParams.get('result');
   setResultView(result||'');
   setMessage(result?'계정이 변경되었어요. 구매한 계정에서 다시 확인해 주세요.':'계정이 변경되었어요. 프로필을 다시 선택해 주세요.');
  };
  window.addEventListener('storage',changed);window.addEventListener('focus',changed);window.addEventListener('cd:auth-changed',changed);
  return()=>{mounted.current=false;operation.current++;authEpoch.current++;following.current=false;window.removeEventListener('storage',changed);window.removeEventListener('focus',changed);window.removeEventListener('cd:auth-changed',changed);};
 },[follow,loadPrice]);
 // 결제 복귀로 긴 서장이 사라지면 새 화면의 시작에서 상태를 읽을 수 있게 한다.
 useEffect(()=>{
  if(!showForm)return;
  const anchor=hasReport&&location.hash?document.getElementById(location.hash.slice(1)):null;
  const section=anchor||document.getElementById(hasReport?'heukwol-consultation':'heukwol-profile');
  section?.focus({preventScroll:true});section?.scrollIntoView?.({block:'start'});
 },[showForm,hasReport]);
 useEffect(()=>{
  // 숨은 탭·오프라인에서 멈춘 생성을 복귀·온라인·bfcache 복원 때 이어 쓴다(네오 결과 화면과 같은 이벤트).
  const wake=(event:Event)=>{
   if(event.type==='pageshow'&&!(event as PageTransitionEvent).persisted)return;
   const shown=latest.current;
   if(document.visibilityState==='hidden'||!navigator.onLine||flight.current)return;
   if(shown?.status==='generating'&&shown.id)void follow(shown.id);
   else if(!shown&&resultView)void follow(resultView);
  };
  document.addEventListener('visibilitychange',wake);window.addEventListener('online',wake);window.addEventListener('pageshow',wake);
  return()=>{document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake);window.removeEventListener('pageshow',wake);};
 },[follow,resultView]);
 useEffect(()=>{
  const handler=async(descriptor:{args?:Record<string,unknown>})=>{
   const raw=descriptor.args?.payload;if(typeof raw!=='string')return false;
   let input:Input;try{input=JSON.parse(raw) as Input;}catch{return false;}
   // FLOW_V2: 시트가 열린 동안(게이트 진행 포함)은 start() 가 flight 를 풀었어도 진행 중인 주문이다 — 다른 주문의 복귀가 끼어들지 못한다.
   if(!input?.requestId||(flight.current||sheetOpen.current)&&pending.current?.requestId!==input.requestId)return false;
   return runPaid(input);
  };
  checkoutEntry.registerPaidResumeHandler('heukwol',handler);
  return()=>{checkoutEntry.unregisterPaidResumeHandler('heukwol',handler);};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[deliver]);
 // 결제가 확인된 요청을 시작한다. 결제 복귀와 생성 화면의 다시 시도하기가 같이 쓰며, 결제창은 다시 열지 않는다.
 async function runPaid(input:Input){
  flight.current=true;owner.current=readDestinyProfileAccountId();const current=capture();pending.current=input;setBusy(true);
  try{return await deliver(input);}catch(e){if(current())setMessage((e as Error).message);return false;}finally{if(current()){flight.current=false;setBusy(false);}}
 }
 function loginWithDraft(entry?:ProfileInputDraft){
  const draft:LoginDraft={account:owner.current,year,question,profile:entry};
  if(!keepLoginWallDraft(FEATURE,draft)){setDraftUnavailable(true);return;}
  window.location.assign(loginHrefForCurrentPage());
 }
 function chooseProfile(card:DestinyProfileCard|null){
  setProfile(normalizeDestinyProfileCard(card));setInitialDraft(undefined);setEditor(card?'choose':'create');setMessage('');
 }
 // FLOW_V2(STEP 5b): prepare 성공 뒤 게이트 대신 한 장 결제 시트를 연다. 시트 혜택은 로컬 스냅샷만 본다(진입 서버 조회 금지 ②).
 // 시트의 [결제하기]가 아래 start() 와 같은 게이트 인자 + 사용자가 고른 결제 모드로 runPaidAccessGate 를 부르고,
 // 성공하면 결제 복귀·다시 시도와 같은 runPaid(input) 로 이어 간다.
 const [sheet,setSheet]=useState<{input:Input;price:Pricing;passCanUse:boolean}|null>(null);
 useEffect(()=>{sheetOpen.current=Boolean(sheet);},[sheet]);
 async function prepareSheet():Promise<PaymentSheetGateArgs|null>{
  const input=sheet?.input;if(!sheet||!input||pending.current?.requestId!==input.requestId||!validOwner()){setSheet(null);return null;}
  return {featureKey:FEATURE,requireRecordedPass:true,profileId:input.profileId,reason:'흑월의 경고',requestId:input.requestId,cost:sheet.price.cost,amountKRW:sheet.price.amountKRW,
   resume:{kind:'heukwol',action:'start',args:{payload:JSON.stringify(input)}}};
 }
 function sheetResult(gate:Awaited<ReturnType<typeof runPaidAccessGate>>):'done'|string{
  const input=sheet?.input;
  if(!input||pending.current?.requestId!==input.requestId||!validOwner()){setSheet(null);return 'done';}
  if(!gate.ok)return gate.error?.message||'결제가 완료되지 않았어요.';
  setSheet(null);void runPaid(input);return 'done';
 }
 const sheetPricing=sheet?(()=>{const base=resolveServerFeaturePricing({featureKey:FEATURE});return base?{...base,cost:sheet.price.cost,amountKRW:sheet.price.amountKRW}:null;})():null;
 async function start(){
  if(flight.current||adding||!complete||!priceReady||state||paid||resultView||!validOwner())return;
  flight.current=true;owner.current=readDestinyProfileAccountId();const current=capture();setBusy(true);setMessage('');
  try{
   const same=pending.current?.profileId===profileId && pending.current?.year===year && pending.current?.question===question;
   const input:Input=same?pending.current!:{profileId,year,question,requestId:`heukwol-${crypto.randomUUID()}`};pending.current=input;
   let prepared;
   try{prepared=await api('prepare',input);}
   catch(error){if(current()&&(error as ApiError).status===401){loginWithDraft();return;}throw error;}
   if(!current())return;
   if(prepared.id){await receive(prepared);return;}
   const price=prepared.pricing as Pricing;setPricing(price);
   if(FLOW_V2){setSheet({input,price,passCanUse:resolveSnapshotPassVerdict({featureKey:FEATURE,cost:price.cost,amountKRW:price.amountKRW}).coversNow});return;}
   const gate=await runPaidAccessGate({featureKey:FEATURE,requireRecordedPass:true,profileId,reason:'흑월의 경고',requestId:input.requestId,cost:price.cost,amountKRW:price.amountKRW,
    resume:{kind:'heukwol',action:'start',args:{payload:JSON.stringify(input)}}});
   if(!current()||pending.current?.requestId!==input.requestId)return;if(!gate.ok)throw new Error(gate.error?.message||'결제가 완료되지 않았어요.');
   await deliver(input);
  }catch(e){if(current())setMessage((e as Error).message);}finally{if(current()){flight.current=false;setBusy(false);}}
 }
 async function resume(){if(!state||flight.current)return;await follow(state.id);}
 // 무료 다시 시도: 상담 id 만 보낸다. 서버가 같은 상담을 다시 열면 같은 이어쓰기 루프로 남은 장을 받는다. 결제창·차감 없음.
 async function retryFree(){
  if(!state?.id||flight.current)return;const id=state.id;flight.current=true;const current=capture();setBusy(true);setMessage('');
  try{const data=await api('retry',{id});if(current())await receive(data);}
  catch(e){if(current()){setMessage((e as Error).message);const data=await api(`result?id=${encodeURIComponent(id)}`).catch(()=>null);if(data&&current()){latest.current=data;setState(data);}}}
  finally{if(current()){flight.current=false;setBusy(false);}}
 }
 // 다시 시도 대신 환불 요청: 상담 id 만 보낸다. 서버가 기존 환불 경로로 1회 정산하고 환불 진행 상태를 돌려준다.
 async function refundInstead(){
  if(!state?.id||flight.current)return;const id=state.id;flight.current=true;const current=capture();setBusy(true);setMessage('');
  try{const data=await api('refund-request',{id});if(current()){latest.current=data;setState(data);}}
  catch(e){if(current())setMessage((e as Error).message||'환불 요청을 전하지 못했어요. 잠시 뒤 다시 눌러 주세요.');}
  finally{if(current()){flight.current=false;setBusy(false);}}
 }
 const viewingOrder=Boolean(state||paid||resultView);
 const questionLength=question.trim().length;
 const nextHint=adding?'출생 정보를 저장하면 다음 단계로 이어져요.':
  !profile?'상담할 프로필을 선택해 주세요.':
  !complete?'성별과 태어난 시간을 확인해 주세요.':
  questionLength<12?'상담할 내용을 '+(12-questionLength)+'자 더 적어 주세요.':'';
 return <main id="heukwol-consultation" tabIndex={-1} className={styles.page} lang="ko" data-cd-no-trans>
  <link rel="stylesheet" href="/styles/service-intro-fonts.css"/>
  {viewingOrder&&<meta name="robots" content="noindex, nofollow"/>}
  <nav className={styles.nav} aria-label="상담 이동">
   <a href="/ggulggul/" suppressHydrationWarning data-cd-copy="guide.heukwol.home">꿀꿀 운세 홈</a>
   <a href="/records/" suppressHydrationWarning data-cd-copy="guide.heukwol.archive">내 보관함</a>
  </nav>
  {state?.report?<><HeukwolResult report={state.report} isCurrent={validOwner}/><div className={styles.nextSteps}><ResultNextSteps catalogId="year-caution"/></div></>:<>
   {!showForm&&<FateWarningEpisode priceLabel={priceLabel} />}
   <section id="heukwol-profile" tabIndex={-1} className={styles.form}>
    {showForm&&<h1 suppressHydrationWarning data-cd-copy="guide.heukwol.title">흑월의 경고</h1>}
    {state?.status==='generating'?<>
     <GenerationProgress title="당신의 대응 상담서를 쓰고 있어요" status="다 쓴 장부터 하나씩 저장하고 있어요." description="장을 다 쓰는 대로 아래에 차례로 보여 드려요." completed={state.completedChapters} total={state.totalChapters} countUnit="장 저장" roomMaster="heukwol" progressLabel="흑월 상담서 작성 진행" leaveNotice={LEAVE_NOTICE} timing/>
     <button className={styles.primary} onClick={resume} disabled={busy}>{busy?'작성 중':'이어서 작성하기'}</button>
     <a href="/records/">보관함에서 확인하기</a>
     {state.partialChapters?.length?<HeukwolV3Partial chapters={state.partialChapters} total={state.totalChapters||27}/>:null}
    </>:state?.status==='failed'?<>
     <h2>{state.retry?.available?'상담서 작성이 잠시 멈췄어요':'상담서를 완성하지 못했어요'}</h2>
     {state.retry?.available?<>
      <p role="alert">{RETRY_NOTICE}</p>
      <p>{state.completedChapters} / {state.totalChapters}장 보관</p>
      <button className={styles.primary} onClick={retryFree} disabled={busy}>{busy?'처리 중':'다시 시도 · 추가 결제·차감 없음'}</button>
      <button type="button" className={styles.secondary} onClick={refundInstead} disabled={busy}>다시 시도 대신 환불 요청</button>
     </>:<p role="alert">{REFUND_NOTICE[state.refundStatus||'pending']}</p>}
     <a href="/records/">보관함에서 확인하기</a>
    </>:state||resultView?<>
     <h2>{busy?'구매한 상담을 확인하고 있어요':'상담을 불러오지 못했어요'}</h2>
     {busy?<progress aria-label="상담 확인 중"/>:<>
      <p>구매한 계정과 연결 상태를 확인한 뒤 같은 상담을 다시 열어 주세요.</p>
      <button className={styles.primary} onClick={()=>void follow(state?.id||resultView)}>기존 상담 다시 확인하기</button>
      {!owner.current&&<a href={loginHrefForCurrentPage()}>구매한 계정으로 로그인하기</a>}
     </>}
     <a href="/records/">보관함에서 확인하기</a>
    </>:paid?<>
     <h2>{busy?'결제 내역을 확인하고 있어요':'주문을 다시 확인해 주세요'}</h2>
     {busy?<progress aria-label="결제 확인 중"/>:<button className={styles.primary} onClick={()=>{if(pending.current&&!flight.current)void runPaid(pending.current);}}>같은 주문 다시 확인하기</button>}
     <a href="/records/">보관함에서 확인하기</a>
    </>:ready?<>
     <header className={styles.formHeading}>
      <h2 suppressHydrationWarning data-cd-copy="guide.heukwol.question">누구의 한 해를 볼까요?</h2>
      <p>사주와 자미두수로 열두 달을 살피려면 태어난 시각과 성별이 필요해요.</p>
      <p className={styles.price} aria-live="polite">{priceLabel} · 27장 · 월별 리포트와 PDF</p>
      {priceFailed&&!pricing&&<button type="button" className={styles.secondary} onClick={loadPrice}>가격 다시 확인하기</button>}
     </header>
     <div className={styles.profileEntry}>
      <SavedBirthProfilePicker locale="ko" label="상담 대상" disabled={busy} selectedProfile={profile} onHasProfilesChange={setHasProfiles}
       onClear={()=>chooseProfile(null)} onSelect={(_seed,card)=>chooseProfile(card)}/>
      {profile&&!complete&&!adding&&<p role="alert">이 프로필에 필요한 정보가 빠져 있어요. 성별과 태어난 시각을 입력하거나 다른 프로필을 선택해 주세요.</p>}
      <div className={styles.profileActions}>
       {profile&&!adding&&<button type="button" className={styles.secondary} disabled={busy} onClick={()=>setEditor('edit')}>출생 정보 수정하기</button>}
       {(!adding||hasProfiles)&&<button type="button" className={styles.secondary} disabled={busy}
        aria-expanded={adding} aria-controls="heukwol-new-profile" onClick={()=>setEditor(adding?'choose':'create')}>
        {adding?'입력 닫기':'새 프로필 만들기'}
       </button>}
      </div>
      {adding&&<div id="heukwol-new-profile" className={styles.newProfile}
       onChangeCapture={()=>{if(editor==='auto')setEditor('create');}}>
       <ProfileForm key={owner.current+(editing?profileId:'new')+(initialDraft?'-restored':'')} locale="ko" surface="paper" requireBirthTime
        initialDraft={initialDraft} editProfile={editorProfile}
        accountLabel={editing?'저장하면 다른 상담에서 사용하는 이 프로필의 정보도 바뀌어요.':!owner.current?'처음이라면 아래에 입력해 주세요. 로그인 후 이 화면에서 이어서 저장할 수 있어요.':undefined}
        onLoginDraft={loginWithDraft} onLogin={()=>loginWithDraft()}
        onSaved={card=>{
         chooseProfile(card);
         document.getElementById('heukwol-year')?.focus();
        }}/>
      </div>}
      {draftUnavailable&&<p role="alert">이 탭에서 작성한 내용을 임시 저장할 수 없어요. 로그인한 뒤 다시 입력해 주세요. <a href={loginHrefForCurrentPage()}>저장 없이 로그인하기</a></p>}
     </div>
     <label className={styles.yearField}>살펴볼 연도
      <select id="heukwol-year" value={year} disabled={busy} onChange={e=>setYear(Number(e.target.value))}>
       {Array.from({length:10},(_,i)=><option key={i} value={firstYear.current+i}>{firstYear.current+i}년</option>)}
      </select>
     </label>
     <label className={styles.questionField}>어떤 일을 겪었고, 무엇이 걱정되나요?
      <textarea value={question} onChange={e=>setQuestion(e.target.value)} disabled={busy} aria-describedby="heukwol-question-help"
       minLength={12} maxLength={3000} placeholder="예를 들어, 일이 몰리면 가까운 사람과 자주 다퉈요. 올해는 언제부터 무엇을 준비하면 좋을까요?"/>
     </label>
     <p className={styles.inputHint} id="heukwol-question-help">12~3,000자 · 현재 {questionLength}자</p>
     <p className={styles.methodNote} suppressHydrationWarning data-cd-copy="guide.heukwol.explanation">사주는 절기가 바뀌는 때를, 자미두수는 음력의 달을 기준으로 살펴요. 주의 지표는 실제 사고나 손실의 발생 확률이 아니에요.</p>
     {complete&&!adding&&<PurchaseSummary featureKey={FEATURE} className={styles.orderSummary} priceLabel={priceLabel}
      service="흑월의 경고" readers={['흑월','연이','네오']}
      before={[{label:'상담 대상',value:profileLabel},{label:'살펴볼 해',value:year+'년'}]}
      receives={['주의할 시기와 대비 방법을 담은 27장 상담서','열두 달의 실천 계획과 PDF']}/>}
     {nextHint&&<p id="heukwol-next" className={styles.nextHint}>{nextHint}</p>}
     <button className={styles.primary} disabled={busy||!priceReady||!!nextHint} onClick={start} aria-describedby={nextHint?'heukwol-next':undefined}>
      {busy?'상담 준비 중':`이용 조건 확인하기 · ${priceLabel}`}
     </button>
    </>:<p role="status" suppressHydrationWarning data-cd-copy="guide.heukwol.waiting">상담 정보를 확인하고 있어요.</p>}
    {message&&<p role="status">{message}</p>}
   </section>
   {FLOW_V2&&sheet&&sheetPricing&&<PaymentSheet open onClose={()=>setSheet(null)} productName="흑월의 경고" tierName={sheet.input.year+'년'} pricing={sheetPricing}
    eligibility={null} snapshotEligibility={{passCanUse:sheet.passCanUse}} signedIn={Boolean(owner.current)} prepare={prepareSheet} onGateResult={sheetResult}/>}
  </>}
 </main>;
}
