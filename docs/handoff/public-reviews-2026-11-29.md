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
- [ ] 서버 동의/공개/캐시 테스트 완료 및 커밋 (45개 중 44개 통과, no-store 정확비교 한 건 수정 후 재실행)
- [ ] 작성자 동의/미리보기, 두 홈/전체 후기 UI
- [ ] mock QA, 모바일/데스크톱 시각 검수, check:fast, 커밋
- [ ] main 통합/사전 push 검사/push/CI 확인
- [ ] 승인된 운영 배포 및 Pages/Worker 버전 확인
- [ ] 문서 done, 자신의 임시 파일 및 워크트리 정리
