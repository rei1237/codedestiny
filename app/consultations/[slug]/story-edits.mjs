// 입력 화면의 안내를 짧게 요약한다. 입력 검증과 이용 가능 여부는 각 상담 화면에서 판정한다.
export const preparation = {
  'love-secret': '내 생년월일과 지금의 관계를 알려 주세요.',
  'new-year': '내 출생 정보와 살펴볼 연도를 선택해요.',
  'life-book': '내 출생 정보를 담은 프로필로 시작해요.',
  neo: '결정이 필요한 상황과 고민을 정리해 주세요.',
  tea: '마음에 걸린 주제에 맞춰 상담을 골라요.',
  codex: '궁합판에서는 두 사람의 출생 정보를 사용해요.',
  fusion: '내 출생 정보로 여러 풀이를 함께 읽어요.',
  ziwei: '생년월일과 태어난 시간이 필요해요.',
  astrology: '태어난 날짜와 시간, 출생지를 확인해 주세요.',
  vedic: '태어난 날짜와 시간, 출생지를 확인해 주세요.',
  'sukuyo-compat': '두 사람의 생년월일을 준비해 주세요.',
  'legacy-naming': '이름을 지을 분의 출생 정보를 준비해 주세요.',
  karma: '내 출생 정보로 반복되는 선택을 살펴봐요.',
};

// sample은 공개 결과 예시의 id, feature는 기존 상품 설명의 키다.
export const storyEdits = {
  neo: { sample: 'neo' },
  tea: { sample: 'yeoni' },
  codex: { sample: 'codex' },
  fusion: { sample: 'fusion' },
  ziwei: { feature: 'ziwei-ai' },
  astrology: { feature: 'astrology-ai' },
  vedic: { feature: 'vedic-ai' },
  'sukuyo-compat': { feature: 'sukuyo-compatibility-ai' },
  'legacy-naming': { feature: 'naming-ai' },
  karma: { feature: 'karma-destiny-ai' },
};

// 숙요점은 기록 조회용 ID와 결제 상품 키가 다릅니다. 금액은 PriceBadge에서 조회합니다.
export function storyPriceKey(slug, featureKey) {
  return slug === 'sukuyo-compat' ? storyEdits[slug].feature : featureKey;
}
