// FLOW_V2 홈 칩 필터 (STEP 2). 필터만 한다: 카드 숨김/표시, 선택 상태. 결제·이동 로직 없음.
// 해외 로케일 문구는 js/core/question-shelf-locale.js 가 바꾼다.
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
})();
