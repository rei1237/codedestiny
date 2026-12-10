---
status: in-progress
updated: 2026-12-10
next: A1 — 초융합 v3 약한 장 3개(openingMessage·integratedReading·natureSection) 원인 진단
---

# 초융합 약한 장 보정 + 영냥이·초융합 결과 가독성(차트·표·이미지)

## 첫 행동
1. 워크트리에서 `git status`, `git log --oneline -3` 으로 상태를 확인한다. 그 뒤 `git fetch origin && git merge --no-edit origin/main` 으로 따라잡는다.
2. 아래 단계에서 체크되지 않은 첫 항목부터 진행한다. 단계가 끝날 때마다 이 문서의 체크박스와 결과를 갱신하고 커밋한다.

## 요청 원문 (2026-12-10)
> 개선 후보들 개선해주도록해주고 mock으로만 검증해 그리고 영냥이 서비스 전반과 초융합 운세 등의 환경에서 차트나 표, 이미지 등을 활용해서 가독성을 좋게 만들어줘

"개선 후보"는 12-06 초융합 v3 운영 실호출에서 목표보다 짧게 나온 세 장과 결과물 오타를 가리킨다.
- 실호출 산출물(main 체크아웃, 미추적): `D:\Development\code-destiny\Claude outputs\live-2026-12-06\fusion-council-v3-2026-12-05T22-47-57-360Z.{md,json}`
- 장별 실측(목표 대비): openingMessage 166/400(42%), integratedReading(마스터 회의 장) 5,214/8,000(65%), natureSection 2,888/4,000(72%)
- 나머지 장은 90~170%로 정상이다.
- 결과물 오타: closingMessage 의 "가듬고"(→ 가다듬고). 같은 계열의 흔한 오타를 결정적으로 교정할 수 있는지 본다.

## 지금 상태
- 워크트리: `D:\Development\codedestiny-worktrees\change-20261210-164937`, 브랜치 `wt/change-20261210-164937`, BASE `bf07847f4d`
- `node_modules`, `.env.local`, `.env.cloudflare.local` 은 정션이다. 절대 수정하거나 출력하지 않는다.
- main 체크아웃(`D:\Development\code-destiny`)은 423커밋 뒤처져 있고, 다른 세션의 미커밋 파일이 있다. 거기서는 작업하지 않는다.
- 운영 상태: 초융합 v3 플래그 `FUSION_COUNCIL_V3_ENABLED = "true"`(양쪽 toml, 12-06 운영 배포 run 47640360320). 영냥이 정확도 플래그 `YEONGNYANGI_LIFE_ACCURACY_V2_ENABLED` 는 OFF(미승인)이다.
- 세션 상태 파일: `d:\Development\code-destiny\.claude\state\a706952e.md` (이전 작업 기록, 참고용)

## 승인 상태
- 승인됨: mock 검증만. 과금 LLM 실호출은 **0회**("mock으로만 검증해").
- 승인되지 않음: 실호출, 운영 배포(production dispatch), 영냥이 플래그 ON, 원가 증가(출력 토큰 상한 증가는 원가 증가로 본다. 필요하면 수치와 함께 멈추고 묻는다).
- push 는 허용된다(스테이징까지, 배포 아님). 안정 시점에 origin/main 으로 머지해 push 한다.

## 작업 규칙과 함정
- **main 직접 흐름**: PR 을 만들지 않는다. 워크트리에서 커밋한 뒤 `git fetch && git merge origin/main` → `npm run check:pre-push` → `git push origin HEAD:main` 순서로 올린다.
- **커밋 단위**: 무관한 변경은 섞지 않는다. 커밋 전에 `git status` 와 `git diff --stat` 을 본다.
- **검사**: `node scripts/check-changed.mjs --profile=fast --skip-build` 를 한 번 돌린다. 커밋된 워크트리에서는 변경 없음으로 건너뛰므로 `--base=<SHA>` 를 붙인다. 전체 jest 를 포함하면 10분쯤 걸리니 백그라운드로 돌린다.
- **jest**: `node scripts/run-mock-tests.mjs jest <files>` 로 돌린다(plain `npx jest` 는 ESM 오류가 난다). `__tests__/ui` 는 `node --test` 로 돌린다.
- **CRLF**: `lib/fusion-council/council-v3.mjs` 등 CRLF 파일은 Edit 가 줄끝을 떨굴 수 있다. node 스크립트로 줄끝을 보존해 편집하거나, 편집 후 `git diff` 로 확인한다.
- **생성 표**: 커버리지 생성 표가 바뀌면 `node scripts/verify-fusion-coverage.mjs --write` 를 실행한다.
- **sitemap**: `app/**`·`worker/yeongnyangi/**` 를 수정하면 sitemap lastmod 서명이 바뀔 수 있다. 머지 뒤 `npm run sitemap:check` 를 돌리고, 낡았으면 `npm run sitemap:generate` 결과를 커밋한다.
- **정적 셸 미러**: `index.html` 계열을 수정하면 `npm run sync:public` 을 돌리고 미러 파일도 커밋한다. 이번 작업은 App Router 쪽이 주 대상이다.
- **바이트 동일성**: 플래그 OFF·저장된 결과의 렌더는 바이트 단위로 유지한다. 저장된 v2 결과와 영냥이 저장 매니페스트는 불변이다(`yeongnyangi-reading-invariance` 스냅숏).
- **차트 데이터**: 차트·표는 **저장된 결정적 데이터**(councilEvidence, 시기표, 명식 값)에서만 그린다. LLM 본문을 파싱해 수치를 만들지 않는다.
  - 데이터가 없는 체계는 "해당 계산 없음"으로 표시한다.
  - 해시로 만든 숙요 1년운 점수(`worker/lib/sukuyo-yearly.js:35`)는 근거로 쓰지 않는다.
- **디자인 정본**: [design-canon](../context/design-canon.md) 을 먼저 읽고, 세부는 [design-and-ui](../context/design-and-ui.md) 를 본다. LLM 본문은 존댓말 '당신'이다. 영냥이가 주인공이고 연이는 보조다.
- **스크린샷 판정**: 스크린샷은 메인 컨텍스트에서 Read 하지 않는다. `visual-checker` 에이전트에 판정을 맡긴다.
- **SEO**: 결제 결과 화면은 noindex 정책을 유지한다. 공개 URL 에 영향이 없으면 "영향 없음"으로 기록한다.
- **삭제 금지**: 요청 밖 기능·라우트·콘텐츠는 삭제하지 않는다. 결제·이용권·가격 파일은 손대지 않는다.

## 설계

### A. 약한 장 보정 (mock 만)
- **진단부터**: 원인을 먼저 확인한다. 12-06 보정과 같은 계열일 가능성이 높다. 즉 스키마 항목 개수가 실측 문단 길이보다 큰 글자 수를 가정해, 개수가 모자랄 수 있다. 관련 위치:
  - `lib/fusion-council/council-v3.mjs`: `COUNCIL_V3_ITEM_COUNT_CHARS = 260`, `councilV3ParagraphCount`, `councilV3PartCount`
  - `worker/lib/fusion-fortune-prompt.js`: 그룹별 스키마·minItems
  - opening 은 짧은 필드라 별도 경로일 수 있다.
  - 회의 장은 `turns[]` + consensus + split 구조라, 발언 수와 발언 길이 하한이 분량을 정한다.
  - 실호출 json 의 각 장 항목 수와 항목 길이를 실측해 원인을 확정한다(`books[0].result`, `books[0].calls`).
- **고칠 때 원칙** (CLAUDE.md 원칙 17):
  - 목표만 올리고, 하한은 목표의 약 80% 이하로 둔다.
  - 출력 토큰은 목표 상한 + 머리말 + thinking 이상으로 둔다.
  - 형식 상한은 거부하지 않고 결정적으로 교정한다.
  - **하드 원가 상한(약 +430원/건)이 늘면 멈추고 묻는다.**
- **회의 장**: 발언 개수 하한을 상충 영역 수에 맞춘다. 발언마다 근거와 생활 장면을 붙이게 하는 방향이다. 발언을 늘릴 때는 v3 말투(존댓말·'당신')를 유지한다.
- **오타 교정**: 결정적 교정 사전에 "가듬" → "가다듬" 같은 확실한 오타만 추가한다. 기존 교정 위치를 먼저 찾는다(`worker/lib/fusion-council-quality.js`, `paid-report-quality.js` 근처). 과교정 위험이 있는 패턴은 넣지 않는다.
- **검증**:
  - jest: `__tests__/worker/fusion-council-v3.test.js`, `fusion-group-plan-v2`, `fusion-fortune.test.js`
  - mock: `node scripts/verify-fusion-fortune-live.mjs --council-v3 --out`(`--live` 없이). mock 은 목표까지 채워 주므로 파이프라인 확인용이다.
  - 새 개수와 목표의 관계는 단위 테스트로 고정한다(곱 ≥ 목표 × 0.85).
  - 원가 문서 `docs/analysis/fusion-council-cost-2026-12.md` 에 §B9 를 추가한다.

### B. 가독성: 차트·표·이미지
**방향**: 긴 본문 사이에 "한눈에 보는" 시각 요약을 넣는다. 새 데이터를 만들지 않는다. 이미 계산·저장된 결정적 값만 시각화한다.

- **B1 공용 시각 컴포넌트** (먼저 기존 것을 찾는다 — 원칙 6·15):
  - 초융합: `app/fusion-fortune/FusionCouncil.tsx`(회의 카드·합의 매트릭스·시기 타임라인이 이미 있다), `FusionSectionBody.tsx`, `FusionResultThread.tsx`
  - 영냥이: `app/yeongnyangi/_components/ReadingBook.tsx`, `LifeTimingConcordance.tsx`
  - 그 밖의 기존 차트 컴포넌트(오행 막대, 명식 표 등)를 grep 해서 재사용한다. 차트 라이브러리를 새로 추가하지 않는다. SVG·CSS 로 그린다.
- **B2 초융합 결과에 넣을 것**:
  - (a) 맨 위 "한눈 요약 카드": 질문 한 줄, 합의 결론 한 줄, 갈림 개수, 동조 구간
  - (b) 영역 × 체계 합의 매트릭스: 이미 있으면 모바일 가독성을 개선한다. 색 + 기호를 함께 써서 색맹에도 대응한다.
  - (c) 시기 타임라인: 동조 구간을 하이라이트한다.
  - (d) 체계 장 머리에 핵심 근거 칩(대운 간지, 명궁 주성, 마하다샤, 숙, 태양·상승, 카드 이름)
  - (e) 영역 장(연애·재물·일·건강 등) 머리에 "이 장의 결론 한 줄 + 체계별 동의 아이콘"
  - 마스터 아바타는 `components/fortune/master-profiles.ts` 를 재사용한다.
- **B3 영냥이 결과(모둠·오마카세·단품 공통 ReadingBook)**:
  - (a) 장 머리 핵심 근거 칩
  - (b) 시기표(LifeTimingConcordance)의 모바일 가독성을 개선한다.
  - (c) 체계 비교 장(comparison 등)에 체계별 결론 표
  - (d) 장 목차 진행 표시
  - 영냥이 캐릭터 이미지는 기존 자산만 쓴다([content-assets](../context/content-assets.md)). 새 이미지 생성은 하지 않는다.
- **B4 PDF**: `lib/pdf/fusion-report-plan.js` 등에서 표는 텍스트 표로 출력되는지 확인한다. 깨지지 않는 것까지만 본다.
- **화면 검수**:
  - 로컬 dev 와 mock 픽스처로 연다. 초융합 프리뷰는 `/fusion-fortune/?preview=success&council=v3` 이다. 영냥이는 기존 프리뷰나 픽스처 경로를 찾는다.
  - 변경 전과 후를 390px·1280px 로 캡처한다. 캡처는 `.tmp/captures/` 에 두고 끝나면 지운다. 판정은 visual-checker 에 맡긴다.
  - 사용자 메모리: UI 작업은 headed 브라우저로 수정 과정을 보여 주는 것을 선호한다. 가능하면 headed 로 연다.
- **성공 기준**:
  1. 390px 에서 표·차트가 가로 스크롤 없이 읽히거나, 의도된 가로 스크롤이면 스크롤 힌트가 있다.
  2. 대비는 WCAG AA 다.
  3. 데이터가 없으면 컴포넌트를 숨기거나 "해당 계산 없음"으로 표시하고, 빈 껍데기를 두지 않는다.
  4. 저장된 v2 결과와 플래그 OFF 렌더에서 기존 바이트·스냅숏 테스트가 통과한다.
  5. `npm run check:fast` 가 통과한다(typecheck·lint·관련 테스트).

## 단계
- [ ] A1 약한 장 3개 원인 진단(실호출 json 실측). 원인·수치를 이 문서에 기록
- [ ] A2 보정 구현 + 오타 교정 + 단위 테스트 + mock 검증 + 원가 문서 B9 → 커밋(원가 상한이 늘면 멈추고 보고)
- [ ] B1 기존 시각 컴포넌트·데이터 인벤토리(어떤 결정적 값이 결과 객체에 저장돼 있는지) → 이 문서에 표로 기록
- [ ] B2 초융합 결과 시각 요약 구현 + 390/1280 전후 캡처·visual-checker → 커밋
- [ ] B3 영냥이 ReadingBook 시각 요약 구현 + 캡처·visual-checker → 커밋
- [ ] B4 PDF 표 확인
- [ ] C 머지·check:pre-push·push·main CI 1회 확인, SEO 영향 기록, 이 문서 status: done, 워크트리 배수(다른 체크아웃에서 `npm run worktree:remove -- 'D:\Development\codedestiny-worktrees\change-20261210-164937'`), 캡처·임시 파일 삭제

## 결과 기록
(각 단계가 끝날 때 채운다)
