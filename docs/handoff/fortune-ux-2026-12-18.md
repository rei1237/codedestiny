---
status: done
updated: 2026-12-18
next: 구현과 로컬 검수 완료. main CI의 최종 결과와 앱인토스 호스트 내 재현은 출시 전 확인한다.
---

# 꿀꿀운세 첫 방문과 상담 상세 개선

## 첫 행동

후속 작업 시 최신 체크아웃에서 `git fetch origin` 후 `gh run list --workflow pr-ci.yml --branch main -L 3 --json status,conclusion,headSha,url`로 CI 결과를 확인한다. 최종 문서 커밋은 `git log -1 -- docs/handoff/fortune-ux-2026-12-18.md`로 확인할 수 있다.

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
- [x] bdc89c1f6f 전달 확인. 해당 CI의 hydrated H1 검사 실패를 확인하고 main의 333d86f23e를 baf778ce375e7b86a6c279a0765c23cd5bda78f8로 병합했다. 검사기 단위 테스트 4건 통과. 전체 H1 검사는 로컬 dist가 없어 CI에서 확인해야 한다.
- [x] 8683ea0630에서 정원 다이어리 공통 표지와 오늘·내일·주간 운세를 수정했다. 464f23fd5e에서 홈·검색을 수정했다. 기존 회원별 보관함에서 최신순으로 제공하는 기록은 유지한다. 공용 검색 세션에는 사용자별 최근 열람 정보가 없으므로 민감한 개별 결과를 캐시하거나 직접 연결하지 않았다.
- [x] 검색 0건에서 조건에 맞는 제안, 제목 우선 정렬, 작은 키보드 화면의 첫 결과와 터치를 검수했다. Android 16 갤럭시 M15 실기기 Chrome 159에서 384×699→384×389, 검색창 129~177px, 재회운 타로 제목 361px, 제안 선택 1건과 홈 탭 5개 복원을 확인했다. 별도 앱 설치 없이 로컬 탭과 USB 포트를 종료했다.
- [x] API 36 가상 기기 WebView 133에서 393×778→393×499 소프트 키보드와 두 번의 뒤로가기 확인. 하단 0/47px 검사 통과. 앱인토스 61건 및 웹 66건 모의 검사, 검색·다이어리 최종 단위 검사 78건 통과. 호스트 앱의 실제 브리지와 운영 실사용 INP는 미측정이다.
- [x] 첫 방문 gzip 비교. /ggulggul/ 390px 콜드 캐시 2.6초 로컬 미러 5회 중앙값 3767440→3164483 B. 기존 배포 전용 홈 글꼴 묶음을 로컬 웹에도 적용했다. 별도 임시 디렉터리에서 셸에 배포용 최적화 스크립트를 적용하고 같은 연이 그림으로 6회씩 번갈아 측정하니 3214294→2921842 B, LCP 792→814ms였다. 30% 감소 목표는 미달했다. 운영 측정과 구분한다. 인증과 딥링크를 담당하는 destiny-profile.js와 index-inline-runtime.js 실행 순서는 보존했다.
- [x] check:fast의 lint·typecheck·과금 보호 80건 통과. test:node는 6977건 중 6974건 통과, 1건 건너뜀, 2건 실패로 중단됐다. sync:public과 겹친 상품 상세 출력 비교와 60초를 초과한 영냥이 28장 검사를 생성 종료 후 node --test --test-concurrency=1 __tests__/ui/feature-detail-panels-legacy-output.test.mjs __tests__/ui/yeongnyangi-reading-v7-golden.test.mjs로 다시 실행해 모두 통과했다. 기준 파일·제한 시간·상품 데이터 변경 없음. 전체 재실행은 하지 않았다. 생성 작업은 검증과 분리한다.
- [x] 셸의 배포용 압축 후 390×389에서 검색한 첫 제목 위치 501→363px, '재회운 타로' 첫 표시, 대안 클릭 확인. 검수본은 C:/Users/user/Documents/ChatGPT/꿀꿀운세/달빛UI-실기기-20261218/index.html과 같은 폴더의 moon-ux.patch에 두었다.
