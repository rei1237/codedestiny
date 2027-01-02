"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import Button from "@/app/components/ds/Button/Button";
import { lockBodyScroll } from "@/app/components/ds/Sheet/sheet-lock.mjs";
import { listDestinyStoryShelf } from "@/lib/destiny-story/catalog.mjs";
import { SHELF_COPY_KO as copy, fillCopy } from "./shelf-copy";
import DestinyReadingPreview from "./DestinyReadingPreview";
import { PLAY_PACK_KEY, PLAY_PACK_KEYS } from "./play/play-copy.mjs";
import styles from "./destiny-story.module.css";

type Work = ReturnType<typeof listDestinyStoryShelf>[number];
type Phase = "opening" | "open";

const WORKS = listDestinyStoryShelf();
// app/life-book-ai/result/_components/BookOpenCover.tsx 와 같은 길이. CSS 의 dstCoverOpen 과 맞춘다.
const OPEN_ANIMATION_MS = 820;

function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 표지 한 장. 위에서 아래로 장르 띠 → 그림 → 제목 → 부제 → 안내자. 이용자 이름·생년월일은 넣지 않는다. */
function Cover({ work, eager = false }: { work: Work; eager?: boolean }) {
  const { cover } = work;
  const backdrop: CSSProperties | undefined = cover.backdrop
    ? { backgroundImage: `url(${cover.backdrop})`, backgroundPosition: cover.backdropPosition || "center" }
    : undefined;
  return (
    <span className={styles.cover} data-work={work.key}>
      <span className={styles.art} data-fit={cover.fit} style={backdrop}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 기존 webp 원본을 그대로 쓴다(영냥이 원본 변형 금지) */}
        <img
          src={cover.src} width={cover.width} height={cover.height} alt=""
          loading={eager ? "eager" : "lazy"} decoding="async" style={{ objectPosition: cover.position }}
        />
      </span>
      <span className={styles.band}>{work.genre}</span>
      <span className={styles.plate}>
        <span className={styles.coverTitle}>{work.title}</span>
        <span className={styles.coverSub}>{work.subtitle}</span>
        <span className={styles.coverGuide}>{fillCopy(copy.guideBy, { name: work.guide.name })}</span>
      </span>
      <span className={styles.spine} aria-hidden="true" />
    </span>
  );
}

export default function DestinyStoryShelf() {
  const [active, setActive] = useState<Work | null>(null);
  const [phase, setPhase] = useState<Phase>("open");
  // 플레이 스위치가 켜진 환경에서만 읽을 수 있는 작품을 연다. 꺼져 있으면 코드 없는 404 가 오고, 켜져 있으면 401(비로그인)이나 코드 있는 응답이 온다.
  const [playable, setPlayable] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void fetch("/api/destiny-story/sessions/none", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!cancelled) setPlayable(response.status === 401 || response.ok || (response.status === 404 && Boolean(data?.code)));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const canRead = (work: Work) => playable && PLAY_PACK_KEYS.includes(work.key);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const skipRef = useRef<HTMLButtonElement | null>(null);
  const leafRef = useRef<HTMLDivElement | null>(null);

  const openWork = (work: Work, trigger: HTMLButtonElement) => {
    triggerRef.current = trigger;
    setPhase(prefersReducedMotion() ? "open" : "opening");
    setActive(work);
  };

  const finishOpening = useCallback(() => setPhase("open"), []);
  const requestClose = useCallback(() => dialogRef.current?.close(), []);

  // Esc·닫기 버튼·바깥 누르기 모두 dialog 의 close 이벤트 하나로 모인다.
  const handleClosed = useCallback(() => {
    setActive(null);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!active || !dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    const release = lockBodyScroll();
    return () => {
      release();
      if (dialog.open) dialog.close();
    };
  }, [active]);

  useEffect(() => {
    if (!active) return undefined;
    if (phase === "open") {
      // 펼친 뒤에는 소개 글 처음부터 읽게 한다.
      leafRef.current?.focus();
      return undefined;
    }
    // 키보드 사용자가 가장 먼저 닿는 곳이 "바로 보기"여야 한다.
    skipRef.current?.focus();
    const timer = window.setTimeout(finishOpening, OPEN_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [active, phase, finishOpening]);

  const handleBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) requestClose();
  };

  return (
    <main className={styles.page} lang="ko" data-cd-no-trans data-destiny-story="shelf">
      <header className={styles.head}>
        <p className={styles.kicker}>{copy.kicker}</p>
        <h1 className={styles.title}>{copy.title}</h1>
        <p className={styles.lead}>{copy.lead}</p>
      </header>

      <ul className={styles.shelf} aria-label={copy.shelfLabel}>
        {WORKS.map((work, index) => (
          <li key={work.key} className={styles.slot}>
            <button
              type="button" className={styles.book} aria-haspopup="dialog" data-story-key={work.key}
              aria-label={fillCopy(copy.openAria, { title: work.title })}
              onClick={(event) => openWork(work, event.currentTarget)}
            >
              <Cover work={work} eager={index < 4} />
            </button>
            <p className={styles.status} data-open={canRead(work) || undefined}>{canRead(work) ? copy.statusOpen : copy.statusComing}</p>
          </li>
        ))}
      </ul>

      <DestinyReadingPreview />

      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- 바깥 누르기는 보조 수단이다. 키보드는 Esc 와 닫기 버튼으로 닫는다. */}
      <dialog
        ref={dialogRef} className={styles.dialog} data-phase={phase} aria-labelledby="destiny-story-open-title"
        onClose={handleClosed} onClick={handleBackdrop}
      >
        {active ? (
          <div className={styles.opened} data-work={active.key}>
            <div className={styles.leaf} ref={leafRef} tabIndex={-1}>
              <p className={styles.leafKicker}>{copy.pageKicker}</p>
              <h2 className={styles.leafTitle} id="destiny-story-open-title">{active.title}</h2>
              <p className={styles.leafSub}>{active.subtitle}</p>
              {canRead(active)
                ? <p className={styles.leafStatus}><b>{copy.statusOpen}</b>{copy.openNote}</p>
                : <p className={styles.leafStatus}><b>{copy.statusComing}</b>{copy.comingNote}</p>}
              <dl className={styles.facts}>
                <div><dt>{copy.setting}</dt><dd>{active.setting}</dd></div>
                <div><dt>{copy.guide}</dt><dd>{active.guide.name}</dd></div>
                <div><dt>{copy.stage}</dt><dd>{active.stage}</dd></div>
              </dl>
              <h3 className={styles.leafLabel}>{copy.synopsis}</h3>
              <p className={styles.leafBody}>{active.synopsis}</p>
              <div className={styles.memo}>
                <h3 className={styles.leafLabel}>{copy.fortune}</h3>
                <p className={styles.leafBody}>{active.fortuneLink}</p>
              </div>
              {canRead(active) ? <Button tier="primary" size="lg" block href={active.key === PLAY_PACK_KEY ? "/destiny-story/play/" : `/destiny-story/play/?pack=${active.key}`} data-story-open>{copy.openCta}</Button> : null}
              <Button tier="secondary" block onClick={requestClose}>{copy.close}</Button>
            </div>
            {phase === "opening" ? (
              <>
                <div className={styles.flap} aria-hidden="true"><Cover work={active} eager /></div>
                <button ref={skipRef} type="button" className={styles.skip} aria-label={copy.skipAria} onClick={finishOpening}>
                  {copy.skip}
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </main>
  );
}
