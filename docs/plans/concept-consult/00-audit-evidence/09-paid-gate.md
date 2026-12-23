# 09 결제 정책·신규 SKU 영향 (paid-gate-auditor 보고, 소스 읽기만 — verify 미실행)

경로는 워크트리 기준. 지시서 = docs/plans/concept-consult/master-prompt.md

## 지시서 ↔ 레포 차이
1. 지시서 :100 "이용권→월정석→코인 차감 순서"는 레포에 없음. 코인은 폐지된 내부 단위(차감 불가): docs/context/payment-gating.md:273, docs/payment-policy-flow.md:33, :96-101(legacyCoinDisabled). 실제는 이용권 판정 뒤 단건·월정석 중 사용자가 하나 선택(payment-gating.md:23-33 "상담마다 결제 수단 하나만 차감"), :248 은 게이팅 순서일 뿐.
2. 꿀방울이 네 번째 재화(payment-gating.md:38) — 지시서 누락.
3. pricing.app.ts 없음. 앱 가격 정본 worker/lib/app-store-pricing.js, 배율 1.0(앱가=웹가). Play 티어 표(:41-64)에 59/99/149/199/299코인 없음 → 미등록 null fail-closed(:150), productId 재사용 금지(:38-39). Console 등록이 코드 배포보다 먼저(docs/payment-policy-flow.md:126, payment-gating.md:152-161). 신규 SKU 5개 사람이 등록.
4. 토스: 승인 5건뿐(worker/toss/catalog.js:28-40), :5 지어낸 SKU 금지, 승인가=공급가×1.1. 신규 상품은 콘솔 등록+코드 변경 없이는 판매 불가.
5. 지시서 :131 "정의 파일 1개로 상품 추가" 불가 — 최소 9곳.
6. 지시서 :92 브랜치·PR ↔ CLAUDE.md 절대 규칙 3. _graveyard 없음.
7. 지시서 :101 forward-fix 근거는 config/payment-freeze.json:64("스키마는 추가만") 1건뿐. KV/R2 규칙 미확인.

## 동결(config/payment-freeze.json)
구간 4(index.html 3함수, js/destiny-profile.js 1함수), 전체 파일 3(app/_lib/billing-client.ts, app/hooks/useCoinGate.ts, lib/payment/portone.ts), 줄 수 상한 2(worker/routes/billing.js 6494, payments.js 3869). :4 --update 를 같은 커밋에. :61 paid-feature-registry.js 는 비동결.

## 신규 유료 상품 1개 추가 시 건드릴 곳
| 곳 | 근거 | 동결 |
|---|---|---|
| 등록소 4개 표(내부 키·가격표·per_use 목록·별칭) | worker/lib/paid-feature-registry.js:54, :242, :616, :919 | 아니오 |
| Play 티어 | worker/lib/app-store-pricing.js:41-64 | 아니오 |
| 토스 승인 SKU·정규식 | worker/toss/catalog.js:28-40 | 아니오 |
| 표시 카탈로그 + i18n 12벌 | lib/catalog/product-catalog.mjs, i18n/authored/catalog-01.json | 아니오 |
| 워커 라우트(증빙 검증·생성) | 선례 worker/routes/neo-operation-room.js | 아니오 |
| LLM 큐·전달 계약 등록 | verify:paid-llm-queue-coverage, verify:paid-llm-delivery | 아니오 |
| 프론트 게이트 호출 | app/hooks/useCoinGate.ts, app/_lib/billing-client.ts 를 고치면 | 예 |
| billing.js·payments.js 줄 추가 | 줄 수 상한 | 예 |
| CI 배선 | .github/workflows/paid-flow-gates.yml, scripts/lib/change-risk.mjs:115-170 | 아니오 |
게이트 훅은 호출만 하면 동결 회피. 신규 라우트·페이지는 Paid Flow Gates 트리거에 자동 포함 안 됨(payment-gating.md:265).

## 5단계 가격 × 이용권·월정석
등급 상한 lib/payment/pass-policy.js:35-39 (50/100/300코인/무제한), 월정석 환산 worker/lib/billing-policy.js:1-2, :64-66.
| 가격 | 코인 | 작은 | 중간 | 큰 | 패밀리 | 월정석 |
|---|---|---|---|---|---|---|
| 5,900 | 59 | 불가 | 가능 | 가능 | 가능 | 불가(최소 10,000원 미달) |
| 9,900 | 99 | 불가 | 가능 | 가능 | 가능 | 불가 |
| 14,900 | 149 | 불가 | 불가 | 가능 | 가능 | 1,490개 |
| 19,900 | 199 | 불가 | 불가 | 가능 | 가능 | 1,990개 |
| 29,900 | 299 | 불가 | 불가 | 가능 | 가능 | 2,990개 |
- 초과 판정 worker/payments/passes.js:406-448(price_exceeds_pass_limit), 월정석 제외 paid-feature-registry.js:439-443, :514-529.
- 작은 꿀단지는 신규 11종 전부 못 엶. 9,900원은 100원 차로 월정석 막힘. 14,900원은 중간에서 빠짐. 5,000/10,000/15,000 식이면 경계 달라짐(가격 결정 사항).
- 구버전 보유자 큰 등급 상한 200코인(app-store-pricing.js:89) → 29,900원 미커버. 14,900원 = 작은 꿀단지 판매가와 동액.

## 후속 질문 횟수 선례(추가 과금 없음, 상품별 상수+결과 문서 카운터, 공용 모듈 아님)
- 네오 팩폭 작전실 2회: worker/lib/neo-refinement-contract.js:1, :7-9; worker/routes/neo-operation-room.js:2195, :2211(409 REFINEMENT_LIMIT_REACHED), :108(실패 시 미소모). 8섹션 재생성이라 무거움.
- 퓨전 3회: worker/lib/fusion-followup.js:13, :40, 원 결제 증빙 재검증 :18-23 — 재사용 후보로 더 가까움(추정).
- 운명 찻집 1회: worker/lib/fortune-tea-follow-up-contract.js:2, :6; worker/routes/fortune-tea-house.js:6497, :6684-6685.
- 등록 worker/lib/followup-feature-registry.js:1-8.

## 무료 맛보기
금지 패턴 ①~⑦(payment-gating.md:255)엔 직접 안 걸림. 걸리는 곳: 무결성 원칙 ③ "유료 본문은 서버만 만든다"(docs/payment-policy-flow.md:110); FLOW_V2 시트 예외 범위 밖 "미리보기 id"(payment-gating.md:262); 지시서 :123 "이용권 있으면 바로 사용"은 로컬 스냅샷 확답일 때만(진입 시 서버 조회=패턴 ②). 허용 선례: 라이트 궁합(payment-gating.md:81-91).

## 기존 구매 결과 보존
docs/context/library-preservation.md:8-9, :42(retentionUntil:null); payment-gating.md:142-150(가격 스냅샷·재가격·회수 금지). featureKey 변경·삭제 금지, 새 가격은 새 주문만.

## 별도 승인 필요
기존 상담 가격 조정(payment-gating.md:340, 지시서 :181-182; Play SKU 는 영구 점유) / Play SKU 5개·토스 상품 등록(외부 콘솔) / 월정석 하한·등급 상한 변경 / 새 결제창 렌더러·FLOW_V2 소비처 추가(payment-gating.md:256-268, :272) / 동결 파일 수정 / 스테이징 테스트 결제(지시서 :150; 1,000원 모드 payment-gating.md:294-318).
비상 판매 중지: env PAYMENT_SALE_PAUSED_FEATURE_KEYS (worker/payments/catalog.js:172).
위험 설계: 상품 전용 결제 화면(⑥), 이용권 서버 조회 선검사(②), 월정석 불가 처리를 클라이언트에서(④ — getPaidFeaturePaymentPolicy 에 맡김), 가격에 cost 렌더(payment-gating.md:273).

## 결제 verify
문서 지정 8종(payment-gating.md:271, docs/PAYMENT_AND_ACCESS.md:159-172): billing-pass-policy, checkout-pass-card, payment-choice-parity, paid-gate-ui, portone-single-payment, paid-feature-billing-policy, ai-prompt-billing-policy, payment-reconcile.
신규 상품 추가분: payment-freeze, paid-access-integrity, pass-tier-policy, app-store-pricing, app-store-billing-policy, i18n-price-drift, paid-gate-price-coverage, paid-llm-queue-coverage, paid-llm-delivery, paid-service-offer, payment-policy-md, paid-resume-wiring, paid-gate-no-dead-end. 마지막 npm run check:payment.

## 미검증
verify 실행 결과 전부; 렌더러 3종·미러 정합; payment-gating.md 205-238·343-464; PAYMENT_POLICY.md 2027-01-01 이후 가격 정책; 5,900원과 MIN_PASS_COVERABLE_COIN=50(worker/lib/profile-limits.js:404) 영향.
