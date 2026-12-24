---
status: done
updated: 2026-12-23
scope: 영냥이 질문형 첫 장(ask-first-chapter-v3) 분류·근거·시기·생시 미상
---

# 질문형 상담 LLM 품질 점검 · 2026-12-23

마스터 5단계 결과. 모의 공급자와 정적 계산만 썼고 유료 모델 호출은 0건이다. 그래서 실제 생성 문장의 품질(근거 문단 비율·장별 중복률·동일 입력 3회 결론)은 **측정하지 않았다**. 아래 수치는 분류와 프롬프트 계약의 결정적 검사다.

## 실제 질문 경로 (재현)

`/api/yeongnyangi` → `worker/yeongnyangi/service.ts` (question 종류, decision 없음일 때 ask) → `buildEvidencePacket` (`includeSajuCycles:true`, `includeSajuJudgement` 없음) → `analyzeAsk` (모델 분류 실패 시 `analyzeQuestionIntent` 규칙 분류) → `buildAskFirstChapterPrompt` (`fortune/ask/prompt.ts`) → `providers/chapter.ts` 의 `askFirstChapter`·`askEvidenceContract`·`askPeriodContract`.

- `judgementFocus` (`fortune/ask/judgement-rules.ts`) 는 운영 호출 0건이었다. 단위 테스트와 `scripts/yeongnyangi-question-golden.mjs` 만 쓴다.
- 같은 명식에서 부동산 질문과 재회 질문의 사주 근거 집합은 거의 같다(`tagsForEvidence` 는 십성·오행·세운·월운을 모든 분야에 붙인다). 차이는 분야 분류, purpose 문구, 상대 자료뿐이다. 그래서 **분류가 틀리면 답의 방향 전체가 틀린다**.

## 발견한 결함

| # | 결함 | 재현 | 조치 |
|---|---|---|---|
| 1 | "헤어진 사람과 재회할 수 있을까요?", "헤어진 상대가 돌아올까요?" 가 재회가 아니라 기본값 timing 으로 분류 | `isOtherEventContext` 가 "헤어진 사람/상대" 를 남의 이별로 보고 reunion 점수를 지움 | 재회 표현(재회·다시 만나·다시 연락·돌아올·붙잡)이 같이 있으면 지우지 않음 |
| 2 | "이 아파트 매매해도 될까요?", "청약 넣어볼까요?" 가 timing | 사전 money 행에 부동산만 있고 아파트·매매·청약 없음 | money 보통 열에 아파트·집값·청약·매매·임대차·등기 추가(`saju-document-luck.js` 정규식과 맞춤). "계약" 은 근로계약과 겹쳐 넣지 않음 |
| 3 | "생활 리듬을 어떻게 잡을까요?" 가 timing | 사전에 리듬·루틴 없음 | health 보통 열에 추가. 규칙표 health 의 답 형태가 "생활 리듬과 쉼" 이라 기대값을 self → health 로 정함(실행 뒤 결정, 사후 변경임을 밝힘) |
| 4 | 분야별 답 형태·금지 단정·시기 근거(규칙표)가 최종 프롬프트에 없음 | `prompt.ts` 질문 객체에 category·factIds 만 | v3 질문마다 `answerGuide{shape,avoid,timing}` 를 정적 규칙표에서 붙임. 패킷의 판단 사실은 넣지 않아 중복 없음 |
| 5 | 월운 근거가 없는데 계약 달을 특정하지 말라는 문장 없음 | `askEvidenceContract` 에 일반 문장만 | `ASK_FOCUS_GUIDE`: 그 질문의 timingIds 에 월운이 없으면 계약·이사·연락·고백의 달을 특정하지 않음 |
| 6 | 생시 미상일 때 ask 계약에 안내 없음 | `reliability.birth_time_known=false` 만 전달 | `ASK_FOCUS_GUIDE`: 시주와 시주 자리를 말하지 않고 덜 정확한 부분을 한 번 알림 |

## 고정 평가 세트와 전후

`.tmp/llm-quality-20261223/ask-intent-eval.mjs` 를 썼다(작업 뒤 삭제했고, 질문과 기대값은 아래 표에 남긴다). 10개 분야(재물·부동산·연애·재회·학업·직업·결혼·대인관계·올해 운·생활 리듬)마다 질문 3개, 모두 30개다. 기대값은 실행 전에 정했으며 #3 한 건만 예외다.

| | 정답 / 30 |
|---|---|
| 변경 전 (`2300610157` 의 `question-intent.js`) | 25 |
| 변경 후 | 30 |

바뀐 5건: 아파트 매매, 청약, 헤어진 사람과 재회, 헤어진 상대가 돌아올까, 생활 리듬. 나머지 25건은 전후 동일했다.

`scripts/eval-fusion-council-mock.mjs --part=all` 은 초융합·인생 상담 경로만 지나며 ask 경로와 이번 변경을 거치지 않는다. before/after 는 회귀 확인용으로만 돌렸다.

## 보존한 것

- 저장된 v2 구매(`ask-first-chapter-v2`)의 질문 객체와 계약 문장은 그대로다(테스트: v2 에 `answerGuide` 없음·`영냥이 상담 원칙` 없음).
- `ASK_COUNSEL_PRINCIPLES` 는 네오 브리핑이 공유하므로 고치지 않고 새 상수 `ASK_FOCUS_GUIDE` 로 분리했다.
- 근거 집합(`tagsForEvidence`), 패킷, 검증기, 계산 엔진, 결제·주문·라우팅은 바꾸지 않았다.

## 보류 (후속)

2026-12-24: 아래 앞의 네 항목은 옵트인 판 `ask-first-chapter-v4`에 넣었다(기본 꺼짐, [yeongnyangi-ask](../context/yeongnyangi-ask.md) Phase 7). 실제 모델 측정은 여전히 남아 있다.

- `validate.ts` 의 `datesBeyondPeriod` 는 연도가 붙은 "20xx년 M월" 만 잡는다. 연도 없는 "3월에 계약" 검출은 일반 문장 오탐 위험이 커서 이번에는 프롬프트 지시로만 막았다.
- `ask/monthly.ts` 의 `ASK_MONTHLY_GUIDE` 는 모든 분야에 "수입·지출·목돈 관리" 로 고정돼 있다.
- `packet.ts` 에서 romanceTiming 이 pillars 태그를 받아 재물·부동산 질문에도 실린다.
- 패킷 판단 사실(`includeSajuJudgement`)을 ask 에 켜는 일은 버전 게이트가 필요한 별도 변경이다.
- 실제 모델로 근거 문단 비율, 명식 5개 간 장별 중복률, 동일 입력 3회 결론을 재는 일은 유료 호출 승인이 필요하다. 30문항을 3회 돌리면 90회 호출이다.

## 검증 명령

```powershell
$env:LLM_DRY_RUN='true'; $env:WORKERS_AI_ENABLED='false'
node --require ./scripts/lib/mock-network-guard.cjs --test __tests__/ui/question-intent.test.mjs __tests__/ui/yeongnyangi-ask-validation.test.mjs __tests__/ui/yeongnyangi-consultation.test.mjs
npm run check:fast
```

커밋 SHA 는 인수인계 문서 `docs/handoff/master-llm-quality-2026-12-23.md` 의 단계 절에 적는다.

## 불변 검사 결과 (2026-12-23 실측)

- `__tests__/ui/yeongnyangi-reading-invariance.test.mjs`: 새 질문 요청(:ask) 26행과 성향 고정 :ask 3행만 request 해시가 바뀌었다. id·prepare·validated·manifests는 0행 변화, legacy·personal 행과 저장된 v2 주문은 그대로다. 핀을 갱신하고 이유를 파일 머리 주석에 남겼다(20/20 통과).
- 초융합·생애 모의 평가(`scripts/eval-fusion-council-mock.mjs --part=all`): fusion 결과와 life.rows 4,725행이 변경 전과 같다. life.measure의 입력 토큰은 ±20 정도 흔들리지만 같은 트리를 두 번 돌려도 달라지는 실행 시각 의존 값이라 회귀로 보지 않는다.
