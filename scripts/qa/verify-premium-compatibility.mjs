// Local browser regression for the premium form, paid report and saved report.
// No account, payment, consultation or external network traffic is needed.
import '../lib/mock-network-guard.cjs';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, statSync} from 'node:fs';
import {resolve, sep} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const host = 'https://compat.test';
const base = resolve('public');
const globals = [...readFileSync('app/layout.js', 'utf8').matchAll(/^import ["'](\.\.?\/[^"']+\.css)["'];/gm)]
  .map(([, path]) => 'import ' + JSON.stringify('./app/' + path) + ';').join('\n');
const mocks = {
  '@/lib/i18n/useT': 'export const useLocale = () => "ko";',
  '@/lib/generate-page-metadata': 'export const generatePageMetadata = x => x;',
  '@/app/_lib/auth-client': 'export const authFetch = () => {throw Error("Unexpected API call")};',
  '@/app/hooks/usePaidDeliveryScope': 'export const usePaidDeliveryScope = () => () => () => true;',
  '@/app/hooks/usePaidResume': 'export const usePaidResume = () => () => null, packPaidResumeArg = x => x, unpackPaidResumeArg = x => x;',
  '@/app/_lib/billing-client': `
    const block = () => {throw Error("Unexpected payment")};
    export const beginPaidFeatureGateCheck = block, completePaidFeatureGateCheck = block, failPaidFeatureGateCheck = block,
      primePaymentEligibility = block, runBillingCoinGate = block;
  `,
  '@/components/fortune/GenerationProgress': 'export default () => null;',
  '@/lib/dev-preview/core': 'export const readDevPreviewState = () => null;',
};
const entry = `
  ${globals}
  import {createRoot} from 'react-dom/client';
  import Page from './app/saju/compatibility/premium/page';
  import {SajuCompatPremiumReading as Reading} from './app/saju/compatibility/premium/result/SajuCompatPremiumResultClient';
  import {buildSajuCompatPremiumPreviewPayload} from './lib/dev-preview/fixtures/saju-compat-premium';
  import RecordFrame from './app/records/RecordFrame';
  import savedStyle from './app/records/view/saved-reading.module.css';
  import styles from './app/saju/compatibility/premium/premium.module.css';
  const sample = buildSajuCompatPremiumPreviewPayload('success').body.result;
  const saved = location.pathname === '/saved';
  const report = <Reading result={sample} saved={saved} />;
  const view = saved ? <RecordFrame title="두 사람의 궁합" reading="saju-compat" cover="compatibility" view="result">
    <div className={savedStyle.reader} data-saved-service="saju-compat-premium">{report}</div>
  </RecordFrame> : <main className={styles.page}>{report}</main>;
  createRoot(document.getElementById('root')).render(location.pathname === '/' ? <Page/> : view);
`;
const bundle = await build({
  stdin: {contents: entry, resolveDir: process.cwd(), loader: 'tsx'},
  bundle: true, write: false, outdir: '.tmp', platform: 'browser', format: 'iife', jsx: 'automatic',
  external: ['https://*', 'http://*'],
  plugins: [{name: 'offline', setup(builder) {
    builder.onResolve({filter: /.*/}, ({path, kind}) => {
      if (Object.hasOwn(mocks, path)) return {path, namespace: 'mock'};
      if (kind === 'url-token') return {path, external: true};
    });
    builder.onLoad({filter: /.*/, namespace: 'mock'}, ({path}) => ({contents: mocks[path], loader: 'tsx'}));
  }}],
});
const output = suffix => bundle.outputFiles.find(file => file.path.endsWith(suffix)).text;
const html = `<!doctype html><html lang="ko" class="font-noto-sans-kr-offline">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8">
<style>*{box-sizing:border-box}body,h1,h2,h3,p,fieldset,ol,ul{padding:0;margin:0}img{max-width:100%;height:auto}</style>
<link rel="stylesheet" href="/bundle.css"><div id="root"></div><script src="/bundle.js"></script></html>`;
const files = {
  '/bundle.css': {body: output('.css'), contentType: 'text/css'},
  '/bundle.js': {body: output('.js'), contentType: 'application/javascript'},
};
async function serve(route) {
  const {origin, pathname} = new URL(route.request().url());
  if (origin !== host || route.request().method() !== 'GET') return route.abort();
  if (['/', '/reading', '/saved'].includes(pathname)) return route.fulfill({body: html, contentType: 'text/html'});
  if (Object.hasOwn(files, pathname)) return route.fulfill(files[pathname]);
  const path = resolve(base, '.' + decodeURIComponent(pathname));
  if (path.startsWith(base + sep) && /\.(woff2?|ttf|otf|webp|svg|png)$/.test(path) && existsSync(path) && statSync(path).isFile()) {
    return route.fulfill({path});
  }
  return route.abort();
}

// Check actual line boxes including wrapped Korean labels. The page can be embedded in a dark host.
function checkLayout() {
  const issues = [];
  if (document.documentElement.scrollWidth > innerWidth) issues.push('Horizontal overflow');
  for (const img of document.images) if (!img.naturalWidth) issues.push(img.getAttribute('src'));
  for (const legend of document.querySelectorAll('legend')) {
    const bounds = legend.getBoundingClientRect();
    const field = legend.closest('fieldset');
    const first = field.querySelector('label').getBoundingClientRect();
    if (bounds.top < field.getBoundingClientRect().top - 1 || bounds.bottom > first.top + 1) issues.push(legend.innerText);
  }
  const rgb = value => value.match(/[\d.]+/g).map(Number);
  const luminance = color => color.slice(0, 3).map(n => n / 255)
    .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4)
    .reduce((total, n, i) => total + n * [.2126, .7152, .0722][i], 0);
  const lines = [];
  const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    if (!node.textContent.trim() || el.closest('select, svg, [hidden], [aria-hidden=true]') || !el.checkVisibility()) continue;
    const range = new Range();
    range.setStart(node, node.length - node.textContent.trimStart().length);
    range.setEnd(node, node.textContent.trimEnd().length);
    const boxes = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 1);
    if (!boxes.length) continue;
    // Test every stop of the saved reader's wash. A transparent background alone is not black.
    let colors = [];
    for (let surface = el; surface && !colors.length; surface = surface.parentElement) {
      const style = getComputedStyle(surface);
      const stops = style.backgroundImage.match(/rgba?\([^)]+\)/g) || [];
      colors = [...stops, style.backgroundColor].map(rgb).filter(c => c[3] !== 0);
    }
    const fg = luminance(rgb(getComputedStyle(el).color));
    for (const bg of colors.map(luminance)) {
      if ((Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05) < 4.5) issues.push('Low contrast: ' + node.textContent);
    }
    if (!el.closest('form')) continue;
    for (const r of boxes) {
      for (const prev of lines) {
        const overlapX = Math.min(r.right, prev.right) - Math.max(r.left, prev.left);
        const overlapY = Math.min(r.bottom, prev.bottom) - Math.max(r.top, prev.top);
        if (overlapX > 2 && overlapY > 2) issues.push('Overlapping text: ' + node.textContent);
      }
      lines.push(r);
    }
  }
  return issues;
}

const browser = await chromium.launch({headless: true});
const errors = [];
try {
  const page = await browser.newPage({locale: 'ko-KR', reducedMotion: 'reduce', serviceWorkers: 'block'});
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', serve);
  for (const width of [320, 360, 390, 430, 768, 1280]) {
    await page.setViewportSize({width, height: 844});
    for (const path of ['/', '/reading', '/saved']) {
      await page.goto(host + path);
      await page.locator(path === '/' ? '#compat-form' : 'article').first().waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(image => image.decode()));
      });
      if (path === '/') {
        await page.getByRole('link', {name: '두 사람 정보 입력하기'}).click();
        await page.locator('details summary').click();
        await page.locator('form [data-cd-birth-date]').first().fill('19940627');
        await page.locator('form select').first().selectOption('lunar');
        assert.equal(await page.locator('[data-cd-birth-date]').first().inputValue(), '1994-06-27');
        await page.getByText('시간 모름', {exact: true}).last().click();
      }
      for (const scale of path === '/' ? [100, 150, 200] : [100]) {
        await page.evaluate(size => document.documentElement.style.setProperty('font-size', size + '%', 'important'), scale);
        const issues = await page.evaluate(checkLayout);
        assert.deepEqual(issues, [], [path, width, scale, ...issues].join(' '));
      }
      if (path === '/') continue;
      const links = page.locator('article nav a');
      assert.equal(await links.count(), 4);
      for (const link of await links.all()) {
        await link.click();
        await page.waitForFunction(() => {
          const top = document.querySelector('main > div > nav')?.getBoundingClientRect().bottom || 0;
          const heading = document.getElementById(location.hash.slice(1))?.getBoundingClientRect();
          return heading && heading.top >= top && heading.bottom <= innerHeight;
        }, null, {timeout: 3000});
      }
    }
  }
  assert.deepEqual(errors, []);
  console.log('Premium compatibility: 6 widths, 18 form layouts, 12 reports and 48 chapter links passed.');
} finally {
  await browser.close();
}
