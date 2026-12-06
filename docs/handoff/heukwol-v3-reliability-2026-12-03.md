---
status: done
updated: 2026-12-06
next: 없음 — 완료(v3 운영 ON, 26장 궁 교정 fc36d2742c 포함 배포 run 47620279544 는 다른 세션 dispatch)
---

# 흑월 신뢰성 보강 + v3 재설계 + 결과 UI 개편 (2026-12-03)

## 첫 행동
1. `Set-Location D:\Development\codedestiny-worktrees\heukwol-v3-reliability-20261203-144816` (모든 작업은 이 워크트리에서. 공유 체크아웃 d:\Development\code-destiny 에는 다른 세션 미커밋 파일이 있으니 절대 건드리지 말 것)
2. `git status` 로 clean 확인, 이 문서의 `next` 단계부터 진행
3. 끝나면 아래 단계 체크박스·결과 갱신 → 검증한 파일만 커밋 → 요약 반환

## 지금 상태
- 브랜치 `wt/heukwol-v3-reliability-20261203-144816` (base `a958127d79`, origin/main 추적)
- 워크트리: `D:\Development\codedestiny-worktrees\heukwol-v3-reliability-20261203-144816` (node_modules·.env 정션 링크)
- 계획 원본: `C:\Users\user\.claude\plans\pasted-content-id-2f15-melodic-popcorn-of-9a4d44de-af8a-4875-8919-fd226c275a7c.md` (사용자 승인 2026-12-03)
- 고객 결함 원천: 「2027 흑월의 경고」 PDF(72쪽, 辛巳 일주·명궁 무곡천부, 질문=내년 지인과 디자인 일 시작)

## 승인 상태 (원문 요지, 2026-12-03)
- RED 작업. 계획 승인됨(ExitPlanMode 2026-12-03).
- "LLM은 전부 mock으로 검증한다. 실호출은 마지막에 사용자 승인으로 정확히 1회만 하고, 그 최종 생성 결과 전문을 사용자 검수용으로 전달한다(요약 대체 금지, 길면 로컬 파일 + 절대 경로)." → **실호출 승인 아직 없음. B4 에서 따로 묻는다.**
- "실결제·운영 DB 쓰기·환불 실행 금지." "운영 데이터는 읽기만 한다(관리자 조회 경로·기존 스크립트 사용, 쓰기 금지)."
- "`.env*`, `package-lock.json`, `worker/wrangler.toml` 구조, `dist/` 수정 금지. 큐 concurrency 같은 wrangler 값 변경이 필요하면 고치지 말고 근거와 함께 사용자에게 제안한다."
- "이미 저장된 구매 결과는 절대 삭제·변경하지 않는다. 진행 중인 기존 세션은 기존 판으로 끝나게 하고(버전 핀), 새 세션부터 v3."
- "운영 반영: 사용자가 실호출 결과물을 검수해 "OK"라고 답한 뒤, CI 녹색 상태에서 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`을 1회 실행한다. 그 전에는 push까지만." → **운영 승인 아직 없음.**
- 추가 요청(2026-12-03): "흑월 같은 경우는 이전에 검은 달로 표현한 이미지로 표시되도록 해줘" → `public/images/novel/world/heukwol.webp` (`/world` 흑월 초상, 검은 달 단독 그림)로 확정.

## 작업 규칙과 함정
- 브랜치·PR 만들지 않는다. 이 wt 브랜치에서 작은 커밋 → 끝에 main 에 plain `git merge` → `npm run sync:public` 재실행 → push.
- 단계마다 `npm run check:fast` 1회, `git status`/`git diff --stat` 확인 후 검증한 파일만 커밋. `git add .` 금지.
- mock 테스트 러너: `node scripts/run-mock-tests.mjs <paths>` (jest=__tests__/worker, node:test=__tests__/ui). jest 직접 실행 금지.
- 새 verify 스크립트는 check:fast·CI 에 배선해야 실제로 돈다. 변이로 무는지 확인.
- 새 LLM 파일은 `git add -N` 후 AI 인벤토리 갱신이 필요할 수 있음(가드가 알려줌).
- CRLF: Edit 도구가 CRLF 를 떨굴 수 있음 — 기존 파일 줄바꿈 유지.
- 결제 파일(worker/payments/**) 수정 전후 paid-gate-auditor 에이전트로 점검. 동결 매니페스트는 payment-freeze 절차(--update).
- 이미지 확인은 visual-checker 에이전트로(메인에서 이미지 Read 금지).
- 과금 LLM 호출 절대 금지(B4 승인 전). 생성 테스트는 mock.
- 범위 밖 결함은 고치지 말고 이 문서 "범위 밖 보고"에 적는다.

## 설계 (코드 조사 결과 요약)
- 파이프라인: `worker/payments/index.js` confirmOrder(L976/L1014)·moonstone(L1847, !alreadyUnlocked 일 때만)·pass-check(L2033)·moonstone/spend(L2131) → `worker/payments/ggul-delivery.js` `dispatchPaidGgulPurchase`(promotePaidIntentForPurchase + enqueuePreparedGgulPurchase, allSettled). 미디스패치: regrant 경로·legacy coin-gate·alreadyUnlocked 분기 → prepared outbox(+5분, 24h 백오프) 의존.
- 큐: `worker/lib/ggul-delivery-queue.js` — job key sha256([service,userId,recordId]); 진행 시 1s, 정체 시 min(1h, 30s·2^stalls) (L124); 4xx(429 제외)→review_required. GGUL_LEASE_MS=330000. `ggul-native-delivery.js` deferStoredGgulDelivery: 큐 바인딩 있으면 /continue 는 enqueue 만(Toss·admin 예외).
- cron: `*/10` → `consultation-recovery-task.js`(어댑터당 10분 1건), `paid-delivery-stuck.js` STUCK_SETTLE_STALLS=6.
- wrangler: ggul consumer max_batch_size=1, max_concurrency=1, max_retries=5, retry_delay=30, DLQ ggul-delivery-dlq-production. (수정 금지, 제안만)
- 흑월: `worker/routes/heukwol.js` (V2 3회×3라운드 → holdHeukwolForRetry 7일 → 환불), `worker/lib/heukwol-report.js` (27장 v2, 질문이 모든 장에 들어감, prefix 1900~2200자, temp 0.4, 16000 토큰), `worker/lib/heukwol-analysis.js` (heukwol-monthly-v2; limitation "점검 우선순위", method "시빌라 annual-v1" 노출 = B0#8).
- 재사용 엔진: `worker/lib/ziwei-ai-chart.js` applyMajorLuck(L354)/buildMinorLuck(L378)/yearlyLuckFor(L442), `lib/ziwei-derived-facts.js` sihuaLandings/sihuaOverlaps, `lib/ziwei-minor-limit.js`, `worker/lib/life-book-ai-saju.js` buildMajorLuck(L584)/BRANCH_HARM_PAIRS/DIRECTIONAL_GROUPS/buildLuckNatalInteractions, `worker/lib/saju-luck-judgement.js`, `lib/korean-calendar/daeun.js`. 고정 문구 출처 `sibyl-annual.js` DOMAINS L11-16.
- UI: `app/heukwol/HeukwolResult.tsx`(voices: 흑월 03-720.webp → 검은 달로 교체), `app/heukwol/pdf.ts`(jsPDF), `HeukwolClient.tsx`(폴링), 재사용 `components/fortune/reader/ChapterReaderDock.tsx`, `components/fortune/GenerationProgress.tsx`. mock `scripts/fixtures/mock-heukwol.mjs` (`CD_MOCK_HEUKWOL_FLOW=1`). `/heukwol/?result=` noindex 없음. 토큰 `--hw-*`.
- 기록 레지스트리 `lib/records/reading-registry.js:70` 은 `['analysis','chapters']` 필수.
- 결정(사용자 미확인이지만 계획 승인으로 채택): 출생시각 입력 게이트 유지(B1 "블록만 제외"=계산 실패 격리로 해석). Toss 사본(`worker/toss/native-heukwol.js`) v3 범위 밖.

## 단계
- [x] A0 운영 진단 (결과: docs/handoff/heukwol-delivery-a0-2026-12-03.md — 큐 job·prepared 운영 0건, 흑월 결제 1건 PG 취소, 생성 세션 0; H1·H2·H4·H5·H6 참(코드 근거), H3 부분; fallback 기본 OFF 권고; wrangler 제안 retry_delay 30→120~300s 또는 max_retries 5→8, concurrency 1→2)(읽기 전용): 기존 admin 스크립트(scripts/admin/audit-ggul-delivery-health.mjs, report-paid-delivery-health.mjs, report-consultation-delivery-health.mjs, audit-paid-consultation-delivery.mjs)를 조회 모드로만. 서비스별 30일 성공/멈춤/실패+환불/DLQ/prepared dead-letter 비율, 첫 장·완료 p50/p95, 실패 코드. H1~H6 실측 판정(실측/추정 구분). 결과 → `docs/reports/heukwol-delivery-a0-2026-12-03.md` (개인정보·비밀값 없이 집계만).
- [x] A1 불변식 + fail-closed 가드(`scripts/verify-paid-llm-queue-coverage.mjs`, check:fast·CI 배선, 변이 확인) → 커밋 (d6b2a0a3f3, 테스트 62d30f4227)
- [x] A2 큐 회전(품질 실패 vs 제공자 오류 분리)·워치독(기존 10분 cron)·결정적 fallback(플래그 기본 OFF)·알림 → 커밋. wrangler 값 제안은 보고서에만. (07cc974e6f, 테스트 eb682b687c)
- [x] A3 mock 테스트 전 시나리오(계획 참조) — A1/A2 와 함께
  - [x] A1분(`__tests__/worker/ggul-delivery-invariants.test.js`, 16건, 62d30f4227): 웹훅 선행·확정만·중복 웹훅·재조정만·큐 바인딩 없음 대체 경로·재지급 디스패치(1건 실패 격리)·이용권(pass-check)·월정석(coin-gate/moonstone·moonstone/spend)·환불/환불대기/취소/회수 주문은 제공자 호출 전 차단·취소 웹훅 미디스패치·동시 디스패치 3건 중 1건만 admitted
  - [x] A2분(`__tests__/worker/heukwol-queue-delivery.test.js` 15건 + `ggul-delivery-queue.test.js` 4건 + `heukwol-basis-quality.test.js` 1건, eb682b687c)
- [x] B1 v3 엔진 `worker/lib/heukwol-v3-analysis.js` → 커밋 (`01721ceae6`)
- [x] B2/B3 v3 27장 프롬프트·결정적 검증기·플래그 `HEUKWOL_REPORT_V3_ENABLED`(기본 OFF)·버전 핀·B0 10건 회귀 테스트 → 커밋 (cfd698ecd2 · 384136b3b8 · 9e7ef85b0b · c01a2cd5c1 · 748302ed55 · a7fd67a69f)
- [x] C 결과 UI·PDF 개편 + 검은 달 흑월 아바타(원본 novel/world/heukwol.webp, 정사각 크롭 x127 y100 w390 → black-moon-{160,320}.webp + PDF용 jpg) + noindex + 캡처 → 커밋 (05ecdc3650 · 0d841d4614 · 04ff354a9c · 3daa054d5c · b51ca4d290 · 3ab26528af)
- [x] B4 mock: 골든 5종 v2/v3 채점·엔진 점검·실호출 계획 (결과: docs/handoff/heukwol-v3-golden-2026-12-03.md)
- [x] B4 월 등급 보정 risk-2 (2026-12-04, 사용자 결정 "월 임계값 먼저 보정", `d10d99fa94`): 월 평이/주의/경계/위험 합계 0/1/19/40 → 13/16/26/5, 새 토큰 `38308bcfe422ed58`
- [x] B4 실호출 1회 → 전문+PDF 전달 → 사용자 "오케이"(2026-12-04, 아래 "B4 실호출 + 출시 승인" 절)
- [x] v3 2차 품질 수정(live2 결함 1~11, 2026-12-05, 아래 절)
- [x] 3차(마지막) 실호출·결정적 교정·v3 플래그 ON 커밋·main push (2026-12-05, 아래 "3차 실호출 + 운영 반영" 절)
- [ ] 출시: main merge → sync:public → check:pre-push → push → CI 녹색 → (OK 후) production dispatch 1회 → v3·fallback 플래그 질문 → 정리(워크트리 배수, 이 문서 done)

## 결과 기록
(각 단계 에이전트가 여기에 커밋 SHA·명령·출력 요지를 추가)

### A1 + A3(A1분) — 2026-12-03 (push 안 함)
- 커밋
  - `d6b2a0a3f3` feat(payments): `worker/payments/index.js` 재조정 재지급 주문 디스패치(`dispatchRegrantedOrders`, 결제 슬롯 밖, 주문별 실패 격리, 반환값 `regrantDispatched`), `scripts/verify-paid-llm-queue-coverage.mjs`(신규), `package.json`(`verify:paid-llm-queue-coverage`), `scripts/lib/change-risk.mjs`(deep 규칙·셀프테스트), `scripts/run-paid-gate-suite.mjs`(유료 게이트 묶음), `.github/workflows/paid-flow-gates.yml`(입력 lib 3개 트리거)
  - `62d30f4227` test(payments): `__tests__/worker/ggul-delivery-invariants.test.js`(16건, fetch 함정으로 제공자 호출 0 확인)
- 불변식 매핑: (1) 확정 1회=멱등 작업 1개 → 동시 디스패치·중복 웹훅·클라이언트 재생 테스트 / (2) 웹훅은 기록+enqueue+200, LLM 호출 없음 → 웹훅 선행 테스트(fetch 함정) / (3) 클라이언트는 선택 → 확정만·웹훅만·재조정만 테스트 / (5) 정체 주문은 기존 `*/10` cron(가드가 배선 존재를 검사, 새 장치 없음) / 디스패치 누락 경로 → 재조정 재지급에 디스패치 추가 / (8) 가드는 check:fast(critical의 run-paid-gate-suite)·CI(paid-flow-gates)에 배선, 변이 확인.
- 가드 출력: `npm run verify:paid-llm-queue-coverage` → "LLM 판매 키 83개(prepared 29 · narrative 19 · channel 33 · 예외 2), 큐 상품 per_use 47개, 배선 11개, 변이 21/21 탐지". 예외 2개: palm-reading-general, compat-saju-compatibility(근거는 스크립트 QUEUE_EXCEPTIONS). 실제 파일 변이(디스패치 줄 제거)로도 가드가 실패하는 것을 확인함.
- 테스트 변이: `dispatchRegrantedOrders` 의 `await notify(...)` 제거 → 2건 실패 → 원복.
- 검증 명령
  - `node scripts/run-mock-tests.mjs jest __tests__/worker/ggul-delivery-invariants.test.js` → 16/16
  - `node scripts/lib/change-risk.mjs --self-test` → 93/93, `node scripts/resolve-paid-gate-scope.mjs --self-test` → 34/34, `npm run verify:guard-wiring` → OK(새 verify 배선됨)
  - `npm run check:fast` 1회 → tier critical, exit=0 (node:test pass 6379/fail 0, jest 530 suites·9489 passed·1 skipped)
  - paid-gate-auditor 감사: 차단 없음. `verify-payment-freeze` 통과(index.js 동결 대상 아님, --update 불필요), payment-choice-parity·billing-pass-policy·portone-single-payment·payment-reconcile·paid-llm-delivery PASS.

### A2 + A3(A2분) — 2026-12-03 (push 안 함)
- 커밋
  - `07cc974e6f` feat(heukwol): `worker/lib/ggul-delivery-context.js`(`GGUL_DELIVERY_RETRY_HEADER`='X-Ggul-Delivery-Retry'), `worker/lib/ggul-delivery-queue.js`(재시도 종류 분기), `worker/lib/ggul-delivery-model.js`(`qualityStalls: Number` — strict 스키마라 선언 필수), `worker/lib/heukwol-fallback-chapter.js`(신규), `worker/routes/heukwol.js`(헤더 표시·fallback 채움·시작 핀)
  - `eb682b687c` test(heukwol): `__tests__/worker/heukwol-queue-delivery.test.js`(신규 15건, 실제 큐 소비자+실제 흑월 라우트, LLM mock), `ggul-delivery-queue.test.js`(+4), `heukwol-basis-quality.test.js`(+1)
- 설계(코드에 반영된 결정)
  - 큐 회전: 진행 없는 202 응답이 헤더 `quality` 일 때만 10 s 뒤 재시도, `stalls` 는 그대로, job 당 `qualityStalls < 12` 상한(진행하면 0으로 리셋). 헤더 없음·`provider`·그 밖의 값은 기존 `min(1h, 30s·2^stalls)`. 진행 후 1 s 지연 유지. 헤더를 내는 곳은 흑월뿐이라 다른 서비스 회전은 바이트 단위로 같다(테스트로 고정). 실제 송신 지연은 `publish()` 가 delay−1 s 로 보낸다(품질 9 s, 제공자 59 s·119 s…).
  - 흑월 V2: 검증 거부 → `quality`, `isHeukwolTransientError`(시간 초과·JSON 깨짐·제공자 오류) → `provider`. 저장 5xx 는 기존대로 `PROVIDER_OR_STORAGE_PENDING` → `message.retry(30)`.
  - 워치독: 새 장치 없음. 기존 `*/10` cron 의 `dispatchGgulDeliveryOutbox`(만료 리스·잃은 메시지 재게시)와 `runGgulDeliveryNotifications`(STALE_DELIVERY_LEASE·DELIVERY_PROGRESS_STALLED 30분·완료 메일 `sendGgulCompletionMail`)가 이미 덮는다. 알림도 `ggul-delivery-notifications.js` 재사용(코드 변경 없음).
  - fallback: `HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED` 가 정확히 문자열 'true'(앞뒤 공백 허용)일 때만 ON. 시작 때 `metadata.deterministicFallback='heukwol-fallback-v1'` 핀. 라운드 소진 시 **핀과 현재 플래그가 모두 참**일 때만 채움(플래그를 끄면 즉시 기존 hold/환불로 복귀 = 킬 스위치, remedyFactsPinned 와 같은 규칙). 장은 분석값(월 사주·화기 자미 구간·luckJudgement·분야 우선순위, 원국은 일주·오행 개수·명궁 주성)만 쓰고 질문 글·공포 표현 없음, `fallback:true`. 27장 전부 strict `validateHeukwolChapterV2` 통과(두 프로필). 플래그 OFF 면 메타데이터 키조차 생기지 않는다. 메시지 1개 = 장 1개 유지. wrangler.toml·vars 변경 없음.
- 변이 확인: `GGUL_QUALITY_RETRY_LIMIT=0` → 2건 실패, fallback 분기 `false&&` → 1건 실패 → 둘 다 원복.
- 검증 명령
  - `node scripts/run-mock-tests.mjs jest __tests__/worker/heukwol*.test.js __tests__/worker/ggul-delivery*.test.js` → 8 suites, 192 passed
  - `npm run check:fast` 1회 → tier critical, exit 0 (jest 531 suites·9509 passed·1 skipped). 새 파일은 실행 당시 미추적이라 `git add -N` 뒤 eslint(4파일)·verify:worker-no-undef·no-nested-retry·staging-llm-mock·ai-consultation-flows·paid-llm-queue-coverage 를 따로 다시 돌려 모두 exit 0.
- **wrangler 값 제안(수정 안 함):** ggul consumer `retry_delay 30→180`(또는 `max_retries 5→8`)과 `max_concurrency 1→2` — 근거: A0 에서 5xx 가 5회×30 s≈2.5분만 이어져도 DLQ→review_required 가 되고(코드), 영냥이 레인은 concurrency 2 로 30일 p95 ≤1,075 s(실측); 이번 A2 로 품질 실패는 큐 재시도와 무관해져 제공자 장애만 이 값의 영향을 받는다.

### B1 — 2026-12-03 (push 안 함)
- 커밋 `01721ceae6` feat(heukwol): `worker/lib/heukwol-v3-analysis.js`(신규), `__tests__/worker/heukwol-v3-analysis.test.js`(신규 14건), `docs/context/heukwol-v3-risk-formula.md`(신규, 공식·임계값·정렬·근거 규칙·보정 기록), `worker/lib/sibyl-annual.js`(+2, `SIBYL_DOMAIN_RULES` export만)
- 설계(코드에 반영된 결정)
  - `buildHeukwolV3Analysis(birth, year, now, {env, calculators})` 는 `buildHeukwolAnalysis` 결과를 확장한다(출생시각 게이트 `HEUKWOL_BIRTH_TIME_REQUIRED` 유지). 블록 4개 `ziweiDecade`·`sajuDaeun`·`riskScan10`·`monthsV3` 는 각자 try/catch, 실패는 `unavailable:[{block,reason}]`. 계산기는 DI(`lifeBookSaju, luckInteractions, sihuaLandings, minorLimit, luckDynamics`)라 격리 테스트가 가능하다. `riskScan10` 은 사주·자미 두 맥락이 다 필요해 어느 쪽이든 실패하면 빠진다.
  - 점수: 사주·자미는 **합산하지 않는다**. 등급 평이/주의/경계/위험, 임계값 `yearSaju [3,6,9]`·`yearZiwei [1,3,5]`·`monthSaju [2,4,6]`·`monthZiwei [1,2,3]`. `crossAlert` 는 두 체계 모두 경계(level 2) 이상일 때만. top3 정렬: crossAlert 수 desc → 경계 이상 칸 수 desc → peak desc → 연도 asc(결정적).
  - 월: 사주는 절기월, 자미는 음력월로 나누고 분석 연도와 다른 음력 연도는 "2026년 음력 12월"처럼 앞에 붙인다(중복 "음력 11월" 해소). 쉬어 갈 구간은 주요 경보와 겹치지 않는 구간 중 peak 최저 → 최장 → 최초, 모두 겹치면 fallback + `overlapsAlert:true`.
  - 근거 정확성: 방합·삼합은 지지가 전부 있을 때만(아니면 `evidenceChecks.droppedRelations`), 형과 해를 섞지 않는다, 궁 이름은 차트에서만. 사용자 문구는 "자·미 해(子未害)" 형식, 금지어 `HEUKWOL_V3_FORBIDDEN_USER_TERMS`=['시빌라','annual-v1','점검 우선순위','자미해'].
  - 근거 팩: `buildHeukwolV3EvidenceItems`/`buildHeukwolV3EvidencePacks` → 항목 `{id,label,kind,facts}`, 섹션 verdict·natal·daeun·decade·riskMap·overview·question·plan·domain:<id>·month:<n>. id 고유·결정적.
- 보정: 첫 임계값이 등급을 포화시켜 6개 프로필 월 점수 분포(0:32, 1:73, 2:141, 3:152, 4:92, 5:42, 6:31, 7:11, 8:2)로 재보정.
- 변이 확인: 방합/삼합 지지 전부 존재 검사 제거 + crossAlert 를 OR 로 → 2건 실패 → 원복 후 14/14.
- 검증 명령
  - `node scripts/run-mock-tests.mjs jest __tests__/worker/heukwol-v3-analysis.test.js __tests__/worker/heukwol.test.js __tests__/worker/heukwol-basis-quality.test.js __tests__/worker/heukwol-queue-delivery.test.js __tests__/worker/sibyl-annual.test.js` → 5 suites, 122 passed
  - 새 파일 `git add -N` 뒤 `npm run check:fast` 1회 → tier critical, exit 0 (node:test 6379 pass·0 fail, jest 532 suites passed·1 skipped, 9523 passed·1 skipped, verify:doc-freshness 통과)
- 고객형 프로필(1985-06-11 11:30 여, 乙丑 壬午 辛巳 癸巳, 명궁 무곡·천부, 기준 2027, now 2026-11-06) 주요 출력
  - 현재 대한: 전택궁 36–45세(2020–2029), 대한사화 화록 무곡@명궁·화권 탐랑@복덕궁·화과 천량@노복궁·화기 문곡@자녀궁. 다음 대한 관록궁(2030, 46세).
  - 2027 유년: 질액궁, 유년 화기 거문@전택궁(대한 화기 자녀궁과 대궁), 소한 부모궁(43세).
  - 대운 丙戌(2024–2033, 정관/정인), 관계 병·신 합(丙辛合)/일주, 병·임 충(丙壬沖)/월주. 다음 대운 丁亥(2034~). 원국 관계 을·신 충(乙辛沖), 축·오 해(丑午害).
  - 10년 top3: 2031(대인관계 crossAlert, peak 위험), 2034, 2035. 2027: 일 사주 경계, 재물 사주 주의/자미 경계, crossAlert 없음.
  - 다른 프로필 top3: 뉴욕 1990-07-15 23:45 여 → 2034·2035·2033, 1984-02-03 04:10 남 → 2036·2027·2028.

### B2/B3 — 2026-12-03 (push 안 함, 실호출 0회)
- 커밋(순서: 엔진 배선 → 프롬프트 → 검증기 → 라우트/플래그 → 테스트)
  - `cfd698ecd2` feat(heukwol): `worker/lib/heukwol-report.js` v3 27장 목록·플래그 `heukwolReportV3Enabled`(정확히 문자열 'true'만 ON)·근거 선택
  - `384136b3b8` feat(heukwol): v3 장 프롬프트(세 목소리 구조, 근거 팩, 원문 질문은 1·26·27장에만)
  - `9e7ef85b0b` feat(heukwol): `worker/lib/heukwol-v3-validate.js`(신규, strict 는 soft 이슈 코드로 거부, relaxed/final 은 결정적 교정) + `generateHeukwolChapterV3`
  - `c01a2cd5c1` feat(heukwol): `worker/routes/heukwol.js` 새 세션만 `deliveryPlanVersion:3` 핀(V2 스위치와 V3 스위치가 모두 켜져야 함), fallback 장 v3 스키마, 기존 테스트 mock 갱신
  - `748302ed55` test(ggul-native): `ggul-native-preparation.test.js` vm 하네스에 `heukwolDeliveryV2Enabled`/`heukwolReportV3Enabled` 스텁 추가(prepare 경로가 분석 전에 두 플래그를 읽게 되어 check:fast 에서 ReferenceError 1건 → 수정)
  - `a7fd67a69f` test(heukwol): `__tests__/worker/heukwol-v3.test.js`(신규 16건)
- 설계(코드에 반영된 결정)
  - v1·v2 경로 바이트 동일, 플래그 OFF(`{}`·'1'·'TRUE'·V2 스위치 off)면 메타데이터·분석·프롬프트가 기존과 같음(테스트 고정). 진행 중 세션은 핀한 판으로 끝남.
  - v3 생성 설정: 출력 16000 토큰, temperature 0.65, 장 최소 1280자, 프롬프트 예산 47,500 토큰.
  - 계산 블록 누락(`unavailable`) 시에도 27장 모두 생성하고 대운·자미 대한·위험 지도 장은 "빠졌다"고 밝힌다. fallback 장도 같은 고지.
  - neoBasis 사주: B1 의 `relabelDeep` 가 상호작용 라벨 표기만 바꿈(v2 "천간충 을신충(년주·일주)" ↔ v3 "을·신 충(乙辛沖)"). v3 는 일관된 새 표기를 유지하고, 테스트는 괄호·가운뎃점·공백 정규화 후 v2 와 값이 같음을 확인.
- B0 10건 회귀 매핑(heukwol-v3.test.js): #1 질문 지배(질문은 1/26/27장 프롬프트만, strict `QUESTION_DOMINANT`, relaxed question-trim) / #2·#3 대운·자미 대한·위험 지도 근거(위험 지도 ≥2개 연도) / #4 12개월 앵커 고유·`MONTH_ANCHOR`·월 반복(`CHAPTER_REPEATED` 또는 `MONTH_SIMILAR`)·`STOCK_PHRASES` / #5 `EVIDENCE_MISMATCH`(재백궁·사오미 방합)·`LUNAR_SPLIT` / #6 어투 정규화 / #7 나열·지시어·오타·신호 뒤바뀜 교정 / #8 금지어 제거·method/limitation 정상·자미두수 주석 / #9 페르소나·`WARNING_SHAPE`·경고 ≤4문장 / #10 scene 누락 `CHAPTER_INVALID`·final scene 분할·`UNSUPPORTED_CLAIM`.
- 실측: 3월 장 프롬프트 6,505자(토큰 상한 추정 12,020), 최대는 위험 지도 장 약 21,430 토큰(예산 47,500 이내). 원문 질문은 1·26·27장 프롬프트에만 있음.
- 변이 확인: `heukwolV3Prompt` 의 `if (chapter.question)` → `if (true)` → 2건 실패 → HEAD 에서 복원.
- 검증 명령
  - `node scripts/run-mock-tests.mjs jest` heukwol-v3·heukwol·heukwol-queue-delivery·heukwol-basis-quality·heukwol-v3-analysis·ggul-delivery-queue·ggul-delivery-invariants → 7 suites, 188 passed
  - 같은 러너로 ggul-delivery-adapters·notifications·status·record-library → 4 suites, 69 passed
  - `verify:staging-llm-mock` PASS, `verify:paid-llm-queue-coverage` ok(83 키, 변이 21/21), `verify:ai-prompt-billing-policy` PASS, `verify:ai-locale-pipeline` ok(14 불변식), `verify:ai-consultation-flows` exit 0
  - `npm run check:fast` 1회(새 테스트 `git add -N` 상태) → tier critical, node:test pass 6379·fail 0, jest 532 suites passed·1 failed·1 skipped(9538 passed·1 failed·1 skipped). 실패 1건은 위 `ggul-native-preparation` 스텁 누락 → 수정 후 `node scripts/run-mock-tests.mjs jest __tests__/worker/ggul-native-preparation.test.js __tests__/worker/heukwol-v3.test.js` → 2 suites, 54 passed. check:fast 전체 재실행은 하지 않음(나머지 스위트는 같은 실행에서 통과).

### C 결과 UI·PDF 개편 (2026-12-03)
- 커밋(순서대로)
  - `05ecdc3650` 흑월 검은 달 아바타(`public/images/novel/world/heukwol.webp` 정사각 크롭 → black-moon-{160,320}.webp + PDF용 jpg), 웹 리더·PDF 공통
  - `0d841d4614` v3 타입·mock 시드(`heukwol:mock-v3`·`-generating`(9장)·`-retry`(14장)·`-refund-pending`(3장))·생성 중 v3 세션만 `partialChapters` 반환(v1/v2 응답 불변, 워커 테스트 1건 추가)
  - `04ff354a9c` 표시 모델 `app/heukwol/v3/model.ts`(판결·12×5 경보표·달 머리말·10년 흐름·근거 카드, `cleanTerms` 로 내부 용어 제거·"자·미 해(子未害)" 표기) + `__tests__/ui/heukwol-v3-model.test.mjs` 3건
  - `3daa054d5c` PDF `app/heukwol/v3/pdf-v3.ts`(판결 표지·경보표·10년 흐름·부 단위 쪽 나눔·묶음 유지·차례 링크)
  - `b51ca4d290` 웹 리더 `HeukwolV3Result.tsx`·`heukwol-v3.module.css`(--hw-* 토큰만, 새 hex 없음; 고정 차례·달 바로가기, 읽던 위치 localStorage try/catch, 흑월 어두운 인용·연이 장면·네오 4칸·체크리스트·부록 근거 카드), `HeukwolResult.tsx` 는 v3 판정 시에만 새 리더(그 외 기존 화면 그대로)
  - `3ab26528af` 생성 화면 `GenerationProgress` 재사용 + 안내 "창을 닫아도 괜찮아요. 완성되면 보관함(/records/)에 저장되고 알림을 보내 드려요." + 완성된 장 순차 표시, `?result=` 결과·생성 화면 `noindex, nofollow`(SEO 를 같은 파일이라 이 커밋에 묶음), sitemap 서명 갱신
- 검증
  - `npm run check:fast` → tier critical, EXIT=0: node:test pass 6382·fail 0, jest 533 suites passed·1 skipped(9540 passed). (첫 실행 2회는 sitemap 서명 드리프트와 resume 테스트 stub 누락으로 BLOCKED → `npm run sitemap:generate`·stub 수정 후 통과.) 막대 정렬 수정이 실행 도중 들어가 `npx tsc --noEmit --incremental` 오류 0, `verify:sitemap-drift` OK(1118 URL) 재확인.
  - 단독: `node --test` heukwol-paid-resume 15/15, heukwol-v3-model 3/3; `node scripts/run-mock-tests.mjs jest __tests__/worker/heukwol-v3.test.js` 17/17.
  - SEO: `/heukwol/` 랜딩 index 유지, title "흑월의 경고 — 월별 흐름과 대비 상담", canonical /heukwol/, H1 "흑월의 경고"(결함 없음, 손대지 않음). `?result=` 5개 시드 × 3폭 모두 `meta robots=noindex, nofollow`. 결제 화면 색인 정책·sitemap 대상 불변.
- mock PDF: `D:/Development/Temp/claude/40e1d9fc07e84b89/9a4d44de-af8a-4875-8919-fd226c275a7c/scratchpad/captures/heukwol-mock-v3.pdf` — **55쪽, 빈 쪽 0, 글 적은 쪽 0, 차례 링크 2·3쪽**(스크립트로 쪽별 텍스트·그림 연산자 수 계산). 목표 "약 40쪽" 초과 이유: mock 장당 약 1,750자 × 27장 + 장면 카드 묶음 유지. 40쪽 근처로 줄이려면 본문 10pt 미만 또는 카드 분할 허용이 필요 → **사용자 결정 사항**(B4 실호출 결과 분량으로 다시 판단 권장). 렌더 확인 쪽: 같은 폴더 `pdf-v3-p01/p04/p05/p49/p50/p51.png`.
- 캡처: 같은 폴더 `before-*`(변경 전 v2·v3 시드) / `after-*`(변경 후, 360·390·1280, 쿠키 동의 쿠키로 배너 제거, 장 머리말 맞춤). 전 시드·폭 가로 넘침 0, 페이지 오류 0.
- visual-checker 판정(이미지는 메인에서 읽지 않음)
  - PDF: 배치 통과(잘림·깨진 글자·내부 용어 없음). 지적된 금색 작은 글자·p50 낮은 글 밀도·평이 칸 테두리·질문 카드 묶음은 수정 완료.
  - 웹: v2 는 변경 전후 동일(top 캡처는 배너 영역 외 픽셀 일치, 장 구조 동일, v3 요소 섞임 없음). v3 표지·경보표(위험 8.12·경계 10.56·주의 13.49·평이 5.99 :1)·달 머리말·7월 대체 안내·네오 4칸·체크리스트(label 이 행 전체, 행 47px)·부록 카드 통과, 4.5:1 미만 글자 없음, 내부 용어 노출 없음. 재판정 과정에서 고친 것: 생성 화면 진행 문구 중복, 1280 한국어 줄바꿈(.v3 keep-all + 제목 text-wrap:balance), 기간 막대 "숨 돌릴 틈" 색이 범례와 다름(opacity 제거), 겹친 구간에서 낮은 등급이 높은 등급을 덮음(낮은 등급부터 칠함, PDF 동일).
  - 남은 경미 사항(미수정): 360 달 칩 줄의 다음 칩 단서가 8px 로 약함(의도된 가로 스크롤 행); 기간 막대는 주의·경계를 같은 금색으로 칠함(경보표는 두 색 구분, 글자 라벨 있음); "10년 안에서 / 단단히 / 준비할 해" 3줄; 부록 날짜 "1월 / 31일" 줄바꿈; PDF muted 글자 측정 4.46:1(안티앨리어싱 추정, 색값 기준 약 6:1)·p10 구분선 위치·p33 과부 1줄·표지 칩 설명 열 정렬·흑백 인쇄 시 교차 표시와 위험 구분 어려움. 개발 환경 Next 표시 아이콘이 360·390 독의 "16/27" 을 가림(개발 전용).

### B4 mock — 2026-12-03 (push 안 함, 실호출 0회)
- 상세와 실호출 계획: `docs/handoff/heukwol-v3-golden-2026-12-03.md`
- 산출물
  - 골든 채점 스크립트 `scripts/heukwol-v3-golden.mjs`: 기본 mock, `--live` 는 승인 토큰과 `--env-file` 이 있어야 실행된다(fail-closed).
  - 테스트 `__tests__/ui/heukwol-v3-golden.test.mjs` 2건
  - PDF 시드 훅 `scripts/fixtures/mock-heukwol.mjs` `heukwol:golden-live`
- 엔진: 5종 모두 대한·대운·10년 스캔·월 블록 12개를 만들었고, `unavailable` 은 `[]` 이다.
- 월 주경보 등급은 경계·위험뿐이다. 평이한 달은 0개, 위험은 12달 중 6~10달이다. (risk-1 기준. 2026-12-04 risk-2 로 보정, 아래 절)
- v2/v3 비교 (mock 실측, 5종). mock 한계 때문에 relaxed·final 통과 수, 본문의 대운·대한 수, clean 초안의 REPEATED 는 실제 값이 아니다.

| 지표 (v2 → v3) | customer | love-1992m | money-1978f | family-2001m | work-1969f |
|---|---|---|---|---|---|
| 전달 장 (결함 주입) | 27 → 27 | 27 → 27 | 27 → 27 | 27 → 27 | 27 → 27 |
| strict 통과 (결함) | 27 → 1 | 27 → 1 | 27 → 1 | 27 → 1 | 27 → 1 |
| v3 relaxed/final 통과 (결함) | 22/4 | 22/4 | 22/4 | 22/4 | 22/4 |
| 총 글자 (결함) | 40785 → 38143 | 40836 → 38125 | 40840 → 38117 | 41152 → 38067 | 40679 → 38142 |
| 첫 프롬프트에 질문 원문 장 (clean) | 27 → 3 | 27 → 3 | 27 → 3 | 27 → 3 | 27 → 3 |
| 본문 질문 되풀이 장 (결함) | 26 → 0 | 26 → 0 | 26 → 0 | 26 → 0 | 26 → 0 |
| 프롬프트 대운 언급 장 (clean) | 27 → 20 | 27 → 20 | 27 → 20 | 27 → 20 | 27 → 20 |
| 프롬프트 대한 언급 장 (clean) | 0 → 25 | 0 → 25 | 0 → 25 | 0 → 25 | 0 → 25 |
| 월 연속 4-gram Jaccard 최대 (결함) | 0.231 → 0.2 | 0.231 → 0.196 | 0.231 → 0.191 | 0.235 → 0.2 | 0.236 → 0.197 |
| 월 전 쌍 Jaccard 최대 (결함) | 0.242 → 0.201 | 0.239 → 0.201 | 0.233 → 0.197 | 0.235 → 0.2 | 0.236 → 0.197 |
| 근거 오류 문장 (결함) | 10 → 0 | 10 → 0 | 10 → 0 | 10 → 0 | 10 → 0 |
| 연이 합니다 문장 (결함) | 18 → 0 | 18 → 0 | 18 → 0 | 18 → 0 | 18 → 0 |
| 연이 존댓말 표류 장 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| 네오 존댓말 표류 장 | 9 → 0 | 9 → 0 | 9 → 0 | 9 → 0 | 9 → 0 |
| 내부 용어 (결함) | 4 → 0 | 4 → 0 | 4 → 0 | 4 → 0 | 4 → 0 |
| 상투어 (결함) | 84 → 24 | 84 → 24 | 84 → 24 | 84 → 24 | 84 → 24 |
| 근거 없는 단정 장 (결함) | 3 → 0 | 3 → 0 | 3 → 0 | 3 → 0 | 3 → 0 |
| 신호 뒤바뀜 장 (결함) | 7 → 0 | 7 → 0 | 7 → 0 | 7 → 0 | 7 → 0 |
| 장면 누락 장 (결함) | 해당 없음 → 0 | 해당 없음 → 0 | 해당 없음 → 0 | 해당 없음 → 0 | 해당 없음 → 0 |
| 위험 연도 top3 프롬프트 | 없음 → 있음 | 없음 → 있음 | 없음 → 있음 | 없음 → 있음 | 없음 → 있음 |
| 월 앵커(주영역+경계일)/12 (결함) | 6 → 12 | 6 → 12 | 6 → 12 | 6 → 12 | 6 → 12 |
| evidenceIds ≥2 장 (결함) | 12 → 27 | 12 → 27 | 12 → 27 | 12 → 27 | 12 → 27 |
| 본문 인용 ≥2 장 (결함) | 해당 없음 → 22 | 해당 없음 → 22 | 해당 없음 → 22 | 해당 없음 → 22 | 해당 없음 → 22 |
| clean strict 거부 장 | 0 → 7 | 0 → 6 | 0 → 8 | 0 → 9 | 0 → 8 |

- 월 유사도: MONTH_SIMILAR 는 반복 검사에 완전히 가려져 한 번도 보고되지 않았다. 0.3을 넘는 건 문장을 12~17개 그대로 복사했을 때부터다.
- 검증: `node --test` golden 2건과 mock-heukwol 2건 통과. 결정성 `cmp` 일치. 거부 경로 4종 exit 1, 폴더 생성 없음.
- 실호출 비용은 추정이다: 보통 약 538원, 상한 1,672원(27회), 최대 5,017원(81회). (risk-1 기준, risk-2 값은 아래)

### B4 월 등급 보정 risk-2 — 2026-12-04 (push 안 함, 실호출 0회)
- 코드 커밋 `d10d99fa94`: `worker/lib/heukwol-v3-analysis.js`(대표 조각 기준 월 등급·주경보, `monthSaju` [5,6,7]·`monthZiwei` [2,3,4], risk-2), `__tests__/worker/heukwol-v3-analysis.test.js`(분포 회귀 1건), `docs/context/heukwol-v3-risk-formula.md`(공식·보정 기록)
- 월 주경보(평/주/경/위): customer 0/0/6/6 → 5/2/2/3, love 0/0/4/8 → 1/6/5/0, money 0/1/4/7 → 4/2/6/0, family 0/0/2/10 → 2/2/7/1, work 0/0/3/9 → 1/4/6/1. 원인·근거·표는 `docs/handoff/heukwol-v3-golden-2026-12-03.md` "월 등급 보정 risk-2".
- 연 스캔은 유지([3,6,9]/[1,3,5], 포화 아님). top3 5종 모두 그대로.
- 월 교차 경보 33개월 → 1개월(정의 유지).
- v2/v3 비교: 총 글자·월 Jaccard·clean strict 거부 장(6~9 → 5~7)만 소폭 바뀜. 결정성 `cmp` 일치, `networkCalls: 0`.
- 새 토큰 `38308bcfe422ed58`, 비용 추정 보통 약 535원·상한 1,669원(27회)·최대 5,006원(81회).
- UI: `app/heukwol/v3/model.ts`·`pdf-v3.ts` 는 등급 라벨·level 만 읽어 변경 불필요(월 교차 경보는 없어도 렌더된다).

### B4 실호출 + 출시 승인 — 2026-12-04
- 실호출 1회(고객 근사 프로필, 승인 토큰 `38308bcfe422ed58`): 27/27장 전달, 제공자 호출 43회, 비용 약 $0.168. 산출물 `D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\live\`(report-full.md 전문·report.json·summary.json·heukwol-golden-live.pdf·캡처). PDF 50쪽, 빈 쪽 0.
- 출시 승인 원문(2026-12-04): 사용자 "오케이" — 제시한 선택지 1 "OK, v3 플래그는 끈 채로 출시. main 병합 → push → CI 녹색 → 운영 배포 1회" 에 대한 답. 승인 시점 origin/main = `9284c16bd2d25614e44bb4b5e57bb84cbb0e4786`(워크트리 기준 behind 105 / ahead 28). 원 작업지시: "CI 녹색 상태에서 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`을 1회 실행한다."
- 승인 범위 밖(켜지 않음): `HEUKWOL_REPORT_V3_ENABLED`·`HEUKWOL_DETERMINISTIC_FALLBACK_ENABLED`. wrangler.toml·.env*·package-lock.json·dist/ 수정 없음. 과금 LLM 추가 호출 없음. push 전에 origin/main 에 다른 세션 커밋이 새로 오르면 production dispatch 전에 범위를 다시 묻는다.
- v3 플래그 ON 전 고칠 결함(실호출 검수 결과) — 2026-12-05 전부 수정, 아래 "v3 결함 수정" 절
  - [x] (a) 1장 "2031년과 함께 2027년" — 2027을 위험 해로 단정(엔진 top3 = 2031·2034·2035)
  - [x] (b) '2027년 유년 질액궁' 라벨 오독
  - [x] (c) 근거 라벨을 따옴표로 그대로 인용 — 12/27장
  - [x] (d) 오탈자 "채촉"·"말씀으로만"·"2027년 오후"
  - [x] (e) 4장이 질문을 언급(질문은 1·26·27장만)
  - [x] (f) 계산용 시각 "(2027-07-01 00:00~…)" 78회 노출
  - [x] (g) 내부어 노출 "주경보" 44회·"절입 구간" 30회
  - [x] (h) 표지 "위험(6월)" vs 26장 "경계 등급" 혼동
  - [x] (i) PDF p6·p46 마지막 "다시 확인할 기준" 상자만 다음 쪽으로 넘침, 총 50쪽(목표 약 40)

### v3 결함 수정 (a)~(i) — 2026-12-05 (push 안 함, 실호출 0회)
- 커밋: `e0306fa9fb` (a~g, worker), `d0389cdab4` (h, UI), `b8cd13f5e6` (sitemap 원장 KST 날짜), (i) 커밋은 아래 SHA 참조(git log).
- (a) top3 를 프롬프트에 "가장 조심할 해(고정 사실)"로 고정, 검증기 8-1 RISK_TOP_MISMATCH(엔진 top3 밖 연도를 위험 해로 단정하면 교정).
- (b) 유년·궁 라벨을 자연어로(`heukwol-v3-analysis.js` `heukwolV3HumanDay`/`heukwolV3HumanRange`), 프롬프트에 표 낭독 금지.
- (c) 근거 라벨 따옴표 인용 금지 + 검증기 `spoken()` 이 인용부호를 벗김.
- (d) 오탈자 교정 사전(채촉→재촉 등), 날짜 없는 시각은 검증기 8-2 SCENE_UNDATED 가 생성 시점에 "어느 날"로 교정.
- (e) 질문 답 장이 아닌 장은 프롬프트에 "질문 답 장이 아닙니다", 검증기 8 이 질문 문장을 덜어냄(QUESTION_DOMINANT).
- (f) ISO 시각 노출 금지, 사람 말 기간으로 바꿔 넣음.
- (g) "주경보"→"핵심 경보", "절입 구간"→"절기 구간"(worker `fixTerms` + UI `model.ts` TERM_FIXES).
- (h) 표지 영역에 연간 등급과 가장 높은 달 등급을 나눠 표시: "연간 경계 · 가장 높은 달 위험(6월)"(`app/heukwol/v3/model.ts`, `pdf-v3.ts`, `HeukwolV3Result.tsx`).
- (i) `app/heukwol/v3/pdf-v3.ts`: "다시 확인할 기준" 상자를 바로 위 전략표 마지막 줄과 묶어 넘김, 파트 시작은 남은 자리 40% 미만일 때만 새 쪽, 장면·부록 상자는 쪽을 넘겨 나눔, 본문 행간 1.68→1.6.
- 테스트: `__tests__/worker/heukwol-v3.test.js` '3판 실호출 결함 (a)~(g)'(worker 5 스위트 141/141), `__tests__/ui/heukwol-v3-model.test.mjs` (h), `__tests__/ui/heukwol-v3-pdf-layout.test.mjs` (i, 구 레이아웃에서 실패 확인 = 변이 확인).
- 실호출 report.json 재집계(실측, 저장 본문에 오프라인 교정 적용): 따옴표 인용 18→0, 오탈자 2→0, 날짜 없는 시각 1→1(생성 시점 8-2 가 처리, 오프라인 교정은 미적용), ISO 날짜 78→0, 주경보 44→0, 절입 구간 30→0, 유년 X궁 5→0, 표 낭독 14→0.
- PDF(실측, 실호출 report.json 을 mock dev 서버에서 실제 다운로드 버튼으로 받음): 50쪽→46쪽, 빈 쪽 0, 상자 단독 쪽 4(p6·p22·p24·p46)→0. 저밀도 쪽은 부록 끝 p46(26%)뿐. mock 보고서 58→51쪽.
- visual-checker: 조건부 PASS(잘림·겹침 0). 경미한 남은 점: 장 제목+월 막대가 쪽 끝에 남고 본문은 다음 쪽(p23·p26·p29), 부록 상자 안 소제목('경보'·'자미두수')이 쪽 끝에 홀로(p44·p45), 전략표를 묶어 넘기며 생긴 하단 빈 영역 19~31%(p27 최대), p43 빈 28%.
- 약 40쪽 목표는 미달(46쪽). 더 줄이려면 본문 글자 크기를 낮춰야 해서 가독성 판단이 필요(추정).

### v3 2차 품질 수정(live2 결함 1~11) — 2026-12-05 (push 안 함, 실호출 0회)
- 요청 원문(2026-12-05): "고객입장에서 보기 좋게 개선 되어야해". 근거 = 2차 실호출 산출물(report.json·report-full.md·PDF 43쪽, 세션 scratchpad `live2\`).
- 커밋: `d832de4fc5` (엔진), `eb2ee81b3d` (문장 교정·프롬프트·테스트), `010b97a7e7` (PDF·sitemap 원장)
- 엔진(`heukwol-v3-analysis.js`): 월 핵심 경보는 주의 이상만 0~2개(전부 평이인 달은 경보 없음), 숨 돌릴 틈은 경보 영역과 겹치지 않고 평이 조각(없으면 경보 영역이 평이인 주의 이하 조각)에만, 없으면 null. 근거 라벨을 사람 말로("2027년 운의 중심 자리 X궁", "N월 숨 돌릴 때"). 문턱값은 그대로라 risk-2 유지.
- 문장 교정(`heukwol-v3-prose.js` 신설 + `heukwol-v3-validate.js`): 등급 사실 불일치(연간/월/해) 교정, 엔진에 없는 교차·동시 주장 삭제, 평이 달 가짜 경보·숨 돌릴 틈 삭제, 장면 주인공 이름(네오·김 팀장)→당신, 등급<위험 장의 공포어 완화, 라벨 낭독·연도 반복·"한 해를 맡은" 꼬임 정리, 한글 숫자→아라비아, 오탈자 2차 사전, 연이 해요체·네오 반말 일반화, 점검 기준 "~하기" 통일, 26장 "언제"(가벼운 달/무거운 달) 보강.
- 생성 시점 전용(strict 에서만 재생성, 마지막 시도는 통과): ACTION_REPEAT(앞 장 doNow 3-gram>0.3), SCENE_REPEAT(장소·요일 반복). 오프라인 교정 불가.
- 프롬프트(`heukwol-report.js`): 월 장 제목 동적("N월 · 금전 위험 · 인간관계 경계", 경보 없으면 "큰 경보 없이 다지는 달", 숨 돌릴 틈 없는 무거운 달 표시), 등급 사실 3종 구분 블록, 이미 쓴 장면·행동 목록, 26·27장 "달의 무게(고정 사실)".
- PDF(`app/heukwol/v3/pdf-v3.ts`): 화자 머리(네오의 대응·연이의 해석)를 첫 블록과 함께 넘김, 달 머리 상자를 흑월의 예고 상자와 함께 넘김, 숨 돌릴 틈 막대 blush→neo(화면 .breather 와 동일, 8.25:1) + 칩 청록 테두리, 부록 맺음 각주 muted 를 흑월 토큰으로(4.47→6.14:1), 표지 등급 배지·설명을 세 목록 공통 열로, 아바타-상자 여백 2px→10~16px(렌더 1.6배 기준).
- 테스트: `__tests__/worker/heukwol-v3.test.js` '2차 실호출 결함 1~10 (live2)' 10건(34/34), `heukwol-v3-analysis.test.js` 평이 달·숨 돌릴 틈 규칙, `__tests__/ui/heukwol-v3-pdf-layout.test.mjs` (ii)(변이 확인: blush 복귀·배지 열 복귀 시 실패).
- 오프라인 전후(실측, live2 저장 본문에 마지막 시도 교정 + 새 엔진): 평이 경보 달 5→0, 경계·위험 조각 숨 돌릴 틈 3→0, 월 제목 종류 1→6, 등급 주장 불일치 2→0, 교차 주장 1→0, top3 밖 단정 1→0, 괄호 등급 낭독 14→0, 목록에서/나타나듯 4→0, "N월 사주 월운" 20→0, 연도 반복 2→0, "한 해를 맡은" 8→0, 장면 인명 6→0, 오탈자 7→0, 한글 숫자 8→0, 연이 ~다체 23→0, 연이 너 10→0, 네오 존댓말 1→0, 점검 기준 형식 54→0, 공포어 11→0, 비질문 장 질문 장면 2→0, 26장 언제 누락 1→0. doNow 반복 3→3·장면 반복 17→15 는 생성 시점에만 처리. 27장 모두 final 모드 통과.
- 골든 mock 5종(networkCalls 0): 전부 27/27 전달·실패 0. v3-clean strict/relaxed/final = 19~21/6~8/0, v3-defect 1/22/4, v2 불변(27/0/0). callBudget 27×3=81 불변.
- PDF(실측, 교정된 live2 report 를 mock dev 서버 `?result=heukwol:golden-live` 의 PDF 버튼으로 받음): 43쪽→43쪽, 빈 쪽 0, 3줄 이하 쪽 0, 화자 머리 고아 p25→0, 달 머리 상자 고아 p27·p34→0. visual-checker 5항목 PASS(6쪽 표본).
- 범위 밖(보고만): 2031 sajuVerdict good 인데 사주 5영역이 모두 경계 — `sajuDomainScore` 는 세운·대운 간지의 영역 관련도(sibylEvidencePriority) 합 + caution 일 때만 +1 이고, good 판정은 점수에 반영되지 않는다. 버그라기보다 공식 설계 문제(등급=살펴볼 순서). 바꾸려면 risk-3 공식 변경(예: good 이면 −1 또는 경계 상한)과 사용자 결정이 필요.

### 3차 실호출 + 운영 반영 — 2026-12-05
- 승인 원문(2026-12-05): "이번이 마지막 실호출이고 고객이 결제 이후에 결과를 정확히 받을 수 있고 pdf로도 다운 받을 수 있도록해서 운영에 반영해줘" → 실호출 정확히 1회(이후 없음)·HEUKWOL_REPORT_V3_ENABLED ON·production 1회. risk-3 공식 보정은 승인 밖. 승인 시점 origin/main = 5e288d9298.
- 실호출 1회(토큰 3382a150dbee4247): 27/27장, 실패 0, 제공자 호출 60회(예산 81), 토큰 입력 392,276·출력 45,696, $0.2286(약 320원). strict/relaxed/final = 2/17/8 (live2 12/15/0). 총 31,880자(live2 38,604). 산출물: 세션 scratchpad 의 live3 폴더(원본)와 live3-fixed 폴더(오프라인 교정본·PDF·캡처).
- 실호출 결함(원본 기준) → 결정적 교정(커밋 f847ee1398, 재호출 없음, 저장 원문 오프라인 재교정으로 확인): 오탈자 8→0(쉽어요·내며요·고러요×2·차오러요·시간들여요는 우리 해요체 변환기 결함 — 르·ㅂ 불규칙·ㄹ 어간 '민'·'들이에요'; 마기·가벼운투는 모델), 7장 '인간관계 사주 주의'를 11월 칸 등급(경계)으로 잘못 고치던 등급 귀속 결함 수정, 라벨 낭독 '주성 없음'·'N월 숨 돌릴 때'·'가리키는 바와 같이' 정리. 남은 'N월 금전 위험 신호' 꼴 6건은 교정기가 만든 사람 말이라 유지.
- 출시 차단 판정(교정본): 생성 실패 0, 위험 해 top3·연간/월 등급·대운 불일치 0, 내부 키·ISO·주경보 0, 오탈자 0, 화자 이름 장면 주인공 0 → 통과.
- PDF(교정본, mock dev 서버 실제 버튼): 40쪽, 빈 쪽 0, 3줄 이하 쪽 0. /records/ → 흑월 카드 "다시 보기" → /records/view 결과 → PDF 버튼으로 같은 40쪽 PDF(실측). visual-checker 조건부 PASS(1280 고정 진행 바가 장면 상자 첫 줄을 가리는 스크롤 위치 1건).
- 결제→결과 경로(mock 테스트 heukwol-v3.test.js '운영 켜기'): 켜기 전 시작한 2판 세션은 2판 유지, 3판 27장 완료, 재열람은 LLM 0·결제 확인 0, 플래그를 꺼도 3판 결과 열림(버전 핀 변이로 실패 확인).
- 플래그: worker/wrangler.toml·wrangler.staging.toml [vars] 에 HEUKWOL_REPORT_V3_ENABLED = "true" (reference-basics vars 예외, 커밋 b0f5786952). 바인딩: 마지막 워커 업로드 124/128 → 125 예상(원격 시크릿 수는 미확인, 추정). HEUKWOL_DELIVERY_V2_ENABLED·fallback 플래그 변경 없음.
- 범위 밖(보고만): 26장 "질액궁에 거문 화기가 들고"(실제 2027 화기 거문은 전택궁) — heukwolStarPalaceMismatches 가 못 잡음. 장면 장소 '마트'가 '스마트폰'에 걸리는 SCENE_REPEAT 오탐(재시도 비용). 3차는 CHAPTER_SHORT 13회로 재시도가 늘어 호출 60회·분량 −17%.

## 범위 밖 보고
- (A1, 2026-12-03) `settleOrderFromReconcile`(`worker/payments/index.js:2369`)·확정 경로: afterSettle 에서 늦게 성공한 지급(`granted` 지역 변수)과 달리 디스패치(`notifyConfirmedConsultation`, L983/L1011)는 정산 시점의 `settled.granted` 를 받는다. 1차 지급 실패→afterSettle 재지급 성공 주문은 그 자리에서 디스패치되지 않고 prepared outbox(+5분)에 기댄다. 상담 채널 주문은 `consultationDispatch` pending 이라 recovery cron 이 이어받는다. (추정: 실제 빈도는 A0 실측 필요)
- (A1) `worker/routes/billing.js`(동결) 레거시 차감 경로 — coin-gate 이용권 자동 차감, `/api/billing/purchase|charge`, `/coin-gate/deferred/apply` — 는 디스패치하지 않고 outbox 에만 기댄다. 동결 파일이라 손대지 않음.
- (A1, 의심·미검증) `single_purchase` 가 DIRECT_ALIASES 에는 있으나 `shouldCreateDirectPortOneOrder`(billing.js ~L3926 이용권 자동 차감 근처)에는 없는 것으로 보임.
- (A1) `docs/payment-policy-flow.md:19` 의 디스패치 서술이 현재 코드와 맞지 않음(문서 정정 필요).
- (A1) `withPaymentDb` 가 재시도까지 모두 실패해 던지면 그 틱의 재지급 주문은 디스패치를 건너뛴다(다음 outbox 가 이어받음, 안전 쪽 실패). 재시도 중 1차 시도에서 지급된 주문은 배열에 남아 디스패치된다(지급 완료라 정상).
- (A1, 감사 권고) `regrantDispatched` 는 "큐에 넣은 건수"가 아니라 "notify 가 예외 없이 끝난 건수"다(이용권·이미 admitted 주문도 1로 셈). 이름·주석 정리 권장. 재지급 흐름(grant 콜백→배열→슬롯 밖 디스패치)의 연결은 가드의 문자열 검사로만 지켜지고 테스트는 `dispatchRegrantedOrders` 단위만 본다.
- (A1) 월정석 테스트에서 `[worker-auth-error] Mongo URI is required` 로그가 찍히지만 응답은 200(테스트 환경 부산물, 무해).
- (A2, 2026-12-03) 결과 UI·PDF 는 아직 `fallback:true` 장을 구분해 보여 주지 않는다(단계 C 에서 표시 필요). 플래그 기본 OFF 라 운영 영향 없음.
- (A2) Toss 사본 `worker/toss/native-heukwol.js` 에는 재시도 종류 헤더·fallback 이 없다(v3 범위 밖 결정과 같음).
- (A2) 같은 job 에 메시지가 중복되면 소비자의 "아직 기한 전" 분기(`ggul-delivery-queue.js` `due > Date.now()` → send 후 ack)가 사본을 그대로 다시 보내 사본 수가 줄지 않는다. 리스가 중복 생성을 막아 장 중복은 없음(테스트로 확인)이지만 큐 소비 횟수가 늘어난다. 동시 소비 테스트에서 사본 약 41개가 유지됨을 관찰.
- (A2) `findOneAndUpdate` 의 `new` 옵션 mongoose 폐기 경고가 check:fast 로그에 찍힌다(기존 코드, 동작 영향 없음).
- (B1, 2026-12-03) 위험 임계값은 6개 프로필 분포로만 보정했다. B4 골든 채점에서 등급 분포를 다시 봐야 한다(추정: 실제 고객 분포와 다를 수 있음).
- (B1) `riskScan10` 은 사주·자미 맥락을 모두 써서 한쪽 계산이 실패하면 블록 전체가 `unavailable` 이 된다(설계상 격리, B2 프롬프트는 이 경우를 처리해야 함).
- (B1) v3 는 `neoBasis` 의 사주 부분을 다시 만든다(v2 와 값이 같은지 B2 에서 프롬프트 입력으로 대조 필요). → (B2, 해소) 값은 같고 상호작용 라벨 표기만 다름(정규화 비교 테스트로 고정).
- (B1) v2 기본 출력(`buildHeukwolAnalysis`)에는 여전히 '자미해'·'시빌라 annual-v1'·'점검 우선순위'가 남는다. v2 경로는 기존 세션 버전 핀 때문에 의도적으로 그대로 둠(B0#8 은 v3 에서만 해소).
- (B1) Toss 사본 `worker/toss/native-heukwol.js` 는 v3 엔진을 쓰지 않는다(범위 밖 결정 유지).
- (B2/B3, 2026-12-03) 단계 C 에서 결과 UI·PDF 가 v3 장 필드(`scene`·`strategyPlan`·`questionLink`·`fallback`)를 그려야 한다. 현재 UI 는 v2 필드만 그린다(플래그 기본 OFF 라 운영 영향 없음).
- (B2/B3) V3 는 `HEUKWOL_DELIVERY_V2_ENABLED` 가 'false' 가 아니고 `HEUKWOL_REPORT_V3_ENABLED==='true'` 일 때만 켜진다. V2 를 끄면 V3 도 같이 꺼진다(운영 켤 때 두 값을 함께 확인).
- (B2/B3) 월 유사도 검사(`HEUKWOL_V3_MONTH_SIMILAR`, 4-gram Jaccard 0.3)는 실제로는 반복 문장 검사(`HEUKWOL_CHAPTER_REPEATED`/`dropRepeatedReportSentences`)가 먼저 걸리는 경우가 많다. B4 골든에서 두 검사의 발동 비율을 볼 것.
- (B2/B3) `worker/lib/checkpoint-refund-guard.js:52` 의 `deliveryPlanVersion===2` 는 paidNarrative 전용이라 흑월 v3 와 무관(확인만).
- (B2/B3) Toss 사본 `worker/toss/native-heukwol.js` 는 v3 아님(범위 밖 결정 유지, 손대지 않음).
- (C, 2026-12-03) fallback 장 문구 오타 "…절입 구간예요" → "구간이에요"(`worker/lib/heukwol-fallback-chapter.js`). 같은 경로 문구 "7월 사주 6월 절입 구간"은 사용자에게 어려운 용어.
- (C) 검증기 `STRATEGY_LABELS` 는 '갈 신호', UI 는 '진행할 신호'(표기 불일치).
- (C) 기존 실패 화면(재시도·환불 대기, `HeukwolClient.tsx` failed 분기): 1280 에서 "다시 시도 대신 환불 요청" 버튼과 "보관함에서 확인하기" 링크 간격 2px, 링크가 본문과 같은 모양이라 링크로 안 보임(기존 UI, 손대지 않음).
- (C) 생성 중 버튼은 busy 시 기존 라벨 "작성 중"(기존 동작).
- (C) 안내 문구가 "/records/" 경로를 그대로 보여 줌 — 사용자 지정 문구라 원문 유지.
- (C) mock 3월 본문에 "(2027-03-01 00:00~2027-03-06 04:39)" 같은 원값 시각이 들어감(mock 텍스트, 실호출 결과에서 B4 때 확인).
- (B4, 2026-12-03) "구간예요" 오타가 여전히 있다.
  - 문장 조립 위치: `worker/lib/heukwol-fallback-chapter.js:123`, `${named.join('과 ')}예요`
  - 받침으로 끝나는 라벨 뒤에 "예요", 받침 없는 라벨 뒤에 "과"가 붙는다.
  - fallback 플래그가 기본 OFF 라 운영 영향은 없다.
- (B4) 월 주경보가 5종 모두 경계·위험뿐이다. 평이한 달은 0개, 위험은 12달 중 6~10달이다. 겁을 과하게 줄 수 있으니 B1 임계값을 다시 볼 것. → 2026-12-04 risk-2 로 해결(위 결과 기록).
- (B4) MONTH_SIMILAR(4-gram Jaccard 0.3)는 반복 검사에 완전히 가려진다.
  - 그대로 복사한 문장은 2문장부터 REPEATED 가 먼저 막는다.
  - 0.3에 닿으려면 12~17문장을 복사해야 한다.
  - 실호출 분포를 본 뒤 상한을 낮출지, 검사를 정리할지 정한다.
- (B4) 근거 앞 두 항목이 같은 장(12·13·26·27)은 인용 문장이 겹친다. `dropRepeatedReportSentences` 가 그 문장을 지우면 strict 검사가 EVIDENCE_UNCITED 로 거부한다.
  - relaxed 는 본문 인용 없이 전달한다(본문 인용 ≥2 장이 22/27).
  - 인용 문장은 반복 제거에서 빼거나, 장마다 근거 순서를 다르게 하는 방안을 검토할 것.
- (B4) 반복 검사는 이전 장 전체를 합친 8-gram 집합과 비교한다. 그래서 뒤쪽 장일수록 거부가 쉬워진다(mock 에서 관찰). 실제 오탐률은 실호출로 확인한다.
- (B4) v2 `hapnidaDrift` 는 합니다체 2문장 이하를 통과시킨다. v3 는 교정한다. v2 는 버전 핀 때문에 그대로 둔다.
- (B4) `scripts/run-mock-tests.mjs node` 는 전체 node:test 패턴을 항상 붙인다. 단일 파일만 돌릴 수 없다(도구 한계).

## 마감 (2026-12-06)
- 사용자 선택 "6개 포함 승인·CI 녹색 후 배포". 다른 세션 production run 47534992740(16858dd4b6)·47541129085(218ceceda3)에 v3 플래그 ON 이 포함돼 운영 적용됨(워커 code-destiny-web 배포 로그 실측).
- 26장 "질액궁에 거문 화기" 궁 오류: 생성 시점 교정 fc36d2742c(+회귀 테스트) push. 이후 다른 세션 run 47620279544(13a82ac380, fc36d2742c 포함) 진행 중 — 이 세션은 별도 dispatch 안 함.
- 남은 선택 사항(사용자 미결정): risk-3 계산식(2031 사주 good 인데 5영역 경계), wrangler 큐 값 제안, fallback 플래그 OFF 유지.
