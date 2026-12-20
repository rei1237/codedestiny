"use client";
import {useEffect,useRef,useState} from 'react';
import type {Character} from '../_lib/session-policy';
import {advanceGuide,guideDuration,guideCueAt,initialGuide,meditationCue,type GuideState,type GuidePace} from '../_lib/meditation-guide';
import styles from './MeditationGuide.module.css';
export default function MeditationGuide({character,onActivityChange,moving}:{character:Character;moving:boolean;onActivityChange:(active:boolean)=>void}){
 const [state,setState]=useState<GuideState>(initialGuide),[hidden,setHidden]=useState(false);
 const [pace,setPace]=useState<GuidePace>('standard');
 const active=useRef(onActivityChange);active.current=onActivityChange;
 const running=state.status==='running';
 useEffect(()=>{active.current(running||hidden);},[running,hidden]);
 useEffect(()=>()=>active.current(false),[]);
 useEffect(()=>{
  const pause=()=>setState(s=>s.status==='running'?{...s,status:'paused'}:s);
  const visibility=()=>{if(document.hidden)pause();};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',pause);window.addEventListener('popstate',pause);
  return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pause);window.removeEventListener('popstate',pause);};
 },[]);
 useEffect(()=>{
  if(!running)return;
  let previous=performance.now();
  const timer=setInterval(()=>{const now=performance.now(),delta=now-previous;previous=now;setState(s=>document.hidden?{...s,status:'paused'}:advanceGuide(s,delta,pace));},250);
  return()=>clearInterval(timer);
 },[running,pace]);
 const cue=guideCueAt(state.elapsed,pace),ended=state.status==='complete'||state.status==='stopped';
 const start=()=>{setHidden(false);setState(s=>s.status==='paused'?{...s,status:'running'}:{status:'running',elapsed:0});};
 const toggle=()=>{setHidden(value=>!value);setState(s=>s.status==='running'?{...s,status:'paused'}:s);};
 const duration=guideDuration(pace),remaining=Math.ceil((duration-state.elapsed)/1000);
 const inProgress=running||state.status==='paused';
 return <section className={styles.guide} aria-label="짧은 명상 안내" data-guide-status={state.status}>
  {!hidden&&!inProgress&&<>
   <p className={styles.intro}>{character==='cat'?'영냥이':'연이'}와 함께하는 호흡 명상</p>
   <label className={styles.pace}>안내 속도<select value={pace} onChange={event=>setPace(event.target.value==='slow'?'slow':'standard')}><option value="standard">기본 · 2분 30초</option><option value="slow">천천히 · 약 3분 30초</option></select></label>
  </>}
  {inProgress&&!hidden&&<div className={styles.time}><progress value={state.elapsed} max={duration} aria-label="명상 진행 시간"/><span>{running?'남은 시간':'일시정지'} {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</span></div>}
  <div className={styles.cue} data-moving={moving&&(running||hidden)}>
   {(hidden||inProgress)&&<span aria-hidden="true"/>}
   <p aria-live="polite" aria-atomic="true">{hidden?'안내 없이, 내 호흡에 맞춰 머물러요.':state.status==='ready'?'눈을 떠도 좋아요. 숨은 평소처럼 편하게 쉬고, 불편하면 언제든 멈추세요.':state.status==='complete'?'안내를 마쳤어요. 느낀 만큼이면 충분해요. 준비되면 일상으로 돌아가요.':state.status==='stopped'?'여기까지 쉬었어요. 다시 시작하거나 조용히 머물러도 좋아요.':state.status==='paused'?(cue.quiet?'잠시 쉬고 있어요. 준비되면 이어서 해요.':meditationCue(character,cue.index)):!cue.quiet?meditationCue(character,cue.index):''}</p>
   {!hidden&&running&&cue.quiet&&<p aria-hidden="true" className={styles.quiet}>잠시, 편한 감각에 머물러요.</p>}
  </div>
  <div className={styles.controls}>
   {!hidden&&(running?<button type="button" onClick={()=>setState(s=>({...s,status:'paused'}))}>일시정지</button>:<button type="button" className={styles.start} onClick={start}>{state.status==='paused'?'이어서 하기':ended?'다시 시작':'명상 시작'}</button>)}
   {(running||state.status==='paused')&&<button type="button" onClick={()=>setState(s=>({...s,status:'stopped'}))}>여기까지</button>}
   <button type="button" aria-pressed={hidden} onClick={toggle}>{hidden?'안내 보기':inProgress?'안내 숨기기':'자유 명상'}</button>
  </div>
 </section>;
}
