"use client";

import { useSyncExternalStore } from "react";
import { detectPlatform, isFeatureEnabled } from "@/lib/platform/features.mjs";
import TutorialWebtoon from "./TutorialWebtoon";

const subscribe = () => () => {};
const readEnabled = () => isFeatureEnabled("passPaymentTutorial", detectPlatform());

/** ④ 이용권과 결제 안내 — 결제창을 열기 전 화면의 가격 근처 한 줄. 이용권을 살 수 있는 웹에서만 띄운다. */
export default function PassPaymentTutorial({ tone, className }: { tone?: "night"; className?: string }) {
  // 앱 WebView 에서 웹 번들이 열릴 수 있어, 서버 그리기와 어긋나지 않게 저장소 훅으로 읽는다.
  const enabled = useSyncExternalStore(subscribe, readEnabled, readEnabled);
  if (!enabled) return null;
  return <TutorialWebtoon id="pass-payment" tone={tone} className={className} />;
}
