---
status: in-progress
updated: 2026-12-18
next: main CI 결과와 전달 상태를 먼저 확인하고, 모바일 첫 방문에서 큰 정적 스크립트의 실행 시점과 전송량을 측정한다.
---

# 꿀꿀운세 첫 방문과 상담 상세 개선

## 첫 행동

아래 워크트리에서 `git branch --show-current`, `git status`, `git fetch origin` 후 `git log -1 --oneline`과 `git branch -r --contains 53ffe9a6bf`를 확인한다. 이 문서는 push 직전에 작성했다. origin/main에 포함됐으면 `gh run list --workflow pr-ci.yml --branch main -L 3 --json status,conclusion,headSha,url`로 CI 결과를 확인한다. 미전달이면 이전 세션의 최종 보고와 .tmp/prepush.log를 확인하고 커밋된 트리에서 `npm run check:pre-push`를 통과한 뒤 저장소 전달 규칙에 따라 진행한다. 기존 main 실패 위에 push하지 않는다.

## 지금 상태

- 브랜치 wt/fortune-ux-1218, 워크트리 C:/Users/user/.codex/worktrees/fortune-ux-1218/code-destiny
- UI 커밋 6edb66ab9841274e52c26dd5401154ba738a3acf, 마지막 코드 커밋 53ffe9a6bff9467f3baffdb90c8caccfe574ce24. origin/main 1b73d0ec38을 병합하고 sync:public과 sitemap:generate로 원장과 미러를 갱신했다.
- 화면 20장과 패치 위치 C:/Users/user/Documents/ChatGPT/꿀꿀운세/화면개선-20261218/index.html 및 같은 폴더의 fortune-ux.patch. 패치 기준 1b73d0ec38. 최신 문서 SHA는 git log -1 -- docs/handoff/fortune-ux-2026-12-18.md로 확인한다.

## 승인 상태

2026-12-18 사용자 지시 “Please implement the plan.”, “달 모양이라든지 전반적으로 고급스러운 ui로 개선도 진행해줘”. 선택 범위는 첫 방문 운세 찾기와 상담 시작, 상품 3컷 및 결과 예시, 개인 결과 리포트, 모바일 웹 중심 PC·Android·앱인토스 공통 동선이다. 운영 배포·실결제·유료 LLM 호출은 진행하지 않았다.

## 작업 규칙과 함정

- AGENTS.md와 CLAUDE.md를 먼저 읽는다. D:/Development/code-destiny의 다른 세션 변경을 보존한다. 현재 워크트리의 apps/toss/node_modules와 .tmp/oldDependencyLink가 공유 의존성 정션이므로 재귀 삭제하지 않는다.
- 월정석·이용권·단건 결제, 가격, 인증, API, DB, 딥링크를 유지한다. 테스트용 NODE_OPTIONS는 --require=C:/Users/user/.codex/worktrees/fortune-ux-1218/code-destiny/scripts/lib/mock-network-guard.cjs, PLAYWRIGHT_BROWSERS_PATH는 C:/Users/user/AppData/Local/ms-playwright. 오늘 페이지는 npm run fortune:build-data 선행. 공통 JS 변경 시 미러와 사이트맵 서명도 확인한다.
- 긴 작업은 단계별 커밋 후 이 문서를 갱신한다. 지침에 따라 한 번 압축되고 단계가 남아 인계한다.

## 설계

홈 주제 6개를 상단에 노출하고 5개 분야에서 질문으로 후보를 좁힌다. 기존 7개 분류와 검색·정렬·뒤로가기를 유지했다. MoonOrnament와 금빛 선 아이콘을 홈·상세·저장 결과에 적용했다. 상품 13개의 3컷은 기존 이미지와 대사를 활용하고 원문을 보존했다. 예시는 공개 샘플 7개와 기능별 공개 시각 자료 6개를 사용한다. 개인 결과는 목차와 읽던 위치 복원 중심이다.

## 단계

- [x] 홈, 찾기, 상세 13개, 연애 상담 입력, 기록 검색과 읽기, 출생 시간 안내 및 번역을 수정했다. 재회 필터 12→3→12, 390px 상세 제목 위치 593→127px를 확인했다.
- [x] 후기 지연 조회, 한국어 초기 DOM 탐색 축소, 오늘 화면 지연 로딩과 질문 모듈 분리. 로컬 esbuild 초기 의존성 gzip 기준 오늘 455116→148349 B, 영냥이 374661→129050 B. React·Next 제외 수치이며 운영 번들 실측과 구별한다.
- [x] typecheck, lint, 과금 보호 80건, 관련 테스트 98건, node scripts/verify-consultation-story-edits.mjs, verify:hero-firstpaint-lock, verify:mobile-lazy-mount-openers, verify:mobile-detail-render, verify:detail-first-entry, verify:mobile-journeys. 320~1440px 대표 화면 및 390px 상세 13개를 로컬에서 검수했다. Android 뒤로가기는 모의 환경이었다. 앱인토스 병렬 검사에서 시간 초과 1건이 있었고 apps/toss에서 node --test --test-concurrency=1 'test/*.test.mjs' 결과 1827/1827 통과했다.
- [x] 병합 전 npm run check:fast에서 후속 질문 날짜 비교 1건이 실패했다. main의 682b1b88b3 병합 후 node --test __tests__/ui/follow-up-voice-v6.test.mjs 3/3 통과. 전체 재실행은 하지 않았다. 로그는 .tmp/fast-final.log, follow-merge.log, toss-serial.log 참조.
- [ ] 전달 결과와 CI 확인. .tmp/shellbench.cjs를 읽고 390px 콜드 캐시 5회 측정을 재현한다. 정적 홈 2.6초 중앙값 3815126→3799119 B, 요청 226→223, 초기 후기 2→0, LCP 824→844ms, CLS 0.0052 유지. 30% 감소 목표 미달. js/destiny-profile.js 및 js/core/index-inline-runtime.js의 초기 필요 범위를 먼저 확인하고 실제 배포용 압축과 인증·딥링크·검색 노출 회귀를 점검한다.
- [ ] 실제 Android와 앱인토스 WebView의 뒤로가기, 키보드와 안전 영역 및 실환경 INP/LCP 확인. 최근 상담 바로가기 표시 조건, 검색 결과가 없을 때 대안, 다국어와 일기·정원 등 나머지 화면을 점검한다. 완료 시 문서를 done으로 정리한다.
