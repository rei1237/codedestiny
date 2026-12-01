export const reviewProducts = [
  ...Object.entries({ saju: '사주', tarot: '타로', ziwei: '자미두수', sukuyo: '숙요점', vedic: '베다점', astrology: '점성술' })
    .map(([domain, name]) => ({ id: 'yn-' + domain, brand: 'yn', name, domain })),
  ...Object.entries({ 'new-year': '신년운세', fusion: '초융합', 'life-book': '인생의 책', codex: '인연의 서' })
    .map(([id, name]) => ({ id, brand: 'ggul', name, domain: '' })),
];
