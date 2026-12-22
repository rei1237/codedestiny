"use client";

import { useEffect, useRef, useState } from "react";
import { AdminApiError } from "../_lib/admin-api";
import type { NeoOrder } from "@/app/neo-consultation/types";
import { NEO_POLICY_VERSION } from "@/lib/neo-consultation/policy";
import { attachment, makeEdition, type Edition } from "./review-client";
import styles from "./review.module.css";

type Props={order:NeoOrder;busy:boolean;action:(name:string,data:object)=>Promise<void>};

export default function ReviewPanel({order,busy,action}:Props) {
  const [edition,setEdition]=useState<Edition|null>(null);
  const [progress,setProgress]=useState("");
  const [problem,setProblem]=useState("");
  const [instructions,setInstructions]=useState("");
  const [held,setHeld]=useState(false);
  const [url,setUrl]=useState("");
  const [submitted,setSubmitted]=useState(false);
  const active=useRef<AbortController|null>(null);
  const checks=useRef(0);
  const actionRef=useRef(action);
  const state=order.deliveryAttempt?.state;
  const ready=order.state==="received"&&!order.payment?.blocked&&!order.questions.some(q=>q.correction);
  const automatic=ready&&!state&&order.policyVersion===NEO_POLICY_VERSION&&
    order.mailJobs?.some(job=>job.kind==="receipt"&&job.state==="sent");
  useEffect(()=>{actionRef.current=action;},[action]);
  useEffect(()=>{
    if(!edition)return;
    const href=URL.createObjectURL(new Blob([new Uint8Array(edition.pdf)],{type:"application/pdf"}));
    setUrl(href);
    return ()=>URL.revokeObjectURL(href);
  },[edition]);

  async function create() {
    if(active.current||!ready||submitted)return;
    const controller=new AbortController();
    active.current=controller;
    setProgress("준비 중입니다.");setProblem("");
    try{
      const result=await makeEdition(order,edition,instructions,setProgress,controller.signal);
      if(!controller.signal.aborted) {
        setEdition(result);
        if(!result.issues.length)setInstructions("");
      }
    }catch(error){
      if(!controller.signal.aborted)setProblem(error instanceof AdminApiError && /^(REVIEW_|STALE_ORDER)/.test(error.code)
        ?error.message:"검수본을 완성하지 못했습니다. 주문 변경 여부와 연결 상태를 확인한 뒤 다시 생성해 주세요.");
    }finally{
      if(active.current===controller){active.current=null;setProgress("");}
    }
  }

  const createRef=useRef(create);
  useEffect(()=>{createRef.current=create;});
  useEffect(()=>{
    // This component is keyed by order and version. Cancel stale work on navigation.
    const start=automatic?window.setTimeout(()=>void createRef.current(),0):undefined;
    return ()=>{window.clearTimeout(start);active.current?.abort();active.current=null;};
  },[automatic]);
  useEffect(()=>{
    if(state!=="confirm"||busy||checks.current>=4)return;
    const timer=window.setTimeout(()=>{
      checks.current++;
      void actionRef.current("confirm-approved-pdf",{});
    },15000);
    return ()=>window.clearTimeout(timer);
  },[busy,state]);

  if(!ready)return null;
  if(state==="confirm")return <section className={styles.preview}><h3>발송 확인 중</h3>
    <p>메일을 다시 보내지 않고 발송 결과만 조회합니다. 확인이 지연되면 발송사에서 받는 주소와 발송 상태를 대조한 뒤 아래에서 완료만 기록해 주세요.</p>
    <button disabled={busy} onClick={()=>action("confirm-approved-pdf",{})}>발송 상태 확인하기</button></section>;
  if(state==="sending"||state==="unknown"||submitted)return <p role="status">발송을 시도했습니다. 재발송하지 말고 주문을 다시 열어 발송 이력을 확인해 주세요.</p>;

  const approve=()=>{
    if(!edition||submitted||busy||instructions.trim()||problem||progress||held||edition.issues.length)return;
    if(!window.confirm(order.email+"에 지금 검수한 메일과 PDF 한 개를 보낼까요?"))return;
    const {subject,email}=edition.draft;
    let pdf;
    try{pdf=attachment(edition.pdf);}catch{setProblem("PDF 용량을 확인해 주세요.");return;}
    setSubmitted(true);
    void action("send-approved-pdf",{subject,email,pdf,confirmed:true});
  };
  return <section className={styles.preview} aria-label="네오 상담 검수">
    <h3>전략 편지 검수</h3>
    <p>이 화면을 벗어나면 원고와 수정 지시는 사라집니다. 승인 전에는 발송되지 않습니다.</p>
    {state==="failed"&&<p role="alert">발송사가 전송을 거절했습니다. 설정을 확인한 뒤 새 검수본을 승인해 주세요.</p>}
    {progress&&<p role="status">{progress}</p>}
    {problem&&<p role="alert">{problem}</p>}
    {edition&&<>
      <p>{edition.draft.pages.length+2}쪽 · {order.email}</p>
      {url&&<a href={url} target="_blank" rel="noopener noreferrer">전략 브리핑 PDF 열기 ↗</a>}
      <h4>{edition.draft.subject}</h4><p>{edition.draft.email}</p>
      {edition.changes.map(c=><p key={c.instruction}>{c.applied?"반영":"확인 필요"} · {c.instruction} {c.detail}</p>)}
      {edition.diff.map(d=><details key={d.title}><summary>{d.title} 변경 전후</summary>
        <strong>수정 전</strong><p>{d.before}</p><strong>수정 후</strong><p>{d.after}</p></details>)}
      {edition.issues.map((s,i)=><p role="alert" key={i}>{s}</p>)}
      <label>수정 지시 · 한 줄에 하나씩<textarea rows={3} disabled={busy||!!progress||held} maxLength={4000}
        placeholder="예) 1월의 문서운을 쉽게 설명해 주세요." value={instructions} onChange={e=>setInstructions(e.target.value)}/></label>
    </>}
    <div className={styles.actions}>
      {edition&&!held&&!edition.issues.length&&!problem&&<button disabled={busy||!!progress||!!instructions.trim()||!url} onClick={approve}>승인하고 이메일 보내기</button>}
      {!held&&<button disabled={busy||!!progress||!!(edition&&!problem&&!edition.issues.length&&!instructions.trim())} onClick={create}>
        {problem?"다시 생성하기":edition?"수정 후 다시 검수":"검수본 생성하기"}</button>}
      {edition&&<button disabled={busy||!!progress} onClick={()=>setHeld(!held)}>{held?"검수 재개":"보류"}</button>}
    </div>
  </section>;
}
