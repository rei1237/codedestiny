"use client";

import {useEffect, useState} from "react";
import {AdminRequestError, operatorRequest, statusOf} from "../_components/AdminSession";
import {adminButton} from "../_components/ui";

type Event = { action: string; createdAt: string; outcome: string; actorUserId: string };
const outcomes: Record<string,string> = {attempted:"요청",granted:"허용",success:"처리 완료",denied:"거부",error:"오류",failed:"실패",ok:"정상"};

const descriptions:Record<string,string> = {
  "result-review/search":"구매 검색", "result-review/purchase":"상담 결과 열람",
  "result-review/review":"검수 상태·메모 변경", "result-review/recover":"상담 복구", "result-review/notify":"고객 안내 발송",
};

export default function AuditPage() {
  const [items, setItems] = useState<Event[]>();
  const [error,setError] = useState<number>();
  const [version,refresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const {signal} = controller;
    setError(undefined);
    setItems(undefined);
    operatorRequest<{items:Event[]}>("/api/admin/session/audit", signal)
      .then(data => { if (!signal.aborted) setItems(data.items); })
      .catch(e => { if (!signal.aborted) setError(statusOf(e)); });
    return () => controller.abort();
  },[version]);
  const retry = () => refresh(v => v+1);
  return <main className="mx-auto max-w-5xl space-y-5 p-4 md:p-7" data-private data-clarity-mask="true">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">운영 활동 기록</h1>
      <button onClick={retry} className={adminButton()}>새로고침</button>
    </div>
    <p>최근 관리자 작업입니다. 시각은 한국 시간으로 표시합니다.</p>
    {error != null ? <AdminRequestError status={error} retry={retry}/> : !items ? <p role="status">기록 확인 중</p> :
      items.length ? <ol className="cd-adm-card divide-y divide-white/10 rounded-xl">
        {items.map((item,i) => <li key={i} className="grid gap-2 p-4 text-sm [overflow-wrap:anywhere] md:grid-cols-4">
          <time>{new Date(item.createdAt).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"})}</time>
          <strong>{descriptions[item.action] || item.action || "관리자 접근"}</strong>
          <span>{outcomes[item.outcome] || item.outcome}</span>
          <span>{item.actorUserId ? "관리자 ···" + item.actorUserId.slice(-6) : "계정 미확인"}</span>
        </li>)}
      </ol> : <p role="status">최근 활동이 없습니다.</p>}
  </main>;
}
