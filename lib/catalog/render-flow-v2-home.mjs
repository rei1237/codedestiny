// FLOW_V2 STEP 2: /ggulggul/ 정적 셸 홈 상품 그리드 렌더러.
// scripts/design/build-home-funnel.mjs 가 templates/home-funnel.html 의 {{flowV2Home}} 자리에 싣는다.
// FLOW_V2 가 false 면 빈 문자열(빈 블록) — 기존 홈은 바이트 단위로 그대로다.
// 카드는 기존 .gk-grid > li > a.gk-card 마크업과 가격 표식 규약(data-cd-price-key 등)을 그대로 쓴다.
import { readFileSync } from 'node:fs';
import { FLOW_V2 } from '../flow-v2/flags.mjs';
import { listHomeCatalog, CATALOG_CATEGORIES } from './product-catalog.mjs';

const KO = JSON.parse(readFileSync(new URL('../../public/i18n/ko/catalog.json', import.meta.url), 'utf8'));

// 서비스 레지스트리에 featureKey 가 없거나 다른 키로 걸린 상품의 진입 경로.
const HREF_FALLBACK = Object.freeze({
  'yeongnyangi-saju-mackerel': { href: '/yeongnyangi/', image: '' },
  'saju-compat-light': { href: '/saju/compatibility/', image: '' },
});

// 레지스트리에 그림이 없는 상품의 카드 그림(카탈로그 id 기준, 320×213). 영냥이 두 상품은 같은 legacy 키를 써서 id 로 나눈다.
const CARD_ART = Object.freeze({
  'saju-reading': '/images/service-introductions/yeongnyangi-saju-320.webp',
  'saju-question': '/images/service-introductions/yeongnyangi-fusion-saju-ziwei-320.webp',
  compatibility: '/images/service-introductions/tea-saju-compat-320.webp',
});

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const lookup = (key) => key && key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), KO);

// 칩 라벨은 catalog.categories.* (i18n/authored/catalog-02.json) 한국어 원문.
export const FLOW_V2_CATEGORY_LABELS = Object.freeze(Object.fromEntries(['all', ...CATALOG_CATEGORIES].map((category) => {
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
  const used = CATALOG_CATEGORIES.filter((category) => items.some((item) => item.category === category));
  const chips = ['all', ...used].map((category, index) =>
    keyed('button', `catalog.categories.${category}`, FLOW_V2_CATEGORY_LABELS[category], ` type="button" role="tab" class="gk-chip" data-flow-v2-filter="${category}" aria-selected="${index === 0}"`)).join('');
  const cards = items.map((item) =>
    `<li data-flow-v2-category="${escape(item.category)}">${renderFlowV2Card(item, registry, { linkTo })}</li>`).join('');
  return '<section class="gk-home-band" id="flowV2Home" aria-labelledby="flowV2HomeTitle" data-cd-no-trans>'
    + `<div class="gk-section-head">${keyed('h2', 'catalog.home.title', lookup('catalog.home.title'), ' class="gk-section-head__title" id="flowV2HomeTitle"')}</div>`
    + `<div class="gk-chips" role="tablist" aria-label="${escape(lookup('catalog.home.chipsLabel'))}" data-catalog-attr="aria-label:catalog.home.chipsLabel">${chips}</div>`
    + `<ul class="gk-grid" id="flowV2HomeGrid">${cards}</ul>`
    + '<script src="/js/core/flow-v2-home.js" defer></script>'
    + '</section>';
}
