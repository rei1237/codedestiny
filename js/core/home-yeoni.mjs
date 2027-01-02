import { setHomeLabel } from './home-label.mjs?v=build-43ee631bfd5f';
const art = document.querySelector('[data-home-yeoni]');
const toggle = document.querySelector('[data-yeoni-motion]');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const loaded = new Map();
const connection = navigator.connection;
const constrained = () => connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '');
const ggulggul = /^\/ggulggul(?:\/|$)/.test(location.pathname);
const base = '/images/home/yeoni-expressions/';

async function frames(form) {
  if (!loaded.has(form)) {
    const sheet = new Image();
    sheet.src = base + form + '.webp';
    const request = fetch(base + form + '.json').then(response => {
      if (!response.ok) throw Error('Missing expression frames');
      return response.json();
    });
    loaded.set(form, Promise.all([request, sheet.decode()]).then(([info]) => info)
      .catch(error => { loaded.delete(form); throw error; }));
  }
  return loaded.get(form);
}

if (art) {
  const speech = document.querySelector("[data-yeoni-speech]");
  const effect = art.querySelector(".yh-reaction-art");
  const reactions = [
    {name:"wink", text:"우리만 아는 비밀로 할까요?", face:"wink"},
    {name:"hum", text:"따뜻한 차가 기다려요. 라라라♪", face:"hum"},
    {name:"petals", text:"오늘은 꽃잎 한\u00a0장 선물할게요.", face:"smileClosed"}
  ];
  let nextReaction = Math.floor(Math.random() * reactions.length);
  const patch = art.querySelector('[data-face]');
  const form = art.dataset.form || 'pig';
  let visible = false;
  let enabled = true;
  let greeted = false;
  let turn = 0;
  let timer;
  try { enabled = localStorage.getItem('cd:yeoni:motion') !== 'off'; } catch {}
  const humanActs = [
    ['welcome','먼 길 오셨지요. 이쪽에 편히 앉으세요.'],
    ['listen','천천히 말씀하세요. 어떤 대목에서 마음이 걸렸나요?'],
    ['offer','잔을 조금 가까이 놓아 드릴게요.'],
    ['speak','오늘은 그 이야기부터 함께 읽어 볼까요?']
  ];
  let nextAct = 0;
  let portrait;
  let stageUnavailable = false;
  const hero = art.closest('[data-home-hero]');
  const petals = document.createElement('span');
  petals.className = 'yh-drifting-petals';
  petals.setAttribute('aria-hidden', 'true');
  if (ggulggul && hero) {
    for (let i=0; i<4; i++) petals.appendChild(document.createElement('i'));
    hero.appendChild(petals);
  }
  let performanceReady;
  let actingPlayer;
  let useWorker = true;
  let cancelWarmup;
  function clearHumanAct() {
    actingPlayer?.stop();
    actingPlayer = undefined;
    art.removeAttribute('data-yeoni-playing');
  }
  function releaseHumanAct() {
    const pending = performanceReady;
    performanceReady = undefined;
    pending?.then(player => {
      player.canvas.remove();
      player.destroy();
    }, () => {});
  }
  function getHumanAct() {
    if (!performanceReady) {
      const request = import('./home-yeoni-motion.mjs?v=build-d4d0888f7386').then(({ prepareHumanAct }) =>
        prepareHumanAct(base, () => {
          if (performanceReady !== request) return;
          useWorker = false;
          releaseHumanAct();
          refresh();
        }, useWorker ? new URL('./home-yeoni-worker.mjs?v=build-447381133809', import.meta.url) : null)
      );
      performanceReady = request;
    }
    return performanceReady;
  }
  // Keep the WebGL surface mounted between gestures. The resting portrait still blinks.
  function mountHumanAct(player) {
    if (player.canvas.parentNode !== art) art.appendChild(player.canvas);
  }
  function warmHumanAct(current) {
    async function prepare() {
      cancelWarmup = undefined;
      if (current !== turn || document.hidden || preference.matches || constrained()) return;
      const request = getHumanAct();
      try {
        const player = await request;
        if (current === turn) mountHumanAct(player);
      } catch {
        if (performanceReady === request) releaseHumanAct();
      }
    }
    // A pageshow during preparation invalidates the old turn, not the shared player.
    if (performanceReady) { void prepare(); return; }
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(prepare, { timeout: 900 });
      cancelWarmup = () => window.cancelIdleCallback(id);
    } else {
      const id = setTimeout(prepare, 250);
      cancelWarmup = () => clearTimeout(id);
    }
  }
  async function perform(action, current) {
    let player;
    try { player = await getHumanAct(); }
    catch {
      // Retain the expression response on devices without a working WebGL context.
      if (current === turn) { releaseHumanAct(); refresh({ face: 'smile', name: 'petals' }); }
      return;
    }
    if (current !== turn) return;
    mountHumanAct(player);
    actingPlayer = player;
    player.play(action, () => {
      if (turn === current) refresh();
    });
    if (turn === current) art.setAttribute('data-yeoni-playing', '');
  }
  function refresh(reaction) {
    const current = ++turn;
    cancelWarmup?.();
    cancelWarmup = undefined;
    clearTimeout(timer);
    clearHumanAct();
    patch.hidden = true;
    effect.hidden = true;
    if (toggle) toggle.checked = enabled;
    const moving = visible && enabled && !document.hidden && !preference.matches && !constrained();
    petals.hidden = !moving;
    if (form === 'human') art.toggleAttribute('data-yeoni-awake', moving);
    if (portrait) {
      portrait.suspend(!moving);
      if (moving) portrait.pause(false);
      if (reaction?.face) portrait.stroke();
      return;
    }
    if (!moving) {
      if (!enabled || preference.matches || constrained()) releaseHumanAct();
      return;
    }
    if (ggulggul && form === 'pig' && !stageUnavailable) {
      import('./yeoni-stage.mjs').then(({mountYeoni}) => {
        if (current !== turn) return;
        portrait = mountYeoni({
          tap: art, poster: art.querySelector('img'), compact: true,
          onError() { portrait = null; stageUnavailable = true; refresh(); },
        });
      }).catch(() => {
        if (current === turn) { stageUnavailable = true; refresh(reaction); }
      });
      return;
    }
    if (reaction?.action && form === 'human') { void perform(reaction.action, current); return; }
    if (ggulggul && form === 'human' && !reaction?.face) warmHumanAct(current);
    // Human and pig share the expression atlas timing when the full stage is not mounted.
    frames(form).then(info => {
      if (current !== turn) return;
      const { left, top, width, height } = info.face;
      patch.style.left = 100*left/info.canvas[0] + '%';
      patch.style.top = 100*top/info.canvas[1] + '%';
      patch.style.width = 100*width/info.canvas[0] + '%';
      patch.style.height = 100*height/info.canvas[1] + '%';
      patch.style.backgroundImage = 'url('+base+form+'.webp)';
      patch.style.backgroundSize = (info.states.length*100)+'% 100%';
      function show(state) {
        const index = info.states.indexOf(state);
        patch.hidden = index < 0;
        if (index >= 0) patch.style.backgroundPositionX = 100*index/(info.states.length-1)+'%';
      }
      function wait(ms, callback) {
        timer = setTimeout(() => { if (turn === current) callback(); }, ms);
      }
      function blink(smiling, done) {
        show(smiling ? 'smileHalf' : 'half');
        wait(65, () => {
          show(smiling ? 'smileClosed' : 'closed');
          wait(80, () => {
            show(smiling ? 'smileHalf' : 'half');
            wait(65, () => { show(smiling ? 'smile' : 'open'); done(); });
          });
        });
      }
      function idle() { wait(4000 + Math.random()*3000, () => blink(false, idle)); }
      if (reaction?.face) {
        greeted = true;
        effect.dataset.gesture = reaction.name;
        effect.hidden = false;
        show(form === "pig" ? reaction.face : "smile");
        wait(1100, () => { effect.hidden = true; show("smile"); wait(320, () => { show("open"); idle(); }); });
        return;
      }
      if (greeted) { idle(); return; }
      greeted = true;
      show('smile');
      wait(650, () => blink(true, () => wait(650, () => { show('open'); idle(); })));
    }).catch(() => { if (turn === current) patch.hidden = true; });
  }
  function greet() {
    if (ggulggul && form === 'human') {
      const [action,line] = humanActs[nextAct];
      nextAct = (nextAct + 1) % humanActs.length;
      setHomeLabel(speech, 'home.shelf.human.' + action, line);
      refresh({action});
      return;
    }
    const reaction = reactions[nextReaction];
    nextReaction = (nextReaction + 1 + Math.floor(Math.random() * (reactions.length - 1))) % reactions.length;
    setHomeLabel(speech, 'home.shelf.' + reaction.name, reaction.text);
    refresh(reaction);
  }
  function keepTouchFocus(event) {
    // A tap from the resting page needs no mouse focus change. Keep keyboard,
    // assistive and mouse activation, as well as normal blur from an input.
    if (event.sourceCapabilities?.firesTouchEvents && document.activeElement === document.body) {
      event.preventDefault();
    }
  }
  for (const target of [art, document.querySelector('[data-yeoni-greet]')]) {
    target?.addEventListener('click', greet);
    if (ggulggul && form === 'human') target?.addEventListener('mousedown', keepTouchFocus);
  }
  toggle?.addEventListener('change', () => {
    enabled = toggle.checked;
    try { localStorage.setItem('cd:yeoni:motion', enabled ? 'on' : 'off'); } catch {}
    refresh();
  });
  const observer = new IntersectionObserver(entries => {
    const next = entries.at(-1).isIntersecting;
    if (next !== visible) { visible = next; refresh(); }
  });
  observer.observe(art);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pagehide', () => {
    ++turn;
    cancelWarmup?.();
    cancelWarmup = undefined;
    clearTimeout(timer);
    clearHumanAct();
    releaseHumanAct();
    petals.hidden = true;
    patch.hidden = true;
  });
  window.addEventListener('pageshow', refresh);
  preference.addEventListener('change', refresh);
  let limited = constrained();
  connection?.addEventListener('change', () => {
    const next = constrained();
    if (next === limited) return;
    limited = next;
    refresh();
  });
  refresh();
}

if (ggulggul && !customElements.get('cd-saju-reading-film')) {
  class ReadingFilm extends HTMLElement {
    connectedCallback() {
      this.visible = false;
      this.failed = false;
      this.sync = () => {
        const enabled = this.visible && !document.hidden && !preference.matches && !constrained() && !this.failed;
        if (!enabled) { this.release(); return; }
        if (this.firstChild) return;
        const neo = this.dataset.master === 'neo';
        const film = document.createElement('video');
        film.muted = film.defaultMuted = film.playsInline = film.loop = true;
        film.setAttribute('aria-hidden','true');
        film.poster = neo ? '/images/consultation-rooms/neo.webp' : '/images/fortune-tea-house/renewal/yeoni-room-poster.webp';
        film.src = neo ? '/images/consultation-rooms/neo.mp4' : '/images/saju/yeoni-pig-analysis.mp4';
        this.append(film);
        film.onerror = () => { if (film.parentNode === this) { this.failed = true; this.release(); } };
        void film.play().catch(() => film.onerror?.());
      };
      this.observer = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.sync(); });
      this.observer.observe(this);
      this.style.display = 'block';
      this.style.minHeight = '1px';
      document.addEventListener('visibilitychange', this.sync);
      preference.addEventListener('change', this.sync);
      connection?.addEventListener('change', this.sync);
    }
    release() {
      const film = this.firstChild;
      if (!film) return;
      film.onerror = null;
      film.remove();
      film.pause();
      film.removeAttribute('src');
      film.load();
    }
    disconnectedCallback() {
      this.observer.disconnect();
      this.release();
      document.removeEventListener('visibilitychange', this.sync);
      preference.removeEventListener('change', this.sync);
      connection?.removeEventListener('change', this.sync);
    }
  }
  customElements.define('cd-saju-reading-film', ReadingFilm);
}
