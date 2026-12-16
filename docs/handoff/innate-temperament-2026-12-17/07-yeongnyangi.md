---
status: done
updated: 2026-12-17
next: "없음 — 조사 기록이다. 할 일은 ../innate-temperament-first-2026-12-17.md 를 본다"
---

# 조사 보고 — 영냥이 성향 상담 구조 (2026-12-17)

> 읽기 전용 조사 결과의 원문이다. 기준은 `origin/main` `a22fe7ea8d`(2026-12-16). 줄 번호는 그 시점 기준이며, 고치기 전에 다시 확인한다.
> 결정과 단계의 정본은 [인수인계 문서](../innate-temperament-first-2026-12-17.md)다. 보고서의 제안과 다르면 그 문서를 따른다.

## 결론

성향 사실은 모든 장과 무료 화면까지 전달됩니다. 하지만 내용이 얕고, 그 성향으로 질문에 답하는 일은 모델 재량입니다.

1. **질문 답은 정리된 성향 사실(`natalProfile`)을 근거로 인용할 수 없습니다.** 답이 고를 수 있는 근거 목록에 없습니다.
2. **자미는 별 이름만, 서양은 별자리 이름과 원소 균형만 담깁니다.** 빠진 근거는 대부분 엔진이 이미 계산한 값입니다.
3. **무료 화면에 그대로 나가는 고정 문장에 영어 이름, 조사 오류, 면책 문장이 있습니다.**

유료 장은 대개 기둥·상승점·라그나 같은 원자료도 받아 모델이 메울 수 있습니다. 예외는 자미의 일·돈·관계 장으로, 명궁의 별과 강약을 받지 못합니다(`fortune/life-consultation.ts:78`).

- **경로 기준:** 저장소 루트(커밋 `a22fe7ea8d`)입니다. `fortune/`, `providers/`, `prompts/`, `service.ts`, `question-followup.ts`는 `worker/yeongnyangi/` 아래입니다.
- **확인 범위:** 추정·미확인·제안 표시가 없으면 코드나 메모리 계산으로 확인했습니다. 파일 변경, 테스트, LLM 호출은 없었습니다.

## 1. 주문 한 건의 경로

- **생성:** 체계별 계산 직후 `fortune/shared/domain.ts:27`이 붙입니다. 플래그는 운영에서 켜져 있고(`worker/lib/engine-rollout.js:9`), 주문 준비 때 봉인됩니다(`service.ts:407`).
- **전달:** `fortune/chapter-facts.ts:219-220`이 모든 장에 붙이고, 사용 규칙은 `providers/chapter.ts:741`이 붙입니다. 후속 질문은 사실만 받고 규칙은 받지 않습니다(`question-followup.ts:106`).
- **사주 고등어 "이직해도 될까":** 7장 인생 상담 목차입니다(`service.ts:335-345`). 첫 장이 기질과 짧은 답을, 둘째 장이 상세 판단을 맡습니다(`fortune/life-consultation.ts:17-18,139`). 사주는 일간·월령 판단 자료도 받습니다(`chapter-facts.ts:224-228`).
- **자미 연어·서양 광어:** 질문이 있으면 같은 목차, 없으면 v7 리포트 목차입니다(`service.ts:314-326`).
- **첫 장:** 성향 총론 지시(`fortune/ask/question-editorial.ts:67-70`)가 있고, 엔진 사실이 빠지면 한 줄을 보강합니다(`fortune/reading-supplement.ts:126-148`).
- **뒤 장:** "기질 설명으로 시작하지 않는다"를 받습니다(`providers/chapter.ts:735`). 넘어오는 확정 결론은 질문 답뿐입니다(`:408-412`). 성향을 한 줄로 이으라는 지시(`worker/lib/innate-temperament-prompt.js:54`)는 첫 장에만 갑니다.
- **v7:** 성향 사실이 어느 장의 소유·참조 목록에도 없습니다. 그런데 규칙은 "owns의 사실만 이 장에서 새로 해설한다"입니다(`fortune/reading-v7-prompt.ts:33`).

## 2. 체계별 근거의 질

줄 번호는 `fortune/shared/natal-profile.ts` 기준입니다.

| 체계 | 담기는 것 | 엔진에 있는데 빠진 것 |
|---|---|---|
| 사주 `:41-53` | 네 기둥, 격국, 도움 기운 후보, 상위 십성 3개 | 일간×월령, 강약·통근, 조후, 일지, 합충, 신살(`fortune/saju/judgement.ts:117-178`이 이미 조립) |
| 자미 `:74-75` | 명궁·신궁 주성 이름 | 묘왕, 삼방·대궁, 생년 사화, 오행국 |
| 숙요 `:54-59` | 숙 이름, 키워드, 강점, 그림자 | 원형 이름, 방위, 칠요(`worker/lib/sukuyo-premium.js:9`부터) |
| 베다 `:60-73` | 라그나·달, 나크샤트라·파다 표기, 달·수성·금성 하우스 | 라그나 로드, 태양, 1하우스 행성, 품위, 요가 |
| 서양 `:76-81` | 태양·달·수성·금성 별자리, 원소 균형 | 상승, 차트 룰러, 하우스, 하드각, 섹트, MC(`fortune/astrology/index.ts:28`) |
| 타로 `:37-40` | 자리별 카드·정역·해석 | 나 자리 카드를 따로 짚지 않음 |

숙의 전통 분류(안중·화선 등)와 베다 아트마카라카는 엔진에도 없습니다.

고객에게 보이는 오류는 다음과 같습니다.

- **베다:** 엔진의 `moon`에 한국어 이름과 나크샤트라 주인이 없습니다(`worker/lib/vedic-ai-chart.js:707-713`). 그래서 "Taurus", "Rohini의 전통 해석에서"가 나오고 주인 문단(`:70-71`)은 실행되지 않습니다. 나크샤트라 27개 중 8개는 조사도 틀립니다.
- **서양:** "Sun 쌍둥이자리"처럼 행성 이름이 영어입니다(`:78,80`).
- **숙요:** 27숙 중 23숙에 조사 오류가 있습니다. "저이야"처럼 '숙'도 빠집니다(`:56-59`).
- **자미:** "천부으로"처럼 조사가 고정돼 있습니다(`:75`).
- **사주:** 태어난 시각이 없거나 판정이 보류되면 "확정하기 어려워… 보류할게"와 직업·재물 유보 문장이 본문에 들어갑니다(`lib/saju/gyeokguk-authority-copy.mjs:11,16,17`).
- **테스트:** 고정 자료에 실제 엔진에는 없는 필드를 넣어 이를 가립니다(`__tests__/ui/yeongnyangi-natal-profile.test.mjs:8`).

## 3. 남아 있는 충돌 지시

기준 규칙은 "타고난 성향은 근거를 들어 분명하게 말한다"입니다(`worker/lib/consultation-answer-contract.js:149-150`, `prompts/system/fortune-master.ts:5`).

- **성향 프로필:** `natal-profile.ts:10`("확정적 성격 진단이 아니며"), `:36,58,68,71,72,75,83`. 이 중 `:36,75,83`은 서비스의 면책 분류기도 면책으로 판정합니다. 무료 화면에는 교정기가 걸리지 않습니다.
- **첫 장:** `innate-temperament-prompt.js:51`("짧은 확인 질문을 붙인다. 맞다고 몰아가거나…"), `prompts/domain/reader-counsel.ts:67`.
- **모든 장(질문 주문 기준):**
  - `prompts/domain/recognition.ts:37-39`("조건부로 제시", "해석 후보이며 계산 결론이 아니다")
  - `reader-counsel.ts:63`, `consultation-quality.ts:7,11`(11은 사주)
  - `fortune/concise-reading-prompt.ts:35,39`, `consultation-answer-contract.js:52`
  - `fortune/life-consultation.ts:144`, `fortune/saju/judgement.ts:10`, `providers/chapter.ts:746,799,807`
- **질문 답:** `question-editorial.ts:40-41`(궁합·결혼, "조건부 답부터"), `providers/chapter.ts:762,769-770`, `fortune/ask/prompt.ts:83`, `fortune/fusion-book.ts:13`, `life-consultation.ts:96`(질문 있는 리포트).
- **낡은 규칙:** `prompts/domain/rules.ts:5`는 종격에 사용자 확인을 요구하지만, `consultation-quality.ts:11`은 엔진 판단을 그대로 쓰라고 합니다.
- **코드가 넣는 면책:** `fortune/consultation.ts:476`, `providers/chapter.ts:207`. 면책 교정(`:301`) 뒤인 `:305`에서 들어갑니다.

`consultation-quality.ts:7,11`은 근거를 여럿 쓰라는 뜻이므로, 지우지 말고 "두세 근거를 묶어 분명히 말한다"로 바꾸는 편이 맞습니다.

## 4. 성향에서 상담으로의 연결

구조적으로 보장되지 않습니다.

- 답의 기본 칸은 answer·reason·timing·action이고 성향 칸이 없습니다(`providers/chapter.ts:867`).
- 근거 목록(`fortune/ask/packet.ts:12-22`)에 `natalProfile`이 없고, 검증은 목록 밖 ID를 거부합니다(`fortune/ask/validate.ts:55`). 기둥·별 같은 원자료는 인용할 수 있습니다.
- 답 장의 과제(`life-consultation.ts:18`)와 등급별 답 지시(`fortune/question-tier.ts:13-23`)에 성향이 없습니다. 마지막 장은 "새로운 해석을 만들지 말고"입니다(`:53`).
- 옛 목차의 "성향과 현재 고민의 연결" 소절(`fortune/ask/question-policy.ts:137`)은 새 주문에서 빠졌습니다.
- 남은 연결은 지시문뿐입니다: `fortune/reading-depth.ts:95`의 문단 순서, 이직 질문의 "강점과 소진 조건"(`question-editorial.ts:50`).
- 코드가 보강하는 것은 약점 뒤의 도움 문장입니다. 구체적인 문장은 사주 십성에만 있습니다(`fortune/counsel-help.ts:23,33`).
- 2.1f 실호출에서 영냥이 8묶음 모두 "이렇게 하면 도움이 돼" 흐름이 0회이거나 사실상 없었습니다(`docs/handoff/consultation-voice-overhaul-2026-12-15.md:329-337`). 2.1g는 mock으로만 검증돼 지금의 출력 품질은 미확인입니다.

## 5. 무료 운세

- 사주·베다·숙요·자미·서양은 날짜 운세가 아니라 `natalProfile`을 그대로 보여 줍니다(`fortune/free/readings.ts:74-79`). 유료와 같은 성향을 말하지만 2절의 결함도 그대로 보입니다.
- `basic`은 오늘 일진만 봅니다(`:81-91`). 종합은 자미·서양·베다의 첫 문단만 붙여(`:106`), 자미는 "확정하지는 않아" 문단이 대표로 뽑힙니다.

## 6. 융합

성향의 교차 일치를 계산하는 코드는 없습니다.

- `fortune/analysis.ts:10-95`에서 '나' 주제 신호는 사주에서만 나옵니다. 그 값은 새 장 프롬프트에 전달되지도 않습니다(`providers/chapter.ts:828`).
- `fortune/life-accuracy.ts`는 시기 일치만 계산하고, 플래그가 배포 설정에 없어 꺼져 있습니다.
- **얹을 곳(제안):** 2판 프로필에 체계 공통 성향 축을 넣고, `life-accuracy.ts:28`의 목록에 `temperamentConcordance`를 더해 비교·통합 장에 줍니다. 숙요와 베다는 같은 달 위치라 한 근거로 셉니다.

## 7. 고정 장치와 2판

- 불변 해시 테스트는 성향 플래그 없이 돌아(`__tests__/ui/yeongnyangi-reading-invariance.test.mjs:115`) 프로필 변경을 감지하지 못합니다. 새 장 표식과 공통 프롬프트 변경은 감지합니다.
- BASELINE(`__tests__/ui/yeongnyangi-life-accuracy.test.mjs:48`)은 인생 상담·첫 장 문구를 고치면 바뀝니다.
- 표본은 손으로 쓴 글을 교정기에 통과시킨 것이라(`scripts/yeongnyangi-voice-rehearse.mjs:1-6`) 2판 품질의 증거가 못 됩니다.

안전하게 켜는 방법(제안):

1. `engine-rollout.js`에 `YEONGNYANGI_NATAL_PROFILE_V2` 한 줄을 더합니다. 되돌릴 때는 그 줄을 뺍니다.
2. 새 주문 준비 때만 2판을 만들어 `version:'natal-reading-v2'`로 봉인합니다. 저장된 1판은 다시 계산하지 않습니다. 값이 달라지면 `ENGINE_FACT_CONTEXT_MISMATCH`가 납니다.
3. 규칙 문장을 저장된 `version`으로 고릅니다. 지금은 이름만 보고 붙여(`providers/chapter.ts:741`) 규칙을 고치면 진행 중 주문도 바뀝니다.
4. `service.ts:402-406` 옆에 `temperamentVersion` 표식을 찍고, 새 지시·선택 필드·보강·v7 소유권은 표식이 있는 장에만 적용합니다. 값이 빠지면 보강하고 거부하지 않습니다.
5. 지문 필드(`service.ts:264`)는 켜졌을 때만 넣고, 무료는 `anchovy-natal-v2`로 올립니다.

## 먼저 결정할 것: 숙요 기준점

`worker/lib/sukuyo-coordinate.js:9`의 보정값은 16인데, 표준 별자리 대응이면 14입니다. 1960~2005년 2,680일을 근사 세차로 대조하니 음력표 숙과 맞는 날이 16은 35%, 14는 2%였습니다. 16은 음력표에 맞춘 값으로 보이지만(추정) 65%는 다릅니다.

본명숙이 틀리면 숙요 성향 전체가 틀립니다. 보호 엔진이라 사용자 결정이 필요하며, 이미 미해결로 기록돼 있습니다(`docs/handoff/2026-10-10-basic-fortune-llm-samples.md:51`).

## 효과가 큰 순서로 고칠 것 10개

1. **답·행동 장에 성향 연결 넣기.** "이 성향이라 이 질문에서 이렇게 움직인다, 그래서 이 행동이 도움이 된다"를 선택 필드로 받고, 빠지면 계산된 성향으로 보강합니다. `packet.ts`에도 성향 사실을 넣습니다.
2. **자미 프로필 재작성.** 주성의 뜻, 묘왕, 신궁, 삼방·대궁, 사화, 오행국을 넣습니다. 재료는 `fortune/ziwei/reading-facts.ts:70-121`과 `worker/lib/ziwei-personality-context.js`에 있습니다.
3. **서양 프로필 재작성.** 상승, 차트 룰러, 달, 하드각, 섹트를 넣습니다.
4. **보이는 오류 수정.** 2절의 영어 이름, 실행되지 않는 문단, 조사입니다. 작은 수정이라 먼저 해도 됩니다.
5. **사주 2판.** 일간×월령, 조후, 강약, 일지, 합충을 넣고 보류 문장을 뺍니다. 일간 해설은 `worker/lib/trait-profile/saju-kb.js`를 재사용할 수 있습니다.
6. **확정 성향을 모든 장에 넘기기.** v7 첫 장에 소유권도 줍니다. 앞 장과 비슷한 문장은 지워지므로(`fortune/counsel-finish.ts:99-107`) 완성 문장이 아니라 핵심 사실로 넘깁니다.
7. **충돌 지시 정리.** 3절 목록과 코드가 넣는 면책 두 문장입니다.
8. **융합 성향 일치 계산.**
9. **나머지 보강.** 베다 라그나 로드·태양, 숙요 원형·칠요, 타로 나 자리, 연이·네오에 사주 판단 자료(`chapter-facts.ts:225` 때문에 지금은 받지 못함)입니다.
10. **검증 보강.** 실제 엔진 모양의 고정 자료, 성향 플래그를 켠 해시 행, 답과 성향의 연결 채점을 더합니다. 모델이 지어내는 실천표 점수(`fortune/practice-plan.ts:58`)에도 계산 근거가 필요합니다.
