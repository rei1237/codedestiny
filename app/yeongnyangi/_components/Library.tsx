"use client";
import {OrderLookup} from './OrderRecovery';
import SupportDesk from './SupportDesk';
import {readingCopy} from '../_lib/reading-copy';
import {resultStateCopy} from '../_lib/result-state-copy';
import {readingLanguageNames} from '@/worker/yeongnyangi/fortune/reading-locale';
import {useReadingLanguage} from '../_lib/use-reading-language';
import {localizedSystem,localizedTier,localizedKind,consultationLocaleCopy} from '../_lib/consultation-locale-copy';
import {readingArtwork} from './ReadingIdentity';
import {useCallback,useEffect,useRef,useState,type MouseEvent} from 'react';
import {fortuneApi,FortuneApiError,loginForCurrentPage,resultPath,type FortuneSummary,type FortunePage} from '../_lib/api';
import {friendlyErrorMessage} from '@/app/_lib/friendly-error';
import {readDestinyProfileAccountId} from '@/app/_lib/profile-card-storage';
import {subscribeAuth} from '@/app/_lib/auth-store';
import styles from '../yeongnyangi.module.css';
import AccountStateCard from '@/app/components/account/AccountStateCard';
const ART={login:['/assets/yeongnyangi/original/login.webp',440,557],signup:['/assets/yeongnyangi/original/signup.webp',440,445],hero:['/assets/yeongnyangi/hero.webp',480,480]} as const;
export default function Library({paymentSurface}:{paymentSurface?:'toss'}={}){
 const {siteLocale:locale}=useReadingLanguage();
 const copy=readingCopy(locale),stateCopy=resultStateCopy(locale);
 const [cursor,setCursor]=useState<string|null>(null),[loading,setLoading]=useState(false);
 const [rows,setRows]=useState<FortuneSummary[]|null>(null),[error,setError]=useState(''),[needsLogin,setNeedsLogin]=useState(false);
 const [recovering,setRecovering]=useState(''),[recoverError,setRecoverError]=useState<{id:string;message:string}|null>(null);
 const active=useRef<AbortController|null>(null),revision=useRef(0),retryAt=useRef(0),requestedCursor=useRef<string|null>(null);
 const pages=useRef(0);
 const load=useCallback(async(next:string|null=null)=>{
  if(next&&active.current)return;
  active.current?.abort();const controller=new AbortController();active.current=controller;
  const version=++revision.current,scope=readDestinyProfileAccountId();
  requestedCursor.current=next;
  const current=()=>version===revision.current&&!controller.signal.aborted&&scope===readDestinyProfileAccountId();
  setLoading(true);setError('');setNeedsLogin(false);
  try{
   const path=`requests${next?`?cursor=${encodeURIComponent(next)}`:''}`;
   let data:FortunePage;
   try{data=await fortuneApi<FortunePage>(path,undefined,{signal:controller.signal});}
   catch(reason){
    if(!(reason instanceof FortuneApiError)||!reason.retryable||reason.retryAfterSeconds>0||reason.code==='REQUEST_TIMEOUT'||!current())throw reason;
    data=await fortuneApi<FortunePage>(path,undefined,{signal:controller.signal});
   }
   if(!current())return;
   pages.current=next?pages.current+1:1;
   setRows(previous=>next?[...new Map([...(previous||[]),...data.fortunes].map(row=>[row.id,row])).values()]:data.fortunes);
   setCursor(data.nextCursor);
  }catch(reason){
   if(!current())return;
   if(paymentSurface==='toss'){setRows(null);setCursor(null);setRecoverError(null);}
   if(reason instanceof FortuneApiError&&reason.status===401)setNeedsLogin(true);
   retryAt.current=Date.now()+(reason instanceof FortuneApiError?reason.retryAfterSeconds*1000:0);
   setError(paymentSurface==='toss'&&reason instanceof FortuneApiError&&reason.status===403?'구매 내역에 접근할 권한을 확인할 수 없어요. 구매한 계정과 주문 내역을 확인해 주세요.':reason instanceof FortuneApiError&&reason.code==='REQUEST_TIMEOUT'?'응답이 늦어지고 있어요. 잠시 후 다시 불러와 주세요.':friendlyErrorMessage(reason,'상담 기록을 불러오지 못했어요. 다시 시도해 주세요.'));
  }finally{if(version===revision.current){active.current=null;setLoading(false);}}
 },[paymentSurface]);
 useEffect(()=>{
  // auth-client 는 refresh 가 실패한 뒤에야 logout 을 발행한다. 여기서 다시 조회하면 401→refresh→logout 이 끝없이 돈다.
  let account=readDestinyProfileAccountId();
  const reset=(event?:Event)=>{
   const detail=event instanceof CustomEvent?(event.detail as Record<string,unknown>|null):null;
   const nextAccount=readDestinyProfileAccountId(),changed=nextAccount!==account;
   const logout=String(detail?.event||'').toLowerCase()==='logout'||(changed&&!nextAccount);
   account=nextAccount;
   revision.current++;active.current?.abort();active.current=null;retryAt.current=0;
   // Preserve this owner's saved list during a refresh; clear it before another owner's request.
   if(changed||logout){setRows(null);setCursor(null);}
   if(logout){setLoading(false);setError('');setNeedsLogin(true);return;}
   void load();
  };
  const unsubscribe=subscribeAuth(()=>{if(readDestinyProfileAccountId()!==account)reset();});
  const storage=(event:StorageEvent)=>{if(event.key===null||['fortune_auth_user','fortune_auth_token','cdToken'].includes(event.key))reset();};
  void load();window.addEventListener('cd:auth-changed',reset);window.addEventListener('storage',storage);
  return()=>{revision.current++;active.current?.abort();unsubscribe();window.removeEventListener('cd:auth-changed',reset);window.removeEventListener('storage',storage);};
 },[load]);
 // Only the list position is kept in this tab. Each page is loaded again under the current account.
 function rememberResultPosition(event:MouseEvent<HTMLDivElement>){
  if(paymentSurface==='toss'||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=(event.target as Element).closest<HTMLAnchorElement>('a[href]');
  const owner=readDestinyProfileAccountId();
  if(!owner||link?.pathname!=='/yeongnyangi/result/')return;
  try{window.sessionStorage.setItem('yn-library-position:'+owner,JSON.stringify({pages:pages.current,y:window.scrollY}));}catch{/* Optional position. */}
 }
 useEffect(()=>{
  const owner=readDestinyProfileAccountId();
  if(paymentSurface==='toss'||!owner||!rows||loading||error||needsLogin)return;
  const key='yn-library-position:'+owner;
  try{
   const raw=window.sessionStorage.getItem(key);
   if(!raw)return;
   const position=JSON.parse(raw);
   if(Number.isSafeInteger(position?.pages)&&pages.current<position.pages&&cursor&&cursor!==requestedCursor.current){void load(cursor);return;}
   window.sessionStorage.removeItem(key);
   if(rows.length&&Number.isFinite(position?.y)&&position.y>0)window.scrollTo({top:position.y,behavior:'instant'});
  }catch{/* An unavailable position never blocks the library. */}
 },[rows,cursor,loading,error,needsLogin,load,paymentSurface]);
 function retry(){if(Date.now()<retryAt.current){setError('잠시 후 다시 불러와 주세요.');return;}void load(requestedCursor.current);}
 // The same server retry as the result page; the result page then shows the chapters as they are saved.
 async function recover(row:FortuneSummary){
  if(recovering)return;setRecovering(row.id);setRecoverError(null);
  try{await fortuneApi(`requests/${row.id}/generate`,{});window.location.assign(`${resultPath(row.id,locale)}&source=library`);}
  catch(reason){
   if(paymentSurface==='toss'){revision.current++;active.current?.abort();active.current=null;setLoading(false);setRows(null);setCursor(null);setRecovering('');requestedCursor.current=null;if(reason instanceof FortuneApiError&&reason.status===401){setNeedsLogin(true);return;}setError(reason instanceof FortuneApiError&&reason.status===403?'구매 내역에 접근할 권한을 확인할 수 없어요. 구매한 계정과 주문 내역을 확인해 주세요.':'상담 기록을 확인하지 못했어요. 다시 불러와 주세요.');return;}
   if(reason instanceof FortuneApiError&&reason.status===401){loginForCurrentPage();return;}
   setRecoverError({id:row.id,message:locale!=='ko'?stateCopy.generateFailed:friendlyErrorMessage(reason,stateCopy.generateFailed)});setRecovering('');
  }
 }
 // Loading is not an empty library: keep the normal artwork until the server
 // confirms an empty list, instead of downloading signup art and replacing it.
 const scene=needsLogin?'login':rows?.length===0&&!error?'signup':'hero',[art,artWidth,artHeight]=ART[scene];
 // 빈 보관함은 안내 바로 아래에서 첫 상담으로 데려간다. 같은 링크를 목록 아래에 한 번 더 두지 않는다.
 const empty=rows?.length===0&&!error,startHref=`/yeongnyangi/fortune/?lang=${locale}`;
 // 첫 쪽을 못 불러온 오류만 제목 아래 카드로 올린다. 목록을 이미 보여 준 뒤 '더 불러오기'가 실패하면 그 자리(목록 아래)에 남긴다.
 const pageError=Boolean(error)&&Boolean(requestedCursor.current)&&Boolean(rows?.length);
 return <section className={styles.consultation}><header className={styles.spiritIntro}><img className={scene==='signup'?styles.libraryFade:undefined} src={art} width={artWidth} height={artHeight} alt=""/><div className={styles.libraryIntro}><h1 suppressHydrationWarning data-cd-copy="yn.saved.title">{copy.library}</h1>
  {needsLogin?<AccountStateCard state="logged-out" tone="night" message={copy.loginHint} action={{label:copy.login,onClick:loginForCurrentPage}}/>:error&&!pageError?<AccountStateCard state="error" tone="night" message={locale==='ko'?error:stateCopy.loadFailed} action={{label:loading?copy.loading:copy.retry,onClick:retry,disabled:loading}}/>:rows===null&&loading?<p role="status" suppressHydrationWarning data-cd-copy="yn.saved.loading">{copy.loading}</p>:empty&&<AccountStateCard state="empty" tone="night" emptyCopyKey="yn.saved.empty" message={copy.empty} action={{label:consultationLocaleCopy(locale).libraryStart,href:startHref}}/>}</div></header>
  {locale==='ko'&&<SupportDesk orderLookup={false}/>}
  <OrderLookup locale={locale}/>
  <div className={styles.library} onClick={rememberResultPosition}>{rows?.map(row=><div key={row.id} className={styles.libraryItem}><a href={`${resultPath(row.id,locale)}&source=library`}><img src={row.product?readingArtwork(row.product):ART.hero[0]} width={120} height={80} loading="lazy" alt=""/><div><h2>{!row.product?(row.kindLabel||copy.library):locale==='ko'?`${row.kindLabel||row.product.name} · ${row.product.fishName}`:`${row.consultationKind?localizedKind(row.consultationKind,locale):localizedSystem(row.product.readingKind==='single'?row.product.domain:'fusion',locale)} · ${localizedTier(row.product.fishId,locale)}`}</h2>{row.participants&&<p>{row.participants.self} · {row.participants.partner}</p>}<p>{new Date(row.createdAt).toLocaleDateString(locale)} · {row.state==='REFUNDED'?copy.refunded:row.state==='COMPLETED'?copy.view:row.paid?row.recovering?copy.recoveringItems(row.completedChapters||0,row.totalChapters||row.product?.chapterCount||0):copy.continue:copy.checkout}</p><p>{copy.language}: {readingLanguageNames[row.locale || 'ko']}</p></div></a>
   {row.state==='COMPLETED'&&row.paid&&row.product&&row.completedChapters>0&&<a className={styles.libraryReport} href={`${resultPath(row.id,locale)}&source=library#image-report`}>{locale==='ko'?'이미지 리포트 만들기':'Make image report'}</a>}
   {row.canRetry&&<button className={styles.retryButton} disabled={Boolean(recovering)} onClick={()=>void recover(row)}>{recovering===row.id?stateCopy.recovering:copy.recovery}</button>}
   {row.state==='COMPLETED'&&<a className={styles.reviewAction} href="/reviews/?write=1&product=yeongnyangi" suppressHydrationWarning data-cd-copy="yn.saved.review">후기 남기기</a>}
   {recoverError?.id===row.id&&<p role="alert">{recoverError.message}</p>}</div>)}</div>
  {cursor&&!error&&<button disabled={loading} onClick={()=>void load(cursor)}>{loading?copy.loading:copy.more}</button>}
  {pageError&&!needsLogin&&<div role="alert"><p>{locale==='ko'?error:stateCopy.loadFailed}</p><button disabled={loading} onClick={retry}>{loading?copy.loading:copy.retry}</button></div>}
  {!empty&&<a className={styles.libraryLink} href={startHref}>{consultationLocaleCopy(locale).start}</a>}
 </section>;
}
