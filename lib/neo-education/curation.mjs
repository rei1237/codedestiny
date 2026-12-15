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
      // A writing instruction for the model (prompt only, never part of a saved report): 2026-12-15 voice overhaul —
      // the old wording ("후보는 관찰 질문이며 … 판정이 아닙니다") came back as hedge sentences in the result.
      caution: '두 기운이 함께 있다는 데까지가 근거입니다. 구조가 성립했다고 쓰지 말고, 함께 있을 때 아이에게 보이는 모습과 도움이 되는 연습으로 풀어 주세요.',
    };
  }), { id: 'strength-useful', title: '강약과 용희신', status: get('yongshin')?.status === 'candidates' ? 'candidate' : 'pending',
    established: false, references: refs, application: '속도를 높이는 일과 도움·휴식을 확보하는 일을 균형 있게 살펴보기',
    conditions: { strengthEvaluated: strength.status === 'evaluated', singleFinal: false, heesinEvaluated: false },
    counterEvidence: [], missingConditions: ['승인 엔진은 단일 최종 용신과 독립 희신·기신을 확정하지 않습니다.'],
    caution: '강약은 저장된 판정을 그대로 쓰고, 힘이 되는 기운은 생활 습관과 환경으로 풀어 주세요. 오행 개수로 강약을 다시 판정하거나 한 기운을 직업으로 바꾸지 않습니다.' }];
}

// Card reasons. legacy (report v2·v3) keeps the original sentences byte for byte: an unsealed saved report is still
// checked by rebuilding its curation (validateNeoEducationReport), so those strings must never change.
const LEGACY_REASONS = Object.freeze({ matched: '아이가 표현한 관심과 연결해 먼저 체험해 볼 수 있는 분야입니다. 실제 활동의 반응으로 다시 살펴보세요.',
  general: '개인 적합성을 판단할 근거가 부족해, 서로 다른 경험을 비교하기 위한 일반 탐색 예시로 제시합니다.' });
// v4 (2026-12-15 counsellor voice): no disclaimer, and five cards never repeat a sentence (five variants each).
const MATCHED_REASONS = Object.freeze([
  '아이가 직접 고른 관심과 곧바로 맞닿은 분야예요. 첫 체험은 여기서 시작하세요.',
  '같은 관심을 다른 각도에서 이어 가는 분야예요. 첫 분야와 번갈아 겪어 보면 아이가 어느 쪽에 더 오래 머무는지 보입니다.',
  '관심의 뿌리는 같지만 일하는 장면은 꽤 다른 분야예요. 현장 영상이나 체험으로 그 차이를 보여 주세요.',
  '관심이 뻗어 나갈 수 있는 갈래 가운데 하나예요. 앞의 분야들과 견주어 보며 아이가 직접 고르게 해 주세요.',
  '좋아하는 마음이 가장 깊어질 수 있는 갈래예요. 한 가지를 오래 붙잡는 경험으로 이어 주세요.',
]);
const GENERAL_REASONS = Object.freeze([
  '관심 분야와 결이 다른 일을 하나 겪어 봐야 좋아하는 쪽이 또렷해집니다. 비교하려고 고른 분야예요.',
  '아직 겪어 보지 않은 분야에서 아이가 어떤 표정을 짓는지도 중요한 단서예요. 짧은 체험 하나면 충분합니다.',
  '전혀 다른 분야에서 뜻밖의 즐거움을 찾는 아이도 많아요. 부담 없는 활동으로 반응을 확인해 보세요.',
  '한 분야만 보면 비교할 기준이 없어요. 다른 일의 장면을 하나 더 보여 주면 아이 스스로 기준을 세웁니다.',
  '몸과 손을 쓰는 일, 사람을 만나는 일처럼 결이 다른 장면을 보여 주면 아이의 취향이 빨리 드러납니다.',
]);

// v4 stage tip: one sentence for the whole card list (the reader sees it once under the cards). Each card's own
// activity is the catalog practice. legacy keeps neoEducationAgeActivity (practice + the same stage sentence per card).
const STAGE_TIPS_V4 = Object.freeze({
  preschool: '놀이처럼 짧게 만나 보고, 잘했는지보다 다시 해 보고 싶은지를 물어봐 주세요.',
  'primary-lower': '한 번 함께 해 본 뒤에는 아이가 무엇을 했는지 직접 설명할 시간을 주세요.',
  'primary-upper': '같은 활동을 방법만 한 가지 바꿔 다시 해 보고, 무엇이 더 재미있었는지 적어 보게 해 주세요.',
  middle: '관심이 남는 분야는 관련 동아리와 책, 그 일을 하는 사람의 이야기로 넓혀 서로 견주어 보게 해 주세요.',
  high: '관심이 남는 분야는 관련 과목의 실제 수업 내용과 학과 교육과정을 공식 페이지에서 함께 비교해 보세요.',
  transition: '작은 프로젝트로 직접 겪어 본 경험과 공식 학과·직무 정보를 나란히 놓고 다음 선택을 정리해 보세요.',
});
export function neoEducationStageTip(stage) {
  if (!Object.hasOwn(STAGE_TIPS_V4, stage)) throw new Error('NEO_EDUCATION_STAGE_INVALID');
  return STAGE_TIPS_V4[stage];
}
export function curateNeoEducationCareers(learning, { legacy = false } = {}) {
  const interest = learning.evidence.find(item => item.source === 'child-expression' && item.question === 'interest');
  const matches = interest ? NEO_EDUCATION_CAREER_CATALOG.filter(field => field.interests.includes(interest.value)) : [];
  // At least five different fields for exploration, while unsupported choices stay explicitly general.
  const diverse = ['language', 'science', 'design', 'society', 'engineering', 'sport', 'business'];
  const candidates = [...matches, ...diverse.map(id => NEO_EDUCATION_CAREER_CATALOG.find(field => field.id === id)), ...NEO_EDUCATION_CAREER_CATALOG]
    .filter((field, index, all) => all.findIndex(item => item.id === field.id) === index).slice(0, 5);
  let matchedSeen = 0, generalSeen = 0;
  return candidates.map(field => {
    const matched = matches.includes(field);
    const reason = legacy ? LEGACY_REASONS[matched ? 'matched' : 'general']
      : matched ? MATCHED_REASONS[matchedSeen++ % MATCHED_REASONS.length]
        : GENERAL_REASONS[generalSeen++ % GENERAL_REASONS.length];
    return { id: `career.${field.id}`, fieldId: field.id, title: field.title,
      selectionBasis: matched ? 'child-interest' : 'general-exploration',
      reason,
      subjects: field.subjects, majors: field.majors, work: `${field.role}: ${field.work}`,
      practice: field.practice, ageActivity: legacy ? neoEducationAgeActivity(field, learning.schoolStage) : neoEducationStageTip(learning.schoolStage), alternative: field.alternative,
      sourceIds: field.sourceIds, observationReferences: matched ? [interest.id] : [],
    };
  });
}

// Annual themes. legacy (report v2·v3) keeps the original text byte for byte (see LEGACY_REASONS above).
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
// v4 (2026-12-15 counsellor voice, user: "떠오른 생각에 근거를 붙여 서로 다른 방식으로 표현해 보세요 같은 문장은 이상하다"):
// [그해의 주제, 이렇게 하면 도움이 돼요, 살필 점 — 그해 생기기 쉬운 어려움과 그때 도움이 되는 행동]. Each year's point is
// different; nothing here predicts grades, admission or events.
const THEMES_V4 = {
  정인: ['배운 것을 자기 것으로 다지는 해', '그날 배운 것 하나를 저녁에 3분 동안 가족에게 설명하게 해 주세요. 말로 정리하는 순간 지식이 오래 남습니다.',
    '받아들이는 힘이 커지는 만큼 스스로 해 보기 전에 답부터 찾으려 하기 쉬워요. 정답 확인은 아이가 먼저 시도한 다음으로 미뤄 주면 도움이 돼요.'],
  편인: ['질문이 깊고 넓어지는 해', '교과 밖에서 아이가 꽂힌 주제 하나를 한 달 동안 파고드는 탐구 노트를 만들어 주세요.',
    '관심이 이리저리 옮겨 다니며 시작만 하고 끝을 못 내기 쉬워요. 한 주제를 마무리하는 날짜를 함께 정해 두면 좋습니다.'],
  식신: ['만들면서 실력이 붙는 해', '실험 기록, 모형, 글 한 편처럼 끝까지 완성한 결과물을 매달 하나씩 쌓게 해 주세요.',
    '즐거운 일에만 머물러 싫은 과목을 미루기 쉬워요. 좋아하는 활동 앞에 짧은 기본 과제를 붙여 두면 리듬이 잡힙니다.'],
  상관: ['생각을 말과 글로 드러내는 해', '관심 주제로 짧은 발표나 글을 준비해 가족 앞에서 선보이게 해 주세요. 자기 생각에 근거를 대는 연습이 이 해의 핵심입니다.',
    '말이 날카로워지고 규칙에 반발하기 쉬운 때예요. 지적하기보다 "그렇게 생각한 근거가 뭐야?"라고 물어 주면 반발을 토론으로 바꾸는 데 도움이 돼요.'],
  정재: ['꾸준함이 성과로 쌓이는 해', '일주일 공부 계획표를 아이가 직접 짜고, 주말에 지킨 칸을 함께 세어 보세요.',
    '계획을 빡빡하게 세워 스스로 지치기 쉬워요. 하루에 한 칸은 비워 두는 여유 칸을 만들어 주면 도움이 돼요.'],
  편재: ['경험의 폭이 넓어지는 해', '체험 학습, 캠프, 견학처럼 새로운 현장을 한 학기에 두세 번 겪게 해 주세요.',
    '여러 가지를 벌여 놓고 정리가 안 되기 쉬워요. 경험마다 한 줄 소감을 남기면 무엇이 진짜 좋았는지 보입니다.'],
  정관: ['규칙과 책임감이 자라는 해', '학급이나 동아리에서 맡은 역할 하나를 끝까지 책임지는 경험을 응원해 주세요.',
    '잘하고 싶은 마음에 실수를 지나치게 두려워하기 쉬워요. 결과보다 약속을 지킨 과정을 먼저 칭찬해 주면 큰 도움이 돼요.'],
  편관: ['도전 앞에서 단단해지는 해', '조금 버거운 목표 하나를 정하고, 큰 과제를 주 단위의 작은 단계로 쪼개 주세요.',
    '부담이 한꺼번에 몰리면 쉽게 지쳐요. 도움을 청할 사람과 쉬는 날을 미리 정해 두면 버티는 데 도움이 돼요.'],
  비견: ['자기 방식을 세우는 해', '공부 방법이나 활동을 아이가 직접 고르게 하고, 고른 이유를 한 문장으로 말하게 해 주세요.',
    '고집이 세져 조언을 잘 듣지 않기 쉬워요. 지시 대신 선택지 두 개를 내밀면 스스로 고르며 받아들입니다.'],
  겁재: ['친구와 함께 자라는 해', '팀 프로젝트나 스터디처럼 또래와 함께 결과를 만드는 활동을 하나 마련해 주세요.',
    '친구와 비교하며 조급해지거나 역할 다툼이 생기기 쉬워요. 시작 전에 각자의 몫과 쉬는 시간을 정해 두면 협력에 도움이 돼요.'],
};
const GENERAL_V4 = [
  ['관심을 관찰하는 해', '아이가 시간 가는 줄 모르고 하는 활동을 한 달 동안 달력에 표시해 보세요.', '관찰이 평가처럼 느껴지면 아이가 숨기 시작해요. 기록은 칭찬할 거리를 찾는 데만 쓰면 도움이 돼요.'],
  ['새로운 경험을 만나는 해', '한 학기에 한 번은 해 보지 않은 분야의 체험을 골라 함께 가 보세요.', '낯선 활동은 첫날 반응이 시큰둥하기 쉬워요. 두세 번은 겪어 본 뒤에 계속할지 정하세요.'],
  ['좋아하는 경험을 이어 가는 해', '아이가 가장 좋아한 활동 하나를 한 학기 동안 꾸준히 이어 가게 해 주세요.', '좋아하는 일도 반복되면 지루해지는 때가 와요. 그때는 난도를 조금 올리거나 함께할 친구를 붙여 주면 도움이 돼요.'],
  ['선택을 비교해 보는 해', '두 가지 진로 활동을 나란히 경험하고 무엇이 더 즐거웠는지 표로 비교해 보세요.', '부모의 기대가 비교표에 섞이기 쉬워요. 표는 아이가 직접 채우게 해 주세요.'],
  ['한 해를 돌아보고 고르는 해', '연말에 한 해의 활동을 함께 돌아보고 내년에 이어 갈 것 하나를 고르세요.', '못한 것부터 꺼내면 아이가 위축돼요. 잘한 것 세 가지를 먼저 말해 주면 도움이 돼요.'],
];
export function buildNeoEducationGrowthThemes(context, years = 5, { legacy = false } = {}) {
  const count = Number.isInteger(years) ? Math.min(5, Math.max(3, years)) : 5;
  const annual = factMap(context).get('yearlyLuck');
  const start = new Date(context.asOf).getUTCFullYear();
  return Array.from({ length: count }, (_, index) => {
    const year = start + index;
    const row = context.timeScope === 'dated-luck' && annual?.value?.find(item => item.year === year);
    if (!legacy) {
      const theme = row && THEMES_V4[row.stemTenGod];
      const general = GENERAL_V4[index];
      return { year, label: theme ? `${row.pillar} · ${row.stemTenGod}` : '한 해 계획', theme: theme?.[0] || general[0],
        basis: theme ? 'traditional' : 'general-guidance', references: theme ? [annual.id] : ['editorial-guidance'],
        action: theme?.[1] || general[1], caution: theme?.[2] || general[2] };
    }
    const theme = row && themes[row.stemTenGod];
    return { year, theme: theme?.[0] || ['관심을 관찰하기', '새로운 경험 만나기', '좋아하는 경험 이어가기', '선택을 비교하기', '변화를 돌아보기'][index],
      basis: theme ? 'traditional' : 'general-guidance', references: theme ? [annual.id] : ['editorial-guidance'],
      action: theme?.[1] || '한 가지 작은 활동을 시도하고 아이의 관심과 부담이 어떻게 달라지는지 함께 살펴보세요.',
      caution: theme ? '세운의 십성을 학습 주제로 풀어낸 전통적 제안입니다. 성적·합격이나 특정 사건을 예측하지 않습니다.'
        : '정밀한 시기 해석의 근거가 부족하므로 운세 예측 대신 매년 조정할 일반 성장 계획을 제시합니다.' };
  });
}

/** legacy: the v2·v3 report wording (rebuilding an unsealed saved report). New reports use the v4 wording. */
export function buildNeoEducationCuration(context, learning, { legacy = false } = {}) {
  const careers = curateNeoEducationCareers(learning, { legacy });
  return { interactions: analyzeNeoEducationInteractions(context), careerCandidates: careers,
    majorReferences: careers.map(item => ({ candidateId: item.id, majors: item.majors, sourceIds: ['careernet-majors'],
      note: legacy ? '학과명은 탐색 예시입니다. 개설 여부·교육과정·입학 조건은 학교의 최신 공식 안내에서 확인하세요.'
        : '개설 학교와 교육과정, 입학 조건은 해마다 바뀌니 지원을 앞두고 학교 공식 안내에서 꼭 확인하세요.' })),
    annualFortuneThemes: buildNeoEducationGrowthThemes(context, 5, { legacy }), sourceReferences: NEO_EDUCATION_SOURCES };
}
