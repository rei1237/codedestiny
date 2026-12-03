---
status: in-progress
updated: 2026-12-03
next: A0 — 운영 30일 진단(읽기 전용) 보고서 docs/reports/heukwol-delivery-a0-2026-12-03.md 작성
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
- [ ] A0 운영 진단(읽기 전용): 기존 admin 스크립트(scripts/admin/audit-ggul-delivery-health.mjs, report-paid-delivery-health.mjs, report-consultation-delivery-health.mjs, audit-paid-consultation-delivery.mjs)를 조회 모드로만. 서비스별 30일 성공/멈춤/실패+환불/DLQ/prepared dead-letter 비율, 첫 장·완료 p50/p95, 실패 코드. H1~H6 실측 판정(실측/추정 구분). 결과 → `docs/reports/heukwol-delivery-a0-2026-12-03.md` (개인정보·비밀값 없이 집계만).
- [ ] A1 불변식 + fail-closed 가드(`scripts/verify-paid-llm-queue-coverage.mjs`, check:fast·CI 배선, 변이 확인) → 커밋
- [ ] A2 큐 회전(품질 실패 vs 제공자 오류 분리)·워치독(기존 10분 cron)·결정적 fallback(플래그 기본 OFF)·알림 → 커밋. wrangler 값 제안은 보고서에만.
- [ ] A3 mock 테스트 전 시나리오(계획 참조) — A1/A2 와 함께
- [ ] B1 v3 엔진 `worker/lib/heukwol-v3-analysis.js` → 커밋
- [ ] B2/B3 v3 27장 프롬프트·결정적 검증기·플래그 `HEUKWOL_REPORT_V3_ENABLED`(기본 OFF)·버전 핀·B0 10건 회귀 테스트 → 커밋
- [ ] C 결과 UI·PDF 개편 + 검은 달 흑월 아바타(원본 novel/world/heukwol.webp, 정사각 크롭 x127 y100 w390 → black-moon-{160,320}.webp + PDF용 jpg) + noindex + 캡처 → 커밋
- [ ] B4 골든 5종 mock v2/v3 채점 → **사용자 승인 대기** → 실호출 1회 → 전문+PDF 전달 → **사용자 OK 대기**
- [ ] 출시: main merge → sync:public → check:pre-push → push → CI 녹색 → (OK 후) production dispatch 1회 → v3·fallback 플래그 질문 → 정리(워크트리 배수, 이 문서 done)

## 결과 기록
(각 단계 에이전트가 여기에 커밋 SHA·명령·출력 요지를 추가)

## 범위 밖 보고
