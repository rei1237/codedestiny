// FLOW_V2 STEP 2: /ggulggul/ 정적 셸 홈 상품 그리드 렌더러.
// scripts/design/build-home-funnel.mjs 가 templates/home-funnel.html 의 {{flowV2Home}} 자리에 싣는다.
// FLOW_V2 가 false 면 빈 문자열(빈 블록) — 기존 홈은 바이트 단위로 그대로다.
// 카드는 기존 .gk-grid > li > a.gk-card 마크업과 가격 표식 규약(data-cd-price-key 등)을 그대로 쓴다.
import { readFileSync } from 'node:fs';
import { FLOW_V2 } from '../flow-v2/flags.mjs';
import { listHomeCatalog, CATALOG_CATEGORIES } from './product-catalog.mjs';
import { FOLDED_SERVICES } from './service-discovery.mjs';
import { HOME_CATEGORIES, CATEGORY_BY_SERVICE } from '../marketing/home-categories.mjs';
import { renderServiceCard } from '../marketing/yehwa-home.mjs';

const KO = JSON.parse(readFileSync(new URL('../../public/i18n/ko/catalog.json', import.meta.url), 'utf8'));
// 덧붙인 운세 카드 이름의 번역 키(home.svcName.<서비스 id>, i18n/authored/core-06.json·core-07.json).
const SERVICE_NAMES = JSON.parse(readFileSync(new URL('../../public/i18n/ko.json', import.meta.url), 'utf8')).home?.svcName || {};

// 서비스 레지스트리에 featureKey 가 없거나 다른 키로 걸린 상품의 진입 경로.
const HREF_FALLBACK = Object.freeze({
  'yeongnyangi-saju-mackerel': { href: '/yeongnyangi/', image: '' },
  'saju-compat-light': { href: '/saju/compatibility/', image: '' },
});

// 레지스트리에 그림이 없는 상품의 카드 그림(카탈로그 id 기준, 320×213). 영냥이 두 상품은 같은 legacy 키를 써서 id 로 나눈다.
const CARD_ART = Object.freeze({
  'saju-reading': '/images/service-introductions/saju-reading-card-320.webp',
  'saju-question': '/images/service-introductions/saju-question-card-320.webp',
  compatibility: '/images/service-introductions/saju-compatibility-card-320.webp',
});

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const lookup = (key) => key && key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), KO);

// 칩 라벨은 catalog.categories.* (i18n/authored/catalog-02.json) 한국어 원문.
// 2026-12-25 사용자 요청: 그리드에서 빠진 운세가 없게 한다. 상품 12개(결제 동선 /consultations/<id>/)는 그대로 두고,
// 그 뒤에 홈 분류 정본(lib/marketing/home-categories.mjs)에 있는 나머지 운세를 기존 진입 경로 카드로 잇는다.
// 칩은 상품 분류에 홈 분류에만 있는 셋(나·마음, 질문·신탁, 가족·생활)을 더한다.
export const FLOW_V2_GRID_CATEGORIES = Object.freeze([...CATALOG_CATEGORIES, 'self', 'ask', 'family']);
const isTarot = (service) => /^tarot/.test(service.id) || (service.methods || []).includes('tarot');
const isCompatibility = (service) => /compat/.test(service.id) || /궁합/.test(service.name || '');
// 홈 분류 → 칩. 새 홈 분류가 생기면 여기 없어서 빌드가 멈춘다(조용히 빠지지 않는다).
const CHIPS_BY_HOME_CATEGORY = Object.freeze({
  today: () => ['today'],
  love: (service) => (isCompatibility(service) ? ['love', 'compatibility'] : ['love']),
  work: () => ['money-work'],
  flow: () => ['life-flow'],
  self: () => ['self'],
  ask: (service) => (isTarot(service) ? [] : ['ask']),
  family: () => ['family'],
});

// 상품 카드가 이미 대표하는 서비스(같은 featureKey)와 접힌 옛 카드는 빼고, 홈 분류 순서대로 돌려준다.
export function listFlowV2Extras(registry = []) {
  const represented = new Set(listHomeCatalog().map((item) => item.legacy.productId));
  const folded = new Set(Object.keys(FOLDED_SERVICES));
  const extras = [];
  for (const category of HOME_CATEGORIES) {
    const pick = CHIPS_BY_HOME_CATEGORY[category.id];
    if (!pick) throw new Error(`FLOW_V2 home grid needs a chip for home category: ${category.id}`);
    for (const key of Object.keys(CATEGORY_BY_SERVICE)) {
      if (CATEGORY_BY_SERVICE[key] !== category.id) continue;
      const service = registry.find((row) => row && row.id === key);
      if (!service || folded.has(service.id) || !(service.href || service.action)) continue;
      if (service.featureKey && represented.has(service.featureKey)) continue;
      const categories = [...new Set([...pick(service), ...(isTarot(service) ? ['tarot'] : [])])];
      extras.push({ service, categories });
    }
  }
  return extras;
}

// 레지스트리에 그림이 없는 운세는 같은 높이의 빈 그림 자리를 넣어 옆 카드와 제목 줄을 맞춘다(그리드 전용).
// 제목에 번역 키를 달아 해외판 프리렌더가 이름을 그 언어로 바꾼다. 한글 이름인데 키가 없거나 원문이 어긋나면 빌드를 멈춘다.
function renderExtraCard(service) {
  const named = SERVICE_NAMES[service.id];
  if (named !== service.name && (named || /[가-힣]/.test(service.name || ''))) throw new Error('FLOW_V2 home grid needs home.svcName.' + service.id + ' = ' + service.name);
  let card = renderServiceCard(service, named ? { titleKey: 'home.svcName.' + service.id } : {});
  // 단일 금액은 상품 카드와 같은 표식(data-catalog-won)을 달아 한 그리드 안의 해외판 금액 표기를 catalog.sheet.won 하나로 맞춘다.
  card = card.replace(/(<span class="gk-card__price"[^>]*)>([\d,]+)원<\/span>/, (match, open, amount) =>
    open + ' data-catalog-won="' + Number(amount.replace(/,/g, '')) + '">' + amount + '원</span>');
  if (service.image) return card;
  const body = '<span class="gk-card__body">';
  if (card.split(body).length !== 2) throw new Error('FLOW_V2 home grid cannot place the art slot: ' + service.id);
  return card.replace(body, '<span class="gk-card__media gk-flow-v2__art-slot" aria-hidden="true"></span>' + body);
}

// 상품 카드는 자기 상품 분류 칩에 더해, 같은 상품의 옛 서비스가 속한 홈 분류 칩(상품 분류에 없는 것만)에서도 보인다.
// 예: 작명 상품은 "가족·생활" 칩에서도 찾을 수 있다.
function productChips(item, registry) {
  const extra = (registry || []).filter((row) => row && row.featureKey === item.legacy.productId)
    .flatMap((row) => (CHIPS_BY_HOME_CATEGORY[CATEGORY_BY_SERVICE[row.id]] || (() => []))(row))
    .filter((chip) => !CATALOG_CATEGORIES.includes(chip) || chip === 'today');
  return [...new Set([item.category, ...extra])];
}

export const FLOW_V2_CATEGORY_LABELS = Object.freeze(Object.fromEntries(['all', ...FLOW_V2_GRID_CATEGORIES].map((category) => {
  const label = lookup(`catalog.categories.${category}`);
  if (!label) throw new Error(`FLOW_V2 home chip needs catalog.categories.${category}`);
  return [category, label];
})));

// 해외 로케일: 셸 번역기(js/cd-lang-native.js)는 코어 사전만 읽어 catalog 네임스페이스를 모른다.
// 그래서 카드 문구는 data-cd-trans 대신 data-catalog-key 로 표시하고, js/core/flow-v2-home.js 가
// /i18n/<locale>/catalog.json 으로 바꾼다. 로케일 셸(/en·/ja·/zh·/zh-tw)은 빌드 때
// scripts/prerender-locale-shell-translations.mjs 가 같은 키로 미리 번역한다. 섹션 전체에
// data-cd-no-trans 를 둬 셸의 한국어 역조회 수선이 이 문구를 건드리지 않게 한다.
const keyed = (tag, key, text, attrs = '') => `<${tag}${attrs} data-catalog-key="${escape(key)}">${escape(text)}</${tag}>`;
const won = (amount) => `${Number(amount).toLocaleString('ko-KR')}원`;

function destination(item, registry) {
  const key = item.legacy.productId;
  const service = (registry || []).find((row) => row && row.featureKey === key);
  if (service?.href) return { href: service.href, image: service.image || '' };
  const fallback = HREF_FALLBACK[key];
  if (!fallback) throw new Error(`FLOW_V2 home card needs a destination: ${item.id} (${key})`);
  return fallback;
}

// STEP 3: 카드는 새 상품 화면(/consultations/<catalogId>/)으로 간다. linkTo:'legacy' 는 기존 상품 페이지로 바로 보낸다(대조·롤백용).
export function renderFlowV2Card(item, registry, { linkTo = 'product-screen' } = {}) {
  const legacy = destination(item, registry);
  const href = linkTo === 'legacy' ? legacy.href : `/consultations/${item.id}/`;
  const image = legacy.image || CARD_ART[item.id] || '';
  const featureKey = item.legacy.productId;
  const title = lookup(item.titleKey) || item.id;
  const hook = lookup(item.hookKey);
  const world = lookup(item.worldNameKey);
  const media = image
    ? `<span class="gk-card__media"><img src="${escape(image)}" width="320" height="213" alt="" loading="lazy" decoding="async"></span>`
    : '';
  return `<a class="gk-card" href="${escape(href)}" data-cd-service-id="flow-v2-${escape(item.id)}" data-cd-catalog-id="${escape(item.id)}"`
    // 상품 화면(/consultations/<id>/)이 곧 상세·가격 안내다. 공용 미리보기 시트(data-pvw-paid)를 붙이면 카드 클릭을 가로채
    // 같은 소개를 한 번 더 보여 준 뒤에야 이동한다(2026-12-19 브라우저 실측). legacy 대조 모드만 예전처럼 시트를 연다.
    + ` data-cd-price-key="${escape(featureKey)}" data-feature-key="${escape(featureKey)}"${linkTo === 'legacy' ? ' data-pvw-paid="1"' : ''}>`
    + media + '<span class="gk-card__body">'
    + (world ? keyed('span', item.worldNameKey, world, ' class="gk-card__kicker"') : '')
    + (lookup(item.titleKey) ? keyed('span', item.titleKey, title, ' class="gk-card__title"') : `<span class="gk-card__title">${escape(title)}</span>`)
    + (hook ? keyed('span', item.hookKey, hook, ' class="gk-card__desc"') : '')
    + `<span class="gk-card__meta"><span class="gk-card__price" data-cd-play-price data-cd-play-feature="${escape(featureKey)}" data-catalog-won="${Number(item.price)}">${escape(won(item.price))}</span></span>`
    + '</span></a>';
}

export function renderFlowV2Home({ registry = [], enabled = FLOW_V2, linkTo = 'product-screen' } = {}) {
  if (!enabled) return '';
  const items = listHomeCatalog();
  // legacy 대조 모드는 상품 카드만 비교한다.
  const extras = linkTo === 'legacy' ? [] : listFlowV2Extras(registry);
  const chipsOf = new Map(items.map((item) => [item.id, productChips(item, registry)]));
  const used = FLOW_V2_GRID_CATEGORIES.filter((category) => items.some((item) => chipsOf.get(item.id).includes(category))
    || extras.some((extra) => extra.categories.includes(category)));
  const chips = ['all', ...used].map((category, index) =>
    keyed('button', `catalog.categories.${category}`, FLOW_V2_CATEGORY_LABELS[category], ` type="button" role="tab" class="gk-chip" data-flow-v2-filter="${category}" aria-selected="${index === 0}"`)).join('');
  const cards = items.map((item) =>
    `<li data-flow-v2-category="${escape(chipsOf.get(item.id).join(' '))}">${renderFlowV2Card(item, registry, { linkTo })}</li>`).join('');
  // 덧붙인 카드는 홈 분류 섹션과 같은 카드(renderServiceCard)라 셸 번역기가 그대로 옮긴다. 그래서 data-cd-no-trans 는
  // 섹션 전체가 아니라 catalog 네임스페이스로 번역하는 부분(제목·칩·상품 카드·아래 버튼)에만 둔다.
  // 처음에는 상품 12개만 보이고(hidden), 칩이나 "운세 더 보기"를 누르면 js/core/flow-v2-home.js 가 연다.
  const more = extras.length
    ? `<ul class="gk-grid gk-flow-v2__more" id="flowV2HomeMore" hidden>${extras.map(({ service, categories }) =>
      `<li data-flow-v2-category="${escape(categories.join(' '))}">${renderExtraCard(service)}</li>`).join('')}</ul>`
      + '<div class="gk-flow-v2__foot" data-cd-no-trans>'
      + `<button type="button" class="gk-flow-v2__more-btn" data-flow-v2-more aria-controls="flowV2HomeMore" aria-expanded="false">${keyed('span', 'catalog.home.more', lookup('catalog.home.more'))}<span class="gk-flow-v2__more-count">+${extras.length}</span></button>`
      + keyed('a', 'catalog.home.browseAll', lookup('catalog.home.browseAll'), ' class="gk-section-head__link" href="/ggulggul/?action=cdOpenAllFortunes" data-action="cdOpenAllFortunes"')
      + '</div>'
    : '';
  return '<section class="gk-home-band" id="flowV2Home" aria-labelledby="flowV2HomeTitle">'
    + '<div class="gk-flow-v2__core" data-cd-no-trans>'
    + `<div class="gk-section-head">${keyed('h2', 'catalog.home.title', lookup('catalog.home.title'), ' class="gk-section-head__title" id="flowV2HomeTitle"')}</div>`
    + `<div class="gk-chips" role="tablist" aria-label="${escape(lookup('catalog.home.chipsLabel'))}" data-catalog-attr="aria-label:catalog.home.chipsLabel">${chips}</div>`
    + `<ul class="gk-grid" id="flowV2HomeGrid">${cards}</ul>`
    + '</div>' + more
    + '<script src="/js/core/flow-v2-home.js" defer></script>'
    + '</section>';
}
