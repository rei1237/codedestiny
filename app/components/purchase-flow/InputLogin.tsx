"use client";

import { useEffect, useRef } from "react";
import { clearLoginWallDraft, keepLoginWallDraft, loginHrefForCurrentPage, mergeDraftShape, revealLoginWallResume, takeLoginWallDraft } from "@/app/_lib/login-wall-draft";
import { isConsultationReturn } from "@/app/consultations/story-start";

/** Keep only the form, only when the customer chooses the same-tab login link. */
export function InputLogin({ featureKey, value }: { featureKey: string; value: object }) {
  if (typeof window === "undefined") return null;
  return (
    <a href={loginHrefForCurrentPage()} className="inline-flex min-h-11 items-center underline underline-offset-4"
      onClick={() => keepLoginWallDraft(featureKey, value)}>로그인하고 작성 이어가기</a>
  );
}

/** Paid returns use the saved order and must never consume a different, unfinished form. */
export function useRestoreInput<T extends object>(
  enabled: boolean, featureKey: string, selector: string, value: T, restore: (value: T) => void,
) {
  const checked = useRef(false);
  useEffect(() => {
    if (!enabled || checked.current) return;
    checked.current = true;
    if (isConsultationReturn(window.location.search)) return;
    const draft = takeLoginWallDraft<T>(featureKey);
    if (!draft) return;
    restore(mergeDraftShape(value, draft));
    clearLoginWallDraft(featureKey);
    revealLoginWallResume(selector);
  }, [enabled, featureKey, selector, value, restore]);
}
