const assert = require('node:assert/strict');
// 홈에는 대표 상담 한 곳과 고민 타일만 있고, 운세를 모아 보는 화면은 둘러보기(/ggulggul/services/) 하나다.
// 고민별 비교·전체 목록이 홈으로 되돌아오면 여기서 실패한다.
module.exports = async function assertHomePicker(page) {
  const { WORRY_IDS } = await import('../../lib/marketing/explore-view.mjs');
  assert.equal(await page.locator('#cdSignatureConsult').count(), 1, 'one consultation entry');
  assert.equal(await page.locator('.yh-choices,.cd-concern__cards,.yh-more-consults,[data-yh-concern],[data-picker-card],#cdAllFortunesRoot').count(), 0, 'no concern picker or catalog on home');
  const tiles = page.locator('#homeExplore .gk-home-worries__tile');
  assert.deepEqual(await tiles.evaluateAll(nodes => nodes.map(node => node.getAttribute('href'))), WORRY_IDS.map(id => '/ggulggul/services/?worry=' + id), 'every worry tile opens Explore');
  for (const tile of await tiles.all()) assert.equal(await tile.isVisible(), true, 'worry tile visible');
  const all = page.locator('#homeExplore .gk-home-worries__all');
  assert.equal(await all.isVisible(), true, 'explore-all link visible');
  assert.equal(await all.getAttribute('href'), '/ggulggul/services/', 'explore-all opens Explore');
  assert.equal(await page.locator('#cdhFreePromo').isVisible(), true, 'free garden visible on every width');
  assert.ok(await page.locator('#cdSignatureConsult').evaluate(n=>Boolean(n.compareDocumentPosition(document.querySelector('#cdhFreePromo')) & Node.DOCUMENT_POSITION_FOLLOWING)), 'consultation comes before free');
  assert.equal(await page.locator('[data-moon-slot] [data-signature-letter-slide]:visible').count(), 1, 'one letter is visible inline');
};
