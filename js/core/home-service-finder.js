/**
 * 운세 목록 엔진 (cd-home-service-finder-v20260819)
 *
 * 홈 프로필 카드의 '운세 고르기'(js/core/profile-fortune-finder.mjs)가 쓰는 목록·거르기·진입 버튼이다.
 * 운세를 모아 보는 화면은 둘러보기(/ggulggul/services/) 하나이고, 이 파일은 화면을 그리지 않는다
 * (2026-12-28 '모든 운세' 창 제거).
 *
 * 🔴 DOM 스크래핑을 없애지 말 것. 레지스트리(js/core/service-registry.js)는 큐레이션된
 *    60여 개뿐이고, 컬렉션 타일 수백 개의 검색 커버리지는 스크래핑에만 있다. 두 결과를
 *    **병합**한다. 컬렉션도 원본의 data-cd-methods/data-cd-purposes로 필터에 참여한다.
 *    이름이나 담당자에서 체계를 추측하지 않는다.
 */
(function () {
  "use strict";

  var REGISTRY = window.__cdServiceRegistry || [];
  // 탐색 장소는 담당자 배정이 아니다. 상품 계약과 분리한 분류.
  var REGION_BY_METHOD = { tarot: "tea", saju: "strategy", ziwei: "stars", sukuyo: "moon", astrology: "sky", vedic: "sky" };
  var REGION_BY_COLLECTION = { tarotCollection: "tea", cosmicCollection: "sky" };
  var REGION_BY_ID = {
    "feng-shui": ["sky", "strategy"],
    "master-love-codex": ["book"], "fortune-tea-house": ["tea"], "fortune-chat": ["tea", "strategy"],
    "love-secret-ai": ["tea", "moon"], "life-book-ai": ["sky"], "palm-reading": ["tea"],
    "fusion-fortune": ["strategy", "tea", "moon", "sky", "stars"],
    "human-design": ["archive"], maya: ["archive"], music: ["archive"], novel: ["archive"], points: ["archive"],
    "luck-sync-diary": ["archive"]
  };
  function regionsOf(item) {
    if (REGION_BY_ID[item.id]) return REGION_BY_ID[item.id];
    var regions = (item.methods || []).map(function (method) { return REGION_BY_METHOD[method]; }).filter(Boolean);
    if (!regions.length && REGION_BY_COLLECTION[item.sourceCollection]) regions.push(REGION_BY_COLLECTION[item.sourceCollection]);
    return regions.length ? regions : ["archive"];
  }
  var PURPOSE_LABEL = {
    love: { label: "연애", emoji: "❤️" },
    money: { label: "재물", emoji: "💰" },
    career: { label: "직업", emoji: "💼" },
    family: { label: "가족/가정", emoji: "🏠" },
    life: { label: "인생", emoji: "🧭" },
    today: { label: "오늘", emoji: "🌙" },
    compatibility: { label: "궁합", emoji: "💕" },
    self: { label: "나 자신", emoji: "🔮" },
    etc: { label: "기타", emoji: "🎯" }
  };

  function norm(value) {
    return String(value || "").toLowerCase().replace(/\s+/g, "");
  }

  /* 검색 동의어(2026-10-03 운세 정원 개편) — 같은 고민·체계를 다르게 부르는 말.
     검색어에 한 단어가 들어 있으면 같은 묶음의 다른 단어로 바꾼 검색어도 함께 찾는다(OR).
     레지스트리 keys 에 모든 표기를 늘어놓지 않으려는 것이다. */
  var SYNONYM_GROUPS = [
    ["이직", "퇴사", "취업", "직장", "커리어", "진로", "직업"],
    ["재물", "금전", "돈", "재테크", "재정"],
    ["결혼", "배우자", "혼인", "결혼운"],
    ["재회", "다시만남", "헤어진"],
    ["궁합", "케미", "상성"],
    ["연애", "사랑", "썸", "인연", "남친", "여친", "남자친구", "여자친구"],
    ["신년", "새해", "올해", "내년", "연간운세"],
    ["자미두수", "자미", "紫微"],
    ["숙요점", "숙요", "27수", "이십칠수"],
    ["베다점", "베다", "나크샤트라", "인도점성술"],
    ["점성술", "별자리", "호로스코프", "서양점성술"],
    ["사주", "명리", "팔자", "만세력"],
    ["오늘", "오늘의운세", "일일운세", "데일리"]
  ].map(function (group) { return group.map(norm); });

  function queryVariants(query) {
    var out = [query];
    if (!query) return out;
    SYNONYM_GROUPS.forEach(function (group) {
      group.forEach(function (word) {
        if (query.indexOf(word) === -1) return;
        group.forEach(function (other) {
          var next = query.split(word).join(other);
          if (out.indexOf(next) === -1) out.push(next);
        });
      });
    });
    return out;
  }

  var BUCKET_ORDER = ["free", "low", "mid", "high", "premium", "vvip"];
  /* 유료 가격대 경계(원). low < 2000 ≤ mid < 4000 ≤ high < 8000 ≤ premium < 20000 ≤ vvip.
     bucketOfWon() 과 가격 칩 금액 범위(priceRangeText) 가 이 배열 하나를 같이 읽는다 —
     scripts/verify-home-service-registry.mjs 의 readPrice() 도 같은 경계다. */
  var PRICE_EDGES = [2000, 4000, 8000, 20000];

  function bucketOfWon(won) {
    for (var i = 0; i < PRICE_EDGES.length; i += 1) if (won < PRICE_EDGES[i]) return BUCKET_ORDER[i + 1];
    return "vvip";
  }

  /* 가격 문자열 → 가격대 버킷 배열. scripts/verify-home-service-registry.mjs 의 readPrice() 와
     같은 경계를 쓴다. 한쪽만 고치면 필터와 가드가 갈라진다.
     🔴 범위 표기('5,000원~20,000원')는 시작가 하나가 아니라 걸치는 버킷을 전부 낸다 —
        단수로 파생하던 때 애니멀 토템(3,000원~5,000원)이 '5천원대' 칩에서 빠졌고,
        운명의 찻집(5,000원~20,000원)이 '1만원대' 에서 빠졌다. */
  function bucketsOf(price) {
    var text = String(price || "").replace(/,/g, "").replace(/\s/g, "");
    var isFree = /무료/.test(text);
    if (["차트공개", "읽을거리", "기록도구", "연재읽을거리"].indexOf(text) >= 0) return ["free"];
    if (/^스트리밍·다운로드\d{3,7}원$/.test(text)) return ["free", "low"];
    if (text === "이용권") return ["vvip"];
    var found = text.match(/\d{3,7}(?=원)/g);
    if (!found) return isFree ? ["free"] : ["vvip"];
    var from = BUCKET_ORDER.indexOf(bucketOfWon(Number(found[0])));
    var to = BUCKET_ORDER.indexOf(bucketOfWon(Number(found[found.length - 1])));
    if (to < from) to = from;
    var paidBuckets = BUCKET_ORDER.slice(from, to + 1);
    return isFree ? ["free"].concat(paidBuckets) : paidBuckets;
  }

  /* 진입 전 상세 시트(#tilePvwOverlay)용 유료 판정.
     🔴 featureKey 가 있고 가격이 무료가 아닌 항목만 유료다. 경계 항목 둘이 여기서 갈린다 —
        `points`(이용권 상점: 키가 없다) 는 무료가 아니지만 유료 기능이 아니라 결제 지점 그
        자체다. 유료로 넘기면 셸 델리게이션이 앵커를 가로채고 CTA 가 `location.href` 로
        /points 를 여는데, 그건 앱에서 금지된 프로그래매틱 이동이다
        (docs/context/payment-gating.md ⑦ · docs/payment-policy-flow.md).
        `human-design`(키는 있으나 "무료 시작") 은 반대로 무료 쪽에 남아야 한다. */
  function isPaidItem(featureKey, price) {
    return !!featureKey && !!price && bucketsOf(price)[0] !== "free";
  }

  /* ── 레지스트리 정규화 ──────────────────────────────────────── */
  function currentCard(item) {
    var offers = window.CodeDestinyFeaturePricingStore;
    var offer = item.price === "무료" && offers?.expiredOffer?.(item.featureKey);
    var price = offer ? offers.offerLabel(offer) : item.price;
    return {
      id: item.id,
      name: item.name,
      question: item.question || "",
      desc: item.desc || "",
      resultFormat: item.resultFormat || "",
      href: item.href || "",
      action: item.action || "",
      dedupeHref: item.dedupeHref || "",
      aliases: item.aliases || [],
      collection: "",
      price: price || "",
      priceFrom: !!item.priceFrom,
      buckets: offer?.kind === "sale" ? [bucketOfWon(offer.amountKRW)] : bucketsOf(price),
      featureKey: item.featureKey || "",
      paid: offer ? offer.kind === "sale" : isPaidItem(item.featureKey, price),
      purposes: item.purposes || [],
      methods: item.methods || [],
      badge: item.badge || "",
      roles: item.roles || [],
      image: item.image || "",
      imageSrcset: item.imageSrcset || "",
      imageAlt: item.imageAlt || (item.name ? item.name + " 대표 이미지" : "운세 서비스 대표 이미지"),
      tagged: true,
      hay: norm([item.name, item.question, item.desc, price, item.keys,
        (item.purposes || []).map(function (purpose) { return PURPOSE_LABEL[purpose] ? PURPOSE_LABEL[purpose].label : ''; }).join(' ')
      ].join(" "))
    };
  }
  var CURATED = REGISTRY.map(currentCard);

  /* ── 원본 컬렉션 병합 (명시한 체계·고민·예화 보존) ────────── */
  var TILE_SELECTOR = [
    "#inputPage .moon-preview-card",
    "#inputPage .tarot-tile",
    "#inputPage .cd-pick-card",
    "#inputPage .prem-card",
    "#inputPage .feature-card"
  ].join(", ");
  var TILE_CLASS_SELECTOR = [
    ".moon-preview-card",
    ".tarot-tile",
    ".cd-pick-card",
    ".prem-card",
    ".feature-card"
  ].join(", ");

  /* 모바일은 닫힌 컬렉션의 카드를 DOM 에서 떼어 collection.__cdLazyCards 에만 둔다
     (index.html prepareCollectionLazyMounts) — TILE_SELECTOR 의 #inputPage 조상 조건은
     떼어낸(부모 없는) 카드에는 성립하지 않으므로, 클래스만으로 다시 판정해 더한다. */
  var lazySources = new WeakMap();
  function lazyCollectionCards() {
    var out = [];
    var collections = document.querySelectorAll(".feat-collection, .tarot-collection");
    for (var c = 0; c < collections.length; c += 1) {
      var lazyCards = collections[c].__cdLazyCards || [];
      for (var d = 0; d < lazyCards.length; d += 1) {
        if (lazyCards[d].isConnected) continue;
        lazySources.set(lazyCards[d], collections[c]);
        out.push(lazyCards[d]);
      }
    }
    return out;
  }

  /* 중복 제거는 표시 이름이 아니라 "무엇을 여는가" 로 판정한다. 이름 기반 키
     (`name|href|action`)는 이모지·수식어가 붙은 스크랩 타일(`🕯️ 정신분석 해몽`)을
     큐레이션 항목과 다른 항목으로 봐서 같은 기능을 두 번 노출시켰다. */
  function normHref(href) {
    var value = String(href || "").trim();
    if (!value || value.charAt(0) === "#") return "";
    value = value.split("#")[0].split("?")[0];
    if (value.length > 1 && value.charAt(value.length - 1) === "/") value = value.slice(0, -1);
    return value;
  }

  /* 타일 이미지: 지연 로드 타일은 [data-img-src], 정적 타일은 <img> 를 읽는다. */
  function tileImageOf(el) {
    var wrap = el.matches("[data-img-src]") ? el : el.querySelector("[data-img-src]");
    if (wrap) return wrap.getAttribute("data-img-src") || "";
    var image = el.querySelector("img");
    var src = image ? (image.getAttribute("data-lazy-src") || image.getAttribute("src") || "") : "";
    return src.indexOf("data:") === 0 ? "" : src;
  }

  function registerKeys(known, action, featureKey, href, collection) {
    if (action) known["a:" + action] = 1;
    if (featureKey) known["f:" + featureKey] = 1;
    var path = normHref(href);
    if (path) known["h:" + path] = 1;
    if (!action && !featureKey && !path && collection) known["c:" + collection] = 1;
  }

  /* 카탈로그 항목의 안정 키(카테고리 정본 lib/marketing/home-categories.mjs 의 키).
     레지스트리 id 가 없으면 registerKeys 와 같은 순서로 action → featureKey → href → collection. */
  function catalogueKey(item) {
    if (!item) return "";
    if (item.id) return String(item.id);
    if (item.action) return "action:" + item.action;
    if (item.featureKey) return "feature:" + item.featureKey;
    var path = normHref(item.href);
    if (path) return "href:" + path;
    return item.collection ? "collection:" + item.collection : "";
  }

  /* 홈 카테고리 정본(lib/marketing/home-categories.mjs) — 빌드가 홈 구간 안 JSON 섬(#cdHomeCategoryMap)으로 싣는다.
     카테고리 판정은 태그가 아니라 이 매핑으로 한다(태그 없는 타일도 빠지지 않는다). 섬이 없으면 카테고리 칩은 '전체'만 남는다. */
  var categoryMapCache = null;
  function homeCategoryMap() {
    if (categoryMapCache) return categoryMapCache;
    var node = document.getElementById("cdHomeCategoryMap");
    try {
      var parsed = node ? JSON.parse(node.textContent) : null;
      if (parsed && Array.isArray(parsed.categories) && parsed.byService) categoryMapCache = parsed;
    } catch (_) {}
    return categoryMapCache;
  }
  function categoryOfItem(item) {
    var map = homeCategoryMap();
    return (map && map.byService[catalogueKey(item)]) || "";
  }
  /* 액션·featureKey 가 있으면 그 식별자로만 판정한다 — 같은 href 를 공유하되 다른
     화면을 여는 항목(예: `/ziwei/` + `navigateToZiweiChart`)을 살려 두기 위해서다. */
  function isDuplicate(known, action, featureKey, href, collection) {
    if (action && known["a:" + action]) return true;
    if (featureKey && known["f:" + featureKey]) return true;
    if (action || featureKey) return false;
    var path = normHref(href);
    if (path) return !!known["h:" + path];
    return !!(collection && known["c:" + collection]);
  }

  function tileTags(el, attribute, allowed) {
    return String(el.getAttribute(attribute) || "").split(/\s+/).filter(function (tag, index, tags) {
      return allowed.indexOf(tag) !== -1 && tags.indexOf(tag) === index;
    });
  }

  function scrapeTiles(knownKeys) {
    var out = [];
    var nodes = Array.prototype.slice.call(document.querySelectorAll(TILE_SELECTOR));
    lazyCollectionCards().forEach(function (card) {
      if (card.matches(TILE_CLASS_SELECTOR)) nodes.push(card);
    });
    // 같은 목적지의 링크 미리보기보다 기능 액션이 있는 원본을 남긴다.
    // 서로 다른 액션끼리는 기존 식별자 판정을 유지한다.
    var actionPaths = Object.create(null);
    nodes.forEach(function (tile) {
      if (!tile.getAttribute("data-action") && !tile.getAttribute("data-feature-key")) return;
      var path = normHref(tile.getAttribute("href"));
      if (path) actionPaths[path] = 1;
    });
    for (var i = 0; i < nodes.length; i += 1) {
      var el = nodes[i];
      var nameEl = el.querySelector(
        ".moon-preview-card__name, strong, .tarot-tile__title, .feature-card__title"
      );
      var metaEl = el.querySelector(
        ".moon-preview-card__meta, .tarot-tile__meta, .tarot-tile__desc, .feature-card__meta"
      );
      var priceEl = el.querySelector(".tarot-tile__coin-badge");
      var name = String((nameEl && nameEl.textContent) || el.getAttribute("aria-label") || "").trim();
      if (!name) continue;

      var href = el.getAttribute("href");
      if (href && href.charAt(0) === "#") href = "";
      var action = el.getAttribute("data-action") || "";
      var collection = el.getAttribute("data-cd-open-collection") || "";
      if (!href && !action && !collection) continue;

      var featureKey = el.getAttribute("data-feature-key") || "";
      if (!action && !featureKey && actionPaths[normHref(href)]) continue;
      if (isDuplicate(knownKeys, action, featureKey, href, collection)) continue;
      registerKeys(knownKeys, action, featureKey, href, collection);

      var desc = String((metaEl && metaEl.textContent) || "").trim();
      var price = String((priceEl && priceEl.textContent) || "").trim();
      var sourceCollection = el.__cdCollection || lazySources.get(el) || el.closest(".feat-collection[id], .tarot-collection[id]");
      var meta = window.__cdServiceRegistryMeta || { methods: [], purposes: [] };
      var methods = tileTags(el, "data-cd-methods", meta.methods);
      var purposes = tileTags(el, "data-cd-purposes", meta.purposes);
      out.push({
        name: name,
        desc: desc,
        href: href || "",
        action: action,
        collection: collection,
        sourceCollection: sourceCollection ? sourceCollection.id : "",
        price: price,
        buckets: price ? bucketsOf(price) : [],
        featureKey: featureKey,
        paid: isPaidItem(featureKey, price),
        purposes: purposes,
        methods: methods,
        badge: "",
        image: tileImageOf(el),
        imageAlt: (function () {
          var image = el.querySelector("img");
          var lazyImage = el.querySelector("[data-img-alt]");
          return image && image.getAttribute("alt") || lazyImage && lazyImage.getAttribute("data-img-alt") || (name ? name + " 대표 이미지" : "운세 서비스 대표 이미지");
        })(),
        tagged: methods.length > 0 && purposes.length > 0,
        hay: norm([name, desc, price, el.getAttribute("aria-label")].join(" "))
      });
    }
    return out;
  }

  var catalogue = null;
  var sourceObserver = null;
  function invalidateSources(records) {
    var selector = TILE_CLASS_SELECTOR + ',.feat-collection,.tarot-collection';
    var changed = records.some(function (record) {
      return Array.prototype.some.call(record.addedNodes, isSource) || Array.prototype.some.call(record.removedNodes, isSource);
    });
    function isSource(node) { return node instanceof Element && (node.matches(selector) || !!node.querySelector(selector)); }
    if (changed) catalogue = null;
  }
  function ensureCatalogue() {
    if (sourceObserver) invalidateSources(sourceObserver.takeRecords());
    if (catalogue) return catalogue;
    var known = Object.create(null);
    CURATED.forEach(function (item) {
      registerKeys(known, item.action, item.featureKey, item.dedupeHref || item.href, item.collection);
      // 레지스트리가 선언한 같은 기능의 진입만 합친다. 같은 주소의 별도 명반 액션은 유지한다.
      item.aliases.forEach(function (alias) {
        if (alias.charAt(0) !== "/") registerKeys(known, alias, "", "", "");
        else if (alias.indexOf("?") === -1) registerKeys(known, "", "", alias, "");
      });
    });
    var shelf = document.querySelector('[data-question-shelf="garden"]');
    var questions = shelf && shelf.cdQuestionSearchItems || [];
    catalogue = CURATED.concat(questions.map(currentCard), scrapeTiles(known));
    return catalogue;
  }

  // 진입이 무료여도 심화나 다운로드에 별도 비용이 들면 무료 목록에는 넣지 않는다.
  function isFullFree(item) {
    return item.price === "무료" && (!item.featureKey || window.cdIsFreeFortuneFeatureKey?.(item.featureKey));
  }

  /* ── 필터 ───────────────────────────────────────────────────── */
  function filterServices(state) {
    var query = norm(state.query);
    var purposes = state.purposes || [];
    var methods = state.methods || [];
    var buckets = state.buckets || [];
    var category = state.category && state.category !== "all" ? state.category : "";
    var needsTags = purposes.length || methods.length || buckets.length;
    /* 기타 체계는 명시적으로 분류한다. 미분류 외부 타일도 검색/기타에서 접근은 보존한다. */
    var wantsEtc = methods.indexOf("etc") !== -1;
    var variants = queryVariants(query);
    var terms = String(state.query || "").trim().split(/\s+/).filter(Boolean).map(function (term) {
      return queryVariants(norm(term));
    });

    return ensureCatalogue().filter(function (item) {
      if (state.region && state.region !== "all" && regionsOf(item).indexOf(state.region) === -1) return false;
      if (category && categoryOfItem(item) !== category) return false;
      /* 태그가 없는 스크래핑 항목은 축 필터를 만족시킬 방법이 없다 —
         필터가 하나라도 켜지면 후보에서 빠지고, 순수 검색일 때만 나온다. */
      if (needsTags && !item.tagged && !(wantsEtc && !purposes.length && !buckets.length)) return false;
      if (purposes.length && !purposes.some(function (p) { return item.purposes.indexOf(p) !== -1; })) return false;
      if (methods.length && item.tagged && !methods.some(function (m) { return item.methods.indexOf(m) !== -1; })) return false;
      /* 항목이 걸치는 버킷 중 하나라도 선택된 칩과 겹치면 통과한다 — 범위 가격이
         시작가 버킷에만 갇히지 않게 하는 지점이다. */
      if (buckets.length && !item.buckets.some(function (b) { return buckets.indexOf(b) !== -1 && (b !== "free" || isFullFree(item)); })) return false;
      if (query === "무료" && !isFullFree(item)) return false;
      if (query && !variants.some(function (v) { return item.hay.indexOf(v) !== -1; })
        && !terms.every(function (words) { return words.some(function (word) { return item.hay.indexOf(word) !== -1; }); })) return false;
      return true;
    });
  }

  /* ── 결과 노드 ──────────────────────────────────────────────── */
  function openerNode(item, className) {
    var node = document.createElement(item.href ? "a" : "button");
    node.className = className;
    if (item.id) node.setAttribute("data-cd-service-id", item.id);
    if (item.href) node.setAttribute("href", item.href);
    else node.type = "button";
    if (item.action) node.setAttribute("data-action", item.action);
    if (item.collection) node.setAttribute("data-cd-open-collection", item.collection);
    /* 진입 전 상세 시트 신호(2026-09-01 결정 ⓒ). 이 카드는 원본 타일과 같은 기능으로 가는
       두 번째 입구인데, 지금까지 셸 델리게이션 선택자에 걸리는 표식이 하나도 없어 시트가
       열리지 않았다.
       🔴 data-coin-cost·data-tile-lock-cost·data-tile-lock-key 는 절대 붙이지 않는다 —
          셋 중 하나라도 있으면 _cdRunPerUseCoinGate 가 이 카드에서 결제 게이트를 무장한다.
          값 없는 data-feature-key 는 결제 키가 아니라는 것이 이 레포의 기존 규약이다
          (js/core/saju/reportDashboard.js 가 같은 조합을 쓴다).
       🔴 무료 항목에는 featureKey 를 싣지 않는다 — 시트가 카탈로그 가격을 찾아내면
          그 무료 기능을 '유료'로 프레이밍한다(index.html 의 _resolvePreviewData 주석). */
    if (item.priceFrom) node.setAttribute("data-price-from", "true");
    // 이미 전용 상세 화면에서 결제 안내를 제공하므로 중간 상세 시트를 한 번 더 열지 않는다.
    if (item.featureKey === "heukwol-warning-consultation" || item.id === "feng-shui") return node;
    if (item.paid) {
      if (item.featureKey) node.setAttribute("data-feature-key", item.featureKey);
      node.setAttribute("data-pvw-paid", "1");
    } else if (item.buckets[0] === "free") {
      node.setAttribute("data-pvw-free", "1");
    }
    return node;
  }

  /* 카드 등장 모션(2026-12-11 설계 D, styles/ggulggul-kit.css 의 .gk-rise/gkRiseIn). 카드는 기본이 보이는 상태다.
     무장할 때 아직 아래쪽 화면 밖에 있던 카드만, 처음 들어올 때 한 번 8px 상승·페이드한다(같은 콜백에서 들어온 카드끼리 40ms 차,
     지연은 6장째에서 멈춤 — CSS). 이미 보이던 카드·숨어 있던 카드·가로 레일 밖 카드는 움직이지 않는다. 한 번 들어온 카드는
     다시 무장하지 않는다. 동작 줄이기면 아무것도 무장하지 않는다. */
  var gkRiseObserver = null;
  function gkRiseViewBottom(card) {
    var box = card.closest(".cd-sheet__body");
    var bottom = window.innerHeight;
    if (box) bottom = Math.min(bottom, box.getBoundingClientRect().bottom);
    return bottom;
  }
  function gkRiseClear(card) {
    card.classList.remove("gk-rise");
    card.style.removeProperty("--gk-i");
  }
  function armGkRise(cards) {
    if (typeof IntersectionObserver !== "function" || !window.matchMedia) return;
    try { if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return; } catch (_) { return; }
    if (!gkRiseObserver) {
      gkRiseObserver = new IntersectionObserver(function (entries) {
        var order = 0;
        entries.forEach(function (entry) {
          var card = entry.target;
          var rect = entry.boundingClientRect;
          var bottom = gkRiseViewBottom(card);
          if (!entry.isIntersecting) {
            if (rect.height > 0 && rect.top >= bottom && rect.right > 0 && rect.left < window.innerWidth) card.__gkRise = "below";
            return;
          }
          gkRiseObserver.unobserve(card);
          /* 아래 가장자리로 막 들어오는 카드만 움직인다. 위에서 내려오는 카드(점프·위로 스크롤)나, 빠른 스크롤로 이미 화면 안쪽까지
             올라와 한 번 그려진 카드는 그대로 둔다 — 보이던 카드를 투명하게 되돌리면 깜빡인다. */
          var below = (card.__gkRise === "below" && rect.top >= bottom - 96) || rect.top >= bottom;
          card.__gkRise = "done";
          if (!below) return;
          card.style.setProperty("--gk-i", String(order));
          order += 1;
          card.classList.add("gk-rise");
          var done = function (event) {
            if (event.target !== card || event.animationName !== "gkRiseIn") return;
            card.removeEventListener("animationend", done);
            card.removeEventListener("animationcancel", done);
            gkRiseClear(card);
          };
          card.addEventListener("animationend", done);
          card.addEventListener("animationcancel", done);
        });
      }, { rootMargin: "0px 0px 48px 0px" });
    }
    Array.prototype.forEach.call(cards || [], function (card) {
      if (!card || card.__gkRise === "done") return;
      /* 다시 그린 뒤에는 처음부터 다시 잰다(unobserve → observe 가 새 첫 콜백을 낸다). */
      gkRiseObserver.unobserve(card);
      card.__gkRise = "armed";
      gkRiseObserver.observe(card);
    });
  }
  window.CodeDestinyAllFortunes = {
    createOpener: openerNode,
    filter: function (state) { return filterServices(state || {}); },
    keyOf: catalogueKey,
    categoryOf: categoryOfItem,
    armRise: armGkRise
  };

  function boot() {
    var sourceRoot = document.getElementById('inputPage');
    if (sourceRoot) {
      sourceObserver = new MutationObserver(invalidateSources);
      sourceObserver.observe(sourceRoot, { childList: true, subtree: true });
    }
    function invalidateCatalogue() { catalogue = null; }
    document.addEventListener('cd:question-shelf', invalidateCatalogue);
    document.addEventListener('cd:fortune-promo-ended', function () {
      CURATED = REGISTRY.map(currentCard);
      invalidateCatalogue();
    });
    document.addEventListener('cd:collection-toggle', invalidateCatalogue);
    window.addEventListener('cd:locale-ready', invalidateCatalogue);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
