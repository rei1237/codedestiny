"use client";
import ConsultationMotion from './ConsultationMotion';
import {useRef,useState} from 'react';
import {fortuneApi,type FortuneRecord} from '../_lib/api';
import {conversationCopy} from '../_lib/question-conversation-copy';
import styles from './question-conversation.module.css';

export function QuestionConversationEntry({row}:{row:FortuneRecord}){
 const c=row.conversation;
 if(!c?.ready||c.closed||c.remaining<=0)return null;
 const copy=conversationCopy(row.locale);
 return <aside className={styles.entry} lang={row.locale||'ko'} aria-label={copy.title}>
  <div><strong>{copy.entryTitle}</strong><p>{copy.count(c.remaining,c.limit)}</p></div>
  <a href="#question-conversation-input" onClick={()=>{const input=document.getElementById('question-conversation-input');const fold=input?.closest('details');if(fold)fold.open=true;input?.focus();}}>{copy.entryLink}</a>
 </aside>;
}

export default function QuestionConversation({row,onRow,request,advisor='영냥이'}:{row:FortuneRecord;onRow:(row:FortuneRecord)=>void;advisor?:string;request?:(action:string,body?:unknown)=>Promise<{fortune:FortuneRecord}>}){
 const [question,setQuestion]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const intent=useRef<{id:string;question:string}|null>(null),lock=useRef(false);
 const c=row.conversation;
 if(!c?.ready)return null;
 const copy=conversationCopy(row.locale,advisor);
 async function send(text?:string){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');
  try{
   const pending=c?.pending;
   if(pending&&pending.retryAt>Date.now()){
    const latest=request?await request(''):await fortuneApi<{fortune:FortuneRecord}>(`requests/${row.id}`);
    onRow(latest.fortune);return;
   }
   // A suggestion is its own new question: a fresh id, never the typed draft's. The same id is kept until the answer is saved.
   if(!intent.current)intent.current=pending?{id:pending.id,question:pending.question}:text?{id:crypto.randomUUID(),question:text}:{id:c?.draft?.id||crypto.randomUUID(),question:(question||c?.draft?.question||'').trim()};
   const data=request?await request('/conversation',intent.current!):await fortuneApi<{fortune:FortuneRecord}>(`requests/${row.id}/conversation`,intent.current!,{timeoutMs:120000});
   onRow(data.fortune);intent.current=null;if(!text)setQuestion('');
  }catch(e){
   setError(e instanceof Error&&(!row.locale||row.locale==='ko')?e.message:copy.error);
   if(e instanceof Error&&'code' in e&&['TOSS_CRISIS_SUPPORT','TOSS_HARMFUL_REQUEST'].includes(String(e.code))){intent.current=null;return;}
   try{const latest=request?await request(''):await fortuneApi<{fortune:FortuneRecord}>(`requests/${row.id}`);onRow(latest.fortune);if(!latest.fortune.conversation?.pending)intent.current=null;}catch{/* Keep the same id when storage is temporarily unavailable. */}
  }
  finally{lock.current=false;setBusy(false);}
 }
 async function continueThread(){
  if(lock.current||!c?.continuation)return;lock.current=true;setBusy(true);setError('');
  try{
   const data=request?await request('/conversation/continue',{id:c.continuation.id}):await fortuneApi<{fortune:FortuneRecord}>(`requests/${row.id}/conversation/continue`,{id:c.continuation.id},{timeoutMs:25000});
   onRow(data.fortune);setQuestion(data.fortune.conversation?.draft?.question||'');intent.current=null;
   if(data.fortune.conversation?.continuation){setError(copy.continueError);return;}
   const thread=data.fortune.conversation?.thread?.id;
   if(thread&&typeof window!=='undefined'){const url=new URL(window.location.href);url.searchParams.set('thread',thread);window.history.replaceState(null,'',url);}
  }catch(e){setError(e instanceof Error&&(!row.locale||row.locale==='ko')?e.message:copy.continueError);}
  finally{lock.current=false;setBusy(false);}
 }
 // 2-7: a pinned order shows up to three suggested questions that send at once; typing your own moves into a fold.
 const waiting=busy||Boolean(c.pending)||Boolean(intent.current);
 const suggested=!c.closed&&c.remaining>0&&!c.continuation?(c.suggestions||[]).filter(text=>!c.exchanges.some(e=>e.question===text)&&c.pending?.question!==text):[];
 const quick=suggested.length>0;
 const composer=<>
   <label htmlFor="question-conversation-input">{copy.input}<textarea id="question-conversation-input" rows={3} maxLength={1200} value={c.pending?.question||question||c.draft?.question||''} disabled={waiting} onChange={e=>setQuestion(e.target.value)} placeholder={copy.placeholder}/></label>
   {copy.scope&&<p>{copy.scope}</p>}
   <div className={styles.actions}><button type="button" disabled={busy||(!c.pending&&!c.draft&&question.trim().length<2)} onClick={()=>void send()}>{busy?copy.busy:c.pending?copy.retry:copy.send}</button></div>
 </>;
 return <section id="question-conversation" lang={row.locale||'ko'} className={styles.conversation} aria-labelledby="question-conversation-title">
  <header className={styles.heading}>{advisor==='영냥이'&&<ConsultationMotion size="badge" pose={c.closed?'comfort':waiting?'listen':c.exchanges.length?'discover':'greet'} line={c.closed?copy.complete:waiting?copy.waiting:quick?copy.quickTitle:copy.title}><img src="/assets/yeongnyangi/profiles/welcome.webp" width={72} height={72} alt=""/></ConsultationMotion>}<div><h2 id="question-conversation-title">{c.closed?copy.history:quick?copy.quickTitle:copy.title}</h2>
  <p>{c.closed?copy.complete:copy.count(c.remaining,c.limit)}</p></div></header>
  {c.limit>0&&!quick&&<ol className={styles.steps} aria-label={copy.usage}>{Array.from({length:c.limit},(_,i)=><li key={i} data-done={i<c.used} aria-current={!c.closed&&i===c.used?'step':undefined}>{copy.step(i+1,i<c.used,!c.closed&&i===c.used)}</li>)}</ol>}
  {c.archivedThreads?.map(thread=><details key={thread.id}><summary>{copy.archived(thread.index+1,thread.exchanges.length)}</summary>{thread.exchanges.map(e=><article key={e.id} className={styles.exchange}><div className={styles.question}><span>{copy.question}</span><h3>{e.question}</h3></div><div className={styles.answer}>{e.text.split(/\n\s*\n/).filter(Boolean).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div></article>)}</details>)}
  {c.exchanges.map(e=><article key={e.id} className={styles.exchange}><div className={styles.question}><span>{copy.question}</span><h3>{e.question}</h3></div><div className={styles.answer}><div className={styles.speaker}>{advisor==='영냥이'&&<img src="/assets/yeongnyangi/profiles/welcome.webp" width={40} height={40} alt=""/>}<strong>{copy.answer}</strong></div>{e.text.split(/\n\s*\n/).filter(Boolean).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div>{e.kind!=='answer'&&<small>{copy.uncounted}</small>}{e.kind==='new_consultation'&&<p><a href={'/yeongnyangi/fortune/?flow=question'+(row.locale&&row.locale!=='ko'?'&lang='+row.locale:'')}>{copy.newReading}</a></p>}</article>)}
  {c.continuation&&<div className={styles.composer} role="status"><h3>{copy.continueTitle}</h3><p>{copy.continueHint}</p><div className={styles.actions}><button type="button" disabled={busy} onClick={()=>void continueThread()}>{busy?copy.continueBusy:copy.continueButton}</button></div></div>}
  {quick&&<div className={styles.composer}>
   <div className={styles.quick} role="group" aria-label={copy.quickLabel}>{suggested.map(text=><button key={text} type="button" disabled={waiting} onClick={()=>void send(text)}><span>{text}</span><small aria-hidden="true">{copy.quickGo}</small></button>)}</div>
   <p className={styles.quickHint}>{copy.quickHint}</p>
   <details className={styles.own} open={Boolean(c.pending&&!suggested.includes(c.pending.question))||undefined}><summary>{copy.quickOwn}</summary>{composer}</details>
  </div>}
  {!quick&&!c.closed&&c.remaining>0&&!c.continuation&&<div className={styles.composer}>
   <h3>{copy.composeTitle(c.used+1)}</h3>
   {copy.composeIntro&&<p>{copy.composeIntro}</p>}
   {copy.suggestions.length>0&&<div className={styles.suggestions} aria-label={copy.suggestionsLabel}>{copy.suggestions.filter(text=>!c.exchanges.some(e=>e.question===text)).map(text=><button key={text} type="button" disabled={busy||Boolean(c.pending)||Boolean(intent.current)} onClick={()=>{setQuestion(text);document.getElementById('question-conversation-input')?.focus();}}>{text}</button>)}</div>}
   {composer}
  </div>}
  {busy&&<p className={styles.waiting} role="status">{copy.waiting}</p>}
  {error&&<p role="alert">{error}</p>}
  <p className={styles.support}>{copy.supportBefore}<a href="/contact/">{copy.support}</a>{copy.supportAfter}</p>
 </section>;
}
