"use client";

// 컨셉 상담 화면 확인용. ?product= 로 상품을, ?view= 로 화면 상태를 고른다. 서버를 부르지 않는다(mock).
// 폴더 이름은 처음 만든 상품을 따랐을 뿐이고, 등록 전인 상품 정의도 여기서는 직접 넣어 본다.
import { useEffect, useMemo, useState } from "react";
import ConceptProductScreen from "@/app/consultations/[slug]/_concept/ConceptProductScreen";
import ConceptResultView, { ConceptResultHead } from "@/app/consultations/[slug]/_concept/ConceptResultView";
import { ConceptApiError, type ConceptApi, type ConceptProgress } from "@/app/consultations/[slug]/_concept/concept-api";
import { useConceptText } from "@/app/consultations/[slug]/_concept/concept-text";
import { EGYPT_ORACLE_PRODUCT } from "@/lib/concept-consult/products/egypt-oracle.mjs";
import { MARRIAGE_SECRET_PRODUCT } from "@/lib/concept-consult/products/marriage-secret.mjs";
import { MONEY_BOWL_PRODUCT } from "@/lib/concept-consult/products/money-bowl.mjs";
import { NINE_CHARM_PRODUCT } from "@/lib/concept-consult/products/nine-charm.mjs";
import { REUNION_READING_PRODUCT } from "@/lib/concept-consult/products/reunion-reading.mjs";
import { SUCCESS_PATH_PRODUCT } from "@/lib/concept-consult/products/success-path.mjs";
import { CRUSH_READING_PRODUCT } from "@/lib/concept-consult/products/crush-reading.mjs";
import { SLUMP_READING_PRODUCT } from "@/lib/concept-consult/products/slump-reading.mjs";
import { NOBLE_AND_FOE_PRODUCT } from "@/lib/concept-consult/products/noble-and-foe.mjs";
import { followUpLimit } from "@/lib/concept-consult/tiers.mjs";
import styles from "@/app/consultations/[slug]/_concept/concept.module.css";
import { natalTerms } from "@/lib/saju/plain-terms.mjs";

type DemoProduct = typeof NINE_CHARM_PRODUCT & { engines?: readonly string[]; inputs?: readonly string[] };
const PRODUCTS = [NINE_CHARM_PRODUCT, MONEY_BOWL_PRODUCT, MARRIAGE_SECRET_PRODUCT, REUNION_READING_PRODUCT, SUCCESS_PATH_PRODUCT, CRUSH_READING_PRODUCT, SLUMP_READING_PRODUCT, NOBLE_AND_FOE_PRODUCT, EGYPT_ORACLE_PRODUCT] as unknown as DemoProduct[];
const VIEWS = ["product", "loading", "done", "error", "hold"] as const;
type DemoView = (typeof VIEWS)[number];
// 공유 카드는 홀림 사주(꼬리 둘)와 성공의 길(길 이름과 주력)에만 있다.
const SHARE: Record<string, { main: string; sub: string }> = { "nine-charm": { main: "눈길 꼬리", sub: "말맛 꼬리" }, "success-path": { main: "만들어서 보여 주는 길", sub: "만들어 보여 주는 힘" } };
const SAMPLE = "확인용 예시 문단이에요. 실제 상담 글이 아니에요.\n장마다 짧은 문단 몇 개가 이렇게 이어져요.";

/** 화면 확인용 창구. done 은 바로 완성되고, loading 은 3장에서 멈추며, error 는 늘 실패하고, hold 는 3장 뒤 무료 재시도를 기다린다. */
function mockApi(product: DemoProduct, view: DemoView): ConceptApi {
  const total = product.chapters.length;
  const limit = followUpLimit(product);
  const stopped = view === "loading" || view === "hold";
  let completed = stopped ? 3 : 0;
  const progress = async (): Promise<ConceptProgress> => {
    if (view === "error") throw new ConceptApiError("retry", "MOCK_FAILURE");
    if (!stopped) completed = Math.min(total, completed + (view === "done" ? total : 2));
    const written = {
      resultId: "mock-result", followUpLimit: limit,
      tail: SHARE[product.id] || null,
      natal: natalTerms((product.id as string) === EGYPT_ORACLE_PRODUCT.id ? [] : [
        { id: "dayMaster", value: "병화" }, { id: "tenGods", value: "비견 1 / 겁재 0 / 식신 2 / 편재 1.5 / 정관 1 / 편인 0.5" },
        ...(product.inputs?.includes("partner") ? [{ id: "pairDayMasters", value: "", detail: { me: "병", partner: "신" } }] : []),
      ]),
      chapters: product.chapters.map((chapter: { id: string; titleKey: string }, index: number) => ({ id: chapter.id, titleKey: chapter.titleKey, body: index < completed ? SAMPLE : "" })),
      summary: { verdict: "확인용 결론", detail: "결론을 풀어 쓴 한 줄", years: [2027, 2029], months: [], action: completed < total ? "" : "확인용 할 일 한 가지" },
    };
    return {
      resultId: "mock-result", completed, total, retryAfterMs: 1500,
      result: completed < total ? null : written,
      partial: completed > 0 && completed < total ? written : null,
      hold: view === "hold" ? { resultId: "mock-result" } : null,
    };
  };
  const exchanges: { id: string; question: string; answer: string }[] = [];
  return {
    preview: async () => ((product.id as string) === EGYPT_ORACLE_PRODUCT.id
      ? [{ id: "guardianDeity", label: "수호신", value: "토트" }]
      : [{ id: "dayMaster", label: "일간", value: "갑목(甲木)" }]),
    start: progress, resume: progress, open: progress, latest: async () => null,
    followUps: async () => ({ limit, exchanges: [...exchanges], pending: false, message: "" }),
    ask: async (_resultId, id, question) => { exchanges.push({ id, question, answer: "확인용 예시 답이에요." }); return { limit, exchanges: [...exchanges], pending: false, message: "" }; },
  };
}

export default function ConceptDemo() {
  const t = useConceptText();
  const [picked, setPicked] = useState<{ product: DemoProduct; view: DemoView } | null>(null);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const view = query.get("view") as DemoView | null;
    setPicked({
      product: PRODUCTS.find((item) => item.id === query.get("product")) || PRODUCTS[0],
      view: view && VIEWS.includes(view) ? view : "product",
    });
  }, []);
  const api = useMemo(() => (picked ? mockApi(picked.product, picked.view) : null), [picked]);
  if (!picked || !api) return null;
  const { product, view } = picked;
  const row = { display: "flex", flexWrap: "wrap", gap: 12, padding: 12 } as const;
  return (
    <>
      <nav aria-label="확인할 상품" style={row}>
        {PRODUCTS.map((item) => <a key={item.id} href={`?product=${item.id}&view=${view}`} aria-current={item.id === product.id ? "page" : undefined}>{item.id}</a>)}
      </nav>
      <nav aria-label="확인할 화면" style={row}>
        {VIEWS.map((name) => <a key={name} href={`?product=${product.id}&view=${name}`} aria-current={name === view ? "page" : undefined}>{name}</a>)}
      </nav>
      {view === "product" ? <ConceptProductScreen productId={product.id} product={product} api={api} /> : (
        <main className={styles.page} data-cd-master={product.master}>
          <ConceptResultHead t={t} product={product} />
          <ConceptResultView api={api} t={t} prefix={product.nameKey.replace(/\.name$/, "")} master={product.master} productId={product.id} start={() => api.open("mock-result")} />
        </main>
      )}
    </>
  );
}
