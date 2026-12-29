"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";

import HomeTeaser from "./HomeTeaser";

type Player = ComponentType<{ onExit: () => void }>;

export default function MoonriseEntry({ className }: { className: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const [Player, setPlayer] = useState<Player | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const exit = useCallback(() => {
    setPlayer(null);
    if (document.activeElement === document.body) button.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!loading) return;
    let active = true;
    const cancel = () => { active = false; setLoading(false); };
    const fail = () => { if (active) { cancel(); setFailed(true); } };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") cancel(); };
    const timer = window.setTimeout(fail, 6000);
    document.addEventListener("keydown", escape);
    document.addEventListener("visibilitychange", cancel);
    window.addEventListener("pagehide", cancel);
    import("./MoonrisePlayer").then(({ default: Movie, canOpen }) => {
      if (!active) return;
      if (canOpen()) setPlayer(() => Movie);
      else setFailed(true);
      cancel();
    }).catch(fail);
    return () => {
      active = false;
      window.clearTimeout(timer);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("visibilitychange", cancel);
      window.removeEventListener("pagehide", cancel);
    };
  }, [loading]);

  return <>
    <HomeTeaser suspended={Boolean(Player) || loading} />
    <button ref={button} type="button" className={className} aria-haspopup="dialog"
      onBlur={() => setLoading(false)}
      onClick={() => { setFailed(false); setLoading(!loading); }}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M10 2a10 10 0 1 0 11.8 13A10.5 10.5 0 0 1 10 2Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M15 3v9l7-4.5z" />
      </svg>
      {loading ? "불러오기 취소" : failed ? "소개 영상 다시 시도" : "소개 영상 보기"}
      <span>30초</span>
    </button>
    {Player && <Player onExit={exit} />}
  </>;
}
