---
status: in-progress
updated: 2026-12-15
next: "2.1 영냥이 — 착수 전에 '사용자 결정' 절 D1·D2(가능하면 D3 안전 문구) 답을 메인 세션에서 받는다. 새 워크트리에서 영냥이 28개·fortune-chat-* 를 consultation-voice 정본대로 고치고, 끝난 상품은 config/consultation-voice-manifest.json 에서 pending→enforced 로 바꿔 채점기를 문다"
---

# 전 상담 "마스터 직접 상담" 개편 (2026-12-15)

## 첫 행동

1. 공유 체크아웃 `d:\Development\code-destiny`에서는 아무것도 바꾸지 않는다. 금지 명령은 pull·reset·stash·checkout·clean이다.
   - 최신 문서를 읽는 방법: `git -C d:\Development\code-destiny fetch origin` 실행 후 `git -C d:\Development\code-destiny show origin/main:docs/handoff/consultation-voice-overhaul-2026-12-15.md`
2. 새 워크트리를 만든다.
   - `Set-Location d:\Development\code-destiny; .\scripts\create-safe-worktree.ps1 -Slug <단계-slug>`
   - 출력에 나온 `WORKTREE=` 경로로 이동한다.
   - 예외: 2.2 진로는 기존 워크트리를 재사용할 수 있다(지금 상태 참고).
3. 인벤토리 [consultation-voice-audit-2026-12-15](../context/consultation-voice-audit-2026-12-15.md)에서 해당 상품 행, 7절(같이 고칠 테스트), 10절(변경 목록)을 읽는다. 그다음 `next` 단계부터 진행한다.
4. 마무리 순서는 다음과 같다.
   1. 이 문서의 체크박스와 결과(SHA)를 갱신한다.
   2. 검증한 파일만 커밋한다(`git add .` 금지).
   3. `npm run check:pre-push`
   4. `git push origin HEAD:main`을 단독으로 실행하고 exit code를 확인한다.
   5. **다른 체크아웃에서** `npm run worktree:remove -- <경로>`로 워크트리를 배수한다.
   6. 요약을 돌려준다.

## 지금 상태

- **0단계(인벤토리) 완료.** 커밋 `f2fbb9355b`(감사 문서 + 이 문서)와 SHA 기록 후속 커밋, main에 push. 기준은 origin/main `d000fffab5`다. 1단계부터는 새 워크트리에서 시작한다.
- **0단계 워크트리** `D:\Development\codedestiny-worktrees\consultation-voice-audit-20261215-030953`(브랜치 `wt/consultation-voice-audit-20261215-030953`)는 push 뒤 배수했다.
- **1단계(공통 장치) 완료.** `bf435ebc84`·`2812353615`·`b78fcacc08`를 main에 push했다(기준 origin/main `602ed13f7c`). 워크트리 `consultation-voice-common-20261215-034043`은 push 뒤 배수했다. 상품 연결은 아직 0개다 — 2단계에서 상품별로 붙인다.
- **진로 워크트리** `D:\Development\codedestiny-worktrees\neo-counselor-voice-20261215-005847`
  - 브랜치 `wt/neo-counselor-voice-20261215-005847`, base `3555850e29`, 변경 0
  - 12-15 03시 기준 origin/main보다 5커밋 뒤
  - 2.2에서 `git merge origin/main` 후 재사용하거나, 쓰지 않으면 배수한다.
- **공유 체크아웃:** main `ea615809aa`, origin/main보다 약 596커밋 뒤, 다른 세션의 미커밋 파일이 있다.
- **이전 이력:** 세션 상태 파일 `d:\Development\code-destiny\.claude\state\9a4d44de.md`
  - 흑월 v3: 1~198행
  - 진로 1~7차 실호출: 221~234행
  - 진로 최신 실호출 원문: `D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\neo-live7\report-full.md`

## 승인 상태

**계획 승인일:** 2026-12-15
- 계획 파일: `C:\Users\user\.claude\plans\pasted-content-id-2f15-melodic-popcorn-of-9a4d44de-af8a-4875-8919-fd226c275a7c.md`
- 진로 세부 계획: `...-agent-ac54c16c9d265a86b.md`. 최신 요청 전에 쓴 것이므로 본 계획이 우선한다. 달라지는 점: 장 축소, 결과 안 면책 블록 없음, 실천·로드맵은 표.

**사용자 요청 원문 (2026-12-15, 모두 이번 범위)**
1. "흑월 이외에도 뽑아놓은 결과들이 있을것이니 한번 보여줘 / 일단 문장이 너무 기계적인데 사주 풀이를 해주듯이 자녀의 사주를 봐주는 느낌으로 개선되어야할것 같고 하나의 주제마다 너무 글이 짧으니까 좀 더 길고 구체적으로 설명되도록해주면 좋겠고 먼저 자녀의 타고난 사주와 성향에 대해서 풀이를 해주고 대운도 고려를 해줘 상담사 어투로 바꿔줘"
2. "떠오른 생각에 근거를 붙여 서로 다른 방식으로 표현해 보세요. 이런 문장은 이상하니까 타고난 적성에 대해 딱 짚어줘야하고 전반적으로 모든 상담들이 이런식으로 나오면 안돼 직관적으로 나와야한다 알기 쉽고"
3. "흑월 경고도 한번 뽑아주도록하고 전반적으로 일단 MOCK으로 검증해 각 분야 최고의 운세 전문가로서 가장 먼저 타고난 성향… 설정된 챕터에 대해서 상세하고 상담해주는듯한 어투로 각 마스터들이 상담하는 내용으로"
4. "단정하지 않습니다. 라든지 은유적 지표일 뿐입니다. 이런 것은 상담 결과에 나오면 안돼 상담하기 전에 안내로 충분하고… 이런 제약을 주는 LLM 프롬프트들을 최소화해서 재밌고 현실적이며… 타로같은 경우에는 뽑은 카드의 의미들을 제대로 상세하게 설명해서 공감가는 상담으로"
5. "그 외에 다른 상담들도… 문구가 없도록하고 더 상담사에게 직접 상담받는 듯한 느낌… 너무 챕터나 주제가 많기보다도 그 상담의 포괄적인 주제에 맞는 상담을… 영냥이 상담은 특히 중요하므로 정확도와 영냥이 캐릭터 성을 잘살려서… 운세 로직에 맞게… 영냥이 상담들은 상담 후 리포트가 제공된다는 것도 명시… AI 활용해서 결과를 요약한 리포트… 상세페이지나 상품 설명에 반영되어야지"
6. "실천 방안같은 경우는 표라든지 그래프 등을 활용해서 직관적이고 보기 좋게… 타고난 사주라든지 기타 운세별로 단점이나 개선점을 언급한 이후 이런것을 하면 도움이 된다. 라는 식으로"

(1·2는 상태 파일 235행의 전문이고, 3~6은 계획 파일에 적힌 원문이다. "…"은 계획 파일의 생략 그대로다.)

**승인 범위**
- **mock이 먼저다.** 과금 LLM 실호출은 모든 mock이 통과한 뒤 아래 두 건만 사전 승인됐다.
  - **흑월의 경고 v3 정확히 1회**
  - **진로 지도 정확히 1회**
  - 각각 `--plan` 비용을 먼저 보고한다(상한 $2). 실패해도 다시 돌리지 않는다.
  - 전문은 채팅에 싣고 절대 경로도 함께 준다. 흑월은 PDF도 전달한다.
- 영냥이를 포함한 다른 상품의 실호출은 **상품별로 따로 승인**받는다.
- **push까지만 한다.** 운영 배포는 결과 검수 뒤 사용자에게 묻는다. 진로 판매 플래그와 흑월 v3 플래그는 묻지 않고 바꾸지 않는다.
  - 실측: 두 플래그는 이미 켜져 있다(함정 참고).
- 결제, 운영 DB 쓰기, 환불은 금지다. 이미 저장된 구매 결과는 원본 그대로 재열람되어야 한다.

## 작업 규칙과 함정

**작업 방식**
- 상품마다 워크트리 1개를 쓰고, 커밋은 상품(또는 묶음) 단위로 한다. 회귀가 나면 덧대지 말고 그 커밋만 `git revert`한다.
- mock 테스트:
  - `node scripts/run-mock-tests.mjs jest <paths>` (jest 직접 실행 금지)
  - `__tests__/ui`는 `node --test`
- 단계마다 `npm run check:fast`를 1회 돌린다. 새 파일은 `git add -N` 후에 돌린다.
  - 새 LLM 파일은 AI 인벤토리 가드가 갱신을 요구할 수 있다.
  - 새 verify 스크립트는 check:fast와 CI에 배선해야 실제로 돈다. 변이로 실제로 무는지 확인한다.

**수정 금지와 비밀**
- `.env*`, `package-lock.json`, `worker/wrangler.toml` 구조, `dist/`, `.wrangler/`는 고치지 않는다.
- 비밀값을 출력하지 않는다.
- 결제 동결 파일과 상세페이지 가격 영역은 payment-freeze 절차를 따르고 paid-gate-auditor로 점검한다.

**생성 결과와 화면**
- **규칙 17:** 분량은 목표만 올리고 하한은 목표 ×0.8 이하로 둔다. 출력 토큰은 상한 + 머리말 + thinking 이상으로 잡는다. 형식 위반은 거부하지 않고 결정적으로 교정한다.
- 디자인을 바꿀 때(실천표 등):
  - design-canon을 먼저 읽는다.
  - 360·390px와 데스크톱 mock 화면은 visual-checker로 확인한다. 이미지를 메인 세션에서 직접 Read하지 않는다.
  - 저장된 v1·v2 결과의 렌더 회귀도 같이 본다.
- **SEO:** 상세페이지·상품 설명 문구를 바꾸면 title·description·H1·본문을 함께 점검한다(CLAUDE.md SEO 절). 비공개·결제 화면의 noindex는 보존한다.

**미러와 재생성**
- `js/*`, 루트 html, `lib/saju/*.mjs`를 바꾸면 `npm run sync:public`을 실행하고 미러도 커밋한다.
- `worker/lib/saju-section/paid-*.src.js`를 바꾸면 `node scripts/extract-saju-section-runtime.mjs --write`를 실행한다.
- 상세 이미지는 `node scripts/render-crafted-detail.cjs <id>`로 다시 출력한다.

**🔴 실측 함정**
- **진로 지도는 이미 판매 중이다.** `1b94ca6280`(12-14)이 배포 run(headSha `3555850e29`, 성공)에 포함됐고, `getNeoEducationSaleReadiness()`도 `allowed:true`다.
  - 그래서 2.2 변경은 다음 배포 때 실구매자에게 바로 적용된다.
  - 봉인 digest 재열람 패턴(`worker/neo-education/generation.ts` 304-336, 세부 계획 참고)을 반드시 유지한다.
- **흑월 v3는 운영에서 켜져 있다.** `worker/wrangler.toml:126` `HEUKWOL_REPORT_V3_ENABLED = "true"`(12-05 승인).
  - 그래서 2.3 장 구성을 바꾸면 `deliveryPlanVersion` 4 핀을 새로 두고, 기존 2·3 경로를 유지한다.
- **흑월 실호출 기록이 서로 다르다.**
  - 상태 파일 174~197행에는 흑월 v3 골든 실호출 3회 기록이 있다(12-04 $0.168, 12-05 $0.1598, 12-06 $0.2286).
  - 그런데 12-15 메모(235행)는 "한 번도 안 했음"이라고 적었다.
  - 그 결과 폴더(`scratchpad\live*`)는 지금 없다.
  - 이번 승인 1회는 "이번 개편 뒤의 1회"로 해석한다.
  - `scripts/heukwol-v3-golden.mjs`는 이미 있다(`--plan`·`--live`·`--approve`·`--profiles`). 계획에는 "만든다"로 적혀 있지만 실제로는 재사용한다.
  - node v24에서는 `--env-file`을 쓸 때 `--` 구분자가 필요하다(상태 파일 175행).
- **CMS 오버라이드:** 페르소나와 일부 시스템 프롬프트는 CMS를 거친다. 운영 DB에 값이 있으면 코드 수정이 덮인다. 위치는 감사 문서 2절이다. 결정 D4로 넘긴다.
- **공통 레이어:** 한 파일을 고치면 수십 개 상품이 같이 바뀐다(감사 문서 2절).
  - `lib/tarot/paid-reading-contract.mjs`는 영냥이 타로와 오라클·연애·마인드스캔 타로가 공유한다.
  - 2.1에서 이 파일을 건드리면 2.4 타로 테스트도 함께 돌린다.
- **단정 차단기:** 감사 문서 8절의 장치가 마스터 톤 문장을 막을 수 있다.
  - 안전선은 유지한다.
  - 초융합의 "분명·확실" 일반어 차단은 완화를 검토한다.
- **면책을 고정하는 테스트·가드:** 감사 문서 7절의 테스트와 가드는 문구를 지운 커밋에서 함께 고친다. 단, 안전 문장을 고정하는 테스트는 유지한다.
- 다른 세션의 워크트리, 문서, 파일은 지우지 않고 보고만 한다.

**공통 장치 쓰는 법과 함정 (1단계 실측)**
- 사용법 정본은 [consultation-voice](../context/consultation-voice.md) "공통 장치" 절이다. 상품을 고칠 때마다 다음 순서를 따른다.
  1. 생성 직후 `createHedgeScrubber({safety, facts}).scrub()`을 건다. 안전선 기본값은 keep이다. D3가 정해지면 상품별로 `once`나 `drop`을 준다. `corrections`는 기존 교정 로그에 함께 남긴다.
  2. 실천 데이터(`actionPlan`·`strengths`·`improvements`)는 `normalizeActionPlan()`을 거친 뒤 웹은 `ActionPlanBlock`(영냥이는 `tone="night"`), PDF는 `drawActionPlan()`으로 그린다.
  3. 매니페스트에서 그 상품을 `pending`→`enforced`로 바꾸고 `narrator`와 표본(`samples`)을 단다. 표본 형식은 정본 문서에 있다. 표본이 없으면 채점기가 실패한다.
- **채점기 배선:** check:fast에서는 `__tests__/ui/consultation-voice-verify.test.mjs`(test:node)로, CI에서는 pr-ci.yml Static guards의 `npm run verify:consultation-voice`로 돈다. 미분류 상품, 목록에만 있는 상품, 모르는 필드, 채점 0건은 실패한다. 새 상품이 카탈로그(`buildPaidDeliveryInventory`)에 생기면 매니페스트에 분류를 넣어야 CI가 통과한다.
- **`lib/pdf/grid-table.ts`를 고치면 sitemap 원장이 깨진다.** 이 파일을 import하는 신년·숙요 궁합·자미 경로 3개의 서명이 바뀌기 때문이다. `npm run sitemap:generate` 뒤 `config/sitemap-lastmod.json`을 같은 커밋에 담는다. lastmod는 그대로다.
- **다크 표면 빗금:** 실천 블록의 보완 막대는 빗금 두 띠다. 어두운 표면에서는 한 띠를 `--ap-shade`(종이색) 쪽으로 섞어야 띠가 구분된다. 색을 바꾸면 garden·neo·night 3테마를 모두 다시 잰다(1단계 실측 garden 3.76/5.18, neo 10.12/3.66, night 8.10/3.33:1).
- **테스트 러너:** `node scripts/run-mock-tests.mjs node <file>`는 파일 인자를 무시하고 node 스위트 전체를 돈다. 단일 파일은 `node --test <file>`로 돌린다.
- **공유 체크아웃 node_modules:** 워크트리는 공유 체크아웃(약 596커밋 뒤)의 node_modules를 정션으로 쓴다. 1단계에서는 문제가 없었지만, 새 의존성이 필요하면 의심한다.

## 설계 — "마스터 상담" 정본

1단계에서 이 절을 `docs/context/consultation-voice.md`로 옮기고, CLAUDE.md "작업별 필독"에 한 줄을 추가한다.

1. **직접 상담 말투:** 각 마스터(흑월·연이·네오·영냥이·윤달·무성·서한비 등 기존 화자 정의)가 그 분야 최고 전문가로서 1:1로 말해 주듯 쓴다. 재미있고 현실적이며 공감이 가게 한다.
   - 프롬프트 화자와 UI 화자가 다른 상품(업·인연의 서·고급 궁합·나크샤트라)은 하나로 맞춘다.
2. **흐름**
   - ① 타고난 성향을 먼저 구체적으로 풀이한다. 사주·자미 계열은 일간·월령·격국·오행·십성, 다른 운세는 그 운세의 핵심 성향이다. 엔진 사실만 인용한다.
   - ② 단점과 개선점을 짚은 뒤 "이렇게 하면 도움이 된다"로 잇는다.
   - ③ 대운이나 시기 흐름이 있는 상품은 그 흐름을 반영한다.
3. **구성:** 장과 주제를 줄인다. 그 상담의 포괄 주제에 맞는 소수의 굵은 장으로 묶고, 장마다 길고 구체적으로 쓴다.
4. **타로:** 카드마다 카드 의미, 정·역방향, 자리의 의미, 질문과의 연결을 상세히 풀고 카드 사이의 흐름을 엮는다.
   - 모범 사례: 찻집 타로의 카드별 5필드와 검증(`worker/routes/fortune-tea-house.js:4331-4336`, :3578)
5. **실천 방안:** 문장 나열 대신 표나 그래프로 보여 준다.
   - 데이터 형식: `actionPlan:[{period,action,why}]`, 강점·보완 점수
   - 예: 주간·월간 실천표, 강점·보완 막대, 시기 타임라인
   - 재사용할 기존 컴포넌트: 흑월 히트맵·타임라인, `ChapterReaderDock`, 영냥이 `AnswerTable`·`TimingTimeline`, 고급 궁합 4축 막대
   - 공용 실천표 컴포넌트는 아직 없고, `components/fortune/AiResultProse.tsx`는 표를 지원하지 않는다. 1단계에서 만든다(PDF 변환 포함).
6. **결과 본문 금지:**
   - 면책·유보 문장: "단정하지 않습니다", "참고 자료일 뿐", "은유적 지표일 뿐", "예측하지 않습니다", "재미로", "가능성일 뿐" 등
   - 추상 지시문
   - 내부 용어: 후보·보류·평가 상태
   - 안내는 상담 시작 전 화면 한 곳에서만 한다. 결과에는 "AI 생성" 표기 1줄만 남긴다. 위치 후보는 감사 문서 9절이다.
7. **최소 안전선:** 프롬프트 몇 줄과 결정적 검사로만 지키고, 결과에 해명 문장으로 쓰지 않는다.
   - 대상: 의료·법률·투자의 확정 조언, 사망·질병 확정 예언, 아이 지능·진단 판정, 합격·수익 보장
8. **규칙 17:** 거부하지 않고 교정한다.
9. **호환성 (RED)**
   - 저장된 구매 결과는 원본 그대로 재열람한다.
   - 장 구성이 바뀌는 상품은 버전 핀을 올리고 기존 판 렌더 경로를 유지한다. 흑월은 `deliveryPlanVersion`, 진로는 봉인 digest, 영냥이는 manifestVersion, 나머지는 각 plan/group/chapter 버전이다(감사 문서 4절 "핀" 열).
   - 진행 중인 세션은 기존 판으로 끝낸다.
10. **공통 장치 설계 (1단계)**
    - `lib/consultation/hedge-scrub.mjs`: 면책 문장을 지우되, 문단이 여전히 성립하고 사실 문장이 보존될 때만 지운다. 진로 세부 계획의 `correctNeoEducationHedges`를 일반화한 것이다.
    - fail-closed 채점기 `scripts/verify-consultation-voice.mjs`: 상품별 mock 출력과 고정 문구를 검사한다. 기준은 면책 0, 첫 장이 성향 풀이, 틀 문장 반복 0, 화자 일치, 타로 카드별 풀이 존재다. check:fast와 CI에 배선하고 변이 테스트로 확인한다.

## 사용자 결정 (메인 세션이 묻는다)

상세는 감사 문서 11절에 있다.

- **D1 영냥이 "AI 요약 리포트"**
  - 사실관계: 지금 리포트는 별도 LLM 요약이 아니다. 이미지 리포트(`app/yeongnyangi/_lib/image-report.ts`)와 공유용 요약(`summary-report.ts`)은 둘 다 LLM 호출 없이 저장된 장 필드를 투영한다.
  - 추천 (A): 사실대로 "상담이 끝나면 AI가 쓴 상담 내용을 장별 하이라이트·처방으로 엮은 이미지 리포트"로 명시한다. 비용은 0이다.
  - (B): 완료 후 LLM 요약을 1회 생성한다. RED이고 실호출 승인이 따로 필요하다.
- **D2 상세 이미지 재출력 범위**
  - 추천 (A): 텍스트와 "받는 것" 패널만 다시 출력한다.
  - (B): 28개 전 패널을 다시 출력한다.
- **D3 사행성·의료 안전 문구:** 로또·헬스·요가·반려동물 문구를 결과에 1회만 유지할지 정한다(추천).
- **D4 운영 CMS:** 프롬프트·페르소나의 CMS 저장값을 읽기 전용으로 조회할지, 그리고 값이 있으면 어떻게 할지 정한다.
- **D5 셀레스티얼 하모니 질문 입력 추가:** 추천은 이번 범위에서 제외하는 것이다.

## 단계

- [x] **0 인벤토리 (읽기 전용)** → [consultation-voice-audit-2026-12-15](../context/consultation-voice-audit-2026-12-15.md) — `f2fbb9355b`
- [x] **1 공통 장치** — `bf435ebc84` hedge-scrub · `2812353615` 실천 블록(웹·PDF) · `b78fcacc08` 정본 문서·채점기·배선
  - 정본 문서와 CLAUDE.md 한 줄
  - `hedge-scrub.mjs`와 테스트
  - 공용 실천표 블록(웹과 PDF)
  - `verify-consultation-voice.mjs` 배선과 변이 확인
  - 커밋 → push
- [ ] **2.1 영냥이 (최우선, 감사 문서 3.10)**
  - 대상: 영냥이 28개, `fortune-chat-question-*` 4개, `fortune-chat-consultation`
  - 페르소나·헤지 정리 → 장 축소(새 manifest 핀) → 타로 카드별 풀이 → 실천표 → 웹 결과 AI 1줄 → D1·D2에 따른 리포트 문구(`ProductGuide.tsx`, 28개 원고·manifest, 결과 화면) + SEO 점검 → mock·골든 rehearse·채점기·화면 검수
  - 실호출은 별도 승인을 받는다.
- [ ] **2.2 진로 지도 (P1)**
  - 기존 워크트리를 재사용하거나 새로 만든다.
  - 11장 → 6~7장(REPORT_VERSION 4)
  - limitations 필수와 "해석의 범위" 블록을 상담 전 안내로 옮긴다.
  - 로드맵·세운을 표로 만든다.
  - 순서는 단점·개선 → 도움 행동이다.
  - 검수 기준을 고친다. 7절 가드도 고친다.
  - `scripts/neo-education-golden.mjs --rehearse`(mock) → `--plan`
- [ ] **2.3 흑월의 경고 v3 (P1)**
  - 순서: 판결 → 타고난 성향 → 영역·대운·월
  - 장 묶음을 검토한다(`deliveryPlanVersion` 4 핀).
  - `heukwol-report.js:146,159` 헤지를 정리하되 안전 한 줄은 유지한다.
  - `heukwol-v3-validate.js`를 맞춘다.
  - UI·PDF의 작전표·히트맵·타임라인은 유지한다.
  - `scripts/heukwol-v3-golden.mjs`로 mock(가상 辛巳 일주) → `--plan`
- [ ] **2.4 나머지 (감사 문서 10절 순서)**
  - 2.4-0 공통 레이어
  - 2.4-1 사주 전문가 상담
  - 2.4-2 대표 3종
  - 2.4-3 30k~50k 나머지
  - 2.4-4 타로 LLM
  - 2.4-5 저가 LLM
  - 2.4-6 결정적 문구
  - 묶음마다 커밋과 push를 한다. 이 단계의 실호출은 없다.
- [ ] **4 실호출 (mock 전체 통과 후)**
  - 흑월 v3 1회, 진로 지도 1회
  - 각각 `--plan` 비용을 보고한다($2 이하). 재실행은 금지다.
  - 엔진값과 사실을 대조한 뒤 전문을 전달한다(채팅 + 절대 경로, 흑월은 PDF도).
- [ ] **5 배포 질문:** push와 main CI 확인까지만 한다. 운영 배포는 사용자에게 묻는다. 진로 판매와 흑월 v3 플래그는 이미 ON이므로 바꾸지 않는다.
- [ ] **6 메모리:** `feedback` 메모리 1건을 쓴다.
  - 내용: 결과 면책 금지, 직접 상담 말투, 성향 먼저, 단점 → 도움 행동, 실천은 표·그래프, 장 축소, 타로 카드 상세, 영냥이 우선
  - 날짜: 2026-12-15
- [ ] **정리**
  - 이 문서를 `status: done`으로 바꾼다.
  - 내 워크트리를 모두 배수한다. 진로 워크트리도 포함한다.
  - 스크래치 `audit1215` 폴더와 `.tmp`를 삭제한다.

## 결과 기록

- **0단계 (2026-12-15):** `f2fbb9355b` docs(consultation-voice) — 감사 문서 430줄과 이 문서. `npm run check:fast` 결과 docs 등급(whitespace, verify:doc-freshness) exit 0, `verify:handoff-contract` OK. 그 뒤 SHA 기록 커밋 → `npm run check:pre-push` → `git push origin HEAD:main`. 실호출 0회, 제품 코드 변경 0.
- **1단계 (2026-12-15):** 공통 장치 3커밋을 main에 push했다(`602ed13f7c..b78fcacc08`).
  - `bf435ebc84` `lib/consultation/hedge-scrub.mjs` + 테스트 9건.
  - `2812353615` `lib/consultation/action-plan.mjs`, `components/fortune/ActionPlanBlock.tsx` + module.css, `lib/pdf/action-plan.ts`(`grid-table` `align:'left'` 추가, 기본값 불변), 정본 표본 `lib/consultation/samples/canon-{saju,tarot}.json`, 개발 전용 미리보기 `/dev/action-plan`(프로덕션 404, noindex), 테스트 4건, sitemap 원장 서명 3건.
  - `b78fcacc08` `docs/context/consultation-voice.md`, CLAUDE.md 한 줄, `scripts/verify-consultation-voice.mjs` + `config/consultation-voice-manifest.json`(176개: enforced 표본 2, pending 154, excluded 22), 테스트 9건, `verify:consultation-voice` 스크립트·CI 배선.
  - 변이 확인: `canon-saju.json`에 "이 풀이는 참고 자료일 뿐이에요."를 넣으면 exit 1(`hedge(reference-only)`), 원복하면 exit 0.
  - 화면 검수: 360·390·1024px × garden·neo·night를 visual-checker로 2회 판정했다. 가로 넘침은 0이다. 1차 판정의 대비 미달(꽃빛 빗금 2.84:1)과 2차 판정의 대비 미달(밤 표면 띠 사이 1.1:1)을 고친 뒤 계산한 값이 위 함정 절의 수치다.
  - 검사: `npm run check:fast` critical 등급 exit 0(typecheck, test:node 6620건 실패 0, jest 540 스위트 통과, sitemap-drift OK). rebase 뒤 `npm run check:pre-push` exit 0. 실호출 0회, 상품 연결 0개.
  - 남은 것: 한국어 구 단위 줄바꿈(NBSP)은 하지 않았다(사소함). 꽃빛 테마는 띠 사이 대비가 1.38로 낮지만 두 띠는 보인다. `source` 형식 표본(고정 문구 스캔)은 휴리스틱이다.
