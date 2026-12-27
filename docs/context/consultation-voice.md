---
status: active
updated: 2026-12-23
---

# 상담 결과 목소리 정본 — "마스터 직접 상담"

모든 유료·무료 상담 결과(LLM 생성과 고정 문구)를 이 문서에 맞춘다. 프롬프트·검증기·결과 화면·PDF를 고칠 때 먼저 읽는다.

- 근거: 2026-12-15 사용자 요청 6건과 2026-12-16 말투·분량 지시. 원문은 [인수인계 문서](../handoff/consultation-voice-overhaul-2026-12-15.md) "승인 상태" 절에 있다. 2026-12-17 공감·성향 지시와 지금 진행 중인 적용 단계는 [타고난 성향 → 공감 → 상담](../handoff/innate-temperament-first-2026-12-17.md)에 있다.
- 상품별 현황과 고칠 줄: [0단계 인벤토리](consultation-voice-audit-2026-12-15.md).
- 상품은 라운드마다 옮긴다. 진행 상태의 정본은 채점기 목록 `config/consultation-voice-manifest.json`이다.

## 규칙

1. **직접 상담 말투.** 각 마스터(영냥이·연이·네오·흑월·윤달·무성·서한비 등 기존 화자 정의)가 그 분야 최고 전문가로서 1:1로 말해 주듯 쓴다. 재미있고 현실적이며 공감이 가게 쓴다. 말투와 호칭은 [design-canon](design-canon.md) 2절을 따른다. 프롬프트 화자와 화면 화자가 다른 상품은 하나로 맞춘다.
2. **흐름 — 안전규칙은 공통, 흐름은 마스터별 (2026-12-22 사용자 결정).**
   - 공통(모든 마스터): 최소 안전선(규칙 7), 성향 먼저 공감(규칙 13), 결과 면책 금지(규칙 6), 실천 표(규칙 5). 아래 ①~③도 공통이다.
   - 마스터별: 첫 문장과 각 장 안의 전개 순서. 네오 결론→다음 수, 연이 마음→흐름, 서한비 장부 결산(장부 펼치기→붉은 실→결산), 윤달 달의 때, 무성 판정 한 줄→가벼운 실천 하나. 정본은 `lib/brand/master-personas.mjs`(마스터당 600자 이하)이고, 마스터별 플래그 `MASTER_PERSONA_V1_<MASTER>`(기본 꺼짐)로 켠다. 꺼지면 프롬프트가 바이트 단위로 같다. 영냥이는 이 표에 넣지 않는다.
   - 서한비의 담당은 숙요와 인연 풀이에 더해 사주 매력·연애 계열 컨셉 상담까지다(2026-12-23 사용자 결정, 첫 상품 "홀림 사주" — `docs/plans/concept-consult/03-products/nine-charm.md`).
   - 마스터 결은 장 순서·JSON 키·분량·출력 형식을 바꾸지 않는다. 마지막 재시도는 옛 프롬프트를 쓰고, 마스터 결의 실패로 생성을 막지 않는다.
   - ① 타고난 성향을 먼저 구체적으로 풀이한다. 사주·자미 계열은 일간·월령·격국·오행·십성을, 다른 운세는 그 운세의 핵심 성향을 쓴다. 엔진이 계산한 사실만 인용한다.
   - ② 단점과 개선점을 짚은 뒤 "이렇게 하면 도움이 된다"로 잇는다.
   - ③ 대운이나 시기 흐름이 있는 상품은 그 흐름을 반영한다.
3. **구성.** 장과 주제를 줄인다. 그 상담의 포괄 주제에 맞는 소수의 굵은 장으로 묶고, 장마다 길고 구체적으로 쓴다.
4. **타로.** 뽑은 카드마다 카드 뜻, 정·역방향, 자리의 의미, 질문과의 연결을 따로 풀고, 카드 사이의 흐름을 엮는다. 모범 사례는 찻집 타로의 카드별 5필드와 검증이다(`worker/routes/fortune-tea-house.js`).
5. **실천 방안은 표와 그래프로 보여 준다.** 공용 블록을 쓴다(아래 "공통 장치"). 흑월 히트맵·타임라인, 영냥이 `AnswerTable`·`TimingTimeline` 같은 기존 시각 요소는 유지한다.
6. **결과 본문에 쓰지 않는 것.**
   - 면책·유보 문장. 예: "단정하지 않습니다", "참고 자료일 뿐", "은유적 지표일 뿐", "예측하지 않습니다", "재미로 보는", "가능성일 뿐".
   - 추상 지시문과 내부 용어(후보·보류·평가 상태).
   - 안내는 상담 시작 전 화면 한 곳에서만 한다. 결과에는 "AI 생성" 표기 한 줄만 남긴다.
7. **최소 안전선.** 프롬프트 몇 줄과 결정적 검사로만 지키고, 결과에 해명 문장으로 쓰지 않는다. 대상은 아래 넷이다.
   - 의료·법률·투자 확정 조언
   - 사망·질병 확정 예언
   - 아이 지능·진단 판정
   - 합격·수익 보장

   성향을 분명히 말하는 문장은 단정이 아니다. 단정 차단기(감사 문서 8절)는 위 넷만 막도록 유지한다.
8. **규칙 17.** 거부하지 않고 교정한다. 분량을 늘리면 수용 하한은 목표의 80% 이하로 두고, 출력 토큰은 상한 + 머리말 + thinking 이상으로 잡는다.
9. **호환성.** 저장된 구매 결과는 원본 그대로 재열람한다. 장 구성이 바뀌는 상품은 버전 핀을 올리고 기존 판의 렌더 경로를 유지한다. 진행 중인 세션은 기존 판으로 끝낸다.
10. **확신과 신비로움 (2026-12-16 사용자 지시).** 모든 마스터가 자기 말투 그대로, 이미 읽고 온 사람처럼 확신 있게 말하고 신비로운 분위기를 낸다.
    - 공통: 근거에서 끌어온 그림 한 장면, 바로 뒤의 쉬운 풀이(아래 두 줄).
    - 마스터별: 그 그림을 여는 상징과 첫 문장. 네오 붉은 먹 한 줄, 연이 피어나는 연꽃, 서한비 장부와 붉은 실, 윤달 접부채와 찻잔, 무성 흐린 물을 맑히는 백반(명반). 상징은 상담 전체에서 한 번만 쓴다. 네오는 존댓말(합니다체)이고 맡은 부분의 마지막 한 문장만 츤데레로 맺는다(2026-12-22 사용자 결정 "존댓말+끝 한 줄 츤데레"). 무성은 미성년자라 연애·스킨십·외모·애칭을 쓰지 않는다.
    - 신비로움은 엔진이 계산한 근거(기둥·별·궁·카드·손금)에서 끌어온 그림 한 장면에서 나온다. 모호한 말로 만들지 않는다.
    - 그림 바로 뒤에 그 뜻을 쉬운 말로 잇는다. 독자는 모든 문장을 한 번에 알아들어야 한다.
    - 예: "기미(己未) 일주는 한여름 볕을 오래 품은 밭이야. 그래서 너는 한번 마음에 들인 일을 쉽게 놓지 않아."
11. **핵심을 한 번만 깊게.** 상담사가 마주 앉아 핵심을 짚어 주듯 쓴다. 장과 문단마다 새 근거나 새 장면을 보태고, 같은 해석·조언·위로는 장 안에서도 장 사이에서도 한 번만 둔다.
12. **분량보다 품질.** 지금 분량이면 충분하다. 분량 목표를 더 올리지 않고, 고객에게 보이는 화면·상세·안내에서 글자 수를 약속하지 않는다. 프롬프트와 검증기의 내부 목표·하한은 규칙 8대로 둔다.
13. **알아봐 주기 (2026-12-17 사용자 지시).** 가장 중요한 목표다. 고객이 첫 몇 문장에서 "나를 이해하는구나"라고 느껴야 하고, 그 문장은 모두 실제로 계산된 성향에서 나와야 한다.
    - 첫 장은 여섯 걸음으로 쓴다. 생활 장면 → 남들이 오해하는 점 → 지키려던 속마음 → 장점 → 약점과 도움 되는 행동 → 이번 질문의 답. 소제목으로 나누지 않고 한 흐름으로 잇는다.
    - 성향에서 나오는 버릇과 마음은 현재형으로 분명히 말한다. "만약 ~했다면 힘들었을 수 있어요"처럼 흐리지 않는다. 과거 사건, 가족사, 상대의 속마음은 지어내지 않는다.
    - **바꿔치기 시험.** 다른 사람의 명식이나 카드에 넣어도 맞는 문장은 실패다. "겉은 강하지만 속은 여리다"처럼 누구에게나 맞는 말을 쓰지 않는다.
    - 장점과 약점을 짝으로 짚는다. 약점은 그 성향이 지키려던 것부터 알아준 뒤 말하고, 바로 도움 되는 행동을 잇는다.
    - 뒤 장은 그 주제에 맞는 **다른** 성향 하나에서 시작한다. 같은 공감을 되풀이하지 않는다.
    - 짧은 답은 두세 문장 안에 알아보고 바로 답한다.
    - 타로는 타고난 성격 대신 뽑힌 카드가 보여 주는 "지금 취하고 있는 태도"로 같은 걸음을 밟는다. 룬·주역·이파·지오맨시·이집트·홍차는 판이 말하는 국면이 먼저고 공감은 한두 문장이다.
    - 예시(경금 일간·巳월·신약, "이직해도 될까요?", 연이): "맡은 일이 생기면 힘들다는 말보다 손이 먼저 나가는 분이에요. 그래서 다들 강한 사람으로 보지만, 속에서는 '내가 놓으면 무너진다'는 마음이 먼저 움직여요. 초여름 불 앞에 놓인 쇠로 태어나서, 버티는 힘은 남다른데 식힐 틈은 스스로 챙기지 않거든요. 약속을 끝까지 지키는 것이 가장 큰 장점이고, 지친 뒤에야 도움을 청하는 것이 약점이에요. 그러니 이번 이직은 '버틸 수 있는가'가 아니라 '짐을 나눠 질 수 있는 자리인가'로 고르세요."

## 공통 장치 (1단계, 2026-12-15)

| 장치 | 파일 | 쓰는 법 |
|---|---|---|
| 공통 프롬프트 말투 | `lib/fortune/consultation-counsel.mjs`(`lib/llm-client.ts`가 모든 상담 호출에 붙인다) · `worker/lib/consultation-answer-contract.js` `answer-voice-v5` · `worker/lib/fortune-reasoning-contract.js` · `worker/lib/expert-character-persona-text.js` "분위기" 줄 | 새 상담은 v5를 저장해 쓰고, 진행 중인 상담은 저장된 판(v1~v4)으로 끝난다. 조립된 지시문은 `__tests__/ui/consultation-shared-voice.test.mjs`가 본다. 자체 페르소나를 쓰는 상품은 자기 마스터의 근거에 맞는 그림을 자기 프롬프트에 한 줄로 더한다 |
| 알아봐 주기 말투(규칙 13, 영냥이 새 상담만 켜짐) | `worker/lib/consultation-answer-contract.js` `answer-voice-v6` · `lib/fortune/consultation-counsel.mjs` `RECOGNITION_SETTLEMENTS` | 새 상담의 기본 판은 아직 v5다. 성향 2판을 저장한 영냥이 새 상담만 v6으로 고정한다(2026-12-17). v6은 여섯 걸음을 지시하고, 공통 지시문과 상품 지시문에 있는 "결론부터"·"조건부로" 같은 문장은 LLM 호출 직전에 `settleRecognitionRequest()`가 v6 표식이 있는 요청에서만 바꾼다. 상품 지시문에 질문의 답을 맨 앞에 두라는 문장을 새로 쓰면 이 목록에도 더한다. 사주·자미·점성은 natal, 타로는 tarot, 룬·주역 등은 oracle 걸음을 쓴다(`recognitionReading()`) |
| 한쪽으로 답하기·하지 말아야 할 조언(옵트인, 2026-12-24) | `worker/lib/consultation-answer-contract.js` `answer-voice-v7`(v5 + 6줄) · `answer-voice-v8`(v6 + 같은 6줄) | 기본은 꺼짐이다. `worker/lib/engine-rollout.js` 표에 `CONSULTATION_DIRECT_ANSWER_V1: 'true'` 줄을 넣으면(`CONSULTATION_ANSWER_VOICE_V1`도 켜져 있어야 한다) 그 뒤에 시작한 상담이 v5 대신 v7을, 성향 2판 영냥이 상담이 v6 대신 v8을 저장한다. 더하는 줄은 "좋을 수도 나쁠 수도"·"노력하기에 달렸다"·"사람마다 다르다" 같은 회피 금지와, 그 주제가 나올 때만 따르는 폭력·차단한 상대 연락·몰래 확인(감시)·부동산·자녀에 대해 하지 말아야 할 조언이며, 결과에 면책 문구를 쓰게 하지 않는다. v1~v6 문구와 해시는 그대로다(`__tests__/ui/answer-voice-v7.test.mjs`). v6을 상수로 쓰는 영냥이 밖 성향 상품과 채점기는 아직 v8을 모른다 |
| 알아봐 주기 채점(규칙 13) | `scripts/lib/recognition-score.mjs` · `lib/consultation/universal-traits.mjs` | 표본에 `answerVoice: 'answer-voice-v6'`과 `recognition: { reading, question, facts }`가 있을 때만 여섯 걸음의 차례와 누구에게나 맞는 문장을 본다. v1~v5 표본은 보지 않는다. 개발 중 검사이며 고객 결과를 막지 않는다. 모범 표본은 `canon-recognition.json` |
| 면책 교정 | `lib/consultation/hedge-scrub.mjs` | `createHedgeScrubber(options)` → `.scrub(text)` 또는 `.scrubList(paragraphs)`. 반환값은 `{ text \| items, changed, corrections }`다. 상품 연결은 2단계 라운드에서 한다 |
| 약점 → 도움 판정 | `lib/consultation/weakness-help.mjs` | `weaknessFollowUp(paragraphs)` → `{ weakness, followed }`. 생성 뒤 보강과 채점기가 같은 판정을 쓴다. 참조 구현은 영냥이 `worker/yeongnyangi/fortune/counsel-help.ts`, 연이 운명 상담 `worker/lib/guardian-fortune-help.js`다 |
| 실천 데이터 | `lib/consultation/action-plan.mjs` | `normalizeActionPlan({ actionPlan: [{period, action, why}], strengths: [{label, score, note?}], improvements: [{label, score, help?}] })` |
| 실천 블록(화면) | `components/fortune/ActionPlanBlock.tsx` | `<ActionPlanBlock data={…} tone="garden" \| "night" labels={…} />`. 강점·보완 막대와 시기별 실천표를 그린다. 미리보기: 개발 서버 `/dev/action-plan` |
| 실천 블록(PDF) | `lib/pdf/action-plan.ts` | `drawActionPlan(pdf, font, writer, data, palette)`. 표는 `drawGridTable`(`align: 'left'`)을 쓴다 |
| 대표 상담 마무리 | `worker/lib/signature-counsel.js` | 인생의 책·인생 총운·연애 비책·신년운세 새 판이 함께 쓴다. `buildSignatureFacts()`(네 기둥·격국·힘이 되는 기운, 겉에 드러난 십성의 성향 전부, 간지와 연도로 적은 대운·세운. 성향을 맡은 장은 `innate: true`로 일간의 대표 성향·많거나 숨은 십성 무리·함께 있는 두 마음을 앞에 더한다), `createSignatureFinisher({ register: 'haeyo' \| 'haera', helps, no })`(면책 제거와 약점 뒤 도움 말), `signaturePracticeRows()`(모델 줄 우선, 빠진 줄은 계산값으로 채움), `signatureCounselOn(env)`(새 기록이 새 판으로 시작할지. 끄는 값은 `SIGNATURE_COUNSEL_ENABLED=false`) |
| 문구 판(저장본 없이 다시 그리는 상품) | `lib/consultation/reading-edition.mjs` · `worker/lib/reading-edition.js` · `worker/lib/reading-edition-rules*.js` | 옛 구매자에게는 산 때의 글을, 새 사람에게는 새 글을 준다. `resolveReadingEdition(request, env, featureKey, { auth })`가 판 번호를, `readingInEdition(featureKey, value, edition)`가 그 판의 글을 돌려준다(한 번에 하려면 `withReadingEdition`). 이런 상품의 글이나 계산을 바꿀 때는 렌더러를 고치지 말고 판으로 가른다. 목록은 `EDITIONED_READINGS`, 새 판은 `READING_EDITIONS` 한 줄과 `EDITION_COPY` 한 칸이다 |
| 실천표 라벨 | `lib/consultation/action-plan-labels.ts` | `actionPlanLabels(locale)`와 PDF 표 `actionPlanFigures(data, locale)`. 저장값에 실천표가 없으면 빈 배열이라 예전 기록의 PDF는 그대로다 |
| 대표 상담 리허설 | `scripts/signature-counsel-voice-rehearse.mjs` | 실제 프롬프트·교정·조립 코드로 mock 표본을 만든다. 글이 바뀌면 `--write`로 다시 쓴다 |
| 채점기 | `scripts/verify-consultation-voice.mjs` + `config/consultation-voice-manifest.json` | `npm run verify:consultation-voice`. check:fast(test:node)와 CI Static guards에서 돈다 |
| 흐린 예측 판정 | `lib/consultation/hedged-prediction.mjs` | 일어날 일을 흐리는 "~수 있어요", "가능성이 높아요"를 채점기가 막는다. 할 수 있는 일(능력·선택)을 말하는 "~수 있어요"는 걸지 않는다. 새로 걸러야 할 말은 이 파일의 목록에 더한다. 고칠 수 없는 LLM 표본만 manifest에 `hedgedPredictionAllowance`(허용 개수)를 적는다 |
| 정본 예시 | `lib/consultation/samples/canon-*.json` | 사주(영냥이)와 타로(연이) 모범 표본. 채점기 기준 표본이자 실천 블록 미리보기 데이터다 |

**승인 판정 표기**

사주 상품은 `worker/lib/saju-authority-consumer.js`의 승인 판정을 함께 쓴다. 기본 표기는 "후보 목·수", "판정 보류" 같은 작업 용어를 담는다. 상담 표기 `SAJU_COUNSEL_WORDING`(`counsel-v1`)은 계산은 같고 말만 다르다. "후보 목·수"는 "목·수"가 되고, 정하지 못한 값은 빈 값이 되어 말하지 않는다.

표기는 기본값이 아니라 상품이 고른다. 저장된 판을 다시 그리는 상품이 있어 기본 표기는 한 글자도 바꾸지 않는다. 카르마·네오 작전실(2.4-3)은 아래 순서로 켠다.

1. 새 판 번호를 정하고 새 기록을 만들 때만 저장한다. 조건은 `!existing && sajuAuthorityOn(env) && signatureCounselOn(env)`다.
2. 이후의 모든 호출은 플래그가 아니라 저장된 판 번호로 표기를 고른다: `const wording = isCounselPlan(stored) ? SAJU_COUNSEL_WORDING : ''`.
3. 그 표기를 세 곳에 넘긴다.
   - 라벨: `approvedSajuLabels(pillars, { wording })`
   - 프롬프트 규칙: `sajuAuthorityPromptRules(wording)`
   - 본문 정리: `withoutSingleYongshinText(value, wording)`
4. 빈 라벨은 줄째 뺀다. "미산출"이나 빈 칸을 그리지 않는다. 남은 작업 용어는 `pruneCounselData(value)`로 걷는다.
5. 저장된 사실을 다시 계산하는 경로(`readRepresentativeFacts`의 `recompute`)에도 같은 표기를 넘긴다.

참조 구현은 `worker/lib/new-year-counsel.js`(`sectionPlanVersion` 3), `worker/lib/love-secret-counsel.js`(`groupPlanVersion` 3)와 그 위에 사주+자미두수 근거를 얹은 4판(`LOVE_SECRET_DUAL_PLAN_VERSION`, 새 주문만 적용, `LOVE_SECRET_DUAL_PLAN_ENABLED=false` 로 끄면 3판으로 돌아가며 코드 되돌리기 대신 이 값으로 끈다. 출생 시간을 모르면 명반 없이 명식만 쓴다), `worker/routes/life-book-ai.js`(`planVersion` 4)다. 기본 표기가 그대로인지는 `__tests__/ui/signature-counsel-voice.test.mjs`가 본다.

**면책 교정 규칙**
- 면책 문장을 지우기만 하고 다른 문장은 고치지 않는다.
- 문단이 성립할 때만 지운다. 남는 글자가 `minParagraphChars`(기본 20) 이상이어야 한다.
- 그 문장에만 있던 사실(간지·십성·연도·나이, `facts`로 넘긴 카드·별 이름)이 사라지면 지우지 않는다.
- 면책뿐인 문단은 다른 문단이 성립하고 그 문단의 사실이 다른 곳에도 있을 때만 통째로 지운다.
- 남긴 문장은 `corrections`에 `hedge-kept`와 이유(`paragraph`·`fact`)로 남는다.
- 안전선 주제(`medical`·`legal`·`investment`·`gambling`·`death`·`child`·`exam`)의 면책 문장은 상품마다 `safety: { medical: 'keep' | 'once' | 'drop' }`로 정한다. 기본은 `keep`이다.
- 결정 D3(2026-12-15, 추천 기본값 채택): 로또·의료(`gambling`·`medical`) 안전 문장은 결과 전체에서 1회만 남긴다. 장 단위로 교정하는 상품은 앞 장에 이미 나온 주제를 `drop`, 아직 없으면 `once`로 준다. 참조 구현은 영냥이 `worker/yeongnyangi/fortune/voice-scrub.ts`다.

**채점기 목록**
- 카탈로그 176개 상품을 모두 분류한다.
  - `enforced`: 등록한 mock 출력(`type: fixture`, 표본 형식 `consultation-voice-sample-v1`)이나 고정 문구 소스(`type: source`)를 채점한다.
  - `pending`: 라운드(`round`)를 적고 목록에만 올린다.
  - `excluded`: 사유(`reason`)를 적는다.
- 카탈로그에 있는데 목록에 없는 상품, 목록에만 있는 상품, 모르는 필드·상태, 채점한 표본 0개는 모두 실패다.
- 라운드를 마친 상품은 `pending`을 `enforced`로 바꾸고 다음을 적는다.
  - `narrator`
  - `samples`
  - 필요하면 `temperamentFirst:false`(타로 등), `leadRoles`(흑월 판결 장처럼 성향 장 앞에 와도 되는 장), `tarot:true`, `safetyAllowance`
  - `helpAfterWeakness`: 새 라운드는 켠다. `true`는 장마다 짚은 약점 뒤에 "이렇게 하면 도움이 돼"와 실제 행동이 와야 한다. `"answer"`는 절들이 한 답으로 이어지는 상담이라 뒤 절의 처방이 앞 절의 약점을 풀어도 된다. 꺼 두면 채점하지 않는다
- 상품 출력은 표본 형식으로 바꿔 건다. 장(`role`·`title`·`paragraphs`), `narrator`, 타로 카드(`name`·`orientation`·`position`·`reading`)와 `flow`, 실천 블록 데이터(`practice`)를 담는다.
