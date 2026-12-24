---
status: in-progress
updated: 2026-12-24
next: 홀림 사주가 스테이징에 열려 있다(e4fda350c3, 화면 스위치는 스테이징 빌드 전용 NEXT_PUBLIC_CONCEPT_CONSULT_SCREENS=staging, 판매 플래그는 worker/wrangler.staging.toml 의 CONCEPT_CONSULT_V1. 운영은 둘 다 닫힘). 의도 등록 404 수정(f60b40b94a)은 운영에도 반영됨. 다음은 사용자 검수 — 스테이징 테스트 결제 1회와 실LLM 1회(승인됨, 미실행. 실LLM 은 docs/context/ai-and-db.md 런북의 시크릿 2개를 사용자가 넣어야 한다). 추가 스테이징 배포·운영에서 켜기·9,900원 외 가격 등록은 새 승인이 필요하다. main PR CI 는 8ee6cb3131(카카오, 다른 세션)의 토스 records-refresh 테스트 mock 누락으로 빨강.
---

# 신규 컨셉 상담 · UI/UX 통합 개편

## 첫 행동

1. `git branch --show-current`, `git status`, `git pull --ff-only` 로 main·clean 을 확인한다.
2. [docs/plans/concept-consult/02-framework.md](../plans/concept-consult/02-framework.md) 14절(Gate 2 질문)과 12절(건드릴 파일)을 읽는다.
3. Gate 2 결정은 받았다(아래 승인 표). `git log` 와 `git status` 로 Phase 2 구현이 어디까지 커밋됐는지 확인하고 이어서 한다.

## 지금 상태

- 단계: Phase 0·1 완료, **Phase 2 공통 틀 구현 완료**(커밋 `485d041232`, 플래그 `CONCEPT_CONSULT_V1` 기본 OFF, 상품 0개라 모든 요청 404, 가격 등록 없음). mock 검증만 했다. 구현 기록과 Phase 3 선결 과제는 `02-framework.md` 15절.
- 산출물: `docs/plans/concept-consult/master-prompt.md`(지시서 원문), `00-audit.md`, `00-audit-evidence/`(섹션 9개 + 키별 원자료), `01-design-system.md`(Phase 1 설계안).
- 기준 커밋: origin/main `95203061fa`(Phase 0 문서 커밋). 코드 수정 없음.
- 멈춘 이유: 지시서의 Phase 2 검증 기준(구미호 사주가 스테이징에서 테스트 결제로 끝까지 통과)은 가격·상품 등록과 스테이징 배포·테스트 결제·실LLM 호출이 필요하고, 이는 따로 승인받기로 했다(G2-1·G2-4).

## 승인 상태

| 날짜 | 원문 | 범위 |
|---|---|---|
| 2026-12-23 | "Phase 0만 수행하고 Gate 0 보고 후 멈춘다." | 진단과 문서까지. 코드 수정·결제·가격·삭제는 승인 없음 |
| 2026-12-23 | "토큰 체계도 가장 좋은 걸로 통일하는게 좋다고 보여진다" | 디자인 토큰 3체계 통일 방향. 기준 체계는 Phase 1 설계에서 제안 |
| 2026-12-23 | "전부 추천안" | 00-audit.md 7.3 의 Q1~Q20 전부 추천안으로 확정(★ 포함). Phase 1 은 설계 문서까지. 코드 구현은 Gate 1 승인 뒤 |
| 2026-12-23 | "내가 따로 말하지 않은 결정은 추천안으로 진행하되, 결제·가격·세계관·삭제에 관한 것은 반드시 묻는다." | 00-audit.md 7.3 의 ★ 표시 질문은 답을 받아야 한다 |
| 2026-12-23 | "전부 추천안으로 진행해" | 01-design-system.md 9절 G1-1~G1-5 전부 추천안. 토큰·공통 컴포넌트를 새 경로에만 구현하고 02-framework.md 작성까지. Phase 2 구현·가격 등록·결제 파일 변경·삭제는 승인 없음 |
| 2026-12-23 | "전부 추천안으로 진행해" (02-framework.md 작성 직후) | 02-framework.md 14절 G2-1~G2-8 전부 추천안으로 해석: 새 가격은 9,900원 한 단계만, Phase 3 구미호 사주 때 등록 / 이용권 상한 불변 / 웹만 / mock 으로 끝까지 통과시킨 뒤 스테이징 배포·테스트 결제·실LLM 1회는 따로 승인 요청 / 새 라우트를 유료 흐름 게이트 대상에 포함 / 하한 80%·보강 1회 / 후속 질문 서버는 초융합 방식 / 플래그 기본 OFF. 승인 범위는 Phase 2 공통 틀 구현(플래그 OFF, mock). 동결 파일 변경·실결제·실LLM·배포·가격 일괄 등록·삭제는 승인 없음 |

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
- [x] Gate 1 — "전부 추천안으로 진행해"(2026-12-23)
- [x] Phase 1 구현(토큰·컴포넌트 14종·확인 화면, 새 경로만) + `02-framework.md`
- [x] Gate 2 — "전부 추천안으로 진행해"(2026-12-23)
- [x] Phase 2 공통 틀 구현(플래그 `CONCEPT_CONSULT_V1` OFF) → mock 검증
- [ ] Phase 2 검증 기준(스테이징 테스트 결제 완주) — 승인 대기
- [ ] Phase 3 구미호 사주 — 도화·홍염·월운 근거 추가가 선결(`02-framework.md` 15절)
- [ ] 이후 Phase 는 지시서 순서와 Gate 0 결정에 따른다
