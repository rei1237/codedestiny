"use client";

// 유료 결과 공유 받는 화면(FLOW_V2 STEP 7c). 상품명·요약 한 줄·부분 발췌 하나만 보여 준다.
// 이름·생년월일·상대 정보·원래 질문은 서버에서 이미 빠져 있다(worker/lib/guardian-fortune-share.js).
// CTA 는 같은 상품 화면으로만 보낸다 — 상대 정보 같은 입력값을 미리 채우지 않는다.
import { getCatalogItem } from "@/lib/catalog/product-catalog.mjs";
import { catalogItemHref } from "@/lib/catalog/result-next-step.mjs";
import styles from "./GuardianFortuneShareClient.module.css";

export type PaidResultSnapshot = {
  shareId: string;
  kind: "paid_result";
  catalogId: string;
  productName: string;
  title: string;
  summary: string;
  excerpt?: { heading: string; body: string };
  shareText: string;
  createdAt: string;
  expiresAt?: string;
  locale: string;
};

export default function PaidResultShareView({ snapshot }: { snapshot: PaidResultSnapshot }) {
  const item = getCatalogItem(snapshot.catalogId);
  const href = item ? catalogItemHref(item) : "/";
  const product = snapshot.productName || "상담";
  return (
    <main className={styles.page} data-share-kind="paid_result">
      <div className={styles.shell}>
        <header className={styles.header}>
          <a className={styles.brand} href="/">꿀꿀운세</a>
          <span className={styles.headerLabel}>공유된 상담 결과</span>
        </header>

        <section className={styles.hero} aria-labelledby="paidShareTitle">
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>누군가 나눠 준 {product}</p>
            <h1 id="paidShareTitle">{snapshot.summary}</h1>
            <p className={styles.intro}>결과의 한 부분만 옮겨 왔어요. 이름과 생년월일은 보이지 않아요.</p>
          </div>
        </section>

        {snapshot.excerpt?.body ? (
          <div className={styles.cards}>
            <section className={`${styles.card} ${styles.cardWide}`}>
              <h2>{snapshot.excerpt.heading || "결과 중 한 대목"}</h2>
              <p>{snapshot.excerpt.body}</p>
            </section>
          </div>
        ) : null}

        <section className={styles.cta} aria-labelledby="paidShareCtaTitle">
          <h2 id="paidShareCtaTitle">내 생년월일로 보면 나만의 이야기가 나와요.</h2>
          <div className={styles.ctaGrid}>
            <a className={styles.primaryButton} href={href} data-cd-catalog-id={item?.id || ""}>나도 내 {product} 보기</a>
          </div>
        </section>

        <footer className={styles.footer}>운세는 가능성과 패턴을 살펴보는 참고 자료이며, 중요한 결정은 현실의 조건과 함께 판단해 주세요.</footer>
      </div>
    </main>
  );
}
