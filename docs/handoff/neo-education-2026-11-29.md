---
status: in-progress
updated: 2026-11-29
next: 기존 main CI 실패 복구 여부를 1회 확인한다. 해결됐을 때만 origin/main을 통합하고 pre-push·정상 FF push·CI 1회 확인·worktree 정리를 진행한다.
---

# 네오의 별빛 진로 지도 · 구현 및 전달 기록

## 첫 행동

`docs/neo-education/IMPLEMENTATION_STATUS.md`와 이 문서를 읽는다. 아래 격리 worktree에서 진행한다. 원래 main은 타 세션 dirty·diverged 상태이므로 reset/stash/checkout하지 않는다. 최신 원격 CI가 실패하면 그 위에 새 push를 쌓지 않는 저장소 규칙을 따른다.

## 지금 상태

- 작업 디렉터리: `D:\Development\code-destiny\.worktrees\neo-education-20261129-210233`
- 브랜치: `wt/neo-education-20261129-210233`
- 마지막 코드 커밋: `495fe99444` (생성·복구 점검 등록). 구현 `a554a0f036`, 결제/후기/회귀 보완 `abad81a075`. 문서 정리 커밋이 뒤따른다. 모두 미전달.
- 기반: `036a7d4073221650a5b485678860253e4abb61c5`
- 2026-11-29 확인 origin/main: `f84d74f960c728c80791ea0a46fced2b359f47bd`
- 위 원격 커밋의 CI 실패: https://github.com/rei1237/codedestiny/actions/runs/46263478647
- 실패 단계: Critical checks / Verify Toss miniapp and offline platform contracts. expanded bundle 110116205 bytes > 100000000. 이번 미전달 네오 변경과 무관한 기존 main 실패. 범위 밖 수선·게이트 완화·강제 push 하지 않는다.
- 원격 뷰티 작업은 아직 이 worktree에 통합하지 않았다. main이 회복되면 picker/worker payments orders/paid registry/사이트맵 변경을 양쪽 보존해 통합하고 정본 생성기를 돌린다.

## 승인 상태

2026-11-29 사용자 단계1~8 누적 구현 요청. 가격 원문: “이 기능은 3만원으로 책정한다.” 가격 30000KRW를 중앙 설정에 반영했다. 기존 이용권·월정석·단건 결제 정책 유지. 원본 참조 imagegen으로 5용도 그림 제작 완료.

운영 배포, 실 LLM, 실결제, 운영 DB 쓰기, 운영 환급은 승인되지 않았고 실행하지 않았다. 판매는 false, fulfillmentReady false, 부속정책 draft/effectiveAt null. 법정대리인/본인 확인 발급자·AI 계약/국가/학습 이용·보관기간·약관 공지 미확인을 임의 승인하지 않는다. 기존 구매 열람/복구/환급은 판매 off와 독립한다.

## 작업 규칙과 함정

- 공통 PG/원장/provider/YEONGNYANGI_QUEUE 재사용. neo 주문·lease/CAS·동의 fence는 독립 collection/route. 영냥이 requestId로 위장하지 않는다.
- 출생시간 미확인 시 시주·대운/세운 시기 사실을 만들지 않는다. 기존 승인 격국의 coreYongshin null·희신/기신 미평가를 유지한다.
- 부모 결제/프로필소유/User.guardianConsent/체크박스는 자녀 동의 증거가 아니다. 새 생일 저장/개인화 구매 fail-closed.
- 기존 결과는 저장·접근 가능 뒤 완료. 생성 시작=환급 불가 아님. 원 PG/월정석/이용권 증빙으로 멱등 취소·복원. 탈퇴 전 미결정산은 child 원문부터 지우고 최소 거래 owner만 보존한다.
- 전체 Node 초기6106 중6092pass/14fail. 신규 카드 다국어11/broadselector2 수정후 관련3suite13/13; 보관함 displayregistry수정후7/7. analytics추가5/5·기존57/57통과.
- 전체 Jest509suites통과/7실패/1skip,8930tests통과/61실패/1skip. 실패는 판매off제품을 일반판매fixture로 선택한5suite/후기분류1/전달분류1. 수정후 AppStore126/126,prepare20/20,관련5suite44/44,후기16/16,전달6/6. 실패전부재검증했고 전체를 재실행했다고 주장하지 않는다.
- official check:fast critical은 같은계획/mocknetworkguard로 중단점재개. 나머지 정책/인증/결제/복구/Worker빌드/encoding통과. 최초paid76/78실패2(freeze/profileguard)도 각각수정후통과. 마지막Worker변경후dry-runbuild/lint통과,최종TS변경후typecheck통과.
- 커밋트리 check:pre-push 통과. 원격통합후 다시필요. 상세 명령·실측은 IMPLEMENTATION_STATUS.md·FULFILLMENT.md·QA_VISUAL.md. 임시원시로그/캡처는 작업정리시삭제하므로 그 경로를 재개근거로 삼지 않는다.
- 새 외부 API/결제 검증은 mock. 사주+관심 데이터는 완전 익명이라고 주장하지 않는다.
- browser33 finish, 로컬 mock dev56096 종료/24518·24519 listen없음 확인. 임시자료 .tmp 정리. unpushed commit이 있는 worktree를 강제 삭제하지 않는다.

## 설계

`SYSTEM_ANALYSIS.md`: 실제 엔진/함수/재사용 범위. `DATA_PRIVACY_SPEC.md`, `POLICY_REVIEW.md`: 실제 처리와 남은 승인. `CURATION_AND_REPORT.md`:18분야/근거/8장스키마. `FULFILLMENT.md`:13경합/실패 시나리오. `ASSETS.md`:승인원본/생성본/WebP11개. `QA_VISUAL.md`:실제 desktop/mobile검수. 설정과 정책 정본은 lib/neo-education/product.mjs/policy.mjs.

- 입력3화면/6학령/부모관찰·아이표현·부모관심 분리. 다자녀 subject/receipt 고정.
- 구조·명식 digest·근거ID·승인 catalog/source·PII·독립 의미검증 후 저장. 예시는 isExample true로 유료저장불가.
- 기록은 /records/ 및 구매내역에서 전용리더 /neo-education/?orderId= 로 재열람. owner 재검사. 결과 analytics제외.
- 기존 약관·방침 효력일 유지, 신규 부속초안 링크만 추가. 동의발급기 미구현은 판매활성화조건.

## 단계

- [x] 기존 엔진/결제/프로필/캐릭터 분석 및 기본골격
- [x] 개인정보·선택형 입력, 철회/삭제/탈퇴정산 연결
- [x] 명리 구조·카탈로그·리포트 검증·생성 연결
- [x] 서버 결제·큐·복구·재시도·환급·통합 보관함
- [x] 승인 원본 기반 이미지·프리미엄 입력/결과/UI
- [x] 현행 법령 검토·미시행 부속정책·출시 차단조건
- [x] 실제 mock browser:1440/390 화면,360 키보드/overflow,다자녀,실패재시도/취소
- [x] 로컬 critical 검사/실패 targeted 재검증 및 결과기록 (기존 skip1 제외)
- [x] 검증변경 commit·커밋트리 pre-push
- [ ] 기존 main CI 복구 확인 후 최신 main통합·FFpush·CI1회확인
- [ ] 전달후 handoff done 및 자기 worktree 배수

## 바로 재개할 순서

1. 이 worktree에서 `git status --short`, `git fetch origin`, `gh run list --workflow pr-ci.yml --branch main -L 1 --json status,conclusion,headSha,url`로 1회 확인한다. 같은 실패를 폴링하지 않는다. 미복구라면 코드 변경 없이 기존 원인과 보존 상태를 알린다.
2. main이 정상일 때 `git merge --no-edit origin/main`으로 타 작업을 보존해 통합한다. 뷰티 변경과 충돌할 가능성이 있는 picker/결제orders/paid registry는 양쪽 의도를 유지한다. root main은 건드리지 않는다.
3. 관련 변경 검사와 정본 build-home-funnel/sync/sitemap을 필요한 범위에서 수행하고 commit한다. `npm run check:pre-push` 통과 후 `git push origin HEAD:main` (force금지). push는 배포가 아니다.
4. 최종 CI를1회 확인해 결과/진행중 URL을 보고한다. 자기 문서done처리 후 다른 checkout에서 `npm run worktree:remove -- D:\Development\code-destiny\.worktrees\neo-education-20261129-210233`로 정션을 안전하게 제거하고 배수한다. 원격에 없는 커밋이 있으면 강제 제거하지 않는다.
