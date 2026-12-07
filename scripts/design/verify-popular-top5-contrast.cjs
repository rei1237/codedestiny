// node scripts/design/verify-popular-top5-contrast.cjs (Playwright Chromium)
// TOP5_ARTIFACT_DIR optionally saves the report and unmodified 390px card screenshots.
// TOP5_STYLE_REF optionally reads the stylesheets from a Git revision for comparison.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const sharp = require('sharp');

const root = path.resolve(__dirname, '../..');
const origin = 'http://top5.test';
const styleRef = process.env.TOP5_STYLE_REF;
const artifacts = process.env.TOP5_ARTIFACT_DIR;
const widths = [360, 390, 960];
const surfaces = ['home', 'ggulggul-home', 'sheet'];
const luminanceTable = Array.from({ length: 256 }, (_, byte) => {
  const value = byte / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
});

function luminance(image, x, y) {
  const offset = (y * image.info.width + x) * image.info.channels;
  return 0.2126 * luminanceTable[image.data[offset]]
    + 0.7152 * luminanceTable[image.data[offset + 1]]
    + 0.0722 * luminanceTable[image.data[offset + 2]];
}

function contrast(a, b, x, y) {
  const first = luminance(a, x, y);
  const second = luminance(b, x, y);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

async function pixels(page, style) {
  const image = await page.screenshot({ style, animations: 'disabled', scale: 'css' });
  return sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true });
}

// Cover the same text with a run of its computed ink. The browser composites both
// exposures over real gradients, transparent badges, medals and interaction layers.
// This avoids reading antialiased glyph edges or treating a gradient as a flat fill.
function prepareTextProbes() {
  const classes = ['title', 'period', 'detail', 'name', 'rank', 'tag', 'arrow'];
  const spans = [];
  for (const name of classes) {
    for (const el of document.querySelectorAll('.cd-pop5__' + name)) {
      for (const child of [...el.childNodes]) {
        if (child.nodeType !== Node.TEXT_NODE || !child.textContent.trim()) continue;
        const span = document.createElement('span');
        span.dataset.qaInk = name === 'rank' ? 'rank-' + el.textContent : name;
        child.replaceWith(span);
        span.append(child);
      }
    }
  }
  for (const span of document.querySelectorAll('[data-qa-ink]')) {
    const style = getComputedStyle(span.parentElement);
    span.style.setProperty('--qa-ink', style.webkitTextFillColor || style.color);
    const range = document.createRange();
    range.selectNodeContents(span);
    for (const rect of range.getClientRects()) {
      const { x, y, width, height } = rect;
      spans.push({ name: span.dataset.qaInk, x, y, width, height });
    }
  }
  return spans;
}

// mode: 'loading' (skeleton) | 'curated' (운영진이 고른 상담 — no rank or tag) | 'ranked' (TOP5 with ranks and tags).
async function measureText(page, record, mode = 'ranked') {
  const spans = await page.evaluate(prepareTextProbes);
  const expected = ['title', 'period'];
  if (mode !== 'loading') expected.push('detail', 'name', 'arrow');
  if (mode === 'ranked') expected.push('tag', 'rank-1', 'rank-2', 'rank-3', 'rank-4', 'rank-5');
  assert.deepEqual([...new Set(spans.map(rect => rect.name))].sort(), expected.sort(), 'expected visible card text');
  const hideGlyphs = '[data-qa-ink]{-webkit-text-fill-color:transparent!important}';
  const backdrop = await pixels(page, hideGlyphs);
  const ink = await pixels(page, hideGlyphs + '[data-qa-ink]{background-color:var(--qa-ink)!important}');
  for (const rect of spans) {
    const left = Math.ceil(rect.x + 1);
    const right = Math.floor(rect.x + rect.width - 1);
    const top = Math.ceil(rect.y + rect.height * 0.25);
    const bottom = Math.floor(rect.y + rect.height * 0.75);
    assert.ok(left <= right && top <= bottom && left >= 0 && top >= 0
      && right < ink.info.width && bottom < ink.info.height, 'missing or clipped ' + rect.name);
    let minimum = Infinity;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) minimum = Math.min(minimum, contrast(backdrop, ink, x, y));
    }
    // The aria-hidden chevron repeats the link affordance; 3:1 is our UI target.
    record(rect.name, minimum, rect.name === 'arrow' ? 3 : 4.5);
  }
}

async function measureFocus(page, link, record) {
  const ring = await link.evaluate(el => {
    const style = getComputedStyle(el);
    const { left, right, top, bottom } = el.getBoundingClientRect();
    return {
      visible: el.matches(':focus-visible') && style.outlineStyle !== 'none',
      width: parseFloat(style.outlineWidth), offset: parseFloat(style.outlineOffset), left, right, top, bottom,
    };
  });
  assert.ok(ring.visible && ring.width > 0, 'keyboard focus outline missing');
  const withRing = await pixels(page);
  const withoutRing = await pixels(page, '.cd-pop5 .cd-pop5__link{outline-color:transparent!important}');
  const midX = Math.floor((ring.left + ring.right) / 2);
  const midY = Math.floor((ring.top + ring.bottom) / 2);
  const sides = [0, 0, 0, 0];
  for (let step = 0.5; step < ring.width; step++) {
    const d = ring.offset + step;
    const positions = [[ring.left - d, midY], [ring.right + d, midY], [midX, ring.top - d], [midX, ring.bottom + d]];
    positions.forEach(([x, y], i) => {
      sides[i] = Math.max(sides[i], contrast(withRing, withoutRing, Math.floor(x), Math.floor(y)));
    });
  }
  record('focus-ring', Math.min(...sides), 3);
}

async function main() {
  if (artifacts) fs.mkdirSync(artifacts, { recursive: true });
  const { popularTop5SkeletonHtml } = await import('../../js/core/popular-top5.mjs');
  const { POPULAR_SERVICES } = await import('../../js/core/popular-services.mjs');
  const files = new Map();
  const resources = ['styles/theme-tokens.css', 'styles/popular-top5.css', 'styles/yehwa-home.css', 'styles/home-funnel.css',
    'js/core/popular-top5.mjs', 'js/core/popular-services.mjs'];
  for (const name of resources) {
    const css = name.endsWith('.css');
    const body = styleRef && css ? execFileSync('git', ['show', styleRef + ':' + name], { cwd: root })
      : fs.readFileSync(path.join(root, name));
    files.set('/' + name, { body, contentType: css ? 'text/css' : 'text/javascript' });
  }
  for (const { image } of POPULAR_SERVICES) files.set(image, { path: path.join(root, 'public', image), contentType: 'image/webp' });
  function fixture(surface) {
    const shell = { home: '', 'ggulggul-home': ' data-cd-pop5-shell="ggulggul-home"', sheet: ' data-cd-pop5-shell' };
    const card = '<section class="cd-pop5"' + shell[surface] + '>' + popularTop5SkeletonHtml() + '</section>';
    const host = { home: card, 'ggulggul-home': '<section class="yh-home">' + card + '</section>',
      sheet: '<dialog open class="cd-sheet cd-sheet--all"><div class="cd-sheet__panel"><div class="cd-sheet__body"><div class="cd-af">'
        + card + '</div></div></div></dialog>' };
    const legacyStyles = surface === 'home' ? ''
      : '<link rel="stylesheet" href="/styles/home-funnel.css"><link rel="stylesheet" href="/styles/yehwa-home.css">';
    return `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="/styles/theme-tokens.css">${legacyStyles}<link rel="stylesheet" href="/styles/popular-top5.css">
    <style>body{margin:0;padding:16px;background:var(--cd-bg);font-family:system-ui,sans-serif}</style>
    ${host[surface]}<script type="module">
      import { renderPopularTop5, popularFallbackPayload } from '/js/core/popular-top5.mjs';
      import { rankPopularServices } from '/js/core/popular-services.mjs';
      window.drawCard = fallback => {
        const payload = fallback ? popularFallbackPayload() : {ok:true, asOf:'2026-12-04',
          items:rankPopularServices([{featureKey:'new-year-ai-consultation',n:8},{featureKey:'fusion-fortune-consultation',n:4},{featureKey:'life-book-ai-consultation',n:3}])};
        return renderPopularTop5(document.querySelector('.cd-pop5'), payload, {fallback});
      };
    </script></html>`;
  }
  const measurements = [];
  async function measureWidth(browser, width) {
    const touch = width < 760;
    // Give desktop its own mouse context after the touch widths have run.
    const page = await browser.newPage({ viewport: { width, height: 840 }, hasTouch: touch,
      reducedMotion: 'reduce', serviceWorkers: 'block' });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === '/' && surfaces.includes(url.searchParams.get('surface'))) {
        return route.fulfill({ body: fixture(url.searchParams.get('surface')), contentType: 'text/html' });
      }
      const file = files.get(url.pathname);
      return file ? route.fulfill(file) : route.abort();
    });
    for (const surface of surfaces) for (const theme of ['pig', 'neo']) {
      await page.mouse.move(0, 0);
      await page.goto(origin + '/?surface=' + surface);
      await page.evaluate(({ surface, theme }) => {
        if (theme === 'neo' && surface === 'home') document.documentElement.dataset.cdTheme = 'neo';
        if (theme === 'neo' && surface !== 'home') document.documentElement.classList.add('neo-mode');
      }, { surface, theme });
      const recorded = (state) => (part, ratio, target) => measurements.push({ width, surface, theme, state, part, ratio, target });
      await measureText(page, recorded('loading'), 'loading');
      if (theme === 'neo' && surface !== 'home') await page.evaluate(() => {
        document.documentElement.classList.remove('neo-mode');
        document.body.classList.add('neo-mode');
      });
      assert.equal(await page.evaluate(() => window.drawCard(true)), true);
      // 2026-12-05 결정 3: 대체 목록은 "운영진이 고른 상담" — 순위 숫자·꼬리표 없음.
      assert.equal(await page.locator('.cd-pop5__tag').count(), 0);
      assert.equal(await page.locator('.cd-pop5__rank').count(), 0);
      await measureText(page, recorded('fallback'), 'curated');
      assert.equal(await page.evaluate(() => window.drawCard(false)), true);
      assert.equal(await page.locator('.cd-pop5__tag').count(), 2);
      assert.equal(await page.locator('.cd-pop5__rank').count(), 5);
      const links = page.locator('.cd-pop5__link');
      assert.equal(await links.count(), 5);
      if (artifacts && width === 390 && surface === 'home') {
        await page.locator('.cd-pop5').screenshot({ path: path.join(artifacts, 'home-390-' + theme + '.png') });
      }
      await measureText(page, recorded('ready'));
      await page.keyboard.press('Tab');
      await measureFocus(page, links.first(), recorded('focus'));
      await measureText(page, recorded('focus'));
      assert.equal(await page.evaluate(() => matchMedia('(hover:hover)').matches), !touch,
        `Expected ${touch ? 'touch' : 'mouse'} hover capability at ${width}px`);
      if (touch) {
        // Mobile active feedback is transient. Pin the real :active rule long enough
        // for both exposures, keeping hover:none and the browser's normal cascade.
        const { root: documentNode } = await cdp.send('DOM.getDocument');
        const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: documentNode.nodeId, selector: '[data-cd-pop5-rank="4"]' });
        const resting = await links.nth(3).evaluate(el => getComputedStyle(el).backgroundColor);
        await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['active'] });
        assert.notEqual(await links.nth(3).evaluate(el => getComputedStyle(el).backgroundColor), resting);
        await measureText(page, recorded('touch-active-css'));
        await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
      } else {
        await links.nth(3).hover();
        assert.ok(await links.nth(3).evaluate(el => el.matches(':hover')));
        await measureText(page, recorded('hover'));
        await page.mouse.down();
        assert.ok(await links.nth(3).evaluate(el => el.matches(':active')));
        await measureText(page, recorded('mouse-active'));
        await page.mouse.move(0, 0);
        await page.mouse.up();
      }
    }
    await page.close();
  }

  const browser = await chromium.launch();
  try {
    for (const width of widths) await measureWidth(browser, width);
  } finally {
    await browser.close();
  }

  const worst = new Map();
  for (const row of measurements) {
    const key = row.theme + ' ' + row.part;
    if (!worst.has(key) || row.ratio < worst.get(key).ratio) worst.set(key, row);
  }
  const failed = measurements.filter(row => row.ratio < row.target);
  console.table([...worst.values()].map(row => ({ ...row, ratio: row.ratio.toFixed(3) })));
  console.log(`${measurements.length} measurements, ${failed.length} below target.`);
  if (artifacts) fs.writeFileSync(path.join(artifacts, 'contrast.json'), JSON.stringify({
    styleRef: styleRef || 'working-tree', widths, count: measurements.length, failures: failed.length, worst: [...worst.values()],
  }, null, 2) + '\n');
  if (failed.length) process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
