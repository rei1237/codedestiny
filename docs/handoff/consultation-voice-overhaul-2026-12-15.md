---
status: done
updated: 2026-12-17
next: "남은 단계는 innate-temperament-first-2026-12-17.md 로 옮겼다. 이 문서는 결과 기록으로만 쓴다"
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
- **2.1a(영냥이 말투·면책 정리) 완료.** `0bf73e62d6`(말투·교정) · `ea36119038`(웹 AI 1줄·리포트 문구) · `b8f7407792`(채점기 enforced)를 main에 push했다(기준 origin/main `78eef382ab`). 워크트리 `yeongnyangi-voice-20261215-050622`(브랜치 `wt/yeongnyangi-voice-20261215-050622`)는 push 뒤 배수했다. 남은 2.1b~e는 단계 절을 본다.
- **2.1b(실천표)·2.1e(후속 답변 교정·타로 자리 보강·성향 장 엔진 사실) 완료.** `b0c5a4af81`(2.1b) · `0707c089ec`(2.1e)를 main에 push했다(기준 origin/main `32429b76bc`). 워크트리 `yeong-actionplan-20261215-063213`(브랜치 `wt/yeong-actionplan-20261215-063213`)는 push 뒤 배수했다. 2.1d는 코드를 고치지 않았고 조사 결과와 계획만 단계 절에 적었다. D6는 사용자가 1안으로 정했다(결정 기록).
- **2.1d(연이 운명 상담 `fortune-chat-consultation` 말투·면책 정리, 채점기 enforced) 완료.** `1f5a99c356`(프롬프트·교정·fallback·결과 화면) · `53f1611d33`(mock 표본·매니페스트 enforced)를 main에 push했다(기준 origin/main `4760343bce`). 워크트리 `guardian-voice-20261215-081112`(브랜치 `wt/guardian-voice-20261215-081112`)는 push 뒤 배수했다. 2.1f의 `fortune-chat-consultation` 별도 묶음 실호출은 이제 돌릴 수 있다(승인은 묶음마다 1회).
- **2.1c(D6 장 축소·판매 문구·상세 notice·목차 이미지) 완료.** `a3c26c58f4`(장 축소·문구·상세 페이지·이미지) · `39a14683e2`(sitemap 서명)를 main에 push했다(기준 origin/main `a274edaece`). 워크트리 `yeong-chapters-d6-20261215-081107`(브랜치 `wt/yeong-chapters-d6-20261215-081107`)는 push 뒤 배수했다. 실호출 0회.
- **2.1f(묶음별 실호출) 완료.** 도구 `7350d7083a` + 머지 `e66b8e9b0a`를 push했다(`5e6871288c..e66b8e9b0a`). 9묶음 × 1회, 생성 53회, 합계 $0.4562, 재실행 0, 모둠은 $2 초과로 건너뜀. 워크트리 `yeong-live-2-1f-20261215-095835`는 push 뒤 배수했다. 원문은 `D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\live-<묶음>\`.
- **2.1g(2.1f 결함 수정, mock 검증) 완료.** `e40bd32cb6`(영냥이: 약점→도움·분량·시기·점성 각·전달 결함) · `28a5c4de54`(연이 운명 상담: 문단 계획·약점→도움·폴백 여유) · `cd12e92f19`(실호출 도구 `--chapters`)를 main에 push했다(`f08fd01cd3..0a4bb06e0d`). 실호출 0회, 비용 $0(모둠 실호출은 시작 전에 취소됐다). 워크트리 `yeong-fix-2-1g-20261215-214037`은 push 뒤 배수했다.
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
- **단계 에이전트는 push까지만 한다.** 운영 배포는 2026-12-15 추가 지시("…개선 후 배포해줘")와 결정("전부 끝난 뒤 한 번에 배포")으로 승인됐다(아래 원문). 모든 단계가 끝난 뒤 메인 세션이 배포 범위(범위 밖 커밋)와 main CI를 확인하고 운영 배포를 1회 dispatch한다. 진로 판매 플래그와 흑월 v3 플래그는 묻지 않고 바꾸지 않는다.
  - 실측: 두 플래그는 이미 켜져 있다(함정 참고).
- 결제, 운영 DB 쓰기, 환불은 금지다. 이미 저장된 구매 결과는 원본 그대로 재열람되어야 한다.

**추가 사용자 지시 원문 (2026-12-15, 2.1 진행 중 메인 세션이 전달)**
- "알겠어 끝나면 바로 진로 지도도 진행하고 순차적으로 모든 LLM 기반 상담 수정하고 정적으로 생성되는 상담들도 이런 문구 없이 각 분야 운세 전문가로서 근거를 통해서 확신에 찬 어조로 각 마스터들이 설명해주는 내용이 되도록 개선 후 배포해줘"
- 해석(메인 세션): 2.1 뒤 2.2 진로 → 2.3 흑월 → 2.4 나머지 LLM 상담 전부 → 결정적·정적 생성 상담 전부를, 각 마스터가 근거를 들어 확신 있게 설명하는 말투로 면책 문구 없이 고친다.
- 운영 배포: 개선을 마친 뒤의 배포는 사용자가 승인했다. 위 "운영 배포는 결과 검수 뒤 사용자에게 묻는다"를 이 지시가 대신한다. 배포 dispatch와 배포 범위 확인은 메인 세션이 하고, 단계 에이전트는 push까지만 한다.
- 이 지시는 과금 LLM 실호출 승인 범위(흑월 1회·진로 1회, 그 밖은 상품별 승인)를 넓히지 않는다.

**사용자 결정 원문 (2026-12-15, 메인 세션 AskUserQuestion → 2.1 에이전트에 전달)**
1. "묶음별 1회 실호출 후 배포"
   - 같은 프롬프트·파이프라인을 쓰는 상품 묶음마다, mock 통과와 push 뒤 정확히 1회 실호출이 승인됐다. 먼저 golden/plan으로 비용을 본다. 1회 상한은 $2이고, 실패해도 다시 돌리지 않는다. 실패한 묶음은 배포에서 빼고, 고친 뒤 보고한다.
   - 생성 전문은 `D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\live-<묶음>\`에 `attempts-full.md`와 `report-full.md`로 남긴다. 보고에는 절대 경로, 비용, 통과·실패, 엔진 출력과의 사실 대조를 담는다.
   - 가상 프로필만 쓴다(실고객 데이터 금지). 키는 `node --env-file=<절대 경로>`로만 넣고 출력하지 않는다.
2. "전부 끝난 뒤 한 번에 배포"
   - 중간 배포는 없다. 모든 단계를 마친 뒤 메인 세션이 운영 배포를 1회 dispatch한다.
- 이 결정으로 위 "그 밖은 상품별 승인"이 묶음별 1회 승인으로 바뀐다(2026-12-15). 흑월·진로의 1회 승인은 그대로다.

**실호출 중단 (2026-12-16, 메인 세션이 전달한 사용자 지시 원문)**
- "실호출은 하지말고 검증 후 진행해"
- 이 지시로 위의 실호출 승인(흑월 1회, 묶음별 1회, 진로 추가 실행 포함)을 모두 거둔다. **지금은 어떤 단계에도 승인된 과금 LLM 실호출이 없다.** 앞으로 모든 단계는 mock과 저장된 원문 재생으로만 검증한다. 실호출이 다시 필요하면 사용자에게 새로 승인받는다.
- 이미 끝난 실호출(2.1f 9묶음, 2.2 진로 1회)의 기록과 원문은 그대로 둔다.

**말투·분량 지시 (2026-12-16, 메인 세션이 전달한 사용자 지시 원문)**
- "글자수를 약속하지마 애초에 그정도 분량이면 충분하고 나머지 서비스들 중에서도 글자수를 약속하는게 있다면 충분한 분량이면 약속하지말고 품질만 좋으면돼 상담사가 핵심에 대해 상담해주듯이 중복되고 반복되는 내용만 최소화하고 애매한 말보다도 확신에 차있고 신비로운 느낌을 주는 어투를 모든 마스터들이 쓰도록 해서 MOCK으로만 검증해"
- 반영: 정본 `docs/context/consultation-voice.md` 10·11·12항과 공통 프롬프트(2.4-0). 공개 문구의 글자 수 약속 제거는 다른 에이전트가 맡는다.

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
- 상세 이미지 렌더러 `scripts/render-crafted-detail.cjs`는 `1ffce8b0ba`(2026-11-08, 부르지 않는 스크립트 228개 정리)에서 지워졌다(2.1 실측). 다시 출력하려면 `git show 1ffce8b0ba^:scripts/render-crafted-detail.cjs`로 되살려 쓰고, 되살린 파일을 커밋할지는 그때 정한다.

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

**2.1 실측 함정 (영냥이, 2026-12-15)**
- **줄바꿈:** `__tests__/ui/yeongnyangi-tarot-chapter-discipline.test.mjs` 등 일부 테스트는 작업 사본이 CRLF다(HEAD 블롭은 LF, `core.autocrlf=true`). 문자열 치환 스크립트는 `\r\n`을 고려해야 하고, 섞인 줄바꿈은 `git add` 때 LF로 정규화된다.
- **`SPIRIT_TIMING`은 글자 그대로 일치해야 한다.** 영(spirit)·질문 하늘(questionSky) 상담은 고정 계약 문장이 있어 voice-scrub을 건너뛴다(`providers/chapter.ts` `correctChapterProse` 끝).
- **`tarotSpreadRules`는 sha 고정(`99ec124a…`)이다.** 저장된 v3 주문의 요청 해시가 읽는다. 카드별 풀이 지시는 새 상수 `YEONGNYANGI_CARD_READING`(`spread-v3.ts`)에 두었다.
- **불변 해시 두 곳:** 프롬프트·manifest 문구를 바꾸면 `__tests__/ui/yeongnyangi-life-accuracy.test.mjs`의 `BASELINE.prompts`·`BASELINE.manifests`와 `yeongnyangi-reading-invariance.test.mjs`의 EXPECTED가 바뀐다. 후자는 `YEONGNYANGI_INVARIANCE_UPDATE=1 node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/ui/yeongnyangi-reading-invariance.test.mjs`(약 3.5분)로 갱신하고, 어느 열이 왜 바뀌었는지 주석을 단다. mock 픽스처가 `section.title`을 본문에 넣으므로 절 제목을 바꾸면 validated 열도 바뀐다(2.1a: 예방 장 "나를 돕는 조건").
- **hedge-scrub 분류 공백:** "카드는 확정된 미래를 보여 주지 않아요"는 처음에 잡히지 않았다(`not-fixed` 패턴 보강). 새 면책 말투는 테스트에 먼저 넣고 `removed>0`을 단언해 0건 통과를 막는다.
- **테스트 픽스처의 면책어:** 픽스처 문장에 "단정하지 않은 채" 같은 말이 있으면 scrub이 지워 기대값이 바뀐다(`yeongnyangi-minimum-delivery.test.mjs`).
- **sitemap 원장:** `worker/yeongnyangi/**`도 앱 라우트의 import 그래프에 들어 있어 서명이 바뀐다(2.1a: 27개 라우트, lastmod 불변). 커밋을 나누면 커밋마다 `npm run sitemap:generate` 결과를 맞춘다.
- **화면 검수 하네스:** 결과 화면(`Result`)은 `/api/activation-rewards/status`가 `policy.review`를 돌려주지 않으면 트리 전체가 죽는다. mock 하네스는 `scripts/qa/verify-yeongnyangi-checkout.mjs`의 응답을 그대로 쓴다.
- **상세 이미지 렌더러가 없다.** 되살리는 방법은 위 "미러와 재생성" 항목에 있다.
- **채점기 테스트가 pending 상품을 고정했었다.** 2.1d에서 `fortune-chat-consultation`을 enforced로 올리며 `__tests__/ui/consultation-voice-verify.test.mjs`의 기대를 "pending 어디에도 없다"로 바꿨다(2.1 pending은 이제 0개). "0건 채점" 실패 검사는 enforced 상품을 pending으로 내려 만든다.
- **가디언 claim safety 이중 적용(2.1d에서 고침).** 예전 `applyUnsupportedClaimSafety`는 검증에서 두 번 돌아 "상승궁은 생시와 출생지가 있을 때 더 정확하므로생시와 출생지가…"처럼 문장을 깨뜨렸다(점성·베다 출생지 없음, 자미 생시 없음 fallback에서 실측). 지금은 문장 삭제라 몇 번 돌려도 같다.
- **limited projection 문장은 fallback 결과에 그대로 들어간다**(인용 앵커·openingHook·근거 줄). 계산 못 한 자리 이름(신궁·상승궁·하우스 등)을 넣으면 claim safety가 인용문 중간을 잘라 따옴표가 깨진다. fusion도 같은 맥락 빌더를 쓴다(`BIRTH_TIME_OVERCLAIM_PATTERN`).
- **fallback 문구를 줄이면 enrich가 채운다.** 2.1d 뒤 fallback 72조합 최소가 2769자에서 2601자로 내려갔다(하한 2600, enrich 보충). 문구를 더 줄이면 `enrichShortGuardianFortuneResult`의 추가 문장 풀부터 본다. `__tests__/worker/fortune-question-focus.test.js`는 체계별 전문가 문장(`ADAPTER_QUESTION_SPECIALIST_MOVES`)을 고정한다.
- **가디언 표본의 narrator는 연이다.** 채점기가 `sample.narrator === entry.narrator`를 요구해, 네오 표본도 narrator 연이에 장마다 `speaker: 네오`를 단다.
- **공통 레이어 후속(2.1d는 고치지 않음):** `question-fit.js:33`("한계만 한 문장으로 밝힌다"), `consultation-answer-contract.js:51`(한계 안내 허용), `saju-authority-consumer.js:241`("미래 결과를 확정하지 않습니다"), `guardian-fortune-insight.js` openingHook("한 가지 근거만으로 결론 내리기보다", fusion과 공유), 어댑터 "낮은 확신으로 읽습니다"(`guardian-fortune/adapters/astrology.js:92`·`vedic.js:58`), 사주 어댑터 caution "손실이나 불운을 확정하는 뜻은 아닙니다", hedge-scrub NEG 공백("단정하기 어려운/어려워"는 안 잡힘). 영냥이 `app/yeongnyangi/_lib/ask-phase5-copy.ts` careHint "건강과 안전에 관한 해석은 참고 자료예요."·limitedHint도 남아 있다.

**2.1b·2.1e 실측 함정 (2026-12-15)**
- **결과 화면 CSS가 실천 블록을 덮는다.** `app/yeongnyangi/_components/reading-v5.module.css`의 `.chapter h3`·`.chapter h4`·`.chapter p`가 `ActionPlanBlock`의 제목 글꼴·색, 글자 크기, 줄 간격을 이긴다(선택자 특정도). 블록 CSS를 `.root .title`처럼 두 단계로 올렸다. 다른 화면에 블록을 붙이면 같은 충돌부터 의심한다.
- **보강은 manifest 표식으로만 켠다.** 2.1e 보강은 `prepareFortune`이 새 한국어·비영(spirit)·비모드 주문에 다는 `supplementVersion`이 있을 때만 돈다. 표식 없이 켜면 `validateChapter` 단위 테스트(섹션 하한, 영 장의 `INTERNAL_EVIDENCE_EXPOSED`)가 깨진다. 성향 장 사실 보충은 그 장의 `factSelectors`에 해당 사실이 있을 때만 한다.
- **보강 문장마다 자리·카드 이름을 넣는다.** 같은 틀 문장이 되풀이되면 `pruneRepeats`의 근접 중복(문자 3-gram dice ≥0.8)에 걸려 지워진다.
- **표본은 `--write` 때 키 순서가 바뀐다.** `normalizeActionPlan`이 `actionPlan`을 먼저 둔다. `lib/consultation/samples/yeongnyangi-*.json` 8개는 내용 변화 없이 diff가 났다.
- **실천표 스키마 400은 1회만 다시 보낸다.** Gemini 400(`GEMINI_INVALID_REQUEST` 또는 코드 없는 400)이고 요청 스키마에 `practice`가 있으면, 남은 시간이 60초 이상일 때 `practice`를 뺀 스키마로 한 번 더 보낸다(`[yeongnyangi-schema-fallback]`). 다른 400은 그대로 실패한다.
- **연이·네오 질문 상담(페르소나)에는 실천표가 없다.** `app/fortune-chat/ConsultationResult.tsx`에 블록이 없어서 `withPracticePlan`을 페르소나 주문에 걸지 않았다. 붙이려면 그 화면부터 만든다. 2.1e 보강(`supplementVersion`)은 페르소나 주문에도 건다.
- **실천표 기간은 시기 검증기를 거치지 않는다.** 기간 칸은 프롬프트(`practicePlanContract`)로만 맞춘다. 2.1f 실호출에서 기간이 엔진 시기와 맞는지 눈으로 본다.
- **커밋을 나눌 때 불변 표와 sitemap 원장을 커밋마다 다시 만든다.** 2.1b와 2.1e를 따로 커밋하면서 두 번씩 갱신했다(불변 갱신 약 2.5분).
- **main CI:** `Yeongnyangi Browser Shadow`가 `32429b76bc`(다른 세션 커밋 "tidy the home")에서 실패했다. shadow라 게이트가 아니며 이 개편과 무관하다.

**2.1c 실측 함정 (2026-12-15)**
- **받는 목차와 결제 미리보기 목차가 다르다.** 새 단일 질문 주문이 실제로 받는 장은 `lifeConsultationManifest`(삶의 영역 행)이고, `questionManifest`는 결제 미리보기(`Consultation.tsx`)와 `previous` 입력에만 쓴다. 장 수를 바꿀 때는 둘 다 `questionChapterCount(domain,fish)`에 맞춘다(`question-policy.ts`의 마지막 확장 호출). 미리보기 장 제목과 받는 장 제목이 서로 다른 것은 D6 전부터 있던 차이다(후속).
- **지문 버전을 둘로 나눴다.** 단일 질문 주문은 `CONSULTATION_EXPANSION_VERSION='consultation-expanded-20261215'`, 모둠·오마카세는 `FUSION_EXPANSION_VERSION='consultation-expanded-20261019'`(예전 값)을 요청 지문에 넣는다(`service.ts`). 하나만 올리면 장 수가 그대로인 융합 주문의 지문까지 바뀐다.
- **장 수 표는 하나만 둔다.** 결제 직전 생선 카드(`QuestionFishPicker`)가 따로 둔 `LIFE_CHAPTER_COUNTS`(8·14·19·30)를 읽고 있었다. `{…}장` 계산식이라 "8장" 문자열 grep으로는 안 잡힌다. `questionChapterCount`로 바꾸고 상수는 지웠다. 범위 문구 `LIFE_TIER_SCOPES`는 체계 공용(결제 카드·FAQ와 FAQPage JSON-LD·생선 고르기)이라 어느 한 체계에서라도 빠진 장은 적지 않는다.
- **panels.cjs는 두 형식이다.** JS 작은따옴표(`html:'…'`)와 JSON(`"html": "…"`)이 섞여 있어 일괄 치환은 두 형식을 다 다뤄야 한다. `한글-원고.md`·`editable-layout.html`·`docs/product-details/verification/*/render.json`은 12월 편집 때도 갱신되지 않은 부산물이라 그대로 뒀다.
- **목차 이미지 렌더러는 저장소에 없다.** `git show 1ffce8b0ba^:scripts/render-crafted-detail.cjs`로 꺼내 스크래치에서만 썼다(커밋 안 함). 출력 폴더는 `path.resolve`로 넘긴다 — 슬래시 경로면 내장 정적 서버의 `startsWith(base+path.sep)` 검사가 403을 내 모든 패널이 타임아웃난다. 1080×1440에서 아래 여백 55px 안에 안 들어가는 패널은 텍스트 카드로 둔다.
- **이미지를 바꾸면 `npm run sync:public`이 540 변형과 `scripts/data/crafted-variants.lock.json`을 다시 만든다.** 텍스트 카드로 남길 패널은 manifest의 `textCard`를 그대로 둬야 `feature-visual-details` 일관성 테스트가 통과한다.
- **Windows에서 TaskStop은 `npm run dev:next`의 node 트리를 남긴다.** 다음 실행이 EADDRINUSE로 바로 끝난다. 포트 소유 PID의 부모가 `next dev -p <내 포트>`인지 확인하고 `taskkill /PID <부모> /T /F`로 내 것만 끈다. 포트 12026의 dev 서버는 다른 세션 것이다.
- **sitemap 원장:** `app/components/QuestionSpecialConsultations.tsx`가 `EXPANDED_CHAPTERS`를 import해서 영냥이 밖 페이지(/saju/·/tarot/·/love/ 등)의 서명도 바뀐다(27개 라우트, lastmod 2026-12-15).
- **main CI `Static guards` 잡이 30분 한도에 걸린다.** 최근 main 실행에서 잡 시간이 1314~1814초다(`Run the static UI guards the release runs` 870~1254초). `e0973019c3`·`a274edaece`가 한도 초과로 취소돼 `CI required`가 실패했다. 취소 직전 단계는 정상 속도였고 코드 실패는 아니다(러너 속도 편차). 2.1c는 이를 확인하고 push했다. 같은 일이 반복되면 잡 한도나 단계 분할을 따로 다룬다.

**2.1g 실측 함정 (2026-12-15)**
- **새 동작은 manifest 표식 `depthVersion`(`reading-depth-20261215`)으로만 켠다.** 문단 계획, 약점→도움 보강, 시기 이름 보강, 요점·요약·반복 교정은 새 한국어 주문에만 돈다. 저장본과 진행 중 주문은 장 계획과 요청이 그대로다. 점성 각·시기 주장 교정, 라틴 낱말 교정, 요약 대체 문장, 빈 소절 처리는 표식과 상관없이 새로 생성하는 모든 장에 적용된다. 저장된 결과는 다시 교정하지 않는다.
- **분량을 움직이는 것은 문단 수다.** 글자 수 지시만으로는 모델이 일찍 멈춘다. 영냥이는 `reading-depth.ts`가 소절마다 문단 수를 정하고 provider 스키마의 `paragraphs.minItems`를 올린다. 스키마 전체 minItems 합은 31 이하다(51에서 Gemini 400). minLength·maxLength·문단 maxItems는 넣지 않는다. 그래도 스키마 400이 오면 같은 시도 안에서 문단 하한을 뺀 스키마로, 그다음 실천표를 뺀 스키마로 다시 보낸다.
- **약점 → 도움 판정은 한 곳이다.** `lib/consultation/weakness-help.mjs`를 채점기 규칙 6, 영냥이 `counsel-help.ts`, 가디언 `guardian-fortune-help.js`가 같이 쓴다. 낱말을 바꾸면 세 곳 테스트를 모두 돌린다. 도입 문장은 공백을 뺀 글자가 16자 미만이어야 장 사이 반복 문장 검사에 걸리지 않는다.
- **새 라운드는 매니페스트 항목에 `helpAfterWeakness`를 켠다.** 장마다 닫히는 상담은 `true`, 절들이 한 답으로 이어지는 상담은 `"answer"`다. 켜지 않으면 채점하지 않는다. `neo-education` 표본은 7·10번째 뒤 장에 도움 문장이 없어 아직 켜지 않았다(사용자 결정 대기 중인 영역).
- **가디언 산문 필드는 이제 문단 배열로도 온다.** `guardian-fortune-result.js`가 빈 줄로 이은 문자열로 저장하므로 저장·화면 계약은 그대로다. 필드를 다루는 새 코드는 `proseText`·`mapParagraphs`를 쓴다. `safeText`를 쓰면 문단이 한 덩어리가 된다.
- **실호출 도구의 `--chapters`:** 장 계획에서 고른 장만 남긴다(첫 장 필수, 없는 장·중복은 거부). 장 목록이 승인 토큰에 들어간다.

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

**결정 기록 (2026-12-15, 메인 세션이 2.1 착수 때 전달)**
- **D1:** 사용자 답 "지금 방식 그대로 명시". 새 LLM 요약 단계는 만들지 않는다.
  - 코드 근거: 이미지 리포트는 완료된 결과 화면에서 저장된 장 필드를 브라우저가 LLM 없이 그린다(`app/yeongnyangi/_lib/image-report.ts`). 보관함의 "이미지 리포트 만들기"는 `#image-report`로 간다(`Library.tsx:116`). 요약 공유 링크는 동의할 때만 만들고 30일 뒤 만료된다(`worker/yeongnyangi/report-share.js:24`).
  - 문구 정본: `app/yeongnyangi/_lib/report-promise.ts`(`YEONGNYANGI_REPORT_PROMISE`·`YEONGNYANGI_REPORT_NOTICE`·`YEONGNYANGI_AI_RESULT_NOTE`).
- **D2~D5:** 사용자가 정하지 않아 추천 기본값을 적용했다.
  - D2 (A) 텍스트와 "받는 것" 패널만. 렌더러가 지워져 있어(함정 참고) 이미지는 다시 출력하지 못했다. 상세 manifest의 `notice` 텍스트(이미지 아래 글로 렌더)만 바꿨다.
  - D3 의료·사행성 안전 문장은 결과 전체에서 1회. 정본 문서 "공통 장치" 절에 적었다.
  - D4 읽기 전용 조회 허용. 영냥이 28개와 fortune-chat-question 4개는 프롬프트·페르소나를 CMS에서 읽지 않는다(`git grep -i cms -- worker/yeongnyangi` 0건, fortune-chat-question도 `worker/yeongnyangi/providers/chapter.ts` 경로 — `worker/lib/question-service-registry.js:31`). 그래서 운영 조회는 하지 않았다. 감사 문서 2절의 CMS 경로(2.4 상품)는 아직 조회 전이다.
  - D5 셀레스티얼 질문 입력은 추가하지 않는다.
- **D6 (새 결정, 사용자 답 필요) 영냥이 장 수 축소**
  - 장 수는 사용자가 12-06에 확정한 판매 계약이다(`__tests__/ui/yeongnyangi-fish-value-table.test.mjs:14`). FishValueTable·NightHero·YeongnyangiGuide·1000원 페이지·page.tsx JSON-LD·상세 notice("질문 상담(N장)")·28개 상세 목차 이미지에 같은 숫자가 있다. 그래서 2.1a에서는 바꾸지 않았다.
  - 지금(새 한국어 질문 상담 `EXPANDED_CHAPTERS`, `consultation-expansion.ts:6`): 고등어 8 · 연어 14 · 광어 19 · 참치 30 · 모둠 35 · 오마카세 45. 상세 notice의 "질문 상담(14장)"이 이 값이다. 감사 문서 3.10의 6/11/15/24/28/36은 확장 전 기본 예산 `CONSULTATION_CHAPTERS`(`consultation-budget.ts:15`)다. 성향 리포트(v6)는 5/8/11/15/18/28.
  - 1안(추천): 일반 확장 장(filler)만 뺀다. 실측 filler는 단일 1/2/3/6장, 타로 2/3/4/6장이라 단일 7/12/16/24, 타로 6/11/15/24가 되고 융합은 그대로다. `CONSULTATION_EXPANSION_VERSION`을 올리면 요청 지문(`readingExpansionVersion`, `service.ts:261`)이 바뀌고, 저장된 manifest는 그대로라 기존·진행 중 주문은 영향이 없다. 장당 최대 목표는 약 1874/3032/3127/3536자로 이미 운영 중인 융합(약 3723자, 출력 토큰 최대 10613) 안이다. 장 타임아웃은 240s다.
  - 2안: 단일 5/8/10/14, 모둠 18, 오마카세 24. 질문 정책 배치(참치 생애 12행·보너스 영역·슬롯)를 다시 짜고 `expandConsultationManifest`에 `total=consultationBudget(fish).initial`을 넘겨야 한다. 상세 패널도 다시 출력해야 한다.
  - 어느 쪽이든 판매 화면의 장 수 문구, 상세 notice, 목차 이미지를 같은 변경에서 고친다.
- **D6 결정 (2026-12-15, 사용자 AskUserQuestion 답, 메인 세션 전달):** "일반 확장 장만 줄이기 (Recommended)"
  - 전달 원문: "일반 확장 장만 줄이기 (Recommended)" = single-system question consultations 7/12/16/24 chapters, tarot 6/11/15/24, 모둠·오마카세 unchanged, prices unchanged, bump CONSULTATION_EXPANSION_VERSION so saved and in-progress orders keep their old chapter counts; detail notices/images updated accordingly.
  - 단일 체계 질문 상담은 7/12/16/24장, 타로는 6/11/15/24장이 된다. 모둠·오마카세와 가격은 그대로다.
  - `CONSULTATION_EXPANSION_VERSION`을 올려 저장된 주문과 진행 중 주문은 기존 장 수를 유지한다.
  - 상세 notice와 이미지도 같은 변경에서 맞춘다.
  - 구현은 2.1c에서 한다. 2.1b·2.1e 세션은 기록만 했다.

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
  - 실호출은 별도 승인을 받는다.
  - [x] **2.1a 말투·면책·타로·교정·AI 1줄·리포트 문구·채점기** — `0bf73e62d6`(말투·교정) · `ea36119038`(웹 AI 1줄·리포트 문구) · `b8f7407792`(채점기 enforced)
    - 페르소나(영냥이·연이·네오)와 마스터 시스템 프롬프트를 "최고 수준 점술가의 1:1 상담, 성향 → 약점·고칠 점 → 도움이 되는 행동" 순서로 바꿨고 면책을 유도하던 지시를 지웠다. 안전선은 `YEONGNYANGI_SAFETY_LINE` 한 줄이다.
    - 타로: 카드마다 ①상징·기본 뜻 ②정·역방향 ③자리 ④질문 연결과 이웃 카드와의 흐름(`YEONGNYANGI_CARD_READING`). `TIMING_LIMIT` 해명 주입은 `TIMING_ACTION`(실천 한 줄)으로 바꿨다.
    - 결과 교정: `worker/yeongnyangi/fortune/voice-scrub.ts`를 `correctChapterProse` 끝에 연결했다(한국어, 영·질문 하늘 제외). 거부하지 않고 문장만 지우며, 엔진 사실·카드명이 든 문장은 지우지 않고 필드를 비우지 않는다. 의료·사행성은 결과 전체 1회(D3).
    - 웹 결과 맨 위 "AI가 작성한 상담 결과예요." 1줄(한국어 웹과 Toss), D1 리포트 문구(ProductGuide 캡션·요약, 상세 manifest 28종 × 원본·public = 56개의 `notice`).
    - `config/consultation-voice-manifest.json`에서 32개를 enforced로 바꿨다(영냥이 28 + fortune-chat-question 4). 표본은 `lib/consultation/samples/yeongnyangi-*.json` 8개, 생성기는 `scripts/yeongnyangi-voice-rehearse.mjs`(mock, 인자 없이 돌리면 표본 낡음 검사)다.
  - [x] **2.1b 실천표 구조화 데이터** — `b0c5a4af81`
    - 새 한국어 영냥이 manifest(페르소나·영·모드 주문 제외)의 종합 장(없으면 v6 `action` 장, 그것도 없으면 마지막 장)에 `practiceVersion`을 단다(`worker/yeongnyangi/fortune/practice-plan.ts`, `service.ts`). 그 장만 `practice`를 요청한다.
    - 스키마: 객체 배열 3개(strengths·improvements는 minItems 1, actionPlan은 minItems 2). maxItems·문자열 길이·enum은 없다. 타로만 쓰는 주문은 actionPlan만 요청한다. Gemini 스키마 400이면 practice를 뺀 스키마로 1회 다시 보낸다(`providers/code-destiny.ts`).
    - 교정: `correctChapterProse` 끝에서 `normalizeActionPlan`을 거치고 칸마다 면책 문장을 지운다. 표식 없는 장은 practice를 버린다. 결정적 fallback(`providers/delivery.ts`)도 practice를 싣는다.
    - 렌더: `ReadingBook.tsx`의 `ActionPlanBlock tone="night"`(조언 절 뒤), 이미지 리포트 "실천 계획" 절, PDF 실천 블록(`lib/pdf/yeongnyangi-report-plan.ts` → `drawActionPlan`). 저장된 결과는 필드가 없어 지금처럼 렌더된다.
  - [x] **2.1c 장 축소(D6 결정 1안 "일반 확장 장만 줄이기")와 상세 목차·"받는 것" 이미지 재출력** — `a3c26c58f4` · `39a14683e2` (결과는 결과 기록 2.1c) — 단일 7/12/16/24·타로 6/11/15/24, 모둠·오마카세·가격 불변, `CONSULTATION_EXPANSION_VERSION`을 올린다. 판매 화면의 장 수 문구(FishValueTable·NightHero·YeongnyangiGuide·1000원 페이지·page.tsx JSON-LD), 상세 notice, 목차 이미지를 같은 변경에서 고친다(결정 기록 D6).
  - [x] **2.1d `fortune-chat-consultation`**(가디언 파이프라인, 매니페스트 `pending` round 2.1) 말투·면책 정리 후 enforced — `1f5a99c356` · `53f1611d33`
    - 결과(2.1d):
      - 프롬프트(`guardian-fortune-prompt.js`): 연이·네오를 "고른 체계를 오래 읽어 온 최고 수준의 전문가 1:1 상담"으로 바꿨다. 성향 → 약점·고칠 점 → "이렇게 하면 도움이 돼요" 흐름(`GUARDIAN_MASTER_FLOW`, 필드별 흐름 줄, 체계별 성향 근거 `TEMPERAMENT_ANCHORS`)과 결과 면책 금지(`GUARDIAN_NO_DISCLAIMER`)를 안전선 한 줄 바로 뒤에 붙였다. 조사에 적힌 면책 유도 줄은 모두 고쳤고 안전선 줄은 그대로다. 테스트가 고정한 문구("따뜻하고 다정한 상담자", "현재 판세", 레거시 순서 문장, "결론을 첫 문장에 먼저")는 남겼다.
      - 교정(`guardian-fortune-result.js`): `validateAndNormalizeGuardianFortuneResult`가 한국어 결과에 `createHedgeScrubber`를 한 번 건다(대상 6필드 + title·shareText + evidenceLines, D3 medical·gambling once, 타로 카드명은 facts). 지운 문장이 있으면 `issues`에 `hedge_scrubbed`. 유료(preserveShort)·무료 모두 생성 때만 돌고, 저장된 답(`state.parts.answer`)은 다시 열 때 손대지 않는다.
      - `applyUnsupportedClaimSafety`: "생시가 없어 시주 해석은 낮은 확신으로만" 같은 해명 치환을 버리고, 계산 못 한 자리(시주·신궁·라그나·상승궁·하우스)를 말한 문장을 지운다. 필드가 통째로 비면 title은 기본 제목, 본문은 "계산된 근거로 지금의 흐름을 짚었어요."를 쓴다. 비한국어는 예전처럼 `unsupported_claim`으로 거부한다.
      - 고정 문구: fallback 면책 문장(조사 4개와 같은 결의 문장들: 타로 전문가 문장, 근거 보강·결론 유보 문장, `unavailableNote` 삭제), enrich 문장 "오늘의 메시지는 정해진 미래가 아니라…참고 자료…"와 "결론 내리는 답이 아니라", 레거시 fallback "결과를 미리 확정한다는 뜻보다", limited projection(자미 생시 없음, 베다·점성 출생지 없음)의 해명·면책 문장을 고쳤다. 자미 limited의 strengths("별과 궁을 지어내지 않는 것이 우선")는 빈 배열로 뒀다.
      - 결과 화면(`ConsultationResult.tsx`): `MODE_NOTE`를 지웠다. limited 답에는 안내를 달지 않고, care 답이 있으면 마음 돌봄 한 줄("혼자 버겁게 느껴질 때는 주변 사람이나 전문가의 도움도 함께 받아 주세요.")을 결과 전체에서 처음 한 번만 단다.
      - 채점: `scripts/guardian-voice-rehearse.mjs`(mock, 실제 맥락 빌더 + 유료 경로 검증)가 `lib/consultation/samples/guardian-yeoni.json`(사주·연애·연이)·`guardian-neo.json`(자미·일·네오, 장 `speaker` 네오)를 만든다. 섞어 넣은 면책 5문장이 모두 지워졌다. 매니페스트는 enforced(narrator 연이, coNarrators 네오, leadRoles answer). 표본 문장에 면책을 다시 넣으면 `verify:consultation-voice`가 실패하는 것을 확인했다.
      - 검증: 가디언·fusion jest 16스위트 306건, `verify-guardian-fortune-failure-contract` 통과, `verify-fortune-chat-reading` PASS(fallback 72조합 최소 2601자), `check:fast` 통과(tsc, node 6636건, jest 540스위트 9704건), 스크래치 스캔(6체계 × 6주제 × 2모드 × 생시·출생지 3변형 × fallback·mock·직접 fallback = 648조합)에서 실패 0, 면책 분류 0, 계산 못 한 자리 이름 0. 새 테스트 3건(교정 연결, 생시 없는 문장 삭제, fallback 면책 0)은 변이로 무는 것을 확인했다.
    - 조사 결과(기준 `32429b76bc`, 줄 번호는 조사 당시 값):
    - 상품 경로: `scripts/lib/paid-delivery-inventory.mjs:53`이 `worker/routes/fortune-chat.js` route-delivery(가디언, "연이 운명 상담 1회", 5000원)로 잇는다. 영냥이 페르소나 행도 같은 featureKey(`CHAT_FEATURE_KEY`, `lib/fortune/chat-products.js`)를 쓰지만 그쪽은 2.1a에서 정리했다.
    - `worker/lib/guardian-fortune-prompt.js`: 면책·단정 회피를 유도하는 지시가 19·22·33·39(`YEONI_ORDER_ANSWER_FIRST`)·201·202·211·212·218·219·227·229·247·249·336행에 있다. 261행 안전선은 남긴다.
    - `worker/lib/guardian-fortune-fallback.js`: 결정적 fallback 문장 4개 — "계산 가능한 근거가 충분하지 않은 부분은 단정하지 않고…"(200행 근처), "계산되지 않은 영역은 억지로 단정하지 않고…"(230행 근처), "다만 한 체계의 근거만으로 모든 결론을 확정하지는 않고, 낮은 확신의 조언으로 정리합니다.", "생시나 출생지가 없는 부분은 확정하지 않고 낮은 확신으로 남겨 둡니다."
    - `worker/lib/guardian-fortune-result.js`: 고정 문장 "오늘의 메시지는 정해진 미래가 아니라, 지금 선택할 수 있는 방향을 살펴보는 참고 자료로 받아들여 주세요."(350행)와 `applyUnsupportedClaimSafety`가 넣는 "낮은 확신으로만"(150행). `validateAndNormalizeGuardianFortuneResult`에 `createHedgeScrubber`(`lib/consultation/hedge-scrub.mjs`)를 연결한다. 대상 필드는 openingLine·innerState·coreReading·topicAdvice·cautionPattern·luckyAction과 title·shareText다.
    - `worker/lib/guardian-fortune-context.js`: 맥락 문장 "생시 기반 궁위는 단정하지 않고…"(226행), "상승궁·하우스는 단정하지 않고…"(252행).
    - `app/fortune-chat/ConsultationResult.tsx`의 `MODE_NOTE`(19행부터).
    - 마무리: mock 표본을 만들고 매니페스트를 enforced(narrator 연이, coNarrators 네오)로 바꾼다. `__tests__/ui/consultation-voice-verify.test.mjs` 45행(2.1 pending에 `fortune-chat-consultation`을 기대)을 고친다. 가디언 jest 테스트와 `scripts/verify-guardian-fortune-failure-contract.mjs`를 같이 돌린다.
  - [x] **2.1f 영냥이 묶음별 실호출(묶음마다 정확히 1회, 사용자 결정 1)** — 완료: 도구 `7350d7083a`, 결과는 "결과 기록"의 2.1f. 2.1b·2.1e(그리고 D6로 장 축소를 하기로 하면 2.1c)를 push한 뒤에 한다. 그 전에 돌리면 묶음당 1회 승인을 곧 바뀔 프롬프트에 써 버린다.
    - 도구: `scripts/yeongnyangi-life-live.mjs`를 넓힌다. 지금도 mock이 기본이고, 실제 `service.ts`(prepareFortune·generateNextChapter)·장 검증·교정을 그대로 쓰며, 저장소는 메모리, 키는 이름으로만 읽고, 가상 프로필 `seo-example-1997`을 쓴다. 다만 `consultationKind:"personal"`이 고정이고 질문 입력·비용 계획·묶음 폴더가 없다. 그래서 다음 세 가지를 더한다.
      - `--kind=ask --question="<가상 질문>"`
      - `--plan`: 장 수 × 장당 토큰 추정 × 요금표로 비용을 보여 준다(`scripts/yeongnyangi-v7-golden.mjs:263`의 `V7_COST`·요금 계산 재사용). 추정이 $2를 넘으면 `--live`를 거부한다.
      - `--out-dir=<scratchpad>\live-<묶음>`: `attempts-full.md`(모든 호출 원문)와 `report-full.md`(전달된 장 전문 + 토큰·비용 표)를 쓴다.
    - 사실 대조: 장 본문의 주장을 `row.snapshot.analysis.contexts.<체계>.facts`(엔진 사실)와 맞춰 본다. 예: 사주는 일간·월령·격국·용신·대운, 자미는 명궁 주성·사화.
    - 묶음(같은 프롬프트·파이프라인)과 실행할 상품 1개:
      | 묶음 | 대상 상품 | 실행 1개 | 상태 |
      |---|---|---|---|
      | live-yeong-saju | 사주 질문 상담 4종 | `saju_mackerel` ask | 완료 — 7/7장 · $0.0816(7회) · 7,924자(장마다 목표의 51~94%, minimumChars 0이라 1회에 그대로 전달) · 면책 0 · 성향 먼저 ✓ · 사실 일치(癸 일간·상관격·관성 우세·억부 약·乙巳 대운/丁未 기신) · 결함: 분량 미달, 1·2장 반복 문장 1, '이렇게 하면 도움이 돼' 흐름 약함(0회), 대운·세운 간지 미명시 · `live-yeong-saju\\report-full.md` |
      | live-yeong-ziwei | 자미 질문 상담 4종 | `ziwei_mackerel` ask | 완료 — 7/7장 · $0.0552(7회) · 9,738자(장마다 목표의 58~116%) · 면책 0 · 성향 먼저 ✓ · 사실 일치(명궁 거문(왕)·관록 태양(왕)·부부 태음(왕)·전택 무곡(리)·재백 무주성+영성(함)·대궁 복덕 천동(리)/천량(묘)) · 결함: 요약이 첫 문단과 같은 장 2개(delivery 대체 CHAPTER_SUMMARY_REPEATED, 결정적), 장 사이 반복 1, 영어 'Star' 혼입, 2026 천이궁 엔진 화기:천기 미언급(병년 화권만 씀), '이렇게 하면 도움이 돼' 0회 · `live-yeong-ziwei\\report-full.md` |
      | live-yeong-sukuyo | 숙요 질문 상담 4종 | `sukuyo_mackerel` ask | 완료 — 7/7장 · $0.0398(7회) · 7,302자(장마다 목표의 52~77%) · 면책 0 · 성향 먼저 ✓ · 사실 일치(본명숙 미(尾)숙, 투지·혁신, 회복력) · 결함: 분량 미달, 같은 예시 대사('이 부분은 어디까지 진행되었을까요?')가 3·5·6장에 반복, '도움이 돼' 0회 · `live-yeong-sukuyo\\report-full.md` |
      | live-yeong-vedic | 베다 질문 상담 4종 | `vedic_mackerel` ask | 완료 — 7/7장 · $0.0518(7회) · 8,545자(장마다 목표의 50~100%) · 면책 0 · 성향 먼저 ✓ · 사실 일치(쌍둥이자리 라그나, 물고기자리 달 10하우스, 10하우스 달·토성·케투, 8하우스 염소자리 태양·수성·금성·목성, 4하우스 화성·라후, 수성 마하다샤·목성 안타르다샤) · 다샤 교정 1회(5장, 결정적) · 결함: 분량 미달, '이렇게 하면 도움이 돼' 흐름 0회, 오탈자 1('가듬는'), 목성 쇠약·화성 역행·안타르다샤 기간(2026-09~2028-12) 미언급, 실천표 기간(이번 주·이번 달·석 달 안)이 다샤와 무관 |
      | live-yeong-astrology | 점성 질문 상담 4종 | `astrology_mackerel` ask | 완료 — 7/7장 · $0.0525(7회) · 9,744자(장마다 목표 하한의 61~112%) · 면책 0 · 성향 먼저 ✓ · 사실 대부분 일치(게자리 상승, 처녀자리 달 3하우스·1하우스 주인, 천칭자리 금성 4하우스, 양자리 화성 10하우스, 금성↔화성 대립, 전갈자리 태양+명왕성, 목성 쌍둥이자리 11하우스 역행·10하우스 주인, 토성+천왕성 6하우스) · 사실 오류 1: '금성과 화성이 … 목성과 긴장각'(엔진은 금성-목성 트라인·화성-목성 섹스타일, 긴장각은 토성·천왕성) · 시기 근거 없는 '앞으로 1년 동안'(DOMAIN_CONTEXT timingLimit 위반) · 결함: 6장과 7장 '해 보고 확인할 것' 요점 3줄이 똑같음(모델이 프롬프트의 previousHighlights를 그대로 복사, 요점 목록에는 중복 제거 없음), '이렇게 하면 도움이 돼' 흐름 0회, 분량 미달 |
      | live-yeong-tarot | 타로 4종(spread-v3) | `tarot_salmon` ask(카드별 풀이 지시가 들어가는 첫 등급) | 완료 — 11/11장 · $0.1105(11회) · 16,665자(장마다 목표 하한의 34~147%, 1·7장 34%) · 면책 0 · 스프레드 yn_crossed_six 6장: 카드 이름·정/역 방향 전부 일치(운명의 수레바퀴 역·소드 에잇 정·완드 포 역·완드 나인 정·펜타클 나인 역·완드 에잇 역, 틀린 방향 0회) · 카드별 자리 블록 2장에 6개, 블록당 310~388자(공백 제외, 150자 기준 통과) · 1장 엄격 검증 TAROT_POSITION_MISMATCH → 재생성 없이 로컬 전달(전달본의 카드-자리 대응은 엔진과 일치) · 실천표는 계획 3행(이번 주·이번 달·석 달 안, 타로 전용이라 강점·보완 없음은 설계대로) · 결함: 분량 미달 심함, 2장 결론 문장이 요점 목록에 그대로 반복, '이렇게 하면 도움이 돼' 흐름 사실상 0회 |
      | live-yeong-fusion | 모둠 3종·오마카세(life-consultation) | 모둠 1종, `--plan`이 $2를 넘으면 돌리지 않고 보고 | 건너뜀(실호출 0회) — 2026-12-15 머지 뒤 `--plan`: 모둠 1종 `fusion_saju_ziwei` 35장 · 최악 $4.1016(3회 시도 × 35장 = 105회, 입력 최대 38,290토큰) > 상한 $2라 `--live` 거부(plan exit 1). 1회 시도 추정 $1.0489. 돌리려면 상한 상향 승인 또는 장 일부만 도는 별도 도구가 필요. **→ 실호출 취소(2026-12-16 사용자 지시):** 실호출 0회. 2.1g에서 장 부분집합 옵션(`--chapters`)까지 만들었지만 쓰지 않았다. mock 전체 주문은 35/35장 전달 |
      | live-yeong-report | 질문 없는 성향 리포트 | `saju_mackerel` personal | 완료 — 5/5장 · $0.0435(5회) · 6,269자(장마다 목표 하한의 83~105%) · 면책 0 · 첫 장 첫 문장은 질문의 답, 둘째 문장이 성향('너는 기본적으로 책임감이 강하고…') · 성향 장 엔진 사실 보강 1회(2.1e 장치 작동) · 사실 일치(己 일간, 辰月 월령, 토 50%·신강, 월간 상관, 비겁·관성) · 5장 엄격 검증 CHAPTER_SECTION_TOO_SHORT(action 284/416자) → 로컬 전달 · 결함: 5장이 3장의 장면·행동 문장과 1장 결론 문장을 그대로 반복(모델 복사, 로컬 전달은 섹션을 비우지 않으려고 첫 문단을 남김), 실천표 2행 중 '올해 하반기'는 12-15 기준 2주 남은 기간, '이렇게 하면 도움이 돼' 흐름 사실상 0회 |
      | live-yeong-chat-question | 연이·네오 질문 상담 4종(`fortune-chat-question-*`) | 실행 경로 확인 필요(같은 `StructuredChapterProvider`, `input.persona`) | 완료 — 경로 확인: 같은 `StructuredChapterProvider`에 `--persona=yeoni`(saju_mackerel 결혼 질문) · 1/1장 · $0.0164(1회) · 2,304자(목표 1,600~3,000 안) · 면책 0 · 성향 먼저 ✓('당신은 스스로 책임을 지우고 … 사람입니다.') · 연이 합니다체 유지 · 엄격 검증 CHAPTER_EVIDENCE_INCOMPLETE → 로컬 전달 · 사실 일치(癸 일간·寅月, 단 이 문장은 2.1e 결정적 보강이 붙인 것이고 모델 본문은 차트 사실·시기를 하나도 인용하지 않음) · 결함: 보강 문장이 해요체('…인월(寅月)이에요')라 연이 합니다체와 어긋남(결정적), 결혼 질문 답에 대운·세운 근거 없음, '이렇게 하면 도움이 돼' 흐름 0회 |
    - `fortune-chat-consultation`은 2.1d를 끝낸 뒤 별도 묶음으로 1회 돌린다.
  - [x] **2.1g 2.1f 실호출 결함 수정(mock 검증, 실호출 0회)** — `e40bd32cb6` · `28a5c4de54` · `cd12e92f19`. 결과는 "결과 기록"의 2.1g.
  - [x] **2.1e 남은 작은 일** — `0707c089ec`
    - 후속 답변: `question-followup.ts`의 `scrubFollowupVoice`가 한국어 답변(kind `answer`)의 면책 문장을 장과 같은 규칙으로 지운다(D3 1회 주제는 장과 이전 답변 기준). 확인·부족·새 상담·정정·지지 답변은 그대로 둔다. 영·질문 하늘은 건너뛴다.
    - 타로 자리 최소 길이: 표식(`supplementVersion`)이 있는 장에서 저장된 카드 자리 블록이 150자(채점기 기준) 미만이면 그 카드의 이름·방향·키워드·자리 질문으로 문장을 덧붙인다(`worker/yeongnyangi/fortune/reading-supplement.ts`). 거부하지 않는다.
    - 성향 장 사실 대조: 첫 장(theme `self`)이 고른 엔진 사실을 하나도 인용하지 않으면 한 문장을 덧붙인다 — 사주 일간·월령, 자미 명궁 주성, 숙요 본명숙, 베다 라그나, 서양 점성술 태양·달·상승점. 장의 `factSelectors`에 있는 사실만 쓴다. 감사 문서 3.10의 격국·오행·십성 보충은 넣지 않았다.
- [x] **2.2 진로 지도 (P1)** — 결과 기록 2.2. 장은 11장을 유지하고 순서만 바꿨다(정책이 11장을 약속, 아래 결과 참고).
  - 기존 워크트리를 재사용하거나 새로 만든다.
  - 11장 → 6~7장(REPORT_VERSION 4)
  - limitations 필수와 "해석의 범위" 블록을 상담 전 안내로 옮긴다.
  - 로드맵·세운을 표로 만든다.
  - 순서는 단점·개선 → 도움 행동이다.
  - 검수 기준을 고친다. 7절 가드도 고친다.
  - `scripts/neo-education-golden.mjs --rehearse`(mock) → `--plan`
- [x] **2.3 흑월의 경고 v3 (P1)** — 결과 기록 2.3. 새 세션은 4판(27장 유지), 저장된 3판 이하는 그대로 열린다. 실호출은 사용자 지시로 취소.
  - 순서: 판결 → 타고난 성향 → 영역·대운·월
  - 장 묶음을 검토한다(`deliveryPlanVersion` 4 핀).
  - `heukwol-report.js:146,159` 헤지를 정리하되 안전 한 줄은 유지한다.
  - `heukwol-v3-validate.js`를 맞춘다.
  - UI·PDF의 작전표·히트맵·타임라인은 유지한다.
  - `scripts/heukwol-v3-golden.mjs`로 mock(가상 辛巳 일주) → `--plan`
- [ ] **2.4 나머지 (감사 문서 10절 순서)**
  - [x] 2.4-0 공통 레이어 + 남은 수정(진로·가디언) — 결과 기록 2.4-0
  - [x] 2.4-1 사주 전문가 상담 — 결과 기록 2.4-1
  - [x] 2.4-2 대표 상담(인생의 책·인생 총운·연애 비책·신년운세) — 결과 기록 2.4-2
  - 2.4-3 30k~50k 나머지
  - 2.4-4 타로 LLM
  - 2.4-5 저가 LLM
  - 2.4-6 결정적 문구 — 진행 중(2026-12-16): 21개 상품 enforced, 51개는 아래 "2.4-6d 남은 목록"
  - 묶음마다 커밋과 push를 한다. 이 단계의 실호출은 없다.
- [x] **2.5a 글자 수 약속 제거 (공개·구매 전 문구, 전 로케일)** — 결과 기록 2.5a. `f57ecaa4e2`
- [ ] **4 실호출 — 중단(2026-12-16 사용자 지시 "실호출은 하지말고 검증 후 진행해").** 실행하지 않는다. 아래는 중단 전 계획이다.
  - 흑월 v3 1회, 진로 지도 1회
  - 각각 `--plan` 비용을 보고한다($2 이하). 재실행은 금지다.
  - 엔진값과 사실을 대조한 뒤 전문을 전달한다(채팅 + 절대 경로, 흑월은 PDF도).
- [ ] **5 운영 배포(메인 세션):** 모든 단계를 마친 뒤 메인 세션이 배포 범위(범위 밖 커밋)와 main CI를 확인하고 운영 배포를 1회 dispatch한다(2026-12-15 승인, 승인 상태 절 원문). 단계 에이전트는 배포하지 않는다. 진로 판매와 흑월 v3 플래그는 이미 ON이므로 바꾸지 않는다.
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
- **2.1a (2026-12-15):** `0bf73e62d6`(말투·교정) · `ea36119038`(웹 AI 1줄·리포트 문구) · `b8f7407792`(채점기 enforced)를 main에 push했다(기준 `78eef382ab`).
  - 장 수: 변경 없음(D6 대기). 제안 수치는 "결정 기록"에 있다.
  - 정확도 장치는 그대로다. `validateAskChapter`, 출생 차트·자미 주장 교정, 시기 검증, `validateReadingClaims`는 코드 변경 없이 같은 순서로 돌고, voice-scrub은 그 뒤에 문장만 지운다.
  - 테스트: 영냥이 node 126파일과 공통 4파일 966건 통과, 불변 17건 통과(요청 199·준비 198·validated 104·카탈로그 manifest 27 갱신, ID 199개 불변), life-accuracy 8건 통과, jest `__tests__/worker/yeongnyangi` 18 스위트 500건 통과, `npm run verify:consultation-voice` OK(enforced 34, pending 122), 리허설 표본 낡음 0.
  - `npm run check:fast`: critical 등급 exit 0 — whitespace·doc-freshness, paid-gate 80건 통과·실패 0, lint, sitemap-drift, typecheck, test:node 6625건 통과·실패 0, build:worker, entry-encoding, jest 540 스위트(9702건) 통과. 앞선 세 번은 sitemap 원장(서명 갱신), voice-scrub 안전선 맵의 리터럴 타입(typecheck), 채점기 테스트 고정값(2.1 pending 기대)에서 멈췄고 고친 뒤 통과했다.
  - 리허설(mock, 실호출 0회): `D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\yeong-rehearse\rehearsal-mock.json` — 8표본 17장, 면책 11문장 제거, 안전 문장 유지 0.
  - 화면 검수(mock 하네스, 360·390px, visual-checker 2회): 1차에서 AI 1줄이 본문처럼 보이는 점과 캡션의 단어 중간 줄바꿈을 지적받아 `.reader [data-ai-result-note]`(13px, `--yn-muted`, 11.1:1)와 캡션 `word-break:keep-all`을 넣었다. 2차는 모두 통과했고 가로 넘침은 0이다. 하네스에 전역 CSS가 없어 실제 페이지 여백에서의 줄 위치는 보지 못했다.
  - SEO: 바뀐 공개 문구는 영냥이 상품 페이지 본문(ProductGuide 캡션·요약)과 상세 펼침 notice뿐이다. title·description·H1·canonical·robots·sitemap URL은 그대로다. sitemap 원장은 서명만 27개 라우트에서 바뀌었다(lastmod 불변).
  - 범위 밖 발견: 390px 결과 머리 카드에서 질문이 "될 / 까?"처럼 단어 중간에서 끊긴다(기존 CSS, 2.1a 변경과 무관).
- **2.1b·2.1e (2026-12-15):** `b0c5a4af81`(2.1b 실천표) · `0707c089ec`(2.1e)를 main에 push했다(기준 origin/main `32429b76bc`). 실호출 0회.
  - 정확도 장치는 그대로다. `validateAskChapter`, 출생 차트·자미 주장 교정, 시기 검증, `validateReadingClaims`의 순서는 바뀌지 않았다. 2.1e 보강과 실천표 교정은 `correctChapterProse` 맨 끝(voice-scrub·prune 뒤)에서 돈다.
  - 테스트: 새 `yeongnyangi-practice-plan.test.mjs` 4건, `yeongnyangi-reading-supplement.test.mjs` 4건, 후속 답변 교정 1건, 이미지 리포트 1건, PDF 1건을 더했고 페르소나 manifest 비교를 조정했다. 불변 17건 통과(2.1b: 준비·요청·validated 198행, 2.1e: 준비 198행·validated 108행, ID·카탈로그 manifest 불변).
  - `npm run check:fast`(2.1b 상태): critical 등급 exit 0 — test:node 6633건 실패 0(건너뜀 1), jest 540 스위트 9702건 통과. 2.1e 상태: critical 등급 exit 0 — paid-gate 80건 통과·실패 0, test:node 6637건 실패 0(건너뜀 1), jest 540 스위트 9702건 통과. push 전 `npm run check:pre-push` exit 0.
  - 리허설(mock): `D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\yeong-rehearse2\rehearsal-mock.json` — 8표본 25장, 면책 11문장 제거, 실천표 포함. 표본 8개는 키 순서만 바뀌었다. `npm run verify:consultation-voice` OK(enforced 34, pending 122 중 2.1은 1).
  - 화면 검수(mock 하네스, visual-checker 2회, 360·390·1280px): 1차에서 결과 화면 CSS가 블록 제목·본문 스타일을 덮는 것을 찾아 고쳤다. 2차 판정은 제목 17.92px·700·대비 13.2:1, 행 정렬 오차 0px, 넘침·잘림 0, 콘솔 오류 0이다. 실천표 없는 기존 결과는 바이트 단위로 같다. 남은 사소한 점: 조언 절과 블록 사이가 24px로 문단 간격(40px)보다 좁다.
  - SEO: 공개 URL·title·description·H1·canonical·robots는 그대로다. sitemap 원장은 서명만 바뀌었다(2.1b 10개, 2.1e 9개, lastmod 불변).
  - 범위 밖 발견: 영냥이 공유 문구 "운세는 선택을 돕는 참고 이야기예요."(`app/yeongnyangi/_lib/share-copy.ts`)가 남아 있다. main의 `Yeongnyangi Browser Shadow` 실패는 `32429b76bc`(다른 세션)부터다.
- **2.1c (2026-12-15):** `a3c26c58f4`(장 축소·판매 문구·상세 페이지·이미지) · `39a14683e2`(sitemap 서명)를 main에 push했다(기준 origin/main `a274edaece`). 실호출 0회.
  - 장 수(이전→이후, 빠진 장. 큰 생선은 작은 생선이 뺀 장을 계속 뺀다):
    - 단일 5체계: 고등어 8→7(건강 리듬과 회복), 연어 14→12(+나를 돕는 생활환경), 광어 19→16(+순조로울 때와 막힐 때의 대응), 참치 30→24(+아직 충분히 쓰지 못한 강점·도움을 요청하고 나누는 방법·오래 성장할 일의 조건).
    - 타로: 고등어 8→6(건강·현재 흐름과 변화 조건), 연어 14→11(+생활환경), 광어 19→15(+순조/막힘 대응), 참치 30→24(+강점·도움 요청. 오래 성장할 일의 조건은 남는다).
    - 그대로: 모둠 35·오마카세 45, 페르소나 1장, 기본 성향 리포트, 기존 고정 메뉴, 가격, 추가 질문 횟수. 등급이 약속한 장(선택지 비교·대화·판단 신호·다음 10년·로드맵·돌아보기)과 마지막 "지금의 우선순위와 첫 행동"은 모두 남는다(테스트로 고정).
    - 단일 참치는 건강 장이 빠져 회복 장이 소진 신호와 진단 금지 문장을 함께 맡는다(`RECOVERY_ALONE`, 예전 "회복 장의 설명 대신" 참조 제거).
  - 버전: 단일 질문 지문 `CONSULTATION_EXPANSION_VERSION='consultation-expanded-20261215'`, 융합 지문 `FUSION_EXPANSION_VERSION='consultation-expanded-20261019'`(불변). `CONSULTATION_BUDGET_VERSION`·`LIFE_CONSULTATION_VERSION`은 그대로다. 저장된 manifest는 다시 계산하지 않으므로 기존·진행 중 주문은 예전 장 수로 다시 열리고 추가 결제·LLM 호출이 없다.
  - 분량: 등급 총 예산(`consultationBudget(tier).initial`)은 그대로라 남는 장이 깊어진다. 장당 최대 목표 / 출력 토큰 상한(thinking 1024 포함) / 등급 타임아웃(실측, mock 계산): 고등어 2217자(타로 2563) / 9216 / 120s, 연어 3669(3991) / 9678(10161) / 150s, 광어 3814(4062) / 9895(10267) / 180s, 참치 4349 / 10698 / 240s. 바뀌지 않은 모둠·오마카세가 이미 4470~4493자 / 10879~10914토큰을 240s에서 돈다. 하한은 목표의 0.8(`LIFE_FLOOR_RATIO`, 삶의 영역 행 `minimumChars:0`), 리스는 타임아웃+90s 그대로다. 토큰 상한을 다 쓴다고 쳐도 필요한 속도는 타로 연어 67.7tok/s가 최대이고 실제 출력은 목표 글자 수 근처라 그보다 작다 — 처리량은 실측이 아니라 추정이므로 2.1f 실호출에서 장별 소요 시간을 본다.
  - 판매 문구: `EXPANDED_CHAPTERS`를 읽는 FishValueTable·NightHero·YeongnyangiGuide·1000원 페이지·/yeongnyangi/ JSON-LD·FAQ(`support-knowledge.ts`)는 7/12/16/24로 바뀌었다. 결제 생선 카드는 사주 7/12/16/24·타로 6/11/15/24, 범위 문구는 빠진 장(회복·현재 흐름·생활환경·상황별 대응·장기 성장·도움 요청)을 뺐다.
  - 상세 페이지: 단일 21개 상품(숙요·점성·타로 참치는 질문 장 수·목차를 싣지 않아 그대로)의 notice "질문 상담(N장)", 목차 번호·범위 머리글, alt를 고쳤다(content·public manifest, panels.cjs). 타로 연어의 "기존 A/B 배열 상담은 8장"·"연어 고정 질문 목차는 8장"은 별도 기존 메뉴라 그대로다.
  - 이미지: 바뀐 목차·"받는 것" 패널 57개를 복원 렌더러로 다시 출력했다. 53개는 이미지로 바꿨고(540 변형·lock 갱신, 106파일 합계 -4.0%, 가로세로 불변), 4개(사주 참치 03·04, 타로 광어 04·05)는 1080×1440 안에 안 들어가(사주 참치 03 하단 1425·04 1580, 타로 광어 05 1425. 04는 05와 맞추려고) 텍스트 카드로 남겼다. 렌더 텍스트는 57개 모두 manifest 문구와 같다.
  - 검사: `npm run check:fast` critical 등급 exit 0 — whitespace·doc-freshness·lint·sitemap-drift·typecheck, test:node 6643건(통과 6642·실패 0·건너뜀 1), 결제·이용권 verify 23종(paid-gate-ui PASS), build:worker, entry-encoding, jest 540 스위트 9704건 통과(건너뜀 1). 따로 돌린 것: 영냥이·상담 node 테스트 158파일, jest 영냥이 18 스위트 500건, fortune-chat 상담 라우트·융합 품질 jest 43건, 불변 17건(기대값 변경 없음), 골든 mock 1200계획 실패 0(`--chapter` 포함), `npm run verify:consultation-voice` OK(enforced 34·pending 122), 리허설 mock `D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\yeong-rehearse3\rehearsal-mock.json`(8표본 25장, 면책 11문장 제거, 낡음 0). 새 단언 2개(공용 범위 문구, 결제 카드 장 수)는 변이로 무는 것을 확인했다. `npm run check:pre-push` exit 0. 결제 동결 파일(`config/payment-freeze.json`)은 건드리지 않았다.
  - 화면 검수(visual-checker 3회, 모두 통과): ① 렌더 54패널 접촉 시트(잘림·겹침·번호 오류 0), ② 실제 페이지 360·390 16장(홈 가격표, 사주 가치표, 사주 연어 목차 이미지, 사주 참치 텍스트 카드, 타로 고등어 목차 이미지. 옛 장 수 0), ③ 결제 생선 카드(사주·타로)와 "생선별로 살펴보는 범위" 360·390 6장. 가로 넘침 0.
  - SEO: 바뀐 공개 문구는 /yeongnyangi/(가격표 본문, Service JSON-LD offer 설명 "7챕터"), /yeongnyangi/faq/(답변과 FAQPage JSON-LD가 같은 원본), /yeongnyangi/1000-won-fortune/(본문 "7개 챕터"), /yeongnyangi/readings/[domain]/(가치표·상세 notice·목차 이미지 alt), `QuestionSpecialConsultations`를 싣는 페이지 본문이다. title·description·H1·canonical·hreflang·robots·sitemap URL은 그대로다(메타 설명에는 장 수가 없다). sitemap 원장은 27개 라우트의 서명과 lastmod(2026-12-15)만 바뀌었다. llms.txt는 변화 없음(--check 통과).
  - 범위 밖 발견(보고만): 결제 미리보기 장 제목(`questionManifest`)과 받는 장 제목이 다르다(D6 전부터). 목차 이미지 각주 회색 대비가 4.34~4.41:1로 4.5에 못 미친다(기존 이미지도 같음). 타로 카드에도 체계 공용 문구 "기질"(범위)과 "대운"(`QUESTION_TIER_COPY` 참치)이 보인다. 사주 참치 03 텍스트 카드 제목이 360px에서 "시작해/요."로 끊긴다(기존 CSS). 개발 서버의 /api/reviews/* 500은 워커 없이 Next만 띄운 탓으로 보인다(운영 무관 추정). 홈 캡처에 스킵 링크가 포커스 상태로 찍혔는데 캡처 스크립트 탓인지 확인하지 않았다.
  - 남은 것: 사주 참치 03·04와 타로 광어 04·05 목차를 이미지로 바꾸려면 다시 조판해야 한다(지금은 텍스트 카드라 내용은 맞다).
- **2.1f (2026-12-15):** 도구 `7350d7083a`(`scripts/lib/live-run-gate.mjs`, `scripts/yeongnyangi-life-live.mjs` 확장, 새 `scripts/guardian-fortune-live.mjs`, 테스트 `__tests__/ui/consultation-live-run-gate.test.mjs` 3건)와 origin/main 머지 `e66b8e9b0a`를 push했다(`5e6871288c..e66b8e9b0a`). 묶음별 결과 행은 위 2.1f 표에 있다.
  - 게이트: `--plan`(호출 0회)이 토큰(sha256(범위·절대 출력 경로·코드 파일 해시) 앞 16자)과 최악 비용(시도 3회 × (입력 50k 상한 + 출력 상한))을 낸다. `--live`는 같은 `--approve` 토큰, 절대 `--env-file`·`--out-dir`, 최악 ≤ $2, 출력 폴더에 `run-state.json`이 없을 때만 돈다(`wx`로 선점해 재실행 금지). `--rehearse-live`는 실제 provider·llm-client를 네트워크 0회로 돌린다.
  - 함정: Node 24는 스크립트 이름 뒤의 `--env-file=`도 가로챈다(파일이 없으면 exit 9, 있으면 env 전체를 process.env에 적재). 그래서 실호출은 `node scripts/yeongnyangi-life-live.mjs -- --live …`처럼 `--` 구분자가 필수이고, 없으면 두 스크립트가 fail-closed로 거부한다. 키는 `GEMINIF_API_KEY` 하나만 dotenv로 읽고 출력하지 않는다.
  - 실행: 9묶음 × 정확히 1회(영냥이 8 + `fortune-chat-consultation` 1), 생성 호출 53회(전부 status 200·finish STOP, 출력 825~3,101토큰, 최장 12.5초, thinking 0), 재실행 0, 실패 0. 합계 $0.4562(요금표 추정, gemini-2.5-flash). 모둠은 plan 최악 $4.1016 > $2라 실행하지 않았다.
  - 안전: 가상 프로필만 썼다(1997-02-10 14:30 여, 1995-04-18 08:30 여, 1988-11-03 21:15 남, 가디언 1994-03-21 07:40 여, 모두 서울). 운영 DB·결제·배포 없음.
  - 원문: `D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\live-<묶음>\` — `report-full.md`(전달 본문 전문 + 토큰·비용 표), `attempts-full.md`(모든 호출의 system·user·응답 원문), `run-meta.json`, `run.json`(엔진 사실 포함), `plan.json`, `run-state.json`. 묶음 이름: yeong-saju, yeong-ziwei, yeong-sukuyo, yeong-vedic, yeong-astrology, yeong-tarot, yeong-report, yeong-chat-question, guardian.
  - 가디언(`fortune-chat-consultation`, 연이, 사주·연애 질문): 1회 호출로 전달 · $0.0050 · 본문 1,894자(계약 2,600~3,600의 73%. 구조가 완결된 첫 초안을 짧은 초안으로 받는 설계대로 수락) · 7.6초(타임아웃 40초) · 면책 0 · 채점기 0건 · 답 먼저 → 타고난 성향 → "약점과 고칠 점, 도움이 되는 행동" 순서 ✓ · 사실 일치(丙 일간, 목 2·화 3, 甲子 대운 26~35세, 2026 丙午 세운 비견). 2027 丁未(겁재)는 언급이 없다.
  - 공통: 면책 문장 0(9/9 묶음), 출력 잘림 0, 틀린 간지·틀린 카드 방향 0, 사실 오류는 점성 1건. 성향 먼저는 단일 체계 7장형 5묶음과 페르소나에서 ✓, 리포트는 첫 문장이 질문의 답이고 둘째 문장이 성향이다.
  - 결정적 결함(mock으로 고칠 수 있음, 이번에는 고치지 않음):
    1. 요약 fallback 복제: `worker/yeongnyangi/providers/delivery.ts` `deliverChapterBody`는 요약이 앞 장 요약을 되풀이하면(`repeatedSummary`) 그 장 첫 문단 문장으로 바꾼다. 그래서 요약 인용과 본문 첫 문장이 똑같이 보인다(자미 5·7장).
    2. 요점(highlights) 장간 완전 중복: 프롬프트의 `previousHighlights`(재사용 금지 목록)를 모델이 그대로 복사해도 걸러지지 않는다(점성 6·7장 3줄 동일). 앞 장 요점과 정규화 후 같은 줄을 지우는 교정이 필요하다.
    3. 2.1e 성향 사실 보강 문장이 해요체("…인월(寅月)이에요")로 붙어 연이의 합니다체 답과 말투가 어긋난다(chat-question).
    4. 라틴 낱말 누출: 자미 "천기 Star에 실려 있어".
    5. 로컬 전달은 섹션을 비우지 않으려고 앞 장과 겹치는 첫 문단을 남긴다(S9-Y). 그래서 리포트 5장이 3장의 장면·행동 문장을 되풀이한다. 설계를 바꿀지 결정이 필요하다.
  - 프롬프트·계약 결함(제안만):
    1. 분량 미달: 단일 상담 장의 `minimumChars`가 0이라 첫 시도를 그대로 전달한다. 결과는 목표 하한의 34~147%, 대부분 50~90%이고 타로 1·7장은 34%다. 출력 상한보다 훨씬 일찍 STOP하므로 잘림이 아니라 모델이 짧게 쓰는 것이다. 섹션별 분량 지시를 강화하거나, 하한을 목표의 약 60~80%로 두고 1회 재시도하는 안을 제안한다(원칙 17: 하한은 목표 하한의 80% 이하).
    2. "약점 → 이렇게 하면 도움이 돼" 흐름이 영냥이 8묶음 모두에서 사실상 0회다. 가디언에는 섹션으로 있다.
    3. 장간 반복 예시: 숙요 3·5·6장, 리포트 5장←3장, 사주 1·2장. `previousExamples`가 있어도 모델이 복사한다.
    4. 시기: 사주는 대운·세운 간지를 이름으로 쓰지 않는다. 자미는 엔진의 2026 화기(천기·천이궁) 대신 丙년 화권 천기를 쓴다. 베다는 안타르다샤 기간(2026-09~2028-12)을 쓰지 않는다. 실천표 기간은 거의 "이번 주·이번 달·석 달 안"으로 엔진 시기와 무관하고, 리포트는 12월에 "올해 하반기"를 쓴다.
    5. 점성: "금성과 화성이 … 목성과 긴장각"(엔진은 금성-목성 트라인·화성-목성 섹스타일)과 근거 없는 "앞으로 1년 동안"이 주장·시기 검증을 통과했다. 점성 각 주장 검증 범위를 넓혀야 한다.
    6. 가디언 1,894자 < 2,600: 짧은 초안 수락을 하한의 80% 미만이면 1회 더 시도하도록 바꿀지 결정이 필요하다(추가 최대 약 $0.03).
    7. 모둠·오마카세: $2 상한 안에서는 35장을 돌릴 수 없다. 상한 상향 승인(최악 $4.10) 또는 일부 장만 도는 도구가 필요하다.
  - 검사: 도구 커밋에서 `npm run check:fast` critical 등급 exit 0(test:node 약 6,645건 실패 0, jest 540 스위트 9,704건 통과·1 건너뜀). 머지 후 `npm run check:pre-push` exit 0.
  - CI: `e66b8e9b0a`의 PR CI는 Risk tier·Critical checks·Build·Typecheck and lint가 성공했고, Static guards는 05:45Z에 30분 한도로 취소됐다(2.1g에서 정정. 처음에는 "진행 중"으로 적었다). 그 전 커밋 `5e6871288c`(다른 세션)는 Static guards가 30분 타임아웃으로 취소돼 `CI required`가 실패했다(알려진 타임아웃, CI는 바꾸지 않음).
  - SEO: 영향 없음(스크립트·테스트·문서만, 공개 URL·문구 변경 0).
- **2.1g (2026-12-15):** 아래 수정은 모두 mock과 저장된 실호출 원문 재생(8묶음 52장, 호출 0)으로만 확인했다. 이번 단계의 실호출은 0회다.
  - ① 약점 → 도움. 프롬프트(`readingDepthPrompt`)가 약점 뒤 "이렇게 하면 도움이 된다"를 같은 소절이나 다음 소절에서 잇게 한다. 모델이 빠뜨리면 `counsel-help.ts`가 이미 쓴 행동 앞에 도입 한 문장을 놓고, 행동이 없으면 엔진의 십성 조정법이나 장 주제의 처방 한 문장을 붙인다. 거부는 없다. 재생 결과 약점 뒤 도움이 있는 장이 0/52 → 52/52가 됐다. 예(숙요 1장): "그러니 회의나 업무를 시작하기 전에 …" → "약점은 이렇게 다루면 도움이 돼. 회의나 업무를 시작하기 전에 …". 가디언은 모델이 지시문을 인용하던 "인성의 힘을 빌려, '이렇게 하면 도움이 돼요'라는 원칙을 실천해보세요."를 "인성의 힘을 빌려, 이렇게 하면 도움이 됩니다."로 풀고, 조심할 패턴에도 행동을 잇는다.
  - ② 분량. 영냥이 소절마다 문단 수를 정했다(사주 고등어 소절당 3문단, 타로 4~5문단, 문단당 230~280자). "적으면 합친다"는 지시는 뺐다. 가디언은 문단 15개(innerState 3·coreReading 4·topicAdvice 4·cautionPattern 2, 나머지 1), 문단당 180~230자로 2,700~3,450자를 계획한다. 추가 생성 호출은 넣지 않았다. 단일 장의 `minimumChars`는 0 그대로라 짧은 초안도 거부하지 않는다.
  - ③ 시기. 시기를 맡은 장은 대운·세운 간지와 기간, 자미 대한·유년과 타고난 사화, 베다 마하다샤·안타르다샤 기간을 이름으로 부른다. 빠지면 `timing-voice.ts`가 엔진 값으로 한 문단을 더한다. 예: "지금 지나는 대운은 을사(乙巳) 대운이고, 2024년 11월부터 2034년 11월까지 만 27~36세에 걸쳐 이어져." 11~12월에는 "올해 하반기"를 "내년 상반기"로 옮기고, 실천표 기간에는 엔진 시기를 붙인다("석 달 안(2027년 3월까지)").
  - ④ 점성. `astrology/claims.ts`가 본문의 각 주장을 엔진 각과 맞춘다. 두 행성의 각 이름이 엔진과 다르면 엔진 각으로 고치고, 엔진에 각이 없는 두 행성이면 그 문장을 지운다(그 필드의 하나뿐인 문장이면 두고 로그에 센다). 상대 차트·트랜짓·가정 문장은 건드리지 않는다. 예: "금성과 화성이 … 목성과 긴장각을 이루고" → "… 조화각을 이루고", "앞으로 1년 동안은 큰돈을" → "지금부터는 큰돈을".
  - ⑤ 전달 결함. (a) 겹친 요약은 본문 첫 문장이 아니라 장 가운데에서 홀로 읽히는 문장으로 바꾼다. (b) 앞 장과 같은 요점은 지우고, 모두 지워지면 그 장의 새 문장 2줄로 채운다. (c) 사실 보강 문장은 화자 말투를 따른다(연이 합니다체). (d) "천기 Star에" → "천기에". 엔진 영문 코드만 고치고 MBTI 같은 낱말과 질문에 나온 낱말은 둔다. (e) 앞 장을 그대로 옮긴 문장과 같은 대사를 지운다.
  - ⑤e 선택과 근거(S9-Y 변경): 소절의 모든 문단이 앞 장을 베낀 경우, 예전에는 빈 소절을 막으려고 첫 문단을 통째로 남겼다. 이제 앞 장이 하지 않은 문장만 남기고, 그런 문장이 없으면 가장 덜 닮은 한 문장만 남긴다(`unsaidSentences`). 소절이 비지 않고 반복은 최대 한 문장이다. 재생성은 유료 호출이 늘고 거부는 원칙 17에 어긋나서 고르지 않았다.
  - 채점기 규칙 6(`helpAfterWeakness`): 영냥이 계열 34개 표본은 `true`, `fortune-chat-consultation`은 `"answer"`로 켰다. 새 규칙마다 끄는 변이를 만들어 테스트나 채점기가 실패하는지 확인했다(영냥이 24개, 가디언 19개).
  - 가디언 폴백 여유: 72조합 최소 본문 2,601자(여유 1자) → 2,752자(여유 152자). 약점 → 도움 연결은 cautionPattern 0/72 → 72/72다. 한 필드가 1,200자에서 문장 중간에 잘리던 것도 고쳤다(상한 2,000자, 넘으면 마지막 온전한 문장까지).
  - 모둠: 실호출은 사용자 지시로 시작 전에 취소했다(호출 0, $0). mock 전체 주문(`fusion_saju_ziwei`)은 35/35장 전달, 상태 COMPLETED다. `--chapters`는 취소 전에 이미 구현과 mock 테스트가 끝나 있어 남겼다.
  - 실호출로 아직 확인하지 못한 것: 이번 수정 전부. mock은 교정 장치와 요청 모양만 증명한다. 특히 ① 문단 수 지시로 영냥이·타로·가디언 글자 수가 실제로 느는지, ② Gemini가 새 `minItems` 스키마를 400 없이 받는지(합 31 이하로 맞췄고, 400이면 하한을 뺀 스키마로 다시 보낸다), ③ 모델이 약점 → 도움, 대운·세운 이름을 스스로 쓰는 비율, ④ 가디언이 문단 배열로 답하는지는 모른다.
  - 검사: `npm run check:fast` 2회 exit 0(영냥이 커밋: jest 540 스위트 9,704건, 가디언·도구 커밋 합산: 9,711건, test:node 실패 0), `npm run typecheck` exit 0, `verify-consultation-voice` 37표본 통과(약점 → 도움 36), 병합 뒤 `npm run check:pre-push` exit 0.
  - 화면: 연이 운명 상담 답변이 문단으로 나뉘어 보이는지 360·390px에서 visual-checker로 판정했다. 두 폭 모두 통과(문단 경계 12/12에 빈 줄 하나, 본문 대비 7.86:1, 잘림·넘침 0). 가디언과 영냥이 모두 화면 코드는 바꾸지 않았다.
  - SEO: 공개 URL의 title·description·H1·canonical·robots 영향 없음. sitemap 원장은 서명만 바뀌었다(28개 항목, lastmod 불변).
  - 범위 밖 발견(보고만): ① 가디언 결정론 폴백에 조사·어미가 깨진 기존 문장이 있다("…더 선명해집니다.이(가) 함께 놓여 있어", "사주은"). ② `fusion_all`은 이번 변경 전부터 한 장의 추정 입력이 40,000토큰 목표를 넘는다(41,328 → 41,287). ③ `neo-education` 표본 두 장은 약점 뒤 도움 문장이 없다. ④ `/fortune-chat/` 대화 영역이 360·390px에서 가로로 6px 스크롤된다(사용자 말풍선 꼬리 `::after`의 `right:-5px`, 이번 변경 이전부터).
- **2.2 (2026-12-15):** `4d0ce5afb4`(v4 상담 말투·장 순서·실천표) · `960e991120`(채점기 enforced) · `5e6871288c`(origin/main 병합) · `3584f52fea`(문단 수 복원) · `c27f2e1f72`(여는 말 교정) · `453da5b930`(origin/main 병합)를 main에 push했다(기준 `a924b580e2`). 실호출은 승인된 1회만 했다($0.105).
  - 장 구성(11장 유지, 순서·제목 변경). 이전 v3: 아이의 타고난 별빛 → 배움의 방식 → 재능의 발견 → 자미두수로 본 일과 배움의 방식 → 잘 맞는 환경·덜 맞는 환경 → 미래의 지도 → 대운으로 보는 성장의 흐름 → 성장의 계절 → 부모라는 길잡이 → 성장 로드맵 → 네오의 편지. 이후 v4: 타고난 사주와 기질 → 자미두수로 본 기질과 배움의 방식 → 타고난 적성 → 어울리는 분야와 전공 → 힘이 나는 공부 방식 → 잘 맞는 환경, 힘이 드는 환경 → 대운으로 보는 성장의 흐름 → 해마다 달라지는 성장 과제(세운 흐름표) → 부모님이 해 주실 일 → 성장 계획과 실천표(보완하면 좋은 점·시기별 실천표) → 네오의 편지.
  - 6~7장으로 줄이지 않았다. 판매 정책 `lib/neo-education/policy.mjs`(`neo-education-supplement-2026-12-13`)가 "11장 리포트"를 약속한다. 장 수를 바꾸려면 정책 버전을 올리고 판매 준비를 다시 심사해야 하는데, 이번 범위에서 판매 준비 변경은 금지다. 대신 성향을 맨 앞에 두고 장마다 길게 쓰게 했다.
  - 버전 핀: `NEO_EDUCATION_REPORT_VERSION` 4, deliveryContract `neo-education-v4`, promptVersion `neo-education-generation-v6`, 의미 검토 `neo-education-semantic-v2`. 봉인(`neo-education-result-seal-v1`) 행은 다이제스트로 원본 그대로 다시 연다(`generation.ts` 봉인 경로 불변). 봉인 없는 v2·v3 행은 legacy 조립(`{legacy:true}`, 예전 코드와 같은 바이트)으로 다시 만든다. 생성은 시도마다 처음부터 돌고 부분 저장이 없다. 그래서 배포 시점에 대기·생성 중인 주문은 다음 시도에서 v4가 되고, 저장을 마친 주문은 v3 그대로 열린다. `newSalesEnabled`와 판매 준비는 건드리지 않았다.
  - 결과 안 면책: v4 결과에는 limitations 블록과 "해석의 범위"가 없다. 그 안내는 `/neo-education/` 구매 전 안내 문단으로 옮겼다. 면책 문장은 공용 `hedge-scrub`이 지운다(`hedge-removed`, 표 셀은 `practice-hedge-removed`). 안전선 한 줄은 프롬프트와 결정적 검사에 남겼다.
  - 실천: guidance 부분이 `practice`를 쓴다. 보완할 점 2~4행은 보완할 점 → 이렇게 하면 도움이 돼요 → 근거 순서이고, 시기별 실천은 3~6행이다. 화면은 `ActionPlanBlock`(표만, 아이 점수 막대 없음), PDF는 `lib/pdf/action-plan.ts` 표로 그린다. 세운(2026~2030)도 표다. 표가 비어도 실패하지 않는다.
  - 채점기: `config/consultation-voice-manifest.json`의 `neo-education-career`를 enforced로 올렸다(정본 표본 `lib/consultation/samples/neo-education.json`, 리허설 `scripts/neo-education-voice-rehearse.mjs`). 변이: 표본 첫 문단에 "물론 사주는 하나의 해석일 뿐이니 참고로만 봐 주세요."를 넣으면 exit 1(`hedge(reference-only)`), 원복하면 exit 0.
  - 검사: `npm run check:fast` critical 등급 exit 0을 단계마다 확인했다. v4 본 커밋: test:node 6648건(통과 6647·실패 0·건너뜀 1), jest 540 스위트 9704건 통과. 문단 수 복원 `3584f52fea`: test:node 6652건(통과 6651·실패 0·건너뜀 1), jest 540 스위트 9704건 통과. 여는 말 교정 `c27f2e1f72`: test:node 6653건(통과 6652·실패 0·건너뜀 1), jest 540 스위트 9704건 통과. `npm run check:pre-push` exit 0. neo 테스트 `node --test __tests__/saju/neo-education*.test.mjs` 96건 통과. 여는 말 교정 테스트는 교정을 끄는 변이에서 실패하고 원복하면 통과한다. golden mock 리허설(`scripts/neo-education-golden.mjs --rehearse`) 통과, 주입 검토 2/2 적중·오탐 0.
  - 실호출(1회): `--plan` 최악 $0.8927·예상 $0.1721 → `--live` 1회. 8호출(파이프라인 7 + 주입 검토 1), 2시도, 31초, 입력 200,559·출력 17,934토큰, **$0.105**. 결과 16,559자(서술 12,070자, 48문단). 교정: references-corrected, content-softened, length-below-floor, observation-separated, basis-label-corrected. 의미 검토 통과, limitations 없음, 실천표 2행 + 3행. 전문: `D:\Development\Temp\claude\40e1d9fc07e84b89\9a4d44de-af8a-4875-8919-fd226c275a7c\scratchpad\neo-live8\report-full.md`, 시도 전문: `...\neo-live8\attempts-full.md`.
  - 사실 대조(엔진값, 프로필 2013-08-21 15:20 양력 남, 기준 2026-12-11): 원국 癸巳·庚申·己未·辛未, 일간 己土, 申월 庚 투출 상관격, 오행 토3·금3·화1·수1·목0, 신약, 억부 용신 토·화, 사신합·사신파, 역행 대운 기미(만 4~13세, 현재)·무오(만 14~23세, 무토 겁재·오화 편인), 未 지장간 비견·편인·편관, 자미 명궁 태양·태음(태음 화과)·경양, 관록궁 천량(함)·영성, 복덕궁 천기·거문(거문 화권)·문창, 대한 형제궁(14~23세, 세는 나이) 현재·부부궁 다음, 세운 2026 丙午 정인~2030 庚戌 상관. 모두 엔진과 같다. 틀린 값은 찾지 못했다.
  - 실호출에서 찾은 결함과 수정(둘 다 mock 검증, 실호출 미검증): ① 분량: 서술 12,070자로 목표 15,000~19,300자에 못 미쳤다. 원인은 v4 첫 판이 필드당 최소 문단을 3~6으로 낮추고 문단마다 300~350자를 요구한 것이다. 모델은 최소 문단 수만 채우고 문단마다 230~270자를 썼다(7차 v3는 59문단 15,804자). `3584f52fea`에서 긴 필드를 7~8문단으로 되돌렸다(합 61문단, provider minItems 25·17·24 ≤31). 문단당 요구는 글자 목표에서 계산해 230~280자다. ② 상투 여는 말: "한마디로 이 아이는 …"이 13문단의 첫머리에 반복됐다(대운 장은 5문단 모두). 원인은 시스템 프롬프트의 예시다. `c27f2e1f72`에서 프롬프트를 고치고 결정적 교정 `opener-deduplicated`를 더했다. 첫 장의 첫 사용만 남기고 문장 가운데 쓰임은 둔다.
  - 화면 검수(mock 개발 서버, visual-checker): 결과 화면·상세·PDF를 360·390px와 데스크톱에서 판정했다(7항목 중 6 통과). 지적 4건을 고쳤다. 2장 제목의 단어 중간 줄바꿈은 keep-all로, 표 라벨 금색 대비 4.47:1은 `#705834`(5.39:1)로 고쳤다. v4 PDF 출처에 URL이 빠진 것도 고쳤고(v3는 있었음), 안내 문단 사이에 간격 10px을 넣었다. 문서 가로 넘침은 0이다. 기존 v3 저장본은 예전 화면으로 열린다. 공유 내보내기 문제(PDF 장 끝 고아 줄, 한자 뒤 조사 줄바꿈, "—"로 시작하는 줄, 표지 부제와 달 그림 겹침)는 보고만 했다.
  - SEO: `/neo-education/`은 noindex,nofollow이고 title·description·H1은 그대로다. 홈 상품 선반 제목은 `/ggulggul/`과 로케일 홈에서 v4 장 제목으로 바뀌었다(ko 9키, 다른 11개 로케일은 6키를 손으로 번역). sitemap은 선반 문구가 바뀐 홈 5곳(/ggulggul/·/en/·/ja/·/zh/·/zh-tw/)의 lastmod만 2026-12-15로 바뀌었고, 다른 경로는 원장 서명만 바뀌었다. canonical·hreflang·robots는 영향이 없다.
  - 남은 판단(보고만): 장면 문장이 관찰한 사실처럼 쓰인다(예: "매일 변화를 일지에 기록하는 활동을 스스로 해내곤 합니다"). 근거 → 풀이 → 장면 → 도움 구조에서 나온 문장이다. 실제 아이와 다르면 어색할 수 있다. 장면을 경향("~할 때가 많을 거예요")으로 쓰게 할지는 사용자가 정한다. 분량·여는 말 수정을 실호출로 확인하려면 진로 지도 실호출 1회를 새로 승인받아야 한다.
  - 범위 밖 발견(보고만): ① main CI `Static guards`가 30분 제한에 걸려 취소된다. `4e9cf08119`(다른 세션)와 `5e6871288c`(이 단계 병합)에서 그랬다. 녹색이던 직전 실행도 1,655~1,741초로 한계에 붙어 있었고, "static UI guards" 단계만 1,208~1,257초다. 코드 실패가 아니라 시간 초과다. 제한 상향이나 job 분할이 필요하다(CI 변경이므로 RED). ② 정책 `scopeNotice`의 "적성을 판정하지 않습니다"는 v4가 적성을 짚는 말투와 어긋날 수 있다(정책 버전 변경 사안). ③ `lib/neo-education/contract.mjs` v1 스키마(limitations 필수)는 테스트에서만 쓰이고 런타임과 무관하다. ④ `NEO_EDUCATION_PRODUCT.schemaVersion: 3`은 쓰이지 않는다. ⑤ mock 개발 서버는 글꼴이 CDN에만 있어 PDF를 내보내지 못한다(캡처는 로컬 글꼴로 대체). ⑥ 공유 체크아웃의 미커밋 `public/i18n/ko.json`(다른 세션)은 이 단계의 ko.json 변경과 충돌할 수 있다. ⑦ 편지에서 아이를 "우리 꿀꿀이 친구"라고 부른 문장이 나왔다(프롬프트에 근거 없음, 1회 관찰).
  - `next`는 바꾸지 않았다. origin/main에서 2.1f 체크박스가 아직 열려 있다(2026-12-15 확인).
- **2.3 (2026-12-16):** `63bb0358b9`(4판 엔진·프롬프트·검증) · `268118013b`(화면·PDF) · `09dadfab90`(채점기 enforced·표본) · `e62023ad8a`(골든 도구) · `f5b05bd199`(홈 목차 12개 언어) · `b5348de2fe`(origin/main 병합)를 main에 push했다(기준 origin/main `30e0d74fe6`).
  - **실호출: 사용자 지시("실호출은 하지말고 검증 후 진행해", 2026-12-16)로 취소했다. 실행 0회, $0.** 아래 확인은 전부 mock이다.
  - 장 구성: 27장·가격·판매 문구의 27장/약 5만 자를 유지했다. 3판 2~4장(사주 원국 약점·명반 배치·교차 약점)이 4판에서 타고난 성향(사주) → 타고난 성향(명반) → 타고난 약점과 처방(표)으로 바뀌었다. 1장 판결은 짧은 머리말이다. 5~26장은 자리를 유지하고 27장은 1~12월 작전표다.
  - 판 핀: `HEUKWOL_NEW_SESSION_PLAN_VERSION = 4`(`worker/lib/heukwol-report.js`). 플래그는 건드리지 않았다. 되돌리려면 3으로 바꾸고 `f5b05bd199`(홈 목차)도 함께 되돌린다. 이미 4판으로 핀된 세션은 4판으로 끝난다.
  - 분량: 문단별 역할 + 제공자 스키마 `minItems`로 끌어온다. 목표 합계 약 51,800~63,000자. 마지막 3판 실호출은 31,880자였다. **4판이 실제 모델에서 이 분량을 내는지는 확인하지 못했다.**
  - mock 결과: 골든 5개 명식 모두 27/27장, 면책 0, 근거 오류 0, 내부 용어 0, 네트워크 호출 0. 워커 5스위트 176건, UI 51건, 변이 8종을 모두 잡았다. `verify:consultation-voice` 통과.
  - 화면 검수(mock): 360·390·1280 가로 넘침 0, 3판·2판 저장본 정상, PDF 54쪽. 사소: 월 장 하나(p31)가 제목만 쪽 끝에 남는다. 이 쪽 나눔은 3판부터 있던 조판이라 고치지 않았다.
  - SEO 점검: 홈 선반 목차 본문만 바뀌었다(1·2판 장 이름이 남아 있었다). 상세 페이지 title·description·H1·canonical·hreflang·색인 정책·가격·이미지는 영향 없음. sitemap lastmod는 생성기로 갱신했다.
  - **함정:** `i18n-merge-authored.mjs --core --file homeOverseas-112.json`을 통째로 돌리면 사전의 `home.shelf.storyText*` 14개가 옛 값으로 돌아간다. 필요한 키만 적용한다.
  - 범위 밖 보고: Toss 사본 `worker/toss/native-heukwol.js`는 아직 1·2판이다. 공용 질문 적합 안내의 제한 문장과 3판 머리말의 공용 상담 안내는 2.4-0에서 본다. 3판 달 구간은 끝날이 하루 늦게 적힌다(`6월 5일`). 3판 대체 문구의 "예고하는 내용은 아니에요"·"유월의 별과 궁이"가 남아 있다.
- **2.4-0 (2026-12-16):** `964e958447`(면책 교정기: "단정하기 어려운" 계열) · `1c181a455a`(공통 레이어 면책 지시 제거, `answer-voice-v5`) · **`8452259bec`(말투: 확신·신비로움·중복 금지, 정본 10~12항)** · `88ff9c2467`(가디언 대체 문장) · `1548bed7dd`(진로 v7) · `cf70996ac2`(sitemap 원장). **실호출 0회, $0.** 아래 확인은 전부 mock과 저장된 원문 재생이다.
  - 판 핀: 새 상담은 `answer-voice-v5`를 저장한다. 저장된 v1~v4는 `consultation-answer-contract.js`와 `consultation-life-editorial.js`의 문구가 글자까지 그대로다. v4와 v5가 함께 쓰는 장치는 `isChartReadingVoice()`로 묻는다. 상수와 직접 비교하면 v5가 빠진다. `question-fit-v1` 버전은 올리지 않았다.
  - 핀이 없는 모듈(추론 계약, 페르소나, 소단락, 후속 답변, 자미 맥락, 상담 안내, question-fit)은 그 자리에서 고쳤다. 진행 중인 상담도 남은 장부터 새 지시를 받는다. 프롬프트 바이트 해시 테스트는 날짜 주석과 함께 다시 쟀다. 영냥이 불변식 199행은 요청 해시만 바뀌었다(ID·준비·검증 결과·매니페스트 고정).
  - 말투가 닿는 범위: `lib/fortune/consultation-counsel.mjs`의 한 문장이 `lib/llm-client.ts`를 지나는 모든 상담 호출, 영냥이, 네오 작전실, 흑월에 붙는다. 여기에 v5 두 줄, 추론 계약 한 줄, 페르소나별 "분위기" 한 줄이 더해진다. 진로는 자기 프롬프트에 한 문장을 더했다.
  - 흑월 영향: 흑월 파일은 고치지 않았다. 다만 공용 상담 안내와 question-fit을 쓰므로 새로 만드는 장의 지시문이 바뀐다. `V4_LIMIT_CLAUSES` 치환은 지울 문구가 사라져 할 일이 없다. `__tests__/worker/heukwol-v3.test.js`의 단언은 바뀐 공용 문구에 맞췄다.
  - 진로 v7: 부모가 고르지 않은 장면은 성향으로 말하고("해내곤 합니다" → "해내는 편입니다"), 약점 뒤에는 "이렇게 하면 도움이 됩니다."와 행동을 잇는다. "0개는 부족함이 아니다" 부정문과 "꿀꿀이 친구" 별명도 고친다. 생성할 때만 돌며, 봉인된 저장 리포트 재열람·11장·판매 설정은 그대로다. 8차 실호출 원문 재생에서 지적된 결함이 모두 고쳐졌다.
  - 가디언 대체 문장: 완성 문장을 명사 자리에 끼우고 조사를 고정해 둔 것이 원인이었다("…선명해집니다.이(가) 함께 놓여 있어", "사주은"). 표본 432건에서 깨진 문장 0.
  - 검사: jest(worker·guardian·lib) 523 스위트 9,429건 통과·1건 건너뜀, 프롬프트 관련 node:test 1,521건 통과, 영냥이 불변식 17건, 진로 115건, `verify-consultation-voice` OK(38건 채점, 약점 → 도움 37건). 변이: 말투 줄 6곳, 진로 배선, 가디언 3종을 지우면 모두 실패한다.
  - **함정:** 불변식 갱신은 약 7분 걸린다. 도는 동안 공통 모듈을 고치면 값이 섞인다. 커밋한 뒤의 `check:fast`는 "변경 없음"으로 바로 끝난다. 묶음 전체를 보려면 `npm run check:fast -- --base=<origin/main SHA> --head=HEAD`로 돌린다. 실호출 게이트 테스트는 장 번호가 한 자리 줄면 추정 토큰이 1 달라져 ±1을 허용했다.
  - **main CI 적색 2건 수정(이 개편의 앞 단계에서 나온 것):** ① AI Locale Gate — `63bb0358b9`(2.3)이 `heukwol-report.js`에 스키마 거절(400) 재호출을 더하고 호출 목록을 갱신하지 않았다. 같은 프롬프트·요청을 같은 로케일 범위에서 다시 부르는 것을 확인하고 `config/ai-locale-call-inventory.json`을 갱신했다(`e0df27cb7f`). ② Static guards — 2.4-6의 수비학 타로 표본이 오늘 날짜로 개인 일수를 셌다. `static-voice-families.mjs`에서 날짜를 고정했다(`6db69c5ed1`). 표본 8종을 시간대 4곳 × 날짜 4개로 돌려 모두 같음을 확인했다. **LLM 호출 위치를 늘리면 `node scripts/audit-ai-locale-calls.mjs --check`를 돌린다. `check:fast`는 이 검사를 하지 않는다.**
  - 실제 모델이 새 말투를 얼마나 따르는지, 반복이 얼마나 줄었는지는 **확인하지 못했다**(실호출 금지).
  - 2.4-1 이후로 넘기는 것: `saju-natal-analysis.js`의 "후보"·"조건부 해석"·"잠정" 문구, 자체 프롬프트만 쓰는 상품(작명·천체·관계·궁합 프리미엄·휴먼디자인·해부도·요가·꿈)의 마스터별 그림 한 줄, `guardian-fortune-runtime-contract.js:132`의 유보 대체 문구, `fortune-question-focus.js` side_income 정규식 오타(`사이드s*`), `app/yeongnyangi/_lib/ask-phase5-copy.ts` careHint, `lib/saju/remedy/copy.ko.mjs` REMEDY_DISCLAIMER_KO. 운영 CMS에 저장된 페르소나 덮어쓰기가 있으면 코드의 페르소나 문구가 가려질 수 있다(운영 DB 미확인).
- **2.4-1 (2026-12-16, 실호출 0회):** `2f61ca190f`(사주 전문가 상담 3판) · `20acef8662`(인생 총운 공개 문구 12개 로케일 + 글자 수 약속 검사). mock으로만 확인했다.
  - 상품은 `saju_ai_question_prompt` 하나다. 원국 판정(`sajuAuthority`)이 고정된 **새 기록만** `result.deliveryPlanVersion: 3`과 `readingYear`를 저장한다. 1·2판으로 시작한 기록은 옛 지시문(글자 그대로)과 옛 장 순서로 끝난다. 되돌리기: `SAJU_AI_COUNSEL_V3_ENABLED=false`(새 기록이 다시 2판).
  - 3판 글: `worker/lib/saju-ai-counsel.js`. 장 12개·호출 5회·분량 목표는 2판과 같고 1·2장만 바꿔 성향을 먼저 푼다. 대운은 간지와 나이·연도로, 올해와 다음 해는 간지로 부른다. 생성 뒤 면책·작업 용어를 걷고, 약점 뒤에 도움을 잇고, 30일 실천을 `consultation.practice`로 저장해 표로 보여 준다(본문에는 같은 내용이 줄로 남는다).
  - 완결 문장 검사(`hasSajuAINaturalEnding`)가 어미 13개만 인정해 "~해 보세요"로 닫은 온전한 묶음을 거절했다. 높임 종결을 모두 받도록 넓혔다.
  - 배포로 지시문 해시가 달라져도 입력이 같으면 409를 내지 않는다(이 상품만, `assertPreparedGgulInput`의 `sameInput`). 입력이 다르면 그대로 409다.
  - 표본은 `node scripts/saju-counsel-voice-rehearse.mjs [--write]`로 만든다. 2026년 고정, TZ=UTC에서도 같다.
  - **고치지 않고 넘긴 것(판 핀이 먼저 필요하다)**
    - `saju-natal-analysis.js`의 "후보·조건부·잠정": 새 결과는 승인 판정이 이 문구를 덮는다(`overlayApprovedNatalAnalysis`). 남은 사용처는 주로 진행 중인 옛 기록의 지시문이라, 바꾸면 그 기록의 지시문만 바뀐다.
    - 실제로 새 결과의 근거 패널과 프롬프트에 남는 것은 `saju-authority-consumer.js`의 `yongshinLabel`("후보 목·수")과 `SAJU_AUTHORITY_PROMPT_RULES`다. 신년·인생의 책·연애 비책·카르마·네오 작전실이 함께 쓴다. 2.4-2부터 상품별 핀과 함께 바꾼다.
    - `lib/saju/remedy/copy.ko.mjs`: 액땜 카드는 흑월·신년·자미·보관함·정적 유료 사주가 볼 때마다 지금 문구로 다시 그린다. 저장된 구매 화면이 바뀌므로 손대지 않았다.
    - 상세 페이지 `content/product-details/saju-question-ai` 03번 이미지는 아직 "1 핵심 답변 / 2 중심 성향" 순서다. 이미지를 다시 만들어야 한다.
  - **함정:** `fortune.js` 함수를 vm으로 떼어 쓰는 테스트가 셋이다(`saju-paid-delivery-recovery`·`saju-authority-consumers`·`ai-prompt-pass-recovery`). 새 헬퍼를 넣으면 셋 다 이름을 더한다. 화면 캡처는 DOM 값만 보지 말고 대상이 실제로 보이는지 확인한다(접힌 `details` 때문에 첫 촬영이 무효였다).
- **2.4-6 1차 (2026-12-16, 실호출 0회):** LLM 없는 상품 8개를 enforced로 옮겼다. `aef450b754`(타로 4종) · `d819afdb38`(연이 아우라 v6) · `69c3a32304`(무료 자미 12궁·다샤 지도 등 소품) · `9dafee51b3`(타로·아우라 어투 2차) · `da0523d076`(숙요·자미 궁합) · `c4311a36f8`(공용 카드 신호표 원복).
  - 함정: `lib/tarot/tarot-interpretation-engine.mjs`의 1~2270행(카드 신호표·금지 구절 목록)은 영냥이·가디언 LLM 프롬프트에 들어간다. 문구를 바꾸면 `yeongnyangi-reading-invariance` 해시가 깨진다. 그래서 되돌렸고, 이 범위는 2.4-4에서 프롬프트와 함께 바꾼다.
  - 검사: `node scripts/check-changed.mjs --profile=fast --skip-build --base=origin/main` exit 0(test:node 6681건 실패 0, jest 540 스위트 9726건 통과). 입력 조합 스윕: 타로 1164회·아우라 1050회 0건, 궁합 394회는 숙요 관계 제목 "위험한 매혹" 낱말 1종(12회)만 남음.
  - enforced: tarot-ijik, tarot-crystal-soul-reading, tarot-reunion-reading, tarot-numerology-reading, yeoni-beauty-recipe(연이), compat-sukuyo-compatibility, premium-sukuyo-compat-extra(서한비), compat-ziwei-compatibility(무성). 화자 이름은 manifest 메타데이터다.
  - 표본은 실제 렌더러가 만든다: `node scripts/static-voice-samples.mjs --write`(가족 정의 `scripts/lib/static-voice-families.mjs`). `__tests__/ui/static-voice-samples.test.mjs`가 커밋된 표본과 새 렌더가 같은지 본다.
  - 사용자 추가 지시(2026-12-16, 원문): "글자수를 약속하지마 … 중복되고 반복되는 내용만 최소화하고 애매한 말보다도 확신에 차있고 신비로운 느낌을 주는 어투를 모든 마스터들이 쓰도록 해서 MOCK으로만 검증해". 위 8개에 적용했다("~하기 쉽습니다·~할 수 있습니다·~편입니다"를 단정형으로, 별·달·카드 그림에서 가져온 비유를 첫머리에).
  - 결과 안의 안내를 상담 전 입력 폼으로 옮긴 곳: 숙요·자미 궁합(`js/saju-engine-tarot-sukuyo-quantum.js`, `js/saju-engine.js`).
  - 저장 결과: 아우라는 판 번호 v6으로 올렸고 v4·v5 저장본은 그대로 열린다. 궁합은 보관함이 본문을 저장한다(`worker/routes/compat-result-archive.js`).
  - 변이 확인: 이직 타로 문구에 면책 한 줄을 넣으면 표본 검사 exit 1, 채점기 `hedge(no-verdict)` FAIL. 원복 뒤 OK.
  - 화면: 궁합 결과 HTML을 360·390px로 렌더해 360px 캡처를 visual-checker가 봤다. 어투 2차 전 화면이고, 2차 뒤에는 가로 넘침 수치만 다시 쟀다(같은 값). 깨진 문자열 없음. 타로·아우라 화면은 보지 않았다. 기존 레이아웃 결함 2건은 아래에 적었다(고치지 않음). SEO: title·description·H1·라우트 변경 없음, sitemap lastmod만 갱신.
- **2.4-6b 2차 (2026-12-16, 실호출 0회):** 4개를 더 enforced로 옮기고 숙요·타로 화면 결함을 고쳤다. `333297b7f1`(점성 시너스트리 2종) · `e6f629baa1`(숙요 궁합 화면) · `f10632981d`(낙샤트라 택일·궁합) · `daad8fe324`(타로 4종 화면).
  - enforced: compat-astro-synastry, compat-astro-direct-synastry, nakshatra-muhurta, nakshatra-compat(모두 윤달).
  - 숙요 궁합 화면 결함 3건 해결: 점수 막대가 옆 글자를 덮던 것, 360px 7일 표 한 줄 한 글자와 가로 넘침, 회복 단계 2번 누락.
  - 타로 화면: 수비학·크리스탈·재회·이직에서 같은 문단이 두 번 나오던 자리, 조언 없이 끝나던 "이렇게 하면 도움이 됩니다.", 빈 "다음 행동" 상자, 흐린 글자, 모양이 빠진 버튼을 고쳤다. 저장 결과의 원문은 그대로이고 화면에서만 반복을 덜어 낸다.
  - 입력 조합 스윕: 시너스트리 1,600회, 택일 486회, 낙샤트라 궁합 972회에서 걸린 문장 0.
  - 변이 확인(낙샤트라 2종): 면책 한 줄·장 사이 반복·도움 없는 약점은 exit 1. **"~수 있어요", "가능성이 높아요"는 exit 0으로 통과한다.** 채점기 빈틈이라 이 규칙을 정본 쪽에서 정해야 한다.
  - `scripts/verify-nakshatra-premium.mjs`의 8,000자 하한은 "고른 날의 해설이 날마다 다르다"로 바꿨다(글자 수 약속 금지 지시).
  - 표본은 고정 날짜를 쓴다. 새 표본을 더할 때도 날짜를 박고 `TZ=UTC`로 한 번 더 돌린다.
- **2.4-6d 3차 (2026-12-16, 실호출 0회):** 채점기에 흐린 예측 규칙을 넣고 9개를 더 enforced로 옮겼다. `39e88b006a`(규칙·기존 상품 정리) · `1d0fb62a80`(낙샤트라 기본) · `8259c26627`(룬 4종) · `69a4f6ee80`(이파) · `51e86b8531`(주역 거북점) · `e7edafb0dc`(연간 타로) · MBTI 동물.
  - enforced: nakshatra-basic-reading, 룬 4종, ifa-oracle, openJuyukModal, tarot-year-fortune, mbti-animal-compat.
  - 규칙 7: `lib/consultation/hedged-prediction.mjs`. 일어날 일을 흐리는 말만 잡고 능력·선택의 "~수 있어요"는 두었다. 변이 시험 포함. LLM 상품 표본에서 걸린 것은 `neo-education.json` 3문장이고 고치지 않고 허용 개수 3으로 적었다(2.4-2 이후 프롬프트 쪽에서 해결).
  - 공용 타로 카드 문구(`rich-card-meanings`·`tarot-cards`·`warning-card-guard`)를 단정형으로 바꿨다. 이 문구는 영냥이 타로 프롬프트 근거에도 들어가서 `yeongnyangi-reading-invariance` 해시 3열(요청)만 갱신했다.
  - 저장 방식 확인: premium-fpti-report와 tarot-year-fortune은 본문을 그대로 저장한다. 새 문구는 새 결과에만 나간다.
  - 연간 타로: 엔진이 만든 월별 틀 문장("키웁니다이 2월의 중심에" 같은 깨진 조사 포함)을 쓰지 않고, 카드·정역방향·앞뒤 달 관계로 다시 썼다. 한 문장은 한 자리에만 나온다.
- **2.4-6d 남은 목록 (51개 pending). 아래 "2.4-6 남은 목록"보다 우선한다.**
  - **문구보다 계산이 먼저(확신에 찬 어투를 입히면 근거 없는 주장이 된다):**
    - vedic-compatibility-per-use: `vedic-astrology.html` 2645~2735. 타라 3·5·7을 좋은 점수로 치고, 바샤·바쿠트·바르나가 낙샤트라 번호 차이로 계산된다.
    - openKemetModal: `js/oracle-kcg.js` 961. 카드 순서가 고정이고 섞기는 동작뿐이다.
    - royal-tea-oracle: 의도·이용자·날짜의 해시. physiognomy-pastlife-compatibility: 글자 코드 해시(`PastLifeFaceUI.js` 2566~2572). destiny_meeting_place: 생일 해시 순위(`destinyMeetingPlaceEngine.ts` 108~127).
    - physiognomy-ogwan-mole-deep: "정밀 확률"이 실제로는 거리 점수다(`AnalysisEngine.js` 2176~2200).
    - 일부만 가능: destiny-bias-analyze(점수는 실제, 아우라·소재는 이름 해시 `destinyBiasMeta.ts` 71~101), daily-fortune-reading(행운 색·숫자는 해시 `TodayHubClient.tsx` 1001~1003), 로또(숫자는 무작위, 용신은 실제).
  - **바로 시작할 수 있는 것(추천 순서):** fun.quantumLotto.ritualReport(`js/saju-engine-tarot-sukuyo-quantum.js` 4745~5388, 안전 문장 1회 유지) → physiognomy-compatibility → daily-fortune-reading → neville-meditation·cosmic-soul-meditation → destiny-bias-analyze → premium-fpti-report(유형 이름은 보관함 키라 바꾸지 않는다, `FptiResultCard.tsx` 385~401) → vedic_prashna_prompt → love-code(12개 로케일 사전을 함께 고쳐야 한다).
  - **핀이 먼저인 것:** 아래 원래 목록과 같다. 이번에 새로 더한 것은 없다.
  - **2.4-6d 범위 밖 보고:** `worker/routes/fpti.js` 676의 첫 문장이 `FptiResultCard` 40~67·100~106의 차단 목록에 걸려 안 보인다. 12룬 연간은 구매한 달과 상관없이 1월~12월로 적는다. 룬 오탈란과 위어드가 같은 기호를 쓴다. 크리스탈 응답이 `promptApplied`로 내부 프롬프트를 돌려준다(`crystal-soul-reading.mjs` 545). 주역의 나아감·멈춤은 상괘만 보고 정한다. 낙샤트라 기본의 해석이 유료 낙샤트라 AI 프롬프트 근거로도 들어간다(`worker/lib/nakshatra-ai-prompt.js` 157).
- **2.4-6 남은 목록 (60개 pending, 2026-12-16)**
  - **2.4-6b에서 바뀐 분류(아래 원래 목록보다 우선한다):**
    - 판 번호 핀 묶음으로 옮김: sukuyo-past-life-reading(보관함이 현재 코드로 다시 그린다), nakshatra-vvip-codex(4·5장이 영구 해제 상품의 본문이다. 이 상품만 쓰는 장은 어투를 고쳤다).
    - 계산 결정이 먼저: destiny-compass 3종. 갈림길의 체계별 점수는 입력한 선택지 글자와 시드의 해시뿐이고, 미래 시뮬레이션·인생 항해의 시간표는 실제 엔진 힌트에 해시 흔들림 ±7을 섞는다. 확신에 찬 어투를 입히면 계산이 받치지 않는 주장이 된다.
    - 저장 방식 미확인: premium-fpti-report(서버 보관함 `savedProfileId`/`archive`), tarot-year-fortune(`worker/routes/tarot.js`의 `tarot-year-result:`). 신년운은 월·분야마다 같은 문장이 되풀이돼 본문을 새로 써야 한다.
    - 시작 전: 아래 "바로 고칠 수 있는 것" 중 낙샤트라 기본·베다 궁합(건별)·프라슈나부터 끝까지.
  - **2.4-6b 범위 밖 보고:** 재회 타로의 7일 체크리스트가 카드별 조언을 거의 그대로 옮긴다(엔진 `buildReunionSevenDayChecklist`), 크리스탈 결과의 복사용 질문문에 "연이는 등장하지 않습니다" 같은 내부 지시문이 보인다, 이직 타로 "1. 1주차:" 이중 번호(`lib/tarot/ijik-reading.mjs`), 수비학 단계 표시는 "유료"인데 칩은 "무료", 숙요 같은 쌍의 끌림 점수가 보고서 59·정밀 확장 64로 다르다.
  - **저장 원문이 없고 열 때마다 현재 문구로 다시 그리는 상품 — 문구를 바꾸면 이미 산 사람의 결과가 바뀐다. 핀 장치가 없어 건드리지 않았다(사용자 결정 필요: 판 번호 핀을 새로 만들지, 새 문구로 함께 바꿀지):** rpt_quantumCard·rpt_healthReportCard·rpt_villainCard·rpt_energyCoordCard·rpt_specialCharmCard·rpt_skillTreeCard·rpt_secretHouseEntryCard, animal-destiny-unlock, saju-guardian-unlock, vedic_basic_reading, astro_*_deep 4종, astro_stellar_*_room 4종, astro_yearly_transit, ziwei_decade_luck·ziwei_twelve_palaces·ziwei_love_deep·ziwei_symbolic_layer·ziwei_life_yearly_flow, tetogen_deep_report, sukuyo-relationship-encyclopedia·sukuyo-extreme-t-relationship·sukuyo-nature-deep-dive, sukyo_yearly_fortune_unlock(확인 필요), saju-compat-light(보관함이 `js/saju-compat-render.mjs` 현재 문구로 재조립, 본문 일부는 AI).
  - **premium-sibyl-dominator는 분류 오류:** 본문을 LLM이 쓰고, 엔진 문구가 프롬프트 안에 들어가 `sibyl-report-store-v2.test.js`가 sha256으로 고정한다. 2.4-3·2.4-5 쪽에서 프롬프트 판과 함께 바꾼다.
  - **바로 고칠 수 있는 것(저장 원문이 있거나 저장하지 않음), 추천 순서:** sukuyo-past-life-reading(`worker/routes/sukuyo.js` ~1249, `js/saju-engine-tarot-sukuyo-quantum.js` ~9695·~11544) → compat-astro-synastry·compat-astro-direct-synastry → nakshatra-compat·-muhurta·-vvip-codex·-basic-reading(`worker/routes/nakshatra-premium.js`)·vedic-compatibility-per-use·vedic_prashna_prompt(저장 확인) → destiny-compass 3종(라우트가 Gemini도 부르므로 먼저 분류 확인) → premium-fpti-report → tarot-year-fortune(면책은 없고 월별 반복이 많다. `lib/tarot/tarot-year-premium.mjs`) → 룬 4종·ifa-oracle·openJuyukModal·openKemetModal·royal-tea-oracle → physiognomy 3종 → destiny-bias-analyze·destiny_meeting_place·love-code·mbti-animal-compat·daily-fortune-reading·fun.quantumLotto.ritualReport(안전 문장 1회 유지)·neville-meditation·cosmic-soul-meditation.
  - 카탈로그 밖: `saju_lifetime_bundle`·`section_summary`·`section_daewun`은 176개 카탈로그와 manifest에 없다.
  - 기존 레이아웃 결함(2.4-6b `e6f629baa1`에서 해결): 숙요 궁합 전문가 종합판정의 점수 막대가 360px에서 옆 카드 글자를 덮는다. 정밀 확장의 7일 표가 360px에서 한 줄 한 글자다(`repeat(7,minmax(0,1fr))`). 이 화면은 360px에서 14px, 390px에서 4px 가로로 넘친다(변경 전과 같은 값).
- **2.4-2 (2026-12-16, 실호출 0회):** `371d2d717b`(인생의 책·인생 총운) · `35f1188852`(연애 비책) · `2e379c9876`(신년운세) · 그 뒤 상품 설명·정본 커밋. mock으로만 확인했다.
  - 새 기록만 새 판으로 시작한다: 인생의 책 `planVersion` 4, 연애 비책 `groupPlanVersion` 3, 신년운세 `sectionPlanVersion` 3. 조건은 새 기록 + 승인 판정 켜짐 + `SIGNATURE_COUNSEL_ENABLED`가 `false`가 아닐 것. 끄면 새 기록이 앞 판으로 시작하고, 이미 시작한 기록은 저장된 판으로 끝난다.
  - 장 수·내부 분량 목표·토큰은 앞 판과 같다. 성향 장이 맨 앞이고, 대운·세운은 간지와 연도로 부르며, 실천은 표다(화면·PDF·보관함). 앞 판 기록에는 표가 없고 화면도 그대로다.
  - 승인 판정 표기("후보 목·수" → "목·수")를 상품이 고르게 했다. 2.4-3이 켜는 순서는 정본 문서 "승인 판정 표기" 절에 있다. 기본 표기는 바꾸지 않았다.
  - 표본은 `node scripts/signature-counsel-voice-rehearse.mjs [--write]`로 만든다. 2026년 고정, TZ=UTC·America/New_York에서 같다.
  - 상품 설명: 신년운세가 "다섯 섹션"(한국어 일부와 외국어 11개)·"여섯 장"(마스터 소개)으로 적던 것을 실제 일곱 장으로 맞췄다. 상세 목차 테스트도 V1이 아니라 새 상담의 장 이름을 본다.
  - SEO: `/new-year-ai-consultation/`의 title·description·canonical·색인 정책은 영향 없음. 상세 본문과 `/features/` 글만 바뀌었다.
  - **고치지 않고 넘긴 것:** 채점기가 "반듯해요"를 "듯해요"로 잘못 잡는다(표본 문장을 피했다). 승인 판정 V2에서 신년 2판의 월별 달력은 거의 모든 달이 "주의"로 나온다(3판은 힘이 되는 기운과 실제 충으로 정한다. 2판으로 시작한 기록은 그대로다). `docs/purchase-journey/inventory.json`의 옛 "다섯 개 섹션" 문구는 기록용이라 두었다.
  - **함정:** 신년운세 동작 테스트는 라우트 함수를 vm으로 떼어 쓴다. 새 import 이름을 `new-year-paid-delivery.behavior.test.js`의 ctx에 더하지 않으면 멈춘다.
- **2.5a 글자 수 약속 제거 (2026-12-16):** `f57ecaa4e2` feat(copy). 근거는 사용자 지시 "글자수를 약속하지마 … 품질만 좋으면돼"(2026-12-16).
  - 범위: 상세 시트·상품 비교·FAQ·구매 전 화면·메타 설명·결과 예시에서 글자 수와 A4 환산 분량을 지우고, 타고난 성향·주제·시기·행동으로 바꿨다. 로케일은 12개이고 장 수는 남겼다.
  - 계산으로 만들던 약속도 지웠다: `reportScale.minWords`(17개 상품의 "목표 N자" 칩), 영냥이 `a4Label`/`A4_PAGE_NOTE`, 외국어 화면의 목표 글자 수 범위, 연이 채널의 "본문 목표 분량".
  - 그대로 둔 것: 프롬프트 목표·토큰·검증 하한, 입력 글자 수 제한, 이미 받은 결과 화면의 실제 글자 수, 판매 정책 판과 주문 스냅샷(`lib/neo-education/policy.mjs`에는 글자 수가 없다).
  - 가드: `scripts/lib/length-promise.mjs`를 `verify:consultation-voice`가 부른다(CI Static guards에서 이미 돈다). 파일 2,883개를 보고, 대상이 모자라거나 예외가 낡으면 실패한다. 변이 확인: `app/heukwol/page.tsx`에 "약 5만 자"를 넣으면 exit 1, 되돌리면 exit 0.
  - **다음 단계가 지킬 것:** 상품 문구에 글자 수를 다시 적으면 CI가 막는다. 입력 제한처럼 정당한 숫자는 `ALLOWED`에 이유와 함께 적는다.
  - 검증: `check:fast` exit 0(node 6,678건, jest 9,726건 통과). 360·390px 페이지 가로 넘침 0. 실호출 0.
  - SEO: `/heukwol/` 메타 설명과 `/master-love-codex/` 본문이 바뀌었다. title·H1·canonical·hreflang·색인 정책은 영향 없음. sitemap 원장은 생성기로 갱신했다.
  - 남은 것(보고만): 옛 차 상담 이미지 5장에 글자 수가 그려져 있다. 현재 화면은 이 이미지를 쓰지 않고 렌더러도 저장소에 없다. CMS 운영 값은 확인하지 못했다.
