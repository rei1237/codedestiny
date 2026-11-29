---
status: in-progress
updated: 2026-11-29
next: 후기 작성 공개 동의 UI와 두 서비스 홈 공개 후기 구현, 검증 후 운영 배포
---
# 첫 행동
이 문서와 CLAUDE.md를 읽고 git status를 확인한다. worker 후기 회귀 검사 결과를 확인한 뒤 UI를 연결한다.

# 지금 상태
- 브랜치 wt/public-reviews-20261129-211247, 워크트리 D:/Development/code-destiny/.worktrees/public-reviews-20261129-211247
- 기반 7fb6022655942d1d1c3aaac2238eb9011577474b, 마지막 커밋 20a6a12709 (꽃 관리자 링크와 오류 안내). 아직 push 안 함.
- main에는 타 세션 미커밋 변경이 다수 있어 공식 safe-worktree로 격리했다. 섞거나 지우지 않는다.
- 서버 후기 변경은 현재 이 워크트리의 미커밋 변경이며 모두 이 작업 소유.

# 승인 상태
2026-11-29 사용자 원문: “영냥이, 꿀꿀운세 사이트 모두에 공개 후기 파트를 뛰어난 디자인으로 설계해서 단계별로 구현해줘 운영에도 반영이 되어야해”, 이후 “Please implement the plan.” 운영 배포 1회 승인됨. 다시 묻지 않는다.
- 이메일 최대 두 글자만 보이고 도메인 가림(mi***@***).
- 각 홈은 해당 서비스, 전체 후기에서 두 서비스 필터.
- 기존 후기는 새 공개 동의가 없으면 완전 익명. 재동의 캠페인 없음.
- 승인 후 다음 방문/새로고침/탭 복귀에서 갱신, 주기 폴링 없음.

# 작업 규칙과 함정
- 결제/이용권/월정석/단건 정책 보존. 운영 DB 테스트 쓰기, 실제 결제/LLM 호출 금지.
- 프로덕션 배포는 Actions cloudflare-pages-deploy.yml mode=production. 로컬 wrangler 금지.
- js/inline/global-error-guard.js와 index.html 정본, public 미러는 npm run sync:public.
- public/js/admin-flower.js는 그 자체 정본.
- 파이썬 설치 없음. Node 또는 apply_patch 사용.
- 공개 Cache-Control은 응답 래퍼가 no-store, no-cache, must-revalidate로 강화하므로 no-store 포함 여부 검사.
- check:fast 계획은 critical로 승격됨. 최종 변경 후 한 번 실행하고 개별 전체 빌드/테스트 중복하지 않는다.
- impeccable context/craft-floor 읽음. 실제 화면 데스크톱/모바일 검수 후 디자인 reviewer 사용.
- ego-browser 기존 taskSpace 25 사라짐. 필요하면 새 taskSpace 생성, 지침 재확인.

# 설계
- footer 꽃은 /admin/login/ 네이티브 링크로 JS 오류와 분리.
- 작은 연이 그림/새로고침/닫기를 가진 지속형 오류 안내.
- 서버에서 계정 이메일 마스킹, 소유 프로필의 birth/location을 기존 calculateNatalSaju로 일주 계산. 클라이언트 제공 이메일/일주 신뢰 금지.
- publicAuthor 버전 동의와 스냅샷, 기존 데이터 마이그레이션 없음.
- 후기 목록/집계 캐시 제거, 공개 조건 approved + publicConsent != false + privacyHold != true 유지.
- 각 홈에는 실제 후기 3건/집계/전체보기, 빈 상태와 오류 구분. 전체 목록 필터. 마스킹과 일주 공통 표시.

# 단계
- [x] 꽃 링크/오류 UI 복구, jsdom 3개 통과, 20a6a12709 커밋
- [x] 서버 동의/공개/캐시: 45개 테스트 통과, ea96e40401 커밋
- [x] 작성자 동의/미리보기, 두 홈/전체 후기 UI (후속 변경 미커밋)
- [ ] mock QA, 모바일/데스크톱 시각 검수, check:fast, 커밋
- [ ] main 통합/사전 push 검사/push/CI 확인
- [ ] 승인된 운영 배포 및 Pages/Worker 버전 확인
- [ ] 문서 done, 자신의 임시 파일 및 워크트리 정리

## 2차 진행 기록
- 실제 mock 화면: 꽃 클릭 후 /admin/login/ 진입, 오류 닫기, 후기 오류 재시도/빈 상태/탭 복귀, 서비스 필터와 일주 선택 확인.
- visual_checker: 두 홈 360/390/430/1280, 작성/전체 목록/오류 390 시각 검수 통과.
- React adapter가 parent rerender 때 수동 DOM을 지우던 문제를 React state 소유 렌더링으로 교체.
- UI 회귀 검증 25개 중 테스트 버튼 문구 선택 오류 1개 수정 후 영향 15개 통과. 새 React 재렌더 회귀 테스트 추가.
- check:fast 1차는 localhost mock 소켓 EACCES 때문에 2개 실패. 권한 있는 재실행에서 78/78 가드와 lint 통과, sitemap drift에서 중단. sitemap:generate 완료 후 같은 검증 계획의 중단 단계부터 remaining-checks.mjs로 계속 실행 중. 로그는 .tmp/review-qa/remaining-checks.txt.
- browser taskSpace31 종료, 자신의 mock dev 서버 중지. 캡처는 .tmp/review-qa 에 있으며 최종 정리 때 삭제.

## 최종 검증 진행
- TypeScript와 lint 통과. Node 전체 6059개 중 6056 통과, 3개 실패는 오류 안내 inline display 기대값 1개와 새 CSS 캐시 키 누락 2개. 원인 수정 후 해당 3개 및 인접 3개 모두 통과. 전체 재실행은 반복하지 않음.
- public-reviews 4개: 마스킹/이스케이프/빈 상태/재시도/탭 복귀/리사이즈/펼침·포커스 보존 통과.
- 독립 디자인 detector 경고 0. 대비 검증 통과. 미동의 상태 안내와 탭 복귀 펼침 소실 P2 두 건 수정 후 관련 테스트 통과.
- 후속 official 계획 검사는 .tmp/review-qa/final-checks.txt에서 실행 중. Worker 빌드/Jest 완료 확인 필요.
- origin/main이 f84d74f960으로 갱신됨(별도 연이뷰티 작업). UI 커밋 후 이 SHA를 워크트리에 merge하고 생성물을 동기화할 것.
- 기본 main 체크아웃은 원격보다 535커밋 뒤이고 다수 타 세션 미커밋이 겹친다. 거기에 merge/reset/stash 금지. 격리 워크트리의 최신 원격 통합 후 fast-forward push HEAD:main으로 원격 main에 직접 전달하고, 공식 worktree:remove는 origin/main 기준으로 병합을 확인하므로 기본 체크아웃을 보존한 채 정리 가능하다.
