---
status: in-progress
updated: 2026-12-10
next: 코디네이터 — 워크트리 브랜치를 main 에 ff 머지 → sync:public 재확인 → push → production dispatch → 워크트리 배수 후 이 문서 status done
---

# 공용 홈 `/` 랜딩 v5 구현 인수인계

## 첫 행동
1. `cd D:\Development\codedestiny-worktrees\home-landing-v5-20261210-080916` 후 `git log --oneline -5` 로 아래 SHA 를 확인한다.
2. 아래 단계 체크박스에서 처음으로 비어 있는 단계부터 이어서 진행한다.

## 지금 상태
- 워크트리: `D:\Development\codedestiny-worktrees\home-landing-v5-20261210-080916`
- 브랜치: `wt/home-landing-v5-20261210-080916` (base `cd755d72f5`, origin/main 2026-12-10)
- 커밋: cff6184092 handoff · af74f0e6ed feat(home) · 489d5ac836 docs(design) · f27bb1a98d chore(sitemap) · 96101ef7e3 chore(public) · c8b1615c51 handoff · 7e0503d644 chore(fonts) · 19dfb59719 fix(home)
- push 안 함. 루트 체크아웃(`d:\Development\code-destiny`)에는 다른 세션의 미커밋 파일이 있으니 건드리지 않는다.

## 승인 상태
- 계획: `C:\Users\user\.claude\plans\pasted-content-id-1de1-steady-hellman-of-feccb74c-f670-4da8-ba6d-961e02879ade.md`
- 사용자 최종 승인 2026-12-10 원문: "승인할게 운영에 반영해".
- 배포 승인: main ff 머지 → push → `gh workflow run cloudflare-pages-deploy.yml --ref main -f mode=production` (pages_only·allow_redeploy false, target_sha 비움). dispatch 직전 main 에 다른 세션 커밋이 있으면 범위를 다시 묻는다. 이 워크트리 에이전트는 push·배포를 하지 않는다(코디네이터 몫).
- 추가 요청 2026-12-10(원문): "연이는 \"꿀꿀, 천천히 고르세요\"라고 했고, 영냥이는 \"흥, 기다려 줄게\"라고 했어요. 이런 문구는 넣지말아주도록하고 좀 더 상세페이지처럼 각 운세별 결과에 대한 디테일함을 보여주도록해줘 하나의 리포트처럼 가능하고 보관함에서 볼 수 있다는 것도 추가해줘"
- 추가 요청 2026-12-10(원문): "디자인도 최고의 UI/UX 디자이너로서 더 개선되어야할것 같다"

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

## 남은 위험(후속)
- CLS 0.238: 원인은 기존과 같은 웹폰트 swap(Lighthouse '웹 폰트 로드'), 이동 요소는 히어로 두 갈래 목록. 근본 해결은 CodeDestinyBody/Rounded 의 metric 맞춘 fallback(@font-face size-adjust·ascent-override) — 전역 폰트 변경이라 별도 작업.
- 폰트 서브셋 +73KB(글자 수 증가). 첫 CSS +54KB(167661→222114B).
- `scripts/optimize-next-home-styles.mjs`: 후기 시트(cd-public-reviews_*·cd-review-feature·cd-review-destination)를 첫 CSS 에 남기도록 변경 — 기존 홈 후기에도 적용됨(이전엔 첫 탭 전 별점이 세로로 쌓였음).
- `--yn-*` 토큰은 `:where(.ynOriginal,[data-yn-night])` 스코프라 홈 랜딩의 영냥이 구역에 data-yn-night 를 붙였다.
