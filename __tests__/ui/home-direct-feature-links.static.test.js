const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const home = read("index.html");
const registry = read("js/core/service-registry.js");
const template = read("templates/home-funnel.html");
const {JSDOM}=require("jsdom");
const homeDocument=new JSDOM(home).window.document;

// Service discovery is ordered by the first-time visitor's tasks.
// 2026-12-28 둘러보기 통합: 히어로 → 고민 타일 → 대표 상담. '모든 운세' 창과 그 안의 고민별 상담은 /ggulggul/services/ 하나로 합쳤다.
const flow = ['.yh-hero', '.gk-home-worries', '#cdSignatureConsult', '.yh-featured-grid'].map(selector => homeDocument.querySelector(selector));
for (const gone of ['#cdAllFortunesRoot', '#cdAllFortunesSearch', '#cdAllFortunesResults', '.yh-more-consults', '#cdConcernPick', '.cd-picker-card']) assert.equal(homeDocument.querySelectorAll(gone).length, 0, gone + ' 는 둘러보기로 합쳤습니다');
assert.ok(flow.every(Boolean), 'home exposes each discovery surface');
for (let i = 1; i < flow.length; i++) assert.ok(flow[i - 1].compareDocumentPosition(flow[i]) & 4, 'hero, worry tiles and featured consultations appear in order');
// 고민 타일 아래 '전체 둘러보기'가 둘러보기 화면으로 간다. data-action 이 있으면 셸이 클릭을 가로채 옛 창을 연다.
const allEntry = homeDocument.querySelector('.gk-home-worries__all');
assert.equal(allEntry.getAttribute('href'), '/ggulggul/services/');
assert.equal(allEntry.hasAttribute('data-action'), false, '전체 둘러보기는 둘러보기 화면으로 바로 이동해야 합니다');
assert.equal(homeDocument.querySelector('.cd-mobile-header__search').getAttribute('href'), '/ggulggul/services/?focus=search', '머리말 돋보기는 둘러보기 검색으로 간다');
// 나머지 입구는 홈에 펼치지 않고 둘러보기 하나로 간다.
for (const gone of ['id="cdhMore"', 'id="cdhServices"', 'id="cdhConcern"', 'id="cdhTodaySlot"', 'id="cdhFlowerTitle"', 'data-cdh-chemi', '{{fusionRecommendation}}', '{{lightRecommendations}}', '{{consultationDiscovery}}', 'cdAllFortunes', 'cdConcernPick', 'data-cd-af-signature']) {
  assert.ok(!template.includes(gone), `${gone} 는 홈 흐름에서 빠졌습니다`);
}

// 2026-11-18: the standalone entry moves into the existing section and popup.
assert.equal(homeDocument.querySelectorAll('.cdh-fusion-sig').length,0);
assert.ok(homeDocument.querySelector('#cdhFusionSignature'));
for(const selector of ['[data-signature-letter-slide][data-cd-service="fusion-fortune"] .cd-consult-letter__action a']) {
 const link=homeDocument.querySelector(selector);assert.ok(link);
 assert.equal(link.getAttribute('href'),'/fusion-fortune/?from=home_signature');
 assert.equal(link.dataset.featureKey,'fusion-fortune-consultation');
}

const quickSection = home.match(/id="cdQuickServices"[\s\S]*?<\/section>/)?.[0] || "";
assert.ok(quickSection, "홈 무료 바로 시작 섹션을 찾지 못했습니다");
const quickCards=[...homeDocument.querySelectorAll('#cdQuickServices > a')];
assert.deepEqual(quickCards.map(card=>card.dataset.cdFreePromoItem).sort(),['astro','manse','natal','sukuyo','tarot','vedic','ziwei']);
assert.equal(homeDocument.querySelector('#cdhFreePromoAll [data-cd-free-promo-item="today"]').getAttribute('href'),'/today/','오늘의 운세는 전체 무료 목록에 유지한다');
for(const card of quickCards) assert.match(card.querySelector('.cdh-promo__symbol img').getAttribute('src'),/^\/images\/home\/illustrated\/method-/,'진입점에는 얼굴 대신 운세 체계별 상징을 쓴다');
const gardenDirectLinks = { manse: '/manse/', ziwei: '/ziwei/chart/' };
for (const card of quickCards) {
  const direct = gardenDirectLinks[card.dataset.cdFreePromoItem];
  if (direct) {
    assert.equal(card.getAttribute('href'), direct);
    assert.equal(card.hasAttribute('data-action'), false);
  } else {
    assert.ok(card.getAttribute('href').startsWith('/ggulggul/?action='));
  }
}
const heukwol=homeDocument.querySelector('[data-picker-featured] [data-cd-service-id="heukwol"]');
assert.ok(heukwol&&!heukwol.hidden&&!heukwol.closest('details'));
assert.equal(heukwol.getAttribute('href'),'/heukwol/');
assert.equal(heukwol.hasAttribute('data-pvw-paid'),false,'흑월은 자체 상세·입력 페이지로 이동하며 공용 미리보기 시트가 가로채지 않는다');
assert.equal(heukwol.querySelector('.gk-card__price').textContent,'50,000원');
const signatureLetter=homeDocument.querySelector('[data-signature-letter]');
assert.ok(signatureLetter,'대표 상담 달빛 편지를 찾지 못했습니다');
assert.equal(signatureLetter.tagName,'DIALOG','대표 상담 편지는 실제 팝업 대화상자로 표시합니다');
assert.ok(signatureLetter.classList.contains('cd-signature-popup'));
assert.equal(signatureLetter.querySelectorAll('[data-signature-letter-slide]').length,9);
assert.equal(signatureLetter.querySelectorAll('[data-signature-letter-slide]:not([hidden])').length,1);
assert.ok(homeDocument.querySelector('[data-signature-open][aria-haspopup="dialog"]'),'닫은 상담 편지를 다시 여는 버튼을 유지합니다');
assert.ok(signatureLetter.querySelector('[data-signature-letter-close]'));
assert.ok(signatureLetter.querySelector('[data-signature-letter-today]'));
assert.equal(signatureLetter.querySelectorAll('[data-signature-letter-dot]').length,9);
assert.equal(signatureLetter.querySelector('[data-signature-letter-position]').textContent,'1 / 9');

const signatureSection = homeDocument.querySelector('#cdSignatureConsult')?.outerHTML || '';
assert.ok(homeDocument.querySelector('#cdhMoonlightMv'), 'Music video stays on the home');
assert.equal(homeDocument.querySelector('#cdhMoonlightMv').closest('details'), null, 'Music video stays visible outside disclosures');
assert.ok(homeDocument.querySelector('.cdh-story .cdh-story__card--music[href="/music/"]'), 'Playlist remains in the story disclosure');
assert.equal(homeDocument.querySelectorAll('#cdhMoonlightMv').length, 1);
assert.doesNotMatch(template, /음악으로 쉬어가기/);
assert.ok(signatureSection, '대표 운명 상담 섹션을 찾지 못했습니다');
assert.deepEqual(
  [...homeDocument.querySelectorAll('.yh-featured-grid [data-cd-service-id]')].map(node => node.dataset.cdServiceId).sort(),
  ['heukwol', 'life-book-ai', 'love-secret-ai', 'new-year-ai'],
  '홈 대표 상담은 상품마다 한 번씩만 나옵니다(나머지 네 상담은 아래 둘러보기 카드가 맡습니다)',
);
assert.deepEqual([...signatureLetter.querySelectorAll('[data-signature-letter-slide]')].slice(0,3).map(node=>node.dataset.cdService),['fusion-fortune','new-year-ai','heukwol']);
assert.equal(signatureLetter.querySelector('[data-cd-service="heukwol"] a').hasAttribute('data-pvw-paid'),false);
assert.equal(homeDocument.querySelector('[data-moon-showcase] [data-moon-play]'), null);
assert.equal(homeDocument.querySelectorAll('[data-moon-showcase] option').length,9);
const featured = [...homeDocument.querySelectorAll('.yh-featured-grid [data-picker-featured] > a.gk-card')];
assert.deepEqual(featured.map(link => link.dataset.cdServiceId), ['love-secret-ai','new-year-ai','life-book-ai','heukwol']);
// 기본 여섯 체계의 웹툰 안내는 9번 '이야기' 섹션의 표준 카드 레일이다(예전 덱 '운세별' 카드).
const basic = homeDocument.querySelector(".gk-home-stories");
const registryEntries = JSON.parse(read("lib/marketing/yehwa-home.generated.json"));
const basicIds = ["saju", "ziwei", "tarot", "sukuyo", "vedic", "astrology"];
const covers = [...basic.querySelectorAll("a.gk-card[data-deck-basic]")];
assert.deepEqual(covers.map(a => a.getAttribute("href")), basicIds.map(id => "/" + id + "/guide/#story"));
// 같은 경로 덮어쓰기는 엣지 캐시에 막히므로 표지는 버전 쿼리(sync:public 이 내용 해시로 찍음)를 달고 나가야 한다.
covers.forEach((a, i) => assert.match(a.querySelector("img").getAttribute("src"), new RegExp("^/images/story-comics/basic-" + basicIds[i] + "/cover-320\\.webp\\?v=build-[0-9a-f]{12}$")));
// 각 체계의 시작 입구(예전 '무료로 바로 시작' 레일)는 둘러보기 카드와 ?action= 주소가 맡는다. 홈에 타일이 없어도 셸 런타임이 이 액션들을 연다.
const runtime = read("js/core/index-inline-runtime.js");
const freeEntry = runtime.match(/if \(!actionEl && (\/\^cd[^\n]+?\/)\.test\(action\)\)/);
assert.ok(freeEntry, "타일 없이 여는 무료 홈 진입 목록을 찾지 못했습니다");
const freeEntryPattern = new RegExp(freeEntry[1].slice(1, -1));
for (const id of basicIds) {
  const row = registryEntries.find(s => s.id === id);
  assert.ok(row && row.href, id + " 레지스트리 입구");
  const action = row.action || (row.href.match(/[?&]action=([A-Za-z]+)/) || [])[1];
  if (!action) continue;
  assert.match(runtime, new RegExp("\\b" + action + ": true"), id + " 딥링크 허용 목록");
  assert.ok(freeEntryPattern.test(action) || homeDocument.querySelector('[data-action="' + action + '"]'), id + " 은 홈 타일 없이도 열려야 합니다");
}
assert.equal(homeDocument.querySelectorAll(".yh-featured-grid > article").length, 4);
const letters = [...signatureLetter.querySelectorAll('[data-signature-letter-slide]')];
const shortcuts = [...homeDocument.querySelectorAll('[data-moon-index]')];
assert.equal(shortcuts.length, letters.length);
assert.deepEqual(shortcuts.map(el => el.textContent), ['초융합', '신년운세', '흑월의 경고', '자미두수', '팩폭 전략실', '운명 찻집', '연애 비책', '인생의 책', '인연의 서']);
shortcuts.forEach((button, i) => {
  assert.equal(Number(button.dataset.moonIndex), i);
  assert.equal(button.getAttribute('aria-label'), letters[i].querySelector('h3').textContent);
});
const ziweiLetter = letters.find(el => el.dataset.cdService === 'ziwei-ai');
assert.equal(ziweiLetter.querySelector('a').getAttribute('href'), '/ziwei-ai/');
assert.equal(ziweiLetter.querySelector('a').dataset.featureKey, 'ziwei-ai-consultation');
// Chapter counts follow each report's own table of contents (aura v5 has ten chapters).
for (const [id, chapters] of [["neo-education", 11], ["yeoni-beauty", 10]]) {
  const tile = homeDocument.querySelector("[data-" + id + "-entry]");
  assert.equal(tile.querySelectorAll(".yh-chapter-preview__titles li").length, chapters, id);
  assert.equal(tile.querySelector(".cd-picker-story").getAttribute("href"), tile.querySelector("a.gk-card").getAttribute("href") + "#story");
}
const neoEducation = homeDocument.querySelectorAll('.yh-featured-grid [data-neo-education-entry]');
assert.equal(neoEducation.length, 1, '신규 교육 진입은 기존 대표 상담 네 장과 별개로 한 번만 표시합니다');
assert.equal(neoEducation[0].querySelector('a.gk-card').getAttribute('href'), '/neo-education/');
assert.equal(neoEducation[0].querySelector('[data-pvw-paid]'), null, '판매 준비 상품은 공용 결제 미리보기를 열지 않습니다');
assert.equal(homeDocument.querySelector('[data-sig-banner]'), null);
for (const link of featured) {
  assert.ok(link.querySelector('img') && link.querySelector('.gk-card__action'));
  assert.equal(link.dataset.cdPriceKey, link.dataset.featureKey);
  if (link.dataset.cdServiceId === 'heukwol') continue;
  const letter = signatureLetter.querySelector('[data-cd-service="' + link.dataset.cdServiceId + '"]');
  assert.equal(link.getAttribute('href'), letter.querySelector('.cd-consult-letter__action a').getAttribute('href'));
  assert.equal(link.querySelector('.gk-card__price').textContent, letter.querySelector('.cd-consult-letter__price').textContent);
  assert.equal(link.dataset.pvwPaid,'true');
}
assert.equal(signatureLetter.querySelector('[data-cd-service="life-book-ai"] .cd-consult-letter__price').textContent,'30,000원');
assert.ok([...signatureLetter.querySelectorAll('[data-signature-letter-slide]')].every(slide=>slide.querySelector('img')&&slide.querySelector('dl')&&slide.querySelector('.cd-consult-letter__result')&&slide.querySelector('.cd-consult-letter__action>a')),'각 상담 편지는 그림·맞는 고민·받는 결과·행동을 함께 설명합니다');
assert.doesNotMatch(home, /id="cdhSamples"/, '중복 결과 샘플 카드 묶음은 홈에 다시 만들지 않습니다');

for (const entry of [
  ['daily-fortune', '/today/', null],
  ['saju', '/?action=cdOneStepFreeSajuEntry', 'cdOneStepFreeSajuEntry'],
  ['tarot', '/?action=cdHomeTarotEntry', 'cdHomeTarotEntry'],
  ['ziwei', '/?action=cdHomeZiweiEntry', 'cdHomeZiweiEntry'],
  ['sukuyo', '/?action=cdHomeSukuyoEntry', 'cdHomeSukuyoEntry'],
  ['vedic', '/?action=cdHomeVedicEntry', 'cdHomeVedicEntry'],
  ['astrology', '/?action=cdHomeAstroEntry', 'cdHomeAstroEntry'],
]) {
  const [id, href, action] = entry;
  const entryPattern = new RegExp(`id: "${id}"[\\s\\S]*?\\n  },`);
  const sourceEntry = registry.match(entryPattern)?.[0] || "";
  assert.ok(sourceEntry.includes(`href: "${href}"`), `서비스 레지스트리 경로가 없습니다: ${id} -> ${href}`);
  if (action) assert.ok(sourceEntry.includes(`action: "${action}"`), `서비스 레지스트리 직접 실행 액션이 없습니다: ${id} -> ${action}`);
}

// 홈에서 뺀 고민 고르기·상담 카드는 둘러보기가 맡는다: 고민 8개, 상담 카드의 주소·상품 키, 상담 결과 예시, 검색이 결과보다 먼저.
(async () => {
  const { cards, exploreCard, SIGNATURE_CARDS, conceptCards } = await import("../fixtures/explore-cards.mjs");
  const { WORRY_ITEMS } = await import("../../lib/marketing/explore-cards.mjs");
  const { WORRY_IDS } = await import("../../lib/marketing/explore-view.mjs");
  const { SERVICES_DIRECTORY } = await import("../../lib/catalog/services-directory.mjs");
  assert.deepEqual(WORRY_IDS, ['heart', 'reunion', 'compat', 'money', 'career', 'year', 'self', 'date']);
  const catalogue = [...cards, ...conceptCards];
  const known = id => { const found = catalogue.filter(card => card.id === id); assert.equal(found.length, 1, id); return found[0]; };
  for (const id of WORRY_IDS) {
    assert.ok(WORRY_ITEMS[id].length >= 3, id + ' 고민에 맞는 카드');
    for (const card of WORRY_ITEMS[id].map(known)) assert.ok(card.now && card.now.k, card.id + ': every question retains a price marker');
  }
  for (const id of ['neo-operation-room', 'fortune-tea-house', 'master-love-codex', 'fusion-fortune']) {
    const card = exploreCard(SIGNATURE_CARDS[id]);
    assert.ok(card.tags.includes('deep') && card.fk, id + ' 상담 카드');
    assert.ok(registry.includes('id: "' + id + '"'), id + ' 레지스트리');
  }
  const fusion = exploreCard('six-arts-fusion');
  assert.equal(fusion.href, '/fusion-fortune/');
  assert.equal(fusion.fk, 'fusion-fortune-consultation');
  assert.equal(cards.filter(card => card.href === '/fortune-chat/').length, 1);
  const directory = SERVICES_DIRECTORY.flatMap(group => group.links.map(link => link.href));
  for (const href of ['/yeongnyangi/', '/consultation-samples/']) assert.ok(directory.includes(href), href + ' 전체 목록 입구');
  const page = read("app/components/explore/Explore.jsx");
  const search = page.indexOf('role="search"'), tiles = page.lastIndexOf('{tiles}</'), topics = page.indexOf('{copy.topic.all}'), results = page.indexOf('ref={results}');
  assert.ok(search > 0 && topics > search && results > topics, 'search and filters precede the results');
  assert.ok(tiles > 0, '고민 타일을 그린다');
  console.log("[home-direct-feature-links] PASS");
})().catch(error => { console.error(error); process.exit(1); });
