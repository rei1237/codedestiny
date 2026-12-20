'use client';
import {ChevronRight,Music2} from 'lucide-react';
import styles from './FeatureMenu.module.css';
export type MoonlitFeature='bow'|'beads'|'prayer'|'meditation'|'music'|'affirmation'|'fortune'|'records'|'custom'|'info';
const actions=[
 ['meditation','명상','lotus-action'],['prayer','소원 빌기','ritual-v1/prop-lantern-lit'],['bow','절하기','bow-action'],['beads','염주 굴리기','beads-action'],['music','명상 음악','music'],['records','내 소원','records-action']
] as const;
export type Tour='enter'|'walk'|'view'|'bow'|'wish'|'records'|null;
const guide={
 enter:'어서 오세요. 잠깐 쉬어 가실래요?',
 walk:'빛나는 법당을 눌러 같이 걸어가요.',
 view:'풍경을 옆으로 밀어 둘러보세요.',
 bow:'절하기를 누르면 제가 먼저 보여 드릴게요.',
 wish:'마음속 소원을 연등에 담아 볼까요?',
 records:'내 소원을 누르면 다시 볼 수 있어요.'
};
const steps={enter:'이용 방법 보기',walk:'법당으로 걷기',view:'옆으로 둘러보기',bow:'절하기',wish:'소원 빌기',records:'내 소원 보기'};
export default function FeatureMenu({tour,hidden,travelling,greeting,onOpen,onNext,onSkip}:{
 tour:Tour;hidden:boolean;travelling:boolean;greeting:string;onOpen:(feature:MoonlitFeature)=>void;onNext:()=>void;onSkip:()=>void
}){
 if(hidden)return null;
 return <nav className={styles.menu} aria-label="연화당 활동" data-moonlit-feature-menu data-actions={!tour||tour==='enter'}>
  <p aria-live="polite">{travelling?'연이와 함께 걸어가요.':tour?guide[tour]:greeting}</p>
  {(!tour||tour==='enter')&&actions.map(([id,label,icon])=><button key={id} type="button" disabled={travelling} data-moonlit-feature={id} data-activity={id} onClick={()=>onOpen(id)} className={id==='prayer'||id==='meditation'?styles.start:styles.item}>
   {icon==='music'?<Music2 aria-hidden="true" size={33} strokeWidth={1.65}/>:<span aria-hidden="true" style={{backgroundImage:'url(/assets/moonlit-lotus/'+icon+'.webp)'}}/>}{label}
  </button>)}
  {tour&&<div className={styles.lesson} data-intro={tour==='enter'}>
   <button className={styles.start} disabled={travelling} onClick={onNext}>{steps[tour]}<ChevronRight size={18}/></button>
   {tour!=='records'&&<button className={styles.skip} onClick={onSkip}>건너뛰기</button>}
  </div>}
 </nav>;
}
