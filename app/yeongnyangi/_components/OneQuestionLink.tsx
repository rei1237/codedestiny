import {useEffect,useState} from 'react';
import type {DomainId} from '@/worker/yeongnyangi/fortune/shared/contracts';
import styles from './question-checkout.module.css';
import {CONSULTATION_DRAFT_KEY,QUESTION_ENTRY_HREF} from '@/lib/fortune/question-entry';
import {readDestinyProfileAccountId} from '@/app/_lib/profile-card-storage';
import {fortuneApi} from '../_lib/api';

export default function OneQuestionLink({domain,question}:{domain:DomainId|'fusion';question:string}){
 const [shortHref,setShortHref]=useState('');
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  if(params.get('flow')!=='question'||params.has('oneQuestion')||params.has('fish')||params.has('product'))return;
  let alive=true;
  const target=domain==='fusion'?'saju':domain;
  fortuneApi<{products:{domain:string;available:boolean}[]}>('one-question/products',undefined,{timeoutMs:8000}).then(data=>{
   if(alive&&data.products.some(item=>item.domain===target&&item.available===true))setShortHref(QUESTION_ENTRY_HREF+'&oneQuestion=1'+(domain==='fusion'?'':'&domain='+domain));
  }).catch(()=>{/* 기존 상담은 그대로 진행한다. */});
  return ()=>{alive=false;};
 },[domain]);
 function keepQuestion(){
  try{sessionStorage.setItem(CONSULTATION_DRAFT_KEY,JSON.stringify({entryOnly:true,accountId:readDestinyProfileAccountId(),path:shortHref,question,chatStep:'question',savedAt:Date.now()}));}catch{/* 저장이 차단되어도 상담 화면을 연다. */}
 }
 return shortHref?<a className={styles.shortLink} href={shortHref} onClick={keepQuestion}>한 질문 상담으로 간단히 물어보기</a>:null;
}
