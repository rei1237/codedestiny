"use client";

import { useEffect, useRef, useState } from "react";
import { reviewProducts } from "@/lib/records/review-products.mjs";
import { useReadingIdentityReset } from "@/app/_lib/use-reading-identity-reset";
import { getAdminApiBase, AdminApiError } from "../_lib/admin-api";

type Item = {product:string; id:string; date:string};
type Page = {items:Item[]; next:string|null};
type Detail = {chapters:{title:string; paragraphs:string[]}[]|null; reason:string|null; language:string|null;
  promptVersion:string|null; model:string|null; chapterRetries:number|null;
  evidence:{saved:boolean; library:boolean; mail:boolean; viewed:boolean}};
const brandName = (brand:string) => brand === "yn" ? "영냥이" : "꿀꿀운세";
const catalog = (id:string) => reviewProducts.find(p => p.id === id);
const api = "/api/admin/result-review";
const field = "block w-full rounded border border-current/30 bg-transparent px-3 py-2";
function useRead<T>(path:string) {
  const [state,set] = useState<{path:string; value?:T; error?:string}>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    fetch(getAdminApiBase()+path,{signal:controller.signal,credentials:"include",cache:"no-store",referrerPolicy:"no-referrer"}).then(async response => {
      if (!response.ok) throw new AdminApiError("조회 실패",response.status);
      return await response.json() as T;
    }).then(value => {
      if (!controller.signal.aborted) set({path,value});
    }).catch(error => {
      if (controller.signal.aborted) return;
      const status = error instanceof AdminApiError && error.status;
      set({path,error:status===401 || status===403 ? "검수 권한이 있는 관리자 계정으로 로그인해 주세요." :
        status===404 ? "삭제되었거나 현재 제공 근거를 확인할 수 없는 기록입니다." : "기록을 불러오지 못했습니다."});
    });
    return () => controller.abort();
  },[path]);
  return state?.path === path ? state : undefined;
}
// Keep the script-free reading outside the page DOM scanned by analytics.
function PrivateReading({chapters}:{chapters:NonNullable<Detail["chapters"]>}) {
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<ShadowRoot|null>(null);
  useEffect(() => {
    if (!host.current) return;
    root.current ??= host.current.attachShadow({mode:"closed"});
    const doc = document.implementation.createHTMLDocument("검수 본문");
    doc.documentElement.lang = "ko";
    const csp = doc.createElement("meta");
    csp.httpEquiv = "Content-Security-Policy";
    csp.content = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
    doc.head.append(csp);
    const css = doc.createElement("style");
    css.textContent = "body{font:16px/1.75 system-ui,sans-serif;color:#29251f;background:#fffdf8;max-width:48rem;margin:auto;padding:1rem}article+article{border-top:1px solid #ddd4c4;margin-top:2rem}h2{font-size:1.25rem}p,h2{white-space:pre-wrap;overflow-wrap:anywhere}";
    doc.head.append(css);
    for (const chapter of chapters) {
      const article = doc.createElement("article");
      for (const [index,line] of [chapter.title,...chapter.paragraphs].entries()) {
        if (!line) continue;
        const el = doc.createElement(index === 0 ? "h2" : "p");
        el.textContent = line;
        article.append(el);
      }
      doc.body.append(article);
    }
    const frame = document.createElement("iframe");
    frame.title = "개인정보를 가린 검수 본문";
    frame.setAttribute("sandbox","");
    frame.referrerPolicy = "no-referrer";
    frame.style.cssText = "width:100%;height:65vh;border:1px solid #aaa;border-radius:6px;box-sizing:border-box";
    frame.srcdoc = "<!doctype html>"+doc.documentElement.outerHTML;
    root.current.replaceChildren(frame);
    return () => frame.remove();
  },[chapters]);
  return <div ref={host}/>;
}
function Reader({item,close}:{item:Item;close:()=>void}) {
  const read = useRead<Detail>(api+"/detail?"+new URLSearchParams({product:item.product,id:item.id}));
  const value = read?.value;
  return <section aria-label="검수 본문" className="space-y-4" data-clarity-mask="true" data-private>
    <button className={field} onClick={close}>목록으로</button>
    <h2 className="text-xl font-semibold">{catalog(item.product)?.name}</h2>
    {!value ? <p role="status">{read?.error || "결과 확인 중"}</p> : <>
      <p>언어 {value.language || "기록 없음"} · 프롬프트 버전 {value.promptVersion || "기록 없음"}</p>
      {value.model && <p className="break-words">결과에 기록된 모델 {value.model}</p>}
      {value.chapterRetries != null && <p>기록된 챕터 재시도 {value.chapterRetries}회</p>}
      <p>{[value.evidence.saved && "저장 완료",value.evidence.library && "고객 보관함 제공",value.evidence.mail && "안내 메일 발송 확인",value.evidence.viewed && "고객 열람 확인"].filter(Boolean).join(" · ")}</p>
      {value.chapters ? <PrivateReading chapters={value.chapters}/> : <p role="status">{value.reason === "privacy" ? "이 기록은 식별정보를 안전하게 가릴 수 없어 본문을 숨겼습니다." : "검수할 수 있는 형식의 최종 본문이 보관되어 있지 않습니다."}</p>}
    </>}
  </section>;
}
export default function ResultReviewPage() {
  const [session,setSession] = useState(0);
  useReadingIdentityReset(() => setSession(value => value+1));
  useEffect(() => {
    const restore = (event:PageTransitionEvent) => { if (event.persisted) setSession(value => value+1); };
    window.addEventListener("pageshow",restore);
    return () => window.removeEventListener("pageshow",restore);
  },[]);
  return <ReviewWorkspace key={session}/>;
}
function ReviewWorkspace() {
  const [brand,setBrand] = useState(""), [product,setProduct] = useState("");
  const [from,setFrom] = useState(""), [to,setTo] = useState("");
  const [pages,setPages] = useState([""]), [item,select] = useState<Item|null>(null);
  const invalid = !!from && !!to && from>to;
  const params = new URLSearchParams();
  for (const [k,v] of Object.entries({brand,product,from,to,cursor:pages[pages.length-1]})) if(v) params.set(k,v);
  const read = useRead<Page>(invalid || item ? "" : api+"?"+params);
  const reset = () => setPages([""]);
  return <main className="mx-auto max-w-5xl space-y-5 p-4 md:p-7">
    <h1 className="text-2xl font-bold">결과 검수함</h1>
    {item ? <Reader item={item} close={()=>select(null)}/> : <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label>브랜드<select aria-label="브랜드" className={field} value={brand} onChange={e=>{setBrand(e.target.value);setProduct("");reset();}}>
          <option value="">전체 브랜드</option><option value="ggul">꿀꿀운세</option><option value="yn">영냥이</option></select></label>
        <label>상품<select aria-label="상품" className={field} value={product} onChange={e=>{setProduct(e.target.value);reset();}}>
          <option value="">전체 상품</option>{reviewProducts.filter(p=>!brand||p.brand===brand).map(p=><option key={p.id} value={p.id}>{brandName(p.brand)} · {p.name}</option>)}</select></label>
        <label>시작일<input type="date" className={field} value={from} onChange={e=>{setFrom(e.target.value);reset();}}/></label>
        <label>종료일<input type="date" className={field} value={to} onChange={e=>{setTo(e.target.value);reset();}}/></label>
      </div>
      <p className="text-sm">고객 보관함에 제공한 유료 상담입니다. 기록을 선택하면 개인정보를 가린 본문을 읽을 수 있습니다. 날짜는 한국 시간 기준입니다.</p>
      <section aria-label="제공 기록">
        {invalid || !read?.value ? <p role="status">{invalid ? "종료일을 시작일 이후로 선택해 주세요." : read?.error || "기록 확인 중"}</p> :
          read.value.items.length ? <ul>{read.value.items.map(r=><li key={r.product+r.id}><button onClick={()=>select(r)} className="flex min-h-12 w-full flex-wrap items-center justify-between gap-2 border-b py-3 text-left">
            <strong>{brandName(catalog(r.product)?.brand || "")} · {catalog(r.product)?.name}</strong>
            <time dateTime={r.date}>{new Date(r.date).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</time>
          </button></li>)}</ul> : <p role="status">이 조건에 해당하는 고객 제공 기록이 없습니다.</p>}
      </section>
      <nav className="flex gap-6" aria-label="검수 목록 페이지">
        {pages.length>1 && <button onClick={()=>setPages(p=>p.slice(0,-1))}>이전 페이지</button>}
        {read?.value?.next && <button onClick={()=>setPages([...pages,read.value!.next!])}>다음 페이지</button>}
      </nav>
    </>}
  </main>;
}
