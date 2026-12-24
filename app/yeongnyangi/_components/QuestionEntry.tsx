'use client';
import {useEffect,useState,type ReactNode} from 'react';
import type {DomainId} from '@/worker/yeongnyangi/fortune/shared/contracts';
import {refineQuestion} from '@/worker/yeongnyangi/fortune/ask/question-refine';
import FirstVisitProgress from './FirstVisitProgress';
import OneQuestionLink from './OneQuestionLink';
import YeongnyangiRoomScene from './YeongnyangiRoomScene';
import styles from './question-checkout.module.css';

/** The same first question, without importing the consultation catalogue or checkout. */
// Each consultation greets the question with its own Yeongnyangi room film; the quick entry has no consultation yet, so it plays the fusion room (2026-11-25).
// 2026-12-03: 입력 아래 "이렇게 물으면 더 정확해요" 카드. 브라우저 안의 결정적 함수이며 질문을 보내지 않는다.
// 2-7 (2026-12-18): 주제 칩 14개를 걷어 내고 예시 질문 3개만 둔다. 주제는 확인 화면으로 넘어갈 때 질문에서 자동으로 고른다
// (Consultation openQuestionCheckout 의 questionCandidate). 입력칸과 확인 버튼을 첫 화면 안에 두고, 다듬기 카드는 버튼 아래에 띄운다.
const EXAMPLES = ['올해 이직해도 괜찮을까요?', '그 사람과 다시 만날 수 있을까요?', '돈이 잘 모이지 않는 이유가 뭘까요?'];
export default function QuestionEntry({question,onQuestion,onOpen,busy=false,domain='fusion',intro,notice,allowOneQuestion=true}:{allowOneQuestion?:boolean;intro?:ReactNode;notice?:ReactNode;question:string;onQuestion:(question:string)=>void;onOpen:()=>void;busy?:boolean;domain?:DomainId|'fusion'}){
 const [checked,setChecked]=useState('');
 // 입력이 0.8초 멈춘 뒤에만 카드를 띄운다. 흐림(blur)에 묶으면 제출 버튼을 누르는 순간 카드가 끼어들어 버튼이 밀린다.
 useEffect(()=>{const id=setTimeout(()=>setChecked(question),800);return ()=>clearTimeout(id);},[question]);
 const refine=checked&&checked===question?refineQuestion(question):null;
 const pick=(text:string)=>{onQuestion(text);setChecked('');};
 return <form className={styles.entry} onSubmit={event=>{event.preventDefault();if(!question.trim()||busy)return;onOpen();}}>
  <FirstVisitProgress ready={false}/>
  {notice}
  {intro||<>
  <div className={styles.entryFilm}><YeongnyangiRoomScene domain={domain} shot="intro"/></div>
  <h1>오늘은 어떤 이야기가 궁금하세요?</h1><p className={styles.entryLead}>한 문장으로 시작해 보세요. 다음 화면에서 AI 상담 방식과 가격을 확인할 수 있어요.</p></>}
  <label htmlFor="yn-question">상담 질문</label><textarea id="yn-question" maxLength={1000} rows={3} value={question} onChange={event=>onQuestion(event.target.value)} placeholder="지금 겪고 있는 상황과 가장 알고 싶은 것을 편하게 적어주세요."/>
  {!question.trim() && <div className={styles.entryExamples} role="group" aria-label="질문 예시">{EXAMPLES.map(example=>
   <button key={example} type="button" disabled={busy} onClick={event=>{
    const field=event.currentTarget.form?.querySelector('textarea');
    if(!field?.value.trim()){pick(example);field?.focus();}
   }}>{example}</button>)}</div>}
  <button disabled={busy||!question.trim()} type="submit">상담 방식과 가격 확인하기</button>
  {allowOneQuestion&&!intro&&!notice&&<OneQuestionLink domain={domain} question={question}/>}
  <a className={styles.yeoni} href="/fortune-chat/">연이와 대화 상담 알아보기</a>
  {refine&&refine.suggestions.length>0&&<section className={styles.entryRefine} aria-live="polite">
   <h2>이렇게 물으면 더 정확해요</h2>
   {refine.notes.map(note=><p key={note}>{note}</p>)}
   <ul>{refine.suggestions.map(s=><li key={s.text}><button type="button" onClick={()=>pick(s.text)}>{s.text}</button></li>)}</ul>
   <p className={styles.entryRefineKeep}>지금 질문 그대로 상담해도 괜찮아요.</p>
  </section>}
 </form>;
}
