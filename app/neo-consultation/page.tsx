import type { Metadata } from "next";
import NeoConsultationClient from "./NeoConsultationClient";

export const metadata: Metadata = {
  title: "네오에게 물어봐 | 꿀꿀운세",
  description: "AI가 사주와 자미두수를 바탕으로 작성한 답변을 네오가 최종 검수하고 승인한 뒤 전략 브리핑 PDF로 보내 드립니다. 실시간·대면 상담은 제공하지 않습니다.",
  robots: { index: false, follow: false },
};
export default function NeoConsultationPage() { return <NeoConsultationClient />; }
