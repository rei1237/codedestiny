"use client";

import {useEffect, useRef, useState} from "react";
import {AdminRequestError,operatorRequest,statusOf,useAdminSession} from "../_components/AdminSession";
import {adminButton,ADMIN_INPUT} from "../_components/ui";
import {cost, formatDate, serviceTitle, reviewApi, useReviewData, type Statement} from "./review-data";
import {PurchaseState} from "./PurchaseState";
import PrivateReading from "./PrivateReading";

const tabs = ["고객 화면으로 보기","전체 상담 내용","챕터별 검수","생성 상태","처리 이력","관리자 메모"];
const statuses = ["미검수","검수 중","검수 완료","추가 확인 필요","내용 누락","결과 품질 문제","고객 열람 문제","복구 필요","복구 완료"];
type Change = {type:"recover"|"notify"; label:string; impact:string; action?:string};

function Reading({row,preview}:{row:Statement;preview:boolean}) {
  if (!row.chapters?.length) return <p role="status">
    {row.reason==="privacy" ? "개인정보를 안전하게 가릴 수 없어 본문을 숨겼습니다." : "안전하게 열람할 수 있는 저장 본문이 없습니다. 생성 상태를 확인해 주세요."}
  </p>;
  return <>
    <p className="text-sm text-[var(--cd-adm-ink-quiet)]">
      {preview ? "고객에게 제공된 장 순서와 본문을 표시합니다. 개인정보는 가리고, 저장된 본문에 없는 도표와 이미지는 생략합니다." :
        "개인정보를 가린 저장 본문입니다."}
    </p>
    <PrivateReading key={String(preview)} chapters={row.chapters} product={preview ? row.product || "" : ""}
      title={preview ? serviceTitle(row) : ""}/>
  </>;
}

function CustomerNotice({row,ask}:{row:Statement;ask:(change:Change)=>void}) {
  const [copy,setCopy] = useState("");
  if (!row.customerUrl && !row.mailPreview) return null;
  const preview = row.mailPreview;
  return <section className="cd-adm-card space-y-3 rounded-xl p-4">
    <h3 className="font-semibold">고객 안내</h3>
    {row.customerUrl && <p>고객용 열람 경로 · {row.customerUrl}</p>}
    {preview && <>
      <p className="whitespace-pre-wrap">{preview}</p>
      <div className="flex flex-wrap gap-2">
        <button className={adminButton()} onClick={async()=>{
          try {await navigator.clipboard.writeText(preview); setCopy("안내 문구를 복사했습니다.");}
          catch {setCopy("안내 문구를 직접 선택해 복사해 주세요.");}
        }}>안내 문구 복사</button>
        {row.sendAllowed && <button className={adminButton()} onClick={()=>ask({type:"notify",label:"안내 이메일 발송",
          impact:"이 구매자에게 안내 이메일 한 통을 보냅니다. 발송 후 취소할 수 없으며 메일 이용 요금이 발생할 수 있습니다."})}>
          안내 이메일 발송
        </button>}
      </div>
      <p role="status">{copy}</p>
    </>}
  </section>;
}

export default function PurchaseDetail({id,close,showIssue}:{id:string;close:()=>void;showIssue:boolean}) {
  const {data:row,error,retry} = useReviewData<Statement>("/purchase?"+new URLSearchParams({id}));
  const [tab,select] = useState(showIssue ? 3 : 0);
  const session = useAdminSession();
  const review = session?.permissions.includes("results.review");
  const recovery = session?.permissions.includes("results.recover");
  const [note,setNote] = useState("");
  const [status,setStatus] = useState("");
  const [confirmation,ask] = useState<Change>();
  const [busy,setBusy] = useState(false);
  const [failure,setFailure] = useState<number>();
  const [message,setMessage] = useState("");
  const lock = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(()=>{ if (row) heading.current?.focus({preventScroll:true}); },[row]);
  useEffect(()=>{ if (confirmation) dialog.current?.showModal(); },[confirmation]);

  async function submit(change?:Change) {
    if (!row || lock.current) return;
    lock.current=true;
    setBusy(true);
    setMessage("");
    setFailure(undefined);
    ask(undefined);
    const action = change?.type || "review";
    const body = change ? {id,action:change.action,confirm:true} : {id,status:status || row.review,note:note.trim()};
    try {
      const response = await operatorRequest<{ok:boolean}>(reviewApi+"/"+action,undefined,{...body,version:row.version});
      if (!response.ok) {setFailure(500);return;}
      setMessage(change ? change.label+" 요청이 처리되었습니다. 처리 이력을 확인해 주세요." : "검수 내용을 저장했습니다.");
      if (!change) {setNote("");setStatus("");}
      retry();
    } catch (e) {setFailure(statusOf(e));window.scrollTo(0,0);}
    finally {lock.current=false;setBusy(false);}
  }

  const reload = () => {setMessage(""); setFailure(undefined);setStatus("");retry();};
  return <main data-private data-clarity-mask="true" className="cd-review mx-auto max-w-6xl flex flex-col gap-5 p-4 md:p-7">
    <div className="flex flex-wrap justify-between gap-2">
      <button className={adminButton()} disabled={busy} onClick={close}>구매 목록으로</button>
      <button className={adminButton()} disabled={busy} onClick={reload}>복구 상태 다시 확인</button>
    </div>
    {failure != null && <AdminRequestError status={failure} retry={reload} mutation review/>}
    {message && <p role="status">{message}</p>}
    {error != null ? <AdminRequestError status={error} retry={retry} review/> : !row ? <p role="status">구매 정보 확인 중</p> :
      failure===401 || failure===403 ? null : <>
        <header className="space-y-2">
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold">{serviceTitle(row)}</h1>
          <p>{formatDate(row.paidAt)} · {cost(row)} · {row.customer}</p>
          <p className="text-sm">주문번호 {row.orderId || "기록 없음"}</p>
          <PurchaseState row={row}/>
          {tab!==3 && row.issues?.length>0 && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-400/5 p-3">
            <p className="text-sm text-[var(--cd-adm-warn-ink)]">{row.issues.join(" · ")}</p>
            <button className={adminButton()} onClick={()=>select(3)}>원인과 복구 방법 보기</button>
          </div>}
          <details>
            <summary className="cursor-pointer py-3">상담 신청 정보와 구매 옵션</summary>
            <p>담당 마스터 · {row.master || "미확인"}</p>
            <p>구매 옵션 · {row.options?.join(" · ") || "기록 없음"}</p>
            <p>신청 정보 · {row.input?.join(" · ") || "공개 가능한 정보 없음"}</p>
            <p>결과 번호 · {row.resultId || "미확인"}</p>
          </details>
        </header>
        <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:flex xl:flex-wrap" aria-label="검수 항목">
          {tabs.map((label,i)=><button key={label} className={adminButton(i===tab ? "primary" : "neutral")}
            onClick={()=>{setMessage("");select(i);}} aria-pressed={i===tab}>{label}</button>)}
        </nav>
        <section aria-label={tabs[tab]} className="space-y-4">
          {tab<2 && <Reading row={row} preview={tab===0}/>}
          {tab===2 && (row.checks?.length ? <>
            {review && <button className={adminButton()} onClick={()=>select(5)}>검수 상태와 메모 남기기</button>}
            <p>전체 {row.checks.length}개 항목 중 {row.checks.filter(c=>c.status==="정상").length}개 정상</p>
            <ol className="divide-y divide-white/10">{row.checks.map((check,i)=><li key={i} className="py-3">
              <strong>{i+1}. {check.title} · {check.status}</strong>
              <p>{check.issues.join(" · ")}</p>
            </li>)}</ol>
          </> : <p>확인 가능한 챕터 구성이 없습니다.</p>)}
          {tab===3 && <>
            <h2 className="text-lg font-semibold">생성 및 제공 상태</h2>
            {row.issues?.length>0 && <ul className="rounded-lg bg-amber-400/5 p-3 text-[var(--cd-adm-warn-ink)]">{row.issues.map((item,i)=><li key={i}>{item}</li>)}</ul>}
            {recovery && row.actions?.length>0 && <p>구매자와 주문번호가 맞는지 먼저 확인하세요. 아래 작업을 선택하면 변경 내용을 미리 볼 수 있습니다.</p>}
            {recovery && <div className="flex flex-wrap gap-2">
              {row.actions?.map(action=><button className={adminButton("warn")} disabled={busy || failure!=null}
                key={action.id} onClick={()=>ask({type:"recover",action:action.id,label:action.label,impact:action.impact})}>{action.label}</button>)}
            </div>}
            {recovery && !row.actions?.length && <p>현재 실행할 수 있는 복구 작업이 없습니다.</p>}
            {review && <button className={adminButton()} onClick={()=>select(5)}>검수 상태와 메모 남기기</button>}
            {recovery && failure==null && !busy && <CustomerNotice row={row} ask={ask}/>}
          </>}
          {tab===4 && (row.timeline?.length ? <ol className="divide-y divide-white/10">
            {row.timeline.map((event,i)=><li key={i} className="py-3">{formatDate(event.at)} · {event.action}</li>)}
          </ol> : <p>저장된 처리 이력이 없습니다.</p>)}
          {tab===5 && <>
            {review && <form className="space-y-4" onSubmit={e=>{e.preventDefault();void submit();}}>
              <label className="block max-w-xs">검수 상태
                <select className={ADMIN_INPUT} value={status || row.review} onChange={e=>setStatus(e.target.value)}>
                  {statuses.map(name=><option key={name}>{name}</option>)}
                </select>
              </label>
              <label className="block">관리자 메모
                <textarea className={ADMIN_INPUT} value={note} rows={4} maxLength={500}
                  placeholder="고객에게 보이지 않습니다. 개인정보와 상담 원문은 적지 마세요." onChange={e=>setNote(e.target.value)}/>
              </label>
              <button className={adminButton("primary")} disabled={busy || failure!=null || (!note.trim() && (!status || row.review===status))}>
                {busy ? "저장 중" : "검수 내용 저장"}
              </button>
            </form>}
            {row.notes?.length ? <ol className="divide-y divide-white/10">
              {row.notes.map((item,i)=><li key={i} className="whitespace-pre-wrap py-3">{formatDate(item.at)} · {item.text}</li>)}
            </ol> : <p>등록된 메모가 없습니다.</p>}
          </>}
        </section>
        {confirmation && <dialog ref={dialog} onCancel={()=>ask(undefined)}
          aria-labelledby="confirm-heading" className="cd-adm-card space-y-4 rounded-xl p-5">
          <h2 id="confirm-heading" className="text-lg font-semibold">{confirmation.label} 전 확인</h2>
          <p>{row.service} · {row.orderId}</p>
          {confirmation.type==="notify" && <p className="rounded-lg border border-white/20 p-3 text-sm whitespace-pre-wrap">{row.mailPreview}</p>}
          <p>{confirmation.impact}</p>
          <div className="flex flex-wrap gap-2">
            <button className={adminButton()} onClick={()=>ask(undefined)}>취소</button>
            <button className={adminButton("warn")} onClick={()=>submit(confirmation)} disabled={busy || !confirmation.impact}>
              {confirmation.label} 확인
            </button>
          </div>
        </dialog>}
      </>}
  </main>;
}
