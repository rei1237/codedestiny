const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM, VirtualConsole} = require('jsdom');
const source = fs.readFileSync('app/page.js', 'utf8');
const doc = new JSDOM(fs.readFileSync('index.html', 'utf8'), {virtualConsole: new VirtualConsole()}).window.document;
test('service chooser retains two real doors without service-home or affiliate content', () => {
  assert.match(source, /href: service.appEntryPath/);
  assert.match(source, /href: YEONGNYANGI.path/);
  assert.ok(source.includes('root-card-${card.art}'));
  assert.ok(source.includes('${art}-360.webp'));
  assert.match(source, /<LegacyHomeEntry\s*\/>/);
  assert.doesNotMatch(source, /RecommendationFooter|<HomeMusicVideo|<YehwaHome|<ConsultationDiscovery|styles.bottomNav|buildFaqPageJsonLd/);
});
// 2026-12-11 홈 재구성(설계 B): 히어로 → 카테고리 → 오늘·무료 → 내 공간 → 대표 상담 → 카테고리 섹션 → 이야기 → 후기·도움·이용권 → 디렉터리.
test('service home owns discovery, passes, saved results, help and the open film in order', () => {
  // 6단계(2026-12-11): 접힌 고민별 상담(.yh-more-consults)은 홈 흐름이 아니라 카탈로그(#cdAllFortunesRoot) 안이다.
  assert.ok(doc.querySelector('#cdAllFortunesRoot > .yh-more-consults'), 'concern comparison lives in the catalog');
  const selectors = ['.yh-hero','.gk-home-cats','#cdhStart','.gk-home-mine','#cdSignatureConsult','.yh-featured-grid','#homeServices','.gk-home-stories','.yh-story-entry','.yh-library','#cdhMoonlightMv','.cd-help-entry','#cdhPass','.yh-footer-directory'];
  const nodes = selectors.map(selector => {
    assert.equal(doc.querySelectorAll(selector).length, 1, selector);
    return doc.querySelector(selector);
  });
  nodes.slice(1).forEach((node, i) => assert.ok(nodes[i].compareDocumentPosition(node) & 4, selectors[i+1]));
  assert.equal(doc.querySelector('#cdhMoonlightMv').closest('details'), null);
  assert.equal(doc.querySelector('#cdhMoonlightMv video').autoplay, false);
  assert.equal(doc.querySelectorAll('.yh-featured-grid > article').length, 4);
  assert.equal(doc.querySelectorAll('#cdHomeFunnel .gk-cta').length, 1, 'one gold primary action on the home');
  assert.equal(doc.querySelectorAll('.gk-home-cats__tile[href^="#services/"]').length, 6, 'six catalog shortcuts');
  for (const card of doc.querySelectorAll('.gk-home-cat .gk-card')) assert.ok(card.tagName === 'A' && card.getAttribute('href'), 'category cards are crawlable links');
  for (const href of ['/records/','/records/?source=yeongnyangi']) assert.ok(doc.querySelector(`#myGardenRecords a[href="${href}"]`));
  assert.ok(doc.querySelector('#cdAllFortunesSearch'));
  assert.ok(doc.querySelector('[data-yh-guide] img[data-yh-portrait-src="/assets/yeoni/atelier/talking-pig.webp"]:not([src])'));
});
test('today opens directly from both home pages and keeps the catalog under see all', () => {
  const landing = fs.readFileSync('app/components/HomeLandingSections.tsx', 'utf8');
  assert.ok(landing.includes('["오늘의 운세", "/today/"'));
  assert.ok(landing.includes('<Link href="/today/" prefetch={false}><span><strong>오늘의 운세</strong>'));
  for (const selector of ['.gk-home-cats__tile[data-cd-home-category="today"]', '#cdhStart [data-cd-service-id="daily-fortune"]', '#cdhCat-today [data-cd-service-id="today-hub"]']) {
    const link = doc.querySelector(selector);
    assert.equal(link.getAttribute('href'), '/today/', selector);
    assert.equal(link.matches('[data-action],[data-pvw-paid],[data-pvw-free]'), false, selector);
  }
  assert.equal(doc.querySelector('#cdhCat-today .gk-section-head__link').getAttribute('href'), '#cdhCatMore-today');
});
test('former root section fragments remain reachable through the unchanged legacy bridge', () => {
  for(const id of ['homeSignature','homeServices','homeConcerns','homeExample','homeMethods','homeFaq','homeExplore','home-consultation-methods']) assert.equal(doc.querySelectorAll('#'+id).length, 1, id);
});
test('new native entry copy has every supported translation', () => {
  const copy = JSON.parse(fs.readFileSync('lib/i18n/native-home-copy.json','utf8'));
  for(const key of ['꽃돼지 꿀꿀운세','꿀꿀운세 들어가기','사주·타로부터 주제별 운세와 상담을 골라보세요.','궁금한 질문과 상황을 중심으로 깊이 살펴보세요.','마음이 향하는 상담 공간을 골라보세요.','이용권과 상담 기록은 서비스별로 확인해 주세요.']) {
    for(const lang of ['en','ja','zh-CN','zh-TW','vi','hi','es','fr','de','nl','ms']) assert.ok(copy[key]?.[lang], `${key}: ${lang}`);
  }
});
