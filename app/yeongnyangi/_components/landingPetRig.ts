// Joint anchors and silhouette masks use the original 800 × 800 hero coordinates.
// Keep only the occupied bounds of each layer. A phone never allocates six full-size textures.
type Region = [x: number, y: number, w: number, h: number];
type Spring = { position: number; velocity: number };
type Canvas = CanvasRenderingContext2D;
type Gesture = 'cheek' | 'tail' | 'paw' | 'wink' | 'speak';
export type LandingRig = { dispose(): void; respond(gesture: Gesture): void; pause(value: boolean): void };

const clamp = (n: number, low = -1, high = 1) => Math.max(low, Math.min(high, n));
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (value: number) => {
  const n = clamp(value, 0, 1);
  return n * n * (3 - 2 * n);
};
const tau = Math.PI * 2;
const spring = (): Spring => ({ position: 0, velocity: 0 });

function settle(point: Spring, target: number, speed: number, dt: number, drag = .89) {
  for (let i = 0; i < 3; i++) {
    const force = (target - point.position) * speed * speed - 2 * speed * drag * point.velocity;
    point.velocity += force * dt / 3;
    point.position += point.velocity * dt / 3;
  }
  return point.position;
}

function makeLayers(image: HTMLImageElement) {
  function crop(bounds: Region, shape: string, holes: string[] = []) {
    const [x, y, width, height] = bounds;
    const layer = document.createElement('canvas');
    layer.width = width;
    layer.height = height;
    const brush = layer.getContext('2d');
    if (!brush) throw new Error('Missing pet drawing surface');
    brush.translate(-x, -y);
    brush.clip(new Path2D(shape));
    brush.drawImage(image, 0, 0, 800, 800);
    brush.globalCompositeOperation = 'destination-out';
    for (const hole of holes) brush.fill(new Path2D(hole));
    return {
      draw: (ctx: Canvas) => ctx.drawImage(layer, x, y, width, height),
      free: () => { layer.width = layer.height = 1; },
    };
  }
  const tassel = 'M53 282 L111 280 L134 281 L139 453 L47 452Z';
  // Leave fur and the edge of the hat over the rotating ear to cover its pivot.
  const socket = 'M439 -8 H645 V158 L585 151 L524 132 L474 120 L449 110 Q451 83 479 49 L481 36 Z';
  return {
    tail: crop([568, 358, 232, 306], 'M570 388 Q654 359 681 368 L792 403 L790 632 L683 664 Q662 630 648 592 L621 572 L616 565 L616 514 L570 480 Z'),
    body: crop([0, 380, 740, 420], 'M10 820 L8 504 L231 464 L251 443 L290 420 L330 406 L372 411 L490 404 L531 385 L555 393 L562 447 L576 485 L592 516 L618 550 L623 566 L642 578 L650 585 L658 607 L672 630 L687 646 L733 709 L785 816 Z'),
    head: crop([0, 0, 800, 450], 'M0 0 H800 V367 L696 376 L607 365 L558 400 L547 395 Q526 409 506 410 L496 439 L479 422 L458 436 L423 431 L405 439 L381 425 L371 382 Q340 337 311 366 Q289 397 320 417 L289 433 L242 449 L135 437 L0 446Z', [tassel, socket]),
    tassel: crop([46, 278, 96, 178], tassel),
    ear: crop([420, 0, 220, 188], 'M422 -8 H639 V170 L588 185 L546 166 L512 159 L443 141 L422 115 Q429 74 460 43 Z'),
    chin: crop([246, 334, 148, 204], 'M311 421 Q283 403 301 365 Q326 337 368 375 Q392 399 384 453 Q386 494 363 524 L362 534 Q326 525 286 535 Q253 489 311 421Z'),
  };
}

export function startLandingPortrait(
  surface: HTMLCanvasElement,
  image: HTMLImageElement,
  eyes: HTMLImageElement,
  mobile: boolean,
): LandingRig {
  const context = surface.getContext('2d');
  if (!context || !image.naturalWidth || eyes.naturalWidth !== 972 || eyes.naturalHeight !== 160) {
    throw new Error('Missing pet portrait or incompatible eye sheet');
  }
  const ctx: Canvas = context;
  const layers = makeLayers(image);
  const look = [
    new Path2D('M311 320 Q350 316 387 303 Q390 337 355 338 Q316 338 311 335Z'),
    new Path2D('M468 280 Q500 267 533 247 Q547 282 511 296 Q478 304 468 280Z'),
  ];
  const lids = [
    new Path2D('M261 305 Q316 282 403 276 L407 340 Q340 350 281 351Z'),
    new Path2D('M445 274 L540 214 L566 229 Q560 295 477 311Z'),
  ];
  const faceX = spring(), faceY = spring(), eyeX = spring(), eyeY = spring();
  const tilt = spring(), bob = spring(), swing = spring();
  let now = 0, last = 0, frame = 0, nextLook = 1.9, focusUntil = 0;
  let nextPaint = 0;
  let blinkAt = 1.5, blinkLength = .19, blinkTwice = false, earAt = 2.1;
  let x = 0, y = 0, gesture: Gesture = 'speak', gestureAt = -5;
  let paused = false, disposed = false;
  let pointer: {x: number; y: number; touch: boolean} | null = null;

  function ellipse(x: number, y: number, rx: number, ry: number, color: string, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function joint(x: number, y: number, rotation: number, dx: number, dy: number, paint: () => void) {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    ctx.rotate(rotation);
    ctx.translate(-x, -y);
    paint();
    ctx.restore();
  }
  function gaze(index: number, dx: number, dy: number, blink: number) {
    ctx.save();
    ctx.clip(look[index]);
    ctx.drawImage(image, dx * 6.2, dy * 2.9, 800, 800);
    ctx.restore();
    if (blink < .01) return;
    // The existing transparent three-cell blink patch shares these anchors with the hero.
    ctx.save();
    ctx.clip(lids[index]);
    ctx.globalAlpha = clamp(blink * 2.6, 0, 1);
    ctx.drawImage(eyes, 0, 0, 324, 160, 252, 200, 324, 160);
    if (blink > .32) {
      ctx.globalAlpha = ease((blink - .32) / .61);
      ctx.drawImage(eyes, 324, 0, 324, 160, 252, 200, 324, 160);
    }
    ctx.restore();
  }
  function paint(dt: number) {
    const age = now - gestureAt;
    const intensity = ease(age / .23) * (1 - ease((age - .68) / .61));
    const rub = gesture === 'cheek' ? intensity : 0;
    const tail = gesture === 'tail' ? intensity : 0;
    const wink = gesture === 'wink' ? intensity : 0;
    const high = gesture === 'paw' ? Math.sin(age * 10.5) * intensity : 0;
    const fx = settle(faceX, x, 8, dt), fy = settle(faceY, y, 8, dt);
    const ex = settle(eyeX, x, 20, dt), ey = settle(eyeY, y, 20, dt);
    const inhale = Math.sin(now * 1.79) + .13 * Math.sin(now * 3.58 - .4);
    const flick = clamp((now - earAt) / .44, 0, 1);
    const twitch = Math.sin(flick * tau) * Math.sin(flick * Math.PI);
    const roll = settle(tilt, .053 * fx + .012 * Math.sin(now * 1.12) + rub * .087 + high * .043 - wink * .058, 10, dt, .75);
    const lift = settle(bob, fy * 7 - inhale * 3 - rub * 8 + high * 4, 10, dt);
    const sway = settle(swing, .053 * Math.sin(now * 2.2) - roll * 1.9 - tilt.velocity * .46 - twitch * .18, 9, dt, .4);
    const swish = .091 * Math.sin(now * 2.3) + .029 * Math.sin(now * 3.7) + tail * .17 * Math.sin(age * 10) - fx * .04;
    const ear = .032 * Math.sin(2.36 * now) + .145 * twitch + rub * .045 * Math.sin(age * 13) - fx * .03;
    const progress = clamp((now - blinkAt) / blinkLength, 0, 1);
    const closed = Math.min(ease(progress / .37), ease((1 - progress) / .47));
    ctx.setTransform(surface.width / 896, 0, 0, surface.height / 896, 0, 0);
    ctx.clearRect(0, 0, 896, 896);
    ctx.translate(48, 48);
    joint(653, 605, swish, -3, 1, () => layers.tail.draw(ctx));
    ellipse(649, 598, 14, 41, '#f2e6ed', -.49);
    ctx.save();
    ctx.translate(394, 732);
    ctx.scale(1 + inhale * .003, 1 + inhale * .009);
    ctx.translate(-394, -732);
    layers.body.draw(ctx);
    ellipse(428, 413, 99, 34, '#272337', -.145);
    ellipse(338, 444, 42, 69, '#f8f1f0', .36);
    ctx.restore();
    joint(338, 505, roll * .55, fx * 4, lift * .61, () => layers.chin.draw(ctx));
    joint(402, 418, roll, fx * 8, lift, () => {
      joint(110, 282, sway, 0, -2, () => layers.tassel.draw(ctx));
      ellipse(509, 134, 78, 31, '#fbf6f4', .23);
      joint(487, 118, ear, 0, 2, () => layers.ear.draw(ctx));
      layers.head.draw(ctx);
      gaze(0, ex, ey, Math.max(closed, rub, wink));
      gaze(1, ex, ey, Math.max(closed, rub));
      const voice = age < 1.55 ? Math.sin(Math.PI * age / 1.55) * Math.max(0, .32 + .68 * Math.sin(age * 21)) : 0;
      if (voice > .12) joint(431, 326, -.25, 0, 0, () => {
        ellipse(431, 328, 17, 12, '#f9f3f2');
        ctx.strokeStyle = '#633245';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(430, 313);
        ctx.lineTo(431, 321);
        ctx.quadraticCurveTo(436, 326, 442, 325);
        ctx.moveTo(431, 321);
        ctx.quadraticCurveTo(424, 326, 420, 325);
        ctx.stroke();
        ellipse(431, 326 + voice * 3, 6, 1 + voice * 6, '#803949');
        ellipse(431, 328 + voice * 4, 4, voice * 2.2, '#ed8f9e');
      });
    });
  }

  function fit() {
    const size = Math.round(clamp(surface.clientWidth * Math.min(2.5, window.devicePixelRatio || 1), mobile ? 352 : 800, mobile ? 560 : 896));
    if (surface.width === size) return;
    surface.width = surface.height = size;
    if (!paused && !disposed) paint(0);
  }
  function point(e: PointerEvent) {
    if (!e.isPrimary || paused) return;
    pointer = {x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch'};
  }
  function tick(ms: number) {
    if (paused || disposed || document.hidden) return;
    frame = window.requestAnimationFrame(tick);
    const active = pointer || now < focusUntil || now - gestureAt < 1.6 ||
      Math.abs(now - blinkAt) < .26 || (now >= earAt && now < earAt + .48);
    // Follow the animation clock on both 60 and 120 Hz screens. An interaction
    // can shorten the idle deadline, but repeated pointer events cannot bypass it.
    const interval = 1000 / (active ? 30 : 15);
    const due = Math.min(nextPaint, last + interval);
    if (ms + .5 < due) return;
    nextPaint = (ms - due < interval ? due : ms) + interval;
    const dt = last ? Math.min((ms - last) / 1000, .09) : 0;
    last = ms;
    now += dt;
    if (pointer) {
      const rect = surface.getBoundingClientRect();
      if (rect.width > 0) {
        x = clamp(((pointer.x - rect.left) * 896 / rect.width - 463) / 387);
        y = clamp(((pointer.y - rect.top) * 896 / rect.height - 351) / 422);
        focusUntil = now + (pointer.touch ? 1.25 : 2.9);
        nextLook = focusUntil;
      }
      pointer = null;
    } else if (now > nextLook) {
      x = rand(-.78, .78);
      y = rand(-.6, .54);
      nextLook = now + rand(1.85, 3.84);
    }
    if (now > blinkAt + blinkLength) {
      blinkAt = now + (blinkTwice ? .105 : rand(2.32, 5.19));
      blinkLength = rand(.17, .251);
      blinkTwice = !blinkTwice && Math.random() < .14;
    }
    if (now > earAt + .48) earAt = now + rand(2.35, 5.4);
    paint(dt);
  }
  function pause(value: boolean) {
    if (value === paused || disposed) return;
    paused = value;
    window.cancelAnimationFrame(frame);
    if (!value) {
      last = 0;
      nextPaint = 0;
      frame = window.requestAnimationFrame(tick);
    }
  }
  fit();
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : undefined;
  resize?.observe(surface);
  document.addEventListener('pointermove', point, {passive: true});
  document.addEventListener('pointerdown', point, {passive: true});
  frame = window.requestAnimationFrame(tick);
  return {
    pause,
    respond(kind) { gesture = kind; gestureAt = now; earAt = now + .16; },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', point);
      document.removeEventListener('pointerdown', point);
      resize?.disconnect();
      for (const layer of Object.values(layers)) layer.free();
      surface.width = surface.height = 1;
    },
  };
}
