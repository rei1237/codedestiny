"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getAuthState, subscribeAuth } from "../_lib/auth-store";
import { getUserAccessSnapshot, subscribeUserAccess } from "../_lib/user-session-cache";
import { isPaidAttemptInProgress } from "../_lib/paid-attempt-session";
import { legacyHomeTarget } from "@/lib/navigation/legacy-home-target.mjs";
import { ENTRY_SKIP_KEY } from "@/lib/ui/service-entry-lifecycle.mjs";
import { captionAt, film, opening, story } from "@/lib/marketing/moonrise-copy.mjs";
import { detectPlatform, isFeatureEnabled } from "@/lib/platform/features.mjs";
import "@/styles/fonts-yeongnyangi.css";
import styles from "./moonrise.module.css";

// 세로 화면은 4:5, 가로 화면은 16:9 판을 받는다. 비율은 moonrise.module.css 의 같은 미디어 조건과 맞춘다.
const movies = { tall: "/assets/moonrise/moonrise-v3-tall.mp4", wide: "/assets/moonrise/moonrise-v3-wide.mp4" };
const portrait = "(orientation: portrait)";
const motion = "(prefers-reduced-motion: reduce)";

export function canOpen(own?: HTMLDialogElement) {
  const { pathname, search, hash } = window.location;
  const runtime = window as Window & { __CD_PAYMENT_PROCESSING__?: boolean };
  const auth = getAuthState();
  if (document.hidden || pathname !== "/" || (hash && !document.getElementById(hash.slice(1))) || !isFeatureEnabled("moonriseCutscene", detectPlatform())) return false;
  if (legacyHomeTarget(search) || new URLSearchParams(search).has("question")) return false;
  if (runtime.__CD_PAYMENT_PROCESSING__ || isPaidAttemptInProgress() || auth.isLoggingIn ||
      auth.status === "authenticating" || auth.status === "refreshing" ||
      getUserAccessSnapshot().profileStatus === "loading") return false;
  const layers = 'dialog[open], [aria-modal="true"], .cd-direct-payment-modal, [data-draw-root]:not([data-draw-state="idle"])';
  return !Array.from(document.querySelectorAll(layers)).some(el => el !== own && el.getClientRects().length > 0);
}

function prefersText() {
  if (window.matchMedia(motion).matches ||
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return true;
  try { return window.localStorage.getItem(ENTRY_SKIP_KEY) === "1"; } catch { return false; }
}

export default function MoonrisePlayer({ onExit }: { onExit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const enter = useRef<HTMLButtonElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(() => !prefersText());
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const progress = useRef<HTMLDivElement>(null);
  const [elapsed, setElapsed] = useState(0);
  const [caption, setCaption] = useState("");

  function updateTime(seconds: number) {
    setCaption(captionAt(seconds));
    setElapsed(Math.floor(seconds));
    progress.current?.style.setProperty("--played", Math.min(1, seconds / film.seconds) * 100 + "%");
  }

  useEffect(() => {
    const panel = dialog.current!;
    const player = video.current!;
    if (!canOpen() || !panel.showModal) { onExit(); return; }
    panel.showModal();
    const exit = () => {
      player.pause();
      if (panel.open) panel.close();
      onExit();
    };
    const check = () => { if (panel.open && !canOpen(panel)) exit(); };
    const preference = window.matchMedia(motion);
    const offAuth = subscribeAuth(check);
    const offAccess = subscribeUserAccess(check);
    const observer = new MutationObserver(check);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "aria-modal"] });
    window.addEventListener("pagehide", exit);
    window.addEventListener("hashchange", check);
    window.addEventListener("cd:critical-operation-state", check);
    document.addEventListener("visibilitychange", check);
    preference.addEventListener("change", exit);
    return () => {
      observer.disconnect();
      offAuth();
      offAccess();
      preference.removeEventListener("change", exit);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("cd:critical-operation-state", check);
      window.removeEventListener("hashchange", check);
      window.removeEventListener("pagehide", exit);
      if (panel.open) panel.close();
    };
  }, [onExit]);

  useEffect(() => {
    if (!dialog.current?.open || !started || failed) return;
    const player = video.current!;
    let active = true;
    let id = 0;
    const frame: VideoFrameRequestCallback = (_, { mediaTime }) => {
      updateTime(mediaTime);
      id = player.requestVideoFrameCallback(frame);
    };
    if ("requestVideoFrameCallback" in HTMLVideoElement.prototype) id = player.requestVideoFrameCallback(frame);
    setWaiting(true);
    const movie = window.matchMedia(portrait).matches ? movies.tall : movies.wide;
    player.src = movie;
    player.play().catch(() => {
      if (active && player.paused) { setPaused(true); setWaiting(false); }
    });
    return () => {
      active = false;
      player.cancelVideoFrameCallback?.(id);
      player.pause();
      player.removeAttribute("src");
      player.load();
    };
  }, [started, failed]);

  useEffect(() => {
    if (failed && dialog.current?.open && canOpen(dialog.current)) enter.current?.focus();
    if (!waiting || failed) return;
    const timer = window.setTimeout(() => setFailed(true), 8000);
    return () => window.clearTimeout(timer);
  }, [waiting, failed]);

  const close = () => { video.current?.pause(); dialog.current?.close(); };
  const toggle = () => {
    const player = video.current!;
    if (!started) setStarted(true);
    else if (player.paused) player.play().catch(error => {
      if (error.name !== "AbortError") setFailed(true);
    });
    else player.pause();
  };
  const showStory = !started || failed;
  return createPortal(
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="moonrise-title" aria-describedby="moonrise-story"
      onCancel={e => { e.preventDefault(); close(); }} onClose={e => { if (!e.currentTarget.open) onExit(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className={styles.film}>
        <header>
          <h2 id="moonrise-title">{opening.title}</h2>
          <button type="button" className={styles.close} onClick={close} aria-label={opening.close}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </button>
        </header>
        <div className={styles.frame}>
          <video ref={video} playsInline muted={muted} preload="none" aria-hidden="true" disablePictureInPicture
            onTimeUpdate={e => { if (!("requestVideoFrameCallback" in HTMLVideoElement.prototype)) updateTime(e.currentTarget.currentTime); }}
            onPlaying={() => { setWaiting(false); setPaused(false); }}
            onWaiting={() => setWaiting(true)} onPause={() => { setPaused(true); setWaiting(false); }}
            onError={() => setFailed(true)} onEnded={close} />
          <div id="moonrise-story" className={showStory ? styles.story : styles.hidden}>
            {failed && <p role="alert">{opening.error}</p>}
            {story.map(line => <p key={line}>{line}</p>)}
          </div>
          {!showStory && waiting && <span role="status" className={styles.waiting}>{opening.loading}</span>}
        </div>
        <footer>
          <div className={styles.caption} aria-hidden="true">
            {!showStory && caption.split("\n").map((line, index) => <span key={line} className={index ? styles.sub : undefined}>{line}</span>)}
          </div>
          {!failed && <div ref={progress} className={styles.timeline} aria-hidden="true">
            <span>0:{String(elapsed).padStart(2, "0")}</span>
            <div className={styles.track}><i /></div>
            <span>0:{film.seconds}</span>
          </div>}
          <div className={styles.controls}>
            {!failed && <>
              <button type="button" className={styles.play} onClick={toggle}
                aria-label={!started || paused ? opening.play : opening.pause}>
                <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  {!started || paused ? <path d="M5 2.8q0-1 1-.5l11 7q1 .7 0 1.4l-11 7q-1 .5-1-.5Z"/> :
                    <><rect x="4" y="2.5" width="4" height="15" rx="1.2"/><rect x="12" y="2.5" width="4" height="15" rx="1.2"/></>}
                </svg>
              </button>
              <button type="button" className={styles.sound} onClick={() => setMuted(!muted)}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                  <path d="M2.5 8.5H6L12 4v16l-6-4.5H2.5Z" />
                  <path d={muted ? "m16.5 9.5 5 5m0-5-5 5" : "M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"} />
                </svg>
                {muted ? opening.unmute : opening.mute}
              </button>
            </>}
            <button ref={enter} type="button" className={styles.enter} onClick={close}>
              {opening.enter}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 12h18m-6-6 6 6-6 6" /></svg>
            </button>
          </div>
        </footer>
      </div>
    </dialog>, document.body);
}
