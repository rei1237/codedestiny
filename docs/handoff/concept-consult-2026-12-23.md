---
status: in-progress
updated: 2026-12-23
next: Gate 1 결정(01-design-system.md 9절의 G1-3·G1-4·G1-5)을 받은 뒤 토큰과 공통 컴포넌트를 새 경로에만 구현하고, 02-framework.md 를 써서 Gate 2 에서 멈춘다
---

# 신규 컨셉 상담 · UI/UX 통합 개편

## 첫 행동

1. `git branch --show-current`, `git status`, `git pull --ff-only` 로 main·clean 을 확인한다.
2. [docs/plans/concept-consult/01-design-system.md](../plans/concept-consult/01-design-system.md) 9절(Gate 1 질문)과 11절(건드릴 파일)을 읽는다. 배경은 [00-audit.md](../plans/concept-consult/00-audit.md) 7절이다.
3. 사용자가 Gate 0 결정을 줬는지 확인한다. 주지 않았으면 ★ 질문을 다시 묻고 멈춘다.

## 지금 상태

- 단계: Phase 0 완료, Gate 0 결정 받음, Phase 1 설계 문서 완료, **Gate 1 승인 대기**.
- 산출물: `docs/plans/concept-consult/master-prompt.md`(지시서 원문), `00-audit.md`, `00-audit-evidence/`(섹션 9개 + 키별 원자료), `01-design-system.md`(Phase 1 설계안).
- 기준 커밋: origin/main `95203061fa`(Phase 0 문서 커밋). 코드 수정 없음.
- 멈춘 이유: 지시서가 Phase 1 을 설계 문서까지만 하고 Gate 1 에서 멈추라고 정했다. 결제·세계관 질문 셋(G1-3·G1-4·G1-5)은 답이 필요하다.

## 승인 상태

| 날짜 | 원문 | 범위 |
|---|---|---|
| 2026-12-23 | "Phase 0만 수행하고 Gate 0 보고 후 멈춘다." | 진단과 문서까지. 코드 수정·결제·가격·삭제는 승인 없음 |
| 2026-12-23 | "토큰 체계도 가장 좋은 걸로 통일하는게 좋다고 보여진다" | 디자인 토큰 3체계 통일 방향. 기준 체계는 Phase 1 설계에서 제안 |
| 2026-12-23 | "전부 추천안" | 00-audit.md 7.3 의 Q1~Q20 전부 추천안으로 확정(★ 포함). Phase 1 은 설계 문서까지. 코드 구현은 Gate 1 승인 뒤 |
| 2026-12-23 | "내가 따로 말하지 않은 결정은 추천안으로 진행하되, 결제·가격·세계관·삭제에 관한 것은 반드시 묻는다." | 00-audit.md 7.3 의 ★ 표시 질문은 답을 받아야 한다 |

## 작업 규칙과 함정

- 지시서의 "Phase 마다 브랜치 + PR", "새 세션", `_graveyard/` 는 레포 규칙과 달라 레포 규칙을 따른다(00-audit.md 7.2).
- 과금 LLM 호출·실결제·운영 쓰기 금지. 성능의 기각된 시도는 다시 하지 않는다(00-audit.md 5절).
- 같은 화면을 다루는 프로그램이 셋 더 있다: `docs/handoff/master-completion-2026-12.md`, `docs/handoff/flow-v2-payment-redesign-2026-12-19.md`, `docs/handoff/discovery-ux-2026-12.md`. 관계는 Q7 로 묻고 있다.
- 진단 수치는 화면을 띄우지 않고 코드로 센 것이 많다. 실측·코드·추정 구분은 00-audit.md 머리말 표기를 따른다.

## 설계

`docs/plans/concept-consult/01-design-system.md`. 요지: 토큰은 `--cd-*` 하나 + `data-cd-theme`(연이·neo·night·toss), 간격은 4px 격자 `--cd-space-*`, 공통 컴포넌트 14종은 `app/components/ds/`, 표준 동선은 상품 화면 하나에서 입력·맛보기·결제(재방문 3탭·신규 6탭).

## 단계

- [x] Phase 0 진단 — `00-audit.md`
- [x] Gate 0 — "전부 추천안"(2026-12-23)
- [x] Phase 1 디자인 시스템 설계 문서(`01-design-system.md`)
- [ ] Gate 1 — 사용자 결정(G1-1~G1-5)
- [ ] Phase 1 구현(토큰·컴포넌트, 새 경로만) + `02-framework.md` → Gate 2
- [ ] 이후 Phase 는 지시서 순서와 Gate 0 결정에 따른다
