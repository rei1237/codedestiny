---
status: done
updated: 2026-12-28
next: "없음 — 남은 것은 네오 결정·승인 대기 항목(과금 LLM 표본, 새 그림 생성, 스토어 제출)뿐이다."
---

# 꿀꿀 운세 마스터 계획 · 0~3단계와 후속 인계

**현재 담당** · 2026-12-23 사용자 최종 지시에 따라 Codex는 3단계까지 담당한다. Claude가 엔딩 개편과 4~7단계 전체를 맡는다. [3단계 결과와 인계](#3단계-검색과-탐색-그림)를 먼저 읽는다. 아래의 승인 질문과 당시 측정은 이전 단계의 기록이다.

**0단계 첫 관찰** · 390px 화면에서 ‘운세 보기’를 찾았다. 실제 화면에는 먼저 공개 기록, 고지, 서비스 설명과 인사 버튼이 나온다. 운세로 들어가는 두 버튼은 스크롤 아래에 있었다. 지금 여기에 14초를 의무로 추가하면 질문까지 더 멀어진다. 먼저 시작 동선을 보이고, 원할 때만 연이와 영냥이의 이야기를 열도록 제안한다.

- **최근 진행** · 2026-12-23 “추천안대로 1단계 진행해줘”에 따라 [1단계 문구 조사](../copy-audit/2026-12-23/README.md)를 마쳤다. 이후 웹 중간안과 2단계 선택 재생을 채택했다. 아래 실측과 기능표는 0단계 시점의 기록이다.
- **우선순위**는 첫 화면의 행동과 고지 순서, 재회 검색의 일관성, 실제 상담 내용과 카드 약속의 대응이다. 연출은 이 세 가지를 가리지 않아야 한다.
- **실측 범위**는 2026-12-23의 소스 `72f81719aa`와 공개 웹 화면이다. `d585e5d89e` 이후 바뀐 것은 탐색 인계 문서 한 건뿐이다. 설치본·로그인 이후 화면·결제·상담 생성·운영 저장소는 확인하지 않았다. 성능은 실험실 수치다.
- **첨부 자료**는 [원 지시서](../prompts/2026-12-22-master-completion.md)와 [MV 기반 14초 콘티](../prompts/2026-12-22-moonrise-cutscene.md)다. 작업 PC의 `꿀꿀운세/마스터-진단-20261223/`에는 파일별 이미지 원장, 재현 스크립트, 성능 15회 기록과 화면 캡처가 있다. 대용량 원장과 외부 화면은 저장소에 올리지 않는다.

## 승인 상태와 통합 범위

2026-12-23 요청 원문

> 마스터 지시서 계획(`C:\Users\user\.claude\plans\pasted-content-id-ea72-prancy-summit-of-3a6d9434-435f-4d49-9216-f5827541d586.md`)의 0단계를 시작해. 먼저 Q1~Q4를 물어봐.

2026-12-23 답변 원문

> Q1은 통합해주면 좋겠고 Q2는 파일 경로가 없어 달빛 운명 여행 뮤직비디오 참조해서 만들어주면 좋겠고 나머지는 추천안으로 진행해줘 캐릭터 시트도

> 2026-12-23 사용자 답("나머지도 모두 승인할테니까 진행시켜줘")에 따라 B·C 중 포스터·모션·후기·혜택·상세·네오 웹툰·고유 주소와 말투(M)는 [discovery-ux-2026-12](discovery-ux-2026-12.md)에서 진행한다.

1. **Q1 통합.** 완료한 탐색·검색·카테고리 펼침·상점·후기 접수 알림·하단 추천은 유지한다. 남은 포스터 #4와 추가 포스터는 B, 모션·후기 포스터와 혜택 안내·상세·네오 웹툰 파일럿·고유 주소는 C에 넣는다. 기존 모션 자산은 B에서 대조한다. 네오 시안은 390px 승인 뒤 확장한다. 안드로이드와 토스 검수는 통합 검증에 잇는다. 이전 세션의 배포·제출 승인을 승계하지 않는다. `docs/handoff/discovery-ux-2026-12.md:13-16,28-34,55-65,84`
2. **Q2 제작안.** 공식 MV와 같은 주소를 기록한 장면 스틸 10장, 한국어 자막, 음원 원본을 사용했다. 12월 22일의 마스터 지시서는 원문 그대로 보관했다. 별도 컷씬 지시서는 12월 23일 새로 작성한 제안이다. `lib/marketing/moonlight-video.mjs:3-6`, `docs/prompts/2026-12-22-master-completion.md:87-95`
3. **Q3 Git 복구.** 폐기 폴더는 두지 않는다. 소스·테스트·검증기와 미러를 확인하고 대체 경로와 삭제 승인을 확인한 다음 별도 커밋으로 분리한다. 이번 삭제 0건. `CLAUDE.md:17-25,33-35`
4. **Q4 추천 기준 위임.** 저장소 정본과 원본 그림을 대조해 4-3에 적용했다. 설정 자체가 다른 곳은 현재 외형을 유지하고 차이를 기록했다. `docs/context/content-assets.md:5-21`

## 4-1. 홈 진입과 성능

### 같은 링크로 들어와도 시작 화면이 달라지는 경우

| 위치 | 관찰한 동작 | 유지할 조건과 근거 |
|---|---|---|
| 웹 `/` | 서버가 제목·공개 기록과 고지·두 카드·고민 검색·후기를 먼저 내린다. 웹은 관문, 앱은 탐색 목록도 직접 표시한다. | `docs/CURRENT_DEV_BASELINE.md:136-143`, `app/page.js:97-122,181-186`, `app/components/ExploreHome.jsx:137-163`, `app/components/HomeLandingSections.tsx:127-149`. 제목·검색 본문을 숨기지 않는다. |
| 기존 주소와 복귀 | 기능 쿼리나 인식되지 않은 해시는 정적 셸로, 단독 질문은 영냥이로 넘긴다. 문서 내 앵커와 유입 표식은 구분한다. | `app/components/LegacyHomeEntry.tsx:6-19`, `lib/navigation/legacy-home-target.mjs:1-7`. 주문 복귀·결과·질문·기능 직행에 연출을 끼우지 않는다. |
| 정적 셸 `/ggulggul/` | `index.html`의 부트 베일은 일반 홈에 항상 뜨지 않는다. 610행은 `!cdEntryHome`일 때만 들어가므로 내부의 `if(cdEntryHome)`는 이 분기에서 실행되지 않는다. `#homeStoryTitle`·`#homeFinder`, 뒤로 복귀, 건너뛰기, 동작 줄이기도 제외한다. | `index.html:592-610,636-643,5191-5209`. 터치·인증 단서와 세션 표시 이력을 확인한다. 닫기·Escape·선택 저장·복귀를 유지한다. 공개 미러를 직접 편집하지 않는다. |
| 베일 종료와 기능 모달 | DOM·인증·프로필 신호를 확인한다. 인증 단서가 없으면 두 신호를 즉시 채운다. 딥링크 커버 해제 또는 제한 시간 뒤 종료하고 초점을 복구한다. 딥링크 5초, 그 외 8초가 상한이다. | `index.html:8056-8121`, `js/core/index-inline-runtime.js:3539-3548`. 14초를 기존 제한 시간 안에 강제로 배치할 수 없다. |
| 웹 레이어 | 결제 처리와 잠금 해제가 세션·내비게이션을 감싸고, 토스트·본문 뒤에 조건부 선물 안내가 있다. 직접 결제창과 대기 표시가 겹치지 않도록 검사한다. 선물 안내는 우측 하단 aside다. | `app/layout.js:283-299`, `app/components/PaymentProcessingContext.tsx:562-587`, `app/components/activation/ActivationEntry.tsx:14-35`, `app/components/activation/activation.module.css:39`. 렌더 순서만으로 실제 노출 순위를 확정할 수 없다. 로그인·결제·복원·활성 대화상자를 먼저 처리한다. |
| 번역 | 홈은 `homeDrawText`와 공개 기록 상수, 검색은 한국어 색인과 직접 쓴 문자열, 통합 셸은 `data-cd-trans` 등을 병용한다. `useTPick`은 지정한 원문 언어에서 사전을 생략하고 번역이 비면 현재 문구를 쓴다. | `lib/marketing/home-draw-copy.mjs:12-21`, `app/components/HomeGateSearch.jsx:4-14,40-60`, `index.html:5191,9430`, `lib/i18n/useT.ts:75-97,119-133`. 한국어 사전 한 곳만 일괄 교체하지 않는다. `home.explore.*`의 기존 편집 권한 보존. |
| 안드로이드 | 모바일 빌드가 런타임을 지정해 웹 자원을 만들고 전용 변환을 거쳐 Capacitor가 `dist`를 동기화한다. 일부 이미지는 원격 목록으로 나간다. | `package.json:518-528`, `apps/mobile/capacitor.config.ts:14-15`, `scripts/build-mobile-app.mjs:3-4,834-852`. 모바일 홈 분기 및 오프라인 대체 이미지 별도 확인. |
| 앱인토스 | 별도 App과 Vite 번들이 일부 공용 카탈로그·원본 이미지를 가져온다. 치환 규칙과 로컬 전용 그림도 있다. | `apps/toss/package.json:10`, `apps/toss/src/App.tsx:7,93,169-172`, `apps/toss/src/Brand.tsx:30`, `apps/toss/service/vite-service.mjs:27-31,79-85`. 웹 홈을 고쳐도 토스 첫 화면이 같아진다고 볼 수 없다. |

### 성능 실험

모바일 Lighthouse 13.1.0의 시뮬레이션 중앙값이다. 첫 화면의 가장 큰 요소가 나타나는 시간은 LCP, 입력을 막는 긴 작업의 누적 시간은 TBT다. CLS는 화면 밀림 지표다. 시간은 밀리초 단위이며 점수는 100점 만점이다.

| 조건 | 점수 | 첫 표시 | LCP | TBT | CLS | 요소·근거 |
|---|---:|---:|---:|---:|---:|---|
| 로컬 원본 셸 5회 | 57 | 7,511 | 10,524 | 110 | 0 | 5회 모두 `#langLabel`. `npm run perf:home -- --runs=5 --preset=mobile --label=mc-local`. `scripts/measure-home-lighthouse.mjs:27-30,751-765` |
| 공개 웹 첫 방문 5회 | 62 | 3,464 | 8,826 | 258 | 0 | 5회 모두 `#home-cards` 안 정원. `성능/모바일-15회.tsv:7-11`, `app/components/HomeLandingSections.tsx:127-128` |
| 같은 프로필 재방문 5회 | 97 | 1,148 | 1,170 | 177 | 0 | 같은 요소 5회. `성능/모바일-15회.tsv:12-16`, `app/components/home-landing.module.css:162` |

- **비교 범위.** 빌드가 없는 새 워크트리에서 원본 명령은 루트 정적 셸을 제공했다. HTTP 400 이상 요청이 회당 중앙값 105개였다. 이 수치는 실제 웹 홈의 기준으로 쓰지 않는다. 이전 탐색 기록 77점·LCP 6,686ms도 조건을 맞추기 전까지 증감 판정에서 제외한다. `docs/handoff/discovery-ux-2026-12.md:56`
- **재현.** 기본 도구는 매번 새 프로필을 만들고 로컬 서버는 캐시 저장을 막는다. 도구의 임시 사본에서 `--url=https://code-destiny.com/ --runs=5 --preset=mobile`로 한 프로필마다 두 번 연속 측정했다. 두 번째에만 `disableStorageReset: true`를 주었다. `scripts/measure-home-lighthouse.mjs:113-136,751-772`, `성능/재현방법.txt`. 공개 페이지 네트워크와 캐시 변동을 포함한다. 실제 이용자 통계는 아니다.
- **해석.** 첫 방문 LCP 범위는 8,397~10,567ms, 재방문은 1,126~1,286ms다. 스로틀 시뮬레이션 전 관측 중앙값은 각각 1,760ms와 932ms다. `moon-garden-mobile-v1.avif`의 전송 중앙값은 57,333바이트와 0바이트다. 전송량 차이만으로 원인을 단정하지 않는다.
- **이전과 달라진 점.** 과거 제목과 스타일 계산이 중심이었다(`docs/handoff/mobile-home-perf.md:17-20`, `docs/handoff/home-lcp-inp-2026-08-28.md:111`). 이번 공개 첫 방문은 스크립트 실행 1,294ms, 스타일·배치 1,022ms다. 재방문은 909ms와 966ms다. 첫 방문에는 정원 이미지 요청 시점과 스크립트 작업을 함께 추적한다. 부팅 중 컷씬 전용 노드와 선요청을 추가하지 않는 것이 우선이다.

### 실제 화면에서 확인한 이용 동선

- 360×840에서는 가로 문서 폭도 360이었다. 390×844에서는 두 캐릭터의 인사 버튼이 먼저 보이고 실제 운세 시작 버튼은 첫 화면 아래에 있었다. 데스크톱은 960 폭으로 지정했지만 브라우저가 보고한 CSS 폭은 1,066이었다. 정확한 960px 합격 판정은 보류한다. `화면/ours-360.png`, `화면/ours-loaded-390.png`, `화면/ours-960.png`
- ‘재회’를 직접 입력하면 재회운 타로, 연애운, 반복되는 연애 패턴 풀이 3건이 나왔다. 추천어를 누른 관찰에서는 입력창에 초점은 갔지만 2.5초 안에 같은 결과가 나타나지 않았다. 추천어 높이는 40px로 지시서의 44px에 못 미쳤다. 터치와 키보드를 분리해 재현할 필요가 있다. `app/components/HomeGateSearch.jsx:39-60`, `app/components/home-gate.module.css:49-59`, `화면/ours-typed-390.png`, `화면/ours-chip-settled.png`
- 브라우저 언어 `ko-KR`, 문서 언어 `zh-TW`인 상태에서 홈의 한국어 검색어를 셸로 넘기면 결과 3건과 번체 UI가 함께 보였다. 설정을 초기화하지 않았다. 기본 언어가 틀렸다고 단정하지 않고 원문·저장 언어·사용자 선택 조합을 1단계에 넣는다. `화면/ours-finder-390.png`, `lib/i18n/useT.ts:75-97`
- 기존 화면과 공개 동선만 검수했다. 이번 단계에 전후 비교할 구현은 없다. 키보드만으로 완주, 낭독기, 텍스트 대비 전수, 설치본과 실제 주문 복귀는 미검증이다.

## 4-2. 기능별 진입·결과·가격·문구

**탐색에는 69장이 보인다.** 서비스 64개 중 `today-hub` 1개를 `daily-fortune`으로 묶고 옛 진입 9개를 대표 상품으로 연결했다. 여기에 통합 상담 상품 12개와 도구 3개가 들어간다. 이 중 18장은 정적 셸의 액션으로 연결된다. 카탈로그 데이터는 `js/core/service-registry.js`와 일치하는 `lib/marketing/yehwa-home.generated.json`을 쓴다. 인계서에서 예정한 `lib/catalog/service-index.generated.json`은 기준 커밋에 없다. 근거는 `lib/flow-v2/flags.mjs:4`, `lib/marketing/explore-catalog.mjs:111`, `lib/catalog/service-discovery.mjs:98`, `__tests__/ui/explore-catalog.test.mjs:15`이다.

**무료 필터와 비회원 이용은 별개다.** 2026-12-23 한국 시각으로 무료 필터는 26장이다. 이 중 20장은 행사 대상이고 6장은 행사 종료 시점에도 무료로 표시된다. 별도로 11장이 ‘무료 시작 · 심화 별도’다. 2027-01-01 00시 한국 시각을 대입하면 행사 20장 중 10장은 5,000원, 8장은 3,000원, 2장은 라이트 사주 묶음으로 표시된다. 이는 그 시각을 코드에 넣은 모의 결과다. 84개 정책 키를 같은 경계에서 분류하면 상시 무료 10개, 개별 판매 61개, 묶음 10개, 기존 권리 확인 3개다. 과거 문서의 62개 표기는 최신 정책과 다르다. `lib/payment/free-fortune-policy.mjs:2`, `lib/marketing/fortune-return-offer.mjs:6`, `lib/marketing/explore-catalog.mjs:66`, `PAYMENT_POLICY.md:9`, `docs/context/payment-gating.md:17`을 대조했다.

- 아래 표는 **197행**이다. 탐색 69장, 통합 상담에서 홈 비노출인 20개, 탐색 원본 밖의 검증 상세 15개와 참조 2개, 무료 목록 중 별도 입력·결과 13개, 추가 상품·경로 25개, 남은 행사 하위 키 45개, 보관함의 추가 식별자 8개 순이다. 옛 주소·상담 깊이·같은 상품의 다른 진입을 보존한 행이 있어 판매 상품 수로 합산할 수 없다. `today-hub`의 별도 설명은 `/features/today-hub/`에 있으며 대표 진입은 `/today/`다. 공식 목록에 없는 임의의 숨은 기능까지 망라했는지는 미확인이다.
- 가격은 웹 표기 기준이며 `행사 →`는 현재 행사 무료와 종료 후의 예상 표시를 구분한다. `기구매`는 기존 권리를 확인하는 경로다. `묶음`은 라이트 사주 풀이 또는 기존 개별 권리로 열리는 경우다. 실승인 가격·이용권·월정석·단건 결제 가능 여부는 서버와 플랫폼 판정을 따른다. `worker/lib/paid-feature-registry.js:262`, `PAYMENT_POLICY.md:11`, `lib/catalog/product-catalog.mjs:2`.
- 입력 열은 진입 주소 또는 하위 기능의 상위 메뉴다. 통합 상담 12개는 상세에서 입력을 시작하고 기존 상품 화면에 전달한다. 기본 궁합·네오는 연결된 화면에서 작성하고, 영냥이 사주는 저장 프로필을 쓴다. `셸`은 `/ggulggul/` 안의 화면, `…`는 주문·결과별 실제 식별자 자리다. `보관함`은 `/records/view/` 계열의 다시 보기다. 최초 완료 화면과 다를 수 있다. `lib/catalog/checkout-adapters.mjs:34`, `app/consultations/[slug]/_flow-v2/FlowV2ProductScreen.tsx:139`, `lib/records/service-registry.js:48`, `js/destiny-profile.js:11558`.
- 상세는 `/consultations/<상품>/`, `/features/<기능>/`의 검증된 정적 소개와 확인한 개별 안내를 기준으로 대표 주소만 적었다. 웹툰은 해당 상품·원 서비스에 연결된 에피소드 기준이다. 통합 상품 상세 자체에 바로 웹툰이 보인다는 뜻은 아니다. `공통 cat`은 영냥이 공통 소개다. `—`는 이들 목록에 별도 연결이 없음을 뜻한다. `app/features/[slug]/page.tsx:13`, `app/consultations/[slug]/page.tsx:99`·`:138`, `lib/brand/master-episodes.mjs:70`, `app/components/BasicFortuneStory.jsx:23`, `lib/brand/service-guide-webtoon.mjs:7`, `lib/brand/reading-comics.mjs:5`.
- 마스터는 카탈로그와 소개 화자를 나눠 표시했다. 엔진은 카드 설명·해설에서 확인한 해석 체계이며 `서양`은 서양 점성술, `6체계`는 사주·자미두수·숙요·베다점·서양 점성술·타로다. `methods: ai` 같은 검색 분류만으로 실제 모델 호출을 판단하지 않았다. 통합 궁합, 영냥이·찻집의 세부 등급은 별도 결제 대상이다. `app/consultations/story-masters.ts:5`·`:26`, `app/human-design/HumanDesignClient.tsx:537`, `app/tarot/numerology/NumerologyTarotClient.tsx:1689`.
- 이미지는 `public` 기준 경로다. 탐색 69장 중 21장은 `app/components/explore-images.json`에 따라 대체되는 실제 우선 표시 파일이다. `공통` 표기는 상위 화면·관련 서비스에서 사용한 이미지다. i18n 열은 제목 또는 무료 목록 설명의 확인된 키 예다. `직접값`은 탐색에서 이름과 설명을 바로 읽는다. `copyKey`는 별도 다국어 소개 레지스트리의 키다. 상세의 `service.<slug>.title`과 `home.explore.*`는 CMS 편집 식별자다. `app/components/FortuneCard.jsx:9`, `app/components/ExploreArtwork.jsx:9`, `app/_lib/serviceFeatureRegistry.ts:4108`, `app/features/[slug]/page.tsx:46`, `app/components/ExploreHome.jsx:53`.

| 기능 이름 | 담당 마스터 | 쓰는 엔진 | 무료/유료와 가격 | 입력 화면 경로 | 결과 화면 경로 | 상세페이지 | 웹툰 유무 | 대표 이미지 파일 | 문구 i18n 키 |
|---|---|---|---|---|---|---|---|---|---|
| 2027 신년운세 `lib/catalog/product-catalog.mjs:40` `lib/records/service-registry.js:11` | 네오 | 사주 | 30,000원 | `/new-year-ai-consultation/` | `/new-year-ai-consultation/?sid=…` | `/consultations/new-year-2027/` | 있음 `new-year` | `/images/home/explore-v1/new-year-ai-320.webp` | `catalog.items.new-year-2027.title` |
| 내 사주 풀이 `lib/catalog/product-catalog.mjs:42` `lib/records/service-registry.js:31` | 영냥이 | 사주 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=legacy&domain=saju&fish=mackerel` | `/yeongnyangi/result/?id=…` | `/consultations/saju-reading/` | 공통 cat | `/images/home/explore-v1/saju-reading-scene.webp` | `catalog.items.saju-reading.title` |
| 고민 하나 사주로 물어보기 `lib/catalog/product-catalog.mjs:45` `lib/records/service-registry.js:31` | 영냥이 | 사주 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=question&domain=saju&fish=mackerel` | `/yeongnyangi/result/?id=…` | `/consultations/saju-question/` | 공통 cat | `/images/home/explore-v1/saju-question-scene.webp` | `catalog.items.saju-question.title` |
| 내 고민 타로 3장 (입문) `lib/catalog/product-catalog.mjs:48` `lib/records/service-registry.js:7` | 연이 | 타로 3·5장 | 5,000원 / 7,000원 | `/fortune-tea-house/` | `/fortune-tea-house/?resultId=…` | `/consultations/tarot-three/` | 있음 `tea` | `/images/service-introductions/fortune-tea-house-320.webp` | `catalog.items.tarot-three.title` |
| 연애운: 지금 관계와 다가올 인연 `lib/catalog/product-catalog.mjs:52` `lib/records/service-registry.js:15` | 연이·서한비 | 사주 | 30,000원 | `/love-secret-ai/` | `/love-secret-ai/result/?sessionId=…` | `/consultations/love-now/` | 있음 `love-secret` | `/images/home/explore-v1/love-secret-ai-320.webp` | `catalog.items.love-now.title` |
| 반복되는 연애 패턴 풀이 `lib/catalog/product-catalog.mjs:54` `lib/records/service-registry.js:10` | 마스터 / 소개 서한비 | 사주·자미두수 | 30,000원 | `/master-love-codex/` | `/master-love-codex/result/?sessionId=…` | `/consultations/love-pattern/` | 있음 `codex` | `/images/home/explore-v1/master-love-codex-320.webp` | `catalog.items.love-pattern.title` |
| 두 사람 궁합 `lib/catalog/product-catalog.mjs:56` `lib/seo-landing-pages.js:298` | 연이 | 사주 | 3,000원 / 10,000원 | `/saju/compatibility/` | 셸 compatCard / 고급 별도 | `/consultations/compatibility/` | — | `/images/home/explore-v1/nakshatra-compat-320.webp` | `catalog.items.compatibility.title` |
| 인생 황금기 지도 `lib/catalog/product-catalog.mjs:60` `lib/records/service-registry.js:16` | 윤달 | 사주 | 30,000원 | `/life-book-ai/` | `/life-book-ai/result/?attemptId=…` | `/consultations/life-golden-map/` | 있음 `life-book` | `/images/home/explore-v1/life-book-ai-320.webp` | `catalog.items.life-golden-map.title` |
| 올해 조심할 때 `lib/catalog/product-catalog.mjs:62` `app/heukwol/HeukwolClient.tsx:317` | 표지 흑월·해석 연이와 네오 | 사주·자미두수 | 50,000원 | `/heukwol/` | 같은 화면 | `/consultations/year-caution/` | 있음 `heukwol` | `/images/home/explore-v1/heukwol-320.webp` | `catalog.items.year-caution.title` |
| 6가지 점술 종합 풀이 `lib/catalog/product-catalog.mjs:64` `lib/records/service-registry.js:9` | 다섯 마스터 | 6체계 | 50,000원 | `/fusion-fortune/` | `/fusion-fortune/?cid=…` | `/consultations/six-arts-fusion/` | 있음 `fusion` | `/images/home/explore-v1/fusion-fortune-masters-v3-320.webp` | `catalog.items.six-arts-fusion.title` |
| 지금 해야 할 일, 직설 전략 `lib/catalog/product-catalog.mjs:66` `lib/records/service-registry.js:8` | 네오 | 사주·자미두수·베다·서양 중 선택 | 30,000원 | `/neo-operation-room/` | `/neo-operation-room/result/?attemptId=…` | `/consultations/neo-direct-strategy/` | 있음 `neo` | `/images/home/explore-v1/neo-operation-room-320.webp` | `catalog.items.neo-direct-strategy.title` |
| 아이 이름 짓기 `lib/catalog/product-catalog.mjs:69` `lib/records/service-registry.js:44` | 미지정 | 사주·성명학 | 30,000원 | `/naming-ai/` | `/naming-ai/result/` | `/consultations/baby-naming/` | 있음 `legacy-naming` | `/images/service-introductions/naming-ai-320.webp` | `catalog.items.baby-naming.title` |
| 대화형 운명 상담 `js/core/service-registry.js:124` `lib/records/service-registry.js:28` | 연이·네오 | 6체계 중 선택 | 5,000원 | `/fortune-chat/` | `/fortune-chat/?consultation=…` | `/features/fortune-chat/` | — | `/images/home/explore-v1/fortune-chat-320.webp` | 직접값 |
| 우리는 무슨 사이? `js/core/service-registry.js:139` `js/tarot-love-experience.js:1974` | 미확인 | 타로 6장 | 5,000원 | `/ggulggul/?action=openTarotLoveModal` | 셸 | `/features/tarot-love-relationship/` | — | `/images/home/explore-v1/tarot-love-relationship-320.webp` | 직접값 |
| 재회운 타로 `js/core/service-registry.js:153` `js/tarot-reunion-experience.js:1961` | 미확인 | 타로 5장 | 행사 → 5,000원 | `/ggulggul/?action=openTarotReunionModal` | 셸 | `/features/tarot-reunion/` | — | `/images/service-introductions/tarot-reunion-320.webp` | 직접값 |
| 말과 행동 사이 타로 `js/core/service-registry.js:167` `app/components/MindScanTarot.tsx:1868` | 미확인 | 타로 5장 | 5,000원 | `/tarot/mindscan/` | 같은 화면 | `/features/tarot-mindscan/` | — | `/images/home/explore-v1/tarot-mindscan-320.webp` | 직접값 |
| 동서 통합 궁합 `js/core/service-registry.js:181` `app/nakshatra/compat/NakshatraCompatClient.tsx:182` | 미확인 | 베다·숙요 | 행사 → 5,000원 | `/nakshatra/compat/` | 같은 화면 | `/features/nakshatra-compat/` | — | `/images/home/explore-v1/nakshatra-compat-scene.webp` | 직접값 |
| 운명의 나침반 `js/core/service-registry.js:213` `lib/records/service-registry.js:22` | 미확인 | 사주 등 | 행사 → 5,000원 / 별도 심층 5,000원 | `/destiny-compass/` | `/destiny-compass/?reportId=…` | `/features/destiny-compass/` | — | `/images/service-introductions/destiny-compass-320.webp` | 직접값 |
| 시빌라 연간 대비 리포트 `js/core/service-registry.js:227` `app/components/FeatureLandingPage.tsx:282` | 미확인 | 사주 | 20,000원 | `/index.html?action=openSibylModal` | 셸 openSibylModal·보관함 | `/features/saju-sibyl/` | — | `/images/home/explore-v1/saju-sibyl-320.webp` | 직접값 |
| 이직 운명의 카드 `js/core/service-registry.js:259` `tarot-ijik.html:2016` | 미확인 | 타로 7장 | 행사 → 5,000원 | `/tarot-ijik.html` | 같은 화면 | `/features/tarot-ijik/` | — | `/images/home/explore-v1/tarot-ijik-320.webp` | 직접값 |
| 네오와 서한비의 붉은 실 `js/core/service-registry.js:292` `app/karma-destiny-ai/page.tsx:16` | 네오·서한비 | 사주·자미두수·서양·베다·숙요 | 30,000원 | `/karma-destiny-ai/` | `/karma-destiny-ai/result/?sessionId=…` | `/features/karma-destiny-ai/` | 있음 `karma` | `/images/service-introductions/karma-destiny-ai-320.webp` | 직접값 |
| 사주 가디언 소환진 `js/core/service-registry.js:306` `app/saju-guardian/page.tsx:8` | 미확인 | 사주 | 3,000원 | `/ggulggul/?action=openSajuGuardianPage` | `/saju-guardian/` | `/features/saju-guardian/` | — | `/images/service-introductions/saju-guardian-320.webp` | 직접값 |
| 십이지신 천운 타로 `js/core/service-registry.js:354` `js/tarot-year-fortune-experience.js:1837` | 미확인 | 타로 12장 | 행사 → 5,000원 | `/ggulggul/?action=openTarotYearFortuneModal` | 셸 | `/features/tarot-year-fortune/` | — | `/images/service-introductions/tarot-year-fortune-320.webp` | 직접값 |
| 천체의 선율 `js/core/service-registry.js:368` | 미확인 | 타로·행성 배치 | 5,000원 | `/celestial-harmony.html` | 같은 화면 | `/features/tarot-celestial-harmony/` | — | `/images/service-introductions/tarot-celestial-harmony-320.webp` | 직접값 |
| 택일 무후르타 `js/core/service-registry.js:382` `app/nakshatra/muhurta/MuhurtaClient.tsx:138` | 미확인 | 베다·숙요 | 행사 → 5,000원 | `/nakshatra/muhurta/` | 같은 화면 | `/features/nakshatra-muhurta/` | — | `/images/service-introductions/nakshatra-muhurta-320.webp` | 직접값 |
| 사주 `js/core/service-registry.js:398` `app/saju/free/FreeSajuGuided.tsx:31` | 소개 연이·영냥이 | 사주 | 무료 시작 · 심화 별도 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 또는 /saju/free/ | `/features/saju/` | 있음 `basic-saju` | `/images/home/explore-v1/saju-320.webp` | `freePromo.desc.natal` |
| 타로 `js/core/service-registry.js:415` `js/destiny-profile.js:11565` | 소개 연이·영냥이 | 타로 | 무료 시작 · 심화 별도 | `/ggulggul/?action=cdHomeTarotEntry` | `/tarot/mingri/` | `/features/tarot/` | 있음 `basic-tarot` | `/images/home/explore-v1/tarot-320.webp` | `freePromo.desc.tarot` |
| 자미두수 `js/core/service-registry.js:433` | 소개 무성 | 자미두수 | 무료 시작 · 심화 별도 | `/ggulggul/?action=cdHomeZiweiEntry` | 셸 | `/features/ziwei/` | 있음 `basic-ziwei` | `/images/service-introductions/ziwei-320.webp` | `freePromo.desc.ziwei` |
| 숙요점 `js/core/service-registry.js:450` | 소개 서한비 | 숙요 | 무료 시작 · 심화 별도 | `/ggulggul/?action=cdHomeSukuyoEntry` | 셸 | `/features/sukuyo/` | 있음 `basic-sukuyo` | `/images/service-introductions/sukuyo-320.webp` | `freePromo.desc.sukuyo` |
| 베다점 `js/core/service-registry.js:468` | 소개 윤달 | 베다 | 무료 시작 · 심화 별도 | `/ggulggul/?action=cdHomeVedicEntry` | 셸 | `/features/vedic/` | 있음 `basic-vedic` | `/images/service-introductions/vedic-320.webp` | `freePromo.desc.vedic` |
| 점성술 `js/core/service-registry.js:485` | 소개 윤달 | 서양 | 무료 시작 · 심화 별도 | `/ggulggul/?action=cdHomeAstroEntry` | 셸 | `/features/astrology/` | 있음 `basic-astrology` | `/images/service-introductions/astrology-320.webp` | `freePromo.desc.astro` |
| 휴먼 디자인 `js/core/service-registry.js:502` `lib/records/service-registry.js:23` | 안내 연이 | 휴먼 디자인 | 무료 시작 · 심화 별도 (5,000원) | `/human-design/` | 같은 화면 / 심화 `/human-design/report/?reportId=…` | `/features/human-design/` | — | `/images/service-introductions/human-design-320.webp` | `freePromo.desc.humanDesign` |
| 나크샤트라 결정판 `js/core/service-registry.js:521` `app/nakshatra/NakshatraFormClient.tsx:89` | 미확인 | 나크샤트라·숙요 | 행사 → 3,000원 | `/nakshatra/` | `/nakshatra/result/` | `/features/nakshatra/` | — | `/images/service-introductions/nakshatra-320.webp` | 직접값 |
| 마야점 `js/core/service-registry.js:536` | 미확인 | 마야 달력 | 무료 시작 · 심화 별도 | `/maya/` | 같은 화면 | `/features/maya/` | — | `/images/service-introductions/maya-320.webp` | 직접값 |
| 오늘의 운세 `js/core/service-registry.js:551` `app/today/DailyTarotGuided.tsx:367` | 세 장 연이 | 사주·숙요·베다·수비학 / 타로 | 행사 → 3,000원 | `/today/` | 같은 화면 | `/features/daily-fortune/` | 있음 세 장 | `/images/home/explore-v1/daily-fortune-320.webp` | `freePromo.desc.today` |
| 손금 `js/core/service-registry.js:584` | 표지 인간 연이 | 손금 | 무료 시작 · 심화 별도 (일반 5,000원) | `/palm-reading/` | 같은 화면 | `/features/palm-reading/` | — | `/images/service-introductions/palm-reading-320.webp` | `copyKey palm-reading` |
| 관상 `js/core/service-registry.js:597` `PAYMENT_POLICY.md:3` | 연이 | 동물상·마의상법 | 무료 시작 · 심화 별도 (마의 10,000원) | `/ggulggul/?action=openPhysiognomyApp` | 셸 | `/features/physiognomy/` | — | `/images/service-introductions/physiognomy-320.webp` | 직접값 |
| 꿈해몽 `js/core/service-registry.js:611` `lib/seo-landing-pages.js:854` | 미확인 | 꿈 질문지 | 무료 | `/ggulggul/?action=openDreamModal` | 셸 | `/features/dream/` | — | `/images/home/explore-v1/dream-320.webp` | 직접값 |
| 심리테스트 `js/core/service-registry.js:627` | 미확인 | 심리 검사 | 무료 | `/psychotest/` | 검사마다 다름 | `/features/psychotest/` | — | `/images/service-introductions/psychotest-320.webp` | 직접값 |
| 만세력 `js/core/service-registry.js:643` `lib/seo-landing-pages.js:176` | 미확인 | 사주 | 차트 공개 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 | `/features/manse/` | — | `/images/service-introductions/manse-320.webp` | `freePromo.desc.manse` |
| 유명인 사주 `js/core/service-registry.js:658` | 해당 없음 | 사주 해설 | 읽을거리 | `/insights/famous-saju/` | 인물별 글 | `/features/famous-saju/` | — | `/images/service-introductions/famous-saju-320.webp` | 직접값 |
| 십이운성 동물점 `js/core/service-registry.js:673` `app/saju/animal-destiny/components/AnimalResultScreen.tsx:370` | 미확인 | 사주·십이운성 | 행사 → 묶음 | `/saju/animal-destiny/` | 같은 화면 | `/features/animal-destiny/` | — | `/images/service-introductions/animal-destiny-320.webp` | `freePromo.desc.animal` |
| 나의 일 스타일 `js/core/service-registry.js:687` `app/saju/career-style/CareerStyleClient.tsx:156` | 표지 연이 | 사주 | 행사 → 묶음 | `/saju/career-style/` | 같은 화면 | — | — | `/fuctionassets/career-style-yeoni.webp` | `freePromo.desc.career` |
| 이집트 신탁 `js/core/service-registry.js:693` | 미확인 | 케메트 카드 | 행사 → 3,000원 | `/ggulggul/?action=openKemetModal` | 셸 | `/features/kemet-oracle/` | — | `/images/service-introductions/kemet-oracle-320.webp` | 직접값 |
| IFÀ 오라클 `js/core/service-registry.js:707` `public/ifa-oracle.html:673` | 미확인 | 이파 신탁 | 행사 → 3,000원 | `/ifa-oracle.html` | 같은 화면 | `/features/ifa-oracle/` | — | `/images/service-introductions/ifa-oracle-320.webp` | 직접값 |
| 주역 거북점 `js/core/service-registry.js:721` | 미확인 | 주역 | 행사 → 3,000원 | `/ggulggul/?action=openJuyukModal` | 셸 | `/features/juyuk-turtle/` | — | `/images/service-introductions/juyuk-turtle-320.webp` | 직접값 |
| 네빌 명상 실습 `js/core/service-registry.js:735` | 해당 없음 | 명상 안내 | 행사 → 5,000원 | `/neville-meditation.html` | 같은 화면 | `/features/neville-meditation/` | — | `/images/service-introductions/neville-meditation-320.webp` | 직접값 |
| Divya Yoga `js/core/service-registry.js:749` | 미확인 | 요가 안내 | 5,000원 | `/yoga-guru.html` | 같은 화면 | `/features/yoga-guru/` | — | `/images/service-introductions/yoga-guru-320.webp` | 직접값 |
| 수비학 타로 `js/core/service-registry.js:763` `app/tarot/numerology/NumerologyTarotClient.tsx:1393` | 안내 연이 | 수비학·타로 | 행사 → 5,000원 | `/tarot/numerology/` | 같은 화면 | `/features/tarot-numerology/` | — | `/images/service-introductions/tarot-numerology-320.webp` | 직접값 |
| 정신분석 해몽 `js/core/service-registry.js:777` `js/psycho-dream-analyzer-freuds-study.js:950` | 미확인 | 꿈 심리 해석 | 5,000원 | `/ggulggul/?action=openPsychoDreamModal` | 셸 | `/features/dream-psycho-analysis/` | — | `/images/service-introductions/dream-psycho-analysis-320.webp` | 직접값 |
| 애니멀 토템 `js/core/service-registry.js:791` | 미확인 | 동물 카드 | 5,000원 | `/ggulggul/?action=openAnimalTotemModal` | 셸 | `/features/animal-totem/` | — | `/images/service-introductions/animal-totem-320.webp` | `copyKey animal-totem` |
| MBTI 동물 궁합 `js/core/service-registry.js:805` | 미확인 | MBTI | 행사 → 3,000원 | `/ggulggul/?action=openMbtiModal` | 셸 | `/features/mbti-animal-compat/` | — | `/images/service-introductions/mbti-animal-compat-320.webp` | 직접값 |
| 원석 소울 타로 `js/core/service-registry.js:820` `app/tarot/crystal-soul/CrystalSoulTarotClient.jsx:894` | 미확인 | 타로 | 행사 → 5,000원 | `/tarot/crystal-soul/` | 같은 화면 | `/features/tarot-crystal-soul/` | — | `/images/service-introductions/tarot-crystal-soul-320.webp` | 직접값 |
| 영국 홍차점 `js/core/service-registry.js:834` | 미확인 | 찻잎점 | 행사 → 3,000원 | `/ggulggul/?action=openRoyalTeaOracle` | 셸 | `/features/royal-tea-oracle/` | — | `/images/service-introductions/royal-tea-oracle-v3-320.webp` | 직접값 |
| 지오맨시 흙점 `js/core/service-registry.js:848` | 미확인 | 지오맨시 | 5,000원 | `/ggulggul/?action=openGeomancyOracle` | 셸 | `/features/geomancy-oracle/` | — | `/images/service-introductions/geomancy-oracle-320.webp` | 직접값 |
| 스톤헨지 룬 `js/core/service-registry.js:862` | 미확인 | 룬 | 행사 → 3,000원 | `/ggulggul/?action=openRuneOracle` | 셸 | `/features/stonehenge-runes/` | — | `/images/service-introductions/stonehenge-runes-320.webp` | 직접값 |
| 숙요·나크샤트라 통합 상담 `js/core/service-registry.js:875` `app/nakshatra/ai/NakshatraAiClient.tsx:385` | 미확인 | 숙요·베다 | 30,000원 | `/nakshatra/ai/` | 같은 화면 | `/features/nakshatra-ai/` | — | `/images/service-introductions/nakshatra-ai-320.webp` | 직접값 |
| 나크샤트라 VVIP 코덱스 `js/core/service-registry.js:895` `app/nakshatra/vvip/VvipClient.tsx:177` | 미확인 | 숙요·베다 | 행사 → 5,000원 | `/nakshatra/vvip/` | 같은 화면 | `/features/nakshatra-vvip-codex/` | — | `/images/service-introductions/nakshatra-vvip-codex-320.webp` | 직접값 |
| 이모이 오미쿠지 `js/core/service-registry.js:915` `emoi_omikuji_v2.html:1388` | 미확인 | 오미쿠지 | 무료 | `/emoi_omikuji_v2.html` | 같은 화면 | `/features/omikuji/` | — | `/images/service-introductions/omikuji-320.webp` | `copyKey omikuji` |
| 네오에게 물어봐 `js/core/service-registry.js:932` `app/neo-consultation/NeoConsultationClient.tsx:145` | 네오 | 사주·자미두수 | 30,000원부터 | `/neo-consultation/` | 이메일 | — | — | `/images/home/explore-v1/neo-consultation-320.webp` | 직접값 |
| 사주 고급 궁합 `js/core/service-registry.js:957` `lib/records/service-registry.js:18` | 연이 | 사주 | 10,000원 | `/saju/compatibility/premium/` | `/saju/compatibility/premium/result/?sid=…` | `/saju/compatibility/` | — | `/images/free-list/compatibility-320.webp` | 직접값 |
| 사주 FPTI `js/core/service-registry.js:969` `app/saju-fpti/page.tsx:127` | 미확인 | 사주 | 무료 시작 · 심화 별도 (심층 행사 → 5,000원) | `/saju-fpti/` | 같은 화면 | — | — | `/images/mini-games/saju-fpti-320.webp` | 직접값 |
| 운기 다이어리와 플래너 `js/core/service-registry.js:983` | 해당 없음 | 사주·기록 | 기록 도구 | `/diary/` | 같은 화면 | `/features/luck-sync-diary/` | — | `/images/service-introductions/luck-sync-diary-320.webp` | 직접값 |
| 달빛 음악 플레이어 `js/core/service-registry.js:999` | 해당 없음 | 해당 없음 | 스트리밍 · 다운로드 1,000원 | `/music/` | 재생 화면 | `/features/music/` | — | `/feature-details/assets/music-320.webp` | 직접값 |
| 라이트 노벨 `js/core/service-registry.js:1009` | 해당 없음 | 해당 없음 | 연재 읽을거리 | `/codedestiny-novel.html` | 회차별 글 | `/features/novel/` | — | `/feature-details/assets/novel-320.webp` | 직접값 |
| 꿀단지 이용권 `js/core/service-registry.js:1019` `app/points/HoneyExchange.tsx:18` | 해당 없음 | 해당 없음 | 이용권 | `/points/` | 해당 없음 | — | 있음 honey | `/images/home/honey-pot-duo-240.webp` | 직접값 |
| 삼재띠 계산 `lib/catalog/service-discovery.mjs:84` | 해당 없음 | 삼재띠 표 | 무료 | `/fortune/samjae/` | 같은 화면 | — | — | `/images/posters/samjae-360.webp` | 직접값 |
| 손 없는 날 달력 `lib/catalog/service-discovery.mjs:87` | 해당 없음 | 음력 달력 | 무료 | `/fortune/son-eomneun-nal/` | 같은 화면 | — | — | `/images/posters/son-eomneun-nal-360.webp` | 직접값 |
| 띠궁합표 `lib/catalog/service-discovery.mjs:90` | 해당 없음 | 띠궁합 표 | 무료 | `/compatibility/tti/` | 같은 화면 | — | — | `/images/posters/tti-compat-360.webp` | 직접값 |
| 자미두수 풀이 〔비노출〕 `lib/catalog/product-catalog.mjs:73` `lib/records/service-registry.js:31` | 영냥이 | 자미두수 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=legacy&domain=ziwei&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-ziwei-reading.title` |
| 고민 하나 자미두수로 물어보기 〔비노출〕 `lib/catalog/product-catalog.mjs:77` `lib/records/service-registry.js:31` | 영냥이 | 자미두수 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=question&domain=ziwei&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-ziwei-question.title` |
| 숙요 풀이 〔비노출〕 `lib/catalog/product-catalog.mjs:73` `lib/records/service-registry.js:31` | 영냥이 | 숙요 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=legacy&domain=sukuyo&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-sukuyo-reading.title` |
| 고민 하나 숙요로 물어보기 〔비노출〕 `lib/catalog/product-catalog.mjs:77` `lib/records/service-registry.js:31` | 영냥이 | 숙요 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=question&domain=sukuyo&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-sukuyo-question.title` |
| 베딕 점성술 풀이 〔비노출〕 `lib/catalog/product-catalog.mjs:73` `lib/records/service-registry.js:31` | 영냥이 | 베다 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=legacy&domain=vedic&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-vedic-reading.title` |
| 고민 하나 베딕 점성술로 물어보기 〔비노출〕 `lib/catalog/product-catalog.mjs:77` `lib/records/service-registry.js:31` | 영냥이 | 베다 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=question&domain=vedic&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-vedic-question.title` |
| 서양 점성술 풀이 〔비노출〕 `lib/catalog/product-catalog.mjs:73` `lib/records/service-registry.js:31` | 영냥이 | 서양 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=legacy&domain=astrology&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-astrology-reading.title` |
| 고민 하나 서양 점성술로 물어보기 〔비노출〕 `lib/catalog/product-catalog.mjs:77` `lib/records/service-registry.js:31` | 영냥이 | 서양 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=question&domain=astrology&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-astrology-question.title` |
| 영냥이 타로 풀이 〔비노출〕 `lib/catalog/product-catalog.mjs:73` `lib/records/service-registry.js:31` | 영냥이 | 타로 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=legacy&domain=tarot&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-tarot-reading.title` |
| 고민 하나 타로로 물어보기 〔비노출〕 `lib/catalog/product-catalog.mjs:77` `lib/records/service-registry.js:31` | 영냥이 | 타로 | 10,000원 / 30,000원 | `/yeongnyangi/fortune/?flow=question&domain=tarot&fish=mackerel` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/mackerel.webp` | `catalog.items.yeongnyangi-tarot-question.title` |
| 찻집 사주 상담 〔비노출〕 `lib/catalog/product-catalog.mjs:82` `lib/records/service-registry.js:7` | 연이 | 사주 | 10,000원 | `/fortune-tea-house/` | `/fortune-tea-house/?resultId=…` | `/features/fortune-tea-house/` | 있음 `tea` | 공통 `/images/service-introductions/fortune-tea-house-320.webp` | `catalog.items.tea-house-saju.title` |
| 찻집 두 사람 사주 상담 〔비노출〕 `lib/catalog/product-catalog.mjs:84` `lib/records/service-registry.js:7` | 연이 | 두 사람 사주 | 15,000원 | `/fortune-tea-house/` | `/fortune-tea-house/?resultId=…` | `/features/fortune-tea-house/` | 있음 `tea` | 공통 `/images/service-introductions/fortune-tea-house-320.webp` | `catalog.items.tea-house-saju-joint.title` |
| 찻집 사주 궁합 〔비노출〕 `lib/catalog/product-catalog.mjs:86` `lib/records/service-registry.js:7` | 연이 | 사주 궁합 | 10,000원 | `/fortune-tea-house/` | `/fortune-tea-house/?resultId=…` | `/features/fortune-tea-house/` | 있음 `tea` | 공통 `/images/service-introductions/fortune-tea-house-320.webp` | `catalog.items.tea-house-saju-compat.title` |
| 찻집 숙요 궁합 〔비노출〕 `lib/catalog/product-catalog.mjs:88` `lib/records/service-registry.js:7` | 연이 | 숙요 궁합 | 10,000원 | `/fortune-tea-house/` | `/fortune-tea-house/?resultId=…` | `/features/fortune-tea-house/` | 있음 `tea` | 공통 `/images/service-introductions/fortune-tea-house-320.webp` | `catalog.items.tea-house-sukuyo-compat.title` |
| 연이와 대화 상담 〔비노출〕 `lib/catalog/product-catalog.mjs:90` `lib/records/service-registry.js:28` | 연이 | 6체계 중 선택 | 5,000원 | `/fortune-chat/` | `/fortune-chat/?consultation=…` | `/features/fortune-chat/` | — | 공통 `/images/home/explore-v1/fortune-chat-320.webp` | `catalog.items.yeoni-chat.title` |
| 두 사람 연애 궁합 심층 〔비노출〕 `lib/catalog/product-catalog.mjs:92` `lib/records/service-registry.js:10` | 소개 서한비 | 사주·자미두수 | 50,000원 | `/master-love-codex/` | `/master-love-codex/result/?sessionId=…` | `/features/master-love-codex/` | 있음 `codex` | 공통 `/images/home/explore-v1/master-love-codex-320.webp` | `catalog.items.love-codex-compat.title` |
| 업보와 운명 상담 〔비노출〕 `lib/catalog/product-catalog.mjs:94` `lib/records/service-registry.js:12` | 네오·서한비 | 사주·자미두수·서양·베다·숙요 | 30,000원 | `/karma-destiny-ai/` | `/karma-destiny-ai/result/?sessionId=…` | `/features/karma-destiny-ai/` | 있음 `karma` | 공통 `/images/service-introductions/karma-destiny-ai-320.webp` | `catalog.items.karma-destiny.title` |
| 자미두수 심층 PDF 〔비노출〕 `lib/catalog/product-catalog.mjs:96` `lib/records/service-registry.js:14` | 미확인 | 자미두수 | 30,000원 | `/ziwei-ai/` | 보관함 | `/features/ziwei/` | — | 공통 `/images/service-introductions/ziwei-320.webp` | `catalog.items.ziwei-deep-pdf.title` |
| 네오 이메일 상담 〔비노출〕 `lib/catalog/product-catalog.mjs:98` `js/core/service-registry.js:932` | 네오 | 사주·자미두수 | 30,000원 | `/neo-consultation/` | 이메일 | — | — | 공통 `/images/home/explore-v1/neo-consultation-320.webp` | `catalog.items.neo-email.title` |
| 시빌 도미네이터 〔비노출〕 `lib/catalog/product-catalog.mjs:100` `js/core/service-registry.js:227` | 미확인 | 사주 | 20,000원 | `/saju/sibyl/` | 셸·보관함 | `/features/saju-sibyl/` | — | 공통 `/images/home/explore-v1/saju-sibyl-320.webp` | `catalog.items.sibyl-dominator.title` |
| 숙요 인연 레이더 `lib/marketing/feature-visual-details.generated.json:10247` `app/_lib/serviceFeatureRegistry.ts:3947` | 미확인 | 숙요 | 행사 → 5,000원 | `/index.html?action=openSukuyoModal` | 셸 | `/features/sukyo/` | — | `/feature-details/assets/sukyo-320.webp` | `copyKey sukyo` |
| 타로 오라클 상담 `lib/marketing/feature-visual-details.generated.json:10344` `app/_lib/serviceFeatureRegistry.ts:3983` | 미확인 | 타로 1~14장 | 5,000원 | `/tarot/prompt-maker` | 같은 화면 | `/features/tarot-prompt-maker/` | — | `/feature-details/assets/tarot-prompt-maker-320.webp` | `copyKey tarot-prompt-maker` |
| 전문가 동물 관상 `lib/marketing/feature-visual-details.generated.json:10457` `app/_lib/serviceFeatureRegistry.ts:4002` | 미확인 | 동물상 | 무료 | `/animal/physio` | 같은 화면 | `/features/face-reading/` | — | `/feature-details/assets/face-reading-320.webp` | `copyKey face-reading` |
| 최애운명 `lib/marketing/feature-visual-details.generated.json:10512` `app/_lib/serviceFeatureRegistry.ts:4011` | 미확인 | 사주 | 행사 → 5,000원 | `/saju/destiny-bias` | 같은 화면 | `/features/bias-destiny/` | — | `/feature-details/assets/bias-destiny-320.webp` | `freePromo.desc.bias` |
| 러브 코드 〔참조〕 `lib/marketing/feature-visual-details.generated.json:10591` `js/core/index-inline-runtime.js:1973` `app/_lib/serviceFeatureRegistry.ts:4021` | 미확인 | 사주 시뮬레이션 | 행사 → 5,000원 | `/index.html?action=openLoveSimulation` | `/saju/love-simulation/` | — | — | `/images/service-introductions/love-code-320.webp` | `copyKey love-code` |
| 사주 가디언 아트 〔참조〕 `lib/marketing/feature-visual-details.generated.json:10731` `app/_lib/serviceFeatureRegistry.ts:4040` | 미확인 | 사주 | 가디언과 대조 필요 | `/saju-guardian` | 같은 화면 | — | — | `/images/service-introductions/saju-animal-320.webp` | `copyKey saju-animal` |
| 사주로 보는 인연의 장소 `lib/marketing/feature-visual-details.generated.json:10766` `app/_lib/serviceFeatureRegistry.ts:4049` | 미확인 | 사주 | 행사 → 5,000원 | `/saju/destiny-meeting-place` | 같은 화면 | `/features/destiny-meeting-place/` | — | `/feature-details/assets/destiny-meeting-place-320.webp` | `copyKey destiny-meeting-place` |
| 자미두수 상담 `lib/marketing/feature-visual-details.generated.json:10861` `lib/records/service-registry.js:13` `app/_lib/serviceFeatureRegistry.ts:4069` | 무성 | 자미두수 | 30,000원 | `/ziwei-ai` | `/ziwei-ai/?cid=…` | `/features/ziwei-ai/` | 있음 `ziwei` | `/feature-details/assets/ziwei-ai-320.webp` | `copyKey ziwei-ai` |
| 운명의 꽃 아틀리에 `lib/marketing/feature-visual-details.generated.json:11067` | 미확인 | 오행 | 무료 | `/index.html?action=openDestinyFlowerStudio` | 셸 | `/features/destiny-flower/` | — | `/feature-details/assets/destiny-flower-320.webp` | 미확인 |
| 점성술 꽃 `lib/marketing/feature-visual-details.generated.json:11142` | 미확인 | 서양 | 무료 | `/index.html?action=openAstrologyFlowerStudio` | 셸 | `/features/astrology-flower/` | — | `/feature-details/assets/astrology-flower-320.webp` | 미확인 |
| 자미두수 꽃 `lib/marketing/feature-visual-details.generated.json:11217` | 미확인 | 자미두수 | 무료 | `/index.html?action=openJamidusuFlowerStudio` | 셸 | `/features/ziwei-flower/` | — | `/feature-details/assets/ziwei-flower-320.webp` | 미확인 |
| 숙요 꽃 `lib/marketing/feature-visual-details.generated.json:11292` | 미확인 | 숙요 | 무료 | `/index.html?action=openSukuyoFlowerStudio` | 셸 | `/features/sukuyo-flower/` | — | `/feature-details/assets/sukuyo-flower-320.webp` | 미확인 |
| 코스믹 소울 명상 `lib/marketing/feature-visual-details.generated.json:11367` | 해당 없음 | 명상 안내 | 행사 → 5,000원 | `/cosmic-soul-meditation.html` | 같은 화면 | `/features/cosmic-soul-meditation/` | — | `/feature-details/assets/cosmic-soul-meditation-320.webp` | 미확인 |
| 올림푸스 신탁 `lib/marketing/feature-visual-details.generated.json:11446` | 미확인 | 올림푸스 신탁 | 행사 → 5,000원 | `/index.html?action=openOlympusOracleModal` | 셸 | `/features/olympus-oracle/` | — | `/feature-details/assets/olympus-oracle-320.webp` | 미확인 |
| 숙요점 궁합 상담 `lib/marketing/feature-visual-details.generated.json:11683` `lib/records/service-registry.js:17` | 소개 서한비 | 숙요 | 30,000원 | `/sukuyo-compatibility-ai/` | `/sukuyo-compatibility-ai/?cid=…` | `/features/sukuyo-compatibility-ai/` | 있음 `sukuyo-compat` | `/feature-details/assets/sukuyo-compatibility-ai-320.webp` | 미확인 |
| 점성술 상담 `lib/marketing/feature-visual-details.generated.json:11872` `lib/records/service-registry.js:20` | 소개 윤달 | 서양 | 30,000원 | `/astrology-ai` | `/astrology-ai/result/?id=…` | `/features/astrology-ai/` | 있음 `astrology` | `/feature-details/assets/astrology-ai-320.webp` | 미확인 |
| 윤달의 베다점 상담 `lib/marketing/feature-visual-details.generated.json:12064` `lib/records/service-registry.js:19` | 윤달 | 베다 | 30,000원 | `/vedic-ai` | `/vedic-ai/result/?id=…` | `/features/vedic-ai/` | 있음 `vedic` | `/feature-details/assets/vedic-ai-320.webp` | 미확인 |
| 나의 뇌구조 〔무료 목록〕 `lib/marketing/free-promo.mjs:43` `__tests__/ui/destiny-anatomy-boot.test.mjs:410` | 미확인 | 사주 | 무료 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=destinyAnatomyCard` | 셸 `destinyAnatomyCard` | `/saju/destiny-anatomy/` | — | `/images/service-introductions/saju-320.webp` | `freePromo.desc.brain` |
| 사주 네컷 〔무료 목록〕 `lib/marketing/free-promo.mjs:44` `lib/marketing/free-feature-details.mjs:110` | 미확인 | 사주 | 무료 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=sajuFourCutCard` | 셸 `sajuFourCutCard` | `/saju/four-cut/` | — | `/images/free-list/four-cut-320.webp` | `freePromo.desc.fourCut` |
| 도파민·집중력 〔무료 목록〕 `lib/marketing/free-promo.mjs:45` `lib/marketing/free-feature-details.mjs:118` | 미확인 | 사주 | 무료 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=dopamineCard` | 셸 `dopamineCard` | `/saju/dopamine/` | — | `/images/free-list/dopamine-320.webp` | `freePromo.desc.dopamine` |
| 테토·에겐 바이브 〔무료 목록〕 `lib/marketing/free-promo.mjs:46` `lib/marketing/free-feature-details.mjs:126` | 미확인 | 사주 | 무료 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=hormone-vibe-section` | 셸 `hormone-vibe-section` | `/saju/teto-egen/` | — | `/images/free-list/teto-egen-320.webp` | `freePromo.desc.hormone` |
| 극T 테스트 〔무료 목록〕 `lib/marketing/free-promo.mjs:47` `lib/marketing/free-feature-details.mjs:134` | 미확인 | 사주 | 무료 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=tTestCard` | 셸 `tTestCard` | `/saju/t-test/` | — | `/images/free-list/t-test-320.webp` | `freePromo.desc.tTest` |
| 사주 로또 리추얼 〔무료 목록〕 `lib/marketing/free-promo.mjs:48` `lib/marketing/free-feature-details.mjs:144` | 미확인 | 사주 | 행사 → 기구매 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=lottoCard` | 셸 `lottoCard` | `/saju/lotto-ritual/` | — | `/images/free-list/lotto-ritual-320.webp` | `freePromo.desc.lotto` |
| AI 프롬프트 카드 〔무료 목록〕 `lib/marketing/free-promo.mjs:49` `lib/marketing/free-feature-details.mjs:152` | 미확인 | 사주 | 무료 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=aiPromptCard` | 셸 `aiPromptCard` | `/saju/ai-prompt-card/` | — | `/images/free-list/ai-prompt-320.webp` | `freePromo.desc.aiPrompt` |
| 인생 스킬 트리 〔무료 목록〕 `lib/marketing/free-promo.mjs:50` `lib/marketing/free-feature-details.mjs:160` | 미확인 | 사주 | 행사 → 묶음 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=skillTreeCard` | 셸 `skillTreeCard` | `/saju/skill-tree/` | — | `/images/free-list/skill-tree-320.webp` | `freePromo.desc.skillTree` |
| 사주 명식 〔무료 목록〕 `lib/marketing/free-promo.mjs:55` `lib/marketing/free-feature-details.mjs:171` | 미확인 | 사주 | 무료 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=sajuCard` | 셸 `sajuCard` | `/saju/natal-chart/` | — | `/images/free-list/natal-chart-320.webp` | `freePromo.desc.natal` |
| 절기 리듬 〔무료 목록〕 `lib/marketing/free-promo.mjs:56` `lib/marketing/free-feature-details.mjs:180` | 미확인 | 사주 | 무료 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=terms24Card` | 셸 `terms24Card` | `/saju/season-rhythm/` | — | `/images/free-list/season-rhythm-320.webp` | `freePromo.desc.seasonRhythm` |
| 사주 궁합 〔무료 목록〕 `lib/marketing/free-promo.mjs:57` | 미확인 | 사주 | 행사 → 묶음 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=compatCard` | 셸 `compatCard` | `/saju/compatibility/` | — | `/images/free-list/compatibility-320.webp` | `freePromo.desc.compat` |
| 자미두수 명반 〔무료 목록〕 `lib/marketing/free-promo.mjs:64` `app/_lib/serviceFeatureRegistry.ts:3939` | 미확인 | 자미두수 | 명반 무료 | `/ziwei/chart/` | 같은 화면 | — | — | `/images/service-introductions/ziwei-320.webp` | `freePromo.desc.ziwei` |
| 프롬프트 생성기 〔무료 목록〕 `lib/marketing/free-promo.mjs:69` `app/fortune/prompt-hub/page.tsx:69` | 미확인 | 16가지 질문 도구 | 무료 | `/fortune/prompt-hub/` | 같은 화면 | — | — | `/images/service-introductions/fortune-prompt-hub-320.webp` | `freePromo.desc.promptHub` |
| 네오의 별빛 진로 지도 `lib/records/service-registry.js:32` `app/neo-education/page.tsx:24` | 네오 | 사주·자미두수 | 30,000원 | `/neo-education/` | `/neo-education/?orderId=…` | — | 있음 `neo-education` | `/images/neo-education/card-320.webp` | 미확인 |
| 연이의 아우라 사진관 `lib/records/service-registry.js:36` `app/yeoni-beauty/page.tsx:10` | 연이 | 사주·오행·신살 | 10,000원 | `/yeoni-beauty/` | `/yeoni-beauty/?orderId=…` | — | 있음 `yeoni-beauty` | `/images/yeoni-beauty/moonlit-makeup-v1-720.webp` | 미확인 |
| 그 사람의 바람기 테스트 `lib/records/service-registry.js:26` `app/relationship-boundary-test/page.tsx:9` | 미확인 | 사주 | 5,000원 | `/relationship-boundary-test/` | 같은 화면 | — | — | `/fuctionassets/saju-relationship-temptation-768.webp` | 미확인 |
| 라이트 사주 풀이 `lib/records/service-registry.js:43` `worker/lib/paid-feature-registry.js:534` | 미확인 | 사주·대운 | 29,000원 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=summaryCard` | 셸 summaryCard | — | — | `/images/home/illustrated/method-saju-160.webp` | 미확인 |
| 사주 원석 추천 `app/saju/crystals/page.js:127` `app/saju/crystals/start/page.js:19` | 연이 | 사주 | 무료 | `/saju/crystals/start/` | 같은 화면 | `/saju/crystals/` | 있음 crystals | `/images/saju-crystals/entry-portrait-496.webp` | 직접값 |
| 태양 힐링 타로 `app/tarot/healing/page.tsx:101` `lib/guided-flow/flags.mjs:8` | 미확인 | 타로 4장 | 무료 | `/tarot/healing/start/` | 같은 화면 | `/tarot/healing/` | — | `/images/service-introductions/tarot-healing.webp` | 미확인 |
| 자존감 타로 `app/tarot/self-esteem/page.tsx:97` | 미확인 | 타로 5장 | 무료 | `/tarot/self-esteem/` | 같은 화면 | — | — | 미확인 | 미확인 |
| 달빛 연화당 `app/moonlit-lotus/page.tsx:9` `app/moonlit-lotus/story/page.tsx:7` | 소개 연이 | 참배·명상 | 미확인 | `/moonlit-lotus/` | 활동별 화면 | `/moonlit-lotus/story/` | 있음 moonlit | `/images/story-comics/moonlit/1.webp` | `MOONLIT_ENTRY_COPY.ko.title` |
| 명궁 동물점 `app/ziwei/animal-destiny/page.tsx:128` | 미확인 | 자미두수 | 미확인 | `/ziwei/animal-destiny/` | 같은 화면 | — | — | 미확인 | 미확인 |
| 띠·별자리 24종 × 오늘·내일·주·월 `app/fortune/[period]/page.tsx:2` `lib/fortune/daily-webtoon.ts:4` | 일간 다섯 마스터 | 띠·서양 등 | 무료 | `/fortune/[period]/` | `/fortune/[period]/[sign]/` | — | 일간 웹툰 | 공통 `/images/fortune-chat/persona/yeoni-read.webp` | `fortuneHubCopy` |
| 영냥이 출석 운세 16종 `lib/guided-flow/flags.mjs:43` `worker/yeongnyangi/fortune/free/categories.json:3` | 영냥이 | 주제별 질문 | 로그인·출석 조건 | `/yeongnyangi/room/` | 같은 화면 | — | 공통 cat | 공통 `/assets/yeongnyangi/hero.webp` | 직접값 |
| 영냥이 모둠 사주·자미두수 `worker/yeongnyangi/payments/catalog.ts:16` `worker/lib/paid-feature-registry.js:232` | 영냥이 | 사주·자미두수 | 50,000원 | `/yeongnyangi/fortune/` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/assorted.webp` | 미확인 |
| 영냥이 모둠 숙요·베다 `worker/yeongnyangi/payments/catalog.ts:16` `worker/lib/paid-feature-registry.js:232` | 영냥이 | 숙요·베다 | 50,000원 | `/yeongnyangi/fortune/` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/assorted.webp` | 미확인 |
| 영냥이 모둠 서양·타로 `worker/yeongnyangi/payments/catalog.ts:16` `worker/lib/paid-feature-registry.js:232` | 영냥이 | 서양·타로 | 50,000원 | `/yeongnyangi/fortune/` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/assorted.webp` | 미확인 |
| 영냥이 오마카세 `worker/yeongnyangi/payments/catalog.ts:16` `worker/lib/paid-feature-registry.js:232` | 영냥이 | 6체계 | 70,000원 | `/yeongnyangi/fortune/` | `/yeongnyangi/result/?id=…` | — | 공통 cat | `/assets/yeongnyangi/fish/omakase.webp` | 미확인 |
| 사주 라이트 궁합 `lib/records/service-registry.js:68` | 미확인 | 사주 | 3,000원 | `/ggulggul/?action=cdOneStepFreeSajuEntry&section=compatCard` | 셸 | — | — | 공통 `/images/free-list/compatibility-320.webp` | 미확인 |
| 연이의 마의상법 심층 관상 `lib/records/service-registry.js:69` | 연이 | 마의상법 | 10,000원 | `/ggulggul/?action=openPhysiognomyApp` | 셸 | `/features/physiognomy/` | — | 공통 `/images/service-introductions/physiognomy-320.webp` | 미확인 |
| 반려동물 사주 `lib/records/service-registry.js:85` | 미확인 | 반려동물 사주 | 5,000원 | `/pet-saju.html` | 같은 화면 | — | — | 미확인 | 미확인 |
| 반려동물 궁합 `lib/records/service-registry.js:86` | 미확인 | 반려동물 궁합 | 5,000원 | `/pet-saju.html` | 같은 화면 | — | — | 미확인 | 미확인 |
| FPTI 심층 리포트 `lib/records/service-registry.js:92` | 미확인 | 사주 | 행사 → 5,000원 | `/saju-fpti/` | 같은 화면 | — | — | 공통 `/images/mini-games/saju-fpti-320.webp` | 미확인 |
| 애니멀 토템 · 심층 `lib/records/service-registry.js:82` | 미확인 | 동물 카드 | 5,000원 | `/ggulggul/?action=openAnimalTotemModal` | 셸 | `/features/animal-totem/` | — | 공통 `/images/service-introductions/animal-totem-320.webp` | 미확인 |
| 손금 리딩 `lib/records/service-registry.js:88` | 미확인 | 손금 | 5,000원 | `/palm-reading/` | 같은 화면 | `/features/palm-reading/` | — | 공통 `/images/service-introductions/palm-reading-320.webp` | 미확인 |
| 운명의 나침반 · 갈림길 `lib/records/service-registry.js:70` | 미확인 | 운명의 나침반 | 행사 → 5,000원 | `/destiny-compass/` | 같은 화면 | `/features/destiny-compass/` | — | 공통 `/images/service-introductions/destiny-compass-320.webp` | 미확인 |
| 운명의 나침반 · 미래 시뮬레이션 `lib/records/service-registry.js:71` | 미확인 | 운명의 나침반 | 행사 → 5,000원 | `/destiny-compass/` | 같은 화면 | `/features/destiny-compass/` | — | 공통 `/images/service-introductions/destiny-compass-320.webp` | 미확인 |
| 운명의 나침반 · 삶의 항로 `lib/records/service-registry.js:72` | 미확인 | 운명의 나침반 | 행사 → 5,000원 | `/destiny-compass/` | 같은 화면 | `/features/destiny-compass/` | — | 공통 `/images/service-introductions/destiny-compass-320.webp` | 미확인 |
| 사주 일일 풀이 〔하위〕 `lib/payment/free-fortune-policy.mjs:8` `js/saju-engine.js:22917` | 미확인 | 사주 | 무료 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 | — | — | 공통 `/images/home/explore-v1/saju-320.webp` | 미확인 |
| 퀀텀 명리 엔진 〔하위〕 `lib/payment/free-fortune-policy.mjs:27` `js/core/saju/reportDashboard.js:156` | 미확인 | 사주 | 행사 → 묶음 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 `quantumCard` | — | — | `/fuctionassets/퀀텀 명리 엔진.webp` | `rd.label.002` |
| 사주로 보는 여행지 〔하위〕 `lib/payment/free-fortune-policy.mjs:28` `js/core/saju/reportDashboard.js:162` | 미확인 | 사주 | 행사 → 묶음 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 `energyCoordCard` | — | — | `/fuctionassets/사주로 보는 여행지.webp` | `rd.label.008` |
| 빌런 블랙리스트 〔하위〕 `lib/payment/free-fortune-policy.mjs:29` `js/core/saju/reportDashboard.js:163` | 미확인 | 사주 | 행사 → 묶음 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 `villainCard` | — | — | `/fuctionassets/vilun-new.webp` | `rd.label.009` |
| 명리 헬스 리포트 〔하위〕 `lib/payment/free-fortune-policy.mjs:30` `js/core/saju/reportDashboard.js:157` | 미확인 | 사주 | 행사 → 묶음 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 `healthReportCard` | — | — | `/fuctionassets/명리 헬스 리포트.webp` | `rd.label.003` |
| 나의 매력 클래스 〔하위〕 `lib/payment/free-fortune-policy.mjs:31` `js/core/saju/reportDashboard.js:155` | 미확인 | 사주 | 행사 → 묶음 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 `specialCharmCard` | — | — | `/fuctionassets/meryok-new.webp` | `rd.label.001` |
| 시크릿 하우스 〔하위〕 `lib/payment/free-fortune-policy.mjs:33` `js/core/saju/reportDashboard.js:168` | 미확인 | 사주 | 행사 → 묶음 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 `secretHouseEntryCard` | — | — | `/fuctionassets/시크릿 하우스.webp` | `rd.label.013` |
| 테토 에겐 상세 리포트 〔하위〕 `lib/payment/free-fortune-policy.mjs:35` `js/core/saju/reportDashboard.js:161` | 미확인 | 사주 | 행사 → 기구매 | `/ggulggul/?action=cdOneStepFreeSajuEntry` | 셸 `hormone-vibe-section` | — | — | 공통 `/fuctionassets/테토VS에겐.webp` | 미확인 |
| 자미두수 대한 흐름 〔하위〕 `lib/payment/free-fortune-policy.mjs:37` | 미확인 | 자미두수 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeZiweiEntry` | 미확인 | — | — | 공통 `/images/service-introductions/ziwei-320.webp` | 미확인 |
| 자미두수 12궁 정밀 해설 〔하위〕 `lib/payment/free-fortune-policy.mjs:38` | 미확인 | 자미두수 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeZiweiEntry` | 미확인 | — | — | 공통 `/images/service-introductions/ziwei-320.webp` | 미확인 |
| 자미두수 부부궁 심화 상담 〔하위〕 `lib/payment/free-fortune-policy.mjs:39` | 미확인 | 자미두수 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeZiweiEntry` | 미확인 | — | — | 공통 `/images/service-introductions/ziwei-320.webp` | 미확인 |
| 자미두수 상징 보조층 〔하위〕 `lib/payment/free-fortune-policy.mjs:40` | 미확인 | 자미두수 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeZiweiEntry` | 미확인 | — | — | 공통 `/images/service-introductions/ziwei-320.webp` | 미확인 |
| 자미두수 생애 총론과 연간 흐름 〔하위〕 `lib/payment/free-fortune-policy.mjs:41` | 미확인 | 자미두수 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeZiweiEntry` | 미확인 | — | — | 공통 `/images/service-introductions/ziwei-320.webp` | 미확인 |
| 운명의 섬 12궁 심층 리포트 〔하위〕 `lib/payment/free-fortune-policy.mjs:42` `PAYMENT_POLICY.md:14` | 미확인 | 자미두수 | 행사 → 기구매 | `/island-consult/` | 미확인 | — | — | 공통 `/images/service-introductions/ziwei-320.webp` | 미확인 |
| 자미두수 궁합 분석 〔하위〕 `lib/payment/free-fortune-policy.mjs:43` `lib/records/service-registry.js:67` | 미확인 | 자미두수 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeZiweiEntry` | 미확인 | — | — | 공통 `/images/service-introductions/ziwei-320.webp` | 미확인 |
| 베다 점성술 기본 해석 〔하위〕 `lib/payment/free-fortune-policy.mjs:44` | 미확인 | 베다 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeVedicEntry` | 미확인 | — | — | 공통 `/images/service-introductions/vedic-320.webp` | 미확인 |
| 점성술 커리어·재능 정밀 분석 〔하위〕 `lib/payment/free-fortune-policy.mjs:45` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 재능과 끌림 심화 분석 〔하위〕 `lib/payment/free-fortune-policy.mjs:46` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 관계·끌림 심화 분석 〔하위〕 `lib/payment/free-fortune-policy.mjs:47` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 과제와 변화 심화 리딩 〔하위〕 `lib/payment/free-fortune-policy.mjs:48` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 기본 차트 심층 패키지 〔하위〕 `lib/payment/free-fortune-policy.mjs:49` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 봉인된 별의 방 일과 역할 〔하위〕 `lib/payment/free-fortune-policy.mjs:50` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 봉인된 별의 방 재능과 끌림 〔하위〕 `lib/payment/free-fortune-policy.mjs:51` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 봉인된 별의 방 관계의 문 〔하위〕 `lib/payment/free-fortune-policy.mjs:52` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 봉인된 별의 방 과제와 변화 〔하위〕 `lib/payment/free-fortune-policy.mjs:53` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 앞으로 12개월 흐름 〔하위〕 `lib/payment/free-fortune-policy.mjs:54` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 시나스트리 궁합 〔하위〕 `lib/payment/free-fortune-policy.mjs:55` `lib/records/service-registry.js:65` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 점성술 직접 입력 시나스트리 궁합 〔하위〕 `lib/payment/free-fortune-policy.mjs:56` `lib/records/service-registry.js:66` | 미확인 | 서양 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeAstroEntry` | 미확인 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 극T 관계 회로 확장 〔하위〕 `lib/payment/free-fortune-policy.mjs:57` `lib/records/service-registry.js:63` | 미확인 | 숙요 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeSukuyoEntry` | 미확인 | — | — | 공통 `/images/service-introductions/sukuyo-320.webp` | 미확인 |
| 숙요 인연 도감 〔하위〕 `lib/payment/free-fortune-policy.mjs:58` | 미확인 | 숙요 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeSukuyoEntry` | 미확인 | — | — | 공통 `/images/service-introductions/sukuyo-320.webp` | 미확인 |
| 본성 심화 해석 〔하위〕 `lib/payment/free-fortune-policy.mjs:59` `lib/records/service-registry.js:62` | 미확인 | 숙요 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeSukuyoEntry` | 미확인 | — | — | 공통 `/images/service-introductions/sukuyo-320.webp` | 미확인 |
| 숙요 전생 인연 리딩 〔하위〕 `lib/payment/free-fortune-policy.mjs:60` `lib/records/service-registry.js:61` | 미확인 | 숙요 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeSukuyoEntry` | 미확인 | — | — | 공통 `/images/service-introductions/sukuyo-320.webp` | 미확인 |
| 숙요점 1년운 전체 해석 〔하위〕 `lib/payment/free-fortune-policy.mjs:61` | 미확인 | 숙요 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeSukuyoEntry` | 미확인 | — | — | 공통 `/images/service-introductions/sukuyo-320.webp` | 미확인 |
| 숙요점 정밀 궁합 확장 분석 〔하위〕 `lib/payment/free-fortune-policy.mjs:63` `lib/records/service-registry.js:60` | 미확인 | 숙요 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeSukuyoEntry` | 미확인 | — | — | 공통 `/images/service-introductions/sukuyo-320.webp` | 미확인 |
| 베다점 궁합 분석 〔하위〕 `lib/payment/free-fortune-policy.mjs:68` | 미확인 | 베다 | 행사 → 5,000원 | `/ggulggul/?action=cdHomeVedicEntry` | 미확인 | — | — | 공통 `/images/service-introductions/vedic-320.webp` | 미확인 |
| 프라슈나 프롬프트 〔하위〕 `lib/payment/free-fortune-policy.mjs:9` `lib/records/service-registry.js:54` | 미확인 | 베다 | 무료 | `/ggulggul/?action=cdHomeVedicEntry` | 미확인 | — | — | 공통 `/images/service-introductions/vedic-320.webp` | 미확인 |
| 나크샤트라 지배성 심화 리포트 〔하위〕 `lib/payment/free-fortune-policy.mjs:70` | 미확인 | 나크샤트라 | 행사 → 5,000원 | `/nakshatra/lord-report/` | 미확인 | — | — | 공통 `/images/service-introductions/nakshatra-320.webp` | 미확인 |
| 나크샤트라 다샤 인생지도 〔하위〕 `lib/payment/free-fortune-policy.mjs:71` | 미확인 | 나크샤트라 | 행사 → 5,000원 | `/nakshatra/dasha-map/` | 미확인 | — | — | 공통 `/images/service-introductions/nakshatra-320.webp` | 미확인 |
| 관상 궁합 분석 〔하위〕 `lib/payment/free-fortune-policy.mjs:73` | 미확인 | 관상 | 행사 → 5,000원 | `/ggulggul/?action=openPhysiognomyApp` | 셸 | — | — | 공통 `/images/service-introductions/physiognomy-320.webp` | 미확인 |
| 전생 관상 궁합 분석 〔하위〕 `lib/payment/free-fortune-policy.mjs:74` | 미확인 | 관상 | 행사 → 5,000원 | `/ggulggul/?action=openPhysiognomyApp` | 셸 | — | — | 공통 `/images/service-introductions/physiognomy-320.webp` | 미확인 |
| 오관·점 정밀 분석 〔하위〕 `lib/payment/free-fortune-policy.mjs:75` | 미확인 | 관상 | 행사 → 5,000원 | `/ggulggul/?action=openPhysiognomyApp` | 셸 | — | — | 공통 `/images/service-introductions/physiognomy-320.webp` | 미확인 |
| 마야점 상담 프롬프트 생성 〔하위〕 `lib/payment/free-fortune-policy.mjs:9` | 미확인 | 마야 달력 | 무료 | `/maya/` | 같은 화면 | — | — | 공통 `/images/service-introductions/maya-320.webp` | 미확인 |
| 스톤헨지 룬 3-룬 리딩 〔하위〕 `lib/payment/free-fortune-policy.mjs:89` | 미확인 | 룬 | 행사 → 3,000원 | `/ggulggul/?action=openRuneOracle` | 셸 | — | — | 공통 `/images/service-introductions/stonehenge-runes-320.webp` | 미확인 |
| 스톤헨지 룬 5-룬 리딩 〔하위〕 `lib/payment/free-fortune-policy.mjs:90` | 미확인 | 룬 | 행사 → 3,000원 | `/ggulggul/?action=openRuneOracle` | 셸 | — | — | 공통 `/images/service-introductions/stonehenge-runes-320.webp` | 미확인 |
| 스톤헨지 룬 12-룬 리딩 〔하위〕 `lib/payment/free-fortune-policy.mjs:91` | 미확인 | 룬 | 행사 → 3,000원 | `/ggulggul/?action=openRuneOracle` | 셸 | — | — | 공통 `/images/service-introductions/stonehenge-runes-320.webp` | 미확인 |
| 사주 전문가 상담 〔보관함〕 `lib/records/service-registry.js:53` | 미확인 | 사주 | 신규 조건 미확인 | `/saju/` | 보관함 | — | — | 공통 `/images/home/explore-v1/saju-320.webp` | 미확인 |
| 자미두수 전문가 질문 〔보관함〕 `lib/records/service-registry.js:57` | 미확인 | 자미두수 | 신규 조건 미확인 | `/ziwei/` | 보관함 | — | — | 공통 `/images/service-introductions/ziwei-320.webp` | 미확인 |
| 숙요점 전문가 질문 〔보관함〕 `lib/records/service-registry.js:58` | 미확인 | 숙요 | 신규 조건 미확인 | `/sukuyo/` | 보관함 | — | — | 공통 `/images/service-introductions/sukuyo-320.webp` | 미확인 |
| 점성술 전문가 질문 〔보관함〕 `lib/records/service-registry.js:64` | 미확인 | 서양 | 신규 조건 미확인 | `/astrology/` | 보관함 | — | — | 공통 `/images/service-introductions/astrology-320.webp` | 미확인 |
| 베다점 전문가 질문 〔보관함〕 `lib/records/service-registry.js:73` | 미확인 | 베다 | 신규 조건 미확인 | `/vedic/` | 보관함 | — | — | 공통 `/images/service-introductions/vedic-320.webp` | 미확인 |
| 타로 상담 · 기본 〔보관함〕 `lib/records/service-registry.js:77` | 미확인 | 타로 | 5,000원 | `/tarot/prompt-maker/` | 보관함 | `/features/tarot-prompt-maker/` | — | 공통 `/feature-details/assets/tarot-prompt-maker-320.webp` | 미확인 |
| 타로 상담 · 심층 〔보관함〕 `lib/records/service-registry.js:78` | 미확인 | 타로 | 5,000원 | `/tarot/prompt-maker/` | 보관함 | `/features/tarot-prompt-maker/` | — | 공통 `/feature-details/assets/tarot-prompt-maker-320.webp` | 미확인 |
| 타로 상담 · 마스터 〔보관함〕 `lib/records/service-registry.js:79` | 미확인 | 타로 | 5,000원 | `/tarot/prompt-maker/` | 보관함 | `/features/tarot-prompt-maker/` | — | 공통 `/feature-details/assets/tarot-prompt-maker-320.webp` | 미확인 |

### 이용 동선에서 보존할 차이

1. **무료 결과와 로그인.** 정적 만세력은 이미 비회원 무료 결과를 허용한다. 처음 온 비회원은 조건에 따라 `/saju/free/`로 간다. `/today/`의 네 체계, 사주 FPTI의 핵심 코드와 요약, 힐링 타로 기본 리딩도 비회원 경로가 있다. 저장·유료·이어보기는 별도다. `js/saju-engine.js:4432`·`:4467`, `lib/guided-flow/flags.mjs:63`·`:80`, `app/saju-fpti/page.tsx:127`, `app/tarot/healing/page.tsx:101`.
2. **무료여도 계정 확인이 있는 기능.** 뇌구조, 나의 일 스타일, 프롬프트 허브, 영냥이 출석 운세는 각각 로그인 또는 저장 프로필·출석을 확인한다. React 공용 접근 검사도 기본적으로 로그인 상태를 먼저 확인한 뒤 무료 키를 판정한다. 따라서 유료 여부를 보고 로그인 여부를 일괄 추정할 수 없다. `__tests__/ui/destiny-anatomy-boot.test.mjs:410`, `app/saju/career-style/CareerStyleClient.tsx:103`, `app/fortune/prompt-hub/page.tsx:69`, `lib/guided-flow/flags.mjs:43`, `app/hooks/useCoinGate.ts:368`·`:397`·`:416`. 다른 기능의 비회원 완주 여부는 개별 실행 미확인이다.
3. **상담을 이어 보는 지점.** 통합 상세의 로그인 왕복은 입력 초안을 복구하고 결제는 자동으로 진행하지 않는다. 대화 상담의 새 상담실은 비회원도 먼저 작성하고 시작할 때 로그인한다. 일 스타일 공유는 공개 소개 주소와 설명만 전한다. 이직 타로는 카드명과 풀이를 포함하므로 공유 안내를 따로 검토한다. `app/consultations/[slug]/_flow-v2/FlowV2ProductScreen.tsx:154`·`:175`, `app/fortune-chat/FortuneChatEntry.tsx:15`, `app/saju/career-style/CareerStyleClient.tsx:149`, `tarot-ijik.html:2016`.
4. **같은 이름으로 합치면 안 되는 경우.** 기본 궁합 대표 카드에서 `/saju/compatibility/`로 가면 라이트 풀이의 `compatCard`와 고급 입력 링크가 함께 있다. 행사 키 `section_compat`, `saju-compat-light`, `saju-compat-premium`의 의미가 다르다. 영냥이 보고서와 질문형도 같은 상품 키에 입력·응답 형식이 다르다. `lib/seo-landing-pages.js:298`, `app/saju/compatibility/PremiumCompatEntry.jsx:25`, `worker/lib/paid-feature-registry.js:377`·`:380`, `lib/catalog/checkout-adapters.mjs:112`.
5. **후속 검토.** 인연의 서는 상품 카탈로그의 `host: master`와 소개의 서한비가 다르다. 궁합 대표 이미지는 나크샤트라 궁합 파일을 사용하고 통합 상세는 별도 사주 궁합 이미지를 쓴다. 기존 판매·구매 이력은 유지한 채 담당자 표기와 시각 구분을 먼저 검토한다. `lib/catalog/product-catalog.mjs:54`, `app/consultations/story-masters.ts:7`, `lib/marketing/explore-catalog.mjs:39`, `app/consultations/[slug]/_flow-v2/product-guide.ts:26`.
6. **영냥이 세부 종류.** 여섯 체계별로 고등어·연어·광어·참치 4등급이 있고 별도 두 체계 조합 3종과 전체 조합 1종이 등록돼 있다. 통합 대표 화면의 기본·심화가 모든 등급을 보여 주는 것은 아니다. 출석 16종은 종합 프롬프트, 기본 운세, 사주·명리학, 육효, 당사주, 구성기학, 심리테스트, 타로, 점성술, 베다점, 자미두수, 숙요점, 수비학, 꿈·상징, 호라리, 매화역수다. `worker/yeongnyangi/payments/catalog.ts:7`·`:15`, `worker/yeongnyangi/fortune/free/categories.json:3`.

**재현.** `node --test __tests__/ui/explore-catalog.test.mjs __tests__/ui/product-catalog.test.mjs`에서 17개가 통과했다. 시점별 표시는 테스트의 입력 파일을 사용해 다음 명령으로 재현한다. 첫 수는 전체 카드, 둘째 수는 무료 필터, 셋째 수는 행사 표시, 넷째 수는 무료 시작이다.

```powershell
node --input-type=module -e "import {catalogEntries} from './lib/marketing/explore-catalog.mjs'; import {readFileSync} from 'node:fs'; const read=p=>JSON.parse(readFileSync(p,'utf8')); for(const d of ['2026-12-23','2027-01-01']) {const c=catalogEntries(read('lib/marketing/yehwa-home.generated.json'),read('public/i18n/ko/catalog.json'),Date.parse(d+'T00:00:00+09:00')); console.log(d,c.length,c.filter(x=>x.free).length,c.filter(x=>x.priceLabel).length,c.filter(x=>x.price.startsWith('무료 시작')).length)}"
```

### 후기를 읽을 때 먼저 구분할 것

| 흐름 | 코드에서 확인한 범위 | 근거 |
|---|---|---|
| 공개 홈 | 서비스별 요약과 최신 3건이다. 공개 후기 0건은 빈 상태, 10건 미만은 평균·건수 없이 본문만 보인다. 기능별로 3건씩 보이는 설계와는 범위가 다르다. | `app/components/HomePublicReviews.tsx:8-16`, `js/public-reviews.mjs:14-19,31-35`, `worker/lib/review-models.js:113, js/review-public-contract.mjs:7` |
| 일반 작성 | 서버는 이용 이력을 다시 확인한다. 승인 여부와 구매 인증 여부는 별도다. 공개 조회는 승인된 항목에서 동의가 false거나 보호 보류가 true인 경우를 제외한다. 과거 동의 필드 누락 건의 처리 확인이 필요하다. | `worker/routes/reviews.js:174,214-218,332-351,375`, `worker/lib/review-eligibility.js:35-41` |
| 관리자 등록과 혜택 | 직접·일괄 등록도 공개 조건을 갖출 수 있다. 승인만으로 구매 인증처럼 보이면 안 된다. 지급 처리와 지급 완료 표시도 구분한다. 실제 등록 수·출처·지급 상태는 미조회다. | `worker/routes/admin.js:4662-4688,4879-4893,5232-5239`, `worker/lib/review-reward.js:47-75`, `js/public-reviews.mjs:47` |
| 고정 원문·예시 | 카카오톡 후기 42건은 출처와 게시 동의가 기록된 네오 1대1·강의용 원문이다. 자동 생성 상담의 구매 후기로 옮기지 않는다. 인연의 서의 가상 결과 표시는 별도다. | `lib/brand/customer-reviews.mjs:1-16,104-116`, `src/features/master-love-codex/components/CodexLanding.tsx:123` |

## 4-3. 마스터와 기준 시트

**추천 기준은 장면에 따라 구분한다.** 상담의 핵심 다섯 명은 네오·연이·서한비·윤달·무성이다. 영냥이는 별도의 상담 화자이고 흑월은 기존 상품에 등장한다. 세계관에서 네오와 영냥이가 이어지는 설정과 상담 화면의 화자 구분은 함께 유지한다. `components/fortune/master-profiles.ts:173-177`, `worker/lib/expert-character-personas.js:25-35`, `app/world/world-data.js:28-32`

`D:\CodeDestiny-Build` 바로 아래 원본과 `캐릭터 프로필 시트` 폴더를 각각 열어 대조했다. 폴더 안의 ‘이제안씀’ 네오 2장, 별도 DEST1NOVA 프로필은 이번 추천에서 뺐다. 원본은 이동하거나 수정하지 않았다.

| 대상 | 기본 원본과 쓰임 | 얼굴·행동·목소리 기준 | 근거 |
|---|---|---|---|
| 꽃돼지 연이 | `연이 프로필1.png` 우선. 2는 표정·각도 보조. 홈과 무료 결과 안내 | 둥근 분홍 주둥이·연꽃·보라 스카프. 짧고 다정하게 다음 선택을 안내한다. | `AGENTS.md:3`, `docs/context/narrator-webtoon-result-spec.md:12-17`. `Get-FileHash`로 공식 `docs/design/character-references/yeoni-profile-v1.png`와 SHA-256 일치 확인(`4B7B01CC92A8…`) |
| 인간 연이 | `여_연이 프로필 사복버전.webp`. C4와 상담 본편 | 긴 장밋빛 머리·꽃장식. 눈으로 먼저 웃고 열린 자세로 찻잔을 건넨다. 고민을 한 문장으로 짚은 뒤 작은 선택을 건넨다. | `docs/context/content-assets.md:11-12,21`, `docs/prompts/2026-12-22-master-ip-charm.md:88-96`, MV 3·24초 |
| 영냥이 | `영냥이 프로필 시트.webp`. C3·점술방 | 흰 장모, 초승달이 있는 남색 모자와 망토. 턱을 살짝 들고 앞발로 그림자를 걷는다. 도도해도 손님 편이다. 러시안 블루 표기는 그림과 충돌해 품종을 새로 단정하지 않는다. | `docs/context/design-canon.md:11`, `worker/yeongnyangi/prompts/persona/yeongnyangi.ts:5-10`, MV 24·46초 |
| 네오 | 얼굴은 `네오 인간 프로필1.png`, 전통 복장과 기본 포스터는 `네오 한복 프로필.png`. 현대 장면에만 와이셔츠 시트 | 은백색 머리, 푸른 눈과 남색 한복. 상대를 낮추지 않고 판단 근거와 지금 취할 행동을 짚는다. 아기 사자는 신규 그림에서 제외한다. | `docs/context/content-assets.md:13-14`, `docs/prompts/2026-12-22-master-completion.md:110`, MV 76초 |
| 서한비 | `서한비 프로필 시트.png`. 시트2는 인물 확대 참조. 동물형 `서한비 캐릭터.png`는 별개 | 긴 흑발, 검은 레이스와 붉은 보석. 관계에서 내 마음의 속도를 먼저 묻는다. ‘마스터’라는 상품 키를 별도 인물로 세지 않는다. | `docs/context/content-assets.md:17`, `app/master-love-codex/MasterLoveCodexRouteClient.tsx:41`, `app/components/MasterInputGuide.tsx:20` |
| 윤달 | `윤달 프로필 시트.png` | 낮게 묶은 머리와 원형 펜던트. 느슨하게 앉아 반복하는 선택 하나를 짚는다. | `docs/context/content-assets.md:18`, `docs/prompts/2026-12-22-master-ip-charm.md:106-114` |
| 무성 | `무성 프로필 시트.png` | 부리 모양 후드·보랏빛 장식. 작은 동작과 긴 호흡으로 당장 바뀌는 일과 오래 이어지는 흐름을 나눈다. | `docs/context/content-assets.md:16`, `docs/prompts/2026-12-22-master-ip-charm.md:115-123` |
| 흑월 | `흑월 프로필 시트.png`. 신규 서비스 대표 인물에서 제외 | 붉은 꽃과 검은 일식의 상징을 구별한다. 기존 결과와 기록은 보존한다. | `docs/context/content-assets.md:19`, `app/heukwol/reading-art.ts:1-10` |
| 조연·내담자 | 모카·루나·루나 언니는 개별 시트, 손님은 `손님 프로필 시트.png` | 모카·루나블룸·루나·루나 언니·청토끼·검은 호랑이·운명의 신 등 서사 화자는 상담 담당자로 임의 승격하지 않는다. | `lib/stories/vn/index.ts:39-55`, `app/lock-screen-fortune/talisman-data.ts:20-22`, `lib/brand/consultation-webtoons.mjs:79-83` |

**재사용 검토.** `Get-ChildItem -LiteralPath <원본 폴더> -Recurse -File` 기준 `entry-webtoon-20261107` 148개, `yeoni-novel-webtoon-20261113` 5,219개, `free-feature-art-20261113` 16개, `master-motion` 73개다. 로그와 도구까지 포함한 파일 수다. 시작 웹툰의 선택 장면·소설의 표정·눈 깜빡임 시트를 먼저 대조한다. 담당자·손발·원문 권리·텍스트 분리·작은 화면에서의 구도를 확인하기 전에는 재사용 컷 수를 확정하지 않는다.

## 4-4. 이미지가 쓰이는 곳과 교체 경계

이미지 **8,673개**를 Git에서 확인했다. 별도로 소스·설정·문서에서 원격 주소 후보 **302개**를 찾았다. 소스에서 확인한 주소는 실제로 서비스가 내려받은 파일 수와 다를 수 있다. 외부 서버와 운영 R2·DB·KV는 조회하지 않았다.

| 저장 위치 | 경로·용량 | 연결 화면과 참조 근거 |
|---|---|---|
| 레포 전체 | 8,673개, 994,077,827바이트(948.03 MiB). WebP 7,158, AVIF 669, JPG 390, PNG 285, SVG 93, JPEG 77, ICO 1 | `git ls-files -s -z`로 추적 파일 21,935개 중 이미지 확장자 선별. 용량은 `fs.statSync`로 측정 |
| 웹 공개 자산 | `public/` 7,928개, 741.62 MiB. 첫 방문 전송량과 구별 | `git ls-files public`에서 동일 확장자 필터. 웹·앱 공유 원본과 별도 표지·카드·다국어 미러 참조 포함 |
| 앱·기타 | Android 60개 5.41 MiB, iOS 4개, 토스 43개 1.93 MiB. 이 밖에 마케팅 391, 문서 148, 스토어 14 등 | `git ls-files apps/mobile apps/toss marketing docs store-assets`, `apps/mobile/android/app/src/main/AndroidManifest.xml:9` |
| R2 공개 경로 후보 | `assets.code-destiny.com` 282개, `music.code-destiny.com` 13개. 버킷 목록과 실제 용량 미확인 | 찻집·타로·전략실·소설·음악 표지. `docs/r2-assets-cache-strategy.md:5-9`, `src/features/fortune-tea-house/data/assets.ts:3-12`, `src/features/fortune-tea-house/lib/tarotCardImageMap.ts:4-7,455-463`, `src/features/neo-war-room/data/assets.ts:34-45,112-113`, `app/music/_data/musicManifest.ts:349-364` |
| 기타 외부 호스트 | 직접 주소 7개. 실제 용량과 제공 여부 미확인 | 화투 화면 1개 `HwatuFortune.js:110`. 나머지는 티스토리 템플릿·검수 문서 6개. `templates/tistory/moonlight/style.css:2596,2845,2660`, `docs/toss/2026-10-07-launch-handoff.md:13`, `docs/toss/character-rooms-20261114.md:113` |

### 교체 전 확인할 화면

아래는 폴더 기준 수치다. 홈 탐색·뮤직비디오처럼 상위 폴더 안에 들어가는 항목은 중복 합산하지 않는다. 크기는 1 MiB = 1,048,576바이트로 계산했다.

| 슬롯 | 경로와 규모 | 바꿀 때 확인할 원본·위험 |
|---|---|---|
| 홈·탐색 | `public/images/home/` 167개 8.64 MiB. 이 중 `explore-v1/` 28개 | `lib/marketing/explore-catalog.mjs:37-58`, `app/components/explore-images.json:6`, `app/components/ExploreArtwork.jsx:9-22`. 변형본 실패 시 기존 그림 → 연이 → 숨김의 순서를 유지한다. CMS 키는 `lib/cms/live-pages.mjs:62`도 대조한다. |
| 뮤직비디오 | `public/images/home/mv/` 12개 0.50 MiB. 챕터 5, 포스터 3, 연꽃 장식 4 | `lib/marketing/moonlight-video.mjs:3-6`, `index.html:9436-9450`, `app/components/HomeMusicVideo.jsx:13`. 컷씬 분위기 검토에 활용하고 기존 재생용 영상·자막은 보존한다. |
| 포스터 | `public/images/posters/` 7종 × 3폭 × 2형식 = 42개 1.04 MiB. 실제 360×480, 720×960, 1024×1365 | `scripts/images/build-poster-variants.mjs:4,44-45`, `lib/catalog/service-discovery.mjs:84-90`. 기획서 `docs/handoff/discovery-ux-2026-12.md:47`의 최대 폭 1080과 차이. 현재 가로 칸은 상단 28%에 초점을 둔다. `app/components/FortuneCard.jsx:9`, `app/components/FortuneCard.module.css:16,28-30`에서 세로 적용 시 잘림 검수. |
| 소개 카드·상세 | `public/images/service-introductions/` 428개 62.08 MiB. `public/feature-details/` 3,065개 119.70 MiB. `public/images/feature-details/` 127개 18.02 MiB | `lib/marketing/service-introduction-art.json:524-525`, `lib/marketing/feature-visual-details.generated.json:27-37,8081`, `lib/cms/live-catalog.mjs:3`. 대표 이미지, 작은 목록 이미지, 상세 컷의 연결을 먼저 대조한다. 생성물만 직접 고치지 않는다. |
| 상담 웹툰 | `public/images/consultation-webtoons/` 452개 38.51 MiB. 14편·130컷에서 파생된 경로 400개 모두 존재 | `lib/brand/consultation-webtoons.mjs:3-18`, `app/components/webtoon/avif-src-set.mjs:9`, `app/components/webtoon/CutReader.tsx:56`. AVIF 폭 목록과 WebP 대체 이미지가 한 세트다. 일일 운세도 같은 컷을 쓴다. `lib/fortune/daily-webtoon-slots.ts:4-9` |
| 마스터 에피소드·목록 | `public/images/master-episodes/` 216개 9.98 MiB. 22편 표지와 컷 216개 모두 존재. 별도 `public/images/story-comics/` 78개 2.63 MiB | `lib/brand/master-episodes.mjs:52-64`, `lib/cms/live-pages.mjs:1121,1178`. 파일명 조합과 캐시 리비전이 연결돼 있다. 표지만 교체해도 웹툰 본문과 기존 기록을 유지한다. |
| 움직임 | `public/images/master-motion/` 43개 3.30 MiB | `lib/master-motion/sheets.mjs:1-3,21`, `app/components/master-motion/MasterMotion.tsx:76-93`. 시트·모바일 시트·정지 포스터를 함께 보고 재생 제한과 기존 매니페스트를 유지한다. |
| 공유·검색 | `public/og/` 9개 6.99 MiB. 언어별 공유본 포함 | `index.html:1015-1024,1146`, `app/components/I18nSeoPageTemplate.jsx:90-111`. 공유·언어별 메타데이터를 본문 카드와 별도 검수한다. 로고·앱 아이콘·스토어 이미지는 보존한다. |

### 흑월·사자 이미지 처리

| 대상 | 직접 확인한 내용 | 다음 단계 권고와 근거 |
|---|---|---|
| 흑월 노출 | 파일 경로 기준 76개. 상담 웹툰·리포트 49, 마스터 에피소드 17, 목록 4, 소개 3, 상담방·홈·세계관 각 1. 탐색·소개·목록의 320px 표본은 일식 아래 펼친 책, 640px 표지는 검은 달과 매화다. | 신규 서비스의 중심 인물에서 흑월 제외. 기존 검은 달 상징의 유지 범위만 결정한다. `git ls-files public/images/*heukwol*`, `lib/marketing/explore-catalog.mjs:56`, `app/components/MasterInputGuide.tsx:10,24`, `lib/cms/live-pages.mjs:62,1121,1178` |
| 흑월 결과·기록 | 위 76개에는 연이·네오 화자도 포함된다. 흑월 8번째 컷은 기존 08과 수정판이 공존한다. 현재 원장은 `08-arm-v3`를 가리킨다. | `app/heukwol/reading-art.ts:1-10`의 화면용 WebP와 PDF용 JPG, `lib/brand/consultation-webtoons.mjs:759`의 본문, 기존 상담 상품과 보관함을 보존한다. `docs/context/ai-and-db.md:209` |
| 아기 사자 네오 | 직접 연 홈 `neo-character-320.webp`와 소설 `neo-lion/neutral.webp`에 주황 갈기·붉은 망토의 어린 사자가 보인다. 관련 원본은 각 3개·9개다. 소설의 `lion` 값은 호환용이며 실제 컷은 영냥이다. | 신규 화면은 인간 네오를 기준으로 한다. 옛 홈 문서의 사자 유지 문구와 현 검증기가 다르다. `docs/design/ggulggul-illustrated-home.md:36`, `docs/design/ggulggul-home-art.json:26-40`, `scripts/verify-hero-firstpaint-lock.mjs:108`, `public/codedestiny-novel.html:987` |
| 별도 동물·상징 | `lion-body.webp`는 어린 프로필 동물이고 `lion-seal-loading.webp`는 금색 사자 문장이다. 달빛연화당 12동물 목록에 사자는 없다. | 아기 사자 신규 사용은 배제하고, 기존 소유 동물과 문장을 일괄 교체하지 않는다. `public/assets/profile-pets/moon-garden-v1/art-manifest.json:213`, `lib/consultation-sharing.ts:14`, `app/moonlit-lotus/_lib/companions.ts:2-8,39-44` |

### 참조 조사와 재현

- 로컬 원장 `mc-133436-images.tsv`는 8,975행·22열이다. 위치, 경로, 화면 단서, 바이트, 치수, Git 객체, 참조 분류와 파일·줄, 동적 조합 근거를 담았다. 화면 단서에 ‘분류’가 붙으면 폴더별 용도다. 실제 노출 확인은 별도다. URL 쿼리를 제거하고 원격 주소는 기본 호스트·파일명 매핑과 직접 URL을 합쳐 집계했다. 변환 URL과 원본이 같은 객체일 수 있다.
- 기준 커밋 `72f81719aa`의 깨끗한 워크트리에서 `node <원장 폴더>/mc-133436-images.cjs`를 실행했다. `git ls-files -s -z`의 파일명과 Git 객체 ID를 분리하고 `sharp(path).metadata()`로 크기를 읽었다. ICO는 첫 디렉터리 항목을 읽었다. 같은 Git 객체는 144묶음 294경로다. 고유 객체는 8,523개다. 스플래시·플랫폼별 복사본도 포함되므로 용량 절감치로 해석하지 않는다.
- 텍스트 12,848개에서 경로 구분자와 URL 인코딩을 풀고 이미지 확장자 앞의 경로를 대조했다. 파일 종류별 직접 일치한 이미지 경로는 코드 1,046, CSS 76, HTML 783, JSON 5,030, i18n·locale 관련 파일 8, OG 단서 12, Android 관련 12, 토스 76, verify 25, 테스트 100이다. 주석과 미러도 포함하며 범위가 겹친다. sitemap 관련 파일 25개와 서비스 워커 2개에는 이미지 경로가 직접 일치하지 않았다. 설치 시 사전 저장은 비어 있고 요청한 이미지를 실행 중 캐시한다. `service-worker.js:11,149-159`
- `masterEpisodes`의 표지와 컷, `consultationWebtoons`의 폭별 AVIF와 대체 WebP를 코드대로 조합해 616경로를 추가 대조했다. 이 616개를 먼저 분리하면 나머지 중 일반 코드·데이터 등에 경로 일치 4,881개, 보조 문서·검증·스크립트 등에서만 일치 913개, 확장자 전 이름 또는 Android 리소스 단서 61개, 파일명 단서만 705개, 단서 미확인 1,497개다. **미확인은 미사용 판정이 아니다.**
- Android는 `scripts/app-remote-assets.json:5-9`의 원격 목록에 이미지 62개를 선언하고 `scripts/build-mobile-app.mjs:834-852`에서 경로를 해석한다. 토스는 `apps/toss/vite.config.ts:40`, `apps/toss/service/vite-service.mjs:30,79-85`에서 경로와 폭을 처리한다. 이 표는 추적 소스 기준이다. 설치본, 외부 저장소, CMS 실값, 조건부 대체 주소의 최종 요청은 미확인이다. 삭제는 소스·테스트·검증기와 미러를 다시 대조하고 별도 커밋으로 검토한다.

## 4-5. 분야별 상담 목차와 해석 근거

우선 확인할 곳은 세 군데다. 부동산에는 계약 시기와 전택궁을 읽는 코드가 있다. 재회에는 접촉을 멈춰야 할 조건이 있다. 학업에는 부모가 읽는 진로 지도가 있다. 이 내용을 다시 쓰기 전에 **어느 주문에서 어떤 근거가 실제 지시문에 들어가는지** 확인해야 한다.

아래 금액은 2026-12-23 기준 웹 단건 등록가(원)다. 이용권·월정석 적용액, 기존 주문, 앱별 판매 상태는 별도다. 계산형 행사 84키에는 상시 무료와 판매 종료분도 포함된다. 과거 가격표보다 `PAYMENT_POLICY.md:7-15`의 종료 시각과 예외, `docs/context/payment-gating.md:13-20`을 먼저 본다. 표의 **P**는 `worker/lib/paid-feature-registry.js`의 행 번호다. ‘장’은 결과 목차, ‘묶음’은 생성 단위다. 아래 수치는 소스 정의를 읽은 값이며 운영 설정·실제 응답은 미확인이다.

### 어떤 고민을 어느 장에서 다루는가

| 분야 | 현재 장과 가격 차이 | 전달 근거와 5단계에서 확인할 공백 | 목차·지시문·가격 근거 |
|---|---|---|---|
| 총운 | 사주 전문가 5,000은 5묶음 12장. 인생 총운·인생의 책 30,000은 각 10장으로 명식, 성격, 일, 재물, 사랑, 가족, 건강 리듬, 대운, 세운, 선택·편지를 다룬다. 초융합 50,000은 v3에서 6체계 기본·심화, 8분야, 종합과 실행을 구분한다. | 인생 총운은 명식에서 장별 근거를 추린다. 계산된 시기와 실천 계획을 구분하고, 장 수가 많은 상품을 더 깊다고 소개하기 전에 근거의 차이를 대조한다. | `worker/lib/saju-ai-counsel.js:35-45`, `worker/routes/fortune.js:378,707`, `worker/routes/life-book-ai.js:149-159,211-221,1538`, `worker/lib/life-book-counsel.js:60,78`, `lib/fusion-premium-report.js:22-48`, `worker/lib/fusion-fortune-prompt.js:804`, P 345·347·353·409 |
| 재물 | 영냥이 사주 리포트 v7은 연어·광어 15,000·20,000에서 돈이 모이고 새는 길을 한 장으로, 참치 30,000에서 정재·편재를 따로 읽는다. 신년운세 30,000의 재물·수입, 초융합 50,000의 재물 장도 있다. | 십성 분포와 자리, 식상생재·군겁쟁재 등 패턴이 있다. 자미는 재백·복덕·전택, 베다는 2·11하우스, 서양은 2·8하우스가 근거다. 재고·탐재괴인·다나 요가를 같은 질문에 모두 보내는 경로는 미확인이다. 투자 시점·수익률 약속은 제외한다. | `worker/yeongnyangi/fortune/reading-v7.ts:72-74,108,135-136,159`, `lib/saju/ten-god-patterns.mjs:16-26`, `worker/routes/ziwei-ai.js:204`, `worker/routes/new-year-ai.js:206`, `worker/lib/fusion-fortune-prompt.js:1004`, P 216·374·409 |
| 부동산 | 사주 5,000은 질문에 따라 문서운을 붙인다. 영냥이 자미 v7은 연어의 재물 장에서 전택궁을 참조하고 광어·참치는 집과 자산을 별도 장으로 읽는다. 자미 심층 30,000에는 전택궁 장이 있다. | 원국·대운·세운·월운의 정인·편인과 합을 구별한다. 자미는 매수·매도·계약·이전 네 상황을 구별하고 생시·전택궁이 없으면 보류한다. 청약은 매수 쪽이다. 공동명의·상속·증여 전용 분기와 대출·등기·세금 확인 문구의 전 경로 적용은 미확인이다. | `worker/lib/saju-ai-counsel.js:158-165,206`, `worker/lib/saju-document-luck.js:4-6,32-83`, `worker/lib/ziwei-property-evidence.js:10-22,37-43`, `worker/routes/ziwei-ai.js:1599-1602`, `worker/lib/ziwei-deep-report-prompt.mjs:136-137,358-361`, `worker/yeongnyangi/fortune/reading-v7.ts:108-109`, P 216·353·397 |
| 연애 | 찻집 5,000·7,000은 3·5카드. 연애 비책 30,000은 타고난 성향을 더한 7묶음. 인연의 서 개인 30,000은 기질·배우자상·끌림·표현·갈등·회복·시기·마무리 등 20장이다. | 비책은 현재 관계와 질문, 명식·궁합을 받는다. 영냥이 사주는 식상·도화·홍염을, 베다는 금성과 5하우스를 참조한다. 성별·상대 조건을 입력보다 확대하는 문장 여부, 성인 주제의 기존 열람 조건은 추가 대조 대상이다. | `worker/routes/fortune-tea-house.js:2433-2436,4006-4015`, `worker/lib/love-secret-ai-prompt.js:187-200,244-315,365-371,492`, `worker/lib/master-love-codex-prompt.mjs:55-230`, `worker/yeongnyangi/fortune/reading-v7.ts:67-70,132`, P 274·275·375·389 |
| 재회 | 행사 대상 정적 재회 타로와 유료 상담을 구분한다. 영냥이 10,000 질문 갈래에는 남은 마음·연락 조건·첫마디와 멈출 기준이 있다. 비책 30,000은 재회 조건과 타이밍, 인연의 서 30,000은 15장을 맡긴다. | 최근 대화와 확인된 행동을 우선하고, 거절·차단·반복 무응답에는 접촉을 권하지 않는 지침이 있다. 6~12개월의 두 사람 월별 근거, 폭력·통제 시 안전 우선과 추적·방문 금지의 상품별 적용은 미확인이다. 확률로 바꾸지 않는다. | `lib/payment/free-fortune-policy.mjs:77`, `worker/yeongnyangi/fortune/life-consultation.ts:64,163-165`, `worker/yeongnyangi/fortune/ask/question-editorial.ts:51-54`, `worker/lib/love-secret-ai-prompt.js:284-300`, `worker/lib/master-love-codex-prompt.mjs:184-186`, P 216·251·375·389 |
| 궁합 | 라이트 3,000은 브라우저 계산. 고급 사주 10,000은 총론·소통·신뢰·시기와 실천 4장. 숙요 전문가 30,000은 5부 15항목. 인연의 서 궁합 50,000은 양쪽 기질·일간·십성·보완·합충·명반·갈등·3년 흐름 등 20장이다. | 상대 정보가 부족하면 두 사람 비교 근거가 빠지는 경로가 있다. 생시 미상의 시주 추정 금지와 자미 명반의 한계를 구분한다. 시너스트리와 아슈타쿠타를 사주 궁합의 기본 항목으로 약속하지 않는다. | `worker/routes/compat-result-archive.js:98-102`, `worker/lib/saju-compat-premium-prompt.js:39-75,154`, `lib/sukuyo/sukuyo-compat-chapters.ts:13-18`, `worker/routes/sukuyo-compatibility-ai.js:1369`, `worker/lib/master-love-codex-compat-prompt.mjs:42-265,567`, P 286·377·380·390 |
| 결혼 | 영냥이 질문 10,000은 함께 맞출 돈·생활·가족의 거리와 준비 대화가 중심이다. v7 사주·자미·베다 15,000부터 배우자 자리가 있다. 베다 참치 30,000은 나밤샤(D9)를 별도로 읽는다. 개인·궁합 인연의 서는 각각 16장이 결혼 주제다. | 일지와 합충, 부부궁, 베다 7하우스는 각 체계의 근거다. 상대 자료가 없을 때는 본인이 점검할 생활 조건을 남긴다. 결혼 연도 확정이나 이혼 예언은 피한다. | `worker/yeongnyangi/fortune/life-consultation.ts:65`, `worker/yeongnyangi/fortune/ask/question-editorial.ts:12,49`, `worker/yeongnyangi/fortune/reading-v7.ts:71,107,133-134`, `worker/lib/master-love-codex-prompt.mjs:193`, `worker/lib/master-love-codex-compat-prompt.mjs:218`, P 216·389·390 |
| 학업 | 본인 질문 10,000은 학습 방식·실수·시험 준비. 사주 v7 광어 20,000은 배움, 참치 30,000은 정인·편인을 구분한다. 부모용 네오 진로 지도 30,000은 사주, 자미, 적성, 분야·전공, 공부, 환경, 대운, 연도별 과제, 부모 역할, 성장 계획, 편지 11장이다. | 진로 지도는 전통 근거와 아이 관찰을 구별하고 생년·시각·장소 등 원자료를 거른다. 본인용의 집중 시간·슬럼프·시험 월별 근거는 별도 확인한다. 합격 단정이나 아이의 서열화는 제외한다. | `worker/yeongnyangi/fortune/ask/question-editorial.ts:18`, `worker/yeongnyangi/fortune/reading-v7.ts:78-80`, `lib/neo-education/product.mjs:6`, `lib/neo-education/report.mjs:42-54`, `worker/neo-education/generation.ts:45-54,84-103`, P 216 |
| 직업·이직·사업 | 질문 10,000에서는 적성·이직·사업을 구분한다. 자미 v7 참치 30,000은 사업운이 별도 장이다. 네오 작전실 30,000은 첫 작전 14묶음, 현실 점검 후 수정 작전 8묶음이다. | 자미는 재백·자녀·전택·관록과 궁간 비화를 본다. 네오는 계산 요약 중 허용한 근거만 장별로 추린다. 사업 단계·고정비·고객 조건과 퇴사 전 확인 사항을 분리한다. 두 작전이 한 번에 나오는 것처럼 합산하지 않는다. | `worker/yeongnyangi/fortune/ask/question-editorial.ts:14-16,56-58`, `worker/yeongnyangi/fortune/reading-v7.ts:110-112`, `worker/routes/ziwei-ai.js:1487-1492`, `worker/lib/neo-operation-room-basis.js:346-371`, `worker/lib/neo-operation-room-prompt.js:1012,1408,1524-1540`, P 216·349 |
| 그 밖 | 신년운세 30,000은 성향·총운·재물·일·애정과 대인관계·12개월·건강의 7묶음. 흑월 50,000은 v3·v4 기준 27장에 월별 12장이 포함된다. 작명 30,000은 이름 카드와 본문 8장이다. | 신년은 해당 연도, 흑월은 위험 신호와 대응을 구분한다. 건강은 활동·휴식만 다룬다. 작명은 후보 비교와 선택에 맞추고 월별 운세를 일괄 삽입하지 않는다. | `worker/routes/new-year-ai.js:173-295,2108`, `worker/lib/new-year-counsel.js:97,164`, `worker/lib/heukwol-report.js:401-426,788-801`, `worker/routes/naming-prompt.js:664`, `worker/lib/naming-report-delivery.js:47,80`, P 350·374·418 |

### 가격대에 따라 달라지는 목차

영냥이는 **질문 상담과 메뉴별 리포트가 서로 다른 목차**를 쓴다. 신규 일반 질문은 아래 순서로 읽는다. 저장된 주문은 시작할 때 저장한 목차를 그대로 사용한다. `docs/context/yeongnyangi-question-consultation.md:6-10`과 `worker/yeongnyangi/fortune/life-consultation.ts:157-179`에서 이 경계를 확인했다.

| 웹 단건 등록가 | 질문 상담 본문 / 타로 | 등급별로 늘어나는 내용 | 근거 |
|---|---|---|---|
| 고등어 10,000 | 7장 / 6장 | 기질, 답과 근거, 일·돈·관계, 현재 흐름, 첫 행동. 질문 갈래가 적용되면 일·돈·관계를 해당 고민의 세 장으로 교체한다. 타로는 현재 흐름을 별도 장으로 두지 않는다. | `worker/yeongnyangi/fortune/life-consultation.ts:18-25,56-74,99,113-117,163-166`, P 216 |
| 연어 15,000 | 12장 / 11장 | 정서, 가족, 협력, 학습, 선택지 비교. 올해 월별 흐름은 근거가 있는 범위만 쓴다. | `worker/yeongnyangi/fortune/life-consultation.ts:27-34,113-117`, `worker/yeongnyangi/fortune/question-tier.ts:66`, P 216 |
| 광어 20,000 | 16장 / 15장 | 돈·시간·관계의 충돌, 대화, 감수할 부담과 한계, 판단을 바꿀 신호. | `worker/yeongnyangi/fortune/life-consultation.ts:35-41,113-117`, `worker/yeongnyangi/fortune/question-tier.ts:17-21`, P 216 |
| 참치 30,000 | 24장 / 24장 | 반복 패턴, 수입·지출, 파트너 합의, 회복, 전환, 12개월 계획, 재점검. 월별 근거가 없는 달은 계획으로 구분한다. 타로는 직업 성장 장을 유지한다. | `worker/yeongnyangi/fortune/life-consultation.ts:42-53,113-117`, `worker/yeongnyangi/fortune/question-tier.ts:22-27`, P 216 |
| 모둠 50,000 / 오마카세 70,000 | 35장 / 45장 | 두 체계 또는 여섯 체계별로 고유 구조와 다른 해석의 조건을 나누고 공통점·차이를 비교한다. 오마카세에는 엇갈린 판단을 확인하는 장이 더 있다. 메인 초융합과 구분한다. | `worker/yeongnyangi/fortune/life-consultation.ts:167-174`, `docs/context/yeongnyangi-question-consultation.md:8`, P 218-222·409 |
| 찻집 사주 10,000 / 공동 15,000 | 전문판 5개 / 공동판 8개 주제 | 일·돈·연애·가족·회복에 공동판은 연이의 시선, 네오의 전략, 30일 실행 계획을 더한다. 사주·숙요 궁합은 각 10,000으로 별도 경로다. | `worker/lib/tea-saju-specialist.js:5-20`, `worker/routes/fortune-tea-house.js:1207,3876,3996-4026`, P 276-279 |
| 별 체계 질문 5,000 / 전문가 30,000 | 질문 AI 10개 제목 / 전문가별 상이 | 질문 AI는 답·기질·현재·강점·관계·일과 돈·주의·변화·행동·마무리. 전문가 경로는 자미 6부 19항목 또는 심층 15장, 서양 6묶음, 베다 4묶음, 나크샤트라 9항목으로 구성된다. | `worker/lib/feature-question-delivery.js:24-35,171`, `lib/ziwei/ziwei-ai-chapters.ts:17-25`, `worker/routes/ziwei-ai.js:1583`, `worker/lib/ziwei-deep-report-prompt.mjs:49`, `worker/routes/astrology-ai.js:1025,1229`, `worker/routes/vedic-ai.js:95-105,1101`, `worker/lib/nakshatra-ai-prompt.js:24`, P 244·297·348·354-357·391·397 |
| 별도 상담 | 제품별 | 5,000 휴먼 디자인은 18장, 운명의 지도 심층은 10항목. 30,000 운명의 업은 v1의 15장에 v2 기질 장을 앞세운다. 네오 이메일은 v4 질문별 30,000에 자미 추가와 원국·명반 해석을 각 20,000씩 선택한다. 자동 작전실과 구분한다. | `lib/human-design/report-sections.js:10`, `worker/lib/human-design-report-prompt.js:42,175`, `worker/lib/destiny-compass-report-contract.js:50,367`, `worker/routes/karma-destiny-ai.js:171,431-445,1120`, `lib/neo-consultation/contract.js:15,36-45`, P 305·309·352·398 |

**리포트 v7의 연어·광어·참치 순 장 수**는 사주 8·13·28, 자미 8·13·21, 베다 8·13·23, 서양 8·10·12, 숙요 6·8·10, 타로 연애 5·7·9, 타로 선택 4·5·6이다. `worker/yeongnyangi/fortune/reading-v7.ts:63-213,239-247,269-294`의 각 항목에 붙은 등급 문자 s·f·t를 TypeScript 구문 트리로 집계했다. 대상 조건을 충족한 주문의 기본 목차 수이며 개별 주문별 변형과 보관함 결과는 미확인이다.

### 계산값이 지시문에 도달하는 조건

영냥이 첫 질문에서는 아래 필드 중 계산에 성공하고 등급·생시·질문 분류·요청 기간을 통과한 사실만 보낸다. 최종 입력은 사실의 ID·이름·값·출처·대상과 시기의 시작·끝·시간 단위다. 리포트 v7은 장에서 새로 풀이할 근거와 짧게 참조할 근거를 분리한다. **해석 금지는 전송 누락과 구분**했다. `worker/yeongnyangi/fortune/ask/packet.ts:105-147,206-209`, `worker/yeongnyangi/fortune/ask/prompt.ts:34-79`, `worker/yeongnyangi/fortune/reading-v7-prompt.ts:31-33,128`, `worker/yeongnyangi/providers/chapter.ts:333,735,776-816` 참조.

| 체계 | 첫 질문에 담을 수 있는 계산값 | 빠지는 값 또는 해석 제한 | 근거 |
|---|---|---|---|
| 사주 | `pillars`, `dayMaster`, `pillarDetails`, `fiveElements`, `tenGodsByPillar`, `natalInteractions`, `romanceTiming`, `yearlyLuck`, `monthlyLuck`. 계약에 따라 `sajuJudgement`를 더한다. | 생시 미상은 시주와 시각 의존 자료를 제외한다. 이 경로의 참치·모둠·오마카세 외에는 용신·종격·대운 층을 거른다. 신살은 성립 패턴·원국 작용에 연결해 보조로 쓴다. | `worker/yeongnyangi/fortune/ask/packet.ts:13-15,33-47,106,124-129,176-183`, `worker/yeongnyangi/fortune/saju/judgement.ts:9-11,98-115` |
| 자미두수 | `lifePalace`, `bodyPalace`, `palaces`, `yearlyLuck`, `businessBasis`와 등급별 `fourTransformations`, `sanFangSiZheng`. | 유년에 복사된 생년 `transformations`를 제거한다. 전택궁 특별 해석은 별도 표를 대조한다. 자미 단독 신규 입력에서 생시를 받는 조건과 결제 후 이어보기를 구분한다. | `worker/yeongnyangi/fortune/ask/packet.ts:16,33,148-158`, `worker/lib/ziwei-property-evidence.js:35-43`, `docs/context/trait-first.md:185-192` |
| 서양 점성술 | `planets`, `ascendant`, `midheaven`, `houseCusps`, `houseRulers`, `aspects`, `transits`, `synastry`. | 트랜짓은 첫 질문 허용 목록에 있으나 v7 리포트에서는 트랜짓·프로그레션 풀이를 금지한다. 생시 미상 성향 프로필은 상승점·하우스·달의 각을 제외한다. | `worker/yeongnyangi/fortune/ask/packet.ts:17,136-142`, `worker/yeongnyangi/fortune/reading-v7.ts:225-231`, `worker/lib/trait-profile/western-profile.js:3-4` |
| 베다 | `lagna`, `moonNakshatra`, `grahas`, `bhavas`, `ashtakuta`와 등급별 `dashaPeriods`, `divisionalCharts`, `yogas`. | `dashaPeriods`가 있으면 중복 다샤를 제거한다. 정밀도 확인이 없는 트랜짓은 제외한다. 전문가 차트에서 보낸 요가도 축약된 성향 입력에서 재판정하지 않는다. | `worker/yeongnyangi/fortune/ask/packet.ts:18-19,127-135`, `worker/routes/vedic-ai.js:906-922`, `worker/lib/consultation-trait-source.js:37-46` |
| 숙요 | `personA`, `personB`, `forwardDistance`, `reverseDistance`, `distanceLabel`, `relation`. | 상대 정보·시간 확인이 안 된 첫 질문은 관계 자료가 빠질 수 있다. 성향 프로필은 음력 월숙표에서 정한 본명숙만 쓴다. 시각을 묻지 않는 다른 경로로 이 조건을 확대하지 않는다. | `worker/yeongnyangi/fortune/ask/packet.ts:20,130-142`, `worker/lib/consultation-trait-source.js:25-26`, `docs/context/trait-first.md:161-164` |
| 타로 | `spreadId`, `cards`. 카드 코드·정역·자리로 질문자 자신의 현재 태도를 읽는다. | 첫 질문 허용 목록에는 점수·요약이 없다. 중복·미등록 카드나 본인 자리가 없으면 태도 프로필을 생략한다. 생애 기질·상대 속마음을 확정하지 않는다. | `worker/yeongnyangi/fortune/ask/packet.ts:21,34`, `worker/lib/trait-profile/tarot-profile.js:22-42`, `worker/yeongnyangi/fortune/tarot/consultation-contract.ts:38` |
| 공통·예외 | 생년 등 원자료는 영냥이 해설용 정제 함수를 지난다. 운명 상담은 체계별로 정한 요약·근거 필드를 골라 쓴다. 휴먼 디자인 성향은 `type`, `authority`, `profile`로 만든다. | 원차트 전체 전달을 전제할 수 없다. 휴먼 디자인의 타입·내적 권위 또는 프로필 조합이 없으면 해당 성향을 생략한다. | `worker/yeongnyangi/fortune/shared/privacy.ts:4-18`, `worker/lib/guardian-fortune-prompt.js:71-80,163-175`, `worker/lib/trait-profile/human-design-profile.js:14-22` |

### 네오의 결정과 기존 해석 규칙

| 구분 | 5단계에서 지킬 기준 | 근거 |
|---|---|---|
| 결정 원문과 검토 중인 자료 | 직접 상담 말투와 첫 장의 계산 근거는 12월 16·17일 지시가 남아 있다. 성향 2판은 네오 검수 대기 표시가 있어 일괄 승인으로 간주하지 않는다. 실제 적용 상품과 한국어 조건은 별도다. | `docs/handoff/consultation-voice-overhaul-2026-12-15.md:74-94`, `docs/context/consultation-voice.md:37,43`, `docs/context/trait-kb-review.md:2-13`, `worker/lib/engine-rollout.js:32`, `worker/lib/consultation-trait-pack.js:18` |
| 사주·찻집 | 원국·오행·십성과 작용을 먼저 읽고 신살은 보조로 쓴다. 대운 점수와 연운 배지에 서로 다른 결정이 있다. 용신·희신은 도움을 주는 손님, 기신·구신은 부담을 주는 손님으로 다루되 사람을 낙인찍지 않는다. 미제공은 한신과 구별한다. | `docs/design/saju-natal-core-rule-profile.md:17,180`, `docs/design/saju-daewun-interpretation-contract.md:33-45`, `worker/lib/saju-temperament.js:6-10`, `lib/fortune-tea-house/saju-guest-prompt.js:19-23` |
| 네오 상담별 차이 | 작전실은 주제별 체계와 근거 범위를 제한한다. 진로 지도는 아이 표현과 부모 기대를 구분한다. 이메일 상담의 부동산 질문에는 문서운·전택궁·거래 조건을 따로 다루는 목차와 월별 자료가 있다. 세 경로의 해석을 서로 자동 이식하지 않는다. | `worker/lib/neo-operation-room-prompt.js:76,109-145`, `docs/neo-education/CURATION_AND_REPORT.md:17-23,54`, `docs/context/neo-briefing.md:1-3`, `lib/neo-consultation/briefing.mjs:22-26`, `lib/neo-consultation/document-months.mjs:7` |
| 과거 경험 보정 | 동의·본인 프로필·저장 시점의 자료 버전이 맞는 경로만 경험을 붙인다. 버전이 바뀌거나 보정할 자료가 없으면 빠진다. 과거 단정 교정은 연도·분야·반대 체감이 맞는 경우로 좁다. 모든 상담에서 모순이 사라진다는 보장은 없다. | `docs/context/life-calibration.md:48-61`, `worker/lib/consultation-life-history.js:4-9,21-26` |
| 세계관·외부 원고 | 웹소설 장면과 연이의 명식은 설정집과 산출 근거를 함께 본다. 빌드 폴더의 제목 검색에서는 작가가 네오로 확인되는 별도 해석 지시서·블로그 원고를 찾지 못했다. 본문 전수 확인과 저자 확인은 남는다. | `docs/webnovel_review/SAJU_SERIES_BIBLE.md:1-11`, `docs/webnovel_review/vn-divination-facts.md:1-16`, `rg --files D:\CodeDestiny-Build -g '!**/TightSaju-UX-Research/**' -g '*.{md,txt,pdf,docx,hwp,hwpx}'`에서 해석·명리·부동산·학업·십성·오행·용신·네오 관련 파일명 대조 |

**우선 검증할 연결 두 곳**

1. 영냥이의 16개 고민별 규칙은 `worker/yeongnyangi/fortune/ask/judgement-rules.ts:19-35,43-52`에 있다. `git grep -n -E '(judgementFocus|judgement-rules|JUDGEMENT_RULES)' HEAD -- worker lib app src js`에서 정의 파일 외 직접 참조는 0건이다. 테스트는 `__tests__/ui/yeongnyangi-saju-judgement.test.mjs:112-115`에 있다. 실제 질문은 `worker/yeongnyangi/fortune/ask/question-editorial.ts:29-58`, `worker/yeongnyangi/fortune/counsel-purpose.ts:39-47`, `worker/yeongnyangi/fortune/ask/prompt.ts:34-79`를 거친다. 사주 판단값 자체는 전달되는 경로가 있으므로 **규칙표의 우선순위와 금지 문장이 최종 지시문에 어떻게 반영되는지** 모의 입력으로 먼저 비교한다.
2. 지시서의 월별 12~24개월 비교안은 기존 `worker/yeongnyangi/fortune/ask/prompt.ts:87-88`의 근거 해상도 제한과 함께 검토한다. 연도 단위 자료로 월별 길흉을 채우지 않는다. 5단계에서 계산된 기간, 조언만 가능한 기간, 근거가 없어 보류한 기간을 구분하고 새 규칙·소요 호출 수·비용은 승인 전에 별도로 제시한다. `docs/context/ai-and-db.md:104-115,164-170`의 생성·전달 경로와 기존 주문은 보존한다.

## 4-6. 네 서비스의 공개 화면

2026-12-23에 각 홈과 대표 상품 하나를 열어 390×844 화면을 기록했다. 입력을 제출하거나 로그인·결제를 하지 않았다. 앞서 확보한 실제 단말 관찰은 `D:\CodeDestiny-Build\TightSaju-UX-Research\runs\2026-12-21-ea615809\01-reference-audit.md:1-10`의 타이트사주 필터와 카드 비교에만 활용했다. 앱과 공개 웹이 같은 화면이라고 전제하지 않았다.

| 서비스·대표 화면 | 처음 보이는 것과 가격 | 입력·무료 경계 | 미리보기·웹툰·결과·후기·고지 | 관찰 근거 |
|---|---|---|---|---|
| [타이트사주](https://www.sajutight.me/) · [연애사주](https://www.sajutight.me/products/mzpian) | 검은 배경에 주제 탭과 큰 인물 포스터. 처음에는 가입 쿠폰과 로그인 안내가 아래를 덮었다. 쿠폰 액수로 상품가를 유추하지 않았다. | 이야기 건너뛰기 뒤 생년월일, 양력·음력을 확인했다. 전체 단계·유료 전환·구매 조건은 미확인. | 첫 장면의 인물과 질문 하나, 선택 대사와 건너뛰기. 상품 소개에 작성일과 일부 가린 이름의 후기·더 보기. 결과 본문은 미확인. | `화면/p1-home.png`, `p1-mobile.png`, `p1-next.png`, `p1-after-skip.png` |
| [청월당](https://cheongwoldang.com/) · [평생사주](https://cheongwoldang.com/b/bluemoonladysaju2027) | 흰 바탕의 분야 탭과 순위 포스터. 하단 행사 안내를 닫고 진입했다. 첫 상품 화면에서 가격을 확인하지 못했다. | 시작 후 이름을 묻는 1/8 화면까지 확인했다. 나머지 7단계와 유료 경계는 미확인. | 표지의 인물이 책을 든 채 첫 질문으로 이어진다. 단일 화면 아래 입력·다음 행동을 둔다. 홈에 상품과 연결한 후기. 완성 결과의 컷 수와 결제 전 고지는 미확인. | `화면/p2-home.png`, `p2-mobile.png`, `p2-next.png` |
| [사주아이](https://saju-kid.com/) · 990원 사주 | 뽑기 기계와 로그인 안내, 2열 동물 카드. 카드에 원화 상품명과 별도 단위 아이콘을 함께 표시한다. | 상품 선택 즉시 로그인 방법을 묻는다. 개인 정보 입력과 무료 범위·실제 승인 금액은 미확인. | 홈에서 글 후기를 볼 수 있었다. 이어 볼 상품명을 로그인 화면에 다시 표시했다. 이후 미리보기·웹툰·결과·고지는 미확인. | `화면/p3-home.png`, `p3-mobile.png` |
| [도화서원](https://dohwasewon.com/) · [신년사주](https://dohwasewon.com/product/newyear-saju/) | 어두운 탭과 인물 포스터. 상세에서 기본 풀이와 2~5화 11,200원을 나눠 표시했다. 관찰일 화면의 가격이다. | [입력](https://dohwasewon.com/newyear-saju?view=input#dohwa-input)은 1/9, 이름·별명 선택 사항. 안내에서 생년월일·성별과 시간 모름 가능 여부를 알린다. | 사진 수업의 빈자리로 시작해 웹툰·띠 체험·풀이 예시·목차와 가격을 골라 본다. 전편 신청 후 1화를 읽고 결정한다는 안내, 하단 취소·환불 링크 확인. 실제 유료 결과와 후기 검증은 미확인. | `화면/p4-home.png`, `p4-mobile.png`, `p4-stage.png`, `p4-next.png` |

**적용 제안**

1. 홈에서는 두 캐릭터가 무엇을 해 주는지와 시작 행동이 함께 보여야 한다. ‘재회’처럼 구체적인 고민을 누르면 같은 검색어를 다시 입력하지 않아도 되어야 한다. 모션·행사 안내가 먼저 선택을 가리지 않게 한다.
2. 상세에서는 고민 한 장면 → 담당자의 첫 질문 → 실제 결과에서 볼 판단 근거 한 가지 → 시작 행동 순으로 잇는다. 기존 소개 웹툰 6~8컷은 새 지시의 6~10컷에도 맞는다. 첫 시안은 이 공통 범위로 잡는다. `docs/prompts/2026-12-22-master-webtoon.md:19,47-48`, `docs/prompts/2026-12-22-master-completion.md:203-209`
3. 결과는 한 문장 요약과 다음 행동을 먼저 보여 주고, 장별 근거와 해석을 펼친다. 무료·추가 결제의 경계는 실제 상품별 권한에 맞춘다. 타사 가격, 가입 혜택, 타사 후기 문장과 인물은 차용하지 않는다. 공표된 고객 통계나 특허 주장도 직접 관찰한 사실에 합산하지 않았다.

## 4-7. 변경 후보와 승인할 결정

### 다음 단계별로 볼 파일

모두 **후보**다. 이 진단으로 제품 코드 변경을 승인한 것은 아니다. 경로와 행은 위 소스 기준이다.

| 트랙 | 우선 검토할 위치 | 충돌과 검증 기준 |
|---|---|---|
| E · 1차 문구표, 2차 반영 | `lib/marketing/home-draw-copy.mjs:12-21`, `lib/marketing/trust-record.mjs:1-13`, `app/components/HomeGateSearch.jsx:4-14,40-60`, `lib/cms/live-pages.mjs:62` | 197행을 같은 상품·기존 주소·하위 기능으로 나누고 약속마다 실제 장과 동작을 붙인다. 키·원문·카드·잠금·로딩·오류를 분리한다. 공개 기록과 고지, 지정된 네오·컷씬 문구는 임의 변경하지 않는다. |
| A · 14초 오프닝 | `app/page.js:106-122`, `app/components/HomeLandingSections.tsx:127-149`, `app/components/home-landing.module.css:162`. 기존 셸은 `index.html:606-610,5191-5209,8056-8121`에서 대조 | 부트 베일을 재생기로 쓰면 진입·초점·결제 복귀가 충돌한다. 선택 재생으로 설계하고 C3·C4·C6 승인 후 진행한다. 제목과 본문, 동작 줄이기, 무음, 닫기와 다시 보기 검수. |
| B · 대표 그림 | `scripts/images/build-poster-variants.mjs:4,44-45`, `lib/catalog/service-discovery.mjs:84-90`, `app/components/ExploreArtwork.jsx:9-22`, `lib/brand/consultation-webtoons.mjs:3-18` | 배포된 포스터 폭은 1024까지다. 승인 전에 1080으로 일괄 변환하지 않는다. 썸네일 40KB·카드 120KB는 제안 목표다. 새 이름과 작은 대체 이미지부터 검증한다. 기존 원본과 주문 기록은 보존한다. |
| C · 상세·후기·웹툰 | `app/components/FortuneCard.jsx:9`, `app/components/HomePublicReviews.tsx:8-16`, `js/public-reviews.mjs:14-19,31-47`, `app/components/webtoon/CutReader.tsx:56`, `app/consultations/[slug]/_flow-v2/FlowV2ProductScreen.tsx` | 모바일 360·390·768·1440과 데스크톱 960에서 버튼 위치, 중복 질문, 후기 출처와 구매 인증을 확인한다. 공개 동의·증빙이 다른 후기를 상품별로 한데 섞지 않는다. 셸의 조건부 카드 템플릿은 딥링크 우선순위 때문에 유지한다. `docs/handoff/discovery-ux-2026-12.md:33-35` |
| D · 해석 | `worker/yeongnyangi/fortune/ask/judgement-rules.ts:19-52`, `worker/yeongnyangi/fortune/ask/prompt.ts:87-88`, `worker/lib/neo-operation-room-prompt.js:76`, `docs/context/life-calibration.md:48-61` | 규칙의 선언과 전달을 먼저 분리한다. 명식, 상담 주제, 근거 기간, 동의에 맞는 필드를 모의 입력으로 확인한다. 의미가 달라지는 보강과 유료 호출은 별도 승인한다. |
| 통합 검증 | `docs/context/seo-and-adsense.md:7-12`, `docs/prompts/2026-12-22-master-completion.md:360-382`, `apps/toss/package.json:10`, `package.json:518-528` | 실제 변경 후 무료 결과와 결제 직전까지의 누름 수·시간을 비교한다. 검색 본문·제목·대표 주소·언어 링크·사이트맵·공유 이미지·광고 적합성을 보존한다. 이번 문서 변경은 공개 라우트에 영향이 없다. |

### 음악 후보

기준은 `D:\CodeDestiny-Build\music-release\2026-11-17-site-wav-catalog\masters\꽃돼지 연이 1집`이다. 원본은 모두 48kHz·16비트·스테레오다. 1초 단위로 양 채널 표본의 제곱평균제곱근을 구하고 최대 진폭 기준 데시벨로 환산했다. 곡의 시작이 MV의 편집 지점과 같다고 가정하지 않았다. 이번에는 음원을 자르거나 합성하지 않았다.

| 순위 | 후보 | 추천 이유·주의점 | 근거 |
|---|---|---|---|
| 1 | 달빛 운명여행 main title | MV와 곡의 정체성이 이어진다. 원본 첫 1초는 약 −29dBFS, 13~14초는 −22dBFS라 문이 열리는 쪽으로 강약을 맞춰 볼 수 있다. 가사가 고정 문구를 가리지 않는 구간을 먼저 찾는다. | `app/music/_data/musicManifest.ts:150`, `달빛-게임오프닝/참조목록.json:10-11`, 원본 WAV 246.52초 |
| 2 | 달빛 운명여행 remix ver | 같은 제목의 다른 편곡이다. 첫 1초 −27dBFS, 4~5초 −21dBFS라 C3 앞발 동작을 강조하는 대조안으로 적합하다. C4의 여백을 해치면 제외한다. | `app/music/_data/musicManifest.ts:151`, 원본 WAV 289.60초 |
| 3 | Moonlight Daydream | 별도 곡이다. 첫 1초 −27dBFS, 11~12초 −18dBFS여서 정원 공개에 무게를 주는 후보로 비교할 수 있다. 끝부분은 홈을 읽는 데 방해되지 않도록 낮춘다. | `app/music/_data/musicManifest.ts:144`, 원본 WAV 266.12초 |

기본은 무음이며 소리는 사용자가 선택한다. 공개 재생과 재편집 권한, 구간의 보컬·박자와 장면 일치는 제작 전에 확인한다.

### 다른 작업과의 경계

- **결제·출시.** FLOW_V2의 다음 단계는 검증·단계적 출시다. Play·토스·휴먼디자인·관상은 기존 검토와 제출 순서를 따르며 이 계획에서 재제출하지 않는다. `docs/handoff/flow-v2-payment-redesign-2026-12-19.md:1-5`, `docs/handoff/app-release-toss-android-2026-12-13.md:1-5`, `docs/handoff/yeoni-mayi-toss-2026-12-18.md:1-5`, `docs/handoff/toss-human-design-design-2026-12-19.md:1-5`
- **해석.** 성향 분석 측정과 인연 도감 점수 정리는 별도 작업이다. 기존 결과의 확정 근거와 과거 경험 보정 동의를 건드리지 않는다. `docs/handoff/trait-first-upgrade.md:1-5`, `docs/handoff/innate-temperament-followups-2026-12-19.md:1-5`, `docs/context/trait-first.md:1-12`
- **저장소.** 원문의 트랙별 PR·폐기 폴더 요구는 프로젝트 전달 원칙과 Q3 결정에 따라 적용하지 않는다. 루트의 기존 5개 수정과 다른 작업의 기록을 보존한다. 작업 기준은 최신 원격 main에서 분리한 워크트리다. `AGENTS.md:17-29`
- **변경 금지.** 이용권·월정석·단건 결제 및 기존 해제 순서, 가격·지급 조건, 인증·API·DB·라우팅, 6개 계산 엔진, `calculateLocalResult`, KASI의 시간대 처리, `normalizeSaju.ts`, 환경·잠금 파일, 원본 그림, 로고·아이콘은 그대로 둔다. 운영 R2·KV·DB의 값 조회와 삭제, 실결제, 유료 생성, 운영 배포는 하지 않았다. `docs/prompts/2026-12-22-master-completion.md:18-41`

### 당시 검토한 질문과 채택한 추천안

2026-12-23 이후 추천 기준을 따른다. 엔딩은 사용자의 최신 수정 요청을 우선한다.

1. **문구의 방향과 수위** — [197개 항목의 세 안과 결과 근거](../copy-audit/2026-12-23/promises.md)를 기준으로 웹은 중간안을 중심에 두고, 구체적인 장면이 있는 곳만 과감하게, 앱은 한 단계 낮게 쓸까? 081번 찻집 사주 공동 상담과 173번 극T의 분류 차이는 [1단계 예외 기록](../copy-audit/2026-12-23/README.md)을 우선한다.
2. **2단계 전** — 14초 연출을 원할 때만 여는 방식으로 할까? 추천은 무음·선택 재생, 첫 프레임부터 건너뛰기다. 지정 문구 세 개는 보존하고 별도 원문이 없는 신뢰 문구와 버튼은 현행 출처를 유지한다.
3. **3단계 전** — 영냥이는 공식 흰 장모 외형으로 두고, 흑월 기존 상품에는 일식·책 상징을 남길까? 신규 대표 이미지에서 흑월과 아기 사자를 제외하며 기존 기록과 소장품은 보존하는 안을 권한다.
4. **4단계 전** — 비회원 이용을 확대할 기능과 후기 인증 표시 범위를 각각 정할까? 우선 기존 로그인·구매 권한은 그대로 두고 입력 가능한 화면과 결과에 계정이 필요한 화면을 구별한다. 기능별 필터와 구매 인증은 근거가 있는 항목에만 쓴다.
5. **5단계 전** — 월별 근거가 실제 제공되는 상품에만 월별 챕터를 넣을까? 연 단위 신호를 월별 사건으로 늘리지 않는 안을 권한다. 모의 검증 뒤 실호출 필요 건수와 비용을 별도로 산정한다.

### 단계 기록

- [x] Q1~Q4 반영, 이전 탐색 작업과 남은 범위 구분
- [x] 진입·결제 경계, 10열 기능표, 인물·이미지·상담 근거 대조
- [x] 네 서비스 공개 화면, 홈 성능 15회, 음악 3곡과 MV 기반 6컷 제안
- [x] 1단계 한국어·다국어 원장, [말투 한 장](../copy-audit/2026-12-23/brand-voice.md), [탐색 69행](../copy-audit/2026-12-23/catalog.md), [화면별 대조](../copy-audit/2026-12-23/screens.md), 한 줄 591안 작성. 웹 중간안이 기준이며 실제 적용은 6단계
- [x] 2단계 기준 그림 3장과 무음 초안 승인, 음향·건너뛰기·웹 홈 연결 및 로컬 검증
- [x] 3단계 홈 검색·탐색 69장 반영과 기존 이미지의 보존 여부 검토
- [ ] Claude Code가 오프닝 엔딩과 4~7단계를 중간 승인 없이 진행

### 1단계 검증과 전달 상태

2026-12-23 문서 작성 시점에 한국어 21,014키, 홈 69행, 문구 591개의 길이·중복·금지어·근거와 내부 링크를 검증했다. 같은 날 관련 테스트 24개, 문서 계약, 빠른 변경 검사가 통과했다. 기준 main `ba13bd79f2`에 [사업자 표기](https://github.com/rei1237/codedestiny/actions/runs/51261781928)와 [AI 호출 목록](https://github.com/rei1237/codedestiny/actions/runs/51261781976) 실패가 이미 있어 문서 전달을 보류했다. `31f7155aa0`의 CMS 색인에 사업자 표기 2건, `ad0c7d6438`의 `worker/routes/neo-consultations.js:111`에 목록 밖 호출 1건이 있다. 조사 범위 밖이라 수정하지 않았다.

전달을 재개할 때는 작업 워크트리의 `git status -sb`와 최신 원격 main을 먼저 비교한다. 1단계 문서 6개는 로컬 커밋 48c8bf4aec에 있다. 운영 배포·제출은 별도다.

### 2단계 승인과 웹 홈 검증

2026-12-23 사용자 승인 원문

> 세 장 승인하고 14초 무음 초안 진행

> 무음 초안 승인할게. 추천안대로 배경음악이랑 효과음 넣고 건너뛰기, 실제 홈 화면 연결과 성능 검증까지 진행해줘.

> ui 디자인이 좀 저퀄리티이니까 최고의 디자이너로서 이 부분 디자인을 좀 고급스럽게 개선해줘

> 서비스 디자인은 이 링크에 있는 비움의 미학을 살려서 진행해주면 좋겠다

[사용자가 제시한 디자인 기준](https://www.threads.com/@ux_superplanning/post/DhP1nijn3Z4)을 이후 서비스 화면에도 이어간다. 화면마다 주된 행동 하나에만 강조색을 쓴다. 장식과 반복 안내를 덜고, 여백과 글자 크기로 읽는 순서를 잡는다. 이번 적용 범위는 오프닝이다. 그림 안에 자막을 겹치지 않고 별도 공간에서 나눔명조로 읽게 했다. 초점을 돌려줄 수 있는 닫기·건너뛰기와 접근성 표시는 유지한다.

- 기준 그림은 C3 영냥이, C4 찻잔을 건네는 연이, C6 꽃핀과 초승달의 높이를 맞춘 정원이다. 무음 초안을 그대로 쓴 14초 검토본의 영상 스트림 해시를 대조했다. 24fps, 336프레임이다.
- 원곡 「달빛 운명여행 main title」 168.36초부터 13초를 0.925배로 편집했다. 반복되는 한 문장이 끝나도록 맞추고 13초부터 줄였다. 종이, 문고리, 앞발에 맞춘 한 번의 풍경, 찻잔 받침 순이다. 별도의 노래나 결제 혜택을 추가하지 않는다.
- 웹 전용 `HomeLandingSections`의 장식 한 곳을 ‘달빛 오프닝 보기’로 교체했다. 음소거로 시작한다. `MoonriseEntry`가 선택 후에만 `MoonrisePlayer`를 불러온다. 영상은 `/assets/moonrise/moonrise-v1.mp4`, 648×864, H.264와 AAC, 3,569,209바이트다. 세 자막과 대신 읽을 수 있는 이야기는 `lib/marketing/moonrise-copy.mjs`에 있다. 홈의 출처·고지·제목·카드 링크와 가격 정본은 유지한다.
- 처음부터 ‘바로 들어가기’, 일시정지, 소리 전환, 닫기, Esc와 뒤로 가기를 지원한다. 기존 `cd:service-entry:skip`, 데이터 절약 또는 동작 줄이기가 켜져 있으면 글이 먼저 열린다. 이 화면에서 재생을 선택하기 전까지 영상 주소를 지정하지 않는다. 마케팅 링크와 실제 홈 앵커를 허용하고, 복귀 중인 로그인·프로필·결제, 다른 창과 카드 선택이 먼저다.
- Android 웹 전용 제거·검증 목록에 전용 폴더를 함께 적었다. 토스는 기존 독립 빌드를 유지한다. 앱 제외 경계와 번들 제한 테스트 범위다. Android·토스 신버전 설치나 운영 배포를 하지 않았다.

#### 같은 웹 홈의 모바일 측정

기준 `48c8bf4aec`와 이 변경을 같은 작업 트리에서 `npm run fortune:build-data`, `node node_modules/next/dist/bin/next build`로 각각 정적 내보내기 했다. 로컬 `http://127.0.0.1:41623/`에 동일하게 Brotli 품질 5와 정적 캐시를 적용했다. 저장소 `perf:home`의 측정기에 같은 Chrome 프로필에서 `disableStorageReset: true`로 다시 여는 회차만 추가했다. 각 쌍은 새 프로필에서 시작한다. 열마다 5회 중앙값이며, LCP 시뮬레이션은 Lighthouse 모바일 기본 느린 4G 조건이다. 관측 시간은 로컬 환경에서 얻었다. `/version.json`, `/api/popular-services`가 없는 정적 환경이며 운영 지표와 직접 비교하지 않는다.

| 조건 | 점수 | LCP 시뮬레이션 | LCP 관측 | TBT | CLS | DOM 요소 | 영상 선요청 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 첫 방문 전 | 62 | 8,022ms | 453ms | 240ms | 0.001790 | 1,023 | 0 |
| 첫 방문 후 | 68 | 7,997ms | 301ms | 60ms | 0.001725 | 1,019 | 0 |
| 재방문 전 | 88 | 1,390ms | 464ms | 484ms | 0.001725 | 1,023 | 0 |
| 재방문 후 | 98 | 1,306ms | 278ms | 167ms | 0.001725 | 1,019 | 0 |

변경 전후 모두 LCP는 정원 배경이다. 첫 방문 LCP 시뮬레이션의 25ms 차이는 회차별 편차보다 작아 속도 개선으로 단정하지 않는다. 느린 4G에서는 여전히 약 8초다. 최종 10회에서 플레이어 JS, 전용 CSS, 명조체와 영상 선요청은 모두 0건이었다. 390px의 제목 위치는 전후 모두 위에서 309.84px이다. 초기 HTML에 제목과 본문, 두 서비스 링크가 있으며 DOM 요소는 4개 줄었다.

#### 전달과 남은 확인

Chrome에서 360×800, 390×844, 768×1024, 960×720, 1440×900 및 가로 844×390을 열었다. 여섯 화면에 가로·세로 넘침이 없고 재생 조작부의 최소 크기는 44×48px이다. 자막 대비 17.82대 1, 강조 버튼 13.08대 1, 시간 표시 9.82대 1을 계산했다. 13.49초에서 확인한 328프레임 중 누락은 0이다. Tab·Space·Enter, 소리, 일시정지와 재생, 건너뛰기, 닫기, Esc·뒤로, 자연 종료, 동작 줄이기 전환, 요청 차단과 초점 복귀를 확인했다. 두 서비스 카드의 목적지는 그대로다.

`npm run check:fast -- --plan`, `npm run check:fast`, `npm run typecheck`, `npm run perf:home`, 관련 Node 테스트 52개와 공용 자산 검사를 실행했다. 첫 변경 검사에서 홈 서명 차이를 확인했고 `npm run sitemap:generate`로 `config/sitemap-lastmod.json`의 `/` 서명 하나만 갱신했다. 1,122개 URL과 날짜는 유지했다. 재검사에서 결제·접근 검사 80개, Node 7,439개, Jest 10,011개가 통과하고 Node 7개와 Jest 1개가 제외됐다. CSS로 배경 스크롤을 잠근 최종 내보내기에서 사이트맵과 관련 테스트 52개를 다시 확인했다. Android 후처리 함수를 가상의 파일 목록에 적용해 영상 제거·프로필 이미지 유지를 확인했고 토스 소스 806개에서 이 영상 참조는 없었다.

기준 main `ba13bd79f2`에는 1단계에서 확인한 사업자 표기와 AI 호출 목록 검사 실패가 남아 있다. 해당 두 검사가 해결된 뒤 이 트리의 1·2단계 커밋을 함께 전달한다. 공개 전 음원의 재편집·공중 재생 권한, 실기기와 처음 보는 사람의 무자막·무음 이해도는 별도로 확인한다. 이후 승인과 담당 범위가 변경됐다. 아래 최신 기록을 따른다.

### 3단계 검색과 탐색 그림

2026-12-23 사용자 원문을 순서대로 기록한다.

> 승인할께 llm 품질 개선작업은 클로드에게 맡기고 싶으니까 인수인계해서 명령어 알려줘

> 나머지도 승인안해도 끝까지 진행시켜줘

> Claude는 LLM 품질 개선, Codex는 나머지 3~7단계 진행

> 토큰이 부족해질것 같으면 남은 단계도 클로드에게 인수인계할 수 있도록해줘 3단계까지는 니가 하고 나머지는 클로드가 하는게 낫겠다

> 그리고 달이 뜨면 문이 열립니다 영상이 나쁘지는 않은데 마무리가 약한데 환영하는 듯한 컷과 서비스 소개 느낌으로 알기 쉽게 누구나 나쁜 운을 좋게 바꾼다 이런 컨셉으로 가는게 좋겠다

> 그 작업도 그냥 클로드에게 넘길 수 있도록 인수인계 진행해줘

> 해상도가 깨지지 않게 잘해야해 좀 더 직관적이면 좋겠어 이미지들이

> 아 다른것보다도 사람 이미지가 들어가는 것들이 좀 아쉬워

**첫 행동** · Claude 전용 폴더 `D:\Development\codedestiny-worktrees\master-llm-20261223-171605`의 `docs/handoff/master-llm-quality-2026-12-23.md`를 읽고 엔딩 개편을 먼저 진행한다. 이 문서에서 더 전에 물었던 승인 질문을 반복하지 않는다. 4단계 화면과 동선, 5단계 분야별 LLM 품질, 6단계 문구 적용, 7단계 종합 검증과 전달이 이어진다. 0단계 인벤토리의 경로는 비교용으로 남긴다.

| 항목 | 적용 범위와 근거 |
|---|---|
| 새 탐색 그림 | `app/components/explore-images.json`이 노출 서비스 69개의 기존 주소를 `public/images/home/explore-v2/`의 320×213 WebP 69장으로 연결한다. 관련 없는 길잡이 그림 4개는 그대로다. 제목은 기존 카드 텍스트로 읽히고 장식 그림은 빈 alt로 중복 낭독을 막는다. |
| 방향 | [공식 시트](../context/content-assets.md)를 참조해 연이·영냥이·네오의 3안을 기준으로 만들었다. 상담자와 소품을 함께 담은 그림 26장, 대표 사물 중심 43장이다. 예를 들어 영냥이의 사주 두루마리, 연이의 별 카드와 네오의 체스 말이 각각 다른 선택을 나타낸다. 흑월의 기존 책과 일식 상징은 유지한다. |
| 용량 | 기존에 우선 표시된 69개 합계 1,516,600바이트 → 1,090,046바이트. 합계 426,554바이트(28.1%) 감소, 최대 23,690바이트. 인물 가로 카드용 2배 그림 20장은 별도로 합계 1,296,130바이트, 최대 81,158바이트다. 한 번의 방문에서 전부 받는 양이나 저장소 전체 감소량은 아니다. |
| 인물 재작업 | 인물 20장은 얼굴 옆에 기호만 놓았던 초안을 버리고, 카드를 내밀거나 체스 말을 옮기는 동작이 보이도록 원화부터 다시 만들었다. 원화 1칸은 768×512px이다. 작은 목록용 320×213과 큰 고밀도 카드용 640×426을 원화에서 각각 내보냈다. `ExploreArtwork.jsx`와 `explore-images-large.json`은 320px 가로 카드일 때만 srcset을 제공한다. 큰 그림을 못 받았을 때 작은 그림을 먼저 시도한다. |
| 깨진 경로 | 다국어 상담 목록과 다른 상담 더보기에서 초융합 썸네일의 잘못된 파일명을 재현했다. `app/consultations/ConsultationHub.tsx`는 등록된 서비스 그림을 사용하고 `lib/marketing/consultation-discovery.mjs`는 기존 `fusion-fortune-masters-v3-320.webp`를 사용한다. |
| 다른 작업 | 상세·후기 포스터, 모션, 혜택, 웹툰과 고유 주소는 `discovery-ux-s4-20261223-164616` 세션의 진행 상태와 대조한다. 이번 검색 썸네일 작업에 포함해 완료로 집계하지 않는다. `95203061fa`의 컨셉 상담은 별도 진단이다. |
| 검증 | Node 검사 21개 통과. 타입 검사와 Next.js 정적 빌드 1,987개 경로, 사이트맵 1,122개 URL 검사 통과. 빌드 중 로컬 3187 연결 경고 뒤 천문력 3개가 모두 로드됐다. 360·390·768·1440px에서 가로 넘침 없음. 실제 목록의 모바일 2배·PC 1배 각각 69장 모두 열렸다. 고밀도에서는 인물 20장이 큰 파일을 사용했다. 타로 고해상도 차단 시 작은 그림으로, 재회 기본 축소본 차단 시 원본으로 돌아갔다. 다국어 상담은 영어 목록으로 확인했다. Android·토스 실기기 검수는 7단계에 남아 있다. |
| 자료 | `C:\Users\user\Documents\ChatGPT\꿀꿀운세\마스터-후속-20261223`의 `인물-20장.html`에서 첫 시안과 바뀐 인물 장면을 전환하고 큰 그림을 열 수 있다. `그림-비교.html`에서 원본 시트·대표 그림을 비교하고 기존/신규·64px 보기를 바꿀 수 있다. `그림-69개.tsv`에는 항목·원화 위치·이전과 새 경로·바이트·해시가 있다. `stage4-6-draft.patch`는 4·6단계 미적용 초안 12개 파일이고 `git apply --check --whitespace=error`로 점검했다. |

**삭제 검토** · 실제 삭제 0건. 기존 69개 표시 경로를 대상으로 `git grep -InFo -f -`를 일반 소스·미러, `__tests__/`, `scripts/verify-*`·`scripts/lib/`·워크플로에 각각 실행했다. 옛 전용 탐색 그림 21장은 이 진단 문서에만 27회 남으며 실행·테스트·검증 직접 참조는 0건이다. 이전에 내려받은 코드의 정적 캐시와 외부 주소 사용 여부는 검증하지 못했다. 배포 후 캐시와 외부 참조를 다시 대조하기 전까지 보존한다. 기존 나머지 48장은 복구 경로이며 소스 42개 파일과 검증에도 쓰인다. v1 폴더의 다른 7개, 캐릭터 원본과 외부 저장소도 보존한다. 되돌리기는 3단계 커밋 단위로 한다.

**영상과 후속 작업** · 기존 승인본과 음악은 그대로다. C6 264~335프레임의 환영 동작, 사주·타로 소개와 다음 행동을 연결하는 자막, 대체문, 실패 시 복귀와 테스트까지 Claude가 맡는다. 유료 모델 호출, 실결제, 운영 저장소 쓰기와 배포는 실행하지 않았다.

## 2026-12-24 재개분 (지시서 재수신 · 트랙 C~H 격차 메우기)

붙여 넣은 지시서는 레포 사본(`docs/prompts/2026-12-22-master-completion.md`)보다 새 판이다. 트랙 F·G·H, 플랫폼 마감 장은 붙여 넣은 판에만 있다. 레포 사본은 갱신하지 않았다(원문 전문을 다시 받아야 한다).

### 끝난 것
| 트랙 | 변경 | 커밋 | 검증 |
|---|---|---|---|
| H 추천 | 결과 화면 다음 상담을 규칙 설정(`lib/catalog/result-next-step.mjs`의 후보 표·고민 표)으로 고른다. 이유 한 줄, 닫기, 노출(`result_next_view`)·누름(`cross_sell_click`) 기록 | 7361c77f9d, d0c640bf8a | `node --test __tests__/ui/result-next-step.test.mjs` 9/9 |
| G 노벨 리더 | `/stories/` 이어 읽기, 글자 크기 3단, 회차 끝 상담 링크 | 7f143c9ba1 | `node --test __tests__/ui/story-edition.test.cjs` 4/4 |
| G 용어집 | 타로 스프레드 4개, 이용권·월정석·코인 풀이(`worker/lib/fortune-glossary.js`) | 02a71e4805 | verify-analysis-basis-contract 통과 |
| F·E 문구 | 인생의 책 대기 문구에서 사람이 직접 쓴다는 오해를 없앰, 결과 대시보드 "대박" 3곳 교체 | 7ad1d50379 | eslint |
| D 답변 | 회피 문장 3종(좋을 수도 나쁠 수도·노력하기에 달렸·사람마다 다르다) 결정적 삭제, 질문 상담 v3 안내에 안전 줄 4종(폭력 관계 안전 우선·상대 계정 접근 금지·부동산 전문가 확인·자녀 비하 금지) | d6216aa82f | 불변 핀 20/20(전후), 과금 실호출 0 |

전체 변경 기반 검사(`npm run check:fast -- --base=16b4f24a3c`)는 test:node 7500 통과 / 1 실패였고, 실패 1건(추천 이유 문구의 "부터")은 d0c640bf8a 로 고친 뒤 해당 테스트만 다시 돌렸다.

### 결정 기록
- 작업 브랜치 대신 워크트리에서 작업하고 main 에 직접 머지했다. 왜: 레포 규칙이 브랜치·PR 을 금지한다. 되돌리는 법: 위 커밋을 `git revert`.
- 권위 문구는 "대통령 운세를 미리 짚은"을 유지했다. 왜: 2026-11-15 결정으로 낮춘 정본(`lib/marketing/trust-record.mjs`)이고, 지시서의 "적중한"은 이와 충돌한다. 바꾸려면 네오의 결정이 필요하다.
- 홈 첫 화면에 고민 칩을 꺼내는 변경은 되돌렸다. 왜: `docs/context/design-canon.md` 예외 3(2026-12-22)이 주제 필터를 `/` 첫 화면에 두지 않는다고 정했다. 같은 방식으로 다시 시도하지 않는다.
- 안전 줄은 질문 상담 v3 안내에만 넣었다. 왜: 공통 답변 계약은 버전별 문구가 해시로 고정돼 있어 핀을 바꾸지 않고는 넣을 수 없다. 되돌리는 법: d6216aa82f 의 `judgement-rules.ts` 부분만 revert.
- 추천의 "이미 본 상담 제외"는 함수만 만들고 연결하지 않았다. 왜: 클라이언트에 믿을 만한 열람 기록이 없다.

### 다음 단계 (승인이나 자료가 필요한 것)
1. 결과 상단의 한 줄 결론·키워드 3개·요약 카드, 달 단위 타임라인: 생성 스키마와 저장 형식을 늘려야 한다.
2. 공통 답변 계약 새 버전: 회피 표현 금지와 안전 줄을 모든 유료 상담에 넣는다. 요청 해시 표와 기본 버전 단언 테스트가 함께 바뀐다.
3. 보류 4건(연도 없는 월 검출, 월별 안내 문구 고정, romanceTiming 전 질문 부착, includeSajuJudgement)은 새 ask 버전에 묶어야 한다.
4. 10명식×3질문 품질 실측: 과금 호출 약 90회, 정확한 1회 승인이 필요하다.
5. 후기 운영자 답글·신고·도움순: 워커 API 와 저장 필드가 필요하다.
6. 권위 노출 8자리 중 빈 곳(상세 만든 사람 블록, 결과 근거, 후기 영역, 컷씬 C6), 가격 옆 챕터 수·분량·후속 질문 횟수: 상세 화면은 discovery-ux 세션 담당 파일이다.
7. 튜토리얼 웹툰 4종, 이어지는 미니 플레이어, 콘텐츠 홈, 플랫폼 기능 스위치, alt 문구의 i18n 키화(app 81건·index.html 104건).
8. 문구 원장 070~197행.

### 네오에게 받아야 할 것
- "10년 경력"의 외부 출처(근거 페이지의 빈 자리).
- 부동산·학업 전용 상품을 만들지 여부(지금은 전용 상품이 없어 고민 진입에 넣지 못한다).
- 인생의 책 대기 문구의 외국어판(`writingHeadline`) 검수.
- 삭제 후보 explore-v1 21장: 운영 배포 뒤 캐시 대조를 거쳐 별도 커밋으로 지운다. R2 객체는 건드리지 않았다.

### 미확인
- 실기기·앱·앱인토스 화면, perf:home 전후, 실모델 품질, 클릭률.
- `__tests__/ui/home-service-separation.test.cjs` 2건은 이번 작업 전부터 실패한다(단언 문자열이 현재 마크업과 다름).

## 2026-12-25 재개분 (트랙 C·D·E·G 마감, main 9565de0508)

### main 에 전달한 것
| 커밋 | 내용 | 검증 |
|---|---|---|
| 726ab21692 | 플랫폼 기능 스위치 한 곳(lib/platform/features.mjs) | platform-features 테스트 |
| 484740820e | flow-v2 상세: 만든 사람 블록, 받는 것 한 줄 | 360·1280 화면 확인 |
| 96ce89e44f, 61ca6fa07c | 결과 요약 머리(저장된 값만 그림), 요약 카드와 달 띠 일치 | result-summary 7건, 화면 재확인 |
| 0bd0d6df5c, 552424aaa0 | /contents/ 콘텐츠 홈과 사이트맵 | contents-home 테스트, sitemap:check |
| db532c1d2e | 문구 원장 14행(docs/copy-audit/2026-12-23/applied-070-197.md) | free-promo 테스트, /free/ 360 줄바꿈 확인 |
| 21fe61928e | 이미지 alt 36건 사전 이관(imageAlt 네임스페이스) | i18n 검사, /reviews/·/points/·/en/today/ 확인 |
| 6db6b0d4fc, aafd0ec613 | 이용 안내 웹툰 4종. 다시 보기 묶음은 /contents/ | tutorial-webtoons 6건, 화면 확인(이동 뒤 재확인은 안 함) |
| b38e72b890 | answer-voice-v7/v8, ask-first-chapter-v4 — 둘 다 기본 꺼짐 | 불변 핀 20건 포함 79건, jest 1129건(에이전트) |
| 9565de0508 | b0ea71fc4f 머지에 남은 충돌 표식 제거(yeongnyangi-saju-judgement.test.mjs) | 79건 |

### 결정 기록 (무엇 · 왜 · 되돌리는 법)
- 다시 보기 묶음은 /contents/ 에 둔다 · 한국어 /faq/ 는 스크립트 없는 정적 미러(next.config.mjs rewrite)라 펼침이 동작하지 않는다 · aafd0ec613 되돌리기. /faq/ 에 클라이언트 묶음을 다시 넣지 않는다.
- 서비스 한 바퀴 안내는 / 첫 화면에 넣지 않는다 · design-canon 이 / 첫 화면 추가 묶음을 막는다 · 해당 없음.
- 결제 안내 4번째 컷에 코인을 적지 않는다 · design-canon·payment-gating 이 새 문구의 코인 표기를 막는다. 순서는 이용권 → 월정석 · tutorial-01.json 한 줄.
- 새 답변 계약과 ask v4 는 옵트인 · 실모델로 문장을 확인하지 못했다 · worker/lib/engine-rollout.js 에 CONSULTATION_DIRECT_ANSWER_V1, YEONGNYANGI_ASK_GUIDE_V4 줄을 넣으면 켜지고 지우면 꺼진다.
- 문구 원장의 반말 질문 3줄은 해요체로 조정 · brand-voice.md 기준 · applied-070-197.md 표 참조.

### 네오 결정 대기
1. 권위 문구: 정본은 "미리 짚은"(2026-11-15), 지시서는 "적중한". 현행 유지 중.
2. 새 답변 계약·ask v4 켜기: 과금 실호출 표본 1회 승인과 config/env.contract.json 등록 여부.
3. 부동산·학업 전용 상품을 만들지.
4. "10년 경력" 문구의 출처.
5. 새 그림이 필요한 안내 웹툰 칸(네오·윤달 진행 컷, 결과 읽는 법 1·3컷, 결제 안내 1·4컷, 상담 고르기 컷).
6. 반말 질문 3줄 조정이 맞는지.

### 하지 않은 것
- 과금 LLM 실측(10명식×3질문, 약 90회), 후기 답글·신고·도움순(운영 DB), 이어지는 미니 플레이어, 결제창 권위 줄(결제 실행 파일), 운영 배포, 스토어 제출, R2 삭제, explore-v1 21장 삭제.
- alt 59건(서버 컴포넌트 27건은 코어 사전 필요), 문구 원장 114행(사유는 applied-070-197.md).
- 영냥이 밖 성향 상품 약 20곳은 answer-voice-v6 상수라 직답 플래그와 무관하다. scripts/lib/recognition-score.mjs 는 v8 표본을 모른다.

### 화면 확인에서 보고만 한 것
- 안내 웹툰: 이미 본 사람이 새로고침하면 한 줄이 사라지며 밀림(/contents/ 는 이동으로 해소, 상세·결과는 CLS 0), 닫기 뒤 포커스가 BODY, 깊이 선택 없는 상품에도 깊이 컷.
- /points/#moonlight-plans 는 비로그인에서 앵커가 없다. ReviewRewardBanner.tsx:71, HelpDesk.jsx:14 alt 하드코딩. /free/ 1280 CLS 0.37(dev 측정, 이번 변경과 무관).
- 상세 "대통령 사주 공개 원문 보기" 링크 높이 20.8px, 인생의 책 요약 블록이 첫 화면에서 멂.

## 2026-12-25 추가분 (입력 폼 고급화 · 안내 웹툰 포커스, main 3bad4813db)

요청 원문(2026-12-25): "입력폼은 현재보다도 더 고급스럽게 프레이머나 테일 윈드 css를 넣고 이미지를 꽃돼지 연이와 영냥이 캐릭터를 활용해서 고급스럽고 부드럽게 만들어줘"

- `2bd687affd` 안내 웹툰 한 줄을 닫으면 키보드 포커스를 다음 조작 요소로 넘긴다(화면 미확인).
- `e1827b9020` 유료 상담 상세 입력 카드: 머리에 담당 캐릭터(꽃빛은 연이, 영냥이 상품은 영냥이 투명 전신 88px, 네오는 기존 초상 60px), 칸 시차 등장(0.5초 안, 모션 줄이기에서는 즉시), 양음력·성별 선택 pill, 넓은 화면에서 이름·생년월일 2열, 채운 칸 금빛 테두리, 평상시 그림자 제거. 무료 단계형 입력은 안내 초상 52px → 64px. input 이름·검증·결제·로그인 코드는 그대로.
- 실측(Playwright Chromium, 360·1280): 가로 넘침 0, 최소 터치 44px, 입력 글자 16px, 대비 최저 5.66, 구획 등장 433~473ms. check:fast jest 580 스위트 10,287 통과, check:pre-push 통과.
- 결정: 새 의존성·새 그림 없이 설치돼 있던 framer-motion·tailwind 와 기존 캐릭터 자산만 썼다. 되돌리려면 e1827b9020 만 revert 한다.
- 하지 않은 것: 영냥이 출생 입력 초상(GuidedBirthStep 을 쓰는 영냥이 흐름이 없다), 실기기 확인, `scripts/design/verify-guided-flow-contrast.cjs`(3291 서버 필요). 채움 테두리 색을 진하게 한 마지막 수정은 화면으로 다시 보지 않았다.
- 보고만(낮음): 성별 미선택 트랙이 빈 입력칸처럼 보임 / tarot 360 안내 문장이 2줄로 늘어 끝 낱말이 외톨이 / tarot 1280 찻잔 칩이 3행 / 네오 머리말만 기존 글꼴.

## 2026-12-25 추가분 2 (찻집 찻잔 그림 카드, 5cd6dcd185)

요청 원문(2026-12-25): "찻집 같은 경우는 이미지를 통해서 고급스럽게 개선해주도록해줘 찻잔 이미지 있잖아? 편리하게 개선해주도록해 전반적으로"

- `/consultations/tarot-three/`(찻잔을 고르는 유일한 상품, 잔 6개)의 찻잔 고르기를 글자 칩에서 그림 카드 격자로 바꿨다(360 은 2열, 넓은 화면은 3열). 그림은 기존 찻집 스프라이트(`teaCupSpriteMap`)에서 잘라 쓴다. 새 그림·새 문구 없음.
- 편의: 고른 잔의 한 줄 설명 표시, 질문 칸 안내 문구를 잔별 예시로 교체(적어 둔 질문은 보존), 화살표 키 이동.
- 불변: 저장되는 cupId, CTA 잠금 조건, 결제·로그인 코드. 되돌리려면 5cd6dcd185 만 revert 한다.
- 실측(Playwright Chromium): 가로 넘침 0, 카드 높이 균일(360 은 139×172, 1280 은 146×188), 대비 5.1 이상, 선택 시 레이아웃 이동 0. check:fast jest 582 스위트 10,319 통과.
- 남은 것(낮음): 360 에서 구획이 약 271px 길어짐 / 360 설명 줄은 고정 결제 막대에 가려 캡처 판정 못 함 / 설명 줄은 1줄 자리만 확보(번역이 길면 21px 밀림) / 카드 배경을 크림 토큰으로 바꾼 마지막 수정과 실기기는 화면 미확인.

## 2026-12-25 추가분 3 (작은 결함 마감 · 홈 카드 그림 · 안내 웹툰 그림 칸)

요청 원문: "응 괜찮네 나머지 작업도 마무리해줘" / "추천안으로 나머지는 진입해줘 그리고 언제나 이미지를 통해서 고급스러운 ui/ux가 조건이야" / "남은 작은 결함들도 모두 수정하고 앞으로는 이런 결함이 발견되면 내가 말하지 않아도 추천안으로 수정하도록 설정해" / "메인 서비스 화면에 이미지 참조가 안된 서비스들이 아직도 있는데 이거 새롭게 이미지를 생성해서 적용해줘" / "추천안으로 끝까지 진행해".

### 한 것 (무엇 · 왜 · 되돌리는 법은 커밋 단위 revert)

- 45a21c543c 찻잔 카드·성별 선택: 설명 줄 자리 예약(잔 전환 시 아래 이동 0), 360 찻잔 구획 655→516px, 그림 높이 70px(1280 은 104px), 미선택 성별 버튼에 불투명 윤곽.
- b2e54e4bd8 CLAUDE.md 원칙 14: 작은(GREEN) 결함은 묻지 않고 추천안으로 고치고 보고한다. RED·정본 충돌은 보고만.
- d5b29c747b 안내 웹툰: 이미 본 사람에게 한 줄이 잠깐 그려졌다 사라지던 것(360 에서 60px)을 첫 그리기 전에 감춘다.
- 9c2fc619e3 안내 웹툰 빈 그림 칸을 기존 자산으로 채움: 결과 읽는 법 c1·c3, 이용권 안내 c1·c4(연이), 상담 진행 c1·c3 과 결과 c2 의 네오·윤달. 네오 읽기 그림은 좌우 투명 여백(x<26, x>292)을 잘라 쓴다 — 자른 뒤 화면은 다시 보지 않았다.
- 1be09adb37 후기 보상 배너 alt 3종을 imageAlt 사전으로, HelpDesk 마스코트는 장식이라 alt 빈 값.
- f03c3a4b53 /points/#moonlight-plans 가 비로그인 화면에도 닿는다.
- d17aca25a1 권위 줄 링크 터치 높이 20.8→44.8px(보이는 크기 그대로).
- c94a3270c7 홈 격자의 그림 없던 카드 3장(내 사주 풀이·고민 하나 사주로 물어보기·두 사람 궁합)에 그림 연결. 12장 모두 그림 로드, 가로 넘침 0, 404 0(360·1280).

### 홈 카드 그림 3장과 네오 읽기 컷 · 전용 그림 교체 완료(2026-12-27)

12월 25일 한도 제한으로 임시 연결했던 내 사주 풀이·고민 하나 사주로 물어보기·두 사람 궁합에 전용 그림을 생성했다. 네오 읽기 컷도 3:2 전용 그림으로 교체했다. 실제 프롬프트·출처는 [docs/prompts/2026-12-25-home-card-art.md](../prompts/2026-12-25-home-card-art.md). 세 캐릭터의 지정 파일명과 일치하는 저장본을 비교해 각 이름·번호 복사본의 SHA-256 동일성을 확인했다(D: 원본 직접 해시는 PC 오프라인으로 미검증). 화풍은 기존 Git 그림과 같은 바이트다.

- 네 그림 모두 1536×1024 내장 imagegen 첫 시도에서 시트·의상·표정·핵심 소품·보이는 손발과 320px 식별성 검수 통과. 가려진 손가락·발은 개별 개수 미확인; 추가 팔다리/꼬리·글자·로고 없음.
- `public/images/service-introductions/saju-reading-card{,-960,-640,-320}.webp` 211294/108400/59806/20220 B, `saju-question-card{,-960,-640,-320}.webp` 143626/76564/41592/14256 B, `saju-compatibility-card{,-960,-640,-320}.webp` 223054/119004/62896/19966 B. `public/images/first-visit/neo-reading-720.webp` 720×480, 55174 B. 전부 실제 치수·상한 통과.
- CARD_ART 세 경로만 교체, NEO_READ를 720×480 무크롭 장면으로 변경. 기록용 `public/images/records/neo-reading-320.webp` SHA-256 그대로 유지. 기존 그림, 결제·운세 엔진·가격·인증 코드 미변경.
- `sync:public`, `sitemap:generate`, `verify:sitemap-drift` 통과(1127 URL), 지정 Node 테스트 + 전용 이미지 회귀 검사 13/13 통과. 새 배포 없음. mock 브라우저 /ggulggul/ 360px·1280px 핵심 카드 12/12 로드, 각 currentSrc 고유하고 새 3개 정확히 일치, 대상 이미지 HTTP 오류·가로 넘침 0. /consultations/new-year-2027/ 390px 상담 진행 안내를 펼쳐 네오 두 그림 모두 원본 720×480·표시 320×213.33, 읽기 컷 크롭 없음 확인. 결과 읽기 c2는 같은 정의를 합성 Node 검사로 확인했으며 로그인된 실제 고객 화면은 미검증.
- 운영 배포·스토어 제출·R2 삭제 없음. 실제 결제·LLM·고객 기록을 이용하지 않았다.

### 결정 대기 6건은 추천안으로 닫음

권위 문구 "미리 짚은" 유지 / 새 답변 계약·ask v4 는 꺼 둠(켜려면 과금 실호출 표본 1회 승인) / 부동산·학업 전용 상품은 만들지 않음 / "10년 경력" 출처는 네오만 답할 수 있어 그대로 / 안내 웹툰 그림 칸은 기존 자산 / 반말 3줄 해요체 유지.

### 고치지 않고 보고만 한 것

- 깊이 없는 상품 8개의 안내 c2 가 "풀이 깊이를 고르는 상담도 있어요"로 시작한다. 컷을 빼면 가격·시작 안내도 사라져 문구 변형이 필요하다.
- /free/ CLS 1280 0.39 · 360 0.15: 프로모 문구·카드가 하이드레이션 뒤에 그려지는 구조(FortunePromoCopy). 무료 표시 정책에 닿아 손대지 않았다. 프로모 종료(2026-12-31 KST) 뒤 사라질 것으로 추정.
- flow-v2 360 CLS 0.0356(카드 내부 30px 이동), 1280 0.0052(웹폰트 교체 추정).
- app/insights/page.js:172 마스코트 alt 하드코딩 1건, lib/cms/screen-inventory.generated.json 낡음(카카오톡 알림 문구 6행, 어디에도 배선 안 됨).
- 결과 읽는 법의 네오·윤달 판은 로그인·결제 결과가 필요해 화면에서 보지 못했다(같은 그림을 상담 진행 안내로 대신 확인).

## 2026-12-25 추가분 4 (추가분 3 에서 보고만 한 결함 마감)

추가분 3 의 "고치지 않고 보고만 한 것" 다섯 줄 가운데 넷을 닫았다. 결제·이용권·로그인·엔진 코드와 동결 매니페스트는 건드리지 않았다.

- 93ebe8b7b7 깊이 선택이 없는 상품 8개의 안내 c2: `item.deep` 이 없으면 깊이 문장을 뺀 문구(`tutorial.consultationFlow.c2NoDepth.*`)를 쓰고, 책 두 권 중 고르는 그림은 뺀다. 되돌리기: FlowV2ProductScreen.tsx 의 `noDepth={!item.deep}` 을 지운다.
- 7d6feff5bc `/insights/` 히어로 마스코트 alt 를 빈 값으로(H1 옆 장식). 화면 목록(screen-inventory)은 다시 만들어 카카오톡 알림 5행이 들어갔다(추가분 3 의 "6행"은 5행이 맞다).
- e40535c683 flow-v2 상품 화면 360 CLS: 원인은 하이드레이션이 아니라 웹폰트 교체였다(맑은 고딕이 더 넓어 헤더 줄 수가 달라짐). 맑은 고딕을 줄인 대체 글꼴(제목 82.8%, 본문 84.8%)을 한국어 헤더 글꼴 체인에 끼웠다. 되돌리기: flow-v2.module.css 의 `FlowV2 * Malgun` 8줄을 지운다.

| 360 CLS (dev, Windows Chromium) | 전 | 후 |
|---|---|---|
| love-now | 0.0278 / 0.0239 | 0.0035 |
| new-year-2027 | 0.162 | 0.0034 |
| saju-reading | 0.1698 | 0.0164 |
| saju-question | 0.0281 | 0.0141 |
| life-golden-map | 0.03 | 0.0034 |

### 남은 것

- saju-reading·saju-question 은 360 에서 0.014~0.016 이 남는다. 첫 카드 아래 `p.groupLabel`·`section.card` 가 28px 밀리는 다른 원인이다(미조사).
- 대체 글꼴은 Windows 에서만 듣는다(`local("Malgun Gothic")`). Android·iOS·macOS 의 대체 글꼴 동작은 재지 않았다. Windows 에서 웹폰트가 끝내 안 오면 헤더 글자가 83~85% 크기의 맑은 고딕으로 남는다.
- 네오 "읽기" 컷은 다시 보고 그대로 두었다. 얼굴은 잘리지 않지만 원본 오른쪽 위의 금테 아치(약 37×20px)와 267px 조각을 늘린 흐림은 새 그림이 있어야 고친다. 12-27 그림 생성 때 함께 다룬다.
- /free/ CLS 와 결과 읽는 법의 네오·윤달 화면 확인은 추가분 3 그대로다.

## 2026-12-28 추가분 5 (내비 통일 · 상세 혜택 그림 블록 · 운영 반영)

- 한국어 하단 내비는 접기 손잡이 없는 5탭 띠로 통일했다(47753db000). 다국어 4탭과 접기는 그대로다. 되돌리기: `git revert 47753db000` 뒤 `sync:public`·`sitemap:generate`.
- 상담 상세(flow-v2) 12종에 그림 혜택 카드 3~5장, 예시 화면, 3단계 이용 순서를 넣었다(bf34e3ebde, 54815e2ac8). 가격 줄과 결제 안내는 그대로다. 되돌리기: `git revert 54815e2ac8 bf34e3ebde`.
- /free/ 프로모 자리 예약과 상담 화면 대체 글꼴 확대(f3a6526683).
- main 전달 274b457d80(PR CI success). 운영은 2026-12-28 run 52226106107 로 3a76be813e 배포, release success, /api/health ok.
- 운영 실측(playwright 360·1280): /ggulggul/ 손잡이 display none·5탭, /consultations/saju-reading/ 혜택 카드 4·단계 3·예시 1·깨진 그림 0·가로 스크롤 없음.
- 주의: 2026-12-27 run 52128230345 는 headSha 가 fbd52ede4d 로 보이지만 target_sha 재발행이라 실제 배포는 4c4c57f3f0 였다. 배포 여부는 /version.json 의 gitSha 로 확인한다.
- 남은 한계: 궁합 카드가 돼지 한 마리 그림, 타로 4장이 모두 사물 그림, 예시 jpg 3장 275~362KB, 실기기·앱 웹뷰·ja/zh 내비 미확인, 영어 1280 동의 배너가 Library 탭을 가림(기존), `/` 띠와 `/ggulggul/` 알약 모양 불일치.
