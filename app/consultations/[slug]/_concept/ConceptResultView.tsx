"use client";

// 컨셉 상담 결과 화면: 첫 장이 나올 때까지 LoadingScene → 완성된 장부터 한 번에 한 장 + ChapterNav.
// 생성이 멈추면 무료 재시도·환불 패널을 먼저 보여 주고, 이미 완성된 장은 그 아래에서 계속 읽게 한다.
// 마지막 장 아래에 공유 한 줄 카드와 이어서 묻기를 둔다. 다시 열 때는 저장된 원본만 읽는다(결제·생성 없음).
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { PaidNarrativeHold } from "@/js/core/paid-narrative-retry.js";
import PaidNarrativeRetryPanel from "@/app/components/PaidNarrativeRetryPanel";
import ChapterNav from "@/app/components/ds/ChapterNav/ChapterNav";
import ErrorState from "@/app/components/ds/ErrorState/ErrorState";
import LoadingScene from "@/app/components/ds/LoadingScene/LoadingScene";
import type { RoomMaster } from "@/app/components/expert-consulting/MasterRoomScene";
import Button from "@/app/components/ds/Button/Button";
import button from "@/app/components/ds/Button/Button.module.css";
import { trackEvent } from "@/lib/analytics";
import { questionThumb } from "@/lib/catalog/question-shelf.mjs";
import { ConceptApiError, type ConceptApi, type ConceptFollowUps, type ConceptProgress, type ConceptResult } from "./concept-api";
import type { ConceptText } from "./concept-text";
import styles from "./concept.module.css";

/* 상담실 그림이 있는 마스터만 그림을 싣는다. 그림이 없는 마스터(연이)는 진행 표시만 보인다. */
const ROOMS: Record<string, RoomMaster> = { hanbi: "hanbi", neo: "neo", yun: "yun", musung: "musung" };

/** 결과 화면 머리말. 상품 그림을 작게 이어 보여 준다. 그림이 없는 상품은 이름만 둔다. */
export function ConceptResultHead({ t, product }: { t: ConceptText; product: { id: string; nameKey: string; questionKey: string } }) {
  const thumb = questionThumb(product.id);
  return (
    <header className={styles.resultHead}>
      {thumb ? (
        <picture>
          <source type="image/avif" srcSet={thumb.avif} sizes="108px" />
          <img src={thumb.src} srcSet={thumb.webp} sizes="108px" width={thumb.width} height={thumb.height} alt="" decoding="async" />
        </picture>
      ) : null}
      <div>
        <h1 className={styles.resultName}>{t(product.nameKey)}</h1>
        <p className={styles.note}>{t(product.questionKey)}</p>
      </div>
    </header>
  );
}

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
  /** 있으면 화면에 그려진 풀이를 이 상품 키로 센다. 개발용 화면은 넘기지 않는다. */
  featureKey?: string;
  /** 다 읽은 뒤 맨 아래에 놓을 것(연관 상품·새로 상담받기). */
  footer?: ReactNode;
};

type Writing = { completed: number; total: number; partial: ConceptResult | null };
type Phase = ({ kind: "loading" } & Writing) | ({ kind: "hold"; hold: PaidNarrativeHold } & Writing) | { kind: "done"; result: ConceptResult } | { kind: "error"; gone: boolean };
const WAITING: Phase = { kind: "loading", completed: 0, total: 0, partial: null };

export default function ConceptResultView({ api, t, prefix, master, start, initial = null, onResultId, featureKey, footer }: ConceptResultViewProps) {
  const [phase, setPhase] = useState<Phase>(WAITING);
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
      const { completed, total, partial, hold } = progress;
      if (hold) { setPhase({ kind: "hold", hold, completed, total, partial }); return; }
      setPhase({ kind: "loading", completed, total, partial });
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

  // 보관함(/records/view/)과 같은 이벤트·같은 속성이다. 상태(일부·전부)마다 한 번만 보낸다.
  const counted = useRef(new Set<string>());
  const shown = phase.kind === "done" ? "complete" : phase.kind !== "error" && phase.partial ? "partial" : "";
  useEffect(() => {
    if (!featureKey || !shown || counted.current.has(shown)) return;
    counted.current.add(shown);
    trackEvent("fortune_result_view", { item_id: featureKey, result_state: shown, entry_source: "direct", observation: "browser_render", metric_version: 2 });
  }, [featureKey, shown]);

  const again = () => { setPhase(WAITING); setAttempt((value) => value + 1); };
  if (phase.kind === "loading" && !phase.partial) {
    return <LoadingScene master={ROOMS[master]} title={t(`${prefix}.loading`)} completed={phase.completed} total={phase.total} archiveHref="/records/" />;
  }
  if (phase.kind === "error") {
    return phase.gone
      ? <ErrorState title={t("concept.ui.goneTitle")} description={t("concept.ui.goneDescription")} />
      : <ErrorState kind="generation" title={t("concept.ui.errorTitle")} description={t("concept.ui.errorDescription")} retryLabel={t("concept.ui.retry")}
          onRetry={again} />;
  }
  const writing = phase.kind === "done" ? null : phase;
  const result = phase.kind === "done" ? phase.result : phase.partial;
  return (
    <>
      {phase.kind === "hold" ? (
        <PaidNarrativeRetryPanel hold={phase.hold} onResume={(body) => { resultIdRef.current = body.resumeResultId; again(); }} className={styles.hold}
          primaryClassName={`${button.btn} ${button.primary}`} secondaryClassName={`${button.btn} ${button.secondary}`} />
      ) : null}
      {writing && result ? (
        <div className={styles.progress} data-concept-progress>
          <p className={styles.step} role="status">{t("concept.ui.progressLine", { completed: writing.completed, total: writing.total })}</p>
          {phase.kind === "loading" ? <p className={styles.note}>{t("concept.ui.partialNote")}</p> : null}
        </div>
      ) : null}
      {result ? <ConceptChapters api={api} t={t} prefix={prefix} result={result} finished={!writing} waiting={phase.kind === "loading"} footer={footer} /> : null}
    </>
  );
}

type ChaptersProps = { api: ConceptApi; t: ConceptText; prefix: string; result: ConceptResult; finished: boolean; waiting: boolean; footer?: ReactNode };
function ConceptChapters({ api, t, prefix, result, finished, waiting, footer }: ChaptersProps) {
  const total = result.chapters.length;
  // 아직 쓰지 못한 장은 목록에 넣지 않되, 몇 번째 장인지는 전체에서 센다.
  const chapters = result.chapters.map((chapter, at) => ({ ...chapter, at: at + 1, title: t(chapter.titleKey) || chapter.id })).filter((chapter) => chapter.body);
  const [current, setCurrent] = useState(chapters[0]?.id || "");
  const index = Math.max(0, chapters.findIndex((chapter) => chapter.id === current));
  const chapter = chapters[index];
  const last = index === chapters.length - 1;
  const select = useCallback((id: string) => { setCurrent(id); window.scrollTo({ top: 0 }); }, []);
  if (!chapter) return null;
  return (
    <article className={styles.result} data-concept-result>
      {index === 0 ? <Summary t={t} summary={result.summary} /> : null}
      <p className={styles.step}>{chapter.at} / {total}</p>
      <h2 className={styles.chapterTitle}>{chapter.title}</h2>
      {chapter.body.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line, at) => <p key={at} className={styles.para}>{line}</p>)}
      {last && waiting ? <p className={styles.note}>{t("concept.ui.nextPending")}</p> : null}
      {last && finished && result.tail ? <ShareCard t={t} prefix={prefix} tail={result.tail} /> : null}
      {last && finished && result.followUpLimit > 0 ? <FollowUp api={api} t={t} resultId={result.resultId} /> : null}
      {last ? <p className={styles.archive}><Link href="/records/">{t("concept.ui.archive")}</Link></p> : null}
      {last && finished ? footer : null}
      <ChapterNav chapters={chapters.map(({ id, title, at }) => ({ id, title, no: at }))} total={total} current={chapter.id} onSelect={select} serviceName={t(`${prefix}.name`)} />
    </article>
  );
}

/** 맨 위 요약. 값이 없는 줄은 그리지 않는다. */
function Summary({ t, summary }: { t: ConceptText; summary: ConceptResult["summary"] }) {
  const when = [
    ...summary.years.map((year) => t("concept.ui.whenYear", { year })),
    ...summary.months.map((month) => t("concept.ui.whenMonth", { year: month.slice(0, 4), month: Number(month.slice(5, 7)) })),
  ].join(", ");
  const rows = [
    { key: "verdict", label: t("concept.ui.summaryVerdict"), value: summary.verdict, detail: summary.detail },
    { key: "when", label: t("concept.ui.summaryWhen"), value: when, detail: "" },
    { key: "today", label: t("concept.ui.summaryToday"), value: summary.action, detail: "" },
  ].filter((row) => row.value);
  if (!rows.length) return null;
  return (
    <section className={styles.summary} aria-label={t("concept.ui.summaryTitle")} data-concept-summary>
      <dl>{rows.map((row) => (
        <div key={row.key}><dt>{row.label}</dt><dd>{row.value}{row.detail ? <small>{row.detail}</small> : null}</dd></div>
      ))}</dl>
    </section>
  );
}

/** 공유 한 줄. 판정 이름 둘(꼬리 둘, 또는 티어와 무기)만 싣는다 — 생년월일·명식은 넣지 않는다. */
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
    try {
      const next = await api.ask(resultId, sent.current.id, text);
      setView(next);
      // 안전 안내가 온 질문은 답으로 세지 않았다. 고쳐 물을 수 있게 글을 남긴다.
      if (next.message) setNotice(next.message); else setQuestion("");
    }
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
