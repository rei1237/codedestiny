// 둘러보기 화면(/ggulggul/services/)의 조건·정렬·선반 규칙. 화면(클라이언트)이 싣는 파일이라 카탈로그 데이터를 import 하지 않는다.
// 카드는 서버에서 lib/marketing/explore-cards.mjs 가 만들어 넘긴다.

export const TOPIC_IDS = ['today', 'love', 'work', 'life', 'self', 'family', 'fun'];
export const WORRY_IDS = ['heart', 'reunion', 'compat', 'money', 'career', 'year', 'self', 'date'];
export const METHOD_GROUPS = {
  saju:['사주'], tarot:['타로'], match:['궁합'],
  stars:['자미두수', '숙요', '인도 별점', '서양 별자리', '마야', '휴먼 디자인'],
  face:['손금', '관상', '사진'], mind:['꿈', '심리', '명상', '요가', '기록'],
  oracle:['신탁', '주역', '찻잎점', '흙점', '룬', '오미쿠지', '화투', '꽃점', '혈액형'],
  talk:['상담', '종합', '작명'], etc:['택일', '계산표', '달력', '놀이', '음악', '이야기', '읽을거리'],
};
export const PRICE_IDS = ['low', 'high'];
export const SORT_IDS = ['price'];
const LOW = 5_000;
const HIGH = 10_000;

// 선반마다 먼저 보일 카드. 살 수 없거나 무료가 끝난 카드는 빠지고 다음 카드가 자리를 채운다.
export const SHELVES = [
  { id:'free', items:['tarot-reunion', 'daily-fortune', 'destiny-anatomy', 'tarot-ijik', 'saju', 'teto-egen', 'tarot-year-fortune', 'omikuji'] },
  { id:'asked', items:['love-now', 'saju-reading', 'neo-direct-strategy', 'compatibility', 'new-year-2027', 'tarot-love-relationship', 'baby-naming', 'neo-education'] },
  { id:'friend', items:['tti-compat', 'four-cut', 'mbti-animal-compat', 'saju-fpti', 'destiny-bias', 't-test', 'blood-type', 'mini-games'] },
  { id:'draw', items:['stonehenge-runes', 'royal-tea-oracle', 'hwatu', 'kemet-oracle', 'fortune-fish', 'tarot-crystal-soul', 'sikojen-povailu', 'juyuk-turtle'] },
  { id:'deep', items:['life-golden-map', 'year-caution', 'six-arts-fusion', 'love-pattern', 'karma-destiny-ai', 'ziwei-ai', 'vedic-ai', 'life-fortune-ai'] },
];
export const SHELF_IDS = SHELVES.map(shelf => shelf.id);
export const SHELF_SIZE = 8;
export const READS = ['entry-webtoon', 'novel', 'music', 'famous-saju', 'guides'];

// 고민 하나에 보여 주는 카드 수의 위쪽 끝. 상담이 끼면 뒤의 카드가 빠지고, 빠진 카드는 주제 탭에 그대로 있다.
export const WORRY_SIZE = 5;
export const EMPTY = Object.freeze({ topic:null, worry:null, free:false, q:'', method:null, price:null, sort:null, shelf:null });
export const isFiltered = state => Object.keys(EMPTY).some(key => state[key] !== EMPTY[key]);
// 정렬과 찾기를 빼고, 어떤 목록을 보는지 정하는 값은 하나만 켜진다.
export const pickScope = scope => ({ topic:null, worry:null, shelf:null, ...scope });

const oneOf = (value, ids) => (ids.includes(value) ? value : null);
export function parseExploreState(search) {
  const params = new URLSearchParams(search);
  const worry = oneOf(params.get('worry'), WORRY_IDS);
  const topic = worry ? null : oneOf(params.get('topic'), TOPIC_IDS);
  const shelf = worry || topic ? null : params.get('view') === 'consult' ? 'deep' : oneOf(params.get('shelf'), SHELF_IDS);
  return {
    topic, worry, shelf, free:params.get('free') === '1', q:(params.get('q') || '').trim().slice(0, 90),
    method:oneOf(params.get('method'), Object.keys(METHOD_GROUPS)),
    price:oneOf(params.get('price'), PRICE_IDS), sort:oneOf(params.get('sort'), SORT_IDS),
  };
}

export function exploreQuery(state) {
  const params = new URLSearchParams();
  for (const key of ['topic', 'worry', 'shelf', 'q', 'method', 'price', 'sort']) if (state[key]) params.set(key, state[key]);
  if (state.free) params.set('free', '1');
  const query = params.toString();
  return query ? '?' + query : '';
}

// 무료 행사가 끝나기 전/뒤의 값이 카드에 함께 들어 있다. promo 가 null(첫 HTML)이면 행사 중 값에 날짜를 붙여 보여 준다.
export const accessOf = (card, promo) => (promo === false && card.after ? card.after : card.now);
export const isFree = (card, promo) => ['free', 'start', 'mostly'].includes(accessOf(card, promo).k);
export const wonOf = (card, promo) => accessOf(card, promo).w || 0;

const inShelf = (card, shelf, promo) => {
  if (shelf === 'free') return isFree(card, promo);
  return card.tags.includes(shelf) && !(shelf === 'deep' && isFree(card, promo));
};
const byIds = ids => { const order = new Map(ids.map((id, i) => [id, i])); return card => order.get(card.id) ?? ids.length; };

export function shelfCards(cards, shelfId, promo) {
  const shelf = SHELVES.find(item => item.id === shelfId);
  const rank = byIds(shelf.items);
  return cards.filter(card => !card.read && inShelf(card, shelfId, promo)).sort((a, b) => rank(a) - rank(b));
}

// matches 는 검색 결과 id 목록(관련 높은 순). 검색 중에는 읽고 듣기도 함께 찾는다.
export function filterCards(cards, state, { promo, worries = {}, matches = null }) {
  let list = matches ? matches.map(id => cards.find(card => card.id === id)).filter(Boolean)
    : state.shelf ? shelfCards(cards, state.shelf, promo) : cards.filter(card => !card.read);
  if (state.worry) {
    const ids = worries[state.worry] || [];
    list = list.filter(card => ids.includes(card.id));
    if (!matches) list = list.sort((a, b) => byIds(ids)(a) - byIds(ids)(b)).slice(0, WORRY_SIZE);
  }
  if (state.topic) list = list.filter(card => card.t.includes(state.topic));
  if (state.free) list = list.filter(card => isFree(card, promo));
  if (state.method) list = list.filter(card => card.m === state.method);
  if (state.price === 'low') list = list.filter(card => wonOf(card, promo) <= LOW && accessOf(card, promo).k !== 'other');
  if (state.price === 'high') list = list.filter(card => wonOf(card, promo) >= HIGH);
  if (state.sort === 'price') list = [...list].sort((a, b) => wonOf(a, promo) - wonOf(b, promo));
  return list;
}

export const fill = (text, values) => String(text ?? '').replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
// " 때"·" 수"가 줄 첫머리에 홀로 떨어지지 않게 앞말에 붙인다.
export const tidy = text => String(text ?? '').replace(/ (때|수)(?= )/g, '\u00a0$1').replace(/볼\u00a0수 있/g, '볼\u00a0수\u00a0있');
