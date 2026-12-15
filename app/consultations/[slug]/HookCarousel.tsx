'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import styles from './hook-carousel.module.css';

/** 그림 위에 얹는 HTML 대사. x·y 는 컷(4:5) 안의 왼쪽 위 기준 %, w 는 최대 너비 %. */
export type HookBubble = { text: string; speaker?: string; x: number; y: number; w?: number; kind?: 'speech' | 'chip'; tail?: 'left' | 'right'; mark?: string };
export type HookSlide = { src: string; width: number; height: number; alt: string; caption?: string; bubbles?: HookBubble[] };

/**
 * 상세 첫 화면의 웹툰 훅(2026-12-15 D4a). 서버 HTML 만으로도 가로로 넘겨 보는 스크롤 스냅 목록이고,
 * 하이드레이션 뒤에 이전·다음 버튼, 점 표시, 방향키, 슬라이드 알림이 붙는다. 자동 재생은 없다.
 * 버튼 줄은 처음부터 자리를 차지하고(visibility 만 바뀜) 레이아웃 이동을 만들지 않는다.
 */
export default function HookCarousel({ label, slides, eager = true }: { label: string; slides: HookSlide[]; eager?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [announce, setAnnounce] = useState('');
  const count = slides.length;

  const targets = useCallback(() => {
    const track = trackRef.current;
    if (!track) return [] as number[];
    const items = [...track.children] as HTMLElement[];
    const first = items[0]?.offsetLeft ?? 0;
    const max = track.scrollWidth - track.clientWidth;
    return items.map(item => Math.min(max, Math.max(0, item.offsetLeft - first)));
  }, []);

  const sync = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const left = track.scrollLeft;
    const points = targets();
    let nearest = 0;
    points.forEach((point, i) => { if (Math.abs(point - left) < Math.abs(points[nearest] - left)) nearest = i; });
    setIndex(nearest);
  }, [targets]);

  useEffect(() => {
    setReady(true);
    const track = trackRef.current;
    if (!track) return undefined;
    const onScroll = () => { cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(sync); };
    track.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    sync();
    return () => { cancelAnimationFrame(frame.current); track.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [sync]);

  const goTo = useCallback((next: number) => {
    const track = trackRef.current;
    if (!track) return;
    const to = Math.max(0, Math.min(count - 1, next));
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: targets()[to] ?? 0, behavior: reduce ? 'auto' : 'smooth' });
    setIndex(to);
    setAnnounce(`${to + 1} / ${count}`);
  }, [count, targets]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    goTo(keys[event.key]);
  };

  return <div className={styles.root} role="region" aria-roledescription="carousel" aria-label={label} data-ready={ready ? 'true' : 'false'} onKeyDown={onKeyDown}>
    <div className={styles.track} ref={trackRef} tabIndex={0} data-carousel-track="">
      {slides.map((slide, i) => <div key={slide.src} className={styles.slide} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${count}`}>
        <figure className={styles.figure}>
          <div className={styles.art}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {/* 첫 컷만 높은 우선순위(LCP). 나머지 컷도 곧바로 받되 낮은 우선순위라, 느린 망에서 넘겨도 빈 칸이 보이지 않고 첫 컷을 밀어내지 않는다. */}
            <img src={slide.src} width={slide.width} height={slide.height} alt={slide.alt} decoding="async"
              loading={eager ? 'eager' : 'lazy'} {...(eager ? { fetchPriority: i === 0 ? 'high' as const : 'low' as const } : {})} />
            {slide.bubbles?.map(bubble => <p key={bubble.text} className={bubble.kind === 'chip' ? styles.chip : styles.bubble} data-tail={bubble.tail}
              style={{ left: `${bubble.x}%`, top: `${bubble.y}%`, maxWidth: bubble.w ? `${bubble.w}%` : undefined }}>
              {bubble.speaker && <span className={styles.srOnly}>{bubble.speaker}: </span>}
              {bubble.text}{bubble.mark && <span aria-hidden="true"> {bubble.mark}</span>}
            </p>)}
          </div>
          {slide.caption && <figcaption className={styles.caption}>{slide.caption}</figcaption>}
        </figure>
      </div>)}
    </div>
    <div className={styles.controls}>
      <button type="button" className={styles.step} data-carousel-prev="" aria-label="이전 컷" disabled={!ready || index === 0} onClick={() => goTo(index - 1)}>
        <span aria-hidden="true">‹</span>
      </button>
      <ol className={styles.dots} aria-hidden="true">
        {slides.map((slide, i) => <li key={slide.src} data-carousel-dot="" aria-current={i === index ? 'true' : undefined} />)}
      </ol>
      <button type="button" className={styles.step} data-carousel-next="" aria-label="다음 컷" disabled={!ready || index === count - 1} onClick={() => goTo(index + 1)}>
        <span aria-hidden="true">›</span>
      </button>
    </div>
    <p className={styles.srOnly} aria-live="polite" aria-atomic="true">{announce}</p>
  </div>;
}
