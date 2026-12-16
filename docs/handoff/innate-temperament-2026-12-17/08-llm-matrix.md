---
status: done
updated: 2026-12-17
next: "없음 — 조사 기록이다. 할 일은 ../innate-temperament-first-2026-12-17.md 를 본다"
---

# 조사 보고 — 영냥이 외 LLM 상담 성향 매트릭스 (2026-12-17)

> 읽기 전용 조사 결과의 원문이다. 기준은 `origin/main` `a22fe7ea8d`(2026-12-16). 줄 번호는 그 시점 기준이며, 고치기 전에 다시 확인한다.
> 결정과 단계의 정본은 [인수인계 문서](../innate-temperament-first-2026-12-17.md)다. 보고서의 제안과 다르면 그 문서를 따른다.

# 영냥이 제외 LLM 상담의 "성향 먼저" 구조 조사

경로 기준은 저장소 루트(HEAD a22fe7ea8d)이다. `L/`은 `worker/lib/`, `R/`은 `worker/routes/`다. 표시가 없으면 코드로 확인한 내용이다. 파일은 바꾸지 않았고 테스트·LLM·운영 환경값은 확인하지 않았다.

## 먼저 고칠 전제

성향 블록이 6종에 있다는 전제와 달리, 새 세션에서 실제로 나가는 것은 신년·카르마·흑월 셋뿐이다. 승인 판정(기본 켜짐, L/engine-rollout.js:7)이 붙으면 나머지는 근거가 빠지거나 흐려진다. 1990-03-15 10:30 여성 명식을 순수 함수에 넣어 확인했다.

- **초융합, 연이 운명 상담(유료 사주):** 성향 줄 자리에 "후보는 확정이 아니다" 같은 규칙 네 줄만 들어간다(L/fusion-fortune-prompt.js:524-527, L/guardian-fortune-prompt.js:131-134). 십성·오행 분포도 일반 조언 문장으로 바뀐다(L/saju-authority-consumer.js:233).
- **인생의 책·총운:** 1장에도 성향 줄이 없다(R/life-book-ai.js:1535).
- **연애 비책:** 성향 블록이 꺼지고 기본 성향 줄만 남는다(L/love-secret-ai-prompt.js:481).
- **인연의 서:** 성향 블록이 꺼진다(R/master-love-codex.js:720). 남은 근거는 생시를 알아도 `provisional`이다(L/master-love-codex-evidence.js:32). 규칙은 이를 "가정"이라고 밝히게 한다(L/master-love-codex-consultation.js:130).
- **테스트:** `__tests__/ui/saju-temperament-prompts.test.mjs:140`은 승인 판정 없는 입력만 봐서 이 문제를 잡지 못한다.

## 매트릭스

순위는 가격, 추천 순서(js/core/popular-services.mjs), 결함 크기로 정했다. 실제 매출 순위는 DB에만 있어 확인하지 못했다.

### 사주 기반

| 상품(원) | 첫 장이 성향인가 | 성향 근거 | 이어 쓰기 | 약점 | 충돌 지시 | 새 판 켜기 | 크기·순위 |
|---|---|---|---|---|---|---|---|
| 초융합 50,000 | 사주 장이 기질 먼저(프롬프트 :1052) | 없음(위 결함) | L/expert-subchapter-prompt.js:18 | 전용 성향 장은 2단계·선택 | :979, :1175 | context.groupPlanVersion 3 | A·1 |
| 연이 운명 상담 5,000 | 답 다음 innerState가 성향 | 없음(위 결함) | topicAdvice가 약점에서 행동으로 | 유료만 나쁨(L/guardian-paid-delivery.js:21) | 보류 규칙 | context 저장, 새 핀 필요 | A·1 |
| 인생의 책·총운 30,000 | 제목만 | 없음(위 결함) | 위 18행 | 용신·기신이 미확정 | 보류 규칙 | planVersion 4(별도 워크트리) | A·1 |
| 연애 비책 30,000 | nature | L/love-secret-ai-facts.js:337 | 위 18행 | 보류 규칙 동반 | 판정 규칙 | groupPlanVersion 3(별도 워크트리) | A·1 |
| 신년 30,000 | nature(R/new-year-ai.js:174) | :1576, :1911 | :201-287 | 보류 규칙 동반 | :1946 부근 | sectionPlanVersion 3(별도 워크트리) | A·1 |
| 인연의 서 30,000, 궁합 50,000 | 개인 1~2장, 궁합 2·3장 | provisional | 위 18행 | 아는 성향도 가정 처리 | L/master-love-codex-prompt.mjs:438, :512 | chapterPlanVersion 3 | A·2 |
| 카르마 30,000 | chapter-00 | :2065, :2240 | 다음 장 다리 한 문단 | 성향 해석은 사주뿐 | :1135, :2062 | chapterPlanVersion 3 | A·3 |
| 네오 작전실 30,000 | 아니오. 2장(L/neo-operation-room-prompt.js:996) | 사주 :864, 자미 성향 종합 | 주제 장 :1029 | 점성·베다는 성향 사전 없음 | :34, :89, :730 | 핀 없음, 신설 | B·2 |
| 찻집 사주 10,000~15,000 | 예(R/fortune-tea-house.js:4246) | :2018 | 다음 장이 이어받음 | 요약은 질문 먼저 | :4285, :4289 | sajuReportVersion | A·3 |
| 작명 30,000 | 총평이 타고난 기운을 다룸 | 옛 판만(R/naming-prompt.js:737) | 없음 | 새 엔진 판엔 성향 줄 없음(worker/naming-engine/report.ts:112) | 판정 보류 안내 | engineVersion | A·3 |
| 사주 고급 궁합 10,000 | 아니오 | 없음. 계산한 십성도 안 실림 | 없음 | 두 사람 성향 장 없음 | L/saju-compat-premium-prompt.js:32 | 핀 없음, 신설 | C·3 |
| 라이트 궁합 AI 부분 | 아니오. 등급·점수부터 | 양쪽(L/saju-compat-prompts.js:181) | 없음 | 근거를 쓸 자리가 없음 | 단정어 금지 | promptVersion | B·4 |
| 사주 전문가 상담 5,000 | 완료(3판) | L/saju-ai-counsel.js:94 | 있음 | 겉속 긴장 없음 | 없음 | deliveryPlanVersion 3 | 완료 |
| 시빌라 20,000 | 아니오. 3·4장 | 많은 오행 문구뿐(L/sibyl-annual.js:36) | 없음 | 일간·십성 해석 없음 | L/sibyl-report-store.js:33 | deliveryPlanVersion 3 | B·4 |
| 바람끼 5,000 | 아니오(R/relationship-boundary-test.js:140) | 명식 원자료(:173) | 없음 | 해석 안 된 값 | :159 | meta 핀 신설 | B·5 |
| 나침반 5,000 | 아니오. 고민과 좌표 | 클라이언트 계산 묶음 | 없음 | 성향 해석 없음 | 보류 규칙(계약 :302) | deliveryPlanVersion 3 | B·5 |

### 별·숙요 체계

| 상품(원) | 첫 장이 성향인가 | 성향 근거 | 이어 쓰기 | 약점 | 충돌 지시 | 새 판 켜기 | 크기·순위 |
|---|---|---|---|---|---|---|---|
| 자미 AI 30,000 | 예(L/ziwei-ai-delivery-v2.js:19) | L/ziwei-personality-context.js:63 | 같은 곳 | 주성 성향 사전이 화면용만 | R/ziwei-ai.js:1078, :1482 | groupPlanVersion 3 | A·3 |
| 자미 심화 30,000 | 지시끼리 충돌(L/ziwei-deep-report-prompt.mjs:51 질문 먼저, :303 본성 먼저) | 명반 값만 | 없음 | 성향 종합을 안 씀 | :222 | deliveryPlanVersion 3 | A·3 |
| 점성 30,000 | 질문 먼저(R/astrology-ai.js:993) | 값만 | :1037 한 곳 | 별자리 성향 사전 없음 | :948, :952 | 핀 없음, 신설 | B·3 |
| 베다 30,000 | 예. 질문도 같은 문단(R/vedic-ai.js:1051, :1124) | L/vedic-ai-knowledge.js:6 | 없음 | 아트마카라카 빠짐, 거친 낱말 | :152, :1053 | 핀 없음, 신설 | B·3 |
| 나크샤트라 30,000 | 1~2장(L/nakshatra-ai-prompt.js:24, :33) | 두 별의 원형 | :45 | 거의 없음 | 없음 | 핀 없음, 신설 | A·4 |
| 숙요 궁합 30,000 | 예, 두 사람 각각(L/sukuyo-compat-delivery-v2.js:37) | 본명숙 | :38 | 거의 없음 | R/sukuyo-compatibility-ai.js:221 "가능성이 높습니다처럼 확률적 어조" | groupPlanVersion 3 | A·3 |
| 질문 AI 4종 5,000 | 2부가 성향(L/feature-question-delivery.js:24) | L/fortune-question-prompt.js:521 | 같은 파일 :305 | 차트 앞 100개 값만 실려 성향 값이 밀릴 수 있음(추정) | 7·8부 제목 | 구매 때 저장, 핀 불필요 | B·4 |
| 휴먼 디자인 5,000 | 한눈에 보는 나 | 확정표 전체 | 앞 장 요약 | 질문이 모든 장에 실림 | L/human-design-report-prompt.js:77 | deliveryPlanVersion 3 | A·5 |

### 그 밖

- **손금:** 둘째 항목이 "타고난 성향"이다(L/palm-vision.js:700). 크기 A.
- **반려동물 2종:** 리포트는 기질이 첫 장이라 A, 궁합은 두 아이를 한데 풀어 B다(L/pet-report-delivery.js:6, :13). "가능성과 관찰 조건" 지시가 충돌한다(R/pet-saju-ai.js:34).
- **타로 전부, 지오맨시, 토템, 꿈, 요가:** 출생 엔진이 없다. 정본도 타로에 타고난 성격을 만들지 않게 하므로 말투만 다룬다.
- **네오에게 물어봐, 전략서:** LLM 호출이 없다.
- **운명 구조도, 인생 보정:** 기본으로 꺼져 있다(R/destiny-anatomy.js:38, L/engine-rollout.js:49).

## 2.4-2 워크트리가 바꾸는 것

네 상품 모두 장 수와 제목을 유지하고 새 판 번호로만 켜진다. `L/signature-counsel.js`의 `buildSignatureFacts`가 유보 없는 명식 근거를 넣는다.

- **인생의 책·총운:** 모든 조각에 명식 근거가 들어가 위 결함이 사라진다. 1장 앞쪽은 성향만 풀고 질문 답은 1장 끝에 둔다.
- **연애 비책:** 손님과 상대 근거를 따로 싣는다.
- **신년:** 성향 장과 질문 답 장을 나누고 "판정 보류" 달 표현을 없앤다.
- **남는 빈틈:** 일간 해설, 없는 십성, 겉속 긴장, 원국 합충이 근거 블록에 없다.

main이 앞선 커밋에 `worker` 변경은 없어 충돌 가능성은 낮다(추정).

## 추가 질문

### 1. 공용 지점

| 고칠 곳 | 닿는 상품 | 할 일 |
|---|---|---|
| `authorityGuardianResult`와 두 투영 함수 | 초융합, 연이 운명 상담 | 규칙과 함께 성향 줄·십성·오행 복원 |
| `buildSignatureFacts`, `SAJU_COUNSEL_WORDING`(2.4-2) | 모든 사주 상품 | 새 판에서 선택 |
| `L/saju-temperament.js` | 인연의 서, 네오, 찻집, 라이트 궁합, 카르마, 작명 옛 판, 무료 연이 상담 | 확신형 새 버전 추가. 한 명식에서 유보 표현이 13번 나왔다 |
| `L/innate-temperament-prompt.js` | 지금은 질문 AI 4종과 영냥이 | 자미·점성·베다·숙요로 확대 |
| `L/consultation-answer-contract.js:49` | 거의 모든 유료 상담 | "첫 문단은 질문 답"을 성향 먼저와 조정 |
| `L/fortune-reasoning-contract.js:28` | 자미, 점성, 베다, 숙요 궁합, 나침반, 네오, 지오맨시 | "구조"를 성향으로 풀라는 한 줄 |

`analysis-basis-contract`, `engine-fact-snapshot`, `expert-consumer-facts`는 값 전달용이라 성향 해석을 넣기에 맞지 않는다. `representative-consumer-facts`는 연애 비책·신년에만 닿는다. `expert-character-persona-text`는 말투만, `consultation-counsel.mjs`는 모든 LLM 호출에 닿아 위험이 크다.

바이트 고정 테스트:
- `__tests__/worker`: ziwei-ai-v1, ziwei-deep-v1, sukuyo-compat-v1(각 `-prompt-bytes`), fusion-council-v3, fusion-group-plan-v2, sibyl-report-store-v2, new-year-section-plan-v2, love-secret-ai-prompt.gate, life-book-ai.sections
- `__tests__/ui`: consultation-answer-voice, saju-temperament-prompts

### 2. 성향과 어긋나게 전달되는 곳

- 격국이 정해져도 "확정도는 낮습니다"와 실패한 특수격 검사 목록이 초융합 근거에 그대로 실린다.
- 용신은 "후보 ○·○", 기신은 "추가 판정 필요"로 남아 사주 상품 전반에 들어간다.
- 생시 미상 문구는 상품마다 다르다. 점성은 "제한적 해석임을 밝힌다", 연이 운명 상담은 "해명하지 말고 풀어라"다. 뒤쪽이 사용자 지시에 맞다.

### 3. 첫 장 내용만 바꿔도 되는 상품

- **A:** 첫 장이나 둘째 장이 이미 성향이라 근거와 문구만 고치면 된다.
- **B:** 장 수를 그대로 두고 첫 장 지시를 바꾼다. 네오, 점성, 베다, 라이트 궁합, 시빌라, 바람끼, 나침반, 질문 AI가 해당한다.
- **C:** 사주 고급 궁합뿐이다. 첫 묶음이 섹션 2개에 1,900~2,600자라 두 사람의 성향과 관계를 함께 담기 어렵다.
- **거부 대신 교정이 이미 있는 상품:** 흑월 4판, 자미 AI, 초융합, 사주 고급 궁합, 시빌라 2판, 질문 AI, 2.4-2의 네 상품.

### 4. 궁합에서 두 사람 성향을 먼저 푸는가

- **예:** 숙요 궁합, 찻집 사주 궁합, 찻집 숙요 궁합(:4386), 인연의 서 궁합, 연애 비책(상대 정보가 있을 때).
- **일부:** 네오 궁합. 상대 성향 근거는 들어가지만 상대 성향 장이 없다.
- **아니오:** 사주 고급 궁합, 라이트 궁합, 바람끼 두 사람 모드(관계 총평부터), 반려동물 궁합.

## 묶음별 실행 순서 제안

1. **근거 복원(A):** 초융합과 연이 운명 상담. 새 핀으로 새 세션만 바꾸고, 승인 판정을 켠 입력의 테스트를 더한다.
2. **2.4-2 반영:** 이미 커밋된 네 상품을 main에 올린다. 빠진 일간 해설과 겉속 긴장은 이때 더한다.
3. **사주 상품 새 판:** 인연의 서(가정 표시 해제), 네오, 카르마, 찻집, 작명, 고급 궁합, 라이트 궁합 순서다. 모두 `buildSignatureFacts`를 쓴다.
4. **별 체계 새 판:** 자미 심화와 자미 AI, 숙요 궁합(:221 제거), 점성, 베다, 나크샤트라 순서다. 뒤의 셋은 핀부터 만든다.
5. **공용 답변 계약:** 3·4번의 첫 장이 자리 잡은 뒤 성향 먼저와 질문 답의 순서를 한 줄로 정한다.
6. **소액 상품:** 질문 AI, 시빌라, 나침반, 휴먼 디자인, 바람끼, 손금, 반려동물.
7. **타로와 상징 상품:** 성향 장은 만들지 않고 유보 문구만 정리한다.
