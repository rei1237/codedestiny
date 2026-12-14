import type { Metadata } from "next";
import ActionPlanBlock from "@/components/fortune/ActionPlanBlock";
import canonSaju from "@/lib/consultation/samples/canon-saju.json";
import "@/app/yeongnyangi/night-tokens.css";

// 개발 전용: 공용 실천 블록(꽃빛 garden · 영냥이 night) 확인 화면. 기존 기능에 연결하지 않는다.
// 프로덕션 빌드에서는 404 이고 색인·사이트맵 대상이 아니다. 데이터는 정본 예시 lib/consultation/samples/canon-saju.json.
export const metadata: Metadata = { title: "실천 블록 데모", robots: { index: false, follow: false } };

export default function ActionPlanDemoPage() {
  return (
    <main style={{ maxWidth: "38rem", margin: "0 auto", padding: "16px", display: "grid", gap: 32 }}>
      <section data-demo="garden">
        <h2>꽃빛(garden)</h2>
        <ActionPlanBlock data={canonSaju.practice} />
      </section>
      <section data-demo="night" data-yn-night="" style={{ background: "var(--yn-night)", color: "var(--yn-ivory)", padding: 16, borderRadius: 16 }}>
        <h2>영냥이(night)</h2>
        <ActionPlanBlock data={canonSaju.practice} tone="night" labels={{ title: "영냥이의 실천 처방", help: "이렇게 하면 도움이 돼" }} />
      </section>
    </main>
  );
}
