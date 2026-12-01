---
status: done
updated: 2026-12-01
next: 운영 반영 여부는 이 문서를 포함한 main SHA의 공식 CI와 Cloudflare 릴리스 기록으로 확인한다. 후속 인생 경험 활성화는 법무 검토와 별도 승인부터 진행한다.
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
- [x] 라이트 카탈로그 67키와 추가 결정형 10키의 편집·표시 경계를 검수했다. 실제 원고 9개 개선. 기존 구매 결과 HTML 해시가 달라진 2개는 원복했다. 0508fe50ae. 서비스별 범위는 docs/context/llm-service-editorial-coverage.md.
- [x] 실제 WebView 133·Android API 36 AVD 사주 셸, 데스크톱 Chromium 사주·다이어리 360/960. 앱인토스 mock 36개. 실기기 토스와 실결제·실 LLM은 미검증.
- [x] 7448184b02에서 기준 73780fb186와 199개 직접 비교 재통과. Gemini 토큰 계수·생성 중 철회, Workers AI 폴백의 원본 전송과 기존 횟수를 검증했다. P2의 계정 귀속 옛 자료만 가져오며 사용자가 건너뛰거나 서버 저장이 성공하면 해당 제안을 닫는다.
- [x] 자동 critical에서 최초 문서 EOF, auth listener/paid UI cache pin, payment-freeze asset URL, 카드 삭제 조건, 코덱스 호출점과 사이트맵 드리프트를 수정했다. 셸 cache-bust 변경 후 8c6170f66b의 공식 pre-push 통과. Node 처음 6개 checkout fixture 실패 후 6,331 통과·기존 skip 1. Jest 전체 실행의 유일한 실패는 영냥이 준비 라우트의 추가 의존성 인자였다. 3d5c909ce0에서 소유자와 지연 로더를 함께 검증, 해당 46개 통과.

## 전달과 후속 운영

구현 인수인계를 닫는다. 배포의 정본은 GitHub Actions의 Release Cloudflare Pages and Worker에서 이 문서를 포함한 SHA가 Pages와 Worker 검증을 통과한 기록이다. main push만으로 운영 배포되지 않는다. 허용된 운영 반영은 상담 콘텐츠와 결제 후 전달 개선 1회이며 인생 경험 소비자·입력 플래그는 기본 OFF다. 이후 별도 활성화는 인생 경험 선택항목과 전송 고지의 법무 검토·시행 및 운영 승인에서 시작한다. 롤백 시 신규 선택을 중단하며 기존 완료 결과·키 없는 구판·기존 분석 버전을 읽는 경로는 유지한다.

실행 디렉터리 D:/Development/code-destiny/.tmp/worktrees/life-consultation-20261201-213436. 문서 위치는 이 디렉터리의 docs/handoff/life-consultation-2026-12-01.md. 이미 전달된 완료 결과를 재생성하거나 결제하지 않는다.
