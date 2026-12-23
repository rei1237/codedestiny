# 07 — 모바일 성능·접근성 기준선 (Phase 0)

측정일 2026-12-23 17:24~17:38 KST. 읽기 전용 진단이며 레포 파일은 건드리지 않았다.

## 0. 한눈에

- 랩(Lighthouse 시뮬레이션) 기준으로 5개 페이지 모두 LCP 예산 2.5초를 크게 넘는다(중앙값 11.1~17.4초). CLS 는 5개 모두 예산 안(0.000~0.024). TBT 는 405~773ms 다.
- 같은 회차의 **무스로틀 관측 LCP 는 2.0~3.3초**다. 시뮬 값과 5~7배 차이가 나며, 레포는 이 차이를 이미 "루브릭 문제"로 확정해 두었다(3절). 시뮬 LCP 를 그대로 개편 목표로 삼으면 기각된 대공사를 다시 열게 된다.
- 필드 데이터(INP 포함)는 **미실측**이다. 키 없는 PSI 는 429 였고, 레포 기록상 이 사이트는 CrUX 표본이 없다.
- 접근성: Lighthouse 점수 95~100. 미달은 `/love-secret-ai/` 대비 63건(검증 필요), 홈 대비 2건, `/ggulggul/` 터치 타깃 7건, `/yeongnyangi/` aria-controls 16건.

## 1. 측정 환경

| 항목 | 값 |
|---|---|
| 도구 | Lighthouse 13.1.0 CLI (`node_modules/lighthouse/cli/index.js`), Chrome 159 headless(new), 로컬 설치 Chrome |
| 명령 | `node <lh> <url> --only-categories=performance,accessibility --form-factor=mobile --output=json --output-path=… --chrome-flags="--headless=new" --quiet` |
| 에뮬레이션 | 모바일 기본(Moto G Power 급 화면), throttlingMethod=simulate, RTT 150ms, 1,638kbps, CPU 4x |
| 횟수 | URL 당 3회, 5개 URL 을 라운드로빈으로 순차 실행(동시 실행 없음), 매회 새 프로필 |
| 대상 | 운영 `https://code-destiny.com` (`lib/brand/brand-facts.mjs:34`) |
| 위치 | 개발 PC, `cdn-cgi/trace` 가 `loc=KR colo=SEA` (한국 요청이 시애틀 엣지로 감) |
| 기기 부하 | benchmarkIndex 1,657~3,214 로 회차마다 흔들림. 같은 PC 에서 다른 에이전트 세션이 돌고 있었다 |
| 실행 스크립트 | `D:\Development\Temp\claude\s\045311841507\scratchpad\audit\run-lh.sh`, 집계 `…\audit\extract.mjs` |

상담 상세 2개를 고른 이유: `docs/ROUTE_MAP.md:27-28` 의 `/life-book-ai`(인생의 책)와 `/love-secret-ai`(연애 비책). 프로젝트 스킬 `signature-detail` 이 대표 상담 3종으로 꼽는 것 중 둘이고, 같은 `PremiumConsultationIntro` 템플릿을 쓰므로 템플릿 공통 비용과 상품별 차이를 함께 볼 수 있다.

Lighthouse 종료 시 chrome-launcher 가 임시 프로필 삭제에서 스택을 찍었지만(Windows 임시 폴더 정리 오류) 15회 모두 exit 0, runtimeError 없음, JSON 정상이다.

## 2. 페이지별 실측

값은 "중앙값 [1회, 2회, 3회]". 시간은 ms. LCP·FCP·SI·TBT 는 **시뮬레이션 값**이다. TBT 는 INP 의 랩 대리 지표이며 INP 자체가 아니다.

### 2-1 홈 `/`

| 지표 | 실측 | 예산 | 판정 |
|---|---|---|---|
| LCP (시뮬) | 11,089 [13,378 / 11,089 / 7,319] | 2,500 | 미달 |
| LCP (무스로틀 관측) | 2,379 [2,379 / 2,278 / 2,464] | 2,500 | 참고값(스로틀 없음) |
| CLS | 0.000 [0.0016 / 0 / 0] | 0.1 | 통과 |
| TBT | 513 [513 / 431 / 583] | INP 200 의 대리 | 예산 없음, 높은 편 |
| FCP | 3,880 [3,880 / 4,239 / 2,824] | — | — |
| Speed Index | 5,527 [5,527 / 5,763 / 5,404] | — | — |
| 총 전송 | 1,594KB, 요청 103개 | — | — |
| 성능 점수 | 50 / 51 / 53 | — | — |

- LCP 요소: `section#home-cards > div.home-landing_garden__vRDr2` (텍스트 블록, 3회 동일). 관측 분해: TTFB 301~781, 로드 지연 517~892, 로드 438 이하, 렌더 지연 676~878.
- 전송 구성: Script 822KB, Font 241KB, Image 141KB, CSS 57KB. 최대 단일 자원은 gtag 196KB, 홈 폰트 2개 211KB.
- 메인 스레드(1회차): Script Evaluation 1,585, Style & Layout 1,402.

### 2-2 꿀꿀 메인 `/ggulggul/`

| 지표 | 실측 | 예산 | 판정 |
|---|---|---|---|
| LCP (시뮬) | 16,223 [16,544 / 16,223 / 15,247] | 2,500 | 미달 |
| LCP (무스로틀 관측) | 2,430 [2,430 / 2,016 / 2,840] | 2,500 | 참고값 |
| CLS | 0.0084 [0 / 0.0084 / 0.0084] | 0.1 | 통과 |
| TBT | 405 [405 / 331 / 2,321] | — | 3회차가 튐(기기 부하 추정) |
| FCP | 7,771 [7,771 / 10,031 / 6,976] | — | — |
| Speed Index | 9,279 | — | — |
| 총 전송 | 3,410KB, 요청 246개 | — | 5개 중 최대 |
| 성능 점수 | 47 / 48 / 28 | — | — |

- LCP 요소: `div.yh-hero > picture.yh-garden-picture > img` (`/images/home/illustrated/yeoni-moon-garden-640.webp`), 3회 동일.
- 전송 구성: Script 1,384KB, Font 620KB, Image 399KB, CSS 295KB, 문서 211KB(전송 기준).
- 메인 스레드(1회차): Style & Layout 3,161 이 1위. 기존 문서의 확정 병목과 같은 방향이다.

### 2-3 영냥이 `/yeongnyangi/`

| 지표 | 실측 | 예산 | 판정 |
|---|---|---|---|
| LCP (시뮬) | 11,969 [11,501 / 11,969 / 14,847] | 2,500 | 미달 |
| LCP (무스로틀 관측) | 2,187 [1,877 / 2,187 / 2,724] | 2,500 | 참고값 |
| CLS | 0.0239 [0.0239 / 0.0002 / 0.0242] | 0.1 | 통과 |
| TBT | 561 [248 / 611 / 561] | — | — |
| FCP | 7,008 | — | — |
| Speed Index | 7,008 | — | — |
| 총 전송 | 2,378KB, 요청 138개 | — | — |
| 성능 점수 | 54 / 43 / 44 | — | — |

- LCP 요소: `section.night-hero_hero > picture.night-hero_room > img` (`consultation-room-mobile…`), 3회 동일.
- CLS 기여 노드(1회차): `night-hero_copy` 안쪽 블록, 헤더 `div.session-controls`.
- 전송 구성: Script 1,055KB, Font 454KB, Image 429KB.

### 2-4 연애 비책 `/love-secret-ai/`

| 지표 | 실측 | 예산 | 판정 |
|---|---|---|---|
| LCP (시뮬) | 17,425 [18,856 / 17,425 / 17,034] | 2,500 | 미달, 5개 중 최악 |
| LCP (무스로틀 관측) | 2,873 [2,706 / 3,329 / 2,873] | 2,500 | 무스로틀에서도 초과 |
| CLS | 0.000 | 0.1 | 통과 |
| TBT | 773 [178 / 815 / 773] | — | 5개 중 최대 |
| FCP | 5,836 | — | — |
| Speed Index | 6,684 | — | — |
| 총 전송 | 2,271KB, 요청 161개 | — | — |
| 성능 점수 | 57 / 39 / 41 | — | — |

- LCP 요소: `header.PremiumConsultationIntro_hero > div.ConsultationScene_roomFrame > img` (`/images/consultation-rooms/love.webp`).
- 이 페이지의 LCP 이미지는 **로드 지연이 1,195~1,873ms** 다. 같은 템플릿인 인생의 책은 20~569ms 다. 인생의 책 쪽 `<img>` 스니펫에는 `loading="eager" fetchpriority="high"` 가 보이고, 연애 비책 쪽 스니펫 앞부분에는 보이지 않는다(스니펫이 120자에서 잘려 뒤쪽 속성은 확인하지 못했다 — 코드 확인 필요).
- 메인 스레드(1회차): Style & Layout 7,537, Rendering 3,075. 5개 중 가장 무겁다.
- 전송 구성: Script 898KB, **Font 769KB**, CSS 301KB, Image 212KB.

### 2-5 인생의 책 `/life-book-ai/`

| 지표 | 실측 | 예산 | 판정 |
|---|---|---|---|
| LCP (시뮬) | 15,904 [16,068 / 15,904 / 15,688] | 2,500 | 미달 |
| LCP (무스로틀 관측) | 2,291 [2,316 / 2,291 / 2,202] | 2,500 | 참고값 |
| CLS | 0.000 [0 / 0 / 0.0761] | 0.1 | 통과(3회차만 0.076) |
| TBT | 508 [353 / 508 / 1,168] | — | — |
| FCP | 11,321 [11,899 / 11,321 / 4,605] | — | — |
| Speed Index | 11,321 | — | — |
| 총 전송 | 2,255KB, 요청 145개 | — | — |
| 성능 점수 | 47 / 43 / 37 | — | — |

- LCP 요소: `div.ConsultationScene_scene > img` (`/images/consultation-rooms/yun.webp`).
- 전송 구성: Script 878KB, **Font 754KB**, CSS 299KB, Fetch 237KB(`/i18n/ko.json` 226KB 가 최대 단일 자원).
- 메인 스레드(1회차): Style & Layout 5,124.

### 2-6 필드 데이터

| 시도 | 결과 |
|---|---|
| PSI 공개 API 키 없이 1회 (17:27:30) | `429 Quota exceeded … 'Queries per day'` — **미실측** |
| CrUX | 시도하지 않음(키 필요). 레포 기록: 8개 조합 전부 `404 chrome ux report data not found` (2026-08-28) |

INP 는 이번에 실측하지 못했다. 레포에 남은 필드 값은 3절 표의 Cloudflare Web Analytics 수치뿐이다.

## 3. 기존 문서의 확정 사실 (인용, 재실험하지 않음)

경로는 워크트리 기준 `docs/…`. `memory/…` 는 `C:\Users\user\.claude\projects\d--Development-code-destiny\memory\`.

### 3-1 확정 병목

1. **시뮬 LCP 와 관측 LCP 는 다른 것을 잰다.** "simulated 9,462 vs observed 1,272; 코드 레버 없음" (memory/perf-and-visual-measurement-pitfalls.md:17), `handoff/home-ux-audit-2026-09-01.md:203`. `/saju/` 는 "시뮬 LCP 7.7초는 첫 페인트 전 JS 몫, 체감 2.7초는 CSS 몫" (memory/lantern-lcp-pulls-in-pre-paint-js.md). 이번 실측도 같은 모양이다(시뮬 11~17초, 관측 2.0~3.3초).
2. **홈 LCP 는 회선 예산에 묶여 있다.** "1.6Mbps = 200KB/s 에서 465KB 는 그 전송만으로 2,327ms … 홈 LCP 는 대역폭에 묶여 있고" (`handoff/home-lcp-inp-2026-08-28.md:469-470`). "부팅 게이트는 LCP 의 원인이 아니다" (같은 파일 :91).
3. **셸(`/ggulggul/`)의 주 비용은 Style & Layout.** "실질 병목은 `Style & Layout 5,439ms`" (`handoff/mobile-home-perf.md:20`). "병목은 JS 바이트가 아니라 강제 동기 레이아웃 횟수 … Style & Layout 2,915ms vs Script Evaluation 718ms" (`handoff/home-ux-audit-2026-09-01.md:193-195`). "인라인 `<style>` 85블록이 645.8KB(52.4%)" (같은 파일 :175).
4. **App Router 라우트의 체감 지연은 전역 CSS.** 스로틀 실측에서 "CSS 다운로드 ~1.2초 + 처리 ~0.4–0.8초 — 대부분" (`handoff/global-css-render-blocking-2026-09-17.md:155`). 시뮬에서는 Next 청크·`/js/core`·gtag(171KB)·ko.json(br 132KB)이 LCP 선행 조건으로 잡힌다(같은 파일 :112-125).
5. **셸 INP.** "`activateNavItem` … 519~542ms … 탭 한 번에 2회 호출", "탭 구간 Layout 429ms 중 317ms(74%)가 한 지점 … `openOverlay`" (`handoff/home-lcp-inp-2026-08-28.md:666-703`). "랩은 '사용자가 실제로 누르는 순간'을 잡지 못한다 … 필드가 정본이다" (`handoff/inp-round3-2026-08-16.md:103-105`).
6. **셸 CLS 는 늦은 CSS·늦은 DOM 주입에서 나온다.** "확정 레이아웃 규칙이 그 요소의 마크업보다 뒤쪽 행에 있으면 … 그게 곧 CLS … CLS 0.5433" (memory/late-css-blocks-are-cls-in-the-shell.md). 가드 `verify:hero-firstpaint-lock`.
7. **CLS 는 운영에서만 유효.** 같은 커밋이 "스테이징 0, 프로덕션 0.275" (memory/staging-cwv-hides-ad-driven-cls.md, 광고 라우트 한정). 홈 셸은 광고가 없다(memory/home-cls-is-document-weight-not-ads.md).
8. **필드 표본 없음.** CrUX 8개 조합 전부 404, "성능 작업은 SEO 근거로 팔지 말 것. 이탈·체감 과제로 분류한다" (memory/site-has-no-crux-field-data.md).
9. **TTFB 는 엣지 경로가 지배.** 2026-09-27 에 `colo=LAX`, "TTFB 0.5~2.5초 … 코드로 줄일 수 없다" (memory/kr-requests-route-to-lax-edge.md). 오늘은 `colo=SEA` 였고 관측 TTFB 는 301~902ms 였다.

### 3-2 기록된 수치 (비교용)

| 날짜 | 대상·조건 | 값 | 출처 |
|---|---|---|---|
| 08-15 | 운영 홈(당시 셸) 모바일 5회 | 39점, FCP 5,119, LCP 6,696, TBT 1,216, CLS 0.038 | handoff/mobile-home-perf.md:261 |
| 08-31 | 모바일 3회 | LCP 시뮬 5,789 / 관측 2,008, TBT 253, CLS 0.001 | 같은 파일 :17-18 |
| 09-06~07 | 운영 필드(Cloudflare Web Analytics) | LCP P75 1,340 · P90 1,967 · P99 5,252, INP Poor 12%, CLS Poor 5% | handoff/home-perf-cwv-2026-09-07.md:11 |
| 08-16 | 필드 INP(사용자 제공) | moon-hero 2,672 / 하단 내비 1,592 / collection-tab 1,280 | handoff/inp-round3-2026-08-16.md:72-75 |
| 10-08 | `/ggulggul/` 모바일 LH13 3회 | LCP 11.90→13.33초, TBT 1,713→793, CLS 0.0037→0.0157, 32→39점 | context/seo-and-adsense.md:158 |
| 12-11 | 홈 44px 미만 탭 | 0(예외 2개) | design/ggulggul-ux-reorg-audit-2026-12.md:82 |
| 12-11 | 홈 대비 실미달 연이 360/390/430/1280 | 6/6/6/17 | 같은 파일 :93 |
| 12-11 | 홈 CLS | 0(모든 조합) | 같은 파일 :86 |

오늘 `/ggulggul/` 값(LCP 16.2초, TBT 405, CLS 0.008, 47~48점)은 10-08 대비 LCP 가 더 느리고 TBT 는 낮다. 기기·시간대가 달라 추세로 단정하지 않는다.

### 3-3 기각된 시도 (다시 하지 않는다)

| 시도 | 결과 | 출처 |
|---|---|---|
| 이미지 최적화 전반(셸 홈) | "점수 기여 0", "되살리지 말 것" | handoff/mobile-home-perf.md:10, :72 |
| 본문 끝 청크 2개 `defer` | LCP 4,621→5,305, "다시 시도하지 말 것" | 같은 파일 :86-93 |
| `cosmic-main.css` 통째 지연 | "CLS 로 기각" | 같은 파일 :101-105 |
| 정적 CSS 삭제 | "83%가 JS 문자열로 되살아났다" | 같은 파일 :101-105 |
| 인라인 CSS 외부화 | +3,849B | handoff/home-lcp-inp-2026-08-28.md:163-171 |
| `<style>` 를 head 로 모으기 | LCP +240 | 같은 곳 |
| 스타일 블록을 `</body>` 앞 / `</header>` 뒤로 이동 | LCP +1,292 / +1,272, CLS 0.403 / 0.483 | 같은 곳 |
| 스타일 재계산 축소(애니메이션 전면 정지) | INP 656→648, "착수하지 말 것" | 같은 파일 :307-309, :633-648 |
| rAF 로 미루기 | 데스크톱 TBT 246→411, 캐러셀 75.3→203.9ms, "다시 시도하지 마라" | handoff/desktop-perf-2026-08-16.md:258-270, handoff/home-ux-audit-2026-09-01.md:197 |
| 렌더 블로킹 CSS 제거, 미사용 CSS 67KB 제거 | "다시 하지 말 것" 목록 | handoff/app-optimization-remaining-2026-09-02.md:78-80 |
| LCP 문서 구조 개편 | 최선안 −188ms(필요분 약 −5,700ms), 기각 | handoff/home-ux-audit-2026-09-01.md:203 |
| 전역 Tailwind 를 라우트 그룹별로 분할(saju 파일럿) | br −10KB, 유틸리티 순서가 뒤집혀 기각 | handoff/global-css-render-blocking-2026-09-17.md:74-96 |
| 셸 304 불가 원인 재조사 | "다시 찾아 나서지 말 것 — 이미 세 번 틀렸다" | context/delivery-and-ci.md:62 |
| 홈 전체 CSS 지연 | "과거 기각 접근은 반복하지 않는다" | context/seo-and-adsense.md:90 |
| `#dpMasterCard` `min-height:0!important` 되돌리기, 부팅 로고 176px 축소 | 금지 | handoff/home-perf-cwv-2026-09-07.md:35-36 |
| `height:34px` 버튼을 터치 미달로 본 PR #1458 | 실제 48×48, 무효 | handoff/app-optimization-remaining-2026-09-02.md:20 |

### 3-4 예산을 강제하는 스크립트

| 스크립트 | 임계 | 상태 |
|---|---|---|
| `perf:psi:audit` (`scripts/psi-lighthouse-audit.mjs:22-29`) | 점수≥80, TBT≤300, CLS≤0.1, LCP≤2,500, FCP≤1,000, SEO 100, a11y≥90 | `PSI_ENFORCE_THRESHOLDS` 기본 false, API 키 필요, `reports/` 에 기록 — 실행하지 않음 |
| `perf:crux` | 필드 기준 | `.env.local` 의 키 필요 — 실행하지 않음 |
| `perf:home`·`perf:app-route`·`perf:checkout-modal` | — | `dist/` 대상, 신선도 fail-closed — 실행하지 않음 |
| `verify:hero-contrast` (`scripts/verify-hero-contrast.mjs:39-41`) | 차단 3.0, 경고 4.5 | 문서상 "어떤 워크플로에도 배선돼 있지 않다 … 수동 전용" (handoff/inp-round3-2026-08-16.md:317) |
| `verify:tea-house-perf-budget` | var() transform 키프레임 원장 고정 | 정적 가드 |
| `measure:touch-targets`, `measure:shell-css` | 측정 도구 | 게이트 아님 |
| 정책 | "CI 에 새 게이트 금지(사용자 지시)" | handoff/mobile-home-perf.md:285 |

대비·터치 기준 정본: "본문 4.5:1, 큰 글씨·UI 3:1, 반투명 표면은 합성색으로 잰다", "탭 44px, 입력 16px" (`context/design-canon.md:61-62`).

## 4. 접근성 실측 (Lighthouse/axe, 3회 모두 같은 결과)

| 페이지 | 점수 | color-contrast | target-size | label / button-name / link-name / image-alt | 그 외 미달 |
|---|---|---|---|---|---|
| `/` | 97 | 2건 | 통과 | 모두 통과 | label-content-name-mismatch 1 |
| `/ggulggul/` | 97 | 통과 | **7건** | 모두 통과 | label-content-name-mismatch 4 |
| `/yeongnyangi/` | 95 | 통과 | 통과 | 모두 통과 | **aria-valid-attr-value 16**, label-content-name-mismatch 2 |
| `/love-secret-ai/` | 97 | **63건** | 통과 | 통과(label 해당 없음) | label-content-name-mismatch 1 |
| `/life-book-ai/` | 100 | 통과 | 통과 | 모두 통과 | label-content-name-mismatch 1(가중치 0) |

Lighthouse `target-size` 는 WCAG 2.2 의 24px 기준이다. 사용자 예산 44px 은 이 감사로 판정되지 않는다(5절 "확인하지 못한 것").

대표 사례:

1. `/love-secret-ai/` 히어로 — `header.PremiumConsultationIntro_hero … h2` "연애 비책": 글자 `#35262c`, 배경 `#0a0818`, **1.38:1**(큰 글씨 기준 3:1). 같은 블록 `p.product-master-strip_name` 1.38:1, `p.product-master-strip_label` 2.41:1(`#763d53`), 부제 span 2.95:1. 어두운 배경 위에 밝은 테마용 글자색이 놓인 모양이다. 같은 템플릿의 `/life-book-ai/` 는 0건이라 상품별 차이다. **axe 가 배경을 잘못 잡았을 가능성이 있어 픽셀 판정 전에는 확정하지 않는다**(레포 규칙: 합성색·픽셀 기준).
2. `/` — `a.HomeMoonlitEntry_storyLink > span` 및 `small` "연이의 네 컷 웹툰 읽기": `#cdddf7` on `#faf9f7`, **1.3:1**, 13px. 달빛 연화당 카드의 어두운 그림 위 글자일 수 있어 이것도 픽셀 확인이 필요하다.
3. `/ggulggul/` — `header.gk-section-head > a.gk-section-head__link` (연애·나·질문 섹션 3곳, 74×44): 이웃과 겹쳐 안전 영역 지름 6px. 푸터 `a.cd-footer-legal__link` "이용약관"(45×44) 5.6px, `a.pb__revision`(236×44) 15.8px, 푸터 byline 링크 15.6px. 요소 자체 높이는 44px 이지만 서로 겹치거나 붙어 있다.
4. `/yeongnyangi/` — `section#questions … div.QuestionJourney_results > button` 16개: `aria-controls="question-reading"` 이 가리키는 id 가 DOM 에 없다.
5. 공통 — 상담 상세의 `nav.cd-feature-nav > button.cd-yehwa-button` "뒤로", 영냥이 헤더 언어 버튼, `/ggulggul/` 푸터 언어 버튼 3개: 보이는 글자가 접근성 이름에 들어 있지 않다(음성 제어 사용자에게 영향).

### prefers-reduced-motion

`git grep -n 'prefers-reduced-motion'` 결과 1,341줄, 443개 파일(app 159, public 93, styles 49, docs 25, js 24, src 21, 테스트 14, scripts 11, components 8). 대응은 넓게 깔려 있다. 개별 애니메이션이 실제로 멈추는지는 화면에서 확인하지 않았다.

## 5. 개편 시 주의 (근거가 있는 것만)

- **셸(`/ggulggul/`)에서 스타일 블록의 위치를 옮기거나 CSS 를 늦게 싣지 않는다.** 블록 이동은 CLS 0.40~0.48, 늦은 확정 규칙은 CLS 0.54 를 만들었다(3-3, 3-1의 6). 새 섹션은 "최종값을 처음부터" 주고, 마크업 뒤 스크립트로 DOM 을 끼워 넣지 않는다.
- **셸에 매칭 규칙·DOM 을 늘리면 Style & Layout 이 는다.** 오늘도 `/ggulggul/` 메인 스레드 1위가 Style & Layout 3,161ms 다. 상담 상세는 5,124~7,537ms 로 더 높다.
- **첫 화면 그림은 LCP 요소다.** `/ggulggul/`·`/yeongnyangi/`·상세 2개 모두 히어로 `<img>` 가 LCP 다. 그림을 바꾸거나 늘리면 LCP 에 바로 반영된다. 리사이즈 경로는 `/cdn-cgi/image/` 뿐이다(memory/cloudflare-image-resizing-is-the-only-resize-path.md).
- **폰트 전송량이 크다.** 상세 페이지 754~769KB, `/ggulggul/` 620KB. 개편에서 서체·굵기를 더하면 이 숫자가 는다(오늘 실측. 어떤 서체가 첫 화면에 필요한지는 확인하지 않았다).
- **측정 판정 규칙을 따른다.** "5회 중앙값이 베이스라인 min~max 밴드 밖일 때만 개선으로 인정" (`handoff/mobile-home-perf.md:233`). 오늘은 3회라 밴드가 넓다(홈 LCP 7.3~13.4초). CSS 이동은 computed style 대조와 A-vs-A 대조군 없이 판정하지 않는다.
- **CLS 는 운영에서, CPU 스로틀을 걸고 잰다.** 스테이징·무스로틀은 0 으로 나와 오판한다.
- **대비는 토큰이 아니라 합성색·픽셀로 잰다.** impeccable 훅은 대비를 못 잡는다(`context/design-and-ui.md:32, :85`).
- 범위 밖 관찰(보고만): 연애 비책 히어로 이미지의 로드 지연이 인생의 책보다 1.2~1.8초 길다. 우선순위 속성 차이로 보이나 코드로 확인하지 않았다.

## 6. 확인하지 못한 것

- **INP 와 모든 필드 지표** — PSI 429, CrUX 는 키 필요. 미실측.
- **44px 터치 타깃 전수** — Lighthouse 는 24px 기준만 본다. 레포 도구 `measure:touch-targets` 는 실행하지 않았다(소스 미확인, 기존 문서에 "시간 초과" 기록).
- **대비 미달 65건의 실제 여부** — axe 계산값이며 픽셀 판정을 하지 않았다. `/love-secret-ai/` 63건과 홈 2건은 화면 캡처로 확인이 필요하다.
- **스로틀을 건 실측 LCP** — 시뮬(Lantern)과 무스로틀 관측만 있다. CDP 스로틀 실측(레포가 체감 판정에 쓰는 방식)은 하지 않았다.
- **상호작용 뒤 상태** — 첫 로드만 쟀다. 모달·결제창·결과 화면·로그인 상태는 범위 밖이다.
- **연이/네오 테마별, 360·430 너비별** — 기본 테마·Lighthouse 기본 화면 하나만 쟀다.
- **데스크톱** — 요청 범위 밖이라 재지 않았다.
- **reduced-motion 실동작** — 코드 검색 건수만 셌다.
- **기기 부하 통제** — benchmarkIndex 가 1,657~3,214 로 흔들렸고 `/ggulggul/` 3회차 TBT 2,321, 인생의 책 3회차 TBT 1,168 은 그 영향으로 보인다(추정).

## 7. 파일

- 이 문서: `D:\Development\Temp\claude\s\045311841507\scratchpad\audit\07-perf-a11y.md`
- 원시 JSON 15개와 실행 로그: `D:\Development\Temp\claude\s\045311841507\scratchpad\audit\lh\` (`<페이지>-<회차>.json`, `run.log`)
- 완료 플래그: `D:\Development\Temp\claude\s\045311841507\scratchpad\audit\perf-done.flag`
