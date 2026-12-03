import './lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { FEATURE_KEY_PRICE_TABLE } from '../worker/lib/paid-feature-registry.js';

// Without an explicit base, serve the tracked public/ build on a free port (CI guards job).
let server;
if (!process.env.CONSULTATION_TEST_BASE) {
  const root = resolve('public');
  server = createServer(async (req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = resolve(root, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    if (!file.startsWith(root + sep)) { res.writeHead(403); res.end(); return; }
    try {
      const data = await readFile(file);
      res.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' })[extname(file)] || 'application/octet-stream');
      res.end(data);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
}
const base = process.env.CONSULTATION_TEST_BASE || `http://127.0.0.1:${server.address().port}`;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname), 'mock localhost only');
const output = 'build-cache/detail-first-entry';
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  for (const width of [360, 390, 430, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 900 },
      isMobile: width < 500, hasTouch: width < 500, reducedMotion: 'reduce', serviceWorkers: 'block' });
    // A returning guest has already chosen essential cookies and dismissed the
    // tour. Close the consultation popup through its real control; no private
    // popup storage key is injected into the fixture.
    await context.addCookies([{ name: 'cd_cookie_consent', value: 'essential', url: base }]);
    await context.addInitScript(() => {
      localStorage.setItem('cd:first-visit:v1:ggulggul:guest', JSON.stringify({ status: 'dismissed', step: 0 }));
    });
    const paid = [], errors = [];
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.pathname.startsWith('/api/')) {
        if (/(generate|prepare|purchase|payment|checkout|confirm)/i.test(url.pathname)) paid.push(url.pathname);
        const headers = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Credentials': 'true' };
        if (url.pathname === '/api/billing/features') return route.fulfill({ headers, json: { ok: true,
          legacyFeatureTable: Object.entries(FEATURE_KEY_PRICE_TABLE).map(([featureKey, value]) => ({ featureKey, ...value })) } });
        return route.fulfill({ headers, status: 401, json: { ok: false, authenticated: false } });
      }
      if (url.origin !== base) return route.fulfill({ status: 403, body: 'QA_EXTERNAL_NETWORK_BLOCKED' });
      if (/^\/(?:feature-details|images)\/[a-zA-Z0-9/_-]+\.webp$/.test(url.pathname)) {
        return route.fulfill({ contentType: 'image/webp', body: await readFile(`public${url.pathname}`) });
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/ggulggul/', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForLoadState('load');
    const consultationPopup = page.locator('#cdSignatureConsultPopup');
    await expect(consultationPopup).toBeHidden();
    await page.locator('[data-signature-open]').click();
    await expect(consultationPopup).toBeVisible({ timeout: 30000 });
    await consultationPopup.locator('[data-signature-letter-close]').click();
    await expect(consultationPopup).not.toBeVisible();
    // 대표 상담은 고정 비교 카드와 고민 필터를 사용한다. 사라진 슬라이드
    // 레일 대신 실제 진입 영역과 기존 여섯 유료 서비스의 보존을 검증한다.
    await expect(page.locator('#cdSignatureConsult')).toBeVisible();
    const comparison = page.locator('details').filter({ has: page.locator('#cdSigGrid') });
    await expect(page.locator('[data-picker-featured]')).toHaveCount(4);
    await expect(page.locator('[data-picker-featured] a[href="/heukwol/"]')).toHaveCount(1);
    const concernTab = page.locator('[data-deck-mode="concern"]');
    await concernTab.click();
    await expect(comparison).toHaveJSProperty('open', true);
    await expect(page.locator('#cdSigGrid.cd-picker-grid')).toBeVisible();
    await expect(page.locator('[data-yh-concern]')).toHaveCount(6);
    await expect(page.locator('a[href="/ggulggul/#homeStoryTitle"]')).toHaveCount(1);
    const signatureCards = page.locator('#cdSignatureConsult :is([data-picker-featured], [data-picker-card]) > a[data-cd-service-id][data-pvw-paid]');
    await expect(signatureCards).toHaveCount(6);
    const signatureDestinations = await signatureCards.evaluateAll(cards => cards.map(card => ({
      id: card.getAttribute('data-cd-service-id'),
      path: new URL(card.href).pathname,
    })));
    assert.equal(new Set(signatureDestinations.map(card => card.id)).size, 6, 'signature service ids must stay unique');
    assert.deepEqual(signatureDestinations.map(card => card.id).sort(),
      ['fortune-tea-house', 'life-book-ai', 'love-secret-ai', 'master-love-codex', 'neo-operation-room', 'new-year-ai'],
      'the six original paid detail entries remain reachable through the comparison picker');
    assert.equal(new Set(signatureDestinations.map(card => card.path)).size, 6, 'signature cards must keep distinct service destinations');
    assert.ok(signatureDestinations.every(card => /^\/[a-z0-9-]+\/$/.test(card.path)),
      `signature cards must link directly to service routes: ${JSON.stringify(signatureDestinations)}`);
    const cards = page.locator('a[data-cd-service-id][data-pvw-paid]');
    const count = await cards.count();
    assert.ok(count >= 4);
    for (let i = 0; i < count; i++) {
      const card = cards.nth(i);
      const id = await card.getAttribute('data-cd-service-id');
      const href = await card.getAttribute('href');
      if (await card.evaluate(element => !!element.closest('.yh-more-consults, [data-picker-featured]'))) {
        if (await concernTab.getAttribute('aria-selected') !== 'true') await concernTab.click();
      }
      const disclosure = card.locator('xpath=ancestor::details[1]');
      if (await disclosure.count() && !await disclosure.evaluate(element => element.open)) {
        await disclosure.locator('summary').first().click();
      }
      // Returning from a service resets the compact picker. Use its actual
      // controls to expose every retained paid card before exercising details.
      if (await card.locator('xpath=ancestor::*[@data-picker-card][1]').count()) {
        await page.locator('[data-yh-concern="all"]').click();
        const more = page.locator('[data-picker-more]');
        if (await more.getAttribute('aria-expanded') === 'false') await more.click();
        await expect(card).toBeVisible();
      }
      const featured = card.locator('xpath=ancestor::*[@data-picker-featured][1]');
      if (await featured.count()) {
        const title = (await featured.locator('h3').textContent()).trim();
        await page.locator('[data-deck-choice]').selectOption({ label: title });
        await expect(card).toBeVisible();
      }
      await card.scrollIntoViewIfNeeded();
      await card.click();
      const dialog = page.locator('#tilePvwOverlay');
      await expect(dialog.locator('.featureVisualDetail')).toBeVisible({ timeout: 30000 });
      await expect.poll(() => dialog.locator('.featureVisualDetail img').evaluateAll(images => images.filter(img => {
        const rect = img.getBoundingClientRect();
        return img.checkVisibility() && rect.width > 0 && rect.height > 0 && rect.top < innerHeight && rect.bottom > 0;
      }).every(img => img.complete && img.naturalWidth > 0)), { timeout: 15000 }).toBe(true).catch(async error => {
        console.error(id, await dialog.locator('.featureVisualDetail img').evaluateAll(images => images.slice(0, 2).map(img => ({ src: img.src, currentSrc: img.currentSrc, complete: img.complete, width: img.naturalWidth }))));
        console.error(await page.evaluate(async () => {
          const img = document.querySelector('.featureVisualDetail img');
          const host = document.querySelector('[data-feature-visual-host]');
          await new Promise(resolve => setTimeout(resolve, 1000));
          return { imgConnected: img?.isConnected, hostConnected: host?.isConnected, price: document.querySelector('#tilePvwCost')?.textContent, image: img?.outerHTML };
        }));
        throw error;
      });
      assert.equal(new URL(page.url()).pathname, '/ggulggul/', 'card must stay on home until CTA');
      assert.deepEqual(paid, [], 'reading detail must not start paid work');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: `${output}/${id}-${width}.png` });
      await page.locator('#tilePvwClose').click();
      await expect(dialog).not.toBeVisible();
      await expect(card).toBeFocused();
      // Observe the unchanged launch destination without running a paid service.
      // The destination response is a mock; this verifies navigation, not service internals.
      await context.route(base + href, route => route.fulfill({ contentType: 'text/html', body: '<main>Mock service input</main>' }));
      await card.click();
      await expect(dialog.locator('.featureVisualDetail')).toBeVisible();
      await dialog.locator('.fortuneAction button').first().click();
      await page.waitForURL(base + href);
      assert.deepEqual(paid, [], 'CTA navigation must not initiate a charge');
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('#tilePvwOverlay.pvw-open')).toHaveCount(0);
      await expect(consultationPopup).not.toBeVisible();
      console.log(`PASS ${id} ${width}px: detail, close/focus, CTA ${href}, back, no paid calls`);
    }
    if (width === 390) {
      await page.goto(base + '/ggulggul/', {waitUntil: 'load'});
      const shelf = page.locator('[data-featured-carousel]');
      const active = shelf.locator('.yh-featured-grid > article:visible');
      const count = shelf.locator('[data-slide-count]');
      await expect(shelf.locator('[data-deck-mode="featured"]')).toHaveAttribute('aria-selected', 'true');
      await expect(active).toHaveCount(1);
      await expect(count).toHaveText('1 / 12');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.clock.install();
      await shelf.locator('[data-deck-choice]').selectOption('10');
      await shelf.locator('[data-slide-play]').tap();
      await page.clock.fastForward(7000);
      await expect(count).toHaveText('12 / 12');
      await page.clock.fastForward(14000);
      await expect(count).toHaveText('12 / 12');
      await expect(shelf.locator('.deck-back')).toBeHidden();
      await shelf.getByRole('button', {name:'오늘 우주의 기운으로 운세 열어보기', exact:true}).tap();
      await expect(shelf.locator('.deck-back')).toBeVisible();
      await expect(active).toHaveAttribute('data-moonlit-draw', '');
      await expect(shelf.locator('.deck-back')).toBeHidden({ timeout: 5000 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await shelf.locator('[data-deck-mode="fortune"]').tap();
      const cover = shelf.locator('[data-deck-basic="saju"] .basic-fortune-cover');
      await expect(cover).toHaveAttribute('data-action', 'cdOneStepFreeSajuEntry');
      await expect(cover.locator('img')).toHaveJSProperty('complete', true);
      await cover.scrollIntoViewIfNeeded();
      await shelf.screenshot({path: output + '/saju-duo-390.png'});
      await cover.locator('img').tap();
      await expect(page.locator('#destinyCardForm')).toBeVisible({timeout: 15000});
      await expect(page.locator('#tilePvwOverlay.pvw-open')).toHaveCount(0);
      await page.screenshot({path: output + '/saju-input-390.png'});
      assert.deepEqual(paid, [], 'saju entry must not start paid work');
      console.log('PASS mobile: one pass, manual moonlit draw, duo illustration opens real saju input');
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally { await browser.close(); server?.close(); }
