# Payment and Access

## 2026-11-11 approved deterministic fortune access

The November 11–12 promotion ended at the start of January 1, 2027 in Korea (`FREE_FORTUNE_PROMO_EXPIRES_AT`, moved up from February 13 on 2026-12-21 in `29750ff7f9`). New readings then follow their original product and entitlement rules. See the [December 4 payment policy](../PAYMENT_POLICY.md) for permanent free access, closed sales, and existing orders.

- The exact allowlist is `lib/payment/free-fortune-policy.mjs` (62 keys). Saju, Ziwei, Vedic/Nakshatra, astrology, Sukuyo and fun fixed/calculated readings use this policy; unknown keys and actual model-generated products stay protected.
- The user explicitly confirmed that Light Saju (`section_summary`) and Saju daewun (`section_daewun`) remain paid. `saju_lifetime_bundle` / `unlock.saju_lifetime_bundle` / Play `cd_content_tier_19` remains KRW 29,000 for permanent access to both. Its display name is **라이트 사주 풀이**. Existing orders, receipts, ownership, restore and refund rules are preserved. No existing data is repriced or rewritten.
- Public saju-section and astrology calculations accept explicit birth inputs only. A submitted profile ID is ignored, never used to read another account. Private stored reports remain protected. New sales/coin/honey consumption reject exact public keys with `FEATURE_NOW_FREE`; existing settlement/refund paths remain intact.
- `saju_natal_reading` reuses the original natal-parts builder without exposing the paid Light/daewun reading. Local-only `saju_fun_shared` and `saju_daily_reading` are not new server endpoints.
- Nakshatra lord/dasha and Sukuyo past-life/yearly keep login and owned-profile birth checks. Nakshatra basic/muhurta/vvip/compat, Vedic compatibility and fixed Prashna are also free. Saved reports retain their existing owner-scoped paths.
- The final approval adds `saju-career-style`, `love-code`, `destiny_meeting_place`, `saju_brain_reading` and `human_design_reading`. Career preserves owned-profile/birth identity and existing saved reports; fresh calculated reports create no paid archive or grant. LOVE CODE/place require fresh authentication and clear stale results on identity changes. Brain/HD static interpretations keep their ownership and logout guards. `human-design-report` and `compat-saju-compatibility` remain paid because they generate with LLMs.
- Play new acquisition (`/products`, `/free-grant`, `/google/intent`) uses the same exact allowlist: no SKU or paid evidence is minted. Historical receipt verification, restore and RTDN keep the original resolver and price snapshots.
- Authenticated `POST /api/fortune/vedic/prashna/free` returns the existing snapshot/result/prompt/chart without orders, paid evidence or database writes. Old snapshot/generate/result paths and historical paid retries remain unchanged.
- Final catalogue enumeration additionally covers the three deterministic Compass cards, destiny-bias-analyze, premium-fpti-report, daily-fortune-reading, flower-fc and olympus-fc. FPTI uses a separate authenticated `/api/fpti/deep-report/free` endpoint that checks the owned saved birth input and reuses the original adapter without writing a paid archive. Existing paid/resume/archive routes remain intact. See `docs/context/2026-11-11-free-fortune-catalog-audit.md` for exact scope and exclusions.
- `/olympus` manual input (2026-12-30): free without login during the campaign. Afterwards it is the same `olympus-fc` product as the tile: owned accounts reopen it without checkout, and checkout never opens while ownership is unknown. The fixed example and daily oracle stay free.
- Code-registration validation, dates, limits and one-birth benefits are unchanged; eligible code recipients still receive Light/daewun access. User-facing campaign-name copy is neutralized, without changing eligibility or falsely advertising universal paid access.
- Development validation uses mocks only: no production database writes, real LLM calls, checkout, refund or grant operations. Deployment status and exact checks are recorded in the task handoff.

## 원칙

- 사용자 문구와 정책 기준은 `이용권`, `월정석`, `단건 결제`다.
- 코인은 레거시 내부 계산 단위다. 새 사용자-facing 문구에 코인 중심 표현을 추가하지 않는다.
- 실결제, 운영 결제 취소/환불, 운영 DB 권한 반영 테스트는 사용자 명시 승인 없이는 금지다.
- 테스트는 mock/sandbox 결제로만 수행한다.

## PortOne / KG이니시스 연동 위치

- 클라이언트 SDK 로드: `lib/payment/portone.ts`
- Worker PortOne REST: `worker/lib/portone.js`
- 결제 route(V2 정본, 2026-08-13 이관): `worker/payments/index.js`(주문 발급·확정·웹훅), `worker/payments/pg.js`(PortOne 재조회·대조), `worker/payments/webhook.js`(서명 검증·이벤트 원장), `worker/payments/reconcile.js`(10분 재조정). `worker/index.js` 가 prepare·confirm·subscription·webhook·config·orders 를 V2 로 넘긴다.
- 구 route: `worker/routes/payments.js` — `/me`·`/cancel`·`/report-failure`·`/single/cancel` 과 재조정 크론용 `settleSinglePaymentForReconcile` 만 남았다. `/single/start`·`/single/complete` 는 410 `LEGACY_ENDPOINT_RETIRED`, `POST /webhook` 은 등록하지 않는다(2026-10). 새 결제 정책은 V2 에 둔다.
- 결제/권한 gate: `worker/routes/billing.js`
- 결제 정책/가격 registry: `worker/lib/paid-feature-registry.js`, `worker/lib/billing-feature-registry.js`, `worker/lib/billing-policy.js`
- 환불/취소 core: `worker/lib/payment-refund.js`
- 프로필 카드 관리 수수료: `worker/lib/profile-card-mutation-policy.js`, `worker/routes/profile.js`
- 검증 scripts: `verify:billing-pass-policy`, `verify:portone-single-payment`, `verify:paid-gate-ui`, `verify:payment-choice-parity`, `verify:checkout-pass-card`, `verify:payment-reconcile`

## 결제 생성 흐름

### 상담 두 기능의 회당 결제 정책 (2026-08-08 전용 재화 폐지)

- 전용 재화였던 **대화권**(오늘의 귀인)과 **초융합 상담권**은 폐지됐다. 판매 라우트·잔액/원장 컬렉션·전용 상점 UI를 모두 제거했고, DB 컬렉션은 `scripts/migrations/20260808-drop-legacy-consultation-currencies.mjs` 가 드롭한다(기본 `--dry-run`, 잔액 보유 문서를 JSON 으로 덤프한 뒤에만 드롭).
- 두 기능은 표준 회당 결제(B유형)로 옮겼다. 가격 정본은 `worker/lib/paid-feature-registry.js`.
  - `fortune-chat-consultation` — 30코인(3,000원). 무료 3회 이후 1회.
  - `fusion-fortune-consultation` — 500코인(50,000원). 선착순 하루 100자리와 별개다.
- 3,000원 상담은 기존 `PASS_LIMITS` 적용 가격 범위를 따르고, 50,000원 초융합은 `direct_or_family` 범위로 Family 이용권 또는 단건 결제만 허용한다. Standard/Premium/VVIP와 월정석은 제외한다. Family는 건당 상한이 없고 30일 누적 한도(`MONTHLY_PASS_LIMITS.family` = 5,000코인 = 500,000원)만 적용되며 **횟수 제한은 없다**.
- 결제 증빙은 `verifyPerUsePayment(env, { userId, featureKey, coinPrice, requestId })` 가 확인한다. 🔴 `proven === null` 은 "결제 안 함"이 아니라 "DB 장애로 확인 못 함"이므로 **503(재시도 가능)** 으로 내보낸다. 402 로 내리면 이미 결제한 사용자가 결제창을 다시 본다.
- 증빙은 `requestId` 에 묶인다. 생성이 실패하면 **같은 requestId 로 재시도**해야 추가 결제 없이 결과를 받는다. 그래서 실패·중단된 시도(`released`/`blocked`)는 409 로 잠그지 않고 다시 연다.
- 초융합은 결제보다 **선착순 마감 검사를 먼저** 한다. 결제 후 마감을 만나면 자동 환불 경로가 없다.

1. 프론트가 결제 가능한 featureKey와 사용 의도를 Worker에 보낸다.
2. `worker/lib/payment-service.js`가 명시적 결제 방식별 정책을 판단하고, `worker/routes/billing.js`는 HTTP 어댑터로 요청을 전달한다.
3. 결제창은 `이용권으로 구매`, `단건 결제`, `월정석`을 함께 보여야 한다.
4. 사용자가 `단건 결제`를 선택하면 V2 `worker/payments/index.js`(`POST /api/payments/prepare`, `/api/billing/checkout` 도 같은 어댑터)가 PortOne 주문을 준비한다. 구 `/single/start` 는 닫혔다(410).
5. `단건 결제`와 `월정석` 경로는 이용권 DB를 조회하거나 이용권 방식으로 자동 전환하지 않는다.

### 꿀단지 이용권 상품 구매 정책

- 꿀단지 이용권 상품 자체는 `단건 결제`(원화 PG)로만 구매할 수 있다. 보유 월정석은 이용권 구매 수단이 아니다.
- `/api/payments/subscription/prepare`와 `/api/payments/subscription/confirm`은 `monthly_credit` 및 월정석 별칭 요청을 `SUBSCRIPTION_MONTHLY_CREDIT_UNSUPPORTED`로 거부한다.
- 월정석은 유료 기능 이용과 서버가 별도로 허용한 소비 흐름에만 사용하며, 이용권 구매 UI에는 구매 선택지로 노출하지 않는다. 이용권 가격·환불 정책은 변경하지 않는다.

## 결제 검증 흐름

1. PortOne 결제 완료 후 클라이언트 confirm 또는 webhook이 Worker로 들어온다.
2. V2 `confirmOrder`(`worker/payments/index.js`)가 `verifyPgPayment`(`worker/payments/pg.js`)로 PortOne REST 를 **재조회**해 결제 상태·금액(`amount.total`)·통화·paymentId(=주문 ID)·storeId·channel 을 대조한다. 클라이언트가 준 금액·상태는 쓰지 않는다. 사용자 확정·웹훅·재조정 크론·웹훅 재생이 모두 이 경로로 합류하며 `__tests__/worker/payments-v2.db-pg.test.js` 가 고정한다.
3. webhook signature 는 `worker/payments/webhook.js` `verifyWebhookSignature`(Standard Webhooks `webhook-signature`)로 검증한다. `worker/index.js` 가 `POST /api/payments/webhook`(별칭 `/api/webhooks/portone`)을 V2 로 넘기며, 구 라우터에는 `POST /webhook` 등록이 없다.
4. 금액은 클라이언트 값을 신뢰하지 않고 server registry 또는 policy 상수와 대조한다.
5. 멱등성은 `idempotencyKey`, `merchantUid`, `impUid`, request id 계열 필드로 방어한다.
6. V2 확정(`worker/payments/pg.js` `verifyPgPayment`)은 PortOne 재조회 응답에 `storeId` 가 **있을 때만** `PORTONE_STORE_ID` 와 대조해 다르면 422 `STORE_ID_MISMATCH`(주문 FAILED, `failureStage:"pg-verify"`)로 막고, 없으면 통과시켜 `rawPortOne.storeIdCheck` 에 `"matched"`/`"absent"` 만 남긴다. storeId 값은 시크릿 분류라 오류·요약·로그에 싣지 않는다. 구 경로(`worker/routes/payments.js` `extractPortOneStoreId`)는 HTTP 로는 닫혔고(`/single/complete` 410) 재조정 크론의 `settleSinglePaymentForReconcile` 만 쓴다. 거기서는 응답에 없어도 불일치로 본다.
7. 같은 확정에서 `channel.key` 도 **있을 때만** 허용 목록(`portoneChannelKey`·`portoneKakaopayChannelKey`)과 대조해 다르면 422 `CHANNEL_MISMATCH`, 없으면 통과시켜 `rawPortOne.channelCheck` 에 `"matched"`/`"absent"` 만 남긴다. PayPal 은 storeId·channel 이 모두 **필수**다(`portonePaypalChannelKey`). 있을 때만 대조하는 현행은 의도된 선택이며(`payments-v2.db-pg.test.js` 가 고정), 엄격 모드는 `absent` 비율을 실측한 뒤 결정한다(미착수).

## 결제 성공 후 권한 반영 흐름

- 브라우저 정본은 `js/core/payment-service.js`다. React `app/_lib/billing-client.ts`, 정적 홈, 독립 외부 페이지는 이 facade를 통해 결제 명령과 하나의 결제창을 사용한다.
- 모든 성공 방식은 `PaymentSuccessEvent` 하나로 수렴한다. 필드는 `operationId`, `requestId`, `productId`, `featureKey`, `profileId`, `method`, `accessGrant`, `unlockMap`, `monthlyBalance`, `snapshotPatch`, `completedAt`으로 고정한다.
- 성공 응답은 AccessStore, 인증 store, Snapshot, 잠금 맵과 월정석 잔량에 동기 반영한다. 성공 직후 entitlement GET은 호출하지 않으며, idle 시점의 사용자별 single-flight Snapshot 동기화만 허용한다.
- 영구 unlock: 결제 수단과 무관하게 `ContentEntitlement`의 `grantType:"permanent_unlock"` 한 곳에 기록. `User.unlockedFeatures`/`paidFeatures`는 기존 데이터 읽기 호환 전용
- 회당 결제: `PaidExecutionRecord`, 상담별 collection, `Payment` 상태 갱신
- 월정석: 이벤트 재화이지만 정식 결제 수단이다. `worker/lib/payment-service.js`가 `profileSubscription.membershipCreditLots[]` FIFO 차감, `PointHistory`, `MonthlyCreditLedger`, `ContentEntitlement`, 멱등 기록을 하나의 Mongo 트랜잭션으로 커밋한다. 트랜잭션을 사용할 수 없으면 차감 전에 `MONTHLY_ATOMIC_UNAVAILABLE`로 실패한다.
- 이용권: `profileSubscription`의 tier/expiry/limit/policy를 기준으로 무료 커버
- PDF/AI 상담: 결제 또는 access grant 후 실제 생성 수행

## 이용권/상품별 접근 권한

- A. 잠금 콘텐츠: registry의 `accessModel:"unlock"` 대상은 단건 결제·월정석·이용권 중 어떤 방식으로 처음 열어도 영구 해금되어 재열람 가능
- B. 회당 결제: 매번 새로 생성/분석되는 상담. 예: AI 상담, 타로 premium, 궁합 AI
- C. 무료: registry에 등록되지 않은 기본 기능
- 십이지신 천운 타로(`tarot-year-fortune`): 신규 단건 결제 기준 100 내부 단위 / 10,000원. 완료된 연간 결과는 `PaidExecutionRecord`에 저장되어 같은 연도 재조회가 가능하며, 기존 구매 기록은 변경하지 않는다.
- D. 프로필 카드 추가/수정/삭제: 건당 1,000원 또는 월정석 100(코인 10), 첫 카드 무료. 2026-10-10 인하: 5,000원(코인 50 · 월정석 500) → 1,000원(코인 10 · 월정석 100). 해금이 출생정보(birth) 단위로 묶여 프로필을 수정·재생성해도 기존 구매를 우회할 수 없게 되었기 때문이다. 이용권 결제 불가. React와 정적 화면 모두 브라우저 Payment Service를 통해 `DIRECT_KRW` 또는 `MOONLIGHT_STONE` 명령을 먼저 완료하고, 프로필 route는 해당 결제 증거만 소비한다. family 무료는 결제가 아니라 정책 layer 0원 처리
- E. 음악 다운로드: 재생은 무료, 다운로드는 구매 UX gate

정본은 `docs/payment-policy-content-access.md`와 `worker/lib/paid-feature-registry.js`다.

## 환불/취소 관련 코드 위치

- 결제 취소/환불 공유 core: `worker/lib/payment-refund.js`
- 관리자 주문/환불 API: `worker/routes/admin-orders.js`, `worker/routes/admin.js` 확인 필요
- 결제 취소·환불 route: 구 `worker/routes/payments.js` — `/cancel`(사용자 본인), `/single/cancel`(관리자 전용). 웹훅·확정·재조정은 V2(`worker/payments/`)다.
- 🔴 환불 정책 기록(2026-10-13, 사용자 결정 "현행 허용 유지"): 구 `POST /api/payments/cancel` 은 소유자 본인이 취소 가능 상태(단건 구매 `digital_content`/`single_purchase` 는 `success`·`fulfilled`·`processing`·`pending`, 그 밖은 `success` 만)의 결제를 **결과를 열람·생성한 뒤에도** 취소·환불할 수 있게 둔다(부분 취소는 `cancelAmount` ≤ 결제액). `processing`·`pending` 은 PortOne 조회로 승인 여부를 확인한 뒤에만 쏜다. 권한은 `revokeSinglePaymentContentAccess` 로 회수되지만 이미 생성·저장된 결과는 남는다. 전달 여부 차단(`resolvePaidResultDelivery`)은 `/report-failure` 의 자동 환불에만 걸려 있다. "소비 후 환불 불가"로 바꾸려면 `/cancel` 에 같은 전달 확인과 상태 CAS 가 필요한 환불 정책 변경이라 별도 승인 사항이다(`worker/routes/payments.js` 는 동결 상한 3801줄이라 줄 수에 주의).
- 월정석 lot 복구: `worker/lib/monthly-credit-store.js`
- 관리자 마케팅 지급: `POST /api/admin/monthly-credits/grant` — 관리자 인증과 `ADMIN_MONTHLY_CREDIT_GRANT_ENABLED` 플래그가 모두 필요하며, 기존 잔액에 신규 30일 lot을 누적하고 `MonthlyCreditLedger`에 `MONTHLY_CREDIT_GRANT` 원장을 남긴다.
- 권한 revoke: `revokeSinglePaymentContentAccess` in `worker/lib/payment-refund.js`
- 실패 reconcile: `worker/lib/payment-reconcile-task.js`, `npm run verify:payment-reconcile`

## 실패 시 복구 로직

- LLM 생성 실패: 각 AI route에서 차감분 또는 권한 복구 여부를 확인한다.
- 결제 성공/권한 미반영: `Payment.orderState`, `Payment.status`, `PaymentWebhookEvent`, `PaidExecutionRecord`, `ContentEntitlement`를 함께 본다.
- 월정석 실패: lot deduction/restore 기록과 `MonthlyCreditLedger`를 확인한다.
- 관리자 마케팅 지급은 결제가 아니며 이용권·단건 결제 정책을 우회하지 않는다. 동일 `idempotencyKey`는 계정별로 한 번만 지급되고, 지급분은 지급일 기준 30일 후 만료된다.
- PortOne webhook 실패: signature, event id unique index, webhook event 저장 여부 확인.
- pending 주문: reconcile cron 또는 `payment-reconcile-task` 경로 확인.
- 결제 후 미이행·PG 대조 실패 운영자 알림(10분 크론 `runPaymentsV2Reconcile` → `worker/payments/reconcile.js` `alertPaymentAnomalies`, 본문·발송 `worker/payments/fulfillment-alert.js`): A 미지급 = `status:"paid"`·결제 30분+·권한 없음(재지급과 같은 `unfulfilledClause`), 24시간 간격 최대 7회 / B 대조 실패 = `failed`·`failureStage:"pg-verify"`·30일 내·`AMOUNT_MISMATCH`·`CURRENCY_MISMATCH`·`PAYMENT_ID_MISMATCH`·`STORE_ID_MISMATCH`·`CHANNEL_MISMATCH`(`reconcile.js` `VERIFY_ALERT_CODES` 5종), 주문당 1회. 채널은 운영자 전용 `worker/lib/feedback-notify.js` `notifyOperators`(관리자 메일·Discord·Slack 웹훅)뿐이며 공개 텔레그램 경로는 쓰지 않는다. 표식(`metadata.fulfillmentAlert`·`metadata.verifyAlert`)은 전달 성공 후에만 찍고, 채널 미설정이면 `[pay-alert] unconfigured` 로그만 남는다. 재지급 실패마다 `metadata.fulfillmentAttempts` +1(재시도는 무제한 유지). 알림일 뿐 지급·환불을 하지 않는다.

## 십이지신 천운 타로 결과 저장

- 생성 API: `POST /api/tarot/reading` with `spreadType: yearly_twelve_card`
- 재조회 API: `GET /api/tarot/year/result?year=YYYY` 또는 `?resultId=...`
- 저장 상태: `generating` → `completed`; 저장 실패는 `generation_failed`와 `retryEligible`로 기록한다.
- 결과 생성은 결정론적 카드 엔진이며 실제 LLM 호출을 사용하지 않는다.

## “결제는 되었는데 이용권이 반영되지 않는 문제” 추적 파일

1. `worker/payments/index.js`·`pg.js`·`webhook.js`·`reconcile.js`(V2 정본), 구 라우터 `worker/routes/payments.js`(`/me`·`/cancel`·`/report-failure`)
2. `worker/routes/billing.js`
3. `worker/lib/portone.js`
4. `worker/lib/payment-reconcile-task.js`
5. `worker/lib/profile-limits.js`
6. `worker/lib/monthly-credit-store.js`
7. `worker/lib/content-unlocks.js`
8. `worker/lib/models.js`
9. `app/_lib/billing-client.ts`
10. `js/core/checkout-entry.js`
11. `js/core/pass-verdict.js`

확인할 DB collection:

- `payments`
- `paymentwebhookevents`
- `point histories` 또는 `pointhistories`
- `monthlycreditledgers`
- `contententitlements`
- `paidexecutionrecords`
- `users.profileSubscription`
- `check_key_funnel_events` 또는 `CheckoutFunnelEvent` 실제 collection명 확인 필요

## 절대 건드리면 안 되는 부분

- 실제 PortOne 운영 결제 실행
- 운영 결제 취소/환불
- 운영 DB 직접 쓰기/마이그레이션
- `worker/wrangler.toml` binding/route/secret 정책 변경
- 이용권/월정석/단건 결제 우선순위 변경
- 명시적인 `MEMBERSHIP_PASS` 선택에 대한 서버 이용권 검증 제거
- `paymentMode:"DIRECT_KRW"` 하드코딩으로 월정석/이용권 옵션 제거
- 프로필 카드 관리 수수료의 passExcluded 정책 우회

## 테스트 원칙

- 결제는 mock 또는 sandbox만 사용한다.
- 실제 카드 결제, 운영 webhook replay, 운영 취소/환불은 사용자 승인 후 1회 한정으로만 가능하다.
- DB 쓰기 검증은 test DB 또는 mock DB만 사용한다.
- 실행 가능한 기본 검증:
  - `npm run verify:billing-pass-policy`
  - `npm run verify:portone-single-payment`
  - `npm run verify:paid-gate-ui`
  - `npm run verify:payment-choice-parity`
  - `npm run verify:checkout-pass-card`
  - `npm run verify:paid-feature-billing-policy`
  - `npm run verify:ai-prompt-billing-policy`
  - `npm run verify:payment-reconcile`

## Pass tier and purchase policy (pass-purchase-v2)

- `profileSubscription` is the canonical entitlement. Legacy fields are read-only compatibility data and never elevate the canonical tier.
- Conflicting active legacy entitlements fail closed with `LEGACY_ENTITLEMENT_CONFLICT`.
- `standard`, `premium`, and `vvip` feature access uses the shared 30/50/100 coin limits. Family is feature access only and is never a payment substitute.
- `pass`, `subscription`, `bundle`, and `family` products require direct `pg` checkout on the web. `monthly_credit`, pass, entitlement, family, coin, balance, and credit methods cannot purchase pass-like products.
- Server checkout preparation and confirmation must call `validatePurchasePolicy`. Client fields such as `coveredByPass` and `userEntitlement` are untrusted.
- In the Android app, pass SKUs (`cd_pass_*_30d`, Play `inapp`, 앱가 = 웹가) are purchased through Google Play Billing (`worker/routes/app-store.js` intent → verify → consume) and grant `profileSubscription` the same way the web pass does. Re-enabled 2026-09-03 (the 2026-08-02 `PASS_PURCHASE_CHANNEL_DISABLED` block was not the intended policy). Content SKUs remain a separate policy surface.
- Policy implementation: `worker/lib/entitlement-policy.js`; audit events are written through `writeSecurityLog` without payment credentials or raw personal data.

## Unlock state and shop read separation

- Lock UI hydration uses one complete `GET /api/me/access-state?profileId=...` snapshot after login and after an explicit profile change. React, the main static shell, and standalone static consumers read the same `CodeDestinyAccessStore` projection.
- The complete snapshot reads the authenticated user document once and `ContentEntitlement` once. Registry-confirmed **account-scoped** unlock keys in legacy `User.unlockedFeatures`/`paidFeatures` remain read-compatible (birth-scoped keys are never read from those arrays — see "Birth-scoped permanent unlocks"); hot-path `PointHistory.distinct` and Payment scans are not used. Requested `profileId` takes precedence over a previously stored profile id.
- `/api/access/unlocks` remains a read-only compatibility/status route. It is not the normal display hydration source and must not be called per card or per render.
- `GET /api/access/unlocks` is read-only. Legacy `includeBackfill=1` and `backfill=1` are accepted as compatibility inputs only and must not run `PointHistory`/`Payment` scans or write `ContentEntitlement` records during a normal lookup.
- Legacy entitlement repair must run through an explicit backfill/reconcile path, not through page-entry GET requests.
- The points shop initial summary uses one in-flight `GET /api/payments/me?view=shop` request per page entry. It reuses the auth-loaded user snapshot for pass and monthly-credit state and defers payment, point-history, and monthly-credit-ledger reads to the dedicated history surface.
- Static shell moonlight balance hydration uses the compact `/api/billing/balance?moonlightStone=1` path only. It must not call `/api/payments/me` as an automatic balance fallback during page entry.
- Monthly-credit and legacy coin balance reads are reserved for payment/store entry and explicit payment refresh flows.
- The client unlock map and shop summary are display state only. Server-side content access checks, pass purchase policy, payment confirmation, and post-payment entitlement writes remain authoritative.
- A DB lookup failure must never grant access or authorize a deduction. The read-only shop summary may return `200` with `degraded:true`, `source:"token"`, and `degradedMonthlyCredits:true`; its placeholder balance is not authoritative and the client must keep the last verified display snapshot instead of treating that placeholder as a real zero.

## Verified pass snapshot and checkout recovery

- A recent successful `/api/me/access-state` bootstrap hydrates the shared pass, monthly-credit, account unlock, and current-profile unlock snapshot for `standard`, `premium`, `vvip`, and `family`. Unverified or expired local auth data must not grant access.
- A last-known-good pass or unlock snapshot survives transient Mongo failures. An authenticated display read may return `200 + degraded:true + authority:"none"`; this must not be interpreted as logout or an empty authoritative snapshot.
- A verified payment response carries `unlockGrant`. `CodeDestinyAccessStore` v4 applies it in the same frame, stores confirmed grants without TTL by user/profile, shares them with other tabs, and performs one background reconciliation. Only an explicit versioned `revokedFeatureIds` response may remove a confirmed grant.
- `401` is an authentication result only after the auth client has attempted its refresh flow. `403` and `404` are permission/profile results and must not clear the login session or last-known-good unlock snapshot.
- Snapshot coverage is an optimistic read path only. Family premium-quota decisions, monthly-credit deduction, PortOne order creation, payment confirmation, and entitlement writes remain server-authoritative.
- A fresh verified Snapshot may keep the existing immediate-pass UX at paid-entry. Once the user explicitly chooses `MEMBERSHIP_PASS` inside a payment-choice modal, every renderer must call the server-final pass command without a Snapshot fast-path: `pass_applied` or `already_unlocked` continues without a PG order, only an explicit `payment_required`/402 may open the pass shop, and timeout/5xx/degraded keeps the modal open for retry.
- That modal's existing pass-checking UI first waits for the shared authenticated-session single-flight to settle (including a safe cookie refresh when needed), then sends the server-final `MEMBERSHIP_PASS` command. A transient or unresolved auth check is not `payment_required`: keep the modal open with retry guidance. This preparation does not add an automatic payment POST retry.
- An explicit `DIRECT_KRW` choice must create exactly one PortOne order after the click and must never be converted to pass access. Only an already persisted permanent unlock may stop a duplicate purchase.
- Only explicit `MEMBERSHIP_PASS` requests apply pass coverage. `standard`, `premium`, and `vvip` reads do not synchronously update `User` or create `PointHistory`; metered `family` quota and permanent unlock persistence remain synchronous and server-authoritative.
- Opening the payment-choice modal may preload the PortOne SDK and `/api/payments/config` GET, but it must not POST `/api/billing/checkout`. Payment POST requests are not automatically retried after network, 503, or token-refresh failures.
- Billing-to-payments delegation may reuse authentication verified from the same original request. Payment route security, minor restrictions, server pricing, provider verification, and idempotency checks must still run.
- `GET /api/payments/me?view=shop` may use a cryptographically verified access-token identity when the canonical user read is temporarily unavailable. This fallback is read-only and cannot create an order, deduct monthly credits, grant an entitlement, or revive a withdrawn account once Mongo is available again.
- Mongo operation admission may shed excess display reads, but a lone timed-out driver operation must reset its dead pool. Deferring reset until an already-hung promise settles can pin an isolate in a permanent 503 loop; concurrent healthy operations remain protected and repeated failures retain the forced-reset escape hatch.

## Server payment command boundary

- `worker/lib/payment-service.js` is the server payment domain entry point. Its command contract is `executePayment({ method, productId, featureKey, profileId, requestId, priceQuoteToken })`; HTTP routes and PortOne code are adapters around that boundary.
- Payment method is selected before any pass lookup. Only an explicit `MEMBERSHIP_PASS` command may synchronously query and validate membership-pass coverage. `MONTHLY` and `DIRECT_KRW` perform zero membership-pass reads.
- A verified snapshot may grant optimistic UI access immediately, but it cannot authorize monthly-credit deduction, a PortOne order, payment confirmation, or an entitlement write. Background reconciliation must not block the user flow.
- A new monthly payment commits the FIFO lot deduction, `PointHistory`, `MonthlyCreditLedger`, idempotency evidence, and `ContentEntitlement` in one Mongo transaction. If transactions are unavailable, the route returns `503 MONTHLY_ATOMIC_UNAVAILABLE` before committing any write. If the entitlement write fails, the transaction aborts and returns `503 MONTHLY_ATOMIC_WRITE_FAILED`.
- The former deduct-then-restore compensation path is not a valid payment-write fallback. Restore remains available only for explicit refund/recovery workflows backed by existing evidence.
- An explicit `DIRECT_KRW` command does not re-check membership-pass coverage. Any PDF pass discount must arrive as a short-lived server-signed `priceQuoteToken` issued by the explicit pass-validation command.
- A card-confirm transport or provider 5xx after approval is preserved as `503 PENDING_CONFIRMATION` with the same order identity. Clients must not automatically POST confirm again or encourage a second payment; recovery/reconciliation reuses the existing order evidence.

## Browser payment command boundary

- `js/core/payment-service.js` owns browser command single-flight, optimistic Snapshot pass, the single payment-window renderer, and the success reducer. UI components may render labels and collect choices but may not own payment policy or POST retry loops.
- The in-flight key includes the stable request identity. React Strict Mode, hydration, duplicate provider mounts, and modal re-clicks therefore share the same promise instead of issuing duplicate commands.
- A Snapshot-confirmed pass returns a synthetic grant immediately. The same request may schedule one non-blocking verification; a 503 from that background read does not revoke the already verified last-known-good Snapshot.
- Balance fields are emitted only when the success payload contains an authoritative finite balance. Pass and card success without a balance must not reset the AuthStore monthly balance to zero.

## Unified access-state Snapshot

- `GET /api/me/access-state` is enabled by default in every runtime; `ACCESS_STATE_ENABLED=false` is an emergency disable only. Login/bootstrap consumers use its existing user-scoped single-flight instead of mounting separate pass, monthly-balance, entitlement, and profile probes.
- The response includes the active pass, canonical unexpired monthly lots/balance, current profile, `ContentEntitlement` grouped by profile, product ownership, `unlockMap`, `lockMap`, and `entitlementVersion`.
- The static home alone requests `GET /api/me/access-state?include=guardian`. A successful optional Guardian read is returned as `freeUsage.guardian` and participates in `versions.accessStateVersion`/ETag. A Guardian-only query failure returns `freeUsage.guardian.degraded=true` without downgrading the authoritative entitlement snapshot or inventing a zero balance.
- The access-state single-flight key is the locally JWT-verified user id plus requested profile and include set. It is installed before the authenticated user DB lookup, while every later sequential request still performs the canonical auth check. Failed promises and partial Guardian snapshots are not cached.
- Only the current profile plus user-scoped entitlements are projected into the active `unlockMap`. Entitlements for other profiles remain in `profileEntitlements` and never unlock the current profile by accident. For birth-scoped keys only `BIRTH` rows matching the current profile's birth count; user-scoped rows do not.
- `CodeDestinyAccessStore` may read this Snapshot first, preserve a verified stale read during a transient failure, and apply optimistic success patches. It cannot deduct monthly credits, create orders, or grant server authority.
- `/api/billing/coin-gate` remains an explicit server command after the user selects `이용권` or `월정석`; it is not part of snapshot hydration. Static membership commands prepare auth before sending one POST and do not replay that POST after a 401. Fresh snapshot balances are reused for display, while `fresh=1` remains limited to explicit refresh or completed payment/use reconciliation.

## Birth-scoped permanent unlocks (2026-10-10)

- Permanent unlocks for keys in `BIRTH_SCOPED_UNLOCK_FEATURE_KEYS` (`worker/lib/paid-feature-registry.js`) are identified by `userId + birthKey + contentKey`. `birthKey` is computed server-side from the account's saved `ProfileCard` birth (date, time, time-unknown, calendar type incl. leap month, gender) by `worker/lib/birth-key.js`; name, place, and profileId are excluded. Request-body birth data is never part of the identity.
- Every grant path (coin-gate, pass, monthly, PortOne single payment, payments V2, Google Play intent/verify, admin/backfill) resolves the identity through `resolveBirthUnlockIdentity` before any deduction or payment window. Missing profile → `400 MISSING_PROFILE_ID`; profile not owned by the account → `403 INVALID_PROFILE`; both carry `requiresProfile:true`. `section_compat` also requires an owned `partnerProfileId`.
- Rows are written as `scope:"BIRTH"`, `profileId:"birth:<birthKey>"` with `birthKey`/`purchaseProfileId` (and partner fields). Orders store `pricingSnapshot.birthKey` so the grant follows the birth that was priced, not a birth edited mid-checkout. The synthetic profileId is never returned to clients.
- Readers decide per requested profileId via `hasPaidUnlockForProfile` / `findActivePaidContentUnlock`. `User.unlockedFeatures/paidFeatures` are never evidence, and new `USER`/`__user__` rows are not written for birth-scoped keys (the arrays are still written for revertability). Editing a profile's birth relocks; reverting reopens.
- **Legacy rows are grandfathered (2026-10-11).** Code never writes `USER`/`PROFILE` rows for birth-scoped keys, so any ACTIVE such row predates the switch and stays open: `scope:"USER"`/`profileId:"__user__"` opens on every profile of the account (also with no saved card, and `resolvePaidContentAccess` returns `already_unlocked` before asking for a profile, and payments V2 moonstone/pass-check run `findLegacyBirthUnlock` before deducting, so no re-charge); `scope:"PROFILE"` opens on that profileId only, even after its birth is edited. The snapshot also exposes `legacyAccountUnlockedFeatureIds`/`legacyProfileUnlockedFeatureIds`; the browser treats only the server-provided account list (`window.cdIsLegacyAccountUnlockKey`) as account-wide. Accepted residual risk: a legacy PROFILE card can be re-dated to read another birth; `handleUpdateProfile` logs `legacy_profile_unlock_birth_edit` (console + security log) but does not block. Old rows may lack `featureKey`; derive it from `contentKey`. This must ship before production promotion.
- Content routes compute from the saved `ProfileCard` birth, not the request body. Saved `/records/` results stay free to reopen.
- Clients never write or read birth-scoped keys in account-level storage (`cd_tile_locks`, `unlockedFeatures`). Only two profile-tagged caches remain: the access-store snapshot `cd_access_store_v4::<userId>::<profileId>` (fresh for 60s, discarded when `birthScopePolicy` differs) and the `cd_verified_unlock_grants_v1` grant ledger (72h; birth-scoped keys are trusted only for the same profileId). Both are used only for that profileId, are overwritten by the server response, and are cleared on a birth edit. The server response for the current profileId is authoritative; returning to a previous profile from a fresh cache dispatches `cd:unlocks-changed {source:"access-store-context"}` so gates redraw.
- **Retention guarantee:** an unlocked birth-scoped item stays open across reloads, profile switch-and-return, new devices, and re-login because the evidence is the server `BIRTH` row. It relocks only when that card's birth is edited (reverting reopens) or the purchase is refunded.
- Existing purchases are never dropped. `scripts/migrations/20261010-birth-scope-unlocks.mjs` (dry-run default; `--apply`, `--create-index`, `--check`) copies them to BIRTH rows using the purchase profile's current birth and leaves originals untouched. Evidence lookup covers canonical keys, `_`/`-` variants, `PAID_FEATURE_KEY_ALIASES`, and `:suffix` (yearly) keys. Refunds remove only their paired deduction (the deduction's own refund flag, then the refund's link id such as `refundForPointHistoryId`/`sourceTransactionId`, then the same `requestId`; an unpaired refund offsets only the latest deduction of that key). Grandfathered legacy rows (all USER rows; PROFILE rows with a live card but incomplete birth or a compat partner) produce no claim and are counted as `grandfathered`; evidence already covered by such a row is counted as `claimsCoveredByLegacyRow`. Remaining evidence whose purchase profile is unknown (deleted profiles, compat rows whose card is gone, account-array or usage-only keys) is marked `birthScopeExcludedAt` and copied to `BirthScopeLegacyClaim` (`birth_scope_legacy_claims`, one per source, rerun-safe) for profile-selection grant: no refund, one birth. `npm run verify:birth-scope-migrated-user -- --db <name>` samples migrated rows read-only. It must be applied to production before production promotion.
- Paid orders created before the switch carry no `pricingSnapshot.birthKey`. When their saved profile still exists they are granted with the profile's **current** birth. When the profile is missing or deleted the grant is held, not refunded: the legacy single-payment path and Google Play leave `failureCode:"delivery_failed_manual_review"`, and the V2 regrant cron marks the same code (`failureStage:"birth_profile_required"`) on `MISSING_PROFILE_ID`/`INVALID_PROFILE` instead of retrying forever. Confirm responses keep `GRANT_PENDING` and add `profileSelectionRequired:true`; the legacy 202 no longer claims access was granted.
- Held orders are resolved by the user: `GET /api/payments/birth-profile-pending` lists them and `POST /api/payments/birth-profile-pending/:id/claim {profileId, partnerProfileId?}` grants a `BIRTH` row for the chosen saved profile, then clears the marker (`worker/payments/birth-profile-claim.js`). The first chosen birthKey is reserved on the order so one order never grants two births. Migrated `BirthScopeLegacyClaim`s appear in the same list as `orderId:"legacy-<claimId>"` and go through the same claim route, granting a `source:"BACKFILL"` row whose `mergedOrderIds` keep the original order/payment ids (so a later refund revokes it). Admins filter held orders with `/api/admin/orders?failureCode=delivery_failed_manual_review`; `scripts/audit-birth-scope-pending-orders.mjs --db <name>` counts them read-only.

## Feature route boundary

- AI and profile feature routes consume the access grant produced by the billing Payment Service. They do not import `consumeMonthlyCreditLots` or create a `MONTHLY_CREDIT_SPEND` ledger.
- A legacy monthly request without a billing grant fails closed with `PAYMENT_ACCESS_GRANT_REQUIRED` or the existing payment-required response. It must not inspect a balance and deduct locally.
- Refund and recovery paths may read spend evidence and create an idempotent restore/grant ledger, but those operations are not new payment execution and remain evidence-bound.
- `npm run verify:payment-service-boundary` fails when a UI screen calls coin-gate outside the compatibility adapters, or when a feature route reintroduces a direct monthly lot deduction/spend-ledger write. It runs in CI: the `Verify payment and auth boundaries` step of `.github/workflows/pr-ci.yml` (promoted from the shadow lane on 2026-09-13).

## International payment market gate

- Market availability is decided by `lib/market-policy/market-policy-registry.js`, not by UI locale, browser language, birth place, IP country, or current location.
- `languageLocale` never changes `marketCode`, `billingCountry`, `paymentCountry`, `taxCountry`, `settlementCurrency`, `displayCurrency`, legal jurisdiction, refund policy, or international-transfer notices.
- A market can expose live payment only when it is enabled, has an approved legal pack, has confirmed payment processor support, has a supported settlement currency, and has no legal/tax/native-review launch blocker.
- Legal packs in `LEGAL_REVIEW_REQUIRED`, `DRAFT`, `MACHINE_TRANSLATED`, or other non-approved states must not be used for live overseas payment.
- The current service product wording remains `이용권`, `월정석`, and `단건 결제`. Do not add user-facing claims for auto-renewal, free trials, subscription-cancellation rights, unlimited access, lifetime access, or guaranteed fortune/AI outcomes unless the product and legal review are separately approved.
- IP country, Cloudflare country, and PG billing country can be used only as risk or reconciliation signals according to the registry priority; they must not silently override the user's explicit payment-country selection.
- Region gating (`worker/payments/region-policy.js`: a non-KR `request.cf.country` allows PayPal only) is an exposure policy, not an amount-integrity boundary (recorded 2026-10-13). It is applied only while an order is prepared, it lifts when `cf.country` is absent, and a Korean VPN passes it. The `verifyPgPayment` checks (paymentId, status, `amount.total`, currency, storeId, channel) never depend on it.
- Overseas-issued card checkout (KG이니시스 해외카드 파라미터) is a server decision, closed by default: `worker/payments/foreign-card-policy.js` `canUseForeignCard` (flag `FOREIGN_CARD_ENABLED` exactly `"1"` → logged-in user → product table → `card_general` only; `billingCountry` is accepted but never used). `/prepare` and `/subscription/prepare` store the decision on the order once (`Payment.foreignCard`, `$setOnInsert`) and respond `order.foreignCard` narrowed by `narrowToOrderSnapshot`: an order created while closed stays `ORDER_SNAPSHOT_CLOSED`, and turning the flag off closes open orders immediately. `POST /orders` keeps `foreignCard: null` (closed).
- The client attaches the Inicis overseas-card window parameter (`P_RESERVED: ["global_visa3d=Y"]`) only when that server decision is open: `js/core/checkout-entry.js` `portoneBypass(decision)` returns `undefined` unless `decision.offered === true` (no argument, `null`, `{}`, `"true"`, `1` → nothing sent). The static shell `_cdRunDirectKrwCheckout` and `/points` pass `order.foreignCard`; `js/destiny-profile.js` still calls it without an argument (always closed) until the flag-ON preparation rotates its cache pin through the payment-freeze procedure (`docs/payment/inicis-overseas-card/02-overseas-card-implementation.md`).
- Application facts for the KG이니시스 overseas-card add-on (phase 1: architecture, policy, product scope, authentication, fulfillment evidence, support, personal data, test results, application answers) live in `docs/payment/inicis-overseas-card/` 01–09. They record verdicts (`OWNER INPUT REQUIRED`, `PG APPROVAL REQUIRED`, `LEGAL REVIEW REQUIRED`) and do not authorize turning on `FOREIGN_CARD_ENABLED`.

## Mobile fortune entry read policy

- The mobile “모든 운세” overview does not mount the feature preview dialog until the user opens a card. Closing the dialog removes it after the exit animation, and the original trigger remains the focus return target.
- On mobile, closed fortune collections keep metadata and viewport placeholders only. A real card is mounted when its placeholder intersects the viewport or when the user explicitly opens it from a favorite/recent entry. Feature components outside the viewport must not start effects or data requests.
- The overview loads the Worker-backed bulk pricing catalog only when the overview is explicitly opened. Cards, the preview sheet, and payment UI consume the same canonical `featureKey` snapshot; a missing price disables the paid CTA instead of displaying a client fallback.
- Unlock reads use a user-and-profile single-flight cache key. Page/provider mount, sheet close, and an ordinary card render do not trigger `/api/access/unlocks`; login bootstrap, profile change, and verified payment reconciliation use the complete access-state endpoint.

## Legacy COIN 차감 제거와 호환성 경계

- 신규 콘텐츠 해금과 신규 결제에서는 `User.points`를 차감하지 않는다. 이용 가능한 결제 방식은 `이용권`, `월정석`, `단건 결제`다.
- 호환성을 위해 `/api/billing/coin-gate`와 레거시 fortune/daehan 경로 이름은 유지하지만, `paymentMode=COIN`, `forceDeduct`, 결제 방식이 없는 구형 요청은 `PAYMENT_REQUIRED`로 fail-closed 처리한다.
- 차단 응답에는 `legacyCoinDisabled: true`, `blockedPaymentMode: "COIN"`, 현재 결제 선택 정보가 포함되며, 차단 경로에서 포인트 조회·차감·신규 `PointHistory` 생성은 하지 않는다.
- 기존 `ContentEntitlement`, `User.unlockedFeatures`, `PointHistory`, `daehan_purchases` 및 과거 결제 기록은 삭제하지 않는다. backfill·환불·보상 복구는 과거 거래 증거가 있을 때만 읽기 호환으로 유지한다.
- 신규 영구 해금 인덱스는 `scripts/migrations/20260804-add-permanent-unlock-index.mjs`로 별도 적용한다. 기존 문서를 backfill하거나 삭제하지 않으며 운영 실행은 별도 승인이 필요하다.
- `worker/lib/db.js` 가 `autoIndex:false` 라 모델의 `index(...)` 선언은 인덱스를 만들지 않는다. `content_entitlements` 유니크 인덱스 3종의 확인·생성 절차는 `docs/content-entitlements-unique-indexes-2026-10.md` 에 있다(2026-08-16 실측: 앞 둘은 존재, 셋째는 미확인).
- 메인 셸과 일반 잠금 상태 조회는 `/api/access/unlocks` 또는 entitlement 전용 조회를 사용한다. 월정석/레거시 잔액 조회는 결제 선택창과 명시적 결제 갱신에서만 수행한다.

## 운세 플래너 예외

- `/fortune-planner`와 legacy `/luck-sync-diary`는 운기·기일 다이어리의 무료 후속 기능이다. 이 경로에서는 entitlement, 이용권, 월정석, 결제 이력, 무료 체험 및 PG 분기를 조회하거나 차감하지 않는다.
- 이 예외는 플래너 전용이다. paid-feature registry와 다른 유료 운세의 이용권·월정석·단건 결제 정책에는 적용하지 않는다.
