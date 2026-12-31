// 둘러보기 카드의 화면용 값. 서버에서 만들어 화면(클라이언트)에 넘긴다. 카탈로그 전체는 클라이언트에 싣지 않는다.
// 방식·주제·담당은 전부 id 로 넘겨서, 외국어 화면의 데이터에 한국어가 섞이지 않게 한다.
import { listConceptCatalog } from '../catalog/product-catalog.mjs';
import { catalogEntries, conceptEntries, exploreOnlyEntries } from './explore-catalog.mjs';
import { METHOD_GROUPS, SHELVES } from './explore-view.mjs';
import { guideChoices } from './garden-guide.mjs';
import { CONCERNS } from '../catalog/service-discovery.mjs';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '../payment/free-fortune-policy.mjs';

const PROMO_END = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const DEEP_WON = 10_000;
const DRAW_METHODS = new Set(['타로', ...METHOD_GROUPS.oracle.filter(method => method !== '혈액형')]);
// 추천 이유 문구가 따로 있는 방식. 나머지는 묶음 안의 순번으로 서로 구별만 한다.
const WAYS = {
  사주:'saju', 타로:'tarot', '인도 별점':'vedic', '서양 별자리':'astrology', 자미두수:'ziwei', 숙요:'sukuyo',
  신탁:'oracle', 상담:'talk', 궁합:'match',
};
const ASKED = new Set([...SHELVES.find(shelf => shelf.id === 'asked').items, ...CONCERNS.flatMap(concern => concern.items)]);
// 고민마다 딱 맞는 질문형 상담 하나. 판매가 닫히면 카드가 없어서 저절로 빠진다. 홈과 함께 쓰는 CONCERNS 에는 넣지 않는다.
const WORRY_CONCEPTS = { heart:'crush-reading', reunion:'reunion-reading', compat:'marriage-secret', money:'money-bowl', self:'nine-charm' };
// 비교 목록을 다섯 개로 줄여도 연이의 추천이 남도록 기본 상담과 질문형 상담 다음에 배치한다.
export const WORRY_ITEMS = Object.fromEntries(CONCERNS.map(({ id, items:[first, ...rest] }) => {
  const recommended = (guideChoices[id] || []).map(([key]) => key);
  return [id, [...new Set([first, WORRY_CONCEPTS[id], ...recommended, ...rest].filter(Boolean))]];
}));

function methodIds(method) {
  const group = Object.keys(METHOD_GROUPS).find(id => METHOD_GROUPS[id].includes(method));
  // 새 방식이 묶음 없이 들어오면 "좁히기"에서 조용히 사라지므로 빌드에서 멈춘다.
  if (!group) throw new Error('explore-cards: 방식 묶음이 없는 값 ' + method);
  return { m:group, way:WAYS[method] || group + METHOD_GROUPS[group].indexOf(method) };
}

const wonIn = text => Number((/([\d,]+)원/.exec(text)?.[1] || '0').replaceAll(',', ''));
function access(entry) {
  if (entry.freeStart) return { k:'start' };
  if (entry.free) return { k:/대부분/.test(entry.price) ? 'mostly' : 'free' };
  if (entry.purchasable) return { k:/부터/.test(entry.price) ? 'from' : 'won', w:wonIn(entry.price) };
  if (/포함/.test(entry.price)) return { k:'bundle' };
  // 음악은 듣기가 무료이고 곡 내려받기만 유료다.
  if (entry.id === 'music') return { k:'mostly' };
  return { k:/다시 보기/.test(entry.price) ? 'owned' : 'other' };
}
const same = (a, b) => a.k === b.k && a.w === b.w;

const isDeep = entry => Boolean(entry.purchasable && (entry.concept || entry.consultHref || entry.method === '상담'
  || entry.depth || wonIn(entry.price) >= DEEP_WON));

function toCard(entry, later = entry) {
  const now = access(entry);
  const after = access(later);
  const tags = [ASKED.has(entry.id) && 'asked', entry.friend && 'friend', DRAW_METHODS.has(entry.method) && 'draw',
    (isDeep(entry) || isDeep(later)) && 'deep'].filter(Boolean);
  return {
    id:entry.id, q:entry.question, n:entry.name, by:entry.by, href:entry.href, t:entry.topicIds.filter(topic => topic !== 'read'),
    ...methodIds(entry.method), need:entry.need, tags, now,
    ...(entry.topicIds.includes('read') && { read:true }), ...(entry.concept && { concept:true, pos:entry.imagePosition }),
    ...(entry.featureKey && { fk:entry.featureKey }), ...(!same(now, after) && { after }),
  };
}

// 무료 행사 중 값(now)과 끝난 뒤 값(after)을 함께 싣는다. 화면이 시각을 보고 고르므로 새로 배포하지 않아도 1월 1일에 바뀐다.
// app: 앱 빌드면 앱에서 팔지 않는 카드를 뺀다.
export function exploreCards(registry, copy, { app = false } = {}) {
  const later = new Map(catalogEntries(registry, copy, PROMO_END).map(entry => [entry.id, entry]));
  const entries = [...catalogEntries(registry, copy, PROMO_END - 1).filter(entry => entry.kind !== 'pass'), ...exploreOnlyEntries()];
  return entries.filter(entry => !(app && entry.webOnly)).map(entry => toCard(entry, later.get(entry.id)));
}

// 판매가 열린 것만 보여야 하므로 목록에 섞지 않고 따로 넘긴다.
// keys: 언어만 바뀐 화면에서 질문·이름을 다시 읽을 concept.json 안의 자리.
export function exploreConceptCards(copy, items = listConceptCatalog()) {
  const keys = new Map(items.map(item => [item.id, [item.hookKey, item.titleKey]]));
  return conceptEntries(copy, items).map(entry => ({ ...toCard(entry), keys:keys.get(entry.id) }));
}

// 외국어 화면: 질문·이름만 바꾼다. 번역이 빠지면 한국어가 섞이므로 빌드에서 멈춘다.
/** 외국어 셸은 /en/ 처럼 언어 바로 아래에 있다. 셸에서 여는 카드면 그 주소를, 아니면 null 을 준다. */
export function localizedShellHref(href, segment) {
  return href.startsWith('/ggulggul/?action=') ? '/' + segment + href.slice('/ggulggul'.length) : null;
}

export function localizeCards(cards, texts, localizeHref) {
  return cards.map(card => {
    const text = texts[card.id];
    if (!text?.q || !text?.n) throw new Error('explore-cards: 번역이 없는 카드 ' + card.id);
    return { ...card, q:text.q, n:text.n, href:localizeHref(card.href) };
  });
}
