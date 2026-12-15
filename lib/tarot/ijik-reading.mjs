// Shared deterministic engine for the public career tarot reading.
/* ── 자리와 카드 신호 표 (tarot-ijik.html 에서 그대로 옮겨 왔다) ───────────── */
const POSITIONS = [
  {label:'지금 회사에 남을 때의 흐름', q:'현직을 유지하면 얻는 것과 소모되는 것은 무엇인가?'},
  {label:'이직의 문이 열리는 조건', q:'어떤 조건에서 새로운 자리가 나에게 맞는 선택이 될까?'},
  {label:'내가 진짜 바꾸고 싶은 것', q:'회사, 역할, 보상, 성장 중 무엇을 바꾸고 싶은가?'},
  {label:'옮겼을 때의 가까운 흐름', q:'이직 후 1~3개월 안에 먼저 겪을 변화는 무엇인가?'},
  {label:'지금 준비하면 열리는 시기', q:'언제 움직일 때 흐름을 살리고, 무엇을 먼저 준비해야 할까?'},
  {label:'이직 전 반드시 확인할 조건', q:'퇴사 전에 계약·보상·역할·팀에서 무엇을 확인해야 할까?'},
  {label:'최종 방향과 시기', q:'지금 이직할까, 현직을 유지할까, 준비 후 움직일까? 어느 시기 흐름이 맞을까?'},
];

const CARD_SIGNAL_BY_ID = {
  M00: { up: '바보는 아직 이름 붙지 않은 길을 향한 첫 숨을 비춥니다.', re: '바보의 역방향은 설렘보다 충동이 앞서지 않는지 묻습니다.' },
  M01: { up: '마법사는 이미 손안에 있는 도구를 현실의 성과로 바꾸는 힘을 보여줍니다.', re: '마법사의 역방향은 능력은 있으나 초점이 흩어진 상태를 비춥니다.' },
  M02: { up: '여사제는 조용한 직감과 보이지 않는 정보를 먼저 읽으라고 말합니다.', re: '여사제의 역방향은 감을 믿기 전에 사실을 다시 확인하라는 신호입니다.' },
  M03: { up: '여황제는 성장, 돌봄, 창작성이 살아나는 환경을 가리킵니다.', re: '여황제의 역방향은 너무 많이 주고도 정작 자신은 마르는 흐름을 경계합니다.' },
  M04: { up: '황제는 질서와 책임, 명확한 권한이 있는 자리를 비춥니다.', re: '황제의 역방향은 통제와 안정에 묶여 새 선택이 좁아진 상태를 보여줍니다.' },
  M05: { up: '교황은 배울 체계와 믿을 만한 기준을 통해 길이 열림을 알립니다.', re: '교황의 역방향은 남의 정답을 그대로 따를수록 자기 길이 흐려진다고 말합니다.' },
  M06: { up: '연인은 가치와 선택이 만나는 지점에서 일의 방향이 선명해짐을 보여줍니다.', re: '연인의 역방향은 마음과 조건이 서로 다른 말을 하고 있음을 비춥니다.' },
  M07: { up: '전차는 방향을 정하면 빠르게 움직일 수 있는 추진력을 줍니다.', re: '전차의 역방향은 속도보다 조향이 먼저라는 메시지를 전합니다.' },
  M08: { up: '힘은 조용한 끈기와 자기 신뢰가 다음 문을 연다고 말합니다.', re: '힘의 역방향은 버티는 힘이 소진으로 변하기 전에 회복이 필요함을 알립니다.' },
  M09: { up: '은둔자는 잠시 물러서서 자신의 기준을 정교하게 다듬는 시간을 비춥니다.', re: '은둔자의 역방향은 혼자만의 고민이 길어져 현실 확인이 늦어지는 흐름을 경계합니다.' },
  M10: { up: '운명의 수레바퀴는 흐름이 바뀌는 시점과 예상 밖의 기회를 가리킵니다.', re: '운명의 수레바퀴 역방향은 변화가 오더라도 준비 없는 선택은 반복을 만든다고 말합니다.' },
  M11: { up: '정의는 조건, 계약, 보상, 책임을 공정하게 따져야 함을 보여줍니다.', re: '정의의 역방향은 감정적 판단이나 불균형한 조건을 다시 살피라는 신호입니다.' },
  M14: { up: '절제는 급한 이동보다 균형 잡힌 전환이 길을 오래 지킨다고 말합니다.', re: '절제의 역방향은 일과 회복, 기대와 현실의 비율이 어긋났음을 비춥니다.' },
  M16: { up: '탑은 더는 유지하기 어려운 구조가 드러나며 새 기준이 필요함을 알립니다.', re: '탑의 역방향은 피하고 있던 변화가 작게라도 문을 두드리고 있음을 보여줍니다.' },
  M17: { up: '별은 멀리 보이는 가능성이 다시 마음의 방향을 밝혀주는 카드입니다.', re: '별의 역방향은 희망이 흐려졌을 때 작은 회복부터 다시 시작하라고 말합니다.' },
  M19: { up: '태양은 재능이 드러나고 인정받는 밝은 무대를 비춥니다.', re: '태양의 역방향은 보여지는 성취보다 실제 만족을 먼저 확인하라는 메시지입니다.' },
};

const JOB_CHANGE_READING_BY_POSITION = [
  {
    up: '현직에는 이미 익숙한 자원과 쌓아 온 신뢰가 있습니다. 다만 그 안정이 성장의 기반인지, 변화가 멈춘 대가인지 구분해야 다음 선택이 선명해집니다.',
    re: '지금 회사에서 얻는 것보다 닳는 것이 더 커졌습니다. 역할·보상·업무량 가운데 하나라도 실제로 바뀌는지가 이 자리에 남을 이유를 가르는 기준입니다.',
    actionUp: '현재 회사에서 지키고 싶은 것과 바꾸고 싶은 것을 각각 세 가지씩 적어보세요.',
    actionRe: '일에서 기운이 켜지는 순간과 꺼지는 순간을 각각 세 줄로 적어보세요.',
  },
  {
    up: '이직의 문은 막연한 탈출감보다 조건의 정합성에서 열립니다. 의사결정 방식, 역할의 경계, 성장 기회와 보상을 출근부터 퇴근까지 하루의 장면으로 구체화해 보세요.',
    re: '새 자리를 너무 아름답게 그리고 있습니다. 이대로 옮기면 같은 피로가 모양만 바꾸어 돌아옵니다. 회의량, 보고 방식, 성과 기준처럼 실제 하루를 바꾸는 조건을 먼저 물어야 합니다.',
    actionUp: '관심 직무 공고 세 개를 모아 공통 조건과 빠진 정보를 표시하세요.',
    actionRe: '관심 기업 한 곳의 직무 설명과 실제 후기를 나란히 읽어보세요.',
  },
  {
    up: '당신이 바꾸고 싶은 것은 회사 이름이 아니라 일하는 방식, 보상, 성장 속도 중 하나입니다. 그 하나가 달라지면 같은 일을 해도 마음이 살아납니다.',
    re: '일의 의미가 흐려진 채로 회사부터 바꾸려 하고 있습니다. 회사의 문제, 역할의 문제, 오래 돌보지 못한 마음의 문제가 한 덩어리로 엉켜 있어 답이 안 보이는 것입니다.',
    actionUp: '회사·역할·보상·성장 중 가장 먼저 바꾸고 싶은 한 가지를 문장으로 적으세요.',
    actionRe: '작은 교육, 사이드 프로젝트, 커뮤니티 참여 중 하나로 관심사를 다시 깨워보세요.',
  },
  {
    up: '옮긴 뒤 1~3개월은 새 역할과 조직의 리듬을 익히는 시간이 됩니다. 처음부터 증명하려 애쓰기보다 관찰하고 질문하며 신뢰를 쌓을 때 변화가 실제 성장으로 이어집니다.',
    re: '옮긴 뒤의 첫 석 달은 생각보다 버겁습니다. 지금의 불만 가운데 회사를 바꾸면 풀리는 것과 어디를 가도 따라오는 것이 섞여 있기 때문입니다.',
    actionUp: '이직 후 첫 90일 동안 익혀야 할 사람, 규칙, 업무 언어를 적어보세요.',
    actionRe: '현재 자리에서 바꿀 수 있는 것과 바꿀 수 없는 것을 두 칸으로 나눠 적으세요.',
  },
  {
    up: '시기는 큰 결심보다 준비의 밀도에서 드러납니다. 이력서는 완벽해진 뒤 쓰는 문서가 아니라, 쓰면서 내가 원하는 역할을 확인하는 지도입니다. 한 줄을 고칠 때마다 다음 자리가 또렷해집니다.',
    re: '움직여야 함을 알면서도 문 앞에서 멈춰 있습니다. 두려움, 정보 부족, 에너지 고갈 중 무엇이 시기를 늦추는지 이름 붙이면 다음 행동이 작아집니다.',
    actionUp: '오늘 프로필 한 줄을 고치거나 포트폴리오 한 항목을 정리하세요.',
    actionRe: '오늘은 이력서 파일을 열어 최근에 맡은 일 한 가지와 날짜를 고쳐 두세요.',
  },
  {
    up: '퇴사 전에 내려놓아야 할 것은 준비 자체가 아니라, 확인 없이도 괜찮을 것이라는 기대입니다. 계약·보상·역할·팀의 실체가 말과 문서에서 일치하는지 살펴야 합니다.',
    re: '익숙한 관계와 안정감이 새 자리의 조건을 보는 눈을 흐리고 있습니다. 생활비 여유와 입사 후 첫 90일에 요구받을 성과, 이 두 가지가 아직 비어 있습니다.',
    actionUp: '새 자리의 계약·보상·역할·팀에 물어볼 질문을 네 묶음으로 정리하세요.',
    actionRe: '아직 확인하지 못한 조건을 적고, 답을 받은 뒤에 퇴사일을 정하세요.',
  },
  {
    up: '움직일 수 있는 문이 열렸습니다. 앞의 여섯 장이 말한 준비를 하나씩 채울수록 문이 넓어집니다. 조건을 문서로 확인한 순간 이 카드의 힘이 그대로 당신 편이 됩니다.',
    re: '확신이 흔들리는 지금은 멈춰서 다시 재는 때입니다. 현직을 발판으로 회복과 정보 확인, 준비까지 마친 뒤 움직이면 같은 선택도 훨씬 단단해집니다.',
    actionUp: '30일 안에 직무 탐색, 이력서 정비, 조건 확인 일정을 캘린더에 올리세요.',
    actionRe: '이번 주에는 결론을 미루고 쉬는 일과 관찰, 조건을 확인하는 일만 진행하세요.',
  },
];

/* ── 이직 판정 (js/tarot-job-change-assessment.js 의 UMD 본문) ──────────── */
const MOVE_CARDS = new Set(['M00', 'M01', 'M07', 'M10', 'M16', 'M17', 'M19']);
const STAY_CARDS = new Set(['M04', 'M05', 'M08', 'M09', 'M11', 'M14']);
const TIMING_CARDS = {
  immediate: new Set(['M01', 'M07', 'M10', 'M19']),
  near: new Set(['M00', 'M03', 'M06', 'M16', 'M17']),
  later: new Set(['M02', 'M04', 'M05', 'M08', 'M09', 'M11', 'M14']),
};
const POSITION_WEIGHTS = [1, 1, 1, 2, 2, 1, 3];
const TIMING_POSITION_WEIGHTS = [2, 2, 3];

const TIMING_META = {
  immediate: {
    label: '지금~4주',
    within: '앞으로 4주 안에',
    summary: '카드의 바람이 이미 등을 밀고 있습니다. 작게 먼저 움직이는 사람이 문고리를 잡습니다.',
  },
  near: {
    label: '1~3개월',
    within: '앞으로 석 달 안에',
    summary: '문은 안개 뒤에 서 있습니다. 조건을 하나씩 적을 때마다 안개가 걷히고 선택지가 드러납니다.',
  },
  later: {
    label: '3~6개월',
    within: '3~6개월을 두고',
    summary: '씨앗이 흙 아래에서 뿌리를 내리는 때입니다. 지금 다진 기반의 깊이만큼 멀리 옮겨 갑니다.',
  },
  prepare: {
    label: '준비기',
    within: '준비를 마치는 대로',
    summary: '열쇠는 당신 손안에서 만들어지는 중입니다. 준비가 끝나는 날이 곧 움직이는 날입니다.',
  },
};

const DIRECTION_META = {
  move_open: {
    label: '이직 쪽으로 열림',
    summary: '일곱 장이 바깥쪽 문을 가리킵니다. 새로운 자리를 찾아 조건을 나란히 놓으면 손에 잡힙니다.',
  },
  stay_stable: {
    label: '현직 유지가 안정적',
    summary: '카드들이 지금 앉은 의자를 둘러싸고 있습니다. 자리를 지키며 역할과 보상을 조정하는 쪽이 이깁니다.',
  },
  prepare_conditionally: {
    label: '준비 후 판단',
    summary: '확인할 조건을 채운 다음 움직일 때 제대로 열리는 흐름입니다.',
  },
};

function getCardId(card) {
  return String(card && (card.id || card.cardId || card.code) || '').toUpperCase();
}

function isReversed(card) {
  if (!card) return false;
  return card.reversed === true
    || card.isReversed === true
    || card.orientation === 'reversed'
    || card.direction === 'reversed'
    || card.position === 'reversed';
}

function getTimingKey(card) {
  const id = getCardId(card);
  return Object.keys(TIMING_CARDS).find((key) => TIMING_CARDS[key].has(id)) || null;
}

function buildCurrentCompanyAdvice(directionKey, timingKey) {
  if (directionKey === 'move_open') {
    return `현재 회사는 이직 준비를 마치는 동안의 안전한 기반으로 활용하세요. ${TIMING_META[timingKey].within} 새 자리와 대화를 시작하고, 서면으로 조건을 받은 다음 퇴사를 말하세요.`;
  }
  if (directionKey === 'stay_stable') {
    return '현재 회사에 남는다면 단순히 버티기보다 역할·보상·업무량 중 조정할 항목을 하나 정해 협상하세요. 협상 뒤에도 달라지는 것이 없다면 그때가 떠날 때입니다.';
  }
  return '결론이 흐릿한 시기에는 현재 회사를 유지한 채 이력서·시장 정보·생활 여유를 정리하세요. 퇴사일은 확인할 조건이 채워진 다음에 정하세요.';
}

function buildCheckpoints(directionKey) {
  const common = [
    '계약 형태, 연봉·인센티브, 수습·복지 조건이 현재 조건과 어떻게 달라지는지 서면으로 확인하기',
    '실제 역할과 의사결정 권한, 보고 라인, 팀 분위기와 업무량을 입사 전 질문하기',
    '퇴사 시점과 생활비 여유, 입사 후 첫 90일의 기대치가 현실적으로 맞는지 점검하기',
  ];
  if (directionKey === 'stay_stable') {
    return [
      '현재 회사에서 역할·보상·업무량 중 무엇을 조정할 수 있는지 확인하기',
      '조정 요청의 답변과 실행 시점을 기록해 실제 변화가 있는지 살피기',
      '변화가 없을 때를 대비해 이력서와 시장 정보를 조용히 업데이트하기',
    ];
  }
  if (directionKey === 'prepare_conditionally') {
    return [
      '내가 바꾸려는 것이 회사인지, 역할·보상·성장 환경인지 한 문장으로 정리하기',
      '계약·보상·역할·팀에 관한 확인 질문과 원하는 답변의 기준을 미리 만들기',
      '퇴사 전 생활비 여유와 입사 후 첫 90일 계획을 숫자와 일정으로 점검하기',
    ];
  }
  return common;
}

function buildActions(directionKey, timingKey) {
  if (directionKey === 'stay_stable') {
    return [
      '1주차: 현재 회사에서 지키고 싶은 것과 바꾸고 싶은 것을 각각 세 가지씩 적기',
      '2~3주차: 역할·보상·업무량 중 한 가지를 근거와 함께 조정 요청하기',
      '4주차: 실제 변화가 있었는지 기록하고, 계속 남을 조건과 탐색할 조건을 나누기',
    ];
  }
  if (directionKey === 'prepare_conditionally') {
    return [
      '1주차: 이직 이유와 원하는 역할을 한 문장으로 정리하고 우선순위를 세우기',
      '2~3주차: 관심 있는 공고·업계·직무 정보를 비교하며 확인 질문을 모으기',
      '4주차: 이력서·포트폴리오와 생활 여유를 점검한 뒤 다음 지원 시점을 정하기',
    ];
  }
  const timingAction = timingKey === 'immediate'
    ? '관심 있는 자리의 정보를 빠르게 확인하고 작은 지원 또는 대화를 시작하기'
    : '관심 있는 자리의 조건을 비교하고 지원 준비를 현실적인 일정으로 나누기';
  return [
    `1주차: ${timingAction}`,
    '2~3주차: 계약·보상·역할·팀에 대한 확인 질문을 준비하고 주변의 실제 정보를 듣기',
    '4주차: 서면 조건과 생활 여유를 대조해 다음 단계로 갈지 멈출지 결정하기',
  ];
}

function assessJobChange(cards) {
  const safeCards = Array.isArray(cards) ? cards : [];
  let moveScore = 0;
  let stayScore = 0;
  let reversedCount = 0;

  safeCards.forEach((card, index) => {
    const weight = POSITION_WEIGHTS[index] || 1;
    const reversed = isReversed(card);
    if (reversed) reversedCount += 1;
    if (reversed) return;
    const id = getCardId(card);
    if (MOVE_CARDS.has(id)) moveScore += weight;
    if (STAY_CARDS.has(id)) stayScore += weight;
  });

  const finalCard = safeCards[6];
  const finalId = getCardId(finalCard);
  const finalReversed = isReversed(finalCard);
  let directionKey = 'prepare_conditionally';
  if (reversedCount < 4 && !finalReversed) {
    if (MOVE_CARDS.has(finalId) && moveScore >= stayScore) directionKey = 'move_open';
    else if (STAY_CARDS.has(finalId) && stayScore >= moveScore) directionKey = 'stay_stable';
    else if (moveScore >= stayScore + 3) directionKey = 'move_open';
    else if (stayScore >= moveScore + 3) directionKey = 'stay_stable';
  }

  const timingVotes = { immediate: 0, near: 0, later: 0, prepare: 0 };
  [3, 4, 6].forEach((positionIndex, voteIndex) => {
    const card = safeCards[positionIndex];
    const timingKey = getTimingKey(card);
    const weight = TIMING_POSITION_WEIGHTS[voteIndex];
    if (isReversed(card)) timingVotes.prepare += weight;
    else if (timingKey) timingVotes[timingKey] += weight;
    else timingVotes.prepare += weight;
  });
  if (reversedCount >= 4 || finalReversed) timingVotes.prepare += 10;

  const timingKey = Object.keys(timingVotes).sort((a, b) => {
    if (timingVotes[b] !== timingVotes[a]) return timingVotes[b] - timingVotes[a];
    return Object.keys(timingVotes).indexOf(b) - Object.keys(timingVotes).indexOf(a);
  })[0];

  return {
    timing: { key: timingKey, label: TIMING_META[timingKey].label, summary: TIMING_META[timingKey].summary },
    direction: { key: directionKey, label: DIRECTION_META[directionKey].label, summary: DIRECTION_META[directionKey].summary },
    currentCompany: buildCurrentCompanyAdvice(directionKey, timingKey),
    checkpoints: buildCheckpoints(directionKey),
    actions: buildActions(directionKey, timingKey),
  };
}

/** 일곱 장을 한 이야기로 잇는다 — 판정에 실제로 쓰인 카드(정방향 이동·유지 카드)와 첫·가운데·마지막 장만 말한다. */
function describeCardFlow(cards) {
  const nameOf = (card, index) => (card && (card.nameKr || card.name)) || `카드 ${index + 1}`;
  const placed = cards.map((card, index) => ({ name: nameOf(card, index), id: getCardId(card), reversed: isReversed(card) }));
  const [first, middle, last] = [placed[0], placed[3], placed[6]];
  if (!first || !middle || !last) return '';
  const names = (set) => placed.filter((card) => !card.reversed && set.has(card.id)).map((card) => card.name).join(', ');
  const moving = names(MOVE_CARDS);
  const staying = names(STAY_CARDS);
  const side = (card) => (card.reversed ? '안으로 잠긴 채' : '열린 채');
  const lines = [`이야기는 ${first.name} 카드가 ${side(first)} 시작해, 옮긴 뒤를 비추는 ${middle.name} 카드를 지나, ${last.name} 카드가 ${side(last)} 맺힙니다.`];
  if (moving && staying) lines.push(`앞으로 미는 카드는 ${moving}, 지금 자리를 붙드는 카드는 ${staying}입니다. 두 힘이 함께 나왔으니 떠날 이유와 남을 이유가 모두 진짜입니다.`);
  else if (moving) lines.push(`앞으로 미는 카드는 ${moving}입니다. 붙드는 카드가 열려 있지 않아 마음이 이미 다음 자리로 기울었습니다.`);
  else if (staying) lines.push(`지금 자리를 붙드는 카드는 ${staying}입니다. 쌓아 온 것을 먼저 거두라는 힘이 더 셉니다.`);
  else lines.push('앞으로 미는 카드도 붙드는 카드도 열려 있지 않습니다. 결론보다 준비가 먼저 움직여야 하는 배열입니다.');
  return lines.join(' ');
}

/* ── 리딩 본문과 AI 프롬프트 ─────────────────────────────────────────── */
function createLocalJobChangeReading(cards, assessment) {
  const resolvedAssessment = assessment || assessJobChange(cards);
  const sections = [];
  const actionItems = [];
  const reversedCount = cards.filter((card) => card && card.orientation === 'reversed').length;
  const flowText = reversedCount >= 4
    ? `일곱 장 가운데 ${reversedCount}장이 역방향입니다. 힘이 안으로 잠겨 있어서, 기준을 세우고 새는 힘을 막는 일이 먼저입니다.`
    : `일곱 장 가운데 ${cards.length - reversedCount}장이 정방향입니다. 힘이 바깥으로 열려 있어서, 고민을 준비로 바꾸는 만큼 다음 자리가 가까워집니다.`;

  sections.push(`✦ 일곱 장의 흐름\n${flowText} ${describeCardFlow(cards)}`);
  sections.unshift([
    '✦ 이번 리딩의 결론',
    `이직 흐름: ${resolvedAssessment.direction.label}`,
    `움직일 시기: ${resolvedAssessment.timing.label}`,
    `현직 유지: ${resolvedAssessment.currentCompany}`,
    `방향의 의미: ${resolvedAssessment.direction.summary}`,
    `시기의 의미: ${resolvedAssessment.timing.summary}`,
    '결정 전 확인할 조건:',
    ...(resolvedAssessment.checkpoints || []).map((item, index) => `${index + 1}. ${item}`),
  ].join('\n'));

  for (let i = 0; i < POSITIONS.length; i++) {
    const pos = POSITIONS[i];
    const card = cards[i] || {};
    const cardName = card.nameKr || card.name || `카드 ${i + 1}`;
    const isReversed = card.orientation === 'reversed';
    const directionLabel = isReversed ? '역방향' : '정방향';
    const cardSignal = CARD_SIGNAL_BY_ID[card.cardId] || {
      up: `${cardName} 카드는 손에 쥔 것을 실제로 써 보라고 말합니다.`,
      re: `${cardName} 카드는 같은 힘이 안에서 맴돌고 있다고 말합니다.`,
    };
    const entry = JOB_CHANGE_READING_BY_POSITION[i] || JOB_CHANGE_READING_BY_POSITION[0];
    const signal = isReversed ? cardSignal.re : cardSignal.up;
    const body = isReversed ? entry.re : entry.up;
    const action = isReversed ? entry.actionRe : entry.actionUp;
    actionItems.push(`${i + 1}. ${action}`);
    sections.push(`✦ 카드 ${i + 1} · ${pos.label}\n『${cardName} · ${directionLabel}』\n${pos.label} 자리에 ${cardName} 카드가 ${directionLabel}으로 놓였습니다. ${signal}\n${body}\n이렇게 하면 도움이 됩니다. ${action}`);
  }

  sections.push(`━━━━━━━━━━━━━━━━\n✦ 앞으로 30일의 선택 기준\n${(resolvedAssessment.actions || actionItems.slice(0, 3)).map((item, index) => `${index + 1}. ${item}`).join('\n')}\n\n오늘 하나만 골라 일정에 올리세요. 막연하던 고민이 그 순간부터 현실의 길로 바뀝니다.`);
  return sections.join('\n\n');
}

function compactIjikPromptText(value, fallback) {
  const raw = Array.isArray(value) ? value.map((item) => String(item || '').trim()).filter(Boolean).join(' / ') : String(value || '').trim();
  return raw.replace(/\s+/g, ' ').trim() || fallback || '아직 말로 다 드러나지 않은 흐름입니다.';
}

function buildIjikAiPromptText(cards, readingText, assessment) {
  const resolvedAssessment = assessment || assessJobChange(cards);
  const cardLines = (cards || []).map((card, index) => {
    const position = POSITIONS[index] || {};
    const cardName = card.nameKr || card.name || `카드 ${index + 1}`;
    const directionLabel = card.orientation === 'reversed' ? '역방향' : '정방향';
    const cardSignal = CARD_SIGNAL_BY_ID[card.cardId] || {};
    const signal = card.orientation === 'reversed' ? cardSignal.re : cardSignal.up;

    return [
      `${index + 1}. ${compactIjikPromptText(position.label, '일의 문턱')} · ${cardName} ${directionLabel}`,
      `이 카드가 여는 질문: ${compactIjikPromptText(position.q, '지금 내 일이 어디로 흐르는지 봅니다.')}`,
      `카드의 신호: ${compactIjikPromptText(signal, '이 카드는 지금의 선택을 다시 바라보게 합니다.')}`,
    ].join('\n');
  }).join('\n\n');

  return [
    '이직 운명의 카드에서 열린 아래 일곱 장을 바탕으로, 지금 내 일의 문턱이 어느 방향으로 기울어 있는지 더 깊게 봐주세요.',
    '커리어 타로 리더처럼 말해주세요. 단정적인 퇴사·합격 예언보다 남길 기준, 옮길 방향, 확인해야 할 조건, 앞으로 30일의 현실 행동을 중심으로 읽어주세요.',
    '',
    '일곱 장의 배열',
    cardLines || '아직 카드가 조용히 닫혀 있습니다.',
    '',
    '방금 열린 흐름',
    compactIjikPromptText(readingText, '일곱 장의 흐름이 아직 말로 정리되지 않았습니다.'),
    '',
    '이번 판정 요약',
    `이직 흐름: ${compactIjikPromptText(resolvedAssessment.direction && resolvedAssessment.direction.label, '준비 후 판단')}`,
    `움직일 시기: ${compactIjikPromptText(resolvedAssessment.timing && resolvedAssessment.timing.label, '준비기')}`,
    `현직 유지 조건: ${compactIjikPromptText(resolvedAssessment.currentCompany, '현재 회사를 유지하며 조건을 확인합니다.')}`,
    `결정 전 확인할 조건: ${compactIjikPromptText(resolvedAssessment.checkpoints, '계약·보상·역할·팀·생활 여유를 확인합니다.')}`,
    `앞으로 30일 행동: ${compactIjikPromptText(resolvedAssessment.actions, '이직 이유를 정리하고 정보를 확인합니다.')}`,
    '',
    '마지막에는 위의 시기, 이직 방향, 현직 유지 조건을 바탕으로 지금 남겨야 할 일의 기준 3가지, 옮겨도 좋은 신호 3가지, 아직 확인해야 할 조건 3가지를 조용히 정리해주세요.',
  ].join('\n');
}

/**
 * 라우트가 부르는 유일한 진입점. 카드 7장을 받아 판정·리딩·AI 프롬프트를 한 번에 만든다.
 */
export function buildIjikReading(cards) {
  const list = Array.isArray(cards) ? cards.slice(0, POSITIONS.length) : [];
  const assessment = assessJobChange(list);
  const reading = createLocalJobChangeReading(list, assessment);
  const aiPrompt = buildIjikAiPromptText(list, reading, assessment);
  return { assessment, reading, aiPrompt };
}

export { assessJobChange, getCardId, isReversed };
