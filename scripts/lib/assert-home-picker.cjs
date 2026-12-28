const assert = require('node:assert/strict');
// 2026-12-11 설계 C(6단계): 고민별 비교(picker)는 카탈로그(모든 운세, #cdAllFortunesRoot) 결과 아래 접힘 안에 있다.
// 카탈로그를 열고 접힘을 연 뒤 재고, 끝나면 접힘·카탈로그를 닫는다.
// 고민 탭 = 카테고리 7개(lib/marketing/home-categories.mjs) + 전체.
module.exports = async function assertHomePicker(page) {
  const { HOME_CATEGORIES } = await import('../../lib/marketing/home-categories.mjs');
  assert.equal(await page.locator('#cdSignatureConsult').count(), 1, 'one consultation entry');
  assert.equal(await page.locator('.yh-choices,.cd-concern__cards').count(), 0, 'no duplicate concern selectors');
  const fold = page.locator('.yh-more-consults');
  assert.equal(await fold.evaluate(node => !!node.closest('#cdAllFortunesRoot')), true, 'concern comparison lives in the catalog');
  const catalogWasOpen = await fold.isVisible();
  if (!catalogWasOpen) await page.evaluate(() => window.cdOpenAllFortunes());
  await fold.waitFor({ state: 'visible' });
  const wasOpen = await fold.evaluate(node => node.open);
  if (!wasOpen) await fold.locator(':scope > summary').click();
  assert.equal(await page.locator('[data-yh-concern]').count(), HOME_CATEGORIES.length + 1, 'every category and all');
  const cards = page.locator('[data-picker-card]:visible');
  assert.equal(await cards.count(), 3, 'three cards initially');
  for (const group of await page.locator('[data-yh-concern]').all()) {
    await group.click();
    assert.equal(await group.getAttribute('aria-pressed'), 'true');
    assert.ok(await cards.count() > 0 && await cards.count() <= 3, 'each concern has compact results');
  }
  const more = page.locator('[data-picker-more]');
  await more.click();
  assert.ok(await cards.count() > 3, 'more exposes all retained services');
  assert.equal(await more.getAttribute('aria-expanded'), 'true');
  const ids = await page.locator('.cd-picker-main').evaluateAll(nodes => nodes.map(node=>node.dataset.cdPriceKey || node.dataset.pickerServiceId));
  assert.equal(new Set(ids).size, ids.length, 'no repeated service card');
  // 'future' 질문 주제에는 8e3c5fe41a 이전부터 카드가 하나도 없다(질문 상품 어디에도 future 토픽이 없음 — 후속 과제로 보고).
  // 예외는 양방향으로 문다: 카드가 생기면 이 예외를 지워야 통과한다.
  const KNOWN_EMPTY_TOPICS = new Set(['future']);
  await page.locator('[data-yh-concern="all"]').click();
  for (const topic of await page.locator('[data-picker-topic]:not([data-picker-topic="all"])').all()) {
    await topic.click();
    assert.equal(await topic.getAttribute('aria-pressed'), 'true');
    const id = await topic.getAttribute('data-picker-topic');
    if (KNOWN_EMPTY_TOPICS.has(id)) assert.equal(await cards.count(), 0, `${id} gained cards: remove it from KNOWN_EMPTY_TOPICS`);
    else assert.ok(await cards.count() > 0, `question category ${id} remains reachable`);
  }
  await page.locator('[data-yh-concern="love"]').click();
  const selected = page.locator('[data-yh-concern="love"]');
  await selected.focus(); await selected.press('ArrowRight');
  const next = await page.locator('[data-yh-concern]').evaluateAll(nodes => nodes[nodes.findIndex(node => node.dataset.yhConcern === 'love') + 1].dataset.yhConcern);
  assert.equal(await page.locator(`[data-yh-concern="${next}"]`).getAttribute('aria-pressed'), 'true', 'arrow key selects next concern');
  await page.locator('[data-yh-concern="love"]').click();
  if (!wasOpen) await fold.locator(':scope > summary').click();
  if (!catalogWasOpen) {
    await page.keyboard.press('Escape');
    await fold.waitFor({ state: 'hidden' });
  }
  assert.equal(await page.locator('#cdhFreePromo').isVisible(), true, 'free garden visible on every width');
  assert.ok(await page.locator('#cdhFreePromo').evaluate(n=>Boolean(n.compareDocumentPosition(document.querySelector('#cdSignatureConsult')) & Node.DOCUMENT_POSITION_FOLLOWING)), 'free comes before consultation');
  assert.equal(await page.locator('[data-sig-next],[data-sig-pause]').count(), 0, 'comparison stays still');
};
