import { exploreTopics } from './explore-topics.mjs';
import { HOME_CATEGORIES, CATEGORY_BY_SERVICE } from './home-categories.mjs';
import { listHomeCatalog } from '../catalog/product-catalog.mjs';
import { fortuneReturnOffer } from './fortune-return-offer.mjs';
import { FLOW_V2 } from '../flow-v2/flags.mjs';
import { FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey } from '../payment/free-fortune-policy.mjs';
import { discoveryMeta, FREE_TOOLS, FOLDED_SERVICES, FALLBACK_SUGGESTIONS } from '../catalog/service-discovery.mjs';
import { normalize, rankServices, searchServices } from '../search/service-search.mjs';

export const ASK_HREF = '/yeongnyangi/fortune/?flow=question';
const groups = { 'money-work': 'work', 'life-flow': 'flow', compatibility: 'love', tarot: 'ask' };
export const filters = [
  ['all', '전체'], ['free', '무료'], ['saju', '사주'], ['love', '연애·궁합'], ['reunion', '재회'],
  ['work', '재물·일'], ['tarot', '타로'], ['year', '신년'],
  ...HOME_CATEGORIES.filter(c => !['love','work'].includes(c.id)).map(c => [c.id, c.label]),
];

export function inGroup(item, group) {
  if (group === 'all') return true;
  if (group === 'free') return item.free;
  if (group === 'reunion') return /재회/.test(item.keywords);
  if (group === 'year') return /신년|새해/.test(item.keywords);
  return item.group === group || item.methods?.includes(group);
}

// 검색 규칙은 lib/search/service-search.mjs 가 정본이다. '무료'만 이 화면의 필터로 따로 처리한다.
export function searchCatalog(items, query) {
  if (normalize(query) === '무료') return items.filter(item => item.free);
  return rankServices(items, query);
}

export function searchExplore(items, query) {
  if (normalize(query) === '무료') return { matches:items.filter(item => item.free), suggestions:[] };
  return searchServices(items, query, { fallback:FALLBACK_SUGGESTIONS });
}

// 대표 상담 카드의 장면. 같은 상품의 옛 카드는 목록에서 빠지고 대표 카드만 보인다.
const reportArt = {
  compatibility: '/images/service-introductions/nakshatra-compat-320.webp',
  'saju-reading': '/assets/yeongnyangi/readings/saju-room.webp',
  'saju-question': '/assets/yeongnyangi/hat/wind-gallery-v1.webp'
};
const serviceArt = {
  // 탐색 포스터(3:4, discovery-ux stage 4, 2026-12-23). 원본은 저장소 밖 D:/CodeDestiny-Build/posters/png.
  'tarot-reunion': '/images/posters/tarot-reunion-360.webp',
  'ziwei': '/images/posters/ziwei-360.webp',
  'geomancy-oracle': '/images/posters/geomancy-oracle-360.webp',
  'nakshatra-muhurta': '/images/posters/nakshatra-muhurta-360.webp',
  'fortune-chat': '/images/posters/fortune-chat-360.webp',
  'tarot-love-relationship': '/images/posters/tarot-love-relationship-360.webp',
  'tarot-mindscan': '/images/posters/tarot-mindscan-360.webp',
  'destiny-compass': '/images/posters/destiny-compass-360.webp',
  'saju-sibyl': '/images/posters/saju-sibyl-360.webp',
  'tarot-ijik': '/images/posters/tarot-ijik-360.webp',
  'karma-destiny-ai': '/images/posters/karma-destiny-ai-360.webp',
  'saju-guardian': '/images/posters/saju-guardian-360.webp',
  'tarot-year-fortune': '/images/posters/tarot-year-fortune-360.webp',
  'tarot-celestial-harmony': '/images/posters/tarot-celestial-harmony-360.webp',
  'saju': '/images/posters/saju-360.webp',
  'tarot': '/images/posters/tarot-360.webp',
  'sukuyo': '/images/posters/sukuyo-360.webp',
  'vedic': '/images/posters/vedic-360.webp',
  'astrology': '/images/posters/astrology-360.webp',
  'human-design': '/images/posters/human-design-360.webp',
  'nakshatra': '/images/posters/nakshatra-360.webp',
  'maya': '/images/posters/maya-360.webp',
  'daily-fortune': '/images/posters/daily-fortune-360.webp',
  'palm-reading': '/images/posters/palm-reading-360.webp',
  'physiognomy': '/images/posters/physiognomy-360.webp',
  'dream': '/images/posters/dream-360.webp',
  'psychotest': '/images/posters/psychotest-360.webp',
  'manse': '/images/posters/manse-360.webp',
  'famous-saju': '/images/posters/famous-saju-360.webp',
  'animal-destiny': '/images/posters/animal-destiny-360.webp',
  'career-style': '/images/posters/career-style-360.webp',
  'kemet-oracle': '/images/posters/kemet-oracle-360.webp',
  'ifa-oracle': '/images/posters/ifa-oracle-360.webp',
  'juyuk-turtle': '/images/posters/juyuk-turtle-360.webp',
  'neville-meditation': '/images/posters/neville-meditation-360.webp',
  'yoga-guru': '/images/posters/yoga-guru-360.webp',
  'tarot-numerology': '/images/posters/tarot-numerology-360.webp',
  'dream-psycho-analysis': '/images/posters/dream-psycho-analysis-360.webp',
  'animal-totem': '/images/posters/animal-totem-360.webp',
  'mbti-animal-compat': '/images/posters/mbti-animal-compat-360.webp',
  'tarot-crystal-soul': '/images/posters/tarot-crystal-soul-360.webp',
  'royal-tea-oracle': '/images/posters/royal-tea-oracle-360.webp',
  'stonehenge-runes': '/images/posters/stonehenge-runes-360.webp',
  'nakshatra-ai': '/images/posters/nakshatra-ai-360.webp',
  'nakshatra-vvip-codex': '/images/posters/nakshatra-vvip-codex-360.webp',
  'omikuji': '/images/posters/omikuji-360.webp',
  'neo-consultation': '/images/posters/neo-consultation-360.webp',
  'saju-compatibility': '/images/posters/saju-compatibility-360.webp',
  'saju-fpti': '/images/posters/saju-fpti-360.webp',
  'luck-sync-diary': '/images/posters/luck-sync-diary-360.webp',
  'points': '/images/home/honey-pot-duo-240.webp',
  'music': '/feature-details/assets/music-320.webp',
  'novel': '/feature-details/assets/novel-320.webp',
  'master-love-codex': '/images/consultation-webtoons/covers/mobile/codex.webp',
  'fortune-tea-house': '/images/consultation-webtoons/covers/mobile/tea.webp',
  'love-secret-ai': '/images/consultation-webtoons/covers/mobile/love-secret.webp',
  'new-year-ai': '/images/consultation-webtoons/covers/mobile/new-year.webp',
  'life-book-ai': '/images/consultation-webtoons/covers/mobile/life-book.webp',
  'naming-ai': '/images/consultation-webtoons/covers/mobile/legacy-naming.webp',
  'fusion-fortune': '/images/consultation-webtoons/covers/mobile/fusion.webp',
  'heukwol': '/images/story-comics/heukwol/cover-640.webp',
  'neo-operation-room': '/images/records/neo-reading-320.webp',
  'nakshatra-compat': '/images/feature-details/nakshatra-compat-hero-v2.webp'
};

const cutoff = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const promoLabel = new Intl.DateTimeFormat('ko-KR', {
  timeZone:'Asia/Seoul', month:'long', day:'numeric',
}).format(cutoff - 1) + '까지 무료';

function serviceAccess({ price, priceFrom, featureKey }, now) {
  if (price === '무료 시작') return { price:'무료 시작 · 심화 별도', free:false };
  if (price !== '무료') return {
    price:priceFrom && !price.includes('~') ? price + '부터' : price,
    free:false, purchasable:Boolean(featureKey && price.includes('원')),
  };
  if (!featureKey || isFreeFortuneFeatureKey(featureKey, cutoff)) return { price, free:true };
  if (now == null) return { price:'이용 조건 확인 중', free:false };
  if (isFreeFortuneFeatureKey(featureKey, now)) return { price, priceLabel:promoLabel, free:true };
  const offer = fortuneReturnOffer(featureKey);
  if (offer?.kind === 'sale') return {
    price:offer.amountKRW.toLocaleString('ko-KR')+'원', free:false, purchasable:true,
  };
  if (offer?.kind === 'bundle') return { price:'라이트 사주 풀이에 포함', free:false };
  if (offer?.kind === 'owned') return { price:'기존 구매 결과 다시 보기', free:false };
  return { price:'이용 조건 확인', free:false };
}

export function displayService(service, now = Date.now()) {
  const { id, action, featureKey, name, keys, desc, question } = service;
  const href = service.href || '/?action=' + encodeURIComponent(action);
  // Action URLs must also work on direct static exports, without the edge redirect.
  const path = href.startsWith('/?action=') ? '/ggulggul' + href : href;
  return { id, name, desc, image:serviceArt[id] || service.image, methods:service.methods, group:CATEGORY_BY_SERVICE[id],
    href:path, featureKey, ...serviceAccess(service, now), keywords:[name, keys, desc, question].filter(Boolean).join(' '),
    ...discoveryFields(id, { legacy:[keys, service.question].filter(Boolean) }) };
}

function discoveryFields(id, { legacy = [], brandName = [] } = {}) {
  const meta = discoveryMeta(id) || {};
  return {
    displayName:meta.d, question:meta.q, method:meta.m, color:meta.c, depth:meta.depth, kind:meta.kind || 'fortune',
    cardKeywords:meta.k || [], synonyms:meta.s || [], topics:exploreTopics[id] || [], legacy, brandName,
  };
}

function toolEntry(tool) {
  const meta = tool.meta;
  return { id:tool.id, name:tool.name, desc:tool.desc, image:tool.image, href:tool.href, price:'무료', free:true,
    group:'free-tool', methods:[], keywords:[tool.name, tool.desc, ...meta.k, ...meta.s].join(' '),
    displayName:meta.d, question:meta.q, method:meta.m, color:meta.c, kind:'tool',
    cardKeywords:meta.k, synonyms:meta.s, topics:exploreTopics[tool.id] || [], legacy:[], brandName:[] };
}

// 같은 featureKey 의 옛 카드는 대표 상담 카드 하나로 보인다. 옛 주소·결제·기록은 그대로 둔다.
export function catalogEntries(registry, copy, now = null) {
  const folded = new Set(Object.keys(FOLDED_SERVICES));
  const entries = registry.filter(item => !folded.has(item.id)).map(item => displayService(item, now));
  const tools = FREE_TOOLS.map(toolEntry);
  if (!FLOW_V2) return [...entries, ...tools];
  const represented = new Set();
  const products = listHomeCatalog().map(item => {
    const key = item.legacy.productId;
    const sources = registry.filter(service => service.featureKey === key);
    for (const source of sources) represented.add(source.id);
    const original = entries.find(service => service.featureKey === key);
    const {title,hook,world} = copy.catalog.items[item.id];
    const image = reportArt[item.id] || sources[0]?.image;
    const brandName = [world, ...sources.map(source => source.name)].filter(Boolean);
    return { id:item.id, name:title, desc:hook, image, featureKey:key, won:item.price,
      price:item.price.toLocaleString('ko-KR')+'원', free:false, purchasable:true, href:'/consultations/'+item.id+'/',
      group:groups[item.category] || item.category, methods:original?.methods || (item.id.startsWith('saju-') ? ['saju'] : []),
      represents:sources.map(source => source.id),
      keywords:[key?.startsWith('yeongnyangi-') && '영냥이',title,hook,world,original?.keywords].filter(Boolean).join(' '),
      ...discoveryFields(item.id, {
        brandName,
        legacy:[key?.startsWith('yeongnyangi-') && '영냥이', ...sources.flatMap(source => [source.keys, source.desc])].filter(Boolean),
      }) };
  });
  return [...products, ...entries.filter(entry => !represented.has(entry.id)), ...tools];
}
