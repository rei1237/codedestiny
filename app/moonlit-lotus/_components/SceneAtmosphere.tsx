"use client";
import {memo,useEffect,useRef,useState} from 'react';
import type {Scene,SceneView} from '../_lib/scene-views';
import styles from './scene-atmosphere.module.css';

/** The fish crosses only the open water in the front-facing pond illustration. */
function Koi(){
 return <svg className={styles.koi} viewBox="0 0 72 32" focusable="false">
  <path className={styles.tail} d="M25 16 Q12 5 1 6 Q4 13 10 16 Q4 19 1 26 Q12 27 25 16" fill="#f9c9a4"/>
  <path d="M43 12 Q35 2 45 2 L55 10 M43 20 Q35 30 45 30 L55 22" fill="#fce7c1" opacity=".76"/>
  <path d="M16 16 C31 12 44 4 57 7 Q71 10 71 16 Q71 22 57 25 C44 28 31 20 16 16" fill="#fff2da"/>
  <path d="M27 13 Q38 8 41 15 T33 21 L23 17 Z M48 7 Q56 5 63 9 Q53 13 57 19 T47 21 Q53 14 48 7" fill="#e7804d"/>
  <path d="M61 11h2 M61 21h2" stroke="#5f4553" strokeWidth="2" strokeLinecap="round"/>
 </svg>;
}

function AltarLights(){
 return <>
  <i className={styles.halo}/><i className={styles.reflection}/>
  <i className={styles.flame}/><i className={styles.flameRight}/>
  <svg className={styles.incense} viewBox="0 0 24 80" focusable="false">
   <path d="M12 80V65" stroke="#865446" strokeWidth="1.6"/>
   <circle cx="12" cy="65" r="1.5" fill="#ffcd76"/>
   <path className={styles.smoke} d="M12 64 C22 46 -2 42 10 28 S20 13 13 3" fill="none" stroke="#fff6df" strokeWidth="2.1" strokeLinecap="round"/>
  </svg>
 </>;
}

/** Decorative motion has no clock or relationship to the private bow session. */
export default memo(function SceneAtmosphere({scene,view,portrait,disabled}:{scene:Scene;view:SceneView;portrait:boolean;disabled:boolean}){
 const element=useRef<HTMLDivElement>(null);
 const [playing,setPlaying]=useState(false);
 useEffect(()=>{
  if(disabled){setPlaying(false);return;}
  const target=element.current;if(!target)return;
  let visible=false,leaving=false;
  const sync=()=>setPlaying(visible&&!leaving&&!document.hidden);
  const hide=()=>{leaving=true;sync();};
  const show=()=>{leaving=false;sync();};
  const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);sync();});
  observer.observe(target);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show);
  return()=>{observer.disconnect();document.removeEventListener('visibilitychange',sync);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',show);};
 },[disabled]);
 if(disabled)return null;
 return <div ref={element} className={styles.atmosphere} aria-hidden="true" data-photo-hide data-atmosphere-scene={scene} data-portrait={portrait} data-playing={playing}>
  {view==='front'&&(scene==='pond'?<div className={styles.water}><i/><i/></div>:<><i className={styles.lampLeft}/><i className={styles.lampRight}/></>)}
  {scene!=='hall'&&<div className={styles.petals}><i/><i/><i/></div>}
  {view==='front'&&scene==='pond'&&<Koi/>}
  {view==='front'&&scene==='hall'&&<AltarLights/>}
  <div className={styles.motes}><i/><i/><i/></div>
 </div>;
});
