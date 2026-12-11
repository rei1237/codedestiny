// 공용 홈 `/` 두 장 카드 뽑기 흐름(2026-12-12). app/components/MoonCardDraw.tsx 가 붙인다.
// 점진 향상: 카드는 서버 HTML 에서 실제 <a href> 다. 이 모듈이 없거나 실패하면 링크가 그대로 이동한다.
// 상태: idle → (shuffling) → picking(뒤집기) → revealed(말풍선·CTA·진행 링) → 이동.
// 축소 모션이면 뒤집기·셔플·기울기를 끄고, 공개 뒤 자동 이동하지 않는다(CTA 를 눌러야 간다).
export const DRAW_TIMING = Object.freeze({ flip: 650, ring: 1200, shuffle: 800 });
const TILT_MAX = 6;

/**
 * @param {HTMLElement} root  [data-draw-root]
 * @param {{ navigate?: (href: string) => void, prefetch?: (href: string) => void,
 *           track?: (name: string, params: Record<string, unknown>) => void,
 *           random?: () => number, variant?: string }} [options]
 */
export function attachMoonCardDraw(root, options = {}) {
  const win = root.ownerDocument.defaultView;
  const go = options.navigate || (href => win.location.assign(href));
  const prefetch = options.prefetch || (() => {});
  const track = options.track || (() => {});
  const random = options.random || Math.random;
  const variant = options.variant || root.getAttribute('data-draw-variant') || 'hero';
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = win.matchMedia('(hover: hover) and (pointer: fine)');
  const cards = [...root.querySelectorAll('[data-draw-card]')];
  const panels = [...root.querySelectorAll('[data-draw-reveal]')];
  const live = root.querySelector('[data-draw-live]');
  const randomButton = root.querySelector('[data-draw-random]');
  const removers = [];
  const timers = new Set();
  const warmed = new Set();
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
  // 공개 패널은 같은 칸에 겹쳐 있어 열고 닫아도 높이가 변하지 않는다. 닫힌 패널은 inert 로 포커스·낭독에서 뺀다.
  const setOpen = (panel, open) => {
    panel.toggleAttribute('data-open', open);
    panel.toggleAttribute('inert', !open);
    panel.setAttribute('aria-hidden', String(!open));
  };
  const resetTilt = card => {
    for (const key of ['rx', 'ry', 'shine-x', 'shine-y']) card.style.removeProperty(`--md-${key}`);
    delete card.dataset.hovered;
    delete card.dataset.pressed;
  };

  const reset = () => {
    clearTimers();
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
    panels.forEach(panel => setOpen(panel, false));
    if (randomButton) randomButton.disabled = false;
    announce('');
  };

  const navigate = () => {
    if (!selected || navigated) return;
    navigated = true;
    go(selected.getAttribute('href'));
  };

  const reveal = () => {
    if (!selected) return;
    root.dataset.drawState = 'revealed';
    const side = sideOf(selected);
    const panel = panels.find(item => item.getAttribute('data-draw-reveal') === side);
    if (panel) {
      setOpen(panel, true);
      // 처음 방문의 동의 배너처럼 아래에 고정된 띠가 행동 버튼을 가리지 않게, 패널 아래 끝을 화면 아래 96px 위로 올린다.
      const rect = panel.getBoundingClientRect();
      const limit = win.innerHeight - 96;
      if (rect.bottom > limit && typeof win.scrollBy === 'function') win.scrollBy({ top: rect.bottom - limit, behavior: reduced.matches ? 'auto' : 'smooth' });
    }
    if (reduced.matches) {
      announce(panel?.getAttribute('data-live-manual'));
      panel?.querySelector('[data-draw-enter]')?.focus({ preventScroll: true });
      return;
    }
    announce(panel?.getAttribute('data-live-auto'));
    later(navigate, DRAW_TIMING.ring);
  };

  const select = (card, method) => {
    if (selected) return;
    selected = card;
    root.dataset.drawState = 'picking';
    card.dataset.selected = '';
    cards.forEach(other => {
      resetTilt(other);
      if (other !== card) { other.dataset.dimmed = ''; other.setAttribute('aria-disabled', 'true'); other.setAttribute('tabindex', '-1'); }
    });
    if (randomButton) randomButton.disabled = true;
    warm(card);
    try { if (!reduced.matches && typeof win.navigator.vibrate === 'function') win.navigator.vibrate(10); } catch { /* 진동은 선택 사항 */ }
    try { track('home_card_pick', { side: sideOf(card), method, variant }); } catch { /* 계측 실패는 무시 */ }
    later(reveal, reduced.matches ? 0 : DRAW_TIMING.flip);
  };

  const again = () => {
    const previous = selected;
    reset();
    previous?.focus({ preventScroll: true });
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
      card.style.setProperty('--md-shine-x', `${Math.round(50 + x * 40)}%`);
      card.style.setProperty('--md-shine-y', `${Math.round(50 + y * 40)}%`);
    });
  });

  on(randomButton, 'click', () => {
    if (root.dataset.drawState !== 'idle' || !cards.length) return;
    root.dataset.drawState = 'shuffling';
    randomButton.disabled = true;
    announce(randomButton.getAttribute('data-live-shuffle'));
    const pick = cards[Math.min(cards.length - 1, Math.floor(random() * cards.length))];
    later(() => select(pick, 'random'), reduced.matches ? 0 : DRAW_TIMING.shuffle);
  });

  root.querySelectorAll('[data-draw-again]').forEach(button => on(button, 'click', again));
  root.querySelectorAll('[data-draw-enter]').forEach(link => on(link, 'click', () => { clearTimers(); navigated = true; }));
  on(root, 'keydown', event => { if (event.key === 'Escape' && selected) again(); });
  // 뒤로가기로 돌아오면(bfcache 포함) 대기 상태로 되돌린다.
  on(win, 'pageshow', reset);
  on(win, 'pagehide', clearTimers);
  on(reduced, 'change', () => cards.forEach(resetTilt));

  reset();
  // ShellHomeHardNavGuard 는 이 표식 안의 [data-home-card] 앵커를 가로채지 않는다(덱이 이동을 맡는다).
  root.setAttribute('data-home-card-motion', '');
  return () => {
    clearTimers();
    removers.forEach(remove => remove());
    root.removeAttribute('data-home-card-motion');
    delete root.dataset.drawState;
  };
}
