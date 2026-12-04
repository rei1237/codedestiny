"use client";

import { useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, CircleHelp, Home } from "lucide-react";

import { hardNavigateToShellHome } from "@/lib/navigation/shellHome";
import { useFeedbackCopy } from "../_lib/copy";
import { GHOST_BUTTON } from "../_lib/styles";

/**
 * 제보실 전용 상단 내비.
 *
 * 공용 FeatureBackHomeNav 는 `bg-slate-950/62 text-white` 로 어두운 기능 페이지 전용이다.
 * 다른 몰입형 라우트는 전부 다크 배경이지만 이 화면만 밝은 크림 배경이라 뒤로가기 버튼이
 * 배경에 묻혔다. 공용 컴포넌트를 고치면 나머지 몰입형 페이지가 함께 바뀌므로
 * `/feedback` 을 FEATURE_NAV_SELF_MANAGED_ROUTES 에 넣고 여기서 밝은 배경용으로 그린다.
 */
export default function FeedbackTopNav() {
  const copy = useFeedbackCopy();
  const goBack = useCallback(() => {
    if (typeof window === "undefined") return;
    // 히스토리가 없으면(새 탭·딥링크) 홈으로. 홈은 정적 셸이라 문서 로드로 보낸다.
    if (window.history.length <= 1) {
      hardNavigateToShellHome();
      return;
    }
    const startPath = `${window.location.pathname}${window.location.search}`;
    window.history.back();
    // SPA 라우팅이라 back 이 먹히지 않는 경우가 있어 짧게 확인 후 홈으로 폴백한다.
    window.setTimeout(() => {
      if (`${window.location.pathname}${window.location.search}` === startPath) hardNavigateToShellHome();
    }, 240);
  }, []);

  const buttonClass = `${GHOST_BUTTON} !px-3`;

  return (
    <nav aria-label={copy.topNavAriaLabel} className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={goBack} className={`${buttonClass} min-w-11 px-3`} aria-label={copy.backButtonAriaLabel}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        <span className="hidden sm:inline">{copy.backButtonLabel}</span>
      </button>
      <Link href="/contact/" prefetch={false} className={buttonClass}>
        <CircleHelp aria-hidden="true" className="h-4 w-4" />
        {copy.supportButtonLabel}
      </Link>
      <button type="button" onClick={() => hardNavigateToShellHome()} className={buttonClass}>
        <Home aria-hidden="true" className="h-4 w-4" />
        {copy.homeButtonLabel}
      </button>
    </nav>
  );
}
