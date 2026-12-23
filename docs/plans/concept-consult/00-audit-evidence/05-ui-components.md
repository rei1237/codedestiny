# 05. 화면 유형별 UI 컴포넌트 변형 인벤토리 (Phase 0, 읽기 전용)

- 기준: 워크트리 `concept-consult-audit-20261223-171143` (origin/main `8b4a281884`), 2026-12-23
- 방법: `git ls-files`, `git grep`, 줄 범위 읽기만. 빌드·테스트·브라우저 미실행. 레포 파일 수정 없음.
- 표기: **실측** = 코드·문서를 grep/읽기로 확인. **추정** = 이름·패턴으로 미루어 판단. 경로는 레포 루트 상대.
- 집계 범위 기본값: `app/ components/ src/ apps/toss/src/ js/ styles/ css/ index.html` (제외: `public/` 미러, `dist/ out/ .next/ node_modules/`, `app/admin`, `app/dev`, 테스트).
- 주의: "가짓수"는 대부분 **하한**이다. 이름·클래스 패턴으로 잡히지 않는 인라인 구현은 빠진다.

## 0. 한눈에 보는 수치

| 항목 | 수치 | 구분 |
|---|---|---|
| App Router `page.*` | 336 | 실측 (`git ls-files 'app/**/page.*'`) |
| `<button` 을 직접 쓰는 tsx/jsx 파일 (웹) | 414 | 실측 |
| 범용 Button React 컴포넌트 | 웹 0, 토스 1(`apps/toss/src/Button.tsx`), 찻집 1(`TeaHouseButton.tsx`) | 실측(이름 기준) |
| 전역 CSS(`styles/`,`css/`)의 버튼 계열 클래스 | 고유 287개, 접두 계열 201개 | 실측 |
| 그중 `.btn-*` / `.cta-*` 정확 접두 | 16 / 0 | 실측 |
| CSS Module 중 버튼 클래스가 있는 파일 / 고유 클래스명 | 76 / 131 | 실측 |
| `.cd-btn` 등급 계약을 쓰는 React 파일 / 셸 줄 | 8 / 2 | 실측 |
| 전역 CSS 카드 계열 클래스 | 고유 454개, 접두 계열 288개 | 실측 |
| `role="dialog"` 등 다이얼로그를 가진 React 파일 | 42 (훅 1·CSS 1 포함) | 실측 |
| 셸 `index.html` 네이티브 `<dialog>` / 모달·시트 계열 id | 7 / 59 | 실측 |
| 다이얼로그를 만드는 셸 JS/lib 파일 | 23 | 실측 |
| 결제 선택창 렌더러 | 3 + FLOW_V2 1 | 실측 |
| 생년 입력: 공용 조각을 전혀 안 쓰는 파일 | 약 29 (grep 휴리스틱) | 추정 포함 |
| 토스트 구현 | React 1 + 셸 함수 10 | 실측 |
| 이름에 Empty 가 든 컴포넌트 | 0 | 실측 |
| 라우트별 `error.tsx` / `loading.tsx` | 1(`app/palm-reading/error.tsx`) / 0 | 실측 |
| 한글 리터럴이 든 tsx/jsx / 전체 | 950 / 1,130 (84%) | 실측 |
| `useT(` / `useTPick(` 사용 파일 | 12 / 15 | 실측 |
| 중복 묶음 / 중복 구현체(하한) | **19 묶음 / 175 구현체** | 실측 기반 집계(§3) |

## 1. 화면 유형별 표

구현 방식 수 = 같은 유형 안에서 서로 다른 렌더 계통(프레임워크·컴포넌트 계열)의 수. 실측 근거는 표 아래.

| 유형 | 꿀꿀 운세 정적 셸 | 꿀꿀 운세 App Router | 영냥이 | 앱인토스 | 구현 방식 수 |
|---|---|---|---|---|---|
| 홈 | `/ggulggul/` = `index.html` (9단 구성, audit:26-35) | `/` = `app/page.js` + `app/components/HomeLandingSections.tsx`, `HomeGateSearch.jsx`, `daily-card/DailyCard.tsx`, `app/_entry/*` (design-canon.md:60) | `app/yeongnyangi/_home/FortuneHome.tsx`, `Room.tsx`, `StoryPanel.tsx`, `YeongnyangiBottomDock.tsx` | `apps/toss/src/App.tsx` | 4 |
| 목록 | `<dialog id="cdAllFortunes">` (index.html:9011), 2열 `gk-card` (audit:36-39), `js/core/home-service-finder.js` | `/consultations/` (`ConsultationHub.tsx`, `ConsultationCardSpread.tsx`, `StoryShelf.tsx`, `StoryDiscovery.tsx`), `/features/` (`FeatureIntroductionCatalog.tsx`), `/ggulggul/services/`, `/free/` | `_home/ServiceNavigation.tsx`, `QuestionFishPicker.tsx` | `App.tsx` 내 목록(미확인) | 6 이상 |
| 상세 | `cdSignatureConsultPopup` (index.html:9285), `tilePvwOverlay` (:33270), `styles/feature-marketing-detail.css`·`feature-visual-detail.css` | `/consultations/[slug]/page.tsx`, `_flow-v2/FlowV2ProductScreen.tsx`, `/features/[slug]/page.tsx`, `FeatureMarketingDetailModal.tsx`, `ServiceIntroSection.tsx`(36 파일), `FeatureLandingPage.tsx`, `content/product-details/*/editable-layout.html` | `ProductGuide.tsx`, `ConcernGuide.tsx` | 각 서비스 tsx 상단 | 7 이상 |
| 입력 | `#birthDate` 계열 (index.html:9809-9858), 궁합 `#compatBirthDate` (:18744), 오버레이별 자체 폼 | 화면별 직접 조립 + 공용 조각(`SavedBirthProfilePicker`, `BirthTimeInput`, `BirthPlaceInput`, `GuidedBirthSteps`, `SeoLandingBirthForm`) | `ProfileForm.tsx`, `ProfileChatFields.tsx`, `ProfilePicker.tsx`, `Consultation.tsx` | `BirthFields.tsx`, `AstralBirthFields.tsx`, `MansionBirth.tsx`, 일부 `type="date"` | 9 이상 |
| 결제 | `_cdChooseServicePaymentMode` (index.html:20503), `_cdOpenPaidServiceGate` (:23033), 독립 `_dpRenderStandalonePaymentChoice` (js/destiny-profile.js:12845) | `openReactPaymentChoiceModalInner` (app/_lib/billing-client.ts:1090), `_flow-v2/PaymentSheet.tsx`, `/checkout` (`CheckoutClient.tsx`), `/points` (`PointsClient.tsx`), `/premium-unlock`, `service-packs/ServicePacks.tsx` | `app/checkout/YeongnyangiCheckout.tsx`, `FishSizeChooser.tsx`, `FishValueTable.tsx` | `NativeChapterPurchase.tsx`, `checkoutNativeInput.ts` | 8 |
| 대기 | `sajuLoaderOverlay` (index.html:8856), `sajuCalcLoadingOverlay` (:9895) | `components/fortune/GenerationProgress.tsx`(15 파일), `AnalysisBasisLoading.tsx`(7), `common/LoadingProgressMotion.tsx`(4), `common/PaymentLoading.tsx`(4), 서비스별 5종 | `ReadingLoading.tsx` | 미확인 | 12 이상 |
| 결과 | `<article id="resultPage">` (index.html:18164) + 오버레이별 결과 | `/…/result/page.tsx` 11개, `PagedResultViewer`, `ConsultationReading`, `ChapterReaderDock`, `NarratorWebtoon`, `AiResultProse` | `app/yeongnyangi/result/`, `_components/Result.tsx` | 서비스별 tsx | 7 이상 |
| 보관함 | `<dialog id="cdLibrarySheet">` (index.html:8991) | `/records/` (`RecordsClient.tsx`, `RecordFrame.tsx`, `DeliveryProgress.tsx`), `/records/view/` (`SavedRecordClient.tsx`, `StoredReading.tsx`, `SavedServiceReading.tsx` 등 21 파일), `_entry/RecordCard.tsx`, 찻집 `TeaHouseHistoryPanel.tsx` | `/yeongnyangi/library/` (`Library.tsx`, `LibraryRedirect.tsx`) | `TarotLibrary.tsx`, `FamousLibrary.tsx` | 5 |
| 후기 | 셸 후기 요약 + JSON-LD (index.html:18050-18073) | `/reviews` (`ReviewsClient.tsx`), `ReviewProof.tsx`, `CustomerReviews.tsx`, `_entry/ReviewCards.tsx`, `HomePublicReviews.tsx`(`js/public-reviews.mjs`) | `ProductGuide.tsx` 의 testimonial | `ReviewHome.tsx`, `ReviewReceipt.tsx` | 8 |

근거(실측): 결제 함수 줄 번호는 `grep -nE` 결과. 결과 라우트 11개 = `git ls-files 'app/**/result/page.*'`. 사용 파일 수는 `git grep -l` (테스트·admin·dev 제외).

**가장 심하게 갈라진 유형**: 입력(생년월일시)과 대기·모달. 입력은 공용 "폼"이 없고 조각만 공유하며, 4개 표면이 각자 다른 필드 세트를 갖는다.

## 2. 컴포넌트 종류별 가짓수

### 2.1 버튼

- React 범용 Button: 웹 App Router 에는 없음(실측, `git ls-files app components src | grep -i button` 결과에 범용 컴포넌트 없음). 있는 것은 `apps/toss/src/Button.tsx`(토스 70개 파일이 import), `src/features/fortune-tea-house/components/TeaHouseButton.tsx`.
- 목적 특화 버튼 React 파일 16개: `app/_entry/StickyCta.tsx`, `app/components/CurrentLocationButton.tsx`, `FunCompatCta.tsx`, `GuideCta.jsx`, `app/fortune-chat/GuardianShareButton.tsx`, `app/records/view/Saved*PdfButton.tsx` 8개(HumanDesign·Karma·LifeBook·Love·NewYear·SukuyoCompat·ZiweiAi·ZiweiDeep), `app/saju/crystals/CrystalCta.jsx`, `src/features/master-love-codex/components/CodexFloatingCta.tsx`.
- `<button` 직접 사용: 웹 414 파일, 토스 30 파일(실측).
- CSS 클래스 계열(실측):
  - 전역 `styles/*.css`·`css/*.css`: `btn|button|cta` 가 든 고유 클래스 287개, 수식자(`--`,`__`) 제거 후 201 계열. 접두 상위: `lb`(8), `da`(7), `cd-scp`(7), `cd-guide`(7), `tarot-healing`(6), `moon-submit`(6), `dp-fsel`(6).
  - 지시서가 물은 `.btn-*` 는 16개, `.cta-*` 는 0개. 실제 버튼 클래스는 대부분 `기능접두-btn` 형태다.
  - `index.html` 인라인 스타일의 버튼 계열 셀렉터 109개, class 속성에 쓰인 버튼 계열 토큰 146개.
  - CSS Module: 76 파일, 고유 클래스명 131개.
- 문서상 정본 계약: `.cd-btn` + `--brand/--primary/--secondary/--tertiary/--block` (DESIGN.md:244-261, "그라디언트 주 버튼 약 30종"을 4등급으로 묶음). 실제 채택: React 8 파일, 셸 2줄(실측). `gk-cta` 2 파일, `policy-btn` 5 파일.

### 2.2 카드

- 전역 CSS 카드 계열 고유 클래스 454개, 접두 계열 288개. 셸 class 속성의 카드 계열 토큰 71 계열. CSS Module 74 파일(실측).
- 목적별 주요 계열(실측: 정의 CSS 파일 수 / 셸 등장 줄 수 / React 사용 파일 수):

| 계열 | 목적 | CSS 파일 | 셸 줄 | React 파일 |
|---|---|---|---|---|
| `feature-card` | 셸 기능 타일 | 11 | 216 | 0 |
| `tarot-tile` | 타로형 타일 | 7 | 727 | 0 |
| `cd-card` | 일반 면 (DESIGN.md:353-361) | 5 | 102 | 37 |
| `cd-sig-card` | 대표 상담 | 4 | 121 | 0 |
| `cd-picker-card` | 상담 선택 | 3 | 26 | 0 |
| `gk-card` | 꿀꿀 키트 카탈로그 | 2 | 9 | 0 |
| `basic-fortune-card` | 기본 운세 | 2 | 0(JS 생성 추정) | 0 |
| `service-card` | 서비스 | 2 | 0 | 0 |
| `cdh-free-card` | 홈 무료 | 1 | 0 | 0 |

- 이름에 Card 가 든 React 파일 약 57개. 범용 ProductCard 는 없음. 계획된 `app/components/catalog/ServiceCard.tsx` 는 보류 상태(audit:173-177).
- 같은 이름 2벌: `app/components/TarotCardBack.tsx` vs `src/features/fortune-tea-house/components/TarotCardBack.tsx`. 영냥이는 별도 `TarotCardArt.tsx`, `tarot/TarotCardPick.tsx`.
- audit 문서는 카드 계열을 "2종으로 정리"했다고 적지만(audit:80) 이는 `/ggulggul/` 홈·카탈로그 범위다. CSS 정의는 위 표처럼 남아 있다(실측).

### 2.3 모달·다이얼로그·바텀시트

- 셸 DOM(실측):
  - 네이티브 `<dialog>` 7개: `cdAccountSheet`(:8947), `cdLibrarySheet`(:8991), `cdAllFortunes`(:9011), `cdSignatureConsultPopup`(:9285), `cdHoneySheet`(:9611), `cdHoneyUnlockSheet`(:9620), `compatPreviewDialog`(:18803).
  - `div` 오버레이 약 27개(서비스별): `tarotModalOverlay`(:17429), `ziweiModalOverlay`(:17384), `astroModalOverlay`(:17355), `sukuyoModalOverlay`(:17097), `juyukModalOverlay`(:17014), `dreamModalOverlay`(:16832), `sibylModal`(:19078), `goldenGrainChargeModal`(:28545) 등. 모달·시트 계열 고유 id 59개.
  - 클래스 계열 5종 이상: `cd-sheet`(33회, `js/core/shell-sheet.js`), `modal-overlay-shell`/`modal-sheet-base`/`modal-top-nav`, `golden-grain-modal`, `cd-login-modal`, 타로 오버레이별 개별 클래스.
  - 다이얼로그를 만드는 JS/lib 파일 23개.
- React(실측): 다이얼로그 속성을 가진 파일 42개, `createPortal` 사용 14 파일. 이름 기준 17개: `FeatureMarketingDetailModal`, `OfflineOverlay`, `PaymentProcessingOverlay`, `WithdrawModal.jsx`, `auth/LoginSheet`, `_flow-v2/PaymentSheet`, diary 시트 5개 + `DiarySearchOverlay`, `PromptHubLoginGateModal`, `human-design/_components/DetailSheet`, `music/_components/LyricsDrawer`, `points/history/OrderDetailModal`, 찻집 `TeaHouseResultSheet`·`HoneyDropRewardOverlay`.
- 공용 Sheet/Modal 컴포넌트는 React 쪽에 없음. 공용인 것은 포커스 복귀 훅 `app/_lib/use-dialog-return-focus.ts` 뿐(실측, 이름 기준).

### 2.4 생년월일시 입력

- 완성형 공용 폼 없음. 공용 조각과 훅만 있다(실측).
  - `app/components/SavedBirthProfilePicker.tsx`(약 41 파일), `BirthTimeInput.tsx`(약 35), `BirthPlaceInput.tsx`(5), `guided-flow/birth/GuidedBirthSteps.tsx`(5), `SeoLandingBirthForm.tsx`(2).
  - 자동 채움 훅 `app/hooks/useAiProfileSeed.ts` — 사용 24 파일 + 토스 `CompassRuntime.tsx`. 문서상 필수 규칙(design-and-ui.md:21).
- 프로필 자동 채움 지원 분류(grep 휴리스틱, 생년 관련 입력을 가진 약 76 파일 대상):

| 분류 | 파일 수 | 예 |
|---|---|---|
| 훅 + 선택기 + 시간 입력 (지원) | 16 | astrology-ai, love-secret-ai, life-book-ai, ziwei-ai, vedic-ai, new-year-ai-consultation, naming-ai, karma-destiny-ai, fusion-fortune, human-design, island-consult, fortune-chat, sukuyo-compatibility-ai, destiny-compass, premium-unlock, master-love-codex `CodexBirthGate` |
| 훅 있음, 조각 일부 | 5 | `SeoLandingBirthForm`, saju-guardian, ziwei/animal-destiny, today, tarot/numerology |
| 저장 프로필 선택기만 (부분 지원) | 약 17 | `GuidedBirthSteps`, neo-consultation, prompt-hub, `FlowV2ProductScreen`, `HeukwolClient`, 찻집 `QuestionInputScene` |
| 공용 조각 미사용 (미지원 추정) | 약 29 | `app/saju/free/FreeSajuForm.tsx`, `saju/compatibility/premium/SajuCompatPremiumClient.tsx`, `saju/crystals/start/CrystalFlowClient.jsx`, `components/fpti/FptiInputForm.tsx`, 토스 10개, 영냥이 3개 |

- 표면별 자체 구현: 셸 `#birthDate`·`#birthHour`·`#birthMinute`·`#birthCountry`(index.html:9809-9858) + 궁합 `#compatBirthDate`(:18744), 영냥이 `ProfileForm.tsx`(시간 입력만 재사용)·`ProfileChatFields.tsx`, 토스 `BirthFields.tsx`·`AstralBirthFields.tsx`·`MansionBirth.tsx`(일부 화면은 `type="date"`).
- "미지원"은 훅·조각 import 유무로만 판정했다. 다른 경로(셸 프로필 저장소 직접 읽기)로 채우는지는 개별 확인이 필요하다(추정).

### 2.5 Stepper / 진행 표시

9개(실측, 이름 기준): `app/components/guided-flow/`(7 파일, `birth/GuidedBirthSteps.tsx`), `common/LoadingProgressMotion.tsx`, `components/fortune/GenerationProgress.tsx`, `app/human-design/report/_components/GenerationProgress.tsx`(이름 중복), `app/moonlit-lotus/_ritual/LotusProgress.tsx`, `app/music/_components/ProgressBar.tsx`, `app/records/DeliveryProgress.tsx`, `app/yeongnyangi/_components/FirstVisitProgress.tsx`, `components/fortune/ResultNextSteps.tsx`(11 파일). 입력 단계용 공용 Stepper 는 `guided-flow` 하나이고 사용처는 무료 운세 5곳이다.

### 2.6 가격 표시

- 정본 컴포넌트: `app/components/PriceBadge.tsx`(45 파일, 결제 정본에서 가격을 읽음 — DESIGN.md:270), `LaunchPlannedPrice.tsx`(4 파일).
- 포맷 헬퍼: `lib/payment/coin-pricing.ts:13,23,37` (`formatKrwAmount`, `formatKrwFromCoins`, `formatKrwFromMonthlyCredits`).
- 우회 경로(실측): `N,NNN원` 리터럴이 든 tsx/jsx 25 파일, `toLocaleString(...)원` 패턴 40 파일.
- 영냥이 별도: `FishValueTable.tsx`, `FishSizeChooser.tsx`, `FishReceipt.tsx` (가격 정보가 세 곳 — redesign README:126).
- 결제 선택창 렌더러 3종 위치(실측):
  1. 셸: `index.html:20503` `_cdChooseServicePaymentMode`
  2. React: `app/_lib/billing-client.ts:1090` `openReactPaymentChoiceModalInner`
  3. 독립 페이지: `js/destiny-profile.js:12845` `_dpRenderStandalonePaymentChoice`
  - 공통 마크업·CSS 정본: `js/core/checkout-entry.js:49` `PAYMENT_CHOICE_CSS_RULES`, `:837` `buildPaymentChoiceCardsHtml` (payment-gating.md:343)
  - 네 번째 변형: `app/consultations/[slug]/_flow-v2/PaymentSheet.tsx` (payment-gating.md:256)
  - 세 곳은 `config/payment-freeze.json` 동결 대상이다.

### 2.7 챕터 내비

11개(실측, 이름 기준): `components/fortune/reader/ChapterReaderDock.tsx`(7 파일), `components/fortune/PagedResultViewer.tsx`(17), `app/components/webtoon/PageReaderChrome.tsx`(3), `app/_entry/OfferChapters.tsx`, `app/components/ziwei/ZiweiDeepChapters.tsx`, `app/human-design/report/_components/ReportChapter.tsx`, `app/love-secret-ai/result/LoveReadingChapter.tsx`, `src/features/master-love-codex/components/CodexChapter.tsx`, `src/features/neo-war-room/components/NeoResultChapters.tsx`, `app/fusion-fortune/FusionChapterArt.tsx`, `apps/toss/src/NativeChapterPurchase.tsx`.

### 2.8 캐릭터 말풍선

11개(실측): 정본 `lib/master-say/master-say.mjs` + `components/fortune/MasterSay.tsx`(4 파일, narrator spec:237), `app/components/webtoon/NarratorWebtoon.tsx`(폴더 13 파일), `app/components/ziwei/ZiweiMusungSay.tsx`, 셸 `.zw-musung-say*`(`styles/basic-fortune-library.css`, `js/saju-engine.js`), `app/moonlit-lotus/_ritual/SpeechBubble.tsx`, `app/oracle/sikojen-povailu/components/PigCounselBubble.tsx`, 찻집 `TeaHouseDialogueBox`·`JointSajuDialogue`·`YeoniDialogueActor`, `CodexDialogueBox`, 영냥이 intake-chat 말풍선.

### 2.9 페이월 미리보기

11개(실측): React 7 — `app/components/PremiumBlurGate.tsx`(자기 파일 외 사용처 0, `git grep -l` 결과 `app/components` 폴더뿐), `human-design/_components/GuideLockedNotice.tsx`, `human-design/report/_components/ReportLockedPanel.tsx`, `fusion-fortune/FusionValuePreview.tsx`, `feedback/_components/LoginGate.tsx`, `PromptHubLoginGateModal.tsx`, 토스 `CareerStylePreview.tsx`. 셸 4 — `.cd-section-gate`, `.coin-gate-overlay`, `.paid-feature-gate`, `sbLockOverlay`(index.html:19137). 공용 PaywallPreview 는 없다.

### 2.10 생성 대기 화면

14개(실측): `components/fortune/GenerationProgress.tsx`(15 파일, 가장 널리 쓰임), `AnalysisBasisLoading.tsx`(7), `app/components/common/LoadingProgressMotion.tsx`(4), `common/PaymentLoading.tsx`(4), `human-design/report/_components/GenerationProgress.tsx`, `yeongnyangi/_components/ReadingLoading.tsx`, `saju/animal-destiny/components/TwelveAnimalLoading.tsx`, `destiny-meeting-place/DestinyMeetingPlaceLoading.tsx`, `components/fpti/FptiLoading.tsx`, 찻집 `ScentLoadingScene.tsx`·`YeoniWaitingPortrait.tsx`, `CodexGenerating.tsx`, 셸 `sajuLoaderOverlay`(:8856)·`sajuCalcLoadingOverlay`(:9895).

### 2.11 후기 목록

- 구현체 8개(실측): `app/reviews/ReviewsClient.tsx`, `app/components/ReviewProof.tsx`, `CustomerReviews.tsx`, `app/_entry/ReviewCards.tsx`, `HomePublicReviews.tsx`(`js/public-reviews.mjs` 셸 공용 렌더), 셸 후기 요약(index.html:18050 부근), 토스 `ReviewHome.tsx`, 영냥이 `ProductGuide.tsx:84-88`.
- 실제 후기 데이터: 있음(실측).
  - 서버 API: `/api/reviews`, `/api/reviews/summary`, `/api/reviews/products`, `/api/reviews/eligibility` (`ReviewProof.tsx:123-124`, `ReviewsClient.tsx:960-1116`).
  - 정적 원본: `lib/brand/customer-reviews.mjs`(`CustomerReviews.tsx:2`, `ReviewCards.tsx:2`; 화면 표기 "실제 이용자 후기 · 원문 발췌 · 게시 동의"), `lib/brand/trust-stories.mjs` `YEONGNYANGI_TESTIMONIAL`(`ProductGuide.tsx:15`). 원본 내용의 진위는 코드로 판정할 수 없다(미확인).
- 가짜·예시 후기 문구: 후기처럼 위장한 샘플 배열은 찾지 못했다. 검색: `git grep -nE 'SAMPLE_REVIEWS|FAKE_|MOCK_REVIEWS|DUMMY_REVIEW|sampleReviews|fallbackReviews|seedReviews|placeholderReviews|DEFAULT_REVIEWS|예시 후기|샘플 후기|가상 후기'` (app components src lib js index.html apps/toss/src, 테스트 제외) → 0건.
  - 반대로 "가상 예시 · 후기 아님" 고지가 붙은 예시 인용문은 있다: `content/product-details/karma-destiny/panels.cjs:35`, `neville-meditation/panels.cjs:40`, `nakshatra-lord/manifest.json:5`, `nakshatra-vvip/manifest.json:5`.
- 구조화 데이터: 셸은 `AggregateRating` JSON-LD 를 넣는다(index.html:18056-18073). React `ReviewProof` 는 의도적으로 넣지 않는다(`ReviewProof.tsx:12`).

### 2.12 빈 상태

- 전용 컴포넌트 0개(실측, `git ls-files app components src apps/toss/src | grep -E '(empty|Empty)[^/]*\.(tsx|jsx|js)$'`).
- 인라인 구현: 빈 상태 문구가 든 파일 49개, `empty` 클래스를 가진 CSS Module 33 파일, 전역 CSS `*empty*` 클래스 29개(실측). 셸 finder 빈 상태 문구는 `js/core/home-service-finder.js` 약 806줄에 하드코딩(audit:211).

### 2.13 오류 상태

- 공용: `app/error.tsx`, `app/global-error.tsx`, `app/not-found.js`, `app/components/SystemNotice.tsx`(4 파일, DESIGN.md:374), `app/components/OfflineOverlay.tsx`(2 파일).
- 라우트별 `error.tsx` 는 `app/palm-reading/error.tsx` 1개, `loading.tsx` 0개, ErrorBoundary 클래스는 `components/fortune/remedy/RemedyCaseCards.tsx` 1곳(실측).
- 나머지는 화면별 인라인: 생성 실패 문구가 든 파일 119개(실측).

### 2.14 토스트

- React: `app/components/Toast.tsx` 1개. import 7 파일(`app/layout.js`, `app/_lib/auth-store.ts`, `LoveRelationshipTarot`, `MindScanTarot`, `SajuGuardianClient`, `NumerologyTarotClient`, `TarotPromptMakerClient`).
- 셸: 함수 10개 — `toast`, `_cdShowSessionToast`, `_cdEnsureRefundToastHost`(index.html), `showToast`, `showFriendlyToast`, `showDiaryToast`, `showShareRewardToast`, `_toast`, `_sajuPromptToast`, `_ensureToast`(`js/`). 파일: `index.html`, `js/core/home-funnel.js`, `index-inline-runtime.js`, `saju/bundle-offer.js`, `js/share.js` 등.
- 토스·영냥이: `toast` 문자열 0건(`git grep -lE '[tT]oast' -- apps/toss/src`, `app/yeongnyangi`).

### 2.15 결과 렌더러 3단 구조

우선순위 "셸 → 독립 페이지 → React 폴백"은 의도적이다(ARCHITECTURE.md:39).

| 단 | 실제 파일 | 비고 |
|---|---|---|
| 셸 | `index.html:18164` `<article id="resultPage">`, 서비스별 오버레이 결과 영역, `js/saju-engine.js`, `js/core/saju/reportDashboard.js` | 사주 기본·셸 내 타로·자미·숙요 등 |
| 독립 페이지 | `js/destiny-profile.js`(13,723줄), 루트 독립 HTML 19개(`vedic-astrology.html`, `tarot-ijik.html`, `pet-saju.html` 등) | 결제창은 `:12845` |
| React | `components/fortune/PagedResultViewer.tsx`, `ConsultationReading`, `reader/ChapterReaderDock.tsx`, `AiResultProse`, `app/components/webtoon/NarratorWebtoon.tsx`, `app/records/view/*` | `/…/result/page.tsx` 11개 |

상담별 React 렌더러 사용(실측, import 폴더 기준):

| 상담 | PagedResultViewer | ConsultationReading | ChapterReaderDock | AiResultProse |
|---|---|---|---|---|
| astrology-ai | O | O | - | - |
| love-secret-ai | O | O | O | - |
| life-book-ai | O | O | O | O |
| vedic-ai | O | O | - | - |
| naming-ai | O | - | - | O |
| sukuyo-compatibility-ai | O | O | - | O |
| karma-destiny-ai | - | O | - | - |
| ziwei-ai | - | O | - | - |
| nakshatra/ai | - | O | - | O |
| new-year-ai-consultation | - | - | O | O |
| island-consult | O | - | - | O |
| destiny-compass | O | - | - | O |
| master-love-codex | O | - | - | O |
| neo-war-room | O | - | - | - |
| heukwol/v3 | - | - | O | - |
| today | NarratorWebtoon | | | |
| nakshatra/result | MasterSay | | | |

같은 "AI 상담 결과"가 최소 4가지 조합으로 렌더된다. 셸·독립 페이지 쪽에서 어느 상담이 어느 단을 쓰는지는 전수 확인하지 못했다(§8).

## 3. 중복 컴포넌트 목록

집계: **19 묶음, 175 구현체**(이름·클래스 계열로 식별된 하한. 화면별 인라인 구현 제외).

| # | 목적 | 구현체 수 | 구현체(대표 경로) | 차이점 |
|---|---|---|---|---|
| 1 | 주 행동 버튼 | 10 | `.cd-btn`(theme-tokens.css), `.gk-cta`(ggulggul-kit.css), `.policy-btn`, 토스 `Button.tsx`, `TeaHouseButton.tsx`, `StickyCta`, `CodexFloatingCta`, `GuideCta`, `FunCompatCta`, `CrystalCta` | 등급 계약은 `.cd-btn` 하나인데 채택 8 파일, 나머지는 표면별 자체 스타일 |
| 2 | PDF 저장 버튼 | 8 | `app/records/view/Saved*PdfButton.tsx` | 상담별로 파일 분리, 구조 동일 추정 |
| 3 | 상품·서비스 카드 | 12 | `gk-card`, `cd-picker-card`, `cd-sig-card`, `feature-card`, `tarot-tile`, `basic-fortune-card`, `cdh-free-card`, `service-card`, `cd-card`, `ConsultationCardSpread`, `FortuneCard.jsx`, `HomeCardDeck.jsx` | 표면·시기별로 계열이 다름. React 범용 카드 없음 |
| 4 | 타로 카드 뒷면·카드 | 4 | `app/components/TarotCardBack.tsx`, 찻집 `TarotCardBack.tsx`, 영냥이 `TarotCardArt.tsx`, `TarotCardPick.tsx` | 같은 이름 2벌 + 영냥이 독자 |
| 5 | 모달·시트 틀 | 22 | 셸 5계열(`<dialog>`, `cd-sheet`, `modal-overlay-shell`, `golden-grain-modal`, `cd-login-modal`) + React 17 | 공용 틀 없음. 포커스 훅만 공유 |
| 6 | 로그인 유도 | 5 | `auth/LoginSheet.tsx`, 셸 `cd-login-modal`, `PromptHubLoginGateModal`, `feedback/_components/LoginGate`, `purchase-flow/InputLogin` | 시트·모달·인라인 3형태 |
| 7 | 결제 수단 선택 | 4 | §2.6 의 3종 + FLOW_V2 `PaymentSheet` | 카드 마크업·CSS 만 공유, DOM 부착은 각자 |
| 8 | 생년월일시 입력 | 12 | 셸 `#birthDate`, 셸 궁합, `GuidedBirthSteps`, `SeoLandingBirthForm`, `FreeSajuForm`, `FptiInputForm`, `CodexBirthGate`, 영냥이 `ProfileForm`·`ProfileChatFields`, 토스 `BirthFields`·`AstralBirthFields`·`MansionBirth` | 자동 채움 지원 여부와 필드 구성이 제각각. 이 밖에 화면별 직접 조립 다수 |
| 9 | 단계·진행 표시 | 9 | §2.5 | `GenerationProgress` 이름 2벌 |
| 10 | 가격 표시 | 5 | `PriceBadge`, `LaunchPlannedPrice`, `coin-pricing.ts` 헬퍼, 영냥이 `FishValueTable`, 리터럴 직접 표기 | 정본을 우회한 리터럴 25 파일 |
| 11 | 챕터 내비 | 11 | §2.7 | 상담별 자체 챕터 컴포넌트 |
| 12 | 캐릭터 말풍선 | 11 | §2.8 | 정본(`MasterSay`) 채택 4 파일 |
| 13 | 페이월·잠금 | 11 | §2.9 | 블러·잠금 안내·미리보기 3형태 |
| 14 | 생성 대기 | 14 | §2.10 | 공용 1종이 15 파일에 쓰이나 서비스 전용 9종 병존 |
| 15 | 후기 목록 | 8 | §2.11 | 데이터 출처가 API·정적 파일·셸 렌더 3갈래 |
| 16 | 토스트 | 11 | §2.14 | 셸 함수 10개가 각자 DOM 생성 |
| 17 | 오류 안내 | 6 | §2.13 | 공용 `SystemNotice` 채택 4 파일 |
| 18 | 보관함 목록 | 5 | `RecordsClient`, 셸 `cdLibrarySheet`, 영냥이 `Library`, `_entry/RecordCard`, 찻집 `TeaHouseHistoryPanel` | 분리 자체는 정책(CLAUDE.md 보관함 분리) |
| 19 | 결과 리더 | 7 | `PagedResultViewer`, `ChapterReaderDock`, `NarratorWebtoon`+`PageReaderChrome`, `ConsultationReading`+`AiResultProse`, `records/view/StoredReading`, 셸 `#resultPage`, 영냥이 `Result.tsx` | 3단 우선순위는 의도적 |

## 4. 상태 처리 현황

| 유형 | 로딩 | 빈 | 오류 | 오프라인 | 결제 실패 | 생성 실패 |
|---|---|---|---|---|---|---|
| 홈 | 부분 | 해당 없음 | 부분(전역 `app/error.tsx`) | 있음(전역 `OfflineOverlay`, `app/layout.js`) | 해당 없음 | 해당 없음 |
| 목록 | 미확인 | 부분(셸 finder 하드코딩) | 전역만 | 전역 | 해당 없음 | 해당 없음 |
| 상세 | 미확인 | 해당 없음 | 전역만 | 전역 | 해당 없음 | 해당 없음 |
| 입력 | 부분 | 부분(저장 프로필 없음) | 화면별 인라인 | 전역 | 해당 없음 | 해당 없음 |
| 결제 | 있음(`PaymentLoading`, `PaymentProcessingOverlay`) | 해당 없음 | 있음 | 전역 | 있음(단계 분류 `app/_lib/payment-failure-stage.ts:15-20`, 12개 로케일) | 있음(아래) |
| 대기 | 있음 | 해당 없음 | 화면별 | 부분(일부 화면만 `navigator.onLine`) | 해당 없음 | 화면별 |
| 결과 | 있음 | 부분 | 화면별 인라인(119 파일) | 부분 | 해당 없음 | 있음(화면별) |
| 보관함 | 있음 | 인라인 | 부분(`DeliveryProgress.tsx:55`) | 부분 | 해당 없음 | 있음(`review_required`) |
| 후기 | 미확인 | 인라인 | 인라인 | 전역 | 해당 없음 | 해당 없음 |

"있음/부분"은 관련 코드·문구의 존재를 grep 으로 본 것이며 화면을 띄워 확인하지 않았다(브라우저 금지). 목록·상세·후기의 로딩은 확인하지 못했다.

### 결제했는데 생성이 실패했을 때 사용자가 보는 것 (실측)

- React 결제 오버레이: "결제는 완료되었습니다. 유료 콘텐츠 제공 상태를 확인하고 있습니다." (`app/_lib/billing-client.ts:3115, 3281-3282`), 자동 환불 실패 시 "관리자 확인이 필요합니다" (`:3133, 3285`). 상태 분류는 `app/components/PaymentProcessingContext.tsx:515`.
- 셸: "결제는 완료됐어요 / 이용 권한 반영이 늦어지고 있어요. 다시 결제하지 마세요. 잠시 뒤 보관함에서 확인" (`index.html:22996`), 제공 상태 확인·환불 실패 오버레이(`:25229, 25232`), 지연 시 보관함으로 유도(`:25501`).
- 독립 페이지: "다시 결제하지 않아도 돼요. 완성되면 보관함에 저장돼요." (`js/destiny-profile.js:104, 106`).
- 보관함: 상태 3종 `pending / completed / review_required`. `review_required` 는 "결제 내역과 상담 상태를 확인하고 있어요. 다시 결제하지 않아도 됩니다." + "결제 내역 확인하기"(`/points/history/`) (`app/records/DeliveryProgress.tsx:6, 57-58`).
- 대기 화면: "닫아도 보관함에서 이어져요", 실패·환불 블록은 "보관함에서 상태 확인" 라벨(`components/fortune/GenerationProgress.tsx:35-41`).
- 영냥이: `app/yeongnyangi/_lib/result-state-copy.ts:32, 52-53` (자동 환불·복구·보류 문구).
- 상담 클라이언트별 문구: "결제 금액은 차감되지 않았습니다"(`app/astrology-ai/AstrologyAiClient.tsx:314`), "결제나 이용권은 차감되지 않았습니다"(`app/love-secret-ai/LoveSecretAiClient.tsx:324`).
- 정리: 약속("다시 결제하지 않아도 된다")은 4개 표면에 모두 있으나 문구·화면이 표면마다 따로 쓰여 있다. 공용 실패 화면 컴포넌트는 없다.

## 5. i18n

- 정의(실측): `lib/i18n/useT.ts:60` `useLocale`, `:103` `useT`, `:125` `useTPick`. 사전은 `i18n/authored/*.json`, 런타임 `/i18n/<lang>.json`.
- ko 사전을 건너뛰는 구조인가: 그렇다(실측).
  - `useDictionary` 는 `locale === sourceLocale` 이면 사전을 null 로 둔다(`useT.ts:74-99`).
  - `useTPick` 은 사전에 값이 없으면 넘긴 한국어 원문을 그대로 돌려준다(`:125-137`). 주석: "한국어 원문이 소스에 있고 `ko.json` 은 그 네임스페이스를 아예 갖지 않는" 데이터가 있다(`:114-120`).
  - 즉 한국어는 소스 코드의 리터럴이 정본이고, 번역 로케일만 키로 덮는 구조다.
- 사용 정도(실측):
  - `useT(` 12 파일, `useTPick(` 15 파일(admin 제외).
  - 한글 리터럴이 든 tsx/jsx 950 / 1,130 파일(84%). 그중 `useT`·`useTPick`·`locale` 문자열이 전혀 없는 파일 666개.
  - 토스 96 / 105 파일, 영냥이 89 / 108 파일(영냥이 `useT`/`useTPick` 사용 2 파일).
  - 다수 화면은 `useT` 대신 화면별 로케일 표(`*-copy.ts`, `checkout-locales.ts`, `payment-failure-stage.ts:76` 의 12개 로케일 표 등)를 쓴다(실측: 파일 존재. 전수 계수는 미실시).
  - 셸 `index.html` 은 `data-i18n` 0건, `data-cd-trans data-key="…"` + 한국어 기본 문구 방식(`index.html:18378`).
- "모든 사용자 노출 문자열은 i18n 키" 조건의 준수 정도: 낮다. 현재 구조는 "한국어 리터럴이 정본, 키는 번역용 덮개"이며 조건과 설계 방향이 반대다. 조건을 그대로 적용하면 최소 666~950 파일이 대상이 된다.

## 6. 960px 데스크톱 레이아웃

- 정본 문서의 입장: 데스크톱 폭은 `--cd-w-prose/grid/wide` = 760 / 1280 / 1440px 3단이 전부이며 "960px 은 정본 스케일이 아니다. 새 화면에 960px 을 고정폭으로 새로 박지 않는다"(DESIGN.md:349). 토큰 정의는 `styles/theme-tokens.css:106-108`(실측. DESIGN.md 는 :35-37 로 적어 줄 번호가 어긋난다).
- 960px 실제 등장(실측): 전역 CSS 17줄(11 파일: `static-policy.css` 3, `fortune-ui.css` 3, `theme-tokens.css` 2, `fortune-ui-home.css` 2 등), `index.html` 8줄, App Router·components·src 22 파일 30줄. 목업 규격 문서에는 "셸 헤더는 960px"(design-and-ui.md:82).
- 폭 토큰 채택: `var(--cd-w-*)` 를 쓰는 파일 16개(실측).
- 중단점(실측, `@media` 의 min/max-width 빈도):
  - 전역 CSS: max 480(65), max 768(64), max 640(64), max 600(35), min 768(22), max 380(17), max 900(16).
  - App Router CSS: max 640(47), max 600(32), max 480(28), max 760(26), min 640(25), min 900(23), max 700(23), min 720(22).
  - App Router 컨테이너 `max-width` 상위: 640(62), 760(50), 600(43), 560(42), 480(34), 720(32), 680(26), 700(25), 900(24), 1120(21).
- 결론: 셸과 App Router 는 같은 규칙을 쓰지 않는다. 셸은 480/768/640, App Router 는 640/600/480/760 이 중심이며 공용 중단점 토큰은 없다. 960px 은 어느 쪽에서도 주 중단점이 아니다.
- 토스: `max-width` 360(9)·600(2) 등 모바일 고정 폭이며 데스크톱 레이아웃 없음(추정: 미니앱 특성).

## 7. Phase 1 결론: 공통 컴포넌트 14종의 기준 구현 후보

| # | 공통 컴포넌트 | 기준으로 삼을 기존 구현 | 경로 | 근거 |
|---|---|---|---|---|
| 1 | Button | `.cd-btn` 4등급 계약 | `styles/theme-tokens.css`, DESIGN.md:244-261 | 이미 문서화된 정본. React 래퍼는 없어 새로 감싸야 함 |
| 2 | ProductCard | `.gk-card` / `.gk-card--feature` | `styles/ggulggul-kit.css`, audit:80 | 12월 개편에서 2종으로 줄인 최신 계열. React 판은 보류된 `catalog/ServiceCard.tsx` |
| 3 | Sheet/Modal | 셸 `cd-sheet` + React `LoginSheet` | `js/core/shell-sheet.js`, `app/components/auth/LoginSheet.tsx`, `app/_lib/use-dialog-return-focus.ts` | 셸은 네이티브 `<dialog>` 공용 모듈, React 는 포커스 훅 보유 |
| 4 | 생년월일시 입력 세트 | `useAiProfileSeed` + `SavedBirthProfilePicker` + `BirthTimeInput` + `BirthPlaceInput` | `app/hooks/useAiProfileSeed.ts`, `app/components/`, 참조 구현 `app/astrology-ai/AstrologyAiClient.tsx` | 문서상 필수 규칙(design-and-ui.md:21), 사용처 최다 |
| 5 | Stepper | `guided-flow` | `app/components/guided-flow/` | 유일한 공용 단계형 입력(guided-step-flow-spec) |
| 6 | PriceTag | `PriceBadge` | `app/components/PriceBadge.tsx` | 결제 정본에서 가격을 읽음, 45 파일 |
| 7 | ChapterNav | `ChapterReaderDock` | `components/fortune/reader/ChapterReaderDock.tsx` | 대표 상담 3종 결과에서 사용 |
| 8 | MasterBubble | `MasterSay` | `components/fortune/MasterSay.tsx`, `lib/master-say/master-say.mjs` | narrator spec:237 이 정본으로 지정 |
| 9 | PaywallPreview | 뚜렷한 기준 없음. 후보 `FusionValuePreview`, 셸 `.paid-feature-gate` | `app/fusion-fortune/FusionValuePreview.tsx`, `index.html` | `PremiumBlurGate` 는 사용처 0. 결정 필요 |
| 10 | LoadingScene | `GenerationProgress` | `components/fortune/GenerationProgress.tsx` | 15 파일, 떠남 안내·보관함 링크 계약 포함 |
| 11 | ReviewList | `ReviewProof` | `app/components/ReviewProof.tsx` | 서버 API 실데이터, 요약+카드 |
| 12 | EmptyState | 기준 없음(전용 컴포넌트 0) | — | 신규 필요. 가까운 것은 `SystemNotice` |
| 13 | ErrorState | `SystemNotice` | `app/components/SystemNotice.tsx` | DESIGN.md:374 시스템 페이지 규격 |
| 14 | Toast | `Toast.tsx` | `app/components/Toast.tsx` | React 유일 구현, `app/layout.js` 에 장착 |

## 8. 확인하지 못한 것

- 화면을 띄워 보지 않았다. 상태 처리 표의 "있음/부분"은 코드 존재 기준이다.
- 셸·독립 페이지에서 상담별로 어느 결과 렌더러를 쓰는지 전수 매핑하지 못했다. React 쪽만 import 기준으로 확인했다.
- 루트 독립 HTML 19개의 자체 버튼·모달·생년 입력은 세지 않았다.
- 생년 입력 "미지원 약 29 파일"은 grep 휴리스틱이다. 입력 폼이 아닌 파일이 섞였을 수 있고, 다른 경로로 채우는 경우를 배제하지 못했다.
- 토스 앱의 목록·대기·오류 화면 구현, 토스의 결제 실패 화면은 확인하지 못했다.
- `lib/brand/customer-reviews.mjs`, `lib/brand/trust-stories.mjs` 의 후기 원문이 실제 이용자 것인지는 코드로 판정할 수 없다.
- 목록·상세·후기 화면의 로딩 상태, 화면별 로케일 표(`*-copy.ts`) 파일 수는 세지 않았다.
- 페이월·대기 컴포넌트 일부의 사용처 수, `Saved*PdfButton` 8개의 내부 동일성은 확인하지 않았다.
- `PRODUCT.md`, `docs/context/guided-step-flow-spec.md` 본문, `docs/FEATURE_MAP.md` 본문은 읽지 않았다.
- 중복 구현체 175는 이름·클래스 계열 기준 하한이다. `<button` 직접 사용 414 파일 같은 인라인 변형은 포함하지 않았다.

## 9. 사용자 결정이 필요한 질문 후보

1. **960px**: 지시서는 "960px 데스크톱 레이아웃"을 전제하지만 DESIGN.md:349 는 960px 을 정본에서 제외하고 760/1280/1440 3단을 정본으로 둔다. 어느 쪽을 따를지. (추천: 기존 3단 유지)
2. **i18n 조건**: "모든 사용자 노출 문자열은 i18n 키"는 현 구조(한국어 리터럴 정본, ko 사전 생략)와 반대다. 대상이 666~950 파일이다. 전면 전환할지, 새 공통 컴포넌트 14종에만 적용할지. (추천: 공통 컴포넌트에만 적용하고 `useTPick` 계약 유지)
3. **정적 셸 범위**: 공통 컴포넌트는 React 로 만들면 셸(`index.html`, 42,228줄)에는 적용되지 않는다. 셸은 CSS 클래스 계약만 맞출지, 화면을 App Router 로 옮길지. (추천: CSS 계약 공유, 이전은 별도 결정)
4. **결제 선택창**: 렌더러 3종 + FLOW_V2 는 결제 동결 대상이다. "Sheet/Modal 1종" 통일 범위에서 제외할지. (추천: 제외, 결제 문서 절차로 별도 처리)
5. **영냥이·토스**: 영냥이는 독립 팔레트·CSS Module, 토스는 자체 `Button.tsx` 를 쓴다. 하나의 디자인 시스템에 넣을지, 토큰만 공유할지.
6. **PaywallPreview·EmptyState**: 기준 구현이 없다. 신규 제작을 승인할지, 어떤 기존 화면을 본으로 삼을지.
7. **보관함**: `/records/` 와 `/yeongnyangi/library/` 분리는 유지 정책이다. 목록 컴포넌트만 공유하고 화면은 분리 유지로 이해해도 되는지.
8. **진행 중 작업과 겹침**: `catalog/ServiceCard.tsx`(audit 9단계 보류), FLOW_V2, 12월 redesign(승인 대기) 이 ProductCard·Sheet 와 겹친다. 어느 쪽을 선행할지.
