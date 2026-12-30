import { exploreTopics } from './explore-topics.mjs';
import { HOME_CATEGORIES, CATEGORY_BY_SERVICE } from './home-categories.mjs';
import { listConceptCatalog, listHomeCatalog } from '../catalog/product-catalog.mjs';
import { cardArtUrl } from '../catalog/question-shelf.mjs';
import { fortuneReturnOffer } from './fortune-return-offer.mjs';
import { FLOW_V2 } from '../flow-v2/flags.mjs';
import { FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey } from '../payment/free-fortune-policy.mjs';
import { FEATURE_KEY_PRICE_TABLE } from '../../worker/lib/paid-feature-registry.js';
import { discoveryMeta, DIRECT_SERVICES, EXPLORE_CONCEPTS, EXPLORE_FOLDS, EXPLORE_ONLY, FREE_TOOLS, FALLBACK_SUGGESTIONS } from '../catalog/service-discovery.mjs';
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

// 카드 그림은 서비스에 있던 캐릭터 그림을 정사각으로 자른 것이다. 어느 그림의 어디를 썼는지는 scripts/images/build-explore-art.mjs 의 표 하나에 있다.
// 새 서비스를 넣을 때 그림이 없으면 explore-catalog.test.mjs 가 막는다. 이용권 안내(points)는 카드 목록에 나오지 않는다.
// 옛 카드는 같은 상품인 대표 상담의 그림을 쓴다.
const PRODUCT_OF = {
  'new-year-ai':'new-year-2027', 'saju-question':'saju-reading', 'fortune-tea-house':'tarot-three', 'love-secret-ai':'love-now', 'master-love-codex':'love-pattern',
  'saju-compatibility':'compatibility', 'life-book-ai':'life-golden-map', heukwol:'year-caution', 'fusion-fortune':'six-arts-fusion',
  'neo-operation-room':'neo-direct-strategy', 'naming-ai':'baby-naming',
};
const cardArt = id => (id === 'points' ? '/images/home/honey-pot-duo-240.webp' : `/images/explore/cards/${PRODUCT_OF[id] || id}-320.webp`);

const cutoff = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const promoLabel = new Intl.DateTimeFormat('ko-KR', {
  timeZone:'Asia/Seoul', month:'long', day:'numeric',
}).format(cutoff - 1) + '까지 무료';

// 살 것이 없는 읽을거리와 도구. 레지스트리에는 가격 대신 성격이 적혀 있다.
const FREE_CONTENT = new Set(['차트 공개', '읽을거리', '기록 도구', '연재 읽을거리']);
function serviceAccess({ price, priceFrom, featureKey }, now) {
  if (price === '무료 시작') return { price:'무료 시작 · 심화 별도', free:false, freeStart:true };
  if (!featureKey && FREE_CONTENT.has(price)) return { price:'무료', free:true };
  // 안에서 고르는 놀이마다 조건이 다른 묶음 화면(미니게임).
  if (price === '대부분 무료') return { price, free:true };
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
  const meta = discoveryMeta(id) || {};
  return { id, name:meta.n || name, desc, image:cardArt(id), methods:service.methods, group:CATEGORY_BY_SERVICE[id],
    href:meta.href || path, featureKey, ...serviceAccess(service, now), keywords:[name, keys, desc, question].filter(Boolean).join(' '),
    ...discoveryFields(id, { legacy:[keys, service.question].filter(Boolean) }) };
}

function discoveryFields(id, { legacy = [], brandName = [], meta = discoveryMeta(id) || {} } = {}) {
  return {
    displayName:meta.d, question:meta.q, method:meta.m, color:meta.c, depth:meta.depth, kind:meta.kind || 'fortune',
    cardKeywords:meta.k || [], synonyms:meta.s || [], topics:exploreTopics[id] || [], legacy, brandName,
    topicIds:meta.t || [], by:meta.by || [], need:meta.need || 'birth', friend:Boolean(meta.friend),
  };
}

function toolEntry(tool) {
  const meta = tool.meta;
  return { id:tool.id, name:tool.name, desc:tool.desc, image:cardArt(tool.id), href:tool.href, price:'무료', free:true,
    group:'free-tool', methods:[], keywords:[tool.name, tool.desc, ...meta.k, ...meta.s].join(' '),
    ...discoveryFields(tool.id, { meta }) };
}

// 주제 탭 → 주제 필터(filters)의 묶음.
const GROUP_BY_TOPIC = { today:'today', love:'love', work:'work', life:'flow', self:'self', family:'family', fun:'self', read:'self' };
const METHOD_FILTER = { 사주:['saju'], 타로:['tarot'] };
function directEntry(item, now) {
  const { id, name, href, desc, featureKey, meta, webOnly } = item;
  return { id, name, desc, image:cardArt(id), methods:METHOD_FILTER[meta.m] || [], group:GROUP_BY_TOPIC[meta.t[0]],
    href, featureKey, ...serviceAccess(item, now), keywords:[name, desc, ...meta.k, ...(meta.s || [])].join(' '),
    ...discoveryFields(id, { meta }), ...(webOnly && { webOnly }) };
}

// 둘러보기에만 더하는 카드(EXPLORE_ONLY). 홈 검색에 두 번 나오지 않게 catalogEntries() 에 섞지 않는다.
// 판매 중인 등급이 하나도 없으면 카드도 없다.
export function exploreOnlyEntries() {
  return EXPLORE_ONLY.flatMap(item => {
    const [lowest] = item.featureKeys.map(featureKey => ({ featureKey, ...FEATURE_KEY_PRICE_TABLE[featureKey] }))
      .filter(product => product.saleEnabled && product.amountKRW > 0).sort((a, b) => a.amountKRW - b.amountKRW);
    if (!lowest) return [];
    const price = lowest.amountKRW.toLocaleString('ko-KR') + '원';
    return [directEntry({ ...item, featureKey:lowest.featureKey, price, priceFrom:item.featureKeys.length > 1 })];
  });
}

// 질문형 상담 카드. 판매가 열렸는지는 서버만 알기 때문에 catalogEntries() 에 섞지 않고 따로 내보낸다.
// 받는 쪽은 readOpenConcepts() 가 돌려준 id 만 보여야 한다. copy 는 public/i18n/<언어>/concept.json.
// 그림은 상담마다 따로 그린 3:4 포스터라, 정사각 칸에서 얼굴이 남는 자리(imagePosition)를 함께 넘긴다.
const textAt = (copy, key) => key.split('.').reduce((node, part) => node?.[part], copy);
export function conceptEntries(copy, items = listConceptCatalog()) {
  return items.filter(item => Object.hasOwn(EXPLORE_CONCEPTS, item.id)).map(item => {
    const meta = EXPLORE_CONCEPTS[item.id];
    const name = textAt(copy, item.titleKey);
    const question = textAt(copy, item.hookKey);
    const href = '/consultations/' + item.id + '/';
    return { id:item.id, name, desc:meta.desc, image:cardArtUrl(item.id, 360), imagePosition:meta.position,
      featureKey:item.legacy.productId, won:item.price, price:item.price.toLocaleString('ko-KR') + '원',
      free:false, purchasable:true, href, consultHref:href, concept:true,
      group:GROUP_BY_TOPIC[meta.t[0]], methods:METHOD_FILTER[meta.m] || [],
      keywords:[name, question, meta.desc, ...meta.k, ...meta.s].join(' '),
      ...discoveryFields(item.id, { meta:{ ...meta, d:name, q:question } }) };
  });
}

// 접힌 카드의 이름과 검색어는 대표 카드가 이어받는다. 옛 이름으로 찾아도 대표 카드가 나온다.
function inheritFolded(entries, foldedEntries) {
  return entries.map(entry => {
    const inherited = foldedEntries.filter(item => EXPLORE_FOLDS[item.id] === entry.id);
    if (!inherited.length) return entry;
    return { ...entry, represents:[...(entry.represents || []), ...inherited.map(item => item.id)],
      synonyms:[...new Set([...entry.synonyms, ...inherited.flatMap(item => item.synonyms)])],
      legacy:[...entry.legacy, ...inherited.flatMap(item => [item.name, ...item.brandName, ...item.legacy])] };
  });
}

// 같은 featureKey 의 옛 카드는 대표 상담 카드 하나로 보인다. 옛 주소·결제·기록은 그대로 둔다.
export function catalogEntries(registry, copy, now = null) {
  const rows = registry.map(item => displayService(item, now));
  const extras = [...FREE_TOOLS.map(toolEntry), ...DIRECT_SERVICES.map(item => directEntry(item, now))];
  const fold = list => inheritFolded(list.filter(item => !EXPLORE_FOLDS[item.id]), list.filter(item => EXPLORE_FOLDS[item.id]));
  if (!FLOW_V2) return fold([...rows, ...extras]);
  const represented = new Set();
  const products = listHomeCatalog().map(item => {
    const key = item.legacy.productId;
    const sources = registry.filter(service => service.featureKey === key);
    for (const source of sources) represented.add(source.id);
    const original = rows.find(service => service.featureKey === key);
    const meta = discoveryMeta(item.id) || {};
    const {title,hook,world} = copy.catalog.items[item.id];
    const name = meta.n || title;
    const brandName = [world, title, ...sources.map(source => source.name)].filter(label => label && label !== name);
    const consultHref = '/consultations/'+item.id+'/';
    return { id:item.id, name, desc:hook, image:cardArt(item.id), featureKey:key, won:item.price,
      price:item.price.toLocaleString('ko-KR')+'원'+(item.deep ? '부터' : ''), free:false, purchasable:true, href:meta.href || consultHref, consultHref,
      group:groups[item.category] || item.category, methods:original?.methods || (item.id.startsWith('saju-') ? ['saju'] : []),
      represents:sources.map(source => source.id),
      keywords:[key?.startsWith('yeongnyangi-') && '영냥이',name,title,hook,world,original?.keywords].filter(Boolean).join(' '),
      ...discoveryFields(item.id, {
        meta, brandName,
        legacy:[key?.startsWith('yeongnyangi-') && '영냥이', ...sources.flatMap(source => [source.keys, source.desc])].filter(Boolean),
      }) };
  });
  return fold([...products, ...rows.filter(entry => !represented.has(entry.id)), ...extras]);
}
