const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM, VirtualConsole} = require('jsdom');
const source = fs.readFileSync('app/page.js', 'utf8');
const doc = new JSDOM(fs.readFileSync('index.html', 'utf8'), {virtualConsole: new VirtualConsole()}).window.document;
test('service chooser retains two real doors without service-home or affiliate content', () => {
  assert.match(source, /href: service.appEntryPath/);
  assert.match(source, /href: YEONGNYANGI.path/);
  assert.ok(source.includes('app-library-${card.art}'));
  assert.ok(source.includes('${art}-360.webp'));
  assert.match(source, /<LegacyHomeEntry\s*\/>/);
  assert.doesNotMatch(source, /RecommendationFooter|<HomeMusicVideo|<YehwaHome|<ConsultationDiscovery|styles.bottomNav|buildFaqPageJsonLd/);
});
// 2026-12-28 홈 정리: 히어로 → 고민 타일 → 질문 진열대 → 내 공간 → 대표 상담 → 이야기(색인 허브 카드 포함) → 도움·이용권.
test('service home owns discovery, passes, saved results, help and the open film in order', () => {
  // 2026-12-28: '모든 운세' 창과 그 안의 고민별 상담·화면 안내는 둘러보기(/ggulggul/services/)로 합쳤다.
  for (const gone of ['#cdAllFortunesRoot', '.yh-more-consults', '#cdAllFortunesSearch', '[data-yh-guide]']) assert.equal(doc.querySelectorAll(gone).length, 0, gone);
  const selectors = ['.yh-hero','.gk-home-worries','#questionShelf','.gk-home-mine','#cdSignatureConsult','.yh-featured-grid','.gk-home-stories','#homeServices','.yh-story-entry','.yh-library','#cdhMoonlightMv','.cd-help-entry','#cdhPass'];
  const nodes = selectors.map(selector => {
    assert.equal(doc.querySelectorAll(selector).length, 1, selector);
    return doc.querySelector(selector);
  });
  nodes.slice(1).forEach((node, i) => assert.ok(nodes[i].compareDocumentPosition(node) & 4, selectors[i+1]));
  assert.equal(doc.querySelector('#cdhMoonlightMv').closest('details'), null);
  assert.equal(doc.querySelector('#cdhMoonlightMv video').autoplay, false);
  assert.equal(doc.querySelectorAll('.yh-featured-grid > article').length, 4);
  assert.equal(doc.querySelectorAll('#cdHomeFunnel .gk-cta').length, 1, 'one gold primary action on the home');
  assert.equal(doc.querySelectorAll('.gk-home-worries__tile[href^="/ggulggul/services/?worry="]').length, 8, 'eight worry shortcuts');
  for (const card of doc.querySelectorAll('.gk-home-hubs__card')) assert.ok(card.tagName === 'A' && card.getAttribute('href'), 'hub cards are crawlable links');
  for (const href of ['/records/','/records/?source=yeongnyangi']) assert.ok(doc.querySelector(`#myGardenRecords a[href="${href}"]`));
  assert.equal(doc.querySelector('.cd-mobile-header__search').getAttribute('href'), '/ggulggul/services/?focus=search');
});
test('today opens directly from both home pages and from its Explore card', async () => {
  const landing = fs.readFileSync('app/components/HomeLandingSections.tsx', 'utf8');
  assert.ok(landing.includes('["오늘의 운세", "/today/"'));
  assert.match(landing, /<Link href="\/today\/" prefetch=\{false\}><span><strong[^>]*>오늘의 운세<\/strong>/);
  const link = doc.querySelector('#cdhFreePromoAll [data-cd-free-promo-item="today"]');
  assert.equal(link.getAttribute('href'), '/today/');
  assert.equal(link.matches('[data-action],[data-pvw-paid],[data-pvw-free]'), false);
  const { exploreCard } = await import('../fixtures/explore-cards.mjs');
  assert.equal(exploreCard('daily-fortune').href, '/today/');
  assert.equal(doc.querySelector('.gk-home-worries__all').getAttribute('href'), '/ggulggul/services/');
});
test('former root section fragments remain reachable through the unchanged legacy bridge', () => {
  // homeExample 은 홈 디렉터리와 함께 /ggulggul/services/ 로 옮겼다(2026-12-19). homeConcerns 는 둘러보기로 넘긴다(2026-12-28, legacy-home-target 시험). 나머지는 홈에 하나씩 있다.
  assert.match(fs.readFileSync('lib/catalog/services-directory.mjs', 'utf8'), /href: '\/consultation-samples\/'[^}]*id: 'homeExample'/);
  for(const id of ['homeSignature','homeServices','homeMethods','homeFaq','homeExplore','home-consultation-methods']) assert.equal(doc.querySelectorAll('#'+id).length, 1, id);
  assert.equal(doc.querySelectorAll('#homeConcerns').length, 0);
});
test('new native entry copy has every supported translation', () => {
  const copy = JSON.parse(fs.readFileSync('lib/i18n/native-home-copy.json','utf8'));
  for(const key of ['꽃돼지 꿀꿀운세','꿀꿀운세 들어가기','사주·타로부터 주제별 운세와 상담을 골라보세요.','궁금한 질문과 상황을 중심으로 깊이 살펴보세요.','마음이 향하는 상담 공간을 골라보세요.','이용권과 상담 기록은 서비스별로 확인해 주세요.']) {
    for(const lang of ['en','ja','zh-CN','zh-TW','vi','hi','es','fr','de','nl','ms']) assert.ok(copy[key]?.[lang], `${key}: ${lang}`);
  }
});
