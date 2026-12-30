// The approved six poses use individual, transparent WebPs. Only the active pose
// owns compositing surfaces. All joints use the original 512px coordinates.
const max = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const poses = ['greet', 'listen', 'read', 'tarot', 'discover', 'comfort'] as const;
export type ConsultationPose = (typeof poses)[number];
// Anchors are in the local coordinate system of each hand-illustrated 512px pose.
// The cheek outline forms the neckline. The forepaws, coat and props sit below it.
const rig = [
  {
    edge: 'L151 254 Q210 282 256 284 Q322 279 385 244 L442 212',
    l: [236, 202, 38, 15, -0.12],
    m: [295, 213],
    tip: [101, 195],
    tail: [402, 417],
  },
  {
    edge: 'L144 264 Q210 303 252 292 Q331 284 379 245 L440 210',
    l: [225, 192, 34, 29, -0.32],
    r: [321, 153, 25, 28, -0.28],
    m: [301, 205],
    tip: [69, 227],
    tail: [388, 413],
  },
  {
    edge: 'L141 263 Q207 300 270 295 Q345 283 385 231 L444 210',
    l: [191, 236, 34, 14, 0.16],
    r: [286, 206, 36, 15, -0.47],
    m: [244, 252],
    tip: [66, 209],
    tail: [410, 413],
  },
  {
    edge: 'L165 272 Q226 294 275 271 L341 242 L370 154 L449 166',
    l: [234, 186, 35, 16, -0.14],
    r: [332, 145, 29, 15, -0.56],
    m: [300, 188],
    tip: [95, 206],
    tail: [141, 413],
  },
  {
    edge: 'L141 259 Q206 302 277 291 Q344 272 394 232 L435 204',
    l: [214, 198, 32, 28, -0.3],
    r: [314, 163, 29, 28, -0.31],
    m: [283, 219],
    tip: [71, 210],
    tail: [392, 418],
  },
  { edge: 'L149 260 Q219 299 277 285 Q341 262 382 223 L442 201', m: [275, 199], tip: [65, 211], tail: [400, 420] },
];

const points = [
  [[250, 199, 17, 12]],
  [
    [241, 192, 18, 21],
    [315, 159, 13, 18],
  ],
  [
    [203, 239, 13, 6],
    [280, 216, 15, 6],
  ],
  [
    [248, 187, 14, 9],
    [326, 155, 10, 8],
  ],
  [
    [227, 199, 17, 18],
    [308, 171, 15, 18],
  ],
  [],
];

function speechTiming(line: string) {
  let at = 0.08;
  const lines = line
    .slice(0, 100)
    .split(/[.!?。！？\n]+/)
    .filter(Boolean);
  return lines.map((text) => {
    const spans: number[][] = [];
    for (const ch of text) {
      if (/\s/.test(ch)) {
        at += 0.055;
        continue;
      }
      if (/[,，、]/.test(ch)) {
        at += 0.125;
        continue;
      }

      const cv = ch.charCodeAt(0) - 44032;
      const duration = 0.085 + (Math.abs(cv) % 4) * 0.009;
      const vowel = Math.floor(cv / 28) % 21;
      const spread = [0, 2, 4, 6].includes(vowel) ? 1 : [8, 12, 13, 17, 18, 20].includes(vowel) ? 0.55 : 0.76;
      spans.push([at, duration, spread]);
      at += duration;
    }
    const end = at;
    at += 0.22;
    return { spans, end };
  });
}

export function animatePose(board: HTMLCanvasElement, c: HTMLImageElement, pose: ConsultationPose, line: string) {
  const i = poses.indexOf(pose),
    cfg = rig[i];
  const bounds = board.getBoundingClientRect();
  if (!cfg || !bounds.width || !c.naturalWidth || typeof Path2D !== 'function') return;
  // Two passes (cutout and rotation) soften small faces at 1x. Supersample up to the source size.
  const pixelsFor = (width: number) => {
    const scale = Math.min(2.5, Math.max(2, window.devicePixelRatio || 1));
    return Math.min(512, Math.max(128, Math.ceil(width * scale)));
  };
  let pixels = pixelsFor(bounds.width);
  board.width = board.height = pixels;
  const pen = board.getContext('2d')!;
  if (!pen) return;
  const layers: { layer: HTMLCanvasElement; repaint: () => void }[] = [];
  function piece(full: HTMLImageElement, outline: Path2D | null, except: Path2D[] = []) {
    const layer = document.createElement('canvas');
    const repaint = () => paintPiece(layer, full, outline, except);
    layers.push({ layer, repaint });
    repaint();
    return layer;
  }
  function paintPiece(layer: HTMLCanvasElement, full: HTMLImageElement, outline: Path2D | null, except: Path2D[]) {
    layer.width = layer.height = pixels;
    const p = layer.getContext('2d')!;
    p.scale(pixels / 512, pixels / 512);
    p.save();
    if (outline) p.clip(outline);
    p.drawImage(full, 0, 0, 512, 512);
    p.restore();
    p.globalCompositeOperation = 'destination-out';
    // Hidden overlap prevents a gap at a tilted joint. For the tassel only
    // overlap its top connection, so the free end can swing without a shadow.
    for (const path of except) {
      p.fill(path);
      p.save();
      p.globalCompositeOperation = 'source-over';
      p.clip(path);
      if (outline) p.clip(outline);
      if (path === tassel) {
        p.beginPath();
        p.rect(0, ty - 10, 512, 24);
        p.clip();
      }
      p.lineWidth = 26;
      p.strokeStyle = p.createPattern(full, 'no-repeat')!;
      p.stroke(path);
      p.restore();
    }
  }
  const headMask = new Path2D('M0 0 V219 ' + cfg.edge + ' H512 V0 Z');

  const [tx, ty] = cfg.tip;
  const tassel = new Path2D('M' + (tx - 21) + ' ' + (ty - 6) + ' h42 l-1 46 l1 61 h-42 l1 -61 Z');

  const [qx] = cfg.tail;
  const tail = new Path2D(
    i === 3
      ? 'M0 300 H181 L165 358 Q136 362 119 433 H0 Z'
      : i === 0
        ? 'M512 250 H385 L401 340 L439 425 H512Z'
        : 'M512 248 H' + (qx - 31) + ' L' + (qx - 18) + ' 320 L' + (qx + 10) + ' 357 L' + (qx + 25) + ' 427 H512Z',
  );
  const gesture = [
    'M176 250 Q183 224 218 230 Q250 238 258 315 L244 338 Q210 345 180 284 Z',
    'M214 312 L330 312 L343 328 Q362 340 354 373 L339 380 L330 383 L218 384 L196 379 Q154 374 175 342 Q191 319 214 322 Z',
    'M81 303 Q89 277 123 300 L288 308 Q337 283 330 326 Q355 328 342 365 L311 382 L296 458 L155 438 L128 367 Q84 363 94 323 Z',
    'M344 255 L372 164 Q375 156 382 159 L444 176 Q449 180 445 186 L417 280 Q416 284 408 282 Q401 327 362 344 Q339 343 352 300 L364 268 Z',
    null,
    'M206 246 H322 L345 306 Q366 349 322 357 L288 338 L277 370 L264 370 L264 341 L221 356 Q191 339 210 310 L239 292 Z',
  ][i];
  const arm = gesture ? new Path2D(gesture) : null;
  const cutouts = [tassel, ...(arm ? [arm] : [])];
  const [ax, ay] = [
    [348, 85],
    [296, 80],
    [300, 86],
    [322, 87],
    [304, 80],
    [296, 82],
  ][i];
  const earEdge = new Path2D(
    'M' +
      (ax - 54) +
      ' ' +
      (ay + 1) +
      ' Q' +
      ax +
      ' ' +
      (ay - 13) +
      ' ' +
      (ax + 56) +
      ' ' +
      (ay + 30) +
      ' v-130 h-112 Z',
  );
  const ear = piece(c, earEdge);
  const face = piece(c, headMask, [...cutouts, earEdge]);
  const body = piece(c, null, [headMask, tail, ...cutouts]);

  const p = { body, ear, ax, ay, face, bob: piece(c, tassel), tail: piece(c, tail), arm: arm && piece(c, arm) };
  const script = speechTiming(line);
  const speechEnd = script[script.length - 1]?.end || 0;
  let clock = 0,
    prev = 0,
    request = 0,
    lookX = 0,
    lookY = 0,
    dx = 0,
    dy = 0,
    vx = 0,
    vy = 0,
    nextBlink = 1.4 + Math.random() * 0.8;
  let previousEar = -10,
    nextEar = 2.04,
    fixUntil = 1.05,
    glance = false;
  let lastLook = -10,
    irisX = 0,
    irisY = 0;
  function joint(x: number, y: number, r: number, ox: number, oy: number, draw: () => void) {
    pen.save();
    pen.translate(x + ox, y + oy);
    pen.rotate(r);
    pen.translate(-x, -y);
    draw();
    pen.restore();
  }
  function light(x: number, y: number, size: number, strength: number, color: string) {
    pen.save();
    pen.globalCompositeOperation = 'screen';
    pen.globalAlpha *= strength;
    const g = pen.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,230,230,0)');
    pen.fillStyle = g;
    pen.fillRect(x - size, y - size, size * 2, size * 2);
    pen.restore();
  }
  function sparkle(x: number, y: number, s: number, a: number) {
    pen.save();
    pen.translate(x, y);
    pen.globalAlpha *= max(a);
    pen.scale(s, s);
    pen.fillStyle = '#fff3c9';
    pen.beginPath();
    pen.moveTo(0, -1);
    pen.quadraticCurveTo(0.08, -0.06, 0.76, 0);
    pen.quadraticCurveTo(0.08, 0.06, 0, 1);
    pen.quadraticCurveTo(-0.08, 0.06, -0.76, 0);
    pen.quadraticCurveTo(-0.08, -0.06, 0, -1);
    pen.fill();
    pen.restore();
  }
  function lid(eye: readonly number[] | undefined, s: number) {
    if (!eye || s < 0.001) return;
    const [x, y, w, h, a] = eye;
    pen.save();
    pen.translate(x, y);
    pen.rotate(a);
    // The eyelid travels over the iris. A curved lash follows the edge, even halfway through closing.
    const u = s * s * (3 - 2 * s),
      bottom = 1.28 * h,
      top = -bottom;
    const edge = top + (bottom + 0.23 * h) * u,
      arch = h * (-1.19 + 1.7 * u);
    const lower = bottom * (1 - u) + 0.045 * h * u;
    pen.beginPath();
    pen.ellipse(0, 0, w * 1.18, h * 1.33, 0, 0, Math.PI * 2);
    pen.clip();
    const blush = pen.createLinearGradient(0, top, 0, bottom);
    blush.addColorStop(0, '#fffaf9');
    blush.addColorStop(0.7, '#fff8f7');
    blush.addColorStop(1, '#fff1f1');
    pen.fillStyle = blush;
    pen.beginPath();
    pen.moveTo(-w * 1.2, top * 1.3);
    pen.lineTo(w * 1.2, top * 1.3);
    pen.lineTo(w * 1.2, edge);
    pen.quadraticCurveTo(0, edge + arch, -w * 1.2, edge);
    pen.fill();
    pen.beginPath();
    pen.moveTo(-w * 1.2, bottom * 1.3);
    pen.lineTo(w * 1.2, bottom * 1.3);
    pen.lineTo(w * 1.2, lower);
    pen.quadraticCurveTo(0, lower + 0.72 * h, -w * 1.2, lower);
    pen.fill();
    pen.fillStyle = '#3c1f2d';
    pen.globalAlpha *= max(u * 3);
    pen.beginPath();
    pen.moveTo(-w, edge + arch * 0.18);
    pen.quadraticCurveTo(-w * 0.12, edge + arch * 0.82 + 4.2, w * 0.95, edge + arch * 0.16);
    pen.quadraticCurveTo(0, edge + arch * 0.82 - 5, -w, edge + arch * 0.18);
    pen.fill();
    pen.restore();
  }

  function speech(i: number, t: number) {
    if (t > speechEnd + 0.7) return [0, 0];
    let open = 0,
      nod = 0;
    for (const line of script) {
      nod += Math.exp(-(((t - line.end - 0.04) / 0.136) ** 2));
      for (const [at, len, spread] of line.spans) {
        if (t >= at && t < at + len) open = spread * (0.26 + 0.74 * Math.sin(((t - at) / len) * Math.PI));
      }
    }
    return [open * (i === 5 ? 0.6 : 1), nod * (i === 5 ? 0.5 : 1)];
  }

  function breathe(i: number, t: number, age: number) {
    const breath = Math.sin(t * 2.12),
      sway = Math.sin(t * 1.35);
    const [voice, nod] = speech(i, age);
    const impulse = Math.exp(-age * 3.95) * Math.sin(9 * age);
    const angle = sway * 0.012 + lookX * 0.028 + impulse * 0.068,
      lift = breath * (i === 5 ? 2.85 : 1.95) + lookY * 2.5 - impulse * 10 + nod * 3;
    const q = cfg.tail;
    // A slow sway accelerates near the base and settles behind the head.
    joint(
      q[0],
      q[1],
      (0.027 * Math.sin(t * 2.12 - 0.63) + 0.019 * lookX + 0.09 * impulse) * (i === 3 ? -1 : 1),
      i === 3 ? 2 : -2,
      1,
      () => pen.drawImage(p.tail, 0, 0, 512, 512),
    );
    pen.save();
    pen.translate(0, 477);
    pen.scale(1, 1 - 0.0058 * breath);
    pen.translate(0, -477);
    pen.drawImage(p.body, 0, 0, 512, 512);
    pen.restore();
    const nodded = 0.018 * nod + (i === 2 ? 0.023 * lookY : 0);
    joint(263, 264, angle + nodded, lookX * 2, lift + 2, () => {
      const [x, y] = cfg.tip;
      joint(x, y, 0.054 * Math.sin(t * 2.6 - 0.3) - 0.117 * impulse + vx * 0.009, 0, -1, () =>
        pen.drawImage(p.bob, 0, 0, 512, 512),
      );
      const tick = Math.max(0, t - previousEar);
      const earMove = 0.15 * Math.sin(32 * tick) * Math.exp(-7 * tick) + 0.074 * impulse + 0.008 * vx;
      joint(p.ax, p.ay, earMove, 0, 1, () => pen.drawImage(p.ear, 0, 0, 512, 512));
      pen.drawImage(p.face, 0, 0, 512, 512);
      for (const [ix, iy, iw, ih] of points[i]) {
        pen.save();
        pen.beginPath();
        pen.ellipse(ix, iy, iw + 0.3, ih + 0.5, 0, 0, Math.PI * 2);
        pen.clip();
        pen.drawImage(p.face, irisX * 1.85, irisY * 1.3, 512, 512);
        pen.restore();
      }
      const bl = max(1 - Math.abs(t - nextBlink) / (t < nextBlink ? 0.088 : 0.142));
      lid(cfg.l, bl);
      lid(cfg.r, bl);
      if (voice > 0.02) {
        const [mx, my] = cfg.m;
        pen.fillStyle = '#843c51';
        pen.beginPath();
        pen.ellipse(mx, my + 1, 4.7 * voice, 6 * voice, 0, 0, Math.PI * 2);
        pen.fill();
        pen.fillStyle = '#f6a3aa';
        pen.beginPath();
        pen.ellipse(mx, my + 1 + voice * 2, 3.3 * voice, 2.2 * voice, 0, 0, Math.PI * 2);
        pen.fill();
      }
    });
    if (p.arm) {
      const [px, py, rise] = [[196, 317, 1], [256, 365, 4], [250, 362, 2], [360, 321, 4], [], [270, 344, 3]][i];
      const beat = age < 0.9 ? Math.sin((age / 0.9) * Math.PI) ** 2 : 0;
      const theta =
        i === 0
          ? 0.012 * Math.sin(t * 3) + 0.127 * Math.exp(-age * 1.05) * Math.sin(14 * age)
          : i === 3
            ? 0.052 * beat + 0.014 * Math.sin(t * 1.8 - 0.3)
            : 0.006 * breath + 0.004 * lookX;
      joint(px, py, theta, 0, -rise * (beat + 0.36 * Math.sin(t * 2.12 - 0.44)), () =>
        pen.drawImage(p.arm!, 0, 0, 512, 512),
      );
    }
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.9);
    if (i === 1) light(253, 347, 17, 0.22 * pulse, '#ffb086');
    if (i === 2) light(210 + Math.sin(t) * 59, 385, 45, 0.24, '#ffe19b');
    if (i === 3) {
      light(396, 214, 45, 0.24 * pulse, '#f8c36c');
      sparkle(393, 218, 9, 0.88 * pulse);
    }
    if (i === 4) {
      light(249 + 10 * Math.sin(t), 382 + 10 * Math.cos(t), 76, 0.39 + 0.16 * pulse, '#aab9fa');
      sparkle(269, 343, 9, 0.86 * pulse);
    }
    if (i === 5) {
      light(254, 348, 61, 0.34 * pulse, '#f6b1ad');
    }
    for (let j = 0; j < 4; j++) {
      const u = (t * 0.32 + 0.21 * j) % 1;
      sparkle(70 + j * 128 + 16 * Math.sin(t + j), 422 - u * 288, 3 + 3 * u, 0.48 * Math.sin(u * Math.PI));
    }
  }

  function draw() {
    pen.setTransform(pixels / 512, 0, 0, pixels / 512, 0, 0);
    pen.clearRect(0, 0, 512, 512);
    // Leave enough space for the excited bounce without clipping the ears.
    pen.save();
    pen.translate(256, 256);
    pen.scale(0.95, 0.95);
    pen.translate(-256, -256);
    breathe(i, clock, clock);
    if (clock < 0.62) {
      light(254, 271, 211, 0.17 * Math.sin((Math.PI * clock) / 0.62), '#fbdc9a');
      for (let j = 0; j < 8; j++) {
        const a = (2 * Math.PI * (j + 0.1 * clock)) / 8,
          r = 181 + clock * 104;
        sparkle(256 + r * Math.cos(a), 262 + r * Math.sin(a), 5 + (j % 3) * 3, Math.sin((Math.PI * clock) / 0.62));
      }
    }
    pen.restore();
  }
  let target: { x: number; y: number } | null = null;
  const tracking = (event: PointerEvent) => {
    target = { x: event.clientX, y: event.clientY };
  };
  // Coalesce orientation and container changes. Only recut after the layout settles;
  // keep the same layers, gaze, speech clock and single animation loop.
  let resizeAfter: number | null = null;
  const queueResize = () => { resizeAfter = prev + 100; };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(queueResize) : null;
  observer?.observe(board);
  window.addEventListener('resize', queueResize);
  let nextPaint = 0;
  function frame(time: number) {
    if (document.hidden) return;
    const elapsed = prev ? time - prev : 16;
    // Keep 60Hz for expressions and touch. Slow breathing needs only 20Hz.
    const engaged =
      !!target ||
      clock < Math.max(0.8, speechEnd) ||
      clock - lastLook < 0.9 ||
      Math.abs(nextBlink - clock) < 0.22 ||
      clock - previousEar < 0.35;
    const interval = 1000 / (engaged ? 30 : 15);
    if (time + 0.5 >= nextPaint || (engaged && elapsed + 0.5 >= interval)) {
      nextPaint = nextPaint && Math.abs(time - nextPaint) < interval ? nextPaint + interval : time + interval;
      const resize = resizeAfter !== null && time >= resizeAfter;
      if (target || resize) {
        const box = board.getBoundingClientRect();
        if (resize) {
          resizeAfter = null;
          const size = pixelsFor(box.width);
          if (box.width && size !== pixels) {
            pixels = size;
            board.width = board.height = pixels;
            for (const { repaint } of layers) repaint();
          }
        }
        if (target && box.width && box.height) {
          dx = max((target.x - box.left - box.width * 0.5) / (0.55 * box.width), -1, 1);
          dy = max((target.y - box.top - box.height * 0.38) / (0.58 * box.height), -1, 1);
          lastLook = clock;
          fixUntil = clock;
        }
        target = null;
      }
      // Keep the idle clock at wall speed even when a frame spans 67ms.
      const dt = Math.min(0.08, elapsed * 0.001);
      prev = time;
      clock += dt;
      if (clock > nextBlink + 0.16) nextBlink = clock + 2.2 + Math.random() * 3.1;
      if (clock > nextEar) {
        previousEar = clock;
        nextEar = clock + 2.8 + Math.random() * 4.2;
      }
      if (clock - lastLook > 2.1 && clock > fixUntil) {
        glance = !glance && [1, 2, 3, 4, 5].includes(i);
        dx = glance ? [0, -0.12, -0.36, 0.65, -0.09, -0.24][i] : (Math.random() - 0.5) * 0.71;
        dy = glance ? (i === 3 ? 0.15 : 0.78) : -0.14 + Math.random() * 0.22;
        fixUntil = clock + (glance ? 0.68 + Math.random() * 0.55 : 1.8 + Math.random() * 2.0);
      }
      const gx = dx,
        gy = dy;
      irisX += (gx - irisX) * (1 - Math.exp(-dt * 18));
      irisY += (gy - irisY) * (1 - Math.exp(-dt * 18));
      // Damped head and accessory motion follow the faster eye movement.
      vx += ((gx - lookX) * 59 - vx * 12.3) * dt;
      vy += ((gy - lookY) * 56 - vy * 12.2) * dt;
      lookX += vx * dt;
      lookY += vy * dt;
      draw();
    }
    request = requestAnimationFrame(frame);
  }
  draw();
  window.addEventListener('pointermove', tracking, { passive: true });
  window.addEventListener('pointerdown', tracking, { passive: true });
  request = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(request);
    observer?.disconnect();
    window.removeEventListener('resize', queueResize);
    window.removeEventListener('pointermove', tracking);
    window.removeEventListener('pointerdown', tracking);
    for (const { layer } of layers) layer.width = layer.height = 0;
    board.width = board.height = 0;
  };
}
