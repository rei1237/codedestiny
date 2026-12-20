import type {MaskState} from "./MaskReview";
import { useEffect, useState } from "react";
import {operatorRequest, statusOf} from "../_components/AdminSession";

export const reviewApi = "/api/admin/result-review";
export type Chapter = {title:string; paragraphs:string[]};
export type Purchase = {
  id:string; orderId:string; customer:string; service:string; featureKey:string;
  master:string; paidAt:string|null; amount:number|null; method:string;
  payment:string; generation:string; storage:string; access:string; viewed:string;
  review:string; issues:string[]; resultId:string|null; product:string|null; source?:string|null;
};
export type SearchPage = {
  items:Purchase[]; next:string|null; counts:Record<string,number>;
  services:string[]; masters:string[]; truncated:boolean;
};
export type Statement = Purchase & MaskState & {
  version:string; canMarkReviewed:boolean; canMarkRecovered:boolean;
  chapters:Chapter[]|null; reason?:string;
  checks:{title:string;status:string;issues:string[]}[];
  timeline:{at:string;action:string}[]; notes:{at:string;text:string}[];
  actions:{id:string;label:string;impact:string}[];
  customerUrl?:string; mailPreview?:string; sendAllowed:boolean;
  options:string[]; input:string[];
};

export function scrollReviewToTop() {
  document.querySelector(".cd-adm-operations .cd-adm-content")?.scrollTo(0,0);
  window.scrollTo(0,0);
}

export function formatDate(value:string|null) {
  if (!value || !Number.isFinite(Date.parse(value))) return "기록 없음";
  return new Date(value).toLocaleString("ko-KR",{timeZone:"Asia/Seoul",dateStyle:"medium",timeStyle:"short"});
}

export function serviceTitle(row:Purchase) {
  return row.master && row.master!=="미확인" && !row.service.includes(row.master) ?
    [row.service,row.master].join(" · ") : row.service;
}

export function cost(row:Purchase) {
  return [row.method, row.amount != null ? row.amount.toLocaleString("ko-KR") + "원" : null].filter(Boolean).join(" · ") || "금액 미확인";
}

// No customer fields in query strings, browser storage, telemetry, or error diagnostics.
export function useReviewData<T>(path:string, body?:unknown) {
  const [version,refresh] = useState(0);
  const payload = JSON.stringify(body);
  const key = JSON.stringify([version,path,payload]);
  const [state,setState] = useState<{key:string;data?:T;error?:number}>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const {signal} = controller;
    operatorRequest<T>(reviewApi+path, signal, payload ? JSON.parse(payload) : undefined)
      .then(data => { if (!signal.aborted) setState({key,data}); })
      .catch(e => { if (!signal.aborted) setState({key,error:statusOf(e)}); });
    return () => controller.abort();
  }, [key,path,payload]);
  return { ...(state?.key === key ? state : undefined), retry: () => refresh(v=>v+1) };
}
