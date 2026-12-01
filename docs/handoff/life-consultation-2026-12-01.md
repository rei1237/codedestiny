---
status: in-progress
updated: 2026-12-01
next: 전체 변경 검증과 sitemap 원장 검사 후 커밋된 트리에서 pre-push, main 전달, 승인된 운영 릴리스 1회를 진행한다.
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

- [x] P1/P3/P4 캐시 적중 시 추가 계산 0회, GET 읽기 전용, 메모 제외, 삭제·동의 경합, 엔진 지원 경계. dd97161723, 103f0896c4, e177619d33.
- [x] 여섯 소비자의 신규 실행 핀·기존 주문 보존·최종 요청 재확인. 사주 324afb8c35, 찻집 f4cd999ff4, 영냥이 200809e05b 및 e26b79dabe, 네오 c13f5ec01c, 인연의 서 7eb2292045, 초융합 3072bc1549. 세부 표는 docs/context/life-calibration.md.
- [x] 사주 마커와 목록, 다이어리·월간 체크인·서로 다른 해의 분야 피드백. be82063606, 10951c82fd, b059025722, b67130ceab. mock 실제 Chromium 360/960에서 확인. 계정/선택 프로필 변경과 OFF, 원본 계산 점수·곡선 회귀를 확인했다.
- [x] 기본 상담 및 질문 상담 8개 장의 근거·일상어·직답, 구판 프롬프트·완료 결과 복원. 0d1d23e1dd, 6743b0cd7d. 고정 mock 199개 기준 원값·금액·주문·지문·목차 1차 비교 통과.
- [x] 73780fb186 기준 main CI 및 종전 운영 배포 46647640005 성공 확인. 이 배포는 이번 변경의 운영 배포가 아니다.
- [ ] 비LLM 카탈로그 원고 검수 및 최종 서비스별 mock 제공자 검증, Android 가용 환경 검사.
- [ ] 검증기 최초 실패(문서 EOF, auth listener/paid UI cache pin, payment-freeze asset URL, profile delete 조건, codex provider 호출점)를 수정했다. 78개 유료 gate·변경/전체 린트 통과 후 sitemap drift 발견. 최종 소스에서 원장 검증·최종 199개·pre-push·main CI·승인된 운영 배포 1회.
- [ ] 운영에서 Pages와 Worker가 같은 SHA임을 확인하고 자기 워크트리 배수. 보정 플래그는 켜지 않는다.

실행 디렉터리 D:/Development/code-destiny/.tmp/worktrees/life-consultation-20261201-213436. 문서 위치는 이 디렉터리의 docs/handoff/life-consultation-2026-12-01.md. 이미 전달된 완료 결과를 재생성하거나 결제하지 않는다.
