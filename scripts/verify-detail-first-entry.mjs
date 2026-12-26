import './lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { FEATURE_KEY_PRICE_TABLE } from '../worker/lib/paid-feature-registry.js';
import { HOME_CATEGORIES } from '../lib/marketing/home-categories.mjs';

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
    // 2026-12-11 6단계(설계 C): 고민별 비교('고민별 상담 더 살펴보기' details)는 카탈로그(모든 운세) 결과 아래로 옮겼다.
    // 탭은 홈 카테고리 + '전체'. 카탈로그를 먼저 열고 접힘을 연다.
    const openComparison = async () => {
      if (!await comparison.isVisible()) await page.evaluate(() => window.cdOpenAllFortunes());
      await comparison.waitFor({ state: 'visible' });
      if (!await comparison.evaluate(element => element.open)) await comparison.locator('summary').first().click();
      await expect(comparison).toHaveJSProperty('open', true);
    };
    await openComparison();
    await expect(page.locator('#cdSigGrid.cd-picker-grid')).toBeVisible();
    await expect(page.locator('[data-yh-concern]')).toHaveCount(HOME_CATEGORIES.length + 1);
    // FLOW_V2(50eb7fb9db)가 하단 탭의 웹툰 링크를 상담·오늘의 운세·보관함 탭으로 바꿨다. 홈 진입 화면·상담 상세·
    // 영냥이 등은 여전히 /ggulggul/#homeStoryTitle 로 들어오므로, 그 도착점인 웹툰 서가 제목이 한 번만 있어야 한다.
    const stories=page.locator('a.yh-story-door[href="#homeStoryTitle"]');
    await expect(stories).toHaveCount(1);
    await expect(page.locator('#homeStoryTitle')).toHaveCount(1);
    assert.equal(await stories.evaluate(a => new URL(a.href).pathname), '/ggulggul/');
    const signatureCards = page.locator(':is(#cdSignatureConsult, #cdAllFortunesRoot .yh-more-consults) :is([data-picker-featured], [data-picker-card]) > a[data-cd-service-id][data-pvw-paid]');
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
    // 카탈로그 결과 카드(#cdAllFortunesResults)는 카탈로그를 열 때 그려져 순서가 바뀌므로 이 반복에서 뺀다(카탈로그 상세 진입은 verify-all-fortunes-journey 몫).
    const cards = page.locator('a[data-cd-service-id][data-pvw-paid]:not(#cdAllFortunesResults a)');
    const count = await cards.count();
    assert.ok(count >= 4);
    for (let i = 0; i < count; i++) {
      const card = cards.nth(i);
      const id = await card.getAttribute('data-cd-service-id');
      const href = await card.getAttribute('href');
      if (await card.evaluate(element => !!element.closest('.yh-more-consults'))) await openComparison();
      // 홈 카드는 카탈로그(모바일 전체 화면 패널·데스크톱 시트)에 가려지므로 실제 닫기 경로로 먼저 닫는다.
      else await page.evaluate(() => {
        const overlay = window.cdMobileCollectionFullscreen;
        if (overlay?.isOpen?.()) overlay.close();
        if (document.getElementById('cdAllFortunes')?.open) window.CodeDestinyShellSheet?.close?.('cdAllFortunes');
      });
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
      // 운세 고르기 그리드에 덧붙인 카드는 "운세 더 보기"를 눌러야 보인다(#flowV2HomeMore). 실제 버튼으로 연다.
      if (await card.evaluate(element => !!element.closest('#flowV2HomeMore[hidden]'))) {
        await page.locator('#flowV2Home [data-flow-v2-filter="all"]').click();
        const moreGrid = page.locator('#flowV2Home [data-flow-v2-more]');
        if (await moreGrid.isVisible()) await moreGrid.click();
        await expect(card).toBeVisible();
      }
      // 사주 가디언은 입장이 무료이고 잠금 해제를 페이지 안에서 받는다(index.html 의 openSajuGuardianPage 분기) — 상세 시트 없이
      // 바로 들어가는 기존 동작이다. 이 카드는 목적지(액션은 끝 슬래시 없이 보낸다)와 무과금만 확인한다.
      if (['openSajuGuardianPage', 'openSajuAnimalPage'].includes(await card.getAttribute('data-action'))) {
        const direct = url => [href, href.replace(/\/$/, '')].includes(new URL(String(url)).pathname);
        await context.route(direct, route => route.fulfill({ contentType: 'text/html', body: '<main>Mock service input</main>' }));
        await card.scrollIntoViewIfNeeded();
        await card.click();
        await page.waitForURL(direct);
        assert.deepEqual(paid, [], 'direct entry must not initiate a charge');
        await page.goBack({ waitUntil: 'domcontentloaded' });
        console.log(`PASS ${id} ${width}px: direct entry ${href}, back, no paid calls`);
        continue;
      }
      await card.scrollIntoViewIfNeeded();
      await card.click();
      const dialog = page.locator('#tilePvwOverlay');
      // 그림 상세(feature-details/<id>.json)가 없는 유료 항목은 같은 시트의 글 상세를 연다(카탈로그 카드와 같은 동작).
      // 2026-12-11 홈 재구성으로 카테고리 섹션의 유료 카드(예: neo-consultation)도 이 반복에 들어온다.
      const visual = existsSync(`public/feature-details/${id}.json`);
      if (!visual) {
        await expect(page.locator('#tilePvwOverlay.pvw-open')).toBeVisible({ timeout: 30000 });
        await expect(dialog.locator('#tilePvwCtaBtn')).toBeVisible();
      } else {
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
      }
      assert.equal(new URL(page.url()).pathname, '/ggulggul/', 'card must stay on home until CTA');
      assert.deepEqual(paid, [], 'reading detail must not start paid work');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: `${output}/${id}-${width}.png` });
      await page.locator('#tilePvwClose').click();
      await expect(dialog).not.toBeVisible();
      // 데스크톱 카탈로그 시트는 카드로 들어갈 때 닫힌다(기존 시트 동작) — 그 안의 고민별 접힘 카드는 초점 대신 시트를 다시 연다.
      if (width >= 500 && await card.evaluate(element => !!element.closest('#cdAllFortunesRoot'))) await openComparison();
      else await expect(card).toBeFocused();
      // Observe the unchanged launch destination without running a paid service.
      // The destination response is a mock; this verifies navigation, not service internals.
      await context.route(base + href, route => route.fulfill({ contentType: 'text/html', body: '<main>Mock service input</main>' }));
      await card.click();
      if (visual) {
        await expect(dialog.locator('.featureVisualDetail')).toBeVisible();
        await dialog.locator('.fortuneAction button').first().click();
      } else {
        await expect(dialog.locator('#tilePvwCtaBtn')).toBeEnabled({ timeout: 15000 });
        await dialog.locator('#tilePvwCtaBtn').click();
      }
      await page.waitForURL(base + href);
      assert.deepEqual(paid, [], 'CTA navigation must not initiate a charge');
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('#tilePvwOverlay.pvw-open')).toHaveCount(0);
      await expect(consultationPopup).not.toBeVisible();
      console.log(`PASS ${id} ${width}px: detail, close/focus, CTA ${href}, back, no paid calls`);
    }
    if (width === 390) {
      // 2026-12-11 홈 재구성(설계 B): 예전 대표 상담 카드 덱(12장 넘김·카드 한장 열기·운세별 덱)은 없어졌다.
      // 대표 상담은 4장 레일이고, 무료 사주 입력은 '무료로 바로 시작' 레일의 사주 카드가 연다.
      await page.goto(base + '/ggulggul/', {waitUntil: 'load'});
      await expect(page.locator('#cdSignatureConsult .yh-featured-grid > article')).toHaveCount(4);
      const cover = page.locator('#cdhStart a.gk-card[data-cd-service-id="saju"]');
      await expect(cover).toHaveAttribute('data-action', 'cdOneStepFreeSajuEntry');
      await cover.scrollIntoViewIfNeeded();
      await page.locator('#cdhStart').screenshot({path: output + '/saju-start-390.png'});
      await cover.tap();
      await expect(page.locator('#destinyCardForm')).toBeVisible({timeout: 15000});
      await expect(page.locator('#tilePvwOverlay.pvw-open')).toHaveCount(0);
      await page.screenshot({path: output + '/saju-input-390.png'});
      assert.deepEqual(paid, [], 'saju entry must not start paid work');
      console.log('PASS mobile: four featured consultations, free saju start card opens real saju input');
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally { await browser.close(); server?.close(); }
