"use client";

import { useState, type CSSProperties } from "react";
import styles from "./consultation-card-spread.module.css";

// 상담 상세 하단의 다른 상담 추천(2026-12-22 사용자 요청: "이미지를 넣어서 고급스럽게 타로 카드들 중 하나를 뽑는것처럼").
// 뒷면이 위인 카드 다섯 장을 부채꼴로 펼치고, 한 장을 누르면 들려 올라 뒤집히며 상담 그림이 나온다. 아래에 이름·한 줄·가격과 링크.
// 카드는 버튼(뒤집기)이고 이동은 공개된 패널의 실제 <a> 다. 다섯 링크는 모두 서버 HTML 에 있다(뽑기 전에는 hidden).
// 추적: 패널의 data-cd-cross-sell 이 js/core/analytics.js 앵커 위임으로 cross_sell_click 을 남긴다(버튼 클릭은 세지 않는다).
export type SpreadPick = { id: string; name: string; desc: string; image: string; price: string; href: string };

function CardBack() {
  return <svg className={styles.ornament} viewBox="0 0 60 90" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" strokeWidth=".7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="54" height="84" rx="4" />
      <rect x="6" y="6" width="48" height="78" rx="2.5" opacity=".5" />
      <path d="M35 30a11 11 0 1 0 0 20 8.5 8.5 0 1 1 0-20z" />
      <path d="M30 58c4 4 5 8 0 13-5-5-4-9 0-13zM30 71c-2-5-6-8-11-9 1 5 5 8 11 9zM30 71c2-5 6-8 11-9-1 5-5 8-11 9z" opacity=".8" />
      <path d="M44 22v4M42 24h4M16 40v3M14.5 41.5h3" opacity=".8" />
    </g>
  </svg>;
}

export default function ConsultationCardSpread({ picks, from }: { picks: SpreadPick[]; from: string }) {
  const [order, setOrder] = useState(() => picks.map((_, index) => index));
  const [picked, setPicked] = useState<number | null>(null);
  if (picks.length < 3) return null;
  const middle = (order.length - 1) / 2;
  const shuffle = () => {
    setPicked(null);
    setOrder(prev => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  return <section className={styles.spread} aria-labelledby="card-spread-title" data-card-spread="" data-picked={picked === null ? undefined : ""}>
    <p className={styles.eyebrow}>다른 상담</p>
    <h2 id="card-spread-title" className={styles.title}>다음 상담, 카드 한 장으로 골라 보세요</h2>
    <p className={styles.lead}>마음이 가는 카드를 한 장 뽑으면 어떤 상담인지 보여 드려요.</p>
    <ul className={styles.fan}>
      {order.map((index, slot) => {
        const card = picks[index];
        const open = picked === index;
        const offset = slot - middle;
        return <li key={card.id} className={styles.slot}
          style={{ "--i": offset, "--lift": Math.abs(offset) } as CSSProperties}
          data-open={open ? "" : undefined} data-dimmed={picked !== null && !open ? "" : undefined}>
          <button type="button" className={styles.card} aria-pressed={open}
            aria-label={open ? `${card.name} 카드를 뽑았어요` : `${slot + 1}번째 카드 뽑기`}
            onClick={() => setPicked(open ? null : index)}>
            <span className={styles.flipper}>
              <span className={styles.back}><CardBack /></span>
              <span className={styles.front}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={card.image} alt="" width={240} height={320} loading="lazy" decoding="async" />
              </span>
            </span>
          </button>
        </li>;
      })}
    </ul>
    <div className={styles.reveal} aria-live="polite" data-cd-cross-sell={from}>
      {picked === null && <p className={styles.hint}>카드를 눌러 한 장 뽑아 보세요</p>}
      {picks.map((card, index) => <div key={card.id} className={styles.result} hidden={picked !== index}>
        <strong>{card.name}</strong>
        {card.desc && <p>{card.desc}</p>}
        <a href={card.href}>
          <span>이 상담 보기</span>
          {card.price && <small>{card.price}</small>}
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 10h13m-5.5-5.5L16 10l-5.5 5.5" />
          </svg>
        </a>
      </div>)}
    </div>
    <p className={styles.tools}>
      {picked !== null && <button type="button" onClick={shuffle}>카드 다시 섞기</button>}
      <a href="/ggulggul/services/?view=consult">모든 상담 보기</a>
    </p>
  </section>;
}
