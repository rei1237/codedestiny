# 01. 유료 상담 전수 목록과 가격 (Phase 0 진단)

- 기준: 워크트리 `concept-consult-audit-20261223-171143` (origin/main 8b4a281884), 조사일 2026-12-23
- 방법: 읽기 전용. 가격은 `worker/lib/paid-feature-registry.js` 를 node 로 import 해서 덤프한 값(실측)이다. 실호출·운영 DB 조회는 하지 않았다. 챕터·분량은 전부 "코드·문서 사양"이며 저장된 샘플 실측이 아니다.
- 원자료: 키별 한 줄 표(177행)는 `D:\Development\Temp\claude\s\045311841507\scratchpad\audit\01-catalog-join.txt` 에 있다. 열 순서: 키 | 웹가(원) | (빈칸) | saleOff | paymentScope | LLM 어댑터 | light | lightExcl | promoFree | 마스터 | 매니페스트 챕터 수 | 상세 제목 | 원장 표시명 | 원장 판매 상태 | 진입 경로.

## 0. 먼저 알아야 할 것 (지시서와 다른 점)

1. `pricing.app.ts` 는 없다(실측). `git ls-files | grep -i -E 'pricing|catalog|price'` (public·dist 제외) 결과에 없음. 앱·토스 가격 규칙의 실제 위치:
   - Android: `worker/lib/app-store-pricing.js` `CONTENT_TIER_TABLE`(20~150행). 코인가 → Play SKU `cd_content_tier_NN` 고정 표이며 앱가 = 웹가(배수 1.00)다. 표에 없는 코인가는 fail-closed(`APP_SKU_NOT_VERIFIED`).
   - 앱인토스: `worker/toss/catalog.js` `APPROVED_TOSS_PRODUCTS`(전체 40줄) + `lib/toss-mayi-sale.mjs`. 규칙은 승인가 = 공급가(10원 단위) × 1.1 이고, 승인된 SKU 만 판다.
   - 즉 "웹가 × 배율" 규칙은 레포에 없다(실측). 앱은 동가 고정 SKU, 토스는 SKU 별 승인가다.
2. 가격 정본은 코인 정수다. 원화 = cost × 100 (`worker/lib/billing-policy.js:1` `KRW_PER_COIN=100`). 그래서 현재 단건 가격은 전부 1,000원 단위이고 x,900원 단건은 0개다(실측, 177키 전수).
3. 계산형(비LLM) 상품 61개는 2026-12-31 까지 무료 행사 중이고 2027-01-01 00시(KST)부터 등록 가격으로 돌아간다(`PAYMENT_POLICY.md:7-15`, `lib/payment/free-fortune-policy.mjs` `FREE_FORTUNE_PROMO_EXPIRES_AT`). 조사일 기준 "돈을 받는 상품"은 사실상 LLM 상담과 예외 몇 개뿐이다.
4. 레지스트리 177키 중 실제로 팔리는 것은 일부다. 판매 종료·미사용 키·묶음 전용 키가 27개 섞여 있다(`worker/lib/light-fortune-catalog.js` `LIGHT_FORTUNE_AUDIT_EXCLUDED_KEYS`).
5. 이집트 신점은 이미 있다. `openKemetModal` 3,000원, 정적 JS(`js/oracle-kcg.js:339 showKemetSpread`), 현재 무료 행사 대상(`docs/superpowers/specs/2026-11-04-light-fortune-audit.md`).

## 1. 유료 상담 전수 표

레지스트리 177키 분류(실측, 합계 일치 확인: 82 + 63 + 30 + 2 = 177).

| 분류 | 키 수 | 설명 |
|---|---|---|
| LLM 전달 어댑터가 있는 키 | 82 | `scripts/lib/paid-delivery-inventory.mjs:15-55` `LLM_DELIVERY_ADAPTERS` 정규식 일치. 이 중 `compat-saju-compatibility` 1개는 판매 종료 |
| 라이트 운세(결제 뒤 LLM 없음) | 63 | `LIGHT_FORTUNE_FEATURE_KEYS`. 61개는 12-31 까지 무료, 2개(`saju-guardian-unlock`, `saju-compat-light` 각 3,000원)는 지금도 유료 |
| 라이트 제외 목록 | 30 | 판매 종료·미사용·묶음 전용 27 + 별도 취급 3(`premium-sibyl-dominator` LLM, `physiognomy-mayi-deep`, `yeoni-beauty-recipe`) |
| 그 밖 | 2 | `neo-email-consultation`(사람 검수 이메일), `openGeomancyOracle`(`geomancy` 의 판매 키 별칭, 같은 상품) |

### 1-A. LLM 상담 (현재 판매, 81키 + 시빌라 1 = 82)

공통: Android 앱가 = 웹가. 앱인토스 열이 "미승인"이면 토스에서는 팔지 않는다(승인 SKU 6개뿐). "LLM 전환 대상" 열은 이미 LLM 이므로 전부 "해당 없음"이다.

#### 영냥이 (브랜드: 영냥이, 28키) — 라우트 `/yeongnyangi/fortune/?product=...`, 마스터 영냥이, 생성 `worker/yeongnyangi/service.ts`(chapter-checkpoint)

| 기능명 | 키 | 엔진 | 웹·앱 | 앱인토스 | 챕터·분량 사양(v6) | 후속 질문 | 근거 |
|---|---|---|---|---|---|---|---|
| 고등어 ×6 | `yeongnyangi-{saju,ziwei,sukuyo,vedic,astrology,tarot}-mackerel` | 체계 1개 | 10,000 | 사주만 9,900(공급 9,000) | 5챕터, 목표 7,500~8,500자, 하한 5,500 | 0회 | `worker/yeongnyangi/fortune/reading-policy.ts:36-38,52-58`, `consultation-budget.ts:13`, `worker/toss/catalog.js` |
| 연어 ×6 | `…-salmon` | 체계 1개 | 15,000 | 사주만 14,850 | 8챕터, 13,200~15,400자, 하한 10,000 | 1회 | 같음 |
| 광어 ×6 | `…-flounder` | 체계 1개 | 20,000 | 사주만 19,800 | 11챕터, 23,000~27,500자, 하한 18,000 | 2회 | 같음 |
| 참치 ×6 | `…-tuna` | 체계 1개 | 30,000 | 사주만 29,700 | 15챕터, 49,500~57,000자, 하한 40,000 | 6회 | 같음 |
| 모둠 ×3 | `yeongnyangi-fusion-{saju-ziwei,sukuyo-vedic,astrology-tarot}` | 체계 2개 | 50,000 | 미승인 | 코드 `readingChapterCount` fusion-book-v1 은 9챕터, 11-18 감사 문서는 35챕터·95,550~122,850자로 기록(불일치, 미확인) | 5회 | `reading-policy.ts:37`, `docs/copy-audit/2026-11-18/C-paid-catalog.md` §2-B |
| 오마카세 | `yeongnyangi-fusion-all` | 체계 6개 | 70,000 | 미승인 | 코드 12챕터, 감사 문서 45챕터·122,850~157,950자(불일치, 미확인) | 7회 | 같음 |

- 결제 범위: 생선 24키는 이용권·월정석·단건, 모둠·오마카세는 패밀리 꿀단지 또는 단건(`docs/context/payment-gating.md` 2026-11-05 절).
- 후속 질문 1회 분량 목표는 단일 2,000~2,600자, 융합 2,400~3,000자(`consultation-budget.ts:19`).
- `READING_V7_ENABLED` 가 켜지면 챕터당 분량 체계로 바뀐다. 운영 값은 확인하지 못했다.

#### 꿀꿀 운세 — 30,000원 이상 (프리미엄 상담)

| 기능명 | 키 | 라우트 | 마스터(매니페스트) | 엔진 | 웹·앱 | 분량 사양 | 후속 | 근거 |
|---|---|---|---|---|---|---|---|---|
| 흑월 경고 상담 | `heukwol-warning-consultation` | 미확인 | 미지정 | 미확인 | 50,000 | 목표 50,000자, 하한 40,000, 챕터 하한 1,500 | 미확인 | `worker/lib/heukwol-report.js:18-20`, `worker/routes/heukwol.js` |
| 초융합 운세 | `fusion-fortune-consultation` | `/fusion-fortune/` | 네오·연이·한비·윤달·무성 | 다체계 | 50,000 | 미확인 | 3회(`FUSION_FOLLOWUP_LIMIT`) | `worker/routes/fusion-fortune.js:539`, `worker/lib/fusion-followup.js:13` |
| 마스터 인연의 서 · 궁합 | `master-love-codex-compat` | `/master-love-codex/` | master | 미확인 | 50,000 | 매니페스트 20챕터 | 미확인 | `worker/routes/master-love-codex.js` |
| 마스터 인연의 서 · 개인 | `master-love-codex` | 같음 | master | 미확인 | 30,000 | 매니페스트 20챕터 | 미확인 | 같음 |
| 인생의 책 | `life-book-ai-consultation` | `/life-book-ai/` | 윤달(yunLifeBook) | 사주 | 30,000 | 10챕터, 총 하한 20,000자, 상한 46,000자 | `/message` 라우트 있음(횟수 미확인) | `worker/routes/life-book-ai.js:123-128`, `worker/index.js:1618` |
| 인생 총운 | `life-fortune-ai-consultation` | `/premium-unlock/` | 미지정 | 사주 | 30,000 | 챕터 하한 2,400자 | 같음 | `life-book-ai.js:130-131` |
| 신년운세 | `new-year-ai-consultation` | `/new-year-ai-consultation/` | 네오(neoNewYear) | 사주 | 30,000 | 총 하한 20,000자, 매니페스트 19항목 | `/message` 있음 | `worker/routes/new-year-ai.js:84,3414` |
| 연애 비책 | `love-secret-ai-consultation` | `/love-secret-ai/` | 연이·한비 | 미확인 | 30,000 | 목표 28,000~36,400자, 하한 16,000 | 지원 | `worker/lib/love-secret-ai-prompt.js:135-137`, `followup-feature-registry.js` |
| 운명의 업 상담 | `karma-destiny-ai-consultation` | `/karma-destiny-ai/` | 네오·한비 | 미확인 | 30,000 | 하한 30,000자 | 지원 | `worker/routes/karma-destiny-ai.js:123,3552` |
| 네오의 팩폭 전략실 | `neo-operation-room-consultation` | `/neo-operation-room/` | 네오 | 미확인 | 30,000 | 매니페스트 12항목 | 2회(`NEO_REFINEMENT_LIMIT`) | `worker/lib/neo-refinement-contract.js:1`, `worker/routes/neo-operation-room.js:2390` |
| 네오 학업·진로 | `neo-education-career` | 미확인 | 네오(추정) | 미확인 | 30,000 | 미확인 | 미확인 | `paid-feature-registry.js:243`, `worker/neo-education/generation.ts` |
| 베다점 상담 | `vedic-ai-consultation` | `/vedic-ai` | 윤달 | 베다 | 30,000 | 하한 15,000자, 묶음 하한 4,400 | 미확인 | `worker/routes/vedic-ai.js:66,87` |
| 서양 점성술 전문가 상담 | `astrology-ai-consultation` | `/astrology-ai/` | 윤달 | 점성술 | 30,000 | 하한 20,000자 | 미확인 | `worker/routes/astrology-ai.js:79` |
| 자미두수 별궁 상담 | `ziwei-ai-consultation` | `/ziwei-ai/` | 무성 | 자미두수 | 30,000 | 하한 20,700자 | 미확인 | `worker/routes/ziwei-ai.js:83` |
| 심화 자미두수 PDF | `ziwei-deep-pdf` | `/ziwei/chart/` 결과 | 미지정 | 자미두수 | 30,000 | 전달 하한 20,000자 | 없음(추정) | `worker/routes/ziwei-deep-report.js:82` |
| 숙요점 궁합 상담 | `sukuyo-compatibility-ai` | `/sukuyo-compatibility-ai/` | 한비 | 숙요 | 30,000 | 목표 상한 26,000자 | `/message` 있음 | `worker/routes/sukuyo-compatibility-ai.js:101,2809` |
| 나크샤트라 심화 상담 | `nakshatra-ai-consultation` | `/nakshatra/ai` | 미지정 | 나크샤트라 | 30,000 | 미확인 | 미확인 | `worker/routes/nakshatra-ai.js` |
| 사주 맞춤 작명 | `premium-naming-prompt` | `/naming-ai/` | 미지정 | 사주·성명 | 30,000 | 목표 하한 24,000자 | 미확인 | `worker/routes/naming-prompt.js:1496-1497` |
| 질문 상담 참치 | `fortune-chat-question-tuna` | `/fortune-chat/` | 연이·네오 | 사주·자미·베다만 | 30,000 | 영냥이 참치와 같은 엔진 | 6회(추정, 같은 예산표) | `lib/fortune/chat-products.js`, `worker/yeongnyangi/payments/catalog.ts` |
| 네오 이메일 상담 | `neo-email-consultation` | 미확인 | 네오 | 사주(+자미 20,000, 차트 20,000, 사주 10,000 추가) | 30,000 | 자동 LLM 아님(사람 검수 이메일) | 해당 없음 | `paid-feature-registry.js:352`, `paid-delivery-inventory.mjs` deliveryKind human-reviewed-email |

#### 꿀꿀 운세 — 7,000~20,000원

| 기능명 | 키 | 라우트 | 마스터 | 웹·앱 | 앱인토스 | 분량 사양 | 후속 | 근거 |
|---|---|---|---|---|---|---|---|---|
| 질문 상담 광어 | `fortune-chat-question-flounder` | `/fortune-chat/` | 연이·네오 | 20,000 | 미승인 | 영냥이 광어 엔진 | 2회(추정) | `chat-products.js` |
| 시빌라 도미네이터 | `premium-sibyl-dominator` | 미확인 | 미지정 | 20,000(해금) | 미승인 | 총 하한 20,000자 | 미확인 | `worker/routes/sibyl.js:13`, `light-fortune-catalog.js:17` |
| 찻집 공동 사주 상담 | `fortune-tea-house-saju-joint-consultation` | `/fortune-tea-house/` | 연이·네오 | 15,000 | 미승인 | 목표 35,000자(11-18 문서) | 1회 | `C-paid-catalog.md` §1 |
| 질문 상담 연어 | `fortune-chat-question-salmon` | `/fortune-chat/` | 연이·네오 | 15,000 | 미승인 | 영냥이 연어 엔진 | 1회(추정) | 같음 |
| 찻집 사주 상담 | `fortune-tea-house-saju-consultation` | `/fortune-tea-house/` | 연이 | 10,000 | 미승인 | 11장, 하한 18,000자 | 1회 | `worker/routes/fortune-tea-house.js:107`, `fortune-tea-follow-up-contract.js:6` |
| 찻집 사주 궁합 | `…-saju-compatibility-consultation` | 같음 | 연이 | 10,000 | 미승인 | 12장 | 1회 | 같음 |
| 찻집 숙요 궁합 | `…-sukuyo-compatibility-consultation` | 같음 | 연이 | 10,000 | 미승인 | 10장, 하한 14,000자 | 1회 | `fortune-tea-house.js:123` |
| 사주 고급 궁합 | `saju-compat-premium` | `/saju/compatibility/premium/` | 미지정 | 10,000 | 미승인 | 묶음 하한 1,900자 | 미확인 | `worker/lib/saju-compat-premium-prompt.js:16` |
| 질문 상담 고등어 | `fortune-chat-question-mackerel` | `/fortune-chat/` | 연이·네오 | 10,000 | 미승인 | 영냥이 고등어 엔진 | 0회(추정) | 같음 |
| 찻집 타로 5장 | `fortune-tea-house-tarot-five-consultation` | `/fortune-tea-house/` | 연이 | 7,000 | 미승인 | 하한 11,200자(11-18 문서) | 1회 | `C-paid-catalog.md` §1 |

#### 꿀꿀 운세 — 5,000원 (25키, 전부 LLM)

| 기능명(키) | 라우트 | 분량 사양 | 근거(생성 파일) |
|---|---|---|---|
| 찻집 타로 3장 `fortune-tea-house-tarot-consultation` | `/fortune-tea-house/` | 하한 10,000자, 후속 1회, 마스터 연이 | `fortune-tea-house.js:119` |
| 연이 운명 상담 `fortune-chat-consultation` | `/fortune-chat/` | 질문 1개 답. 토스 승인가 4,950(사주) | `worker/routes/fortune-chat.js` |
| 우리는 무슨 사이? `tarot-love-relationship` | 홈 모달 | 카드 6장 | `worker/lib/love-tarot-delivery.js` |
| 말과 행동 사이 타로 `tarot-mindscan` | `/tarot/mindscan/` | 미확인 | `worker/lib/mindscan-delivery.js` |
| 천체의 선율 `tarot-celestial-harmony` | `/celestial-harmony.html` | 미확인 | `worker/lib/celestial-report-delivery.js` |
| 타로 오라클 4종 `tarot-prompt-maker(-standard/-deep/-master)` | `/tarot/prompt-maker/` | 카드 1~4 / 5~7 / 8~10 / 11~14장 | `worker/lib/tarot-oracle-delivery.js` |
| 정신분석 해몽 `dream-psycho-analysis` | 홈 모달 | 5챕터 | `worker/routes/dream.js` |
| Divya Yoga `yoga-guru-per-use` | `/yoga-guru.html` | 미확인 | `worker/routes/yoga-guru.js` |
| 휴먼 디자인 리포트 `human-design-report` | `/human-design/report/` | 18장, 목표 12,000자, 전달 하한 7,400 | `worker/lib/human-design-report-contract.js:32,39` |
| 운명의 지도 심층 `destiny-compass-deep-report` | `/destiny-compass/` | 전달 하한 400자 | `worker/routes/destiny-compass-ai.js:66` |
| 반려동물 사주·궁합 2종 `pet-saju-ai-consultation`, `pet-compatibility-ai` | `/pet-saju.html` | 미확인 | `worker/routes/pet-saju-ai.js` |
| 지오맨시 흙점 `geomancy`(판매 키 `openGeomancyOracle`) | `/geomancy-oracle-v4.html` | 미확인 | `worker/routes/oracle.js` |
| 애니멀 토템 2종 `animal-totem-basic/deep` | 홈 모달 | 미확인 | `worker/routes/animal-totem.js` |
| 손금 `palm-reading-general` | `/palm-reading/` | 종합 하한 3,000자 | `worker/lib/palm-vision.js:30` |
| 사주 AI 상담 `saju_ai_question_prompt` | `/ggulggul/` | 하한 12,000자 | `worker/lib/saju-ai-prompt.js:178` |
| 질문 AI 상담 4종 `{ziwei,astrology,vedic,sukuyo}_ai_prompt_generator` | 각 체계 화면 | 미확인 | `worker/lib/feature-question-delivery.js` |
| 관계 경계 리포트 `relationship-boundary-test` | 미확인 | 파트 하한 880자 | `worker/lib/relationship-report-delivery.js:39` |

`relationship-boundary-test` 는 레지스트리 덤프가 5,000원인데 `docs/context/payment-gating.md` 2026-10-15 절은 "10,000원(cost 100) 유지"라고 적는다. 문서와 코드가 다르다(실측, 원인 미확인).

### 1-B. LLM 이 아닌 유료 상품

| 묶음 | 키 수 | 웹가 | 현재 상태 | 생성 방식 | LLM 전환 대상 여부 |
|---|---|---|---|---|---|
| 라이트 운세 3,000원 | 15 | 3,000 | 13개는 12-31 까지 무료(그중 3개는 상시 무료), `saju-guardian-unlock`·`saju-compat-light` 는 유료 | 정적·계산 | 후보. 로열 티·IFÁ·주역·이집트 신점·룬 4종은 "점술 상담"으로 승격할 수 있다 |
| 라이트 운세 5,000원 | 48 | 5,000 | 전부 12-31 까지 무료(그중 `maya-prompt-generator`·`vedic_prashna_prompt` 는 상시 무료) | 정적·계산 | 후보. 관상 3, 타로 결정형 5, 숙요 6, 궁합 5, 나크샤트라 3, 운명의 지도 3, 점성술 9, 자미 5 등 |
| 라이트 사주 풀이 | 1 | 29,000(해금, 단건만) | 유료 | 정적 | 사용자 결정으로 유료 유지된 정적 상품(11-12). 전환은 정책 결정 사항 |
| 사주 대운 풀이 | 1 | 20,000(`unlock.section_daewun`) | 묶음으로만 판매 | 정적 | 같음 |
| 마의상법 심층 관상 | 1 | 10,000 / 토스 9,999 | 유료(12-18 승인) | 미확인(사진 분석, 어댑터 목록에 없음) | 미확인 |
| 아우라 사진관(연이 뷰티) | 1 | 10,000 | 유료 | 미확인(`fulfillment: natal-aura-v4` 또는 외부 AI) | 미확인 |
| 판매 종료·미사용·묶음 전용 | 27 | 1,000~10,000 | 신규 판매 없음, 재열람만 | 해당 없음 | 대상 아님 |

- 라이트 키 전체 목록과 가격은 원자료 파일의 `light` 열을 본다. 실행 경로 근거는 `docs/superpowers/specs/2026-11-04-light-fortune-audit.md` 표.
- 판매 종료 근거: `tarot-myeongri-three-card`(registry:253), `compat-saju-compatibility`(:293), `ziwei-island-palace-consult`·`ziwei-island-deep-report`(:393, :395).
- 라이트 운세는 유효한 꿀단지 이용권이 있으면 한도 차감 없이 열린다(`PAYMENT_POLICY.md:11`).

## 2. 비단건 상품

| 상품 | 가격 | 덮는 범위 | 근거 |
|---|---|---|---|
| 작은 꿀단지 | 14,900원 | 건당 5,000원 이하, 한도 20,000원, 라이트 운세 무제한, 영냥이 제외 | `lib/payment/pass-policy.js:36` |
| 중간 꿀단지 | 34,900원 | 건당 10,000원 이하, 한도 60,000원, 영냥이 고등어까지 | `pass-policy.js:37` |
| 큰 꿀단지 | 64,900원 | 건당 30,000원 이하(maxCoveredCoin 300), 한도 120,000원, 참치까지 | `pass-policy.js:38` |
| 패밀리 꿀단지 | 154,000원 | 건당 상한 없음, 한도 350,000원, 모둠·오마카세·초융합 포함 | `pass-policy.js:39` |
| 월정석 | 판매 안 함(가입·첫 유료 상담·리뷰·공유로 지급) | 1개 = 10원 할인, 10,000원 이상 상품만, 30일 유효 | `paid-feature-registry.js:443`, `C-paid-catalog.md` §3-B |
| 꿀방울 | 판매 안 함 | 연이 운명 상담 1회 = 30개, 프롬프트 허브 1회 = 1개 | `docs/context/payment-gating.md` 2026-10-18 절 |
| 영냥이 전용 횟수권 | 신규 판매 중지(11-05) | 보유분만 차감 | 같은 문서 2026-11-05 절 |

- 이용권은 기간형이 아니다(한도 소진 시 종료, 자동결제 아님).
- 불일치 1건: `worker/lib/profile-limits.js:108-113` `PASS_LIMITS` 는 vvip 200코인(20,000원)인데 `pass-policy.js:38` 은 300코인이다. 주석상 전자는 legacy 정책용으로 보이나 어느 쪽이 현재 판정에 쓰이는지 끝까지 추적하지 못했다.

## 3. 현행 분량 기준

- "기능당 최소 A4 10쪽"을 강제하는 가드·상수·정책 문서는 찾지 못했다. 검색: `git grep -n -I -E 'A4 ?(용지|기준|[0-9]+ ?(쪽|장|페이지|매))|A4 ?10|10 ?쪽|10페이지|최소 ?10 ?(쪽|장)' -- ':(exclude)public' ':(exclude)*.svg'`. 관련 일치는 3건뿐이다.
  - `worker/routes/life-book-ai.js:124` 주석 "총합 하한 15,000자 = A4 10장" (환산식의 유일한 출처)
  - `docs/prompts/2026-11-18-03-app-ux-polish.md:105` "긴 결과(A4 10페이지 분량)를 위한 장치"
  - `scripts/verify-saju-unlock-entitlement-regression.mjs:816` "종합 풀이(A4 20페이지)"
- 실제 분량 기준은 상품별 글자 수 하한 상수다(1절 표의 분량 열). 공통 품질 상수로 `worker/lib/paid-report-quality.js:2` `PAID_REPORT_MIN_BODY_CHARS = 20000` 이 있다.
- 원칙은 CLAUDE.md 코딩 원칙 17: 목표만 올리고 하한은 목표 하한의 약 80% 이하로 둔다.
- A4 10장 = 15,000자로 환산하면 현재 이 선을 넘는 것은 영냥이 광어 이상, 찻집 사주, 30,000원대 상담 대부분이고, 5,000원 상품과 영냥이 고등어(하한 5,500)·연어(하한 10,000)는 넘지 않는다(실측 상수 기준, 추정 환산).

## 4. 요약 수치

- 레지스트리 가격 키 177개, 그중 현재 신규 판매되는 LLM 상담 82개(어댑터 81키 + 시빌라). 브랜드별: 영냥이 28, 꿀꿀 운세 54.
- 생성 방식별: LLM 82 / 정적·계산 65(라이트 63 + 라이트 사주 묶음 + 대운) / 사람 검수 1(네오 이메일) / 미확인 2(마의 심층 관상, 아우라 사진관) / 판매 종료·미사용 27.
- LLM 상담의 웹 가격점과 상품 수: 5,000원 25 · 7,000원 1 · 10,000원 11 · 15,000원 8 · 20,000원 8(시빌라 포함) · 30,000원 22 · 50,000원 6 · 70,000원 1. 그 밖에 3,000원(라이트 15)·29,000원(라이트 사주)·1,000원(미사용 키)이 있다.
- 후속 질문: 레지스트리 등록 6계열(`worker/lib/followup-feature-registry.js`). 상품 수로는 영냥이 22(고등어 6종은 0회), 찻집 6, 연애 비책 1, 운명의 업 1, 팩폭 전략실 1, 질문 상담 3~5(추정) = 약 34~36개. 등록부 밖에 라우트만 있는 것이 4개 더 있다(초융합 3회, 신년운세, 숙요 궁합, 인생의 책 `/message`).
- 앱인토스 승인 SKU는 6개뿐이다: 4,950 / 9,900 / 14,850 / 19,800 / 29,700 / 9,999원.

## 5. 새 가격 5단계와의 겹침

새 5단계(5,900 / 9,900 / 14,900 / 19,900 / 29,900원)와 정확히 같은 단건 가격은 현재 0개다. 가장 가까운 현재 가격점은 5,000(25개) / 10,000(11개) / 15,000(8개) / 20,000(8개) / 30,000(22개)이고, 7,000원 1개와 50,000원 6개·70,000원 1개는 새 단계 밖에 남는다. 새 가격을 그대로 쓰면 네 군데가 걸린다. 첫째, 가격 정본이 코인 정수(100원 단위)라 표현은 되지만 59·99·149·199·299코인은 이용권 건당 상한(50·100·300)과 어긋난다. 5,900원은 작은 꿀단지 상한 5,000원을 넘어 지금 5,000원 상품이 받던 이용권 혜택이 사라지고, 9,900원은 월정석 최소 금액 10,000원 아래로 떨어진다. 둘째, Android 는 해당 코인가의 Play SKU 가 없어 `APP_SKU_NOT_VERIFIED` 로 막힌다(신규 SKU 5개 등록 필요, 기존 productId 재사용 금지). 셋째, 앱인토스는 공급가 × 1.1 규칙이라 5,900원 같은 값을 정확히 만들 수 없고 SKU 마다 콘솔 승인이 필요하다. 넷째, 14,900원은 작은 꿀단지 가격과 같아 단건과 이용권이 같은 값으로 나란히 놓인다. 분량 쪽은 반대 방향이다. 새 사양(9,900원 약 7,000자, 14,900원 약 12,000자, 19,900원 약 18,000자, 29,900원 26,000자 이상)은 같은 값대의 영냥이 현행 목표(7,500~8,500 / 13,200~15,400 / 23,000~27,500 / 49,500~57,000자)보다 짧다.

## 확인하지 못한 것

- 저장된 결과 샘플의 실제 글자 수·챕터 수(운영 DB·실호출 금지라 사양만 적었다).
- 영냥이 모둠·오마카세의 실제 챕터 수(코드 9·12 대 문서 35·45), `READING_V7_ENABLED` 운영 값.
- `relationship-boundary-test` 가격(코드 5,000 대 문서 10,000), `PASS_LIMITS` vvip 200 대 300 중 현재 적용 값.
- 마의 심층 관상·아우라 사진관의 결과 생성 방식, 흑월·네오 학업·진로의 웹 라우트와 마스터.
- 30,000원대 상담 다수의 후속 질문 횟수 상한(라우트 존재만 확인).
- 매니페스트 `masters` 가 빈 상품의 담당 마스터(화면 문구로는 확인하지 않았다).
- Android 앱에서 실제 노출되는 이용권 가격(`app-store-pricing.js` PASS_TIER_TABLE 의 현행 버전 행).
- 12-31 이후 유료로 복귀하는 61개 키가 화면에서 실제로 결제창을 여는지(코드 경로만 확인, 실행 안 함).

## 사용자 결정이 필요한 질문 후보

1. 새 5단계를 x,900원으로 둘지, 현재 코인 체계(5,000 / 10,000 / 15,000 / 20,000 / 30,000원)에 맞출지. x,900원이면 이용권 상한·월정석 최소 금액·Play SKU·토스 승인을 함께 바꿔야 한다.
2. 새 단계가 기존 상품을 대체하는지, 신규 컨셉 상담에만 적용하는지. 대체라면 7,000원·50,000원·70,000원 상품과 영냥이 생선 4단계의 처리.
3. 영냥이 현행 분량이 새 사양보다 길다. 새 사양에 맞춰 줄일지, 현행을 유지할지.
4. "A4 10쪽" 기준을 공식 기준으로 삼을지. 삼는다면 환산(15,000자)과 적용 범위(5,900·9,900원 단계 포함 여부).
5. 2027-01-01 유료 복귀하는 계산형 61개 중 어느 것을 LLM 상담으로 전환할지(이집트 신점·주역·룬·IFÁ·로열 티 등).
6. 앱인토스에 신규 상담을 올릴지. 올린다면 SKU 별 승인가를 따로 정해야 한다.
