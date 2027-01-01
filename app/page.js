import Image from 'next/image';
import Link from 'next/link';
import { productMasters } from '../components/fortune/master-profiles';
import { publicSeoPages, siteSeo } from "../lib/seo/siteSeo";
import { buildServiceJsonLd, buildWebPageJsonLd, buildAuthorPersonJsonLd } from "../lib/structured-data";
import { serializeJsonLd } from "../lib/seo/json-ld.mjs";
import { brandCopy } from "../lib/seo/brand-copy.mjs";
import { BRAND_FACTS } from "../lib/brand/brand-facts.mjs";
import { FOOTER_BYLINE, FOOTER_LINKS, FOOTER_NOTICE, FOOTER_TRUST_LINKS } from "../lib/brand/site-footer";
import { BUSINESS_IDENTITY } from "../lib/site-policy-config";
import BrandFriends from './components/BrandFriends';
import LegacyHomeEntry from "./components/LegacyHomeEntry";
import { HOME_QUICK_LINKS } from "../lib/seo/home-discovery.mjs";
import HomeAccountEntry from "./components/HomeAccountEntry";
import ExploreHome from "./components/ExploreHome";
import HomeDailyEntry from "./components/HomeDailyEntry";
import HomeMoonlitEntry from "./components/HomeMoonlitEntry";
import HomeLandingSections from "./components/HomeLandingSections";
import PopularTop5 from "./components/PopularTop5";
import { POPULAR_TOP5_ENABLED, POPULAR_TOP5_HOME_BODY_ENABLED } from "../js/core/popular-top5.mjs";
import { trustRecordCopy } from "../lib/marketing/trust-record.mjs";
import { homeDrawText } from "../lib/marketing/home-draw-copy.mjs";
import { founder } from "../lib/brand/founder";
import { products as yeongnyangiProducts } from "../worker/yeongnyangi/payments/catalog";
import { NativeHomeRoot, NativeHomeNav, NativeHomeText, NativeHomeCardLink, NativeHomeDictionaryText } from "./components/NativeHomeCopy";
import "./yeongnyangi/night-tokens.css";
import "./yeongnyangi/yehwa-night.generated.css";
import { CharacterGreeting } from "./components/MoonCardDraw";
import styles from "./home-main.module.css";
import { IS_APP_BUILD } from "../lib/app-build-target";
import { ROBOTS_META } from "../lib/seo/index-policy.mjs";
import { alternatesFor, HOME_HREFLANG_ROUTES, toNextLanguages } from "../lib/seo/hreflang.mjs";

// `/` 는 꿀꿀 운세의 공식 대표 홈이다(2026-10-15). 상담 앱 입구는 /ggulggul/ 이고,
// 기능 쿼리가 붙은 `/` 요청은 워커가 앱으로 보낸다(public/_worker.js 루트 분기).
// 웹 `/` 는 브랜드 관문이다(2026-12-22 사용자 요청 "진입화면과 꿀꿀운세가 너무 겹친다"): 명리학자 기록 한 줄 → 두 공간 카드 →
// 검색 한 칸 → 실제 후기·만든 사람. 주제 필터·전체 목록은 둘러보기(/ggulggul/services/)에만 둔다. 앱 빌드는 그대로다.
const { service, characters } = BRAND_FACTS;
const YEONGNYANGI = characters.find((character) => character.key === "yeongnyangi");
// 영냥이 카드의 시작 가격은 결제 카탈로그(서버 가격표)의 고등어 질문 상담에서 읽는다. 숫자를 여기 적지 않는다.
const YN_STARTER_PRICE = yeongnyangiProducts.find((product) => product.id === "saju_mackerel").priceKRW;
const YN_STARTER_LABEL = YN_STARTER_PRICE % 10000 === 0 ? `${YN_STARTER_PRICE / 10000}만 원부터` : `${YN_STARTER_PRICE.toLocaleString("ko-KR")}원부터`;
// 연이 카드의 보조 줄. /ggulggul/ 에는 오늘의 운세·꿈해몽·타로 등 무료 운세가 실제로 있다(js/core/service-registry.js 의 price: "무료").
// 영냥이 카드의 시작 가격 줄과 높이를 맞추려고 둔 사실 문구이며 가격 값이 아니다.
const YEONI_STARTER_LABEL = "무료 운세부터";
const HOME_TITLE = "꿀꿀 운세 | 사주·타로·자미두수 운세 상담";
const HOME_DESCRIPTION = "꿀꿀 운세는 명리학자 박병하(네오)가 만든 운세 서비스예요. 사주·궁합·타로·자미두수를 살펴보고, 고민은 영냥이 상담에서 챕터별로 읽어 보세요.";
// summary_large_image 카드라 1200×630 공유 이미지를 쓴다. 정적 홈 셸(index.html)과 같은 그림이다.
const HOME_IMAGE = siteSeo.defaultOgImage;
const ART = "/images/home/illustrated";
// 카드 그림은 같은 파일명으로 다시 그려 왔고 정적 이미지는 7일 캐시된다(public/_headers).
// 그림을 바꾸면 이 값을 올려야 이미 방문한 브라우저도 새 그림을 받는다(10-17 운영에서 옛 그림이 남은 사고).
const CARD_ART_REV = "?v=20261017";

export const metadata = {
  metadataBase: new URL(service.siteUrl),
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  keywords: [service.name, ...service.alternateNames, `${service.name} 공식`, YEONGNYANGI.serviceName, "무료 만세력", "무료 타로", "영냥이", "자미두수", "베다점", "숙요점", "휴먼 디자인", "MBTI", ...publicSeoPages.home.keywords],
  // 대표 홈은 자기 자신이 정본이고, 홈 hreflang 묶음의 한국어 대표·x-default 다(2026-11-14). /ggulggul/ 은 묶음에 없다.
  alternates: { canonical: service.homeUrl, languages: toNextLanguages(alternatesFor(HOME_HREFLANG_ROUTES)) },
  robots: ROBOTS_META.INDEX,
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: service.homeUrl,
    siteName: service.name,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [{ url: HOME_IMAGE, width: 1200, height: 630, alt: HOME_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [HOME_IMAGE],
  },
};

// 두 상담가의 역할과 실제 진입을 한 링크로 묶는다.
// /ggulggul/ 은 Next RSC 페이로드가 없는 정적 셸이라 next/link 대신 <a> 로 연다(external).
const CARDS = [
  { key: "yeoni", className: "yeoniCard", art: "yeoni", name: "꽃돼지 꿀꿀운세", href: service.appEntryPath, external: true, webName: "연이의 운세\u00a0· 꽃정원", webEyebrow: `${service.name} · 꽃돼지 연이`, webTagLead: "넓게 읽어요.", tag: "사주와 여러 운세로 내 흐름 전체를", webPrice: YEONI_STARTER_LABEL, nativeTag: "사주·타로부터 주제별 운세와 상담을 골라보세요.", action: "꿀꿀운세 들어가기", webAction: `${service.name} 카드 뽑기` },
  { key: "yn", className: "ynCard", art: "yeongnyangi", name: YEONGNYANGI.serviceName, href: YEONGNYANGI.path, webName: YEONGNYANGI.name, webEyebrow: "생선 주면 운세 봐주는", webTagLead: "깊게 읽어요.", tag: "마음에 걸린 질문 하나를 끝까지", webPrice: YN_STARTER_LABEL, nativeTag: "궁금한 질문과 상황을 중심으로 깊이 살펴보세요.", action: "영냥이 만나기", webAction: "영냥이 카드 뽑기", night: true },
];
// 첫 화면 두 장 카드(2026-12-14 「두 세계의 문」). 카드는 첫 화면에 한 번만 그린다. 가격 줄은 위 계산 그대로다.
const DRAW_CARDS = [
  { side: "ggulggul", href: service.appEntryPath, art: "/images/home/atelier-v2/yeoni-576.webp", price: YEONI_STARTER_LABEL },
  { side: "yeongnyangi", href: YEONGNYANGI.path, art: "/images/home/atelier-v2/neo-576.webp", price: YN_STARTER_LABEL },
];
const CARD_ART_SIZES = "(min-width: 800px) 306px, (min-width: 641px) 38vw, 42vw";
const WEB_CARD_ART_SIZES = "(min-width: 780px) 272px, (min-width: 420px) 42vw, 40vw";
function discoveryTracking(serviceKey, placement = "directory") {
  return { "data-cd-cross-sell": "/", "data-cd-target-service": serviceKey, "data-cd-cta-placement": placement };
}

export default function HomePage() {
  const webPageJsonLd = buildWebPageJsonLd({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/" });
  // 레이아웃 Organization.founder 와 같은 @id 다. 제목의 "명리학자가 만든"을 직함·별칭·소개 페이지로 뒷받침한다.
  const founderJsonLd = { "@context": "https://schema.org", ...buildAuthorPersonJsonLd() };
  const serviceJsonLd = [
    buildServiceJsonLd({ name: service.name, description: "꽃돼지 연이가 안내하는 사주·타로·숙요점·베다점·자미두수·점성술 운세와 상담", path: service.appEntryPath }),
    buildServiceJsonLd({ name: YEONGNYANGI.serviceName, alternateName: [...YEONGNYANGI.alternateNames], description: brandCopy("yeongnyangiDescription"), path: YEONGNYANGI.path }),
  ];
  return <>
    {/* CSS 배경이라 늦게 발견된다. 홈의 가장 큰 그림이므로 먼저 받는다. */}
    {!IS_APP_BUILD && <>
      <link rel="preload" as="image" media="(width < 851px)" href="/images/home/moon-ink-1080.webp" fetchPriority="high" />
      <link rel="preload" as="image" media="(min-width: 851px)" href="/images/home/moon-ink-2172.webp" fetchPriority="high" />
    </>}
    <LegacyHomeEntry />
    {/* This public Korean entry stays visible regardless of a saved reading language. */}
    <NativeHomeRoot className={`${styles.page} ${IS_APP_BUILD ? "" : styles.webNight} ${styles.discovery}`}>
      <header className={styles.brandRow}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.brandMark} src={IS_APP_BUILD ? "/fuctionassets/%EC%97%B0%EC%9D%B4.webp" : "/images/home/illustrated/yeoni-joy-160.webp"} width={96} height={96} alt="" decoding="async" />
        <span className={styles.wordmark}>{service.name}</span>
        {!IS_APP_BUILD && <nav className={styles.desktopLinks} aria-label="상담 안내">
          <a href="#masters">마스터 소개</a><a href="#home-picks">추천 상담</a>
          <a href="/ggulggul/">연이의 꽃정원</a><a href="#catalog">상담 둘러보기</a>
        </nav>}
        <a href="/points/#moonlight-plans" className={styles.passes}>이용권</a>
        <HomeAccountEntry />
      </header>

      <main className={styles.stage}>
        <ExploreHome gate={!IS_APP_BUILD}>
        {!IS_APP_BUILD && <HomeLandingSections drawCards={DRAW_CARDS}
          recommendations={POPULAR_TOP5_ENABLED && POPULAR_TOP5_HOME_BODY_ENABLED && <PopularTop5 />}>
          <p className={styles.backToCards}><a href="#home-cards"><span aria-hidden="true">↑</span> <span suppressHydrationWarning data-cd-copy="home.draw.backToCards">{homeDrawText("home.draw.backToCards")}</span></a></p>
        </HomeLandingSections>}
        {IS_APP_BUILD && <div id="home-cards" className={styles.nativeSpread}>
        <div className={styles.head}>
          <h2 id="homeCardTitle" className={styles.title}><NativeHomeText>꿀꿀 운세에서 어떤 운세를 만나볼까요?</NativeHomeText></h2>
          <p className={styles.lead}><NativeHomeText>마음이 향하는 상담 공간을 골라보세요.</NativeHomeText></p>
        </div>
        <div className={styles.greetings}>
          <CharacterGreeting side="ggulggul" />
          <CharacterGreeting side="yeongnyangi" />
        </div>
        {/* 앱: 카드 제목(h2)의 링크를 카드 크기로 늘려 카드 전체가 한 링크다. 설명 두 줄은 aria-describedby 로 읽힌다. */}
        {IS_APP_BUILD && <ul className={styles.deck} aria-labelledby={IS_APP_BUILD ? "homeCardTitle" : "homeCardsTitle"}>
          {CARDS.map((card, index) => {
            const CardSurface = IS_APP_BUILD ? "div" : "a";
            const linkProps = { href: card.href, className: styles.cardLink, "aria-describedby": `${card.key}CardTag`, ...discoveryTracking(card.key === "yeoni" ? "ggulggul" : "yeongnyangi", "primary") };
            const art = `${ART}/app-library-${card.art}`;
            const revision = IS_APP_BUILD ? "" : CARD_ART_REV;
            return <li key={card.key} data-home-card={card.key} className={`${styles.card} ${styles[card.className]}${IS_APP_BUILD ? ` ${styles.nativeCard}` : ""}`} data-yn-night={card.night ? "" : undefined}>

              <CardSurface {...(IS_APP_BUILD ? {} : { ...linkProps, "aria-labelledby": `${card.key}CardBrand ${card.key}CardTitle ${card.key}CardAction` })} className={styles.cardSurface}>
              <picture className={styles.cardArt}>
                {!IS_APP_BUILD && <source type="image/avif" srcSet={`${art}-360.avif${revision} 360w, ${art}-600.avif${revision} 600w`} sizes={WEB_CARD_ART_SIZES} />}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${art}-360.webp${revision}`} srcSet={`${art}-360.webp${revision} 360w, ${art}-600.webp${revision} 600w`} sizes={IS_APP_BUILD ? CARD_ART_SIZES : WEB_CARD_ART_SIZES} width={360} height={450} alt="" decoding="async" loading={IS_APP_BUILD ? undefined : "lazy"} fetchPriority={IS_APP_BUILD && index === 0 ? "high" : undefined} />
              </picture>
              <div className={styles.cardCopy}>
              {!IS_APP_BUILD && <span id={`${card.key}CardBrand`} className={styles.cardBrand}>{card.webEyebrow}</span>}
              <h2 id={IS_APP_BUILD ? undefined : `${card.key}CardTitle`} className={styles.cardName}>
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                {IS_APP_BUILD ? <NativeHomeCardLink {...linkProps} name={card.name} action={card.action} external={card.external} /> : card.webName}
              </h2>
              <p id={`${card.key}CardTag`} className={styles.cardTag}>{!IS_APP_BUILD && card.webTagLead && <><b>{card.webTagLead}</b> </>}<NativeHomeText>{IS_APP_BUILD ? card.nativeTag : card.tag}</NativeHomeText>{!IS_APP_BUILD && card.webPrice && <span className={styles.cardPrice}>{card.webPrice}</span>}</p>

              <span id={IS_APP_BUILD ? undefined : `${card.key}CardAction`} className={styles.cardAction} aria-hidden={IS_APP_BUILD ? true : undefined}><NativeHomeText>{IS_APP_BUILD ? card.action : card.webAction || card.action}</NativeHomeText><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 12h15m-6-6 6 6-6 6" /></svg></span></div>
              <span className={styles.cardFoil} aria-hidden="true" />
              </CardSurface>
            </li>;
          })}
        </ul>}
        </div>}
        {IS_APP_BUILD && <section className={styles.nativeMasters} aria-labelledby="nativeMastersTitle">
          <Image src="/images/home/fusion-signature-masters-600.webp" alt="" width={600} height={400} />
          <div className={styles.nativeMastersCopy}>
            <h2 id="nativeMastersTitle"><NativeHomeText>다섯 마스터가 읽는 여섯 가지 운세</NativeHomeText></h2>
            <p><NativeHomeText>사주·자미두수·숙요점·베다점·서양 점성술·타로의 근거를 각각 살핀 뒤, AI가 고민에 맞는 해석을 풀어 드려요.</NativeHomeText></p>
            <ul className={styles.nativeMasterList}>
              {productMasters.fusion.map(({ name, role }) => <li key={name}>
                <strong><NativeHomeText>{name}</NativeHomeText></strong>
                <span><NativeHomeText>{role}</NativeHomeText></span>
              </li>)}
            </ul>
            <p><NativeHomeText>{trustRecordCopy.full}</NativeHomeText></p>
            <div className={styles.nativeMasterActions}>
              <Link href={trustRecordCopy.href} prefetch={false}><NativeHomeText>공개 원문과 실제 사건 비교하기</NativeHomeText></Link>
            </div>
          </div>
        </section>}
        {/* 결정 4(2026-12-05): 두 카드 아래 신뢰 한 줄 → 그다음 달빛 연화당. 사실은 lib/brand/founder.ts 정본 그대로(결과마다 사람이 검토한다는 뜻은 쓰지 않는다). */}
        {!IS_APP_BUILD && <p className={styles.entryTrust}><Link href="/about/#author" prefetch={false}>{founder.byline}</Link> · 풀이 글은 AI가 내 사주로 써요. 무료 운세부터 시작할 수 있어요.</p>}
        {/* 달빛 연화당: 두 서비스 카드 아래 혼자만의 온라인 절 참배 입구(2026-11-25 사용자 요청). 끄기: app/moonlit-lotus/_lib/config.ts */}
        {!IS_APP_BUILD && <HomeMoonlitEntry />}
        {IS_APP_BUILD && <><HomeMoonlitEntry /><HomeDailyEntry /></>}
        <a className={styles.widgetEntry} href={IS_APP_BUILD ? "/app/home-widget/index.html" : "/app/home-widget/"} data-cd-home-widget-entry><img src="/images/home/illustrated/yeoni-hanbok-240.webp" alt="" width="48" height="64" loading="lazy" /><span><strong><NativeHomeText>홈 화면 꾸미기</NativeHomeText></strong><small><NativeHomeText>연이의 한마디, 꽃말, 오늘의 운세와 부적을 골라 보세요.</NativeHomeText></small></span><span aria-hidden="true">→</span></a>
        </ExploreHome>
        {!IS_APP_BUILD && <div id="home-consent-slot" className={styles.consentSlot} />}
      </main>

      {/* 2026-12-15 웹 푸터: 누가 만드는지(브랜드·대표) → 세 묶음 링크(세로 목록) → 사업자 정보 표 → 고지. 앱 순서는 그대로다. */}
      <footer className={`${styles.footer}${IS_APP_BUILD ? "" : ` ${styles.webFooter}`}`}>
        {IS_APP_BUILD && <p className={styles.appBrand}><BrandFriends />{service.name}</p>}
        {!IS_APP_BUILD && <div className={styles.footBrand}>
          <p className={styles.footName}><BrandFriends />{service.name}</p>
          <p className={styles.footSpaces} suppressHydrationWarning data-cd-copy="home.footer.worlds">연이의 꽃정원 · 영냥이의 점술방</p>
          <p className={styles.byline}><Link prefetch={false} href="/about/#author">{FOOTER_BYLINE}</Link></p>
        </div>}
        <div className={styles.footerGroups}>
          {!IS_APP_BUILD && <nav className={styles.entryHelp} aria-label="주요 운세 바로가기">
            <h2 suppressHydrationWarning data-cd-copy="home.footer.guide">운세 바로가기</h2>
            {HOME_QUICK_LINKS.map(({ key, href, title }) => (
              <Link key={key} href={href} prefetch={false} {...discoveryTracking(key)}>{title}</Link>
            ))}
          </nav>}
          <nav className={styles.entryHelp} aria-label="서비스 이용 도움말">
            {!IS_APP_BUILD && <h2 suppressHydrationWarning data-cd-copy="home.footer.records">내 기록과 이용 안내</h2>}
            <Link prefetch={IS_APP_BUILD ? false : undefined} href="/faq/"><NativeHomeText>이용 안내</NativeHomeText></Link>
            <Link prefetch={IS_APP_BUILD ? false : undefined} href="/records/"><NativeHomeText>꿀꿀 운세 기록</NativeHomeText></Link>
            <Link prefetch={IS_APP_BUILD ? false : undefined} href="/records/?source=yeongnyangi"><NativeHomeText>영냥이 상담 기록</NativeHomeText></Link>
            <p className={styles.entryNote}>{IS_APP_BUILD ? <NativeHomeText>이용권과 상담 기록은 서비스별로 확인해 주세요.</NativeHomeText>
              : <a href="/points/#moonlight-plans" suppressHydrationWarning data-cd-copy="home.footer.pass">꿀단지 이용권 살펴보기</a>}</p>
          </nav>
          <div className={styles.policyGroup}>
            {!IS_APP_BUILD && <h2>정책과 문의</h2>}
            <NativeHomeNav className={styles.footerNav} aria-label="정책과 문의">
              {FOOTER_LINKS.map(link => <Link prefetch={IS_APP_BUILD ? false : undefined} key={link.href} href={link.href} className={link.strong ? styles.footerStrong : undefined}><NativeHomeDictionaryText translationKey={link.trans}>{link.text}</NativeHomeDictionaryText></Link>)}
              {!IS_APP_BUILD && <Link className={styles.bugReport} href="/feedback/" prefetch={false}>버그 제보실</Link>}
            </NativeHomeNav>
            {/* 둘째 줄(작게): dist/index.html 도 scripts/verify-adsense-readiness.mjs 의 신뢰 링크 8종 검사 대상이다. */}
            <NativeHomeNav className={`${styles.footerNav} ${styles.footerQuiet}`} aria-label="안내 페이지">
              {FOOTER_TRUST_LINKS.map(link => <Link prefetch={IS_APP_BUILD ? false : undefined} key={link.href} href={link.href}><NativeHomeDictionaryText translationKey={link.trans}>{link.text}</NativeHomeDictionaryText></Link>)}
              {!IS_APP_BUILD && <button type="button" data-cd-cookie-settings className={styles.footerButton}>쿠키 설정</button>}
            </NativeHomeNav>
          </div>
        </div>
        {IS_APP_BUILD && <p className={styles.byline}><Link prefetch={false} href="/about/#author"><NativeHomeDictionaryText translationKey="footer.byline">{FOOTER_BYLINE}</NativeHomeDictionaryText></Link></p>}
        {!IS_APP_BUILD && <h2 className={styles.businessTitle}>사업자 정보</h2>}
        <dl className={styles.business}>
          <div><dt><NativeHomeText>상호</NativeHomeText></dt><dd>{BUSINESS_IDENTITY.companyName}</dd></div>
          <div><dt><NativeHomeText>대표</NativeHomeText></dt><dd>{BUSINESS_IDENTITY.representative}</dd></div>
          <div><dt><NativeHomeText>사업자등록번호</NativeHomeText></dt><dd>{BUSINESS_IDENTITY.registrationNumber}</dd></div>
          <div><dt><NativeHomeText>통신판매업 신고</NativeHomeText></dt><dd>{BUSINESS_IDENTITY.mailOrderNumber}</dd></div>
          <div><dt><NativeHomeText>전화</NativeHomeText></dt><dd>{BUSINESS_IDENTITY.phone}</dd></div>
          <div><dt><NativeHomeText>이메일</NativeHomeText></dt><dd>{BUSINESS_IDENTITY.email}</dd></div>
          <div><dt><NativeHomeText>주소</NativeHomeText></dt><dd>{BUSINESS_IDENTITY.address}</dd></div>
        </dl>
        <p className={styles.notice}><NativeHomeDictionaryText translationKey="footer.disclaimerNote">{FOOTER_NOTICE}</NativeHomeDictionaryText></p>
        {!IS_APP_BUILD && <nav className={styles.footerNav} aria-labelledby="home-business-audience"><b id="home-business-audience"><NativeHomeDictionaryText translationKey="footer.businessAudience">기업·개발자</NativeHomeDictionaryText></b><a href="/business/api/"><NativeHomeDictionaryText translationKey="footer.businessApiLink">운세 API · 요금 및 연동</NativeHomeDictionaryText></a></nav>}
      </footer>
    </NativeHomeRoot>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd([webPageJsonLd, founderJsonLd, ...serviceJsonLd])}} />
  </>;
}
