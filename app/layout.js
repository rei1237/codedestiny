import "../styles/press-coverage.css";
import "../styles/globals.css";
import "../styles/theme-tokens.css";
import "../styles/ds/tokens.css";
import "../styles/payment-moonlight.css";
import "./yeongnyangi/night-tokens.css";
import "../styles/moonlit-birth-form.css";
import "../styles/feature-marketing-detail.css";
import "../styles/mobile-bottom-nav.css";
import "../styles/yehwa-motifs-nav.css";
import "../styles/fortune-reading-actions.css";
import { ToastProvider } from "./components/Toast";
import { PaymentProcessingProvider } from "./components/PaymentProcessingContext";
import Script from "next/script";
import { IS_APP_BUILD } from "../lib/app-build-target";
import NavigationProvider from "./providers/NavigationProvider";
import UserSessionProvider from "./providers/UserSessionProvider";
import UnlockProvider from "./providers/UnlockProvider";
import AppChrome from "./components/AppChrome";
import RuntimeClientGuards from "./components/RuntimeClientGuards";
import ShellHomeHardNavGuard from "./components/ShellHomeHardNavGuard";
import ActivationEntry from './components/activation/ActivationEntry';
import { SEO_CORE_KEYWORDS } from "../lib/seo-metadata";
import { siteSeo } from "../lib/seo/siteSeo";
import { ROOT_OPEN_GRAPH } from "../lib/seo/page-open-graph";
import { serializeJsonLd } from "../lib/seo/json-ld.mjs";
import {
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
} from "../lib/structured-data";
import { ROBOTS_META } from "../lib/seo/index-policy.mjs";

// The floral home background only stays on the app bundle's home; the web home is night-toned
// (12-12) and hides it, so the web build does not fetch the image ahead of the LCP title.
const HOME_FLORAL_HINT = IS_APP_BUILD ? `
  if (location.pathname === '/' && window.matchMedia && window.matchMedia('(max-width: 640px)').matches && !document.querySelector('link[data-home-floral]')) {
    var floralPreload = document.createElement('link');
    floralPreload.rel = 'preload';
    floralPreload.as = 'image';
    floralPreload.fetchPriority = 'high';
    floralPreload.setAttribute('data-home-floral', '');
    floralPreload.href = '/images/home/illustrated/moon-floral-' + (document.documentElement.dataset.cdTheme === 'neo' ? 'dark' : 'light') + '-480.webp';
    document.head.appendChild(floralPreload);
  }` : "";

const notoSansKRVariable = "font-noto-sans-kr-offline";

const ROOT_LAYOUT_COPY = {
  ko: {
    insightsRssTitle: "꿀꿀 운세 Insights RSS",
  },
  en: {
    insightsRssTitle: "꿀꿀 운세 Insights RSS",
  },
  ja: {
    insightsRssTitle: "꿀꿀 운세 Insights RSS",
  },
  zh: {
    insightsRssTitle: "꿀꿀 운세 Insights RSS",
  },
};

const ROOT_SEO = {
  title: "꿀꿀 운세 | 사주·타로·영냥이 상담",
  description: "꿀꿀 운세는 사주·타로 상담 서비스입니다. 꽃돼지 연이, 네오, 영냥이와 함께 자신의 기질과 관계를 살펴보고 일상에서 선택할 방향을 찾아보세요.",
};

export const metadata = {
  charset: "utf-8",
  metadataBase: new URL(siteSeo.siteUrl),
  applicationName: siteSeo.brandName,
  title: {
    default: ROOT_SEO.title,
    template: siteSeo.titleTemplate,
  },
  description: ROOT_SEO.description,
  keywords: SEO_CORE_KEYWORDS,
  creator: siteSeo.siteName,
  publisher: siteSeo.siteName,
  category: "Fortune & Astrology",
  classification: "Fortune telling, astrology, saju, tarot",
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    telephone: false,
    address: false,
  },
  robots: ROBOTS_META.INDEX,
  icons: {
    icon: "/icons/moonlight-garden-v1-96.png",
    shortcut: "/favicon.ico",
    apple: "/icons/moonlight-garden-v1-180.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: siteSeo.brandName,
    statusBarStyle: "default",
  },
  // 🔴 여기에 `alternates` 를 다시 두지 말 것 (2026-08-27 제거).
  //    Next 는 자식이 `alternates` 를 선언하지 않으면 이 객체를 **통째로 상속**시킨다.
  //    그래서 평범한 `export const metadata = {...}` 만 쓰는 페이지 55개가 자기 URL 대신
  //    `canonical=https://code-destiny.com/` 와 홈의 hreflang 11줄을 내보내고 있었다
  //    (out/ 전수 실측 2026-08-27 — `/human-design` `/face-reading` `/nakshatra/*` 등).
  //    generatePageMetadata()·createI18nMetadata() 를 쓰는 페이지는 자기 alternates 를
  //    선언하므로 애초에 상속되지 않았다 — 즉 이 값은 **의도한 곳에는 안 닿고**
  //    의도하지 않은 곳에만 닿고 있었다. 홈 `/` 도 정적 셸 index.html 의 승격본이라
  //    이 레이아웃의 메타데이터가 덮이므로, 홈의 canonical·hreflang 은 셸의 <head> 와
  //    사이트맵(scripts/generate-sitemap.mjs 의 i18nRouteGroups)이 담당한다.
  //    회귀 가드: scripts/verify-adsense-readiness.mjs 의 verifyNoInheritedHomeCanonical.

  // 하위 페이지가 홈 og:url·og:title 을 물려받지 않게 루트에는 공통 값(type·locale·siteName·images)만 둔다.
  // 제목·설명·URL 은 각 페이지가 자기 openGraph 로 선언한다(홈은 app/page.js). 공통 값은 pageOpenGraph 와 한 벌이다.
  openGraph: ROOT_OPEN_GRAPH,
  twitter: {
    card: siteSeo.twitterCard,
    images: [siteSeo.defaultOgImage],
  },
  // verification: 손대지 말 것 — 2026-08-13 Cloudflare DNS TXT 로 GSC 도메인 속성 인증을 마쳤다.
  // DNS 인증은 서브도메인과 http/https 를 전부 커버하므로 이 메타태그는 필요 없다.
  // (아래 주석은 URL 접두어 속성을 따로 만들 때를 위한 참고로만 남긴다. 정적 셸의 같은
  //  placeholder 도 주석 안이라 아무것도 나가지 않는다.)
  // 원래 안내: Google Search Console 등록 후 아래 주석을 해제하고 실제 코드를 넣을 것.
  // GSC(https://search.google.com/search-console) → 속성 추가 → "HTML 태그" 방식의 content 값.
  // 정적 홈(index.html)의 <head>에도 동일한 <meta name="google-site-verification">를 넣어야 함(루트 index.html 수정 후 npm run sync:public).
  // verification: {
  //   google: "GOOGLE_SITE_VERIFICATION_CODE_HERE",
  // },
  other: {
    // Google AdSense 소유권 검증 메타태그. 광고를 서빙하지 않는 검증 전용 신호라
    // canLoadAdsense 정책(홈/도구 페이지 광고 차단)과 무관하게 전 페이지에 넣어도 안전.
    // 정적 셸 홈(/)은 이 레이아웃이 커버하지 못하므로 6미러 <head>에도 별도 삽입됨.
    "google-adsense-account": "ca-pub-9863227498729828",
    // 2026-08-14 확인: 유효한 등록 코드는 이것 하나다(사용자가 서치어드바이저에서 재등록).
    // 예전에 정적 셸(구 등록분)과 이 레이아웃(신 등록분)이 서로 다른 코드를 병기하고 있었다.
    "naver-site-verification": "7b6c0226cae15c61e2582eea0d9378e241ef2167",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#070b1f" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
  colorScheme: "dark light",
};

// 🔴 name 을 여기에 손으로 적지 않는다. 정본은 lib/brand/brand-facts.mjs 이고 lib/seo/siteSeo.ts 의 brandName 으로 내려온다.
//
// 같은 @id(https://code-destiny.com/#website)를 홈(승격된 정적 셸)과 나머지 400여 Next 라우트
// (이 레이아웃)가 각각 선언하므로 두 값이 글자 단위로 같아야 한다. 예전에는 여기 이름을 손으로
// 적어 두는 바람에 **3중 드리프트**가 났다 — 셸 "CODE DESTINY (꿀꿀운세)" vs 여기
// "꿀꿀운세 — Code Destiny" vs buildWebsiteJsonLd 기본값 "Code Destiny"(2026-08-16 실측).
// 이제 override 를 없애 세 번째 값이 생길 자리를 아예 지웠다. 셸과의 일치는
// __tests__/ui/locale-footer.static.test.js 가 강제한다.
const BRAND_WEBSITE_JSON_LD = buildWebsiteJsonLd("ko");

// 🔴 WebPage 노드를 여기에 넣지 말 것. 이 layout 은 모든 Next 라우트의 <head> 이므로
// 홈 기준 WebPage 를 박으면 전 페이지가 "나는 홈페이지"라고 선언하게 된다
// (2026-08-16 실측: out/saju/index.html 에 `/#webpage`(홈 name·url)와 `/saju/#webpage` 가 공존).
// 게다가 홈 `/` 은 승격된 정적 셸이 서빙하므로 이 노드는 홈에는 애초에 닿지도 않았다.
// Organization·WebSite 는 @id 앵커된 사이트 단위 엔티티라 전 페이지 반복이 정상이다.
// 페이지별 WebPage 는 각 라우트가 만든다(SeoLandingTemplate·buildFortuneJsonLd·I18nSeoPageTemplate).
const jsonLdGraph = {
  "@context": "https://schema.org",
  "@graph": [buildOrganizationJsonLd(), BRAND_WEBSITE_JSON_LD],
};

export default function RootLayout({ children }) {
  return (
    // 프리페인트 스크립트가 하이드레이션 전에 data-cd-theme 를 찍는다. 이 요소의 속성 불일치만 허용한다(자식에는 번지지 않음).
    <html lang="ko" dir="ltr" className={notoSansKRVariable} suppressHydrationWarning>
      <head>
        <script src="/js/pwa-lifecycle.js?v=build-cd6023488f32" defer />
        <Script src="/js/core/pass-verdict.js?v=build-9e70161b978b" strategy="beforeInteractive" />
        <Script src="/js/core/auth-hint.js?v=build-ce0e961efebc" strategy="beforeInteractive" />
        {/* 앱 판별 정본. checkout-entry 가 진입 분기에서 읽으므로 그보다 먼저 둔다. */}
        <Script src="/js/core/app-context.js?v=20261118-app-context-v2" strategy="beforeInteractive" />
        <Script src="/js/core/play-display-price.js" strategy="beforeInteractive" />
        <Script src="/js/core/checkout-entry.js?v=build-9e70161b978b" strategy="beforeInteractive" />
        <Script src="/js/core/access-store.js?v=20260804-access-v3" strategy="beforeInteractive" />
        <Script src="/js/core/payment-service.js?v=20260804" strategy="beforeInteractive" />
        {/* GA4 측정 ID 는 공개 식별자다. 값이 없으면 analytics.js 가 통째로 no-op 이 되므로
            (아래 스크립트는 항상 붙여 두고) 여기서만 주입한다. 정적 셸은 자기 <head> 에서
            같은 전역(window.__CD_GA_ID)을 설정한다 — 런타임 계약은 하나다. */}
        {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ? (
          <script
            dangerouslySetInnerHTML={{
              __html: `window.__CD_GA_ID=${JSON.stringify(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID)};`,
            }}
          />
        ) : null}
        <Script src="/js/core/analytics.js?v=20261114-entry-source-v1" strategy="afterInteractive" />
        {/* 언어 제안 배너: 클라이언트 전용. 서버 출력에는 배너 DOM 이 없고, 스크립트는 이동시키지 않는다. */}
        <Script src="/js/cd-lang-suggest.js?v=20261102-lang-suggest-v2" strategy="lazyOnload" />
        <link rel="alternate" type="application/rss+xml" title={ROOT_LAYOUT_COPY.ko.insightsRssTitle} href="https://code-destiny.com/rss.xml" />
        {/* hreflang / og:site_name / og:locale 을 여기서 하드코딩하지 말 것.
            이 layout 은 모든 Next 라우트의 <head> 이므로, 홈 기준 값을 박으면 전 페이지가
            "내 한국어판은 홈페이지"라고 선언하게 된다(2026-08-13 실측: 색인 가능 355개 중 350개가
            canonical=/saju/ 인데 hreflang ko=/ 를 함께 내보내는 자기모순 상태였다).
            로케일 대체 URL 은 metadata.alternates.languages 가, og 는 metadata.openGraph 가
            페이지별로 생성한다. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLdGraph) }} />
        {/* 정적 셸과 동일한 라이트/다크 테마 키 공유(저장값 neo = 다크, 페르소나는 늘 연이) — hydration 전에 html 속성으로 반영 (FOUC 방지).

            예전에는 Capacitor 앱이면 저장값이 없을 때 네오(다크)를 기본으로 강제했다. 그때는 앱이
            /app 허브(다크)를 띄웠기 때문이다. 지금 앱은 셸(연이 라이트)을 띄우므로 그 강제가
            셸↔React 페이지를 오갈 때마다 다크↔라이트 번쩍임을 만든다(앱에서 테마 토글도 제거했다).
            그래서 앱 분기를 없애고 웹과 동일하게 '저장값이 neo 일 때만 네오'로 통일한다.

            🔴 이 속성은 이제 실제로 화면을 바꾼다 — 지우면 /diary 가 통째로 라이트에 갇힌다.
            `app/diary/_styles/diary.module.css` 의 --dy-* 두 벌이 이 속성(html[data-cd-theme="neo"])
            으로 갈리므로, 이 한 줄이 다이어리의 유일한 네오 진입점이다(PR-G, 2026-09-06).

            그 밖의 App Router 라우트에서는 여전히 도달 범위가 거의 없다 — 오해 방지를 위해 남긴다.
            속성이 붙으면 styles/theme-tokens.css 의 --cd-* 페르소나 토큰이 뒤집히지만, 그 토큰을
            읽는 파일이 5개뿐이고 그중 홈 모듈은 셸 승격 탓에 렌더되지 않는다. 실측 2026-08-24
            (스테이징, pig↔neo 픽셀 대조): /about·/privacy-policy·/saju·/health-report/guide·
            /destiny-compass 모두 **차이 0**. 🔴 "App Router 는 네오 단일 세계"라고 적혀 있던
            문장은 /diary 가 두 벌을 갖게 되면서 더 이상 참이 아니다(docs/context/design-and-ui.md). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try {
              if (localStorage.getItem('fortuneThemeModeStateV1') === 'neo') document.documentElement.dataset.cdTheme = 'neo';
            } catch (e) {}
            ${HOME_FLORAL_HINT}`,
          }}
        />
        {/* 청크 로드 실패 1회 재시도 — 실패한 URL 에 캐시 우회 쿼리를 붙여 다시 받는다.

            Cloudflare 는 Pages 가 배포 전환 틈새에 내보낸 404 를 max-age=172800(2일)로 캐시한다.
            그러면 오리진에 파일이 멀쩡히 있어도 그 URL 만 이틀간 죽어, HTML 은 no-store 라
            새로고침해도 같은 URL 을 다시 요청하므로 화면이 계속 에러 폴백에 갇힌다
            (2026-07-22 운명 찻집 사고 — 같은 파일이 쿼리를 붙이면 200 이었다).
            app/error.tsx 의 '경로당 1회 새로고침'은 구 HTML 이 삭제된 청크를 가리키는 경우용이라
            이 케이스를 못 고친다. 그래서 계층을 달리해 로더 자체에서 끊는다.

            경로가 셋이라 장치도 셋이다(셋 다 필요 — 서로 대체 불가):
            (0) 스타일시트: <link rel="stylesheet"> 는 webpack 로더를 아예 타지 않고, 실패해도
                리액트가 살아 있어 화면은 그려진다 → "기능은 되는데 CSS 만 통째로 깨진" 상태가 된다
                (2026-07-30 사고 — /_next/static/css 공용 청크 하나가 죽어 React 라우트 전부가
                무스타일로 떴다). 죽은 태그 바로 뒤에 우회 URL <link> 를 꽂아 캐스케이드 순서를
                보존한 채 되받는다(head 끝에 붙이면 뒤 시트를 덮어써 순서가 뒤집힌다).
                🔴 여기서 error 리스너만으로는 못 잡는다 — Next 는 스타일시트 <link> 를 <head>
                맨 앞(이 스크립트보다 20여 태그 앞)에 박으므로, 이 스크립트가 파싱될 때쯤이면
                그 링크들의 error 는 이미 끝나 있다(실측: 리스너를 addInitScript 로 더 먼저
                걸면 잡히고, 배포본에서는 재시도 노드가 0개였다). 그래서 '이미 실패해 있는'
                링크를 나중에 훑는 스윕을 함께 돌린다. 실패 판정은 같은 출처인데도
                sheet.cssRules 접근이 throw 하거나 sheet 가 null 인 것으로 한다(정상 시트는
                빈 파일이어도 CSSRuleList 를 돌려준다).
                DOMContentLoaded 에서는 'sheet 는 있는데 cssRules 가 throw' 인 확실한 실패만
                걷고(아직 로딩 중인 것을 오판하지 않게), 전부 정착한 load 에서 null 까지 본다.
            (1) 클라이언트 사이드 이동: 청크를 __webpack_require__.l 이 동적으로 받는다 → 로더를 감싼다.
            (2) 직접 진입·새로고침: 청크가 문서에 <script> 로 박혀 온다 → 로더를 타지 않는다.
                게다가 .l 은 같은 src 의 기존 <script> 를 재사용하는데, 그 태그는 이미 error 를
                끝낸 뒤라 onerror/onload 가 다시 안 뛰어 약속이 영영 매달린다(에러조차 안 남).
                그래서 캡처 단계 error 리스너로 죽은 태그를 우회 URL 로 다시 꽂는다.
                되받은 스크립트가 청크를 등록하면 런타임이 대기 콜백을 풀어 하이드레이션이 이어진다.

            self.webpackChunk_N_E 항목의 세 번째 요소는 런타임이 __webpack_require__ 로 호출한다.
            런타임 전/후 어느 시점에 push 해도 처리되므로 순서에 의존하지 않는다.
            재시도는 원본 loader 를 직접 부르므로 래퍼를 다시 타지 않는다(= 무한 루프 불가).
            두 장치는 URL 에 cdcb= 가 이미 있으면 손대지 않아 서로를 되풀지 않는다.
            ⚠️ 반드시 순수 ES5 문자열 — 과거 인라인 스크립트에 TS 표기가 섞여 SyntaxError 로
            로그인·결제가 통째로 죽은 적이 있다. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "(function(){function bust(u){return u+(u.indexOf(\"?\")>-1?\"&\":\"?\")+\"cdcb=\"+Date.now()}var hit={};function retryCss(l){var h=l.href||\"\";if(h.indexOf(\"/_next/static/\")<0||h.indexOf(\"cdcb=\")>-1||hit[h])return;hit[h]=1;var n=document.createElement(\"link\");n.rel=\"stylesheet\";n.href=bust(h);if(l.media)n.media=l.media;if(l.crossOrigin)n.crossOrigin=l.crossOrigin;if(l.parentNode)l.parentNode.insertBefore(n,l.nextSibling);else (document.head||document.documentElement).appendChild(n)}try{window.addEventListener(\"error\",function(e){try{var t=e&&e.target;if(!t)return;var isCss=t.nodeName===\"LINK\"&&String(t.rel||\"\").indexOf(\"stylesheet\")>-1;if(t.nodeName!==\"SCRIPT\"&&!isCss)return;if(isCss){retryCss(t);return}var u2=t.src||\"\";if(u2.indexOf(\"/_next/static/\")<0||u2.indexOf(\"cdcb=\")>-1||hit[u2])return;hit[u2]=1;var s2=document.createElement(\"script\");s2.src=bust(u2);s2.async=t.async;if(t.crossOrigin)s2.crossOrigin=t.crossOrigin;(document.head||document.documentElement).appendChild(s2)}catch(x){}},true)}catch(x){}try{var g=self.webpackChunk_N_E=self.webpackChunk_N_E||[];g.push([[\"cd-chunk-retry\"],{},function(wr){try{if(!wr||typeof wr.l!==\"function\"||wr.__cdChunkRetry)return;wr.__cdChunkRetry=1;var orig=wr.l,busted={};wr.l=function(url,done,key,chunkId){orig(url,function(ev){if(ev&&ev.type===\"error\"&&url.indexOf(\"cdcb=\")<0){if(!busted[url])busted[url]=bust(url);orig(busted[url],done,undefined,chunkId);return}done(ev)},key,chunkId)}}catch(x){}}])}catch(x){}})();",
          }}
        />
      </head>
      <body className={notoSansKRVariable}>
        {/* 저장된 접힘 상태를 첫 페인트 전에 반영해 하단 네비가 한 프레임 펼쳐졌다가
            접히는 깜빡임을 막는다. 키와 값은 정적 셸의 토글과 공유한다. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(localStorage.getItem('cd.mnavCollapsed.v1')==='1'){document.body.classList.add('cd-mnav-collapsed');}}catch(e){}",
          }}
        />
        <PaymentProcessingProvider>
          <UnlockProvider>
            {/* 🔴 여기에 <Suspense> 를 두지 않는다. 프리렌더에서 멈추지 않아도 React 는 12.8KB 를 넘는
                경계를 떼어 내보내므로, 본문 전체가 <div hidden id="S:0"> 로 나가 인라인 $RC 가 돌아야
                보였다(JS 꺼지면 본문 0px, 노출 스로틀 최대 300ms). useSearchParams 가 필요한 라우트는
                그 page 에서 자기 경계를 건다 — 빠뜨리면 next build 가 실패한다(fail-closed). */}
            <UserSessionProvider>
              <NavigationProvider>
                <RuntimeClientGuards />
                <ShellHomeHardNavGuard />
                <ToastProvider />
                <AppChrome>{children}</AppChrome>
                <ActivationEntry />
              </NavigationProvider>
            </UserSessionProvider>
          </UnlockProvider>
        </PaymentProcessingProvider>
      </body>
    </html>
  );
}
