const clamp = x => Math.max(0, Math.min(1, x)),
  ease = x => {
    x = clamp(x);
    return x * x * x * (x * (x * 6 - 15) + 10);
  },
  soft = (a, b, t) => ease((t - a) / (b - a));

// Three seconds per action. Quintic easing joins the untouched portrait at both ends.

function pose(kind, time) {
  const t = Math.max(0, Math.min(3, time)),
    wave = (a, b, c, d) => soft(a, b, t) * (1 - soft(c, d, t)),
    pulse = (at, len) => wave(at, at + 0.35 * len, at + 0.51 * len, at + len);
  const move = wave(0.02, 1.1, 1.46, 2.93),
    pre = pulse(0, 0.61),
    settle = pulse(2.16, 0.82),
    breath = Math.sin(Math.PI * t / 3);
  let nod = 0,
    side = 0,
    lean = 0,
    reach = 0,
    say = 0,
    blink = 0,
    smile = 0,
    turn = 0;
  if (kind === 'welcome') {
    nod = 0.184 * wave(0.19, 1.14, 1.32, 2.37) - 0.022 * pre - 0.014 * settle;
    lean = wave(0.06, 1.18, 1.34, 2.62) * 0.085 - 0.008 * pre;
    side = -0.041 * move;
    reach = -0.12 * move;
    blink = wave(0.44, 0.65, 1.55, 1.81);
    smile = wave(0.1, 0.49, 2.38, 2.95);
  } else if (kind === 'listen') {
    side = -0.105 * wave(0.06, 0.93, 1.83, 2.95);
    turn = -0.042 * move;
    lean = 0.046 * move;
    nod = 0.07 * pulse(1.15, 0.97) - 0.03 * move;
    blink = pulse(1.25, 0.4);
    smile = wave(1.35, 2.02, 2.34, 2.98);
  } else if (kind === 'offer') {
    nod = 0.102 * wave(0.05, 0.76, 0.91, 1.66) - 0.036 * wave(1.08, 1.81, 1.96, 2.89);
    lean = 0.055 * move;
    reach = wave(0.26, 1.48, 1.73, 2.93) - 0.055 * pre;
    side = 0.033 * move;
    blink = pulse(0.32, 0.42) + pulse(1.66, 0.5);
    smile = wave(0.55, 1.02, 2.54, 2.97);
  } else {
    const speaking = wave(0.2, 0.75, 2.08, 2.73);
    nod = 0.058 * pulse(0.25, 0.74) + 0.08 * pulse(1.24, 0.78) - 0.022 * settle;
    side = 0.049 * move;
    turn = 0.053 * Math.sin(t * 2.32) * move;
    lean = 0.033 * move;
    reach = 0.058 * move;
    say = ((Math.sin(14 * t) + 1) * 0.38 + 0.16) * speaking;
    blink = pulse(0.52, 0.43) + pulse(2.03, 0.4);
    smile = speaking;
  }
  return {
    nod,
    side,
    turn,
    lean,
    reach,
    say,
    blink,
    smile,
    breath,
    swing: Math.sin(5.2 * t - 0.7) * breath,
    time: t
  };
}

// Rest geometry in the original 600 × 720 portrait. Blend skin weights at joint boundaries.

function mesh(nx = 50, ny = 60) {
  const vertices = [],
    indices = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = i * 600 / nx,
      y = j * 720 / ny,
      dx = x - 304,
      dy = y - 128,
      rx = x - 309,
      ry = y - 473;
    const head = (1 - soft(193, 313, y)) * soft(218, 103, Math.abs(dx));
    const hair = soft(135, 202, Math.abs(dx)) * soft(60, 252, y) * (1 - soft(302, 580, y));
    const chest = Math.exp(-(dx * dx / 38000 + (y - 381) ** 2 / 102000));
    const cup = 1 - soft(0.92, 1.73, Math.hypot(rx / 105, ry / 64));
    const arm = soft(225, 423, y) * (1 - soft(532, 709, y)) * soft(272, 113, Math.abs(rx));
    const cheek = Math.sqrt(Math.max(0, 1 - dx * dx / 13600 - dy * dy / 14884));
    const z = chest * 44 + head * (16 + 65 * cheek) + cup * 70;
    const crown = 1 - soft(210, 332, y);
    vertices.push({
      x,
      y,
      z,
      arm,
      hair,
      chest,
      neck: Math.max(head, crown * 0.88),
      torso: 1 - soft(396, 681, y),
      jewel: Math.exp(-(((x - 379) / 20) ** 2 + ((y - 173) / 64) ** 2)),
      chin: Math.exp(-(((x - 300) / 35) ** 2 + ((y - 184) / 13) ** 2))
    });
    if (i < nx && j < ny) {
      const k = j * (nx + 1) + i;
      indices.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
    }
  }
  return {
    vertices,
    indices: new Uint16Array(indices),
    xy: new Float32Array(vertices.length * 2)
  };
}

function project(m, q) {
  const {
    nod,
    side,
    turn,
    lean,
    reach,
    say,
    breath,
    swing
  } = q;
  const cp = Math.cos(nod),
    sp = Math.sin(nod),
    cr = Math.cos(side),
    sr = Math.sin(side),
    cy = Math.cos(turn),
    sy = Math.sin(turn),
    cl = Math.cos(lean),
    sl = Math.sin(lean);
  let n = 0;
  for (const v of m.vertices) {
    const {
      x,
      y,
      z,
      neck,
      arm,
      hair,
      torso,
      chest,
      chin,
      jewel
    } = v;
    // Neck pitch, roll and yaw, pivots at the base of the skull, before the spine bends.
    const dx = x - 307,
      dy = y - 211,
      dz = z - 7;
    const x1 = cy * dx + sy * dz,
      z1 = cy * dz - sy * dx;
    const y1 = cp * dy + sp * z1,
      z2 = cp * z1 - sp * dy;
    let X = x + neck * (cr * x1 - sr * y1 - dx),
      Y = y + neck * (sr * x1 + cr * y1 - dy),
      Z = z + (z2 - dz) * neck;
    Y += chin * say * 2.5;
    X += hair * swing * 3.3 + jewel * swing * 1.8;
    Y += hair * nod * 13;
    const bend = Y - 520;
    Y += (cl * bend + sl * Z - bend) * torso;
    Z += (cl * Z - sl * bend - Z) * torso;
    Y -= breath * (2.15 * chest + 1.12 * neck);
    Z += breath * chest * 3;
    // Hands and cup travel together. The forearm falloff follows the elbow.
    X += reach * arm * (x - 307) * 0.017;
    Y -= reach * arm * 35;
    Z += reach * arm * 56;
    const scale = 1560 / (1560 - (Z - z));
    m.xy[n++] = (X - 300) * scale + 300;
    m.xy[n++] = (Y - 308) * scale + 308;
  }
  return m;
}

export { mesh, pose, project };

function makeArtist(canvas, photo, atlas) {
  // The portrait and its expression atlas share UV coordinates, including during a bow.
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    // The silhouette comes from the alpha texture. MSAA only samples interior grid edges.
    antialias: false,
    preserveDrawingBuffer: false,
    depth: false
  });
  if (!gl) throw Error('webgl unavailable');
  const m = mesh(),
    prog = gl.createProgram();
  const sh = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
    gl.deleteShader(s);
  };
  sh(gl.VERTEX_SHADER, 'attribute vec2 xy,rest;varying vec2 uv;void main(){gl_Position=vec4(xy.x/300.-1.,1.-xy.y/360.,0.,1.);uv=rest/vec2(600.,720.);}');
  sh(gl.FRAGMENT_SHADER, `precision highp float;
 varying vec2 uv;
 uniform sampler2D poster,atlas;
 uniform vec2 expression;
 vec4 over(vec4 a,vec4 b,float strength){return a*(1.-b.a*strength)+b*strength;}
 vec4 patch(vec2 t,float index){
   vec2 coord=clamp(t,vec2(0.5),vec2(131.5,100.5));
   return texture2D(atlas,(coord+vec2(index*132.,0.))/vec2(660.,101.));
 }
 void main(){
   vec4 a=texture2D(poster,uv);
   vec2 t=uv*vec2(600.,720.)-vec2(216.,99.);
   if(min(t.x,t.y)>=0. && t.x<132. && t.y<101.){
     float s=expression.x,b=expression.y;
     a=over(a,patch(t,2.),s);
     a=over(a,patch(t,s>0.5?4.:0.),min(b*2.,1.));
     a=over(a,patch(t,s>0.5?3.:1.),max(0.,2.*b-1.));
   }
   gl_FragColor=a;
 }`);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const buffers = [],
    textures = [];
  const attr = (name, data) => {
    const loc = gl.getAttribLocation(prog, name),
      b = gl.createBuffer();
    buffers.push(b);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, name === 'xy' ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    return b;
  };
  attr('rest', new Float32Array(m.vertices.flatMap(v => [v.x, v.y])));
  const xy = attr('xy', m.xy),
    indices = gl.createBuffer();
  buffers.push(indices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.indices, gl.STATIC_DRAW);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  [photo, atlas].forEach((image, i) => {
    const tex = gl.createTexture();
    textures.push(tex);
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(gl.getUniformLocation(prog, i ? 'atlas' : 'poster'), i);
  });
  const expr = gl.getUniformLocation(prog, 'expression');
  return {
    draw(kind, time) {
      const q = pose(kind, time);
      project(m, q);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, xy);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.xy);
      gl.uniform2f(expr, q.smile, q.blink);
      gl.drawElements(gl.TRIANGLES, m.indices.length, gl.UNSIGNED_SHORT, 0);
    },
    destroy() {
      textures.forEach(t => gl.deleteTexture(t));
      buffers.forEach(b => gl.deleteBuffer(b));
      gl.deleteProgram(prog);
    }
  };
}

// Spread a missed frame over the following frames instead of skipping a visible pose.
// Keep the clock close to real time even on displays running below 30 Hz.
export function motionTime(previous, target) {
  const step = Math.max(0, target - previous.target);
  const lag = Math.min(65, Math.max(0, previous.lag - step * .1) + Math.max(0, step - 33));
  return { target, lag };
}

// The same three-second motion runs on the worker and on browsers that need the DOM renderer.
export function createHumanTimeline(canvas, photo, face, onLost) {
  const artist = makeArtist(canvas, photo, face);
  artist.draw('welcome', 0);
  let frame;
  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  }
  canvas.addEventListener('webglcontextlost', onLost, { once: true });
  return {
    stop,
    play(action, done) {
      stop();
      const start = performance.now();
      let clock = { target: 0, lag: 0 };
      function render(now) {
        const target = Math.max(clock.target, now - start);
        if (target >= 3000) {
          frame = undefined;
          done();
          return;
        }
        clock = motionTime(clock, target);
        try { artist.draw(action, (clock.target - clock.lag) / 1000); }
        catch { onLost(); return; }
        frame = requestAnimationFrame(render);
      }
      render(start);
    },
    destroy() {
      stop();
      canvas.removeEventListener('webglcontextlost', onLost);
      artist.destroy();
    }
  };
}

function portraitCanvas() {
  const canvas = document.createElement('canvas');
  canvas.className = 'yh-human-performance';
  canvas.width = 600;
  canvas.height = 720;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

async function offscreenPlayer(photo, face, onLost) {
  const canvas = portraitCanvas();
  const surface = canvas.transferControlToOffscreen();
  let worker, timeout, serial = 0, complete;
  const textures = [];
  try {
    // ImageBitmap ignores WebGL's UNPACK_PREMULTIPLY_ALPHA_WEBGL flag.
    for (const image of [photo, face]) {
      textures.push(await createImageBitmap(image, { premultiplyAlpha: 'premultiply' }));
    }
    worker = new Worker(new URL('./home-yeoni-worker.mjs', import.meta.url), {
      type: 'module', name: 'yeoni-portrait'
    });
    await new Promise((resolve, reject) => {
      timeout = setTimeout(() => reject(Error('Portrait worker timeout')), 1600);
      worker.onerror = reject;
      worker.onmessage = ({ data }) => data === 'ready' ? resolve() : reject(Error('Portrait unavailable'));
      worker.postMessage({ surface, images: textures }, [surface, ...textures]);
    });
  } catch (error) {
    worker?.terminate();
    textures.forEach(texture => texture.close());
    throw error;
  } finally {
    clearTimeout(timeout);
  }
  worker.onerror = onLost;
  worker.onmessage = ({ data }) => {
    if (data === 'lost') return onLost();
    if (data === serial) complete?.();
  };
  return {
    canvas,
    play(action, done) {
      complete = done;
      worker.postMessage({ action, serial: ++serial });
    },
    stop() {
      serial++;
      complete = undefined;
      worker.postMessage({ stop: true });
    },
    destroy() { worker.terminate(); }
  };
}

export async function prepareHumanAct(base, onLost, useWorker = true) {
  const photo = new Image();
  const face = new Image();
  photo.src = base + 'human-portrait-600.webp';
  face.src = base + 'human.webp';
  await Promise.all([photo.decode(), face.decode()]);
  if (useWorker && typeof Worker === 'function' && typeof createImageBitmap === 'function' &&
      typeof HTMLCanvasElement !== 'undefined' && HTMLCanvasElement.prototype.transferControlToOffscreen) {
    try { return await offscreenPlayer(photo, face, onLost); }
    catch { /* A transferred canvas cannot be reused for the main-thread fallback. */ }
  }
  const canvas = portraitCanvas();
  return { canvas, ...createHumanTimeline(canvas, photo, face, onLost) };
}
