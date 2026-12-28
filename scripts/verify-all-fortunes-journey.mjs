#!/usr/bin/env node
// 운세를 모아 보는 화면은 둘러보기(/ggulggul/services/) 하나다. 그 여정을 브라우저로 단언한다.
// 옛 딥링크·옛 해시·window.cdOpenAllFortunes() 로 도착 → 동의어 검색 → 빈 상태와 전체 보기 → 고민·주제·보는 방법으로 좁히기 →
// 카드로 떠났다가 뒤로 오면 검색어가 남는다 → 새로고침해도 주소의 상태가 남는다.
// 홈 셸에 남은 모바일 컬렉션 전체 화면은 분류마다 카드가 실제로 보이는지, 유료 타일 상세가 맨 위에 뜨는지 본다.
// 사용: npm run verify:all-fortunes-journey [-- --widths=390,1280]  (dist/ 가 있어야 한다: npm run build)
// /api/* 는 전부 로컬 mock. 결제·생성 요청이 한 건이라도 나가면 실패.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { watchForbiddenRequests } from './design/lib/forbidden-requests.mjs';
import { assertArrivesAtExplore, EXPLORE_CARDS, EXPLORE_PATH, EXPLORE_SEARCH, exploreCardIds, searchExplore, serveShellAndExplore } from './lib/explore-journey.mjs';
import './lib/mock-network-guard.cjs';

const evidence = path.join(process.cwd(), '.tmp', 'service-search');
fs.mkdirSync(evidence, { recursive: true });
const VIEWPORTS = [
  { w: 320, h: 568, mobile: true },
  { w: 375, h: 812, mobile: true },
  { w: 390, h: 844, mobile: true },
  { w: 430, h: 932, mobile: true },
  { w: 768, h: 1024, mobile: true },
  { w: 820, h: 1180, mobile: true },
  { w: 1024, h: 768, mobile: true },
  { w: 1280, h: 900, mobile: false },
  { w: 1440, h: 900, mobile: false },
];
const widthArg = (process.argv.find((a) => a.startsWith('--widths=')) || '').slice(9);
const widths = widthArg.split(',').map(Number).filter(Boolean);
const viewports = widths.length ? VIEWPORTS.filter((v) => widths.includes(v.w)) : VIEWPORTS;
if (!viewports.length) throw new Error('--widths 에 맞는 화면 폭이 없습니다: ' + widthArg);

const { origin, close } = await serveShellAndExplore();
const failures = [];
const fail = (tag, msg) => failures.push(tag + ': ' + msg);
const browser = await chromium.launch();

async function newContext(vp) {
  const context = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, isMobile: vp.mobile, hasTouch: vp.mobile, deviceScaleFactor: 1, locale: 'ko-KR', serviceWorkers: 'block', reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    localStorage.setItem('cd:first-visit:v1:ggulggul:guest', JSON.stringify({ status: 'dismissed', step: 0 }));
    sessionStorage.setItem('cd_signature_consult_session_closed_v1', '1');
    sessionStorage.setItem('cdBootGateShownV1', '1');
  });
  await context.addCookies([{ name: 'cd_cookie_consent', value: 'essential', url: origin }]);
  await context.route('**/*', (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.fulfill({ status: 403, body: 'QA_EXTERNAL_NETWORK_BLOCKED' }));
  return context;
}

/** 떠났다 돌아온 뒤 검색 상태가 되살아날 때까지 기다린다. */
async function restored(page, query, expected) {
  await page.waitForFunction(({ selector, query, cards, count }) => document.querySelector(selector)?.value === query
    && [...document.querySelectorAll('main ' + cards)].filter((node) => node.getClientRects().length).length === count,
  { selector: EXPLORE_SEARCH, query, cards: EXPLORE_CARDS, count: expected.length }, { timeout: 15000 });
  return (await exploreCardIds(page)).join() === expected.join();
}

try {
  // 늦게 오는 스크립트(home-service-finder.js)를 기다리지 않고도 옛 이름으로 둘러보기에 도착한다.
  const early = await newContext({ w: 390, h: 844, mobile: true });
  let releaseFinder;
  const finderReady = new Promise((resolve) => { releaseFinder = resolve; });
  await early.route(/\/js\/core\/home-service-finder\.js/, async (route) => { await finderReady; await route.continue().catch(() => {}); });
  try {
    const page = await early.newPage();
    await page.goto(origin + '/ggulggul/', { waitUntil: 'commit' });
    await page.waitForFunction(() => typeof window.cdOpenAllFortunes === 'function');
    await page.evaluate(() => window.cdOpenAllFortunes());
    await assertArrivesAtExplore(page, 'delayed finder');
    console.log('[all-fortunes] delayed finder: old entry still reaches Explore');
  } finally { releaseFinder(); await early.close(); }

  for (const vp of viewports) {
    const tag = String(vp.w);
    const context = await newContext(vp);
    const page = await context.newPage();
    const watch = watchForbiddenRequests(page);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)));
    try {
      // 1) 옛 주소는 모두 둘러보기에 도착한다. 검색으로 가던 주소는 검색창에 초점이 간다.
      for (const [from, focus] of [['/ggulggul/?action=cdOpenAllFortunes', false], ['/ggulggul/#services', false], ['/ggulggul/#homeConcerns', false], ['/ggulggul/#cdConcernPick', false], ['/ggulggul/#homeFinder', true]]) {
        await page.goto(origin + from, { waitUntil: 'commit', timeout: 60000 });
        await assertArrivesAtExplore(page, tag + ' ' + from);
        if (focus) await page.waitForFunction((selector) => document.activeElement === document.querySelector(selector), EXPLORE_SEARCH, { timeout: 5000 }).catch(() => fail(tag, from + ' did not focus the search box'));
      }
      await page.goto(origin + EXPLORE_PATH, { waitUntil: 'load' });
      await assertArrivesAtExplore(page, tag);
      await page.screenshot({ path: path.join(evidence, tag + '-explore.png') });

      // 2) 동의어: '이직'(직장·진로 표기), '자미'(자미두수), '별자리'(점성술).
      for (const q of ['남친', '여친', '돈', '이직', '재회', '내년', '자미', '별자리', '나크샤트라']) {
        if (!(await searchExplore(page, q)).length) fail(tag, 'synonym query "' + q + '" found nothing');
      }

      // 3) 빈 상태는 대신 볼 운세를 권하고, '전체 보기'가 검색을 지운다.
      const suggestions = await searchExplore(page, '없는운세쿼리zz');
      if (suggestions.length < 1 || suggestions.length > 3) fail(tag, 'empty state suggestions ' + suggestions.length);
      if (!(await page.locator('main h2', { hasText: '아직 없어요' }).isVisible())) fail(tag, 'empty state copy');
      await page.getByRole('button', { name: '전체 보기', exact: true }).click();
      await page.waitForFunction((selector) => document.querySelector(selector).value === '' && !location.search, EXPLORE_SEARCH, { timeout: 5000 }).catch(() => fail(tag, 'reset did not clear the search'));

      // 4) 고민 → 주제 → 보는 방법으로 좁힌다. 고른 것은 주소에 남는다.
      const worry = page.getByRole('group', { name: '고민으로 찾기' }).locator('button').first();
      await worry.click();
      await page.waitForFunction(() => new URLSearchParams(location.search).get('worry') === 'heart');
      if (await worry.getAttribute('aria-pressed') !== 'true') fail(tag, 'worry tile not pressed');
      if (!(await exploreCardIds(page)).length) fail(tag, 'worry tile shows no card');
      const topic = page.getByRole('navigation', { name: '주제' }).locator('button').nth(1);
      await topic.click();
      await page.waitForFunction(() => new URLSearchParams(location.search).has('topic'));
      const inTopic = await exploreCardIds(page);
      if (!inTopic.length) fail(tag, 'topic tab shows no card');
      await page.getByRole('button', { name: /조건|좁히/ }).first().click();
      const methods = page.getByRole('group', { name: '보는 방법' });
      await methods.getByRole('button', { name: /타로/ }).first().click();
      await page.waitForFunction(() => new URLSearchParams(location.search).has('method'));
      await page.keyboard.press('Escape');
      const tarot = await exploreCardIds(page);
      if (!tarot.length || tarot.length >= inTopic.length || !tarot.every((id) => inTopic.includes(id))) fail(tag, 'method narrows the topic ' + tarot.length + '/' + inTopic.length);

      // 5) 가로 넘침 없음.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 1) fail(tag, 'horizontal overflow ' + overflow);

      // 6) 카드로 떠났다가 뒤로 오면, 그리고 새로고침해도 검색어와 결과가 남는다.
      await page.goto(origin + EXPLORE_PATH, { waitUntil: 'load' });
      const found = await searchExplore(page, '오늘');
      const link = page.locator('main ' + EXPLORE_CARDS).first();
      const href = await link.getAttribute('href');
      await context.route(origin + href, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>stub</title><main>stub</main>' }));
      await Promise.all([page.waitForURL((url) => url.pathname !== EXPLORE_PATH, { timeout: 15000, waitUntil: 'commit' }), link.click()]);
      await page.goBack({ waitUntil: 'load' });
      await assertArrivesAtExplore(page, tag + ' back');
      if (!(await restored(page, '오늘', found).catch(() => false))) fail(tag, 'search not restored after back');
      await page.reload({ waitUntil: 'load' });
      if (!(await restored(page, '오늘', found).catch(() => false))) fail(tag, 'search not restored after reload');

      // 7) 홈 셸의 모바일 컬렉션 전체 화면: 분류마다 카드가 실제로 보인다(768px 넘는 터치 태블릿에서 비던 회귀).
      let categories = 0;
      if (vp.mobile) {
        await page.goto(origin + '/ggulggul/', { waitUntil: 'load' });
        await page.waitForFunction(() => window.cdMobileCollectionFullscreen && !document.documentElement.classList.contains('cd-boot-gate'), null, { timeout: 20000 });
        if (await page.evaluate(() => window.cdMobileCollectionFullscreen.isOpen())) fail(tag, 'home opened a collection by itself');
        await page.evaluate(() => window.cdMobileCollectionFullscreen.open('tarotCollection'));
        await page.locator('#cdMobileCollectionChromeBar.is-open').waitFor({ timeout: 10000 });
        const ids = await page.locator('#cdMobileCollectionChromeBar [data-collection-id]').evaluateAll((nodes) => nodes.map((node) => node.dataset.collectionId));
        categories = ids.length;
        if (ids.length < 8) fail(tag, 'collection tabs ' + ids.length);
        for (const id of ids) {
          await page.locator('#cdMobileCollectionChromeBar [data-collection-id="' + id + '"]').click();
          const visible = await page.waitForFunction((id) => {
            const node = document.getElementById(id), box = node.getBoundingClientRect();
            const cards = [...node.querySelectorAll('.tarot-tile,.prem-card,.feature-card,.moon-preview-card,.lifebook-tile,.lovebible-tile,.lovesim-tile,.sibyl-entry-tile')];
            return box.left >= -1 && box.top >= 0 && box.width >= innerWidth - 2 && box.height > innerHeight / 2
              && cards.some((card) => card.getClientRects().length && getComputedStyle(card).visibility === 'visible');
          }, id, { timeout: 2500 }).then(() => true).catch(() => false);
          if (!visible) fail(tag, 'category ' + id + ' has no visible card surface');
          if (await page.locator('#cdMobileCollectionChromeBar [data-collection-id="' + id + '"][aria-current="page"]').count() !== 1) fail(tag, 'category ' + id + ' selected tab mismatch');
          if (id === 'animalCollection' || id === 'cosmicCollection') {
            await page.waitForFunction((id) => {
              const node = document.getElementById(id), first = node.querySelector('.tarot-tile,.prem-card');
              const images = [...node.querySelectorAll('img')].filter((image) => { const rect = image.getBoundingClientRect(); return rect.width > 0 && rect.top < innerHeight && rect.bottom > 0; });
              return first && Number(getComputedStyle(first).opacity) >= 0.99 && images.every((image) => image.complete);
            }, id, { timeout: 10000 });
            await page.screenshot({ path: path.join(evidence, tag + '-' + id + '.png') });
          }
        }

        // 8) 유료 타일은 상세 시트를 맨 위에 열고, 뒤로가기는 상세부터 닫는다.
        await page.evaluate(() => window.cdMobileCollectionFullscreen.open('tarotCollection'));
        const paid = page.locator('#tarotCollection [data-coin-cost]:not([data-coin-cost="0"]):visible').first();
        if (!(await paid.waitFor({ timeout: 10000 }).then(() => true).catch(() => false))) fail(tag, 'no paid collection tile to open');
        else {
          await paid.scrollIntoViewIfNeeded();
          await paid.click();
          const onTop = await page.waitForFunction(() => Boolean(document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('#tilePvwOverlay')), null, { timeout: 8000 }).then(() => true).catch(() => false);
          if (!onTop) fail(tag, 'paid tile detail not on top');
          await page.goBack();
          const closed = await page.waitForFunction(() => !document.getElementById('tilePvwOverlay')?.classList.contains('pvw-open') && location.pathname === '/ggulggul/', null, { timeout: 5000 }).then(() => true).catch(() => false);
          if (!closed) fail(tag, 'back must close the detail first');
        }
      }

      if (watch.forbidden.length) fail(tag, 'forbidden requests ' + JSON.stringify(watch.forbidden));
      if (errors.length) fail(tag, 'page errors ' + JSON.stringify(errors.slice(0, 3)));
      console.log('[all-fortunes] ' + tag + ': topic ' + inTopic.length + ', topic+tarot ' + tarot.length + ', search ' + found.length + ', collections ' + categories + ', api ' + watch.seen.length);
    } catch (error) {
      fail(tag, 'stopped at ' + page.url().replace(origin, '') + ': ' + String(error.message).split('\n')[0]);
      await page.screenshot({ path: path.join(evidence, tag + '-failure.png') }).catch(() => {});
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await close();
}

if (failures.length) {
  console.error('[all-fortunes] FAIL ' + failures.length);
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
}
console.log('[all-fortunes] OK ' + viewports.length + ' viewports');
