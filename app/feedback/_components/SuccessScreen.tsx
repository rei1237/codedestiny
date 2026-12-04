"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleCheck, Copy, Home, PenLine } from "lucide-react";

import { hardNavigateToShellHome } from "@/lib/navigation/shellHome";
import type { SubmittedFeedback } from "../_lib/api";
import { useFeedbackCopy } from "../_lib/copy";
import { CTA_BUTTON, GHOST_BUTTON, GLASS_CARD, INK, INK_MUTED } from "../_lib/styles";

interface SuccessScreenProps {
  submitted: SubmittedFeedback;
  onWriteAnother: () => void;
}

export default function SuccessScreen({ submitted, onWriteAnother }: SuccessScreenProps) {
  const copy = useFeedbackCopy();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => { headingRef.current?.focus(); }, []);

  const copyTicket = async () => {
    try {
      await navigator.clipboard.writeText(submitted.ticketNo);
      setCopied(true);
    } catch {
      // 클립보드 권한이 없으면 화면에서 접수 번호를 직접 복사할 수 있다.
    }
  };

  return (
    <section aria-labelledby="feedback-receipt-heading" className={GLASS_CARD + " px-5 py-7 sm:px-8"}>
      <div className="flex items-center gap-2.5">
        <CircleCheck aria-hidden="true" className="h-6 w-6 shrink-0 text-[var(--cd-accent)]" />
        <h2 id="feedback-receipt-heading" ref={headingRef} tabIndex={-1} className={INK + " text-2xl font-bold focus:outline-none"}>
          {copy.successTitle}
        </h2>
      </div>

      {submitted.ticketNo && (
        <div className="mt-4 flex max-w-sm items-center justify-between gap-3 rounded-xl border border-[var(--cd-line-strong)] bg-[var(--cd-surface-quiet)] px-4 py-3">
          <div className="min-w-0">
            <p className={INK_MUTED + " text-sm font-bold"}>{copy.ticketNoLabel}</p>
            <p className={INK + " break-all text-lg font-bold tabular-nums"}>{submitted.ticketNo}</p>
          </div>
          <button
            type="button"
            onClick={copyTicket}
            aria-label={copy.ticketCopyAriaLabel}
            className={GHOST_BUTTON + " w-11 shrink-0 !px-0"}
          >
            {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
          </button>
        </div>
      )}

      <p className={INK_MUTED + " mt-4 max-w-[52ch] text-base leading-relaxed"}>{copy.successBody}</p>
      <p className={INK_MUTED + " mt-2 text-sm"}>{copy.responseTimeNote}</p>

      <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row">
        <button type="button" onClick={onWriteAnother} className={CTA_BUTTON + " w-full sm:w-auto"}>
          <PenLine aria-hidden="true" className="h-4 w-4" />
          {copy.writeAnotherButton}
        </button>
        <button type="button" onClick={() => hardNavigateToShellHome()} className={GHOST_BUTTON + " w-full sm:w-auto"}>
          <Home aria-hidden="true" className="h-4 w-4" />
          {copy.goHomeButton}
        </button>
      </div>
    </section>
  );
}
