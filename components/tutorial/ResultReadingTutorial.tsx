"use client";

import { detectPlatform, isFeatureEnabled } from "@/lib/platform/features.mjs";
import type { TutorialGuideId } from "@/lib/tutorial/tutorial-webtoons.mjs";
import TutorialWebtoon from "./TutorialWebtoon";
import styles from "./tutorial-webtoon.module.css";

/** ③ 결과 읽는 법 — 유료 결과의 요약 머리 바로 아래 한 줄. 앱인토스 화면에서는 띄우지 않는다(PDF 내보내기 제외는 호출부가 맡는다). */
export default function ResultReadingTutorial({ guide, tone, paymentSurface }: { guide: TutorialGuideId; tone?: "night"; paymentSurface?: "web" | "toss" }) {
  if (!isFeatureEnabled("resultReadingTutorial", detectPlatform({ surface: paymentSurface }))) return null;
  return (
    <div className={styles.resultSlot} data-pdf-skip="true">
      <TutorialWebtoon id="result-reading" guide={guide} tone={tone} hereHref="#cd-result-summary" />
    </div>
  );
}
