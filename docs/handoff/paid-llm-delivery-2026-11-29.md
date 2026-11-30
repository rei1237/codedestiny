---
status: done
updated: 2026-11-30
next: 승인된 구현·운영 배포와 읽기 검증 완료. 과거 고객 선별 복구와 모델 전환 검증은 별도 요청·승인 범위에서 진행한다.
---

# 꿀꿀운세 유료 LLM 전달 안정화

## 첫 행동

맨 마지막 운영 완료 절이 이전 진행 기록보다 우선한다. 승인된 구현·운영 배포는 완료했다. 과거 고객 건의 실제 재생성·환불은 선별 목록 승인 전 실행하지 않는다.

## 지금 상태

- 작업 디렉터리: `D:\Development\code-destiny\.worktrees\paid-llm-delivery-20261129-215211`
- 브랜치: `wt/paid-llm-delivery-20261129-215211`
- 시작 SHA: `f84d74f960c728c80791ea0a46fced2b359f47bd` (최신 origin/main에서 생성)
- main 작업 폴더에는 다른 세션의 게임 삭제·홈 수정 등이 많다. 보존하고 커밋에 섞지 않는다.
- 계획 당시 운영 Pages/Worker: `ef4863a763fbecfcb9604b562cb9ec1dfa8ed173` 양쪽 일치. 예전 로컬 `41f4d00269`는 운영보다 기능이 뒤처져 있으므로 그 코드로 되돌리지 않는다.

## 승인 상태

- 2026-11-29 원문: “꿀꿀 운세와 영냥이 서비스의 서버라든지 llm 설정 등의 차이점을 분석해서 … 결제 이후에 고객이 결과를 못받는 일이 없도록 … 계획을 세우고 … 구현 후 운영에 배포해줘”.
- 같은 날 계획 선택: 서버 자동 생성, 기존 실패 건은 조사 후 선별 복구(대상·비용 제시 후 승인), 완료 보관함과 기존 이메일.
- 같은 날 최종 계획 구현 승인: “Please implement the plan.”
- 구현·main 전달·GitHub Actions production 배포 승인됨. 실결제/실LLM 테스트 및 기존 고객 일괄 재생성·환불은 미승인.
- 2026-11-30 추가 승인 원문: “응, 100MB 제한과 기존 기능은 유지하면서 토스 번들 용량 문제도 수정하고, CI 통과 확인 후 운영 배포까지 마무리해줘.” 기존 main CI를 고치는 변경과 CI 완료 확인이 승인되었다. 이전 미응답 기록은 이 승인으로 해소되었다. 실호출·기존 고객 일괄 복구 승인은 추가되지 않았다.

## 작업 규칙과 함정

- 한국어 보고. 가격·이용권·월정석·단건 정책과 기존 환불 기한을 유지한다.
- mock 검증만. 네트워크 막힌 운영 읽기는 승인 검토를 거친 require_escalated로 성공했다. 비밀값·고객 본문을 출력하지 않는다.
- 관련 검사 check:fast → 작은 커밋 → pre-push → main push. CI 반복 폴링 금지. 운영은 cloudflare-pages-deploy.yml mode=production만.
- 기존 공용 복구는 7일 이내만 조회하고, 만료 정산은 retryable.refundAt이 있는 문서만 조회한다. 두 조건에 걸리지 않는 구형 partial이 방치된다.
- 과거 기록을 새 cron이 갑자기 자동 환불/재생성하지 않게 한다. 먼저 운영 검토 탐지; 실제 조치는 승인 목록만.
- 영냥이 큐에는 최신 main에서 연이 뷰티 작업도 연결되어 있다. 지우거나 라우팅을 빼앗지 않는다.
- 자동환불 예외 13개는 오래된 로컬 결과. 운영 최신은 다수가 해결되어 fortune-chat-question과 toss-native 제약만 레지스트리에 남아 있었다.
- 기본 ROOT 전체 rg, 과거 스냅샷 경로 탐색 금지. 검색은 worker/lib, worker/routes 등 범위 제한. PowerShell에서 rg 인자에 경로 와일드카드 대신 -g를 쓴다.

## 실측

- 운영 읽기 감사: 최근 30일 payment 52, execution 6, transaction 8, 관련 결과 23. 이 감사의 영냥이 결과 저장소 미포함 evidenceNotFound는 장애가 아니다.
- 영냥이 전용: 결제 연결 120, 완료107, 환불13, 1시간 초과 정체0. 전기간 집계라 위 30일 표본과 성공률 비교 금지.
- 신년운세: 결제 해시70ddbcfa109e / 결과 해시4f7367335640. paid, 2026-11-05 생성, 11-12 마지막 갱신, partial, 저장부분1. retryable/refundEligibleAt/환불표지 없음. 원본/소유자/요청 키로 대조 완료.
- 베다질문: 실행 해시35f99ca465c7. 11-10 생성, pending/generating, PAID_NARRATIVE_REVIEW_REQUIRED. 금융 증빙 추가 확인 필요.
- 계획 전 구 로컬 검사: verify:paid-llm-delivery 통과; yeongnyangi-queue/consultation-recovery-task/paid-delivery-stuck Jest 3 suites 60 tests 통과. 최신 워크트리 변경 검증은 별도.

## 설계

- 기존 생성기/결제/결과 저장소를 유지하고 서버 작업 실행을 연결한다. 구매 입력은 차감 전에 저장, 결제 확인과 웹훅/대사가 동일 멱등 발행 경로를 사용한다.
- 꿀꿀 전용 큐(초기 동시성1)+실패 큐. 메시지는 버전/서비스/식별자만, 소유자·원본입력·결제는 DB 재조회. 저장 단위마다 확정 후 재발행. 영냥이 큐는 보존한다.
- 기존 native lease/CAS와 공급자 예산을 재사용. 큐 LLM 최대240초+저장여유90초. 동일 저장 부분의 재생성 및 중복 차감/환불 방지. 전달 전에 완성본 판정 유지.
- 생성 기한과 처리 의무 추적을 분리. 기존 오래된 건은 자동 수선 없이 검토. 새로운 작업은 최초 기한과 처리버전을 저장해 만료 검사가 놓치지 않게 한다.
- 준비/접수202/상태조회(LLM 없음)/원본 재열람. 새로고침·재로그인·탭종료 복구, 구매중복 금지. 두 서비스 보관함 분리 유지.
- 완료 이메일은 기존 Resend·멱등 기반, 본문/출생정보 없음. 실패가 결과를 훼손하지 않게 독립 처리, 기존 완료건 일괄메일 금지.
- 통합 검증: 결제직후 이탈, 큐 중복/발행실패, 워커종료, 공급자429/5xx/timeout, 저장오류, 만료표지없는partial, 환불경쟁, 소유권, 이메일오류, 모바일360/390/430.

## 단계

## 구현 중 인터페이스 (2026-11-29 연속 작업)

- 탐지 수정 커밋 `60f17c616f`. check:fast는 lint/typecheck 통과 뒤 node mock HTTP 테스트의 샌드박스 `127.0.0.1 EACCES`로 실패. 실호출 실패가 아님. 최종 검사에서는 로컬 mock 서버 접속이 가능한 권한으로 실행할 것.
- 새 `worker/lib/ggul-delivery-queue.js`: `enqueueGgulDelivery(env,{service,userId,recordId})`, `consumeGgulDeliveryQueue`, `dispatchGgulDeliveryOutbox`. 아직 바인딩이 없어 운영 동작은 비활성. GgulDeliveryJob은 별도 outbox, 본문·결제 원장 아님, TTL 없음. 서비스 원본을 다시 읽고 완료를 판정. 큐 메시지는 version/jobId만.
- `ggul-delivery-context.js`: 큐에서만 AsyncLocalStorage true. enqueue는 큐 안에서 false를 반환해 기존 생성기가 1회 실행되고, HTTP에서는 저장한 뒤202로 반환하도록 연결. lease330초; 실제 provider timeout 확대는 해당 native lease와 함께 구현해야 함.
- `consultation-recovery-task.js`의 adapter loader export, 기존 cron은 바인딩 있을 때 enqueue. `paid-narrative-recovery-task.js`도 같은 방식. 영냥이 큐는 보존.
- 새 큐 테스트 12개 통과. 기존 recovery 회귀도 확인 중. 모델별 완료 판정·추가 전용어댑터(master-love/fusion/ziwei-deep)는 아직 세밀한 검토 필요.
- 인수인계 subagent `intent_handoff`는 기존 paid-narrative-intent 및 React/static producer를 담당 중. 원본 불변·저장 확인·TTL 무삭제·즉시 승격 export `promotePaidIntentForPurchase(env,{userId,featureKey,requestId})`; 원본 일치 검사 `checkPaidNarrativeIntentInput`를 공용 엔진에서 사용. 이 에이전트 변경과 겹치지 말 것.
- 남은 핵심: native prepare에서 입력 저장, 결제 후 최초 접수, native 시작→enqueue(생성 이전), 240초/330초 예산 정합, 결제confirm/webhook/reconcile/pass/moonstone hook, 큐/DLQ 설정·프로비저닝, status/보관함/메일/운영 경보, 전체 검증·배포.

## 완료 체크

- [x] 구조/정책/운영 읽기 조사 및 사용자 선택
- [x] 최신 원격 main 기반 격리 워크트리 생성
- [x] 오래된 미전달 누락 탐지·회귀 (paid-delivery-review-alert Jest 8 tests 통과)
- [x] 결제 전 입력 저장·결제 승인 발행·전용 큐
- [x] 손금의 결과 선저장 및 별도 영냥이/Toss 경로를 보존하며 꿀꿀 narrative18·native19·dedicated3 연결
- [x] 보관함/진행 상태/완료 이메일/운영 경보
- [x] mock 및 모바일 검증, 작은 커밋
- [x] main 반영·pre-push·push·CI 확인
- [x] 승인된 운영 배포·SHA/smoke 확인
- [x] 기존 고객 선별 복구안 기록(실행 승인 별도)
- [x] 문서 done·자기 임시파일/워크트리 정리 대상 및 절차 확정(실제 제거 증거는 최종 보고)

## 22:45 KST 이후 진행 상태

- 커밋: `60f17c616f` 탐지, `324819f2e8` core queue, `90769b2ea4` narrative 원본 저장. 아직 main push/배포 전.
- root 변경: 결제 orders/prepare/pass/moonstone 전 입력검사, confirm(웹훅/대사 포함) 후 공통 발행, 큐/DLQ 설정, status+viewed API, 보관함 DeliveryProgress, 완료메일/운영알림, 탈퇴 시 새 입력 삭제. 이미 결제된 주문은 발행오류로 결제실패를 반환하지 않음.
- root 큐: 메시지 중복·원본/소유권재조회·저장후 reread·330초 lease·6/7일 처리기한·outbox 재발행·DLQ 보존·서버가 승인한 manual retry만 reopen. 미결제 준비 대기는 큐 실패횟수를 소비하지 않음.
- intent_handoff: 질문4/geomancy/yoga/guardian 확장 마무리. 이어서 primary8 외 native11개 prepare 원본저장+starter+상품registry를 담당. 일부 기존 미러는 아직 sync 필요.
- native_delivery_handoff: primary8의 준비/서버start와 native19 생성직전 defer/lease. 별도 master-love-codex/fusion-fortune/ziwei-deep-report 연결 중. native 상태 판정에서 환불대기/실패를 cancelled로 숨기지 않고 review로 유지하도록 요청함.
- 에이전트들은 같은 워크트리를 사용한다. 공유 git index를 커밋 전에 협의하고, 서로 파일을 덮어쓰지 않음.
- root 테스트: queue18 + status/privacy4 =22 통과, 결제10/메일6/탐지9 통과. queue provision2/index provision2 통과. worker config parity/payment freeze 통과. Worker dry-run bundle 통과. root lint 오류0(기존파일 경고57).
- 최초 check:fast는 mock localhost 샌드박스 EACCES로 중단했으므로 최종 관련검사는 require_escalated로 실행. 실제 LLM/결제/운영데이터 생성 테스트 금지.
- ego-browser task35에서 로컬 mock 보관함 로그인/새로고침/로그아웃, 360/390/430/1280 화면 확인. overflow 없음, 360/1280 캡처 직접 검수. task35 finish 완료. mock dev process94926(31032/31033)은 종료 시 정리 필요. 캡처와스크립트는 작업 .tmp/ggul-*.
- 승인된 인프라 실제 생성 완료: production/staging 각각 ggul-delivery + ggul-delivery-dlq 2큐씩(총4). 두 DB(code_destiny/code_destiny_staging) 각각 새컬렉션2개에 조회인덱스4개씩 추가. 기존 원장/고객결과 변경 없음. 운영 읽기 재확인: 2큐 exists,4인덱스 exists.
- 프로비저닝 명령: `node scripts/provision-ggul-delivery-queues.mjs --target production --apply` (staging도 동일); `node scripts/provision-ggul-delivery-indexes.mjs --db code_destiny --apply` (staging도 동일). --apply 없으면 읽기만.
- 아직 남은 일: 서비스 누락 없이 prepare/큐 연결, 최종 mock 검사와 sync:public, validated commit, 최신 main 및 CI 읽기, 안전한 main 병합→pre-push→push→production workflow, workflow 결과와 양쪽 SHA 확인. 기존 실패 고객의 실재생성/환불은 별도승인 유지.

## 23:00 KST 이후 진행 및 배포 전 장애

- 추가 커밋: `b2d375871b` primary8 준비/저장, `8ac76018ff` root 결제확정·큐운영·보관함/메일/탈퇴, `0e46c7b8b8` narrative7 확장(총18 intent), `0b87b1954e` native19 저장 후 큐 및 dedicated3 복구, `0b923ea66c` 미확인 잔액/금액을0으로 표시하지 않는 보정.
- `/root/intent_handoff` 구현은 완료했고 `/root/intent_handoff/native_preparation`이 native11 최초 입력 저장·producer를 이어 작업한다. 해당 인수인계 `docs/handoff/paid-llm-native-prepayment-2026-11-29.md`는7b8963de16으로 커밋됨.
- `/root/native_delivery_handoff`는 dedicated3 최초입력 준비·server starter를 추가 중. 양쪽이 PRODUCTS/LOADERS 변경을 조율한다.
- root 후속 변경: 중간 저장 후30분 정체 경보, ISO 문자열인 오래된잠금 탐지, 메일8초 시간제한·90초claim복구, 운영알림 최대10건만 성공표식, 새 읽기 감사 스크립트 및 비교/운영문서. root 테스트 메일8/status4/과거탐지10/큐18 통과, 기존 결제5 suites174 통과.
- native11 및 dedicated3를 끝까지 추적한 결과 카드선택은 결제 전에 끝난다. 처음 검토 때 제기된 awaiting_input은 불필요하여 root의 임시 UI 지원을 제거했다. 기존 선택순서를 유지하고 선택내용을 저장한다.
- 새 운영 감사 `node scripts/audit-ggul-delivery-health.mjs --db code_destiny` 읽기 성공. 아직 배포 전이라jobs/prepared 빈집계이며 이것을 운영 전달 성공 증거로 해석하지 않는다.
- **기존 main CI 빨간불**: origin/main `f84d74f960c728c80791ea0a46fced2b359f47bd`, run46263478647, Critical job141348233153. Toss 빌드 성공 뒤 expanded bundle110116205bytes >100000000bytes로 실패. 나머지type/lint/build/static 성공. 이번 변경 이전에 발생한 실패다.
- 사용자에게 async 질문을 보냄: "기존 main의 토스 앱 번들 용량 초과로 CI가 실패해 배포가 막힙니다. 100MB 제한을 유지하면서 이 문제도 함께 수정해 배포까지 진행할까요?" 선택은 "용량 초과도 함께 수정하고 배포" / "다른 작업의 CI 수정 후 배포". **현재 응답 미수신**. 승인이나해소를가정하지 않는다. 이번 전달 구현·검증은 계속한다.
- CLAUDE 규칙상 이미빨간main위에그대로push금지. 배포명시승인은유효하지만 기존CI실패를숨기거나검사한도를올려통과시키지않는다.
- 주 main 체크아웃은 `41f4d00269`, origin/main 대비5개 로컬커밋/535개 원격커밋으로 갈라져 있고 다른세션 dirty게임/홈수정 다수. 기존변경을 reset/stash하지 않는다. 작업전용워크트리는origin/main기반. 최종 전달은원격main에안전하게 fast-forward하고, 주체크아웃의타인커밋/미커밋을섞지않아야한다. remove-worktree.mjs는origin/main포함여부로배수를판정한다.
- Cloudflare 배포경로 검토: deploy-safe.mjs가 versions deploy 후 triggers deploy를 실행하며 설치된Wrangler의trigger경로가updateQueueConsumers도적용한다. 소비자추가를위해별도수동Worker배포를할필요없음.

## 구현 통합 및 최종 검증 진행

- native11 준비·producer 연결은 `730630f202`, primary8 기존 증빙 전용 재개는 `76d65df4d3`으로 완료했다. native 인수인계 문서는 담당 범위를 done으로 닫았다. 전체 배포 문서는 미완료이므로 이 문서는 in-progress다.
- 검토 보완: `73b8ae716e`는 발행 token/시각/활성 lease/CAS로 오래된 DLQ를 무시하며 원본 완료·취소를 우선한다. 마스터 수동 재시도의 deliveryMeta.retryable.reopenedAt을 반영했다. 완료 상태에서만 열람 영수증을 기록한다.
- `c3ee88c2f4`: 완료 전 부분 열람은 완료 메일을 생략하지 않는다. 메일 실패 backoff와 lastAttemptAt 순서로 일부 영구 실패가 다른 고객을 가로막지 않게 했다(메일12 tests PASS).
- `3e8ce94949`: sections, metadata.chapters, celestial/relationship parts, tea generationCheckpoint.parts, neo refinement.sections, ziwei-deep checkpoints/drafts도 실제 저장 진척으로 비교한다. 상태/시도횟수만 바뀐 것은 진척으로 취급하지 않는다(큐35 tests PASS). fusion 본문은 기존 result에 저장되어 포함돼 있다.
- `sync:public` 완료. public 미러와 root의 캐시 해시 변경이 남아 있다. `.ignore` 새 미러1줄은 sync가 만든 정상 변경이다.
- 첫 최종 check:fast는 paid-gate78개 중4개에서 실패했다. 기존 HTTP 상한만 보는 예산 가드3개와 새 공용 접수기의 계약 분류1개였다. `acfd81729e`로 HTTP85초·큐240초·공유잠금330초를 별도 검증하고 변이4개를 추가했다. resilience1397 checks PASS. 공용 접수기는 각 native 생성기로 위임하는 이유를 명시해 분류했으며 계약37/판매키82/변이37+100+5를 모두 통과했다.
- 두 번째 `npm run check:fast -- --base=f84d74f960c728c80791ea0a46fced2b359f47bd`를 mock-network-guard 유지 상태로 실행 중이다. paid-gate78/78 PASS 후 나머지 lint/type/Node/Jest/Worker 단계가 남았다. 실행 session1153, 로그 `.tmp/ggul-final-check-fast-2.log`.
- 보관함 mock dev session94926은 종료했다. `.tmp/ggul-*`는 자기 검수 산출물이며 최종 기록 후 정리한다. 다른 세션 파일은 건드리지 않는다.
- 기존 main CI 용량 초과 수정 범위 질문은 아직 답이 없다. 승인이나 CI 해소를 가정하지 않으며 현재 코드 push·운영 배포 모두 미실행이다.
- 최종 공급자 문서 확인에서 별도 중요 사항 발견: Google 공식 https://aistudio.google.com/docs/deprecations 는2026-12-01부터 gemini-2.5-flash→3.5-flash-lite, 2.5-pro→3.8-flash 자동 연결을 명시한다. 두 서비스 공통 정책에 영향. 이번 승인 계획대로 모델 이름은 변경하지 않았고 실LLM도 실행하지 않았다. 공통 llm-client.ts는 user턴만 보내 prefill제한은 해당없지만 thinkingBudget/temperature/구조화출력/캐시 호환·품질 검증이 남는다. 이 모델전환 검증은 완료로 주장하지 않는다. 상세와 공식 링크는 비교문서에 기록했다.
- 두 번째check:fast는78개결제가드/변경lint/전체lint를 통과한 뒤 sitemap 원장 signature5개에서 중단했다. npm run sitemap:generate로 원장을 갱신했다(날짜·URL변경없음). 이미 통과한 검사는 반복하지 않고 저장된 `.tmp/ggul-final-plan.log`의 verify:sitemap-drift부터 나머지 npm step을 순서대로 실행 중(session66617, `.tmp/ggul-remaining-checks.log`). sitemap/typecheck PASS, 전체Node실행에서 fixture실패가 있어 해당파일만보완중이다. 아직 전체검증완료로보고하면안된다.
- 생성미러·운영문서 커밋 `a901c242df`. 그 커밋으로 check:pre-push PASS(홈레지스트리64, 미러일치, sitemap1118, llms, SEO77, hygiene). 이후 테스트만수정하면prepush결과기술시SHA차이를명시할것.
- Node 실패 조치: ai-prompt-pass-recovery.behavior는 실제prepared모듈을 VM에주입해19/19 PASS(`ea6e47635d`); love-secret-rejection-repair는 /root/native_delivery_handoff가 실제 ggulNative helper VM주입1줄로14/14 PASS 후커밋중. root는fortune-chat.static에서 분리된guardianTurnBody를검사하도록수정하여16/16 PASS(미커밋). 나머지compass/paid-report-partial/saju-authority fixtures는 /root/intent_handoff/native_preparation 담당중. 전체Node는다른실패수집위해끝까지실행한다.
- 마지막 원격 확인: origin/main은여전히f84d74f960c728c80791ea0a46fced2b359f47bd, CI46263478647 completed/failure. 반복폴링금지. main반영·push·production미실행. 기존Toss번들CI수정질문미응답.
- 전체 Node 완료: 6,080 PASS /34 FAIL(381.8초). 실패한7파일은공용helper VM주입/분리된serializer검증/나침반locale취소반영으로보완했고, 함께재실행한105개전부PASS(`.tmp/ggul-node-failed-rerun.log`). 전체Node를다시전부돌린것은아니다.
- 나침반제품보완 `f40a52f2ea`: prepare·gate await뒤기존locale scope검사로언어전환후새결제/생성을막음. 남은fixture커밋 `7e8cce9beb`, `8975bf5f3a`, `853edd8f6b`.
- 남은공식계획은 env-parity부터 `.tmp/ggul-remaining-critical.log`로이어실행하다 ai-prompt-billing-policy의이전handler signature가드에서멈췄다. `e80499e1c6`으로정책가드의새구조인식만수정해PASS. 가격/증빙/멱등가드유지. 이후pass-snapshot부터계속한 `.tmp/ggul-final-critical.log`(session62491)는 모든 static/Worker build/encoding을통과한뒤전체Jest실행중.
- Jest 발견: 찻집guest응답필드회귀는`c35a8f1275`에서기존401 paymentRequired/pricing/paymentPayload·transient503보존으로수정. naming fixture300초는새330초정본에서만료되지않으므로정본상수+1초로수정. love-secret length recovery는VMhelper주입(`7475a0e1aa`). auth.withdraw는새준비의도삭제 mock누락으로partialFailure가되던fixture를수정하고계정범위삭제회귀1개추가(root미커밋).
- 최신제품소스Worker dry-run build PASS, 위실패4 suites함께178/178 PASS(`.tmp/ggul-worker-final.log`, `.tmp/ggul-jest-failed-rerun.log`, session15273완료). 사주stale guard2개는옛시간fixture라native_preparation담당보완중. 전체Jest나머지실패여부를끝까지확인할것.

## 로컬 구현 검증 완료 — 이 절이 위 진행 기록보다 우선한다

- 구현·테스트 마지막 커밋은 `8558f61a3b7c5d8e7eb5b151683a1ff61a5bc9d9`. auth 삭제 fixture와 계정 범위 회귀는 `d911bc8c97`, 사주 잠금 경계는 `8558f61a3b`으로 커밋했다. 제품 코드 변경은 그 전에 끝났다. 공유 워크트리의 다른 담당자들도 완료 상태다.
- 전체 Jest session62491은 종료했다. 522 suites 중516 PASS/5 FAIL/1 skipped, 9,126 tests 중9,109 PASS/16 FAIL/1 skipped. 실패 파일은 fortune-tea-house-honey-drops, naming-prompt-v2.route, paid-report-length-recovery, auth.withdraw, saju-ai-consultation-stale.guard 5개뿐이다. 앞의4개 함께178 PASS, 마지막 사주16 PASS로 모두 재검증했다. 전체 명령을 다시 실행한 것은 아니다.
- check:fast가 선택한 나머지 명령은 모두 실행했다. paid-gate78/78, lint/typecheck, Node 실패 파일105/105, Jest 실패 파일194/194, 정적 계약·예산·설정·인코딩, 최신제품소스Worker dry-run build PASS. 검증 중 실LLM·실결제·운영 고객 데이터 쓰기는 없었다. 실행 이력 요약은 `docs/paid-llm-delivery-reliability-2026-11-29.md`에도 보존했다.
- 앞선 pre-push는 a901c242df에서 통과했다. 최종 문서 커밋 뒤 `npm run check:pre-push`로 커밋된 최신 트리를 검사하고 실제 출력은 최종 보고한다. 추가 소스 수정이 없다면 이미 통과한 전체 검사를 반복하지 않는다.
- mock dev94926 종료, 전체Jest62491 종료. task35 브라우저 검수도 finish했다. 자기 `.tmp/ggul-*` 로그·스크립트·캡처는 요약을 문서로 옮긴 후 정리한다. 이 문서와 미전달 커밋이 있는 워크트리는 배포까지 보존한다.
- **외부 차단 유지:** origin/main f84d74f960c728c80791ea0a46fced2b359f47bd / CI46263478647의 기존 Toss 번들 초과 실패. 질문 미응답, 수정 범위 승인이나 CI 해소를 가정하지 않는다. CI 반복 폴링, push, production dispatch는 하지 않았다. 로컬 구현 완료를 운영 전달 완료로 보고하지 않는다.
- 다음 단계는 CI 수정 범위 답변 또는 다른 작업의 해소 확인이다. 승인되면100MB 제한을 유지하고 기능 누락 없이 별도 수정·검증한다. main이 정상화된 뒤 최신 main을 안전하게 통합하고 pre-push→원격 main fast-forward→CI 단회 확인→승인된 production workflow→동일 SHA/스모크/큐 소비자 확인을 진행한다. 주 main 체크아웃의 다른 세션 작업은 건드리지 않는다. 실LLM/실결제 및 기존 실패 고객 재생성·환불은 별도 승인 경계를 유지한다.

## 2026-11-30 승인 후 재개 — 최신 상태

- 승인 질문은 해소됐다(위 승인 상태 참조). 100MB·기능 유지, CI 통과 확인 후 production 완료까지 승인. 사용자가 CI 완료를 명시적으로 요구했으므로 push 뒤 한 실행을 완료까지 확인한다. 권한/비용 검증의 나머지 경계는 동일하다.
- 재개 fetch 결과 origin/main은 여전히 f84d74f960c728c80791ea0a46fced2b359f47bd. 기본 워크트리 clean, HEAD53860a291e921e525bea05126e051279376f4227에서 시작했다. 그 SHA 최종 pre-push는 전 턴에서 PASS였다.
- 용량 원인: `RoomPresence`가 공용 PetMascot 선택기를 가져오며 사용하지 않는 웹 홈16프레임 sprite8개(11,435,472bytes)까지 포함. `RoomPetMascot` named export와 직접 import 두 줄로 해결, `e3037b08d7` 커밋. 웹 홈 전용 애니메이션·방4반응·원본파일·해상도·네트워크 의존성 모두 유지. 동작/번들경계10 tests PASS.
- 실제 Windows Toss build: expanded110,124,696 →98,686,501bytes, AIT85,500,878bytes, source2043개.100MB 검사 변경 없음. Windows 경로 경고는 기존 상태; Linux CI 패키징을 확인할 것. 상세 `apps/toss/service/artwork.md`.
- ego-browser task38에서 외부 요청 차단·mock dev4329로 방의4반응/대사 및360/390/430/1280 가로 넘침 없음 확인,390px 캡처 직접 검수. task38 finish 완료; dev session98507 종료. 새 브라우저 작업을 시작하지 않고 운영 확인은 읽기 명령으로 한다.
- npm test --prefix apps/toss 최초1,809 tests 중1,799 PASS/10 FAIL. 신규 helper/컴포넌트를 누락한7개 fixture를 보완. 실패7파일 함께32/32 PASS. 실제 결제권한·중복·취소 검증은 유지.
- 검토 중 실제 Toss 경계 보완: fusion의 native onDeferred는 false 반환. 웹 큐 접수는 원본을 소유자 범위로 다시 읽고 Toss 표지 또는 fusion의 immutable Toss 구매 연결이 있으면 false를 반환해 기존 native 처리/cron을 보존한다. 원본 없음·읽기 실패는 큐에 접수하지 않는다. 신규 adapter/queue/fusion Jest3 suites151 PASS, 관련 lint/paid-delivery 계약 PASS.
- 추가 check:fast 계획은 `.tmp/toss-check-plan.log`. 실제 `.tmp/toss-check-fast.log`는 paid-gate78/78·변경/전체lint 통과 후 sitemap 원장 드리프트로 중단. npm run sitemap:generate 실행(시그니처5, 기존 기간운세 날짜순환501 변경). generator 산출물은 남아 있으며 임의 날짜 조작 아님. 이후 같은 계획 verify:sitemap-drift부터 이어 `.tmp/toss-remaining-checks.log` 실행 중(session18292), sitemap/typecheck PASS, 전체Node 진행 중. 끝까지 결과와 뒤이어 Jest/Worker 검사 확인할 것. 통과 단계를 다시 전부 반복하지 않는다.
- 임시 파일은 이번 `.tmp/toss-*`만 소유. 기준 build30580/fixed40022 종료, native tests95417/queue151 tests48498/lint44557 종료. `apps/toss/node_modules`는 이번 워크트리에 npm ci로 설치한 독립 디렉터리. 원래 공유 root node_modules junction은 그대로다. 배포 후 워크트리 배수 시 주의.

## 2026-11-30 최종 전달 직전

- 로컬 HEAD `ab134d857e38c7e50a9238e9e86b503f1ba15148`. 이번 후속 구현은 `e3037b08d7`(방 번들), `86b7321171`(Toss 실행 경계)로 커밋했다. sitemap 산출물도 ab134d857e에 포함되어 작업 폴더는 clean이었다.
- 이어 실행한 공식 계획에서 전체 Node **6,117/6,117 PASS**, 정적 결제·AI·복구·설정 가드 PASS, Worker dry-run build PASS(gzip6,651.51KiB), entry encoding PASS. 현재 마지막 전체 Jest 실행 중(session18292, `.tmp/toss-remaining-checks.log`). 파일별 worker 교체 경고가 출력되며 아직 최종 결과는 없다.
- fetch 후 origin/main이 `01124de4db5570491454e0b7c2b0d0151a954477`로10커밋 전진했다. 다른 작업의 후기 기능·Toss 이미지 경로 수정은 보존한다. 그 tip의 CI46321579657은 success였고, 운영 릴리스46321084942는 확인 시 진행 중이었다. 이번 작업의 CI/배포 성공으로 간주하지 않는다.
- 읽기 merge-tree 결과 충돌은 `config/sitemap-lastmod.json`의 시그니처뿐이다. 실제 merge는 검사 종료 후 실행하고 병합한 소스 기준 generator로 원장을 재생성한다. 자동 병합된 index/public 미러도 sync:public 정합 검사를 한다. 결제·큐 소스 충돌 없음.
- 다른 세션의 `a2911e0b2c` Toss URL 변환은 이번 직접 import와 공존 가능하다. 이미지 원본·기능을 보존하며 최종 Linux CI에서 실제 패키지 크기를 확인한다. 다른 세션 문서/워크트리는 닫거나 삭제하지 않는다.
- 배포 후 읽기 큐 probe `.tmp/toss-live-queues.mjs` 준비(아직 실행 전). production ggul/dlq 및 기존 영냥이 consumer가 `code-destiny-web`인지 확인한다. credential은 기존 환경 파일에서 읽고 출력하지 않는다. 건강 집계는 기존 `audit-ggul-delivery-health.mjs --db code_destiny`, SHA는 `verify-deployed-sha.mjs --sha=<배포 SHA>`를 사용한다.
- 전체 Jest session18292 완료: **521 suites PASS /1 skipped,9,137 tests PASS /1 skipped**,567.309초. 남은 공식 계획 전체 exit0. 이전 실패 파일만 재실행한 이력과 달리 이번에는 전체 Node와 전체 Jest가 한 실행에서 통과했다.
- 최종 통합 대상은 추가 문서3커밋을 포함한 origin/main `9b20e0675e1af414aff80509000dfda8b0c22943`. 충돌8개는 시그니처만으로 확인한 뒤 generator로 재계산했다(원장895개 중8갱신,URL1118개). sync:public 완료, git diff --check PASS. 통합 회귀7파일34/34 PASS(방 번들/원본 경로/100MB 가드/공유 마스코트/후기 공개·동의·증빙).

## main 반영 완료·CI 진행

- 릴리스 소스 SHA: **`88ce8c8c7ed7f220d81c5630732901cb96edb4c2`**. 이 커밋에서 `npm run check:pre-push` 전체 PASS. 원격 main의 기존 CI46322877052 success와 fast-forward 가능을 확인한 뒤 `git push origin HEAD:main` 성공.
- 이번 main CI: https://github.com/rei1237/codedestiny/actions/runs/46323541070 . 사용자의 CI 완료 확인 요청에 따라 `gh run watch 46323541070 --exit-status --interval 30` 하나를 실행 중(session54131, `.tmp/toss-main-ci-watch.log`). 현재 타입/lint와 Critical의 Test 단계 PASS, 토스/빌드/정적 검사 진행 중. 아직 전체 CI 성공·배포 완료로 보고하지 않는다.
- GitHub plugin은 workflow job 조회·로그를 지원하므로 결과/실패 로그는 그 도구 우선. CI watch 및 workflow dispatch는 도구에 없어 gh CLI 사용. Critical job141537092773, Build141537092812, Static141537092784.
- production은 **아직 dispatch하지 않았다**. CI 성공 후 원격 main 변경을 재확인한다. 실제 소스가 추가됐다면 그 커밋의 검증을 먼저 확인한다. 지정 workflow의 `mode=production`으로만 실행하며 Pages-only/로컬 배포는 하지 않는다.
- 이 진행 문서 이후의 로컬 문서 커밋은 릴리스 소스 SHA와 구별한다. 완료 문서는 배포 검증 후 별도 push하며, 문서만 바뀐 커밋으로 불필요한 운영 재배포를 하지 않는다.

## CI 정적 검증 보완 — 이 절이 위 CI 진행 기록보다 우선

- CI46323541070은 최종 failure. 타입/lint·Build·Critical 모두 PASS, Static만 `verify:animal-totem-render`에서 실패했다(23분3초). 그 전의 전체 Node·브라우저 진입·공개 정합·결제/인증·Worker/LLM 검사 모두 PASS. 생산 배포는 여전히 미실행.
- Linux 실측: Toss **expanded98,681,966bytes / AIT85,499,616bytes /2043files**,100,000,000 제한 PASS. Toss전체1813/1813 PASS, Jest522 suites/9143 tests PASS +기존1skip. Build smoke8 suites116 +Node47 PASS. Worker gzip6.45MiB/예산10MiB.
- 원인은 검증 스크립트의 fetch 대역이 `/api/animal-totem/*`만 허용하여 새 `/api/paid-narrative/intent`를 거부한 것. 제품의 저장 실패 차단이 정상 발동했다. `scripts/verify-animal-totem-render.mjs`에 정확한 intent 응답, 저장→결제 순서·입력동일성 단언, 저장실패시 결제/생성0회 회귀를 추가했고 해당명령 PASS(`.tmp/toss-animal-guard.log`). 제품코드는 변경하지 않았다.
- 새 실패 회귀는 앞 케이스의 미완료 구매와 다른 계정에서 실행한다. reset은 미완료 구매를 삭제하지 않으므로 같은 계정이면 저장실패 새 구매 대신 기존 결과 재개가 정상 동작한다. 이를 제품 오류로 바꾸거나 기존 기록을 지우지 않았다.
- 뒤의 미실행 CI 명령은 workflow에서 추출한 `.tmp/toss-ci-remaining.mjs`로 mock 실행 중(session23742, `.tmp/toss-ci-remaining.log`), 현재 past-life-face부터 시작. 실패가 있으면 해당 fixture만 검토하며 검증 조건을 제거하지 않는다. 남은 fortune/content와 mobile shell까지 확인한 후 push한다.
- fixture 변경의 check:fast 계획은 `.tmp/toss-ci-fixture-plan.log`, unclassified verifier라 critical. 제품 소스는88ce8c8c7e와 동일하고 전체검사는 이미 로컬 및 CI에서 통과했다. 새 verifier 자체와 아직 실행 못한 단계에 로컬 검증을 집중하고, 수정 뒤 공식 CI는 모든 선택된 게이트를 그대로 실행한다(검사 한도/분류 완화 없음).
- 현재 로컬 문서 커밋 ca63d38523은 아직 push 전. 다음 fix push에는 그 문서도 포함된다. main은 마지막 fetch에서88ce8c8c7e. 다른 세션 root 작업 폴더는 계속 보존한다.

## 2026-11-30 필수 CI 통과 후 동시 작업 통합·Secret Scan 수리

- `1f84f839e93f26fe8fcefac0c44e8d90dd824ac6`를 main에 전달했다. 새 animal-totem verifier·ESLint·diff check 및 최신 커밋 `check:pre-push` PASS. 이전 세션의 나머지 CI 명령(session23742)도 exit0으로 완료했다.
- [CI46326203439](https://github.com/rei1237/codedestiny/actions/runs/46326203439) **success**. Typecheck/lint1분16초, Build9분10초, Static23분33초, CI required6초 PASS. 해당 변경은 문서·검증기만이라 기존 경로 판정상 Critical은 정상 skip했고, 제품 코드가 같은88ce의 Critical PASS를 함께 근거로 삼는다. 새 Build의 Worker gzip6.45MiB/10MiB, 핵심 mock116개 PASS.
- 배포 전 fetch에서 다른 세션이 main에 `fd40be6b2e157b6434f8f821b22e354a8e0795c9`까지 반영한 것을 확인했다. 변경은 AI locale workflow·호출 인벤토리·숙요 UI verifier·다른 세션 인수인계4파일이며 제품 소스 차이 없음. 기존 변경을 보존하여 fast-forward 통합했다. 다른 세션 문서와 워크트리는 닫거나 제거하지 않는다.
- fd40의 Secret Scan46327155001이 과거 `9d7a807219c325f2f4b0c98b1c842b3f23fe9090:__tests__/worker/yeoni-beauty-integration.test.js:generic-api-key:22` 한 건을 탐지했다. 값은 출력하지 않고 검사했으며, decoded payload가 명시적 test fixture이고 같은 값이 기존 결제 webhook/subscription 테스트3곳에 존재한다. 그 테스트의 과거 지문은 기존 `.gitleaksignore`에 이미 등록돼 있었다. 실제 운영 자격증명 노출로 판단할 근거는 발견하지 않았다.
- `f32c9b5542e93d20489537000a7e87d99d4f918a`는 그 **commit/file/rule/line 지문 한 건만** 기존 기준선에 추가한다. 탐지 규칙·제품 코드·테스트 원문 변경 없음. Gitleaks 설정5/5 회귀와 pre-push PASS. check:fast 계획은 unclassified로 critical(기존 legacy standard), 분류를 완화하지 않았다. 이미 검증한 제품 전체 검사를 로컬에서 반복하지 않았다.
- 공식 Gitleaks8.24.2 Windows ZIP의 SHA256을 공식 체크섬과 대조했다. 단일 과거 커밋 재현에서는 예외 추가 전에도0건이어서 Linux 전체 이력 탐지를 로컬에서 재현한 것으로 주장하지 않는다. 새 전체 Secret Scan 결과가 실제 오탐 해소의 최종 증거다.
- f32c9b5542 main push 완료. [필수 CI46329251110](https://github.com/rei1237/codedestiny/actions/runs/46329251110)(watch session76933, `.tmp/toss-main-ci-secret-fix.log`)과 [Secret Scan46329251236](https://github.com/rei1237/codedestiny/actions/runs/46329251236)(watch session73659, `.tmp/toss-main-secret-scan.log`) 진행 중. 두 실행 성공 전 production dispatch 금지. 이전 CI watch84148은 exit0으로 종료했다.
- production은 여전히 미실행이다. 두 검사 성공 후 최신 origin/main과 차이를 다시 확인하고 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`으로만 배포한다. 완료 뒤 실제 SHA로 `verify-deployed-sha.mjs`, `.tmp/toss-live-queues.mjs`, 읽기 전용 `audit-ggul-delivery-health.mjs --db code_destiny`를 실행한다.
- 완료 이메일은 `ggul-delivery-notifications.js`가 기존 `worker/lib/resend.js`의 `sendEmail`을 직접 재사용한다. 영냥이 완료 메일·결제 영수증도 같은 전송기이며 기존 키/발신자 설정을 사용한다. 준비한 Worker settings 읽기는 필요한 메일 바인딩 존재 boolean만 출력한다. 실메일 발송·고객 재전송은 실행하지 않는다.
- 워크트리 전체 링크를 읽기 검사한 결과 공유 `node_modules` 정션 하나뿐이며, `apps/toss/node_modules`는 독립 설치다. 두 체크아웃의 remove-worktree.mjs SHA256은 동일하다. 마지막 문서 전달 후 main 포함·clean을 확인하고 다른 체크아웃에서 기존 remover로 자기 워크트리만 배수한다.
- **Secret Scan46329251236 success**(5분8초), watch73659 exit0. 공식 Linux 로그가14,417 commits·약1.22GB의 전체 도달 가능 이력을 검사하고 `no leaks found`를 출력했다. 정확한 역사적 지문 한 건으로 오탐이 해소됐으며 현재는 필수 CI46329251110의 Build·Static·aggregate 완료가 남았다.

## 2026-11-30 두 번째 동시 통합 및 실제 빌드 차단 보완 — 최신 정본

- f32c9b 필수 CI46329251110은 **success**(Type/lint1분21초, Build8분7초, Static15분56초, aggregate7초). watch76933 exit0. Secret Scan success와 함께 배포 조건을 충족했으나 배포 직전 main이 다시 전진했다.
- 새 원격 main `f4aa68c5f2fc1b1b96b839a017fb6db34bd7b677`은 다른 세션의 네오 교육 기능 및 SEO/Sukuyo 수정147파일을 포함한다. 이번에는 실제 제품 변경이 있어 이전 소스와 동일하게 취급하지 않는다. 원격 변경과 자기 문서 커밋을 `9717541b03d3db9d9db7b7b4875b89e639584e62`로 통합했다. 자기 문서 외 원격 변경을 임의로 제거하거나 다른 세션 문서를 다시 열지 않는다.
- 네오 통합 소스 `218a4cedd5c438434aad837c04f132ed9372a0e2`의 [CI46329958600](https://github.com/rei1237/codedestiny/actions/runs/46329958600) 중 **Critical job141557389818 success**: Jest525 suites/9,196 tests PASS+기존1skip, Toss1,813/1,813 PASS, Linux AIT85,653,009·expanded98,840,439bytes·2,045files/100,000,000제한 PASS. 최신 번들 실측은 이 수치이며 앞의98,681,966은 이전 제품 소스의 이력이다.
- 네오 판매 경계는 실제 모듈 import로 확인했다: `newSalesEnabled=false`, `fulfillmentReady=false`, `canStartNeoEducationPurchase()=false`, `neoEducationPolicyActivation().allowed=false`. 정책 draft/effectiveAt null, noindex 유지. 배포 승인으로 신규 판매·부속정책 시행을 열지 않는다.
- 위 통합 CI의 Build job141557389790은 `out/neo-education/policy`가 루트 기본 description을 상속하여 adsense-readiness에서 실패했다. f4에도 같은 파일이었으므로 원인을 재확인하고 **metadata description 한 항목만** 보완했다. 초안·준비 상태·현행 정책 안내를 요약하며 본문·robots·가격·개인정보/결제 정책·판매 게이트를 바꾸지 않는다.
- 수정 커밋/원격 main: **`a2ac4102d4f79c802edc45c510bb586ccbd00f18`**, `fix(seo): describe the draft Neo education policy page`. ESLint0오류(기존링크경고20), 전체 incremental typecheck, diff check, 커밋트리 pre-push PASS. check:fast 계획은 standard(`.tmp/toss-policy-description-plan.log`); 문구1개 변경이라 이미 통과한 전체 Node/Jest를 로컬에서 반복하지 않았고 실제 Pages 산출물 검증은 공식 CI가 수행한다.
- a2 push는 f4에 대한 정상 fast-forward. 그 사이의 자기 문서1bc0e6e164/fdea97b2f3과 통합 커밋도 포함됐다. 최신 main의 추가 변경은 dispatch 직전에 다시 확인한다.
- 현재 [CI46331665923](https://github.com/rei1237/codedestiny/actions/runs/46331665923) watch **session23045** (`.tmp/toss-policy-main-ci.log`), [Secret Scan46331665903](https://github.com/rei1237/codedestiny/actions/runs/46331665903) watch **session79574** (`.tmp/toss-policy-secret-scan.log`). 같은 SHA의 Paid Flow Gates46331665905, AI Locale Gate46331665983도 최종 결과 확인 대상. 새로운 production dispatch는 아직 한 번도 실행하지 않았다.
- 이전 f4 Secret Scan46330743124는 success, watch97183 exit0. f4 CI46330743133 watch24091은 `.tmp/toss-latest-main-ci.log`에 계속 기록 중이며 기존 description 누락 Build 실패가 예상된다. 소스218의 Critical success는 확보했다. 최신 a2의 필수 CI/관련 게이트가 성공하면 실패한 이전 커밋을 다시 배포하지 않는다.
- 다음 절차는 최신 검사 성공→fetch/원격 diff 확인→`gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`→실제 dispatch headSha 검증→workflow 완료→Pages/Worker 동일 SHA→큐 consumers/bindings/초기 동시성→메일 설정 boolean→읽기 집계/비로그인401 확인이다. 배포 이후에만 자기 문서 done과 상세 결과를 커밋·pre-push·push한 뒤 자기 워크트리를 안전하게 배수한다. 기존 과거 고객 재생성·환불과 새 판매 활성화는 별도 승인 경계다.

## 2026-11-30 결제 인벤토리 정합 보완 — 최신 정본

- a2의 CI46331665923은 Type/lint(1분1초), Build(7분30초) PASS 후 Static job141562812040에서 실패했다. i18n 검사는 PASS였다. 실제 실패는 다음 결제 경계 단계의 `verify:payment-p0-inventory`: 새 catalog `neo-education-career` 한 종이 생성된 조사표에 없었다. 배포는 아직 dispatch하지 않았다.
- 기존 `npm run audit:payment-p0-inventory`로 `docs/payments/payment-p0-inventory.json`과 `.md`만 재생성했다. 정합 검사175종 PASS. 의미 비교는174→175종, 추가1/삭제0/기존174상품 catalog 필드(가격·정책 포함) 변경0. JSON 소스 증빙2795→2844 및 해시·줄번호가 함께 갱신되어 diff가 크지만 기존 생성기 산출물을 그대로 보존했다(1,804,147bytes). 제품·검증기·CI 한도 변경 없음.
- 실제 모듈을 다시 import하여 네오 `newSalesEnabled=false`, `fulfillmentReady=false`, `canStartPurchase=false`, `policyAllowed=false` 확인. 인벤토리 등재는 판매 활성화가 아니다.
- 새 변경은 check:fast 계획/실행 모두 fast 문서 등급 PASS. 원격 main은 마지막 fetch에서 a2ac4102d4 그대로, 로컬 HEAD632e8e5b52에 문서만 추가 중이다.
- a2 Secret Scan46331665903 success(5분37초), AI Locale Gate46331665983 success. Paid Flow Gates46331665905의 job141563606370은 **91/91 PASS, 실패0** 출력 후 잡 전체20분 한도로 failure였다(npm test1037.7초). 검사 실패와 workflow 실패를 구분한다. 조건·한도 변경 없이 GitHub failed-job 재실행 한 번을 시작했고 watch session70492(`.tmp/toss-policy-paid-gates-rerun.log`)가 진행 중이다.
- 실패 지점 이후 workflow의 npm/node 명령42개를 `.tmp/toss-ci-after-inventory.mjs`로 추출했다. `LLM_DRY_RUN=true`, `WORKERS_AI_ENABLED=false`로 실행 중(session26067, `.tmp/toss-ci-after-inventory.log`). 통과한 전체 Node/Jest를 다시 실행하는 대신 미실행 정적·mock 경계를 확인한다. 실결제·실LLM·실메일 호출 없음.
- 운영 승격 전 읽기에서 Pages·Worker 모두29c6779a4ddabb2a59689cfad71e151731240942. 자기 워크트리 전체 링크 재확인 결과 공유 root node_modules 정션 하나뿐이다. 원래 main의 다른 세션 dirty 변경·워크트리는 계속 보존한다.
- 후속42개 중 `verify:feature-marketing-schema`에서 두 번째 누락을 발견했다. 실제 네오 교육 전용 화면·홈 카드에는 설명/가격/준비 상태가 이미 있으므로 카피를 중복 생성하지 않는다. 기존 dedicatedCopy(영냥이/네오이메일/흑월과 같은 방식)에 실제 화면 검증을 추가했다. 변경은 `scripts/verify-feature-marketing-schema.mjs`, `scripts/lib/neo-education-presentation-contract.mjs`, `__tests__/ui/neo-education-presentation-contract.test.mjs`뿐이다. 제품/UI/정책/가격 변경0.
- 새로운 계약은 서버/상품/홈 가격, 설명 범위, 실제 구매 차단 연결, noindex, 판매 준비 상태를 대조한다. 누락·드리프트 변이9개와 schema 자체·ESLint PASS. `check:fast --plan --base=a2ac4102d4`는 critical이며 분류나 검사 조건을 낮추지 않았다. 제품소스가 같으므로 기존 전체 Node/Jest를 로컬에서 다시 반복하지 않고 새 회귀와 미실행 후속 단계에 집중했다. 앞선 문서만 변경된 상태의 check:fast 실행 PASS와 이 새 critical 계획은 구분한다.
- 남은21개 명령은 marketing-schema부터 `.tmp/toss-ci-after-inventory.mjs`로 이어 실행해 **21/21 PASS, exit0**(session26136, `.tmp/toss-ci-after-marketing.log`). 앞서 통과한21개와 합쳐 실패 지점 이후42개 명령을 모두 검증했다. `verify:guard-wiring`도331개 검증기 중 배선278개, 배포 게이트27/27 PASS. 인벤토리 생성기는 scripts/tests/docs를 제외하므로 이 검증기 추가가 생성물 입력을 바꾸지 않는다.
- 인벤토리 커밋 `b2ea7522c3` 완료. 새 verifier·회귀·진행 문서를 커밋하고 pre-push 후 안전하게 main에 전달한다. 다음 후보가 정적 검사를 생략하면 새 aggregate 성공과 이번 후속42개 실제 실행 근거를 구분한다.
- 위 수리는 `ab951bbd8c`(전용 화면 검증기/변이9개), `4cf77e485883e1d401a72dd891b90f81747bde10`(진행 문서)까지 커밋한 뒤 pre-push 전체 PASS로 **main push 완료**했다. 최신 원격 main은4cf77e4858이며 제품 소스는 a2와 동일하다. check:fast 전체 critical 로컬 재실행을 완료한 것으로 보고하지 않는다.
- 새 [필수 CI46335084321](https://github.com/rei1237/codedestiny/actions/runs/46335084321) watch69027(`.tmp/toss-final-main-ci.log`), [Secret Scan46335084365](https://github.com/rei1237/codedestiny/actions/runs/46335084365) watch22394(`.tmp/toss-final-secret-scan.log`), AI Locale Gate46335084301 진행 중. 새 Paid Gates 실행은 없으며 같은 제품 소스 a2의 재실행46331665905/watch70492를 이어 확인한다. 이 세 watch는 production_finish 에이전트 소유이며 중복하지 않는다.
- 이전 parent release_handoff의 watch는 모두 종료했다. 이제 milestone/실패는 root에 직접 전달한다. 운영 배포는 여전히 미dispatch. 새 원격 변경이 없으면 위 검사 성공 직후 지정 production workflow로 승격하고 실제 headSha를 확인한다.

## 2026-11-30 최종 후보의 공식 검사 진행 — 최신 정본

- 원격 main/릴리스 후보는 **4cf77e485883e1d401a72dd891b90f81747bde10**. 로컬 문서 커밋88cea04591 및 이 절을 기록한 문서만 미push이며 마지막 완료 문서와 함께 전달한다. 제품 소스 차이는 없다.
- [Secret Scan46335084365](https://github.com/rei1237/codedestiny/actions/runs/46335084365) **success**, job141573452429 7분1초, watch22394 exit0. [a2 Paid Flow Gates46331665905 재실행](https://github.com/rei1237/codedestiny/actions/runs/46331665905) **success**, job141570526472 17분30초, watch70492 exit0. 공식 로그91/91 PASS/실패0, npm test892.8초. 앞선20분 timeout을 검사 한도·조건 변경 없이 실패 잡1회 재실행으로 해소했다.
- 최종4cf의 [필수 CI46335084321](https://github.com/rei1237/codedestiny/actions/runs/46335084321): Type/lint141573590905 1분23초 PASS, Build141573590967 6분38초 PASS, Critical141573590988 9분32초 PASS. Critical의 Jest525 suites/9,196 tests PASS+기존1skip, Toss1,813/1,813 PASS. 최신 Linux **expanded98,840,439bytes / AIT85,653,598bytes /2,045files /100,000,000제한 PASS**. 이전 AIT85,653,009와589bytes 차이는 있지만 expanded는 동일하다.
- 남은 것은 Static job141573590952와 aggregate다. 마지막 조회는 `Run the static UI guards the release runs` 진행 중. 새 실패 없음. 현재 활성 exec watch는 **session69027 하나**(`.tmp/toss-final-main-ci.log`)이며 production_finish가 소유한다. 새 담당은 중복 watch를 시작하지 않고 결과를 전달받는다. 같은 SHA의 AI Locale Gate46335084301도 최종 확인한다.
- `production`은 **여전히 한 번도 dispatch하지 않았다**. CI 성공 후 fetch/실제 main diff와 이미 실행 중인 production 유무를 확인하고 기존 workflow `mode=production`으로만 승격한다. actual run headSha를 확인하고 배포 workflow 완료→동일SHA→큐consumer/binding/concurrency→메일설정boolean→읽기건강집계/비로그인401 확인을 수행한다. 실메일·실결제·실LLM·과거고객재생성/환불은 실행하지 않는다.
- 워크트리 편집은 새 handoff 담당에게 독점 인계한다. primary main은 다른 세션 dirty이므로 손대지 않는다. 마지막 문서 done/push/CI 확인 뒤 자기 워크트리만 제거한다. 제거 전 모든 링크를 다시 읽고 root node_modules 정션만 확인한 후 기존 remover를 다른 체크아웃에서 실행한다. 실제 제거된 폴더/브랜치 및 공유 node_modules 보존을 확인한다.

## 2026-11-30 운영 배포 실행 — 최신 정본

- [필수 CI46335084321](https://github.com/rei1237/codedestiny/actions/runs/46335084321) **success**. Static job141573590952는79개 단계 성공·실패0, `CI required` job141581130835는12초 PASS. production_finish의 watch69027 exit0이며 종료됐다. 같은4cf의 [AI Locale Gate46335084301](https://github.com/rei1237/codedestiny/actions/runs/46335084301)도 success다.
- `git fetch origin`으로 원격 main이 **4cf77e485883e1d401a72dd891b90f81747bde10** 그대로임을 확인했다. 기존 미push 커밋88cea04591/ad45567328은 자기 문서2개만 변경하며 제품 소스 차이가 없다. 진행 중인 동일 후보의 운영 배포가 없음을 확인했다.
- 승인된 명령 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production -R rei1237/codedestiny`를 **한 번 실행**했다. [운영 배포46337571720](https://github.com/rei1237/codedestiny/actions/runs/46337571720)의 실제 headSha는4cf77e485883e1d401a72dd891b90f81747bde10, release job141581388254다. 아직 배포 성공으로 보고하지 않는다.
- 단일 watch는 deploy_and_close 소유 **session27252**, `.tmp/toss-production-release.log`다. 최신 상태는 release 초기 준비 진행 중. 같은 배포를 다시 dispatch하지 않는다.
- 끝나면 `node scripts/verify-deployed-sha.mjs --sha=4cf77e485883e1d401a72dd891b90f81747bde10`, `.tmp/toss-live-queues.mjs`, `node scripts/audit-ggul-delivery-health.mjs --db code_destiny`와 익명 `/api/records/delivery`401을 확인한다. 실LLM·실결제·실메일 테스트나 기존 고객 일괄 조치는 실행하지 않는다.
- 자기 워크트리 전체 링크는 root `node_modules` 정션 한 개이며 대상은 primary의 공유 설치본이다. root/worktree `scripts/remove-worktree.mjs` SHA256은 모두 `0E2B643750C3433C2D3B96070785D9B9F67D90171E69C44CF83BEEB7EB44F265`다. 최종 전달 뒤 정션을 먼저 끊는 기존 remover만 사용하며 primary 파일을 수정하지 않는다.

## 2026-11-30 운영 완료 — 최종 정본

- 승인된 [운영 배포46337571720](https://github.com/rei1237/codedestiny/actions/runs/46337571720) **success**, release job141581388254 **16분32초**, 단일 watch27252 exit0. 운영 소스는 **4cf77e485883e1d401a72dd891b90f81747bde10**이다. 뒤의 완료 문서 커밋은 운영 소스와 구별하며 문서 때문에 재배포하지 않는다.
- workflow가 Pages 임시 주소와 운영 `https://code-destiny.com`의 smoke를 통과했다. 운영 참조 자산272개는 전부200이고 Pages/Worker parity 및 SHA 검사가 PASS했다. 운영 health PASS는2026-11-30T02:10:33Z. Pages 배포ID `3c27423f-02f1-4986-affc-02f60be9e230`, Worker 버전ID `c8a56dd8-012c-4510-af15-2f5506f81409`이며 Worker 승격 true다.
- smoke의 손님 결제창 검사는 보이는 진입 컨트롤이 없어 skipped였다. 기존 smoke가 허용하는 `/ggulggul/index.txt?_rsc=...`404 메시지도 있었다. 결제 실거래 검증이나 콘솔 오류0을 주장하지 않는다. 결제 동작의 근거는 앞의 공식 mock 게이트91/91 및 기존 모바일 mock 검수다.
- 배포 후 로컬 읽기 `node scripts/verify-deployed-sha.mjs --sha=4cf77e485883e1d401a72dd891b90f81747bde10` **PASS**. Pages `/version.json`과 Worker `/api/version` 모두 동일SHA다. 익명 GET `/api/records/delivery`는 **401**이다.
- Cloudflare GET 확인: `ggul-delivery-production`, `ggul-delivery-dlq-production`, `yeongnyangi-consultation-production` 모두 consumer `code-destiny-web`. 동시성은 각각 **1/1/2**, 배치1/재시도5회이며 꿀꿀 main→DLQ 연결이 존재한다. `GGUL_DELIVERY_QUEUE`와 기존 `YEONGNYANGI_QUEUE` producer 바인딩 모두 정상이다.
- 메일 설정은 API key 바인딩 존재 **true**, `EMAIL_FROM`/`RESEND_FROM` 별도 바인딩 존재 **false**다. 이는 누락된 필수값으로 판정하지 않는다: 기존 공통 `worker/lib/resend.js`가 `configuredFrom || DEFAULT_EMAIL_FROM`을 사용하며 새 완료메일이 그 전송기를 재사용한다. 키/설정값을 출력하거나 변경하지 않았고 실제 메일 발송·도메인 인증·도착 성공을 검증하지 않았다.
- `node scripts/audit-ggul-delivery-health.mjs --db code_destiny` 읽기 성공(2026-11-30T02:11:37.889Z). 새 jobs/prepared 집계는 빈 배열, 최초저장지연/중간정체/완료메일대기/결제확인후입장대기는 각각 **0/0/0/0**. 새 저장소가 비어 있으므로 실제 신규 구매의 끝까지 전달 성공이나 과거 전체 미전달0의 증거로 해석하지 않는다.
- 실제 모듈 import로 네오 `newSalesEnabled=false`, `fulfillmentReady=false`, `canStartPurchase=false`, `policyAllowed=false` 재확인. 가격·이용권·월정석·단건 정책, 결과 원본 재열람, 보관함 분리 및 기존 영냥이 동시성2를 유지했다. 실LLM·실결제·실메일 테스트, 과거 고객 일괄 재생성/환불, 신규 네오 판매 활성화는 실행하지 않았다.
- 기존 고객 선별안: 신년 부분 저장1건은 원본·잔여파트·기존 결제/환불 근거를 먼저 재대조하고 대상·예상 호출/비용을 제시한 뒤 승인한다. 베다 질문 검토1건은 금융 증빙 대조가 먼저다. 모델 정책은 바꾸지 않았고 공급자 모델 전환 품질·요청 호환 검증도 별도 미완료다.
- 최종 전달은 이 문서와 비교문서2개만 `check:fast` 문서 계획·실행 및 handoff 계약→커밋→커밋트리 `check:pre-push`→안전한 `HEAD:main` push→문서tip CI 확인으로 마친다. 실제 문서tip SHA·CI·정리 결과는 최종 보고에 기록한다.
- 정리는 위 전용 워크트리만 대상으로 한다. 마지막 링크 확인 후 primary에서 `npm run worktree:remove -- D:/Development/code-destiny/.worktrees/paid-llm-delivery-20261129-215211`을 실행한다. 이 문서 작성 시에는 아직 실행 전이며, 폴더·등록·머지된 자기 브랜치 제거와 primary 공유 `node_modules` 보존을 확인한 뒤 최종 보고한다. 다른 세션의 dirty 파일·워크트리·문서를 정리 대상에 넣지 않는다.
