// Shared, finite choices only. No school names, grades, health, photographs or free-form questions.
export const NEO_EDUCATION_INTAKE_VERSION = 2;
const options = pairs => Object.freeze(pairs.map(([value, label]) => Object.freeze({ value, label })));
export const NEO_EDUCATION_SCHOOL_STAGES = options([
  ['preschool', '미취학'], ['primary-lower', '초등 저학년'], ['primary-upper', '초등 고학년'],
  ['middle', '중학생'], ['high', '고등학생'], ['transition', '진학·전환기'],
]);
export const NEO_EDUCATION_BIRTH_TIME_OPTIONS = options([
  ['known', '알고 있어요'], ['approximate', '대략 알고 있어요'], ['unknown', '잘 모르겠어요'],
]);
const skipped = [['unknown', '아직 잘 모르겠어요'], ['skip', '건너뛰기']];
const question = (id, label, pairs, source) => Object.freeze({ id, label, source, options: options([...pairs, ...skipped]), optional: true });
export const NEO_EDUCATION_QUESTIONS = Object.freeze({
  parentObservations: Object.freeze([
    question('learningApproach', '평소 새로운 것을 어떻게 살펴보나요?', [['hands-on', '직접 해 보며 익혀요'], ['reading', '읽거나 들으며 익혀요'], ['discussion', '대화하며 생각해요'], ['watch-first', '먼저 관찰해요']], 'parent-observation'),
    question('engagement', '집중할 때 자주 보이는 모습은 무엇인가요?', [['deep-focus', '한 가지를 깊이 파고들어요'], ['variety', '여러 활동을 바꿔 가며 해요'], ['with-others', '함께할 때 참여해요'], ['own-pace', '혼자 자기 속도로 해요']], 'parent-observation'),
  ]),
  childExpressions: Object.freeze([
    question('interest', '아이가 직접 관심 있다고 표현한 분야가 있나요?', [['language', '말·글·이야기'], ['science', '자연·과학'], ['technology', '기술·디지털'], ['arts', '그림·음악·창작'], ['people', '사람·사회'], ['movement', '움직임·스포츠'], ['making', '만들기·생활'], ['numbers', '수·규칙'], ['undecided', '아직 정하지 않았대요']], 'child-expression'),
    question('explorationPreference', '아이가 직접 말한 탐색 방식이 있나요?', [['try-new', '새로운 것을 해 보고 싶대요'], ['go-deeper', '좋아하는 것을 더 하고 싶대요'], ['together', '누군가와 함께하고 싶대요'], ['take-time', '천천히 생각하고 싶대요']], 'child-expression'),
  ]),
  parentConcerns: Object.freeze([
    question('explorationGoal', '이번에 함께 살펴보고 싶은 것은 무엇인가요?', [['learning-environment', '배움에 편안한 환경'], ['subject-exploration', '과목·활동 탐색'], ['career-exploration', '전공·진로의 여러 가능성'], ['undecided', '아직 정하지 않았어요']], 'parent-concern'),
    question('supportNeed', '부모로서 어떤 도움을 받고 싶으신가요?', [['conversation', '아이와 대화하는 방법'], ['routine', '작게 실천할 생활 습관'], ['activities', '부담 없는 탐색 활동'], ['expectations', '부모 기대와 아이 관심 구분']], 'parent-concern'),
  ]),
});
const stagePrompt = {
  preschool: '놀이에서 드러나는 호기심을 떠올려 주세요.',
  'primary-lower': '놀이와 첫 배움에서 즐거워했던 순간을 떠올려 주세요.',
  'primary-upper': '좋아하는 과목과 스스로 고르는 활동을 떠올려 주세요.',
  middle: '아이가 직접 말한 관심과 새로운 경험을 구분해 살펴봐 주세요.',
  high: '과목·전공 탐색에서 아이가 표현한 선택을 먼저 살펴봐 주세요.',
  transition: '진학이나 새로운 시작에서 아이가 원하는 방향을 살펴봐 주세요.',
};
export function getNeoEducationQuestions(stage) {
  return { instruction: stagePrompt[stage] || '', groups: NEO_EDUCATION_QUESTIONS };
}
export function createNeoEducationIntakeDefaults(profileId = '') {
  return { profileId, consentReceiptId: '', schoolStage: '', birthTimeCertainty: 'unknown',
    ...Object.fromEntries(Object.entries(NEO_EDUCATION_QUESTIONS).map(([group, questions]) =>
      [group, Object.fromEntries(questions.map(item => [item.id, 'skip']))])) };
}
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const exact = (value, keys) => object(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
export const isNeoEducationId = value => typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,80}$/.test(value);
export function parseNeoEducationIntake(value) {
  const keys = Object.keys(createNeoEducationIntakeDefaults());
  if (!exact(value, keys) || !isNeoEducationId(value.profileId) || !isNeoEducationId(value.consentReceiptId)
    || !NEO_EDUCATION_SCHOOL_STAGES.some(item => item.value === value.schoolStage)
    || !NEO_EDUCATION_BIRTH_TIME_OPTIONS.some(item => item.value === value.birthTimeCertainty)) return null;
  for (const [group, questions] of Object.entries(NEO_EDUCATION_QUESTIONS)) {
    if (!exact(value[group], questions.map(item => item.id))
      || !questions.every(item => item.options.some(option => option.value === value[group][item.id]))) return null;
  }
  return structuredClone(value);
}
export function toNeoEducationLearningContext(value) {
  const parsed = parseNeoEducationIntake(value);
  if (!parsed) return null;
  return { intakeVersion: NEO_EDUCATION_INTAKE_VERSION, schoolStage: parsed.schoolStage,
    evidence: Object.entries(NEO_EDUCATION_QUESTIONS).flatMap(([group, questions]) => questions
      .filter(item => !['skip', 'unknown', 'undecided'].includes(parsed[group][item.id]))
      .map(item => ({ id: `intake.${group}.${item.id}`, source: item.source, question: item.id, value: parsed[group][item.id] }))),
    limitations: ['부모의 관찰, 아이가 직접 표현한 관심, 부모의 관심사는 서로 다른 근거입니다.', '선택하지 않은 항목은 부족함이나 능력의 한계로 해석하지 않습니다.'] };
}
