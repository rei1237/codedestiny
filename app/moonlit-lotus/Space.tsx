"use client";
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Flower2,Heart,Moon,Eye,MapPin,Volume2,VolumeX,X,ChevronLeft,ChevronRight,Menu,Hand,Music2} from 'lucide-react';
import {useAmbientAudio} from './_audio/use-ambient-audio';
import {useRitualBow} from './_ritual/use-ritual-bow';
import {useGardenWalk} from './_lib/use-garden-walk';
import {gardenMood,usePondLanterns} from './_lib/garden-mood';
import VisitLotus,{markVisit} from './_components/VisitLotus';
import type {Tour} from './_components/FeatureMenu';
import type {PrivateRecord} from './_lib/private-store';
const WishBook=dynamic(()=>import('./_components/WishBook'));
const PrayerBeads=dynamic(()=>import('./_components/PrayerBeads'));
const TOUR_KEY='cd:moonlit:tour-v1';
import {useLocale} from '@/lib/i18n/useT';
import {MOONLIT_ENTRY_COPY} from './_lib/entry-copy';
import Character,{type Activity} from './_components/Character';
import MusicPlayer from './_components/MusicPlayer';
import MeditationGuide from './_components/MeditationGuide';
import ImmersionControl from './_components/ImmersionControl';
import ActivityTransition from './_components/ActivityTransition';
import {rearCharacterId} from './_lib/companion-rear';
import WalkingYeoni from './_components/WalkingYeoni';
import {useSpaceProfile} from './_lib/use-space-profile';
import {usePrivateBow} from './_lib/use-private-bow';
import BowFacingControl from './_components/BowFacingControl';
import FeatureMenu from './_components/FeatureMenu';
import {useEffects} from './_lib/use-effects';
import {writeRecord} from './_lib/private-store';
import {CYCLE_MS,poseAt} from './model-review/bow-session';
import {kstTodayYmd} from '@/app/diary/_lib/kst-date';
import {pickTrainingAffirmation} from '@/app/diary/_lib/mind-training-pool';
import styles from './space.module.css';
import {photoDrawing} from './_lib/photo-poses';
import SceneViewport from './_components/SceneViewport';
import {SCENES,VIEWS,VIEW_LABELS,parseSceneView,nextSceneView,viewPlacement,sceneUrl,type Scene,type SceneView} from './_lib/scene-views';
import {useSceneView} from './_lib/use-scene-view';

const PhotoStudio=dynamic(()=>import('./_components/PhotoStudio'),{ssr:false});
const CharacterChooser=dynamic(()=>import('./_components/CharacterChooser'));
const PrivateRecords=dynamic(()=>import('./_components/PrivateRecords'));

const PANELS={meditation:'명상',prayer:'소원 빌기',bow:'절하기',beads:'염주 굴리기',affirmation:'나를 위한 한마디',music:'명상 음악',fortune:'오늘의 운세',records:'내 소원과 기록',custom:'캐릭터 꾸미기',info:'이용 방법'};
type Panel=keyof typeof PANELS;
type Spot={label:string;x:number;y:number;mobile:[number,number];panel?:Panel;scene?:Scene;strike?:boolean};
const HOTSPOTS:Record<Scene,Spot[]>={
 courtyard:[
  {label:'법당 들어가기',x:40,y:39,mobile:[48,34],scene:'hall'},
  {label:'음악함 열기',x:17,y:56,mobile:[16,45],panel:'music'},
  {label:'목탁 두드리기',x:64,y:55,mobile:[68,44],strike:true},
  {label:'염주 굴리기',x:72,y:64,mobile:[79,50],panel:'beads'},
  {label:'연못으로',x:87,y:51,mobile:[91,39],scene:'pond'},
  {label:'황금 물고기 · 오늘의 운세',x:86,y:71,mobile:[90,56],panel:'fortune'},
  {label:'연꽃 앞에서 명상',x:17,y:91,mobile:[11,91],panel:'meditation'}],
 hall:[
  {label:'불상 앞에서 절하기',x:50,y:43,mobile:[50,37],panel:'bow'},
  {label:'음악함 열기',x:20,y:63,mobile:[15,50],panel:'music'},
  {label:'목탁 두드리기',x:77,y:60,mobile:[78,48],strike:true},
  {label:'염주 굴리기',x:85,y:74,mobile:[88,56],panel:'beads'},
  {label:'기도 수첩',x:23,y:83,mobile:[20,58],panel:'records'}],
 pond:[
  {label:'법당으로',x:28,y:27,mobile:[30,25],scene:'hall'},
  {label:'음악함 열기',x:14,y:51,mobile:[13,41],panel:'music'},
  {label:'운세책 펼치기',x:22,y:67,mobile:[26,46],panel:'fortune'},
  {label:'연꽃 앞에서 명상',x:72,y:61,mobile:[91,43],panel:'meditation'},
  {label:'소원 연등 띄우기',x:82,y:69,mobile:[85,57],panel:'prayer'}],
};
export default function Space(){
 const profile=useSpaceProfile();
 return <PrivateSpace key={profile.scope} profile={profile}/>;
}
function PrivateSpace({profile}:{profile:ReturnType<typeof useSpaceProfile>}){
 const introLocale=useLocale()==='ja'?'ja':'ko',intro=MOONLIT_ENTRY_COPY[introLocale];
 const longBow=usePrivateBow(profile.scope),effects=useEffects(),audio=useAmbientAudio();
 const [short,setShort]=useState(false);
 const triple=useRitualBow(profile.scope,1);
 const bow={...longBow,session:short?triple.session:longBow.session};
 const [tour,setTour]=useState<Tour>(null),[initial,setInitial]=useState<PrivateRecord>(),[selectedId,setSelectedId]=useState<string>();
 const [refresh,setRefresh]=useState(0),[pulse,setPulse]=useState(0);
 const [clock,setClock]=useState(()=>new Date());
 const mood=gardenMood(clock);
 const [talk,setTalk]=useState(false);
 const sound=audio.playback==='playing'||audio.playback==='loading';
 const finishTour=()=>{setTour(null);try{localStorage.setItem(TOUR_KEY,'done');}catch{/* session only */}};
 useEffect(()=>{
  const q=new URLSearchParams(location.search);
  if(!['scene','activity','stay','view'].some(key=>q.has(key))){
   try{if(!localStorage.getItem(TOUR_KEY))setTour('enter');}catch{setTour('enter');}
  }
  const timer=setInterval(()=>setClock(new Date()),60000);
  return()=>clearInterval(timer);
 },[]);
 const [scene,setScene]=useState<Scene>('courtyard'),[panel,setPanel]=useState<Panel|null>(null),[activity,setActivity]=useState<Activity>('greeting');
 const [view,setView]=useState<SceneView>('front'),[showSpots,setShowSpots]=useState(false);
 const [more,setMore]=useState(false),[ambient,setAmbient]=useState(true);
 const [rearView,setRearView]=useState(true);
 const [journey,setJourney]=useState<{from:Scene;to:Scene;panel:Panel|null}|null>(null);
 const [immersive,setImmersive]=useState(false),[light,setLight]=useState(false),[reduced,setReduced]=useState(false);
 const zenExit=useRef<HTMLButtonElement>(null),zenTrigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(immersive)zenExit.current?.focus();},[immersive]);
 const [sceneError,setSceneError]=useState(false),[characterError,setCharacterError]=useState(false),[retry,setRetry]=useState(0);
 const [day,setDay]=useState(''),[affirmation,setAffirmation]=useState(''),[affirmIndex,setAffirmIndex]=useState(-1),[notice,setNotice]=useState(''),[speaking,setSpeaking]=useState(false);
 const [fortune,setFortune]=useState(''),[fortuneError,setFortuneError]=useState(false),[fortuneBusy,setFortuneBusy]=useState(false);
 const panelHeading=useRef<HTMLHeadingElement>(null),lastTrigger=useRef<HTMLElement|null>(null),worldViewport=useRef<HTMLDivElement>(null);
 const currentDay=useRef(''),mounted=useRef(true),saving=useRef(false);
 const [savingText,setSavingText]=useState(false);
 const sceneView=useSceneView(scene,view,next=>{setView(next);setSceneError(false);history.replaceState(null,'',sceneUrl(scene,panel,next,location.search));},light);
 useEffect(()=>{
  if(journey&&!light&&!reduced)sceneView.prepare(journey.to);
 },[journey,light,reduced,sceneView.prepare]);
 const placement=viewPlacement(scene,view,sceneView.portrait);
 const walk=useGardenWalk(placement,scene,view,reduced||light,profile.character||'yeoni',profile.avatar,profile.image);
 const lanterns=usePondLanterns(profile.scope,scene==='pond'&&!panel);
 const lastCount=useRef({id:'',count:0});
 useEffect(()=>{
  const {sessionId:id,completed:count}=bow.session;
  const prev=lastCount.current;
  lastCount.current={id,count};
  if(!id||prev.id!==id||count<=prev.count||panel!=='bow')return;
  audio.sfx('mokugyo');setPulse(n=>n+1);
  if(markVisit(profile.scope))setRefresh(n=>n+1);
 },[bow.session.completed,bow.session.sessionId,audio.sfx,panel,profile.scope]);
 const pauseBow=useRef(bow.pause);pauseBow.current=bow.pause;
 const loadFortune=useCallback(async()=>{
  setFortuneBusy(true);setFortuneError(false);
  try{
   const [{readDiaryTodaySnapshot},{dayGroupOf},{buildDiaryDayDetail}]=await Promise.all([import('@/app/diary/_lib/today-snapshot'),import('@/lib/diary/fortune-adapter'),import('@/app/diary/_lib/day-copy')]);
   if(!mounted.current)return;
   const snapshot=readDiaryTodaySnapshot(kstTodayYmd(),undefined,profile.sourceProfile),detail=buildDiaryDayDetail(snapshot.fortune,dayGroupOf(snapshot.chart,snapshot.ymd));
   setFortune(detail?detail.read+' '+detail.suggest:'오늘의 운세는 저장된 생년월일 프로필을 기준으로 확인할 수 있어요.');
  }catch{if(mounted.current)setFortuneError(true);}
  finally{if(mounted.current)setFortuneBusy(false);}
 },[profile.sourceProfile]);
 useEffect(()=>{
  mounted.current=true;
  const updateDay=()=>{const next=kstTodayYmd();if(currentDay.current!==next){currentDay.current=next;setDay(next);setAffirmation(pickTrainingAffirmation('회복력 강화',-1).text);}};
  updateDay();const timer=setInterval(updateDay,1000);document.addEventListener('visibilitychange',updateDay);
  const media=matchMedia('(prefers-reduced-motion: reduce)'),sync=()=>setReduced(media.matches);sync();media.addEventListener('change',sync);
  return()=>{mounted.current=false;clearInterval(timer);document.removeEventListener('visibilitychange',updateDay);media.removeEventListener('change',sync);};
 },[]);
 useEffect(()=>{if(panel==='fortune')void loadFortune();},[panel,day,loadFortune]);
 useEffect(()=>{
  const readLocation=()=>{const params=new URLSearchParams(location.search),value=params.get('activity'),place=params.get('scene');setPanel(value&&Object.hasOwn(PANELS,value)?value as Panel:null);setView(parseSceneView(params.get('view')));if(place&&Object.hasOwn(SCENES,place))setScene(place as Scene);else setScene(value==='bow'?'hall':value==='prayer'?'pond':'courtyard');if(['bow','prayer','meditation','affirmation'].includes(value||''))setActivity(value as Activity);};
  const back=()=>{pauseBow.current();setJourney(null);setImmersive(false);setSpeaking(false);setMore(false);setActivity("idle");setTour(null);setInitial(undefined);readLocation();};
  readLocation();window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);
 },[]);
 useEffect(()=>{if(panel)panelHeading.current?.focus({preventScroll:true});},[panel]);
 useEffect(()=>{setSceneError(false);},[scene,view]);
 useEffect(()=>{if(profile.character==='custom'&&(!profile.avatar.species||profile.avatar.species==='profile')&&!profile.loaded&&!profile.loading&&!profile.imageError)void profile.loadImage();},[profile]);
 const navigate=(nextPanel:Panel|null,nextScene=scene,walking=false)=>{
  if(!walking)setJourney(null);
  if(nextScene!==scene||nextPanel==='bow'||nextPanel==='prayer')walk.reset();
  if(tour==='walk'&&nextScene==='hall')setTour('view');
  if(nextPanel)lastTrigger.current=document.activeElement as HTMLElement;setMore(false);setPanel(nextPanel);setScene(nextScene);setNotice('');setSpeaking(false);
  const nextView=nextScene===scene&&nextPanel!=='bow'&&nextPanel!=='prayer'?view:'front';setView(nextView);
  history.pushState(null,'',sceneUrl(nextScene,nextPanel,nextView,location.search));
 };
 const open=(next:Panel)=>{
  if(journey)return;
  if(next!=='bow')longBow.pause();
  if(next!=='records')setSelectedId(undefined);
  if(next==='prayer')setInitial(undefined);
  if(tour==='enter'||(next==='records'&&tour==='records'))finishTour();
  setTalk(false);setMore(false);
  const place=next==='bow'?'hall':next==='prayer'?'pond':scene;
  setActivity(['bow','prayer','meditation','affirmation'].includes(next)?next as Activity:'idle');
  if(place!==scene&&canWalk()){bow.pause();setPanel(null);setJourney({from:scene,to:place,panel:next});}else navigate(next,place);
 };
 const close=()=>{walk.reset();longBow.pause();setActivity('idle');setSpeaking(false);setInitial(undefined);setSelectedId(undefined);
  if(tour==='bow'&&short&&triple.session.status==='complete')setTour('wish');navigate(null);requestAnimationFrame(()=>lastTrigger.current?.isConnected?lastTrigger.current.focus():zenTrigger.current?.focus());};
 const canWalk=()=>!reduced&&!light&&!characterError&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const changeScene=(next:Scene)=>{if(journey)return;walk.reset();longBow.pause();setTalk(false);setImmersive(false);setActivity('idle');setMore(false);if(next!==scene&&canWalk()){setPanel(null);setJourney({from:scene,to:next,panel:null});}else navigate(null,next);};
 useEffect(()=>{if(journey&&(reduced||light))navigate(journey.panel,journey.to);},[reduced,light,journey]);
 useEffect(()=>{if(tour==='view'&&view!=='front'&&!journey)setTour('bow');},[view,tour,journey]);
 const startTriple=()=>{setActivity('bow');setShort(true);triple.restart();};
 useEffect(()=>{if(panel==='bow'&&tour==='bow'&&!short)startTriple();},[panel,tour,short]);
 useEffect(()=>{if(panel!=='bow'&&short&&triple.session.status!=='running')setShort(false);},[panel,short,triple.session.status]);
 const saveText=async(kind:'affirmation')=>{
  if(saving.current)return;
  const text=affirmation.trim();if(!text){setNotice('마음에 담을 문장을 먼저 적어 주세요.');return;}
  saving.current=true;setSavingText(true);
  try{
   const now=Date.now(),ok=await writeRecord({id:profile.scope+'|'+crypto.randomUUID(),scope:profile.scope,kind,text,day:kstTodayYmd(),createdAt:now,updatedAt:now});
   if(!mounted.current)return;
   setNotice(ok?'나의 기록에 조용히 담았어요.':'기록을 저장하지 못했어요. 다시 시도해 주세요.');setSpeaking(false);
  }catch{if(mounted.current)setNotice('이 브라우저에 저장하지 못했어요. 글을 복사해 두고 다시 시도해 주세요.');}
  finally{saving.current=false;if(mounted.current)setSavingText(false);}
 };
 const phase=poseAt(bow.session.elapsed).phase;
 const quiet=immersive;
 const noMotion=reduced||light;
 const character=profile.character||'yeoni';
 const rearId=rearCharacterId(character,profile.avatar,profile.image);
 const changeBowFacing=(rear:boolean)=>{if(rear!==rearView){setCharacterError(false);setRearView(rear);}};
 const active=bow.session.status==='running'||bow.session.status==='paused';
 const ended=bow.session.status==='complete'||bow.session.status==='stopped';
 const leaveQuiet=()=>{setImmersive(false);requestAnimationFrame(()=>{if(panel)panelHeading.current?.focus({preventScroll:true});else zenTrigger.current?.focus();});};
 const toggleMore=()=>{if(journey)return;longBow.pause();walk.reset();setMore(v=>!v);setPanel(null);setActivity('idle');};
 const activateSpot=(spot:Spot)=>{
  if(journey)return;
  if(spot.strike){audio.sfx('mokugyo');setPulse(n=>n+1);return;}
  if(spot.scene){
   if(spot.scene==='hall'&&tour!=='walk')open('bow');else changeScene(spot.scene);
   return;
  }
  const next=spot.panel;if(!next)return;
  const x=sceneView.portrait?spot.mobile[0]:spot.x;
  walk.walkTo({x:Math.min(80,Math.max(20,x)),y:76,arrive:()=>open(next)});
 };
 const guideNext=()=>{
  if(journey)return;
  if(tour==='enter'){audio.begin();audio.sfx('windChime');setTour('walk');}
  else if(tour==='walk'){if(scene==='hall')setTour('view');else changeScene('hall');}
  else if(tour==='view')void sceneView.request('right');
  else if(tour==='bow')open('bow');
  else if(tour==='wish')open('prayer');
  else if(tour==='records')open('records');
 };
 const restart=()=>{setTour('enter');setView('front');changeScene('courtyard');};
 const chooseLength=(target:number)=>{setShort(false);setActivity('bow');void longBow.startNew(target);};
 const doneTriple=short&&triple.session.status==='complete';
 const focusBow=panel==='bow'&&bow.session.status==='running';
 const ready=!panel&&!more&&!quiet&&!journey;
 const controls=ready&&(!tour||tour==='view');
 const tips=talk?'법당에서 절을 하고, 연못에 소원을 띄워 보세요.':mood.greeting;
 return <main className={styles.page} lang="ko" data-garden={mood.time} data-in-session={short||active} data-bowing={focusBow} data-panel={panel||''} onKeyDown={event=>{if(event.key==='Escape'){if(quiet)leaveQuiet();else if(panel)close();else if(more)setMore(false);}}} data-cd-no-trans data-immersive={quiet} data-panel-open={!!panel||more} data-scene-name={scene} data-bow-character-view={scene==='hall'&&activity==='bow'?(rearView?'rear':'front'):undefined}>
  <header className={styles.header}><Link href="/" className={styles.home} aria-label="나가기" title="나가기"><ArrowLeft size={20}/></Link><div className={styles.placePicker}><h1 lang={introLocale}><Moon size={18} aria-hidden="true"/>{intro.title}</h1><label><span className={styles.srOnly}>장소 선택</span><select aria-label="장소 선택" value={scene} disabled={!!journey} onChange={event=>{if(tour)finishTour();changeScene(event.target.value as Scene);}}>{(Object.entries(SCENES) as [Scene,string][]).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label></div><button data-bgm aria-label={sound?'음악 끄기':'음악 켜기'} title={sound?'음악 끄기':'음악 켜기'} onClick={audio.toggle}>{sound?<Volume2 size={21}/>:<VolumeX size={21}/>}</button><button ref={zenTrigger} aria-label="더보기" title="더보기" aria-expanded={more} aria-controls="moonlit-more" onClick={toggleMore} disabled={!!journey}><Menu size={21}/></button></header>
  <div className={styles.experience}>
   <section className={styles.sceneSection} aria-label={SCENES[scene]}>
    <SceneViewport scene={scene} view={view} portrait={sceneView.portrait} quiet={quiet} reduced={noMotion} ambient={ambient} loading={sceneView.loading} error={sceneError} retry={retry} onError={()=>setSceneError(true)} onRetry={()=>{setSceneError(false);setRetry(v=>v+1);}} onFloor={(x,y)=>{if(ready&&!tour&&y>=60)walk.walkTo({x:Math.max(16,Math.min(84,x)),y:Math.max(71,Math.min(92,y))});}} onView={next=>{if(!journey)void sceneView.request(next);}} viewportRef={worldViewport}>
      <WalkingYeoni journey={journey} kind={character} look={profile.avatar} image={profile.image} x={walk.point.x} y={scene==='hall'&&view==='front'&&(panel==='bow'||journey?.panel==='bow')&&sceneView.portrait?58:walk.point.y} onCross={()=>{if(journey){setView('front');setScene(journey.to);}}} onDone={()=>{if(journey)navigate(journey.panel,journey.to);}}>
       {walking=><><ActivityTransition><Character kind={character} activity={activity} elapsed={bow.session.elapsed} reduced={noMotion} look={profile.avatar} image={profile.image} portrait={profile.portrait} rearId={scene==='hall'&&rearView&&['bow','prayer'].includes(activity)?rearId:undefined} walking={walking||walk.drawing} holding={!!journey&&!walking} attempt={retry} onFailure={()=>setCharacterError(true)}/></ActivityTransition>{characterError&&<button className={styles.characterRetry} onClick={()=>{setCharacterError(false);setRetry(v=>v+1);}}>동작 다시 불러오기</button>}</>}
      </WalkingYeoni>
      {ready&&view==='front'&&!sceneError&&<div className={styles.hotspots} data-photo-hide>
       {HOTSPOTS[scene].map(spot=>{
        if(tour&&(tour!=='walk'||spot.scene!=='hall'))return null;
        const [x,y]=sceneView.portrait?spot.mobile:[spot.x,spot.y];
        return <button key={spot.label} style={{left:x+'%',top:y+'%'}} onClick={()=>activateSpot(spot)} aria-label={spot.label} data-edge={x<30?'left':x>70?'right':undefined} data-lit={tour==='walk'||showSpots} data-hall={spot.scene==='hall'}>
         {(tour==='walk'||showSpots)&&<MapPin size={20}/>}<span>{spot.label}</span>
        </button>;
       })}
       {scene==='pond'&&!tour&&lanterns.map((id,i)=><button key={id} data-lantern style={{left:(sceneView.portrait?54+i*14:42+i*13)+'%',top:(sceneView.portrait?39:47)+(i%2)*6+'%'}} aria-label={'최근 소원 '+(i+1)+' 보기'} onClick={()=>{setSelectedId(id);open('records');}}/>)}
       {!tour&&!walk.drawing&&<button className={styles.friend} style={{left:walk.point.x+'%',top:(walk.point.y-13)+'%'}} aria-label="연이에게 이용 방법 묻기" onClick={()=>{if(talk)open('info');else{setTalk(true);setShowSpots(true);setActivity('greeting');}}}/>}
      </div>}
      {tour==='view'&&ready&&<div className={styles.swipeHint} aria-hidden="true"><Hand size={32}/></div>}
      {pulse>0&&!noMotion&&ambient&&<i key={pulse} className={styles.petals} data-offering={panel==='bow'&&scene==='hall'&&view==='front'} aria-hidden="true" data-photo-hide/>}
    </SceneViewport>
   </section>
   {controls&&<nav className={styles.viewControls} aria-label="주변 둘러보기">
    <button aria-label="왼편에서 보기" disabled={view===VIEWS[0]} onClick={()=>void sceneView.request(nextSceneView(view,-1))}><ChevronLeft size={22}/></button>
    <span className={styles.srOnly} aria-live="polite">{sceneView.loading?'풍경 준비 중':VIEW_LABELS[view]}</span>
    {view!=='front'&&<button data-front onClick={()=>void sceneView.request('front')}>정면</button>}
    <button aria-label="오른편에서 보기" disabled={view===VIEWS.at(-1)} onClick={()=>void sceneView.request(nextSceneView(view,1))}><ChevronRight size={22}/></button>
   </nav>}
   {(sceneView.error||effects.error)&&<p className={styles.sceneMessage} role="status">{sceneView.error||effects.error}</p>}
   <div className={styles.side}>
    {more&&<section id="moonlit-more" className={styles.panel} aria-label="공간 메뉴"><div className={styles.panelHead}><h2>더보기</h2><button aria-label="공간 메뉴 닫기" onClick={()=>{setMore(false);zenTrigger.current?.focus();}}><X size={19}/></button></div><div className={styles.panelBody}><p>오롯이 나 혼자, 마음이 쉬어가는 곳</p><nav className={styles.moreActions} aria-label="더 많은 활동">{(['meditation','fortune','affirmation','custom','music','info'] as const).map(id=><button key={id} onClick={()=>open(id)}>{PANELS[id]}</button>)}<button onClick={()=>{setMore(false);setImmersive(true);}}><Eye size={18}/>풍경만 보기</button><ImmersionControl/><button onClick={()=>void effects.strike()} aria-pressed={effects.playing||effects.loading}><Music2 size={16}/>{effects.loading?'준비 취소':effects.playing?'염불 멈추기':'목탁과 염불'}</button><PhotoStudio poseDrawing={pose=>photoDrawing(character,profile.avatar,profile.image,pose)} disabled={!!journey||sceneView.loading} target={()=>worldViewport.current?.querySelector<HTMLElement>('[data-scene]')||null} onPrepare={()=>bow.pause()}/></nav><p className={styles.small}>풍경을 좌우로 밀어 보세요. 정면에서 소품을 누르면 활동이 시작돼요.</p><label className={styles.check}><input type="checkbox" checked={ambient&&!noMotion} disabled={noMotion} onChange={event=>setAmbient(event.target.checked)}/>풍경 움직임</label>{noMotion&&<p className={styles.small}>가볍게 보기 또는 기기의 모션 감소 설정에 따라 풍경 움직임을 쉬고 있어요.</p>}<label className={styles.check}><input type="checkbox" checked={showSpots} onChange={event=>setShowSpots(event.target.checked)}/>누를 수 있는 곳 표시</label><details className={styles.sceneTools}><summary>소품으로 시작하기</summary><div>{HOTSPOTS[scene].map(spot=><button key={spot.label} onClick={()=>activateSpot(spot)}>{spot.label}</button>)}</div></details></div></section>}

    <div className={panel==='music'?styles.musicPanel:styles.activityPanel} hidden={!panel}>
    {panel?<section className={styles.panel} data-activity={panel} aria-labelledby="space-panel-title"><div className={styles.panelHead}><h2 id="space-panel-title" ref={panelHeading} tabIndex={-1}>{PANELS[panel]}</h2><button aria-label="활동 패널 닫기" onClick={close}><X size={19}/></button></div>
     {panel==='bow'&&<div className={styles.bowControls}>
      {!short&&!active?<div className={styles.lengths}>
       <p role="status">{ended?'오늘의 참배를 마쳤어요.':'얼마나 절할까요?'}</p>
       <button className={styles.primary} onClick={startTriple}>가볍게 삼배하기</button>
       <div>{[9,27,108].map(n=><button key={n} disabled={!longBow.ready||longBow.busy} onClick={()=>chooseLength(n)}>{n}배</button>)}</div>
      </div>:<>
       <div className={styles.count}><strong>{bow.session.completed}</strong><span>/ {bow.session.target}배</span></div>
       <div className={styles.row}>{short?
        doneTriple?<button className={styles.primary} onClick={()=>{if(tour)setTour('wish');open('prayer');}}>소원 빌기</button>:
        <button className={styles.primary} aria-disabled={focusBow} onClick={triple.tap}>{focusBow?'절하는 중':(bow.session.completed+1)+'번째 절하기'}</button>
        :<><button className={styles.primary} disabled={bow.busy} onClick={focusBow?bow.pause:()=>void bow.start()}>{focusBow?'일시정지':'이어서 절하기'}</button><button disabled={bow.busy} onClick={bow.stop}>여기까지</button></>}
       </div>
       <progress value={bow.session.completed} max={bow.session.target} aria-label="완료한 큰절 횟수"/>
      </>}
     </div>}
     <div className={styles.panelBody}>
     {panel==='meditation'&&<><MeditationGuide moving={!noMotion&&ambient} character={character==='custom'&&profile.avatar.species==='yeongnyangi'?'cat':character} onActivityChange={active=>setActivity(current=>active?'meditation':current==='meditation'?'idle':current)}/>
      <details className={styles.guideMusic}>
       <summary><Music2 size={18} aria-hidden="true"/>명상 음악 고르기<ChevronRight size={18} aria-hidden="true"/></summary>
       <MusicPlayer scope={profile.scope} open/>
      </details>
      <div className={styles.row}><button onClick={()=>open('affirmation')}>나를 위한 한마디</button><button onClick={close}>명상 마치기</button></div>
      <p className={styles.small}>음악을 바꿔도 명상은 이어져요. 다른 활동으로 옮기면 안내가 끝나요.</p>
      <a className={styles.actionLink} href="/moonlit-lotus/?ritual=1">호흡부터 시작하는 참배<ArrowRight size={18}/></a></>}
     {panel==='prayer'&&<WishBook key={initial?.id||'new'} scope={profile.scope} initial={initial} onSaved={row=>{audio.sfx('lantern');setSelectedId(row.id);if(tour)setTour('records');}} onRecords={()=>open('records')}/>}
     {panel==='beads'&&<PrayerBeads scope={profile.scope} onComplete={()=>{audio.sfx('bell');setRefresh(n=>n+1);}}/>}
     {panel==='affirmation'&&<>{speaking?<div className={styles.affirmationReading}><p>{affirmation}</p><button disabled={savingText} onClick={()=>saveText('affirmation')}>소리 내어 읽었어요</button><button onClick={()=>setSpeaking(false)}>문장 고치기</button></div>:<><p>이곳에서는 나의 목소리로, 나에게 다정한 말을 건네요.</p><label className={`${styles.field} ${styles.affirmationField}`}><span><Heart size={17} aria-hidden="true"/>오늘의 확언</span><textarea maxLength={2000} value={affirmation} onChange={event=>setAffirmation(event.target.value)}/></label><div className={styles.row}><button className={styles.primary} onClick={()=>setSpeaking(true)}>소리 내어 읽기</button><button onClick={()=>{const picked=pickTrainingAffirmation('회복력 강화',affirmIndex);setAffirmIndex(picked.index);setAffirmation(picked.text);}}>다른 문장 만나기</button></div></>}<p className={styles.panelNote}>직접 읽고 ‘읽었어요’를 누르면 나의 기록에 남아요. 마이크를 켜거나 녹음하지 않아요.</p></>}
     {panel==='bow'&&<>
      {(short||active)&&<><p className={styles.phase} role="status">{doneTriple?'삼배를 마쳤어요. 마음에 고요한 쉼이 남기를 바라요.':focusBow?phase:short?'한 번 누르면 한 번 절해요.':'잠시 쉬는 중이에요.'}</p><progress className={styles.cycle} value={bow.session.elapsed} max={CYCLE_MS} aria-label="현재 큰절 동작 진행"/></>}
      <details className={styles.bowOptions}><summary>방향·속도·소리 설정</summary>
       {!short&&<p className={styles.small}>한 배를 마칠 때마다 기록해요. 화면을 떠나면 잠시 멈춰요.</p>}
       <BowFacingControl rearView={rearView} onChange={changeBowFacing} disabled={!!journey}/>
       {!short&&<button onClick={()=>setImmersive(true)}>절하는 모습만 보기</button>}
      <label className={styles.field}>목탁·염불 음량<input aria-label="목탁·염불 음량" type="range" min="0" max="1" step="0.05" value={effects.volume} onChange={e=>effects.changeVolume(Number(e.target.value))}/></label><p className={styles.small}>태국 사찰의 염불과 목탁을 반복해서 들을 수 있어요. 다시 누르면 멈춰요.</p>
      <label className={styles.field}>동작 속도<select value={bow.session.pendingSpeed} onChange={event=>(short?triple.speed:bow.speed)(Number(event.target.value))}><option value={.75}>천천히</option><option value={1}>편안하게</option><option value={1.25}>조금 빠르게</option></select></label>
      {bow.session.pendingSpeed!==bow.session.speed&&<p>다음 절부터 새 속도로 이어져요.</p>}
      <p className={styles.small}>캐릭터와 함께하는 온라인 참배예요. 나의 몸을 측정하거나 횟수를 판정하지 않아요.</p></details>
      {short&&triple.save==='failed'&&<p role="alert">삼배를 마쳤지만 이 기기에 기록을 저장하지 못했어요.</p>}
      {bow.notice&&<p role="alert">{bow.notice}</p>}
     </>}
     {panel==='fortune'&&<><div className={styles.fortuneLetter}><Flower2 size={26} aria-hidden="true"/><time dateTime={day}>{day}</time>{fortuneBusy?<p role="status">오늘의 흐름을 확인하고 있어요.</p>:fortuneError?<p role="alert">오늘의 흐름을 불러오지 못했어요.<button onClick={loadFortune}>다시 확인</button></p>:<p>{fortune}</p>}</div><Link className={styles.actionLink} href="/today/">오늘의 운세 자세히 보기<ArrowRight size={18} aria-hidden="true"/></Link><p className={styles.panelNote}>돌아오면 마지막 완료 횟수부터 이어갈 수 있어요.</p></>}
     {panel==='records'&&<><VisitLotus scope={profile.scope} refresh={refresh}/><PrivateRecords scope={profile.scope} selectedId={selectedId} onPray={row=>{open('prayer');setInitial(row);}}/></>}
     {panel==='custom'&&<><CharacterChooser profile={profile} reduced={noMotion} onChange={()=>{bow.pause();setJourney(null);setCharacterError(false);setNotice('');}}/>
      <div className={styles.displayOptions}><label className={styles.check}><input type="checkbox" checked={light} onChange={event=>setLight(event.target.checked)}/>가볍게 보기 · 풍경과 캐릭터 움직임 줄이기</label><p className={styles.small}>화면 표현만 바뀌고 진행 중인 108배와 완료 횟수는 유지돼요.{reduced?' 기기의 모션 감소 설정도 적용 중이에요.':''}</p></div>
     </>}
     {notice&&<p role="status" className={styles.status}>{notice}</p>}
     {panel==='info'&&<><button className={styles.primary} onClick={restart}>이용 방법 다시 보기</button><p>마당 바닥을 누르면 연이가 걸어가요. 풍경을 옆으로 밀어 둘러보고, 법당을 눌러 절해 보세요.</p><p>염주는 아래로 당겨 한 알씩 넘겨요. 소원 빌기에서 연등을 띄우고 내 소원에서 다시 볼 수 있어요.</p><a className={styles.actionLink} href="/moonlit-lotus/?ritual=1">호흡부터 시작하는 참배</a><p>다른 사람이 접속해도 이 공간에는 나의 캐릭터만 머물러요. 기도와 기록은 이 브라우저에만 저장돼요. 다른 이용자의 공간과 연결되지 않으며 공개되지 않아요.</p><Link className={styles.actionLink+' '+styles.storyLink} href="/moonlit-lotus/story/">{/* eslint-disable-next-line @next/next/no-img-element */}<img className={styles.storyThumb} src="/assets/moonlit-lotus/story-v1/cut-01-640.webp" width={96} height={48} loading="lazy" decoding="async" alt=""/><span>웹툰 · 연이가 쉬어 가는 15컷 이야기</span></Link><p className={styles.small}>목탁 음원: <a href="https://freesound.org/people/jonopodmore/sounds/607215/" target="_blank" rel="noopener noreferrer">Mokugyo · jonopodmore</a> / CC0 · 낮은 음색으로 보정. 염불: <a href="https://freesound.org/people/razajac/sounds/275676/" target="_blank" rel="noopener noreferrer">Thai Chanting · razajac</a> / CC0 · 태국 사찰 현장 녹음. 두 음원을 혼합해 반복 재생합니다.</p><p className={styles.small}>{day} · 달빛 연화당</p><Link href="/moonlit-lotus/model-review/">연이 동작 살펴보기</Link></>}
    </div></section>:null}
    {panel!=='meditation'&&<MusicPlayer scope={profile.scope} open={panel==='music'}/>}
    </div>
   </div>
   <FeatureMenu tour={tour} greeting={tips} onOpen={open} onNext={guideNext} onSkip={finishTour} travelling={!!journey} hidden={quiet||!!panel||more}/>
  </div>
  {quiet&&<div className={styles.zenControls}><button ref={zenExit} onClick={leaveQuiet}><Eye size={17}/>메뉴 보기</button>{active&&<><span>{bow.session.completed} / {bow.session.target}배</span><button onClick={bow.session.status==='running'?bow.pause:()=>void bow.start()}>{bow.session.status==='running'?'일시정지':'이어서 하기'}</button></>}</div>}

 </main>;
}
