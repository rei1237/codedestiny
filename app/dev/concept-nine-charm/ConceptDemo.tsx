"use client";

import { useEffect, useMemo, useState } from "react";
import ConceptProductScreen from "@/app/consultations/[slug]/_concept/ConceptProductScreen";
import ConceptResultView from "@/app/consultations/[slug]/_concept/ConceptResultView";
import { ConceptApiError, type ConceptApi, type ConceptProgress } from "@/app/consultations/[slug]/_concept/concept-api";
import { useConceptText } from "@/app/consultations/[slug]/_concept/concept-text";
import { NINE_CHARM_PRODUCT as product } from "@/lib/concept-consult/products/nine-charm.mjs";
import styles from "@/app/consultations/[slug]/_concept/concept.module.css";

const VIEWS = ["product", "loading", "done", "error"] as const;
type DemoView = (typeof VIEWS)[number];
const TOTAL = product.chapters.length;
const SAMPLE = "확인용 예시 문단이에요. 실제 상담 글이 아니에요.\n장마다 짧은 문단 몇 개가 이렇게 이어져요.";

/** 화면 확인용 창구. done 은 부를 때마다 한 장씩 완성되고, loading 은 3장에서 멈추며, error 는 늘 실패한다. */
function mockApi(view: DemoView): ConceptApi {
  let completed = view === "loading" ? 3 : 0;
  const progress = async (): Promise<ConceptProgress> => {
    if (view === "error") throw new ConceptApiError("retry", "MOCK_FAILURE");
    if (view !== "loading") completed = Math.min(TOTAL, completed + (view === "done" ? TOTAL : 2));
    return {
      resultId: "mock-result", completed, total: TOTAL, retryAfterMs: 1500,
      result: completed < TOTAL ? null : {
        resultId: "mock-result", followUpLimit: 1, tail: { main: "눈길 꼬리", sub: "말맛 꼬리" },
        chapters: product.chapters.map((chapter: { id: string; titleKey: string }) => ({ id: chapter.id, titleKey: chapter.titleKey, body: SAMPLE })),
      },
    };
  };
  const exchanges: { id: string; question: string; answer: string }[] = [];
  return {
    preview: async () => [{ id: "dayMaster", label: "일간", value: "갑목(甲木)" }],
    start: progress, resume: progress, open: progress,
    followUps: async () => ({ limit: 1, exchanges: [...exchanges], pending: false }),
    ask: async (_resultId, id, question) => { exchanges.push({ id, question, answer: "확인용 예시 답이에요." }); return { limit: 1, exchanges: [...exchanges], pending: false }; },
  };
}

export default function ConceptDemo() {
  const t = useConceptText();
  const [view, setView] = useState<DemoView | null>(null);
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("view") as DemoView | null;
    setView(asked && VIEWS.includes(asked) ? asked : "product");
  }, []);
  const api = useMemo(() => (view ? mockApi(view) : null), [view]);
  if (!view || !api) return null;
  return (
    <>
      <nav aria-label="확인할 화면" style={{ display: "flex", gap: 12, padding: 12 }}>
        {VIEWS.map((name) => <a key={name} href={`?view=${name}`} aria-current={name === view ? "page" : undefined}>{name}</a>)}
      </nav>
      {view === "product" ? <ConceptProductScreen productId={product.id} api={api} /> : (
        <main className={styles.page} data-cd-master={product.master}>
          <ConceptResultView api={api} t={t} prefix="concept.nineCharm" master={product.master} start={() => api.open("mock-result")} />
        </main>
      )}
    </>
  );
}
