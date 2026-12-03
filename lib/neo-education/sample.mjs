import { createNeoEducationIntakeDefaults, toNeoEducationLearningContext } from './intake.mjs';
import { assembleNeoEducationReport } from './report.mjs';

export const NEO_EDUCATION_SAMPLE_NOTICE = '허구의 명식과 선택 응답으로 만든 화면 예시입니다. 실제 아이의 분석이나 구매 결과가 아니며 개인화 생성의 대체 결과로 제공하지 않습니다.';
// Deliberately not a sealed engine snapshot. A sample cannot cross the production generation boundary.
export const NEO_EDUCATION_SAMPLE_CONTEXT = {
  contextVersion: 'neo-education-example-only', asOf: '2026-11-29T00:00:00.000Z', timeScope: 'provisional-natal-only',
  birthTimeCertainty: 'unknown', facts: [
    { id: 'neo-education.pillars', label: 'pillars', value: { year: '甲子', month: '丙寅', day: '戊辰', hour: null } },
    { id: 'neo-education.strength', label: 'strength', value: { status: 'pending', isStrong: null } },
    { id: 'neo-education.yongshin', label: 'yongshin', value: { status: 'pending', singleFinal: null } },
  ], limitations: [NEO_EDUCATION_SAMPLE_NOTICE, '예시에는 시주와 시기 판정이 없습니다. 연도별 내용은 일반 성장 계획입니다.'],
};
export function createNeoEducationSampleIntake(stage = 'middle', interest = 'arts') {
  const input = createNeoEducationIntakeDefaults('fictional-sample');
  input.consentReceiptId = 'fictional-not-a-consent-receipt'; input.schoolStage = stage;
  input.childExpressions.interest = interest; input.parentObservations.learningApproach = 'hands-on';
  input.parentConcerns.supportNeed = 'expectations';
  return input;
}
const block = (content, basis = 'general-guidance', references = ['editorial-guidance']) => ({ content, basis, references });
export function createNeoEducationSampleNarrative() {
  return {
    masterIntroduction: [block('가능성은 처음부터 정답으로 주어지지 않습니다. 작은 경험을 거치며 아이가 다시 해 보고 싶어 하는 일을 발견하는 것이 이번 지도의 시작입니다.'),
      block('이 화면은 허구의 예시입니다. 전통 해석과 실제 관찰을 구분해서 읽고, 아이의 선택을 먼저 들어 주세요.')],
    birthChartSummary: [block('예시 명식은 년주 갑자, 월주 병인, 일주 무진이며 시주는 비워 두었습니다. 시각이 불확실하므로 전체 구조와 정밀한 시기 해석을 보류합니다.', 'traditional', ['neo-education.pillars'])],
    traditionalInterpretations: [block('강약은 나를 지지하는 힘과 밖으로 쓰는 힘을 함께 살피는 전통적 관점입니다. 이 예시에서는 강약과 단일 용신 판정이 보류되어 있습니다. 능력에 관한 결론으로 옮기지 않습니다.', 'traditional', ['neo-education.strength', 'neo-education.yongshin'])],
    learningApproaches: [block('직접 해 보며 익힌다는 부모의 관찰이 있습니다. 먼저 짧게 만들어 본 뒤, 아이가 발견한 것을 자기 말로 설명하도록 기다려 보세요. 관찰은 고정된 학습 유형이 아닙니다.', 'parent-observation', ['intake.parentObservations.learningApproach']),
      block('흥미가 줄어들면 과제의 크기나 방식을 바꿔 보세요. 계속하는 힘과 쉬는 시간을 함께 살피는 것이 좋습니다.')],
    interestExploration: [block('아이가 표현한 관심은 탐색을 시작할 실마리입니다. 직접 경험한 뒤에도 즐거운지, 어떤 부분을 더 해 보고 싶은지 다시 물어보세요.', 'child-observation', ['intake.childExpressions.interest']),
      block('아래 다섯 분야는 비교를 위한 출발점입니다. 관심과 연결된 예시와 아직 경험하지 않은 일반 예시를 나누어 읽어 주세요.')],
    parentingGuide: [block('부모의 기대와 아이의 관심을 구분하고 싶다는 질문이 있습니다. 먼저 원하는 답을 말하기보다 아이가 좋았던 순간을 구체적으로 들려주도록 질문해 보세요.', 'parent-concern', ['intake.parentConcerns.supportNeed']),
      block('“어느 부분이 재미있었어?” “다음에는 무엇을 바꾸고 싶어?”처럼 경험을 묻는 대화가 좋습니다. 대답을 서두르지 않아도 괜찮습니다.')],
    ziweiCareerAptitude: [block('자미두수는 출생 시각으로 명반의 열두 궁을 정합니다. 시각이 정해지면 명궁의 기질, 관록궁에 드러나는 배우고 일하는 방식, 천이궁의 바깥 활동, 복덕궁의 몰입을 함께 읽습니다.'),
      block('이 예시는 시각을 모르는 경우라 자미두수 해석을 비워 두었습니다. 별 이름 하나로 직업을 정하지 않고, 실제로 즐거워하는 활동과 나란히 비교하는 자료로 씁니다.')],
    fitAndMismatch: [block('직접 해 보며 익힌다는 관찰이 있다면 손으로 만들고 바로 확인할 수 있는 환경이 잘 맞을 수 있습니다. 같은 내용을 오래 듣기만 하는 시간은 짧게 나누어 주세요.', 'parent-observation', ['intake.parentObservations.learningApproach']),
      block('덜 맞는 환경은 못하는 일이 아니라 지금 에너지가 더 드는 방식입니다. 쉬는 시간과 선택권을 함께 주면 부담을 줄일 수 있습니다.')],
    luckFlow: [block('대운은 열 해 단위로 바뀌는 흐름, 자미두수의 대한도 열 해 단위의 무대입니다. 두 체계는 계산 방식이 달라 시기를 하나로 합쳐 단정하지 않습니다.'),
      block('예시는 시각을 모르는 경우라 시기 판정을 하지 않습니다. 실제 리포트에서는 지금의 흐름과 다음 흐름이 바뀌는 무렵에 준비할 과제를 함께 안내합니다.')],
    growthRoadmap: [block('이번 주에는 짧은 활동 하나를 골라 함께 해 보세요. 한 달 뒤에는 다시 하고 싶은 활동과 쉬고 싶은 활동을 나누어 봅니다.'),
      block('한 학기가 지나면 아이가 남긴 이야기나 결과물을 함께 돌아보세요. 해마다 관심과 환경이 달라질 수 있으므로 계획을 다시 고르는 시간을 남겨 두세요.')],
    letterFromNeo: [block('부모님, 지금 해야 할 일은 먼 미래를 확정하는 것이 아닙니다. 아이가 스스로 고르고 돌아볼 수 있는 작은 기회를 마련해 주세요. 그 경험이 다음 선택의 근거가 됩니다.'),
      block('속도가 잠시 느려져도 지도를 접을 필요는 없습니다. 오늘 발견한 관심 하나를 소중히 살펴보세요. 네오가 드립니다.')],
  };
}
export function createNeoEducationSampleReport() {
  const report = assembleNeoEducationReport(createNeoEducationSampleNarrative(), {
    context: NEO_EDUCATION_SAMPLE_CONTEXT, learning: toNeoEducationLearningContext(createNeoEducationSampleIntake()),
  });
  return { ...report, isExample: true, semanticReview: { version: 'neo-education-semantic-v1', status: 'example-not-reviewed' } };
}
export const NEO_EDUCATION_SAMPLE_REPORT = createNeoEducationSampleReport();
