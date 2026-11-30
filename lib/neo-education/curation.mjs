import { NEO_EDUCATION_CAREER_CATALOG, neoEducationAgeActivity, NEO_EDUCATION_SOURCES } from './catalog.mjs';

const factMap = context => new Map((context.facts || []).map(fact => [fact.label, fact]));
const groups = { resource: ['정인', '편인'], output: ['식신', '상관'], wealth: ['정재', '편재'], officer: ['정관', '편관'], peer: ['비견', '겁재'] };
const rules = [
  ['officer-resource', '관인상생', ['정관'], groups.resource, '규칙을 이해한 뒤 배운 내용을 자기 언어로 정리하는 연습'],
  ['pressure-resource', '살인상생', ['편관'], groups.resource, '부담을 작게 나누고 도움을 받아 익히는 연습'],
  ['expression-pressure', '식신제살', ['식신'], ['편관'], '긴장되는 과제를 구체적인 연습과 결과물로 나누기'],
  ['expression-resource', '상관패인', ['상관'], groups.resource, '떠오른 질문에 자료와 근거를 붙여 표현하기'],
  ['output-wealth', '식상생재', groups.output, groups.wealth, '만든 결과물이 누구에게 어떤 도움이 되는지 살펴보기'],
  ['wealth-officer', '재생관', groups.wealth, groups.officer, '준비물과 역할을 정리해 공동 과제를 진행하기'],
  ['wealth-resource', '재극인', groups.wealth, groups.resource, '결과를 서두르는 마음과 충분히 배우는 시간을 조절하기'],
  ['resource-output', '인성과 식상', groups.resource, groups.output, '읽고 익히는 시간과 직접 표현하는 시간을 번갈아 두기'],
  ['peer-output', '비겁과 식상', groups.peer, groups.output, '함께 의견을 내면서 각자 만든 결과도 남겨 보기'],
];

/** Evidence screening only, NOT a new 격국/성패 engine. Presence never means establishment. */
export function analyzeNeoEducationInteractions(context) {
  const facts = factMap(context), get = name => facts.get(name)?.value;
  const pillars = Object.entries(get('tenGodsByPillar') || {}).filter(([, row]) => row !== null);
  const hidden = Object.values(get('hiddenStems') || {}).flat();
  const month = get('monthCommand') || {};
  const strength = get('strength') || {};
  const natal = get('natalInteractions') || {};
  const visible = pillars.filter(([position]) => position !== 'day').map(([position, row]) => ({
    position, tenGod: row.stemTenGod, stem: row.pillar?.[0],
  }));
  const refs = ['tenGodsByPillar', 'hiddenStems', 'monthCommand', 'rooting', 'strength', 'natalInteractions', 'gyeokguk', 'yongshin']
    .filter(key => facts.has(key)).map(key => facts.get(key).id);
  const has = names => visible.some(item => names.includes(item.tenGod)) || hidden.some(item => names.includes(item.tenGod));
  const rooted = names => visible.some(item => names.includes(item.tenGod)
    && hidden.some(root => root.stem === item.stem && root.factor > 0 && !(root.weakenedBy || []).length));
  return [...rules.map(([id, title, left, right, application]) => {
    const presence = has(left) && has(right);
    const exposedRooted = rooted(left) && rooted(right);
    const seasonal = [month.tenGod, ...(month.subUses || []).map(item => item.tenGod),
      ...(month.hidden || []).filter(item => item.layer === '정기').map(item => item.tenGod)]
      .some(name => left.includes(name) || right.includes(name));
    const relatedPositions = visible.filter(item => [...left, ...right].includes(item.tenGod)).map(item => item.position);
    const relationWarnings = Object.entries(natal).flatMap(([kind, rows]) => Array.isArray(rows)
      ? rows.filter(row => row.pillars?.some(position => relatedPositions.includes(position))).map(row => ({ kind, label: row.label })) : []);
    const timed = context.timeScope === 'dated-luck';
    const eligible = presence && exposedRooted && seasonal && strength.status === 'evaluated' && timed;
    return { id, title, status: !presence ? 'not-supported' : eligible ? 'candidate' : 'pending',
      established: false, references: refs, application,
      conditions: { bothGroupsPresent: presence, bothExposedAndRooted: exposedRooted, monthConnection: seasonal,
        strengthEvaluated: strength.status === 'evaluated', timeKnown: timed },
      counterEvidence: relationWarnings,
      missingConditions: [
        ...(!presence ? ['두 십성군의 확인 가능한 근거가 부족합니다.'] : []),
        ...(!exposedRooted ? ['양쪽 기운의 투출과 통근을 충분히 확인하지 못했습니다.'] : []),
        ...(!seasonal ? ['월령과 연결되는 근거가 부족합니다.'] : []),
        ...(!timed ? ['시주가 불확실해 전체 구조 판단을 보류합니다.'] : []),
        '생극의 유효성·청탁·위치별 힘·합화 여부를 통합한 전용 성립 판정은 제공하지 않습니다.',
      ],
      caution: '십성이 함께 있다는 사실과 구조의 성립은 다릅니다. 후보는 관찰 질문이며 능력이나 진로 판정이 아닙니다.',
    };
  }), { id: 'strength-useful', title: '강약과 용희신', status: get('yongshin')?.status === 'candidates' ? 'candidate' : 'pending',
    established: false, references: refs, application: '속도를 높이는 일과 도움·휴식을 확보하는 일을 균형 있게 살펴보기',
    conditions: { strengthEvaluated: strength.status === 'evaluated', singleFinal: false, heesinEvaluated: false },
    counterEvidence: [], missingConditions: ['승인 엔진은 단일 최종 용신과 독립 희신·기신을 확정하지 않습니다.'],
    caution: '오행의 개수로 강약을 재판정하거나 용신 후보를 확정한 직업으로 바꾸지 않습니다.' }];
}

export function curateNeoEducationCareers(learning) {
  const interest = learning.evidence.find(item => item.source === 'child-expression' && item.question === 'interest');
  const matches = interest ? NEO_EDUCATION_CAREER_CATALOG.filter(field => field.interests.includes(interest.value)) : [];
  // At least five different fields for exploration, while unsupported choices stay explicitly general.
  const diverse = ['language', 'science', 'design', 'society', 'engineering', 'sport', 'business'];
  const candidates = [...matches, ...diverse.map(id => NEO_EDUCATION_CAREER_CATALOG.find(field => field.id === id)), ...NEO_EDUCATION_CAREER_CATALOG]
    .filter((field, index, all) => all.findIndex(item => item.id === field.id) === index).slice(0, 5);
  return candidates.map(field => {
    const matched = matches.includes(field);
    return { id: `career.${field.id}`, fieldId: field.id, title: field.title,
      selectionBasis: matched ? 'child-interest' : 'general-exploration',
      reason: matched ? '아이가 표현한 관심과 연결해 먼저 체험해 볼 수 있는 분야입니다. 실제 활동의 반응으로 다시 살펴보세요.'
        : '개인 적합성을 판단할 근거가 부족해, 서로 다른 경험을 비교하기 위한 일반 탐색 예시로 제시합니다.',
      subjects: field.subjects, majors: field.majors, work: `${field.role}: ${field.work}`,
      practice: field.practice, ageActivity: neoEducationAgeActivity(field, learning.schoolStage), alternative: field.alternative,
      sourceIds: field.sourceIds, observationReferences: matched ? [interest.id] : [],
    };
  });
}

const themes = {
  정인: ['배움을 정리하는 시간', '흥미가 남는 자료 하나를 골라 자기 말로 설명해 보세요.'],
  편인: ['질문을 넓히는 시간', '익숙한 주제에 다른 질문을 붙이고 작은 탐색을 해 보세요.'],
  식신: ['만들며 익히는 시간', '작은 결과물 하나를 끝내고 즐거웠던 과정을 기록해 보세요.'],
  상관: ['표현을 다듬는 시간', '떠오른 생각에 근거를 붙여 서로 다른 방식으로 표현해 보세요.'],
  정재: ['꾸준함을 살피는 시간', '감당할 수 있는 작은 계획을 세우고 부담을 함께 확인해 보세요.'],
  편재: ['경험을 넓히는 시간', '새로운 활동 하나를 경험하고 계속할지 아이의 의견을 들어 보세요.'],
  정관: ['역할과 리듬을 세우는 시간', '함께 정한 약속을 지키되 필요한 조정을 대화해 보세요.'],
  편관: ['도전의 크기를 조절하는 시간', '큰 과제를 작은 단계로 나누고 도움을 청할 지점을 정해 보세요.'],
  비견: ['자기 선택을 연습하는 시간', '두 활동 중 하나를 직접 고르고 선택 이유를 이야기해 보세요.'],
  겁재: ['협력과 경계를 익히는 시간', '함께하는 활동에서 역할과 쉬는 시간을 미리 정해 보세요.'],
};
export function buildNeoEducationGrowthThemes(context, years = 5) {
  const count = Number.isInteger(years) ? Math.min(5, Math.max(3, years)) : 5;
  const annual = factMap(context).get('yearlyLuck');
  const start = new Date(context.asOf).getUTCFullYear();
  return Array.from({ length: count }, (_, index) => {
    const year = start + index;
    const row = context.timeScope === 'dated-luck' && annual?.value?.find(item => item.year === year);
    const theme = row && themes[row.stemTenGod];
    return { year, theme: theme?.[0] || ['관심을 관찰하기', '새로운 경험 만나기', '좋아하는 경험 이어가기', '선택을 비교하기', '변화를 돌아보기'][index],
      basis: theme ? 'traditional' : 'general-guidance', references: theme ? [annual.id] : ['editorial-guidance'],
      action: theme?.[1] || '한 가지 작은 활동을 시도하고 아이의 관심과 부담이 어떻게 달라지는지 함께 살펴보세요.',
      caution: theme ? '세운의 십성을 학습 주제로 풀어낸 전통적 제안입니다. 성적·합격이나 특정 사건을 예측하지 않습니다.'
        : '정밀한 시기 해석의 근거가 부족하므로 운세 예측 대신 매년 조정할 일반 성장 계획을 제시합니다.' };
  });
}

export function buildNeoEducationCuration(context, learning) {
  const careers = curateNeoEducationCareers(learning);
  return { interactions: analyzeNeoEducationInteractions(context), careerCandidates: careers,
    majorReferences: careers.map(item => ({ candidateId: item.id, majors: item.majors, sourceIds: ['careernet-majors'],
      note: '학과명은 탐색 예시입니다. 개설 여부·교육과정·입학 조건은 학교의 최신 공식 안내에서 확인하세요.' })),
    annualFortuneThemes: buildNeoEducationGrowthThemes(context), sourceReferences: NEO_EDUCATION_SOURCES };
}
