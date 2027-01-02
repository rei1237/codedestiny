// Product pages and their alternate introductions use the same palette.
const nightDetails = new Set([
  'new-year-2027', 'new-year', 'new-year-ai', 'new-year-ai-consultation',
  'saju-reading', 'saju-question', 'life-golden-map', 'life-book', 'life-book-ai',
  'year-caution', 'heukwol', 'six-arts-fusion', 'fusion', 'fusion-fortune',
  'neo-direct-strategy', 'neo', 'neo-operation-room', 'neo-consultation',
  'tarot-reunion', 'ziwei', 'vedic', 'astrology', 'nakshatra',
  'nakshatra-ai', 'ziwei-ai', 'astrology-ai', 'vedic-ai',
]);

export function detailTheme(slug: string) {
  return nightDetails.has(slug) ? 'night' : 'paper';
}
