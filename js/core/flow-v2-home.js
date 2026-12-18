// FLOW_V2 홈 칩 필터 (STEP 2). 필터만 한다: 카드 숨김/표시, 선택 상태. 결제·이동 로직 없음.
(function () {
  var root = document.getElementById('flowV2Home');
  if (!root || root.getAttribute('data-flow-v2-ready')) return;
  root.setAttribute('data-flow-v2-ready', '1');
  var chips = root.querySelectorAll('[data-flow-v2-filter]');
  var cards = root.querySelectorAll('[data-flow-v2-category]');
  function select(chip) {
    var value = chip.getAttribute('data-flow-v2-filter');
    for (var i = 0; i < chips.length; i += 1) chips[i].setAttribute('aria-selected', chips[i] === chip ? 'true' : 'false');
    for (var j = 0; j < cards.length; j += 1) {
      cards[j].hidden = value !== 'all' && cards[j].getAttribute('data-flow-v2-category') !== value;
    }
  }
  root.addEventListener('click', function (event) {
    var chip = event.target && event.target.closest ? event.target.closest('[data-flow-v2-filter]') : null;
    if (chip) select(chip);
  });
  root.addEventListener('keydown', function (event) {
    var current = event.target && event.target.closest ? event.target.closest('[data-flow-v2-filter]') : null;
    if (!current || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
    var list = Array.prototype.slice.call(chips);
    var next = list[(list.indexOf(current) + (event.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length];
    next.focus();
    select(next);
    event.preventDefault();
  });
})();
