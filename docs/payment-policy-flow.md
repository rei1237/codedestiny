## 2026-11-01 승인: 나의 일 스타일 리포트 유료 해금

- 대상은 사주 상담 화면 `openCareerStyleRoute`가 여는 `/saju/career-style/`만이다. 다른 진로·적성 상품은 변경하지 않는다.
- `saju-career-style`: 단건 결제 5,000원(내부 cost 50), 기존 꿀방울 카탈로그 산식 `ceil(원화 가격 / 1,000) × 6`에 따라 30개. 이용권은 기존 공통 조건을 적용하며 월정석 최소 상품 금액 10,000원 정책을 유지한다.
- 소개·예시는 공개, 개인 리포트 여덟 장은 서버에서 계정 소유 저장 프로필·출생정보 단위 영구 해금을 확인한 뒤 제공한다. 가격·권한·출생정보의 클라이언트 전달값은 근거가 아니다.
- 사용자 추가 결정: 과거 무료로 열람한 이용자도 전환 뒤 유료 해금이 필요하다. 무료 열람 이력만으로 새 권리를 지급하지 않는다. 정상 결제·꿀방울 권리는 보존한다.
- 기존 공통 단건 결제·꿀방울 트랜잭션 및 멱등 영수증을 재사용한다. 해금 뒤 결과 원문은 기존 보관함 저장소에 최초 한 번 기록하고, 재로그인·재열람은 추가 차감·LLM 호출 없이 원문을 반환한다.
- SNULIFE 코드·수량·기간·수령 권리, 다른 상품 가격과 이용권·월정석 정책은 변경하지 않는다. 개발 검증은 mock이며 실결제·운영 DB 쓰기·운영 승격은 포함하지 않는다.

# 결제 정책 — 결제 플로우 & 변경 이력 (2026-07-04)

> [1부. 개요](payment-policy-overview.md) · [2부. 콘텐츠 접근 유형](payment-policy-content-access.md) · **3부. 결제 플로우 & 변경 이력 (이 문서)**

## 게이팅 우선순위 (2026-08-03 개정)

> **개정 요지**: 이용권, 단건 결제, 월정석은 사용자가 명시적으로 선택한다.
> 조회 화면은 snapshot으로 빠르게 표시하지만 돈과 권한이 바뀌는 각 경로는 서버가 최종 판정한다.

모든 유료 결제는 다음 순서로 판정한다. 🔴 **판정 정본은 `worker/payments/passes.js`의 `evaluatePassCoverage` 하나**이고(V2 컷오버 이후 `/api/payments/coin-gate/pass-check` 가 전부 여기로 온다), 레거시 `worker/routes/billing.js`의 `buildPassPaymentDecision`·`processCoinGateFromPricing`은 `/api/billing/purchase|charge` 경로에만 남아 같은 상수(`worker/lib/profile-limits.js`의 `PASS_LIMITS`·`MONTHLY_PASS_LIMITS`)를 읽는다.

> **규칙은 둘뿐이다**(2026-08-24): ①**적용 가격 범위** — 정상 판매가가 등급 상한(스탠다드 5,000 · 프리미엄 10,000 · VVIP 20,000원, family 상한 없음)을 넘으면 `"PRICE_EXCEEDS_PASS_LIMIT"`. ②**월 이용 한도** — ①을 통과해도 이번 사이클 누적 사용액이 등급별 한도(3만·10만·20만·50만원)를 넘으면 `"MONTHLY_PASS_LIMIT_EXCEEDED"`. 어느 쪽이든 차단이 아니라 단건/월정석 결제로 넘긴다.
>
> 🔴 구 정책의 세 번째 규칙 '**프리미엄 상담 포함 횟수**'(family 10회·vvip 3회, `"PREMIUM_QUOTA_EXHAUSTED"`)와 그 대상 건의 **건당 상한 우회는 2026-08-24 폐지**됐다. VVIP 상한이 20,000원으로 오른 뒤 우회를 남기면 20,001~29,999원만 미커버인 설명 불가능한 구간이 생겨 가격 페이지 문구와 어긋나기 때문이다. 정본은 빈 표(`PREMIUM_QUOTA_INCLUDED_USES_BY_TIER = {}`)이며 `resolvePremiumQuota` 함수는 레거시 호출부 호환을 위해 남아 항상 "혜택 없음"을 돌려준다. 되살리지 말 것 — 가드 `verify:pass-tier-policy`·`verify:billing-pass-policy`가 막는다.
>
> 사이클 키 = **이용권 만료일**이라 재구매 시 카운터가 자동으로 0부터 다시 센다(리셋 크론 없음). 월 한도 차감액은 **정상 판매가** 기준이며 할인가·PG 실결제액이 아니다. 동시 요청은 소비 CAS 필터(`monthlySpendCoin ≤ 예산 - 비용`)가 막아 한도를 넘겨 통과할 수 없다.

> 같은 파일의 `grantPassFreeAccessBeforeCardIfAvailable`은 **호출자가 없는 죽은 코드**다(2026-08-08 확인). 카드 주문 직전 이용권 재검사는 의도적으로 제거됐고 `scripts/verify-billing-pass-policy.mjs`·`verify-paid-gate-ui-regression.mjs`가 되살리는 것을 막는다 — 정본으로 참조하지 말 것.

1. **로컬 스냅샷 판정** — 구독 스냅샷(`cd_subscription_snapshot_v2`, 판정 정본 `js/core/pass-verdict.js`)이 **커버를 확답하면 서버 왕복 없이 즉시 무료 통과**(낙관 grant, 서버 기록은 백그라운드). **미커버를 확답해도** 곧바로 결제창. **확답하지 못하면 기다리지 않고 결제창**을 연다 — 진입 경로에 서버 왕복은 없다.
2. **결제창에서 이용권 확인** — 결제창의 첫 카드가 **[이용권으로 구매]**(`data-mode="pass-store"`)이고, 이것이 이용권 검사 지점이다. 누르면 그 자리에서 서버에 물어 **커버되면 결제 없이 무료로 열고**, 아니면 이용권 상점으로 인계한다(`/points?plan=…` → 상점 화면에서 해당 플랜 강조, 결제 확인 모달은 사용자가 연다, 결제 후 원래 화면 복귀).
3. **서버 최종 판정** — `MEMBERSHIP_PASS` 요청만 이용권 커버를 검사해 `accessMethod:"PASS"` / `charged:0`을 반환한다. `DIRECT_KRW`는 이미 영구 해금된 콘텐츠의 중복 결제만 막고, 그 외에는 PortOne 주문·결제·confirm을 각각 한 번 거친다.
4. **결제창 3옵션** — **[이용권으로 구매]** · **단건결제(KRW, PortOne)** · **월정석**이 항상 함께 보인다(FLOW_V2 결제 시트는 혜택 한 줄 + `[변경]` 에서 세 옵션 — 아래 노출 규칙의 2026-12-19 예외). 단건/월정석은 동등 우선순위(`equalPriorityMethods: ["DIRECT_KRW", "MOONLIGHT_STONE"]`, `paymentPriority: "USER_CHOICE_EQUAL"`). 월정석 버튼은 **잔액 부족이 확인됐을 때만** 비활성(회색)이고, 잔액을 모르면 활성으로 둔다 — 결제창은 **열릴 때** 잔량을 조회하지 않으므로 평소에는 미확정 상태로 열린다. 잔량이 궁금하면 월정석 카드 아래 **[보유 월정석 확인]** 버튼을 눌러 그 자리에서 확인한다(아래 참고). **월정석은 자동 차감 단계가 아니라 결제창 안의 선택지다.** 🔴 **예외(2026-11-26): 서버 정책상 월정석 제외 상품은 월정석 카드를 숨긴다** — 정가(할인 전) 10,000원 미만(`MOONSTONE_MIN_PRODUCT_KRW`), 서버 `paymentOptions.hiddenMethods`에 `MOONLIGHT_STONE`, `allowedPaymentMethods`에 월정석 없음, 정가를 모름(fail-closed) 중 하나면 숨긴다. 판정 정본은 `js/core/checkout-entry.js` `isMonthlyChoiceExcluded` 하나(셸·독립 폴백이 호출, React는 서버 `monthlyExcluded`). **잔량 부족은 지금처럼 회색 유지**다. 그래도 서버가 402 `MONTHLY_NOT_ALLOWED`로 거절하면 셸은 월정석을 숨긴 결제창을 짧은 안내(`payment.directModal.note.monthlyNotAllowed`)와 함께 **한 번만** 다시 연다(단건 자동 전환 없음·[이용권으로 구매] 유지).
5. **코인은 결제창 옵션이 아님** — 코인은 내부 계산 단위일 뿐 사용자에게 결제 수단으로 노출하지 않는다([1부 코인 표시 규칙](payment-policy-overview.md#2-코인레거시-내부-단위-표시-규칙)과 동일).

### 결제창 노출 규칙 (공통)

- 🔴 **유일한 예외 — `paymentScope:"direct_only"`(2026-09-15, 연이 한 질문 추가 2026-12-28).** 등록소에 `direct_only` 로 적힌 키만 이용권도 월정석도 통하지 않고 **단건 결제(카드·카카오페이)만** 받는다: 연이 한 질문 `fortune-chat-one-question-*`(3,000원부터), 신규 판매를 닫은 영냥이 한 질문 `yeongnyangi-one-question-*`(2026-12-28, 기존 구매만 유지), `neo-email-consultation`. 영냥이 생선 상담은 `direct_or_pass`, 융합 상담은 `direct_or_family` 라 이 예외가 아니다. 정본은 등록소 필드와 `isDirectOnlyPaidFeatureKey` 하나이며(묶음 포함 키처럼 카드만 허용한 다른 키도 참이 된다) 서버는 v2 `/coin-gate/moonstone` 을 402 `DIRECT_ONLY_PAYMENT_REQUIRED`, `/moonstone/spend` 를 402 `MONTHLY_NOT_ALLOWED`, `/coin-gate/pass-check` 를 402 `MEMBERSHIP_PASS_NOT_ALLOWED` 로 막는다. 영냥이 결제창은 `/checkout/` 호스트 페이지로만 열고, 연이 한 질문은 자기 화면에서 `useCoinGate` 로 연다. 두 곳 모두 `allowedPaymentModes:["direct"]` 를 넘긴다. 연이 한 질문은 앱 스토어(Play)와 토스 결제로도 팔지 않는다. 상세: [payment-gating](context/payment-gating.md).
- 모든 유료 서비스(A 잠금·B 회당 공통)에 적용된다. **결제창에는 이용권/단건/월정석 세 옵션이 항상 함께 보여야 하며, [이용권으로 구매] 카드를 없애거나 단순 상점 링크로 되돌리는 구현 금지** — 그 카드가 사라지면 스냅샷 없는 이용권 보유자가 이용권을 확인할 방법 자체를 잃는다.
- 🔴 **예외 — FLOW_V2 결제 시트(2026-12-19 개정, 소유자 승인 "권장안대로 STEP 5 진행해줘")**. `app/consultations/[slug]/_flow-v2/` 의 결제 시트는 네 번째 렌더러 변형으로, 첫 화면에 자동 선택된 혜택 **한 줄** + `[변경]` 만 보이고 `[변경]` 에서 **[이용권으로 구매] · 단건 결제 · 월정석 세 옵션이 모두** 보인다. 조건: ①`[변경]` 목록에 서버 판정 **`이용권 확인`** 항목을 항상 둔다(스냅샷 없는 보유자를 카드로 밀지 않는다) ②단건 PG 는 결제수단 행과 환불 동의 한 줄이 보인 뒤 `{최종금액}원 결제하기` 를 눌렀을 때만 연다 ③결제는 `runPaidAccessGate` 호출만 한다(`DIRECT_KRW` / `MEMBERSHIP_PASS` / `MOONLIGHT_STONE`). 앱은 Play 가격·결제수단 행 숨김, iOS 차단. 미리보기 id·부분 결제·금액 쿠폰·서버 변경은 범위 밖. 상세: [payment-gating](context/payment-gating.md) 의 2026-12-19 절.
  - **STEP 5b(2026-12-19, 소유자 승인 "계속 진행해줘" · "남은 결정 사항은 권장안으로 진행해주면돼")**: 시트를 여는 화면은 `scripts/lib/flow-v2-sheet.mjs` `FLOW_V2_SHEET_CONSUMERS` 목록만(영냥이 `/checkout/` + 꿀꿀 상품 페이지 — 흑월부터, 배치별 추가; `verify:payment-choice-parity` 가 강제). 조건 ③ 예외: 영냥이 팩 차감은 기존 service-pack 경로(`quoteServicePack` → `consumeServicePack`) 호출만 허용 — 기존 결제창과 동등, 게이트를 우회하는 PG·결제 구현은 여전히 금지. 꿀꿀 페이지는 진입 시 서버 이용권 조회 금지(②) — 시트 혜택 표시는 로컬 스냅샷만, 서버 판정은 `이용권 확인` 항목과 결제 버튼 뒤 게이트에서만.
- **진입 시 이용권 서버 선검사를 되살리지 말 것** — 셸·React·독립 정적 모두 스냅샷 판정만 쓴다. 되살리면 유료 클릭마다 왕복(구 셸 6초 예산 + 재시도 2회, React 15초 프로브)이 결제창 앞에 다시 붙는다. 가드: `verify:portone-single-payment`(`CD_PASS_FIRST_BUDGET_MS`/`CD_PASS_SLOW_NOTE` 부활 금지, `snapshotVerdictOnly` 존재 강제).
- **결제수단 자동 전환 금지** — `DIRECT_KRW`를 이용권 무료 접근으로 바꾸거나 `MEMBERSHIP_PASS`를 PortOne 주문으로 바꾸지 않는다. 가드: `verify:billing-pass-policy`, `smoke:core`.
- **checkout 사전발급 금지** — 결제수단 모달을 열 때 `/api/billing/checkout`을 POST하지 않는다. SDK와 `/api/payments/config` GET만 미리 로드하고, checkout POST는 단건 버튼 클릭에만 한 번 실행한다.
- **결제수단별 서버 조회 경계** — 이용권 정본 조회는 **[이용권으로 구매]** 클릭 명령에서만 수행한다. 명시적 단건 결제와 월정석 명령은 이용권 DB를 조회하지 않는다. 단건 주문의 서버 가격·PG 검증과 월정석 잔량·차감 검증은 각각 계속 서버 정본으로 처리한다.
- 🔴 **결제창은 열릴 때 월정석 잔량을 조회하지 않는다**(2026-08-12). 자동 조회·잔여바·`월정석 재조회` 버튼을 세 렌더러에서 모두 제거했다 — 그 `/api/billing/balance` 왕복(22초 예산·재시도 없음, 콜드 아이솔레이트·풀 고갈 시 503)이 "월정석 조회가 간헐적으로 안 된다"의 실체였고, 정작 월정석을 고르면 서버 `coin-gate`가 같은 1왕복 안에서 잔량 확인과 차감을 원자적으로 수행한다. 부족하면 lot 정본 잔량을 실은 402 가 오고 차감은 없다. 결제창이 **열릴 때** 판정에 쓰는 잔량은 **호출부가 넘긴 값**(402 후 재노출 경로의 `monthlyBalance`)뿐이다.
- 🔴 **잔량 표시는 온디맨드다**(2026-08-13 개정). 잔량이 전혀 안 보여 "월정석으로 열 수 있는지"를 알 수 없다는 문제가 남아 있었다. 월정석 카드 **아래 형제**로 `[보유 월정석 확인]` 버튼을 항상 노출하고, **누를 때만** 조회한다. 제거 사유(열림 지연·고착)는 되살아나지 않는다 — 모달 열림을 막지 않고, 실패해도 사용자가 누른 결과라 원인이 분명하다.
  - 마크업: `.cd-direct-payment-balance-check` + `data-monthly-balance-check`(버튼), `.cd-direct-payment-balance-value` + `data-monthly-balance-text`(결과 줄). 🔴 **`data-mode`를 붙이지 않는다** — 세 렌더러가 `[data-mode]`를 "고르면 모달을 닫는" 노드로 일괄 처리하므로 붙이면 확인 버튼이 결제창을 닫는다. `<button>` 중첩 금지라 카드 안이 아니라 아래 형제로 둔다(그리드가 1열이라 바로 밑에 온다).
  - 조회 경로는 각 렌더러의 **기존 함수를 재사용**한다(새 fetch 금지): 셸 `syncGoldenMonthlyCreditsFromPaymentsMe({ reason: 'payment-modal-balance-check' })` · React `fetchBillingBalance({ moonlightStoneOnly: true })` · 독립 폴백 `_dpFetchMoonlightStoneBalance()`. 첫 클릭은 `fresh` 없이 보내 기존 캐시(셸 15초 memo + access-state 60초 스냅샷)를 그대로 타므로 값이 신선하면 **네트워크 0회**로 끝나고, 두 번째부터만 `fresh`로 서버 표시용 캐시를 우회한다.
  - 실패는 문구로만 알린다. **월정석 카드의 `disabled` 상태는 어느 경로에서도 건드리지 않는다**(미확정 ≠ 부족).
  - 문구 키: `payment.directModal.monthlyBalance.{checkButton,recheckButton,checking,error,signedOut}` + 값 라벨 `payment.directModal.currentMonthly`(12로케일).
  - 가드: `verify:payment-choice-parity`(자동 조회 잔여바 마커 부활 금지 + 확인 버튼 구조·문구 3렌더러 동일) · `verify:paid-gate-ui`(각 렌더러의 잔량 조회 호출이 **정확히 1곳**이고 그 위치가 확인 버튼 마크업보다 뒤 = 핸들러 안인지 확인).
- 🔴 **단건결제는 2단계다**(2026-08-24). 결제창 1단계는 이용권/단건/월정석 3옵션 동등 노출로 **불변**이고(FLOW_V2 결제 시트는 결제수단 행이 시트 본문에 함께 있어 이 2단계 전환이 없다 — 위 예외), `[단건 결제]` 를 누르면 **같은 창 안에서** 결제수단 6종 + `[뒤로]` 로 바뀐다: 신용카드·간편결제(`CARD`) / 실시간 계좌이체(`TRANSFER`) / 휴대폰 소액결제(`MOBILE`) / 컬쳐랜드 문화상품권 · 도서문화상품권 · 스마트문상(셋 다 `GIFT_CERTIFICATE`). 이니시스 계약이 끝난 수단만 활성이고 나머지는 `준비 중` 으로 잠긴다 — 2026-08-29 현재 `MOBILE` 하나만 잠겨 있다(이니시스 재신청 중).
  - **활성 여부의 정본은 `js/core/checkout-entry.js` 의 `DIRECT_PAY_METHODS` 표 하나다** — 이미 있는 수단이면 PG 승인 후 그 표의 `enabled` 한 줄만 true 로 바꾼다. 🔴 등록 전에 켜면 PG 가 결제창을 그리기 전에 거절해 "그 수단만 결제창이 아예 안 뜬다" 가 된다.
  - 🔴 **표의 키는 카드 id 이고 PortOne 의 `payMethod` 는 항목 안에 있다**(2026-08-29). 상품권 3종이 같은 `payMethod` 를 공유하면서 종전의 "키 = enum" 1:1 이 깨졌다 — PortOne V2 는 상품권에 `giftCertificate.giftCertificateType` 을 **필수**로 요구하고 그 값을 창을 열기 전에 정해야 하므로 상품권은 종류 수만큼 카드가 필요하다. 카드 id 를 그대로 PG 로 보내면 거절당하며, 요청 조립부는 반드시 `resolveDirectPayFields()` 를 거친다.
  - 🔴 **KG이니시스가 PortOne V2 경로로 받는 상품권은 `CULTURELAND`·`BOOKNLIFE`·`SMART_MUNSANG` 3종뿐이다.** 해피머니·`CULTURE_GIFT` 는 이니시스 상점에 등록돼 있어도 이 경로에 대응 값이 없어 넣을 수 없다.
  - 마크업·문구도 같은 파일의 `buildDirectPayMethodStepHtml` 하나가 소유한다. 렌더러가 각자 그리면 승인 시 한 렌더러만 `준비 중` 으로 남는다.
  - 🔴 2단계 노드에 **`data-mode` 를 붙이지 않는다**(선택은 `data-pay-method`, 복귀는 `data-pay-step="back"`). 세 렌더러가 `[data-mode]` 를 "고르면 모달을 닫는" 노드로 일괄 처리하므로 붙이면 수단을 고르는 대신 창이 닫힌다 — 월정석 잔량 확인 버튼과 같은 이유·같은 규율이다.
  - 🔴 2단계 진입은 1단계 그리드를 **교체하지 않고 `hidden` 으로 감추며**, 카드에 `is-loading`/`disabled` 를 걸지 않는다. 둘 중 하나라도 어기면 `[뒤로]` 로 돌아온 카드가 죽는다.
  - 앱(Play Billing) 런타임에서는 2단계를 만들지 않는다 — KR PG 수단 목록은 사실과 다르고 Play 정책에도 걸린다.
  - 반환 계약은 그대로 `'direct'` 다. 고른 **카드 id** 는 `window.__cdSelectedDirectPayMethod`(TTL 120초)에 실려 `resolveDirectPayFields()` 를 거쳐 PortOne 요청의 `payMethod`(+ 상품권이면 `giftCertificate`)가 된다. 서버 `getPortOnePublicConfig` 의 `payMethod:"CARD"` 는 그 폴백일 뿐이며, 확정 후 실제 수단은 PG 응답에서 `worker/payments/pg.js` 가 기록한다.
  - 범위는 **콘텐츠 단건결제뿐**이다. 이용권 상품 구매(`/points`·앱 상점)는 아래 "이용권 상품 자체의 구매 흐름" 그대로 원화 단건 결제 하나다.
  - 가드: `verify:checkout-pass-card`(⑬ 실행 검증 — 2단계 전환·[뒤로] 복귀·준비중 클릭 + **활성 카드 전수 순회**로 PortOne 필드 묶음이 유효한지) · `verify:payment-choice-parity`(세 렌더러가 공유 빌더를 참조하는가 + 문구 12로케일) · `verify:paid-gate-ui`(셸·React 소스 계약).
- **월정석 원자성** — 월정석 lot 차감·원장·멱등 기록·권한 저장은 하나의 Mongo 트랜잭션이어야 한다. 트랜잭션을 사용할 수 없으면 차감 전에 `503 MONTHLY_ATOMIC_UNAVAILABLE`로 종료하며, 차감 후 restore를 결제 쓰기 폴백으로 사용하지 않는다.
- **결제 POST 자동 재시도 금지** — network status 0, 401 refresh, 503에서 checkout·confirm POST를 자동 재전송하지 않는다. 동일 사용자 행동의 멱등키는 유지하되 재시도는 사용자의 명시적 행동으로만 시작한다.
- 단, **결제수단이 이미 확정된 뒤의 UI 강제는 여전히 금지** — `paymentMode: "DIRECT_KRW"`를 클라이언트 게이트에 하드코딩하면 결제창에서 월정석 옵션이 사라진다(2026-07-08 ziwei-ai에서 제거). 결제수단 노출은 게이트가 `buildPassPaymentDecision` 결과로 스스로 정한다.
- **앱(Android WebView)에서는 `/points`로 프로그래매틱 이동 금지** — 앱 번들에 `/points`가 없고 `scripts/app-payment-guard.js`의 `PRUNED_ROUTES`는 앵커 클릭만 가로채므로 그대로 빈 화면이 된다. 반드시 `window.__cdOpenChargeModal`(가드가 `/app/store/`로 고정)을 먼저 탄다. 판정 정본은 `js/core/checkout-entry.js`의 `shouldUseAppStoreEntry()`이며, 애매하면 앱 경로로 폴백한다.
- 예외: 프로필 카드 추가·삭제(D유형) **모두** 이용권 결제 불가 기능(`passExcluded`)이므로, **어떤 이용권 등급(family 포함)으로도 결제되지 않으며** tier와 무관하게 이용권 선검사 없이 곧바로 결제창(단건결제/월정석)을 연다. 프론트에서 추가와 삭제가 동일하게 `disablePassFirst:true`·`disablePassChoice:true`·`allowedPaymentModes:['direct','monthly']`를 넘겨야 한다(과거 삭제만 지키고 추가는 이용권 선검사를 태워 막다른 길이 됐다). family 무료는 결제가 아니라 정책 계층의 0원 바이패스다 — [2부 D유형](payment-policy-content-access.md#d-프로필-카드-추가삭제-고정-관리-수수료) 참고.
- 결제창 UI 구현: React 폴백 `openReactPaymentChoiceModal`(`app/_lib/billing-client.ts`), 런타임 정본 `_cdChooseServicePaymentMode`(`public/js/destiny-profile.js`).

### 공통 흐름 (A 잠금 · B 회당 동일)
```
유료 기능 클릭
├─ (A유형만) 로컬 해금 상태 확인 → 이미 해금이면 무료 열람
├─ 스냅샷이 '커버' 확답 → 즉시 무료 실행 (서버 왕복 0, 대기 화면 0)
└─ 그 외 전부        → 즉시 결제창 (서버 왕복 0, 대기 화면 0)
      ├─ [이용권으로 구매] → 그 자리에서 서버 이용권 검사
      │      ├─ 커버       → 결제창 닫고 무료 실행
      │      └─ 미커버     → /points 이용권 결제 모달 자동 오픈 → 결제 → 원래 화면 복귀
      ├─ [단건 결제]       → 결제수단 2단계(카드·간편결제 / 계좌이체 / 휴대폰 / 문화상품권)
      │      └─ 활성 수단 선택 → checkout 1회 → PortOne 1회 → 서버 confirm 1회
      └─ [월정석]          → 월정석 차감 (코인은 내부 단위, 최종 청구는 원화)
```
FLOW_V2 결제 시트(2026-12-19)는 같은 분기를 혜택 한 줄 + `[변경]` 으로 보여 준다: `[변경]` → [이용권으로 구매] · 단건 결제 · 월정석 + 서버 `이용권 확인`, 단건은 결제수단 행과 환불 동의 한 줄이 보인 뒤 `{최종금액}원 결제하기` → `runPaidAccessGate`.

이용권 보유자는 결제 선택창에서만 서버 상태를 확인하며, 메인 진입 시에는 월정석·레거시 잔액을 예열하지 않는다.

### 이용권 상품 자체의 구매 흐름

위 공통 흐름은 유료 콘텐츠 이용 결제창의 정책이다. 꿀단지 이용권 상품 자체를 구매하는 흐름은 별도로 다음을 따른다.

1. `/points`와 앱 이용권 상점에는 `원화 단건 결제`만 구매 수단으로 표시한다.
2. `/api/payments/subscription/prepare`와 `/api/payments/subscription/confirm`은 `monthly_credit` 및 월정석 별칭을 `SUBSCRIPTION_MONTHLY_CREDIT_UNSUPPORTED`로 거부한다.
3. 단건 결제는 기존 `prepare → PortOne V2 → confirm` 서버 검증을 그대로 사용한다. 가격, 환불, 인증, 권한 반영 정책은 변경하지 않는다.
4. 월정석은 유료 콘텐츠 소비 흐름에만 남고, 이용권 상품 구매로 전환되지 않는다.

### Legacy COIN 요청 처리

- 구형 클라이언트가 `paymentMode=COIN`, `forceDeduct=true`, 또는 결제 방식 없는 요청을 보내도 서버는 `User.points`를 읽거나 차감하지 않고 `PAYMENT_REQUIRED`와 `legacyCoinDisabled: true`를 반환한다.
- 이미 존재하는 entitlement·이용권·검증된 과거 결제 증거는 결제 요구 전에 계속 승인한다. 새 결제는 이용권 → 월정석/단건 결제 선택 흐름으로만 진행한다.
- `ContentEntitlement`, `User.unlockedFeatures`, `PointHistory`, `daehan_purchases`는 삭제하지 않으며, 과거 거래 복구만 레거시 원장을 사용한다.
- 메인 진입과 잠금 상태 표시에서는 잔액 API를 예열하지 않는다. 잔액과 월정석 잔액은 결제 선택창을 열었을 때만 조회한다.

## 유료 접근 무결성 원칙 (2026-10-16)

> 계기: 2026-10-15 운명 찻집 상담이 입금 없이 열렸다는 보고. 감사 기록은 [인수인계 문서](handoff/fortune-tea-pass-billing-holes-20261016.md)에 있다.
> 사용자 지시: 유료 상담·콘텐츠가 결제 없이 열리거나 개발자 콘솔 등으로 조작되어서는 안 된다.

1. **증빙 1건 = 요청 1건.** 결제·차감·월정석 원장·실행 기록 ID는 한 요청에만 쓰인다. 정본은 `worker/lib/billing-evidence-claim.js`(컬렉션 `billing_evidence_claims`)다. 같은 계정·같은 요청의 재시도는 통과하고, 다른 요청이 같은 증빙을 내밀면 409 `EVIDENCE_ALREADY_USED`다. 생성이 최종 실패해 본문을 전달하지 못했을 때만 claim을 푼다.
2. **이용권 허용 = 실제 차감.** 이용권·Family·라이선스·월구독 판정만으로는 회당 상품을 열지 않는다. `settlePerUseAccessDecision`(`worker/lib/nakshatra-paid-access.js`)이 정본 `verifyPerUsePayment`로 넘겨 이번 requestId로 차감한 뒤에만 연다.
3. **유료 본문은 서버만 만든다.** 클라이언트가 보낸 사용자 문서·accessType·가격·플래그·localStorage(`unlockedFeatureMap`, `cd_verified_unlock_grants_v1`, access-store 캐시)는 권한 근거가 아니라 화면 힌트다. 브라우저에서 계산되는 유료 본문은 서버 엔드포인트로 옮기고 번들에서 뺀다(예: `/api/saju/section`). 남은 상품 목록은 인수인계 문서 D단계에 있다.

- 코인 자동 환불(`/api/billing/refund` → `/api/fortune/pig-coin/refund`)은 전달되지 않은 결제만 돌려준다. 정본은 `worker/lib/coin-refund-eligibility.js`다. 풀리지 않은 증빙 claim, 완료·부분 전달 실행 기록, 영구 해금이 있으면 409 `REFUND_NOT_ELIGIBLE`(고객센터 안내)이고, 확인 실패는 503이다. 해금은 해지하지 않는다.
- 장애는 결제 거절로 바꾸지 않는다. 저장소·DB 일시 장애는 503이고, 402는 증빙이 정말 없을 때만 낸다(결제한 사람의 전달이 최우선).
- 화면 가격은 서버 정본(`worker/lib/paid-feature-registry.js`)과 같아야 한다. 서버는 featureKey로 정본 가격을 청구하고 클라이언트가 보낸 가격을 무시한다.
- 가드: `verify:paid-access-integrity`(본문 `_userDoc` 읽기, `PER_USE_ENFORCE = false`, 차감 없는 이용권 허용, claim 없는 증빙 사용을 잡는다).

## 변경 이력

| 날짜 | 변경 내용 |
|---|---|
| 2026-12-19 | **FLOW_V2 결제 시트를 네 번째 렌더러 변형으로 허용**(소유자 승인 "권장안대로 STEP 5 진행해줘", 설계 A). 첫 화면은 혜택 한 줄 + `[변경]`, `[변경]` 에서 세 옵션 + 서버 `이용권 확인`. 단건 PG 는 결제수단·환불 동의가 보인 뒤 명시적 결제 버튼에서만. 결제는 `runPaidAccessGate` 호출만. 세 기존 렌더러와 서버는 바꾸지 않는다. |
| 2026-12-19 | **STEP 5b: 시트 소비처 허용 목록·영냥이 팩·흑월 적용**(소유자 승인 "계속 진행해줘" · "남은 결정 사항은 권장안으로 진행해주면돼"). 소비처 정본 `FLOW_V2_SHEET_CONSUMERS`(가드 강제), 영냥이 팩은 기존 service-pack 경로만(조건 ③ 예외), 꿀꿀 페이지 혜택 표시는 로컬 스냅샷만. |
| 2026-10-16 | **유료 접근 무결성 원칙 3가지 명문화**(증빙 1건 = 요청 1건 · 이용권 허용 = 실제 차감 · 유료 본문은 서버만 생성). 본문 `_userDoc` 신뢰 제거, 낙샤트라 회당 결제 강제, 13개 AI 라우트와 프리미엄 리포트의 증빙 claim, 이용권·라이선스·월구독 무차감 허용 제거. 위 "유료 접근 무결성 원칙" 절이 정본이다. |
| 2026-09-15 | **영냥이(SoulCat) 상품 28종을 `paymentScope:"direct_only"` 로 등록.** 세 번째 결제 범위 상태 — 이용권·월정석 모두 불가, 단건 결제만. 카탈로그 `directOnly`(passExcluded 포함) 정본 하나로 v2 pass-check·coin-gate/moonstone·moonstone/spend 와 v1 billing.js 판정(`equalPriorityMethods:["DIRECT_KRW"]`, `hiddenMethods` 에 월정석·이용권)을 fail-closed 로 막았다. `verify:billing-pass-policy` 가 세 번째 상태를 단언하고 리뷰 카탈로그는 이 키를 명시 제외한다. 결제창 호스트 `/checkout/` 와 홈 밴드 안내는 같은 1단계의 후속 커밋. |
| 2026-08-29 | **결제창 2단계에 실시간 계좌이체·상품권 3종 활성화.** KG이니시스가 계좌이체·상품권 지불수단 추가를 처리완료(2026-08-24)해 `TRANSFER` 와 상품권을 열었다. 상품권은 PortOne V2 가 `giftCertificate.giftCertificateType` 을 필수로 요구해 종류별 카드가 필요하므로 정본 표의 **키를 카드 id 로 승격**하고(`GIFT_CULTURELAND`·`GIFT_BOOKNLIFE`·`GIFT_SMART_MUNSANG`) 항목이 `payMethod` 를 들게 했다. 요청 조립부 2곳(셸·독립 정적)은 `resolveDirectPayFields()` 가 준 묶음을 얹는다. `MOBILE` 은 이니시스에서 처리불가(결제경로 미발송) 후 재신청 중이라 계속 잠금. 해피머니·`CULTURE_GIFT` 는 PortOne V2 이니시스 경로에 대응 값이 없어 제외. |
| 2026-08-29 | **앱(Play) 콘텐츠 티어 가격을 웹가와 동일하게 인하.** 8개 SKU 를 3,900→3,000 / 6,000→5,000 / 8,900→7,000 / 13,000→10,000 / 25,000→20,000 / 39,000→30,000 / 49,000→39,000 / 89,000→70,000 으로 내렸다. 이용권 4종은 2026-08-24 에 이미 동일가였으므로 이제 **앱의 모든 SKU 가 웹가와 같다** — Play 수수료 15%를 그대로 부담한다는 뜻이고 의도된 선택이다. 종전의 "콘텐츠 티어 20~30% 인상" 밴드 검사는 `verify:app-store-pricing`·`verify:app-store-billing-policy` 에서 **동일가 단언(오차 0)** 으로 교체했다. 상품 이름에 금액이 박혀 있어 이름 8개도 함께 내렸다. 🔴 Play Console 등록가 인하가 코드 배포보다 **먼저** 끝나 있어야 한다(사용자가 2026-08-29 확인). 반대 순서면 그 사이가 "앱 표시가 < 실제 청구가" 정책 위반 구간이다. |
| 2026-08-24 | **등급별 적용 가격 범위 상향 + 상담 포함횟수 폐지.** 건당 상한 3,000/5,000/10,000 → **5,000/10,000/20,000원**(family 상한 없음 유지). 월 이용 한도(3만·10만·20만·50만원)와 프로필 수(3/7/15/무제한)는 종전 그대로. '프리미엄 상담 포함 횟수'(family 10회·vvip 3회)와 그 대상 건의 건당 상한 우회를 폐지해 판정 규칙을 둘로 줄였다. 이용권 앱(Play) SKU 가격을 **웹가와 동일**하게 맞췄다(콘텐츠 티어는 종전대로 20~30% 인상 유지). 사용자 화면에서 '무제한'·'월 누적'·'횟수 제한 없음' 표현을 제거하고 `N원급 콘텐츠까지 · 월 최대 N원 상당 · 프로필 최대 N개`로 통일. 신규 가드 `verify:pass-tier-policy`가 정본과 하드코딩 사본 5곳, 가격 경계, 금지 문구를 함께 강제한다. |
| 2026-08-24 | **단건결제에 결제수단 2단계 도입.** 1단계 3옵션은 불변이고, 단건 카드를 누르면 같은 창에서 카드·간편결제 / 실시간 계좌이체 / 휴대폰 소액결제 / 문화상품권으로 갈린다. 이니시스 계약이 끝난 `CARD` 만 활성이고 나머지는 `준비 중`. 활성 여부 정본은 `js/core/checkout-entry.js` 의 `DIRECT_PAY_METHODS` 표 하나. |
| 2026-08-04 | **달빛 이용권 상품을 원화 단건 결제로만 구매하도록 고정.** subscription prepare/confirm의 월정석 요청을 `SUBSCRIPTION_MONTHLY_CREDIT_UNSUPPORTED`로 거부하고 `/points` 구매 UI에서 월정석 구매 선택지를 제거했다. |
| 2026-08-03 | **명시적 결제수단 경계 복구.** `DIRECT_KRW`의 이용권 자동 전환과 결제수단 모달의 checkout POST 사전발급을 제거했다. `MEMBERSHIP_PASS`만 서버 이용권 판정을 실행하며, 결제 POST는 자동 재시도하지 않는다. |
| 2026-07-04 | 결제 정책 3부작 최초 작성(개요/콘텐츠 접근 유형/결제 플로우로 분할). 코인 단위 사용자 노출 UI 5곳을 원화 표시로 수정(코드 내부 변수명은 유지). 이용권=구독형(자동갱신 없음)/월정석=비구독 방침 확정. 숙요점 궁합은 유료 회당 결제로 유지 확정 |
| 2026-07-08 | 공통 결제 게이팅 정책 명문화: 모든 유료 결제는 이용권 선검사(등급 한도가 가격 커버 시 결제창 없이 통과) 후 미커버 시에만 결제창 노출, 결제창은 단건결제(KRW)+월정석 2옵션 동등 제시(월정석은 자동 차감 아님). "결제창 노출 규칙(공통)" 신설(서버 `paymentMode` 하드코딩 금지). ziwei-ai runtimeGate의 `paymentMode:"DIRECT_KRW"` 제거 |
| 2026-08-01 | **이용권 검사 지점을 진입 선검사 → 결제창으로 이동.** 진입 시 서버 왕복 선검사를 셸·React·독립 정적 전부에서 제거하고 결제창 첫 카드를 `[이용권으로 구매]`로 재정의했다. 당시 도입한 `DIRECT_KRW`의 이용권 우선 전환은 2026-08-03 정책에서 폐기됐다. 결제 퍼널 최소 계측은 유지한다. |

## 2026-09-30 승인: 꽃돼지 v4 및 영냥이 전용 횟수권 판매

신규 웹 구매부터 flower-20260930 / *_1m_v4를 적용한다. Standard 9,900원 / 30일 한도 20,000원, Premium 29,900원 / 60,000원, VVIP 59,900원 / 120,000원, Family 149,000원 / 350,000원이다. 건당 적용 상한은 5,000원 / 10,000원 / 30,000원 / Family 기존 범위다. 기존 legacy·v2·v3의 구매 및 진행 중 주문은 원래 정책으로 판정하며, 기존 Family 500,000원 한도를 소급 축소하지 않는다. 활성 이용권에 다른 버전을 혼합하지 않는다. Play SKU 검증 전 앱 판매 제한은 유지한다.

영냥이 SERVICE_PACK_PLANS는 승인된 12개 상품을 판매한다. 가격은 각 생선 공통 14,900원 / 39,900원 / 79,900원이며 횟수는 고등어 19/50/100회, 연어 6/17/33회, 광어 4/10/20회, 참치 2/5/10회다. 해당 생선의 6개 상담 체계에만 1회씩 적용하고 다른 생선·융합 상담은 제외한다. 본인 지급 또는 선물 수락부터 30일이며 자동 갱신은 없다. 구매는 웹 단건 PG 전용이며 월정석·기존 이용권으로 구매하지 않는다.

> 2026-10-01 갱신: 위 영냥이 세트 가격·회수는 이력이다. 현재는 전 생선 5·10·20회, 단건 합계 대비 10/15/20% 할인(`-v2`)이며 정본은 [payment-gating](context/payment-gating.md)의 2026-10-01 승인 절이다.

상담의 월정석은 1,000원당 500개를 유지한다. Family 상담 권리와 중복 차감 방지·결과 없는 확정 실패의 기존 복원 규칙을 유지한다. API/DB 스키마는 변경하지 않으며 실제 PG·운영 DB 쓰기·운영 승격은 기술 구현 승인에 포함되지 않는다. 이 절이 과거 가격표 및 빈 판매목록 안내보다 우선한다.

> 2026-10-05 시행: 영냥이 정식가는 9,900원 체계가 아니라 고등어 3,000원 체계(3,000/5,400/7,200/10,500/14,800/30,000원)이고, 천원 사주 콘텐츠 6종이 1,000원(10코인, 영구 해금)이다. 이용권 최저 커버 10코인, 앱은 천원 콘텐츠도 무료 통과 없이 SKU 미검증 실패 폐쇄. 정본은 [payment-gating](context/payment-gating.md)의 2026-10-05 절이며 아래 예시의 9,900원은 이력이다.

## 2026-10-03 승인 — 10월 5일 가격 전환과 함께 적용할 월정석 할인

정식 가격 전환 시 영냥이 상담의 월정석 환산 배수를 5에서 1로 복원한다. 월정석 1개=10원이며, 가입 보상 500개와 지급분별 30일 유효기간은 유지한다. 사용자가 선택한 정수 수량을 웹 원화 단건 상담에서 할인하고 나머지를 결제한다. 예: 고등어 9,900원 − 500개(5,000원) = 4,900원. PG 잔여 결제액은 기존 최소 승인금액 1,000원 이상으로 제한하며 전액 월정석 결제는 기존 수단을 사용한다. Family·횟수권 권리와 기존 가격 스냅샷은 유지하고, 횟수권 구매·앱 결제·해외 통화 결제에는 혼합 할인을 적용하지 않는다.

서버 정본으로 할인액을 계산한다. 주문 생성·월정석 차감·원장을 같은 트랜잭션으로 예약하고 PG 검증 후에만 상담을 연다. 불확실한 결제는 같은 주문으로 확인하며 수량 변경이나 월정석 재사용을 허용하지 않는다. PG가 실패 또는 전액 취소를 확정한 경우에만 기존 복원 방식으로 한 번 복원한다. 브라우저 종료·조회 오류·부분 환불은 복원 근거가 아니다. 가격 전환 전에는 신규 할인과 복원된 환산값을 활성화하지 않는다. 개발 검증은 mock이며 운영 승격은 별도 승인이다.