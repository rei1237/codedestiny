# 명령·폴더 구조·기술 스택·수정 금지 목록 (원문)

> 이 파일은 필요할 때만 읽는 참조 문서입니다. 항상 로드되는 규약 요약은 루트 [CLAUDE.md](../../CLAUDE.md)에 있습니다.

## Quick Start (전체 명령)

```bash
npm run dev            # 로컬 개발 서버 — mock(LLM·결제·DB 차단, local-auth 포함)
npm run dev:live       # 실연동 개발 서버 — 별도 명령, 기본으로 쓰지 않는다
npm run dev:next       # Next.js dev 서버만
npm run build          # UTF-8 콘솔 + Cloudflare 빌드
npm run build:cf       # prebuild:cf && build (SEO/AdSense 게이트가 여기서 돈다)
npm run lint           # next lint
npm run typecheck      # tsc --noEmit
npm run deploy:check       # 업로드 없이 변경 집합만 확인 (프로덕션 배포는 로컬 불가)
# 아래 셋은 CI 전용이다 — 로컬 실행은 assertProductionDeployIsCi 가 막고, 로컬 배포는 금지다.
npm run deploy:cf:pages    # Cloudflare Pages 배포 (CI 전용)
npm run deploy:cf:worker   # Cloudflare Worker 배포 (CI 전용)
npm run deploy:cf:opennext # OpenNext 경유 배포 (CI 전용)
```
`verify:*` / `seed:*` / `migrate:*` 스크립트 다수 존재 — 결제·AI·i18n·보안 회귀 검증용. 관련 기능 수정 시 해당 `verify:*` 먼저 실행.

## Folder Structure

```
app/            # Next.js App Router (라우트, app/api/*, [locale]/)
worker/         # Cloudflare Worker 백엔드 (routes/, lib/ — billing/AI/pdf/music)
lib/            # 공유 라이브러리 (llm-client, mongodb, i18n, payment, vedicSwissChart, vedicCalculator)
components/     # 공용 React 컴포넌트 (yeon/, stories/, ui/, fortune/)
src/features/   # 기능 단위 모듈 (fortune-tea-house, neo-war-room)
pages/          # 레거시 Pages Router (_app, _document, 에러 페이지)
scripts/        # 빌드/배포/검증/마이그레이션 스크립트
apps/mobile/    # Capacitor 래퍼 + Android 네이티브 (java/com/codedestiny/app/, proguard-rules.pro)
js/             # 정적 셸이 동적 로드하는 레거시 브라우저 번들 (public/js/ 는 sync:public 미러)
public/, dist/, out/   # 정적 자산 및 빌드 산출물
```

> **죽은 코드는 격리하지 말고 지운다** — 격리 디렉터리(`_graveyard/` 등)는 빌드에서만 빠질 뿐 grep·AI 코드 읽기에는 그대로 노출돼 "다음 세션이 보고 복제하는" 문제를 못 막는다. 안전망은 Git 이력이다.

> **홈 `/` 은 `app/page.js`(꿀꿀 운세 공식 대표 홈, 200)다 — 2026-10-15 결정, 정본 설명은 [CLAUDE.md](../../CLAUDE.md)의 홈 `/` 문단** — 홈 콘텐츠·메타는 `app/page.js` 와 `app/yeongnyangi/_components/` 에 둔다. 루트 `index.html` 은 꽃돼지 `/ggulggul/`·로케일 정적 셸의 정본이고, `public/**/index.html` 은 `sync:public` 이 만드는 미러이므로 직접 패치하지 않는다. 옛 홈 딥링크(결제 복귀 쿼리·`#saju-result` 등)는 `app/components/LegacyHomeEntry.tsx` 가 `/ggulggul/` 로 넘긴다.

> **없는 디렉터리 주의** — `veda/` 와 `models/` 는 **존재하지 않는다**(2026-08-09 확인). 베다/나크샤트라 엔진의 실체는 `lib/vedicSwissChart.js`·`lib/vedicCalculator.js`·`worker/lib/vedic-*.js`·`worker/lib/nakshatra-*.js` 다. `tsconfig.json` `exclude` 와 `config/env.contract.json` `scanRoots` 에 남아 있던 `veda` 는 잔재이므로 새 코드의 근거로 삼지 말 것.

## Tech Stack

- **Framework**: Next.js 15 (App Router, `output: "export"` 정적 빌드), React 18.3.1
- **언어/스타일**: TypeScript 5.5 (`strict: false`, `strictNullChecks: true`), Tailwind 3.4
- **DB**: MongoDB Atlas **M10** (Mongoose) — 프로덕션 경로는 `worker/lib/db.js`, App Router 잔여 경로는 `app/_lib/dbConnect.js`
- **AI**: Gemini REST 직접 호출(`gemini-2.5-flash`) + 실패 시 Cloudflare Workers AI **체인** 폴백
- **배포**: Cloudflare Pages + Workers (wrangler 4.73, `@opennextjs/cloudflare`)
- **결제**: PortOne V2 (+ KG Inicis 채널), 포인트/코인 기반 유료 기능
- **인증**: 커스텀 JWT (NextAuth 아님), Google/Kakao/Naver OAuth
- **i18n**: 12개 로케일 — `ko`(기본, prefix 없음)와 `de`·`en`·`es`·`fr`·`hi`·`ja`·`ms`·`nl`·`vi`·`zh-cn`·`zh-tw`(목록 정본은 `public/i18n/`). 경로 prefix 랜딩은 `/en`·`/ja`·`/zh`·`/zh-tw`(`public/_worker.js`)
- **모바일**: Capacitor Android 래퍼 — `apps/mobile/**`
- **이미지 자산**: UI/UX 상 중요한 신규 이미지는 직접 제작하거나 기존 승인 자산에서 파생해 repo-local WebP 로 최적화한다. 외부 핫링크나 임시 생성 경로를 프로덕션 UI 에서 직접 참조하지 않는다.

## Code Rules

- ES Modules만 사용, `any` 타입 지양
- `strictNullChecks` 위반 금지 (tsconfig `strict` 자체는 off이므로 과신 금지)
- 환경변수 하드코딩 금지 — 반드시 `process.env`/`env` 바인딩 경유
- 스타일은 Tailwind 클래스만 (인라인 스타일 지양), 애니메이션은 `transition-*`/`animate-*` (`framer-motion` 은 기존 의존성)
- 외부 API 호출·DB 접근에는 try-catch 필수
- `worker/` 는 Node 내장 API(`fs`, `net`) 금지 — 순수 fetch/Web API. 번들 크기 예산은 **gzip 10 MiB**(유료 플랜 한도, 2026-08-23 실측 사용률 23.9%) — 판정 정본은 `npm run verify:worker-size`
- 네이밍: 컴포넌트 `PascalCase`, 유틸 `camelCase`, 라우트 폴더 `kebab-case`
- 컴포넌트: 서버 컴포넌트 기본, 클라이언트는 `'use client'` 명시, Props `interface`는 파일 상단 정의
- 이미지는 `<Image>` 사용(`img` 금지), `alt` 필수, 인터랙티브 버튼 `aria-label` 필수, 모바일 퍼스트 + `dark:` 병행

## Forbidden (수정 금지)

- `.wrangler/`
- `worker/wrangler.toml` — **단, `[vars]` 항목 추가·수정은 허용**(2026-08-12 사용자 승인). 라우트·크론·바인딩·`compatibility_*` 등 **구조는 여전히 손대지 않는다.** 허용한 이유: 튜닝 노브가 코드에만 있으면 값 하나 바꾸는 데도 PR+CI+배포 사이클이 필요해, 장애 중에 되돌릴 방법이 없었다.
  - 🔴 `[vars]` 에 노브를 올리면 **그 값이 프로덕션 값이 되고 코드 기본값은 죽는다.** 그 노브를 지키던 테스트가 있으면 함께 갱신할 것 — 안 그러면 가드가 프로덕션이 안 읽는 값을 지킨다(`__tests__/worker/db.admission-headroom.test.js` 가 그 대응 예시다).
- `package-lock.json`
- `.env*` 패턴의 모든 환경변수 파일 (절대로 깃허브에 업로드 금지 — `.env.local`, `.env`, 서버 전용 env 파일 등)
- `dist/`, `out/` (빌드 산출물)
- 마이그레이션 스크립트 실행 결과물 (`scripts/migrate-*` 자체는 리뷰 후 신중히 수정)

## 시크릿 노출 금지의 유일한 예외 (사용자 승인 · 2026-08-28 `AGENTS.md` 에서 이관)

- `worker/routes/fortune.js` 와 `app/points/history/PointHistoryClient.tsx` 는 **홈페이지 소유자의 지정 연락처 메타데이터**를 담아도 된다. 사용자가 이 두 파일을 통상 배포 흐름으로 공개하는 것을 명시적으로 승인했다.
- 🔴 예외는 **그 두 파일의 사전 승인된 연락처 메타데이터뿐**이다. 새로 발견한 개인정보·자격증명·결제 데이터·인증 재료·무관한 연락처는 그대로 금지이며 업로드도 로깅도 하지 않는다.
- 🔴 이 예외를 모르면 반대 방향 사고가 난다 — 다음 세션이 그 두 파일의 연락처를 "시크릿 노출"로 오판해 지운다.

## 정적 셸(`index.html`) 변경 절차

1. 루트 `index.html` 을 고친다 (🔴 `public/**/index.html` 미러가 아니다).
2. `npm run sync:public`
3. `npm run verify:locale-main-sync`
4. `npm run verify:runtime-cache-sync`
5. 고정 URL 자산이 바뀌었으면 `index.html` 과 동기화된 미러의 캐시 키를 함께 올린다.

## Source Of Truth (경로별 정본)

| 대상 | 정본 |
|---|---|
| Worker 런타임 API | `worker/**` |
| Next/App UI | `app/**` · `components/**` |
| 홈 `/` | `app/page.js` · `app/yeongnyangi/_components/` |
| 정적 셸(`/ggulggul/`·로케일) | 루트 `index.html` |
| 셸의 런타임 JS/CSS | `js/**` · `styles/**` |
| 빌드·배포 스크립트 | `scripts/**` · `package.json` |
| 생성 미러 | `public/**/index.html` — **정본이 아니다** |
| 플랫폼별 기능 켜고 끄기(웹·Android 앱·iOS 앱·앱인토스) | `lib/platform/features.mjs` |

- 정적 셸과 React 라우트는 서로 대체 가능하지 않다. 홈 `/` 의 소스는 `app/page.js` 이고, 루트 `index.html` 은 `/ggulggul/`·로케일 셸의 소스다.
- 미러 검색 제외(`.ignore`)와 삭제 전 3면 grep 규칙은 [search-discipline.md](search-discipline.md) 에 있다.
- 플랫폼에 따라 켜고 끄는 기능은 `lib/platform/features.mjs` 의 `PLATFORM_FEATURES` 표 한 곳에 둔다(2026-12-24). 호출부는 `isFeatureEnabled('기능 이름', detectPlatform())` 로 읽는다. 앱 판별은 `js/core/app-context.js` 에 맡기고, 앱인토스는 전역 신호가 없으므로 `paymentSurface` 를 받은 컴포넌트가 `detectPlatform({ surface: paymentSurface })` 로 넘겨야 `toss` 가 된다. 표에 없는 이름은 꺼진 것으로 처리한다. `wired: true` 행만 호출부가 표를 읽고, `wired: false` 행은 기록이다 — 분기는 아직 `sources` 의 파일:줄에 있어서 표 값을 바꿔도 동작이 바뀌지 않는다. 결제 수단과 로그인 분기는 기록만 하고 결제·로그인 파일에 둔다. 새 플랫폼 분기를 만들 때는 표에 행을 먼저 추가하고 `__tests__/ui/platform-features.test.mjs` 의 기대값도 함께 고친다. 빌드 상수 `IS_APP_BUILD`(`lib/app-build-target.ts`)는 정적 내보내기의 렌더 분기라 이 표로 옮기지 않는다.

## 2026-09-08 개발 명령 정정
npm run dev는 외부 호출 없는 mock 기본이며, 기존 local-auth 실제 연동은 npm run dev:live로 분리했다. 일상 검증은 npm run check:fast, CI 전체 정적 검사 정합은 npm run check:all을 사용한다. 상세 측정과 제한은 docs/dev-environment-baseline.md에 있다.
