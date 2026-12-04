"use client";

import Image from "next/image";

import { useFeedbackCopy } from "../_lib/copy";
import { INK, INK_MUTED } from "../_lib/styles";

export default function FeedbackHero() {
  const copy = useFeedbackCopy();
  return (
    <header className="flex items-center justify-between gap-4 border-b border-[var(--cd-line-strong)] pb-5 sm:pb-6">
      <div className="min-w-0">
        <h1 className={`font-display text-[clamp(1.75rem,5vw,2.5rem)] leading-tight tracking-tight ${INK}`}>{copy.heroTitle}</h1>
        <p className={`mt-2 max-w-[52ch] text-base leading-relaxed ${INK_MUTED}`}>{copy.heroDescription}</p>
      </div>
      <Image
        src="/images/home/illustrated/yeoni-character-320.webp"
        alt={copy.heroImageAlt}
        width={88}
        height={88}
        unoptimized
        className="h-16 w-16 shrink-0 object-contain sm:h-[88px] sm:w-[88px]"
      />
    </header>
  );
}
