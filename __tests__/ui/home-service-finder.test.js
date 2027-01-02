// 운세 목록 엔진(js/core/home-service-finder.js) — 거르기·중복 제거·진입 버튼 계약을 jsdom 에서 본다.
//
// 2026-12-28 '모든 운세' 창을 없애고 모아 보는 화면을 둘러보기(/ggulggul/services/) 하나로 줄였다.
// 엔진은 홈 프로필 카드의 '운세 고르기'(profile-fortune-finder.mjs)가 계속 쓰므로 화면 대신 공개 API 로 시험한다.
// 둘러보기 쪽 검색·거르기는 explore-*.test.mjs 가 맡는다.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "../..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const shell = read("index.html");
// 체계 허브 6종 — 서로 다른 전용 장면을 쓴다.
const METHOD_HUB_IDS = ["saju", "tarot", "ziwei", "sukuyo", "vedic", "astrology"];
const NEVER = ["data-coin-cost", "data-tile-lock-cost", "data-tile-lock-key", "data-per-use-price"];

/** id 로 요소를 찾아 여는 태그부터 짝이 맞는 닫는 태그까지 잘라 낸다. */
function sliceById(html, id) {
  const idAt = html.indexOf(`id="${id}"`);
  assert.notEqual(idAt, -1, `index.html 에 id="${id}" 가 없다`);
  const start = html.lastIndexOf("<", idAt);
  const tag = /^<([a-z]+)/i.exec(html.slice(start))[1];
  const re = new RegExp(`<${tag}\\b|</${tag}>`, "gi");
  re.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    depth += m[0][1] === "/" ? -1 : 1;
    if (depth === 0) return html.slice(start, m.index + m[0].length);
  }
  throw new Error(`id="${id}" 의 닫는 태그를 못 찾았다`);
}

// jsdom 은 생성 직후 readyState 가 "loading" 이라 엔진이 DOMContentLoaded 를 기다린다.
// 그 이벤트를 실제로 기다린다 — 손으로 dispatch 하면 jsdom 이 뒤이어 한 번 더 쏘아 이중 부팅된다.
async function boot(extraTiles = []) {
  const markup = [
    '<main id="inputPage">',
    // 컬렉션 타일 한 장 — 레지스트리에 없는 항목도 잡히는지 보기 위해서다.
    '<a class="tarot-tile" href="/tarot/healing/" data-action="openTarotHealingModal">',
    '<span class="tarot-tile__title">따뜻한 태양 회복 타로</span>',
    '<span class="tarot-tile__desc">지친 마음을 데우는 회복 리딩</span>',
    '<span class="tarot-tile__coin-badge">1회 5,000원</span>',
    "</a>",
    ...extraTiles,
    "</main>",
    sliceById(shell, "cdHomeCategoryMap"),
  ].join("\n");
  const { window } = new JSDOM(`<!doctype html><html><body>${markup}</body></html>`, {
    url: "https://code-destiny.com/",
    runScripts: "outside-only",
  });
  window.eval(read("js/core/free-fortune-policy.js"));
  window.Date.now = () => Date.parse(window.cdFreeFortunePromoExpiresAt) - 1;
  window.eval(read("js/core/service-registry.js"));
  window.eval(read("js/core/home-service-finder.js"));
  if (window.document.readyState === "loading") {
    await new Promise((resolve) => window.addEventListener("DOMContentLoaded", resolve, { once: true }));
  }
  const api = window.CodeDestinyAllFortunes;
  // jsdom 창 안에서 만든 배열은 프로토타입이 달라 deepEqual 이 어긋난다 — 이쪽 배열로 옮긴다.
  const items = (state) => Array.from(api.filter(state || {}));
  const names = (state) => items(state).map((item) => item.name);
  const byId = (id) => {
    const item = items().find((entry) => entry.id === id);
    assert.ok(item, `목록에 ${id} 가 없다(fail-open)`);
    return item;
  };
  return { window, doc: window.document, api, items, names, byId, registry: Array.from(window.__cdServiceRegistry) };
}

test("레지스트리와 엔진이 실려 서로 맞물린다", async () => {
  const { window, names, registry } = await boot();
  assert.ok(registry.length >= 20, "레지스트리가 비정상적으로 작다");
  assert.ok(window.__cdServiceRegistryMeta.purposes.includes("money"));
  assert.ok(window.__cdServiceRegistryMeta.methods.includes("ziwei"));
  assert.equal(names().length, registry.length + 1, "전체 목록에서 DOM 수집 항목이 빠졌다");
});

test("엔진은 화면을 그리지 않는다 — 모아 보는 화면은 둘러보기 하나다", async () => {
  const { api, doc } = await boot();
  assert.deepEqual(Object.keys(api).sort(), ["armRise", "categoryOf", "createOpener", "filter", "keyOf"]);
  assert.equal(doc.querySelector("dialog"), null);
  for (const gone of ['id="cdAllFortunes"', 'id="cdAllFortunesRoot"', 'id="cdMobileFortuneOverview"']) {
    assert.ok(!shell.includes(gone), `홈에 옛 창 마크업이 남았다: ${gone}`);
  }
});

test("고민 × 방식 × 가격을 겹치고, 방식·가격만으로도 찾는다", async () => {
  const { names } = await boot();
  const life = names({ purposes: ["life"] });
  const lifeVedic = names({ purposes: ["life"], methods: ["vedic"] });
  assert.ok(lifeVedic.length > 0 && lifeVedic.length < life.length, "방식 조건이 결과를 좁히지 못했다");
  assert.ok(lifeVedic.includes("베다점") && !lifeVedic.includes("숙요점"), lifeVedic.join(", "));
  const sukuyo = names({ methods: ["sukuyo"] });
  assert.ok(sukuyo.includes("숙요점") && !sukuyo.includes("타로"), sukuyo.join(", "));
  const free = names({ buckets: ["free"] });
  assert.ok(free.length > 0 && !free.includes("운명의 업"), "무료로 좁혔는데 유료 상담이 남아 있다");
  const freeTarot = names({ buckets: ["free"], methods: ["tarot"] });
  assert.ok(freeTarot.length > 0 && freeTarot.length < free.length);
});

// 2026-10-12 단발 오라클 3,000원·타로 리딩 5,000원, 2026-11-12 이집트 신탁·재회운 타로 무료 전환.
test("3천원 가디언과 5천원 타로를 가격대로 구분하고, 무료 전환 항목은 무료에만 둔다", async () => {
  const { names } = await boot();
  const mid = names({ buckets: ["mid"] });
  assert.ok(mid.includes("사주 가디언 소환진"), mid.join(", "));
  assert.ok(!mid.includes("말과 행동 사이 타로") && !mid.includes("이집트 신탁"), mid.join(", "));
  const high = names({ buckets: ["high"] });
  assert.ok(high.includes("말과 행동 사이 타로"), high.join(", "));
  assert.ok(!high.includes("사주 가디언 소환진") && !high.includes("재회운 타로"), high.join(", "));
  const free = names({ buckets: ["free"] });
  assert.ok(free.includes("이집트 신탁") && free.includes("재회운 타로"), free.join(", "));
});

// 회귀 배경(2026-09-03 실측): 가격대를 시작가 하나에서만 파생해 범위 항목이 걸치는 칸에서 빠졌다.
test("범위 가격 항목은 걸치는 가격대에 모두 나온다", async () => {
  const { names } = await boot();
  const buckets = ["free", "low", "mid", "high", "premium", "vvip"];
  for (const [name, expected] of [
    ["스톤헨지 룬", ["free"]],
    ["마스터 인연의 서", ["vvip"]],
    ["운명의 찻집", ["high", "premium"]],
  ]) {
    assert.deepEqual(buckets.filter((bucket) => names({ buckets: [bucket] }).includes(name)), expected, name);
  }
  assert.ok(names({ buckets: ["high"] }).includes("애니멀 토템"));
  assert.ok(!names({ buckets: ["mid"] }).includes("애니멀 토템"));
});

test("방식은 이름 정규식이 아니라 선언된 값으로 판정한다", async () => {
  const { names, registry } = await boot();
  assert.deepEqual(names({ purposes: ["money"], methods: ["ziwei"] }), ["흑월의 경고", "팩폭 전략소", "자미두수 상담", "자미두수", "네오에게 물어봐"]);
  assert.deepEqual(
    names({ methods: ["tarot"] }).sort(),
    registry.filter((item) => item.methods.includes("tarot")).map((item) => item.name).sort(),
  );
});

test("검색은 레지스트리 밖 컬렉션 타일도 찾고, 태그 없는 항목은 축 조건에서 빠진다", async () => {
  const { names } = await boot();
  assert.ok(names({ query: "따뜻한 태양 회복" }).includes("따뜻한 태양 회복 타로"), "DOM 수집 결과가 검색에서 빠졌다");
  const love = names({ purposes: ["love"] });
  assert.ok(love.includes("마스터 인연의 서"), "연애 결과에 대표 상담이 없다");
  assert.ok(!love.includes("따뜻한 태양 회복 타로"), "태그가 없는 항목이 축 조건 결과에 섞였다");
  const etc = names({ methods: ["etc"] });
  assert.ok(etc.includes("따뜻한 태양 회복 타로"), etc.join(", "));
  assert.ok(!etc.includes("마스터 인연의 서"), "기타에 레지스트리 항목이 섞였다");
});

test("상품명은 띄어쓰기와 관계없이 검색되며 고민·가격 조건을 함께 유지한다", async () => {
  const { names } = await boot();
  for (const [name, purpose] of [["인생의 책", "life"], ["연애 비책", "love"]]) {
    for (const query of [name, name.replace(/\s/g, ""), name.split("").join(" ")]) {
      assert.deepEqual(names({ query, purposes: [purpose], buckets: ["vvip"] }), [name], query);
    }
  }
});

test("동의어로도 찾고, 띄어 쓴 검색어는 단어 순서와 관계없이 함께 찾는다", async () => {
  const { names } = await boot();
  const direct = names({ query: "직장" });
  assert.ok(direct.length > 0, "직장 검색 결과가 없다");
  const viaSynonym = names({ query: "이직" });
  for (const name of direct) assert.ok(viaSynonym.includes(name), `이직 검색에 ${name} 이 빠졌다`);
  assert.ok(names({ query: "나크샤트라" }).includes("베다점"), "나크샤트라로 베다점을 못 찾는다");
  const a = names({ query: "타로 연애" });
  assert.ok(a.length > 0);
  assert.deepEqual(names({ query: "연애 타로" }).sort(), a.sort());
  assert.deepEqual(names({ query: "타로 없는단어zz" }), []);
});

test("항목은 기능 전용 장면을 싣고, 누락된 기능만 비어 있다", async () => {
  const { byId } = await boot();
  const seen = new Set();
  for (const id of [...METHOD_HUB_IDS, "love-secret-ai", "life-book-ai", "new-year-ai"]) {
    const { image } = byId(id);
    assert.equal(image, `/images/service-introductions/${id}-320.webp`, `${id}: 기능 이미지가 아니다`);
    assert.ok(fs.existsSync(path.join(root, "public", image)), `${id}: 이미지 파일이 없다`);
    seen.add(image);
  }
  assert.equal(seen.size, METHOD_HUB_IDS.length + 3);
  const fusion = byId("fusion-fortune");
  assert.ok(fusion.imageSrcset, "초융합의 해상도 후보가 사라졌다");
});

// 🔴 여기서 지키는 것은 "무엇이 붙는가" 보다 **무엇이 안 붙는가** 다 — data-coin-cost 계열이
//    붙는 순간 이 카드에서 _cdRunPerUseCoinGate 가 결제 게이트를 무장한다.
test("진입 버튼은 결제 게이트를 무장하지 않고 결제 여부 표식만 싣는다", async () => {
  const { api, items, byId } = await boot();
  const all = items();
  let paid = 0;
  let free = 0;
  for (const item of all) {
    const node = api.createOpener(item, "opener");
    const label = item.id || item.name;
    for (const banned of NEVER) assert.equal(node.getAttribute(banned), null, `${label}: ${banned}`);
    assert.equal(node.tagName, item.href ? "A" : "BUTTON", label);
    assert.equal(node.getAttribute("href"), item.href || null, label);
    assert.equal(node.getAttribute("data-action"), item.action || null, label);
    assert.ok(!(node.hasAttribute("data-pvw-paid") && node.hasAttribute("data-pvw-free")), label);
    if (node.hasAttribute("data-pvw-paid")) { paid += 1; assert.equal(item.paid, true, label); }
    else assert.equal(node.getAttribute("data-feature-key"), null, `${label}: 무료·상점 항목에 featureKey 가 실렸다`);
    if (node.hasAttribute("data-pvw-free")) free += 1;
  }
  assert.ok(paid > 0 && free > 0, "대조할 유료·무료 항목이 없다(fail-open)");

  const codex = api.createOpener(byId("master-love-codex"), "opener");
  assert.equal(codex.getAttribute("data-pvw-paid"), "1");
  assert.ok(codex.getAttribute("data-feature-key"));
  // 경계 항목. 여기가 갈리면 /points 프로그래매틱 이동(결제 금지 패턴 ⑦)이 열린다.
  const points = api.createOpener(byId("points"), "opener");
  assert.equal(points.getAttribute("data-pvw-paid"), null, "이용권 상점이 유료로 분류됐다");
  assert.equal(points.getAttribute("data-pvw-free"), null);
  const hd = api.createOpener(byId("human-design"), "opener");
  assert.equal(hd.getAttribute("data-pvw-paid"), null, "'무료 시작'인 휴먼 디자인이 유료로 분류됐다");
  assert.equal(hd.getAttribute("data-pvw-free"), "1");
  // 전용 상세 화면이 결제 안내를 맡는 상품은 중간 시트를 한 번 더 열지 않는다.
  const warning = all.find((entry) => entry.featureKey === "heukwol-warning-consultation");
  assert.ok(warning, "흑월의 경고가 없다(fail-open)");
  assert.equal(api.createOpener(warning, "opener").getAttribute("data-pvw-paid"), null);
  assert.equal(api.createOpener(byId("fortune-tea-house"), "opener").getAttribute("data-price-from"), "true");
  // 무료 궁합은 승인된 두 항목뿐이다.
  assert.deepEqual(
    items({ purposes: ["compatibility"], buckets: ["free"] }).map((item) => item.name).sort(),
    ["MBTI 동물 궁합", "동서 통합 궁합"],
  );
});

test("표시 가격은 레지스트리 값을 그대로 쓴다", async () => {
  const { byId, registry } = await boot();
  for (const item of registry) assert.equal(byId(item.id).price, item.price || "", item.id);
  assert.equal(byId("master-love-codex").price, "30,000원~50,000원");
});

// 회귀 배경(2026-09-03 실측): 중복 제거 키가 `name|href|action` 이라 이모지·수식어가 붙은 타일이
// 큐레이션 항목과 다른 항목으로 잡혔다. "무엇을 여는가"(action → featureKey → 정규화 href)로 판정한다.
const DEDUPE_TILES = [
  // ① 큐레이션 dream 과 같은 액션 — 이름이 달라도 걸러져야 한다.
  '<a class="tarot-tile" href="/dream/" data-action="openDreamModal"><span class="tarot-tile__title">🕯️ 해몽 중복본</span></a>',
  // ② 큐레이션 tarot 과 같은 목적지 — 슬래시 유무가 달라도 걸러져야 한다.
  '<a class="tarot-tile" href="/tarot"><span class="tarot-tile__title">🔮 타로 중복본</span></a>',
  // ③ 목적지는 겹치지만 여는 화면이 다르다 — 반드시 살아남아야 한다.
  '<a class="tarot-tile" href="/ziwei/" data-action="navigateToZiweiChart"><span class="tarot-tile__title">자미두수 심화본</span></a>',
];

test("같은 기능을 여는 타일은 이름이 달라도 걸러지고, 다른 화면을 여는 타일은 남는다", async () => {
  const { names } = await boot(DEDUPE_TILES);
  assert.deepEqual(names({ query: "해몽 중복본" }), []);
  assert.deepEqual(names({ query: "타로 중복본" }), []);
  assert.deepEqual(names({ query: "자미두수 심화본" }), ["자미두수 심화본"]);
});

for (const lazy of [false, true]) {
  test(`같은 기능의 링크와 액션 별칭은 한 장만 남는다 (${lazy ? "접힌 컬렉션" : "DOM"})`, async () => {
    const tiles = [
      '<a class="moon-preview-card" href="/yeon-star-hug/"><strong>연이의 마음 별자리</strong></a>',
      '<a class="tarot-tile" href="/yeon-star-hug/" data-action="openYeonStarHug"><span class="tarot-tile__title">🌸 연이의 마음 별자리</span></a>',
      '<a class="tarot-tile" href="/psychotest/" data-action="openPsychotestHub"><span class="tarot-tile__title">🧠 심리테스트 허브</span></a>',
      '<a class="tarot-tile" href="/ziwei/chart/"><span class="tarot-tile__title">별칭 명반 안내</span></a>',
    ];
    const { doc, names } = await boot(lazy ? ['<div class="feat-collection" id="aliasCollection"></div>'] : tiles);
    if (lazy) {
      doc.getElementById("aliasCollection").__cdLazyCards = tiles.map((html) => {
        const template = doc.createElement("template");
        template.innerHTML = html;
        return template.content.firstElementChild;
      });
    }
    assert.deepEqual(names({ query: "마음 별자리" }), ["🌸 연이의 마음 별자리"]);
    assert.deepEqual(names({ query: "심리테스트" }), ["심리테스트"]);
    assert.deepEqual(names({ query: "별칭 명반 안내" }), []);
  });
}

// 회귀 배경(2026-09-12 실측): 모바일은 닫힌 컬렉션 카드를 DOM 에서 떼어 collection.__cdLazyCards 에만 둔다.
test("늦게 분리된 컬렉션 카드도 목록에 남고 소속을 지키며 중복되지 않는다", async () => {
  const { doc, items, names } = await boot();
  assert.ok(names().length > 0); // 목록을 한 번 만든 뒤에 붙여도 다시 읽는다.
  const collection = doc.createElement("div");
  collection.id = "tarotCollection";
  collection.className = "tarot-collection";
  const card = doc.createElement("a");
  card.className = "tarot-tile";
  card.href = "/tarot/late-detached/";
  card.innerHTML = '<span class="tarot-tile__title">늦은 달의 카드</span><span class="tarot-tile__desc">기다림</span>';
  collection.__cdLazyCards = [card, card];
  doc.getElementById("inputPage").appendChild(collection);
  const hits = items({ query: "늦은 달" });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].sourceCollection, "tarotCollection");
  assert.ok(names({ region: "tea" }).includes("늦은 달의 카드"));
  assert.equal(card.isConnected, false);
});

test("지역 조건은 상품의 소속 공간으로 좁힌다", async () => {
  const { items, names } = await boot();
  for (const region of ["strategy", "tea", "moon", "sky", "stars"]) assert.ok(names({ region }).includes("초융합 심층 리딩"), region);
  assert.ok(items({ region: "book" }).some((item) => item.id === "master-love-codex"));
  assert.ok(items({ region: "sky" }).some((item) => item.id === "life-book-ai"));
  assert.ok(names({ region: "tea" }).includes("운명의 찻집") && !names({ region: "tea" }).includes("인생의 책"));
  assert.ok(items({ region: "archive" }).some((item) => item.id === "human-design"));
});

test("무료 검색과 조건에는 전체 무료만 남고 행사 종료 시 판매 가격과 유료 진입으로 바뀐다", async () => {
  const { window, doc, api, items, byId, registry } = await boot();
  const ids = (state) => items(state).map((item) => item.id).sort();
  const expected = registry.filter((item) => item.price === "무료").map((item) => item.id).sort();
  assert.ok(expected.includes("tarot-reunion"));
  assert.deepEqual(ids({ query: "무료" }), expected);
  assert.deepEqual(ids({ buckets: ["free"] }), expected);

  doc.body.insertAdjacentHTML("beforeend", sliceById(shell, "cd-promo-expired-offers"));
  window.Date.now = () => Date.parse(window.cdFreeFortunePromoExpiresAt);
  window.eval(read("js/core/feature-pricing-store.js"));
  const after = ids({ buckets: ["free"] });
  assert.ok(after.includes("dream") && !after.includes("tarot-reunion"), after.join(", "));
  const store = window.CodeDestinyFeaturePricingStore;
  const offer = store.expiredOffer("tarot-reunion-reading");
  assert.equal(offer.kind, "sale");
  const reunion = byId("tarot-reunion");
  assert.equal(reunion.price, store.offerLabel(offer));
  const opener = api.createOpener(reunion, "opener");
  assert.equal(opener.getAttribute("data-pvw-paid"), "1");
  assert.equal(opener.getAttribute("data-feature-key"), "tarot-reunion-reading");
});

test("지역·담당자 문구는 12개 사전에 남아 있다", () => {
  const authored = JSON.parse(read("i18n/authored/worldSearch-01.json"));
  for (const locale of ["ko", "en", "ja", "zh-cn", "zh-tw", "vi", "hi", "es", "fr", "de", "nl", "ms"]) {
    const dict = JSON.parse(read(`public/i18n/${locale}.json`));
    for (const key of Object.keys(authored)) assert.ok(dict.home.worldSearch[key.split(".").at(-1)], `${locale}: ${key}`);
  }
});

// 2026-12-11 카탈로그(설계 C): 카테고리는 태그가 아니라 정본 매핑(#cdHomeCategoryMap)으로 판정한다.
test("카테고리는 정본 매핑으로 좁히고 태그 없는 타일도 포함한다", async () => {
  const { doc, api, items, names } = await boot();
  const self = names({ category: "self" });
  assert.ok(self.includes("따뜻한 태양 회복 타로"), "태그 없는 컬렉션 타일이 카테고리에서 빠졌다");
  assert.deepEqual(self, items().filter((item) => api.categoryOf(item) === "self").map((item) => item.name));
  const byService = JSON.parse(doc.getElementById("cdHomeCategoryMap").textContent).byService;
  assert.deepEqual(
    items({ methods: ["tarot"], category: "love" }).map((item) => item.id),
    items({ methods: ["tarot"] }).filter((item) => byService[item.id] === "love").map((item) => item.id),
  );
});
