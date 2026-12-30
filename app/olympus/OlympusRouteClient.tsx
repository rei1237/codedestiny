"use client";

import dynamic from "next/dynamic";
import { useState, type ComponentType } from "react";
import { getAuthState, refreshAuth } from "@/app/_lib/auth-store";
import { useReadingAccess } from "@/app/_lib/use-reading-access";
import { packPaidResumeArg, unpackPaidResumeArg, usePaidResume } from "@/app/hooks/usePaidResume";
import { useAccessStore } from "@/app/providers/UnlockProvider";
import { restoreManualInput, unlockManualReading } from "./manual-access.mjs";

const FEATURE_KEY = "olympus-fc";

type ManualInput = { name: string; date: string; time: string };
type ManualAccess = {
  price: string | null;
  unlock: (input: ManualInput) => Promise<{ ok: boolean; code?: string; message?: string }>;
  resumed: ManualInput | null;
};

const OlympusVIPLounge = dynamic(() => import("../../OlympusVIPLounge"), { ssr: false }) as ComponentType<{
  manualAccess: ManualAccess;
}>;

async function isSignedIn() {
  if (!getAuthState().authReady) await refreshAuth({ silent: true });
  return Boolean(getAuthState().user);
}

/** 직접 입력도 타일과 같은 상품이다. 무료 기간이 끝나면 여기서 이용 확인을 붙인다. */
export default function OlympusRouteClient() {
  const store = useAccessStore();
  const { free, label, start } = useReadingAccess(FEATURE_KEY);
  const [resumed, setResumed] = useState<ManualInput | null>(null);
  // 모바일 결제는 페이지를 떠났다 돌아온다. 이용 확인을 다시 타지 않고 입력값으로 바로 계산한다.
  const buildResume = usePaidResume(FEATURE_KEY, (args) => {
    const input = restoreManualInput(unpackPaidResumeArg(args.input));
    if (!input) return false;
    setResumed(input);
    return true;
  });
  const unlock = (input: ManualInput) => unlockManualReading({
    featureKey: FEATURE_KEY,
    store,
    isSignedIn,
    checkout: () => start({
      reason: "올림푸스 신탁",
      guest: true,
      resume: () => buildResume({ input: packPaidResumeArg(input) }),
    }),
  });
  return <OlympusVIPLounge manualAccess={{ price: free ? null : label || null, unlock, resumed }} />;
}
