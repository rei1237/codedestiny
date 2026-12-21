import { exploreTopics } from './explore-topics.mjs';
import { HOME_CATEGORIES, CATEGORY_BY_SERVICE } from './home-categories.mjs';
import { listHomeCatalog } from '../catalog/product-catalog.mjs';
import { fortuneReturnOffer } from './fortune-return-offer.mjs';
import { FLOW_V2 } from '../flow-v2/flags.mjs';
import { FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey } from '../payment/free-fortune-policy.mjs';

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

const aliases = {
  헤어진사람: ['재회','궁합'], 전남친: ['재회'], 전여친: ['재회'], 돈: ['재물','사업','수입'],
  시험: ['학업','진로','공부','적성'], 조심할때: ['흑월의경고','올해조심할때'],
  썸: ['연애','궁합'], 취업: ['직업','진로','이직'], 연예운:['연애'], 사쥬:['사주'], 타루:['타로'],
};
const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const normalize = text => text.toLowerCase().replace(/[\s·,?!:~]+/g,'');
const chosung = text => text.replace(/[가-힣]/g,ch=>initials[Math.floor((ch.charCodeAt(0)-44032)/588)]);

export function searchCatalog(items, query) {
  const term = normalize(query);
  if (!term) return items;
  const alternatives = Object.hasOwn(aliases,term) ? aliases[term] : [];
  const initial = /^[ㄱ-ㅎ]+$/.test(term);
  const rank = item => {
    const name = normalize(item.name);
    if (name === term) return 0;
    if (name.includes(term) || (initial && chosung(name).includes(term))) return 1;
    const text = normalize(item.keywords);
    const topics = exploreTopics[item.id] || [];
    if (alternatives.some(word=>text.includes(word))) return 2;
    if (term === '무료' && item.free) return 2;
    if (term === '무료') return -1;
    if (text.includes(term) || (initial && chosung(text).includes(term))) return 3;
    return topics.some(topic => normalize(topic).includes(term)) ? 4 : -1;
  };
  return items.map(item=>({item,score:rank(item)})).filter(hit=>hit.score>=0)
    .sort((a,b)=>a.score-b.score).map(hit=>hit.item);
}

// Keep the legacy registry intact. A report and its original service can
// appear side by side in search, so give each a distinct scene.
const reportArt = {
  compatibility: '/images/service-introductions/nakshatra-compat-320.webp',
  'saju-reading': '/assets/yeongnyangi/readings/saju-room.webp',
  'saju-question': '/assets/yeongnyangi/hat/wind-gallery-v1.webp'
};
const serviceArt = {
  'saju-compatibility': '/images/free-list/compatibility-320.webp',
  'saju-fpti': '/images/mini-games/saju-fpti-320.webp',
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
    href:path, featureKey, ...serviceAccess(service, now), keywords:[name, keys, desc, question].filter(Boolean).join(' ') };
}

export function catalogEntries(registry, copy, now = null) {
  const entries = registry.map(item => displayService(item, now));
  if (!FLOW_V2) return entries;
  const products = listHomeCatalog().map(item => {
    const key = item.legacy.productId;
    const original = entries.find(service => service.featureKey === key);
    const source = registry.find(service => service.featureKey === key);
    const {title,hook,world} = copy.catalog.items[item.id];
    const image = reportArt[item.id] || source?.image;
    return { id:item.id, name:title, desc:hook, image, featureKey:key, won:item.price,
      price:item.price.toLocaleString('ko-KR')+'원', free:false, purchasable:true, href:'/consultations/'+item.id+'/',
      group:groups[item.category] || item.category, methods:original?.methods || (item.id.startsWith('saju-') ? ['saju'] : []),
      keywords:[key?.startsWith('yeongnyangi-') && '영냥이',title,hook,world,original?.keywords].filter(Boolean).join(' ') };
  });
  return [...products, ...entries];
}
