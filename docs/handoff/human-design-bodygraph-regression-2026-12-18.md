---
status: done
updated: 2026-12-19
next: 없음 — 완료(운영 반영 7324b66d05). 후속 과제는 "남은 일" 절
---

# 휴먼디자인 "글만 나옴" 회귀 · 회귀 방지 · 타 서비스 점검 · 동양×미래 UI · 운영 반영

## 첫 행동
1. 워크트리 `D:\Development\codedestiny-worktrees\hd-bodygraph-regression-20261218-131719`(브랜치 `wt/hd-bodygraph-regression-20261218-131719`, base `d8536ee855`)에서 시작한다. 없거나 낡았으면 `scripts/create-safe-worktree.ps1 -Slug hd-bodygraph-regression`로 새로 만든다.
2. `git pull --ff-only`(origin/main 추종) 뒤 아래 "단계" 1부터 진행한다.

## 사용자 요청 원문 (2026-12-18)
> 지금 위와 같이 휴먼 디자인이 글만 나오는 회귀가 발생했는데 이 문제를 수정해주고 이런 문제가 없이 회귀 방지도 진행해주고 다른 서비스도 회귀가 없는지 검토해줘 그리고 휴먼 디자인 서비스의 UI를 더 고급스럽게 디자인을 동양과 미래적인 느낌으로 개선해서 운영에 반영해줘

제보(연구소 피드백, 2026-12-18T00:47Z): iPhone GSA 인앱, 440×756, 테마 연이·라이트, build 48bc7326, 로그인 사용자(카카오).
"(휴먼디자인) 원래 사진과 함께 신체 어디가 작동되는지 이미지로 볼 수 있었는데 지금은 글만 나옵니다."

## 승인 상태
- 계획 승인: 2026-12-18. 범위는 수정, 회귀 방지 테스트, 타 서비스 점검, HD UI 개선, 운영 반영.
- **운영 반영 승인:** 위 원문의 "운영에 반영해줘"를 이번 작업의 1회 승인으로 본다. main CI 통과 뒤 `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production`를 실행한다. 승인 뒤 main에 이 작업 밖의 다른 세션 커밋이 올라왔으면 승격 범위를 사용자에게 다시 묻는다.

## 지금 상태
- 코드 변경은 아직 없다. 조사만 끝났다(origin/main 4c33f5eb59 기준).
- 루트 체크아웃 `D:\Development\code-destiny`는 origin보다 1072커밋 뒤처져 있고, 옆 세션의 미커밋 변경이 있다. 그쪽에서는 편집·reset·stash를 하지 않는다.

## 조사 결과 (실측과 추정을 구분)
- **실측:** Playwright WebKit iPhone 440×756로 운영 `/human-design/`를 열고, 목 차트를 주입했다. 바디그래프는 정상 렌더링됐다(y≈840px, 센터·채널·실루엣 모두 보임). 재현 안 됨.
  - 목 주입 방법: `serviceWorkers:'block'`이 필수다. 이게 없으면 SW가 요청을 가로채 route 목이 무시된다. `/api/auth/(me|refresh)`, `/api/human-design/chart`, `/api/human-design/interpretation`(410), `/api/geocode`를 route로 대체한다. 차트는 `apps/toss/private-simulation/human-design.mjs`의 합성 경도 + `lib/human-design/chart.js` `assembleChart`로 만든다.
  - 같은 측정에서 부수 관찰: 그래프는 페이지 높이의 약 8.5%뿐이고 나머지는 글·표다. 하단 쿠키 배너가 그래프 위 1/3을 가린다. 미정의 센터와 비활성 채널은 대비 약 1.3:1로 옅다.
- **유력 원인(정적 확인, 재현 전):** `a8fba785bc`(2026-11-07 "결론과 해석을 먼저, 명반·근거는 접어서 뒤에") 이후 `lib/result-layout.ts`의 `ANSWER_FIRST_LAYOUT_V1 = true`가 켜져 있다. `app/records/view/SavedServiceReading.tsx`의 `answerFirst`(73행)와 human-design 분기(131-134행)가 보관함에서 HD 리포트를 열 때 본문을 먼저 그린다. 그래서 `SavedHumanDesign`(BodyGraph, `app/records/view/SavedCharts.tsx:70-74`)이 **닫힌 `<details>`(ResultReference, `components/fortune/ResultReference.tsx`) 안 맨 끝**으로 간다. 휴먼디자인은 바디그래프가 결과 자체라 이 상태가 "글만 나온다"로 보인다.
- **배제한 것:** 이미지 404(`/images/destiny-anatomy/moonlit-hd-v1-384.webp` 200), 무료 차트 응답의 필드 축소(`worker/routes/human-design.js:140`이 전체 차트 반환), 리포트 장 키 불일치(`lib/human-design/report-plan.js` chartSlotFor와 `worker/lib/human-design-report-contract.js` 키 일치), WebKit SVG 렌더링 실패.
- 미확인 표면: `/human-design/` 로그인 + 저장 프로필(LivingGuide가 차트 위에 열림), `/human-design/report/` 리더(ChartFigure IntersectionObserver 지연 마운트), 운명 해부 HD 레이어(`js/core/saju/destiny-anatomy/render.js` bodyHtml·hdGraph).

## 작업 규칙과 함정
- 브랜치·PR 없이 워크트리 → main에 plain `git merge` → push한다. 커밋은 작게 나눈다(수정 / 가드 / 디자인).
- 과금 LLM을 호출하지 않는다. 화면 검증은 전부 route 목으로 한다.
- 스크린샷은 메인 세션에서 읽지 않고 visual-checker 에이전트로 판정한다.
- `__tests__/ui`는 node --test로 돌린다. 새 가드는 변이(수정을 되돌리면 실패)로 문다는 것을 확인한다.
- 디자인 색은 `--hd-*` 사설 네임스페이스와 `--cd-*` 토큰만 쓴다. `dark:`·`prefers-color-scheme`·새 하드코딩 팔레트는 쓰지 않는다(design-canon §4).
- Toss 포트(`apps/toss/src/HumanDesign*`)는 범위 밖이다. 보고만 한다.

## 설계
- 수정 원칙: **차트가 곧 결과인 서비스(휴먼디자인)의 바디그래프는 접지 않는다.** human-design 분기에서 BodyGraph를 본문 위에 펼쳐 두고, 숫자 표(SavedFacts)만 근거 상자에 남긴다. 다른 family의 answer-first 정책은 유지한다. `lib/result-layout.ts` 주석에 이 예외를 적는다.
- UI 방향(동양×미래): 한지 결 바탕에 먹선과 금박 선. 별자리처럼 빛나는 채널, 미세 격자, 발광 센터. 오방색은 센터 강조로만 절제해서 쓴다. 바디그래프를 결과 상단 히어로로 키운다.
  - 성공 기준: 440px 첫 화면에 타입명과 바디그래프가 함께 보인다. 미정의 센터·비활성 채널 대비 ≥3:1. 본문 대비 4.5:1. 탭 44px. 가로 넘침 없음. reduced-motion이면 정지.
  - 대상 파일: `app/human-design/human-design.module.css`, `app/human-design/_components/bodygraph.module.css`, `app/human-design/HumanDesignClient.tsx`(순서만).
  - 계산 계약, 결제 동선, SEO 메타는 바꾸지 않는다.

## 단계
- [x] 1. 재현 확정: 워크트리 dev 서버 + WebKit 440px + route 목으로 4개 표면(records HD 리포트, /human-design/ 로그인+프로필, /human-design/report/, 운명 해부)을 측정하고 visual-checker로 판정한다. 재현된 표면만 고친다. → **결과:** records(source=human-design)에서 재현(378노드 SVG가 닫힌 "계산 근거 확인하기" 안·본문 뒤). 나머지 3표면은 정적 확인: 접힘 없음(운명 해부 바디도 details 밖).
- [x] 2. 수정: SavedServiceReading human-design 분기에서 바디그래프를 펼쳐 상단에 둔다(+ 재현된 다른 HD 표면). check:fast 실행 → 커밋. → `0d63f468a3`(SavedHumanDesignGraph 분리, 숫자 표만 근거 상자). 수정 후 y=307·h=704 펼침, visual-checker 통과.
- [x] 3. 회귀 방지: `__tests__/ui/`에 테스트를 둔다(이웃 `human-design-records-pdf.test.mjs` 패턴). 기록 리더의 BodyGraph가 ResultReference 밖에 있는지, /human-design/ 결과와 리포트 ChartFigure의 BodyGraph 마운트가 유지되는지 본다. 변이 확인 → 커밋. → `f938e044d6` `__tests__/ui/human-design-records-graph.test.mjs`(3 pass, 수정 되돌린 변이에서 1 fail).
- [x] 4. 타 서비스 점검: records family별(타로 카드, 자미두수, 점성 휠, 베딕, 사주, 지오맨시)과 운명 해부, 영냥이 FreeFortune에서 결과 이미지가 접히거나 0px이거나 깨진 img인지 본다. 명반·근거 표가 접힌 것은 11-07 정책이라 결함이 아니다. 점검표를 남긴다. → 정적 점검: ResultReference 사용처 14곳(astrology aside·compass·fusion·karma·life-book·love·new-year·sukuyo·vedic·AnalysisBasisPanel·PaidResultImageGuide·tea·destiny-bias·records)은 모두 근거 표·사주표(정책대로). 보관함 타로·celestial 카드는 펼침. **미실행:** 런타임 깨진 img·0px 전수 점검.
- [x] 5. HD UI 고급화: design-canon·DESIGN.md §7·§9·`.impeccable/surfaces/human-design-light-chart.md`를 읽는다 → 방향을 한 줄 공유 → 구현 → impeccable critique·audit·polish → 전후 캡처(WebKit 440px·데스크톱)를 visual-checker로 판정 → 커밋. → `f659752acc`. 실측(mock): 모바일 h1 98·svg 161(전 371·842), 데스크톱 svg 94(전 344), 넘침 없음, reduce 시 애니메이션 0, 비활성 배선 3.6:1·미정의 테두리 4.1:1. LivingGuide는 차트 뒤로 옮김(의도). impeccable 스킬 critique·audit은 생략하고 저장 훅과 실측·visual 판정으로 대신함. 금빛 글로우는 육안상 약함.
- [x] 6. `npm run check:pre-push` → main 머지·push → main CI 1회 확인 → 운영 dispatch(위 승인 조건) → 운영 화면 확인. → main 072ccbce66 push, pre-push PASS, CI 통과. 사용자가 범위 재승인 2회(2026-12-18 "응 포함해서 운영 배포해줘", "응 최신 main으로 운영 배포해줘" = 7324b66d05). 옆 세션이 07:18Z에 7324b66d05를 production으로 릴리스(run 50246968263 성공) — 이 작업 전부 포함, 그래서 따로 dispatch 하지 않음. 운영 CSS에 새 토큰 확인.
- [x] 7. 정리: 이 문서를 `status: done`으로 닫는다. 다른 체크아웃에서 `npm run worktree:remove -- <워크트리 경로>`를 실행한다. 스크래치를 삭제한다. → dev 서버 종료, .tmp 삭제, 이 문서 done, 워크트리 배수.

## 남은 일 (후속 과제, 이번 범위 밖)
- 실화면 전수 점검(깨진 img·0px 결과 이미지)은 하지 않았다. 정적 점검만 했다.
- 금빛 글로우(정의 센터·완성 채널)는 육안상 약하다. 강화할지는 별도 디자인 판단.
- 보관함 화면 하단 쿠키 배너가 바디그래프 가운데를 가린다(기존 동작).
- impeccable critique·audit 스킬은 돌리지 않았다(실측·visual 판정으로 대신).
- Toss 포트(`apps/toss/src/HumanDesign*`)는 이번 디자인이 적용되지 않았다.
