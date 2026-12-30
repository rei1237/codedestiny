import {lazy,Suspense,useEffect,useState} from 'react';
import {Button} from './Button';
import {birthSystems,questions} from './content';

import {FREE_LIST_PAGE_ENABLED} from '../../../lib/guided-flow/flags.mjs';
import FortuneDirectory from './FortuneDirectory';
import type {Consultation,Destination} from './home-directory';
import FloatingTabBar,{TAB_HREF} from './ui/FloatingTabBar';
import {rememberScroll,restoreScroll} from './ui/scroll-memory';
import ExploreCard from './ui/ExploreCard';
import {exploreCard,priceLabel} from './explore-cards.mjs';
import {exploreKey} from './explore-map.mjs';
import {directory,type DirectoryItem} from './home-directory';
import type {SaleProduct} from './platform';
import {Briefcase,Coins,Heart,Sparkles,Sun,Users} from 'lucide-react';

// 웹 홈(app/page.js)과 같은 마스터 그림. 추천은 웹 인기 5선(js/core/popular-services.mjs) 중 토스에 있는 것.
const masters=[{room:'yeoni' as const,art:'/images/home/atelier-v2/yeoni-576.webp'},{room:'neo' as const,art:'/images/home/atelier-v2/neo-576.webp'}].map(row=>{const card=exploreCard({room:row.room,title:'',question:'',picture:''} as DirectoryItem);return {...row,question:card.q as string,name:card.n as string,price:card.price};});
const allItems=directory.flatMap(group=>group.entries);
const picks=['room:love-secret','room:new-year','room:life-book','/fortune-tea-house/?counsel=letter'].map(key=>allItems.find(item=>exploreKey(item)===key)).filter((item):item is DirectoryItem=>!!item);
const MoonlightQuestions=lazy(()=>import('./MoonlightQuestions'));
// 다른 서비스 화면에서 탭으로 넘어왔으면 뒤로가기는 그 화면으로 돌아간다.
const cameFromService=()=>{try{return window.history.length>1&&!!document.referrer&&new URL(document.referrer).origin===location.origin;}catch{return false;}};

export default function UnifiedHome({onOpen,onConsult,loggedIn,products=[]}:{onOpen:(page:Destination)=>void;onConsult:(service:Consultation,question?:typeof questions[number])=>void;loggedIn:boolean;products?:SaleProduct[]}){
 const masterPrice=(room:Consultation)=>priceLabel(masters.find(row=>row.room===room)?.price,{products});
 function openItem(item:DirectoryItem){if('id' in item)onOpen(item.id);else if('room' in item)onConsult(item.room);else location.assign(item.href);}
 function openWorry(worry:string){rememberScroll();window.history.pushState({studioWorld:true,tossDirectory:{query:'',expanded:['rooms'],collection:'saju',worry}},'','/?world=ggulggul');showWorld('ggulggul');window.scrollTo(0,0);}
 const shortcuts=[{key:'daily',label:'오늘의 운세',Icon:Sun,open:()=>onOpen('daily')},{key:'heart',label:'연애',Icon:Heart,open:()=>openWorry('heart')},{key:'compat',label:'궁합',Icon:Users,open:()=>openWorry('compat')},{key:'money',label:'재물',Icon:Coins,open:()=>openWorry('money')},{key:'career',label:'일',Icon:Briefcase,open:()=>openWorry('career')},{key:'tarot',label:'타로',Icon:Sparkles,open:()=>onOpen('tarot-library')}];
 const currentWorld=()=>{if(/^\/yeongnyangi\/?$/.test(window.location.pathname))return 'yeongnyangi';const value=new URLSearchParams(window.location.search).get('world');return value==='ggulggul'||value==='yeongnyangi'?value:'home';};
 const [world,showWorld]=useState<'home'|'yeongnyangi'|'ggulggul'>(currentWorld);
 const libraryHref=world==='yeongnyangi'?'/yeongnyangi/library/':'/records/';
 const homeHref=world==='home'?'/':'/?world='+world;
 function openAccount(){
  location.assign(loggedIn?libraryHref:'/login/?next='+encodeURIComponent(homeHref));
 }
 function setWorld(next:typeof world){
  if(next===world)return;
  rememberScroll();window.history.pushState({studioWorld:true},'',next==='home'?'/':'/?world='+next);showWorld(next);window.scrollTo(0,0);
 }
 useEffect(()=>{
  const pop=()=>{showWorld(currentWorld());restoreScroll();};
  if((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined)?.type==='back_forward')restoreScroll();
  const back=(event:Event)=>{if(currentWorld()==='home')return;event.preventDefault();if(window.history.state?.studioWorld||cameFromService())window.history.back();else location.replace('/');};
  window.addEventListener('popstate',pop);window.addEventListener('code-destiny:toss-back',back);
  return ()=>{window.removeEventListener('popstate',pop);window.removeEventListener('code-destiny:toss-back',back);};
 },[]);
 return <div className={'unified-home world-'+world}>
  <header className="unified-brand"><img src="/assets/yeoni-flower-pig.webp" alt="" width={40} height={40}/><strong>꿀꿀 운세</strong><button className="account-entry" onClick={openAccount}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>{loggedIn?(world==='yeongnyangi'?'영냥이 보관함':'구매 기록'):'토스 로그인'}</button></header>
  {world==='home'?<><div className="world-opening"><h1>꿀꿀 운세에서<br/>어떤 운세를 만나볼까요?</h1><p>마음이 향하는 상담을 골라보세요.</p></div><div className="world-entries">{masters.map(item=><button key={item.room} className={'world-entry world-master-'+item.room} onClick={()=>onConsult(item.room)}><img src={item.art} alt="" width={576} height={720}/><span><small>{item.name}</small><strong>{item.question}</strong>{masterPrice(item.room).kind==='check'?<b className="world-master-go">상담하기 <span aria-hidden>→</span></b>:<b className={'explore-price is-'+masterPrice(item.room).kind}>{masterPrice(item.room).label}</b>}</span></button>)}</div><button className="home-ask world-entry-yeongnyangi" onClick={()=>setWorld('yeongnyangi')}><img src="/assets/yeongnyangi/original/avatar.webp" alt="" width={44} height={44}/><span><strong>영냥이에게 질문하기</strong><small>마음에 걸린 질문 하나를 깊게 읽어요</small></span><span aria-hidden>→</span></button><section className="home-section" aria-labelledby="home-shortcuts-title"><h2 id="home-shortcuts-title">바로가기</h2><div className="home-shortcuts">{shortcuts.map(({key,label,Icon,open})=><button key={key} type="button" onClick={open}><Icon size={22} strokeWidth={1.85} aria-hidden/><span>{label}</span></button>)}</div></section><section className="home-section" aria-labelledby="home-picks-title"><h2 id="home-picks-title">추천 상담</h2><div className="explore-card-grid">{picks.map(item=><ExploreCard key={exploreKey(item)} item={item} products={products} onOpen={openItem}/>)}</div><button className="world-entry-ggulggul home-browse" onClick={()=>setWorld('ggulggul')}>전체 상담 둘러보기 <span aria-hidden>→</span></button></section><button className="home-free" onClick={()=>FREE_LIST_PAGE_ENABLED?location.assign('/free/'):onOpen('daily')}><span><strong>무료로 시작하기</strong><small>오늘의 운세와 타로 한 장부터 가볍게</small></span><b className="explore-price is-free">무료</b></button><button className="world-crosslink" onClick={()=>onOpen('consultations/stories')}>어디로 갈지 고민되면, 이용 안내 웹툰 <span aria-hidden>→</span></button></>:world==='yeongnyangi'?<>
   <section className="world-cat-hero"><img className="world-room" src="/assets/consultation-room-mobile.webp" alt="" width={768} height={1152}/><div><h1>영냥이의<br/>달빛 점술방</h1><p>네 질문과 상황을 듣고,<br/>답과 근거, 지금 해볼 행동을 함께 읽어.</p><Button onClick={()=>onConsult('yeongnyangi')}>내 고민 상담하기</Button></div><img className="world-cat" src="/assets/yeongnyangi.webp" alt="이야기를 기다리는 영냥이" width={800} height={800}/></section>
   <details className="world-disclosure"><summary>상담 방식으로 고르기<small>사주·자미두수·숙요·베다·점성술·타로</small></summary><div className="world-services">{birthSystems.map(({id,name})=><button key={id} onClick={()=>location.assign('/yeongnyangi/fortune/?domain='+id+'&flow=question')}><strong>{name} 상담</strong><span aria-hidden>→</span></button>)}</div></details><details className="world-disclosure"><summary>분야별·관계 상담<small>두 사람의 관계, 융합 상담과 질문 점성술</small></summary><div className="world-services"><button onClick={()=>location.assign('/yeongnyangi/fortune/?flow=legacy')}><strong>분야별 리포트</strong><small>체계·상담 종류·생선 등급으로 고르기</small></button><button onClick={()=>location.assign("/yeongnyangi/fortune/?flow=relationship")}><strong>두 사람의 관계</strong><small>관계와 두 사람의 정보로 상담 고르기</small></button><button onClick={()=>location.assign("/yeongnyangi/fortune/?flow=legacy&domain=fusion")}><strong>융합 상담</strong><small>여러 체계의 근거 함께 살펴보기</small></button><button onClick={()=>location.assign("/yeongnyangi/fortune/?mode=spirit")}><strong>영냥 신점</strong><small>질문이 떠오른 순간의 프라슈나</small></button><button onClick={()=>location.assign("/yeongnyangi/fortune/?mode=horary")}><strong>영냥 호라리</strong><small>질문 시각의 차트와 해석 프롬프트</small></button></div></details><details className="world-disclosure"><summary>고민에 맞는 질문 찾기<small>연애·이직·돈, 지금의 고민에서 시작해요</small></summary><Suspense fallback={<p role="status">질문을 펼치고 있어요.</p>}><MoonlightQuestions/></Suspense></details><a className="daily-entry" href="/yeongnyangi/library/"><span><strong>영냥이 보관함</strong><small>지난 상담을 다시 펼쳐 보기</small></span><span aria-hidden>→</span></a><button className="daily-entry" onClick={()=>location.assign('/yeongnyangi/room/')}><span><strong>영냥이의 방</strong><small>영냥이와 잡담하고 프롤로그 읽기</small></span><span aria-hidden>→</span></button><button className="daily-entry" onClick={()=>location.assign('/yeongnyangi/faq/')}><span><strong>상담 전 자주 묻는 질문</strong><small>상담 고르기부터 결과 다시 보기까지</small></span><span aria-hidden>→</span></button><button className="daily-entry" onClick={()=>onOpen('daily')}><span><strong>오늘의 운세와 출석</strong><small>영냥이와 오늘의 흐름 살펴보기</small></span><span aria-hidden>→</span></button><Button onClick={()=>onOpen('moonlight/season-1')}>영냥이의 점술방 시즌 1 읽기</Button><button className="world-crosslink" onClick={()=>setWorld('ggulggul')}>사주·타로·주제별 운세는 꿀꿀운세에서 <span aria-hidden>→</span></button>
  </>:<>
   <section className="world-flower-hero"><div><h1>오늘은 어떤<br/>이야기를 펼칠까요?</h1><p>나를 알아가는 사주,<br/>마음을 비추는 타로와 운세.</p></div><img src="/images/fortune-tea-house/flower-pig-flower.webp" alt="꽃을 든 연이" width={500} height={500}/></section>
   {FREE_LIST_PAGE_ENABLED&&<button className="daily-entry" onClick={()=>location.assign('/free/')}><span><strong>무료 운세 전체 보기</strong><small>사주·타로·세계 운세 골라보기</small></span><span aria-hidden>→</span></button>}
   <FortuneDirectory onOpen={onOpen} onConsult={onConsult}/>
  </>}
  <FloatingTabBar current={world==='home'?'home':world==='ggulggul'?'explore':'ask'} onSelect={tab=>{if(tab==='home')setWorld('home');else if(tab==='explore')setWorld('ggulggul');else if(tab==='ask')setWorld('yeongnyangi');else if(tab==='settings')onOpen('settings');else location.assign(TAB_HREF[tab]);}}/>
 </div>;
}
