// 꿀꿀 운세 홈·카탈로그의 1차 카테고리 정본(2026-12-11 UX 재구성 설계 A).
// 키는 런타임 카탈로그 키다: window.CodeDestinyAllFortunes.keyOf(item)
// = 레지스트리 id, 없으면 action:/feature:/href:(쿼리·해시·끝 슬래시 제거)/collection: 순서.
// 모든 키를 손으로 적는다(purposes 에서 유도하지 않는다 — 항목마다 정확히 한 카테고리여야 한다).
// 커버리지는 __tests__/ui/home-catalogue-coverage.test.js 가 fail-closed 로 지킨다.

export const HOME_CATEGORIES = Object.freeze([
  { id: 'today', label: '오늘의 운세', icon: 'sun', order: 1, legacyPurposes: ['today'] },
  { id: 'love', label: '연애·궁합', icon: 'heart', order: 2, legacyPurposes: ['love', 'compatibility'] },
  { id: 'work', label: '재물·일', icon: 'coin', order: 3, legacyPurposes: ['money', 'career'] },
  { id: 'flow', label: '인생 흐름', icon: 'compass', order: 4, legacyPurposes: ['life'] },
  { id: 'self', label: '나·마음', icon: 'mirror', order: 5, legacyPurposes: ['self'] },
  { id: 'ask', label: '질문·타로·신탁', icon: 'cards', order: 6, legacyPurposes: ['etc'] },
  { id: 'family', label: '가족·생활', icon: 'home', order: 7, legacyPurposes: ['family'] },
].map(category => Object.freeze({ ...category, legacyPurposes: Object.freeze(category.legacyPurposes) })));

// 운세가 아닌 항목: 카테고리에 넣지 않고 '내 공간'·스토리 영역에 둔다.
export const NON_FORTUNE_KEYS = Object.freeze([
  'luck-sync-diary', // 운기 다이어리와 플래너
  'music', // 달빛 음악 플레이어
  'novel', // 라이트 노벨
  'points', // 꿀단지 이용권
]);

const GROUPS = {
  today: [
    'daily-fortune',
    'today-hub',
    'omikuji',
    'royal-tea-oracle',
    'action:openHwatuModal', // 타짜들의 화투점
    'stonehenge-runes',
    'href:/oracle/sikojen-povailu', // 핀란드 돼지 주석점
    'nakshatra-muhurta',
    'tarot-crystal-soul',
    'tarot-numerology',
    'href:/fortune-teller-fish.html', // 포춘텔러 물고기
    'action:openOlympusOracleModal', // 올림푸스 신탁(날짜별 오늘의 신탁)
  ],
  love: [
    'love-secret-ai',
    'master-love-codex',
    'fortune-tea-house',
    'tarot-love-relationship',
    'tarot-mindscan',
    'tarot-reunion',
    'nakshatra-compat',
    'mbti-animal-compat',
    'feature:sukuyo-compatibility-ai', // 숙요점 궁합 상담
    'saju-compatibility',
    'href:/saju/destiny-meeting-place', // 인연의 장소
    'action:openDestinyBias', // 최애운명
  ],
  work: [
    'neo-operation-room',
    'tarot-ijik',
    'career-style',
  ],
  flow: [
    'saju',
    'new-year-ai',
    'life-book-ai',
    'fusion-fortune',
    'feature:life-fortune-ai-consultation', // 인생 총운 상담
    'heukwol',
    'karma-destiny-ai', // 붉은 실: 반복되는 선택·카르마(연애 전용 아님)
    'ziwei',
    'ziwei-ai',
    'action:navigateToZiweiChart', // 자미두수 심화
    'action:gotoZiweiPremium', // 자미두수 상담
    'astrology',
    'action:gotoAstrologyPremium', // 점성술 상담
    'vedic',
    'feature:vedic-ai-consultation', // 윤달의 베다점 상담
    'href:/vedic', // 베다점 미리보기
    'sukuyo',
    'nakshatra-ai',
    'nakshatra',
    'manse',
    'destiny-compass',
    'href:/destiny-island.html', // 자미두수 운명의 섬
    'saju-sibyl',
    'nakshatra-vvip-codex',
  ],
  self: [
    'human-design',
    'saju-fpti',
    'psychotest',
    'physiognomy',
    'animal-destiny',
    'action:openPastLifeFaceApp', // 전생 관상
    'palm-reading',
    'animal-totem',
    'saju-guardian',
    'action:openYeonStarHug', // 연이의 마음 별자리
    'famous-saju',
    'neville-meditation',
    'yoga-guru',
    'action:openCosmicSoulMeditation', // 코스믹 소울 명상
    'action:openTarotHealingModal', // 따뜻한 태양 회복 타로
    'action:openTarotSelfEsteemModal', // 자기 기준 회복 타로
    'dream',
    'dream-psycho-analysis',
    'action:openDestinyFlowerStudio', // 운명의 꽃
    'href:/blood-type-app.html', // 혈액형 운세
  ],
  ask: [
    'tarot',
    'fortune-chat',
    'neo-consultation',
    'tarot-year-fortune',
    'tarot-celestial-harmony',
    'href:/tarot/prompt-maker', // 타로 프롬프트 라이브러리
    'href:/fortune/prompt-hub', // 종합 운세 프롬프트
    'juyuk-turtle',
    'kemet-oracle',
    'ifa-oracle',
    'maya',
    'geomancy-oracle',
  ],
  family: [
    'feng-shui',
    'naming-ai',
    'href:/pet-saju.html', // AI 반려동물 사주
  ],
};

// 같은 키를 두 카테고리에 적으면 조용히 덮어쓰지 않고 로드 시점에 실패한다.
export const CATEGORY_BY_SERVICE = Object.freeze(Object.entries(GROUPS).reduce((map, [categoryId, keys]) => {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(map, key)) throw new Error(`home-categories: ${key} is in ${map[key]} and ${categoryId}`);
    map[key] = categoryId;
  }
  return map;
}, {}));

export function categoryOf(key) {
  return Object.prototype.hasOwnProperty.call(CATEGORY_BY_SERVICE, key) ? CATEGORY_BY_SERVICE[key] : null;
}

// 옛 해시 #services/<purpose> 를 새 카테고리로 잇는다. 카테고리 id 자체도 받는다.
export function categoryForHash(value) {
  const found = HOME_CATEGORIES.find(category => category.id === value)
    || HOME_CATEGORIES.find(category => category.legacyPurposes.includes(value));
  return found ? found.id : null;
}
