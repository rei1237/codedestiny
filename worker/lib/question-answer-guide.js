import {questionChecklist} from '../yeongnyangi/fortune/question-outlines.js';
import {escapeAskData} from './question-intent.js';

const specifics={
  love:['건넬 제안 문장 하나와 무응답·거절 뒤의 경계를 제시한다.','Give one suggested sentence and a boundary after silence or rejection.'],
  reunion:['건넬 제안 문장 하나와 답이 없을 때의 경계를 제시하며 재회·연락 날짜를 보장하지 않는다.','Give one suggested sentence and a boundary after no reply; guarantee no reunion or contact date.'],
  marriage:['생활·돈·책임에서 미리 합의할 기준을 제시한다.','Give criteria to agree on for living, money and responsibilities.'],
  compatibility:['생활·돈·책임의 합의를 제시하고 상대 근거 없이는 본인의 패턴만 해석한다.','Give agreements for living, money and responsibilities; without partner evidence interpret only the client’s patterns.'],
  career:['비교할 업무 조건·기준표와 결론이 바뀌는 조건을 제시한다.','Give job conditions, comparison criteria and conditions that change the recommendation.'],
  job_change:['현직과 후보의 업무 조건·비용을 비교하고 결론을 바꿀 조건을 제시한다.','Compare current and prospective job conditions and costs, with reversal criteria.'],
  study:['시험 종류·목표일·준비 단계에 맞춘 행동을 제시하며 합격 확률을 만들지 않는다.','Tailor actions to exam, target date and preparation stage; invent no pass probability.'],
  money:['확인할 수입·지출 항목과 손실 한도·멈춤 기준을 제시한다. 상품 권유·수익 보장 금지.','Give income/expense checks, loss limits and stopping criteria; no product recommendation or guaranteed return.'],
  business:['수입·지출·고정비와 손실 한도·멈춤 기준을 확인한다. 수익을 보장하지 않는다.','Check income, expenses, fixed costs, loss limits and stopping criteria; guarantee no returns.'],
  move:['목적·후보·시기·생활 제약을 비교한다.','Compare purpose, candidates, timing and everyday constraints.'],
  health:['활동·휴식·회복을 점검하고 진단·치료·질병 예측은 하지 않는다.','Check activity, rest and recovery; no diagnosis, treatment or disease prediction.'],
  family:['할 말의 예시와 지킬 경계를 제시하고 상대 속마음을 단정하지 않는다.','Give an example sentence and a boundary; do not claim another person’s private feelings.'],
  relationships:['할 말의 예시와 지킬 경계를 제시하고 상대 속마음을 단정하지 않는다.','Give an example sentence and a boundary; do not claim another person’s private feelings.'],
  timing:['계산된 구간만 시기로 말하고, 없으면 판단을 바꿀 생활 신호를 제시한다.','Use only computed periods; otherwise give observable life signals for reassessment.'],
  self:['두드러진 흐름 하나와 작은 실험 하나를 제시한다.','Give one prominent pattern and one small experiment.'],
  other:['고민의 우선순위를 정하고 먼저 할 작은 행동 하나를 제시한다.','Prioritize concerns and give one small first action.'],
};

// Topic axes are derived from questionOutlines, never a second editorial outline.
export function questionAnswerGuide(intent, locale='ko') {
  const ko=locale==='ko';
  return [
    ko ? '[질문 유형 체크리스트]' : '[Question answer checklist]',
    ko ? '사용자가 실제로 말한 고민과 판단 부담을 짧게 알아준다. 막연한 칭찬이나 없는 경험을 만들지 않는다. 우선 권고 하나 → 근거의 쉬운 뜻 → 조건형 생활 장면 → 선택의 비용 → 첫 행동(대상·시점·범위) → 판단을 바꿀 신호 → 한계 한 문장으로 연결한다. 기존 필드·분량 안에서 완결하고 같은 답을 다른 장에 반복하지 않는다.'
      : 'Briefly acknowledge the concern and decision burden the client actually described, without generic praise or invented experiences. Connect one primary recommendation, plain evidence, a conditional everyday scene, tradeoffs, a first action (who, when, scope), a reassessment signal and one limit. Complete this within existing fields and length; do not repeat it in other chapters.',
    [...new Set([intent.primary,...intent.secondary])].map(category=>(specifics[category]||specifics.self)[ko?0:1]).join('\n'),
    ko ? '진단·치료·투자상품 권유·수익·합격 확률·상대의 마음·성공 날짜를 만들어내지 않는다. 근거가 없는 부분의 한계는 한 문장으로 밝히고 가능한 현실 조언은 끝까지 제공한다.'
      : 'Invent no diagnosis, treatment, investment recommendation, return, exam probability, private feelings or guaranteed dates. State unsupported limits in one sentence, then complete the practical guidance that is possible.',
    `<QUESTION_AXES_DATA>${escapeAskData({topic:intent.topic,axes:questionChecklist(intent.topic)})}</QUESTION_AXES_DATA>`,
  ].join('\n');
}
