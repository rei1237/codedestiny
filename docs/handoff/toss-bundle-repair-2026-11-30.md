---
status: done
updated: 2026-11-30
next: Toss 복구 및 worktree 제거 완료. 네오 최종 전달 기록을 참고하며 운영 배포와 신규 판매는 비활성 유지한다.
---

# Toss 용량 CI 복구와 네오 전달

## 최신 상태

main fd40be6b2e의 필수 CI success: https://github.com/rei1237/codedestiny/actions/runs/46327154985 . 네오 전체 통합 critical도 exit0(Node6182, Jest9196/기존skip1), Toss1813/1813 및 expanded98845731 bytes 통과. 별도 Secret Scan의 합성 fixture 오탐2개는 네오 최종 전달본에서 정확한 이력 지문으로만 기록했다. 전체 로컬 이력 스캔 중단·원격 후속 검증 구분은 네오 handoff 완료 절 참조.

Toss 복구 커밋 a2911e0b2c 및 후속 렌더 경합414d8128da는 main에 보존됐다. main88의 모의 사전저장 누락은 동시 전달된1f84f839e9 버전을 보존했다. 로케일 트리거33fb3b3e30 및 큐 관리 REST 목록fd40be6b2e도 검증 후 전달했다. provider/브라우저12언어 mock·14불변식·71파일 목록 검증 통과. 큐 관리 스크립트는 읽기만 했으며 실행하지 않았다.

이 문서의 Toss worktree와 브랜치는 **제거 완료**했다. 중첩 modules junction만 먼저 해제 후 공통 worktree 제거기를 사용했고 공유 설치본이 남아 있음을 확인했다. 네오 worktree의 최신 상태·남은 검증은 네오 handoff 최신 절을 따른다. 아래 경로·실행 중 기록은 당시 이력이다.

## 첫 행동

이 문서와 `docs/handoff/neo-education-2026-11-29.md`를 정본으로 진행한다. 원래 root main의 다른 세션 변경을 건드리지 않는다. 운영 배포/신규 판매는 열지 않는다.

## 지금 상태

- 수정 worktree: `D:\Development\code-destiny\.worktrees\toss-bundle-repair-20261130-074028`
- 브랜치: `wt/toss-bundle-repair-20261130-074028`, HEAD `414d8128da` (네오 브랜치에 병합됨). 기반 main `f84d74f960c728c80791ea0a46fced2b359f47bd`.
- 현재 전달 작업은 네오 worktree: `D:\Development\code-destiny\.worktrees\neo-education-20261129-210233`, 코드 HEAD `80d83969b9805f608d4ba6de01fba144ddb6e36d`. 정본은 네오 handoff 최신 절이다.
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
- [x] 공식 check:fast 완료
- [x] fix commit·pre-push·main 전달 및 CI 복구 확인
- [x] 네오 worktree에서 최신 main 통합, 충돌 양쪽 보존, targeted 검증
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

## 2026-11-30 후속 CI 경합 수정

- Toss 수정 `a2911e0b2cf9e1ffd2ec10f37b2e164524a355b7`은 main에 전달했고 커밋트리 pre-push도 통과했다. 최초 pre-push는 Windows 파일 열기 UNKNOWN으로 중단됐으나 같은 파일을 쓰지 않고 열고 닫는 확인 뒤 재실행이 통과했다.
- CI https://github.com/rei1237/codedestiny/actions/runs/46320230679 : Pages/Worker build와 lint/typecheck 통과, Static guards의 숙요 화면 검사 실패. Toss 검사는 이 standard lane에서 실행되지 않았으므로 로컬 실제 AIT 패키지 검증과 구분한다.
- `verify:sukuyo-reading-house`가 출석 애니메이션 도중 얻은 이미지 노드를 다시 평가할 때, 950ms 후 제거되는 장식 4개가 detached 상태가 되어 backgroundColor가 빈 문자열이었다. 동일 배열 `[transparent,transparent,"","","",""]`을 로컬에서 재현했다.
- 이미지 존재/디코드/배경 투명 조건과 반환 스냅샷을 같은 브라우저 task에서 읽도록 변경했다. CSS/애니메이션/출석 차감은 그대로이며 검사 조건을 완화하지 않았다.
- 수정 후 같은 mock 브라우저 검사 통과: 360/390/430/1280, 27숙·25글, 원국/원 제어 보존, page errors 0. 출력은 `.impeccable/basic-fortune/house`에 생성되며 종료 시 자기 산출물만 정리한다.
- 실행 중인 critical 계획에서 전체 Node 6053/6053, skip0 통과. 이후 정책가드/Jest 완료 여부는 마지막 로그로 확인한다. 같은 계획의 통과 단계는 반복하지 않고 추가 변경 파일 lint/직접 브라우저 검사를 수행했다.
- 다른 세션의 공개 후기 변경 `29c6779a4ddabb2a59689cfad71e151731240942`가 main에 전달됨. 이를 보존해 통합하며 네오 공개후기 제외 경계를 재검증한다.

## 복구 확인 및 통합 실측

- 위 공개 후기 main의 CI https://github.com/rei1237/codedestiny/actions/runs/46321009450 **success** (Toss 포함 critical·정적가드·빌드·타입lint). 문서 후속 https://github.com/rei1237/codedestiny/actions/runs/46321579657 도 success. 네오는 이 확인 이후 통합했다.
- Toss worktree check:fast 최종 exit0: Node6053/6053, Jest513 suites8950 tests 통과/기존skip1, paid gate78/78, 정책·lint·typecheck·Worker dry-run 통과.
- 최신 main+네오를 합친 실제 Toss 패키지: AIT85654877/expanded98845278 bytes, source2045,100000000 제한 통과. `npm run build --prefix apps/toss` exit0. 배포하지 않았다.
- 정리 대상 둘 모두 중첩 apps/toss/node_modules junction이 있다. 공통 제거기 실행 전 각 절대경로와 LinkType을 확인하고 연결 자체만 해제한다. Toss 먼저, 네오 나중. 다른 worktree는 손대지 않는다.
