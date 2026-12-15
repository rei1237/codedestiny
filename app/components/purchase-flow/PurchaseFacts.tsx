"use client";

import { useEffect, useState, type ReactNode } from "react";
import { isIosAppRuntime } from "@/app/_lib/billing-client";
import { useServerPrice } from "@/app/hooks/useServerPrice";
import { consultationPriceFacts } from "@/lib/payment/consultation-price-facts";
import styles from "./purchase-flow.module.css";

/**
 * 구매 동선 D5(2026-12-15) — 표시 전용. 결제 판정·금액·게이트 순서·주문 생성은 건드리지 않는다.
 * 금액은 결제창과 같은 서버 가격(useServerPrice, 앱에서는 스토어 가격), 이용권 등급은 상세와 같은
 * consultationPriceFacts 에서 읽는다. 색은 각 화면의 --pe-*(PremiumConsultationIntro.module.css)를 따른다.
 */
function usePurchasePrice(featureKey: string) {
  const state = useServerPrice({ featureKey });
  const facts = consultationPriceFacts(featureKey);
  // iOS 앱 결제창은 StoreKit 전까지 이용권 카드를 숨긴다(payment-gating R2) — 차감 안내도 두지 않는다.
  // 정적 프리렌더에는 앱 런타임이 없으므로 마운트 뒤에 판별한다(CheckoutClient 와 같은 방식).
  const [ios, setIos] = useState(false);
  useEffect(() => { setIos(isIosAppRuntime()); }, []);
  // 서버나 앱 스토어가 무료로 확답하면 차감 안내는 맞지 않는다. 앱 스토어 라벨은 금액 대신 "무료"로 온다.
  const settled = !state.loading && Boolean(state.label);
  const free = settled && (state.source === "registry" ? state.amountKRW === 0 : !/\d/.test(state.label));
  // 조회가 끝났는데 금액이 없으면 PriceBadge 와 같이 "가격 확인 필요"로 둔다.
  const label = state.label || (state.loading ? "확인 중" : "가격 확인 필요");
  return { label, passTier: ios || free ? null : facts?.passTier ?? null };
}

/** 카피 덱 #19: 첫 입력 위에서 가격과 이용권 차감을 먼저 보인다. 자리는 처음부터 차지해 레이아웃이 움직이지 않는다. */
export function PurchasePriceLine({ featureKey, className }: { featureKey: string; className?: string }) {
  const { label, passTier } = usePurchasePrice(featureKey);
  return (
    <p className={`${styles.priceLine} ${className || ""}`} data-purchase-price-line="" aria-live="polite">
      <span>가격 <strong>{label}</strong></span>
      {passTier && <span className={styles.pass}>{passTier} 이상 이용권이면 한도 안에서 차감돼요</span>}
    </p>
  );
}

export type PurchaseSummaryRow = { label: string; value: ReactNode };

/**
 * 카피 덱 #20: 결제 방법을 고르기 전 마지막 확인. 상담·읽어 주는 사람·받는 것·가격·결과 보관.
 * 이용권을 실제로 쓸 수 있는지는 다음 화면(결제 방법 고르기)과 서버가 판정한다.
 */
export function PurchaseSummary({ featureKey, service, readers, receives, before = [], className }: {
  featureKey: string;
  service: string;
  readers: string[];
  receives: string[];
  before?: PurchaseSummaryRow[];
  className?: string;
}) {
  const { label, passTier } = usePurchasePrice(featureKey);
  const rows: PurchaseSummaryRow[] = [
    { label: "상담", value: service },
    ...(readers.length ? [{ label: "읽어 주는 사람", value: readers.join(" × ") }] : []),
    ...before,
    ...(receives.length ? [{ label: "받는 것", value: <ul className={styles.receives}>{receives.map((item) => <li key={item}>{item}</li>)}</ul> }] : []),
    {
      label: "가격",
      value: <>
        <span className={styles.amount}>{label}</span>
        {passTier && <small>{passTier} 이상 이용권이 있으면 남은 한도 안에서 차감돼요</small>}
      </>,
    },
    {
      label: "결과 보관",
      value: <>
        나의 기록 보관함에 계속 남아요
        <small>다시 열어도 추가 결제나 차감이 없어요</small>
        <a href="/records/">보관함 보기</a>
      </>,
    },
  ];
  return (
    <section className={`${styles.summary} ${className || ""}`} data-purchase-summary="" aria-labelledby={`purchase-summary-${featureKey}`}>
      <h3 id={`purchase-summary-${featureKey}`}>이렇게 준비할게요</h3>
      <dl>
        {rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
      </dl>
    </section>
  );
}
