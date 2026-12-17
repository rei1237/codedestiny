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

// 원화에 대사가 이미 포함되어 있다. 고민과 해석, 다음 선택이 이어지는 세 장면을 고른다.
// sample은 공개 결과 예시의 id, feature는 기존 상품 설명의 키다.
export const storyEdits = {
  neo: { cuts: [1, 2, 4], sample: 'neo' },
  tea: { cuts: [1, 2, 4], sample: 'yeoni' },
  codex: { cuts: [1, 3, 4], sample: 'codex' },
  fusion: { cuts: [1, 2, 4], sample: 'fusion' },
  ziwei: { cuts: [1, 2, 4], feature: 'ziwei-ai' },
  astrology: { cuts: [1, 2, 4], feature: 'astrology-ai' },
  vedic: { cuts: [1, 2, 4], feature: 'vedic-ai' },
  'sukuyo-compat': { cuts: [1, 3, 4], feature: 'sukuyo-compatibility-ai' },
  'legacy-naming': { cuts: [1, 3, 4], feature: 'naming-ai' },
  karma: { cuts: [1, 3, 4], feature: 'karma-destiny-ai' },
};
