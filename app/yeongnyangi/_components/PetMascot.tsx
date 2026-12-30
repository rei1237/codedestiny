'use client';

import {useEffect,useRef,useState,type CSSProperties,type Ref} from 'react';
import {Fish,MessageCircle,PauseCircle,PawPrint,PlayCircle,Sparkles} from 'lucide-react';
import {MasterMotionPatch} from '@/app/components/master-motion/MasterMotion';
import {masterMotionPatch} from '@/lib/master-motion/sheets.mjs';
import styles from './pet-mascot.module.css';
import {useLandingPetMotion} from './useLandingPetMotion';

const ORIGINAL='/assets/yeongnyangi/original/hero-800.webp';
const ATLAS='/assets/yeongnyangi/original/mascot-reactions.webp';
const REACTIONS=['눈을 깜빡이며 고개를 갸웃해요.','앞발을 들어 인사해요.','고등어를 꼭 끌어안아요.','별빛 사이로 살짝 뛰어요.'] as const;
const HOLD_MS=950;
const LOAD_WINDOW_MS=2600;
const BLINK=masterMotionPatch('yeongnyangi','mascot');
type Props={atlasSize?:number;className?:string;alt:string;onReact?:(reaction:number,direct?:boolean)=>void;priority?:boolean;sizes?:string;variant?:'room'|'landing'};
type Press={row:number;turn:number};
type LoadState='idle'|'loading'|'ready'|'failed';

export default function PetMascot(props:Props){
 return props.variant==='landing'?<LandingPetMascot {...props}/>:<RoomPetMascot {...props}/>;
}

const PET_ACTIONS = [
  { row: 1, label: '인사하기', icon: PawPrint },
  { row: 0, label: '말 걸기', icon: MessageCircle },
  { row: 2, label: '간식 주기', icon: Fish },
  { row: 3, label: '놀아 주기', icon: Sparkles },
] as const;

function LandingPetMascot({className,alt,onReact,priority,sizes}:Props){
 const {
   canvas, active, feedback, pet, portrait, idleCanvas, awake, react,
   startDrag, stroke, still, toggle, prefersReducedMotion, playingRow,
 } = useLandingPetMotion((row,direct) => onReact?.(row,direct), BLINK?.sheet.src);
 return <>
  <button type="button" className={[styles.button,className].filter(Boolean).join(' ')} aria-label="영냥이 쓰다듬기"
   onPointerDown={startDrag} onPointerMove={stroke} onClick={pet}
   data-reaction={feedback?.row} data-pet-placement="landing">
   <span className={styles.canvas}>
    <Portrait alt={alt} sizes={sizes} priority={priority} hidden={active || awake} portrait={portrait}/>
    <MasterMotionPatch patch={BLINK} paused={active || awake || still}/>
    <canvas ref={canvas} aria-hidden="true" className={styles.landingSprite} width={1} height={1}
     data-pet-sprite={active?'active':'idle'}/>
    <canvas ref={idleCanvas} aria-hidden="true" className={styles.landingSprite} width={1} height={1}
     data-pet-rig={awake?'ready':'idle'}/>
   </span>
   <span aria-hidden="true" className={styles.invitation}>✧ 한 번 쓰다듬어 봐</span>
  </button>
  <div className={styles.petActions} role="group" aria-label="영냥이와 놀기">
    {PET_ACTIONS.map(({ row, label, icon: Icon }) => (
      <button type="button" key={row} data-playing={playingRow === row || undefined}
        onClick={() => react(row)}>
        <Icon size={20} aria-hidden="true"/>{label}
      </button>
    ))}
  </div>
  {!prefersReducedMotion && <button type="button" className={styles.pause} aria-pressed={still}
    aria-label="영냥이 동작 줄이기" title={still?'동작 켜기':'동작 줄이기'} onClick={toggle}>
    {still ? <PlayCircle size={22} aria-hidden="true"/> : <PauseCircle size={22} aria-hidden="true"/>}
  </button>}
  <span className={styles.status} role="status">{feedback&&'영냥이가 '+REACTIONS[feedback.row]}</span>
 </>;
}

function Portrait({alt,sizes,priority,hidden,portrait}:Pick<Props,'alt'|'sizes'|'priority'>&{hidden:boolean;portrait?:Ref<HTMLImageElement>}){
 return <img ref={portrait} className={hidden?styles.inactive:undefined} src={ORIGINAL}
  srcSet={portrait ? undefined : "/assets/yeongnyangi/original/hero-480.webp 480w, /assets/yeongnyangi/original/hero-800.webp 800w"}
  sizes={portrait ? undefined : sizes} width={800} height={800} alt={alt} {...(priority?{fetchPriority:'high' as const}:{})}/>;
}

export function RoomPetMascot({atlasSize=1024,className,alt,onReact,priority=false,sizes='(min-width: 900px) 410px, 285px'}:Props){
 const [press,setPress]=useState<Press|null>(null);
 const [atlas,setAtlas]=useState<LoadState>('idle');
 const [announcement,setAnnouncement]=useState('');
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const turn=useRef(-1);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 function endPressAfter(ms:number){
  if(timer.current)clearTimeout(timer.current);
  timer.current=setTimeout(()=>setPress(null),ms);
 }
 function settleAtlas(ok:boolean){
  setAtlas(ok?'ready':'failed');
  if(press)endPressAfter(HOLD_MS);
 }
 function pet(){
  const id=++turn.current,row=id%REACTIONS.length;
  setPress({row,turn:id});
  setAnnouncement('영냥이가 '+REACTIONS[row]);
  onReact?.(row);
  // Allow a cold download a short window, then start the full animation when decoded.
  endPressAfter(atlas==='idle'||atlas==='loading'?LOAD_WINDOW_MS:HOLD_MS);
  if(atlas==='idle')setAtlas('loading');
 }
 const painted=press&&atlas==='ready';
 return <>
  <button type="button" className={[styles.button,className].filter(Boolean).join(' ')} aria-label="영냥이 쓰다듬기" onClick={pet} data-reaction={press?.row} data-pet-placement="room">
   <span className={styles.canvas}>
    <Portrait alt={alt} sizes={sizes} priority={priority} hidden={Boolean(painted)}/>
    <MasterMotionPatch patch={BLINK} paused={Boolean(press)}/>
    {(atlas==='loading'||atlas==='ready')&&<span aria-hidden="true" className={styles.spriteWindow} data-pet-sprite={painted?'active':'idle'}>
     <img src={ATLAS} alt="" width={1024} height={1024} className={styles.atlas}
      onLoad={({currentTarget:img})=>settleAtlas(img.naturalWidth===atlasSize&&img.naturalHeight===atlasSize)}
      onError={()=>settleAtlas(false)}
      data-motion={painted?(press.turn%2===0?'even':'odd'):undefined}
      style={{'--pet-row':`${-(press?.row??0)*25}%`} as CSSProperties}/>
    </span>}
    {press&&!painted?<span key={press.turn} aria-hidden="true" className={styles.fallbackReaction}>✦</span>:null}
   </span>
   <span aria-hidden="true" className={styles.invitation}>✧ 한 번 쓰다듬어 봐</span>
  </button>
  <span className={styles.status} role="status">{announcement}</span>
 </>;
}
