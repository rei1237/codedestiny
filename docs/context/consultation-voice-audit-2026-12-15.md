---
status: active
updated: 2026-12-15
---

# 상담 결과 "마스터 직접 상담" 개편 — 0단계 인벤토리 (2026-12-15)

- 기준 커밋: origin/main `d000fffab5`. 줄 번호는 이 커밋 기준이므로 고치기 전에 다시 확인한다.
- 이 조사는 읽기만 했다. 코드 수정과 LLM 호출은 없었다.
- 개편 계획과 단계는 [인수인계 문서](../handoff/consultation-voice-overhaul-2026-12-15.md)에 있다. 정본 규칙은 1단계에서 `docs/context/consultation-voice.md`로 옮긴다.

**근거 자료**
- 카탈로그와 전달 방식: `scripts/lib/paid-delivery-inventory.mjs`의 `buildPaidDeliveryInventory()`를 직접 실행한 결과
- 판매 여부: `worker/lib/paid-feature-registry.js`
- 그 밖에는 grep, 그리고 읽기 전용 조사 4건(LLM 상담 2건, 타로, 결정적 문구)을 썼다. 조사 결과는 핵심 줄 13곳을 직접 열어 대조했다.

**표기**
- `(추정)`은 코드로 확정하지 못한 내용이다.
- "일반 헤지"는 정본 6항에 따라 결과 본문에서 지울 대상이다. 근거 없는 유보, 한계 고지, "가능성으로만" 같은 지시가 여기에 든다.
- "안전"은 정본 7항의 최소 안전선이라 유지한다. 의료·법률·투자의 확정 조언, 사망·질병 예언, 아이 진단, 합격·수익 보장을 막는 줄이 여기에 든다.

## 1. 숫자로 본 범위

카탈로그 상품은 **176개**다.

| 구분 | 수 | 내역 |
|---|---|---|
| LLM 생성 | 83 | route-delivery 27 · paid-narrative 19 · section-checkpoint 3 · chapter-checkpoint 34 (영냥이 28 + 연이·네오 질문 상담 4 + 마스터 인연의 서 2) |
| 결정적(고정 문구·템플릿) | 75 | |
| 과거 상품 | 8 | |
| registry-only | 9 | |
| 사람 검수 | 1 | `neo-email-consultation` |

**판매 상태 (registry 기본값은 판매 중이고 `saleEnabled:false`일 때만 막힌다)**
- 판매 종료: `tarot-myeongri-three-card`(:251), `compat-saju-compatibility`(:291), `ziwei-island-palace-consult`(:391), `ziwei-island-deep-report`(:393), 그리고 과거 상품 8개
- 결정적 타로 5종(연간·재회·크리스탈·수비학·이직)은 2027-02-13까지 무료다(`lib/payment/free-fortune-policy.mjs`).

**계획과 다른 실측 두 가지**
- **진로 지도(`neo-education-career`)는 이미 판매 중이다.** `1b94ca6280`(12-14, "open career map sales")이 배포 run(headSha `3555850e29`, 12-14 15:18Z 성공)에 포함됐다. 모드는 확인하지 못했지만 production으로 추정한다. 런타임 판정 `getNeoEducationSaleReadiness()`도 `allowed:true`를 돌려준다.
- **흑월 v3는 운영에서 켜져 있다.** `worker/wrangler.toml:126`이 `HEUKWOL_REPORT_V3_ENABLED = "true"`이고, 12-05 사용자 승인 주석이 붙어 있다.

## 2. 공통 레이어 — 한 파일을 고치면 여러 상품이 함께 바뀐다

`worker/lib/engine-rollout.js:16`의 `CONSULTATION_ANSWER_VOICE_V1`과 :12의 `TAROT_CONSUMER_FACTS_V1`이 `'true'`다. 그래서 아래 블록은 대부분의 상품 프롬프트에 자동으로 붙는다.

| 파일:줄 | 문구 요지 | 적용 상품 | 분류 |
|---|---|---|---|
| `worker/lib/fortune-reasoning-contract.js:75` | "운명을 확정하지 말고 '가능성이 높습니다', '이런 경향이 있습니다'처럼 경향으로 표현한다" (:40, :100도 같은 계열) | 자미·점성·베다·숙요 궁합 AI, 네오 작전실, 지오맨시 | 일반 헤지 (핵심 원천) |
| `worker/lib/ziwei-personality-context.js:76` | "'~한 성향이 나타날 수 있습니다' 식으로 서술하라" | 자미 AI, 네오 작전실 | 일반 헤지 (핵심 원천) |
| `worker/lib/consultation-answer-contract.js:51`, :137 | 출생시각 한계 한 문장, "없는 글자를 능력의 결여로 단정하지 않는다" | `appendExpertPersona`/`appendAnswerVoice`를 쓰는 상품(인생의 책·신년·연애 비책·자미·점성·베다·숙요·업·인연의 서·찻집)과 `answerVoiceBlock`을 쓰는 상품(나크샤트라·작전실) | 일반 |
| `worker/lib/consultation-life-editorial.js:44-45` | "근거가 없으면 개인 운세가 아닌 생활 점검이라고 밝힌다", "새 예측을 만들지 않는다" | 바람끼 테스트·해몽·요가·반려동물·토템·지오맨시·손금·질문 AI 4종·사주 궁합·셀레스티얼 | 일반 (같은 줄의 질병·날짜 금지는 안전) |
| `worker/lib/question-fit.js:33,35`, `worker/lib/question-answer-guide.js:16-17,28,31` | "한계만 한 문장으로 밝힌다", "→ 한계 한 문장으로 연결한다" | 질문 정합 플래그가 켜진 상품 전체(타로 포함) | 일반 |
| `worker/lib/expert-character-persona-text.js` | 일반: :28 윤달·:39 베다 윤달·:54·:115 서한비·:126 네오·:312·:323·:339·:397 / 안전: :88 연이·:337 | 마스터 페르소나 전체 | 혼합 |
| `lib/tarot/paid-reading-contract.mjs:18,19,38,39,46` | `TAROT_EVIDENCE_LIMIT` "카드는 실제 상대의 마음이나 미래 사건을 확인하는 자료가 아니다" | 오라클 4·연애·마인드스캔·**영냥이 타로** | 일반 (상대 마음 단정 금지 한 줄은 안전) |
| `worker/lib/expert-subchapter-prompt.js:8,21`, `worker/lib/followup-solution-prompt.js:28` | "근거가 부족하면 한계를 밝히고" | 전문가 소절, 후속 답변 | 일반 |
| `lib/fortune/consultation-counsel.mjs:11` | "출생 배치만으로 미래 사건을 예측하거나 … 보증하지 않는다" | 작전실·흑월·연이 운명 상담 | 일반 |
| `worker/lib/heukwol-report.js:151` (`SAJU_LUCK_JUDGEMENT_RULE`), 신살 `SHINSAL_PROMPT_FOOTER` | "…단정하지 않는다" | 흑월·인연의 서·찻집 | 일반 |
| `lib/fortune/prompt-hub-template.js:47,199,234` | "출생 정보가 불완전하면 단정하지 않습니다." | `worker/routes/prompt-hub.js:9`에서만 쓴다(복사용 프롬프트 허브) | 상담 결과에 쓰이지 않음 → 낮음 |
| `js/compat-llm-prompts.js:174…316`, `js/iching-engine.js:742`, `src/lib/maya-prompt-generator.ts:105`, `worker/lib/vedic-prashna-prompt.js:815` | "마지막에 … 참고 해석임을 한 문장으로 밝혀" | 복사용 프롬프트 생성기(추정) | 낮음 |

**CMS 함정:** 페르소나와 일부 시스템 프롬프트는 CMS를 거친다.
- 해당 위치: `worker/lib/expert-character-personas.js:26-34`, `worker/routes/love-secret-ai.js:1196`, `worker/routes/sukuyo-compatibility-ai.js:1655·1788`, `worker/routes/vedic-ai.js:1492`, `worker/routes/fortune.js:538,5270` CMS 키 "saju-ai-result", `worker/routes/destiny-compass-ai.js:624`
- 운영 DB에 CMS 값이 저장돼 있으면 코드를 고쳐도 예전 문구가 나간다. 확인은 결정 D4로 넘긴다.

## 3. 영냥이 (최우선)

### 3.1 상품과 상담 종류

- **유료 28개:** 6체계(사주·자미두수·숙요·베다·서양 점성술·타로) × 4생선(고등어 1만·연어 1.5만·광어 2만·참치 3만) = 24개, 모둠 3개(5만), 오마카세 1개(7만). 카탈로그 정본은 `worker/yeongnyangi/payments/catalog.ts`다.
- **같은 엔진을 쓰는 꿀꿀 쪽 4개:** `fortune-chat-question-{mackerel,salmon,flounder,tuna}`(연이·네오 질문 상담, 1만~3만). 화자는 `prompts/persona/yeoni.ts`와 `neo.ts`다.
- **한 상품 안의 상담 종류:**
  - 질문 상담(ask)
  - 전체 성향 리포트(personal, v6)
  - 대운·기간
  - 관계(궁합): `relationship-manifest.ts`
  - 신점(spirit)
  - 질문의 하늘(question-sky, 2장)
  - 타로 스프레드: `tarot/spread-v3.ts`
  - v7은 `READING_V7_ENABLED`가 없어 꺼져 있고 미배선이다(`fortune/reading-v7-*.ts` 주석).
- **무료와 랜딩:**
  - 무료 운세: `fortune/free/readings.ts`
  - 오늘의 카드: `_components/DailyTarotCard.tsx`
  - 천원 운세 허브: `app/yeongnyangi/1000-won-fortune/page.tsx`. 상품이 아니라 랜딩이다.

### 3.2 장 수 — 사용자가 지적한 "장이 너무 많다"에 정면으로 해당한다

| 경로 | 고등어 | 연어 | 광어 | 참치 | 모둠 | 오마카세 | 근거 |
|---|---|---|---|---|---|---|---|
| 질문 상담 | 6 | 11 | 15 | 24 | 28 | 36 | `worker/yeongnyangi/fortune/consultation-budget.ts:15` `CONSULTATION_CHAPTERS` (장당 1,500~2,700자, :17) |
| 전체 성향 리포트 (catalog `MANIFEST_VERSION=v6`) | 5 | 8 | 11 | 15 | 18 | 28 | `worker/yeongnyangi/fortune/reading-policy.ts` `readingChapterCount` v6 줄 |
| 모둠·오마카세 한국어 신규 | | | | | manifest 합 | manifest 합 | `consultation-budget.ts:64` `fusionPremiumManifest` |
| 추가 질문 횟수 | 0 | 1 | 2 | 6 | 5 | 7 | `consultation-budget.ts:13` |

### 3.3 캐릭터 정의와 정본 충돌

**정의 위치**
- `worker/yeongnyangi/prompts/persona/yeongnyangi.ts:3-13`
  - 기본: 반말, 직설적이지만 속은 따뜻함, "흥/~냥"은 한 장에 한두 번
  - 존댓말판 `honorificPersona`(:15-26), 돌봄판 `caringPersona`(:28-31)
- 시스템과 작업 규칙: `prompts/system/fortune-master.ts`, `prompts/task/rules.ts`, `prompts/domain/{consultation-quality,reader-counsel,recognition,rules}.ts`

**정본과 이미 맞는 부분**
- :6 "짚은 다음에는 왜 그렇게 되는지 이해해 주고, '~해 봐'처럼 … 작은 행동 하나로 잇는다". 정본의 "단점 → 도움 행동" 흐름과 같다.
- :7 "직설은 분량을 줄이라는 뜻이 아니다"

**정본과 충돌하는 부분**
- :5 "각 소절을 성격·약점 평가로 시작하도록 강제하지 않는다" → 정본 ①은 타고난 성향을 먼저 풀이하라고 한다.
- :5 "성향은 확정된 인격이나 …"
- :8 "'이럴 때 ~하는 너일 수 있어'처럼 가능성으로 그리고" → 일반 헤지를 문체로 강제한다.
- `fortune-master.ts:8` "'…나타날 수 있어'처럼 가능성으로 제시"

### 3.4 헤지를 유도하는 프롬프트 규칙

중복 포함 약 60줄이다.

- **페르소나·시스템:**
  - `persona/yeongnyangi.ts:5,8,11`, `yeoni.ts:2,5`, `neo.ts:2,5`
  - `system/fortune-master.ts:4,7,8`, `task/rules.ts:6,7`
- **도메인:**
  - `domain/rules.ts:4,5,13`
  - `domain/consultation-quality.ts:7,11,12,14`
  - `domain/reader-counsel.ts:63,67`
  - `domain/recognition.ts:19,23,60,62`
- **장 설계:**
  - `fortune/base-chapters.ts:19,41,46,61,65,68`: 장마다 "~하지 않는다" 꼬리가 붙는다.
  - `fortune/counsel-purpose.ts:38,46,51,55,57,58`
  - `fortune/life-consultation.ts:37,44,64,156`
  - `fortune/prevention.ts:25,68,70`
  - `fortune/concise-reading-prompt.ts:14,16,43,45,46,48`
- **질문형:**
  - `fortune/ask/question-editorial.ts:9,15,18,33,41,50,59,61,62`
  - `fortune/ask/question-policy.ts:137,172,219,246`
  - `ASK_PERIOD_GUIDE`·`ASK_COUNSEL_PRINCIPLES` (`fortune/ask/prompt.ts`, [yeongnyangi-ask](yeongnyangi-ask.md) Phase 7)
- **공급자:** `providers/chapter.ts:438,783,793` (일반), :424 (안전: 암·질병 진단 금지)
- **타로:**
  - `fortune/tarot/spread-v3.ts:86,89,114,119,156,160`
  - 공통 `lib/tarot/paid-reading-contract.mjs` (2절)

**분류 기준**
- 상대 마음·재회·결혼 날짜·합격·수익·건강을 확정하지 말라는 줄은 정본 7과 겹친다. 이런 줄은 **한 줄로 통합해 유지**한다.
- "가능성으로", "한계를 밝히고", "성향을 확정하지 않는다", "타고난 기질로 단정하지 않는다"는 **제거하거나 완화**할 대상이다.

### 3.5 결과에 결정적으로 들어가는 문구

| 위치 | 내용 | 비고 |
|---|---|---|
| `fortune/tarot/chapter-discipline.ts:158` → :223 | `TIMING_LIMIT` "타로는 시기를 정해 주지 않아. 이 카드들은 … 보여 줄 뿐이야."를 timing 칸에 주입 | `__tests__/ui/yeongnyangi-tarot-chapter-discipline.test.mjs:82,85,104,110`이 이 문구를 고정한다 |
| `fortune/shared/natal-profile.ts:36`, :75 | "실제 성격·능력·관계의 결과를 확정하지 않습니다", "이 한 궁만으로 성격을 확정하지는 않아" | 차트 해설 문구(추정: 결과 차트 영역에 표시) |
| `app/yeongnyangi/_components/Result.tsx:261,274` | "AI가 작성한 상담 결과예요." | **toss 결제면에만 나온다.** 웹 결과에는 정본 6의 "AI 생성 1줄"이 없다 |
| 상담 전 안내 | `ProductGuide.tsx:93` "실제 상담은 … AI가 작성해요", `_lib/consultation-locale-copy.ts:7`, `DailyTarotCard.tsx:77`, `TarotConsultationGuide.tsx:35`, `_lib/product-curiosity.ts:30,65,75,83,86` | 정본상 허용된 위치는 상담 전 화면이다. 다만 여러 곳에 흩어져 있다 |

### 3.6 사실 대조와 정확도 장치

유지하고 강화한다. "운세 로직에 맞게" 요구의 근거가 되는 장치들이다.

**근거와 기간**
- 근거 패킷: `fortune/ask/packet.ts`, `fortune/ask/contracts.ts` (`ask-evidence-v1`)
- 질문형 첫 장 검증: `fortune/ask/validate.ts:40` `validateAskChapter`. F/T ID, 기간 해상도, 확정 표현, 내부 ID 노출을 본다.
- 기간과 운 검증: `fortune/consultation.ts:160-514`
  - `validateConsultationAnswers`, `assertProfessionalProse`
  - `validatePreciseTiming`, `validateYearLabels`, `validateYearlyPalaces`
  - `validateDashaSequence`/`correctDashaSequence`, `correctTimingEvidence`
  - `validateUngroundedTiming`, `validateMonthPillars`

**원국 사실 교정**
- `fortune/saju/natal-claims.ts:105` `correctNatalClaims`
- `fortune/ziwei/claims.ts:41` `correctZiweiClaims`
- `fortune/chapter-facts.ts` (장별 근거 선택)
- `fortune/life-accuracy.ts`, `worker/yeongnyangi/saju-correction.js`, `worker/yeongnyangi/reading-correction.js`

**위험 단정 차단:** `fortune/reading-quality.ts:147` `validateReadingClaims`
- 정규식 대상: 외도 %, "반드시/무조건 + 재회·결혼·성공", 질병 진단·발생 단정, 오행 치료
- 성향을 분명히 말하는 문장은 이 패턴에 걸리지 않는다(추정). 최소 안전선으로 그대로 둔다.

**그 밖:** 타로 `tarot/master-reading.ts:63`, `tarot/chapter-discipline.ts:200,230`, 언어 `reading-locale.ts:54`, `symbolic-locale.ts:58`

**골든 스크립트:** `scripts/yeongnyangi-question-golden.mjs`(`--chapter`·`--out`·`--live`), `scripts/yeongnyangi-v7-golden.mjs`(`--plan`·`--revalidate-only`)

### 3.7 상담 후 리포트 — 코드로 확인한 실제 동작

| 이름 | 생성 | 시점·표시 | 저장 | 보관함 |
|---|---|---|---|---|
| **이미지 리포트** `app/yeongnyangi/_lib/image-report.ts` (`buildReportModel`, `renderImageReport` :305) + `_components/ImageReport.tsx` | 소유자 브라우저 캔버스에서 그린다. **LLM·이미지 생성·업로드가 없다**(:5-7 주석) | 상태가 `COMPLETED`일 때 결과 화면에 표시된다(`Result.tsx:266` 신점·질문의 하늘, :309 일반) | 서버에 저장하지 않는다. 사용자가 기기에 저장하거나 공유한다 | `Library.tsx:116` "이미지 리포트 만들기"는 결과 화면의 `#image-report`로 가는 링크다 |
| **요약 리포트(공유용)** `app/yeongnyangi/_lib/summary-report.ts` (`yeongnyangi-summary-v1`, `buildSummaryReport` :15) + `_components/SummaryReport.tsx` | 저장된 결과를 투영만 한다. "never runs a calculator or an LLM"(:14) | `COMPLETED`일 때 `<details id="my-fortune-summary">`로 표시된다. 라벨은 "계산된 결과로 요약 리포트 이미지 만들기!"(`_lib/reading-focus-copy.ts:4`) | 공개 링크는 동의한 뒤에만 만든다. 30일, noindex, 차트 요소만 공개(`worker/yeongnyangi/report-share.js`) | 결과 화면을 거쳐서만 쓴다 |

- **리포트 내용의 출처:** 장별 `summary`·`highlights`·`advice`·`questionAnswers` 필드다. LLM이 장을 쓸 때 함께 생성한 값이다(추정: 장 스키마 필드).
- 생선별로 담는 양: 키워드 3~8개, 처방 3~8개, 답 1~3개(`image-report.ts:20-27` `REPORT_TIERS`).
- **결론:** 상담이 끝난 뒤 별도 LLM 호출로 요약을 만드는 단계는 없다. "AI가 상담 내용을 요약한 리포트"라는 표현은 지금 동작과 정확히 맞지 않는다. 지금 있는 것은 "AI가 쓴 상담 본문에서 장별 하이라이트·처방을 모아 엮은 이미지 리포트"다. 어떻게 쓸지는 **결정 D1**이다.

### 3.8 상세페이지와 상품 설명

**앱 안 안내 `app/yeongnyangi/_components/ProductGuide.tsx`**
- :25 "이미지 리포트 · 장별 하이라이트 N개 · 처방 최대 N개"
- :64-66 예시 표지 이미지와 캡션
- :115 "유료 결과는 결과 화면이나 보관함에서 여러 장의 이미지 리포트로 저장할 수 있고"
- 이미지 리포트를 이미 언급하지만, **"상담이 끝나면", "AI가 요약"이라는 시점과 주체는 쓰여 있지 않다.**

**상품별 상세 이미지 원고 `content/product-details/yeongnyangi-*/`**
- 구성: `한글-원고.md` + `manifest.json` + `panels.cjs`. 영냥이 28개에 overview와 prashna가 더 있다.
- 원고의 "리포트"는 '전체 성향 리포트'(질문 없이 목차형으로 받는 상담)라는 뜻으로만 쓰인다. **상담 후 이미지·요약 리포트를 언급한 곳은 0건이다.**
- 타로 4종, 모둠·오마카세 4종, overview 원고에는 "리포트"라는 단어 자체가 없다.
- 이미지는 `node scripts/render-crafted-detail.cjs <id>`로 다시 출력해야 반영된다(`content/product-details/README.md`). 범위는 **결정 D2**다.
- manifest의 `notice`에는 면책 문장이 있다. 예: `yeongnyangi-saju-tuna` "대운·세운은 미래 사건의 확정 날짜나 성공 확률이 아닙니다". 상담 전 안내라서 허용되는 위치다.

**SEO:** 상세페이지의 title·description·H1은 2.1에서 문구를 바꿀 때 함께 점검한다. 이번 조사에서는 보지 않았다.

### 3.9 실천 방안 표시 (현재)

- **이미 있는 시각 요소:**
  - 질문 답 `AnswerTable`(`_components/ReadingBook.tsx:111`): 이유·시기·행동·돌아볼 질문을 행으로 보여 주는 표
  - `ReadingVisuals`: `TimingTimeline`·`KeyPoints`·`AtAGlance`·`YearFocus`·`SajuBoard`
  - `LifeTimingConcordance`, `ReadingCharts`
- **없는 것:** 장의 `advice`는 텍스트다. 주간·월간 실천표, 강점·보완 막대, "단점 → 도움 행동" 표가 없다.

### 3.10 영냥이 2.1 변경 목록

- [ ] **페르소나**(`persona/yeongnyangi.ts`, `yeoni.ts`, `neo.ts`)
  - :5와 :8의 가능성 문체 강제를 지운다.
  - "성향을 먼저 분명히 짚고 → 단점·과한 지점 → '이렇게 하면 도움이 돼'" 순서를 명시한다.
  - 고양이 말투 규칙과 존댓말·돌봄 변형은 유지한다.
- [ ] **헤지 규칙 정리:** 3.4의 일반 헤지 줄을 지운다. 안전선은 `fortune-master.ts`에 한 줄로 모은다. 테스트 `__tests__/ui/yeongnyangi-persona.test.mjs:41,46,147`(/확정 예언은 금지/)를 함께 고친다.
- [ ] **장 축소:** 질문 상담 6/11/15/24/28/36장과 성향 리포트 5/8/11/15장을 "포괄 주제" 몇 개의 굵은 장으로 묶는다.
  - 새 manifest 버전을 핀으로 둔다. 기존 구매는 저장된 manifest와 버전으로 재열람한다.
  - 장 수를 줄이면 장당 목표 분량을 함께 올린다(규칙 17: 하한은 목표 ×0.8 이하, 출력 토큰은 상한 + 머리말 + thinking 이상).
  - 상세 원고·`ProductGuide`·`FishValueTable`의 장 수 표기와 `consultationChapterCounts`를 쓰는 화면을 함께 맞춘다.
- [ ] **타로:** `chapter-discipline.ts:158` `TIMING_LIMIT` 주입을 없앤다.
  - 대신 timing 칸에 질문 기간 안의 실천을 쓰게 한다.
  - 카드별로 의미, 정·역, 자리, 질문 연결을 따로 풀게 한다(spread-v3 :166 지시 강화). 자리 장의 분량은 "장 몫 ÷ 자리 수"에서 자리별 하한을 보장하는 방식으로 바꾼다.
  - 테스트 :82,85,104,110을 고친다.
- [ ] **실천표:** 1단계 공용 블록을 마지막 장과 이미지 리포트에 연결한다. 형식은 `actionPlan:[{period,action,why}]`와 강점·보완 점수다.
- [ ] **사실 대조:** 3.6 장치를 유지한다. 성향 장에 엔진 사실(일간·월령·격국·오행·십성, 자미 명궁 주성 등)을 반드시 인용하게 하고, 빠지면 결정적으로 보충한다.
- [ ] **AI 표기:** 웹 결과에도 "AI가 작성한 상담 결과예요." 1줄을 둔다. 지금은 toss에만 있다.
- [ ] **리포트 문구:** D1 답에 따라 `ProductGuide.tsx:25,66,115`, 28개 원고·manifest, 결과 화면에 "상담이 끝나면 … 리포트" 문구를 넣는다. 결제 문구와 이용권 정책은 바꾸지 않는다.
- [ ] **mock 검증:**
  - `node --test __tests__/ui/yeongnyangi-*.test.mjs` 중 관련 파일
  - `node scripts/run-mock-tests.mjs jest __tests__/worker/yeongnyangi*`
  - `scripts/yeongnyangi-question-golden.mjs`의 mock 경로
  - 이미 저장된 v5·v6·fusion 결과의 렌더 회귀
- [ ] **실호출:** 영냥이 실호출은 상품별로 따로 승인받는다.

## 4. LLM 상담 (영냥이·타로 제외)

**열 설명**
- 장 수는 현재 신규 세션 기준이다.
- "고정문"은 결과에 결정적으로 붙는 면책·틀 문장이다.
- 핀은 저장된 결과를 재열람할 때 쓰는 버전 필드다.
- 판매는 모두 판매 중이다(registry에 `saleEnabled:false` 없음). 예외만 따로 표시했다.

| # | 상품 (featureKey) | 경로 | 마스터 (정의) | 장 수 | 일반 헤지 규칙 | 면책 요구·고정문 | 실천 표시 | 상세 "상담 후 리포트·PDF" | 핀 | 우선 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 진로 지도 `neo-education-career` | /neo-education/ | 네오 `worker/neo-education/generation.ts:89` | 11장 `lib/neo-education/report.mjs:27` | generation.ts:100 "전통 해석은 과학적 능력 측정이 아니므로" | `lib/neo-education/contract.mjs:42` limitations **필수** → report.mjs:949-951 주입, curation.mjs:108 연도마다 "…예측하지 않습니다", 검수 generation.ts:130 "한계…가 있는가?"(false면 미배달 :123), `NeoReportBook.tsx:33,45,48` "해석의 범위" 블록, `scripts/lib/neo-education-presentation-contract.mjs:12` 상세에 '…보장하지 않습니다' 필수 | 로드맵은 문단, 연도 테마는 `<ol>`, 진로는 카드(NeoReportBook.tsx:45-46) | page.tsx:34 "개인화 리포트" | REPORT_VERSION=3, promptVersion, 봉인 digest | P1 (2.2) |
| 2 | 흑월의 경고 `heukwol-warning-consultation` | /heukwol/ | 흑월·연이·네오 `worker/lib/heukwol-report.js:146-148` | v3 27장 (:399) | :146 "가능성의 경고…확정됐다고 말하지 않습니다", :159 "사고·건강은 전통 상징의 한계를 명시합니다"(면책 유도와 안전이 섞임) | v3 폴백 안내 `app/heukwol/v3/HeukwolV3Result.tsx:20`, 검사 `heukwol-v3-validate.js:401,459` `WARNING_CONDITION`(조건 표지 요구) | **이미 표**: 작전 `<dl>`(:74), 12달×5영역 경보표(:162-165), 점검 체크박스(:76) | page.tsx:5 "약 5만 자 리포트와 PDF" | deliveryPlanVersion 2·3 | P1 (2.3) |
| 3 | 인생의 책·인생 총운 `life-book-ai-consultation`·`life-fortune-ai-consultation` | /life-book-ai/ | 윤달 persona-text.js:132 (기본 "30년 경력 명리학자" route:1142) | 10장 + 판독 4 / 총운 V3 25조각 | route:1147-1148, :1616 | 없음 | 산문 | page.tsx:12-13,66 "평생 운세 리포트", 결과 PDF 저장 | plan V2(:1160), 총운 V3(:1178), answerVoice | P2 |
| 4 | 신년운세 `new-year-ai-consultation` | /new-year-ai-consultation/ | 네오 persona-text.js:121 | V2 7장 (:171) | :1545, :1656-1657 "결과를 보장하지 말고", :1946 | 없음 | 산문 + 월별 캘린더 그리드 `NewYearAiClient.tsx:89` | page.tsx:81,169 "PDF로도 정리" | sectionPlanVersion=2 | P2 |
| 5 | 연애 비책 `love-secret-ai-consultation` | /love-secret-ai/ | 연이·서한비 persona-text.js:97,108 | V2 7그룹 약 30소절 (`love-secret-ai-prompt.js:364`) | prompt.js:196,198,274,289,537,605 | 없음 | 산문 + 시기 표 `result/LoveReportOverview.tsx:32` | 재열람(page.tsx:151), 결과 PDF | groupPlanVersion=2 | P2 |
| 6 | 마스터 인연의 서 (+궁합) `master-love-codex`·`-compat` | /master-love-codex/ | 서한비 `master-love-codex-prompt.mjs:435`, UI는 "마스터"로 불일치 | 20장 / 궁합 20장 | prompt.mjs:438 "성향과 경향으로 서술", :512 "[해석 한계]…잠정적", `master-love-codex-consultation.js:129` "점술적 해석이며…확정하지 않는다" | 없음 | 질문별 `actions` 목록 `CodexConsultationAnswers.tsx` + LoveDna 지표 | page.tsx:253 "PDF 소장" | chapterPlanVersion=2 | P2 |
| 7 | 초융합 `fusion-fortune-consultation` | /fusion-fortune/ | 장별 네오·연이·서한비·윤달·무성 `lib/fusion-premium-report.js:23-31` | v3 26키 | `fusion-fortune-prompt.js:196` "단정이 아니라 경향으로", persona :312 | mock 전용 고정문(운영 무관) | 회의 표 `FusionCouncil.tsx:123` + 레이더·월별 타임라인 | "PDF로 내려받을" `FusionFortuneClient.tsx:590` | reportVersion, councilVersion v3 | P2 |
| 8 | 자미두수 전문가 `ziwei-ai-consultation` | /ziwei-ai/ | 무성 persona-text.js:48 | 6그룹 19섹션 | 공통 :75 + `ziwei-personality-context.js:76`, route:1082,1473,1482 | 없음 | `action_plan` 섹션 산문 | 재열람 | groupPlanVersion=2 | P2 |
| 9 | 점성술 전문가 `astrology-ai-consultation` | /astrology-ai/ | 윤달 persona-text.js:20 | 6섹션 | 공통 :75, route:948 | 출생시간 미상 고정문 `AstrologyAiResultClient.tsx:822` | 산문 + 차트 휠 | 결과 PDF 다운로드 | 찾지 못함 | P2 |
| 10 | 베다 전문가 `vedic-ai-consultation` | /vedic-ai/ | 윤달 베다판 persona-text.js:32 | 4그룹 + 근거 흐름 | route:146,152 "운명론으로 단정하지 말고" | 없음 | 산문 + 행성표 | 재열람 | answerVoice | P2 |
| 11 | 나크샤트라 결정판 `nakshatra-ai-consultation` | /nakshatra/ai/ | 이름 없는 "프리미엄 상담가" `nakshatra-ai-prompt.js:12-17` | 9장 | :60,67,207 | 없음 | 산문 | 결과 화면 무료 PDF | answerVoice | P2 |
| 12 | 숙요 궁합 전문가 `sukuyo-compatibility-ai` | /sukuyo-compatibility-ai/ | 서한비 persona-text.js:69 | 15섹션 5그룹 | 공통 :75, route:191,220,2556 | PDF 푸터 "참고용 상담입니다…" `SukuyoCompatibilityAiClient.tsx:1333` | 산문 | 재열람 | groupPlanVersion | P2 |
| 13 | 운명의 업 `karma-destiny-ai-consultation` | /karma-destiny-ai/ | 프롬프트는 이름 없는 상담가(:1124), UI는 네오·서한비로 불일치 | V2 16장 | :1135, :1172 | 결과·PDF 푸터 면책 `KarmaDestinyAiResultClient.tsx:219,1583` | 산문 + 렌즈 레이더 | 재열람, 결과 PDF | chapterPlanVersion=2 | P2 |
| 14 | 네오의 팩폭 작전실 `neo-operation-room-consultation` | /neo-operation-room/ | 네오 `neo-operation-room-prompt.js:250` | 13 + meta (궁합 +4) | :255 "계산 가능한 범위에서 해석했다고 밝힌다", :730 "가능성이 있다로 쓴다", :1257 | 없음 | 7일 미션 `<ol>` `NeoOperationRoomPage.tsx:3119` | 없음 | answerVoice | P2 |
| 15 | 운명 찻집 사주 4종 `fortune-tea-house-{saju,saju-joint,saju-compatibility,sukuyo-compatibility}-consultation` | /fortune-tea-house/ | 연이 (공동 상담은 네오 추가, `tea-saju-specialist.js:12-15`) | 전문가판 5장, 공동 +3장 | route:167 "찻집의 이야기일 뿐임을 지킨다", :180 "'단정하기 어렵지만'처럼 완곡하게", :4285, :4393 | 폴백 초안 고정문 :2628,2837,2847 (빈 칸을 메움) | `actionPrescription` 텍스트 `TeaHouseResultSheet.tsx:204` | 없음 | sajuReportVersion, promptVersion | P2 |
| 16 | 심화 자미 PDF `ziwei-deep-pdf` | /ziwei/chart/ 안 패널 | 무성 `ziwei-deep-report-prompt.mjs:346` | 15장 | :222 "성향과 확률·경향으로 서술" | 없음 | PDF 산문 | 상품 자체가 PDF | deliveryPlanVersion=2 | P2 |
| 17 | 사주 고급 궁합 `saju-compat-premium` | /saju/compatibility/premium/ | 프롬프트는 이름 없는 명리학자(:29), UI는 연이로 불일치 | 4그룹 8섹션 | prompt.js:31-32 "명식은 경향일 뿐이며…라고 안내합니다" | `PAST_LIFE_NOTE` "재미로 읽는…" `saju-compat-premium-facts.js:300` → 결과 :169 | 실천 목록 + **4축 막대**(ResultClient:115) | 보관함 저장 | PROMPT_VERSION, FACTS_VERSION | P2 |
| 18 | 사주 맞춤 작명 `premium-naming-prompt` | /naming-ai/ | 작명가(마스터 없음) | 8장 `naming-report-delivery.js:10` | :674 (생시) | 결과 푸터 "참고 자료입니다" `result/resultCopy.ts:178` | 이름 후보 비교 표 | "PDF 저장" page.tsx:121 | RESULT_VERSION | P3 |
| 19 | 사주 전문가 상담 결과 `saju_ai_question_prompt` | /saju/ (`js/saju-engine.js`) | 중립 "명리학 상담가" `worker/routes/fortune.js:217`, 연이·네오 요약 추가 | 12장 (`worker/lib/saju-ai-prompt.js:104-170`) | **`fortune.js:225` "마무리 근처에서 … 참고용 도구라는 점을 … 한 번 담으세요"(본문 면책 직접 지시)**, :223, :600 | `saju-ai-prompt.js:2160-2175` `ensureSajuPromptQuality`가 프롬프트에 헤지 줄을 자동 추가 | 텍스트 장 | 없음 | (확인 못함) | P2 (빠른 수정) |
| 20 | 질문 AI 4종 `{ziwei,astrology,vedic,sukuyo}_ai_prompt_generator` | /ziwei/ /astrology/ /vedic/ /sukuyo/ | 무성·윤달·윤달(베다)·서한비 | 10파트 `feature-question-delivery.js:22-33` | :30,43, 각 *-ai-prompt.js | caution 고정 저장 :159 (화면 노출은 추정상 없음) | 제목·문단 `js/saju-engine.js:7373` | ziwei만 "심층 PDF는 별도" | — | P3 |
| 21 | 연이 운명 상담 `fortune-chat-consultation` | /fortune-chat/ | 연이·네오 (`worker/yeongnyangi/prompts/persona/`) | 고등어 5장 | 영냥이 3.4와 같은 파일 | MODE_NOTE "명식만으로는 단정하기 어려운 질문이라…" `app/fortune-chat/ConsultationResult.tsx:20-21` | ReadingCharts, 행동 장은 산문 | 없음 | — | P2 (영냥이와 함께) |
| 22 | 손금 `palm-reading-general` | /palm-reading/ | 연이 `palm-vision.js:768` | 18항목 | `palm-vision.js:690`, persona :87 | **결과 치환 필터** `worker/routes/palm.js:565` → `lib/palm/palm-map-engine.js:52-69` 금칙어를 "…단정하지 않습니다"로 바꿈, :1593, :1718 | pre-wrap 텍스트 + `<ul>` | "PDF 저장은 포함하지 않아요" | — | P3 |
| 23 | 휴먼 디자인 리포트 `human-design-report` | /human-design/ | 이름 없는 분석가 `human-design-report-prompt.js:58` | 18장 | :77 "운명을 단정하지 마세요" | — | practicalGuide 산문 | "PDF로 간직하세요" | — | P3 |
| 24 | 운명의 지도 심층 `destiny-compass-deep-report` | /destiny-compass/ | 꽃돼지 `destiny-compass-report-contract.js:169` | 10섹션, 마지막 "오늘부터의 다섯 걸음" | (안전만) | degraded 섹션 '참고' 라벨 `destiny-compass-ai.js:696` | 산문 + DestinyRadar | PDF 저장 | — | P3 |
| 25 | 바람끼 테스트 `relationship-boundary-test` | /relationship-boundary-test/ | 이름 없는 상담가 :158 | 5장면 + 요약 | :150,152,159 | 클라이언트 고정문 `RelationshipBoundaryTestClient.tsx:181,194,207` "결과는 참고용입니다." | 산문 | 없음 | — | P3 |
| 26 | 정신분석 해몽 `dream-psycho-analysis` | /dream/psycho/ | 프로이트 박사 `worker/routes/dream.js:666` | 5장 × 2파트 | :670 "임상 진단이나 미래의 사실이 아닙니다" | — | 마크다운 산문 | 없음 | — | P3 |
| 27 | 요가 구루 `yoga-guru-per-use` | /yoga-guru/ | Divya 구루 | 4~16스텝 | (안전: 스텝별 caution 필수) | — | 스텝 카드 | 없음 | — | P4 (안전 문구는 유지) |
| 28 | 반려동물 `pet-saju-ai-consultation`·`pet-compatibility-ai` | /pet-saju/ | 중립 상담가 `pet-saju-ai.js:30` | 가변 | `pet-report-delivery.js` "(결과를 단정하지 않기)" | 각주 "의학적 진단이 아니라…" (안전) | 산문 | 없음 | — | P3 |
| 29 | 애니멀 토템 `animal-totem-basic`·`-deep` | /animal-totem/ | 해설가 :366 | 6필드 | :386 | — | `<ol>` | 없음 | — | P3 |
| 30 | 지오맨시 `geomancy`·`openGeomancyOracle` | /geomancy/ | 술탄·연금술사 `oracle.js:68` | 7섹션 | :92, 공통 :75 | — | 텍스트 | 없음 | — | P3 |
| 31 | 사주 궁합 분석 `compat-saju-compatibility` | /saju/compatibility/ | 연이 | 4그룹 | prompt.js:123,149 | "※ 전생 인연 풀이는 명리학적 재미 콘텐츠입니다" `js/saju-compat-render.mjs:181` | — | — | — | 판매 종료 — 손대지 않음 |
| 32 | 연이의 아우라 사진관 `yeoni-beauty-recipe` | /yeoni-beauty/ | 연이, **LLM 없음**(템플릿 `worker/yeoni-beauty/aura.js`) | 10장 | — | aura.js:69,82 "첫 단서예요/제안이에요", :79-81 패치 테스트 (안전) | 팔레트·`<ol>`·레시피 카드 | 없음 | — | P4 (문구만) |
| 33 | 네오에게 물어봐 `neo-email-consultation` | /neo-consultation/ | 네오(사람이 검수, 자동 LLM 없음) | 자유 | — | 페이지 "같은 결과를 보장하지 않습니다" `NeoConsultationClient.tsx:207` | 메일 | 이메일 답변 | — | 범위 밖 (사람 작성) |

**표 밖의 화자 불일치:** 운명의 업, 인연의 서, 사주 고급 궁합, 나크샤트라는 프롬프트 화자와 UI 화자가 다르거나 화자가 없다. 정본 1항의 "각 마스터"를 지키려면 둘 중 하나로 맞춰야 한다.

## 5. 타로

**판정 기준:** 카드마다 ①카드 뜻 ②정·역 ③자리 의미 ④질문 연결을 쓰고, ⑤카드 사이 흐름을 엮는가.

| 상품 | 경로 | 화자 | 카드·자리 | 카드별 설명 (①~⑤) | 일반 헤지·고정문 | 장·행동 | 상세 리포트 | 판매 | 우선 |
|---|---|---|---|---|---|---|---|---|---|
| 타로 오라클 4종 `tarot-prompt-maker{,-standard,-deep,-master}` | /tarot/prompt-maker | 중립 "전문 타로 리더" `lib/tarot/oracle-consultation.mjs:242` | 1~14장. 자리는 클라이언트가 보낸다 | **가장 큰 구멍.** 카드별 규칙 `worker/lib/tarot-oracle-delivery.js:52`는 정역을 "유지"하라고만 한다. 카드 뜻·방향 풀이 지시가 있던 스키마(`oracle-consultation.mjs:267`)가 `split('[출력 형식]')`(:64)에서 잘린다. 카드명 포함은 검사하지 않고, 조합은 1번 카드 기준 쌍뿐이다(:57) | 공통 H1·H2, `oracle-consultation.mjs:245-246` | 공통 12부분 + 카드 N + 조합. 행동은 3항목 `<ul>` | "PDF·후속 대화 제공하지 않습니다", "…참고이며…보장하지 않습니다" | 판매 | P3 |
| 우리는 무슨 사이? `tarot-love-relationship` | /tarot/love | 중립 상담가 | 6장 `lib/tarot/spreads.mjs:98-146` | ①②③○ ④는 카드 단위로 요구하지 않음 ⑤○(:107). 4문단 중 2개가 "반대 조건·중단 기준" | `love-reading-llm.mjs:106` | 9부분, 행동은 텍스트 | "아홉 부분으로 나누어 저장" | 판매 | P3 |
| 마인드 스캔 `tarot-mindscan` | /tarot/mindscan | 중립 상담가 | 5자리 × 메인+보조 | 보조 카드에 방향이 없다. **모든 자리가 "단정할 수 없는 이유로 끝난다"로 강제**된다(`worker/lib/mindscan-delivery.js:31`) | :31,35,37, `mindscan-reading.mjs:687,689,692` | 9부분 | 상세 "19부분"과 코드 9작업이 불일치(문구 결함, 보고만) | 판매 | P3 |
| 셀레스티얼 하모니 `tarot-celestial-harmony` | /celestial-harmony.html | 전문 타로 리더 | 11장 = 행성 자리 | ①②③○, **④ 사용자 질문 입력이 아예 없다**(`worker/lib/question-service-registry.js:21`) | `celestial-harmony.js:308`, `celestial-report-delivery.js:75`, 초안 `celestial-melody-reading.mjs:584,601` | 12부분, practices 목록 | "PDF 제공…보장은 없어요" | 판매 | P3 |
| 찻집 타로 3·5장 `fortune-tea-house-tarot{,-five}-consultation` | /fortune-tea-house | 연이 | 3/5장 | **①~⑤ 모두 요구하고 검증한다**(카드별 5필드 :4331-4336, `assertTarotDeepQuality` :3578). 모범 사례다 | :157,164,167,211,4326,4328,4367,4369. 폴백 고정문 :606,609 "…단정하는 것은 피하는 편이 좋습니다"가 빈 필드를 메운다 | 그룹 생성, actionPrescription 텍스트 | 텍스트 파일 저장 | 판매 | P2 (찻집과 함께) |
| 영냥이 타로 | 3절 | 영냥이 | 생선별 최대 5/7/9/10장 | 지시는 ①~④를 갖췄다(spread-v3.ts:166). 자리 분량은 장 몫을 나눠 쓴다(낮은 등급에서 짧음, 추정) | 3.4·3.5 | 5/8/11/15장, **AnswerTable 표** | — | 판매 | P0 |
| 결정적 5종 `tarot-year-fortune`·`-reunion-reading`·`-crystal-soul-reading`·`-numerology-reading`·`tarot-ijik` | /tarot/year /tarot/reunion /tarot/crystal-soul /tarot/numerology /tarot-ijik.html | 없음 | 12/5/5/5/7 | 카드 뜻과 정·역은 사전에서 렌더한다. **질문 연결 없음**(수비학만 키워드로 연결). 재회는 userQuestion을 받고도 쓰지 않는다(`lib/tarot/tarot-interpretation-engine.mjs:1596`) | `ijik-reading.mjs:287`, `numerology-tarot.mjs:287,389,1627`, 엔진 :1345,1360,2887,3759 | 월별·카드별 섹션과 체크리스트 목록 | "PDF는 제공하지 않" | 무료(2027-02-13까지) | P4 |
| 무료 명리 3장·오늘의 타로 | /tarot/mingri, /today | 없음 | 3장 | 자리마다 한 문단. 오늘의 타로는 역방향이 없다(`js/core/tarot/master-reading.mjs:371,378`) | :110-112,147,149 | — | — | 명리 3장은 판매 종료, 오늘의 타로는 무료 | P4 |

## 6. 결정적 고정 문구

LLM을 쓰지 않는다. 문구만 고친다.

**재생성 경로**
- `worker/lib/saju-section/paid-*.src.js`는 `node scripts/extract-saju-section-runtime.mjs --write`로 runtime을 재생성한다.
- `lib/saju/*.mjs`는 `reading-depth.generated.js`로 생성된다.
- `js/*`와 루트 html은 public 미러를 `npm run sync:public`으로 갱신해야 한다.

| 상품·기능 | 소스 | 렌더당 헤지 | 대표 file:line | 틀 문장 반복 | 우선 |
|---|---|---|---|---|---|
| 유료 사주 종합 15장 | `worker/lib/saju-section/paid-renderers.src.js` | 약 30개(추정) | :838,846 건강, :854,860 재물(안전 성격이지만 본문 반복), 판정 보류 :1156,1824,1898,2097 | "흔한 오해 바로잡기" 13회, "스스로 확인할 질문" 15회, "꼭 지켜야 할 한계" 2회 (`summaryDepth` :424 → :930) | P4-1 |
| 무료 기본 자미 12궁 | `js/core/saju/basicFortunePresentation.js:396-408` | 12궁 소개 둘째 문장이 12개 모두 헤지, 캡션 약 9개 | :398 "실제 가족의 수나 인품을 단정하지 않습니다", :400, :401, :402, :439, :518, :549, :554, :718 | 궁을 열 때마다 같은 캡션 | P4-1 (노출이 가장 많음) |
| 대운 장 | `paid-cycle.src.js` | 대운마다 3개 | :131 "…예언은 아니랍니다.", :146, :149 | 대운마다 같은 3문장 | P4-1 |
| 퀀텀 명리 `rpt_quantumCard` | `paid-quantum.src.js` | 11줄 | :74 (충 행마다), :82 (합 행마다), :96, :106, :868, :869, :1080 | 행마다 반복 | P4-1 |
| 원국 리딩 | `paid-natal-reading.src.js` (+ 영문 `paid-natal-intl.src.js:116,172`) | 약 12개 | :68 (건강, 안전), :174 "참고값으로만", :81,91,92,181,435,488 | "참고로만 봐" 계열 | P4-1 |
| 격국 핵심 | `lib/saju/gyeokguk-authority-copy.mjs:17`, :12 | 2개 | :17 "…수익이나 손실을 예측하지 않습니다." | 판정 보류 때 1회(추정) | P4-2 |
| 라이트 사주 화자 | `js/core/saju/reading-personas.js:42,74`, `lib/saju/reading-depth.mjs:313-357` | 약 8개 | 네오 첫말 "명식은 흐름을 보는 참고 자료야" | 시각 미상 "참고로만" | P4-2 |
| 손금 엔진 | `lib/palm/palm-map-engine.js:1593,1718,1786,1790,1928` + 치환표 :52-69 | 고정 5개 + 조건부 최대 4회 | :1718 "이번 사진에서는 흐름이 옅어 단정하지 않습니다." | 소선 4개 | P3 (손금과 함께) |
| 자미 궁합 | `paid-ziwei.src.js` `renderZiweiCompatPaid` :4041,4043,4053 | 6개 | "성공 확률이나 상대의 마음을 측정한 결과가 아니며" | | P4-2 |
| 숙요 궁합·전생 | `paid-sukuyo-compat.src.js:1511,2332,2430-2432`, `js/saju-engine-tarot-sukuyo-quantum.js:9695,11544`, `worker/routes/sukuyo.js:1249` | 약 6개 | "실제 전생을 단정하는 예언이 아니라" | 지표마다 "참고값 N" 칩 | P4-2 |
| 사주 궁합 라이트 | `js/saju-compat-render.mjs:69,70,181`, `js/saju-engine.js:24085,24388` | 4개 | "가볍게 참고해 주세요" | limitations 배열 | P4-2 |
| 달빛 럭키 리추얼(로또) | `js/saju-engine-tarot-sukuyo-quantum.js:4982,4995,5083,5354,5381,5386` | 흐름당 5~6개 | "당첨 예측값이 아닙니다" | 같은 면책을 3+1+2회 | **결정 D3** |
| 헬스 리포트 | `paid-health.src.js:304→2143`, `js/entertain-engine.js:607` | 2개 | "의학적 진단이나 치료를 대체하지 않으며" | | 안전이라 1회로 유지 |
| saju-engine 기타 | `js/saju-engine.js:22161,27174,27581,3747,3753,4094,10018,25337` | 약 8개 | "상승궁·MC·하우스는 확정이 아니라 가능성의 범위로" | | P4-3 |
| 빌런·도파민·해부도·관상 | `paid-villain.src.js:1245`, `js/core/saju/dopamineResult.js:948`, `destiny-anatomy/copy.js:26,86,340`, `PastLifeFaceUI.js:2010,3057`, `PhysiognomyUI.js:1416,1600` | 1~5개씩 | "재미로 보는", "오락용" | 전생 관상 원형마다 같은 틀 | P4-3 |
| Next 오락 앱 | `app/saju/love-simulation/page.tsx:132`, `app/saju/destiny-bias/*`, `app/saju/destiny-meeting-place/_lib/copy.ts:185`, `app/saju/animal-destiny/*/copy.ts:489` | 화면당 1~2개 | "오락 콘텐츠입니다" | | P4-3 |
| 베다 기본 | `vedic-astrology.html:4697,8011` | 2개 | "이 정보는 참고용입니다." | | P4-3 |
| 헤지 0건 | paid-charm·skill·energy·encyclopedia, reportDashboard, 테토/에겐, nakshatra(-premium), sibyl, fpti, TodayHub, oracle-kcg, astral-soul, 룬, ifa, 홍차, destiny-compass 컴포넌트 | — | — | 틀 문장은 별도 점검 | — |

## 7. 면책 문구가 있어야 통과하는 가드와 테스트

이 문구들을 지우면 아래가 실패한다. **같은 커밋에서 고친다.** 안전 문장을 고정하는 것은 유지한다.

| 대상 | 파일:줄 | 처리 |
|---|---|---|
| 진로 | `lib/neo-education/contract.mjs:42,45,58-59` limitations 필수, generation.ts:130 검수 항목, `scripts/lib/neo-education-presentation-contract.mjs:12`, `scripts/neo-education-golden.mjs:129-130` | 2.2에서 함께 고친다. 상세의 '보장하지 않습니다'는 상담 전 안내라 유지 검토 |
| 영냥이 | `__tests__/ui/yeongnyangi-tarot-chapter-discipline.test.mjs:82,85,104,110`, `__tests__/ui/yeongnyangi-persona.test.mjs:41,46,147`, `__tests__/ui/yeongnyangi-{ziwei,astrology,vedic}-derived.test.mjs`의 건강 고지 상수(안전) | 2.1 |
| 타로 공통 | `__tests__/ui/paid-tarot-contract.test.mjs:21,24,27` (`TAROT_EVIDENCE_LIMIT`), `__tests__/worker/oracle-consultation.route.test.js:98`, `love-tarot-delivery.route.test.js:170`, `mindscan-delivery.route.test.js:144`, `scripts/verify-mindscan-reading.mjs:143` | 2.1(영냥이 타로)과 2.4 타로 |
| 공통 레이어 | `__tests__/ui/consultation-life-editorial.test.mjs:42` (/생활 점검/), `__tests__/worker/expert-character-personas.test.js:64-65`, `__tests__/ui/trait-profile-saju.test.mjs:112`, `__tests__/ui/saju-temperament.test.mjs:112,125`, `__tests__/ui/saju-luck-judgement.test.mjs:54`, `__tests__/saju/shinsal-canon.test.mjs:477` | 2.4-0 |
| 사주 AI | `scripts/verify-saju-ai-section-plan.mjs:140-151,161-162`, `__tests__/worker/saju-ai-prompt-domain-templates.test.js:167,279`, `saju-ai-prompt-advanced-factors.test.js:429`, `__tests__/worker/saju-gyeokguk.test.js:155` | 2.4. 대부분 안전 문장이라 유지 |
| 기타 LLM | `scripts/verify-human-design-report.mjs:187`, `__tests__/worker/saju-compat-premium-prompt.test.js:52`, `__tests__/worker/vedic-ai-prompt-domain-templates.test.js:266-267` | 해당 상품 라운드 |
| 결정적 | `__tests__/ui/quantum-shared-relations.test.mjs:67`, `__tests__/ui/free-fortune-browser-policy.test.mjs:66` (로또), `__tests__/palm/palm-ui-requirements.test.js:252`, `__tests__/palm/both-hands-comparison.test.js:172-173`, `__tests__/ui/dopamine-study.test.mjs:61`, `__tests__/ui/fun-compat-cta.static.test.js:31,41`, `__tests__/worker/destiny-bias-share.test.js:200`, `__tests__/worker/idol-chemi-copy.test.js:65`, `__tests__/ui/saju-compat-render.test.mjs:127`, `__tests__/saju/remedy-render-html.test.mjs:56`, `__tests__/saju/remedy-copy-sweep.test.mjs:164` | 2.4 결정적 라운드 |
| 상담 전 고지 보호 (유지 근거) | `__tests__/ui/free-crafted-panel-policy.test.mjs:69-79` "notice keeps disclaimers…verbatim" | 유지한다. 정본 6의 "안내는 상담 전 한 곳" 위치 |

## 8. 단정을 막는 장치 — 최소 안전선으로 유지한다

마스터 톤으로 바꾸면 아래 장치에 걸릴 수 있다. 성향을 분명히 말하는 것은 통과해야 하고, 위험한 단정만 막아야 한다. 라운드마다 mock으로 확인한다.

- `worker/yeongnyangi/fortune/reading-quality.ts:147` `validateReadingClaims`
- `worker/lib/heukwol-report.js:281,625` (`HEUKWOL_UNSUPPORTED_CLAIM`)
- `worker/routes/fusion-fortune.js:91-93,104-108`: 확실·분명·단정·결정·보장이 반드시·100%와 같은 문장에 나오면 걸린다.
  - "분명" 같은 일반 단정어까지 막으므로 **완화가 필요할 수 있다**.
- `worker/lib/saju-compat-premium-prompt.js:25` `FORBIDDEN_SENTENCE_PATTERN`
- `worker/lib/love-secret-ai-prompt.js:784` `UNSAFE_RELATIONSHIP_ADVICE`
- 찻집 `TAROT_DETERMINISTIC_CLAIM_PATTERN` (`worker/routes/fortune-tea-house.js:99,3555`)

## 9. 안내를 한 곳에 모을 위치 후보

**상담 전 (정본 6의 단일 안내 위치)**
- `js/feature-detail-panels.mjs:109-122` "이용 전 알아 둘 점". 문구 원천은 `js/free-crafted-panel-policy.mjs:2`와 `detail.journey.trustNotes`다.
- `app/fortune-chat/ConsultationIntake.tsx:112`
- 영냥이 `ProductGuide.tsx:93` 고지 영역

**결과 화면의 "AI 생성" 1줄**
- 있음: `app/yeongnyangi/_components/Result.tsx:261` (toss 전용), `app/astrology-ai/result/AstrologyAiResultClient.tsx:789`
- toss 결제면에만 있음: 찻집·연애 비책·인생의 책·초융합·숙요 궁합
- 공통 후보: `components/fortune/AiResultReportLink.tsx` (렌더 위치 `components/fortune/PagedResultViewer.tsx:196`, `app/records/view/SavedRecordClient.tsx:77`)

## 10. 우선순위와 실행 순서 (2단계)

**순서의 원칙**
- 판매 중이면서 LLM을 쓰고 노출이 큰 상품부터 한다.
- 공통 레이어는 한 번에 고친다.
- 장 구성이 바뀌는 상품은 버전 핀을 올려 새 세션에만 적용한다. 저장된 결과는 원본 그대로 재열람한다.

| 순서 | 묶음 | 한 줄 변경 요약 |
|---|---|---|
| 2.1 (P0) | 영냥이 28 + 연이·네오 질문 상담 4 (`fortune-chat-question-*`)와 연이 운명 상담(`fortune-chat-consultation`) | 3.10 목록. 페르소나의 가능성 문체를 지우고 성향 먼저, 장 축소(새 manifest 핀), 타로 카드별 풀이와 `TIMING_LIMIT` 제거, 실천표, 웹 AI 1줄, D1에 따른 리포트 문구, 상세 원고 |
| 2.2 (P1) | 진로 지도 | 11장 → 6~7장, limitations 필수와 "해석의 범위" 블록을 상담 전 안내로 옮김, curation 연도 caution 반복 제거, 로드맵·세운을 표로, 검수 기준 수정, 봉인 digest 재열람 유지. **판매 중이라 다음 배포 때 실구매자에게 바로 적용된다** |
| 2.3 (P1) | 흑월 v3 | 판결 → 타고난 성향 → 영역·대운·월 순서, 27장 묶음 검토(`deliveryPlanVersion` 4 핀), :146,159 헤지 정리(안전 한 줄은 유지), 작전표·히트맵·타임라인 유지, 골든은 기존 `scripts/heukwol-v3-golden.mjs` 재사용 |
| 2.4-0 | 공통 레이어 (2절) | `fortune-reasoning-contract.js:75,40,100`, `ziwei-personality-context.js:76`, `consultation-life-editorial.js:44-45`, `question-fit`·`question-answer-guide`, `consultation-answer-contract.js:51,137`, `expert-character-persona-text.js` 일반 헤지, `expert-subchapter-prompt`, `followup-solution-prompt`, `consultation-counsel.mjs:11` + 7절의 공통 테스트. answerVoice 핀 영향 확인 |
| 2.4-1 | 사주 전문가 상담 `saju_ai_question_prompt` | `fortune.js:225` 본문 면책 지시 삭제, `ensureSajuPromptQuality` 자동 헤지 줄 정리, 12장 묶음, 30일 실천을 표로 |
| 2.4-2 | 대표 3종: 인생의 책·인생 총운, 신년운세, 연애 비책 | 화자 일치(윤달·네오·연이), 성향 장 먼저, 장 묶음(plan·section·group 버전 핀), 실천표와 기존 캘린더·시기 표 활용, PDF 반영 |
| 2.4-3 | 30k~50k 나머지: 인연의 서(+궁합), 초융합, 자미 AI, 점성 AI, 베다 AI, 나크샤트라 AI, 숙요 궁합 AI, 운명의 업, 네오 작전실, 찻집 사주 4종, 자미 심층 PDF, 사주 고급 궁합 | 상품별 일반 헤지(4절 열) 정리, 고정 푸터 면책 삭제(업·숙요·찻집 폴백·고급 궁합 `PAST_LIFE_NOTE`), 화자 불일치 해소, 장 묶음과 핀, 실천표(작전실 7일 미션은 표로). 초융합은 단정 검사 완화 검토 |
| 2.4-4 | 타로 LLM: 오라클 4, 연애, 마인드스캔, 셀레스티얼, 찻집 타로 2 | 오라클 카드별 풀이 지시 복원과 카드명·방향 포함 검사, 마인드스캔 "단정할 수 없는 이유" 강제 삭제와 보조 카드 방향, 연애는 카드별 질문 연결, 셀레스티얼은 질문 입력 검토(범위 큼, 결정 필요), 찻집 폴백 고정문 교체, `TAROT_EVIDENCE_LIMIT`은 안전 한 줄로 |
| 2.4-5 | 저가 LLM: 질문 AI 4종, 손금, 휴먼 디자인, 운명의 지도, 바람끼, 해몽, 반려동물, 토템, 지오맨시, 작명 | 일반 헤지 정리, 손금 치환 필터를 "삭제" 방식으로, 고정 클라이언트 문구(바람끼 :181,194,207) 정리, 작명 푸터 정리 |
| 2.4-6 | 결정적 문구 | 6절 순서: paid-renderers → basicFortunePresentation 자미 → paid-cycle → quantum → natal(+intl) → 격국·화자 → 궁합류 → saju-engine 기타 → 오락 앱 → 결정적 타로 5 + 무료 명리·오늘의 타로. 재생성과 `sync:public`. 안전 문구(헬스·요가·아우라 패치 테스트)는 1회 유지 |
| 제외 | 판매 종료·과거 상품(`compat-saju-compatibility`, 명리 타로 3장, 자미 섬 2), `neo-email-consultation`(사람 작성), 복사용 프롬프트 생성기(`prompt-hub-template`, `compat-llm-prompts` 등) | 재열람 원본을 유지하고 손대지 않는다. 생성기는 결과 본문이 아니므로 필요할 때만 한다 |

## 11. 사용자 결정이 필요한 것

**D1 영냥이 "AI 요약 리포트"**
- 추천 (A): 지금 있는 이미지 리포트를 그대로 쓰고 사실대로 적는다. 상세와 상품 설명에 "상담이 끝나면 AI가 쓴 상담 내용을 장별 하이라이트·처방으로 엮은 이미지 리포트를 결과 화면과 보관함에서 받을 수 있어요"라고 명시한다. 이유는 다음과 같다.
  - 추가 LLM 비용이 0이다.
  - 문구만 바꾸는 GREEN 작업이다.
  - 실제 동작과 일치한다.
- (B): 완료 후 LLM을 한 번 더 호출해 요약 리포트를 생성하고 저장한 뒤 보관함에 표시한다. 상담마다 호출이 1회 늘어난다. 저장 스키마, 재열람, 환불 경계가 바뀌므로 RED이고, 실호출도 별도로 승인받아야 한다.

**D2 상세 이미지 재출력 범위**
- 추천 (A): `ProductGuide.tsx`, 28개 manifest와 원고 텍스트, "받는 것" 패널만 다시 출력한다.
- (B): 28개 전 패널을 다시 출력한다. 이미지가 크고 검수 비용이 든다.

**D3 사행성·의료 안전 문구** (로또 "당첨 예측값이 아닙니다", 헬스·요가·반려동물 의료 고지)
- 추천: 결과에서 반복하지 않고 1회만 유지한다. 정본 7 최소 안전선의 예외로 정본 문서에 적는다.

**D4 CMS 오버라이드 확인** (2절 함정)
- 운영 CMS에 저장된 페르소나와 프롬프트를 확인하려면 읽기 전용 조회가 필요하다.
- 값을 바꾸는 것은 운영 DB 쓰기라서 금지다. CMS 값이 있으면 어떻게 할지 사용자가 정한다.

**D5 셀레스티얼 하모니 질문 입력 추가**
- 입력 UI와 전달 계약이 바뀌는 범위다.
- 추천: 이번 개편에서는 카드와 행성 풀이 품질만 다룬다.

## 12. 조사 한계

**확인하지 못한 것**
- 점성 AI의 버전 핀, 찻집 기본 deepSections 수
- 진로 지도 배포 run의 모드
- 영냥이 장 스키마 필드가 LLM 출력인지에 대한 최종 확인
- SEO 메타
- 무료 LLM 결과 가운데 운명의 지도 `/narrate` 외의 경로

**미검증:** 실제 LLM 문장 품질은 mock으로 입증되지 않는다.

**범위 밖 결함 (보고만)**
- 마인드스캔 상세 "19부분" 문구와 코드 9작업이 맞지 않는다.
- 재회 타로가 userQuestion을 받고도 쓰지 않는다.
- 영냥이 웹 결과에 AI 표기가 없다. 2.1에서 처리한다.
