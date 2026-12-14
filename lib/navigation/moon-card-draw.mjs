// 공용 홈 `/` 두 장 카드 흐름. app/components/MoonCardDraw.tsx 가 붙인다.
// 2026-12-14 「카드 속으로」(사용자 결정): 누르면 카드가 한 바퀴 돌고(spin) → 그림이 화면 가득 커지며(dive)
// 연이는 꽃잎, 영냥이는 별가루가 흩날리고 → 도착 화면과 같은 색으로 덮인 뒤 이동한다. 탭부터 이동까지 0.7초 안.
// 점진 향상: 카드는 서버 HTML 에서 실제 <a href> 다. 이 모듈이 없거나 실패하면 링크가 그대로 이동한다.
// 상태: idle → (shuffling) → spinning → diving → 이동. 축소 모션이면 연출 없이 바로 이동한다.
export const DRAW_TIMING = Object.freeze({ spin: 260, dive: 340, shuffle: 640 });
const TILT_MAX = 6;
// 그림이 화면을 덮은 뒤에도 가장자리 둥근 모서리가 보이지 않게 조금 더 키운다.
const DIVE_OVERSCAN = 1.08;
// 착지 연출이 있는 도착 화면. 표식 값은 카드의 data-side 그대로다.
const ARRIVAL_SIDES = new Set(['ggulggul', 'yeongnyangi']);

/**
 * @param {HTMLElement} root  [data-draw-root]
 * @param {{ navigate?: (href: string) => void, prefetch?: (href: string) => void,
 *           track?: (name: string, params: Record<string, unknown>) => void,
 *           random?: () => number, variant?: string }} [options]
 */
export function attachMoonCardDraw(root, options = {}) {
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const go = options.navigate || (href => win.location.assign(href));
  const prefetch = options.prefetch || (() => {});
  const track = options.track || (() => {});
  const random = options.random || Math.random;
  const variant = options.variant || root.getAttribute('data-draw-variant') || 'hero';
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = win.matchMedia('(hover: hover) and (pointer: fine)');
  const cards = [...root.querySelectorAll('[data-draw-card]')];
  const live = root.querySelector('[data-draw-live]');
  const randomButton = root.querySelector('[data-draw-random]');
  // 덮는 층은 쌓임 맥락을 벗어나려고 body 에 따로 그려진다(하이드레이션 뒤에 생기므로 쓸 때 찾는다).
  const findPortal = () => root.querySelector('[data-draw-portal]') || doc.querySelector('[data-draw-portal]');
  const removers = [];
  const timers = new Set();
  const warmed = new Set();
  const animations = [];
  let selected = null;
  let navigated = false;

  const on = (node, type, handler, opts) => {
    if (!node) return;
    node.addEventListener(type, handler, opts);
    removers.push(() => node.removeEventListener(type, handler, opts));
  };
  const later = (fn, ms) => {
    const id = win.setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
  };
  const clearTimers = () => { timers.forEach(id => win.clearTimeout(id)); timers.clear(); };
  const announce = text => { if (live) live.textContent = text || ''; };
  const sideOf = card => card.getAttribute('data-side');
  const warm = card => {
    const href = card.getAttribute('href');
    if (!href || warmed.has(href)) return;
    warmed.add(href);
    try { prefetch(href); } catch { /* 미리 받기 실패는 이동을 막지 않는다 */ }
  };
  const resetTilt = card => {
    for (const key of ['rx', 'ry']) card.style.removeProperty(`--md-${key}`);
    delete card.dataset.hovered;
    delete card.dataset.pressed;
  };
  const stopAnimations = () => { animations.splice(0).forEach(animation => { try { animation.cancel(); } catch { /* 이미 끝남 */ } }); };

  const reset = () => {
    clearTimers();
    stopAnimations();
    selected = null;
    navigated = false;
    root.dataset.drawState = 'idle';
    cards.forEach(card => {
      resetTilt(card);
      delete card.dataset.selected;
      delete card.dataset.dimmed;
      card.removeAttribute('aria-disabled');
      card.removeAttribute('tabindex');
    });
    const portal = findPortal();
    if (portal) {
      portal.removeAttribute('data-side');
      portal.removeAttribute('data-active');
      portal.querySelector('[data-draw-portal-art]')?.removeAttribute('style');
    }
    if (randomButton) randomButton.disabled = false;
    announce('');
  };

  const navigate = () => {
    if (!selected || navigated) return;
    navigated = true;
    // 도착 화면이 착지 연출을 한 번 그리게 표식을 남긴다(다이브로 들어올 때만). 꽃정원은 꽃잎(js/core/home-yeoni-portrait.js),
    // 점술방은 별가루(app/yeongnyangi/_components/NightHero.tsx)이고, 도착 화면이 읽자마자 지운다.
    const side = sideOf(selected);
    if (ARRIVAL_SIDES.has(side) && !reduced.matches) {
      try { win.sessionStorage.setItem('cd-draw-arrival', side); } catch { /* 저장소가 막혀도 이동은 그대로 */ }
    }
    go(selected.getAttribute('href'));
  };

  // 고른 카드의 그림을 화면 고정 층에 같은 자리·크기로 띄운 뒤, 가운데로 옮기며 화면을 덮을 만큼 키운다(transform 만 움직인다).
  const dive = () => {
    if (!selected) return;
    root.dataset.drawState = 'diving';
    const source = selected.querySelector('[data-draw-art] img');
    const rect = (selected.querySelector('[data-draw-art]') || selected).getBoundingClientRect();
    const portal = findPortal();
    const portalArt = portal?.querySelector('[data-draw-portal-art]');
    if (portal && portalArt && rect.width && rect.height) {
      portal.setAttribute('data-side', sideOf(selected));
      portal.setAttribute('data-active', '');
      // 카드 앞면과 같은 파일(이미 받은 것)을 배경으로 깐다. 카드처럼 가운데 기준 cover 로 자른다.
      const art = source?.currentSrc || source?.src;
      const vw = win.innerWidth, vh = win.innerHeight;
      const scale = Math.max(vw / rect.width, vh / rect.height) * DIVE_OVERSCAN;
      const dx = vw / 2 - (rect.left + rect.width / 2);
      const dy = vh / 2 - (rect.top + rect.height / 2);
      Object.assign(portalArt.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, backgroundImage: art ? `url("${art}")` : '' });
      if (typeof portalArt.animate === 'function') {
        animations.push(portalArt.animate(
          [{ transform: 'translate(0, 0) scale(1)' }, { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${scale.toFixed(3)})` }],
          { duration: DRAW_TIMING.dive, easing: 'cubic-bezier(.65, 0, .25, 1)', fill: 'forwards' },
        ));
      }
    }
    later(navigate, DRAW_TIMING.dive);
  };

  const select = (card, method) => {
    if (selected) return;
    selected = card;
    card.dataset.selected = '';
    cards.forEach(other => {
      resetTilt(other);
      if (other !== card) { other.dataset.dimmed = ''; other.setAttribute('aria-disabled', 'true'); other.setAttribute('tabindex', '-1'); }
    });
    if (randomButton) randomButton.disabled = true;
    warm(card);
    announce(card.getAttribute('data-live'));
    try { track('home_card_pick', { side: sideOf(card), method, variant }); } catch { /* 계측 실패는 무시 */ }
    if (reduced.matches) { root.dataset.drawState = 'leaving'; navigate(); return; }
    root.dataset.drawState = 'spinning';
    try { if (typeof win.navigator.vibrate === 'function') win.navigator.vibrate(10); } catch { /* 진동은 선택 사항 */ }
    later(dive, DRAW_TIMING.spin);
  };

  cards.forEach(card => {
    on(card, 'click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (root.dataset.drawState !== 'idle') return;
      select(card, 'pick');
    });
    on(card, 'keydown', event => {
      if (event.key !== ' ' && event.key !== 'Spacebar') return;
      event.preventDefault();
      if (root.dataset.drawState === 'idle') select(card, 'pick');
    });
    on(card, 'pointerenter', () => warm(card));
    on(card, 'focus', () => warm(card));
    on(card, 'touchstart', () => warm(card), { passive: true });
    on(card, 'pointerdown', event => {
      if (event.button !== 0 || root.dataset.drawState !== 'idle' || reduced.matches) return;
      card.dataset.pressed = '';
    });
    on(card, 'pointerup', () => { delete card.dataset.pressed; });
    on(card, 'pointercancel', () => resetTilt(card));
    on(card, 'pointerleave', () => resetTilt(card));
    on(card, 'pointermove', event => {
      if (event.pointerType === 'touch' || reduced.matches || !fine.matches || root.dataset.drawState !== 'idle') return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const clamp = value => Math.max(-1, Math.min(1, value));
      const x = clamp((event.clientX - rect.left) / rect.width * 2 - 1);
      const y = clamp((event.clientY - rect.top) / rect.height * 2 - 1);
      card.dataset.hovered = '';
      card.style.setProperty('--md-rx', `${(-y * TILT_MAX).toFixed(2)}deg`);
      card.style.setProperty('--md-ry', `${(x * TILT_MAX).toFixed(2)}deg`);
    });
  });

  on(randomButton, 'click', () => {
    if (root.dataset.drawState !== 'idle' || !cards.length) return;
    randomButton.disabled = true;
    const pick = cards[Math.min(cards.length - 1, Math.floor(random() * cards.length))];
    if (reduced.matches) { select(pick, 'random'); return; }
    root.dataset.drawState = 'shuffling';
    announce(randomButton.getAttribute('data-live-shuffle'));
    later(() => select(pick, 'random'), DRAW_TIMING.shuffle);
  });

  // 뒤로가기로 돌아오면(bfcache 포함) 화면을 덮은 층을 걷고 대기 상태로 되돌린다.
  on(win, 'pageshow', reset);
  on(win, 'pagehide', clearTimers);
  on(reduced, 'change', () => cards.forEach(resetTilt));

  reset();
  // ShellHomeHardNavGuard 는 이 표식 안의 [data-home-card] 앵커를 가로채지 않는다(덱이 이동을 맡는다).
  root.setAttribute('data-home-card-motion', '');
  return () => {
    clearTimers();
    stopAnimations();
    removers.forEach(remove => remove());
    root.removeAttribute('data-home-card-motion');
    delete root.dataset.drawState;
  };
}
