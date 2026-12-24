import type { DomainId } from '@/worker/yeongnyangi/fortune/shared/contracts';
import { systemNames } from '@/worker/yeongnyangi/payments/catalog';
import styles from './question-checkout.module.css';

const evidence: Record<DomainId,string> = {
 saju:'태어난 날의 기운과 오행의 균형에서 평소 선택 습관을 읽어요.',
 ziwei:'태어날 때의 별 배치를 바탕으로, 어떤 상황에서 내 강점이 드러나는지 살펴봐요.',
 sukuyo:'태어난 날에 해당하는 별자리로 사람들과 가까워지는 방식을 살펴봐요.',
 vedic:'태어난 순간의 달과 별자리에서 마음이 움직이는 이유를 찾아봐요.',
 astrology:'출생 차트 속 행성의 위치를 보며 내 감정과 행동이 어떻게 이어지는지 살펴봐요.',
 tarot:'직접 뽑은 카드로 지금 기울고 있는 마음과 선택의 실마리를 읽어요.',
};

export default function OneQuestionIntro({domain,onDomain,prices,busy}:{
 domain:DomainId;onDomain:(domain:DomainId)=>void;prices:string[];busy:boolean;
}){
 return <div className={styles.singleQuestion}>
  <h1>고민 하나, 어떻게 풀어 볼까요?</h1>
  <p>AI 상담사 영냥이가 질문 하나에 답하고, 지금 해 볼 행동을 제안해요.</p>
  <label>운세 선택
   <select disabled={busy} value={domain} onChange={event=>onDomain(event.target.value as DomainId)}>
    {Object.entries(systemNames).map(([id,name])=><option key={id} value={id}>{name}</option>)}
   </select>
  </label>
  <p aria-live="polite">{evidence[domain]}</p>
  <strong>한 질문 상담 · {prices.join(' / ')}</strong>
 </div>;
}
