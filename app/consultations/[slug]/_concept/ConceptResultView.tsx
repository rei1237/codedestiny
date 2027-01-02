"use client";

// 컨셉 상담 결과 화면: 첫 장이 나올 때까지 LoadingScene → 질문과 답을 담은 표지 → 완성된 장부터 한 번에 한 장 + ChapterNav.
// 둘째 장부터는 머리말이 한 줄로 줄어든다(data-concept-compact 를 concept-result.module.css 가 읽는다).
// 생성이 멈추면 무료 재시도·환불 패널을 먼저 보여 주고, 이미 완성된 장은 그 아래에서 계속 읽게 한다.
// 마지막 장 아래에 공유 한 줄 카드와 이어서 묻기를 둔다. 다시 열 때는 저장된 원본만 읽는다(결제·생성 없음).
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import type { PaidNarrativeHold } from "@/js/core/paid-narrative-retry.js";
import PaidNarrativeRetryPanel from "@/app/components/PaidNarrativeRetryPanel";
import ChapterNav, { type ChapterFontScale } from "@/app/components/ds/ChapterNav/ChapterNav";
import ErrorState from "@/app/components/ds/ErrorState/ErrorState";
import LoadingScene from "@/app/components/ds/LoadingScene/LoadingScene";
import type { RoomMaster } from "@/app/components/expert-consulting/MasterRoomScene";
import Button from "@/app/components/ds/Button/Button";
import button from "@/app/components/ds/Button/Button.module.css";
import { trackEvent } from "@/lib/analytics";
import { questionThumb } from "@/lib/catalog/question-shelf.mjs";
import { useLocale, useTPick } from "@/lib/i18n/useT";
import { splitIntoParagraphs } from "@/lib/llm-text";
import { detailTheme } from "@/app/consultations/detail-theme";
import "@/components/fortune/reader/chapter-reader-size.css";
import { ConceptApiError, type ConceptApi, type ConceptFollowUps, type ConceptProgress, type ConceptResult } from "./concept-api";
import type { ConceptText } from "./concept-text";
import shared from "./concept.module.css";
import styles from "./concept-result.module.css";
import { FengShuiInsight } from "./FengShuiInsight";
import { NatalTerms } from "./NatalTerms";
import home from "./feng-shui.module.css";
import { fengShuiIllustration } from "./FengShuiArt";

/* 상담실 그림이 있는 마스터만 그림을 싣는다. 그림이 없는 마스터(연이)는 진행 표시만 보인다. */
const ROOMS: Record<string, RoomMaster> = { hanbi: "hanbi", neo: "neo", yun: "yun", musung: "musung" };

const WIDE_SIZES = "(min-width: 592px) 528px, 100vw";
/** 상품의 가로 그림. 그림이 없는 상품은 아무것도 그리지 않는다. */
function WideArt({ id }: { id: string }) {
  const art = questionThumb(id);
  if (!art) return null;
  return (
    <picture>
      <source type="image/avif" srcSet={art.avif} sizes={WIDE_SIZES} />
      <img src={art.src} srcSet={art.webp} sizes={WIDE_SIZES} width={art.width} height={art.height} alt="" decoding="async" />
    </picture>
  );
}

/* 글자 크기는 다른 상담의 챕터 리더(ChapterReaderDock)와 같은 기기 저장값을 쓴다. 한 번 고르면 어디서나 이어진다. */
const SIZE_KEY = "cd.readerFontSize.v1";
const SIZES = ["md", "lg", "xl"] as const;
function useReaderSize() {
  const [scale, setScale] = useState<ChapterFontScale>(1);
  useEffect(() => {
    try { setScale((Math.max(0, SIZES.indexOf(window.localStorage.getItem(SIZE_KEY) as (typeof SIZES)[number])) + 1) as ChapterFontScale); } catch { /* 저장소가 막히면 보통 크기 */ }
  }, []);
  const change = useCallback((next: ChapterFontScale) => {
    setScale(next);
    try { window.localStorage.setItem(SIZE_KEY, SIZES[next - 1]); } catch { /* 이번 화면에만 적용 */ }
  }, []);
  return { scale, change, size: scale === 1 ? undefined : SIZES[scale - 1] };
}

/** 긴 글. 저장된 원문은 그대로 두고, 한 덩어리로 온 글만 화면에서 두세 문장씩 나눈다. */
function Prose({ text, lead = false, figure, insight }: { text: string; lead?: boolean; figure?: ReactNode; insight?: ReactNode }) {
  const paragraphs = splitIntoParagraphs(text);
  const insertAfter = Math.ceil(paragraphs.length / 2) - 1;
  return (
    <div className={styles.prose} data-reading-prose>
      {paragraphs.map((line, at) => {
        const first = lead && at === 0 ? /^.+?[.!?](?=\s)/.exec(line)?.[0] : "";
        return (
          <Fragment key={at}>
            <p>{first ? <><strong>{first}</strong>{line.slice(first.length)}</> : line}</p>
            {at === 1 && insertAfter > 2 ? insight : null}
            {at === insertAfter ? figure : null}
          </Fragment>
        );
      })}
    </div>
  );
}

/** 결과 화면 머리말. 상품 그림과 질문을 표지로 보여 준다. 그림이 없는 상품은 글만 둔다. */
export function ConceptResultHead({ t, product }: { t: ConceptText; product: { id: string; nameKey: string; questionKey: string } }) {
  return (
    <header data-moon-reader="concept-head" data-moon-theme={detailTheme(product.id)} className={product.id === "feng-shui" ? [styles.head, home.book].join(" ") : styles.head}>
      {product.id === "feng-shui" ? <picture><img src="/images/feng-shui/cover.webp" width={1080} height={720} alt="" decoding="async" /></picture> : <WideArt id={product.id} />}
      <div className={styles.headText} data-moon-cover>
        <span className="moon-ornament" aria-hidden="true" />
        <h1 className={styles.name}>{t(product.nameKey)}</h1>
        <p className={styles.question}>{t(product.questionKey)}</p>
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
  /** 있으면 공유 카드에 이 상품의 그림을 함께 싣는다. */
  productId?: string;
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

export default function ConceptResultView({ api, t, prefix, master, productId = "", start, initial = null, onResultId, featureKey, footer }: ConceptResultViewProps) {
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
    return (
      <div data-concept-compact={ROOMS[master] ? "" : undefined}>
        <LoadingScene master={ROOMS[master]} title={t(`${prefix}.loading`)} completed={phase.completed} total={phase.total} archiveHref="/records/" />
      </div>
    );
  }
  if (phase.kind === "error") {
    return phase.gone
      ? <ErrorState title={t("concept.ui.goneTitle")} description={t("concept.ui.goneDescription")} />
      : <ErrorState kind="generation" title={t("concept.ui.errorTitle")} description={t("concept.ui.errorDescription")} retryLabel={t("concept.ui.retry")}
          onRetry={again} />;
  }
  const writing = phase.kind === "done" ? null : phase;
  const result = phase.kind === "done" ? phase.result : phase.partial;
  const status = writing && result ? (
    <div className={styles.writing} data-concept-progress data-live={phase.kind === "loading" ? "" : undefined}>
      <p role="status">{t("concept.ui.progressLine", { completed: writing.completed, total: writing.total })}</p>
      {phase.kind === "loading" ? <p>{t("concept.ui.partialNote")}</p> : null}
    </div>
  ) : null;
  return (
    <>
      {phase.kind === "hold" ? (
        <PaidNarrativeRetryPanel hold={phase.hold} onResume={(body) => { resultIdRef.current = body.resumeResultId; again(); }} className={styles.hold}
          primaryClassName={`${button.btn} ${button.primary}`} secondaryClassName={`${button.btn} ${button.secondary}`} />
      ) : null}
      {result ? <ConceptChapters api={api} t={t} prefix={prefix} productId={productId} result={result} finished={!writing} waiting={phase.kind === "loading"} status={status} footer={footer} /> : null}
    </>
  );
}

type ChaptersProps = { api: ConceptApi; t: ConceptText; prefix: string; productId: string; result: ConceptResult; finished: boolean; waiting: boolean; status: ReactNode; footer?: ReactNode };
function ConceptChapters({ api, t, prefix, productId, result, finished, waiting, status, footer }: ChaptersProps) {
  const pick = useTPick("ds", "ko");
  const ko = useLocale() === "ko";
  const { scale, change, size } = useReaderSize();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const total = result.chapters.length;
  // 아직 쓰지 못한 장은 목록에 넣지 않되, 몇 번째 장인지는 전체에서 센다.
  const chapters = result.chapters.map((chapter, at) => ({ ...chapter, at: at + 1, title: t(chapter.titleKey) || chapter.id })).filter((chapter) => chapter.body);
  const [current, setCurrent] = useState(chapters[0]?.id || "");
  const index = Math.max(0, chapters.findIndex((chapter) => chapter.id === current));
  const chapter = chapters[index];
  const last = index === chapters.length - 1;
  const next = chapters[index + 1];
  const select = useCallback((id: string) => { setCurrent(id); window.scrollTo({ top: 0 }); }, []);
  // 본문 끝의 버튼은 장이 바뀌면 사라지므로, 초점을 새 장 제목으로 옮긴다.
  const goNext = (id: string) => { select(id); requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true })); };
  if (!chapter) return null;
  const art = productId === "feng-shui" ? fengShuiIllustration(chapter.id, t) : null;
  // 설명이 이름 하나뿐이면(숨은 꼬리) 무엇의 이름인지 알 수 있게 공유 문장으로 풀어 쓴다.
  const detail = result.tail && result.summary.detail === result.tail.sub ? t(`${prefix}.share`, result.tail) : result.summary.detail;
  return (
    <article className={styles.result} data-concept-result data-concept-compact={index > 0 ? "" : undefined} data-cd-reader-size={size} data-moon-reader="concept" data-moon-theme={detailTheme(productId)} data-moon-page>
      {index === 0 ? <Summary t={t} summary={{ ...result.summary, detail }} /> : null}
      {index === 0 && ko && result.natal ? <NatalTerms natal={result.natal} /> : null}
      {status}
      <section key={chapter.id} className={art ? [styles.chapter, home.page].join(" ") : styles.chapter}>
        <header className={styles.chapterHead}>
          <span className="moon-ornament" aria-hidden="true" />
          {art ? <div className={home.folio}><span>{String(chapter.at).padStart(2, "0")}</span> / {total}</div> : <div className={styles.place}>
            <div className={styles.steps} aria-hidden="true">
              {result.chapters.map((item, at) => <span key={item.id} data-read={at < chapter.at ? "" : undefined} data-empty={item.body ? undefined : ""} />)}
            </div>
            <p className={styles.count}>{chapter.at} / {total}</p>
          </div>}
          <h2 ref={titleRef} tabIndex={-1} className={styles.chapterTitle}>{chapter.title}</h2>
          {art?.byline}
        </header>
        <Prose text={chapter.body} lead figure={art?.figure}
          insight={art ? <FengShuiInsight id={chapter.id} facts={result.homeFacts} /> : null} />
        {next ? (
          <Button size="lg" block className={styles.next} onClick={() => goNext(next.id)}>
            <span><small>{pick("ds.chapterNav.next", "다음 장")}</small>{next.title}</span>
          </Button>
        ) : null}
        {last && waiting ? <p className={styles.pending}>{t("concept.ui.nextPending")}</p> : null}
      </section>
      {last && finished && result.tail ? <ShareCard t={t} prefix={prefix} productId={productId} tail={result.tail} /> : null}
      {last && finished && result.followUpLimit > 0 ? <FollowUp api={api} t={t} resultId={result.resultId} /> : null}
      {last ? (
        <div className={styles.after}>
          <p className={styles.archive}><Link href="/records/">{t("concept.ui.archive")}</Link></p>
          {finished ? footer : null}
        </div>
      ) : null}
      <ChapterNav chapters={chapters.map(({ id, title, at }) => ({ id, title, no: at }))} total={total} current={chapter.id} onSelect={select} serviceName={t(`${prefix}.name`)}
        fontScale={scale} onFontScale={change} />
    </article>
  );
}

/** 표지의 답. 한마디 결론을 가장 크게, 중요한 시기와 오늘 할 일을 그 아래 둔다. 값이 없는 줄은 그리지 않는다. */
function Summary({ t, summary }: { t: ConceptText; summary: ConceptResult["summary"] }) {
  const when = [
    ...summary.years.map((year) => t("concept.ui.whenYear", { year })),
    ...summary.months.map((month) => t("concept.ui.whenMonth", { year: month.slice(0, 4), month: Number(month.slice(5, 7)) })),
  ];
  if (!summary.verdict && !when.length && !summary.action) return null;
  return (
    <section className={styles.summary} aria-label={t("concept.ui.summaryTitle")} data-concept-summary>
      {summary.verdict ? (
        <dl className={styles.verdict}>
          <dt>{t("concept.ui.summaryVerdict")}</dt>
          <dd><strong>{summary.verdict}</strong>{summary.detail ? <span>{summary.detail}</span> : null}</dd>
        </dl>
      ) : null}
      {when.length || summary.action ? (
        <dl className={styles.facts}>
          {when.length ? <div><dt>{t("concept.ui.summaryWhen")}</dt><dd>{when.map((label, at) => <Fragment key={label}>{at ? ", " : ""}<b>{label}</b></Fragment>)}</dd></div> : null}
          {summary.action ? <div><dt>{t("concept.ui.summaryToday")}</dt><dd>{summary.action}</dd></div> : null}
        </dl>
      ) : null}
    </section>
  );
}

/** 공유 한 줄. 판정 이름 둘(꼬리 둘, 또는 티어와 무기)만 싣는다 — 생년월일·명식은 넣지 않는다. */
function ShareCard({ t, prefix, productId, tail }: { t: ConceptText; prefix: string; productId: string; tail: { main: string; sub: string } }) {
  const [copied, setCopied] = useState(false);
  const solo = !tail.sub || tail.sub === "없음";
  const line = solo ? t(`${prefix}.shareSolo`, { main: tail.main }) : t(`${prefix}.share`, tail);
  const copy = async () => {
    try { await navigator.clipboard.writeText(line); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <section className={styles.share} aria-label={t("concept.ui.shareTitle")} data-concept-share>
      <WideArt id={productId} />
      <div className={styles.shareBody}>
        <p className={styles.shareLine}>{line}</p>
        <Button tier="secondary" onClick={() => { void copy(); }}>{copied ? t("concept.ui.shareCopied") : t("concept.ui.shareCopy")}</Button>
        <span className={shared.srOnly} role="status">{copied ? t("concept.ui.shareCopied") : ""}</span>
      </div>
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
      <div className={styles.followHead}>
        <h3>{t("concept.ui.followTitle")}</h3>
        <p>{t("concept.ui.followLeft", { count: left })}</p>
      </div>
      {view.exchanges.map((turn) => (
        <div key={turn.id} className={styles.turn}>
          <p className={styles.asked}><span className={shared.srOnly}>{t("concept.ui.followAsked")} </span>{turn.question}</p>
          <Prose text={turn.answer} />
        </div>
      ))}
      {view.pending ? <p className={styles.pending} role="status">{t("concept.ui.followPending")}</p> : null}
      {left > 0 ? (
        <form className={styles.form} onSubmit={(event) => { event.preventDefault(); void send(); }}>
          <label className={shared.label} htmlFor="concept-followup">{t("concept.ui.followLabel")}</label>
          <textarea id="concept-followup" className={shared.textarea} rows={3} maxLength={1200} value={question} onChange={(event) => setQuestion(event.target.value)} />
          {notice ? <p className={shared.alert} role="alert">{notice}</p> : null}
          <Button type="submit" size="lg" loading={busy}>{t("concept.ui.followSend")}</Button>
        </form>
      ) : null}
    </section>
  );
}
