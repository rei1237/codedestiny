import type { Metadata } from "next";

import FeedbackRouteClient from "./FeedbackRouteClient";

// 제보를 제출하려면 로그인해야 하므로 검색에 노출하지 않는다.
// 🔴 noindex 로 두는 대신 사이트맵·STATIC_CANONICAL_ROUTES·CONTENT_EXACT_PATHS 어디에도
//    넣지 않는다. app/robots.ts disallow 에도 넣지 않는다 — robots 로 막으면 이 noindex 를
//    크롤러가 읽을 수조차 없다.
export const metadata: Metadata = {
  title: "버그 제보실 | 꿀꿀 운세 · 영냥이",
  description: "꿀꿀 운세와 영냥이에서 발견한 오류나 사용 중 불편했던 점을 제보해 주세요.",
  alternates: { canonical: "/feedback" },
  robots: { index: false, follow: false },
};

export default function FeedbackPage() {
  return <FeedbackRouteClient />;
}
