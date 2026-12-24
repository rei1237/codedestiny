'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {questionCandidate,questionTopics,questionNeedsDecisionDetails,recommendQuestion,type QuestionDecision} from '@/worker/yeongnyangi/fortune/ask/question-policy';
import {systemNames,type Product} from '@/worker/yeongnyangi/payments/catalog';
import {typedScopeSuggestion,type IntakeValue} from '../_lib/intake-chat';
import QuestionFishPicker from './QuestionFishPicker';
import styles from './question-checkout.module.css';
import FirstVisitProgress from './FirstVisitProgress';
import QuestionEntry from './QuestionEntry';

export type PreparationStep={id:string;prompt:string;answer:string;content:ReactNode;valid:boolean;pending?:boolean};
// 2-7 (2026-12-18) 확인 화면: 질문·상담·프로필 요약 3줄(각각 바로 고치기), 받게 될 장 미리보기, 선택 칸 1개.
// 꼭 채워야 하는 칸(유효하지 않은 준비 항목·결정 정보·관계)은 지금처럼 바로 보인다. 결제 영역(checkout)은 그대로 감싼다.
type Props={formatProductPrice?:(item:Product)=>string;value:IntakeValue;open:boolean;busy:boolean;guidanceReady:boolean;allowTypedScope?:boolean;onChange:(value:IntakeValue)=>void;onOpen:()=>void;preparation:PreparationStep[];checkout:(children:ReactNode)=>ReactNode;
 intro?:ReactNode;notice?:ReactNode;plans?:ReactNode;dedicated?:boolean;consultLabel?:string;chapters?:string[]};
type Edit=''|'question'|'consult'|'profile';
const PREP_LABELS:Record<string,string>={profile:'상담 프로필',language:'결과 언어','birth-time':'태어난 시간','birth-place':'출생 지역',partner:'상대 프로필',tarot:'타로 배열','past-years':'지난 경험 확인'};
export default function QuestionCheckout({formatProductPrice,value,open,busy,guidanceReady,allowTypedScope=false,onChange,onOpen,preparation,checkout,intro,notice,plans,dedicated,consultLabel,chapters=[]}:Props){
 const heading=useRef<HTMLDivElement>(null);
 const [direct,setDirect]=useState(false);
 const [edit,setEdit]=useState<Edit>('');
 const needed=useRef(new Set<string>());
 const toggle=(next:Edit)=>setEdit(current=>current===next?'':next);
 useEffect(()=>{setDirect(allowTypedScope&&!new URLSearchParams(window.location.search).has('questionId'));},[allowTypedScope]);
 useEffect(()=>{if(open){heading.current?.focus();heading.current?.scrollIntoView({block:'start'});}},[open]);
 const update=(patch:Partial<QuestionDecision>)=>onChange({...value,decision:{...value.decision,...patch}});
 if(!open)return <QuestionEntry allowOneQuestion={allowTypedScope} intro={intro} notice={notice} question={value.question} onQuestion={question=>onChange({...value,question})} onOpen={onOpen} busy={busy} domain={value.domainFixed?value.domain:'fusion'}/>;
 const candidate=questionCandidate(value.question),details=questionNeedsDecisionDetails(value.decision);
 const profile=preparation.find(item=>item.id==='profile');
 const others=preparation.filter(item=>item.id!=='profile');
 // An item that needed input stays where it was shown, so it does not jump into the fold while it is being filled in.
 for(const item of others)if(!item.valid)needed.current.add(item.id);
 const keep=(item:PreparationStep)=>!item.valid||item.pending||needed.current.has(item.id);
 const required=others.filter(keep),optional=others.filter(item=>!keep(item));
 const suggestion=direct&&value.decision.category==='self'&&value.decision.target==='self'?typedScopeSuggestion(value.question):undefined;
 return <div ref={heading} tabIndex={-1} className={styles.content}><FirstVisitProgress ready={guidanceReady&&Boolean(value.question.trim())&&preparation.every(item=>item.valid&&!item.pending)}/>{suggestion&&<div className={styles.typedSuggestion}>
   <p>질문에 맞는 상담 범위로 바꿀 수 있어요. 아래에서 범위와 가격을 다시 확인해 주세요.</p>
   <button type="button" disabled={busy} onClick={()=>{update({category:suggestion.category,target:suggestion.target});setEdit('consult');}}>{suggestion.label}</button>
  </div>}{checkout(<>
  {notice}
  <h2 className={styles.confirmTitle}>이렇게 상담할게요</h2>
  <ul className={styles.summary}>
   <li><span>질문</span><p>{value.question}</p><button type="button" aria-expanded={edit==='question'} aria-controls="yn-confirm-question" onClick={()=>toggle('question')}>수정</button></li>
   {edit==='question'&&<li id="yn-confirm-question" className={styles.summaryEdit}><label>상담 질문<textarea rows={4} maxLength={1000} value={value.question} onChange={event=>onChange({...value,question:event.target.value})}/></label></li>}
   <li><span>상담</span><p>{consultLabel||systemNames[value.domain]}</p><button type="button" aria-expanded={edit==='consult'} aria-controls="yn-confirm-consult" onClick={()=>toggle('consult')}>바꾸기</button></li>
   {edit==='consult'&&<li id="yn-confirm-consult" className={styles.summaryEdit}>
    <label>상담 방식<select value={value.domain} onChange={event=>onChange({...value,domain:event.target.value as IntakeValue['domain']})}>{Object.entries(systemNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    {!dedicated&&<QuestionFishPicker formatProductPrice={formatProductPrice} domain={value.domain} selected={value.fish||recommendQuestion(value.domain,value.decision,value.question).fish} recommended={recommendQuestion(value.domain,value.decision,value.question).fish} onSelect={fish=>onChange({...value,fish})}/>}
    {candidate&&candidate!==value.decision.category&&<button type="button" onClick={()=>update({category:candidate})}>질문에 맞는 주제 적용하기</button>}
    <label>주제<select value={value.decision.category} onChange={event=>update({category:event.target.value as QuestionDecision['category']})}>{questionTopics.map(topic=><option key={topic.id} value={topic.id}>{topic.label}</option>)}</select></label>
    <label>상담 대상<select value={value.decision.target} onChange={event=>update({target:event.target.value as QuestionDecision['target']})}><option value="self">나의 생각·행동·선택</option><option value="pair">두 사람의 궁합과 관계</option></select></label>
    <label>살펴볼 흐름<select value={value.decision.horizon} onChange={event=>update({horizon:event.target.value as QuestionDecision['horizon']})}><option value="current">현재의 고민</option><option value="transition">현재와 다음 장기 시기</option></select></label>
   </li>}
   {profile&&<li><span>프로필</span><p>{profile.valid?profile.answer:'확인이 필요해요'}</p><button type="button" aria-expanded={edit==='profile'||!profile.valid} aria-controls="yn-confirm-profile" onClick={()=>toggle('profile')}>바꾸기</button></li>}
   {profile&&(edit==='profile'||!profile.valid||profile.pending)&&<li id="yn-confirm-profile" className={styles.summaryEdit}>{profile.content}</li>}
  </ul>
  {plans}
  {chapters.length>0&&<div className={styles.gets}><h3>받게 될 내용 · {chapters.length}장</h3><ol>{chapters.map((title,index)=><li key={index} data-first={index===0||undefined}>{title}</li>)}</ol></div>}
  {value.decision.target==='pair'&&<label>두 사람의 관계<select value={value.decision.relationshipType||''} onChange={event=>update({relationshipType:event.target.value as QuestionDecision['relationshipType']})}><option value="">선택해 주세요</option><option value="romantic_adults">성인 연인·배우자</option><option value="family">가족</option><option value="other">그 밖의 관계</option></select></label>}
  {(details||value.decision.horizon==='transition')&&<section className={styles.section}><h2>정확한 판단에 필요한 정보</h2>
   {details&&<><label>비교할 선택지 또는 준비 목표<input maxLength={600} value={value.decision.options} onChange={event=>update({options:event.target.value})}/></label><label>꼭 지켜야 할 조건<input maxLength={600} placeholder="제약이 없다면 ‘없음’으로 적어 주세요." value={value.decision.constraints} onChange={event=>update({constraints:event.target.value})}/></label></>}
   <label>살펴볼 기간<input maxLength={600} value={value.decision.period} placeholder="예: 올해 안, 현재와 다음 대운" onChange={event=>update({period:event.target.value})}/></label>
  </section>}
  {required.map(item=><details key={item.id} open className={styles.section}><summary>{PREP_LABELS[item.id]||item.prompt}</summary>{item.content}</details>)}
  <details className={styles.section} data-optional-fold><summary>더 정확하게 · 선택 <small className={styles.optionalHint}>상황 보충·살펴볼 기간{optional.length?'·'+optional.map(item=>PREP_LABELS[item.id]||item.prompt).join('·'):''}</small></summary>
   <p className={styles.optionalNote}>비워 두어도 상담은 그대로 진행돼요.</p>
   <label>질문에 없는 상황 보충<textarea rows={3} maxLength={600} value={value.decision.situation} onChange={event=>update({situation:event.target.value})}/></label>{!details&&value.decision.horizon!=='transition'&&<label>살펴볼 기간<input maxLength={600} value={value.decision.period} onChange={event=>update({period:event.target.value})}/></label>}
   {optional.map(item=><details key={item.id} className={styles.section}><summary>{PREP_LABELS[item.id]||item.prompt}{' · '+item.answer}</summary>{item.content}</details>)}
  </details>
 </>)}</div>;
}
