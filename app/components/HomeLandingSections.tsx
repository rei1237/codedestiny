import Link from "next/link";
import HomePublicReviews from "./HomePublicReviews";
import { productMasters } from "@/components/fortune/master-profiles";
import { trustRecordCopy } from "@/lib/marketing/trust-record.mjs";
import { YEONGNYANGI_TESTIMONIAL, trustStoriesCopy } from "@/lib/brand/trust-stories.mjs";
import { founder } from "@/lib/brand/founder";
import { CUSTOMER_REVIEWS, postedMonth, visibleReviews } from "@/lib/brand/customer-reviews.mjs";
import RESULT_SAMPLES from "@/lib/marketing/result-samples.json";
import { questionOutlines } from "@/worker/yeongnyangi/fortune/question-outlines.js";
import { packages, systemNames } from "@/worker/yeongnyangi/payments/catalog";
import { tierNames } from "@/app/yeongnyangi/_lib/concern-pages";
import { homeDrawText } from "@/lib/marketing/home-draw-copy.mjs";
import MoonCardDraw, { type MoonDrawCard } from "./MoonCardDraw";
import styles from "./home-landing.module.css";

// 공용 홈 `/` 웹 랜딩(2026-12-10 사용자 승인 v5). 정적 서버 컴포넌트 — 후기 두 묶음만 하이드레이션 뒤 불러온다.
// 상품으로 나가는 네 구역(넓게·깊게·리포트·무료)은 data-cd-cross-sell="/" 로 cross_sell_click 을 남긴다(js/core/analytics.js 위임).
// 사실은 모두 정본 데이터에서 읽는다. 여기서 숫자·후기·표를 지어내지 않는다.
//  - 명리학자 기록: lib/marketing/trust-record.mjs (시점만 말한다. '적중'·보장 표현 금지)
//  - 경력·고지: lib/brand/founder.ts · 네오 1:1 후기: lib/brand/customer-reviews.mjs(동의·노출 확인분만)
//  - 리포트 목차·예시 문장: lib/marketing/result-samples.json · 영냥이 목차: worker/yeongnyangi/fortune/question-outlines.js
// 2026-12-10 v2(사용자 피드백 "가독성·별점·고급스러운 랜딩"): 밤/펄 전폭 띠, 글자는 단색 면 위에만, 리포트는 책의 차례처럼.

type Sample = {
  id: string; title: string; href: string; receives: string; kind?: string; excerpts?: string[];
  guide?: { outline?: { title: string }[]; examples?: { title: string; text: string; kind: string; sourceLabel?: string }[] };
};
const sample = (id: string) => (RESULT_SAMPLES as unknown as Sample[]).find((item) => item.id === id)!;

// 첫 화면 윗줄: 정본 문장의 앞부분("…미리 짚은 명리학자")만 쓴다.
const RECORD_LEAD = trustRecordCopy.full.split(" 박병하")[0];

// 첫 화면 제목·주장: 한 톤 낮출 부분과 금박 부분을 문구 모듈의 키로 나눈다.
const splitAt = (text: string, part: string) => { const at = text.indexOf(part); if (at < 0) throw new Error(`home hero: "${part}" not in "${text}"`); return [text.slice(0, at), text.slice(at + part.length)]; };
const TITLE_MUTED = homeDrawText("home.hero.titleMuted");
const [TITLE_BEFORE, TITLE_AFTER] = splitAt(homeDrawText("home.hero.title"), TITLE_MUTED);
const CLAIM_FOIL = homeDrawText("home.hero.claimFoil");
const [CLAIM_BEFORE] = splitAt(homeDrawText("home.hero.claim"), CLAIM_FOIL);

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
  const ynOutline = questionOutlines.money.map((step: { title: string }) => step.title);
  return <div className={styles.landing}>
    {/* 1. 첫 화면(2026-12-12 「달빛 예화」): 공개 기록 + 근거 링크 → 질문형 제목 → 두 장 카드 뽑기 → 고지문.
        적중 주장·근거 링크·고지문은 이 한 구역 안에 함께 둔다(따로 옮기지 않는다). LCP 후보는 H1 텍스트다 — 카드 앞면 그림은 뒤집기 전까지 보이지 않아 늦게 받는다. */}
    <section className={`${styles.band} ${styles.night} ${styles.hero}`} aria-labelledby="webServiceTitle">
      <span className={styles.heroStars} aria-hidden="true" />
      <svg className={styles.heroClouds} viewBox="0 0 1200 80" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <path d="M0 70c60-18 120-18 180 0s120 18 180 0M140 52c0-12 18-16 26-6 6-14 28-12 28 2 14-4 20 12 6 18h-52c-10 0-14-8-8-14zM600 70c60-18 120-18 180 0s120 18 180 0M760 44c0-12 18-16 26-6 6-14 28-12 28 2 14-4 20 12 6 18h-52c-10 0-14-8-8-14zM1020 58c0-9 13-12 19-4 5-10 21-9 21 1 10-3 15 9 5 13h-38c-8 0-10-6-7-10z" />
      </svg>
      <div className={`${styles.wrap} ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>{RECORD_LEAD} <span className={styles.nowrap}><Link className={styles.proof} href={trustRecordCopy.href} prefetch={false}>{trustRecordCopy.link}</Link></span></p>
          <h1 id="webServiceTitle" tabIndex={-1} className={`${styles.h1} ${styles.heroTitle}`}><span className={styles.titleText}>{TITLE_BEFORE}<span className={styles.titleMuted}>{TITLE_MUTED}</span>{TITLE_AFTER}</span></h1>
          <p className={styles.claim}>{CLAIM_BEFORE}<em className={styles.foil}>{CLAIM_FOIL}</em></p>
        </div>
        <div id="home-cards" className={styles.heroDraw}>
          <MoonCardDraw cards={drawCards} variant="hero" />
          <p className={styles.disclaimer}>{homeDrawText("home.hero.disclaimer")}</p>
        </div>
        <p className={styles.heroBody}>{homeDrawText("home.hero.body")}</p>
      </div>
    </section>

    {/* 2. 만든 사람. 사람 1:1 상담 후기와 지금의 AI 해설이 다르다는 고지를 함께 둔다. */}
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
          <ul className={styles.neoReviews}>
            {NEO_REVIEWS.map(({ review, text }) => <li key={review.id}>
              {review.highlight && <p className={styles.pull} aria-hidden="true">{review.highlight}</p>}
              <p className={styles.bubble}>{text}</p>
              <p className={styles.meta}>실제 이용자 후기 · 원문 발췌 · 게시 동의 · <time dateTime={review.postedAt}>{postedMonth(review)} 블로그 게시</time></p>
            </li>)}
          </ul>
          <p className={styles.note}>위 후기는 사람이 직접 진행한 네오 1:1 상담에 대한 것이에요. 지금의 마스터 상담은 계산 결과를 바탕으로 AI가 해설하며, 상담사가 결과마다 직접 답하는 방식은 아닙니다. 개인 경험에 따른 후기이며 결과를 보장하지 않습니다.</p>
        </div>
      </div>
    </section>

    {/* 3. 실제 이용자 후기: 승인된 후기만 API 에서 그대로 불러온다(공용 렌더러 재사용). */}
    <section className={`${styles.band} ${styles.paper} ${styles.reviews}`} aria-labelledby="homeReviewsTitle">
      <div className={styles.wrap}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>이용자 후기</p>
          <h2 id="homeReviewsTitle" className={styles.h2}>먼저 받아 본 분들이<br />남긴 이야기예요.</h2>
          <p className={styles.lead}>공개를 승인한 이용 후기를 고치지 않고 보여 드려요.</p>
        </div>
        <div className={styles.reviewCols}>
          <div><p className={styles.colLabel}>연이 쪽 <small>넓게 읽기</small></p><HomePublicReviews service="ggulggul" /></div>
          <div data-yn-night=""><p className={styles.colLabel}>영냥이 쪽 <small>깊게 읽기</small></p><HomePublicReviews service="yeongnyangi" /></div>
        </div>
      </div>
    </section>

    {/* 4. 연이는 넓게: 초융합 운세와 다섯 마스터(역할은 master-profiles 정본). */}
    <section className={`${styles.band} ${styles.night} ${styles.wide}`} aria-labelledby="homeWideTitle" data-cd-cross-sell="/">
      <div className={styles.wrap}>
        <div className={styles.wideHead}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>연이의 운세 · 꽃정원</p>
            <h2 id="homeWideTitle" className={styles.h2}>연이는 <em>넓게</em> 읽어요.<br />여섯 체계를 겹쳐 내 흐름 전체를.</h2>
            <p className={styles.lead}>대표 상담 초융합 운세는 같은 생년월일시를 여섯 체계로 각각 계산하고, 체계마다 잘 보는 자리를 맡겨요. 한 체계에서 스쳐 간 이야기가 다른 체계에서 근거를 얻으면서 풀이가 한 겹씩 깊어져요.</p>
            <a className={styles.more} href="/fusion-fortune/">초융합 운세 구성 보기 <span aria-hidden="true">→</span></a>
          </div>
          <figure className={styles.wideArt}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/home/fusion-signature-masters-600.webp" width={600} height={400} alt="다섯 마스터가 별자리 지도와 타로 카드가 펼쳐진 탁자에 둘러앉은 일러스트" loading="lazy" decoding="async" />
            <figcaption>여섯 체계, 다섯 마스터, 한 사람의 이야기</figcaption>
          </figure>
        </div>
        <ul className={styles.masters} aria-label="장을 맡는 다섯 마스터">
          {productMasters.fusion.map(({ name, role, avatar, line }) => <li key={name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={avatar} width={128} height={128} alt="" loading="lazy" decoding="async" />
            <span><strong>{name}</strong><small>{role}</small>{line}</span>
          </li>)}
        </ul>
      </div>
    </section>

    {/* 5. 영냥이는 깊게: 질문 → 주제별 7단계 목차 → 체계 → 깊이. */}
    <section className={`${styles.band} ${styles.yn}`} data-yn-night="" aria-labelledby="homeDeepTitle" data-cd-cross-sell="/">
      <div className={styles.wrap}>
        <div className={styles.sectionHead}>
          <p className={styles.kicker}>생선 주면 운세 봐주는 영냥이</p>
          <h2 id="homeDeepTitle" className={styles.h2}>영냥이는 <em>깊게</em> 읽어요.<br />마음에 걸린 질문 하나를 끝까지.</h2>
          <p className={styles.lead}>질문을 먼저 읽고, 그 질문에 맞는 순서로 풀어요. 같은 돈 고민도 질문에 따라 목차가 달라져요.</p>
        </div>
        <ol className={styles.flow}>
          <li><strong>질문 읽기</strong>일·돈·연애·관계처럼 질문이 어느 주제인지 먼저 가려요.</li>
          <li><strong>주제별 목차</strong>주제마다 다른 일곱 단계 목차로 짜요.</li>
          <li><strong>체계 고르기</strong>{Object.values(systemNames).join("·")} 중에서 골라요.</li>
          <li><strong>깊이 고르기</strong>고른 깊이만큼 목차를 더 내려가요.</li>
        </ol>
        <div className={styles.split}>
          <div className={styles.demo}>
            <p className={styles.chip}>예시 질문 · 돈</p>
            <p className={styles.demoQ}>“부업을 시작해도 괜찮을까?”</p>
            <ol>{ynOutline.map((title: string) => <li key={title}>{title}</li>)}</ol>
          </div>
          <div>
            <dl className={styles.tiers}>
              {FISH.map((fish) => <div key={fish}><dt>{packages[fish].name}</dt><dd>{tierNames[fish]}</dd></div>)}
            </dl>
            <figure className={styles.letter}>
              <blockquote>{YEONGNYANGI_TESTIMONIAL.title}</blockquote>
              <figcaption>{YEONGNYANGI_TESTIMONIAL.source} · 원문 발췌<br />{trustStoriesCopy.fine}</figcaption>
            </figure>
            <a className={styles.more} href="/yeongnyangi/">영냥이에게 질문하러 가기 <span aria-hidden="true">→</span></a>
          </div>
        </div>
      </div>
    </section>

    {/* 6. 운세별 리포트: 책의 차례처럼 한 줄씩. 펼치면 목차·표/차트·예시 문장·보관함(JS 없음). */}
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

    {/* 7. 가볍게 먼저: 무료 진입. */}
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
