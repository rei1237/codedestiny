"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { trackEvent } from "@/lib/analytics";
import { attachMoonCardDraw } from "@/lib/navigation/moon-card-draw.mjs";
import { homeDrawText as t } from "@/lib/marketing/home-draw-copy.mjs";
import styles from "./moon-card-draw.module.css";

// 공용 홈 `/` 두 장 카드 뽑기(2026-12-12). hero 는 첫 화면, compact 는 아래쪽 재진입용이다.
// 카드는 서버 HTML 에서 실제 <a href> 다(크롤러·JS 없는 환경은 바로 이동). 뽑기 흐름은 lib/navigation/moon-card-draw.mjs.
// 추적: 카드 목록의 data-cd-cross-sell 이 cross_sell_click 을(카드 클릭 한 번), 컨트롤러가 home_card_pick 을 남긴다.
// 공개 CTA 는 목록 밖에 있어 cross_sell_click 을 두 번 세지 않는다.
export type MoonDrawSide = "ggulggul" | "yeongnyangi";
export type MoonDrawCard = { side: MoonDrawSide; href: string; artBase: string; artRev: string; price: string };

const ART_SIZES: Record<"hero" | "compact", string> = {
  hero: "(min-width: 900px) 232px, 156px",
  compact: "(min-width: 900px) 200px, 148px",
};
const BURST = Array.from({ length: 10 }, (_, index) => index);

function Ornament({ side }: { side: MoonDrawSide }) {
  return <svg className={styles.ornament} viewBox="0 0 100 150" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" strokeWidth=".8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="5" width="90" height="140" rx="5" />
      <rect x="9" y="9" width="82" height="132" rx="3" opacity=".55" />
      {/* 단청 귀: 네 귀퉁이만 */}
      <path d="M5 22V5h17M9 17V9h8M13 13h0" />
      <path d="M95 22V5H78M91 17V9h-8" />
      <path d="M5 128v17h17M9 133v8h8" />
      <path d="M95 128v17H78M91 133v8h-8" />
      {/* 운문(구름) */}
      <path d="M30 30c0-5 7-6 9-2 2-5 10-4 10 1 5-1 7 5 2 7H32c-4 0-5-4-2-6z" opacity=".7" />
      <path d="M27 131c0-4 6-5 8-2 2-4 9-3 9 1 4-1 6 4 2 6H29c-3 0-4-3-2-5z" opacity=".7" />
      {side === "ggulggul" ? <>
        {/* 연꽃 */}
        <path d="M50 46c8 10 10 21 0 34-10-13-8-24 0-34z" />
        <path d="M50 80c-3-13-12-22-24-24 2 13 11 22 24 24z" />
        <path d="M50 80c3-13 12-22 24-24-2 13-11 22-24 24z" />
        <path d="M50 80c-9-7-22-9-33-4 9 8 21 9 33 4z" />
        <path d="M50 80c9-7 22-9 33-4-9 8-21 9-33 4z" />
        <path d="M30 90h40M36 95h28" opacity=".7" />
      </> : <>
        {/* 초승달 · 물고기 · 별 */}
        <path d="M58 44a22 22 0 1 0 0 40 17 17 0 1 1 0-40z" />
        <path d="M32 96c8-7 20-7 28 0-8 7-20 7-28 0zM60 96l8-5v10z" />
        <circle cx="38" cy="95.5" r=".9" fill="currentColor" />
        <path d="M72 50v6M69 53h6M28 64v4M26 66h4" opacity=".8" />
      </>}
    </g>
    {/* 가운데 아래 작은 인장 */}
    <g className={styles.seal}>
      <rect x="42" y="104" width="16" height="16" rx="2" />
      <text x="50" y="115.6" textAnchor="middle">{t(`home.draw.${side}.seal`)}</text>
    </g>
  </svg>;
}

export default function MoonCardDraw({ cards, variant = "hero" }: { cards: MoonDrawCard[]; variant?: "hero" | "compact" }) {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const doc = node.ownerDocument;
    return attachMoonCardDraw(node, {
      variant,
      track: trackEvent,
      // /ggulggul/ 은 Next 라우트가 아닌 정적 셸이라 문서 prefetch 힌트로 데운다. /yeongnyangi/ 는 App Router prefetch.
      prefetch: (href: string) => {
        if (href.startsWith("/yeongnyangi")) { router.prefetch(href); return; }
        const link = doc.createElement("link");
        link.rel = "prefetch";
        link.href = href;
        doc.head.appendChild(link);
      },
      navigate: (href: string) => {
        if (href.startsWith("/yeongnyangi")) router.push(href);
        else window.location.assign(href);
      },
    });
  }, [router, variant]);

  return <div ref={root} className={`${styles.draw} ${styles[variant]}`} data-draw-root="" data-draw-variant={variant} data-draw-state="idle">
    {variant === "hero" && <p className={styles.hint}>{t("home.draw.hint")}</p>}
    {variant === "hero" && <p className={styles.prompt}>{t("home.draw.prompt")}</p>}
    <ul className={styles.deck} aria-label={t("home.draw.listLabel")} data-cd-cross-sell="/">
      {cards.map((card, index) => <li key={card.side} className={styles.slot} style={{ "--md-i": index } as CSSProperties}>
        <a href={card.href} className={`${styles.card} ${card.side === "ggulggul" ? styles.yeoni : styles.yn}`}
          data-draw-card="" data-home-card="" data-side={card.side}
          data-cd-target-service={card.side} data-cd-cta-placement={variant === "hero" ? "hero" : "primary"}
          aria-label={t(`home.draw.${card.side}.aria`, { price: card.price })}>
          <span className={styles.float}>
            <span className={styles.tilt}>
              <span className={styles.flipper}>
                <span className={styles.back}><Ornament side={card.side} /></span>
                <span className={styles.front}>
                  <picture>
                    <source type="image/avif" srcSet={`${card.artBase}-360.avif${card.artRev} 360w, ${card.artBase}-600.avif${card.artRev} 600w`} sizes={ART_SIZES[variant]} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`${card.artBase}-360.webp${card.artRev}`} srcSet={`${card.artBase}-360.webp${card.artRev} 360w, ${card.artBase}-600.webp${card.artRev} 600w`} sizes={ART_SIZES[variant]} width={360} height={480} alt="" decoding="async" loading="lazy" fetchPriority="low" />
                  </picture>
                </span>
              </span>
              <span className={styles.sheen} aria-hidden="true" />
            </span>
            <span className={styles.burst} aria-hidden="true">{BURST.map((i) => <i key={i} style={{ "--md-b": i } as CSSProperties} />)}</span>
          </span>
          <span className={styles.label}><strong>{t(`home.draw.${card.side}.label`)}</strong><small>{card.price}</small></span>
        </a>
      </li>)}
    </ul>
    <div className={styles.foot}>
      <button type="button" className={styles.random} data-draw-random="" data-live-shuffle={t("home.draw.live.shuffle")}>{t("home.draw.random")}</button>
      {cards.map((card) => <div key={card.side} className={styles.reveal} data-draw-reveal={card.side} data-side={card.side}
        data-live-auto={t(`home.draw.live.${card.side}`)} data-live-manual={t(`home.draw.live.${card.side}.manual`)} aria-hidden="true">
        <p className={styles.bubble}><b>{t(`home.draw.${card.side}.speaker`)}</b> {t(`home.draw.${card.side}.line`)}</p>
        <div className={styles.actions}>
          <a href={card.href} className={styles.enter} data-draw-enter="">
            <span>{t(`home.draw.enter.${card.side}`)}</span>
            <svg className={styles.ring} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" pathLength="100" /></svg>
          </a>
          <button type="button" className={styles.again} data-draw-again="">{t("home.draw.again")}</button>
        </div>
      </div>)}
    </div>
    <p className={styles.srOnly} aria-live="polite" data-draw-live="" />
  </div>;
}
