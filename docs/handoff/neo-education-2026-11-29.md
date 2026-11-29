---
status: in-progress
updated: 2026-11-29
next: 로컬 최종 검사·커밋을 완료한 뒤, 기존 main CI 실패가 해결된 상태에서만 origin/main 통합과 pre-push·전달을 진행한다.
---

# 네오의 별빛 진로 지도 · 구현 및 전달 기록

## 첫 행동

`docs/neo-education/IMPLEMENTATION_STATUS.md`와 이 문서를 읽는다. 아래 격리 worktree에서 진행한다. 원래 main은 타 세션 dirty·diverged 상태이므로 reset/stash/checkout하지 않는다. 최신 원격 CI가 실패하면 그 위에 새 push를 쌓지 않는 저장소 규칙을 따른다.

## 지금 상태

- 작업 디렉터리: `D:\Development\code-destiny\.worktrees\neo-education-20261129-210233`
- 브랜치: `wt/neo-education-20261129-210233`
- 현재 HEAD: `a2eecbf2b3` (이후 구현은 검증 후 이번 세션에서 커밋 예정)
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
- 전체 Node 초기 6106 중6092 pass/14 fail. 신규 카드 다국어11, broadselector2, 보관함 displayregistry1. 범위 맞춘 수정 후 해당 suite만 재실행한다. 전체를 다시 돌리지 않는다.
- 로컬 official check:fast critical을 중단점부터 같은 계획·mock network guard로 재개했다. 현재 `.tmp/neo-after-node.log`, exec61945에서 Node 이후 검증 진행. 최초 paid76/78 실패2개(freeze/profileguard)는 각각 수정 후 통과했다.
- 새 외부 API/결제 검증은 mock. 사주+관심 데이터는 완전 익명이라고 주장하지 않는다.
- browser33 실제로 본 뒤 finish 완료. 로컬 mock dev56096은 최종 중지 필요. 임시자료 .tmp만 정리. unpushed commit이 있는 worktree를 강제 삭제하지 않는다.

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
- [ ] 로컬 critical 남은 검사/실패 targeted 재검증 및 결과기록
- [ ] 검증변경 commit·커밋트리 pre-push
- [ ] 기존 main CI 복구 확인 후 최신 main통합·FFpush·CI1회확인
- [ ] 전달후 handoff done 및 자기 worktree 배수