---
status: in-progress
updated: 2026-12-20
next: STEP 8(측정·E2E·단계적 출시) 계획 보고부터. STEP 6·7 은 운영 배포됨(0db71d857b)
---

# 결제 동선 개편(FLOW_V2) 인수인계

## 첫 행동
1. `git fetch && git log -1 origin/main` 로 최신 확인. 루트 체크아웃(`d:\Development\code-destiny`)은 1146 커밋 낡았고 **네오의 미커밋 변경 5개**(app/mini-games/page.tsx, index.html, lib/marketing/yehwa-home.mjs, public/ggulggul/index.html, public/i18n/ko.json)가 있다 — 건드리지 말고 `scripts/create-safe-worktree.ps1 -Slug flow-v2-step1 -Base origin/main` 으로 워크트리를 만들어 작업한다.
2. 워크트리 직후 `npm run fortune:build-data` (없으면 critical check:fast 가 ENOENT 로 BLOCKED).
3. 이 문서의 "확정 사항"을 다시 묻지 않는다. STEP 마다 지시서 형식(계획 보고 → 승인 → 구현)은 STEP 3 부터 다시 적용.

## 지금 상태
- 같은 세션에서 끝낸 별건: 사주 고급 궁합 초대 링크(`?cp=`) — `app/saju/compatibility/premium/_lib/compat-invite.ts`, `SajuCompatPremiumClient.tsx`, `premium.module.css`, `__tests__/ui/saju-compat-premium-invite.test.mjs`, `config/sitemap-lastmod.json`. 커밋·push SHA 는 git log 의 `feat(saju-compat): invite` 커밋.
- 2026-12-20: STEP 1~5 와 STEP 2b 를 마치고 **FLOW_V2 = true** 로 운영 배포했다(run 50539885758, 6f62196347, 성공). 운영 확인: `/ggulggul/` 그리드 12카드, `/ggulggul/services/`·`/consultations/saju-reading/` 200.
- 롤백: `git revert 50eb7fb9db`(플래그 켜기 커밋) 후 운영 배포. 네오 전략실 사전 등록 수정(c9ec43efe4)은 플래그와 무관하게 유지한다.
- 워크트리는 배수했다. 남은 것은 STEP 6~8.

## 승인 상태 (원문·날짜)
- 2026-12-19 "권장안대로 가줘": STEP 0 충돌 6건 권장안 확정.
  1) 브랜치 대신 main 직접 + `FLOW_V2` 코드 상수 플래그(원격 플래그 계층 없음, `lib/guided-flow/flags.mjs:3`).
  2) 상품 그리드는 `/ggulggul/`. 루트 `/` 두 세계 카드(design-canon.md:60,:90, 11-03 승인)는 유지 — 지시서 STEP 2 "빼는 것" 중 꽃정원/점술방 카드·섞어서 뽑기·비교표는 `/` 소속이라 그대로 둔다.
  3) R7 보관함은 링크로만 잇는다(`/records/` ↔ `/yeongnyangi/library/`). 데이터·`persona:null` 필터 통합 금지.
  4) R8: 세계관 이름은 부제로 내린다(개명·삭제 아님).
  5) R3 결제창 3옵션 → 혜택 한 줄은 `docs/context/payment-gating.md:259` "세 옵션 항상 함께" 개정 + 가드 3종(`verify:payment-choice-parity`, `verify:paid-gate-ui`, `verify:checkout-pass-card`) 개정 필요 — STEP 5 결제 승인과 묶는다.
  6) `pricing.app.ts` 는 없다. Android 정본 `worker/lib/app-store-pricing.js`·`app/app/_lib/native-billing.ts`, 토스 `apps/toss/service/billing.jsx`·`worker/toss/catalog.js`.
- 2026-12-19 "권장안으로 진행해줘": STEP 1 카탈로그 초안(아래 표)과 STEP 2 결정 3건을 권장안으로 확정, 구현 승인.
- 2026-12-19 STEP 7 질문 답 "One list, read-layer merge (Recommended)": 컬렉션·소유 조건·persona 필터는 그대로, 읽기 층에서만 합쳐 최신순 한 목록 + 구 경로 리다이렉트. 10-06 보관함 분리 정책(library-preservation.md·CLAUDE.md 보관함 절)을 이 날짜로 개정한다.
- 2026-12-19 STEP 8 질문 답 "3 days or 100 payments / -15% (Recommended)": 단계마다 3일 또는 결제 100건 중 먼저 오는 쪽 관찰, 즉시 롤백 = 전환율 v1 대비 -15% 이상 · 결제 오류율 상승 · 결과 미도달 1건.
- 2026-12-19 "위 내용들을 다 고려해서 동선을 완전히 최적화 후 운영에 배포까지 진행해줘": STEP 1~8 구현과 운영 배포(`gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`, verify:release 선행) 승인. 승인 뒤 main 에 다른 세션 커밋이 오르면 범위 재확인.
- 2026-12-19 "권장안대로 STEP 5 진행해줘": 설계 A(시트는 runPaidAccessGate 호출만, 동결 파일 무수정)와 조건 3개(서버 이용권 확인 항목 · 단건 PG 는 결제 버튼에서만 · 공유 게이트 호출만), 정책 개정·checkout-entry export 초안 적용 승인.
- 2026-12-19 "영냥이 사주부터 권장안대로 진행해줘": 시트 첫 소비처 = 영냥이 `/checkout/`(YeongnyangiCheckout, requestId = 상담 행 유지).
- 2026-12-19 "완전히 다 수정 후에 운영 배포해줘", "모든 변경사항 커밋 포함해서 운영에 배포해": 켜기 전 빈틈을 모두 고친 뒤 FLOW_V2 를 켜고, 다른 세션 커밋(cd4f52178f·845d1e6798·c2eb59b145·04ced2f3d2·350cdf1f51·b4c2b9920c)까지 포함해 운영 배포.
- 승인되지 않은 것(그대로 멈춤): STEP 5 결제 실행·동결 파일 수정은 diff 초안 보고 후 네오의 "결제 파일 승인" 답이 있어야 한다. 실결제·과금 LLM 실호출·운영 DB 쓰기 금지(검증은 mock).
- 계획 전문: `C:\Users\user\.claude\plans\misty-spinning-tome-of-c0d561b7-7519-4233-926f-b727da863451.md` (로컬; 이 문서가 정본).

## 작업 규칙과 함정
- 결제 동결: `config/payment-freeze.json` — index.html `_cdChooseServicePaymentMode`/`_cdRunDirectKrwCheckout`/`_cdOpenPaidServiceGate`, destiny-profile.js `_dpRenderStandalonePaymentChoice`, `app/_lib/billing-client.ts`·`app/hooks/useCoinGate.ts`·`lib/payment/portone.ts` 전체, billing.js≤6494·payments.js≤3869줄. STEP 1~2 에서 건드리지 않는다.
- 가격 정본은 `worker/lib/paid-feature-registry.js`(RAW_FEATURE_KEY_PRICE_TABLE L242-434). 카탈로그 가격이 다르면 서버를 고치지 말고 테스트가 불일치 목록을 출력하게 한다. 62개 키는 2027-02-12 까지 무료(`lib/payment/free-fortune-policy.mjs`).
- app/** 를 고치면 `config/sitemap-lastmod.json` 원장이 어긋난다 → `npm run sitemap:generate` 결과를 같은 커밋에.
- 새 파일은 `git add -N` 해야 check:fast 가 본다. 결제 화면 파일을 고치면 check:fast 가 critical 로 승격(약 20분+) — 백그라운드로 돌리고 로그의 `exit=` 를 읽는다.
- 워크트리 파일은 CRLF 로 체크아웃된다(저장소는 LF). node 패치 시 `\r\n` 기준으로 매칭.
- node --test 는 `.ts` 를 직접 import 한다(타입 스트리핑) — `@/` 별칭 import 가 없는 파일만.
- 브라우저 검수: playwright 번들 크롬이 없다 → `chromium.launch({ channel: 'chrome' })`. dev 는 `npm run dev:next -- -p <port>`.
- 영냥이 결제창 등 화자는 `lib/brand/brand-facts.mjs` L45 "꽃돼지 연이 = 한 캐릭터". 화자 enum 은 `yeoni | yeongnyangi | neo`.

## 설계
### STEP 1 카탈로그 (확정)
스키마: `id, titleKey, hookKey, worldNameKey, narrator(yeoni|yeongnyangi|neo), category(today|love|money-work|life-flow|tarot|compatibility), price, deep?{price,labelKey,extraChapters,legacy?}, inputs(me|me+partner|me+question), legacy{productId,tier?,mode?}, homeVisible, sortOrder`. `deep.legacy` 는 기본과 다른 상품으로 갈 때(궁합 라이트→고급).

홈 12개 (sortOrder 순):
| # | 이름 | 카피 | 가격 | 심화 | 화자 | 입력 | 분류 | 부제 | legacy |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 2027 신년운세 | 열두 달 중 움직일 때와 쉴 때 | 30,000 | — | 확인 필요 | me | life-flow | 신년운세 | new-year-ai-consultation |
| 2 | 내 사주 풀이 | 타고난 기질과 올해 흐름까지 | 10,000 | 30,000 | 영냥이 | me | life-flow | 영냥이 상담 | yeongnyangi-saju-mackerel / -tuna, mode=report |
| 3 | 고민 하나 사주로 물어보기 | 지금 고민에 사주가 주는 답 | 10,000 | 30,000 | 영냥이 | me+question | life-flow | 영냥이 상담 | 같음, mode=question |
| 4 | 내 고민 타로 3장 (입문) | 카드 세 장으로 보는 지금 마음의 방향 | 5,000 | 7,000(5장) | 연이 | me+question | tarot | 운명의 찻집 | fortune-tea-house-tarot-consultation / -tarot-five- |
| 5 | 연애운: 지금 관계와 다가올 인연 | 우리 연애가 어디쯤 와 있는지 | 30,000 | — | 확인 필요 | me | love | 연애 비책 | love-secret-ai-consultation |
| 6 | 반복되는 연애 패턴 풀이 | 사람은 바뀌어도 고민이 비슷한 이유 | 30,000 | — | 확인 필요 | me | love | 마스터 인연의 서 | master-love-codex |
| 7 | 두 사람 궁합 | 서로 끌리는 점과 부딪히는 점 | 3,000 | 10,000 | 확인 필요 | me+partner | compatibility | — | saju-compat-light / deep.legacy saju-compat-premium |
| 8 | 인생 황금기 지도 | 내 인생이 가장 빛나는 시기 | 30,000 | — | 확인 필요 | me | life-flow | 인생의 책 | life-book-ai-consultation |
| 9 | 올해 조심할 때 | 언제, 무엇을 조심하면 좋을지 | 50,000 | — | 확인 필요 | me | life-flow | 흑월의 경고 | heukwol-warning-consultation |
| 10 | 6가지 점술 종합 풀이 | 운세마다 말이 다를 때 무엇을 따를지 | 50,000 | — | 확인 필요 | me | life-flow | 초융합 심층 리딩 | fusion-fortune-consultation |
| 11 | 지금 해야 할 일, 직설 전략 | 돌려 말하지 않는 다음 한 수 | 30,000 | — | 네오 | me+question | money-work | 팩폭 전략소 | neo-operation-room-consultation |
| 12 | 아이 이름 짓기 | 사주에 맞는 이름 후보 | 30,000 | — | 확인 필요 | me+partner | life-flow | 전문가 작명소 | premium-naming-prompt |
"확인 필요" 화자는 구현 때 각 상품 페이지를 열어 채운다(추측 금지).

homeVisible=false: 영냥이 다른 5체계 × (풀이/질문) 10개(10,000/30,000), 찻집 사주 10,000·공동 15,000·사주/숙요 궁합 10,000, 연이 대화 5,000(fortune-chat-consultation), 두 사람 연애 궁합 심층 50,000(master-love-codex-compat), 전문가 상담 5종 30,000, karma 30,000, ziwei-deep-pdf 30,000, neo-email 30,000, saju_lifetime_bundle 29,000, sibyl 20,000, 관상 심층·아우라·진로, 5,000원대 약 20종. 영냥이 연어·광어·모둠·오마카세는 신규 화면 비노출(키·URL·보관함 유지).

STEP 1 파일: `lib/flow-v2/flags.mjs`(FLOW_V2=false), `lib/catalog/product-catalog.mjs`+`.d.ts`, `lib/catalog/benefit-eligibility.mjs`(resolvePassApplicability, pickBestCoupon — 표시용 판단만), `lib/catalog/display-price.mjs`(Android=app-store-pricing, 토스=승인 SKU 5개만, 웹=카탈로그 — 화면 연결 없음), i18n `catalog.*` 키(저작 5로케일 + 영어 복사 7), `__tests__/lib/product-catalog.test.mjs`(legacy 키 존재, 서버 가격 일치/불일치 목록, deep≤1, homeVisible≤12, i18n 키, '부터'·'~' 금지).

### STEP 2 (계획 확정, STEP 1 뒤 구현)
- `/ggulggul/` 정적 셸에 `<!-- flow-v2:home -->` 블록. 렌더러 `scripts/render-flow-v2-home.mjs` 가 카탈로그 → 기존 `.gk-grid > a.gk-card` 마크업 재사용(현재 `#homeServices` 가 같은 마크업; 그 생성 방식을 먼저 확인하고 있으면 확장). 플래그 off 면 빈 블록.
- 칩 필터 `js/core/flow-v2-home.js`(role=tablist, 필터만). 탭 4개: 홈 `/ggulggul/`·상담·오늘의 운세 `/today/`·보관함 `/records/` — `app/_lib/mobile-tabs.ts` + index.html 미러 + `verify:mobile-bottom-nav-sync`. 마이 → 상단 아이콘, 웹툰 → 전체 보기.
- 결정(권장안 확정): ① "상담" 탭 = `inputs: me+question` 카탈로그 상품 목록 페이지(새 라우트, 먼저 `app/consultations/` 목록 존재 확인) ② 전체 보기 = 크롤 가능한 독립 경로(예 `/ggulggul/services/`), 푸터 디렉터리 25링크 이동, sitemap 포함 ③ 신뢰 문구 "10년 경력 명리학자"는 brand-facts 에 근거가 없다 — 근거를 네오에게 받기 전에는 확인 가능한 사실 문구로.
- 탭 바 숨김 추가: `/checkout/`, `/login/`, `/yeongnyangi/fortune/` (AppChrome.tsx 숨김 목록). 생성 중 숨김은 기존 GenerationProgress 신호 재사용 검토.
- 성능은 perf:home 으로 플래그 on/off 실측(dist 기준, cd-boot-gate 뒤).

### STEP 3 (계획 보고함, 네오 승인 전)
- 라우트 제안: 새 `/p/[id]` 대신 이미 있는 상세 라우트 `app/consultations/[slug]/page.tsx`(현재 이야기형 상세 → CTA 가 service.href 로 감)를 FLOW_V2 상품 화면으로 승격. 기존 상품 URL 은 301 하지 않는다 — 각 URL 이 실제 생성·결제 복귀(usePaidResume)·결과 화면을 가진 실행 페이지이고 색인된 랜딩이라 301 은 SEO·결제 복귀 둘 다 깨뜨린다. 카드 href 만 `/consultations/<catalogId>/` 로 바꾼다. 확인 필요: 현재 [slug] 가 덮는 slug 목록(generateStaticParams)과 색인 여부, 12개 카탈로그 id 와 slug 매핑.
- 컴포넌트: FlowV2ProductScreen > HeaderCard · DeliverySummary(3줄) · DepthSegment(deep 있을 때) · InputBlock(저장 프로필 칩=guided-flow `SavedBirthProfilePicker` 재사용, 없으면 이름/생년월일+양음/시간+모름/성별; me+partner 블록 2; me+question 텍스트영역+예시 칩 3) · StickyCta · BelowFold(예시·목차·후기·FAQ3·환불 링크). 파일은 `app/consultations/[slug]/_flow-v2/*`.
- 드래프트: `useCatalogDraft(catalogId)` sessionStorage `cd:flowv2:draft:<id>`(실패 시 메모리), 결제 성공 시 삭제, URL 에 개인정보 금지.
- `startCheckout(draft)` = 상품별 어댑터(`lib/catalog/checkout-adapters.mjs`)로 기존 진입에 넘긴다: 기존 프리필 채널에 쓰고 기존 페이지로 이동. 확인된 채널: 고급 궁합 `PREMIUM_PREFILL_KEY`(premium-delivery.ts), 찻집 `cd_tea_question_draft`, 영냥이 Consultation 초안(Consultation.tsx:203-220). 나머지 상품은 채널 존재 여부 미확인 → 상품별로 확인, 없으면 이동만(재입력) 하고 표에 "갭"으로 남긴다. 실제 단일 결제 시트는 STEP 5.
- CTA "0원" 표시는 기존 읽기 전용 이용권 스냅샷(billing-client `primePaymentEligibility` 계열)+STEP 1 `resolvePassApplicability`. 가격은 STEP 1 `display-price.mjs`.
- 토스 미니앱은 별도 앱 화면(apps/toss)이라 이 라우트가 뜨지 않는다 — 범위 밖 보고. Android WebView 는 같은 라우트.
- 검증: 대표 3상품 탭 수 표(STEP 0 C 대비), 360px 에서 sticky CTA + `env(safe-area-inset-bottom)` + 키보드(visualViewport) 확인, 실제 화면 캡처.

### STEP 4 (지시서 받음, 계획 보고 전) — 결제 직전 로그인, 제자리 복귀
지시 요지: 비로그인은 홈·상품·입력까지 자유. startCheckout 에서 비로그인이면 draft 를 30분 보관(URL 엔 내부 토큰만) → 로그인 시트("{상품명} 이어서 볼게요" / "결과를 보관함에 저장하려면 로그인이 필요해요", 버튼 카카오→네이버→Google→이메일, 미지원 제공자는 '추가 후보'로만 보고) → 성공 시 원래 상품 화면에서 draft 복원 + 우리 결제 시트 자동 오픈(resume=checkout, PG 창은 사용자 제스처 없이 열지 않음). 신규 가입 약관은 한 화면(필수 일괄+선택 분리). 프로필 저장은 결제 후 질문. Android 는 Custom Tabs, 복귀 딥링크에서도 draft 토큰 유지. 토스 로그인 경로 유지. next 파라미터 허용 목록(오픈 리다이렉트) 확인·보고. 503 을 로그아웃으로 처리하지 않는 기존 수정 보존. 검증: 웹(Safari/Chrome)·Android·토스, draft 만료 복귀.
알려진 사실: 로그인 모달 `cdGoAuth` → `/login?next=`(index.html 로그인 모달 :25810-25956 근처), React `app/_lib/auth-store.ts:783-788`, `AuthShell` `resolveAuthReturnPath`, 소셜 첫 가입은 출생연도·약관 단계 추가. `cd_checkout_return_v1`(checkout-entry.js, TTL 30분)은 상품 정보를 담지만 /points 이동 때만 씀 — 재사용 후보. 조사할 것: 지원 제공자 목록, next 허용 검사 위치, Custom Tabs 복귀 경로, 토스 로그인 경로, 503 비로그아웃 처리 위치.

### STEP 5 (지시서 받음, 계획 보고 전) — 한 장짜리 결제 시트, 🔴 두 번 멈춤
지시 요지: 1차 멈춤 = UI 계획 + "결제 실행 파일을 건드려야 하나" 답(앞단 UI·호출 인자만 바꾸는 설계 우선). 수정 필요 시 2차 멈춤 = 파일별 diff 초안 + 위험(중복 결제·금액 불일치·웹훅 멱등성·orderId) 보고 후 네오의 "결제 파일 승인" 답이 있어야만 수정. 시트: 주문 한 줄 · 금액(상품 금액, 자동 선택된 혜택 한 줄 "보유 이용권 사용 −N원"/"할인 쿠폰 −N원" + '변경' 링크, 최종 금액) · 결제 수단(최근 수단 기본, 계약된 수단 최대 4, 0원이면 숨기고 "바로 보기") · 동의 한 줄(실제 환불정책과 일치, 법적 문구는 네오 확인) · "{최종금액}원 결제하기"(PG 를 여는 유일한 제스처). 금액은 서버 계산(주문 미리보기 API, 있으면 재사용, 결제 요청에 미리보기 ID 결합). 기존 상태 머신 잠금 재사용, 모바일 리다이렉트 복귀 유지, 실패·취소 시 시트로 복귀 문구, Android=Play/토스=IAP 분기 유지하되 모양·문구 통일, /points 는 보관함>혜택 연결만. 검증(staging + PortOne 테스트): 단건/이용권 전액/이용권 부분+카드/쿠폰/취소/더블클릭/리다이렉트 복귀에서 시트=PG=DB 금액 일치 표, 웹훅 즉시 2xx 유지.
알려진 사실·충돌: 결제창 3카드는 `payment-gating.md:259` 정책과 가드 3종이 강제(위 승인 5 — 정책 개정 필요). 이용권은 건당 상한 판정(`worker/payments/passes.js evaluatePassCoverage` L406)이라 "이용권 부분+카드" 결합이 현재 지원되는지 미확인 — 지원 안 하면 실행 파일 수정이 필요한 항목. 월정석은 영냥이에서만 할인(`quoteYeongnyangiMoonstoneDiscount`), 나머지는 전액 결제 방식. 셸 결제창 함수·billing-client.ts 는 동결 대상이라 시트 교체는 사실상 동결 파일 변경 → 2차 멈춤 가능성 높음. 결제수단 목록 `DIRECT_PAY_METHODS`(checkout-entry.js, 동결 밖). 조사할 것: 주문 미리보기 API 존재, 부분 결제 지원, 최근 결제 수단 저장 여부, 토스페이·네이버페이 계약 여부.

### STEP 6 — 결제 성공 = 결과 화면 도착 (지시 요지 + 계획)
지시: 승인 직후 고정 결과 주소로 이동(완료 대기 안 함, 보관함 주소와 같게). 상태별 화면(결제 확인 중 — 웹훅 대기 + 클라 결제 조회 병행 / 생성 중 — 화자 대기 영상·예상 시간·챕터 진행도·"닫아도 보관함에 도착" 상시 / 부분 완료 — 완성 챕터부터 / 완료 / 지연·실패 — "조금 더 걸리고 있어요…" + 문의, 재결제·상품 링크 금지). 서버: orderId 멱등, 자동 재시도, 최종 실패 시 운영자 알림·재생성 큐(기존 재사용). 완료 화면: 화자 말풍선 핵심 3줄·목차·이미지 저장·이어 질문(남은 횟수)·공유·추천 상품 1개·첫 결과 후 프로필 저장 한 줄. LLM 프롬프트·저장 스키마 변경 금지(필드 추가는 보고 후). 검증: 탭 닫기/웹훅 30초 지연/LLM 1회 실패 후 성공/최종 실패 화면 캡처+주문 상태 로그.
계획: 새 `/r/` 만들지 않고 기존 상품별 결과 경로 유지(이미 결제 후 자동 이동 — LifeBookAiClient goToResult, CheckoutClient location.replace(returnTo)). 기존 전달 장치 재사용: `GGUL_DELIVERY_QUEUE`(wrangler.toml), 10분 크론 복구(worker/index.js 스케줄러), `worker/lib/consultation-recovery-registry.js`, `ggul-delivery-adapters.js`, `usePaidResume`, `GenerationProgress`, `retryOffer`, `app/records/DeliveryProgress.tsx`. 할 일: 상태 문구 통일·"닫아도 도착" 상시 노출, `ResultActionDock.tsx:343` "다시"(onRegenerate=새 구매) 제거/무료 재시도로 교체 — 다른 결과 화면 같은 패턴 전수 grep, 추천 1개(카탈로그), 프로필 저장 한 줄.

### STEP 7 — 보관함 하나 + 공유 (지시 요지 + 계획)
지시: 보관함 탭 "내 결과"(브랜드 무관 최신순: 상품명·대상·날짜·상태 배지·열기=결과 화면, 재열람 무료) / "혜택"(이용권 남은 한도·쿠폰(월정석) 만료·꿀방울 교환·주문/영수증·선물함, /points 링크). 구 /records/·/yeongnyangi/library/ → 새 보관함 리다이렉트(필터 유지). 컬렉션 합치지 않고 읽기 층 병합, 인덱스는 제안만, 결제·인증 조회 primary 읽기. 공유: 추측 불가 토큰·소유자 해제·수신자는 요약+일부 챕터, 개인정보 가림, CTA "나도 내 궁합 보기"(상대 칸 비움), 카카오 공유 재사용·월정석 지급 규칙 충돌 확인, OG 는 개인정보 없는 요약 카드. 검증: 양쪽 구매 계정 한 목록, 리다이렉트, 공유 해제 후 차단, 비로그인 수신자.
계획: 경로는 기존 `/records/` 를 통합 보관함으로 승격(하단 탭이 이미 가리킴)하고 `/yeongnyangi/library/` 만 필터 유지 리다이렉트 — 새 경로보다 회귀가 작다(새 세션에서 최종 확인). 읽기 병합: `worker/lib/record-library.js` + `lib/records/service-registry.js` 에 영냥이 소스(`yeongnyangi_requests`, `persona:null`, 소유자 조건은 `worker/routes/yeongnyangi.js:184` 그대로)를 읽기 전용 소스로 추가. 공유 재사용 후보: `/share/`(`app/share/ResultShareClient.tsx`, `/api/fortune/share/:id`), `worker/lib/guardian-fortune-share.js`, premium-share-open 카드, `js/share.js` 카카오. 결과 공유는 STEP 6 결과 화면에서.

### STEP 8 — 측정·E2E·단계적 출시 (지시 요지 + 계획)
지시: 퍼널 이벤트 home_view → product_card_click → product_view → input_complete → checkout_start → login_prompt_shown → login_success → sheet_open → pay_click → pay_success → result_first_paint → result_complete → library_open → share_click → shared_link_view, 공통 속성 catalogId·depth·channel·flow(v1/v2)·로그인·이용권 보유, 개인정보 금지. 지표(v1 대비): product_view→pay_success, 홈→pay_click 평균 탭 수(≤5), pay_success→result_first_paint 시간, 미도달·중복 결제 문의/건수, shared_link_view→pay_success — 정의·쿼리 문서화. E2E: 대표 3상품 × 로그인 × 이용권, 360×780·960, 취소·웹훅 지연·LLM 재시도, CI 연결(실결제 없음). 출시: 버킷 10→50→100%(기준은 위 승인), Android·토스는 웹 100% 뒤 별도 빌드, 100% 2주 후 v1 → `_graveyard/`, URL 매핑 표·사이트맵·네이버 서치어드바이저 재제출 목록.
계획: 기존 이벤트 계약(`verify:analytics-events`) 확장. FLOW_V2 는 코드 상수 기본값 + 쿠키/계정 해시 버킷(기본 0%)으로 확장 — 정적 셸과 React 가 같은 판정 함수를 쓰게 한 곳(`lib/flow-v2/flags.mjs`)에 둔다. 관찰 시점은 RemoteTrigger 로 예약.

## STEP 0 핵심 근거 (경로)
- 결제창 렌더러 3종: index.html `_cdChooseServicePaymentMode`(:20506 근처), `app/_lib/billing-client.ts:1088`, `js/destiny-profile.js:12808`; 공통 `js/core/checkout-entry.js`(동결 밖).
- 로그인 복귀는 경로만 보존(index.html `_cdHandleDirectCheckoutAuthFailure`); 궁합 상대 정보 유실 `js/saju-engine.js:4423`; 영냥이 report 모드 ProfilePicker 로그인은 초안 미저장(`app/yeongnyangi/_components/Consultation.tsx:370`).
- R6 위험: `app/life-book-ai/result/LifeBookAiResultClient.tsx:2215` "다시" = 새 구매.
- 하루 1회 무료 상담 꺼짐: `worker/lib/guardian-fortune-usage.js:15` LIMIT=0 (범위 밖, 보고만).
- 가격 정본 불일치: `lib/payment/pass-pricing.js` vs `pass-policy.js`, PAYMENT_POLICY.md 산문/표.

## 단계
- [x] STEP 0 진단
- [x] STEP 1 계획·확정
- [x] STEP 2 계획·확정
- [x] STEP 1 구현 — b7065b598f(main 머지 edba4ea1ed). lib/flow-v2/flags.mjs(FLOW_V2=false), lib/catalog/{product-catalog.mjs,.d.ts,benefit-eligibility.mjs,display-price.mjs}, i18n/authored/catalog-01.json → public/i18n/*/catalog.json(59키×12), __tests__/ui/product-catalog.test.mjs 10/10(테스트는 __tests__/lib 가 node 러너 패턴 밖이라 ui/ 에 둠). 가격 14개 서버 정본과 전부 일치.
  - 화자 확정(근거는 product-catalog.mjs 머리 주석): 신년=neo, 연애 비책=yeoni(+서한비 host), 궁합·타로=yeoni, 팩폭=neo. 세 캐릭터 밖 마스터는 narrator=null + host: 인연의 서=master, 인생의 책=yun, 흑월=heukwol(해석은 연이·네오), 초융합=fusion-council(5인), 작명소=지정 마스터 없음.
  - 발견: 무료 프로모 키는 62가 아니라 84개(FREE_FORTUNE_FEATURE_KEYS). Android 콘텐츠 티어가는 현재 웹가와 같다. 토스는 영냥이 사주 4어종+chat_saju 만 승인.
- [x] STEP 2a 홈 그리드 — 1a35108b2e. lib/catalog/render-flow-v2-home.mjs + js/core/flow-v2-home.js(칩 필터, role=tablist, 좌우 화살표) + templates/home-funnel.html `{{flowV2Home}}{{categorySections}}` 한 줄 + build-home-funnel.mjs vars.flowV2Home. 플래그 off 면 빈 값(셸 diff 는 캐시버스트 스탬프뿐), __tests__/ui/flow-v2-home.test.mjs 2/2. 플래그 임시 on 360px 실측: 12카드, 연애 칩 2카드, visual-checker 통과(대비 제목 15.4:1, 잘림 없음). 미확인: 페이지 단위 가로 스크롤. 의견: 이미지 없는 카드 3장(사주 2·궁합) 옆 빈 공간.
  - SEO: 플래그 off 라 공개 URL 변화 없음(영향 없음). perf:home 은 플래그 on 출시 묶음에서 측정.
- [ ] STEP 2b (플래그 on 출시 묶음): 탭 4개(mobile-tabs.ts·index.html 수기 미러·verify:mobile-bottom-nav-sync — 정적 미러는 플래그 분기가 안 되므로 on 전환 커밋에서 함께 바꿈), 전체 보기 `/ggulggul/services/` + 푸터 25링크 이동 + sitemap, 셸 그리드 해외 로케일(셸 런타임은 catalog 네임스페이스를 안 읽음 — 지금 카드는 ko 고정), 카드 href 는 STEP 3 에서 `/consultations/<id>/`. 신뢰 문구 "10년 경력"은 brand-facts 근거 없음(네오=대표 명리학자 박병하 활동명만) → 네오에게 근거 요청. AppChrome 숨김은 /checkout·/yeongnyangi(IMMERSIVE)·/login(AUTH) 이미 적용됨.
- [x] STEP 3 상품 화면 — 901e71ef57 (2026-12-19 네오 "STEP 3 계획대로 진행해줘"). FLOW_V2 on 일 때만 `/consultations/<catalogId>/` 12개 생성(noindex, canonical 자기 자신), 이야기 슬러그 13개는 그대로. 파일: `app/consultations/[slug]/_flow-v2/{FlowV2ProductScreen.tsx,copy.ts,useCatalogDraft.ts,startCheckout.ts,flow-v2.module.css}`, `lib/catalog/checkout-adapters.mjs`(buildCheckoutPlan → href·writes·gaps), 홈 카드 href → `/consultations/<id>/`(linkTo:'legacy' 로 옛 목적지). 테스트 node 54 pass(typed-birth 가드 포함), tsc 0, check:fast exit 0.
  - 검수(플래그 임시 on, dev 360×780): 3개 화면 200·pageerror 0, 깊이 전환 가격 반영, 초안 sessionStorage `cd:flowv2:draft:<id>`, CTA 는 스크롤·포커스 중에도 뷰포트 안(데스크톱 에뮬레이션 — 실기기 키보드 미검증). visual-checker 결함 수정: 입력 테두리 1.35:1→#8f8494, 성별 보이는 라벨, 깊이 "✓ 선택됨", 칩 44px, 생년월일 달력 피커→숫자 마스크(가드). 미확인: 첫 방문 쿠키 배너+CTA 가 뷰포트 35%, 페이지 하단 빈 네이비 띠.
  - 0원 표시: usedCoin = 월한도 − monthlySpendRemainingCoin(passLimitCoin 은 1회 상한). 잔여를 모르거나 stale 이면 0원 약속 안 함. 이용권 보유 상태 화면은 미검증.
  - 인계 갭 표 (prefilled=기존 채널로 채움 / navigate-only=그 페이지에서 재입력):

    | 상품 | 이동 | 본인 | 상대 | 질문 |
    |---|---|---|---|---|
    | new-year-2027 | /new-year-ai-consultation/ | prefilled(seo-landing) | – | – |
    | saju-reading | /yeongnyangi/fortune/?flow=legacy&domain=saju&fish=mackerel\|tuna | 저장 프로필 선택 때만 | – | – |
    | saju-question | /yeongnyangi/fortune/?flow=question&… | 저장 프로필 선택 때만 | – | prefilled(yeongnyangi:consultation-login-draft) |
    | tarot-three | /fortune-tea-house/ | 질문과 함께 | – | prefilled(cd_tea_question_draft, 찻잔 star-black-tea 기본) |
    | love-now / love-pattern / life-golden-map / six-arts-fusion | 각 상품 페이지 | prefilled(seo-landing) | – | – |
    | compatibility base | /saju/compatibility/ | navigate-only | navigate-only | – |
    | compatibility deep | /saju/compatibility/premium/ | prefilled(cd:sajuCompatPremium:prefill:v1) | prefilled | – |
    | year-caution | /heukwol/ | navigate-only | – | – |
    | neo-direct-strategy | /neo-operation-room/ | navigate-only | – | navigate-only |
    | baby-naming | /naming-ai/ | prefilled(seo-landing) | navigate-only | – |

  - 네오 결정 필요: ① 찻집 찻잔(주제) 선택을 새 화면에 둘지(지금은 기본 star-black-tea) ② 작명 카탈로그 inputs=me+partner 인데 작명 페이지는 시드를 아이 출생 칸에 채움 — 의미 정리 ③ 흑월 login-wall-draft 재사용 여부(지금 navigate-only). 새 UI 문구는 ko 전용.
  - 기존 모순(보고만): `/consultations/<slug>/` 13개는 noindex 인데 generate-sitemap.mjs:104 가 sitemap 에 넣는다.
- [x] STEP 3b 결정 반영 (2026-12-19 네오: "찻집은 주제를 선택하도록하고 작명은 볼 사람의 프로필을 입력해서 진행하도록해줘 흑월의 경고도 프로필을 입력하거나 기존 프로필로 볼 수 있도록해주고") — 02777abf2f(흑월 인계 소비, 플래그와 무관하게 라이브: 인계가 있을 때만 동작), 5a2dbd51b9(찻잔 칩 6개·미선택 시 CTA 차단·cupId 인계 / 작명 inputs=me "이름을 지을 사람의 정보" / 흑월 seo-landing 인계 경로 /heukwol/). node 115 pass, tsc 0, check:fast exit 0, 브라우저에서 세 상품 모두 다음 페이지 입력 채움 DOM 확인.
  - 남은 점: 흑월은 직접 입력한 프로필을 "새 프로필" 칸에 채우기만 한다(저장 한 번 필요, 비로그인이면 로그인). 저장 프로필을 골라 오면 바로 선택된 상태.
- [x] STEP 4 구현 (2026-12-19 네오 "STEP 4 계획대로 진행해줘") — de3b8614dc(AuthShell.startSocial → app/_lib/social-login-start.ts 공용 헬퍼, 동작 동일, 플래그 무관 라이브; verify-app-no-portone [2-e] 가 헬퍼를 검사), bacfe623f2(FLOW_V2: LoginSheet·login-resume-draft(토큰 22자, session+local, 30분, 1회용)·checkout-auth-gate(guest/expired→login, temporarilyOffline/error/모름→retry)). 테스트 77 pass, tsc 0, check:fast exit 0.
  - 브라우저(dev, /api/auth 스텁): 시트 순서 카카오→네이버→구글→이메일, next 에 ?lw= 만, Esc 닫기→포커스 복귀·초안 삭제, 새 탭 복귀에서 local 폴백 복원·lw 제거·확인 패널·이동 없음, 무효 토큰 안내, 503 → 재시도(시트 없음). 신규 소셜 가입 finish 경유 ?lw= 보존은 코드 추적으로 확인.
  - 미검증: Android 커스텀탭 실복귀·Safari·실 OAuth 왕복, 복귀 후 CTA→인계. 네이버 버튼 흰 글자 2.25:1(AuthShell 과 같은 브랜드색 — 유지 여부 네오 결정). paid-flow-gates.yml:211 이 AuthShell 을 감시.
- [x] (아래는 STEP 4 계획 원문)
  - 판정: useAuthStore(auth-store.ts:1142). 로그인 시트는 authReady && !isAuthenticated && status∈{guest,expired} 때만. temporarilyOffline·error 는 "다시 시도"(503 비로그아웃 처리 auth-store.ts:815-825,918-931 보존).
  - 초안: 새 `app/_lib/login-resume-draft.ts` — feature-session-draft 패턴, 30분 TTL, 무작위 토큰 키에 {catalogId, depth, draft, autoOpen}. 개인정보는 sessionStorage(+같은 TTL localStorage 폴백 — Android WebView 복귀 대비), URL 에는 `?lw=<토큰>` 만. `resume` 쿼리는 story-start.ts:21·InputLogin 과 충돌해 쓰지 않는다. cd_checkout_return_v1·usePaidResume 재사용 안 함.
  - 시트: 새 `app/components/auth/LoginSheet.tsx`("{상품명} 이어서 볼게요"/"결과를 보관함에 저장하려면 로그인이 필요해요", 카카오→네이버→구글(→애플 조건부)→이메일). AuthShell.startSocial(:578-603, CodeDestinyNative.openAuth 포함)을 공용 헬퍼로 추출해 같이 쓴다. 이메일은 `/login/?next=` 로.
  - 복귀: next=`/consultations/<id>/?lw=<토큰>` 은 auth-return.js:5-28·서버 sanitize 통과, Android 딥링크도 경로·쿼리 보존(app-native-bridge.js:884-922, auth.js:1277). 상품 화면이 토큰으로 초안 복원 → URL 에서 토큰 제거(replaceState) → CTA 확인 단계를 자동으로 연다(PG·이동은 사용자 탭 뒤에만).
  - 약관: 이미 한 화면(AuthShell.tsx:707,:727, 선택 마케팅 :731) — 변경 없음. 프로필 저장 질문은 결제 뒤(STEP 6). 토스 미니앱은 이 화면에 오지 않음 — 변경 없음. 동결 파일 무관.
  - 검증: 비로그인 → 시트 → (mock) 로그인 → 같은 화면·초안 복원, 토큰 만료(30분+) 시 빈 화면이 아니라 입력 유지 안내, 503 때 시트 대신 재시도, next 오픈 리다이렉트 거부 테스트. 미확인: 앱 신규 소셜 가입 finish 단계 경유 시 next 보존.
- [x] STEP 5a 영냥이 사주 결제 시트 파일럿(FLOW_V2 뒤) — 커밋 5e9b39a867(정책 예외·게이트 트리거·change-risk) · 9806354456(setRefundConsentAgreed export·핀·미러) · b55d6e76eb(PaymentSheet.tsx·payment-sheet-state.mjs·YeongnyangiCheckout 분기·가드 3종 시트 단언·테스트 13·사이트맵), 머지 push 51abb8409c. check:fast critical exit 0(jest 9986 pass, 1차는 verify:sitemap-drift 로 실패 → generate-sitemap 재생성), 변이 4건 잡힘, mock 브라우저: 게이트 POST 1건·PG 0건, visual-checker 통과(라디오 빈 원·비활성 점선·쿠키 배너 비겹침).
  - 켜기 전 결정: 영냥이 팩(pack:*) 이 시트 선택지에 없음 · 실패 시 공용 "결제 취소" 오버레이가 시트 위에 뜸(머리말 "오류"/본문 "취소했어요"/버튼 "보관함에서 확인하기" 불일치 — 공용 UI, 손대지 않음) · 시트 라벨 ko 전용 · 시트 소비처 허용 목록 가드 없음(정책 문서에만 적음).
  - 미검증: 실 PG·스테이징, 앱 런타임 Play 가격, 부분 이용권 차감(범위 밖).
- [x] STEP 5b 꿀꿀 상품 시트(FLOW_V2 뒤) — 04a223b042(소비처 허용 목록 가드 FLOW_V2_SHEET_CONSUMERS·영냥이 팩 시트 지원·시트 문구 catalog 사전·흑월 첫 적용·CI 트리거/change-risk) · 0ea512dccb(신년·찻집 타로·연애 비책·인연의 서·고급 궁합·인생의 책·융합·작명 8페이지, 가격/resume 가드가 시트 소비처 인자 검사), 머지 push 9d270152df. 승인 원문: "계속 진행해줘", "남은 결정 사항은 권장안으로 진행해주면돼"(2026-12-19).
  - 검증: check:fast critical exit 0(jest 9986), paid-gate-suite 93/0, 변이(소비처 목록·가격·resume·통과 전달) 전부 잡힘, mock 브라우저 8페이지 시트 열림 POST 0·PG 0, 결제 POST 확인 4(신년·타로·융합·작명), 타로 5,000원 월정석 숨김, visual-checker 통과.
  - 기존 결제창 유지: 사주 라이트 궁합(정적 셸 js/saju-engine.js — React 시트 마운트 불가), 네오 전략실(🔴 클라가 prepare/ensure-access 를 안 부름 — PREPARED_PRODUCTS 에 있어 운영 카드 결제가 INVALID_REQUEST 로 막힐 가능성, 조사 필요).
  - 권장안 결정(2026-12-19): 영냥이 팩은 시트 [변경]에 포함(기존 quote→consume 경로), 시트 소비처는 가드로 강제, 꿀꿀 페이지 진입 시 서버 이용권 조회 금지(로컬 스냅샷만), 네이버 버튼 브랜드색 유지, "10년 경력" 문구 쓰지 않음, 공용 결제 취소 오버레이는 현 코드로 문제 조합 재현 안 돼 수정 안 함.
  - 켜기 전 남은 것: 융합 useCoinGate 동등성(위 next), 결제 버튼 미확인 4상품, 비ko·앱·PG 복귀(PreparedCheckoutClient)는 시트 없음, 팩 혜택 줄 "1회" 한 단어 줄바꿈, 실 PG·실기기 미검증.
- [x] 켜기 전 빈틈 정리 — c9ec43efe4: 네오 전략실이 게이트 전에 `/api/neo-operation-room/ensure-access` 를 같은 멱등 키로 호출(🔴 운영 결함: 1e4858b7b5 가 사전 호출을 지운 뒤 b2d375871b 가 PREPARED_PRODUCTS 에 넣어, GGUL_DELIVERY_QUEUE 가 묶인 운영에서 assertGgulDeliveryPrepared 가 INVALID_REQUEST 로 거절), 이 상품을 시트로 옮김; 융합 useCoinGate 동등성(`_flow-v2/coin-gate-parity.mjs`); 실패 시 failSheet 가 같은 requestId 의 공용 오버레이를 닫음; 팩 줄 구절 단위 줄바꿈. mock 결제 버튼 확인: 고급 궁합·인생의 책·연애 비책·인연의 서·네오(게이트 POST 1·PG 0).
- [x] STEP 2b — 5f440af0a4: 탭바 FLOW_V2_MOBILE_TABS(마이는 헤더 계정 아이콘), `/ggulggul/services/` 전체 서비스 목록, `/consultations/` 질문 목록, 셸 로케일.
- [x] 켜기 — 076ec618f7(흑월: 시트가 열린 동안 주문 진행 상태 유지), 5998b50942(그리드 카드는 상품 화면으로, 홈에서 허브 9개 한 단계 링크, 서비스 목록 설명 길이), 50eb7fb9db(플래그 true, 셸 탭 패치, 미러·사이트맵: `/ggulggul/services/` 색인, `/consultations/<catalogId>/` noindex). check:fast critical exit 0(jest 9986), pre-push 0, dist 의 internal-link-depth·sitemap-canonical·seo-heading-integrity 0.
- [x] 운영 배포 2026-12-20 run 50539885758(6f62196347) 성공.
  - 남은 위험(보고만): 네오 전략실 비로그인은 한 번 다시 시도해야 할 수 있음(결제는 안 됨) · `/en/` 셸의 그리드 밖 한국어(기존) · js/prompt-hub-honey.js 상품 없을 때 TypeError(기존) · 영어 카드 부제 2줄 잘림 · `/consultations/` 탭바 밝은 테마 · 사주 라이트 궁합·비ko·앱·PG 복귀는 기존 결제창 · 실 PG·실기기 미검증.
- [x] STEP 6 (2026-12-20 승인 "응 진행해"): 568cc70e0b 운영자 알림(love-secret·neo 7일 정체, paid-delivery-review-alert), 7c8f6bccc2 인생의 책 첫 응답 뒤 결과 화면 즉시 이동(웹·FLOW_V2), 157cfa112b 재구매 버튼 제거(life-book·love-secret·찻집 웹)·생성 중 "닫아도 보관함" 상시(융합 2단계·네오·life-book 결과)·공용 ResultNextSteps(추천 1개 + 첫 결과 프로필 저장 한 줄, /api/yeongnyangi/profiles). check:fast jest 9990 pass, push b0102f250e. 운영 미배포.
  - 남은 것: 작명·코덱스·찻집 알림 미연결(저장 구조 불일치), love-secret·neo 환불 실패가 DB 에 안 남음(데이터 변경 필요, 별도 RED). 토스 신년·찻집 "새 상담" 버튼 유지(미니앱에 상품 화면 없음). 영냥이 2종·라이트 궁합에는 추천 카드 없음(ResultBridge 중복·정적 셸). 화면 캡처는 life-book·love-secret 만, 프로필 저장 API 실호출·결제 E2E 미검증. 기존 결함 보고만: life-book 결과 "100%" 배지가 첫 문장 덮음, 떠 있는 버튼이 독 PDF 버튼 가림.
- [x] STEP 7a·7b (2026-12-20 승인 "응 구현시켜"): 31785488ab 보관함 혜택 요약(이용권 한도·월정석·꿀방울·/points), b438654c58 영냥이 기록을 /records/ 한 목록으로(읽기 층 병합, worker/yeongnyangi/library-visibility.js 로 미결제 30분 숨김 공유), /records/?source=yeongnyangi 필터, /yeongnyangi/library/ 클라 리다이렉트(_redirects 미사용), 내부 링크 36곳. check:fast jest 9991 pass.
  - 함정: js/destiny-profile.js 를 고치면 독립 정적 페이지·동결 billing-client.ts 의 캐시 핀이 낡아 payment-choice-parity·freeze 가 막힌다 → 그 링크는 되돌리고 리다이렉트에 맡김.
  - 남은 것: 메일·FAQ·SEO 본문의 옛 경로는 리다이렉트에 맡김. /records/ 는 ?lang 을 안 읽음. 로그인 사용자에게 주문번호 찾기가 덜 보임. 행 단위 다시 시도·이미지 리포트는 결과 화면에서만. 전체 목록이 영냥이 결제 조회로 최대 4초 늦을 수 있음. e2e 하니스(yeongnyangi-mobile-payment, relationship-browser)는 옛 화면 전제라 미실행. 운영 DB 인덱스 미확인.
- [x] STEP 7c (2026-12-20 승인 "결과 공유 세부안도 권장으로 해서 운영에 모든 변경 반영해줘"): 679d8cb22b POST /api/fortune/result-share·/:id/revoke(만든 사람만, 해제 뒤 410), gf_ 스냅샷에 kind·ownerUserId·catalogId·summary·excerpt*·revokedAt, 이름·생년월일 제거·링크·연락처 거부, 받는 화면 CTA catalogItemHref, 보상 없음. 연결: life-book·love-secret·new-year(나머지 7곳 미연결). 구매 여부는 검증하지 않음(로그인+글자 수·링크 거부로 제한).
- [x] CI 복구: 123da5e44a 토스 records 하네스에 RecordsBenefits 가짜 모듈·saju 검증이 사라진 마이 탭 대신 계정 시트 열기, 9b35521a8d detail-first 검증이 웹툰 탭 대신 #homeStoryTitle 확인(셋 다 FLOW_V2 on/7a 원인). 9b35521a8d main CI 녹색.
- [x] 운영 배포(0db71d857b, admin-cms 세션 통합 배포 2026-12-20 07:44Z 성공, 운영 스모크 200·result-share 비로그인 401): 2026-12-20 승인 뒤 admin-cms 세션 커밋 27개가 main 에 올라와 범위 재확인 → 사용자 결정 "권장안대로 진행해" = 그 세션 CI 녹색·출시 확인 뒤 함께 배포. 그 세션이 통합 배포 창구(다른 세션 변경 포함 승인 보유)라 이쪽은 dispatch 하지 않는다. 마지막 운영 배포는 여전히 6f62196347.
- [ ] 후속(발견): FLOW_V2 뒤 모바일 비로그인에 마이 계정 시트를 여는 보이는 버튼이 없음(scripts/lib/open-free-saju-form.mjs 가 cdOpenAccount 폴백). 작명·코덱스·찻집 운영자 알림 미연결, love-secret·neo 환불 실패 미기록.
- [ ] STEP 8: 계획 보고부터
- [ ] 끝나면 이 문서 status: done
