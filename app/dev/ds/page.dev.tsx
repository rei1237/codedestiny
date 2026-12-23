import type { Metadata } from "next";
import DsDemo from "./DsDemo";

// 개발 전용: 공통 컴포넌트(app/components/ds) 14종을 네 테마에서 확인하는 화면. 기존 기능에 연결하지 않는다.
// 프로덕션 빌드에서는 404 이고 색인·사이트맵 대상이 아니다.
export const metadata: Metadata = { title: "공통 컴포넌트 확인", robots: { index: false, follow: false } };

export default function DsDemoPage() {
  return <DsDemo />;
}
