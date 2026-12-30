// 연이의 꽃정원. All anchors follow the 800px original and its hand-painted expression atlas.
export function createYeoni({ board, art, faces, newCanvas }) {
  let C = board.getContext('2d');
  const { sin, cos, exp, PI, abs } = Math;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    ease = (x) => {
      x = clamp(x);
      return x * x * (3 - 2 * x);
    },
    gauss = (x, s) => exp((-x * x) / (s * s));
  const N = Math.min(800, Math.max(292, Math.ceil(board.width * 0.84))),
    k = N / 800;
  const R = typeof Path2D !== 'undefined' ? Path2D : window.Path2D;
  const cut = (path) => new R(path);
  const layers = [];
  function patch([x, y, w, h], draw) {
    const layer = newCanvas(),
      left = Math.floor(x * k),
      top = Math.floor(y * k);
    layer.width = Math.ceil((x + w) * k) - left;
    layer.height = Math.ceil((y + h) * k) - top;
    const p = layer.getContext('2d');
    p.setTransform(k, 0, 0, k, -left, -top);
    draw(p);
    layers.push(layer);
    return { layer, x: left / k, y: top / k, w: layer.width / k, h: layer.height / k };
  }
  function piece(bounds, positive, negative = []) {
    return patch(bounds, (p) => {
      if (positive) p.clip(positive);
      p.drawImage(art, 0, 0, 800, 800);
      for (const part of negative) {
        p.save();
        p.clip(part);
        p.clearRect(0, 0, 800, 800);
        p.restore();
      }
    });
  }
  function dispose() {
    for (const layer of layers) layer.width = layer.height = 1;
    layers.length = 0;
  }
  const headEdge = cut('M0 12H800V473L548 473C486 507 400 524 342 511 Q310 490 245 486 L0 469Z'),
    chinHand = cut(
      'M253 485 Q255 459 272 465 Q275 455 298 466 C317 473 339 498 349 519 C362 553 365 584 337 593 Q303 578 267 580 Q255 550 276 521Z',
    ),
    earEdge = cut('M459 156 Q481 155 493 174 Q531 315 628 298 L703 203 L515 99 Z'),
    scarfTip = cut('M529 485 Q546 515 561 561 L636 572 L657 471 L573 470L550 475Z'),
    curled = cut('M555 565L559 583Q583 587 616 645 L697 633 L663 554Z'),
    cupEdge = cut(
      'M597 651 C610 625 719 627 741 644 Q787 628 787 665 L781 712 L709 744 L641 745 L616 710 L610 678Z',
    ),
    armEdge = cut(
      'M467 571Q443 611 436 652Q433 684 484 682Q500 682 520 653 Q563 594 549 545L536 515Q527 529 479 538 L482 571Z',
    ),
    torso = piece([110, 460, 680, 334], null, [headEdge, chinHand, scarfTip, curled, cupEdge, armEdge]),
    head = piece([92, 8, 570, 519], headEdge, [chinHand, earEdge]),
    ear = piece([445, 90, 235, 226], earEdge),
    hand = piece([243, 448, 130, 160], chinHand),
    silk = piece([515, 445, 150, 138], scarfTip),
    curl = piece([546, 544, 155, 116], curled),
    cup = piece([585, 606, 215, 151], cupEdge),
    paw = piece([423, 505, 143, 188], armEdge);
  const paint = (part) => C.drawImage(part.layer, part.x, part.y, part.w, part.h);
  function at(x, y, ang, dx, dy, scale, draw) {
    C.save();
    C.translate(x + dx, y + dy);
    C.rotate(ang);
    C.scale(scale, scale);
    C.translate(-x, -y);
    draw();
    C.restore();
  }
  function shape(path, color, stroke, weight = 1) {
    if (color) {
      C.fillStyle = color;
      C.fill(path);
    }
    if (stroke) {
      C.lineWidth = weight;
      C.strokeStyle = stroke;
      C.stroke(path);
    }
  }
  function oval(x, y, w, h, fill, a = 0) {
    C.beginPath();
    C.ellipse(x, y, w, h, a, 0, PI * 2);
    C.fillStyle = fill;
    C.fill();
  }
  function glow(x, y, r, alpha, rgb = '255,212,152') {
    const g = C.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    oval(x, y, r, r, g);
  }
  // The entire tabletop stays still, including its inlay and shadow.
  const table = patch([-4, 650, 842, 212], (p) => {
    const surface = C;
    C = p;
    const wood = C.createLinearGradient(0, 671, 0, 792);
    wood.addColorStop(0, '#e7ab8a');
    wood.addColorStop(0.46, '#ad6550');
    wood.addColorStop(1, '#682f2a');
    oval(418, 826, 344, 27, 'rgba(69,28,33,.18)');
    const leg = C.createLinearGradient(0, 752, 0, 853);
    leg.addColorStop(0, '#321117');
    leg.addColorStop(0.58, '#723329');
    leg.addColorStop(1, '#45201c');
    for (const side of [1, -1]) {
      C.save();
      C.translate(416, 0);
      C.scale(side, 1);
      shape(
        cut(
          'M0 766H314Q294 789 305 816Q316 840 282 839L250 837Q242 831 254 825Q276 819 252 801Q242 814 221 799Q210 790 197 806Q178 818 150 803Q137 796 119 802Q72 814 0 805Z',
        ),
        leg,
      );
      shape(cut('M18 798 Q140 807 176 795Q211 783 235 793Q265 785 284 826'), null, '#cb8a58', 1.1);
      C.restore();
    }
    oval(416, 732, 412, 66, '#71372c');
    oval(416, 724, 412, 64, wood);
    C.beginPath();
    C.ellipse(416, 723, 405, 61, 0, 0, Math.PI * 2);
    C.strokeStyle = '#ffdc9d';
    C.lineWidth = 1.6;
    C.stroke();
    oval(411, 733, 370, 45, 'rgba(64,20,28,.18)');
    C = surface;
  });
  const petalShape = cut('M-1 0Q-.85 -1 .6 -.7L.6 -.43L.95 -.44Q1.43 .74 -1 0Z');
  const heartShape = cut(
    'M0 20 C-9 12 -27 0 -24 -13 C-21 -25 -7 -26 0 -14 C8 -27 22 -24 24 -13 C27 2 9 14 0 20Z',
  );
  const star = cut('M0 -10Q1 -1 7 0Q1 1 0 10Q-1 1 -7 0Q-1 -1 0 -10Z');
  function heart(age) {
    if (age < 0 || age > 2.25) return;
    const peak = ease(age / 0.44),
      drift = ease(age / 2.25);
    C.save();
    C.globalAlpha = peak * (1 - ease((age - 1.36) / 0.85));
    C.translate(643 + 24 * drift + 7 * sin(age * 2.1), 139 - 95 * drift);
    const size = 0.56 + 0.51 * peak + 0.15 * gauss(age - 0.5, 0.21);
    C.scale(size, size);
    C.rotate(0.19 - 0.14 * drift);
    const g = C.createLinearGradient(0, -22, 0, 22);
    g.addColorStop(0, '#ffb7bc');
    g.addColorStop(1, '#d34564');
    shape(heartShape, g, '#fff4dd', 2.8);
    oval(-12, -14, 4.5, 2.8, '#fff6e7', -0.54);
    C.translate(33, -17);
    shape(star, '#ffefb6');
    C.translate(-69, 19);
    C.scale(0.67, 0.67);
    shape(star, '#fff4d8');
    C.restore();
  }
  const eyelids = [
    [320, 382, 38, 39, -0.23],
    [496, 353, 38, 40, -0.2],
  ];
  let targetX = 0,
    targetY = 0,
    lookTime = -10,
    blinkTime = 2.52,
    blinkStart = -1,
    clock = 0,
    started = -0.08,
    scene = 0,
    eyeX = 0,
    eyeY = 0,
    tilt = 0,
    dip = 0,
    vt = 0,
    vd = 0;
  let syllables = [],
    rests = [],
    speakingEnd = 0,
    lip = 0,
    petStart = -10;
  function pet() {
    if (clock - petStart < 2.24) return false;
    petStart = clock;
    blinkStart = -1;
    blinkTime = clock + 3.9;
    return true;
  }
  function say(index, text, offset = 0) {
    scene = index;
    started = clock - offset;
    blinkStart = -1;
    blinkTime = clock + 3.08 + 0.34 * index;
    let t = 0.48;
    syllables = [];
    rests = [];
    lip = 0;
    for (const ch of text) {
      if (/[,?!.。…~]/.test(ch)) {
        rests.push(t);
        t += 0.45;
        continue;
      }
      if (/\s/.test(ch)) {
        t += ch === '\n' ? 0.26 : 0.104;
        continue;
      }
      const dur = 0.192 + 0.015 * (ch.charCodeAt(0) % 4);
      syllables.push([t, dur, 0.57 + 0.095 * (ch.charCodeAt(0) % 5)]);
      t += dur;
    }
    speakingEnd = t;
    lookTime = -10;
  }
  const engage = (x, y) => {
    targetX = clamp(x, -1, 1);
    targetY = clamp(y, -1, 1);
    lookTime = clock;
  };
  function drawFace(closing, voice, smile, wink) {
    // Only crop inside the actual painted eye sockets, keeping the lotus and cheek outlines intact.
    for (let i = 0; i < 2; i++) {
      const [x, y, rx, ry, rot] = eyelids[i],
        close = Math.max(closing, i === 0 ? wink : 0);
      C.save();
      C.beginPath();
      C.ellipse(x, y, rx + 3, ry + 2, rot, 0, 2 * PI);
      C.clip();
      if (close > 0.16) {
        C.drawImage(faces, close > 0.54 ? 278 : 0, 0, 278, 171, 270, 300, 278, 171);
      } else {
        C.beginPath();
        C.ellipse(x, y, 30, 30, rot, 0, 2 * PI);
        C.clip();
        C.drawImage(art, eyeX * 2.1, eyeY * 2.1, 800, 800);
      }
      C.restore();
    }
    // A clean area from the official closed-mouth smile. Overlay a changing lip contour.
    C.save();
    C.beginPath();
    C.moveTo(380, 430);
    C.quadraticCurveTo(421, 431, 455, 411);
    C.lineTo(459, 466);
    C.lineTo(380, 466);
    C.closePath();
    C.clip();
    C.drawImage(faces, 2 * 278, 0, 278, 171, 270, 300, 278, 171);
    if (voice > 0.065) {
      C.globalAlpha = 1;
      C.translate(418, 436 - voice * 4);
      C.rotate(-0.18);
      const w = 18 + 7 * voice,
        h = 3 + 20 * voice;
      C.beginPath();
      const corner = -1 - 4 * voice;
      C.moveTo(-w, corner);
      C.quadraticCurveTo(1, 10 - 8 * voice, w, corner);
      C.bezierCurveTo(w * 0.8, h * 1.32, -w * 0.7, h * 1.32, -w, corner);
      C.closePath();
      C.fillStyle = '#7c2b2c';
      C.fill();
      C.strokeStyle = '#7c2824';
      C.lineWidth = 1.5;
      C.stroke();
      C.clip();
      if (voice > 0.21) oval(0, h, 16, Math.min(10, voice * 15), '#f48386');
    }
    C.restore();
    glow(276, 429, 54, 0.13 + smile * 0.2, '252,124,120');
    glow(551, 388, 55, 0.13 + smile * 0.2, '254,117,113');
  }
  function petal(x, y, r, spin, a) {
    C.save();
    C.translate(x, y);
    C.rotate(spin);
    C.scale(r, Math.max(0.3, abs(cos(spin * 0.8))) * r);
    C.globalAlpha *= a;
    const g = C.createLinearGradient(-1, -1, 0.8, 1);
    g.addColorStop(0, '#fff9eb');
    g.addColorStop(1, '#ef96aa');
    shape(petalShape, g);
    C.restore();
  }
  function turnPage(progress) {
    if (progress <= 0 || progress >= 1) return;
    const z = ease(progress),
      a = PI * z,
      w = (185 + 9 * z) * cos(a),
      h = 104 * sin(a);
    C.save();
    C.globalAlpha = Math.min(1, progress * 15, (1 - progress) * 12);
    C.translate(358, 729);
    const p = new R();
    p.moveTo(0, 0);
    p.quadraticCurveTo(0.5 * w, -34 - h, w, -12 - 0.8 * h);
    p.lineTo(w * 0.86 + 28, -58 - 0.78 * h);
    p.quadraticCurveTo(0.53 * w + 30, -113 - h, 34, -60);
    p.closePath();
    const g = C.createLinearGradient(0, 0, w || 1, -58);
    g.addColorStop(0, '#ba8a62');
    g.addColorStop(0.25, '#fff1d8');
    g.addColorStop(0.68, '#fff8e7');
    g.addColorStop(1, '#edcfac');
    shape(p, g, '#c59166', 1.5);
    C.clip();
    C.globalAlpha *= 0.32;
    C.lineWidth = 1.35;
    C.strokeStyle = '#be8856';
    for (let i = 1; i < 6; i++) {
      C.beginPath();
      C.moveTo(27 + i * 2, -i * 10);
      C.quadraticCurveTo(w * 0.53, -34 - h - i * 10, w - 20, -14 - h * 0.81 - i * 10);
      C.stroke();
    }
    C.restore();
  }
  function tea(t, pour) {
    const x = 3 * pour,
      y = -5 * pour + 1.1 * sin(t * 1.47) * pour;
    at(673, 727, -0.017 * pour, x, y, 1 + 0.056 * pour, () => {
      paint(cup);
      for (let i = 0; i < 3; i++) {
        const v = (t * 0.225 + i / 3) % 1;
        C.save();
        C.globalAlpha = (0.37 + pour * 0.32) * sin(PI * v);
        C.beginPath();
        const px = 665 + i * 13 + sin(t * 0.93 + i) * 6,
          py = 658 - 80 * v;
        C.moveTo(px, py);
        C.bezierCurveTo(px + 21, py - 22, px - 20, py - 42, px + 4, py - 65);
        C.strokeStyle = '#fff6dc';
        C.lineWidth = 2 + 2 * v;
        C.lineCap = 'round';
        C.stroke();
        C.restore();
      }
      glow(671, 660, 85, 0.08 + pour * 0.27);
    });
  }
  function paintFrame(dt) {
    // Keep the scene clock in sync even after a slow frame. Bound only the motion integration.
    clock += dt;
    dt = clamp(dt, 0, 0.18);
    const t = clock,
      age = clock - started,
      h = t - petStart;
    const cuddle = ease(h / 0.55) * (1 - ease((h - 1.36) / 0.86));
    const recent = clamp(1 - (t - lookTime - 1.35) / 1.13);
    const listening = scene === 1,
      offering = scene === 2,
      reading = scene === 3;
    const bend = scene === 0 ? gauss(age - 1.12, 0.58) : 0;
    const teaLift = offering ? ease((age - 0.68) / 1.63) * (1 - ease((age - 5.5) / 1.61)) : 0;
    const read = reading ? ease((age - 0.3) / 1.47) * (1 - ease((age - 5.65) / 1.74)) : 0;
    let gx = offering
      ? 0.8 * gauss(age - 1.79, 0.85)
      : reading
        ? read * (-0.18 + 0.59 * sin(age * 1.5))
        : 0.09 * sin(t * 0.98);
    let gy = offering ? 0.85 * gauss(age - 1.79, 0.85) : reading ? 0.96 * read : 0.052 * cos(t * 0.92);
    gx += (targetX - gx) * recent;
    gy += (targetY - gy) * recent;
    const decay = 1 - exp(-dt * 8);
    eyeX += (gx - eyeX) * decay;
    eyeY += (gy - eyeY) * decay;
    const nod = listening ? gauss(age - 1.83, 0.43) + 0.63 * gauss(age - 3.36, 0.48) : 0;
    let beat = 0,
      voice = 0;
    if (age < speakingEnd + 0.64) {
      for (const rest of rests) beat += gauss(age - rest - 0.18, 0.24);
      for (const [x, d, y] of syllables) {
        if (x > age) break;
        if (age < x + d) {
          voice = y * (0.18 + 0.82 * sin((PI * (age - x)) / d));
          break;
        }
      }
    }
    // Smooth the speech envelope independently of the rendering frame rate.
    lip += (voice - lip) * (1 - exp(-dt * 11));
    const breath = sin(t * 1.38);
    const leaning = listening ? ease(age / 1.48) * (1 - ease((age - 7) / 2.6)) : 0;
    const goal =
      (0.045 * gx + 0.009 * sin(t * 0.89) - 0.066 * leaning + bend * 0.023) * (1 - cuddle) +
      cuddle * (-0.083 + 0.015 * sin(h * 3.35));
    const down =
      (gy * 5 + 11 * bend + 8 * nod + beat * 1.75) * (1 - cuddle) +
      breath * 1.8 +
      cuddle * (4 + 3 * sin(h * 4));
    for (let rest = dt; rest > 0; rest -= 1 / 60) {
      const step = Math.min(rest, 1 / 60);
      vt += step * ((goal - tilt) * 43 - vt * 11);
      vd += step * ((down - dip) * 53 - vd * 12);
      tilt += step * vt;
      dip += step * vd;
    }
    if (t > blinkTime) {
      blinkStart = t;
      blinkTime = t + 3.9 + 0.7 * (1 + sin(t * 2.22));
    }
    const blinkFor = (time, close, hold, open) =>
      ease(time / close) * (1 - ease((time - close - hold) / open));
    const cozy = blinkFor(h - 0.13, 0.21, 0.79, 0.36);
    const natural = blinkFor(t - blinkStart, 0.115, 0.074, 0.167);
    const scripted =
      scene === 0
        ? blinkFor(age - 0.89, 0.17, 0.22, 0.29)
        : listening
          ? blinkFor(age - 1.84, 0.14, 0.15, 0.23)
          : 0;
    const blink = Math.max(natural, scripted, cozy);
    const wink = offering ? blinkFor(age - 3, 0.17, 0.23, 0.27) : 0;
    const s = board.width / 940;
    C.setTransform(s, 0, 0, s, 0, 0);
    C.clearRect(0, 0, 940, 940);
    C.save();
    C.translate(70, 60);
    paint(table);
    oval(403, 503, 125, 52, '#fbb8ae');
    oval(506, 494, 25, 16, '#f7aa9b', -0.42);
    oval(475, 589, 64, 70, '#ffcec4');
    oval(477, 666, 38, 13, '#fff1de');
    oval(295, 540, 31, 44, '#ffc3b5');
    at(550, 600, 0.046 * sin(1.63 * t) + vt * 0.28 + 0.114 * sin(h * 5.5) * cuddle, 0, 0, 1, () =>
      paint(curl),
    );
    at(404, 704, 0, 0, 0, 1 + 0.002 * breath, () => paint(torso));
    at(530, 505, -0.044 * sin(t * 1.41 - 0.4) + vt * 0.22, 0, 0, 1, () => paint(silk));
    const moveX = tilt * 24,
      moveY = dip - 2.7 * breath - tilt * 51;
    at(388, 465, tilt, moveX, moveY, 1, () => {
      oval(503, 202, 25, 38, '#ffcbbf');
      const twitch = 0.059 * gauss(age - 0.76, 0.25) + cuddle * 0.074 * sin(h * 5.15 - 0.2);
      at(495, 170, 0.017 * sin(t * 1.31) + 0.055 * vt + twitch, 0, 0, 1, () => paint(ear));
      paint(head);
      drawFace(blink, lip * (1 - cuddle) + cuddle * 0.71, Math.max(cuddle, bend, 0.11), wink);
      glow(241, 148, 92, 0.07 + 0.12 * cuddle, '255,230,206');
    });
    at(319, 536, tilt * 0.46, moveX * 0.8, moveY * 0.79, 1, () => paint(hand));
    turnPage(reading ? (age - 1.84) / 2.35 : 0);
    const lift = reading ? gauss(age - 2.32, 0.88) : offering ? teaLift : 0.24 * bend;
    at(507, 549, -0.031 * teaLift + 0.023 * (reading ? lift : 0), 0, -lift * 3, 1, () => paint(paw));
    tea(t, teaLift);
    for (let i = 0; i < 6; i++) {
      const q = (t * (0.041 + 0.0035 * (i % 4)) + 0.183 * i) % 1,
        x = i % 2 === 0 ? -36 + i * 34 + 44 * sin(5 * q + i) : 635 + i * 31 + 42 * sin(q * 5 + i);
      petal(x, q * 835 - 37, 7 + (i % 4), q * 6 + i * 0.77, 0.72 * sin(q * PI));
    }
    heart(h);
    C.restore();
  }
  return {
    paintFrame,
    say,
    pet,
    engage,
    dispose,
    get active() {
      return (
        clock - started < speakingEnd + 0.52 ||
        clock - lookTime < 2.5 ||
        clock - petStart < 2.29 ||
        clock > blinkTime - 0.13 ||
        clock - blinkStart < 0.4
      );
    },
  };
}

export const gardenMoments = [
  ['어서 와요. 기다렸어요.', '오늘 하루는 어땠어요?\n제 옆에 잠깐 앉았다 가요.'],
  ['천천히 말해도 괜찮아요.', '자꾸 마음에 남는 그 한마디,\n제가 가만히 들어 볼게요.'],
  ['차 한 잔 드릴까요?', '두 손으로 찻잔을 감싸 봐요.\n조금 따뜻해졌나요?'],
  ['같이 한 장 넘겨 볼까요?', '오늘 마음에 걸렸던 일부터\n한 줄씩 천천히 짚어 봐요.'],
];
export const sceneSeconds = 12;
export const slowerSeconds = 16;

// Exactly one active stage. The compact portrait uses its existing responsive poster.
// No permanent loop, sheets or surfaces when hidden, suspended or unmounted.
export function mountYeoni({
  tap,
  poster,
  compact = false,
  paused = false,
  onChange = () => {},
  onError = () => {},
}) {
  const board = document.createElement('canvas');
  board.width = board.height = 1;
  board.setAttribute('aria-hidden', 'true');
  board.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;contain:strict;pointer-events:none';
  tap.appendChild(board);
  const events = new AbortController();
  const { signal } = events;
  const faces = new Image();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let player = null,
    disposed = false,
    suspended = false,
    seen = !('IntersectionObserver' in window);
  let slow = false,
    auto = !paused,
    scene = 0,
    age = 0,
    petLeft = 0;
  let raf = 0,
    last = null,
    queued = null,
    drag = null,
    loadId = 0;
  const notify = () => onChange({ scene, auto, slow, paused, petting: petLeft > 0, playing: !!player });
  const visible = () => !disposed && !suspended && seen && !document.hidden;
  const speech = () => gardenMoments[scene].join(' ');
  function select(index, manual = true, offset = 0) {
    if (manual) {
      auto = false;
      last = null;
    }
    scene = index;
    age = offset;
    player?.say(scene, speech(), age);
    notify();
  }
  function release() {
    ++loadId;
    player?.dispose();
    player = queued = drag = null;
    petLeft = 0;
    last = null;
    board.width = board.height = 1;
    poster.style.removeProperty('visibility');
    delete tap.dataset.yeoniPlaying;
  }
  function stroke() {
    if (!paused && visible() && player?.pet()) {
      petLeft = 2.3;
      notify();
    }
  }
  function frame(now) {
    raf = 0;
    if (paused || !player || !visible()) return;
    const interval = 1000 / (player.active || queued ? 30 : 15);
    if (last === null) last = now;
    const elapsed = now - last;
    // Skip redundant paints, never elapsed time. No burst of catch-up frames after a stall.
    if (elapsed + 0.6 >= interval) {
      const dt = (elapsed / 1000) * (slow ? sceneSeconds / slowerSeconds : 1);
      last = now;
      age += dt;
      if (queued) {
        const r = board.getBoundingClientRect();
        if (r.width > 0)
          player.engage(((queued.x - r.x) / r.width) * 2 - 1, ((queued.y - r.y) / r.height) * 2 - 0.84);
        queued = null;
      }
      const petting = petLeft > 0;
      if (petting) {
        petLeft = Math.max(0, petLeft - dt);
        if (!petLeft) notify();
      }
      player.paintFrame(dt);
      if (auto && age + 1e-8 >= sceneSeconds && !petLeft) {
        // Carry a late frame into the next scene, but give it full time after a cuddle.
        const offset = petting ? 0 : Math.max(0, age - sceneSeconds) % sceneSeconds;
        select((scene + 1) % gardenMoments.length, false, offset);
      }
    }
    raf = requestAnimationFrame(frame);
  }
  async function schedule() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (disposed) return;
    if (!visible()) {
      release();
      notify();
      return;
    }
    if (paused) {
      last = null;
      notify();
      return;
    }
    const width = tap.clientWidth;
    if (!width) return;
    const edge = Math.min(
      compact ? 512 : 940,
      Math.max(compact ? 320 : 448, Math.ceil(width * Math.min(2, Math.max(1.65, devicePixelRatio)))),
    );
    if (player && Math.abs(edge - board.width) <= 32) {
      raf = requestAnimationFrame(frame);
      notify();
      return;
    }
    release();
    const id = loadId;
    try {
      if (!faces.src) faces.src = '/images/home/yeoni-expressions/pig.webp';
      await Promise.all([poster.decode(), faces.decode()]);
      if (id !== loadId || paused || !visible()) return;
      board.width = board.height = edge;
      player = createYeoni({
        board,
        art: poster,
        faces,
        newCanvas: () => document.createElement('canvas'),
      });
      player.say(scene, speech(), age);
      player.paintFrame(0);
      poster.style.visibility = 'hidden';
      tap.dataset.yeoniPlaying = 'true';
      raf = requestAnimationFrame(frame);
      notify();
    } catch {
      if (id === loadId && !disposed) {
        dispose();
        onError();
      }
    }
  }
  function suspend(value) {
    suspended = value;
    schedule();
  }
  function pause(value) {
    paused = value;
    schedule();
  }
  function changeAuto() {
    auto = !auto;
    if (auto && age >= sceneSeconds) age = sceneSeconds - 3;
    if (auto && paused) pause(false);
    notify();
  }
  function changeSpeed() {
    slow = !slow;
    notify();
  }
  function point(e) {
    if (e.isPrimary && !paused && player) queued = { x: e.clientX, y: e.clientY };
  }
  tap.addEventListener(
    'pointerdown',
    (e) => {
      if (e.isPrimary) {
        drag = { x: e.clientX, y: e.clientY };
        point(e);
      }
    },
    { passive: true, signal },
  );
  tap.addEventListener(
    'pointermove',
    (e) => {
      if (!e.isPrimary) return;
      point(e);
      if (drag && Math.abs(drag.x - e.clientX) > 16 && Math.abs(drag.y - e.clientY) < 20) {
        stroke();
        drag = null;
      }
    },
    { passive: true, signal },
  );
  for (const type of ['pointerleave', 'pointercancel', 'pointerup'])
    tap.addEventListener(
      type,
      () => {
        drag = null;
      },
      { signal },
    );
  if (!compact) tap.addEventListener('click', stroke, { signal });
  document.addEventListener('visibilitychange', schedule, { signal });
  window.addEventListener(
    'pagehide',
    () => {
      cancelAnimationFrame(raf);
      release();
    },
    { signal },
  );
  window.addEventListener('pageshow', schedule, { signal });
  reduce.addEventListener(
    'change',
    (e) => {
      if (e.matches) {
        auto = false;
        release();
        pause(true);
      }
    },
    { signal },
  );
  let intersection, resize;
  if ('IntersectionObserver' in window) {
    intersection = new IntersectionObserver((entries) => {
      const active = entries.at(-1).isIntersecting;
      if (active !== seen) {
        seen = active;
        schedule();
      }
    });
    intersection.observe(tap);
  }
  if ('ResizeObserver' in window) {
    resize = new ResizeObserver(() => {
      if (visible() && !paused) schedule();
    });
    resize.observe(tap);
  } else window.addEventListener('resize', schedule, { signal });
  function dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    events.abort();
    intersection?.disconnect();
    resize?.disconnect();
    release();
    board.remove();
  }
  schedule();
  return { select, stroke, suspend, pause, changeSpeed, changeAuto, dispose };
}
