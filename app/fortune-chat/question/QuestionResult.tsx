"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import BlockChartHints from "@/app/yeongnyangi/_components/BlockChartHints";
import ReadingCharts from "@/app/yeongnyangi/_components/ReadingCharts";
import { chapterEvidence } from "@/app/yeongnyangi/_lib/chapter-evidence";
import { CHAT_ONE_QUESTION_PATH as HOME } from "@/lib/fortune/chat-products";
import type { ChapterBody } from "@/worker/yeongnyangi/fortune/book-contracts";
import { ConsultationApiError, consultationApi, type ChatConsultation } from "../consultation-api";
import { PersonaAvatar } from "../PersonaAvatar";
import QuestionCharts from "./QuestionCharts";
import { Art } from "./QuestionIntro";
import { DOMAINS, orderForReading, resultStatus } from "./question-order";
import MoonReadingSize from "@/app/components/MoonReadingSize";
import styles from "./question.module.css";

const CARE_NOTE = "혼자 버겁게 느껴질 때는 주변 사람이나 전문가의 도움도 함께 받아 주세요.";
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean);

function ChapterText({ chapter, row }: { chapter: ChapterBody; row: ChatConsultation }) {
  return <>
    {chapter.blocks?.length
      ? chapter.blocks.map((block, index) => (
        <div key={index}>
          {block.title && <h3>{block.title}</h3>}
          <BlockChartHints block={block} charts={row.charts} locale={row.locale} />
          {block.paragraphs.map((text, at) => <p key={at}>{text}</p>)}
        </div>
      ))
      : chapter.analysis.map((text, index) => <p key={index}>{text}</p>)}
    {chapter.example && <div><h3>예를 들면</h3><p>{chapter.example}</p></div>}
    {chapter.advice && <div className={styles.today} data-moon-note><h3>이렇게 해 보세요</h3><p>{chapter.advice}</p></div>}
  </>;
}

/** 장마다 저장된 근거와 정리를 본문 앞에, 연이의 한마디를 본문 뒤에 둔다. 저장되지 않은 것은 그리지 않는다. */
function Chapter({ chapter, specId, row, last }: { chapter: ChapterBody; specId: string; row: ChatConsultation; last: boolean }) {
  const chips = chapterEvidence(row.charts, specId, undefined, { perDomain: 3 });
  return <>
    {chapter.summary && <p className={styles.summaryLine}>{chapter.summary}</p>}
    {chips.length > 0 && (
      <dl className={styles.evidence} aria-label={row.tarotSpread ? "이 장에서 본 카드" : "이 장의 명식 근거"}>
        {chips.map((chip) => <div key={chip.label}><dt>{chip.label}</dt><dd lang={chip.domain === "saju" ? "zh-Hant" : undefined}>{chip.value}</dd></div>)}
      </dl>
    )}
    {Boolean(chapter.highlights?.length) && (
      <div className={styles.points}>
        <h3>핵심 정리</h3>
        <ul>{chapter.highlights.map((item) => <li key={item}>{item}</li>)}</ul>
      </div>
    )}
    <ChapterText chapter={chapter} row={row} />
    {chapter.persona && (
      <figure className={styles.saying}>
        {last && <PersonaAvatar persona="yeoni" mood="cheer" decorative />}
        <div><figcaption>연이의 한마디</figcaption><blockquote>{chapter.persona}</blockquote></div>
      </figure>
    )}
  </>;
}

const PLACE_KEY = "yeoni:reading-position:";
/** 읽는 장을 따라가고, 다음에 열었을 때 이어 읽을 자리를 이 기기에 남긴다. */
function useReadingPlace(id: string, places: string) {
  const [current, setCurrent] = useState("");
  const [saved, setSaved] = useState("");
  useEffect(() => { try { setSaved(window.localStorage.getItem(PLACE_KEY + id) || ""); } catch { /* 저장소가 막혀 있으면 첫 장부터 읽는다 */ } }, [id]);
  useEffect(() => {
    if (!places || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver((entries) => {
      const place = entries.find((entry) => entry.isIntersecting)?.target.id;
      if (!place) return;
      setCurrent(place);
      try { window.localStorage.setItem(PLACE_KEY + id, place); } catch { /* 위치만 못 남긴다 */ }
    }, { rootMargin: "-10% 0px -65% 0px" });
    places.split(" ").forEach((place) => { const chapter = document.getElementById(place); if (chapter) observer.observe(chapter); });
    return () => observer.disconnect();
  }, [id, places]);
  return { current, saved };
}

/** 이어 묻기. 답이 저장될 때까지 같은 번호로만 다시 보내므로 횟수가 두 번 줄지 않는다. */
function FollowUps({ row, onRow }: { row: ChatConsultation; onRow: (row: ChatConsultation) => void }) {
  const talk = row.conversation;
  const [text, setText] = useState(talk?.draft?.question || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const intent = useRef<{ id: string; question: string } | null>(null);
  const lock = useRef(false);
  const pending = talk?.pending;
  const early = Boolean(pending && pending.retryAt > Date.now());

  // 서버가 답을 쓰는 중이면 다시 보내지 않고 읽기만 한다.
  useEffect(() => {
    if (!early || busy) return undefined;
    let alive = true;
    const timer = window.setTimeout(() => { consultationApi.read(row.id).then((next) => {
      if (!alive) return;
      const back = !next.conversation?.pending && next.conversation?.draft;
      if (back) { setText(back.question); setError("답을 받지 못했어요. 횟수는 줄지 않았으니 다시 물어봐 주세요."); }
      onRow(next);
    }).catch(() => undefined); }, 5000);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [early, busy, row, onRow]);

  if (!talk?.ready || !talk.limit) return null;

  const work = async (run: () => Promise<ChatConsultation>, fallback: string) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const next = await run();
      intent.current = null; setText(next.conversation?.draft?.question || "");
      onRow(next);
    } catch (cause) {
      const failure = cause instanceof ConsultationApiError ? cause : null;
      setError(failure?.message || fallback);
      if (failure?.code === "TOSS_CRISIS_SUPPORT" || failure?.code === "TOSS_HARMFUL_REQUEST") intent.current = null;
      else await consultationApi.read(row.id).then((next) => {
        const sent = intent.current;
        if (sent && next.conversation?.exchanges.some((item) => item.id === sent.id)) { setText(""); setError(""); }
        if (!next.conversation?.pending) intent.current = null;
        onRow(next);
      }).catch(() => undefined);
    } finally { lock.current = false; setBusy(false); }
  };
  const ask = (question: string, fresh = false) => {
    const body = question.trim();
    if (!pending && body.length < 2) { setError("궁금한 것을 한 문장으로 적어 주세요."); return; }
    intent.current ??= pending ? { id: pending.id, question: pending.question } : { id: (!fresh && talk.draft?.id) || crypto.randomUUID(), question: body };
    const { id, question: sending } = intent.current;
    void work(() => (early ? consultationApi.read(row.id) : consultationApi.ask(row.id, id, sending)), "답을 받지 못했어요. 같은 질문은 횟수가 다시 줄지 않으니 한 번 더 눌러 주세요.");
  };
  const open = !talk.closed && talk.remaining > 0;
  const suggestions = open && !talk.continuation && !pending ? (talk.suggestions || []).filter((item) => !talk.exchanges.some((done) => done.question === item)) : [];
  return (
    <section className={styles.follow} aria-labelledby="yeoni-follow">
      <h2 id="yeoni-follow">이어 묻기</h2>
      <p className={styles.quiet}>{open ? `${talk.remaining}번 더 물어볼 수 있어요. 답을 읽고 더 궁금한 것을 적어 주세요.` : "이어 묻기를 모두 썼어요."}</p>
      {talk.exchanges.length > 0 && <ol className={styles.exchanges}>{talk.exchanges.map((item) => <li key={item.id}><h3>{item.question}</h3><div className={styles.reply}><PersonaAvatar persona="yeoni" mood="read" size="sm" decorative /><div>{paragraphs(item.text).map((part, index) => <p key={index}>{part}</p>)}</div></div></li>)}</ol>}
      {pending && (
        <div className={styles.notice} role="status">
          <p>“{pending.question}”</p>
          <p>{early || busy ? "연이가 이 질문의 답을 쓰고 있어요." : "답이 늦어지고 있어요. 다시 받아도 횟수는 더 줄지 않아요."}</p>
          {!early && <button type="button" className={styles.secondary} disabled={busy} onClick={() => ask(pending.question)}>답 다시 받기</button>}
        </div>
      )}
      {talk.continuation && !pending && (
        <div className={styles.notice}>
          <p>여기까지의 이야기가 길어졌어요. 새 대화로 옮겨도 지금까지의 답과 남은 횟수는 그대로예요.</p>
          <button type="button" className={styles.secondary} disabled={busy} onClick={() => void work(() => consultationApi.continueAsk(row.id, talk.continuation!.id), "새 대화를 열지 못했어요. 잠시 후 다시 눌러 주세요.")}>새 대화로 이어 가기</button>
        </div>
      )}
      {suggestions.length > 0 && <div className={styles.examples}><p id="yeoni-follow-ideas">이런 것도 물어볼 수 있어요</p><ul aria-labelledby="yeoni-follow-ideas">{suggestions.map((item) => <li key={item}><button type="button" disabled={busy} onClick={() => { intent.current = null; ask(item, true); }}>{item}</button></li>)}</ul></div>}
      {open && !talk.continuation && !pending && (
        <form className={styles.field} onSubmit={(event: FormEvent) => { event.preventDefault(); ask(text); }}>
          <label htmlFor="yeoni-follow-text">더 묻고 싶은 것</label>
          <textarea id="yeoni-follow-text" rows={3} maxLength={1200} value={text} disabled={busy} aria-describedby={error ? "yeoni-follow-error" : undefined} onChange={(event) => { setText(event.target.value); if (!lock.current) intent.current = null; }} />
          <button type="submit" className={styles.primary} disabled={busy} aria-busy={busy || undefined}>{busy ? "연이가 답을 쓰고 있어요" : "물어보기"}</button>
        </form>
      )}
      <div role="alert">{error && <p id="yeoni-follow-error" className={styles.error}>{error}</p>}</div>
    </section>
  );
}

function Cells({ total, written, halted }: { total: number; written: number; halted: boolean }) {
  return <span className={styles.cells} aria-hidden="true">{Array.from({ length: total }, (_, index) => <i key={index} data-state={index < written ? "done" : index === written && !halted ? "now" : undefined} />)}</span>;
}

export type QuestionResultProps = { row: ChatConsultation; busy?: boolean; notice?: string; onRow?: (row: ChatConsultation) => void; onNew?: () => void; onRetry?: () => void };

const HEADINGS: Record<string, string> = { paused: "답 쓰기가 잠깐 멈췄어요", held: "답이 늦어지고 있어요", stopped: "답 쓰기를 멈췄어요", refunding: "환불을 진행하고 있어요", refunded: "환불이 끝났어요" };

/** 기다림과 결과. 보관함도 이 화면을 연다. */
export default function QuestionResult({ row, busy = false, notice = "", onRow, onNew, onRetry }: QuestionResultProps) {
  const status = resultStatus(row);
  const total = row.manifest.length;
  const written = Math.min(row.chapters.length, total);
  const reading = useMemo(() => orderForReading(row.manifest, row.chapters), [row.manifest, row.chapters]);
  const core = row.chapters.flatMap((chapter) => chapter.questionAnswers || [])[0];
  const question = row.consultation?.question || "";
  // 첫 장 제목은 "질문 · 제목"으로 저장된다. 질문은 표지에 이미 있으니 뒤의 제목만 보여 준다.
  const asked = `${question.trim().replace(/\s+/g, " ")} · `;
  const titleOf = (index: number) => {
    const title = row.chapters[index]?.title || row.manifest[index]?.title || "";
    return question && title.startsWith(asked) ? title.slice(asked.length) : title;
  };
  const writing = !["done", "refunded", "refunding", "stopped"].includes(status.kind);
  const halted = status.kind === "paused" || status.kind === "held";
  const heading = HEADINGS[status.kind] || "연이가 답을 쓰고 있어요";
  const asking = status.kind === "done" && Boolean(onRow) && row.conversation?.closed === false && row.conversation.remaining > 0;
  const { current, saved } = useReadingPlace(row.id, reading.map(({ spec }) => `chapter-${spec.id}`).join(" "));
  const at = Math.max(0, reading.findIndex(({ spec }) => `chapter-${spec.id}` === current));
  const kept = reading.findIndex(({ spec }) => `chapter-${spec.id}` === saved);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); top.current?.focus({ preventScroll: true }); }, [row.id]);

  const state = <>
    {status.message && <p className={styles.notice}>{status.message}</p>}
    {status.kind === "paused" && <button type="button" className={styles.primary} disabled={busy} onClick={onRetry}>{busy ? "다시 쓰고 있어요" : "이어서 쓰기"}</button>}
    {status.kind === "stopped" && <Link className={styles.secondary} href="/contact-us/" prefetch={false}>문의하기</Link>}
    {notice && <p className={styles.notice}>{notice}</p>}
  </>;
  const next = asking ? styles.secondary : styles.primary; // 이어 물을 수 있으면 "물어보기"가 화면의 큰 버튼이다
  const ends = (
    <nav className={styles.ends} aria-label="다음에 할 일">
      {onNew ? <button type="button" className={next} onClick={onNew}>다른 질문 하기</button> : <a className={next} href={HOME}>다른 질문 하기</a>}
      <Link className={styles.secondary} href="/records/" prefetch={false}>보관함</Link>
    </nav>
  );

  if (!written) {
    return (
      <div className={styles.waiting} ref={top} tabIndex={-1}>
        {writing && <Art name="wait-letter" widths={[360, 720]} width={720} height={720} sizes="(min-width: 600px) 340px, 240px" alt="등불 아래에서 붓으로 답장을 쓰는 꽃돼지 연이" className={styles.waitArt} />}
        <h1>{heading}</h1>
        {question && <blockquote>{question}</blockquote>}
        <div role="status" aria-live="polite">
          {writing && <p className={styles.progress}>{total}장 중 {halted ? "0장을 썼어요" : "첫 장을 쓰고 있어요"}</p>}
          {writing && <Cells total={total} written={written} halted={halted} />}
          {state}
        </div>
        {writing && <>
          <ol className={styles.chapterList}>{row.manifest.map((spec, index) => <li key={spec.id} data-state={index ? undefined : "now"}><span>{titleOf(index)}</span><small>{index ? "기다려요" : halted ? "멈췄어요" : "쓰는 중"}</small></li>)}</ol>
          <p className={styles.quiet}>{halted ? "이 상담은 보관함에 그대로 있어요." : "화면을 닫아도 계속 써 둘게요. 보관함에서 볼 수 있어요."}</p>
        </>}
        {!writing && ends}
      </div>
    );
  }

  const facts = core ? ([["이렇게 본 까닭", core.reason], ["시기와 조심할 점", core.timing]] as const) : [];
  const bought = row.createdAt ? new Date(row.createdAt).toLocaleDateString("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" }) : "";
  const system = DOMAINS.find((item) => item.id === row.product.domain)?.name;
  const resume = kept > 0 ? (writing ? "읽던 장부터 이어 읽기" : `${kept + 1}장부터 이어 읽기`) : "첫 장부터 읽기";
  return (
    <article className={styles.result} data-moon-theme="paper" data-moon-reader="letter" data-moon-page>
      <header className={styles.cover}>
        <Art name="result-letter" widths={[720, 1280]} width={1280} height={853} sizes="(min-width: 760px) 760px, 100vw" className={styles.resultArt} />
        <div ref={top} tabIndex={-1} data-moon-cover>
          <span className="moon-ornament" aria-hidden="true" />
          <p className={styles.eyebrow}>{[system && `${system} 상담`, bought].filter(Boolean).join(" · ") || "내 질문"}</p>
          <h1>{question}</h1>
          <a className={styles.start} href={`#chapter-${reading[Math.max(0, kept)].spec.id}`}>{resume}</a>
        </div>
        <div data-moon-tools data-pdf-skip="true"><MoonReadingSize /></div>
      </header>
      <div role="status" aria-live="polite">
        {writing && <div className={styles.strip}><strong>{total}장 중 {written}장을 썼어요</strong><Cells total={total} written={written} halted={halted} /><span>{halted ? "다 쓴 장은 지금 읽을 수 있어요. 보관함에도 그대로 있어요." : "다 쓴 장부터 읽을 수 있어요. 화면을 닫아도 계속 써서 보관함에 넣어 둘게요."}</span></div>}
        {state}
      </div>

      {core && (
        <section className={styles.answer} aria-labelledby="yeoni-answer">
          <div className={styles.speaker}><PersonaAvatar persona="yeoni" mood="read" decorative /><h2 id="yeoni-answer">연이의 답</h2></div>
          <p className={styles.answerText}>{core.answer}</p>
          <dl>
            {facts.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            {core.action && <div className={styles.today} data-moon-note><dt>오늘 할 일 하나</dt><dd>{core.action}</dd></div>}
          </dl>
          {core.mode === "care" && <p className={styles.quiet}>{CARE_NOTE}</p>}
        </section>
      )}

      {core && <QuestionCharts row={row} />}

      <div className={styles.book}>
        {reading.length > 1 && (
          <nav className={styles.toc} aria-label="차례">
            <details>
              <summary><span>차례{!writing && ` ${at + 1} / ${reading.length}`}</span><strong>{titleOf(reading[at].index)}</strong></summary>
              <ol>{reading.map(({ spec, index }, order) => <li key={spec.id}><a href={`#chapter-${spec.id}`} aria-current={order === at ? "location" : undefined} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}>{titleOf(index)}</a></li>)}</ol>
            </details>
            {!writing && <i aria-hidden="true" style={{ transform: `scaleX(${(at + 1) / reading.length})` }} />}
          </nav>
        )}
        {reading.map(({ chapter, spec, index }, order) => (
          <section key={spec.id} id={`chapter-${spec.id}`} className={styles.chapter}>
            {!writing && <p className={styles.eyebrow}>{order + 1}장</p>}
            <h2 data-moon-title>{titleOf(index)}</h2>
            <Chapter chapter={chapter} specId={spec.id} row={row} last={!writing && order === reading.length - 1} />
          </section>
        ))}
      </div>

      {Boolean(row.charts?.length) && (
        <details className={styles.charts}>
          <summary>{row.tarotSpread ? "펼친 카드" : "명식 자료"}</summary>
          <ReadingCharts charts={row.charts!} available={new Set(row.manifest.slice(0, written).map((spec) => spec.id))} titles={Object.fromEntries(row.manifest.map((spec, index) => [spec.id, titleOf(index)]))} locale={row.locale} voice="honorific" />
        </details>
      )}
      {status.kind === "done" && onRow && <FollowUps row={row} onRow={onRow} />}
      {!writing && ends}
    </article>
  );
}
