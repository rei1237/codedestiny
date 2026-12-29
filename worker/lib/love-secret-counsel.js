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
import { loveCharmFacts, loveElementKeys, lovePlaceFacts } from './love-secret-places.js';
import { HELP_BACKWARD, isActionSentence, isWeaknessSentence, sentencesOf, weaknessFollowUp } from '../../lib/consultation/weakness-help.mjs';

export const LOVE_SECRET_COUNSEL_PLAN_VERSION = 3;
// 4판(2026-12-25): 사주 명식에 자미두수 명반을 겹쳐 읽고, 성향·궁합 장의 제목을 손님 말로 바꾼다.
// 부·장 수(7부 30장)·필드·화자·분량은 3판과 같다. 새 세션만 쓰고, 3판까지의 세션은 자기 계획으로 끝난다.
export const LOVE_SECRET_DUAL_PLAN_VERSION = 4;
/** 끄면 새 세션이 3판으로 시작한다. 이미 4판으로 시작한 세션은 4판으로 끝난다(코드를 되돌리지 말고 이 값으로 끈다). */
export const loveSecretDualOn = (env) => env?.LOVE_SECRET_DUAL_PLAN_ENABLED !== 'false';
// 5판(2026-12-28): 궁합을 따로 한 부로 세우고(8부 34장), 상대의 평소 성격 장과 매력·만남 장소 장을 더한다.
// 7일 실천 가이드와 sevenDayGuide 출력은 5판에 없다. 새 세션만 쓰고, 4판까지의 세션은 자기 계획으로 끝난다.
export const LOVE_SECRET_COMPAT_PLAN_VERSION = 5;
/** 끄면 새 세션이 4판으로 시작한다. 이미 5판으로 시작한 세션은 5판으로 끝난다(코드를 되돌리지 말고 이 값으로 끈다). */
export const loveSecretCompatOn = (env) => env?.LOVE_SECRET_COMPAT_PLAN_ENABLED !== 'false';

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

// ─── 5판 ─────────────────────────────────────────────────────────────────────
const NO_PARTNER = '상대 명식이 없으면';
const COMPAT_GUIDES = Object.freeze({
  '상대의 타고난 성격 — 그 사람은 이런 사람': `상대 명식이 있으면 연애 이야기에 앞서 그 사람이 평소 어떤 사람인지부터 말해요. 첫 문단에서 한마디로 부르고, 일주와 태어난 달, 강한 기운과 눈에 띄는 십성으로 사람들 사이에 있을 때와 혼자 있을 때의 모습, 일과 돈을 대하는 태도, 스트레스를 받을 때 나오는 반응을 풀어요. 장점 둘과 곁에서 알아 두면 좋은 점 하나를 분명히 짚어요. 상대의 명반이 있으면 명궁의 별이 같은 모습을 어떻게 비추는지 이어요. 사랑할 때의 모습은 다음 장이 맡으니 여기서는 꺼내지 않아요. ${NO_PARTNER} 손님의 배우자 자리가 부르는 사람이 평소 어떤 성격인지 같은 순서로 말해요.`,
  '궁합 총평 — 두 사람이 만나면 생기는 일': `첫 문장에서 두 사람의 궁합을 한마디로 불러요. 이어서 두 일간이 서로에게 어떤 사이인지, 배우자 자리인 두 일지가 손을 잡는지 부딪히는지, 다섯 기운이 서로 모자란 곳을 채우는지 같은 곳에 겹치는지, 힘이 되는 기운을 누가 누구에게 건네는지를 차례로 풀어요. 끌림·안정·소통·지속 가운데 가장 강한 것 하나와 가장 손이 가는 것 하나를 골라 까닭을 말해요. 점수와 등급 이름은 쓰지 않고 말로 풀어요. ${NO_PARTNER} 손님과 잘 맞는 사람의 결을 같은 순서로 말해요.`,
  '성격 궁합 — 잘 맞는 점과 부딪히는 점': `두 사람의 성격이 맞물리는 자리 둘과 부딪히는 자리 둘을 골라요. 서로가 서로에게 어떤 십성으로 서는지와 실제로 놓인 합·충·형만 근거로 삼아요. 돈 쓰는 방식, 쉬는 방식, 연락 빈도, 결정하는 속도 가운데 근거가 있는 것만 생활 장면으로 그려요. 부딪히는 자리마다 맞추는 방법을 하나씩 줘요. 다툼이 번지는 순서와 화해의 말은 다른 부가 맡아요. ${NO_PARTNER} 손님과 성격이 잘 맞는 사람의 결과 부딪히기 쉬운 사람의 결을 말해요.`,
  '오래가는 궁합 — 함께 지내는 생활과 미래': `사귄 지 한 해가 지났을 때와 함께 살 때의 장면을 그려요. 오래갈수록 좋아지는 점 하나, 시간이 갈수록 닳는 점 하나, 두 사람이 지키면 좋은 약속 하나를 말해요. 두 사람의 대운이 같은 쪽을 보는 때와 엇갈리는 때를 계산값에 적힌 나이와 연도 그대로 불러요. 결혼 시기를 고르는 일은 다른 부가 맡아요. ${NO_PARTNER} 손님이 오래가는 사람과 함께 지내는 모습을 말해요.`,
  '사주로 찾는 나의 매력 — 색·스타일·말투·첫인상': '손님의 일간과 일주가 주는 첫인상을 한마디로 불러요. 도화와 홍염이 있으면 그 매력이 드러나는 자리를 말해요. 매력근거에 적힌 힘이 되는 기운의 색, 소재, 액세서리, 향을 적힌 그대로 써서 손님이 내일 바로 입고 뿌릴 수 있게 말해요. 목소리의 속도와 말버릇을 짚고, 사진과 첫 만남에서 살릴 점 하나와 덜어낼 점 하나를 골라요. 상대 명식이 있으면 그 사람 눈에 먼저 들어오는 점을 한 문단으로 말해요. 색과 향은 계산값에 없는 것을 새로 짓지 않아요.',
  '인연을 만나기 좋은 장소와 시간 — 방위·공간·분위기': '만남장소근거에 적힌 힘이 되는 기운의 방위와 공간으로 장소 유형을 셋 이상 고르고, 장소마다 손님에게 맞는 까닭을 말해요. 잘 맞는 시간대와 요일, 계절을 말하고, 피할 공간이 적혀 있으면 하나를 짚어요. 역마와 도화가 있으면 어떻게 쓰는지 말해요. 상대 명식이 있으면 두 사람이 함께 가면 편한 데이트 장소로, 없으면 새 인연을 만나기 쉬운 장소로 풀어요. 가게 이름이나 주소는 쓰지 않고 장소의 종류로만 말해요.',
  '30일 관계 흐름 처방': '앞으로 30일을 네 주로 나눠, 주마다 마음의 온도를 어떻게 맞출지 말해요.',
});
const COMPAT_TOPICS = Object.freeze({
  nature: '타고난 연애 기질(사랑하는 방식의 원형과 생활 장면)', core: '질문의 핵심과 전체 연애운', self: '나의 연애 반복 패턴·장단점',
  partner: '상대의 평소 성격·연애 성향·이상형', compat: '두 사람의 궁합(총평·끌림·성격 궁합·속궁합·오래가는 궁합)', risk: '갈등·바람기·재회',
  timing: '타이밍·좋은 날짜·결혼운', action: '실행 전략·매력·만남 장소와 마무리',
});
const COMPAT_ORDER = Object.freeze(['nature', 'core', 'self', 'partner', 'compat', 'risk', 'timing', 'action']);

/** 4판 그룹을 받아 5판(8부 34장)으로 바꾼다. 4판에 있던 장은 제목으로 찾아 필드를 그대로 쓴다 — 못 찾으면 로드에서 멈춘다. */
export function deriveLoveCompatGroups(groups) {
  const by = new Map(groups.map((group) => [group.key, group]));
  const keep = (key, title) => {
    const section = by.get(key)?.sections.find((item) => item.title === title);
    if (!section) throw new Error(`love-secret v5: missing section "${title}" in ${key}`);
    return Object.freeze({ ...section, guide: COMPAT_GUIDES[title] || section.guide });
  };
  const fresh = (title, field) => Object.freeze({ title, field, guide: COMPAT_GUIDES[title] });
  const sections = {
    partner: [fresh('상대의 타고난 성격 — 그 사람은 이런 사람', 'partnerCharacter'), keep('partner', '상대의 타고난 연애 성향 — 그 사람은 이렇게 사랑해요'),
      keep('partner', '상대가 원하는 연애 스타일'), keep('partner', '이상형 분석 — 내 명식이 끌리는 사람')],
    compat: [fresh('궁합 총평 — 두 사람이 만나면 생기는 일', 'compatOverview'), keep('partner', '끌림 포인트 — 서로에게 빠지는 순간'),
      fresh('성격 궁합 — 잘 맞는 점과 부딪히는 점', 'personalityCompat'), keep('partner', '속궁합 — 친밀감과 스킨십 리듬'),
      fresh('오래가는 궁합 — 함께 지내는 생활과 미래', 'longTermCompat')],
    timing: by.get('timing').sections.map((section) => keep('timing', section.title)),
    action: [keep('action', '썸에서 확신으로 가는 전략'), keep('action', '관계 단계별 실행 비책'), keep('action', '상대에게 다가가는 대화 문장'),
      fresh('사주로 찾는 나의 매력 — 색·스타일·말투·첫인상', 'charmPresentation'), fresh('인연을 만나기 좋은 장소와 시간 — 방위·공간·분위기', 'meetingPlaces'),
      keep('action', '마지막 상담사의 한마디')],
  };
  const labels = { partner: '상대는 어떤 사람인가', compat: '두 사람의 궁합', action: '썸 전략·대화·매력·만남' };
  const perspectives = { partner: '상대를 바라보는 시선 — 그 사람이 평소 어떤 사람이고 어떻게 사랑하는지를 봅니다.', compat: '둘을 함께 보는 시선 — 두 명식이 만나면 무엇이 생기는지를 봅니다.' };
  return Object.freeze(COMPAT_ORDER.map((key) => {
    const base = by.get(key === 'compat' ? 'partner' : key);
    return Object.freeze({
      ...base, key, v5: true,
      label: labels[key] || base.label,
      perspective: perspectives[key] || base.perspective,
      emits: key === 'compat' ? Object.freeze([]) : base.emits,
      covered: COMPAT_ORDER.filter((other) => other !== key).map((other) => COMPAT_TOPICS[other]).join('/'),
      sections: Object.freeze(sections[key] || base.sections),
    });
  }));
}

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
// ─── 5판 근거 ────────────────────────────────────────────────────────────────
const ELEMENT_LABEL = Object.freeze({ wood: '목', fire: '화', earth: '토', metal: '금', water: '수' });
// 명식 풀이 근거는 대운의 시작 나이만 싣는다. 끝 나이를 모델이 지어내지 않게 5판은 범위를 한 줄로 싣는다.
const luckSpan = (cycle) => (Number(cycle?.startAge) > 0 && Number(cycle?.endAge) > 0 && Number(cycle?.startYear) > 0 && Number(cycle?.endYear) > 0
  ? `${cycle.startAge}세~${cycle.endAge}세(${cycle.startYear}~${cycle.endYear})${cycle.pillar ? ` ${cycle.pillar} 대운` : ''}` : '');
function luckSpans(chart) {
  const current = chart?.majorLuck?.currentCycle;
  const next = current ? (chart.majorLuck.cycles || []).find((cycle) => Number(cycle?.startAge) === Number(current.endAge) + 1) : null;
  const spans = { 지금대운기간: luckSpan(current), 다음대운기간: luckSpan(next) };
  return Object.fromEntries(Object.entries(spans).filter(([, value]) => value));
}
const LOVE_SIGNALS = Object.freeze({ 도화살: 'dohwa', 홍염살: 'hongyeom', 화개살: 'hwagae', 역마살: 'yeokma' });
const loveSignals = (chart) => Object.entries(LOVE_SIGNALS)
  .filter(([name]) => chart?.shinsal?.byName?.[name]?.present === true || (chart?.shinsal?.byName?.[name]?.hits || []).length > 0).map(([, key]) => key);
/** 매력·장소 장의 근거. 힘이 되는 기운이 정해지지 않은 명식은 일간의 기운으로 싣는다. */
function compatActionFacts(sajuResult) {
  const my = sajuResult?.myChart || {};
  const label = clean(my.approvedSaju?.yongshinLabel || my.reference?.yongshinElementLabel, 20);
  const helpElements = loveElementKeys(label, my.reference?.yongshinElement);
  const elements = helpElements.length ? helpElements : loveElementKeys(my.reference?.dayElement);
  const signals = loveSignals(my);
  return {
    ...(helpElements.length ? { 힘이되는기운: label || helpElements.map((key) => ELEMENT_LABEL[key]).join('·') } : {}),
    매력근거: loveCharmFacts({ dayMaster: my.dayMaster, helpElements: elements, signals }),
    만남장소근거: lovePlaceFacts({ dayMaster: my.dayMaster, helpElements: elements, excessElement: my.reference?.dominantElement, signals, withPartner: Boolean(sajuResult?.partnerChart) }),
  };
}
/** 상대의 평소 성격 장의 근거. 십성 성향은 [상대의 명식 풀이 근거]가 싣는다. */
function compatPartnerFacts(sajuResult) {
  const partner = sajuResult?.partnerChart;
  if (!partner) return {};
  const reference = partner.reference || {};
  return { 상대의성격근거: { 일주: partner.dayPillar, 월주: partner.monthPillar, 강한기운: reference.dominantElementLabel, 모자란기운: reference.deficientElementLabel,
    눈에띄는십성: reference.dominantTenGod, 일간의힘: typeof partner.strength === 'string' ? partner.strength : '' } };
}
const pairRow = (row) => `손님 ${row.selfPillar} ${row.selfBranch} · 상대 ${row.partnerPillar} ${row.partnerBranch} — ${row.type}`;
/** 궁합 부의 근거. 점수는 싣지 않고, 계산이 말한 문장과 실제로 놓인 관계만 싣는다. */
function compatPairFacts(sajuResult) {
  const compat = sajuResult?.compatibility;
  if (!compat || !sajuResult?.partnerChart) return luckSpans(sajuResult?.myChart);
  const support = compat.yongshinSupport || {};
  const give = (side, from, to) => (!side?.countHintElement ? ''
    : side.supplied ? `${from}의 명식에 ${to}에게 모자란 ${side.countHintElement} 기운이 ${side.suppliedCount}자리 있어 채워 준다`
      : `${from}의 명식에는 ${to}에게 모자란 ${side.countHintElement} 기운이 많지 않다`);
  const pile = (side, who) => (side?.amplified && side.countExcessElement ? `함께 있으면 ${who}에게 이미 많은 ${side.countExcessElement} 기운이 더 짙어진다` : '');
  const relations = Array.isArray(compat.branchRelations?.relations) ? compat.branchRelations.relations : [];
  return {
    궁합총평: { 한마디: compat.summary, 끌림: compat.attractionPattern, 부딪힘: compat.conflictPattern, 안정: compat.stability },
    힘이되는기운주고받음: [give(support.self, '상대', '손님'), give(support.partner, '손님', '상대'), pile(support.self, '손님'), pile(support.partner, '상대')].filter(Boolean),
    손잡는자리: relations.filter((row) => row.polarity === 'support').map(pairRow),
    부딪히는자리: relations.filter((row) => row.polarity === 'tension').map(pairRow),
    손님의대운: luckSpans(sajuResult.myChart), 상대의대운: luckSpans(sajuResult.partnerChart),
  };
}
function compatGroupFacts(sajuResult, groupKey) {
  const facts = tidyFacts(pruneCounselData(buildLoveSecretGroupFacts(sajuResult, groupKey === 'compat' ? 'partner' : groupKey)));
  if (groupKey === 'partner') { delete facts.궁합; Object.assign(facts, compatPartnerFacts(sajuResult)); }
  if (groupKey === 'compat') { delete facts.상대명식; Object.assign(facts, dualPairFacts(sajuResult), compatPairFacts(sajuResult)); }
  if (groupKey === 'core' || groupKey === 'timing') Object.assign(facts, luckSpans(sajuResult?.myChart));
  // 개운법은 일간의 기운으로 고른 값이라 힘이 되는 기운으로 고른 매력·장소 근거와 색이 엇갈린다. 5판 실행 부는 한 기준만 싣는다.
  if (groupKey === 'action') { delete facts.개운법; Object.assign(facts, compatActionFacts(sajuResult)); }
  return facts;
}

export function loveCounselGroupFacts(sajuResult, groupKey, { dual = false, v5 = false } = {}) {
  const facts = v5 ? compatGroupFacts(sajuResult, groupKey) : tidyFacts(pruneCounselData(buildLoveSecretGroupFacts(sajuResult, groupKey)));
  if (!v5 && dual && groupKey === 'partner') Object.assign(facts, pruneCounselData(dualPairFacts(sajuResult)));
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

// 5판 지시. 2026-12-28 실호출 검수에서 나온 말끝 섞임·호칭 바뀜·지어낸 대운 범위·문맥 없는 구호를 막는다.
const V5_LINES = Object.freeze([
  '모든 문장을 "~해요", "~예요", "~이에요", "~돼요", "~거예요"로 끝냅니다. "~합니다", "~입니다", "~됩니다", "~습니다"로 끝나는 문장은 쓰지 않습니다.',
  '손님을 부르는 말은 "손님" 하나만 씁니다. "당신", "그대", 이름으로 바꿔 부르지 않습니다.',
  '대운의 나이와 연도는 계산값과 명식 풀이 근거에 적힌 숫자 그대로만 씁니다. 적히지 않은 나이 범위와 연도는 만들지 않습니다.',
  '앞뒤 이야기와 이어지지 않는 구호나 격언은 끼우지 않습니다. 마음을 돈이나 빚에 빗대지 않습니다.',
  '약점이나 조심할 점을 짚으면 바로 다음 문장에 그 장면에서 손님이 할 행동 하나를 "(무엇을 어떻게) 하면 도움이 돼요" 꼴로 씁니다. 행동이 빠진 "이렇게 하면 도움이 돼요"만 따로 쓰지 않습니다.',
]);
const V5_GROUP_LINES = Object.freeze({
  core: '첫 장의 첫 문장은 손님의 질문에 "해도 돼요" 또는 "지금은 아니에요"처럼 되는지 안 되는지부터 말합니다. 조건과 까닭은 그다음 문장에 붙입니다.',
  compat: '이 부는 장마다 1,200자 이상으로 넉넉히 씁니다. 두 사람의 글자를 나란히 놓고 손님이 겪을 장면으로 풉니다. 상대 명식이 없으면 장을 건너뛰지 않고 손님과 잘 맞는 사람의 결로 바꿔 씁니다.',
  action: '매력근거와 만남장소근거의 색·소재·향·방위·장소는 손님에게 힘이 되는 기운으로 고른 값입니다. 적힌 그대로 쓰고 다른 색이나 방위를 더하지 않습니다.',
});

/** 3판 한 부의 지시문. 말투와 화자는 시스템 지시문과 페르소나가 정하고, 여기서는 맡을 이야기와 근거만 준다. */
export function buildLoveCounselGroupPrompt({ input = {}, sajuResult = {}, group, charRange, skeleton, repairLines = [], previousText = '' }) {
  const charts = loveCounselChartFacts(sajuResult, group.key);
  const relation = sajuResult?.compatibility?.spousePalaceRelation;
  const v5 = group.v5 === true;
  const groupFacts = loveCounselGroupFacts(sajuResult, group.key, { dual: group.dual === true, v5 });
  const ziweiLines = group.dual ? loveSecretZiweiLines(sajuResult.ziwei, group.key, v5 ? { split: true } : undefined) : [];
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
    ...(v5 ? [...V5_LINES, V5_GROUP_LINES[group.key] || ''] : []),
  ];
  if (group.emits.includes('header')) lines.push(
    'keywords 는 이 사랑을 부르는 말 세 개, strategy 는 지금 할 일을 한 문장으로, summaryTitle 은 상담의 제목입니다.',
    'oneLineDiagnosis 는 이 관계를 한 문장으로 분명하게 말하고, relationshipTemperature 는 두 마음의 온도를 장면 하나로 말합니다.');
  if (group.emits.includes('timing')) lines.push(
    'monthlyHighlights 의 best 와 caution 은 월별흐름에서 하나 이상씩 고르고 까닭을 붙입니다.',
    'luckyDates 는 계산된좋은날짜에서 세 개 이상을 날짜와 간지 그대로 옮기고, why 에는 그 날 어울리는 일을 씁니다.');
  if (group.emits.includes('actions')) lines.push(
    "actionSecrets 는 세 개에서 다섯 개입니다. 하나마다 '[난이도·타이밍] 할 일 한 문장 (근거: 명식의 글자가 들어간 이유)' 모양으로 씁니다. 난이도는 쉬움·보통·도전, 타이밍은 오늘·이번 주·이번 달 가운데 하나입니다.");
  // 5판은 7일 실천 가이드를 내지 않는다.
  if (group.emits.includes('actions') && !v5 && !group.adviceKey) lines.push(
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
// 5판의 처방. 장마다 그 장의 주제에 맞는 문장 하나만 두어, 부를 따로 생성해도 한 결과에 같은 문장이 두 번 나오지 않는다(2026-12-28 실호출 검수:
// 부마다 같은 처방이 되풀이되고 주제와 무관한 장·문단 가운데에 끼었다). 약점이나 마찰을 풀이하는 장만 싣는다 —
// 상대 성격·이상형·끌림·날짜·전략·매력·장소·맺음말 장은 처방을 덧붙이지 않는다.
export const LOVE_V5_HELP_POOL = Object.freeze({
  natureArchetype: '마음이 먼저 움직인 날에는 그 까닭을 한 줄로 적어 두면',
  userLovePattern: '같은 선택이 다시 나오려는 순간에는 답을 하루 미루고 다음 날 다시 정하면',
  tenGodsAttachmentPattern: '불안이 올라오는 밤에는 연락하기 전에 그 마음을 메모에 먼저 적어 두면',
  loveWeaknesses: '걸려 넘어지던 자리에서는 하고 싶은 말을 한 문장으로 줄여 먼저 건네면',
  personalityCompat: '부딪히는 자리에서는 누가 맞는지 가리기 전에 바라는 것 하나만 먼저 말하면',
  johuIntimacyRhythm: '박자가 엇갈리는 날에는 오늘 편한 거리를 말로 먼저 알려 주면',
  longTermCompat: '한 달에 한 번 고마웠던 일과 아쉬웠던 일을 하나씩 꺼내 나누면',
  conflictPattern: '다툼이 커지려 할 때는 삼십 분 쉬고 다시 이야기하자고 먼저 말하면',
  wanderingRisk: '마음이 흩어지는 주에는 꼭 지킬 약속 하나를 달력에 먼저 적어 두면',
  reunionPossibility: '다시 연락하고 싶은 날에는 보내기 전에 바라는 것 한 가지를 먼저 적어 보면',
  selfProtectionBoundary: '마음이 조급해지는 날에는 답장을 저녁으로 미루고 내 일과부터 마치면',
  yearlyLoveFlow: '조심할 달에는 큰 결정을 한 주 미루고 안부만 가볍게 건네면',
});
const HEADING_ONLY = /^\s*(?:\*\*[^*\n]+\*\*|#{1,6}\s[^\n]+)\s*$/u;
const isProse = (row) => row.trim() && !HEADING_ONLY.test(row) && !row.includes('|') && !row.startsWith('[[');
/**
 * 5판 장 하나의 약점 뒤 도움. 본문 문장은 건드리지 않고, 붙일 때는 장의 마지막 문단 끝에만 붙인다.
 * 약점이 없거나, 모델이 약점 뒤에 도움 말이나 행동 권유를 이미 썼거나, 그 장의 처방이 없거나 이미 본문에 있으면 그대로 돌려준다.
 * @param {string} body @param {string} clause '…하면'으로 끝나는 처방 @param {string} ending '도움이 돼요.'
 */
export function loveV5ChapterHelp(body, clause, ending = '도움이 돼요.') {
  const rows = String(body ?? '').split(/\n[ \t]*\n+/u);
  const prose = rows.filter(isProse);
  if (!clause || !prose.length || String(body).includes(clause)) return body;
  if (weaknessFollowUp(prose).followed) return body;
  const sentences = sentencesOf(prose);
  const weak = sentences.findIndex(isWeaknessSentence);
  if (sentences.slice(weak + 1).some((sentence) => isActionSentence(sentence) && !HELP_BACKWARD.test(sentence))) return body;
  const last = rows.findLastIndex(isProse);
  rows[last] = `${rows[last].trimEnd()} ${clause} ${ending}`;
  return rows.join('\n\n');
}
// 맺음말 장은 약점을 짚는 장이 아니라서 처방을 덧붙이지 않는다.
const LOVE_CLOSING_TITLE = /마지막 상담사의 한마디/u;
/** 부의 본문이 실제로 쓴 말끝. 모델이 합니다체로 쓴 부에 해요체 이음말이 섞이지 않게 한다. */
const loveGroupRegister = (sections) => {
  const text = sections.map((section) => String(section?.body || '')).join('\n');
  return (text.match(/니다[.!?]/gu) || []).length > (text.match(/요[.!?]/gu) || []).length ? 'hapnida' : 'haeyo';
};
// 5판: 합니다체로 새어 나온 문장 끝을 해요체로 돌린다. 활용이 하나로 정해지는 끝만 바꾸고(하다·되다·ㅆ 받침·아래 표),
// "보입니다"처럼 동사인지 '이다'인지 갈리는 끝과 그 밖의 'ㅂ니다'는 건드리지 않는다.
const HAEYO_NOUNS = '것|때문|사람|뜻|편|셈|쪽|시기|자리|흐름|기운|관계|마음|궁합|인연|순간|신호|모습|이유|까닭';
const HAEYO_SEUP = Object.freeze({ 같: '아요', 좋: '아요', 많: '아요', 않: '아요', 맞: '아요', 받: '아요', 찾: '아요', 남: '아요', 높: '아요', 싶: '어요', 없: '어요', 깊: '어요', 적: '어요', 넓: '어요' });
const jong = (char) => { const code = char.charCodeAt(0) - 0xac00; return code >= 0 && code <= 11171 ? code % 28 : -1; };
const HAEYO_END = '(?=[.!?])';
// 받침 없는 명사 뒤의 '에요'는 '예요'다("시기에요" → "시기예요"). 곳을 가리키는 '…에(서)요'와 갈리지 않는 낱말만 고친다. '아니에요'는 맞는 말이라 그대로 둔다.
const YEYO_RE = new RegExp(`(시기|관계|이유|신호|차이|기회|문제|단계|의미|결과|계기|상태|(?<![가-힣])거)에요${HAEYO_END}`, 'gu');
const HAEYO_NOUN_RE = new RegExp(`(${HAEYO_NOUNS})입니다${HAEYO_END}`, 'gu');
export function loveHaeyoEndings(value) {
  return String(value ?? '')
    .replace(new RegExp(`아닙니다${HAEYO_END}`, 'gu'), '아니에요')
    .replace(new RegExp(`겁니다${HAEYO_END}`, 'gu'), '거예요')
    .replace(HAEYO_NOUN_RE, (_, noun) => `${noun}${jong(noun.at(-1)) > 0 ? '이에요' : '예요'}`)
    .replace(new RegExp(`([가-힣])습니다${HAEYO_END}`, 'gu'), (all, char) => (jong(char) === 20 ? `${char}어요` : HAEYO_SEUP[char] ? `${char}${HAEYO_SEUP[char]}` : all))
    .replace(new RegExp(`합니다${HAEYO_END}`, 'gu'), '해요')
    .replace(new RegExp(`됩니다${HAEYO_END}`, 'gu'), '돼요')
    .replace(YEYO_RE, '$1예요');
}
const haeyoRow = (row) => {
  const extras = Object.fromEntries(Object.entries(row.extras || {}).map(([key, value]) => [key,
    typeof value === 'string' ? loveHaeyoEndings(value) : Array.isArray(value) && value.every((item) => typeof item === 'string') ? value.map(loveHaeyoEndings) : value]));
  return { ...row, sections: row.sections.map((section) => ({ ...section, body: loveHaeyoEndings(section.body) })), extras };
};

/** 생성한 부를 다듬는다. 장 제목과 필드 모양은 그대로 두고, 비게 되는 장은 원문을 남긴다. */
export function finishLoveCounselGroup(group, received, { helps = [], groups = [] } = {}) {
  if (!received?.ok || !group?.counsel) return received;
  const row = group.v5 ? haeyoRow(received) : received;
  const no = Math.max(0, groups.findIndex((item) => item.key === group.key));
  const register = loveGroupRegister(row.sections);
  const finisher = createSignatureFinisher({ register, helps, no, fallbacks: LOVE_HELP_FALLBACKS });
  // 5판은 이음말을 문장 사이에 끼우지 않는다. 걸러 내기만 한 본문에 그 장의 처방을 마지막 문단 끝에만 잇는다.
  const fieldOf = (section, index) => (group.sections.find((item) => item.title === section.title) || group.sections[index])?.field;
  const v5Body = (section, index) => {
    const body = finisher.body(section.body, { withHelp: false }) || section.body;
    const field = fieldOf(section, index);
    const clause = (field === 'natureArchetype' && helps[0]) || LOVE_V5_HELP_POOL[field];
    return loveV5ChapterHelp(body, clause, register === 'hapnida' ? '도움이 됩니다.' : '도움이 돼요.');
  };
  const sections = row.sections.map((section, index) => ({ ...section, body: group.v5 ? v5Body(section, index)
    : finisher.body(section.body, { chapterNo: no * 7 + index, withHelp: !LOVE_CLOSING_TITLE.test(section.title || '') }) || section.body }));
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
