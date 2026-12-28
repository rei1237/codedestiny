import type { Metadata } from "next";
import HomeWidgetStudio from "./HomeWidgetStudio";
import "@/app/yeongnyangi/night-tokens.css";
import "../talismans/talismans.css";
import "./home-widget.css";

export const metadata: Metadata = {
  title: "나의 소원 부적 · 홈 화면 꾸미기 | 꿀꿀 운세",
  description: "다섯 마스터와 함께 재물, 연애, 인간관계, 학업, 건강 부적을 골라 배경화면으로 저장하거나 Android 앱에서 위젯으로 만나 보세요.",
  robots: { index: false, follow: true },
};

export default function HomeWidgetPage() {
  return (
    <>
      <HomeWidgetStudio />
      {/* 떠 있는 쿠키 안내가 화면 아래의 저장 버튼을 가리지 않도록 본문 끝에 둔다. */}
      <div id="service-consent-slot" />
    </>
  );
}
