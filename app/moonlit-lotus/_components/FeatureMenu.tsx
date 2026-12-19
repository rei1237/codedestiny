'use client';
import {ChevronRight} from 'lucide-react';
import styles from './FeatureMenu.module.css';
export type MoonlitFeature='bow'|'beads'|'prayer'|'meditation'|'music'|'affirmation'|'fortune'|'records'|'custom'|'info';
const actions=[
 ['prayer','소원 빌기','lotus'],['bow','절하기','bow'],['beads','염주 굴리기','beads'],['records','내 소원','records']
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
const steps={enter:'입장하기',walk:'법당으로 걷기',view:'옆으로 둘러보기',bow:'절하기',wish:'소원 빌기',records:'내 소원 보기'};
export default function FeatureMenu({tour,hidden,travelling,greeting,onOpen,onNext,onSkip}:{
 tour:Tour;hidden:boolean;travelling:boolean;greeting:string;onOpen:(feature:MoonlitFeature)=>void;onNext:()=>void;onSkip:()=>void
}){
 if(hidden)return null;
 return <nav className={styles.menu} aria-label="연화당 활동" data-moonlit-feature-menu>
  <p aria-live="polite">{travelling?'연이와 함께 걸어가요.':tour?guide[tour]:greeting}</p>
  {tour?<div className={styles.lesson}>
   <button className={styles.start} disabled={travelling} onClick={onNext}>{steps[tour]}<ChevronRight size={18}/></button>
   {tour!=='records'&&<button className={styles.skip} onClick={onSkip}>건너뛰기</button>}
  </div>:actions.map(([id,label,icon])=><button key={id} type="button" disabled={travelling} data-moonlit-feature={id} data-activity={id} onClick={()=>onOpen(id)} className={id==='prayer'?styles.start:styles.item}>
   <span aria-hidden="true" style={{backgroundImage:'url(/assets/moonlit-lotus/'+icon+'-action.webp)'}}/>{label}
  </button>)}
 </nav>;
}
