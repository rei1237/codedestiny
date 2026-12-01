---
status: in-progress
updated: 2026-12-01
next: 캐시 적중 시 엔진 호출 0회, 조회 무쓰기와 저장·철회 경합을 구현하고 mock 검증한다.
---

## 첫 행동
이 문서가 위치한 작업 트리에서 git status, git log -1을 확인한다. 루트는 674커밋 뒤이며 다른 작업이 있어 편집하지 않는다.

## 지금 상태
D:/Development/code-destiny/.tmp/worktrees/life-consultation-20261201-213436, wt/life-consultation-20261201-213436. 기준 73780fb1863bb40d245926ed11842f9adf2c185c. 가드와 계산 projection 커밋 dce2c99bdd, 관련 Jest 106개 통과.

## 승인 상태
2026-12-01 사용자 “PLEASE IMPLEMENT THIS PLAN”. 전체 상담의 쉬운 해설·결제 후 전달 개선 운영 배포 1회 승인. 인생 경험 플래그 OFF. 실 LLM·결제·운영 DB 쓰기와 데이터 이전은 별도다.

## 작업 규칙과 함정
NODE_OPTIONS로 scripts/lib/mock-network-guard.cjs의 슬래시 표기 절대경로를 넘긴다. 격리된 로컬 Swiss 서버를 위해 loopback 권한이 필요할 수 있다. 기존 골든을 갱신하지 않는다. 소유자/동의 경계와 유료 저장 결과 보존. 작업 트리의 .env 하드링크를 편집하지 않는다.

## 설계
기존 P1~4와 saju-ai 핀에서 이어간다. 소비자별 명시적 선택과 생성 직전 동의 재검사. 캐시는 계산 입력·버전에 귀속하며 메모를 읽지 않는다. 기본/질문 상담은 각 장 근거·쉬운 뜻·생활 적용·행동을 다룬다. 기준·잔여 범위는 사용자가 승인한 계획을 따른다.

## 단계
- [x] 캐시 hit 재계산과 가드 오교정 재현. 가드와 계산 projection 수정.
- [ ] 캐시·저장·철회·재개. 엔진 경계와 localStorage 검증.
- [ ] 다섯 소비자 연결과 실제 전달·복구 검증.
- [ ] P5 사주 마커, P6 다이어리, i18n·실화면 검수.
- [ ] 영냥이 기본/질문·전체 유료/비LLM 편집 검수와 개선.
- [ ] 199개 기준 직접 비교, check:fast, pre-push, main CI, 승인된 운영 전달, 정리.
