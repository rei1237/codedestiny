---
status: done
updated: 2026-12-10
next: 없음(완료). 남은 확인은 다음 실호출 때 약한 장 분량·호칭 효과 실측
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
- 워크트리: `D:\Development\codedestiny-worktrees\change-20261210-164937`, 브랜치 `wt/change-20261210-164937`, BASE `bf07847f4d`, A2 커밋 `7ee2081f8c`(미push)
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
  - check:fast(`node scripts/check-changed.mjs --profile=fast --skip-build`) 는 lint·verify 들을 통과했지만 내가 건 `timeout 1500` 에 전체 jest 가 끊겼다(exit 143, 실패 아님). 그래서 따로 돌렸다: `npm run test:jest` → 538 suites·9,670 tests 통과(1 skipped), `npm run typecheck` 0, 변경 파일 eslint 0.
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
- [x] A1 약한 장 3개 원인 진단(실호출 json 실측). 원인·수치를 이 문서에 기록
- [x] A2 보정 구현 + 오타 교정 + 단위 테스트 + mock 검증 + 원가 문서 B9 → 커밋(원가 상한 불변)
- [x] B1 기존 시각 컴포넌트·데이터 인벤토리(어떤 결정적 값이 결과 객체에 저장돼 있는지) → 이 문서에 표로 기록
- [x] B2 초융합 결과 시각 요약 구현 + 390/1280 전후 캡처·visual-checker → 커밋
- [x] B3 영냥이 ReadingBook 시각 요약 구현 + 캡처·visual-checker → 커밋
- [x] B4 PDF 표 확인
- [x] A3 v3 호칭 교정("질문자님/질문자께서" → '당신'): 원인·실측·v3 전용 프롬프트 규칙·결정적 교정·단위 테스트·mock → 커밋
- [x] B3 보완: 진행 막대 금색 경계(`--yn-deep` 2px) 뒤 390 재캡처·visual-checker
- [x] C 머지·check:pre-push·push·main CI 1회 확인, SEO 영향 기록, 이 문서 status: done, 워크트리 배수(다른 체크아웃에서 `npm run worktree:remove -- 'D:\Development\codedestiny-worktrees\change-20261210-164937'`), 캡처·임시 파일 삭제

## 결과 기록

### A1 원인 진단 (2026-12-10, 실호출 산출물 2회 실측, 과금 호출 0)
12-06 실호출 2회(`…T15-10-27-318Z`, `…T22-47-57-360Z`)에서 같은 세 장이 두 번 다 짧았다. 실제 문단은 한글이 있고 60자 이상인 문단으로 셌다.

| 장 | 1회차 | 2회차 | 원인 |
|---|---|---|---|
| openingMessage(400) | 198자 | 166자 | 문자열 한 필드로 받았다. 요약·맺음은 조각으로 바꾼 뒤 84→137%, 50→116%가 됐다. v3 지시 "짧게 짚고"도 400자 목표와 부딪혔다. |
| integratedReading(8,000) | 6,121자, 24문단, 평균 253자 | 5,214자, 27문단, 평균 191자 | 개수를 260자 기준(6×5)으로 잡았다. 회의 장 문단은 다른 장보다 짧다. 회의 발언은 6개, 평균 약 50자였다(지시는 120자). 상충 영역 timing·work 가운데 work 에 반론이 없어 `COUNCIL_DEBATE_THIN` 이었다. 이어쓰기 1회는 saju 묶음에 쓰였다. |
| natureSection(4,000) | 2,399자, 4×2, 평균 298자 | 2,888자, 실제 8문단 평균 349자와 누출 7칸 | 두 번 다 소챕터마다 실제 문단 2개에서 멈췄다. 2회차는 minItems 4를 채우려고 문단 칸에 스키마 키 이름을 적었다(`artKey`·`questionIds`·`evidenceKeys`·`paragraphs[1] added note`). 중복 문장 6개도 지워졌다. |

- **스키마 키 누출**: tarotSection 5칸, natureSection 7칸, sajuDepthSection 5칸으로 모두 17칸이다. 화면(md)에 그대로 나갔다. 약한 장의 원인이자 표시 결함이다.
- 오타: "가듬고" 4건, "가듬는" 3건, "가듬으세요" 1건으로 8건이다. 흔한 맞춤법 오류 30여 패턴을 두 산출물 md 에서 검색했는데 다른 오타는 0건이었다.
- 범위 밖 관찰(보고만 함): 2회차 본문에 "질문자님", "질문자께서" 호칭이 있었다(v3 계약은 '당신'). "조가 보이면"처럼 낱말이 잘린 곳도 있었다.

### A2 보정 — 커밋 `7ee2081f8c` (워크트리 브랜치, 미push)
| 장 | 이전 개수 | 새 개수 | 근거 |
|---|---|---|---|
| integratedReading | 6×5(260자 기준) | 6×6(225자 기준) | 두 회 평균 문단 약 222자. 6×7은 253자 문단이면 회의 발언을 합쳐 `maxOutputTokens`(27,796)에 거의 닿는다. |
| natureSection | 4×4 | 6×3(소챕터 6 고정) | 소챕터마다 2개만 써도 12×349 ≈ 4.2k |
| openingMessage | 문자열 | `openingMessageParts` 3개(약 200자, 계산 150자) | 요약·맺음 조각화 실측 효과 |
| council.turns | 지시 "6~14개, 120자 안팎" | 7+2×상충 영역 수(최대 14). 2회차라면 11개. 발언은 120~200자로 근거와 생활 장면을 하나씩 담는다. | DEBATE_THIN 원인 |
| 나머지 장 | 그대로 | 그대로 | — |

- 조립 단계에서 스키마 키 이름 문단(60자 미만, 키 형태)을 버린다(`isCouncilSchemaKeyLeak`). 대상은 소챕터 문단, 근거 조각, 요약·서문·맺음 조각이다.
- v3 교정(`applyFusionCouncilQuality`)에 `fixFusionTypos`("가듬-"→"가다듬-")를 더했다. 대상은 본문 장, 회의 발언, 합의문이다. 보고 필드는 `typos` 다.
- v2·플래그 OFF 프롬프트는 바이트 그대로다(v2 해시 테스트 통과). 저장된 결과와 렌더는 건드리지 않았다.
- 원가: 묶음별 `maxOutputTokens` 는 불변이다(12-06 실호출 `calls[].maxOutputTokens` 와 같고, 23묶음 합계 351,488). 그래서 **하드 상한 +약 430원 그대로**다. 현실 추정은 +27~38원/건이다(`docs/analysis/fusion-council-cost-2026-12.md` §B9).
- 테스트:
  - `node scripts/run-mock-tests.mjs jest __tests__/worker/fusion-council-v3.test.js __tests__/worker/fusion-council-quality.test.js __tests__/worker/fusion-group-plan-v2.test.js __tests__/worker/fusion-fortune.test.js` → 4 suites, 159 tests 통과(최종 상수로 v3·quality 47 tests 재통과)
  - `node scripts/verify-fusion-coverage.mjs` → OK(생성 표 변화 없음)
- mock: `node scripts/verify-fusion-fortune-live.mjs --council-v3 --out=.tmp/live/fusion-mock-a2`(`--live` 없음) → PASS, 73,523자, 등급 full. 서문 423/400, 성향 장 4,068/4,000이었다. 회의 장 7,019/8,000은 mock 이 v2 목표 7,000으로 채우기 때문이다. mock 은 목표를 늘 채우므로 파이프라인 확인용이다.
- 남은 위험: 실제 분량 개선은 실호출로만 확인된다(미승인, 미검증). 회의 장 문단이 300자를 넘으면 잘림 재시도 가능성이 있다.

### B1 인벤토리 (2026-12-10, origin/main `68431682c0` 머지 뒤)
12-06 실호출 json(`books[0].result`)과 픽스처(`lib/dev-preview/fixtures/fusion-fortune.ts` `buildCouncilPreview`)로 실측했다.

**초융합 — 결과 객체에 저장된 결정적·구조 값**

| 값 | 위치 | 성격 | 이미 쓰는 화면 | B2 에서 쓴 곳 |
|---|---|---|---|---|
| 합의 매트릭스 `matrix.domains[d].{status,conclusion,cells}` | `councilEvidence` (`lib/fusion-council/agreement-matrix.mjs`) | 의견에서 결정적으로 계산. conclusion 은 입장 코드(advance·pause·adapt·conditional). 픽스처만 자유 글 | `FusionCouncil` CouncilMatrix(결론은 안 보였음) | (a) 수 세기, (b) 기호·결론, (e) 영역 장 머리 |
| 동조·엇갈림 구간 `zones[]` | `councilEvidence` | 결정적 | CouncilTimeline | (a) 동조 목록, (c) 강조 |
| 시기 행 `timingRows[]`(대운·세운·대한·소한·마하다샤·안타르다샤 이름과 기간) | `councilEvidence` | 엔진 계산(의견이 가리킨 행만) | CouncilTimeline | (d) 체계 장 "계산 근거" 칩 |
| 시기 계산 여부 `timingStatus` | `councilEvidence` | 결정적. 숙요·점성·타로는 "해당 계산 없음" | CouncilTimeline | (c) 그대로 |
| 의견 `opinions[].{system,domain,stance,strength,window,evidenceIds}` | `councilEvidence` | LLM 구조 필드를 정규화. evidenceIds 는 경로(값 아님) | 없음(프롬프트 꼬리만) | (d) "살핀 근거" 이름(뜻이 분명한 키만) |
| 회의 `council.{turns,consensus,split}` | `result.council` | LLM 구조 필드 | CouncilTurns·Summary | (a) 모인 결론(4줄 클램프), 갈림 수(매트릭스 없을 때) |
| 질문 `consultationPlan.question` | result | 사용자 입력 | 스레드 첫 말풍선 | (a) |
| 타로 카드 `tarotCards[].{name,orientation}` | result | 뽑기 결과 | ExpertEvidence | (d) 타로 장 칩 |
| 체계 판정 `finalVerdict.systemVerdicts[].stance` | result | LLM 구조 필드 | 판정 패널 | 안 씀(중복) |
| 체계 장 `signals[]` | 각 `*Section` | LLM 구조 필드 | evidenceCrossCheck 경유 | 안 씀 |
| `visualization` | result | v3 실호출에서 비어 있음(`systemScores:[]`) | v1 결과만 | 안 씀 |

- 결과에 **값으로 저장되지 않은 것**: 명궁 주성, 본명숙, 태양·상승 별자리, 라그나 값. 근거 경로 이름만 있다. 그래서 (d)는 값이 있는 체계(사주·자미·베다 시기 이름, 타로 카드)만 "계산 근거"로, 나머지는 "살핀 근거"(항목 이름)로 보이고, 둘 다 없으면 숨긴다.
- 숙요 1년운 해시 점수는 쓰지 않았다.

**영냥이(B3 대상) — 이미 있는 시각 컴포넌트**
- `app/yeongnyangi/_components/ReadingVisuals.tsx`: AtAGlance, TimingTimeline, ElementDistribution, SajuBoard, YearFocus, KeyPoints, AnswerTable, MascotBubble.
- `ReadingCharts.tsx`(휠·차트, `row.charts`), `NatalChartTable.tsx`, `BlockChartHints.tsx`(블록별 사주·점성·베다·숙요 힌트), `LifeTimingConcordance.tsx`(`lifeAccuracy` 뷰: timingRows·transitionConcordance), `ReadingBook.tsx` 장 목차(저장/준비 상태 표시가 이미 있음).
- 데이터: `row.charts`(엔진 차트), `row.manifest`, `chapter.highlights`, `row.tarotSpread`, 정확도 뷰. B3 는 이 컴포넌트를 재사용한다.

### B2 초융합 시각 요약 (2026-12-10) — 커밋 `4eec890abd`(미push)
- 새 파일 `app/fusion-fortune/FusionCouncilGlance.tsx`: (a) `CouncilGlance`(질문·모인 결론·합의/갈림/한 체계만 영역 수·동조 구간), (d) `SystemEvidenceChips`, (e) `DomainAgreementStrip`(영역 장 → 회의 영역: 성향→마음, 시기→시기, 연애·결혼·인간관계→관계, 재물→돈, 직업→일, 건강→건강 리듬).
- `FusionCouncil.tsx`: (b) 칸마다 기호(○ 같음·× 반대·△ 중립·– 근거 없음)+범례+영역 결론(입장 코드→추진·멈춤·조율·조건부), 390 은 3열 격자. (c) 시기 막대 그림을 390 에서도 보이게(이름 칸 3.75rem), 동조 구간 ◆·굵은 민트 테두리, 엇갈림 ◇. 회의 그리드에 `grid-cols-[minmax(0,1fr)]`(표가 칸을 밀어내던 1280 넘침 수정).
- `FusionResultThread.tsx`: 세 컴포넌트는 `council`(v3 한국어 회의 결과)이 있을 때만, `!exporting` 에서만 그린다. v2·플래그 OFF·회의 없는 저장 결과는 렌더 경로가 그대로다. 그림 PDF 캡처 대상(`data-fusion-pdf-section`)이 아니다.
- 테스트: `__tests__/ui/fusion-council-ui.test.mjs` 에 2개 추가(값 표시·데이터 없을 때 숨김·회의 결과에만 배선).
- SEO: `/fusion-fortune/` 결과는 로그인·결제 뒤 클라이언트 렌더라 공개 색인 본문·메타·링크 영향 없음.
- 화면 검수: 로컬 `next dev -p 3217` + `/fusion-fortune/?preview=success&council=v3`(폼 `requestSubmit` 으로 프리뷰 결과를 띄움), headed Chrome, 390·1280 전후 캡처. 문서 가로 넘침 390·1280 모두 0. DOM 측정: 1280 합의표·시기 그림 폭 548(본문 칸 안), 390 합의표 307·시기 그림 322.
- visual-checker 판정(3회):
  - 1회차 실패: 1280 합의표·시기 그림이 본문 칸을 넘었다(회의 grid 항목이 표 폭만큼 늘어남) → `grid-cols-[minmax(0,1fr)]` 로 고침.
  - 2회차: 1280 넘침 해결. 390 3열 격자, 직업 장 입장 줄(390 3열·1280 6열), 사주 "계산 근거" 칩 통과. 대비는 측정한 39곳 모두 4.5:1 이상(본문 15.1, ink-3 8.2+, ink-4 6.3+, 칩 6.1~9.8). 색 외에 기호로도 구분된다.
  - 3회차: 390 시기 그림·2039 눈금·구간 카드 테두리 잘림 없음, 막대 16px, "해당 계산 없음" 7.9:1. 구간 날짜가 줄 중간에서 끊기던 것은 `whitespace-nowrap` 으로 고쳤다.
- 남긴 저위험: 1280 표의 "– 근거 없음" 칩이 두 줄로 꺾인다(띄어쓰기에서 꺾여 읽기는 된다). 표 칩에 nowrap 을 다시 걸면 7열이 548px 를 넘어 가로 스크롤이 생기므로 그대로 뒀다. 사주 장 상징 이미지가 alt 만 보이는 빈 박스인 것은 변경 전과 같다(범위 밖).
- 검증: `node --test __tests__/ui/fusion-council-ui.test.mjs` 8/8, `fusion-fortune.static`·`fusion-value-preview.static` 25/25, `verify-fusion-fortune-stage-flow` PASS, `npm run typecheck` 오류 0, 변경 파일 eslint 오류 0(기존 `<img>` 경고 1), `npm run test:jest` 538 suites·9,670 tests 통과(1 skipped), `node scripts/check-changed.mjs --profile=fast --skip-build`(critical 자동 승격) exit 0. 과금 LLM 호출 0.
- 캡처(보고용 9장, git 무시 경로): `.tmp/captures/readability/` — before/after-390-top, after-390-glance, before/after-390-timeline, after-390-career-head, before/after-1280-matrix, after-1280-saju-head. C 단계에서 지운다.

### B3 영냥이 ReadingBook 시각 요약 (2026-12-10) — 커밋 `ae27d96e22`, sitemap 서명 `2fa63d6081`(미push)
- 새 파일 `app/yeongnyangi/_lib/chapter-evidence.ts`: `chapterEvidence`(장에 연결된 저장 차트 그룹 `chapterIds` 에서 체계마다 근거 하나. 여러 체계 장은 이 장에 좁게 연결된 그룹 먼저, 한 체계 장은 중심 근거 먼저(일주·명궁·본명숙·라그나·태양·현재 카드). 시기 그룹·오행 분포·점성 각(두 행성 사이)·빈 자미 궁은 제외, 타로 역방향 표기), `comparisonIndex`, `systemConclusionRows`, `timingStatusLabel`.
- `ReadingVisuals.tsx`: (a) `ChapterEvidence`(장 제목·요약 아래 "이 장의 계산 근거" 칩, 단품은 체계 이름 생략·최대 3개), (c) `SystemConclusions`(체계 비교 장 `*-comparison` 머리의 "체계별로 본 요지" 표: 체계·시기 계산 여부(●/–)·계산 근거·요지(그 체계 첫 장의 highlights[0] 또는 summary, 장 링크). 600px 이하에서 카드형으로 쌓음. 행이 2개 미만이면 숨김). 그 장에서는 칩 대신 표만 보인다.
- `LifeTimingConcordance.tsx`: (b) 체계별 카드, 행은 "지금/다음 배지+이름 / 괄호 설명(둘째 줄) / 기간"으로 통일, 720px 이상은 기간 오른쪽 열. "다음" 배지 채움·테두리 강화, 해당 계산 없음 체계는 점선 칩. 기존 `<li data-relation…>` 구조와 테스트는 유지.
- `ReadingBook.tsx`: (d) 목차 요약 아래 4px 진행 막대(`data-reading-progress-bar`, aria-hidden: 저장된 장 띠 + 금색 현재 위치). 칩·표는 한국어 책에서만(문구가 한국어뿐), 차트가 없으면(상징 상담·환불) 자동으로 숨김. 저장 데이터·매니페스트는 건드리지 않는다.
- 영냥이 이미지: 새 이미지 없음(기존 Paw 아이콘만).
- 테스트: 새 `__tests__/ui/yeongnyangi-reading-evidence.test.mjs`(4개: 칩 선택 규칙, 요지 표 행·빈 표 숨김, ReadingBook 한국어 한정·진행 막대 aria-hidden 배선, B4 PDF 비캡처).
- 화면 검수: mock 주문을 `scripts/yeongnyangi-life-live.mjs` 사본(mock, 과금 0)으로 만들고 `presentFortune` 출력을 `scripts/lib/yeongnyangi-mobile-payment.mjs` `fixtures()` 의 `/api/yeongnyangi/requests/:id` 응답으로 넣어 `/yeongnyangi/result/?id=…` 를 열었다(로컬 `next dev -p 3217`, headed Chrome). 오마카세 fusion_all(45장)·모둠 fusion_saju_ziwei(35장)·단품 saju_salmon(8장) × 390·1280. 문서 가로 넘침 6경우 모두 0. 정확도 플래그는 그 스크립트 프로세스 안에서만 켰다(운영 OFF 그대로).
- visual-checker(3회): 1회차(변경 전) — 근거가 장 머리에 없음, 시기표 괄호 중간 줄바꿈·배지 위치 들쭉날쭉, "다음" 배지 테두리 3.00:1, 목차 진행 표시 없음. 2회차(변경 후) — 넘침 없음, 칩 글자 10.5~15:1, 테두리 3.21:1, 시기표 정렬 통일, 요지 표 390 카드형 통과. 미달 2건(진행 띠 2.96:1, 점선 칩 2.73:1)과 1280 상태 문구 꺾임 → 띠 `color-mix(--yn-line 80%, --yn-ivory)`, 점선 `--muted`, 첫 열 9.5rem·nowrap, 칩 `max-width:100%`. 3회차 — 띠 4.39:1, 점선 9.45:1, 1280 상태 한 줄, 칩 넘침 없음. 금색 위치 대 띠 2.38:1 → 금색 끝에 `--yn-deep` 2px 경계를 넣었다(재캡처 판정은 안 함).
- 캡처(보고용 12장): `.tmp/captures/readability/yn-{before,after}-*.png`. C 단계에서 지운다.
- 검증: 관련 node 테스트(`yeongnyangi-reading-evidence` 4, `yeongnyangi-reading-invariance`·`yeongnyangi-life-accuracy` 포함 28/28, result-focus·question-flow·memo·tarot-order 32/32), `npm run typecheck` 0, 변경 파일 eslint 오류 0(경고 6은 기존 `<img>`, 변경 전과 동일), `npm run test:jest` 538 suites·9,673 tests 통과(1 skipped), `npm run sitemap:check` 처음 FAIL(드리프트: 영냥이 로케일 경로 + 머지로 들어온 fortune-tea-house·heukwol 등) → `sitemap:generate` 후 통과, 별도 커밋. check:fast 는 아래 B4 줄.
- SEO: `/yeongnyangi/result/` 는 로그인·결제 뒤 클라이언트 렌더라 공개 색인 본문·메타·링크 영향 없음. sitemap 은 소스 서명만 갱신.
- 남은 위험·미검증: 진행 막대의 "저장 안 된 장이 섞인" 상태는 캡처하지 못했다(부분 저장 fixture 가 다른 화면으로 이어짐). 칩은 한국어 책만이라 외국어 책은 변경 없음. 실제 운영 주문의 블록 앵커(BlockChartHints)와 칩이 같은 값을 두 번 보일 수 있다(장 머리 요약 vs 소절 강조, 의도된 중복).

### A3 v3 호칭 교정 (2026-12-10, 과금 호출 0)
- 실측(`…T22-47-57-360Z.md`): "질문자께서" 5건, "질문자님을" 2건, "질문자님의" 1건, 합계 8건. 위치는 tarotSection 1, executiveSummary 1, finalVerdict.rationale 2, closingMessage 3, loveSection 1. 1회차(`…T15-10-27-318Z.md`)는 0건.
- 원인: 초융합 프롬프트에 "질문자"라는 낱말은 없다(git grep 0). 대신 지시문이 읽는 사람을 3인칭 "사용자"·"고객"으로 가리키고, 호칭 규칙은 화자 표 일부(v3 네오·연이)에만 있다. 서두·요약·판정·맺음을 쓰는 중립 화자에는 호칭 규칙이 없어서, 모델이 운세 상담의 흔한 3인칭 "질문자(님)"를 골랐다.
- 프롬프트(v3 전용): `lib/fusion-council/council-v3.mjs` 에 `COUNCIL_V3_ADDRESS_RULE` 을 추가했다. 내용은 "지시문의 '사용자'·'고객'은 읽는 사람이고, 부를 때는 존댓말 '당신'이며, '질문자(님)'·'고객(님)'·'사용자'·'내담자'는 쓰지 않는다"이다. 이 규칙은 `fusion-fortune-prompt.js` 의 v3 프리미엄 지시(`COUNCIL_V3_BODY_INSTRUCTION` 뒤)에만 붙는다. 그래서 v2·plan2 프롬프트 해시 테스트는 그대로 통과한다. 출력 토큰 상한은 바꾸지 않았다(원가 불변, 입력이 묶음마다 약 100자 늘 뿐이다).
- 결정적 교정: `worker/lib/fusion-council-quality.js` 에 `fixFusionAddress` 를 추가했다. 높임 표지가 붙은 2인칭 쓰임만 바꾼다.
  - "질문자(님|분)께서" → "당신이"(께서는 → 당신은)
  - "질문자(님|분)께" → "당신에게"
  - "질문자님/질문자분" → "당신". 받침이 같아서 뒤 조사가 그대로 맞는다.
  - 맨 "질문자"(질문자가·질문자의 등)는 3인칭(타로 포지션 이름 등)일 수 있고 조사까지 바꿔야 해서 건드리지 않는다(과교정 방지).
  - 앞 글자가 한글이면 바꾸지 않는다.
  - 적용 범위는 오타 교정과 같다(본문 장 content, finalVerdict.rationale, 회의 발언, 합의문). 보고 필드는 `address` 이고 `[fusion-council-quality]` 로그 조건에 들어간다.
- 산출물 2회차 md 에 교정기를 돌린 결과: 8건 → 8건 교정, 남은 "질문자" 0. 교정 뒤 문장(예: "당신이 마주한 지금의 흔들림은", "길로 당신을 이끌어 줄 것입니다")의 조사가 맞는다.
- 테스트: `node scripts/run-mock-tests.mjs jest __tests__/worker/fusion-council-v3.test.js __tests__/worker/fusion-council-quality.test.js __tests__/worker/fusion-group-plan-v2.test.js __tests__/worker/fusion-fortune.test.js` → 4 suites, 163 tests 통과. 새 테스트는 4개다: v3 모든 묶음에 규칙이 있고 plan2 에는 없음, 호칭 교정·조사, 맨 질문자 불변, 장·판정·회의 적용.
- mock: `node scripts/verify-fusion-fortune-live.mjs --council-v3 --out=.tmp/live/fusion-mock-a3`(`--live` 없음) → PASS, 73,523자, full, "질문자" 0건.
- 남은 위험: 맨 "질문자가/질문자의" 형태가 실호출에 나오면 교정되지 않는다(프롬프트 규칙만 막는다). 실제 효과는 다음 실호출에서만 확인된다(미검증).

### B3 보완 재캡처 (2026-12-10)
- mock 주문(`scripts/yeongnyangi-life-live.mjs` 사본, `presentFortune` 출력 저장, 호출 45회 모두 mock, 토큰 0)을 `fixtures()` 로 띄웠다. 로컬 `next dev -p 3217` 와 headed Chrome(channel chrome)에서 `/yeongnyangi/result/?id=…` 390 의 목차 요약 행을 캡처했다. dev 서버는 PID 트리로 종료했다.
- DOM: 막대 320×4, 금색 7px, `box-shadow: rgb(11,18,32) 2px 0 0`, 문서 가로 넘침 0.
- visual-checker: 4항목 모두 통과.
  - 금색 대 경계 11.33:1, 경계 대 회색 띠 4.75:1. 금색은 이제 띠와 맞닿지 않는다(금색 대 띠 2.38:1 은 그대로라 경계가 빠지면 다시 미달).
  - 띠 대 행 배경 4.39:1, 요약 글자 14.95:1, 잘림·넘침 없음.
  - 미확인: DPR 2·3 의 경계 두께, 진행률 100% 미만일 때 띠와 트랙의 경계.

### B4 PDF 표 확인 (2026-12-10)
- 영냥이 PDF(`lib/pdf/export-yeongnyangi-report-pdf.ts`·`yeongnyangi-report-plan.ts`)는 저장된 행 데이터로 jsPDF 에 직접 조판한다. 화면 캡처(html2canvas·querySelector)가 없어 B3 칩·요지 표·진행 막대가 섞일 경로가 없다. 저장 차트 표는 `drawGridTable` 텍스트 격자로 나간다(origin/main `bd01060d5c`·`65dd3b40b4`). 체계 요지는 기존 부록 "체계별 핵심 해석 비교"가 텍스트로 싣는다.
- 초융합 PDF(`export-fusion-report-pdf.ts` + `fusion-report-plan.js`)도 데이터 조판이다. 합의·시기 표는 origin/main `f6df16e4e7` 가 텍스트 표로 넣었다. B2 의 CouncilGlance·SystemEvidenceChips·DomainAgreementStrip 은 `!exporting` 에서만 그리고 `data-fusion-pdf-section` 밖이라 글꼴 실패 때의 html2canvas 대체 경로(`captureTargets: [data-fusion-pdf-section]`)에도 들어가지 않는다.
- 테스트: `fusion-pdf-council-tables` 1, `yeongnyangi-pdf-charts` 1, `yeongnyangi-report-pdf-export` 2, `yeongnyangi-pdf-lifecycle.behavior` 4, `fusion-council-ui` 8 모두 통과. 새 테스트에 "영냥이 PDF 는 화면을 캡처하지 않는다" 가드를 더했다.
- check:fast: `node scripts/check-changed.mjs --profile=fast --skip-build --base=459ea390f1`(main 머지 포함 범위라 critical 자동 승격, 전체 jest 538 suites·9,673 tests 포함) exit 0. 과금 LLM 호출 0, 실결제 0.

### C 마무리 (2026-12-10)
- 머지: `git fetch origin && git merge --no-edit origin/main` → Already up to date. `npm run sitemap:check` → OK(1,118 URL, 재생성 불필요). `npm run check:pre-push` → exit 0.
- push: `git push origin HEAD:main` → `0a3dd8e6a7..bbcb5874dc`(12커밋: A2·B2·B3·B4·A3·sitemap·문서). push 직전 main CI(`PR CI` run 48511775012)는 success였다. 이 push 의 CI 는 한 번만 확인했고, 결과는 보고에 적는다. 운영 배포(production dispatch)는 하지 않았다(미승인).
- SEO 영향: 없음. `/fusion-fortune/` 결과와 `/yeongnyangi/result/` 는 로그인·결제 뒤에 클라이언트에서 렌더하는 화면이라 공개 색인 본문·title/description/H1·canonical·hreflang·robots/noindex·내부 링크가 바뀌지 않는다. A3 은 서버 생성 본문 교정이라 공개 URL 과 무관하다. sitemap 은 B3 때 소스 서명만 갱신했다(`2fa63d6081`).
- 정리: 보고용 대표 캡처 4장은 `D:\Development\code-destiny\Claude outputs\readability-2026-12-10\` 로 옮기고, 나머지 캡처·mock 산출물·임시 스크립트는 지운다. 워크트리는 main 체크아웃에서 `npm run worktree:remove` 로 배수한다.
