import {Archive,Compass,House,UserRound} from 'lucide-react';
import {useEffect,useState,type MouseEvent} from 'react';
import {rememberScroll} from './scroll-memory';

// 스타일은 main.tsx 가 ui/tab-bar.css 로 전역에 싣는다(테스트 번들은 CSS 를 못 읽는다).
// 웹 하단 탭(app/_lib/mobile-tabs.ts FLOW_V2_MOBILE_TABS)의 넷에 토스 전용 "내 정보"를 더한 다섯 칸.
export type TabKey='home'|'explore'|'ask'|'library'|'settings';
export const TAB_HREF:Record<TabKey,string>={home:'/',explore:'/?world=ggulggul',ask:'/?world=yeongnyangi',library:'/records/',settings:'/settings'};
const TABS:{key:TabKey;label:string}[]=[{key:'home',label:'홈'},{key:'explore',label:'둘러보기'},{key:'ask',label:'질문하기'},{key:'library',label:'보관함'},{key:'settings',label:'내 정보'}];
const ICONS={home:House,explore:Compass,library:Archive,settings:UserRound};

// 글자를 입력하는 동안에는 키보드 위로 탭바가 떠서 입력칸을 가리지 않게 숨긴다.
function typing(){
 const el=document.activeElement as HTMLElement|null;
 return !!el&&(el.isContentEditable||!!el.matches?.('textarea,select,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset])'));
}

export default function FloatingTabBar({current,onSelect}:{current:TabKey;onSelect?:(tab:TabKey)=>void}){
 const [hidden,setHidden]=useState(typing);
 useEffect(()=>{
  const sync=()=>setHidden(typing());
  const later=()=>window.setTimeout(sync);
  document.addEventListener('focusin',sync);document.addEventListener('focusout',later);
  return ()=>{document.removeEventListener('focusin',sync);document.removeEventListener('focusout',later);};
 },[]);
 function open(event:MouseEvent<HTMLAnchorElement>,tab:TabKey){
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  if(tab===current){event.preventDefault();window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
  rememberScroll();
  if(!onSelect)return;
  event.preventDefault();onSelect(tab);
 }
 return <>
  <div className="tab-bar-space" aria-hidden="true"/>
  <nav className={'tab-bar'+(hidden?' is-hidden':'')} aria-label="주요 메뉴">
   {TABS.map(({key,label})=>{const Icon=key==='ask'?null:ICONS[key];return <a key={key} href={TAB_HREF[key]} aria-current={key===current?'page':undefined} onClick={event=>open(event,key)}>{Icon?<Icon aria-hidden="true" strokeWidth={1.85}/>:<img src="/assets/yeongnyangi/original/avatar.webp" alt="" width={26} height={26}/>}<span>{label}</span></a>;})}
  </nav>
 </>;
}
