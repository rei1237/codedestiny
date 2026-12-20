"use client";

import {useState,useRef,useEffect} from "react";
import {AlertTriangle, ChevronDown, ChevronUp} from "lucide-react";
import {PurchaseState} from "./PurchaseState";
import {AdminRequestError} from "../_components/AdminSession";
import {adminButton, ADMIN_INPUT} from "../_components/ui";
import {cost, formatDate, scrollReviewToTop, serviceTitle, useReviewData, type SearchPage} from "./review-data";
import PurchaseDetail from "./PurchaseDetail";

const urgent = {recover:"복구 필요",failed:"생성 실패",missing:"결과 누락 의심",delayed:"생성 지연"};
const progress = {
  paid:"오늘 결제 완료", completed:"오늘 생성 완료", generating:"생성 중",
  available:"열람 가능", pending:"검수 대기",
  reviewed:"검수 완료",
};
const filters = {...urgent,...progress, partial:"일부 챕터 누락", blocked:"열람 불가", refunded:"환불 및 취소", recovered:"복구 완료"};
const sorts = {latest:"최신 구매순",oldest:"오래된 구매순",problem:"문제 발생 우선",delay:"생성 지연 우선",pending:"미검수 우선"};
const defaults = {q:"",service:"",master:"",from:"",to:"",filter:"",sort:"latest"};

function kst(daysAgo:number) {
  return new Date(Date.now()+9*3600000-daysAgo*86400000).toISOString().slice(0,10);
}

export default function PurchaseReview({recovery=false}:{recovery?:boolean}) {
  const period = {...defaults,from:kst(29),to:kst(0)};
  const initial = recovery ? {...period,filter:"recover",sort:"problem"} : period;
  const [form,setForm] = useState(initial);
  const [query,setQuery] = useState(initial);
  const [pages,setPages] = useState([""]);
  const [selected,select] = useState("");
  const [showIssue,setShowIssue] = useState(false);
  const [filtersOpen,toggleFilters] = useState(false);
  const returnTo = useRef("");
  const rows = useRef<HTMLUListElement>(null);
  const {data,error,retry} = useReviewData<SearchPage>(selected ? "" : "/search",{...query,cursor:pages[pages.length-1]});
  useEffect(()=>{
    if (!selected && data && returnTo.current) {
      const button = Array.from(rows.current?.querySelectorAll("button") || []).find(b=>b.value===returnTo.current);
      if (button) {
        button.focus({preventScroll:true});
        button.scrollIntoView({block:"center"});
      }
      returnTo.current="";
    }
  },[data,selected]);
  const invalid = !form.from || !form.to || form.from>form.to || Date.parse(form.to)-Date.parse(form.from)>=93*86400000;
  const apply = (next:typeof form) => {
    setForm(next);
    setQuery({...next,q:next.q.trim()});
    setPages([""]);
    retry();
  };
  function filter(key:string) {
    if (!invalid) apply({...form, filter:query.filter===key ? "" : key});
  }
  function options(field:"service"|"master"|"filter"|"sort", label:string, values:Record<string,string>) {
    return <label>{label}
      <select aria-label={label} className={ADMIN_INPUT} value={form[field]} onChange={e=>setForm({...form,[field]:e.target.value})}>
        {field !== "sort" && <option value="">전체</option>}
        {Object.entries(values).map(([key,name])=><option key={key} value={key}>{name}</option>)}
      </select>
    </label>;
  }
  const choices = (values:string[] = [], selectedValue:string) =>
    Object.fromEntries([...values,selectedValue].filter(Boolean).map(value=>[value,value]));

  function open(id:string,issue:boolean) {
    returnTo.current=id;
    setShowIssue(issue);
    select(id);
    scrollReviewToTop();
  }
  function countButton([key,label]:[string,string]) {
    const count = data?.counts?.[key];
    const warning = key in urgent && !!count;
    const active = query.filter===key;
    return <button key={key} disabled={invalid} onClick={()=>filter(key)} aria-pressed={active}
      className={"cd-review-metric flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left hover:underline "+
        (warning ? "border border-[var(--cd-adm-warn-ink)] bg-amber-400/5 text-[var(--cd-adm-warn-ink)]" :
        active ? "bg-[var(--cd-adm-panel-2)]" : "bg-[var(--cd-adm-surface)]")}>
      <span className="text-sm">{label}</span>
      <strong className="flex items-center gap-1 text-lg tabular-nums">
        {warning && <AlertTriangle size={15} aria-hidden/>}
        {count == null ? "—" : count.toLocaleString("ko-KR")}
      </strong>
    </button>;
  }
  if (selected) return <PurchaseDetail showIssue={showIssue} key={selected} id={selected} close={()=>{select("");retry();}}/>;
  if (error===401 || error===403) return <AdminRequestError status={error} review retry={()=>apply(initial)}/>;
  return <main lang="ko" translate="no" className="cd-review mx-auto max-w-7xl space-y-5 p-4 md:p-7" data-private data-clarity-mask="true">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">{recovery ? "생성 실패 및 복구 관리" : "상담 결과 검수함"}</h1>
      <div className="flex flex-wrap gap-2">
        <button className={adminButton()} onClick={retry}>새로고침</button>
        <a className={adminButton()} href={recovery ? "/admin/result-review/" : "/admin/result-review/?view=saved"}>
          {recovery ? "전체 구매 보기" : "보관함 기준으로 보기"}
        </a>
      </div>
    </header>
    <section aria-label="구매 및 검수 현황">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-semibold">확인이 필요한 구매</h2>
        <span className="text-sm text-[var(--cd-adm-ink-quiet)]">{query.from} ~ {query.to} · 한국 시간</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(urgent).map(countButton)}</div>
      <details className="mt-2">
        <summary className="cursor-pointer py-3 text-sm text-[var(--cd-adm-ink-quiet)]">결제·생성·검수 현황 더 보기</summary>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{Object.entries(progress).map(countButton)}</div>
      </details>
      {data?.truncated && <p role="status" className="pt-3 text-[var(--cd-adm-warn-ink)]">조회 범위가 넓어 일부 기록만 집계했습니다. 기간을 좁혀 주세요.</p>}
    </section>
    <form autoComplete="off" className="cd-adm-card space-y-2 rounded-xl p-4 text-sm" onSubmit={e=>{e.preventDefault();if (!invalid) apply(form);}}>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 grow basis-64">구매자 또는 구매 건 찾기
          <input type="search" className={ADMIN_INPUT} data-private maxLength={120} value={form.q} onChange={e=>setForm({...form,q:e.target.value})}
            placeholder="이메일, 닉네임, 주문번호 등"/>
        </label>
        <button className={adminButton("primary")} disabled={invalid}>검색하기</button>
        <button type="button" className={adminButton()} onClick={()=>apply(period)}>조건 초기화</button>
      </div>
      <p className="text-[var(--cd-adm-ink-quiet)]">회원 ID, 거래번호, 결과 ID, 서비스명으로도 찾을 수 있습니다.</p>
      <button type="button" className="flex min-h-11 w-full items-center gap-2 text-left"
        aria-expanded={filtersOpen} aria-controls="review-search-options" onClick={()=>toggleFilters(!filtersOpen)}>
        {filtersOpen ? <ChevronUp aria-hidden size={16}/> : <ChevronDown aria-hidden size={16}/>}{filtersOpen ? "조건 접기" : "기간·서비스·상태 선택"}
      </button>
      <div id="review-search-options" className={filtersOpen ? "space-y-3" : "hidden"}>
      <p className="text-[var(--cd-adm-ink-quiet)]">기본 조회 기간은 최근 30일이며 한 번에 최대 93일까지 조회할 수 있습니다.</p>
      <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        <label>시작일<input type="date" className={ADMIN_INPUT} value={form.from} onChange={e=>setForm({...form,from:e.target.value})}/></label>
        <label>종료일<input type="date" className={ADMIN_INPUT} value={form.to} onChange={e=>setForm({...form,to:e.target.value})}/></label>
        {options("service","서비스",choices(data?.services,form.service))}
        {options("master","마스터",choices(data?.masters,form.master))}
        {options("filter","상태",filters)}
        {options("sort","정렬",sorts)}
      </div>
      <div className="flex flex-wrap gap-2">
        {[1,7,30].map(days=><button key={days} type="button" className={adminButton()}
          onClick={()=>apply({...form,from:kst(days-1),to:kst(0)})}>{days===1 ? "오늘" : "최근 "+days+"일"}</button>)}
        <button className={adminButton()} type="submit" disabled={invalid}>조건 적용</button>
      </div>
      </div>
      {invalid && <p role="alert">시작일과 종료일을 확인해 주세요. 한 번에 최대 93일까지 조회할 수 있습니다.</p>}
    </form>
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <h2 className="text-lg font-semibold" aria-live="polite">{[query.service,query.master,filters[query.filter as keyof typeof filters] || "전체 구매"].filter(Boolean).join(" · ")}</h2>
      {query.filter && <button className="text-sm underline underline-offset-4" onClick={()=>apply({...query,filter:""})}>상태 필터 해제</button>}
    </div>
    {error != null ? <AdminRequestError status={error} retry={retry} review/> : !data ?
      <div className="cd-adm-card rounded-xl p-6 motion-safe:animate-pulse" role="status">구매 기록 확인 중</div> :
      !data.items.length ? <p role="status">{data.next ? "이 구간에 일치하는 구매가 없습니다. 다음 페이지도 확인해 주세요." : "조건에 맞는 구매 기록이 없습니다."}</p> :
      <ul ref={rows} aria-label="구매 결과 목록" className="space-y-3">
        {data.items.map(row=><li key={row.id} className="cd-adm-card space-y-1 rounded-xl p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">{serviceTitle(row)}</h2>
              <p className="mt-1 text-sm">{formatDate(row.paidAt)} · {cost(row)}</p>
              <p className="text-sm text-[var(--cd-adm-ink-quiet)]">{row.customer} · 주문번호 {row.orderId || "기록 없음"}</p>
            </div>
            <button value={row.id} className={adminButton(row.issues?.length ? "neutral":"primary")} onClick={()=>open(row.id,false)}>상세보기<span className="sr-only"> {row.service} {row.orderId}</span></button>
          </div>
          <PurchaseState row={row}/>
          {row.issues?.length>0 && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <p className="flex items-center gap-2 text-sm text-[var(--cd-adm-warn-ink)]">
              <AlertTriangle size={16} className="shrink-0" aria-hidden/>{row.issues.join(" · ")}
            </p>
            <button className={adminButton("primary")} onClick={()=>open(row.id,true)}>원인과 복구 방법 보기</button>
          </div>}
        </li>)}
      </ul>}
    {(pages.length>1 || data?.next) && <nav className="flex flex-wrap items-center justify-center gap-3" aria-label="구매 목록 페이지">
      <button className={adminButton()} disabled={pages.length<2} onClick={()=>setPages(p=>p.slice(0,-1))}>이전 페이지</button>
      {pages.length}
      <button className={adminButton()} disabled={!data?.next} onClick={()=>data?.next && setPages([...pages,data.next])}>다음 페이지</button>
    </nav>}
  </main>;
}
