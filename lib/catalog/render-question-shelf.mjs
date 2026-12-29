// 질문 진열대 마크업. `/`(app/components/HomeLandingSections.tsx)와 `/ggulggul/`(lib/marketing/yehwa-home.mjs)이 함께 쓴다.
// 처음 보이는 카드는 항상 지금 살 수 있는 기존 상담 네 장이다. 질문형 상담 카드는 <template> 안에 두고,
// js/core/question-shelf.mjs 가 판매가 열린 것을 확인한 뒤에만 꺼낸다 — 못 사는 카드가 보이지 않게 하는 장치다.
import { conceptCatalogItems } from "../concept-consult/catalog.mjs";
import { conceptFeatureKey, conceptInputs, getConceptProduct } from "../concept-consult/registry.mjs";
import { getCatalogItem } from "./product-catalog.mjs";
import { questionPoster, questionThumb, SHELF_CONCERN, SHELF_CONCERNS, SHELF_FALLBACK, SHELF_HOME_ORDER } from "./question-shelf.mjs";

const HOME_LIMIT = 4;
const CONCERN_LABEL = { love: "filterLove", marriage: "filterMarriage", money: "filterMoney", me: "filterMe" };

const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

/** i18n 사전 여러 개를 하나의 조회 함수로. 문구가 없으면 빈 카드를 내보내지 않고 멈춘다. */
export function shelfText(...dictionaries) {
  return (key) => {
    for (const dictionary of dictionaries) {
      const value = key.split(".").reduce((node, part) => node?.[part], dictionary);
      if (typeof value === "string" && value) return value;
    }
    throw new Error(`question shelf copy is missing: ${key}`);
  };
}

function conceptCard(id) {
  const product = getConceptProduct(id);
  const item = conceptCatalogItems(true).find((entry) => entry.id === id);
  const poster = questionPoster(id);
  if (!product || !item || !poster) return null;
  const needsTime = product.engines.includes("ziwei") && !product.optionalBirthTime;
  const needKey = conceptInputs(product).includes("partner") ? "needPartner" : needsTime ? "needTime" : "needBirth";
  return {
    id,
    concern: SHELF_CONCERN[id],
    questionKey: item.hookKey,
    nameKey: item.titleKey,
    needKey: `concept.shelf.${needKey}`,
    altKey: product.nameKey.replace(/\.name$/, ".posterAlt"),
    price: item.price,
    featureKey: conceptFeatureKey(id),
    searchImage: id === "feng-shui" ? questionThumb(id).src : null,
    art: { ...poster, sizes: "(min-width: 900px) 270px, 46vw" },
  };
}

function fallbackCard({ id, concern, nameKey, src, width, position }) {
  const item = getCatalogItem(id);
  return {
    id,
    concern,
    questionKey: item.hookKey,
    nameKey,
    needKey: item.inputs.includes("partner") ? "concept.shelf.needPartner" : "concept.shelf.needBirth",
    price: item.price,
    featureKey: item.legacy.productId,
    art: { src, width, height: Math.round(width / 1.5), position },
  };
}

// linked: 질문형 상담 카드는 화면이 빌드되지 않은 배포에도 실리므로 주소를 적지 않는다. 카드를 열 때 js/core/question-shelf.mjs 가 붙인다.
function renderCard(card, text, linked = true) {
  const { art } = card;
  const keyed = (name, key) => `<span class="cd-qshelf__${name}" data-catalog-key="${key}">${escape(text(key))}</span>`;
  const sources = art.avif
    ? `<source type="image/avif" srcset="${art.avif}" sizes="${art.sizes}"><source type="image/webp" srcset="${art.webp}" sizes="${art.sizes}">`
    : "";
  const alt = card.altKey ? ` alt="${escape(text(card.altKey))}" data-catalog-attr="alt:${card.altKey}"` : ' alt=""';
  const position = art.position ? ` style="object-position:${art.position} 50%"` : "";
  const searchArt = card.searchImage ? ` data-qs-search-image="${escape(card.searchImage)}"` : "";
  return `<li class="cd-qshelf__item" data-qs-id="${card.id}" data-qs-concern="${card.concern}"${searchArt}><a class="cd-qshelf__card"${linked ? ` href="/consultations/${card.id}/"` : ""}>`
    + `<picture class="cd-qshelf__art">${sources}<img src="${art.src}" width="${art.width}" height="${art.height}"${alt}${position} loading="lazy" decoding="async"></picture>`
    + `<span class="cd-qshelf__body">${keyed("question", card.questionKey)}`
    + `<span class="cd-qshelf__meta">${keyed("name", card.nameKey)}<span class="cd-qshelf__price" data-cd-play-price data-cd-play-feature="${card.featureKey}" data-catalog-won="${card.price}">${card.price.toLocaleString("ko-KR")}원</span></span>`
    + `${keyed("need", card.needKey)}</span></a></li>`;
}

function renderFilters(text) {
  const chip = (value, key, selected) => `<button type="button" class="gk-chip" role="tab" aria-selected="${selected}" tabindex="${selected ? 0 : -1}" data-qs-filter="${value}" data-catalog-key="concept.shelf.${key}">${escape(text(`concept.shelf.${key}`))}</button>`;
  return `<div class="gk-chips cd-qshelf__filters" role="tablist" aria-label="${escape(text("concept.shelf.filterLabel"))}" data-catalog-attr="aria-label:concept.shelf.filterLabel" data-qs-filters hidden>`
    + `${chip("all", "filterAll", true)}${SHELF_CONCERNS.map((concern) => chip(concern, CONCERN_LABEL[concern], false)).join("")}</div>`;
}

/**
 * @param {{ surface: "home" | "garden", text: (key: string) => string }} options
 * home 은 네 장과 "모두 보기" 링크, garden 은 전체와 고민 버튼.
 */
export function renderQuestionShelf({ surface, text }) {
  const home = surface === "home";
  const garden = Object.keys(SHELF_CONCERN).map(conceptCard).filter(Boolean);
  const questions = home ? SHELF_HOME_ORDER.map(conceptCard).filter(Boolean) : garden;
  const titleId = `questionShelfTitle-${surface}`;
  const more = home
    ? `<a class="cd-qshelf__more" href="/ggulggul/" data-qs-more data-qs-all="${escape(text("concept.shelf.all"))}">${escape(text("concept.shelf.more"))}</a>`
    : "";
  return `<section class="cd-qshelf${home ? "" : " gk-home-band"}" id="questionShelf" data-question-shelf="${surface}" data-qs-known="${garden.map((card) => card.id).join(" ")}"${home ? ` data-qs-limit="${HOME_LIMIT}"` : ""} data-cd-no-trans aria-labelledby="${titleId}">`
    + `<h2 class="cd-qshelf__title" id="${titleId}" data-catalog-key="concept.shelf.title">${escape(text("concept.shelf.title"))}</h2>`
    + `${home ? "" : renderFilters(text)}`
    + `<ul class="cd-qshelf__list" data-qs-list>${SHELF_FALLBACK.map((entry) => renderCard(fallbackCard(entry), text)).join("")}</ul>`
    + `${more}<template data-qs-questions>${questions.map((card) => renderCard(card, text, false)).join("")}</template></section>`
    // 셸(/ggulggul/)에는 React 번역이 없어 이 파일이 진열대와 고민 타일의 글자를 바꾼다.
    + `${home ? "" : '<script src="/js/core/question-shelf-locale.js?v=build-000000000000" defer></script>'}`;
}
