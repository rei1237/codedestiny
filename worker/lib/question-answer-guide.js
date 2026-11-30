import {questionChecklist} from '../yeongnyangi/fortune/question-outlines.js';
import {escapeAskData} from './question-intent.js';

// Topic axes are derived from questionOutlines, never a second editorial outline.
export function questionAnswerGuide(intent, locale='ko') {
  const ko=locale==='ko';
  return [
    ko ? '[질문 유형 체크리스트]' : '[Question answer checklist]',
    ko ? '사용자가 실제로 말한 고민과 판단 부담을 짧게 알아준다. 막연한 칭찬이나 없는 경험을 만들지 않는다. 우선 권고 하나 → 근거의 쉬운 뜻 → 조건형 생활 장면 → 선택의 비용 → 첫 행동(대상·시점·범위) → 판단을 바꿀 신호 → 한계 한 문장으로 연결한다. 기존 필드·분량 안에서 완결하고 같은 답을 다른 장에 반복하지 않는다.'
      : 'Briefly acknowledge the concern and decision burden the client actually described, without generic praise or invented experiences. Connect one primary recommendation, plain evidence, a conditional everyday scene, tradeoffs, a first action (who, when, scope), a reassessment signal and one limit. Complete this within existing fields and length; do not repeat it in other chapters.',
    ko ? '연락·관계에는 건넬 말 한 문장과 무응답·거절의 경계, 결혼·궁합에는 생활·돈·책임의 합의, 진로에는 업무 조건 비교와 결론이 바뀌는 조건, 학업에는 시험 종류·목표일·준비 단계, 재물·사업에는 수입·지출·손실 한도와 멈춤 기준, 이동에는 목적·후보·시기·생활 제약을 질문에 해당할 때만 구체화한다. 건강은 활동·휴식·회복 점검만, 시기는 계산된 구간만, 자기 이해·모호한 질문은 두드러진 흐름 하나와 작은 실험 하나로 답한다.'
      : 'Use only relevant specifics: a suggested sentence and boundaries after silence/rejection for relationships; living, money and responsibilities for marriage; job conditions and reversal criteria for career; exam, target date and preparation for study; income, expenses, loss limits and stopping rules for money/business; purpose, candidates, timing and constraints for moving. Health concerns use activity, rest and recovery checks only. Timing uses computed periods only. Self-understanding or vague questions use one prominent pattern and one small experiment.',
    ko ? '진단·치료·투자상품 권유·수익·합격 확률·상대의 마음·성공 날짜를 만들어내지 않는다. 근거가 없는 부분의 한계는 한 문장으로 밝히고 가능한 현실 조언은 끝까지 제공한다.'
      : 'Invent no diagnosis, treatment, investment recommendation, return, exam probability, private feelings or guaranteed dates. State unsupported limits in one sentence, then complete the practical guidance that is possible.',
    `<QUESTION_AXES_DATA>${escapeAskData({topic:intent.topic,axes:questionChecklist(intent.topic)})}</QUESTION_AXES_DATA>`,
  ].join('\n');
}
