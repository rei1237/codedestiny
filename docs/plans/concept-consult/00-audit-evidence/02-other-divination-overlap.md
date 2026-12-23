# 02 — 기타 점술 현황 · 신규 라인업 중복 · 마스터 캐릭터 정본

- 기준: 워크트리 `D:\Development\code-destiny\.tmp\worktrees\concept-consult-audit-20261223-171143` (origin/main `8b4a281884`), 2026-12-23 읽기 전용 조사.
- 표기: **실측** = 코드·문서를 직접 읽거나 명령으로 확인. **추정** = 파일명·테스트명·부분 grep 에서 유추. 경로는 워크트리 루트 기준.
- 가격은 `worker/lib/billing-feature-registry.js` `getBillingFeaturePricing` 을 node 로 호출해 얻은 값(원)이다(실측). 정본 표는 `worker/lib/paid-feature-registry.js` `FEATURE_KEY_PRICE_TABLE`(177키).
- 검색에서 `public/`(생성 미러), `dist/`, `out/`, `.next/`, `node_modules/` 는 제외했다.

---

## 1. 이집트 점술(케메트 신탁) — 이미 있다

### 1.1 실측 요약

| 항목 | 현재 구현 | 근거 |
|---|---|---|
| 이름 | "고대 이집트 신탁 - 케멧 오라클" / 앱인토스 "이집트 신탁" | `app/_lib/serviceMap.js:1095~1119`, `apps/toss/src/home-directory.ts:25` |
| 웹 라우트 | 소개 `/oracle/kemet`(FeatureLandingPage), 실행은 정적 셸 `/index.html?action=openKemetModal` | `app/_lib/serviceMap.js:1095~1119`, `app/components/HomeServiceSections.tsx:76`, `app/components/FeatureLandingPage.tsx:272,308`, `app/_lib/serviceSections.js:56` |
| 앱인토스 | page `oracle/kemet`, `apps/toss/src/KemetOracle.tsx`(44줄), 정본 재사용 모듈 `apps/toss/canonical/kemet-oracle.mjs`(`readKemet(question, indices)`) | `apps/toss/src/App.tsx:42,257` |
| 안드로이드 앱 | WebView 로 웹과 같은 화면일 것(추정, 미확인) | — |
| 로직 정본 | `js/oracle-kcg.js`(1284줄) | — |
| 덱 | 12신 `KEMET_GODS`(신마다 god/role/nileOracle/love/wealth/career/heka/papyrus/essence/positional{past,present,future}) | `js/oracle-kcg.js:520~` |
| 뽑기 | Fisher-Yates 셔플 + `crypto.getRandomValues`(없으면 `Math.random`). **시드 없음, 비결정적.** 사용자가 섞인 패에서 3장 선택(과거/현재/미래) | `js/oracle-kcg.js:454~471`; 앱인토스는 `Math.random` 셔플 `apps/toss/src/KemetOracle.tsx:8~12` |
| 재열람 | 뽑은 3장을 localStorage `cd_kemet_last_spread_v1` 에 저장, 다시 열면 그대로 편다(기기 단위, 서버·주문 ID 아님) | `js/oracle-kcg.js:474~475` |
| 생일 사용 | **없음.** 수호신 배정표 없음. 입력은 질문 문자열뿐 | `js/oracle-kcg.js:1025~1044`(질문 정규식으로 love/wealth/career 분류) |
| 결과 생성 | **정적 템플릿**(신별 문구 + `buildKemetSynthesis` 777행 + `buildKemetPractice` 772행). `buildKemetAiPrompt`(722행)는 외부 AI 에 붙여 넣을 프롬프트 문자열을 만들 뿐 LLM 을 부르지 않는다 | `__tests__/fixtures/paid-non-llm-delivery-fixtures.mjs:201`(비LLM 전달 목록에 `openKemetModal`) |
| 가격 | `openKemetModal` 3,000원, 별칭 `egyptOracle` 3,000원, `egyptian_oracle_ai_prompt` 5,000원 | `js/oracle-kcg.js:903`(`COST = 30`), `__tests__/worker/static-reading-price.test.js:16` |
| 현재 과금 | **행사 무료**: `openKemetModal` 이 무료 목록에 있고 종료 시각은 `2027-01-01T00:00:00+09:00` | `lib/payment/free-fortune-policy.mjs:2,87`, `PAYMENT_POLICY.md:17`(2026-11-12 사용자 승인: 결제 뒤 LLM 없는 22개 상품 무료화) |
| 담당 화자 | **연이**(enforced) | `config/consultation-voice-manifest.json:85`, 샘플 `lib/consultation/samples/static-kemet-oracle.json` |
| 가드 테스트 | "케멧 열두 장은 열 때마다 실제로 섞인다", "이름·날짜 해시나 고정된 자리 순서로 답이 정해지면 안 된다" | `__tests__/ui/drawn-oracles-are-really-drawn.test.mjs:1,32~42` |
| 상세 콘텐츠 | `content/product-details/kemet-oracle/`, `docs/product-details/verification/kemet-oracle/` | — |

### 1.2 지시서 "이집트 신탁"과 비교

지시서: `docs/plans/concept-consult/master-prompt.md:166` — "기존 계산 로직이 있으면 그대로 쓰고 서술만 LLM… 없으면 (a) 생일→수호신 배정표, (b) 주문 ID 시드 고정 신탁 카드 3장".

| 축 | 기존 케메트 | 지시서 이집트 신탁 | 판정 |
|---|---|---|---|
| 카드 덱 | 12신 | 신탁 카드(덱 미지정) | 재사용 가능 |
| 장수·자리 | 3장, 과거/현재/미래 | 3장, 지나온 무게/지금의 저울/앞의 문 | 구조 같음, 자리 이름만 다름 |
| 뽑기 | 사용자 선택 + 순수 난수, 기기 저장 | 주문 ID 시드로 고정 | **다름** |
| 생일 수호신 | 없음 | 있음 | **신규 필요** |
| 서술 | 정적 | LLM | **다름** |
| 가격 | 3,000원(현재 무료) | 9,900원 | **다름** |
| 화자 | 연이 | 무성 | **충돌** |

주의(실측): 기존 가드 테스트가 "해시·고정 순서로 답이 정해지면 안 된다"를 단언한다(`drawn-oracles-are-really-drawn.test.mjs:1`). 지시서의 "주문 ID 시드 고정"을 **기존 `openKemetModal` 에 그대로 적용하면 이 테스트와 충돌**한다. 새 키로 별도 상품을 만들면 충돌하지 않는다.

---

## 2. 기타 점술 전수(사주·자미·숙요·베다·타로·휴먼디자인 본류 밖)

LLM/정적 구분의 근거는 두 목록이다(실측): LLM 전달 어댑터 `scripts/lib/paid-delivery-inventory.mjs:15~53`, 비LLM 전달 `__tests__/fixtures/paid-non-llm-delivery-fixtures.mjs:39~` 및 `PAYMENT_POLICY.md:17`. 난수 구분은 파일별 `Math.random`/`getRandomValues`/`seed` 건수 grep(실측)이며, 각 호출의 쓰임을 모두 읽지는 않았다(= 뽑기 로직 세부는 추정 포함).

| 이름 | 라우트·파일 | 상태 | 계산 | 가격(원) | 결과 | 화자(매니페스트) |
|---|---|---|---|---|---|---|
| 케메트(이집트) | `/oracle/kemet`, `js/oracle-kcg.js` | 서비스 중 | 순수 난수 뽑기 | 3,000(행사 무료) | 정적 | 연이 |
| 주역 거북점 | `/oracle/juyuk`, `openJuyukModal`·`turtleIChing` (`js/oracle-kcg.js` 동거, 추정) | 서비스 중 | 난수(추정) | 3,000(행사 무료) | 정적 | 서한비 |
| 로열 티 오라클 | `/oracle/royal-tea`, 루트 `royal-tea-oracle.html` | 서비스 중 | 난수 뽑기 + 같은 날 같은 물음은 저장한 잔 재사용. 해시 금지 단언 | 3,000(행사 무료) | 정적 | 연이 |
| 이파 오라클 | `/oracle/ifa`, 루트 `ifa_oracle_v2_full.html` | 서비스 중 | `Math.random` 13건(씨앗 던지기, 추정) | 3,000(행사 무료) | 정적 | 윤달 |
| 스톤헨지 룬 | `/oracle/rune`, 루트 `StonehengeRune.jsx` | 서비스 중 | `Math.random` 셔플·역방향(49·65행) | 단일·3장·심층·연간 각 3,000(행사 무료) | 정적 | 윤달 |
| 지오맨시 | 루트 `geomancy-oracle-v4.html`, `worker/routes/oracle.js` | 서비스 중 | 클라이언트 난수 11건 + 서버 차트(`__tests__/worker/geomancy-server-chart.test.js`, 추정) | 5,000 | **LLM**(paid-narrative) | pending(미정) |
| 화투점 | `/oracle/hwatu`, 루트 `HwatuFortune.js` | 서비스 중(미니게임 묶음) | `Math.random` 9건 | 가격 키 못 찾음(무료 추정) | 정적(추정) | — |
| 화투 인생 | `/oracle/hwatu-life` | 서비스 중 | 라우트 폴더에 난수 0건(로직 위치 미확인) | 미확인 | 미확인 | — |
| 시코젠 포바일루 | `/oracle/sikojen-povailu` | 서비스 중 | `Math.random` 26건 | 미확인 | 미확인 | — |
| 올림푸스 | `/olympus`, 루트 `OlympusVIPLounge.jsx`(2981줄) | 서비스 중 | 난수 0건 → 생일 기반 결정적(추정) | `olympus-fc` 5,000(행사 무료) | 정적 | — |
| 운명의 꽃 | `/flower` | 서비스 중 | 난수 0건 → 결정적(추정) | `flower-fc` 5,000(상시 무료 키) | 정적 | — |
| 천상의 하모니 타로 | 루트 `celestial-harmony.html`, `worker/lib/celestial-report-delivery.js` | 서비스 중 | 난수 5건 | 5,000 | **LLM**(route-delivery) | pending |
| 이직 타로 | 루트 `tarot-ijik.html`, `lib/tarot/ijik-reading.mjs` | 서비스 중 | 난수 14건 | 5,000(행사 무료, PAYMENT_POLICY:17) | 정적 | 연이 |
| 재회 타로 | `/tarot/reunion`, `js/tarot-reunion-experience.js` | 서비스 중 | 난수 4건 | 5,000(행사 무료) | 정적 | 연이 |
| 마인드스캔(속마음) 타로 | `/tarot/mindscan`, `worker/lib/mindscan-delivery.js` | 서비스 중 | 타로 뽑기 | 5,000 | **LLM**(paid-narrative) | pending |
| 연애 타로 | `/tarot/love`, `worker/lib/love-tarot-delivery.js` | 서비스 중 | 타로 뽑기 | 5,000 | **LLM** | pending |
| 신년 타로·크리스탈 소울·수비학 타로 | `/tarot/year`, `/tarot/crystal-soul`, `/tarot/numerology` | 서비스 중 | 난수(수비학은 seed 문자열 17건 = 생일 수 기반 혼합, 추정) | 각 5,000(행사 무료) | 정적 | 연이 |
| 프리미엄 타로(프롬프트 메이커) | `/tarot/prompt-maker`, `worker/lib/tarot-oracle-delivery.js` | 서비스 중 | 난수 | 10,000 | **LLM** | — |
| 관상·전생 관상·오관 점 | `/physiognomy`, 루트 `PhysiognomyUI.js`·`PastLifeFaceUI.js`·`AnalysisEngine.js` | 서비스 중 | 얼굴 분석(이미지) | 궁합 5,000 / 전생 궁합 5,000 / 오관 5,000 / 마의 심층 10,000 | 정적(비LLM 픽스처 311~332행) | 연이 |
| 손금 | `/palm-reading`, `worker/routes/palm.js` | 서비스 중(`palm-reading-ai-consult` 는 판매 중단 키) | 이미지 비전 | 일반 5,000 | **LLM** | pending |
| 작명 | `/naming-ai`, `worker/routes/naming-prompt.js` | 서비스 중 | 수리·오행(별도 엔진 `docs/design/naming-engine-v2/`) | 30,000 | **LLM** | pending |
| 꿈(타로/정신분석) | `/dream`, `worker/routes/dream.js` | 서비스 중 | — | 정신분석 5,000 / 프롬프트 생성기 상시 무료 | 정신분석 **LLM**, 생성기 정적 | — |
| 마야 | `/maya`, `/mayan-calendar` | 서비스 중 | 난수 0건 → 생일 기반 결정적(추정) | 프롬프트 생성기 5,000(상시 무료 키) | 정적 | — |
| 애니멀 토템 | `/animal/totem`, `worker/routes/animal-totem.js` | 서비스 중 | — | basic·deep 각 5,000 | **LLM** | — |
| 동물점·MBTI 동물 | `/saju/animal-destiny`, `/animal/mbti` | 서비스 중 | 사주 엔진(`calculateLocalResult`) | 해금 7,000 / MBTI 궁합 3,000(행사 무료) | 정적 | — |
| 펫 사주 | 루트 `pet-saju.html`, `worker/routes/pet-saju-ai.js` | 서비스 중 | 사주 | 5,000 | **LLM** | — |
| 요가 구루 | 루트 `yoga-guru.html` | 서비스 중 | — | 5,000 | **LLM** | — |
| 네빌·코스믹 소울 명상 | 루트 `neville-meditation.html`, `cosmic-soul-meditation.html` | 서비스 중 | — | 각 5,000(행사 무료) | 정적 | — |
| 오미쿠지·물고기 점·포커·혈액형 | 루트 `emoi_omikuji_v2.html`(seed 35건 = 시드 선택), `fortune-teller-fish.html`, `destiny-poker.html`(난수 15건), `blood-type-app.html` | 미니게임 | 시드/난수 혼재 | 가격 키 못 찾음 | 정적(추정) | — |
| 운명의 찻집 | `/fortune-tea-house`, `worker/routes/fortune-tea-house.js` | 서비스 중(FLOW_V2 카탈로그에서는 숨김) | 사주·타로·숙요 | 타로 5,000(5카드 7,000) / 사주 10,000 / 합동 15,000 / 궁합 10,000 | **LLM** | 연이 |
| 시빌라·흑월 | `/saju/sibyl`, `/heukwol` | 서비스 중 | 사주 | 20,000 / 50,000 | 흑월 **LLM**; 시빌라 미확인 | 흑월 |
| 휴먼디자인 | `/human-design`, `worker/routes/human-design-report.js` | 서비스 중(`human-design-chart` 는 판매 중단 키) | 결정적(외부 검증 완료 — 메모리 기록) | 리포트 5,000 / 기본 리딩 상시 무료 | 리포트 **LLM** | — |

### 2.1 루트 단독 레거시 파일 — 참조처만

`git grep -l -F <파일명>`(public·docs·__tests__·xml 제외)으로 확인. **참조 0건인 파일은 없었다**(실측, 대상 24개).

| 파일 | 주요 참조처 |
|---|---|
| `geomancy-oracle-v4.html` | `app/_lib/serviceSections.js`, `app/components/HomeServiceSections.tsx`, `index.html`, `js/core/index-inline-runtime.js`, `lib/records/reading-registry.js`, `scripts/sync-legacy-static-to-public.mjs`, `scripts/lib/paid-delivery-inventory.mjs` |
| `ifa_oracle_v2_full.html`, `ifa-oracle-about.html` | verify 스크립트 3종(`verify-adsense-readiness`, `verify-paid-feature-common-flow`, `verify-pass-snapshot-single-source`), 서로 참조. `app/oracle/ifa` 라우트 있음 |
| `royal-tea-oracle.html` | `serviceSections.js`, `HomeServiceSections.tsx`, `app/destiny-compass/_components/CompassDial.tsx`, `apps/toss/canonical/royal-tea.mjs`, `index.html`, `js/mobile-interaction-patch.js` |
| `vedic-astrology.html` | `.github/workflows/paid-flow-gates.yml`, `_headers`, `apps/toss/canonical/vedic-reading.mjs`, `constants/nakshatra-attributes.js`, `index.html`, `js/destiny-profile.js`, `lib/guided-flow/flags.mjs` |
| `tarot-ijik.html`, `celestial-harmony.html` | `serviceSections.js`, `HomeServiceSections.tsx`, `index.html`, `js/core/service-registry.js`, `lib/tarot/ijik-reading.mjs` / `lib/records/reading-registry.js` |
| `OlympusVIPLounge.jsx` | `app/olympus/page.js`, `apps/toss/src/OlympusProfile.jsx`, `index.html` |
| `StonehengeRune.jsx` | `app/oracle/rune/RuneRouteClient.tsx`, `apps/toss/src/RuneReading.tsx`, `lib/stonehenge-rune-copy.ts` |
| `HwatuFortune.js` | `apps/toss/canonical/mini-game-documents.mjs`, `js/core/index-inline-runtime.js`, `js/core/uiBindings.js`, `js/share-reward.js` |
| `PhysiognomyUI.js`, `PastLifeFaceUI.js`, `AnalysisEngine.js` | `apps/toss/canonical/face-reading.mjs`, `js/core/index-inline-runtime.js`, `js/core/uiBindings.js`, `paid-flow-gates.yml`, `lib/records/reading-registry.js` |
| 그 외 | `blood-type-app.html`, `cosmic-soul-meditation.html`, `destiny-island.html`(app/island-consult), `destiny-poker.html`, `emoi_omikuji_v2.html`, `fortune-teller-fish.html`, `myungwun_final.html`(js/inline/legacy-action-launcher.js), `neville-meditation.html`, `pet-saju.html`, `secret-house_real.html`(worker/lib/saju-section/paid-secret-house.src.js), `yoga-guru.html` — 모두 참조 있음 |

---

## 3. "6개 점술 엔진"의 정체

- **여섯 체계 = 사주·자미두수·숙요·베다·서양 점성술·타로**(실측). 어댑터: `worker/lib/guardian-fortune/adapters/{saju,ziwei,sukuyo,vedic,astrology,tarot}.js`. 문서 근거: `docs/handoff/free-tarot-ux-revamp-2026-11-20.md:38`, `docs/app-audit/APP_UIUX_SPEC.md:225`("6개 역학 엔진 계산 로직, calculateLocalResult(), KASI prefetch, normalizeSaju").
- **휴먼디자인은 6엔진이 아니다.** 여섯 번째는 서양 점성술이고, 휴먼디자인은 별도 기능이다(과제 설명의 가정과 다름).
- destiny-compass 어댑터 레지스트리는 5체계(사주·자미·숙요·타로·베다): `app/destiny-compass/_engine/adapters/registry.ts:1~13`.
- `calculateLocalResult()`: `app/saju/animal-destiny/lib/sajuAdapter.ts:284` — `function calculateLocalResult(input: AnimalDestinyInput, kasi?: KasiPrefetchResult): SajuEngineResult`. 251행 주석 "동물점과 러브심 궁합 엔진이 이 단일 함수를 공유", 호출 317행.
- `normalizeSaju.ts`: `app/saju/love-simulation/_engine/normalizeSaju.ts`(103줄). `timezone|타임존` grep 0건 = 현재 타임존 필드 없음(지시서 99행 불변 조건과 일치).
- 같은 이름의 다른 파일(혼동 주의): `app/destiny-compass/_engine/adapters/sajuAdapter.ts`, `src/features/fortune-tea-house/lib/sajuAdapter.ts` — 여기에는 `calculateLocalResult` 가 없다.

---

## 4. 신규 라인업 11종 ↔ 기존 기능

지시서 라인업 표: `master-prompt.md:59~73`, 중복 언급 75행. 기존 기능의 화자는 `config/consultation-voice-manifest.json`, FLOW_V2 표시 배정은 `lib/catalog/product-catalog.mjs`.

| # | 신규(지시서) | 가장 가까운 기존 기능 | 기존 가격·화자·엔진 | 판정 | 근거 |
|---|---|---|---|---|---|
| 1 | 구미호 사주(매력, 서한비) | (a) `rpt_specialCharmCard` "나의 매력 클래스" (b) 연애 비책의 "연애 장점"·"매력적으로 보이는 방법"·"바람기와 마음이 흩어지는 조건(도화·홍염)" 장 | (a) 1,000원, 무성, 사주 정적(`worker/lib/saju-section/paid-charm.src.js`) (b) 30,000원 묶음의 일부 | **부분 중복** | `paid-feature-registry.js:425`, `worker/lib/love-secret-ai-prompt.js:264,289,316` |
| 2 | 결혼 비책(연이) | 연애 비책 `love-secret-ai-consultation`의 "결혼운과 인연이 굳어지는 시기"·"이상형 분석(좋은 배우자상)" 장 / 인연의 서 궁합 `master-love-codex-compat` / 자미 `ziwei_love_deep`(부부궁) | 30,000원(연이+서한비, 결혼운 파트는 서한비 담당) / 50,000원 / 5,000원(무성) | **부분 중복**(결혼 단독 상품은 없음) | `love-secret-ai-prompt.js:278,303`, `components/fortune/master-profiles.ts` hanbiLove "대운·올해·좋은 날짜·결혼운" |
| 3 | 이집트 신탁(무성) | 케메트 오라클 `openKemetModal` | 3,000원(행사 무료), 연이, 난수 3장 정적 | **중복(같은 소재) — 방식·가격·화자 다름** | 1절 |
| 4 | 재회 판독(서한비) | 재회 타로 `tarot-reunion` / 연애 비책 "재회 가능성과 그 조건"·"연락/고백/재회 타이밍" 장 / 숙요 궁합 `compat-sukuyo-compatibility` | 5,000원(행사 무료, 연이, 정적) / 30,000원 묶음 / 5,000원(서한비) | **부분 중복** | `app/tarot/reunion`, `love-secret-ai-prompt.js:290,300` |
| 5 | 돈그릇(네오) | **재물운 전용 유료 상품은 못 찾음.** 가까운 것: 운명의 찻집 사주 상담의 재물 주제("타고난 결 — 내 명식의 돈 그릇"), 초융합의 네오 "사주·재물·일" 장, 영냥이 사주 책 "재물 그릇" 장, 무료 만세력 재물 문구, 자미 심층 템플릿 "재물 그릇을 넓히는 루틴" | 찻집 10,000원(연이) / 초융합 50,000원 / 영냥이 10,000~ | **부분 중복(단독 상품은 신규)** — 지시서 75행 "돈그릇↔재물운"의 대응 상품은 독립 키로 존재하지 않음 | `worker/routes/fortune-tea-house.js:321`, `worker/yeongnyangi/fortune/book-contracts.ts:186`, `lib/free-saju/copy.ts:67`, `app/_lib/ziwei-deep-templates.ts:88`, `master-profiles.ts` productMasters.fusion |
| 6 | 전생 기록(무성, 숙요+낙샤트라) | `sukuyo-past-life-reading` "숙요 전생 인연 리딩"(코드 reason "숙요 인연 레이더") / `karma-destiny-ai-consultation` "운명의 업" / `physiognomy-pastlife-compatibility` 전생 관상 궁합 | 5,000원(행사 무료 목록, 화자 pending) / 30,000원(LLM, 네오+서한비 표시, 화자 pending, FLOW_V2 숨김) / 5,000원(연이, 정적) | **중복 가능성 높음** | `js/saju-engine-tarot-sukuyo-quantum.js:6657`, `js/core/free-fortune-policy.mjs:61`, `worker/routes/karma-destiny-ai.js`, `master-profiles.ts` productMasters.karma |
| 7 | 속마음(서한비, 타로) | 마인드스캔 타로 `tarot-mindscan` / 연애 타로 `tarot-love-relationship` | 각 5,000원, LLM, 화자 pending(타로 계열 기존 화자는 연이) | **중복** | `worker/lib/mindscan-delivery.js`, `lib/tarot/mindscan-reading.mjs`, `lib/tarot/mindscan-signals.mjs` |
| 8 | 귀인과 악연(윤달) | `rpt_villainCard` "빌런 블랙리스트" / 숙요 관계 백과 `sukuyo-relationship-encyclopedia` / `karma-relationship-analysis.js` | 5,000원(무성, 사주 정적 `paid-villain.src.js`) / 5,000원 | **부분 중복**(악연 쪽만 있음, 귀인 단독은 못 찾음) | `paid-feature-registry.js:150`, `worker/lib/saju-section/paid-villain.src.js` |
| 9 | 천직(네오) | `saju-career-style` "나의 일 스타일 리포트" / 네오의 팩폭 전략실(이직·진로 질문) / `rpt_skillTreeCard` / `neo-education-career` | 5,000원(정적, `lib/saju/career-style/`, 행사 만료 대상 표기 있음) / 30,000원(LLM) / 1,000원 / 30,000원 | **부분 중복.** 주의: `neo-education-career`는 성인 진로가 아니라 **"사주로 살펴보는 내 아이의 학업운"** 이다 — 지시서 75행의 "천직↔네오 진로 상담" 대응은 부정확 | `lib/neo-education/product.mjs:17~19`, `lib/saju/career-style/report.mjs:1~12` |
| 10 | 인생 전성기(윤달) | 인생의 책 `life-book-ai-consultation`(FLOW_V2 표시명 `life-golden-map`), `life-fortune-ai-consultation`, `section_daewun`, `ziwei_decade_luck` | 30,000원(윤달, LLM, "대운과 세운이 비추는 선택의 시기" 장) / 30,000원 / 20,000원 / 5,000원(무성) | **중복 가능성 높음**(같은 화자·같은 근거) | `lib/catalog/product-catalog.mjs`(life-golden-map, host yun), `worker/routes/life-book-ai.js:236~239` |
| 11 | 평생 운명서 | 초융합 `fusion-fortune-consultation`(여섯 체계, 마스터 5인) / 인연의 서 `master-love-codex` / `saju_lifetime_bundle` | 50,000원 / 30,000원(궁합 50,000원) / 29,000원 | **중복**(지시서 75행과 일치) | `product-catalog.mjs`(six-arts-fusion), `scripts/lib/paid-delivery-inventory.mjs:29~30` |

19금 여부: `worker/lib/master-love-codex-prompt.mjs`, `app/master-love-codex`, `lib/catalog` 에서 `19금|성인 ?인증|adult` grep 0건(이 3경로 한정). 연애 비책에는 "속궁합과 친밀감 리듬" 장이 있다(`love-secret-ai-prompt.js:277`).

---

## 5. 라인업이 요구하는 계산 근거가 엔진에 있는가

`git grep -l -E <용어>` 를 `js lib worker/lib app/_lib app/saju app/ziwei app/sukuyo src constants` 에서 돌려 디렉터리별 파일 수를 셌다(실측). "있음"은 계산 코드로 보이는 모듈이 있다는 뜻이며, 각 함수의 정확도는 검증하지 않았다.

| 근거 | 판정 | 위치 |
|---|---|---|
| 도화·홍염 | 있음 | `worker/lib/saju-shinsal.js`, `lib/saju/natal-core/shinsal*`, `js/core/saju/`, `app/saju/love-simulation/`, 라우트 `app/saju/sinsal` |
| 십성(식상·재성·관성) | 있음 | `lib/saju/natal-core/tables.mjs`(`tenGod`), `js/core/saju/`(13파일), `worker/lib/trait-profile/`, 라우트 `app/saju/ten-gods` |
| 배우자궁(일지) | 있음(부분) | `worker/lib/saju-compat-premium-facts.js`, `worker/lib/saju-shinsal.js`, `app/saju/love-simulation/`, `love-secret-ai-calculation.js`(추정) |
| 대운·세운 | 있음 | `worker/lib/saju-section/`(13파일), `js/core/saju/`, `worker/lib/life-book-ai-saju.js`, 연애 비책 `love-secret-ai-calendar.js`(좋은 날짜) |
| 용신·기신 | 있음 | `worker/lib/saju-yongshin-policy.js`, `lib/saju/natal-core/`(climate·strength), `js/core/saju/` |
| 격국 | 있음 | `worker/lib/saju-gyeokguk.js`, `lib/saju/natal-core/gyeokguk.mjs`, 플래그 `SAJU_GYEOKGUK_AUTHORITY_V2`(`docs/context/life-calibration.md:31`) |
| 두 사람 사주 궁합 | 있음 | `app/saju/love-simulation/_engine/compatibilityEngine.ts`·`relations.ts`, `worker/routes/saju-compat-basic.js`, `saju-compat-premium.js`, `worker/lib/master-love-codex-compat.js` |
| 자미 부처궁·재백궁·관록궁 | 있음 | `worker/lib/ziwei-derived-signals.js`, `ziwei-property-evidence.js`, `ziwei-hanja.js`, `worker/lib/saju-section/paid-ziwei.src.js`; 상품 `ziwei_love_deep`(부부궁), `ziwei_twelve_palaces` |
| 자미 대한 | 있음 | 상품 `ziwei_decade_luck`; 보정 문서의 `yearFlowTheory`(`life-calibration.md` P3 표) |
| 숙요 27수·상성 | 있음 | `worker/lib/sukuyo-relation-core.js`, `sukuyo-ai-calculation.js`, `sukuyo-premium.js`, `worker/lib/guardian-fortune/adapters/sukuyo.js` |
| 숙요 연도 흐름 | **부분(결함 보고 있음)** | `life-calibration.md` P3: 서버는 `year-mansion-anchor-undecided`, 옛 `buildSukuyoYearlyFortuneResult` 의 userId 시드는 "별도 결함" |
| 베다 낙샤트라·다샤 | 있음 | `worker/lib/vedic-derived-calculations.js`, `verified-natal.js`, `constants/nakshatra-attributes.js`, 라우트 `app/nakshatra/*` |
| 타로 덱 | 있음 | `lib/tarot/tarot-cards.mjs`(`TAROT_CARDS`), `lib/tarot/committed-deck.mjs`(`commitDeck` — 선택 전에 순서·정역을 서버에서 확정, `crypto.getRandomValues`, 영냥이·연이 공유), `lib/tarot/spreads.mjs`, `deck-registry.mjs` |
| 이집트 생일→수호신 배정표 | **없음** | 1절. `js/oracle-kcg.js` 는 생일을 받지 않는다 |
| 주문 ID 시드 고정 뽑기 | **없음(같은 목적의 다른 장치 있음)** | 타로는 시드가 아니라 `commitDeck` 으로 뽑은 덱을 저장해 재현한다. 케메트는 localStorage 저장 |

---

## 6. 마스터 캐릭터 정본

### 6.1 정본 인용

| 마스터 | 정본 역할 | 정본 말투 | 근거 |
|---|---|---|---|
| 연이 | 꽃돼지, "꽃빛 상담실"·"운명의 찻집" 마스터. 타로·손금·관상·궁합·연애 비책(마음을 먼저 듣는 연애 상담가) | "부드러운 존댓말·편지체. 답과 근거를 위로보다 먼저", 호칭 '당신'. 연애 비책에서는 "다정하고 생기 있는 해요체" | `docs/context/design-canon.md:8~30`(25행), `worker/lib/expert-character-persona-text.js:108~116`, `components/fortune/master-profiles.ts`(yeoni, yeoniLove) |
| 네오 | "별빛 전략실"·"팩폭 전략실". 신년운세("한 해의 판세를 읽고 작전을 짜 주는 장군"), 초융합의 사주·재물·일 | 대본 대사 = "친절한 츤데레: 짧고 퉁명한 반말, 결론 먼저, 끝은 챙겨 주는 한 줄. 비하·조롱·공포·확정 예언·과장된 작전·전쟁 비유 금지"; "LLM 상담 본문 = 짧고 정돈된 존댓말 유지"(2026-11-18 사용자 결정). **단 신년운세 페르소나는 해라체 반말, 호칭 '너'** | `design-canon.md:26`, `expert-character-persona-text.js:132~137`, `master-profiles.ts`(neo, neoNewYear, productMasters.newYear) |
| 서한비 | 숙요 궁합 상담가 — "두 사람의 달이 머문 자리(본명숙) 사이의 거리를 재는" 사람. 연애 비책에서 상대·궁합·갈등·재회·결혼운 담당, 초융합에서 숙요·결혼·인간관계 | "느리고 우아한 존댓말. 서늘할 만큼 정확하되 비난 없이" | `expert-character-persona-text.js:78~86`, `master-profiles.ts`(hanbi, hanbiLove), `docs/webnovel_review/SAJU_SERIES_BIBLE.md:56~61` |
| 윤달 | 천문대 점성술사 — 서양 점성술·베다. "누구에게나 생시부터 묻는다". 인생의 책 화자 | "넉살 좋고 다정한 해요체 존댓말" | `expert-character-persona-text.js:25~34`, `master-profiles.ts`(yun, yunLifeBook), `SAJU_SERIES_BIBLE.md:56~61` |
| 무성 | 자미두수 상담가 — "열두 궁의 명반을 심리하듯 읽는", "막힌 별을 녹으로 바꾸는 판결". **미성년 소년 캐릭터** | 짧고 단호한 판결 뒤 따뜻한 처방. "명반이 말하는 대로 판결합니다. 꾸미지 않을게요." | `expert-character-persona-text.js:12,55~71`, `src/features/expert-characters/types.ts:3~10`, `master-profiles.ts` productMasters.fusion |

공통 금지(전 화자): 공포 조장, 확정 예언, 결과 보장, 결제 압박, 의료·법률·투자 결정 대행(`design-canon.md:29~30`). "박지은"은 영구 금지 이름, 무성은 "친밀감·외모 표현 금지"(`expert-character-persona-text.js:12`).

### 6.2 지시서와 충돌

지시서 말투 요약은 `master-prompt.md:136`, 배정은 59~73행.

| # | 지시서 | 정본 | 충돌 정도 |
|---|---|---|---|
| A | 무성 = 이집트 신탁, 전생 기록(숙요+낙샤트라) 담당, "신비롭고 철학적" | 무성 = 자미두수 판결자, 미성년, 단호한 판결 말투. 케메트 화자는 연이, 숙요는 서한비, 낙샤트라·베다는 윤달 | **큼** — 영역과 말투 모두 벗어남 |
| B | 서한비 = 구미호 사주(매력)·재회 판독·속마음(타로), "매력적 연애 고수" | 서한비 = 숙요 궁합·관계 거리, "느리고 우아·서늘". 타로 계열 화자는 연이 | **중간** — 재회·관계는 정본 안, 매력·타로는 밖. "연애 고수" 톤은 정본에 없음 |
| C | 윤달 = 귀인과 악연·인생 전성기 | 윤달 = 점성술·베다, 인생의 책(사주 근거로 대운 장 포함) | **작음** — 인생 전성기는 인생의 책과 화자·근거가 같아 오히려 상품 중복 문제 |
| D | 연이 = 결혼 비책 | 연애 비책에서 결혼운 파트는 서한비 담당 | **작음** — 화자 조정 필요 |
| E | 네오 = 돈그릇·천직, 직설 | 정본과 일치(초융합 "사주·재물·일"). 반말/존댓말은 상품마다 다름(신년운세 해라체 ↔ LLM 본문 존댓말 원칙) | **말투 결정 필요** |
| F | 무성에게 매력·친밀 주제 배정 여부 | 미성년 캐릭터라 친밀감·외모 표현 금지 | 현재 지시서 배정에는 해당 없음(주의 사항으로만) |

### 6.3 영냥이 체계 한 줄

영냥이는 `/yeongnyangi/` 의 단독 화자(흰 장모 마법사 고양이, 반말 기본·존댓말 선택, '~냥' 전용)로, 여섯 체계+융합을 생선 등급(고등어 10,000 ~ 오마카세 70,000원, `PAYMENT_POLICY.md` 2026-11-04 승인)으로 팔며 마스터 5인 체계와 섞지 않는다(`design-canon.md:8~30`).

---

## 7. 프로필 "좋았던/나빴던 연도"(인생 경험 보정)

정본 문서 `docs/context/life-calibration.md`(91줄, "2026-12-01 코드 기준"). 입력 화면은 `/profile/life/`(`app/profile/life/LifeCalibrationScreen.tsx`)이고, 로그인·만 14세 확인·선택 동의·본인 카드 지정을 통과해야 저장된다(`worker/routes/life-calibration.js`). 저장소는 `worker/lib/life-calibration-models.js` 의 `life_events`(계정·프로필별 구조화 사건, 출생연도~올해, 최대 12건, 메모 80자는 `encryptBoundSecret` 으로 암호화), `life_calibrations`(프로필당 파생 캐시 1건, `sourceHash` 비교), `life_calibration_consents`(동의와 이력)다. 사용처는 `worker/lib/consultation-life-history.js` 와 사주 전용 `attachSajuAILifeHistoryBlock` 이 상담 프롬프트에 경험 블록을 한 곳만 붙이는 방식이며, 대상은 사주 AI·네오의 팩폭 전략실·운명의 찻집·인연의 서·초융합·영냥이 6개 소비자다(문서 52~59행). 다이어리 `/diary` 타임라인에도 보인다(14행). 문서 3행이 못 박듯 경험은 "상담의 예시와 행동 조언에만" 쓰고 원국·격국·용신·연도별 점수와 `calculateLocalResult()` 는 바꾸지 않는다. 전체가 플래그 `LIFE_CALIBRATION_V1`(`worker/lib/engine-rollout.js`, **기본 OFF**, 소비자별 CSV `api,saju-ai,neo,tea-house,love-codex,fusion,yeongnyangi`) 뒤에 있고, 프로필 삭제·회원 탈퇴 때 사건과 캐시를 함께 지운다(25행). 신규 라인업 상품은 이 6개 소비자 목록에 없으므로 경험 보정을 쓰려면 소비자 ID 추가가 필요하다(추정 — 목록 구조상).

---

## 확인하지 못한 것

1. 안드로이드 앱에서 케메트가 웹과 같은 화면인지(WebView 가정, 미확인).
2. 주역 거북점·화투·화투 인생·시코젠 포바일루·이파·올림푸스·마야의 **뽑기 로직 세부**(난수 건수 grep 만 했고 호출 맥락은 읽지 않음). 화투·미니게임류와 시코젠의 가격 키도 못 찾음.
3. 재물운: `section_wealth` 같은 키는 등록 표에 없었다. "재물운 전용 유료 상품 없음"은 `app lib worker js components src index.html apps/toss/src` 에 대한 `재물운|재물 그릇|돈그릇|돈 그릇` grep 과 가격 표 177키 조회에 근거한다. 정적 셸 `index.html` 안 사주 결과의 재물 섹션(무료 본문)은 열어 보지 않았다.
4. `sukuyo-past-life-reading`·`karma-destiny` 가 실제로 "전생"을 어떻게 서술하는지(프롬프트 본문 미열람). `worker/routes/karma-destiny-ai.js:1194` 에 "전생에 실제로" 확정 표현 금지 규칙이 있다는 것만 확인.
5. 인생의 책 10개 장 전체 제목(4개만 확인), 신년운세 장 구성.
6. `docs/context/consultation-voice.md` 본문(매니페스트만 읽음). 연이 "비운명론" 문구의 정본 여부.
7. 19금 여부는 3개 경로 grep 0건만 확인(전수 아님).
8. 엔진 근거 항목은 "모듈 존재"만 확인했고 계산 정확성·출력 필드 형태는 검증하지 않았다.
9. 빌드·테스트·check:fast 는 규칙에 따라 돌리지 않았다.

## 사용자 결정이 필요한 질문 후보

1. **이집트 신탁**: (a) 기존 케메트(3,000원·난수 뽑기·정적·연이)를 그대로 두고 새 키로 9,900원 LLM 상품을 **따로** 만든다(추천 — 기존 가드 테스트·무료 행사·구매 기록을 건드리지 않음), (b) 기존을 새 상품으로 대체한다. 화자도 연이→무성으로 바꿀지 함께 결정.
2. **뽑기 방식**: "주문 ID 시드 고정"을 쓸지, 레포의 기존 방식(뽑은 결과를 저장해 재현, `commitDeck`)을 쓸지. 추천: 기존 방식 — 같은 목적(재열람 시 동일)을 이미 달성하고 "해시로 답이 정해지면 안 된다"는 기존 원칙과 맞는다.
3. **무성 배정**: 자미두수 판결자·미성년 정본을 유지하고 이집트/전생을 다른 화자(윤달 또는 연이)에게 줄지, 무성의 영역을 넓히는 세계관 변경을 승인할지.
4. **서한비 말투**: "매력적 연애 고수"로 바꿀지, 정본("느리고 우아·서늘")을 유지할지. 타로 기반 속마음을 서한비에게 줄지(기존 타로 화자는 연이).
5. **중복 처리**: 속마음↔마인드스캔 타로, 인생 전성기↔인생의 책, 평생 운명서↔초융합, 전생 기록↔숙요 전생 인연·운명의 업을 **기존 상품의 개명·재포장**으로 할지 **별도 신규 상품**으로 할지. 기존 구매 기록 보존 규칙 때문에 키 삭제는 불가(개명·숨김만).
6. **돈그릇·천직**: 대응하는 단독 유료 상품이 없다(천직은 5,000원 정적 `saju-career-style`, 진로 상담으로 알려진 `neo-education-career` 는 자녀 학업용). 신규로 만들지, 네오의 팩폭 전략실(30,000원)의 주제 프리셋으로 넣을지.
7. **네오 말투**: 신규 네오 상품 본문을 반말(신년운세 방식)로 할지 존댓말(2026-11-18 결정)로 할지.
8. **가격 충돌**: 신규 9,900원대와 기존 3,000~5,000원(다수가 2027-01-01 까지 무료) 상품이 같은 주제로 나란히 놓인다. 행사 종료 뒤 기존 저가 상품의 노출을 어떻게 할지.
9. **경험 보정**: 신규 상품을 `LIFE_CALIBRATION_V1` 소비자에 추가할지(현재 기본 OFF).
