# 꿀꿀 운세 `/ggulggul/` UX 재구성 감사 · 2026-12

status: done (2026-12-11). 9단계(App Router 맞춤 G)는 후속 과제로 보류.

기획·단계별 실측 원본: [docs/handoff/ggulggul-ux-reorg-2026-12-11.md](../handoff/ggulggul-ux-reorg-2026-12-11.md). 이 문서는 그 결과를 정리한 감사 기록이다. 수치는 모두 실측이며, 실측하지 못한 항목은 "미측정"으로 적었다.

이 문서가 대체하는 계약:
- [concern-first-ux.md](concern-first-ux.md): 고민 입구 3개 → 카테고리 7개.
- [ggulggul-illustrated-home.md](ggulggul-illustrated-home.md): 첫 화면 여섯 운세 3×2 → 카테고리 4×2. 여섯 체계는 '무료로 바로 시작' 레일로 옮김.

충돌 기록은 [CONTEXT_AUDIT](../CONTEXT_AUDIT.md)의 `2026-12-11` 항목에 있다.

## 1. 인벤토리

- **서비스 정본**: `js/core/service-registry.js`(64개). 런타임 카탈로그는 88개다. 레지스트리 64개에 컬렉션 타일에서 긁은 24개를 더한 수이고, 데스크톱과 detached 에서 같다(JSDOM 부트 실측).
- **카탈로그 키**: `window.CodeDestinyAllFortunes.keyOf(item)` 가 정한다. 레지스트리 id 가 있으면 그것을 쓰고, 없으면 `action:` → `feature:` → `href:` → `collection:` 순서로 만든다. `href:` 는 finder 의 `normHref` 를 거쳐 쿼리·해시·끝 슬래시를 뗀다. 88개 키는 모두 유일하고 비어 있지 않다(테스트가 단언).
- **매핑 정본(신규)**: `lib/marketing/home-categories.mjs`
  - `HOME_CATEGORIES`: 7개.
  - `CATEGORY_BY_SERVICE`: 84키. 한 키를 두 카테고리에 적으면 로드 시 예외가 난다.
  - `NON_FORTUNE_KEYS`: 4키.
  - 함수 `categoryOf(key)`, `categoryForHash(value)`. 후자는 카테고리 id 와 옛 purpose 를 모두 받는다.
  - `HOME_CONCERN_GROUPS`(`lib/marketing/yehwa-home.mjs`)는 이 파일에서 파생한다.
  - 셸에는 JSON 섬 `#cdHomeCategoryMap` 으로 전달한다. `yehwa-home.generated.json` 의 형태는 바뀌지 않았다.
- **보존한 id·해시**: 기획안 B 절의 목록 전부. 해시 회귀(390·1280)에서 `#services/<7개 id>`, 옛 목적 해시(`love|money|career|life|today|compatibility|self|family|etc`), `#services`, `tarot`, `#homeFinder` 가 모두 올바른 칩을 열었다.
- **사라진 표면**: `.yh-finder`, `.cdh-all-cta`, `[data-featured-carousel]`, 덱 모드 탭. 브라우저 verify 가 이 표면들이 없음을 단언한다.
- **홈 구조(위→아래)**
  1. 히어로: `#cdhTitle` 그대로, 금색 CTA "무료로 내 사주 보기" 1개(56px).
  2. 카테고리 7개 + 전체(`#homeExplore`, `<a href="#services/<id>">`).
  3. 무료로 바로 시작(`#cdhStart`).
  4. 대표 상담 4개(`#cdSignatureConsult`).
  5. 카테고리 섹션: 섹션당 카드 최대 4장.
  6. 웹툰 이야기.
  7. 뮤직비디오·후기·도움.
  8. 이용권(`#cdhPass`).
  9. 푸터 디렉터리.
- **카탈로그 화면**(`cdOpenAllFortunes` 표면, 새 라우트 없음)
  - 구성(위→아래): 검색 → sticky 칩(전체 + 7개, 44px 이상) → 방법·가격 필터(접힌 한 줄) → 2열 `gk-card` 격자 → "고민별 상담 더 살펴보기" 접힘.
  - 칩을 누르면 `pushState` 로 `#services/<id>` 를 남긴다. 뒤로가기는 직전 칩과 스크롤을 되살린다.
  - 스켈레톤과 View Transition 을 쓴다. reduced-motion 이면 움직이지 않는다.

## 2. 확정 카테고리 매핑

정본: `lib/marketing/home-categories.mjs`. 아래 표는 2026-12-11 에 모듈에서 직접 덤프한 결과다.

| 카테고리 | 수 | 흡수한 옛 purposes | 키 |
|---|---|---|---|
| `today` 오늘의 운세 | 12 | today | daily-fortune, today-hub, omikuji, royal-tea-oracle, action:openHwatuModal, stonehenge-runes, href:/oracle/sikojen-povailu, nakshatra-muhurta, tarot-crystal-soul, tarot-numerology, href:/fortune-teller-fish.html, action:openOlympusOracleModal |
| `love` 연애·궁합 | 12 | love, compatibility | love-secret-ai, master-love-codex, fortune-tea-house, tarot-love-relationship, tarot-mindscan, tarot-reunion, nakshatra-compat, mbti-animal-compat, feature:sukuyo-compatibility-ai, saju-compatibility, href:/saju/destiny-meeting-place, action:openDestinyBias |
| `work` 재물·일 | 3 | money, career | neo-operation-room, tarot-ijik, career-style |
| `flow` 인생 흐름 | 23 | life | saju, new-year-ai, life-book-ai, fusion-fortune, feature:life-fortune-ai-consultation, heukwol, karma-destiny-ai, ziwei, action:navigateToZiweiChart, action:gotoZiweiPremium, astrology, action:gotoAstrologyPremium, vedic, feature:vedic-ai-consultation, href:/vedic, sukuyo, nakshatra-ai, nakshatra, manse, destiny-compass, href:/destiny-island.html, saju-sibyl, nakshatra-vvip-codex |
| `self` 나·마음 | 20 | self | human-design, saju-fpti, psychotest, physiognomy, animal-destiny, action:openPastLifeFaceApp, palm-reading, animal-totem, saju-guardian, action:openYeonStarHug, famous-saju, neville-meditation, yoga-guru, action:openCosmicSoulMeditation, action:openTarotHealingModal, action:openTarotSelfEsteemModal, dream, dream-psycho-analysis, action:openDestinyFlowerStudio, href:/blood-type-app.html |
| `ask` 질문·타로·신탁 | 12 | etc | tarot, fortune-chat, neo-consultation, tarot-year-fortune, tarot-celestial-harmony, href:/tarot/prompt-maker, href:/fortune/prompt-hub, juyuk-turtle, kemet-oracle, ifa-oracle, maya, geomancy-oracle |
| `family` 가족·생활 | 2 | family | naming-ai, href:/pet-saju.html |
| (제외) `NON_FORTUNE_KEYS` | 4 | — | luck-sync-diary, music, novel, points |

- 합계: 매핑 84 + 제외 4 = 런타임 카탈로그 88.
- 초안에서 바꾼 것은 두 가지다.
  - `karma-destiny-ai`(붉은 실): love → flow. 실제 내용은 반복되는 선택과 카르마를 다루고(purposes life·self), 연애 전용이 아니다.
  - `action:openOlympusOracleModal`: flow → today. 날짜별 '오늘의 신탁'이다.
- `work`(3개)와 `family`(2개)는 다른 카테고리에서 옮겨 채우지 않았다(기획안 지시).
- 커버리지 테스트(`__tests__/ui/home-catalogue-coverage.test.js`, fail-closed)는 세 가지를 단언한다.
  1. 모든 카탈로그 키가 매핑과 제외 목록 중 정확히 한 곳에 있다(데스크톱·detached).
  2. 매핑 값이 모두 유효한 카테고리 id 이고, 카탈로그에 없는 키가 매핑에 남아 있지 않다.
  3. 옛 purposes 9개가 각각 정확히 한 카테고리의 `legacyPurposes` 에 있다.
- 변이 확인
  - `tarot-ijik` 줄을 지우면 ①이 실패했다.
  - 가짜 키 `ghost-service` 를 넣으면 ②가 실패했다.

## 3. 전후 수치

| 항목 | 전 | 후 | 근거 |
|---|---|---|---|
| `styles/home-funnel.css` 크기 | 247,452 B | 172,098 B | `wc -c`. 기준은 기획 시점 `b6ecb0993c` 대 최종. 5·6단계 추가로 264,440 B 까지 늘었다가 8단계에서 옛 규칙 756개와 빈 `@media` 41개를 지웠다 |
| `home-funnel.css` `!important` 행 | 103 | 86 | `grep -c` |
| `styles/ggulggul-kit.css`(신규) | — | 15,855 B, `!important` 0, hex 0 | `wc -c`·`grep` |
| 새 `!important` 선언 | — | 0 | 단계별 diff |
| 새 색 리터럴(hex) | — | 0 | 단계별 diff |
| 반복 애니메이션 | 1(`cdhPetalDrift`, 히어로 꽃잎) | 1(같은 것, 기존) | 새 반복 애니메이션 0 |
| 금색 채움 CTA(홈) | 미측정(정량 기록 없음) | 1(히어로 "무료로 내 사주 보기", 56px) | 5단계 실측 |
| 카드 변형(홈 새 섹션) | 미측정(여러 계열이 섞여 있었음: `cd-picker-card`·`basic-fortune-card`·`cdh-free-card`·`cd-sig-card` 등) | 2(표준 `.gk-card`, 대표 `.gk-card--feature`) | 5단계 실측 |
| 새 섹션 글자색 종류 | 미측정 | 4(키트 하네스: 연이 3·네오 5) | 4·5단계 실측 |
| 44px 미만 탭(홈, 모바일) | 미측정(기준선 `measure:touch-targets` 시간 초과) | 0. 예외는 둘 다 기존 요소: `themeCheckbox`(1×1 숨은 input), 1280 테마 알약 81×34 | 5·8단계 실측 |
| 44px 미만 탭(카탈로그) | 미측정 | 0(8조합) | 6단계 실측 |
| 태극 블록 1280 네오 kicker / title | 1.7 / 1.0 | 13.1 / 16.7(최종 12.8~13.14 / 16.39~16.73) | 1·7단계 스캔 |
| 태극 블록 연이 kicker / title / desc(4폭, 전환 직후 포함) | 6.0~6.05 / 14.47~14.59 / 7.53~7.59 | 6.0~6.21 / 14.6~14.84 / 7.53~7.59 | 7단계 스캔 |
| 홈 CLS | — | 0(모든 조합) | 8단계 실측 |
| 결과 화면 섹션 간격 | 16·20·24px 혼재 | 13구간 모두 24px(`--cd-sp-lg`) | 7단계 실측 |

화면별 대비 미달 수는 스캐너(`.tmp/ux-reorg/scan.mjs`)로 쟀다. 스캐너는 계산된 글자색을, 글자를 투명하게 만든 상태로 찍은 배경 픽셀 위에 합성해 대비를 잰다(요소마다 25번째 백분위). 미달 기준은 일반 글자 4.5:1, 큰 글자 3:1 이다.

| 화면·모드·폭 | 변경 전 픽셀 미달(`scan-before`) | 최종 픽셀 미달 | 최종 실미달(뷰포트 재검사) | 실미달 중 기준선에 없던 것 |
|---|---|---|---|---|
| 홈 연이 360/390/430/1280 | 16 / 16 / 16 / 26 | 32 / 32 / 33 / 54 | 6 / 6 / 6 / 17 | 0 |
| 홈 네오 360/390/430/1280 | 11 / 10 / 10 / 7 | 19 / 18 / 18 / 13 | 5 / 4 / 4 / 0 | 0 |
| 카탈로그 연이 360/390/430/1280 | 측정 안 됨 / 〃 / 〃 / 5 | 1 / 1 / 1 / 11 | 1 / 1 / 1 / 6 | 계산 대비 통과(아래) |
| 카탈로그 네오 360/390/430/1280 | 측정 안 됨 / 〃 / 〃 / 6 | 1 / 1 / 1 / 3 | 1 / 1 / 1 / 2 | 계산 대비 통과(아래) |
| 결과(태극 블록) 연이 4폭 | 0 / 0 / 0 / 1 | 0 | 0 | 0 |
| 결과(태극 블록) 네오 4폭 | 0 / 0 / 0 / 3 | 0 | 0 | 0 |

- 최종 스캔: 2026-12-11, `public/` 정적 서빙, reduced-motion, `node .tmp/ux-reorg/scan.mjs final --screens=home,catalog,result`.
- 두 스캔은 측정 대상 수가 다르다. 최종 스캔은 새 홈의 글자 요소를 더 많이 잡는다(390 기준 185 → 347). 그래서 픽셀 미달 수를 전후로 직접 비교하면 안 된다. 판정에는 "실미달" 열을 쓴다. 실미달은 화면 안으로 스크롤한 뒤 다시 샘플링해도 기준 아래로 남는 항목이다.
- 홈의 실미달은 모두 변경 전에도 있던 기존 요소다.
  - 1280 연이 사업자 정보 접힘 `#cdFooterBusinessDetails`: `#aaa`·`#888` 이 크림 배경 위에 있어 2.2~3.4:1.
  - 관리자 `#cdAdminFlowerBtn`.
  - 상단 메뉴 패널의 `.cdh-account-btn`(`마이`·`이용권 · 월정석`·`고객센터`·`대표 상담`). 캡처 순간 히어로 그림 위에 겹쳐 샘플링된다.
  - `.yh-moon-rule` 장식.
- 카탈로그 실미달은 계산 대비로는 모두 통과한다. 위쪽 컬렉션 레일의 선택된 "전체" 알약은 연이 5.74:1, 네오 9.94:1 이다. 1280 필터 칩의 개수·가격대 라벨은 4.98~8.31:1 이다. 뷰포트 표본이 알약 가장자리나 시트 뒤 페이지를 잡은 오탐으로 판단한다. visual-checker 도 픽셀로 "전체" 알약을 6.59:1(연이 390)로 재서 통과로 판정했다. 1280 필터 칩은 캡처에서 접혀 있어 눈으로 판정하지는 못했다.

- 해석 주의
  - 변경 전 모바일 카탈로그는 스캐너가 시트를 열지 못해 `texts=0` 이었다. 그 칸의 0 은 측정되지 않았다는 뜻이다.
  - 1280 네오 카탈로그의 픽셀 미달 6건은 dialog 안 샘플링 오탐이었다. 계산색 대비는 9.9~14.8:1 이다.
  - 결과 화면 1280 에 남은 미달은 범위 밖 장식 요소다. 장식 파티클 `.lb-p`(aria-hidden) 11건, 이모지 `#heroAnimal`, `.sim-rank-1`(3.92:1, 테마 무관)이 여기에 해당한다. 아래 6절에 적었다.

## 4. "필터 누락 버그 없음"(실측)

기획안의 사실 4는 "`data-cd-methods/purposes` 가 붙은 타일이 26개뿐이라 필터를 켜면 나머지가 빠진다"였다. 이 가설은 origin/main 에서 재현되지 않았다.

- JSDOM 부트로 실측했다. 런타임 카탈로그 88개, 미태깅 0, purpose 필터 누락 0 이다. 데스크톱과 detached 결과가 같다.
- 카테고리 판정은 그래도 `CATEGORY_BY_SERVICE` 매핑으로 한다. 한 서비스가 purposes 를 여럿 가질 수 있어서, 매핑을 써야 '정확히 한 카테고리'를 보장할 수 있다.
- 체계(methods) 필터 로직은 바꾸지 않았다.

## 5. `!important` 예외

- 새로 추가한 `!important` 는 0개다(키트 0, 홈 CSS 순감 17행).
- 태극 블록(E-3)은 표면을 `::before` 층에 그렸다. 그래서 `body.neo-mode .card{background:…!important}`(`styles/fortune-ui.css`)와 싸우지 않고 그 위를 덮는다. 기획안이 허용한 "토큰 블록에 한해 2개 이하" 예외는 쓰지 않았다.
- 1단계에서는 index.html 모바일 미디어 안에 있던 태극 블록 `!important` 규칙을 지웠다.
- `home-funnel.css` 에 남은 86행은 모두 이번 작업 전부터 있던 것이다. 그중 무엇을 더 줄일 수 있는지는 조사하지 않았다(후속).

## 6. E-10 결정: 블록 밖 목차(nav) 규칙 A·C 는 남긴다

결정: **지우지 않는다.** 규칙 B 는 살아 있다.

| 규칙 | 위치 | public/ 실측(4폭 × 2모드) |
|---|---|---|
| A | index.html 모바일 시트 `html:not(.neo-mode) #resultPage .saju-result-guide__nav a`, `html.neo-mode #resultPage .saju-result-guide__nav a` | 빼도 8조합 계산 스타일 동일 |
| B | priority 시트 `__nav`·`__nav a`·`:focus-visible`·`:last-child` | 다름. 링크의 `display:flex→block`, align·justify·text-align·word-break 가 이 규칙에서 온다(살아 있음) |
| C | readability 시트 `#resultPage .saju-result-guide__nav a{font-size:.9rem;min-height:48px}`, 640 `{font-size:.92rem}` | 빼도 8조합 계산 스타일 동일 |

- deletion-auditor 는 A·C 를 3면 grep SAFE 로 판정했다.
- 그래도 남긴 이유는 dist 의 첫 페인트 구간이다.
  - dist 에서는 `optimize-legacy-home-paint.mjs` 가 `saju-reading.css` 를 첫 페인트용 부분 시트로 바꾼다. 이때 nav 규칙이 빠진다(`a[aria-current]` 는 남는다).
  - 그래서 전체 시트가 붙기 전에는 A·C 가 목차 모양을 정한다. A·C 를 지우면 그 구간에 B 의 검은 알약이 보일 수 있다.
- 8단계에서 `npm run build:cf` 가 `[no-dev-server] BLOCKED` 로 실패했다. 다른 세션의 Next dev 서버가 떠 있었기 때문이다. dist 를 만들지 못해 재측정하지 못했고, "다르면 남긴다" 기본값대로 A·C 를 유지했다.

### 재측정 방법

측정 스크립트는 `.tmp/ux-reorg/s8/e10.mjs` 에 있었다. `.tmp/` 는 워크트리 배수 때 지워지므로 핵심 절차를 여기에 옮긴다.

1. 다른 Next dev 서버가 없을 때 `npm run build:cf` 로 dist 를 만든다. 우회 플래그는 쓰지 않는다.
2. dist 를 정적 서빙한다. 끊긴 요청의 파일 핸들을 닫는 서버를 쓴다. 응답이 `close` 될 때 `stream.destroy()` 를 해야 한다. 그러지 않으면 뒤이은 `sync:public` 이 EPERM 으로 죽는다.
3. Playwright 로 360·390·430·1280 × 연이·네오, 8조합을 돈다. 컨텍스트 설정은 다음과 같다.
   - 모바일이면 `isMobile`·`hasTouch` 와 Android UA 를 쓴다.
   - `reducedMotion:'reduce'`, `serviceWorkers:'block'`, `locale:'ko-KR'`.
   - init script 로 다음을 심는다: 테마 `localStorage.fortuneThemeModeStateV1 = 'neo'|'pig'`, 첫 방문 안내 dismissed, `sessionStorage.privacyAgreed`, 대표 상담 팝업 닫힘, mock 로그인 `fortune_auth_user`/`fortune_auth_token`.
4. 네트워크 라우팅
   - 다른 origin 요청은 abort 한다.
   - `/api/rpg/*` 는 404 로 응답한다.
   - 나머지 `/api/*` 는 mock JSON 으로 응답한다: `{ok:true, authenticated:true, user, profiles:[1990-05-15 09:30 양력 여성 서울], currentId, items:[], products:[], data:{}}`.
   - **`/styles/saju-reading.css` 요청은 응답하지 않고 붙잡는다.** 이렇게 해야 첫 페인트 구간이 유지된다. `--allow-full` 이면 통과시켜 전체 시트 상태를 잰다.
5. `/ggulggul/` 를 연 뒤 다음을 기다린다.
   - `cdOneStepFreeSajuEntry` 가 함수가 될 때까지.
   - `__cdDestinyProfileServerReady`, 로그인 세션, 현재 프로필의 birth 가 준비될 때까지.
6. `cdOneStepFreeSajuEntry()` 를 호출한다. `#resultPage nav.saju-result-guide__nav` 의 높이가 0 보다 커질 때까지 기다리고, 800ms 를 더 둔다.
7. 다음 세 요소의 계산 스타일 전체를 스냅샷으로 찍는다. `--` 사용자 정의 속성은 뺀다.
   - nav
   - 일반 링크
   - `aria-current` 링크
8. 모든 styleSheets 를 재귀로 돌며 A·C 규칙을 `deleteRule` 로 뺀다.
   - A: 셀렉터가 `^html(:not\(\.neo-mode\)|\.neo-mode) #resultPage \.saju-result-guide__nav a$`.
   - C: 셀렉터가 정확히 `#resultPage .saju-result-guide__nav a` 이고, 본문에 `font-size` 가 있으며 `display` 는 없음.
9. 다시 스냅샷을 찍어 속성별로 비교한다. 8조합 모두 차이가 0이면 A·C 를 별도 커밋으로 지운다. B 를 토큰 색으로 바꾼 뒤 지우는 방법도 된다. 차이가 하나라도 있으면 남긴다.

## 7. 9단계(App Router 맞춤 G): 후속 과제로 보류

- 대상: `/consultations/` 목록, `app/features/FeatureIntroductionCatalog.tsx`, 신설 `app/components/catalog/CategoryTabs.tsx`·`ServiceCard.tsx`.
- 보류 이유: 지금은 App Router 렌더를 로컬에서 검증할 수 없다. `build:cf` 는 다른 세션의 Next dev 서버 가드(`[no-dev-server] BLOCKED`)에 막히고, 정적 서버는 App Router 경로에 404 를 낸다. 검증할 수 없는 변경을 머지하지 않는다는 규칙에 따라 구현하지 않았다.
- 재개 조건: 다른 dev 서버가 없을 때 `build:cf` 를 성공시키거나 `npm run dev`(mock)를 띄운다. 설계는 기획안 G 절을 그대로 따른다. 바뀌는 것 없이 `LazyMotion`, `layoutId` 탭 인디케이터, `AnimatePresence mode="popLayout"`, 네오 단일 테마로 간다.

## 8. 범위 밖 발견(고치지 않음, 후속 과제)

기획·조사 단계:
- `cd-clean-editorial-v20260706` 시트의 `@media` 블록이 `</style>` 까지 닫히지 않는다.
- DESIGN.md 와 design-canon 이 적은 `theme-tokens.css` 행 번호가 실제와 50행 이상 어긋난다.
- `scripts/verify-internal-link-depth.mjs:72` 주석의 "`/` 는 301" 이 낡았다.
- `ggulggul-illustrated-home.md` 는 대표 덱을 6장으로 적지만 코드는 4장이다.
- `vars.quick`·`vars.consultationMethods` 는 빌드에서 만들지만 템플릿이 쓰지 않는다.

4단계(키트):
- 크림 밴드 위 카드 테두리(`--cd-card-border`) 대비가 약 1.17:1 이다.

5단계(홈):
- 고민 토픽 `future` 의 카드가 0개다. `8e3c5fe41a` 부터 있던 데이터 공백이다.
- 1280 에서 '흑월의 경고'의 "챕터 자세히 보기" 버튼이 3줄로 접힌다.
- 대표 카드 아래 버튼 높이가 서로 다르다.
- '네오의 별빛 진로 지도' 그림이 1280 에서 레터박스로 보인다(`contain` 의도).
- 카드가 1개뿐인 행이 있다(가족 1, 일 3).
- `verify-service-introduction-browser` 의 App Router 경로(`/palm-reading/` 등)는 정적 서버에서 404 라 검증하지 못했다.

6단계(카탈로그):
- 디자인 과제(impeccable)
  - P0 모바일 칩 레일이 2줄이다. 크롬 바의 컬렉션 레일은 기존 기능이라 지우지 않았다.
  - P1 첫 카드 위 컨트롤이 많다. 390 에서 첫 카드가 y≈445 에 온다.
  - 접힘 summary 스타일이 3종으로 서로 다르다.
  - `padding-inline-end: 8.5rem` 이 남아 있다.
  - `--gk-af-search-h` 를 JS 가 설정하지 않는다.
  - 360px 에서 다음 칩이 있다는 힌트가 약하다.
- `&purpose=` 쿼리를 읽는 코드가 없다(HEAD 에서도 같음).
- id `cdFinder`·`home` 이 셸에 없다(base `acce6f8959` 부터).
- `verify-premium-finder`·`measure-home-score` 가 낡았다. 둘이 찾는 `#fortuneGatewayDiscover`·`#cdFinder` 가 없다.
- 데스크톱 시트는 카드로 진입할 때 닫히는데, 포커스가 원래 자리로 돌아오지 않는다(기존).
- finder 빈 상태 문구가 하드코딩돼 있다(`home-service-finder.js` ~806, 기존).
- 영냥이·네오 1:1 비교(`#cdhYeongnyangiSlot`)는 홈 대표 상담에 그대로 두었다. 스타일 72개 이상이 `#cdHomeFunnel` 범위라서, 카탈로그로 옮기면 CTA 가 19px 로 무너진다.

7단계(결과 화면):
- 섹션 간격이 남은 곳에서 고르지 않다.
  - destinySection 인라인 `margin:20px 0`.
  - reportDashboard→lifebook 25px.
  - 1280 lifebook→더보기 22px.
- 결과 1280 남은 대비 미달: 장식 파티클 `.lb-p`(aria-hidden), 이모지 `#heroAnimal`, `.sim-rank-1` 3.92:1(테마 무관).

8단계(정리):
- 같은 죽은 토큰 규칙이 `styles/concern-first-home.css`·`yehwa-home.css:199`·`theme-tokens.css:533`·`fortune-gateway.css` 에도 남아 있다.
- `#cdHomeFunnel .cd-sig-card--master{--tarot-hue}` 는 읽는 곳 없는 정의로 남았다.
- visual-checker 지적
  - 추가 카드(`productActions`)의 웹툰 버튼에는 왼쪽 아이콘이 없다.
  - 네오에서 챕터 버튼 면이 밝은 분홍이다(웹툰 버튼은 어두움).

최종 visual-checker(P0·P1 없음, P2만):
- 카탈로그 390 연이: 검색창 아래 흰 띠가 x≈375 에서 끝나 오른쪽에 분홍 틈이 미세하게 보인다.
- 홈 390 네오: 보라 부제(#997ebe)가 5.32:1 로 통과하지만 가장 흐리다.
- 카탈로그 1280 네오: 시트 뒤 페이지를 덮는 어둠이 약하다.
- 카탈로그 1280 필터 칩: 캡처에서 접혀 있어 눈으로 판정하지 못했다(계산 대비는 통과).

운영·CI:
- 6·7단계 동안 main 의 AI Locale Gate 가 빨간 상태였다. 다른 세션 커밋 `baf95312ad` 가 원인이다(`scripts/neo-education-golden.mjs` 가 LLM 호출 인벤토리에 없음).

## 9. 커밋

| 단계 | 커밋 |
|---|---|
| 1 태극 P0 | `a08fe60d2c` |
| 추가 서비스 문구 | `33c4e945cf` `660c5dc0f3` `27959e8abf` `eae7be3cb6` `5abfebe3cd` `9262e41d81` `f7061cd3c6` |
| 2 데스크톱 네오(F) | `26c783fc9f` `cc3fd4b30a` `0c3bcfa790` |
| 3 카테고리 정본 | `68ff26a1db` |
| 4 키트 CSS | `4b508cbd56` |
| 5 홈(B) | `bd5c9970a4` `ea29b3686d` `986fa025ba` |
| 6 카탈로그(C) | `4e0b56eb1c` `a83ef373e0` `f9efb9e241` `064110bff7` |
| 7 태극 리디자인(E-4~8) | `2ef17d4091` |
| 8 모션·옛 CSS | `06de4f7709` `469f56d5b0` `f0dad6c798` `048874c4d8` |

롤백은 커밋 단위 `git revert <sha>` 로 하고, 셸을 고친 커밋을 되돌린 뒤에는 `npm run sync:public` 을 돌린다.
