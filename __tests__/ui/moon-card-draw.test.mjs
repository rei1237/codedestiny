import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { attachMoonCardDraw, DRAW_TIMING } from '../../lib/navigation/moon-card-draw.mjs';
import { HOME_DRAW_COPY } from '../../lib/marketing/home-draw-copy.mjs';

// 공용 홈 `/` 두 장 카드(2026-12-14 「카드 속으로」). 실제 컨트롤러를 jsdom 에서 돌리고, 이동·시계·미디어 쿼리·카드 위치만 대신한다.
function fixture(t, { reduced = false, fine = true, random = () => 0.9 } = {}) {
  const dom = new JSDOM(`<!doctype html><div data-draw-root data-draw-variant="hero">
    <ul data-cd-cross-sell="/">
      <li><a href="/ggulggul/" data-draw-card data-home-card data-side="ggulggul" data-live="꽃정원으로"><span data-draw-art><img src="/yeoni.webp"></span>연이</a></li>
      <li><a href="/yeongnyangi/" data-draw-card data-home-card data-side="yeongnyangi" data-live="점술방으로"><span data-draw-art><img src="/yn.webp"></span>영냥이</a></li>
    </ul>
    <button type="button" data-draw-random data-live-shuffle="섞는 중">섞기</button>
    <div data-draw-portal><span data-draw-portal-art></span></div>
    <p aria-live="polite" data-draw-live></p>
  </div>`, { url: 'https://example.test/' });
  const win = dom.window;
  let now = 0, seq = 0;
  const queue = new Map();
  win.setTimeout = (fn, ms) => { queue.set(++seq, { fn, at: now + ms }); return seq; };
  win.clearTimeout = id => { queue.delete(id); };
  // 예약 시각 순서대로 시계를 옮기며 실행한다(타이머 안에서 잡은 다음 타이머도 제때 돈다).
  const advance = ms => {
    const end = now + ms;
    for (;;) {
      const due = [...queue].filter(([, job]) => job.at <= end).sort((x, y) => x[1].at - y[1].at)[0];
      if (!due) break;
      queue.delete(due[0]);
      now = due[1].at;
      due[1].fn();
    }
    now = end;
  };
  win.matchMedia = query => ({ matches: query.includes('reduce') ? reduced : fine, addEventListener() {}, removeEventListener() {} });
  const doc = win.document;
  doc.querySelectorAll('[data-draw-art]').forEach((art, index) => { art.getBoundingClientRect = () => ({ left: 20 + index * 180, top: 300, width: 160, height: 240 }); });
  const root = doc.querySelector('[data-draw-root]');
  const navigations = [], prefetched = [], events = [];
  const detach = attachMoonCardDraw(root, {
    navigate: href => navigations.push(href),
    prefetch: href => prefetched.push(href),
    track: (name, params) => events.push({ name, ...params }),
    random,
  });
  t.after(() => { detach(); win.close(); });
  const [yeoni, yn] = doc.querySelectorAll('[data-draw-card]');
  const click = node => node.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  return { win, doc, root, yeoni, yn, click, advance, navigations, prefetched, events, portal: doc.querySelector('[data-draw-portal]'), portalArt: doc.querySelector('[data-draw-portal-art]'), live: doc.querySelector('[data-draw-live]') };
}

test('picking a card reveals the animal, then moves on within 650ms', t => {
  const f = fixture(t);
  assert.equal(f.root.hasAttribute('data-home-card-motion'), true, 'the shell hard-nav guard must leave the deck alone');
  const event = new f.win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
  f.yeoni.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(f.root.dataset.drawState, 'revealing');
  assert.ok('selected' in f.yeoni.dataset);
  assert.ok('dimmed' in f.yn.dataset);
  assert.equal(f.live.textContent, '꽃정원으로');
  assert.deepEqual(f.events, [{ name: 'home_card_pick', side: 'ggulggul', method: 'pick', variant: 'hero' }]);
  assert.deepEqual(f.prefetched, ['/ggulggul/'], 'the destination is warmed at the tap');
  f.advance(DRAW_TIMING.reveal);
  assert.equal(f.root.dataset.drawState, 'diving');
  assert.equal(f.portal.getAttribute('data-side'), 'ggulggul', 'the arrival colour follows the drawn world');
  assert.equal(f.portalArt.style.left, '20px', 'the dive starts exactly where the card is');
  assert.equal(f.portalArt.style.width, '160px');
  assert.match(f.portalArt.style.backgroundImage, /yeoni\.webp/, 'the dive reuses the card art already loaded');
  assert.deepEqual(f.navigations, []);
  f.advance(DRAW_TIMING.dive);
  assert.deepEqual(f.navigations, ['/ggulggul/']);
  assert.equal(f.win.sessionStorage.getItem('cd-draw-arrival'), 'ggulggul', 'the garden plays its petal landing only after this dive');
  assert.ok(DRAW_TIMING.reveal + DRAW_TIMING.dive <= 650, 'tap to navigation stays within 650ms');
  f.click(f.yn);
  f.advance(5000);
  assert.deepEqual(f.navigations, ['/ggulggul/'], 'a second card cannot be drawn');
});

test('shuffle draws one card at random, then enters it the same way', t => {
  const f = fixture(t, { random: () => 0.9 });
  f.click(f.doc.querySelector('[data-draw-random]'));
  assert.equal(f.root.dataset.drawState, 'shuffling');
  assert.equal(f.live.textContent, '섞는 중');
  f.click(f.yeoni);
  assert.equal('selected' in f.yeoni.dataset, false, 'cards ignore taps while shuffling');
  f.advance(DRAW_TIMING.shuffle);
  assert.ok('selected' in f.yn.dataset);
  assert.equal(f.events.at(-1).method, 'random');
  f.advance(DRAW_TIMING.reveal + DRAW_TIMING.dive);
  assert.deepEqual(f.navigations, ['/yeongnyangi/']);
  assert.equal(f.win.sessionStorage.getItem('cd-draw-arrival'), 'yeongnyangi', 'the night room plays its star-dust arrival only after this dive');
});

test('the chosen illustration opens without flipping, even after scrolling', t => {
  const f = fixture(t);
  let animation;
  f.portalArt.animate = (frames, settings) => {
    animation = { frames, settings };
    return { cancel() { animation = null; } };
  };
  f.click(f.yn);
  const { frames, settings } = animation;
  assert.equal(settings.duration, DRAW_TIMING.reveal + DRAW_TIMING.dive);
  assert.match(frames[0].transform, /translate3d\(0px,0px,0\)/);
  assert.ok(frames.every(frame => !frame.transform.includes('rotateY')), 'the portrait stays face up during the reveal');
  const open = frames.at(-2);
  assert.equal(open.offset, DRAW_TIMING.reveal / settings.duration);
  assert.ok(open.transform.startsWith(`translate3d(${f.win.innerWidth / 2 - 280}px,${f.win.innerHeight / 2 - 420}px,0)`));
  assert.equal(f.portal.hasAttribute('data-from-animal'), false);
  const finalScale = Number(frames.at(-1).transform.match(/scale\(([\d.]+)\)$/)?.[1]);
  assert.ok(160 * finalScale >= f.win.innerWidth && 240 * finalScale >= f.win.innerHeight, 'portal fills the viewport');
  f.win.dispatchEvent(new f.win.Event('pageshow'));
  assert.equal(animation, null);
  f.advance(1000);
  assert.deepEqual(f.navigations, []);
});

test('selecting an animal keeps its form and returning clears only the portal', t => {
  const f = fixture(t);
  f.yn.parentElement.dataset.animal = 'true';
  f.click(f.yn);
  assert.equal(f.portal.hasAttribute('data-from-animal'), true);
  assert.equal(f.portal.getAttribute('data-side'), 'yeongnyangi');
  f.advance(DRAW_TIMING.reveal + DRAW_TIMING.dive);
  assert.deepEqual(f.navigations, ['/yeongnyangi/']);
  f.win.dispatchEvent(new f.win.Event('pageshow'));
  assert.equal(f.portal.hasAttribute('data-from-animal'), false);
  assert.equal(f.yn.parentElement.dataset.animal, 'true');
  f.yeoni.parentElement.dataset.animal = 'false';
  f.click(f.yeoni);
  assert.equal(f.portal.hasAttribute('data-from-animal'), false);
});

test('a failed animation still opens the original link once', t => {
  const f = fixture(t);
  f.portalArt.animate = () => { throw new Error('animation unsupported'); };
  f.click(f.yeoni);
  f.advance(1000);
  assert.deepEqual(f.navigations, ['/ggulggul/']);
});

test('reduced motion skips the reveal and dive and moves on at the tap', t => {
  const f = fixture(t, { reduced: true });
  f.click(f.yeoni);
  assert.deepEqual(f.navigations, ['/ggulggul/']);
  assert.equal(f.portal.hasAttribute('data-side'), false, 'no covering layer is drawn');
  assert.equal(f.win.sessionStorage.getItem('cd-draw-arrival'), null, 'no dive, so no arrival petals');
  assert.equal(f.events.at(-1).side, 'ggulggul');
  f.win.dispatchEvent(new f.win.Event('pageshow'));
  f.click(f.yn);
  assert.deepEqual(f.navigations, ['/ggulggul/', '/yeongnyangi/']);
  assert.equal(f.win.sessionStorage.getItem('cd-draw-arrival'), null, 'no dive, so no arrival stars either');
});

test('Space draws, modified clicks stay native, and pageshow lifts the covering layer', t => {
  const f = fixture(t);
  const meta = new f.win.MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true });
  f.yeoni.dispatchEvent(meta);
  assert.equal(meta.defaultPrevented, false);
  f.yn.dispatchEvent(new f.win.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
  assert.ok('selected' in f.yn.dataset);
  f.advance(DRAW_TIMING.reveal);
  assert.equal(f.portal.getAttribute('data-side'), 'yeongnyangi');
  // 뒤로가기로 돌아온 화면(bfcache)이 덮인 채 남지 않는다.
  f.win.dispatchEvent(new f.win.Event('pageshow'));
  assert.equal(f.root.dataset.drawState, 'idle');
  assert.equal(f.portal.hasAttribute('data-side'), false);
  assert.equal(f.portalArt.getAttribute('style'), null);
  assert.equal('selected' in f.yn.dataset || 'dimmed' in f.yeoni.dataset, false);
  f.advance(5000);
  assert.deepEqual(f.navigations, []);
});

test('the hero keeps record, proof link and disclaimer together and draws the two cards once', () => {
  for (const [key, text] of Object.entries(HOME_DRAW_COPY)) {
    assert.doesNotMatch(text, /적중|방식까지|맞힌|맞춘|대통령/, `${key} must not carry record claims; trust-record.mjs owns them`);
  }
  const hero = readFileSync('app/components/HomeLandingSections.tsx', 'utf8');
  const section = hero.slice(hero.indexOf('aria-labelledby="webServiceTitle"'), hero.indexOf('{/* 2. 두 세계'));
  for (const piece of ['{RECORD_LEAD}', 'trustRecordCopy.href', 'home.hero.disclaimer', '<MoonCardDraw', 'id="home-cards"']) assert.ok(section.includes(piece), piece);
  assert.equal(hero.match(/<MoonCardDraw/g)?.length, 1, 'the card pair appears once, in the hero');
  const page = readFileSync('app/page.js', 'utf8');
  assert.doesNotMatch(page, /<MoonCardDraw/, 'the landing end links back to the hero cards instead of drawing them again');
  assert.match(page, /href="#home-cards"/);
  const draw = readFileSync('app/components/MoonCardDraw.tsx', 'utf8');
  assert.match(draw, /<a href=\{card\.href\}[^>]*\n?[^>]*data-draw-card=""/, 'cards are real links before hydration');
  assert.doesNotMatch(draw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''), /[가-힣]/, 'visible strings come from lib/marketing/home-draw-copy.mjs');
  const css = readFileSync('app/components/moon-card-draw.module.css', 'utf8');
  // 반복 움직임은 MoonCardDraw 가 게이트(useSpritePlaybackGate·쉬는 틈·저사양 제외) 뒤에 붙이는 data-motion="on" 아래에만 둔다(F, 2026-12-23).
  const ungated = css.replace(/\.draw\[data-motion="on"\][^{]*\{[^}]*\}/g, '');
  assert.doesNotMatch(ungated, /\binfinite\b/, 'no ungated endlessly repeating motion on the entry cards');
  assert.match(css, /\.draw\[data-motion="on"\] \.front picture img \{[^}]*infinite/, 'breathing lives behind the motion gate');
  assert.match(css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)')), /\.front picture, \.front picture img \{ transform: none !important; animation: none !important; \}/, 'reduced motion stops the gated motion');
  assert.match(draw, /useSpritePlaybackGate/);
  assert.match(draw, /requestIdleCallback/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
