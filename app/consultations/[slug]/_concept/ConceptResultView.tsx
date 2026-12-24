"use client";

// 컨셉 상담 결과 화면: 장이 완성되는 동안 LoadingScene → 끝나면 한 번에 한 장 + ChapterNav.
// 마지막 장 아래에 공유 한 줄 카드와 이어서 묻기를 둔다. 다시 열 때는 저장된 원본만 읽는다(결제·생성 없음).
import { useCallback, useEffect, useRef, useState } from "react";
import ChapterNav from "@/app/components/ds/ChapterNav/ChapterNav";
import ErrorState from "@/app/components/ds/ErrorState/ErrorState";
import LoadingScene from "@/app/components/ds/LoadingScene/LoadingScene";
import type { RoomMaster } from "@/app/components/expert-consulting/MasterRoomScene";
import Button from "@/app/components/ds/Button/Button";
import { ConceptApiError, type ConceptApi, type ConceptFollowUps, type ConceptProgress, type ConceptResult } from "./concept-api";
import type { ConceptText } from "./concept-text";
import styles from "./concept.module.css";

/* 상담실 그림이 있는 마스터만 그림을 싣는다. 그림이 없는 마스터(연이)는 진행 표시만 보인다. */
const ROOMS: Record<string, RoomMaster> = { hanbi: "hanbi", neo: "neo", yun: "yun", musung: "musung" };

export type ConceptResultViewProps = {
  api: ConceptApi;
  t: ConceptText;
  /** 상품 문구 키의 앞부분. 예: concept.nineCharm */
  prefix: string;
  master: string;
  /** 첫 요청. 결제 직후에는 생성 시작, 다시 열 때는 저장본 조회다. */
  start: () => Promise<ConceptProgress>;
  initial?: ConceptProgress | null;
  onResultId?: (resultId: string) => void;
};

type Phase = { kind: "loading"; completed: number; total: number } | { kind: "done"; result: ConceptResult } | { kind: "error"; gone: boolean };

export default function ConceptResultView({ api, t, prefix, master, start, initial = null, onResultId }: ConceptResultViewProps) {
  const [phase, setPhase] = useState<Phase>({ kind: "loading", completed: 0, total: 0 });
  const [attempt, setAttempt] = useState(0);
  const resultIdRef = useRef(initial?.resultId || "");
  const initialRef = useRef(initial);
  const startRef = useRef(start);
  startRef.current = start;

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const apply = (progress: ConceptProgress) => {
      if (!alive) return;
      if (progress.resultId && progress.resultId !== resultIdRef.current) { resultIdRef.current = progress.resultId; onResultId?.(progress.resultId); }
      if (progress.result) { setPhase({ kind: "done", result: progress.result }); return; }
      setPhase({ kind: "loading", completed: progress.completed, total: progress.total });
      timer = setTimeout(() => { void step(() => api.resume(resultIdRef.current)); }, progress.retryAfterMs);
    };
    const step = async (load: () => Promise<ConceptProgress>) => {
      try { apply(await load()); } catch (error) {
        if (!alive) return;
        if (error instanceof ConceptApiError && error.resultId) resultIdRef.current = error.resultId;
        setPhase({ kind: "error", gone: error instanceof ConceptApiError && error.kind !== "retry" });
      }
    };
    const first = initialRef.current;
    initialRef.current = null;
    if (first) apply(first);
    else void step(() => (resultIdRef.current ? api.resume(resultIdRef.current) : startRef.current()));
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [api, attempt, onResultId]);

  if (phase.kind === "loading") {
    return <LoadingScene master={ROOMS[master]} title={t(`${prefix}.loading`)} completed={phase.completed} total={phase.total} archiveHref="/records/" />;
  }
  if (phase.kind === "error") {
    return phase.gone
      ? <ErrorState title={t("concept.ui.goneTitle")} description={t("concept.ui.goneDescription")} />
      : <ErrorState kind="generation" title={t("concept.ui.errorTitle")} description={t("concept.ui.errorDescription")} retryLabel={t("concept.ui.retry")}
          onRetry={() => { setPhase({ kind: "loading", completed: 0, total: 0 }); setAttempt((value) => value + 1); }} />;
  }
  return <ConceptChapters api={api} t={t} prefix={prefix} result={phase.result} />;
}

function ConceptChapters({ api, t, prefix, result }: { api: ConceptApi; t: ConceptText; prefix: string; result: ConceptResult }) {
  const chapters = result.chapters.map((chapter) => ({ ...chapter, title: t(chapter.titleKey) || chapter.id }));
  const [current, setCurrent] = useState(chapters[0]?.id || "");
  const index = Math.max(0, chapters.findIndex((chapter) => chapter.id === current));
  const chapter = chapters[index];
  const last = index === chapters.length - 1;
  const select = useCallback((id: string) => { setCurrent(id); window.scrollTo({ top: 0 }); }, []);
  if (!chapter) return null;
  return (
    <article className={styles.result} data-concept-result>
      <p className={styles.step}>{index + 1} / {chapters.length}</p>
      <h2 className={styles.chapterTitle}>{chapter.title}</h2>
      {chapter.body.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line, at) => <p key={at} className={styles.para}>{line}</p>)}
      {last && result.tail ? <ShareCard t={t} prefix={prefix} tail={result.tail} /> : null}
      {last && result.followUpLimit > 0 ? <FollowUp api={api} t={t} resultId={result.resultId} /> : null}
      {last ? <p className={styles.archive}><a href="/records/">{t("concept.ui.archive")}</a></p> : null}
      <ChapterNav chapters={chapters.map(({ id, title }) => ({ id, title }))} current={chapter.id} onSelect={select} serviceName={t(`${prefix}.name`)} />
    </article>
  );
}

/** 공유 한 줄. 유형 이름 둘만 싣는다 — 생년월일·명식은 넣지 않는다. */
function ShareCard({ t, prefix, tail }: { t: ConceptText; prefix: string; tail: { main: string; sub: string } }) {
  const [copied, setCopied] = useState(false);
  const solo = !tail.sub || tail.sub === "없음";
  const line = solo ? t(`${prefix}.shareSolo`, { main: tail.main }) : t(`${prefix}.share`, tail);
  const copy = async () => {
    try { await navigator.clipboard.writeText(line); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <section className={styles.share} aria-label={t("concept.ui.shareTitle")} data-concept-share>
      <p className={styles.shareLine}>{line}</p>
      <Button tier="secondary" onClick={() => { void copy(); }}>{copied ? t("concept.ui.shareCopied") : t("concept.ui.shareCopy")}</Button>
      <span className={styles.srOnly} role="status">{copied ? t("concept.ui.shareCopied") : ""}</span>
    </section>
  );
}

function FollowUp({ api, t, resultId }: { api: ConceptApi; t: ConceptText; resultId: string }) {
  const [view, setView] = useState<ConceptFollowUps | null>(null);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  // 같은 질문을 다시 보낼 때 같은 id 를 써야 서버가 한 번만 센다.
  const sent = useRef({ question: "", id: "" });

  useEffect(() => {
    let alive = true;
    api.followUps(resultId).then((next) => { if (alive) setView(next); }).catch(() => {});
    return () => { alive = false; };
  }, [api, resultId]);

  useEffect(() => {
    if (!view?.pending) return undefined;
    const timer = setTimeout(() => { api.followUps(resultId).then(setView).catch(() => {}); }, 3000);
    return () => clearTimeout(timer);
  }, [api, resultId, view]);

  if (!view) return null;
  const left = Math.max(0, view.limit - view.exchanges.length - (view.pending ? 1 : 0));
  const send = async () => {
    const text = question.trim();
    if (text.length < 2) { setNotice(t("concept.ui.followShort")); return; }
    if (sent.current.question !== text) sent.current = { question: text, id: crypto.randomUUID() };
    setBusy(true); setNotice("");
    try { setView(await api.ask(resultId, sent.current.id, text)); setQuestion(""); }
    catch { setNotice(t("concept.ui.followError")); }
    finally { setBusy(false); }
  };
  return (
    <section className={styles.follow} data-concept-followup>
      <h3 className={styles.sectionTitle}>{t("concept.ui.followTitle")}</h3>
      {view.exchanges.map((turn) => (
        <div key={turn.id} className={styles.turn}>
          <p className={styles.asked}><span className={styles.srOnly}>{t("concept.ui.followAsked")} </span>{turn.question}</p>
          {turn.answer.split(/\n+/).filter(Boolean).map((line, at) => <p key={at} className={styles.para}>{line}</p>)}
        </div>
      ))}
      {view.pending ? <p className={styles.note} role="status">{t("concept.ui.followPending")}</p> : null}
      <p className={styles.note}>{t("concept.ui.followLeft", { count: left })}</p>
      {left > 0 ? (
        <form className={styles.followForm} onSubmit={(event) => { event.preventDefault(); void send(); }}>
          <label className={styles.label} htmlFor="concept-followup">{t("concept.ui.followLabel")}</label>
          <textarea id="concept-followup" className={styles.textarea} rows={3} maxLength={1200} value={question} onChange={(event) => setQuestion(event.target.value)} />
          {notice ? <p className={styles.alert} role="alert">{notice}</p> : null}
          <Button tier="secondary" type="submit" loading={busy}>{t("concept.ui.followSend")}</Button>
        </form>
      ) : null}
    </section>
  );
}
