"use client";

import { useEffect, useId, useState } from "react";
import {
  loadReviewProof,
  reviewProofMode,
  REVIEW_PROOF_COPY,
  REVIEW_PROOF_DISCLAIMER,
  REVIEW_PROOF_FACTS,
  type ReviewProofBrand,
  type ReviewProofState,
} from "@/app/components/ReviewProof";
import { reviewDayPillarLabel } from "@/js/review-public-contract.mjs";
import { reviewCardRewardLabel } from "@/js/review-reward-copy.mjs";
import { useTPick } from "@/lib/i18n/useT";
import Button from "../Button/Button";
import styles from "./ReviewList.module.css";

export type ReviewListProps = {
  /** 후기가 없을 때 보여 줄 사실 안내를 고른다. 색은 테마(data-cd-theme)가 정한다. */
  brand: ReviewProofBrand;
  productId: string;
  /** 사실 안내에 "실제 결과 예시" 링크를 더한다. */
  sampleHref?: string;
  headingLevel?: 2 | 3;
};

const postedMonth = (value: string) => {
  const match = /^(\d{4})-(\d{2})/.exec(value);
  return match ? `${match[1]}.${match[2]}` : "";
};

/**
 * 구매 인증 후기 목록. 조회·정규화·표시 방식 판정·문구는 ReviewProof 가 내보내는 것을 그대로 쓴다.
 * 후기가 0건이거나 받지 못하면 코드로 확인한 사실만 보여 준다(가짜 후기·별점 없음).
 */
export default function ReviewList({ brand, productId, sampleHref, headingLevel = 2 }: ReviewListProps) {
  const headingId = `ds-review-list-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const pick = useTPick();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ReviewProofState>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    setState({ status: "loading" });
    loadReviewProof(productId).then(
      (data) => { if (alive) setState({ status: "ready", ...data }); },
      () => { if (alive) setState({ status: "error" }); },
    );
    return () => { alive = false; };
  }, [productId, attempt]);

  if (state.status === "loading") {
    return <div className={`${styles.root} ${styles.loading}`} aria-busy="true" aria-live="polite" data-review-list="loading" />;
  }

  const Heading = headingLevel === 3 ? "h3" : "h2";
  const items = state.status === "ready" ? state.items : [];
  const mode = state.status === "ready" && items.length ? reviewProofMode(state.total) : "facts";

  if (mode === "facts") {
    const facts = REVIEW_PROOF_FACTS[brand];
    return (
      <section className={styles.root} aria-labelledby={headingId} aria-live="polite" data-review-list="facts">
        <Heading id={headingId} className={styles.title}>{REVIEW_PROOF_COPY.factsTitle}</Heading>
        {state.status === "error" ? (
          <p className={styles.error} role="status">
            {pick("ds.reviewList.loadFailed", "후기를 불러오지 못했어요.")}{" "}
            <Button tier="tertiary" onClick={() => setAttempt((count) => count + 1)}>{pick("ds.reviewList.retry", "후기 다시 불러오기")}</Button>
          </p>
        ) : null}
        <ul className={styles.facts}>
          {facts.facts.map((fact) => <li key={fact.text}>{fact.text}</li>)}
        </ul>
        <p className={styles.links}>
          {facts.links(sampleHref).map((link) => <a key={link.href} className={styles.link} href={link.href}>{link.label}</a>)}
        </p>
      </section>
    );
  }

  const ready = state as Extract<ReviewProofState, { status: "ready" }>;
  const rewardLabel = reviewCardRewardLabel("ko");
  return (
    <section className={styles.root} aria-labelledby={headingId} aria-live="polite" data-review-list={mode}>
      <Heading id={headingId} className={styles.title}>{REVIEW_PROOF_COPY.reviewsTitle}</Heading>
      {mode === "summary" && ready.average !== null ? (
        <p className={styles.summary}>{REVIEW_PROOF_COPY.summary(ready.average, ready.total)}</p>
      ) : null}
      <ul className={styles.cards}>
        {items.map((item) => (
          <li key={item.id} className={styles.card}>
            <p className={styles.meta}>
              <span aria-hidden="true">{"★".repeat(item.rating) + "☆".repeat(5 - item.rating)}</span>
              <span className={styles.srOnly}>{REVIEW_PROOF_COPY.starsLabel(item.rating)}</span>
              {postedMonth(item.displayedAt) ? <span>{postedMonth(item.displayedAt)}</span> : null}
            </p>
            {item.title ? <p className={styles.cardTitle}>{item.title}</p> : null}
            <p className={styles.body}>{item.body || item.quickTags.join(" · ")}</p>
            <p className={styles.meta}>
              {item.authorName ? <strong>{item.authorName}</strong> : null}
              {reviewDayPillarLabel(item.dayPillar) ? <span>{reviewDayPillarLabel(item.dayPillar)}</span> : null}
            </p>
            <p className={styles.badges}>
              <span className={styles.badge}>{REVIEW_PROOF_COPY.verifiedBadge}</span>
              {item.rewarded ? <span className={styles.badge}>{rewardLabel}</span> : null}
            </p>
          </li>
        ))}
      </ul>
      <p className={styles.disclaimer}>{REVIEW_PROOF_DISCLAIMER}</p>
      <p className={styles.links}>
        <a className={styles.link} href={`/reviews/?product=${encodeURIComponent(productId)}`}>{REVIEW_PROOF_COPY.more}</a>
      </p>
    </section>
  );
}
