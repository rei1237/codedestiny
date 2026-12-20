"use client";

import { useEffect, useState } from "react";
import { reviewProducts } from "@/lib/records/review-products.mjs";
import { useReadingIdentityReset } from "@/app/_lib/use-reading-identity-reset";
import {AdminRequestError} from "../_components/AdminSession";
import {useReviewData} from "./review-data";
import PurchaseReview from "./PurchaseReview";
import MaskReview, {type MaskState} from "./MaskReview";
import PrivateReading from "./PrivateReading";

type Item = {product:string; id:string; date:string};
type Page = {items:Item[]; next:string|null};
type Detail = MaskState & {chapters:{title:string; paragraphs:string[]}[]|null; reason:string|null; language:string|null;
  promptVersion:string|null; model:string|null; chapterRetries:number|null;
  evidence:{saved:boolean; library:boolean; mail:boolean; viewed:boolean}};
const brandName = (brand:string) => brand === "yn" ? "영냥이" : "꿀꿀운세";
const catalog = (id:string) => reviewProducts.find(p => p.id === id);

const field = "block w-full rounded border border-current/30 bg-transparent px-3 py-2";
function Reader({item,close}:{item:Item;close:()=>void}) {
  const [inspect,setInspect] = useState(false);
  const read = useReviewData<Detail>("/detail?"+new URLSearchParams({product:item.product,id:item.id,...(inspect ? {maskReview:"1"} : {})}));
  const value = read.data;
  return <section aria-label="검수 본문" className="space-y-4" data-clarity-mask="true" data-private>
    <button className={field} onClick={close}>목록으로</button>
    <h2 className="text-xl font-semibold">{catalog(item.product)?.name}</h2>
    {read.error != null ? <AdminRequestError status={read.error} retry={read.retry} review/> : !value ? <p role="status">결과 확인 중</p> : <>
      <p>언어 {value.language || "기록 없음"} · 프롬프트 버전 {value.promptVersion || "기록 없음"}</p>
      {value.model && <p className="break-words">결과에 기록된 모델 {value.model}</p>}
      {value.chapterRetries != null && <p>기록된 챕터 재시도 {value.chapterRetries}회</p>}
      <p>{[value.evidence.saved && "저장 완료",value.evidence.library && "고객 보관함 제공",value.evidence.mail && "안내 메일 발송 확인",value.evidence.viewed && "고객 열람 확인"].filter(Boolean).join(" · ")}</p>
      <MaskReview record={value} inspect={()=>setInspect(true)}/>
      {value.reason==="privacy" && value.maskReview ? null : !value.reason && value.chapters?.length ? <PrivateReading chapters={value.chapters}/> : <p role="status">{value.reason === "privacy" ? "이 기록은 식별정보를 안전하게 가릴 수 없어 본문을 숨겼습니다." : "검수할 수 있는 형식의 최종 본문이 보관되어 있지 않습니다."}</p>}
    </>}
  </section>;
}
export default function ResultReviewPage() {
  const [session,setSession] = useState(0);
  const [saved,setSaved] = useState<boolean>();
  useEffect(()=>{setSaved(new URLSearchParams(location.search).get("view")==="saved");},[]);
  useReadingIdentityReset(() => setSession(value => value+1));
  useEffect(() => {
    const restore = (event:PageTransitionEvent) => { if (event.persisted) setSession(value => value+1); };
    window.addEventListener("pageshow",restore);
    return () => window.removeEventListener("pageshow",restore);
  },[]);
  if (saved == null) return <p role="status">검수함 확인 중</p>;
  return saved ? <ReviewWorkspace key={session}/> : <PurchaseReview key={session}/>;
}
function ReviewWorkspace() {
  const [brand,setBrand] = useState(""), [product,setProduct] = useState("");
  const [from,setFrom] = useState(""), [to,setTo] = useState("");
  const [pages,setPages] = useState([""]), [item,select] = useState<Item|null>(null);
  const invalid = !!from && !!to && from>to;
  const params = new URLSearchParams();
  for (const [k,v] of Object.entries({brand,product,from,to,cursor:pages[pages.length-1]})) if(v) params.set(k,v);
  const read = useReviewData<Page>(invalid || item ? "" : "?"+params);
  const reset = () => setPages([""]);
  return <main className="mx-auto max-w-5xl space-y-5 p-4 md:p-7">
    <button className="cd-adm-btn cd-adm-btn--ghost" onClick={()=>location.assign("/admin/result-review/")}>구매 기준으로 보기</button>
    <h1 className="text-2xl font-bold">보관함 제공 기록</h1>
    {item ? <Reader key={item.id} item={item} close={()=>select(null)}/> : <>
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
        {read.error != null ? <AdminRequestError status={read.error} retry={read.retry} review/> : invalid || !read.data ? <p role="status">{invalid ? "종료일을 시작일 이후로 선택해 주세요." : "기록 확인 중"}</p> :
          read.data.items.length ? <ul>{read.data.items.map(r=><li key={r.product+r.id}><button onClick={()=>select(r)} className="flex min-h-12 w-full flex-wrap items-center justify-between gap-2 border-b py-3 text-left">
            <strong>{brandName(catalog(r.product)?.brand || "")} · {catalog(r.product)?.name}</strong>
            <time dateTime={r.date}>{new Date(r.date).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</time>
          </button></li>)}</ul> : <p role="status">이 조건에 해당하는 고객 제공 기록이 없습니다.</p>}
      </section>
      <nav className="flex gap-6" aria-label="검수 목록 페이지">
        {pages.length>1 && <button onClick={()=>setPages(p=>p.slice(0,-1))}>이전 페이지</button>}
        {read.data?.next && <button onClick={()=>setPages([...pages,read.data!.next!])}>다음 페이지</button>}
      </nav>
    </>}
  </main>;
}
