"use client";

import { useEffect, useState, type ReactNode } from "react";
import { isIosAppRuntime, isMobileAppRuntime } from "@/app/_lib/billing-client";
import { getPaidFeaturePaymentPolicy } from "@/worker/lib/paid-feature-registry.js";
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
  return { label, passTier: ios || free || !settled ? null : facts?.passTier ?? null, paid: settled && !free };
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

export function birthSummary(profile: {
  name?: string; nickname?: string; userName?: string; birthDate: string;
  calendarType?: string; isLeapMonth?: boolean; birthTime?: string; birthTimeUnknown?: boolean;
}, includeTime = true) {
  const calendar = profile.calendarType === "lunar" ? (profile.isLeapMonth ? "음력 윤달" : "음력")
    : profile.calendarType === "solar" ? "양력" : "";
  return [
    profile.name?.trim() || profile.nickname?.trim() || profile.userName?.trim(),
    profile.birthDate || "생년월일을 입력해 주세요", calendar,
    includeTime && (profile.birthTimeUnknown ? "시간 모름" : profile.birthTime),
  ].filter(Boolean).join(" · ");
}

/** Display only the methods supported by the current product. The checkout still checks the account. */
function SummaryPrice({ featureKey, label, passTier, paid }: {
  featureKey: string; label: string; passTier?: string | null; paid: boolean;
}) {
  const [web, setWeb] = useState(false);
  useEffect(() => { setWeb(!isMobileAppRuntime()); }, []);
  const allowed: string[] = web && paid && consultationPriceFacts(featureKey)
    ? getPaidFeaturePaymentPolicy(featureKey)?.allowedPaymentMethods || [] : [];
  const methods = [
    passTier && (allowed.includes("PASS") || allowed.includes("FAMILY")) && "이용권",
    allowed.includes("MOONLIGHT_STONE") && "월정석",
    allowed.includes("DIRECT_KRW") && "단건 결제",
  ].filter(Boolean);
  return <>
    <span className={styles.amount}>{label}</span>
    {methods.length > 0 && <small>{methods.join(" · ")}</small>}
    {passTier && <small>{passTier} 이상 이용권이 있으면 남은 한도 안에서 차감돼요</small>}
    {paid && <small>실제로 쓸 수 있는 방법은 결제 화면에서 확인해 주세요.</small>}
  </>;
}

function ServerSummaryPrice({ featureKey }: { featureKey: string }) {
  const price = usePurchasePrice(featureKey);
  return <SummaryPrice featureKey={featureKey} {...price} />;
}

/** Some products already have an authoritative server quote. Do not issue another price lookup. */
function QuotedSummaryPrice({ featureKey, label }: { featureKey: string; label: string }) {
  const [ios, setIos] = useState(true);
  useEffect(() => { setIos(isIosAppRuntime()); }, []);
  const paid = /[1-9]/.test(label);
  const passTier = paid && !ios ? consultationPriceFacts(featureKey)?.passTier : null;
  return <SummaryPrice featureKey={featureKey} label={label} passTier={passTier} paid={paid} />;
}

/**
 * 요약 카드 머리 그림(2027-01-02). 새 그림을 만들지 않고 서비스마다 이미 있는 표지를 쓴다.
 * 앞에서부터 처음 맞는 접두사를 고른다. 모르는 키는 그림 없이 카드만 보인다(장식이라 막지 않는다).
 */
const SUMMARY_ART: ReadonlyArray<readonly [string, string]> = [
  ["love-secret-ai", "love-secret-ai"],
  ["new-year-ai", "new-year-ai"],
  ["life-fortune-ai", "life-fortune-ai"],
  ["life-book-ai", "life-book-ai"],
  ["astrology-ai", "astrology-ai"],
  ["vedic-ai", "vedic-ai"],
  ["ziwei-ai", "ziwei-ai"],
  ["sukuyo-compatibility-ai", "sukuyo-compatibility-ai"],
  ["karma-destiny-ai", "karma-destiny-ai"],
  ["fusion-fortune", "fusion-fortune-masters-v3"],
  ["premium-naming-prompt", "naming-ai"],
  ["fortune-tea-house-saju-compatibility", "tea-saju-compat"],
  ["fortune-tea-house-saju-joint", "tea-saju-joint"],
  ["fortune-tea-house-saju", "tea-saju"],
  ["fortune-tea-house-sukuyo", "tea-sukuyo"],
  ["fortune-tea-house-tarot", "tea-tarot"],
  ["fortune-tea-house-one-card", "tea-tarot"],
  ["fortune-tea-house", "fortune-tea-house"],
  ["master-love-codex", "master-love-codex"],
  ["neo-operation-room", "neo-operation-room"],
];

function summaryArt(featureKey: string) {
  // 흑월은 소개 화면 표지(붉은 일식)와 겹치지 않게, 밝은 종이에 맞는 상담서 표지를 쓴다.
  if (featureKey.startsWith("heukwol-warning")) {
    return { src: "/images/consultation-webtoons/heukwol/report/cover.jpg", srcSet: undefined, width: 1040, height: 540, position: "50% 50%" };
  }
  const hit = SUMMARY_ART.find(([prefix]) => featureKey.startsWith(prefix));
  if (!hit) return null;
  // 인물 표지는 얼굴이 위쪽에 있어, 가로로 자를 때 위쪽을 남긴다.
  // 붉은 실 원화는 파일명이 같은 채 교체됐다(popular-services.mjs versionedArtwork 와 같은 캐시 키).
  const v = hit[1] === "karma-destiny-ai" ? "?v=collar-2" : "";
  const at = (w: number) => `/images/service-introductions/${hit[1]}-${w}.webp${v}`;
  return { src: at(640), srcSet: `${at(640)} 640w, ${at(960)} 960w`, width: 960, height: 640, position: "50% 20%" };
}

/**
 * 카피 덱 #20: 결제 방법을 고르기 전 마지막 확인. 상담·읽어 주는 사람·받는 것·가격·결과 보관.
 * 이용권을 실제로 쓸 수 있는지는 다음 화면(결제 방법 고르기)과 서버가 판정한다.
 */
export function PurchaseSummary({ featureKey, service, readers, receives, before = [], className, priceLabel, compact }: {
  featureKey: string;
  service: string;
  readers: string[];
  receives: string[];
  before?: PurchaseSummaryRow[];
  className?: string;
  priceLabel?: string;
  compact?: boolean;
}) {
  const rows: PurchaseSummaryRow[] = [
    { label: "상담", value: service },
    ...(readers.length ? [{ label: "읽어 주는 사람", value: readers.join(" × ") }] : []),
    ...before,
    ...(receives.length ? [{ label: "받는 것", value: <ul className={styles.receives}>{receives.map((item) => <li key={item}>{item}</li>)}</ul> }] : []),
    {
      label: "가격",
      value: priceLabel === undefined ? <ServerSummaryPrice featureKey={featureKey} /> : <QuotedSummaryPrice featureKey={featureKey} label={priceLabel} />,
    },
    {
      label: "결과 보관",
      value: compact ? <a href="/records/">이미 신청한 상담 확인하기</a> : <>
        나의 기록 보관함에 계속 남아요
        <small>다시 열어도 추가 결제나 차감이 없어요</small>
        <a href="/records/">보관함 보기</a>
      </>,
    },
  ];
  const art = summaryArt(featureKey);
  return (
    <section className={`${styles.summary} ${className || ""}`} data-purchase-summary="" aria-labelledby={`purchase-summary-${featureKey}`}>
      {art && <div className={styles.summaryArt} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- 서비스 표지에 있는 해상도별 그림을 그대로 쓴다. */}
        <img src={art.src} srcSet={art.srcSet} sizes="(max-width: 720px) 92vw, 640px" alt="" width={art.width} height={art.height} loading="lazy" decoding="async" style={{ objectPosition: art.position }} />
      </div>}
      <h3 id={`purchase-summary-${featureKey}`}>이렇게 준비할게요</h3>
      <dl>
        {rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
      </dl>
    </section>
  );
}
