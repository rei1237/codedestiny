"use client";

import dynamic from "next/dynamic";

function TarotRouteFallback() {
  return (
    <main className="min-h-dvh bg-[#080612] px-5 py-10 text-[#f5e8ff]" aria-busy="true">
      <h2 className="mx-auto mt-12 max-w-sm text-center text-xl font-bold">생명수와 오늘수로 읽는 수비학 타로</h2>
      <p className="mx-auto mt-4 max-w-sm break-keep text-sm leading-7">생년월일과 살펴볼 날짜를 구분해 두세요. 생명수는 반복되는 성향을, 오늘수는 선택한 날의 흐름을 살피는 기준입니다. 다섯 장의 카드와 함께 읽어 보세요.</p>
      <p className="mx-auto mt-6 max-w-sm text-center text-sm font-bold">수의 카드를 여는 중입니다.</p>
    </main>
  );
}

const NumerologyTarotClient = dynamic(() => import("./NumerologyTarotClient"), {
  loading: TarotRouteFallback,
});

export default function NumerologyTarotRouteClient() {
  return <NumerologyTarotClient />;
}
