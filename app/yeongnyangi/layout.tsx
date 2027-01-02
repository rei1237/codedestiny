"use client";
import EntryOrnament from "@/app/components/service-intro/EntryOrnament";
import MoonReadingSize from '@/app/components/MoonReadingSize';
import {useEffect,useState,type ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import dynamic from 'next/dynamic';
import {isPaymentReturnDocument} from '@/app/_lib/payment-return-document';
const ResultPaymentResume=dynamic(()=>import('./_components/ResultPaymentResume'),{ssr:false});
import styles from './yeongnyangi.module.css';
import './_home/original.css';
import {useReadingLanguage} from './_lib/use-reading-language';
import {chromeCopy} from './_lib/chrome-copy';
import {LocaleSwitcher} from '@/app/components/LocaleSwitcher';
import {trackEvent} from '@/lib/analytics';
function usePortalArrival(pathname:string|null){
 useEffect(()=>{
  if(!pathname?.startsWith('/yeongnyangi')||typeof window==='undefined')return;
  const key='cd:yeongnyangi:portal-entry';
  let raw:string|null=null;
  try{raw=window.sessionStorage.getItem(key);if(raw)window.sessionStorage.removeItem(key);}catch{return;}
  if(!raw)return;
  let entry:{from?:unknown;placement?:unknown}|null=null;
  try{entry=JSON.parse(raw);}catch{entry=null;}
  trackEvent('yeongnyangi_portal_arrival',{
   service:'yeongnyangi',
   source:entry?.from==='ggulggul'?'ggulggul':'unknown',
   placement:typeof entry?.placement==='string'?entry.placement:'unknown',
   destination:window.location.pathname,
   metric_version:1,
  });
  if(pathname.replace(/\/$/,'')==='/yeongnyangi')return;
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const overlay=document.createElement('div');
  overlay.className=styles.portalArrival;
  overlay.setAttribute('aria-hidden','true');
  overlay.setAttribute('data-cd-portal-arrival','');
  document.body.appendChild(overlay);
  const timer=window.setTimeout(()=>overlay.remove(),620);
  return ()=>{window.clearTimeout(timer);overlay.remove();};
 },[pathname]);
}
export default function Layout({children}:{children:ReactNode}){
 const pathname=usePathname();
 usePortalArrival(pathname);
 const {siteLocale}=useReadingLanguage();
 const copy=chromeCopy(siteLocale);
 const pagePath=(pathname || '').replace(/\/index\.html$/, '/');
 // PG 복귀 문서에서만 상담 결제 재개 핸들러를 건다(일반 방문은 결제 모듈을 내려받지 않는다).
 const [paymentReturn,setPaymentReturn]=useState(false);
 useEffect(()=>{setPaymentReturn(isPaymentReturnDocument());},[]);
 const resume=paymentReturn?<ResultPaymentResume/>:null;
 // 프롤로그 웹툰은 리더가 화면 전체를 쓰므로 공통 내비·푸터를 두르지 않는다.
 if(['/yeongnyangi','/yeongnyangi/','/yeongnyangi/room','/yeongnyangi/room/'].includes(pagePath))return <>{resume}{children}</>;
 const readingResult=/^\/yeongnyangi\/result\/?$/.test(pagePath);
 const moonPage=siteLocale==='ko' && /^\/yeongnyangi\/(?:fortune|result|(?:readings|consult)\/[^/]+)\/?$/.test(pagePath);
 const libraryLink=<a href={`/records/?source=yeongnyangi&lang=${siteLocale}`}>{copy.library}</a>;
 return <main className={moonPage ? `${styles.page} moon-paper-field` : styles.page} data-moon-theme={moonPage?'night':undefined} data-reading-result={readingResult || undefined} data-yn-night lang={siteLocale}>{resume}<nav className={styles.nav} aria-label={copy.home}><a href={`/yeongnyangi/?lang=${siteLocale}`}>{copy.home}</a><div>{!readingResult && libraryLink}<a href={`/?lang=${siteLocale}`}>꿀꿀운세</a><LocaleSwitcher preservePath locale={siteLocale}/></div></nav>
  {readingResult && <div className={styles.readingReturn}>{libraryLink}{moonPage&&<MoonReadingSize/>}</div>}
  {children}<footer className={styles.footer}><EntryOrnament fish /><p>Yeongnyangi · 꿀꿀운세</p><a href={`/terms/?lang=${siteLocale}`}>{copy.terms}</a> · <a href={`/privacy-policy/?lang=${siteLocale}`}>{copy.privacy}</a> · <a href={`/refund-policy/?lang=${siteLocale}`}>{copy.refund}</a> · <a href={`/contact/?lang=${siteLocale}`}>{copy.contact}</a></footer></main>;
}
