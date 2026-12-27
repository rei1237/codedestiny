"use client";

import type { ReactNode } from "react";
import { useTPick } from "@/lib/i18n/useT";
import styles from "./PaywallPreview.module.css";

export type PaywallFact = { title: string; line: string };

export type PaywallPreviewProps = {
  /** 내 계산 결과에서 무료로 보여 줄 사실 2~3개. */
  facts: PaywallFact[];
  /** 잠긴 장의 제목만 받는다. 본문은 받지도 그리지도 않는다. */
  lockedChapters: string[];
  /** 결제·이용권 버튼. 화면 아래에 고정 버튼이 따로 있으면 넘기지 않는다. */
  cta?: ReactNode;
};

/** 맛보기 사실 + 잠긴 장 목록 + 버튼. 잠긴 본문은 DOM 에 없고, blur 로 가리지 않는다. */
export default function PaywallPreview({ facts, lockedChapters, cta }: PaywallPreviewProps) {
  const pick = useTPick();
  const lockedLabel = pick("ds.paywallPreview.locked", "잠김");
  return (
    <section className={styles.root}>
      {facts.length ? (
        <ul className={styles.facts}>
          {facts.map((fact) => (
            <li key={fact.title} className={styles.fact}>
              <strong className={styles.factTitle}>{fact.title}</strong>
              <span className={styles.factLine}>{fact.line}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {lockedChapters.length ? (
        <ol className={styles.locked}>
          {lockedChapters.map((title, index) => (
            <li key={`${index}-${title}`} className={styles.chapter}>
              <svg className={styles.lock} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
                <path fill="none" stroke="currentColor" strokeWidth="1.5" d="M5 7V5a3 3 0 0 1 6 0v2M3.75 7h8.5v6.25h-8.5z" />
              </svg>
              <span>{title}</span>
              <span className={styles.srOnly}> ({lockedLabel})</span>
            </li>
          ))}
        </ol>
      ) : null}
      {cta ? <div className={styles.cta}>{cta}</div> : null}
    </section>
  );
}
