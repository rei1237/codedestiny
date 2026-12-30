// Select once while parsing the welcome illustration. Only the selected poster is requested.
(function () {
  var stage = document.currentScript && document.currentScript.parentElement;
  if (!stage || !stage.hasAttribute('data-home-yeoni') || stage.dataset.form) return;
  var human = Math.random() < 0.5;
  stage.dataset.form = human ? 'human' : 'pig';
  var image = new Image();
  image.alt = '';
  image.width = human ? 600 : 800;
  image.height = human ? 720 : 800;
  image.decoding = 'async';
  image.fetchPriority = 'high';
  image.sizes = '(max-width:600px) 136px, 220px';
  if (human && /^\/ggulggul(?:\/|$)/.test(location.pathname)) {
    stage.dataset.crop = 'bust';
    image.width = image.height = 256;
    image.src = '/images/fortune-tea-house/hanbok-yeoni/portrait.webp';
  } else if (human) {
    var portrait = '/images/home/yeoni-expressions/human-portrait-';
    image.srcset = portrait + '320.webp 320w, ' + portrait + '600.webp 600w';
    image.src = portrait + '320.webp';
  } else {
    image.srcset = '/images/home/illustrated/yeoni-character-320.webp 320w, /images/home/illustrated/yeoni-character-480.webp 480w';
    image.src = '/images/home/illustrated/yeoni-character-480.webp';
  }
  stage.appendChild(image);
})();
// 2026-12-15 도착 꽃잎: `/` 카드 다이브(lib/navigation/moon-card-draw.mjs)가 남긴 표식을 한 번만 읽고 지운다.
// 꽃잎 다섯 장이 히어로 배경 위·글과 버튼 아래로 내려앉고 사라진다(≤700ms, transform·opacity 만, 누르기를 막지 않는다 — styles/home-funnel.css).
// 바로 들어온 방문·모션 줄이기·연이 움직임 끔이면 그리지 않는다.
(function () {
  var stage = document.currentScript && document.currentScript.parentElement;
  var hero = stage && stage.closest ? stage.closest('[data-home-hero]') : null;
  if (!hero) return;
  var flag = null;
  try {
    flag = window.sessionStorage.getItem('cd-draw-arrival');
    if (flag) window.sessionStorage.removeItem('cd-draw-arrival');
  } catch (_) { return; }
  if (flag !== 'ggulggul' || !/^\/ggulggul(?:\/|$)/.test(location.pathname)) return;
  try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (_) {}
  try { if (window.localStorage.getItem('cd:yeoni:motion') === 'off') return; } catch (_) {}
  var layer = document.createElement('span');
  layer.className = 'yh-arrival-petals';
  layer.setAttribute('aria-hidden', 'true');
  // [가로 %, 내려앉는 높이 %, 옆 흔들림 px, 마지막 기울기 deg, 늦춤 ms, 크기 px] — 늦춤 120 + 560 = 680ms 안에 끝난다.
  // 내려앉는 자리는 글·버튼·인사 칩이 없는 빈 곳이다(실측 2026-12-15). 좁은 화면(≤699px, 그림 위·글 아래 한 단)은 연이 그림 양옆,
  // 넓은 화면(글 왼쪽·그림 오른쪽 두 칸)은 글 칸과 그림 사이·그림 오른쪽 끝·CTA 오른쪽 빈자리.
  var narrow = false;
  try { narrow = window.matchMedia('(max-width: 699px)').matches; } catch (_) {}
  (narrow
    ? [[7, 9, -22, 12, 0, 11], [19, 24, 16, -24, 40, 13], [9, 35, -12, 30, 90, 9], [79, 7, 20, -14, 30, 12], [89, 19, -16, 22, 120, 10]]
    : [[58, 12, -22, 12, 0, 12], [62, 62, 16, -24, 40, 14], [40, 80, -12, 30, 90, 10], [88, 20, 20, -14, 30, 13], [93, 56, -16, 22, 120, 11]]
  ).forEach(function (p) {
    var petal = document.createElement('i');
    petal.style.cssText = '--px:' + p[0] + '%;--py:' + p[1] + '%;--dx:' + p[2] + 'px;--pr:' + p[3] + 'deg;--pd:' + p[4] + 'ms;--pw:' + p[5] + 'px';
    layer.appendChild(petal);
  });
  hero.setAttribute('data-arrival', 'petals');
  hero.appendChild(layer);
  window.setTimeout(function () { layer.remove(); hero.removeAttribute('data-arrival'); }, 900);
})();
