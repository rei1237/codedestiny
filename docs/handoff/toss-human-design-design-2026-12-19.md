---
status: in-progress
updated: 2026-12-19
next: 20261218-24 검토가 끝나면(승인·출시 또는 반려 처리 후) 휴먼디자인 포함 main 으로 Linux 제출용 .ait 를 만들어 앱인토스에 등록·검토 요청
---

# 토스 앱 휴먼디자인에 웹 신규 디자인 적용

## 첫 행동
1. 워크트리 `D:\Development\codedestiny-worktrees\toss-hd-design-20261219-010513`(base `9b6ec3644c`)에서 시작한다. 없으면 `scripts/create-safe-worktree.ps1 -Slug toss-hd-design`로 새로 만든다. `git pull --ff-only`로 origin/main을 따라간다.
2. 아래 "단계" 1부터 진행한다.

## 사용자 요청 원문 (2026-12-19)
> 토스 앱 버전에도 이번 디자인이 적용되도록해줘

"이번 디자인"은 웹 `/human-design/` 개편(`f659752acc`, 2026-12-18 운영 반영 `7324b66d05`)이다. 앞 작업 문서는 `docs/handoff/human-design-bodygraph-regression-2026-12-18.md`(done)다.

## 승인 상태
- 코드 적용: 이 요청으로 승인됐다.
- **토스 앱 빌드 제출·검수 요청·출시는 아직 승인 범위가 아니다.** 바깥으로 나가는 일이라, 제출 직전에 사용자에게 한 번 묻는다. 웹 운영 배포도 같은 방식으로 따로 묻는다(Toss 소스 변경만이면 웹 배포는 필요 없을 수 있다).
- 다른 세션이 앱인토스 버전 20261218-24를 검토 중이다(`docs/handoff/yeoni-mayi-toss-2026-12-18.md`, 관상 결제). 새 .ait를 제출하면 그 검토와 겹친다. 제출하기 전에 그 문서의 status·next를 읽고, 순서를 사용자에게 확인한다.

## 지금 상태 (정적 조사만 함, 2026-12-19)
- Toss 포트 `apps/toss/src/HumanDesignChart.tsx`(60줄)는 웹 것을 직접 import한다:
  - `app/human-design/_components/BodyGraph`
  - `app/human-design/human-design.module.css`(`styles.shell`만 사용)
  - `LivingGuide`, `DetailSheet`, `_copy`
  - `HumanDesignDetails.tsx`는 `styles.chartRail*`를 쓴다.
- 추정: 바디그래프 토큰(한지 #fcf8ef, 비활성 #8c8173, 주홍 #c33b2b, 금빛 glow, 격자·이중 금선)과 `.shell` 한지 배경은 다음 Toss 빌드에 이미 들어간다. 실측하지 않았다.
- 빠진 것(추정):
  - 웹의 `chartBoard`·`coreHead` 구조(타입명 머리 → 그래프 → 속성 순서)가 Toss 마크업에 없다.
  - Toss 자체 클래스(`form`, `birth-fields`, `muted`, `daily-basis`)는 Toss 전역 CSS를 쓴다. 한지 톤과 어긋날 수 있다.
  - LivingGuide가 차트보다 위에 있는지 확인해야 한다(웹은 차트 뒤로 옮겼다).

## 작업 규칙과 함정
- main에 직접 머지하고, 브랜치·PR은 만들지 않는다. 커밋은 작게 나눈다. 과금 LLM은 쓰지 않는다. 화면 검증은 mock으로 한다(`apps/toss/private-simulation/human-design.mjs` 합성 차트).
- 스크린샷은 visual-checker 에이전트가 판정한다. 메인 세션에서 이미지를 읽지 않는다.
- Toss 테스트는 `apps/toss/test/human-design-*.test.mjs` 5종과 `native-human-design.test.mjs`다. 실행법은 apps/toss/package.json을 보고 정한다.
- Toss 빌드: `tsc --noEmit && vite build && ait build && node scripts/check-bundle-size.mjs`.
  - 번들 한도가 있다. 12-18에 100,150,139바이트로 실패한 적이 있다.
  - 제출용은 Linux 빌드 워크플로 산출물만 쓴다. Windows 경로가 들어간 .ait는 제출하지 않는다(yeoni-mayi 문서 31·77행).
- 웹 공유 CSS를 고치면 웹 `/human-design/`도 바뀐다. 웹 회귀 테스트 `__tests__/ui/human-design-*`(74개)와 `human-design-records-graph.test.mjs`를 다시 돌린다.
- 색은 `--hd-*`만 쓴다. `dark:`·`prefers-color-scheme`은 쓰지 않는다(design-canon §4).
- 앞 세션의 실측 함정:
  - 웹 mock 차트 응답에는 `ok:true`가 필요하다.
  - Playwright는 `serviceWorkers:'block'`으로 띄운다.
  - 보관함 로그인 힌트로 쿠키 `fortune_auth_role`와 localStorage `fortune_auth_user`가 필요하다.
  - `check:fast`를 `timeout 900`으로 감싸면 `ai-consultation-flows`가 잘린다. 타임아웃 없이 백그라운드로 돌린다(약 10분).
  - 멈춘 dev 서버 자식 프로세스가 워크트리 삭제를 막는다(EPERM). 끝낼 때 포트로 자기 PID를 확인하고 트리째 종료한다.

## 설계
- 웹과 같은 원칙을 쓴다. 바디그래프가 곧 결과이므로 첫 화면에 타입명과 그래프를 함께 보인다. 풀이 안내는 차트 뒤에 둔다. 색은 한지·먹·금박이고, 오방색은 주홍만 절제해서 쓴다.
- 가능하면 웹 클래스(`chartBoard`, `coreHead`, `resultGraph`)를 Toss 마크업에서 재사용한다. 새 CSS 사본은 만들지 않는다.
- 계산 계약, 결제(TossHumanDesignReport·인앱 결제), 라우트는 바꾸지 않는다.
- 성공 기준(Toss WebView 폭 360~440px):
  - 첫 화면에 타입명과 바디그래프가 함께 보인다.
  - 미정의 센터와 비활성 채널 대비 ≥3:1, 본문 대비 4.5:1.
  - 탭 44px, 가로 넘침 없음, reduced-motion이면 정지.
  - 번들 크기는 한도 안이다.

## 단계
- [x] 1. 실측: Toss dev 서버(vite 4317)에 합성 차트를 띄우고, 360·440px 첫 화면을 캡처해 visual-checker로 판정한다. 무엇이 이미 적용됐고 무엇이 빠졌는지 표로 남긴다.
- [x] 2. 구현: HumanDesignChart.tsx의 마크업 순서와 클래스를 웹에 맞춘다. Toss 전역 클래스 중 톤이 어긋나는 것만 HD 범위 안에서 정리한다. Toss 테스트와 웹 HD 테스트를 돌린 뒤 check:fast → 커밋.
- [x] 3. 전후 캡처를 visual-checker로 판정한다(360·440px, reduced-motion 포함).
- [ ] 4. Toss 빌드: Linux 워크플로로 번들을 검증한다. 제출·검수 요청·출시는 사용자 승인 뒤에만 한다. 진행 중인 20261218-24 검토와의 순서도 함께 확인한다.
- [x] 5. `check:pre-push` → main push → CI 1회 확인. 웹 공유 CSS가 바뀌었으면 웹 운영 배포 여부를 사용자에게 묻는다.
- [x] 6. 정리: 이 문서를 done으로 닫는다. 워크트리를 배수한다. dev 서버(자기 PID만)를 종료하고 `.tmp`를 삭제한다.

## 결과 (2026-12-19)
- 커밋 `ac594798ba`(워크트리, 미push): HumanDesignChart.tsx 를 웹 `result>chartBoard>coreHead/resultGraph/core(coreGrid)` 구조로, `.muted`→`lede`, 리포트 링크→`jumpChip`(44px), 중복 안내문 제거. 웹 CSS 모듈에 모바일 전용 `chartBoardNoRails`(빈 레일 행 제거, 웹 미사용) 1규칙.
- 실측(오프라인 mock dev:offline 4329, 캡처 스크립트는 세션 스크래치): 전 — 타입명 첫 화면 밖(360 top 829), `.muted` #805968, 리포트 링크 24px. 후 — 타입명 h2 41/67·svg 103/577 첫 화면 동시, 가로 넘침 0, 44px 미만 0, 대비 타입명 16.55·라벨 7.23·lede 6.64, 보드 하단 여백 17px.
- LivingGuide 버튼 자홍 #ad315c 는 웹 `--hd-accent` 와 같은 의도 색이라 바꾸지 않았다.
- 테스트: 토스 HD 19/19, tsc 0, 웹 `__tests__/ui/human-design-*` 22/22.
- check:fast: paid-gate-suite 의 `verify:profile-card-action-policy` 1건 실패 — merge-base 에서도 실패(다른 세션 커밋 7e28f9956e 원인). 이 변경과 무관.
- 범위 밖(보고만): 바디그래프 게이트 원 탭 영역 15px(웹 공용 BodyGraph), 오프라인 셸 바깥 흰 여백.
- 워크트리 `apps/toss/node_modules` 는 루트 체크아웃으로의 정션이다. 배수 전에 해제.
- 2026-12-19 사용자 승인 "검증기 고치고 push까지 진행해줘": 검증기는 origin/main(b5fac0ccb2)에서 이미 고쳐져 있어 리베이스만 함. check:fast·check:pre-push 통과 후 main push(798da00ee7, 05ee3dd0a3). 번들 검증은 main PR CI 의 Linux Verify portable Toss bundle 단계. 4단계 중 제출·검수 요청은 미승인이라 하지 않음.

## 제출 대기 (2026-12-19 재개)
- 사용자 승인 원문(2026-12-19): "응 검토 끝나면 제출해줘" — 앞 질문은 "이번 휴먼디자인 변경을 담은 토스 앱 새 빌드를 20261218-24 검토가 끝난 뒤 앱인토스에 제출할까요?". 제출·검토 요청까지 승인됨. 출시(검토 승인 뒤 공개)는 승인 범위에 명시되지 않았으므로 그때 한 번 묻는다.
- 막힌 이유: 20261218-24(관상 결제, `docs/handoff/yeoni-mayi-toss-2026-12-18.md`)가 검토 중. 결과는 영업일 3~7일 내 이메일. 그 문서의 status·next 를 먼저 읽고, 그 버전의 출시(또는 반려 처리)가 끝난 뒤에만 새 빌드를 등록한다. 두 빌드를 동시에 검토에 올리지 않는다.
- 제출 절차
  1. main CI 성공 확인: 이 변경의 코드 커밋 `05ee3dd0a3` PR CI https://github.com/rei1237/codedestiny/actions/runs/50352379817 (2026-12-19 마지막 확인 때 실행 중). 제출 시점의 main 최신 커밋 CI도 성공이어야 한다.
  2. 제출용 .ait 는 Linux CI 산출물만 쓴다(PR CI `Verify portable Toss bundle`·`Store Toss preview bundle` 단계, `--require-portable`). Windows 로컬 빌드는 제출하지 않는다. 번들 한도 100,000,000바이트 근처(12-18에 100,150,139로 실패 전력).
  3. 앱인토스 콘솔 앱 출시 화면(https://apps-in-toss.toss.im/workspace/21957/mini-app/ai-saju-studio/app-build)에 등록 → 기기 테스트(QR은 사용자 필요 시 요청) → 검토 요청 → 접수 확인. 실결제 금지.
  4. 결과를 이 문서와 yeoni-mayi 문서에 적는다.