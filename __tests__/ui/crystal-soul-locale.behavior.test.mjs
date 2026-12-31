import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '../../lib/payment/free-fortune-policy.mjs';
import { buildCrystalSoulV3Reading } from '../../lib/tarot/crystal-soul-reading.mjs';
import { getYeongnyangiDeckText } from '../../lib/tarot/yeongnyangi-deck-copy.mjs';

const adapters = {
  'next/navigation': 'export const usePathname = () => window.location.pathname;',
  'lucide-react': 'const Icon = () => null; export {Icon as Copy, Icon as Gem, Icon as Home, Icon as Loader2, Icon as RotateCcw, Icon as Share2, Icon as Sparkles};',
  '../../hooks/useCoinGate': 'export const useCoinGate = () => ({isPaying: false, ensurePaidAccess: async ({onPaid}) => ({ok: await onPaid()})});',
  '@/app/components/CraftedProductDisclosure': 'export default function Disclosure() { return null; }',
  '@/app/_lib/auth-client': 'export const authFetch = (...args) => window.fetch(...args);',
};

const bundle = await build({
  stdin: { contents: `
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import CrystalSoul from './app/tarot/crystal-soul/CrystalSoulTarotClient';
    const root = createRoot(document.getElementById('root'));
    root.render(React.createElement(CrystalSoul));
    window.unmountCrystal = () => root.unmount();
  `, resolveDir: process.cwd(), loader: 'jsx' },
  bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_EFFECTIVE_API_BASE_URL': '"https://fixture.invalid"',
    'process.env': '{}',
  },
  plugins: [{ name: 'crystal-test-adapters', setup(builder) {
    builder.onResolve({ filter: /^(next\/navigation|lucide-react|\.\.\/\.\.\/hooks\/|@\/app\/)/ },
      ({path}) => Object.hasOwn(adapters, path) ? {path, namespace: 'adapter'} : undefined);
    builder.onLoad({ filter: /.*/, namespace: 'adapter' }, ({path}) => ({contents: adapters[path]}));
  } }],
});

async function waitFor(read, message) {
  const until = Date.now() + 6000;
  while (Date.now() < until) {
    const value = read();
    if (value) return value;
    await delay(15);
  }
  assert.fail(message);
}

test('a late app language updates the crystal reader, retains card identity and marks the Korean reading', async () => {
  const dom = new JSDOM('<div id="root"></div>', {
    url: 'https://fixture.invalid/tarot/crystal-soul/?lang=ko', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const win = dom.window, doc = win.document;
  const one = selector => doc.querySelector(selector);
  const all = selector => Array.from(doc.querySelectorAll(selector));
  const requests = [];
  const cards = ['M01', 'W04', 'C12', 'C07', 'W08'].map((code, i) => ({code, orientation: i % 2 ? 'reversed' : 'upright'}));
  const payload = buildCrystalSoulV3Reading({gem: {id: 'amethyst'}, cards});
  const reading = payload.readingData;
  win.localStorage.setItem('cd_lang', 'en');
  win.fetch = async (url, init = {}) => {
    const pathname = new URL(url, win.location.href).pathname;
    const method = init.method || 'GET';
    requests.push([method, pathname]);
    if (method === 'GET' && /^\/i18n\/(ko|en)\.json$/.test(pathname)) {
      return new Response(readFileSync(new URL('../../public' + pathname, import.meta.url)));
    }
    assert.deepEqual([method, pathname], ['POST', '/api/tarot/crystal-soul']);
    assert.equal(JSON.parse(init.body).gem.id, 'amethyst');
    return Response.json(payload);
  };
  function appLanguage(lang) {
    win.__cdAppLanguage = lang;
    win.dispatchEvent(new win.CustomEvent('cd:locale-ready', {detail: {lang, source: 'android'}}));
  }

  try {
    // This fixture exercises the translated promotional CTA. Only the page clock is fixed.
    win.Date.now = () => Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT) - 60_000;
    win.eval(bundle.outputFiles[0].text);
    await waitFor(() => one('.crystal-title-row h1')?.textContent === '원석 소울 타로', 'Korean query before the Android locale arrives');
    assert.equal(one('#crystal-reading-language'), null);
    appLanguage('en');
    const disclosure = await waitFor(() => one('#crystal-reading-language'), 'English language disclosure at gem selection');
    assert.match(disclosure.textContent, /in Korean/i);
    assert.equal(one('.gem-grid').getAttribute('aria-describedby'), disclosure.id);

    one('.gem-card').click();
    const rub = await waitFor(() => one('.rub-stage'), 'crystal rubbing stage');
    for (const [type, x] of [['pointerdown', 0], ['pointermove', 230], ['pointerup', 230]]) {
      rub.dispatchEvent(new win.PointerEvent(type, {pointerId: 1, bubbles: true, clientX: x}));
    }
    const open = await waitFor(() => {
      const button = one('.crystal-primary-button');
      return button?.textContent === 'Open card reading (Free)' && button;
    }, 'the CTA and free price both use the selected app language');
    open.click();
    await waitFor(() => all('.tarot-card').length === 5, 'five cards from the local reading');
    const buttons = all('.tarot-card');
    for (const button of buttons.slice(0, 4)) button.click();
    await waitFor(() => all('.card-reading-bubble').length === 4, 'the first four interpretations open individually');
    assert.equal(one('.reading-result'), null);
    buttons[4].click();
    await waitFor(() => all('.result-card').length === 5, 'full reading after the fifth reveal');

    const details = all('.result-card');
    for (const [i, direction] of [[0, 'Upright'], [1, 'Reversed']]) {
      const name = getYeongnyangiDeckText('tarot.' + cards[i].code + '.name', 'en');
      const caption = name + ' · ' + direction;
      assert.equal(details[i].querySelector('h3').textContent, caption);
      assert.equal(buttons[i].getAttribute('aria-label'), caption);
      assert.equal(details[i].querySelector('img').alt, name + ' ' + direction);
      assert.equal(buttons[i].querySelector('img').classList.contains('is-reversed'), cards[i].orientation === 'reversed');
    }
    for (const [i, detail] of details.entries()) {
      // 카드 풀이는 위에서 펼친 카드가 말하고, 상세에는 원석 풀이만 싣는다(같은 문단 반복 금지).
      const paragraph = detail.querySelector('p');
      assert.equal(paragraph.textContent, reading.cards[i].gem_reading);
      assert.ok(!detail.textContent.includes(reading.cards[i].reading));
      assert.equal(all('.card-reading-bubble > p')[i].lang, 'ko');
      assert.equal(paragraph.closest('[lang]').lang, 'ko');
      assert.equal(detail.querySelector('h3').closest('[lang]').lang, 'en');
    }
    assert.equal(one('.synthesis-panel').lang, 'ko');
    assert.equal(one('.ai-fortune-prompt pre').textContent, reading.ai_fortune_prompt);
    assert.equal(one('.ai-fortune-prompt pre').lang, 'ko');

    appLanguage('ko');
    await waitFor(() => one('.crystal-soul-shell').lang === 'ko', 'switch to Korean with the spread open');
    assert.deepEqual(all('.result-card h3').map(el => el.textContent), reading.cards.map(card => card.card_name + ' · ' + card.direction));
    assert.deepEqual(all('.result-card > div > p:first-of-type').map(el => el.textContent), reading.cards.map(card => card.gem_reading));
    assert.deepEqual(requests.filter(([method]) => method !== 'GET'), [['POST', '/api/tarot/crystal-soul']]);
    assert.ok(requests.filter(([method]) => method === 'GET').every(([, pathname]) => pathname.startsWith('/i18n/')));
  } finally {
    win.unmountCrystal?.();
    win.close();
  }
});
