"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { notCollectedList, type EnvEntry } from "../_lib/environment";
import { useFeedbackCopy } from "../_lib/copy";
import { ACCENT, INK, INK_MUTED } from "../_lib/styles";

interface EnvironmentPanelProps {
  entries: EnvEntry[];
  enabled: boolean;
  onToggle: (next: boolean) => void;
}

/**
 * 수집 고지 패널.
 *
 * 🔴 여기 렌더되는 목록과 실제로 서버에 전송되는 배열은 collectEnvironment() 가 만든
 *    같은 객체다. 두 곳을 따로 만들지 않기 때문에 고지와 전송 내용이 어긋날 수 없다.
 */
export default function EnvironmentPanel({ entries, enabled, onToggle }: EnvironmentPanelProps) {
  const copy = useFeedbackCopy();
  return (
    <div className="rounded-2xl border border-[rgba(216,63,120,0.14)] bg-white/50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onToggle(event.target.checked)}
          aria-describedby="cd-feedback-environment-note"
          className="h-[18px] w-[18px] shrink-0 accent-[var(--cd-accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cd-focus-ring)]"
        />
        <span className={`text-sm font-bold ${INK}`}>{copy.envToggleLabel}</span>
      </label>

      <p id="cd-feedback-environment-note" className={`text-sm leading-relaxed ${INK_MUTED}`} aria-live="polite">
        {enabled ? (
          <>
            {copy.envIntroPrefix}
            <strong className={`font-bold ${INK}`}>{copy.envIntroStrong}</strong>
            {copy.envIntroSuffix}
          </>
        ) : copy.envDisabledNote}
      </p>

      <details className="group mt-1">
        <summary
          className={`inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-bold ${ACCENT} focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--cd-focus-ring)]`}
        >
          {copy.envDetailsSummary}
          <ChevronDown aria-hidden="true" className="h-4 w-4 group-open:rotate-180" />
        </summary>

        <div className="mt-3 space-y-4">
          <div>
            <p className={`mb-2 text-[12px] font-bold ${INK}`}>{copy.envSentTitle}</p>
            <dl className="space-y-1.5">
              {entries.map((entry) => (
                <div key={entry.key} className="flex flex-wrap gap-x-3 gap-y-0.5 text-[12px]">
                  <dt className={`min-w-[104px] shrink-0 ${INK_MUTED}`}>{entry.label}</dt>
                  <dd className={`min-w-0 break-all ${INK}`}>{entry.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <p className={`mb-2 text-[12px] font-bold ${INK}`}>{copy.envNotCollectedTitle}</p>
            <ul className={`list-inside list-disc space-y-1 text-[12px] ${INK_MUTED}`}>
              {notCollectedList(copy).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <p className={`text-[12px] ${INK_MUTED}`}>
            {copy.envPrivacyPrefix}
            <Link
              href="/privacy/"
              className={`font-bold underline underline-offset-2 ${ACCENT}`}
            >
              {copy.envPrivacyLinkText}
            </Link>
            {copy.envPrivacySuffix}
          </p>
        </div>
      </details>
    </div>
  );
}
