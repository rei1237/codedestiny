/**
 * 홈 통합 운세 탐색 엔진 (cd-home-service-finder-v20260819)
 *
 * 이 파일 하나가 홈의 서비스 탐색 두 지점을 모두 구동한다. 예전에는 각각 자기 데이터와
 * 자기 필터 로직을 따로 들고 있었다.
 *   - 운명의 문 디스커버(#fortuneGatewayDiscover): 인라인 SVC 30개 + 자체 필터
 *   - 전체 서비스 인덱스(#cdServiceIndex): DOM 스크래핑 + 검색만, **필터 칩 15개는 배선이 없어
 *     눌러도 아무 일도 일어나지 않았다**(2026-08-19 실측 — 저장소 전체에 data-fpurpose 를 읽는
 *     JS 가 0건이었다). 이 파일이 그 칩을 살린다.
 *
 * 🔴 DOM 스크래핑을 없애지 말 것. 레지스트리(js/core/service-registry.js)는 큐레이션된
 *    30여 개뿐이고, 컬렉션 타일 수백 개의 검색 커버리지는 스크래핑에만 있다. 두 결과를
 *    **병합**한다. 컬렉션도 원본의 data-cd-methods/data-cd-purposes로 필터에 참여한다.
 *    이름이나 담당자에서 체계를 추측하지 않는다.
 *
 * 🔴 innerHTML 을 쓰지 않는다. 이전 게이트웨이 렌더러의 esc() 는 '&'→'&' 처럼 항등 매핑이라
 *    사실상 이스케이프가 아니었다. 노드를 직접 만들면 그 함정 자체가 없어진다.
 */
(function () {
  "use strict";

  var REGISTRY = window.__cdServiceRegistry || [];
  // 홈에 같은 기능 타일이 없는 항목의 대체 이미지(달 컨셉). 기능 이미지는 featureTileImage 가 런타임에 찾는다.
  var DEFAULT_SERVICE_IMAGE = "/images/home/finder-moon.svg";
  /* 컬렉션 자산 일부는 Pages 가 아니라 R2 에만 있다(홈 타일은 index-inline-runtime 의
     resolveCollectionImageSrc 로 R2 에서 받는다). 로컬 경로가 404 면 R2 원본으로 한 번 물러난다. */
  var R2_ASSET_BASE = "https://assets.code-destiny.com/";

  // 탐색 장소는 담당자 배정이 아니다. 상품 계약과 분리한 표시 전용 분류.
  var REGIONS = [
    { id: "all", name: "전체", art: "world" },
    { id: "tea", name: "연이의 운명 찻집", art: "yeoni", portrait: "yeoni-teahouse-portrait", intro: "차 한 잔의 여유로, 마음에 남은 질문을 펼쳐 보세요." },
    { id: "strategy", name: "네오의 전략실", art: "neo", portrait: "neo-strategy-portrait", intro: "반복되는 선택을 살피고 다음 한 수를 찾아보세요. 백사자의 영혼을 지닌 네오와 영냥이는 같은 인물이에요." },
    { id: "stars", name: "무성의 별의 궁전", art: "musung", portrait: "musung-ziwei-portrait", intro: "명반의 별과 열두 궁을 따라, 삶의 흐름을 살펴보세요." },
    { id: "moon", name: "서한비의 달빛 정원", art: "hanbi", portrait: "hanbi-sukuyo-portrait", intro: "서로 다가가는 속도와 거리, 관계에 쌓인 질문을 만나보세요." },
    { id: "sky", name: "윤달의 천문대", art: "yun", portrait: "yun-astrology-portrait", intro: "별과 시간의 흐름을 따라, 나를 이해하는 길을 찾아보세요." },
    { id: "book", name: "인연의 서재", art: "master", portrait: "master-love-portrait", intro: "사랑에서 반복되는 패턴을 읽고, 인연의 다음 장을 펼쳐 보세요." },
    { id: "archive", name: "발견의 기록실", art: "archive", intro: "나를 알아가는 도구와 이야기 사이에서 새로운 발견을 찾아보세요." }
  ];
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
  var MASTER_NAMES = { yeoni: "연이", neo: "네오", musung: "무성", hanbi: "서한비", yun: "윤달", master: "마스터" };
  // 확인된 상품·프로필만 이름표를 표시한다. 체계나 지역만으로 담당자를 추정하지 않는다.
  var SERVICE_MASTERS = {
    "feng-shui": ["yun", "neo"],
    "master-love-codex": ["master"], "fortune-tea-house": ["yeoni"], "fortune-chat": ["yeoni", "neo"],
    "love-secret-ai": ["yeoni", "hanbi"], "neo-operation-room": ["neo"], "new-year-ai": ["neo"],
    "life-book-ai": ["yun"], "palm-reading": ["yeoni"], ziwei: ["musung"], sukuyo: ["hanbi"],
    astrology: ["yun"], vedic: ["yun"], "fusion-fortune": ["neo", "yeoni", "hanbi", "yun", "musung"]
  };
  function regionById(id) { return REGIONS.find(function (region) { return region.id === id; }) || REGIONS[0]; }
  function regionsOf(item) {
    if (REGION_BY_ID[item.id]) return REGION_BY_ID[item.id];
    var regions = (item.methods || []).map(function (method) { return REGION_BY_METHOD[method]; }).filter(Boolean);
    if (!regions.length && REGION_BY_COLLECTION[item.sourceCollection]) regions.push(REGION_BY_COLLECTION[item.sourceCollection]);
    return regions.length ? regions : ["archive"];
  }
  function worldText(node, key, fallback, vars) {
    var fullKey = "home.worldSearch." + key;
    node.setAttribute("data-cd-trans", "");
    node.setAttribute("data-key", fullKey);
    node.setAttribute("data-cd-origin-text", vars ? fallback.replace(/\{(\w+)\}/g, function (token, name) {
      return vars[name] === undefined ? token : vars[name];
    }) : fallback);
    node.classList.add("notranslate");
    if (vars) node.setAttribute("data-cd-vars", JSON.stringify(vars));
    node.textContent = translate(fullKey, fallback, vars);
  }
  function regionImage(region, large) {
    var image = document.createElement("img");
    var base = "/images/home/world-search/" + region.art;
    image.src = base + "-" + (large ? "960" : "320") + ".webp";
    image.srcset = base + "-320.webp 320w, " + base + "-960.webp 960w";
    image.sizes = large ? "(max-width: 759px) 100vw, 360px" : "(max-width: 759px) 148px, 240px";
    image.width = 960;
    image.height = 640;
    image.alt = ""; // 장소명과 소개는 인접한 번역 가능한 HTML에 있다.
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", function () {
      image.removeAttribute("srcset");
      if (!image.dataset.cdFallback) {
        image.dataset.cdFallback = "1";
        image.src = region.portrait ? "/images/master-profiles/" + region.portrait + ".webp" : DEFAULT_SERVICE_IMAGE;
      } else {
        image.hidden = true;
      }
    });
    return image;
  }
  function mountRegions(root) {
    var rail = root.querySelector("[data-cd-regions]");
    if (!rail || rail.children.length) return;
    REGIONS.forEach(function (region) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "cd-af__region";
      button.setAttribute("data-region", region.id);
      button.setAttribute("aria-pressed", region.id === "all" ? "true" : "false");
      button.appendChild(regionImage(region, false));
      var name = document.createElement("span");
      worldText(name, region.id + "Name", region.name);
      button.appendChild(name);
      rail.appendChild(button);
    });
  }
  function renderRegion(root, current) {
    var explore = root.querySelector("[data-cd-explore]");
    if (!explore) return;
    explore.hidden = !!norm(current.query);
    var region = regionById(current.region);
    root.querySelectorAll("[data-region]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.getAttribute("data-region") === region.id));
    });
    var intro = root.querySelector("[data-cd-region-intro]");
    intro.hidden = region.id === "all" || explore.hidden;
    if (intro.hidden || intro.dataset.regionIntro === region.id) return;
    intro.dataset.regionIntro = region.id;
    intro.textContent = "";
    intro.appendChild(regionImage(region, true));
    var copy = document.createElement("div");
    var title = document.createElement("h3");
    worldText(title, region.id + "Name", region.name);
    var desc = document.createElement("p");
    worldText(desc, region.id + "Intro", region.intro);
    copy.appendChild(title);
    copy.appendChild(desc);
    intro.appendChild(copy);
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

  // Only a fixed public intent code leaves this component, never the typed query.
  function searchIntent(query) {
    var value = norm(query);
    if (!value) return "all";
    if (/신년|새해|올해|내년|연간/.test(value)) return "yearly";
    if (/남친|여친|남자친구|여자친구|연애|사랑|썸|재회|인연/.test(value)) return "love";
    if (/궁합|케미|상성|인간관계/.test(value)) return "relationship";
    if (/돈|재물|금전|사업|재정|재테크/.test(value)) return "money";
    if (/이직|취업|직장|진로|퇴사|커리어|직업/.test(value)) return "career";
    if (/상담|질문|영냥이/.test(value)) return "consultation";
    if (/사주|타로|자미|숙요|베다|점성|별자리|만세력/.test(value)) return "method";
    return "unknown";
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

  /* ── 기본 목록 (검색·칩을 건드리기 전) ──────────────────────
     예전에는 입력·칩 선택 전까지 아무것도 렌더하지 않아, 홈에서 가장 강한 탐색 도구가 빈 채로
     서 있고 그 뒤로 타일 62개를 사용자가 직접 훑어야 했다.

     🔴 기본으로 깔 것은 **바로 위 두 섹션이 이미 보여 주지 않는 것**이어야 한다 —
        #cdSignatureConsult(roles:"recommended" 6개) · #cdQuickServices(roles:"quick" 2개)가
        탐색기 **바로 위**에 붙어 있어서(index.html 11334 / 11451 / 11493), roles 를 가진 항목을
        여기 다시 깔면 같은 카드가 한 화면에 두 번 나오고 인터랙티브 요소만 늘어난다.
     그래서 roles 가 없고(= 상단 미노출) 무료로 시작할 수 있는 앞쪽 6개를 쓴다.
     'free' 판정은 bucketsOf() 하나에서만 파생한다 — 가격 문자열을 여기서 다시 해석하지 않는다.

     🔴 filterServices() 를 타지 않는다 — 그 안의 ensureCatalogue() 가 DOM 스윕(scrapeTiles)을
        돌려서, 지금은 idle 로 미뤄 둔 카탈로그 생성이 첫 렌더로 앞당겨진다. */
  function defaultPicks() { return CURATED.filter(function (item) {
    return !item.roles.length && item.buckets[0] === "free";
  }).slice(0, 6); }
  var DEFAULT_PICKS = defaultPicks();

  /* 모든 운세 기본 보기(2026-12-05 결정 6): 유료 대표 상담 + 인기 무료만 먼저 보인다.
     - 대표 상담 = badge "대표" 또는 roles "recommended"(홈 대표 상담 섹션과 같은 기준 — badge 가 "최종 판정"인
       초융합도 여기 든다).
     - 인기 무료 = roles "quick"(무료로 시작하는 체계 입구 6종). 무료 운세는 판매 집계가 없어 이 배치를 쓴다.
     나머지는 지우지 않고 '전체 보기'로 접는다. 검색·고민·방식·가격·지역·정렬을 켜면 접지 않고 전부에서 찾는다. */
  function isLeadService(item) {
    var roles = (item && item.roles) || [];
    return item.badge === "대표" || roles.indexOf("recommended") !== -1 || roles.indexOf("quick") !== -1;
  }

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

  /* 검색 카드 이미지는 레지스트리에 저장하지 않고(파생값 금지), 같은 기능을 여는 홈 타일의
     이미지를 문서 순서상 첫 번째로 빌린다. 판정 키는 isDuplicate 와 같은 action·featureKey·href.
     검색 결과 자신은 제외한다 — 결과 카드 이미지를 다시 원본으로 삼으면 달 이미지가 번진다.
     모바일은 닫힌 컬렉션의 카드를 DOM 에서 떼어 collection.__cdLazyCards 에만 둔다
     (index.html prepareCollectionLazyMounts) — 그 카드도 함께 훑어야 모바일에서 달로 떨어지지 않는다. */
  var TILE_KEY_SELECTOR = "[data-action], [data-feature-key], a[href]";
  var featureImageIndex = null;
  function featureTileImage(item) {
    if (!featureImageIndex) {
      featureImageIndex = {};
      var nodes = Array.prototype.slice.call(document.querySelectorAll(TILE_KEY_SELECTOR));
      // 모바일은 결과 페이지도 통째로 분리한다. 검색 이미지를 위해 다시 마운트하지 않는다.
      var lazyMount = window.__cdMobileHomeLazyMount;
      var resultPage = lazyMount && lazyMount.peek ? lazyMount.peek("resultPage") : null;
      if (resultPage && !resultPage.isConnected) {
        nodes.push.apply(nodes, resultPage.querySelectorAll(TILE_KEY_SELECTOR));
      }
      lazyCollectionCards().forEach(function (card) {
        if (card.matches(TILE_KEY_SELECTOR)) nodes.push(card);
        nodes.push.apply(nodes, card.querySelectorAll(TILE_KEY_SELECTOR));
      });
      for (var i = 0; i < nodes.length; i += 1) {
        var el = nodes[i];
        if (el.closest("#cdFinder, [data-cd-finder-results], template")) continue;
        var src = tileImageOf(el);
        if (!src) continue;
        var keys = ["a:" + (el.getAttribute("data-action") || ""), "f:" + (el.getAttribute("data-feature-key") || ""), "h:" + imageHrefKey(el.getAttribute("href"))];
        for (var k = 0; k < keys.length; k += 1) {
          if (keys[k].length > 2 && !featureImageIndex[keys[k]]) featureImageIndex[keys[k]] = src;
        }
      }
    }
    return (item.action && featureImageIndex["a:" + item.action]) ||
      (item.featureKey && featureImageIndex["f:" + item.featureKey]) ||
      (imageHrefKey(item.href) && featureImageIndex["h:" + imageHrefKey(item.href)]) || "";
  }

  /* 체계 허브(사주·타로·자미두수·숙요점·점성술·베다점)는 홈 #cdQuickServices 타일 그림을 빌렸다.
     그 타일을 지운 뒤(2026-10-03) 같은 파일을 id 로 직접 가리킨다 — 레지스트리에 값을 저장하지 않는다.
     2026-10-17 홈 무료 카드가 사주·타로만 남아 roles:quick 이 둘뿐이므로 id 목록으로 고정한다. */
  var METHOD_HUB_IDS = ["saju", "tarot", "ziwei", "sukuyo", "vedic", "astrology"];
  function methodHubImage(item) {
    return METHOD_HUB_IDS.indexOf(item.id) !== -1 ? "/feature-details/assets/" + item.id + "-320.webp" : "";
  }

  // These active tools predate the illustration ledger. Reuse their real detail artwork;
  // home-catalogue-coverage checks this mapping against the original detail/preview source.
  var LEGACY_SERVICE_IMAGES = {
    "saju-compatibility": "/fuctionassets/compat-preview-core.webp",
    "saju-fpti": "/fuctionassets/사주로 보는 FPTI 테스트.webp"
  };

  /* 기능별 장면을 우선하고, 명시된 담당자가 있을 때만 초상을 보조로 쓴다.
     체계(methods)만으로 담당자를 추정하지 않는다. */
  var MASTER_PORTRAIT_BASE = "/images/master-profiles/";
  var MASTER_BY_ID = {
    "love-secret-ai": "yeoni-love-portrait-360", "new-year-ai": "neo-new-year-portrait-360", "life-book-ai": "yun-life-book-portrait-360",
    "master-love-codex": "master-love-portrait", "neo-operation-room": "neo-strategy-portrait", "fortune-tea-house": "yeoni-teahouse-portrait",
    "fortune-chat": "yeoni-teahouse-portrait", "palm-reading": "yeoni-palm-portrait", "ziwei": "musung-ziwei-portrait",
    "sukuyo": "hanbi-sukuyo-portrait", "astrology": "yun-astrology-portrait", "vedic": "yun-astrology-portrait"
  };
  var MASTER_SKIP_IDS = ["points", "music", "novel"];
  function masterImage(item) {
    if (!item || !item.id || MASTER_SKIP_IDS.indexOf(item.id) !== -1) return "";
    var key = MASTER_BY_ID[item.id];
    // A calculation method does not establish a service's assigned counselor.
    return key ? MASTER_PORTRAIT_BASE + key + ".webp" : "";
  }

  /* 이미지 판정용 href 키는 쿼리를 남긴다 — normHref 처럼 떼면 /index.html?action=… 항목이
     전부 "/index.html" 하나로 뭉쳐 남의 기능 이미지를 빌린다. */
  function imageHrefKey(href) {
    var value = String(href || "").trim();
    if (!value || value.charAt(0) === "#") return "";
    return value.split("#")[0].replace(/\/(?=\?|$)/, "") || "/";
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
  /* 카테고리 id 또는 옛 purpose(#services/money 등) → 카테고리 id. 모르면 "". */
  function categoryFor(value) {
    var map = homeCategoryMap();
    var clean = String(value || "").replace(/[^a-z]/g, "");
    if (!map || !clean) return "";
    for (var i = 0; i < map.categories.length; i += 1) if (map.categories[i].id === clean) return clean;
    for (var j = 0; j < map.categories.length; j += 1) if ((map.categories[j].legacyPurposes || []).indexOf(clean) !== -1) return map.categories[j].id;
    return "";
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
      if (tile.closest("[data-cd-finder-results]")) return;
      if (!tile.getAttribute("data-action") && !tile.getAttribute("data-feature-key")) return;
      var path = normHref(tile.getAttribute("href"));
      if (path) actionPaths[path] = 1;
    });
    for (var i = 0; i < nodes.length; i += 1) {
      var el = nodes[i];
      if (el.closest("[data-cd-finder-results]")) continue;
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
  var cardCache = new Map();
  var sourceObserver = null;
  function invalidateSources(records) {
    var selector = TILE_CLASS_SELECTOR + ',.feat-collection,.tarot-collection';
    var changed = records.some(function (record) {
      if (record.target instanceof Element && record.target.closest('[data-cd-finder-results]')) return false;
      return Array.prototype.some.call(record.addedNodes, isSource) || Array.prototype.some.call(record.removedNodes, isSource);
    });
    function isSource(node) { return node instanceof Element && (node.matches(selector) || !!node.querySelector(selector)); }
    if (changed) { catalogue = null; featureImageIndex = null; cardCache = new Map(); }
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

  function servicePriceLabel(item) {
    if (item.price === "무료 시작") return translate("home.followup.free", "무료 시작 · 심화는 별도");
    if (item.price === "무료") {
      if (!isFullFree(item)) return translate("preview.priceUnknown", "가격 확인 필요");
      const cutoff = window.cdFreeFortunePromoExpiresAt;
      if (item.featureKey && cutoff && !window.cdIsFreeFortuneFeatureKey(item.featureKey, cutoff)) {
        return translate("freePromo.tileBadge", "기간 한정 무료");
      }
      return translate("home.gardenCopy.allPriceFree", "무료");
    }
    return item.priceFrom ? translate("home.simple.priceFrom", "{amount}원부터", { amount: item.price.split("원")[0] }) : item.price;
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

  /* 정렬용 시작가(원). 무료=0, 파싱 불가(이용권 등)=Infinity 로 맨 뒤. */
  function wonOf(item) {
    if (item.won !== undefined) return item.won;
    var text = String(item.price || "").replace(/,/g, "");
    var found = text.match(/\d{3,7}(?=원)/);
    item.won = found ? Number(found[0]) : (item.buckets && item.buckets[0] === "free" ? 0 : Infinity);
    return item.won;
  }

  function sortServices(list, sort, query) {
    // Prefer the requested title over incidental matches in descriptions.
    // Ties retain catalogue order. Explicit price sorting always wins.
    if (sort === "recommended" && norm(query)) {
      var term = norm(query);
      var titleScore = function (item) {
        var title = norm(item.name);
        return title === term ? 2 : title.includes(term) ? 1 : 0;
      };
      return list.slice().sort(function (a, b) { return titleScore(b) - titleScore(a); });
    }
    if (sort !== "priceAsc" && sort !== "priceDesc") return list;
    var dir = sort === "priceAsc" ? 1 : -1;
    var keyed = list.map(function (item, index) { return { item: item, index: index, won: wonOf(item) }; });
    keyed.sort(function (a, b) {
      var aInf = a.won === Infinity, bInf = b.won === Infinity;
      if (aInf !== bInf) return aInf ? 1 : -1;
      if (a.won !== b.won) return (a.won - b.won) * dir;
      return a.index - b.index;
    });
    return keyed.map(function (entry) { return entry.item; });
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

  function appendServiceImage(parent, item, className, worldSearch) {
    var media = document.createElement("span");
    media.className = className;
    var image = document.createElement("img");
    var master = masterImage(item);
    if (worldSearch && !SERVICE_MASTERS[item.id] && METHOD_HUB_IDS.indexOf(item.id) === -1) master = "";
    var featureImage = item.image || featureTileImage(item) || methodHubImage(item) || LEGACY_SERVICE_IMAGES[item.id];
    if (LEGACY_SERVICE_IMAGES[item.id]) media.classList.add("fortune-gateway__rec-media--legacy");
    image.loading = "lazy";
    image.decoding = "async";
    if (item.imageSrcset) {
      image.sizes = "auto, (max-width: 426px) 75vw, 320px";
      image.srcset = item.imageSrcset;
    }
    image.src = featureImage || master || DEFAULT_SERVICE_IMAGE;
    image.alt = item.imageAlt || (item.name ? item.name + " 대표 이미지" : "운세 서비스 대표 이미지");
    if (master && !featureImage) media.className += " is-master";
    image.width = 320;
    image.height = 180;
    var path = image.getAttribute("src").split(/[?#]/)[0];
    var fallbacks = [
      path.indexOf("/fuctionassets/") === 0 ? R2_ASSET_BASE + path.slice("/fuctionassets/".length) : "",
      DEFAULT_SERVICE_IMAGE
    ].filter(function (src) { return src && src !== path; });
    image.addEventListener("error", function () {
      var next = fallbacks.shift();
      if (!next) {
        if (worldSearch) image.hidden = true;
        return;
      }
      image.dataset.cdFallback = "1";
      image.removeAttribute("srcset");
      image.src = next;
    });
    media.appendChild(image);
    parent.appendChild(media);
  }

  function translate(key, fallback, vars) {
    try {
      var result = window.cdTranslate ? window.cdTranslate(key, vars || null, fallback) : fallback;
      return vars ? result.replace(/\{(\w+)\}/g, function (token, name) { return vars[name] === undefined ? token : vars[name]; }) : result;
    } catch (_) {
      return fallback;
    }
  }

  /* 가격 칩 금액 범위(2026-12-05 결정 6) — "가벼운 2,000원 미만"처럼 이름 옆에 붙인다.
     🔴 숫자는 사전·정적 셸에 적지 않는다: 경계값(2,000·4,000·8,000)은 판매 가격이 아니라서
        verify-krw-copy-canonical 이 폐지 가격으로 본다. 사전에는 {min}·{max} 자리표시자만 두고 여기서 채운다. */
  function groupedWon(won) { return String(won).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function priceRangeText(bucket) {
    var index = BUCKET_ORDER.indexOf(bucket) - 1;
    if (index < 0) return "";
    var min = index > 0 ? PRICE_EDGES[index - 1] : 0;
    var max = index < PRICE_EDGES.length ? PRICE_EDGES[index] : 0;
    if (!min) return translate("home.gardenCopy.allPriceRangeUnder", "{max}원 미만", { max: groupedWon(max) });
    if (!max) return translate("home.gardenCopy.allPriceRangeOver", "{min}원 이상", { min: groupedWon(min) });
    return translate("home.gardenCopy.allPriceRangeBetween", "{min}~{max}원", { min: groupedWon(min), max: groupedWon(max) });
  }

  var AF_BATCH = 24;
  var SAJU_WORDS = SYNONYM_GROUPS.filter(function (group) { return group[0] === norm("사주"); })[0];
  function isSajuIntent(state) {
    var query = norm(state && state.query);
    if (((state && state.methods) || []).indexOf("saju") !== -1) return true;
    return !!query && SAJU_WORDS.some(function (word) { return query.indexOf(word) !== -1; });
  }

  /* 운명의 문 디스커버용 — 이름/설명/가격 3단 카드 */
  /* 2026-12-06 경계 규칙 2(넘겨주기): 검색어가 고민 문장이면 결과 위에 영냥이 질문 입구로 넘기는 한 줄을 둔다.
     문장은 URL·계측에 싣지 않는다. 영냥이 질문 입구(lib/fortune/question-entry.ts saveQuestionEntry)와 같은
     탭 저장 키·형식에 쓰고 같은 탭으로 이동한다. 읽는 쪽(Consultation.tsx)은 draft.path 가 주소와 정확히 같아야 복원한다. */
  var YN_ENTRY_KEY = "yeongnyangi:consultation-login-draft";
  var YN_ENTRY_HREF = "/yeongnyangi/fortune/?flow=question";
  var YN_ENTRY_LIMIT = 1000;
  function isQuestionSentence(query) {
    var text = String(query || "").trim();
    if (text.length < 6 || text.length > YN_ENTRY_LIMIT) return false;
    if (/[?？]$/.test(text)) return true;
    return /\s/.test(text) && /(까|요|죠|지|나|니|냐|데|어|아|해|돼|다)[.!~…]*$/.test(text);
  }
  function saveYeongnyangiEntry(question) {
    try {
      window.sessionStorage.setItem(YN_ENTRY_KEY, JSON.stringify({ path: YN_ENTRY_HREF, question: question, chatStep: "question", savedAt: Date.now() }));
      return true;
    } catch (_) { return false; }
  }
  function askYeongnyangiLine(query) {
    var text = String(query || "").trim();
    var line = document.createElement("p");
    line.className = "fortune-gateway__ask";
    var why = document.createElement("span");
    why.textContent = translate("home.svcFinder.askYeongnyangiWhy", "질문 하나에 집중한 답이 필요하면");
    var link = document.createElement("a");
    link.href = YN_ENTRY_HREF;
    link.setAttribute("data-cd-yeongnyangi-handoff", "");
    link.textContent = translate("home.svcFinder.askYeongnyangi", "이 고민, 영냥이에게 바로 물어보기 →");
    link.addEventListener("click", function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      saveYeongnyangiEntry(text);
      window.location.assign(YN_ENTRY_HREF);
    });
    line.appendChild(why);
    line.appendChild(link);
    return line;
  }

  function renderRichResults(panel, list, state, opts) {
    opts = opts || {};
    // Source collection/locale events invalidate the image index; typing does not rescan the document.
    panel.textContent = "";
    panel.removeAttribute("aria-busy");
    if (state && isQuestionSentence(state.query)) panel.appendChild(askYeongnyangiLine(state.query));
    if (!list.length && opts.emptyState) {
      panel.appendChild(opts.emptyState(state));
      panel.hidden = false;
      return;
    }
    if (!list.length) {
      var empty = document.createElement("p");
      empty.textContent = "일치하는 서비스가 없어요. 검색어나 필터를 바꿔보세요.";
      panel.appendChild(empty);
      panel.hidden = false;
      return;
    }
    var head = document.createElement("p");
    head.className = "fortune-gateway__recs-head";
    var single = (state.purposes || []).length === 1 ? PURPOSE_LABEL[state.purposes[0]] : null;
    head.setAttribute("data-cd-trans", "home.svcFinder.recommendations");
    head.textContent = (single ? single.emoji + " " : "")
      + translate("home.svcFinder.recommendations", "찾으시는 운세를 골랐어요");
    if (!opts.showAll) panel.appendChild(head);
    /* 사주로 고르거나 찾으면 결과 위에 사주 모아보기(/saju/#services)를 한 줄 띄운다 — 사주 기능은
       30개가 넘어 결과 카드만으로는 한눈에 안 들어온다(정본: lib/saju/saju-service-catalog.mjs). */
    if (isSajuIntent(state)) {
      var sajuAll = document.createElement("a");
      sajuAll.className = "fortune-gateway__saju-all";
      sajuAll.href = "/saju/#services";
      sajuAll.setAttribute("data-cd-trans", "");
      sajuAll.setAttribute("data-key", "home.svcFinder.sajuAll");
      sajuAll.setAttribute("data-cd-origin-text", "사주 서비스 전체 보기 →");
      sajuAll.classList.add("notranslate");
      sajuAll.textContent = translate("home.svcFinder.sajuAll", "사주 서비스 전체 보기 →");
      panel.appendChild(sajuAll);
    }

    var grid = document.createElement("div");
    grid.className = opts.showAll ? "gk-grid gk-af__grid" : "fortune-gateway__recs-grid";
    var visibleList = opts.showAll || state.query || (state.purposes || []).length || (state.methods || []).length || (state.buckets || []).length
      ? list
      : list.slice(0, 6);
    /* 카드 노드는 서비스·모드별로 한 번만 만들고 재사용한다(입력마다 수백 개를 새로 짓지 않는다).
       카탈로그·로케일이 바뀌면 cardCache 를 통째로 버린다. */
    var cacheMode = opts.showAll ? "a" : "r";
    var BATCH = opts.showAll ? AF_BATCH : Infinity;
    function cardFor(item) {
      var cacheKey = cacheMode + "|" + (item.id || item.href || item.name) + "|" + item.name;
      var hit = cardCache.get(cacheKey);
      if (hit) return hit;
      var made = opts.showAll ? buildCatalogCard(item) : buildCard(item);
      cardCache.set(cacheKey, made);
      return made;
    }
    /* 모든 운세 카탈로그(2026-12-11 설계 C): 표준 카드(.gk-card) 하나 = <a>/<button> 하나.
       진입·결제 신호는 openerNode 그대로(가격 글자도 예전 카드와 같다). 그림 → 이름 → 설명 2줄 → 담당 마스터 → 배지·가격. */
    function buildCatalogCard(item) {
      var node = openerNode(item, "gk-card gk-af-card");
      appendServiceImage(node, item, "gk-card__media", true);
      var media = node.lastChild;
      /* 초상·옛 썸네일은 잘리지 않게 카드 바탕 위에 통째로 보인다. */
      if (media.classList.contains("is-master") || media.classList.contains("fortune-gateway__rec-media--legacy")) {
        media.classList.remove("is-master", "fortune-gateway__rec-media--legacy");
        media.classList.add("gk-card__media--contain");
      }
      var body = document.createElement("span");
      body.className = "gk-card__body";
      var title = document.createElement("span");
      title.className = "gk-card__title";
      var nameText = document.createElement("span");
      nameText.setAttribute("data-pvw-title", "");
      nameText.textContent = item.name;
      title.appendChild(nameText);
      body.appendChild(title);
      if (item.desc) {
        var desc = document.createElement("span");
        desc.className = "gk-card__desc";
        var descKey = "home.svcDesc." + item.id;
        desc.setAttribute("data-cd-trans", "");
        desc.setAttribute("data-key", descKey);
        desc.setAttribute("data-cd-origin-text", item.desc);
        desc.classList.add("notranslate");
        desc.textContent = translate(descKey, item.desc);
        body.appendChild(desc);
      }
      if (SERVICE_MASTERS[item.id]) {
        var masters = document.createElement("span");
        masters.className = "gk-af-card__masters cd-af__masters";
        SERVICE_MASTERS[item.id].forEach(function (key, index) {
          if (index) masters.appendChild(document.createTextNode(" · "));
          var label = document.createElement("span");
          worldText(label, "master_" + key, MASTER_NAMES[key]);
          masters.appendChild(label);
        });
        body.appendChild(masters);
      }
      var meta = document.createElement("span");
      meta.className = "gk-card__meta";
      if (item.badge) {
        var badge = document.createElement("b");
        badge.className = "gk-card__badge";
        badge.textContent = item.badge;
        meta.appendChild(badge);
      }
      var price = document.createElement("span");
      price.className = isFullFree(item) ? "gk-card__price gk-card__badge gk-card__badge--free" : "gk-card__price";
      price.textContent = servicePriceLabel(item);
      meta.appendChild(price);
      body.appendChild(meta);
      node.appendChild(body);
      return node;
    }
    function buildCard(item) {
      var node = openerNode(item, "fortune-gateway__rec");
      appendServiceImage(node, item, "fortune-gateway__rec-media", opts.showAll);
      /* 질문 우선 카드: 제목은 고객 질문, 상품명은 아래 작은 줄로 내린다.
         상품명([data-pvw-title])은 미리보기 시트 제목이라 그대로 남긴다. */
      if (item.question && !opts.showAll) {
        node.classList.add("fortune-gateway__rec--q");
        var q = document.createElement("span");
        q.className = "fortune-gateway__rec-q";
        var qKey = "home.svcQuestion." + item.id;
        q.setAttribute("data-cd-trans", "");
        q.setAttribute("data-key", qKey);
        q.setAttribute("data-cd-origin-text", item.question);
        q.classList.add("notranslate");
        q.textContent = translate(qKey, item.question);
        node.appendChild(q);
      }
      var name = document.createElement("span");
      name.className = "fortune-gateway__rec-name";
      /* 시트 제목은 _pvwTileText 가 [data-pvw-title] 의 textContent 로 읽는다. 배지(<b>)를
         제목에 섞지 않으려고 이름만 따로 감싼다 — 없으면 제목이 '기능 상세'로 떨어진다. */
      var nameText = document.createElement("span");
      nameText.setAttribute("data-pvw-title", "");
      nameText.textContent = item.name;
      name.appendChild(nameText);
      if (item.badge) {
        var badge = document.createElement("b");
        badge.textContent = item.badge;
        name.appendChild(badge);
      }
      node.appendChild(name);

      if (item.desc) {
        var desc = document.createElement("span");
        desc.className = "fortune-gateway__rec-desc";
        /* 카드는 언어 전환 이후에도 다시 그려지므로 마커를 같이 남긴다.
           data-cd-origin-text 를 한국어로 못 박아 두는 게 핵심이다 — 안 그러면
           markNativeNodes 가 방금 칠한 번역문을 원문으로 저장해, ko 로 되돌릴 때
           영어가 그대로 굳는다(cd-lang-native.js 의 applyNativeTranslations ko 분기). */
        var descKey = "home.svcDesc." + item.id;
        desc.setAttribute("data-cd-trans", "");
        desc.setAttribute("data-key", descKey);
        desc.setAttribute("data-cd-origin-text", item.desc);
        desc.classList.add("notranslate");
        desc.textContent = translate(descKey, item.desc);
        node.appendChild(desc);
      }
      // 질문 카드는 질문 → 설명 → 상품명(배지) 순서다.
      if (item.question && !opts.showAll) node.appendChild(name);

      if (opts.showAll && item.question) {
        var question = document.createElement("span");
        question.className = "cd-af__question";
        question.setAttribute("data-cd-trans", "");
        question.setAttribute("data-key", "home.svcQuestion." + item.id);
        question.setAttribute("data-cd-origin-text", item.question);
        question.classList.add("notranslate");
        question.textContent = translate("home.svcQuestion." + item.id, item.question);
        node.appendChild(question);
      }
      if (opts.showAll && SERVICE_MASTERS[item.id]) {
        var masters = document.createElement("span");
        masters.className = "cd-af__masters";
        SERVICE_MASTERS[item.id].forEach(function (key, index) {
          if (index) masters.appendChild(document.createTextNode(" · "));
          var label = document.createElement("span");
          worldText(label, "master_" + key, MASTER_NAMES[key]);
          masters.appendChild(label);
        });
        node.appendChild(masters);
      }

      if (item.resultFormat) {
        var format = document.createElement("span");
        format.className = "fortune-gateway__rec-desc";
        format.textContent = item.resultFormat;
        node.appendChild(format);
      }
      var foot = document.createElement("span");
      foot.className = "fortune-gateway__rec-foot";
      var price = document.createElement("i");
      price.className = "fortune-gateway__rec-price";
      price.textContent = servicePriceLabel(item);
      var go = document.createElement("em");
      go.className = "fortune-gateway__rec-go";
      go.setAttribute("data-cd-trans", "");
      go.setAttribute("data-key", "home.svcFinder.go");
      go.setAttribute("data-cd-origin-text", "보러 가기 →");
      go.classList.add("notranslate");
      go.textContent = translate("home.svcFinder.go", "보러 가기 →");
      foot.appendChild(price);
      foot.appendChild(go);
      node.appendChild(foot);
      return node;
    }

    var foldAfter = opts.foldAfter > 0 && opts.foldAfter < visibleList.length ? opts.foldAfter : 0;
    function appendBatch(from) {
      var frag = document.createDocumentFragment();
      var to = Math.min(visibleList.length, from + BATCH, foldAfter || Infinity);
      var added = [];
      for (var i = from; i < to; i += 1) added.push(frag.appendChild(cardFor(visibleList[i])));
      grid.appendChild(frag);
      if (opts.showAll) armGkRise(added);
      return to;
    }
    var shown = appendBatch(0);
    panel.appendChild(grid);
    if (foldAfter) {
      /* 접힌 기본 보기 — 사용자가 고를 때만 펼친다(스크롤 자동 이어 붙이기 없음). */
      var showAll = document.createElement("button");
      showAll.type = "button";
      showAll.className = "cd-af__more cd-af__more--all";
      showAll.setAttribute("data-cd-af-show-all", "");
      showAll.textContent = translate("home.gardenCopy.allShowAll", "전체 보기") + " (" + visibleList.length + ")";
      showAll.addEventListener("click", function () { opts.onShowAll(shown); });
      panel.appendChild(showAll);
    } else if (shown < visibleList.length) {
      var more = document.createElement("button");
      more.type = "button";
      more.className = "cd-af__more";
      var sentinelObserver = null;
      var label = function () {
        more.textContent = translate("home.gardenCopy.allMore", "더 보기") + " (" + (visibleList.length - shown) + ")";
      };
      var loadMore = function () {
        shown = appendBatch(shown);
        if (shown >= visibleList.length) {
          if (sentinelObserver) sentinelObserver.disconnect();
          more.remove();
        } else label();
      };
      label();
      more.addEventListener("click", loadMore);
      panel.appendChild(more);
      if (typeof IntersectionObserver === "function") {
        sentinelObserver = new IntersectionObserver(function (entries) {
          if (entries.some(function (entry) { return entry.isIntersecting; })) loadMore();
        }, { rootMargin: "600px 0px" });
        sentinelObserver.observe(more);
      }
    }
    panel.hidden = false;
  }

  /* ── 마운트 ─────────────────────────────────────────────────── */
  // 안정 키만 사용한다. 검색·고급 필터를 켜면 전체 분류에서 다시 찾는다.
  var CONCERN_CHOICES = {
    love: [
      ["reunion", "다시 만날 수 있을까요?", ["tarot-reunion", "love-secret-ai", "fortune-tea-house"]],
      ["feelings", "그 사람의 속마음이 궁금해요", ["tarot-mindscan", "tarot-love-relationship", "fortune-tea-house"]],
      ["together", "우리 둘은 잘 맞을까요?", ["saju-compatibility", "nakshatra-compat", "mbti-animal-compat", "feature:sukuyo-compatibility-ai", "master-love-codex"]],
      ["encounter", "새 인연은 어디서 만날까요?", ["href:/saju/destiny-meeting-place", "love-secret-ai"]]
    ],
    flow: [
      ["year", "올해의 흐름을 보고 싶어요", ["new-year-ai", "saju"]],
      ["life", "인생의 전환점은 언제일까요?", ["life-book-ai", "fusion-fortune", "feature:life-fortune-ai-consultation"]],
      ["chart", "내 타고난 기질이 궁금해요", ["saju", "ziwei", "astrology", "vedic"]]
    ],
    self: [
      ["personality", "나는 어떤 사람일까요?", ["human-design", "saju-fpti", "psychotest", "animal-totem"]],
      ["dream", "간밤의 꿈이 궁금해요", ["dream", "dream-psycho-analysis"]],
      ["rest", "마음을 다독이고 싶어요", ["neville-meditation", "action:openTarotHealingModal", "action:openTarotSelfEsteemModal"]]
    ],
    ask: [
      ["chat", "상황을 이야기하고 싶어요", ["fortune-chat", "neo-consultation"]],
      ["draw", "카드로 힌트를 얻고 싶어요", ["tarot", "tarot-year-fortune", "tarot-celestial-harmony"]]
    ],
    today: [
      ["daily", "오늘 하루는 어떨까요?", ["daily-fortune", "today-hub"]],
      ["chance", "가볍게 하나 뽑아볼까요?", ["omikuji", "stonehenge-runes", "tarot-crystal-soul", "tarot-numerology"]]
    ]
  };

  function pressedValues(root, attr, selector) {
    var out = [];
    var nodes = root.querySelectorAll(selector + "[" + attr + '][aria-pressed="true"]');
    for (var i = 0; i < nodes.length; i += 1) out.push(nodes[i].getAttribute(attr));
    return out;
  }

  function mount(config) {
    var root = document.getElementById(config.rootId);
    var panel = document.getElementById(config.resultsId);
    if (!root || !panel) return null;
    panel.setAttribute("data-cd-finder-results", "");

    var input = config.inputId ? document.getElementById(config.inputId) : null;
    // On a compact Android viewport, blurring before click expands the
    // filters under the finger. Keep focus until the action handles it.
    if (config.showAll && input) panel.addEventListener("mousedown", function (event) {
      if (event.button === 0 && document.activeElement === input &&
          window.matchMedia && window.matchMedia("(max-height: 540px) and (max-width: 640px)").matches &&
          event.target.closest("button, a")) event.preventDefault();
    });
    var progressive = config.filtersId ? document.getElementById(config.filtersId) : null;
    var clearButton = root.querySelector('[data-cd-search-clear]');
    var resetButton = root.querySelector('[data-cd-finder-reset]');
    var summary = document.getElementById(config.summaryId || 'fortuneGatewayResultSummary');
    var filterPanel = root.querySelector('.fortune-gateway__filter-panel, [data-cd-filter-panel]');
    var filterCount = root.querySelector('[data-cd-filter-count]');
    var sortSelect = root.querySelector('[data-cd-sort]');
    var concernRail = null;
    var concernKey = config.showAll ? root.getAttribute('data-af-concern') : null;
    function applyConcern(list, current) {
      var choices = CONCERN_CHOICES[current.category];
      if (!choices || !Array.isArray(choices) || current.query || current.methods.length || current.buckets.length ||
          current.purposes.length || current.sort !== 'recommended' || current.region !== 'all' ||
          !/^ko(?:-|$)/i.test(document.documentElement.lang || 'ko')) {
        concernKey = null;
        if (concernRail) concernRail.hidden = true;
        return list;
      }
      var keys = new Set(list.map(catalogueKey));
      var available = choices.filter(function (choice) { return choice[2].some(function (id) { return keys.has(id); }); });
      if (!concernRail) {
        concernRail = document.createElement('div');
        concernRail.className = 'gk-af__concerns';
        concernRail.setAttribute('role', 'group');
        concernRail.setAttribute('aria-label', '고민별로 좁히기');
        concernRail.addEventListener('click', function (event) {
          var key = event.target.getAttribute('data-concern-key');
          if (!key) return;
          concernKey = key === concernKey ? null : key;
          render();
        });
        panel.parentNode.insertBefore(concernRail, panel);
      }
      concernRail.hidden = available.length < 2;
      var signature = available.map(function (c) { return c[0]; }).join(' ');
      if (concernRail.dataset.choices !== signature) {
        concernRail.dataset.choices = signature;
        concernRail.textContent = '';
        available.forEach(function (choice) {
          var button = document.createElement('button');
          button.type = 'button';
          button.setAttribute('data-concern-key', choice[0]);
          button.textContent = choice[1];
          concernRail.appendChild(button);
        });
      }
      var selected = !concernRail.hidden && available.find(function (c) { return c[0] === concernKey; });
      if (!selected) concernKey = null;
      Array.prototype.forEach.call(concernRail.children, function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.concernKey === concernKey));
      });
      if (!selected) return list;
      current.concern = concernKey;
      // 질문과 가장 직접적으로 연결된 카드부터 표시한다. 가격순을 고르면 원래 정렬을 따른다.
      var byKey = new Map(list.map(function (item) { return [catalogueKey(item), item]; }));
      return selected[2].map(function (id) { return byKey.get(id); }).filter(Boolean);
    }
    /* 홈(꿀꿀운세)에서는 입력·칩을 고르기 전에는 결과를 깔지 않는다(2026-10-01 홈 개편).
       단독 마운트(테스트·홈 밖)는 기존처럼 기본 목록을 보여 준다.
       모든 운세 화면(showAll)은 아무것도 고르지 않아도 레지스트리 전체를 깐다. */
    var homeFunnel = document.getElementById("cdHomeFunnel");
    var emptyUntilAsked = !config.showAll && Boolean(homeFunnel && homeFunnel.contains(root));
    var renderOpts = { showAll: Boolean(config.showAll), emptyState: config.emptyState ? function (current) {
      return config.emptyState(current, function (query) {
        window.clearTimeout(timer);
        if (query === null) resetAll();
        else { input.value = query; render(); }
        // 방금 누른 버튼은 렌더 후 사라진다. 추천 결과 또는 검색창으로 초점을 돌린다.
        var target = query && panel.querySelector(".gk-af-card");
        (target || input).focus();
      });
    } : null };

    function state() {
      return {
        query: input ? input.value : "",
        purposes: config.purposeAttr ? pressedValues(root, config.purposeAttr, config.chipSelector) : [],
        methods: config.methodAttr ? pressedValues(root, config.methodAttr, config.filterChipSelector) : [],
        buckets: config.priceAttr ? pressedValues(root, config.priceAttr, config.filterChipSelector) : [],
        region: config.showAll ? (root.getAttribute("data-cd-region") || "all") : "all",
        category: config.categoryAttr ? (pressedValues(root, config.categoryAttr, "")[0] || "all") : "all",
        sort: sortSelect ? sortSelect.value : "recommended"
      };
    }

    function render() {
      var current = state();
      if (!current.query) lastTrackedQuery = "";
      root.querySelectorAll('[data-search-query]').forEach(function (chip) {
        chip.setAttribute('aria-pressed', String(norm(chip.getAttribute('data-search-query')) === norm(current.query)));
      });
      var active = current.query || current.purposes.length || current.methods.length || current.buckets.length || current.region !== "all" || current.category !== "all" || current.sort !== "recommended";
      if (config.showAll) renderRegion(root, current);
      if (clearButton) clearButton.hidden = !current.query;
      if (resetButton) resetButton.hidden = !active;
      if (filterCount && filterPanel) {
        var inPanel = filterPanel.querySelectorAll('[aria-pressed="true"]').length;
        filterCount.textContent = inPanel ? String(inPanel) : "";
        filterCount.hidden = !inPanel;
      }
      if (!active && emptyUntilAsked) {
        panel.textContent = "";
        panel.hidden = true;
        if (summary) summary.textContent = "";
        return;
      }
      /* 아무것도 고르지 않은 상태 = 기본 목록. 필터를 켰다가 모두 끄면 이리로 되돌아온다. */
      var list = active || config.showAll ? sortServices(filterServices(current), current.sort, current.query) : DEFAULT_PICKS;
      if (config.showAll) list = applyConcern(list, current);
      var opts = renderOpts;
      if (config.showAll && !active) {
        /* 기본 보기: 대표 상담·인기 무료를 앞에 두고 나머지는 '전체 보기' 뒤로 접는다. 펼쳐도 같은 순서라
           이미 보던 카드는 제자리에 있고 새 카드는 그 아래에 붙는다. */
        var lead = list.filter(isLeadService);
        if (lead.length && lead.length < list.length) {
          list = lead.concat(list.filter(function (item) { return !isLeadService(item); }));
          if (root.getAttribute("data-cd-af-expanded") !== "true") {
            opts = Object.assign({}, renderOpts, { foldAfter: lead.length, onShowAll: showAllServices });
          }
        }
      }
      renderRichResults(panel, list, current, opts);
      if (config.showAll && config.priceAttr) updatePriceCounts(current);
      if (summary) summary.textContent = active
        ? '조건에 맞는 서비스 ' + list.length + '개'
        : '전체 서비스 ' + list.length + '개';
      if (summary && config.showAll) worldText(summary, active ? "summaryFiltered" : "summaryAll",
        active ? "조건에 맞는 서비스 {count}개" : "전체 서비스 {count}개", { count: list.length });
      if (config.showAll) root.querySelectorAll('.cd-af__chips, .gk-af__chips').forEach(function (rail) {
        var focused = document.activeElement;
        var chip = rail.contains(focused) && focused.getAttribute('aria-pressed') === 'true'
          ? focused : rail.querySelector('[aria-pressed="true"]');
        if (!chip || rail.scrollWidth <= rail.clientWidth) return;
        var bounds = rail.getBoundingClientRect();
        var selected = chip.getBoundingClientRect();
        // Only the chip rail moves; search focus and vertical reading position stay put.
        // 끝 여백은 칩 줄의 scroll-padding-inline-end 를 따른다(카탈로그 칩 줄은 오른쪽 흐림 폭만큼 비워 둔다).
        var endPad = parseFloat(getComputedStyle(rail).scrollPaddingInlineEnd) || 4;
        if (selected.left < bounds.left + 4) rail.scrollLeft -= bounds.left + 4 - selected.left;
        else if (selected.right > bounds.right - endPad) rail.scrollLeft += selected.right - bounds.right + endPad;
      });
      if (config.onRender) config.onRender(current);
    }

    /* '전체 보기' — 펼친 뒤 새로 드러난 첫 카드로 초점을 옮긴다(화면은 움직이지 않는다). */
    function showAllServices(revealFrom) {
      root.setAttribute("data-cd-af-expanded", "true");
      render();
      var next = panel.querySelectorAll(".gk-af-card, .fortune-gateway__rec")[revealFrom];
      if (!next || typeof next.focus !== "function") return;
      try { next.focus({ preventScroll: true }); } catch (_) { next.focus(); }
    }

    /* 가격 칩 건수: 가격 축을 뺀 나머지 조건으로 거른 결과를 버킷별로 센다. 0건 칩은 비활성화. */
    root.addEventListener('cd:finder-refresh', render);

    function updatePriceCounts(current) {
      var base = filterServices(Object.assign({}, current, { buckets: [] }));
      var counts = Object.create(null);
      base.forEach(function (item) {
        item.buckets.forEach(function (b) { counts[b] = (counts[b] || 0) + 1; });
      });
      var chipNodes = root.querySelectorAll("[" + config.priceAttr + "]");
      Array.prototype.forEach.call(chipNodes, function (chip) {
        var bucket = chip.getAttribute(config.priceAttr);
        var n = counts[bucket] || 0;
        var rangeText = priceRangeText(bucket);
        var range = chip.querySelector(".cd-af__range");
        if (rangeText && !range) { range = document.createElement("small"); range.className = "cd-af__range"; chip.insertBefore(range, chip.querySelector(".cd-af__count")); }
        if (range) range.textContent = rangeText;
        var badge = chip.querySelector(".cd-af__count");
        if (!badge) { badge = document.createElement("small"); badge.className = "cd-af__count"; chip.appendChild(badge); }
        badge.textContent = String(n);
        var on = chip.getAttribute("aria-pressed") === "true";
        chip.disabled = !n && !on;
      });
    }

    function resetAll() {
      if (sortSelect) sortSelect.value = "recommended";
      if (input) input.value = '';
      if (config.showAll) root.setAttribute("data-cd-region", "all");
      if (config.showAll) root.removeAttribute("data-cd-af-expanded");
      var pressed = root.querySelectorAll('[aria-pressed="true"]');
      Array.prototype.forEach.call(pressed, function (chip) { chip.setAttribute('aria-pressed', 'false'); });
      setCategory("all");
      if (progressive) progressive.hidden = false;
      render();
    }

    /* 카테고리 칩(모든 운세) — 라디오처럼 늘 하나가 눌려 있다('전체' 포함). 보이지 않는 칩 값은 '전체'로 돌린다. */
    function setCategory(value) {
      if (!config.categoryAttr) return "all";
      var catChips = root.querySelectorAll("[" + config.categoryAttr + "]");
      var known = Array.prototype.some.call(catChips, function (chip) { return !chip.hidden && chip.getAttribute(config.categoryAttr) === value; });
      if (!known) value = "all";
      Array.prototype.forEach.call(catChips, function (chip) {
        chip.setAttribute("aria-pressed", String(chip.getAttribute(config.categoryAttr) === value));
      });
      if (config.showAll && value !== "all") {
        root.setAttribute("data-cd-region", "all");
        var explore = root.querySelector("[data-cd-explore]");
        if (explore) explore.open = false;
      }
      return value;
    }
    if (config.categoryAttr) {
      Array.prototype.forEach.call(root.querySelectorAll("[" + config.categoryAttr + "]"), function (chip) {
        chip.addEventListener("click", function (event) {
          var value = chip.getAttribute(config.categoryAttr);
          if (config.onCategoryPick) config.onCategoryPick(value, event);
          else { setCategory(value); render(); }
        });
      });
    }

    /* 고민 칩 — 단일 선택(다시 누르면 해제) */
    if (config.purposeAttr) {
      var chips = root.querySelectorAll(config.chipSelector + "[" + config.purposeAttr + "]");
      Array.prototype.forEach.call(chips, function (chip) {
        chip.addEventListener("click", function () {
          var wasOn = chip.getAttribute("aria-pressed") === "true";
          Array.prototype.forEach.call(chips, function (other) {
            other.setAttribute("aria-pressed", "false");
          });
          if (!wasOn) chip.setAttribute("aria-pressed", "true");
          if (config.showAll) {
            root.setAttribute("data-cd-region", "all");
            root.querySelector('[data-cd-explore]').open = false;
          }
          /* 목적을 고르면 방식·가격 필터를 드러낸다(단계적 탐색). */
          if (progressive) progressive.hidden = wasOn;
          render();
        });
      });
    }

    /* 모든 운세의 방식은 단일 선택. 기존 디스커버의 방식·가격 다중 선택은 유지한다. */
    if (config.filterChipSelector) {
      var multiAttrs = [config.methodAttr, config.priceAttr].filter(Boolean);
      var multiSelector = multiAttrs
        .map(function (attr) { return config.filterChipSelector + "[" + attr + "]"; })
        .join(", ");
      var fchips = multiSelector ? root.querySelectorAll(multiSelector) : [];
      Array.prototype.forEach.call(fchips, function (fchip) {
        fchip.addEventListener("click", function () {
          var on = fchip.getAttribute("aria-pressed") === "true";
          if (config.showAll && fchip.hasAttribute(config.methodAttr)) {
            fchips.forEach(function (other) {
              if (other.hasAttribute(config.methodAttr)) other.setAttribute("aria-pressed", "false");
            });
            root.setAttribute("data-cd-region", "all");
            root.querySelector('[data-cd-explore]').open = false;
          }
          fchip.setAttribute("aria-pressed", on ? "false" : "true");
          render();
        });
      });
    }

    if (input) {
      var timer = 0;
      var composing = false;
      var lastTrackedQuery = "";
      function trackSearch() {
        var query = norm(input.value);
        if (!query || query === lastTrackedQuery) return;
        lastTrackedQuery = query;
        if (typeof window.cdTrackDiscovery === 'function') window.cdTrackDiscovery('view_search_results', {
          itemListId: 'search', intentId: searchIntent(query), resultCount: filterServices(state()).length
        });
      }
      function search() {
        if (config.showAll) root.setAttribute("data-cd-region", "all");
        window.clearTimeout(timer);
        if (composing) return;
        timer = window.setTimeout(function () { render(); trackSearch(); }, 120);
      }
      input.addEventListener("input", search);
      input.addEventListener("compositionstart", function () { composing = true; window.clearTimeout(timer); });
      input.addEventListener("compositionend", function () { composing = false; search(); });
      /* 카탈로그를 첫 타이핑 때 만들면 결과가 입력 뒤 500ms 를 넘겨 나타나 사용자 입력에
         귀속되지 못하고 CLS 로 계상된다(실측 0.3185 — docs/handoff/mobile-home-perf.md).
         🔴 focus 안에서 동기로 만들지 말 것 — 비용이 focus 지연으로 옮겨갈 뿐이다. */
      input.addEventListener("focus", warmCatalogue, { once: true });
      root.querySelectorAll('[data-search-query]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          var active = chip.getAttribute('aria-pressed') === 'true';
          root.querySelectorAll('[data-purpose],[data-method]').forEach(function (other) { other.setAttribute('aria-pressed', 'false'); });
          input.value = active ? '' : chip.getAttribute('data-search-query');
          if (config.showAll) root.setAttribute('data-cd-region', 'all');
          window.clearTimeout(timer);
          render();
          trackSearch();
        });
      });
    }
    if (clearButton && input) {
      clearButton.addEventListener('click', function () {
        input.value = '';
        render();
        input.focus({ preventScroll: true });
      });
    }
    if (resetButton) resetButton.addEventListener('click', resetAll);
    if (sortSelect) sortSelect.addEventListener('change', render);
    if (config.showAll) root.querySelectorAll("[data-region]").forEach(function (button) {
      button.addEventListener("click", function () {
        root.setAttribute("data-cd-region", button.getAttribute("data-region"));
        root.querySelectorAll('.cd-af__chip,.cd-af__fchip').forEach(function (chip) { chip.setAttribute('aria-pressed', 'false'); });
        setCategory("all");
        if (input) input.value = "";
        render();
      });
    });

    /* 첫 렌더로 기본 목록을 깐다. 이건 사용자 행동의 결과가 아니므로 aria-live 를 잠깐 떼어,
       스크린리더가 페이지 로드 직후 6개를 읽어 내려가지 않게 한다. 이후 렌더는 그대로 알린다. */
    var live = panel.getAttribute("aria-live");
    if (live) panel.removeAttribute("aria-live");
    render();
    if (live) panel.setAttribute("aria-live", live);

    return { render: render, reset: resetAll, setCategory: setCategory, state: state };
  }

  function warmCatalogue() {
    if (catalogue) return;
    var run = function () {
      try { ensureCatalogue(); } catch (_) {}
    };
    (window.requestIdleCallback || function (fn) { return window.setTimeout(fn, 0); })(run);
  }

  /* ── 모든 운세 화면(2026-10-03 운세 정원 개편) ─────────────────
     검색·방식·고민 블록(#cdAllFortunesRoot) 하나를 두 곳에 옮겨 단다.
     모바일: 기존 '모든 운세' 개요 패널(#cdMobileFortuneOverview) 맨 위 — 그 아래 즐겨찾기·카테고리는 그대로.
     데스크톱: 시트 #cdAllFortunes(js/core/shell-sheet.js).
     노드를 옮기므로 입력값·칩 상태·리스너가 함께 따라간다. 카드·검색은 위 카탈로그 단일 출처다.
     상태는 sessionStorage 에만 둔다(URL 파라미터를 늘리지 않는다). 카드를 눌러 떠났다가
     뒤로 오면(bfcache 복원이든 새 로드든) 화면을 다시 열고 검색어·칩·스크롤을 되살린다. */
  var AF_KEY = "cd.allFortunes.v1";
  var AF_RETURN_MS = 30 * 60 * 1000;
  var allFortunes = null;

  function afRead() {
    try {
      var saved = JSON.parse(window.sessionStorage.getItem(AF_KEY) || "null");
      return saved && typeof saved === "object" ? saved : null;
    } catch (_) { return null; }
  }

  function afWrite(patch) {
    try {
      var next = Object.assign({}, afRead() || {}, patch);
      window.sessionStorage.setItem(AF_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function afScroller(root) {
    return root.closest("#cdMobileFortuneOverview") || root.closest(".cd-sheet__body");
  }

  function afApplySaved(root, saved) {
    if (typeof saved.concern === 'string') root.setAttribute('data-af-concern', saved.concern);
    var input = document.getElementById("cdAllFortunesSearch");
    if (input && typeof saved.query === "string") input.value = saved.query;
    root.setAttribute("data-cd-region", norm(saved.query) ? "all" : regionById(saved.region).id);
    if (saved.expanded === true) root.setAttribute("data-cd-af-expanded", "true");
    else root.removeAttribute("data-cd-af-expanded");
    var wanted = { "data-purpose": Array.isArray(saved.purposes) ? saved.purposes.slice(0, 1) : [],
      "data-method": Array.isArray(saved.methods) ? saved.methods.slice(0, 1) : [],
      "data-price": Array.isArray(saved.buckets) ? saved.buckets.filter(function (b) { return BUCKET_ORDER.indexOf(b) !== -1; }) : [] };
    /* 카테고리(2026-12-11). 예전 세션 값(purposes)은 legacyPurposes 로 같은 카테고리에 잇는다. */
    var category = categoryFor(saved.category) || categoryFor(Array.isArray(saved.purposes) ? saved.purposes[0] : "") || "all";
    root.querySelectorAll("[data-category]").forEach(function (chip) {
      chip.setAttribute("aria-pressed", String(chip.getAttribute("data-category") === category));
    });
    var sortNode = root.querySelector("[data-cd-sort]");
    if (sortNode && (saved.sort === "priceAsc" || saved.sort === "priceDesc")) sortNode.value = saved.sort;
    Object.keys(wanted).forEach(function (attr) {
      var chips = root.querySelectorAll("[" + attr + "]");
      Array.prototype.forEach.call(chips, function (chip) {
        chip.setAttribute("aria-pressed", wanted[attr].indexOf(chip.getAttribute(attr)) !== -1 ? "true" : "false");
      });
    });
    /* 방식·가격은 접힌 보조 필터다(2026-12-05 결정 6 D1). 복원한 선택이 있으면 펼쳐서 보이게 한다. */
    var filterPanel = root.querySelector("[data-cd-filter-panel]");
    if (filterPanel && (wanted["data-method"].length || wanted["data-price"].length)) filterPanel.open = true;
  }

  function afEmptyState(current, retry) {
    var box = document.createElement("div");
    box.className = "cd-af__empty";
    function label(tag, key, fallback, className) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      node.setAttribute("data-cd-trans", "home.gardenCopy." + key);
      node.setAttribute("data-cd-origin-text", fallback);
      node.textContent = translate("home.gardenCopy." + key, fallback);
      return node;
    }
    box.appendChild(label("p", "allEmpty", "찾는 운세가 없어요", "cd-af__empty-title"));
    box.appendChild(label("p", "allEmptyHint", "다른 말로 찾거나 조건을 풀어 보세요."));
    var actions = document.createElement("div");
    actions.className = "cd-af__empty-actions";
    if (current.query) {
      // 검색어만 바꾸어 결과가 나오는 공개 상품명만 제안한다. 입력한 문장은 노출하지 않는다.
      var base = sortServices(filterServices(Object.assign({}, current, { query: "" })), current.sort);
      var terms = norm(current.query);
      var groups = SYNONYM_GROUPS.filter(function (group) {
        return group.some(function (word) { return word.length > 1 && terms.includes(word); });
      });
      var related = base.filter(function (item) {
        return groups.some(function (group) { return group.some(function (word) { return item.hay.includes(word); }); });
      });
      var suggestions = document.createElement("div");
      suggestions.className = "cd-af__empty-suggestions";
      var names = new Set();
      related.concat(base).some(function (item) {
        if (!item.name || names.has(item.name)) return false;
        names.add(item.name);
        var choice = document.createElement("button");
        choice.type = "button";
        choice.textContent = item.name;
        choice.addEventListener("click", function () { retry(item.name); });
        suggestions.appendChild(choice);
        return names.size === 3;
      });
      if (names.size) box.appendChild(suggestions);
      var clear = label("button", "allClear", "검색어 지우기", "cd-af__empty-clear");
      clear.type = "button";
      clear.addEventListener("click", function () { retry(""); });
      actions.appendChild(clear);
    }
    var again = label("button", "allReset", "조건 초기화", "cd-af__empty-reset");
    again.type = "button";
    again.addEventListener("click", function () { retry(null); });
    actions.appendChild(again);
    box.appendChild(actions);
    return box;
  }

  function ensureAllFortunes() {
    if (allFortunes) return allFortunes;
    var root = document.getElementById("cdAllFortunesRoot");
    if (!root) return null;
    mountRegions(root);
    var saved = afRead();
    if (saved) afApplySaved(root, saved);
    var api = mount({
      rootId: "cdAllFortunesRoot",
      resultsId: "cdAllFortunesResults",
      inputId: "cdAllFortunesSearch",
      summaryId: "cdAllFortunesSummary",
      chipSelector: ".cd-af__chip",
      filterChipSelector: ".cd-af__fchip",
      purposeAttr: "data-purpose",
      categoryAttr: "data-category",
      methodAttr: "data-method",
      priceAttr: "data-price",
      showAll: true,
      emptyState: afEmptyState,
      onCategoryPick: function (value, event) { afPickCategory(value, event && event.isTrusted !== false); },
      onRender: function (current) {
        afWrite({ query: current.query, purposes: current.purposes, category: current.category, concern: current.concern || null, methods: current.methods, buckets: current.buckets, sort: current.sort, region: current.region,
          expanded: root.getAttribute("data-cd-af-expanded") === "true" });
        if (afNav.sid) afNav.steps[afNav.pos] = current.category;
      }
    });
    /* 정본 섬이 없는 화면에서는 카테고리 칩을 '전체'만 남긴다(판정할 수 없는 칩을 보이지 않는다). */
    if (!homeCategoryMap()) root.querySelectorAll('[data-category]:not([data-category="all"])').forEach(function (chip) { chip.hidden = true; });
    root.addEventListener("click", function (event) {
      var target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target.closest("[data-cd-af-browse]")) {
        afBrowseCollections();
        return;
      }
      var card = target.closest("#cdAllFortunesResults a[href], #cdAllFortunesResults button");
      if (!card) return;
      var itemId = card.getAttribute('data-cd-service-id');
      if (itemId && typeof window.cdTrackDiscovery === 'function') {
        var query = document.getElementById('cdAllFortunesSearch').value;
        var detail = { itemId: itemId, itemListId: 'search', intentId: searchIntent(query) };
        window.cdTrackDiscovery('select_item', detail);
        if (norm(query)) window.cdTrackDiscovery('search_result_select', detail);
      }
      var box = afScroller(root);
      afWrite({ scrollTop: box ? box.scrollTop : 0, returnAt: Date.now() });
      // 공용 디스패처(document 버블)보다 이 리스너가 먼저 돈다 — 실행 전에 닫는다.
      afCloseOverviewFor(root, card);
    });
    // 모바일 터치 브리지(js/mobile-interaction-patch.js)는 일부 액션(MBTI 등)을 document capture 에서
    // 직접 실행하고 전파를 멈춰 위 리스너까지 오지 않는다. 브리지가 처리한 클릭만 실행 뒤에 닫는다.
    // 브리지가 막은 고스트·스크롤 클릭은 처리 표시가 없으니 닫지 않는다.
    window.addEventListener("click", function (event) {
      var target = event.target instanceof Element ? event.target : null;
      var card = target && root.contains(target) ? target.closest("#cdAllFortunesResults button[data-action], #cdAllFortunesResults a[href][data-action]") : null;
      if (!card) return;
      window.setTimeout(function () {
        if (event.__cdMobileBridgeHandled) afCloseOverviewFor(root, card);
      }, 0);
    }, true);
    allFortunes = { root: root, api: api };
    return allFortunes;
  }

  // 모바일 오버레이(#cdMobileFortuneOverview, z 965)는 화면 안에서 실행되는 카드(무료 사주 입력 폼·MBTI 모달)를
  // 가린다. 데스크톱 시트가 링크·액션 클릭에 닫히듯(shell-sheet) 무료 data-action 카드는 오버레이를 닫는다.
  // 유료 카드는 상세 시트(#tilePvwOverlay)가 오버레이 위에 뜨므로 그대로 둔다.
  function afCloseOverviewFor(root, card) {
    if (root.getAttribute("data-cd-af-host") !== "overview") return;
    if (!card.hasAttribute("data-action") || card.hasAttribute("data-pvw-paid")) return;
    var overlay = window.cdMobileCollectionFullscreen;
    if (overlay && overlay.isOpen()) overlay.close();
  }

  // 데스크톱 시트의 '카테고리로 둘러보기' — 시트를 닫고 옛 경로(정원 컬렉션으로 스크롤)로 간다.
  // 시트가 닫히며 스크롤을 되돌리므로, 닫힘 이벤트 뒤에 움직인다.
  function afBrowseCollections() {
    var go = function () {
      if (typeof window.cdOpenAllFortunes === "function") window.cdOpenAllFortunes({ browse: true });
    };
    var sheets = window.CodeDestinyShellSheet;
    var sheet = document.getElementById("cdAllFortunes");
    if (sheets && sheet && sheets.isOpen("cdAllFortunes")) {
      sheet.addEventListener("cd:sheet-close", function () { window.setTimeout(go, 0); }, { once: true });
      sheets.close("cdAllFortunes");
    } else {
      go();
    }
  }

  // '대표 상담 여섯 장 보기' — 시트·오버레이를 닫고 홈 덱으로 스크롤한다. 덱이 없으면 링크대로 이동.
  // 시트·오버레이가 닫히며 스크롤을 되돌리므로, 닫힌 뒤에 움직인다.
  function afGoSignature(event) {
    var link = event.target && event.target.closest ? event.target.closest("[data-cd-af-signature]") : null;
    var deck = document.getElementById("cdSignatureConsult");
    if (!link || !deck) return;
    event.preventDefault();
    var go = function () { deck.scrollIntoView({ block: "start" }); };
    var sheets = window.CodeDestinyShellSheet;
    var sheet = document.getElementById("cdAllFortunes");
    var overlay = window.cdMobileCollectionFullscreen;
    if (sheets && sheet && sheets.isOpen("cdAllFortunes")) {
      sheet.addEventListener("cd:sheet-close", function () { window.setTimeout(go, 0); }, { once: true });
      sheets.close("cdAllFortunes");
    } else if (overlay && overlay.isOpen()) {
      overlay.close();
      window.setTimeout(go, 0);
    } else {
      go();
    }
  }

  // host 에 블록을 단다. before 가 있으면 그 앞에, 없으면 끝에.
  function attachAllFortunes(host, before) {
    var af = ensureAllFortunes();
    if (!af || !host) return false;
    if (!catalogue) af.api.render();
    if (af.root.parentNode !== host || (before && af.root.nextSibling !== before)) {
      host.insertBefore(af.root, before || null);
    }
    af.root.setAttribute("data-cd-af-host", host.id === "cdMobileFortuneOverview" ? "overview" : "sheet");
    return true;
  }

  function afRestoreScroll(top) {
    if (!allFortunes || !top) return;
    window.requestAnimationFrame(function () {
      var box = afScroller(allFortunes.root);
      if (box) box.scrollTop = top;
    });
  }

  /* ── 카테고리 칩 내비게이션(2026-12-11 설계 C) ─────────────────
     칩을 누르면 #services/<id> 를 history 에 쌓고(pushState), 뒤로가기는 직전 카테고리와 그 스크롤로 돌아간다.
     기존 장치 위에 얹는다: 카탈로그를 닫는 뒤로가기(모바일 오버레이 popstate·백스택 런타임·셸 시트)는 그대로 두고,
     이 세션이 쌓은 항목 사이의 뒤로가기만 받아 소비한다(stopImmediatePropagation — 뒤에 등록된 백스택 런타임을 막는다).
     window 대상 리스너는 capture 여부와 상관없이 등록 순서대로 불리므로, 먼저 등록된 모바일 오버레이 닫기 처리기는
     ownsHistoryEntry() 로, route()(home-funnel.js)는 consumeHashNav() 로 먼저 물어 건너뛴다.
     닫힌 뒤 남은 항목(옛 세션)으로 돌아오면 그 세션 앞 항목으로 건너뛴다.
     카테고리별 scrollTop 은 메모리에만 둔다. */
  var AF_SID = "cdCatalogSid";
  var AF_STEP = "cdCatalogStep";
  var afNav = { sid: "", pos: 0, steps: ["all"], scroll: Object.create(null), hash: "", skipHash: null };

  function afCatalogVisible() {
    var sheet = document.getElementById("cdAllFortunes");
    if (sheet && sheet.open && allFortunes && sheet.contains(allFortunes.root)) return true;
    var overlay = window.cdMobileCollectionFullscreen;
    return !!(overlay && overlay.isOpen() && overlay.isOverview() && allFortunes && allFortunes.root.closest("#cdMobileFortuneOverview"));
  }
  function afEndSession() { afNav.sid = ""; afNav.pos = 0; afNav.steps = ["all"]; }
  function afReducedMotion() {
    try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; }
  }

  /* 카드 등장 모션(2026-12-11 설계 D, styles/ggulggul-kit.css 의 .gk-rise/gkRiseIn). 카드는 기본이 보이는 상태다.
     무장할 때 아직 아래쪽 화면 밖에 있던 카드만, 처음 들어올 때 한 번 8px 상승·페이드한다(같은 콜백에서 들어온 카드끼리 40ms 차,
     지연은 6장째에서 멈춤 — CSS). 이미 보이던 카드·숨어 있던 카드·가로 레일 밖 카드는 움직이지 않는다. 한 번 들어온 카드는
     다시 무장하지 않는다(카드 노드는 cardCache 로 재사용된다). 동작 줄이기면 아무것도 무장하지 않는다. */
  var gkRiseObserver = null;
  function gkRiseViewBottom(card) {
    var box = card.closest("#cdMobileFortuneOverview, .cd-sheet__body");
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
  /* 칩 항목 사이 이동이 일으킨 hashchange 는 route()(home-funnel.js)가 먼저 묻고 건너뛴다. window 대상 리스너는 등록 순서대로
     불려 여기서 capture 로 막아도 먼저 등록된 route() 를 막지 못한다(2026-12-11 실측). */
  function afSwallowHashchange() {
    var hash = location.hash;
    afNav.skipHash = hash;
    window.setTimeout(function () { if (afNav.skipHash === hash) afNav.skipHash = null; }, 600);
  }
  function afConsumeHashNav() {
    if (afNav.skipHash == null || afNav.skipHash !== location.hash) return false;
    afNav.skipHash = null;
    return true;
  }
  /* 칩 줄이 sticky 로 붙는 높이(검색 + 칩). 그리드 머리를 그 아래에 맞춘다. */
  function afGridTop(box) {
    var results = document.getElementById("cdAllFortunesResults");
    if (!results || !box) return 0;
    var cats = allFortunes.root.querySelector(".gk-af__cats");
    var search = allFortunes.root.querySelector(".cd-af__search");
    var sticky = (cats ? cats.offsetHeight : 0) + (search ? search.offsetHeight : 0);
    return Math.max(0, Math.round(results.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - sticky - 8));
  }
  function afScrollBoxTo(box, top) {
    if (!box) return;
    try { box.scrollTo({ top: top, behavior: "instant" }); } catch (_) { box.scrollTop = top; }
  }
  /* 칩 적용 + 스크롤. 저장된 위치가 있으면 되살리고, 없으면 그리드 머리가 칩 아래 오도록 위로만 당긴다. */
  function afApplyCategory(value) {
    if (!allFortunes) return;
    var box = afScroller(allFortunes.root);
    var run = function () {
      var applied = allFortunes.api.setCategory(value);
      allFortunes.api.render();
      if (!box) return;
      var saved = afNav.scroll[applied];
      var top = afGridTop(box);
      if (typeof saved === "number") afScrollBoxTo(box, saved);
      else if (box.scrollTop > top) afScrollBoxTo(box, top);
    };
    if (typeof document.startViewTransition === "function" && !afReducedMotion() && afCatalogVisible()) {
      try { document.startViewTransition(run); return; } catch (_) {}
    }
    run();
  }
  function afPickCategory(value, user) {
    if (!allFortunes) return;
    var current = allFortunes.api.state().category;
    var box = afScroller(allFortunes.root);
    if (value === current) { allFortunes.api.render(); return; }
    if (box) afNav.scroll[current] = box.scrollTop;
    if (user && afCatalogVisible()) {
      if (!afNav.sid) { afNav.sid = String(Date.now()); afNav.pos = 0; afNav.steps = [current]; afNav.hash = location.hash; }
      afNav.steps = afNav.steps.slice(0, afNav.pos + 1);
      afNav.pos += 1;
      afNav.steps[afNav.pos] = value;
      var entry = Object.assign({}, history.state && typeof history.state === "object" ? history.state : {});
      entry[AF_SID] = afNav.sid;
      entry[AF_STEP] = afNav.pos;
      try {
        history.pushState(entry, "", location.pathname + location.search + "#services" + (value === "all" ? "" : "/" + value));
        afNav.hash = location.hash;
      } catch (_) {}
    }
    afApplyCategory(value);
  }
  /* 이 popstate 가 열린 카탈로그의 칩 항목(또는 그 세션의 첫 항목)으로 돌아가는 것인가. 오버레이 닫기 처리기가 먼저 묻는다. */
  /* 카탈로그 위에 결제 선택창·상세 시트·다른 대화상자가 떠 있는가. 그때의 뒤로가기는 그 창 몫이다
     (모바일 뒤로가기 런타임의 findTopTransientSurface 계약 — 결제창 1단계 복귀/취소가 칩보다 먼저). */
  function afSurfaceOnTop() {
    try {
      var checkout = window.__cdCheckoutEntry;
      if (checkout && typeof checkout.hasOpenPaymentChoiceModal === "function" && checkout.hasOpenPaymentChoiceModal()) return true;
    } catch (_) {}
    var preview = document.getElementById("tilePvwOverlay");
    if (preview && preview.classList.contains("pvw-open")) return true;
    return Array.prototype.some.call(document.querySelectorAll("dialog[open]"), function (dialog) { return dialog.id !== "cdAllFortunes"; });
  }
  function afOwnsHistoryEntry(event) {
    if (!afNav.sid || !allFortunes || !afCatalogVisible() || afSurfaceOnTop()) return false;
    var entry = event && event.state && typeof event.state === "object" ? event.state : {};
    var marked = typeof entry[AF_SID] === "string" && entry[AF_SID];
    return marked === afNav.sid || (!marked && afNav.pos > 0);
  }
  function afOnPopState(event) {
    var entry = event.state && typeof event.state === "object" ? event.state : {};
    var marked = typeof entry[AF_SID] === "string" && entry[AF_SID];
    var prevHash = afNav.hash;
    var swallow = function () {
      event.stopImmediatePropagation();
      if (location.hash !== prevHash) afSwallowHashchange();
      afNav.hash = location.hash;
    };
    if (!afCatalogVisible()) afEndSession();
    if (!afNav.sid) {
      if (!marked || afSurfaceOnTop()) return;
      /* 닫힌 카탈로그가 남긴 칩 항목: 그 세션 앞 항목으로 건너뛴다(카탈로그를 다시 열지 않는다). */
      swallow();
      var depth = Number(entry[AF_STEP]) || 0;
      if (depth > 0) { try { history.go(-depth); } catch (_) {} }
      return;
    }
    var target;
    if (marked === afNav.sid) target = Number(entry[AF_STEP]) || 0;
    else if (!marked && afNav.pos > 0) target = 0;
    else return;
    if (afSurfaceOnTop()) {
      /* 위의 창은 런타임이 닫게 둔다(전파를 막지 않는다). 칩 기록 위치만 맞추고, 해시가 바뀌었으면 route() 가 다시 열지 않게 한다. */
      if (location.hash !== prevHash) afSwallowHashchange();
      afNav.hash = location.hash;
      if (marked === afNav.sid) afNav.pos = target;
      return;
    }
    var box = afScroller(allFortunes.root);
    var current = allFortunes.api.state().category;
    if (box) afNav.scroll[current] = box.scrollTop;
    afNav.pos = target;
    swallow();
    afApplyCategory(afNav.steps[target] || "all");
  }
  window.addEventListener("popstate", afOnPopState, true);

  /* 해시(#services/<x>)·딥링크로 칩을 고른다. 카테고리 id → 그 칩, 옛 purpose → legacyPurposes 카테고리,
     tarot → 체계(방식) 칩. history 는 쌓지 않는다(이미 해시 이동으로 항목이 생겼다). */
  function afSelect(filter) {
    var af = ensureAllFortunes();
    if (!af || !filter) return false;
    if (filter === "tarot") {
      var tarot = af.root.querySelector('[data-method="tarot"]');
      af.api.setCategory("all");
      if (tarot && tarot.getAttribute("aria-pressed") !== "true") { tarot.click(); return true; }
      af.api.render();
      return !!tarot;
    }
    var category = categoryFor(filter);
    if (!category) return false;
    af.api.setCategory(category);
    af.api.render();
    return true;
  }

  /* 진입 관문(/)의 "꽃정원에서 모든 운세 보기"(/ggulggul/?q=<검색어>#homeFinder, 2026-12-22)가 넘긴 검색어로 거른다.
     홈 검색 제출([data-home-search])과 같은 상태(전체 영역·고민 없음)로 둔다. */
  function afQuery(query) {
    var text = typeof query === "string" ? query.trim().slice(0, 90) : "";
    var af = text ? ensureAllFortunes() : null;
    if (!af) return false;
    afApplySaved(af.root, { query: text, purposes: [], region: "all" });
    af.api.render();
    return true;
  }

  function bootAllFortunes() {
    var search = document.querySelector('[data-home-search]');
    if (search) search.addEventListener('submit', function (event) {
      event.preventDefault();
      var error = search.querySelector('[data-finder-error]');
      var af = ensureAllFortunes();
      if (!af || !REGISTRY.length || typeof window.cdOpenAllFortunes !== 'function') {
        // The catalogue and picker are initialized by the shell. A second submit retries their loading.
        if (!error.hidden) { window.location.reload(); return; }
        error.hidden = false;
        error.textContent = translate('home.shelf.finderError', '상담 목록을 불러오지 못했어요. 잠시 후 검색을 다시 눌러 주세요.');
        return;
      }
      error.hidden = true;
      var purpose = event.submitter && event.submitter.name === 'purpose' ? event.submitter.value : '';
      var query = purpose ? '' : search.querySelector('input[type="search"]').value.trim();
      afApplySaved(af.root, { query: query, purposes: purpose ? [purpose] : [], region: 'all' });
      af.api.render();
      window.cdOpenAllFortunes({ search: true });
    });
    document.addEventListener("click", afGoSignature);
    var sheet = document.getElementById("cdAllFortunes");
    if (sheet) {
      sheet.addEventListener("cd:sheet-open", function () {
        attachAllFortunes(sheet.querySelector(".cd-sheet__body"));
      });
      sheet.addEventListener("cd:sheet-close", afEndSession);
    }
    /* 모바일 '모든 운세' 오버레이가 닫히면(전체 화면 해제) 칩 세션도 끝난다. */
    var lastFullscreenPage = null;
    if (window.CodeDestinyNavigationStore) window.CodeDestinyNavigationStore.subscribe(function (next) {
      if (lastFullscreenPage === "all-fortunes" && next.fullscreenPage !== "all-fortunes") afEndSession();
      lastFullscreenPage = next.fullscreenPage;
    });
    window.addEventListener("pageshow", function (event) {
      var saved = afRead();
      if (!saved || !saved.returnAt) return;
      var fresh = Date.now() - saved.returnAt < AF_RETURN_MS;
      var entry = window.performance && performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
      var back = event.persisted || Boolean(entry && entry.type === "back_forward");
      afWrite({ returnAt: 0 });
      if (!fresh || !back || typeof window.cdOpenAllFortunes !== "function") return;
      window.cdOpenAllFortunes();
      afRestoreScroll(saved.scrollTop || 0);
    });
  }

  window.CodeDestinyAllFortunes = {
    attach: attachAllFortunes,
    createOpener: openerNode,
    filter: function (state) { return filterServices(state || {}); },
    keyOf: catalogueKey,
    categoryOf: categoryOfItem,
    select: afSelect,
    query: afQuery,
    ownsHistoryEntry: afOwnsHistoryEntry,
    consumeHashNav: afConsumeHashNav,
    isQuestionSentence: isQuestionSentence,
    armRise: armGkRise
  };

  function boot() {
    bootAllFortunes();
    // The inline bottom navigation can open before this deferred script finishes loading.
    // Complete that first request instead of requiring a second tap to attach the search.
    var pendingOverview = document.getElementById('cdMobileFortuneOverview');
    if (pendingOverview && pendingOverview.classList.contains('is-open')) {
      attachAllFortunes(pendingOverview, pendingOverview.firstChild);
    }
    /* 이 스크립트보다 먼저 들어온 #services/<x> 해시(home-funnel.js)가 남긴 칩 선택을 마저 적용한다. */
    if (window.__cdAllFortunesPendingSelect) {
      var pendingSelect = window.__cdAllFortunesPendingSelect;
      window.__cdAllFortunesPendingSelect = "";
      afSelect(pendingSelect);
    }
    if (window.__cdAllFortunesPendingQuery) {
      var pendingQuery = window.__cdAllFortunesPendingQuery;
      window.__cdAllFortunesPendingQuery = "";
      afQuery(pendingQuery);
    }
    var sourceRoot = document.getElementById('inputPage');
    if (sourceRoot) {
      sourceObserver = new MutationObserver(invalidateSources);
      sourceObserver.observe(sourceRoot, { childList: true, subtree: true });
    }
    function invalidateCatalogue() { catalogue = null; featureImageIndex = null; cardCache = new Map(); }
    function refreshCatalogue() {
      invalidateCatalogue();
      document.querySelectorAll('[data-cd-finder-results]').forEach(function (result) {
        result.dispatchEvent(new CustomEvent('cd:finder-refresh', {bubbles:true}));
      });
    }
    document.addEventListener('cd:question-shelf', refreshCatalogue);
    document.addEventListener('cd:fortune-promo-ended', function () {
      CURATED = REGISTRY.map(currentCard);
      DEFAULT_PICKS = defaultPicks();
      refreshCatalogue();
    });
    document.addEventListener('cd:collection-toggle', invalidateCatalogue);
    window.addEventListener('cd:locale-ready', invalidateCatalogue);
    // Warm source metadata before navigation when a pointer or keyboard approaches the real entry.
    function prepareEntry(event) {
      if (event.target instanceof Element && event.target.closest('[data-action="cdOpenAllFortunes"],#cdMobileBottomNav [data-nav-key="fortunes"]')) warmCatalogue();
    }
    document.addEventListener('pointerover', prepareEntry, { passive: true });
    document.addEventListener('focusin', prepareEntry);
    var home = document.getElementById("cdHomeFunnel");
    var finder = document.getElementById("cdFinder");
    /* 홈 검색은 늘 펼쳐져 있다(2026-10-01). 입력 전에는 결과를 그리지 않으므로 마운트는 가볍다. */
    mount({
      rootId: "fortuneGatewayDiscover",
      resultsId: "fortuneGatewayRecs",
      inputId: "fortuneGatewaySearch",
      /* filtersId 를 주지 않는다 — 방식·가격 필터는 처음부터 보인다.
         예전에는 고민 칩을 눌러야 드러나서 "방식만으로 찾기"가 불가능했다. */
      chipSelector: ".fortune-gateway__chip",
      filterChipSelector: ".fortune-gateway__fchip",
      purposeAttr: "data-purpose",
      methodAttr: "data-method",
      priceAttr: "data-price",
      layout: "rich"
    });

    /* #cdServiceIndex 의 검색·칩은 #cdFinder(fortuneGateway) 와 완전 중복이라 제거했다
       (2026-08-19, 사용자 요청). 이제 홈 검색은 #cdFinder 하나뿐이고, #cdServiceIndex 는
       헤더 + 펼치기 토글 + 컬렉션 그리드(#featureBegin) 로만 남는다. 두 번째 mount() 제거. */

    /* 카탈로그(타일 스크랩)는 홈에서는 검색 영역을 처음 만질 때 데운다 — 첫 화면 비용에 넣지 않는다. */
    if (home && finder && home.contains(finder)) {
      finder.addEventListener("focusin", warmCatalogue, { once: true });
      finder.addEventListener("pointerdown", warmCatalogue, { once: true });
    } else if (!home) {
      /* 2026-10-17 단순화 홈에는 검색 영역이 없다 — 카탈로그는 모든 운세 시트를 열 때(filterServices) 만든다. */
      warmCatalogue();
    }

    /* 네비 '전체 서비스' → 검색 섹션으로 스크롤 + 포커스 */
    document.addEventListener("click", function (event) {
      var jump = event.target instanceof Element ? event.target.closest("[data-cd-service-index-jump]") : null;
      if (!jump) return;
      if (document.getElementById("cdHomeFunnel")) {
        event.preventDefault();
        location.hash = "cdFinder";
        return;
      }
      var target = document.getElementById("cdServiceIndex");
      if (!target) return;
      event.preventDefault();
      try {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (_) {
        location.hash = "cdServiceIndex";
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
