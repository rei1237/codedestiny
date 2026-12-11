---
status: done
updated: 2026-12-11
next: 없음 — 후속 과제는 감사 문서 참조
---

# 꿀꿀 운세 UX 재구성 — 구현 인수인계 (2026-12-11)

기획은 끝났고 구현은 시작하지 않았다. 이 문서가 기획안 정본이다. 구현 권장 모델: Opus 5.5 / effort high.

## 첫 행동

1. 이 문서를 끝까지 읽는다. `CLAUDE.md`, `docs/context/design-canon.md`, `docs/context/design-and-ui.md` 를 읽는다.
2. 루트 체크아웃(`D:\Development\code-destiny`)은 **건드리지 않는다.** 미커밋 변경(다른 세션 것으로 추정: `app/mini-games/page.tsx`, `index.html`, `lib/marketing/yehwa-home.mjs`, `public/ggulggul/index.html`, `public/i18n/ko.json`)이 있고 로컬 main 이 origin/main 보다 477커밋 뒤처져 있다. `reset`·`stash`·`checkout --` 금지.
3. `scripts/create-safe-worktree.ps1` 로 origin/main 기준 워크트리를 만든다. 같은 날 다른 세션 워크트리가 여럿 열려 있다(`beauty-refund-guard-20261211-*`, `neo-edu-prelaunch-20261211-*`). 새 워크트리에서는 `fortune:build-data` 를 먼저 돌린다.
4. 아래 '구현 순서'의 0단계부터 진행한다. 단계가 끝날 때마다 맨 아래 '단계' 체크박스와 frontmatter `next` 를 갱신해 커밋한다.

## 지금 상태

- 브랜치: main (기획 시점 origin/main `b6ecb0993c`). 이 문서의 행 번호는 전부 그 커밋 기준이다. 수정 전 `git grep -n` 으로 다시 찾는다.
- 워크트리: `D:\Development\codedestiny-worktrees\ggulggul-ux-reorg-20261211-051338`, 브랜치 `wt/ggulggul-ux-reorg-20261211-051338`. push 는 `git push origin HEAD:main`.
- 8단계까지 커밋 완료, origin/main(`6ee68bea54`)을 머지(`1b0c525597`)한 뒤 P3 push(P2·7단계 커밋 포함) — `git push origin HEAD:main`. 8단계 커밋: `06de4f7709` `469f56d5b0` `f0dad6c798` `048874c4d8`. push 직전 main CI: AI Locale Gate·PR CI·Secret Scan·Main drift watchdog 모두 success(6ee68bea54).

## 승인 상태

- 2026-12-11 사용자 원문: "가장 중요한것은 기존 나쁜 디자인을 참조하지 말고 새롭게 만들라는거야 가능하면 업계 표준으로" / "너는 정확한 수정 기획안만 만들고 수정안을 구현하는것은 오퍼스에게 인수인계해서 시킬것이니 그 작업만 해줘".
- 2026-12-11 아래 기획안 전체를 사용자가 승인했다(카테고리 7개, 홈 새 구조, 히어로 CTA 교체, 테마 클래스 동기화 폐기 포함). 구현 중 이 범위는 다시 묻지 않는다.
- 원 요청서: "방향 공유 후 자율 구현", "push 는 안정된 시점에 한다. 운영 배포는 하지 않는다."
- 승인되지 않은 것: 운영 배포, 실결제·실 LLM 호출, 라우트·URL 변경, 셸 Tailwind 빌드 도입, 셸 화면의 App Router 이전, 가격·결제 로직 변경. 필요해 보이면 제안만 한다.

## 작업 규칙과 함정

- main 직접 개발 계약이다. PR 을 만들지 않는다. 워크트리에서 작업하고 main 에 직접 머지한 뒤 워크트리를 배수한다(`npm run worktree:remove -- <경로>`).
- `index.html` 은 4만 줄이 넘고 CRLF 함정이 있다. 구간만 읽고, 편집 후 줄바꿈이 바뀌지 않았는지 `git diff --stat` 으로 본다.
- 홈 구간(`<!-- cd-home-funnel:start … end -->`)은 손으로 고치지 않는다. `templates/home-funnel.html` 과 렌더 모듈을 고치고 `npm run sync:public` 으로 생성한다. 미러 7개를 같은 커밋에 담는다. main 머지 직후 `sync:public` 을 다시 돌린다.
- `build-home-funnel.mjs` 는 모르는 `{{token}}` 을 만나면 예외를 던진다. 템플릿과 `vars` 를 같은 커밋에서 맞춘다.
- `saju-classic-reading-ui.static.test.mjs:17` 은 `<section class="card saju-result-guide"` 를 문자열 그대로 비교한다. 클래스 순서를 바꾸지 않는다.
- `__tests__/ui/*` 는 `node --test` 로 돌린다(jest 아님).
- 스크린샷을 메인 세션에서 직접 읽지 않는다. visual-checker 에이전트에 넘긴다.
- 벤치마크에서 점신·포스텔러·Co-Star 의 실제 카테고리 수·탭 구성은 확인하지 못했다. 사실로 인용하지 않는다.

---

# 기획안
## Context

꿀꿀 운세 `/ggulggul/` 홈은 콘텐츠는 많지만 분류 축이 섞여 있고(컬렉션=점술 방식, 필터=목적), 섹션 13개가 같은 강도로 쌓여 있어 원하는 운세를 찾기 어렵다. 사주 결과의 '태극의 첫 기운' 블록은 네오 모드 데스크톱에서 키커·제목이 보이지 않는다.

사용자 지시(2026-12-11): **기존 홈 디자인을 고쳐 쓰지 말고 업계 표준 패턴으로 새로 만든다.** 따라서 홈 마크업·CSS 는 덧대지 않고 새 네임스페이스로 다시 쓰고, 기존 것은 기능 계약(id·해시·데이터·결제 진입)만 물려받는다.

## 조사로 확정된 사실 (원 요청서 가설 정정 포함)

1. **태극 블록 원인은 html/body 클래스 불일치가 아니다.** 테마 규칙(`index.html:4838-4848`)이 `<style id="cd-clean-editorial-v20260706">` 의 `@media (max-width:768px),(hover:none) and (pointer:coarse)`(4698) 안에만 있다. 데스크톱 네오에서는 기본 규칙의 `#6f1d1b`(7682)·`#101010`(7683)이 남고, 배경은 `body.neo-mode .card{background:rgba(255,255,255,.04)!important}`(`styles/fortune-ui.css:5146`)가 이겨 어두운 글자가 어두운 배경에 놓인다. 설명문은 `background-clip:text` 그라데이션(7685) 때문에 왼쪽 절반이 사라진다.
2. **테마 클래스 동기화 작업은 하지 않는다.** 부트(574·1506 → 5196 복사)와 `applyTheme()`(39118-39133)이 html·body 를 함께 바꾸고, `js/share.js` 는 같은 이벤트에서 body 만 같은 값으로 바꾼다. 어긋나는 경로가 없으므로 원 요청서의 '테마 클래스 동기화' 절은 폐기한다(넓은 RED 변경 1건 제거).
3. **`.saju-result-guide__nav` 는 죽은 코드가 아니다.** 97b3fe221e(2026-10-25)에서 블록 밖(18242-18248)으로 옮겨져 sticky 5칸 목차로 동작 중이다(`js/core/saju/reading-navigation.js`, `styles/saju-reading.css:387`). 블록 안에 링크를 되살리지 않는다. 결과 화면 '목차 이동'은 이 장치를 그대로 쓴다.
4. **서비스 정본은 `js/core/service-registry.js`(64개)** 이고, 런타임에 컬렉션 타일 56개를 긁어 합친 카탈로그는 86개 이상이다. `data-cd-methods/purposes` 가 붙은 타일은 26개뿐이라, 필터를 켜면 나머지가 후보에서 빠진다(`home-service-finder.js:581`).
5. **고민 그룹 데이터가 이미 있다.** `lib/marketing/yehwa-home.mjs:2` `HOME_CONCERN_GROUPS`(love·work·self·flow·family). 새 카테고리는 이것을 확장한다.
6. **홈 섹션 순서는 테스트가 고정한다.** `__tests__/ui/home-service-separation.test.cjs:16`. 재배치 커밋에서 함께 고친다.
7. 홈 구간·`templates/home-funnel.html`·`styles/home-funnel.css` 는 **결제 동결 대상이 아니다**(`config/payment-freeze.json` 은 함수 3개 본문만 해시).
8. 번역은 12개 로케일이다(`zh.json` 없음). `result.sajuGuide.nav.{manse,ilju,tenGods,johu,ukbu}` 키가 12개 언어로 이미 있다 → 태극 단계 칩은 새 키 없이 만든다.
9. CSS 리터럴(hex·반경·`!important`)을 막는 전역 가드는 없다. `home-funnel.css` 는 247KB, `!important` 103행이다. 규칙 준수는 구현자가 수치로 보고해야 한다.

## 업계 표준 근거

| 채택 패턴 | 근거 |
|---|---|
| 홈을 허브로 두고 카테고리 바로가기를 첫 화면에 | NN/g Mobile Navigation Patterns: 옵션 5개 초과는 탭바에 못 담음, 숨김 메뉴는 발견성 최저 → 홈 허브 + 보이는 카테고리 |
| 카테고리별 섹션 + 이름을 붙인 '○○ 전체 보기'를 섹션 머리에 | Baymard "View All in mobile nav": 카테고리명 포함, 첫 위치 |
| 카드 피드형 탐색(그림·이름·한 줄·가격) | 포스텔러=카드 피드형 매대, 점신=진단 대시보드(brunch @uibowl/403, 2026-07). 꿀꿀은 콘텐츠 폭이 넓어 카드 피드 쪽 |
| 탭 44×44 CSS px, 주 행동 48px | WCAG 2.2 SC 2.5.5(44px)·2.5.8(최소 24px), 저장소 계약(DESIGN.md 버튼 48px) |
| 대비 본문 4.5:1 / 큰 글씨·UI 3:1 | WCAG AA, design-canon:62 |

미확인: 점신·포스텔러·Co-Star 의 실제 카테고리 개수·하단 탭 구성은 공개 자료에서 확인하지 못했다(Material 3 문서는 본문 추출 실패). 구현자는 이 항목을 사실로 인용하지 않는다.

출처: nngroup.com/articles/mobile-navigation-patterns · baymard.com/blog/mobile-main-nav-view-all · w3.org/WAI/WCAG22/Understanding/target-size-minimum.html · brunch.co.kr/@uibowl/403

## 설계

### A. 정보 구조: 1차 카테고리 7개

`HOME_CONCERN_GROUPS` 5개에 `today`, `ask` 를 더한다. 2차 축(체계 methods, 가격)은 카탈로그 화면의 필터로만 쓴다.

| id | 이름 | 들어가는 서비스(초안) | 흡수하는 기존 purposes |
|---|---|---|---|
| `today` | 오늘의 운세 | 오늘의 운세 2종, 오미쿠지, 홍차점, 화투, 룬, 핀란드 주석점, 무후르타, 원석, 수비학 | today |
| `love` | 연애·궁합 | 연애 비책, 마스터 인연의 서, 운명의 찻집, 우리는 무슨 사이, 말과 행동 사이, 재회 타로, 동서 궁합, MBTI 동물 궁합, 숙요 궁합, 사주 고급 궁합, 붉은 실, 인연의 장소, 최애운명 | love, compatibility |
| `work` | 재물·일 | 팩폭 전략소, 이직 카드, 일 스타일 | money, career |
| `flow` | 인생 흐름 | 사주, 신년운세, 인생의 책, 초융합, 인생 총운, 흑월의 경고, 자미두수(기본·심화·상담), 점성술(기본·상담), 베다(기본·상담), 숙요점, 숙요·나크샤트라 통합, 나크샤트라, 만세력, 운명·인생의 나침반, 올림푸스, 운명의 섬, 시빌라, VVIP 코덱스 | life |
| `self` | 나·마음 | 휴먼디자인, FPTI, 심리테스트, 관상, 동물 관상, 전생 관상, 손금, 애니멀 토템, 사주 가디언, 마음 별자리, 십이운성 동물점, 유명인 사주, 명상 3종, 태양 회복·자기 기준 회복 타로, 꿈해몽, 정신분석 해몽, 드림 타로, 운명의 꽃 | self |
| `ask` | 질문·타로·신탁 | 타로, 대화형 상담, 네오에게 물어봐, 연이와 대화하기, 명리학 타로, 십이지신 타로, 천체의 선율, 프롬프트 라이브러리, 주역, 이집트, IFÀ, 마야, 지오맨시 | etc(일부) |
| `family` | 가족·생활 | 작명소, 반려동물 사주 | family |

- 초안이다. 구현자는 카탈로그 전수(86+)와 대조해 확정하고 확정 표를 감사 문서에 남긴다. `work`·`family` 가 3개 미만이면 `flow`/`self` 에서 옮기지 말고 그대로 둔다(억지 채움 금지). 섹션 카드 수만 줄인다.
- 비운세 4개(다이어리·음악·라이트 노벨·꿀단지 이용권)는 카테고리에 넣지 않고 '내 공간'·스토리 영역에 둔다. 커버리지 테스트의 명시적 제외 목록으로 선언한다.
- **매핑 정본(신규)**: `lib/marketing/home-categories.mjs`
  - `HOME_CATEGORIES`: `[{ id, label, icon, order, legacyPurposes[] }]`
  - `CATEGORY_BY_SERVICE`: 카탈로그 키 → 카테고리 id. **모든 키를 명시적으로 적는다**(purposes 에서 자동 유도하지 않는다. 한 서비스가 purposes 를 여럿 가져 '정확히 하나'를 보장할 수 없기 때문).
  - `NON_FORTUNE_KEYS`: 제외 목록.
  - `HOME_CONCERN_GROUPS` 는 이 파일에서 파생하도록 바꿔 정본을 하나로 만든다.
  - 카탈로그 키는 `home-service-finder.js` 가 항목 식별에 쓰는 값을 그대로 쓴다(구현자가 `filterServices`(:564) 주변에서 확인).
- 셸 전달: `build-home-funnel.mjs` 가 이미 쓰는 `yehwa-home.generated.json` 덤프(:59)에 카테고리를 함께 실어 런타임이 읽게 한다. 타일 마크업에 속성을 26→86개 손으로 붙이지 않는다.
- App Router 는 같은 mjs 를 직접 import 한다.
- **해시는 추가만 한다.** `#services/<categoryId>` 를 새로 받고, 기존 `#services/love|money|career|life|today|compatibility|self|family|etc` 는 `legacyPurposes` 로 해당 카테고리에 연결한다. `route()`(`js/core/home-funnel.js:341-370`)에 분기를 더할 뿐 기존 분기는 건드리지 않는다.

### B. 홈 새 구조 (모바일 우선, 위→아래)

| # | 섹션 | 내용 | 주 행동 |
|---|---|---|---|
| 1 | 상단 바 | 브랜드, 테마·언어, 마이 | — |
| 2 | 히어로(짧게) | H1 `#cdhTitle` 문구 유지(SEO), 한 줄 가치 | **"무료로 내 사주 보기"**(골드 CTA, 홈 전체에서 유일) |
| 3 | 카테고리 바로가기 | 4×2 아이콘 그리드: 7개 + '전체 보기' | 각 타일 = `#services/<id>` |
| 4 | 오늘·무료 바로 시작 | 오늘의 운세 카드 1 + 여섯 체계(사주·타로·자미두수·숙요·베다·점성술) 가로 레일 | 보조 |
| 5 | 내 공간 | 잔여 이용권(`#cdhMyPass`)·출석·꿀방울·기록을 한 줄 카드로. 해당 없으면 숨김 | 보조 |
| 6 | 대표 상담 | 기존 4개(`featuredKeys`) 가로 레일, 대표형 카드 | 보조 |
| 7 | 인기 TOP5 | 기존 `.cd-pop5` 데이터 그대로 | 보조 |
| 8 | 카테고리 섹션 ×7 | 머리: 제목 + "○○ 전체 보기". 표준 카드 2×2(최대 4) | 보조 |
| 9 | 이야기 | 웹툰 서재·달빛 이야기·뮤직비디오(위계 낮춤, 한 섹션으로) | 텍스트 링크 |
| 10 | 후기·도움·이용권 안내 | `.cd-public-reviews`, `.cd-help-entry`, `#cdhPass` | — |
| 11 | 푸터 디렉터리 | `.yh-footer-directory` 그대로(크롤러 2홉 계약) | — |

- 360px 첫 화면에 1~3 이 들어와야 한다(카테고리까지 1탭, 서비스까지 2탭).
- 기능은 지우지 않는다. 접혀 있던 `.yh-more-consults`(고민 탭·질문 카테고리)는 카탈로그 화면으로 흡수한다. `QUESTION_CATEGORIES`(`build-home-funnel.mjs:108-146`) 질문 링크는 해당 카테고리 섹션 하단의 텍스트 링크 3개로 옮긴다.
- 시트 3개(`#cdAccountSheet`, `#cdLibrarySheet`, `#cdAllFortunes`), 편지 팝업, PWA 안내, 꿀방울 시트는 마크업·동작을 유지한다.
- **보존할 id·해시 전부**: `#services`, `#services/*`, `#cdFinder`, `#cdServiceIndex`, `#home`, `#destinyCardForm`, `#homeFinder`, `#cdhPass`, `#myGardenRecords`, `#homeSignature`, `#homeServices`, `#homeConcerns`, `#homeExample`, `#homeMethods`, `#homeFaq`, `#homeExplore`, `#home-consultation-methods`, 컬렉션 id 8개, `#featureBegin`, `#cdhCollections`, `#cdhCollectionsWrap`, `#cdAllFortunes`, `#cdAllFortunesSearch`, `#cdAccountSheet`, `#cdSignatureConsult`, `#cdhSignatureSlot`, `#cdConcernPick`, `#cdhFusionSignature`, `#cdhMyPass`, `#cdhMoonlightMv`, `#cdhLightFortunes`, 쿼리 `?action=cdOpenAllFortunes(&purpose=)`·`cdOneStepFreeSajuEntry`·`cdHome*Entry`. 새 구조에서 자리가 없어진 레거시 id 는 가장 가까운 새 섹션 래퍼에 옮겨 단다.
- 본체에 있는 컬렉션 div(15159-16510)와 `move()`(`home-funnel.js:231-251`)는 그대로 둔다. 새 홈은 그 위의 표현 계층이다.

### C. 카탈로그(카테고리) 화면

- 새 라우트를 만들지 않는다. 기존 `window.cdOpenAllFortunes`(`index.html:13287`)가 여는 표면을 새로 그린다. 렌더러는 하나, 컨테이너는 모바일 전체 화면·데스크톱 넓은 시트 둘 다 허용한다.
- 구성: 검색(`#cdAllFortunesSearch` 유지) → **sticky 가로 칩 내비**(전체 + 7개, 현재 칩 강조, 높이 44px 이상, 선택 칩은 자동으로 화면 안으로 스크롤) → 체계 필터·가격 필터(접힌 한 줄) → 2열 표준 카드 그리드.
- 필터 버그 수정 포함: 카테고리 판정은 `CATEGORY_BY_SERVICE` 로 하므로 태그 없는 타일이 빠지지 않는다. 체계 필터는 기존 로직 유지.
- 전환: 칩을 누르면 `history.pushState` 로 `#services/<id>`. 뒤로가기는 직전 카테고리·스크롤로 복귀(카테고리별 scrollTop 을 메모리에 보관). 그리드 영역은 최소 높이를 고정해 시프트를 막고, 카탈로그 준비 전에는 카드와 같은 크기의 스켈레톤(`--cd-skeleton-*`)을 보인다.
- 칩 전환 애니메이션은 `document.startViewTransition` 이 있으면 쓰고 없으면 즉시 교체한다.

### D. 디자인 시스템 (새 네임스페이스 `gk-` / `--gk-*`)

구현 전 `git grep -n "\-\-gk-\|\.gk-" origin/main` 으로 충돌이 없는지 확인한다. 충돌하면 다른 접두사를 고르고 문서에 적는다.

- **신규 파일** `styles/ggulggul-kit.css`: 토큰 + 카드 + 칩 + 섹션 머리. 홈 전용 배치는 `styles/home-funnel.css` 를 **새 내용으로 교체**한다(파일명·링크·캐시 키 장치는 유지 → `static-css-cache-keys` 테스트와 늦은 CSS 로 인한 CLS 회피). 옛 규칙은 새 마크업이 쓰지 않는 것만, 3면 grep 뒤 별도 커밋으로 지운다.
- **값은 전부 기존 토큰 참조다.** 새 hex 를 만들지 않는다.

| 새 토큰 | 연이 | 네오 |
|---|---|---|
| `--gk-ink-title` | `var(--cd-text)` | 동일 토큰(네오 값 자동) |
| `--gk-ink-body` | `--cdh-*` 본문색(`#402a38` 에 해당하는 기존 토큰) | `var(--cd-text)` |
| `--gk-ink-muted` | `var(--cd-text-muted)` | 동일 |
| `--gk-ink-accent` | `var(--cd-primary)` | 동일 |
| `--gk-ink-kicker` | `var(--cd-accent)` | `var(--cd-gold)` |
| `--gk-surface-page/section/card` | `--cd-bg` / `--cd-surface-quiet` / `--cd-card-surface` | 동일 |
| `--gk-line` / `--gk-ring` | `--cd-line` / `--cd-focus-ring` | 동일 |
| 반경 | `--cd-r-sm/control/md/card/section/pill`(8·12·16·20·26·999) | |
| 간격 | `--cd-sp-xs..xl`(6·10·16·24·36) | |
| 모션 | `--cd-dur-fast/base/emph`, `--cd-ease-out`, `--cd-press-scale` | |

  테마 분기는 `theme-tokens.css` 가 이미 html·body 양쪽에서 처리하므로 `gk` 쪽에는 `:is(html.neo-mode, body.neo-mode)` 분기를 kicker 한 곳에만 둔다. 네오 `--cd-text-muted`(`rgba(200,170,255,.7)`)는 합성색으로 4.5:1 을 실측하고, 미달이면 알파만 올린다(Hue-Stays).
- **카드 2종만**
  - 표준 `.gk-card`: 한 개의 `<a>` 또는 `<button>`(중첩 버튼 없음). 그림 3:2(`design-canon:94`), `object-fit:cover` 금지 조건은 그림 속 제목이 잘리지 않는 것 → 잘리는 자산은 `contain` + 카드 표면색. 이름(주아체 `--font-display`), 한 줄 설명(Pretendard 14px 이상, 2줄 말줄임), 배지(무료/가격). 가격은 레지스트리 `price` 와 `data-cd-price-key` 장치에서 읽는다. 눌림 `scale(var(--cd-press-scale))`, 포커스 `--gk-ring`.
  - 대표 `.gk-card--feature`: 대표 상담 4개 전용, 2:3(DESIGN.md:263). `.yh-featured-grid > article` 4개 계약 유지.
  - 그림자 대신 `--cd-shade-1`, 상태 변화에만 `--cd-glow`.
- 타이포: `styles/brand-typography.css` 변수만. 긴 결과 본문은 `--type-reading-*`(17/18px, 1.8, 38rem).
- 행동 위계: 골드 채움 CTA 는 히어로 1개. 나머지는 `.cd-btn--secondary/tertiary`.
- 모션(셸은 CSS 만): 카드 등장은 IntersectionObserver 1회, 8px 상승 + 페이드 220ms, stagger 40ms(최대 6장까지만 지연). keyframes 이름은 `gkRiseIn` 식 camelCase 접두. 모든 모션은 `@media (prefers-reduced-motion:no-preference)` 블록 안에만 선언한다(`home-funnel.css:1414` 패턴). 반복 애니메이션 0개.
- 금지: 새 `!important`, `dark:`, `prefers-color-scheme`, 공통 파일(`core-ui.css`·`fortune-ui*.css`·`mobile-lite.css`) 수정, Tailwind CDN, 셸 React 마운트.

### E. 태극 블록 (`#resultPage .saju-result-guide`)

1. **토큰 블록 하나로 통합**: `--srg-surface`, `--srg-line`, `--srg-kicker`, `--srg-title`, `--srg-desc`, `--srg-medal-dark`, `--srg-medal-light`, `--srg-ring`, `--srg-glow`. 기본값은 연이, `:is(html.neo-mode, body.neo-mode) #resultPage .saju-result-guide` 에서 세트를 통째로 바꾼다. **미디어 조건 없이** `#saju-result-priority-style-v20260616` 시트(7678~)에 둔다.
   - 연이: kicker `--cd-accent`, title `--cd-text`, desc `--cd-text-muted`, surface 크림(`--cd-yehwa-ivory`).
   - 네오: kicker `--cd-gold`, title `--cd-text`, desc `--cd-text` 계열 높은 알파, surface `--cd-yehwa-night` 계열.
2. **지울 것**: 4838-4848 의 블록 관련 규칙 전부(모바일 미디어 안 `!important` 10여 개), 7685 의 `background-clip:text`, 7678 의 크림→검정 대각선 배경, 7693 의 opacity 임시방편, 5018 은 글꼴만이라 유지.
3. **`.card` 배경 `!important` 충돌 처리**: 표면을 `::before`(inset 0, 반경 상속, z-index 0)에 그려 `body.neo-mode .card` 를 이기지 않고 덮는다 → `!important` 0개가 1안. 테두리·그림자까지 `!important` 로 강제돼 덮이지 않으면, 토큰 블록 한 곳의 `background`·`border-color` 에 한해 `!important` 를 남기고(기존 10여 개 → 2개 이하 순감) 그 사실을 감사 문서에 적는다.
4. **레이아웃**: CSS grid.
   - 데스크톱: `grid-template-columns: minmax(0,38rem) auto`. 왼쪽 텍스트, 오른쪽 메달리온 96px.
   - 모바일: 메달리온 56px 를 우상단 셀에, 제목은 그 아래 행부터 전폭. 겹침 없음. `padding-right:138px`·`max-width:calc(100% - 72px)` 류 임시값 제거.
5. **메달리온**: `::after` CSS 그라데이션 대신 인라인 SVG 를 실제 요소로 넣는다 — `<span class="saju-result-guide__medal" aria-hidden="true">`. 태극 두 반면은 `--srg-medal-dark/light`, 바깥에 샴페인 골드 헤어라인 이중 링(`--srg-ring` = `--cd-yehwa-line`), 옅은 `--srg-glow`.
6. **키커**: 양쪽 1px 헤어라인 + 자간. 글자·`data-key` 는 그대로.
7. **단계 칩**: 설명문 아래 `<ol class="saju-result-guide__steps" aria-hidden="true">` 5칸(명식→일주→십성→조후→억부). 문구는 기존 키 `result.sajuGuide.nav.{manse,ilju,tenGods,johu,ukbu}` 재사용. 링크로 만들지 않는다(sticky 목차와 중복). 새 번역 키 없음.
8. **모션**: 처음 보일 때 1회 — 블록 8px 상승·페이드, 메달리온 `rotate(-24deg)→0` 600ms. reduced-motion 정지.
9. **깨면 안 되는 것**: 여는 태그 문자열 `<section class="card saju-result-guide"` 그대로(`saju-classic-reading-ui.static.test.mjs:17` 이 문자열 비교), `data-marker`, `#sajuCard` 다음 위치, 블록 바로 뒤에 `#cdFirstResultHelp` 가 들어오는 동작(`first-visit-guide.mjs:151`), 레지스트리 `index.html:39568` 의 `top:'.saju-result-guide'`·`guide:'…__desc'`.
10. 블록 안 nav 를 전제로 한 CSS(7686-7688, 7693·7701·7706 의 nav 부분, 4843, 4848)는 `[data-compact-reading]` 설정처가 0곳임을 `git grep` 으로 확인한 뒤 **별도 커밋**으로 지운다. 한 곳이라도 나오면 남기고 보고한다.

### F. 데스크톱 네오 반쪽 오버라이드 점검 (테마 동기화 대체)

`cd-clean-editorial-v20260706` 시트는 전체가 모바일 미디어 안이다. 같은 유형(테마 색을 모바일에서만 맞춘 블록)이 더 있을 수 있다. 1280px × 네오로 여정을 캡처해 대비 미달 블록을 찾고, 여정 화면 안의 것은 E 와 같은 토큰 방식으로 고친다. 여정 밖은 보고만 한다. 이 시트의 미디어 블록이 `</style>` 까지 닫히지 않는 점은 건드리지 않고 보고한다.

### G. App Router (범위 최소)

- 대상은 `/consultations/` 목록과 `app/features/FeatureIntroductionCatalog.tsx` 둘뿐이다. 다른 운세 라우트는 손대지 않는다.
- `app/components/catalog/CategoryTabs.tsx`, `ServiceCard.tsx` 신설(Tailwind 유틸 + `cd.*` 색). 위치는 `app/components/` — `tailwind.config.js` content 에 `components/` 가 없다.
- 모션: `LazyMotion` + `m`, 기존 `lib/framer-features.ts` 의 `loadFramerFeatures` 재사용. 탭 인디케이터 `layoutId`, 목록 전환 `AnimatePresence mode="popLayout"`, 카드 stagger 40ms, `useReducedMotion` 이면 전부 끔.
- App Router 는 네오 단일이다. 연이 분기를 새로 넣지 않는다.
- 일정이 밀리면 이 절만 잘라 후속 과제로 보고한다.

### H. 루트 `/`

수정하지 않는다. 두 카드의 `/ggulggul/` 링크가 그대로 동작하는지만 확인한다.

## 구현 순서 (배치 = 커밋)

0. **준비**: 루트 체크아웃은 미커밋 변경이 있고 origin/main 보다 477커밋 뒤처져 있다. 건드리지 말고 `scripts/create-safe-worktree.ps1` 로 origin/main 기준 워크트리를 만든다(새 워크트리는 `fortune:build-data` 먼저). 변경 전 기준선 캡처·수치를 남긴다.
1. **태극 P0**: E-1·2·3 (색·대비만). 단독 커밋.
2. **데스크톱 네오 점검**: F.
3. **카테고리 정본 + 테스트**: `home-categories.mjs`, `HOME_CONCERN_GROUPS` 파생화, 커버리지 테스트 조건 추가.
4. **키트 CSS**: `ggulggul-kit.css`(토큰·카드·칩). 아직 홈에 적용하지 않는다.
5. **홈 재배치**: `templates/home-funnel.html` 새로 작성, `build-home-funnel.mjs` 토큰·렌더 함수 조정, `home-funnel.css` 교체, `home-funnel.js` `route()` 분기 추가. 순서 테스트·verify 스크립트 갱신.
6. **카탈로그 화면**: C.
7. **태극 리디자인**: E-4~8, 결과 화면 섹션 간격 통일.
8. **모션 다듬기 + 옛 CSS 정리**(3면 grep 뒤).
9. **App Router 맞춤**: G.
10. **문서·최종 검증·push**. 운영 배포는 하지 않는다.

배치 공통: 셸을 고쳤으면 `npm run sync:public`(미러 7개 함께 커밋) → `npm run check:fast` → 해당 변경만 커밋. 회귀는 덧대지 말고 그 커밋만 되돌린다. main 머지 직후 `sync:public` 을 다시 돌린다.

## 수정 파일

| 파일 | 변경 |
|---|---|
| `lib/marketing/home-categories.mjs` | 신규. 카테고리·매핑 정본 |
| `lib/marketing/yehwa-home.mjs` | `HOME_CONCERN_GROUPS` 파생화, `renderYehwaHome` 새 구조 |
| `lib/marketing/home-consultation-picker.mjs` | 대표 상담 레일 마크업(4개 계약 유지) |
| `templates/home-funnel.html` | 새 섹션 구조로 재작성(토큰 9개 계약은 빌드와 함께 조정) |
| `scripts/design/build-home-funnel.mjs` | 카테고리 섹션 렌더, generated.json 에 카테고리 덤프 |
| `styles/ggulggul-kit.css` | 신규 |
| `styles/home-funnel.css` | 내용 교체 |
| `js/core/home-funnel.js` | `route()` 에 `#services/<categoryId>` 추가 |
| `js/core/home-service-finder.js` | 카테고리 판정·칩 내비·스크롤 복원·스켈레톤 |
| `index.html` | 홈 구간은 빌드 산출. 손 수정은 태극 블록 마크업(18428-18433)·스타일(7678-7706, 4838-4848)과 `cdOpenAllFortunes` 표면뿐 |
| `public/**/index.html` 등 | `sync:public` 산출물 |
| `app/components/catalog/*`, `/consultations/` 목록, `FeatureIntroductionCatalog.tsx` | G |
| `__tests__/ui/home-catalogue-coverage.test.js` | 조건 추가 |
| `__tests__/ui/home-service-separation.test.cjs` | 새 섹션 순서로 갱신 |
| `scripts/design/verify-home-funnel.cjs`, `verify-illustrated-home.cjs`, `verify-yehwa-home.mjs` | 새 셀렉터로 갱신(먼저 현재 상태로 실행해 이미 낡은 단언을 구분) |
| `docs/design/ggulggul-ux-reorg-audit-2026-12.md` | 신규. 인벤토리·실측·확정 매핑·전후 수치 |
| `docs/CONTEXT_AUDIT.md` | 아래 충돌 기록 |
| `docs/design/concern-first-ux.md`, `ggulggul-illustrated-home.md` | 대체된 계약에 "2026-12 대체" 표기 |

## 테스트 추가 (커버리지, fail-closed)

`home-catalogue-coverage.test.js` 에 3개:
1. 카탈로그의 모든 키가 `CATEGORY_BY_SERVICE` 또는 `NON_FORTUNE_KEYS` 중 **정확히 한 곳**에 있다. 없거나 둘 다 있으면 실패.
2. 매핑 값이 전부 `HOME_CATEGORIES` id 이고, 카탈로그에 없는 키가 매핑에 남아 있으면 실패.
3. 기존 purposes 값 9개가 모두 어떤 카테고리의 `legacyPurposes` 에 있다(옛 해시 보존).

변이 확인: 매핑에서 한 줄을 지워 1번이 실제로 실패하는지 본 뒤 되돌린다.

## 기존 계약과의 충돌 → `docs/CONTEXT_AUDIT.md` 에 기록

형식: `## 2026-12-11 <바뀐 결정> ↔ <충돌 문서>` + 충돌·해소·남은 위험·롤백.
- 고민 입구 3개(concern-first-ux.md) → 카테고리 7개.
- 첫 화면 여섯 운세 3×2(ggulggul-illustrated-home.md) → 카테고리 4×2, 여섯 체계는 4번 섹션 레일로 이동.
- 섹션 순서 고정(`home-service-separation.test.cjs:16`) → 새 순서.
- 히어로 CTA "나에게 맞는 상담 찾기" → "무료로 내 사주 보기". `#homeFinder` id 는 카탈로그 검색 래퍼에 유지.
- DESIGN.md:432 '제목은 명조' ↔ design-canon:87 '주아체' → 주아체(2026-11-09 승인이 최신).

## 검증

- 서버: `npm run dev`(mock) 또는 `public/` 정적 서빙(127.0.0.1:4180, `HOME_UI_ORIGIN`). 실결제·실 LLM 호출 없음.
- 배치마다: `npm run check:fast`, `npm run verify:hero-contrast`, `npm run verify:mobile-detail-nonintrusive`.
- 마무리: `npm run check:ui`, `npm run verify:mobile-journeys`, `npm run measure:touch-targets`, `node --test __tests__/ui/home-catalogue-coverage.test.js`, `node --test __tests__/ui/saju-classic-reading-ui.static.test.mjs __tests__/ui/first-visit-guide.test.js`, `npm run i18n:check`, `node scripts/design/verify-popular-top5-contrast.cjs`, `npm run check:pre-push`.
- 화면: 360·390·430·1280px × 연이·네오로 메인 → 카테고리 → 서비스 → 입력 → 결과(태극 블록) → 이용권 진입 직전 → 기록 → 뒤로가기. 모드 전환 직후·새로고침 직후 포함. 판정은 visual-checker 에이전트, 대비는 계산된 글자색과 합성 배경색으로 잰다(impeccable 훅 통과를 대비 통과로 읽지 않는다). headed 브라우저로 띄운다.
- 해시 회귀: 위 '보존할 id·해시' 목록을 하나씩 열어 동작을 확인하는 스크립트를 임시로 돌린다(커밋하지 않음).
- SEO: `/ggulggul/` title·description·H1·canonical 불변, `verify:internal-link-depth`·`verify:seo-heading-integrity` 통과, index.html 내용 변경에 따른 `npm run sitemap:generate`. 카테고리 섹션 카드는 크롤 가능한 `<a href>` 여야 한다. noindex 정책 변화 없음.

## 완료 기준

- 커버리지 테스트 통과, 보존 목록의 id·해시·쿼리 전부 동작.
- 360px 에서 카테고리 1탭·서비스 2탭.
- 여정 전 화면 × 2모드 × 4폭 대비 미달 0건. 태극 블록 키커·제목·설명 4.5:1 이상(전환·새로고침 직후 포함).
- 홈 글자색 5종, 카드 2종, 골드 CTA 1개, 주 행동 48px·탭 44px 이상.
- 새 `!important` 0, 새 hex 0, 반복 애니메이션 0. `home-funnel.css` 의 바이트·`!important` 행 수 전후 보고.
- 카테고리 전환·뒤로가기에서 스크롤 튐·시프트 없음, reduced-motion 정지.
- 가격·결제 흐름·영냥이·루트 `/` 변화 없음.

## 보고(구현자 → 사용자, 한국어)

확정 카테고리 매핑 표, 수정 파일과 의도, 실행 명령과 출력, 전후 수치표(대비 미달·카드 변형 수·CTA 수·탭 수·CSS 크기), 대표 화면 전후 캡처(메인·카테고리·결과·태극), 범위 밖 발견, 남은 위험, 미검증 범위.

## 범위 밖 발견 (이번 작업에서 고치지 않음)

- `cd-clean-editorial-v20260706` 시트의 미디어 블록이 `</style>` 까지 닫히지 않는다.
- DESIGN.md·design-canon 이 적은 `theme-tokens.css` 행 번호가 실제와 50행 이상 어긋난다.
- `scripts/verify-internal-link-depth.mjs:72` 주석이 "`/` 는 301" 로 낡았다.
- `ggulggul-illustrated-home.md` 는 대표 덱을 6장으로 적지만 코드는 4장이다.
- `vars.quick`·`vars.consultationMethods` 는 빌드에서 만들지만 템플릿이 쓰지 않는다.
- 연이 데스크톱에서도 태극 블록 검정 반면 위 제목 대비가 무너질 수 있다(E 에서 함께 해소됨, 실측으로 확인).

## 단계

- [x] 0. 워크트리 생성, 변경 전 기준선 캡처·수치(대비 미달·카드 변형 수·CTA 수·탭 수·`home-funnel.css` 바이트와 `!important` 행 수)
- [x] 1. 태극 블록 P0 가독성(E-1·2·3) — 단독 커밋 → `a08fe60d2c` (kicker/title/desc ≥6:1, 4폭×2모드, 전환 직후 포함)
- [x] 추가. 서비스 설명 문구 재작성(사용자 요청 2026-12-11: "리포트를 읽은 뒤에 보는게 아니고 그 상담 기능은 사주로 편하게 한가지 질문만 보고 싶을때 보는거야 실제 서비스에 맞는 문구를 쉽고 재밌게 서비스 전반을 다 조사해서 고쳐줘") — 레지스트리 desc·question, 번역, 홈 타일 부제 → `33c4e945cf` `660c5dc0f3` `27959e8abf` `eae7be3cb6` `5abfebe3cd`, 가격 표기 수정 `9262e41d81` `f7061cd3c6` (push `eb1d3e043a`)
- [x] 2. 데스크톱 네오 반쪽 오버라이드 점검(F) → `26c783fc9f`(홈 푸터 고지문) · `cc3fd4b30a`(입력 폼 보조 글자) · `0c3bcfa790`(결과 부속 카드). 카탈로그는 미달 0 이라 커밋 없음
- [x] 3. `lib/marketing/home-categories.mjs` + 커버리지 테스트 3개 + 변이 확인 → `68ff26a1db`
- [x] 4. `styles/ggulggul-kit.css`(토큰·카드·칩) → `4b508cbd56` (링크 안 함). 하네스 `.tmp/ux-reorg/kit/` 실측: 본문 대비 최저 연이 4.99(선택 칩·무료 배지)·네오 6.28, 선택 칩 테두리 6.36/10.72, CTA 테두리 3.63/13.65, 포커스 링 6.09/6.98, 칩·전체 보기 높이 44px, CTA 56px, 글자색 종류 연이 3·네오 5, 360 가로 넘침 0, 반복 애니메이션 0, reduced-motion 애니메이션·전환 0. body 에만 neo-mode 를 붙여도 결과 동일. visual-checker 4캡처 PASS. 판단: 네오 보조 글은 `--cd-card-meta-color`(같은 라벤더, 알파 .82)를 씀 — `--cd-text-muted` 도 4.93 으로 통과했으나 가는 한글 획이 약해 보인다는 판정. 선택 칩은 채움 대신 테두리+틴트+체크(DESIGN.md §5). 칩 줄은 `contain: inline-size`, 화면 끝까지 스크롤은 `.gk-chips--bleed`. 남은 선택 과제: 크림 밴드 위 카드 테두리(`--cd-card-border`) 대비 약 1.17:1
- [x] 5. 홈 재배치(템플릿·빌드·CSS 교체·`route()` 분기) + 순서 테스트·verify 갱신 → `bd5c9970a4`(홈 설계 B) · `ea29b3686d`(브라우저 verify 9개) · `986fa025ba`(.ignore 미러 등록). 수치는 아래 '실측 메모 (5단계)'
- [x] 6. 카탈로그 화면(C) → `4e0b56eb1c`(카탈로그 설계 C·미러) · `a83ef373e0`(테스트 7) · `f9efb9e241`(브라우저 verify 7) · `064110bff7`(home-service-registry 배치 범위). 수치는 아래 '실측 메모 (6단계)'. 🔴 P2 push 보류: main AI Locale Gate 빨강(baf95312ad, 다른 세션)
- [x] 7. 태극 블록 리디자인(E-4~8) + 결과 화면 섹션 간격 → `2ef17d4091`(마크업·CSS·미러·sitemap 원장). E-10: 삭제 없음(규칙 유지) — 아래 '실측 메모 (7단계)'. 🔴 P2 push 여전히 보류(main AI Locale Gate 빨강)
- [x] 8. 모션 다듬기 + 옛 CSS 정리(3면 grep 뒤 별도 커밋) → `06de4f7709`(카드 등장 모션) · `469f56d5b0`(이미 그려진 카드 깜빡임 방지) · `f0dad6c798`(옛 규칙 756개 삭제) · `048874c4d8`(시각 잔여 3건). home-funnel.css 264,440 B → 171,392 B(시각 수정 뒤 172,098 B), `!important` 행 104 → 86. E-10 A·C: build:cf 실패(다른 세션 Next dev 서버 가드)로 재측정 못 함 → 규칙 유지. 수치는 아래 '실측 메모 (8단계)'
- [~] 9. App Router 맞춤(G) — **후속 과제로 보류**: App Router 렌더를 로컬에서 검증할 수 없다(`build:cf` 는 다른 세션의 Next dev 서버 가드 `[no-dev-server] BLOCKED` 에 막히고, 정적 서버는 App Router 경로에 404). 구현하지 않음. 재개 조건은 `docs/design/ggulggul-ux-reorg-audit-2026-12.md` 7절
- [x] 10. 감사 문서·`CONTEXT_AUDIT.md`·디자인 문서 갱신, 최종 검증, push, 워크트리 배수, 이 문서 `status: done`

## 실측 메모 (0·1단계)
- 문서 사실 4(목적 필터 누락 버그)는 origin/main 에서 재현되지 않음: 런타임 카탈로그 88개, 미태깅 0, 필터 누락 0(JSDOM 부트 실측).
- 선행 실패(변경 전부터): `home-service-separation.test.cjs:24`(`.yh-featured-grid > article` 12≠4), `verify-home-funnel.cjs`·`verify-illustrated-home.cjs`·`verify-yehwa-home.mjs`(낡은 단언).
- 태극 블록: 1280 neo 변경 전 kicker 1.7·title 1.0 → 변경 후 13.1·16.7. 옛 `::before` 후광 링은 표면 레이어로 바뀌어 사라짐(7단계에서 메달리온 교체).

## 실측 메모 (2단계, F)
- 모바일 전용 블록 `cd-clean-editorial-v20260706`(index.html 4698~5013)의 색 규칙 197개: 연이 125·네오 46·공통 26. 그중 `html.cd-mobile-runtime` 게이트가 없는(=미디어만 벗기면 데스크톱에도 걸릴) 네오 규칙은 4702-4703·4707·4711·4839·4892·4926-4931·5004-5006 뿐이고, 1280 네오 여정 스캔에서 이들 때문에 생긴 미달은 0건. 데스크톱 네오 미달은 "모바일에만 고친 것"이 아니라 모든 폭에 있던 옛 `body.neo-mode` 반쪽 규칙이 원인이었다(입력 폼만 예외: 모바일은 4772-4784 의 강제 규칙이 덮고 데스크톱은 `--moon-text-secondary` .6 그대로).
- 1280 네오 실미달(뷰포트 재측정 기준) 전→후: 홈 3→1(남은 1 = 비활성 이전 화살표, 예외), 카탈로그 0→0(픽셀 미달 6 은 dialog 안 샘플링 오탐, 계산색 9.9~14.8:1), 입력 3→0, 결과 22→14(남은 것: 장식 파티클 `.lb-p`(aria-hidden) 11, 이모지 `#heroAnimal`, 연애 비책 CTA(content-visibility 전환 순간 오탐, 정착 후 겹침 없음 실측), `.sim-rank-1` 3.92:1(테마 무관, 보고만)).
- 연이 1280 결과·홈·입력 실미달 집합은 전후 동일(새 미달 0). 네오 360·390·430 도 새 미달 0.
- 함정: 스캐너 정적 서버 `.tmp/ux-reorg/serve-public.mjs` 는 `createReadStream().pipe()` 만 해서 끊긴 요청의 파일 핸들을 놓지 않는다. 그 서버(4180)가 `public/feature-details/assets/new-year-ai-960.webp` 를 잡고 있어 `npm run sync:public` 의 2단계(`sync:marketing-copy`)가 EPERM 으로 죽는다. 이번엔 1단계(`sync-legacy-static-to-public.mjs`)만 고정점까지 돌리고 반쯤 쓰인 `public/feature-details/*.json` 은 되돌렸다(이 단계 입력은 안 바뀜, `verify-public-mirror-fresh` OK). 다음 sync 전에 4180 서버를 재시작하거나 `.tmp/ux-reorg/f/serve-public-fixed.mjs`(res close 시 stream.destroy)를 쓴다.

## 실측 메모 (3단계, 카테고리 정본)
- 필터 누락 버그 없음(실측): 런타임 카탈로그 88개(레지스트리 64 + 긁은 타일 24), 데스크톱·detached 동일, 미태깅 0, purpose 필터 누락 0. 문서 사실 4 는 현재 main 에서 재현되지 않는다. 카테고리 판정을 매핑으로 하는 설계는 그대로 간다.
- 키 = `window.CodeDestinyAllFortunes.keyOf(item)`: 레지스트리 id, 없으면 `action:` → `feature:` → `href:`(finder 의 `normHref`: 쿼리·해시·끝 슬래시 제거) → `collection:`. registerKeys 와 같은 순서라 88개 키가 유일·비어 있지 않음(테스트가 단언).
- 정본 `lib/marketing/home-categories.mjs`: `HOME_CATEGORIES`(7, icon 은 아이콘 식별자 sun·heart·coin·compass·mirror·cards·home — 그림은 4·5단계에서 정한다), `CATEGORY_BY_SERVICE`(84, 한 키를 두 카테고리에 적으면 로드 시 예외), `NON_FORTUNE_KEYS`(4), `categoryOf(key)`, `categoryForHash(value)`(카테고리 id 또는 옛 purpose → 카테고리, 6단계 칩 해석용). `HOME_CONCERN_GROUPS` 파생화는 5단계(보정 7).
- 테스트(`home-catalogue-coverage.test.js`): ①모든 키가 매핑·제외 중 정확히 한 곳(데스크톱·detached) ②매핑 값은 유효 id, 매핑·제외 키는 모두 카탈로그에 있음 ③meta.purposes 9개가 각각 정확히 한 카테고리의 legacyPurposes 에. 변이: `tarot-ijik` 줄 삭제 → ① 실패("tarot-ijik: missing from home-categories.mjs (desktop)"), 가짜 `ghost-service` 추가 → ② 실패("stale key not in catalogue: ghost-service"), 되돌림.
- 초안 대비 판단: `karma-destiny-ai`(붉은 실) love→flow — 실제 내용은 반복되는 선택·카르마(purposes life·self)로 연애 전용이 아니다. `action:openOlympusOracleModal` flow→today — 날짜별 '오늘의 신탁'. 나머지는 문서 초안 그대로(`career-style` 은 work).

| 카테고리 | 수 | 키 |
|---|---|---|
| today 오늘의 운세 | 12 | daily-fortune, today-hub, omikuji, royal-tea-oracle, action:openHwatuModal, stonehenge-runes, href:/oracle/sikojen-povailu, nakshatra-muhurta, tarot-crystal-soul, tarot-numerology, href:/fortune-teller-fish.html, action:openOlympusOracleModal |
| love 연애·궁합 | 12 | love-secret-ai, master-love-codex, fortune-tea-house, tarot-love-relationship, tarot-mindscan, tarot-reunion, nakshatra-compat, mbti-animal-compat, feature:sukuyo-compatibility-ai, saju-compatibility, href:/saju/destiny-meeting-place, action:openDestinyBias |
| work 재물·일 | 3 | neo-operation-room, tarot-ijik, career-style |
| flow 인생 흐름 | 23 | saju, new-year-ai, life-book-ai, fusion-fortune, feature:life-fortune-ai-consultation, heukwol, karma-destiny-ai, ziwei, action:navigateToZiweiChart, action:gotoZiweiPremium, astrology, action:gotoAstrologyPremium, vedic, feature:vedic-ai-consultation, href:/vedic, sukuyo, nakshatra-ai, nakshatra, manse, destiny-compass, href:/destiny-island.html, saju-sibyl, nakshatra-vvip-codex |
| self 나·마음 | 20 | human-design, saju-fpti, psychotest, physiognomy, animal-destiny, action:openPastLifeFaceApp, palm-reading, animal-totem, saju-guardian, action:openYeonStarHug, famous-saju, neville-meditation, yoga-guru, action:openCosmicSoulMeditation, action:openTarotHealingModal, action:openTarotSelfEsteemModal, dream, dream-psycho-analysis, action:openDestinyFlowerStudio, href:/blood-type-app.html |
| ask 질문·타로·신탁 | 12 | tarot, fortune-chat, neo-consultation, tarot-year-fortune, tarot-celestial-harmony, href:/tarot/prompt-maker, href:/fortune/prompt-hub, juyuk-turtle, kemet-oracle, ifa-oracle, maya, geomancy-oracle |
| family 가족·생활 | 2 | naming-ai, href:/pet-saju.html |
| (제외) NON_FORTUNE_KEYS | 4 | luck-sync-diary, music, novel, points |

- 검증: `node --test home-catalogue-coverage + home-service-finder + profile-fortune-finder` 69/69, sync:public 2회 diff 해시 동일(`80546bae…`), sitemap 변화 0, `check:fast --base=7b57e8f72f` critical 승격 exit 0(jest 540 suites / 9699 pass), 커밋 뒤 `verify-public-mirror-fresh` OK.

## 실측 메모 (5단계, 홈 재배치 B)
- 구조(위→아래): 히어로(`#cdhTitle` 그대로, 금색 CTA "무료로 내 사주 보기" 1개, 56px) → 카테고리 7+전체(`#homeExplore`, `<a href="#services/<id>">`) → 무료로 바로 시작(`#cdhStart`, `HOME_START_IDS` 7개) → 대표 상담 4(`#cdSignatureConsult`, `<article>` 4 + 추가 카드 2는 `<div>`) + 접힌 고민별 비교(`details.yh-more-consults`) → 카테고리 섹션(`#homeServices`, 섹션당 최대 4, 그림 있는 카드 우선) → 웹툰 이야기 6(카드 + 접힌 '볼 수 있는 풀이' 장 링크, subgrid 로 카드 높이 통일) → 뮤직비디오·후기/도움(`.gk-home-trust`) → 이용권(`#cdhPass`) → 푸터 목록.
- 카테고리 전달: JSON 섬 `#cdHomeCategoryMap`(generated.json 형태 불변). `HOME_CONCERN_GROUPS` 는 home-categories 에서 파생. 키트 CSS 는 home-funnel.css 앞 `?v=` 링크.
- 보존 id: `#cdhTitle`·`#cdSignatureConsult`·`#cdSigGrid`·`#homeConcerns`·`#cdConcernPick`·`#homeServices`·`#homeStoryTitle`·`#cdhPass`·`#cdhPassSlot`·`#cdhMoonlightMv` 유지(verify-home-funnel 고유 id 목록). 사라진 표면: `.yh-finder`·`.cdh-all-cta`·`[data-featured-carousel]`·덱 모드 탭(verify 가 부재를 단언).
- 수치(전→후): home-funnel.css 247,452 B/1,792행 → 259,207 B/2,021행(추가만, 8단계에서 옛 규칙 정리). `!important` 선언 증가 0(행 수 103→104 는 주석 1줄), 새 색 리터럴 0. 금색 CTA 1개, 새 섹션 글자색 4종, 카드 변형 2종(표준·대표), 모바일 44px 미만 탭 0. 360 첫 화면에 히어로·카테고리 격자·'무료로 바로 시작' 머리가 들어옴(visual-checker).
- 결제 검토(paid-gate-auditor): 새 결함 1건 발견·수정 — 행사 종료 시 gk 카드 '무료' 배지가 정가로 돌아가지 않음 → `feature-pricing-store.js` `restoreCampaignPrices` 가 `.gk-card__badge--free` 를 `.gk-card__price` 로 교체 + `free-promo-expiry.test.mjs` 변이 확인. 경미 1건 수정 — 범위 가격에 `data-cd-play-kind="from"`. 가격 결정·결제 흐름 변경 없음. 홈 유료 카드 19개 × 4폭 모두 상세 시트 먼저, 결제 요청 0(`verify:detail-first-entry`).
- 해외 번역: 카드 이름 4개(스톤헨지 룬·이직 운명의 카드·숙요·나크샤트라 통합 상담·천체의 선율) `i18n/authored/homeOverseas-114.json`, 범위 가격은 기존 `home.yehwa.rangePrice`. 🔴 함정: `homeOverseas-*.json` 에 `_comment` 키를 넣으면 build-home-funnel.mjs:391 이 `value.ko` 를 읽다 죽는다.
- 🔴 함정: sync:public 이 `.ignore` 에 새 미러 줄을 넣는 것은 정상이다(되돌리면 verify-public-mirror-fresh 가 실패). 홈 마크업이 바뀔 때마다 `sitemap:generate` 를 다시 돌려야 check:fast 의 sitemap-drift 가 통과한다.
- 검증: check:fast PASS, check:pre-push PASS, verify-public-mirror-fresh OK, sync 2회 해시 동일. 브라우저: verify-home-funnel·illustrated-home·yehwa-home·consultation-home-browser(17)·typography-home(--home-only)·hero-firstpaint-lock·master-love-codex-flow·detail-first-entry(77)·world-search(6) PASS. node --test 홈 묶음 35/35 + home-overseas-runtime 11/11.
- 선행 실패 → 해소: home-service-separation:24(12≠4), verify-home-funnel·illustrated-home·yehwa-home 의 낡은 단언, detail-first-entry 의 옛 덱 블록. 이번 변경이 만든 실패 → 해소: home-overseas-runtime(번역 누락 5), reading-comics(장 목록 복원), yeoni-beauty-flow·neo-education 계약(추가 카드 `<div>`).
- 미검증: verify:internal-link-depth·verify:seo-heading-integrity 는 dist/out 이 없어 실행 불가(build:cf 안 돌림). title·description·canonical 은 HEAD 와 같고 H1 1개. verify-service-introduction-browser 는 홈(/)까지 PASS, 그 뒤 App Router 경로(/palm-reading/ 등)는 정적 서버에서 404라 미검증.
- 후속(6단계 이후): work·ask 칩은 6단계 전까지 대체 동작, 접힌 `.yh-more-consults` 는 옛 클래스(`yh-home cd-choice`)를 달고 있음 → 6단계에서 카탈로그로 흡수. 옛 CSS 정리는 8단계. 고민 토픽 `future` 카드 0개(8e3c5fe41a 부터 있던 데이터 공백). 시각 경미: '흑월의 경고' 장 버튼 1280 3줄, 대표 카드 높이 차, '네오의 별빛 진로 지도' 그림 1280 레터박스(contain 의도), 섹션 머리 화살표 오른쪽 1~2px, 카드 1개뿐인 행(가족 1·일 3), '무료로 바로 시작' 제목 크기가 다른 섹션 머리와 다름(1280), 대표 카드 '웹툰으로 알아보기' 모바일 줄바꿈.

## 실측 메모 (6단계, 카탈로그 C)
- 구조(위→아래): 검색 → sticky 칩(전체 + 카테고리 7, 44px 이상, 선택 칩 자동 스크롤) → 방법·가격 필터 한 줄 접힘 → 2열 gk-card 격자 → "고민별 상담 더 살펴보기" 접힘(`.yh-more-consults`, 카드 4). work·ask 칩은 실제 필터. 칩 변경 = pushState `#services/<id>`, 뒤로 = 이전 칩+스크롤 복원, CLS 0, 스켈레톤, View Transition(reduced-motion 에서 무동작).
- 영냥이·네오 1:1 비교(`#cdhYeongnyangiSlot`)는 홈 대표 상담에 남김: 스타일 72개 이상이 `#cdHomeFunnel` 범위라 카탈로그 안에서 CTA 가 19px 로 무너짐(복사하면 hex 16·!important 1 추가). HEAD 에서도 홈에서 늘 보이던 블록.
- 실측: nav-check 390/1280×일반/reduced 140 PASS·0 FAIL(scrollTop 900→900, CLS 0.0000). 해시 회귀: `#services/*`(7+옛 목적), `#services`, tarot, `#homeFinder` → 올바른 칩(390·1280). 대비 스캔 카탈로그 실패 0(8조합), 홈 계산 실패 수 HEAD 와 동일. 44px 미만 탭 0(8조합), 열 수 2/2/2/4, 루트 가로 넘침 0. home-funnel.css 259,207 → 264,440 B, 추가 80행(hex 0·!important 0·infinite 0)·삭제 0. 새 i18n 키 0(기존 키 재사용).
- 검증: check:fast PASS(540 스위트·9699 테스트), check:pre-push PASS, verify-public-mirror-fresh OK, sync 2회 해시 동일(머지 뒤 diff 0). 브라우저: verify-home-funnel·illustrated-home·yehwa-home(fixture·전체 셸)·detail-first-entry·world-search(8/8)·all-fortunes-journey(9 viewport)·consultation-home-browser(17)·typography-home(--home-only, 5) 전부 exit 0. paid-gate-auditor PASS(재확인), verify-payment-freeze 통과, visual-checker 통과(P2 4건 수정).
- 🔴 함정: window 의 popstate/hashchange 리스너는 capture 여부와 상관없이 등록 순서대로 돈다 → 먼저 등록된 오버레이 인라인 popstate(index.html)·`route()` 를 capture+stopImmediatePropagation 으로 앞지를 수 없다. 그래서 `CodeDestinyAllFortunes.ownsHistoryEntry`·`consumeHashNav` 훅을 두 곳에 넣었다. 상세·결제 시트가 위에 있으면(`afSurfaceOnTop`) 카탈로그는 뒤로를 가로채지 않는다.
- 🔴 함정: `cdOpenAllFortunes()` 를 인자 없이 부르면 모바일에서 마지막 컬렉션을 다시 연다(칩 없음). 해시·카테고리 진입은 `{search:true}`.
- 🔴 함정: 카탈로그 시트는 `#cdHomeFunnel` 밖이다 → yehwa-home 의 `.yh-more-consults` 찾기는 `#cdAllFortunesRoot` 도 본다. 키트 `.gk-chips` 의 scroll-snap 이 선택 칩 스크롤을 되돌려 카탈로그에서는 snap none + scroll-padding-end. 모바일 백스택은 `#services` 프래그먼트 이동을 뒤로로 취급 → home-funnel.js 가 모바일에서 클릭을 가로채 카탈로그를 직접 연다.
- 카드에서 뺀 것: question·resultFormat 줄, 신년 바로가기 칩(카테고리 칩으로 대체).
- 남은 디자인 과제(impeccable): P0 모바일 칩 레일 2줄(크롬 바 컬렉션 레일은 기존 기능 — 지우지 않음), P1 첫 카드 위 컨트롤 과다(390 에서 y≈445), 접힘 summary 스타일 3종 불일치, `padding-inline-end: 8.5rem`, `--gk-af-search-h` 를 JS 가 설정 안 함, 360px 다음 칩 힌트 약함.
- 범위 밖(보고만): `&purpose=` 쿼리를 아무 코드도 안 읽음(HEAD 동일), id `cdFinder`·`home` 없음(base acce6f8959 부터), verify-premium-finder·measure-home-score 낡음(`#fortuneGatewayDiscover`·`#cdFinder` 없음), 데스크톱 시트는 카드 진입 때 닫혀 포커스 복귀 없음(기존), finder 빈 상태 문구 하드코딩(~806, 기존). main AI Locale Gate 빨강: baf95312ad 의 scripts/neo-education-golden.mjs 가 LLM 호출 인벤토리에 없음 → 그 세션이 `node scripts/audit-ai-locale-calls.mjs --write` 검토 후 커밋해야 함(로컬 재현). 🔴 우리 P1 머지 push(eb1d3e043a)도 이미 빨간 main 위에 올라갔다.

## 실측 메모 (7단계, 태극 블록 E-4~8)
- 마크업: 여는 태그·`data-marker`·`data-key` 그대로. 메달 `<span class="saju-result-guide__medal" aria-hidden="true">`(인라인 SVG, 반면 색 `--srg-medal-dark/light` = 연이 `--cd-yehwa-night`/`pearl`, 네오 `night-deep`/`pearl`, 링 `--cd-yehwa-line` 헤어라인, 모바일은 안쪽 링 숨김)과 장식용 단계 `<ol class="saju-result-guide__steps" aria-hidden="true">`(번호 카운터, `result.sajuGuide.nav.*` 재사용, 새 번역 키 0). 블록 바로 뒤에 등장 모션용 인라인 스크립트 1개.
- 레이아웃: grid. 데스크톱 `minmax(0,38rem) auto`·메달 96px(세로 가운데), 640 이하 `"kicker medal" / "title title" / "desc desc" / "steps steps"`·메달 56px. `padding-right:138px`·`::after` 메달리온·640 `opacity:.22` 삭제. `max-width:calc(100% - 72px)` 는 이미 없었다(grep 0).
- 모션: 블록은 기본이 보이는 상태. IntersectionObserver(rootMargin 아래 25%)가 아직 안 보이는 위치에서 들어올 때만 `data-srg-motion="enter"` → 8px 상승·페이드(`--cd-dur-emph`)·메달 rotate(-24deg→0) 600ms, 끝나면 속성 제거. 이미 화면 안에서 나타나면 모션 없음(깜빡임 방지). reduced-motion 은 무장 자체를 안 하고 CSS 도 no-preference 미디어 안. 실측: 1회 재생·재진입 재생 0·reduce 애니메이션 0(390/1280).
- 섹션 간격: 결과 읽기 구간(표지~`#terms24Card`) 사이를 `--cd-sp-lg`(24px) 하나로. 전 16·20·24 혼재 → 후 13구간 모두 24(360·1280). `html body #resultPage :is(...)` 는 saju-reading.css:432 `margin:20px 0` 과 같은 무게로 맞춰 뒤에서 이기려는 것. 그 아래(`pf-showcase`~)는 16 유지. 남은 불규칙: destinySection 인라인 `margin:20px 0`, reportDashboard→lifebook 25, lifebook→더보기 1280 22(범위 밖으로 남김).
- 대비(전→후, kicker/title/desc, 전환 직후 포함 4폭×2모드): 연이 6.0~6.05/14.47~14.59/7.53~7.59 → 6.0~6.21/14.6~14.84/7.53~7.59, 네오 12.8~13.14/16.39~16.73/12.23~12.29 → 동일 이상, 전환 직후 최저 kicker 6.0·desc 6.98. 단계 칩 포함 텍스트 8개 미달 0. 메달·칩이 글자와 겹침 0(4폭×2모드, 박스 교차 실측), 가로 넘침 0.
- visual-checker: 1차 5항목 PASS, P1 1(구분선 위아래 25/11)·P2 4 → 수정 후 17/17, 모바일 링 3겹→2겹, 메달-제목 9→13px, 칩 굵기 600·desc 색. 설명 줄바꿈은 balance 로 바꿈(재판정은 안 받음). 전환 캡처 36px 어긋남은 재캡처에서 픽셀 차 0(캡처 타이밍).
- impeccable: 감지기(추출 하네스) 경고 2(single-font·flat-type-hierarchy — 하네스에 본문 글꼴·주변 문맥이 없어서 생긴 것으로 판단). 가이드의 '등장 모션이 보이는 기본을 가리지 말 것'에 맞춰 처음의 opacity:0 무장 방식을 버렸다. 정식 critique(설계 리뷰·감지기 두 서브에이전트)는 visual-checker 판정으로 대신했다.
- E-10 판정: **지우지 않음.** 공개 서빙(public/)에서 CSSOM 에서 규칙을 빼고 sticky 목차(nav·일반 링크·aria-current 링크)의 계산 스타일 전체(사용자 정의 속성 제외)를 비교(360·390·430·1280 × 연이·네오):
  - A(index.html 모바일 시트 `html:not(.neo-mode)/html.neo-mode #resultPage .saju-result-guide__nav a`): 8조합 동일.
  - C(readability 시트 `__nav a{font-size:.9rem;min-height:48px}`·640 `{font-size:.92rem}`): 8조합 동일.
  - B(priority 시트 `__nav`·`__nav a`·`:focus-visible`·`:last-child`): 다름 — 링크 `display:flex→block`·align/justify/text-align/word-break 를 이 규칙이 준다(살아 있는 규칙). 컨테이너 규칙만 빼도 `grid-template-columns` 가 다름.
  - deletion-auditor: A·C 3면 grep SAFE. 단 dist 에서는 `optimize-legacy-home-paint.mjs` 가 saju-reading.css 를 첫 페인트용 부분 시트로 바꾸며 nav 규칙(`a[aria-current]` 제외)이 빠진다 → 전체 시트가 붙기 전 구간에는 지금 A·C 가 목차 모양을 정한다. 지우면 그 구간에 B 의 검은 알약이 보인다. dist 를 빌드해 재지 않았으므로 '다르면 남긴다' 규칙에 따라 남겼다. 8단계에서 build:cf 뒤 그 구간을 재고, 같으면(또는 B 를 토큰 색으로 바꾼 뒤) 지운다.
- 검증: sync 2회 해시 동일(`bb4af21f…`), 커밋 뒤 verify-public-mirror-fresh OK, sitemap:generate(서명 5개 갱신)·`--check` OK, node --test saju-classic + first-visit 22/22, verify:hero-contrast·verify:mobile-detail-nonintrusive exit 0, check:fast exit 0(paid-gate 93/0, npm test 통과). check:fast 이후 바뀐 것은 설명 `text-wrap` 값 하나(pretty→balance) — 그 뒤 node --test·sitemap --check 만 다시 돌림.


## 실측 메모 (8단계, 모션·옛 CSS 정리)
- 카드 등장 모션: 관찰자 하나(`home-service-finder.js` 의 `armGkRise`, 공개 API `CodeDestinyAllFortunes.armRise`)가 홈 `#cdHomeFunnel .gk-card`(home-funnel.js 가 부름)와 카탈로그 카드(`appendBatch`)를 맡는다. 키트의 `.gk-rise`/`gkRiseIn`(220ms, `--gk-stagger` 40ms, 지연은 6장째에서 멈춤, no-preference 미디어 안) 재사용, 새 CSS 0. 무장 때 아래쪽 화면(또는 카탈로그 스크롤 상자) 밖에 있던 카드만, 아래 가장자리로 막 들어올 때(위 끝이 바닥에서 96px 이내 또는 48px 앞당김 띠 안) 1회. 이미 보이던·숨은·위에서 내려오는·가로 레일 밖 카드는 안 움직임. `animationend/cancel` 에서 클래스를 떼므로 시트를 다시 열어도 재생 0. reduced-motion 이면 무장 자체를 안 함.
- 🔴 함정: 관찰자가 늦게 알리는 카드(빠른 스크롤·점프)는 이미 불투명하게 한 번 그려진 상태다 → 거기서 opacity 0 부터 시작하면 깜빡인다(`469f56d5b0` 로 막음). Playwright 의 `#cdCookieEssentialBtn` 클릭은 그 버튼(홈 아래쪽 `#cdhCookieSlot`, y≈8000)으로 화면을 점프시킨다 — 모션 측정 전에 쿠키 버튼을 누르면 결과가 오염된다.
- 실측(정적 서버 4191, 휠 스크롤 60px×160): 390 카드 43 중 29 상승·1280 36 상승, 카드당 최대 1회, 재진입 0, 남은 `.gk-rise` 0. reduced-motion 32조합 애니메이션 0. 홈 CLS 0(전 조합). 카탈로그 모바일 스크롤 CLS 0.039(HEAD 오버레이 서버와 동일 — 컬렉션 머리 접힘, 모션 무관). 가로 넘침 0. 44px 미만 탭: 홈 `themeCheckbox`(1×1 숨은 input)·1280 테마 알약 81×34 — 기존, 카탈로그 0.
- 옛 CSS: 스크래치 `.tmp/ux-reorg/s8/dead-rules.mjs`(postcss, :is/:where/:has/:not 안 토큰은 사망 근거로 안 씀, 생성 스크립트·i18n·worker 포함 말뭉치)로 후보 757 → deletion-auditor 3면 grep SAFE-WITH-EXCEPTIONS. 예외 1: `#cdHomeFunnel .cdh-scene-art img`(CI 게이트 `verify-hero-firstpaint-lock.mjs:112` 가 단언) → 남김. 756 규칙 + 빈 @media 41 삭제. 보정 9 의 테스트 6개 + `home-banner-typography` 단언은 그대로 통과(테스트 수정 없음). keyframes 고아 0, 사용자 정의 속성 위험 0.
- 범위 밖(보고만): 같은 죽은 토큰 규칙이 `styles/concern-first-home.css`·`yehwa-home.css:199`·`theme-tokens.css:533`·`fortune-gateway.css` 에도 남아 있다. 지운 뒤 `#cdHomeFunnel .cd-sig-card--master{--tarot-hue}` 는 읽는 곳 없는 정의로 남음.
- 시각 잔여 3건 수정: 대표 카드 "웹툰으로 알아보기" 360~430 한 줄(안쪽 여백 14→10·간격 9→6), '무료로 바로 시작' 제목 21.28/35.84px 로 다른 섹션 머리와 같게(.yh-home h2 22px 이 이기던 것), 섹션 머리 꺾쇠 2px 안쪽(visual-checker: 열 끝 1px 안). 
- visual-checker 남은 지적(이번에 안 고침): 1280 '흑월의 경고' "챕터 자세히 보기" 3줄(5단계부터 알려진 것), 대표 카드 아래 버튼 높이 차, 추가 카드(`productActions`, 6단계 코드) 웹툰 버튼에 왼쪽 아이콘 없음, 네오에서 챕터 버튼 면이 밝은 분홍(웹툰 버튼은 어두움).
- 대비: `--motion=full` 스캔에서 새 viewport 미달처럼 보인 항목(gk 카드 제목·하단 내비·카탈로그 가격 칩)은 재검사 순간 카드 상승 애니메이션이 끼어든 측정 흔적 — reduced-motion 으로 HEAD(오버레이 서버 4193)와 같은 조합을 다시 재면 viewport 미달 수 동일, 계산 미달 새 1건은 bgImage 표본 오탐(계산 14.73·viewport 15.05). 결과 화면 360/390 연이 태극 desc 2.15 는 HEAD 에도 같은 값(7단계 등장 모션 도중 측정 흔적).
- E-10 A·C: `npm run build:cf` 가 `[no-dev-server] BLOCKED` 로 실패 — 다른 세션의 Next dev 서버가 떠 있다(이 워크트리엔 `.next` 없음). 우회 플래그는 쓰지 않았다. dist 첫 페인트 재측정 못 함 → '다르면 남긴다' 기본값대로 A·C 유지. 측정 스크립트는 `.tmp/ux-reorg/s8/e10.mjs`(전체 `saju-reading.css` 요청을 붙잡아 첫 페인트 구간을 만들고 CSSOM 에서 A·C 를 빼 계산 스타일 비교)로 남겨 두었다 — 다른 dev 서버가 없을 때 build:cf 뒤 `node .tmp/ux-reorg/serve-public.mjs <port> dist` + `node .tmp/ux-reorg/s8/e10.mjs http://127.0.0.1:<port>`.
- 검증: sync 2회 해시 동일(커밋마다), 커밋 뒤 verify-public-mirror-fresh OK, sitemap:generate 갱신 0, node --test(홈·보정 9·캐시 키·free-promo) 238/238, verify:hero-firstpaint-lock·verify-paid-gate-ui-regression·verify-style-sync PASS, 브라우저 verify 8개(home-funnel·illustrated-home·yehwa-home fixture/전체 셸·detail-first-entry·all-fortunes-journey·consultation-home-browser 17·typography-home 5) exit 0(삭제 직후와 최종 두 번).

## 실측 메모 (10단계, 마무리 2026-12-11)
- 문서: 감사 문서 `docs/design/ggulggul-ux-reorg-audit-2026-12.md`(신규), `docs/CONTEXT_AUDIT.md` 2026-12-11 항목 5개, `concern-first-ux.md`·`ggulggul-illustrated-home.md` 에 "2026-12 대체" 표기 → `ee1d34fa87`.
- 최종 push: 이 문서를 담은 커밋(`ee1d34fa87` 바로 다음 커밋)을 `git push origin HEAD:main`. push 직전 origin/main 에 새 커밋 0, 셸 변경 없음(sync 불필요). 직전 push `e9aaa32832` 의 main CI: Paid Flow Gates·AI Locale Gate·Main drift watchdog·Business Identity Gate·Secret Scan success, PR CI 는 확인 시점에 진행 중.
- 최종 검증
  - 통과: `check:ui`(test:node 6574개 중 6573 pass·1 skip·0 fail), `verify:mobile-journeys` OK, node --test coverage·saju-classic·first-visit 29/29, `i18n:check` OK, `verify-popular-top5-contrast.cjs`(1506 측정, 미달 0), `verify:hero-contrast`, `verify:mobile-detail-nonintrusive`, `generate-sitemap.mjs --check`(URL 1118), `check:fast`(문서 프로필).
  - 실패
    - `measure:touch-targets`(로컬 4197 `networkidle` 60초 시간 초과). 기준선에서도 같은 실패였다.
    - `verify:internal-link-depth`·`verify:seo-heading-integrity`: dist/out 이 없어 실행 불가(build:cf 차단).
- 최종 스캔(`scan-final`): 결과 화면 실미달 0. 홈 실미달은 모두 기준선에 있던 기존 요소다. 카탈로그 실미달은 계산 대비로 모두 통과(뷰포트 표본 오탐). 수치는 감사 문서 3절에 있다.
- visual-checker: 6캡처 모두 PASS(P2 메모만). 캡처 사본은 `D:\Development\Temp\claude\s\739217146533\scratchpad\ux-reorg-final\` 에 있다.
- 루트 `/`(H): `app/page.js` 는 이 작업에서 바뀌지 않았다(b6ecb0993c..HEAD 커밋 0). 연이 카드 href 는 `BRAND_FACTS` 의 `appEntryPath` = `/ggulggul/`, 영냥이 카드는 `/yeongnyangi/`. App Router 라 정적 서버에서는 렌더를 확인하지 못했다.
