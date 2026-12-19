"use client";
import {useState} from 'react';
import {useAmbientAudio} from '../_audio/use-ambient-audio';
import styles from '../space.module.css';

export default function MusicPlayer({open}:{scope:string;open:boolean}){
 const audio=useAmbientAudio();
 const {tracks,repeat,setRepeat,shuffle,setShuffle,minutes,setMinutes,next}=audio;
 const [query,setQuery]=useState('');
 const index=Math.max(0,tracks.findIndex(track=>track.id===audio.selected));
 const track=tracks[index],playing=audio.playback==='playing',loading=audio.playback==='loading';
 const deviceVolume=audio.volumeFixed&&!audio.gain;
 return <section className={styles.music} data-moonlit-player data-open={open} aria-label="명상 음악" hidden={!open}>
  <div className={styles.musicNow}>
   <div><small>{playing?'지금 흐르는 음악':loading?'음악을 불러오고 있어요':'선택한 음악'}</small><strong>{track.title}</strong></div>
   <button className={styles.primary} onClick={audio.toggle}>{playing||loading?'음악 멈추기':audio.playback==='blocked'?'소리 켜기':'음악 재생'}</button>
   <button onClick={next}>다음 곡</button>
  </div>
  {audio.playback==='error'&&<p role="alert">음악을 불러오지 못했어요. 다른 곡을 고르거나 다시 시도해 주세요.<button onClick={audio.toggle}>음악 다시 시도</button></p>}
  {open&&<div className={styles.row}>
   {deviceVolume?<p className={styles.small}>기기에서 음량을 조절해 주세요.</p>:<label className={styles.field}>음량 {Math.round(audio.volume*100)}%
    <input type="range" min="0" max="1" step=".05" value={audio.volume} onChange={event=>audio.setVolume(Number(event.target.value))}/>
   </label>}
   <button aria-pressed={audio.sfxOn} onClick={()=>audio.setSfx(!audio.sfxOn)}>효과음 {audio.sfxOn?'켜짐':'꺼짐'}</button>
  </div>}
  {open&&<><div className={styles.row}><button aria-pressed={repeat} onClick={()=>setRepeat(v=>!v)}>한 곡 반복</button><button aria-pressed={shuffle} onClick={()=>setShuffle(v=>!v)}>셔플</button></div><label className={styles.field}>자동 멈춤<select value={minutes} onChange={event=>{setMinutes(Number(event.target.value));}}><option value={0}>설정 안 함</option><option value={5}>5분</option><option value={15}>15분</option><option value={30}>30분</option><option value={60}>60분</option></select></label>
  <label className={styles.field}>음악 찾기<input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="곡 제목으로 찾기" /></label>
  <ul className={styles.trackList}>{tracks.map((item,i)=>item.title.toLowerCase().includes(query.toLowerCase())&&<li key={item.id}><button aria-pressed={i===index} onClick={()=>audio.select(item.id)}>{item.title}{i===index&&playing?' · 재생 중':''}</button></li>)}</ul>
  {!tracks.some(item=>item.title.toLowerCase().includes(query.toLowerCase()))&&<p>맞는 곡이 없어요. 다른 이름으로 찾아보세요.</p>}
  <p className={styles.small}>마당과 법당을 오갈 때도 음악이 이어져요. 연화당을 나가면 음악이 멈춰요.</p></>}
 </section>;
}
