'use client';
import {useEffect,useState} from 'react';
import type {DomainId} from '@/worker/yeongnyangi/fortune/shared/contracts';
import type {AskCategory} from '@/worker/yeongnyangi/fortune/ask/contracts';
import {questionTopics} from '@/worker/yeongnyangi/fortune/ask/question-policy';
import {refineQuestion,sampleQuestions,composeBlank,QUESTION_BLANKS} from '@/worker/yeongnyangi/fortune/ask/question-refine';
import FirstVisitProgress from './FirstVisitProgress';
import YeongnyangiRoomScene from './YeongnyangiRoomScene';
import styles from './question-checkout.module.css';

/** The same first question, without importing the consultation catalogue or checkout. */
// Each consultation greets the question with its own Yeongnyangi room film; the quick entry has no consultation yet, so it plays the fusion room (2026-11-25).
// 2026-12-03: 주제 칩 → 대표 질문·빈칸 질문, 입력 아래 "이렇게 물으면 더 정확해요" 카드. 모두 브라우저 안의 결정적 함수이며 질문을 보내지 않는다.
export default function QuestionEntry({question,onQuestion,onOpen,busy=false,domain='fusion'}:{question:string;onQuestion:(question:string)=>void;onOpen:()=>void;busy?:boolean;domain?:DomainId|'fusion'}){
 const [topic,setTopic]=useState<AskCategory|null>(null);
 const [blanks,setBlanks]=useState<Record<string,string>>({});
 const [checked,setChecked]=useState('');
 // 입력이 0.8초 멈춘 뒤에만 카드를 띄운다. 흐림(blur)에 묶으면 제출 버튼을 누르는 순간 카드가 끼어들어 버튼이 밀린다.
 useEffect(()=>{const id=setTimeout(()=>setChecked(question),800);return ()=>clearTimeout(id);},[question]);
 const refine=checked&&checked===question?refineQuestion(question):null;
 const topicRow=questionTopics.find(t=>t.id===topic);
 const blank=topic?QUESTION_BLANKS[topic]:undefined;
 const pick=(text:string)=>{onQuestion(text);setChecked('');};
 return <form className={styles.entry} onSubmit={event=>{event.preventDefault();if(!question.trim()||busy)return;onOpen();}}>
  <FirstVisitProgress ready={false}/>
  <div className={styles.entryFilm}><YeongnyangiRoomScene domain={domain} shot="intro"/></div>
  <h1>지금, 어떤 마음이 궁금하세요?</h1><p>고민을 들려주세요. 선택한 풀이 자료를 바탕으로 AI가 해설해요. 다음 화면에서 상담 범위와 이용권·가격을 확인해요.</p>
  <div className={styles.entryTopics} role="group" aria-label="고민 주제 고르기">
   {questionTopics.filter(t=>t.id!=='other').map(t=><button key={t.id} type="button" aria-pressed={topic===t.id} onClick={()=>{setTopic(topic===t.id?null:t.id);setBlanks({});}}>{t.label}</button>)}
  </div>
  {topic&&<div className={styles.entrySamples}>
   <p>이런 질문으로 시작해 볼 수 있어요.</p>
   <ul>{sampleQuestions(topic,topicRow?.example).map(text=><li key={text}><button type="button" onClick={()=>pick(text)}>{text}</button></li>)}</ul>
   {blank&&<fieldset className={styles.entryBlank}><legend>빈칸을 채워 내 질문 만들기</legend>
    {blank.blanks.map(b=><label key={b}>{b}<input maxLength={60} value={blanks[b]||''} onChange={e=>setBlanks({...blanks,[b]:e.target.value})}/></label>)}
    <p aria-live="polite">{composeBlank(blank,blanks)}</p>
    <button type="button" onClick={()=>pick(composeBlank(blank,blanks))}>이 질문 쓰기</button>
   </fieldset>}
  </div>}
  <label htmlFor="yn-question">상담 질문</label><textarea id="yn-question" maxLength={1000} rows={4} value={question} onChange={event=>onQuestion(event.target.value)} placeholder="지금 겪고 있는 상황과 가장 알고 싶은 것을 편하게 적어주세요."/>
  {refine&&refine.suggestions.length>0&&<section className={styles.entryRefine} aria-live="polite">
   <h2>이렇게 물으면 더 정확해요</h2>
   {refine.notes.map(note=><p key={note}>{note}</p>)}
   <ul>{refine.suggestions.map(s=><li key={s.text}><button type="button" onClick={()=>pick(s.text)}>{s.text}</button></li>)}</ul>
   <p className={styles.entryRefineKeep}>지금 질문 그대로 상담해도 괜찮아요.</p>
  </section>}
  <button disabled={busy||!question.trim()} type="submit">상담과 결제 확인하기</button>
 </form>;
}
