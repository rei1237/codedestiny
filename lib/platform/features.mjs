/**
 * 플랫폼별 기능 스위치 — 웹 · Android 앱 · iOS 앱 · 앱인토스에서 켜고 끄는 기능을 한 표로 모은 정본.
 *
 * 쓰는 법
 *   import { detectPlatform, isFeatureEnabled } from '@/lib/platform/features.mjs';
 *   if (!isFeatureEnabled('moonriseCutscene', detectPlatform())) return;
 *
 * 규칙
 *   - 값은 2026-12-24 시점의 실제 동작을 그대로 옮긴 것이다. 표를 고치면 동작이 바뀐다.
 *   - `wired: true` 인 행만 호출부가 이 표를 읽는다. `wired: false` 는 기록이다 — 분기는 아직
 *     `sources` 의 파일:줄에 있고, 표의 값을 바꿔도 동작은 바뀌지 않는다(결제·로그인 분기는 전부 기록).
 *   - `null` 은 그 플랫폼에서 해당 코드 경로가 도는지 실측하지 못했다는 뜻이다. 꺼진 것으로 읽는다.
 *   - 표에 없는 기능·플랫폼 이름은 꺼진 것으로 읽는다(fail-closed). 개발 모드에서는 경고를 남긴다.
 *
 * 축(axis)
 *   - runtime: 실행 중인 문서가 앱인지 본다(js/core/app-context.js). detectPlatform() 이 이 축이다.
 *   - build:   빌드 상수 IS_APP_BUILD(lib/app-build-target.ts). 정적 내보내기의 렌더 분기라 런타임 함수로
 *              바꾸면 하이드레이션과 트리셰이킹이 달라진다 — 기록만 한다.
 *   - prop:    앱인토스 번들(apps/toss)이 공유 컴포넌트에 넘기는 `paymentSurface="toss"`. 토스에는 전역
 *              런타임 신호가 없어서 호출부가 detectPlatform({ surface }) 로 알려 줘야 'toss' 가 된다.
 */
import appContext from '../../js/core/app-context.js';

export const PLATFORMS = Object.freeze(['web', 'android', 'ios', 'toss']);

const feature = (web, android, ios, toss, meta) => Object.freeze({
  web,
  android,
  ios,
  toss,
  group: meta.group || 'ui',
  axis: meta.axis,
  wired: meta.wired === true,
  sources: Object.freeze(meta.sources.slice()),
  note: meta.note || '',
});

export const PLATFORM_FEATURES = Object.freeze({
  // ── 호출부가 이 표를 읽는 기능 ─────────────────────────────────────────────
  analyticsConsentBanner: feature(true, false, false, false, {
    axis: 'runtime',
    wired: true,
    sources: ['app/components/AnalyticsConsent.tsx:42'],
    note: '웹 방문자용 쿠키·분석 동의 배너. 앱은 런처가 첫 화면이라 띄우지 않는다. 앱인토스 번들에는 이 컴포넌트가 없다.',
  }),
  moonriseCutscene: feature(true, false, false, false, {
    axis: 'runtime',
    wired: true,
    sources: ['app/components/MoonrisePlayer.tsx:21', 'app/page.js:119'],
    note: '홈 오프닝 컷씬. 앱 빌드는 웹 랜딩 구역을 그리지 않고, 앱 WebView 에서 웹 번들이 열려도 재생하지 않는다. 앱인토스 번들에는 이 컴포넌트가 없다.',
  }),
  dailyCompanionEntry: feature(false, true, true, false, {
    axis: 'runtime',
    wired: true,
    sources: ['app/components/DailyCompanionEntry.tsx:9'],
    note: '앱 홈의 잠금화면 운세 진입 카드.',
  }),
  lockScreenFortune: feature(false, true, true, false, {
    axis: 'runtime',
    wired: true,
    sources: ['app/lock-screen-fortune/LockScreenFortuneClient.tsx:896'],
    note: '잠금화면 운세 설정 화면. 앱이 아니면 /ggulggul/ 로 돌려보낸다.',
  }),
  resultReadingTutorial: feature(true, true, true, false, {
    axis: 'runtime',
    wired: true,
    sources: ['components/tutorial/ResultReadingTutorial.tsx:10'],
    note: '유료 결과 맨 위의 "결과 읽는 법" 안내 한 줄. 앱인토스 결과 화면에는 띄우지 않는다. PDF 내보내기 제외는 호출부가 맡는다.',
  }),
  passPaymentTutorial: feature(true, false, false, false, {
    axis: 'runtime',
    wired: true,
    sources: ['components/tutorial/PassPaymentTutorial.tsx:8'],
    note: '상담 상세 가격 근처의 "이용권과 결제 안내" 한 줄. 이용권 구매가 웹 전용(servicePackPurchase)이라 웹에서만 띄운다.',
  }),

  // ── 기록: 비결제 런타임 분기 ───────────────────────────────────────────────
  adsense: feature(true, false, false, false, {
    axis: 'runtime',
    sources: ['app/components/DeferredAdsense.tsx:40'],
    note: '광고 스크립트 로드. 가드 2개가 호출부 문자열을 고정한다(verify-adsense-readiness, verify-app-no-portone). 앱인토스 소스에는 adsense 참조가 없다.',
  }),
  kakaoSendToMe: feature(true, false, false, null, {
    axis: 'runtime',
    sources: ['app/components/KakaoSendToMe.tsx:51'],
    note: '카카오 나에게 보내기 상태 조회. 앱에서는 조회를 건너뛰어 버튼이 없다. 앱인토스는 미확인.',
  }),
  teaHouseFullPetals: feature(true, false, false, true, {
    axis: 'runtime',
    sources: ['src/features/fortune-tea-house/components/FloatingPetals.tsx:41'],
    note: '찻집 꽃잎 연출 전체 수량. 앱은 줄인다. 앱인토스는 앱 신호가 없어 웹 값으로 돈다.',
  }),
  prologueWithoutConsent: feature(false, true, true, false, {
    axis: 'runtime',
    sources: ['app/yeongnyangi/_home/prologue-visit.ts:12'],
    note: '분석 동의 기록 없이도 영냥이 프롤로그를 권하는지. 웹과 앱인토스(앱 신호 없음)는 동의 기록이 있어야 권한다.',
  }),

  // ── 기록: 빌드 축(IS_APP_BUILD) ────────────────────────────────────────────
  webLandingSections: feature(true, false, false, null, {
    axis: 'build',
    sources: ['app/page.js:119', 'app/page.js:183'],
    note: '홈의 웹 랜딩 구역과 인기 5선. 앱인토스는 app/page.js 를 쓰지 않는다.',
  }),
  cookieSettingsLink: feature(true, false, false, null, {
    axis: 'build',
    sources: ['app/components/SiteFooterHub.jsx:69', 'app/components/LocaleFooterHub.jsx:111', 'app/page.js:187'],
    note: '푸터의 쿠키 설정 버튼과 홈 동의 슬롯.',
  }),
  footerAllServicesLink: feature(true, false, false, null, {
    axis: 'build',
    sources: ['app/components/SiteFooterHub.jsx:95', 'app/components/LocaleFooterHub.jsx:133'],
    note: '푸터의 웹 전용 전체 서비스 링크(한국어는 링크 하나, 로케일 푸터는 접힌 묶음).',
  }),
  offlineTempleFallback: feature(false, true, true, null, {
    axis: 'build',
    sources: ['app/components/OfflineOverlay.tsx:118', 'app/components/OfflineOverlay.tsx:129'],
    note: '앱 빌드의 오프라인 화면에서만 보이는 달빛 사찰 링크와 사찰 경로 예외.',
  }),

  // ── 기록: 앱인토스 prop 축(paymentSurface="toss") ──────────────────────────
  resultShareActions: feature(true, true, true, false, {
    axis: 'prop',
    sources: [
      'app/life-book-ai/result/LifeBookAiResultClient.tsx:2228',
      'app/karma-destiny-ai/result/KarmaDestinyAiResultClient.tsx:1255',
      'app/astrology-ai/result/AstrologyAiResultClient.tsx:939',
      'app/love-secret-ai/result/LoveSecretAiResultClient.tsx:1260',
    ],
    note: '상담 결과 공유 버튼.',
  }),
  resultDownload: feature(true, true, true, false, {
    axis: 'prop',
    sources: ['app/karma-destiny-ai/result/KarmaDestinyAiResultClient.tsx:1348'],
    note: '결과 파일 저장 버튼.',
  }),
  resultOpenInNewTab: feature(true, true, true, false, {
    axis: 'prop',
    sources: ['app/life-book-ai/LifeBookAiClient.tsx:2196'],
    note: '결과를 새 탭으로 여는 링크(외부 이동).',
  }),
  resultNextSteps: feature(true, true, true, false, {
    axis: 'prop',
    sources: [
      'app/life-book-ai/result/LifeBookAiResultClient.tsx:2217',
      'app/love-secret-ai/result/LoveSecretAiResultClient.tsx:1276',
      'app/new-year-ai-consultation/NewYearAiClient.tsx:2813',
    ],
    note: '결과 끝의 다음 상담 추천.',
  }),
  chapterReader: feature(true, true, true, false, {
    axis: 'prop',
    sources: [
      'app/love-secret-ai/result/LoveSecretAiResultClient.tsx:1232',
      'app/new-year-ai-consultation/NewYearAiClient.tsx:2783',
    ],
    note: '대표 상담의 장 이어 읽기.',
  }),
  consultationSavedProfilePicker: feature(true, true, true, false, {
    axis: 'prop',
    sources: ['app/new-year-ai-consultation/NewYearAiClient.tsx:2516'],
    note: '상담 입력 화면의 저장된 생년월일 고르기. 앱인토스 전용 화면(TossMeetingPlace)은 따로 쓴다.',
  }),

  // ── 기록: 결제(코드는 결제 파일에 있다. 이 표로 옮기지 않는다) ──────────────
  paidCheckout: feature(true, true, false, true, {
    group: 'payment',
    axis: 'runtime',
    sources: ['app/_lib/billing-client.ts:1098', 'app/_lib/billing-client.ts:2561', 'apps/toss/src/platform.ts:262'],
    note: '유료 결제창. iOS 앱은 결제창을 그리지 않고 앱 무료 전환만 통과시킨다.',
  }),
  portoneCheckout: feature(true, false, false, false, {
    group: 'payment',
    axis: 'runtime',
    sources: ['app/_lib/billing-client.ts:2544', 'app/_lib/billing-client.ts:5234', 'docs/context/payment-gating.md:254'],
    note: 'PortOne 단건 결제와 결제수단 단계는 웹에서만.',
  }),
  playBillingCheckout: feature(false, true, false, false, {
    group: 'payment',
    axis: 'runtime',
    sources: ['app/_lib/billing-client.ts:2407', 'app/_lib/billing-client.ts:2544', 'app/_lib/billing-client.ts:4332'],
    note: 'Android 앱은 결제 가드가 단건을 Play Billing 으로 보내고 Play 가격을 보여 준다.',
  }),
  tossInAppPurchase: feature(false, false, false, true, {
    group: 'payment',
    axis: 'prop',
    sources: ['apps/toss/src/platform.ts:262'],
    note: '앱인토스 인앱결제. 지원 버전이 아니면 IAP_NOT_SUPPORTED.',
  }),
  servicePackPurchase: feature(true, false, false, null, {
    group: 'payment',
    axis: 'runtime',
    sources: [
      'app/components/service-packs/service-pack-client.ts:114',
      'app/components/service-packs/service-pack-client.ts:122',
      'app/components/service-packs/service-pack-client.ts:164',
    ],
    note: '서비스 묶음 구매. 앱은 APP_PACK_NOT_AVAILABLE.',
  }),
  eventMoonstoneDiscount: feature(true, false, false, null, {
    group: 'payment',
    axis: 'runtime',
    sources: ['app/_lib/billing-client.ts:4258', 'app/checkout/CheckoutClient.tsx:317'],
    note: '출석 월정석 할인 결제.',
  }),
  savedConsultationCheckout: feature(true, false, false, null, {
    group: 'payment',
    axis: 'runtime',
    sources: ['app/checkout/CheckoutClient.tsx:178'],
    note: '저장된 상담 결제 화면(한국어).',
  }),
  neoConsultationCheckout: feature(true, false, false, null, {
    group: 'payment',
    axis: 'runtime',
    sources: ['app/neo-consultation/checkout.ts:9', 'app/neo-consultation/checkout.ts:10'],
    note: '네오 이메일 상담 신청.',
  }),
  neoEducationCheckout: feature(true, false, false, null, {
    group: 'payment',
    axis: 'runtime',
    sources: ['app/neo-education/checkout.ts:43'],
    note: '네오 교육 구매. 앱 여부는 결제 클라이언트로 판단한다.',
  }),
  beautySinglePurchase: feature(true, false, false, null, {
    group: 'payment',
    axis: 'runtime',
    sources: ['app/yeoni-beauty/BeautyCheckout.tsx:86', 'app/yeoni-beauty/BeautyCheckout.tsx:119'],
    note: '연이 뷰티 단건 결제.',
  }),
  businessApiPurchase: feature(true, false, false, null, {
    group: 'payment',
    axis: 'runtime',
    sources: ['app/business/api/Business.jsx:178'],
    note: '기업 API 구매.',
  }),

  // ── 기록: 로그인(코드는 로그인 파일에 있다. 이 표로 옮기지 않는다) ──────────
  bearerTokenSession: feature(false, true, true, null, {
    group: 'auth',
    axis: 'runtime',
    sources: ['app/_lib/auth-client.ts:170', 'app/_lib/auth-client.ts:310', 'app/_lib/auth-store.ts:1030'],
    note: '앱은 쿠키 대신 Bearer 토큰 세션을 쓴다. 앱인토스는 공유 auth import 를 토스 어댑터로 바꿔 쓴다.',
  }),
  oauthProviderLookup: feature(true, false, false, null, {
    group: 'auth',
    axis: 'runtime',
    sources: ['app/components/auth/AuthShell.tsx:510', 'app/components/auth/LoginSheet.tsx:46'],
    note: '로그인 화면의 OAuth 제공자 목록 조회.',
  }),
  legacyAuthTokenCleanup: feature(true, false, false, null, {
    group: 'auth',
    axis: 'runtime',
    sources: ['app/components/LegacyAuthTokenCleanup.tsx:13'],
    note: '옛 토큰 정리. 앱은 같은 키가 살아 있는 세션 토큰이라 지우지 않는다.',
  }),
  tossLogin: feature(false, false, false, true, {
    group: 'auth',
    axis: 'prop',
    sources: ['apps/toss/src/platform.ts:116'],
    note: '앱인토스 로그인(TossAuth).',
  }),
});

/**
 * 지금 실행 중인 플랫폼. 'web' | 'android' | 'ios' | 'toss'.
 * 앱 판별은 js/core/app-context.js 에 맡긴다(신호를 여기서 다시 만들지 않는다).
 * 앱인토스는 호출부가 `surface: 'toss'` 로 알려 줄 때만 'toss' 다.
 */
export function detectPlatform({ surface, context } = {}) {
  if (surface === 'toss') return 'toss';
  const platform = (context || appContext).getPlatform();
  return platform === 'android' || platform === 'ios' ? platform : 'web';
}

const warned = new Set();

function warnInDevelopment(message) {
  if (warned.has(message)) return;
  warned.add(message);
  if (typeof process === 'undefined' || !process.env || process.env.NODE_ENV === 'production') return;
  console.warn(`[platform-features] ${message}`);
}

/** 표에 있는 기능이 그 플랫폼에서 켜져 있는가. 모르는 이름과 미확인(null)은 false. */
export function isFeatureEnabled(feature, platform) {
  const row = Object.prototype.hasOwnProperty.call(PLATFORM_FEATURES, feature) ? PLATFORM_FEATURES[feature] : null;
  if (!row) {
    warnInDevelopment(`표에 없는 기능 "${String(feature)}" — 꺼진 것으로 처리한다. lib/platform/features.mjs 에 행을 추가할 것.`);
    return false;
  }
  if (!PLATFORMS.includes(platform)) {
    warnInDevelopment(`모르는 플랫폼 "${String(platform)}" — 꺼진 것으로 처리한다.`);
    return false;
  }
  return row[platform] === true;
}
