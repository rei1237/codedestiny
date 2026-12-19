"use client";
import {useRef,useState} from 'react';
import type {RitualT} from './use-ritual-t';
import {PROPS} from './ritual-views';
import styles from './ritual.module.css';
import space from '../space.module.css';
/** 소원 한 줄. 연등을 위로 밀거나 버튼을 누르면 떠오른다. */
export default function WishLantern({sent,saving,onSend,t}:{sent:boolean;saving:boolean;onSend:(text:string)=>void;t:RitualT}){
 const [text,setText]=useState('');
 const start=useRef<number|null>(null);
 const ready=text.trim().length>0&&!sent&&!saving;
 const send=()=>{if(ready)onSend(text);};
 return <div className={styles.wish}>
  <div className={styles.lantern} data-sent={sent} data-ready={ready} role="img" aria-label={t('wish.lantern')}
   onPointerDown={event=>{start.current=event.clientY;event.currentTarget.setPointerCapture(event.pointerId);}}
   onPointerUp={event=>{const from=start.current;start.current=null;if(from!==null&&from-event.clientY>48)send();}}
   onPointerCancel={()=>{start.current=null;}}>
   {/* 이름은 바깥 role=img 가 갖는다. 그림 두 장(꺼짐·켜짐)은 같은 실루엣이라 겹쳐 크로스페이드한다. */}
   <img className={styles.lanternArt} src={PROPS.lanternDim} alt="" decoding="async" draggable={false}/>
   <img className={styles.lanternArt} data-lit src={PROPS.lanternLit} alt="" decoding="async" draggable={false}/>
  </div>
  {!sent&&<>
   <label className={styles.wishLabel} htmlFor="ritual-wish">{t('wish.label')}</label>
   <textarea id="ritual-wish" className={styles.wishInput} rows={2} readOnly={saving} maxLength={300} aria-describedby="wish-storage" value={text} placeholder={t('wish.placeholder')} onChange={event=>setText(event.target.value)}/>
   <p id="wish-storage" className={styles.hint}>{t('wish.storage')}</p>
   <button type="button" aria-busy={saving} className={space.primary+' '+styles.action} disabled={!ready} onClick={send}>{t('wish.send')}</button>
   <p className={styles.hint}>{t('wish.swipe')}</p>
  </>}
 </div>;
}
