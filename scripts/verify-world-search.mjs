import './lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, expect } from '@playwright/test';
import { EXPLORE_CARDS, EXPLORE_PATH, EXPLORE_SEARCH, assertArrivesAtExplore, exploreCardIds, exploreCardSelector, searchExplore, serveShellAndExplore } from './lib/explore-journey.mjs';

// 운세를 찾아보는 화면은 둘러보기(/ggulggul/services/) 하나다. 홈에서 들어가 고민·검색·카드까지 실제로 눌러 본다.
// API 는 전부 로컬 대역이고 바깥 네트워크는 막는다.
const output = path.join(process.cwd(), 'build-cache/world-search');
await mkdir(output, { recursive: true });
const server = await serveShellAndExplore();
const browser = await chromium.launch();
const results = [];
try {
  for (const width of [360, 390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 960 }, isMobile: width < 500, hasTouch: width < 500, serviceWorkers: 'block', reducedMotion: 'reduce', locale: 'ko-KR' });
    const page = await context.newPage();
    const paid = [], errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== server.origin) return route.fulfill({ status: 403, body: 'QA_EXTERNAL_NETWORK_BLOCKED' });
      if (url.pathname.startsWith('/api/') && /(?:generate|prepare|purchase|payment|checkout|confirm)/i.test(url.pathname)) paid.push(url.pathname);
      return route.continue();
    });
    const checkOverflow = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'page overflow');
    const shot = (name) => page.screenshot({ path: path.join(output, `${width}-${name}.png`) });
    try {
      await page.goto(`${server.origin}/ggulggul/`, { waitUntil: 'load' });
      await page.waitForFunction(() => !document.documentElement.classList.contains('cd-boot-gate') && typeof window.cdOpenAllFortunes === 'function', null, { timeout: 20000 });
      await page.evaluate(() => window.cdOpenAllFortunes({ search: true }));
      await assertArrivesAtExplore(page, `${width}px`);
      const input = page.locator(EXPLORE_SEARCH);
      await expect(input).toBeFocused();
      await page.goto(server.origin + EXPLORE_PATH, { waitUntil: 'load' });
      await assertArrivesAtExplore(page, `${width}px`);

      const worries = page.locator('main [role="group"][aria-label="고민으로 찾기"] button[aria-pressed]');
      await expect(worries).toHaveCount(8);
      const worry = worries.first();
      await worry.locator('img[src*="/images/explore/worries/"]').evaluate((image) => image.decode());
      await checkOverflow();
      await shot('explore');

      // 누르는 높이는 44px 이상. 글자 탭의 폭은 글자 수를 따르므로 24px 이상이면 된다. 검색칸은 테두리가 있는 바깥 칸으로 잰다.
      const small = await page.locator('main button:visible, main input[type="search"]:visible, main a[data-explore-service]:visible').evaluateAll((nodes) => nodes.map((node) => {
        const box = (node.closest('form[role="search"]') || node).getBoundingClientRect();
        return { text: (node.getAttribute('aria-label') || node.textContent || node.getAttribute('type') || '').trim().slice(0, 30), width: Math.round(box.width), height: Math.round(box.height) };
      }).filter((box) => box.width < 24 || box.height < 44));
      assert.deepEqual(small, [], 'touch targets must be at least 44px tall');

      await worry.focus();
      await page.keyboard.press('Enter');
      await expect(worry).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => new URL(page.url()).searchParams.get('worry')).toBeTruthy();
      assert.ok((await exploreCardIds(page)).length > 0, 'a worry shows cards');
      await shot('worry');

      await page.goto(server.origin + EXPLORE_PATH, { waitUntil: 'load' });
      await assertArrivesAtExplore(page, `${width}px`);
      const ids = await searchExplore(page, '연애비책');
      assert.ok(ids.includes('love-now'), `연애비책 finds love-now: ${ids}`);
      const card = page.locator(`main ${exploreCardSelector('love-now')}`).filter({ visible: true }).first();
      await card.scrollIntoViewIfNeeded();
      await card.locator('img').first().evaluate((image) => image.decode());
      await shot('results');

      // 모바일은 두 칸, 넓은 화면은 네 칸. 긴 제목이 들어와도 화면이 옆으로 밀리지 않는다.
      await page.goto(server.origin + EXPLORE_PATH + '?topic=love', { waitUntil: 'load' });
      await assertArrivesAtExplore(page, `${width}px`);
      const columns = await page.locator('main').evaluate((main) => {
        const cards = [...main.querySelectorAll('a[data-explore-service]')].filter((node) => node.getClientRects().length);
        const tops = cards.map((node) => Math.round(node.getBoundingClientRect().top));
        return Math.max(...[...new Set(tops)].map((top) => tops.filter((value) => value === top).length));
      });
      assert.equal(columns, width < 900 ? 2 : 4, 'card columns');
      const title = page.locator(`main ${EXPLORE_CARDS}`).filter({ visible: true }).first();
      await title.evaluate((node) => {
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, (text) => (text.textContent.trim().length > 1 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP));
        walker.nextNode().textContent = '아주 긴 한글 제목으로 나의 삶과 인연의 흐름을 천천히 살펴보는 운세 상담';
      });
      await checkOverflow();

      // 영어는 같은 화면을 영어 문구로 보여 준다.
      await page.evaluate(() => localStorage.setItem('cd_lang', 'en'));
      await page.goto(server.origin + EXPLORE_PATH + '?topic=love', { waitUntil: 'load' });
      await expect(page.locator('main h1')).toHaveText('Explore');
      await expect(input).toHaveAccessibleName('Find a reading');
      await checkOverflow();
      await page.evaluate(() => localStorage.setItem('cd_lang', 'ko'));
      await page.goto(server.origin + EXPLORE_PATH + '?topic=love', { waitUntil: 'load' });
      await assertArrivesAtExplore(page, `${width}px`);

      const target = page.locator(`main ${EXPLORE_CARDS}`).filter({ visible: true }).first();
      const href = new URL(await target.getAttribute('href'), server.origin);
      await target.focus();
      await page.keyboard.press('Enter');
      await page.waitForURL((url) => url.pathname === href.pathname, { timeout: 15000 });
      assert.deepEqual(paid, [], 'browsing must not start paid work');
      assert.deepEqual(errors, [], 'no page errors');
      console.log(`PASS ${width}: home entry, worry, search, columns, long title, keyboard, no paid request`);

      results.push({ width, passed: true, errors });
    } catch (error) {
      await shot('failure');
      console.error(JSON.stringify({ width, url: page.url(), errors }));
      throw error;
    } finally { await context.close(); }
  }
} finally {
  await browser.close();
  await server.close();
  await writeFile(path.join(output, 'results.json'), JSON.stringify(results, null, 2) + '\n');
}
