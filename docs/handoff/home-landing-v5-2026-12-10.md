---
status: done
updated: 2026-12-10
next: 완료 — 운영 a79e6c3c89 배포·검증 끝(후속: B단계 PDF 차트, 초융합 가격 불일치, 쿠키 배너가 390 첫 화면 가림)
---

# 공용 홈 `/` 랜딩 v5 구현 인수인계

## 첫 행동
1. `cd D:\Development\codedestiny-worktrees\home-landing-v5-20261210-080916` 후 `git log --oneline -5` 로 아래 SHA 를 확인한다.
2. 아래 단계 체크박스에서 처음으로 비어 있는 단계부터 이어서 진행한다.

## 지금 상태
- 워크트리: `D:\Development\codedestiny-worktrees\home-landing-v5-20261210-080916`
- 브랜치: `wt/home-landing-v5-20261210-080916` (base `cd755d72f5`, origin/main 2026-12-10)
- 커밋: cff6184092 handoff · af74f0e6ed feat(home) · 489d5ac836 docs(design) · f27bb1a98d chore(sitemap) · 96101ef7e3 chore(public) · c8b1615c51 handoff · 7e0503d644 chore(fonts) · 19dfb59719 fix(home) · (v2) 1df2e9c1bb test(home) · fd005502b1 feat(home) · c9d763d843 fix(home) 카드 띠 정렬 · docs(handoff) 이 문서
- push 안 함. 루트 체크아웃(`d:\Development\code-destiny`)에는 다른 세션의 미커밋 파일이 있으니 건드리지 않는다.

## 승인 상태
- 계획: `C:\Users\user\.claude\plans\pasted-content-id-1de1-steady-hellman-of-feccb74c-f670-4da8-ba6d-961e02879ade.md`
- 사용자 최종 승인 2026-12-10 원문: "승인할게 운영에 반영해".
- 배포 승인: main ff 머지 → push → `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production` (pages_only·allow_redeploy false, target_sha 비움). dispatch 직전 main 에 다른 세션 커밋이 있으면 범위를 다시 묻는다. 이 워크트리 에이전트는 push·배포를 하지 않는다(코디네이터 몫).
- 추가 요청 2026-12-10(원문): "연이는 \"꿀꿀, 천천히 고르세요\"라고 했고, 영냥이는 \"흥, 기다려 줄게\"라고 했어요. 이런 문구는 넣지말아주도록하고 좀 더 상세페이지처럼 각 운세별 결과에 대한 디테일함을 보여주도록해줘 하나의 리포트처럼 가능하고 보관함에서 볼 수 있다는 것도 추가해줘"
- 추가 요청 2026-12-10(원문): "디자인도 최고의 UI/UX 디자이너로서 더 개선되어야할것 같다"
- 사용자 피드백 2026-12-10(원문): "폰트 색상 가독성이 좋지 못한 문제가 있고 별점이 세로로 나오는데 가로로 나와야하며, 디자인이 많이 아쉬운데 고급스러운 랜딩 페이지 느낌으로 개선해줄 계획을 세운 이후에 진행해줘" → v2 진행(아래 3-7). 머지·배포 전에 사용자 검수를 받는다.

## 작업 규칙과 함정
- 테스트를 고쳐 통과시키지 않는다. '적중'·보장 표현 금지('미리 짚은'만). 후기 문장 편집 금지.
- 앱 분기(IS_APP_BUILD), 메타데이터·JSON-LD·brand-facts·consent slot·LegacyHomeEntry·푸터는 그대로.
- `__tests__/ui/home-moonlit-entry-card.test.mjs`: page.js 에서 `className={styles.entryChoiceNote}` 가 `{!IS_APP_BUILD && <HomeMoonlitEntry />}` 보다 앞, 그 뒤 `<PopularTop5 />`.
- `scripts/design/verify-home-entry-locale.cjs`(수동 스크립트, CI 미배선)는 `#webServiceTitle` 텍스트를 옛 H1 로 고정한다 → H1 문구 변경에 맞춰 기대값만 갱신.
- 홈 CSS 는 빌드 뒤 `scripts/optimize-next-home-styles.mjs` 가 첫 HTML 의 클래스·글자로 줄인다. 하이드레이션 뒤 그려지는 후기는 `.cd-public-reviews` 선행 클래스로 살아남는다.
- 세리프(`styles/fonts-serif.css`)는 R2 청크 다운로드가 많아 LCP 대역을 잠식할 수 있다 → 홈에서는 display/body 서체만 쓴다.
- 결과 표·차트는 실제 결과 화면 컴포넌트가 있는 것만 적는다(신년운세·인생의 책 SajuPillarTable, 초융합 FusionCouncil 합의표, 영냥이 NatalChartTable·오행 분포·ZiweiReadingChart·Wheel·타로 카드). PDF 표·차트 보강(B단계)은 범위 밖.

- `npm run perf:lcp-budget` 은 옛 정적 셸 히어로(#cdhTitle)를 찾다 실패한다(Next `/` 에 해당 요소 없음) → 전후 비교는 `npm run perf:home -- --runs=3 --preset=mobile`(dist 로컬)로 했다. before: Perf 60, LCP(sim) 6696ms, CLS 0.170, HTML 15KB, 첫 CSS 164KB, 총 1278KB, LCP 요소 = .page 꽃무늬 배경 div(H1 아님).
- app/** 소스를 고칠 때마다 sitemap 원장 서명이 바뀐다 → 커밋 전 `npm run sitemap:generate`.
- `verify:analytics-events` ⑫: app/components 에서 /fusion-fortune 으로 나가는 파일은 분류표에 있어야 한다 → HomeLandingSections 구역에 data-cd-cross-sell="/" + 표 등록.
- 기존 실패(이번 변경과 무관): `__tests__/ui/home-service-separation.test.cjs` 2번째 테스트(index.html 정적 셸 순서, 12 !== 4)는 base cd755d72f5 에서도 index.html 미변경 상태로 실패.

## 설계
- `app/components/HomeLandingSections.tsx`(서버 컴포넌트) + `app/components/home-landing.module.css`: 첫 화면(H1 `#webServiceTitle`) → 만든 사람 → 실제 이용자 후기(HomePublicReviews ×2) → 연이는 넓게 → 영냥이는 깊게 → 운세별 리포트(<details>, 목차·표/차트·예시 문장·보관함) → 가볍게 먼저.
- page.js 웹 분기: 위 컴포넌트 → 카드 구역(`#home-cards`, 기존 카드 마크업 유지, 문구만 교체) → entryChoiceNote → entryTrust → HomeMoonlitEntry → TOP5 → 위젯 → 푸터.

## 단계
- [x] 2-1 구현 + check:fast(critical, jest 538 suites pass) + 커밋 af74f0e6ed
- [x] 2-2 홈 글리프 서브셋 갱신(7e0503d644, `py -3 scripts/design/subset-next-home-fonts.py dist <PretendardVariable.woff2>`, 폰트 +73KB) + CONTEXT_AUDIT·design-canon 기록(489d5ac836)
- [x] 3-1 홈 테스트·check:fast(critical, 538 suites/9666 pass)·빌드(verify-home-identity OK, 첫 CSS 973720→222114B)
- [x] 3-2 Playwright 320/390/430/1440: 가로 넘침 0·깨진 이미지 0·콘솔 오류 0·후기 렌더(2/3), 클릭→/ggulggul/·Enter→/yeongnyangi/·뒤로→/, focus-visible 2px 샴페인 링 + -10px, hover -12px, reduced-motion transition 0s
- [x] 3-3 perf:home mobile 3회 중앙값(perf:lcp-budget 은 #cdhTitle 고정이라 사용 불가): Perf 60→61, FCP 4055→3081ms, LCP 6696→5631ms, TBT 21→26ms, CLS 0.170→0.238(최대 0.347), 요청 108→100, 전송 1278→981KB. LCP 요소는 전후 모두 .page 꽃무늬 배경 div.
- [x] 3-4 SEO: title·description·canonical·robots·JSON-LD 4개 소스 diff 0(hreflang 0 은 base 와 동일), H1 1개(#webServiceTitle), H2 15, 내부 링크 62, img 24개 alt 누락 0. sitemap 원장 갱신.
- [x] 3-5 캡처(scratchpad\impl-shots before/after1/after) + visual-checker 2회. 2회차: 지적 9건 중 7 FIXED, '·' 줄머리는 이후 수정, 리포트 h4 는 rose(165,46,84)/pearl 측정으로 AA. 전체 캡처의 빈 이미지는 빠른 스크롤 캡처 착시(천천히 스크롤 시 미완료 0).
- [x] 3-6 check:pre-push (커밋된 트리, exit 0 — sitemap:check·seo-entity-registry·repo-hygiene PASS)

- [x] 3-7 v2(사용자 피드백 반영). 근본 원인과 결과:
  - 별점 세로: 운영 홈의 첫 CSS 축소(optimize-next-home-styles)가 하이드레이션 뒤 그려지는 `.cd-public-reviews__stars{display:inline-flex}` 를 버리고, Tailwind preflight `svg{display:block}` 만 남아 첫 탭 전까지 별 5개가 세로로 쌓였다(운영 현재 상태). 19dfb59719 의 허용 목록이 고쳤고, v2 에서 회귀 테스트(`__tests__/ui/next-home-critical-styles.test.mjs` 4번째, 변이 시 실패 확인)와 랜딩 범위의 가로 한 줄 규칙을 더했다. JS 끔 상태에는 별이 없다(셸만). 실측: 390·1440 의 / 후기 5장, /yeongnyangi/ 3장 모두 1줄(전체 시트 비활성 상태).
  - 가독성: 대비는 이미 AA 였고(이전 측정 최저 3.7 은 화살표 글리프), 체감 원인은 11–13px 보조 글자·장미색 링크(6.6:1)·상자 겹침·배경 교대였다. v2: 글자는 단색 면 위에만, 본문 16–18px/1.7–1.8, 보조 14–15px, 링크는 잉크색+금빛 밑줄, 금빛은 선에만.
  - 대비(픽셀 실측, 글자 숨김 배경 위 p5, 390/1440 동일) 구역 최저 before→after: 히어로 10.25→11.3 · 만든 사람 13.31(밤)→본문 7 이상(24px 인용구만 6.62) · 후기 머리 5.74→7.25 · 연이 후기 패널 4.86→7.37 · 영냥이 패널 9.04→10.25 · 연이는 넓게 6.62→13.31 · 영냥이는 깊게 8.92→10.25 · 리포트 6.62→7.25 · 무료 3.7→7.25 · 카드 띠 6.26→6.19(13px 브랜드 줄). 기준(16px 이상 7, 미만 4.5, 큰 글자 3) 미달 0. 측정 도구: scratchpad `v2/measure.cjs`(fullPage 대신 3000px 뷰포트 조각 캡처 — fullPage·smooth scroll·oklab 색 파싱이 가짜 1:1 값을 만들었다).
  - 디자인: 밤 플럼 히어로 → 펄(만든 사람·후기) → 밤(연이) → 남색(영냥이) → 펄(리포트·무료) → 밤(카드). 구역마다 금빛 선+머리말, 리포트는 번호 차례(썸네일 제거), 후기 패널은 상자 안 상자 제거·1440 높이 맞춤, 카드 띠 좌우를 랜딩 열(1440 에서 x=172)에 맞춤.
  - 검증: check:fast(critical, 538 suites/9666 pass) · 홈 UI node 테스트(기존 실패 home-service-separation 2번째만) · build(verify-home-identity OK, 첫 CSS 222114→226903B) · Playwright 320/390/430/1440 가로 넘침·잘림·깨진 이미지·콘솔 오류 0, 클릭→/ggulggul/·Enter→/yeongnyangi/·뒤로→/, focus-visible, reduced-motion 0s · visual-checker HIGH 0.
  - perf:home mobile 3회 중앙값(v1 → v2): Perf 61→73, FCP 3081→3080ms, LCP 5631→5630ms(요소는 여전히 .page 꽃무늬 배경 div), TBT 26→25ms, CLS 0.238→0.015, 요청 100→97, 총 981→987KB.
  - 함정: 빌드가 rss.xml 4개를 다시 쓴다(인사이트 원문과 커밋본 차이, 이 작업과 무관) → 커밋 전 `git checkout --` 로 되돌렸다. 폰트 서브셋 재생성 시 yeongnyangi 서브셋만 바뀌어(이 작업과 무관) 되돌렸고, 홈(entry) 서브셋은 변화 없음.

## 남은 위험(후속)
- 1440 후기 패널 높이를 맞춰 연이 쪽(후기 2장) 패널 안에 약 280px 빈 칸이 생긴다(의도된 균형, 후기가 3장이 되면 사라짐).
- 390 첫 화면 아래쪽은 쿠키 배너(범위 밖)가 영냥이 항목을 가린다.
- /ggulggul/ 진입 뒤 뒤로 가기 1회는 /ggulggul/ 에 머문다(기존 셸 동작, v1 부터 동일).
- CLS 는 v2 에서 0.015 로 내려갔다(히어로 두 갈래 목록을 상자 없는 선 목록으로 바꾼 뒤). 웹폰트 swap 의 metric fallback 은 여전히 별도 과제.
- 폰트 서브셋 +73KB(글자 수 증가). 첫 CSS +54KB(167661→222114B).
- `scripts/optimize-next-home-styles.mjs`: 후기 시트(cd-public-reviews_*·cd-review-feature·cd-review-destination)를 첫 CSS 에 남기도록 변경 — 기존 홈 후기에도 적용됨(이전엔 첫 탭 전 별점이 세로로 쌓였음).
- `--yn-*` 토큰은 `:where(.ynOriginal,[data-yn-night])` 스코프라 홈 랜딩의 영냥이 구역에 data-yn-night 를 붙였다.

## 완료 (2026-12-10)
- main a79e6c3c89 push, production run 48492516207 success. /version.json·/api/version 모두 a79e6c3c89.
- 운영 / 검증: H1 1개, 390·1440 넘침 0, 별점 5개 1줄, 두 카드 이동·뒤로 가기 / 복귀.
