"use client";

import { useServerPrice } from "@/app/hooks/useServerPrice";
import { useTPick } from "@/lib/i18n/useT";
import styles from "./PriceTag.module.css";

export type PriceTagProps = {
  /** 가격 레지스트리 키. 금액은 useServerPrice 가 정한다 — 숫자를 직접 넘기는 길은 없다. */
  featureKey: string;
  /** true 면 금액 대신 "이용권으로 열기"를 보여 준다. 판정은 호출부(로컬 스냅샷)가 한다. */
  passCovers?: boolean;
  size?: "sm" | "md";
};

/** 가격 표시. 상태 넷: 금액 · 이용권으로 열기 · 확인 중 · 확인 필요. 접두·접미가 없어 "부터"·"~" 를 붙일 수 없다. */
export default function PriceTag({ featureKey, passCovers = false, size = "md" }: PriceTagProps) {
  const { label, loading } = useServerPrice({ featureKey });
  // useT 가 아니라 useTPick — 사전이 오기 전에도 한국어 기본값이 보인다(PriceBadge 와 같은 이유).
  const pick = useTPick("ds", "ko");
  const state = passCovers ? "pass" : label ? "amount" : loading ? "loading" : "unknown";
  const text = state === "pass"
    ? pick("ds.priceTag.passCovers", "이용권으로 열기")
    : state === "amount"
      ? label
      : state === "loading"
        ? pick("preview.priceLoading", "가격 확인 중")
        : pick("preview.priceUnknown", "가격 확인 필요");
  return (
    <span className={`${styles.tag} ${size === "sm" ? styles.sm : ""}`.trim()} data-state={state} aria-live="polite">
      {state === "amount" ? <span className={styles.srOnly}>{pick("preview.priceAriaLabel", "이용 가격")} </span> : null}
      {text}
    </span>
  );
}
