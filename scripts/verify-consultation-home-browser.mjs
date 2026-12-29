import assertHomePicker from './lib/assert-home-picker.cjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const base = process.argv[2] || 'http://127.0.0.1:13240';
const output = process.argv[3] || 'build-cache/consultation-home';
assert.equal(new URL(base).hostname, '127.0.0.1');
await mkdir(output, { recursive: true });
const rows = [];
// Exercise the home with the independent first-visit tour already dismissed.
function returningVisitor() {
  localStorage.setItem('cd:first-visit:v1:ggulggul:guest', JSON.stringify({ status: 'dismissed', step: 0 }));
}
for (const channel of ['chrome', 'msedge']) {
  const browser = await chromium.launch({ channel, headless: true });
  try {
    for (const [width, dpr] of [[360,1],[390,1],[430,1],[768,1],[1280,1],[1280,1.25],[1440,1],[1440,1.25]]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: dpr, serviceWorkers: 'block', reducedMotion: 'reduce' });
      await context.addInitScript(returningVisitor);
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/api/honey/catalog') return route.fulfill({ json: { ok: true, products: [] } });
        if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { ok: true, authenticated: false, user: null, data: {}, items: [] } });
        return url.origin === base ? route.continue() : route.abort();
      });
      const page = await context.newPage();
      await page.goto(base + '/ggulggul/', { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(() => typeof window.__cdOpenGarden === 'function', { timeout: 60000 });
      await page.waitForLoadState('load');
      await page.evaluate(() => document.fonts.ready);
      const consent = page.locator('#cdCookieEssentialBtn');
      if (await consent.isVisible()) await consent.click();
      const main = page.locator('#cdHomeFunnel');
      // 2026-12-11 설계 B: 히어로 금색 CTA 하나 → 고민 타일 → 질문 진열대 → 무료 정원 → 대표 상담 → 이야기·허브 카드 → 뮤직비디오 → 후기·안내 → 이용권.
      assert.equal(await main.locator('.yh-hero .yh-hero-cta').getAttribute('data-action'), 'cdOneStepFreeSajuEntry');
      assert.equal(await page.locator('#cdhMore').count(), 0, 'no folded catalog on home');
      const order = await page.evaluate(() => ['.yh-hero','#homeExplore','#questionShelf','#cdhFreePromo','#cdSignatureConsult','.gk-home-stories','#homeServices','#cdhMoonlightMv','.gk-home-trust','#cdhPass'].map(sel => document.querySelector(sel)).filter(Boolean).filter(item => item.closest('.yh-secondary:not([open])') || item.getClientRects().length).map(item => { /* 700px 미만에서 숨긴 무료로 먼저는 화면 순서에서 뺀다 */ return (item.closest('.yh-secondary:not([open])') || item).getBoundingClientRect().top + scrollY; }));
      assert(order.every((top,i) => i===0 || top>order[i-1]), JSON.stringify(order));
      await assertHomePicker(page, width);
      const letter = main.locator('.cd-consult-letter');
      // 편지는 대표 상담 머리의 "상담 편지 보기" 버튼으로만 열린다.
      // 쿠키 안내가 늦게 뜨면 편지가 일부러 열리지 않는다(blocked) — 먼저 닫는다.
      if (await consent.isVisible()) await consent.click();
      await main.locator('[data-signature-open]').click();
      await letter.waitFor({ state: 'visible' });
      assert.equal(await letter.evaluate(node => node.matches('dialog') && node.open), true, 'consultation letter opens as a dialog popup');
      await letter.locator('img').first().evaluate(image => image.decode());
      await letter.screenshot({ path: output + '/' + channel + '-letter-' + width + '.png' });
      await letter.locator('[data-signature-letter-close]').click();
      const pass = main.locator('.pb--honey');
      assert(await pass.isVisible(), 'pass is inline on both mobile and desktop');
      // 설계 B 에서 이용권은 홈 아래쪽(후기·안내 다음)이다. content-visibility:auto 라 화면에 들어와야 글자가 그려진다.
      await pass.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('#cdHomeFunnel .pb--honey cd-pass-duet [data-play]')?.innerText.trim());
      const dialogue = pass.locator('cd-pass-duet');
      await dialogue.locator('[data-next]').waitFor({ state: 'visible' });
      assert.equal(await dialogue.locator('[data-play]').innerText(), '자동 재생', 'reduced motion starts paused');
      const selectionY = () => pass.locator('fieldset').evaluate(n => n.getBoundingClientRect().top - n.closest('.pb').getBoundingClientRect().top);
      const beforeDialogue = await selectionY();
      for (let index = 0; index < 3; index++) {
        await dialogue.locator('[data-next]').click();
        assert.equal(await selectionY(), beforeDialogue, 'changing dialogue keeps the selector in place');
      }
      for (const choice of await pass.locator('.pb__choice').all()) {
        await choice.click();
        const name = await choice.locator('strong').innerText();
        const price = await choice.locator('span').innerText();
        const detail = pass.locator('.pb__detail:visible');
        assert.equal(await detail.locator('h3').innerText(), name);
        assert.equal(await detail.locator('.pb__prices strong').innerText(), price);
        assert.equal(new URL(await detail.locator('a.pb__cta').evaluate(a => a.href)).searchParams.get('plan'),
          ['standard','premium','vvip','family'][Number(await choice.locator('input').inputValue())]);
      }
      const lightList = pass.locator('.pb__light-list');
      await lightList.locator('summary').click();
      assert.ok((await lightList.locator('li').count()).toString() === (await lightList.locator('summary').innerText()).match(/\d+/)[0]);
      await lightList.locator('summary').click();
      // 옛 .yh-webtoon-link 는 8e3c5fe41a 이전에 사라졌다. 이야기로 가는 문은 달빛 이야기 카드(.yh-story-door)다.
      assert.equal(await main.locator('.yh-story-door').getAttribute('href'), '#homeStoryTitle');
      assert.equal(await page.locator('#homeStoryTitle').count(), 1);
      await pass.screenshot({ path: output + '/' + channel + '-pass-' + width + '.png' });
      await page.evaluate(() => window.scrollTo(0, 0));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert(overflow <= 0, 'home overflow: '+width+' / '+overflow);
      await page.screenshot({ path: output + '/' + channel + '-home-' + width + '.png' });
      await page.locator('#cdSignatureConsult').scrollIntoViewIfNeeded();
      await page.screenshot({ path: output + '/' + channel + '-signature-' + width + '.png' });
      assert.equal(await page.locator('#cdSigViewport').count(), 0, 'no moving comparison rail');
      assert.equal(await page.locator('#cdhMemberBenefit, #cdhSignupBenefit').count(), 0, 'no balance or signup band on home');
      if (width === 390) {
        await page.evaluate(() => { document.getElementById('authQuickLinks').dataset.authState = 'guest'; const modal = document.createElement('div'); modal.id = 'mockDialog'; modal.setAttribute('aria-modal','true'); modal.textContent = 'Mock payment'; document.body.appendChild(modal); });
        assert.equal(await page.evaluate(() => window.__cdSignupBenefitExit.open()), false, 'no signup popup over payment');
        await page.locator('#mockDialog').evaluate(e => e.remove());
        assert.equal(await page.evaluate(() => window.__cdSignupBenefitExit.open()), true);
        await page.locator('#cdSignupBenefitExit [data-hide-today]').click();
        assert(await page.evaluate(() => Number(localStorage.getItem('cd_signup_benefit_exit_hide_until_v1')) > Date.now()));
        await page.evaluate(() => { document.documentElement.classList.add('neo-mode'); document.body.classList.add('neo-mode'); window.scrollTo(0,0); });
        await page.screenshot({ path: output + '/' + channel + '-dark-' + width + '.png' });
      }
      const primary = main.locator('.yh-hero-cta');
      await primary.focus();
      const focused = await primary.evaluate(el => ({ active: el === document.activeElement, height: el.getBoundingClientRect().height, focusId: document.activeElement.id, url: location.href }));
      assert(focused.active && focused.height >= 44, channel + ' ' + width + ' ' + JSON.stringify(focused));
      rows.push({ channel, width, dpr, overflow, order });
      await context.close();
    }
    if (channel === 'chrome') {
      const context = await browser.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
      await context.addInitScript(returningVisitor);
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/api/honey/catalog') return route.fulfill({ json: { ok: true, products: [] } });
        if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { ok: true, authenticated: false, user: null, data: {}, items: [] } });
        return url.origin === base ? route.continue() : route.abort();
      });
      const page = await context.newPage();
      await page.goto(base + '/ggulggul/', { waitUntil: 'domcontentloaded', timeout: 120000 });
      const cookie = page.locator('#cdCookieEssentialBtn');
      if (await cookie.isVisible()) await cookie.click();
      const letter = page.locator('.cd-consult-letter');
      // 자동 열기는 a1d38dafa9 에서 사라졌다 — 편지는 "상담 편지 보기" 버튼으로 연다.
      await page.waitForLoadState('load');
      if (await cookie.isVisible()) await cookie.click();
      await page.locator('[data-signature-open]').click();
      await letter.waitFor({ state: 'visible' });
      const active = () => letter.locator('[data-signature-letter-slide]:not([hidden])');
      const total = await letter.locator('[data-signature-letter-slide]').count();
      const first = await active().locator('.cd-consult-letter__action>a').getAttribute('href');
      await letter.locator('[data-signature-letter-next]').click();
      assert.notEqual(await active().locator('.cd-consult-letter__action>a').getAttribute('href'), first);
      assert.equal(await letter.locator('[data-signature-letter-position]').textContent(), `2 / ${total}`);
      await letter.locator('[data-signature-letter-prev]').click();
      assert.equal(await active().locator('.cd-consult-letter__action>a').getAttribute('href'), first);
      await letter.locator('[data-signature-letter-stage]').press('End');
      assert.equal(await letter.locator('[data-signature-letter-position]').textContent(), `${total} / ${total}`);
      assert.equal(await page.locator('dialog.cd-signature-popup,[data-signature-open]').count(), 2);
      await letter.locator('[data-signature-letter-today]').click();
      assert.ok(Number(await page.evaluate(() => localStorage.getItem('cd_signature_consult_hide_until_v1'))) > Date.now());
      await page.locator('[data-signature-open]').click();
      assert.equal(await letter.evaluate(node => node.open), true);
      await letter.locator('[data-signature-letter-close]').click();
      assert.equal(await page.locator('[data-sig-next],[data-sig-pause]').count(), 0);
      await context.close();

      const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 960 }, serviceWorkers: 'block' });
      await desktopContext.addInitScript(returningVisitor);
      await desktopContext.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/api/honey/catalog') return route.fulfill({ json: { ok: true, products: [] } });
        if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { ok: true, authenticated: false, user: null, data: {}, items: [] } });
        return url.origin === base ? route.continue() : route.abort();
      });
      const desktopPage = await desktopContext.newPage();
      await desktopPage.goto(base + '/ggulggul/', { waitUntil: 'domcontentloaded', timeout: 120000 });
      const desktopCookie = desktopPage.locator('#cdCookieConsent');
      await desktopPage.waitForTimeout(1100);
      if (await desktopCookie.evaluate(node => node.classList.contains('is-visible'))) await desktopPage.locator('#cdCookieEssentialBtn').evaluate(button => button.click());
      const desktopLetter = desktopPage.locator('#cdSignatureConsult .cd-consult-letter');
      await desktopPage.waitForLoadState('load');
      await desktopPage.locator('#cdSignatureConsult [data-signature-open]').click();
      await desktopLetter.waitFor({ state: 'visible' });
      await desktopLetter.locator('[data-signature-letter-stage]').focus();
      await desktopPage.keyboard.press('ArrowRight');
      assert.equal(await desktopLetter.locator('[data-signature-letter-position]').textContent(), `2 / ${await desktopLetter.locator('[data-signature-letter-slide]').count()}`);
      rows.push({ channel: 'chrome', width: 1440, popupLetter: true });
      await desktopContext.close();
    }
  } finally { await browser.close(); }
}
await writeFile(output + '/home-metrics.json', JSON.stringify(rows,null,2));
console.log('[home browser] PASS', rows.length, 'mock viewport cases');
