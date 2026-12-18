// Local-only visual and interaction verification for the rebuilt home (2026-12-11 설계 B, docs/handoff/ggulggul-ux-reorg-2026-12-11.md).
// 홈 흐름: 히어로(유일한 금색 CTA "무료로 내 사주 보기") → 카테고리 8칸 → 오늘·무료 레일 → 내 공간 → 대표 상담 레일 → 카테고리별 섹션 → 이야기(웹툰·달빛·뮤직비디오) → 후기·안내·이용권 → 푸터.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const assertHomePicker = require('../lib/assert-home-picker.cjs');
const origin = process.env.HOME_UI_ORIGIN || 'http://127.0.0.1:4180';
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw new Error('Local mock origin required');
const out = path.resolve('build-cache/home-ui');
fs.mkdirSync(out, { recursive: true });
const loadCategories = import('../../lib/marketing/home-categories.mjs');
const loadHome = import('../../lib/marketing/yehwa-home.mjs');

function luminance(rgb) {
  const values = String(rgb).match(/[\d.]+/g).slice(0, 3).map((value) => {
    const channel = Number(value) / 255;
    return channel <= .03928 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  return .2126 * values[0] + .7152 * values[1] + .0722 * values[2];
}
function contrast(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}

// 첫 방문에 보여야 하는 것은 이것뿐이다. 접힌 곳(details)에 들어가 있으면 안 된다.
async function assertEssentials(page, label) {
  assert.equal(await page.locator('a[href="/mini-games/"], a[href="/saju/love-simulation/"], a[href*="secret-house_real"]').count(), 0, label + ': paused content has no home entry');
  const essentials = [
    ['hero free saju CTA', '.yh-hero-cta'],
    ['category tiles', '.gk-home-cats__tile'],
    ['all fortunes tile', '.gk-home-cats__all'],
    ['free start rail', '#cdhStart a.gk-card'],
    ['signature consultations', '#cdSignatureConsult a.gk-card--feature'],
    // 6단계(2026-12-11): 고민별 상담 접힘은 카탈로그(#cdAllFortunesRoot)로 옮겼다. 홈에는 영냥이·네오 1:1 비교가 남는다.
    ['yeongnyangi/neo comparison', '#cdSignatureConsult #cdhYeongnyangiSlot .cdh-choice-card__cta'],
    ['category sections', '#homeServices .gk-home-cat a.gk-card'],
    ['webtoon stories', '.gk-home-stories a.gk-card'],
    ['pass', '#cdhPass .pb__cta'],
    ['light fortune banner', '#cdhPass .pb__banner'],
    ['light fortune list', '#cdhPass .pb__light-list > summary'],
    ['light fortunes fold', '#cdhLightFortunes > summary'],
    ['music video', '.cdh-story > summary'],
    ['moonlight story toggle', '.cdh-story__toggle'],
  ];
  for (const [name, selector] of essentials) {
    const node = page.locator(selector).first();
    await node.waitFor({ state: 'visible', timeout: 15000 });
    assert.ok(await node.isVisible(), `${label}: ${name} is visible`);
    // 닫힌 details 의 summary(접힘 버튼 자체)는 보이는 자리다 — 그 안쪽 내용만 접힌 곳으로 친다.
    assert.equal(await node.evaluate((el) => { const fold = el.closest('details:not([open])'); return Boolean(fold && !fold.querySelector(':scope > summary')?.contains(el)); }), false, `${label}: ${name} is outside any closed fold`);
  }
}

(async () => {
  const { HOME_CATEGORIES } = await loadCategories;
  const { HOME_START_IDS } = await loadHome;
  const browser = await chromium.launch({ headless: true });
  // Never let UI fixtures reach external services, even when the shell loads SDKs.
  const originalNewPage = browser.newPage.bind(browser);
  browser.newPage = async function (options) {
    const page = await originalNewPage(options);
    await page.addInitScript(() => sessionStorage.setItem('cd_signature_consult_session_closed_v1', '1'));
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== '127.0.0.1') return route.abort();
      // Emulate the CDN resize path with the same local asset; no CDN network calls.
      const resized = url.pathname.match(/^\/cdn-cgi\/image\/[^/]+\/(.+)$/);
      if (resized) {
        const root = path.resolve('public');
        const asset = path.resolve(root, decodeURIComponent(resized[1]));
        if (asset.startsWith(root + path.sep) && fs.existsSync(asset)) return route.fulfill({ path: asset });
      }
      return route.continue();
    });
    return page;
  };
  const results = [];
  try {
    for (const [width, height] of [[360, 760], [375, 812], [390, 844], [430, 932], [768, 960], [1280, 900], [1440, 960]]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(origin + '/static/index.html', { waitUntil: 'domcontentloaded' });
      await page.locator('#cdSigGrid').waitFor({ state: 'attached', timeout: 10000 });
      await page.waitForTimeout(250);
      await assertEssentials(page, `${width}px first visit`);
      assert.equal(await page.evaluate(() => document.querySelectorAll('.yh-more-consults').length === 1 && Boolean(document.querySelector('#cdAllFortunesRoot > .yh-more-consults'))), true, `${width}px: concern fold lives once in the catalog`);

      // 설계 B 순서: DOM 순서와 화면 순서가 같다.
      const order = await page.evaluate(() => {
        const nodes = ['.yh-hero', '.gk-home-cats', '#cdhStart', '#cdSignatureConsult', '#homeServices', '.gk-home-stories', '#cdhMoonlightMv', '.gk-home-trust', '#cdhPass', '.yh-footer-directory'].map(selector => document.querySelector(selector));
        return {
          missing: nodes.map((node, index) => node ? '' : String(index)).filter(Boolean),
          dom: nodes.every((node, index) => index === 0 || Boolean(nodes[index - 1] && node && nodes[index - 1].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)),
          visual: nodes.filter((node) => node && node.getClientRects().length).map((node) => node.getBoundingClientRect().top + scrollY),
        };
      });
      assert.deepEqual(order.missing, [], `${width}px every home section exists`);
      assert.ok(order.dom, `${width}px home flow keeps hero → categories → start → signature → category sections → stories → MV → trust → pass → footer in DOM`);
      assert.ok(order.visual.every((top, index) => index === 0 || top > order.visual[index - 1]), `${width}px home flow keeps the same visual order (${order.visual.map(Math.round).join(' < ')})`);

      // 걷어낸 블록은 홈 마크업에 다시 생기지 않는다. 기능 페이지와 URL은 그대로다.
      for (const selector of ['#cdhMore', '#cdhServices', '#cdTodayHub', '#cdhFlowerTitle', '[data-cdh-chemi]', '#cdhFeedbackSlot', '#cdhSignupBenefit', '.cdh-moonstone-guide', '#cdhSamples', '.cdh-portals', '.yh-finder', '.cdh-all-cta', '[data-featured-carousel]']) {
        assert.equal(await page.locator(selector).count(), 0, `${width}px ${selector} is gone from home`);
      }
      // 홈 밖 셸 블록은 화면에서만 숨긴다(마크업과 기능은 다른 화면이 쓴다).
      for (const selector of ['#cdStickyCta', '#cdMobileHeader', '#cdAppInstall', '#cdFinalCtaBand', '#authQuickLinks', '#cdhCollectionsWrap']) {
        assert.equal(await page.locator(selector).isVisible(), false, `${width}px ${selector} stays off the home screen`);
      }

      assert.match(await page.locator('#cdhTitle').innerText(), /어떤 이야기/, 'hero introduces the first choice');
      assert.equal(await page.locator('#cdHomeFunnel .gk-cta').count(), 1, `${width}px one gold CTA on the home`);
      assert.equal(await page.locator('.yh-hero-cta').getAttribute('data-action'), 'cdOneStepFreeSajuEntry', `${width}px hero CTA opens the one-step free saju`);
      // 카테고리: 크롤 가능한 링크 7칸 + 전체 보기 1칸, 오늘의 운세는 바로 열고 나머지는 해당 카테고리 목록을 연다.
      assert.deepEqual(await page.locator('.gk-home-cats__tile[data-cd-home-category]').evaluateAll((tiles) => tiles.map((tile) => tile.getAttribute('href'))), HOME_CATEGORIES.map((category) => category.id === 'today' ? '/today/' : '#services/' + category.id), `${width}px category tiles link every category`);
      assert.equal(await page.locator('.gk-home-cats__all').count(), 1, 'full catalog remains available');
      assert.deepEqual(JSON.parse(await page.locator('#cdHomeCategoryMap').textContent()).categories.map((category) => category.id), HOME_CATEGORIES.map((category) => category.id), `${width}px category map reaches the shell`);
      assert.deepEqual(await page.locator('#cdhStart a.gk-card').evaluateAll((cards) => cards.map((card) => card.dataset.cdServiceId)), HOME_START_IDS, `${width}px free start rail keeps the method order`);
      assert.equal(await page.locator('#cdSignatureConsult .yh-featured-grid > article').count(), 4, `${width}px four signature consultations`);
      assert.equal(await page.locator('#homeServices .gk-home-cat').count(), HOME_CATEGORIES.length, `${width}px one section per category`);
      for (const tap of await page.locator('.gk-home-cats__tile, .gk-home-cats__all, #cdhStart a.gk-card').all()) {
        const box = await tap.boundingBox();
        assert.ok(box && box.height >= 44 && box.width >= 44, `${width}px category and start taps are at least 44px`);
      }
      assert.ok((await page.locator('.yh-hero-cta').boundingBox()).height >= 48, `${width}px hero CTA is at least 48px tall`);
      await assertHomePicker(page, width);
      assert.equal(await page.locator('#cdhLightFortunes').evaluate((node) => node.open), false, `${width}px light fortunes start folded`);
      assert.ok(await page.locator('#cdhLightFortunes .cdh-light__list a').count() > 0, `${width}px light fortunes fold holds its links`);
      assert.equal(await page.locator('#fortuneGatewayEntry').count(), 0, `${width}px no duplicate Yeoni panel`);
      // 달빛 이야기: 접혀 있다가 열면 노벨·음악 카드 두 장이 펼쳐진다.
      assert.equal(await page.locator('.cdh-story__card').first().isVisible(), false, `${width}px story cards start folded`);
      await page.locator('.cdh-story__toggle').click();
      const story = await page.locator('.cdh-story__card').evaluateAll((cards) => cards.map((card) => ({ href: card.getAttribute('href'), top: Math.round(card.getBoundingClientRect().top), visible: card.getBoundingClientRect().width > 0 })));
      assert.deepEqual(story.map((card) => card.href), ['#homeStoryTitle', '/codedestiny-novel.html', '/music/'], `${width}px story holds the story door, novel and music`);
      assert.ok(story.every(card => card.visible), 'novel remains visible inside the story');
      assert.equal(await page.locator('#cdhMoonlightMv').count(), 1, 'the existing music video remains on the home');
      assert.equal(await page.locator('details #cdhMoonlightMv').count(), 0, 'the music video stays outside collapsed disclosures');
      assert.equal(await page.locator('.cdh-story .cdh-story__card--music[href="/music/"]').count(), 1, 'the playlist occupies the former video slot');
      assert.equal(await page.locator('.cdh-story a[href="/music/"]').count(), 1, 'one music destination without a duplicate card');
      await page.locator('.cdh-story__toggle').click();

      // 채움 CTA = 배경과 대비 1.5 이상인 불투명 채움이나 그라디언트를 가진 버튼 크기(72px 이하) 요소.
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      const fills = await page.evaluate(() => {
        const parse = (c) => { const n = (c.match(/-?[0-9.]+/g) || []).map(Number); if (n.length < 3) return { r: 0, g: 0, b: 0, a: 0 }; const k = c.startsWith('color(') ? 255 : 1; return { r: n[0] * k, g: n[1] * k, b: n[2] * k, a: n.length > 3 ? n[3] : 1 }; };
        const lum = ({ r, g, b }) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
        const backdrop = (node) => { for (let el = node; el; el = el.parentElement) { const c = parse(getComputedStyle(el).backgroundColor); if (c.a >= 0.5) return c; } return { r: 255, g: 255, b: 255, a: 1 }; };
        // 그라디언트는 맨 위 층(버튼 면)의 색이 배경과 구분될 때만 채움이다.
        const filled = (el) => { const cs = getComputedStyle(el); const back = lum(backdrop(el.parentElement)); const strong = (c) => { if (c.a < 0.5) return false; const [hi, lo] = [lum(c), back].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) >= 1.5; }; const face = (cs.backgroundImage.match(/(?:repeating-)?(?:linear|radial|conic)-gradient\((?:[^()]|\([^()]*\))*\)/) || [''])[0]; return (face.match(/(?:rgba?|color)\([^)]*\)/g) || []).some((stop) => strong(parse(stop))) || strong(parse(cs.backgroundColor)); };
        // 상단 바·고정 유틸리티(언어 선택 등)는 콘텐츠 CTA가 아니다.
        const fixedAncestor = (node) => { if (node.closest('.cdh-top')) return true; for (let el = node; el; el = el.parentElement) { if (/fixed|sticky/.test(getComputedStyle(el).position)) return true; } return false; };
        const ctas = (root) => [...root.querySelectorAll('a,button')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height <= 72 && getComputedStyle(el).visibility !== 'hidden' && !fixedAncestor(el); });
        const label = (el) => el.className || el.textContent.trim().slice(0, 20);
        return {
          firstViewport: ctas(document.getElementById('cdHomeFunnel')).filter((el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }).filter(filled).map(label),
          allCta: filled(document.querySelector('.gk-home-cats__all')),
          links: [...document.querySelectorAll('.cdh-links a')].some(filled),
        };
      });
      assert.equal(fills.firstViewport.length, 1, `${width}px first viewport has one filled CTA (${fills.firstViewport.join(', ')})`);
      assert.match(fills.firstViewport[0], /yh-hero-cta/, `${width}px the one fill is the hero CTA`);
      assert.equal(fills.allCta, false, `${width}px "all fortunes" stays an outline tile`);
      assert.equal(fills.links, false, `${width}px the closing link row stays text`);

      // "모든 운세 보기" 버튼 하나가 검색·방식·고민 목록을 연다.
      await page.waitForFunction(() => typeof window.cdOpenAllFortunes === 'function', null, { timeout: 5000 });
      await page.evaluate(() => window.cdOpenAllFortunes());
      await page.waitForFunction(() => Boolean(document.getElementById('cdAllFortunes')?.open || document.getElementById('cdMobileFortuneOverview')?.classList.contains('is-open')), null, { timeout: 3000 });
      const mobileList = width <= 900;
      assert.equal(await page.evaluate(() => document.getElementById('cdMobileFortuneOverview')?.classList.contains('is-open') === true), mobileList, `${width}px all fortunes opens the ${mobileList ? 'overview overlay' : 'sheet'}`);
      const search = page.locator('#cdAllFortunesSearch');
      assert.ok(await search.isVisible(), `${width}px all-fortunes search is visible`);
      await search.fill('');
      await page.locator('#cdAllFortunesRoot [data-cd-finder-reset]').evaluate((button) => { if (!button.hidden) button.click(); });
      await page.waitForTimeout(150);
      // 기본 보기는 대표 상담·인기 무료만 — '전체 보기'로 펼쳐야 전부 나온다(2026-12-05 결정 6).
      const showAll = page.locator('#cdAllFortunesResults .cd-af__more--all');
      assert.ok(await showAll.isVisible(), `${width}px the lead list offers show-all`);
      await showAll.click();
      assert.ok(await page.locator('#cdAllFortunesResults a, #cdAllFortunesResults button').count() > 20, `${width}px the list shows every fortune before input`);
      await search.fill('zzzzzz-no-match-987654321');
      await page.waitForTimeout(250);
      assert.ok(await page.locator('#cdAllFortunesResults .cd-af__empty-title').isVisible(), `${width}px empty search explains no match`);
      assert.ok(await page.locator('#cdAllFortunesRoot [data-cd-search-clear]').isVisible(), `${width}px clear button appears with a query`);
      await page.locator('#cdAllFortunesRoot [data-cd-search-clear]').click();
      assert.equal(await search.inputValue(), '', `${width}px clear empties the query`);
      await search.fill('나크샤트라');
      await page.waitForTimeout(250);
      assert.ok(await page.locator('#cdAllFortunesResults a, #cdAllFortunesResults button').count() > 0, `${width}px a collection-only service is searchable`);
      await search.fill('');
      const filterPanel = page.locator('#cdAllFortunesRoot [data-cd-filter-panel]');
      if (!(await filterPanel.evaluate((node) => node.open))) await filterPanel.locator('summary').click();
      await page.locator('#cdAllFortunesRoot [data-method="tarot"]').click();
      assert.equal(await page.locator('#cdAllFortunesRoot [data-method="tarot"]').getAttribute('aria-pressed'), 'true', `${width}px method chip toggles on`);
      await page.waitForTimeout(250);
      assert.ok(await page.locator('#cdAllFortunesResults a, #cdAllFortunesResults button').count() > 0, `${width}px tarot filter finds services`);
      assert.ok(await page.locator('#cdAllFortunesRoot [data-cd-finder-reset]').isVisible(), `${width}px reset appears for an active filter`);
      await page.locator('#cdAllFortunesRoot [data-cd-finder-reset]').click();
      assert.equal(await page.locator('#cdAllFortunesRoot [data-method="tarot"]').getAttribute('aria-pressed'), 'false', `${width}px reset clears the filter`);
      if (width === 390 || width === 1440) await page.screenshot({ path: path.join(out, `all-fortunes-${width}.png`) });
      if (mobileList) await page.keyboard.press('Escape');
      else await page.locator('#cdAllFortunes [data-cd-sheet-close]').click();
      await page.waitForFunction(() => !(document.getElementById('cdAllFortunes')?.open || document.getElementById('cdMobileFortuneOverview')?.classList.contains('is-open')), null, { timeout: 3000 });
      assert.equal(await page.locator('#cdhCollectionsWrap').isVisible(), false, `${width}px closing the list leaves collections folded`);

      // Fresh external links must open the catalog without relying on local overlay history.
      const direct = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      await direct.goto(origin + '/ggulggul/#services', { waitUntil: 'domcontentloaded' });
      await direct.waitForFunction(() => Boolean(document.getElementById('cdAllFortunes')?.open || document.getElementById('cdMobileFortuneOverview')?.classList.contains('is-open')));
      assert.equal(await direct.evaluate(() => location.hash), '', `${width}px #services hash is consumed after opening the list`);
      await direct.close();

      if (width <= 430) {
        await page.locator('#cdMobileBottomNav [data-nav-key="fortunes"]').click();
        await page.locator('#cdMobileFortuneOverview.is-open').waitFor();
        assert.ok(await page.locator('#cdMobileFortuneOverview .cd-fov__cat').count() >= 8, 'bottom nav restores all categories');
        await page.locator('#cdMobileFortuneOverview .cd-fov__cat').filter({ hasText: '타로' }).first().click();
        assert.ok(await page.locator('#tarotCollection.cd-mobile-collection-fullscreen').isVisible(), 'fullscreen collection remains visible outside home containment');
        await page.keyboard.press('Escape');
        assert.ok(await page.locator('#cdhCollections > .feature-card-grid').count(), 'closing restores inline collection parent');
        // The bottom-nav observer removes the fullscreen body class on the next frame.
        await page.locator('#cdhCollectionsWrap').waitFor({ state: 'hidden' });
        assert.equal(await page.locator('#cdhCollectionsWrap').isVisible(), false, 'closing overlay restores folded home');
      }

      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth,
        width: document.getElementById('cdHomeFunnel').getBoundingClientRect().width,
        unique: ['cdhStart', 'homeExplore', 'homeServices', 'cdHomeCategoryMap', 'cdSignatureConsult', 'cdhPass', 'cdAllFortunes', 'cdhTitle'].every((id) => document.querySelectorAll('#' + id).length === 1),
        neoButton: Boolean(document.querySelector('#cdhThemeSlot [data-theme-mode="neo"]')),
        moved: Boolean(document.querySelector('#cdhPassSlot .pb--honey')),
        profileCardOnHome: Boolean(document.querySelector('#cdHomeFunnel #dpMasterCard')),
      }));
      assert.equal(layout.overflow, false, `${width}px overflow`);
      const passOverflow = await page.evaluate(() => [...document.querySelectorAll('#cdhPass .pb__banner, #cdhPass .pb__banner *, #cdhPass .pb__detail--0 .pb__includes, #cdhPass .pb__detail--0 .pb__includes *')].filter((node) => { const box = node.getBoundingClientRect(); return box.width > 0 && (box.left < -0.5 || box.right > innerWidth + 0.5); }).map((node) => node.className || node.tagName));
      assert.deepEqual(passOverflow, [], `${width}px light fortune copy stays inside the viewport`);
      assert.ok(layout.unique && layout.moved, `${width}px reuses unique legacy nodes`);
      assert.ok(layout.neoButton, `${width}px Neo control visible in common header`);
      assert.equal(layout.profileCardOnHome, false, `${width}px does not expose the profile pet on the home entry`);
      assert.equal(await page.locator('#cdhPetGardenHost').count(), 0, `${width}px has no home pet garden entry`);
      if (width >= 1280) assert.ok(layout.width > 1000, `${width}px uses expanded desktop canvas`);
      if (width <= 430) assert.ok(layout.width <= width, `${width}px fits mobile canvas`);

      for (const mode of ['yeoni', 'neo']) {
        if (mode === 'neo') {
          if (width < 700) await page.locator('.yh-menu > summary').click();
          await page.locator('#cdhThemeSlot [data-theme-mode="neo"]').click();
          if (width < 700 && await page.locator('.yh-menu').evaluate(node => node.open)) await page.locator('.yh-menu > summary').click();
        }
        else await page.evaluate(() => { document.documentElement.classList.remove('neo-mode'); document.body.classList.remove('neo-mode'); });
        await page.waitForFunction((neo) => document.documentElement.classList.contains('neo-mode') === neo, mode === 'neo');
        await page.locator('body').evaluate(async (node) => { await Promise.all(node.getAnimations().map((animation) => animation.finished.catch(() => {}))); });
        // 글자색 대 가장 가까운 불투명 바탕색.
        const pairs = await page.evaluate(() => {
          const parse = (c) => { const n = (c.match(/-?[0-9.]+/g) || []).map(Number); return { a: n.length > 3 ? n[3] : 1 }; };
          const backdrop = (node) => { for (let el = node; el; el = el.parentElement) { const bg = getComputedStyle(el).backgroundColor; if (parse(bg).a >= 0.5) return bg; } return 'rgb(255, 255, 255)'; };
          const pair = (selector) => { const node = document.querySelector(selector); return node ? { selector, color: getComputedStyle(node).color, background: backdrop(node) } : { selector, missing: true }; };
          return ['#cdSignatureConsult h2', '.gk-home-cats__tile', '.gk-home-cats__all', '#cdhStart .gk-section-head__title', '#cdhStart .gk-card__title', '#homeServices .gk-card__title', '#homeServices .gk-card__desc', '.cdh-links a', '.cdh-story__label strong', '#cdhPass .pb__scene h2', '#cdhPass .pb__prices strong', '#cdhPass .pb__includes li', '#cdhPass .pb__cta'].map(pair);
        });
        for (const item of pairs) {
          assert.ok(!item.missing, `${width}px ${mode} ${item.selector} exists`);
          assert.ok(contrast(item.color, item.background) >= 4.5, `${width}px ${mode} ${item.selector} contrast (${contrast(item.color, item.background).toFixed(2)})`);
        }
        await page.screenshot({ path: path.join(out, `home-${mode}-${width}.png`), fullPage: true });
      }
      await page.evaluate(() => { document.documentElement.classList.remove('neo-mode'); document.body.classList.remove('neo-mode'); });

      if (width === 390) {
        // 6단계: 이 카드는 카탈로그의 '고민별 상담' 접힘 안에 있다 — 카탈로그와 접힘을 실제 경로로 연다.
        // 인자 없이 부르면 모바일은 앞서 본 컬렉션을 다시 연다 — 개요(검색·칩·접힘)로 연다.
        await page.evaluate(() => window.cdOpenAllFortunes({ search: true }));
        const fold = page.locator('#cdAllFortunesRoot > .yh-more-consults');
        await fold.waitFor({ state: 'visible' });
        if (!await fold.evaluate((node) => node.open)) await fold.locator(':scope > summary').click();
        const leadImage = page.locator('[data-cd-signature-id="fortune-chat"] > img');
        await leadImage.scrollIntoViewIfNeeded();
        await page.waitForFunction(() => document.querySelector('[data-cd-signature-id="fortune-chat"] > img')?.naturalWidth > 0);
        assert.ok(await leadImage.evaluate((image) => image.naturalWidth > 0), 'deck card image loads from the local CDN fixture');
      }

      assert.deepEqual(errors, [], `${width}px raises no page errors`);
      results.push({ width, layout, allFortunes: true, contrast: true, errors });
      await page.close();
    }

    const deepLink = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await deepLink.goto(origin + '/static/index.html#cdhFeatured', { waitUntil: 'domcontentloaded' });
    await deepLink.locator('#cdhFeatured #cdSignatureConsult').waitFor({ state: 'visible', timeout: 10000 });
    await deepLink.goto(origin + '/static/index.html#cdhPass', { waitUntil: 'domcontentloaded' });
    await deepLink.locator('#cdhPass .pb__cta').first().waitFor({ state: 'visible', timeout: 10000 });
    results.push({ deepLinks: ['#cdhFeatured', '#cdhPass'] });
    await deepLink.close();

    // 예전 상태(모두 펼치기 클래스)를 흉내 내도 필수 섹션이 가려지지 않는다.
    const legacy = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });
    await legacy.addInitScript(() => {
      try { localStorage.setItem('cdHomeExpanded', '1'); } catch (_) {}
      document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('cd-home-expanded'));
    });
    await legacy.goto(origin + '/static/index.html', { waitUntil: 'domcontentloaded' });
    await legacy.locator('#cdSigGrid').waitFor({ state: 'attached', timeout: 10000 });
    await legacy.waitForTimeout(250);
    await assertEssentials(legacy, 'legacy state');
    assert.equal(await legacy.locator('#cdhCollectionsWrap').isVisible(), false, 'legacy state keeps collections folded');
    results.push({ legacyStateKeepsEssentials: true });
    await legacy.close();

    const member = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    let profiles = [];
    let mutations = 0;
    const user = { id: 'ui-fixture-user', _id: 'ui-fixture-user', email: 'ui@example.invalid', name: '화면 검증', nickname: '화면 검증', hasLocalAuth: true };
    await member.addInitScript((fixture) => {
      localStorage.setItem('fortune_auth_user', JSON.stringify(fixture));
      localStorage.setItem('fortune_auth_token', 'mock-ui-token');
    }, user);
    await member.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== '127.0.0.1') return route.abort();
      if (!url.pathname.startsWith('/api/')) return route.fallback();
      let data = { ok: true, products: [] };
      if (url.pathname === '/api/auth/me') data = { ok: true, user };
      else if (url.pathname === '/api/profile' && route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        const profile = { ...body.profile, id: body.profileId };
        profiles = [profile]; mutations += 1;
        data = { ok: true, profile, profiles, currentId: profile.id };
      } else if (url.pathname.startsWith('/api/profile')) data = { ok: true, profiles, currentId: profiles[0]?.id || '', subscription: { tier: 'none', isActive: false, profileLimit: 1 } };
      else if (/access-state|subscription|pass/.test(url.pathname)) data = { ok: true, user, profiles, currentId: profiles[0]?.id || '', subscription: { tier: 'none', isActive: false }, access: { unlocked: [], features: {} }, entitlements: [] };
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    });
    member.on('dialog', (dialog) => dialog.type() === 'confirm' ? dialog.accept() : dialog.dismiss());
    await member.goto(origin + '/static/index.html', { waitUntil: 'domcontentloaded' });
    await member.waitForSelector('#cdAuthLogoutBtn', { state: 'attached' });
    await assertEssentials(member, 'logged in');
    // 같은 무료 사주 입구: 히어로의 금색 CTA 하나.
    await member.locator('.yh-hero-cta').first().click();
    await member.locator('#nameInput').fill('꽃길 테스트');
    await member.locator('#birthDate').fill('1995-05-15');
    await member.locator('#birthDate').dispatchEvent('change');
    if (!await member.locator('#birthTimeText').isVisible()) {
      await member.locator('#cdMobileSajuDetailToggle').click();
    }
    await member.locator('#birthTimeText').fill('12:00');
    await member.locator('#birthTimeText').blur();
    await member.locator('#dpSaveBtn').click();
    await member.waitForFunction(() => document.getElementById('dpMasterCard')?.textContent.includes('꽃길 테스트'), null, { timeout: 15000 });
    await member.waitForFunction(() => document.getElementById('sajuCalcLoadingOverlay')?.getAttribute('aria-hidden') === 'true', null, { timeout: 30000 });
    await member.goto(origin + '/static/index.html', { waitUntil: 'domcontentloaded' });
    await member.waitForSelector('#cdAuthLogoutBtn', { state: 'attached' });
    await member.locator('.yh-menu > summary').click();
    await member.locator('#cdhAccountBtn').click();
    await member.locator('#cdAccountSheet [data-action="dpOpenList"]').click();
    await member.waitForFunction(() => document.querySelector('#dpMasterCardHost #dpMasterCard') && document.getElementById('dpListSheet')?.classList.contains('dp-sheet--open'));
    assert.equal(mutations, 1, 'profile creation uses original controller once');
    assert.ok(await member.locator('#dpMasterCardHost #dpMasterCard').isVisible(), 'active profile card and level strip are visible under My');
      await member.locator('#dpMasterCardHost .pc-growth-details > summary').click();
      assert.ok(await member.locator('#dpMasterCardHost #dpMasterCard .dp-lvl').isVisible(), 'level benefits remain available under My');
    await member.locator('#dpListSheet .dp-sheet-close').click();
      await member.waitForFunction(() => document.querySelector('#dpMasterCardStorage[hidden] #dpMasterCard'));
    assert.equal(await member.locator('#cdhPetGardenHost').count(), 0);
    results.push({ memberControls: true, profileCardUnderMy: true, mutations, mockOnly: true });
    await member.close();
  } finally {
    fs.writeFileSync(path.join(out, 'verification.json'), JSON.stringify(results, null, 2));
    await browser.close();
  }
  console.log(JSON.stringify(results, null, 2));
})().catch((error) => { console.error(error); process.exit(1); });
