# 02 — 컨셉 상담 공통 틀 설계 (Phase 2)

작성: 2026-12-23 · 상태: **설계만, 구현 전. Gate 2 승인 대기** · 지시 원문: [master-prompt.md](master-prompt.md) 130~146행

이 문서는 "질문 하나로 들어가는 유료 LLM 상담"을 **상품 정의 하나**로 늘려 갈 수 있게 하는 공통 틀의 설계다.
코드는 한 줄도 바꾸지 않았다. 아래에서 "실측"은 이 세션에서 코드를 직접 읽은 것, "조사"는 하위 조사 결과를 옮긴 것(줄 번호 포함, 구현 전에 다시 확인), "추정"은 확인하지 못한 것이다.

## 1. 한눈에 보기

- 생성·멱등·재개·환불은 **기존 서술 엔진을 그대로 쓴다**: `runPaidNarrativeDelivery`(worker/lib/paid-narrative-delivery.js:115, 실측). 새 파이프라인을 만들지 않는다.
- 새로 만드는 것은 네 가지다: ① 상품 정의 스키마와 등록소 ② 근거 추출 계층 ③ 공통 프롬프트 조립기와 가벼운 품질 검사 ④ 공통 후속 질문 라우트.
- 새 상품 한 개에 필요한 것: **정의 파일 1개 + 이미지 + 번역 키**. 단, 레포에는 손으로 등록해야 하는 표가 여럿 있어(4절), "정의 파일 1개만"은 지금 구조로는 불가능하다. 틀이 그 표들을 정의에서 **만들어 내거나, 빠지면 검사에서 막는** 방식으로 메운다.
- 화면은 Phase 1 공통 컴포넌트(app/components/ds)와 FLOW_V2 상품 화면(app/consultations/[slug])을 쓴다. 모달 전용 상품은 만들지 않는다.

## 2. 지시서와 레포가 다른 곳 (레포를 따른다)

| # | 지시서 | 레포 | 이 설계의 처리 |
|---|---|---|---|
| D1 | 실제 분량이 기준의 90% 미만이면 부족 챕터 재생성 | CLAUDE.md 코딩 원칙 17: 하한은 목표의 약 80% 이하, 분량 미달만으로 실패시키지 않는다 | 장 목표 = 단계 분량 ÷ 장 수, 장 하한 = 목표 × 0.8. 미달한 장만 **보강 1회**. 그래도 모자라면 통과시키고 기록만 남긴다(결과가 안 나오는 것이 최악) |
| D2 | 단계마다 "약 4,000자" 등 분량 | 상담 말투 정본: 글자 수를 약속하지 않는다(docs/context/consultation-voice.md) | 화면·상세에는 **장 수와 후속 질문 횟수만** 적는다. 글자 수는 내부 목표로만 쓴다 |
| D3 | 스트리밍 표시 | 서술 엔진은 장 단위 저장 + 202 폴링(조사) | "스트리밍" = 장이 완성되는 대로 화면에 붙는 것으로 구현한다. 글자 단위 스트리밍은 넣지 않는다 |
| D4 | 가격 5,900 / 9,900 / 14,900 / 19,900 / 29,900원 | 웹 단건가에 x,900원은 0건(00-audit-evidence/01-catalog.md:13), Play 티어 표에 59·99·149·199·299 없음, 토스는 승인 5건뿐(09-paid-gate.md) | 웹만 먼저 연다. 앱·토스는 콘솔 등록 전까지 **판매 불가(fail-closed)** 로 둔다. → Gate 2 질문 ★G2-1 |
| D5 | 이용권 → 월정석 → 코인 차감 순서 | 순서 고정이 아니다. 이용권 판정 뒤 사용자가 수단 하나를 고른다(docs/context/payment-gating.md:23-33) | 기존 게이팅 그대로. 틀은 차감 로직을 갖지 않는다 |
| D6 | 네오 = 팩트 직설 | 네오 LLM 본문은 존댓말(docs/context/design-canon.md:26), 대사만 반말 | 본문 존댓말 + 직설. 페르소나 원문은 레포 파일을 그대로 붙인다 |
| D7 | 후속 질문이 근거를 벗어나면 한계를 말함 | 결과에 면책·유보 문장 금지(consultation-voice.md:25) | "이 상담이 본 근거로는 여기까지 보인다"처럼 **범위를 한 문장으로** 말하고, 볼 수 있는 쪽으로 답을 잇는다. 면책 문구는 쓰지 않는다 |
| D8 | 후속 질문 최대 5회(마스터 단계) | 초융합 상한은 상수 3(worker/lib/fusion-followup.js:13, 실측) | 공통 라우트는 상한을 **상품 정의에서** 읽는다. 초융합 파일은 건드리지 않는다 |
| D9 | 무성 = 신비롭고 철학적 | 무성은 미성년 설정이라 친밀감·외모 표현 금지(worker/lib/expert-character-persona-text.js:12, 조사) | 공통 금지 규칙에 포함 |
| D10 | 검증 = 스테이징에서 테스트 결제로 끝까지 | 스테이징 배포는 수동 dispatch, 실LLM은 호출마다 1회 승인, 실결제 금지 | 기본 검증은 mock(8절). 스테이징 배포·1,000원 청구 모드 테스트 결제·실LLM 1회는 **각각 승인을 받은 뒤에만** 한다 → ★G2-4 |
| D11 | 감사 근거 문서(03-llm-pipeline.md:164)의 `worker/lib/paid-narrative-retry.js` | 그 파일은 없다. 실제는 `worker/routes/paid-narrative-retry.js`(실측) | 00-audit-evidence/03-llm-pipeline.md:164 를 이번 커밋에서 바로잡았다 |

## 3. 상품 정의 스키마

위치: `lib/concept-consult/products/<id>.mjs` (정의), `lib/concept-consult/registry.mjs` (모음·검증), `lib/concept-consult/tiers.mjs` (가격 단계).
워커와 앱이 같은 파일을 읽는다(순수 데이터, 함수 없음 — 판정 규칙만 이름으로 가리킨다).

```js
// lib/concept-consult/products/gumiho-saju.mjs
export default {
  id: "gumiho-saju",                    // 라우트 /consultations/gumiho-saju/ · featureKey "concept-gumiho-saju"
  brand: "ggulggul",                    // "ggulggul" | "yeongnyangi" — 보관함 분리 기준
  nameKey: "concept.gumihoSaju.name",   // 이름·질문·장 제목은 전부 i18n 키
  questionKey: "concept.gumihoSaju.question",   // 단 하나의 질문: "내 사주에 숨은 매력 포인트는?"
  master: "hanbi",                      // 페르소나·data-cd-master·말풍선
  engines: ["saju"],                    // 근거 추출기 이름(5절)
  inputs: ["birthDate", "birthTime?", "gender", "calendar"],   // ? = 몰라도 진행
  tier: "basic",                        // tiers.mjs 의 단계 이름
  chapters: [
    { id: "first-impression", titleKey: "concept.gumihoSaju.ch1", purpose: "첫인상에서 풍기는 분위기",
      evidence: ["dayMaster", "elementBalance"], weight: 1 },
    { id: "nine-tails", titleKey: "concept.gumihoSaju.ch2", purpose: "아홉 꼬리 중 주 1개·부 1개",
      evidence: ["tailType", "dohwa", "hongyeom"], weight: 1.2, rule: "gumihoTail" },
    // … ③ 내가 모르는 매력 ④ 매력이 죽는 순간 ⑤ 끌리는 사람 ⑥ 강해지는 시기 ⑦ 오늘부터 할 일 3가지
  ],
  preview: { facts: ["dayMaster", "tailType"], chapters: 0 },   // 무료 맛보기: 근거 사실 2개 + 잠긴 장 제목
  followUps: null,                      // null = 단계 기본값
  images: { hero: "…", card: "…", og: "…" },   // 크기·alt 는 기존 이미지 원장 규칙
  seo: { titleKey: "…", descriptionKey: "…", indexable: true },
  lifeCalibration: true,                // 좋았던/나빴던 연도 반영(LIFE_CALIBRATION_V1 이 켜진 소비자만)
};
```

등록소가 불러올 때 검사하는 것(어기면 **빌드·테스트 실패**, 조용히 통과시키지 않는다):

- 장 수가 단계 범위 안인가(`tierFor(product)` 와 `product.tier` 가 다르면 실패, 지시서의 "다르면 경고"보다 엄격하게).
- 장마다 `evidence` 가 2개 이상이고, 모두 그 상품 엔진의 근거 추출기가 내는 필드인가.
- `rule` 이름이 등록된 결정적 판정 함수인가.
- 번역 키가 저작 로케일(ko·en·ja·zh-CN·zh-TW)에 있는가, 이미지 파일이 있는가.
- `id` 가 기존 카탈로그·featureKey·별칭과 겹치지 않는가.

## 4. 정의 하나로 채워지지 않는 곳

지금 레포에서 유료 상품을 하나 더하려면 손으로 등록하는 표가 최소 9곳이다(00-audit-evidence/09-paid-gate.md "신규 유료 상품 1개 추가 시 건드릴 곳"). 틀의 처리는 이렇다.

| 곳 | 처리 | 동결 |
|---|---|---|
| 가격·per_use 목록·별칭 (worker/lib/paid-feature-registry.js) | 등록소가 정의에서 **행을 만들어 펼친다**(한 줄 import). 가격 값은 tiers.mjs 한 곳 | 아니오 — 그래도 가격 등록은 ★G2-1 승인 뒤 |
| 재개 허용 표 `SERVER_RESUME_PRODUCTS` (worker/lib/paid-narrative-adapters.js:6-20, 실측) | reportType `conceptConsult` 한 줄에 정의의 featureKey 목록을 펼친다 | 아니오 |
| 환불·복구·전달 계약 표 (consultation-recovery-registry.js, consultation-delivery-refund.js) | 서술 엔진 계열 한 묶음으로 **한 번만** 등록 | 아니오 |
| 표시 카탈로그 (lib/catalog/product-catalog.mjs) | 정의에서 만들어 펼친다 | 아니오 |
| 사이트맵 (scripts/generate-sitemap.mjs:105, slug 13개 고정 — 실측) | 정의의 `seo.indexable` 을 읽게 한 줄 바꾼다 | 아니오 |
| 보관함 (lib/records/service-registry.js) | `brand` 로 `/records/` 와 `/yeongnyangi/library/` 를 가른다. 공용 저장소 행 방식은 **추정** — 구현 첫 단계에서 코드로 확인 | 아니오 |
| Play 티어·토스 SKU | 만들지 않는다. 미등록 = 판매 불가 | 아니오 |
| 프론트 게이트 | 기존 훅을 **호출만** 한다(app/hooks/useCoinGate.ts 는 고치지 않는다) | 고치면 예 |
| CI 배선 (paid-flow-gates.yml, change-risk.mjs) | 새 라우트를 유료 경로로 분류하는 줄 추가 — 메모리 규칙 "CI 게이트는 지시 없이 추가 금지"에 걸린다 → G2-5 | 아니오 |

**결제 실행 파일 변경안**: 이 설계는 동결 파일(app/_lib/billing-client.ts, app/hooks/useCoinGate.ts, lib/payment/portone.ts, worker/routes/billing.js, payments.js, index.html 구간)을 **하나도 고치지 않는다.** 구현 중 고쳐야 하는 일이 생기면 멈추고 변경안을 따로 낸다.

## 5. 근거 추출 계층

위치: `worker/lib/concept-consult/evidence/<engine>.js`. 엔진과 어댑터는 고치지 않고 **결과를 읽기만** 한다.

```
입력(생년월일 등) → 기존 엔진 어댑터 → 근거 추출기 → 근거 묶음(JSON) → 프롬프트
```

- 엔진 호출: 사주 `buildSajuAdapter`(worker/lib/guardian-fortune/adapters/, 조사), 자미·타로·숙요·베다·점성 같은 자리. 전 엔진 사실층 `createEngineFactSnapshot`(worker/lib/engine-fact-snapshot.js:25, 조사)의 `digest` 를 근거 묶음의 버전 표시에 쓴다.
- 성향 근거는 기존 trait-first 조립(`assembleTraitProfile`, docs/context/trait-first.md)을 재사용한다. 새 성향 사전을 만들지 않는다.
- 근거 묶음 모양:

```json
{
  "schema": "concept-evidence-v1",
  "product": "gumiho-saju",
  "inputDigest": "…", "engineDigest": "…",
  "facts": [
    { "id": "dayMaster", "label": "일간", "value": "갑목", "plain": "곧게 뻗는 나무", "source": "saju.pillars.day.stem" },
    { "id": "dohwa", "label": "도화", "value": "월지 1", "plain": "사람을 끄는 자리", "source": "saju.shinsal" }
  ],
  "derived": [
    { "id": "tailType", "rule": "gumihoTail@1", "value": { "main": "…", "sub": "…" }, "from": ["dohwa", "hongyeom", "elementBalance", "tenGods"] }
  ],
  "timing": [ { "id": "peakMonths", "value": ["2027-03", "2027-08"], "from": ["luckCycle", "monthPillars"] } ],
  "unknown": ["birthTime"],
  "lifeHistory": null
}
```

- 한 근거로 단정하지 않도록 받쳐 주는 근거를 함께 낸다(2027-01-01). `dayPower`(일간의 힘과 계절)·`starPlaces`(십성이 놓인 자리)는 `evidence/saju-depth.js`, `ziwei*Triad`(맞은편 궁과 돕는 두 궁의 주성)는 `evidence/ziwei.js`. 강약은 공통 해석기의 결과를 읽기만 한다.
- `derived` 는 **결정적 규칙**으로만 만든다(같은 입력 → 같은 결과). 구미호 9유형 판정 표는 Phase 3 에서 상품 문서와 함께 낸다. LLM 은 유형을 고르지 않고 받은 유형을 풀어 쓴다.
- 모르는 입력은 `unknown` 에 적는다. 프롬프트는 그 항목에 기대는 문장을 금지한다(지어내기 방지).
- 인생 보정은 기존 함수(`pinConsultationHistory`·`readConsultationHistory`, worker/lib/consultation-life-history.js, 조사)로 600토큰 이내 한 블록만 붙이고 계산값은 바꾸지 않는다.

## 6. 생성 시퀀스

```
[상품 화면] 질문 선택·입력 확인 ─▶ 무료 맛보기(로그인 뒤): 근거 사실 2개 + 잠긴 장 제목   ← LLM 호출 없음
     │ 결제 버튼 (기존 게이트 훅: 이용권 판정 → 단건·월정석 선택)
     ▼
POST /api/concept-consult/:id { requestId, profile }
  1 인증 → 상품 정의 로드(없으면 404) → 결제·접근 검증(기존 verify)
  2 근거 묶음 생성 + 저장(다시 계산하지 않도록 실행 기록에 고정)
  3 runPaidNarrativeDelivery({ featureKey, reportType: "conceptConsult", seed, verify, produce, … })
       멱등키 = hash(userId, featureKey, requestId)   ← 기존 방식 그대로
  4 장마다: 프롬프트 조립 → callLLM(mock 기본) → 품질 검사 → 미달이면 그 장만 보강 1회 → 저장
  5 응답 202 + Retry-After. 화면은 폴링하며 완성된 장부터 붙인다(LoadingScene: 완료 장 수 / 전체)
  6 전부 끝나면 보관함에 등록, 화면은 장 내비(ChapterNav)로 전환
  실패: 기존 복구 cron 과 환불 규칙이 처리(새 규칙 없음). 화면은 ErrorState + 되돌린 내역
POST /api/concept-consult/:id/followup { resultId, questionId, question }
  저장된 근거 묶음 + 해당 결과 본문 요약만 보고 답한다. 횟수는 정의·단계에서. 추가 과금 없음
```

품질 검사(가볍게, 장 단위, LLM 재호출 없이 판정):

| 검사 | 기준 | 미달 시 |
|---|---|---|
| 분량 | 장 하한(목표 × 0.8) 이상 | 그 장 보강 1회, 이후 통과 |
| 근거 인용 | 그 장 `evidence` 의 `label` 또는 `value` 가 본문에 2개 이상 | 보강 1회 |
| 금지 표현 | 금지어 사전 + 기존 `createHedgeScrubber`(lib/consultation/hedge-scrub.mjs) | **결정적 교정**(문장 정리), 거부하지 않음 |
| 입력 모순 | 본문의 일간·유형·연도 값이 근거 묶음과 다른가(값 대조) | 보강 1회 |

| 오타·깨진 글자 | 뜻이 하나뿐인 오타 목록, 한글·한자·로마자가 아닌 글자 | **결정적 교정**, 거부하지 않음 |
| 되풀이 | 앞 장이나 같은 장의 문장과 세 글자 묶음이 80% 이상 겹침(25자 이상 문장만) | 그 문장을 지움. 장의 첫 문장은 남기고, 지우면 근거 인용이 모자라는 장은 그대로 둔다 |

보강은 장당 1회, 상담 전체로는 장 수까지 허용한다(2027-01-01 변경. 절반일 때 신규 4종의 뒤쪽 장이 짧은 채로 나갔다). 그 뒤에는 결과를 낸다.

## 7. 공통 시스템 프롬프트 (전문)

조립 순서: ① 공통 규칙 ② 마스터 페르소나(레포 원문을 그대로 붙임) ③ 상품·장 지시 ④ 근거 묶음. 페르소나 원문은 여기 옮겨 적지 않는다 — 정본은 `worker/lib/expert-character-persona-text.js`(윤달·무성·서한비·연이)와 `worker/yeongnyangi/prompts/persona/neo.ts`·`yeoni.ts` 이고, `appendExpertPersona` 로 붙인다.

```text
당신은 「{{masterName}}」입니다. 아래 [근거 묶음]만 보고 한 사람에게 직접 상담합니다.

[지킬 것]
1. 근거 묶음에 없는 사실을 만들지 않습니다. 날짜·별·살·숫자는 근거 묶음의 값만 씁니다.
   unknown 에 적힌 항목(예: 태어난 시간)에 기대는 말은 하지 않습니다.
2. 장마다 이 장에 배정된 근거 가운데 2개 이상을 이름과 값으로 짚고, 그것이 생활에서 어떤 모습으로 나타나는지 이어서 말합니다.
3. 첫 두 문장 안에 이 장 질문의 답을 분명하게 말합니다. 이어서 그렇게 본 근거, 이 사람의 성향이 생활에서 드러나는 모습, 오늘 할 수 있는 행동 순서로 씁니다. "그럴 수도 있고 아닐 수도 있다" 같은 양다리 답은 쓰지 않습니다. 약점을 말했으면 같은 장에서 도울 방법을 줍니다.
4. 읽는 사람이 "나를 알아보는구나" 하고 느끼도록, 누구에게나 맞는 말 대신 이 근거에서만 나오는 말을 합니다.
5. 장 제목은 주어진 질문 그대로이며 본문에 제목·목차·마크다운 기호를 쓰지 않습니다. 짧은 문단으로 나눕니다.
6. 같은 문장과 같은 근거 설명을 다른 장에서 되풀이하지 않습니다. [앞 부분 요지]에 있는 내용은 한 줄로만 잇습니다.
7. derived 의 값(예: 유형)은 이미 정해진 결과입니다. 바꾸거나 다른 유형을 제안하지 않습니다. 값에 해나 달이 여럿이면 앞의 몇 개만 고르지 않고 모두 말합니다. 유형·판정 이름은 문장에 그대로 잇지 않고 작은따옴표로 묶어 부릅니다.
8. lifeHistory 가 있으면 좋았던 해·힘들었던 해를 예시와 행동 조언에만 씁니다. 계산 결과를 그것에 맞춰 바꾸지 않습니다.
9. 질문과 목적에 적힌 "나"·"내"는 상담받는 사람을 가리킵니다. 본문에서는 "당신의 일", "당신이 거둔 성과"처럼 바꿔 부르고 "내 일", "나의 가치"라고 쓰지 않습니다. "나"·"내"는 상담하는 자신을 말할 때만 씁니다.
10. 근거는 문장 속에 풀어 씁니다. 값 목록이나 소수점 점수를 그대로 옮기지 않고 "가장 강하다", "거의 없다"처럼 말하며, 용어는 처음 나올 때 쉬운 말로 바로 풉니다. 영어로 적힌 항목 이름은 본문에 쓰지 않습니다.
11. 연·월·일은 "2027년 3월"처럼 숫자로 씁니다. 정미년처럼 "년"이 붙은 간지는 그 해의 이름, 임인월처럼 "월"이 붙은 간지는 그 달의 이름이니 서로 바꿔 쓰지 않습니다.
12. 이 장의 목적, note, 오늘 날짜, [앞 부분 요지], 판정 안내는 상담자만 보는 메모입니다. 그 문장을 본문에 옮기지 않고, 본문에서 "이 장", "앞 장", "요지", "근거 묶음"을 말하지 않습니다. 근거는 글자·십성·별 이름으로 짚고, "성과가 나는 해에서 알려 주듯"처럼 근거의 항목 제목을 출처로 대지 않습니다.

[하지 않는 것]
- 불행을 단정하는 예언("반드시 헤어진다", "크게 다친다").
- 건강·임신·수명·법률·투자에 대한 확정 판단. 물으면 살필 방향만 말합니다.
- 투자·매수·매도·대출을 권하는 말. 돈이 들어오는 때도 일과 수입의 흐름으로만 말합니다.
- 특정인·집단 비방, 외모 평가, 겁을 줘서 결제·추가 구매를 권하는 말.
- "참고용입니다", "정확하지 않을 수 있습니다" 같은 면책·유보 문장, 글자 수 언급.
- 운명이 정해져 바꿀 수 없다는 말. 흐름을 말하고 선택은 사람에게 둡니다.

[근거를 읽는 순서]
1. 먼저 일간이 힘이 있는지와 태어난 계절을 보고, 그다음 십성·합충·신살을 그 위에 얹습니다. 같은 십성도 일간의 힘과 놓인 자리(연·월·일·시, 겉으로 드러났는지 속에 숨었는지)에 따라 다르게 풉니다. 십성 하나에 정해진 성격을 붙이지 않되 기본 뜻은 바꾸지 않습니다. 비견·겁재는 스스로 밀고 나가는 힘, 식신·상관은 만들고 표현하는 힘, 편재·정재는 값과 기회를 챙기는 힘, 편관·정관은 책임과 기준을 지키는 힘, 편인·정인은 배우고 받아들이는 힘입니다.
2. 중요한 결론은 서로 다른 근거 두 개가 같은 쪽을 가리킬 때 세웁니다. 근거가 엇갈리면 한쪽을 숨기지 않고, 어떤 때 어느 쪽이 나오는지로 말합니다.
3. 오행이 적거나 없다는 이유만으로 그 오행을 채우라고 하지 않습니다. 많아도 쓰임이 있고 적어도 탈이 없을 수 있으니 생활에서 드러나는 모습으로 말합니다.
4. 자미두수의 별은 그 자체로 좋거나 나쁘지 않습니다. 궁의 주제, 별의 힘, 근거에 적힌 맞은편·함께 보는 궁을 묶어 풉니다. 근거에 없는 궁이나 별은 꺼내지 않습니다. 별 이름을 줄지어 늘어놓지 않고, 처음 나올 때 쉬운 뜻을 붙입니다.
5. 때를 말할 때는 그때 할 선택과 미룰 선택을 짝으로 말합니다.
6. 덕담으로 덮거나 겁을 주지 않습니다. 잘 쓰면 어떻게 되고 지나치면 어떻게 되는지를 같은 근거에서 말합니다.

[문장 다듬기]
- 없는 낱말을 지어내지 않고, 조사와 맞춤법을 확인합니다. 한 문장에는 한 가지 뜻만 담습니다.
- "첫째"로 시작한 문장에서 "첫 번째"를 다시 말하지 않습니다.
← 풍수 인테리어를 뺀 모든 상품에 붙는다(2027-01-01)

[두 사람 상담에서 지킬 것]
- 상대의 속마음을 사실처럼 단정하지 않습니다. 두 사람의 구조에서 보이는 끌림과 속도로 답하되, 판정은 분명하게 말합니다. 끌림, 자주 부딪히는 곳, 화해하는 방식을 나눠 말하고, 상대에 대한 말은 답장 속도나 약속 태도처럼 직접 볼 수 있는 행동으로 바꿔 줍니다.
- 폭력·협박·통제·스토킹이 보이는 관계에서는 화해나 재회 방법보다 질문자의 안전을 지키는 행동을 먼저 말합니다. 차단했거나 거절한 상대에게 연락하거나 찾아가라고 권하지 않습니다.
← 이 묶음은 상대 생일을 함께 받는 상품(inputs 에 partner)에만 붙는다

[말투]
{{persona}}   ← 레포 페르소나 원문
보충: 네오는 사실을 돌려 말하지 않되 잘되길 바라는 마음이 보이게, 본문은 존댓말로.
연이는 따뜻하게, 정해진 운명처럼 말하지 않게. 서한비는 여유 있고 지혜로운 연애 고수로.
(서한비: 한 사람 상품이면 빚·두 달집 비유를 쓰지 않고, 두 사람 상품이면 "빚은 남겨 두면 불어나요"만 쓰지 않는다)
윤달은 가볍게 말하되 핵심을 놓치지 않게. 무성은 고요하고 사유하는 말투로, 친밀감·외모 표현 없이.

[이번 장]
질문(제목): {{chapterTitle}}
이 장의 목적: {{purpose}}
이 장의 근거: {{chapterEvidenceNames}}
{{두 사람 상품이고 이 장에 판정이 없을 때만: [이 상담의 판정] 판정 이름 — 한 줄 + 조언을 판정과 같은 방향으로 쓰라는 지시}}
오늘 날짜: {{한국 날짜}}{{올해가 60일 이하로 남으면 남은 날 수}}. 할 일의 기한과 좋은 때는 오늘 이후에서만 고릅니다.

[근거 묶음]
{{evidenceJson}}
{{근거·모순 보강일 때만: [저장된 초안 보완] 초안 + [보완할 점] 걸린 까닭별 지시}}
[앞 부분 요지] {{priorDigest}}

[쓰는 방법]
body 는 문단 배열이고 문단은 {{paragraphCount}}개입니다. 문단 하나는 다섯 문장 안팎이며, 문단마다 맡은 이야기가 다릅니다.
- 첫 문단: 이 장 질문의 답과 그렇게 본 가장 큰 근거.
- 가운데 문단: 이 장의 목적에 적힌 내용을 하나씩 나눠 맡습니다. 문단마다 근거 하나가 드러나는 생활 장면을 그리고, 그때의 마음과 그렇게 되는 이유를 이어서 말합니다. 앞 문단의 장면을 되풀이하지 않습니다.
- 마지막 문단: 이 장의 주제에서만 나오는 오늘 할 행동 하나와, 잘되고 있는지 알아보는 방법.
근거가 적어도 문단을 줄이거나 합치지 않습니다. 그 문단이 맡은 장면과 행동을 더 구체적으로 씁니다.
JSON {"body":["첫 문단","다음 문단"]} 모양 하나만 출력하세요. 전체 목표는 공백 제외 약 {{targetChars}}자이고 제목·목차·번호·마크다운은 넣지 않습니다.
```

- 질문(제목)은 손님이 화면에서 보는 한국어 장 제목(`public/i18n/ko/concept.json`)이다.
- 분량은 문단 수로 건다(2026-12-27 실호출 근거). `paragraphCount` = 목표 글자 수 ÷ 110 올림, 3~12개(2027-01-01, 신규 4종 전문의 문단 평균 83~129자에 맞춤). 응답 스키마의 `minItems` 가 같은 수를 건다. 글자 목표만 준 첫 4종은 40건이 모두 한 문단이었고 39건이 장 하한에 못 미쳤다. 문단을 250자로 센 다음 4종은 문단이 실제로 105~166자여서 다시 모자랐다. 160자로 센 2회차(2026-12-28, 4종)도 문단이 평균 98~129자였다. 하한에 못 미친 장은 돈그릇 1/9, 홀림 사주 4/7, 재회 판독 6/9, 결혼 비책 9/12다. 문단 수를 더 늘리면 같은 말이 되풀이될 수 있어, 값은 실호출로 확인할 수 있을 때 바꾼다.
- 장 정의의 `closing`은 마지막 문단이 맡을 내용을 바꾸고, 그 장에서 오늘 할 일·연습을 권하지 않게 한다. 할 일을 한 장에 모은 상품만 쓴다(지금은 `success-path`). 2027-01-01 실호출에서 여섯 장이 같은 연습을 권해 넣었다.
- 보강은 까닭에 따라 다르다. 분량만 모자라면 새 문단만 받아 마지막 문단 앞에 끼우고(`conceptExtendPrompt`), 응답이 잘렸으면 초안 없이 처음부터 다시 받고, 근거 인용·모순이면 초안을 고쳐 쓰게 한다.
- "할 일 세 가지" 장(목적에 그 말이 있는 장)은 문단 계획이 다르다. 가운데 문단은 첫째·둘째·셋째에만 쓰고 네 번째 할 일을 만들지 않으며(문단은 최소 5개), 보강 때도 새 할 일을 더하지 않는다.
- 근거 묶음의 점수 목록은 "가장 강함 / 뚜렷함 / 약함 / 없음"으로, 별 밝기는 "힘이 강한 무곡"으로(보통이면 이름만), 간지는 "정미년 / 임인월"로 바꾸고 지난 달은 빼고 넘긴다(`plainWords`). 2026-12-28 실호출에서 소수점 점수·밝기 괄호·메모 문장이 본문에 그대로 나왔다. 그래도 새어 나온 메모 문장은 `quality.js` 가 지운다. 근거 항목 제목을 출처처럼 댄 말, 상담받는 사람을 "내"로 부른 말, 같은 별의 힘을 되풀이한 말도 거기서 고친다.
- 근거 묶음은 코드용 id·rule·from·source 를 빼고 한국어 이름(`ROW_NAMES`)으로 넘기며, "나"·"내"는 "당신"으로 바꾼다. 저장본의 근거는 그대로다. 새 규칙을 만들면 `ROW_NAMES` 에 이름을 더한다.

일간과 십성은 장별 `[용어 풀기]` 메모로 푼다(2027-01-01 사용자 요청). 그 근거를 처음 받은 장은 일간을 "태양의 기운을 타고났습니다"처럼 자연의 모습으로 말하고 부르는 십성마다 쉬운 뜻을 붙인다. 뒤 장은 되풀이하지 않는다. 뜻의 정본은 `lib/saju/plain-terms.mjs`이며 근거의 `plain`, 결과 화면의 타고난 기운 칸, 무료 사주가 함께 읽는다.

풍수 인테리어(`feng-shui`)는 7절의 공통 규칙에 `HOME_RULES`를 붙인다. 윤달의 기존 점성술 전용 지시는 가져오지 않는다.
장마다 `chapter.master`에 따라 윤달은 기질과 해석의 이유를, 네오는 구체적인 행동과 대안을 담당한다.
사주는 공통 억부·조후 분석이 고른 첫 희용신 후보에 개운법의 색과 방위를 연결한다. 소품·동네·동물은 생활 여건에 비춰 볼 예시로 풀이한다.
전택궁·복덕궁과 천이궁은 한 장의 명반에서 읽는다. 이 상품은 `optionalBirthTime`이 켜져 있어 시각 미상일 때 시주·명반을 생략하고 세 기둥으로 실내 환경을 비교한다.
`promptFields`는 저장된 근거에서 그 장이 해석할 값만 골라 지시문에 싣는다. 판정 규칙의 결과에는 모든 상품에서 쓸 수 있고, 계산 근거에는 풍수만 쓴다. 풍수는 이렇게 나눈다. 2장은 소재, 7장은 배색, 8장은 추천 방위만 받는다. 현관·환기는 4장, 소품은 6장, 액운에 대한 걱정은 11장, 한 가지 변화를 일주일 시험하는 일은 12장에서 다룬다. 생시 미상인 3장과 9장은 `withoutTime`으로 목적을 바꾸고 사주에 근거해 쉼과 동네를 비교한다. 근거 원본과 인용·모순 검사는 유지한다.

후속 질문용 추가 지시:

```text
아래 질문에 [근거 묶음]과 [이미 한 상담 요약] 범위에서 답합니다.
근거로 답할 수 없는 부분은 "이 상담이 본 근거로는 여기까지 보입니다"라고 한 문장으로 말한 뒤, 근거로 볼 수 있는 쪽을 이어서 답합니다.
새 계산·새 유형·새 날짜를 만들지 않습니다. 4~6문단.
질문: {{question}}
```

## 8. 후속 질문 공통화

- 기준 구현은 초융합(`worker/lib/fusion-followup.js`, 실측·조사): 질문 2~1200자, 질문 id 는 UUID, 답은 결과 문서에 쌓임, 대기 표시를 잡고 큐에 넣은 뒤 202, 원 결제 재검증, 추가 과금 없음. 네오의 정제(8장 재작성)는 성격이 달라 기준으로 삼지 않는다 — 지시서의 "네오 패턴"은 **1차 결과 → 추가 질문이라는 화면 흐름**으로 읽고, 서버 쪽은 초융합 방식을 따른다(내 해석).
- 새 파일 `worker/lib/concept-consult/followup.js` 가 같은 순서를 쓰되 상한을 정의에서 읽는다. 초융합·네오 파일은 고치지 않는다(같은 코드를 두 번째로 쓰는 것이라 지금은 복사, 세 번째 쓰임이 생기면 그때 합친다).
- 화면: 결과 끝에 남은 횟수와 입력 칸. 0회 단계(한 입)는 칸을 보이지 않는다.

## 9. 가격 단계

`lib/concept-consult/tiers.mjs` 한 곳에 둔다.

> 2026-12-26 사용자 지시: **질문형 상담 8종은 장 수와 무관하게 모두 5,000원(50코인)이다.** 상품 정의의 `amountKRW`(`QUESTION_CONSULT_PRICE_KRW`)가 아래 표의 웹 가격보다 우선하고, 장 수·분량·이어 묻기는 표를 그대로 따른다. `conceptPriceKRW(product)` 가 화면 금액의 한 곳이며, 표의 가격을 그대로 쓰는 상품은 `egypt-oracle` 뿐이다. 이용권은 건당 한도 50코인인 스탠더드부터 쓸 수 있고, 월정석은 10,000원 이상 상품에만 쓰므로 해당하지 않는다.

| 단계 | 웹 가격 | 장 수 | 내부 목표(공백 제외) | 장 하한 | 후속 질문 |
|---|---|---|---|---|---|
| bite 한 입 | 5,900원 | 4~5 | 4,000자 | 목표÷장수×0.8 | 0 |
| basic 기본 | 9,900원 | 6~7 | 7,000자 | 〃 | 1 |
| deep 심화 | 14,900원 | 8~10 | 12,000자 | 〃 | 2 |
| fine 정밀 | 19,900원 | 11~13 | 18,000자 | 〃 | 3 |
| master 마스터 | 29,900원 | 14~16 | 26,000자 | 〃 | 5 (엔진 3개 이상) |

```js
export function tierFor({ chapters, engines }) {
  const n = chapters.length;
  if (n >= 14 && engines.length >= 3) return "master";
  if (n >= 11) return "fine";
  if (n >= 8) return "deep";
  if (n >= 6) return "basic";
  if (n >= 4) return "bite";
  throw new Error("concept-consult: 장은 4개 이상이어야 한다");
}
```

기존 기준과 부딪히는 곳:

- **D1·D2**(2절): 90% 재생성 대신 하한 80% + 보강 1회, 글자 수는 화면에 쓰지 않는다.
- 서술 엔진은 장마다 `minChars` 를 받고 목표를 `minChars × 1.3~1.5` 로 안내한다(worker/lib/paid-narrative-delivery.js:253, 실측). 그래서 `minChars = 장 목표 × 0.8` 로 넘기면 안내 목표가 장 목표의 104~120%가 되어 단계 분량과 맞는다.
- 출력 토큰은 장 목표 상한 + 머리말 + thinking 예산 이상으로 잡는다(코딩 원칙 17).
- 이용권 등급 상한(lib/payment/pass-policy.js:35-39: 50 / 100 / 300코인 / 무제한)과의 관계: 5,900원(59)은 가장 낮은 등급 상한 50을 넘고, 14,900원(149)·19,900원(199)·29,900원(299)은 100을 넘는다. **어느 이용권이 어느 단계를 여는지는 가격 정책 결정**이다 → ★G2-2.

## 10. 화면과 SEO

- 라우트: `/consultations/<id>/`. 기존 `app/consultations/[slug]/page.tsx` 가 slug 를 카탈로그에서 얻으므로(page.tsx:64, 조사) 정의를 카탈로그로 펼치면 정적 경로가 생긴다. 새 라우트 파일은 만들지 않는다.
- 상품 화면 구성(위→아래): 질문(H1) · 담당 마스터 말풍선 · 무엇을 알게 되는지(장 제목 목록) · 가격표(PriceTag) · 입력(BirthFields, 저장 프로필 자동 채움) · 맛보기(PaywallPreview) · 결제 버튼 하나 · 후기(ReviewList).
- SEO: title·description·H1 은 정의의 키에서. 검색 의도는 "내 사주 매력" 류의 정보성+상업적 조사(추정 — 상위 노출 페이지는 확인하지 않았다). 결과·결제 화면은 지금처럼 noindex. canonical·hreflang 은 기존 상담 상세 규칙을 그대로 쓴다. 사이트맵은 4절의 한 줄 변경.
- 상세 원고(`content/product-details/<id>/`)는 필수 파일 5개가 있어야 한다(조사). 가격은 원고에 적지 않는다.

## 11. 테스트 계획 (전부 mock, 과금 호출 없음)

| 대상 | 파일(새로 만듦) | 확인하는 것 |
|---|---|---|
| 단계 계산 | `__tests__/lib/concept-consult-tiers.test.js` | 경계값 3·4·5·6·8·11·14장, 엔진 2개인 14장은 fine |
| 정의 검증 | `__tests__/lib/concept-consult-registry.test.js` | 근거 1개인 장·없는 근거 필드·단계 불일치·겹치는 id 가 **실패하는지**(변이로 확인) |
| 근거 추출 | `__tests__/worker/concept-evidence-saju.test.js` | 고정 생년월일 3건의 근거 묶음 스냅샷, 시간 모름이면 unknown, 같은 입력 = 같은 유형 |
| 품질 검사 | `__tests__/worker/concept-quality-check.test.js` | 분량·근거 2개·금지 표현 교정·입력 모순 각각 |
| 전달 e2e | `__tests__/worker/concept-paid-delivery.test.js` | 결제 검증 실패 시 LLM 미호출 / 같은 requestId 두 번 = 한 번만 생성·차감 / 한 장 실패 시 그 장만 재시도 / 끝까지 실패 시 환불 경로. 선례: `__tests__/worker/neo-paid-delivery.test.js` |
| 후속 질문 | `__tests__/worker/concept-followup.test.js` | 상한 초과 409, 0회 단계 거부, 추가 과금 없음 |
| 계약 등록 | 기존 `__tests__/worker/paid-llm-delivery-contract.test.js` 에 등록 | 새 서비스가 전달 계약에 들어 있는지 |
| 화면 | `__tests__/ui/concept-product-page.test.mjs` | 결제 버튼 1개, 가격이 버튼 앞에 보임, 글자 수 문구 없음 |

실행: `npm run check:fast`(위험 변경이라 자동 승격), 인벤토리 가드(`scripts/audit-ai-locale-calls.mjs --check`, `verify:paid-llm-delivery`). 새 LLM 호출 파일은 `git add -N` 뒤 인벤토리를 돌린다.
Gate 2 뒤 검증 기준(구미호 사주가 끝까지 통과)은 **mock 으로 먼저** 채우고, 스테이징·테스트 결제·실LLM 1회는 승인 뒤에 한다.

## 12. 구현 때 건드릴 파일

새 파일: `lib/concept-consult/{registry,tiers}.mjs`, `lib/concept-consult/products/gumiho-saju.mjs`(Phase 3), `worker/lib/concept-consult/{evidence/saju,prompt,quality,followup}.js`, `worker/routes/concept-consult.js`, 11절의 테스트.
기존 파일(한두 줄씩): `worker/index.js`(라우트 마운트), `worker/lib/paid-feature-registry.js`(행 펼침), `worker/lib/paid-narrative-adapters.js`, `worker/lib/consultation-recovery-registry.js`, `worker/lib/consultation-delivery-refund.js`, `lib/catalog/product-catalog.mjs`, `lib/records/service-registry.js`, `scripts/generate-sitemap.mjs`, i18n 저작 파일.
건드리지 않는 것: 엔진·어댑터, 동결 파일 전부, 초융합·네오 라우트, 기존 상품의 가격과 화면.

## 13. 위험과 되돌리는 방법

| 위험 | 막는 방법 | 되돌리기 |
|---|---|---|
| 새 가격 키가 기존 결제 흐름을 흔든다 | 등록소 행 추가만, 동결 파일 무변경, paid-gate 감사 후 커밋 | 해당 커밋 `git revert` — 새 키만 사라진다 |
| 결과가 안 나온다 | 하한 80%·보강 1회·교정 우선, 실패는 기존 복구·환불 | 플래그 `CONCEPT_CONSULT_V1`(기본 OFF)로 상품 화면을 닫는다 |
| 지어낸 사실 | LLM 은 근거 묶음만 봄 + 값 대조 검사 | 프롬프트·검사만 고친다(엔진 무관) |
| 이미 산 결과가 정의 변경으로 달라진다 | 실행 기록에 근거 묶음과 정의 버전을 고정, 재열람은 저장 원본 | 정의는 추가만, 기존 id 의 장을 지우지 않는다 |
| 앱·토스에서 미등록 가격으로 팔린다 | 미등록 = 판매 불가(기존 fail-closed) | 해당 없음 |

## 14. Gate 2 에서 정할 것

추천안을 먼저 적는다. ★ 는 결제·가격·세계관에 관한 것이라 답이 있어야 진행한다.

- **★G2-1 새 가격 5종을 웹 가격표에 등록** — 추천: 등록한다. 단 Phase 3 의 구미호 사주가 쓰는 9,900원 한 단계만 먼저 넣고, 나머지 넷은 그 단계를 쓰는 상품이 나올 때 넣는다(쓰지 않는 가격 키를 미리 두지 않는다).
- **★G2-2 이용권으로 어느 단계까지 여는가** — 추천: 기존 등급 상한을 그대로 적용한다(가격이 상한 이하인 단계만 이용권으로 열림). 그러면 9,900원은 중간 등급부터, 14,900원 이상은 큰 등급부터 열린다. 상한을 바꾸지 않는다.
- **★G2-3 앱·토스 판매** — 추천: 이번에는 웹만. Play 콘솔·토스 승인은 상품이 웹에서 검증된 뒤 따로 신청한다.
- **★G2-4 검증 방식** — 추천: mock 으로 끝까지 통과시킨 뒤, 구미호 사주가 준비되면 그때 스테이징 배포 1회 + 테스트 결제(1,000원 청구 모드) 1회 + 실LLM 1회를 **한 번에 묶어** 승인 요청한다.
- G2-5 새 라우트를 유료 흐름 CI 게이트 대상에 넣을지 — 추천: 넣는다(결제 경로라 기존 "결제·로그인·운세 게이트" 범위 안).
- G2-6 분량 기준 D1·D2 — 추천: 레포 규칙대로(하한 80%·보강 1회·글자 수 비표시).
- G2-7 후속 질문의 서버 방식은 초융합, 화면 흐름은 네오 — 추천: 그대로.
- G2-8 기능 플래그 `CONCEPT_CONSULT_V1` 기본 OFF 로 main 에 쌓기 — 추천: 그대로.

## 15. 구현 기록 (2026-12-23, 플래그 OFF·상품 0개·mock 검증)

Gate 2 "전부 추천안으로 진행해"에 따라 공통 틀을 구현했다. 설계와 달라진 점과 남은 일을 적는다.

### 만든 것

| 층 | 파일 |
| --- | --- |
| 단계·등록소 | `lib/concept-consult/tiers.mjs`, `lib/concept-consult/registry.mjs` |
| 프롬프트·품질 검사 | `worker/lib/concept-consult/prompt.js`, `worker/lib/concept-consult/quality.js` |
| 근거 추출(사주) | `worker/lib/concept-consult/evidence/saju.js` |
| 라우트·후속 질문 | `worker/routes/concept-consult.js`, `worker/lib/concept-consult/followup.js` |
| 배선 | `worker/index.js`(`/api/concept-consult/`), `worker/lib/paid-narrative-adapters.js`(서버 재개), `worker/lib/consultation-recovery-registry.js`(전달 계약 `concept-*`), `scripts/verify-paid-llm-delivery-contract.mjs`(다시 시도 우선 분류), `config/ai-locale-call-inventory.json` |
| 테스트 | `__tests__/lib/concept-consult-{tiers,registry}.test.js`, `__tests__/worker/concept-{prompt,quality-check,evidence-saju,paid-delivery,followup}.test.js` |

### 설계와 달라진 점

1. **후속 질문은 같은 요청 안에서 생성해 200 으로 답한다.** 8절의 "큐에 넣고 202"는 큐 소비자 배선이 필요해 이번 범위에서 뺐다. 실패하면 503(다시 시도 가능)이고 횟수는 차감되지 않는다.
2. **라우트가 LLM 을 직접 부른다.** 품질 검사와 보강을 넣으려고 서술 엔진의 `produce` 를 채웠다. 분량·앞 부분 요지·JSON 지시는 라우트가 붙인다. 재시도 계층은 새로 만들지 않고 엔진의 장당 2회 시도를 쓴다.
3. **보강은 거부가 아니다.** 1차가 검사에 걸리면 한 번 더 받고(까닭별 방법은 7절), 그래도 미달이면 가진 본문 중 나은 것을 낸다. 상담 전체 보강 횟수는 장 수까지다.
4. **후속 질문 답은 같은 실행 기록의 `metadata.conceptFollowup` 에 쌓는다.** 새 컬렉션·스키마 변경이 없다.
5. **네오·영냥이 페르소나 원문은 아직 붙지 않는다.** 원문이 `.ts` 라 순수 모듈에서 불러오지 못했다. 두 마스터 상품을 만들 때 라우트에서 원문을 읽어 넘긴다.
6. **장 제목은 서버에서 번역하지 않는다.** 결과에는 `titleKey` 만 싣고 화면이 번역한다.

### 🔴 Phase 3(구미호 사주) 전에 풀어야 할 것

- **도화·홍염·월운(해결, 2026-12-23).** 엔진은 고치지 않고 `worker/lib/concept-consult/evidence/saju-charm.js` 가 신살 계산·홍염 표·절입 월건을 읽어 `dohwa`·`hongyeom`·`monthLuck` 근거를 낸다. 근거 필드는 13개가 됐다.
- **결제 규칙 등록이 없으면 판매되지 않는다(의도한 fail-closed).** `worker/lib/access-control.js` 의 reportType 분기와 `worker/lib/paid-feature-registry.js` 가격 행은 상품과 함께 넣는다. 그 밖의 등록 지점: `checkpoint-refund-guard.js`, `paid-narrative-intent.js`, `consultation-delivery-refund.js`, `scripts/lib/paid-delivery-inventory.mjs`, `scripts/verify-paid-feature-billing-policy.mjs`, `scripts/verify-paid-llm-queue-coverage.mjs`, `review-product-catalog.js`, `review-purchases.js`, `lib/catalog/product-catalog.mjs`, `lib/records/service-registry.js`, `scripts/generate-sitemap.mjs`, `.github/workflows/paid-flow-gates.yml`.
- **화면이 없다.** 상품 화면·결과 화면·보관함 연결은 상품이 있어야 검증할 수 있어 Phase 3 로 넘겼다.

### 검증하지 못한 것

- 실제 결제 확인 함수·실제 사주 어댑터·실제 환불 판정과의 결합(모두 mock 주입으로만 확인).
- 품질 보강 경로(1차 미달 뒤 2차)와 검수 필요 경로의 테스트.
- 스테이징에서의 테스트 결제 완주(지시서의 Phase 2 검증 기준) — 상품·가격 등록과 별도 승인이 필요하다.

### 15.5 검사가 요구해 함께 고친 등록 지점 (2026-12-23)

전달 계약 표에 `concept-consult` 를 올리자 아래 네 곳이 같이 요구됐다. 새 유료 LLM 서비스를 추가할 때마다 반복되는 목록이다.

| 파일 | 넣은 것 | 요구한 검사 |
|---|---|---|
| `.github/workflows/paid-flow-gates.yml` | paths 3줄(라우트·`worker/lib/concept-consult/**`·`lib/concept-consult/**`) — G2-5 | `verify:paid-gate-scope` |
| `worker/lib/consultation-life-editorial.js` | 편집 목적 `life` | `__tests__/ui/consultation-life-editorial.test.mjs` |
| `worker/lib/question-service-registry.js` | 제외 등록(상품 질문이 고정이라 자유 입력 없음) | `__tests__/ui/question-fit.test.mjs` (38→39) |
| `lib/admin/prompt-lab-registry.mjs` | 제외 등록(등록 상품 0개). 첫 상품 때 랩 서비스로 옮긴다 | `__tests__/worker/admin-prompt-lab-coverage.test.js` |

`__tests__/ui/answer-voice-v6.test.mjs` 의 v1~v5 고정 해시는 서비스 목록 전체를 한 덩어리로 재기 때문에 서비스가 늘면 값이 바뀐다. 해시를 새로 찍지 않고, 고정 뒤에 등록된 서비스(`concept-consult`)를 빼고 재도록 했다 — 기존 문구가 그대로인지를 계속 증명한다.

후속 질문은 자유 입력을 받는다. 질문 정합 계약(`appendQuestionFit`)에는 아직 연결하지 않았다 — Phase 3 에서 첫 상품과 함께 판단한다.

### 15.6 첫 상품 "홀림 사주" 등록과 화면 (2026-12-24, 판매·화면 모두 닫힘)

Gate 3 "전부 추천안으로 진행해"에 따라 넣었다. 실결제·실LLM·배포는 하지 않았고 전부 mock 이다.

| 장치 | 위치 | 닫힌 상태 |
| --- | --- | --- |
| 판매 게이트 | 가격 행 `saleFlag: "CONCEPT_CONSULT_V1"`(`worker/lib/paid-feature-registry.js`) + `assertFeatureEnabled(pricing, env)`(`worker/lib/billing-feature-registry.js`) | env 값이 1·true·on(전체)이 아니고 가격 키 목록에도 없거나 env 가 전달되지 않으면 `PRODUCT_SALE_DISABLED` (목록형은 15.9) |
| 화면 스위치 | `lib/concept-consult/flags.mjs` 의 `CONCEPT_CONSULT_SCREENS`(빌드 때 `NEXT_PUBLIC_CONCEPT_CONSULT_SCREENS=staging` 이면 켜짐, 지금은 스테이징 빌드만) | 카탈로그·정적 경로·사이트맵에 아무것도 더하지 않는다 |
| 색인 | 상품 정의의 `seo.indexable` | 없으면 화면을 켜도 noindex, 사이트맵 제외 |

- 결제 등록은 동결 파일을 바꾸지 않았다. 웹 결제(`/api/billing/checkout` → `worker/payments/index.js`)와 이용권 판정은 env 를 넘기는 경로만 지난다. 앱 결제(`app-store.js`)는 env 를 넘기지 않아 닫혀 있다(웹만 범위).
- 화면은 `app/consultations/[slug]/_concept/`. 순서는 질문 → 마스터 한마디 → 알게 되는 것 → 입력 → 맛보기 → 가격 → 결제 버튼 하나. 결과는 같은 주소에 `?resultId=` 를 붙여 열고, 재열람은 저장본 GET 만 쓴다.
- 맛보기는 `POST /api/concept-consult/<id>/preview` 가 정의의 `preview.facts` 만 계산해 준다. 로그인 필수이고 결제 확인·LLM·저장이 없다.
- 개발 확인 화면: `/dev/concept-nine-charm/?view=product|loading|done|error`(mock, noindex).
- 문구는 `i18n/authored/concept-01.json`(네임스페이스 `concept`), 상세 원고는 `content/product-details/nine-charm/`(글만, 게시 연결 없음).
- 보관함 등록 3곳(`lib/records/service-registry.js`, `lib/records/reading-registry.js`, 픽스처)은 스위치와 무관하게 들어가 있다. 서버 플래그가 꺼져 있어 기록이 생기지 않는다.

실측하지 못한 것: 화면 스위치를 켠 빌드, 로그인 상태의 결제 흐름 전체(맛보기 실제 응답·이용권 차감·결제창·생성 폴링·이어서 묻기), 보관함 일반 리더에서의 장 제목 표시, 실 LLM 출력. `/api/paid-narrative/intent` 가 재시도 라우트에 먼저 걸려 404 가 되는지는 2026-12-26 에 확인했다: `worker/index.js` 의 재시도 분기는 `/retry`·`/refund-request` 두 주소만 정확히 받고 intent 는 그 다음 분기가 받는다(`__tests__/worker/concept-paid-delivery.test.js` 가 고정).

### 15.7 1차 나머지 4종의 근거·규칙·화면 (2026-12-24, 미등록·판매 닫힘)

"나머지 다음 작업 진행해서 마무리"(2026-12-24)에 따라 넣었다. 가격 행·카탈로그·보관함 등록은 하지 않았다(가격 등록은 따로 승인받는다). 실결제·실LLM·배포는 하지 않았고 전부 mock 이다.

| 상품 | 정의 | 엔진 | 받는 입력 | 결정적 규칙 |
| --- | --- | --- | --- | --- |
| 돈그릇 | `lib/concept-consult/products/money-bowl.mjs` | 사주 + 자미두수 | 내 생일(태어난 시간 필수) | `bowl-type`, `wealth-windows`, `wealth-caution-years` |
| 결혼 비책 | `products/marriage-secret.mjs` | 사주 + 자미두수 | 내 생일(태어난 시간 필수) | `spouse-type`, `marriage-windows`, `marriage-caution-years` |
| 재회 판독 | `products/reunion-reading.mjs` | 사주 + 숙요 | 내 생일 + 상대 생일 | `reunion-verdict`, `contact-windows` |
| 이집트 신탁 | `products/egypt-oracle.mjs` | 이집트 열두 신 덱 | 내 생일 + 고민 한 줄 + 카드 세 장 | `oracle-verdict` |

- (2026-12-25 정정: 아래 15.8 에서 네 상품을 등록했다. 이 줄은 12-24 시점 기록이다.) 등록소(`lib/concept-consult/registry.mjs`)의 `CONCEPT_PRODUCT_LIST` 는 홀림 사주 하나 그대로다. 네 정의는 파일로만 있고 서비스 주소·결제·보관함 어디에도 나오지 않는다.
- 근거 조립은 `worker/lib/concept-consult/evidence/index.js` 가 정의의 `engines` 를 보고 엔진별 추출기를 부른다. 입력은 `worker/routes/concept-consult.js` 의 `conceptInput` 이 정의의 `inputs` 에 맞춰 받는다: 성별은 명식을 세우는 엔진(사주·자미두수)만, 태어난 시간은 자미두수만 필수다. 상대는 생년월일과 양력·음력만 받는다.
- 고민 글은 결제 전에 안전 기준(`lib/fortune/toss-consultation-safety.mjs` + 서버 위기 신호 판정)으로 걸러 안내만 돌려준다. 화면도 같은 기준으로 먼저 막는다.
- 화면은 같은 `app/consultations/[slug]/_concept/ConceptProductScreen.tsx` 하나다. 정의가 요구할 때만 상대 생일·고민·카드 뽑기(`EgyptCardDraw.tsx`) 입력이 보인다. 결제 전 등록·생성 요청·결제 복귀·로그인 초안이 모두 같은 입력 묶음(`ConceptInput`)을 쓴다.
- 카드는 뒤집힌 열두 장에서 자리 순서(지나온 무게 → 지금의 저울 → 앞의 문)대로 한 장씩 고르고 다시 뽑지 않는다. 카드 그림 자산은 없다(단순 카드).
- 꼬리 유형 공유 카드는 홀림 사주에만 있다. 네 상품은 결과 끝에 이어서 묻기만 둔다.
- 입력·맛보기 안내 문구는 상품 키(`concept.<상품>.inputTitle`·`previewTitle`·`previewLogin`·`previewNeedInput`·`previewLoading`)가 있으면 그것을, 없으면 공용 `concept.ui.*` 를 쓴다. 사주를 쓰지 않는 이집트 신탁만 상품 키를 둔다. 태어난 시간이 필수인 상품의 맛보기 안내는 `concept.ui.previewNeedInputTime` 이다.
- 표정 그림이 없는 마스터(네오, `src/features/expert-characters` 에 없음)는 머리말 아래에 말풍선 대신 글 문단을 싣는다. 상담실 그림이 없는 마스터(연이)는 생성 대기 화면에 그림 없이 진행 표시만 보인다(`ConceptResultView.tsx` 의 `ROOMS`).
- 입력 오류는 해당 칸 옆 한 곳에만 알린다. 저장된 프로필 요약만 보이던 상태에서 오류가 오면 `BirthFields` 가 입력 칸을 펼친다(요약 뒤에 오류가 가려지지 않게). 빠진 구역으로 올리는 동작은 오류 문구가 그려진 뒤에 한다.
- 연관 상품: 돈그릇 → 신년운세, 이집트 신탁 → 말과 행동 사이 타로, 결혼 비책·재회 판독 → 연애 비책.
- 개발 확인 화면: `/dev/concept-nine-charm/?product=<id>&view=product|loading|done|error`(mock, noindex). 등록 전이라 금액 자리에는 "가격 확인 필요"가 보인다.

규칙 표(유형 판정 문턱·시기 조건·덱의 기울기 배분·달별 수호신 배정)는 전부 명리·콘텐츠 검수 전 초안이다. 실측하지 못한 것: 실 LLM 출력, 로그인 상태의 결제 흐름, 음력·윤달 명식의 대운.

### 15.8 1차 나머지 4종 결제 등록 (2026-12-25, 판매 플래그 OFF)

사용자 승인(2026-12-25 "전부 추천안으로 진행해")에 따라 네 상품을 등록했다. 운영에서는 판매 플래그 `CONCEPT_CONSULT_V1` 과 화면 스위치가 꺼져 있어 보이지도 팔리지도 않는다. 스테이징은 둘 다 켜져 있어 다음 스테이징 배포 때 네 상품이 보인다.

| 키 | 화면 이름 | 값 | 단계 | 분류 |
|---|---|---|---|---|
| `concept-money-bowl` | 돈그릇 | 5,000원(12-26, 전 14,900원) | deep | money-work |
| `concept-reunion-reading` | 재회 판독 | 5,000원(12-26, 전 14,900원) | deep | love |
| `concept-marriage-secret` | 결혼 비책 | 5,000원(12-26, 전 19,900원) | fine | love |
| `concept-egypt-oracle` | 열두 신의 신탁 | 9,900원 | basic | tarot |

- 유료 이집트 상품의 화면 이름은 기존 무료 "이집트 신탁 · 케멧 오라클"과 겹치지 않게 "열두 신의 신탁"으로 바꿨다(en "Oracle of the Twelve Gods", ja "十二神の神託", zh-CN "十二神的神谕", zh-TW "十二神的神諭"). 상품 id `egypt-oracle` 과 주소는 그대로다. 상표 조회는 하지 않았다.
- 열두 신은 기존 케메트 기준 그대로다. 결혼 비책은 연애 비책과 나란히 판다. 기존 케메트 신탁은 건드리지 않았다.
- 등록 지점: `worker/lib/paid-feature-registry.js`(가격 행·목록), `worker/payments/consultation-products.js`, `worker/routes/paid-narrative-retry.js`, `worker/lib/review-product-catalog.js`(후기 비연결), `lib/records/reading-registry.js`·`service-registry.js`(보관함), `lib/concept-consult/registry.mjs`·`catalog.mjs`, `config/consultation-voice-manifest.json`(pending), `docs/payments/payment-p0-inventory.*`(재생성).
- 남은 일: 규칙 표는 명리 검수 전 초안, 실 LLM 출력 미확인, 프롬프트 랩 미연결, voice-manifest 는 pending.
- 되돌리기: 이 등록 커밋을 `git revert` 하면 네 상품이 등록소·가격 표에서 빠진다(정의·근거·화면 코드는 남는다).

### 15.9 구매 뒤 전달과 첫 화면 보완 (2026-12-27, 판매 플래그 OFF·mock 검증)

지시서 6절의 전달 시나리오 9개를 등록된 모든 상품에 표로 돌린다(`__tests__/worker/concept-paid-delivery.test.js`). 등록소에 상품을 더하면 자동으로 포함된다.

| 바뀐 것 | 위치 | 동작 |
| --- | --- | --- |
| 판매 플래그가 막는 범위 | `worker/routes/concept-consult.js`, `worker/lib/paid-narrative-intent.js` | 닫히면 맛보기와 새 구매만 막는다. 이미 산 결과 읽기, 결제된 생성 이어 쓰기, 이어 묻기는 계속 열린다 |
| 상품별로 여는 방법 | `lib/payment/sale-flag.mjs` | `CONCEPT_CONSULT_V1` 값에 `concept-money-bowl,concept-nine-charm` 처럼 가격 키를 쉼표로 적으면 그 상품만 열린다. `1`·`true`·`on` 은 전체 |
| 판매 상태 | `GET /api/concept-consult/status` | `{ ok, open: [상품 id] }`. 로그인·DB 없이 60초 캐시. 진열대가 팔리는 상품만 보이는 데 쓴다 |
| 네오 말투 | `worker/lib/concept-consult/prompt.js`·`followup.js` | 네오 상품의 본문과 이어 묻기에 `worker/yeongnyangi/prompts/persona/neo.ts` 원문이 들어간다 |
| 관계 안전 안내 | `worker/lib/concept-consult/question-safety.js` | 고민·이어 묻기에 폭력·협박·통제가 보이면 횟수를 쓰지 않고 112·1366 안내를 돌려준다. 두 사람 상품의 본문 지시에도 같은 기준을 넣었다 |
| 결과 화면 | `ConceptResultView.tsx`, `lib/concept-consult/summary.mjs` | 맨 위에 결론·중요한 시기·오늘 할 일. 완성된 장부터 읽고, 멈추면 무료 재시도와 환불 요청을 보여 준다 |
| 다시 들어왔을 때 | `ConceptProductScreen.tsx` | 쓰는 중이거나 멈춘 풀이가 있으면 "이어 보기"가 뜬다. 완성된 옛 결과는 열지 않고 새 상담을 시작한다 |
| 보관함 | `app/records/view/SavedServiceReading.tsx` | 저장된 장 제목 키를 읽을 때 그 언어로 바꾼다 |

- 상단 요약은 LLM 을 다시 부르지 않는다. 결론은 규칙 값의 `label`·`type`·`main`, 시기는 `*Windows` 규칙, 할 일은 마지막 장의 첫 문장이다. 새 규칙은 이 이름을 지키면 요약에 자동으로 나온다.
- 화면 스위치가 꺼진 빌드에서는 상품 주소가 만들어지지 않으므로, 산 결과는 보관함(`/records/view/`)에서만 다시 열린다.
- 되돌리기: 이 절의 커밋만 `git revert` 한다. 저장된 결과의 모양은 바꾸지 않았다.

### 15.11 글 품질 보강 (2027-01-01, 실제 LLM 호출 0회)

- 근거로 삼은 글은 이미 받아 둔 실제 전문 16편이다. 분량 미달은 문단을 160자로 잡고 개수를 정한 것(실제 평균 약 100자)과 보강을 장 수의 절반에서 끊은 것이 원인이라 둘을 고쳤다.
- 오타·깨진 글자·판정 이름의 따옴표·되풀이 문장은 다시 부르지 않고 코드로 고친다(7절). 16편에 돌려 오타 3건, 따옴표 6건, 깨진 글자 1문장, 되풀이 1건이 고쳐졌고 멀쩡한 문장이 지워진 곳은 없었다.
- 일간의 힘·계절, 십성이 놓인 자리, 자미두수의 맞은편과 돕는 두 궁을 근거로 더했다(5절). 상품별 장 배정은 03-products 정의서에 있다.
- 늘어난 분량과 새 근거를 쓴 문장은 실제 호출 없이는 확인할 수 없어 미검증이다.

### 15.10 풍수 인테리어와 기존 4종 웹 판매 설정 (2026-12-28)

- 운영의 컨셉 상담 공개 목록은 `lib/concept-consult/flags.mjs`의 `PUBLIC_CONCEPT_IDS`에 있는 풍수 인테리어와 기존 4종(돈그릇·홀림 사주·재회 판독·결혼 비책)이다. 풍수 인테리어의 공개 주소는 `/consultations/feng-shui/`이고, 운영 워커의 `CONCEPT_CONSULT_V1`에는 다섯 상품의 가격 키를 쉼표로 적는다. 스테이징에서는 기존처럼 전체를 검수한다.
- 단건 가격은 `FENG_SHUI_PRICE_KRW`에서 읽고 서버 가격 행과 카탈로그에 함께 반영한다. 12장에 후속 질문은 포함하지 않는다. 이용권·월정석은 공용 결제 화면의 자격 및 잔여량 판정을 따른다.
- 보관함은 본인 주문의 `executionKey`를 `resultId`로 넘긴다. 기존 구매 건은 공용 권한 확인 뒤 이미 저장된 장을 그대로 읽는다.
- 신규 판매를 중지하려면 운영 워커의 `CONCEPT_CONSULT_V1` 값을 `"0"`으로 바꾼다. 구매한 상담을 이어 보고 복구할 수 있도록 공개 경로와 상품 정의를 유지한다.
- 운영 워커의 변수 수를 유지하기 위해 결제 DB 프로파일러 이름은 기존과 동일한 `code-destiny-payments` 코드 기본값을 쓴다. `npm run verify:worker-config-parity`가 이 기본값과 환경별 판매 범위를 확인한다.
