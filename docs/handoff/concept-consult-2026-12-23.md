---
status: in-progress
updated: 2026-12-27
next: 결과 화면 개편의 운영 배포 1회. 사용자 결정 대기 — 상품별 판매 열기(서버·화면 스위치 둘 다), 스테이징 테스트 결제 완주 확인, 2회차 실제 생성, 규칙 표 4개 명리 검수
---

# 신규 컨셉 상담 · UI/UX 통합 개편

## 첫 행동

1. `git branch --show-current`, `git status`, `git pull --ff-only` 로 main·clean 을 확인한다.
2. 아래 "질문형 8종" 절과 승인 표의 마지막 두 줄을 읽는다. 등록 지점은 [02-framework.md](../plans/concept-consult/02-framework.md) 15절.
3. 승인이 난 항목만 진행한다. 배포·판매 열기·실제 LLM·결제는 항목마다 따로 승인을 받는다.

## 질문형 8종 (2026-12-27)

가격은 8종 모두 5,000원(50코인). 판매 플래그는 닫혀 있고 전부 mock 으로만 검증했다.

| 상품 | id | 장 | 마스터 | 판정 규칙 |
|---|---|---|---|---|
| 돈그릇 | `money-bowl` | 9 | 네오 | 기존 |
| 홀림 사주 | `nine-charm` | 7 | 서한비 | 기존 |
| 재회 판독 | `reunion-reading` | 9 | 서한비 | 기존 |
| 결혼 비책 | `marriage-secret` | 12 | 연이 | 기존 |
| 썸 판독 | `crush-reading` | 7 | 서한비 | `crushStage` — [정의서](../plans/concept-consult/03-products/crush-reading.md) |
| 사주 티어 | `saju-tier` | 5 | 네오 | `sajuTier` — [정의서](../plans/concept-consult/03-products/saju-tier.md) |
| 귀인과 악연 | `noble-and-foe` | 7 | 윤달 | `nobleType`·`nobleWindows` — [정의서](../plans/concept-consult/03-products/noble-and-foe.md) |
| 권태기 판독 | `slump-reading` | 9 | 연이 | `slumpVerdict` — [정의서](../plans/concept-consult/03-products/slump-reading.md) |

- **상품별로 여는 법**: 서버 변수 `CONCEPT_CONSULT_V1` 에 `concept-money-bowl,concept-nine-charm` 처럼 가격 키를 쉼표로 적으면 그 상품만 팔린다. `1`·`true`·`on` 은 전체다. 상품 화면은 빌드 변수 `NEXT_PUBLIC_CONCEPT_CONSULT_SCREENS` 로 따로 켜지며 지금은 스테이징 빌드에만 있다. 둘 다 켜야 고객이 살 수 있다.
- **사이트맵**: 여는 상품의 정의(`lib/concept-consult/products/<id>.mjs`)에 `seo.indexable: true` 를 넣고 `npm run sitemap:generate` 를 돌려 같은 배포에 싣는다.
- **진열대**: `/` 4장, `/ggulggul/` 8장. 원본은 `lib/catalog/question-shelf.mjs`, 마크업은 `render-question-shelf.mjs`, 동작은 `js/core/question-shelf.mjs`. `GET /api/concept-consult/status` 가 연 상품만 보이고, 닫혔거나 응답이 없거나 상품 화면이 없는 배포면 기존 상담 4장이 보인다.
- **닫았을 때**: 맛보기와 새 구매만 막는다. 이미 산 결과 읽기, 결제한 생성의 재개, 이어 묻기는 계속 열린다.
- **결과 화면(2026-12-27 개편)**: 표지(그림·상품명·결론·중요한 시기·오늘 할 일) → 장 본문 → 다음 장 버튼 → 공유·이어 묻기·보관함 순서다. 스타일은 `app/consultations/[slug]/_concept/concept-result.module.css`, 글자 크기는 `cd.readerFontSize.v1` 에 남는다. "오늘 할 일"은 `lib/concept-consult/summary.mjs` 가 고르며, 예고 문장이거나 할 일이 아니면 줄을 숨긴다. 한 문단으로 온 긴 글은 화면에서만 나눠 보이고 저장 원본은 그대로다. 보관함 재열람 화면(`app/records/view/`)은 공용이라 바꾸지 않았다.
- **측정**: 진열대 클릭 → 상품 도착 → 입력 완료 → 결제 시작·완료 → 결과 열람을 상품 키로만 남긴다(`docs/analytics-kpi.md`). 이용권이 바로 적용되면 결제창 없이 결과 열람으로 이어진다.
- **그림**: 원장 `docs/design/question-shelf-art.json`. 🔴 썸 판독 그림은 인물의 옷이 교복처럼 보여, 판매를 열기 전에 성인 복장 그림으로 바꾸기를 권한다.

## 지금 상태 (2026-12-23 기록)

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
| 2026-12-26 | (질문형 8종 지시서 1절 요약) 신규 4종의 정의·근거 추출·판정 규칙·화면·가격 등록, 진열대, 그림 8장, main 커밋과 push | 구현과 push 까지. 운영·스테이징 배포, 플래그 켜기, 실제 LLM, 결제, 동결 파일, 앱·앱인토스 판매는 승인 없음 |
| 2026-12-26 | "참고로 유료 서비스이니까 모두 5천원으로 가격은 설정해줘" | 질문형 8종 전부 5,000원. 지시서의 가격표와 "기존 상품 가격 변경 미승인"보다 우선. `egypt-oracle` 과 다른 상담 가격은 그대로 |
| 2026-12-27 | "실제 LLM 생성 8종이랑 스테이징 테스트 결제 승인할게 진행해줘" | 상품별 실제 생성 정확히 1회씩(8종 모두 소진)과 스테이징 배포·테스트 결제 1회. 2회차 생성, 운영 배포, 운영 플래그 켜기, 실결제, 동결 파일, 앱 판매는 승인 없음 |
| 2026-12-27 | "이대로 적용해서 서비스에 반영시켜줘" | 운영 배포 1회. 판매·화면 스위치 켜기는 원문에 없어 승인으로 보지 않는다 |
| 2026-12-27 | "결과화면의 UI/UX만 좀 보기 좋게 최고의 디자이너로서 적용해줘" | 컨셉 상담 8종의 결과 화면만. 입력·결제·생성·판정 규칙과 공용 부품은 그대로 |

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
- [ ] Phase 2 검증 기준(스테이징 테스트 결제 완주) — 2026-12-27 승인. 로그인과 카드 인증은 사용자가 한다. 스테이징 배포와 안내는 끝났고, 결제를 마쳤는지는 아직 확인하지 못했다
- [x] Phase 3 구미호 사주(홀림 사주)와 1차 4종 등록
- [x] 질문형 8종(신규 4종 포함)·진열대·상품 첫 화면·전달 시나리오 9개(mock)
- [ ] 규칙 표 4개 명리 검수 — 사용자
- [x] 상품별 실제 LLM 생성 1회(2026-12-27, 94호출 약 0.241달러, 8종 모두 200). 분량 부족·보강이 초안을 베낌·내부 이름 노출·지난 날짜 안내를 지시문과 검사에서 고쳤다. 고친 뒤의 실제 글은 아직 확인하지 않았다
- [x] 결과 화면 개편(2026-12-27)
- [ ] 고친 지시문으로 2회차 실제 생성, 상품별 판매 열기 — 승인 대기
- [ ] 이후 Phase 는 지시서 순서와 Gate 0 결정에 따른다
