"use client";

import {useEffect, useRef, useState} from "react";
import {AdminRequestError,operatorRequest,statusOf,useAdminSession} from "../_components/AdminSession";
import {adminButton,ADMIN_INPUT} from "../_components/ui";
import {cost, formatDate, scrollReviewToTop, serviceTitle, reviewApi, useReviewData, type Statement} from "./review-data";
import {PurchaseState} from "./PurchaseState";
import MaskReview from "./MaskReview";
import PrivateReading from "./PrivateReading";

const tabs = ["고객 화면으로 보기","전체 상담 내용","챕터별 검수","생성 상태","처리 이력","관리자 메모"];
const statuses = ["미검수","검수 중","검수 완료","추가 확인 필요","내용 누락","결과 품질 문제","고객 열람 문제","복구 필요","복구 완료"];
type Change = {type:"recover"|"notify"; label:string; impact:string; action?:string};

function readingNotice(row:Statement) {
  if (row.reason==="privacy") return "개인정보를 안전하게 가릴 수 없어 본문을 숨겼습니다. 별도 마스킹 검토가 필요합니다.";
  if (row.access==="열람 가능" && row.storage==="저장 완료") {
    return "고객 열람 권한과 결과 저장은 확인했습니다. 검수함에서 본문을 표시할 수 없습니다. 이 안내만으로 결과를 다시 생성하지 마세요.";
  }
  return "검수할 본문을 확인하지 못했습니다. 생성 상태와 처리 이력을 확인해 주세요.";
}

function Reading({row,preview}:{row:Statement;preview:boolean}) {
  if (row.reason==="privacy" && row.maskReview) return null;
  if (row.reason || !row.chapters?.length) return <p role="status">
    {readingNotice(row)}
  </p>;
  return <>
    <p className="text-sm text-[var(--cd-adm-ink-quiet)]">
      {preview ? "고객에게 제공된 장 순서와 본문을 표시합니다. 개인정보는 가리고, 저장된 본문에 없는 도표와 이미지는 생략합니다." :
        "개인정보를 가린 저장 본문입니다."}
    </p>
    <PrivateReading key={String(preview)} chapters={row.chapters} product={preview ? row.product || row.source || "" : ""}
      title={preview ? serviceTitle(row) : ""}/>
  </>;
}

// Only the two authenticated customer readers may be copied or sent. Never link to an admin detail.
function safeNotice(row:Statement) {
  if (row.access!=="열람 가능" || !row.customerUrl) return false;
  try {
    const url = new URL(row.customerUrl);
    const yn = row.source==="yn" || row.product?.startsWith("yn-");
    if (url.origin!=="https://code-destiny.com" || url.username || url.password || url.hash ||
        url.pathname!==(yn ? "/yeongnyangi/result/" : "/records/view/") || !url.searchParams.get("id") ||
        [...url.searchParams].length!==(yn ? 1 : 2) || (!yn && (!row.source || url.searchParams.get("source")!==row.source))) return false;
    const links = row.mailPreview?.match(/https?:\/\/\S+/gi) || [];
    return !row.mailPreview || (links.length===1 && links[0]===url.href && !/\/admin\b/i.test(row.mailPreview));
  } catch { return false; }
}

function allowed(row:Statement,status:string) {
  if (!row.version || !statuses.includes(status)) return false;
  if (status==="검수 완료" || status==="복구 완료") {
    return !row.reason && !!row.chapters?.length && row.access==="열람 가능" &&
      (status==="복구 완료" ? row.canMarkRecovered : row.canMarkReviewed);
  }
  return true;
}

function CustomerNotice({row,ask}:{row:Statement;ask:(change:Change)=>void}) {
  const [copy,setCopy] = useState("");
  if (!row.customerUrl && !row.mailPreview) return null;
  if (!safeNotice(row)) return <p role="alert">고객용 열람 경로를 확인할 수 없어 안내를 보류했습니다.</p>;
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
      {!row.sendAllowed && <p className="text-sm">{row.canMarkRecovered && row.review!=="복구 완료"
        ? "본문을 확인하고 복구 완료로 저장한 뒤 발송 가능 여부를 확인하세요."
        : "발송 이력과 고객 계정 등 발송 조건을 모두 확인할 수 있을 때만 이메일을 보낼 수 있습니다."}</p>}
      <p role="status">{copy}</p>
    </>}
  </section>;
}

function ChapterReading({chapter}:{chapter:NonNullable<Statement["chapters"]>[number]}) {
  const [open,setOpen] = useState(false);
  return <details onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer py-3">이 장 읽기</summary>
    {open && <PrivateReading chapters={[chapter]}/>}
  </details>;
}

export default function PurchaseDetail({id,close,showIssue}:{id:string;close:()=>void;showIssue:boolean}) {
  const [inspect,setInspect] = useState("");
  const {data:row,error,retry} = useReviewData<Statement>("/purchase?"+new URLSearchParams({id,...(inspect===id ? {maskReview:"1"} : {})}));
  const [tab,setTab] = useState(showIssue ? 3 : 0);
  const navigation = useRef<HTMLElement>(null);
  function select(index:number) {
    setTab(index);
    setMessage("");
    requestAnimationFrame(()=>{
      if (window.innerWidth<768) navigation.current?.scrollIntoView({block:"start"});
    });
  }
  const session = useAdminSession();
  const review = session?.permissions.includes("results.review");
  const recovery = session?.permissions.includes("results.recover");
  const [note,setNote] = useState("");
  const [status,setStatus] = useState("");
  const [confirmation,ask] = useState<Change>();
  const [busy,setBusy] = useState(false);
  const [failure,setFailure] = useState<number>();
  const [invalidNote,showNoteHint] = useState(false);
  const [message,setMessage] = useState("");
  const lock = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(()=>{ if (row) heading.current?.focus({preventScroll:true}); },[row]);
  useEffect(()=>{ if (confirmation) dialog.current?.showModal(); },[confirmation]);

  async function submit(change?:Change) {
    if (!row || row.id!==id || !row.version || lock.current || failure!=null) return;
    if (change ? !recovery : (!review || !allowed(row,status || row.review))) return;
    if (change?.type==="notify" && (!row.sendAllowed || !safeNotice(row))) return;
    if (change?.type==="recover" && !row.actions.some(item=>item.id===change.action)) return;
    showNoteHint(false);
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
      setMessage(change ? change.label+" 요청을 처리했습니다. 아래에서 최신 상태를 확인하세요." : "검수 내용을 저장했습니다.");
      if (!change) setNote("");
      setStatus("");
      scrollReviewToTop();
      retry();
    } catch (e) {
      const code = statusOf(e);
      if (code===400 && !change) {showNoteHint(true);return;}
      if (code===401 || code===403) {setNote("");setStatus("");}
      setFailure(code);
      scrollReviewToTop();
    }
    finally {lock.current=false;setBusy(false);}
  }

  const reload = () => {showNoteHint(false);setMessage(""); setFailure(undefined);setStatus("");retry();};
  if (failure===401 || failure===403 || error===401 || error===403) {
    const expired = failure===401 || failure===403 ? failure : error;
    return <AdminRequestError status={expired ?? 401} retry={reload} review mutation={failure!=null}/>;
  }
  if (row && (row.id!==id || !row.version)) return <AdminRequestError status={502} retry={reload} review/>;
  return <main lang="ko" translate="no" data-private data-clarity-mask="true" className="cd-review mx-auto max-w-6xl flex flex-col gap-5 p-4 md:p-7">
    <div className="flex flex-wrap justify-between gap-2">
      <button className={adminButton()} disabled={busy} onClick={close}>구매 목록으로</button>
      <button className={adminButton()} disabled={busy} onClick={reload}>복구 상태 다시 확인</button>
    </div>
    {failure != null && <AdminRequestError status={failure} retry={reload} mutation review/>}
    {message && row && <p role="status" className="rounded-lg border border-white/20 p-3">{message}</p>}
    {error != null ? <AdminRequestError status={error} retry={retry} review/> : !row ? <p role="status">구매 정보 확인 중</p> :
      <>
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
        <MaskReview record={row} inspect={()=>{setTab(0);setInspect(id);}}/>
        <nav ref={navigation} className="scroll-mt-20 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:flex xl:flex-wrap" aria-label="검수 항목">
          {tabs.map((label,i)=><button key={label} className={adminButton(i===tab ? "primary" : "neutral")}
            onClick={()=>select(i)} aria-pressed={i===tab}>{label}</button>)}
        </nav>
        <section aria-label={tabs[tab]} className="space-y-4">
          {tab<2 && <Reading row={row} preview={tab===0}/>}
          {tab===2 && (row.checks?.length ? <>
            {review && <button className={adminButton()} onClick={()=>select(5)}>검수 상태와 메모 남기기</button>}
            <p>전체 {row.checks.length}개 항목 중 {row.checks.filter(c=>c.status==="정상").length}개 정상</p>
            <ol className="divide-y divide-white/10">{row.checks.map((check,i)=><li key={i} className="py-3">
              <strong>{i+1}. {row.reason==="privacy" ? "상담 본문 비공개" : check.title} · {check.status}</strong>
              <p>{check.issues.join(" · ")}</p>
              {!row.reason && row.chapters?.[i]?.title===check.title && <ChapterReading chapter={row.chapters[i]}/>}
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
            {recovery && <div className="rounded-lg border border-white/20 p-3 space-y-2">
              <p className="font-semibold">고객 열람 상태 · {row.access}</p>
              <p className="text-sm">고객 열람 기록 · {row.viewed || "열람 여부 미확인"}</p>
              {!row.reason && row.chapters?.length ? <button className={adminButton("primary")}
                onClick={()=>select(0)}>저장된 결과 다시 읽기</button> :
                <p>{readingNotice(row)}</p>}
            </div>}
            {review && <button className={adminButton()} onClick={()=>select(5)}>검수 상태와 메모 남기기</button>}
            {recovery && failure==null && !busy && <CustomerNotice row={row} ask={ask}/>}
          </>}
          {tab===4 && (row.timeline?.length ? <ol className="divide-y divide-white/10">
            {row.timeline.map((event,i)=><li key={i} className="py-3">{formatDate(event.at)} · {event.action}</li>)}
          </ol> : <p>저장된 처리 이력이 없습니다.</p>)}
          {tab===5 && <>
            {review && <form className="space-y-4" onSubmit={e=>{e.preventDefault();void submit();}}>
              <label className="block max-w-xs">검수 상태
                <select disabled={busy} className={ADMIN_INPUT} value={status || row.review} onChange={e=>{showNoteHint(false);setStatus(e.target.value);}}>
                  {statuses.map(name=><option key={name} disabled={!allowed(row,name)}>{name}</option>)}
                </select>
              </label>
              {!allowed(row,"검수 완료") ? <p className="text-sm">본문과 고객 열람 상태를 확인할 수 있어야 검수를 완료할 수 있습니다.</p> :
                !allowed(row,"복구 완료") && <p className="text-sm">이 결과에 대한 복구 기록이 확인되면 복구 완료를 선택할 수 있습니다.</p>}
              <label className="block">관리자 메모
                <textarea disabled={busy} aria-invalid={invalidNote} className={ADMIN_INPUT} value={note} rows={4} maxLength={500}
                  placeholder="고객에게 보이지 않습니다. 개인정보와 상담 원문은 적지 마세요." onChange={e=>{showNoteHint(false);setNote(e.target.value);}}/>
              </label>
              {invalidNote && <p role="alert">검수 상태를 확인하고 메모에서 개인정보와 링크를 지운 뒤 다시 저장해 주세요.</p>}
              <button className={adminButton("primary")} disabled={busy || invalidNote || !allowed(row,status || row.review) || failure!=null || (!note.trim() && (!status || row.review===status))}>
                {busy ? "저장 중" : "검수 내용 저장"}
              </button>
            </form>}
            {recovery && row.review==="복구 완료" && row.customerUrl &&
              <button className={adminButton()} onClick={()=>select(3)}>고객 안내 확인</button>}
            {row.notes?.length ? <ol className="divide-y divide-white/10">
              {row.notes.map((item,i)=><li key={i} className="whitespace-pre-wrap py-3">{formatDate(item.at)} · {item.text}</li>)}
            </ol> : <p>등록된 메모가 없습니다.</p>}
          </>}
        </section>
        {confirmation && <dialog ref={dialog} onCancel={()=>ask(undefined)}
          aria-labelledby="confirm-heading" className="cd-adm-card space-y-4 rounded-xl p-5">
          <h2 id="confirm-heading" className="text-lg font-semibold">{confirmation.label} 전 확인</h2>
          <p>{row.service} · {row.orderId}</p>
          {confirmation.type==="recover" && <p>현재 고객 열람 상태 · {row.access}<br/>처리 후 상태를 다시 확인하고 저장된 결과를 열어 보세요.</p>}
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
