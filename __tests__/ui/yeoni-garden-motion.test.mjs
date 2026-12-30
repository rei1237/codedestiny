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
  Object.defineProperty(window, 'devicePixelRatio', { value: 3 });
  const media = Object.assign(new window.EventTarget(), { matches: false });
  const observers = new Map(), frames = new Map(), surfaces = new Set();
  let id = 0, now = 100, paints = 0, closedEyes = 0;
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
    return new Proxy({
      createLinearGradient: gradient, createRadialGradient: gradient,
      clearRect: () => { if (this.isConnected) paints++; },
      drawImage(image, x, _y, width) {
        // The second cell of the expression atlas is the closed eye.
        if (image.src?.endsWith('/pig.webp') && x === width) closedEyes++;
      },
    }, { get: (target, key) => target[key] ?? (() => {}) });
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
  function advance(ms, interval = 50) {
    const start = now, before = paints;
    for (let tick = 1; now < start + ms; tick++) {
      now = start + Math.min(ms, tick * interval);
      assert.equal(frames.size, 1, 'only one active animation loop');
      const [key, paint] = frames.entries().next().value;
      frames.delete(key);
      paint(now);
    }
    return paints - before;
  }

  await import('../../js/core/yeoni-garden.mjs');
  await import('../../js/core/home-yeoni.mjs');
  const portrait = document.querySelector('[data-home-yeoni]');
  await visible(portrait, true);
  await visible(portrait, true); // the lazy compact stage now observes the same button
  assert.equal(portrait.dataset.yeoniPlaying, 'true');
  assert.ok(portrait.querySelector('canvas').width <= 512, '홈 그림은 최대 512px');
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
  assert.ok(board.width >= tap.clientWidth && board.width <= tap.clientWidth * 2, '3배율에서도 최대 2배로 그린다');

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

  await t.test('같은 화면에서 동작을 다시 켜면 버튼과 쓰다듬기도 즉시 복구된다', () => {
    const pause = get('#pause');
    const width = board.width;
    pause.click();
    assert.equal(frames.size, 0);
    assert.equal(pause.getAttribute('aria-pressed'), 'true');
    assert.equal(tap.disabled, true);
    pause.click();
    assert.equal(frames.size, 1);
    assert.equal(board.width, width);
    assert.equal(tap.disabled, false, '다시 켜면 장면이 바뀌기 전에도 쓰다듬을 수 있다');
    assert.equal(pause.getAttribute('aria-pressed'), 'false');
    assert.equal(get('#pause span').textContent, '동작 멈추기');
    tap.click();
    assert.ok(get('#hint').hasAttribute('data-pet'));
    advance(2500);
    assert.ok(!get('#hint').hasAttribute('data-pet'));
  });

  await t.test('120Hz 화면에서 대사와 쓰다듬기는 초당 30회, 대기는 15회까지만 그린다', () => {
    const hz120 = 1000 / 120;
    const layers = surfaces.size;
    get('nav button:first-child').click();
    const speaking = advance(1000, hz120);
    assert.ok(speaking >= 29 && speaking <= 30, '대사 ' + speaking);
    advance(9000);
    const idle = advance(1000, hz120);
    assert.ok(idle >= 12 && idle <= 15, '대기 ' + idle);
    const before = closedEyes;
    tap.click();
    const petting = advance(1000, hz120);
    assert.ok(petting >= 29 && petting <= 30, '터치 ' + petting);
    assert.ok(closedEyes > before, '쓰다듬으면 눈웃음을 그린다');
    assert.equal(surfaces.size, layers, '동작마다 그림 레이어를 새로 만들지 않는다');
    advance(1500);
  });

  await t.test('그리기가 늦어져도 여러 장면의 12초 및 16초 기준이 밀리지 않는다', () => {
    const scenes = ['인사하기', '이야기하기', '차 한 잔', '책 펼치기'];
    for (const duration of [12000, 16000]) {
      get('nav button:first-child').click();
      if (duration === 16000) get('#slow').click();
      get('#auto').click();
      advance(1);
      const start = now;
      for (let i = 0; i < scenes.length; i++) {
        const boundary = start + duration * (i + 1);
        advance(350, 350); // A blocked main thread must not stretch the scene.
        advance(boundary - now - 100, 73);
        assert.equal(scene(), scenes[i]);
        advance(200, 73);
        assert.equal(scene(), scenes[(i + 1) % scenes.length]);
      }
    }
    get('#slow').click();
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
