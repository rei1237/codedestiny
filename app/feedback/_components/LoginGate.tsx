"use client";

import { LogIn } from "lucide-react";

import { useFeedbackCopy } from "../_lib/copy";
import { GHOST_BUTTON, INK, INK_MUTED } from "../_lib/styles";

interface LoginGateProps {
  onLogin: () => void;
}

export default function LoginGate({ onLogin }: LoginGateProps) {
  const copy = useFeedbackCopy();

  return (
    // 차단이 아니라 안내다 — 폼은 그대로 쓸 수 있고 로그인은 제출 시점에만 필요하다.
    <div className="flex flex-col items-start gap-3 border-t border-[var(--cd-line-strong)] pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className={`text-[14px] font-bold ${INK}`}>{copy.loginGateTitle}</p>
        <p className={`mt-1 max-w-[46ch] text-[13px] leading-relaxed ${INK_MUTED}`}>
          {copy.loginGateBody}
        </p>
      </div>
      <button type="button" onClick={onLogin} className={`${GHOST_BUTTON} shrink-0`}>
        <LogIn aria-hidden="true" className="h-4 w-4" />
        {copy.loginGateButton}
      </button>
    </div>
  );
}
