---
status: in-progress
updated: 2026-11-30
next: 수정 후 Toss 패키지 크기와 공식 검사를 확인하고 CI 복구 커밋을 main에 전달한다. 복구 확인 뒤 네오 작업을 통합한다.
---

# Toss 용량 CI 복구와 네오 전달

## 첫 행동

이 문서와 `docs/handoff/neo-education-2026-11-29.md`를 정본으로 진행한다. 원래 root main의 다른 세션 변경을 건드리지 않는다. 운영 배포/신규 판매는 열지 않는다.

## 지금 상태

- 수정 worktree: `D:\Development\code-destiny\.worktrees\toss-bundle-repair-20261130-074028`
- 브랜치: `wt/toss-bundle-repair-20261130-074028`, 기반/현재 main `f84d74f960c728c80791ea0a46fced2b359f47bd`.
- 네오 worktree: `D:\Development\code-destiny\.worktrees\neo-education-20261129-210233`, 마지막 커밋 `506db2b1e4887dbc9ae282f9da71150fe7c5454b`.
- 기존 실패 CI: https://github.com/rei1237/codedestiny/actions/runs/46263478647

## 승인 상태

2026-11-30 사용자가 Toss 용량 초과 main CI의 원인 수정·검증, 복구 후 네오 최신 main 통합·검증·푸시·worktree 정리를 요청했다. 운영 배포/신규 판매는 비활성 유지. 실 LLM·결제·운영DB 쓰기는 하지 않는다.

## 작업 규칙과 함정

- CI가 빨간 main에 무관한 기능을 쌓지 않는다. 원인 수정만 먼저 전달하고, 통과 확인 후 네오를 통합한다. force push/PR 없음.
- Toss worktree의 root node_modules는 네오 worktree를 경유하는 junction이다. Toss를 먼저 정리하고 네오를 나중에 정리한다.
- `apps/toss/node_modules`도 원래 root의 `apps/toss/node_modules`에 연결한 junction이다. 공통 worktree 제거기는 이 중첩 junction을 처리하지 않으므로, 절대경로/LinkType을 확인하고 junction 자체만 먼저 해제한 다음 공통 제거기를 실행한다. 공유 설치본을 재귀 삭제하지 않는다.
- 원격 push는 배포하지 않는다. staging/production dispatch를 실행하지 않는다.

## 설계와 근거

`useLandingPetMotion.ts`가 별도 ASSET_DIR을 갖는데 Toss의 기존 `yeongnyangi-room-art.mjs` 변환 대상에 빠졌다. 이에 새 반응 atlas의 mobile/desktop 8개를 로컬 번들에 모두 포함했다. 실제 원본 합계는 11,435,472 bytes. 실패 CI expanded 110,116,205 bytes, Windows 로컬 재현 110,121,497 bytes. 100,000,000 제한은 유지한다.

프로덕션에서 이 훅도 기존 방 아트와 같은 `https://code-destiny.com/assets/yeongnyangi/` 원본 경로를 쓴다. 이미지 원본·치수·프레임·motion/fallback 로직을 바꾸지 않는다. offline/development/private-simulation은 로컬 원본 경로 유지. 원본 hook의 계약이 달라지면 build 실패로 알린다.

## 단계

- [x] 원인과 실제 파일 크기 확인, 기존 실패 로컬 재현
- [x] Toss 전용 URL 변환 및 4개 관련 테스트 통과
- [x] 수정 후 실제 번들 크기/전체 Toss test 기록
- [ ] 공식 check:fast 완료
- [ ] fix commit·pre-push·main 전달 및 CI 복구 확인
- [ ] 네오 worktree에서 최신 main 통합, 충돌 양쪽 보존, targeted 검증
- [ ] 네오 commit·pre-push·main 전달, 최종 CI 확인
- [ ] 두 handoff done·임시파일/워크트리 정리

## 검증 기록

- `npm run build --prefix apps/toss` 수정 전 재현: typecheck/build 성공 후 expanded 110121497로 용량 검사 실패.
- 수정 후 같은 소스의 `vite build` → `ait build` → `node scripts/check-bundle-size.mjs`: ait 85500932, expanded 98686048, source files 2043, 100000000 제한 통과. Windows 경로 경고는 남으며 제출용은 Linux CI를 따른다. 배포 명령이 아니다.
- `npm test --prefix apps/toss`:1811/1811 통과,skip0 (204.6초).
- `node --test apps/toss/test/room-pet-art.test.mjs apps/toss/test/bundle-size.test.mjs`:4/4 통과.
- 공개 원본8개에 HEAD만 요청:모두200/image/webp,각 Content-Length가 로컬 원본과 일치. 외부 API/운영DB/결제 호출 없음.
- `npm run check:fast -- --plan`은 미분류 소스 변경을 critical로 선택했다. `npm run check:fast`는 mock 가드 유지하며 실행 중. 단계를 완화하지 않았다.
- SEO·제목·본문·공개 URL·원본 웹 이미지·결제정책 변경 없음. Toss 프로덕션 빌드의 이미지 운반 경로만 변경했다.
