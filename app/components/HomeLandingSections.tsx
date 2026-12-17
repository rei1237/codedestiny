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
import MoonOrnament from "./MoonOrnament";

// 공용 홈 `/` 웹 랜딩(2026-12-10 사용자 승인 v5). 정적 서버 컴포넌트 — 후기 두 묶음만 하이드레이션 뒤 불러온다.
// 상품으로 나가는 세 구역(두 세계·리포트·무료)은 data-cd-cross-sell="/" 로 cross_sell_click 을 남긴다(js/core/analytics.js 위임).
// 사실은 모두 정본 데이터에서 읽는다. 여기서 숫자·후기·표를 지어내지 않는다.
//  - 명리학자 기록: lib/marketing/trust-record.mjs (시점만 말한다. '적중'·보장 표현 금지)
//  - 경력·고지: lib/brand/founder.ts · 네오 1:1 후기: lib/brand/customer-reviews.mjs(동의·노출 확인분만)
//  - 리포트 목차·예시 문장: lib/marketing/result-samples.json · 영냥이 체계·등급: worker/yeongnyangi/payments/catalog, app/yeongnyangi/_lib/concern-pages
// 2026-12-10 v2(사용자 피드백 "가독성·별점·고급스러운 랜딩"): 밤/펄 전폭 띠, 글자는 단색 면 위에만, 리포트는 책의 차례처럼.

type Sample = {
  id: string; title: string; href: string; receives: string; kind?: string; excerpts?: string[];
  guide?: { outline?: { title: string }[]; examples?: { title: string; text: string; kind: string; sourceLabel?: string }[] };
};
const sample = (id: string) => (RESULT_SAMPLES as unknown as Sample[]).find((item) => item.id === id)!;

// 첫 화면 윗줄: 정본 문장의 앞부분("…미리 짚은 명리학자")만 쓴다.
const RECORD_LEAD = trustRecordCopy.full.split(" 박병하")[0];

// 꽃정원은 정적 셸이다. 해시 선택은 기존 카탈로그에 맡기고, 앱 전용 진입은 바꾸지 않는다.
const CONCERN_LINKS = [
  ["오늘의 운세", "/today/", "M3 18h18M5 21h14M6 15a6 6 0 0 1 12 0M12 3v3M3 7l2 2M21 7l-2 2M1 14h2M21 14h2"],
  ["연애·궁합", "/ggulggul/#services/love", "M12 21S2 14 2 8.5A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 10 3.5C22 14 12 21 12 21Z"],
  ["재물·일", "/ggulggul/#services/work", "M3 8h18v12H3zM8 8V4h8v4M3 12l9 2 9-2M12 13v3"],
  ["인생 흐름", "/ggulggul/#services/flow", "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2ZM16 8l-2.5 5.5L8 16l2.5-5.5Z"],
  ["타로", "/tarot/", "M5 2h14v20H5zM12 7l1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5Z"],
  ["전체 보기", "/ggulggul/#services", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
] as const;

// 첫 화면 장식(선화): 새벽 쪽 꽃가지·연꽃, 밤 쪽 초승달·금빛 별. 글자 아래(z -1)에만 깐다.
function Blossom({ x, y, r = 7, rot = 0 }: { x: number; y: number; r?: number; rot?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    {[0, 72, 144, 216, 288].map((angle) => <ellipse key={angle} cx="0" cy={-r} rx={r * 0.62} ry={r} transform={`rotate(${angle})`} />)}
    <circle r={r * 0.34} fill="#d9b26a" stroke="none" />
  </g>;
}
function Spark({ x, y, s, o = 1 }: { x: number; y: number; s: number; o?: number }) {
  const k = s * 0.26;
  return <path opacity={o} d={`M${x} ${y - s}L${x + k} ${y - k}L${x + s} ${y}L${x + k} ${y + k}L${x} ${y + s}L${x - k} ${y + k}L${x - s} ${y}L${x - k} ${y - k}Z`} />;
}
function HeroDecor() {
  return <span className={styles.heroDecor} aria-hidden="true">
    <svg className={styles.decoBranch} viewBox="0 0 320 170" focusable="false">
      <g fill="none" stroke="#b97894" strokeLinecap="round">
        <path d="M0 26c46 6 88 2 128 22s70 52 112 58c26 4 50-2 72-12" strokeWidth="2" />
        <path d="M84 33c10-16 26-23 44-25M150 60c-4-18 2-28 16-36M214 96c8 14 22 22 40 24" strokeWidth="1.1" />
      </g>
      <g fill="#f8d6e2" stroke="#c98aa4" strokeWidth="1">
        <Blossom x={128} y={10} rot={14} /><Blossom x={168} y={26} r={6} rot={-22} /><Blossom x={254} y={124} r={8} rot={30} /><Blossom x={62} y={34} r={5} rot={-8} />
        <ellipse cx="300" cy="92" rx="3.4" ry="5.6" transform="rotate(-30 300 92)" /><ellipse cx="96" cy="22" rx="3" ry="5" transform="rotate(40 96 22)" />
      </g>
    </svg>
    <svg className={styles.decoLotus} viewBox="0 0 260 160" focusable="false">
      <g fill="#fbe3ec" stroke="#c98aa4" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M118 116c-26 4-50-4-62-20 24-8 50 2 62 20zM142 116c26 4 50-4 62-20-24-8-50 2-62 20z" />
        <path d="M120 114c-22-6-38-22-42-44 22 0 40 18 42 44zM140 114c22-6 38-22 42-44-22 0-40 18-42 44z" />
        <path d="M130 114c-12-22-8-44 0-60 8 16 12 38 0 60z" fill="#f6c9d8" />
      </g>
      <path d="M36 140c40-12 148-12 188 0M70 152c30-7 90-7 120 0" fill="none" stroke="#d9b26a" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
    <svg className={styles.decoMoon} viewBox="0 0 100 100" focusable="false">
      <path d="M62 12a40 40 0 1 0 0 76 32 32 0 1 1 0-76z" fill="#e5c58e" />
      <g fill="#e5c58e"><Spark x={86} y={20} s={6} /><Spark x={18} y={82} s={4} o={0.7} /></g>
    </svg>
    <svg className={styles.decoSparks} viewBox="0 0 320 200" focusable="false">
      <g fill="#e5c58e">
        <Spark x={40} y={40} s={7} /><Spark x={268} y={30} s={5} o={0.8} /><Spark x={150} y={120} s={9} o={0.9} /><Spark x={296} y={150} s={6} o={0.7} /><Spark x={92} y={178} s={4} o={0.6} />
        <circle cx="210" cy="80" r="1.6" /><circle cx="118" cy="62" r="1.3" opacity=".7" /><circle cx="236" cy="184" r="1.4" opacity=".8" /><circle cx="20" cy="132" r="1.2" opacity=".6" />
      </g>
    </svg>
  </span>;
}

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
const MASTER_NAMES = productMasters.fusion.map(({ name }) => name).join("·");
const ARCHIVE = {
  records: { href: "/records/", label: "꿀꿀 운세 기록" },
  library: { href: "/yeongnyangi/library/", label: "영냥이 상담 기록" },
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
        <h4>목차</h4>
        <ol className={styles.reportToc}>{outline.map((title) => <li key={title}>{title}</li>)}</ol>
      </div>
      {charts && <div><h4>결과 화면의 표·차트</h4><p>{charts}</p></div>}
      <ReportExample item={item} />
      <p className={styles.reportLinks}>
        <a href={item.href}>구성 자세히 보기 <span aria-hidden="true">→</span></a>
        <a href={place.href}>{place.label}에서 다시 보기 <span aria-hidden="true">→</span></a>
      </p>
    </div>
  </details>;
}

export default function HomeLandingSections({ drawCards }: { drawCards: MoonDrawCard[] }) {
  // 영냥이 시작 가격 줄은 app/page.js 가 결제 카탈로그에서 계산해 카드에 넘긴 값을 그대로 쓴다.
  const YN_PRICE = drawCards.find((card) => card.side === "yeongnyangi")?.price;
  const DAWN_PRICE = drawCards.find((card) => card.side === "ggulggul")?.price;
  return <div className={styles.landing}>
    {/* 1. 첫 화면(2026-12-14 「두 세계의 문」): 왼쪽 새벽 꽃정원 · 오른쪽 밤 점술방. 가운데 종이 액자에 공개 기록 + 근거 링크 → 제목 → 한 줄 설명,
        그 아래 두 세계의 문(카드) → 고지문. 기록 문구·근거 링크·고지문은 이 한 구역 안에 함께 둔다(따로 옮기지 않는다). */}
    <section className={`${styles.band} ${styles.hero}`} aria-labelledby="webServiceTitle">
      <span className={styles.heroWorlds} aria-hidden="true" />
      <span className={styles.heroStars} aria-hidden="true" />
      <HeroDecor />
      <div className={`${styles.wrap} ${styles.heroGrid}`}>
        <div className={styles.plaque}>
          <MoonOrnament />
          <h1 id="webServiceTitle" tabIndex={-1} className={`${styles.h1} ${styles.heroTitle}`}>{homeDrawText("home.hero.title")}</h1>
          <nav className={styles.concerns} aria-label="고민별 운세 바로가기">
            {CONCERN_LINKS.map(([label, href, icon]) => <a key={href} href={href}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
              {label}
            </a>)}
          </nav>
          <p className={styles.heroBody}>{homeDrawText("home.hero.body")}</p>
        </div>
        <div id="home-cards" className={styles.heroDraw}>
          <MoonCardDraw cards={drawCards} />
          <div className={styles.disclaimer}>
            <p className={styles.eyebrow}>{RECORD_LEAD} <span className={styles.nowrap}><Link className={styles.proof} href={trustRecordCopy.href} prefetch={false}>{trustRecordCopy.link}</Link></span></p>
            <p>{homeDrawText("home.hero.disclaimer")}</p>
          </div>
        </div>
      </div>
    </section>

    {/* 2. 두 세계 한눈에(2026-12-14): 왼쪽 연이의 꽃정원(넓게) · 오른쪽 영냥이의 점술방(깊게). 역할·체계·등급은 정본에서 읽는다. */}
    <div className={styles.worlds} data-cd-cross-sell="/">
      <section className={`${styles.world} ${styles.worldDawn}`} aria-labelledby="homeWideTitle">
        <div className={styles.worldInner}>
          <h2 id="homeWideTitle" className={styles.worldTitle}>연이의 꽃정원</h2>
          <p className={styles.worldLead}>사주와 여러 운세를 겹쳐, 내 흐름 전체를 <em>넓게</em> 읽어요.</p>
          <ul className={styles.masterRow} aria-label="장을 맡는 다섯 마스터">
            {productMasters.fusion.map(({ name, role, avatar }) => <li key={name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={avatar} width={56} height={56} alt="" loading="lazy" decoding="async" />
              <strong>{name}</strong><small>{role}</small>
            </li>)}
          </ul>
          <a className={styles.more} href="/fusion-fortune/">초융합 운세 구성 보기 <span aria-hidden="true">→</span></a>
        </div>
      </section>
      <section className={`${styles.world} ${styles.worldNight}`} data-yn-night="" aria-labelledby="homeDeepTitle">
        <div className={styles.worldInner}>
          <h2 id="homeDeepTitle" className={styles.worldTitle}>영냥이의 점술방</h2>
          <p className={styles.worldLead}>마음에 걸린 질문 하나를 <em>깊게</em>, 끝까지 읽어요.</p>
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
        <h2 id="homeCompareTitle" className={styles.compareTitle}>두 곳은 이렇게 달라요</h2>
        <p className={styles.compareLead}>다루는 점술은 같고, 풀어 주는 이와 받는 결과가 달라요.</p>
        <table className={styles.compareTable} role="table" aria-labelledby="homeCompareTitle">
          <thead role="rowgroup">
            <tr role="row">
              <td role="cell" aria-hidden="true" />
              <th role="columnheader" scope="col" className={styles.colDawn}><span className={styles.colHead}><span className={styles.seal} aria-hidden="true">蓮</span>연이의 꽃정원</span></th>
              <th role="columnheader" scope="col" className={styles.colNight}><span className={styles.colHead}><span className={styles.seal} aria-hidden="true">月</span>영냥이의 점술방</span></th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            <tr role="row">
              <th role="rowheader" scope="row">다루는 점술</th>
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
              <th role="rowheader" scope="row">풀어 주는 이</th>
              <td role="cell" className={styles.cellDawn}><strong>다섯 마스터</strong>가 장을 나눠 맡아요<small>{MASTER_NAMES}</small></td>
              <td role="cell" className={styles.cellNight}><strong>영냥이</strong>가 질문 하나를 따라 읽어요</td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">받는 결과</th>
              <td role="cell" className={styles.cellDawn}>장마다 나뉜 <strong>한 권의 리포트</strong><small>대표 상담은 PDF로도 저장해요</small></td>
              <td role="cell" className={styles.cellNight}>질문 주제에 맞춘 <strong>일곱 단계</strong><small>고른 깊이만큼 읽어요</small></td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">시작 가격</th>
              <td role="cell" className={styles.cellDawn}><strong>{DAWN_PRICE}</strong><small>오늘의 운세·만세력은 결제 없이</small></td>
              <td role="cell" className={styles.cellNight}><strong>{YN_PRICE}</strong><small>생선 네 등급 · {FISH.map((fish) => packages[fish].name).join("·")}</small></td>
            </tr>
            <tr role="row">
              <th role="rowheader" scope="row">다시 보기</th>
              <td role="cell" colSpan={2}>두 곳 모두 산 결과는 <strong>추가 결제 없이</strong> 다시 열어요<small><Link href={ARCHIVE.records.href} prefetch={false}>{ARCHIVE.records.label}</Link> · <Link href={ARCHIVE.library.href} prefetch={false}>{ARCHIVE.library.label}</Link></small></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    {/* 3. 만든 사람. 사람 1:1 상담 후기와 지금의 AI 해설이 다르다는 고지를 함께 둔다. */}
    <section className={`${styles.band} ${styles.paper} ${styles.founder}`} aria-labelledby="homeFounderTitle">
      <div className={`${styles.wrap} ${styles.split}`}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>만든 사람</p>
          <h2 id="homeFounderTitle" className={styles.h2}>10년 현장 상담의 경험을<br />풀이 방식에 담았어요.</h2>
          <p className={styles.lead}>{founder.detailTrust}</p>
          <ul className={styles.facts}>
            <li><strong>{trustRecordCopy.full}</strong>{trustStoriesCopy.fine} <Link href={trustRecordCopy.href} prefetch={false}>{trustRecordCopy.link}</Link></li>
            <li><strong>{founder.credential}</strong>{founder.method}</li>
          </ul>
        </div>
        <div>
          <h3 className={styles.h3}>네오 1:1 상담 이용자 후기</h3>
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

    {/* 4. 실제 이용자 후기: 승인된 후기만 API 에서 그대로 불러온다(공용 렌더러 재사용). */}
    <section className={`${styles.band} ${styles.paper} ${styles.reviews}`} aria-labelledby="homeReviewsTitle">
      <div className={styles.wrap}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>이용자 후기</p>
          <h2 id="homeReviewsTitle" className={styles.h2}>먼저 받아 본 분들이<br />남긴 이야기예요.</h2>
          <p className={styles.lead}>공개를 승인한 이용 후기를 고치지 않고 보여 드려요.</p>
        </div>
        <div className={styles.reviewCols}>
          <div><p className={styles.colLabel}>연이의 꽃정원</p><HomePublicReviews service="ggulggul" /></div>
          <div data-yn-night=""><p className={styles.colLabel}>영냥이의 점술방</p><HomePublicReviews service="yeongnyangi" /></div>
        </div>
      </div>
    </section>

    {/* 5. 운세별 리포트: 책의 차례처럼 한 줄씩. 펼치면 목차·표/차트·예시 문장·보관함(JS 없음). */}
    <section className={`${styles.band} ${styles.paper}`} aria-labelledby="homeReportsTitle" data-cd-cross-sell="/">
      <div className={styles.wrap}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>운세별 리포트</p>
          <h2 id="homeReportsTitle" className={styles.h2}>운세마다<br />한 권의 리포트로 받아요.</h2>
          <p className={styles.lead}>펼쳐 보면 장 구성과 결과 화면의 표·차트, 실제 결과 문장을 미리 볼 수 있어요.</p>
        </div>
        <div className={styles.reportGroups}>
          <div>
            <h3 className={styles.groupTitle}>연이의 꽃정원 대표 상담</h3>
            <div className={styles.reportList}>
              {REPORTS.map(({ id, charts, archive }) => {
                const item = sample(id);
                return <Report key={id} item={item} charts={charts} archive={archive} outline={(item.guide?.outline || []).map((step) => step.title)} />;
              })}
            </div>
          </div>
          <div>
            <h3 className={styles.groupTitle}>영냥이 상담</h3>
            <div className={styles.reportList}>
              {YN_REPORTS.map(({ id, charts }) => {
                const item = sample(id);
                return <Report key={id} item={item} charts={charts} archive="library" outline={[...item.receives.split(" · "), "질문 주제에 맞춘 일곱 단계(고른 깊이만큼)"]} />;
              })}
            </div>
          </div>
        </div>
        <div className={styles.archive}>
          <h3 className={styles.h3}>하나의 리포트로 이어 읽고, 보관함에서 다시 봐요</h3>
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
          <p className={styles.kicker}>무료로 먼저</p>
          <h2 id="homeFreeTitle" className={styles.h2}>결제 없이 먼저<br />써 볼 수 있어요.</h2>
          <p className={styles.lead}>오늘의 운세와 만세력, 명반부터 가볍게 둘러보세요. 마스터 상담과 영냥이 상담은 유료예요.</p>
        </div>
        <ul className={styles.free}>
          <li><Link href="/today/" prefetch={false}><span><strong>오늘의 운세</strong><small>하루 한 번 가볍게</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/manse/" prefetch={false}><span><strong>무료 만세력</strong><small>내 사주 원국표 보기</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/ziwei/chart/" prefetch={false}><span><strong>자미두수 명반</strong><small>12궁 명반 보기</small></span><span aria-hidden="true">→</span></Link></li>
          <li><Link href="/human-design/" prefetch={false}><span><strong>휴먼 디자인</strong><small>바디그래프 보기</small></span><span aria-hidden="true">→</span></Link></li>
        </ul>
      </div>
    </section>
  </div>;
}
