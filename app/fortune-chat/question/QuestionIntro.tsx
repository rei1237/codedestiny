"use client";

import Link from "next/link";
import { getYeoniQuestionProduct } from "@/worker/yeongnyangi/payments/catalog";
import { ONE_QUESTION_PLANS, ONE_QUESTION_PLAN_IDS, type OneQuestionPlan } from "@/worker/yeongnyangi/fortune/ask/one-question";
import type { ChatDomain } from "../consultation-api";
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
const CHAPTER_STORIES = ["타고난 성향", "이 고민이 걸리는 까닭", "질문의 답과 오늘 할 일", "강점과 부담이 되는 순간", "기회와 조심할 때", "두 선택 나란히 보기", "앞으로의 순서"];
/** 앞 등급과 겹치는 장은 되풀이하지 않고 더해지는 이야기만 말한다. */
export function planStories(plan: OneQuestionPlan): string {
  const before = ONE_QUESTION_PLAN_IDS[ONE_QUESTION_PLAN_IDS.indexOf(plan) - 1];
  const added = CHAPTER_STORIES.slice(before ? ONE_QUESTION_PLANS[before].chapters : 0, ONE_QUESTION_PLANS[plan].chapters).join(", ");
  return before ? `${ONE_QUESTION_PLANS[before].name}에 더해 ${added}` : added;
}
export const planSize = (plan: OneQuestionPlan) => `${ONE_QUESTION_PLANS[plan].chapters}장 · ${ONE_QUESTION_PLANS[plan].followups ? `이어 묻기 ${ONE_QUESTION_PLANS[plan].followups}번` : "이어 묻기 없음"}`;
/** 가격은 등록소에서만 읽는다. */
export const planPrice = (domain: ChatDomain, plan: OneQuestionPlan) => `${(getYeoniQuestionProduct(domain, plan)?.priceKRW ?? 0).toLocaleString("ko-KR")}원`;

const FAQ = [
  ["태어난 시간을 몰라도 되나요?", "사주는 시간을 몰라도 볼 수 있어요. 자미두수와 점성술, 숙요점은 태어난 시간이 필요해서 결제 전에 먼저 여쭤봐요. 타로는 생일 없이 카드만 뽑아요."],
  ["답은 언제 받나요?", "결제하면 바로 쓰기 시작하고, 다 쓴 장부터 읽을 수 있어요. 화면을 닫아도 계속 써서 보관함에 넣어 둘게요."],
  ["나중에 다시 볼 수 있나요?", "꿀꿀 운세 보관함에서 언제든 다시 열 수 있어요. 다시 볼 때는 결제하지 않아요."],
] as const;

export default function QuestionIntro({ onStart, closed = false }: { onStart?: () => void; closed?: boolean }) {
  return (
    <div className={styles.page}>
      <TopBar />
      <main>
        <section className={styles.hero} aria-labelledby="yeoni-question-title">
          <picture className={styles.heroArt}>
            <source media="(min-width: 600px)" type="image/avif" srcSet={sources("hero-wide", [960, 1536], "avif")} sizes="100vw" />
            <source media="(min-width: 600px)" type="image/webp" srcSet={sources("hero-wide", [960, 1536], "webp")} sizes="100vw" />
            <source type="image/avif" srcSet={sources("hero-mobile", [480, 828], "avif")} sizes="100vw" />
            <img src={`${ART}hero-mobile-828.webp`} srcSet={sources("hero-mobile", [480, 828], "webp")} sizes="100vw" width={828} height={1035} fetchPriority="high" alt="둥근 창가에서 찻잔을 앞에 두고 맞이하는 꽃돼지 연이" />
          </picture>
          <div className={styles.heroText}>
            <p className={styles.eyebrow}>연이의 한 질문 상담</p>
            <h1 id="yeoni-question-title">마음에 걸린 질문 하나, 연이에게 들려주세요</h1>
            <p className={styles.lead}>태어난 날의 흐름을 살펴 질문에 먼저 답하고, 지금 할 일을 함께 짚어 드려요.</p>
            <p className={styles.price}><strong>{planPrice("saju", "core")}부터</strong> 한 번만 결제해요</p>
            {closed
              ? <p className={styles.notice} role="status">새 질문은 잠시 쉬고 있어요. 이미 산 상담은 보관함에서 그대로 볼 수 있어요.</p>
              : <button type="button" className={styles.primary} onClick={onStart} disabled={!onStart}>질문 적기</button>}
          </div>
        </section>

        <section className={styles.sample} aria-labelledby="yeoni-question-sample">
          <p className={styles.eyebrow}>예시</p>
          <h2 id="yeoni-question-sample">이런 답을 받아요</h2>
          <blockquote>이직 준비를 지금 시작해도 될까요?</blockquote>
          <p className={styles.sampleAnswer}>네, 준비는 지금 시작하셔도 좋아요. 다만 옮기는 날짜는 서두르지 않는 편이 당신에게 더 잘 맞아요.</p>
          <dl>
            <div><dt>이렇게 본 까닭</dt><dd>당신은 익숙한 자리에서 실력을 쌓은 다음 움직일 때 힘이 나는 사주예요. 올해는 그동안 쌓은 것을 밖으로 꺼내 보이는 기운이 들어와 있어요.</dd></div>
            <div><dt>오늘 할 일 하나</dt><dd>지금 회사에서 꼭 얻고 싶은 것 하나와, 다음 회사에서 포기할 수 없는 것 하나를 적어 보세요.</dd></div>
          </dl>
          <p className={styles.quiet}>이해를 돕는 예시예요. 실제 답은 당신의 생년월일로 계산한 내용으로 써요.</p>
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
          {!closed && <button type="button" className={styles.primary} onClick={onStart} disabled={!onStart}>질문 적기</button>}
        </section>
      </main>
    </div>
  );
}
