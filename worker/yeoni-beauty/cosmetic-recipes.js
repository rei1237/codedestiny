const reviewedForPreview = '교육 자료 대조 완료 · 전문가 검수 전 · 모의 결과 전용';
const storage = '제조일과 원료를 표시해 열과 습기를 피해 뚜껑을 닫아 두세요. 물이나 이물질이 들어갔거나 평소와 다른 냄새가 나면 버려요. 겉모습만으로 오염 여부를 알 수 없고, 이 배치의 사용 기한은 확인되지 않았어요.';

export const COSMETIC_HYGIENE_REFERENCE = {
  id: 'fda-cosmetic-microbiology', title: '미국 FDA · 화장품의 미생물 오염과 보관',
  url: 'https://www.fda.gov/cosmetics/potential-contaminants-cosmetics/microbiological-safety-and-cosmetics', checkedAt: '2026-12-01',
};

export const PREVIEW_COSMETIC_RECIPES = [
  {
    id: 'beeswax-lip-balm', title: '튜브에 담는 밀랍 립밤',
    reason: '입술 겉면에 쓰는 고형 밤이에요. 밀랍과 오일을 중탕으로 녹인 뒤 빈 튜브에서 바로 굳혀요.',
    ingredients: ['코코넛오일 2큰술', '시어버터 1큰술', '스위트아몬드오일 1큰술', '밀랍 2큰술'],
    tools: ['미국식 tablespoon 계량스푼', '중탕용 냄비와 마른 내열 용기', '전용 주걱', '내열 장갑', '립밤용 빈 튜브와 받침'],
    steps: [
      { title: '수평으로 계량하기', text: '한 배치의 네 원료를 각각 큰술로 재어 준비해요. 물과 향료는 배합에 들어가지 않아요. 뚜껑을 뺀 튜브는 세워 놓아요.',
        image: '/images/yeoni-beauty/cosmetic-prep-v1.webp', alt: '작업대에 물기를 말린 계량 도구와 원료가 놓인 모습' },
      { title: '물과 원료를 나누어 중탕하기', text: '물은 바깥 냄비에만 담고 원료는 안쪽 내열 용기에 모아요. 천천히 가열해 덩어리가 남지 않도록 녹여요. 용기가 뜨겁고 증기가 올라오니 마른 내열 장갑으로 다뤄요.',
        image: '/images/yeoni-beauty/cosmetic-double-boiler-v1.webp', alt: '물을 담은 바깥 냄비와 원료가 담긴 안쪽 중탕 용기' },
      { title: '빈 튜브에 충전하기', text: '불을 끄고 내열 용기를 들어 겉면의 물방울이 튜브로 흘러들지 않게 해요. 액상 혼합물을 빈 튜브에 붓고 넘어지지 않는 곳에서 충분히 식혀 굳혀요.',
        image: '/images/yeoni-beauty/cosmetic-lip-balm-fill-v1.webp', alt: '세워 둔 립밤 튜브에 녹인 혼합물을 붓는 장면' },
    ],
    limits: ['밀랍·시어버터·코코넛오일에 반응한 적이 있거나 아몬드 알레르기가 있다면 이 처방을 건너뛰세요. 각 원료에 입술용으로 쓸 수 있다는 공급자 표시가 있는지 확인해요.',
      '상처가 있거나 자극을 느끼는 입술에는 사용을 미루고, 사용 후 불편하면 중단해요. 눈가나 입안에는 사용하지 않아요.'],
    container: '혼합물을 충전할 수 있는 새 립밤 튜브와 전용 뚜껑', storage, review: reviewedForPreview,
    source: { title: '유타주립대 Extension · Lip Balm', url: 'https://extension.usu.edu/beekeeping/research/processing-and-using-beeswax' },
  },
  {
    id: 'cocoa-body-bar', title: '몰드에서 꺼내는 코코아버터 바디 바',
    reason: '손에 쥐고 몸의 피부에 쓸 수 있는 고형 로션이에요. 한 배치의 세 원료를 같은 무게로 재고, 굳은 뒤 몰드에서 꺼내 따로 보관해요.',
    ingredients: ['해바라기씨오일 4 oz(무게 온스)', '코코아버터 4 oz(무게 온스)', '밀랍 4 oz(무게 온스)'],
    tools: ['무게 온스(oz)를 표시하는 저울', '전자레인지와 전자레인지용 내열 용기', '마른 주걱과 내열 장갑', '실리콘 몰드'],
    steps: [
      { title: '부피 대신 무게 재기', text: '용기를 저울에 올려 영점을 잡아요. 해바라기씨오일·코코아버터·밀랍을 각각 4 oz씩 재요. 저울의 액량 온스(fl oz) 모드는 이 처방과 단위가 달라요.' },
      { title: '버터와 밀랍을 차례로 녹이기', text: '코코아버터를 전자레인지용 내열 용기에 담고 출력 50%로 녹여요. 밀랍을 넣어 저은 뒤 다시 가열해 밀랍까지 녹여요. 마른 내열 장갑으로 용기를 꺼내고, 가열을 마친 뒤 해바라기씨오일을 부어 고르게 섞어요.' },
      { title: '몰드에서 굳히고 꺼내기', text: '평평한 곳에 실리콘 몰드를 놓고 액상 혼합물을 부어요. 속까지 굳어 모양이 유지되면 몰드를 살짝 벌려 꺼내요. 뜨겁거나 무른 동안에는 손으로 눌러 확인하지 않아요.',
        image: '/images/yeoni-beauty/cosmetic-body-bar-mold-v1.webp', alt: '실리콘 몰드에서 식혀 굳힌 고형 바를 꺼내는 장면' },
    ],
    limits: ['해바라기씨오일·코코아버터·밀랍 가운데 불편한 반응을 겪은 원료가 있다면 다른 바를 골라요. 향료를 추가하거나 물을 섞지 않아요.',
      '몸의 온전한 피부에 쓰는 예시예요. 얼굴·입술·눈가·상처에는 쓰지 않고 사용 중 자극이 생기면 멈춰요.'],
    container: '굳힌 바가 들어가고 뚜껑이 닫히는 깨끗하고 마른 전용 용기', storage, review: reviewedForPreview,
    source: { title: '레베카 딜런 · 밀랍 고형 로션 바 제조법', url: 'https://soapdelinews.com/2015/05/homemade-solid-lotion-bar-recipe.html' },
  },
];

// Purchased aura editions show the same source-checked formulations with an honest review label.
const handmadeReview = '공개 교육 자료의 배합과 공정을 대조해 정리한 개인 사용 예시예요. 전문가 개인 처방이 아니며 피부 질환 관리에 쓰지 않아요.';
export const HANDMADE_COSMETIC_RECIPES = Object.freeze(PREVIEW_COSMETIC_RECIPES.map(recipe => ({ ...recipe, review: handmadeReview })));
