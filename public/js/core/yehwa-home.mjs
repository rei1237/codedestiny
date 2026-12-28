function mountFeaturedCarousel(root, signal) {
  const region = root.querySelector('[data-featured-carousel]');
  if (!region) return;
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const cards = Array.from(region.querySelector('.yh-featured-grid').children);
  const controls = region.querySelector('.featured-pagination');
  const play = controls.querySelector('[data-slide-play]');
  const counter = controls.querySelector('[data-slide-count]');
  const picker = region.querySelector('.deck-picker');
  const choice = picker.querySelector('[data-deck-choice]');
  const draw = picker.querySelector('[data-deck-draw]');
  const modes = region.querySelector('.deck-modes');
  const tabs = Array.from(modes.querySelectorAll('[data-deck-mode]'));
  const panel = region.querySelector('#deck-panel');
  const shortcuts = region.querySelector('.deck-shortcuts');
  const concerns = root.querySelector('.yh-more-consults');
  const back = region.querySelector('.deck-back');
  let mode = 'featured';
  let backTransition;
  let cardTransition;
  const titleOf = card => card.querySelector('h3, .basic-fortune-cover strong');
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, paused = motion.matches, hovering = false, visible = true, timer;
  const eligible = () => cards.filter(card =>
    (mode === 'featured' || card.hasAttribute('data-deck-basic') === (mode === 'fortune')) &&
    (!card.hasAttribute('data-cd-korean-only') || doc.documentElement.lang.startsWith('ko')));
  function updateChoices() {
    choice.replaceChildren(...eligible().map((card, position) => {
      const option = doc.createElement('option');
      option.value = String(position);
      option.textContent = titleOf(card)?.textContent.trim();
      return option;
    }));
    choice.value = String(index);
  }
  function schedule() {
    win.clearTimeout(timer);
    const active = eligible()[index];
    if (!active || paused || hovering || !visible || doc.hidden || (region.contains(doc.activeElement) && doc.activeElement !== play) || active.querySelector('details[open]')) return;
    timer = win.setTimeout(() => show(index + 1), 6500);
  }
  function show(next, animate = true, drawn = false) {
    const slides = eligible();
    if (!slides.length) return;
    cardTransition?.cancel();
    backTransition?.cancel();
    back.hidden = true;
    index = Math.max(0, Math.min(next, slides.length - 1));
    if (index === slides.length - 1) paused = true;
    cards.forEach(card => {
      card.hidden = card !== slides[index];
      card.toggleAttribute('data-moonlit-draw', drawn && !motion.matches && !card.hidden);
    });
    choice.value = String(index);
    if (animate && !motion.matches && slides[index].animate) {
      const front = slides[index];
      if (drawn) {
        // Two faces share the same axis and easing, meeting exactly edge-on.
        const timing = {duration: 1320, easing: 'cubic-bezier(.42,0,.2,1)'};
        back.hidden = false;
        backTransition = back.animate([
          {transform: 'perspective(1100px) rotateY(0deg)'}, {transform: 'perspective(1100px) rotateY(180deg)'}
        ], timing);
        backTransition.onfinish = () => { back.hidden = true; };
        cardTransition = front.animate([
          {transform: 'perspective(1100px) rotateY(-180deg)'}, {transform: 'perspective(1100px) rotateY(0deg)'}
        ], timing);
      } else {
        cardTransition = front.animate([
          {opacity: .72, transform: 'translateY(4px)'}, {opacity: 1, transform: 'translateY(0)'}
        ], {duration: 480, easing: 'ease-out'});
      }
    }
    counter.textContent = (index + 1) + ' / ' + slides.length;
    play.querySelector('[data-slide-pause-label]').hidden = paused;
    play.querySelector('[data-slide-play-label]').hidden = !paused;
    controls.querySelector('[data-slide-prev]').disabled = index === 0;
    controls.querySelector('[data-slide-next]').disabled = index === slides.length - 1;
    controls.hidden = slides.length < 2;
    schedule();
  }
  const on = (el, event, fn, options = {}) => el.addEventListener(event, fn, { ...options, signal });
  function selectMode(nextMode) {
    mode = nextMode;
    paused = motion.matches || mode !== 'featured';
    for (const tab of tabs) {
      const selected = tab.dataset.deckMode === mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) panel.setAttribute('aria-labelledby', tab.id);
    }
    shortcuts.hidden = mode !== 'fortune';
    concerns.hidden = mode !== 'concern';
    concerns.open = mode === 'concern';
    updateChoices();
    show(0, false);
  }
  function revealHash() {
    const target = doc.getElementById(win.location.hash.slice(1));
    if (target === region) selectMode('fortune');
    else if (target && concerns.contains(target)) selectMode('concern');
  }
  for (const tab of tabs) {
    on(tab, 'click', () => selectMode(tab.dataset.deckMode));
    on(tab, 'keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const target = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs.at(-1) : tabs[(tabs.indexOf(tab) + (event.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length];
      selectMode(target.dataset.deckMode);
      target.focus();
    });
  }
  on(win, 'hashchange', revealHash);
  on(choice, 'change', () => { paused = true; show(Number(choice.value)); });
  on(draw, 'click', () => {
    const count = eligible().length;
    paused = true;
    if (count > 1) show((index + 1 + Math.floor(Math.random() * (count - 1))) % count, true, true);
  });
  on(controls, 'click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button === play) {
      paused = !paused;
      show(!paused && index === eligible().length - 1 ? 0 : index, false);
    } else {
      paused = true;
      show(index + (button.hasAttribute('data-slide-next') ? 1 : -1));
    }
  });
  on(region, 'pointerenter', event => { hovering = event.pointerType === 'mouse'; schedule(); });
  on(region, 'pointerleave', () => { hovering = false; schedule(); });
  on(region, 'focusin', schedule);
  on(region, 'focusout', () => win.queueMicrotask(schedule));
  on(region, 'click', event => {
    if (event.target.closest('.yh-featured-grid a, .yh-featured-grid summary')) {
      paused = true;
      play.querySelector('[data-slide-pause-label]').hidden = true;
      play.querySelector('[data-slide-play-label]').hidden = false;
      schedule();
    }
  });
  on(region, 'toggle', schedule, { capture:true });
  on(doc, 'visibilitychange', schedule);
  on(motion, 'change', () => { paused = true; show(index, false); });
  let language = doc.documentElement.lang;
  const lang = new win.MutationObserver(() => {
    if (language === doc.documentElement.lang) return;
    language = doc.documentElement.lang;
    const current = cards.find(card => !card.hidden);
    index = Math.max(0, eligible().indexOf(current));
    updateChoices();
    show(index, false);
  });
  lang.observe(doc.documentElement, {attributes:true, attributeFilter:['lang']});
  const titleChanges = new win.MutationObserver(updateChoices);
  cards.map(titleOf).filter(Boolean).forEach(title => titleChanges.observe(title, {subtree:true, characterData:true, childList:true}));
  const observer = win.IntersectionObserver && new win.IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    schedule();
  });
  observer?.observe(region);
  region.setAttribute('data-carousel-ready','');
  signal.addEventListener('abort', () => { win.clearTimeout(timer); observer?.disconnect(); lang.disconnect(); titleChanges.disconnect(); picker.hidden = true;
    region.removeAttribute('data-carousel-ready');
    cards.forEach(card => { card.hidden = false; card.removeAttribute('data-moonlit-draw'); });
    cardTransition?.cancel();
    backTransition?.cancel(); back.hidden = true;
    controls.hidden = true; modes.hidden = true; shortcuts.hidden = false; concerns.hidden = false; concerns.open = false;
    panel.removeAttribute('role'); panel.removeAttribute('aria-labelledby');
  });
  modes.hidden = false;
  panel.setAttribute('role', 'tabpanel');
  picker.hidden = false;
  selectMode('featured');
  revealHash();
}

// UI-tour state is deliberately independent of profile onboarding and rewards.
export function mountYehwaHome(root) {
  if (!root || root.dataset.yhMounted) return () => {};
  root.dataset.yhMounted = 'true';
  const controller = new root.ownerDocument.defaultView.AbortController();
  mountFeaturedCarousel(root, controller.signal);
  // 2026-12-11 홈 재구성: 대표 상담(#cdSignatureConsult)·색인 허브 카드(#homeServices)는 히어로 섹션 밖 형제다.
  // 고민 피커·안내 투어는 홈 퍼널 전체(scope)에서 찾고, 계측은 홈 표면([data-yh-home]·[data-yh-surface])에서만 한다.
  const scope = root.closest('#cdHomeFunnel') || root;
  // 6단계(2026-12-11): 고민별 상담 접힘(.yh-more-consults)은 카탈로그(#cdAllFortunesRoot) 안에 있다. 모바일에서는 그 블록이
  // 홈 밖 '모든 운세' 패널로 옮겨지므로, 피커 질의와 클릭 위임은 홈 퍼널이 아니라 블록 자신에 건다.
  // 카탈로그 대화상자(#cdAllFortunes)는 홈 퍼널 밖에 있어 scope 안에서 못 찾는다 — 문서 전체에서 하나뿐인 접힘을 쓴다.
  const picker = scope.querySelector('.yh-more-consults') || root.ownerDocument.querySelector('#cdAllFortunesRoot .yh-more-consults');
  const pickerScope = picker || scope;
  const find = selector => scope.querySelector(selector) || picker?.querySelector(selector) || null;
  const surfaces = [root, ...scope.querySelectorAll('[data-yh-surface]')];
  const guide = root.querySelector('[data-yh-guide]');
  const start = find('[data-yh-start]');
  const desktop = root.ownerDocument.defaultView.matchMedia('(min-width:700px)');
  const concerns = scope.querySelector('.yh-find');
  const menu = root.closest('#cdHomeFunnel')?.querySelector('.yh-menu');
  const shell = root.closest('#cdHomeFunnel');
  const secondary = shell?.querySelectorAll('.yh-secondary') || [];
  function revealFragment() {
    const target = root.ownerDocument.getElementById(location.hash.slice(1));
    if (target?.dataset.pickerFragment) selectConcern(target.dataset.pickerFragmentGroup, false, target.dataset.pickerFragment);
    const fold = target?.closest('.yh-secondary,.yh-find');
    if (fold && !fold.open) {
      fold.open = true;
      target.scrollIntoView({block:'start'});
    }
  }
  function adaptLayout() {
    if (concerns instanceof HTMLDetailsElement) concerns.open = desktop.matches || location.hash === '#homeConcerns';
    secondary.forEach(fold => { fold.open = desktop.matches; });
    revealFragment();
    if (menu) menu.open = desktop.matches;

  }
  let step = 0;
  const lines = [
    '오늘 마음에 남은 이야기부터 골라볼까요?',
    '상담 내용과 이용 조건을 살펴보세요. 마음에 맞는 상담을 고르면 자세한 안내로 이어져요.',
    '지난 상담은 서비스별 기록에서 찾아볼 수 있어요. 꿀꿀 운세와 영냥이 기록을 나누어 두었어요.',
  ];
  function close() {
    guide.hidden = true;
    root.ownerDocument.querySelectorAll('[data-yh-highlight]').forEach(node => node.removeAttribute('data-yh-highlight'));
    start.focus({ preventScroll: true });
  }
  function show() {
    root.ownerDocument.querySelectorAll('[data-yh-highlight]').forEach(node => node.removeAttribute('data-yh-highlight'));
    const target = step > 0 ? find('[data-picker-card]:not([hidden]) .cd-picker-main') : find(`[data-yh-target="${step}"]`);
    if (!target || target.hidden) { close(); return; }
    target.setAttribute('data-yh-highlight', '');
    target.after(guide);
    guide.hidden = false;
    guide.querySelector('[data-yh-line]').textContent = window.cdTranslate?.('home.yehwa.line' + (step + 1), null, lines[step]) || lines[step];
    guide.querySelector('[data-yh-progress]').textContent = `${step + 1} / ${lines.length}`;
    guide.querySelector('[data-yh-prev]').disabled = step === 0;
    const last = step === lines.length - 1;
    guide.querySelector('[data-yh-my]').hidden = !last;
    guide.querySelector('[data-yh-next]').textContent = window.cdTranslate?.('home.yehwa.' + (last ? 'done' : 'next'), null, last ? '안내 마치기' : '다음') || (last ? '안내 마치기' : '다음');
    const portrait = guide.querySelector('.yh-portrait');
    const sprite = portrait.querySelector('img');
    if (!sprite.hasAttribute('src')) sprite.src = sprite.dataset.yhPortraitSrc;
    portrait.getAnimations?.().forEach(animation => animation.cancel());
    // Four original atelier cells: speaking 2, 3, 2, idle 0. Finite motion only.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sprite.getAnimations?.().forEach(animation => animation.cancel());
      sprite.animate?.([{transform:'translateX(-50%)'},{transform:'translateX(-75%)'},{transform:'translateX(-50%)'},{transform:'translateX(0)'}], {duration:440,easing:'steps(1,end)'});
    }
    guide.focus({preventScroll:true});
    const rect = guide.getBoundingClientRect();
    const cookiePanel = document.querySelector('[aria-labelledby="analytics-consent-title"]');
    const availableBottom = cookiePanel ? Math.min(window.innerHeight - 80, cookiePanel.getBoundingClientRect().top) : window.innerHeight - 80;
    if (rect.bottom > availableBottom || rect.top < 0) guide.scrollIntoView({block:'start',behavior:'instant'});
  }
  const onScopeClick = event => {
    if (event.__yhHandled) return;
    event.__yhHandled = true;
    const serviceLink = event.target.closest('a[data-cd-service-id],a[data-picker-service-id]');
    if (serviceLink && surfaces.some(surface => surface.contains(serviceLink))) {
      root.ownerDocument.defaultView.cdTrackDiscovery?.('select_item', {
        itemId: serviceLink.dataset.cdServiceId || serviceLink.dataset.pickerServiceId, itemListId: 'home',
      });
    }
    const button = event.target.closest('button');
    if (!button || !(scope.contains(button) || picker?.contains(button))) return;
    if (button.hasAttribute('data-yh-concern')) {
      selectConcern(button.dataset.yhConcern);
      if (!guide.hidden) show();
    } else if (button.hasAttribute('data-picker-more')) {
      selectConcern(selectedConcern, button.getAttribute('aria-expanded') !== 'true', selectedTopic);
    } else if (button.hasAttribute('data-picker-topic')) {
      selectConcern(selectedConcern, false, button.dataset.pickerTopic);
    } else if (button.hasAttribute('data-yh-start')) {
      if (pickerScope.querySelector('#yhResults')?.hidden) pickerScope.querySelector('[data-yh-concern]')?.click();
      step = 0;
      show();
    }
    else if (button.hasAttribute('data-yh-prev')) { step = Math.max(0,step - 1); show(); }
    else if (button.hasAttribute('data-yh-next')) { if (++step === lines.length) close(); else show(); }
    else if (button.matches('[data-yh-close],[data-yh-skip]')) close();
  };
  scope.addEventListener('click', onScopeClick, {signal:controller.signal});
  picker?.addEventListener('click', onScopeClick, {signal:controller.signal});
  picker?.addEventListener('keydown', event=>{if(event.key==='Escape'&&guide&&!guide.hidden){event.preventDefault();event.stopPropagation();close();}}, {signal:controller.signal});
  scope.addEventListener('keydown', event=>{if(event.key==='Escape'&&guide&&!guide.hidden){event.preventDefault();close();}}, {signal:controller.signal});
  if (menu) {
    menu.addEventListener('click', event => {
      if (!desktop.matches && event.target.closest('a[href^="#"]')) menu.open = false;
    }, {signal:controller.signal});
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !desktop.matches && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    }, {signal:controller.signal});
  }
  let selectedConcern = 'love', selectedTopic = 'all';
  function selectConcern(value, expanded = false, topic = 'all') {
    if (!pickerScope.querySelector('[data-yh-concern]')) return;
    selectedConcern = value;
    selectedTopic = topic;
    let matches = 0;
    pickerScope.querySelectorAll('[data-yh-concern]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.yhConcern === value)));
    pickerScope.querySelectorAll('[data-picker-card]').forEach(card => {
      const match = (value === 'all' || card.dataset.pickerGroups.split(' ').includes(value)) && (topic === 'all' || card.dataset.pickerTopics.split(' ').includes(topic));
      card.hidden = !match || (!expanded && matches >= 3);
      if (match) matches++;
    });
    const more = pickerScope.querySelector('[data-picker-more]');
    more.hidden = matches <= 3;
    more.setAttribute('aria-expanded', String(expanded));
    const moreKey = 'home.typographyPicker.' + (expanded ? 'less' : 'more');
    more.setAttribute('data-cd-trans', moreKey);
    more.textContent = window.cdTranslate?.(moreKey, null, expanded ? '접기' : '관련 상담 더 보기') || (expanded ? '접기' : '관련 상담 더 보기');
    pickerScope.querySelectorAll('[data-picker-topic]').forEach(button=>{
      button.hidden = button.dataset.pickerTopic !== 'all' && value !== 'all' && button.dataset.pickerTopicGroup !== value;
      button.setAttribute('aria-pressed', String(button.dataset.pickerTopic === topic));
    });
    pickerScope.querySelector('[data-picker-topics]').hidden = ![...pickerScope.querySelectorAll('[data-picker-topic]:not([hidden])')].some(button=>button.dataset.pickerTopic !== 'all');
    pickerScope.querySelector('[data-yh-selection]').textContent = pickerScope.querySelector('[data-yh-concern="' + value + '"]').textContent;
  }
  pickerScope.querySelector('.cd-picker-tabs')?.addEventListener('keydown', event => {
    const buttons = [...pickerScope.querySelectorAll('[data-yh-concern]')], index = buttons.indexOf(event.target);
    const next = event.key === 'ArrowRight' ? (index + 1) % buttons.length : event.key === 'ArrowLeft' ? (index + buttons.length - 1) % buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1;
    if (index < 0 || next < 0) return;
    event.preventDefault(); selectConcern(buttons[next].dataset.yhConcern); buttons[next].focus({preventScroll:true});
  }, {signal:controller.signal});
  selectConcern('love');
  adaptLayout();
  desktop.addEventListener('change', adaptLayout, {signal:controller.signal});
  root.ownerDocument.defaultView.addEventListener('hashchange', revealFragment, {signal:controller.signal});
  return () => { controller.abort(); delete root.dataset.yhMounted; };
}
// 마스터 모션(W4, 2026-11-21 사용자 요청): 홈 기본 마스터 카드 그림에 숨쉬기·흔들림과 꽃잎 4장. transform·opacity 만 쓰고,
// 화면에 보일 때만 돌며 움직임 줄이기면 아무것도 붙이지 않는다. 렌더 차단 CSS(yehwa-home.css)는 건드리지 않으려고 스타일을 여기서 늦게 넣는다.
// 롤백: false. App Router 쪽 스위치는 lib/master-motion/flags.mjs 의 같은 이름 상수다.
export const MASTER_MOTION_ENABLED = true;
const MASTER_MOTION_CSS = ".yh-basic-masters__art-wrap[data-mm-motion]>img{transform-origin:50% 100%}.yh-basic-masters__art-wrap[data-mm-motion=on]>img{animation:cdMmBreathe 6s ease-in-out infinite}.cd-mm-petals{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;display:none}[data-mm-motion=on]>.cd-mm-petals{display:block}.cd-mm-petal{position:absolute;top:0;left:calc(8% + var(--mm-i)*21%);width:8px;height:100%;opacity:0;animation:cdMmFall calc(7s + var(--mm-i)*1.3s) linear calc(var(--mm-i)*-2.3s) infinite}.cd-mm-petal::before{content:'';position:absolute;top:0;left:0;width:8px;height:8px;background:linear-gradient(135deg,var(--cd-accent-soft),var(--cd-gold));-webkit-mask:var(--cd-mm-shape) center/contain no-repeat;mask:var(--cd-mm-shape) center/contain no-repeat;animation:cdMmSpin calc(2.6s + var(--mm-i)*.4s) ease-in-out infinite alternate}.cd-mm-petals{--cd-mm-shape:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M10 1C15 5 16.5 11.5 10 19C3.5 11.5 5 5 10 1Z'/%3E%3C/svg%3E\")}@keyframes cdMmBreathe{0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-1.5px) rotate(.4deg)}50%{transform:translateY(-3px) rotate(0)}75%{transform:translateY(-1.5px) rotate(-.4deg)}}@keyframes cdMmFall{0%{transform:translate3d(0,-14px,0);opacity:0}12%{opacity:.85}80%{opacity:.85}100%{transform:translate3d(14px,100%,0);opacity:0}}@keyframes cdMmSpin{from{transform:translateX(-4px) rotate(-35deg)}to{transform:translateX(4px) rotate(40deg)}}@media (prefers-reduced-motion:reduce){.cd-mm-petals{display:none!important}.yh-basic-masters__art-wrap[data-mm-motion]>img{animation:none!important}}";
export function mountMasterMotion(doc) {
  const view = doc?.defaultView;
  if (!MASTER_MOTION_ENABLED || !view || doc.documentElement.dataset.cdMasterMotion) return;
  const wraps = [...doc.querySelectorAll('#cdHomeFunnel .yh-basic-masters__art-wrap')].filter(wrap => wrap.querySelector(':scope > img'));
  const reduce = view.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!wraps.length || reduce?.matches || typeof view.IntersectionObserver !== 'function') return;
  doc.documentElement.dataset.cdMasterMotion = 'true';
  const style = doc.createElement('style');
  style.id = 'cd-master-motion';
  style.textContent = MASTER_MOTION_CSS;
  doc.head.append(style);
  const observer = new view.IntersectionObserver(entries => entries.forEach(entry => {
    entry.target.dataset.mmMotion = entry.isIntersecting && !reduce?.matches ? 'on' : 'off';
  }), {rootMargin: '160px', threshold: 0.01});
  wraps.forEach(wrap => {
    const layer = doc.createElement('span');
    layer.className = 'cd-mm-petals';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 4; i += 1) {
      const petal = doc.createElement('span');
      petal.className = 'cd-mm-petal';
      petal.dataset.mmPetal = '';
      petal.style.setProperty('--mm-i', String(i));
      layer.append(petal);
    }
    wrap.querySelector(':scope > img').after(layer);
    wrap.dataset.mmMotion = 'off';
    observer.observe(wrap);
  });
  reduce?.addEventListener?.('change', () => wraps.forEach(wrap => { if (reduce.matches) wrap.dataset.mmMotion = 'off'; }));
}
if (typeof document !== 'undefined') {
  // 인기 상담 TOP5(W3): 홈 퍼널이 있을 때만 늦게 불러온다. 끄기는 popular-top5.mjs 의 POPULAR_TOP5_ENABLED.
  const mountPopularTop5 = () => { if (document.querySelector('#cdHomeFunnel [data-yh-home]')) import('./popular-top5.mjs').then(module => module.mountPopularTop5InShell(document)).catch(() => {}); };
  const mountShelf = () => {
    const shelf = document.querySelector('[data-question-shelf="garden"]');
    if (shelf) import('./question-shelf.mjs').then(({ mountQuestionShelf }) => mountQuestionShelf(shelf)).catch(() => {});
  };
  const boot = () => { document.querySelectorAll('#cdHomeFunnel [data-yh-home]').forEach(mountYehwaHome); mountMasterMotion(document); mountPopularTop5(); mountShelf(); };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded',boot,{once:true}); else boot();
}
