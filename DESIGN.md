---
name: Code Destiny
description: AI 기반 사주·타로·점성술 운세 서비스 — 연이(핑크 계열)와 네오(퍼플 달빛) 듀얼 페르소나 디자인 시스템
colors:
  yeon-bg: "#fffaf7"
  yeon-bg-deep: "#fff3f8"
  yeon-text: "#3c1830"
  yeon-text-muted: "#70445c"
  yeon-accent: "#b31955"
  yeon-accent-soft: "#f4bed1"
  yeon-gold: "#ead089"
  yeon-gold-soft: "#fff8dc"
  neo-bg: "#0a0818"
  neo-bg-deep: "#13102a"
  neo-text: "#f4eeff"
  neo-text-muted: "#c8aaff"
  neo-accent: "#c4b5fd"
  neo-accent-soft: "#a78bfa"
  neo-gold: "#e8d5a3"
  legacy-midnight-ink: "#0A0E1A"
  legacy-deep-indigo: "#1B2340"
  legacy-moonveil-silver: "#A8B3C7"
  legacy-pearl-mist: "#EDEFF5"
typography:
  display:
    fontFamily: "var(--font-display)"
    fontSize: "clamp(1.5rem, 3vw, 2.05rem)"
    fontWeight: 400
    letterSpacing: "-0.01em"
    note: "fontSize 는 --cd-t-display(styles/theme-tokens.css:432). 아래 section/card/caption 과 함께 §7 의 타입 스케일 5단을 이룬다 — 새 화면은 리터럴 대신 이 토큰을 참조한다."
  section:
    fontSize: "clamp(1.24rem, 2.6vw, 1.7rem)"
    note: "--cd-t-section(styles/theme-tokens.css:433). 섹션 제목 h2 단."
  card:
    fontSize: "1.1rem"
    note: "--cd-t-card(styles/theme-tokens.css:434). 카드 제목 h3 단."
  body:
    fontFamily: "'CodeDestinyBody', 'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Segoe UI', system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.75
    letterSpacing: "-0.01em"
    note: "16px 는 문서 기준값(styles/globals.css:104 의 body). 카드·가이드 표면 안의 본문 단은 이것과 다른 --cd-t-body: 0.9rem(styles/theme-tokens.css:435)이다 — 두 값은 층이 달라 어느 한쪽이 드리프트가 아니다."
  caption:
    fontSize: "0.76rem"
    note: "--cd-t-caption(styles/theme-tokens.css:436). 보조 설명·메타 줄."
  premium:
    fontFamily: "var(--font-body)"
    lineHeight: 1.75
  brand-rounded:
    fontFamily: "'CodeDestinyRounded', sans-serif"
    fontWeight: 400
    note: "주아체 제목. OFL, same-origin WOFF2 unicode-range 서브셋. 가짜 굵기 없음."
  reading:
    fontFamily: "var(--font-reading)"
    fontSize: "1.0625rem"
    lineHeight: 1.8
    letterSpacing: "0"
    note: "768px 이상은 1.125rem. 최대 38rem, 문단 간격 1em. 작은 비교 카드 메타는 0.875rem, 카드 제목은 1.25rem."
  label:
    fontFamily: "var(--font-body)"
    fontSize: "0.78rem"
    fontWeight: 700
  brand-serif:
    fontFamily: "'CodeDestinySerifLatin', 'CodeDestinySerifKR', 'Cinzel Decorative', 'Cormorant Garamond', 'Nanum Myeongjo', 'Gowun Batang', 'KoPub Batang', 'Noto Serif KR', 'Noto Serif JP', Georgia, 'Times New Roman', serif"
    note: "CodeDestinySerifLatin = Cinzel(OFL) 라틴, CodeDestinySerifKR = Nanum Myeongjo(OFL) 한글. Latin을 앞에 두는 이유: Cinzel unicode-range에 한글이 없어 한글은 자동으로 KR로 내려가고, 영문 킥커는 의도한 Cinzel로 렌더된다(순서를 뒤집으면 ASCII를 포함한 KR 청크가 먼저 걸려 영문까지 명조가 된다). @font-face는 Google과 동일한 unicode-range 청크 94개를 R2(assets.code-destiny.com/fonts/)로 미러링한 생성물 styles/fonts-serif.css에 있다 — 셸은 link, App Router는 globals.css @import. 손으로 고치지 말고 'node scripts/build-serif-font-assets.mjs'로 재생성하고, 'npm run verify:r2-fonts'(Pages 배포 게이트)로 R2 존재+CSP font-src 정합을 확인한다. 라이선스 고지: assets.code-destiny.com/fonts/OFL.txt. 사용처: 홈 .cd-home-guide 킥커/제목, destiny-compass 제목/킥커(var(--font-serif)), 초융합 리딩 본문·섹션 제목(app/fusion-fortune/fusion-fortune.module.css 의 .reading/.readingTitle → var(--fx-serif) → var(--font-serif)). 초융합은 2만 자 장문이라 조작 UI(버튼·라벨·상태 칩)는 Pretendard 를 유지하고 **읽는 글만** 명조로 간다."
  brand-han:
    fontFamily: "'CodeDestinyHan', 'Malgun Gothic', 'Apple SD Gothic Neo', 'Noto Sans CJK KR', 'Noto Sans KR', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei'"
    note: "한자 전용 폴백. styles/brand-typography.css 의 @font-face 'CodeDestinyHan' 은 OS 내장 폰트만 local()로 잡고 unicode-range 를 한자 블록(U+2E80-2FDF, U+3005-3007, U+3021-3029, U+3400-4DBF, U+4E00-9FFF, U+F900-FAFF)으로 제한한다. --font-body/display/premium/playful/decorative/serif 스택 맨 앞에 두는 이유: 브랜드 서체(Pretendard·Mulmaru·Gowun Dodum·Nanum Myeongjo)에 한자가 없거나 불완전해 작명첩 한자 이름·자미두수 命宮/紫微斗數 병기가 두부(□)로 뜨거나 화면마다 다르게 렌더됐다. unicode-range 덕에 한글·라틴 렌더링은 영향 없음. 웹폰트 다운로드도 CSP 변경도 없다."
  brand-tech:
    fontFamily: "'Orbitron', 'Space Grotesk', 'Share Tech Mono', 'NeoDunggeunmo', 'Courier New', monospace"
  brand-korean:
    fontFamily: "'Pretendard Variable', 'SUIT', 'MaruBuri', 'Gowun Dodum', 'Noto Sans KR', Arial, sans-serif"
  brand-korean-next:
    fontFamily: "'noto_sans_kr', 'noto_serif_kr', sans-serif"
  brand-feature:
    fontFamily: "'CodeDestinyDecorative', 'CodeDestinyPlayful', 'CodeDestinyNumerologyDisplay', 'CodeDestinyNumerologyPremium', 'Impact', 'Apple Color Emoji', sans-serif"
  brand-stage-display:
    fontFamily: "'DBK Bodoni', 'CodeDestinySerifLatin', 'CodeDestinySerifKR', Georgia, serif"
    note: "최애운명(/saju/destiny-bias) 전용. DBK Bodoni = Bodoni Moda 700 Italic(OFL) 라틴 서브셋 — 포토카드 점수 숫자·영문 타이틀. 자체 호스팅 public/assets/destiny-bias/fonts/bodoni-moda-latin-700-italic.woff2, @font-face 는 app/saju/destiny-bias/destiny-bias-fonts.css(CSP font-src 'self'). 한글은 unicode-range 로 뒤 스택(나눔명조)에 내려간다. 다른 기능으로 넓히지 않는다."
  brand-stage-poster:
    fontFamily: "'DBK Shoulders', 'Pretendard Variable', 'Noto Sans KR', sans-serif"
    note: "최애운명 전용. DBK Shoulders = Big Shoulders Display 800(OFL) 라틴 서브셋 — 티켓·에디션·등급 라벨(대문자, 넓은 자간). public/assets/destiny-bias/fonts/big-shoulders-display-latin-800.woff2. 본문에는 쓰지 않는다."
rounded:
  sm: "8px"
  control: "12px"
  md: "16px"
  card: "20px"
  section: "26px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "24px"
  xl: "36px"
components:
  button-primary:
    backgroundColor: "{colors.yeon-gold}"
    textColor: "{colors.yeon-text}"
    rounded: "{rounded.pill}"
    padding: "12px 28px"
  button-primary-neo:
    backgroundColor: "{colors.neo-accent}"
    textColor: "{colors.neo-bg}"
    rounded: "{rounded.pill}"
    padding: "12px 28px"
  toggle-pill:
    backgroundColor: "transparent"
    textColor: "{colors.yeon-text}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
---

# Design System: Code Destiny

영냥이 홈·상담·결과의 한정된 디자인 결정은 [영냥이 밤의 상담실](docs/design/yeongnyangi-night.md)에 기록한다.
꿀꿀운세 홈의 승인 시안 구현과 시각 검토는 [꿀꿀운세 그림 상담실 홈](docs/design/ggulggul-illustrated-home.md)에 기록한다.

## 1. Overview

**Creative North Star: "달빛 아래 두 권의 책"**

Code Destiny는 한 명의 사용자가 언제든 펼쳐볼 수 있는 두 권의 책을 가진 서재다. 한쪽은 **연이**의 핑크 표지(로즈·크림·골드, 필요하면 딥 플럼 다크까지), 다른 쪽은 **네오**의 퍼플 표지(미드나잇 잉크·라벤더·샴페인 골드)가 같은 이야기를 다른 색으로 들려준다. 두 표지를 가르는 것은 밝기가 아니라 색상 계열이다. 두 표지는 서로 다른 무드지만 같은 목소리 — 따뜻함, 명리학·점성술에 근거한 전문성, 그리고 몰입감 있는 신비로움 — 를 낸다. `PagedResultViewer`의 책장 넘김 인터랙션이 이 은유를 그대로 실체화한다.

이 시스템이 명시적으로 거부하는 것: 제네릭 AI SaaS 룩(근백색 크림 배경 + 그라디언트 텍스트 + 사이드스트라이프 카드 + 동일 카드 그리드 + 섹션마다 반복되는 eyebrow/번호 스캐폴딩), 그리고 클리셰 타로 사이트의 상투적 보라 그라디언트 배경. 신비로움은 절제된 컬러 글로우와 타이포그래피로 표현하지, 값싼 그라디언트로 때우지 않는다.

**Key Characteristics:**
- 하나의 서비스, 두 개의 표지(연이/네오) — 절대 반쪽만 전환되지 않는다
- 그림자보다 글로우: 깊이는 회색 드롭섀도가 아니라 브랜드 색 글로우로 표현
- 구조(레이아웃 CSS)와 색(caller className)의 분리 — 컴포넌트는 중립으로 짜고 페르소나가 색을 입힌다
- 부드러운 필(pill) 형태의 인터랙티브 요소, 과하지 않은 절제된 터치

## 2. Colors

두 페르소나가 같은 역할(bg/surface/text/accent/gold)을 각자의 값으로 채우는 구조. 전환은 `data-cd-theme="neo"` 속성 또는 `body.neo-mode` 클래스, `localStorage`의 `fortuneThemeModeStateV1` 키(`pig`|`neo`)로 이뤄진다. `styles/theme-tokens.css`의 `--cd-*` CSS 커스텀 프로퍼티가 정본이다.

### Primary — 연이 (핑크 계열)
- **Rose Crimson** (`#b31955`): 연이 모드의 유일한 강조색. CTA, 활성 상태, 포인트 텍스트.
- **Champagne Gold — Yeon** (`#ead089` / soft `#fff8dc`): CTA 그라디언트와 골드 포인트.
- **연이를 정의하는 것은 명도가 아니라 색상 계열이다.** 밝은 크림 배경이 기본이지만, 대비를 위해 어두운 표면이 필요하면 **핑크·와인 계열 다크**(딥 플럼·버건디)를 쓴다. 네이비·퍼플로 새면 그 순간 네오가 된다.

### Primary — 네오 (달빛 다크)
- **Twilight Violet** (`#c4b5fd` / soft `#a78bfa`): 네오 모드의 유일한 강조색이자 `violet-neon` 글로우의 근원.
- **Champagne Gold — Neo** (`#e8d5a3`): 네오 모드 골드 포인트, `moon-glow` 그림자의 근원.
- **Ice Blue — Neo** (`#7dd3fc`, 실사용은 항상 반투명 `rgba(125,211,252,.16~.55)`): 네오의 **보조 글로우**. 강조색이 아니므로 본문 텍스트나 버튼 배경에 쓰지 않는다(One Accent Rule — 모드당 강조색은 바이올렛 하나). 허용 자리는 포커스 링, 선택된 카드의 외곽 글로우, 다크 표면 위 은은한 상단 광원뿐이다. 도입 배경: 연이 상담 채팅(`app/fortune-chat`)에서 네오로 전환할 때 "푸른빛"이 느껴지되 퍼플 계열을 벗어나지 않게 한 겹 더한 것.

### Neutral
- **연이 Cream** (`#fffaf7` → `#fff3f8` 그라디언트): 연이 밝은 배경(기본).
- **연이 Ink** (`#3c1830`, muted `#70445c`): 밝은 배경 위 연이 본문 텍스트.
- **네오 Midnight Ink** (`#0a0818` → `#13102a` 그라디언트): 네오 배경.
- **네오 Pearl Violet** (`#f4eeff`, muted `rgba(200,170,255,.7)`): 네오 본문 텍스트.

### 연이 정원 홈 (`/ggulggul/` 홈 블록 `.cdh` 의 `--cdh-*`, 2026-10-02)
- 홈 블록(`styles/home-funnel.css` `.cdh{}`)만 "마음이 머무는 곳, 연이의 운세 정원" 팔레트를 쓴다: 아이보리 `#fff9f4`(bg) · 분홍 표면 `#f8e4ea` · 카드 `#ffffff` · 본문 `#402a38` · muted `#6b4d5e` · 주색 `#b53660`(흰 글자 5.74:1) · 글자용 금 `#7e6028`(표면 위 4.81:1) · 라일락 `#6e5a8e`/`#f1eaf8`.
- 전역 `--cd-*`(위 Cream·Ink·Rose Crimson)는 그대로다 — 두 값 모두 로즈 계열이라 Hue-Stays 를 지킨다. 글자 토큰은 모든 바탕에서 4.5:1 이상이어야 하며 `__tests__/ui/yeoni-garden-tokens.static.test.js` 가 계산으로 막는다. 네오 `--cdh-*` 블록은 불변.
- 2026-10-03 홈 한정 정리: 연이 정원·네오 서재 배경과 투명 캐릭터를 분리하고, 이름을 표시한 모드 전환·모바일 3열 2행 운세 바로가기·작은 검색 영역으로 구성한다. 기존 전역 세계관과 토큰은 유지한다. 자산 출처와 화면 검토 SHIP의 범위는 위 홈 전용 문서가 정본이다.

### 연이 Dark (핑크 다크 — 어두운 표면이 필요할 때)
연이에서도 대비를 위해 어두운 표면을 쓸 수 있다. 그 다크는 네이비·퍼플이 아니라 **딥 플럼/버건디**다.
- **연이 Deep Plum** (`#3a0e28` → `#24081a` 그라디언트, 상단 글로우 `rgba(174,45,104,.32)`): 연이 다크 표면.
- **연이 Blush Ink** (`#fff1f7`, muted `rgba(255,214,232,.86)`, 강조 `rgba(255,196,222,.96)`): 연이 다크 위 텍스트.
- **연이 Rose Border** (`rgba(244,190,209,.38)`): 연이 다크 표면의 테두리.
- 골드(`#ead089`)는 두 명도에서 모두 보조 포인트로 공통 사용.
- 적용처: 로그인 사용자 카드(`.cd-user-card`) — 네오와 같은 구조·레이아웃에 색 계열만 다르게 입힌 대표 사례.

### 달빛 예화(月花) 모티프 — 라인아트 장식 토큰
홈 셸의 배경 꽃 라인아트·달·섹션 구분선(2026-09-03). 정본은 `scripts/design/gen-yehwa-motifs.mjs` → `styles/yehwa-motifs.css`(생성물, 손으로 고치지 않는다), 색은 `styles/theme-tokens.css` 의 `--cd-yehwa-*`.
- **Rose Gold Line** (`--cd-yehwa-line` `#c9a46a` → `--cd-yehwa-line-2` `#d4af7a`, 딥 `--cd-yehwa-line-deep` `#a97b3e`): 연이의 1px 라인 드로잉 색. 네오는 같은 마스크를 Champagne Gold — Neo(`#e8d5a3`) 로, 끝 15% 만 Twilight Violet 로 재도색한다(One Accent Rule).
- **Moon Ivory** (`--cd-yehwa-ivory` `#fdf6f0`, 네오 `#dcc48e`): 우상단 달 디스크와 구분선 미니 달의 바탕. 🔴 두 모드 다 **불투명** — 반투명이면 뒤 일러스트가 비쳐 "흐린 유리 원"이 된다(2026-09-03 실측).
- 라인 알파는 "15~25%"가 아니라 **선 대비 1.3~1.7:1 이 목표**다(실측: 연이 히어로 일러스트 위 원색 .22 = 1.07:1 로 보이지 않음 → 딥 로즈골드 .5 = 1.31:1; 네오는 .16 = 1.39:1). 항상 텍스트 **뒤**(`z-index:0`, 카피는 2) 에 두고 텍스트 박스와는 여백으로 떨어뜨린다. 장식이므로 대비 기준 면제(위 표)지만 텍스트 위를 지나가면 안 된다 — 모바일 히어로는 카피가 카드를 다 채우므로 우상 가지를 끄고 달을 28px 로 모서리에 둔다.

### Legacy (사용 지양)
- `midnight-ink`(#0A0E1A), `deep-indigo`(#1B2340), `moonveil-silver`(#A8B3C7), `pearl-mist`(#EDEFF5), 정적 `champagne-gold`(#D8B36C), 정적 `twilight-violet`(#9C87D4) — Tailwind 정적 색상으로, `--cd-*` 이전 세대의 네오 전용 팔레트. 신규 작업은 `cd-*` 토큰을 우선 사용하고, 이 값들은 점진적으로 대체한다.

### Named Rules
**The Two Covers Rule.** 배경만 바꾸고 텍스트 색을 조정하지 않는 반쪽 전환은 금지. `cd-*` 토큰 세트는 항상 bg/surface/text/accent/gold를 통째로 같이 교체한다.
**The One Accent Rule.** 각 모드는 강조색을 하나만 쓴다(연이=Rose Crimson, 네오=Twilight Violet). 골드는 보조 포인트로만.

**The Hue-Stays Rule.** 대비를 고치더라도 **색상 계열(hue)은 바꾸지 않는다.** 명도(lightness)와 채도만 조정한다. 연이는 핑크/로즈 계열, 네오는 퍼플/바이올렛 계열을 벗어나면 안 되고, 음악실 아티스트 테마도 각자의 계열을 유지한다. "대비가 낮다 → 회색/검정으로 바꾼다"는 브랜드를 지우는 오답이며, 정답은 같은 계열에서 더 어둡거나 밝은 톤을 고르는 것이다.

**The Veil Rule.** 반투명 오버레이(`rgba(...)` 알파 1 미만, 글로우·베일·글래스 표면)는 팔레트 색이 아니라 **깊이 표현 기법**이다. 브랜드 색 목록과 대조해 "미등록 색"으로 취급하지 않는다. 다만 그 위에 얹히는 **텍스트의 실효 대비는 합성 결과 기준으로** 판단한다.

### 대비·가시성 기준 (데스크탑 기준선)

일반적인 접근성 표준(WCAG 2.1 AA)을 데스크탑 뷰포트 기준으로 적용한다.

| 대상 | 최소 대비 |
|---|---|
| 본문 텍스트 (16px 미만 또는 일반 굵기) | **4.5:1** |
| 큰 텍스트 (18.66px+ bold 또는 24px+) | **3:1** |
| UI 컴포넌트 경계·아이콘·포커스 링 | **3:1** |
| 장식 요소(글로우, 별, 파티클, 배경 패턴) | 기준 없음 — 정보를 담지 않으므로 제외 |

- **보조 텍스트도 예외가 아니다**: `--cd-text-muted` 계열도 4.5:1을 지킨다. "muted라서 흐려도 된다"는 안 된다.
- **비활성(disabled) 요소는 예외**지만, 결제 수단처럼 상태가 바뀌는 요소는 비활성 사유를 텍스트로도 알린다.
- **수정 방향**: 대비 미달 시 텍스트 색만 바꾸지 말고 **표면과 텍스트를 한 세트로** 조정한다(Two Covers Rule). 계열은 유지한다(Hue-Stays Rule).

## 3. Typography

**2026-11-09 승인 타이포그래피(아래 과거 서체 설명보다 우선):** 꿀꿀 운세·영냥이의 제목·주요 메뉴는 주아체(`CodeDestinyRounded`, 실제 400 굵기), 본문·가격·입력·긴 결과는 Pretendard(`CodeDestinyBody`)다. 정본은 `styles/brand-typography.css`. `--font-display/serif/playful/decorative`는 제목 역할, `--font-body/premium`은 일반 정보, `--font-reading`은 결과 본문·내부 소제목 역할이다. 결과는 모바일 17px·데스크톱 18px, 행간 1.8, 최대 38rem, 자간 0, 문단 간격 1em이다. 두 폰트는 같은 사이트의 OFL WOFF2 문자 범위별 서브셋이며 생성 명령은 `node scripts/build-ui-font-assets.mjs`, 무네트워크 검증은 `--check`다. 한자 local 폴백·다국어 폴백·전용 포스터 글꼴·영냥이 밤 팔레트를 유지한다. 폰트 전체 preload와 가짜 굵기는 사용하지 않는다. 홈 탐색은 `docs/design/typography-home-20261109.md`를 따른다.


**Display Font:** `CodeDestinyDisplay` (fallback: `CodeDestinyBody` → Pretendard → 시스템 한글 폰트)
**Body Font:** `CodeDestinyBody`, `Pretendard`, `Apple SD Gothic Neo`, `Malgun Gothic`, `Segoe UI`, system-ui
**Premium Font:** `CodeDestinySerifKR` (AI 상담 결과 장문 프로즈 전용, fallback은 Display) — 구 `CodeDestinyPremium`(더잠실체)은 라이선스가 포맷 변환·서브셋을 금지해 935KB 원본을 그대로 내려보내야 했으므로 OFL 명조로 교체했다.

**Character:** 한글 가독성이 최우선인 시스템 폰트 스택 위에, 결과 화면(Premium)과 헤딩(Display)만 커스텀 서체로 차별화 — 본문은 튀지 않고, 상담 결과와 제목만 브랜드 서체가 드러난다.

### Hierarchy
- **Display** (weight 700, letter-spacing -0.01em): 페이지/섹션 헤딩.
- **Premium** (line-height 1.75, measure 66ch): AI 상담 결과 본문(`AiResultProse`). 문단 간격 1.15em, letter-spacing -0.01em.
- **Body** (16px, weight 400, line-height 1.75): 일반 본문. 최대 66ch로 줄 길이 제한.
- **Label** (0.78rem, weight 700): 토글·칩 등 작은 인터랙티브 라벨.

### Named Rules
**The Quiet Body Rule.** 본문/Body는 항상 시스템 한글 폰트 스택을 우선 로드하고, 브랜드 서체(Display/Premium/Decorative)는 헤딩과 상담 결과 프로즈에만 국한한다 — 전체 페이지를 커스텀 폰트로 덮지 않는다.

## 4. Elevation

**The Glow-Not-Shadow Rule.** 이 시스템은 회색 드롭섀도 대신 브랜드 색 글로우로 깊이를 표현한다. 평상시 표면은 대체로 플랫하고, hover/focus/active 같은 상태 변화에서만 글로우가 등장한다.

### Shadow Vocabulary
- **Yeon Ambient** (`0 12px 24px rgba(150,72,104,.12), inset 0 1px 0 rgba(255,255,255,.9)`): 연이 카드/표면의 은은한 로즈 톤 그림자.
- **Neo Ambient** (`0 14px 26px rgba(0,0,0,.34), inset 0 1px 0 rgba(228,214,255,.12)`): 네오 카드/표면의 그림자.
- **Violet Neon** (`0 0 0 1px rgba(167,139,250,.18), 0 0 24px rgba(147,51,234,.35)`): 네오 인터랙티브 요소의 기본 글로우.
- **Violet Neon Focus** (`0 0 0 2px rgba(167,139,250,.55), 0 0 28px rgba(147,51,234,.45)`): 포커스 상태 글로우.
- **Moon Glow** (`0 0 40px -5px rgba(216,179,108,.35), 0 0 80px -20px rgba(156,135,212,.25)`): 골드+바이올렛이 섞인 네오 시그니처 글로우, 신비로움을 상징하는 요소(달, 별자리 등)에 사용.

### Shade Vocabulary (2026-08-23 신설) — Glow-Not-Shadow 의 rest 짝

Glow 는 **상태 변화**의 언어다. 그런데 평상시 표면도 종이 한 장만큼은 떠 있어야 하고, 그 자리에 브랜드 색 글로우를 쓰면 화면 전체가 강조색으로 물든다(실측: 홈 `.cd-today-card` 하나가 accent 그림자를 3겹 지고 있었다). 그래서 **평상시는 shade, 상태 변화에서 glow** 로 나눈다. shade 는 회색이 아니라 `--cd-text`(연이 딥 플럼 `#3c1830`) 의 저알파다 — The Hue-Stays Rule.

| 단계 | 토큰 | 쓰는 곳 |
|---|---|---|
| 1 | `--cd-shade-1` | 카드·패널의 평상시 |
| 2 | `--cd-shade-2` | hover |
| 3 | `--cd-shade-3` | Primary CTA · 선택 상태 (유일하게 브랜드 색을 띤다) |

같은 자리에서 쓰는 경계 토큰은 `--cd-line`(표면 구분) 과 `--cd-line-strong`(인터랙티브 경계) 이다. 정의는 `styles/theme-tokens.css`, 연이·네오 양쪽에 한 세트로 있다.

## 5. Components

### Button Tiers (2026-10-16 신설) — 강약은 등급으로 낸다

외부 피드백 "강약 조절이 안 되어 있고 CTA 가 이상하게 달려 있다"를 전수 조사로 확인한 뒤 정한 계약이다. 화면마다 그라디언트 주 버튼을 따로 만들던 것(약 30종)을 4등급으로 묶었다. 공용 클래스는 `styles/theme-tokens.css` 의 `.cd-btn` + `--brand/--primary/--secondary/--tertiary` 다.

| 등급 | 꿀꿀·App Router | 영냥이 (`--yn-*`) | 자리 |
|---|---|---|---|
| Brand | `--cd-cta` 골드, pill, `--cd-btn-h-lg` 56 | — | 꿀꿀 홈 히어로 한 곳 |
| Primary | `--cd-primary` 단색, `--cd-r-control`, `--cd-btn-h` 48, `--cd-shade-3` | `--yn-gold` 채움, `--yn-btn-h` 52 | 화면·섹션당 하나 |
| Secondary | `--cd-surface` + `--cd-line-strong` + `--cd-text` | `--yn-night` + `--yn-line` + `--yn-ivory` | 대안 행동 |
| Tertiary | 텍스트 링크, 탭 영역 44px | 금·뮤트 텍스트 링크 | 둘러보기·이동·약관 |

- **첫 뷰포트·섹션마다 채움 CTA 는 하나다.** 둘째 행동부터는 Secondary 나 Tertiary 로 내린다.
- **라벨은 동사 + 대상이다.** "상담 알아보기"를 카드 6장에 반복하지 않고 "연애 비책 상담 보기"처럼 상품을 넣는다. 결제 CTA 는 가격을 라벨에 넣는다("5,000원으로 상담 열기").
- **선택 상태는 채움이 아니다.** 테두리(accent) + 한 단 띄운 표면으로 표시한다(`app/checkout` `.purchaseChoices label:has(input:checked)` 패턴). 채움은 CTA 만 쓴다 — 선택된 칩이 버튼처럼 보이면 사용자가 "눌러야 하는 것"을 잃는다.
- **고정(sticky) CTA 는 조건부다.** 같은 행동의 본문 버튼이 화면 밖일 때만 보이고, 라벨은 본문 버튼과 같다. 하단 내비·다른 고정 요소와 겹치지 않는다.
- **결제 안내는 가치 다음에 온다.** 무료로 볼 수 있는 것을 먼저 보여 주고, 가격·가입은 그 뒤다.
- **딥 플럼 `--cd-cta-primary-bg` 는 계정·셸 CTA 전용이다**(가입·로그인, `cd-auth-cta-v20260831`). 본문 주 버튼에 쓰지 않는다.
- **영냥이는 금이 강, 라인이 약이다.** 금 채움은 결제·상담 시작에만 쓴다. 공유·재시도·전송은 라인 버튼이고, 보라 채움 버튼은 쓰지 않는다.

### Tarot Card (2026-10-16 신설) — 대표 상담만 쓰는 시각 강조

"대표 상담을 타로 카드처럼, 유리 질감과 라이트노벨 세계관으로" 요청에 따른 컴포넌트다. **시각 강조는 대표 상담 6장에만 쓴다.** 나머지 상품은 압축 행(이름 + 한 줄 + 가격 + 화살표)이다.

- **틀:** 2:3 세로 카드(최소 비율 — 내용이 넘치면 카드가 늘고 같은 줄 카드가 함께 맞춰진다). 금 테두리 + 상담사 색(`--tarot-hue`) 안쪽 링, 로마 숫자 Ⅰ–Ⅵ, 기존 상담사 원화를 위에 둔다. 새 래스터를 만들지 않는다.
- **상담사 색:** 네오 `#5d5299` · 찻집 `#b53660` · 마스터 인연 `#8a5a22` · 연애 비책 `#b0476c` · 신년운세 `#2e6f62` · 인생의 책 `#2f6a44`.
- **행동:** 카드 전체가 링크 하나다. 채움 버튼은 덱 전체에서 많아야 하나(`/saju/#services` 는 0 — 그 화면의 채움은 히어로 폼 제출).
- **가격:** 문자열로 적지 않는다. `PriceBadge featureKey` 가 결제 정본에서 읽는다.
- **반응형:** 모바일 2열 → ≥700px 3열 → (모아보기) ≥1024px 6열. 모아보기는 360px 미만에서 한 줄 설명을 숨긴다.
- **사용처:** 꿀꿀 홈 덱(`#cdhSignatureSlot`), `/saju/#services` 첫 그룹(`app/saju/saju-service-catalog.module.css`).

### Buttons

두 계열이 공존한다. **골드 CTA** 는 브랜드 관문(히어로 등 "여기서 시작한다"는 자리)이고, **Solid Primary** 는 본문 안에서 다음 행동 하나를 가리키는 자리다. 한 섹션에 둘을 같이 두지 않는다.

- **브랜드 CTA — Shape:** Pill (`border-radius: 999px`).
  - **연이:** 배경 `--cd-cta` 그라디언트(`#fff8dc → #ead089 → #f4bed1`), 텍스트 `#3c1830`.
  - **네오:** 배경 `--cd-cta` 그라디언트(바이올렛-골드 조합), 텍스트 `#090718`.
- **Solid Primary (2026-08-23 신설) — Shape:** `--cd-r-control`(12px).
  - 배경 `--cd-primary`, 텍스트 `--cd-primary-ink`, 그림자 `--cd-shade-3`. 그라디언트를 쓰지 않는다.
  - 값은 테마 토큰이 들고 있다(연이 `#b31955`/흰 글자 6.6:1, 네오 `#c4b5fd`/잉크 글자 10.0:1) — 그래서 페르소나별 오버라이드가 필요 없고, 밝은 글자만 남는 반쪽 오버라이드가 구조적으로 불가능하다.
  - **Secondary 짝:** `--cd-surface` 흰 표면 + `--cd-line-strong` 경계 + `--cd-text` 글자 + `--cd-shade-1`. 버튼 식별은 15:1 라벨 텍스트가 담당하고 경계는 보강이다(WCAG 1.4.11 — 텍스트 라벨이 있는 컴포넌트는 3:1 경계 대상이 아니다). 바탕 컨테이너는 `--cd-surface-quiet` 를 깔아 채움 차이로도 버튼이 읽히게 한다.
  - 사용처: `.cd-today__cta` · `.cd-today__gate-cta`.
- **Hover / Focus:** 색 자체보다 `Violet Neon Focus` 글로우(네오) 또는 은은한 스케일/투명도 변화(연이)로 상태 표현. Solid Primary 는 `--cd-primary-hover` + `--cd-shade-2`.

### Toggle / Pill Chips
- **Style:** `border: 1px solid currentColor`, `border-radius: 999px`, 내부 버튼도 pill. (`PagedResultViewer`의 페이지/전체보기 토글 참고)
- **State:** `aria-pressed="true"`일 때 `background: color-mix(in srgb, currentColor 18%, transparent)`로 옅게 채움, 미선택은 opacity 0.62.

### Cards / Containers
- **Corner Style:** md(16px) 라운드.
- **Background:** `--cd-surface` / `--cd-surface-2` (연이는 백색 계열 반투명, 네오는 미드나잇 잉크 반투명).
- **Shadow Strategy:** Elevation 섹션의 Ambient 그림자(persona별) 사용, 강조가 필요한 요소만 Neon/Moon Glow.
- **Border:** `--cd-border` (연이 로즈 반투명, 네오 라벤더 반투명).

### Prose (AI 상담 결과) — Signature Component
`AiResultProse`(`components/fortune/ai-result-prose.module.css`): 구조 전용 CSS + caller가 색을 입히는 패턴의 대표 사례. 66ch 측정폭, 1.75 줄간격, 문단 간격 1.15em. 인용구(`.quote`)는 `border-left: 3px solid currentColor`로 표시하지만 이는 카드/알림용 사이드스트라이프 금지 규칙과 별개(고전적 인용 표기 관례).

### Paged Result Viewer — Signature Component
`components/fortune/PagedResultViewer.tsx`: 책장을 넘기는 3D 전환(`rotateY`, `perspective:1400px`)으로 AI 상담 결과를 페이지 단위로 보여준다. `prefers-reduced-motion`에서는 크로스페이드로 대체. 이 컴포넌트가 "두 권의 책" 은유의 실제 구현체.

## 6. Do's and Don'ts

**The Accent Budget Rule** (2026-08-23 신설). One Accent Rule 이 "모드당 강조색 하나"를 정했다면, 이건 그 하나를 **얼마나** 쓸지를 정한다. 한 섹션에서 accent 를 쓸 수 있는 자리는 **선택 상태 · Primary CTA · 지표 하나**까지다. 테두리·그림자·캡션·보조 배경은 accent 가 아니라 뉴트럴 플럼(`--cd-line` / `--cd-shade-1·2`)을 쓴다.

> 왜: 자리마다 "브랜드 색이니까 괜찮다"고 조금씩 얹은 결과가 홈이었다 — accent 가 카드 테두리·카드 그림자 3겹·캡션 글자·앵커 배지·하이라이트 칩·날짜·탭 트랙까지 번져, 정작 **진짜 강조(선택된 카드, 결제 CTA, 길흉 판정)가 배경 소음과 구분되지 않았다.** 강조색은 총량이 적을수록 강해진다.

### Do:
- **Do** 연이/네오 전환 시 bg·surface·text·accent·gold를 한 세트로 같이 바꾼다(Two Covers Rule).
- **Do** 섹션마다 accent 예산을 센다 — 선택 상태·Primary CTA·지표 1개(Accent Budget Rule).
- **Do** 새 버튼은 §5 Button Tiers 의 `.cd-btn--*` 등급에서 고른다. 화면 전용 그라디언트 버튼을 새로 만들지 않는다.
- **Do** 평상시 깊이는 shade(뉴트럴 플럼) 로, 상태 변화의 깊이만 glow(브랜드 색) 로 낸다.
- **Do** 인터랙티브 소형 요소(토글/칩)는 pill(999px)로 통일한다.
- **Do** 본문 텍스트는 명암비 4.5:1 이상을 유지한다(연이의 옅은 로즈/네오의 라벤더 뮤트 텍스트 모두 해당).

### Don't:
- **Don't** 제네릭 AI SaaS 룩(크림/샌드 근백색 배경, 그라디언트 텍스트, 카드 사이드스트라이프, 동일 카드 그리드, 섹션마다 반복되는 eyebrow/번호 스캐폴딩)을 쓰지 않는다.
- **Don't** 클리셰 타로 사이트의 상투적 보라 그라디언트 배경을 쓰지 않는다 — 신비로움은 글로우와 타이포로 표현한다.
- **Don't** 배경만 다크로 바꾸고 텍스트 색은 그대로 두는 반쪽 오버라이드를 하지 않는다. (어두운 배경 자체는 금지가 아니다 — 밝은 글씨를 쓰면 당연히 따라온다. 금지는 '반쪽'이다.)
- **Don't** 연이 모드에서 어두운 표면을 네이비·퍼플로 만들지 않는다 — 연이의 다크는 핑크·와인 계열(딥 플럼·버건디)이다.
- **Don't** 회색 드롭섀도를 기본 그림자로 쓰지 않는다 — 평상시는 뉴트럴 플럼 shade, 강조는 브랜드 색 글로우다.
- **Don't** 강조색을 모드당 2개 이상 쓰지 않는다(One Accent Rule).
- **Don't** accent 를 테두리·그림자·캡션·보조 배경에 기본값으로 깔지 않는다(Accent Budget Rule).
- **Don't** 연이 화면에 Ice Blue(`#7dd3fc`)를 쓰지 않는다 — 이건 네오 전용 보조 글로우다. (실사고: `body:not(.neo-mode) .logo-area` 가 홈 래퍼 전체에 `rgba(125,211,252,.32)` 를 깔아 연이 홈이 라벤더로 읽혔다. 2026-08-23 제거.)

## 7. Scale Tokens — 코드 실측 정본 (2026-09-06 재실측)

위 프런트매터의 `rounded`/`spacing` 은 요약이고, **런타임 정본은 `styles/theme-tokens.css` 의 `:root`** 다. 값을 바꿀 때는 아래 줄에서 바꾼다 — 페이지 안에서 `24px` 같은 리터럴을 새로 쓰지 않는다.

| 축 | 토큰 | 값 | 정의 위치 |
|---|---|---|---|
| 간격 | `--cd-sp-xs` / `sm` / `md` / `lg` / `xl` | 6 / 10 / 16 / 24 / 36px (이관 전 화면용) | `theme-tokens.css:424-428` |
| 간격 (새 화면, 2026-12-23) | `--cd-space-1` … `6` / `8` / `10` / `12` / `16` | 4px 격자: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64px | `styles/ds/tokens.css` |
| 반경 | `--cd-r-sm` / `md` / `pill` | 8 / 16 / 999px | `theme-tokens.css:247-249` |
| 반경 | `--cd-r-control` / `card` / `section` | 12 / 20 / 26px | `theme-tokens.css:419-421` |
| 타이포 | `--cd-t-display` | `clamp(1.5rem, 3vw, 2.05rem)` | `theme-tokens.css:432` |
| 타이포 | `--cd-t-section` | `clamp(1.24rem, 2.6vw, 1.7rem)` | `theme-tokens.css:433` |
| 타이포 | `--cd-t-card` / `body` / `caption` | 1.1 / 0.9 / 0.76rem | `theme-tokens.css:434-436` |
| 모션 | `--cd-dur-fast` / `base` / `emph` | 120 / 220 / 380ms | `theme-tokens.css:187-189` |
| 모션 | 〃 (`prefers-reduced-motion`) | 전부 0.01ms | `theme-tokens.css:319-326` |
| z축 | `--cd-z-space` … `--cd-z-ui` | 0 / 1 / 2 / 3 / 4 / 5 (지도 무대 전용) | `theme-tokens.css:373-378` |
| z축 (전역, 2026-12-23) | `--cd-layer-base` / `raised` / `sticky` / `nav` / `sheet` / `toast` / `system` | 0 / 1 / 20 / 40 / 60 / 80 / 100 | `styles/ds/tokens.css` |
| 타이포 (새 화면, 2026-12-23) | `--cd-fs-caption` / `label` / `sm` / `body` / `card`, `--cd-fw-*`, `--cd-lh-*` | 12 / 13 / 14 / 16px / 1.1rem, 400·600·700·800, 1.3·1.5·1.7 | `styles/ds/tokens.css` |
| 폭 | `--cd-w-prose` / `grid` / `wide` | 760 / 1280 / 1440px | `theme-tokens.css:106-108` |
| 버튼 | `--cd-btn-h` / `--cd-btn-pad` | 48px / `12px 24px` | `theme-tokens.css:272-273` |
| 버튼 | `--cd-btn-h-lg` / `--cd-btn-pad-lg` | 56px / `16px 38px` | `theme-tokens.css:274-275` |
| 버튼 등급 | `.cd-btn` + `--brand` / `--primary` / `--secondary` / `--tertiary` / `--block` | §5 Button Tiers | `theme-tokens.css` `cd-btn-v20261016` |
| 영냥이 버튼·타이포 | `--yn-btn-h` / `-sm`, `--yn-t-display` … `--yn-t-caption` | 52 / 44px, 캡션 0.78rem | `app/yeongnyangi/night-tokens.css` |

**데스크톱 폭은 위 3단이 전부다.** 코드 곳곳의 `var(--cd-w-wide, 960px)` 는 토큰이 없던 시절의 **폴백 피연산자**일 뿐이며 960px 은 정본 스케일이 아니다. 새 화면에 960px 을 고정폭으로 새로 박지 않는다.

**커스텀 프로퍼티에는 CSS Modules 해시가 걸리지 않는다.** `*.module.css` 안에서 `--cd-*` 를 재선언하면 그 값이 전역으로 새 나가 페르소나 전환을 무력화한다. 모듈 안에서는 반드시 사설 네임스페이스(`--gd-*`, `--ls-*`, `--fx-*` 처럼)를 쓴다.

## 8. Surface Families — 언제 어느 계열을 쓰는가

App Router 에는 표면 계열이 셋 있고, 서로 대체재가 아니다. 새 페이지는 **백지에서 시작하지 말고 아래 셋 중 하나를 고른다.**

| 계열 | 정의 위치 | 소비 파일 | 쓰는 곳 |
|---|---|---|---|
| `.cd-guide` (+ 사설 `--gd-*`) | `styles/globals.css:305-819` | 18 | **읽기형 장문 가이드.** 이 저장소에서 One Accent / Veil / Accent Budget 규칙이 코드로 구현된 유일한 표면이다 — 새 읽기 화면의 기준선 |
| `.cd-main-shell` + `.cd-card` | `styles/globals.css:173-303` | 20 | **허브·카드 그리드.** 홈·`/about`·`/faq`·`/methodology`·`/guides` |
| `.policy-doc` + `.policy-embed-*` | `styles/globals.css:821-1185` | 13 / 6 | **법적·정책·시스템 문서.** 제목·시행일·리드·목차·68ch 본문·관련문서 내비·버튼·폼이 모두 규격화돼 있다 |

`.policy-doc` 어휘 요약 — 시스템 페이지도 이 어휘만으로 만든다:

- 골격: `.policy-doc` → `.policy-doc__head` → `.policy-doc__layout`(목차 있음) 또는 `.policy-doc__single`(목차 없음)
- 헤더: `.policy-doc__title` / `.policy-doc__meta`(부제·시행일·킥커) / `.policy-doc__lede`
- 본문: `.policy-embed-body`(68ch) 안에 `.policy-embed-section` + `.policy-embed-heading`
- 링크 줄: `.policy-doc__related` + `.policy-doc__toc-link`(pill)
- 액션: `.policy-doc__actions` + `.policy-btn--primary` / `--ghost` / `--danger`
- 강조색은 Twilight Violet `#c4b5fd` **하나뿐**이다(One Accent Rule). 정책 화면에 `#93c5fd` 같은 다른 파랑을 새로 들이지 않는다.

**법적 문서 렌더러의 정본은 `app/components/LegalDocumentBody.tsx` 다** — 본문을 `lib/legal/legalContent.ts` 의 번역 가능한 데이터로 두고 `.policy-embed-*` 로 렌더한다. 현재 `app/[locale]/{privacy-policy,refund-policy,terms-of-service}/page.js` 3곳이 쓴다. 한국어 루트 페이지(`app/privacy-policy/PrivacyPolicyContent.jsx`, `app/terms-of-service/TermsContent.jsx`)는 아직 자체 JSX 본문을 쓰는 **2벌 상태**다. 새 법적 문서는 정본 쪽으로 만들고, 기존 한국어 본문의 이관은 법적 문구를 한 글자도 바꾸지 않는 별도 작업으로 다룬다.

시스템 페이지(404·에러 바운더리)는 `app/components/SystemNotice.tsx` 를 쓴다 — `.policy-doc` 골격만 재사용하는 얇은 래퍼이고 문구는 전부 호출부가 넘긴다.

기능 페이지 하단 소개 카드(서비스 설명·진행 순서·FAQ)는 `app/components/ServiceIntroSection.tsx` 하나가 그린다(2026-10-05 달빛 예화 양식, 18개 라우트). 명조 h1·h2, 상단 초승달+꽃가지 띠, 하단 맺음 가지, 반짝임 목록 표식이고 사설 토큰은 `--si-*`(`ServiceIntroSection.module.css`)다. 장식 선은 생성기 `scripts/design/gen-yehwa-motifs.mjs` 산출물 `app/components/service-intro/yehwaIntroMasks.generated.module.css` 의 CSS 마스크다 — 손으로 경로를 박지 않는다. 연이 화면은 `tone="yeoni"`(딥 플럼) 한 세트로만 바꾼다. 바로 아래 `ImmersiveRelatedLinks` 의 `dark` 톤은 같은 표면 값을 쓴다.

카드 표면은 `app/components/service-intro/YehwaCard.tsx` 가 소유한다. 정보 화면(InsightTopicArchive 주제 허브, `/stories/`, `/ziwei/chart/` 안내)도 같은 카드를 쓰며 **첫 카드만 달·꽃 장식**, 나머지는 `ornament={false}`(plain)다. 카드 안 서체 규칙은 **클래스 없는 요소에만** 걸린다(`.body tag:not([class])`) — 클래스를 단 목록·박스는 자기 Tailwind 모양을 유지한다. FAQ 는 `<div><h3|h4>질문</h3><p>답</p></div>` 또는 `<dl><div><dt/><dd/></div></dl>` 로 쓰면 명조 금빛 「Q」 표식 + 금빛 헤어라인 구분이 자동으로 붙는다.

## 9. Theme Axes — 실제로는 4갈래다

"다크/라이트"라는 한마디로 부를 수 없다. 이 저장소에는 서로 연동되지 않는 테마 축이 **4개** 있다(2026-09-05 실측). 화면 하나를 고칠 때 **어느 축 위에 있는지 먼저 확인한다.**

| 축 | 스위치 | 범위 | 상태 |
|---|---|---|---|
| **1. 페르소나(정본)** | `localStorage['fortuneThemeModeStateV1']` = `pig`\|`neo` → 셸은 `body.neo-mode`, Next 는 `html[data-cd-theme="neo"]` (`theme-tokens.css:125-127`) | 정적 셸 + `--cd-*` 를 참조하는 App Router 표면 | **이것이 정본이다** |
| **2. App Router 본문** | 없음 — `styles/globals.css:93-118` 이 `background-color: #0a0818` 로 **다크 고정**, `--cd-bg` 미참조 | App Router 전 페이지 | 축1 의 연이(라이트)가 여기까지 오지 않는다 |
| **3. 안드로이드 앱 셸** | `@media (prefers-color-scheme: light)` (`styles/app-shell.css:63`, `:195`), 독립 토큰 `--cd-app-*` 28종 | `app/app/_components/AppShell.tsx` 하나 | 축1 과 완전 분리 |
| **4. Tailwind `dark:`** | `tailwind.config.js` 에 `darkMode` 키가 **없어** 기본값 `media`(OS 설정) | `dark:` 374건 / 30개 파일 | 축1~3 어느 쪽과도 연동 안 됨. `styles/mobile-bottom-nav.css:344-349` 가 이 불일치를 `body:has(...)` 로 우회 중 |

**새 화면은 축1 위에 짓는다** — 색은 `--cd-*` 토큰으로 받고, `dark:` 유틸리티나 `prefers-color-scheme` 을 새로 들이지 않는다. 축2~4 는 현황 기록이지 따라야 할 본보기가 아니다.

**축 밖의 독립 팔레트 — 영냥이 (2026-10-01 추가).** `app/yeongnyangi/` 와 `/checkout` 은 위 4축 어디와도 연동되지 않는 밤 팔레트 `--yn-*`(`app/yeongnyangi/night-tokens.css`, `.ynOriginal`·`[data-yn-night]` 스코프, `color-scheme: dark`, 스위치 없음)를 쓴다. 영냥이 화면은 축1 이 아니라 이 토큰 위에 짓는다 — 지도는 `docs/context/design-canon.md` §4.

### 영냥이 대화형 상담 준비 (2026-10-09)

`intake-chat.module.css`(답장 바 `ChatInputBar.tsx`, 대화형 프로필 `ProfileChatFields.tsx`·`ProfileForm.tsx`가 사용)는 영냥이의 독립 밤 팔레트 `--yn-*`를 그대로 사용하는 메신저형 상담 준비 화면이다. 상담가의 질문은 어두운 표면, 사용자가 확정한 답변은 금빛 말풍선으로 구분한다. 기존 `public/assets/yeongnyangi/profiles/welcome.webp`를 작은 상담가 이미지로 재사용하며 새 이미지는 만들지 않는다. 단계 전체를 대화로 묻던 `IntakeChat.tsx`는 화면에 연결되지 않아 2026-10-23 삭제했다. 질문형 상담 입력은 `Consultation.tsx`가 맡고, 아래 입력 바·말풍선 규칙은 남은 대화형 조각에 그대로 적용한다.

폭은 최대 760px이고, 헤더·스크롤 대화 내역·하단 답장 영역으로 나눈다. 600px 이하에서는 외곽 좌우 테두리와 반경을 없앤다. 대화 내역과 답장 영역의 스크롤을 분리하고 `visualViewport` 높이에 맞춰 화면을 조절한다. 전송·선택 버튼은 최소 44px, 입력 글자는 16px, 키보드 포커스는 금빛 윤곽선으로 표시한다. 기존 전역 요소 스타일이 침범하지 않도록 구성 요소 규칙은 `.chat` 아래에 한정한다.

한 번에 필요한 질문 하나를 제시하며 이전 답변의 ‘수정’을 제공하고, 위로 스크롤했을 때만 떠 있는 ‘최근 대화’ 버튼을 보인다. 텍스트 답장은 반경 24px 알약형 입력 바(1~5줄 자동 확장)와 원형 금빛 전송 버튼으로 받는다. 데스크톱은 Enter 전송·Shift+Enter 줄바꿈, 터치 기기(`pointer: coarse`)는 Enter 줄바꿈·버튼 전송이며 Ctrl/⌘+Enter는 어디서나 전송한다. 한글 조합 중에는 전송하지 않는다. 단축키 안내는 화면에 쓰지 않고 `aria-describedby`로만 전달하며, 글자 수는 한도의 80%부터만 보인다. 예시 질문과 빠른 답장은 입력 바 위 가로 칩 줄에 둔다. 앞으로 진행할 때 영냥이 입력 중 점 세 개를 600ms 보이고 말풍선을 160ms 떠오르게 하며, 모션 줄이기 설정에서는 둘 다 생략한다. 범위·가격과 추가 질문 횟수는 기존 정책·상품 데이터에서 표시한다. 프로필·타로 준비와 최종 확인은 기존 상담 계약을 재사용한다.

프로필 만들기(2026-10-10)도 같은 하단 답장 영역에서 받는다. 이름·생년월일·태어난 시간·출생지는 같은 알약형 입력 바와 원형 전송 버튼에 한 줄 `<input>`으로 넣고, 성별·달력·'출생시간을 몰라요'는 입력 바 위 칩 줄(`aria-pressed`)로, 현재 위치 버튼과 보조 문구는 칩 줄 아래 작은 글씨로 둔다. 원시 `<select>`·체크박스는 쓰지 않는다. 프로필 입력 중에는 ‘선택 확인하고 계속하기’를 숨겨 전송 버튼이 하나만 보이게 하고, 마지막 필드의 전송 버튼 이름은 ‘프로필 저장하기’다. 지난 필드 답변은 질문 단계와 같은 아바타 말풍선·금빛 답장·‘수정’ 구조로 대화 내역에 남기며, 필드가 바뀔 때 대화 내역을 맨 아래로 내린다. 데스크톱은 Enter로 다음 필드로 가고 한글 조합 중에는 보내지 않으며, 한 줄 입력이므로 터치 기기의 Enter(이동/완료)도 전송을 허용한다. 저장 오류는 입력 바 위 `role="alert"`로 보이고 입력값은 남긴다. 대화형이 아닌 기존 프로필 폼은 바꾸지 않는다.

검증 근거와 화면별 판단은 `.impeccable/surfaces/yeongnyangi-intake-chat.md`에 둔다. 실제 모바일 키보드·결제·LLM·운영 DB 검증으로 확대 해석하지 않는다.

### 영냥이의 모자와 나의 뇌구조 (2026-10-14)

영냥이 방의 모자 배정실은 기존 `--yn-*` 밤 팔레트와 명조 제목을 이어 쓴다. 원본 초승달 모자를 쓴 영냥이가 여섯 독자 기숙사로 안내하고, 결과는 입학 편지 → 실제 계산 근거 → 강점·과몰입·작은 행동 → 이미지 저장 순서다. 출석·멸치 사용 영역과 별개로 로그인 후 이용한다. 생성 이미지에 글자를 그려 넣지 않고 모든 한국어를 UI와 저장 캔버스에서 조판한다. 7종 WebP의 출처는 `docs/design/yeongnyangi-hat-assets.md`에 기록했다.

사주 뇌구조는 기존 십성·면적·페르소나 색을 유지한다. 대표 생각과 전체 해설을 분리하고, 작은 칸은 짧은 문구 또는 비율만 보여준다. 한국어 속마음만 개선하며 다른 언어는 기존 데이터를 사용한다. 뇌구조 글자는 14px 아래로 줄이지 않는다. 화면과 저장 카드는 같은 모델의 문구·비율을 읽는다.

360·390·1440px 실제 브라우저 화면과 저장 이미지를 검토했다. 키보드 기본 버튼·details, 명시적 포커스, 48px 이상 주요 제어, 모션 감소를 지원한다. 접근·계산 검증은 mock이며 실제 운영 계정·결제·LLM 검증이 아니다. 상세 판정은 `.impeccable/surfaces/yeongnyangi-sorting-hat.md`에 둔다.

## Guidance UI contract (2026-10-24)

안내 화면은 `styles/guide-primitives.css`의 `.cd-guide*`를 사용한다. 기존 첫 방문 안내 `.cd-first*`에도 같은 계약을 적용한다. 동작과 상태 관리는 각 기능이 소유하며 공통 스타일은 표시만 담당한다.

- 제목만 `--font-display`, 설명·단계·버튼은 `--font-body`. 설명은 16px/1.8, 버튼은 `--cd-t-body`/700. 부모의 장식 서체를 버튼이 상속하지 않는다.
- 주요 버튼은 `.cd-btn--primary`와 동일한 `--cd-primary`/`--cd-primary-ink`, 높이 `--cd-btn-h`(48px), 반경 `--cd-r-control`을 쓴다. 설명 아래 다음 행동은 전체 폭 버튼 하나로 표시한다.
- 단계는 번호와 이름을 세로로 정렬한다. 이름은 한 줄을 유지하며 선택은 테두리와 밑선으로 표시한다. 선택 상태와 키보드 초점을 색상 하나로만 구분하지 않는다.
- 안내 카드는 `--cd-surface`, `--cd-line-strong`, `--cd-r-card`, 안쪽 간격 `--cd-sp-lg`. 장식성 화자 라벨과 말풍선 꼬리를 반복하지 않는다.
- 투명 캐릭터에 공통 회색 배경을 깔지 않는다. 이미지 기본 배경은 transparent이며 오류 대체 이미지만 명시적으로 배경을 설정한다. JPG처럼 알파가 없는 파일로 바꾸지 않는다.
- 연이/네오 모두 동일 토큰 계약을 쓰며 본문 대비 4.5:1, 컨트롤 44px 이상, 360/390/430px 및 데스크톱에서 줄바꿈·넘침·키보드를 확인한다.
- 생성한 인물 이미지는 원본 정체성뿐 아니라 인물별 팔·손 연결, 가려진 팔다리, 손가락, 소품 중복까지 원본 크기로 검토한다. CSS 검사나 알파 검사로 인체 정확성을 보장했다고 쓰지 않는다. 결함이 보이면 검수한 이전 자산으로 되돌린다.
- 변경 시 `node --test __tests__/ui/guidance-design-contract.test.mjs`와 `node scripts/design/verify-compact-home.cjs`를 실행한다. 테스트는 규칙 누락과 표시 회귀를 검출하며 최종 인상은 실제 화면으로 판정한다.

## 달빛 예화 기본 UI 계약 — 2026-10-25 사용자 확정

- 새 버튼·안내·카드를 만들거나 수정할 때 기존 달빛 예화 컴포넌트와 실제 화면을 먼저 참조한다. 사용자가 매번 요청해야 적용되는 선택 장식이 아니다. 최신 명시적 사용자 지시가 우선한다.
- 꿀꿀 운세는 꽃빛 정원: 크림·로즈·샴페인 골드, 연꽃 속 연이, 가는 이중 테두리와 모서리 꽃가지. 영냥이는 밤의 점술방: 전용 밤색·아이보리·금빛 토큰과 도도한 흰 고양이. 영냥이를 분홍색으로 통일하지 않는다. 네오의 별도 정체성은 보존한다.
- 토큰 이름은 `--cd-*` 하나로 통일하고 브랜드별 값은 `data-cd-theme` 테마(없음=연이, `neo`, `night`=영냥이 밤, `toss`=앱인토스)가 정한다(2026-12-23 사용자 결정, 정본 `styles/ds/tokens.css`). 통일하는 것은 이름이지 색이 아니다. 새 공통 컴포넌트는 `app/components/ds/` 에 두고 `--cd-*` 만 쓴다. 기존 `--yn-*`·`--moon-*` 화면은 이관 전까지 그대로 둔다.
- 제목·서비스명은 기존 명조, 조작·설명은 기존 본문 서체. 읽기 본문은 모바일 14~16px 수준, 충분한 행간. 주 행동은 48px 이상, 얇은 장식 테두리·역할에 맞는 문양·분명한 포커스·빠른 눌림 반응을 함께 설계한다. 장식은 얼굴·본문·터치를 가리지 않는다.
- 긴 보조 안내는 하나의 달빛 메모(옅은 종이 표면, 이중 테두리, 여백의 꽃 장식, 연꽃 인장)에 소제목별로 정리한다. 영냥이에서는 같은 구조를 밤빛 토큰으로 표현한다. 사실·가격·정책의 의미는 바꾸지 않는다.
- 꽃 아이콘만 덧붙인 일반 버튼, 장문을 그대로 쌓은 안내, 모든 행동을 똑같이 강하게 칠한 UI는 완성으로 인정하지 않는다. 반복 반짝임·자동 튜토리얼·등장 대기로 핵심 조작을 늦추지 않는다.
- 공개 메인은 두 실제 그림 카드 → 요청 시 여는 ‘어디로 가면 좋을까요?’ → 기본 닫힌 ‘더 둘러보기’ → 필수 푸터. 기존 대표 상담·분야·결과 예시·FAQ·내부 링크는 더 둘러보기의 서버 HTML에 보존한다. 안내의 네오는 작은 직접 검수 상담 링크이며 세 번째 주 카드가 아니다.
- 운세를 모아 보는 화면은 `/ggulggul/services/`(둘러보기) 하나다(2026-12-29). 바탕은 밝은 종이색, 카드는 정사각 그림 아래에 질문 한 줄·이름·가격만 둔다. 홈·메뉴·검색 버튼은 모두 여기로 잇고, 홈 안에 전체 목록이나 검색 창을 다시 만들지 않는다.
- 코드 참조: app/home-main.module.css(두 카드·행동), styles/consultation-method-guide.css(그림 안내·메모), lib/brand/consultation-methods.mjs(entry/full 내용). 실제 360·390·430px와 데스크톱 기본/펼침 화면을 대조하고 브랜드 구분·대비·터치·줄바꿈을 함께 확인한다.
