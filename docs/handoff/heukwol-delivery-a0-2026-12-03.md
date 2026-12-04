---
status: done
updated: 2026-12-04
next: "완료 — A0 진단 보고(읽기 전용). 후속은 docs/handoff/heukwol-v3-reliability-2026-12-03.md 가 이어받는다"
---

# A0 운영 진단 — 결제 후 생성 신뢰성 30일 (2026-12-03)

- 범위: 운영 DB `code_destiny` 읽기 전용(대조: `code_destiny_staging`). 창은 2026-11-03 ~ 2026-12-03(30일).
- 근거 구분: **[실측]** DB·wrangler 조회 결과, **[코드]** 소스 판독, **[추정]** 둘을 합친 추론.
- 개인정보: 넣지 않았다. 식별자는 sha256 앞 6자 익명 ref만 쓴다. 비밀값도 출력하거나 저장하지 않았다.
- 쓰기: 0회. DB는 find/aggregate/countDocuments/listCollections만 썼고 스크래치 스크립트의 fetch는 차단했다. 과금 LLM 호출 0회.

## 0. 결론 요약

1. **ggul 큐 경로는 운영 표본이 0이다.** [실측]
   - `ggul_delivery_jobs`, `ggul_prepared_deliveries`, `toss_native_consultations` 는 운영·스테이징 모두 전기간 0건이다.
   - 큐는 2026-11-29에 생겼고(커밋 324819f2e8, 운영 반영 SHA 75efc60f8d의 조상), 그 뒤 들어온 유료 주문은 ggul 큐 서비스가 아니었다.
   - 따라서 큐 경로의 DLQ 비율, prepared dead-letter 비율, 적체 길이, 첫 장 시간은 **판정할 수 없다.**
2. **흑월은 운영에서 한 번도 생성이 시작되지 않았다.** [실측]
   - 결제는 전기간 1건(ref `cab8a4`, 50,000원)이다. 결제 4분 뒤 PG 취소 웹훅으로 이용권이 회수되고 환불됐다.
   - ServiceExecutionTransaction 의 흑월 문서는 운영·스테이징·test DB 모두 0건이다.
   - **고객의 72쪽 PDF가 어디서 생성됐는지 운영 DB에서 찾을 수 없다**(5절 범위 밖 보고 참조).
3. **실제로 멈춘 유료 생성은 큐 도입 전의 cron/inline 경로에 있다.** [실측]
   - 인생의 책 AI: 30일 4/4건이 `DELIVERY_STUCK` 으로 실패했고 전부 환불됐다.
   - 신년운세 AI: 7건 중 `DELIVERY_STUCK` 1건(환불), 미완료(partial) 1건.
4. **H1~H6 판정**: 코드 기준으로 H1·H2·H4·H6 참, H3 부분 참, H5 참(지연 폭은 부분). **실측으로 확정된 가설은 없다.** 표본이 0이기 때문이다.

## 1. 서비스별 30일 집계

### 1.1 ggul 큐 경로(흑월 포함 23개 서비스) [실측]

| 지표 | 운영 | 스테이징 |
|---|---|---|
| `ggul_delivery_jobs` 전체 문서 | 0 | 0 |
| └ completed / pending(멈춤) / review_required / cancelled | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| `ggul_prepared_deliveries` 전체 문서 | 0 | 0 |
| └ ADMISSION_DEAD_LETTER / WINDOW_EXPIRED / PAYMENT_REVOKED | 0 / 0 / 0 | 0 / 0 / 0 |
| `toss_native_consultations` | 0 | 0 |
| DLQ 비율 / prepared dead-letter 비율 | 판정 불가(분모 0) | 판정 불가 |

큐 생성일(2026-11-29) 이후 운영 유료 결제는 4건뿐이다.

- saju_lifetime_bundle 1건
- yeongnyangi-saju-salmon 1건
- yeongnyangi-ziwei-flounder 1건
- featureKey 없는 환불 결제 1건

이 가운데 ggul 큐 서비스는 없다.

`wrangler queues info` [실측]:
- `ggul-delivery-production` 과 `ggul-delivery-dlq-production` 은 모두 2026-11-29T13:40Z 에 만들어졌다.
- producer·consumer 는 `code-destiny-web` 이다. DLQ 의 producer 는 0이다.
- wrangler 4.85 는 적체 깊이를 보여 주지 않는다.

### 1.2 흑월(heukwol-warning-consultation) [실측]

| 지표 | 값 |
|---|---|
| 결제(전기간=30일) | 1건. ref `cab8a4`, owner ref `7f9792`, 50,000원 easy_pay, source prepare, accessType single_purchase |
| 시간선(UTC) | 생성 11-17 13:07:50, 결제 13:08:24, 이용권 부여 13:08:25, 환불 13:12:40(약 4분 뒤) |
| 기록 상태 | orderState CANCELLED, failureCode `cancel_admin_review`, failureStage `webhook_cancel_unlock_revoked`(취소 웹훅 수신 후 이용권 회수) |
| PortOne 원시 status | paid(로컬 기록과 불일치. 조회만 했고 조치하지 않음) |
| paidResume | status prepared, 만료 11-24 |
| 흑월 생성 세션(ServiceExecutionTransaction) | 0건. featureKey·reportType·`executionKey ^heukwol:` 로 각각 조회했고, code_destiny·code_destiny_staging·test 세 DB 모두 0 |
| 성공 / 멈춤 / 실패+환불 / review_required | 0 / 0 / 0(생성 실패 환불 없음) / 0 |
| 환불률 | 결제 기준 **1/1 = 100%**. 단 n=1이고 원인은 생성 실패가 아니라 PG 취소 웹훅이다. 생성 실패 환불률은 **0/0, 판정 불가** |

### 1.3 다른 유료 LLM 상담(큐 밖 경로) [실측]

**영냥이** (별도 큐 `yeongnyangi-consultation-production`, concurrency 2). 시간은 생성부터 완료까지다.

| 상품 | 주문 | 완료 | 환불 | p50 | p95 |
|---|---|---|---|---|---|
| saju_mackerel | 20 | 19 | 1 | 234.7 s | 351.8 s |
| saju_tuna | 3 | 2 | 1 | 980.6 s | 1074.9 s |
| saju_salmon | 6 | 6 | 0 | 352.2 s | 383.3 s |
| ziwei_mackerel | 1 | 1 | 0 | 294.8 s | 표본 1 |
| ziwei_flounder | 1 | 1 | 0 | 297.0 s | 표본 1 |
| tarot_mackerel | 1 | 1 | 0 | 243.4 s | 표본 1 |

결제와 세션의 연결은 정상이다: 결제 29건 중 연결 누락 0, 미활성 0.

**그 밖의 상담**

| 서비스 | 30일 건수 | 완료 | 멈춤/미완료 | 실패+환불 | 실패 코드 |
|---|---|---|---|---|---|
| 신년운세 AI | 7 | 5 | 1 partial(11-05, 미해결, 재개 입력 있음) | 1 (11-18) | `DELIVERY_STUCK` 1. 완료 건 중 1건에 `LLM_PROVIDER_UNAVAILABLE` 기록이 남음 |
| 인생의 책 AI | 4 | 0 | 0 | **4 (11-17 ×2, 11-20 ×2), 저장 파트 0** | `DELIVERY_STUCK` 4. 전기간 세션은 완료 1, generation_failed 4 |
| 사주 궁합 프리미엄 | 1 | 0 | 0 | 1 (11-26) | `LLM_QUALITY_CHECK_FAILED` |
| vedic_ai_prompt_generator (SET) | 2 | 1 | 1 pending(11-10부터) | 0 | `PAID_NARRATIVE_REVIEW_REQUIRED` |
| human-design-report (SET) | 2 | 2 | 0 | 0 | 없음 |
| palm-reading-general / saju-career-style / tarot-prompt-maker-master (SET) | 1 / 2 / 1 | 기록 상태 그대로(실패 코드 없음) | 0 | 0 | 없음 |
| 네오 상담실 / HumanDesign / PaidExecutionRecord / 마스터 연애 비책 / FusionFortune / FortuneTeaHouse | 2 / 2 / 6 / 1 / 3 / 2 | 전부 | 0 | 0 | 없음 |

30일 결제 기준 환불 [실측]: compat-saju-compatibility 1, neo-operation-room 1, saju-compat-premium 1, section_daewun 1, new-year 1, life-book 4, heukwol 1.

## 2. 첫 장 시간과 완료 시간 p50/p95

- **첫 장 시간: 판정 불가.**
  - [코드] 흑월 장에는 장별 저장 시각이 없다. `firstSavedAt` 은 ggul job 에만 있는데 job 이 0건이다.
  - 다른 상담 세션에도 장 단위 타임스탬프가 일관되게 있지 않다.
- **완료 시간**: 영냥이만 신뢰할 표본이 있다(1.3 표). 흑월은 0건, 큐 경로도 0건이다.
- [코드] 흑월 최악 경로 추정:
  - 품질 실패는 202 를 돌려주고 "진행 없음" 으로 집계된다.
  - 그러면 stalls 백오프가 30s·2^stalls 로 커진다(60 s, 120 s, … 최대 1 h).
  - 한 장에서 9회(3시도 × 3라운드) 실패하면 약 4시간이 지난 뒤에야 hold 로 넘어간다. [추정]

## 3. 실패·멈춤 코드 분포(30일, 운영) [실측]

| 코드 | 건수 | 서비스 |
|---|---|---|
| `DELIVERY_STUCK` | 5 | 인생의 책 4, 신년운세 1 |
| `LLM_QUALITY_CHECK_FAILED` | 1 | 사주 궁합 프리미엄 |
| `PAID_NARRATIVE_REVIEW_REQUIRED`(pending) | 1 | vedic_ai_prompt_generator |
| `LLM_PROVIDER_UNAVAILABLE`(완료 건의 이력) | 1 | 신년운세 |
| `cancel_admin_review` / `webhook_cancel_unlock_revoked` | 1 | 흑월(결제 취소, 생성 실패 아님) |
| 영냥이 환불 | 2 | saju_mackerel 1, saju_tuna 1(세션 실패 코드 없이 환불) |
| ggul 큐: `QUEUE_RETRIES_EXHAUSTED` / `ADMISSION_DEAD_LETTER` / `ADMISSION_WINDOW_EXPIRED` | 0 / 0 / 0 | 표본 없음 |

## 4. 가설 H1~H6 판정

| # | 가설 | 실측 | 코드 근거 | 추론 | 판정 |
|---|---|---|---|---|---|
| H1 | concurrency 1에서 진행한 job 은 1 s 뒤 재게시되고, 진행이 없을 때만 최대 1 h 백오프 | job 0건이라 측정 불가 | `worker/lib/ggul-delivery-queue.js`: `nextAttemptAt: advanced ? 1000 : Math.min(3600000, 30000 * 2 ** Math.min(stalls, 7))`. 진행 해시는 metadata.chapters 등이고 'attempts' 는 제외. wrangler: max_concurrency=1, max_batch_size=1 | 한 고객의 27장 job 이 1 s 간격으로 큐를 계속 차지한다. 동시 결제가 들어오면 뒤 고객은 앞 고객이 끝날 때까지 직렬로 기다린다. 품질 실패도 '진행 없음' 이라 장당 최대 약 4 h 백오프가 생긴다 | **참(코드)**, 실측 미확정 |
| H2 | `/continue` 는 큐 바인딩이 있으면 enqueue 만 한다(Toss·admin 은 예외) | 측정 불가 | `worker/lib/ggul-native-delivery.js` deferStoredGgulDelivery 는 바인딩이 없거나, 워커 컨텍스트이거나, `accessType==='admin'` 이면 false. Toss 는 enqueue 안의 isTossGgulDelivery 로 제외. enqueue 가 throw 하면 `RESULT_STORAGE_UNAVAILABLE` 이고 inline fallback 은 없다 | 큐 장애가 나면 사용자 폴링으로는 생성이 진행되지 않는다. cron outbox(10분)만이 회복 경로다 | **참(코드)** |
| H3 | prepared dead-letter 는 review_required 로 간다 | prepared 0건 | `worker/lib/ggul-prepared-delivery.js` markPreparedGgulDeadLetter 는 awaiting_payment 이고, dispatchToken 이 일치하고, `max(updatedAt, paidConfirmedAt) <= sentAt` 일 때만 `ADMISSION_DEAD_LETTER` 를 남긴다. 첫 처리 때 paidConfirmedAt 이 sentAt 뒤 시각으로 찍히므로 **첫 게시의 DLQ 는 무시되고** cron outbox(limit 20)가 다시 보낸다. 6일이 지나면 `ADMISSION_WINDOW_EXPIRED` | review_required 로 바로 가지 않고 재디스패치가 먼저 일어난다. 반대로 '조용히 무시되는' 첫 DLQ 구간이 있다 | **부분 참(코드)** |
| H4 | 3회 × 3라운드 후 7일 보류, 그다음 환불 | 흑월 세션 0건 | `worker/routes/heukwol.js`: V2 는 라운드당 3회 × 장 3라운드, 그다음 holdHeukwolForRetry(재시도 창 createdAt+7일, RETRY_REFUND_AFTER_MS), 이후 sweeper 가 환불. 결정적 오류는 failServiceExecution forceRefundOnClose 로 즉시 환불. 일시 오류는 transientAttempts 예산이 따로 있다 | 품질 실패 고객은 최대 7일 동안 결과 없이 기다릴 수 있다 | **참(코드)** |
| H5 | 디스패치가 빠진 경로(alreadyUnlocked·regrant·legacy coin-gate)는 +5분 outbox 에 의존한다 | 측정 불가 | `worker/payments/index.js` L1844(moonstone)·L2030(pass)은 `if (!alreadyUnlocked)` 일 때만 dispatchPaidGgulPurchase 를 부른다. prepared outbox 의 nextAttemptAt 은 createdAt+5분, cron 은 `*/10`(`worker/index.js` L2047-2066) | 실제 지연은 5~15분. 미결제 intent 는 min(24h, 10min·2^n) 백오프라 regrant 가 늦게 오면 최대 24 h 지연될 수 있다 | **참(코드)**, 지연 폭은 부분 |
| H6 | 가드가 표면 일부만 덮는다 | prepared 서비스 22개, 큐 서비스 23개(node 로 실측). 큐에만 있는 것은 `paid-narrative`, prepared 에만 있는 것은 없음 | `scripts/verify-paid-llm-delivery-contract.mjs` 는 GGUL_QUEUE_SERVICES·PREPARED_PRODUCTS 를 검사하지 않는다(파일 설명 문자열만 있음). 이 목록을 참조하는 것은 단위 테스트 `__tests__/worker/ggul-delivery-{adapters,queue}.test.js`·`ggul-prepared-delivery.test.js` 뿐이고, `scripts/verify-*`·`.github` 에는 참조가 없다 | 새 유료 LLM 서비스를 계약 레지스트리에 넣고 큐·prepared 목록에서 빠뜨려도 fail-closed 로 막히지 않는다 → A1 근거 | **참(코드)** |

## 5. A2 결정용 수치

| 항목 | 값 | 근거 |
|---|---|---|
| 흑월 환불률 | 결제 기준 1/1(100%). **생성 실패 기준 0/0(판정 불가)** | [실측] 유일한 환불은 PG 취소 웹훅(결제 4분 뒤)이고 생성 세션이 없다 |
| 결정적 fallback 플래그 판단 | 운영 실측으로는 근거가 없다. 큐 밖의 유사 장편 생성(인생의 책 4/4 `DELIVERY_STUCK`, 신년운세 1/7)이 '결과가 안 나오는 것' 의 실제 빈도를 보여 준다 | [실측 + 추정] 기본 OFF 로 만들고 운영 표본이 쌓이면 판단하는 것이 맞다 |
| 큐 적체 길이 분포 | **판정 불가**: job 0건이고 wrangler 4.85 는 backlog 를 보여 주지 않는다 | [실측] |
| 동시 주문 규모(참고) | 30일 ggul 대상 상담 결제는 하루 0~2건 수준 | [실측] 1.3 건수 합계 기준 |

wrangler 값 제안(수정하지 않고 제안만, 근거 포함):

1. **retry_delay 30 → 120~300 또는 max_retries 5 → 8.** [코드 + 추정]
   - 지금은 5xx(`PROVIDER_OR_STORAGE_PENDING`)가 5회 × 30 s ≈ 2.5분만 이어져도 DLQ 로 간다.
   - DLQ 에서는 `QUEUE_RETRIES_EXHAUSTED` review_required 로 바뀐다(진행 시각이 sentAt 보다 나중이면 예외).
   - LLM 제공자가 몇 분만 장애가 나도 사람 검토 대기로 빠진다.
   - A2 에서 제공자 오류와 품질 실패를 나누는 것과 함께 적용하는 것을 권한다.
2. **max_concurrency 1 → 2.** [추정]
   - 지금은 진행 중인 job 이 1 s 간격으로 큐를 독점해 모든 고객이 직렬로 처리된다.
   - 영냥이 레인은 이미 2로 운영 중이고 30일 p95 가 1,075 s 이내다.
   - 동시 주문 표본이 없어 효과는 측정되지 않았다. LLM 호출 비용은 늘지 않고 병렬도만 바뀐다.

## 6. 실행한 명령과 실행하지 않은 스크립트

작업 디렉터리는 `D:\Development\codedestiny-worktrees\heukwol-v3-reliability-20261203-144816` 이다. 접속 정보는 스크립트가 `.env.local`/`.env` 를 직접 읽었고 출력되지 않았다.

| 명령 | 읽기 전용 확인 | 출력 요지 |
|---|---|---|
| `node scripts/audit-ggul-delivery-health.mjs --db code_destiny` (스테이징도 실행) | aggregate/count 만, fetch 차단, `--db` 필수 | ggul job·prepared 모두 0. 30일 창 옵션은 없고 현재 상태만 보여 준다 |
| `node scripts/report-paid-delivery-health.mjs --db code_destiny --days 30` | 읽기 전용 | 영냥이 + narrative 집계(1.3 영냥이 표). 결제 29, 연결 누락 0, 미활성 0 |
| `node scripts/report-consultation-delivery-health.mjs --db code_destiny --days 30` | 읽기 전용 | 저장소별 status(1.3 기타 표). ServiceExecutionTransaction 은 featureKey 로 나누지 않음 → 스크래치로 보완 |
| `node scripts/audit-paid-consultation-delivery.mjs --db code_destiny` (30일은 출력의 날짜로 걸러 집계) | 읽기 전용 | 신년운세·인생의 책만 다룬다. 주문 ID 가 출력되므로 집계값만 옮겼다 |
| `.tmp/a0-heukwol/scan.mjs code_destiny` / `code_destiny_staging` (스크래치) | find/aggregate/countDocuments/listCollections, fetch 차단 | ggul·toss 컬렉션 0, 흑월 SET 0, 30일 SET featureKey별 분포 |
| `.tmp/a0-heukwol/pay.mjs code_destiny` / `code_destiny_staging` (스크래치) | 같음. 식별자는 sha256 앞 6자 | 흑월 결제 1건의 시간선·취소 코드. SET·prepared·웹훅 흔적 0 |
| `.tmp/a0-heukwol/dbs.mjs`, `p2.mjs`, `p3.mjs` (스크래치) | 같음 | 다른 DB(test)의 흑월 흔적 0. 큐 생성 이후 결제 4건의 상품 분포 |
| `npx --no-install wrangler queues info ggul-delivery-production` / `ggul-delivery-dlq-production` | 조회 명령 | 생성 시각, producer/consumer. backlog 는 표시되지 않음 |
| `git log` / `git merge-base --is-ancestor 324819f2e8 75efc60f8d` | 로컬 | 큐가 운영 SHA 에 포함됨(11-29 반영, 12-03 00:08 릴리스 성공) |
| node 로 GGUL_QUEUE_SERVICES·PREPARED_PRODUCTS 비교, `git grep` 으로 verify·CI 참조 확인 | 로컬 | 22 / 23개, 차이는 `paid-narrative`. verify·CI 참조 0 |

**실행하지 않은 스크립트**:
- `scripts/audit-paid-order-delivery.mjs` 는 단일 주문을 추적한다. `--order <id>`(개인 주문 식별자)가 필요하고 PortOne 외부 GET 을 호출하므로 집계 목적에 맞지 않고 개인정보 규칙과도 충돌한다.
- 스크래치 스크립트(`.tmp/a0-heukwol/`)는 보고서 작성 뒤 삭제했다.

## 7. 범위 밖 보고(고치지 않음)

1. **고객 72쪽 PDF 의 생성 원천을 추적할 수 없다.**
   - 운영·스테이징·test DB 어디에도 흑월 생성 세션이 없다.
   - 확인해 볼 후보:
     - Toss 경로(`toss_native_consultations` 도 0건)
     - 로컬 mock(`CD_MOCK_HEUKWOL_FLOW`)
     - 관리자·개발 환경 생성본
     - 컬렉션 TTL 로 지워진 기록
   - 운영 판단 전에 사용자에게 PDF 의 취득 경로를 확인할 필요가 있다.
2. **인생의 책 AI 가 30일 동안 4/4건 `DELIVERY_STUCK`(저장 파트 0, 전부 환불)이다.** 흑월과 다른 장편 유료 상품의 실제 무결과 사례다.
3. **흑월 결제 `cab8a4` 는 로컬에서 CANCELLED 인데 PortOne 원시 status 는 paid 로 남아 있다.** 정합성 점검이 필요하다(조회만 했다).
4. **vedic_ai_prompt_generator 1건이 11-10부터 `PAID_NARRATIVE_REVIEW_REQUIRED` pending 이다**(23일째).
5. **H3: prepared 의 첫 게시 DLQ 는 paidConfirmedAt > sentAt 이라 무시된다.** 그 뒤 cron 재디스패치에만 의존한다.
6. **ggul 큐: 5xx 가 약 2.5분 이어지면 DLQ 로 가서 `QUEUE_RETRIES_EXHAUSTED` review_required 가 된다**(5절 제안 1).
