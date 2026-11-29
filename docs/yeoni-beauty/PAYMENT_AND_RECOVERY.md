# 연이 뷰티 결제·복구 연결 및 검수

## 운영 코드 경계

| 경계 | 재사용한 실제 서버 코드 | 뷰티 연결 |
| --- | --- | --- |
| 구매 의도와 주문 | 영냥이 `payment-intent.js`의 구매자·요청·서버 견적 대조, `payments/orders.js`의 `deriveOrderId`, `createOrder`, `createPayableOrder` | `yb-` 구매 ID와 구매자 단위 고유 주문을 사용한다. 이전 주문금액·버전은 유지하며 고의 재구매는 새 의도로 발급한다. |
| PG 확정 | `payments/index.js`의 `confirmOrder`, `settleVerifiedOrder`, `grantOrderEntitlement`, `replayWebhookEvents`, `pg.js`의 `verifyPgPayment`, 공통 웹훅 검증 | 공통 주문 승인과 회당 `PurchaseEntitlement`만 유효한 직접 결제 증빙으로 연결한다. |
| 일회성 차감 | `payments/passes.js`의 `evaluatePassCoverage`, `consumePassCoverage`, `recordPassUsageEvidence`, `payments/moonstone.js`의 `spendMoonstone` | 구매 시 확정된 수단으로만 차감한다. 연이 주문 상태와 원장 차감을 한 트랜잭션에서 처리한다. 공통 차감 API의 별도 진입은 차단한다. |
| 큐·복구 | `yeongnyangi/queue.js`의 `consumeConsultationQueue`, `worker/index.js`의 기존 주기 작업, 결제 대사 크론 | 같은 Worker 큐에 전용 메시지를 추가한다. 결제의 지급 표지와 요청 문서로 발행 유실을 복구한다. 90초 작업권, 60초 오류 재시도 간격, 주문당 공급자 호출 2회, 호출별 20초/2,048 출력 토큰 설정. 만료된 작업권의 응답은 토큰 CAS로 차단한다. |
| 환급 | `payments/orders.js`의 `claimRefund`·`settleRefund`, `executions.js`의 `revokePurchaseEntitlement`, `consultation-delivery-refund.js`의 `assertPgAmount`·`restorePass`·`restoreMonthly`, `releaseOrderMoonstones` | 정상 결과 제공 확정 전 접수 시각을 저장하고 실행 토큰을 회수한다. 같은 환급식별키를 재사용한다. 결제사 대기/확인과 원장 복원 완료를 구분한다. |
| 보관함과 구매 내역 | `record-library.js`·`lib/records/service-registry.js`와 공통 주문 상세 | 결과는 열기 직전에 원 증빙과 정본을 다시 대조한다. 최초 열람 시각은 본문을 여는 요청에만 기록한다. 취소·장애는 상품 주문 화면에 연결한다. |

`/yeoni-beauty/`, `/records/`, `/points/history/`를 사용한다. 개발 모의 서버는 화면의 테스트 거래를 제공한다. 새 Worker API `/api/yeoni-beauty/*`는 주문·상태·본문을 본인 계정에 한해 처리한다. 오래된 작업을 처리하더라도 로그에 개인 선호·출생·본문을 남기는 분기는 없다.

## 재현

- `npm run test:jest -- --runInBand --runTestsByPath __tests__/worker/yeoni-beauty-checkout.test.js __tests__/worker/yeoni-beauty-integration.test.js`
- 동일한 공통 PG 확정·서명 웹훅·큐·보관함을 실행한다. 외부 연결은 가짜 DB(v2 CAS 및 트랜잭션 fixture), 서명된 가상 PG 응답, 모의 계획자, 가상 계정으로 대체한다. 독립 견적/주문 발급 테스트만 기능 플래그를 테스트 프로세스에서 켠다. 실제 PortOne 테스트 채널 호출이나 Atlas 사용을 의미하지 않는다.
- 모의 화면은 `npm run dev`가 출력하는 루프백의 `/ggulggul/#cdSignatureConsult`, `/recipes/`, `/yeoni-beauty/?lang=ko`에서 볼 수 있다. [검토용 카탈로그와 생성 결과](CATALOG_AND_GENERATION.md)

## 7단계 검수 증거

| 시나리오 | 확인한 동작 |
| --- | --- |
| 주문·동시 승인·다른 클라이언트 재접속 | 실제 주문 생성, 포트원 응답 대조, 중복 서명 웹훅과 결제 복귀 독립 호출, 동일 지급·결과, 큐 소비, 다른 요청에서 결과 재열람과 첫 열람 시각, 통합 보관함 조회. 금액·통화·미결제·취소 응답은 생성 거부 |
| 발행·저장·상태 유실과 실패 | 공용 큐 발행 실패 후 크론 대사, 시간 초과와 허용 구조 외 본문, 동시 재시도 상한, 저장 오류와 작업권 만료, 저장본 재사용을 실행 |
| 취소·환급 | 제공 전 동시 취소와 늦은 생성 응답 차단, PG 취소 응답 유실 후 중복 대사, 이용권과 월정석의 실제 공통 차감 경로와 동일 증빙의 중복 복원 방지 |
| 비공개·최소 수집·카탈로그 | 교차 계정 주문·상태·본문·삭제·취소 차단, 모의 계획자에 출생·기존 상담·건강운 미전송, 미허용 키 거절, 검증된 후보와 DIY 대안, 본문 삭제 뒤 거래 증빙 보존 |
| 판매 중단 | 판매 플래그가 꺼져도 기존 주문의 웹훅과 복구·보관함·환급이 작동함을 테스트. 구매 시도와 같은 주문 중복 차감은 차단 |
| 화면 | 루프백 390px에서 구매 전 고지·20,000원·취소 안내·포커스 이동, 가상 결과의 대안·AI 표시·재열람·삭제를 확인. 기존 대표 상담·무료 요리의 직접 연결을 확인. 모바일 캡처는 검수 로컬 폴더에만 저장 |

외부 PG·DB·LLM·세션 리플레이·환급 계약과 실제 운영 계정의 기록은 위 테스트 범위 밖이다.

## 활성화와 롤백

- 출시 전 구매 안내에 제공 시간·재열람 기간·계약 시행일을 실제 값으로 고정한다. [정책 검토안](POLICY_DRAFT.md)의 공개 단계, 외부 AI 계약, 결제 채널, 상품별 원장·백업 삭제, 모니터링 및 Mongo 트랜잭션/크론 범위를 확인한다. 공개 체크아웃의 결제수단 선택과 공통 SDK 복귀는 운영 인증 계정에서 검수한다. 실제 인증 결제·환급은 별도 승인 한정 검증이다. 공개 진입·신규 판매·외부 AI 호출의 기본 플래그는 닫혀 있다.
- 긴급 중지는 `PAYMENT_SALE_PAUSED_FEATURE_KEYS`에 상품 키를 넣거나 신규 판매 옵션을 끈다. 기존 주문의 결제 확정·큐·복구·보관함·환급을 적용하는 Worker 분기는 같이 제거하지 않는다. 이미 산 주문이 있는 경우 라우트와 거래·결과 스키마를 제거하는 이전 버전으로 롤백하지 않는다. AI 공급자 중단이 필요하면 외부 호출만 차단하고 대기 생성·기존 결과·취소 요청을 보존한다.
- 미확인 운영 항목은 결과`_id`와 소유자 외의 복구 쿼리용 인덱스(지연 계측), 활성 큐 및 cron 실행 확인, 계정 탈퇴 전후 미해결 비현금 차감 및 이미 발급된 PG 주문의 매뉴얼, 운영 계정에서의 앱/PWA 결제 채널과 오류 계측·리플레이다.
