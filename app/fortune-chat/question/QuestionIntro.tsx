"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { getYeoniQuestionProduct } from "@/worker/yeongnyangi/payments/catalog";
import { ONE_QUESTION_PLANS, ONE_QUESTION_PLAN_IDS, type OneQuestionPlan } from "@/worker/yeongnyangi/fortune/ask/one-question";
import type { ChatDomain } from "../consultation-api";
import { TOPICS, checkQuestion, type TopicId } from "./question-order";
import { questionLead, questionTitle } from "./intro-copy.mjs";
import styles from "./question.module.css";

const ART = "/images/fortune-chat/question/";
const sources = (name: string, widths: readonly number[], type: "avif" | "webp") => widths.map((width) => `${ART}${name}-${width}.${type} ${width}w`).join(", ");

/** 이 화면의 그림. 글과 겹치지 않는 장식은 alt 를 비운다. */
export function Art({ name, widths, width, height, sizes, alt = "", className }: { name: string; widths: readonly number[]; width: number; height: number; sizes: string; alt?: string; className?: string }) {
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={sources(name, widths, "avif")} sizes={sizes} />
      <img src={`${ART}${name}-${widths[widths.length - 1]}.webp`} srcSet={sources(name, widths, "webp")} sizes={sizes} width={width} height={height} alt={alt} loading="lazy" decoding="async" />
    </picture>
  );
}

export function TopBar({ onBack }: { onBack?: () => void }) {
  return (
    <header className={styles.top}>
      {onBack ? <button type="button" onClick={onBack}>이전</button> : <a href="/ggulggul/">홈</a>}
      <strong>꿀꿀 운세</strong>
      <Link href="/records/" prefetch={false}>보관함</Link>
    </header>
  );
}

// 장마다 다루는 이야기를 쉬운 말로 줄인 이름. 앞에서부터 등급의 장 수만큼 쓴다.
const ANSWER_STORY = "질문의 답과 오늘 할 일";
const CHAPTER_STORIES = ["타고난 성향", "이 고민이 걸리는 까닭", ANSWER_STORY, "기회와 조심할 때", "앞으로의 순서"];
/** 앞 등급과 겹치는 장은 되풀이하지 않고 더해지는 이야기만 말한다. */
export function planStories(plan: OneQuestionPlan): string {
  const before = ONE_QUESTION_PLAN_IDS[ONE_QUESTION_PLAN_IDS.indexOf(plan) - 1];
  const added = CHAPTER_STORIES.slice(before ? ONE_QUESTION_PLANS[before].chapters : 0, ONE_QUESTION_PLANS[plan].chapters).join(", ");
  return before ? `${ONE_QUESTION_PLANS[before].name}에 더해 ${added}` : added;
}
/** 결과에서 읽는 순서대로. 답이 맨 앞이다. */
export const planChapters = (plan: OneQuestionPlan) => [ANSWER_STORY, ...CHAPTER_STORIES.slice(0, ONE_QUESTION_PLANS[plan].chapters).filter((story) => story !== ANSWER_STORY)];
export const planSize = (plan: OneQuestionPlan) => `${ONE_QUESTION_PLANS[plan].chapters}장 · ${ONE_QUESTION_PLANS[plan].followups ? `이어 묻기 ${ONE_QUESTION_PLANS[plan].followups}번` : "이어 묻기 없음"}`;
/** 가격은 등록소에서만 읽는다. */
export const planPrice = (domain: ChatDomain, plan: OneQuestionPlan) => `${(getYeoniQuestionProduct(domain, plan)?.priceKRW ?? 0).toLocaleString("ko-KR")}원`;

const FAQ = [
  ["태어난 시간을 몰라도 되나요?", "사주는 시간을 몰라도 볼 수 있어요. 자미두수와 점성술, 숙요점은 태어난 시간이 필요해서 결제 전에 먼저 여쭤봐요. 타로는 생일 없이 카드만 뽑아요."],
  ["답은 언제 받나요?", "결제하면 바로 쓰기 시작하고, 다 쓴 장부터 읽을 수 있어요. 화면을 닫아도 계속 써서 보관함에 넣어 둘게요."],
  ["나중에 다시 볼 수 있나요?", "꿀꿀 운세 보관함에서 언제든 다시 열 수 있어요. 다시 볼 때는 결제하지 않아요."],
] as const;

export const QUESTION_FIELD = "yeoni-question";
const PAUSE_MS = 800;

type IntroProps = { question?: string; closed?: boolean; focus?: "title" | "question"; onChange?: (patch: { question: string; topic?: TopicId | null }) => void; onNext?: () => void };
/** 첫 화면이 곧 질문을 적는 화면이다. 주제는 묻지 않고, 떠오르지 않을 때 고를 예시만 둔다. */
export default function QuestionIntro({ question = "", closed = false, focus, onChange, onNext }: IntroProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [theme, setTheme] = useState<TopicId | null>(null);
  const [tried, setTried] = useState(false);
  // 적는 중에는 고쳐 달라고 하지 않는다. 손을 멈춘 뒤에만 다듬기를 권한다.
  const [settled, setSettled] = useState("");
  const check = useMemo(() => checkQuestion({ question, topic: "self", period: "앞으로 1년", options: "", constraints: "" }), [question]);
  const empty = !question.trim();
  const examples = TOPICS.find((topic) => topic.id === theme)?.examples || [];

  useEffect(() => {
    if (focus === "title") { window.scrollTo({ top: 0, behavior: "instant" }); title.current?.focus({ preventScroll: true }); }
    if (focus === "question") field.current?.focus();
  }, [focus]);
  useEffect(() => { const timer = window.setTimeout(() => setSettled(question), PAUSE_MS); return () => window.clearTimeout(timer); }, [question]);

  /** 고른 문장은 칸에 채우고, 사라지는 목록 대신 다음 버튼에 초점을 둔다. */
  const choose = (text: string, topic?: TopicId) => {
    onChange?.(topic ? { question: text, topic } : { question: text });
    field.current?.scrollIntoView?.({ block: "center" });
    next.current?.focus({ preventScroll: true });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (empty) field.current?.focus(); else if (!check.safety) onNext?.();
  };
  return (
    <div className={`${styles.page} moon-paper-field`} data-yeoni-letter="" data-moon-theme="paper">
      <link rel="stylesheet" href="/styles/service-intro-fonts.css" />
      <TopBar />
      <main>
        <section className={styles.hero} aria-labelledby="yeoni-question-title">
          <picture className={styles.heroArt}>
            <source media="(min-width: 600px)" type="image/avif" srcSet={sources("hero-wide", [960, 1536], "avif")} sizes="100vw" />
            <source media="(min-width: 600px)" type="image/webp" srcSet={sources("hero-wide", [960, 1536], "webp")} sizes="100vw" />
            <source type="image/avif" srcSet={sources("hero-mobile", [480, 828], "avif")} sizes="100vw" />
            <img src={`${ART}hero-mobile-828.webp`} srcSet={sources("hero-mobile", [480, 828], "webp")} sizes="100vw" width={828} height={1035} fetchPriority="high" alt="둥근 창가에서 찻잔을 앞에 두고 맞이하는 꽃돼지 연이" />
          </picture>
          <form className={styles.heroText} onSubmit={submit} noValidate>
            <p className={styles.eyebrow}>연이의 한 질문 상담</p>
            <h1 id="yeoni-question-title" ref={title} tabIndex={-1} suppressHydrationWarning data-cd-copy="ui.2d54c47f775be0fe">{questionTitle}</h1>
            {closed ? <p className={styles.notice} role="status">새 질문은 잠시 쉬고 있어요. 이미 산 상담은 보관함에서 그대로 볼 수 있어요.</p> : <>
              <p className={styles.letterLead} suppressHydrationWarning data-cd-copy="detail.yeoni-question.intro">{questionLead}</p>
              <div className={styles.field}>
                <label htmlFor={QUESTION_FIELD}>지금 가장 궁금한 것</label>
                <textarea id={QUESTION_FIELD} ref={field} rows={3} maxLength={1000} value={question} placeholder="겪고 있는 상황과 가장 알고 싶은 것을 편하게 적어 주세요."
                  aria-invalid={(tried && empty) || undefined} aria-describedby={tried && empty ? "yeoni-question-error" : undefined}
                  onChange={(event) => onChange?.({ question: event.target.value, topic: null })} />
                {tried && empty && <p id="yeoni-question-error" className={styles.error}>궁금한 것을 한 문장으로 적어 주세요.</p>}
              </div>
              {check.safety ? <p className={styles.notice} role="alert">{check.safety}</p>
                : <button type="submit" ref={next} className={styles.primary} disabled={!onNext}><span suppressHydrationWarning data-cd-copy="ui.29743c469eb8de4a">상담 방식과 가격 확인하기</span></button>}
              <p className={styles.price} data-price="">한 번만 결제해요. <strong>{planPrice("saju", "core")}부터</strong></p>
            </>}
          </form>
        </section>

        {!closed && !check.safety && (
          <div className={styles.help} aria-live="polite">
            {empty ? <>
              <h2 id="yeoni-themes">무엇을 물어볼지 고민된다면</h2>
              <div className={styles.topics} role="group" aria-labelledby="yeoni-themes">
                <div>
                  {TOPICS.map((topic) => (
                    <button key={topic.id} type="button" aria-pressed={theme === topic.id} data-on={theme === topic.id || undefined} onClick={() => setTheme(theme === topic.id ? null : topic.id)}>
                      <Art name={`topic-${topic.id}`} widths={[160, 320]} width={320} height={320} sizes="(min-width: 760px) 96px, 80px" />
                      <span>{topic.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              {theme && (
                <div className={styles.examples}>
                  <p id="yeoni-examples" suppressHydrationWarning data-cd-copy="ui.bd7f466b932b15b7">마음에 가까운 질문을 고르면 문장이 채워져요.</p>
                  <ul aria-labelledby="yeoni-examples">{examples.map((example) => <li key={example}><button type="button" onClick={() => choose(example, theme)}>{example}</button></li>)}</ul>
                </div>
              )}
            </> : settled === question && check.notes.length > 0 && (
              <div className={styles.refine}>
                <h2>이렇게 물으면 더 정확해요</h2>
                {check.notes.map((note) => <p key={note}>{note}</p>)}
                {check.suggestions.length > 0 && <ul>{check.suggestions.map((item) => <li key={item.text}><button type="button" onClick={() => choose(item.text)}>{item.text}</button></li>)}</ul>}
                <p className={styles.quiet}>지금 질문 그대로 상담해도 괜찮아요.</p>
              </div>
            )}
          </div>
        )}

        <section className={styles.sample} aria-labelledby="yeoni-question-sample">
          <p className={styles.eyebrow} suppressHydrationWarning data-cd-copy="ui.d21b41b6160be247">사주 상담 · 가상 예시</p>
          <h2 id="yeoni-question-sample">이런 답을 받아요</h2>
          <blockquote>이직 준비를 지금 시작해도 될까요?</blockquote>
          <p className={styles.sampleAnswer} suppressHydrationWarning data-cd-copy="ui.62dee917da5b3dbb">준비는 지금부터 시작해 보세요. 옮길 날짜는 내 경험을 살릴 수 있는 자리가 어떤 곳인지 살핀 뒤 정해도 괜찮아요.</p>
          <dl>
            <div><dt>이렇게 본 까닭</dt><dd suppressHydrationWarning data-cd-copy="ui.c10ee91053e1410d">익숙한 일을 깊이 익히는 힘이 보여요. 올해는 그동안 쌓은 실력을 다른 사람에게 설명하고 보여 주는 쪽으로 관심이 옮겨 갈 수 있어요.</dd></div>
            <div><dt>오늘 할 일 하나</dt><dd>지금 회사에서 꼭 얻고 싶은 것 하나와, 다음 회사에서 포기할 수 없는 것 하나를 적어 보세요.</dd></div>
          </dl>
          <p className={styles.quiet} suppressHydrationWarning data-cd-copy="ui.9e256b40ff65ef82">이해를 돕기 위한 예시예요. 실제 답은 선택한 상담 방식과 적어 주신 질문에 따라 달라져요.</p>
        </section>

        <section className={styles.volumes} aria-labelledby="yeoni-question-plans">
          <Art name="wait-letter" widths={[360, 720]} width={720} height={720} sizes="(min-width: 900px) 280px, 100vw" className={styles.volumesArt} />
          <div>
            <h2 id="yeoni-question-plans">답은 편지처럼 장으로 나눠 드려요</h2>
            <ul>
              {ONE_QUESTION_PLAN_IDS.map((plan) => (
                <li key={plan}>
                  <h3>{ONE_QUESTION_PLANS[plan].name} <span>{planPrice("saju", plan)}</span></h3>
                  <p>{planSize(plan)}</p>
                  <p className={styles.quiet}>{planStories(plan)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={styles.faq} aria-labelledby="yeoni-question-faq">
          <h2 id="yeoni-question-faq">많이 물어보시는 것들</h2>
          {FAQ.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          <details>
            <summary>답을 받지 못하면 어떻게 되나요?</summary>
            <p>끝내 완성하지 못하면 결제한 금액을 모두 돌려드려요. 따로 신청하지 않아도 돼요. <Link href="/refund-policy/" prefetch={false}>환불 기준 보기</Link></p>
          </details>
          {!closed && <button type="button" className={styles.primary} onClick={() => field.current?.focus()} disabled={!onNext}>질문 적으러 가기</button>}
        </section>
      </main>
    </div>
  );
}
