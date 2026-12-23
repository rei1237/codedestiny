# 01 — 디자인 시스템과 표준 동선 (Phase 1 설계)

- 작성: 2026-12-23. 기준 커밋 `95203061fa`. 이 문서는 설계안이며 코드는 바꾸지 않았다.
- 앞 문서: [00-audit.md](00-audit.md). Gate 0 결정은 "전부 추천안"(2026-12-23)으로 Q1~Q20 이 확정됐다.
- 표기: **[실측]** 코드·스크립트로 확인, **[정본]** 레포 문서 규칙 인용, **[제안]** 이 문서가 새로 정하는 것.
- 승인되면 토큰과 공통 컴포넌트를 **새 경로에만** 추가한다. 기존 화면은 Phase 6 에서 옮긴다.

## 요약

1. 토큰은 `--cd-*` 하나로 통일한다. 이름(구조)은 하나, 값은 테마 넷(연이·네오·영냥이 밤·앱인토스)이 정한다. 기존 화면은 테마 속성을 붙이기 전까지 지금 그대로 보인다.
2. 간격은 4px 격자(4·8·12·16·20·24·32·40·48·64)로 새 스케일을 둔다. 지금 가장 많이 쓰이는 값 10개 중 62%가 이미 4px 배수이고, 현 공식 스케일(6·10·16·24·36)은 39%만 덮는다.
3. 반경·모션·폭은 새 값을 만들지 않고 기존 공식 값을 그대로 쓴다. z축과 중단점만 공식 값이 없어서 새로 정한다.
4. 공통 컴포넌트 14종은 `app/components/ds/` 에 만든다. 각각 가장 완성도 높은 기존 구현을 기준으로 삼고, 기존 구현은 Phase 6 까지 그대로 둔다.
5. 표준 동선은 상품 화면 하나에서 입력·맛보기·결제를 끝낸다. 재방문 3탭(홈 카드 → 상품 카드 → 상품 화면 버튼), 신규 6탭이다.
6. Gate 1 에서 정할 것이 5개 있다(9절). 그중 3개는 결제·세계관이라 답이 필요하다.

## 1. 토큰

### 1.1 지금 상태 [실측]

| 체계 | 정의 위치 | 이름 수 | 사용 횟수 | 테마 방식 |
|---|---|--:|--:|---|
| `--cd-*` | `styles/theme-tokens.css` (634줄) | 390 | 6,963 | `:root` = 연이, `html[data-cd-theme="neo"]`·`body.neo-mode` = 네오 (`:125-143`) |
| `--yn-*` | `app/yeongnyangi/night-tokens.css` (28줄) | 32 | 1,953 | `:where(.ynOriginal, [data-yn-night])` (`:2`) |
| `--moon-*` | `apps/toss/src/moonlight.css:3-18` 외 3파일 | 44 | 582 | `main.adviser-*` 클래스, 에피소드 속성 |

- `--cd-*` 에만 있는 것: 간격·반경 6단·모션·그림자·폭·버튼 치수·타이포 5단. `--yn-*` 는 색 11개와 버튼 높이·타이포 5단뿐이고, `--moon-*` 는 색 9개뿐이다.
- `--cd-*` 에 없는 것: font-weight, line-height 스케일, 중단점, 전역 z축(지도 무대용 0~5 만 있음, `:373-378`), 텍스트 3단 이상, 서한비·무성·영냥이 색.
- 공식 스케일 채택률은 간격 2.9%, 반경 9.5%, 타이포 2.8%, 모션 4.7%, z축 0.1% 다(`00-audit-evidence/04-ui-counts.md:100-106`).
- 앱인토스는 이미 `theme-tokens.css` 를 불러온다(`apps/toss/src/LoginPanel.tsx:2`, `apps/toss/canonical/screens.jsx:7`). `LoginPanel.module.css:1-6` 은 `--moon-*` 를 `--cd-entry-*` 로 잇고 있다.
- `DESIGN.md` 가 적은 `theme-tokens.css` 줄 번호는 낡았다(간격 `:353-357` → 실제 `:424-428`).

### 1.2 통일 방식 [제안]

**`--cd-*` 를 유일한 구조로 삼고, 테마는 속성 하나로 고른다.**

```
[data-cd-theme]            값을 정하는 곳
  (없음, :root)            연이 — 지금 값 그대로
  "neo"                    네오 — 지금 값 그대로
  "night"                  영냥이 밤 — 새 블록, --yn-* 값을 --cd-* 이름에 싣는다
  "toss"                   앱인토스 — 새 블록, --moon-* 값을 --cd-* 이름에 싣는다
[data-cd-master="hanbi|yun|musung|neo|yeoni|yeongnyangi"]
                           --cd-master-accent 하나만 바꾼다
```

- `night`·`toss` 는 `html` 이 아니라 **감싸는 요소**에 붙인다. 지금 어떤 화면에도 이 속성이 없으므로 새 블록을 추가해도 기존 화면은 바뀌지 않는다.
- 기존 영냥이 화면은 `--yn-*` 를 그대로 쓰다가, Phase 6 에서 화면을 옮길 때 `data-cd-theme="night"` 를 붙이고 `--yn-*` 사용을 `--cd-*` 로 바꾼다. 다 옮긴 뒤 `--yn-*`·`--moon-*` 정의를 지운다(삭제는 그때 따로 묻는다).
- 간격·반경·모션·타이포는 브랜드와 무관하므로 테마 블록에 넣지 않는다. 테마는 색·그림자·버튼 높이만 바꾼다.

검토하고 버린 안:

| 안 | 버린 이유 |
|---|---|
| `[data-yn-night]` 안에서 `--cd-*` 색을 바로 재정의 | 영냥이 안의 기존 `--cd-*` 사용 41곳과 공유 위젯(`ReviewProof`, `guided-flow`)이 말없이 뒤집힌다. `docs/context/design-and-ui.md:44` 가 경고한 사고다 |
| 중립 접두사(`--ds-*`)를 새로 만들어 세 체계를 잇기 | 네 번째 체계가 생기고, 6,963회 쓰이는 `--cd-*` 까지 전부 옮겨야 한다 |
| `--yn-*` 를 기준으로 | 간격·반경·모션·그림자가 없다 |

### 1.3 색 [제안 — 이름은 기존, 값은 기존에서 가져옴]

새 컴포넌트가 쓸 수 있는 색 이름은 아래 15개로 제한한다. 값은 전부 지금 있는 값이다.

| 이름 | 연이 (`theme-tokens.css`) | 네오 | 영냥이 밤 (`night-tokens.css`) | 앱인토스 (`moonlight.css:5-13`) |
|---|---|---|---|---|
| `--cd-bg` | `#fffaf7` (:82) | `#0a0818` (:129) | `#0b1220` deep (:3) | `#fcf8f0` paper |
| `--cd-surface` | `rgba(255,255,255,.96)` (:84) | `rgba(19,16,42,.96)` | `#18263a` surface (:5) | `#fffdf9` surface |
| `--cd-surface-2` | `rgba(255,247,250,.84)` (:85) | `rgba(10,8,24,.98)` | `#23344b` raised (:6) | `#fffdf9` |
| `--cd-surface-quiet` | `#faf5f2` (:405) | `#100d24` | `#101b2c` night (:4) | `#fcf8f0` |
| `--cd-text` | `#3c1830` (:86) | `#f4eeff` | `#f3eee5` ivory (:9) | `#47364f` ink |
| `--cd-text-muted` | `#70445c` (:87) | `rgba(200,170,255,.7)` | `#bac9da` muted (:10) | `#776477` muted |
| `--cd-primary` | `#b31955` (:408) | `#c4b5fd` | `#e5c58e` gold (:8) | `#4b395c` accent |
| `--cd-primary-hover` | `#9b1449` (:409) | `#b3a2fc` | `#f4d9ab` (:20) | (accent 와 같음) |
| `--cd-primary-ink` | `#fff` (:410) | `#13102a` | `#0b1220` | `#fffdf9` |
| `--cd-accent-soft` | `#f4bed1` (:89) | `rgba(167,139,250,.24)` | `#665087` violet (:7) | `#eee1c9` line-soft |
| `--cd-gold` | `#ead089` (:90) | `#e8d5a3` | `#e5c58e` | `#947344` gold |
| `--cd-line` | `rgba(60,24,48,.1)` (:399) | `rgba(196,181,253,.16)` | `#52677e` 에 알파 | `#eee1c9` line-soft |
| `--cd-line-strong` | `rgba(60,24,48,.22)` (:402) | `rgba(196,181,253,.3)` | `#52677e` line (:11) | `#d7bf92` line |
| `--cd-focus-ring` | `#b31955` (:257) | `#a78bfa` | `#e5c58e` | `#76539a` focus |
| `--cd-master-accent` | 아래 표 | | | |

- 포인트색은 테마마다 `--cd-primary` 하나다. `DESIGN.md:178` "One Accent", `:306-308` "Accent Budget"(섹션당 선택 상태·Primary CTA·표시 하나)를 그대로 따른다.
- 영냥이 밤의 포인트는 금색이다. `DESIGN.md:261` "영냥이에 보라 채움 버튼 금지"와 맞는다.
- 텍스트는 2단(본문·보조)과 버튼 위 글자 1단이다. 3단째는 만들지 않는다. 보조 글자도 4.5:1 을 지켜야 해서(`DESIGN.md:184-197`) 더 흐린 단계는 쓸 곳이 없다.
- 앱인토스의 마스터별 색(`main.adviser-yeongnyangi` 등, `moonlight.css:16-18`)은 `toss` 테마 안에서 `data-cd-master` 로 옮긴다.
- 새 hex 금지, `dark:`·`prefers-color-scheme` 금지(`docs/context/design-canon.md:47`)는 그대로다.

마스터 액센트(`--cd-master-accent`)는 말풍선의 이름표와 왼쪽 선 한 줄에만 쓴다. 버튼·제목에는 쓰지 않는다.

| 마스터 | 값 | 출처 |
|---|---|---|
| 연이 | `#b31955` | `--cd-accent` (:88) |
| 네오 | `#c4b5fd` | `--cd-neo-moon-lavender` (:68) |
| 윤달 | `#c8dcff` | `--cd-yun-moon-periwinkle` (:78) |
| 영냥이 | `#e5c58e` | `--yn-gold` |
| 서한비 | **없음** | 레포에 색 토큰이 없다 → 9절 G1-3 |
| 무성 | **없음** | 레포에 색 토큰이 없다 → 9절 G1-3 |

### 1.4 간격 [제안 — Q15 비교 결과]

가장 많이 쓰이는 리터럴 10개(`04-ui-counts.md:515`): 12px 3,477 · 8px 3,321 · 10px 3,110 · 16px 2,363 · 14px 2,102 · 6px 1,663 · 20px 1,549 · 4px 1,530 · 24px 1,369 · 18px 1,352 (합 21,836).

| 안 | 스케일 | 상위 10개 중 덮는 횟수 | 비율 |
|---|---|--:|--:|
| A. 4px 격자 (추천) | 4·8·12·16·20·24·32·40·48·64 | 13,609 | 62% |
| B. 현 공식 스케일 유지 | 6·10·16·24·36 | 8,505 | 39% |

- A 를 추천한다. 지시서의 "4px 배수"와 "가장 많이 쓰이는 값으로 수렴"을 둘 다 만족하고, 지금 코드와도 더 가깝다.
- 새 이름: `--cd-space-1`(4px) ~ `--cd-space-6`(24px), `--cd-space-8`(32px), `--cd-space-10`(40px), `--cd-space-12`(48px), `--cd-space-16`(64px). 숫자는 4px 의 배수다.
- 기존 `--cd-sp-xs/sm/md/lg/xl`(6·10·16·24·36, `:424-428`, 사용 927회)는 값을 바꾸지 않고 둔다. 화면을 옮길 때 6→8 또는 4, 10→8 또는 12 로 화면마다 정한다.
- 이 안은 `DESIGN.md` §7 의 공식 간격 스케일을 바꾼다 → 8절 개정안.

### 1.5 반경·모션·폭 [기존 값 그대로]

| 종류 | 이름 = 값 | 위치 | 리터럴을 어디로 모으나 |
|---|---|---|---|
| 반경 | `--cd-r-sm` 8 · `-control` 12 · `-md` 16 · `-card` 20 · `-section` 26 · `-pill` 999 | `:247-249, :419-421` | 10→8·12, 14→12·16, 18→16·20, 50%→pill. 16개 값으로 87.1% 가 덮인다 |
| 시간 | `--cd-dur-fast` 120ms · `-base` 220ms · `-emph` 380ms | `:187-189` | 160·180·200·240·250→220, 300·400→380 |
| 이징 | `--cd-ease-out` · `--cd-ease-snap` | `:190-191` | `ease`(1,521회)→ease-out |
| 폭 | `--cd-w-prose` 760 · `-grid` 1280 · `-wide` 1440 | `:106-108` | 960 은 쓰지 않는다(`DESIGN.md:349`) |
| 버튼 | `--cd-btn-h` 48 · `-lg` 56. 밤 테마는 52·44 | `:272-275`, `night-tokens.css:17-18` | 테마가 높이만 바꾼다 |
| 그림자 | `--cd-elev-0/1/2`, `--cd-shade-1/2/3`, `--cd-glow` | `:201-203, :252, :414-416` | 회색 그림자 금지(`DESIGN.md:323`). 리터럴 2,871종은 값 치환이 안 되므로 화면 단위로 옮긴다 |

- `prefers-reduced-motion` 에서는 시간 토큰이 0.01ms 가 된다(`:319-326`). 새 컴포넌트는 시간을 토큰으로만 쓰므로 따로 분기하지 않는다.
- 움직임은 transform·opacity 만 쓴다(`design-canon.md:56, 77`).

### 1.6 타이포 [제안]

글꼴은 정본 그대로다(`styles/brand-typography.css:21-36`, 2026-11-09 승인): 제목·메뉴는 `--font-display`(주아체, 실제 굵기 400), 본문·가격·입력·긴 결과는 `--font-body`(Pretendard).

| 이름 | 값 | 근거 |
|---|---|---|
| `--cd-fs-caption` | 0.75rem (12px) | 12px 하한(`docs/design/redesign-2026-12/README.md:106`), 12px 508회 |
| `--cd-fs-label` | 0.8125rem (13px) | 13px 658회 |
| `--cd-fs-sm` | 0.875rem (14px) | 14px 773회로 1위, 설명 글 하한 14px(`design-canon.md:94`) |
| `--cd-fs-body` | 1rem (16px) | 본문 16px(`DESIGN.md:39-43`), 입력 16px |
| `--cd-fs-card` | 1.1rem | 기존 `--cd-t-card` (:434) |
| `--cd-fs-section` | clamp(1.24rem, 2.6vw, 1.7rem) | 기존 `--cd-t-section` (:433) |
| `--cd-fs-display` | clamp(1.5rem, 3vw, 2.05rem). 밤 테마는 clamp(1.7rem, 3.6vw, 3.3rem) | 기존 `--cd-t-display` (:432), `--yn-t-display` |
| 긴 결과 본문 | `--type-reading-size` 17px / 18px(768px 이상), 줄 간격 1.8, 폭 38rem | `brand-typography.css:31-39` |
| `--cd-fw-regular/medium/bold/heavy` | 400 / 600 / 700 / 800 | 700 1,746회 · 800 951회 · 600 638회. 900·950 은 800 으로 모은다. 주아체는 400 만 쓴다 |
| `--cd-lh-tight/ui/body` | 1.3 / 1.5 / 1.7 | 1.5 500회 · 1.7 469회. 1.6·1.65·1.75 는 1.7 로 모은다 |

- 기존 `--cd-t-body`(0.9rem)·`--cd-t-caption`(0.76rem)은 값을 바꾸지 않고 둔다. 새 컴포넌트는 `--cd-fs-*` 만 쓴다.
- 이름을 `--cd-text-*` 로 하지 않은 이유는 색 토큰 `--cd-text` 와 겹치기 때문이다.

### 1.7 z축·중단점 [새 값 — 공식 값이 없어서]

| 이름 | 값 | 쓰는 곳 |
|---|--:|---|
| `--cd-layer-base` | 0 | |
| `--cd-layer-raised` | 1 | 카드 위 배지 |
| `--cd-layer-sticky` | 20 | 하단 고정 버튼 |
| `--cd-layer-nav` | 40 | 상단·하단 내비 |
| `--cd-layer-sheet` | 60 | 시트·모달 (`LoginSheet` 가 지금 60) |
| `--cd-layer-toast` | 80 | 토스트 |
| `--cd-layer-system` | 100 | 오프라인 안내 등 전역 차단 |

- 지도 무대용 `--cd-z-*` 0~5(`:373-378`)와 이름이 겹치지 않게 `layer` 를 쓴다.
- 중단점은 CSS 변수로 쓸 수 없어서 문서 상수로 둔다: **768px, 1024px** 두 개, 모바일 우선(`min-width`). 768 은 지금 가장 많이 쓰이고(`max-width` 149회·`min-width` 47회) 긴 본문 크기가 바뀌는 지점이다. 검수 폭은 360·390·430 과 데스크톱이다(`DESIGN.md:424`).

### 1.8 파일 [제안]

| 새 파일 | 내용 |
|---|---|
| `styles/ds/tokens.css` | 1.4·1.6·1.7 의 새 이름, `night`·`toss` 테마 블록, `data-cd-master` 블록. `app/layout.js` 에서 `theme-tokens.css` 다음에 불러온다 |
| `__tests__/ui/ds-token-contract.test.mjs` | `app/components/ds/**` 의 CSS 에 hex·rgb 리터럴과 px 간격 리터럴이 없고, 쓰는 `--cd-*` 가 전부 정의돼 있는지 본다. 기존 `node --test` 묶음에 들어가며 CI 게이트를 새로 만들지 않는다 |

`theme-tokens.css` 자체는 Phase 1 에서 고치지 않는다(테스트 2개가 이 파일을 글자로 읽는다: `__tests__/ui/consultation-detail.test.mjs:125`, `guidance-design-contract.test.mjs:27`).

## 2. 공통 컴포넌트

### 2.1 공통 규칙 [제안]

- 위치: `app/components/ds/<이름>/<이름>.tsx` + `<이름>.module.css`. `ds` 라는 이름의 디렉터리는 지금 없다 **[실측]**.
- 스타일: CSS Modules, `--cd-*` 토큰만, `!important` 없음, Tailwind 임의 값 없음(`design-and-ui.md:53-58`). 전역 CSS 를 늘리지 않으므로 App Router 의 렌더 차단 CSS 가 커지지 않는다.
- 문구: 컴포넌트는 문구를 갖지 않고 props 로 받는다. 꼭 필요한 기본 문구(닫기·다시 시도 등)만 `useTPick` 으로 둔다(Q16: 새 공통 컴포넌트에만 i18n).
- 접근성: 터치 44px 이상(주 행동 48px), `:focus-visible` 에 `--cd-focus-ring`, 상태 변화는 `aria-live`, 색만으로 상태를 구분하지 않는다.
- 정적 셸(`index.html`)은 React 를 쓰지 못하므로 같은 클래스 계약을 CSS 로만 공유한다(Q17). 셸용 CSS 는 Phase 6 ① 에서 다룬다.
- 확인 화면: `app/dev/ds/page.dev.tsx`(noindex). 기존 `app/dev/guided-flow`, `app/dev/master-say` 와 같은 방식이다.
- 구현할 때 `impeccable` 스킬로 검수하고, 화면 판정은 visual-checker 에 맡긴다.

### 2.2 명세

| # | 컴포넌트 | 기준 구현 [실측] | 주요 props | 변형 · 상태 | 기준 구현에서 고칠 점 |
|---|---|---|---|---|---|
| 1 | `Button` | `.cd-btn` 4등급 (`theme-tokens.css:566-626`) | `tier`, `size`, `block`, `loading`, `href` | brand·primary·secondary·tertiary / 48·56px / disabled·loading | React 래퍼와 loading 상태가 없다. `.cd-yehwa-button`(`:495`)·`.gk-cta` 는 Phase 6 에서 이쪽으로 모은다 |
| 2 | `ProductCard` | `.gk-card` (`styles/ggulggul-kit.css:81-222`) | `title`, `question`, `image`, `priceKey`, `href`, `master`, `badge` | 기본 3:2 · feature 2:3 / skeleton | React 구현이 없고 셸에서만 불린다. 가격은 `PriceTag` 로만 표시하고 직접 "N원" 을 찍지 않는다(`render-flow-v2-home.mjs` 의 `won()` 우회 제거) |
| 3 | `Sheet` | `js/core/shell-sheet.js` 의 동작 + `LoginSheet.tsx` | `open`, `onClose`, `title`, `size`, `dismissible` | 하단 시트(모바일) · 가운데(768px 이상) | 포커스 가두기·Esc·스크롤 잠금·포커스 복귀를 한 곳에 둔다. `LoginSheet` 는 `body.style.overflow` 를 직접 바꿔 참조 계수 잠금을 건너뛴다(`:62-87`). 결제 선택창은 대상이 아니다(Q18) |
| 4 | `BirthFields` | `useAiProfileSeed` + `SavedBirthProfilePicker` + `BirthTimeInput` + `GuidedBirthSteps` | `value`, `onChange`, `fields`(이름·성별·달력·시간·장소), `partner` | 저장 프로필 있음(요약 한 줄 + 바꾸기) · 없음(입력) · 불러오는 중 · 오류 | 저장 프로필이 하나면 자동으로 채운다. 지금은 `<select>` 로 직접 골라야 한다(`SavedBirthProfilePicker.tsx:55-76`) |
| 5 | `Stepper` | `GuidedFlowShell` + `useGuidedFlow` (`app/components/guided-flow/`) | `current`, `total`, `label` | 글자 + 막대 / reduced-motion 즉시 전환 | 진행 표시만 떼어 낸다. 스텝 제어는 `lib/guided-flow/step-controller.mjs` 를 그대로 쓴다 |
| 6 | `PriceTag` | `PriceBadge` (`app/components/PriceBadge.tsx:10`) | `featureKey`, `passCovers`, `size` | 금액 · "이용권으로 열기" · 확인 중 · 확인 필요 | 기본 Tailwind amber 클래스를 토큰으로 바꾼다. "부터"·"~" 금지를 타입으로 막는다 |
| 7 | `ChapterNav` | `ChapterReaderDock` (`components/fortune/reader/`) | `chapters`, `current`, `onSelect`, `serviceName` | 이전·다음·목차 시트·글자 크기 3단 | 목차 시트를 `Sheet` 로 바꾼다. 한국어 리터럴을 props 로 뺀다 |
| 8 | `MasterBubble` | `MasterSay` (`components/fortune/MasterSay.tsx:26`) | `master`, `expression`, `children` | 왼쪽·오른쪽 / 캐릭터 꺼짐이면 렌더하지 않음 | 글자는 HTML 로만 싣고 이미지에 굽지 않는다. 표정은 엔진이 고르며 fear·angry·cry·sad 는 쓰지 않는다(`narrator-webtoon-result-spec.md:64`) |
| 9 | `PaywallPreview` | 없음. 가장 가까운 것은 `ReportLockedPanel` (`app/human-design/report/_components/`) | `facts`, `lockedChapters`, `cta` | 맛보기 사실 2~3개 + 잠긴 장 목록 + 버튼 | 잠긴 본문은 DOM 에 넣지 않는다. blur 로 가리는 방식(`PremiumBlurGate`, 사용처 0)은 쓰지 않는다 |
| 10 | `LoadingScene` | `GenerationProgress` + `MasterRoomScene` | `master`, `completed`, `total`, `steps`, `archiveHref` | 실제 개수가 있을 때만 진행률 · 3분 뒤 느림 안내 · 자리 비워도 됨 안내 | 가짜 퍼센트 금지 규칙을 유지한다. 영상은 `public/images/consultation-rooms/<master>.mp4` 11개가 있고, 무성·흑월·연애·초융합은 정지 이미지다 |
| 11 | `ReviewList` | `ReviewProof` (`app/components/ReviewProof.tsx:215`) | `brand`, `productId` | 사실·카드·요약 3모드 / 로딩·오류 | `--yn-*` 와 `--cd-*` 가 섞여 있다 → 토큰만 바꾼다. 실제 후기 API 만 쓴다 |
| 12 | `Toast` | `Toast.tsx` (`showToast`, `ToastProvider`) | `message`, `type`, `action` | success·error·info | Tailwind 보라 그라디언트를 토큰으로 바꾼다. 닫기 버튼에 포커스 표시가 없다(`focus:outline-none`). z 9999 → `--cd-layer-toast` |
| 13 | `EmptyState` | `AccountStateCard` (`app/components/account/AccountStateCard.tsx:27`) | `title`, `description`, `action`, `art` | 비로그인 · 비어 있음 | 전용 컴포넌트가 없어 화면마다 따로 쓴다(7곳 이상) |
| 14 | `ErrorState` | `SystemNotice` (`app/components/SystemNotice.tsx:20`) | `title`, `description`, `retry`, `refundNote` | 일반 오류 · 결제 실패 · 생성 실패 · 오프라인 | 결제·생성 실패 문구는 4절 표를 따른다. `global-error.tsx` 는 구조상 이 컴포넌트를 쓸 수 없어 그대로 둔다 |

테스트는 기존 방식(`__tests__/ui/*.test.mjs`, `node --test`)으로 컴포넌트마다 정적 계약과 순수 로직을 본다.

## 3. 표준 동선

### 3.1 지금 [실측·코드]

```
/  →  /ggulggul/ 그리드  →  /consultations/<id>/ 상품 화면  →  기존 상품 페이지(다시 제출)  →  결제  →  대기  →  결과
```

- 상품 화면의 버튼은 결제하지 않고 입력값을 sessionStorage 에 싣고 기존 페이지로 보낸다(`app/consultations/[slug]/_flow-v2/startCheckout.ts`, `lib/catalog/checkout-adapters.mjs:128-198`).
- 로그인하고 돌아오면 버튼을 다시 눌러야 한다(`FlowV2ProductScreen.tsx:154-166`).
- 결제 전 서버 단계(`/api/life-book-ai/prepare`, `/api/neo-operation-room/ensure-access`, 영냥이 주문 생성)는 기존 페이지에만 있다.
- 내 계산 결과로 만든 무료 맛보기는 유료 상담에 없다. 지금 있는 것은 정적 예시다(`FlowV2ProductScreen.tsx:225-232`).

### 3.2 표준 [제안]

```
① 홈 /            세계 카드 2장 (그대로)
② /ggulggul/      상품 카드 그리드 (ProductCard)
③ 상품 화면       질문 한 줄 · 대표 이미지 · 가격 · 버튼 하나
     ├ 입력        BirthFields. 저장 프로필이 있으면 요약 한 줄로 접힘
     ├ 맛보기      PaywallPreview. 내 명식에서 계산한 사실 2~3개 + 잠긴 장 목록
     └ 버튼        이용권 있음 → "이용권으로 열기"(남은 한도 표시) / 없음 → "N원으로 상담 열기"
④ 결제            이용권: 화면 전환 없이 차감 / 결제: PaymentSheet 1장 → PG
⑤ 대기            LoadingScene (담당 마스터 영상, 실제 진행 개수)
⑥ 결과            ChapterNav + MasterBubble. 끝에 후속 질문과 보관함 링크
```

| 사용자 | 탭 | 세는 방법 |
|---|--:|---|
| 프로필·이용권 있음 | **3** | ① 세계 카드 → ② 상품 카드 → ③ "이용권으로 열기" |
| 신규 | **6** | ① 세계 카드 → ② 상품 카드 → ③ "맛보기 보기" → ④ 로그인 수단 선택 → ⑤ "N원으로 상담 열기" → ⑥ 결제창 확인 |

- 글자 입력, OAuth 화면 안의 탭, PG 화면 안의 탭은 세지 않았다. 우리 화면이 아니라 줄일 수 없다.
- 지금보다 줄어드는 탭: 기존 페이지의 두 번째 제출, 로그인 복귀 뒤 버튼 재입력.
- 유지하는 것(12-19 확정): 그리드는 `/ggulggul/`, 홈 `/` 의 세계 카드 두 장, 보관함은 `/records/` 통합 목록, 세계관 이름은 부제.

### 3.3 구현에 필요한 것 [코드 근거]

| 단계 | 다시 쓰는 장치 | 새로 필요한 것 |
|---|---|---|
| 입력 | `useAiProfileSeed`(로컬 우선, 서버 `/api/profile`), `useCatalogDraft` | 저장 프로필 자동 선택 |
| 맛보기 | 엔진 어댑터의 계산 결과 | 상품마다 "무료로 보여 줄 사실" 목록. Phase 2 의 틀 문서에서 정한다. LLM 은 부르지 않는다 |
| 로그인 | `LoginSheet`, `saveLoginResumeDraft`(30분, `lib/catalog/login-resume-draft.mjs:6-11`) | 복귀하면 멈춘 자리에서 자동으로 이어 가기 |
| 이용권 판정 | 로컬 스냅샷 `resolveSnapshotPassVerdict`(`app/_lib/billing-client.ts:2394`)로 버튼 문구를 정하고, 서버가 최종 판정 | 없음 |
| 결제 | `usePaymentSheetGate`(`PaymentSheet.tsx:338`) — 이미 9개 상담이 쓴다 | 상품 화면에서 상품별 준비 호출을 부르는 연결부. 신규 상담은 Phase 2 의 공통 틀 하나로 받는다 |
| 대기 | 202 폴링(Q12), `GenerationProgress` | 없음 |
| 결과 | `ChapterReaderDock`, `app/components/webtoon/*` | 유료 결과에는 장 머리 인사 한 줄만 화자 레이어로 얹는다(`narrator-webtoon-result-spec.md`) |
| 후속 질문 | `worker/lib/fusion-followup.js`(단일 응답, 202, 한도 3) | 가격 단계별 횟수(0/1/2/3/5) |
| 보관함 | `/records/view/?source=&id=`(`lib/records/service-registry.js:48`) | 없음 |

- **신규 컨셉 상담은 처음부터 이 동선으로 만든다.** 기존 대표 상담은 저장 모델이 달라(Q10) Phase 6 ② 에서 하나씩 옮긴다.
- 결제 경로를 바꾸는 작업이므로 RED 다. 동결 파일(`config/payment-freeze.json`)을 건드리면 payment-freeze 절차를 따른다.

## 4. 상태 설계

| 상태 | 보이는 것 | 다시 쓰는 장치 [실측] |
|---|---|---|
| 불러오는 중 | 카드·목록은 뼈대, 가격은 "가격 확인 중" | `.gk-card--skeleton`, `PriceBadge` 의 대기 문구 |
| 비어 있음 | `EmptyState`: 한 줄 설명 + 행동 하나 | `AccountStateCard` |
| 오류 | `ErrorState`: 무엇이 안 됐는지 + 다시 시도 | `SystemNotice`, `app/error.tsx` |
| 오프라인 | 전역 안내 + 다시 시도. 폴링은 멈췄다가 연결되면 이어 간다 | `OfflineOverlay.tsx:95-125`, 각 폴러의 `navigator.onLine` 분기 |
| 결제 실패 | 단계별 문구: 취소 · 거절 · 확인 중(다시 결제하지 말라는 안내) · 알 수 없음 | `app/_lib/payment-failure-stage.ts:15-20`, `PaymentSheet.tsx:186-233` |
| 생성 지연 | 3분 뒤 "평소보다 오래 걸려요", 자리를 비워도 보관함에 남는다는 안내와 링크 | `GENERATION_SLOW_AFTER_MS`, `LEAVE_SAFE_NOTICE`, `app/records/DeliveryProgress.tsx` |
| 생성 실패(자동 재시도 중) | 대기 화면 유지. 사용자에게 실패로 보이지 않는다 | 서버 재시도(상담마다 횟수가 다르다), 복구 크론 `worker/lib/consultation-recovery-registry.js` |
| 생성 최종 실패 | "다시 시도 · 추가 결제·차감 없음" 버튼과 "이용권과 결제를 되돌려 드렸어요" 또는 환불 진행 안내 | `app/life-book-ai/lifeBookCopy.ts:45-60`, `worker/lib/consultation-delivery-refund.js:151-183` |
| 돌아왔을 때 | 결제는 됐고 결과가 없으면 대기 화면으로 바로 이어진다 | `/records/` 의 `recoveryHref`(`RecordsClient.tsx:178`) |

원칙은 하나다. **결제한 사람은 결과를 받거나, 되돌려 받았다는 문장을 화면에서 본다.** 결과 화면에 면책 문구는 넣지 않는다.

## 5. 접근성·성능 예산

| 항목 | 기준 | 확인 방법 |
|---|---|---|
| 대비 | 본문·보조 글자 4.5:1, 큰 글자·UI 3:1. 반투명 면은 합성된 색으로 잰다 | `verify:hero-contrast`, sharp 픽셀 판정 |
| 터치 | 44px 이상, 주 행동 48px 이상 | `npm run measure:touch-targets` |
| 모션 | 시간 토큰만 사용, transform·opacity 만, 반복 반짝임 없음 | 토큰 계약 테스트 |
| 이미지 | `width`·`height` 명시, 첫 화면 밖은 지연 로딩, WebP 300KB 이하 | 기존 규칙(`redesign-2026-12/README.md:11`) |
| LCP | 무스로틀 관측 2.5초 이하 (지금 2.2~2.9초) | Lighthouse 5회 중앙값, 변경 전후 비교 |
| CLS | 0.1 이하 (지금 0.000~0.024) | 같음 |
| INP | 200ms 이하 | 지금 측정값이 없다. Phase 7 전에 실사용자 수집 방법을 따로 정한다 |
| CSS | 새 전역 CSS 는 `styles/ds/tokens.css` 하나, 3KB 이하(압축 전) | 파일 크기 |

- 시뮬레이션 LCP(11~17초)는 코드로 줄일 수단이 없다고 이미 확정돼 있다(`docs/handoff/home-ux-audit-2026-09-01.md:203`). 예산에서 뺀다.
- 기각된 시도(이미지 최적화, CSS 지연·외부화, 청크 defer, 미사용 CSS 제거 등 `00-audit.md` 5절)는 다시 하지 않는다.

## 6. 화면별 before / after

| 화면 | 지금 [실측] | 바뀐 뒤 |
|---|---|---|
| 홈 `/` | 세계 카드 2장 | 구조 유지. 토큰·`Button` 만 교체 |
| `/ggulggul/` 그리드 | `.gk-card` 문자열 렌더, 가격을 직접 찍음 | `ProductCard` 계약, 가격은 `PriceTag` |
| `/consultations/` 목록 | 자체 `article.row` + `--hub-*` 토큰 | `ProductCard` |
| 상품 화면 | 버튼이 기존 페이지로 보냄, 정적 예시 | 입력·맛보기·결제를 이 화면에서 끝냄 |
| 기존 상품 페이지(입력) | 상담마다 다른 폼 9가지 이상 | 신규는 만들지 않음. 기존은 Phase 6 ② 에서 `BirthFields` 로 |
| 결제 | 이용권 확인 0장 또는 2장 | 이용권은 버튼에 한도 표시 후 바로 차감, 결제는 시트 1장 |
| 대기 | 14가지 | `LoadingScene` |
| 결과 | 장 내비 11가지, 말풍선 11가지 | `ChapterNav` + `MasterBubble` |
| 보관함 `/records/` | 빈 상태를 화면마다 따로 씀 | `EmptyState`, 구조 유지 |
| 후기 | 8가지 | `ReviewList` |
| 영냥이 전체 | `--yn-*` 1,481회 | `data-cd-theme="night"` + `--cd-*` |
| 앱인토스 | `--moon-*` 248회 | `data-cd-theme="toss"` + `--cd-*` |

## 7. 이관 순서

| 단계 | 내용 | 기존 화면 변경 |
|---|---|---|
| Phase 1 구현 | `styles/ds/tokens.css`, `app/components/ds/` 14종, `/dev/ds` 확인 화면, 테스트 | 없음 |
| Phase 2~5 | 공통 상담 틀과 신규 상담을 표준 동선·새 컴포넌트로 만든다 | 없음(새 화면) |
| Phase 6 ① | 홈과 전체 목록 | 있음 |
| Phase 6 ② | 유료 상담 상세·결제·결과 (한 번에 한 상담) | 있음, RED |
| Phase 6 ③ | 무료 운세와 타로 | 있음 |
| Phase 6 ④ | 프로필·보관함·다이어리 | 있음 |
| Phase 6 ⑤ | 특수 기능 | 있음 |
| Phase 6 ⑥ | 영냥이 테마(`night`), 앱인토스(`toss`). 끝나면 `--yn-*`·`--moon-*` 삭제를 따로 묻는다 | 있음 |

화면 하나를 옮길 때마다 커밋하고 390px 에서 전후를 비교한다. 회귀가 나면 그 커밋만 되돌린다.

## 8. 정본 문서 개정안 (승인되면 Phase 1 구현 커밋에 함께 반영)

| 문서 | 지금 | 개정안 |
|---|---|---|
| `docs/context/design-canon.md:49` | 밤 예화는 홈의 `--cd-yehwa-mask-*` 와 "분리 유지 — 섞지 않는다" | 유지. 예화 문양 마스크는 생성물이라 통일 대상에서 뺀다 |
| `docs/context/design-canon.md:86`, `DESIGN.md:431` | "영냥이를 분홍색으로 통일하지 않는다. 네오의 별도 정체성은 보존한다" | 유지하고 한 줄 추가: "토큰 이름은 `--cd-*` 하나로 통일하고 브랜드별 값은 `data-cd-theme` 테마가 정한다" |
| `DESIGN.md` §7 간격 | 6·10·16·24·36 이 공식 | 새 화면은 `--cd-space-*`(4px 격자). `--cd-sp-*` 는 이관 전 화면용으로 남긴다 |
| `DESIGN.md` §7 | z축은 지도 무대 0~5 뿐 | `--cd-layer-*` 7단 추가 |
| `DESIGN.md:334` 등 | `theme-tokens.css` 줄 번호가 낡음 | 현재 줄 번호로 고친다 |

통일하는 것은 이름이고 색이 아니다. 연이는 분홍, 네오는 보라, 영냥이는 밤과 금색 그대로다.

디자인 언어 이름은 "달빛 예화"를 그대로 쓴다(2026-10-25 확정, `DESIGN.md:428`). "월화관"은 범위 밖이다(Q6).

## 9. Gate 1 에서 정할 것

| # | 질문 | 추천안 | 이유 |
|---|---|---|---|
| G1-1 | 토큰 통일 방식 | `--cd-*` 하나 + `data-cd-theme` 테마 넷(1.2절) | 기존 화면이 하나도 바뀌지 않고, 새 접두사가 생기지 않는다 |
| G1-2 | 간격 스케일 | 4px 격자 `--cd-space-*`(1.4절) | 지금 쓰이는 값의 62% 를 덮는다(현 스케일 39%) |
| G1-3 ★ | 서한비·무성의 마스터 색 | 새 색을 만들지 않는다. 두 마스터의 말풍선은 테마의 `--cd-gold` 를 쓴다 | 레포에 두 마스터의 색이 없고, 색을 새로 정하는 것은 세계관 결정이다 |
| G1-4 ★ | 이용권 차감 확인을 별도 시트가 아니라 상품 화면 버튼에서 끝내도 되는지 | 그렇게 한다. 버튼 위에 "이용권으로 열기 · 남은 한도 N" 을 보여 주고 누르면 바로 차감한다 | Q14(확인 1장)를 별도 시트로 하면 재방문이 4탭이 되어 Q13(3탭)과 부딪친다. 금액·한도는 누르기 전에 화면에 보인다 |
| G1-5 ★ | 무료 맛보기를 로그인 전에 보여 줄지 | 로그인 뒤에 보여 준다 | 사주 결과의 로그인 벽이 이미 있고, 비로그인 개방은 별도 RED 로 미뤄 둔 사안이다 |

답이 없으면 G1-1·G1-2 는 추천안으로 진행한다. ★ 셋은 답을 받는다.

## 10. 위험과 되돌리는 방법

| 위험 | 내용 | 되돌리는 방법 |
|---|---|---|
| 테마 블록 추가 | `night`·`toss` 속성을 아무 화면도 쓰지 않으므로 기존 화면 영향은 없다. `app/layout.js` 에 import 한 줄이 늘어난다 | 커밋 revert |
| 이름 충돌 | **[실측]** `--cd-fs-*`·`--cd-fw-*`·`--cd-lh-*`·`--cd-layer-*`·`--cd-master-accent`·`data-cd-master`·`night`/`toss` 테마 값은 사용 0건이다(`git grep`, docs 제외). `--cd-space-*` 는 정의 없이 쓰는 곳이 있다: `--cd-space-md` 16회·`--cd-space-lg` 9회(새 이름과 겹치지 않음), `--cd-space-6` 2회(`styles/saju-tea-entry.css:1` 과 그 미러, 대체값 24px 이 새 값과 같아 화면이 바뀌지 않는다) | 충돌하면 이름을 바꾼다 |
| 체계가 잠시 늘어남 | 이관이 끝날 때까지 `--cd-sp-*` 와 `--cd-space-*`, `--yn-*` 와 `night` 테마가 함께 있다 | Phase 6 을 끝까지 한다. 중간에 멈추면 새 화면만 새 체계다 |
| 표준 동선 | 상품 화면에서 결제를 시작하는 것은 결제 경로 변경이다 | 신규 상담에만 먼저 적용하고, 기존 상담은 하나씩 옮긴다. 상담별 커밋 revert |
| 무료 맛보기 | 계산 결과 일부를 결제 전에 보여 주면 유료 본문과 겹칠 수 있다 | 상품마다 공개할 사실을 Phase 2 에서 고정한다 |
| 컴포넌트 14종 | 기준 구현과 동작이 달라질 수 있다 | Phase 1 에서는 아무 화면도 쓰지 않는다. `/dev/ds` 에서만 확인한다 |

## 11. Phase 1 구현에서 건드릴 파일 (승인 뒤)

- 새로 씀: `styles/ds/tokens.css`, `app/components/ds/**`(14종), `app/dev/ds/page.dev.tsx`, `__tests__/ui/ds-*.test.mjs`
- 한 줄 추가: `app/layout.js`(import)
- 문서: `DESIGN.md`, `docs/context/design-canon.md`(8절 개정안), `docs/handoff/concept-consult-2026-12-23.md`
- 이어서 씀: `docs/plans/concept-consult/02-framework.md`
- 고치지 않음: `styles/theme-tokens.css`, `app/yeongnyangi/night-tokens.css`, `apps/toss/**`, `index.html`, 결제 파일, 기존 화면 전부

## 12. 확인하지 못한 것

- 화면을 띄워 보지 않았다. 이 문서의 수치는 코드와 Phase 0 계수에서 왔다. 테마 값의 대비는 구현 때 픽셀로 잰다.
- 밤 테마의 `--cd-line`(알파 값), 앱인토스 테마의 `surface-2`·`primary-hover` 는 대응하는 기존 값이 없어 가까운 값을 적었다. 구현 때 확정한다.
- React 컴포넌트를 실제 DOM 으로 렌더하는 테스트 환경(jsdom 등)이 있는지 확인하지 못했다.
- 인생의 책 재시도 보류의 환불 기한(`worker/lib/paid-delivery-stuck.js` 의 `retryRefundAt`)은 읽지 않았다.
- `master-completion-2026-12.md` 는 167줄까지만 읽었다.
