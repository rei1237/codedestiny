---
status: blocked
updated: 2026-12-08
next: main Secret Scan 실패 해소 뒤 이 워크트리에서 전달 재개; 초융합 장기 상태 설계 후속 필요
---

# 결제 후 상태 표시 RED 후속 A·B

## 첫 행동
승인 계획 `C:\Users\user\.claude\plans\pasted-content-id-f22d-validated-ladybug-of-406aee7e-d7a1-4dd5-b292-7fd1465a7822.md`를 따른다. 아래 전용 워크트리에서만 작업한다.

## 지금 상태
- 작업 디렉터리: `D:\Development\codedestiny-worktrees\post-payment-status-red-20261207-230812`
- 브랜치: `wt/post-payment-status-red-20261207-230812`; 시작 HEAD `c2a508b045b5490b2971570ae6f89249c6a94c80`.
- 시작 시 clean. 제품 코드 수정·검증·push 아직 없음. 루트 체크아웃에는 다른 세션 변경이 있으므로 수정·reset·stash·checkout -- 금지.
- 세션 기록: `.claude/state/406aee7e.md`(gitignore 대상).

## 승인 상태
사용자 원문(2026-12-07):
> 위 A·B 를 고치는 데 필요한 결제 동결 파일 수정과 동결 매니페스트 갱신(payment-freeze 절차대로, 사유 기록)을 승인한다. 그 밖의 동결 파일은 건드리지 않는다. 운영 배포는 하지 않는다. 내가 따로 1회 요청할 때만 한다.

사용자 결정(2026-12-07): B는 브라우저 alert를 하단 카드로 바꾼다(추천안 채택). 2026-12-08 Act 모드 실행 승인. 기존 범위 재승인 불필요.

## 작업 규칙과 함정
- 실 LLM·실결제·운영 DB 쓰기·운영 배포·.env 조회 금지. mock만 사용.
- 가격·상품·게이트·라우트·featureKey 및 checkout-entry.js 불변. 반환값은 boolean 유지(`value !== false`이면 성공).
- 동결 파일은 billing-client.ts 런타임 핀 한 줄과 매니페스트만. 독립 결제 선택 렌더러·인페이지 취소 시트 불변.
- B·A 각각 sync:public → restamp-paid-runtime-pins → verify-payment-freeze --update. 각 커밋에 사유 기록.
- cdDirectResumeCard 공유자(복구·프로필 지급)와 훅 소비자 회귀 확인. 소스 검증기의 `? await _dpRunPaidResume(` 마커 보존.
- 회귀는 덧대지 않고 해당 커밋 git revert. force push·--no-verify·새 브랜치·PR 금지.
- main CI는 폴링하지 않는다. 기존 main이 red면 상위 전달 규칙에 따라 SHA·실패 항목을 보고하고 push 보류(사용자 요청의 알려진 red 무시보다 우선).
- rg 미설치: 범위를 지정한 git --no-pager grep 사용. 별도 시각 판정 호출 도구 미제공: 수행하지 못하면 DOM 실측과 구분해 미검증.
- 종료 전 문서 done 갱신·커밋·전달, 자기 PID/스크래치만 정리 후 워크트리 배수. node_modules는 루트와 정션이므로 재귀 삭제 금지.

## 설계
- B: PG 복귀 실패의 alert를 상태 카드로 교체. 취소는 코드 없이 취소 안내, 실패는 수단명 안내 + 작은 문의 코드. PG message 원문은 표시하지 않고 보고·콘솔은 유지. 5로케일 지원.
- A: usePaidResume.ts의 reportPaidResumeOutcome(kind,status)가 cd:paid-resume-outcome을 발행. status는 retrying/failed/refunding. 재개 호출 동안 같은 kind의 마지막 상태를 수집하고 finally에서 해제. false+상태면 상태 카드, 상태 없으면 기존 카드. 영수증·티켓·settled 수명 불변.
- 상태 카드: 제목·설명·보관함 링크 하나·닫기. /yeongnyangi/에서는 /yeongnyangi/library/, 나머지는 /records/. textContent 사용.
- 보고 지점: 신년 자동재개/일시정지→retrying, retryOffer→failed, 환불공지→refunding. 초융합 자동재시도→retrying, 환불코드→refunding, 나머지→failed. 연애 partial/timeout→retrying, LLM_ERROR/generation_failed→failed. 인생 웨이브/숨은 탭→retrying, refunded→refunding, 나머지→failed.

## 단계 체크박스
- [x] 승인 계획·정책·시작 Git 상태 확인
- [x] 인수인계/세션 기록 작성 및 문서 커밋 (`ae20e2bde2`)
- [x] RED 선보고·게이트 감사·영향 경로 확인
- [x] mock 서버 PID 기록 및 390×844 변경 전 14칸 측정
- [x] B 구현·동결 연쇄·검증·단독 커밋 (`3bcdf8bb3c`)
- [x] A 구현·동결 연쇄·검증·단독 커밋 (`3af4b04e56`)
- [ ] 변경 후 14칸 Q1/Q2/Q3 및 독립 시각 판정
- [ ] fetch/rebase·check:pre-push·CI 확인·HEAD:main push
- [ ] 문서 done·자기 프로세스/스크래치 정리·워크트리 배수

검증: 각 구현마다 check:fast(--plan 포함), check:payment, verify:payment-freeze/payment-choice-parity/payment-copy-dictionary/payment-legal-copy/paid-llm-delivery, verify-direct-confirm-pending-recovery.mjs, 지정 UI node 테스트 4개, 관련 상품 jest(mock). 미실행은 미검증.

남은 범위 밖 위험: 인페이지 취소 시트 ⑥, E 환불 문구, 연애 비책 클라이언트 환불 분기 없음.

## 감사 및 기준선 (2026-12-08)
- 범위: js/destiny-profile.js 복귀/복구/프로필 지급 카드 본문, checkout-entry 반환 계약, app/components/lib/src 내 usePaidResume 참조, 지정 UI 테스트, 소스 검증기, paid-flow-gates.yml 및 change-risk.
- 결제 게이트: 이번 변경은 서버 확정 이후 표시와 PG 거절 표시만 바꾼다. 로컬 스냅샷 진입·이용권 카드·단건 선택 후 주문·월정석·서버 증빙/멱등 경계 및 worker/payments 대응 구현은 변경 불필요. 기존 서버/렌더러 동결 hash를 보존하고 가드로 대조한다.
- 공유 카드: 복구 카드는 기존 완료 카드 함수의 pending 인자를 사용. 프로필 지급은 같은 id를 사용하며 기존 카드가 있으면 자동 덮지 않는다. 새 카드도 동일 dismiss를 사용. usePaidResume 기존 등록/인증/정리/return은 변경하지 않고 보고 export만 추가한다.
- CI: destiny-profile 정본/미러, billing-client, usePaidResume가 paid-flow-gates 트리거에 포함됨. check:fast --plan은 critical로 승격됨.
- SEO: 기존 라우트의 일시적 결제 상태 표시만 변경. 공개 제목/H1/본문·canonical·hreflang·robots·sitemap은 변경하지 않고 기존 보관함 링크만 사용.
- mock dev PID 12656, 포트 64219/64220. .tmp/post-payment-status/measure.cjs로 실제 로그인 폼 + 복귀 티켓 + page.route confirm/생성 응답 + page.clock. 외부 오리진 차단. 예전 보고의 수치를 재사용하지 않고 14칸 재측정.
- 변경 전: A 8칸 모두 완료/지금 열기 오표시·카드 내 보관함 링크 0. B 6칸 모두 취소 코드 alert·지속 카드 0. 이 기준으로 합격 0/14. 캡처 독립 시각 판정은 미검증.
- B 중간 측정: 6개 모두 취소 카드·alert 0·confirm/생성 0. 카드 x=12, 너비366, 하단828; 링크 높이49.9px. 꿀꿀 /records/, 영냥이 /yeongnyangi/library/.
- B 자동 검사: 지정 UI 47/47 exit0, 개별 verify 5종+direct-confirm 통과, mock jest 4 suites/191 tests 통과. check:payment exit0. check:fast도 마지막 Jest 538 suites/9666 tests 통과까지 실행(도구에서 최종 exit 줄 누락).
- 디자인 제한 검토: 상태·행동 계층은 제목/설명/주 링크/닫기로 단순화. detector 경고 1건은 기존 프로필 UI border-left(변경 범위 밖). 별도 서브에이전트·이미지 판정 미제공이므로 대비·가림 및 시각 총점은 미검증. DOM만으로 시각 합격을 선언하지 않는다.

## 14칸 전후 측정
390×844, 실제 라우트/로그인 폼, 결제/생성 API만 mock. Q1=상태 명료, Q2=카드의 주 행동 하나(닫기는 보조), Q3=서비스 보관함 링크 1탭. 전체 페이지의 모든 행동을 하나로 제한한다는 뜻은 아니다. 스크린샷은 생성했으나 독립 이미지 판정은 전 칸 미검증.

| 칸 | 전 Q1/Q2/Q3 | 후 Q1/Q2/Q3 | DOM 판정 |
|---|---|---|---|
| 신년 ④ | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 신년 ⑤ | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 초융합 ② 5분 | 아니오/아니오/아니오 | 아니오/아니오/예 | 미달 |
| 초융합 ④ | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 초융합 ⑤ | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 연애 비책 ④ | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 연애 비책 ⑤ | 아니오/아니오/아니오 | 예/예/예 | 통과(클라이언트 실패 분류, 환불 보장 아님) |
| 인생의 책 ⑤ | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 신년 ⑥ 리다이렉트 | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 초융합 ⑥ 리다이렉트 | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 연애 비책 ⑥ 리다이렉트 | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 인생의 책 ⑥ 리다이렉트 | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 마스터 인연의 서 ⑥ 리다이렉트 | 아니오/아니오/아니오 | 예/예/예 | 통과 |
| 영냥이 ⑥ 리다이렉트 | 아니오/아니오/아니오 | 예/예/예 | 통과 |

- DOM 기준 0/14 → 13/14, 미달1. 시각 포함 최종 합격은 미검증. 인페이지 ⑥은 미수정·기존 미달 유지.
- A 8칸 모두 티켓/영수증 키 보존, confirm1. B 6칸 confirm0/생성0/alert0. 모든 카드 x12/너비366/하단828, 링크 중앙 hit-test true. 14칸 전부 실제 tap으로 해당 보관함 이동 확인(`/records/`13, `/yeongnyangi/library/`1).
- 초융합 5분: 즉시503 응답을 5번 받아 자동 재시도4회를 소진. 본문은 "생성이 멈췄어요", 카드는 "상담을 이어서 준비하고 있어요"로 남는다. 최초 재개 호출 동안만 리스너를 붙이는 승인 설계의 제한. 상시 상태 추적은 임의 추가하지 않았다. 15초 ping/87초 하드스톱 스트림의 5분 재현은 미검증.
- 별도 실패 표본: PG 원문 숨김, "문의 코드: FAILURE_TYPE_PG_PROVIDER" 표시, 카드194.3px/링크49.9px/클릭 가림 없음.

## 검증 장애 및 전달
- A 최초 check:fast/check:payment exit1: sitemap 드리프트. 동작 회귀가 아니라 공유 훅/클라이언트의 소스 서명 변경에 따른 생성물 미갱신. 정식 `npm run sitemap:generate`로만 갱신했다. XML12개는 lastmod 외 동일, 서명24개 변경, URL1118 유지. 일간 날짜도 정식 생성에 동반된다. `verify:sitemap-drift` exit0 확인.
- A 지정 UI52/52 exit0, 개별 verify5+direct-confirm 통과, mock jest191/191 exit0. 전체 최종 검사 결과는 다음 기록에 추가.
- A 전체 node 검사에서13개 실패: 함수만 추출하는 기존 VM fixture3개가 새 reporter 의존성을 로드하지 않음. A 소유 변경63개를 B HEAD로 먼저 restore(루트/문서는 보존)하고 원인을 보고했다. 제품 코드에 가드를 덧대지 않고 실제 reporter를 fixture에서 함께 로드하고 상태 단언까지 추가하는 접근으로 재적용. 해당3파일 targeted129/129 통과. 전체 check:fast/check:payment 재검증 중.
- 재검증 완료: `check:fast` exit0, `check:payment` exit0. 각각 node6521통과/1skip/0fail, Jest538 suites/9666 tests통과/1skip. lint·typecheck·동결/결제/전달 가드도 각 공식 명령 내부에서 통과. 최종 핀 build-3c82777b9ef2, 동결 region4개 동일·whole file 변경은 billing-client 한 항목뿐, public/js 미러 바이트 동일.
- 원격 main `c2a508b045b5490b2971570ae6f89249c6a94c80`: PR CI success https://github.com/rei1237/codedestiny/actions/runs/47782565217 ; Secret Scan failure https://github.com/rei1237/codedestiny/actions/runs/47782565174/job/146504812162 (Run Gitleaks git history 단계).
- push 보류: 기존 main red 위에 push 금지인 상위 규칙 적용. 사용자의 알려진 red 무시 요청으로 우회하지 않는다. 이번 조회에서 AI Locale Gate 실패는 확인하지 않았으므로 현재 실패라고 단정하지 않는다.
- 워크트리는 미전달 커밋 보존 때문에 배수하지 않는다. 완료 문서 status:done으로 허위 종결하지 않는다. 운영 배포 없음.

## 재현 입력(스크래치 삭제 후에도 유지)
- 공통: mock 로그인 응답 user.id=`mock-user`, 실제 로그인 폼을 거친다. 390×844, touch/DPR2/ko-KR, 외부 origin 차단.
- 복귀 티켓 `cd_direct_payment_resume`: `{at:Date.now(),merchantUid:<고정키>,paymentMethod:'kakaopay',confirmBody:{merchantUid:<고정키>,requestId:<고정키>,featureKey:<상품키>,paymentMethod:'kakaopay',reason:'검수 상담'},resume:{kind:<종류>,action:'',locale:'ko',args:{requestId:<고정키>,idempotencyKey:<고정키>,payload:JSON.stringify(<입력>),body:JSON.stringify(<입력>)}}`.
- 입력: birthDate1990-01-01/birthTime12:00/gender female/calendarType solar/consultationType lifeBook/question '일과 관계의 방향'/nickname '검수'. 복귀 URL `?portone_redirect=1&paymentId=<고정키>`. confirm200 `{ok:true,requestId:<고정키>}`.
- 신년 kind new-year-ai-consultation, POST /api/new-year-ai/start: ④503 `{ok:false,retryable:true,reason:'SERVER_BUSY'}` 3회; ⑤422 `{ok:false,reason:'REFUND_PENDING',message:'환불 처리 중',sessionId:<고정키>}`.
- 초융합 kind fusion-fortune-consultation, POST /api/fusion-fortune/generate/stream: ④ 및 ②5분503 `{ok:false,reason:'SERVER_BUSY',retryable:true,message:'검수용 생성 응답'}`; ⑤422 reason REFUND_PENDING/retryable false. GET /result는404 RESULT_NOT_FOUND 또는 REFUND_PENDING. ②는 clock300000ms 추가 진행.
- 연애 kind love-secret-ai-consultation, POST /api/love-secret-ai/generate: ④202 `{ok:true,status:'partial',sessionId:<고정키>,completedGroups:['intro'],totalGroups:7}`를 안전 상한101회까지; ⑤422 `{ok:false,status:'generation_failed',reason:'LLM_ERROR'}`.
- 인생 kind life-book-ai(상품키 life-book-ai-consultation), POST /api/life-book-ai/generate: ⑤422 `{ok:false,status:'failed',reason:'LLM_ERROR',refunded:true}`.
- B6: 각 실제 라우트(new-year-ai-consultation/fusion-fortune/love-secret-ai/life-book-ai/master-love-codex/yeongnyangi/fortune)에 code PAYMENT_CANCELLED/message PG_RAW_MESSAGE. 별도 실패 표본은 code FAILURE_TYPE_PG_PROVIDER. report-failure만200, confirm 호출 없음.
- 원자료 JSON과 캡처는 자기 스크래치이므로 종료 시 삭제한다. 이 문서에 판정·수치·입력을 남기며, 보지 않은 캡처를 독립 시각 판정 완료로 간주하지 않는다.

## 최종 전달 기록
- 제품 커밋 B `3bcdf8bb3c34eccbdc6d49f7369bbe9e104176df`, A `3af4b04e5633a81d740461b78060d6fe74111b9e`. 문서 최초 `ae20e2bde2492f2ac25f5d7d002e7f6f582352cf`. 모두 로컬, push 없음.
- `git fetch origin` 성공, origin/main `c2a508b045b5490b2971570ae6f89249c6a94c80`; `git rebase origin/main` up to date.
- `npm run check:pre-push` exit0: registry·public mirror·sitemap(URL1118)·SEO entity·repo hygiene 통과. llms 생성기의 /fusion-fortune 사이트맵 제외 안내는 비차단 출력이며 트리 변경 없음.
- 본 세션이 시작한 mock launcher PID12656과 그 자식만 식별 후 종료했다. 자기 측정 스크래치/로그/캡처는 삭제한다. 테스트·빌드가 생성한 gitignore 캐시와 공유 node_modules 정션은 임의 삭제하지 않는다.
- 원격 red로 전달·배수 미완료. `status: blocked` 유지. 새 브랜치/PR·운영 배포·실결제·실LLM·운영 DB 쓰기 없음. 루트 체크아웃 파일 수정 없음.
- 재개 첫 행동: main Secret Scan 해결 여부를 확인한다. 해결 전 push/배수 금지. 해결 후 이 워크트리에서 fetch/rebase → check:pre-push → `git push origin HEAD:main` → CI1회 확인. 초융합 장기 상태 미달과 독립 시각 미검증을 해결하지 않은 채 14/14 완료로 보고하지 않는다.
- 재개 지시: `D:\Development\codedestiny-worktrees\post-payment-status-red-20261207-230812`에서 `D:\Development\codedestiny-worktrees\post-payment-status-red-20261207-230812\docs\handoff\post-payment-status-red-2026-12-07.md`를 읽고, clean 상태와 제품 마지막 커밋 `3af4b04e5633a81d740461b78060d6fe74111b9e` 보존을 확인한 뒤 main Secret Scan 실패 해소 확인부터 진행한다. 그 뒤 문서만 추가 커밋될 수 있으므로 실제 HEAD는 git log로 확인한다.