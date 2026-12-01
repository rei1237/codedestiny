import { RECIPES, recipePath } from './recipes.mjs';

export const MAKEUP_USE_REFERENCE = Object.freeze({
  id: 'fda-cosmetic-use',
  title: '미국 FDA · 화장품 사용 시 주의할 점',
  url: 'https://www.fda.gov/cosmetics/resources-consumers-cosmetics/using-cosmetics-safely',
  checkedAt: '2026-11-29',
});

const themes = {
  wood: {
    why: '새잎처럼 생기 있는 분위기를 살리는 목(木) 테마예요.',
    makeup: ['살구색 블러셔', '볼 가운데에 살구색 블러셔를 얇게 펴 발라보세요.', '투명 립밤을 더하면 볼 색이 또렷하게 보여요.'],
    taste: '상큼한 맛',
    food: [['lemon-chickpea-salad', '레몬의 새콤한 맛이 병아리콩과 잘 어울려요.'], ['plum-cucumber-soba', '찬 면이 당기면 매실 향이 은은한 메밀국수도 좋아요.']],
  },
  fire: {
    why: '불빛처럼 따뜻한 색을 한 곳에 주는 화(火) 테마예요.',
    makeup: ['따뜻한 코랄 립스틱', '입술 안쪽에 코랄 립스틱을 바르고 바깥쪽으로 가볍게 펴보세요.', '볼에도 색을 더하고 싶다면 살구색 블러셔를 연하게 써보세요.'],
    taste: '쌉쌀한 맛',
    food: [['chicory-chicken-salad', '치커리의 쌉쌀한 맛을 구운 닭고기와 함께 즐길 수 있어요.'], ['chicory-mushroom-omelette', '따뜻한 음식이 당기면 치커리와 버섯을 넣은 오믈렛도 좋아요.']],
  },
  earth: {
    why: '흙을 닮은 베이지와 갈색으로 차분하게 꾸미는 토(土) 테마예요.',
    makeup: ['옅은 갈색 아이섀도', '눈꺼풀에 옅은 갈색 아이섀도를 얇게 펴 발라보세요.', '입술에는 베이지빛 립스틱을 더해볼 수 있어요.'],
    taste: '은은한 단맛',
    food: [['pumpkin-mushroom-risotto', '단호박의 은은한 단맛과 버섯의 향이 어우러져요.'], ['sweet-potato-apple-oats', '아침에는 고구마와 사과를 넣은 오트밀을 골라보세요.']],
  },
  metal: {
    why: '은빛처럼 색을 간결하게 쓰는 금(金) 테마예요.',
    makeup: ['회갈색 아이섀도', '눈꺼풀 바깥쪽에 회갈색 아이섀도를 얇게 펴 발라보세요.', '입술에는 옅은 분홍색 립스틱을 더해볼 수 있어요.'],
    taste: '알싸한 향',
    food: [['ginger-scallion-tofu', '생강과 대파의 알싸한 향을 두부와 함께 즐길 수 있어요.'], ['ginger-mushroom-rice-noodles', '국물이 당기면 생강 향을 살린 버섯 쌀국수도 좋아요.']],
  },
  water: {
    why: '달빛이 비치는 물처럼 차분한 색을 고른 수(水) 테마예요.',
    makeup: ['차분한 장밋빛 립스틱', '입술에 장밋빛 립스틱을 한 겹만 발라보세요.', '눈에도 색을 쓰고 싶다면 회색빛 보라 아이섀도를 얇게 발라보세요.'],
    taste: '김과 미역의 바다 향',
    food: [['seaweed-mushroom-soup', '미역과 버섯의 향을 담은 맑은국이에요. 간은 입맛에 맞춰요.'], ['seaweed-tofu-riceballs', '간단히 먹고 싶다면 김 향이 나는 두부 주먹밥을 골라보세요.']],
  },
};

const recipes = new Map(RECIPES.map(recipe => [recipe.slug, recipe]));

export function buildBeautyMakeup(element, minutes) {
  const theme = themes[element];
  const [product, step, optional] = theme.makeup;
  return {
    product, step, why: theme.why,
    optional: typeof minutes === 'number' && minutes >= 5 ? optional : null,
    useNote: '이미 써 본 제품부터 골라 보세요. 눈가에는 눈 화장용이라고 적힌 제품을 쓰세요.',
    sourceId: MAKEUP_USE_REFERENCE.id,
  };
}

export function buildBeautySuggestions(element, minutes) {
  const theme = themes[element];
  return {
    makeup: buildBeautyMakeup(element, minutes),
    foodSuggestions: {
      taste: theme.taste,
      items: theme.food.map(([id, reason]) => {
        const recipe = recipes.get(id);
        return { id, title: recipe.name, path: recipePath(recipe), reason };
      }),
    },
  };
}
