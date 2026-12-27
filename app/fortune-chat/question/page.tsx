import { Suspense } from "react";
import { buildSeoMetadata } from "../../../lib/seo";
import QuestionConsultClient from "./QuestionConsultClient";
import QuestionIntro from "./QuestionIntro";

// 입력과 결제가 있는 개인 상담 화면이라 색인하지 않는다(/fortune-chat 과 같은 정책).
export const metadata = buildSeoMetadata({
  path: "/fortune-chat/question",
  noindex: true,
  title: "연이의 한 질문 상담 | 꿀꿀 운세",
  description: "마음에 걸린 질문 하나를 연이에게 들려주세요. 태어난 날의 흐름을 살펴 질문에 먼저 답하고, 지금 할 일을 함께 짚어 드려요.",
});

export default function YeoniQuestionPage() {
  return <Suspense fallback={<QuestionIntro />}><QuestionConsultClient /></Suspense>;
}
