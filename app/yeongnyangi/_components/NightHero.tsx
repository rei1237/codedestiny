'use client';
import {mascotName,mascotPrefix} from '../_lib/mascot-name.mjs';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {ArrowRight} from 'lucide-react';
import {products} from '@/worker/yeongnyangi/payments/catalog';
import LaunchPlannedPrice from '@/app/components/LaunchPlannedPrice';
import TrustRecordLine from '@/app/components/conversion/TrustRecordLine';
import {launchOffer,plannedPriceFor} from '@/lib/brand/launch-offer';
import styles from './night-hero.module.css';
import PetMascot from './PetMascot';
import NightBloomMotion from './NightBloomMotion';
import {useImageAlt} from '@/lib/i18n/useImageAlt';

const starter=products.find(product=>product.id==='saju_mackerel')!;
const planned=plannedPriceFor(starter.fishId,starter.priceKRW);
const greetings=[{id:'welcome',line:'무슨 고민이야? 편하게 앉아.'},{id:'pat',line:'쓰다듬는 건… 딱 한 번만이야.'},{id:'read',line:'네 속도에 맞춰, 함께 읽어보자.'}];
// The four optional actions use the same row order as the existing landing sprite sheets.
const petReplies = [
 ['무슨 일이야?', '제일 마음에 남은 말부터 들려줘.'],
 ['왔구나.', '네가 올 줄 알고 한 자리 비워 뒀어.'],
 ['생선을 챙겨 왔어?', '흠. 오늘은 네가 좀 더 마음에 드네.'],
 ['저 별, 봤어?', '방금 내가 잡을 뻔했는데.'],
] as const;
// 2026-12-15 도착 별가루(D1-T 영냥이): `/` 카드 다이브(lib/navigation/moon-card-draw.mjs)가 남긴 표식을 한 번만 읽고 지운다.
// 별가루가 방 그림 위·글과 버튼·고양이 아래(z -1)로 내려앉고 사라진다 — 늦춤 120 + 560 = 680ms, transform·opacity 만, 누르기를 막지 않는다.
// 바로 들어온 방문·새로고침(표식 없음)·모션 줄이기면 그리지 않는다. 내려앉는 자리는 글·버튼·고양이가 없는 빈 곳이다(실측):
// 좁은 화면(≤699px)은 방 그림 상자 안 고양이 양옆, 넓은 화면은 글 칸과 고양이 사이·오른쪽 끝·글 칸 위아래 여백.
const ARRIVAL_KEY='cd-draw-arrival';
// [좁은 가로 %, 좁은 세로 %, 넓은 가로 %, 넓은 세로 %, 크기 px, 늦춤 ms, 옆 흐름 px] — 네 번째마다 둥근 별가루 알갱이.
const ARRIVAL_STARS=[[6,16,54,14,14,0,-18],[15,44,54,50,11,40,14],[5,72,12,95,9,90,-10],[19,86,23,6,13,30,16],[88,12,87,11,14,60,-14],[95,40,95,33,10,20,18],[83,64,91,70,13,110,-12],[93,88,40,93,10,120,10]] as const;
export default function NightHero(){
 const imgAlt=useImageAlt();
 const [arrival,setArrival]=useState(0);
 useEffect(()=>{
  let flag:string|null=null;
  try{flag=window.sessionStorage.getItem(ARRIVAL_KEY);if(flag)window.sessionStorage.removeItem(ARRIVAL_KEY);}catch{return;}
  if(flag!=='yeongnyangi')return;
  try{if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;}catch{/* 미디어 쿼리가 없으면 그대로 그린다 */}
  setArrival(Date.now());
 },[]);
 useEffect(()=>{
  if(!arrival)return;
  const timer=window.setTimeout(()=>setArrival(0),900);
  return ()=>window.clearTimeout(timer);
 },[arrival]);
 const [greeting,setGreeting]=useState(0);
 const [reply,setReply]=useState<{row:number;line:number}|null>(null);
 function respond(row:number,direct=false){
  if(direct){
   setReply(last=>({row,line:last?.row===row ? 1-last.line : 0}));
   return;
  }
  setReply(null);
  setGreeting(value=>(value+1)%greetings.length);
 }
 const room = useRef<HTMLImageElement>(null);
 const [sceneReady, setSceneReady] = useState(false);
 useEffect(() => {
   const image = room.current;
   if (!image) return;
   let cancelled = false;
   const paint = () => { if (!cancelled) setSceneReady(true); };
   // A cached image can finish before hydration attaches a load listener.
   if (image.complete) paint();
   else { image.addEventListener('load', paint); image.addEventListener('error', paint); }
   return () => { cancelled = true; image.removeEventListener('load', paint); image.removeEventListener('error', paint); };
 }, []);
 return <section className={styles.hero} aria-labelledby="hero-title">
  <picture className={styles.room}>
    <source media="(max-width: 699px)" type="image/avif" srcSet="/assets/yeongnyangi/night/consultation-room-mobile.avif"/>
    <source media="(max-width: 699px)" srcSet="/assets/yeongnyangi/night/consultation-room-mobile.webp"/>
    <source type="image/avif" srcSet="/assets/yeongnyangi/night/consultation-room.avif"/>
    <img data-cd-image="yn.hero.image" ref={room} src="/assets/yeongnyangi/night/consultation-room.webp" width={1440} height={960} alt="" fetchPriority="high"/>
  </picture>
  <span className={styles.garden} aria-hidden="true"><span className={styles.lotus} data-yn-bloom="lotus"/></span>
  {sceneReady && <NightBloomMotion className={styles.bloomMotion}/>}
  {arrival ? <span key={arrival} className={styles.arrival} aria-hidden="true" data-yn-arrival="stars">{ARRIVAL_STARS.map(([nx,ny,wx,wy,size,delay,drift],index)=><i key={index} data-dot={index%4===3?'':undefined} style={{'--nx':nx+'%','--ny':ny+'%','--wx':wx+'%','--wy':wy+'%','--ss':size+'px','--sd':delay+'ms','--dx':drift+'px'} as CSSProperties}/>)}</span> : null}
  <div className={styles.copy}>
   <h1 id="hero-title"><span className={styles.brandPrefix} suppressHydrationWarning data-cd-copy="yn.hero.prefix">{mascotPrefix}</span>{' '}<span className={styles.brandName} suppressHydrationWarning data-cd-copy="yn.hero.name">{mascotName}</span></h1>
   <p className={styles.identity}>네오의 또 다른 모습</p>
   <p className={styles.intro} suppressHydrationWarning data-cd-copy="yn.hero.intro">먼저 연락할까, 조금 더 기다릴까?{'\n'}망설이는 이유와 지금 할 수 있는 일을 짚어봐요.</p>
   <p className={styles.price}>{planned!==null?<>선착순 {launchOffer.limit.toLocaleString('ko-KR')}명 체험가 · <LaunchPlannedPrice amount={planned}/> · </>:null}<span className={styles.keep}>질문 상담 {starter.priceKRW.toLocaleString('ko-KR')}원부터</span></p>
   {/* D3 A안(2026-12-14 승인): 채운 금색 버튼은 이 하나다. 상담 예시는 조용한 글자 링크로 둔다. 영냥이의 방은 하단 메뉴·고민 고르기 탐색 줄에 있다. */}
   <div className={styles.actions}>
    <a className={styles.primary} href="#questions" data-cd-business-entry="question"><span suppressHydrationWarning data-cd-copy="yn.hero.start">고민 고르러 가기</span><ArrowRight size={19} aria-hidden="true"/></a>
    <a className={styles.example} href="#yn-example" suppressHydrationWarning data-cd-copy="yn.hero.example">상담 예시 먼저 보기</a>
   </div>
   <TrustRecordLine variant="short" className={styles.trust}/>
  </div>
  <div className={styles.character}>
   <PetMascot className={styles.cat} variant="landing" alt={imgAlt('yeongnyangiWaitingStoryHat','달빛 모자를 쓰고 이야기를 기다리는 흰 고양이 영냥이')} sizes="(min-width: 900px) 420px, (max-width: 699px) 224px, 340px" onReact={respond}/>
   {reply ? <p aria-live="polite" data-greeted>{petReplies[reply.row][reply.line]}</p> :
   <p key={greetings[greeting].id} aria-live="polite" suppressHydrationWarning data-cd-copy={`yn.greeting.${greetings[greeting].id}`} data-greeted={greeting ? true : undefined}>{greetings[greeting].line}</p>}
  </div>
 </section>;
}
