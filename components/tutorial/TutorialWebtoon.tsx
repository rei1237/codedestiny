"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";
import Button from "@/app/components/ds/Button/Button";
import { useTPick } from "@/lib/i18n/useT";
import { TUTORIAL_NAMESPACE, resolveTutorial, tutorialSeenKey, type TutorialArt, type TutorialGuideId, type TutorialId } from "@/lib/tutorial/tutorial-webtoons.mjs";
import koDictionary from "@/public/i18n/ko/tutorial.json";
import styles from "./tutorial-webtoon.module.css";

/**
 * 튜토리얼 웹툰 뷰어 — 접힌 한 줄을 누르면 컷이 세로로 펼쳐진다.
 *
 * - mode="auto": 처음 온 사람에게만 한 줄이 보인다. 펼치거나 닫으면 `cd:tutorial:<id>:seen` 에 남겨 다음 방문부터 숨긴다.
 *   이미 본 사람은 서버가 그린 한 줄을 첫 그리기 전에 인라인 스크립트로 감춘다(잠깐 보였다 사라지며 아래를 밀지 않게).
 * - mode="replay": 도움말 화면용. 본 기록과 상관없이 늘 보이고, 건너뛰기는 접기만 한다.
 * - 접힌 동안에는 컷을 그리지 않아 그림을 받지 않는다. 말풍선 글은 그림에 굽지 않고 `tutorial` 사전에서 읽는다.
 */
export type TutorialWebtoonProps = {
  id: TutorialId;
  /** 안내자. 이 안내가 받지 않는 안내자면 기본 안내자로 바뀐다. */
  guide?: TutorialGuideId;
  /** 깊이 선택이 없는 상품이면 참: 깊이 문장을 뺀 문구를 쓴다(상담 진행 안내만 해당). */
  noDepth?: boolean;
  mode?: "auto" | "replay";
  tone?: "night";
  /** 지금 화면 안에서 이어 갈 곳. 문자열이면 그 주소로 가고, null 이면 마지막 버튼이 안내를 접기만 한다. 생략하면 정의의 기본 주소로 간다. */
  hereHref?: string | null;
  className?: string;
};

const memorySeen = new Set<string>();
const listeners = new Set<() => void>();

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

function readSeen(key: string) {
  if (memorySeen.has(key)) return true;
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function markSeen(key: string) {
  memorySeen.add(key);
  try {
    window.localStorage.setItem(key, "1");
  } catch {
    // 저장이 막힌 브라우저에서는 이번 방문 동안만 기억한다.
  }
  listeners.forEach((notify) => notify());
}

function koText(key: string): string {
  let node: unknown = koDictionary.tutorial;
  for (const part of key.split(".")) {
    node = node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined;
  }
  return typeof node === "string" ? node : "";
}

const noop = () => () => {};
/** 서버가 그린 한 줄을 첫 그리기 전에 감춘다. 저장소가 막혀 있으면 그대로 둔다(React 판정과 같다). */
const hideSeenScript = (key: string) => `try{if(localStorage.getItem(${JSON.stringify(key)})==="1")document.currentScript.parentElement.style.display="none"}catch(e){}`;

const percent = (value: number) => `${Math.round(value * 10000) / 100}%`;

function CutArt({ art }: { art: TutorialArt }) {
  const crop = art.crop;
  return (
    <span className={styles.art} style={{ aspectRatio: `${crop ? crop.width : art.width} / ${art.height}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기의 기존 webp 를 그대로 쓴다 */}
      <img
        src={art.src}
        width={art.width}
        height={art.height}
        alt=""
        loading="lazy"
        decoding="async"
        style={crop ? { width: percent(art.width / crop.width), marginLeft: `-${percent(crop.x / crop.width)}` } : undefined}
      />
    </span>
  );
}

export default function TutorialWebtoon({ id, guide, noDepth, mode = "auto", tone, hereHref, className }: TutorialWebtoonProps) {
  const tutorial = resolveTutorial(id, guide, { noDepth });
  const seenKey = tutorialSeenKey(id);
  // 서버와 첫 그리기는 "아직 안 봄"으로 맞춘다(처음 온 사람 화면이 밀리지 않게). 본 사람은 하이드레이션 뒤에 사라진다.
  const seen = useSyncExternalStore(subscribe, () => readSeen(seenKey), () => false);
  // 서버 그리기와 하이드레이션 첫 패스에서만 참이다. 클라이언트에서 새로 그릴 때는 스크립트가 실행되지 않으므로 넣지 않는다.
  const serverPass = useSyncExternalStore(noop, () => false, () => true);
  const [open, setOpen] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const panelId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pick = useTPick(TUTORIAL_NAMESPACE, "ko");

  if (!tutorial) return null;
  const auto = mode === "auto";
  if (auto && (dismissed || (seen && !engaged))) return null;

  const t = (key: string) => {
    const source = koText(key);
    return pick(`${TUTORIAL_NAMESPACE}.${key}`, source) || source;
  };
  const title = t(tutorial.titleKey);
  const guideName = t(tutorial.guideNameKey);

  const collapse = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };
  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setEngaged(true);
    if (auto) markSeen(seenKey);
  };
  const dismiss = () => {
    // 한 줄이 통째로 사라지므로, 키보드 포커스를 바로 다음 조작 요소로 넘긴다(BODY 로 떨어지지 않게).
    const root = toggleRef.current?.closest("[data-tutorial-webtoon]");
    const focusable = Array.from(document.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex=\"-1\"])"));
    const next = root ? focusable.find((el) => !root.contains(el) && (root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) && el.offsetParent !== null) : undefined;
    markSeen(seenKey);
    setDismissed(true);
    next?.focus({ preventScroll: true });
  };
  const skip = () => {
    if (auto) dismiss();
    else collapse();
  };

  const inline = hereHref !== undefined;
  const ctaLabel = t(inline ? tutorial.hereLabelKey : tutorial.cta.labelKey);
  const ctaHref = inline ? hereHref : tutorial.cta.href;

  return (
    <div
      className={className ? `${styles.root} ${className}` : styles.root}
      data-tutorial-webtoon={tutorial.id}
      data-tutorial-guide={tutorial.guide}
      data-open={open ? "true" : "false"}
      data-cd-theme={tone === "night" ? "night" : undefined}
      suppressHydrationWarning
    >
      {auto && serverPass && <script dangerouslySetInnerHTML={{ __html: hideSeenScript(seenKey) }} />}
      <div className={styles.bar}>
        <button ref={toggleRef} type="button" className={styles.toggle} aria-expanded={open} aria-controls={panelId} onClick={toggle}>
          <span className={styles.mark} aria-hidden="true" />
          <span className={styles.label}>{t(tutorial.bannerKey)}</span>
        </button>
        {auto && (
          <button type="button" className={styles.dismiss} aria-label={t("ui.dismiss")} onClick={dismiss}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
          </button>
        )}
      </div>
      <div id={panelId} className={styles.panel} role="region" aria-label={title} hidden={!open}>
        {open && (
          <>
            <div className={styles.head}>
              <p className={styles.title}>{title}</p>
              <button type="button" className={styles.skip} onClick={skip}>{t("ui.skip")}</button>
            </div>
            <ol className={styles.cuts}>
              {tutorial.cuts.map((cut) => (
                <li key={cut.id} className={styles.cut} data-art={cut.art ? "scene" : "none"}>
                  <figure>
                    {cut.art && <CutArt art={cut.art} />}
                    <figcaption className={styles.line}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기의 기존 webp 를 그대로 쓴다 */}
                      <img className={styles.face} src={tutorial.portrait.src} width={tutorial.portrait.width} height={tutorial.portrait.height} alt="" loading="lazy" decoding="async" />
                      <p className={styles.bubble}><b>{guideName}</b>{t(cut.textKey)}</p>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ol>
            <div className={styles.foot}>
              {ctaHref
                ? <Button tier="secondary" block href={ctaHref}>{ctaLabel}</Button>
                : <Button tier="secondary" block onClick={collapse}>{ctaLabel}</Button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
