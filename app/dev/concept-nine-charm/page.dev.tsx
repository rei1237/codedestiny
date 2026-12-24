import type { Metadata } from "next";
import ConceptDemo from "./ConceptDemo";

// 개발 전용: 화면 스위치(lib/concept-consult/flags.mjs)가 꺼져 있어도 홀림 사주 상품·결과 화면을 확인한다.
// 상담 창구는 mock 이다(서버·LLM 호출 없음). 프로덕션 빌드에서는 404 이고 색인·사이트맵 대상이 아니다.
export const metadata: Metadata = { title: "홀림 사주 화면 확인", robots: { index: false, follow: false } };

export default function ConceptDemoPage() {
  return <ConceptDemo />;
}
