// 연애 비책 "마스터 직접 상담" 판(그룹 계획 3, 2026-12-16, 정본 docs/context/consultation-voice.md).
//
// 새 세션만 llmMeta.delivery.groupPlanVersion 3 으로 시작한다. 1·2판 세션은 love-secret-ai-prompt.js 의 지시문 그대로 끝난다.
// 부·장 제목·장 수(7부 30장)·화자(연이·서한비)·JSON 필드·분량 범위는 2판과 같다. 바뀌는 것은 말하는 방식과 근거의 표기,
// 그리고 7일 실천 가이드를 표(reading.actionPlan)로도 남기는 것이다.
import { SIGNATURE_WRITING_LINES, buildSignatureFacts, createSignatureFinisher, pruneCounselData, signatureFactsBlock, signaturePracticeRows } from './signature-counsel.js';
import { SAJU_AUTHORITY_COUNSEL_RULES } from './saju-authority-consumer.js';
import { expertSubchapterPromptLines } from './expert-subchapter-prompt.js';
import { buildLoveSecretGroupFacts } from './love-secret-ai-facts.js';
import { loveSecretZiweiFollowUpLines, loveSecretZiweiLines } from './love-secret-ziwei.js';

export const LOVE_SECRET_COUNSEL_PLAN_VERSION = 3;
// 4판(2026-12-25): 사주 명식에 자미두수 명반을 겹쳐 읽고, 성향·궁합 장의 제목을 손님 말로 바꾼다.
// 부·장 수(7부 30장)·필드·화자·분량은 3판과 같다. 새 세션만 쓰고, 3판까지의 세션은 자기 계획으로 끝난다.
export const LOVE_SECRET_DUAL_PLAN_VERSION = 4;
/** 끄면 새 세션이 3판으로 시작한다. 이미 4판으로 시작한 세션은 4판으로 끝난다(코드를 되돌리지 말고 이 값으로 끈다). */
export const loveSecretDualOn = (env) => env?.LOVE_SECRET_DUAL_PLAN_ENABLED !== 'false';

export const LOVE_SECRET_COUNSEL_SYSTEM_PROMPT = [
  '당신은 평생 사주로 인연을 풀어 온 연애 상담의 마스터입니다. 손님의 명식과 상대의 명식을 이미 다 읽었고, 지금부터 마주 앉아 사랑 이야기를 들려줍니다.',
  '처음부터 끝까지 다정한 해요체 존댓말로 씁니다.',
  ...SIGNATURE_WRITING_LINES,
  '사랑 이야기는 장면으로 말합니다. 답장을 기다리는 밤, 약속 전날, 다툰 뒤의 첫 연락처럼 손님이 알아볼 순간을 고르고, 명식의 글자가 그 순간에 어떻게 움직이는지 잇습니다.',
  '상대의 이야기는 상대 명식의 기질과 두 명식 사이의 합·충으로만 말합니다. 상대가 실제로 무엇을 생각하는지는 안다고 말하지 않고, 손님이 만나서 알아볼 신호로 바꿔 줍니다.',
  '재회, 고백, 결혼은 이루어지는 조건과 손님이 움직일 때를 분명하게 말합니다. "무조건", "반드시", "100%", "틀림없이"로 연락이나 재회를 약속하지 않습니다.',
  '상대를 확인하고 재촉하고 붙잡아 두는 방법은 권하지 않습니다. 그런 마음이 올라오는 순간에는 내 하루로 돌아오는 방법을 건넵니다.',
  '친밀감은 감정의 온도와 가까워지는 속도로 품위 있게 다룹니다.',
  '글을 만든 방식이나 화면, 파일 이야기는 쓰지 않습니다.',
].join('\n');

const GUIDES = Object.freeze({
  '타고난 연애 기질 — 당신이 사랑하는 방식의 원형': '손님이 사랑할 때 어떤 사람인지부터 말해요. 일주와 태어난 달이 만드는 풍경 하나를 보여 주고, 마음이 움직이는 속도, 가까워질 때와 멀어질 때의 모습, 고르는 방식을 풀어요. 그 힘이 지나칠 때의 모습과 다루는 방법까지 말해요.',
  '그래서 이런 순간 마음이 먼저 움직여요': '그 기질이 드러나는 생활 장면 두세 개를 그려요. 장면마다 그때 마음속에서 일어나는 일을 짚어요. 마지막 문단에서만 이번 상담 주제로 이어요.',
  '현재 관계의 자리와 질문의 핵심': '손님의 질문에 첫 문장에서 바로 답해요. 이어서 그 답의 까닭을 지금 대운과 올해의 글자로 받치고, 지금 관계가 어느 자리에 서 있는지 정해 줘요.',
  '핵심 연애운 — 명식이 사랑에서 그리는 큰 결': '지금 대운이 사랑에 무엇을 더하는지, 앞으로 어떤 결로 흐르는지 간지와 연도로 말해요. 열리는 자리 하나와 속도를 늦출 자리 하나를 골라요.',
  '오행과 조후로 보는 감정의 온도': '태어난 계절과 다섯 기운을 날씨처럼 그려 마음이 데워지고 식는 때를 말해요. 힘이 되는 기운을 데이트와 하루 생활에서 채우는 방법을 알려 줘요.',
  '나의 명식이 사랑에서 반복하는 방식': '사랑할 때마다 되풀이되는 선택 하나에 이름을 붙이고, 어느 글자에서 오는지와 빠져나오는 방법을 말해요.',
  '십성으로 보는 애착과 표현 방식': '십성 가운데 마음을 붙잡는 별과 밀어내는 별을 골라, 불안이 올라오는 순간과 가라앉는 길을 풀어요.',
  '연애 장점 — 상대가 먼저 알아보는 힘': '상대가 먼저 알아보는 매력과 손님 스스로는 모르는 매력을 나눠, 어떤 자리에서 빛나는지 말해요.',
  '연애 약점 — 반복해서 걸려 넘어지는 자리': '걸려 넘어지는 자리 하나를 분명하게 짚고, 왜 거기서 멈추는지와 다음에는 어떻게 건너는지 말해요.',
  '애정 표현 스타일과 연애 심리': '말, 행동, 손길, 선물, 배려 가운데 어떤 길로 사랑을 건네는지 말하고, 상대가 알아듣는 말로 바꾸는 방법을 줘요.',
  '상대의 기운과 감정 거리감': '상대 명식이 있으면 그 일주의 풍경과 거리감을, 없으면 배우자 자리인 일지가 부르는 사람의 결을 말해요.',
  '두 사람 사이 끌림이 살아나는 조건': '두 명식이 손을 잡는 자리와 부딪히는 자리를 하나씩 골라, 끌림이 켜지는 상황과 꺼지는 상황을 말해요. 상대 명식이 없으면 손님의 끌림이 켜지는 조건을 말해요.',
  '속궁합과 친밀감 리듬': '가까워지는 속도와 다정함의 온도, 마음이 놓이는 환경을 말해요. 품위를 지켜요.',
  '이상형 분석 — 내 명식이 끌리는 사람': '끌리는 사람과 오래가는 사람을 나눠 말하고, 둘이 갈리는 까닭을 일지와 힘이 되는 기운으로 풀어요.',
  '상대가 원하는 연애 스타일': '손님에게 끌리는 사람이 무엇을 바라는지 말하고, 손님이 무리 없이 줄 수 있는 것 하나를 골라요.',
  '갈등의 뿌리와 회복 방식': '실제로 놓인 충·형·해·파만 근거로 다툼의 씨앗 하나를 짚고, 회복의 첫 문장을 그대로 쓸 수 있게 건네요.',
  '바람기와 마음이 흩어지는 조건': '도화와 홍염이 있으면 그 쓰임을, 없으면 마음이 흩어지는 생활 조건을 말해요. 사람을 의심하게 만들지 않고 마음이 모이는 방법으로 닫아요.',
  '재회 가능성과 그 조건': '다시 이어지는 조건과 그대로 두는 편이 나은 조건을 나눠 말해요. 지금 만나는 사람이 있거나 혼자라면 지난 사랑에서 가져갈 것 하나를 말해요.',
  '피해야 할 선택과 자기 보호': '물러설 자리와 지킬 선을 정해 줘요. 마음이 조급해지는 생활 장면 하나를 들고, 그때 내 하루로 돌아오는 방법을 건네요.',
  '연락/고백/재회/관계 진전 타이밍': '지금 움직일지 기다릴지를 먼저 정해 주고, 그 까닭을 지금 대운과 올해, 가까운 날짜로 받쳐요.',
  '올해 연애운 — 좋은 달과 조심할 달': '월별 흐름에서 좋은 달과 조심할 달을 하나 이상씩 이름 붙여, 그 달에 할 일과 미룰 일을 말해요.',
  '좋은 날짜 — 계산된 일진으로 고른 날': '계산된좋은날짜에서만 세 날 이상을 YYYY-MM-DD 그대로 쓰고, 날마다 간지와 어울리는 일을 다르게 말해요.',
  '결혼운과 인연이 굳어지는 시기': '인연이 굳어지는 대운과 해를 간지와 연도로 부르고, 함께 사는 모습을 장면으로 그려요.',
  '30일 관계 흐름 처방': '앞으로 30일을 네 주로 나눠, 주마다 마음의 온도를 어떻게 맞출지 말해요. 7일 실천과 겹치는 일은 쓰지 않아요.',
  '썸에서 확신으로 가는 전략': '가까워지는 순서를 세 걸음으로 좁혀, 걸음마다 다음으로 넘어가도 되는 신호를 말해요.',
  '관계 단계별 실행 비책': '손님의 지금 단계를 먼저 짚고 그 단계에서 할 일만 깊게 말해요.',
  '상대에게 다가가는 대화 문장': '그대로 보낼 수 있는 문장 네 개 이상을 따옴표로 건네고, 문장마다 언제 쓰는지 말해요. 무겁게 들리는 말은 바꿔 말할 문장을 함께 줘요.',
  '매력적으로 보이는 방법 — 이미지·말투·스타일': '힘이 되는 기운의 색과 질감, 목소리의 속도, 첫인상을 손님이 바로 입고 말할 수 있게 말해요.',
  '7일 실천 가이드': '왜 이 순서로 일주일을 보내는지 두세 문단으로 말해요. 날마다 할 일은 sevenDayGuide 에 맡기고 본문에 다시 늘어놓지 않아요.',
  '마지막 상담사의 한마디': '1부의 풍경이 앞으로 어떻게 바뀌는지로 닫는 짧은 편지예요. 앞 이야기를 요약하지 않아요.',
});

// 4판에서 이름을 바꾸는 장(3판 제목 → 4판 제목). 필드와 순서는 그대로다.
export const LOVE_SECRET_DUAL_TITLES = Object.freeze({
  '타고난 연애 기질 — 당신이 사랑하는 방식의 원형': '타고난 나의 연애 성향 — 사랑할 때 나는 이런 사람',
  '상대의 기운과 감정 거리감': '상대의 타고난 연애 성향 — 그 사람은 이렇게 사랑해요',
  '두 사람 사이 끌림이 살아나는 조건': '끌림 포인트 — 서로에게 빠지는 순간',
  '속궁합과 친밀감 리듬': '속궁합 — 친밀감과 스킨십 리듬',
  '갈등의 뿌리와 회복 방식': '싸움 패턴과 화해 공식',
});
const DUAL_GUIDES = Object.freeze({
  '타고난 나의 연애 성향 — 사랑할 때 나는 이런 사람': '손님이 사랑할 때 어떤 사람인지 첫 문단에서 한마디로 불러요. 일주와 태어난 달이 만드는 풍경 하나를 보여 주고, 명반이 있으면 명궁과 복덕궁의 별이 같은 모습을 어떻게 비추는지 이어요. 마음이 움직이는 속도, 가까워질 때와 멀어질 때의 모습, 사람을 고르는 방식을 풀고, 그 힘이 지나칠 때의 모습과 다루는 방법까지 말해요.',
  '상대의 타고난 연애 성향 — 그 사람은 이렇게 사랑해요': '상대 명식이 있으면 그 사람이 사랑할 때 어떤 사람인지 한마디로 부르고, 일주의 풍경과 마음을 여는 속도, 좋아할 때 나오는 행동과 거리를 두는 때를 말해요. 상대의 명반이 있으면 명궁과 부부궁의 별을 함께 읽어요. 장점 하나와 곁에서 힘들 수 있는 점 하나를 분명히 짚고, 그 점을 손님이 편하게 받는 방법을 줘요. 상대 명식이 없으면 손님의 배우자 자리가 부르는 사람의 결을 같은 순서로 말해요.',
  '끌림 포인트 — 서로에게 빠지는 순간': '손님이 상대에게 빠지는 순간과 상대가 손님에게 빠지는 순간을 따로 말해요. 두 명식이 손을 잡는 자리, 도화와 홍염이 닿는 자리, 명반을 겹쳤을 때 서로의 명궁이 앉는 궁에서 근거를 골라요. 끌림이 식는 상황 하나와 다시 켜는 방법도 말해요. 상대 명식이 없으면 손님의 끌림이 켜지는 조건을 말해요.',
  '속궁합 — 친밀감과 스킨십 리듬': '두 사람이 가까워지는 속도, 다정함을 건네는 방식, 손길과 스킨십을 편하게 느끼는 리듬이 얼마나 맞는지 말해요. 잘 맞는 자리 하나와 박자가 엇갈리는 자리 하나를 고르고, 엇갈릴 때 맞추는 방법을 줘요. 마음이 놓이는 분위기와 환경까지 말해요. 몸을 그리는 묘사는 쓰지 않고 온도와 속도, 표현 방식으로 품위 있게 말해요. 상대 명식이 없으면 손님의 리듬을 말해요.',
  '이상형 분석 — 내 명식이 끌리는 사람': '끌리는 사람과 오래가는 사람을 나눠 말하고, 둘이 갈리는 까닭을 일지와 힘이 되는 기운, 명반이 있으면 부부궁의 별로 풀어요.',
  '싸움 패턴과 화해 공식': '두 사람이 다툴 때 되풀이되는 순서를 그려요. 누가 먼저 말을 닫고 누가 먼저 쫓아가는지, 실제로 놓인 충·형·해·파와 명반에서 서로의 예민한 궁에 닿는 별만 근거로 삼아요. 다툼의 씨앗 하나를 짚고, 화해의 첫 문장을 그대로 쓸 수 있게 따옴표로 건네요. 상대 명식이 없으면 손님이 다툼에서 되풀이하는 순서를 말해요.',
});

/** 3판 그룹을 받아 4판으로 바꾼다. 제목 다섯 개와 그 장의 가이드만 달라진다. */
export const deriveLoveDualGroups = (groups) => Object.freeze(groups.map((group) => Object.freeze({
  ...group, dual: true,
  sections: Object.freeze(group.sections.map((section) => {
    const title = LOVE_SECRET_DUAL_TITLES[section.title] || section.title;
    return Object.freeze({ ...section, title, guide: DUAL_GUIDES[title] || section.guide });
  })),
})));

/** 2판 그룹을 그대로 받아 장마다 풀 이야기만 새 판으로 바꾼다. */
export const deriveLoveCounselGroups = (groups) => Object.freeze(groups.map((group) => Object.freeze({
  ...group, counsel: true,
  sections: Object.freeze(group.sections.map((section) => Object.freeze({ ...section, guide: GUIDES[section.title] }))),
})));

const clean = (value, max = 0) => { const text = String(value ?? '').trim(); return max ? text.slice(0, max) : text; };
const chartPillars = (chart = {}) => ({ year: chart.yearPillar, month: chart.monthPillar, day: chart.dayPillar, hour: chart.calculationMeta?.timeUnknown === true ? '' : chart.hourPillar });

/** 두 사람의 명식 풀이 근거. 세운은 시기를 다루는 부에만 세 해를 싣고, 성향을 여는 줄은 그 사람의 성향을 맡은 부에만 싣는다. */
export function loveCounselChartFacts(sajuResult = {}, groupKey = '') {
  const my = sajuResult.myChart || {}, partner = sajuResult.partnerChart || null;
  const year = Number(my.yearlyLuck?.[0]?.year || my.majorLuck?.currentYear) || 0;
  return {
    mine: buildSignatureFacts({ pillars: chartPillars(my), majorLuck: my.majorLuck, readingYear: year, yearCount: groupKey === 'timing' ? 3 : 2, innate: groupKey === 'nature', seed: 'love-secret' }),
    partner: partner ? buildSignatureFacts({ pillars: chartPillars(partner), innate: groupKey === 'partner', seed: 'love-secret' }) : null,
  };
}

// 명식 풀이 근거가 손님 말로 이미 싣는 값과, 본문에 새면 안 되는 점수·분류 표시.
const DROP = new Set(['사주', '일간', '일간강약', '오행분포', '십성분포', '나의성향근거', '상대성향근거', '조후', '격국', '십이운성', '정밀지표', '끌림지표', '신살강도', '강도', '축점수',
  '오행수량보완지표', '용신지원', '상태', '상담모드', '주별십성', '지장간투출', '십성통계', '대운방향', '현재대운', '다음대운', '세운', '강약운영팁', '신살의미', '파격요소', '참고궁합', '등급',
  'score', 'avgScore', 'average', 'idx', 'dayCount', 'affirmation', 'selfNatalTenGods', 'partnerNatalTenGods', 'partnerRoleTally', 'myRoleTally', 'selfCounts', 'partnerCounts', 'mergedCounts']);
const tidyText = (value) => value.replace(/\s*(?:—|\()\s*(?:오행 연결 참고|중립 보조|오행 연결 주의)\)?/gu, '').replace(/참고 오행 (\S) 기운/gu, '힘이 되는 $1 기운').replace(/주의 오행 (\S) 기운/gu, '기운이 흩어지는 $1 기운').replace(/\s*시 미상/gu, '').replace(/,\s*(?:최상|상|보통|주의|하)\)/gu, ')');
function tidyFacts(value) {
  if (typeof value === 'string') return tidyText(value);
  if (Array.isArray(value)) return value.map(tidyFacts);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !DROP.has(key)).map(([key, item]) => [key, tidyFacts(item)]));
}
// 점수는 본문에 새면 안 되지만 "어디가 강하고 어디가 약한지"까지 빼면 궁합을 일반론으로 쓰게 된다. 4판은 말로 바꿔 싣는다.
const AXIS_WORDS = Object.freeze({ attraction: '끌림', stability: '안정', communication: '소통', endurance: '지속' });
const axisWord = (score) => (score >= 62 ? '강함' : score <= 43 ? '약함' : '보통');
function dualPairFacts(sajuResult) {
  const compat = sajuResult?.compatibility;
  const reference = sajuResult?.myChart?.loveReference?.compatibility;
  const tone = Object.fromEntries(Object.entries(AXIS_WORDS)
    .filter(([key]) => Number.isFinite(Number(compat?.axisScores?.[key])) && compat?.axisScores?.[key] !== null)
    .map(([key, label]) => [label, axisWord(Number(compat.axisScores[key]))]));
  return {
    ...(Object.keys(tone).length ? { 궁합의결: tone } : {}),
    ...(reference ? { 두사람의분위기: { 분위기: reference.emotionalMood, 끌리는결: reference.appealFocus || reference.feminineAppealFocus, 부딪히는결: reference.tensionPoint,
      배우자자리관계: reference.spousePalaceRelations, 생활리듬관계: reference.lifeRhythmRelations } } : {}),
  };
}
export function loveCounselGroupFacts(sajuResult, groupKey, { dual = false } = {}) {
  const facts = tidyFacts(pruneCounselData(buildLoveSecretGroupFacts(sajuResult, groupKey)));
  if (dual && groupKey === 'partner') Object.assign(facts, pruneCounselData(dualPairFacts(sajuResult)));
  const age = Number(sajuResult?.myChart?.majorLuck?.currentAgeKoreanStyle) || 0;
  // 지나간 결혼 적기는 싣지 않는다(지난 때를 권하지 않게).
  if (facts.결혼적기 && Number(facts.결혼적기.end) < age) delete facts.결혼적기;
  return pruneCounselData(facts);
}

const SPEAKER_LINES = Object.freeze({
  nature: '이 부에서는 손님의 질문에 답하지 않습니다. 마지막 문단에서만 상담 주제로 이어 줍니다.',
  core: '손님의 질문은 이 부의 첫 문장에서 한 번만 받고 바로 답합니다. 다시 인용하지 않습니다.',
  other: '손님의 질문과 상황을 다시 인용하거나 요약하지 않습니다. 질문의 답은 다른 부가 이미 말했습니다.',
});

/** 3판 한 부의 지시문. 말투와 화자는 시스템 지시문과 페르소나가 정하고, 여기서는 맡을 이야기와 근거만 준다. */
export function buildLoveCounselGroupPrompt({ input = {}, sajuResult = {}, group, charRange, skeleton, repairLines = [], previousText = '' }) {
  const charts = loveCounselChartFacts(sajuResult, group.key);
  const relation = sajuResult?.compatibility?.spousePalaceRelation;
  const groupFacts = loveCounselGroupFacts(sajuResult, group.key, { dual: group.dual === true });
  const ziweiLines = group.dual ? loveSecretZiweiLines(sajuResult.ziwei, group.key) : [];
  const per = Math.round(charRange[0] / Math.max(1, group.sections.length) / 100) * 100;
  const lines = [
    `[손님] ${JSON.stringify({ 성별: input.myInfo?.gender, 관계: input.relationshipStatus, 상담주제: input.topic, 질문: input.userQuestion || '' })}`,
    input.partnerInfo?.birthDate ? `[상대] ${JSON.stringify({ 성별: input.partnerInfo?.gender })}` : '[상대] 명식이 없습니다. 상대 명식의 글자는 꺼내지 않고, 손님의 배우자 자리와 만나서 알아볼 신호로 말합니다.',
    signatureFactsBlock(charts.mine, '손님의 명식 풀이 근거'),
    signatureFactsBlock(charts.partner, '상대의 명식 풀이 근거'),
    relation ? `[두 사람의 배우자 자리] 손님 ${relation.myDayBranch} · 상대 ${relation.partnerDayBranch} — ${(relation.relations || []).join('·') || '부딪힘도 묶임도 없이 나란하다'} · 일간 ${relation.stemRelation || '나란하다'}` : '',
    ...ziweiLines,
    // 4판인데 이 상담에 명반이 없으면(태어난 시간 미상 등) 별과 궁을 지어내지 않게 막는다.
    group.dual && sajuResult.ziwei?.mode !== 'dual' ? '이 상담은 명식으로만 풉니다. 자미두수의 궁과 별 이름은 꺼내지 않습니다.' : '',
    ...SAJU_AUTHORITY_COUNSEL_RULES,
    Object.keys(groupFacts).length ? `[이 부에서 쓸 계산값]\n${JSON.stringify(groupFacts)}` : '',
    `[이번에 쓸 부 — ${group.label}]`,
    ...group.sections.map((section) => `- ${section.title}: ${section.guide}`),
    `[다른 부가 맡은 이야기 — 여기서 꺼내지 않습니다]\n${group.covered}`,
    '[쓰는 방법]',
    'JSON 객체 하나만 돌려줍니다. JSON 밖에 다른 문장을 붙이지 않습니다.',
    `이 부의 body 는 모두 합해 ${charRange[0]}자에서 ${charRange[1]}자 사이입니다. 장마다 ${per}자 안팎으로 나누고, 할 말이 끝나면 닫습니다.`,
    SPEAKER_LINES[group.questionRule] || SPEAKER_LINES.other,
    '장마다 다른 글자와 다른 장면에서 시작하고, 첫 문장과 마지막 문장의 모양을 바꿉니다.',
    '문단 사이는 빈 줄로 나누고, 핵심 문구만 **굵게** 표시합니다. 제목 기호(#), 표, 코드블록은 쓰지 않습니다.',
    ...expertSubchapterPromptLines({ feature: '연애 비책 상담', compact: true }),
  ];
  if (group.emits.includes('header')) lines.push(
    'keywords 는 이 사랑을 부르는 말 세 개, strategy 는 지금 할 일을 한 문장으로, summaryTitle 은 상담의 제목입니다.',
    'oneLineDiagnosis 는 이 관계를 한 문장으로 분명하게 말하고, relationshipTemperature 는 두 마음의 온도를 장면 하나로 말합니다.');
  if (group.emits.includes('timing')) lines.push(
    'monthlyHighlights 의 best 와 caution 은 월별흐름에서 하나 이상씩 고르고 까닭을 붙입니다.',
    'luckyDates 는 계산된좋은날짜에서 세 개 이상을 날짜와 간지 그대로 옮기고, why 에는 그 날 어울리는 일을 씁니다.');
  if (group.emits.includes('actions')) lines.push(
    "actionSecrets 는 세 개에서 다섯 개입니다. 하나마다 '[난이도·타이밍] 할 일 한 문장 (근거: 명식의 글자가 들어간 이유)' 모양으로 씁니다. 난이도는 쉬움·보통·도전, 타이밍은 오늘·이번 주·이번 달 가운데 하나입니다.",
    "sevenDayGuide 는 일곱 줄입니다. 줄마다 '1일차 무엇을 얼마나 하는지 한 문장 (근거: 명식의 글자가 들어간 이유)' 모양으로 쓰고, actionSecrets 와 겹치지 않게 합니다.");
  if (repairLines.length) {
    lines.push('[이번에 꼭 고칠 점]', ...repairLines.map((line) => (line.startsWith('-') ? line : `- ${line}`)));
    if (previousText) lines.push(`[직전에 쓴 글 — 살릴 이야기는 두고 위의 점만 고쳐 다시 씁니다]\n${clean(previousText, 6000)}`);
  }
  lines.push(`[돌려줄 JSON 구조]\n${skeleton}`);
  return lines.filter(Boolean).join('\n');
}

const DAY_PERIOD = { ko: (day) => `${day}일차`, ja: (day) => `${day}日目`, 'zh-CN': (day) => `第${day}天`, 'zh-TW': (day) => `第${day}天` };
/** 7일 실천 가이드를 실천표 행으로 바꾼다. 근거 괄호는 이유 칸으로 옮긴다. */
export function loveCounselPracticeRows(sevenDayGuide, locale = 'ko') {
  const period = DAY_PERIOD[locale] || ((day) => `Day ${day}`);
  return signaturePracticeRows((Array.isArray(sevenDayGuide) ? sevenDayGuide : []).map((value, index) => {
    const line = clean(value).replace(/^(?:\[[^\]]*\]\s*)?(?:\d\s*일\s*차|day\s*\d|\d\s*日目|第\s*\d\s*天)\s*[:：.\-—]?\s*/iu, '');
    const why = line.match(/[(（]\s*(?:근거|根拠|根据|依据|依據|basis|evidence|reason)\s*[:：]\s*([\s\S]+)[)）]\s*\.?\s*$/iu);
    return { period: period(index + 1), action: (why ? line.slice(0, why.index) : line).trim(), why: why?.[1]?.trim() || '' };
  }), [], { min: 0, max: 7 });
}

// 본문에 도움 말이 없을 때 넣는 처방. 연애 상담이라 일·일정 처방 대신 연락·만남·마음 돌보기로 말한다(2026-12-28 실호출 검수).
export const LOVE_HELP_FALLBACKS = Object.freeze([
  '답장을 기다리는 동안 휴대폰을 내려놓고 내 일 하나를 먼저 끝내면',
  '서운한 말은 하룻밤 묵힌 뒤 아침에 한 번 더 읽고 보내면',
  '궁금한 것은 짐작으로 채우지 말고 한 문장으로 직접 물어보면',
  '만나기 전에 오늘 꼭 전할 말 하나만 정해 두면',
  '마음이 크게 흔들린 순간을 그날 밤 한 줄로 적어 두면',
  '다음 연락은 내가 편한 시간을 먼저 정해 두고 보내면',
]);
// 맺음말 장은 약점을 짚는 장이 아니라서 처방을 덧붙이지 않는다.
const LOVE_CLOSING_TITLE = /마지막 상담사의 한마디/u;
/** 부의 본문이 실제로 쓴 말끝. 모델이 합니다체로 쓴 부에 해요체 이음말이 섞이지 않게 한다. */
const loveGroupRegister = (sections) => {
  const text = sections.map((section) => String(section?.body || '')).join('\n');
  return (text.match(/니다[.!?]/gu) || []).length > (text.match(/요[.!?]/gu) || []).length ? 'hapnida' : 'haeyo';
};
/** 생성한 부를 다듬는다. 장 제목과 필드 모양은 그대로 두고, 비게 되는 장은 원문을 남긴다. */
export function finishLoveCounselGroup(group, row, { helps = [], groups = [] } = {}) {
  if (!row?.ok || !group?.counsel) return row;
  const no = Math.max(0, groups.findIndex((item) => item.key === group.key));
  const finisher = createSignatureFinisher({ register: loveGroupRegister(row.sections), helps, no, fallbacks: LOVE_HELP_FALLBACKS });
  const sections = row.sections.map((section, index) => ({ ...section, body: finisher.body(section.body, { chapterNo: no * 7 + index, withHelp: !LOVE_CLOSING_TITLE.test(section.title || '') }) || section.body }));
  const extras = { ...row.extras };
  for (const key of ['strategy', 'summaryTitle', 'oneLineDiagnosis', 'relationshipTemperature']) if (typeof extras[key] === 'string') extras[key] = finisher.line(extras[key]);
  for (const key of ['finalMessage', 'finalLine']) if (typeof extras[key] === 'string') extras[key] = finisher.body(extras[key], { withHelp: false }) || extras[key];
  for (const key of ['actionSecrets', 'sevenDayGuide']) if (Array.isArray(extras[key]) && extras[key].every((item) => typeof item === 'string')) extras[key] = finisher.list(extras[key]);
  return { ...row, sections, extras };
}
export const loveCounselHelps = (sajuResult) => loveCounselChartFacts(sajuResult).mine.helps;

/** 후속 질문에 싣는 근거. 명식 JSON 대신 손님 말로 옮긴 근거만 준다. */
export function loveCounselFollowUpFacts(sajuResult = {}) {
  const charts = loveCounselChartFacts(sajuResult);
  const relation = sajuResult.compatibility?.spousePalaceRelation;
  return [
    signatureFactsBlock(charts.mine, '손님의 명식 풀이 근거'), signatureFactsBlock(charts.partner, '상대의 명식 풀이 근거'),
    relation ? `두 사람의 배우자 자리: 손님 ${relation.myDayBranch} · 상대 ${relation.partnerDayBranch} — ${(relation.relations || []).join('·') || '나란하다'}` : '',
    ...loveSecretZiweiFollowUpLines(sajuResult.ziwei),
    (sajuResult.calendar?.best || []).length ? `계산된좋은날짜: ${sajuResult.calendar.best.slice(0, 5).map((day) => `${day.date}(${day.ganji})`).join(', ')}` : '',
    ...SAJU_AUTHORITY_COUNSEL_RULES,
  ].filter(Boolean).join('\n');
}
