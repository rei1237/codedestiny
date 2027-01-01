"use client";

import { useEffect, useRef, useState } from "react";

/** Keep the reading size local to the current report, even when opened in a sheet. */
export default function MoonReadingSize() {
  const control = useRef<HTMLButtonElement>(null);
  const [large, setLarge] = useState(false);

  useEffect(() => {
    const scope = control.current?.closest<HTMLElement>("[data-moon-theme]");
    if (!scope || !large) return;
    scope.dataset.moonSize = "large";
    return () => { delete scope.dataset.moonSize; };
  }, [large]);

  return (
    <button
      ref={control}
      type="button"
      className="moon-reading-size"
      aria-label="큰 글씨"
      aria-pressed={large}
      onClick={() => setLarge(value => !value)}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 18 7 5l5 13M4 14h6M13 18l4-10 4 10m-6-3h4" />
      </svg>
      {large ? "기본 크기" : "글자 키우기"}
    </button>
  );
}
