import { createNeoEducationIntakeDefaults, toNeoEducationLearningContext } from './intake.mjs';
import { assembleNeoEducationReport, NEO_EDUCATION_REPORT_VERSION } from './report.mjs';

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
// 2026-12-15 v4 counsellor voice: the public example reads like the purchased result — temperament first, plain and
// confident, a weakness followed by what helps, no disclaimer sentences (the guidance sits above the example).
export function createNeoEducationSampleNarrative() {
  const pillars = ['neo-education.pillars'];
  return {
    masterIntroduction: [block('한마디로 이 아이는 단단한 땅 위에 봄기운을 품고 태어난 아이입니다. 일주 무진(戊辰)의 무토는 산처럼 묵직하게 버티는 힘이고, 월주 병인(丙寅)은 이른 봄 햇살처럼 새로 시작하는 기운입니다. 한 번 마음먹은 일을 오래 붙드는 끈기와 새것에 먼저 손을 뻗는 호기심이 함께 있는 아이예요.', 'traditional', pillars),
      block('이 예시는 시주를 비워 둔 명식으로 풀었습니다. 그래서 타고난 기질과 배우는 방식에 집중하고, 시기를 짚는 부분은 출생 시각을 알 때 더 정밀해진다는 점만 짧게 담았습니다.')],
    birthChartSummary: [block('년주 갑자(甲子), 월주 병인(丙寅), 일주 무진(戊辰)을 보면 나무와 불, 흙의 기운이 차례로 이어집니다. 나무가 불을 키우고 불이 흙을 데우는 흐름이라, 배운 것을 손으로 옮겨 결과물로 만드는 데서 힘이 납니다. 집에서도 설명을 듣기보다 직접 만들어 보며 이해하는 모습이 자주 보일 거예요. 만들기 재료를 손 닿는 곳에 두면 이 흐름이 자연스럽게 살아납니다.', 'traditional', pillars),
      block('일주 무진의 무토는 쉽게 흔들리지 않는 대신 시작이 느린 편입니다. 낯선 과제 앞에서 한참 망설이다가도 한번 손에 익으면 끝까지 해내는 아이예요. 처음 몇 분을 같이 시작해 주면 그다음은 스스로 갑니다.', 'traditional', pillars)],
    traditionalInterpretations: [block('강약과 용신은 시주가 있어야 마지막까지 짚을 수 있습니다. 대신 원국에서 분명한 점은 묵직한 흙의 성정이 중심이라는 것이고, 이런 아이는 정해진 순서를 지키며 쌓아 갈 때 가장 안정됩니다. 보완할 점은 융통성입니다. 계획이 바뀌면 크게 당황할 수 있으니, 바뀔 수 있는 일정은 미리 알려 주면 도움이 됩니다.', 'traditional', ['neo-education.strength', 'neo-education.yongshin'])],
    ziweiCareerAptitude: [block('자미두수는 출생 시각으로 명반의 열두 궁을 정합니다. 시각을 알면 명궁의 기질, 관록궁의 배우고 일하는 방식, 천이궁의 바깥 활동, 복덕궁의 몰입을 주성과 사화로 함께 읽어 드립니다.')],
    interestExploration: [block('아이가 직접 고른 관심은 예술입니다. 흙의 끈기와 봄 햇살의 표현력이 만나는 사주라, 색과 모양으로 생각을 보여 주는 일에서 이 아이의 적성이 가장 또렷해집니다. 그림 한 장을 오래 다듬는 모습이 보인다면 그게 바로 이 아이의 강점이에요. 한 작품을 여러 번 고쳐 완성하는 경험을 주세요.', 'child-observation', ['intake.childExpressions.interest']),
      block('아래 다섯 분야는 예술 관심과 바로 이어지는 갈래와, 일부러 결을 달리한 갈래를 섞었습니다. 두세 분야를 짧게 겪어 보면 아이가 어디에서 더 오래 머무는지 금방 보입니다.')],
    learningApproaches: [block('부모님은 아이가 직접 해 보며 익힌다고 보셨습니다. 이 아이에게는 손이 먼저 움직이고 이해가 뒤따라옵니다. 새 단원은 짧은 실습이나 만들기로 시작하고, 마친 뒤 무엇을 알게 됐는지 자기 말로 설명하게 해 주세요.', 'parent-observation', ['intake.parentObservations.learningApproach']),
      block('설명만 길게 듣는 시간은 이 아이에게 가장 힘이 드는 시간입니다. 20분 듣고 10분 해 보는 식으로 나누면 집중이 다시 살아납니다.')],
    fitAndMismatch: [block('직접 해 보며 익히는 아이에게는 재료와 도구를 마음껏 만질 수 있는 환경이 잘 맞습니다. 반대로 정답을 빨리 맞혀야 하는 시험형 환경에서는 실력보다 낮게 보이기 쉬워요. 그럴 때는 결과보다 과정을 기록하게 하면 아이가 스스로의 성장을 확인합니다.', 'parent-observation', ['intake.parentObservations.learningApproach'])],
    luckFlow: [block('대운과 대한은 출생 시각을 알아야 나이까지 정확히 짚을 수 있습니다. 이 예시에서는 그 대신 해마다 조정하는 성장 계획을 세운 흐름표에 담았습니다.')],
    parentingGuide: [block('부모님은 기대와 아이의 관심을 구분하고 싶다고 하셨습니다. 이 아이는 기대를 말로 듣는 순간 그 기대에 맞추려 애쓰는 아이예요. 원하는 답을 먼저 말하기보다 "어느 부분이 제일 재미있었어?"라고 물어 주세요.', 'parent-concern', ['intake.parentConcerns.supportNeed']),
      block('흔히 하는 실수는 잘한 결과에만 반응하는 것입니다. 끝까지 다듬은 과정을 먼저 알아봐 주면 아이는 다음 작품에 더 오래 머뭅니다.')],
    growthRoadmap: [block('이번 주에는 아이가 고른 재료로 작은 작품 하나를 끝까지 완성해 보세요. 이번 달에는 완성한 작품을 가족 앞에서 소개하는 시간을 한 번 만들고, 이번 학기에는 가장 마음에 든 작업을 한 단계 키워 보는 목표를 세워 주세요.')],
    letterFromNeo: [block('부모님, 이 아이는 천천히 시작하지만 한번 붙잡은 것은 놓지 않는 아이입니다. 그 느린 시작을 기다려 주시는 것만으로도 아이는 충분히 멀리 갑니다.'),
      block('오늘 아이가 만든 것 하나를 함께 들여다봐 주세요. 그 작은 관심이 이 아이의 다음 걸음을 엽니다. 네오가 드립니다.')],
  };
}
export function createNeoEducationSamplePractice() {
  return {
    improvements: [
      { label: '느린 시작', help: '처음 5분은 부모님이 옆에서 함께 시작해 주세요.', why: '일간 무토는 시작이 느린 대신 한번 움직이면 오래 갑니다.' },
      { label: '바뀐 계획 앞의 당황', help: '바뀔 수 있는 일정은 전날 미리 알려 주세요.', why: '흙의 성정이 중심이라 정해진 순서가 있을 때 안정됩니다.' },
    ],
    actionPlan: [
      { period: '이번 주', action: '아이가 고른 재료로 작은 작품 하나를 끝까지 완성하기', why: '끝까지 해낸 경험이 다음 시작을 빠르게 합니다.' },
      { period: '이번 달', action: '완성한 작품을 가족 앞에서 소개하는 시간 만들기', why: '만든 것을 말로 설명하면 생각이 한 번 더 정리됩니다.' },
      { period: '이번 학기', action: '가장 마음에 든 작업을 한 단계 키워 보는 목표 세우기', why: '좋아하는 일을 깊게 파고들 때 적성이 또렷해집니다.' },
    ],
  };
}
/** version 3 builds the pre-v4 layout (saved-report rendering checks in the local mock only); the public example is v4. */
export function createNeoEducationSampleReport(version = NEO_EDUCATION_REPORT_VERSION) {
  const report = assembleNeoEducationReport(createNeoEducationSampleNarrative(), {
    context: NEO_EDUCATION_SAMPLE_CONTEXT, learning: toNeoEducationLearningContext(createNeoEducationSampleIntake()),
  }, version, version >= 4 ? createNeoEducationSamplePractice() : null);
  return { ...report, isExample: true, semanticReview: { version: report.semanticReview.version, status: 'example-not-reviewed' } };
}
export const NEO_EDUCATION_SAMPLE_REPORT = createNeoEducationSampleReport();
