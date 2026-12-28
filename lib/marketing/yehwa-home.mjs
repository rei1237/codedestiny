// Presentation groups only. The original registry retains every tag and entry.
// 2026-12-11 UX 재구성: 고민 그룹은 홈 카테고리 정본(home-categories.mjs)에서 파생한다(정본 하나).
import { HOME_CATEGORIES, CATEGORY_BY_SERVICE } from './home-categories.mjs';
import { ONE_QUESTION_HREF } from './one-question-entry.mjs';
import { FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey } from '../payment/free-fortune-policy.mjs';
export const HOME_CONCERN_GROUPS = HOME_CATEGORIES.map(category => ({ id: category.id, label: category.label, purposes: [...category.legacyPurposes] }));
import { SAJU_BUNDLE_DECISION_FACTS } from './decision-facts.mjs';
import { hc } from './home-card-copy.mjs';
import { WORRY_IDS } from './explore-view.mjs';
import { FREE_PROMO_COPY_KO, FREE_PROMO_FEATURED, freePromoItemHref } from './free-promo.mjs';
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function concernServices(catalog, group) {
  return catalog.filter(item => group.purposes.some(tag => item.purposes?.includes(tag))).slice(0, 3);
}
// 2026-11-16 상황형 첫 화면: 카드마다 질문 1·결과 1·버튼 1. 목적지·가격은 기존 카탈로그에서만 읽는다.
// 한국어 화면 전용이다(다른 언어는 바로 아래 무료 카드가 같은 진입을 번역해 보여 준다).
// 2026-11-18 카드 공통 규격: 아트(고정 비율)·상태 배지·제목·한 줄 설명·받는 결과·CTA. 문구는 home-card-copy.mjs.
// ① 지금 무료로 시작(무료 2장, 첫 장이 대표) → ② 더 깊이 보기(유료 흑월 + 아래 라이트 사주).
// 2026-11-19: 무료 두 카드는 160px 컷아웃 대신 같은 달빛정원 시리즈의 3:2 일러스트(640×427)를 쓴다(레티나에서도 선명).
const FREE_CARD_ART = { natal: '/images/service-introductions/saju-640.webp', tarot: '/images/service-introductions/tarot-640.webp' };
const SITUATIONS = [
  { promo: 'natal', block: 'free', featured: true },
  { promo: 'tarot', block: 'free' },
];
const HEUKWOL_PREVIEW = [
  ['타고난 성향', '되풀이되는 선택과 관계 습관'],
  ['주제별 대응', '재물·연애·관계·일과 생활 점검'],
  ['10년의 흐름', '대운과 대한, 조심할 해와 올해의 판세'],
  ['월별 흐름', '1~12월에 살펴볼 신호와 대응'],
  ['다음 선택', '대안을 고르는 기준과 실천 목록'],
];
// 새 상담서(4판)의 장 제목만 옮긴 거울이다. 장 순서·제목은 worker/lib/heukwol-report.js 의 HEUKWOL_V4_CHAPTERS 이고 home-situation-cards 테스트가 맞춰 본다.
// 열두 달의 제목은 사람마다 그달의 영역·등급으로 바뀌므로 여기서는 공통 이름으로 적는다.
const HEUKWOL_CHAPTER_TITLES = [
  ["흑월의 판결","타고난 성향 · 사주가 말하는 당신","타고난 성향 · 명반이 말하는 당신","타고난 약점과 처방 · 이렇게 하면 도움이 돼요"],
  ["연애 · 가까워질수록 드러나는 균열","재물 · 돈이 새는 조건","관계·동업·가족 · 책임이 엉키는 지점","일 · 판을 바꾸는 조건","건강·안전 · 무리가 쌓이는 신호"],
  ["대운 10년 · 지금 지나는 큰 계절","대한 10년 · 명반이 가리키는 큰 방","위험 연도 지도 · 10년 중 조심할 해","올해 총평 · 한 해의 판세"],
  ["1월 · 흐름과 선택","2월 · 흐름과 선택","3월 · 흐름과 선택","4월 · 흐름과 선택","5월 · 흐름과 선택","6월 · 흐름과 선택","7월 · 흐름과 선택","8월 · 흐름과 선택","9월 · 흐름과 선택","10월 · 흐름과 선택","11월 · 흐름과 선택","12월 · 흐름과 선택"],
  ["질문에 대한 답 · 흑월의 직답","1년 작전표 · 달마다 할 일"],
];
// Verbatim service introduction from the public /heukwol/ cover; no generated report content.
const HEUKWOL_PUBLIC_INTRO = '타고난 성향과 반복되는 선택부터 살펴봐요. 연애·재물·인간관계·안전·건강의 점검과 선택한 해의 열두 달 대응을 27장에 담아요.';
export const renderHeukwolPreview = () => `<details class="yh-chapter-preview"><summary class="yh-chapter-preview__toggle"><svg class="yh-chapter-preview__book" width="17" height="17" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 5.5C8 4 5.5 3.7 3 4.5V15c2.5-.8 5-.5 7 1 2-1.5 4.5-1.8 7-1V4.5c-2.5-.8-5-.5-7 1Zm0 0V16" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg><span class="yh-featured-short" aria-hidden="true" data-cd-trans="home.gk.featuredChaptersShort">목차</span><span class="yh-chapter-preview__show">챕터 자세히 보기</span><span class="yh-chapter-preview__hide">챕터 접기</span></summary><div class="yh-chapter-preview__panel" tabindex="0" role="region" aria-label="상담서 목차"><header class="yh-chapter-preview__front"><p class="yh-chapter-preview__kicker">흑월 상담서 · 목차 미리보기</p><p class="yh-chapter-preview__intro">${escape(HEUKWOL_PUBLIC_INTRO)}</p><p class="yh-chapter-preview__note">결제 없이 목차를 확인할 수 있어요.</p></header><ol class="yh-chapter-preview__parts" aria-label="상담서 목차">${HEUKWOL_PREVIEW.map(([title, desc], index) => `<li class="yh-chapter-preview__part${title === '월별 흐름' ? ' yh-chapter-preview__part--months' : ''}"><div class="yh-chapter-preview__heading"><span class="yh-chapter-preview__number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><div><strong>${escape(title)}</strong><small>${escape(desc)}</small></div></div><ul class="yh-chapter-preview__titles">${HEUKWOL_CHAPTER_TITLES[index].map(chapter => `<li>${escape(chapter)}</li>`).join('')}</ul></li>`).join('')}</ol></div></details>`;
export function renderSituationCards(catalog) {
  const rows = SITUATIONS.map(row => {
    const id = row.promo || row.service;
    const copy = { title: hc(`homeCards.${id}.title`), desc: hc(`homeCards.${id}.desc`), cta: hc(`homeCards.${id}.cta`) };
    if (row.promo) {
      const item = FREE_PROMO_FEATURED.find(entry => entry.id === row.promo);
      if (!item?.action) throw new Error(`Missing free promo entry: ${row.promo}`);
      return { ...row, ...copy, result: hc(`homeCards.${id}.result`), href: freePromoItemHref(item), action: item.action, serviceId: item.serviceId, image: FREE_CARD_ART[id] || item.image, imgW: FREE_CARD_ART[id] ? 640 : 160, imgH: FREE_CARD_ART[id] ? 427 : 160 };
    }
    const item = catalog.find(entry => entry.id === row.service);
    if (!item?.href || !item.featureKey || !/^\d[\d,]*원$/.test(item.price || '') || !item.resultFormat) throw new Error(`Missing paid situation entry: ${row.service}`);
    return { ...row, ...copy, result: item.resultFormat, href: item.href, serviceId: item.id, image: item.image, imgW: 320, imgH: 213, featureKey: item.featureKey, price: item.price };
  });
  const card = row => `<li class="yh-situation ${row.price ? 'yh-situation--paid' : 'yh-situation--free'}${row.featured ? ' yh-situation--featured' : ''}"><div class="yh-situation__art-wrap"><img class="yh-situation__art" src="${escape(row.image)}" width="${row.imgW}" height="${row.imgH}" alt="" loading="lazy" decoding="async"><span class="yh-badge ${row.price ? 'yh-badge--paid' : 'yh-badge--free'}">${escape(hc(row.price ? 'homeCards.badge.paid' : 'homeCards.badge.free'))}</span>${row.featured ? `<span class="yh-badge yh-badge--pick">${escape(hc('homeCards.badge.pick'))}</span>` : ''}</div><div class="yh-situation__copy"><p class="yh-situation__q">${escape(row.title)}</p><p class="yh-situation__desc">${escape(row.desc)}</p><p class="yh-situation__result"><strong>${escape(hc('homeCards.result.label'))}</strong> ${escape(row.result)}</p>${row.service === 'heukwol' ? renderHeukwolPreview() : ''}</div><a class="cd-yehwa-button ${row.price ? 'cd-yehwa-button--secondary' : 'cd-yehwa-button--primary'} yh-situation__cta${row.service === 'heukwol' ? ' yh-chapter-cta' : ''}" href="${escape(row.href)}" data-cd-service-id="${escape(row.serviceId)}"${row.action ? ` data-action="${escape(row.action)}"` : ''}${row.featureKey ? ` data-cd-price-key="${escape(row.featureKey)}"` : ''}><span>${escape(row.cta)}</span>${row.price ? `<span class="yh-situation__price" data-cd-play-price data-cd-play-feature="${escape(row.featureKey)}">${escape(row.price)}</span>` : ''}</a></li>`;
  const list = block => `<ul class="yh-situations__list yh-situations__list--${block}">${rows.filter(row => row.block === block).map(card).join('')}</ul>`;
  return `<section class="yh-situations" aria-labelledby="yhSituationsTitle" data-cd-funnel-section="situation_pick" data-cd-no-trans data-cd-korean-only><h2 class="yh-block__title" id="yhSituationsTitle">${escape(hc('homeCards.blockFree.title'))}</h2>${list('free')}</section>`;
}

// Supplemental discovery only. Keep the existing situation cards and free/paid policies intact.
export function renderLightSajuAndMasters() {
  const facts = SAJU_BUNDLE_DECISION_FACTS;
  if (!(facts.amountKRW > 0)) throw new Error('Missing Light Saju price');
  const masters = [['ziwei', '무성 · 자미두수 기본'], ['sukuyo', '서한비 · 숙요점 기본'], ['vedic', '윤달 · 베다점 기본'], ['astro', '윤달 · 서양점성술 기본']];
  const values = ['v1', 'v2', 'v3'].map(key => `<li>${escape(hc('homeCards.light.' + key))}</li>`).join('');
  const light = `<article class="yh-light-saju"><img class="yh-light-saju__art" src="/images/home/illustrated/method-saju-160.webp" width="160" height="160" alt="" loading="lazy" decoding="async"><div class="yh-light-saju__body"><h3 id="yhLightSajuTitle">${escape(hc('homeCards.light.title'))}</h3><p>${escape(hc('homeCards.light.lead'))}</p><ul class="yh-light-saju__facts">${values}</ul></div><div class="yh-light-saju__buy"><p class="yh-light-saju__price"><span class="yh-badge yh-badge--paid">${escape(hc('homeCards.badge.paid'))}</span> <strong data-cd-play-price data-cd-play-feature="${facts.featureKey}">${escape(facts.priceLabel)}</strong> <small>${escape(hc('homeCards.light.priceNote'))}</small></p><a class="cd-yehwa-button cd-yehwa-button--secondary yh-chapter-cta" href="/ggulggul/?action=cdOneStepFreeSajuEntry&amp;section=summaryCard" data-cd-light-saju-details><span>${escape(hc('homeCards.light.cta'))}</span></a><p class="yh-light-saju__hint">${escape(hc('homeCards.light.ctaHint'))}</p></div></article>`;
  const engines = masters.map(([id, title]) => { const item = FREE_PROMO_FEATURED.find(entry => entry.id === id); if (!item?.action && !item?.href) throw new Error('Missing free master entry: ' + id); return `<li><a href="${escape(freePromoItemHref(item))}" ${item.action ? `data-action="${escape(item.action)}" ` : ''}data-cd-service-id="${escape(item.serviceId)}"><span class="yh-basic-masters__art-wrap"><img src="${escape(item.image)}" width="160" height="160" alt="" loading="lazy" decoding="async"><span class="yh-badge yh-badge--free">${escape(hc('homeCards.badge.free'))}</span></span><strong>${escape(title)}</strong><span class="yh-basic-masters__line"><b>${escape(hc('homeCards.look.label'))}</b> ${escape(hc('homeCards.' + id + '.look'))}</span><span class="yh-basic-masters__line"><b>${escape(hc('homeCards.get.label'))}</b> ${escape(hc('homeCards.' + id + '.get'))}</span><span class="yh-basic-masters__cta">${escape(item.cta)} <span aria-hidden="true">→</span></span></a></li>`; }).join('');
  return `<section class="yh-supplement" aria-labelledby="yhLightSajuTitle" data-cd-no-trans data-cd-korean-only>${light}<nav class="yh-basic-masters" aria-labelledby="yhMapTitle"><h2 class="yh-block__title" id="yhMapTitle">${escape(hc('homeCards.blockMap.title'))}</h2><p class="yh-basic-masters__note" role="note"><strong>${escape(hc('homeCards.billing.free'))}</strong> ${escape(hc('homeCards.billing.paid'))}</p><ul>${engines}</ul></nav></section>`;
}

// ── 2026-12-11 꿀꿀 홈 재구성(설계 B) ──────────────────────────────────────────────
// 홈 = 허브: 히어로(골드 CTA 하나) → 고민 타일 8개 → 질문 진열대 → 내 공간 → 대표 상담 → 이야기·콘텐츠 카드. 전체 목록은 둘러보기(/ggulggul/services/) 한 곳이다.
// 카드·칩·섹션 머리는 styles/ggulggul-kit.css 의 gk- 키트만 쓴다. 이름·설명·가격·목적지는 레지스트리에서 읽는다.
const campaignDisplayTime = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT) - 1;
const t = (key, ko) => '<span data-cd-trans="' + key + '">' + escape(ko) + '</span>';
// 가격 표식은 피커·카탈로그 카드와 같은 규약이다(무료 정책 키는 무료로, 유료는 레지스트리 금액 + 진입 전 상세 시트 신호).
const PRICE_LABEL_KEYS = Object.freeze({ '차트 공개': 'home.svcLabel.chartOpen', '읽을거리': 'home.svcLabel.reading' });
function servicePrice(item) {
  const featureKey = item.featureKey || '';
  const policyFree = Boolean(featureKey && isFreeFortuneFeatureKey(featureKey, campaignDisplayTime));
  // A free entry does not cover the optional in-depth reading. Keep the label wrappable in every locale.
  if (item.price === '무료 시작') {
    return { attrs: ' data-cd-price-free="true"', meta: '<strong>' + t('home.followup.free', '무료 시작 · 심화는 별도') + '</strong>' };
  }
  if (policyFree || (!featureKey && item.price === '무료')) {
    const limited = policyFree && !isFreeFortuneFeatureKey(featureKey, FREE_FORTUNE_PROMO_EXPIRES_AT);
    const badge = limited ? t('freePromo.tileBadge', FREE_PROMO_COPY_KO.tileBadge) : t('home.gardenCopy.allPriceFree', '무료');
    return { attrs: ' data-cd-price-free="true"' + (limited ? ' data-cd-promo-key="' + escape(featureKey) + '"' : ''), meta: '<span class="gk-card__badge gk-card__badge--free">' + badge + '</span>' };
  }
  if (item.price === '무료') throw new Error('Unrecognized free feature: ' + featureKey);
  if (!featureKey) {
    // 금액이 아닌 안내 라벨은 번역 키(home.svcLabel.*)를 달아 해외판 프리렌더가 옮긴다(사전에 있는 라벨만).
    const labelKey = PRICE_LABEL_KEYS[item.price];
    return { attrs: '', meta: labelKey ? t(labelKey, item.price) : escape(item.price) };
  }
  const text = item.priceFrom ? item.price.split('원')[0] + '원부터' : item.price;
  // 범위 가격("30,000원~50,000원")은 기존 home.yehwa.rangePrice 키로 해외 언어에서도 번역된다.
  const range = /^([\d,]+)원~([\d,]+)원$/.exec(text || '');
  const rangeAttrs = range ? ' data-cd-trans="home.yehwa.rangePrice" data-cd-vars="' + escape(JSON.stringify({ from: range[1], to: range[2] })) + '"' : '';
  const pvw = featureKey === 'heukwol-warning-consultation' ? '' : ' data-feature-key="' + escape(featureKey) + '" data-pvw-paid="1"';
  return {
    attrs: ' data-cd-price-key="' + escape(featureKey) + '"' + pvw + (item.priceFrom ? ' data-price-from="true"' : ''),
    meta: '<span class="gk-card__price" data-cd-play-price data-cd-play-feature="' + escape(featureKey) + '"' + (item.priceFrom || /~/.test(item.price || '') ? ' data-cd-play-kind="from"' : '') + rangeAttrs + '>' + escape(text) + '</span>',
  };
}

// 표준 카드 하나 = <a> 하나(설계 D). 크롤 가능한 실제 href 를 쓴다.
export function renderServiceCard(item, { titleKey = '', kicker = '' } = {}) {
  const href = item.href || (item.action ? '/?action=' + item.action : '');
  if (!href) throw new Error('Home card needs a destination: ' + item.id);
  const price = servicePrice(item);
  const image = item.image ? '<span class="gk-card__media' + (/\/fuctionassets\//.test(item.image) ? ' gk-card__media--contain' : '') + '"><img src="' + escape(item.image) + '" width="320" height="213" alt="" loading="lazy" decoding="async"></span>' : '';
  return '<a class="gk-card" href="' + escape(href) + '" data-cd-service-id="' + escape(item.id) + '"' + (item.action ? ' data-action="' + escape(item.action) + '"' : '') + price.attrs + '>'
    + image + '<span class="gk-card__body">' + (kicker || '')
    + '<span class="gk-card__title">' + (titleKey ? t(titleKey, item.name) : escape(item.name)) + '</span>'
    + (item.desc ? '<span class="gk-card__desc" data-cd-trans="home.svcDesc.' + escape(item.id) + '">' + escape(item.desc) + '</span>' : '')
    + '<span class="gk-card__meta">' + price.meta + '</span></span></a>';
}

// 셸 런타임(home-funnel.js·home-service-finder.js)이 읽는 카테고리 정본. 빌드가 홈 구간 안에 JSON 섬으로 싣는다.
export function renderHomeCategoryMap() {
  const data = { categories: HOME_CATEGORIES.map(({ id, label, legacyPurposes }) => ({ id, label, legacyPurposes: [...legacyPurposes] })), byService: { ...CATEGORY_BY_SERVICE } };
  return '<script type="application/json" id="cdHomeCategoryMap">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>';
}

// 6단계 카탈로그(설계 C): sticky 칩 내비(전체 + 카테고리 7). 칩 값은 카테고리 id, 판정은 런타임이 JSON 섬으로 한다.
export function renderCatalogChips() {
  const chip = (id, key, label, pressed) => '<button type="button" class="gk-chip" data-category="' + id + '" aria-pressed="' + pressed + '" data-cd-trans="' + key + '">' + escape(label) + '</button>';
  return '<nav class="gk-af__cats" aria-labelledby="cdAllFortunesPurposeTitle"><h3 class="cdh-sr-only" id="cdAllFortunesPurposeTitle" data-cd-trans="home.gk.catsTitle">카테고리로 찾기</h3>'
    + '<div class="gk-chips gk-af__chips" role="group" aria-labelledby="cdAllFortunesPurposeTitle">'
    + chip('all', 'common.all', '전체', true)
    + HOME_CATEGORIES.map(category => chip(category.id, 'home.gk.cat.' + category.id, category.label, false)).join('')
    + '</div></nav>';
}

// 카탈로그가 그려지기 전 자리(카드와 같은 크기). 런타임이 첫 렌더에서 통째로 바꾼다.
export function renderCatalogSkeleton(count = 4) {
  const card = '<div class="gk-card gk-card--skeleton"><span class="gk-skeleton gk-skeleton--media"></span><span class="gk-card__body"><span class="gk-skeleton gk-skeleton--title"></span><span class="gk-skeleton gk-skeleton--text"></span><span class="gk-skeleton gk-skeleton--text gk-skeleton--short"></span></span></div>';
  return '<div class="gk-grid gk-af__grid" aria-hidden="true" data-cd-af-skeleton>' + card.repeat(count) + '</div>';
}

// 고민 타일 8개: 둘러보기(/ggulggul/services/?worry=<id>)의 고민 목록으로 바로 간다. 문구는 explore.json 의 explore.worry.* 하나를 같이 쓴다.
// 해외 문구는 질문 진열대와 같은 길(data-catalog-key → js/core/question-shelf-locale.js·프리렌더)로 바뀌므로 글자만 든 요소에 단다.
export function renderHomeWorries(copy) {
  const tiles = WORRY_IDS.map(id => {
    const label = copy?.worry?.[id];
    if (!label) throw new Error('Missing worry label: explore.worry.' + id);
    const set = format => [160, 320].map(width => '/images/explore/worry-' + id + '-' + width + '.' + format + ' ' + width + 'w').join(', ');
    const sizes = '(min-width: 768px) 120px, 82px';
    return '<li><a class="gk-home-worries__tile" href="/ggulggul/services/?worry=' + id + '"><picture><source type="image/avif" srcset="' + set('avif') + '" sizes="' + sizes + '">'
      + '<img src="/images/explore/worry-' + id + '-160.webp" srcset="' + set('webp') + '" sizes="' + sizes + '" width="160" height="160" alt="" loading="lazy" decoding="async"></picture>'
      + '<span class="gk-home-worries__label" data-catalog-key="explore.worry.' + id + '">' + escape(label) + '</span></a></li>';
  }).join('');
  if (!copy.worriesLabel) throw new Error('Missing explore.worriesLabel');
  return '<nav class="gk-home-band gk-home-worries" id="homeExplore" aria-labelledby="gkHomeWorriesTitle"><header class="gk-section-head"><div class="gk-section-head__text"><h2 class="gk-section-head__title" id="gkHomeWorriesTitle" data-catalog-key="explore.worriesLabel">' + escape(copy.worriesLabel) + '</h2></div></header>'
    + '<ul class="gk-home-worries__grid">' + tiles + '</ul>'
    + '<a class="gk-home-worries__all" href="/ggulggul/services/" data-cd-trans="home.gk.exploreAll">전체 둘러보기</a></nav>';
}

// 히어로·고민 타일·질문 진열대. 대표 상담과 이야기는 같은 홈 안에서 템플릿 순서대로 이어진다.
export function renderYehwaHome({ oneQuestionPrice, paymentSurface = 'web', worries = '', questionShelf = '' } = {}) {
  const natal = FREE_PROMO_FEATURED.find(entry => entry.id === 'natal');
  if (!natal?.action) throw new Error('Missing free natal entry for the home hero');
  const questionLink = paymentSurface === 'web' && Number.isSafeInteger(oneQuestionPrice) && oneQuestionPrice > 0
    ? `<a class="yh-space-swap" href="${escape(ONE_QUESTION_HREF)}" data-cd-korean-only><span><span data-cd-trans="home.shelf.askYeoni">한 질문 상담</span> · <span>${oneQuestionPrice.toLocaleString('ko-KR')}원부터</span></span> <span aria-hidden="true">→</span></a>`
    : '<a class="yh-space-swap" href="/fortune-chat/"><span data-cd-trans="home.shelf.askYeoni">한 질문 상담</span> <span aria-hidden="true">→</span></a>';
  return `<section class="yh-home" data-yh-home lang="ko" aria-labelledby="cdhTitle">
    <div class="yh-hero yh-entry-scene" data-home-hero>
      <picture class="yh-garden-picture" aria-hidden="true">
        <source data-yh-garden-night="(max-width:600px)" media="not all" srcset="/images/home/illustrated/yeoni-moon-garden-night-640.webp">
        <source data-yh-garden-night="all" media="not all" srcset="/images/home/illustrated/yeoni-moon-garden-night-1280.webp">
        <source media="(max-width:600px)" srcset="/images/home/illustrated/yeoni-moon-garden-640.webp">
        <img src="/images/home/illustrated/yeoni-moon-garden-1280.webp" alt="" width="1280" height="853" data-lcp-candidate="1" loading="eager" fetchpriority="high">
      </picture>
      <div class="yh-greeting"><span class="yh-moon-rule" aria-hidden="true"><svg width="34" height="24" viewBox="0 0 34 24" fill="currentColor" focusable="false"><path d="M17 2a10 10 0 1 0 10 13A9.4 9.4 0 0 1 17 2Z"/><path d="M22 2q.6 4.4 4.5 5Q22.6 7.6 22 12q-.6-4.4-4.5-5Q21.4 6.4 22 2M3 10l.8 2.2L6 13l-2.2.8L3 16l-.8-2.2L0 13l2.2-.8z"/><circle cx="31" cy="10" r="1"/></svg></span><h1 id="cdhTitle"><span data-cd-trans="home.yehwa.titleA">오늘은 어떤 이야기가</span> <span data-cd-trans="home.yehwa.titleB">궁금하세요?</span></h1>
      <p data-cd-trans="home.gk.heroLead">생일만 알려 주면 연이가 사주부터 오늘 운세까지 차근차근 풀어 줘요.</p>
      <a class="gk-cta gk-cta--block yh-hero-cta" href="${escape(freePromoItemHref(natal))}" data-action="${escape(natal.action)}" data-cd-service-id="${escape(natal.serviceId)}"><span data-cd-trans="home.gk.heroCta">무료로 내 사주 보기</span></a>
      ${questionLink}</div>
      <div class="yh-character"><div class="yh-portrait-stage"><button type="button" class="yh-character-art" data-home-yeoni aria-label="연이에게 인사하기">
        <script src="/js/core/home-yeoni-portrait.js?v=build-000000000000"></script>
        <noscript><img src="/images/home/illustrated/yeoni-character-480.webp" width="800" height="800" alt=""></noscript>
        <span data-face hidden></span><span class="yh-reaction-art" aria-hidden="true" hidden></span></button></div><button type="button" class="yh-character-caption" data-yeoni-greet aria-label="연이에게 인사하기"><span data-yeoni-speech aria-live="polite">연이에게 인사하기</span></button></div></div>
    ${worries}
    ${questionShelf}
    <section class="yh-guide" data-yh-guide hidden aria-label="연이의 화면 안내" tabindex="-1"><div class="yh-portrait" aria-hidden="true"><img data-yh-portrait-src="/assets/yeoni/atelier/talking-pig.webp" width="1280" height="384" loading="lazy" decoding="async" alt=""></div><div class="yh-speech"><div class="yh-guide-head"><strong>꽃돼지 연이</strong><span data-yh-progress></span><button type="button" data-yh-close aria-label="안내 닫기">×</button></div><p data-yh-line aria-live="polite"></p><div class="yh-guide-actions"><button type="button" data-yh-skip>건너뛰기</button><button type="button" data-yh-prev>이전</button><button type="button" data-yh-my hidden data-cd-sheet-open="cdAccountSheet" aria-haspopup="dialog">마이 열기</button><button type="button" data-yh-next>다음</button></div></div></section>
  </section>`;
}
