# Context Audit

## Purpose

This file is no longer a duplicate current-state summary.
Use it only for:

- documenting conflicts between active documents
- recording exceptions that cannot live in `docs/CURRENT_DEV_BASELINE.md`
- marking older material as historical-only evidence

## Active Document Precedence

> 🔴 **2026-08-28 개정** — 예전 순서는 `AGENTS.md` 를 1위에 두었는데, 그 파일은 `CLAUDE.md` 의 미러였고 내용이 낡아 있었다. `AGENTS.md` 는 이제 Codex 진입점(표지판)일 뿐 규칙을 담지 않는다.

1. `CLAUDE.md` — 규약 정본(절대 규칙 · 코딩 원칙 · 결제 게이팅 절대 순서)
2. `docs/context/*.md` — 주제별 상세 정본. `CLAUDE.md` 라우팅 표가 어느 것을 읽을지 정한다
3. `docs/CURRENT_DEV_BASELINE.md` — 현재 개발 초점(유일한 시간 민감 요약)
4. `docs/CONTEXT_AUDIT.md` — 충돌·예외·역사 기록(현재 상태의 재서술이 아니다)

`AGENTS.md` 는 순위에 들어가지 않는다 — 1번으로 보내는 진입점이다.

If the first three documents disagree, do not merge rules silently. Record the mismatch here, then resolve it before coding.

## 2026-11-23 · 상담 여정 검수

- 마스터 모션 자산 문서의 재생 설명은 소개장에 600×720만 썼지만 규격 표에는 모바일 프레임 360×432도 있었다. 두 크기를 같은 합성 원본에서 만들고 768px까지 작은 시트를 사용하도록 구현·명세를 일치시켰다.
- UX 지시서 초안은 생성 실패 전체에 추가 결제 없는 재시도를 안내했지만, 영냥이 서버가 이미 결제를 환불한 상태도 있다. 기존 결제 상태와 정책에 따라 저장 주문·미리보기·환불 완료를 구분해 안내한다.

## Delivery Policy

> 🔴 **2026-08-14 — 이 절이 폐기된 계약을 "Active rule" 로 선언하고 있었다.** 이 파일은 우선순위 4위인데 1위 `AGENTS.md` 와 정반대 규칙을 활성으로 적어 두었고, 바로 위 "세 문서가 disagree 하면 코딩 전에 화해시켜라" 규칙 때문에 **매 세션 시작이 그 화해 작업에 막혔다.** 이 파일의 역할은 충돌·예외의 기록이지 현재 상태의 재서술이 아니다(Purpose 절 참고). 그래서 여기에는 활성 규칙을 쓰지 않는다.

- **활성 배포 규칙은 `docs/context/delivery-and-ci.md` 하나다**(2026-08-28 — `AGENTS.md` §Delivery 를 그 파일로 흡수했다). 요약조차 여기 두지 않는다 — 요약이 낡는 것이 정확히 이 사고의 형태였다.
- **Historical — 2026-08-08 "work on `main`, ship with `deploy:safe`" 계약**: 단일 개발자 레포라는 이유로 PR 레인을 걷어내고 워킹트리를 배포 단위로 삼았다. 함께 삭제된 것: worktree-policy judge, release-fast direct lane, release-PR-overlap check, Pages PR contract check, CI-gate waiter, Codex PR helper directory, worktree-pr-policy / pages-build-gate / cloudflare-safe-auto-release 워크플로. 필요하면 2026-08-08 이전 git 히스토리에서 복구한다.
- **Historical — 왜 되돌렸나 (2026-08-11)**: `wrangler` 는 커밋이 아니라 **워킹트리**를 민다. 그래서 프로덕션이 어느 커밋인지 이름 붙일 수 없었고, 베이스가 낡으면 그 사이 머지된 변경이 조용히 증발했다(2026-08-01 하루에 3회). 지금은 릴리스가 `github.sha` 를 체크아웃해 배포하므로 워킹트리라는 개념 자체가 없다.
- **Historical drift**: `release:fast` · `verify:worktree-policy` · `promote.lock` · `deploy:safe [y/N]` 승격 프롬프트 · "preview 는 릴리스의 일부" 를 설명하는 문서는 모두 2026-08-11 이전 것이다.

## Current Conflict Resolutions

### 영냥이 10-05 정식가: 9,900원 체계 ↔ 3,000원 체계 (2026-10-04, 해소)

- **충돌 내용**: `docs/context/payment-gating.md` 2026-10-02 체험가 절과 `docs/handoff/yeongnyangi-price-20261005.md`(10-02판)는 10-05 정식가를 고등어 9,900원 체계로 적었다. 2026-10-04 사용자가 "9900원까지 올리는것은 너무 가파르다"며 그 표 ×0.302·100원 단위(고등어 3,000원)로 바꾸고, "천원 운세" 이름을 위해 재미 사주 콘텐츠 6종을 1,000원으로 내렸다.
- **정본**: payment-gating 2026-10-05 절. 9,900원 체계 워크트리 B(`wt/yn-price-1005-20261002-161442`)는 머지하지 않고 폐기했다. 10-02 절의 숫자는 이력으로 남긴다.

### 실행 등급과 GREEN 격리 면제 문구 충돌 (2026-09-08, 확인 필요)

- `CLAUDE.md`의 현재 실행 계약은 2개 이상 파일 또는 CI·배포 축을 RED로 판정하고 격리 worktree를 요구한다.
- `docs/context/coding-principles.md`의 “2026-09-08 실행 범위 정정”은 파일 수 기반 등급과 GREEN 격리 면제가 폐기됐다고 적어 정면으로 어긋난다.
- 이번 작업은 우선순위가 높은 `CLAUDE.md`를 따라 RED·격리로 수행한다. 어느 문장을 정본으로 남길지는 별도 문서 정리에서 결정해야 하며, 여기서 조용히 합치지 않는다.

### `docs/DEPLOYMENT_AND_INFRA.md` 첫 절이 폐기된 배포 계약을 지시한다 (2026-08-24, **표시 완료**)

- **충돌 내용**: 그 문서의 첫 절 "Current release policy (2026-08-08)" 이 **"PR-first delivery was
  retired"** 로 시작해 로컬 `deploy:safe` 배포를 지시한다. `CLAUDE.md` 절대 규칙 3(브랜치 → PR →
  CI → 사용자가 머지 → 스테이징 자동, 프로덕션은 수동 `workflow_dispatch`)과 정반대다.
- **왜 위험했나**: 이 문서는 고아가 아니다. `docs/context/doc-precedence.md` §활성 참조 문서 목록(2026-08-28 이전에는 `AGENTS.md` §Important Docs)과
  `docs/CURRENT_DEV_BASELINE.md:21` 이 **활성 참조**로 올려 두고 있다. `Rules/agent-regression-guard.md`
  는 아무도 안 읽어서 충돌이 안 드러났지만(2026-08-15 항목), 이쪽은 읽으라고 지시된 문서다.
- 🔴 **같은 문서 안에 두 계약이 공존**한다 — 아래 "배포" 절(2026-08-11 개정)은 이미 GitHub Actions
  전용이라고 적고 있다. 즉 어느 절을 읽느냐로 결론이 갈린다.
- **조치**: 문서를 다시 쓰지 않고 첫 절 위에 날짜 박은 🔴 정정 배너를 달아 폐기 표시했다. 아래
  내용은 역사 기록으로 남긴다 — 왜 그 계약이 있었고 왜 되돌렸는지가 유용하다.
- **정본**: 활성 배포 계약은 `docs/context/delivery-and-ci.md` 하나다. 요약조차 다른 문서에 두지 않는다.
- 실제로 폐기된 절을 따라 하면 `scripts/lib/production-deploy-guard.mjs` 가 막아 exit 1 이 난다 —
  즉 사고로 이어지지는 않지만, 읽는 사람의 시간을 태우고 계약을 오해하게 만든다.

### AI 출력 로케일 — 5개에서 12개로 (2026-08-20)

- **Active rule**: AI 출력 로케일 = 런타임 UI 로케일 전부. 정본은 `lib/i18n/ai-locale.js` 의
  `AI_OUTPUT_LOCALES` 이고 `lib/i18n/locale-normalize.js` 의 `RUNTIME_LOCALES` 와 **같은 값이어야 한다**
  (`verify:ai-locale-pipeline` (9) 와 `verify:market-policy-registry` 가 대조한다).
- 갱신한 문서: `docs/LLM_AND_AI_POLICY.md` · `docs/SERVICE_STRUCTURE.md` · `docs/INTERNATIONAL_MARKET_LOCALIZATION.md`.
- **Historical, 고치지 않음**: `docs/LEGAL_MARKET_RESEARCH_2026_08_06.md` 는 2026-08-06 스냅샷이라
  본문의 "five locales only" 와 Locale Matrix 의 `AI output` 열을 그대로 두고 정정 주석만 달았다.
- 🔴 **언어 ≠ 시장.** 12개 언어로 상담문을 쓰는 것이 시장 개방·과세·관할·환불권을 뜻하지 않는다.
  `KR` 외 모든 시장은 여전히 `enabled: false` 다.
- 🔴 **미검증**: 각 언어의 상담문 품질은 과금 실호출 없이는 잴 수 없다. 가드가 단언하는 것은
  "지시문이 존재하고 병기이며 프롬프트의 한국어 리터럴을 무효화한다"까지다.

### Static home source of truth

- Active rule (corrected 2026-09-24): `/` is `app/page.js` + `app/yeongnyangi/_components/`; root `index.html` is the source for `/ggulggul/` and the legacy locale static shells. Canonical: `CLAUDE.md` — see the 2026-09-24 entry at the end of this file.
- Related detail: `public/**/index.html` files are generated mirrors and should not be patched directly unless explicitly requested.

### Runtime API source of truth

- Active rule: `worker/**` is the primary runtime API surface.
- Exception note: `server/**` remains legacy or fallback only when no Worker equivalent exists.

### Payment wording and access model

- Active rule: user-facing payment terms stay `이용권`, `월정석`, `단건 결제`.
- Historical drift: older docs and code comments may still mention coins or legacy payment phrasing. Treat those as implementation residue, not current product copy.

### Deployment safety

- 🔴 **Active rule (superseded 2026-08-20, commit `80d3660c1`)**: merging a PR into `main` reaches only **staging** (`staging.code-destiny.com`, isolated DB `code_destiny_staging`) automatically. Production (`code-destiny.com`) is reached only by a human running `workflow_dispatch(mode=production)` on *Release Cloudflare Pages and Worker* — **that dispatch is now the promotion approval**, not the merge. Production is expected to lag `main` HEAD between dispatches; `verify-merge-landed.mjs` reports that state as `severity: "ok"`. The one standing exception is `fortune-daily-publish`, which still writes straight to production.
- Local production deploys are blocked by `scripts/lib/production-deploy-guard.mjs`. Do not work around it.
- Historical drift: notes describing "preview-then-promote", a `[y/N]` promotion gate, or a preview created as part of a release predate 2026-08-11. Notes describing "merging is the user's action and it is the [production] approval" — including this file's own prior wording — predate 2026-08-20 and describe the pre-cutover contract, not the current one.

### 결제 방식 우선순위 — `Rules/agent-regression-guard.md` 와 정면 충돌 (2026-08-15, **해결**)

- **충돌 내용**: `Rules/agent-regression-guard.md` 10항은 해제·차감 판정 순서를 **①단건 결제 ②월정석 ③이용권** 으로 규정한다. `CLAUDE.md` 와 `docs/payment-policy-*.md` 는 **①이용권 ②월정석 ③코인** 이며, 결제창에서 단건과 월정석은 **동등 우선순위**(`equalPriorityMethods`)다. 두 규칙은 양립할 수 없다.
- **왜 지금 발견됐나**: `Rules/agent-regression-guard.md` 는 `AGENTS.md`·`CLAUDE.md`·`docs/**` 어디에서도 참조되지 않는 고아 문서였다(2026-08-15 확인 — 검색 범위: `scripts/**`, `.github/**`, `package.json`, `AGENTS.md`, `CLAUDE.md`, `docs/CONTEXT_AUDIT.md`, `docs/CURRENT_DEV_BASELINE.md`). 읽히지 않았기 때문에 충돌이 드러나지 않았을 뿐이다.
- 🔴 **결정 (2026-08-15, 사용자): 이용권 우선으로 확정, `Rules/` 10항 폐기.** 이전에는 "조용히 합치지 말 것"으로 보류했으나(Active Document Precedence 규칙) 사용자가 정본을 정했다.
  - 실제 코드·verify 가드가 강제하는 것은 `CLAUDE.md` 쪽(이용권 우선)이다 — `verify:billing-pass-policy`·`verify:checkout-pass-card` 가 "이용권 카드가 결제창 맨 위 + `추천` 배지" 를 단언한다.
  - **`Rules/` 10항 폐기가 현행 구현·verify 가드와 일치**한다(위 두 verify 가 이용권 우선을 단언).
- **정본**: 결제 순서는 `CLAUDE.md` §결제 게이팅 과 `docs/payment-policy-flow.md`. `Rules/` 10항은 폐기 표시로 이력만 보존한다(1~9항은 유효).

### `Rules/agent-regression-guard.md` 의 나머지 항목 (2026-08-15)

- 5항(커밋 전 `git diff --name-only`/`--numstat` 점검)·8항(내부 탐색 과정 비노출)은 `CLAUDE.md` §검증 · 커밋 과 §코딩 원칙 에 반영했다.
- 1·3·4항은 `CLAUDE.md` 코딩 원칙 7 과 결제 규칙에 이미 같은 취지가 있다. (원칙 3 은 2026-09-04 폐기 후 2026-09-06 삭제 — 아래 절 참조.)
- 2항(대규모 롤백 금지)·6항(커밋 메시지 범위 제한)·7항(회귀 시 복구 우선순위)·9항(프리미엄/기본 운세 가격 분리)은 **다른 활성 문서에 대응 항목이 없다.** 살릴지 폐기할지 결정되지 않았으므로 `Rules/` 파일을 그대로 둔다.
- 🔴 `Rules/` 는 `scripts/verify-doc-freshness.mjs` 의 `REPO_PREFIXES`·`ROOT_REPO_PATHS` 어디에도 없어 **참조 무결성 검사를 받지 않는다.** 이 디렉터리를 계속 쓸 거라면 그 목록에 넣어야 한다.

### 코딩 원칙 3 "수술적 변경" 폐기 → 결번 (2026-09-04 폐기 · 2026-09-06 삭제, **해결**)

- **왜**: 사용자 판정 — "필요한 부분만 · 인접 코드를 개선하지 않는다"가 **범위 안의 결함까지 손대지 않는 근거**로 쓰여 작업이 대충 끝났다.
- **2026-09-04 에 무엇이 남고 무엇이 갔나**: 폐기된 것은 "인접 코드를 개선하지 않는다 / 깨지지 않은 것을 리팩터링하지 않는다 / 무관한 데드코드는 언급만". 남은 것은 **기존 스타일 따르기**와 **내 변경으로 생긴 미사용 import·변수 제거**. 취지는 코딩 원칙 7(회귀 위험 선보고)과 신설 14(주입 규칙 우선순위) 첫 항이 이어받았다.
- 🔴 **2026-09-06, 사용자 요청으로 폐기 표시 자체를 삭제하고 원칙 14 의 인접 결함 오버라이드도 걷어냈다.** 이제 **인접 결함 축은 주입 규칙(`oh-my-fable`)을 그대로 따른다** — 요청한 동작이 그것 없이는 성립하지 않는 경우가 아니면 고치지 말고 후속 과제로 보고만 한다. **범위 안에서 발견한 것도 같다.** 2026-09-04 에 "남은 것"으로 적었던 두 줄(기존 스타일 따르기 · 내 변경으로 생긴 미사용 import 제거)은 이 삭제로 규약 문서에서 사라졌고, 각각 하네스 기본 지시와 `lint` 가 대신 받는다.
- 🔴 **번호는 비우지 않았다.** `원칙 N` 을 번호로 가리키는 줄이 레포에 338개이고(2026-09-04, 전 레포 `git grep` 실측), 훅 테스트가 번호 문자열을 직접 단언한다(`.claude/hooks/session-context-budget.test.mjs` 의 `/원칙 12/`). 3번 자리는 **결번**으로 남기고 4번 이후는 그대로 둔다 — 재사용도 재번호도 하지 않는다.
- **같이 고친 곳**: `CLAUDE.md`, `docs/context/coding-principles.md`, `AGENTS.md`(원칙 개수 단언), `Rules/agent-regression-guard.md`, `docs/vedic-basic-feature-guard.md`. `docs/handoff/**` 는 당시 규칙 아래 실제로 한 일의 기록이라 **건드리지 않았다**.

### `CLAUDE.md` 구조 최적화 (2026-09-04, **해결**)

세션마다 자동 로드되는 이 파일에서 "지금 읽지 않아도 되는 것"을 덜어 내고, 상호 모순 4건을 정본을 정해 해소했다. 삭제는 하지 않았고 전부 이동이다.

- **어디로 옮겼나**
  - `## Workflow` 절 — 내용 대부분이 `docs/context/delivery-and-ci.md` §Workflow 의 중복이었다. 남은 실행 규칙(커밋 순서·`git diff` 점검·CI 폴링 금지·왕복 묶기)은 `CLAUDE.md` §검증 · 커밋 으로 합쳤다. **절 이름이 바뀌었으므로** `Rules/agent-regression-guard.md` 와 이 문서의 §Workflow 참조를 함께 고쳤다.
  - 세션 경제 실측(300k 초과 = 총소비 69.7% · `/clear` 고정비 0.1% · 인수인계 미독 29/54 · Bash 콜 비중 50.0% · 폴링 364콜 · `sed -n` 664콜) → `docs/context/coding-principles.md` §세션 경제 실측. `CLAUDE.md` 에는 규칙만 남겼다.
  - 워크트리 `node_modules`·`symlinkDirectories`·`require.resolve`·`mklink`/`rmdir` 순서 실측 → `docs/context/delivery-and-ci.md` §격리 워크트리에서 명령 돌리기. `CLAUDE.md` 에는 **"믿지 말 것 · `require.resolve` 를 쓸 것 · 빌드 전 `ls -ld node_modules`"** 세 줄만 남겼다(빠지면 조용히 빗나가는 축이라 요약을 남긴다).
  - 사고 날짜·건수 서사(2026-08-25 승격 대기 5건, 2026-08-14 Haiku 룰 폐기, 2026-08-20 워크트리 2회, 2026-08-23 41개 중 8개)는 규칙 문장에서 빼고 해당 context 문서에 남겼다.
- **모순 4건과 결론**
  - **(A) 절대 규칙 6(삭제 금지) vs 죽은 코드는 지운다** — 축이 다르다. 규칙 6 을 "**사용자에게 보이는 것**(기능·라우트·배지·콘텐츠)"으로 한정하고, "참조 0인 죽은 코드는 원칙 9 의 3면 grep 뒤 격리하지 말고 삭제"를 같은 항목 안에 붙였다. 별도의 「레포 함정」 항목으로 흩어져 있어 반대처럼 읽히던 것을 한 자리로 모았다.
  - **(B) 절대 규칙 3(`main` 금지) vs 사용자 요청 시 프로덕션 승격** — 예외가 아니라 **승인 지점의 정의**다. "사용자가 명시적으로 요청하면 그때 한 번 대신 실행한다, 상시 위임이 아니다"로 한 문장에 붙여 두 조항이 떨어져 읽히지 않게 했다.
  - **(C) 워크트리 필수 vs 조사 예외** — 예외("읽기만 하는 조사·질문, 사용자가 여기서 하라고 한 경우")를 문단 끝이 아니라 **필수 문장 바로 뒤**로 올렸다.
  - **(D) 원칙 1(불확실하면 묻는다) vs 원칙 8(추정 금지)** — 충돌이 아니다. 1 은 *요구사항 해석*, 8 은 *사실 단언*이다. 8 에 "이름 grep 결과만으로 결론 내지 않는다"를 명시해 경계를 분명히 했다.
- 🔴 **번호·절 제목은 바꾸지 않았다**(§Workflow 하나 제외, 참조 3곳 동시 수정). `code-locator` 전수 조회 실측(2026-09-04): `CLAUDE.md` 직접 참조 68건 + `원칙 N` 번호 참조 100건 이상 + 절 제목 참조 40건 이상. 워크플로 `paths` 트리거에 `CLAUDE.md` 를 넣은 곳은 0건이라 CI 게이트가 이 파일을 직접 물지는 않는다 — 링크 무결성은 `npm run verify:doc-freshness` 를 손으로 돌려 확인해야 한다(`verify:guard-wiring` 의 `UNWIRED_BY_DESIGN` 에 들어 있다).

## Historical-Only References

The following may still be useful as evidence, but they are not active coding baselines.

> 🔴 **2026-08-14 정정** — 이 목록이 활성 문서 5종(`docs/payment-policy-overview.md` · `payment-policy-content-access.md` · `payment-policy-flow.md` · `deploy-cache.md` · `r2-assets-cache-strategy.md`)을 "역사 참고용"으로 강등하고 있었다. 다섯 모두 활성 참조 목록에 올라 있고 결제 3부작은 정책 **정본**이다. 제거했다. 이 목록에 무언가를 넣기 전에 `docs/context/doc-precedence.md` §활성 참조 문서 목록과 대조할 것(2026-08-28 이전에는 `AGENTS.md` §Important Docs 였다).

- `PAYMENT_POLICY.md`
- `docs/admin-subscription-tier-simulation-checklist-2026-04-22.md`
- `docs/portone-resubmission-checklist-2026-04-16.md`

## Notes Requiring Care

- `docs/payment-policy-flow.md` contains a title date older than its latest referenced revision history. Treat current content and active billing docs as authoritative over the title date alone.
- `worker/wrangler.toml` may describe public vars and placeholders, but production secrets still live outside the repo.
- `app/api/*` can exist for Next/App Router needs, but the deployed runtime path must always be verified against `worker/index.js` and the active Pages routing model.

## Maintenance Rule

When a new stale reference or document conflict is found:

1. update `docs/CURRENT_DEV_BASELINE.md` if the current baseline changed
2. remove the stale link from active docs when possible
3. record the exception here only if the older material must remain for evidence

## 2026-09-08 개발환경 계약 정합

사용자 승인으로 파일 수 기반 RED 및 GREEN 워크트리 면제를 폐기했다. 위험도는 검증 강도, 워크트리는 동시 편집 격리로 분리한다. CLAUDE.md는 짧은 정본, AGENTS.md는 Codex 진입점, ARCHITECTURE.md는 작업 지도다. Claude 훅을 Codex가 실행한다고 가정하지 않는다.

커밋 전 중복 lint/typecheck/check 체인 대신 공통 변경 검사 계획을 사용한다. CI는 기존 검사를 유지하고 새 선택 계획만 비교한다. 10개 PR 관측 전 실제 검사 축소는 금지한다. 과거 문서의 고정 high effort 및 파일 수 기반 실행 계약은 현재 정본보다 우선하지 않는다.

결제 CSS와 카드 마크업 공유는 checkout-entry 모듈에 이미 구현되어 있다. 과거 인수인계의 미완료 표시는 현재 작업 지시로 사용하지 않는다. 이번 변경은 결제 정책·cutover를 바꾸지 않는다.

## 2026-09-12 main 단독 개발 전환 — 절대 규칙 3 충돌 해소 (코딩 원칙 14)

- **충돌**: 사용자 지시("브랜치·PR·워크트리를 만들지 않는다. 모든 작업은 `main` 에서 직접 한다")가 `CLAUDE.md` 절대 규칙 3("main 직접 수정·배포 금지. PR→필수 검사→안전한 머지→스테이징 확인")과 정면으로 어긋났다. 원칙 14에 따라 조용히 합치지 않고 여기 기록한다.
- **해소**: **사용자의 이번 지시가 정본**이다. 절대 규칙 3 중 **브랜치·PR·머지 절차 부분은 폐기**하고, `main` 직접 커밋 → push → main CI 1회 → 스테이징 자동을 기본 흐름으로 삼는다. 같은 규칙의 **"로컬에서 프로덕션 배포 금지"는 그대로 유효**하다 — `scripts/lib/production-deploy-guard.mjs` 가 계속 막고, 프로덕션 승격은 여전히 명시적 1회 승인 때만 한다.
- **안전장치 교체**: 리뷰 게이트(PR)가 아니라 **작은 커밋과 빠른 롤백**이 안전장치다. 미커밋 회귀는 `git reset --hard HEAD`, 나쁜 커밋은 그 커밋만 `git revert` — 이미 커밋된 다른 정상 작업까지 날리지 않는다.
- 🔴 **2026-08-11 회귀 원인은 이미 제거됐다.** 이 레포는 2026-08-08 에도 "work on `main`" 계약을 썼다가 08-11 에 되돌렸는데, 위 §Delivery Policy 가 적은 되돌린 이유는 *"`wrangler` 가 커밋이 아니라 워킹트리를 민다 → 프로덕션이 어느 커밋인지 이름 붙일 수 없고, 낡은 베이스면 머지된 변경이 조용히 증발"* 이다. 지금 릴리스 워크플로는 `github.sha` 를 체크아웃해 배포하고 로컬 프로덕션 배포는 가드가 막으므로, **되돌린 이유 자체가 성립하지 않는다.** 이번 전환은 그때의 계약을 되살리는 것이 아니라 그때 없던 전제 위에서 다시 세우는 것이다.
- **룰셋**: `main-protection`(id 20666260)에서 `pull_request` 와 `required_status_checks` 규칙만 제거했고 `deletion` 과 `non_fast_forward` 는 유지했다. main 이 유일한 복구 지점이 되므로 강제 push·브랜치 삭제 차단이 오히려 더 중요하다. 이는 바로 아래 「전달 흐름 개정」의 required check 관련 기록과 「로컬 preflight 폐기」의 "`CI required` 를 required status check 로 등록한다" 기록을 **뒤집는다** — 뒤집는 이유는 required check 가 PR 게이트 전제 위에 있었고, push 흐름에서는 CI 결과를 push 후에 확인하기 때문이다.
- **폐기한 조항**: Merge Queue(`merge_group`), `full-ci` 라벨 탈출구, 2026-09-10 상시 연속 머지 정책, PR 전용 도구(`session-delivery-guard`·`delivery-admit`·`delivery-sync`·`delivery-batch-plan`·`pr-create`·`resume-unmerged`).
- 🔴 **같은 날 재개정 — 워크트리 금지는 철회한다.** 이 전환은 처음에 "신규 워크트리 생성"까지 폐기 목록에 넣었으나, **같은 날 사용자 지시로 예외를 되살렸다**: 동시에 쓰는 세션이 둘 이상이면 두 번째부터 워크트리를 만든다.
  - **철회 이유**: 롤백이 이 계약의 안전장치인데 `git reset --hard`·`stash`·`checkout --` 는 소유자를 구분하지 않는다. 공유 체크아웃에서는 한 세션의 정상적인 롤백이 옆 세션의 미커밋 작업을 **복구 수단 없이** 지운다. "격리를 껐다"가 아니라 **"격리를 끈 채 롤백을 안전장치로 삼았다"**가 결함이었다.
  - **실측 (2026-09-12 당일)**: 옆 세션 미커밋 CSS 로 `git merge` 차단 → 남의 커밋 3개가 이쪽 push 에 동반 → 남의 인수인계 문서가 `verify:handoff-contract` 를 깨 **main 이 빨간 상태**. 세 가지가 하루에 다 났다.
  - **유지되는 것**: 기본은 여전히 main 직접 편집이고, 워크트리에서도 **PR 은 만들지 않는다**(직접 `git merge` → push → 배수). 읽기 전용 세션과 단독 세션은 워크트리를 만들지 않는다. 도구는 `scripts/create-safe-worktree.ps1` 로 살아 있다.
- **남은 전제**: 워크트리를 쓰지 않는 경우 여러 세션이 같은 `main` 체크아웃을 공유하므로 **쓰는 세션은 한 번에 하나**가 원칙이다. 타 세션의 미커밋 변경은 보존하고 커밋에 섞지 않는다.

## 2026-09-12 전달 흐름 개정 — 충돌 해소 기록

- **머지 주체**: 아래 2026-09-08 절("에이전트가 안전하게 머지")은 폐기. 사용자 지시로 머지는 사용자가 하고, 에이전트는 머지 가능 상태·안전 순서만 보고한다.
- **스테이징 확인**: 2026-09-08·09-10의 "스테이징 SHA 확인/후속 감시" 조항은 폐기. 기본 흐름은 PR CI 통과에서 끝나며 스테이징 검증은 선택(`npm run verify:staging`)이다. 정본은 `CLAUDE.md` 2026-09-12 절과 `docs/context/delivery-and-ci.md` 같은 날짜 절.
- **최신 main 포함 요구**: 사용자가 룰셋에서 먼저 제거했고(2026-09-12 실측: required status check 규칙 없음), 레포 쪽 `delivery-admit.mjs`의 조상 검사를 merge-tree 충돌 + 파일 겹침 판정으로 대체했다(같은 날 `ci-preflight.mjs`도 이 판정을 들고 있었으나 스크립트째 삭제됐다). 머지 가능 보고 전에 PR 체크 전체 통과를 확인한다.
- **인수인계 형식**: 단일 AI_HANDOFF 파일 요청 대신 주제별 `docs/handoff/*.md` 유지 + done 즉시 삭제로 확정(사용자 선택). 단일 파일은 병렬 PR마다 충돌한다.

## 2026-09-12 로컬 preflight 폐기 — GitHub CI가 유일한 공식 검증 게이트

- **폐기 대상**: `ci-preflight.mjs`·`ci-preflight-plan.mjs`와 그 테스트, `npm run ci:preflight` 키(경로는 삭제됐으므로 링크로 적지 않는다 — git 히스토리 참조). 그 스크립트는 `pr-ci.yml`을 파싱해 잡 명령을 로컬에서 그대로 재현하는 CI 복제본이었고, PR마다 같은 lint·typecheck·test·build를 두 번 돌렸다. 사용자 지시로 제거했다.
- **이관한 것 하나**: `upstreamCompatible`(파일 겹침 판정). 영수증이 아니라 `delivery-admit.mjs`의 `checkUpstreamOverlap()`이 admit 실행 시점에 직접 계산한다. 이관하지 않았다면 입장 기준 3개 중 1개가 소리 없이 사라졌다.
- **이관하지 않은 것**: `verify:doc-freshness`·`verify:sukuyo-astronomy`는 `pr-ci.yml`과 완전 중복이라 옮길 것이 없다.
- **🔴 의도적으로 열어둔 커버리지 갭**(사용자 확정 범위 밖): ⓐ `verify:business-identity`는 레포 전체를 git grep하는데 `business-identity-gate.yml:67` 트리거 paths는 ~12개뿐이다. ⓑ `verify:ai-locale-pipeline`의 `ai-locale-gate.yml:70` paths는 코드 확장자를 덮지만 `.md`/`.css`/이미지 전용 PR은 비켜간다. 둘 다 preflight가 무조건 실행으로 덮고 있던 갭이다. 근본 해소는 두 워크플로를 `pr-ci.yml` guards로 흡수하고 두 가드의 "자기 워크플로 트리거 대조" 불변식(`verify-business-identity.mjs:151-180`, `verify-ai-locale-pipeline.mjs:376-424`)을 다시 쓰는 것 — 살아있는 가드 2개의 재작성이라 별도 PR로 남긴다. 지금 `pr-ci.yml`에 그냥 추가하면 코드 PR마다 2번 실행되어 방금 없앤 중복이 그대로 돌아온다.
- **대체 안전망**: 룰셋 20666260에 `CI required` aggregate 하나를 required status check로 등록한다. strict(최신 base 요구)는 끈 채로 둔다 — 켜면 main 전진마다 전 PR 재검증이라 이 문서가 기록한 병목이 되살아난다. 이는 위 「전달 흐름 개정」의 "required check 제거는 사용자 의도" 기록을 **명시적으로 뒤집는 것**이며, 뒤집는 이유는 preflight가 비운 자리를 GitHub 강제가 메우기 때문이다.

## 2026-09-12 절대 규칙 4 예외 — 미사용 의존성 제거로 `package-lock.json` 변경

- **예외 범위**: `resend`·`recharts`·`@tiptap/extension-link` 3개를 `npm uninstall --package-lock-only` 로 제거했다. lock 은 npm 이 재생성했고 손편집하지 않았다. 하위 의존성 44개가 함께 빠졌고, `react-is` 는 dev 전용 표시만 바뀌었다.
- **근거**: 세 패키지와 빠진 하위 패키지를 import·require 하는 소스는 0건이다(`git grep`). 메일은 fetch 기반 `worker/lib/resend.js` 가 보내며 `resend` 패키지를 쓰지 않는다. `@tiptap/extension-link` 는 `@tiptap/starter-kit` 의 하위 의존성으로 lock 에 남는다.
- **한정**: 이 변경에만 적용되는 1회 예외다. 규칙 4 자체는 그대로다.

## 2026-09-12 구조 개선 요청서 ↔ `ARCHITECTURE.md` 충돌 해소 — 리팩터링 단위는 파일이 아니라 판정

- **충돌**: 사용자 구조 개선 요청서는 `features/payment/{domain,application,infrastructure,ui}` 식 기능별 재배치를 제안했다. 레포 계약은 반대로 적고 있다 — [`ARCHITECTURE.md:37`](../ARCHITECTURE.md) "새 payment-core나 가격표를 만들지 않는다", [`:51`](../ARCHITECTURE.md) "기능 경계는 기존 위치를 유지한다. 이 지도는 새 폴더로 이동하라는 지시가 아니다", [`:40`](../ARCHITECTURE.md) "줄 수만으로 분할하지 않는다".
- **해소**: **기존 경계를 유지한다.** 요청서의 우선순위가 "회귀 방지 > 안정성 > 유지보수성 > 코드 미관"이고 폴더 트리는 목표가 아니라 수단이었으므로, 같은 목표(단일 진실 공급원)를 경로를 건드리지 않고 달성하는 쪽을 택했다. 사용자가 같은 요청서에서 구조 방향 결정을 에이전트에게 위임했다("근본적으로 유지보수가 쉬워야 한다").
- **근거 ①**: 파일 이동은 중복 판정을 **0개** 줄인다. `worker/payments/entitlements.js` → `features/payment/domain/entitlement.js` 는 이름만 바뀌고, 이용권 판정이 3벌인 사실은 그대로다.
- **근거 ② (실측, 2026-09-12)**: 이 레포의 안전망이 **경로 모양**이다 — `__tests__/ui` 149개 중 139개가 `readFileSync(고정 경로)`, `jest.config.cjs` 의 LLM 목 매퍼가 `^\.\./\.\./lib/llm-client\.ts$` 라는 **상대 깊이** 의존, `config/payment-freeze.json` 이 파일 경로+함수 본문 해시, 루트 `.ignore` 의 생성물 204경로, `scripts/verify-*` 189개가 경로를 grep, 셸 미러 7벌의 캐시버스트 해시. 옮기면 테스트·가드가 **조용히** 꺼진다. 실패는 보이지만 안 도는 것은 안 보인다 — 1순위를 깎아 미관을 사는 거래다.
- **채택한 작업 규칙**: **중복된 판정을 없애는 변경은 한다. 파일을 옮기는 변경은 하지 않는다.** 판정에 정본이 아예 없을 때만 모듈 하나를 새로 **추가**한다(추가는 가드를 깨지 않는다). 정본이 있으면 호출부를 그쪽으로 돌린다.
- **정본 위치**: 원장은 [`docs/refactor/`](refactor/README.md) 4종. `ARCHITECTURE.md` 는 탐색 지도로 그대로 유지한다(대체 관계가 아니다).

## 2026-09-13 VVIP 회당결제 가격 충돌 해소 — 주석 ₩50,000 vs 정본 ₩30,000

- **충돌**: `worker/lib/nakshatra-paid-access.js:4` 주석이 `/api/nakshatra-premium/vvip-codex` 를 **₩50,000** 이라 적었다. 정본은 전부 **₩30,000** 이다 — `worker/lib/paid-feature-registry.js:235`(`cost: 300 / 30000`), 라우트 `coinPrice: 300`, `VvipClient.tsx` `AMOUNT_KRW = 30000`, 가드 `scripts/verify-nakshatra-premium.mjs:515`.
- **해소**: 주석을 ₩30,000 으로 고쳤다. 값 사본이 아니라 설명문이므로 코드 동작은 바뀌지 않는다. 승격 절차와 실측 근거는 [`docs/handoff/per-use-enforce-stage2-2026-09-13.md`](handoff/per-use-enforce-stage2-2026-09-13.md).
- **함께 기록한 미해결**: 같은 파일이 설명하는 나크샤트라 3종은 아직 `PER_USE_ENFORCE = false`(관측 전용)라 `requireAuth` 만으로 본문이 나간다. 켜지 못하는 이유는 1단계 종료 조건인 프로덕션 로그 표본을 로컬에서 확인할 수 없기 때문이다(증빙이 `console.info` 뿐). 코드는 바꾸지 않았다.

## 2026-09-08 사용자 전달 방식 변경 (역사 — 2026-09-12 절로 대체)
PR 생성 후 필수 검사와 최신 base 충돌을 확인하고 에이전트가 안전하게 머지한다. 스테이징에서 Pages·Worker 배포 SHA 및 읽기 전용 핵심 응답을 확인한다. 과거 사용자 수동 머지·머지 후 배포 미확인 조항보다 이 지시가 우선한다. 프로덕션 승격은 여전히 사용자의 명시적인 1회 승인 때만 진행한다. branch protection을 우회하지 않으며 실패·필수 승인 대기는 보고한다.

## 2026-09-16 영냥이 통합 결정 변경

사용자가 기존 SoulCat Worker/D1 하이브리드 유지 결정을 명시적으로 변경했다. CODE DESTINY 계정·프로필·MongoDB·기존 운세 엔진과 단건 PG를 공유하며 28개 전체 상품을 출시하는 범위다. 과거 `docs/handoff/yeongnyangi-integration.md`의 결정 대기/독립 S3·S4는 historical이다. 현재 근거와 미완료 항목은 `docs/handoff/yeongnyangi-mongodb-integration.md`로 이동한다. 스테이징 및 게이트 통과 후 운영 승격은 이번 요청에 포함되지만 실 유료 LLM·결제 테스트 승인은 포함되지 않는다.

## 2026-09-24 홈 정본 드리프트 정정 — `/`는 `app/page.js`, 정적 셸은 `/ggulggul/`·로케일

- **충돌**: `CLAUDE.md`(2026-09-21 `96e85981b`)는 영냥이 홈 `/` 정본을 `app/page.js`와 영냥이 컴포넌트로, 꽃돼지 `/ggulggul/`·로케일 정적 셸 정본을 `index.html`로 적는데, 여러 문서가 전환 전 서술("root `index.html` is the live home source", "정적 홈의 정본은 `app/page.js`가 아니다", "홈 `/`은 정적 셸 `index.html`의 승격본")을 유지했다. 위치(정정 전 줄 번호): `ARCHITECTURE.md` 9·36줄, `docs/CURRENT_DEV_BASELINE.md` 44·102줄, `docs/SERVICE_STRUCTURE.md` 35줄, `docs/context/reference-basics.md` 38·97·103줄, `docs/context/seo-and-adsense.md` 19줄, `docs/refactor/architecture-map.md` 8·21·29줄, `docs/DEPLOYMENT_AND_INFRA.md` 115줄, 이 파일의 「Static home source of truth」.
- **왜 위험한가**: 낡은 서술을 따라 `index.html`을 고치면 변경이 `/`가 아니라 `/ggulggul/`에만 닿는다. SEO 문서를 따라 홈 콘텐츠·메타를 정적 셸에 넣어도 `/`에는 나타나지 않는다.
- **근거**: 전환 커밋 `3a9a0378d`(2026-09-21, "make Yeongnyangi the home"). `scripts/promote-static-shell-to-root.mjs`는 `public/`을 `dist/`에 복사한 뒤 셸 경로 6개를 뺀 라우트 HTML(루트 포함)을 Next 산출물로 되돌리고, 옛 홈 딥링크는 `app/components/LegacyHomeEntry.tsx`가 `/ggulggul/`로 넘긴다. 운영 실측(2026-09-23T15:03Z): `/` title "사주보는 고양이 영냥이 …", `/ggulggul/` title "꿀꿀 운세 | 꽃돼지 연이와 …".
- **해소**: `CLAUDE.md`가 정본. 위 문서들을 같은 서술로 고쳤다. 미러 규칙(`public/**/index.html`은 `sync:public` 생성물)은 그대로다.
- **검색 범위**: `marketing/**`·`public/**`·`docs/handoff/**` 밖에서 `git grep` — `live home`·`home source`·`root shell`·`정적 홈`·`홈 셸`·`루트 셸`·`라이브 홈`·`승격본`·`홈 운영 화면`. 이 문구를 단언하는 테스트·검증기는 0건이고, 고친 문서를 파일 이름으로 읽는 검사는 `scripts/verify-doc-freshness.mjs`(경로·날짜)뿐이다. "홈 셸"·"정적 홈"이 정적 셸 자체를 가리키는 서술(테마·미러·결제 facade 등)은 틀리지 않아 두었다. 남은 낡은 언급(보고만, 고치지 않음): 코드·스크립트 주석 `app/layout.js:97`·`app/components/GlobalHeader.tsx:222`·`app/components/SiteFooterHub.jsx:182`·`scripts/seo-audit.mjs:546`·`scripts/apply-staging-noindex.mjs:5`, 테스트 주석 `__tests__/ui/seo-landing-entry-handoff.static.test.js:2`, 과거 인수인계 문서.

## 2026-09-28 영냥이 티어별 챕터 브리프 ↔ 저장소 규칙 충돌 해소

- **출처**: 사용자 브리프 "영냥이 사주·운세 — 가격 티어별 챕터 확장 & 반복 제거 프롬프트". 진단·결정·측정은 [`docs/handoff/2026-09-28-yeongnyangi-tier-chapters.md`](handoff/2026-09-28-yeongnyangi-tier-chapters.md)에 있다.
- **원칙**: 브리프의 목표는 그대로 받는다(티어별 고유 장, 반복의 구조적 차단, 고등어 불변 스냅샷). 작업 방식이 저장소 규칙과 부딪히는 곳은 저장소 규칙을 따른다(코딩 원칙 14).

| 브리프 | 저장소 정본 | 해소 |
|---|---|---|
| 브랜치에서 작업 | 절대 규칙 3, 2026-09-12 전달 흐름(main 직접, 브랜치·PR 없음) | main 직접 + 작은 커밋. 쓰는 세션이 둘 이상이면 `scripts/create-safe-worktree.ps1` 워크트리 → main 직접 머지 |
| Phase 0 반복 측정·Phase 4 골든 실생성 | 절대 규칙 1(과금 LLM 검증 금지, 실호출은 정확한 1회 승인) | Phase 0 은 운영 완료본을 읽기 전용으로 측정했다(₩0, 지표만). 골든 실생성은 호출 수·상한 금액을 적어 1회 승인받는다 |
| Phase 5 스테이징 결제 흐름 | 절대 규칙 2(실결제 금지) | mock 픽스처(`scripts/verify-yeongnyangi-mongo-staging.mjs --staging-fixtures` 패턴) |
| 카탈로그 이름 "v2" | `destiny-book-v2` 는 레거시 `BOOK_VERSION` 으로 이미 쓰인다(`worker/yeongnyangi/fortune/book-contracts.ts:2`) | 새 매니페스트 `destiny-book-v7`, 프롬프트 `chapter-v7` |
| Phase 3 "2회 실패 → 문장 삭제 후 통과" | 코딩 원칙 17(결과가 안 나오는 것이 최악, 거부보다 결정적 교정) | 일치한다. v7 은 반복을 거부하지 않고 결정적으로 제거하며, 분량을 단독 실패 사유로 두지 않는다 |
| Wave 2 병렬 생성 | 큐는 메시지당 1장 순차, 리스·`chapters:{$size}` 불변식(`worker/yeongnyangi/repository.js`) | 1차 Wave 는 목차 순서로만 구현한다. 병렬은 측정 뒤 별도 RED 로 다룬다 |
| 장 제목 i18n 키 | v6 제목은 한국어 리터럴이고, 비한국어 제목은 모델이 쓴다. 영냥이 UI 사전은 ko·ja + 영어 폴백 | v7 매니페스트에 `titleKey` 를 둔다. 목차와 아직 저장되지 않은 장의 제목은 사전으로 그리고, 본문 제목은 모델이 구매 언어로 쓴다 |
| `sajuAdapter.ts`·`normalizeSaju.ts`·KASI prefetch 불변 | 세 곳 모두 영냥이 경로가 아니다 | 건드리지 않는다. 영냥이가 실제로 쓰는 엔진은 읽기 전용으로 두고, 파생 데이터는 새 래퍼 모듈에서만 만든다 |
| 기능 플래그로 즉시 롤백 | 운영 워커 텍스트 바인딩 128개 한도(`scripts/verify-worker-config-parity.mjs:90-95`) | 코드 상수 플래그(기본 OFF). 롤백은 활성화 커밋 revert + 승격이다. 즉시 롤백용 바인딩 자리가 필요하면 별도 RED 로 결정한다(선례 02560ce64) |
| 데스크톱 960px 레이아웃 유지 | 영냥이 리더에는 960px 규칙이 없다(`.reader` 1160px, `app/yeongnyangi/yeongnyangi.module.css:292`) | "현재 데스크톱 레이아웃 불변"으로 해석한다. 레이아웃 CSS 는 바꾸지 않는다 |

- **검색 범위(2026-09-28, `git grep`)**
  - `960`: `app/yeongnyangi` 에서는 이미지 크기와 폰트 unicode-range 만 나온다. 레이아웃 규칙은 0건이다.
  - `sajuAdapter|normalizeSaju|kasi`(대소문자 무시): `worker/yeongnyangi` 에서 import 는 0건이다. 이름은 `fortune/saju-runtime.mjs:51` 의 야자시 규칙 주석 한 곳에만 나온다.
  - `destiny-book-v7|chapter-v7`: 0건이라 새 이름이 충돌하지 않는다.

## 2026-10-01 인수인계 중심 흐름 → 한 세션 연속 작업(자동 압축 + 세션 상태 파일)

- **요청(원문)**: "현재 인수 인계 방식으로 하니까 너무 작업이 느린데 그냥 한 세션에서 계속 자동 압축하면서 한번에 끝까지 작업하도록 설정을 최적화해줄 계획을 세워줘"
- **충돌**: 절대 규칙 7("완료 세션은 검증→commit→push→인수인계")·코딩 원칙 12("컨텍스트 부족 전 인수인계")·예산 훅(100k `/clear` 권고 · 200k 인수인계 지시 · 300k 새 작업 금지)·메모리 3건이 자동 압축이 오기 전에 세션을 끊게 했다. 자동 압축은 이미 켜져 있었다 — 사용자 설정 autoCompactWindow 200k 라 약 187k 에서 돌고, 실측 6회 168k → 8~15k(회당 62~106초)였다. 그래서 200k·300k 구간은 사실상 실행되지 않았고, 느린 원인은 설정이 아니라 사람이 끼어드는 인계(문서 작성·/clear·재개 명령 붙여넣기·재검증)였다.
- **해소**: 인수인계가 지키던 두 축을 각각 대체했다. 요청당 컨텍스트 상한은 200k 창 자동 압축이, 기억 연속성은 `.claude/hooks/session-state.mjs`(SessionStart — 시작 때 상태 파일 경로 안내, 압축 뒤 본문 앞 6,000자와 git 브랜치·상태·로그 재주입)가 맡는다. `.claude/hooks/session-context-budget.mjs` 는 150k 에서 상태 파일 갱신만 알리고, 300k 는 압축이 안 돌 때의 안전망이다. `CLAUDE.md` 절대 규칙 7·코딩 원칙 12 를 연속 진행과 상태 파일로 바꾸고 압축 요약 지침(Compact Instructions)을 더했다.
- **좁아진 결정**: 위 2026-09-12 "인수인계 형식"(주제별 `docs/handoff/*.md` + done 즉시 삭제)은 유지한다. 다만 쓰는 때가 "사용자 요청 또는 외부 차단(승인 대기·과금·장애·사용자 결정 필요)으로 멈출 때"로 좁아졌다. 보고 형식(`AGENTS.md` 21행, `docs/context/delivery-and-ci.md` 전달 완료 규칙)은 그대로다.
- **같이 고친 곳**: `docs/context/coding-principles.md` 13항과 세션 경제 절, `docs/context/delivery-and-ci.md`(전달 완료 규칙 두 줄, `/clear` 줄), `docs/dev/SESSION_WORKFLOW.md`, `docs/CURRENT_DEV_BASELINE.md`(로드맵 "1 작업 = 1행"). 위 2026-09-04 항목의 "훅 테스트가 `/원칙 12/` 를 단언한다"는 이제 사실이 아니다 — `.claude/hooks/session-context-budget.test.mjs` 는 원칙 번호 대신 "어느 구간도 /clear·인수인계를 시키지 않는다"를 단언한다.
- **상태 파일 위치**: 세션마다 1개, gitignore 대상(.claude 아래 state 디렉터리, 파일명은 session_id 앞 8자). CI 체크아웃에 없는 경로라 이 문서와 `CLAUDE.md` 에는 백틱이나 링크로 쓰지 않는다 — `scripts/verify-doc-freshness.mjs` 참조 무결성 검사에 걸린다.
- **같은 날 고친 사실 드리프트**: `/` 는 다시 꿀꿀 운세다(`5687ea634`, 2026-09-30 — `app/page.js` 가 검색용 안내를 그리고 LegacyHomeEntry 가 브라우저를 `/ggulggul/` 로 보낸다). 영냥이는 `/yeongnyangi/` 다. 위 2026-09-24 절의 "`/` = 영냥이"는 그 커밋 전까지의 사실이다. `CLAUDE.md` 홈 문장과 `docs/CURRENT_DEV_BASELINE.md` 4절을 고쳤다.
- **검색 범위**: `docs/handoff/**`·`marketing/**`·`public/**` 밖 `git grep` — `원칙 12`, `/clear`(식별자 제외), `한 세션에 한`·`1 세션`·`세션 전환`. 남은 것은 역사 기록뿐이다(`docs/code-destiny-audit.md` 213행, 이 문서 122행, 예산 훅 머리 주석의 2026-08 근거). 이 문구들을 단언하는 테스트·검증기는 0건이다.
- **롤백**: `.claude/settings.json` 훅 등록 커밋을 먼저 되돌리고, 규칙 문서 커밋을 되돌리면 옛 흐름으로 돌아간다.

## 2026-10-01 컨셉·디자인 정본 신설과 디자인 규칙 충돌 8건

- **요청(원문)**: "운세 서비스를 만들고 있으니 컨셉이나 디자인 등에 대해서도 딱 최적이 되도록 코딩 최적화를 해주면 좋겠다". 사용자가 고른 범위는 "정본+규칙 정리"다 — 제품 코드는 바꾸지 않고, 하드코딩 색의 토큰 통합은 후속이다.
- **해소 원칙**: 코드 실물 > 가장 최근 문서. 새 정본 `docs/context/design-canon.md`(정체성·목소리·용어·토큰 지도·표면 규칙·검증 루프, 약 2k 토큰)를 만들고 `CLAUDE.md` 라우팅의 UI 줄을 "컨셉·디자인·UI — design-canon 먼저"로 바꿨다.
- **충돌 8건과 처리**
  1. `/` 의 정체 — 위 항목에서 정정했다.
  2. 영냥이 누락 — `PRODUCT.md`(브랜드 성격·디자인 원칙), `docs/context/design-and-ui.md` 3·15·39행, `docs/context/content-assets.md` 7·9행과 콘텐츠 보이스 절에 상담가 셋과 정본 링크를 넣었다. content-assets 7행이 가리키던 FloatingCharacter·TypewriterBubble 은 저장소에 더는 없다(docs/handoff 밖 0건).
  3. `dark:` — "병행 필수"(PRODUCT 35행 2026-07-09, design-and-ui 24행 2026-08-15)와 `DESIGN.md` §9 "새로 들이지 않는다"(2026-09-05, 모두 blame 날짜)가 충돌했다. 최신인 금지로 통일했다.
  4. 애니메이션 "Tailwind 만"(design-and-ui 22행) — 영냥이 CSS Modules·키프레임을 예외로 적었다.
  5. 테마 축 — `DESIGN.md` §9 끝에 영냥이 `--yn-*` 독립 팔레트 단락을 더하고, design-and-ui 39행 "App Router 는 네오 단일"에 영냥이 예외를 적었다. "4갈래" 표현은 `.impeccable/design.json` 129행이 같은 말을 써서 그대로 뒀다.
  6. 반경 — design-and-ui 11행 "3종"을 실물 6단(8·12·16·20·26·999px)으로 고쳤다. impeccable 감지 훅 캘리브레이션은 그대로다.
  7. 말투·장소명 — 말투 정본은 상담 프롬프트(`worker/yeongnyangi/prompts/persona/`)다. PRODUCT 의 "따뜻한 존댓말" 일괄 서술을 화자별(영냥이 반말, 연이·네오 존댓말, UI 해요체)로 바꿨다. 장소명은 둘 다 살아 있어 개명하지 않았다 — docs·marketing·마크다운 밖 git grep 파일 수: 운명의 찻집 98·꽃빛 상담실 1, 팩폭 전략실 9·별빛 전략실 4.
  8. design-and-ui 7행 "UI/UX 요청은 항상 impeccable 스킬을 사용" ↔ 프로젝트 설정 user-invocable-only(모델이 못 부름) — 다음 커밋에서 impeccable·audit·critique·polish 를 name-only 로 바꾼다.
- **승인된 가정**(계획 승인 때 확정): 캐릭터 대사는 그 캐릭터 말투, UI 크롬(버튼·안내·결제·법적 문구)은 해요체, 식별 이모지는 🌸·🦁 만.
- **뺀 것**: 계획 초안의 "정치 용어 금지"는 커밋된 근거 문서가 없어 정본에 넣지 않았다.
- **검색 범위**: `__tests__`·`scripts`·`.github` 에서 PRODUCT·DESIGN·design-and-ui·content-assets·design-canon 문장을 단언하는 테스트·검증기는 0건이다(주석 인용뿐). `scripts/measure-mobile-routes.mjs` 4행이 인용하는 design-and-ui 19행(인체공학)은 줄 위치를 유지했다.
- **롤백**: 이 커밋 하나를 되돌리면 된다.

## 2026-10-02 BASELINE 큐레이션 — 남은 홈 드리프트 1건과 낡은 실측

- Working Rule 3 이 `/` 홈 시작점으로 `app/yeongnyangi/_components/` 를 함께 가리켰다. `app/page.js` 는 영냥이 컴포넌트를 import 하지 않는다(실측) → `/` 는 `app/page.js`, 영냥이는 `app/yeongnyangi/` 로 나눴다.
- 워커 번들 실측을 23.9%(08-23) → 35.8%(10-01 main CI `01a6a2ecf`, gzip 3.58 MiB)로 갱신했다. 09-24 이후 공통 변경 2건뿐인 연간 타로를 현재 축에서 빼고, 커밋이 가장 많이 몰린 영냥이·연이·네오 상담방 축을 넣었다(연간 타로 작업 규칙은 Working Rule 5 에 남김).
- **롤백**: 이 커밋 하나를 되돌리면 된다.

## 2026-10-02 영냥이 체험가 배너 ↔ design-canon "결제 압박" 금지

- **충돌**: [design-canon](context/design-canon.md) 2절은 모든 화자에게 결제 압박을 금지한다. 2026-10-02 사용자 요청은 "정식 상담 오픈 전 선착순 1,000명 한정 체험 이벤트"로 지금 구매해야 한다는 느낌을 주라는 것이다.
- **해소**(사용자 명시 요청, 코딩 원칙 14): 예외는 `app/yeongnyangi/_components/LaunchOfferBanner.tsx` 배너와 가격 옆 `정식 오픈 예정가` 취소선 표기에만 둔다. 상담 본문·캐릭터 대사·결제창의 결제 압박 금지는 그대로다. 배너 안에서도 공포 조장, 가짜 마감('오늘만'·'마감 임박'), 남은 인원 카운트다운은 쓰지 않는다. 테스트 `__tests__/ui/yeongnyangi-launch-offer.test.mjs`의 BANNED가 이를 확인한다.
- **표시광고법**: 해당 금액에 판매한 적이 없으므로 '정가'라고 쓰지 않고 '정식 오픈 예정가'로만 쓴다. 선착순 1,000명은 자동으로 집계하지 않는다. 판매가 1,000건에 이르면 운영자가 `lib/brand/launch-offer.ts`의 `active`를 `false`로 바꿔 표기를 모두 내린다.
- **후기**: 영냥이 후기는 새로 만들지 않았다. 네오의 사람 1:1 상담·강의 실제 후기(`lib/brand/customer-reviews.mjs`)로 연결하고, 체험가 상담은 계산 엔진과 AI 해설로 제공된다는 고지를 붙였다. '10년 경력 명리학자'는 사주 계산 로직에 한정한다(`app/fusion-fortune/_lib/expert-labels.ts:27`).
- **롤백**: 배치 커밋과 데이터 커밋을 되돌리거나 `active:false`로 둔다.

## 2026-10-02 영냥이 말투 — 정본 반말 ↔ 코드의 존댓말 언어 지시

- **요청(원문)**: "영냥이 상담에서 생활 속 장면이라든지 말투가 영냥이 스럽지 않은 부분이 있는데 … 상담 말투도 직설적이면서도 결국 따뜻한 성품인 영냥이 말투로 상담하도록 개선해주면 좋겠다"
- **충돌**: design-canon §2 와 content-assets 콘텐츠 보이스는 영냥이를 반말로 정했다. 그런데 장 생성 요청의 ko 언어 계약(`lib/i18n/ai-locale.js` 101행, `[OUTPUT LANGUAGE — HIGHEST PRIORITY]`)이 "한국어 존댓말로 작성"을 시스템 앞·뒤와 domainRules 세 곳에 넣고, ko toneProfile 도 "honorific counseling"이었다. 영냥이 페르소나는 반말을 적지 않아 존댓말·보고서체가 이겼다.
- **해소**: 코드를 정본 문서에 맞췄다. `worker/yeongnyangi/fortune/reading-locale.ts` 의 `readingLanguageInstruction` 안에서만 ko 존댓말 문장을 "말투는 상담자 페르소나 지시를 따르십시오"로 치환하고, ko toneProfile 을 페르소나 기준으로 바꿨다. 영냥이 페르소나 v2 가 반말·직설(핵심 판단 먼저 → 이해 → 작은 행동, 응원은 한마디에)을 직접 적는다. 연이·네오는 페르소나에 존댓말이 적혀 있어 그대로다. 공유 지시 `buildOutputLanguageDirective` 는 테스트 밖 소스 13개 파일이 써서 고치지 않았다.
- **가드**: `__tests__/ui/yeongnyangi-persona.test.mjs` 가 ko 계약에 '존댓말로 작성'이 없고 페르소나 위임 문장이 있는지 단언한다. `ai-locale.js` 문구가 바뀌어 치환이 조용히 무효가 되면 실패한다(변이로 확인).
- **영향**: `yeongnyangi-reading-invariance` 123행 모두 requests 열만 바뀌었다. id·prepare·validated·manifests 는 그대로다. 검증기·분량 하한·스키마·섹션 지시는 바꾸지 않아 새 거부 조건은 없다.
- **롤백**: 이 커밋 하나를 되돌린다.

## 2026-10-02 영냥이 생활 속 장면 그림 — 장식 없는 독서면 ↔ 장면 그림, `<Image>` 규칙 ↔ 리더의 `<img>`

- **요청(원문)**: "영냥이 상담에서 생활 속 장면이라든지 … 그런 장면 등에 대해서도 고급스럽게 보일 수 있도록 어느정도 이미지 에셋을 직접 만들어서 몰입감 좋게 개선해주면 좋겠고"
- **충돌 1**: `docs/design/yeongnyangi-night.md` 는 결과를 "장식 없는 남색 독서면"으로 정했다. 사용자 요청이 더 최근이고 구체적이므로 예외 한 줄을 그 문서에 적었다. 생활 속 장면 소절에만, 부마다 한 장, 같은 그림은 리딩당 한 번이다(`sceneArt`, `app/yeongnyangi/_lib/reading-visuals.ts`).
- **충돌 2**: `docs/context/content-assets.md` 는 Next.js `<Image>` 를 쓰라고 한다. 결과 리더의 그림 컴포넌트(`app/yeongnyangi/_components/ReadingVisuals.tsx`)는 이미 `<img>` 5곳을 쓰고, `next.config.mjs` 는 `images.unoptimized: true` 다. 새 `SceneArt` 는 같은 파일의 실물 패턴(`width`·`height` 지정, `loading="lazy"`, `decoding="async"`)을 따랐다. 규칙과 실물의 차이는 이 기록으로 남기고 기존 5곳은 바꾸지 않았다.
- **범위**: 그림 8장(`public/assets/yeongnyangi/scenes/`). 계획한 9장 중 휴식(rest)은 만들지 않았다. 구매 가능한 상품×상담 종류 매니페스트 166개를 전수로 돌려 보니, 건강 부(v7)에는 장면 소절이 없고 v5/v6 에는 건강 theme 이 없어 한 번도 쓰이지 않았다. `__tests__/ui/yeongnyangi-reading-visuals.test.mjs` 가 출하한 그림마다 그것을 쓰는 매니페스트가 있는지 단언한다.

## 2026-10-02 연이 정원 팔레트 — 전역 Rose Crimson `#b31955` ↔ 요청 주색 `#B53660`

- **요청(원문 요지)**: 꿀꿀 운세를 "마음이 머무는 곳, 꽃돼지 연이의 운세 정원"으로 — 아이보리 `#FFF9F4`·표면 `#F8E4EA`·주색 `#B53660`·본문 `#402A38`, 라일락·절제된 금.
- **충돌**: DESIGN.md 의 연이 강조색은 `#b31955`(전역 `--cd-*`, App Router·다른 셸 화면 공용)다.
- **해소**: 새 값은 홈 블록 `.cdh` 의 `--cdh-*` 에만 적용하고 전역 토큰은 바꾸지 않았다. 둘 다 로즈 계열이라 Hue-Stays Rule 안이다. 요청의 금색은 표면 위 대비가 4.13:1 이라 글자용으로 `#7e6028`(4.81:1)로 어둡게 정했다. 정본 기록은 DESIGN.md "연이 정원 홈" 절.

## 2026-10-02 영냥이 말투 선택 — 정본 "영냥이는 반말" ↔ 존댓말 선택 요청

- **요청(원문)**: "존댓말 버전하고 원래 영냥이 버전하고 말투를 선택할 수 있도록 업데이트해줘 그럼 그리고 상담 로직 분석에 대해서도 문제가 있다면 정확하게 나오도록 개선해"
- **충돌**: design-canon §2 는 영냥이 말투를 반말로만 정했다. 사용자 요청이 더 최근이고 구체적이므로 정본 행에 "기본 반말, 한국어 주 상담 주문서에서 존댓말(해요체) 선택 가능"을 더했다.
- **해소**: 주문 본문 `voiceStyle`(banmal|honorific)을 `prepareFortune` 이 검증한다. 한국어·영냥이 주문(채팅 페르소나·영혼 상담 제외)의 'honorific' 만 지문·타로 의도 id·스냅샷에 들어간다. 그래서 기존 주문의 지문·불변 표는 그대로다. 가격·상품·`persona` 행 필드는 바뀌지 않는다. 존댓말 페르소나는 반말 문구에서 말투 줄과 예시 어미만 바꾼 파생본이며, 반말 문구는 바이트 동일하다.
- **가드**: `__tests__/ui/yeongnyangi-persona.test.mjs` — 존댓말 변형의 해요체·반말 금지·규칙 줄 동일성, 기본·잘못된 값·영어·채팅 주문의 지문 불변, honorific 의 지문·id 분리와 프롬프트가 페르소나 구간만 다름.
- **남은 것(범위 밖)**: 결과 화면 고정 문구의 영냥이 반말(`app/yeongnyangi/_lib/reading-chart-copy.ts`)은 존댓말을 골라도 반말이다. 영혼·질문하늘 상담에는 말투 선택이 없다.
- **롤백**: 이 커밋 하나를 되돌린다.

## 2026-10-02 사주 한난(조후) 계절 기본값 4단계 → 월지별 12단계, 대운 점수 이전 판정 복원

- **요청(원문)**: "양력 1991년 2월 20일 생은 약간 차가운 사주로 판정되어야해"(진시생, 사용자가 월별 12단계 계절 온도 선택) / "추가로 대운 판정도 잘못변경되었는데 원인 파악 후 이전 방식으로 정상적으로 개선해"
- **충돌 1**: 핸드오프는 `analyzeJohu` 본문 수정을 금지했다. 사용자 지시가 더 최근이고 구체적이므로 고쳤고 추출 런타임을 재생성했다. 월지 기본 온도: 子·丑 −4, 亥 −3, 戌 −2, 寅·酉 −1, 卯·申 +1, 辰 +2, 巳 +3, 午·未 +4(寅월 여한·申월 여열). 판정 문턱과 글자 온도는 그대로다.
- **충돌 2**: `docs/design/saju-daewun-interpretation-contract.md` 는 대운 점수에서 辛丁 고정 감점을 없애고 합화를 조건부로 했다(47030b73d). 사용자 지시로 점수만 이전 판정으로 되돌리고 그 계약 문서에 근거를 적었다. 관계 표시는 조건부 판정을 유지한다.

## 2026-10-04 점성술 결과 화면 재설계 — "기존 디자인을 참조하지 않으면서" ↔ CLAUDE.md "디자인은 design-canon 먼저"

- **요청(원문)**: "다른 세션에서 기존 디자인을 참조하지 않으면서 점성술 UI/UX를 더 고급스럽게 개선해줄 인수인계 문서를 만들어서 작업 가능하도록해줘 최고의 ui 디자이너로서 깔끔하면서 폰트까지도 보기 좋아야하며 …"
- **충돌**: CLAUDE.md 작업별 필독은 UI 작업 때 design-canon·design-and-ui 를 먼저 읽게 한다. 요청은 기존 디자인을 참조하지 말라고 한다.
- **해소**: "기존 디자인"은 지금 점성술 화면의 시각 실행으로 본다. 여기에는 네온·코스믹 스킨, 카드 모양, 인라인 스타일, `astro-*` 클래스가 들어간다. 다음 세션은 이것을 출발점으로 삼지 않는다. 새 `as-*` 클래스와 `--as-*` 색 토큰으로 새로 짓는다. 레포 공통 규칙은 그대로 따른다: DESIGN.md 간격·반경·모션·폭 토큰, 새 hex 는 토큰 선언에만, 대비, 탭 44px, 말투·확정 예언 금지, verifier 계약.
- **가드**: `scripts/verify-basic-fortune-library.mjs` 의 astro 단언은 그대로 둔다. 확인하는 것은 nav 5, `.astro-wheel-card`, 상담 요소, 빈 details 0, 비ko 제목 한글 0 이다.
- **남은 것(범위 밖)**: 상담 블록 4종과 `.astro-stellar-archive` 는 불변이다. 새 바탕과 어울리지 않으면 보고만 한다.
- **롤백**: 인수인계 문서 `docs/handoff/2026-10-04-astro-premium-redesign.md` §9 의 커밋 단위로 `git revert`.

## 2026-10-04 작명 v2 밝은 작명서 — design-canon "App Router 는 네오 단일(밤)" ↔ 밝은 톤 요청

- **요청(원문)**: "미해결 리스크부터 해결해주고 너무 어두운 톤이므로 밝게 개선해주면 좋겠다."
- **충돌**: design-canon 은 App Router 화면을 네오 밤 세계 하나로 정했다(`dark:`·prefers-color-scheme 금지, 단일 다크). 사용자 요청이 더 최근이고 구체적이며 작명 v2 화면에 한정된다.
- **해소**: 모드 전환이 아니라 화면 단위 표지 선택이다. 작명 v2(랜딩 `?naming_engine=v2` opt-in, v2 결과)일 때만 셸 전체가 연이 표지(아이보리 #fffaf7·플럼 잉크·로즈 크림슨, 금은 장식)로 바뀐다. 반쪽 전환은 없다. 색은 사설 변수 `--nm-*`(app/naming-ai/naming-tone.module.css)·`--nv2-*` 에만 두고 `--cd-*` 는 재선언하지 않는다. 밝은 값은 styles/theme-tokens.css 에 이미 있는 연이 값만 쓰며 새 hex 는 없다. v1·레거시 결과는 `.shell` 밤 값 그대로라 픽셀이 같다.
- **가드**: `__tests__/ui/paid-result-locale-copy.test.js`(v2 UI 한글 금지)와 headed 360/960 대비 실측(본문 4.5:1 이상)을 확인했다. 오행 글자색은 lib/five-element-colors.ts 를 건드리지 않고 namingV2Types.ts 가 칩 배경 대비 4.6:1 이상이 되도록 먹색으로 섞는다.
- **롤백**: Phase 6.6 밝은 톤 커밋(셸 톤·v2 팔레트·산수 그림)을 `git revert`.

## 2026-10-18 SEO 대표 홈 계약 정정

사용자가 승인한 검색 구조 재설계에 따라 `seo-and-adsense.md`의 2026-10-02 root301 서술을 현재 root200 계약으로 정정했다. `design-canon.md`의 두 카드만 남기는 2026-10-16 범위는 카드 유지+공개 탐색 추가로 갱신했다. 계산·결제·인증 정책은 이 변경의 대상이 아니다.

## 2026-10-25 공개 메인 밀도·예화 기준 변경

사용자가 이전의 긴 공개 홈보다 두 그림 카드 중심 입구를 선택했다. design-canon의 2026-10-18 상시 노출 순서를 대체하며, 서버 HTML의 콘텐츠와 링크는 삭제하지 않고 더 둘러보기로 접는다. 달빛 예화는 앞으로의 UI 기본 기준으로 DESIGN.md와 design-canon에 명시했다. 기존 영냥이 밤 팔레트와 정책 정본은 유지한다.

## 2026-11-14 인수인계 진행 상태 호환

사용자가 제공한 AGENTS 지침은 `status: in-progress`를 요구하지만 기존 프론트매터 검사는 `active`만 허용해 main CI 43547532590이 실패했다. 사용자 지침을 우선하여 in-progress를 허용하고 기존 active·blocked·done과 누락·오타 거절을 유지한다. 검사를 생략하지 않으며 self-test에 정상 호환과 오타 거절을 각각 둔다.

## 2026-11-18 스테이징 허용 계정 실호출 ↔ 절대 규칙 1 "과금 LLM 검증 금지, mock 기본"

- **요청(원문)**: "스테이징에서도 llm 기능이 운영과 동일하게 잘되도록해줘야할것 같다. 테스트를 제대로 못하고 운영 반영되어서 이런 문제가 반복되고 명시적으로 승인할때 운영 승격되도록해". 선택(AskUserQuestion): "허용 계정만 실호출 (추천)", "운영과 같은 키".
- **충돌**: 절대 규칙 1과 `worker/wrangler.staging.toml`의 잠금 ①은 스테이징을 키 없는 mock 전용으로 두었다. 그래서 운영과 같은 생성 경로를 승격 전에 볼 수 없었다.
- **해소**: 사용자 결정을 따른다. 운영과 같은 `GEMINIF_API_KEY`를 스테이징 워커에만 `--only-key`로 둘 수 있다. 시크릿 `STAGING_REAL_LLM_USER_IDS`에 있는 계정의 요청만 운영 LLM 플래그와 키를 받고, 나머지는 키를 가린 mock이다(`worker/lib/staging-real-llm.js`). mock 기본은 그대로다. 실호출 검증 실행은 여전히 회차마다 1회 승인이 필요하고, 원문을 전달해야 한다. 운영 승격은 명시적 1회 승인 때만 한다.
- **가드**: `__tests__/ui/staging-real-llm.test.mjs`, `npm run verify:staging-llm-mock`(허용 밖 mock, 허용 view의 Gemini 경로, 운영 no-op, toml LLM 변수 분류 fail-closed, 허용목록 `[vars]` 금지). 상세와 런북은 [ai-and-db](context/ai-and-db.md#스테이징-허용-계정-실호출-2026-11-18-사용자-결정).
- **롤백**: 즉시 차단은 스테이징 워커에서 `STAGING_REAL_LLM_USER_IDS` 또는 `GEMINIF_API_KEY`를 지우는 것이다(전원 mock). 코드는 `worker/index.js` 래핑 커밋을 `git revert`한다.

## 2026-11-18 사주 운 작용 판정(luck-dynamics)·십간 짝·조습 v2·용신법 ↔ yeongnyangi-ask "새로운 점수나 학파 판정을 추가하지 않는다"

- **요청(원문)**: "그리고 같은 금극목이더라도 신금은 갑목을 강하게 극하지 못하고 기토가 오히려 임수에게 해롭고 을목, 묘목, 진토, 축토 등은 습토이고 이런 판정을 통해서 조후 용신이라든지 여러가지 용신법에 대해서 라이트 사주 풀이에 대해서 나오도록해주고 실질적으로 용신 오행이 온다고해서 그 해가 좋은 것은 아니며, 어떻게 합, 충, 입묘 등이 되면서 좋아지고 나빠지는지 라이트 사주 풀이부터 서비스 전반에 좋은 품질로 적용되면 좋겠다 그리고 결제 이후에 제대로 전달이 되어야하고 쉽게 풀어서 알기 쉽게 전달해줘야해 너무 이론적으로 어려운 이야기를 하기 보다도 공감과 이해 그리고 성향풀이나 특정 시점의 운에서 잘맞아야한다." 조습 결정(원문): "목기운은 다 습하지만 인목, 갑목은 화가 있을때는 습한 정도가 약하게 판정해야하고 을, 묘목은 굉장히 습하다고 판정되어야한다. 수기운은 습과 한기이고 오화에도 약간의 습기가 있어 기토도 습토야 이런 지장간까지 고려해서 점수를 세밀하게 짜주도록해줘". 라이트 풀이의 연운 배지는 새 운 판정으로 바꾸고 `evalDaewun` 은 내부 참고 필드로 둔다(2026-11-18 결정).
- **충돌**: `docs/context/yeongnyangi-ask.md` 41행은 시기별 근거 투영에서 "새로운 점수나 학파 판정을 추가하지 않는다"고 정했다. 이번 요청은 십간 짝 강약, 지장간 가중 조습 점수, 조후·통관·병약 용신법, 운의 합·충·입묘 작용 점수를 새로 요구한다.
- **해소**: 사용자의 새 요청이 우선한다. 단, 새 판정은 덧붙이는 층으로만 둔다. `lib/saju/natal-core/stem-pairs.mjs`(stem-pairs-v1), `climate.mjs` 의 `climateV2`(climate-v2), natal-core 출력의 `yongsinMethods`(yongsin-methods-v1), `lib/saju/luck-dynamics.mjs`(luck-dynamics-v1)는 추가 필드·모듈이다. 기존 `analyzeClimate`·`yongshin`·강약·종격 출력과 저장 계약, 영냥이 ask 의 근거 투영(cycle-evidence)은 바꾸지 않는다. yeongnyangi-ask 41행은 기존 계산기 투영에 대한 규칙으로 계속 유효하다. `evalDaewun`/`evaluateDaewun` 점수식은 동결이며 새 판정에는 `legacyScore` 로 그대로 넘긴다. 라이트 렌더러·LLM 사실 빌더·프롬프트 연결은 이번 범위 밖이다.
- **가드**: `__tests__/ui/saju-stem-pairs.test.mjs`, `saju-climate-v2.test.mjs`(기존 analyzeClimate 해시 고정), `saju-yongsin-methods.test.mjs`(기존 natal-core 필드 해시 고정 + 런타임 병합 차이 픽스처), `saju-luck-dynamics.test.mjs`(합거·충·입묘 규칙 + 대표 6명식×10년 스냅숏), 기존 `saju-luck-rules`(8,640건 패리티)·`saju-tomb`·`saju-natal-core`.
- **롤백**: 각 층이 독립 커밋이다. 역순(luck-dynamics → yongsinMethods → climate v2 → stem-pairs)으로 `git revert` 하고, natal-core 를 되돌리면 `node scripts/build-saju-natal-core.mjs` 로 번들을 다시 만든 뒤 public 미러를 맞춘다.

## 2026-11-18 사주 운 판정의 LLM 연결(S15-6) ↔ 원칙 17 "분량·여유를 줄이지 않는다"·영냥이 등급별 용신 비공개

- **요청**: 위 항목의 사용자 원문 중 "라이트 사주 풀이부터 서비스 전반에 좋은 품질로 적용 … 결제 이후에 제대로 전달 … 쉽게 풀어서". 6개 유료 서비스(영냥이·인생의 책/총운·흑월·네오·연애 비책 V2·신년운세 v2)의 사주 입력에 `worker/lib/saju-luck-judgement.js` 판정(최종 용신·이유, 조습 v2 요약, 십간 짝, 장·질문이 다루는 대운·세운·월운만의 판정)과 공용 `SAJU_LUCK_JUDGEMENT_RULE` 을 붙였다. 기존 "용신 오행 일치" 신호는 판정으로 교체했다(신년 `buildMonthlyDomainSignals`·예방 판정).
- **충돌 1**: 입력이 늘면 영냥이 장 입력 목표 40k 토큰(실패 50k)에 닿아 기존 사실이 사다리에서 떨어질 수 있다. 원칙 17은 출력 토큰·분량·하한·게이트를 낮추지 않는다.
- **해소 1**: 출력 쪽은 바꾸지 않았다. 입력 사다리(`providers/input-budget.ts`)에서 새 판정이 가장 먼저 양보한다 — 이유 → 한 줄 요약 → 시기 행 → 판정 사실 전체(이때 전달 규칙도 함께 빠진다) 순서이며, 그다음에야 기존 FACT_LADDER 가 돈다. 실측(tuna-sim, mock): 전환기 고등어·연어 질문 장은 판정이 통째로 빠져 기존 monthlyLuck 을 지킨다. 모든 등급 완료, 최대 39,991 토큰.
- **충돌 2**: 영냥이는 참치(v7)·v6 프리미엄 등급 아래에서 용신 원소를 숨긴다(`PREMIUM_KEY`). 판정의 요약·이유는 용신 원소를 말한다.
- **해소 2**: 프리미엄 아래 등급은 조습 요약과 시기별 `{label, verdict}` 만 받고 `natal.yongsin`·요약·이유는 받지 않는다. v7 장부(ledger) id 는 바꾸지 않고 판정은 장부 뒤에서 덧붙이는 파생 사실이다.
- **동결 유지**: 연애 비책 V1·인생의 책 V1/V2·인생 총운 V2 프롬프트 해시는 그대로다.
- **가드**: `__tests__/ui/yeongnyangi-luck-judgement.test.mjs`·`yeongnyangi-question-input-budget.test.mjs`(판정 양보 순서), `saju-luck-judgement.test.mjs`, 서비스별 jest(`life-book-ai.sections`·`neo-operation-room.sections`·`love-secret-ai-prompt.gate`·`heukwol-basis-quality`·new-year). 영냥이 불변식 스냅숏은 requests·validated 열만 갱신했다(id·prepare·manifests 불변).
- **남은 범위 밖**: 연애 비책 달력의 용신 원소 일자 가점(`love-secret-ai-calendar.js`), 영냥이 `experience.ts` analyzePeriods 의 `strength.yongshin`, 정적 라이트 사주 풀이(`saju_lifetime_bundle`, 비 LLM), 무료·멸치 `shared/prompt.ts`.
- **롤백**: 서비스별 독립 커밋이므로 해당 커밋만 `git revert`. 영냥이 커밋을 되돌리면 불변식 스냅숏도 함께 돌아간다.

## 2026-11-20 사주 결과 상담 3카드 접힘 해제 ↔ 11-14 퍼널 정리(phase0-report F1)

- **충돌**: 2026-11-14(`3d16d50d0`)에 연애 비책·신년운세·초융합 카드를 닫힌 `<details class="cd-result-more">` 로 접어 사주 결과 다음 추천을 인생의 책 1장으로 줄였다. 2026-11-20 사용자가 "연애 비책 등 진입점이 사라졌다"며 복구를 요청했다.
- **해소**: 사용자 요청이 우선이다. `<details>`·`<summary>` 를 걷고 카드를 상시 노출한다. 카드 마크업·`data-action`·결제 진입·`data-cd-cross-sell="saju_result"` 계측과 마커 `cd-result-more-v20261114` 는 그대로다. 머리에 문구 없는 예화 구분선(`.cd-yehwa-divider`)만 얹었다(새 i18n 키 없음).
- **남은 위험**: F1 이 줄이려던 결과 화면 CTA 과다가 되돌아온다. 전환 영향은 별도 관찰한다.
- **롤백**: 이 변경의 커밋(`feat(saju): reopen the three consultation cards ...`) 하나를 `git revert`.

## 2026-11-21 마스터 모션(W4) ↔ "애니메이션은 넣지 않는다"(signature-masters 인수인계)·"Tailwind 만"(design-canon §7-4)

- **충돌**: 대표 상담 마스터 띠·소개장은 "애니메이션 없음"으로 만들었고, design-canon 은 App Router 애니메이션을 Tailwind 로만(영냥이 예외) 허용했다. 2026-11-21 사용자가 "각 전문가, 대표 상담에서 설정된 마스터들이 움직이거나 주변에 꽃이 휘날리는 효과를 주도록해줘 … 바로 안되더라도 후속으로 진행가능하도록" 요청했다.
- **해소**: 사용자 요청이 우선이다. 범위는 마스터 모션 래퍼(`app/components/master-motion/MasterMotion.tsx`)·ExpertCharacterStage·홈 `js/core/yehwa-home.mjs` 의 `mountMasterMotion` 으로 한정한다. transform·opacity 키프레임만, 꽃잎 8개 이하·pointer-events:none, 움직임 줄이기면 정지, 화면 안에서만 재생, JS 애니메이션 루프 없음. 다른 App Router 화면의 "Tailwind 만" 규칙은 그대로다.
- **남은 위험**: 저사양 기기 합성 비용(꽃잎은 화면 안 래퍼에서만 돈다). 후속 그림(`motion` 필드)이 들어오면 용량·디코딩 비용을 다시 잰다.
- **롤백**: `lib/master-motion/flags.mjs` 와 `js/core/yehwa-home.mjs` 의 `MASTER_MOTION_ENABLED` 를 false(끄면 감싸기 전과 같은 DOM) 또는 W4 커밋 `git revert`.

## 2026-11-21 무료 사주 비회원 결과(W2) ↔ 2026-09-29 결과 전 로그인 벽(signup-result-gate)·guided-step-flow-spec D12 "분리"

- **충돌**: 2026-09-29 무료 사주 결과를 로그인 뒤에만 보이게 했고(`docs/handoff/signup-result-gate-2026-09-29.md`), D12 는 해제를 별도 RED 로 분리했다. 2026-11-21 사용자가 AskUserQuestion 에서 "무료 결과만 비회원 (권장)"을 골랐다(로그인 없이 진행 요청, "서비스 기능에 회귀는 없어야해").
- **해소**: 사용자 결정이 우선이다. 범위는 정적 셸 무료 사주(`js/saju-engine.js` `ensureSajuResultSession`)의 로그인 벽만. 개인정보 동의 모달·저장·상세(유료) 풀이·결제·이용권 로그인 요구는 그대로다. 결과는 클라이언트 계산(서버 인증·DB 쓰기 없음)임을 확인했다. 비회원 결과 뒤 로그인 모달은 같은 입력 초안으로 같은 결과에 돌아온다.
- **남은 위험**: 회원가입 전환 감소, `fortune_login_required`(무료 사주) 발생이 거의 0, 코인·결제 401 내부 로그인 프롬프트(`_cdPromptLogin`)·AI 상담 `redirectToLoginForFortune` 은 결과 복귀 주소로 바뀌지 않는다.
- **롤백**: `js/saju-engine.js` 와 `lib/guided-flow/flags.mjs` 의 `FREE_RESULT_GUEST_ENABLED=false`(+ `npm run sync:public`, 동기 테스트가 두 값 일치를 강제) 또는 W2 커밋 `git revert`.

## 2026-11-21 메인 인기 TOP5(W3) ↔ design-canon §5 "`/` 에 상담 목록은 넣지 않는다"

- **충돌**: design-canon 은 루트 `/` 에 상담 목록을 두지 않고 상담 탐색은 `/ggulggul/` 에 모은다고 정했다. 2026-11-21 사용자가 "도화서원처럼 내 서비스의 메인 화면에도 실제 인기 순위 TOP5가 나오도록해주고" 요청했고, 같은 날 순위 기준으로 "최근 30일 실제 구매 수 (권장)" 를 골랐다.
- **해소**: 사용자 요청이 우선이다. 예외는 `app/components/PopularTop5.tsx`(HomeCardDeck 바로 아래) 한 구역, 다섯 줄로 한정한다. 순위는 `/api/popular-services`(ops_revenue_facts 읽기 전용 집계, 순위만 공개)에서 오고, 표본 3건 미만 자리는 운영진 추천으로 채우고 "추천" 꼬리표를 붙여 판매 순위와 구분한다(2026-11-22 사용자 결정: 모든 줄 1~5위 숫자 + 추천 꼬리표). API 가 실패하거나 3초 안에 답하지 않으면 전부 추천 꼬리표인 목록으로 자리를 지킨다. 그 밖의 상담 목록·제휴 광고 금지는 그대로다. `/ggulggul/` 에는 상황별 고르기 뒤에 같은 구역을 넣는다.
- **남은 위험**: (11-22 갱신) 자리와 스켈레톤은 `/` SSR·`/ggulggul/` 생성기가 미리 그리고 정적 CSS(styles/popular-top5.css)를 쓰므로 늦은 삽입은 없다. 모듈을 아예 못 그리면 `/` 에서만 자리가 접힌다. 스테이징 DB 에 구매 사실이 없으면 다섯 자리가 모두 "추천"이다.
- **롤백**: `js/core/popular-top5.mjs` 의 `POPULAR_TOP5_ENABLED` 를 false(구역·요청 모두 사라짐) 또는 W3 커밋 `git revert`.

## 2026-11-22 달빛 연화당 참배 개편 요청 "안 쓰게 된 코드는 _graveyard/ 로 격리" ↔ reference-basics.md:38 "죽은 코드는 격리하지 말고 지운다"

- **충돌**: 참배 개편 요청문은 안 쓰게 된 코드를 `_graveyard/` 로 옮겨 보관하라고 했다. 저장소 규칙(docs/context/reference-basics.md:38, CLAUDE.md 코딩 원칙 9)은 격리 대신 소스·테스트·verify 3면 grep 뒤 별도 커밋으로 삭제하게 한다.
- **해소**: 저장소 규칙을 따랐다(승인 계획 2026-11-22 §4). Phase 4 에 deletion-auditor 로 3면 감사를 했고 결과는 "삭제 대상 없음"이다. 기존 `Space.tsx` 는 `_ritual/MoonlitEntry.tsx:3` 이 쓰고 테스트 4곳이 단언하며, 새 export 약 80개·i18n 99키·CSS 클래스 76개 모두 소비처가 있다. `_graveyard/` 는 만들지 않았다.
- **남은 위험**: 없음. 나중에 Space 기능을 걷어낼 때도 같은 3면 감사 뒤 별도 커밋으로 지운다.
- **롤백**: 해당 없음(삭제·격리 변경 없음).

## 2026-11-22 달빛 연화당 참배 개편 요청 "기능 브랜치·PR 로 진행" ↔ CLAUDE.md 2026-09-12 "main 직접 커밋, 브랜치·PR 없음"

- **충돌**: 요청문은 기능 브랜치를 만들고 PR 로 머지하는 흐름을 전제했다. 저장소 계약은 브랜치·PR 을 폐지하고 main 에 작은 커밋을 올리게 한다(동시 세션이 있으면 `scripts/create-safe-worktree.ps1` 워크트리에서 작업하고 PR 없이 main 에 직접 머지).
- **해소**: 저장소 계약을 따랐다. 공유 체크아웃에 다른 세션 미커밋이 있어 워크트리 `wt/moonlit-ritual-20261122-030358` 에서 Phase 별 작은 Conventional Commit 으로 작업했고, PR 은 만들지 않는다. main 머지·push·워크트리 배수는 메인 세션이 한다.
- **남은 위험**: 워크트리 머지 직후 미러가 다시 낡을 수 있다(머지 뒤 `npm run sync:public` 재실행).
- **롤백**: Phase 별 커밋 `git revert`. 참배만 끄려면 `_ritual/MoonlitEntry.tsx` 분기를 Space 고정으로, 전체는 `MOONLIT_LOTUS_ENABLED`.

## 2026-11-22 꿀꿀 고급화(G) "도화서원처럼 고급스럽게"(명조·남색 버튼·4:5 포스터) ↔ design-canon 서체·팔레트·그림 비율

- **충돌**: 참고 사이트의 기법은 명조 제목, 남색 주 버튼, 4:5 포스터다. design-canon 은 다음을 고정한다.
  - 제목·서비스명은 주아체다(2026-11-09 사용자 승인, `--font-serif` 도 display 로 매핑).
  - 꿀꿀·연이는 핑크 계열이고 네오는 퍼플 달빛이다. 새 색은 토큰으로만 쓴다.
  - 카탈로그 그림은 3:2, 진입 그림은 16:9 이고 세로로 자르지 않는다.
- **해소**: 캐논이 우선이다. 기법만 옮긴다.
  - 서체: 명조는 쓰지 않는다. 진입 `entry()` 제목의 MaruBuri 는 캐논 위반이어서 `--font-display` 로 바꿨다.
  - 주 버튼: 남색 대신 연이 딥 플럼(`--cd-cta-primary-bg`·`--fc-dark`)에 이중 금테(테두리 + 3px 띄운 1px 금선)를 둔다.
  - 배너 밤 표면: 하드코딩 hex 를 `--cd-yehwa-night*`·`-champagne`·`-pearl*` 토큰으로 옮겼다(두 블록). 연이는 딥 플럼, 네오는 기존 남보라 값을 그대로 쓴다.
  - 4:5 포스터는 적용하지 않는다. 대신 hover -3px·그림 1.04배(transform 만, 움직임 줄이기면 없음)와 금 1px 소제목 장식선을 쓴다.
  - 크림 그라데이션 위 글: 밝은 진입 장면만 크림 단색 판 위 잉크 글자로 바꿨다(데스크톱에서 판이 늘어나 그라데이션이면 위아래 색이 갈렸다). `/ggulggul/` 카드 글 영역은 어두운 테마라 그라데이션이 회보라 띠가 되어 대비가 3.4–3.7:1 로 떨어졌으므로 되돌렸다(실측, visual-checker).
- **남은 위험**: `fortune-consultation-entry.css` 의 `.fc-master-reading` 제목 MaruBuri(결과 화면)는 G 범위 밖이라 그대로 두었다(후속 보고).
- **롤백**: G 커밋을 `git revert` 하고 `npm run sync:public`.

## 2026-11-22 영냥이 밤꽃(H) "움직이면서 동적인 효과" ↔ docs/design/yeongnyangi-night.md:9 "캐릭터를 눌렀을 때의 짧은 반응만 유지"

- **충돌**: 영냥이 디자인 캐논은 움직임을 캐릭터 탭 반응으로 한정했다. 2026-11-22 사용자가 "영냥이도 어느정도 움직이면서 동적인 효과를 줘야해"라고 배경 움직임을 요청했다.
- **해소**: 사용자 요청이 우선이다. 범위는 `/yeongnyangi/` 히어로와 `/yeongnyangi/room/` 그림 안의 `NightBloomMotion` 한 층이다.
  - 금빛 별가루(MasterPetals yeongnyangi sm, 3개)와 아이보리→금 꽃잎(4개)을 쓴다.
  - transform·opacity 만 움직이고, 초당 약 9~22px 로 느리게 떨어진다.
  - 보일 때·탭 활성일 때만 재생한다(`useSpritePlaybackGate` + `MASTER_MOTION_ENABLED`).
  - reduced motion 이면 층을 숨긴다.
  - 정적 장식은 연꽃 라인아트 1종이다. 목련은 세 번 그렸지만 모두 튤립으로 읽혀 넣지 않았다.
  - 분홍은 쓰지 않는다.
- **남은 위험**: 모바일 히어로는 사진에 이미 매화가 그려져 있어 연꽃을 숨기고 모션만 둔다. 방 380px 미만도 캡션과 붙어 연꽃을 숨긴다.
- **롤백**: H 화면 커밋을 `git revert`. 모션만 끄려면 `lib/master-motion/flags.mjs` 의 `MASTER_MOTION_ENABLED`(F 스프라이트와 함께 꺼진다).

## 2026-12-06 SEO 문서의 "최소 1800자" 본문 게이트 ↔ scripts/verify-adsense-readiness.mjs 에 그 검사가 없음

- **충돌**: `docs/context/seo-and-adsense.md:10` 은 광고 불가·색인 가능 라우트에 `verifyBlockedIndexableSitemapRouteQuality` 가 렌더 텍스트 최소 1800자를 요구하고, 임계값은 같은 파일 상단 `minimumBlockedIndexableVisibleTextLength` 상수라고 적는다. 코드에는 그 상수가 없다(`git grep minimumBlockedIndexableVisibleTextLength -- scripts/verify-adsense-readiness.mjs` 0건).
  - 함수는 남아 있지만(`scripts/verify-adsense-readiness.mjs:1491`) `getVisibleText` 결과를 쓰지 않고 `assertPublisherBody` 만 부른다. 길이 단언이 없다.
  - 파일에 남은 1800 은 `adsenseContentFingerprintLength`(`:46`)뿐이고, 본문 지문을 자르는 길이라 최소 분량과 무관하다.
  - 상수와 길이 단언 두 곳은 `b1e6b84c0d`(2026-09-09 fix(adsense): correct editorial review and ad criteria)에서 지워졌다.
- **해소**: 미해소. 기록만 한다(2026-12-06 서비스 완성 Phase 7 은 문서 분류 전용이라 규칙 문서와 검증기를 고치지 않았다). 그때까지 코드가 정본이다 — 1,800자를 지금 강제되는 게이트로 전제하지 않는다. 문서를 코드에 맞출지 검사를 되살릴지는 소유자 결정이다.
- **남은 위험**: 같은 전제가 주석 세 곳에도 남아 있다 — `app/saju-fpti/page.tsx:57`, `scripts/audit-content-headroom.mjs:5`, `scripts/verify-indexable-prose-depth.mjs:7`. 얕은 색인 페이지가 이 게이트에 걸릴 것이라고 믿고 작업하면 그대로 통과한다.

## 2026-12-06 docs/purchase-journey/README.md 의 작업 브랜치·초안 PR·검증 스크립트 ↔ main 에 없음

- **충돌**: `docs/purchase-journey/README.md:9`·`:11`·`:100`·`:101` 은 작업 위치를 브랜치 `codex/purchase-journey` 와 초안 PR #1858 로 적고 다음 할 일을 "PR 상태 확인"으로 둔다. `:21` 은 실제 팝업을 `node scripts/verify-feature-popup-journey.mjs` 로 검증한다고 적는다.
  - PR #1858 은 2026-09-08 에 머지됐다(`gh pr view 1858` 로 확인). 브랜치는 origin 에 없고 로컬 참조만 남았으며(마지막 커밋 `28bbd07750`, 2026-09-09) main 에 없는 커밋이 6개 있다.
  - 그 스크립트(`scripts/` 아래 `verify-feature-popup-journey.mjs`)는 `1f37e3634f`(2026-09-09)로 들어왔다가 `b64003fb54`(2026-11-04 chore(scripts): 호출처 없는 일회성 화면 검증 스크립트 삭제)로 지워졌다. `docs/purchase-journey/IMPLEMENTATION.md` 도 같은 스크립트를 가리킨다.
  - 브랜치·PR 절차 자체가 2026-09-12 에 폐지됐다.
- **해소**: 미해소. 기록만 한다. main 에 남은 것은 `scripts/build-purchase-journey-review.mjs`·`scripts/verify-purchase-journey-review.mjs`(목업 인벤토리)뿐이고 실제 팝업 여정 검증기는 없다. 이 README 의 브랜치·PR·스크립트 안내는 과거 기록으로 읽는다.
- **남은 위험**: README 를 따라 검증 명령을 실행하면 파일이 없어 실패한다. 로컬 브랜치의 미머지 커밋 6개가 버려도 되는 것인지는 확인하지 않았다(다른 세션 소유).

## 2026-12-10 공용 홈 `/` 랜딩 v5 "명리학자가 만든 서비스 강조·후기·운세별 리포트" ↔ design-canon §5 "루트 `/` 에 상담 목록은 넣지 않는다"

- **충돌**: `docs/context/design-canon.md` §5(루트 `/` 행)는 `/` 를 카드 두 장의 진입 화면으로 두고 "제휴 광고·상담 목록·앱 하단 메뉴는 넣지 않는다"고 한다(예외는 TOP5 다섯 줄). 사용자 요청(2026-12-10)은 `/` 를 랜딩으로 바꿔 명리학자 기록·만든 사람·실제 후기·연이는 넓게/영냥이는 깊게·운세별 리포트 구성(목차·표/차트·예시 문장·보관함)을 카드 앞에 두라는 것이다. 요청 원문: "대통령 운명도 적중한 명리학자가 만든 서비스라는 것을 강조하는 방향으로 랜딩페이지를 만들어주고 … 승인하면 운영에 반영해", 승인 "승인할게 운영에 반영해", 추가 "좀 더 상세페이지처럼 각 운세별 결과에 대한 디테일함을 보여주도록해줘 하나의 리포트처럼 가능하고 보관함에서 볼 수 있다는 것도 추가해줘".
- **해소**: 사용자 요청이 우선한다. `/` 웹 분기만 바꿨다(`app/components/HomeLandingSections.tsx`, `app/page.js`). 카드 두 장·직접 링크·꽃빛/달빛 색·도움말/정책·TOP5 는 유지하고, 카드 아래 순서(신뢰 한 줄 → 달빛 연화당 → TOP5 → 위젯)도 그대로다. 리포트 구역은 구매 버튼·가격 목록이 아니라 각 상세 페이지로 가는 구성 안내이며, 앱 분기(IS_APP_BUILD)는 바꾸지 않았다. 문구 원칙: 대통령 기록은 정본 표현 '미리 짚은'만 쓰고 '적중'은 쓰지 않는다(`lib/marketing/trust-record.mjs`). design-canon §5 에 이 예외를 한 줄로 적었다.
- **남은 위험**: 홈 첫 HTML 이 길어져 글리프·CSS 축소분이 늘었다(perf:lcp-budget 전후 비교는 인수인계 문서 `docs/handoff/home-landing-v5-2026-12-10.md`). PDF 표·차트 보강(B단계)은 후속이며 홈은 "결과 화면" 표·차트만 말한다.
- **롤백**: 랜딩 커밋 `git revert`. 카드 구역 문구·스타일 커밋과 분리돼 있다.

## 2026-12-11 꿀꿀 홈 카테고리 7개 ↔ docs/design/concern-first-ux.md "고민 입구 3개"

- **충돌**: concern-first-ux.md(2026-10-07)는 홈의 주 행동을 '내 고민 상담하기'로 두고, 고민 입구를 3개로 정했다. 2026-12-11 사용자 지시는 "기존 나쁜 디자인을 참조하지 말고 새롭게 만들라 … 가능하면 업계 표준으로"였고, 그에 따른 기획안(같은 날 승인)은 1차 카테고리를 7개로 정했다(today·love·work·flow·self·ask·family).
- **해소**: 2026-12-11 승인이 최신이라 우선한다. 정본은 `lib/marketing/home-categories.mjs` 이고 `HOME_CONCERN_GROUPS` 는 여기서 파생한다. 옛 해시 `#services/<purpose>` 는 `legacyPurposes` 로 해당 카테고리에 연결된다. concern-first-ux.md 맨 위에 "2026-12 대체" 표기를 달았다. 감사 기록은 `docs/design/ggulggul-ux-reorg-audit-2026-12.md` 다.
- **남은 위험**: 고민 토픽 `future` 의 카드가 0개다(8e3c5fe41a 부터 있던 데이터 공백).
- **롤백**: `68ff26a1db`(정본)와 `bd5c9970a4`(홈)를 `git revert` 하고 `npm run sync:public` 을 돌린다.

## 2026-12-11 꿀꿀 홈 첫 화면 카테고리 4×2 ↔ docs/design/ggulggul-illustrated-home.md "여섯 운세 3×2 바로가기"

- **충돌**: ggulggul-illustrated-home.md 의 FIRST VIEWPORT 는 히어로 아래 여섯 운세 3열 2행 바로가기다. 새 홈은 히어로 아래에 카테고리 7개와 '전체' 타일을 4×2 로 둔다.
- **해소**: 2026-12-11 승인 기획안이 우선한다. 여섯 체계(사주·타로·자미두수·숙요·베다·점성술)는 '무료로 바로 시작'(`#cdhStart`) 레일로 옮겼다. 360px 첫 화면에 히어로·카테고리 격자·'무료로 바로 시작' 머리가 들어온다(visual-checker 확인). 디자인 문서 맨 위에 "2026-12 대체" 표기를 달았다.
- **남은 위험**: 그 문서의 히어로 계약(나눔명조 700, 금빛 두 CTA)은 이미 주아체 결정(아래 항목)과 이번 CTA 1개 결정으로 실제와 다르다. 대표 덱 6장이라는 기술도 코드(4장)와 맞지 않는다.
- **롤백**: `bd5c9970a4` 를 `git revert` 하고 `npm run sync:public` 을 돌린다.

## 2026-12-11 꿀꿀 홈 섹션 순서 ↔ __tests__/ui/home-service-separation.test.cjs:16 고정 순서

- **충돌**: 섹션 순서 테스트가 옛 홈 순서를 고정하고 있었다. 이 테스트의 `:24`(`.yh-featured-grid > article` 12≠4)는 변경 전부터 실패하고 있었다.
- **해소**: 새 순서(히어로 → 카테고리 → 무료로 바로 시작 → 대표 상담 → 카테고리 섹션 → 이야기 → 후기·도움 → 이용권 → 푸터)로 테스트를 같은 커밋에서 고쳤다. 대표 상담 `<article>` 4개 계약은 유지했다. 이 커밋에서 선행 실패도 해소됐다.
- **남은 위험**: 없음(테스트가 새 순서를 고정한다).
- **롤백**: 홈 커밋과 같이 되돌린다.

## 2026-12-11 꿀꿀 히어로 CTA "나에게 맞는 상담 찾기" → "무료로 내 사주 보기"

- **충돌**: 옛 히어로의 주 행동은 상담 찾기(finder)였다. ggulggul-illustrated-home.md 는 금빛 CTA 두 개를 적었다.
- **해소**: 2026-12-11 승인 기획안대로 골드 채움 CTA 는 홈 전체에서 히어로의 "무료로 내 사주 보기" 1개(56px)뿐이다. 나머지 행동은 보조·삼차 버튼이다. `#homeFinder` id 는 카탈로그 검색 래퍼에 유지했고, 해시 회귀에서 올바른 칩이 열리는 것을 확인했다.
- **남은 위험**: 상담 찾기 진입은 카테고리 '전체' 타일과 카탈로그 검색으로 옮겨 갔다. 첫 화면 전환율 변화는 측정하지 않았다.
- **롤백**: `bd5c9970a4` 를 `git revert` 한다.

## 2026-12-11 DESIGN.md:432 "제목은 명조" ↔ design-canon:87 "주아체"

- **충돌**: DESIGN.md 는 제목을 명조로 적고, design-canon 은 제목·서비스명을 주아체(`--font-display`)로 고정한다.
- **해소**: 2026-11-09 사용자 승인(주아체)이 최신이라 design-canon 을 따른다. 새 키트(`styles/ggulggul-kit.css`)의 카드 이름은 `--font-display` 다. 2026-11-22 항목과 같은 판단이다.
- **남은 위험**: DESIGN.md 본문은 고치지 않았다. DESIGN.md·design-canon 이 적은 `theme-tokens.css` 행 번호도 실제와 50행 이상 어긋난다(보고만).
- **롤백**: 해당 없음(문서 판단).

## 2026-12-12 메인 `/` 「달빛 예화」 히어로·카드 뽑기 요청 ↔ 저장소 규칙

- **충돌 1 — 적중 문구**: 요청 eyebrow "…운명을 시점과 방식까지 적중한 명리학자"는 2026-11-15 결정("시점만 말한다")과 `__tests__/ui/trust-record-line.test.mjs` 금지어, 근거 페이지 본문("방식은 다르다")과 어긋난다. **해소**: 사용자 결정(2026-12-12, 계획 질문 답) "기존 승인 문구 유지" — `trustRecordCopy.full` 앞부분을 그대로 쓴다. 새 문구 모듈에는 기록 문구를 두지 않는다.
- **충돌 2 — "모든 문자열 i18n 키" ↔ 웹 홈은 한국어 리터럴, 런타임 사전은 ko 를 건너뜀**: **해소**: 새 문구는 키 이름을 단 `lib/marketing/home-draw-copy.mjs` 한 곳에서만 읽고 컴포넌트에는 한글 리터럴을 두지 않는다(`__tests__/ui/moon-card-draw.test.mjs` 가 확인). 런타임 사전에는 넣지 않는다.
- **충돌 3 — `_graveyard/` 격리 ↔ reference-basics.md:38 "죽은 코드는 지운다"**: **해소**: 저장소 규칙(2026-11-22 선례와 같음). 히어로의 두 줄 목록(`.ways`)·"카드 고르러 가기" 앵커와 그 CSS 는 소스·테스트·verify 참조가 없음을 확인하고 삭제했다. `_graveyard/` 는 만들지 않았다.
- **충돌 4 — 브랜치 기반 작업 ↔ main 직접·PR 금지**: **해소**: 루트 체크아웃에 다른 세션 미커밋이 있어 `wt/home-moon-draw-*` 워크트리에서 작업하고 PR 없이 main 에 ff 로 올린다.
- **충돌 5 — "primary action immediately"(service-entry-scenes 테스트, 11-24) ↔ 2초 뽑기 연출**: **해소**: 카드는 서버 HTML 에서 실제 `<a href>` 이고(JS 없거나 실패하면 바로 이동), 수식키 클릭은 기본 동작을 지킨다. 연출은 점진 향상이다. 기존 테스트 단언은 바꾸지 않았다.
- **충돌 6 — "히어로 카드 이미지 priority"**: 첫 화면은 뒷면(CSS·SVG)이라 앞면 그림이 보이지 않는다. **해소**: 앞면은 `loading=lazy`·`fetchpriority=low`, LCP 후보는 H1 텍스트로 유지한다.

## 2026-12-22 진입 `/` ↔ 꿀꿀 `/ggulggul/` 역할 겹침 → 진입=브랜드 관문, 탐색은 꽃정원

- **요청 원문**: "지금 서비스 진입화면하고 꿀꿀운세하고 너무 겹치는데 연이의 꽃정원과 영냥이 서비스 두개의 컨셉과 잘 부합이 되도록 타이트 사주를 참조하면서도 내 서비스의 특색에 맞게 고급스럽게 개선해서 서비스에 반영해줘". 사용자 답(같은 날): 진입=브랜드 관문, 톤=밤하늘+금빛 절제.
- **충돌 — design-canon:60 예외 2(2026-12-10 랜딩) ↔ 실제 `/` 맨 위의 ExploreHome 카탈로그(필터·추천·전체 목록)**: 정본은 탐색을 `/ggulggul/` 몫으로 두는데 `/` 첫 화면이 같은 탐색을 반복했다. **해소**: 웹 `/` 는 `ExploreHome gate` 로 카탈로그·필터를 첫 화면에서 빼고, 히어로에 기록 한 줄 → H1 → 두 공간 카드 → 검색 한 칸을 둔다. 후기·만든 사람은 `<details>` 밖으로 꺼낸다. 검색 탭 `/#search` 는 필터와 전체 목록을 그대로 보인다. 앱 빌드는 바뀌지 않는다.
- **적중 문구**: 요청 2의 "대통령 운명 적중"은 2026-12-12 해소(충돌 1)를 따른다. 기록 문구는 `lib/marketing/trust-record.mjs` 승인 정본 그대로 쓰고 위치와 크기로만 부각한다.
- **타이트사주 참조 범위**: `docs/prompts/2026-12-22-master-ip-charm.md:135` "구조만 배운다". 고민 검색·공간 배지 구조만 가져오고 말투·과장·그림체는 가져오지 않는다.
- **SEO**: `/` title·description·canonical·hreflang 그대로, H1 문구만 "연이와 영냥이에게 내 고민을 물어보세요"로 바뀌었다(H1 1개 유지). 검색 결과 링크는 `/ggulggul/?q=` 이며 canonical 은 쿼리 없는 `/ggulggul/` 그대로다.

## 2026-12-24 진입 `/` 첫 화면 순서(예외 3, 2026-12-22) ↔ 포스터·주 버튼·가격 줄

- **요청 원문**: "UI/UX를 청월당이나 타이트 사주처럼 고급스럽게 입력폼부터 해달라는 작업한것 맞지? 그렇게 변한걸 모르겠어 메인 진입화면부터 어느정도 마케팅적으로 만들어주면 좋겠다", 이어서 "응 지금 main 그대로 운영 배포하고 홈 개편 시작해줘".
- **충돌**: design-canon:60 예외 3 과 `__tests__/ui/moonrise.test.mjs` 는 오프닝 버튼 → 기록 → H1 → 카드 순서를 고정했고, 첫 화면에 주 버튼·가격이 없었다(390 실측: H1 310px, 카드 506px, 버튼·가격 0).
- **해소**: 기록 한 줄(승인 문구 그대로)은 맨 위에 남기고, 그 아래 포스터(오프닝은 포스터 모서리 칩) → H1 → 무료 `/today/` 버튼 하나 → 가격 한 줄을 둔다. 테스트는 기록 근거 링크 → 오프닝 → H1 → 카드 순서로 바꿨다. 고지 문구는 카드 바로 아래(히어로 안)로 옮겼다. 가격 숫자는 문구에 적지 않고 `oneQuestionProducts()` core 값을 끼운다(CMS 문구 가격 금지 유지).
- **SEO**: title·description·canonical·hreflang·H1 문구 그대로. 포스터 `<img>` 에 대체 텍스트를 달았다. 새 내부 링크 `/today/`(색인 대상)뿐이다.

## 2026-12-24 입력폼 단계 제목 명조 ↔ 2026-11-09 "제목은 주아체"

- **요청 원문**: "UI/UX를 청월당이나 타이트 사주처럼 고급스럽게 입력폼부터 해달라는 작업한것 맞지? 그렇게 변한걸 모르겠어", 이어서 "응 운영 배포하고 입력폼도 고급스럽게 해줘".
- **충돌**: design-canon 은 제목을 주아체로 고정한다(2026-11-09). 개편 전 판정(390·1440)에서 둥근 굵은 제목과 겹친 테두리 4겹이 가장 큰 원인이었다(고급 4/3점).
- **해소**: 단계형 입력(`app/components/guided-flow/guided-flow.module.css` `.flow:lang(ko) .title`)의 단계 제목만 명조로 바꾼다. 이미 전역으로 불러오는 `CodeDestinySerifKR` 이라 새 글꼴 요청은 없다. 시작 화면 제목·버튼·결과·다른 화면은 주아체 그대로다. 단계 안쪽 테두리를 지우고 데스크톱 패널은 얇은 선 하나로 둔다. 대비 검사(`scripts/design/verify-guided-flow-contrast.cjs`)는 두 브랜드 모두 통과했다.
- **SEO**: 영향 없음(문구·제목 태그·링크 그대로, CSS 만).
- **롤백**: 이 커밋 하나를 `git revert`.

## 2026-12-23 진입 카드 "무한 반복 애니메이션 금지"(2026-12-14) ↔ 메인 모션 F(2026-12-22 승인)

- **충돌**: `app/components/moon-card-draw.module.css` 머리말과 `__tests__/ui/moon-card-draw.test.mjs` 가 진입 카드의 `infinite` 를 전면 금지했는데, discovery-ux 계획 F(2026-12-22 사용자 승인 "UI·이미지·문구·검색·상세·모션 변경")는 숨쉬기·꽃잎·시차를 요구한다.
- **해소**: 금지의 뜻(늘 도는 움직임 없음)은 유지한다. 반복 숨쉬기는 `MoonCardDraw` 가 `useSpritePlaybackGate`(화면 밖·숨은 탭·축소 모션)·`requestIdleCallback`·saveData·deviceMemory≤2 를 통과했을 때만 붙이는 `.draw[data-motion="on"]` 아래에만 둔다. 테스트는 게이트 밖 `infinite` 를 계속 막고, 축소 모션 해제 규칙과 게이트 사용을 단언한다. 꽃잎은 MasterPetals(sm, 3장)로 연이 카드 안에만.

## 2026-12-23 상담 목소리 규칙 2·10 "모든 마스터 같은 흐름" ↔ 마스터별 흐름(2026-12-22 사용자 결정)

- **충돌**: `docs/context/consultation-voice.md` 규칙 2(흐름)·10(확신과 신비로움)은 모든 마스터에 같은 흐름과 분위기 줄(`presence()`)을 두었는데, 2026-12-22 사용자 결정은 "안전규칙은 공통, 흐름은 마스터별"이고 네오는 "존댓말+끝 한 줄 츤데레"다. 2026-12-23 사용자 승인: "나머지도 모두 승인할테니까 진행시켜줘". 유료 실검증은 승인되지 않았다.
- **해소**: 안전선·성향 먼저 공감·결과 면책 금지·실천 표는 공통으로 두고, 첫 문장·장 안의 전개 순서·상징만 마스터별로 `lib/brand/master-personas.mjs` 에서 정한다. 마스터별 플래그 `MASTER_PERSONA_V1_<MASTER>` 는 기본 꺼짐이고, 꺼지면 프롬프트가 바이트 단위로 같다(`__tests__/worker/master-personas.test.js`). 유료 실검증 전에는 운영에서 켜지 않는다.
- **남은 충돌(보고만)**: 신년운세 네오(`NEO_NEW_YEAR_PERSONA_KO`·`new-year-counsel.js` register 'haera')와 작전실 네오(`neoRegisterDrift` 완결성 검사)는 해라체로 고정돼 있어 마스터 결을 입히지 않았다. 존댓말 전환은 검사기 변경을 포함한 별도 작업이다. 무성 원작어 목록 `MUSUNG_LORE` 에 "깃털"이 있어, 무성의 마지막 걸음은 낱말 없이 "가볍게 들 수 있는 실천 하나"로만 적는다.

## 2026-12-26 진입 `/` "전체 목록·추천 묶음을 두지 않는다"(예외 3, 2026-12-22) ↔ 질문 진열대

- 충돌: design-canon 예외 3은 `/` 첫 화면에 추천 묶음을 두지 않는다고 정했다. 2026-12-26 사용자 지시서는 두 화면에 질문 진열대를 넣고, 이 규칙보다 우선한다고 명시했다.
- 해소: `/` 에는 질문 카드 네 장과 "모두 보기" 링크만 두고, 전체 질문과 고민 버튼(전체·연애·결혼·돈·나)은 `/ggulggul/` 에만 둔다. "진입 화면과 꿀꿀운세가 겹친다"는 2026-12-22 결정의 취지를 지킨다.
- 판매 상태: 서버가 그리는 카드는 언제나 지금 살 수 있는 기존 상담 네 장이다. `/api/concept-consult/status` 가 열린 상품을 알려 주고 그 상품 화면이 배포에 있을 때만 질문형 상담으로 바꾼다. 응답이 없거나 앱이면 그대로 둔다.
- 같은 지시에서 정한 가격: 질문형 상담 8종은 모두 5,000원이다(2026-12-26 추가 지시 "모두 5천원"). 지시서 안의 가격표보다 우선한다.

## 2026-12-27 큰 제목 명조 ↔ 2026-11-09 "제목은 주아체"

- 충돌: design-canon 은 제목·서비스명을 주아체로 고정하고, 단계형 입력 제목만 명조로 예외를 뒀다(2026-12-24).
- 해소: 사용자가 2026-12-27 큰 제목을 명조로, 둥근 글꼴은 로고와 말풍선에만 쓰기로 정했다. 한 번에 바꾸지 않고 고치는 화면부터 옮긴다. 첫 적용은 `/saju/free/` 의 시작·결과 화면이다.
- 같은 날 무료 사주의 확인 단계를 없앴다. guided-step-flow-spec 의 D1 예외 행에 적었다. 다른 단계형 흐름은 그대로다.
