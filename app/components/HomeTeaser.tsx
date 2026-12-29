"use client";

import { useEffect, useRef, useState } from "react";
import { ENTRY_SKIP_KEY } from "@/lib/ui/service-entry-lifecycle.mjs";
import styles from "./home-landing.module.css";

function prefersPoster() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return true;
  try { return localStorage.getItem(ENTRY_SKIP_KEY) === "1"; } catch { return false; }
}

// 음성 없는 짧은 편집본만 화면에 보일 때 불러온다. 자막·소리가 있는 본편은 MoonriseEntry에서 연다.
export default function HomeTeaser({ suspended }: { suspended: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [manual, setManual] = useState<boolean | null>(null);

  useEffect(() => {
    const film = ref.current;
    if (!film || failed || suspended) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = !("IntersectionObserver" in window);
    const pause = () => film.pause();
    const update = () => {
      if (!visible || document.hidden || !(manual ?? !prefersPoster())) return pause();
      film.muted = true;
      if (!film.hasAttribute("src")) film.src = "/assets/moonrise/moon-letter-v2.mp4";
      void film.play().catch(() => { /* 자동 재생이 막혀도 재생 버튼은 남긴다. */ });
    };
    const observer = visible ? null : new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.25;
      update();
    }, { threshold: 0.25 });
    observer?.observe(film);
    preference.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pagehide", pause);
    window.addEventListener("pageshow", update);
    update();
    return () => {
      observer?.disconnect();
      preference.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("pageshow", update);
      pause();
    };
  }, [failed, manual, suspended]);

  return <>
    <video ref={ref} width={1152} height={648} muted playsInline loop preload="none" disablePictureInPicture
      poster="/assets/moonrise/tea-table-v2.webp" aria-label="꿀꿀운세 소개. 오늘도 괜찮은 척하느라 애쓰셨지요. 여기서는 잠시 쉬어 가세요. 왜 자꾸 같은 곳에서 망설이는지, 다음 한 걸음을 함께 찾아볼게요."
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => { ref.current?.removeAttribute("src"); setFailed(true); }} />
    {!failed && <button className={styles.playback} type="button" aria-label={playing ? "미리보기 일시정지" : "미리보기 재생"}
      onClick={() => setManual(!playing)}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
        <path d={playing ? "M5 4h5v16H5zM14 4h5v16h-5z" : "M6 3v18l15-9z"} />
      </svg>
    </button>}
  </>;
}
