# 네오 진로 지도 주문·제공 구현 계약

판매 활성화 문서가 아니다. 신규 판매는 꺼져 있고, 정책 시행·보관기간·정보주체/보호자 확인 공급자 등의 차단 조건을 해결하기 전에는 새 개인화 주문을 받지 않는다. 이미 확정된 주문의 재처리·열람·환급에는 판매 설정을 적용하지 않는다.

## 공통 연결

- `worker/index.js`: `/api/neo-education/` → `handleNeoEducationRoutes`; `/intake/*`는 개인정보 담당 라우터로 먼저 분기. 정기 작업 → `recoverNeoEducationOrders`.
- `worker/yeongnyangi/queue.js`: `{neoEducationRequestId,userId}` 검증 후 `processNeoEducationOrder(env,userId,id)`. ID `ne-` + 32자리 소문자 hex. 중복 소비 허용, 영구 주문이 outbox. 소비 실패 재시도와 cron 재발행을 함께 사용한다.
- 공통 PG 주문 생성: `assertNeoEducationCheckout`를 호출하고 반환한 불변 견적을 `pricingSnapshot.neoEducation`에 저장. 정상 PG 확인/웹훅의 기존 권리 지급 완료 뒤 `enqueueNeoEducationPayment`.
- 구매내역 링크: `/neo-education/?orderId=<ne-id>`.
- 보관함 `/records/`: `neo_education_orders`의 소유 계정만 조회. 완료 원문은 `createNeoEducationOrderService(env).read(owner,id)`를 거쳐 반환. 별명/생성일로 구분하며 타 자녀/타 계정 식별자로 우회할 수 없다.
- 동의 철회: `stopNeoEducationSubjectOrders(env,owner,receiptId)` 호출. 완료건은 내용 삭제, 미제공건은 취소 및 원수단 환급 예약. `{more:true}`이면 cleanup 완료로 표시하지 않는다. 개인정보 공급자의 pending revocation 재처리와 연결한다.

## HTTP

모두 인증 후 POST JSON, 쿼리 문자열을 받지 않는다. `private, no-store` 및 `noindex, nofollow, noarchive` 응답.

| 작업 | 본문 | 응답 |
|---|---|---|
| prepare | `{input,method}` | 201 `{ok,id,orderId,quote}` / 판매중지 409 |
| fund | `{orderId}` | 기존 이용권/월정석 증빙을 먼저 복구, 신규 차감에만 판매 gate |
| status/read/retry/cancel/erase | `{orderId}` | 소유 주문 상태, read 완료 시에만 `result` |
| latest/list | `{}` | 최근 주문 또는 `orders`(최대100건) |

상태 필드: `orderId,state,stage,paymentConfirmed,nickname,createdAt,availableAt,firstViewedAt,retryAllowed,failure,cancel,refund`. 원본 프로필·생년월일·snapshot·동의 증빙 전문은 응답하지 않는다.

## 저장과 경합

`awaiting_payment → queued → generating → validating → persisted → completed`이며 마지막 상태의 `delivery.state=available`만 실제 제공으로 본다. `firstViewedAt`은 별도다. 시작/생성 완료/저장 성공만으로 환급을 막지 않는다. `persisted` 상태까지 취소 가능하며 원문 저장 후 접근 표시 실패는 원문으로 복구한다.

서버 주문은 소유자, 자녀 subject/profile, 입력, engine snapshot, 동의 revision, 정책 버전, 상품/input 버전, 금액/통화를 고정한다. SHA-256 bindingDigest를 PG 견적에도 보관하여 다른 입력/자녀 견적으로 바꾸지 못한다. 카드/카카오페이 공통 서버 PG 검증과 회당 구매 증빙을 재사용한다. 할인·Paypal·앱스토어 채널은 신규 기능의 명시 검증 전에는 받지 않는다.

각 처리자는 10분 lease와 고유 token으로 claim한다. 토큰뿐 아니라 lease 만료도 모든 단계/저장에 확인한다. 자동2회 후 수동1회, 총3회 상한이며 수동 재시도는 차감하지 않고 시도 횟수를 초기화하지 않는다. 생성 함수 내부 구조/의미 재생성 상한은 별도이므로 현재 최대 provider 4호출/attempt다. 모델 오류 원문·입력은 로그나 실패 필드에 남기지 않고 `timeout/validation/provider/generation/storage/consent` 범주만 보관한다.

동의 확인은 완료 저장/제공/열람/차감과 동일한 DB transaction에서 receipt에 conditional fence write한다. 철회가 먼저 쓰이면 늦은 transaction이 성공할 수 없다. 큐/소비자/브라우저 실패와 관계없이 서버 receipt의 거부가 우선한다. 실제 Mongo transaction과 네트워크 지연은 mock 테스트로 운영 검증을 대체할 수 없다.

미결제 주문 취소 뒤 PG가 늦게 성공해도 기존 주문의 취소 상태를 확인하여 환급 예약하고 생성을 시작하지 않는다. 이미 제공된 결과는 자동 환급 대신 별도 검토 안내를 반환한다.

## 환급·지표

원 PG는 실제 서버 조회 금액/통화/원주문/전액취소를 확인하고 공통 `claimRefund`, PortOne idempotency key, `settleRefund`, 권리 회수 경로를 재사용한다. PG 응답 유실 시 같은 취소를 무조건 반복하지 않고 현재 PG 상태를 재조회한다. 이용권/월정석은 원장 원증빙과 기존 멱등 복원 함수를 재사용한다. 외부 불확실 상태를 완료로 표시하지 않으며 증빙 불일치는 `refund_review`로 남긴다.

`cancellation.requestedAt`, `attempts`, `nextAt`, `refund.completedAt`을 보관한다. 법정 환급 기한의 영업일 계산 및 운영 담당자 알림은 별도 승인 정책/공통 운영 도구 연결이 필요하며, 이 구현이 법정 기한 준수를 입증하지 않는다.

`neoEducationFulfillmentMetrics(rows,now)`는 확정/미제공/실패/환급대기/접근가능/열람 수와 최장 미제공 경과(ms)만 반환한다. 이름·식별자·입력/생성본문은 지표에 없다. 전 주문 aggregation/운영 대시보드·경보 전송은 이 순수 함수를 만든 것만으로 배포 완료로 주장하지 않는다.

## 검증 범위

`npm run test:jest -- --runInBand __tests__/worker/neo-education-fulfillment.test.js`

테스트는 기존 메모리 DB의 실제 CAS/transaction 연산, 공통 PG confirm/서명 웹훅, 권리 지급/환급 및 원장 복원 로직을 실행한다. 외부 PG/LLM/동의 공급자와 저장 report 검증 경계는 명시 mock이다. 개인정보/명리/리포트 의미 검증 자체는 각 담당의 별도 테스트에서 검사한다. 실제 결제·운영 DB·실 LLM·운영 환급·실 브라우저를 호출하지 않았다.

## 운영 조회 추가 및 실행 결과 (2026-11-29)

`worker/neo-education/operations.js`의 `readNeoEducationOperations(env,deps)`를 기존 관리자 인증·권한 확인 뒤에만 연결한다. 컬렉션 count와 최소 시각 projection으로 전체 저장 상태의 수·비율·대기 경과를 계산한다. 개인 식별자/별명/원문/금액은 반환하지 않는다. `stalled.thresholdsMinutes`의 제공 대기 30분·환급 대기 60분은 운영 점검 기준이며 법정 기한이나 사용자 제공 예정 시간이 아니다. 운영 알림 전송·대시보드 실제 반영·실데이터 정합성은 별도 확인 대상이다.

일반 결제 경유 우회는 판매 활성화와 별개로 차단한다. 공통 payments의 moonstone/pass-check/moonstone-spend 및 billing의 coin-gate/deferred-register/deferred-apply에 이 상품을 넘겨도 차감·권리 확정이 실행되지 않는다. 전용 불변 주문 기반 fund/PG만 허용한다. 기존 deferred-cancel 회수 경로는 유지한다.

최종 실행: `npm run test:jest -- --runInBand --silent __tests__/worker/neo-education-payment-boundaries.test.js __tests__/worker/neo-education-fulfillment.test.js` → **2 suites, 29 tests passed**, 10.763초.

| 요구 시나리오 | 실제 검증 범위 |
|---|---|
| 정상 결제 | 공통 PG confirm에 mock 서버 증빙 전달, 원 구매권리/전용 enqueue 확인 |
| 브라우저 종료 | 클라이언트 없이 주문을 큐/cron으로 처리; 실제 브라우저 강제 종료는 미검증 |
| 재접속 | 별도 read/status 호출에서 같은 저장 원문 반환, LLM 재호출 없음 |
| 중복 웹훅 | 동일 서명 이벤트와 confirm 동시 실행, 회당 권리 1개 |
| 큐 등록 실패 | send 실패 뒤 durable paid row cron 복구 |
| LLM timeout | timeout 범주 저장, 자동 재큐와 전체 시도 상한 |
| 검증 실패 | 검증 경계 mock 실패 후 재시도/failed, 별도 의미 검증은 curation 테스트 |
| DB 실패 | 저장 실패·lease 재회수·오류 분리 |
| 저장 후 응답 유실 | commit 후 응답 유실, 저장 원문으로 재개하며 추가 생성 없음 |
| 자동/수동 경합 | 중복 수동 요청+cron+소비자, 횟수 초기화/추가 차감 없음 |
| 취소/완료 경합 | generating 취소 fence, persisted 동시 publication/cancel의 단일 승자 |
| 중복 환급/복원 | 원 PG 취소 응답 유실, 이용권·월정석 최종 상태 쓰기 실패 후 멱등 복원 |
| 판매 중지 후 열람 | prepare 409 상태에서도 기존 지급 원문 read 가능 |

추가 검증: 잘못된 PG 금액/통화/상태, 견적 bindingDigest 교체, 다른 소유자 조회, lease 만료 후 늦은 저장, 동의 철회 중 생성 중단, 취소 뒤 늦은 결제 확정, 미제공 지표 개인정보 비노출, 동의철회 중 원거래 증빙 불일치 시 내용 즉시 삭제+cleanup 대기, 신규 판매가 열렸다고 가정해도 공통 차감 우회 차단.

## 결제 재개·지표 보완 (2026-11-29)

`app/neo-education/checkout.ts`는 전용 prepare→단건 공통 PG prepare/서버 confirm 또는 전용 fund를 연결한다. 주문 참조를 URL에 먼저 저장하고 `onPrepared` 후 결제창을 연다. 재진입은 같은 불변 주문을 사용하며, 판매 중지 상태에서도 기존 PG 확인과 무차감 복구를 먼저 수행한다. 공통 PG에는 성인 구매자 고객정보만 허용하며 자녀 profile/subject/동의·입력은 전달하지 않는다. 기존 공통 환급동의의 의미를 새 정책과 동일하다고 주장하지 않으며 `refundConsent:false`를 전송한다. 신규 판매는 여전히 닫혀 있다.

서버 상태 응답의 `quote`는 원주문 금액/통화/수단/버전만, `checkoutOrderId`는 소유자가 재확인할 기존 PG 거래 참조만 제공한다. 완료 판정은 서버 `state`를 사용한다. SDK 성공만으로 결과가 완료되었다고 하지 않는다.

`generationMetrics`는 기록된 시도/재시도·검증실패·timeout·결과 저장실패 수와 실측 생성 시도 실행구간 평균을 제공한다. 재시도 대기는 합산하지 않으며, lease 유실 등 종료를 관측하지 못한 시도가 있는 결과는 평균 표본에서 제외한다. `instrumentedOrders`/`measuredCompletedOrders`가 측정 범위를 나타내며, 집계 어댑터가 없으면 수치를 0으로 꾸미지 않고 unavailable/null을 반환한다. 승인된 공통 DB `aggregate` 메서드는 기존 세션·옵션·왕복 카운트를 유지한다.

`duplicatePayments`는 현재 paid/success/fulfilled인 PG 레코드를 소유자+네오 주문으로 묶은 중복 그룹/추가 거래 수다. 이용권·월정석까지 포함한 교차 수단 검증은 `crossFundingSourceCoverage:unavailable`로 구분한다. 기존 코드의 `idempotencyKey=requestId` 재고정으로 이미 동일 PG ID가 유지됨을 확인했으며, 중복 발급 결함으로 보고하지 않는다. 명시적인 단일-intent 분기를 추가하여 불필요한 일반 세대 사다리 탐색도 차단했다.

각 생성 단계에서 동의와 lease뿐 아니라 현재 결제 권리도 다시 확인한다. 생성 후 권리가 회수되면 의미 검토/재생성 호출을 시작하지 않고 processing_blocked로 중단한다. 동의 실패와 결제 증빙 손실이 겹쳐 환급 예약이 불가능한 경우에도 원문을 삭제하고 실제 저장 상태를 반환한다. 존재하지 않는 refund_pending 상태를 반환하지 않는다.

추가 최종 검증:

- `node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/saju/neo-education-checkout.test.mjs` → **9/9 통과**.
- `npm run test:jest -- --runInBand --silent __tests__/worker/neo-education-order-intent.test.js __tests__/worker/neo-education-fulfillment.test.js __tests__/worker/neo-education-payment-boundaries.test.js` → **3 suites, 41 tests 통과**, 19.531초.

실제 SDK 결제창·PG 과금·운영 Mongo aggregation·실 LLM은 실행하지 않았다. 타입/전체 회귀 검증과 전달 절차는 root 담당이다.

## 전체 Jest에서 발견한 AppStore 회귀 수정

신규 30,000원 등록으로 Google Play 테스트의 동적 PER_USE 후보가 판매 중지 상품을 먼저 선택했다. `pickFeatureKey`가 실제 서버 `assertFeatureEnabled` 판정을 통과한 상품만 선택하도록 수정했다. 결제 정책을 완화하지 않았다. 별도로 향후 판매 활성화 후에도 개인정보 확인 없는 일반 Play SKU로 우회할 수 없도록 neo 교육을 기존 native 미지원 상품 해석 경계에서 차단했다. 기존 영수증 복구·환급 경로는 바꾸지 않았다.

`npm run test:jest -- --runInBand --silent __tests__/worker/app-store.google-billing.test.js` → **126/126 통과**, 2.526초. 신규 차단·fixture 회귀 5개 포함. 실 Google API·실결제를 사용하지 않았다.

공통 결제 테스트의 `listProducts()[0]`도 같은 판매 중지 상품을 선택했다. 일반 판매 경로를 검증하는 prepare-compat/staging-test-amount/error-exposure/prepare-conflict/legacy-pricing/paypal의 표본만 `billingType:per_use` 및 실제 서버 판매 허용 판정으로 선택하도록 수정했다. 전체 상품의 실행권을 검증하는 execution-grants 범위는 줄이지 않았다. prepare-compat에는 판매 중지 네오 prepare가 PG 주문을 생성하지 않고 거절되는 검증을 별도로 유지한다. 기존 auth mock fallback의 Mongo URI 진단 로그는 판매 중인 표본에서도 성공하므로 인증 로직을 수정하지 않았다.

- `npm run test:jest -- --runInBand --silent __tests__/worker/payments-v2.prepare-compat.test.js` → **20/20 통과**, 2.253초.
- `npm run test:jest -- --runInBand --silent __tests__/worker/payments-v2.staging-test-amount.test.js __tests__/worker/payments-v2.error-exposure.test.js __tests__/worker/payments-v2.prepare-conflict.test.js __tests__/worker/payments-v2.legacy-pricing.test.js __tests__/worker/payments-v2.paypal.test.js` → **5 suites, 44 tests 통과**, 7.703초.

## 2026-11-30 공통 전달 계약 등록

최신 main 통합 후 `verify:paid-llm-delivery`가 네오의 공통 전달 계약 누락을 잡았다. 기존 delivery inventory만 등록돼 있던 상태를 보완했다. `worker/lib/consultation-recovery-registry.js`에 실제 생성·주문·환급 파일과 전달 테스트를 등록했다. 공통 환급 근거는 기존 `cancelPortOnePayment`, `restoreMonthly`, `restorePass`이며 실행 로직·가격·환급 정책은 바꾸지 않았다.

네오의 실제 정책은 제한된 무차감 재시도와 제공 전 취소, 원 증빙 기반 환급 크론이다. 기존 상담의 생성+7일 정책을 구현한 것처럼 분류하지 않는다. 검증기에 `BOUNDED_ORDER_RECOVERY`를 추가하여 라우트·시도 한도·원 결제 확인·취소 예약·환급 크론 배선10개 근거를 검사하고 하나씩 지우는 변이를 모두 거부한다. 미등록/중복 정책 분류도 실패한다. 알려진 환급 구멍이나 재시도 대기 목록은 늘리지 않았다.

`npm run verify:paid-llm-delivery` 통과: 계약38/LLM판매키83/기존계약변이38·기존재시도변이100·주문복구변이10 확인. `npm run test:jest -- --runInBand __tests__/worker/paid-llm-delivery-contract.test.js __tests__/worker/neo-education-fulfillment.test.js` → **2 suites76/76 통과**. 실 과금·운영 환급 아님.
