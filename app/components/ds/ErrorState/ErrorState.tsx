"use client";

import type { ReactNode } from "react";
import { useTPick } from "@/lib/i18n/useT";
import Button from "../Button/Button";
import styles from "./ErrorState.module.css";

export type ErrorStateKind = "error" | "payment" | "generation" | "offline";

export type ErrorStateProps = {
  /** 무엇이 안 됐는지. 결제·생성 실패 문구는 호출부가 넘긴다. */
  title: ReactNode;
  description?: ReactNode;
  /** 주면 다시 시도 버튼을 그린다. */
  onRetry?: () => void;
  retryLabel?: string;
  /** 결제·차감을 되돌렸다는 문장. 결제한 사람은 이 문장을 화면에서 본다. */
  refundNote?: ReactNode;
  kind?: ErrorStateKind;
};

/** 오류 안내: 무엇이 안 됐는지 + 다시 시도. 모양은 kind 와 무관하고 data-kind 로만 구분한다. */
export default function ErrorState({ title, description, onRetry, retryLabel, refundNote, kind = "error" }: ErrorStateProps) {
  const pick = useTPick("ds", "ko");
  return (
    <section className={styles.root} role="alert" data-kind={kind}>
      <svg className={styles.icon} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
        <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M12 7.5v5.5M12 16.4v.1M12 3.2a8.8 8.8 0 1 0 0 17.6 8.8 8.8 0 0 0 0-17.6z" />
      </svg>
      <p className={styles.title}>{title}</p>
      {description ? <p className={styles.description}>{description}</p> : null}
      {refundNote ? <p className={styles.refund}>{refundNote}</p> : null}
      {onRetry ? (
        <div className={styles.action}>
          <Button onClick={onRetry}>{retryLabel || pick("ds.errorState.retry", "다시 시도")}</Button>
        </div>
      ) : null}
    </section>
  );
}
