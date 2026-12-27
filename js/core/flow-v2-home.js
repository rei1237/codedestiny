// FLOW_V2 홈 칩 필터 (STEP 2). 필터만 한다: 카드 숨김/표시, 선택 상태. 결제·이동 로직 없음.
// STEP 2b: 해외 로케일 문구. 셸 번역기(js/cd-lang-native.js)는 코어 사전만 읽으므로 카드·칩·제목의
// data-catalog-key 는 여기서 /i18n/<locale>/catalog.json 으로 바꾼다. 한국어로 돌아오면 원문을 되돌린다.
(function () {
  var root = document.getElementById('flowV2Home');
  if (!root || root.getAttribute('data-flow-v2-ready')) return;
  root.setAttribute('data-flow-v2-ready', '1');
  var chips = root.querySelectorAll('[data-flow-v2-filter]');
  var cards = root.querySelectorAll('[data-flow-v2-category]');
  // 상품 12개 뒤에 이어 붙인 나머지 운세(#flowV2HomeMore). "전체"에서는 "운세 더 보기"를 눌러야 열리고,
  // 분류 칩을 고르면 그 분류의 운세가 상품·나머지 구분 없이 모두 보인다. 카드 한 장이 여러 분류에 속할 수 있다.
  var grid = document.getElementById('flowV2HomeGrid');
  var more = document.getElementById('flowV2HomeMore');
  var moreButton = root.querySelector('[data-flow-v2-more]');
  var expanded = false;
  var current = 'all';
  function inCategory(card, value) {
    return value === 'all' || (' ' + card.getAttribute('data-flow-v2-category') + ' ').indexOf(' ' + value + ' ') !== -1;
  }
  function anyVisible(list) {
    if (!list) return false;
    for (var i = 0; i < list.children.length; i += 1) if (!list.children[i].hidden) return true;
    return false;
  }
  function render() {
    for (var j = 0; j < cards.length; j += 1) cards[j].hidden = !inCategory(cards[j], current);
    if (grid) grid.hidden = !anyVisible(grid);
    if (more) more.hidden = (current === 'all' && !expanded) || !anyVisible(more);
    if (moreButton) {
      moreButton.hidden = current !== 'all' || expanded;
      moreButton.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }
  }
  function select(chip) {
    current = chip.getAttribute('data-flow-v2-filter');
    for (var i = 0; i < chips.length; i += 1) chips[i].setAttribute('aria-selected', chips[i] === chip ? 'true' : 'false');
    render();
  }
  root.addEventListener('click', function (event) {
    var target = event.target && event.target.closest ? event.target : null;
    var chip = target ? target.closest('[data-flow-v2-filter]') : null;
    if (chip) { select(chip); return; }
    if (target && target.closest('[data-flow-v2-more]')) {
      expanded = true;
      render();
      var first = more && more.querySelector('li:not([hidden]) a');
      if (first && first.focus) first.focus({ preventScroll: true });
    }
  });
  root.addEventListener('keydown', function (event) {
    var focused = event.target && event.target.closest ? event.target.closest('[data-flow-v2-filter]') : null;
    if (!focused || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
    var list = Array.prototype.slice.call(chips);
    var next = list[(list.indexOf(focused) + (event.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
    next.focus();
    select(next);
    event.preventDefault();
  });

  var FILE_BY_LANG = { en: 'en', ja: 'ja', 'zh-CN': 'zh-cn', 'zh-TW': 'zh-tw', vi: 'vi', hi: 'hi', es: 'es', fr: 'fr', de: 'de', nl: 'nl', ms: 'ms' };
  var dictionaries = {};
  // 질문 진열대(#questionShelf)도 같은 표시로 번역한다. 카드 문구가 concept.json 에도 있어 그때만 함께 읽는다.
  var shelf = document.getElementById('questionShelf');
  function marked(selector) {
    var found = Array.prototype.slice.call(root.querySelectorAll(selector));
    return shelf ? found.concat(Array.prototype.slice.call(shelf.querySelectorAll(selector))) : found;
  }
  function read(file, name) {
    return fetch('/i18n/' + file + '/' + name + '.json', { credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.json() : null; });
  }
  function currentLang() {
    try { return typeof window.cdGetCurrentLanguage === 'function' ? String(window.cdGetCurrentLanguage() || 'ko') : 'ko'; } catch (_) { return 'ko'; }
  }
  function lookup(dictionary, key) {
    return String(key || '').split('.').reduce(function (node, part) { return node == null ? undefined : node[part]; }, dictionary);
  }
  function load(file) {
    if (!dictionaries[file]) {
      dictionaries[file] = Promise.all([read(file, 'catalog'), shelf ? read(file, 'concept') : null])
        .then(function (parts) { return parts[0] && Object.assign({}, parts[1], parts[0]); })
        .catch(function () { delete dictionaries[file]; return null; });
    }
    return dictionaries[file];
  }
  // 원문은 data-catalog-ko 에 한 번만 보관한다(로케일 셸은 프리렌더가 미리 넣어 둔다). 다른 런타임
  // (앱의 Play 가격 표시 등)이 바꾼 글자는 덮지 않는다 — 원문이거나 여기서 쓴 값일 때만 바꾼다.
  function write(el, next) {
    var original = el.getAttribute('data-catalog-ko');
    if (original === null) { original = el.textContent; el.setAttribute('data-catalog-ko', original); }
    var last = el.getAttribute('data-catalog-last');
    if (el.textContent !== original && el.textContent !== last) return;
    var value = next || original;
    if (el.textContent !== value) el.textContent = value;
    el.setAttribute('data-catalog-last', value);
  }
  function apply(dictionary) {
    var keyed = marked('[data-catalog-key]');
    for (var i = 0; i < keyed.length; i += 1) {
      var text = dictionary && lookup(dictionary, keyed[i].getAttribute('data-catalog-key'));
      write(keyed[i], typeof text === 'string' ? text : '');
    }
    var prices = marked('[data-catalog-won]');
    var template = dictionary && lookup(dictionary, 'catalog.sheet.won');
    for (var j = 0; j < prices.length; j += 1) {
      var amount = Number(prices[j].getAttribute('data-catalog-won'));
      write(prices[j], typeof template === 'string' && amount > 0 ? template.replace('{amount}', amount.toLocaleString('en-US')) : '');
    }
    var attrs = marked('[data-catalog-attr]');
    for (var k = 0; k < attrs.length; k += 1) {
      var spec = String(attrs[k].getAttribute('data-catalog-attr') || '').split(':');
      var name = spec.shift();
      var key = spec.join(':');
      if (!name || !key) continue;
      var originName = 'data-catalog-ko-' + name.replace(/[^a-zA-Z0-9_-]/g, '-');
      var original = attrs[k].getAttribute(originName);
      if (original === null) { original = attrs[k].getAttribute(name) || ''; attrs[k].setAttribute(originName, original); }
      var translated = dictionary && lookup(dictionary, key);
      attrs[k].setAttribute(name, typeof translated === 'string' && translated ? translated : original);
    }
  }
  function localize() {
    var lang = currentLang();
    var file = FILE_BY_LANG[lang];
    if (!file) { apply(null); return; }
    load(file).then(function (dictionary) { if (currentLang() === lang) apply(dictionary); });
  }
  localize();
  document.addEventListener('cd:question-shelf', localize);
  window.addEventListener('cd:locale-ready', function () { window.setTimeout(localize, 0); });
  if (document.readyState !== 'complete') window.addEventListener('load', localize, { once: true });
})();
