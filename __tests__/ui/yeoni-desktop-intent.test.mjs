import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

for (const trigger of ['feature', 'idle']) {
  test('desktop greetings leave unrelated features deferred until ' + trigger, t => {
    const { window } = new JSDOM(`<link data-cd-noncritical-style-src="/reading.css" media="print">
      <body><button data-home-yeoni><canvas></canvas></button>
      <button data-yeoni-greet><span>연이에게 인사하기</span></button>
      <button data-action="openTarot">타로</button>
      <script data-cd-lazy-src="/dream.js"></script></body>`,
    { url: 'https://fixture.invalid/ggulggul/', runScripts: 'outside-only' });
    t.after(() => window.close());
    const { document } = window;
    Object.defineProperty(document, 'readyState', { value: 'complete' });
    const timers = new Map();
    const loaded = [];
    window.matchMedia = () => ({ matches: false });
    window.requestIdleCallback = cb => cb();
    window.setTimeout = (cb, ms) => timers.set(ms, cb);
    window.__cdLoadScriptOnce = async src => { loaded.push(src); };
    for (const loader of ['cd-lazy-feature-loader', 'noncritical-defer-loader']) {
      window.eval(readFileSync(new URL('../../js/' + loader + '.js', import.meta.url), 'utf8'));
    }
    const link = document.querySelector('link');
    for (const selector of ['canvas', 'span', '[data-yeoni-greet]', '[data-home-yeoni]']) {
      for (const event of ['pointerdown', 'touchstart', 'keydown', 'click']) {
        document.querySelector(selector).dispatchEvent(new window.Event(event, { bubbles: true }));
      }
    }
    assert.deepEqual(loaded, []);
    assert.equal(link.getAttribute('href'), null);
    if (trigger === 'feature') {
      document.querySelector('[data-action]').click();
    } else {
      timers.get(22000)();
      timers.get(24000)();
    }
    assert.deepEqual(loaded, ['/dream.js']);
    assert.equal(link.getAttribute('href'), '/reading.css');
  });
}
