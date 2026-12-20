"use client";

import type { MouseEventHandler } from "react";
import styles from "./AccountStateCard.module.css";

/**
 * 계정 화면 4곳(/points/ · /points/history/ · /records/ · /yeongnyangi/library/)의
 * 비로그인·빈·오류 상태를 한 틀로 그린다 — 상태 문장 한 줄 + 행동 하나, 제목 바로 아래.
 * 색은 들어온 공간의 표면을 따른다(garden = 꿀꿀 크림, moon = 이용권 상점 밤하늘, night = 영냥이 밤).
 * 모양(여백·버튼 높이·모서리)은 세 톤이 같다. 상태별 화면 판정은 data-account-state 로 한다.
 */
export type AccountState = "logged-out" | "empty" | "error";
export type AccountStateTone = "garden" | "moon" | "night";

/** 로그인 뒤 지금 주소(경로·검색·해시)로 돌아온다. app/_lib/auth-return.js 가 next·returnTo 의 해시를 살린다. */
export function accountLoginHref(fallbackPath = "/") {
  const next = typeof window === "undefined"
    ? fallbackPath
    : `${window.location.pathname}${window.location.search}${window.location.hash}`;
  return `/login/?${new URLSearchParams({ next, returnTo: next })}`;
}

type Action =
  | { label: string; href: string; onClick?: never; disabled?: never }
  | { label: string; onClick: MouseEventHandler<HTMLButtonElement>; href?: never; disabled?: boolean };

export default function AccountStateCard({
  state,
  message,
  action,
  tone,
  emptyCopyKey,
  className = "",
}: {
  state: AccountState;
  message: string;
  action: Action;
  tone: AccountStateTone;
  emptyCopyKey?: string;
  className?: string;
}) {
  return (
    <section
      className={`${styles.card} ${className}`.trim()}
      data-account-state={state}
      data-tone={tone}
      role={state === "error" ? "alert" : "status"}
    >
      <p className={styles.message} suppressHydrationWarning={state === "empty" && !!emptyCopyKey} data-cd-copy={state === "empty" ? emptyCopyKey : undefined}>{message}</p>
      {action.href ? (
        <a className={styles.action} href={action.href}>{action.label}</a>
      ) : (
        <button type="button" className={styles.action} onClick={action.onClick} disabled={action.disabled}>
          {action.label}
        </button>
      )}
    </section>
  );
}
