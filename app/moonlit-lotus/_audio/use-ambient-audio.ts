"use client";
// 참배 흐름의 배경 음악·효과음. 엔진 하나를 만들고 선호(cd:moonlit-music:v1)·탭 전환·다른 탭 오디오와 맞춘다.
// 참배와 자유 마당은 같은 엔진을 사용한다. 연화당을 나갈 때만 엔진을 정리한다.
import {createContext,createElement,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {createAudioEngine,defaultEngineDeps,type AudioEngine,type EngineSnapshot,type SfxName} from './audio-engine';
import {browserStorage,readPreference,writePreference,defaultPreference,type MusicPreference} from './music-preference';
import {DEFAULT_TRACK_ID,RITUAL_TRACKS,TRACK_IDS,trackIndex,type RitualTrack} from './tracks';
export const AUDIO_CHANNEL='cd:moonlit-audio';
const idle:EngineSnapshot={playback:'idle',trackId:null,volume:defaultPreference(DEFAULT_TRACK_ID).volume,volumeFixed:false,sfx:true,gain:false};
function useAudioEngine(){
 const [repeat,setRepeat]=useState(false),[shuffle,setShuffle]=useState(false);
 const [minutes,setMinutes]=useState(0);
 const options=useRef({repeat,shuffle});
 useEffect(()=>{options.current={repeat,shuffle};},[repeat,shuffle]);
 const engine=useRef<AudioEngine|null>(null),preference=useRef<MusicPreference>(defaultPreference(DEFAULT_TRACK_ID));
 const bus=useRef<BroadcastChannel|null>(null),resumeOnShow=useRef(false);
 const [snapshot,setSnapshot]=useState<EngineSnapshot>(idle);
 const [selected,setSelected]=useState(DEFAULT_TRACK_ID);
 const remember=useCallback((patch:Partial<MusicPreference>)=>{
  const next={...preference.current,...patch};preference.current=next;
  writePreference(browserStorage(),next);
  if(patch.trackId)setSelected(patch.trackId);
  return next;
 },[]);
 const start=useCallback((track:RitualTrack,crossfade=true)=>{
  const current=engine.current;
  if(!current)return;
  void current.play(track,{crossfade});
 },[]);
 const move=useCallback((direction:1|-1,ended=false)=>{
  const current=engine.current;if(!current)return;
  const length=RITUAL_TRACKS.length;
  const step=ended&&options.current.repeat?0:options.current.shuffle&&length>1?1+Math.floor(Math.random()*(length-1)):direction;
  const index=(trackIndex(preference.current.trackId)+step+length)%length;
  // 이미 끝난 곡을 한 번 더 재생할 때에도 엔진이 재생 중으로 판단하지 않도록 한다.
  if(ended&&step===0)current.pause();
  const track=RITUAL_TRACKS[index];
  remember({trackId:track.id});
  const status=current.snapshot().playback;
  if(ended||status==='playing'||status==='loading')start(track,!ended);
 },[remember,start]);
 useEffect(()=>{
  const saved=readPreference(browserStorage(),TRACK_IDS,DEFAULT_TRACK_ID);
  preference.current=saved;setSelected(saved.trackId);
  const created=createAudioEngine(defaultEngineDeps(()=>move(1,true)));
  engine.current=created;
  created.setVolume(saved.muted?0:saved.volume);created.setSfxEnabled(saved.sfx);
  let previous=created.snapshot().playback;
  const off=created.subscribe(value=>{
   // 이 탭에서 음악이 흐르기 시작하면 다른 탭의 연화당 음악을 멈춘다.
   if(value.playback==='playing'&&previous!=='playing'){try{bus.current?.postMessage('playing');}catch{/* 닫힌 채널 */}}
   previous=value.playback;setSnapshot(value);
  });
  setSnapshot(created.snapshot());
  if(typeof BroadcastChannel!=='undefined'){
   try{
    const channel=new BroadcastChannel(AUDIO_CHANNEL);bus.current=channel;
    channel.onmessage=()=>{resumeOnShow.current=false;const status=created.snapshot().playback;if(status==='playing'||status==='loading')created.pause();};
   }catch{bus.current=null;}
  }
  const visibility=()=>{
   const status=created.snapshot().playback;
   if(document.hidden){if(status==='playing'||status==='loading'){resumeOnShow.current=true;created.pause();}return;}
   if(resumeOnShow.current){resumeOnShow.current=false;start(RITUAL_TRACKS[trackIndex(preference.current.trackId)],false);}
  };
  const pageHide=()=>{resumeOnShow.current=false;created.pause();};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',pageHide);
  let cancelled=false;
  queueMicrotask(()=>{
   // 자동재생이 허용되는 환경(앱 WebView 등)에서는 바로 흐른다. 막히면 blocked 로 남고 입장 탭이 다시 튼다.
   if(cancelled||!saved.auto||saved.muted||saved.volume===0||document.hidden)return;
   // 방문자가 이미 듣고 있는 다른 미디어는 자동재생으로 끊지 않는다.
   if(Array.from(document.querySelectorAll('audio,video')).some(other=>!(other as HTMLMediaElement).paused))return;
   start(RITUAL_TRACKS[trackIndex(saved.trackId)],false);
  });
  return()=>{
   cancelled=true;off();created.destroy();engine.current=null;resumeOnShow.current=false;
   try{bus.current?.close();}catch{/* 이미 닫힘 */}bus.current=null;
   document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pageHide);
  };
 },[move,start]);
 /** 입장 탭 핸들러 안에서 동기적으로 부른다. await 를 넣으면 제스처 창을 놓친다. */
 const begin=useCallback(()=>{
  const current=engine.current;if(!current)return;
  current.unlock();
  const saved=preference.current,status=current.snapshot().playback;
  if(saved.auto&&!saved.muted&&saved.volume>0&&status!=='playing'&&status!=='loading')start(RITUAL_TRACKS[trackIndex(saved.trackId)],false);
 },[start]);
 // 직접 마당 링크로 온 경우에는 별도의 입장 버튼이 없다. 첫 실제 동작에서만 재생을 재시도한다.
 useEffect(()=>{
  const activate=(event:Event)=>{
   if(!(event.target instanceof Element)||!event.target.closest('main[data-scene-name]'))return;
   if(event.target.closest('[data-moonlit-player],[data-bgm],a'))return;
   if(event instanceof KeyboardEvent&&!['Enter',' ','ArrowRight','ArrowLeft'].includes(event.key))return;
   const status=engine.current?.snapshot().playback;
   if(status==='blocked'||status==='idle')begin();
   else engine.current?.unlock();
   remove();
  };
  const remove=()=>{
   document.removeEventListener('click',activate,true);
   document.removeEventListener('keydown',activate,true);
  };
  document.addEventListener('click',activate,true);
  document.addEventListener('keydown',activate,true);
  return remove;
 },[begin]);
 useEffect(()=>{
  if(!minutes)return;
  const deadline=Date.now()+minutes*60000;
  const stop=()=>{
   if(Date.now()<deadline)return;
   resumeOnShow.current=false;
   engine.current?.pause();
   remember({auto:false});
   setMinutes(0);
  };
  const timer=setTimeout(stop,minutes*60000);
  document.addEventListener('visibilitychange',stop,true);
  return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',stop,true);};
 },[minutes,remember]);
 const toggle=useCallback(()=>{
  const current=engine.current;if(!current)return;
  const status=current.snapshot().playback;
  if(status==='playing'||status==='loading'){current.pause();remember({auto:false});return;}
  current.unlock();
  const saved=remember({auto:true,muted:false});
  if(current.snapshot().volume===0){current.setVolume(saved.volume||defaultPreference(DEFAULT_TRACK_ID).volume);remember({volume:current.snapshot().volume});}
  start(RITUAL_TRACKS[trackIndex(saved.trackId)]);
 },[remember,start]);
 const select=useCallback((id:string)=>{
  const current=engine.current;if(!current)return;
  current.unlock();
  const saved=remember({trackId:id,auto:true});
  start(RITUAL_TRACKS[trackIndex(saved.trackId)]);
 },[remember,start]);
 const setVolume=useCallback((value:number)=>{engine.current?.setVolume(value);remember({volume:Math.max(0,Math.min(1,value)),muted:false});},[remember]);
 const setSfx=useCallback((enabled:boolean)=>{engine.current?.setSfxEnabled(enabled);remember({sfx:enabled});},[remember]);
 const sfx=useCallback((name:SfxName)=>engine.current?.sfx(name)??false,[]);
 return {
  // snapshot.sfx(켜짐 여부)는 아래 sfx(재생 함수)와 이름이 겹쳐 sfxOn 으로 따로 낸다.
  ...snapshot,sfxOn:snapshot.sfx,selected,tracks:RITUAL_TRACKS,
  begin,toggle,select,setVolume,setSfx,sfx,repeat,setRepeat,shuffle,setShuffle,minutes,setMinutes,
  next:useCallback(()=>move(1),[move]),prev:useCallback(()=>move(-1),[move]),
 };
}
export type AmbientAudio=ReturnType<typeof useAudioEngine>;
const AmbientAudioContext=createContext<AmbientAudio|null>(null);
export function AmbientAudioProvider({children}:{children:ReactNode}){
 const audio=useAudioEngine();
 return createElement(AmbientAudioContext.Provider,{value:audio},children);
}
export function useAmbientAudio(){
 const audio=useContext(AmbientAudioContext);
 if(!audio)throw new Error('Moonlit audio needs AmbientAudioProvider');
 return audio;
}
