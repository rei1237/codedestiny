"use client";

import { useState } from "react";
import type { AiPrefillSeed } from "@/app/_lib/ai-prefill-seed";
import BirthFields from "@/app/components/ds/BirthFields/BirthFields";
import Button from "@/app/components/ds/Button/Button";
import ChapterNav, { type ChapterFontScale } from "@/app/components/ds/ChapterNav/ChapterNav";
import EmptyState from "@/app/components/ds/EmptyState/EmptyState";
import ErrorState from "@/app/components/ds/ErrorState/ErrorState";
import LoadingScene from "@/app/components/ds/LoadingScene/LoadingScene";
import MasterBubble from "@/app/components/ds/MasterBubble/MasterBubble";
import PaywallPreview from "@/app/components/ds/PaywallPreview/PaywallPreview";
import PriceTag from "@/app/components/ds/PriceTag/PriceTag";
import ProductCard from "@/app/components/ds/ProductCard/ProductCard";
import ReviewList from "@/app/components/ds/ReviewList/ReviewList";
import Sheet from "@/app/components/ds/Sheet/Sheet";
import Stepper from "@/app/components/ds/Stepper/Stepper";
import { ToastProvider, showToast } from "@/app/components/ds/Toast/Toast";
import styles from "./DsDemo.module.css";

const THEMES = [
  { id: "yeoni", label: "연이(기본)" },
  { id: "neo", label: "네오" },
  { id: "night", label: "영냥이 밤" },
  { id: "toss", label: "앱인토스" },
] as const;
type ThemeId = (typeof THEMES)[number]["id"];

const PRICE_KEY = "egyptOracle";
const CARD_IMAGE = { src: "/images/consultation/astrology-yeoni-entry-v1-640.webp", alt: "", width: 640, height: 427 };
const CHAPTERS = [
  { id: "c1", title: "첫인상에서 풍기는 분위기" },
  { id: "c2", title: "아홉 꼬리 중 내 꼬리" },
  { id: "c3", title: "오늘부터 할 일 3가지" },
];

export default function DsDemo() {
  const [theme, setTheme] = useState<ThemeId>("yeoni");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [me, setMe] = useState<AiPrefillSeed>({});
  const [partner, setPartner] = useState<AiPrefillSeed>({});
  const [chapter, setChapter] = useState("c1");
  const [scale, setScale] = useState<ChapterFontScale>(1);
  // 연이는 :root 값이라 속성을 붙이지 않는다.
  const themeAttr = theme === "yeoni" ? undefined : theme;

  return (
    <main className={styles.page} data-cd-theme={themeAttr}>
      <ToastProvider />
      <header className={styles.bar}>
        {THEMES.map((item) => (
          <Button key={item.id} size="md" tier={item.id === theme ? "primary" : "secondary"} aria-pressed={item.id === theme} onClick={() => setTheme(item.id)}>
            {item.label}
          </Button>
        ))}
      </header>

      <section className={styles.block}>
        <h2 className={styles.title}>Button</h2>
        <div className={styles.row}>
          <Button tier="brand">상담 열기</Button>
          <Button>확인</Button>
          <Button tier="secondary">다음에</Button>
          <Button tier="tertiary">자세히</Button>
        </div>
        <Button block size="lg" loading>불러오는 중</Button>
        <Button block disabled>누를 수 없음</Button>
      </section>

      <section className={styles.block}>
        <h2 className={styles.title}>PriceTag</h2>
        <div className={styles.row}>
          <PriceTag featureKey={PRICE_KEY} />
          <PriceTag featureKey={PRICE_KEY} size="sm" />
          <PriceTag featureKey={PRICE_KEY} passCovers />
          <PriceTag featureKey="ds-demo-unknown-key" />
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.title}>ProductCard</h2>
        <ProductCard variant="feature" title="구미호 사주" question="내 사주에 숨은 매력 포인트는?" image={CARD_IMAGE} priceKey={PRICE_KEY} href="/dev/ds/" master="서한비" badge="새 상담" />
        <div className={styles.grid}>
          <ProductCard title="인생의 책" question="내 삶의 큰 흐름이 궁금할 때" image={CARD_IMAGE} priceKey={PRICE_KEY} href="/dev/ds/" master="연이" />
          <ProductCard skeleton />
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.title}>MasterBubble</h2>
        <MasterBubble master="yeoni" expression="greet"><p>어서 와요. 오늘 마음부터 들어 볼게요.</p></MasterBubble>
        <MasterBubble master="hanbi"><p>매력은 숨기는 게 아니라 쓰는 거예요.</p></MasterBubble>
        <MasterBubble master="yun" expression="thinking" side="right"><p>별자리를 먼저 살필게요.</p></MasterBubble>
        <MasterBubble master="musung"><p>흐름에는 이유가 있습니다.</p></MasterBubble>
      </section>

      <section className={styles.block}>
        <h2 className={styles.title}>Stepper · BirthFields</h2>
        <Stepper current={2} total={3} label="생년월일" />
        <BirthFields value={me} onChange={setMe} fields={["name", "gender", "calendar", "time", "place"]} />
        <BirthFields partner value={partner} onChange={setPartner} errors={{ birthDate: "생년월일을 확인해 주세요." }} />
      </section>

      <section className={styles.block}>
        <h2 className={styles.title}>PaywallPreview</h2>
        <PaywallPreview
          facts={[{ title: "일간", line: "갑목 — 곧게 뻗는 나무의 기운" }, { title: "도화", line: "월지에 하나, 사람을 끄는 자리" }]}
          lockedChapters={CHAPTERS.map((item) => item.title)}
          cta={<Button block tier="brand">9,900원으로 상담 열기</Button>}
        />
      </section>

      <section className={styles.block}>
        <h2 className={styles.title}>LoadingScene</h2>
        <LoadingScene master="hanbi" title="상담을 쓰고 있어요" completed={1} total={3} steps={CHAPTERS.map((item) => item.title)} archiveHref="/records/" />
        <LoadingScene title="상담을 쓰고 있어요" slowAfterMs={3000} archiveHref="/records/" />
      </section>

      <section className={styles.block}>
        <h2 className={styles.title}>EmptyState · ErrorState</h2>
        <EmptyState title="아직 받은 상담이 없어요" description="상담을 받으면 여기에 모여요." action={<Button href="/dev/ds/">상담 둘러보기</Button>} />
        <ErrorState kind="generation" title="상담을 완성하지 못했어요" description="잠시 뒤 다시 시도해 주세요." refundNote="이용권과 결제를 되돌려 드렸어요." onRetry={() => showToast("다시 시도했어요", "info")} />
      </section>

      <section className={styles.block}>
        <h2 className={styles.title}>Sheet · Toast</h2>
        <div className={styles.row}>
          <Button onClick={() => setSheetOpen(true)}>시트 열기</Button>
          <Button tier="secondary" onClick={() => showToast("저장했어요")}>완료 알림</Button>
          <Button tier="secondary" onClick={() => showToast("연결이 끊겼어요", "error", { label: "다시 시도", onClick: () => {} })}>오류 알림</Button>
        </div>
        <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="이용권으로 열까요?">
          <p>이용권으로 열기 · 남은 한도 3</p>
          <Button block onClick={() => setSheetOpen(false)}>확인</Button>
        </Sheet>
      </section>

      <section className={styles.block}>
        <h2 className={styles.title}>ReviewList</h2>
        <ReviewList brand="ggulggul" productId="ds-demo" />
      </section>

      <ChapterNav chapters={CHAPTERS} current={chapter} onSelect={setChapter} serviceName="구미호 사주" fontScale={scale} onFontScale={setScale} />
    </main>
  );
}
