// Only the methods present in this chapter get instructions. Evidence remains
// server-owned; these lines never supply a missing placement or period.
const reading = {
  saju: '가족·독립을 물으면 연지와 월지의 직접 관계, 다른 원국 자리의 관계, 운에서 잠시 맺는 관계를 구별한다. 같은 두 지지에 겹친 원진·귀문은 한 배치다. 분가·타지 생활·동거 중 생활 리듬 조정 가운데 손님 상황에 맞는 가능성과 관계를 이어 갈 방법을 짚는다. 용신을 다루는 장에서는 월령·강약·조후·격국 중 실제로 주어진 근거가 왜 해당 후보를 지지하는지, 후보가 갈리면 어디까지 같은 조언이 가능한지 설명한다. 시기 장은 요청한 과거 구간부터 대운의 배경, 세운의 변화, 절입 월운의 구체적인 조건을 연결한다. 기존 표가 있으면 기간별로 수월한 일·부담·그 이유를 나란히 쓴다. 미평가 구간은 점수화하지 않는다. 손님이 말한 과거와 계산에서 읽은 경향을 구분하고 부담을 줄일 행동을 곁들인다.',
  sukuyo: '두 사람 자료가 있으면 각 본명숙을 먼저 밝히고, 정·역방향 거리와 각자의 역할이 같은 장면에서 어떤 다른 반응으로 나타날 수 있는지 풀어 준다. 두 사람에게 어울리는 대화 한마디로 잇는다. 같은 숙은 같은 숙으로, 개인 상담은 본인의 숙으로만 읽는다.',
  vedic: '라그나·달·나크샤트라에서 질문에 맞는 하우스와 그 주인 행성의 위치·상태로 판단을 좁힌다. 실제 마하다샤와 안타르다샤가 겹치는 기간에서 기회와 감당할 여건이 어떻게 다른지 설명한다.',
  ziwei: '명궁·신궁의 바탕에서 질문을 맡은 궁과 그 대궁·삼방을 따라간다. 독립은 전택궁과 천이궁, 일은 관록궁과 재백궁의 실제 배치를 대조한다. 생년·대한·유년 사화를 따로 읽고 유월은 계산된 행이 있을 때만 설명한다.',
};

export const CHART_READING_VOICE = 'answer-voice-v4';
// 2026-12-16 마스터 직접 상담(docs/context/consultation-voice.md). v4 의 차트 읽기 장치를 그대로 쓰고 말투 규칙만 바꾼다.
export const MASTER_VOICE = 'answer-voice-v5';
// 2026-12-17 알아봐 주기(같은 문서 규칙 13). v5 의 장치를 모두 쓰고 여는 순서만 바꾼다. 아직 기본 선택이 아니다.
export const RECOGNITION_VOICE = 'answer-voice-v6';
// 2026-12-24 직답·안전 줄. v7 은 v5, v8 은 v6 의 규칙을 글자 그대로 쓰고 끝에 같은 줄만 더한다.
// 아직 기본 선택이 아니다(CONSULTATION_DIRECT_ANSWER_V1 이 켜진 새 상담만, worker/lib/consultation-answer-contract.js).
export const DIRECT_MASTER_VOICE = 'answer-voice-v7';
export const DIRECT_RECOGNITION_VOICE = 'answer-voice-v8';

/** 사람을 먼저 알아보고 답하는 판인가(v6 과 그 뒤를 잇는 v8). */
export function isRecognitionVoice(version) {
  return version === RECOGNITION_VOICE || version === DIRECT_RECOGNITION_VOICE;
}

/** 직답·안전 줄이 붙는 판인가(v7·v8). */
export function isDirectVoice(version) {
  return version === DIRECT_MASTER_VOICE || version === DIRECT_RECOGNITION_VOICE;
}

/** 마스터 직접 상담 말투를 쓰는 판인가(v5 이후). */
export function isMasterVoice(version) {
  return version === MASTER_VOICE || version === DIRECT_MASTER_VOICE || isRecognitionVoice(version);
}

/** 차트 자리 근거·기간 주석·돌봄 화자를 쓰는 판인가. 저장된 v4 와 v5 이후가 함께 해당한다. */
export function isChartReadingVoice(version) {
  return version === CHART_READING_VOICE || isMasterVoice(version);
}

export function chartReadingGuide(domains = []) {
  return [...new Set(domains)].map(domain => reading[domain]).filter(Boolean).join('\n');
}
