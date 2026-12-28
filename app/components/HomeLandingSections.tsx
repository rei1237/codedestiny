import Link from "next/link";
import HomePublicReviews from "./HomePublicReviews";
import { productMasters } from "@/components/fortune/master-profiles";
import { trustRecordCopy } from "@/lib/marketing/trust-record.mjs";
import { trustStoriesCopy } from "@/lib/brand/trust-stories.mjs";
import { founder } from "@/lib/brand/founder";
import { CUSTOMER_REVIEWS, postedMonth, visibleReviews } from "@/lib/brand/customer-reviews.mjs";
import RESULT_SAMPLES from "@/lib/marketing/result-samples.json";
import { packages, systemNames } from "@/worker/yeongnyangi/payments/catalog";
import { tierNames } from "@/app/yeongnyangi/_lib/concern-pages";
import { homeDrawText } from "@/lib/marketing/home-draw-copy.mjs";
import MoonCardDraw, { type MoonDrawCard } from "./MoonCardDraw";
import styles from "./home-landing.module.css";
import shelfStyles from "./home-question-shelf.module.css";
import shop from "./home-recommendations.module.css";
import MoonriseEntry from "./MoonriseEntry";
import QuestionShelfMount from "./QuestionShelfMount";
import { renderQuestionShelf, shelfText } from "@/lib/catalog/render-question-shelf.mjs";
import koCatalog from "@/public/i18n/ko/catalog.json";
import koConcept from "@/public/i18n/ko/concept.json";
import HomeGateSearch from "./HomeGateSearch";
import { yeoniQuestionProducts } from "@/worker/yeongnyangi/payments/catalog";

// 공용 웹 홈. 상담 카드와 후기 이외의 안내는 서버에서 렌더링한다.
// 상품으로 나가는 세 구역(두 세계·리포트·무료)은 data-cd-cross-sell="/" 로 cross_sell_click 을 남긴다(js/core/analytics.js 위임).
// 사실은 모두 정본 데이터에서 읽는다. 여기서 숫자·후기·표를 지어내지 않는다.
//  - 명리학자 기록: lib/marketing/trust-record.mjs (시점만 말한다. '적중'·보장 표현 금지)
//  - 경력·고지: lib/brand/founder.ts · 네오 1:1 후기: lib/brand/customer-reviews.mjs(동의·노출 확인분만)
//  - 리포트 목차·예시 문장: lib/marketing/result-samples.json · 영냥이 체계·등급: worker/yeongnyangi/payments/catalog, app/yeongnyangi/_lib/concern-pages

type Sample = {
  id: string; title: string; href: string; receives: string; kind?: string; excerpts?: string[];
  guide?: { outline?: { title: string }[]; examples?: { title: string; text: string; kind: string; sourceLabel?: string }[] };
};
const sample = (id: string) => (RESULT_SAMPLES as unknown as Sample[]).find((item) => item.id === id)!;

const RECORD_LEAD = trustRecordCopy.full;

// 주제 선택은 둘러보기 주소의 조건으로 넘긴다. 앱 전용 진입은 바꾸지 않는다.
const CONCERN_LINKS = [
  ["오늘의 운세", "/today/", "M3 18h18M5 21h14M6 15a6 6 0 0 1 12 0M12 3v3M3 7l2 2M21 7l-2 2M1 14h2M21 14h2"],
  ["연애·궁합", "/ggulggul/services/?topic=love", "M12 21S2 14 2 8.5A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 10 3.5C22 14 12 21 12 21Z"],
  ["재물·일", "/ggulggul/services/?topic=work", "M3 8h18v12H3zM8 8V4h8v4M3 12l9 2 9-2M12 13v3"],
  ["인생 흐름", "/ggulggul/services/?topic=life", "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2ZM16 8l-2.5 5.5L8 16l2.5-5.5Z"],
  ["타로", "/tarot/", "M5 2h14v20H5zM12 7l1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5Z"],
  ["전체 보기", "/ggulggul/services/", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
] as const;

// 만든 사람 구역의 네오 1:1 후기 3건. 문장은 말풍선 원문에서 문단 단위로만 고른다(고치거나 합치지 않는다).
const NEO_REVIEW_PICKS = [
  { id: "kakao-024", part: 0 },
  { id: "kakao-047", part: 1 },
  { id: "kakao-009", part: 0 },
];
const NEO_REVIEWS = NEO_REVIEW_PICKS.flatMap(({ id, part }) => {
  const review = visibleReviews(CUSTOMER_REVIEWS).find((item) => item.id === id);
  const text = review?.bubbles[0]?.split("\n\n")[part];
  return review && text ? [{ review, text }] : [];
});

// 결과 화면에 실제로 그려지는 표·차트만 적는다(근거 컴포넌트를 주석에 남긴다).
const REPORTS = [
  // app/fusion-fortune/FusionCouncil.tsx — 회의가 있는 결과에만 그린다.
  { id: "fusion", archive: "records", charts: "마스터 회의 · 체계별 합의표" },
  { id: "codex", archive: "records", charts: "" },
  // 연애 비책 안내(guide.delivery): 날짜 카드와 체크리스트는 결과에 해당 내용이 있을 때 표시.
  { id: "love-secret", archive: "records", charts: "날짜 카드 · 체크리스트" },
  // app/new-year-ai-consultation/NewYearAiClient.tsx — SajuPillarTable, 월별 달력(guide.outline).
  { id: "new-year", archive: "records", charts: "사주 원국표 · 1월부터 12월까지 달력" },
  // app/life-book-ai/result/LifeBookAiResultClient.tsx — SajuPillarTable.
  { id: "life-book", archive: "records", charts: "사주 원국표" },
] as const;
// app/yeongnyangi/_components/ReadingCharts.tsx — 사주 NatalChartTable·오행 분포, 자미두수 ZiweiReadingChart, 점성술 Wheel, 타로 카드.
const YN_REPORTS = [
  { id: "yn-saju", charts: "사주 원국표 · 오행 분포" },
  { id: "yn-ziwei", charts: "자미두수 명반" },
  { id: "yn-astrology", charts: "출생 차트" },
  { id: "yn-tarot", charts: "카드 스프레드" },
] as const;
const RESULT_LABEL = "가상 프로필의 입력·AI 결과 원문 발췌 · 실제 고객 후기 아님";
const FISH = ["mackerel", "salmon", "flounder", "tuna"] as const;
// 비교표의 점술 아이콘(두 곳이 같은 여섯 체계를 다룬다): 이름은 결제 카탈로그 systemNames, 그림은 기존 방법 아이콘.
const SYSTEMS = (Object.keys(systemNames) as (keyof typeof systemNames)[]).map((key) => ({ key, name: systemNames[key], icon: `/images/home/illustrated/method-${key}-160.webp` }));
function FortuneIcon({ method }: { method: "astrology" | "zodiac-v1" | "saju" | "today" }) {
  const src = method === "today" ? "/images/today/yeoni-daily-tea-320.webp" : `/images/home/illustrated/method-${method}-160.webp`;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={styles.fortuneIcon} src={src} width={52} height={52} alt="" loading="lazy" decoding="async" />;
}

const ARCHIVE = {
  records: { href: "/records/", label: "꿀꿀 운세 기록" },
  library: { href: "/records/?source=yeongnyangi", label: "영냥이 상담 기록" },
};

function ReportExample({ item }: { item: Sample }) {
  // 실제 생성 결과(kind: result)만 예시 문장으로 보여 준다. 편집 예시와 입력 질문은 쓰지 않는다.
  const example = item.guide?.examples?.find((entry) => entry.kind === "result" && !entry.sourceLabel?.includes("입력 질문"));
  const text = example?.text || (item.kind === "result" ? item.excerpts?.[0] : "");
  if (!text) return null;
  return <figure className={styles.reportQuote}>
    <figcaption>{RESULT_LABEL}{example ? ` · 「${example.title}」` : ""}</figcaption>
    <blockquote>{text}</blockquote>
  </figure>;
}

// 책의 차례 한 줄(장 번호는 CSS 카운터). 펼치면 목차·표/차트·예시 문장·보관함 링크. JS 없이 <details> 로 접는다.
function Report({ item, charts, archive, outline }: { item: Sample; charts: string; archive: keyof typeof ARCHIVE; outline: string[] }) {
  const place = ARCHIVE[archive];
  return <details className={styles.report}>
    <summary>
      <span className={styles.reportName}><strong>{item.title}</strong><small>{item.receives}</small></span>
    </summary>
    <div className={styles.reportBody}>
      <div>
        <h4 suppressHydrationWarning data-cd-copy="home.landing.report.contents">목차</h4>
        <ol className={styles.reportToc}>{outline.map((title) => <li key={title}>{title}</li>)}</ol>
      </div>
      {charts && <div><h4 suppressHydrationWarning data-cd-copy="home.landing.report.chart">결과 화면의 표·차트</h4><p>{charts}</p></div>}
      <ReportExample item={item} />
      <p className={styles.reportLinks}>
        <a href={item.href}>구성 자세히 보기 <span aria-hidden="true">→</span></a>
        <a href={place.href}>{place.label}에서 다시 보기 <span aria-hidden="true">→</span></a>
      </p>
    </div>
  </details>;
}

// 질문 진열대(대표 네 장). `/ggulggul/` 과 같은 데이터·마크업이고, 전체와 고민 버튼은 그쪽에만 둔다.
const QUESTION_SHELF = { __html: renderQuestionShelf({ surface: "home", text: shelfText(koConcept, koCatalog) }) };

export default function HomeLandingSections({ drawCards, recommendations, children }: {
  drawCards: MoonDrawCard[];
  recommendations?: React.ReactNode;
  children?: React.ReactNode;
}) {
  // 영냥이 시작 가격 줄은 app/page.js 가 결제 카탈로그에서 계산해 카드에 넘긴 값을 그대로 쓴다.
  const YN_PRICE = drawCards.find((card) => card.side === "yeongnyangi")?.price;
  const DAWN_PRICE = drawCards.find((card) => card.side === "ggulggul")?.price;
  // 첫 화면 가격 줄은 아래 검색 칸("연이의 한 질문 상담 · N원부터")과 같은 카탈로그 값을 쓴다.
  const CORE_PRICE = yeoniQuestionProducts().find(p => p.questionPlan === 'core')?.priceKRW;
  return <div className={styles.landing}>
    {/* 1. 제작자, 공개 원문, AI 해설 고지를 상담 선택과 한 구역에 둔다. */}
    <section className={`${styles.band} ${styles.hero}`} aria-labelledby="webServiceTitle">
      <div className={styles.garden}>
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div className={styles.heroDraw} id="home-cards">
            <h1 id="webServiceTitle" tabIndex={-1} className={styles.heroTitle} suppressHydrationWarning data-cd-copy="home.hero.title">{homeDrawText("home.hero.title")}</h1>
            <p className={styles.heroBody} suppressHydrationWarning data-cd-copy="home.hero.body">{homeDrawText("home.hero.body")}</p>
            <MoonCardDraw cards={drawCards} />
          </div>
          <div className={shop.showcase} id="home-picks" tabIndex={-1}>
            <nav className={shop.concerns} aria-label="고민별 운세 바로가기">
              {CONCERN_LINKS.map(([label, href, icon]) => <a key={href} href={href}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
                {label}
              </a>)}
            </nav>
            {recommendations}
          </div>
          <div className={shelfStyles.shelf} dangerouslySetInnerHTML={QUESTION_SHELF} suppressHydrationWarning />
          <QuestionShelfMount />
          <div className={styles.intro}>
            {/* 진열대 아래에 오늘의 운세와 소개 영상을 함께 둔다. */}
            <figure className={styles.poster} data-hero-poster="">
              <picture>
                <source type="image/avif" media="(max-width: 640px)" srcSet="/images/home/illustrated/root-duo-dusk-mobile-480.avif 480w, /images/home/illustrated/root-duo-dusk-mobile-800.avif 800w" sizes="calc(100vw - 32px)" />
                <source type="image/webp" media="(max-width: 640px)" srcSet="/images/home/illustrated/root-duo-dusk-mobile-480.webp 480w, /images/home/illustrated/root-duo-dusk-mobile-800.webp 800w" sizes="calc(100vw - 32px)" />
                <source type="image/avif" srcSet="/images/home/illustrated/root-duo-dusk-768.avif 768w, /images/home/illustrated/root-duo-dusk-1280.avif 1280w, /images/home/illustrated/root-duo-dusk-1536.avif 1536w" sizes="(min-width: 601px) 290px, 92vw" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/home/illustrated/root-duo-dusk-768.webp" srcSet="/images/home/illustrated/root-duo-dusk-768.webp 768w, /images/home/illustrated/root-duo-dusk-1280.webp 1280w, /images/home/illustrated/root-duo-dusk-1536.webp 1536w" sizes="(min-width: 601px) 290px, 92vw"
                  width={1536} height={1024} alt={homeDrawText("home.hero.posterAlt")} decoding="async" loading="lazy" />
              </picture>
              <MoonriseEntry className={styles.opening} />
            </figure>
            <div className={styles.heroAction} data-cd-cross-sell="/">
              <a className={styles.heroCta} href="/today/" data-hero-cta="" data-cd-target-service="today" data-cd-cta-placement="hero-primary">
                <span suppressHydrationWarning data-cd-copy="home.hero.cta">{homeDrawText("home.hero.cta")}</span> <span aria-hidden="true">→</span>
              </a>
              {/* 가격은 app/page.js 가 결제 카탈로그에서 계산한 카드 가격 줄을 그대로 쓴다(CMS 문구에 가격을 넣지 않는다). */}
              <p className={styles.heroPrice} data-hero-price="">{CORE_PRICE ? homeDrawText("home.hero.price", { free: DAWN_PRICE, price: `${CORE_PRICE.toLocaleString("ko-KR")}원부터` }) : DAWN_PRICE}</p>
            </div>
          </div>
          <div className={styles.evidence}>
            <p className={styles.record}>{RECORD_LEAD}</p>
            <Link className={styles.proof} href={trustRecordCopy.href} prefetch={false}>
              {trustRecordCopy.publicLink} <span aria-hidden="true">↗</span>
            </Link>
            <p className={styles.disclaimer}>{homeDrawText("home.hero.disclaimer")}</p>
          </div>
        </div>
      </div>
      {/* 검색 한 칸: 결과는 그 자리에서 다섯 개, 전체 목록은 꽃정원(/ggulggul/?q=)에 맡긴다. */}
      <div className={styles.gateSearch}><HomeGateSearch startPrice={CORE_PRICE} /></div>
    </section>

    {/* 4. 실제 이용자 후기: 승인된 후기만 API 에서 그대로 불러온다(공용 렌더러 재사용). */}
    <section className={`${styles.band} ${styles.paper} ${styles.reviews}`} aria-labelledby="homeReviewsTitle">
      <div className={styles.wrap}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker} suppressHydrationWarning data-cd-copy="home.landing.reviews.title">이용자 후기</p>
          <h2 id="homeReviewsTitle" className={styles.h2}>먼저 받아 본 분들이<br />남긴 이야기예요.</h2>
          <p className={styles.lead}>공개에 동의한 후기만 원문 그대로 소개해요. 궁금한 상담의 사진이나 이름을 누르면 자세한 구성을 볼 수 있어요.</p>
        </div>
        <div className={styles.reviewCols}>
          <div><p className={styles.colLabel} suppressHydrationWarning data-cd-copy="home.landing.reviews.yeoni">연이의 꽃정원</p><HomePublicReviews service="ggulggul" /></div>
          <div data-yn-night=""><p className={styles.colLabel} suppressHydrationWarning data-cd-copy="home.landing.reviews.yn">영냥이의 점술방</p><HomePublicReviews service="yeongnyangi" /></div>
        </div>
      </div>
    </section>

    {/* 3. 만든 사람. 사람 1:1 상담 후기와 지금의 AI 해설이 다르다는 고지를 함께 둔다. */}
    <section className={`${styles.band} ${styles.paper} ${styles.founder}`} aria-labelledby="homeFounderTitle">
      <div className={`${styles.wrap} ${styles.split}`}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>만든 사람</p>
          <h2 id="homeFounderTitle" className={styles.h2}>운세를 읽어 온 10년,<br />그 경험으로 꿀꿀운세를 만들었습니다.</h2>
          <p className={styles.lead}>명리학자 박병하(네오)가 현장에서 수많은 고민을 마주하며 쌓아 온 상담 경험을 풀이 방식에 담았습니다.</p>
          <p className={styles.lead} suppressHydrationWarning data-cd-copy="home.landing.about.example">같은 이직 고민도 사람마다 망설이는 이유가 달라요. 어떤 일을 할 때 힘이 나는지, 선택의 순간에 어떤 습관이 반복되는지부터 짚어드립니다.</p>
          <ul className={styles.facts}>
            <li><strong>{trustRecordCopy.full}</strong> {trustStoriesCopy.fine} <Link href={trustRecordCopy.href} prefetch={false}>{trustRecordCopy.link}</Link></li>
            <li>{founder.detailTrust}</li>
          </ul>
        </div>
        <div>
          <div className={styles.neoHead}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/home/illustrated/neo-human-240.webp" width={68} height={68} alt="" loading="lazy" decoding="async" />
            <div>
              <h3 className={styles.h3}>네오 1:1 상담 이용자 후기</h3>
              <Link href="/about/#author" prefetch={false}>명리학자 박병하 소개 보기 <span aria-hidden="true">→</span></Link>
            </div>
          </div>
          {NEO_REVIEWS.map(({ review, text }, index) => {
            const quote = <>
              {review.highlight && <p className={styles.pull} aria-hidden="true">{review.highlight}</p>}
              <p className={styles.bubble}>{text}</p>
              <p className={styles.meta}>실제 이용자 후기 · 원문 발췌 · 게시 동의 · <time dateTime={review.postedAt}>{postedMonth(review)} 블로그 게시</time></p>
            </>;
            return index === 0 ? <blockquote key={review.id} className={styles.neoQuote}>{quote}</blockquote>
              : <details className={styles.neoQuote} key={review.id}>
                <summary>{review.highlight || `${postedMonth(review)} 상담 후기`}</summary>
                {quote}
              </details>;
          })}
          <p className={styles.note}>위 후기는 사람이 직접 진행한 네오 1:1 상담에 대한 것이에요. 지금의 마스터 상담은 계산 결과를 바탕으로 AI가 해설하며, 상담사가 결과마다 직접 답하는 방식은 아닙니다. 개인 경험에 따른 후기이며 결과를 보장하지 않습니다.</p>
        </div>
      </div>
    </section>

    <details className={styles.meet}>
      <summary data-cd-copy="home.explore.more" suppressHydrationWarning>{homeDrawText("home.explore.more")}</summary>
    {/* 2. 두 세계 한눈에(2026-12-14): 왼쪽 연이의 꽃정원(넓게) · 오른쪽 영냥이의 점술방(깊게). 역할·체계·등급은 정본에서 읽는다. */}
    <div className={styles.worlds} data-cd-cross-sell="/">
      <section className={`${styles.world} ${styles.worldDawn}`} aria-labelledby="homeWideTitle">
        <div className={styles.worldInner}>
          <h2 id="homeWideTitle" className={styles.worldTitle} suppressHydrationWarning data-cd-copy="home.landing.yeoni.title">연이의 꽃정원</h2>
          <p className={styles.worldLead} suppressHydrationWarning data-cd-copy="home.draw.ggulggul.description">{homeDrawText("home.draw.ggulggul.description")}</p>
          <p className={styles.worldExample} suppressHydrationWarning data-cd-copy="home.landing.yeoni.example">초융합 운세에서는 다섯 마스터가 각자의 관점으로 내 이야기를 풀어드려요.</p>
          <ul className={styles.masterRow} aria-label="초융합 운세를 맡는 다섯 마스터">
            {productMasters.fusion.map(({ cmsId, name, role, avatar }) => <li key={name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img data-cd-image={`home.master.${cmsId}.image`} src={avatar} width={56} height={56} alt="" loading="lazy" decoding="async" />
              <strong>{name}</strong><small suppressHydrationWarning data-cd-copy={`home.master.${cmsId}.role`}>{role}</small>
            </li>)}
          </ul>
          <a className={styles.more} href="/fusion-fortune/">초융합 운세 구성 보기 <span aria-hidden="true">→</span></a>
        </div>
      </section>
      <section className={`${styles.world} ${styles.worldNight}`} aria-labelledby="homeDeepTitle">
        <div className={styles.worldInner}>
          <h2 id="homeDeepTitle" className={styles.worldTitle} suppressHydrationWarning data-cd-copy="home.landing.yn.title">영냥이의 점술방</h2>
          <p className={styles.worldLead} suppressHydrationWarning data-cd-copy="home.draw.yeongnyangi.description">{homeDrawText("home.draw.yeongnyangi.description")}</p>
          <p className={styles.worldExample} suppressHydrationWarning data-cd-copy="home.landing.yn.example">“지금 이직해도 될까요?”라고 물으면, 남을 때와 옮길 때의 득실부터 움직이기 좋은 시기까지 짚어봐요.</p>
          <dl className={styles.tiers}>
            {FISH.map((fish) => <div key={fish}><dt>{packages[fish].name}</dt><dd>{tierNames[fish]}</dd></div>)}
          </dl>
          <a className={styles.more} href="/yeongnyangi/">영냥이에게 질문하러 가기 <span aria-hidden="true">→</span></a>
        </div>
      </section>
    </div>

    {/* 2-1. 한눈에 비교(2026-12-15 "이미지나 표로 차별점"): 다루는 점술은 같고 풀어 주는 이·받는 결과·시작 가격이 다르다.
        값은 모두 정본(systemNames·packages·productMasters·카드 가격)에서 읽는다. 좁은 화면은 행 머리를 위로 올린 두 칸 격자라 표 역할을 명시한다. */}
    <section className={styles.compare} data-home-compare="" aria-labelledby="homeCompareTitle">
      <div className={styles.compareSheet}>
        <h2 id="homeCompareTitle" className={styles.compareTitle} suppressHydrationWarning data-cd-copy="home.landing.compare.title">어떤 상담이 나에게 더 잘 맞을까요?</h2>
        <p className={styles.compareLead} suppressHydrationWarning data-cd-copy="home.landing.compare.lead">궁금한 주제가 여럿이라면 연이에게, 한 가지 고민이 마음에 남는다면 영냥이에게 물어보세요.</p>
        <table className={styles.compareTable} role="table" aria-labelledby="homeCompareTitle">
          <thead role="rowgroup">
            <tr role="row">
              <td role="cell" aria-hidden="true" />
              <th role="columnheader" scope="col" className={styles.colDawn}>
                <span className={styles.colHead}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img data-cd-image="home.compare.yeoni.image" src="/images/home/illustrated/yeoni-book-240.webp" width={80} height={80} alt="" loading="lazy" decoding="async" />
                  {homeDrawText("home.draw.ggulggul.label")}
                </span>
              </th>
              <th role="columnheader" scope="col" className={styles.colNight}>
                <span className={styles.colHead}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img data-cd-image="home.compare.yn.image" src="/images/home/illustrated/yn-wave-240.webp" width={80} height={80} alt="" loading="lazy" decoding="async" />
                  {homeDrawText("home.draw.yeongnyangi.label")}
                </span>
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            <tr role="row">
              <th role="rowheader" scope="row" suppressHydrationWarning data-cd-copy="home.landing.compare.question">이런 고민이라면</th>
              <td role="cell" className={styles.cellDawn} suppressHydrationWarning data-cd-copy="home.landing.compare.yeoni">“올해 연애와 돈, 일은 어떻게 풀릴까요?”</td>
              <td role="cell" className={styles.cellNight} suppressHydrationWarning data-cd-copy="home.landing.compare.yn">“지금 회사를 옮겨도 될까요? 제 상황에 맞는 답이 궁금해요.”</td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row" suppressHydrationWarning data-cd-copy="home.landing.compare.method">상담 방식</th>
              <td role="cell" className={styles.cellDawn}>다양한 주제의 리포트로 <strong suppressHydrationWarning data-cd-copy="home.landing.compare.width">내 삶의 흐름을 넓게</strong> 살펴봐요.</td>
              <td role="cell" className={styles.cellNight}>직접 남긴 <strong suppressHydrationWarning data-cd-copy="home.landing.compare.depth">질문과 상황을 깊이</strong> 분석해요.</td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row" suppressHydrationWarning data-cd-copy="home.landing.compare.result">받는 결과</th>
              <td role="cell" className={styles.cellDawn}>선택한 주제에 맞춘 <strong suppressHydrationWarning data-cd-copy="home.landing.compare.book">한 권의 운세 리포트</strong><small>대표 상담은 PDF로도 저장할 수 있어요.</small></td>
              <td role="cell" className={styles.cellNight}><strong suppressHydrationWarning data-cd-copy="home.landing.compare.answer">질문에 대한 심층 분석과 장별 풀이</strong><small>점술과 상담 등급에 따라 목차가 달라져요.</small></td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row" suppressHydrationWarning data-cd-copy="home.landing.compare.detail">자세히 보는 내용</th>
              <td role="cell" className={styles.cellDawn} suppressHydrationWarning data-cd-copy="home.landing.compare.life">연애 비책, 신년운세, 인생의 책, 초융합 운세 등</td>
              <td role="cell" className={styles.cellNight} suppressHydrationWarning data-cd-copy="home.landing.compare.pattern">타고난 성향, 반복되는 패턴, 선택할 때 따져 볼 점과 실천 방법 등</td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row" suppressHydrationWarning data-cd-copy="home.landing.compare.systems">다루는 점술</th>
              <td role="cell" colSpan={2}>
                <ul className={styles.systems}>
                  {SYSTEMS.map(({ key, name, icon }) => <li key={key}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span className={styles.sysIcon}><img src={icon} width={56} height={56} alt="" loading="lazy" decoding="async" /></span>{name}
                  </li>)}
                </ul>
                <span className={styles.same}>두 곳 모두 같은 여섯 점술을 다뤄요</span>
              </td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">시작 가격</th>
              <td role="cell" className={styles.cellDawn}><strong>{DAWN_PRICE}</strong><small>오늘의 운세·만세력은 결제 없이</small></td>
              <td role="cell" className={styles.cellNight}><strong>{YN_PRICE}</strong><small>생선 네 등급 · {FISH.map((fish) => packages[fish].name).join("·")}</small></td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">다시 보기</th>
              <td role="cell" colSpan={2}>두 곳 모두 구매한 결과는 <strong>추가 결제 없이</strong> 다시 열어요<small><Link href={ARCHIVE.records.href} prefetch={false}>{ARCHIVE.records.label}</Link> · <Link href={ARCHIVE.library.href} prefetch={false}>{ARCHIVE.library.label}</Link></small></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    {/* 5. 운세별 리포트: 책의 차례처럼 한 줄씩. 펼치면 목차·표/차트·예시 문장·보관함(JS 없음). */}
    <section className={`${styles.band} ${styles.paper}`} aria-labelledby="homeReportsTitle" data-cd-cross-sell="/">
      <div className={styles.wrap}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker} suppressHydrationWarning data-cd-copy="home.landing.reports.title">운세별 리포트</p>
          <h2 id="homeReportsTitle" className={styles.h2}>결제 전에 리포트 속을<br />먼저 펼쳐보세요.</h2>
          <p className={styles.lead} suppressHydrationWarning data-cd-copy="home.landing.reports.lead">“올해 이직해도 될까요?” 같은 고민도 어떤 상담을 고르느냐에 따라 살펴보는 근거와 조언이 달라져요.</p>
        </div>
        <table className={styles.reportGuide}>
          <caption suppressHydrationWarning data-cd-copy="home.landing.reports.caption">운세 서비스를 고를 때, 결과에서 어디까지 확인할 수 있는지 비교해 보세요.</caption>
          <thead><tr><th scope="col" suppressHydrationWarning data-cd-copy="home.landing.reports.check">확인할 점</th><th scope="col" suppressHydrationWarning data-cd-copy="home.landing.reports.guide">꿀꿀운세 리포트에서 보는 내용</th></tr></thead>
          <tbody>
            <tr>
              <th scope="row">여러 풀이가<br />일치할까요?</th>
              <td><a href={sample("fusion").href}>{sample("fusion").title} <span aria-hidden="true">↗</span></a>
                <p suppressHydrationWarning data-cd-copy="home.landing.reports.fusion">여섯 점술의 해석을 나란히 비교해요. 마스터 회의가 담긴 결과에서는 의견이 모이는 부분과 갈리는 부분을 합의표로 볼 수 있어요.</p></td>
            </tr>
            <tr>
              <th scope="row">언제 움직이면<br />좋을까요?</th>
              <td><a href={sample("new-year").href}>{sample("new-year").title} <span aria-hidden="true">↗</span></a>
                <p suppressHydrationWarning data-cd-copy="home.landing.reports.annual">한 해의 직업운을 1월부터 12월까지 달력으로 살펴보며, 준비에 힘쓸 달과 기회를 살필 달을 구분해 보세요.</p></td>
            </tr>
            <tr>
              <th scope="row">내게 맞는<br />선택은 뭘까요?</th>
              <td><a href={sample("yn-saju").href}>{sample("yn-saju").title} <span aria-hidden="true">↗</span></a>
                <p suppressHydrationWarning data-cd-copy="home.landing.reports.move">남을 때와 옮길 때의 득실을 질문에 맞춰 짚어요. 상담별 목차에 따라 내 성향과 반복되는 선택 습관도 장마다 풀어드려요.</p></td>
            </tr>
          </tbody>
        </table>
        <p className={styles.note} suppressHydrationWarning data-cd-copy="home.landing.reports.hint">아래에서 상담 이름을 누르면 목차와 풀이 예시를 볼 수 있어요. 표와 차트는 상담 종류와 결과에 따라 달라져요.</p>
        <div className={styles.reportGroups}>
          <div>
            <h3 className={styles.groupTitle} suppressHydrationWarning data-cd-copy="home.landing.reports.yeoni">연이의 꽃정원 대표 상담</h3>
            <div className={styles.reportList}>
              {REPORTS.map(({ id, charts, archive }) => {
                const item = sample(id);
                return <Report key={id} item={item} charts={charts} archive={archive} outline={(item.guide?.outline || []).map((step) => step.title)} />;
              })}
            </div>
          </div>
          <div>
            <h3 className={styles.groupTitle} suppressHydrationWarning data-cd-copy="home.landing.reports.yn">영냥이 상담</h3>
            <div className={styles.reportList}>
              {YN_REPORTS.map(({ id, charts }) => {
                const item = sample(id);
                return <Report key={id} item={item} charts={charts} archive="library" outline={[...item.receives.split(" · "), "내 질문에 대한 심층 분석과 선택한 상담의 목차에 따른 장별 풀이"]} />;
              })}
            </div>
          </div>
        </div>
        <div className={styles.archive}>
          <h3 className={styles.h3} suppressHydrationWarning data-cd-copy="home.landing.records.title">다시 읽고 싶은 날엔 보관함에서 만나요</h3>
          <p>구매한 결과는 기간이 지나거나 이용권이 끝나도 추가 결제 없이 다시 열 수 있어요. 대표 상담은 PDF로도 저장할 수 있어요. 회원 탈퇴나 환불 때는 정책에 따라 달라요.</p>
          <p className={styles.archiveLinks}>
            <Link href={ARCHIVE.records.href} prefetch={false}>{ARCHIVE.records.label} <span aria-hidden="true">→</span></Link>
            <Link href={ARCHIVE.library.href} prefetch={false}>{ARCHIVE.library.label} <span aria-hidden="true">→</span></Link>
          </p>
        </div>
        <p className={styles.note}>표·차트는 해당 결과에 그 내용이 있을 때 결과 화면에 표시돼요. 예시 문장은 가상 프로필로 만든 결과의 일부이며 실제 고객 후기가 아니에요. <Link href="/consultation-samples/" prefetch={false}>상담 결과 예시 전체 보기</Link></p>
      </div>
    </section>

    {/* 6. 가볍게 먼저: 무료 진입. */}
    <section className={`${styles.band} ${styles.paper} ${styles.freeBand}`} aria-labelledby="homeFreeTitle" data-cd-cross-sell="/">
      <div className={`${styles.wrap} ${styles.split}`}>
        <div className={styles.sectionHead}>
          <h2 id="homeFreeTitle" className={styles.h2}>오늘의 운세를 보고,<br />내일도 미리 만나보세요.</h2>
          <p className={styles.lead}>사주·숙요점·베다점·수비학, 네 가지 관점으로 오늘 하루를 읽어 보세요. 내일의 운세도 미리 열어 두 날의 흐름을 비교할 수 있어요.</p>
          <Link className={styles.more} href="/today/?period=tomorrow" prefetch={false}>내일 운세 미리 보기 <span aria-hidden="true">→</span></Link>
          <p className={styles.lead}>여기서 소개하는 운세와 기본 차트는 결제 없이 볼 수 있어요.</p>
          <p className={styles.note}>일부 운세는 로그인이 필요해요. 마스터 상담과 영냥이 상담, 별도 프리미엄 리포트는 유료예요.</p>
        </div>
        <div>
          <ul className={styles.free}>
            <li><Link href="/today/" prefetch={false}><span><strong suppressHydrationWarning data-cd-copy="home.landing.daily.title">오늘의 운세</strong><small suppressHydrationWarning data-cd-copy="home.landing.daily.body">사주부터 수비학까지, 네 가지 풀이로 만나는 오늘</small></span><FortuneIcon method="today" /><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/fortune/weekly/" prefetch={false}><span><strong suppressHydrationWarning data-cd-copy="home.landing.weekly.title">이번 주 운세</strong><small suppressHydrationWarning data-cd-copy="home.landing.weekly.body">내 띠나 별자리로 한 주의 흐름 살펴보기</small></span><FortuneIcon method="astrology" /><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/compatibility/tti/" prefetch={false}><span><strong suppressHydrationWarning data-cd-copy="home.landing.zodiac.title">띠궁합</strong><small suppressHydrationWarning data-cd-copy="home.landing.zodiac.body">우리 두 사람의 띠는 어떻게 어울릴까요?</small></span><FortuneIcon method="zodiac-v1" /><span aria-hidden="true">→</span></Link></li>
            <li><Link href="/manse/" prefetch={false}><span><strong suppressHydrationWarning data-cd-copy="home.landing.manse.title">만세력</strong><small suppressHydrationWarning data-cd-copy="home.landing.manse.body">태어난 날과 시간으로 내 사주 여덟 글자 보기</small></span><FortuneIcon method="saju" /><span aria-hidden="true">→</span></Link></li>
          </ul>
          <details className={styles.moreFree}>
            <summary>운세와 차트 <span>5가지 더 보기</span><span suppressHydrationWarning data-cd-copy="home.landing.collapse">접기</span></summary>
            <ul className={styles.free}>
              <li><Link href="/fortune/monthly/" prefetch={false}><span><strong suppressHydrationWarning data-cd-copy="home.landing.monthly.title">이번 달 운세</strong><small suppressHydrationWarning data-cd-copy="home.landing.monthly.body">내 띠나 별자리로 한 달의 흐름 읽기</small></span><span aria-hidden="true">→</span></Link></li>
              <li><Link href="/fortune/son-eomneun-nal/" prefetch={false}><span><strong suppressHydrationWarning data-cd-copy="home.landing.calendar.title">손 없는 날 달력</strong><small suppressHydrationWarning data-cd-copy="home.landing.calendar.body">이사 날짜를 고를 때 참고하는 날 살펴보기</small></span><span aria-hidden="true">→</span></Link></li>
              <li><Link href="/fortune/samjae/" prefetch={false}><span><strong suppressHydrationWarning data-cd-copy="home.landing.samjae.title">삼재띠 계산표</strong><small suppressHydrationWarning data-cd-copy="home.landing.samjae.body">전통에서 삼재로 보는 세 해 확인하기</small></span><span aria-hidden="true">→</span></Link></li>
              <li><Link href="/ziwei/chart/" prefetch={false}><span><strong suppressHydrationWarning data-cd-copy="home.landing.ziwei.title">자미두수 명반</strong><small suppressHydrationWarning data-cd-copy="home.landing.ziwei.body">삶의 열두 영역에 놓인 별의 배치 보기</small></span><span aria-hidden="true">→</span></Link></li>
              <li><Link href="/human-design/" prefetch={false}><span><strong suppressHydrationWarning data-cd-copy="home.landing.design.title">휴먼 디자인</strong><small suppressHydrationWarning data-cd-copy="home.landing.design.body">내 에너지 흐름을 나타내는 바디그래프 보기</small></span><span aria-hidden="true">→</span></Link></li>
            </ul>
          </details>
        </div>
      </div>
    </section>
      {children}
    </details>
  </div>;
}
