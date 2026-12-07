---
status: done
updated: 2026-12-07
next: 없음(최종 보고 docs/ux-audit/2026-12-07-service-completion-final.md)
---

# 꿀꿀 운세 서비스 완성 (두 공간의 차별화 · 구매 여정 · 결제 후 전달 · 상세 · 마감)

## 첫 행동

1. 이 문서와 지시서 `docs/prompts/2026-12-05-service-completion.md` 를 읽는다. 지시서가 범위·완료 기준(§10)의 정본이고, 이 문서의 "설계" 절이 최신 main 실측으로 지시서를 보정한 것이다. 둘이 다르면 이 문서를 따른다.
2. 워크트리에서만 작업한다. `git status` 로 브랜치를 확인하고 "단계"의 첫 미완료 항목부터 한다.

## 지금 상태

- 워크트리 `D:/Development/codedestiny-worktrees/service-completion-20261206-001147`, 브랜치 `wt/service-completion-20261206-001147`, 처음 기준 `origin/main` 16858dd4b6. 마지막 커밋은 `git log --oneline -10` 으로 본다.
- **2026-12-06 첫 push 끝**: `origin/main` 2dabefcf3c 위로 rebase(충돌 없음) → `git push origin HEAD:main` 으로 `2dabefcf3c..629e79a6b2`(12커밋, 재발 방지 3커밋 포함). sync:public 미러 diff 없음, `check:pre-push` 통과. rebase 로 커밋 SHA 가 바뀌었다 — 아래 본문의 옛 SHA(3708132c3b·99a9f67890·6b0ec47fcf·e92a94d984·1202ec87ed)는 각각 938c07fad3·e81b2d053c·d53a0b4eb6·839ee1378c·e311f869bd 다. 재발 방지 3커밋의 전체 게이트 결과는 그 push 의 main CI 로 본다.
- **2026-12-07 Phase 3 push**: `origin/main` 7079cc1794 위로 rebase(충돌 없음, 다른 세션 2커밋 9a43e5c04a·7079cc1794 아래로) → `git push origin HEAD:main`. sync:public 미러 diff 없음. 아래 "Phase 3 결과"의 옛 SHA → 새 SHA: cce35d590c→d7a9d5ceed · dfea2d131a→6fe42cd648 · 6890617f93→93480eece6 · 7875bf0726→f6d54c4c0f · 87964a2da1→0be4183667 · bca0c85ebf→24ab13cd80 · 1b10a8204c→31c30ab00d · c20fe25e51→a6711b7b37 · e19257d17b→8a7333de0c · 5642095841→88686fad27. 직전 push(4acd719289) main CI: PR CI 47665445451·Paid Flow 47665445410·Yeongnyangi Browser Shadow 47665445391 성공, 알려진 red 2개(AI Locale Gate 47665445413·Secret Scan 47665445390)만.
- 2026-12-06 낮, 사용량 한도로 세션을 넘긴다. 끝난 것: Phase 1 의 운영 재조회·재발 방지 3커밋, Phase 7. 하다 만 것: Phase 0 화면 기준선 → 같은 날 저녁 이어받아 끝냄(3708132c3b).
- mock 개발 서버가 127.0.0.1:23417(웹)·23418(API)에서 아직 떠 있을 수 있다(이 작업이 띄운 것, 2026-12-06 Phase 2 끝 확인 시 웹 next dev PID 20088→19900, API --watch PID 17568→28644. 이전 기록 24548·25196 은 낡음). 살아 있으면 그대로 쓰고, 죽었으면 워크트리에서 `MOCK_DEV_PORT=23417 MOCK_DEV_API_PORT=23418 npm run dev` 로 다시 띄운다. 끝나면 이 두 포트의 프로세스만 PID 로 끈다.
- 루트 체크아웃 `D:/Development/code-destiny` 는 272커밋 뒤처져 있고 다른 세션의 미커밋 변경이 있다. 건드리지 않는다.
- 세션 상태 파일: `D:/Development/code-destiny/.claude/state/de6241f3.md`.

## 승인 상태

- 2026-12-05 사용자 "추천안대로 진행해줘": 지시서 §2 결정 1~8 확정(다시 묻지 않는다). 결정 8 = `node scripts/audit-paid-orphans.mjs --db code_destiny` 읽기 전용 **1회**. 결정 7 = 건별 목록을 보이고 확인받기 전에는 환불·재생성·DB 쓰기 없음.
- 2026-12-06 계획 승인 + 지시서 §11 답(아래 "설계" 끝 절). 왼쪽 공간 호칭 "연이의 꽃정원", 영냥이 = 고민별 세부 카테고리 먼저 + 가성비(사실만), 영냥이 호칭은 2026-11-13 결정 유지.
- 2026-12-06 결정 8 실행 완료(운영 읽기 전용 1회). **다시 돌리지 않는다.** 결과는 `docs/operations/PAYMENT_DELIVERY_AUDIT.md` "2026-12-06 재조회" 절.
- 2026-12-06 결정 7 종결. 사용자 원문: "환불은 내가 따로 한것 같고 요청이 없었으므로 그냥 다음부터 이런 문제가 없도록 해주도록해". 미전달 의심 6건은 환불·재생성·DB 쓰기를 하지 않는다. 대신 Phase 1 에 재발 방지를 넣는다(멈춘 유료 주문이 사람 없이 완성 또는 자동 환불로 끝나고, 못 끝나면 운영자가 알림을 받는다). 진단은 `.tmp/service-completion/phase1/prevention.md`. 전달 로직 변경은 RED — mock 테스트로만 검증하고 단독 커밋.
- 2026-12-07 사용자 원문: "추천안대로 진행해줘 마무리 후 운영에 반영된것까지 확인해" (Phase 0 공유 질문 2개의 답 + 운영 배포 1회 승인, 다시 묻지 않는다)
  - 질문 1(연이·네오 질문 상담) = 추천안. 상품은 그대로 두고 설명은 "리포트를 읽은 뒤 그 마스터에게 이어 묻는 상담"으로 고정한다(f8986eb88b 로 반영됨).
  - 질문 2(재발 방지 추가분) = 추천안. 이번 3커밋을 운영에서 관찰한 뒤 결정한다. 이번 작업에서는 추가 구현하지 않는다.
  - 운영 배포 **1회** 승인. 시점은 모든 Phase(6까지)가 끝나고 최종 push 와 main CI 확인이 끝난 뒤다. 그때 오케스트레이터가 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production` 을 dispatch 하고 운영 반영을 확인한다. **Phase 에이전트는 운영 배포를 하지 않는다.** dispatch 직전에 승인 시점(2026-12-07) 뒤 main 에 다른 세션 커밋이 올라왔는지 확인하고, 있으면 범위를 사용자에게 다시 묻는다.
- 승인되지 않은 것: 과금 LLM 실호출, 실결제, 운영 DB 쓰기, 시트 주소화(A2). 운영 승격은 위 2026-12-07 조건의 1회만.

## 작업 규칙과 함정

- 반영은 워크트리에서 `origin/main` 위로 rebase → `npm run check:pre-push` → `git push origin HEAD:main`. PR 없음. rebase 뒤와 정적 셸 수정 뒤에는 `npm run sync:public` 을 다시 돌려 미러를 함께 커밋한다.
- mock 개발 서버(`npm run dev`)는 결제 API 를 전부 402 로 막는다. 결제 후 화면은 Playwright `page.route` 주입으로만 띄운다. 스크래치는 `.tmp/service-completion/`(gitignore).
- 결제 선택창 렌더러 3종·`billing-client.ts`·`useCoinGate.ts`·`lib/payment/portone.ts` 는 동결. 고치지 않는다.
- 스크린샷은 `visual-checker` 에게, 위치 조회는 `code-locator` 에게 보낸다. 워크트리 jest 는 `node scripts/run-mock-tests.mjs jest <패턴>`.
- 다른 세션의 dev 서버·워크트리·문서는 건드리지 않는다. dev 서버 포트는 `MOCK_DEV_PORT`·`MOCK_DEV_API_PORT` 로 겹치지 않게 잡는다.
- main 의 `Secret Scan`(gitleaks, git 이력 전체 검사)은 2026-12-03 d06c2a7523 부터 push 마다 실패한다. 원인은 842a4a663d(i18n 동기화)의 `worker/lib/saju-section/runtime.generated.mjs:14` 로케일 라벨(`sajuQuantum.sq_8978_prop_label`:"Taman Emas")을 `generic-api-key` 로 잡은 오탐이다. 이력 검사라 어떤 push 든 같은 결과가 난다. 공식 게이트는 PR CI(`CI required`)이므로 push 를 막는 사유로 보지 않는다. 고치려면 gitleaks 허용 목록 변경(CI·가드 = RED)이라 이 작업 범위 밖이다. 보고만 한다.
- 2026-12-06 rebase 뒤 `npm run verify:fusion-coverage` 가 통과한다(origin/main abe062a38b 가 CRLF 차이를 무시하도록 고쳤다). 아래 2번의 check:payment 함정은 풀린 것으로 보이지만 `check:payment` 전체는 아직 돌려 보지 않았다.

## 이어받는 순서 (2026-12-06)

1. **Phase 0 마무리 — 끝남(3708132c3b).** 아래는 기록용. 다시 잴 때 함정: `npm run measure:mobile-routes` 에 경로 `/` 를 Git Bash 로 넘기면 `/C:/Program Files/Git/` 로 바뀌어 무효가 된다(PowerShell 이나 `MSYS_NO_PATHCONV=1`), `scripts/measure-touch-targets.mjs` 는 dev 서버에서 `/`·`/ggulggul/`·`/yeongnyangi/` 가 `networkidle` 60초를 못 넘긴다. 스크래치는 전부 `.tmp/service-completion/phase0/`(gitignore)에 있다.
   - `source.md`(1,868줄, 끝남): 통째로 읽지 말고 절 단위로 grep. 맨 위 "계획서와 다른 점" 표와 §4(상품·상태별 엔드포인트·응답 필드·타이머)가 핵심.
   - `screen.md`(542줄): C(5초 표)·A(구매 여정, 부록 포함)는 채워졌다. **D(계정 화면 3상태)·E(수치 기준선)·B(결제 후 42칸)·F 는 제목만 있거나 덜 찼다.** `logs/d-accounts.log`·`logs/e-baseline.log`·`parts/`·`cap/`·`scripts/`·`fixtures/` 에 하다 만 측정과 스크립트가 있으니 먼저 보고 재사용한다. 끊기기 직전 하던 일은 "로그인 상태 계정 화면을 실제 폼 로그인으로 다시 재기"였다.
   - B 는 `page.route` 주입 + `page.clock` 으로 띄운다. 못 띄운 칸은 "화면 미검증"으로 적는다. 스크린샷 판정은 `visual-checker` 에게 보낸다.
   - 두 파일을 합쳐 `docs/ux-audit/2026-12-05-service-completion-phase0.md` 로 커밋하고, 사용자에게 방향·성공 기준·아래 "사용자에게 물을 것"을 한 번에 짧게 공유한 뒤 기다리지 않고 진행한다.
2. **첫 push — 끝남(2026-12-06, `2dabefcf3c..629e79a6b2`).** 아래는 기록용. UI 를 고치기 전에 지금까지의 커밋을 올려 main CI 로 확인한다. `docs/CURRENT_DEV_BASELINE.md` 의 `Last curated` 가 2026-11-23 이라 2026-12-08 부터 `verify:doc-freshness` 가 실패하므로 날짜를 먼저 올린다. 순서: `git fetch origin` → rebase → `npm run sync:public`(미러가 낡았으면 커밋) → `npm run check:pre-push` → `git push origin HEAD:main`. `npm run check:payment` 는 이 워크트리에서 `verify:fusion-coverage` 가 `lib/fusion-council/*.generated.mjs` 의 CRLF 체크아웃 때문에 실패해 뒤 단계가 안 돈다(이 작업의 변경과 무관, 우회 금지) — 재발 방지 3커밋의 전체 게이트는 **main CI 로만 확인된다(미검증)**.
3. ~~Phase 1 나머지(상태 문구 한 벌, 약속 문장 상수화)~~ 끝남(39d100f0ab·c3b761d767·a0ee5411c4, "Phase 1 결과" 절) → ~~Phase 2~~ 끝남("Phase 2 결과" 절) → ~~Phase 3~~ 끝남("Phase 3 결과" 절) → ~~Phase 4~~ 끝남("Phase 4 결과" 절) → ~~Phase 5~~ 끝남("Phase 5 결과" 절) → ~~Phase 6~~ 끝남("Phase 6 결과" 절) → ~~최종 push·배포·§12 보고·배수~~ 끝남(2026-12-07, 배포 run 47773221063 · 최종 보고 `docs/ux-audit/2026-12-07-service-completion-final.md`). 화면 기준선이 끝났으니 이때부터 UI 소스를 고쳐도 된다.

### 사용자에게 물을 것 (Phase 0 공유 때 한 번에)

- "연이·네오 질문 상담 · 생선 등급"(`worker/lib/paid-feature-registry.js:234-238`)은 영냥이와 같은 엔진·가격·등급을 꿀꿀 화자로 판다. 문구만으로는 안 갈린다. 추천: 상품은 그대로 두고 "리포트를 읽은 뒤 그 마스터에게 이어 묻는 상담"으로 설명을 고정한다.
- 재발 방지 추가분을 넣을지: ① 7일 넘은 미완 문서의 종결 정리(자동 환불 범위 확대) ② 카드가 아닌 초융합 미전달의 자동 복원. 추천: 이번 3커밋을 운영에서 본 뒤 결정.
- 영냥이 장 수가 홈·주문(8/14/19/30)과 상세 manifest(6/11/15/24)에서 다르다. 실제 생성 분량을 mock 실행으로 확인해 한쪽으로 맞춘다 — 확인 결과를 보고한다(질문이 아니라 보고).

### Phase 0 소스 재판정이 계획을 고친 점 (아래 "설계"보다 이쪽이 우선)

- 넘겨주기 도착 주소는 `/yeongnyangi/fortune/?flow=question`. 읽는 쪽이 `draft.path` 와 현재 주소의 정확한 일치를 요구한다(`Consultation.tsx:211`). 같은 탭 이동.
- 이미 있는 것: 영냥이 결제 취소 문구(`app/checkout/YeongnyangiCheckout.tsx:114`), 4등급 비교(`QuestionFishPicker.tsx:11-18`)와 6등급 목록, 후기 3건 기준 분기(`app/components/ReviewProof.tsx:78` → 10으로 올리고 `js/public-reviews.mjs:34` 만 맞춘다), 못 쓰는 생선 칩 흐리게(`PointsClient.tsx:2553`).
- 인생의 책 `priceLabel` "10,000원"은 금액으로 그려지지 않는다. 가격 불일치가 아니다.
- 신년 목차는 문장 18개가 다 다르고, 반복되는 것은 라벨 "열두 달 작전표" 13회다.
- "전문가" 872건 중 바꿀 것 612(규칙 기반 추정 — 적용 전 눈으로 확인). 깨지는 단언: verify 4개(5곳), `__tests__` 4곳, `apps/toss/test` 여러 곳. `index.html` 동결 구간 3곳과 겹치는지 먼저 대조한다. 분류 스크립트 `D:/Development/Temp/claude/s/417356265083/scratchpad/classify-expert.mjs`(재부팅으로 사라졌으면 source.md §2 로 다시 만든다).
- 42칸: 예상 소요 시간 문장은 6개 모두 없다. "결제 직후"는 신년만, "자동 재시도 중" 전용 문구는 6개 모두 없다.
- 영냥이 판매 계약(질문 상담, 장 수는 추정): 고등어 10,000원·8장·추가 0 / 연어 15,000·14·1 / 광어 20,000·19·2 / 참치 30,000·30·6 / 모둠 50,000·35·5 / 오마카세 70,000·45·7. `concernGuides` 103개, 분류 10개.
- 대표 이름 갈림: 초융합 5가지, 연애 비책 title·h1 "짝사랑 운세", 인생의 책 h1 "인생 총운", 레지스트리 "전문가 작명소".
- 금지어는 대소문자 무시로 검사("Account", "위험 구역 — Danger Zone"). AuthShell 은 `app/components/auth/AuthShell.tsx`.
- 미확인으로 남은 §4 행: A2, B7, D4 일부, E4·E5, F4~F6. 영냥이 대기 문구의 "메일로 알려 드리고" 발송 경로.

### 끝난 것의 기록

- 운영 재조회·건별 표·운영자 결정: `docs/operations/PAYMENT_DELIVERY_AUDIT.md` "2026-12-06 재조회" 절.
- 재발 방지 진단과 구현 결과: `.tmp/service-completion/phase1/prevention.md`(gitignore). 커밋 99a9f67890(알림 범위)·6b0ec47fcf(감사 정확도)·e92a94d984(휴먼디자인 결제 참조). 배포되면 휴먼디자인 카드 실패 주문이 실제로 카드 취소된다. 알림 메일 수신은 배포 뒤 사람이 확인한다.
- F3: `production-health-watch.yml` 최근 100회 success. F4: `GEMINI_MONTHLY_BUDGET_USD` 운영 설정 여부 미확인 — `.env*` 조회는 권한에서 거부됐다. **다시 시도하지 말고** 사용자 확인 사항으로 둔다.
- Phase 7: `docs/ux-audit/2026-12-06-open-handoff-triage.md`(끝남 39 · 유효 96 · 무효 26).

## 단계

- [x] Phase 0 재현과 기준선 (3708132c3b) — `docs/ux-audit/2026-12-05-service-completion-phase0.md`. 결제 후 42칸 통과 0 · 미달 42 · 화면 미검증 0, 계정 화면 같은 틀 3/12, 구매 동선 5탭 이내 0/6. 사용자 1회 공유는 그 문서 §11 로 한다(기다리지 않음)
- [x] Phase 1 결제 후 전달 신뢰 — 운영 재조회·결정 7 종결·재발 방지 3커밋, 상태 문구 한 벌 39d100f0ab · 약속 문장 c3b761d767 · 사이트맵 서명 a0ee5411c4(2026-12-06). 42칸 재측정 **통과 22 · 미달 20 · 화면 미검증 0**(Phase 0 은 0 · 42 · 0). 아래 "Phase 1 결과" 절
- [x] Phase 2 두 공간의 차별화 — 937703b1b0 brand-facts · 95ba3f3696 `/` · 0da3c56b35 `/ggulggul/` · f43bfc9dee `/yeongnyangi/` · 97573b28dc 등급표(감사 PASS, 단독) · f8986eb88b 연이·네오 설명 · 7de22fcf0a 초점·첫 문장 · b66dbebfe4 캡처 결함 · 7b16b82828 사이트맵. 5초 표 차이 1부분+2아니오 → 3/3 예, 12접점 중 5곳(1·2·3·4·12) 축 일치. "Phase 2 결과" 절과 `docs/ux-audit/2026-12-05-service-completion-phase0.md` §14
- [x] Phase 3 구매 동선 — cce35d590c 출생 입력 · dfea2d131a 로그인 벽 · 6890617f93 연애 비책 STEP 버그 · 7875bf0726 시트 3화면 요약 · 87964a2da1 폼 첫 2화면 · bca0c85ebf 결제 이름(단독, 감사 PASS) · 1b10a8204c "전문가 상담" 제거 · c20fe25e51 사이트맵 · e19257d17b 보관함·히어로 이름(2026-12-07). 입력 보존 1/6 → 6/6, +α 0, 이름 불일치 약 16 → 5. "Phase 3 결과" 절
- [x] Phase 4 상세 표준 — 45f4abc36d 영냥이 장 수 8/14/19/30/35/45 · ea33cbb0f3·38caa603ab B2(단독, 감사 조건부 PASS) · e5b0d4bee5 textCard · 825ec56b2a 꿀꿀 틀 ①~⑨·B3·B4·B7 · 340773afd0 B1 · 170ff1fb4f 영냥이 틀 ①~⑧ · 9d3d62050c·9b23f87e8b B6 · adaa46a08c·2833ffdc0d 초융합 폼 2화면 · bd4c191088·1eed376bf7 시트 3화면 · 사이트맵 7fbcb09a2f·b98ebc955d(2026-12-07). 시트 390 2,113~2,505(3화면 안), 초융합 첫 입력 1,700 → 1,600, 신년 빈 패널 460 → 208. "Phase 4 결과" 절
- [x] Phase 5 일관성과 마감 (5-4 이용권 상점은 RED, 단독 커밋) — "Phase 5 결과" 절, 5-4 = `2301a94a8c`(rebase 전)
- [x] Phase 6 신뢰 요소와 카탈로그 — 4b9abbcc38 후기 10개 기준 · 2b49dd440e 운영진이 고른 상담 · 5ce2c5cc81 가격 범위 · 53cd1095fe 기본 보기 14개 · c24a0f419b 고민 칩 주 분류 · 756581c62c sitemap(rebase 전). 시트 기본 카드 24→14·칩 31→9·스크롤 높이 390 11615→7775, 5초 차이 3/3 유지("Phase 6 결과" 절)
- [x] Phase 7 열린 일 정리 (1202ec87ed)
- [x] 최종 보고(지시서 §12 의 8항목) `docs/ux-audit/2026-12-07-service-completion-final.md` · 운영 반영 확인(배포 run 47773221063, `0b1cd42a45`, 8항목 반영됨) · 워크트리 배수 · 스크래치 삭제 · 이 문서 `status: done` (2026-12-07)

## Phase 1 결과 (2026-12-06, 상태 문구 한 벌 · 약속 문장)

- 커밋: 39d100f0ab(상태 문구), c3b761d767(약속 문장), a0ee5411c4(사이트맵 서명). 결제 동결 파일·구간, 결제 선택창 렌더러, `js/destiny-profile.js`, usePaidResume 실행부 반환값은 그대로(`paid-gate-auditor` 선감사).
- 검증: `check:fast` 통과(node test 0 fail, jest 538 suite 통과), `check:payment` 통과, `verify:payment-freeze`·`payment-choice-parity`·`payment-copy-dictionary`·`payment-legal-copy`·`paid-llm-delivery` 통과.
- 화면 재측정(Phase 0 스크립트 재사용, mock dev 서버 + page.route/page.clock, 390×844, 판정은 DOM + `visual-checker`). 원자료 `.tmp/service-completion/phase1/remeasure/result.md`(§재측정 2·3 포함, gitignore).

| 상품 | ① | ② | ③ | ④ | ⑤ | ⑥ | ⑦ | 통과 |
|---|---|---|---|---|---|---|---|---|
| 신년운세 | 통과 | 통과 | 통과(1/3 회 스크롤 경합) | 미달 Q1·Q2 (A) | 미달 Q1·Q2 (A) | 미달 Q1·Q3 (B) | 미달 Q2 (C) | 3/7 |
| 초융합 | 통과 | 미달 Q1·Q2(5분) (A·D) | 통과 | 미달 Q1·Q2 (A·D) | 미달 Q1·Q2 (A) | 미달 Q1·Q3 (B) | 미달 Q2 (C) | 2/7 |
| 연애 비책 | 통과 | 통과 | 통과 | 미달 Q1·Q2 (A) | 미달 Q1·Q2 (A·E) | 미달 Q1·Q3 (B) | 통과 | 4/7 |
| 인생의 책 | 통과 | 통과 | 미달 Q1·Q3 (F) | 통과 | 미달 Q1·Q2 (A·E) | 미달 Q1·Q3 (B) | 통과 | 4/7 |
| 마스터 인연의 서 | 통과 | 통과 | 미달 Q1·Q2·Q3 (F) | 통과 | 통과 | 미달 Q1·Q3 (B) | 통과 | 5/7 |
| 영냥이 사주 고등어 | 통과 | 통과 | 미달 Q1·Q2·Q3 (F) | 통과 | 통과 | 미달 Q3 (B) | 미달 Q2 (G) | 4/7 |

남은 미달의 원인(고치지 않은 이유):
- **A 동결·결제 재개 계약**: 공용 복귀 카드 "결제가 완료되었습니다 … 지금 열기"(`js/destiny-profile.js:5164-5178`)가 실패·환불에도 뜬다(8칸). 실행부가 false 를 돌려주면 카드, true 면 티켓 정리·영수증 소비라 반환값 변경은 결제 재개 계약 변경(RED). `destiny-profile.js` 는 한 글자만 고쳐도 동결 파일 `billing-client.ts:474` 캐시 핀 재기록 + `verify-payment-freeze --update` 가 연쇄된다. 후속 RED 후보: 서버가 환불 확정(`refunded===true`)을 돌려줄 때만 true 반환.
- **B 동결·범위 밖**: PG 리다이렉트 취소·실패 alert 의 "(PAYMENT_CANCELLED)" 코드 노출(같은 파일 4985-4988, 위 핀 연쇄), 인페이지 취소 시트는 동결 렌더러. 비취소 실패의 코드 노출은 `__tests__/ui/direct-payment-resume.behavior.test.js:407-421` 가 "문의 단서"로 고정한다 — 고칠 때 취소 분기에만.
- **C** `/records/` 목록에서 두 줄 행의 "다시 보기"가 하단 내비에 가린다. 행 제목을 결과 링크로 바꿔 Q3 는 풀렸지만 제목이 눌린다는 표시가 약하다(visual-checker 불확실). 진행 카드 변형은 통과.
- **D** 초융합 5분·자동 재시도 화면 제목이 "상담이 중간에 멈췄어요"이고 자동 재시도 중 문장이 없다(`FusionFortuneClient.tsx` 실패 블록, 12로케일 사전). "사유 코드 X" 줄은 문의용으로 의도된 표시라 유지.
- **E** 연애 비책 환불 문구 "차감된 내역이 있다면 자동으로 복구됩니다"·인생의 책 "잉크가 번졌습니다…"가 환불 예정이라고 말하지 않는다(결제 표시 문구 — 다음 결제 문구 작업에서 감사와 함께).
- **F** 재방문(③): 인생의 책은 진행 중인 책을 찾는 호출이 없고, 인연의 서 랜딩은 "이어서 집필"/"상담 시작"이 경쟁, 영냥이 결제 확인 주소는 질문 폼만 — 새 조회·라우팅이 필요해 범위 밖.
- **G** 영냥이 보관함(`Library.tsx`) 고객센터 토글이 행과 같은 무게(이번에 손대지 않음 — Phase 5 계정 화면 3상태와 함께).

함정·실패한 시도(다시 하지 말 것):
- 처음엔 대기 패널 끝에 보관함 링크를 붙였더니 패널이 길어져 신년 ④ 의 재시도 안내(→ 안내를 패널 위로 옮겨 해결), 그다음 링크 자체(→ 링크를 떠남 안내 위로 올려 해결)가 화면 아래 약 180px 를 덮는 동결 카드 밑에 깔렸다. 동결 카드가 뜨는 화면에서는 중요한 줄을 y≈650 위에 둔다.
- 결제 복귀 자동 스크롤이 초융합의 숨어 있던 원문 오류("signal is aborted without reason")를 첫 화면으로 끌어올렸다 → 상한 중단은 일반 실패 문장으로 바꿨다.
- 복귀 스크롤을 넣으면 실행부를 vm 으로 떼어 도는 테스트(`locale-request-boundaries`, `fusion-wake-recovery`)에 스텁을 더해야 한다. `app/**`·`components/**` 를 고칠 때마다 `npm run sitemap:generate` 로 서명을 다시 맞춰야 `check:fast` 가 통과한다.
- Bash 도구는 `\\` 를 한 겹 줄인다 — 이스케이프가 든 치환은 Write 로 스크립트 파일을 만들어 돌린다.
- 영냥이 약속 문장: 지시는 "대표 6개 같은 문장"이었으나 감사 판정(영냥이 안내는 원래 "진행 상태 확인 → 문의 → 환불 정책")에 따라 영냥이는 기존 영냥이 문장을 상수로 썼다(`lib/records/delivery-promise.ts`). 꿀꿀 5개는 같은 문장.
- 범위 밖 결함(보고만): 서버 `report-failure` 가 `code`/`message` 대신 `reasonCode`/`reasonMessage` 를 읽어 PG 코드가 `client_failure` 로 기록된다(`worker/routes/payments.js:2934-2936`). paid-flow-gates 트리거에 `app/checkout/**` 없음, change-risk 가 `js/destiny-profile.js` 를 medium 으로 분류. 신년 ③ 재방문 스크롤 1/3 회 실패, 하이드레이션 불일치 1회(재현 안 됨).

## Phase 2 결과 (2026-12-06, 두 공간의 차별화)

- 커밋(워크트리, push 전 SHA — rebase 하면 바뀐다):
  - 937703b1b0 brand-facts `spaces`(version 5)
  - 95ba3f3696 `/` 카드·안내·신뢰 줄
  - 0da3c56b35 `/ggulggul/` 히어로 전폭 CTA·영냥이 3차 링크·검색 고민 문장 넘겨주기
  - f43bfc9dee `/yeongnyangi/` 고민 분야 칩 펼침·NightHero·헤더/진입 장면 "영냥이"·다리 "연이의 꽃정원"
  - 97573b28dc 등급표(`app/yeongnyangi/_lib/fish-value-rows.ts` 한 벌, paid-gate-auditor PASS 뒤 단독)
  - f8986eb88b 연이·네오 상담 설명 "리포트를 읽은 뒤 연이·네오에게 이어 묻는 상담"(12로케일, 결제 사유 불변)
  - 7de22fcf0a 신년 "이 리포트가 가장 먼저 답할 초점"·초융합/오마카세 첫 문장
  - b66dbebfe4 visual-checker 결함 수정
  - 7b16b82828 사이트맵 서명
- 표·판정: `docs/ux-audit/2026-12-05-service-completion-phase0.md` §14.
  - 5초 표: `/` 예/부분 → 예/예, `/ggulggul/`·`/yeongnyangi/` 예/아니오 → 예/예.
  - 12접점은 1·2·3·4·12 를 축에 맞췄다. 5~11 은 이후 Phase 몫이다.
  - 말버릇: 다른 화자의 '~냥'은 0건이다. 영냥이 카메오 약 20줄(출석 카드·연화당 명상·만세력·사주 영냥이 판·커리어 스토리)과 영냥이 범위 안의 '당신'·'편지' 3건은 보고만 했다.
  - SEO: title·description·H1·canonical·hreflang·robots 불변, sitemap 갱신.
- 검증:
  - node --test 관련 스위트 전부 통과(영냥이 33, 등급표·가이드 27, 문구·카탈로그 132, 홈 75+11).
  - verify:payment-copy-dictionary PASS, verify:payment-legal-copy PASS.
  - paid-gate-auditor(verify:payment-freeze·payment-choice-parity·paid-service-offer·paid-gate-price-coverage·krw-copy-canonical·i18n-price-drift PASS).
  - build-home-funnel --check current, verify-i18n-public-parity --all OK, verify:sitemap-drift OK.
  - check:fast(--base=d3fa3fc5a2, critical 자동 승격, 34단계) 통과 — typecheck 통과, node test 6,501건 실패 0, jest 538 suite 통과.
  - verify-home-entry-locale: 12로케일 PASS, 일본어 딥링크 PASS. 원본 스크립트는 mock API 에 없는 `/api/popular-services`·`/api/reviews` 때문에 networkidle 에서 멈춘다. 그래서 그 두 경로만 응답하는 스크래치 사본으로 돌렸고, 딥링크는 load 대기로 확인했다.
- **push 보류(2026-12-06)**: origin/main 은 d3fa3fc5a2 그대로(뒤처짐 0). 지난 push d3fa3fc5a2 의 CI 는 다음과 같다.
  - PR CI·Paid Flow Gates·Main drift watchdog 는 success 다.
  - 기존 red 2개(Secret Scan·AI Locale Gate)는 그대로다.
  - **새 red: Yeongnyangi Browser Shadow**(run 47655993077). 이전 push 들은 모두 success 였다.
    - 원인: Phase 1 39d100f0ab 가 `Result.tsx` 에서 REFUNDED·DELIVERY_REFUND_PENDING 일 때 "N / M개 챕터 저장됨" 줄을 숨겼다.
    - 그런데 `scripts/lib/yeongnyangi-mobile-payment.mjs:555` 의 `chromium-delivery-refund-pending` 시나리오는 여전히 `1 / 5개 챕터 저장됨` 을 기다린다.
    - 지시("새 red 가 보이면 멈추고 보고한다")에 따라 Phase 2 커밋을 push 하지 않았다.
  - **끝남(d3a18e5f06, 2026-12-07)**: 시나리오가 아니라 화면을 좁혔다. 환불 대기에서 "N / M개 챕터 저장됨" 줄은 질문 상담에서만 숨기고, 챕터 상담에서는 저장분이 고객 것임을 알리는 줄이라 다시 보인다. 로컬 환불 시나리오 4건(chromium·webkit) PASS, chromium 매트릭스 71건 PASS. webkit 전체는 main CI 로 본다(dev HMR 잡음으로 로컬 webkit 매트릭스는 멈춤).
  - (옛 계획, 기록용) 시나리오 기대를 Phase 1 의도(환불 대기 중에는 저장 진행률을 보이지 않는다)에 맞춰 고친다. 고친 뒤 `node scripts/verify-yeongnyangi-browser.mjs`(mock) 로 확인하고, fetch → rebase → sync:public → check:pre-push → `git push origin HEAD:main` 순서로 올린다.
- 캡처: `.tmp/service-completion/phase2/cap/{before,after,after2}/`(360·390·430·1280, clean·full·firstvisit). 판정은 visual-checker 2회(1차 결함 7건 → 범위 안 5건 수정 → 재판정 5/5 고쳐짐, 새 결함 없음).
- 남은 것·다음 Phase 로 넘기는 것:
  - 영냥이 고민 분야 칩은 모바일 첫 뷰포트 밖이다(히어로가 뷰포트를 채운다). CTA "내 고민 분야 고르기"가 바로 칩으로 간다. 히어로 축소는 큰 화면 개편이라 하지 않았다.
  - 영냥이 상세 manifest 25개가 옛 장 수 6/11/15/24/28/36 기준 목차를 담고 있다(오마카세 notice "36장"). 판매 계약 8/14/19/30/35/45 로 맞추려면 목차와 렌더 패널을 다시 써야 한다. **Phase 4 상세 표준에서 한다.**
  - `/` 360 에서는 두 카드가 세로로 쌓여 영냥이 카드가 첫 화면 밖에 있다(전후 같음).
  - `/ggulggul/` 360 에서는 히어로 CTA(330×52)와 "연이에게 인사하기" 그림 버튼(136×136)의 면적 차가 7% 다. 시각 판정은 CTA 하나로 분명하다.
  - 꽃정원 3차 링크 알약이 2차 알약과 무게가 비슷하다는 의문이 있다(visual-checker).
  - 범위 밖(보고만):
    - `__tests__/ui/home-service-separation.test.cjs` "service home owns discovery…"가 `.yh-featured-grid > article` 4개를 기대하지만 12개가 나와 이전부터 실패한다.
    - dev 경고 2건이 이전부터 있다: HomeDisclosure 로 넘기는 guide 요소에 key 가 없고, YeongnyangiExampleToon 에 key 를 spread 한다.
    - mock API 에 `/api/popular-services` 가 없어 `/` 가 networkidle 에 닿지 않는다. 그래서 `verify-home-entry-locale` 은 그 경로만 응답하는 스크래치 사본으로 돌렸다.
    - `Product.chapterCount`(5/8/11/15/9/12, 상담 종류를 골라 시작할 때)가 `/yeongnyangi/1000-won-fortune/`·`/channel/`·체크아웃에 그대로 보인다(표시 정책은 기존).
    - Playwright 정식 chromium-1228 이 설치돼 있지 않다(headless shell 만 있음). headed 캡처를 하지 못해 headless 로 찍었다.
- 함정:
  - `Product.chapterCount`·`CONSULTATION_CHAPTERS`(6/11/15/24/28/36)는 판매 계약 장 수가 아니다. 표시는 `EXPANDED_CHAPTERS` 만 쓴다.
  - check:fast 는 기본 베이스가 HEAD 라 커밋 뒤에는 "변경 없음"으로 끝난다. `npm run check:fast -- --base=<시작 SHA>` 로 돌린다.
  - JSX 글자에 NBSP 문자를 직접 넣지 말고 `&nbsp;` 을 쓴다.
  - Page 에서 클라이언트 컴포넌트 prop 으로 넘기는 서버 요소에는 key 를 준다(dev 경고).

## Phase 3 결과 (2026-12-07, 구매 동선)

- 커밋(워크트리, push 전 SHA — rebase 하면 바뀐다. 모두 `4acd719289` 위)
  - cce35d590c 출생 입력: 인라인 날짜·시간 오류, "예: 14:30" placeholder, 신년 "태어난 시간 모름"(화면 표시만, 요청은 birthTime "" 그대로 — 엔진 계약 불변)
  - dfea2d131a 로그인 벽: `app/_lib/login-wall-draft.ts`(feature-session-draft 위, 60분·같은 탭·같은 경로). 꿀꿀 5개(신년·인생의 책·연애 비책·초융합·인연의 서)가 비로그인 제출 때 입력을 맡기고 `/login/?next=&returnTo=` 로 자동 이동, 돌아오면 되살리고 제출 자리로 스크롤. `billing-client.ts` 불변
  - 6890617f93 연애 비책 STEP 3 "다음"이 STEP 4 전에 제출되던 버튼 재사용 버그(두 버튼에 key)
  - 7875bf0726 상세 시트 3화면 요약(`renderFeatureDetailPanels(…, {summary:true})` 는 시트에서만. 가치→가격→받는 것 ≤5→예시 1→전달 약속→접힌 "목차·구성·자주 묻는 질문 더 보기"→공유). `/features/`·React 페이지 출력은 바이트 동일(legacy fixture). 약속 문장은 `js/core/delivery-promise.mjs` 로 옮기고 `lib/records/delivery-promise.ts` 는 재수출
  - 87964a2da1 서비스 페이지 폼을 첫 2화면 안으로(후기·상품 고지를 폼 아래로, 인연의 서 가치 설명을 결제 버튼 직전으로). 내용 삭제 없음
  - bca0c85ebf 결제창 제목·영수증 이름 한 벌(단독, paid-gate-auditor PASS): reason/ORDER_NAME 인생의 책·신년운세·연애 비책·초융합 심층 리딩. 옛 주문은 저장된 productName 스냅샷 그대로
  - 1b10a8204c 이름에서 "전문가 상담" 제거(37파일 86곳: 홈 타일·서비스 페이지 JSON-LD·빵부스러기·소개 라벨·버튼·푸터·가디언 CTA·crafted manifest·ko 사전·워커 안내문, sync:public 미러 포함). 제목·H1 불변
  - c20fe25e51 사이트맵 서명
  - e19257d17b 보관함·배송 알림 "신년운세 상담"→"신년운세", 연애 비책 히어로·푸터 "연애 비책 AI(상담)"→"연애 비책"
- 여정 재측정(390, mock, 비로그인 시작 → 결제 선택창 직전. 탭 = 이동/입력/합계, 연애 비책·인연의 서는 로그인 왕복 2/2 포함)

  | 상품 | Phase 0 탭 | 지금 탭 | Phase 0 누적 스크롤 | 지금 | 로그인 왕복 뒤 입력 보존 | 서비스 페이지 첫 입력 y(Phase 0 → 지금) |
  |---|---|---|---|---|---|---|
  | 신년운세 | 8/6/14 +α | 7/4/11 | 2,367 | 1,993 | 0/5 → 5/5 | 1,852 → 1,275 |
  | 초융합 | 9/8/17 | 8/5/13 | 10,431 | 9,654 | 0/4 → 4/4 | 1,700 → 1,700(2화면 1,688 보다 12px 넘음) |
  | 연애 비책 | 14/10/24 +α | 11/6/17 | 1,801 이상 | 1,823 | 0/5 → 5/5(STEP 복원) | 2,022 → 1,354 |
  | 인생의 책 | 11/8/19 +α | 10/5/15 | 2,112 | 1,959 | 0/4 → 4/4 | 2,059 → 1,334 |
  | 마스터 인연의 서 | 14/8/22 +α | 10/5/15 | 3,751 이상 | 2,781 | 0/4 → 4/4 | 입력 오버레이 1,764 → 673 |
  | 영냥이 사주 고등어 | 9/7/16 | 재측정 안 함(이번 변경 없음) | 1,554 | — | 보존(Phase 0) | 1,031 |

  - "+α"(로그인 진입점 0개라 사람이 주소를 쳐야 했던 몫)는 5개 모두 사라졌다. 입력 보존 1/6 → 6/6. §10 합격선 "5탭 이내"는 여전히 0/6(입력 탭이 4~6 남는다).
  - 시트 높이 7,420~8,586 → 2,293~2,605(인연의 서 4,268 →, 인생의 책만 3.09화면).
  - 폭별(360·430·1280): 가로 넘침 0. 연애 비책 첫 입력 360 2,055→1,363 · 430 2,044→1,377 · 1280 1,802→1,258. 인연의 서 출생 첫 필수 칸 360 1,928→673 · 430(전 미측정)→650.
- 이름 대조표(시트·페이지·버튼·TOP5·보관함·결제창 제목·영수증): 불일치 약 16 → 5.
  - 남은 것: 초융합 시트·보관함 "초융합 운세"(SEO 개체 주 키워드라 상품 결정 필요), 인연의 서 결제창 제목 잘림, 연애 비책 H1 "짝사랑 운세…"·인생의 책 H1 "인생 총운"(검색 의도 H1, 제목·H1 불변 규칙으로 유지).
- "전문가" 적용: 원본 97곳(결제 reason·주문명 11 + 이름 86). sync:public 미러까지 센 diff 로는 170곳. 대표 상품 파일에 남은 것과 이유:
  - 오류 문구 "전문가 상담문을 생성…"(신년·연애 비책 클라이언트·워커 4곳): 이름·라벨·버튼·제목·H1·결제 사유가 아니다
  - 초융합 "여섯 전문가" 콘셉트 문구 10곳: 상품 콘셉트라 상품 결정 필요
  - SEO keywords 2곳, LLM 프롬프트 2곳: 고객 화면 아님
  - 신년 공유 카드 그림 글자 1곳: `drawShareCard` 가 `__tests__/fixtures/result-presentation-preservation.json` 에 해시로 묶여 되돌림
  - 인생 총운·토스·다른 로케일·다른 상품(베다·숙요·자미두수 등 reason 10곳): 범위 밖
- 검증: check:fast critical(base 4acd719289) 통과 — test:node 6,502/0, jest 9,662 통과·1 건너뜀, 결제 verify 일체. verify:payment-freeze·choice-parity·copy-dictionary·legal-copy PASS, verify:all-fortunes-journey OK 9 viewports, verify:mobile-journeys 통과. 관련 jest(guardian-fortune-llm 10/10, ggul-delivery-notifications 13/13). 시트 행동 테스트 45/45.
- 화면 판정(visual-checker): 조건부 통과. 5개 상품 × 360·390·430·1280 시트·서비스 상단 모두 깨짐·잘림·넘침·로딩 실패 0, "전문가 상담" 노출 0, 대비 AA 이상. 조건: 인연의 서 출생 오버레이 스크롤 0 에서 하단 고정 바("PREMIUM CONSULTATION 30,000원 / 결과 보기")가 성별 버튼 아래 절반을, 430 에서 소리 버튼이 "남성" 모서리를 가린다(고정 요소 위치는 전과 같고, 폼이 올라와 그 띠에 들어감). "결과 전달 약속"·"더 보기"는 390 시트 3화면 캡처로 앞서 판정.
- 캡처: 전 `.tmp/service-completion/phase0/cap/<상품>/`, 후 `.tmp/service-completion/phase3/j/cap/<상품>/`(390 `390-p3b-*`, 360·430·1280 `<폭>-p3w-*`, 연애 비책·인연의 서 `<폭>-w-*`), 시트 3화면 `.tmp/service-completion/phase3/j/sheet/`.
- A2 시트 주소화(구현 안 함, 선택지만):
  1. **(추천) 지금 그대로.** 공유·광고 착지는 서비스 페이지 URL(정본·색인 대상). 시트는 `/ggulggul/` 위 임시 창이고 뒤로가기 닫기는 이미 `js/mobile-backstack-navigation.js`(tilePvwOverlay pushState)가 맡는다. 라우팅·색인 변화 없음.
  2. `/ggulggul/?detail=<id>` 로 시트를 여는 딥링크. 워커가 `/` 의 기능 키를 `/ggulggul/` 로 302 하는 규칙·canonical·noindex·sitemap 을 함께 정해야 하는 RED(라우팅·공유).
  3. `#detail-<id>` 해시. 서버 영향은 없지만 LegacyHomeEntry 의 옛 해시 딥링크 처리와 겹치고, 공유 미리보기는 `/ggulggul/` 것이 나온다.
- 남은 것·미검증
  - 초융합 첫 입력 y 1,700(2화면 선 12px 초과) — 히어로 높이 조정은 Phase 4 상세 표준에서.
  - 영냥이 여정은 재측정하지 않았다(이번 변경 없음).
  - 결제창 제목은 walk 고정값(j1-lib.mjs 의 옛 orderName 주입)이라 화면에는 옛 이름이 찍혔다. 실제 제목은 서버 registry reason 으로 확인(`신년운세`·`인생의 책`·`연애 비책`·`마스터 인연의 서`).
  - 430 신년·초융합 첫 실행은 dev 서버 "Unexpected end of JSON input"(Phase 0 #8 과 같은 dev 잡음)으로 빈 화면 → 재실행해 정상.
- 범위 밖 결함(보고만): 인연의 서 출생 오버레이·서비스 화면 하단 고정 바가 입력·"리딩 선택하기" 버튼을 덮음 · `app/points/history/order-view-model.ts:60` "초융합 운세 상담권" · `change-risk.mjs:162` 초융합 가격 옛 값 · 비-ko reason 캐시 미스 · 토스 "전문가" 이름 · `verify-seo-entity-registry.mjs:150-151` 낡은 단언 · 신년 PDF 대체 제목 "신년운세 상담"(`new-year-pdf-chapters.ts:19`).
- 함정(이번에 밟은 것)
  - app/** 를 고칠 때마다 check:fast 가 sitemap-drift 로 막힌다. 마지막 app 편집 뒤 `npm run sitemap:generate` → check:fast.
  - NewYearAiClient 의 이름 있는 함수(`drawShareCard` 등)는 해시 고정. 문구를 바꾸려면 새 함수를 만들거나 고정 해시 갱신을 별도 결정으로.
  - 이름 일괄 치환은 "X 전문가 상담으로" 같은 문장을 깨뜨린다(`saju-new-year.js` 안내문 수동 교정).

## Phase 4 결과 (2026-12-07, 상세 표준)

- 커밋(워크트리, 모두 `6e805878c1` 위. rebase 하면 SHA 가 바뀐다)
  - 45f4abc36d 영냥이 질문 상담 장 수를 판매 계약에 맞춤: 고등어 6→8 · 연어 11→14 · 광어 15→19 · 참치 24→30 · 모둠 28→35 · 오마카세 36→45. 워커 `lifeConsultationManifest`(core 7 → +연어 6 → +광어 5 → +참치 11, 마무리 장, 융합 장)를 실제로 돌려 센 값이라 "총 N장" 대체는 쓰지 않았다
  - ea33cbb0f3 · 38caa603ab B2 내부 문구 → 고객 문장(결제 문구라 각각 단독, paid-gate-auditor 조건부 PASS 뒤 교정 문장 적용). manifest·시트 singleDesc·`/consultations/`·시빌라 trustNotes·ko 사전
  - e5b0d4bee5 `textCard` 패널: 옛 글자가 박힌 그림 패널을 글 카드로 그림(렌더러 1ffce8b0ba 삭제로 그림 재생성 불가)
  - 0c834d31ef crafted manifest 공개본 동기화 · 테스트
  - 825ec56b2a 꿀꿀 틀 ①~⑨: 시트 요약 = 표지 → 가격 → ③ 받는 것 + "목차 N장 · 재열람·PDF" 한 줄 → ④ 예시 1 → ⑤ 근거 → ⑥ 결제부터 결과까지 약속 → ⑧ 고지 한 묶음 → 더 보기. 편집형 상세(서비스 페이지 펼침)도 같은 순서(마스터 소개는 ⑤ 근거 자리). B4 같은 묶음 8장 이상은 첫 장 + "N개 장 펼쳐 보기". B3·B7 신뢰 문장 `lib/brand/founder.ts` `detailTrust`("풀이 방식은 10년 경력 명리학자 박병하가 설계했고, 글은 AI가 내 정보로 계산한 결과를 바탕으로 써요.") 하나와 AI 생성 고지를 한 자리에. legacy 렌더 fixture 재기록(입력 불변 행의 출력 변화 0)
  - 340773afd0 B1 시트 대체 제목 "기능 상세" → "상담 안내"(상품명이 있으면 상품명)
  - 170ff1fb4f 영냥이 틀 ①~⑧(`ProductGuide.tsx`·`LocalizedProductGuide.tsx`, 기존 FishValueTable 재사용, 틀 가드 테스트)
  - 1e760cf1db B6 빈 결과 자리 compact(+ 초융합 히어로 min-height — 효과 없음, 2833ffdc0d 에서 되돌림) · 9d3d62050c 휴대폰 빈 채팅 패널 460px 해제(`data-idle`) · 9b23f87e8b 빈 자리 문장 keep-all
  - adaa46a08c · 2833ffdc0d 초융합 첫 입력 2화면 안(휴대폰 간격 조정 + 접힌 "다섯 마스터의 상담 분야"를 폼 아래로)
  - bd4c191088 · 1eed376bf7 시트 3화면: 신뢰 문장만 펼치고 AI 생성·예시 고지·유의할 점은 "AI 생성 안내와 유의할 점 펼쳐 보기"로 접음, 유료 시트 공유 칸은 "더 보기" 안으로, 결제 안내가 없는 시트 끝의 빈 가격 칸(선 + 49px) 숨김, 접힘 줄을 "더 보기"와 같은 모양으로
  - ae76a93d63 테스트를 새 순서(마스터 소개 = 근거 자리, 열두 달 묶음 접힘)에 맞춤 · 7fbcb09a2f · b98ebc955d 사이트맵 서명
- 대표 6개 틀 대조(390, mock, 시트 요약 / 영냥이는 서비스 페이지)

  | 상품 | ① 누구의 어떤 고민 | ② 가격 | ③ 받는 것 + 분량 줄 | ④ 예시 | ⑤ 근거 | ⑥ 결제→결과 | ⑦ 후기 | ⑧ 고지 한 묶음 | ⑨ CTA |
  |---|---|---|---|---|---|---|---|---|---|
  | 신년운세 | 표지 | 하단 고정 바 | 5개 + "목차 18장 · 상담 기록과 PDF" | 1 | 있음 | 있음 | 데이터 없음 → 생략 | 1(신뢰 1·AI 펼침 1/2) | 고정 바 |
  | 초융합 | 표지 | 하단 고정 바 | 4개 + 재열람·PDF(장 수 원천 없음) | 1 | 있음 | 있음 | 생략 | 1 | 고정 바 |
  | 연애 비책 | 표지 | 하단 고정 바 | 5개 + "목차 30장" | 1 | 있음 | 있음 | 생략 | 1 | 고정 바 |
  | 인생의 책 | 표지 | 하단 고정 바 + 결제 안내 칸 | 5개 + "목차 17장" | 1 | 있음 | 있음 | 생략 | 1 | 고정 바 |
  | 마스터 인연의 서 | 표지 | 가격 칸 | 4개 + "목차 20장" | 1 | 있음 | 있음 | 생략 | 1 | 고정 바 |

  - 영냥이 사주 고등어(이렇게 답한다): ① 질문 예시 → ② 답 예시(결론→근거→할 일) → ③ 등급표·가격 → ④ 이어 묻기 → ⑤ 결제부터 결과 → ⑥ 후기 → ⑦ 고지 → ⑧ 시작. 질문 상담 8장 글 카드. 첫 CTA y(390) 1,523 → 1,085(타로 1,492 → 1,008, en 2,866 → 1,121). 가상 예시 고지는 ② 옆에 둔다(⑦에 몰지 않음).
- 전후 실측(mock dev 23417, 시트는 `#tilePvwScroll` scrollHeight, 3화면 = 2,532)
  - 시트 390: Phase 3 2,293~2,605 → 틀 적용 직후 2,645~3,024(초과) → 최종 신년 2,113 · 인생의 책 2,505 · 인연의 서 2,314 · 연애 비책 2,217 · 초융합 2,245(뒤 둘은 빈 가격 칸 숨김 전 값, 상한). 360 2,174~2,521 · 430 2,186~2,430 · 1280 1,834~2,057(빈 가격 칸 숨김 전). 가로 넘침 0, 대비 실패 0, 빈 제목 0, 고지 묶음 1/1, 신뢰 문장 1/1
  - 초융합 첫 입력 위/아래 끝: 360 1,719 → 1,620/1,670 · 390 1,700 → 1,600/1,650 · 430 1,700 → 1,598/1,648 · 1280 1,703 → 1,637(2화면 1,688 / 1280 은 1,800)
  - 신년 빈 결과 자리(휴대폰): 패널 460 → 208px, 문서 높이 390 11,492 → 11,006. 1280 은 폼 옆 패널이라 560 유지
  - 신년 상세 펼침: "열두 달 작전표 12개 장 펼쳐 보기" 한 줄, 고지 1, "전문가 상담" 0
- 무작위 10개(seed 20261207): nakshatra-muhurta · animal-totem · fortune-tea-house · karma-destiny-ai · ziwei-ai · dream · tarot-numerology · manse · ziwei-flower · daily-fortune. 깨짐·넘침·빈 제목·대비 실패 0. 시트로 열리는 3개(animal-totem · fortune-tea-house · karma-destiny-ai) 390 높이 2,509 · 2,651 · 2,495 → 1,843 · 2,170 · 2,014. 주의만: animal-totem 처럼 사주가 아닌 상품에도 "명리학자… 계산" 신뢰 문장이 붙는다, `uniqueTexts` 는 글자가 같은 고지만 합친다, karma receipt 없음, ziwei-ai 제목 "자미두수 전문가 상담"·첫 AI 고지 약 2,900px
- 검증: check:fast critical(base 6e805878c1 → ae76a93d63) 통과 — test:node 6,503/0, jest 9,663 통과·1 건너뜀. 후속 커밋 check:fast critical(base ae76a93d63 → b98ebc955d)도 통과 — test:node 6,503/0, jest 9,663 통과·1 건너뜀. verify:feature-marketing-schema · verify:payment-freeze · payment-choice-parity · payment-copy-dictionary · payment-legal-copy · verify:hero-contrast · verify:mobile-detail-nonintrusive · verify:public-mirror-fresh 통과. measure:locale-text-fit(dev 23417, 360x800, 12 로케일, Git Bash 는 `MSYS_NO_PATHCONV=1` 필요): `/yeongnyangi/readings/saju/`·`/new-year-ai-consultation/` ko 대비 신규 0, `/fusion-fortune/` ja 신규 2(주문 요약 li "六体系の独立した解釈" 141px 넘침 · 리포트 미리보기 신뢰 문장 영어 노출 19.7px — 이번 diff 가 건드리지 않은 요소, 범위 밖)
- 화면 판정(visual-checker, 17장): 조건부 통과 → 지적 4개(AI 접힘 줄이 눌러 볼 수 있어 보이지 않음, 시트 끝 빈 가격 칸, 초융합 360 입력칸 12px 만 보임, 빈 자리 문장 단어 중간 줄바꿈)를 1eed376bf7 · 2833ffdc0d · 9b23f87e8b 로 고침 → 재판정 통과(7장, 4건 해소, 새 문제 0)
- SEO 변경 점검: 영향 URL `/ggulggul/`(시트, 색인), `/new-year-ai-consultation/` · `/fusion-fortune/` · `/yeongnyangi/readings/*` · `/features/<slug>/`(본문 순서·고지), `/consultations/`(noindex). title·description·H1·canonical·hreflang·robots 불변, 본문 삭제 없음(접힘·순서만, SSR 텍스트 유지), 이미지 alt 일부가 옛 그림 설명(아래 범위 밖). sitemap 서명 7fbcb09a2f · b98ebc955d. 광고 적합성 영향 없음
- 캡처: Phase 3 전 `.tmp/service-completion/phase3/j/sheet/`, 후 `.tmp/service-completion/phase4/cap/{sheet,service,random}/`(최종 재촬영 `after2/`·`after3/` 로그), 영냥이 `.tmp/service-completion/phase4/yn/{before,after3}/`
- 남은 것·미검증
  - 시트 ⑦ 후기는 상품별 실제 후기 데이터가 없어 그리지 않았다(규칙: 있을 때만)
  - 초융합 receipt 에 장 수가 없다(crafted chapters 원천 없음). 연애 비책 receipt "목차 30장" vs 편집본 "6부 28개 섹션" 표기 불일치
  - 휴대폰 mock 에서 시트 CTA 가 "가격 확인 중 / 가격을 확인하지 못했어요"(1280 정상, 로컬 가격 API 로 추정, 미확인)
  - 실기기는 주소창 때문에 화면 높이가 844 보다 작다. 초융합 입력 여유 18~40px
- 범위 밖 결함(보고만): 광어·참치 질문 없는 리포트 경로의 예방 장 1장이 상세·주문 미리보기에서 빠짐 · textCard 패널 alt 가 옛 그림 설명 · `yeongnyangi-ziwei-salmon` 10 "상담 준비 화면" · `compass-deep-report` 10 가격 안내 두 번 · `index.html:38683-38685` "순서로 확인" 문장과 자미 30,000원 하드코딩 · 다른 로케일 singleDesc·시빌라 en/ja/zh 옛 문장 · 예시 라벨 불일치(`js/consultation-sample-guide.mjs:16`) · 시트 닫기 X 가 위쪽 콜아웃 모서리와 겹침 · 1280 예시 블록 39px 어긋남 · 휴대폰 왼쪽 아래 고정 카드 버튼이 신년·초융합 글자를 가림 · 1280 신년 채팅 패널·생년월일 칸 높이 어긋남 · 영냥이 questionGuideHref 가 꿀꿀 홈으로 감, 같은 목적지 CTA 3개 · 신년 결제 버튼 위 금색 안내문 "환불 기준/에 따라" 단어 중간 줄바꿈 · 초융합 ja 주문 요약 li 넘침·영어 신뢰 문장
- 함정(이번에 밟은 것)
  - 초융합 히어로는 `.hero:has(.councilPortrait){min-height:0}` 와 `@media(max-width:600px){.hero{min-height:0}}` 때문에 높이 = 내용이다. `.hero` min-height 를 바꿔도 아무 일도 안 일어난다
  - 신년 빈 자리는 `.nyai-empty` 만 줄여도 바깥 `.nyai-chat` 의 min-height(휴대폰 460·데스크톱 560)가 남는다. `className="nyai-chat nyai-panel"` 문자열은 `new-year-paid-delivery.behavior.test.js` 가 고정 — 상태는 data 속성으로
  - `signature-detail-chapters.test.mjs` 가 편집형 상세 순서(마스터 위치·원칙 위치·18장 접힘)를 고정한다. 순서를 바꾸면 같이 고친다(feature-visual-details 만 돌리면 놓친다)
  - Bash 도구가 `\\` 를 한 겹 벗긴다 — 정규식이 든 패치는 `[0-9]` 처럼 백슬래시 없는 형태로
  - 시트(pvw-visual)는 `#tilePvwPremiumBlock` 을 항상 숨긴다. 그래서 결제 안내가 없는 시트에서 `#tilePvwPriceSec` 은 빈 칸이 된다

## Phase 5 결과 (2026-12-07)

- 커밋(시작 `95066ea09a` 이후, rebase 전 SHA)
  - 이름: `df5c5f535f`·`939fc2c454`·`153ca356ea`(전문가 상담 라벨), `9528ecb403`(푸터·웹툰 남은 2곳), `812e4a23ad`(Code Destiny 로그인)
  - 셸: `b2865aaf77`(FUN FORTUNES), `41b8c18b32`(C4 푸터), `ab9e00a99f`(E4 하단 내비)
  - 계정 틀: `7c9ab7d7db`(/points/ + AccountStateCard), `d0a519c4fc`(/points/history/ 화면 안 로그인 카드), `5f6e3c2bff`(/records/), `d2b85dac39`(영냥이 보관함), `8b92d71a70`(결제 복귀 토스트·오프라인 때 로그인 카드 금지 — 사후 감사 조건), `7b90fa02ad`·`75a1331e4b`(records 오류 때 진행 상태 오류 문장 접기, 기록 0건 오류에 도구 숨김)
  - 톤·문구: `778e670498`(로그인·가입 영냥이 밤 표면, next 가 /yeongnyangi 일 때만), `82f53c1b44`(비밀번호 보기/숨기기 12로케일 키), `0e9d277e1f`(창업자 신뢰 문장 사주 상품만: 상세 35→14, crafted 21→11, manifest 21→13, 기준 = 레지스트리 methods 에 saju)
  - **5-4 상점(RED 단독)** `2301a94a8c`. 그 뒤 GREEN `fee0e89483`(상점 머리 Tertiary 한 줄)
  - polish: `3868c2b26a`·`39d18ffbae`·`3789da5ea4`·`02637c7fe5`(motion-safe)·`3b3415fc6d`(쿠키 배너를 탭바 위로)·`de1cf03c4b`
  - sitemap: `6cdfafe0a6`·`88e35fee72`
- 금지어(고객 노출, 관리자·문서·테스트 제외) 전체 1205 → 535
  - 한국어 화면 노출은 0이다. 남은 것은 en 로케일 값("Account", "Show"/"Hide"), 주석("콘텐츠 가치 단위 카드"), 영어 전용 문구("Speech Danger Zone"), "기능 상세"·"기존 결제 화면"(주석·검색 키)
  - "전문가 상담"은 1102 → 449다. 라벨 자리는 정리했고, 남은 것은 설명문·검색 키·karma 제목·워커 reason·ORDER_NAME·토스·로케일 푸터
- 계정 12화면 같은 틀(visual-checker, 390): 변경 전 0/12(Phase 0 JSON 기준 3/12) → **10/12**(마감 판정 7/12 + records 오류 수정 뒤 재판정 PASS + records 빈·영냥이 로그아웃 확인). 남은 경계 2건 = points 빈·오류에서 교환소 오류 줄이 탭바 밑으로 7px 비침(mock attendance 401 산물, 운영에서는 로그인 사용자에게 401 이 아님). 캡처 `.tmp/service-completion/phase5/cap/{before,after,after-360,after-430,after-1280,after-fix}/`
- 하단 내비 높이
  - 셸 /ggulggul/: 114 → 102px, 손잡이 87×16 → 334×44, 탭 44×5
  - App Router: 손잡이 16 → 44px, 바 92 → 108px. 손잡이를 44로 키운 대가다
- 터치 타깃: 360·390 기준 /points/·history·records·login·ggulggul 실패 0. 기존 영냥이 레이아웃 헤더·푸터 5~6건은 범위 밖이다
- mobile-routes: 가로 넘침 0
- 대비: 카드 본문 14.1~14.9, 행동 6.6~11.3, 상점 칩 5.48, 최저 5.41
- 5-4 paid-gate-auditor
  - 사전: GO-with-conditions(5조건)
  - 사후: GO-with-conditions였고 조건 셋을 반영했다
    - 묶음 제목을 "꿀꿀운세에서 쓰고, 등급에 따라 영냥이 상담까지 쓰는 꿀단지"로 바꿨다. 지시 문구 "어디서나"는 작은 꿀단지에 사실이 아니어서 바꿨다
    - 결제 복귀 토스트
    - ResizeObserver 가드
  - 영냥이 전용 그룹은 만들지 않았다. 판매 0(`SERVICE_PACK_SALE_IDS=[]`)
- 검증
  - `check:payment` exit 0
  - `check:fast --base=95066ea09a` critical exit 0(node 6508, jest 9663)
  - 결제 verify 9종(freeze·choice-parity·copy-dictionary·legal-copy 포함) PASS
  - typecheck 0
- 미달·남은 위험
  - 12화면 목표는 미달이다(경계 4건, 위 참고)
  - 로그인 화면을 앱 안 링크로 열면 로딩 화면이 잠깐 네오 톤으로 보일 수 있다
  - 상점 진입 맞춤은 Chrome 에서만 실측했다(iOS Safari 미검증)
  - 키가 커진 App Router 탭바가 `activation.module.css .entry`(bottom 84px) 등 고정 bottom 값을 더 많이 덮는다
  - 손잡이 셰브런과 막대가 떨어져 보인다(미관)
- 범위 밖(보고만)
  - `verify:mobile-bottom-nav-clearance` 가 변경 전 HEAD 에서도 "대상 0건"으로 실패한다
  - 결제 기록 화면에서 구독이 없으면 "구독 상태 확인 중"이 계속 남는다
  - /points/ 오류 때 OwnedServicePacks 경고가 함께 보인다
  - 상점 "원화 단건 결제로 구매하는 이용권" 줄이 모든 로케일에서 한국어로 고정돼 있다
  - MoonShopSkeleton 이 영냥이 맥락에서도 꿀꿀 히어로를 그린다
  - 영냥이 보관함에 "Yeongnyangi" 영문이 노출된다
  - `lib/records/service-registry.js:50` "사주 전문가 상담"은 사용자 결정을 기다린다
  - `payment-gating.md:9,246-247` 에 폐기된 "한도 소진 시 종료" 서술이 남아 있다
  - PointsClient 의 change-risk `deepRequired=false`
  - impeccable 스킬 업데이트(v3.9.1→v4.13.2)를 묻지 못했다

### 진행 중 기록(Phase 5 중간)

- 시작 SHA `95066ea09a`. 지금까지 커밋
  - `df5c5f535f`·`939fc2c454`·`153ca356ea`: "전문가 상담" 상품명·라벨 정리(소스 536→341, 미러 566→110; 남은 것 = 설명문·검색 키). 남은 라벨 `SiteFooterHub.jsx:116`("운명의 업 전문가 상담"), `lib/brand/service-guide-webtoon.mjs:14`, 결정 대기 `lib/records/service-registry.js:50`("사주 전문가 상담")
  - `b2865aaf77`: FUN FORTUNES 제거(index.html CSS ::before)
  - `41b8c18b32`: C4 푸터 — 기업·개발자(API) 링크를 사업자 정보 뒤로(app/page.js·SiteFooterHub·index.html)
  - `5dc0823341`: E4 하단 내비 — 셸 114→102px(손잡이 줄 44·탭 44·하단 12+safe·테두리 2, 폴백 두 곳 102 동일), App Router 손잡이 16→44px(바 92→108px, 대가로 보고)
- 미커밋: `app/components/account/AccountStateCard.tsx`·`.module.css`(상태 문장 1 + 행동 1 공용 카드, tone garden|moon|night, 대비 주석 포함). 아직 import 없음
- impeccable critique 종합(변경 전): 휴리스틱 21/40. A·B 는 격리 서브에이전트로 돌렸다
  - P1: `/points/` 첫 프레임에 계정 상태 없음(교환소가 먼저, 로그아웃에도 로더 4개, 오류와 "확인 중" 동시)
  - P1: 상점 헤더 채움 버튼 2개, 이용권 범위 모순("어디서나" vs 작은 꿀단지 "영냥이 대상 아님"), 조건 첫 줄이 생선 개수
  - P1: 로그인·가입이 출발지 무시(영냥이에서 와도 네오 보라)
  - P2: 이력·보관함·영냥이 보관함 상태 위치(영냥이 오류가 고객센터 아래, 이력은 후기 배너가 첫 뷰·오류 2번, 빈 보관함에 검색·칩이 먼저)
  - P2: App Router 손잡이 16px
  - detector: TSX 1건(`PointsClient.tsx:4745` animate-bounce), 브라우저 /points/ 42요소(계정 카드 slate-400 2.5:1 라벨 5건 실제), /records/·영냥이 보관함 본문 0
  - 스냅샷 `.impeccable/critique/` 저장은 저장소 산출물이 생겨 건너뜀. impeccable 스킬 UPDATE_AVAILABLE(v3.9.1→v4.13.2) — 서브에이전트라 묻지 못함, 최종 보고에 적는다
- 5-4 paid-gate-auditor 사전 판정 **GO-with-conditions**
  1. 순서는 바꾸지 않는다. `#moonlight-plans` 는 `authReady` 와 `ownedPacks!=="loading"` 뒤 해시가 그대로면 한 번만 다시 스크롤(보유자가 구매 카드를 먼저 보는 위험, `payment-gating.md:248`)
  2. 영냥이 전용 이용권은 판매 0(`SERVICE_PACK_SALE_IDS=[]`) → 그룹을 만들지 않는다. 제목 하나 "꿀꿀운세와 영냥이 어디서나 쓰는 꿀단지"(copy 객체 + en·ja·zh-CN·zh-TW). PointsClient 금지 문자열: "두 사이트 공통", "꿀꿀운세 이용권", "프로필 최대"
  3. 칩은 `reachable` 만 렌더, 비면 `<ul>` 생략. `passFishCoverage` 호출 유지, `copy.passReachNone` 유지, `lg:grid-cols-4` 유지. `단건 결제 기준 이용 가치 <s>{formatWon(comparison.paidValueKRW + …` 줄·`comparison`·`lowerTierBlocked`/`ctaDisabled` 식은 글자 그대로(`pass-light-status.test.mjs:114-124`)
  4. "자세한 조건" 첫 줄 = `openEndedPassLabel(lang)`("기간 제한 없음 · 자동 갱신 없음"). 30일(월정석)·90일(옛 영냥이)·"한도 소진 시 종료"(폐기) 금지
  5. 상담 방법 가이드 공개 URL 없음 → 실제 있는 `/consultation-samples/` 또는 `/ggulggul/#home-consultation-methods` 로 링크
  - 커밋 전: `node --test __tests__/ui/pass-consolidation-shop.test.mjs __tests__/ui/pass-light-status.test.mjs __tests__/ui/pass-fish-coverage.test.mjs __tests__/ui/points-shop-request-budget.static.test.js`, `npm run verify:pass-tier-policy`·`verify:billing-pass-policy`·`verify:checkout-pass-card`·`verify:portone-single-payment`·`verify:overseas-payment-notice`·`verify:payment-freeze`·`check:payment`
- 남은 일(묶음)
  - [x] 계정 3상태(AccountStateCard): /points/(로그아웃 = 히어로 + 카드 하나, 계정 설정 절은 로그인 때만, 탈퇴 유지), /points/history/(401 은 화면 안 로그인 카드, 후기 배너는 아래로), /records/(대비 1.08:1, 빈 상태 "첫 권을 채워 보세요"), 영냥이 보관함(머리 안, 빈 상태 "첫 질문을 남겨 보세요") + 이 파일들의 금지어(ACCOUNT·콘텐츠 가치 단위·가격 산정 전용·Danger Zone·HONEY JAR PASS)
  - [x] 톤: AuthShell 표면(next 가 /yeongnyangi/ → yn 밤, 그 밖 기존 유지 범위는 결과 절에), /points/?context=yeongnyangi → night 카드. 금지어 Show/Hide → copy 키, "Code Destiny 로그인"(FortuneHome·ServiceNavigation), 남은 "전문가 상담" 라벨 2곳
  - [x] 신뢰 문장 founder.detailTrust → 사주·명리 상품만
  - [x] 5-4 상점(단독 커밋, 위 조건)
  - [x] D3 확인만, after 캡처 4폭 + visual-checker 12화면, touch-targets·mobile-routes·대비, impeccable audit·polish, 결제 verify 4종, check:fast, sitemap 서명 커밋, push
- 함정(이번에 밟은 것)
  - `npm run sync:public` 은 index.html 의 OG `?v=build-…` 해시·생성 패널 데이터도 갱신한다(생성물이라 같이 커밋). `public/styles/mobile-bottom-nav.css` 도 미러다
  - `verify:mobile-bottom-nav-clearance` 는 HEAD(변경 전)에서도 "하단 고정 UI 0건"으로 실패한다 — 기존 결함, 범위 밖
  - 캡처: `node .tmp/service-completion/phase5/scripts/p5-accounts.mjs <label> [widths] [only]`(phase0 walklib 재사용, mock dev 23417). Next 개발 배지 "N" 이 "홈" 탭을 가린다
  - index.html 한 파일에 관심사가 섞이면 `git diff -U0` 를 hunk 별로 나눠 `git apply --unidiff-zero` 로 한 묶음씩 커밋(`.tmp/.../split-index.mjs`)

## Phase 6 결과 (2026-12-07, 신뢰 요소와 카탈로그 — 표시만)

- 시작 SHA `ce52522842`. 커밋(rebase 전 SHA)
  - `4b9abbcc38` 결정 2 — 공개 후기 10개 기준 `REVIEW_SUMMARY_MIN_COUNT`(js/review-public-contract.mjs)를 홈 후기(js/public-reviews.mjs)·ReviewProof·/reviews/ 가 같이 쓴다. 0건 사실 안내, 1~9건 본문만, 10건 이상 원래 표시(평균·개수). "작성 보상(월정석) 지급 후기" 라벨 유지
  - `2b49dd440e` 결정 3 — 실제 판매 순위 자리가 3개(`POPULAR_TOP5_MIN_SALES_ROWS`) 미만이면 제목 "운영진이 고른 상담", 순위 숫자·"추천" 꼬리표 없음(ol→ul). 3개 이상이면 원래 TOP5. aria(PopularTop5.tsx·정적 셸 생성기)·verify-popular-top5-contrast(3모드, 1506측정 미달 0) 동기화. 분석용 rank·source 는 유지
  - `5ce2c5cc81` 결정 6 가격 칩 금액 범위 — "가벼운 2,000원 미만 / 보통 2,000~4,000원 / 든든한 4,000~8,000원 / 프리미엄 8,000~20,000원 / 최고가·이용권 20,000원 이상". 경계는 `PRICE_EDGES` 배열 하나를 bucketOfWon 과 같이 읽는다
  - `53cd1095fe` 결정 6 기본 보기 — 검색·필터·지역·정렬이 없을 때 대표 상담(badge "대표" 7 + roles recommended 인 초융합 1) + 인기 무료(roles quick 6) = 14개만, 나머지는 "전체 보기 (88)" 버튼 뒤. 펼치면 앞 카드는 제자리·새 첫 카드로 초점(preventScroll)·세션 저장, 초기화하면 다시 접힘. 삭제 없음(검색·필터·펼친 목록에 88개 전부)
  - `c24a0f419b` 결정 6 D1 — 고민 칩 한 줄이 주 분류(먼저, 늘 보임). 방식·가격은 "방식·가격으로 좁히기" 접힌 패널 안, 고른 수 배지, 저장된 방식·가격 복원 시 펼침. 필터 기능 삭제 없음
  - `756581c62c` sitemap 서명
- 결정 4: 확인만 — app/page.js 160 신뢰 줄(founder.byline) → 162 `<HomeMoonlitEntry />` → 164 PopularTop5. 변경 없음
- 가정(보고용): "대표" = badge "대표" 또는 roles recommended(홈 대표 상담 섹션과 같은 기준이라 badge 가 "최종 판정"인 초융합 포함, Phase 0 N2). "인기 무료" = roles quick(무료 운세는 판매 집계가 없음)
- 현재 운영 데이터(GET 읽기 전용, 2026-12-07) 기준 표시
  - 꿀꿀 홈 후기 2개 → 본문 카드만. 영냥이 홈 후기·결정 지점 후기 7개 → 본문 카드만(전에는 3개 이상이라 평균·개수 표시)
  - /reviews/ 9개 → "후기가 10개 모이면 평균 별점을 함께 보여드릴게요…" 한 줄, 평균·별 분포 없음
  - 인기 상담 sales 2자리 → "운영진이 고른 상담", 순위 숫자 없음(/·/ggulggul/ 4폭)
  - 연애 비책·인생의 책·신년운세 ReviewProof 구매 인증 0건 → 사실 안내(변화 없음)
  - visual-checker: 신뢰 요소 요소 캡처 17장 PASS, /reviews/ 안내 2장 PASS
- E5 재측정(같은 조건 `.tmp/service-completion/phase6/scripts/e6.mjs`, mock dev 23417)

  | 폭 | /ggulggul/ 노드 전→후 | 높이 | 시트 기본 카드 | 보이는 칩 | 시트 스크롤 높이 전→후 |
  |---|---|---|---|---|---|
  | 360 | 4378→4363 | 6748 그대로 | 24→14 | 31→9 | 11494→7654 |
  | 390 | 4378→4363 | 6662 그대로 | 24→14 | 31→9 | 11615→7775 |
  | 430 | 4378→4363 | 6643 그대로 | 24→14 | 31→9 | 11793→7953 |
  | 1280 | 6887→6872 | 6969 그대로 | 24→14 | 31→9 | 4896→3684 |

  - 시트를 연 뒤 문서 노드 390: 4839→4733. 결과 첫 카드 시작 위치 모바일 −60px, 1280 −113px(visual-checker). 전부 펼친 88개 상태는 전후 비슷(5466→5457 노드)
  - visual-checker 시트 16장: 360·390·1280 PASS, 430 조건부 PASS("전체 보기" 버튼 아래쪽이 캡처 프레임 밖이라 c 항목만 판정 불가). 가격 범위 글자 대비 7.7~8.0:1, 건수 4.9~5.1:1
- 5초 표 최종(390, `.tmp/service-completion/phase6/cap/final5/`, visual-checker)

  | 경로 | 무엇 | 첫 행동 | 다른 공간과 차이 | 가격·신뢰 단서 | 종합 |
  |---|---|---|---|---|---|
  | / | 예 | 예(두 카드) | 예 | 일부(영냥이 "1만 원부터"만, 첫 방문 화면은 쿠키 배너가 신뢰 줄을 가림) | PASS |
  | /ggulggul/ | 예 | 예("나에게 맞는 상담 찾기") | 예 | 아니오(첫 화면에 가격·신뢰 없음) | 라 항목만 미달 |
  | /yeongnyangi/ | 예 | 예("내 고민 분야 고르기") | 예 | 배너 닫으면 예(10,000원부터·명리학자 신뢰 줄) | PASS |

  - Phase 2 기준(5초 안에 차이가 읽힘)은 3/3 유지. 첫 화면 가격·신뢰는 추가 관찰이며 /ggulggul/ 은 이번 범위(표시만)에서 손대지 않았다
- 검증
  - `node --test`: home-service-finder·home-catalogue-coverage·home-direct-feature-links 59 PASS, review-proof·public-reviews·review-consent-flow·popular-top5 PASS
  - `verify:krw-copy-canonical` PASS, `verify-home-service-registry` OK, `verify-all-fortunes-journey` 375·390·430·1280 OK(기본 14·전체 보기 24·D1 패널)
  - check:fast(critical 34단계, base ce52522842): exit 0 — jest 538 스위트 9663 PASS(1 skip), typecheck·lint·결제 verify 전부 통과
  - touch-targets(load 대기 사본, 360·390): /ggulggul/ 미달 0. / 1건·/yeongnyangi/ 4건·/reviews/ 1종은 기존 링크(founder 줄은 Next 개발 배지 겹침, 영냥이 신뢰 줄 링크 높이 26~27, ContentIntegrityNote 류 밑줄 링크) — 이번 변경 영역 아님
  - mobile-routes(360·390, inset 0·47): OF-C 0. OF-A 는 장식 레이어(cd-atmos, MasterMotion 마퀴)뿐
  - SEO: 정적 셸 3개 title·description·robots·canonical·H1 동일, /reviews/ 는 noindex·AggregateRating 없음, sitemap 서명 단독 커밋
- 함정(이번에 밟은 것)
  - verify-krw-copy-canonical 은 `/* … */` 블록 주석 줄도 문구로 읽는다(`//`·`*`·`/*`로 시작하는 줄만 건너뜀). 주석에 "8,000원" 을 쓰면 실패 → 단위 없이 적는다
  - jsdom 창의 배열(`window.__cdServiceRegistry.filter`)과 node 배열은 deepStrictEqual 이 다르다고 본다 → `[...arr]`로 옮겨 비교
  - 요소 위치로 스크롤한 뒤 page.screenshot 은 스크롤이 초기화돼 엉뚱한 곳을 찍었다 → `locator.screenshot()`(요소 캡처)
  - measure-touch-targets 는 `networkidle` 대기라 next dev(HMR)에서 60초 타임아웃 → load 대기 사본으로 쟀다(사본은 지움)
  - `scripts/design/verify-home-funnel.cjs` 는 AF 구간 전 assertEssentials(`.cd-picker-tabs` hidden)에서 실패한다 — package.json·CI 미배선, 이번 변경과 무관(범위 밖)
- **push 보류(2026-12-07)**: 직전 push `ce52522842`(Phase 5)의 main CI 에 새 red 2건 — 지시("새 red 면 멈추고 보고")대로 Phase 6 커밋을 push 하지 않았다
  - PR CI(run 47748247849) Critical checks › "Verify Toss miniapp and offline platform contracts": `apps/toss/test/records-{access,recheck,refresh}.test.mjs` 가 RecordsClient 를 esbuild mock 경계로 묶는데, Phase 5 `1b429c9a31` 이 들인 `@/app/components/account/AccountStateCard`(default + `accountLoginHref`)를 경계가 몰라 빌드 실패. 이전 push 들은 success. **고침 `c45669469e`**(테스트 경계에 같은 마크업 스텁 + 오류 문장 기대 errorLead→errorState). 로컬 3/3 PASS. 토스 전체 `node --test test/*.test.mjs` 1826 중 실패 3은 워크트리에 apps/toss node_modules(`@apps-in-toss/web-framework`)가 없어서다 — CI 에서는 이 3개가 실패 목록에 없었다
  - Yeongnyangi Browser Shadow(run 47748247917): chromium 시나리오는 foreign-order 까지 전부 PASS 뒤 `ProtocolError: Page.handleJavaScriptDialog … session closed`(페이지가 닫힐 때 뜬 대화상자를 Playwright 가 닫으려다 난 미처리 예외)로 프로세스가 죽었다. 경합으로 보인다(추정). 실패 job 만 1회 재실행을 걸었다(attempt 2) — 결과 확인 필요
  - Paid Flow Gates·Business Identity Gate·Main drift watchdog success. Secret Scan·AI Locale Gate 는 알려진 red
- 남은 것·범위 밖
  - /reviews/ 상품 필터 칩의 개수 "(1)·(7)"은 그대로 뒀다(탐색용 개수, 요약 강조가 아님). 10개 미만에서 숨길지는 사용자 결정
  - 영냥이 결정 지점 ReviewProof 는 모바일 폭 캡처에서 20초 안에 보이지 않았다(1280 만 확인)
  - AF 칩 높이는 모바일 40px(기존 설계, 44 미만) — 이번에 바꾸지 않음
  - /ggulggul/ 첫 화면 가격·신뢰 단서 없음(5초 표 라 항목)

## 설계


### Context

사용자가 붙여 준 지시서(`Claude outputs/2026-12-05-service-completion-prompt.md`, 미추적, 283줄)를 실행한다. 지시서의 관점: 기능은 충분하고(서비스 88개·카탈로그 175행·유료 LLM 38종), 약점은 ① 두 공간(꿀꿀 운세/영냥이)이 왜 둘인지 화면이 설명하지 못함 ② 구매 길이 길고 말이 어긋남 ③ 결제 뒤 상태가 상품마다 다름 ④ 마감(개발 용어·영어 잔재)이다. 새로 만들지 않고 줄이고·맞추고·가르고·전달을 증명한다.

이 계획은 지시서를 다시 쓰지 않는다. 지시서 Phase 0~7·완료 기준(§10)·확정 결정 8건(§2)을 그대로 따르고, **최신 `origin/main`(5e288d9298, 2026-12-05) 실측으로 달라진 점만 보정**한다. 가격·상품 구성·결제 게이트·라우트·featureKey·보관함 분리는 불변.

권장: 주력 모델 / effort high (Phase 1·5-4 는 RED).

### 실측으로 보정하는 점 (지시서 ↔ origin/main)

| # | 지시서 전제 | 실측 | 계획 보정 |
|---|---|---|---|
| 1 | 결제 후 상태를 "로컬 mock 으로" 화면 재현 | `npm run dev` mock 은 `/api/billing/*`·`/api/payments/*` 전부 402 `MOCK_PAYMENT_REQUIRED`(`scripts/mock-dev-api.mjs:174`). 기존 mock 검수는 jest 단위였고 화면이 아니었다 | 제품 코드는 안 건드리고, mock 개발 서버 위에서 Playwright `page.route` 로 결제·생성 상태 응답을 fixture 로 주입하고 `page.clock` 으로 10초·60초·5분을 넘긴다(스크래치는 워크트리 `.tmp/`). 주입으로도 못 띄운 칸은 "코드 대조만·화면 미검증"으로 적는다 |
| 2 | 꿀꿀 검색 → 영냥이 넘겨주기는 "기존 `?question=` 경로" | `?question=` 은 프리셋 ID 전용(`app/components/QuestionJourney.tsx:45`). 자유 문장은 `saveQuestionEntry`(`lib/fortune/question-entry.ts`) 저장소로만 넘어간다. 검색 제출(`js/core/home-service-finder.js:1301`)은 영냥이로 안 넘긴다 | 문장형 검색어일 때 결과 위 한 줄 링크가 같은 저장 키에 질문을 쓰고 `/yeongnyangi/#questions` 로 보낸다. 새 파라미터·라우트 없음 |
| 3 | 로그인 벽에서 "깨지는 곳만 기존 초안 장치로" | 초안 보존은 영냥이만(`Consultation.tsx:258`). 꿀꿀 5개는 "로그인 후 다시 시도" 문구만, 질문 텍스트 소실 | `app/_lib/feature-session-draft.ts` 를 꿀꿀 5개 클라이언트에 적용(제출 직전 저장 → 마운트 시 복원). 동결 파일 `billing-client.ts` 는 건드리지 않는다 |
| 4 | 약속 문장을 "결제 선택창 직전에" | 결제 선택창 렌더러 3종 전부 동결(`config/payment-freeze.json`). 창 제목은 호출부 `reason`(예: `NewYearAiClient.tsx:367` "신년운세 전문가 상담")에서 온다 | 창 안은 안 고친다. 약속 문장은 CTA 바로 위(서비스 페이지·시트·영냥이 `ProductGuide`)에 둔다. 창 제목의 "전문가"는 호출부 `reason` 만 고친다 |
| 5 | 예상 소요 시간을 "실제 정책과 일치하게" | 6개 어디에도 고객용 예상 시간이 없고 정책 문서에도 숫자가 없다(`GenerationProgress.tsx` 의 `typicalRange` 미사용) | 코드·운영 기록에 실측 근거가 있는 상품만 범위를 쓰고, 없으면 숫자 없이 "분량에 따라 달라요 · 닫아도 보관함에서 이어져요"로 쓴다. 지어낸 숫자 금지 |
| 6 | 약속의 근거 | 정본은 약관 제12조(`app/terms-of-service/TermsContent.jsx:178`). 지금은 `ReviewProof.tsx:53-54` 한 곳에만 있다 | 그 문장을 한 상수로 뽑아 세 위치에서 같은 문장으로 쓴다 |
| 7 | "전문가" 제거(결정 1) | 정본 소스에 "전문가 상담" 약 430줄(app 227·index.html 77·lib 53·i18n 69·js 3), 미러 포함 1,274줄. 면책 문구("필요한 경우 전문가 상담")도 섞여 있다 | 상품명·라벨·버튼·title·H1·JSON-LD name 만 바꾸고 면책 문구는 둔다. 분류표를 먼저 만들고 `regression-scout` 로 테스트·verify·결제 문구 사전 단언을 확인한 뒤 한 커밋 묶음으로 |
| 8 | AI 생성 고지와 충돌 | 유료 상품 manifest 의 `notice`("상담 내용은 AI가 생성합니다…")를 그리는 렌더러가 없다(`js/feature-detail-panels.mjs:27`) | 결정 1 의 신뢰 문장 + AI 고지를 상세 고지 묶음(틀 ⑧)에서 실제로 그린다 |
| 9 | 상세 문구는 생성 JSON | 진짜 소스는 `content/product-details/<id>/manifest.json`(36곳에 "기존 결제 화면…"), `js/free-crafted-panel-policy.mjs`, `index.html:38681`, `public/i18n/ko.json:3589`, `app/consultations/page.tsx:15` | 소스만 고치고 `npm run sync:public`(→ `sync:marketing-copy`)으로 재생성 |
| 10 | 대표 6개 이름 정본 | `serviceFeatureRegistry.ts` 에는 인생의 책만 있고, 나머지는 `js/core/service-registry.js`(이미 "신년운세"·"연애 비책"·"인생의 책"). 인생의 책 `priceLabel` "10,000원" vs 결제 30,000원 불일치 의심 | 이름 정본은 `service-registry.js`. 가격 불일치는 Phase 0 에서 실측 후 표시 라벨만 서버 가격(`resolveServerFeaturePricing`)에 맞춘다(가격 자체 불변, `paid-gate-auditor` 선감사) |
| 11 | 영냥이 등급표 | 광어 vs 참치 표만 있다(`ProductGuide.tsx:79`, `_lib/reading-depth-copy.ts:57`). 챕터 수는 계약 버전별 4벌 | 현행 판매 계약 버전을 Phase 0 에서 확정하고 그 값으로 전 등급 표를 만든다(`worker/yeongnyangi/**` 값 그대로) |
| 12 | `/points/` "확인 중" | 비로그인은 fetch 자체가 안 돌아 `idle` 이 영원히 로딩으로 판정된다(`PointsClient.tsx:3392`, `:4698`) | 비로그인 분기에서 로그인 안내 한 장만 그린다 |
| 13 | 주인 없는 톤 | `/login/`·`/signup/` 은 토큰 없이 네오 팔레트 고정, 들어온 공간 신호 없음. `/points/` 는 `?context=yeongnyangi` 만 | 새 신호를 만들지 않고 기존 `returnTo`/`next` 경로 접두(`/yeongnyangi/`)와 `context` 로 표면 계열(DESIGN.md §8)을 고른다 |
| 14 | 열린 인수인계 80개+ | 288개 중 162개가 `status: done` 아님(값 표기도 4종) | Phase 7 은 서브에이전트로 나눠 분류. 다른 세션 문서 상태는 안 바꾼다 |
| 15 | 문서·코드 어긋남 | `seo-and-adsense.md` 의 1,800자 기준이 코드에 없음, `purchase-journey/README.md` 가 없는 스크립트·브랜치를 가리킴, 영냥이 화면의 "Code Destiny 로그인" 옛 라벨 | 앞 둘은 `docs/CONTEXT_AUDIT.md` 에 기록만. 옛 라벨은 Phase 5 금지어에 추가 |

### 실행 방식

1. `git fetch origin` → `scripts/create-safe-worktree.ps1 -Slug service-completion`(기준 `origin/main`) → 워크트리에서 `npm run fortune:build-data`. 루트 체크아웃(262커밋 뒤, 다른 세션 미커밋 5파일)과 다른 세션 워크트리는 손대지 않는다.
2. 지시서를 워크트리 `docs/prompts/2026-12-05-service-completion.md` 로 보관(Phase 0 문서와 함께 커밋). 원본은 그대로 둔다.
3. 세션 상태 파일 `.claude/state/de6241f3.md` 에 목표·요청 원문·체크리스트·실측·실패 시도를 적고 Phase 마다 갱신.
4. 반영: 워크트리에서 `origin/main` 위로 rebase → `npm run check:pre-push` → `git push origin HEAD:main`(fast-forward, PR 없음). push 직전 main CI 1회 확인. 정적 셸 수정 뒤와 rebase 뒤에는 `npm run sync:public` 을 다시 돌려 미러를 함께 커밋.
5. 컨텍스트가 길어지면 전역 규칙대로 `docs/handoff/service-completion-2026-12-05.md` 를 쓰고 Phase 단위 새 에이전트로 이어 간다. 스크린샷은 메인에서 읽지 않고 `visual-checker` 로, 위치 조회는 `code-locator` 로 보낸다.
6. UI 변경은 headed 브라우저로 띄워 전후를 확인하고(360·390·430·1280), 캡처 경로를 보고에 붙인다.

### Phase 0 — 재현과 기준선 (문서만 커밋)

- 지시서 §4 표(A~G)를 위 보정표 반영해 최신 기준으로 다시 판정.
- 대표 6개: 신년운세 `app/new-year-ai-consultation/NewYearAiClient.tsx` · 초융합 `app/fusion-fortune/FusionFortuneClient.tsx` · 연애 비책 `app/love-secret-ai/LoveSecretAiClient.tsx` · 인생의 책 `app/life-book-ai/LifeBookAiClient.tsx` · 마스터 인연의 서 `src/features/master-love-codex/MasterLoveCodexPage.tsx` · 영냥이 사주 고등어 `app/yeongnyangi/_components/Consultation.tsx`.
- 구매 여정 표(탭 수·누적 스크롤·이름·가격·약속·톤·캡처): 기존 `verify-mobile-journeys.mjs`·`mobile:journey-matrix` 는 탭·스크롤을 재지 않으므로 스크래치 Playwright 로 잰다.
- 결제 후 상태 표 6×7=42칸: 보정 1 의 주입 방식. 상태별 문구 출처는 이미 파악됨(예: 신년 `NewYearAiClient.tsx:636-655`, 인연의 서 `_lib/copy.ts`, 영냥이 `_lib/result-state-copy.ts`). 현재 빈 칸 후보: 연애 비책·인연의 서 "결제 직후", 연애 비책·영냥이 "자동 재시도", 영냥이 "결제 취소".
- 겹침 목록, 5초 표(`visual-checker`), "전문가" 분류표.
- 산출물: `docs/ux-audit/2026-12-05-service-completion-phase0.md` 커밋 → 방향·성공 기준·새로 나온 충돌만 한 번 공유하고 계속 진행.

### Phase 1 — 결제 후 전달 신뢰 (RED · 단독 커밋)

위험: 결제 표시 문구 변경이 문구 사전·법적 문구 검증에 걸릴 수 있음. 검증: 아래 명령. 롤백: 커밋 단위 `git revert`.

- 상태 문구 한 벌: 꿀꿀 공용 `components/fortune/GenerationProgress.tsx`(`LEAVE_SAFE_NOTICE`, `typicalRange`)와 각 클라이언트 문구 상수, 영냥이 `ReadingLoading.tsx`·`result-state-copy.ts` 로 빈 칸만 메운다. 새 폴링·재시도·캐시 없음(`app/_lib/consultationResultPolling.ts` 는 그대로).
- 약속 문장 상수화(보정 6) → 대표 6개 상세·CTA 위.
- 결정 8: 워크트리의 `scripts/audit-paid-orphans.mjs --db code_destiny` 를 **1회** 실행(읽기 전용, `find()` 만). `.env*` 는 복사·수정하지 않는다. 결과는 마스킹해 `docs/operations/PAYMENT_DELIVERY_AUDIT.md`(최신 2026-11-28)에 덧붙인다.
- 결정 7: 미전달 의심 6건 + 멈춘 기록(1+3, 2건 중복) + 재조회 신규분의 건별 표를 사용자에게 보인다. **확인 전 환불·재생성·DB 쓰기 없음.**
- F3 `gh run list --workflow production-health-watch.yml`(30분 크론), F4 `GEMINI_MONTHLY_BUDGET_USD` 설정 여부(값 출력 금지), F5 모델 연결 — 보고만. 실호출이 필요하면 1회 승인을 따로 요청.
- 검증: `verify:paid-llm-delivery` · `check:payment` · `verify:payment-freeze` · `verify:payment-choice-parity` · `verify:payment-copy-dictionary` · `verify:payment-legal-copy` + `paid-gate-auditor`.

### Phase 2 — 두 공간의 차별화

축(2026-12-06 사용자 답으로 지시서 §3.2 를 보정): **연이의 꽃정원 = 큰 주제를 골라 한 권으로 읽는 곳 / 영냥이 = 내 고민에 딱 맞는 세부 카테고리를 골라, 필요한 깊이만큼만 값을 내는 가성비 상담**. 색·말투·캐릭터·가격·상품 불변.

- 결정 기록 먼저: `lib/brand/brand-facts.mjs` 에 "왼쪽 공간 호칭 = 연이의 꽃정원(공식명 '꿀꿀 운세'·URL·title 불변)"과 "영냥이 컨셉 = 세부 고민 카테고리 + 가성비"를 날짜와 함께 적고, 메모리 `brand-and-product-naming-decisions.md` 도 갱신. 지시서 §3.2 표·§10 "가장 큰 행동"과 달라진 점은 Phase 0 문서에 적는다.
- `/` : `app/page.js:68-70`(카드 태그), `:122`(웹 카드 h2 "꿀꿀운세" → "연이의 꽃정원"), `:151`(안내 문장), 카드 아래 신뢰 한 줄(`lib/brand/founder.ts` byline · `lib/marketing/trust-record.mjs` 사실 그대로, `/about/#author` 링크) → 그다음 `HomeMoonlitEntry`(결정 4). 영냥이 카드에는 "세부 고민별 · 1만 원부터"를 사실대로. `data-cd-no-trans`·`lib/i18n/native-home-copy.json`·`scripts/design/verify-home-entry-locale.cjs` 유지. title·description·JSON-LD 의 브랜드명은 안 바꾼다.
- `/ggulggul/` : `index.html:9115-9133` 히어로의 가장 큰 행동 = 상담 고르기. 검색 넘겨주기 한 줄(보정 2, `js/core/home-service-finder.js`).
- `/yeongnyangi/` : 가장 큰 행동 = **고민별 세부 카테고리 고르기**. 지금 `QuestionJourney.tsx:103` 의 `<details>` "다른 고민 찾기"에 접힌 `concernGuides`(`lib/fortune/question-journey.ts:26`, `question-concerns.ts`)를 첫 화면에 펼친 카테고리로 올리고, "내 고민 직접 적기"(`textarea#home-question`)는 그 옆·아래에 둔다. `NightHero.tsx` 한 줄과 CTA 를 이에 맞춘다. 기존 프리셋 `?question=<id>` 딥링크는 그대로 동작해야 한다.
- 가성비는 사실만: 시작 가격(`worker/lib/paid-feature-registry.js:214-221` — 고등어 10,000원)과 등급별 분량·추가 질문 수 표(보정 11). 꿀꿀 상품을 깎아내리는 비교·"최저가" 같은 근거 없는 표현 금지. 결제 문구 사전·법적 문구 검증과 `paid-gate-auditor` 를 거친다.
- 꿀꿀 안의 대화형 상담(연이·네오 상담실, 운명 찻집 질문 상담) 입구는 **옮기지 않는다**(내 해석: 사용자는 입구 재배치 대신 영냥이 컨셉으로 가르기를 택했다). 상세 첫 문장과 라벨로만 가른다.
- 긴 리포트를 찾는 사람용 안내 한 줄은 기존 `FortuneHome.tsx:162-189` 다리 섹션을 쓰고, 링크 문구는 "연이의 꽃정원"으로 통일한다.
- 경계 규칙 3·4·6: 신년 질문 칸 라벨(`NewYearAiClient.tsx:2504`), 초융합·오마카세 첫 문장(`content/product-details/fusion-fortune/manifest.json:9`, `yeongnyangi-fusion-all/manifest.json:9`), 등급표(보정 11).
- E3: `FortuneHome.tsx:131-132`, `_components/ServiceEntryScene.tsx:25,29` 를 `lib/brand/brand-facts.mjs:47-55` 정본으로.
- 12개 접점 전후 표, 5초 표 재측정, 말버릇 침범 `git grep`, SEO 동반 점검.

### Phase 3 — 구매 동선

- 상세 한 벌(결정 5): 시트 렌더 순서 `js/feature-detail-panels.mjs:213-216` 에 3화면 요약 구성, 서비스 페이지는 폼을 첫 2화면 안으로(신년: `NewYearAiClient.tsx:2341-2387` 의 소개 블록을 폼 아래로·접기). 내용 삭제 없음.
- 이름 한 벌(보정 7·10) + 대조표(시트·페이지·버튼·TOP5·보관함·결제창 제목·영수증 메일).
- 출생 입력: `GuidedBirthSteps.tsx` 수준(인라인 오류·시간 모름·저장 프로필)을 기준으로 `lib/birthDateInputProps.ts`·`app/components/BirthTimeInput.tsx` 를 맞춘다. 신년 폼에 "태어난 시간 모름" 추가, `08:35` placeholder 교체. 엔진 계약(`saju-time-contract-20260930.md`: 시간 모름 = null 유지) 불변.
- 로그인 벽(보정 3). A2 시트 주소화는 구현하지 않고 선택지·추천만 보고.
- 검증: 여정 표 재측정, `verify:all-fortunes-journey`, `verify:mobile-journeys`.

### Phase 4 — 상세 표준

- 꿀꿀 틀(무엇이 담기는가) / 영냥이 틀(이렇게 답한다)을 manifest + `scripts/lib/build-visual-details.mjs` + `js/feature-detail-panels.mjs`, 영냥이 `ProductGuide.tsx`·`LocalizedProductGuide.tsx` 로 구현. 생성 JSON 직접 수정 금지.
- B1 `index.html:38214` 대체 제목, B2(보정 9), B4 반복 월 목차 묶기(현재 접힘 기준 28장 → 신년 18장은 안 접힘), B6 `.nyai-empty`(`NewYearAiClient.tsx:2549-2572`), B7·B3(보정 8).
- 나머지 상세 무작위 10개 캡처 점검. 검증: `verify:mobile-detail-nonintrusive`·`verify:hero-contrast`·`measure:locale-text-fit`·`verify:feature-marketing-schema`.

### Phase 5 — 일관성과 마감 (5-4 는 RED · 단독 커밋)

- 금지어 0건: `PointsClient.tsx:5158,5176-5178,5204`, `points/history/PointHistoryClient.tsx:213-214,891`, `auth/AuthShell.tsx:705`(Show/Hide), `index.html:40873`(FUN FORTUNES), `index.html:38681`, "Code Destiny 로그인"(`ServiceNavigation.tsx:40`, `FortuneHome.tsx:276`).
- 비로그인·빈·오류 3상태: `/points/`(보정 12), `/points/history/`, `/records/`(`lib/records/copy.ts`), `/yeongnyangi/library/`(`_lib/reading-copy.ts`).
- 이용권 상점: `#moonlight-plans` 진입 시 이용권 먼저, 두 묶음, 칩은 실제 적용 범위만(`lib/payment/pass-fish-coverage.js` 의 `usable`), 소멸 규칙 첫 줄(`PointsClient.tsx:2343`). 정책 불변, `paid-gate-auditor` 감사.
- 톤(보정 13), 푸터 순서(`app/page.js:161`, `SiteFooterHub.jsx:190-192`, `index.html:19329`), D3 빈 그림 자리, 하단 내비(`index.html:8913`·`:10737` 동일 유지, `styles/mobile-bottom-nav.css`).
- 인상이 바뀌는 변경은 impeccable critique → 수정 → audit·polish.

### Phase 6 — 신뢰 요소와 카탈로그 (표시만)

- 결정 2: `js/public-reviews.mjs:34`, `app/reviews/ReviewsClient.tsx:1196-1200`, `app/components/ReviewProof.tsx:37` — 공개 후기 10개 미만이면 평균·개수 강조 없이 본문만. 기준을 넘으면 원래 표시로.
- 결정 3: `js/core/popular-top5.mjs`(행의 `source: "sales"|"curated"`) — sales 3개 미만이면 "운영진이 고른 상담", 순위 숫자 제거. `PopularTop5.tsx:27` aria 동기화.
- 결정 6: `js/core/home-service-finder.js` 기본 보기 = `badge:"대표"`(`js/core/service-registry.js`) + 인기 무료, 나머지는 "전체 보기". 가격 라벨에 `bucketOfWon`(:201) 범위 병기(i18n `home.gardenCopy.allPrice*`). `node --test __tests__/ui/home-catalogue-coverage.test.js`. 이후 DOM 노드·높이 재측정.

### Phase 7 — 열린 일 정리 (문서만)

162개 문서 세 묶음 분류표(끝남+근거 커밋 / 유효+다음 행동 / 무효+이유) → `docs/CURRENT_DEV_BASELINE.md` Current Focus 한 단락. 문서·코드 어긋남은 `docs/CONTEXT_AUDIT.md`.

### 멈추는 지점 (그 밖에는 멈추지 않는다)

1. 결정 7 의 건별 목록 확인(환불·재생성 실행 전).
2. 과금 LLM 실호출이 필요해질 때(1회 승인).
3. A2 시트 주소화 등 승인 범위 밖 RED.
4. Phase 0 에서 새로 나온 기존 설정 충돌.
5. 운영 승격 — 하지 않는다. 명시적 1회 요청 때만.

### 검증 (끝에서 끝)

- Phase 마다: `npm run check:fast` 1회 → 커밋. push 전 `npm run check:pre-push`.
- 화면: mock 개발 서버 + Playwright(headed) 로 대표 6개 여정·42칸 상태·계정 4곳 3상태를 360/390/430/1280 에서 전후 캡처 → `visual-checker` 판정.
- 수치: `measure:touch-targets` 미달 0, `measure:mobile-routes` 가로 넘침 0, 대비 4.5:1, 금지어·말버릇 `git grep` 0건.
- 결제: 위 Phase 1 검증기 + 동결 해시 불변 확인.
- 최종 보고는 지시서 §12 의 8항목. 합격선 미달 칸은 미달·미검증으로 적는다.
- 정리: 워크트리 배수(`npm run worktree:remove`), 스크래치 삭제, 인수인계 문서를 썼다면 `status: done`.

### 지시서 §11 남은 질문 — 답 받음 (2026-12-06, 다시 묻지 않는다)

1. 왼쪽 공간 이름: **"연이의 꽃정원"**. 플랫폼 공식명 "꿀꿀 운세"·URL·title 은 그대로, 카드와 공간 호칭만.
2. 꿀꿀 안의 대화형 상담: 사용자 답 원문 "영냥이는 좀 더 세부적인 카테고리를 볼 수 있는 컨셉으로 가면 좋을것 같다 오히려 가성비가 좋다는 부분을 강조해주면 좋을것 같아" → 영냥이 첫 화면은 **고민별 세부 카테고리 먼저**(후속 질문에서 확정), 가성비는 사실만. 상담실 입구 재배치는 하지 않는다(내 해석).
3. 영냥이 호칭: **2026-11-13 결정 유지**. 이름 자리는 "영냥이", "운세보는 고양이"는 설명 문장에만.

완료 기준 보정: §10 "첫 화면의 가장 큰 행동"은 영냥이의 경우 질문 입력이 아니라 세부 고민 카테고리 고르기로 판정한다.
