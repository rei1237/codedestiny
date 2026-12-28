# 컨셉·디자인 정본

> 컨셉·디자인·UI 작업은 이 파일부터 읽는다(2026-10-01). 세부 [design-and-ui](design-and-ui.md) · 토큰 [DESIGN.md](../../DESIGN.md) · 제품 [PRODUCT.md](../../PRODUCT.md) · 영냥이 화면 [yeongnyangi-night](../design/yeongnyangi-night.md). 우선순위는 코드 실물 > 이 파일 > 나머지 문서. 어긋나면 고치고 [CONTEXT_AUDIT](../CONTEXT_AUDIT.md)에 적는다.

## 1. 정체성

| 층 | 이름 | 실물 |
|---|---|---|
| 회사 | CODE DESTINY | 푸터·법적 표기에만 |
| 브랜드(노출 1순위) | 꿀꿀 운세(2026-10-15 사용자 결정: 공식 표기. 붙여 쓴 "꿀꿀운세"는 별칭, 운영자는 CODE DESTINY. 여러 점술을 아우르는 운세 플랫폼) — "오늘의 마음이 조금 가벼워지는 곳" | 원본 `lib/brand/brand-facts.mjs`(과거명은 `historyKo` 에만). 파생: `lib/seo/siteSeo.ts`, `app/components/SiteFooterHub.jsx`. 상담 앱 입구는 꽃돼지 `/ggulggul/`(정적 셸 `index.html`) |
| 주인공 상담가 | 영냥이 — 흰 장모 치비 마법사 고양이(남색 모자·금빛 초승달), 달빛 점술방 | `/yeongnyangi/`(`app/yeongnyangi/`). 마스터 이미지 `public/assets/yeongnyangi/original/hero-800.webp`, 묘사 정본 `docs/design/yeongnyangi-tarot/art-ledger.jsonl:1`. 캐릭터 원본은 고치지 않는다 |
| 상담가 | 연이(꽃돼지) 🌸 | 상담실 "꽃빛 상담실"(`worker/yeongnyangi/prompts/persona/yeoni.ts:1`), 기능 "운명의 찻집"(`/fortune-tea-house`) |
| 상담가 | 네오 🦁 | 상담실 "별빛 전략실"(`persona/neo.ts:1`, `app/fortune-chat/`), 기능 "팩폭 전략실"(`lib/consultation-sharing.ts:11`) |

- 사용자: 한국어 우선(+en·ja·zh), 모바일, 위로와 방향을 함께 찾는 사람. 약속은 오락이 아니라 근거 있는 조언이다.
- 영냥이 세계에서는 영냥이가 주인공이고 연이는 꿀꿀운세로 잇는 보조 링크다(yeongnyangi-night 7행).
- 상담실 이름과 기능 이름은 둘 다 살아 있다. 한쪽으로 바꾸지 않는다.
- 식별 이모지는 🌸(꽃돼지)·🦁(네오) 둘뿐이다. 네오에 🌙 를 쓰지 않고 새 장식 이모지를 넣지 않는다.

## 2. 목소리

| 화자 | 말투 | 호칭 | 정본 |
|---|---|---|---|
| 영냥이 | 반말(기본). 한국어 주 상담 주문서에서 존댓말(해요체, 호칭 '손님')을 고를 수 있다 — 말투만 바뀌고 성품·규칙은 같다. 직설적이지만 결국 다정(핵심 판단 먼저 → 이해 → 작은 행동, 응원은 한마디에). 분석은 구체적으로, '~냥'은 짧은 한마디에만 | 너·손님(존댓말은 손님) | `persona/yeongnyangi.ts` `persona`·`honorificPersona` |
| 연이 | 부드러운 존댓말·편지체. 답과 근거를 위로보다 먼저 | 당신 | `persona/yeoni.ts:1-6` |
| 네오 | 대본 대사(전략실 dialogues·welcome·서비스 화면 대사) = 친절한 츤데레: 짧고 퉁명한 반말, 결론 먼저, 끝은 챙겨 주는 한 줄. 비하·조롱·공포·확정 예언·과장된 작전·전쟁 비유 금지, 오류·결제·버튼 문구는 해요체. LLM 상담 본문 = 짧고 정돈된 존댓말 유지. 2026-11-18 사용자 결정: "네오는 좀 그런 컨셉인데 그래도 친절한 츤데레로 바꿔주면 좋겠고" | 대사는 너, LLM 본문은 당신 | 대사 `src/features/neo-war-room/data/dialogues.ts`·`welcome.ts`, LLM `persona/neo.ts:1-6` |
| UI 크롬(버튼·안내·결제·법적 문구) | 해요체. 짧고 행동 중심 | — | 이 파일 |

- 말버릇은 제 캐릭터 것만 쓴다 — '~냥'은 영냥이 전용이다. 사용자를 돼지나 상담가 이름으로 부르지 않는다. 아기 말투·과한 애교·이모지 남발 금지.
- 모든 화자 금지: 공포 조장, 재회·합격·금전·건강 같은 확정 예언, 결과 보장, 결제 압박, 의료·법률·투자 결정 대행(`persona/yeoni.ts:5`, `persona/neo.ts:3`, [content-assets](content-assets.md) 콘텐츠 보이스).

## 3. 용어

- 결제 수단은 **꿀단지 이용권**(2026-11-19 상위 이름 통일, 기간 제한 없음·이용 한도 소진 시 종료·자동결제 아님)·**월정석**(이벤트 지급, 구매 불가)·**단건 결제** 셋이다. 코인은 화면에 내지 않는다([payment-gating](payment-gating.md)).
- 🌸 꽃돼지 꿀단지 이용권과 영냥이 전용 이용권(횟수권)은 따로 보유·적용된다. 한 이름으로 섞지 않는다(`app/components/service-packs/service-pack-copy.ts:7`, `:77`).
- 영냥이 상품 등급은 생선이다: 고등어·연어·광어·참치·모둠·오마카세(`worker/yeongnyangi/payments/catalog.ts:7-8`). 표기는 표준어 '모둠'.

## 4. 토큰 지도

| 범위 | 색 토큰 정본 | 비고 |
|---|---|---|
| 영냥이(`app/yeongnyangi/`, `/checkout`) | `app/yeongnyangi/night-tokens.css` `--yn-*` | 밤색·금색은 영냥이 범위의 결정(yeongnyangi-night 11행) |
| 꿀꿀 셸·연이·네오 | `styles/theme-tokens.css` `--cd-*`, Tailwind `cd.*`(`tailwind.config.js:21`) | 연이=핑크 계열, 네오=퍼플 달빛. 가르는 축은 명도가 아니라 색상 계열. 홈 블록 `.cdh` 는 연이 정원 팔레트(`--cdh-*`, DESIGN.md "연이 정원 홈") |
| 반경 6단 | `--cd-r-sm`·`control`·`md`·`card`·`section`·`pill` = 8·12·16·20·26·999px | `theme-tokens.css:176-178`, `:348-350` |
| 간격·타이포·모션·폭·버튼 | DESIGN.md §7 표 | 페이지에 리터럴을 새로 박지 않는다 |

- 새 색은 토큰으로만 쓴다. 새 하드코딩 hex, 레거시 팔레트, `dark:`, `prefers-color-scheme` 은 들이지 않는다(DESIGN.md §9).
- `*.module.css` 안에서 `--cd-*` 를 재선언하지 않는다. 사설 네임스페이스를 쓴다(DESIGN.md §7).
- 영냥이 밤 예화 = `--yn-yehwa-mask-*`(`app/yeongnyangi/yehwa-night.generated.css`, `scripts/design/gen-yehwa-motifs.mjs`의 `renderYnNight()`), 금색(`--yn-gold`) 전용. 홈의 `--cd-yehwa-mask-*`와 분리 유지 — 섞지 않는다.

## 5. 표면 규칙

| 표면 | 스타일 | 고치는 곳 |
|---|---|---|
| 영냥이 | CSS Modules + `_home/*.css`, 키프레임 애니메이션 포함 | `app/yeongnyangi/` |
| 그 밖 App Router | Tailwind. 읽기형·허브·정책 화면은 DESIGN.md §8 표면 3종 중 하나. 예외: 마스터 모션 래퍼(`app/components/master-motion/`)와 ExpertCharacterStage 는 CSS 키프레임(transform·opacity)을 쓴다(2026-11-21) | `app/**` |
| 정적 셸(꽃돼지 `/ggulggul/`, 로케일) | `index.html` 정본 → `npm run sync:public` 으로 미러 생성 | `index.html` |

- 신규 화면은 몰입형이다. 전역 헤더·푸터를 붙이지 않는다([design-and-ui](design-and-ui.md) 20행).
- 루트 `/`는 연이·영냥이 타로 카드 두 장으로 서비스를 선택하는 진입 화면이고, 카드 아래에 프로필 카드·출석 달력·오늘의 퀘스트를 한 장에 모은 `내 캐릭터 출석부`(`app/components/daily-card/DailyCard.tsx`)를 둔다(2026-11-03 사용자 승인, 2026-11-07 숲 입구를 대체). 기존 그림·꽃빛/달빛 색상·직접 링크와 간결한 도움말/정책을 유지하며 제휴 광고·상담 목록·앱 하단 메뉴는 넣지 않는다. 예외: 카드 아래 「지금 많이 찾는 상담 TOP5」 다섯 줄(실제 최근 30일 구매 순위, 표본 부족 자리는 "추천", 2026-11-21 사용자 요청 — [CONTEXT_AUDIT](../CONTEXT_AUDIT.md)). 예외 2(2026-12-10 사용자 승인): 웹 `/` 는 카드 앞에 랜딩(명리학자 기록 → 만든 사람 → 실제 후기 → 연이는 넓게/영냥이는 깊게 → 운세별 리포트 구성·보관함 → 무료 진입, `app/components/HomeLandingSections.tsx`)을 둔다. 앱 분기는 그대로다. 실제 꿀꿀운세 메인 `/ggulggul/`에 고민별 상담, 이용권, 전체 운세/기록, 길잡이와 뮤직비디오를 둔다. 예외 3(2026-12-22 사용자 요청 "진입화면하고 꿀꿀운세하고 너무 겹치는데", 답: 진입=브랜드 관문·밤하늘+금빛 절제): 웹 `/` 는 브랜드 관문이다. 밤하늘 히어로 한 장에 명리학자 기록 한 줄(승인 문구 그대로·근거 링크) → H1 → 두 공간 카드 → 검색 한 칸(`app/components/HomeGateSearch.jsx`, 결과 5개와 공간 배지, "꽃정원에서 모두 보기"는 `/ggulggul/?q=`)을 두고, 실제 후기와 만든 사람은 접지 않고 보인다. 주제 필터·전체 목록·추천 묶음은 `/` 첫 화면에 두지 않고 `/ggulggul/`와 검색 탭 `/#search`에만 둔다. 금빛은 기록 한 줄과 구분선 한 곳까지다. 예외 3 보강(2026-12-24 사용자 요청 "메인 진입화면부터 어느정도 마케팅적으로"): 첫 화면 순서는 기록 한 줄(근거 링크 포함, 얇게) → 연이·영냥이 포스터(`root-duo-dusk`, 글자를 얹지 않음, 오프닝 영상은 모서리 칩 — 2026-12-25 부터 30초 서비스 소개 영상이며 세로 화면은 4:5, 가로 화면은 16:9 판을 누른 뒤에만 받는다) → H1 → 소개 → 주 버튼 하나(무료 `/today/`) → 가격 한 줄(카탈로그 계산값, 검색 칸과 같은 "한 질문 상담 N원부터") → 두 공간 카드 → 고지 → 검색이다. 900px 이상에서는 포스터 왼쪽·글자 오른쪽 두 열을 남색 반투명 판 위에 둔다. 예외 4(2026-12-26 사용자 지시서 "질문 진열대"): 주 버튼 바로 아래, 두 공간 카드 위에 질문 카드 네 장과 모두 보기 링크 하나만 둔다. 전체 질문과 고민 버튼은 `/ggulggul/` 히어로 아래에만 둔다. 카드 원본은 `lib/catalog/question-shelf.mjs`·`render-question-shelf.mjs` 한 벌이고, 판매가 닫힌 질문형 상담은 보이지 않고 기존 상담 네 장이 그 자리를 지킨다(`js/core/question-shelf.mjs`). 주제 필터와 전체 목록을 `/` 에 두지 않는 규칙은 그대로다.
- 모바일 공용 래퍼는 인체공학만 다룬다: 탭 44px, 입력 16px, 가로 넘침 없음, safe-area(19행).
- 대비: 본문 4.5:1, 큰 글씨·UI 3:1, 반투명 표면은 합성색으로 잰다. 고칠 때 색상 계열은 두고 명도·채도만 바꾼다. 배경만 바꾸는 반쪽 오버라이드는 금지(15·30·75행).
- 홈 TOP5 또는 공용 테마 색을 바꾸면 `node scripts/design/verify-popular-top5-contrast.cjs`를 실행한다. main CI의 Chromium 작업에서도 같은 검사를 실행한다. 연이·네오 양쪽에서 기간 문구, 추천 배지, 순위, 화살표, 키보드 포커스를 그라데이션과 누름 상태 위에서 확인한다. 네오의 예화 아이보리는 금색 장식에 쓰고, 글을 읽는 카드 바탕은 테마별 배경·표면 토큰을 쓴다.

## 6. 검증 루프

1. UI 파일을 저장하면 impeccable 감지 훅이 자동으로 돈다(`.claude/settings.json` PostToolUse). 대비는 못 잡는다(design-and-ui 32행).
2. 화면 인상이 바뀌는 변경이면 모델이 critique → 수정 → audit·polish 스킬을 직접 부른다.
3. 실제 화면은 visual-checker 에이전트가 판정한다. 스크린샷을 메인 세션에서 직접 읽지 않는다.
4. 축별 검사: `npm run verify:hero-contrast`, `npm run verify:mobile-detail-nonintrusive`(CI 차단), 터치 영역은 `npm run measure:touch-targets`.

## 7. 충돌 해소 기록 (2026-10-01, 상세는 CONTEXT_AUDIT)

1. `/` 정체 → 꿀꿀 운세 진입(`app/page.js`). CLAUDE.md·BASELINE 정정.
2. 영냥이 누락 → PRODUCT·design-and-ui·content-assets 에 상담가 셋과 이 파일 링크.
3. `dark:` 필수(07-09·08-15) ↔ 금지(DESIGN.md §9, 09-05) → 금지.
4. 애니메이션 "Tailwind 만" → 영냥이 CSS 키프레임 예외. 2026-11-21 마스터 모션 래퍼(`MasterMotion`, 홈 `js/core/yehwa-home.mjs` 의 `mountMasterMotion`)도 예외 — 그 래퍼 안에서만, transform·opacity·reduced-motion 정지·화면 안에서만 재생.
5. 테마 축 → DESIGN.md §9 에 `--yn-*`, "App Router 는 네오 단일"에 영냥이 예외.
6. 반경 "3종" → 6단.
7. "따뜻한 존댓말" 일괄 → 화자별 표. 상담실·기능 이름은 둘 다 살아 있어 개명하지 않음.
8. impeccable "항상 사용" ↔ 수동 전용 → 스킬 4종 name-only.

## 달빛 예화 기본 UI 계약 — 2026-10-25 사용자 확정

- 새 버튼·안내·카드를 만들거나 수정할 때 기존 달빛 예화 컴포넌트와 실제 화면을 먼저 참조한다. 사용자가 매번 요청해야 적용되는 선택 장식이 아니다. 최신 명시적 사용자 지시가 우선한다.
- 꿀꿀 운세는 꽃빛 정원: 크림·로즈·샴페인 골드, 연꽃 속 연이, 가는 이중 테두리와 모서리 꽃가지. 영냥이는 밤의 점술방: 전용 밤색·아이보리·금빛 토큰과 도도한 흰 고양이. 영냥이를 분홍색으로 통일하지 않는다. 네오의 별도 정체성은 보존한다.
- 토큰 이름은 `--cd-*` 하나로 통일하고 브랜드별 값은 `data-cd-theme` 테마(없음=연이, `neo`, `night`=영냥이 밤, `toss`=앱인토스)가 정한다(2026-12-23 사용자 결정, 정본 `styles/ds/tokens.css`). 통일하는 것은 이름이지 색이 아니다. 새 공통 컴포넌트는 `app/components/ds/` 에 두고 `--cd-*` 만 쓴다. 기존 `--yn-*`·`--moon-*` 화면은 이관 전까지 그대로 둔다.
- 큰 제목은 명조(`CodeDestinySerifKR`), 주아체는 로고와 말풍선에만 쓴다. 조작·설명·가격·본문은 Pretendard다(2026-12-27 사용자 결정, 2026-11-09 "제목은 주아체"를 대체). 화면은 단계별로 옮긴다: 단계형 입력 제목(2026-12-24)과 무료 사주 `/saju/free/`의 시작·결과(2026-12-27)는 옮겼고, 나머지 화면은 아직 `styles/brand-typography.css`의 주아체다. 새 화면이나 고치는 화면부터 명조로 바꾼다([CONTEXT_AUDIT](../CONTEXT_AUDIT.md) 2026-12-27). 긴 결과는 모바일 17px·데스크톱 18px, 행간 1.8, 최대 38rem이다. 한자 폴백·전용 포스터 서체와 서비스별 팔레트는 보존한다. 주 행동은 48px 이상, 얇은 장식 테두리·역할에 맞는 문양·분명한 포커스·빠른 눌림 반응을 함께 설계한다. 장식은 얼굴·본문·터치를 가리지 않는다.
- 긴 보조 안내는 하나의 달빛 메모(옅은 종이 표면, 이중 테두리, 여백의 꽃 장식, 연꽃 인장)에 소제목별로 정리한다. 영냥이에서는 같은 구조를 밤빛 토큰으로 표현한다. 사실·가격·정책의 의미는 바꾸지 않는다.
- 꽃 아이콘만 덧붙인 일반 버튼, 장문을 그대로 쌓은 안내, 모든 행동을 똑같이 강하게 칠한 UI는 완성으로 인정하지 않는다. 반복 반짝임·자동 튜토리얼·등장 대기로 핵심 조작을 늦추지 않는다.
- 공개 진입 `/`의 첫 화면은 60행 예외 3의 브랜드 관문이다(2026-12-22). 그 아래 본문은 두 실제 그림 카드 → 내 캐릭터 출석부 → 짧은 서비스별 안내·기록 링크 → 필수 푸터다. 상담 탐색·이용권·기존 길잡이·뮤직비디오는 `/ggulggul/`에서 제공한다. 2026-11-03 사용자 승인에 따라 이전의 루트 탐색 펼침 구성을 대체했고, 2026-11-07 사용자 요청으로 숲 입구(2026-11-05)를 걷어 내고 팝업 없는 한 장의 출석부 카드로 통합했다. 카드 색은 `daily-card.module.css`의 `--dc-*` 토큰만 쓰고(달빛 예화 연이 Dark 딥 플럼 표면, 위 초승달·꽃가지 띠와 아래 맺음 가지는 ServiceIntroSection 생성 마스크 재사용, 달력은 불투명 아이보리 종이), 비회원에게는 도장 버튼 자리에 가입 혜택 한 장(공개 카탈로그의 지급 규칙으로만 계산)을, 모두에게는 접지 않은 꿀방울 사용처를 보인다. 꿀방울·경험치 값은 서버(`/api/honey/attendance`, `worker/routes/rpg.js`)가 정하며 카드는 표시만 한다. 숲 배경·등불·지도·단계 팝업은 다시 넣지 않는다.
- 언어 경계: 공개 `/`의 한국어 그림 입구는 저장된 상담 언어나 앱 언어가 달라져도 유지한다. `lang="ko" data-cd-no-trans`로 본문 언어를 표시하고 부분 자동 번역을 방지한다. 상담 앱의 `cd_lang`과 별도 언어 경로는 그대로 유지한다. 회귀 검사는 로컬 mock 서버에서 `HOME_ENTRY_TEST_URL`을 지정해 `node scripts/design/verify-home-entry-locale.cjs`로 실행한다.
- 코드 참조: app/home-main.module.css(두 카드·행동), styles/consultation-method-guide.css(그림 안내·메모), lib/brand/consultation-methods.mjs(entry/full 내용). 실제 360·390·430px와 데스크톱 기본/펼침 화면을 대조하고 브랜드 구분·대비·터치·줄바꿈을 함께 확인한다.
- 운세를 모아 보는 화면은 `/ggulggul/services/`(둘러보기) 하나다(2026-12-29). 바탕은 밝은 종이색, 카드는 정사각 그림 아래에 질문 한 줄·이름·가격만 둔다. 홈·메뉴·검색 버튼은 모두 여기로 잇고, 홈 안에 전체 목록이나 검색 창을 다시 만들지 않는다. 옛 주소(`#services/…`, `#homeFinder`, `?action=cdOpenAllFortunes`, `/#search` 등)는 이 화면으로 옮긴다.
- 둘러보기와 홈 컬렉션의 방식 분류는 기본 기능과 해당 체계의 전문가·심층 상담을 함께 포함한다. 레지스트리뿐 아니라 접힌 컬렉션의 `data-cd-methods`·`data-cd-purposes`도 유지한다. 제목·캐릭터·예화만으로 계산 체계나 사람의 검수를 추정하지 않는다. 중단된 서비스와 같은 기능의 별칭은 새 상품처럼 재노출하지 않는다.
- 카탈로그 그림은 `lib/marketing/service-introduction-art.json`과 실제 원본 타일의 지정 예화를 사용한다. 대표 이미지 3:2, 최소 14px 설명, 기존 명조 제목과 48px 연꽃 행동 표시를 유지하며 별도 중첩 버튼을 만들지 않는다. 전수 분류·전문가 연결·모바일 분리 카드 회귀는 `node --test __tests__/ui/home-catalogue-coverage.test.js`로 확인한다.
