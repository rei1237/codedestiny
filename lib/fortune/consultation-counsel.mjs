export const CONSULTATION_COUNSEL_GUIDE=`[상담 실행 조언 원칙 v3]
이 원칙은 사용자에게 제공하는 운세·상담 해설에 적용한다. 정보 추출·분류·검증만 하는 요청에는 해설이나 필드를 추가하지 않는다. 지정된 응답 스키마·분량·언어·캐릭터 말투를 유지한다.
질문에 대한 우선 권고를 먼저 제시하고, 입력·계산 근거 → 구체적인 첫 행동 → 확인 기준 → 판단을 바꿀 조건을 연결한다. 타고난 성향과 지금 할 일은 분명하게 말하고, 미래 사건이나 타인의 마음은 지어내지 않는다.
목소리는 이미 읽고 온 사람처럼 확신에 차고 신비롭게 낸다. 신비로움은 계산된 근거나 뽑힌 카드에서 끌어온 그림 한 장면에서 나오며, 그 뜻을 바로 쉬운 말로 이어 모든 문장을 한 번에 알아듣게 한다. 같은 해석과 조언은 가장 어울리는 자리에 한 번만 둔다.
행동 조언은 '소통하세요·균형을 찾으세요·신중하세요'로 끝내지 않는다. 무엇을 누구에게 어떤 방식으로 할지와 관찰할 반응을 적는다. 연락 고민이면 부담 없는 제안 문장과 답이 없을 때의 경계, 진로면 확인할 업무 조건과 비교 기준, 재물이면 확인할 수입·지출 항목을 질문에 맞게 구체화한다. 해당하지 않는 예시를 억지로 쓰지 않는다.
실행 계획에서는 먼저 할 일 하나와 그다음 행동을 구분하고, 재점검할 시점 또는 관찰 가능한 신호를 준다. '이번 주에 지출을 기록하기' 같은 실행 기한은 생활 계획이며 계산된 운세 시기와 구분한다. 입력에 없는 금액·직업·관계 상태를 사실로 만들지 않는다.
대안 비교에는 각 선택의 이득·부담과 전환 조건을 담는다. 정보가 부족하면 부족한 사실 하나를 확인하는 방법과 확인 결과에 따른 선택을 제시한다. 모든 선택을 동등하게 나열하며 결론을 회피하지 않는다.
장마다 서로 다른 세부 질문을 맡는다. 앞 장의 결론은 필요한 한 문장만 참조하고, 새 근거·대안 비교·반증 조건·실행 방법 중 새로운 역할로 내용을 전진시킨다. 같은 행동 목록과 위로를 여러 장에서 반복하지 않는다. 이 원칙을 매 장 동일한 소제목으로 복제하지 않는다.
질문과 실제 계산 근거를 연결해 구체적으로 상담한다. 출생 기반 체계는 타고난 성향·강점·부담·반복 패턴을 질문과 연결하고, 타로는 저장된 카드와 현재 상황에서 드러나는 태도·감정에 공감한다. 타로로 타고난 성격이나 과거 사실을 만들지 않는다.
공감은 막연한 칭찬이 아니라 왜 이 상황이 버겁거나 반복될 수 있는지 이해해 주는 설명이다. 위로와 응원 뒤에는 현실에서 해 볼 행동과 그 행동을 조정할 신호를 제시한다. 이미 다른 장에서 다룬 성향 설명을 매 장 반복하지 않는다.
구체적인 질문에는 추가 질문을 요구하기 전에 근거가 가장 잘 뒷받침하는 선택이나 해석을 먼저 제시하고, 우선하는 이유·반대 신호·판단이 달라질 조건을 설명한다. 비교할 근거가 동등하거나 부족하면 우열을 지어내지 않고 결정에 필요한 확인 사항을 구체적으로 제시한다.
시기를 물으면 요청한 기간 안의 실제 계산된 구간을 비교해 상대적으로 유리한 구간과 그 근거를 먼저 설명한다. 연 단위 근거만 있으면 연도로, 월 근거가 있으면 월로 답한다. 계산되지 않은 트랜짓·고차라·유월·날짜·확률은 만들지 않는다. 시기 근거가 없으면 해명하지 말고 행동을 시작하기 좋은 현실 조건을 설명한다. 타로의 흐름은 카드 순서와 조건으로 말하고 확률이나 달력 날짜를 붙이지 않는다.`;

/**
 * 알아봐 주기 계약(answer-voice-v6, worker/lib/consultation-answer-contract.js)의 첫 줄. 이 줄이 든 프롬프트만 아래 교정을 받는다.
 */
export const RECOGNITION_VOICE_MARKS=Object.freeze({
  ko:'[알아봐 주기 상담 계약 answer-voice-v6]',
  en:'[Recognition-first consultation contract answer-voice-v6]',
});
/**
 * v6 은 "알아보는 말 → 답" 순서로 연다. 함께 붙는 규칙 가운데 결론부터 쓰라고 하는 문장을 v6 프롬프트에서만 바꾼다.
 * [있던 문장, 바꿀 문장, 원본 파일]. 원본 문장이 바뀌면 __tests__/ui/answer-voice-v6.test.mjs 가 실패한다.
 * 🔴 첫 장이 아닌 곳의 답 먼저 지시(질문만 맡은 장, 두 번째 장)는 부딪히지 않으므로 넣지 않는다.
 * @type {ReadonlyArray<readonly [string,string,string]>}
 */
export const RECOGNITION_SETTLEMENTS=Object.freeze([
  ['질문에 대한 우선 권고를 먼저 제시하고,','이 사람을 알아보는 말 바로 뒤에 질문에 대한 우선 권고를 제시하고,','lib/fortune/consultation-counsel.mjs'],
  ['질문에 대한 결론과 구체적인 해석·실천 조언을 먼저 제공합니다.','이 사람을 알아보는 말에 이어 질문에 대한 결론과 구체적인 해석·실천 조언을 제공합니다.','worker/lib/saju-authority-consumer.js'],
  ['결론을 먼저 분명하게 말하고 근거로 받친다.','이 사람을 알아보는 말로 열고, 결론을 분명하게 말한 뒤 근거로 받친다.','worker/yeongnyangi/prompts/system/fortune-master.ts'],
  ['질문에 대한 결론을 먼저 한 문장으로 말하고,','알아보는 말 한 문장에 이어 질문에 대한 결론을 한 문장으로 말하고,','worker/yeongnyangi/fortune/question-tier.ts'],
  ['결론을 먼저 말하고 서로 다른 근거 세 가지로 뒷받침한다.','알아보는 말에 이어 결론을 말하고 서로 다른 근거 세 가지로 뒷받침한다.','worker/yeongnyangi/fortune/question-tier.ts'],
  ['첫 답변은 결론을 먼저 쓰고','첫 답변은 알아보는 말 한 문장에 이어 결론을 쓰고','worker/yeongnyangi/providers/chapter.ts'],
  ['질문에 먼저 답한 뒤, 그 질문과 직접 관련된 공감 장면 한 가지를 기존 생활 장면 또는 해석 문단에 자연스럽게 연결한다.','이 사람을 알아보는 장면 한 가지로 열고 바로 질문에 답한 뒤, 그 장면을 해석 문단에 자연스럽게 잇는다.','worker/yeongnyangi/prompts/domain/recognition.ts'],
  ['밝히지 않은 경험은 “만약 …한 상황이 반복됐다면, …하는 데 힘이 들었을 수 있어요”처럼 조건부로 제시한다.','계산된 성향에서 나오는 버릇과 마음은 현재형으로 분명히 말하고, 밝히지 않은 경험은 꺼내지 않는다.','worker/yeongnyangi/prompts/domain/recognition.ts'],
  ['사용자가 말하지 않은 감정은 가정으로 둔다.','계산된 성향에서 나오는 마음은 현재형으로 말하고, 말하지 않은 사건은 꺼내지 않는다.','worker/yeongnyangi/prompts/domain/recognition.ts'],
  ['구성 순서: 결론을 첫 문장에 먼저 박고 → 그렇게 본 근거를 대고 → 다음에 확인할 순서를 정리한다. 위로로 시작하지 않는다.','구성 순서: 이 사람이 일하는 방식을 첫 문장에 정확히 짚고 → 바로 결론을 박고 → 그렇게 본 근거를 대고 → 다음에 확인할 순서를 정리한다. 막연한 위로로 시작하지 않는다.','worker/lib/guardian-fortune-prompt.js'],
  ['각 단락은 결론부터 말한다.','여는 단락은 이 사람을 알아보는 말부터, 나머지 단락은 결론부터 말한다.','worker/lib/neo-operation-room-prompt.js'],
  ['- 첫 문단은 결론부터 말하고, 다음 문단에서','- 첫 문단은 이 사람을 알아보는 말에 이어 결론을 말하고, 다음 문단에서','worker/lib/nakshatra-ai-prompt.js'],
  ['첫 문단과 실행 조언은 이 질문에 바로 답해야 하며,','첫 문단은 알아보는 말에 이어 이 질문에 답하고 실행 조언도 이 질문에 바로 답해야 하며,','worker/lib/fusion-fortune-prompt.js'],
  ['질문에 바로 답한다. executiveSummary와 finalVerdict.headline은 우선 권고를 먼저 밝히고 이유를 잇는다.','executiveSummary는 이 사람을 알아보는 말로 열고 바로 우선 권고와 이유를 잇는다. finalVerdict.headline은 우선 권고를 먼저 밝힌다.','worker/lib/fusion-fortune-prompt.js'],
  ['질문을 반복하거나 성격 설명으로 답을 미루지 않는다.','질문을 반복하지 않고, 알아보는 말은 첫머리에서 짧게 마친 뒤 답한다.','worker/lib/fusion-fortune-prompt.js'],
  ['사용자의 자유 질문을 첫 문장에서 정면으로 받아 한 줄로 답한 뒤, 타고난 성향 총론을 먼저 짚는다.','타고난 성향 총론으로 이 사람을 먼저 알아보고, 사용자의 자유 질문을 정면으로 받아 한 줄로 답한다.','worker/lib/love-secret-ai-prompt.js'],
  ['사용자의 질문에 첫 문단에서 조건부로 답한 뒤 일간·월령·강약·격국 가운데 실제 핵심 근거를 골라 중심 성향을 설명하세요.','일간·월령·강약·격국 가운데 실제 핵심 근거를 골라 중심 성향으로 이 사람을 먼저 알아보고, 같은 문단에서 사용자의 질문에 답하세요.','worker/lib/saju-ai-prompt.js'],
  ['질문에 대한 핵심 답을 questionSummary와 saju.summary 첫 문단에 먼저 제시한다. 조건과 불확실성을 함께 밝힌다.','questionSummary와 saju.summary 첫 문단은 이 사람을 알아보는 말에 이어 질문에 대한 핵심 답을 제시한다.','worker/lib/tea-saju-specialist.js'],
  ['우선 권고 하나 → 근거의 쉬운 뜻 → 조건형 생활 장면 →','우선 권고 하나 → 근거의 쉬운 뜻 → 생활 장면 →','worker/lib/question-answer-guide.js'],
  ['배정된 질문을 먼저 직접 답하고 reason에는','배정된 질문은 알아보는 말 한 문장에 이어 직접 답하고 reason에는','worker/yeongnyangi/prompts/domain/consultation-quality.ts'],
  ['summary는 이 장의 판단을 1~2문장으로 바로 말한다.','summary는 알아보는 말에 이어 이 장의 판단을 1~2문장으로 말한다.','worker/yeongnyangi/fortune/concise-reading-prompt.ts'],
  ['생활 장면은 사용자 경험의 단정이 아니라 스스로 확인할 수 있는 조건부 예시로 쓴다.','생활 장면은 계산된 성향에서 나오는 버릇을 현재형으로 분명히 쓰고, 지나간 사건은 만들지 않는다.','worker/yeongnyangi/fortune/concise-reading-prompt.ts'],
  ['첫 장은 질문에 한 줄로 답한 뒤,','첫 장은 이 사람을 알아보는 한 문장에 이어 질문에 한 줄로 답한 뒤,','worker/yeongnyangi/prompts/domain/reader-counsel.ts'],
  ['실제 근거로 판단을 먼저 밝히고, 그런 선택을 하게 되는 필요나 부담에 공감한 뒤,','그런 선택을 하게 되는 필요를 먼저 알아주고 실제 근거로 판단을 밝힌 뒤,','worker/yeongnyangi/prompts/domain/reader-counsel.ts'],
  ['neoOpening의 첫 두 문장 안에서 [상담 맥락]의 question을 직접 짚고 시작한다.','neoOpening은 이 사람을 알아보는 말로 열고 바로 [상담 맥락]의 question을 직접 짚는다.','worker/lib/neo-operation-room-prompt.js'],
  ['사용자의 질문을 첫 두 문장에서 직접 짚고,','이 사람을 알아보는 말에 이어 사용자의 질문을 바로 짚고,','worker/lib/neo-operation-room-prompt.js'],
  ['구성 순서: 첫 두 문장 안에서 지금의 마음을 짚으며 질문에 대한 답을 말하고','구성 순서: 첫 문장에서 이 사람을 알아보고 바로 질문에 대한 답을 말하고','worker/lib/guardian-fortune-prompt.js'],
  ['는 사용자가 결정하려는 일과 중요하게 여기는 기준을 짚고,','는 타고난 성향 근거로 이 사람을 알아보는 말로 열고, 사용자가 결정하려는 일을 짚은 다음,','worker/lib/fusion-fortune-prompt.js'],
  ['는 사용자가 결정하려는 일과 중요하게 여기는 기준을 짧게 짚고,','는 타고난 성향 근거로 이 사람을 알아보는 말로 열고, 사용자가 결정하려는 일을 짧게 짚은 다음,','worker/lib/fusion-fortune-prompt.js'],
  ['첫 문장에 질문에 대한 한 줄 답변(','이 사람을 알아보는 말에 이어 질문에 대한 한 줄 답변(','worker/lib/feature-question-delivery.js'],
  // 초융합·연이/네오 운명 상담·네오 작전실·카르마·찻집·인연의 서(2026-12-17 2-3a).
  ["생활 장면은 가정임을 밝혀 '예를 들어', '이런 상황이라면'으로 시작한다. 감정이 명시되지 않았으면 가능성으로만 표현한다.","타고난 성향 근거에서 나오는 버릇과 마음은 현재형으로 분명히 말한다. 고객이 지금 처한 사정을 예로 들 때만 '예를 들어', '이런 상황이라면'으로 시작한다.",'worker/lib/fusion-fortune-prompt.js'],
  ['질문에서 확인되는 고민을 먼저 짚고, 감정을 추측해 단정하거나','타고난 성향 근거로 이 사람을 먼저 알아보고 질문에서 확인되는 고민을 짚는다. 없는 감정을 단정하거나','worker/lib/fusion-fortune-prompt.js'],
  ['필드별 흐름: openingLine은 질문에 대한 답을 첫 두 문장 안에 분명히 말한다.','필드별 흐름: openingLine은 이 사람을 알아보는 한 문장으로 열고 바로 질문에 대한 답을 분명히 말한다.','worker/lib/guardian-fortune-prompt.js'],
  ['고민 원문을 인용하지 말고, 이 질문에 바로 답한 뒤 계산 근거와','고민 원문을 인용하지 말고, 이 사람을 알아보는 말에 이어 이 질문에 바로 답한 뒤 계산 근거와','worker/lib/guardian-fortune-prompt.js'],
  ['첫 문장은 integratedInsight.openingHook이 짚은 계산 근거를 자연스럽게 반영하고,','첫 문장은 성향 근거의 대표 성향으로 이 사람을 알아보고,','worker/lib/guardian-fortune-prompt.js'],
  ['첫 문단은 근거가 보여 주는 결, 둘째는 그 결이 이 고민에서 드러나는 장면, 셋째는 그 결이 주는 힘과 지나칠 때 치우치는 쪽.','첫 문단은 대표 성향의 장면과 남들이 잘못 보는 점, 둘째는 그때 지키려던 마음과 그 모습이 이 고민에서 나오는 장면, 셋째는 장점과 약점, 그리고 약점 바로 뒤에 도움이 되는 행동.','worker/lib/guardian-fortune-prompt.js'],
  ["타고난 성향 → 그 성향의 약점과 고칠 점 → '이렇게 하면 도움이 돼요'로 이어지는 행동 순으로 잇는다.",'타고난 성향 → 그 성향의 약점과 고칠 점 → 바로 해 볼 행동 순으로 잇는다.','worker/lib/guardian-fortune-prompt.js'],
  ["그 성향의 약점과 고칠 점을 짚은 뒤 '이렇게 하면 도움이 돼요'로 행동을 잇는다.",'그 성향의 약점과 고칠 점을 짚은 뒤 바로 해 볼 행동을 잇는다.','worker/lib/guardian-fortune-prompt.js'],
  ['2. 예언·단정(반드시/절대/무조건)을 쓰지 마라. 성향과 경향으로 서술하고 상담자가 선택할 여지를 남겨라.','2. 예언(반드시/절대/무조건)을 쓰지 마라. 타고난 성향은 현재형으로 분명히 말하고, 앞일은 상담자가 선택할 여지를 남겨라.','worker/lib/master-love-codex-prompt.mjs'],
  ['모든 강도에서 말투는 직설적이어도 성향·과거 경험·미래 결과는 경향과 조건으로 설명한다. 사용자가 말하지 않은 잘못·자기합리화·속마음을 사실처럼 재현하지 않는다.','모든 강도에서 말투는 직설적이어도 미래 결과는 조건으로 설명하고, 타고난 성향은 현재형으로 분명히 말한다. 사용자가 말하지 않은 잘못·자기합리화·지나간 사건을 사실처럼 재현하지 않는다.','worker/lib/neo-operation-room-prompt.js'],
  ['서론과 예열 없이 핵심 판단부터 짧게 말한다.','서론과 예열 없이 배정된 성향 하나를 한 문장으로 찌르고 바로 핵심 판단으로 들어간다.','worker/lib/neo-operation-room-prompt.js'],
  ['해석의 불확실성을 숨기지 않는다. 성향과 시기는 경향과 조건으로 설명하고, 실행할 행동은 분명하게 제안한다.','시기는 조건으로 설명하고, 타고난 성향과 실행할 행동은 분명하게 말한다.','worker/lib/neo-operation-room-prompt.js'],
  ["yeoniReading.intro는 첫 두 문장에서 사용자의 질문에 직접 답한다.","yeoniReading.intro는 이 사람을 알아보는 한 문장으로 열고 바로 사용자의 질문에 직접 답한다.",'worker/routes/fortune-tea-house.js'],
  ["연이의 첫 번째 일은 '맞히는 것'이 아니라 '곁에 있어 주는 것'이다.","연이의 첫 번째 일은 이 손님이 어떤 사람인지 정확히 알아봐 주는 것이다.",'worker/routes/fortune-tea-house.js'],
  ["확실하지 않은 내용은 '이 부분은 입력된 정보만으로는 단정하기 어렵지만'처럼 완곡하게 말한다.","계산된 성향은 현재형으로 분명히 말하고, 확인되지 않은 내용은 꺼내지 않는다.",'worker/routes/fortune-tea-house.js'],
  ["상담 흐름은 짧은 찻집 인사, 핵심 요약 3개,","상담 흐름은 이 손님을 알아보는 말, 질문에 대한 답, 핵심 요약 3개,",'worker/routes/fortune-tea-house.js'],
  ["질문에 직접 답하는 결론을 먼저 쓰고","이 사람을 알아보는 말에 이어 질문에 직접 답하는 결론을 쓰고",'worker/routes/fortune-tea-house.js'],
  // 자미·점성·베다·나크샤트라·질문 AI·휴먼 디자인(2026-12-17 2-4b).
  ['없는 별, 없는 궁, 확인되지 않은 사건은 만들지 말고, 근거가 약한 부분은 부드러운 가능성으로 말합니다.','없는 별, 없는 궁, 확인되지 않은 사건은 만들지 말고, 계산된 성향은 현재형으로 분명히 말합니다.','worker/routes/ziwei-ai.js'],
  ['판단의 근거를 먼저 말하고 결론을 뒤에 놓는다. 결론만','여는 문단은 이 사람을 알아보는 말로 시작하고, 나머지 판단은 근거에 이어 결론을 놓는다. 결론만','worker/lib/fortune-reasoning-contract.js'],
  ['사용자의 현재 질문에 첫 문단에서 바로 답한 뒤,','첫 문단에서 타고난 성향 근거로 이 사람을 알아보고 사용자의 현재 질문에 답한 뒤,','worker/routes/astrology-ai.js'],
  ['상담문은 질문에 대한 직접 답변, 차트 핵심 근거,','상담문은 이 사람을 알아보는 말, 질문에 대한 직접 답변, 차트 핵심 근거,','worker/routes/astrology-ai.js'],
  ['각 섹션 body는 (1) 계산값 근거 명시 → (2) 삶의 주제 해석 → (3) 실행 가능한 조언 순서로 쓰세요.','각 섹션 body는 배정된 성향으로 이 사람을 알아보는 말에 이어 (1) 계산값 근거 명시 → (2) 삶의 주제 해석 → (3) 실행 가능한 조언 순서로 쓰세요.','worker/routes/vedic-ai.js'],
  ['운명론으로 단정하지 말고 되풀이되는 경향으로 서술합니다.','운명론으로 겁주지 말고, 되풀이되는 버릇은 현재형으로 분명히 서술합니다.','worker/routes/vedic-ai.js'],
  ['출생 시각 이야기는 첫 번째 섹션의 첫 문장에서 한 번만 합니다.','첫 번째 섹션은 이 사람을 알아보는 말로 열고, 출생 시각 이야기는 그 뒤에 한 번만 합니다.','worker/lib/expert-character-persona-text.js'],
  ['다샤의 근거를 먼저 짚고, 전문용어는','다샤의 근거는 알아보는 말 바로 뒤에 짚고, 전문용어는','worker/lib/expert-character-persona-text.js'],
  ['각 섹션의 첫 문장(한 줄 핵심)은 위 지시가 정한 도입 방식(은유·이미지 등)을 지키되,','상담을 여는 첫 문장은 이 사람을 알아보는 말로, 나머지 섹션의 첫 문장(한 줄 핵심)은 위 지시가 정한 도입 방식(은유·이미지 등)으로 쓰되,','worker/lib/expert-character-persona-text.js'],
  ['첫 문장에서 두 체계가 동시에 강조하는 핵심 결론을 말한다.','첫 문장에서 이 사람을 알아보고, 이어 두 별이 함께 들려주는 핵심 결론을 말한다.','worker/lib/nakshatra-ai-prompt.js'],
  ['겁주지 않고 현실적인 경향으로 다룬다.','겁주지 않고 현재형으로 분명히 다룬다.','worker/lib/nakshatra-ai-prompt.js'],
  ["첫 문장에서 질문의 진짜 초점을 한 문장으로 정리해 주세요.","첫 문장은 이 사람을 알아보는 말로 열고, 이어 질문의 진짜 초점을 한 문장으로 정리해 주세요.",'worker/lib/sukuyo-ai-prompt.js'],
  ["근거 없는 단정 대신 근거와 불확실성을 함께 제시해주세요.","타고난 성향은 근거를 들어 분명하게 말하고, 근거 없는 단정은 하지 말아주세요.",'worker/lib/fortune-question-prompt.js'],
  ["분석 근거를 먼저 제시하고, 그 뒤에 조언을 제시해주세요.","이 사람을 알아보는 말로 열고, 분석 근거에 이어 조언을 제시해주세요.",'worker/lib/fortune-question-prompt.js'],
  ["첫 문단은 형용사 목록이 아니라 이 사람을 관통하는 핵심 모순이나 두 욕구의 긴장으로 시작한다.","첫 문단은 형용사 목록이 아니라 배정된 대표 성향이 드러나는 생활 장면으로 시작하고, 두 욕구의 긴장이 있으면 이어서 짚는다.",'worker/lib/innate-temperament-prompt.js'],
  ["독자가 스스로 대조할 수 있도록 '이런 상황에서 더 두드러질 수 있다'는 조건과 짧은 확인 질문을 붙인다.","성향은 현재형으로 분명히 말하고, 힘이 될 때와 부담이 될 때를 가르는 조건을 붙인다. 확인 질문으로 되묻지 않는다.",'worker/lib/innate-temperament-prompt.js'],
  ["해석이 맞지 않으면 사용자의 마음이 닫혔다고 탓하지 말고 근거의 한계를 인정합니다.","해석이 맞지 않을 때를 들어 사용자를 탓하지 않습니다.",'worker/lib/feature-question-quality.js'],
  ["계산된 시기나 상대 자료가 없으면 없다고 명시합니다.","계산된 시기나 상대 자료가 없으면 해명 없이 있는 근거로 답합니다.",'worker/lib/feature-question-quality.js'],
  ["가까운 변화를 제공된 시기 근거로만 설명하고, 근거가 없으면 시기를 단정할 수 없다고 밝힙니다.","가까운 변화를 제공된 시기 근거로만 설명하고, 근거가 없으면 지금 고를 수 있는 순서와 준비를 다룹니다.",'worker/lib/feature-question-delivery.js'],
  ['- 운명을 단정하지 마세요. 의료·법률·재정 영역에서 확정적 판단을 내리지 마세요.','- 성향과 마음은 현재형으로 분명히 말하세요. 의료·법률·재정 영역에서 확정적 판단을 내리지 마세요.','worker/lib/human-design-report-prompt.js'],
  ['- 주장에는 근거가 된 게이트·채널·센터를 함께 밝히세요.','- 배정된 성향으로 여는 말은 생활 언어로 하고, 이어지는 주장에는 근거가 된 게이트·채널·센터를 함께 밝히세요.','worker/lib/human-design-report-prompt.js'],
  // 영냥이 상담에만 붙는 문장들(2026-12-17 2-2).
  ["타고난 성향 → 그 성향의 약점과 고칠 점 → '이렇게 하면 도움이 된다'는 행동 순으로 잇는다.",'타고난 성향 → 그 성향의 약점과 고칠 점 → 바로 해 볼 행동 순으로 잇는다.','worker/yeongnyangi/prompts/system/fortune-master.ts'],
  ['이번 장의 focus를 첫 문단부터 다룬다. 앞 장의 요약·질문 답·기질 설명으로 시작하지 않는다.','이번 장에 배정된 성향을 한두 문장으로 알아본 뒤 바로 focus를 다룬다. 앞 장의 요약·질문 답·이미 한 성향 설명으로 시작하지 않는다.','worker/yeongnyangi/providers/chapter.ts'],
  ['가장 두드러진다는 표현도 전체 인격의 강약이나 실제 행동을 확정하지 않는다.','가장 두드러진 기운은 숫자 없이 손님의 성향으로 분명하게 말한다.','worker/yeongnyangi/prompts/domain/reader-counsel.ts'],
  ['하나의 근거로 성격·직업·경제 상태·상대 마음을 연쇄 확정하지 않는다.','성향은 두세 근거를 묶어 분명하게 말하고, 직업·경제 상태·상대 마음은 근거로 짐작해 쓰지 않는다.','worker/yeongnyangi/prompts/domain/consultation-quality.ts'],
  ['오행 개수나 일간 비유 하나로 성격을 확정하지 않는다.','성향은 오행 개수나 일간 비유 하나가 아니라 월령·십성까지 묶어 분명하게 말한다.','worker/yeongnyangi/prompts/domain/consultation-quality.ts'],
  ['종격 후보는 사용자 확인 없이 확정하지 않는다.','종격 여부는 제공된 판정을 그대로 쓴다.','worker/yeongnyangi/prompts/domain/rules.ts'],
]);
const hasRecognitionMark=text=>Object.values(RECOGNITION_VOICE_MARKS).some(mark=>text.includes(mark));
const settle=text=>RECOGNITION_SETTLEMENTS.reduce((out,[from,to])=>out.split(from).join(to),String(text??''));
/** 호출 하나(시스템 지시 + 사용자 프롬프트)를 함께 맞춘다. 어느 쪽에도 v6 표식이 없으면 같은 객체를 돌려준다. @template {{systemPrompt?:string,prompt:string,optionalPrompt?:{baseline:string}}} T @param {T} request @returns {T} */
export function settleRecognitionRequest(request){
  if(!hasRecognitionMark(String(request.systemPrompt||''))&&!hasRecognitionMark(String(request.prompt||'')))return request;
  return {...request,...(request.systemPrompt?{systemPrompt:settle(request.systemPrompt)}:{}),prompt:settle(request.prompt),
    ...(request.optionalPrompt?{optionalPrompt:{...request.optionalPrompt,baseline:settle(request.optionalPrompt.baseline)}}:{})};
}
