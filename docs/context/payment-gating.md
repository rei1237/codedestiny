## 2026-12-28 승인: 단건 전용 예외 — 연이 한 질문 상담

- `fortune-chat-one-question-core|flow|deep`(3,000·5,000·10,000원)은 등록소 `paymentScope: "direct_only"` 상품이다. 이용권·월정석·꿀방울·Family·과거 무료 체험으로 열지 않는다. 관리자 열람은 기존 정책을 따른다.
- 화면은 `useCoinGate`에 `allowedPaymentModes: ["direct"]`를 넘겨 이용권 보유자에게도 카드 결제만 보인다. 가격은 카탈로그 응답에서만 읽는다.
- 주문은 연이 상담 API로만 만들고 결제 주문 번호를 상담 하나(`fc-<id>`)에 묶는다. 최종 생성 실패는 `worker/yeongnyangi/terminal-refund.js`가 전액 환불한다.
- 영냥이 `yeongnyangi-one-question-*` 세 키는 신규 판매만 닫았다. 키와 가격 행은 기존 구매의 재열람·환불이 읽으므로 지우지 않는다.

## 2026-11-18 승인(R2): iOS 앱 결제창 예외 — StoreKit 연결(Phase 6) 전까지

- iOS 앱(Capacitor `getPlatform()==='ios'`)에서는 결제창 렌더러 3종(셸 `_cdChooseServicePaymentMode`·독립 `_dpRenderStandalonePaymentChoice`·React `openReactPaymentChoiceModalInner`)이 결제창을 그리지 않는다. 서버 원화·"Google Play 결제" 배지·웹 결제 유도 문구를 iOS 에 보이지 않기 위해서다(사용자 승인 원문 "모두 승인하고 추천안으로 진행해줘", 2026-11-18, `docs/handoff/ios-phase2-2026-11-18.md`).
- 순서: 이용권 스냅샷 판정은 그대로 먼저 → 렌더러가 `scripts/app-payment-guard.js` `resolveIosPaymentChoice` 에 맡긴다 → 앱 무료(`freeInApp`)면 `free-grant`, 아니면 중립 문구(`native-billing.ts` 와 같은 문장) 뒤 취소. iOS 에서는 `/api/app-store/google/*` 를 부르지 않는다.
- 감수한 대가: iOS 에서는 결제창의 [이용권] 구조 카드와 월정석 선택이 Phase 6(StoreKit 가격 표시 결제창 복원)까지 빠진다. 웹·Android 경로는 바뀌지 않는다. 정합성은 `scripts/verify-app-store-billing-policy.mjs` [7] 이 막는다.

## 2026-11-13 재확인: 30일 이용권 표기 폐기

- 일반 꿀단지 이용권은 기간형 상품이 아니라 **이용권**이다. 사용자 화면·결제 상품명·설명에는 "30일 이용권"을 쓰지 않고, "기간 제한 없음 · 이용 한도 소진 시 종료 · 자동결제 아님"으로 안내한다.
- `cd_pass_*_30d_vN`, `durationDays`, `durationMonths`, `monthlyLimitCoin`처럼 이미 발급된 영수증·주문·앱 카탈로그와 연결된 레거시 식별자·호환 필드는 바꾸지 않는다. 이 값들은 상품 기간을 사용자에게 표시하는 근거가 아니다.
- 가격·건당 상한·총 이용 한도·결제 순서·기존 구매 및 환불 증빙은 유지한다. 월정석의 별도 30일 유효기간과 영냥이 전용 횟수권의 개별 정책도 일반 이용권과 섞지 않는다.

## 2026-11-11 승인: 계산형 운세 무료화와 유료 예외

11월 12일 추가분을 포함한 이 행사는 한국시간 2026년 12월 31일 23시 59분 59.999초까지 적용한다. 이후 신규 상담의 가격·상시 무료 예외·판매 종료 항목·기존 구매 권리는 [12월 21일 결제 정책](../../PAYMENT_POLICY.md)을 따른다.

- 이 절은 아래 나의 일 스타일 등 과거 유료 전환 기록보다 우선한다. 무료 정본은 `lib/payment/free-fortune-policy.mjs`의 정확한 62키이며, 기본 사주·자미두수·베다/나크샤트라·점성술·숙요점·재미 사주의 승인된 비LLM 기능에 적용한다. 알 수 없는 키를 가격이나 이름만 보고 무료 처리하지 않는다.
- 사용자 최종 확인: 라이트 사주와 사주 대운 풀이는 유료다. 상품 표시명은 **라이트 사주 풀이**, 기존 `saju_lifetime_bundle`/`unlock.saju_lifetime_bundle`/Play `cd_content_tier_19`, 29,000원, 두 풀이 영구 열람을 유지한다. 실제 LLM 생성은 별도 유료다.
- 기존 구매·결과·영수증·환불·복원과 로그인/프로필·결과 소유권을 유지한다. 무료 대상의 새 결제·차감만 막고 가짜 구매 권리나 유료 결과 저장을 만들지 않는다. 이미 구매한 결과는 원본 그대로 다시 열 수 있다.
- 기존 제휴 코드 등록·자격·기간·수량·본인 출생정보 하나에 대한 라이트/대운 혜택은 유지한다. 서비스 화면에서는 제휴 명칭을 숨기고 현재 계정의 실제 열람 가능 상태와 결제 가격만 정확히 안내한다.
- 세부 경로와 검증은 [Payment and Access](../PAYMENT_AND_ACCESS.md)와 이번 작업 인수인계 문서에 기록한다. 실결제·실 LLM·운영 DB 쓰기로 테스트하지 않는다.

## 2026-11-05 승인: 영냥이 전용 이용권을 꿀단지 하나로 통합

- 이 절은 아래 2026-09-30의 "일반 이용권은 영냥이 제외" 결정과 전용 이용권 판매 기록보다 우선한다.
- 규칙: 꿀단지 한도 안에서, 건당 상한 이하 상담이면 어느 사이트든 쓴다. 가격·한도 숫자는 바꾸지 않는다.
- 현재 판매 등급(`flower-20261104`)의 영냥이 범위: 작은 대상 아님(상한 5,000원), 중간 고등어까지(1만원), 큰 참치까지(3만원), 패밀리 모둠·오마카세까지(상한 없음). 화면의 "~까지" 표기는 `lib/payment/pass-fish-coverage.js`가 계산하며 하드코딩하지 않는다.
- 구버전 활성 이용권도 영냥이에 열리고, 구매 때의 정책 버전이 정한 건당 상한과 한도를 적용한다.
- 생선 24개 키는 `worker/lib/paid-feature-registry.js`에서 `direct_or_pass`이고 월정석 허용을 유지한다. 모둠·오마카세 `yeongnyangi-fusion-*`와 메인 초융합 상담은 `direct_or_family`를 유지한다.
- 차감 증빙은 Family면 `FAMILY`, 그 외 등급이면 `PASS`로 기록되며 `worker/yeongnyangi/repository.js`와 `worker/lib/pass-consumption.js`가 둘 다 읽는다. 🔴 롤백할 때 이 읽기 확대는 되돌리지 않는다. 그 사이 시작한 상담의 재개·복원에 필요하다.
- 상담 요청의 `accessMethod: 'FAMILY'`는 "이용권 차감"을 뜻하는 저장값으로 유지하고, 실제 등급은 `passTier`로 읽는다.
- `SERVICE_PACK_SALE_IDS`는 비어 있다. 카탈로그·지갑·소비·선물 수락·주문 재처리는 유지하므로 잔여 횟수·기한·환불·복원, 진행 중 주문, 미수령 선물은 그대로 처리한다. 보유분이 있으면 결제 화면 기본 선택은 기한이 있는 전용 이용권이 먼저다.
- 혜택은 자동 합산하지 않는다. 상담마다 결제 수단 하나만 차감한다.

## 2026-11-01 승인: 나의 일 스타일 리포트 유료 해금

- 대상은 사주 상담 화면 `openCareerStyleRoute`가 여는 `/saju/career-style/`만이다. 다른 진로·적성 상품은 변경하지 않는다.
- `saju-career-style`: 단건 결제 5,000원(내부 cost 50), 기존 꿀방울 카탈로그 산식 `ceil(원화 가격 / 1,000) × 6`에 따라 30개. 이용권은 기존 공통 조건을 적용하며 월정석 최소 상품 금액 10,000원 정책을 유지한다.
- 소개·예시는 공개, 개인 리포트 여덟 장은 서버에서 계정 소유 저장 프로필·출생정보 단위 영구 해금을 확인한 뒤 제공한다. 가격·권한·출생정보의 클라이언트 전달값은 근거가 아니다.
- 사용자 추가 결정: 과거 무료로 열람한 이용자도 전환 뒤 유료 해금이 필요하다. 무료 열람 이력만으로 새 권리를 지급하지 않는다. 정상 결제·꿀방울 권리는 보존한다.
- 기존 공통 단건 결제·꿀방울 트랜잭션 및 멱등 영수증을 재사용한다. 해금 뒤 결과 원문은 기존 보관함 저장소에 최초 한 번 기록하고, 재로그인·재열람은 추가 차감·LLM 호출 없이 원문을 반환한다.
- SNULIFE 코드·수량·기간·수령 권리, 다른 상품 가격과 이용권·월정석 정책은 변경하지 않는다. 개발 검증은 mock이며 실결제·운영 DB 쓰기·운영 승격은 포함하지 않는다.

## 2026-10-31 승인: 연이 첫걸음·첫 유료 상담 선물과 SNU 콘텐츠

- 가입 즉시 지급하던 500개/30일은 로그인한 저장 프로필로 무료 사주를 본 뒤 튜토리얼에서 수령한다. 기존 가입 lot 또는 가입 지급 장부가 있으면 중복 지급하지 않고 잔액·만료일을 보존한다.
- 정책 시작일 이후 첫 단건 유료 상담의 현금 결제와 결과 전달 증빙이 모두 확인되면 계정당 1회 500개/30일을 지급한다. 무료·선물·이용권·월정석만 사용한 상담은 제외한다. 저장 결과 열람과 보상 API 성공은 독립적이다.
- 정본은 js/core/activation-reward-policy.mjs, 지급은 기존 monthly-credit-store의 멱등 lot writer와 영구 activation_rewards 영수증을 사용한다. 미확정·오래된 부분 지급은 재지급하지 않고 확인 대상으로 남긴다.
- SNULIFE 제휴 코드는 학생 인증 없이 게시일부터 3개월·총 1,000계정·계정당 1회로 등록한다. 서버 환경 설정(SNULIFE_BENEFIT_CODE, SNULIFE_STARTS_AT, SNULIFE_ENDS_AT) 전에는 닫힌 상태다. 코드 등록 후 본인 출생정보 하나에 검토된 SNU_SAJU_FEATURES 10종만 해금한다. 모집 종료 후 기존 권리는 보존한다. 기존 학교 메일 인증 수령 내역도 보존한다. 유료 AI 상담과 미검토 키는 제외한다. 기존 구매 증빙·회수된 권리를 덮어쓰지 않는다.
- 할인 쿠폰은 구현하지 않는다. 가격·이용권·월정석 최소 상품 금액·환산·후기 승인 보상 정본은 유지한다. 운영 승격·실제 지급·실 LLM·실결제 검증은 별도 승인 대상이다.

> 2026-10-29 사용자 승인: 신규 영냥이 이용권 v6은 기존 가격(고등어 20,000원·연어 40,000원·광어 60,000원·참치 120,000원)을 유지하며 8회·90일입니다. 본인 구매는 결제 확인 시각, 선물은 수령 시각부터 정확히 90일입니다. v3/v4/v5 기존 주문·권리는 아래 10월 24일 무기한 정책을 유지합니다. v6 만료는 새 상담 차감에만 적용하며 이미 시작한 상담·완료 결과·재시도 증빙을 회수하지 않습니다. 꿀단지 정책과 선물 수령 기한은 그대로입니다. 운영 배포는 구현 검수 후 별도 승인합니다.

> 2026-10-24 사용자 승인: 영냥이 전용 횟수 이용권의 사용 기한을 없앱니다. 신규 v5 상품의 validityDays 및 지급/응답 expiresAt은 null입니다. 기존 v3/v4 주문 스냅샷과 저장된 만료일은 감사·결제 재개를 위해 보존하지만, 남은 횟수의 조회·차감에는 만료일을 적용하지 않습니다. 가격·횟수·지원 상담·환불 및 선물 수령 기한은 유지합니다. 아래 과거 기록의 30일 사용 기한보다 이 정책이 우선합니다. 운영 DB 일괄 수정은 필요하지 않습니다.

## 영냥이 현재 단건 가격: 모둠 50,000원 · 오마카세 70,000원 (2026-11-04 인상)

- 현재 값(정본 `worker/lib/paid-feature-registry.js`): 고등어 10,000 · 연어 15,000 · 광어 20,000 · 참치 30,000 · 모둠 3종 각 50,000 · 오마카세 70,000원. 승인 기록은 [PAYMENT_POLICY.md](../../PAYMENT_POLICY.md) 2026-11-04 항목이다. 이 절이 이 문서의 다른 영냥이 단건 가격(2026-10-05·10-11·11-01)보다 우선한다.
- 바로 전 이력(2026-11-01 승인, 11-04 인상으로 종료): 모둠 40,000원·오마카세 60,000원.

- 가격 정본은 `worker/lib/paid-feature-registry.js`이며 서버·상품 카탈로그·공개 안내가 같은 값을 읽는다. 기존 주문의 결제 스냅샷·구매 결과·환불 증빙은 다시 가격을 매기지 않는다. 이용권 조건과 월정석 환산율은 유지한다.
- (당시 기록) Android의 40,000원·60,000원 가격대는 Play Console 검증 전까지 `APP_SKU_NOT_VERIFIED`로 차단한다. 기존 50,000원·70,000원 SKU를 다른 가격으로 재사용하지 않는다. 검증은 mock으로 수행하며 실결제·운영 DB 쓰기·운영 승격은 포함하지 않는다.

## 2026-10-18 승인: 운세 프롬프트 꿀방울 1개 복원

사용자 결정에 따라 운세 프롬프트 1회 생성을 다시 꿀방울 1개로 열 수 있다(2026-10-12 원래 정책). 같은 날 숙요 작업의 "종합 프롬프트 신규 꿀방울 사용 차단"을 프롬프트에 한해 뒤집는다. 상세는 [PAYMENT_POLICY.md](../../PAYMENT_POLICY.md#운세-프롬프트-허브--꿀방울과-대체-결제).

- 허용: `spendPromptHubHoney`가 `isHoneyPromptHubSpend()` 전용 판정으로만 통과한다. `HONEY_UNLOCK_PRODUCTS`(홈 사용처 24상품)에는 넣지 않는다.
- 유지: 3,000원 단건 결제(`fortune-prompt-hub-generate`, cost 30), 같은 `requestId` 재시도 무차감·다른 입력 409, 꿀편지·타로 앨범·프로필 정령 차단.
- 실결제·운영 DB 검증은 포함하지 않으며 개발 검증은 mock 으로 한다.

## 2026-10-18 승인: 연이 운명 상담 꿀방울 30개

사용자 요청("꿀방울을 모아서 상담이 가능하도록")과 선택("30개", 이용권·5,000원 결제 유지)에 따라 연이 단독 운명 상담 1건을 꿀방울 30개로도 연다. 상세 규칙은 [PAYMENT_POLICY.md](../../PAYMENT_POLICY.md#연이-운명-상담--꿀방울-30개로-열기-2026-10-18).

- 비율: 30방울 = `fortune-chat-consultation` 1회 5,000원. 가격 등록소 값은 바꾸지 않는다.
- 순서: 기존 증빙(카드·코인·월정석·이용권·과거 무료 1회) 우선 → 열린 카드 결제가 없을 때만 꿀방울 차감. 차감과 요청 연결(`PER_USE`/`honey`)은 한 트랜잭션이고 카드 claim 충돌 시 롤백한다.
- 환불: 전달 전 최종 실패만 30방울 1회 복원(`refundTerminalFamilyQuota` → `refundChatHoney`).
- 범위: 연이 기본 상담 전용. 질문 티어·네오·공동 상담 제외. 실결제·운영 DB 검증은 이번 변경에 포함하지 않으며 개발 검증은 mock 으로 한다.

## 2026-11-26 승인: 사주 라이트 궁합 3,000원 (11-11 계산형 무료의 예외)

사용자 원문(2026-11-26): "사주 화면에 기본 궁합 정적으로 생성하는것 무료로 풀어놓았는데 이미 사주 화면에 llm 궁합이 있으므로 3천원으로 가격을 변경해주도록해주고 이건 라이트 궁합으로 명명해주고도록하고 현재 로직에 맞게 타고난 성향이나 성격 분석 등 여러가지를 볼 수 있도록해줘"

- 이 절은 아래 2026-11-20 "기본 사주 궁합 무료 전환"과 2026-11-11 계산형 무료화보다 우선하는 **명시적 예외**다. 다른 계산형 무료 키는 그대로 무료다.
- 새 키 `saju-compat-light`(표시명 **사주 라이트 궁합**), 회당 3,000원(cost 30), per_use. 정본은 `worker/lib/paid-feature-registry.js`. 옛 `compat-saju-compatibility`(5,000원, 판매 종료·재열람 유지)와는 별도 SKU다 — 옛 키를 되살리지 않는다.
- `lib/payment/free-fortune-policy.mjs` 무료 목록에 넣지 않는다(가드 `verify-paid-feature-billing-policy`가 막는다).
- 화면: 사주 탭 `runCompat`은 결제 없이 미리보기(등급 배지·점수·총평 첫 문장)와 「라이트 궁합에서 볼 수 있는 것」 잠금 카드만 그린다. 전체 정적 풀이는 `_seSajuCompatLightGate` → `_cdCoinGatePerUse`(featureKey `saju-compat-light`, 복귀 서술자 포함) 성공 콜백과 결제 복귀(`_seRunSajuCompatResume`)에서만 `lightPaid`로 연다. 고급 궁합(10,000원) 진입 CTA는 유지한다.
- 결제 수단: 이용권 → 단건(사용자 선택 뒤). 10,000원 미만이라 월정석 차감은 서버가 거절한다(402 `MONTHLY_NOT_ALLOWED`, `worker/routes/billing.js` 월정석 진입 차단). ~~셸 결제창 렌더러가 10,000원 미만 상품에도 월정석 카드를 그리던 결함~~은 **2026-11-26 해결**(사용자 원문: "월정석 버그도 수정해주고 ui/ux적으로도 다른 문제에 대해서 모두 권장 사항으로 수정해줘"): 셸·독립 폴백이 공유 코어 `isMonthlyChoiceExcluded`로 **서버 정책상 월정석 제외(정가 10,000원 미만)는 카드 숨김, 잔량 부족은 회색 유지**로 그리고, 402 `MONTHLY_NOT_ALLOWED`는 월정석을 숨긴 결제창을 한 번만 다시 연다. 가드: `verify:payment-choice-parity`(2-c)·`verify:paid-gate-ui`·`verify:billing-pass-policy`(서버 하한과 상수 일치).
- 라이트 운세 목록(`worker/lib/light-fortune-catalog.js`·`js/core/pass-verdict.js` 미러)에 넣었다. 결제 뒤 LLM·이미지 호출이 없는 계산형이라 형제 궁합 키(점성술·자미두수·숙요)와 같은 분류다. 그 결과 이용권 월 한도 차감에서 빠진다 — 정책상 한도에 넣어야 하면 `LIGHT_FORTUNE_AUDIT_EXCLUDED_KEYS`로 옮긴다.
- 보관함(/records/) 저장: 결제 성공 뒤 라이트 풀이를 저장한다(`js/saju-engine.js` `_seArchiveSajuCompatLight`). 실결제·실 LLM·운영 DB 쓰기 검증은 하지 않았고 개발 검증은 mock이다. 운영 승격은 별도 승인.

## 2026-11-20 승인: 기본 사주 궁합 무료 전환과 고급 궁합 10,000원

사용자 요청("기존 정적으로 생성하는 기능은 … 무료로 볼 수 있도록", "이 궁합 서비스는 고급 궁합 기능이 되어야", "가격도 만원으로")에 따라 사주 탭의 기본 궁합을 무료로 제공하고 유료 궁합을 고급 궁합으로 교체한다.

- 기본 궁합 무료 전환: 사주 탭 `runCompat`은 결제 없이 브라우저 정적 계산(궁합 분석·전생 인연)을 보여 준다. 결과 아래에 고급 궁합 진입 CTA를 둔다.
- 레거시 판매 종료: `compat-saju-compatibility`의 saleEnabled: false. 키와 가격(5,000원, cost 50)은 과거 주문·환불·재개 대조용으로 유지한다. 낡은 번들·직접 호출의 새 청구는 `assertFeatureEnabled`가 `PRODUCT_SALE_DISABLED`로 막는다.
- 재열람 유지: `/api/saju-compat-basic/generate`(기존 증빙 재개)·`/archive`·`/archive/:id`, 결제 대기 재개(`_seSajuCompatLegacyPending`·`_seRunSajuCompatResume`), 토스 네이티브 재열람, 서버 복구·환불 조회는 판매 상태를 보지 않으므로 그대로 동작한다. generate 라우트는 닫지 않는다(운명의 섬 410 선례와 다름).
- 고급 궁합: `saju-compat-premium` 회당 10,000원(cost 100), `worker/routes/saju-compat-premium.js`, App Router `/saju/compatibility/premium/`. 실패 시 무료 다시 시도 우선, 7일 경과 또는 고객 요청 시 환불.
- 알려진 제약(선례와 같음): 판매 종료 전에 만든 Google Play 의도의 verify·restore와 coin-gate 같은 requestId 재요청은 `PRODUCT_SALE_DISABLED`가 될 수 있다(금전 손실 없음, 별도 과제).
- 운영 승격과 실결제 검증은 별도이며, 개발 검증은 mock으로 한다.

## 2026-11-05 승인: 명리 타로 세 장 무료 전환

사용자 요청에 따라 명리 타로 세 장 풀이를 무료로 제공한다. 심층 풀이는 이미 LLM으로 판매 중인 찻집 상담(`fortune-tea-house-tarot-consultation`, 5,000원)으로 연결한다.

- 신규 판매: `tarot-myeongri-three-card`의 saleEnabled: false. 과거 주문·환불·재개를 위한 키와 가격(5,000원)은 유지한다.
- 꿀방울: 사용처 목록에서 제거해 새 차감을 막는다. `honey-per-use.js`의 입력 해시 분기는 과거 원장 재현을 위해 둔다.
- 무료 전달: 브라우저의 `js/core/tarot/master-reading.mjs`가 계산한다. 인증·서버 호출·LLM이 없다.
- 기존 구매자: 결제 후 자동 재개(`runMyeongriTarotResume`)와 예전 결과 화면을 유지한다. 결제 버튼은 다시 보이지 않는다.
- 찻집 상담의 가격과 결제 구조, 다른 타로 상품은 변경하지 않는다. `/today/`의 3,000원 게이트도 변경하지 않는다.
- 운영 승격과 실결제 검증은 별도이며, 개발 검증은 mock으로 한다.

## 2026-10-17 승인: 운명의 섬 무료 탐험 전환

사용자 요청에 따라 운명의 섬 12궁 정적 해석과 시기 탐색을 무료 제공한다. 새 AI 상담 생성은 종료한다.

- 신규 판매: ziwei-island-palace-consult, ziwei-island-deep-report의 saleEnabled: false. 과거 주문·환불·해금 조회를 위한 키와 가격은 유지한다.
- 무료 전달: /api/ziwei-island/blueprint가 입력 명반의 정적 12궁 해석과 대한·유년 자료를 제공한다. 인증·DB·LLM 없이 계산한다.
- 기존 상담: 소유자 확인과 환불 접근 회수를 유지한 GET 재열람만 제공한다. 새 생성 POST는 410이다. 미완료 저장 내용은 보존하며 자동 LLM 재생성 대상에서 제외한다. 미완료 구매의 운영 처리·환불은 이번 코드 변경에 포함하지 않는다.
- 기존 정적 리포트 해금과 재열람 API를 유지한다. 다른 자미두수 상품의 가격·결제 구조·LLM은 변경하지 않는다.
- 운영 승격과 실결제 검증은 별도이며, 개발 검증은 mock으로 한다.

## 2026-10-15 관계 성향·궁합 가격 정합성

사용자 최종 요청으로 `relationship-boundary-test` 서버 가격 회당 10,000원(cost 100)을 유지한다. 카드의 과거 5,000원 표시는 가격 정본에 맞춰 수정한다. 대상자 단독과 선택적 본인 정보를 더한 궁합 모드가 같은 상품·가격을 사용한다. 기존 주문 스냅샷·차감 증빙·완료 결과는 재가격 처리하지 않는다. 대시보드 금액은 `syncSajuReadingPrices`가 서버 레지스트리에서 생성한다. 운영 승격·실결제 검증은 포함하지 않는다.

# 결제 시스템 & 잠금 콘텐츠 — 상세 규칙

## 2026-10-14 승인: 월정석 최소 상품 금액 10,000원

- 꿀꿀 운세·영냥이 신규 구매 모두 서버 카탈로그의 할인 전 가격이 10,000원 이상일 때만 월정석 전액 사용·부분 할인을 허용한다. 기존 월정석 제외 상품은 계속 제외한다.
- 정본은 `paid-feature-registry.js`의 `MOONSTONE_MIN_PRODUCT_KRW`와 `getPaidFeaturePaymentPolicy`다. 표시 가격이나 클라이언트 전달 금액으로 우회하지 않는다.
- 기존 확정 결제·구매 결과 재열람·예약분 취소 복원을 보존한다. 가격·이용권·환산율·보상액·만료일은 변경하지 않는다. 운영 승격은 별도다.

### 2026-10-14 추가 정정: 신규 가입 월정석 500개

- 사용자 승인으로 신규 가입 지급량은 `js/core/signup-benefit-policy.mjs`의 500개로 정정한다. 일반 환산 기준 5,000원 상당이며, 할인 전 10,000원 이상 대상 서비스 할인에만 사용할 수 있다고 안내한다.
- 지급일부터 30일, 이용권 구매 제외, 상품별 기존 제외 조건은 유지한다. 이미 지급한 월정석과 구매 결과에 소급 변경하지 않는다. 이번 요청은 GitHub Actions 운영 승격을 포함한다.

## 2026-10-12 승인: 마스터 인연의 서 개인 30,000원 · 궁합 50,000원

사용자 결정("품질이 좋아 개인 3만원, 궁합 5만원으로 해도 문제없다"). 이 절이 아래 10-11 절과 이전 표기보다 우선한다.

- `master-love-codex` 100 → 300코인(30,000원), `master-love-codex-compat` 300 → 500코인(50,000원). 정본 `paid-feature-registry.js`, 폴백 사본 `src/features/master-love-codex/constants.ts`.
- 기존 주문의 가격 스냅샷과 지급된 `ContentEntitlement`는 그대로 둔다. 결제 진행 중 주문은 `hasPriceDrift` 경로로 새 가격을 다시 매긴다.
- 이용권: 두 SKU 모두 건당 상한(standard 50·premium 100·vvip 200코인)을 넘으므로 standard·premium·vvip 이용권으로는 커버되지 않고 단건 결제로 넘어간다(이전에는 개인판 100코인을 premium·vvip가 커버했다). 상담 포함 횟수 표(`PREMIUM_QUOTA_INCLUDED_USES_BY_TIER`)는 2026-08-24부터 비어 있어 상한 우회가 없다. family는 건당 상한이 없어 월 이용 한도 안에서 두 SKU를 계속 커버한다. 최저 커버 가격 `MIN_PASS_COVERABLE_COIN`은 변하지 않는다.
- Google Play: 개인판은 기존 `cd_content_tier_10`(30,000), 궁합판은 `cd_content_tier_17`(50,000)로 결제한다. 기존 SKU의 가격·상태는 바꾸지 않는다. `tier_17`이 Play Console에 활성화되기 전에는 앱의 궁합판 결제가 열리지 않는다.
- 운영 승격은 별도 승인 대상이다.

## 2026-10-11 프리미엄 가격 개편

이 절이 아래의 이전 가격 표기보다 우선한다. 정본은 `worker/lib/paid-feature-registry.js`이며 기존 주문의 가격 스냅샷과 이미 지급된 `ContentEntitlement`는 다시 가격을 매기거나 회수하지 않는다.

- 천원 운세는 `rpt_specialCharmCard`, `rpt_skillTreeCard`, `fun.quantumLotto.ritualReport` 3종과 프로필 카드 관리만 1,000원으로 유지한다. 지정 오라클류는 3,000원, 그 밖의 기존 1,000원 해금은 5,000원이다.
- 기존 3,000원 상품은 5,000원, 기존 5,000원 상품은 AI 상담·궁합 10,000원 또는 계산형 리포트 7,000원으로 나눈다. 대운·종합 사주풀이는 30,000원이다.
- 영냥이는 고등어 5,000원, 연어 10,000원, 광어 15,000원, 참치 30,000원, 모둠 50,000원, 오마카세 70,000원이다. 5회 팩은 각각 20,000원, 40,000원, 60,000원, 120,000원이다.
- 운명 찻집 5종은 10,000원, 네오 팩폭 작전실은 30,000원이다. 이용권 가격과 월정석 환산 규칙은 바꾸지 않는다.
- Google Play는 기존 SKU 가격을 바꾸지 않고 `cd_content_tier_15`~`18`만 새로 쓴다. 음악 트랙은 10코인이어도 앱에서 계속 무료이고, 천원 운세 3종과 프로필 카드 관리는 `tier_15`로 결제한다.
- 운영 승격과 실결제는 별도 승인 대상이다. 개발 검증은 mock과 가격·정책 가드만 사용한다.

## 2026-10-10 시행: 영구 해금은 "계정 + 생년월일" 단위

이 절이 아래의 프로필·계정 단위 해금 서술보다 우선한다.

- 🔴 **출생 기반 영구 해금의 신원은 `userId + birthKey + contentKey`다.** `birthKey`는 이 계정에 **저장된 프로필 카드**의 출생 정보(년·월·일·시·분·시간 모름·양력/음력/윤달·성별)의 sha256이다. 이름·출생지·profileId는 넣지 않는다. 서버만 계산한다(정본 `worker/lib/birth-key.js`, 신원 해석기 `worker/lib/birth-scoped-unlock-identity.js`). 요청 본문의 생년월일은 신원에 쓰지 않는다.
- 대상 키는 `paid-feature-registry.js`의 `BIRTH_SCOPED_UNLOCK_FEATURE_KEYS`(사주 전체 풀이·대운·궁합, `rpt_*`, 자미두수 5종, 숙요 연운·숙요 해금, 낙샤트라 2종, 베딕 기본, 점성 해금, 운명의 섬 심층, 동물 운명, 사주 수호신, 시빌, FPTI, 여행·건강 리포트)다. 음악·테토겐·꽃/올림포스 운세 카드·RPG·사주 일기·비밀의 집·점술 팩은 `ACCOUNT_SCOPED_UNLOCK_FEATURE_KEYS`로 계정 단위를 유지한다. 둘 중 어디에도 없거나 둘 다에 있는 해금 키는 `assertUnlockScopeClassification()`이 막는다(새 해금 키를 추가하면 반드시 분류할 것). 회당 결제 키는 이 정책과 무관하다.
- 같은 계정에서 생년월일·시각·성별이 같은 카드는 해금을 공유한다. 다른 계정은 같은 출생 정보라도 따로 산다. 카드의 생년월일을 고치면 다시 잠기고, 되돌리면 다시 열린다. 궁합은 본인 → 상대 순서의 두 birthKey 쌍이다(상대도 저장 프로필이어야 한다).
- **구매는 이 계정 소유의 저장 프로필로만 한다.** profileId가 없으면 `400 MISSING_PROFILE_ID`, 남의 프로필·삭제된 프로필·합성 id면 `403 INVALID_PROFILE`이며 둘 다 `requiresProfile:true`를 싣는다. 이 확인은 어떤 차감·결제창보다 먼저다(웹 coin-gate, 단건 결제, V2 결제, Google Play intent 공통). 클라이언트는 직접 입력(저장하지 않은) 생년월일에서 서버를 부르지 않고 "프로필을 저장한 뒤 구매해 주세요"를 보여 준다.
- 저장: `ContentEntitlement` 행을 `scope:"BIRTH"`, `profileId:"birth:<birthKey>"`로 쓰고 `birthKey`·`purchaseProfileId`(감사용)·궁합이면 `partnerBirthKey`·`purchasePartnerProfileId`를 남긴다. 기존 유니크 인덱스가 출생 정보 단위로 걸리고, 보조 유니크 인덱스 `{userId, birthKey, serviceKey, contentKey}`(BIRTH 한정)를 선언한다. 합성 profileId는 응답으로 내보내지 않는다.
- 🔴 **USER 스코프 행, `__user__`, `User.unlockedFeatures/paidFeatures` 배열은 출생 기반 키의 근거가 아니다.** 배열은 되돌리기용으로 계속 쓰지만 읽지 않고, 응답에서도 뺀다.
- 🔴 **예외 — 전환 이전 해금 유지(2026-10-11, 사용자 결정 "결제한 사람이 다시 잠기는 문제가 없도록"):** 출생 기반 키의 ACTIVE **레거시 행**은 계속 연다. 새 코드는 출생 기반 키에 USER·PROFILE 행을 쓰지 않으므로(`upsertContentUnlock`/`grantPermanentUnlock`가 BIRTH로 강제) 날짜가 아니라 scope 로만 레거시를 가린다.
  - `scope:"USER"` 또는 `profileId:"__user__"` 행: 운영과 같이 **계정의 모든 프로필**에서 열린다. 저장 카드가 없거나 직접 입력 중이어도 열린다. 프로필 없이 다시 열어도 `already_unlocked`로 재과금하지 않는다(`billing.js` `hasLegacyBirthScopedUnlock`; coin-gate 의 월정석·이용권 갈래는 결제 V2 `findLegacyBirthUnlock`이 차감 전에 같은 판정을 한다).
  - `scope:"PROFILE"` + 실제 profileId 행: **그 profileId 에서** 열린다. 그 카드의 생년월일을 고쳐도 열린다. 다른 카드·같은 생일의 다른 카드에서는 열리지 않는다.
  - 정본: `worker/lib/content-unlocks.js` 레거시 판정(`isLegacyAccountUnlockRow` 등). 스냅샷은 `legacyAccountUnlockedFeatureIds`·`legacyProfileUnlockedFeatureIds`를 함께 내보내고, 브라우저는 서버가 준 `legacyAccountUnlockedFeatureIds`만 `window.cdIsLegacyAccountUnlockKey`로 계정 키처럼 다룬다(로컬 원장은 여전히 근거 아님).
  - 남는 위험(허용, 사용자 결정): 레거시 PROFILE 행이 있는 카드는 생년월일을 바꿔 다른 사람 결과를 열 수 있다. 막지 않고 `handleUpdateProfile`이 `legacy_profile_unlock_birth_edit` 경고 로그·보안 로그를 남긴다. 2026-06 무렵 행은 `featureKey` 없이 `contentKey`만 있으니 조회·집계 때 `contentKey`에서 유도한다.
- 이용권: 새 birthKey면 차감하고, 같은 birthKey면 차감 없이 열린다(보유 확인이 한도 확인보다 먼저). 단건 결제 중복 판정도 `userId + birthKey + contentKey`이며, 주문 `pricingSnapshot.birthKey`로 지급해 결제 도중 생년월일을 고쳐도 지급 대상이 바뀌지 않는다.
- 브라우저: 출생 기반 키는 계정 단위 저장소(`cd_tile_locks`, `unlockedFeatures` 등)에 쓰지도 읽지도 않는다. 남는 캐시는 프로필 꼬리표가 붙은 두 가지뿐이다. access-store `cd_access_store_v4::<userId>::<profileId>` 스냅샷은 60초 동안 신선하고 `birthScopePolicy` 버전이 다르면 버린다. `cd_verified_unlock_grants_v1` 지급 기록은 72시간이며 출생 기반 키는 같은 profileId 기록만 믿는다. 둘 다 같은 profileId 에만 쓰이고 서버 응답이 덮어쓰며, 생년월일 수정(`birthChanged`) 때 비운다. 근거는 서버가 **현재 profileId**에 대해 돌려준 응답이며, 프로필 전환 때 해금 상태와 렌더 래치를 비우고 다시 조회한다. 신선 캐시로 이전 프로필에 돌아오면 access-store 가 `cd:unlocks-changed {source:"access-store-context"}`를 보내 관문을 다시 그린다. 잠금 문구는 "이 생년월일은 별도 구매가 필요합니다".
- 올림푸스 신탁 `/olympus` 직접 입력(2026-12-30 사용자 결정): 무료 기간에는 로그인 없이 열고, 끝나면 타일과 같은 `olympus-fc` 이용 확인을 거친다. 이 키는 계정 단위라 저장 프로필을 요구하지 않는다. 🔴 결제창 전에 `ensureLoaded({accountScope:true, force:true})`로 보유를 새로 읽고, 답을 못 받으면 결제창을 열지 않는다(이미 산 사람의 재결제 방지). 정해진 예시와 오늘의 신탁은 계속 무료다. 구현은 `app/olympus/manual-access.mjs`.
- 🔴 **유지 보장: 한 번 열린 출생 기반 해금은 새로고침·프로필 전환 뒤 복귀·새 기기·재로그인에서도 그대로 열린다.** 근거가 서버 BIRTH 행이라 기기 상태와 무관하다. 다시 잠기는 경우는 그 카드의 생년월일을 고쳤을 때(되돌리면 다시 열림)와 환불뿐이다. 단, 위 레거시 행으로 열린 키는 생년월일을 고쳐도 닫히지 않는다(카드 수정 안내 문구도 "잠길 수 있습니다"로 둔다).
- 저장된 결과(`/records/`) 재열람은 이 정책과 무관하게 무료다.
- 🔴 **기존 구매는 사라지지 않는다.** 이관: `scripts/migrations/20261010-birth-scope-unlocks.mjs`(기본 dry-run, `--apply`, `--create-index`, `--check`). 구매 프로필의 **현재** 출생 정보로 BIRTH 행을 복사 생성하고 원본은 고치지 않는다. 근거 조회는 정본 키·`_`/`-` 변형·`PAID_FEATURE_KEY_ALIASES` 별칭·`:접미사`(연도 키) 표기를 모두 찾는다. 환불은 짝지어진 차감만 근거에서 뺀다(차감 자체의 환불 표식 → 환불의 원 차감 id `refundForPointHistoryId`·`sourceTransactionId` 등 → 같은 `requestId` 순, 짝 없는 환불은 같은 키의 최근 차감 하나만 상쇄). 레거시 유지 대상(USER 행 전부, 카드가 살아 있는 PROFILE 행 중 출생 정보 불완전·궁합 행)은 claim 을 만들지 않고 `stats.grandfathered`로 세며 표시도 하지 않는다. 같은 주문·같은 계정 키가 레거시 행으로 이미 열려 있으면 이용 내역·배열 출처도 claim 하지 않는다(`claimsCoveredByLegacyRow`). 삭제된 프로필·카드가 지워진 궁합 행·계정 배열이나 이용 내역에만 남은 키는 `birthScopeExcludedAt` 표시와 함께 `BirthScopeLegacyClaim`(`birth_scope_legacy_claims`, 출처당 1건, 재실행 안전)으로 옮겨 **프로필 선택 지급**을 기다린다. 환불하지 않고, 처음 고른 생년월일 하나로만 연다. 이관 뒤 열림 표본 확인은 `npm run verify:birth-scope-migrated-user -- --db <이름>`(읽기 전용). 🔴 운영 승격 전에 운영 DB `--apply`가 먼저다.
- 소급 주문(출생 기반 전환 전 결제, 스냅샷 생년월일 없음): 저장 프로필이 살아 있으면 그 프로필의 **현재** 생년월일로 지급한다. 프로필이 없거나 지워졌으면 **환불하지 않고** 지급을 보류한다(`failureCode:"delivery_failed_manual_review"`; V2 크론은 `MISSING_PROFILE_ID`·`INVALID_PROFILE` 에서 재시도를 멈추고 같은 표식을 단다). 확정 응답은 `GRANT_PENDING` 에 `profileSelectionRequired:true` 를 싣고 "권한 정상 처리" 류 문구를 내지 않는다.
- 보류 해소는 사용자가 한다: 로그인 뒤 `GET /api/payments/birth-profile-pending` 이 있으면 "결제한 콘텐츠를 열 프로필을 골라 주세요" 카드가 뜨고, 고른 저장 프로필로 `POST /api/payments/birth-profile-pending/:id/claim` 이 BIRTH 행을 지급한다(정본 `worker/payments/birth-profile-claim.js`). 한 주문은 처음 고른 생년월일 하나로만 지급된다. 이관이 만든 `BirthScopeLegacyClaim`도 같은 목록·같은 카드에 `orderId:"legacy-<claimId>"`로 나오고, 같은 claim 경로가 `source:"BACKFILL"` 행으로 지급하며 원 주문·결제 id 를 `mergedOrderIds`에 남긴다(원 주문이 환불되면 함께 회수). 관리자 주문 목록의 "지급 보류 · 프로필 선택 대기" 필터(주문만), 집계는 `scripts/audit-birth-scope-pending-orders.mjs --db <이름>`(읽기 전용, `legacyClaims` 대기·지급·사유별 포함).

## 2026-10-09 가격·과금 유형 확정

이 절이 아래 과거 가격 기록보다 우선한다. 신규 결제 가격은 `worker/lib/paid-feature-registry.js`가 정본이며, 기존 구매로 기록된 영구 해금 권한은 유지한다.

- 종합 사주 풀이(`section_summary`): 5,000원, 영구 해금.
- 그 사람의 바람끼는?(`relationship-boundary-test`): 회당 5,000원.
- 퀀텀 명리 엔진(`rpt_quantumCard`): 10,000원, 영구 해금.
- 사주로 보는 여행지(`rpt_energyCoordCard`): 5,000원, 영구 해금.
- 퀀텀 로또 리포트(`fun.quantumLotto.ritualReport`): 회당 1,000원. 로또 번호 뽑기는 무료다.
- 인연의 장소(`destiny_meeting_place`): 회당 5,000원.
- 사주 동물 테스트(`animal-destiny-unlock`): 5,000원, 잠금 콘텐츠.
- LOVE CODE(`love-code`): 회당 5,000원. 과거 영구 해금 권한은 기존 계정에서 계속 인정한다.

천원 운세 허브의 재미 사주 콘텐츠는 여행지 리포트를 제외한 5종으로 유지한다. 퀀텀 로또 리포트는 번호 생성 무료/리포트 회당 결제를 분리해 표시한다. 이 가격 변경에는 실결제·운영 DB 쓰기·배포가 포함되지 않는다.

## 2026-10-08 승인: 상담 중심 구매와 5회권 판매

이 절이 아래 과거 판매 기록보다 우선한다. 상세 구현·검증은 [상담 구매 흐름 정리](../design/simple-packs.md)를 따른다.

- 영냥이는 질문 → 추천 범위 → 이번 상담 1회(기본) 또는 같은 범위 5회권으로 안내한다. 단건은 기존 공통 결제창에서 환불 동의와 결제 수단을 확인한다. 이용권·Family·월정석은 보유 혜택에서 사용자가 선택하며 사전 조회로 차감하지 않는다.
- 신규 10·20회권 판매는 종료한다. 서버 정본의 SERVICE_PACK_PLANS는 과거 상품 해석용으로 보존하고 SERVICE_PACK_SALE_IDS만 판매 가능 목록으로 쓴다. 새 주문은 409 PRODUCT_SALE_ENDED로 막되, 판매 종료 전에 생성된 유효한 동일 주문·스냅샷의 복구, 결제 확인·웹훅 지급·선물 수령은 보존한다. 새 주문 ID로 재생성하는 우회는 허용하지 않는다.
- 남기는 5회권은 현재 서버 등록소의 가격·30일·같은 등급 지원 상담 조건을 그대로 쓴다. 기존 10·20회권의 남은 횟수·만료일·범위·환불과 과거 결과 재열람 권리는 소급 변경하지 않는다.
- 월간 4등급 판매는 영냥이 구매 화면에서만 제외하며 꿀꿀 사주에서는 유지한다. 앱 판매 가능 여부·PG 경계도 유지하며 미지원 이용권을 웹 결제로 우회하지 않는다.
- 재미있는 사주 콘텐츠의 기존 1,000원 목록, 종합 사주 가격, 기타 기능 가격은 2026-10-09 가격·과금 유형 확정 절에서 일부 갱신했다.
- 운명의 꽃은 로그인 후 무료다. 서버 인증·네 체계 계산은 유지하며 신규 결제·월정석 청구는 FEATURE_NOW_FREE로 차단한다. 과거 상품 정의·주문·원장을 삭제하지 않는다. 실결제·유료 LLM·운영 DB 쓰기·운영 승격은 이번 승인에 포함하지 않는다.

## 2026-10-05 가격 정정: 원래 생선 비율 1:3:5:10

사용자가 고등어 3,000 · 연어 9,000 · 광어 15,000 · 참치 30,000원을 재확인했다. 모둠은 50,000원, 오마카세는 80,000원으로 별도 확정했다. 아래 0.302 환산표는 잘못된 기준이므로 이 절로 대체한다.

- 단건 가격 정본은 `worker/lib/paid-feature-registry.js`. 6체계 24종과 융합 4종 모두 동일한 정본을 사용한다.
- 생선 팩은 기존 5·10·20회, 20%·30%·40% 할인 유지. 고등어 12,000/21,000/36,000 · 연어 36,000/63,000/108,000 · 광어 60,000/105,000/180,000 · 참치 120,000/210,000/360,000원.
- 새 팩 정책 버전은 `yeongnyangi-pack-20261005-ratio-corrected`. 30일·자동갱신 없음·단건 PG 구매·같은 생선 전용을 유지하며 기존 구매의 `packSnapshot`과 남은 횟수는 수정하지 않는다.
- 월정석 1개=10원과 Family 권리·한도, 천원 콘텐츠 6종, 종료된 체험 이벤트는 그대로다.
- Play 등록이 확인되지 않은 9,000/15,000/50,000/80,000원 구간은 `APP_SKU_NOT_VERIFIED`로 닫는다. 기존 Play SKU 가격·ID를 변경하지 않는다.

## 2026-10-05 시행: 영냥이 정식가(고등어 3,000원)와 천원 사주 콘텐츠

2026-10-04 사용자 결정으로 10-02에 준비한 9,900원 체계(고등어 9,900·연어 17,900 …)는 폐기하고 그 표에 0.302를 곱해 100원 단위로 맞춘 값을 시행한다. 이 절이 아래 2026-10-02 체험가 절의 예정가 숫자와 2026-10-01 절의 팩 가격보다 우선한다.

- 영냥이 단건(`worker/lib/paid-feature-registry.js`): 고등어 3,000 · 연어 5,400 · 광어 7,200 · 참치 10,500 · 모둠(3종 각) 14,800 · 오마카세 30,000원. 코인=원÷100, 월정석 배수 1(1개=10원, 2026-10-03 절의 혼합 결제 그대로).
- 생선 팩(`worker/payments/service-pack-policy.js`, `yeongnyangi-pack-*-v3`, policy `yeongnyangi-pack-20261005`): 같은 생선 단건 합계에서 5·10·20회 20%·30%·40% 할인. 고등어 12,000/21,000/36,000 · 연어 21,600/37,800/64,800 · 광어 28,800/50,400/86,400 · 참치 42,000/73,500/126,000원. 30일·자동갱신 없음·웹 단건 PG 전용은 그대로다. 이미 팔린 팩은 `packSnapshot`으로 판정하고, `servicePackCoverage`는 `0 < 스냅샷 단가 ≤ 현재 단가`인 같은 생선 상담에 적용한다.
- 체험가 종료: `lib/brand/launch-offer.ts` `active:false`. 예정가 숫자는 실결제가와 같게 두었다.
- 천원 사주 콘텐츠 6종(cost 10, amountKRW 1,000, billingType `unlock` 영구 해금, LLM 없음): `rpt_specialCharmCard`·`rpt_skillTreeCard`·`rpt_energyCoordCard`·`rpt_villainCard`·`rpt_secretHouseEntryCard`·`fun.quantumLotto.ritualReport`. 표시는 `js/core/saju/reportDashboard.js`와 `js/saju-engine-tarot-sukuyo-quantum.js`가 하드코딩하므로 레지스트리와 함께 바꾼다. `/yeongnyangi/1000-won-fortune/`(URL·"천원 운세" 이름 유지)는 이 6종의 허브이며 빌드 가드가 6개 키의 amountKRW===1000을 요구한다.
- 이용권 하한: `MIN_PASS_COVERABLE_COIN`·`FAMILY_MIN_PASS_COVERABLE_COIN` 30→10(`worker/lib/profile-limits.js`, verify:pass-tier-policy가 레지스트리 최저가와 같기를 요구). 천원 콘텐츠를 되돌리면 이 값도 함께 되돌린다.
- 앱(Google Play): 30코인(tier ₩3,000)·300코인(₩30,000)은 기존 SKU로 판매. 54·72·105·148코인은 `APP_UNVERIFIED_CONTENT_COIN_PRICES`로 실패 폐쇄. 천원 콘텐츠 6종은 무료 구간(≤10코인)이어도 `isAppFreeFeature`가 무료 통과를 거부해 SKU 등록 전까지 `APP_SKU_NOT_VERIFIED`(503)로 닫힌다(사용자 결정 "앱에서도 천원이더라도 돈은 받도록"). 음악 10코인 무료 통과는 유지.

## 2026-10-03 승인: 10월 5일 영냥이 월정석 할인

기존 10월 5일 정식 가격 전환과 함께 영냥이의 월정석 배수를 5에서 1로 복원한다(1개=10원). 가입 보상 500개·지급분별 30일 만료는 그대로다. 사용자가 직접 선택한 수량을 상담 단건 결제에서 할인하고 남은 금액을 PG로 결제한다. Family·전액 월정석 선택은 유지하며 횟수권 구매에는 적용하지 않는다. 결제 미확정 상태에서 선택 수량을 바꾸거나 예약된 월정석을 재사용하지 않는다. 주문·차감·원장은 원자적으로 예약하고, PG 실패/전액 취소가 서버에서 확정되었을 때만 멱등 복원한다. 클라이언트가 창을 닫았다는 사실만으로는 복원하지 않는다. 혼합 결제는 웹 원화 상담에만 적용하며 PG 최소 잔여 금액을 지킨다. 가격 전환 전에는 이 할인을 활성화하지 않는다. 실결제·운영 DB·운영 승격은 개발 검증에 포함하지 않는다.

> 이 파일은 필요할 때만 읽는 참조 문서입니다. 항상 로드되는 규약 요약은 루트 [CLAUDE.md](../../CLAUDE.md)에 있습니다.

## 결제 시스템 & 잠금 콘텐츠 규칙

본 서비스는 3가지 재화(이용권/월정석/코인)와 2가지 과금 방식(회당 결제/영구 해금)으로 유료 기능을 관리한다. 상세 정책은 문서로 분리되어 있으니 신규 기능 추가 전 반드시 참고할 것:

- [docs/payment-policy-overview.md](../payment-policy-overview.md) — 재화 정의(이용권/월정석/코인), 코인 표시 규칙
- [docs/payment-policy-content-access.md](../payment-policy-content-access.md) — 잠금 콘텐츠 vs 회당 결제 vs 무료 판별 기준 및 현재 목록
- [docs/payment-policy-flow.md](../payment-policy-flow.md) — 게이팅 우선순위, 결제 플로우, 변경 이력

**핵심 요약**:
- **이용권**(기간 없음·자동갱신 없음, 한도 소진 시 종료 — 2026-10-11) → **월정석**(이벤트 지급, 구매 불가, 구독 아님) → **코인**(레거시 내부 단위) 순으로 게이팅
- 🔴 **이용권은 한도 소진으로만 끝난다**(2026-10-11, 아래 승인 절. 2026-09-04~10-10 에는 30일 만료와 소진 중 먼저 오는 쪽). `expiresAt` 은 활성화 + 100년 센티널(`PASS_OPEN_ENDED_MS`)이라 시간으로는 끝나지 않는다. 한도 사이클 키가 이용권 자신의 만료일이라 리셋되는 일이 없다 — 그래서 소진 시점에 `expiresAt` 을 `now` 로 당기고 등급을 free 로 내려 **즉시 종료**시킨다(정본 `worker/payments/passes.js` `terminatePassOnBudgetExhaustion`, 임계 `worker/lib/profile-limits.js` `MIN_PASS_COVERABLE_COIN`). 판정은 "잔여로 열 수 있는 유료 항목이 하나도 없을 때"이고, 소진 후 재구매는 새 이용권(새 한도)이다. 🔴 **새 "소진 플래그"를 만들어 곳곳에서 검사하지 말 것** — 활성 판정이 전부 `expiresAt` 을 보므로 만료일을 당기는 것만으로 하위 판정이 전부 뒤집힌다(원칙 6). 🔴 문구에 "다음 달에 다시 열림"·"기간 내 리셋"을 쓰지 않는다(`scripts/verify-pass-tier-policy.mjs` 가 12개 로케일 + 셸 + React 를 전수로 막는다).
- 🔒 **[필수·예외없음] 모든 유료 결제 게이팅 순서** (2026-08-01 개정 — 축이 "언제 검사하는가"에서 "이용권 보유자가 어떤 경로로도 돈을 내지 않는가"로 바뀌었다). 신규/수정 불문 모든 유료 기능은 아래를 그대로 따른다. 벗어나는 결제 구현은 금지이며, 발견 시 즉시 사용자에게 보고한다(작업 중 우연히 마주쳐도 그냥 지나치지 말 것):
  1. **진입 판정은 로컬 스냅샷만** — 구독 스냅샷(`cd_subscription_snapshot_v2`, 판정 정본 `js/core/pass-verdict.js`)이 커버를 확답하면 서버 왕복 없이 **즉시 무료 통과**(낙관 grant, 서버 기록은 백그라운드). 확답하지 못하면 **기다리지 말고 결제창**을 연다. 🔴 **진입 시 서버 이용권 선검사를 되살리지 말 것** — 그 왕복(구 셸 6초 예산+재시도 2회, React 15초 프로브)이 결제창 앞 지연의 본체였다.
  2. **결제창이 이용권 검사 지점** — 결제창 첫 카드는 **[이용권으로 구매]**(`data-mode="pass-store"`)이고, 누르면 그 자리에서 서버에 물어 커버되면 결제 없이 무료로 열고, 아니면 이용권 상점으로 인계한다(`/points?plan=…` → 상점 화면에서 해당 플랜 강조, 결제 확인 모달은 사용자가 연다 — cdco=1 자동 오픈은 2026-09-03 제거 → 결제 후 원래 화면 복귀). 결제창에는 **[이용권으로 구매] · 단건결제(KRW, PortOne) · 월정석 3옵션이 항상 함께** 보이고(예외: FLOW_V2 결제 시트 — 아래 2026-12-19 절), 단건/월정석은 동등 우선순위다(`equalPriorityMethods: ["DIRECT_KRW","MOONLIGHT_STONE"]`).
  3. **스냅샷 없는 이용권 보유자의 구제 지점은 2번(결제창 이용권 카드) 하나다** (2026-08-08 정정. FLOW_V2 결제 시트에서는 `[변경]` 목록의 서버 `이용권 확인` 항목이 같은 역할 — 아래 2026-12-19 절). 새 기기·시크릿창·저장소 삭제로 스냅샷이 없는 보유자는 진입에서 커버를 확답받지 못해 결제창을 보게 되는데, 거기서 **[이용권으로 구매]를 누르면 그 자리에서 서버가 판정**해 무료로 열어 준다. 🔴 **카드 주문 직전에 서버 이용권 재검사를 넣지 말 것** — `worker/routes/billing.js`의 호출자 없는 `grantPassFreeAccessBeforeCardIfAvailable`는 제거했고, `scripts/verify-billing-pass-policy.mjs`·`verify-paid-gate-ui-regression.mjs`가 checkout/confirm 경로에서 이 함수를 쓰면 **실패시킨다**("DIRECT_KRW prepare performs zero pass lookups"). 사용자가 단건을 명시적으로 고른 뒤의 왕복은 결제 임계경로를 늘리는 비용일 뿐이라 의도적으로 제거됐다. 죽은 함수를 되살리려면 그 verify 단언 4곳을 함께 뒤집어야 하며, 그건 정책 변경이므로 임의로 하지 말 것.
  4. **단건 결제(PortOne)는 사용자가 결제창에서 '단건'을 고른 이후에만** 실행(FLOW_V2 결제 시트에서는 결제수단 행과 환불 동의 한 줄이 보인 뒤 `{최종금액}원 결제하기` 를 누른 이후 — 아래 2026-12-19 절)(`_cdRunDirectKrwCheckout`/`_dpRunDirectKrwCheckout`에 도달). 🔴 2026-08-24부터 그 사이에 **결제수단 2단계**가 하나 더 있다 — 단건 카드를 누르면 같은 창에서 신용카드·간편결제 / 실시간 계좌이체 / 휴대폰 소액결제(**유일한 준비 중**) / 컬쳐랜드·도서문화·스마트문상 상품권 6종 + `[뒤로]` 로 바뀐다(계좌이체·상품권은 2026-08-29 개방). 정본은 `js/core/checkout-entry.js`의 `DIRECT_PAY_METHODS` 표 + `buildDirectPayMethodStepHtml` 하나이며, 세 렌더러는 그것을 호출만 한다. 🔴 **표의 키는 카드 id 이고 PortOne `payMethod` 는 항목 안에 있다** — 상품권 3종이 `GIFT_CERTIFICATE` 를 공유하고 `giftCertificateType` 이 필수라서다. 🔴 **2단계 노드에 `data-mode`를 붙이지 말 것**(선택 `data-pay-method`, 복귀 `data-pay-step="back"`) — `[data-mode]`는 "고르면 모달을 닫는" 노드라 붙이면 수단을 고르는 대신 창이 닫힌다. 🔴 **1단계 그리드를 innerHTML로 교체하거나 2단계 진입에서 카드를 잠그지 말 것** — `[뒤로]`로 돌아온 카드가 죽는다(둘 다 `verify:checkout-pass-card` ⑬이 실행으로 잡는다). 앱(Play Billing)에서는 2단계를 만들지 않는다. 반환 계약은 그대로 `'direct'`이고, 고른 값은 `resolveDirectPayFields()`를 거쳐 PortOne 요청의 `payMethod`(+ 상품권이면 `giftCertificate`)가 된다(서버 `getPortOnePublicConfig`의 `payMethod:"CARD"`는 폴백). 🔴 **2026-09-02 부터 `/points` 이용권 결제도 같은 표를 쓴다** — 결제 확인 모달의 옛 `[원화 결제]` 버튼 하나가 이 표를 map 한 타일 그리드로 바뀌었다(`app/points/PointsClient.tsx`). 다만 그 화면은 Tailwind 라 `buildDirectPayMethodStepHtml` 대신 마크업만 자기 어휘로 그리고 표는 접근자(`directPayMethodLabel`·`directPayMethodMeta`·`isDirectPayMethodEnabled`)로 읽는다 — `cd-direct-payment-*` CSS 를 `/points` 로 끌어오지 말 것(정본 CSS 배열의 4번째 소비자가 되면 parity 가드가 지키는 3렌더러 구도가 흐려진다). 고른 값은 결제창과 **같은 window 슬롯**(`setSelectedDirectPayMethod`, TTL 120초)으로 넘기고 `handleSubscribe` 진입에서 한 번만 푼다. 🔴 서버도 함께 열려 있어야 한다 — `worker/lib/entitlement-policy.js` 의 `PG_PAYMENT_METHODS` 가 표의 `orderMethod` 를 전부 `"pg"` 로 정규화하지 못하면 결제창은 뜨는데 prepare 가 `INVALID_PAYMENT_METHOD_FOR_PASS_PRODUCT` 로 죽는다(`verify:checkout-pass-card` ⑭ 가 표를 전수로 넣어 양끝을 대조하고, 월정석 계열이 그 목록에 새면 같은 블록이 실패시킨다). **앱 이용권 상점(Play Billing)은 여전히 별개다.** 상세: [payment-policy-flow.md](../payment-policy-flow.md).
  - **금지 패턴(=위반, 발견 시 보고 대상)**: ① 결제창에서 **[이용권으로 구매] 카드를 없애거나 단순 상점 링크로 되돌리기**(스냅샷 없는 보유자가 확인할 방법을 잃는다) ② 진입 경로에 서버 이용권 선검사 부활(`CD_PASS_FIRST_BUDGET_MS`·`CD_PASS_SLOW_NOTE` 부활 금지, `snapshotVerdictOnly` 제거 금지) ③ 카드 주문(checkout/confirm) 경로에 서버 이용권 조회 재삽입(`grantPassFreeAccessBeforeCardIfAvailable` 되살리기 포함 — verify 가드 4곳이 막는다) ④ 결제창에 단건 또는 월정석 한쪽만 노출(FLOW_V2 시트의 "혜택 한 줄 + [변경]"은 [변경]에서 세 옵션이 모두 보이므로 위반이 아니다 — 첫 화면만 줄인 것) ⑤ 서버 runtimeGate/paymentPayload에 `paymentMode:"DIRECT_KRW"` 하드코딩(월정석 옵션 소거 — 과거 ziwei-ai에서 제거된 결함) ⑥ 공유 게이트(`useCoinGate`/`_cdOpenPaidServiceGate`/정적 결제 모달) 우회하는 커스텀 체크아웃 ⑦ 🔴 **앱에서 `/points`로 프로그래매틱 이동**(앱 번들에 없고 `app-payment-guard`는 앵커 클릭만 가로챈다 → 빈 화면). 반드시 `window.__cdOpenChargeModal`(가드가 `/app/store/`로 고정)을 먼저 타며, 판정 정본은 `js/core/checkout-entry.js`의 `shouldUseAppStoreEntry()`(애매하면 앱 경로로 폴백).
  - 🔴 **FLOW_V2 결제 시트 — 네 번째 렌더러 변형 (2026-12-19 개정, 소유자 승인 원문: "권장안대로 STEP 5 진행해줘" — 설계 A·조건 3개)**. `app/consultations/[slug]/_flow-v2/` 의 결제 시트 하나에만 적용되는 예외이며, 위 2·3·4번과 금지 패턴 ④⑥, 아래 "결제수단 선택창 UI는 단일 규격" 절을 이 시트에 한해 다음처럼 읽는다. 다른 화면에 이 모양을 복제하는 것은 여전히 금지다(새 렌더러는 별도 승인). 시트를 띄우는 화면(소비처)은 승인된 곳만이다: 영냥이 `/checkout/`(`app/checkout/YeongnyangiCheckout.tsx`, FLOW_V2 켜짐 때만 — 2026-12-19 파일럿, 소유자 승인 원문 "영냥이 사주부터 권장안대로 진행해줘"; 이 화면에서는 아래 :257 영냥이 결제창의 세 선택지 표시도 이 절의 1번처럼 읽는다), 이후 꿀꿀 상품 상세는 상품별로 추가한다. 소비처 목록의 정본은 `scripts/lib/flow-v2-sheet.mjs` 의 `FLOW_V2_SHEET_CONSUMERS` 이고 아래 8번이 강제한다.
    1. **혜택 한 줄 + [변경]** — 첫 화면에는 자동 선택된 혜택 **한 줄**(이용권 · 단건 결제 · 월정석 중 하나)과 `[변경]` 만 보인다. `[변경]` 을 누르면 **[이용권으로 구매] · 단건 결제 · 월정석 세 옵션이 모두 함께** 보인다 — 어느 옵션도 목록에서 빼지 않는다. 서버 정책상 월정석 제외 상품의 숨김(`isMonthlyChoiceExcluded`)과 잔량 부족 회색, `passExcluded`·`direct_only` 범위는 기존 규칙 그대로다. 자동 선택은 표시 우선순위일 뿐(`resolveCheckoutRecommendation`) 결제 실행이 아니며, 단건/월정석 동등 우선순위(`equalPriorityMethods`)도 바꾸지 않는다.
    2. **서버 "이용권 확인" 항목 필수 (조건 ①)** — `[변경]` 목록에는 서버가 판정하는 **`이용권 확인`** 항목이 항상 있다. 누르면 그 자리에서 `paymentMode:"MEMBERSHIP_PASS"` 로 서버 판정을 받아 커버면 결제 없이 열고, 미커버면 이용권 상점 인계 또는 다른 옵션 선택으로 돌아간다. 로컬 스냅샷이 없는 이용권 보유자의 구제 지점은 이 시트에서는 이 항목이다 — 이 항목 없이 카드 결제로 밀리는 구성은 금지 패턴 ①과 같은 위반이다. 진입 시 서버 선검사 금지(금지 패턴 ②)와 카드 주문 경로 이용권 재조회 금지(③)는 그대로다.
    3. **단건 PG 는 시트의 명시적 결제 버튼에서만 (조건 ②)** — 결제수단 행(정본 `js/core/checkout-entry.js` `DIRECT_PAY_METHODS`, 최근 사용 수단만 새 localStorage 키로 기억)과 환불 동의 한 줄(기존 문구 `payment.directModal.legal.refundConsent`)이 **화면에 보인 뒤**, 사용자가 `{최종금액}원 결제하기` 를 눌렀을 때만 `setSelectedDirectPayMethod` → `setRefundConsentAgreed(true)` → `runPaidAccessGate({ paymentMode: "DIRECT_KRW" })` 순으로 실행한다. 자동 선택된 혜택이 단건이어도 시트를 연 것만으로 checkout POST·PortOne 을 부르지 않는다(checkout 사전발급 금지 유지). 이것이 이 시트에서 "사용자가 단건을 고른 이후"의 뜻이다.
    4. **공유 게이트 호출만 (조건 ③)** — 시트는 결제를 직접 구현하지 않고 `app/_lib/billing-client.ts` 의 `runPaidAccessGate` 를 **호출만** 한다(`paymentMode` 는 사용자가 확정한 `DIRECT_KRW` / `MEMBERSHIP_PASS` / `MOONLIGHT_STONE` 그대로). 그래서 금지 패턴 ⑥(공유 게이트 우회)에 해당하지 않는다. 시트 전용 PG 호출, `paymentMode` 하드코딩·자동 전환(⑤), 동결 파일 수정은 그대로 금지다.
    5. **앱 런타임** — 앱(Play Billing)에서는 Play 가격을 표시하고 결제수단 행을 숨긴다(앱은 2단계를 만들지 않는다는 기존 규칙과 같다). iOS 는 결제를 막는다. 앱에서 `/points` 프로그래매틱 이동 금지(⑦)도 그대로다.
    6. **범위 밖** — 미리보기 id, 이용권+카드 부분 결제, 금액 쿠폰, 서버 변경은 이 예외에 포함되지 않는다. 필요하면 별도 승인 절로 다룬다.
    7. **용어·가드** — 문구는 `이용권` · `월정석` · `단건 결제` 를 그대로 쓴다. 시트 파일이 생기면 `verify:payment-choice-parity`·`verify:checkout-pass-card`·`verify:paid-gate-ui` 가 `_flow-v2/**` 를 함께 검사하고(시트 파일이 사라지면 실패 — fail-closed), `_flow-v2/**`·`lib/catalog/**` 는 Paid Flow Gates 트리거와 `scripts/lib/change-risk.mjs` 결제 분류에 들어간다.
    8. **STEP 5b — 소비처 확장·팩·스냅샷 (2026-12-19, 소유자 승인 원문 "계속 진행해줘" · "남은 결정 사항은 권장안으로 진행해주면돼")**.
       (a) **소비처 허용 목록** — 시트를 import 하는 화면의 정본은 `scripts/lib/flow-v2-sheet.mjs` `FLOW_V2_SHEET_CONSUMERS` 하나다. 현재(배치 B 반영): 영냥이 `/checkout/`(`app/checkout/YeongnyangiCheckout.tsx`) + 꿀꿀 상품 페이지 9곳 — 흑월의 경고(`app/heukwol/HeukwolClient.tsx`, prepare 성공 뒤 시트), 신년운세(`app/new-year-ai-consultation/NewYearAiClient.tsx`, ensure-access 가 PAYMENT_REQUIRED·장애일 때만 — 이용권 커버면 기존대로 바로 연다), 운명 찻집 전 상담(`src/features/fortune-tea-house/FortuneTeaHousePage.tsx` `runFortuneTeaBillingGate`, 웹만), 연애 비책(`app/love-secret-ai/LoveSecretAiClient.tsx` `runLoveSecretPaymentGate`, 웹만), 연애 패턴(`src/features/master-love-codex/MasterLoveCodexPage.tsx`), 고급 궁합(`app/saju/compatibility/premium/SajuCompatPremiumClient.tsx`), 인생의 책(`app/life-book-ai/LifeBookAiClient.tsx`, 웹만 — 장애 시 대체 가격이 시트 가격), 융합운세(`app/fusion-fortune/FusionFortuneClient.tsx`, 웹만 — useCoinGate 대신 시트, 결과 코드 정규화·진행 중 표시·영수증 단축은 페이지가 같은 규칙으로), 작명(`app/naming-ai/NamingAiClient.tsx`, 앱은 native.start 그대로). 모두 FLOW_V2 켜짐 때만이며, 배치 B 8곳은 `PaymentSheet.tsx` 의 `usePaymentSheetGate()` 다리로 기존 게이트 호출 자리를 `openPaymentSheet(같은 게이트 인자)` 로 바꾼다 — 돌려받는 값은 `runPaidAccessGate` 결과 그대로라 기존 후속 처리를 재사용하고, 시트를 닫으면 마지막 실패(없으면 `PAYMENT_CANCELLED`)를 돌려준다. 열려 있던 이용권 확인 오버레이는 시트를 가리므로 닫는다. `verify:payment-choice-parity` 가 app/**·src/** 에서 목록 밖 import 와 목록의 죽은 항목(import 없음)을 둘 다 실패시키고(fail-closed), 목록의 파일이 Paid Flow Gates 트리거에 걸리는지도 본다. 목록에 올릴 때는 `.github/workflows/paid-flow-gates.yml` 트리거와 `scripts/lib/change-risk.mjs`(high·deepRequired)를 같은 변경에서 함께 올린다(배치 B 8곳은 기존 트리거가 이미 덮고, change-risk 는 파일 단위로 올렸다).
       (b) **조건 ③ 예외 — 영냥이 이용권 팩** — 팩(`pack:<entitlementId>`) 선택은 게이트를 부르지 않고 호출부가 주입한 기존 service-pack 경로(`quoteServicePack` → `consumeServicePack` → 결과 이동, `app/components/service-packs/service-pack-client.ts`)만 호출한다. 기존 영냥이 결제창의 팩 분기와 동등하며(자동 선택 우선순위도 `checkout-method-order.ts` `defaultCheckoutMethod` 와 같게 팩 → 이용권 → …), 새 API·시트 안 fetch·게이트를 우회하는 PG·결제 구현은 여전히 금지다. 꿀꿀 상품은 팩을 넘기지 않는다.
       (c) **꿀꿀 페이지는 진입 시 서버 이용권 조회 금지(금지 ②)** — 시트의 혜택 표시는 로컬 스냅샷 판정(`resolveSnapshotPassVerdict`·`readSubscriptionSnapshotForUser` 등 기존 함수)만 쓴다. 서버 판정은 `[변경]` 의 `이용권 확인` 항목과 `[결제하기]` 뒤 게이트에서만 한다. 월정석 잔량도 미리 조회하지 않는다 — 월정석 항목은 고를 수 있고 잔량·차감은 게이트(서버)가 판정한다(자동 선택·부분 할인 없음).
       (d) **게이트 인자** — 페이지는 기존 `runPaidAccessGate` 인자(요청 id·가격·재개·`requireRecordedPass`·`profileId`·`categoryKey` 등)를 그대로 넘기고, `paymentMode`·`allowedPaymentModes`·`moonstoneQuantity`·`disablePassFirst` 는 시트가 사용자 선택으로 정한다(`PaymentSheetGateArgs` 타입에서 제외, 실행 계획에서도 시트 값이 이긴다). 시트 문구는 catalog 사전(`catalog.sheet.*`, 저작 `i18n/authored/catalog-01.json`)에서 읽는다. 순수 상태 모듈(`payment-sheet-state.mjs`)은 혜택 줄·버튼·실패 문구를 키 + 치환값으로만 돌려주고(한국어 리터럴 없음), 금액은 `catalog.sheet.won` 으로 컴포넌트가 표시한다.
  - **예외**: 프로필 카드 추가·삭제(D유형, `passExcluded`) **모두** 이용권 결제 불가라 이용권 옵션 없이 곧바로 결제창(단건/월정석)을 연다 — 그래도 두 결제수단은 동등 노출. **family 포함 모든 등급**이 이용권 커버 대상이 아니며(서버 정본은 `isPassExcludedPricing` 하나 — featureKey별 예외 분기 금지), family 무료는 이용권 결제가 아니라 정책 계층(`profile-card-mutation-policy.js`)의 0원 바이패스로 처리된다. 계정당 첫 카드도 등급 무관 무조건 무료. 금액은 건당 1,000원 / 월정석 100(코인 10) — 2026-10-10 인하: 5,000원(코인 50 · 월정석 500) → 1,000원(코인 10 · 월정석 100). 해금이 출생정보(birth) 단위로 묶여 프로필을 수정·재생성해도 기존 구매를 우회할 수 없게 되었기 때문이다. 인하 전 결제 증빙(5,000원 주문·월정석 500)은 `LEGACY_PROFILE_CARD_COSTS`로 계속 인정한다. 앱에서는 무료 구간 가격이지만 `APP_PAID_LOW_PRICE_FEATURE_KEYS`로 무료 통과를 막아 ₩1,000 SKU 등록 전까지 `APP_SKU_NOT_VERIFIED`. 상세는 [content-access D유형](../payment-policy-content-access.md#d-프로필-카드-추가삭제-고정-관리-수수료).
  - **영냥이 제휴 결제(2026-09-30 승인 반영)**: 영냥이 유료 상품28개는 **Family 이용권·월정석·단건 결제**를 받는다. Standard·Premium·VVIP의 적용 범위는 늘리지 않는다. 등록소의 기존 `paymentScope:"direct_or_family"`는 유지하되 `membershipCreditAllowed:true`, `membershipCreditMultiplier:5`와 `getPaidFeaturePaymentPolicy`가 실제 허용 수단을 결정한다. 월정석 차감은 `calculatePaidFeatureMembershipCreditCost` 정본을 사용하며 1,000원 상담은500개, 다른 가격도 같은 비율이다. Family는 기존 공용 한도와 `(featureKey, requestId)`당1회 차감 조건을 유지한다. 결제창은 세 선택지를 함께 표시하고 월정석이 영냥이 세계에서1/5 가치라는 제휴 안내를 제공한다. 같은 상담의 현금·Family·월정석 결제는 공용 funding claim으로 중복 차감을 막고, 저장 결과 재열람은 다시 차감하지 않는다. 결과가 전혀 없는 확정 생성 실패의 월정석 복원은 요청·사용 증거·잔액·복원 영수증을 한 트랜잭션으로 처리한다. 저장 장·초안·활성 생성 lease가 있으면 자동 복원하지 않는다. `verify:billing-pass-policy`와 월정석 회귀 검사가 이 경계를 검증한다. 전용 횟수권 판매 조건은 별도이며 이 조항으로 활성화되지 않는다.
  - **검증**: 결제 관련 수정 시 `npm run verify:billing-pass-policy`·`verify:portone-single-payment`·`verify:paid-gate-ui`·`verify:payment-choice-parity`·`verify:checkout-pass-card`·`verify:paid-feature-billing-policy`·`verify:ai-prompt-billing-policy`를 먼저 실행. `verify:checkout-pass-card`는 문자열이 아니라 **jsdom에서 이용권 카드를 실제로 눌러** 두 갈래(커버→무료 통과 / 미커버→상점 인계)와 앱 분기를 확인한다. 뒤 두 개는 가격/과금유형 정본(`paid-feature-registry.js`)과 프론트 게이트·워커 라우트의 정합성을 보는 가드로, GitHub Actions "Paid Flow Gates"에서도 차단한다. 상세 규칙은 [flow 문서 결제창 노출 규칙](../payment-policy-flow.md) 참고.
  - 🔴 **결제수단 선택창 UI는 단일 규격이다** — 렌더러가 3종(정적 셸 `index.html` `_cdChooseServicePaymentMode` + 5미러 / React `app/_lib/billing-client.ts` `openReactPaymentChoiceModalInner` / 독립 정적 폴백 `js/destiny-profile.js` `_dpRenderStandalonePaymentChoice` + `public/js` 사본)이지만 **정본은 셸 인라인 하나**다. CSS 정본은 `_cdEnsureDirectPaymentStyles`의 규칙 배열이고 클래스 프리픽스는 `cd-direct-payment-*`로 고정. 세 곳 모두 "달빛 결제 방식 선택" 제목 + 달 헤더 + **[이용권으로 구매]/단건 결제/월정석 3옵션**(이용권 카드가 맨 위 + `추천` 배지, 클릭 시 그 자리에서 서버 이용권 검사)를 렌더해야 하며, `npm run verify:payment-choice-parity`가 CSS 텍스트 동일성·구조 마커·**3옵션 설명 문구 동일성**을 강제한다(예전에는 문구가 렌더러마다 달라도 통과했다). 🔴 **결제창은 열릴 때 월정석 잔량을 조회하지 않는다**(2026-08-12, 자동 조회·잔여바·`월정석 재조회` 버튼 제거). 그 `/api/billing/balance` 왕복(22초 예산·재시도 없음)이 간헐 503과 "잔량 확인 중" 고착의 원인이었고, 월정석을 고르면 서버 `coin-gate`가 같은 1왕복 안에서 확인+차감하므로 열 때의 표시용 조회는 순수 부가 비용이었다. 세 렌더러 모두 **열 때는 호출부가 넘긴 잔량만** 쓴다 — 402 부족 후 재노출 경로가 lot 정본 잔량을 실어 보내면 그때만 월정석 카드가 회색이 된다. 🔴 **예외: 서버 정책상 월정석 제외(정가 10,000원 미만 등)는 카드 숨김, 잔량 부족은 회색 유지**(2026-11-26, 정본 `checkout-entry` `isMonthlyChoiceExcluded` — 정가 모름도 숨김·fail-closed. 이용권·단건 카드는 그대로). 🔴 **단, 잔량 표시 자체는 온디맨드로 돌아왔다**(2026-08-13): 월정석 카드 **아래 형제**로 `[보유 월정석 확인]` 버튼(`.cd-direct-payment-balance-check` + `data-monthly-balance-check`, 결과 줄 `data-monthly-balance-text`)이 항상 있고, **눌렀을 때만** 조회한다. 첫 클릭은 기존 캐시(셸 15초 memo + access-state 60초 스냅샷 / React `fetchBillingBalance` recent)를 그대로 허용해 값이 신선하면 네트워크 0회로 끝나고, 두 번째부터만 `fresh`로 서버 캐시를 우회한다. 조회 실패는 문구로만 알리고 **월정석 카드의 활성 상태를 절대 건드리지 않는다**(미확정 ≠ 부족). 🔴 **`data-mode`를 붙이지 말 것** — 세 렌더러가 `[data-mode]`를 "고르면 모달을 닫는" 노드로 일괄 처리하므로 붙이면 확인 버튼이 결제창을 닫는다. 옛 자동 조회 잔여바 마커(`cd-direct-payment-moonbal-current`·`data-mode="monthly-refresh"`·`data-monthly-current`)는 **계속 금지**이며 되살아나면 parity 가드가 실패시킨다. `verify:paid-gate-ui`는 각 렌더러의 잔량 조회 호출이 **정확히 1곳**이고 그 위치가 확인 버튼 마크업보다 뒤(=핸들러 안)인지까지 본다. 진입·복귀·계측 배관은 `js/core/checkout-entry.js` 하나를 공유한다. 페이지 전용 결제창을 새로 만들지 말 것(유일한 승인 예외는 위 FLOW_V2 결제 시트 — 네 번째 변형이며 `runPaidAccessGate` 호출만 한다)(과거 `celestial-harmony.html`의 `.celestial-pay-*`는 이용권 상점 카드가 없어 제거됨 — 독립 정적 페이지는 `/js/destiny-profile.js`를 로드하면 정본 폴백이 자동 인계된다).
- **코인은 폐지된 개념** — 서버 내부 계산에만 남아있고, 사용자에게는 항상 통화(현재 KRW, `1코인=100원` 고정 — `worker/lib/billing-policy.js`, 프론트는 `lib/payment/coin-pricing.ts`)로 환산해 표시. 신규 UI 작성 시 `coinPrice`/`cost`를 그대로 렌더링하지 말 것
- 신규 유료 기능은 "재열람 가능한 고정 콘텐츠"인지 "매번 생성되는 개인화 결과"인지에 따라 잠금 콘텐츠(`unlock.*`, `forceDeduct: true`) 또는 회당 결제(`PER_USE_PAID_FEATURE_KEY_LIST`)로 등록 — 판별 기준은 [content-access 문서](../payment-policy-content-access.md) 참고

### 관련 핵심 파일 레퍼런스

| 파일 | 역할 |
|------|------|
| `worker/lib/paid-feature-registry.js` | 모든 유료 기능 가격/유형 정의 |
| `worker/lib/content-unlocks.js` | 콘텐츠 잠금 해제 관리 (`ContentEntitlement`, `getUnlockedContentSnapshot`) |
| `worker/lib/billing-policy.js` | 코인↔KRW 환산 상수/함수 (`KRW_PER_COIN = 100`) |
| `lib/payment/coin-pricing.ts` | 프론트용 코인→KRW 표시 유틸(`formatKrwFromCoins`) |
| `worker/lib/models.js` | DB 스키마 (`profileSubscription`, `MonthlyCreditLedger`, `pointHistorySchema`) |
| `worker/routes/fortune.js` | 사주/자미두수 접근 게이팅 (`accessSource` 분기) · `PERSISTENT_UNLOCK_KEY_SET` |
| `worker/lib/nakshatra-paid-access.js` | 회당결제 라우트의 서버측 결제 증빙 확인 (`verifyPerUsePayment`) |
| `worker/lib/moonstone-spend-proof.js` | 🔴 **월정석 차감 증빙 조회의 유일한 정본** (`findMoonstoneSpendEvidence`) — 새 사본을 만들지 말 것 |
| `app/hooks/useCoinGate.ts` | 프론트 단건 결제 훅 |

🔴 **월정석 증빙 쿼리를 라우트에 복제하지 말 것** (2026-08-16) — 월정석의 회계 정본은 `MonthlyCreditLedger` 하나이고 쓰는 곳도 `worker/payments/moonstone.js` 하나인데, **읽는 곳이 15곳에 각자 손으로 적힌 쿼리로** 흩어져 있었다. writer 가 바뀔 때마다 그중 몇 곳이 조용히 죽고, 죽은 자리에서 **월정석이 차감된 사용자가 402(미결제)** 를 받았다(초융합 ₩30,000 · 네오 팩폭 전략실, 두 번 재발). 이제 조회는 `worker/lib/moonstone-spend-proof.js` 하나이며, 정산 판정은 `settledAt` 단독이 아니라 **① `settledAt` ② 구 billing.js 행의 `afterBalance` ③ 미정산이면 `User.recentConsumeRequestIds`(차감의 정본 증거)** 3갈래다 — ③ 이 없으면 "차감은 끝났는데 정산 write 가 아직 안 내려앉은 창"에서 돈 낸 사용자가 402 를 맞는다(크론 sweep 은 5~10분 뒤). writer↔reader 왕복 계약은 `__tests__/worker/per-use-proof-roundtrip.test.js` 가 **소비 라우트 전수**로 고정한다.

🔴 **`PERSISTENT_UNLOCK_KEY_SET`은 영구 해금의 기록 주체가 아니다** — 위치도 `content-unlocks.js`가 아니라 `worker/routes/fortune.js`다. 해금을 실제로 기록하는 곳은 `User.unlockedFeatures`이고, coin-gate(`billing.js`)와 카드 단건결제(`payments.js` `recordUserPaidFeature`)가 `isUnlockPaidFeatureKey` 기준으로 함께 쓴다. 저 상수는 `/api/fortune/*` 응답의 `unlockedFeatures`/`unlockMap` 필터와 PointHistory 복구 경로 전용이라, **신규 잠금 기능을 추가할 때 여기 등록하지 않아도 결제·재열람은 정상 동작한다**(같은 계약의 `ziwei-island-deep-report`·`nakshatra-lord-report`·`nakshatra-dasha-map`이 모두 미등록 상태로 동작 중). 등록이 필요한 경우는 그 키를 `/api/fortune/*` 응답으로 내보내야 할 때뿐이다.

## 스테이징 1,000원 테스트 모드 (2026-09-06)

실결제 테스트가 불가능해 **PG 결제창 → 승인 → 서버 검증 → 웹훅 → 지급**의 실제 왕복이 한 번도 실행되지 않았다. 스테이징에서만 **청구가**를 1,000원(KG이니시스 최소 승인금액)으로 낮춰 그 왕복을 끝까지 돌려 보는 장치다. **상품 가격 정본(`paid-feature-registry.js` · `PASS_MONTHLY_WON`)은 그대로다** — 낮아지는 것은 주문 문서에 실리는 금액 하나뿐이다.

**켜지는 조건은 서버 env 두 개의 AND 하나뿐이다.**

```
청구가 = (APP_ENV === "staging" && PAYMENT_TEST_AMOUNT_KRW >= 1000)
       ? min(PAYMENT_TEST_AMOUNT_KRW, 정가)
       : 정가
```

- 🔴 **요청 본문·헤더·쿼리를 보지 않는다** — 클라이언트가 `staging=true` 류 값을 보내 프로덕션에서 소액 결제를 만들 수 없다. 이 성질을 깨는 수정(바디에서 플래그를 읽는 것)은 금지다.
- 🔴 두 조건 중 하나라도 없으면 **정가**다(fail-safe). 프로덕션 워커에는 `APP_ENV` 자체가 없고, 프로덕션 `worker/wrangler.toml` 로 `PAYMENT_TEST_AMOUNT_KRW` 가 새어 들어가는 것은 `verify:worker-config-parity` 의 `STAGING_ONLY_KEYS` 가 막는다(가드가 실제로 무는 것을 변이로 확인함).
- 판정 정본은 `worker/lib/portone.js` 의 `resolveTestChargeAmountKRW` · `resolveChargeAmountKRW` 두 함수뿐이고, 금액 계산은 순수 모듈 `worker/lib/billing-policy.js` 의 `applyTestChargeAmount` 가 한다. 🔴 `billing-policy.js` 에서 env 를 읽지 말 것 — `lib/payment/server-feature-pricing.ts` 가 이 모듈을 클라이언트 번들에 넣는다.

**적용되는 곳(PG 로 실제 돈이 나가는 경로만):** `POST /orders` · `POST /prepare`(셸·PointsClient 컷오버 어댑터) · `POST /subscription/prepare`. 셋 다 **상품/플랜 객체 단계**에서 덮어쓴다 — 주문 문서에 직접 쓰면 `hasPriceDrift`/`hasPassDrift` 가 재가격 신호로 읽어 다음 요청에서 정가로 되돌린다.

**적용되지 않는 곳(의도적):** 월정석·코인 게이트(KRW 청구가 아니라 원장이다) · `grantOrderEntitlement` 의 상품 조회(지급은 언제나 정가 상품 정보를 본다) · `enforcePassPurchasePolicy`(패밀리 등급의 상위상품 차단 같은 구매 정책은 상품 가치 기준이어야 한다) · Google Play 인앱결제(SKU 가격은 콘솔이 정하고 PortOne 을 타지 않는다).

**검증·웹훅·지급 코드는 한 줄도 고치지 않았다.** `verifyPgPayment` 는 클라이언트 값이 아니라 **주문 문서의 금액**과 대고, 지급은 `featureKey`/`subscriptionTier` 만 읽는다 — 1,000원을 내도 혜택·기간·권한이 정가 구매와 동일하다.

**프론트엔드는 무변경이다.** 화면 표시가는 정가로 남고(응답의 `pricing` 은 정가 상품에서 조립된다) PG 창에서만 1,000원이 청구된다. 스테이징에서 "결제창 10,000원 / PG창 1,000원"은 **의도된 차이**다.

계약 고정: `__tests__/worker/payments-v2.staging-test-amount.test.js`.

## 결제 안전 규칙 (2026-08-28 `AGENTS.md` 에서 이관)

- 결제 작업 전 [docs/PAYMENT_AND_ACCESS.md](../PAYMENT_AND_ACCESS.md) 와 결제 정책 3부작([overview](../payment-policy-overview.md) · [content-access](../payment-policy-content-access.md) · [flow](../payment-policy-flow.md))을 먼저 읽는다.
- **결제 정본 파일 6종** — 이 목록 밖에서 결제 판정 로직을 새로 만들지 않는다.

  | 파일 | 역할 |
  |---|---|
  | `worker/routes/billing.js` | coin-gate 경로 |
  | `worker/routes/payments.js` | 카드 단건 결제 경로 |
  | `worker/lib/paid-feature-registry.js` | 유료 기능 가격·유형 정의 |
  | `worker/lib/billing-policy.js` | 환산·정책 상수 |
  | `worker/lib/profile-limits.js` | 프로필 한도 |
  | `worker/lib/payment-refund.js` | 환불 경로 |

- 🔴 **결제 문구는 제품 용어 3종을 유지한다**: `이용권` · `월정석` · `단건 결제`. 사용자에게 보이는 새 문구에 **코인 중심 표현을 도입하지 않는다** — 코인은 레거시 내부 계산 단위다.
- 모든 유료 흐름은 등록소가 허용하는 접근 옵션(이용권 · 단건 결제 · 월정석)을 보존한다. 영냥이도 승인된 제휴 정책에 따라 세 옵션을 표시하며, 이용권 적용 범위는 2026-11-05 승인 절을 따른다.
- **클라이언트는 최종 과금 판정을 하드코딩하지 않는다.** 서버의 registry/policy 가 결정한다.
- 서버는 **명시적 `MEMBERSHIP_PASS` 커맨드에서만** 이용권 커버리지를 조회한다. `DIRECT_KRW` 와 `MONTHLY` 는 이용권 상태를 묻지 않는다 — 서버 권위의 가격·잔액·결제·엔타이틀먼트 검사는 그대로 적용된다.
- 결제는 됐는데 서비스가 전달되지 않았으면 엔타이틀먼트 복구 · 월정석 크레딧 복원 · 환불 경로를 검토한다.
- 🔴 프로덕션 대상 실제 취소·환불·정산은 **명시적 승인 없이 실행하지 않는다.**
- 결제 정책 · 가격 · 접근 순서 · 환불 동작 · 인증 · DB 스키마 · Worker 바인딩 · 배포 설정을 가볍게 바꾸지 않는다.

## 2026-09-08 렌더러 정본 경로 정정
결제 카드 CSS와 공통 마크업은 js/core/checkout-entry.js의 PAYMENT_CHOICE_CSS_RULES 및 buildPaymentChoiceCardsHtml이 정본이다. 위의 셸 인라인 CSS 정본 서술은 이전 위치이며 현재 위치로 해석한다. DOM 부착과 세 렌더러 우선순위는 별도 책임으로 유지한다. 가격·지급·진입 순서는 바꾸지 않았다.

## 영냥이 전용 횟수 이용권·선물 (2026-09-30 승인)

- 전용 세트는 일반 profileSubscription과 독립된 PurchaseEntitlement(type=service_pack)다. 해당 생선 등급의 6개 상담 체계에서 상담 한 건당 1회를 차감하며, 다른 생선·융합 상담은 포함하지 않는다. 가격·회수·기간 정본은 worker/payments/service-pack-policy.js의 SERVICE_PACK_PLANS 하나다. 현재는 **빈 판매목록**이며 판매 정책 확정 전 임의 값을 넣지 않는다.
- **이용권 구매는 단건 PG 결제만 가능하다.** SELF/GIFT prepare와 내부 주문 생성 모두 기존 normalizePurchasePaymentMethod의 pg 판정만 허용한다. 월정석·기존 이용권·가족 권리·잔액으로 새 이용권을 구매하지 않는다. 이는 구매 규칙이며, 기존 상담의 월정석 결제(영냥이 500개 = 1,000원 상담)와 Family 적용 권리는 유지한다. 선물 수락에는 새 결제나 잔액 차감을 요구하지 않는다.
- 기존 Gift/GiftGrant/선물 링크·선물함·수락 흐름을 재사용한다. 구매자에게 즉시 권리를 주지 않고 수락자에게 한 번 지급한다. 기존 수락기한 1년·본인 수락 허용은 유지하며, 이용기간은 수락 시 시작한다. CLAIMED 후 PG 취소는 기존 정책대로 수락자 권리를 자동 회수하지 않고 운영 검토로 남긴다. 구매자 주문과 Gift/GiftGrant/수락자 권리 연결 검증은 생략하지 않는다.
- 상담 소비·공유 결제 예약·증빙·PAID 연결과 결과 0건 실패 시 1회 복원은 각각 기존 트랜잭션 경계 안에서 처리한다. 조회·재개는 무차감이고, 복원은 현금 환급이나 만료 연장이 아니다.
- PENDING 주문에서 결제창을 닫거나 확인 응답이 유실됐다고 새 주문을 자동 생성하지 않는다. 같은 멱등키와 주문을 서버에서 재확인한다. 미승인·취소가 확정되지 않은 상태를 클라이언트만으로 결제 실패로 단정하지 않는다.
- 구현·검증·남은 판매 정책은 [전용 세트 인수인계](../handoff/yeongnyangi-service-packs-2026-09-30.md)를 따른다. 이 기술 구현 승인은 실제 PG·운영 DB·환불 실행·배포 승인이 아니다.

## 2026-10-11 승인: 이용권 기간 제거, 한도 소진으로만 중지, 프로필 상한 제거

프로필 카드 개수 상한이 없어져(e6e8b5d54) 이용권의 30일 기간도 둘 이유가 없어졌다. 사용자 결정(2026-10-11):

- 이용권에는 기간이 없다. 끝나는 조건은 한도(`monthlyLimitCoin`, 필드명은 레거시) 소진 하나다. 소진 판정·문턱(`isPassBudgetExhausted`, 레지스트리 최저가)은 그대로다.
- 구현은 별도 활성 플래그 대신 `expiresAt = 활성화 + 100년`(`worker/lib/profile-limits.js` `PASS_OPEN_ENDED_MS`·`computePassExpiry`)이다. 기존 `expiresAt > now` 활성 판정·사이클 키(=만료일 ISO)·소진 CAS 가 그대로 동작한다. 남은 기간 > 10년(`isOpenEndedPassExpiry`)이면 UI 는 날짜 대신 "기간 제한 없음 · 한도 소진 시 종료"를 보인다.
- 같은 등급 재구매 = 만료일·사이클 키 유지, 한도 누적·사용액 승계. 상위 등급 = 새 이용권 + 사용액 승계. 하위 등급 차단·소진 후 새 이용권은 그대로.
- 환불 회수는 기간 되감기 대신 그 주문의 한도를 뺀다(`buildPassRefundRevokeFields`). 남은 한도로 열 수 있는 게 없으면 종료 필드로 내린다.
- 기존 활성 이용권은 `scripts/migrations/20261011-pass-open-ended-expiry.mjs` 로 만료일을 해제한다(dry-run 기본, 운영 `--apply` 는 사용자 승인 후). 새 코드는 옛 만료일 문서도 그대로 활성으로 읽으므로 배포 → 마이그레이션 순서다.
- 프로필 개수 상한 없음: `profileLimit` 응답은 0(=무제한, `resolveProfileLimitForClient`).
- 앱 상품 ID `cd_pass_*_30d_vN` 은 바꿀 수 없으므로 유지한다(표시명만). 결제 금액·건당 한도·총 한도·결제 순서는 바뀌지 않는다.
- 표시 이름을 '꿀단지 크기'로 바꿨다(같은 날 승인): standard=작은 꿀단지 · premium=중간 꿀단지 · vvip=큰 꿀단지 · family=패밀리 꿀단지(12개 로케일 표는 `i18n/authored/passNames-01.json`·`lib/payment/pass-eligibility.ts` `PASS_TIER_LABELS`). 내부 등급 ID·앱 상품 ID·가격·한도는 그대로이고, 옛 이름(스탠다드·프리미엄·VVIP·Code Destiny Family)을 읽는 등급 인식 코드(`worker/` 전체, `js/core/pass-verdict.js` `normalizeTier`)는 하위 호환으로 남긴다.

## 2026-09-30 승인: 꽃돼지 v4 및 영냥이 전용 횟수권 판매

신규 웹 구매부터 flower-20260930 / *_1m_v4를 적용한다. Standard 9,900원 / 30일 한도 20,000원, Premium 29,900원 / 60,000원, VVIP 59,900원 / 120,000원, Family 149,000원 / 350,000원이다. 건당 적용 상한은 5,000원 / 10,000원 / 30,000원 / Family 기존 범위다. 기존 legacy·v2·v3의 구매 및 진행 중 주문은 원래 정책으로 판정하며, 기존 Family 500,000원 한도를 소급 축소하지 않는다. 활성 이용권에 다른 버전을 혼합하지 않는다. Play SKU 검증 전 앱 판매 제한은 유지한다.

영냥이 SERVICE_PACK_PLANS는 승인된 12개 상품을 판매한다. 가격은 각 생선 공통 14,900원 / 39,900원 / 79,900원이며 횟수는 고등어 19/50/100회, 연어 6/17/33회, 광어 4/10/20회, 참치 2/5/10회다. 해당 생선의 6개 상담 체계에만 1회씩 적용하고 다른 생선·융합 상담은 제외한다. 본인 지급 또는 선물 수락부터 30일이며 자동 갱신은 없다. 구매는 웹 단건 PG 전용이며 월정석·기존 이용권으로 구매하지 않는다.

상담의 월정석은 1,000원당 500개를 유지한다. Family 상담 권리와 중복 차감 방지·결과 없는 확정 실패의 기존 복원 규칙을 유지한다. API/DB 스키마는 변경하지 않으며 실제 PG·운영 DB 쓰기·운영 승격은 기술 구현 승인에 포함되지 않는다. 이 절이 과거 가격표 및 빈 판매목록 안내보다 우선한다.

## 2026-10-01 승인: 영냥이 전용 세트 회수·가격 교체

신규 구매부터 `yeongnyangi-pack-20261001` / `yeongnyangi-pack-*-v2`를 적용한다. 전 생선 공통 5·10·20회이며 같은 생선 단건 합계에서 10%·15%·20% 할인한다. 고등어 4,500 / 8,500 / 16,000원, 연어 13,500 / 25,500 / 48,000원, 광어 22,500 / 42,500 / 80,000원, 참치 45,000 / 85,000 / 160,000원이다. 가격은 SERVICE_PACK_PLANS에 승인값 그대로 적고 단가에서 계산하지 않는다(테스트가 할인 사다리와 단가표의 일치를 확인한다). 30일·자동갱신 없음·웹 단건 PG 전용·대상 상담 범위·월정석 1,000원당 500개는 2026-09-30 절과 같다. 이미 결제·지급된 -v1 주문과 권리, 미수락 선물은 저장된 packSnapshot으로 판정하며 소급 변경하지 않는다. 진행 중이던 -v1 미결제 주문은 판매목록과 스냅샷이 달라 "이어가기"가 막히고 주문 ID 재확인만 가능하다. 이 절이 2026-09-30 절의 영냥이 가격·회수보다 우선한다.

## 2026-10-02 영냥이 체험가 표기 (표시 전용)

'정식 오픈 예정가'의 표시 정본은 `lib/brand/launch-offer.ts`다. 단건 기준 고등어 9,900, 연어 17,900, 광어 23,900, 참치 34,900, 모둠 49,000, 오마카세 99,900원이다(같은 날 처음 정한 27,900·43,900·79,000·139,000·290,000원은 단계 간 격차가 너무 크다는 사용자 요청으로 낮췄다). 생선 팩은 팩가에 같은 생선의 단건 배율을 곱한 뒤 100원 단위로 반올림한다. 실결제가(`worker/lib/paid-feature-registry.js`, SERVICE_PACK_PLANS)와 결제창은 바꾸지 않는다. 예정가는 결제창에 띄우지 않는다. '정가'라는 표현은 금지한다. 선착순 1,000명이 차면 `active:false`로 수동 종료한다.

## 2026-10-02 승인: 운명의 섬 12궁 심층 상담 5,000원

`ziwei-island-palace-consult`(운명의 섬 12궁 심층 상담)를 10,000원(cost 100)에서 5,000원(cost 50)으로 내린다. 사용자 결정(2026-10-02)이다. 정본은 `worker/lib/paid-feature-registry.js` 한 줄이고, 섬 라우트·결제창·`/island-consult` 화면은 레지스트리만 읽는다. 결제 순서와 수단은 그대로다. 달빛 이용권이 있으면 먼저 쓰고, 그다음 월정석 500개(이전 1,000개), 그다음 단건 결제 5,000원 순이다. 건당 한도 50코인과 같아져 Standard 이용권도 이 상담을 덮게 된다(한도 비교가 ≤). 이는 가격으로 정해지는 일반 규칙의 결과이며, 같은 가격의 `relationship-boundary-test`와 같다. 앱 결제 SKU는 코인 기준이라 `cd_content_tier_06`에서 `cd_content_tier_02`로 바뀐다. 자미두수 전문가 상담(30,000원)과 섬 12궁 심층 리포트(3,000원)는 바꾸지 않는다. 이미 결제된 주문은 저장된 결제 금액으로 인정한다. 다만 변경 전에 만든 10,000원 미결제 주문을 이어서 결제하면 금액 대조에서 막힐 수 있다(2026-09 인하 때와 같은 조건). 같은 날 카드 단건으로 연 섬 상담이 품질 실패(`generation_failed`)로 끝나면 자동 환불하도록 `ziwei-ai.js`의 `refundCardPaymentOnFailure`를 이식한다.

## 2026-10-04 승인: 기본 사주 궁합 LLM 서비스화 + 5,000원

`compat-saju-compatibility`(꿀꿀 운세 기본 사주 궁합)를 3,000원(cost 30)에서 5,000원(cost 50)으로 올린다. 사용자 결정(2026-10-04)이며, 같은 결정으로 이 상품은 브라우저 계산 결과에서 LLM 서술 결과로 바뀐다. 정본은 `worker/lib/paid-feature-registry.js`의 한 줄이고 화면·검증기·`PAYMENT_POLICY.md`는 이 값을 따른다. 결제 순서와 수단은 그대로다. 달빛 이용권이 있으면 먼저 쓰고, 그다음 월정석 500개, 그다음 단건 결제 5,000원 순이며, 단건은 사용자가 선택한 뒤에만 결제한다. 선결제이고 환불·정산 규칙은 바꾸지 않는다. 앱 결제 SKU는 코인 기준이라 `cd_content_tier_01`에서 `cd_content_tier_02`로 바뀐다(`worker/lib/app-store-pricing.js`의 coinPrices 대조). 레거시 숙요점 궁합(3,000원)과 숙요점 궁합 전문가 상담(30,000원)은 바꾸지 않는다. 이미 결제된 주문은 저장된 결제 금액으로 인정한다. 변경 전에 만든 3,000원 미결제 주문을 이어서 결제하는 경우의 금액 대조는 검증하지 않았다.


## 2026-10-17 승인: 개인 사주 상담 찻집 통합

2026-10-18 사용자 지정: 찻집 연이 단독 사주는 `fortune-tea-house-saju-consultation` 10,000원(cost 100), 타로 3카드는 5,000원(cost 50), 5카드는 7,000원(cost 70). 공동 상담은 별도 `fortune-tea-house-saju-joint-consultation`으로 분리하고 기존 15,000원(cost 150)을 유지한다. 실제 표시·월정석·이용권 적용 여부·앱 SKU는 기존 가격 등록소와 한도 판정으로 계산한다. 숙요·사주 궁합·공용 운명 상담 키의 가격은 변경하지 않는다. 기존 공동 상담 결과와 서버에 저장된 복구 요청은 원래 상품 키·증빙을 보존한다.

기존 AI 사주·운명 상담의 개인 사주 신규 진입은 찻집으로 연결한다. 결제 완료·진행 중 상담과 저장 결과는 원래 경로·요청·가격 스냅샷으로 재개/재열람한다. 새 6그룹 상세 형식은 `saju-specialist-v1`이 있는 신규 개인 사주에만 적용한다. 실제 과금·운영 DB·LLM·배포 검증은 이 구현 승인에 포함하지 않는다.

### 2026-10-31 후속 승인: 검수 코드와 운영 검증

- 검수 캠페인은 정식 1,000계정 모집과 별도 ID·수량으로 최대 3계정, 계정당 1회, 발송일부터 최대 14일 등록한다. SNULIFE_REVIEW_CODE / SNULIFE_REVIEW_STARTS_AT / SNULIFE_REVIEW_ENDS_AT로 설정하며 정식 코드와 같은 값을 허용하지 않는다.
- 정식 모집은 확정된 게시일부터 3개월이며 게시일 확정 전에는 활성화하지 않는다. 기존 가입·구매·환불 권리는 보존하고 이미 수령한 계정은 다른 캠페인 수량을 추가 소비하지 않는다.
- 사용자 승인 범위: CI 성공 후 공식 운영 배포, 기존 전용 테스트 계정의 검수 등록·지정 콘텐츠 해금·재열람 검증, 통과 후 기존 스누라이프 스레드에 자료 1회 회신. 다른 사용자 계정·실결제·과금 LLM·유료 광고 계약은 포함하지 않는다.

## 2026-11-04 사주 영구 묶음

`saju_lifetime_bundle`(사주 전체 풀이 평생 소장)을 29,000원(cost 290)의 출생 기반 영구 해금 상품으로 등록한다. 앱 결제 SKU는 `cd_content_tier_19`이고, Play Console에 수동 등록하기 전까지 앱 결제는 503이다(`docs/pricing/PLAY_CONSOLE_TASKS.md`). 포함 키와 판매 종료 키의 정본은 `worker/lib/saju-bundle-policy.js` 한 곳이다. 이 단계(Task 1)는 상품과 정본만 만들고, 기존 키의 동작은 바꾸지 않는다. 읽기 별칭은 Task 2, 판매 종료와 이용권 제외는 Task 3, 화면은 Task 5에서 다룬다.

### 미확인 카드 호출 경로 점검

규칙: 생성 모델을 호출하는 카드는 회당으로 두고 포함 키에 넣지 않는다. 코드 확인일은 2026-11-04이다.

| 카드 | 키 | 계산·전달 위치 | 생성 모델 | 서버 전달 | 묶음 포함 |
| --- | --- | --- | --- | --- | --- |
| 시빌(시빌라 연간 대비 리포트) | `premium-sibyl-dominator` (unlock, 20,000원) | `worker/routes/sibyl.js`가 `sibyl-annual.js`로 계산하고 `sibyl-report-store.js`가 저장·재열람. 모델 호출 코드 없음 | 아니오 | 예(서버가 해금 확인 후 배달) | 아니오. 이미 단독 영구 해금으로 팔리는 상품이고 Interfaces 목록에 없다. 묶음에 넣을지는 사용자 결정 |
| 궁합 무료/유료 경계 | `compat-saju-compatibility` (회당 5,000원, cost 50 — 2026-11-20 코드 확인, 2026-11-20 신규 판매 종료·재열람 유지) | 2026-10-04 승인으로 LLM 서술 결과. 2026-11-20 기본 궁합은 무료 정적 결과로 전환. 2026-11-20부터 고급 궁합은 별도 키 `saju-compat-premium`(회당 10,000원, `worker/routes/saju-compat-premium.js`)이다 | 예 | 예 | 아니오(회당) |
| 이집트 | `egyptOracle` (회당 3,000원), `egyptian_oracle_ai_prompt` (회당 5,000원) | `js/oracle-kcg.js`의 `showKemetSpread`, 질문은 프롬프트 생성 | 해당 없음(출생 기반 아님) | 아니오(브라우저) | 아니오(회당, 출생 기반 영구 해금이 아님) |
| 오늘의 운세 상세 | `daily-fortune-reading` (회당 3,000원) | `app/today/TodayHubClient.tsx`가 `/api/fortune/today-hub` 호출. 일자마다 바뀌는 결과 | 아니오(엔진 계산) | 예 | 아니오(날마다 바뀌는 회당 상품) |
| 인연의 장소 | `destiny_meeting_place` (회당 7,000원) | `DestinyMeetingPlacePage.tsx`가 브라우저 엔진 `generateDestinyMeetingPlaceResult`로 계산 | 아니오 | 아니오(브라우저) | 아니오. 비모델이지만 회당 상품이다. 묶음 포함은 사용자 결정 |
| 로또 카드 | `rpt_lottoCard`는 레지스트리 키 없음. 결제 키는 `fun.quantumLotto.ritualReport` (회당 1,000원) | `reportDashboard.js`의 `renderLottoNumbers`(브라우저) | 아니오 | 아니오(브라우저) | 포함 키는 아니다. 판매 종료 키 목록에는 들어가며, 화면 판정(Task 5)이 개별 권리 또는 묶음을 본다 |

점검 결과 Interfaces 목록(포함 키 12개, 판매 종료 키 18개)은 바꾸지 않았다.

주의: `DestinyMeetingPlacePage.tsx`의 정본 주석은 "50코인 / 5,000원"이지만 레지스트리는 70코인 / 7,000원이다. 주석이 낡았을 뿐이며 이번 단계에서 고치지 않았다.

### 이 단계에서 건드리지 않은 것

- 꿀 카탈로그(`honey-unlock-catalog.js`, `i18n/authored/honeyUI-02.json`): 꿀로 묶음을 살 수 있게 할지는 상품 결정이다.
- `payment-p0-inventory.json`: 묶음은 PIG 테이블에 있어 `listProducts()`에 나오지 않고, 인벤토리 검증은 featureKey 집합만 비교하므로 변경 없이 통과한다.
- `service-registry.js`, `serviceFeatureRegistry.ts`, `fortune.js`, `billing-feature-registry.js`: 화면과 읽기 경로 작업(Task 2, 5)에서 다룬다.

### 개별 신규 판매 종료 (Task 3, 2026-11-04)

묶음 포함 키 12개와 판매 종료 키 18개(`isSajuBundleSaleClosed`)는 **신규 개별 구매**만 닫는다. 묶음(`saju_lifetime_bundle`)과 가격행(`LEGACY_UNLOCK_PRODUCTS_65DE451` 포함)은 그대로이고, 기존 구매·확정·환불·정산·과거 구매 증빙 비교는 이 판정을 타지 않는다.

- 응답 계약: HTTP 409, 코드 `PRODUCT_SALE_ENDED`, 본문에 `featureKey`와 `bundleFeatureKey: "saju_lifetime_bundle"`. 화면(Task 5)이 이 필드로 묶음 안내를 연다. V2 결제 컨텍스트는 meta를 응답에 싣지 않으므로 이 코드에 한해 두 키만 `worker/payments/index.js`의 오류 응답에 허용한다.
- 순서: **보유(묶음 별칭 포함) 확인 → 판매 종료 409 → 차감·주문 생성**. 산 것은 `already_unlocked`로 계속 열린다. `LEGACY_COIN_BLOCKED`보다도 앞이다.
- 이용권·월정석 제외: `isDirectOnlyPaidFeatureKey`(`paid-feature-registry.js`)가 묶음과 판매 종료 키에 true를 주어 `directOnly`·`monthlyExcluded`·`allowedPaymentMethods ["DIRECT_KRW"]`, 카탈로그 `passExcluded`, 이용권 커버 목록(`pass-cost-catalog`)에서 한 번에 빠진다. `SAJU_BUNDLE_ONLY` 분기는 건드리지 않았다.
- 꿀방울: 판매 종료 키 6개(`saju-career-style`, `section_summary`, `section_daewun`, `rpt_specialCharmCard`, `rpt_skillTreeCard`, `rpt_villainCard`)가 `HONEY_UNLOCK_PRODUCTS`에서 빠진다. 이미 꿀방울로 산 계정의 재요청은 `unlockHoneyContent`가 보유 확인으로 열고, 비보유는 차감 전에 409다. 꿀방울로 묶음을 사는 경로는 만들지 않았다.
- 앱: Play 결제 의도(`/google/intent`)·`/products`·`/free-grant`가 판매 종료 키에 409를 준다. 묶음 SKU `cd_content_tier_19`는 막지 않는다. 이미 만든 의도의 `/google/verify`·`/restore`·RTDN은 닫지 않는다.
- 확정 경로: `findOwnedEntitlement`가 묶음 별칭을 읽도록 맞췄다. 지급(`grantEntitlement`)은 별칭을 보지 않아, 닫히기 전에 만든 포함 키 주문이 확정되면 개별 권리 행이 그대로 남는다.
- 주의: `createOrder`가 닫힌 키를 막으므로, 같은 멱등키로 닫히기 전에 만든 **미결제** 주문을 다시 열려는 재시도도 409다. 결제된 주문의 확정·환불은 `createOrder`를 쓰지 않아 영향이 없다.
- 화면 문구(홈의 "5,000원 또는 꿀방울 30개" 등)와 `sync:public`은 Task 5가 다룬다. `scripts/lib/sync-saju-reading-prices.mjs`는 꿀방울 가격을 읽지 않고 현금가만 쓰도록 바꿨다.

### main 통합 뒤 달라진 점 (Task 7, 2026-11-04)

- 꿀방울: main이 `tarot-myeongri-three-card`를 꿀 카탈로그에서 빼 사용처가 24상품이 되었고, 여기서 판매 종료 키 6개가 더 빠져 통합 뒤 카탈로그는 18개다. 꿀방울로 묶음을 사는 경로는 여전히 없다.
- 승인 판정: 묶음 서버 원국 풀이(`worker/lib/saju-section/paid-natal-reading.src.js`)는 main의 승인 판정을 따른다. `report.js`가 화면과 같은 값(`shown?.power`, `shown?.gyeokguk`)을 넘기고, 용신은 "보완 후보", 기신은 "주의 오행"으로 표기한다. 판정 스위치(`sajuAuthorityOn(env)`)가 꺼지면 main 브라우저 출력과, 켜지면 main 승인 출력과 같아야 한다.
- 결제 고정 기준(`config/payment-freeze.json`): main 통합으로 `index.html`의 `_cdChooseServicePaymentMode`, `_cdRunDirectKrwCheckout`, `_cdOpenPaidServiceGate` 구간과 `billing.js`(6513줄), `payments.js`(3817줄) 값을 `--update`로 갱신했다. 고정 구간의 변경은 main에서 온 것이 아니라 묶음 브랜치에서 온 결제 흐름 변경이다. main(`869bdba4e`) 대비 차이는 다음과 같다.
  - `_cdRunDirectKrwCheckout`(496→500줄): 판매 종료 처리 한 줄(`_cdHandleSajuSaleEndedBilling`, 서버 409 `PRODUCT_SALE_ENDED`면 `checkoutError.saleEnded`로 묶음 안내)과, 주문 없는 `alreadyUnlocked` 응답을 해금으로 받는 한 줄(`_cdIsSajuBundleOwnedCheckout`). 후자는 `forceDirectPayment`보다 우선한다.
  - `_cdChooseServicePaymentMode`, `_cdOpenPaidServiceGate`: `_cdAlertBirthScopeProfileRequired`에 상품 키를 넘긴다(각 1줄, 줄 수 변화 없음).
  - `worker/routes/billing.js` +21/-2: 판매 종료 키의 409(`MISSING_PROFILE`과 청구보다 먼저), 이용권·월 구독 분기에서 판매 종료 키 제외. `worker/routes/payments.js` +13: `handleSinglePaymentStart`의 판매 종료 409(PortOne 설정 확인보다 먼저). `worker/payments/index.js` +82는 고정 대상 파일이 아니지만 같은 판매 종료 진입 차단(`guardSaleClosedEntry`)과 보유자 응답(`alreadyOwnedSaleClosedBody`)을 담는다.
  - `alreadyUnlocked` 범위: `payments.js:2020`과 `billing.js:3866`은 어떤 상품이든 `alreadyUnlocked: true`를 돌려줄 수 있어, 조건 없는 처음 형태(`f7a7ae474`)는 사주 밖 상품의 `forceDirectPayment`까지 건너뛰었다. 묶음과 판매 종료 키로만 좁혔고 `__tests__/ui/tile-unlock-balance-separation.static.test.js`가 지킨다. 다른 상품은 main과 같이 주문 실패로 처리된다.
  - 매니페스트는 묶음 커밋마다 갱신되지 않고 통합 커밋(`4656f22c1`)과 그 뒤 수정 커밋에서만 갱신됐다.

- 이용권 소진 임계(최종 수정 단계, 사용자 확인 필요): `MIN_PASS_COVERABLE_COIN`·`FAMILY_MIN_PASS_COVERABLE_COIN` 10→30(`worker/lib/profile-limits.js`). 묶음이 1,000원 항목을 이용권 대상에서 빼면서 대상 최저가가 30코인이 되어 `verify:pass-tier-policy`가 실패했다. 잔여 10~29코인 이용권은 열 수 있는 항목이 없으므로 이제 소진으로 끝난다.
- 브라우저 묶음 별칭(최종 리뷰 I1, `fcb4f4d01`): `TILE_LOCK_ALIAS_MAP`은 묶음 키를 쓰지 않는다. 포함 키만 산 사람이 메모리에서 묶음 보유자가 되던 쓰기 확장을 막고, 묶음으로 포함 키를 여는 읽기는 `TILE_LOCK_BUNDLE_READ_KEYS`와 `resolveTileLockReadKeys`로만 한다. 이 수정은 고정 구간과 줄 수 상한을 바꾸지 않았다.

### 균일가 통합 때 지킬 것

이 통합 시점의 main에는 균일가(`worker/lib/light-fortune-catalog.js`)가 없어 교집합을 확인하지 못했다. 균일가를 이 묶음과 합치는 사람은 다음을 먼저 확인한다.

- `light-fortune-catalog`의 키와 `SAJU_BUNDLE_SALE_CLOSED_KEYS`의 교집합은 비어 있어야 한다.
- 비어 있지 않으면 합치지 말고 멈춰서 사용자에게 보고한다. 같은 키를 균일가로 새로 팔면 판매 종료와 충돌한다.
