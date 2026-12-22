// 홈 통합 운세 탐색기 — 실제 셸 마크업을 jsdom 에 띄워 동작을 본다.
//
// 회귀 배경: 전체 서비스 인덱스(#cdServiceIndex)의 주제 9칩 · 가격 6칩은 마크업에만 있고
// data-fpurpose / data-fprice 를 읽는 JS 가 저장소 전체에 0건이었다. 눌러도 아무 일도
// 일어나지 않은 채 루트 + 미러 6벌에 배포돼 있었다(2026-08-19 실측).
// 정적 문자열 검사로는 "칩이 실제로 결과를 좁히는가"를 알 수 없어 jsdom 으로 확인한다.
//
// 마크업은 픽스처를 새로 쓰지 않고 index.html 에서 잘라 온다 — id·속성이 드리프트하면
// 이 테스트가 먼저 깨져야 하기 때문이다.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "../..");
const shell = fs.readFileSync(path.join(root, "index.html"), "utf8");
const discover = fs.readFileSync(path.join(root, "__tests__/fixtures/home-finder-discover.html"), "utf8");
// 체계 허브 6종 — home-service-finder.js METHOD_HUB_IDS 와 같다. 홈 무료 칸(quick)에는 사주·타로만 남았다.
const METHOD_HUB_IDS = ["saju", "tarot", "ziwei", "sukuyo", "vedic", "astrology"];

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
async function boot(extraTiles = [], { home = false } = {}) {
  const markup = [
    '<main id="inputPage">',
    // 홈(꿀꿀운세) 안에 마운트되면 입력 전에는 결과를 그리지 않는다.
    ...(home ? ['<div id="cdHomeFunnel">'] : []),
    // 2026-10-17 홈에서 디스커버가 빠졌다. 엔진은 모든 운세 시트가 계속 쓰므로 고정 마크업으로 시험한다.
    discover,
    // 컬렉션 타일 한 장 — 레지스트리에 없는 항목이 검색으로만 잡히는지 보기 위해서다.
    '<a class="tarot-tile" href="/tarot/healing/" data-action="openTarotHealingModal">',
    '<span class="tarot-tile__title">따뜻한 태양 회복 타로</span>',
    '<span class="tarot-tile__desc">지친 마음을 데우는 회복 리딩</span>',
    '<span class="tarot-tile__coin-badge">1회 5,000원</span>',
    "</a>",
    ...extraTiles,
    ...(home ? ["</div>"] : []),
    "</main>",
  ].join("\n");

  const dom = new JSDOM(`<!doctype html><html><body>${markup}</body></html>`, {
    url: "https://code-destiny.com/",
    runScripts: "outside-only",
  });
  const { window } = dom;
  window.eval(fs.readFileSync(path.join(root, "js/core/free-fortune-policy.js"), "utf8"));
  window.Date.now = () => Date.parse(window.cdFreeFortunePromoExpiresAt) - 1;
  window.eval(fs.readFileSync(path.join(root, "js/core/service-registry.js"), "utf8"));
  window.eval(fs.readFileSync(path.join(root, "js/core/home-service-finder.js"), "utf8"));
  if (window.document.readyState === "loading") {
    await new Promise((resolve) => window.addEventListener("DOMContentLoaded", resolve, { once: true }));
  }
  return { window, doc: window.document };
}

// 모든 운세는 24개씩 이어 그린다 — 전체를 검증하는 테스트는 '더 보기'를 끝까지 펼친다.
const expandAll = (panel) => {
  for (let guard = 0; guard < 50; guard += 1) {
    const more = panel.querySelector(".cd-af__more");
    if (!more) break;
    more.click();
  }
};
const names = (panel) => (expandAll(panel), Array.from(panel.querySelectorAll(".fortune-gateway__rec-name, .gk-af-card .gk-card__title")).map((n) =>
    n.firstChild.textContent.trim(),
  ));

test("레지스트리와 엔진이 실려 서로 맞물린다", async () => {
  const { window } = await boot();
  assert.ok(Array.isArray(window.__cdServiceRegistry), "레지스트리 배열이 없다");
  assert.ok(window.__cdServiceRegistry.length >= 20, "레지스트리가 비정상적으로 작다");
  assert.ok(window.__cdServiceRegistryMeta.purposes.includes("money"));
  assert.ok(window.__cdServiceRegistryMeta.methods.includes("ziwei"));
});

// (제거) #cdServiceIndex 의 주제·가격 칩 테스트 2건 — 2026-08-19 #cdFinder 하나로 통합하며
// 중복 검색 UI(#cdServiceIndex 검색·칩)를 걷어냈다. 축 필터의 회귀 커버리지는 아래
// "운명의 문 디스커버는 고민 × 방식 × 가격을 한 상태로 겹친다" 등 #fortuneGateway 테스트가 담당한다.

test("운명의 문 디스커버는 고민 × 방식 × 가격을 한 상태로 겹친다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  // 필터 3행은 처음부터 보인다. 예전에는 고민 칩을 눌러야 드러나서 "방식만으로 찾기"가 불가능했다.
  assert.equal(doc.getElementById("fortuneGatewayFilters").hidden, false, "방식·가격 필터가 처음부터 보이지 않는다");

  doc.querySelector('#fortuneGatewayDiscover [data-purpose="life"]').click();
  const purposeOnly = names(panel);
  assert.ok(purposeOnly.length > 0, "고민 칩만으로 결과가 없다");

  doc.querySelector('#fortuneGatewayDiscover [data-method="vedic"]').click();
  const withMethod = names(panel);
  assert.ok(withMethod.length < purposeOnly.length, "방식 필터가 결과를 좁히지 못했다");
  assert.ok(withMethod.includes("베다점"), `베다 방식에 베다점이 없다: ${withMethod.join(", ")}`);
  assert.ok(!withMethod.includes("숙요점"), "베다로 좁혔는데 숙요점이 남아 있다");
});

test("고민을 고르지 않아도 방식만으로 찾을 수 있다", async () => {
  // 필터가 고민 칩 뒤에 숨어 있던 동안은 이 경로 자체가 막혀 있었다.
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  doc.querySelector('#fortuneGatewayDiscover [data-method="sukuyo"]').click();

  const hits = names(panel);
  assert.ok(hits.length > 0, "방식만 골랐을 때 결과가 없다");
  assert.ok(hits.includes("숙요점"), `숙요 방식 결과가 비었다: ${hits.join(", ")}`);
  assert.ok(!hits.includes("타로"), "숙요로 좁혔는데 타로가 남아 있다");
});

test("가격만으로도 찾을 수 있다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  doc.querySelector('#fortuneGatewayDiscover [data-price="free"]').click();

  const hits = names(panel);
  assert.ok(hits.length > 0, "무료만 골랐을 때 결과가 없다");
  assert.ok(!hits.includes("운명의 업"), "무료로 좁혔는데 30,000원 상담이 남아 있다");
});

// 2026-10-12 프리미엄 개편: 단발 오라클은 3,000원, 타로 리딩은 5,000원으로 분리한다.
// 2026-11-12 무료 전환: 이집트 신탁·재회운 타로는 무료 칩으로 옮겼다. 유료 가격대 구분은 남은 유료 항목으로 본다.
test("3천원 가디언과 5천원 타로를 가격대로 구분하고, 무료 전환 항목은 무료 칩에 둔다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  doc.querySelector('#fortuneGatewayDiscover [data-price="mid"]').click();

  const hits = names(panel);
  assert.ok(hits.length > 0, "3천원대만 골랐을 때 결과가 없다");
  assert.ok(hits.includes("사주 가디언 소환진"), `3천원대 결과에 사주 가디언 소환진이 없다: ${hits.join(", ")}`);
  assert.ok(!hits.includes("말과 행동 사이 타로"), "5,000원 마인드스캔 타로가 3천원대에 섞였다");
  assert.ok(!hits.includes("이집트 신탁"), "무료 전환된 이집트 신탁이 3천원대에 남았다");
  doc.querySelector('#fortuneGatewayDiscover [data-price="mid"]').click();
  doc.querySelector('#fortuneGatewayDiscover [data-price="high"]').click();
  const highHits = names(panel);
  assert.ok(highHits.includes("말과 행동 사이 타로"), "5천원대에 마인드스캔 타로가 없다");
  assert.ok(!highHits.includes("사주 가디언 소환진"), "3,000원 가디언이 5천원대에 섞였다");
  assert.ok(!highHits.includes("재회운 타로"), "무료 전환된 재회운 타로가 5천원대에 남았다");
  doc.querySelector('#fortuneGatewayDiscover [data-price="high"]').click();
  doc.querySelector('#fortuneGatewayDiscover [data-price="free"]').click();
  const freeHits = names(panel);
  assert.ok(freeHits.includes("이집트 신탁") && freeHits.includes("재회운 타로"), `무료 칩에 무료 전환 항목이 없다: ${freeHits.join(", ")}`);
});

test("방식은 이름 정규식이 아니라 선언된 값으로 판정한다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  doc.querySelector('#fortuneGatewayDiscover [data-purpose="money"]').click();
  doc.querySelector('#fortuneGatewayDiscover [data-method="ziwei"]').click();

  const hits = names(panel);
  assert.deepEqual(hits, ["흑월의 경고", "팩폭 전략소", "자미두수", "네오에게 물어봐"], `자미두수 방식 결과가 예상과 다르다: ${hits.join(", ")}`);
});

test("검색은 레지스트리에 없는 컬렉션 타일도 찾아 준다", async () => {
  const { doc, window } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");
  const input = doc.getElementById("fortuneGatewaySearch");

  input.value = "따뜻한 태양 회복";
  input.dispatchEvent(new window.Event("input"));
  return new Promise((done) => {
    setTimeout(() => {
      const hits = names(panel);
      assert.ok(
        hits.includes("따뜻한 태양 회복 타로"),
        `DOM 스크래핑 결과가 검색에서 빠졌다 — 커버리지 회귀: ${hits.join(", ")}`,
      );
      done();
    }, 200);
  });
});

test("필터가 켜지면 태그 없는 스크래핑 항목은 후보에서 빠진다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  doc.querySelector('#fortuneGatewayDiscover [data-purpose="love"]').click();
  const hits = names(panel);

  assert.ok(hits.includes("마스터 인연의 서"), "연애 결과에 대표 상담이 없다");
  assert.ok(
    !hits.includes("따뜻한 태양 회복 타로"),
    "태그가 없는 스크래핑 항목이 축 필터 결과에 섞였다 — 무엇으로 걸러졌는지 설명할 수 없다",
  );
});

// 회귀 배경(2026-09-03 실측): 가격대를 시작가 하나에서만 파생해서, 3,000원~5,000원인 애니멀
// 토템이 '5천원대' 칩에서 빠지고 5,000원~20,000원인 운명의 찻집이 '1만원대' 칩에서 빠졌다.
// 범위 항목은 걸치는 버킷 **전부**에 나와야 한다.
test("범위 가격 항목은 걸치는 가격대 칩에 모두 나온다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");
  const inChip = (bucket, name) => {
    const chip = doc.querySelector(`#fortuneGatewayDiscover .fortune-gateway__fchip[data-price="${bucket}"]`);
    assert.ok(chip, `가격 칩 [data-price="${bucket}"] 이 없다`);
    chip.click();
    const hit = names(panel).includes(name);
    chip.click();
    return hit;
  };

  // 룬은 2026-11-12부터 무료라 무료 칩에만 남는다.
  assert.ok(inChip("free", "스톤헨지 룬"));
  assert.ok(!inChip("low", "스톤헨지 룬"));
  assert.ok(!inChip("mid", "스톤헨지 룬"));
  assert.ok(!inChip("high", "스톤헨지 룬"));
  // 범위 가격 상품은 걸치는 가격대에만 나타난다 — 30,000원~50,000원은 시작가부터 프리미엄이다.
  assert.ok(inChip("vvip", "마스터 인연의 서"), "30,000원~50,000원 항목이 프리미엄에서 빠졌다");
  assert.ok(!inChip("premium", "마스터 인연의 서"), "범위 밖의 1만원대에 섞였다");
  assert.ok(!inChip("mid", "마스터 인연의 서"), "범위 밖의 3천원대에 섞였다");
  // 찻집은 3카드 타로부터 공동 사주 상담까지 실제 5,000~15,000원 범위를 분류한다.
  assert.ok(inChip("high", "운명의 찻집"));
  assert.ok(inChip("premium", "운명의 찻집"));
  assert.ok(!inChip("vvip", "운명의 찻집"));
  assert.ok(!inChip("mid", "애니멀 토템"));
  assert.ok(inChip("high", "애니멀 토템"));
});

// 회귀 배경(2026-09-03 실측): 결과 카드의 가격·CTA 노드가 className 없이 생성돼
// styles/fortune-gateway.css 의 .fortune-gateway__rec-price / __rec-go 가 한 번도 먹지 않았다.
// 같은 이유로 CURATED 정규화가 item.id 를 빠뜨려 descKey 가 늘 'home.svcDesc.undefined' 였다.
test("결과 카드는 가격·CTA 클래스와 항목 id 기반 번역 키를 싣는다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  doc.querySelector('#fortuneGatewayDiscover [data-purpose="compatibility"]').click();
  const card = Array.from(panel.querySelectorAll(".fortune-gateway__rec")).find((c) =>
    c.textContent.includes("마스터 인연의 서"),
  );
  assert.ok(card, "궁합 결과에 마스터 인연의 서가 없다");
  assert.ok(card.querySelector(".fortune-gateway__rec-price"), "가격 노드에 클래스가 없다 — CSS 가 먹지 않는다");
  assert.ok(card.querySelector(".fortune-gateway__rec-go"), "CTA 노드에 클래스가 없다 — CSS 가 먹지 않는다");
  assert.equal(
    card.querySelector(".fortune-gateway__rec-desc").getAttribute("data-key"),
    "home.svcDesc.master-love-codex",
    "설명 번역 키가 항목 id 로 만들어지지 않았다",
  );
});

// 질문 우선 카드(2026-10-02): 제목은 고객 질문, 상품명은 미리보기 시트 제목([data-pvw-title])으로 남긴다.
test("질문이 있는 카드는 질문 → 설명 → 상품명 순서로 그리고 상품명을 시트 제목으로 유지한다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  doc.querySelector('#fortuneGatewayDiscover [data-purpose="compatibility"]').click();
  const card = Array.from(panel.querySelectorAll(".fortune-gateway__rec")).find((c) =>
    c.textContent.includes("마스터 인연의 서"),
  );
  assert.ok(card, "궁합 결과에 마스터 인연의 서가 없다");
  const q = card.querySelector(".fortune-gateway__rec-q");
  assert.ok(q && card.classList.contains("fortune-gateway__rec--q"), "질문 줄이 없다");
  assert.equal(q.textContent, "사람은 바뀌는데, 연애의 고민은 왜 비슷할까?");
  assert.equal(q.getAttribute("data-key"), "home.svcQuestion.master-love-codex");
  const order = Array.from(card.children).map((n) => n.className.split(" ")[0]);
  const at = (c) => order.indexOf(c);
  assert.ok(at("fortune-gateway__rec-q") < at("fortune-gateway__rec-desc"), order.join(","));
  assert.ok(at("fortune-gateway__rec-desc") < at("fortune-gateway__rec-name"), order.join(","));
  assert.equal(card.querySelector("[data-pvw-title]").textContent, "마스터 인연의 서");
});

test("표시 가격은 레지스트리 값을 그대로 쓴다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  doc.querySelector('#fortuneGatewayDiscover [data-purpose="compatibility"]').click();
  const cards = Array.from(panel.querySelectorAll(".fortune-gateway__rec"));
  const codex = cards.find((c) => c.textContent.includes("마스터 인연의 서"));
  assert.ok(codex, "궁합 결과에 마스터 인연의 서가 없다");
  assert.match(codex.querySelector(".fortune-gateway__rec-foot i").textContent, /^30,000원~50,000원$/);
});

// 회귀 배경: 입력·칩 선택 전에는 `panel.hidden = true` 로 아무것도 렌더하지 않아, 홈에서 가장 강한
// 탐색 도구가 빈 채로 서 있었다(2026-09-01 진단). 기본 목록을 깔되 **바로 위 두 섹션과 겹치면 안 된다** —
// #cdSignatureConsult(roles:"recommended") · #cdQuickServices(roles:"quick") 가 탐색기 바로 위에 있다.

test("검색·칩 이전에도 기본 목록을 보여 준다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  assert.equal(panel.hidden, false, "기본 목록이 렌더되지 않아 탐색기가 빈 채로 서 있다");
  const hits = names(panel);
  assert.ok(hits.length >= 4 && hits.length <= 8, `기본 목록 개수가 범위를 벗어났다: ${hits.length}`);

  // 첫 렌더 동안만 떼었다가 되돌려 놓아야 한다 — 안 돌아오면 이후 검색 결과가 안내되지 않는다.
  assert.equal(panel.getAttribute("aria-live"), "polite", "첫 렌더 뒤 aria-live 가 복구되지 않았다");
});

test("기본 목록은 홈 상단 두 섹션의 카드와 겹치지 않는다", async () => {
  const { doc, window } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");

  const placed = new Set(
    window.__cdServiceRegistry.filter((i) => (i.roles || []).length).map((i) => i.name),
  );
  assert.ok(placed.size > 0, "roles 를 선언한 항목이 0개다 — 대조 자체가 무의미하다");

  const hits = names(panel);
  assert.ok(hits.length > 0, "기본 목록이 비어 있다 — 중복 대조가 공회전한다(fail-open)");

  const dup = hits.filter((n) => placed.has(n));
  assert.deepEqual(
    dup,
    [],
    `기본 목록이 #cdQuickServices·#cdSignatureConsult 카드와 중복된다: ${dup.join(", ")}`,
  );
});

// Function scenes take precedence over a shared master portrait.
test("결과 카드는 기능 전용 장면을 쓰고 누락된 기능만 같은 홈 타일 그림을 빌린다", async () => {
  const first = await boot();
  const shown = names(first.doc.getElementById("fortuneGatewayRecs"));
  assert.ok(shown.length > 0, "기본 목록이 비어 대조가 공회전한다(fail-open)");
  for (const card of first.doc.querySelectorAll("#fortuneGatewayRecs .fortune-gateway__rec-media")) {
    assert.match(card.querySelector("img").getAttribute("src"), /^\/images\/service-introductions\/[a-z-]+-320\.webp$/, "기능 전용 이미지가 아니다");
    assert.ok(!card.classList.contains("is-master"), "장면에 초상 전용 크롭을 적용하면 안 된다");
  }
  // 초상이 깨지면 달 이미지로 물러난다(R2 원본은 /fuctionassets/ 만 있다).
  const portrait = first.doc.querySelector("#fortuneGatewayRecs img");
  portrait.dispatchEvent(new first.doc.defaultView.Event("error"));
  assert.equal(portrait.getAttribute("src"), "/images/home/finder-moon.svg", "깨진 초상이 달 이미지로 물러나지 않았다");

  const target = first.window.__cdServiceRegistry.find((i) => i.id === "music");
  assert.ok(target, "음악 항목이 레지스트리에 없다(fail-open)");
  const attr = target.action
    ? `data-action="${target.action}"`
    : target.featureKey ? `data-feature-key="${target.featureKey}"` : `href="${target.href}"`;
  const { doc, window } = await boot([
    `<a class="tarot-tile" ${attr}><span class="tarot-tile__img-wrap" data-img-src="/fuctionassets/feature-test.webp"></span></a>`,
  ]);
  assert.ok((await search(window, doc, target.name)).includes(target.name), "음악 항목 검색 결과가 없다");
  const card = Array.from(doc.querySelectorAll("#fortuneGatewayRecs .fortune-gateway__rec"))
    .find((item) => item.querySelector(".fortune-gateway__rec-name").firstChild.textContent.trim() === target.name);
  assert.equal(card?.querySelector(".fortune-gateway__rec-media img")?.getAttribute("src"), "/fuctionassets/feature-test.webp", "같은 기능 타일의 이미지를 빌리지 않았다");

  // R2 에만 있는 자산: 로컬 경로 404 → R2 원본 → 그래도 실패하면 달.
  const img = doc.querySelector(`#fortuneGatewayRecs img[src="/fuctionassets/feature-test.webp"]`);
  img.dispatchEvent(new doc.defaultView.Event("error"));
  assert.equal(img.getAttribute("src"), "https://assets.code-destiny.com/feature-test.webp", "로컬 404 에서 R2 원본으로 물러나지 않았다");
  img.dispatchEvent(new doc.defaultView.Event("error"));
  assert.equal(img.getAttribute("src"), "/images/home/finder-moon.svg", "R2 도 실패했는데 달 이미지로 떨어지지 않았다");
});

test("체계 허브 6종은 서로 다른 기능 전용 장면을 쓴다", async () => {
  const { doc, window } = await boot();
  const hubs = window.__cdServiceRegistry.filter((i) => METHOD_HUB_IDS.includes(i.id));
  assert.equal(hubs.length, METHOD_HUB_IDS.length, "체계 허브가 레지스트리에 없다(fail-open)");
  for (const hub of hubs) {
    assert.ok((await search(window, doc, hub.name)).includes(hub.name), `${hub.name}: 검색 결과가 없다`);
    const card = Array.from(doc.querySelectorAll("#fortuneGatewayRecs .fortune-gateway__rec"))
      .find((item) => item.querySelector(".fortune-gateway__rec-name").firstChild.textContent.trim() === hub.name);
    assert.equal(card?.querySelector(".fortune-gateway__rec-media img")?.getAttribute("src"), `/images/service-introductions/${hub.id}-320.webp`, `${hub.name}: 기능 이미지가 아니다`);
    assert.ok(fs.existsSync(path.join(root, "public/images/service-introductions", `${hub.id}-320.webp`)), `${hub.id}: 이미지 파일이 없다`);
  }
  window.close();
});

test("상품명은 띄어쓰기와 관계없이 검색되며 고민·가격 필터를 함께 유지한다", async () => {
  const { doc, window } = await boot();
  for (const [name, purpose, bucket] of [["인생의 책", "life", "vvip"], ["연애 비책", "love", "vvip"]]) {
    doc.querySelector(`[data-purpose="${purpose}"]`).click();
    doc.querySelector(`[data-price="${bucket}"]`).click();
    for (const query of [name, name.replace(/\s/g, ""), name.split("").join(" ")]) {
      assert.deepEqual(await search(window, doc, query), [name]);
    }
    doc.querySelector('[data-cd-finder-reset]').click();
  }
  window.close();
});

test("찻집은 시작 가격으로 표시하고 실제 가격 범위의 필터에도 남는다", async () => {
  const { doc, window } = await boot();
  for (const bucket of ["high", "premium"]) {
    doc.querySelector(`[data-price="${bucket}"]`).click();
    assert.deepEqual(await search(window, doc, "운명의 찻집"), ["운명의 찻집"]);
    const card = doc.querySelector("#fortuneGatewayRecs .fortune-gateway__rec");
    assert.equal(card.querySelector(".fortune-gateway__rec-price").textContent, "5,000원부터");
    assert.equal(card.getAttribute("data-price-from"), "true");
    doc.querySelector("[data-cd-finder-reset]").click();
  }
  window.close();
});

test("모바일의 분리된 결과 페이지를 마운트하지 않고 기능 이미지를 쓴다", async () => {
  const { doc, window } = await boot();
  const result = doc.createElement("article");
  result.innerHTML = sliceById(shell, "resultPage");
  window.__cdMobileHomeLazyMount = { peek: (id) => id === "resultPage" ? result : null };
  for (const [name, key] of [["인생의 책", "life-book-ai"], ["연애 비책", "love-secret-ai"]]) {
    assert.deepEqual(await search(window, doc, name), [name]);
    assert.equal(doc.querySelector('#fortuneGatewayRecs img').getAttribute('src'), `/images/service-introductions/${key}-320.webp`);
    assert.equal(result.isConnected, false);
  }
  window.close();
});

test("연애 비책·인생의 책·신년운세는 각 상품의 전용 상담 장면을 쓴다", async () => {
  const expected = new Map([
    ["연애 비책", "/images/service-introductions/love-secret-ai-320.webp"],
    ["인생의 책", "/images/service-introductions/life-book-ai-320.webp"],
    ["신년운세", "/images/service-introductions/new-year-ai-320.webp"],
  ]);

  for (const [name, image] of expected) {
    const { doc, window } = await boot();
    const hits = await search(window, doc, name);
    assert.ok(hits.includes(name), `${name}: 검색 결과가 없다`);
    const card = Array.from(doc.querySelectorAll("#fortuneGatewayRecs .fortune-gateway__rec"))
      .find((item) => item.querySelector(".fortune-gateway__rec-name").firstChild.textContent.trim() === name);
    assert.equal(card?.querySelector(".fortune-gateway__rec-media img")?.getAttribute("src"), image, `${name}: 전용 이미지가 아니다`);
  }
});

test("필터를 켰다가 모두 끄면 기본 목록으로 되돌아온다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");
  const base = names(panel);
  assert.ok(base.length > 0, "기본 목록이 비어 있다 — 복귀 대조가 공회전한다(fail-open)");

  const chip = doc.querySelector('#fortuneGatewayDiscover [data-purpose="love"]');
  chip.click();
  assert.notDeepEqual(names(panel), base, "칩을 눌렀는데 목록이 기본 그대로다");

  chip.click(); // 같은 칩을 다시 누르면 해제된다
  assert.deepEqual(names(panel), base, "필터를 모두 껐는데 기본 목록으로 돌아오지 않았다");
});

// 회귀 배경: 추천 카드는 원본 타일과 같은 기능으로 가는 두 번째 입구인데 진입 전 상세 시트의
// 델리게이션 선택자에 걸리는 표식이 하나도 없어 시트가 안 열렸다(2026-09-01 실측: 표면 0/2).
// 🔴 여기서 지키는 것은 "무엇이 붙는가" 보다 **무엇이 안 붙는가** 다 — data-coin-cost 계열이
//    붙는 순간 이 카드에서 _cdRunPerUseCoinGate 가 결제 게이트를 무장한다.
test("추천 카드는 결제 게이트를 무장하지 않고 결제 여부 표식만 싣는다", async () => {
  const { doc } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");
  const input = doc.getElementById("fortuneGatewaySearch");

  doc.querySelector('#fortuneGatewayDiscover [data-purpose="compatibility"]').click();
  const cards = Array.from(panel.querySelectorAll(".fortune-gateway__rec"));
  const paid = cards.find((c) => c.textContent.includes("마스터 인연의 서"));
  assert.ok(paid, "궁합 결과에 20,000원 상담이 없다 — 유료 표식 대조가 공회전한다(fail-open)");

  assert.equal(paid.getAttribute("data-pvw-paid"), "1", "유료 카드에 유료 표식이 없다");
  assert.ok(paid.getAttribute("data-feature-key"), "유료 카드에 featureKey 가 실리지 않았다");
  assert.equal(paid.getAttribute("data-pvw-free"), null, "유료 카드에 무료 면제 표식이 붙었다");
  for (const banned of ["data-coin-cost", "data-tile-lock-cost", "data-tile-lock-key"]) {
    assert.equal(paid.getAttribute(banned), null, `추천 카드에 ${banned} 가 붙어 결제 게이트가 무장된다`);
  }
  assert.equal(
    paid.querySelector("[data-pvw-title]").textContent,
    "마스터 인연의 서",
    "시트 제목으로 읽힐 노드가 없거나 배지 문구가 섞였다",
  );

  const freeCompatibility = cards.filter((c) => c.getAttribute("data-pvw-free"));
  // 나크샤트라 계산형 궁합과 2026-11-12 무료 전환된 MBTI 동물 궁합만 무료 추천이다.
  assert.deepEqual(
    freeCompatibility.map((c) => (c.textContent.includes("동서 통합 궁합") ? "동서 통합 궁합" : c.textContent.includes("MBTI 동물 궁합") ? "MBTI 동물 궁합" : c.textContent)).sort(),
    ["MBTI 동물 궁합", "동서 통합 궁합"],
    "무료 궁합 추천은 승인된 두 항목뿐이다",
  );
  for (const card of freeCompatibility) {
    assert.equal(card.getAttribute("data-pvw-paid"), null);
    for (const banned of ["data-coin-cost", "data-tile-lock-cost", "data-tile-lock-key"]) {
      assert.equal(card.getAttribute(banned), null);
    }
  }

  // 경계 항목 둘. 여기가 갈리면 /points 프로그래매틱 이동(결제 금지 패턴 ⑦)이 열린다.
  // 🔴 가격 칩으로 고른다 — 검색 입력은 120ms 디바운스라 이 동기 단언이 이전 목록을 읽는다.
  doc.querySelector('#fortuneGatewayDiscover [data-purpose="compatibility"]').click(); // 해제
  const byPrice = (bucket, name) => {
    const chip = doc.querySelector(`#fortuneGatewayDiscover .fortune-gateway__fchip[data-price="${bucket}"]`);
    chip.click();
    const hit = Array.from(panel.querySelectorAll(".fortune-gateway__rec")).find((c) =>
      c.textContent.includes(name),
    );
    chip.click(); // 다시 눌러 해제
    return hit;
  };

  const points = byPrice("vvip", "꿀단지 이용권");
  assert.ok(points, "이용권 상점 카드를 못 찾았다 — 경계 대조가 공회전한다(fail-open)");
  assert.equal(points.getAttribute("data-pvw-paid"), null, "이용권 상점이 유료로 분류됐다 — /points 앵커가 가로채인다");
  assert.equal(points.getAttribute("data-feature-key"), null, "이용권 상점에 featureKey 가 실렸다");

  assert.equal(byPrice("free", "휴먼 디자인"), undefined);
  input.value = "휴먼 디자인";
  input.dispatchEvent(new doc.defaultView.Event("input"));
  await new Promise(resolve => setTimeout(resolve, 200));
  const hd = panel.querySelector('[data-cd-service-id="human-design"]');
  assert.equal(hd?.querySelector(".fortune-gateway__rec-price").textContent, "무료 시작 · 심화는 별도");
  assert.ok(hd, "휴먼 디자인 카드를 못 찾았다 — 경계 대조가 공회전한다(fail-open)");
  assert.equal(hd.getAttribute("data-pvw-paid"), null, "'무료 시작'인 휴먼 디자인이 유료로 분류됐다");
  assert.equal(hd.getAttribute("data-pvw-free"), "1", "'무료 시작'인 휴먼 디자인에 무료 표식이 없다");
});

// 회귀 배경(2026-09-03 실측): 중복 제거 키가 `name|href|action` 이라 표시 이름에 이모지·수식어가
// 붙은 스크랩 타일이 큐레이션 항목과 다른 항목으로 잡혔다. 홈 검색 "해몽" 이 같은 기능을 3건으로
// 보여 준 원인이다. 이제 "무엇을 여는가"(action → featureKey → 정규화 href) 로 판정한다.
const DEDUPE_TILES = [
  // ① 큐레이션 dream 과 같은 액션 — 이름이 달라도 걸러져야 한다.
  '<a class="tarot-tile" href="/dream/" data-action="openDreamModal">',
  '<span class="tarot-tile__title">🕯️ 해몽 중복본</span>',
  "</a>",
  // ② 액션 없이 큐레이션 tarot 과 같은 목적지 — 슬래시 유무가 달라도 걸러져야 한다.
  '<a class="tarot-tile" href="/tarot">',
  '<span class="tarot-tile__title">🔮 타로 중복본</span>',
  "</a>",
  // ③ 목적지는 겹치지만 여는 화면이 다르다 — 반드시 살아남아야 한다.
  '<a class="tarot-tile" href="/ziwei/" data-action="navigateToZiweiChart">',
  '<span class="tarot-tile__title">자미두수 심화본</span>',
  "</a>",
];

/** 검색 입력은 120ms 디바운스라 결과를 동기적으로 읽을 수 없다. */
function search(window, doc, query) {
  const input = doc.getElementById("fortuneGatewaySearch");
  input.value = query;
  input.dispatchEvent(new window.Event("input"));
  return new Promise((done) => setTimeout(() => done(names(doc.getElementById("fortuneGatewayRecs"))), 200));
}

test("같은 기능을 여는 스크랩 타일은 이름이 달라도 중복으로 걸러진다", async () => {
  const { doc, window } = await boot(DEDUPE_TILES);

  const byAction = await search(window, doc, "해몽 중복본");
  assert.deepEqual(byAction, [], `액션이 같은 스크랩 타일이 중복 노출됐다: ${byAction.join(", ")}`);

  const byHref = await search(window, doc, "타로 중복본");
  assert.deepEqual(byHref, [], `목적지가 같은 스크랩 타일이 중복 노출됐다: ${byHref.join(", ")}`);
});

test("목적지를 공유하되 다른 화면을 여는 타일은 남는다", async () => {
  const { doc, window } = await boot(DEDUPE_TILES);

  const hits = await search(window, doc, "자미두수 심화본");
  assert.ok(
    hits.includes("자미두수 심화본"),
    `href 만 겹치고 액션이 다른 타일까지 지워졌다 — 중복 제거가 과하다: ${hits.join(", ")}`,
  );
});

for (const lazy of [false, true]) {
  test(`같은 기능의 링크와 액션 별칭은 한 장만 남는다 (${lazy ? "접힌 컬렉션" : "DOM"})`, async () => {
    const tiles = [
      '<a class="moon-preview-card" href="/yeon-star-hug/"><strong>연이의 마음 별자리</strong></a>',
      '<a class="tarot-tile" href="/yeon-star-hug/" data-action="openYeonStarHug"><span class="tarot-tile__title">🌸 연이의 마음 별자리</span></a>',
      '<a class="tarot-tile" href="/psychotest/" data-action="openPsychotestHub"><span class="tarot-tile__title">🧠 심리테스트 허브</span></a>',
      '<a class="tarot-tile" href="/ziwei/chart/"><span class="tarot-tile__title">별칭 명반 안내</span></a>',
    ];
    const { doc, window } = await boot(lazy ? ['<div class="feat-collection" id="aliasCollection"></div>'] : tiles);
    if (lazy) {
      const collection = doc.getElementById("aliasCollection");
      collection.__cdLazyCards = tiles.map(html => {
        const template = doc.createElement("template");
        template.innerHTML = html;
        return template.content.firstElementChild;
      });
    }
    assert.deepEqual(await search(window, doc, "마음 별자리"), ["🌸 연이의 마음 별자리"]);
    assert.deepEqual(await search(window, doc, "심리테스트"), ["심리테스트"]);
    assert.deepEqual(await search(window, doc, "별칭 명반 안내"), []);
    window.close();
  });
}

// 회귀 배경(2026-09-12 실측): 모바일은 닫힌 컬렉션 카드를 DOM 에서 떼어
// collection.__cdLazyCards 에만 둔다(index.html prepareCollectionLazyMounts). scrapeTiles 가
// 연결된 DOM 만 훑어서 이 카드들이 검색에서 통째로 빠졌다("사주" 390:7건/1280:10건).
test("닫힌 컬렉션 카드(__cdLazyCards)도 검색에 잡힌다", async () => {
  const { doc, window } = await boot();

  const collection = doc.createElement("div");
  collection.className = "tarot-collection";
  doc.getElementById("inputPage").appendChild(collection);

  const card = doc.createElement("a");
  card.className = "tarot-tile";
  card.setAttribute("href", "/tarot/lazy/");
  card.setAttribute("data-action", "openLazyCollectionCardModal");
  card.innerHTML = '<span class="tarot-tile__title">닫힌 컬렉션 카드</span>';
  // 실제 모바일 흐름처럼 그리드에서 떼어져 있다 — 어디에도 붙어 있지 않다(isConnected === false).
  collection.__cdLazyCards = [card];

  const hits = await search(window, doc, "닫힌 컬렉션 카드");
  assert.ok(
    hits.includes("닫힌 컬렉션 카드"),
    `__cdLazyCards 에만 있는 카드가 검색에서 빠졌다: ${hits.join(", ")}`,
  );
});

test("홈 안의 검색은 입력·칩을 고르기 전에는 결과를 그리지 않고, 필터 패널 칩 수를 센다", async () => {
  const { window, doc } = await boot([], { home: true });
  const panel = doc.getElementById("fortuneGatewayRecs");
  const summary = doc.getElementById("fortuneGatewayResultSummary");
  const count = doc.querySelector("[data-cd-filter-count]");
  assert.equal(panel.hidden, true, "입력 전에 결과 패널이 열렸다");
  assert.equal(panel.querySelectorAll(".fortune-gateway__rec").length, 0, "입력 전에 기본 목록을 깔았다");
  assert.equal(summary.textContent, "", "입력 전에 결과 요약을 띄웠다");
  assert.equal(count.hidden, true);

  const input = doc.getElementById("fortuneGatewaySearch");
  input.value = "회복 타로";
  input.dispatchEvent(new window.Event("input"));
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(panel.hidden, false);
  assert.ok(names(panel).includes("따뜻한 태양 회복 타로"), "컬렉션 타일이 검색되지 않는다");

  doc.querySelector("[data-cd-search-clear]").click();
  assert.equal(panel.hidden, true, "검색어를 지워도 결과가 남았다");

  // 가족·인생 등 나머지 고민과 방식·가격 칩은 필터 패널 안이다. 눌린 수를 토글에 보인다.
  const panelChip = doc.querySelector('#fortuneGatewayFilterPanel [data-purpose="family"]');
  assert.ok(panelChip, "가족 칩이 필터 패널 안에 없다");
  panelChip.click();
  doc.querySelector('#fortuneGatewayFilterPanel [data-price="free"]').click();
  assert.equal(count.hidden, false);
  assert.equal(count.textContent, "2");
  doc.querySelector("[data-cd-finder-reset]").click();
  assert.equal(panel.hidden, true, "선택 초기화 뒤에도 결과가 남았다");
  assert.equal(count.hidden, true);
});

// 모든 운세 화면(2026-10-03) — dialog#cdAllFortunes 안의 블록을 같은 엔진으로 띄운다.
// 2026-12-11 카탈로그(설계 C): 카테고리 판정은 홈 구간의 JSON 섬(#cdHomeCategoryMap)으로 한다 — 같은 셸에서 함께 잘라 온다.
async function bootAllFortunes(saved) {
  const { window, doc } = await boot([sliceById(shell, "cdAllFortunes"), sliceById(shell, "cdHomeCategoryMap")]);
  if (saved) window.sessionStorage.setItem("cd.allFortunes.v1", JSON.stringify(saved));
  assert.ok(window.CodeDestinyAllFortunes.attach(doc.querySelector("#cdAllFortunes .cd-sheet__body")));
  const panel = doc.getElementById("cdAllFortunesResults");
  const input = doc.getElementById("cdAllFortunesSearch");
  const search = async (text) => {
    input.value = text;
    input.dispatchEvent(new window.Event("input"));
    await new Promise((resolve) => setTimeout(resolve, 200));
    return names(panel);
  };
  return { window, doc, panel, input, search };
}

test("모든 운세 검색은 동의어로도 찾는다(이직 → 직장·진로)", async () => {
  const { search } = await bootAllFortunes();
  const direct = await search("직장");
  assert.ok(direct.length > 0, "직장 검색 결과가 없다");
  const viaSynonym = await search("이직");
  for (const name of direct) assert.ok(viaSynonym.includes(name), `이직 검색에 ${name} 이 빠졌다`);
  assert.ok((await search("나크샤트라")).includes("베다점"), "나크샤트라로 베다점을 못 찾는다");
});

test('모든 운세 방식 전환은 이전 방식을 해제하고 고민과 함께 정확히 좁힌다', async () => {
  const { doc, panel, window } = await bootAllFortunes();
  const root = doc.getElementById('cdAllFortunesRoot');
  root.querySelector('[data-method="saju"]').click();
  root.querySelector('[data-method="tarot"]').click();
  assert.equal(root.querySelector('[data-method="saju"]').getAttribute('aria-pressed'), 'false');
  assert.equal(root.querySelectorAll('[data-method][aria-pressed="true"]').length, 1);
  let expected = Array.from(window.__cdServiceRegistry).filter(item => item.methods.includes('tarot')).map(item => item.name);
  assert.deepEqual(names(panel).sort(), expected.sort());
  root.querySelector('[data-category="love"]').click();
  const byService = JSON.parse(doc.getElementById('cdHomeCategoryMap').textContent).byService;
  expected = Array.from(window.__cdServiceRegistry).filter(item => item.methods.includes('tarot') && byService[item.id] === 'love').map(item => item.name);
  assert.deepEqual(names(panel).sort(), expected.sort());
});

test('공간에서 방식으로 바꾸면 숨은 공간 조건이 남지 않는다', async () => {
  const { doc, panel } = await bootAllFortunes();
  doc.querySelector('[data-region="tea"]').click();
  doc.querySelector('#cdAllFortunesRoot [data-method="vedic"]').click();
  assert.equal(doc.getElementById('cdAllFortunesRoot').getAttribute('data-cd-region'), 'all');
  assert.ok(names(panel).includes('베다점'));
});

test('띄어 쓴 검색어는 단어 순서와 관계없이 함께 찾는다', async () => {
  const { search } = await bootAllFortunes();
  const a = await search('타로 연애');
  assert.ok(a.length > 0);
  assert.deepEqual((await search('연애 타로')).sort(), a.sort());
  assert.equal((await search('타로 없는단어zz')).length, 0);
});

test('한글 조합 중에는 결과를 교체하지 않고 조합이 끝나면 찾는다', async () => {
  const { input, panel, window } = await bootAllFortunes();
  const before = names(panel);
  input.dispatchEvent(new window.Event('compositionstart'));input.value = '나크샤트라';input.dispatchEvent(new window.Event('input'));
  await new Promise(resolve => setTimeout(resolve, 160));assert.deepEqual(names(panel), before);
  input.dispatchEvent(new window.Event('compositionend'));await new Promise(resolve => setTimeout(resolve, 160));
  assert.ok(names(panel).includes('베다점'));assert.ok(names(panel).length < before.length);
});

test("모든 운세의 '기타' 방식은 레지스트리 밖 컬렉션 타일만 보인다", async () => {
  const { doc, panel } = await bootAllFortunes();
  doc.querySelector('#cdAllFortunesRoot [data-method="etc"]').click();
  const hits = names(panel);
  assert.ok(hits.includes("따뜻한 태양 회복 타로"), `기타에 컬렉션 타일이 없다: ${hits.join(", ")}`);
  assert.ok(!hits.includes("마스터 인연의 서"), "기타에 레지스트리 항목이 섞였다");
});

test("모든 운세는 결과가 없으면 빈 상태와 초기화를 보이고, 초기화하면 전체 목록으로 돌아온다", async () => {
  const { window, doc, panel, input, search } = await bootAllFortunes();
  const all = names(panel).length;
  assert.equal(all, window.__cdServiceRegistry.length + 1, "전체 목록에서 DOM 수집 항목이 빠졌다");
  assert.equal((await search("없는운세쿼리zz")).length, 0);
  const reset = panel.querySelector(".cd-af__empty .cd-af__empty-reset");
  assert.ok(reset, "빈 상태 초기화 버튼이 없다");
  reset.click();
  assert.equal(input.value, "");
  assert.equal(names(panel).length, all);
  assert.ok(doc.getElementById("cdAllFortunesSummary"), "결과 요약 자리가 없다");
});

test("작은 키보드 화면은 대안을 누를 때 필터가 먼저 펼쳐지지 않는다", async () => {
  const { window, input, panel, search } = await bootAllFortunes();
  await search("없는운세쿼리zz");
  const choice = panel.querySelector(".cd-af__empty-suggestions button");
  const press = () => choice.dispatchEvent(new window.MouseEvent("mousedown", { bubbles: true, cancelable: true }));
  input.focus();
  window.matchMedia = () => ({ matches: true });
  assert.equal(press(), false);
  window.matchMedia = () => ({ matches: false });
  assert.equal(press(), true);
});

test("추천순 검색은 설명에서만 일치하는 상품보다 제목이 맞는 상품을 먼저 보여 준다", async () => {
  const { search } = await bootAllFortunes();
  const hits = await search("재회");
  assert.ok(hits.length > 1);
  assert.equal(hits[0], "재회운 타로");
});

test("검색 대안은 현재 조건에서 찾을 수 있는 이름만 제안하고 검색어만 지울 수 있다", async () => {
  const { doc, panel, input, search } = await bootAllFortunes({ category: "love", sort: "priceAsc" });
  const before = names(panel);
  assert.ok(before.length);
  await search("재회zzz");
  const choices = Array.from(panel.querySelectorAll(".cd-af__empty-suggestions button"));
  assert.ok(choices.length && choices.length <= 3);
  assert.ok(choices.every((choice) => before.includes(choice.textContent)));
  choices[0].click();
  assert.ok(names(panel).includes(choices[0].textContent));
  assert.equal(doc.activeElement, panel.querySelector(".gk-af-card"));
  await search("없는운세쿼리zz");
  panel.querySelector(".cd-af__empty-clear").click();
  assert.equal(input.value, "");
  assert.equal(doc.activeElement, input);
  assert.deepEqual(names(panel), before);
  assert.equal(doc.querySelector("#cdAllFortunesRoot [data-cd-sort]").value, "priceAsc");
});

test("모든 운세는 sessionStorage 에 남긴 검색어·칩을 다시 열 때 복원한다", async () => {
  const { window, doc, panel, input } = await bootAllFortunes({ query: "타로", purposes: ["love"], methods: [] });
  assert.equal(input.value, "타로");
  // 예전 세션 값(purposes: love)은 legacyPurposes 로 '연애·궁합' 카테고리 칩에 이어진다.
  assert.equal(doc.querySelector('#cdAllFortunesRoot [data-category="love"]').getAttribute("aria-pressed"), "true");
  const hits = names(panel);
  assert.ok(hits.length > 0 && hits.length < window.__cdServiceRegistry.length, `복원한 조건으로 좁히지 못했다: ${hits.length}`);
  doc.querySelector('#cdAllFortunesRoot [data-category="all"]').click();
  const saved = JSON.parse(window.sessionStorage.getItem("cd.allFortunes.v1"));
  assert.equal(saved.category, "all", "카테고리를 '전체'로 돌린 상태가 저장되지 않았다");
  assert.equal(saved.query, "타로");
});

test("진입 관문이 넘긴 검색어(/ggulggul/?q=)는 이전 칩 세션을 풀고 같은 검색어로 거른다", async () => {
  const { window, doc, panel, input } = await bootAllFortunes({ category: "love" });
  assert.equal(window.CodeDestinyAllFortunes.query("  재회 "), true);
  assert.equal(input.value, "재회");
  assert.equal(doc.querySelector('#cdAllFortunesRoot [data-category="all"]').getAttribute("aria-pressed"), "true");
  const hits = names(panel);
  assert.ok(hits.length > 0 && hits.length < window.__cdServiceRegistry.length, `검색어로 좁히지 못했다: ${hits.length}`);
  assert.equal(window.CodeDestinyAllFortunes.query("   "), false);
});

test('세계관 지역은 검색 아래에 있고 상품명·설명·담당자·가격 순서로 읽는다', async () => {
  const { doc, panel } = await bootAllFortunes();
  const root = doc.getElementById('cdAllFortunesRoot');
  assert.ok(root.firstElementChild.matches('[role="search"]'));
  assert.equal(root.querySelectorAll('[data-region]').length, 8);
  assert.ok(names(panel).includes('따뜻한 태양 회복 타로'));
  const card = panel.querySelector('a[href="/love-secret-ai/"]');
  const order = [...card.querySelector('.gk-card__body').children].map(node => node.className.split(' ')[0]);
  assert.ok(order.indexOf('gk-card__title') < order.indexOf('gk-card__desc'));
  assert.ok(order.indexOf('gk-card__desc') < order.indexOf('gk-af-card__masters'));
  assert.ok(order.indexOf('gk-af-card__masters') < order.indexOf('gk-card__meta'));
  assert.equal(card.querySelector('.cd-af__masters').textContent, '연이 · 서한비');
});

test('지역과 방식·고민을 교차 적용하고 검색하면 전체 지역으로 돌아간다', async () => {
  const { doc, panel, search, window } = await bootAllFortunes();
  const root = doc.getElementById('cdAllFortunesRoot');
  root.querySelector('[data-region="tea"]').click();
  assert.ok(names(panel).includes('운명의 찻집'));
  assert.ok(!names(panel).includes('인생의 책'));
  assert.equal(root.querySelector('[data-cd-region-intro]').hidden, false);
  root.querySelector('[data-method="tarot"]').click();
  root.querySelector('[data-category="love"]').click();
  assert.ok(names(panel).length > 0);
  await search('재회');
  assert.equal(root.dataset.cdRegion, 'all');
  assert.equal(root.querySelector('[data-cd-explore]').hidden, true);
  assert.equal(root.querySelector('[data-method="tarot"]').getAttribute('aria-pressed'), 'true');
  assert.equal(root.querySelector('[data-category="love"]').getAttribute('aria-pressed'), 'true');
  assert.equal(JSON.parse(window.sessionStorage.getItem('cd.allFortunes.v1')).region, 'all');
  root.querySelector('[data-cd-search-clear]').click();
  assert.equal(root.querySelector('[data-cd-explore]').hidden, false);
  assert.equal(root.querySelector('[data-region="all"]').getAttribute('aria-pressed'), 'true');
  root.querySelector('[data-cd-finder-reset]').click();
  assert.equal(root.querySelector('[data-method="tarot"]').getAttribute('aria-pressed'), 'false');
  assert.ok(names(panel).includes('따뜻한 태양 회복 타로'));
});

test('공동 상담은 여러 지역에서 찾되 휴먼디자인에 마스터를 임의 배정하지 않는다', async () => {
  const { doc, panel, window } = await bootAllFortunes();
  for (const region of ['strategy','tea','moon','sky','stars']) {
    doc.querySelector(`[data-region="${region}"]`).click();
    const fusion = [...panel.querySelectorAll('.gk-af-card')].find(card => card.textContent.includes('초융합 심층 리딩'));
    assert.ok(fusion, region);
    assert.equal(fusion.querySelector('.cd-af__masters').textContent, '네오 · 연이 · 서한비 · 윤달 · 무성');
  }
  assert.ok(window.CodeDestinyAllFortunes.filter({region:'book'}).some(item => item.id==='master-love-codex'));
  assert.ok(window.CodeDestinyAllFortunes.filter({region:'sky'}).some(item => item.id==='life-book-ai'));
  doc.querySelector('[data-region="archive"]').click();
  const hd = [...panel.querySelectorAll('.gk-af-card')].find(card => card.textContent.includes('휴먼 디자인'));
  assert.ok(hd);
  assert.equal(hd.querySelector('.cd-af__masters'), null);
  assert.ok(!hd.querySelector('img').src.includes('/master-profiles/'));
});

test('늦게 분리된 컬렉션 카드도 소속 지역과 전체 검색에 남고 중복되지 않는다', async () => {
  const { doc, panel, search, window } = await bootAllFortunes();
  const collection = doc.createElement('div');
  collection.id = 'tarotCollection'; collection.className = 'tarot-collection';
  const card = doc.createElement('a'); card.className = 'tarot-tile'; card.href = '/tarot/late-detached/';
  card.innerHTML = '<span class="tarot-tile__title">늦은 달의 카드</span><span class="tarot-tile__desc">기다림</span>';
  collection.__cdLazyCards = [card, card];
  doc.getElementById('inputPage').appendChild(collection);
  doc.querySelector('[data-region="tea"]').click();
  assert.equal(names(panel).filter(name => name==='늦은 달의 카드').length, 1);
  assert.equal(card.isConnected, false);
  assert.ok((await search('늦은 달')).includes('늦은 달의 카드'));
  assert.equal(window.CodeDestinyAllFortunes.filter({query:'늦은 달'})[0].sourceCollection, 'tarotCollection');
  assert.equal(card.isConnected, false);
});

test('지역 상태는 기존 세션 키로 복원되고 오래된 값·검색 상태와 호환된다', async () => {
  const { doc, panel, window } = await bootAllFortunes({region:'sky',query:'',methods:['vedic'],purposes:[]});
  assert.equal(doc.querySelector('[data-region="sky"]').getAttribute('aria-pressed'), 'true');
  assert.ok(names(panel).includes('베다점'));
  assert.equal(JSON.parse(window.sessionStorage.getItem('cd.allFortunes.v1')).region, 'sky');
  const old = await bootAllFortunes({query:'',methods:[],purposes:[]});
  assert.equal(old.doc.getElementById('cdAllFortunesRoot').dataset.cdRegion, 'all');
  const invalid = await bootAllFortunes({region:'unknown'});
  assert.equal(invalid.doc.getElementById('cdAllFortunesRoot').dataset.cdRegion, 'all');
  const searched = await bootAllFortunes({region:'tea',query:'베다'});
  assert.equal(searched.doc.getElementById('cdAllFortunesRoot').dataset.cdRegion, 'all');
  assert.ok(names(searched.panel).includes('베다점'));
});

test('같은 검색 DOM을 이동하고 뒤로 오면 지역·스크롤을 복원한다', async () => {
  const { doc, window, panel } = await bootAllFortunes();
  window.requestAnimationFrame = fn => fn();
  const root = doc.getElementById('cdAllFortunesRoot');
  const mobile = doc.createElement('div'); mobile.id = 'cdMobileFortuneOverview'; doc.body.appendChild(mobile);
  window.CodeDestinyAllFortunes.attach(mobile);
  root.querySelector('[data-region="book"]').click();
  mobile.scrollTop = 210;
  panel.querySelector('.gk-af-card').addEventListener('click', e => e.preventDefault());
  panel.querySelector('.gk-af-card').click();
  const saved = JSON.parse(window.sessionStorage.getItem('cd.allFortunes.v1'));
  assert.equal(saved.scrollTop, 210); assert.equal(saved.region, 'book');
  window.CodeDestinyAllFortunes.attach(doc.querySelector('#cdAllFortunes .cd-sheet__body'));
  let reopened = 0;
  window.cdOpenAllFortunes = () => { reopened++; window.CodeDestinyAllFortunes.attach(mobile); };
  const event = new window.Event('pageshow'); Object.defineProperty(event,'persisted',{value:true});
  mobile.scrollTop = 0; window.dispatchEvent(event);
  assert.equal(reopened, 1); assert.equal(mobile.scrollTop, 210);
  assert.equal(doc.querySelectorAll('#cdAllFortunesRoot').length, 1);
  assert.equal(root.dataset.cdRegion, 'book');
});

test('지역 이미지 오류는 초상 또는 공용 장식·최종 숨김으로 종료하고 선택과 텍스트를 보존한다', async () => {
  const { doc, window, panel } = await bootAllFortunes();
  const button = doc.querySelector('[data-region="tea"]');
  const img = button.querySelector('img');
  assert.equal(img.loading, 'lazy'); assert.equal(img.width, 960); assert.equal(img.height, 640);
  img.dispatchEvent(new window.Event('error'));
  assert.ok(img.src.endsWith('/yeoni-teahouse-portrait.webp')); assert.equal(img.hasAttribute('srcset'), false);
  img.dispatchEvent(new window.Event('error')); assert.equal(img.hidden, true);
  const finalSrc = img.src; img.dispatchEvent(new window.Event('error')); assert.equal(img.src, finalSrc);
  button.click(); assert.ok(names(panel).includes('운명의 찻집'));
  assert.ok(button.textContent.includes('연이의 운명 찻집'));
  for (const region of ['all', 'archive']) {
    const fallback = doc.querySelector('[data-region="' + region + '"] img');
    fallback.dispatchEvent(new window.Event('error'));
    assert.ok(fallback.src.endsWith('/images/home/finder-moon.svg'));
    assert.equal(fallback.hidden, false);
    fallback.dispatchEvent(new window.Event('error'));
    assert.equal(fallback.hidden, true);
    assert.ok(fallback.parentElement.textContent.trim());
  }
  const service = panel.querySelector('.gk-af-card img');
  service.dispatchEvent(new window.Event('error'));
  service.dispatchEvent(new window.Event('error'));
  assert.equal(service.hidden, true);
});

test('세계관 표시가 무료·유료 진입 계약이나 가격을 바꾸지 않는다', async () => {
  const { panel, window } = await bootAllFortunes();
  expandAll(panel);
  for (const item of window.__cdServiceRegistry) {
    const card = [...panel.querySelectorAll('.gk-af-card')].find(node => node.querySelector('[data-pvw-title]').textContent===item.name);
    assert.ok(card, item.id);
    const expected = item.price === '무료 시작' ? '무료 시작 · 심화는 별도'
      : item.price === '무료' && item.featureKey && !window.cdIsFreeFortuneFeatureKey(item.featureKey, window.cdFreeFortunePromoExpiresAt)
        ? '기간 한정 무료' : item.priceFrom ? item.price.split('~')[0] + '부터' : item.price || '';
    assert.equal(card.querySelector('.gk-card__price').textContent, expected, item.id);
    assert.equal(card.hasAttribute('data-coin-cost'), false);
    assert.equal(card.hasAttribute('data-per-use-price'), false);
    if(item.action) assert.equal(card.getAttribute('data-action'), item.action);
    if(item.href) assert.equal(card.getAttribute('href'), item.href);
  }
  const hd = [...panel.querySelectorAll('.gk-af-card')].find(node=>node.textContent.includes('휴먼 디자인'));
  assert.equal(hd.getAttribute('data-pvw-free'),'1');
  assert.equal(hd.hasAttribute('data-feature-key'),false);
});

test('지역·담당자·개수 문구는 12개 사전과 한국어 복원 원문을 유지한다', async () => {
  const authored = JSON.parse(fs.readFileSync(path.join(root,'i18n/authored/worldSearch-01.json'),'utf8'));
  for(const locale of ['ko','en','ja','zh-cn','zh-tw','vi','hi','es','fr','de','nl','ms']) {
    const dict=JSON.parse(fs.readFileSync(path.join(root,'public/i18n',locale+'.json'),'utf8'));
    for(const key of Object.keys(authored)) assert.ok(dict.home.worldSearch[key.split('.').at(-1)], locale+': '+key);
  }
  const { doc, window } = await bootAllFortunes();
  window.cdTranslate=(key,vars,fallback)=>key==='home.worldSearch.skyIntro'?'Explore the stars.':fallback;
  doc.querySelector('[data-region="sky"]').click();
  const text=doc.querySelector('[data-key="home.worldSearch.skyIntro"]');
  assert.equal(text.textContent,'Explore the stars.');
  assert.ok(text.dataset.cdOriginText.includes('별과 시간'));
});

const isLeadService = (item) => item.badge === "대표" || (item.roles || []).some((role) => role === "recommended" || role === "quick");
const shownNames = (panel) => Array.from(panel.querySelectorAll(".gk-af-card .gk-card__title")).map((n) => n.firstChild.textContent.trim());

test("모든 운세 기본 보기는 대표 상담·인기 무료만 보이고, 전체 보기로 펼치면 24개씩 이어 붙이며 같은 카드 노드를 재사용한다", async () => {
  const { window, doc, panel } = await bootAllFortunes();
  const total = window.__cdServiceRegistry.length + 1;
  const lead = window.__cdServiceRegistry.filter(isLeadService);
  const shownIds = Array.from(panel.querySelectorAll(".gk-af-card")).map((card) => card.getAttribute("data-cd-service-id"));
  assert.deepEqual([...shownIds].sort(), [...lead].map((item) => item.id).sort(), "기본 보기가 대표 상담·인기 무료와 다르다");
  const showAll = panel.querySelector(".cd-af__more--all");
  assert.ok(showAll, "전체 보기 버튼이 없다");
  assert.ok(showAll.textContent.includes(`(${total})`), showAll.textContent);
  const first = panel.querySelector(".gk-af-card");
  showAll.click();
  assert.equal(panel.querySelectorAll(".gk-af-card").length, 24);
  assert.equal(panel.querySelector(".gk-af-card"), first, "펼친 뒤 앞 카드가 바뀌었다");
  assert.equal(doc.activeElement, panel.querySelectorAll(".gk-af-card")[lead.length], "새로 드러난 첫 카드로 초점이 가지 않았다");
  assert.ok(panel.querySelector(".cd-af__more:not(.cd-af__more--all)"), "더 보기 버튼이 없다");
  assert.equal(JSON.parse(window.sessionStorage.getItem("cd.allFortunes.v1")).expanded, true, "펼친 상태가 저장되지 않았다");
  doc.querySelector('#cdAllFortunesRoot [data-method="saju"]').click();
  doc.querySelector('#cdAllFortunesRoot [data-method="saju"]').click();
  assert.equal(panel.querySelector(".gk-af-card"), first, "카드 노드가 재사용되지 않았다");
  assert.equal(names(panel).length, total);
});

test("모든 운세는 카테고리 칩을 주 분류로 먼저 두고 방식·가격은 접힌 패널에 두며, 고른 수를 패널 제목에 센다", async () => {
  const { doc } = await bootAllFortunes();
  const root = doc.getElementById("cdAllFortunesRoot");
  const filterPanel = root.querySelector("[data-cd-filter-panel]");
  assert.ok(filterPanel && !filterPanel.open, "방식·가격 패널이 접혀 있지 않다");
  assert.equal(filterPanel.querySelector("[data-category]"), null, "카테고리 칩이 접힌 패널 안에 있다");
  assert.equal(root.querySelectorAll("[data-category]").length, 8, "칩은 전체 + 카테고리 7개다");
  assert.ok(filterPanel.querySelector('[data-method="saju"]') && filterPanel.querySelector('[data-price="free"]'), "방식·가격 칩이 패널 밖에 있다");
  const purposeGroup = root.querySelector('[data-category="love"]').closest(".gk-af__cats");
  assert.ok(purposeGroup.compareDocumentPosition(filterPanel) & 4, "고민 칩이 방식·가격보다 뒤에 있다");
  const count = filterPanel.querySelector("[data-cd-filter-count]");
  assert.equal(count.hidden, true);
  root.querySelector('[data-method="tarot"]').click();
  root.querySelector('[data-price="free"]').click();
  assert.equal(count.hidden, false);
  assert.equal(count.textContent, "2");
});

test("모든 운세는 저장된 방식·가격 선택을 복원하면 접힌 패널을 펼친다", async () => {
  const { doc } = await bootAllFortunes({ query: "", purposes: [], methods: ["tarot"], buckets: [] });
  assert.equal(doc.querySelector("#cdAllFortunesRoot [data-cd-filter-panel]").open, true);
});

test("모든 운세에서 접힌 항목도 검색으로 찾고, 초기화하면 기본 보기로 다시 접힌다", async () => {
  const { window, doc, panel, search } = await bootAllFortunes();
  const folded = window.__cdServiceRegistry.find((item) => !isLeadService(item));
  assert.equal(panel.querySelector(`.gk-af-card[data-cd-service-id="${folded.id}"]`), null, "접혀야 할 항목이 기본 보기에 있다");
  assert.ok((await search(folded.name)).includes(folded.name), "접힌 항목이 검색되지 않는다");
  doc.querySelector("#cdAllFortunesRoot [data-cd-finder-reset]").click();
  assert.ok(panel.querySelector(".cd-af__more--all"), "초기화 뒤 기본 보기로 접히지 않았다");
  assert.equal(doc.getElementById("cdAllFortunesRoot").hasAttribute("data-cd-af-expanded"), false);
});

test("무료 검색과 필터에는 전체 무료만 남고 행사 종료 시 판매 가격과 유료 진입으로 바뀐다", async () => {
  const { window, doc, panel, search } = await bootAllFortunes();
  const ids = () => {
    expandAll(panel);
    return [...panel.querySelectorAll(".gk-af-card")].map(node => node.dataset.cdServiceId).sort();
  };
  const expected = Array.from(window.__cdServiceRegistry).filter(item => item.price === "무료").map(item => item.id).sort();
  await search("무료");
  assert.deepEqual(ids(), expected);
  await search("");
  doc.querySelector('#cdAllFortunesRoot [data-price="free"]').click();
  assert.deepEqual(ids(), expected);
  const price = id => panel.querySelector('[data-cd-service-id="' + id + '"] .gk-card__price');
  assert.equal(price("dream").textContent, "무료");
  assert.equal(price("tarot-reunion").textContent, "기간 한정 무료");

  doc.body.insertAdjacentHTML("beforeend", sliceById(shell, "cd-promo-expired-offers"));
  window.Date.now = () => Date.parse(window.cdFreeFortunePromoExpiresAt);
  window.eval(fs.readFileSync(path.join(root, "js/core/feature-pricing-store.js"), "utf8"));
  assert.equal(price("tarot-reunion"), null);
  assert.equal(price("dream").textContent, "무료");
  doc.querySelector('#cdAllFortunesRoot [data-price="free"]').click();
  expandAll(panel);
  const store = window.CodeDestinyFeaturePricingStore;
  const offer = store.expiredOffer("tarot-reunion-reading");
  assert.equal(offer.kind, "sale");
  assert.equal(price("tarot-reunion").textContent, store.offerLabel(offer));
  assert.equal(price("tarot-reunion").closest(".gk-af-card").getAttribute("data-pvw-paid"), "1");
});

test("모든 운세 가격 칩은 방식 칩과 함께 AND 로 좁히고, 방식을 바꿔도 가격이 남는다", async () => {
  const { doc, panel } = await bootAllFortunes();
  const root = doc.getElementById("cdAllFortunesRoot");
  root.querySelector('[data-price="free"]').click();
  const freeOnly = names(panel);
  assert.ok(freeOnly.length > 0);
  root.querySelector('[data-method="tarot"]').click();
  assert.equal(root.querySelector('[data-price="free"]').getAttribute("aria-pressed"), "true", "방식 선택이 가격 칩을 해제했다");
  const both = names(panel);
  assert.ok(both.length <= freeOnly.length);
  for (const card of panel.querySelectorAll(".gk-af-card")) assert.equal(card.hasAttribute("data-pvw-paid"), false);
});

test("모든 운세 가격 칩은 이름 옆에 가격대 금액 범위를 보이고, 무료 칩에는 범위를 붙이지 않는다", async () => {
  const { doc } = await bootAllFortunes();
  const root = doc.getElementById("cdAllFortunesRoot");
  const range = (bucket) => root.querySelector(`[data-price="${bucket}"] .cd-af__range`)?.textContent || "";
  assert.equal(range("free"), "");
  assert.equal(range("low"), "2,000원 미만");
  assert.equal(range("mid"), "2,000~4,000원");
  assert.equal(range("high"), "4,000~8,000원");
  assert.equal(range("premium"), "8,000~20,000원");
  assert.equal(range("vvip"), "20,000원 이상");
  const chip = root.querySelector('[data-price="mid"]');
  assert.ok(chip.querySelector(".cd-af__range").compareDocumentPosition(chip.querySelector(".cd-af__count")) & 4, "건수가 범위보다 앞에 붙었다");
});

test("모든 운세 정렬은 낮은 가격순에서 무료가 앞, 가격 불명이 뒤에 오고 초기화로 추천순에 돌아온다", async () => {
  const { window, doc, panel } = await bootAllFortunes();
  const root = doc.getElementById("cdAllFortunesRoot");
  const sort = root.querySelector("[data-cd-sort]");
  const recommended = names(panel);
  sort.value = "priceAsc";
  sort.dispatchEvent(new window.Event("change"));
  const asc = names(panel);
  assert.equal(asc.length, recommended.length);
  assert.deepEqual([...asc].sort(), [...recommended].sort());
  sort.value = "priceDesc";
  sort.dispatchEvent(new window.Event("change"));
  const desc = names(panel);
  assert.notDeepEqual(desc, asc);
  root.querySelector("[data-cd-finder-reset]").click();
  assert.equal(sort.value, "recommended");
  assert.deepEqual(names(panel), recommended);
});

test("초융합 검색 카드는 레지스트리의 해상도 후보를 사용하고 이미지 오류 시 대체 그림을 복구한다", async () => {
  const { panel, window, search } = await bootAllFortunes();
  await search("초융합");
  const image = panel.querySelector('img[src*="fusion-fortune-masters-v3"]');
  const entry = window.__cdServiceRegistry.find(item => item.id === "fusion-fortune");
  assert.equal(image.getAttribute("srcset"), entry.imageSrcset);
  assert.match(image.getAttribute("sizes"), /^auto,/);
  image.dispatchEvent(new window.Event("error"));
  assert.equal(image.hasAttribute("srcset"), false);
  assert.ok(image.dataset.cdFallback);
  assert.ok(!image.getAttribute("src").includes("fusion-fortune-masters"));
});

// 2026-12-06 경계 규칙 2: 고민 문장으로 검색하면 결과 위 한 줄이 영냥이 질문 입구로 넘긴다.
// 저장 키·형식·도착 주소는 lib/fortune/question-entry.ts(saveQuestionEntry)와 같아야 Consultation 이 복원한다.
test("고민 문장 검색은 결과 위 한 줄로 영냥이 질문 입구에 같은 저장 형식으로 넘긴다", async () => {
  const entry = fs.readFileSync(path.join(root, "lib/fortune/question-entry.ts"), "utf8");
  const key = /CONSULTATION_DRAFT_KEY='([^']+)'/.exec(entry)[1];
  const href = /QUESTION_ENTRY_HREF='([^']+)'/.exec(entry)[1];
  const { doc, window } = await boot();
  const panel = doc.getElementById("fortuneGatewayRecs");
  const input = doc.getElementById("fortuneGatewaySearch");
  const search = async (value) => {
    input.value = value;
    input.dispatchEvent(new window.Event("input"));
    await new Promise((resolve) => setTimeout(resolve, 200));
    return panel.querySelector(".fortune-gateway__ask a[data-cd-yeongnyangi-handoff]");
  };
  assert.equal(await search("이직"), null, "단어 검색에는 넘겨주기 줄을 두지 않는다");
  assert.equal(await search("신년 운세"), null, "문장이 아닌 두 단어 검색에도 두지 않는다");
  const question = "올해 이직해도 괜찮을까요?";
  const link = await search(question);
  assert.ok(link, "고민 문장에는 넘겨주기 줄이 있다");
  assert.equal(panel.firstElementChild.className, "fortune-gateway__ask", "넘겨주기 줄은 결과 맨 위에 있다");
  assert.equal(link.getAttribute("href"), href);
  assert.ok(!link.getAttribute("href").includes(encodeURIComponent("이직")), "질문 문장을 주소에 싣지 않는다");
  assert.equal(window.CodeDestinyAllFortunes.isQuestionSentence("그 사람 마음이 궁금해"), true);
  // jsdom 은 location 을 바꿔 끼울 수 없다 — 기본 이동을 막고 스크립트가 같은 탭으로 옮기는지(assign)는 소스로 본다.
  const click = new window.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
  link.dispatchEvent(click);
  assert.equal(click.defaultPrevented, true, "저장 뒤 스크립트가 이동한다");
  assert.match(fs.readFileSync(path.join(root, "js/core/home-service-finder.js"), "utf8"), /saveYeongnyangiEntry\(text\);\s*window\.location\.assign\(YN_ENTRY_HREF\)/);
  const draft = JSON.parse(window.sessionStorage.getItem(key));
  assert.equal(draft.path, href);
  assert.equal(draft.question, question);
  assert.equal(draft.chatStep, "question");
  assert.ok(Number.isFinite(draft.savedAt));
});

// 2026-12-11 카탈로그(설계 C): 카테고리는 태그가 아니라 정본 매핑(#cdHomeCategoryMap)으로 판정한다.
test("모든 운세 카테고리 칩은 정본 매핑으로 좁히고(태그 없는 타일 포함), 해시 선택은 카테고리·옛 purpose·tarot 을 잇는다", async () => {
  const { window, doc, panel } = await bootAllFortunes();
  const root = doc.getElementById("cdAllFortunesRoot");
  const api = window.CodeDestinyAllFortunes;
  root.querySelector('[data-category="self"]').click();
  const selfNames = names(panel);
  assert.ok(selfNames.includes("따뜻한 태양 회복 타로"), "태그 없는 컬렉션 타일이 카테고리에서 빠졌다");
  const expected = api.filter({}).filter((item) => api.categoryOf(item) === "self").map((item) => item.name);
  assert.deepEqual([...selfNames].sort(), [...expected].sort());
  assert.equal(api.select("money"), true);
  assert.equal(root.querySelector('[data-category="work"]').getAttribute("aria-pressed"), "true", "옛 purpose money 가 재물·일로 이어지지 않았다");
  assert.equal(api.select("ask"), true);
  assert.equal(root.querySelector('[data-category="ask"]').getAttribute("aria-pressed"), "true");
  assert.equal(api.select("tarot"), true);
  assert.equal(root.querySelector('[data-category="all"]').getAttribute("aria-pressed"), "true");
  assert.equal(root.querySelector('[data-method="tarot"]').getAttribute("aria-pressed"), "true");
  assert.equal(api.select("unknownzz"), false);
  assert.equal(root.querySelectorAll('[data-category][aria-pressed="true"]').length, 1);
});
