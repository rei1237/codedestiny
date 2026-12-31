import {useRef,useState} from 'react';
import {TextArea} from '@toss/tds-mobile';
import {Button} from './Button';
import {api} from './platform';
import LoadingArt from './ui/LoadingArt';
export type Conversation={limit:number;remaining:number;closed:boolean;ready:boolean;pending?:{id:string;question:string;retryAt:number};exchanges:{id:string;question:string;kind:string;text:string}[];suggestions?:string[]};
export function Followup({id,conversation,onResult,onError}:{id:string;conversation:Conversation;onResult:(result:any)=>void;onError:(error:unknown)=>void}){
 const [question,setQuestion]=useState(''),[busy,setBusy]=useState(false),intent=useRef(crypto.randomUUID());
 // 2-7: a suggested question sends at once under its own id, like a typed one; the typed draft stays.
 async function send(text?:string){
  if(busy)return;setBusy(true);
  const chosen=text&&!conversation.pending?{id:crypto.randomUUID(),question:text}:null;
  try{if(conversation.pending&&conversation.pending.retryAt>Date.now()){onResult(await api('/results/'+id));return;}const result=await api('/results/'+id+'/conversation',chosen||{id:conversation.pending?.id||intent.current,question:conversation.pending?.question||question});onResult(result);if(!chosen){setQuestion('');intent.current=crypto.randomUUID();}}
  catch(error){onError(error);try{onResult(await api('/results/'+id));}catch{/* Preserve the visible answer and original failure. */}}
  finally{setBusy(false);}
 }
 return <section className="chapter"><h2>이 상담에 이어서 물어보기</h2><p>남은 후속 상담 {conversation.remaining}회 · 저장된 상담의 이해와 현실 적용을 도와드려요.</p>
 {conversation.exchanges.map(e=><article key={e.id}><h3>{e.question}</h3><p>{e.text}</p></article>)}
 {!conversation.closed&&conversation.ready&&!conversation.pending&&conversation.remaining>0&&(conversation.suggestions||[]).length>0&&<div role="group" aria-label="이 상담에서 이어 물어볼 질문" style={{display:'grid',gap:8,margin:'12px 0'}}>
  {conversation.suggestions!.filter(text=>!conversation.exchanges.some(e=>e.question===text)).map(text=><Button key={text} variant="weak" disabled={busy} onClick={()=>void send(text)}>{text}</Button>)}
  <p style={{margin:0,fontSize:13}}>누르면 그 질문으로 바로 답을 받아요 · 추가 질문 1회를 써요</p>
 </div>}
 {!conversation.closed&&conversation.ready&&<>{conversation.pending?<LoadingArt text="이전 질문의 답변을 확인하고 있어요. 새 질문 대신 같은 요청으로 확인해 주세요."/>:<TextArea variant="box" label="이 상담에서 더 궁금한 점" labelOption="sustain" value={question} onChange={e=>{setQuestion(e.target.value);intent.current=crypto.randomUUID();}} maxLength={1200}/>}
 <Button loading={busy} disabled={busy||(!conversation.pending&&question.trim().length<2)} onClick={()=>void send()}>{conversation.pending?'이전 질문 다시 확인':'이 질문으로 이어서 상담'}</Button></>}
 </section>;
}
