# Current Dev Baseline

Last curated: `2026-12-21`

## Curation Rules

1. This document is the only time-sensitive working summary for current development.
2. Keep only repo facts that are directly useful for the current working tree and the active service roadmap.
3. Prefer current code, current tests, and root operating docs over historical audits or generated reports.
4. Exclude these paths from default reference unless the user explicitly asks for them:
   `.claude/worktrees/**`, `.codex-worktrees/**`, `.cleanup/**`, `reports/**`
5. If a detail is no longer actionable for current development, remove it here and keep it only as historical evidence elsewhere when needed.

## Active Sources

- Rule source of truth: `CLAUDE.md` + `docs/context/*.md` (`AGENTS.md` 는 거기로 보내는 Codex 진입점일 뿐이다 — 2026-08-28)
- Current working summary: `docs/CURRENT_DEV_BASELINE.md`
- Active roadmap (session order): `docs/handoff/competitiveness-roadmap-20260923.md`
- Project operating context: `CLAUDE.md`
- Conflict and exception log: `docs/CONTEXT_AUDIT.md`
- Structure references: `docs/SERVICE_STRUCTURE.md`, `docs/FEATURE_MAP.md`, `docs/ROUTE_MAP.md`
- Risk and platform references: `docs/PAYMENT_AND_ACCESS.md`, `docs/LLM_AND_AI_POLICY.md`, `docs/DEPLOYMENT_AND_INFRA.md`, `docs/DEBUGGING_GUIDE.md`

## Current Focus

### 관리자 상담 결과 검수 · 2026-12-21

- [검수 지침](context/result-review.md)과 [검수함 운영 안내](admin-cms/admin-user-guide-ko.md)를 함께 참조한다. 구매 상세와 저장 결과는 `worker/lib/review-reading.js`의 같은 판단을 사용한다. 전문용어를 추가할 때는 식별정보와 겹치는 사례를 포함해 `__tests__/ui/review-domain-terms.test.mjs`와 `__tests__/ui/review-second-pass.test.mjs`를 실행한다.
- [운영 검증](admin-cms/deployment-verification.md)에서 11종의 저장 결과가 2차 가림 후 부분 표시됐다. 보류 중이거나 판본이 일치하지 않는 수동 검토 기록은 계속 비공개다. 부분 본문 표시만으로 검수·복구 완료를 처리하지 않는다. 고객 화면 대조와 격리 구매 복구는 [회귀 검사표](admin-cms/regression-test-report.md)의 미검증 항목을 따른다.
- 아래 12월 6일 미완료 작업 분류는 당시 조사 결과다. 고객 주문이나 발행 상태를 처리하기 전에 최신 코드와 운영 이력을 대조한다.

### Open handoff triage — 2026-12-06

`status: done` 이 아닌 인수인계 161건을 코드·이력과 대조했다(2026-12-06, 읽기 전용 · 끝남 39 · 유효 96 · 무효 26). 근거와 전체 표는 [`docs/ux-audit/2026-12-06-open-handoff-triage.md`](ux-audit/2026-12-06-open-handoff-triage.md)에 있다. 결제·유료 전달·구매 여정에서 아직 유효한 것은 다음과 같다 — 선차감 취소가 차감분을 되돌리지 않음(`docs/handoff/paid-deduct-without-delivery-2026-09-07.md` F3), 생성 실패 때 결제 증빙 claim 미해제와 27항목 재판정(`docs/handoff/paid-access-followups-20261017.md`), PG 결제 완료인데 만료로 남은 이용권 주문 5건 보정(`docs/handoff/pass-grant-recovery.md`, 운영 DB 쓰기 승인 대기), 흑월 3판 production dispatch 보류(`docs/handoff/heukwol-v3-reliability-2026-12-03.md`), 9월 미완 연애 비책 8세션 운영 읽기 감사(`docs/handoff/2026-09-19-master-love-codex-partial-chapters.md`), 강등 완료된 초융합 주문의 빠진 장 재생성 경로(`docs/handoff/fusion-v2-home-followups-20261017.md`), 사주 계산 수정 전 유료 결과 정정 발행(`docs/handoff/saju-calculation-fix-20260930.md`), 손금 결제 복귀 보관소(`docs/handoff/paid-resume-wiring-fortune-tea-house.md`), Play 환불 회수 중간 실패(`docs/handoff/2026-10-10-birth-scope-unlock-followups.md` P1-1), Play Console SKU 미등록 3건(`docs/handoff/2026-11-04-pass-flat-pricing-release.md` · `docs/handoff/2026-11-04-saju-permanent-bundle.md` · `docs/handoff/premium-repricing-followups-20261012.md`). 이 단락은 분류 결과만 옮긴 것이며 각 항목의 운영 상태를 다시 조회한 것은 아니다.

### 2026-12-28 앱인토스 신규 판매 개시 준비

- 사용자 요청("다 판매하도록해줘")으로 `lib/toss-release.mjs`의 `NEW_PURCHASES_AVAILABLE`을 켰다. 대상은 콘솔에 등록된 6개 상품뿐이며 근거는 `PAYMENT_POLICY.md`의 2026-12-28 절이다. 아래 2026-11-16 기록의 신규 판매 차단 문장은 당시 상태다.
- 여는 순서는 서버 배포 → 새 앱 검토·출시 → 콘솔 노출 ON, 닫는 순서는 콘솔 노출 OFF → 스위치 커밋 되돌리기 → 서버 배포다. 마의상법 심층 관상은 이 스위치와 별개라서 서버까지 닫으려면 `lib/toss-mayi-sale.mjs`의 `MAYI_LISTING.approved`도 `false`로 바꾼다.

### Latest verified delivery — 2026-11-16 (앱인토스 범위)

- 앱인토스 진입은 `apps/toss/src/main.tsx` → `AppEntry.tsx` → `App.tsx`이며 네이티브 서비스는 `worker/toss/`에서 처리한다. 현재 출시 승인 범위는 무료 기능·기존 구매 기록이다. `lib/toss-release.mjs`의 서비스 활성화와 신규 판매 차단을 유지한다.
- QR21 `20261116-21`(AIT 소스 `324b95f47`)은 콘솔 재확인 시 검토 중이다. 검토 취소·재제출·신규 판매·실결제를 하지 않으며, 승인 후 같은 범위의 공개 출시는 이미 사용자 승인을 받았다. 현재 승인·검증 정본: [출시 후보 기록](toss/launch-candidate-20261116.md).
- 후속 저장 안내 수정 `543a13020`의 main CI [43762290829](https://github.com/rei1237/codedestiny/actions/runs/43762290829)와 최신 main `ac1ed9a3c`의 CI [43764040772](https://github.com/rei1237/codedestiny/actions/runs/43764040772)는 성공했다. 후속 소스가 검토 중 AIT나 운영 Worker에 자동 포함되는 것은 아니다.
- 이번 큐레이션은 실행 계약·토스 출시 상태·관련 소스를 대조한 범위다. 아래 날짜가 붙은 타 서비스 실측·운영 기록은 당시 근거이며 이번에 다시 검증한 것으로 취급하지 않는다.

### Weekly recipe content — 2026-11-23

- 이번 큐레이션은 요리 데이터·목록/상세의 공용 렌더링·이미지·사이트맵만 대조했다. 다른 기능의 과거 실측과 운영 상태를 재검증한 것은 아니다.
- `lib/lifestyle/recipes-week-20261123.mjs`에 목·화·토·금·수 각 1개씩 추가해 총 36개다. 각 메뉴는 2인분 계량, 네 단계와 연이 안내, 대체 재료·알레르기·보관 정보를 제공하며 기존 HTML/Recipe JSON-LD/내부 링크 경로를 재사용한다.
- 새 2D 이미지 5개는 실제 1200×800 WebP(215,826~292,602 bytes)다. 생성 프롬프트·참조·원본·인코딩 검증은 `public/images/five-elements/provenance-20261123.json`에 기록했다. 단계 그림은 기존 연이 자산을 재사용한다.
- 기존 요리 테스트 3건 통과, 사이트맵 생성 1,111 URL. 공용 요리 데이터와 관련 링크 변경에 따라 기존 요리 경로의 서명/lastmod도 생성기가 함께 갱신한다. 이번 예약에서는 운영 승격이나 검색엔진 제출을 하지 않는다. 제작·소스 반영과 실제 공개를 구분한다.

### Prior verified recipe delivery — 2026-11-16

- 이번 검토는 공개 요리 페이지, 홈 진입, 전달 계약을 현재 코드와 대조한 범위다. 아래 날짜가 있는 과거 실측은 당시 기록이다.
- 공개 레시피 정본은 `lib/lifestyle/recipes.mjs`다. `app/recipes/page.jsx` 목록과 `app/recipes/[slug]/page.jsx` 상세가 이를 사용하고, 같은 데이터에서 Recipe 구조화 데이터를 만든다. 상세는 로그인·결제 없이 읽을 수 있다.
- 11월 16일 주간 레시피 5개는 `lib/lifestyle/recipes-week-20261116.mjs`에 있으며 기존 26개와 합해 31개다. 대표 그림은 실제 1200×800 WebP이며 `public/images/five-elements/provenance-20261116.json`에 생성 출처를 기록했다. 관련 테스트 3건과 사이트맵 1,086 URL 검사가 통과했고, 이번 운영 승격은 사용자 요청에 따라 별도 진행한다.
- 이전 원석·영냥이 요리 운영 릴리스 `60669352ac59249aa6c335b64651b208fdaffcce`는 [43425100481](https://github.com/rei1237/codedestiny/actions/runs/43425100481)에서 성공했다. main 반영과 운영 공개 여부는 각각 확인한다.

### Prior verified delivery — 2026-11-01

- SNULIFE 검수 코드·정식 코드 분리의 정본은 `worker/lib/snulife-code.js`, `worker/lib/snu-campus.js`다. 정식 1,000계정 모집은 게시일 확정 전 비활성이다. 검수는 별도 최대 3계정이며 기존 수량·수령 권리와 결제 정책을 보존한다.
- 운영 릴리스 `4d58f3dc58e66bfd04dc265bf9dbf7392cab1c81`: 공식 CI [41209939007](https://github.com/rei1237/codedestiny/actions/runs/41209939007) 440 suites / 7,210 tests 성공, 공식 운영 [41213033014](https://github.com/rei1237/codedestiny/actions/runs/41213033014)에서 Worker·Pages SHA 일치 확인. 전용 계정의 검수 해금·재로그인·접근 조회 검증 후 제휴 검토 메일 1회 발송 완료. 상세는 [전달 기록](handoff/yeoni-activation-snu-2026-10-31.md).
- 11월 1일 당시 후속 작업은 `/snu/`의 서체·정보 순서·공용 내비 및 쿠키 안내 겹침 개선이었다. 해당 기록과 이후 진행 상황은 관련 전달 문서에서 확인한다.

### 1. Billing, access, and pass safety

- Source files: `worker/routes/billing.js`, `worker/routes/payments.js`, `worker/lib/paid-feature-registry.js`, `worker/lib/billing-policy.js`, `worker/lib/profile-limits.js`, `worker/lib/payment-refund.js`
- Why it matters now: current work keeps touching purchase entry, pass coverage, entitlement repair, and access-policy enforcement. Server policy remains the final authority.

### 2. Session, profile, and points state consistency

- Source files: `app/_lib/auth-client.ts`, `app/_lib/auth-store.ts`, `app/_lib/user-session-cache.ts`, `app/_lib/consultationResultPolling.ts`, `js/destiny-profile.js`, `app/points/PointsClient.tsx`, `app/points/history/PointHistoryClient.tsx`, `worker/lib/auth.js`, `worker/lib/db.js`
- Why it matters now: sign-in state, profile hydration, points history, and client/server state repair are still active regression areas.
- Profile card CRUD lives only in the static shell (`js/destiny-profile.js`, mirrored to `public/js/`). The React `/me` duplicate was removed; `/points` and `/points/history` own subscription and payment history, and the mobile "마이" tab routes to the shell via `/?action=dpOpenList` (`app/_lib/mobile-tabs.ts`; `LegacyHomeEntry` carries the query on to `/ggulggul/`).

### 3. 영냥이 달빛 점술방 + 연이·네오 상담방 (2026-10-02 — 09-24 이후 커밋이 가장 많이 몰린 축)

- Source files: `app/yeongnyangi/`, `worker/yeongnyangi/`, `app/fortune-chat/`, `worker/routes/fortune-chat-consultations.js`
- 질문 근거·단계별 구현 규칙의 정본은 [docs/context/yeongnyangi-ask.md](context/yeongnyangi-ask.md)다. 상담방(`/fortune-chat/`)은 영냥이의 결제·이용권·복구 경로(`worker/yeongnyangi/`)를 함께 쓴다 — 결제창·이용권 차감 전에 상담을 먼저 잡고(claim), 산출물 없이 끝나면 이용권·월정석을 되돌린다.
- 상담방 생성·활성화는 `ENABLE_FORTUNE_CHAT_CONSULTATIONS` 가 켜진 곳에서만 된다. 2026-10-11(`7ef040653`)부터 스테이징과 프로덕션(`worker/wrangler.toml` `[vars]`) 모두 켜져 있다 — 프로덕션 반영 시점은 사람이 실행하는 운영 승격을 따른다 → [docs/handoff/fortune-chat-engine-unification-2026-10-01.md](handoff/fortune-chat-engine-unification-2026-10-01.md)
- 자미두수 7단계 강약 정본 표: S1~S5 완료, S0 은 사용자 캡처 대기 → [docs/handoff/2026-10-01-ziwei-strength-consultation.md](handoff/2026-10-01-ziwei-strength-consultation.md)

### 4. Static shell and runtime sync

- Source files: `index.html`, `js/core/index-inline-runtime.js`, `js/core/uiBindings.js`
- Why it matters now: `index.html` owns `/ggulggul/` and the legacy locale shells. `app/page.js` owns the public `/` home with service cards and content discovery. `LegacyHomeEntry` handles legacy deep links and standalone PWA entry. Yeongnyangi lives at `/yeongnyangi/` (`app/yeongnyangi/`). Keep generated shell mirrors in sync with their source.

### 5. main 단독 전달 안전장치

> 🔴 **2026-09-12 개정 (이전 제목: PR-based delivery safety).** 아래는 요약이며 **계약 정본은 [docs/context/delivery-and-ci.md](context/delivery-and-ci.md) 하나다** — 여기에 상세를 복제하지 않는다(중복이 곧 다음 드리프트다).

- Source files: `docs/context/delivery-and-ci.md`, `scripts/lib/change-risk.mjs`, `scripts/lib/production-deploy-guard.mjs`, `.github/workflows/pr-ci.yml`, `.github/workflows/cloudflare-pages-deploy.yml`
- 🔴 **2026-09-12 전환으로 브랜치·PR 단계가 없어졌다**(2026-08-20 컷오버 커밋 `80d3660c1` 의 스테이징 구조는 그대로). 흐름: **main 직접 수정 → 최소 검증 → 커밋 → (안정 시점에) push → main CI 1회 → 그 SHA 가 스테이징(`staging.code-destiny.com`, DB 분리)에 자동 배포.** 프로덕션(`code-destiny.com`)은 사람이 `workflow_dispatch(mode=production)` 을 수동 실행해야 승격된다 — main HEAD 보다 뒤처져 있는 것이 정상 상태다. 일일 운세 재발행만 예외로 프로덕션을 직접 건드린다.
- `main` 직접 push 는 이제 허용된다(룰셋 `main-protection` 에서 `pull_request`·`required_status_checks` 제거, `deletion`·`non_fast_forward` 유지). 로컬 프로덕션 배포는 여전히 `production-deploy-guard.mjs` 가 막는다 — 로컬에 남는 것은 `deploy:check`(업로드 없음)·`deploy:preview`(흐름 밖 도구)·`deploy:smoke` 뿐이다.
- 안전장치는 격리가 아니라 **작은 커밋과 빠른 롤백**이다. 커밋은 복구 지점, push 는 배포 지점. 회귀는 덧대지 말고 되돌린다(미커밋은 `git reset --hard HEAD`, 나쁜 커밋은 그 커밋만).
- main CI 강도는 변경 경로가 정한다(`fast` / `standard` / `critical`). 판정 정본은 `scripts/lib/change-risk.mjs` 하나이며, `deepRequired`(인증·결제·DB 스키마·배포 파이프라인)는 `level` 과 무관하게 전체 회귀를 강제한다.
- 여러 세션이 같은 main 체크아웃을 공유하므로 **쓰는 세션은 한 번에 하나**다. 둘 이상이면 두 번째부터 워크트리(`scripts/create-safe-worktree.ps1`)에서 일하고 main 에 직접 합친다. 내 것이 아닌 미커밋 변경은 보존하고 커밋에 섞지 않는다.

### 6. SEO 와 서비스 안정성 (2026-08-14 — 새 우선 축)

기능은 충분히 만들었다. 앞으로의 작업 축은 **색인·크롤 가능성**과 **실패했을 때 사용자에게 보이는 것**이다. 아래는 진입점 기록이며 **해결책은 적지 않는다** — 각 항목은 착수 시점에 실측하고 결정한다.

**SEO — 자동으로 지켜지는 것과 아닌 것**

- 🔴 **SEO 게이트 목록의 정본은 워크플로 파일이다 — 여기서 개수를 세지 않는다**(예전 "둘뿐"·"넷"이 매번 낡았다). 2026-10-02 재확인 기준 push 를 막는 것: `pr-ci.yml`(main push 마다 — `verify:sitemap-drift`·`verify:seo-heading-integrity`·`verify:internal-link-depth`·`verify:editor-notes` 등) · postbuild 의 `verify-adsense-readiness`(라우트별 렌더 텍스트 분량 + 사이트맵 라우트의 유입 링크) · 배포 워크플로의 `verify:sitemap`. 다시 셀 때: `grep -n -i -E "adsense|sitemap|seo" .github/workflows/*.yml scripts/run-postbuild.mjs`.
- `seo:check`(프로덕션 URL 200 확인, 매일) · `seo:audit --crawl-sitemap`(매월)은 2026-09-08(`6f6493c91`)부터 `seo-operations.yml` 예약 실행이다 — push 를 막지 않는 운영 감시다. `verify:seo-entity-registry` 는 아직 어느 워크플로에도 없고 `scripts/verify-guard-wiring.mjs` 에서 "수동"으로 선언돼 있다. 배선은 게이트 추가이므로 사용자 승인 사항이다.
- **`scripts/seo-audit.mjs` 의 색인 대상 정본은 배열이 아니라 사이트맵이다** (2026-08-14 에 전환됨, 2026-08-15 재확인). 예전에는 하드코딩 목록이 판정을 지배해 **이슈 11건 중 10건이 거짓**이었고, 그래서 목록을 고치는 대신 사이트맵에서 유도하도록 바꿨다. 남은 `seedIndexablePaths`는 **판정 기준이 아니라** ①사이트맵을 못 읽었을 때의 폴백 ②사이트맵과 어긋나면 이슈로 신고해 목록이 다시 썩지 않게 하는 장치다. 🔴 그 seed 를 "색인 대상 정본"으로 다시 취급하지 말 것.
- 라우트를 추가할 때는 `canLoadAdsense()` 기준 게재 가능 여부에 따라 sitemap self-canonical 정합과 최소 렌더 텍스트 분량이 배포를 막는다는 점을 먼저 본다(CLAUDE.md "SEO 콘텐츠 게이트" 절).

**안정성 — 지금 가장 얇은 곳**

- **워커 번들: 예산의 35.8%**(gzip 3.58 MiB / **10 MiB**, 2026-10-01 main CI `01a6a2ecf` 실측 — 08-23 의 2.39 MiB 에서 +1.19 MiB. 무료 플랜 한도 3 MiB 는 이미 넘었다). 🔴 **예산은 유료 플랜 한도 10 MiB 다** — 예전 서술의 "3 MiB · 78.7%"는 무료 플랜 기준이라 폐기했다(정본은 `scripts/verify-worker-size-budget.mjs` 의 `CF_PAID_LIMIT_BYTES`). `worker/` 에 무언가 더하기 전에 `npm run build:worker && npm run verify:worker-size` 로 다시 잰다(가드는 예산의 90% 부터 경고).
  - `worker/wrangler.toml` 의 `minify = true` 는 켜 둔 채로 둔다 — 끄면 gzip 이 즉시 크게 늘어난다(2026-08 실측: 2.39 → 2.9 MiB 대).
  - **다음에 여유가 마르면 볼 곳** (2026-08-14 gzip 한계 기여도 실측): `lib/tarot` 343 KB · `mongoose` 196 KB · `mongodb` 178 KB · `lunar-javascript` 111 KB · `swisseph.wasm` 252 KB. 🔴 **raw 크기로 고르지 말 것** — `@mongodb-js/saslprep` 은 raw 553 KB 인데 gzip 기여는 6 KB 다(반복 유니코드 테이블). 예산이 gzip 이므로 순위가 완전히 뒤바뀐다.
- 가드 무결성 7건(G-1~G-7)은 모두 조치됐다. 재발 방지는 `verify:guard-wiring`(배선 누락 fail-closed)과 `verify:auth-changed-coverage`(리스너 전수 발견)가 맡는다 — 이 둘을 약화시키는 변경은 하지 않는다.
- 머지된 작업이 스테이징에 도달하지 못하는 조용한 실패는 `landing-watchdog.yml` 이 이슈 하나로 모은다(스택 PR 좌초 · 릴리스 런 취소 · 드리프트). 🔴 2026-08-20 컷오버 이후 감시 대상은 **스테이징**이다 — 프로덕션은 정상적으로 뒤처져 있으므로 프로덕션 기준으로 보면 영구 red 이슈가 된다.

### 7. LLM 토큰 사용량 (2026-08-15 — 사용자 지시로 착수)

방침은 **출력 분량(결제 계약) 유지, 낭비만 제거**다. 분량 상수(`SAJU_AI_MIN_RESULT_CHARS` 등)는 건드리지 않는다.

- **입력이 출력보다 비싼 기능이 있다.** 사주 AI 상담 1건은 LLM 5회 × 각 10만자 = 입력 50만자인데 출력은 15,200자였다. 최적화 판단은 출력 단가($2.5/1M)만 보지 말고 **총량**으로 한다.
- 계측은 이미 있다 — `lib/llm-client.ts` 의 `[llm token_usage]` 로그를 `scripts/report-llm-token-usage.mjs` 가 라우트별로 집계한다(`cacheHit`·`duplicateBlocked`·`providerCallCount`·`cachedContentTokenCount` 포함). **전후 동일 방식 재실행이 이 스크립트의 설계 용도다.**
- 🔴 **캐시를 새로 배선할 때는 `cache.minChars` 를 함께 준다.** `withLLMCache` 의 저장 조건은 `!truncated` 뿐이라, 잘리지 않았지만 분량 미달인 응답이 TTL 30일 동안 굳는다. 실패 후 재생성이 같은 키에서 같은 미달을 다시 받는다. 직전 시도가 실패였으면 `skipRead` 도 함께(쓰기는 유지 — 성공한 재생성이 스스로 덮어쓴다).
- 🔴 **사주 그룹 프롬프트의 배열 순서(`worker/routes/fortune.js` `buildSajuAISectionPrompt`)는 불변 접두사 → 가변 접미사다.** Gemini 암묵 캐싱은 공통 **접두사**에만 걸린다. 뒤집으면 6만자가 정가로 돌아간다.
- 숙요 궁합의 서버측 중복 생성 창은 2026-08-15 #652(`eab74c949`)로 닫혔다(`generationLease` + 낡은 `generating` 판정, `__tests__/worker/sukuyo-compatibility-ai.duplicate-generation.test.js`).
- 🟡 **차단**: 프롬프트 JSON 덤프를 섹션이 쓰는 만큼만 싣기(사주 기준 남은 덤프 47,105자). 사주 5그룹에 `evidenceRefs` 선언이 없어 명리 도메인 설계 결정이 먼저이고, **모델이 보는 정보를 줄이는** 작업이라 위험도가 가장 높다 → [`docs/handoff/llm-prompt-json-slicing.md`](handoff/llm-prompt-json-slicing.md)
- 🟡 **남은 개별 항목**은 로드맵 S18 이 맡는다 → [`docs/handoff/llm-optimization-leftovers.md`](handoff/llm-optimization-leftovers.md): F(palm-vision·animal-totem 캐시, 적중률 실측 뒤 결정). 완료 — palm-vision `capTokens` 10650 정합(2026-10-03 `9ddd2ea18`) · 숙요 `attempts`·`capTokens` 정합(`63b7bc03e`) · Gemini 네이티브 `responseSchema` 전환(`f26f2f432`) · 토큰 집계 사각지대 2곳(mindscan·love-reading) 집계 연결 — `lib/tarot/token-usage.mjs`(`3a9a0378d`)
- 🔴 **Gemini 월 지출 한도 = 유료 생성 전면 중단이다.** 2026-10-17 한도 도달로 영냥이 결제 2건이 생성 실패 → 20분 자동 환불됐고 운영자 알림은 0건이었다. 이제 429 "spending cap"(·403 billing)은 `GEMINI_SPEND_CAP`(`GEMINI_BILLING_DISABLED`)로 분류돼 재시도하지 않고, `worker/lib/provider-outage-alert.js` 가 운영자 알림 1회(60분마다 재알림, 10분 크론이 미전달분 재발송·복구 추정 알림)를 보낸다. 영냥이 보류 감사 `detail` 에도 원인 코드가 남는다. 20분 환불 정책은 그대로다. 사전 경보: 모든 Gemini 응답의 토큰·추정 USD 가 `LlmUsage`(일·기능·모델 행 + 월 합계 행)에 쌓이고, 10분 크론이 월 누적을 `GEMINI_MONTHLY_BUDGET_USD` 의 50·80·95%와 비교해 1회씩 알린다(미설정이면 경보만 끔). 단가는 `lib/gemini-tariffs.mjs`(검토일 표기) — 공식 단가가 바뀌면 함께 고친다. 기능별 지출 순위는 `LlmUsage` 일 행을 `service` 로 묶어 본다.
- 🔴 **thinking 토큰은 이미 전역 OFF다**(`lib/llm-client.ts` 의 `resolveThinkingBudget` — 미지정 = 0, 옵트인 호출자 0건). 여기서 더 아낄 것이 없으니 다시 조사하지 말 것.

### 8. 경쟁력 로드맵 — 측정 정합 → 모수 확대 → 공유 루프 → 속도 → 비용 (2026-09-23 — 현재 최우선 축)

- 세션 순서와 진행 상태의 정본은 [`docs/handoff/competitiveness-roadmap-20260923.md`](handoff/competitiveness-roadmap-20260923.md) 하나다(1 작업 = 1행) — 여기에 행별 상세를 복제하지 않는다. 병목은 전환율이 아니라 **모수**라서 전환 UI 는 실제 결함 제거만 한다.
- 2026-08-30 성장 계획([`docs/handoff/growth-plan-2026-08-30.md`](handoff/growth-plan-2026-08-30.md))은 선행 기록이다. 그 기간의 "PR 머지마다 프로덕션 승격 위임"은 PR 폐지(2026-09-12)로 대상이 없어졌다 — 운영 승격은 명시적인 1회 승인 때만 한다.

## Working Rules For Current Tasks

1. Start with this file only for what is current right now. If it drifts, update it instead of adding another summary document.
2. For billing, access, or pass work, read this file together with `docs/PAYMENT_AND_ACCESS.md`.
3. For static-shell (`/ggulggul/`, legacy locale) entry or runtime work, check `index.html` and `js/core/**` before touching mirrored outputs. For the `/` home, start at `app/page.js`; for Yeongnyangi (`/yeongnyangi/`), start at `app/yeongnyangi/`.
4. Immersive React fortune routes must own their home/back controls and must not render the shared header, footer, or mobile bottom navigation.
5. For premium tarot yearly work, verify both `lib/tarot/tarot-year-premium.mjs` and `worker/routes/tarot.js` before editing UI copy or flow logic.
6. Treat historical audit outputs as evidence only, not as active coding instructions.
7. When presenting options to the user, always state one recommended path first, mark it clearly as the recommendation, and briefly explain why it is the best default. Do not present a flat neutral list unless the user explicitly asks for neutral comparison only.
