import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import { JSDOM } from 'jsdom';

test('꽃정원 진입부터 닫기까지 한 화면에서만 연이가 움직인다', async (t) => {
  const { window } = new JSDOM(`<section data-home-hero><div class="yh-character">
    <button data-home-yeoni data-form="pig"><img><span data-face></span><span class="yh-reaction-art"></span></button>
    <button data-yeoni-greet><span data-yeoni-speech></span></button>
    </div></section>`, { url: 'https://example.test/ggulggul/', pretendToBeVisual: true });
  const { document } = window;
  const media = Object.assign(new window.EventTarget(), { matches: false });
  const observers = new Map(), frames = new Map(), surfaces = new Set();
  let id = 0, now = 100;
  class IntersectionObserver {
    constructor(callback) { this.callback = callback; }
    observe(node) { this.node = node; observers.set(node, this.callback); }
    disconnect() { observers.delete(this.node); }
  }
  window.IntersectionObserver = IntersectionObserver;
  window.Path2D = class { moveTo() {} lineTo() {} quadraticCurveTo() {} closePath() {} };
  window.HTMLImageElement.prototype.decode = async () => {};
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { this.dispatchEvent(new window.Event('close')); };
  Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', { get: () => 390 });
  // Stub raster operations only. The real renderer creates and releases all its own layers.
  const gradient = () => ({ addColorStop() {} });
  window.HTMLCanvasElement.prototype.getContext = function () {
    surfaces.add(this);
    return new Proxy({ createLinearGradient: gradient, createRadialGradient: gradient },
      { get: (target, key) => target[key] ?? (() => {}) });
  };
  const globals = {
    window, document, IntersectionObserver, matchMedia: () => media,
    requestAnimationFrame(fn) { frames.set(++id, fn); return id; },
    cancelAnimationFrame(key) { frames.delete(key); },
  };
  for (const name of ['location', 'localStorage', 'navigator', 'customElements', 'HTMLElement',
    'HTMLDialogElement', 'Image', 'AbortController', 'devicePixelRatio']) globals[name] = window[name];
  for (const [key, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => before ? Object.defineProperty(globalThis, key, before) : delete globalThis[key]);
  }
  t.after(() => window.close());
  const visible = async (node, isIntersecting) => {
    for (const [target, notify] of [...observers]) if (target === node) notify([{ target, isIntersecting }]);
    await flush();
  };
  function advance(ms) {
    for (let end = now + ms; now < end;) {
      now += 50;
      assert.equal(frames.size, 1, 'only one active animation loop');
      const [key, paint] = frames.entries().next().value;
      frames.delete(key);
      paint(now);
    }
  }

  await import('../../js/core/yeoni-garden.mjs');
  await import('../../js/core/home-yeoni.mjs');
  const portrait = document.querySelector('[data-home-yeoni]');
  await visible(portrait, true);
  await visible(portrait, true); // the lazy compact stage now observes the same button
  assert.equal(portrait.dataset.yeoniPlaying, 'true');
  const invite = document.querySelector('.yh-garden-invite');
  invite.click();
  await flush();
  assert.equal(frames.size, 0);
  assert.equal(portrait.querySelector('canvas').width, 1);
  const host = document.querySelector('[data-yeoni-garden]');
  const get = (selector) => host.shadowRoot.querySelector(selector);
  const tap = get('#tap'), board = get('canvas');
  const scene = () => get('nav [aria-pressed=true]').textContent.trim();
  await visible(tap, true);
  assert.ok(board.width > 1);

  await t.test('기본 12초, 느리게 16초 후 다음 장면을 연다', () => {
    advance(11900);
    assert.equal(scene(), '인사하기');
    advance(300);
    assert.equal(scene(), '이야기하기');
    get('#slow').click();
    advance(15600);
    assert.equal(scene(), '이야기하기');
    advance(400);
    assert.equal(scene(), '차 한 잔');
    get('#slow').click();
  });

  await t.test('쓰다듬기와 정지 중에 장면을 넘기지 않고 이어 본다', () => {
    advance(11200);
    for (const [type, clientX] of [['pointerdown', 20], ['pointermove', 55]]) {
      tap.dispatchEvent(Object.assign(new window.MouseEvent(type, { clientX }), { isPrimary: true }));
    }
    assert.ok(get('#hint').hasAttribute('data-pet'));
    advance(1100);
    assert.equal(scene(), '차 한 잔');
    get('#pause').click();
    assert.equal(frames.size, 0);
    now += 60000;
    get('#pause').click();
    advance(300);
    assert.equal(scene(), '차 한 잔');
    advance(1300);
    assert.equal(scene(), '책 펼치기');
    assert.ok(!get('#hint').hasAttribute('data-pet'));
  });

  await t.test('화면 밖에서 레이어 해제, 돌아오면 선택한 장면 복구, 닫으면 홈 재개', async () => {
    get('nav button:nth-child(2)').click();
    await visible(tap, false);
    assert.equal(frames.size, 0);
    assert.ok(surfaces.size > 2 && [...surfaces].every(c => c.width === 1 && c.height === 1));
    now += 60000;
    await visible(tap, true);
    advance(13000);
    assert.equal(scene(), '이야기하기');
    assert.ok(board.width > 1);
    get('#close').click();
    await flush();
    assert.ok(!host.isConnected && !observers.has(tap));
    assert.equal(board.width, 1);
    assert.equal(document.activeElement, invite);
    assert.equal(portrait.dataset.yeoniPlaying, 'true');
    advance(100);
  });
});
