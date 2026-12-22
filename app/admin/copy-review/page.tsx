"use client";

import { useEffect, useState } from "react";
import { AdminApiError, adminFetch } from "../_lib/admin-api";
import styles from "./review.module.css";

type ReviewItem = {
  id: string;
  count: number;
  service: string;
  reportType: string;
  position: number;
  action: "approve" | "hold" | "pending";
  base: string;
  key: string;
  candidates: { key: string; text: string; label: string }[];
};
type Summary = {
  revision: number;
  records: number;
  more: boolean;
  automatic: number;
  unmatched: number;
  items: ReviewItem[];
};

const states = { pending: "검수 대기", hold: "보류", approve: "연결됨" };
const endpoint = "/api/admin/cms/live/copy-review?page=";

export default function CopyReviewPage() {
  const [page, setPage] = useState(1);
  const [serial, setSerial] = useState(0);
  const [data, setData] = useState<Summary>();
  const [filter, setFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setData(undefined);
    setFailure("");
    adminFetch<Summary>(endpoint + page, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch(() => {
      if (!controller.signal.aborted) setFailure("검수 목록을 불러오지 못했어요. 다시 시도해 주세요.");
    });
    return () => controller.abort();
  }, [page, serial]);

  async function decide(item: ReviewItem, key: string, action: "approve" | "hold" | "cancel") {
    if (saving || !data) return;
    setSaving(true);
    setNotice("");
    setFailure("");
    try {
      await adminFetch(endpoint + page, { method: "POST", body: {
        revision: data.revision, id: item.id, action, key,
        preview: item.candidates.find(candidate => candidate.key === key)?.text,
      } });
      setNotice(action === "approve" ? "문구를 연결했어요." : action === "hold" ? "원문을 유지하고 보류했어요." : "연결을 해제하고 검수 대기로 돌렸어요.");
      setSerial(value => value + 1);
    } catch (error) {
      setFailure(error instanceof AdminApiError && error.status === 409
        ? "문구나 검수 상태가 바뀌었어요. 새로 불러온 뒤 확인해 주세요."
        : "저장 결과를 확인하지 못했어요. 목록을 새로 불러와 주세요.");
    } finally {
      setSaving(false);
    }
  }
  const visible = data?.items.filter(item => filter === "all" || item.action === filter);
  return <div className={styles.review}>
    <h1>기존 결과 문구 검수</h1>
    <p>보관함에서 문구의 출처가 분명하면 최신 발행본을 적용해요. 검수가 필요한 문구는 연결할 때까지 원문으로 남아요.</p>
    <div className={styles.bar}>
      <select aria-label="검수 상태" value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="all">전체 상태</option>
        {Object.entries(states).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button type="button" disabled={saving} onClick={() => setSerial(value => value + 1)}>새로 불러오기</button>
    </div>
    <p role="status">{notice}</p>
    {failure && <p role="alert">{failure}</p>}
    {!data && !failure && <p>등록된 문구와 대조하고 있어요.</p>}
    {data && <>
      <section className={styles.summary} aria-label="현재 묶음 검수 현황">
        <strong>이번 묶음 · 결과 {data.records}건</strong>
        <p>자동 연결 {data.automatic}곳 · 검수 항목 {data.items.length}개</p>
        <small>등록 문구와 일치하지 않는 {data.unmatched}줄은 개인별 값이 포함될 수 있어 원문을 유지해요. 고객 입력과 계산값은 표시하지 않아요.</small>
      </section>
      {visible?.length === 0 && <p>이 묶음에 해당하는 항목이 없어요.</p>}
      {visible?.map(item => <ReviewCard key={item.id + data.revision} item={item} disabled={saving || !!failure} decide={decide}/>)}
      <div className={styles.bar}>
        <button type="button" disabled={saving || page===1} onClick={() => setPage(page-1)}>이전 묶음</button>
        <span>{page}</span>
        <button type="button" disabled={saving || !data.more} onClick={() => setPage(page+1)}>다음 묶음</button>
      </div>
    </>}
  </div>;
}

function ReviewCard({item, disabled, decide}: {
  item: ReviewItem;
  disabled: boolean;
  decide: (item: ReviewItem, key: string, action: "approve" | "hold" | "cancel") => void;
}) {
  const [key,setKey] = useState(item.key || item.candidates[0].key);
  const candidate = item.candidates.find(option => option.key===key) || item.candidates[0];
  return <article className={styles.item}>
    <header><strong>{item.service} · {item.position + 1}번째 단락</strong><span>{states[item.action]}</span></header>
    <p>이 묶음에서 {item.count}건 · {item.candidates.length>1 ? "같은 표현이 여러 곳에 있어요." : "다른 문장과 함께 저장된 표현이에요."}</p>
    <h2>등록된 원문</h2>
    <p>{item.base}</p>
    {item.candidates.length>1 && <select aria-label="연결할 문구" value={key} onChange={event => setKey(event.target.value)}>
      {item.candidates.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
    </select>}
    <h2>연결 후 보일 문구</h2>
    <p>{candidate.text === item.base ? "지금은 원문과 같아요. 다음 발행부터 함께 바뀝니다." : candidate.text}</p>
    <small>같은 상품과 버전의 같은 단락에서 이 표현을 쓰는 모든 결과에 적용돼요. 연결을 취소하면 원문으로 돌아갑니다.</small>
    <div className={styles.actions}>
      {item.action !== "hold" && <button type="button" disabled={disabled} onClick={() => decide(item, key, "hold")}>보류하기</button>}
      {item.action !== "pending" && <button type="button" disabled={disabled} onClick={() => decide(item, key, "cancel")}>{item.action==="approve" ? "연결 취소" : "보류 해제"}</button>}
      {(item.action !== "approve" || key !== item.key) && <button className={styles.primary} type="button" disabled={disabled} onClick={() => decide(item, key, "approve")}>연결 승인</button>}
    </div>
  </article>;
}
