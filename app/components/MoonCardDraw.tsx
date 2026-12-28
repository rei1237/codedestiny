"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Hand } from "lucide-react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { trackEvent } from "@/lib/analytics";
import { attachMoonCardDraw, DRAW_TIMING } from "@/lib/navigation/moon-card-draw.mjs";
import { homeDrawText as t } from "@/lib/marketing/home-draw-copy.mjs";
import { MasterPetals } from "@/app/components/master-motion/MasterMotion";
import { useSpritePlaybackGate } from "@/src/hooks/useSpritePlaybackGate";
import styles from "./moon-card-draw.module.css";

// 공용 홈 `/` 첫 화면의 두 장 카드(2026-12-14 「두 세계의 문」). 카드는 각 세계로 들어가는 문이라 그림 면이 위다.
// 카드는 서버 HTML 에서 실제 <a href> 다(크롤러·JS 없는 환경은 바로 이동). 누른 뒤 연출은 lib/navigation/moon-card-draw.mjs.
// 추적: 카드 목록의 data-cd-cross-sell 이 cross_sell_click 을(카드 클릭 한 번), 컨트롤러가 home_card_pick 을 남긴다.
export type MoonDrawSide = "ggulggul" | "yeongnyangi";
export type MoonDrawCard = { side: MoonDrawSide; href: string; artBase: string; artRev: string; price: string };

const ART_SIZES = "(min-width: 680px) 284px, 43vw";
// 화면을 덮는 순간 흩날리는 꽃잎(연이)·별가루(영냥이) 개수.
const BITS = Array.from({ length: 14 }, (_, index) => index);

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

// 첫 화면 모션(F, 2026-12-23): 카드 그림은 정지 포스터로 먼저 그리고(LCP), 쉬는 틈(requestIdleCallback) 뒤에만
// 숨쉬기·시차(±3px)·꽃잎 3장을 켠다. 화면 밖·숨은 탭·축소 모션·데이터 절약·저사양(deviceMemory≤2)에서는 정지 그림 그대로다.
// 카드 그림은 초상 시트와 다른 원본이라 눈 깜빡임 시트는 겹치지 않는다(계획 F 의 "정지 장면과 CSS 빛 효과" 대안).
function useHeroMotion() {
  const gate = useSpritePlaybackGate<HTMLDivElement>({ rootMargin: "0px" });
  const [idle, setIdle] = useState(false);
  const [lowEnd, setLowEnd] = useState(true);
  useEffect(() => {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    setLowEnd(Boolean(nav.connection?.saveData) || (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2));
    const win = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (win.requestIdleCallback) {
      const id = win.requestIdleCallback(() => setIdle(true), { timeout: 2500 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setIdle(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);
  const on = gate.canAnimate && idle && !lowEnd;
  useEffect(() => {
    const node = gate.ref.current;
    if (!on || !node) return;
    let frame = 0;
    let px = 0;
    let py = 0;
    const paint = () => { frame = 0; node.style.setProperty("--md-px", px.toFixed(3)); node.style.setProperty("--md-py", py.toFixed(3)); };
    const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const clamp = (value: number) => Math.max(-1, Math.min(1, value));
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      px = clamp((event.clientX / window.innerWidth) * 2 - 1) * -1;
      py = clamp((event.clientY / window.innerHeight) * 2 - 1) * -1;
      queue();
    };
    const onScroll = () => {
      const rect = node.getBoundingClientRect();
      py = clamp((rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight);
      queue();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
      node.style.removeProperty("--md-px");
      node.style.removeProperty("--md-py");
    };
  }, [on, gate.ref]);
  return { ref: gate.ref, on };
}

export function CharacterGreeting({ side }: { side: MoonDrawSide }) {
  const [greeted, setGreeted] = useState(false);
  return <button type="button" className={`${styles.bubble} ${side === "ggulggul" ? styles.yeoni : styles.yn}`} aria-pressed={greeted}
    aria-label={t(`home.draw.${side}.greet`)}
    onClick={() => setGreeted(prev => !prev)}>
    <span hidden={greeted}><Hand size={16} aria-hidden="true"/> {t(`home.draw.${side}.greet`)}</span>
    <span aria-live="polite" aria-atomic="true">
      <span hidden={!greeted} suppressHydrationWarning data-cd-copy={`home.draw.${side}.line`}>{t(`home.draw.${side}.line`)}</span>
    </span>
  </button>;
}

export default function MoonCardDraw({ cards }: { cards: MoonDrawCard[] }) {
  const motion = useHeroMotion();
  const root = motion.ref;
  const router = useRouter();
  // 덮는 층은 첫 화면 구역(isolation)의 쌓임 맥락을 벗어나 머리 띠·동의 배너까지 덮어야 해서 body 에 그린다.
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  useEffect(() => setPortalHost(document.body), []);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const doc = node.ownerDocument;
    return attachMoonCardDraw(node, {
      variant: "hero",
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
  }, [router, root]);

  return <div ref={root} className={styles.draw} data-draw-root="" data-draw-variant="hero" data-draw-state="idle" data-motion={motion.on ? "on" : "off"}
    style={{ "--md-shuffle": `${DRAW_TIMING.shuffle}ms` } as CSSProperties}>
    <ul className={styles.deck} aria-label={t("home.draw.listLabel")} data-cd-cross-sell="/">
      {cards.map((card, index) => <li key={card.side} data-cd-card={`home.draw.${card.side}`} className={`${styles.slot} ${card.side === "ggulggul" ? styles.yeoni : styles.yn}`} style={{ "--md-i": index } as CSSProperties}>
        <a href={card.href} className={styles.card}
          data-draw-card="" data-home-card="" data-side={card.side}
          data-cd-target-service={card.side} data-cd-cta-placement="hero"
          data-live={t(`home.draw.live.${card.side}`)}>
          <span className={styles.face} data-draw-source="">
            <span className={styles.tilt}>
              <span className={styles.flipper}>
                <span className={styles.front} data-draw-art="">
                  <picture>
                    <source type="image/avif" srcSet={`${card.artBase}-360.avif${card.artRev} 360w, ${card.artBase}-600.avif${card.artRev} 600w`} sizes={ART_SIZES} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img data-cd-image={`home.draw.${card.side}.image`} src={`${card.artBase}-360.webp${card.artRev}`} srcSet={`${card.artBase}-360.webp${card.artRev} 360w, ${card.artBase}-600.webp${card.artRev} 600w`} sizes={ART_SIZES} width={360} height={card.side === "ggulggul" ? 480 : 540} alt="" decoding="async" loading="eager" fetchPriority="high" />
                  </picture>
                  {motion.on && card.side === "ggulggul" ? <MasterPetals variant="ggulggul" density="sm" /> : null}
                </span>
                <span className={styles.back}><Ornament side={card.side} /></span>
              </span>
            </span>
          </span>
          <span className={styles.label}>
            <strong suppressHydrationWarning data-cd-copy={`home.draw.${card.side}.label`}>{t(`home.draw.${card.side}.label`)}</strong>
            <span className={styles.tagline} suppressHydrationWarning data-cd-copy={`home.draw.${card.side}.tagline`}>{t(`home.draw.${card.side}.tagline`)}</span>
            <small>{card.price}</small>
            <span className={styles.action}>
              <span suppressHydrationWarning data-cd-copy={`home.draw.${card.side}.action`}>{t(`home.draw.${card.side}.action`)}</span>
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 10h13m-5.5-5.5L16 10l-5.5 5.5" />
              </svg>
            </span>
          </span>
        </a>
        <CharacterGreeting side={card.side} />
      </li>)}
    </ul>
    <div className={styles.options}>
      <button type="button" className={styles.random} data-draw-random="" data-live-shuffle={t("home.draw.live.shuffle")}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 7h3.5c2.2 0 3.6 1 4.8 2.8l1.4 2.4c1.2 1.8 2.6 2.8 4.8 2.8H21m0 0-3-3m3 3-3 3M3 17h3.5c1.4 0 2.5-.4 3.4-1.2M21 7h-3.5c-1.4 0-2.5.4-3.4 1.2M21 7l-3-3m3 3-3 3" /></svg>
        <span suppressHydrationWarning data-cd-copy="home.draw.random">{t("home.draw.random")}</span>
      </button>
      <a className={styles.browse} href="#home-picks">
        <span suppressHydrationWarning data-cd-copy="home.draw.browse">{t("home.draw.browse")}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 7l6 6 6-6" /></svg>
      </a>
    </div>
    {/* 「카드 속으로」 층: 고른 카드 그림이 화면을 덮고, 도착 화면 색으로 이어진다. 평소에는 보이지 않는다. */}
    {portalHost && createPortal(<div className={styles.portal} data-draw-portal="" aria-hidden="true"
      style={{ "--md-spin": `${DRAW_TIMING.spin}ms`, "--md-dive": `${DRAW_TIMING.dive}ms` } as CSSProperties}>
      <span className={styles.portalArt} data-draw-portal-art="">
        {cards.map(({ side }) => <span className={styles.back} key={side} data-back={side}><Ornament side={side} /></span>)}
      </span>
      <span className={styles.veil} />
      <span className={styles.bits}>{BITS.map((i) => <i key={i} style={{ "--md-b": i } as CSSProperties} />)}</span>
    </div>, portalHost)}
    <p className={styles.srOnly} aria-live="polite" data-draw-live="" />
  </div>;
}
