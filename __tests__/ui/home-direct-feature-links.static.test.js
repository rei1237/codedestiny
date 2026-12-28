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
// 2026-12-11 홈 재구성(설계 B): 히어로 → 고민 타일(2026-12-28, 예전 카테고리 바로가기) → 대표 상담. 접힌 고민별 상담은 6단계에서 카탈로그(#cdAllFortunesRoot) 결과 아래로 옮겼다.
const flow = ['.yh-hero', '.gk-home-worries', '#cdSignatureConsult', '.yh-featured-grid'].map(selector => homeDocument.querySelector(selector));
const concernFold = homeDocument.querySelector('#cdAllFortunesRoot > .yh-more-consults');
assert.ok(concernFold && homeDocument.querySelector('#cdAllFortunesResults').compareDocumentPosition(concernFold) & 4, 'concern comparison lives in the catalog after its results');
assert.equal(homeDocument.querySelectorAll('.yh-more-consults').length, 1, 'concern comparison is not duplicated');
assert.ok(flow.every(Boolean), 'home exposes each discovery surface');
for (let i = 1; i < flow.length; i++) assert.ok(flow[i - 1].compareDocumentPosition(flow[i]) & 4, 'hero, worry tiles and featured consultations appear in order');
// 고민 타일 아래 '전체 둘러보기'가 둘러보기 화면으로 간다. data-action 이 있으면 셸이 클릭을 가로채 옛 창을 연다.
const allEntry = homeDocument.querySelector('.gk-home-worries__all');
assert.equal(allEntry.getAttribute('href'), '/ggulggul/services/');
assert.equal(allEntry.hasAttribute('data-action'), false, '전체 둘러보기는 둘러보기 화면으로 바로 이동해야 합니다');
assert.ok(homeDocument.querySelector('#cdConcernPick').closest('#cdAllFortunesRoot'), 'concern selection belongs to the catalog (all fortunes) surface');
// 나머지 입구는 홈에 펼치지 않고 모든 운세 시트 하나로 연다.
for (const gone of ['id="cdhMore"', 'id="cdhServices"', 'id="cdhConcern"', 'id="cdhTodaySlot"', 'id="cdhFlowerTitle"', 'data-cdh-chemi', '{{fusionRecommendation}}', '{{lightRecommendations}}', '{{consultationDiscovery}}']) {
  assert.ok(!template.includes(gone), `${gone} 는 홈 흐름에서 빠졌습니다`);
}

// 질문 카테고리: 예전 #cdConcernPick DOM 계약(토글 스크립트·계측이 그대로 읽는다)과 가격 키를 지킨다.
const concernSection=homeDocument.querySelector('#cdConcernPick').outerHTML;
assert.deepEqual([...homeDocument.querySelectorAll('[data-picker-topic]:not([data-picker-topic="all"])')].map(node=>node.dataset.pickerTopic),['love','reunion','marriage','money','career','future','self','people']);
assert.equal(homeDocument.querySelectorAll('[data-picker-card]:not([hidden])').length,3,'initial selection is compact');
for(const link of homeDocument.querySelectorAll('.cd-picker-questions [data-cd-question]'))assert.ok(link.hasAttribute('data-cd-price-key')||link.hasAttribute('data-cd-price-free'),'every question retains a price marker');
const cross=homeDocument.querySelector('[data-cd-question="futureCross"]');
assert.equal(cross.getAttribute('href'),'/fusion-fortune/?from=home_question');
assert.equal(cross.dataset.cdPriceKey,'fusion-fortune-consultation');

// 2026-11-18: the standalone entry moves into the existing section and popup.
assert.equal(homeDocument.querySelectorAll('.cdh-fusion-sig').length,0);
assert.ok(homeDocument.querySelector('#cdhFusionSignature'));
for(const selector of ['[data-picker-fusion-featured] [data-picker-service-id="fusion-fortune"]', '[data-signature-letter-slide][data-cd-service="fusion-fortune"] .cd-consult-letter__action a']) {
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
assert.equal(signatureLetter.querySelectorAll('[data-signature-letter-slide]').length,7);
assert.equal(signatureLetter.querySelectorAll('[data-signature-letter-slide]:not([hidden])').length,1);
assert.ok(homeDocument.querySelector('[data-signature-open][aria-haspopup="dialog"]'),'닫은 상담 편지를 다시 여는 버튼을 유지합니다');
assert.ok(signatureLetter.querySelector('[data-signature-letter-close]'));
assert.ok(signatureLetter.querySelector('[data-signature-letter-today]'));
assert.equal(signatureLetter.querySelectorAll('[data-signature-letter-dot]').length,7);
assert.equal(signatureLetter.querySelector('[data-signature-letter-position]').textContent,'1 / 7');

const signatureSection = homeDocument.querySelector('#cdSignatureConsult')?.outerHTML || '';
assert.ok(homeDocument.querySelector('#cdAllFortunesRoot #cdConcernPick'), 'Concern selection belongs to the catalog surface');
assert.ok(homeDocument.querySelector('#cdhMoonlightMv'), 'Music video stays on the home');
assert.equal(homeDocument.querySelector('#cdhMoonlightMv').closest('details'), null, 'Music video stays visible outside disclosures');
assert.ok(homeDocument.querySelector('.cdh-story .cdh-story__card--music[href="/music/"]'), 'Playlist remains in the story disclosure');
assert.equal(homeDocument.querySelectorAll('#cdhMoonlightMv').length, 1);
assert.doesNotMatch(template, /음악으로 쉬어가기/);
assert.ok(signatureSection, '대표 운명 상담 섹션을 찾지 못했습니다');
assert.ok(homeDocument.querySelector('#cdAllFortunesRoot .yh-more-consults .cd-picker-links a[href="/consultation-samples/"]'),'complete sample guide remains (catalog concern fold, 2026-12-11)');
assert.deepEqual(
  [...homeDocument.querySelectorAll('#cdSigGrid [data-cd-service-id], .yh-featured-grid [data-cd-service-id]')].map(node => node.dataset.cdServiceId).sort(),
  ['heukwol', 'fortune-tea-house', 'life-book-ai', 'new-year-ai', 'love-secret-ai', 'neo-operation-room', 'master-love-codex'].sort(),
  '목록과 대표 상담에서 각 상품을 한 번씩 유지합니다',
);
const concernComparison = homeDocument.querySelector('#cdAllFortunesRoot .yh-more-consults').outerHTML;
assert.deepEqual([...concernComparison.matchAll(/data-cd-signature-id="([^"]+)"/g)].map(match => match[1]), ['fortune-chat', 'yeongnyangi-question']);
assert.doesNotMatch(signatureSection + concernComparison,/data-sig-next|data-sig-pause/,'comparison does not move automatically');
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
assert.equal(homeDocument.querySelector("[data-featured-carousel]"), null, '대표 상담은 자동 넘김 덱이 아니라 가로 레일이다');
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

// 검색·필터를 먼저 조작하고 결과를 바로 본다. 공간 탐색은 접어 두고 대표 상담 복귀 링크는 결과 뒤에 보존한다.
const afRoot = template.indexOf('id="cdAllFortunesRoot"');
const afSearch = template.indexOf('id="cdAllFortunesSearch"');
const afExplore = template.indexOf('data-cd-explore');
const afLink = template.indexOf('data-cd-af-signature');
const afFilters = template.indexOf('id="cdAllFortunesMethodTitle"');
const afResults = template.indexOf('id="cdAllFortunesResults"');
assert.ok(afRoot > 0 && afSearch > afRoot && afFilters > afSearch && afExplore > afFilters && afResults > afExplore && afLink > afResults, 'search and filters precede optional exploration and results; the home link stays after results');
assert.match(template, /<details class="cd-af__explore" data-cd-explore aria-labelledby="cdAllFortunesExploreTitle">/, 'space exploration is collapsed by default');
assert.match(template.slice(afRoot, afSearch), /^id="cdAllFortunesRoot">\s*<div class="cd-af__search" id="homeFinder" role="search">\s*<input type="search"\s*$/, 'search is the first content element');
assert.ok(template.includes('href="/ggulggul/#cdSignatureConsult" data-cd-af-signature'), 'signature link points at the home deck');

console.log("[home-direct-feature-links] PASS");
