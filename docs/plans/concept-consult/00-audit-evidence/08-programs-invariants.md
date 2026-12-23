# 08. 진행 중 프로그램과의 범위 겹침 · 지시서 "영구 불변 조건" 실재 검증

- 기준: 워크트리 `D:\Development\code-destiny\.tmp\worktrees\concept-consult-audit-20261223-171143` (origin/main `8b4a281884`), 2026-12-23
- 방법: 읽기 전용(`git grep`, `git ls-files`, 줄 범위 읽기). 빌드·테스트·check:fast 미실행.
- 표기: **실측** = 파일·명령으로 직접 확인, **추정** = 문서 내용에서 미루어 판단.
- 지시서 = `docs/plans/concept-consult/master-prompt.md`(미추적, 이하 "지시서:줄").
- 결제 정책(차감 순서·동결 매니페스트·verify 목록)은 다른 에이전트 담당이라 다루지 않았다.

---

## A. 진행 중인 프로그램과 지시서의 범위 겹침

`git grep -l 'status: in-progress' -- docs/handoff` 결과 20건(_TEMPLATE 포함) 중 지시서와 화면·동선이 겹치는 것만 추렸다.

### A-1. FLOW_V2 결제 동선 개편 — `docs/handoff/flow-v2-payment-redesign-2026-12-19.md`

| 항목 | 내용 |
|---|---|
| 목표 | 홈 상품 그리드 → 상품 화면 → 로그인 → 결제 시트 → 결과 → 보관함을 한 동선으로 줄인다 |
| 현재 단계 | `FLOW_V2 = true` 운영 배포(12-20, `:16`), STEP 6·7 운영(`:171-178`). **STEP 8(퍼널 이벤트·E2E·버킷 출시·v1 정리) 미착수**(`:180`), next = "STEP 8 계획 보고부터" |
| 사용자 결정(원문·날짜) | 2026-12-19 "권장안대로 가줘" 6건(`:21-27`): ① main 직접 + `FLOW_V2` 코드 상수 플래그(원격 플래그 계층 없음) ② 상품 그리드는 `/ggulggul/`, 루트 `/` 두 세계 카드 유지 ③ 보관함은 링크로만 ④ 세계관 이름은 부제로 ⑤ 결제창 3옵션 정책 개정은 STEP 5와 묶음 ⑥ `pricing.app.ts`는 없다. 12-19 STEP 7 답 "One list, read-layer merge (Recommended)"(`:29`). STEP 8 답 "3 days or 100 payments / -15% (Recommended)"(`:30`) |
| 건드리는 영역 | `lib/flow-v2/flags.mjs`, `lib/catalog/product-catalog.mjs`, `app/consultations/[slug]/_flow-v2/*`, `js/core/flow-v2-home.js`, `app/_lib/mobile-tabs.ts`(탭 4개: 홈·상담·오늘의 운세·보관함, `:75`), `/ggulggul/services/`, `/consultations/`, `/records/`, 결제 시트 |
| 겹치는 Phase | Phase 1(표준 동선 `지시서:123`, 탭 구조 `:124`), Phase 2(상품별 고유 라우트 `:131`), Phase 6 ①②④(`:186-190`), Phase 7(단계 출시 `:197`) |
| 충돌 | (a) 지시서 표준 동선 "진입→입력→무료 맛보기→결제→대기→결과→후속 질문→보관함"은 이미 FLOW_V2가 다른 모양으로 운영 중이다. "무료 맛보기" 단계는 FLOW_V2 설계에 없다(`:81-99` 범위에서 미발견, 추정). (b) 지시서 "꿀꿀운세 3탭/영냥이 6탭"(`지시서:124`) ↔ 운영 중 탭 4개(`:75`,`:167`). (c) 지시서 "홈과 전체 운세 목록 이관"(Phase 6 ①) ↔ 12-19 결정 "그리드는 `/ggulggul/`, `/`는 두 세계 카드". (d) 지시서 "보관함" 재구성 ↔ 12-19 "링크로만" + "One list, read-layer merge". (e) 상품별 새 라우트 ↔ `:81` "새 `/p/[id]` 대신 `app/consultations/[slug]` 승격, 기존 URL 301 안 함". (f) Phase 7 "일부 사용자" ↔ 버킷 장치 미구현(B-10). (g) STEP 8의 "100% 2주 후 v1 → `_graveyard/`"(`:106`)는 12-23 "폐기 폴더는 두지 않는다" 결정과 어긋난 채 남아 있다 |
| 권장 처리 | **선행 완료 대기 + 흡수.** STEP 8(계측·버킷)을 먼저 끝내거나 지시서 Phase 7에 흡수한다. 신규 컨셉 상담은 새 동선을 만들지 말고 FLOW_V2 카탈로그·상품 화면·결제 시트 위에 상품으로 얹는다 |

### A-2. discovery-ux — `docs/handoff/discovery-ux-2026-12.md`

| 항목 | 내용 |
|---|---|
| 목표 | 홈·탐색·검색·포스터·상세·후기·모션 등 발견 동선 개선(설계 A~I, `:46-54`) |
| 현재 단계 | stage 3까지 구현, 12-23 홈 `/` 브랜드 관문(`a480c3bc35`)·카테고리 제자리 펼침(`:62`) 반영. next(`:4`): 사용자 답 대기 — L 네오 파일럿 승인 / stage 3 운영 배포 재승인 / M·stage 4 소속. 4~7단계 미착수(`:74-77`) |
| 사용자 결정 | 12-22: 후기 이미지 "Bigger product posters (Recommended)", 배포 "Per stage (Recommended)"(`:22-26`). 12-22 "진입화면하고 꿀꿀운세하고 너무 겹치는데" → `/`는 브랜드 관문(`docs/context/design-canon.md:60` 예외 3). 충돌 해소: 브랜치·PR → 워크트리 + main 직접 머지(`:29`). 12-23 "Q1은 통합해주면 좋겠고"로 잔여가 master-completion에 흡수(`:15`) |
| 건드리는 영역 | `app/page.js`, `app/components/HomeGateSearch.jsx`, `ExploreHome.jsx`, `FortuneCard.jsx`, `js/core/service-registry.js`, `lib/search/service-search.mjs`, `public/images/posters/`, `FlowV2ProductScreen.tsx`, `lib/brand/master-webtoon.mjs` |
| 겹치는 Phase | Phase 1(공통 컴포넌트), Phase 4(이미지), Phase 6 ①②(홈·전체 목록·상세) |
| 충돌 | 지시서 Phase 6 ① "홈과 전체 운세 목록" 이관 대상 화면이 12-22~23에 막 바뀌었고 운영 배포는 재승인 대기다. 지시서 Phase 1 "기존 화면은 건드리지 않는다"(`지시서:127`)는 지켜지나, Phase 6에서 같은 파일을 다시 뜯게 된다 |
| 권장 처리 | **선행 완료 대기.** stage 3 배포 승인 여부가 정해진 뒤 그 결과물을 Phase 6 ①의 "현재 상태"로 삼는다 |

### A-3. 네오 화자(웹툰 결과) 파일럿 — discovery-ux L 항목

| 항목 | 내용 |
|---|---|
| 목표 | 결과 화면에서 네오를 웹툰 컷 화자로 세운다 |
| 현재 단계 | 커밋 `af1627833d`, `9c9f20c0f8`. 플래그 off: `lib/brand/master-webtoon.mjs:6` `MASTER_WEBTOON_V2 = Object.freeze({ neo: false })`(실측). 데모 `/dev/webtoon-result/?narrator=neo`. 승인 대기(`discovery-ux:68-72`) |
| 사용자 결정 | 화자 레이어 명세 승인 2026-11-20 "권장안대로 승인, 구현 계획 진행해줘"(`docs/context/narrator-webtoon-result-spec.md:4`). 네오 말투 2026-11-18 "친절한 츤데레로 바꿔주면 좋겠고"(`design-canon.md:26`) |
| 건드리는 영역 | `lib/brand/master-webtoon.mjs`, `NarratorWebtoon`, `lib/guided-flow/flags.mjs:20`(`GUIDED_WEBTOON_RESULT_ENABLED = true`), 승인 뒤 `src/features/expert-characters/neo.ts` |
| 겹치는 Phase | Phase 1 "MasterBubble·LoadingScene 등 공통 컴포넌트"(`지시서:121`), 표준 동선의 "결과(웹툰식 전개)" |
| 충돌 | 지시서가 새로 만들라는 MasterBubble·웹툰식 결과는 화자 레이어(명세 N1~N7)로 이미 있다. `MasterBubble`이라는 이름의 컴포넌트는 없다(`git grep -l -E 'MasterBubble|LoadingScene' -- app components src lib` → `ScentLoadingScene.tsx` 등 3건, MasterBubble 0건, 실측). 명세는 "화자는 해석을 대신 쓰지 않고 안내·연결·마무리만"·"한 결과 안에서 화자를 바꾸지 않는다"(`narrator-webtoon-result-spec.md:16-17`)로 범위를 묶어 두었다 |
| 권장 처리 | **흡수.** 새 컴포넌트를 만들지 말고 화자 레이어를 확장한다. 네오 파일럿 승인 여부를 먼저 받는다 |

### A-4. master-completion — `docs/handoff/master-completion-2026-12.md`

| 항목 | 내용 |
|---|---|
| 목표 | 마스터(네오·연이·서한비·윤달·무성) 중심으로 문구·오프닝·대표 그림·상세·해석을 완성 |
| 현재 단계 | 12-23 시작, 0단계 진단만 완료. next: "0단계 보고 검토 후 1단계 문구 조사 승인. 구현과 배포는 별도". 2~7단계는 각각 승인 뒤(`:500-501`) |
| 사용자 결정 | 12-23 "Q1은 통합해주면 좋겠고 Q2는 … 달빛 운명 여행 뮤직비디오 참조해서 … 나머지는 추천안으로 진행해줘 캐릭터 시트도"(`:18-29`). **Q3 "폐기 폴더는 두지 않는다"**(`:28`). Q4 캐릭터 기준 `content-assets.md:5-21`(`:29`). 원문의 트랙별 PR·폐기 폴더 요구는 적용하지 않음(`:484`) |
| 건드리는 영역 | `lib/marketing/home-draw-copy.mjs`, `app/page.js`, `HomeLandingSections.tsx`, 포스터 파이프라인, `FortuneCard.jsx`, `FlowV2ProductScreen.tsx`, `CutReader.tsx`, 영냥이·네오 프롬프트(`:459-466`) |
| 겹치는 Phase | Phase 1·3(LLM 해석)·4(이미지·캐릭터 시트)·6 거의 전부 |
| 충돌 | 같은 날(12-23) 시작된 두 대형 지시서가 같은 화면·같은 캐릭터 시트·같은 문구를 다룬다. 이 문서는 `D:\CodeDestiny-Build`의 시트를 이미 대조했고(`:309-321`), 이집트 신탁(케메트)이 이미 있음을 기록했다(`:126`). 결정 질문 5개가 미답(`:487-493`) |
| 권장 처리 | **흡수(둘 중 하나를 정본으로).** 사용자 결정 필요 — 가장 큰 충돌 |

### A-5. 그 밖(겹침이 작거나 제약만 주는 것)

| 프로그램 | 상태·남은 일 | 지시서와의 관계 | 권장 |
|---|---|---|---|
| grand-remaster-completion-2026-12-04 | 20단계 중 완료 2·부분 17·보류 1. 두 브랜드 테마(`:83`), 화면 폭(`:84`), 성능 목표 LCP≤2.5s/INP≤200ms/CLS≤0.1(`:90`), TOP5 대비 360·390·960px(`:59-61`) | Phase 0·1·6·7의 측정 기준과 겹침. 화면 충돌은 작음(추정) | 병행 가능. 측정 기준은 이 문서 것을 재사용 |
| redesign-2026-12 리뷰 보드(`docs/design/redesign-2026-12/README.md`) | "status: 승인 대기"(`:3`). D0~D5 시안 체크리스트 전부 미체크(`:17-25`). 12-14 결정: 상세 = "짧은 웹툰 훅(3~4컷) + 정돈된 판매 정보", 진입 = "카드 속으로 들어가기" 0.7초 이내(`:6-8`) | Phase 1 디자인 언어·Phase 6 ①②⑥과 직접 겹침. 이미 `/`·`/ggulggul/`·`/yeongnyangi/`·상세·구매 동선 시안이 있다 | 흡수. 미승인 시안을 Phase 1 시안의 출발점으로 쓸지 결정 필요 |
| app-release-toss-android-2026-12-13 | Play 1.0.64 20% 검토 중, 토스 검토 중. 토스 .ait 99,037,406 B(한도 100MB, `:55`) | Phase 4 이미지 추가·Phase 6 Android/앱인토스 확인에 용량 제약 | 병행 가능. 새 이미지는 토스 번들 용량을 먼저 계산 |
| innate-temperament-followups-2026-12-19 | 숙요·토스 해시 제거, 베다 화면 등. 운영 배포 미승인 | 2차 컨셉 "전생 기록(숙요 27수+낙샤트라)"·"귀인과 악연(숙요 상성)"의 계산 근거(추정) | 선행 완료 대기(해당 2차 상품에 한해) |
| toss-human-design / yeoni-mayi-toss / yeoni-beauty-long-report | 토스 20261218-24 검토 결과 대기, 천연 화장품 모의 결과 검수 대기 | 제출 순서·용량 제약만 | 병행 가능 |
| trait-first-upgrade | D+7 재측정 대기 | Phase 3 해석 품질과 인접(성향 장 근거) | 병행 가능. 성향 장 근거는 건드리지 않음 |
| ggulggul-ux-reorg-audit-2026-12 | status: done(12-11). 카테고리 7개·`lib/marketing/home-categories.mjs` | Phase 6 ①의 현재 구조 정본 | 참고만 |

---

## B. "영구 불변 조건" 실재 검증

### B-1. 엔진 읽기 전용·어댑터 규칙

| 지시서 주장(`지시서:99`) | 판정 | 근거 |
|---|---|---|
| `sajuAdapter.ts` 실재 | **있음(3개, 다름)** | `git ls-files \| grep -i sajuAdapter` → `app/destiny-compass/_engine/adapters/sajuAdapter.ts`, `app/saju/animal-destiny/lib/sajuAdapter.ts`, `src/features/fortune-tea-house/lib/sajuAdapter.ts`(실측). 지시서는 하나로 가정 |
| `calculateLocalResult()` 실재 | **있음** | `app/saju/animal-destiny/lib/sajuAdapter.ts:284` (export 되지 않은 내부 함수, `:317`에서만 호출). 실제 공용 진입점은 `computeNatalFromInput`(`:253`) |
| 어댑터 래퍼 규칙(엔진 내부 직접 호출 금지) | **있음(검증기로 집행)** | `scripts/verify-destiny-compass-determinism.mjs:83-85`, `scripts/verify-love-compat-determinism.mjs:41`, `tools/oracle/gyeokguk/verify-authority.mjs:197-209`(기준선과 본문 동일성 단언) |
| KASI 프리페치 타임존 주입 금지 | **문서 근거 없음(코드 주석·핸드오프에만)** | `prefetchKasiContext` 실재(`sajuAdapter.ts:197`). 규칙 문장은 `CLAUDE.md`·`AGENTS.md`·`ARCHITECTURE.md`·`docs/context`에서 `git grep -n -i -E 'KASI ?(prefetch\|프리페치)\|프리페치'` 0건(실측). 같은 취지는 핸드오프·프롬프트 문서에만 있다(`docs/handoff/discovery-ux-2026-12.md:22-26`, `master-completion-2026-12.md:485`). 관련 코드: `sajuAdapter.ts:260`은 `timezone`이 `Asia/Seoul`이 아니면 대운 파일럿에서 예외를 던진다 |
| `normalizeSaju.ts` 타임존 필드 금지 | **있음(파일 실재, 타임존 필드 0건)** | `app/saju/love-simulation/_engine/normalizeSaju.ts`. `grep -n -i 'timezone\|utcOffset\|tzOffset'` 0건(실측). 규칙을 명문화한 정본 문서는 못 찾음 |
| "6개 엔진" | **표현 없음** | `git grep -n -E '6개 (운세 \|계산 )?엔진\|여섯 엔진\|six engines' -- CLAUDE.md AGENTS.md ARCHITECTURE.md docs/context` 0건. `calculateLocalResult` 언급 문서는 docs 아래 35개(대부분 핸드오프·감사) |

결론: 코드와 검증기는 지시서와 맞다. 다만 규칙의 출처는 프로젝트 정본 문서가 아니라 과거 지시서가 반복해 온 문구다. 신규 상품은 `worker/naming-engine/saju-input.ts:3`처럼 "어댑터·KASI prefetch를 쓰지 않는다"를 파일 머리에 적는 선례를 따르면 된다.

### B-2. `_graveyard/`

| 주장(`지시서:104`,`:175`) | 판정 | 근거 |
|---|---|---|
| `_graveyard/` 격리 패턴 | **없음. 레포 규칙은 반대** | `git ls-files \| grep -i graveyard` 0건(실측). `docs/context/reference-basics.md:38` "죽은 코드는 격리하지 말고 지운다". 사용자 결정: 2026-11-20 "죽은 코드는 지우도록해"(`docs/handoff/free-tarot-ux-revamp-2026-11-20.md:23`), 2026-11-22 "저장소 규칙 따름"(`docs/handoff/moonlit-ritual-2026-11-22.md:16`), 2026-12-23 Q3 "폐기 폴더는 두지 않는다"(`master-completion-2026-12.md:28`). 충돌 기록 `docs/CONTEXT_AUDIT.md:428-431`, `:534` |
| 실제 삭제 규칙 | **다름** | CLAUDE.md 절대 규칙 6(요청 밖 삭제 금지, 3면 확인 후 별도 변경), 코딩 원칙 9. `docs/context/coding-principles.md:38`(3면 grep, "임포터 0은 죽었다는 증거가 아니다"), `docs/context/search-discipline.md:30`(삭제 전 grep은 `git grep`으로 미러 포함). 전용 에이전트 `.claude/agents/deletion-auditor.md` 실재 |

같은 충돌이 이미 4번 같은 방향으로 해소됐다. 다시 물을 필요 없이 레포 규칙을 적용한다(지시서 `:98` "레포 문서가 정본").

### B-3. 960px 데스크톱 레이아웃

| 주장(`지시서:102`) | 판정 | 근거 |
|---|---|---|
| "960px 데스크톱 레이아웃 유지" | **다름** | `DESIGN.md:349` "데스크톱 폭은 위 3단이 전부다. … 960px 은 정본 스케일이 아니다. 새 화면에 960px 을 고정폭으로 새로 박지 않는다." 폭 토큰은 `--cd-w-prose/grid/wide` = 760/1280/1440px(`DESIGN.md:343`, `styles/theme-tokens.css:35-37`) |
| 코드의 960px | 개별 화면에 산재 | `git grep -c '960px' -- app components styles src js index.html` → 56회·35파일(실측). 예: `app/fusion-fortune/fusion-fortune.module.css:1852-1853`, `app/components/HelpDesk.module.css:1` |
| 검수 뷰포트로서의 960 | **있음** | 360·390·960 검수 관행: `docs/context/free-tarot-ux-qa.md:58-59`, `life-calibration.md:79`. 다만 `master-completion-2026-12.md:63`은 "데스크톱은 960 폭으로 지정했지만 CSS 폭 1,066 … 960px 합격 판정 보류"를 기록 |

적용 방침 제안: 960은 "검수 뷰포트"로만 쓰고, 레이아웃 폭은 토큰 3단을 따른다.

### B-4. i18n

| 주장(`지시서:102`) | 판정 | 근거 |
|---|---|---|
| "모든 사용자 노출 문자열은 i18n 키" | **다름(현실은 한국어 직접 문자열이 기본)** | `i18n/hardcoded-korean-baseline.json` total 106,786(app 34,808 / js 33,689 / lib 15,396 / worker 14,898, 실측 — 기준선으로 관리). `master-completion-2026-12.md:79`는 다수 서비스의 i18n 열이 "직접값"임을 기록 |
| React 쪽 구조 | ko는 사전을 건너뜀 | `lib/i18n/useT.ts:82-83` `locale === sourceLocale` 이면 사전 null(실측). ko 원문은 코드에 있고 다른 로케일만 사전을 읽는다 |
| 정적 셸 | 별도 장치 | `index.html`에 `data-cd-trans` 1,526회(실측). 공개 `/`는 `lang="ko" data-cd-no-trans`로 번역을 막는다(`design-canon.md:91`) |
| 저작 로케일 | 일부만 저작 | `i18n/authored/*.json` 실재. `flow-v2-payment-redesign-2026-12-19.md:71` "저작 5로케일 + 영어 복사 7". 로케일 폴더는 `public/i18n/`에 de·en·es·fr·hi·ja·ko·ms·nl·vi 등(실측, 목록 앞 20줄만 확인). 저작 로케일의 정확한 목록을 정한 정본 문서는 `docs/context`에서 찾지 못함(`git ls-files docs/context \| grep -i -E 'i18n\|locale'` 0건) |

신규 화면에 "키 전면 적용"을 요구하면 기존 관행과 달라진다. 최소 기준은 "ko 원문 + `useTPick`/사전 키, 기준선 수치를 늘리지 않는다"가 현실적이다(추정).

### B-5. Android WebView Google OAuth = Custom Tabs

**있음.** `apps/mobile/android/app/src/main/java/com/codedestiny/app/CodeDestinyNavigationPlugin.java:5`, `:178`(CustomTabsIntent), `docs/native-bridge-contract.md:29`(`openAuth` → `@capacitor/browser`, google·naver·kakao만), `:81` "OAuth는 항상 Custom Tabs로 연다(불변 규칙 7)", `docs/app-audit/2026-11-18-android-release-phase0.md:75`. 지시서와 일치.

같은 줄의 `pricing.app.ts`(`지시서:103`)는 **없음**: `git ls-files | grep -i 'pricing\.app'` 0건(실측). 정본은 `worker/lib/app-store-pricing.js`·`app/app/_lib/native-billing.ts`(`flow-v2-payment-redesign-2026-12-19.md:27`). 이 이름은 `docs/prompts/2026-11-18-02-ios-port.md:40`에서 온 것으로 보인다(추정).

### B-6. 브랜드명 정본

| 항목 | 판정 | 근거 |
|---|---|---|
| 정본 파일 | **있음** | `lib/brand/brand-facts.mjs`(97줄). `BRAND_FACTS.service.name = "꿀꿀 운세"`(`:31`), `alternateNames: ["꿀꿀운세", "코드 데스티니", "Code Destiny"]`(`:33`), `spaces`(연이의 꽃정원 / 영냥이, `:65-66`), `formerNames`(`:80`), `findFormerBrandNames`(`:93`) |
| "브랜드명 키 하나"(`지시서:105`) | **다름(하드코딩이 다수)** | `git grep -c` 범위 `app components src js worker lib apps`, 정본·테스트·i18n 경로 제외: "꿀꿀운세" 595회/254파일, "꿀꿀 운세" 640회/201파일(실측). `index.html`: 8회 / 29회. i18n 사전(`i18n`, `lib/i18n`, `public/i18n/ko.json`): 274회/28파일 |
| 확정 결정 | 있음 | 2026-10-15 공식명 "꿀꿀 운세", "꿀꿀운세"는 별칭(`brand-facts.mjs:2,8`, `design-canon.md:10`). 2026-11-13 대표 이름 하나, 영냥이는 상담가·상품 이름(`:9,:47`). 2026-12-06 공간 호칭 "연이의 꽃정원"(`:58-66`). 2026-11-19 "달빛" 계열 이름 폐기(`docs/design/redesign-2026-12/README.md:123`) |
| "월화관" · "月花館" | **레포 전체 0건** | `git grep -l` docs·코드 모두 0(실측). 지시서 `:34` "월화관(月花館) 변경이 검토 중"은 레포에 흔적이 없다 |
| "달빛 예화" · "月花" | 디자인 언어 이름으로만 존재 | "달빛 예화": 문서 57파일·코드 53파일. "月花": 문서 7·코드 10(`styles/theme-tokens.css`, `scripts/design/gen-yehwa-motifs.mjs` 등). `DESIGN.md:167` "달빛 예화(月花) 모티프 — 라인아트 장식 토큰". 브랜드명이 아니라 문양·UI 양식 이름이다 |
| "예화" / yehwa | 코드 식별자 | "예화" 코드 84파일, `yehwa` 188파일(실측) |
| "연화당" | 실제 기능명 | 문서 40·코드 39파일. "달빛 연화당" = `/moonlit-lotus/`(`app/components/HomeMoonlitEntry.tsx:12`, `app/moonlit-lotus/Space.tsx:308`) |

지시서가 브랜드명을 키 하나로 바꾸려면 약 1,200회·수백 파일의 치환이 필요하다. 이름 변경은 별도 RED 작업이다.

### B-7. 작업 방식 차이

| 지시서 | 레포 규칙 | 근거 | 선례 |
|---|---|---|---|
| "Phase마다 별도 브랜치와 PR"(`:92`), "화면 묶음 하나 = PR 하나"(`:186-190`) | main 직접, 브랜치·PR 없음. 쓰는 세션이 둘 이상이면 워크트리 후 main 직접 머지 | CLAUDE.md 절대 규칙 3, `AGENTS.md:19-20`, `docs/context/delivery-and-ci.md:9`, `:48`, `:75` | `discovery-ux-2026-12.md:29`, `flow-v2…:22`, `CONTEXT_AUDIT.md:534` |
| Conventional Commits(`:92`) | 실제 커밋이 이미 그 형식(`feat(webtoon): …`, `docs(handoff): …`) | `git log` | 일치 |
| "Phase마다 새 세션 권장"(`:23`) | 한 세션에서 자동 압축으로 끝까지. 인수인계는 요청·외부 차단 때만 | CLAUDE.md 절대 규칙 7. 단 `delivery-and-ci.md:18`에는 12-16 "길어지면 끊고 새 세션" 문구가 남아 있어 CLAUDE.md와 어긋남(문서 불일치, 범위 밖 보고) | — |
| 진행 상태 `docs/plans/concept-consult/`(`:95`) | `docs/plans/`는 추적 파일에 없음. 진행 상태는 `docs/handoff/<주제>-<날짜>.md`(frontmatter status/updated/next), 지시서 원문은 `docs/prompts/<날짜>-<주제>.md` | `git ls-files docs \| cut -d/ -f2 \| sort \| uniq -c`(handoff 378, prompts 14, plans 0), `git ls-files docs/prompts` | 지시서도 "규약상 다른 위치가 맞으면 규약을 따른다" |
| 서브에이전트 regression-scout·deletion-auditor·paid-gate-auditor(`:94`) | 실재 | `.claude/agents/` 5개 파일(실측) | 일치 |
| 스테이징 → 일부 → 전체(`:197`) | 스테이징은 수동 dispatch, 운영 승격은 명시적 1회 승인 | CLAUDE.md 전달 흐름 절, `delivery-and-ci.md:35-40` | — |

### B-8. Phase 1 디자인 방향

| 지시서(`:119-120`) | 레포 정본 | 판정 |
|---|---|---|
| "달빛 예화(月花) 디자인 언어" | 이미 확정된 기본 UI 계약(2026-10-25 사용자 확정, `design-canon.md:83-94`, `DESIGN.md:428-430`) | **일치.** 새로 정의할 것이 아니라 기존 계약을 따른다 |
| "20~30대 여성" | `PRODUCT.md:9` "한국어(+일·중·영) 사용자 … 위로와 방향성", `design-canon.md:15` "모바일, 위로와 방향을 함께 찾는 사람". 연령·성별 규정 없음 | **다름(정본에 없는 타깃).** 문서에 넣으려면 사용자 결정 |
| "모바일 우선" | `PRODUCT.md:31` "모바일 퍼스트" | 일치 |
| "꿀꿀운세와 영냥이는 같은 토큰 구조에 테마만" | 토큰 정본이 둘로 분리: 꿀꿀 `styles/theme-tokens.css` `--cd-*`, 영냥이 `app/yeongnyangi/night-tokens.css` `--yn-*`(`design-canon.md:42-43`). 영냥이 밤 예화 마스크는 "홈의 `--cd-yehwa-mask-*`와 분리 유지 — 섞지 않는다"(`:49`). "영냥이를 분홍색으로 통일하지 않는다"(`:86`). 스타일 방식도 다름: 영냥이 CSS Modules, 그 밖 Tailwind, 셸은 `index.html`(`:55-57`) | **다름.** 토큰 통합은 기존 결정과 충돌 |
| 신규 화면 형태 | "신규 화면은 몰입형. 전역 헤더·푸터를 붙이지 않는다"(`design-canon.md:59`) | 지시서 탭 구조와 조율 필요 |
| 금지 목록 | 새 hex·`dark:`·`prefers-color-scheme` 금지(`design-canon.md:47`), 미스틱 보라 그라디언트·반복 카드 그리드 금지(`PRODUCT.md:21-22`) | 지시서에 없음 — 추가 제약 |

### B-9. 캐릭터 프로필 시트 위치

**일치.** `docs/context/content-assets.md:7` "원본 폴더는 `D:\CodeDestiny-Build`다", `:9-19` 인물별 참조 파일 표(연이·네오·영냥이·무성·서한비·윤달·흑월). 레포 안 대응 자산: `public/assets/yeongnyangi/original/hero-800.webp`(`design-canon.md:11`), 연이 공식본 `docs/design/character-references/yeoni-profile-v1.png`(`master-completion-2026-12.md:313`, 해시 일치 기록). 이 폴더 자체는 열지 않았다. master-completion이 12-23에 이미 시트를 대조해 장면별 기준 표를 만들어 두었다(`:309-321`) — 재사용 가능.

### B-10. "일부 사용자" 플래그

**없음.** 레포의 플래그는 전부 빌드 시 고정되는 코드 상수다.

- `lib/flow-v2/flags.mjs:1-4` "원격 플래그 계층 없이 코드 상수", `export const FLOW_V2 = true;` — 주석 `:3` "STEP 8 에서 버킷 확장"(미구현)
- `lib/guided-flow/flags.mjs:3` "클라이언트 원격 플래그 계층은 레포에 없다"
- `lib/brand/master-webtoon.mjs:6`
- `worker/lib/engine-rollout.js`의 `ENGINE_ROLLOUT_FLAGS`도 고정 표(`lib/saju/reading-depth-shell.mjs:3` "플래그는 빌드 때 고정된다")
- `git grep -n -i -E 'rollout|bucket(Percent|_percent)|percentage.*flag|flagPercent|hashBucket|inBucket' -- app components src js worker lib apps`(테스트 제외) → 비율·해시 버킷 구현 0건, `ENGINE_ROLLOUT_FLAGS` 참조만(실측)

비율 출시는 FLOW_V2 STEP 8 계획(쿠키/계정 해시 버킷, 기본 0%, `flow-v2…:107`)으로만 존재한다. Phase 7을 하려면 이 장치를 먼저 만들어야 하고, 정적 셸 미러는 플래그 분기가 안 된다는 제약이 있다(`flow-v2…:125`).

---

## 확인하지 못한 것

- `docs/handoff/master-completion-2026-12.md` `:168-304`, `:325-452`(이미지·상담 목차·벤치마크 절)는 읽지 않았다.
- `docs/CONTEXT_AUDIT.md`(550줄)는 `graveyard` 검색 결과 줄만 확인했다. 보관함 통합(12-19) 충돌 기록 여부는 미확인. CLAUDE.md "보관함 분리" 절과 12-19 "One list, read-layer merge"의 문서 정합은 확인하지 못했다.
- `docs/CURRENT_DEV_BASELINE.md`, `toss-human-design`·`yeoni-beauty`·`yeoni-mayi-toss` 핸드오프는 frontmatter만 확인했다.
- 저작 로케일의 정확한 목록(4개인지 5개인지)과 이를 정한 정본 문서. `public/i18n/` 목록은 앞 20줄만 봤다.
- 브랜드명 집계는 경로 패턴 제외 방식이라 테스트·i18n이 일부 섞였을 수 있다(자릿수는 유효).
- FLOW_V2 설계에 "무료 맛보기" 단계가 없다는 것은 핸드오프 문서 기준 추정이며 코드로 확인하지 않았다.
- "6개 엔진"이 정확히 무엇인지(목록)는 정본 문서에서 찾지 못했다.
- `D:\CodeDestiny-Build`는 지시에 따라 열지 않았다.
- 빌드·테스트·실제 화면은 열지 않았다.

## 사용자 결정이 필요한 질문 후보(추천안 먼저)

1. **master-completion(12-23)과 이 지시서의 관계.** 추천: 이 지시서를 상위 계획으로 두고 master-completion의 0단계 진단·캐릭터 시트 표·결정 질문 5개를 Phase 0·3·4 입력으로 흡수한다. 이유: 같은 날 시작했고 화면·시트·문구가 겹쳐 둘을 따로 돌리면 같은 파일을 두 번 고친다.
2. **표준 동선.** 추천: FLOW_V2(운영 중)를 표준 동선으로 확정하고 지시서 동선은 그 위의 차이(무료 맛보기, 후속 질문)만 추가한다. STEP 8을 Phase 7에 흡수. 대안: 새 동선을 별도로 설계(운영 중 동선 2벌이 됨).
3. **홈·목록·탭.** 추천: 12-19·12-22 결정 유지(`/` = 브랜드 관문, 그리드는 `/ggulggul/`, 탭 4개). 지시서의 3탭/6탭은 Phase 1에서 시안으로만 제시하고 따로 승인받는다.
4. **보관함.** 추천: 12-19 "One list, read-layer merge" 유지, 새 상품은 기록 종류만 추가한다. CLAUDE.md 보관함 분리 절과의 문구 정리는 별도 문서 작업.
5. **토큰 구조.** 추천: `--cd-*`/`--yn-*` 분리 유지, 공통 컴포넌트는 사설 토큰으로 두 테마를 받는다. "같은 토큰 구조에 테마만"은 기존 결정(`design-canon.md:49,86`)을 뒤집는 일이라 명시 승인 없이는 하지 않는다.
6. **세계관 이름 "월화관(月花館)".** 추천: 이번 범위에서 제외. 레포에 흔적이 0건이고 브랜드명 하드코딩이 약 1,200회라 별도 RED 작업이다. 12-19 "세계관 이름은 부제로" 유지.
7. **네오 화자 파일럿·discovery-ux stage 3 배포.** 추천: 둘 다 먼저 답을 받고(대기 중인 질문) 그 결과를 Phase 1·6의 출발점으로 삼는다.
8. **Phase 7 "일부 사용자".** 추천: 코드 상수 + 쿠키/계정 해시 버킷(FLOW_V2 STEP 8 계획안)을 한 번 만들어 두 프로그램이 같이 쓴다. 대안: 스테이징 → 전체(버킷 없음, 현행 방식).
9. **타깃 "20~30대 여성".** 추천: 시안 판단 기준으로만 쓰고 PRODUCT.md는 바꾸지 않는다.
10. 묻지 않고 레포 규칙을 적용할 것(선례 있음): 브랜치·PR → main 직접, `_graveyard/` → 3면 확인 후 삭제, 새 세션 → 한 세션, `docs/plans/` → `docs/handoff/`·`docs/prompts/`, 960px → 검수 뷰포트로만, `pricing.app.ts` → 실제 정본 파일.
