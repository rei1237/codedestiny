'use client';
import {LIFE_TIER_SCOPES} from '@/worker/yeongnyangi/fortune/life-consultation-contract';
import {questionChapterCount} from '@/worker/yeongnyangi/fortune/consultation-expansion';
import {products,type Product} from '@/worker/yeongnyangi/payments/catalog';
import {FOLLOWUP_LIMITS,type QuestionFish} from '@/worker/yeongnyangi/fortune/ask/question-policy';
import {consultationBudget,a4Label} from '@/worker/yeongnyangi/fortune/consultation-budget';
import {QUESTION_TIER_V2_ENABLED,QUESTION_TIER_COPY,QUESTION_TIER_INTRO} from '@/worker/yeongnyangi/fortune/question-tier';
import styles from './question-fish-picker.module.css';

export default function QuestionFishPicker({formatProductPrice,domain,selected,recommended,onSelect,disabled=false,tierCopy=QUESTION_TIER_V2_ENABLED}:{formatProductPrice?:(item:Product)=>string;domain:Product['domain'];selected:QuestionFish;recommended:QuestionFish;onSelect:(fish:QuestionFish)=>void;disabled?:boolean;tierCopy?:boolean}){
 return <fieldset className={styles.picker} disabled={disabled}><legend>상담의 깊이를 골라 주세요</legend><p>질문의 답과 함께 삶의 주요 영역을 살펴봐요. 더 비교하고 싶은 관점과 실천 범위로 골라 주세요.{tierCopy?' '+QUESTION_TIER_INTRO:''}</p>
  {(Object.keys(FOLLOWUP_LIMITS) as QuestionFish[]).map(fish=>{
   const product=products.find(p=>p.domain===domain&&p.fishId===fish&&p.readingKind==='single')!;
   return <label key={fish} className={styles.option}><input type="radio" name="question-fish" value={fish} checked={selected===fish} onChange={()=>onSelect(fish)}/><span className={styles.copy}>
    <span className={styles.heading}><b>{product.fishName}{fish===recommended?' · 추천':''}</b><strong>{formatProductPrice?formatProductPrice(product):product.priceKRW.toLocaleString('ko-KR')+'원'}</strong></span>
    <span>{LIFE_TIER_SCOPES[fish]}</span>{tierCopy?<span className={styles.tier}>질문 답: {QUESTION_TIER_COPY[fish]}</span>:null}<span className={styles.details}>{questionChapterCount(domain,fish)}장 · {a4Label(consultationBudget(fish).initial)} · 추가 질문 {FOLLOWUP_LIMITS[fish]}회</span>
   </span></label>;
  })}
  <p>분량은 예상 안내예요. 시기와 해석은 계산된 근거의 범위에서 살펴봐요.</p>
 </fieldset>;
}
