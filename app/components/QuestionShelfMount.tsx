"use client";
// 홈 `/` 질문 진열대의 판매 상태 확인. 카드는 서버가 이미 그렸고(HomeLandingSections), 여기서는 교체만 맡긴다.
import { useEffect } from "react";
import { mountQuestionShelf } from "@/js/core/question-shelf.mjs";
import "@/styles/question-shelf.css";

export default function QuestionShelfMount() {
  useEffect(() => {
    const section = document.querySelector<HTMLElement>('[data-question-shelf="home"]');
    if (section) void mountQuestionShelf(section);
  }, []);
  return null;
}
