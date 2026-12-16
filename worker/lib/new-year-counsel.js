// 신년운세 "마스터 직접 상담" 판(구성 3판, 2026-12-16, 정본 docs/context/consultation-voice.md).
//
// 새 세션만 llmMeta.sectionPlanVersion 3 으로 시작한다. 1·2판 세션은 new-year-ai.js 의 지시문과 계산 표기 그대로 끝난다.
// 장 일곱 개·장 제목·분량 범위·소제목 계약(질문에 대한 답변, 월 · 간지 · 키워드, 여섯 분야, 올해 주의할 흐름)은 2판과 같다.
// 바뀌는 것은 말하는 방식과 근거의 표기, 그리고 올해의 실천을 표(llmMeta.actionPlan)로 남기는 것이다.
import { SIGNATURE_WRITING_LINES, buildSignatureFacts, createSignatureFinisher, signatureFactsBlock, signaturePracticeRows } from './signature-counsel.js';
import { SAJU_AUTHORITY_COUNSEL_RULES } from './saju-authority-consumer.js';

export const NEW_YEAR_COUNSEL_PLAN_VERSION = 3;
export const isNewYearCounselPlan = (version) => Number(version) >= NEW_YEAR_COUNSEL_PLAN_VERSION;

export const NEW_YEAR_COUNSEL_SYSTEM_PROMPT = [
  '당신은 한 해의 하늘을 먼저 읽고 내려온 명리의 마스터입니다. 손님의 명식과 올해의 열두 달을 이미 다 보았고, 지금부터 마주 앉아 새해 이야기를 들려줍니다.',
  '처음부터 끝까지 해라체 반말 한 가지로 씁니다(~다, ~해라, ~하자). 손님은 "너"라고 부릅니다. 존댓말을 섞지 않습니다.',
  ...SIGNATURE_WRITING_LINES,
  '올해 이야기는 달과 간지로 말합니다. "곧", "언젠가" 대신 "3월 신묘월"처럼 부르고, 그 달에 할 일과 미룰 일을 정해 줍니다.',
  '합은 손을 잡는 일, 충은 부딪쳐 자리가 바뀌는 일로 풉니다. 합이라고 모두 반갑고 충이라고 모두 사나운 것이 아니라, 그 글자가 이 사람에게 무엇을 가져오는지로 말합니다.',
  '몸 이야기는 잠, 쉼, 일정, 움직임 같은 생활의 말로만 합니다. 병 이름, 장기, 호르몬, 약은 꺼내지 않습니다.',
  '이직·투자·고백처럼 갈림길을 물으면 하나를 먼저 권하고, 그 길로 움직일 달과 걸음을 정해 줍니다.',
  '글을 만든 방식이나 화면, 파일 이야기는 쓰지 않습니다. 생년월일과 태어난 시각 숫자도 본문에 적지 않습니다.',
  '문단 사이는 빈 줄로 나누고 핵심 문구만 **굵게** 표시합니다. 제목 기호(#), 코드블록은 쓰지 않습니다.',
].join('\n');

const GUIDES = Object.freeze({
  nature: {
    perspective: '올해 이야기에 앞서 이 사람이 어떤 사람인지를 말한다.',
    items: [
      '첫 문장에서 이 사람을 그림 한 장면으로 부른다. 일주와 태어난 달이 만드는 풍경이 그 그림이다. 바로 다음 문장에서 그 뜻을 쉬운 말로 푼다.',
      '가장 센 십성과 격국이 일·사람·결정의 순간에 어떻게 드러나는지 생활 장면 두세 개로 그린다. 장면마다 그때 속마음에서 일어나는 일을 짚는다.',
      '그 힘이 지나칠 때의 모습을 하나 짚고, 어떻게 다루면 도움이 되는지 잇는다.',
      '마지막 한 문단에서만 이 기질이 올해의 글자와 만나는 자리를 예고한다.',
    ],
  },
  overview: {
    perspective: '올해의 큰 판을 정한다. 세운이 이 명식의 어디를 열고 어디를 흔드는지 말한다.',
    items: [
      '지금 대운의 간지와 나이를 부르고, 그 위에 올해의 간지가 얹혀 무엇이 움직이는지 한 번에 정해 말한다.',
      '세운이 가장 크게 건드리는 자리를 두 글자로 직접 부르고(예: 임과 병이 부딪힌다), 그 자리에서 일어나는 변화를 생활 장면으로 푼다.',
      '명식의 온도와 힘이 되는 기운이 올해 어떻게 채워지거나 비는지 말하고, 채우는 방법을 하나 건넨다.',
      '소제목 **학업·성장**을 굵게 쓰고 올해 무엇을 익히면 힘이 되는지, 몰아서 할 달과 쉴 달을 말한다.',
      '소제목 **올해 주의할 흐름과 나를 지키는 선택**을 굵게 쓰고 조심할 점을 셋 안으로 고른다. 하나마다 어느 글자에서 오는지, 생활에서 먼저 보이는 신호, 이렇게 하면 도움이 된다는 방법을 잇는다.',
    ],
  },
  money: {
    perspective: '올해 돈이 들어오는 길과 새는 자리를 가린다.',
    items: [
      '소제목 **재물·수입**을 굵게 쓰고, 정재와 편재가 명식 어디에 있는지로 이 사람이 돈을 버는 방식을 말한다.',
      '올해 돈이 움직이는 달과 지킬 달을 달력에서 골라 달 숫자와 간지로 부르고, 그 달에 할 일과 미룰 일을 정해 준다. 열두 달을 모두 훑지 않는다.',
      '돈이 새는 버릇 하나를 짚고 막는 방법을 잇는다. 종목이나 상품은 말하지 않는다.',
    ],
  },
  career: {
    perspective: '올해 일과 자리의 방향을 정한다.',
    items: [
      '소제목 **직업·이직**을 굵게 쓰고, 정관·편관과 식신·상관이 놓인 자리로 이 사람이 빛나는 일의 모양을 말한다.',
      '올해 자리가 움직이는 달 두세 개를 골라 달 숫자와 간지로 부르고, 꺼낼 일과 다질 일을 나눈다.',
      '옮길지 머물지 갈리는 조건을 이 사람이 바로 물어볼 수 있는 말 한두 마디로 바꿔 준다.',
    ],
  },
  romance: {
    perspective: '올해 곁에 남는 사람과 새로 오는 사람을 가린다.',
    items: [
      '소제목 **연애·재회**를 굵게 쓰고, 배우자 자리인 일지로 이 사람이 마음을 여는 방식을 말한다. 일지에 합이 드는 달과 충이 드는 달을 골라 가까워질 때와 말을 아낄 때를 정해 준다.',
      '소제목 **가족·관계**를 굵게 쓰고, 올해 힘이 되어 줄 사람의 결과 그 사람을 만나는 자리를 말한다.',
      '말이 앞서거나 돈이 섞여 틀어지는 자리 하나를 짚고, 되돌리는 첫 문장을 그대로 쓸 수 있게 건넨다.',
    ],
  },
  monthly: {
    perspective: '열두 달을 하나씩 부른다.',
    items: [
      '1월부터 12월까지 하나도 빠뜨리지 않고, 달마다 **{월}월 · {그 달의 간지} · {네 글자에서 여덟 글자 핵심 말}** 모양의 굵은 소제목으로 연다(예: **3월 · 신묘 · 손 내미는 달**). 간지는 [올해의 열두 달]에 적힌 그대로 쓴다.',
      '소제목 아래에는 그 달의 글자가 가져오는 일, 할 일 하나, 미룰 일 하나를 한 문단에 담는다. 달력의 "살아나는 자리"와 "아낄 자리"를 근거로 삼는다.',
      '핵심 말은 달마다 다르고, 첫 문장의 모양도 달마다 다르다. 12월까지 같은 깊이로 쓴다.',
    ],
  },
  health: {
    perspective: '올해의 몸과 마음, 그리고 하루의 리듬을 정한다.',
    items: [
      '소제목 **건강·멘탈**을 굵게 쓰고, 명식의 온도와 겉으로 드러난 오행으로 이 사람이 지칠 때의 모습과 되살아나는 방법을 말한다.',
      '몸과 마음을 챙길 달 두세 개를 골라 달 숫자와 간지로 부르고, 그 달에 비워 둘 것을 정해 준다.',
      '힘이 되는 기운을 생활로 들여오는 방법을 색, 방향, 시간, 하루 습관으로 나눠 건넨다.',
      '마지막 문단은 첫 장의 그림이 한 해 끝에 어떻게 바뀌는지로 닫고, 새해를 여는 한 줄로 끝낸다.',
    ],
  },
});
const COVERED = Object.freeze({
  nature: '질문의 답, 올해 세운의 풀이, 돈, 일, 사랑과 사람, 열두 달, 몸과 개운',
  overview: '타고난 성향과 생활 장면, 돈, 일, 사랑과 사람, 열두 달, 몸과 개운, 마무리 한 줄',
  money: '타고난 성향 총론, 질문의 답, 세운 총론, 일, 사랑과 사람, 열두 달 전체, 몸과 개운',
  career: '타고난 성향 총론, 질문의 답, 세운 총론, 돈, 사랑과 사람, 열두 달 전체, 몸과 개운',
  romance: '타고난 성향 총론, 질문의 답, 세운 총론, 돈, 일, 열두 달 전체, 몸과 개운',
  monthly: '타고난 성향 총론, 질문의 답, 세운 총론, 분야별 자세한 풀이, 개운, 마무리 한 줄',
  health: '타고난 성향 총론, 질문의 답, 세운 총론, 돈, 일, 사랑과 사람, 열두 달 전체',
});

/** 2판 장을 그대로 받아 풀 이야기만 새 판으로 바꾼다. 키·제목·분량·소제목 계약은 건드리지 않는다. */
export const deriveNewYearCounselSections = (sections) => Object.freeze(sections.map((section) => Object.freeze({
  ...section, planVersion: NEW_YEAR_COUNSEL_PLAN_VERSION, counsel: true, outline: GUIDES[section.key].items, perspective: GUIDES[section.key].perspective, covered: COVERED[section.key], rules: undefined,
})));

const rows = (value) => (Array.isArray(value) ? value : []);
const CLASH_KEYS = ['stemClashes', 'branchClashes', 'branchPunishments'];
/** 새 판의 달 판정. 힘이 되는 기운이 들어오는지와 원국과 실제로 부딪히는지만 본다. */
export function counselMonthFlow({ stemElement = '', branchElement = '', interactions = {}, useful = [] }) {
  const helped = [...new Set([stemElement, branchElement])].filter((element) => element && useful.includes(element));
  const clash = CLASH_KEYS.flatMap((key) => rows(interactions[key]))[0] || null;
  const place = rows(clash?.pillarLabels).find((label) => label && label !== '운') || '';
  const both = helped.length > 0 && Boolean(clash);
  const timing = both ? '정비' : helped.length ? '기회' : clash ? '주의' : '정비';
  const clashText = clash ? `${place ? `${place}와 ` : ''}${clash.label}이 일어나` : '';
  return {
    timing,
    level: timing === '기회' ? '강' : timing === '주의' ? '약' : '중',
    basis: both ? `힘이 되는 ${helped.join('·')} 기운이 들고 ${clashText} 자리가 바뀌는 달`
      : timing === '기회' ? `힘이 되는 ${helped.join('·')} 기운이 드는 달`
        : timing === '주의' ? `${clashText} 서두르지 않을수록 단단해지는 달` : '지금 있는 것을 다지는 달',
  };
}
export const counselJohuText = ({ season = '', type = '', useful = [] }) => {
  const temperature = { cold: '차가운', cool: '서늘한', warm: '따뜻한', hot: '뜨거운' }[type];
  const climate = temperature ? `${season ? `${season}에 태어난 ` : ''}${temperature} 명식입니다.` : '';
  return { climate, reading: [climate, useful.length ? `${useful.join('·')} 기운이 들어올 때 온도가 맞습니다.` : ''].filter(Boolean).join(' ') };
};

const KO_HANJA = Object.fromEntries([...'갑을병정무기경신임계'].map((ko, index) => [ko, [...'甲乙丙丁戊己庚辛壬癸'][index]]));
const KO_BRANCH_HANJA = Object.fromEntries([...'자축인묘진사오미신유술해'].map((ko, index) => [ko, [...'子丑寅卯辰巳午未申酉戌亥'][index]]));
const ganji = (pillar) => `${pillar}(${KO_HANJA[pillar?.[0]] || ''}${KO_BRANCH_HANJA[pillar?.[1]] || ''})`;
const AREA = { money: '돈', love: '사랑과 사람', career: '일', health: '몸' };
const areas = (domains, level) => Object.entries(AREA).filter(([key]) => domains?.[key]?.level === level).map(([, label]) => label).join(', ');

export function newYearCounselFacts(fortuneData = {}, { innate = false } = {}) {
  const saju = fortuneData.saju || {};
  const timeUnknown = fortuneData.calculationMeta?.timeUnknown === true || fortuneData.birthCalendar?.timeUnknown === true;
  return buildSignatureFacts({
    pillars: { year: saju.yearPillar, month: saju.monthPillar, day: saju.dayPillar, hour: timeUnknown ? '' : saju.hourPillar },
    majorLuck: fortuneData.majorLuck || null, readingYear: Number(fortuneData.targetYear?.year) || 0, yearCount: 1, innate, seed: 'new-year',
  });
}

/** 계산 확정값. 본문과 보강 지시가 같은 줄을 쓴다. 성향을 여는 줄(innate)은 성향 장에만 싣는다. */
export function newYearCounselFactLines(fortuneData = {}, options = {}) {
  const facts = newYearCounselFacts(fortuneData, options);
  const target = fortuneData.targetYear || {};
  const trigger = fortuneData.advancedSajuSummary?.daewoonSewoon?.annualEventTrigger;
  const touched = trigger && [trigger.heavenlyStem, trigger.earthlyBranch].find((line) => /충|합|반복/.test(line || ''));
  return [
    signatureFactsBlock(facts),
    target.pillar ? `- 올해의 간지는 ${target.year}년 ${ganji(target.pillar)}이고 일간에게는 ${target.tenGodToDayMaster}의 해다.` : '',
    touched ? `- 올해가 가장 크게 건드리는 자리: ${trigger.pillar} ${trigger.ganji} — ${touched.replace(/쉬움$/u, '쉽다')}` : '',
    rows(fortuneData.monthlyFlow).length ? '[올해의 열두 달]' : '',
    ...rows(fortuneData.monthlyFlow).map((row) => {
      const strong = areas(row.domains, '강'), weak = areas(row.domains, '약');
      const bond = /(.-. (?:합|충))/u.exec(row.relationToDayBranch || '')?.[1];
      return `- ${row.month}월 ${ganji(row.pillar)} · ${row.tenGod} · ${row.domains?.overall?.basis || row.timing}${bond ? ` · 배우자 자리와 ${bond}` : ''}${strong ? ` · 살아나는 자리: ${strong}` : ''}${weak ? ` · 아낄 자리: ${weak}` : ''}`;
    }),
  ].filter(Boolean);
}

const PRACTICE_MARK = '[[PRACTICE]]';
const QUESTION_TITLE = '질문에 대한 답변';
const firstLine = (text) => String(text || '').split('\n').map((line) => line.trim()).find((line) => line && !/^\*\*[^*]+\*\*$/u.test(line)) || '';

/** 3판 한 장의 지시문. 말투와 화자는 시스템 지시문과 페르소나가 정한다. */
export function buildNewYearCounselPrompt({ input = {}, fortuneData = {}, section, focusLabel = '', shinsalFacts = '', remedyFacts = '', priorSections = [] }) {
  const question = String(input.question || '').trim();
  const asked = question.length >= 2;
  const owner = asked && section.questionOwner === true;
  const answered = !owner && asked ? priorSections.find((row) => row.section?.questionOwner === true && row.text) : null;
  const openings = priorSections.map((row) => firstLine(row.text).slice(0, 120)).filter(Boolean);
  return [
    `신년운세 상담문 일곱 장 가운데 "${section.label}" 한 장만 씁니다. 다른 장의 이야기와 인사말은 쓰지 않습니다.`,
    `[손님] ${JSON.stringify({ 성별: { male: '남성', female: '여성' }[input.birthInfo?.gender], 상담연도: input.targetYear || input.year, 더깊게볼분야: focusLabel || undefined, 질문: owner ? question : undefined })}`,
    ...newYearCounselFactLines(fortuneData, { innate: section.key === 'nature' }),
    ...SAJU_AUTHORITY_COUNSEL_RULES,
    shinsalFacts,
    `[이 장이 맡는 자리] ${section.perspective}`,
    owner ? `맨 앞에 소제목 **${QUESTION_TITLE}**을 굵게 쓰고 첫 문장에서 바로 답합니다. 이어서 그 답을 지금 대운과 올해의 글자로 받치고, 움직일 달과 첫걸음을 정해 줍니다. 이 답을 마친 뒤 소제목 **${section.heading}** 한 줄을 굵게 쓰고 아래 이야기로 넘어갑니다.`
      : section.heading ? `첫 줄에 소제목 **${section.heading}** 한 줄을 굵게 쓰고 시작합니다.` : '',
    '[이 장에서 풀 이야기]',
    ...section.outline.map((item) => `- ${item}`),
    `[다른 장이 맡은 이야기 — 여기서 꺼내지 않습니다] ${section.covered}`,
    asked && !owner ? '손님의 질문과 사정을 다시 인용하거나 요약하지 않습니다. 답은 다른 장이 이미 말했습니다.' : '',
    remedyFacts ? `${remedyFacts}\n${section.key === 'health' ? '힘이 되는 기운을 생활로 들여오는 이야기에서' : '주의할 흐름의 방법에서'} 위 방법 가운데 한두 가지만 골라 씁니다.` : '',
    '[쓰는 방법]',
    `본문은 공백을 빼고 ${(section.targetMinChars || section.minChars).toLocaleString('ko-KR')}자에서 ${section.maxChars.toLocaleString('ko-KR')}자 사이입니다. 이야기마다 근거가 된 글자, 쉬운 뜻, 생활 장면, 할 일을 차례로 채우고, 할 말이 끝나면 닫습니다.`,
    '마지막 문장까지 완결해 끝냅니다.',
    section.key === 'health' ? [
      `본문을 모두 마친 뒤 맨 끝에 ${PRACTICE_MARK} 한 줄을 쓰고, 그 아래에 올해의 실천표를 다섯 줄 씁니다. 줄마다 "시기 | 할 일 | 이유" 모양입니다.`,
      '시기는 "1~2월"이나 "3월 신묘월"처럼 달로 적고 이른 때부터 차례로 둡니다. 할 일은 무엇을 얼마나 하는지 한 문장, 이유는 그 달이나 명식의 글자를 넣은 한 문장입니다. 줄마다 일, 돈, 사람, 몸처럼 다른 자리를 다룹니다.',
    ].join('\n') : '',
    answered ? `[다른 장이 이미 건넨 답 — 권하는 방향과 시기를 여기에 맞추고 문장은 되풀이하지 않습니다]\n${String(answered.text).split(`**${answered.section.heading}`)[0].slice(0, 2000)}` : '',
    openings.length ? `[이미 쓴 다른 장의 첫 문장 — 같은 문장, 같은 그림을 쓰지 않습니다]\n${openings.map((line) => `- ${line}`).join('\n')}` : '',
  ].filter(Boolean).join('\n');
}

/** 생성한 장을 다듬고 실천표를 떼어 낸다. 다듬어 비게 되면 원문을 남긴다. 열두 달은 달마다 할 일이 이미 있어 이음말을 넣지 않는다(withHelp). */
export function finishNewYearCounselText(text, { helps = [], no = 0, withHelp = true } = {}) {
  const source = String(text || '').replace(/\r\n/g, '\n');
  const at = source.search(/^[^\S\n]*(?:\*\*)?\[{1,2}\s*(?:PRACTICE|실천표)\s*\]{1,2}(?:\*\*)?[^\S\n]*$/imu);
  const tail = at < 0 ? [] : source.slice(at).split('\n').slice(1);
  const actionPlan = tail.filter((line) => line.includes('|')).map((line) => line.replace(/^\s*[-|]+\s*|\s*\|\s*$/gu, '').split('|').map((cell) => cell.trim()))
    .filter((cells) => cells.length >= 3 && cells[0] && !/^[-: ]+$/u.test(cells[1]) && cells[0] !== '시기')
    .map(([period, action, ...why]) => ({ period, action, why: why.join(' ').trim() }));
  const body = at < 0 ? source : [source.slice(0, at), ...tail.filter((line) => !line.includes('|'))].join('\n').trim();
  const finisher = createSignatureFinisher({ register: 'haera', helps, no });
  return { text: finisher.body(body, { withHelp }) || body, actionPlan: actionPlan.map((row) => ({ ...row, action: finisher.line(row.action), why: finisher.line(row.why) })).filter((row) => row.action) };
}

const FALLBACK = [
  ['career', '맡고 싶은 일 하나를 한 쪽짜리 글로 적어 먼저 꺼낸다.'],
  ['money', '들어오는 돈과 나가는 돈을 종이 한 장에 나란히 적는다.'],
  ['love', '미뤄 둔 약속 하나를 날짜까지 정해 잡는다.'],
  ['health', '잠드는 시각을 삼십 분 앞당기고 저녁 일정 하나를 비운다.'],
];
/** 올해의 실천표. 모델이 빠뜨린 줄은 계산된 달력에서 그 자리가 살아나는 달을 골라 채운다(한국어 상담만). */
export function newYearPracticeRows(modelRows, fortuneData = {}, locale = 'ko') {
  const taken = new Set();
  const fallback = locale !== 'ko' ? [] : FALLBACK.flatMap(([key, action]) => {
    const month = rows(fortuneData.monthlyFlow).find((row) => row.domains?.[key]?.level === '강' && !taken.has(row.month));
    if (!month) return [];
    taken.add(month.month);
    return [{ month: month.month, period: `${month.month}월 ${month.pillar}월`, action, why: `${month.domains[key].basis}이다.` }];
  }).sort((a, b) => a.month - b.month);
  return signaturePracticeRows(modelRows, fallback, { min: 4, max: 6 });
}
