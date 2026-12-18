import { RECORD_SERVICES } from '../../../lib/records/service-registry.js';
import { isFreeFortuneFeatureKey } from '../../../lib/payment/free-fortune-policy.mjs';
import { FEATURE_KEY_PRICE_TABLE, getPaidFeaturePaymentPolicy } from '../../../worker/lib/paid-feature-registry.js';

// Keep this list limited to published stories. The test cross-checks the story,
// its cover and the current payment catalogue without shipping those stories.
const topics = [
  {
    match: /연애|재회|사랑|연인|짝사랑|애정|데이트|설렘|고백|썸/,
    choices: [
      ['love-secret', '다가갈지 기다릴지 고민된다면, 애정을 표현하는 습관과 편안한 거리를 살펴봐요.'],
      ['codex', '끌리는 마음과 부담이 함께 든다면, 인연마다 반복되는 관계의 패턴을 짚어 봐요.'],
    ],
  },
  {
    match: /수입|지출|저축|예산|재물|금전|소비|재정|거래|월급|금액|비용|수익|돈(?:[을이과도은에의\s]|$)|통장/,
    choices: [
      ['ziwei', '오늘의 돈 고민을 더 들여다보고 싶다면, 일과 재물의 흐름이 어떻게 맞물리는지 살펴봐요.'],
      ['new-year', '계획한 지출이 마음에 걸린다면, 한 해의 흐름에 맞춰 돈과 일의 우선순위를 짚어 봐요.'],
    ],
  },
  {
    match: /^일$|업무|직장|이직|취업|직업|일자리|진로|커리어|프로젝트|일의 방향|일에만|(?:^|\s)회의|마감|역할|성과|면접|재능|강점|공부|학업/,
    choices: [
      ['life-book', '오늘 맡은 일이 나와 맞는지 궁금하다면, 오래 써 온 재능과 기질부터 읽어 봐요.'],
      ['neo', '지금 할 일과 미룰 일이 겹친다면, 상황을 바꿀 조건과 실행 순서를 정리해요.'],
    ],
  },
  {
    match: /관계|인연|친구|서운|안부|답장|연락|상대|대화|거리감|갈등|오해|약속|한마디|서로/,
    choices: [
      ['tea', '마음에 남은 말이 있다면, 그때의 감정과 내가 바꿔 볼 행동을 함께 풀어 봐요.'],
      ['karma', '비슷한 장면이 관계마다 되풀이된다면, 그때마다 어떤 선택을 하는지 살펴봐요.'],
    ],
  },
  {
    match: /결정|선택|갈림길|판단|우선순위|도전|제안|계획|출발|방향|실행|시작|망설|고민/,
    choices: [
      ['neo', '어느 쪽을 고를지 망설여진다면, 선택을 가르는 조건과 먼저 해 볼 일을 정리해요.'],
      ['fusion', '한 가지 관점으로 결정하기 어렵다면, 여섯 체계의 풀이에서 겹치는 단서와 차이를 비교해요.'],
    ],
  },
  {
    match: /시기|시점|기회|타이밍|변화|전환|기간|기다림|속도/,
    choices: [
      ['vedic', '변화를 앞두고 있다면, 베다점에서 지금 지나는 시기가 어떤 의미인지 살펴봐요.'],
      ['new-year', '언제 움직일지 궁금하다면, 한 해 안에서 준비할 때와 실행할 때를 짚어 봐요.'],
    ],
  },
  {
    match: /걱정|불안|위로|긴장|감정|휴식|재충전|쉬어|외로|부담|지친/,
    choices: [
      ['tea', '오늘 유난히 마음을 쓰게 된 일이 있다면, 연이와 함께 한 가지 고민부터 천천히 풀어 봐요.'],
    ],
  },
];

const bySystem = {
  saju: ['life-book', '오늘의 사주에서 눈에 띈 기질이 삶의 큰 흐름에서는 어떻게 나타나는지 살펴봐요.'],
  sukuyo: ['karma', '오늘의 숙요점에서 사람 사이의 거리가 궁금해졌다면, 자주 반복되는 관계의 모습을 돌아봐요.'],
  vedic: ['vedic', '오늘의 달자리에서 한 걸음 더 나아가, 출생 당시의 배치와 지금 지나는 시기를 함께 읽어요.'],
  number: ['neo', '오늘의 숫자에서 얻은 힌트를 어디에 써 볼지 고민된다면, 실천할 일부터 정리해요.'],
  tarot: ['tea', '세 장을 읽고도 남은 질문이 있다면, 마음에 걸리는 장면부터 연이와 함께 풀어 봐요.'],
  zodiac: ['astrology', '오늘의 별자리와 내 이야기가 어떻게 만나는지, 출생 차트에서 기질과 행동을 함께 읽어요.'],
  animal: ['life-book', '같은 띠 안에서도 달라지는 내 이야기가 궁금하다면, 사주로 기질과 삶의 흐름을 짚어 봐요.'],
};

export function isDailyConsultationOnSale(key) {
  const product = FEATURE_KEY_PRICE_TABLE[key];
  return Boolean(product && product.saleEnabled !== false && product.amountKRW > 0 &&
    !isFreeFortuneFeatureKey(key) && getPaidFeaturePaymentPolicy(key)?.allowedPaymentMethods?.length);
}

export function dailyConsultations(system, signals) {
  // Read only result text supplied by the caller. Never forward it to the link or analytics.
  const fields = signals.filter(value => typeof value === 'string' && value.trim());
  if (!fields.length || !Object.hasOwn(bySystem, system)) return [];
  const matches = topics.map(({match, choices}) => {
    const index = fields.findIndex(field => match.test(field));
    return {index, choices};
  }).filter(item => item.index >= 0).sort((a,b) => a.index - b.index);
  const choices = [
    ...matches.map(item => item.choices[0]),
    ...matches.flatMap(item => item.choices.slice(1)),
    bySystem[system],
  ];
  const result = [];
  for (const [id, reason] of choices) {
    if (result.some(item => item.id === id)) continue;
    const service = RECORD_SERVICES.find(item => item.id === id);
    if (!service || !isDailyConsultationOnSale(service.featureKey)) continue;
    result.push({
      id, name: service.name, reason,
      href: `/consultations/${id}/`,
      image: `/images/story-comics/${id}/cover-640.webp`,
    });
    if (result.length === (matches.length > 1 ? 3 : 2)) break;
  }
  return result;
}
