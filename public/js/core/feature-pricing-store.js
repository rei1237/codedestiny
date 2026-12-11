(function (window) {
  'use strict';

  if (!window || window.CodeDestinyFeaturePricingStore) return;

  var cache = Object.create(null);
  var catalogPromise = null;
  var expiredOffers;

  function expiredOffer(key) {
    if (!key || !window.cdIsFreeFortunePromoActive || window.cdIsFreeFortunePromoActive()) return null;
    if (!expiredOffers) {
      var data = document.getElementById('cd-promo-expired-offers');
      if (!data) return null;
      expiredOffers = JSON.parse(data.textContent);
    }
    return Object.hasOwn(expiredOffers, key) ? expiredOffers[key] : null;
  }

  function offerLabel(offer) {
    if (offer.kind === 'sale') return formatAmountLabel(offer.amountKRW);
    if (offer.kind === 'bundle') return window.cdTranslate?.('honeyUI.products.section_summary.title', {}, '라이트 사주 풀이') || '라이트 사주 풀이';
    return window.cdTranslate?.('home.helpEntry.records', {}, '내 결과 다시 보기') || '내 결과 다시 보기';
  }

  function restoreCampaignPrices() {
    if (!window.cdIsFreeFortunePromoActive || window.cdIsFreeFortunePromoActive() || !document.getElementById('cd-promo-expired-offers')) return;
    document.querySelectorAll('[data-cd-promo-key], [data-cd-price-key], [data-feature-key]').forEach(function (node) {
      var key = node.dataset.cdPromoKey || node.dataset.cdPriceKey || node.dataset.featureKey;
      var offer = expiredOffer(key);
      if (!offer) return;
      node.removeAttribute('data-cd-price-free');
      if (offer.kind === 'sale') {
        node.setAttribute('data-cd-price-key', key);
        if (node.hasAttribute('data-coin-cost')) node.setAttribute('data-coin-cost', offer.cost);
        if (node.hasAttribute('data-tile-lock-cost')) node.setAttribute('data-tile-lock-cost', offer.cost);
        if (node.hasAttribute('data-price-krw')) node.setAttribute('data-price-krw', offer.amountKRW);
      }
      var label = node.matches('.tarot-tile__coin-badge, .cdh-light__copy small') ? node : node.querySelector('.cd-sig-card__price, .cd-concern__q-price, .gk-card__badge--free');
      if (!label) return;
      // 홈 gk 카드의 "무료" 배지는 행사가 끝나면 일반 가격 표기로 돌아간다(2026-12-11 홈 재구성).
      if (label.classList.contains('gk-card__badge--free')) label.className = 'gk-card__price';
      label.removeAttribute('data-key');
      label.removeAttribute('data-cd-trans');
      if (offer.kind === 'sale' && window.__cdPlayDisplayPrice?.isApp()) {
        label.setAttribute('data-cd-play-price', '');
        label.setAttribute('data-cd-play-feature', key);
        label.textContent = window.__cdPlayDisplayPrice.label(null);
      } else {
        label.textContent = offerLabel(offer);
      }
    });
  }

  function watchCampaignEnd() {
    if (!window.cdFreeFortunePromoExpiresAt || !document.getElementById('cd-promo-expired-offers')) return;
    var timer;
    function refresh() {
      clearTimeout(timer);
      var remaining = Date.parse(window.cdFreeFortunePromoExpiresAt) - Date.now();
      if (remaining > 0) { timer = setTimeout(refresh, Math.min(remaining, 2147483647)); return; }
      restoreCampaignPrices();
      window.__cdPlayDisplayPrice?.refresh?.();
      document.dispatchEvent(new CustomEvent('cd:fortune-promo-ended'));
    }
    refresh();
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('cd:locale-ready', refresh);
  }

  function numberValue(value) {
    var number = Number(value);
    return Number.isFinite(number) && number >= 0 ? Math.floor(number) : 0;
  }

  // 🔴 `/api/billing/features` 는 displayPrice 를 "30,000원" 으로 굳혀 보낸다. 그 응답은
  //    가격이 국가 불변이라 캐시되므로 **서버에서 로케일별 문자열을 만들 수 없다** — 만들면
  //    캐시가 로케일마다 갈라진다. 그래서 금액 문구는 여기서, 결제창과 같은 정본
  //    (js/core/checkout-entry.js formatKrwAmount)으로 다시 그린다. 그러지 않으면 영어·일본어
  //    화면의 타일 배지에 "30,000원" 이 그대로 나간다.
  //    모듈이 아직 안 붙었으면 종전 동작(한국어 표기)으로 물러난다 — 가격을 빈칸으로 두지 않는다.
  function formatAmountLabel(amountKRW) {
    if (!(amountKRW > 0)) return '';
    var api;
    try { api = window.__cdCheckoutEntry || null; } catch (_checkoutEntryError) { api = null; }
    if (api && typeof api.formatKrwAmount === 'function') {
      try { return api.formatKrwAmount(amountKRW, '{amount}원'); } catch (_formatKrwError) { /* 폴백으로 흡수 */ }
    }
    return amountKRW.toLocaleString('ko-KR') + '원';
  }

  /**
   * 저장된 금액으로 라벨을 read 시점에 다시 그린다.
   * seedFromMarkup 은 checkout-entry 가 붙기 전에 돌 수 있어 store 시점 포맷만으로는 부족하다.
   * amountKRW 가 정본이고 포맷은 멱등이라 제자리 수정이 안전하다(객체 동일성 유지).
   */
  function withCurrentLocaleLabel(entry) {
    if (!entry) return entry;
    if (window.cdIsFreeFortuneFeatureKey && window.cdIsFreeFortuneFeatureKey(entry.featureKey)) return Object.assign({}, entry, {amountKRW:0, coinPrice:0, cost:0, displayPrice:window.cdTranslate?.('home.concernPick.price.free', {}, '무료') || '무료', paymentMode:'free'});
    var offer = expiredOffer(entry.featureKey);
    if (offer?.kind === 'sale' && !entry.amountKRW) {
      entry = Object.assign({}, entry, { amountKRW: offer.amountKRW, cost: offer.cost, coinPrice: offer.cost, paymentMode: 'single_purchase' });
    }
    var play = window.__cdPlayDisplayPrice;
    if (play?.isApp()) {
      var version = playVersion;
      entry.displayPrice = playLabels[entry.featureKey] || play.label(null);
      void play.read({ featureKey: entry.featureKey }).then(function (result) {
        if (version !== playVersion) return;
        var next = play.label(result);
        if (playLabels[entry.featureKey] === next) return;
        playLabels[entry.featureKey] = next; entry.displayPrice = next;
        document.dispatchEvent(new CustomEvent('cd:feature-pricing-loaded'));
      });
      return entry;
    }
    var label = formatAmountLabel(entry.amountKRW);
    if (label) entry.displayPrice = label;
    return entry;
  }

  function normalizeEntry(entry, category) {
    if (!entry) return null;
    var featureKey = String(entry.featureKey || '').trim();
    if (!featureKey) return null;
    var amountKRW = numberValue(entry.amountKRW || entry.amountKrw || entry.paymentAmount || entry.cashPrice || entry.krwAmount);
    var coinPrice = numberValue(entry.coinPrice || entry.cost);
    var displayPrice = formatAmountLabel(amountKRW) || String(entry.displayPrice || '').trim();
    return {
      featureKey: featureKey,
      displayPrice: displayPrice,
      amountKRW: amountKRW,
      coinPrice: coinPrice,
      cost: coinPrice,
      paymentMode: String(entry.paymentMode || 'single_purchase'),
      billingType: String(entry.billingType || entry.accessKind || ''),
      pricingPolicy: entry.pricingPolicy || null,
      categoryKey: String(entry.categoryKey || (category && category.categoryKey) || ''),
      source: 'worker-registry'
    };
  }

  function addEntry(entry, category) {
    var normalized = normalizeEntry(entry, category);
    if (normalized) cache[normalized.featureKey] = normalized;
  }

  // Existing card metadata is generated from the Worker registry and is
  // enough to render a matching price. Seed it before considering a network
  // catalog request so each card does not trigger billing/features.
  function seedFromMarkup(root) {
    var scope = root && root.querySelectorAll ? root : document;
    if (!scope || !scope.querySelectorAll) return cache;
    scope.querySelectorAll('[data-feature-key][data-coin-cost],[data-feature-key][data-price-krw],[data-cd-price-key][data-price-krw]:not([data-cd-price-reason])').forEach(function (tile) {
      var featureKey = String(tile.getAttribute('data-cd-price-key') || tile.getAttribute('data-feature-key') || '').trim();
      if (!featureKey || cache[featureKey]) return;
      var coinPrice = numberValue(tile.getAttribute('data-coin-cost') || tile.getAttribute('data-tile-lock-cost'));
      var amountKRW = numberValue(tile.getAttribute('data-price-krw') || tile.getAttribute('data-payment-amount-krw'));
      if (!amountKRW && coinPrice > 0) amountKRW = coinPrice * 100;
      if (!coinPrice && amountKRW > 0) coinPrice = Math.ceil(amountKRW / 100);
      if (!coinPrice && !amountKRW) return;
      cache[featureKey] = {
        featureKey: featureKey,
        displayPrice: formatAmountLabel(amountKRW),
        amountKRW: amountKRW,
        coinPrice: coinPrice,
        cost: coinPrice,
        paymentMode: 'single_purchase',
        billingType: '',
        pricingPolicy: null,
        categoryKey: '',
        source: 'worker-registry-markup'
      };
      tile.setAttribute('data-price-krw', String(amountKRW || 0));
      tile.setAttribute('data-payment-amount-krw', String(amountKRW || 0));
      tile.setAttribute('data-cd-price-source', 'worker-registry-markup');
    });
    return cache;
  }

  function indexCatalog(payload) {
    var data = payload && payload.data ? payload.data : payload;
    var categories = data && data.categories;
    if (Array.isArray(categories)) {
      categories.forEach(function (category) {
        if (!category) return;
        addEntry(category, category);
        var subFeatures = Array.isArray(category.subFeatures) ? category.subFeatures : [];
        subFeatures.forEach(function (entry) { addEntry(entry, category); });
      });
    }
    var legacy = data && data.legacyFeatureTable;
    if (Array.isArray(legacy)) legacy.forEach(function (entry) { addEntry(entry, null); });
    return cache;
  }

  // Only presentation labels are refreshed. These markers never grant access or open checkout.
  function refreshDisplayPrices() {
    if (window.__cdPlayDisplayPrice?.isApp()) { window.__cdPlayDisplayPrice.refresh(); return; }
    document.querySelectorAll('.tarot-tile__coin-badge[data-cd-price-key][data-price-krw]').forEach(function (badge) {
      if (typeof badge.textContent !== 'string') return;
      var key = badge.getAttribute('data-cd-price-key');
      var entry = !badge.getAttribute('data-cd-price-reason') && cache[key];
      var amount = entry ? entry.amountKRW : numberValue(badge.getAttribute('data-price-krw'));
      var end = numberValue(badge.getAttribute('data-price-krw-to'));
      var endEntry = !badge.getAttribute('data-cd-price-reason-to') && cache[badge.getAttribute('data-cd-price-key-to')];
      if (endEntry) end = endEntry.amountKRW;
      if (!(amount > 0)) return;
      var amounts = end > 0 ? [amount, end] : [amount];
      var index = 0;
      var next = badge.textContent.replace(/\d{1,3}(?:[,.\s]\d{3})+|\d{4,}/g, function (match) {
        var separator = /\d([,.\s])\d{3}/.exec(match);
        return amounts[Math.min(index++, amounts.length - 1)].toLocaleString('en-US').replace(/,/g, separator ? separator[1] : ',');
      });
      if (next !== badge.textContent) badge.textContent = next;
    });
  }

  function load() {
    if (catalogPromise) {
      window.__cdMobileFortuneTrace && window.__cdMobileFortuneTrace.record('pricing:dedupe', { source: 'worker-registry' });
      return catalogPromise;
    }
    catalogPromise = window.fetch('/api/billing/features', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store'
    }).then(function (response) {
      if (!response || !response.ok) throw new Error('billing catalog unavailable');
      return response.json();
    }).then(function (payload) {
      indexCatalog(payload);
      refreshDisplayPrices();
      window.__cdMobileFortuneTrace && window.__cdMobileFortuneTrace.record('pricing:catalog-loaded', {
        entryCount: Object.keys(cache).length,
        source: 'worker-registry'
      });
      return cache;
    }).finally(function () {
      catalogPromise = null;
    });
    return catalogPromise;
  }

  window.CodeDestinyFeaturePricingStore = {
    expiredOffer: expiredOffer,
    offerLabel: offerLabel,
    cache: cache,
    load: load,
    seedFromMarkup: seedFromMarkup,
    refreshDisplayPrices: refreshDisplayPrices,
    get: function (featureKey) {
      seedFromMarkup(document);
      return withCurrentLocaleLabel(cache[String(featureKey || '').trim()] || null);
    },
    getOrLoad: function (featureKey) {
      var key = String(featureKey || '').trim();
      if (!key) return Promise.resolve(null);
      seedFromMarkup(document);
      var current = cache[key];
      if (current) {
        window.__cdMobileFortuneTrace && window.__cdMobileFortuneTrace.record('pricing:cache-hit', { featureKey: key });
        return Promise.resolve(withCurrentLocaleLabel(current));
      }
      return load().then(function () { return withCurrentLocaleLabel(cache[key] || null); });
    },
    resetForTest: function () {
      Object.keys(cache).forEach(function (key) { delete cache[key]; });
      catalogPromise = null;
    }
  };
  var playLabels = Object.create(null), playVersion = 0;
  // Standalone documents and dynamically inserted result buttons share the same live price.
  var standalonePrices = new Set();
  var standaloneTimer;
  function refreshStandalonePrices() {
    clearTimeout(standaloneTimer);
    standalonePrices.forEach(function (element) {
      var key = element.getAttribute('feature');
      var free = Boolean(window.cdIsFreeFortuneFeatureKey?.(key));
      if (free) {
        element.textContent = window.cdTranslate?.('home.concernPick.price.free', {}, '무료') || '무료';
        return;
      }
      var current = window.CodeDestinyFeaturePricingStore.get(key);
      if (current?.amountKRW > 0 && current.displayPrice) { element.textContent = current.displayPrice; return; }
      if (current && !current.amountKRW) delete cache[key];
      element.textContent = window.cdTranslate?.('preview.priceUnknown', {}, '이용 가격 확인 중') || '이용 가격 확인 중';
      window.CodeDestinyFeaturePricingStore.getOrLoad(key).then(function (entry) {
        if (element.isConnected && entry?.displayPrice && !window.cdIsFreeFortuneFeatureKey?.(key)) element.textContent = entry.displayPrice;
      }).catch(function () {});
    });
    var remaining = Date.parse(window.cdFreeFortunePromoExpiresAt) - Date.now();
    if (standalonePrices.size && remaining > 0) standaloneTimer = setTimeout(refreshStandalonePrices, Math.min(remaining, 2147483647));
  }
  if (window.customElements && !window.customElements.get('cd-fortune-price')) {
    window.customElements.define('cd-fortune-price', class extends HTMLElement {
      connectedCallback() { standalonePrices.add(this); refreshStandalonePrices(); }
      disconnectedCallback() { standalonePrices.delete(this); if (!standalonePrices.size) clearTimeout(standaloneTimer); }
    });
    window.addEventListener('pageshow', refreshStandalonePrices);
    window.addEventListener('cd:locale-ready', refreshStandalonePrices);
    document.addEventListener('cd:feature-pricing-loaded', refreshStandalonePrices);
    document.addEventListener('visibilitychange', refreshStandalonePrices);
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchCampaignEnd, { once: true });
    else watchCampaignEnd();
  }
  if (window.addEventListener) {
    window.addEventListener('cd:locale-ready', refreshDisplayPrices);
    window.addEventListener('cd:play-prices-changed', function () { playVersion++; playLabels = Object.create(null); refreshDisplayPrices(); });
  }
})(window);
