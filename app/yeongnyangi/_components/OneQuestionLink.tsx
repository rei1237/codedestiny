import {useEffect,useState} from 'react';
import type {DomainId} from '@/worker/yeongnyangi/fortune/shared/contracts';
import styles from './question-checkout.module.css';
import {isMobileAppRuntime} from '@/app/_lib/billing-client';
import {carryQuestionToYeoni} from '@/lib/fortune/question-entry';
import {oneQuestionHref} from '@/lib/marketing/one-question-entry.mjs';

/** 짧은 한 질문 상담은 연이가 맡는다. 적어 둔 질문은 이 탭의 저장소로 옮겨 다시 적지 않게 한다. */
export default function OneQuestionLink({domain,question}:{domain:DomainId|'fusion';question:string}){
 const [shown,setShown]=useState(false);
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  // 연이 한 질문 상담은 웹에서만 판다. 앱에서는 닫힌 화면으로 이어지므로 보이지 않는다.
  setShown(!isMobileAppRuntime()&&params.get('flow')==='question'&&!params.has('fish')&&!params.has('product'));
 },[]);
 return shown?<a className={styles.shortLink} href={oneQuestionHref(domain)} onClick={()=>carryQuestionToYeoni(question,domain)}>질문 하나만 짧게, 연이의 한 질문 상담</a>:null;
}
