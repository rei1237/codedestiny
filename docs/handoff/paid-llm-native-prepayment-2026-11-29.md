---
status: in-progress
updated: 2026-11-29
next: native 19개 중 primary8 외 11개의 결제 전 입력 저장·첫 시작 계약을 조사하고 서비스별 준비 등록과 서버 시작 어댑터를 구현·검증·커밋한다.
---

# 첫 행동

1. handoff 스킬과 CLAUDE.md를 읽고 아래 기존 워크트리에서 계속한다. 새 브랜치·워크트리를 만들지 않는다. 같은 작업의 root와 native agent가 공유 중이다.
2. `/root`와 `/root/native_delivery_handoff`에게 이 문서로 native11 준비 구현을 이어받았다고 알린다. git index는 동시 사용하지 않는다.
3. `worker/lib/ggul-prepared-delivery.js`, `ggul-prepared-model.js`, primary8의 `worker/routes/new-year-ai.js` 준비 등록/시작/`startPreparedConsultationOnServer` 예제를 읽는다.
4. 아래 11개를 실제 producer → prepare → 유료 access → start 순으로 추적한다. 입력이 결제 전에 완성되는지 먼저 나눈다. 이름만 보고 결제 키·API를 추정하지 않는다.

# 지금 상태

- 작업 디렉터리: `D:\Development\code-destiny\.worktrees\paid-llm-delivery-20261129-215211`
- 브랜치: `wt/paid-llm-delivery-20261129-215211`
- 이 문서 직전 구현 커밋: `0e46c7b8b8` (`fix(delivery): preserve paid question and oracle inputs before checkout`)
- 이전 narrative 기본단위: `90769b2ea4` (11개 기존 intent fail-closed·불변성·보존·queue 연결)
- primary8 준비 모듈: `b2d375871b` (`/root/native_delivery_handoff` 소유)
- root 인프라/결제/보관함/알림: `8ac76018ff`
- 전체 정본은 root 소유 `docs/handoff/paid-llm-delivery-2026-11-29.md`. 그 문서는 수정하지 않는다.
- 원본 루트 체크아웃에는 다른 세션의 미커밋 변경이 있으므로 건드리지 않는다.

현재 추가 narrative7(전문가 질문4, geomancy, yoga, guardian)은 구현·targeted 검사·커밋 완료. `PAID_INTENT_PRODUCTS` 18개다. `compat-saju-compatibility`는 2026-11-26 이후 신규 판매가 비LLM `saju-compat-light` 또는 별도 premium으로 이동해 기존 구매 재개만 남았다. 재판매하지 않는다. karma/love-secret의 narrative follow-up은 원래 유료 보고서를 재사용하므로 새 checkout intent가 아니며 native 최초판매는 이번 19개 목록에서 다룬다.

# 승인 상태

2026-11-29 사용자 원문:

> 꿀꿀 운세와 영냥이 서비스의 서버라든지 llm 설정 등의 차이점을 분석해서 뭐가 다른지 파악한 이후에 결제 이후에 고객이 결과를 못받는 일이 없도록 확실하게 수정해줄 계획을 세우고 안전하고 세밀하게 내가 말한 부분 이외에도 이런 서비스의 특징에서 가장 중요한 부분들을 생각해서 구현 후 운영에 배포해줘

> Please implement the plan.

- 운영 배포 승인 포함. 다시 묻지 않는다. 단, 실제 배포·main 병합/push·CI 확인은 `/root`가 전담한다.
- 실 LLM·실결제·운영 DB를 개발 검증에 사용하지 않는다. mock 경계가 실패하면 실제 연동으로 폴백하지 않는다.
- 가격, 이용권, 월정석, 단건결제 정책과 기존 결과 본문/품질 계약을 변경하지 않는다.
- 사용자 AGENTS의 긴 컨텍스트 규칙에 따른 하위 에이전트 인수인계 허용. 이 문서를 정본으로 이어간다.

# 작업 규칙과 함정

- 내 범위는 native11의 최초 원문 저장과 producer 연결, 관련 준비 모듈·테스트. root 큐/결제/알림 파일은 편집 전에 협의한다. native agent가 dedicated3 및 native19의 기존 저장본 큐·lease 회복을 담당 중이다.
- native11 route에는 native agent의 미커밋 defer/lease 수정이 남아 있다. 보존하고 관련단위 검증 후 그 agent와 커밋 범위를 조율한다. `fortune.js`의 내 export 1줄은 이미 0e46c7b8b8에 포함됐다.
- `git -c core.fsmonitor=false` 사용 시 worktree fsmonitor IPC 잡음을 피한다.
- scoped `rg`만 사용. 없는 경로/glob을 추측해 반복 검색하지 않는다.
- root가 최종 `sync:public`, check:fast, check:pre-push, 실제 화면/CI/배포를 담당한다. 새 `js/core/paid-narrative-intent.mjs` 포함 static 원본을 반드시 mirror 생성해 배포해야 한다.
- 신규 원문은 확인되지 않은 결제의 유일한 사본일 수 있다. TTL 삭제 금지. 탈퇴 정리는 root `ggul-delivery-privacy.js`가 별도 처리.
- 새 입력 hash 불일치는 409, 저장 확인 실패는 checkout을 차단. 재요청은 기존 owner/feature/requestId 입력을 교체하지 않는다.
- 기존 유료 pending/완료 재개는 새 prepare/gate를 다시 요구하지 않는다. root의 prepared checkout guard는 최근6일 준비 문서만 허용하므로 구형 결과 조회에 연결하면 안 된다.
- 카드 선택·추가 질문이 결제 후에 결정되는 경로는 임의로 뽑거나 추론하지 않는다. 저장된 단계부터 재개하고 입력 대기를 명시한다. 기존 서비스 흐름/가격 정책을 임의로 바꾸지 말고 root와 상태 표현을 협의한다.
- 기존 schema `worker/lib/models.js`는 직접 수정하지 않는다. 신규 준비 전용 `ggul-prepared-model.js`는 이번 범위에서 변경 가능.

# 설계

## 이미 구현된 공통 인터페이스

`worker/lib/ggul-prepared-delivery.js`:

- `registerPreparedGgulDelivery(env,{service,userId,featureKey,requestId,inputHash,body})`: GGUL queue binding이 있을 때만 저장, 서비스 검증/auth 다음·유료 차감/access 이전에 호출. 원문 `$setOnInsert`+읽기 확인. body auth 토큰은 cleanPaidNarrativeBody로 제거. owner/request/feature 불변.
- `assertPreparedGgulInput(env,{userId,featureKey,requestId,inputHash})`: start에서 같은 키의 원문 hash 검증. 기존 구매의 준비 문서 부재는 차단하지 않는다.
- `preparedGgulRequest(env,intent,path)`: 서버가 저장한 body에 기존 requestId/idempotencyKey/locale을 붙이는 내부 요청.
- 각 route의 `startPreparedConsultationOnServer(env,intent)`: trusted owner injection으로 기존 start를 호출. 큐 메시지에 owner 입력을 신뢰하지 않는다. 문서에 저장된 userId만 쓴다. primary8은 handler에 optional serverAuth를 받아 `requireAuth` 우회 주체를 한정했다.
- `PRODUCTS`: 실제 결제 featureKey→service, `LOADERS`: service→route. 현재 primary8(9keys)만 등록.
- `enqueuePreparedGgulPurchase`: 결제확정/webhook/reconcile에서 owner/request 범위로 깨운다. `processPreparedGgulDelivery`는 `verifyPerUsePayment(requireExisting:true)`로 실제 증빙을 다시 확인한 후 starter를 실행, 원본 저장이 확인된 native 실행은 이미 native agent의 defer 함수가 큐에 넣는다.
- 상태: awaiting_payment/admitted/review_required. TTL 없음. createdAt 6일 이상 입장 실패는 review 유지. 구형 결과에는 소급하지 않음.
- 큐 `env.GGUL_DELIVERY_QUEUE`, 본 생성 outbox `enqueueGgulDelivery(env,{service,userId,recordId})`.

## 이번에 추가할 native11 (native agent가 제공한 목록, 경로는 확인 후 사용)

| service | 현재 조사 출발점 |
|---|---|
| sukuyo-compatibility-ai | `/ensure-access` |
| nakshatra-ai | `/ensure-access` |
| human-design-report | `/prepare` 또는 `/start` 실제 확인 |
| destiny-compass-ai | `/prepare` |
| relationship-boundary-test | `/prepare` |
| naming-prompt | `/ensure-access` |
| heukwol | `/prepare` |
| celestial-harmony | `/prepare` |
| fortune | 사주 전문가 질문의 prepare 실제 확인 |
| karma-destiny-ai | `/ensure-access` |
| fortune-tea-house | `/access` 또는 `/prepare` 실제 확인 |

native agent가 11개 route 생성직전 defer+lease 변경은 이미 해두었고 이 파일들을 더 편집하지 않겠다고 알렸다. 최초 prepare 등록·starter·PRODUCTS/LOADERS는 아직 없음. 서비스마다 로그인/입력 검증 완료 전 body를 저장하지 않고, 차감 후 저장하는 실수를 피한다. 기존 prepare 요청이 충분한 입력을 보내는지 실제 client 호출자까지 확인한다.

추가 조사: dedicated3 `master-love-codex`, `fusion-fortune`, `ziwei-deep-report`는 카드결제의 기존 암호화 resumeContext bootstrap과 큐 연결은 native agent가 확인·구현했다. 그러나 이용권/월정석 차감 직후 최초 start 이전에 창이 닫히는 구간도 같은 입력 보호를 받는지는 불명확하다. 이3의 최초입력 보호도 확인하고 빈 구간은 기존 결제 정책을 유지하며 연결한다. native agent의 queue/bootstrap 소유 파일과 편집 범위를 먼저 조율한다.

## root의 추가 요청

- 현재 prepared unpaid 재검사는 10분 고정으로 무기한이라 포기 주문이 큐 비용을 만들 수 있다. 삭제/TTL 대신 attempts 기반 지수 backoff 최대1일을 추가. 결제확정 이벤트는 nextAttemptAt을 즉시 깨워 enqueue하도록 유지.
- 모델에 attempts 필드 추가가 필요할 수 있음. root: list에서 paidConfirmedAt null과 $exists:true를 혼동하지 말고 `{$ne:null}` 사용. 해당 list는 root 소유이므로 확인 후 전달.
- pending 입력 단계 표시가 필요하면 root `ggul-delivery-status.js`/보관함과 인터페이스를 협의.

## 앞 단위에서 중요한 구현 결정

- narrative proof `metadata.paidNarrativeProof.deliveryVersion:2`는 새 입장만 표시. 질문4개는 이 표식이 있을 때만 기존 C2 7일/사용자 요청 환불 정산에 포함. 과거 unversioned 질문은 자동 환불 확장 안 함. 실제 원장 재검증/CAS/취소 차단 유지.
- common engine onExhausted legacy callback은 version2에서 제외. 준비 seed에는 브라우저 route 전용 paymentProof 객체가 없으므로 콜백 실행하면 불명확한 환불이 됨. 신규 질문은 공용 증빙 정산 사용.
- geomancy 생성 featureKey=geomancy, 결제 featureKey=openGeomancyOracle. 기존 `refund-feature-alias.js`가 원장/정산 양쪽 이미 지원. intent proof는 실제featureKey를 저장하고 revoke 때 둘 다 확인.
- guardian은 route가 오늘의 targetDate를 덧붙임. prepayment seed가 원래 날짜/context를 고정한다. `deliverGuardianPaid`는 owner/request draft를 먼저 promote하고 기존 실행을 읽으므로 날짜 drift 없이 생성된다. 미결제 draft는 결과조회에서 제외. 무료 사용량 reserve/commit 코드는 변경하지 않음.

# 단계

- [x] narrative 기본11 저장 실패 차단/불변/TTL 보존/구매 후 scoped promote (90769b2ea4)
- [x] narrative 추가7 prepayment seed/producer·alias·신규환불 검증 (0e46c7b8b8)
- [x] primary8 prepare·starter·모듈 (native agent b2d375871b)
- [ ] native11별 producer/prepare/start/결제 키/입력 완성 단계 표 작성
- [ ] dedicated3의 이용권/월정석 차감 직후 최초 start 이전 입력 보호 확인·필요한 연결
- [ ] 첫 원문 준비 등록·start 원문 검증·trusted starter·PRODUCTS/LOADERS 연결
- [ ] 결제 후 입력 서비스의 입력 대기·저장단계 재개 연결, root 보관함 상태 협의
- [ ] prepared unpaid backoff, 결제확정 즉시 깨움 회귀
- [ ] 관련 mock 회귀·targeted ESLint/check:fast 협의·자기 변경 커밋
- [ ] root에게 범위/파일/검증/남은 확인 보고, 이 문서 done으로 닫고 커밋

# 이미 실행한 검증과 남은 확인

0e46c7b8b8 단위:

- `npm run test:jest -- --runInBand --runTestsByPath __tests__/worker/paid-narrative-intent.test.js`: 24 tests PASS.
- worker feature-question-paid-delivery, guardian-paid-delivery, guardian-fortune-generate, paid-narrative-retry, feature-question-prompt-facts: 5 suites 155 tests PASS.
- node UI paid-narrative-intent-client, geomancy-paid-delivery, yoga-paid-delivery, vedic-ai-prompt-partial-delivery, guardian-paid-turn-recovery, fortune-chat-consultation-access, fortune-chat-wake-recovery: 30 tests PASS.
- targeted ESLint 오류0. guardian-paid-delivery 기존 lengthDraft 미사용 경고1.
- `node --check` 사주 engine 두 파일, `git diff --check` PASS.
- 실제 UI 시각 검수/운영 배포/종합 CI는 아직 root 단계. 여기서 실 LLM/실결제/운영 DB 테스트하지 않음.
