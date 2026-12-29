import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { POPULAR_SERVICES, POPULAR_TOP_N } from '../../js/core/popular-services.mjs';
import { renderPopularTop5, mountPopularTop5, mountPopularTop5InShell, popularTop5Copy, popularTop5SkeletonHtml, toPopularRows, POPULAR_TOP5_CURATED_TITLE, POPULAR_TOP5_MIN_SALES_ROWS } from '../../js/core/popular-top5.mjs';

// 2026-11-21 메인 인기 TOP5 → 2026-11-22: 모든 줄에 1~5위 숫자, 추천으로 채운 줄에만 "추천" 꼬리표.
// → 2026-12-05 결정 3: 판매 순위 자리가 3개 미만이면 "운영진이 고른 상담", 순위 숫자·꼬리표 없음. 3개 이상이면 원래 표시.
// API 가 실패·지연되면 운영진이 고른 목록으로 자리를 지키고, 오늘 받은 응답은 캐시로 바로 그린다.
const items = (sources) => [
  'new-year-ai-consultation', 'love-secret-ai-consultation', 'life-book-ai-consultation', 'master-love-codex', 'fortune-tea-house-tarot-consultation',
].map((featureKey, index) => ({ featureKey, rank: index + 1, source: sources[index] }));
const reply = (body, ok = true) => async () => ({ ok, json: async () => body });

function dom() {
  const { window } = new JSDOM('<!doctype html><html lang="ko"><head></head><body><div id="cdHomeFunnel"><section data-yh-home><section class="yh-situations"></section><a class="yh-all" href="/">all</a></section></div></body></html>', { url: 'https://cd.test/ggulggul/' });
  return window;
}

test('웹 홈의 추천 제목과 출처는 정상 응답과 오류를 구별하고 판매 순위만 번호를 붙인다', async () => {
  assert.match(popularTop5SkeletonHtml({ showcase: true }), /<h2 class="cd-pop5__title">추천 상담 5선<\/h2>/);
  for (const count of [2, 3, null]) {
    const window = dom();
    const section = window.document.createElement('section');
    section.setAttribute('data-cd-pop5-showcase', '');
    window.document.body.append(section);
    const fetchImpl = count === null ? reply(null, false) : reply({
      ok: true, asOf: '2026-12-28', windowDays: 30, items: items(Array.from({ length: 5 }, (_, i) => i < count ? 'sales' : 'curated')),
    });
    const ready = mountPopularTop5(section, { fetchImpl });
    const title = () => section.querySelector('.cd-pop5__title');
    assert.equal(title().textContent, '추천 상담 5선');
    assert.equal(await ready, true);
    const ranked = count === 3;
    assert.equal(title().textContent, ranked ? '지금 많이 찾는 상담 TOP5' : '추천 상담 5선');
    assert.equal(section.getAttribute('aria-labelledby'), title().id);
    assert.equal(section.dataset.cdPop5Mode, ranked ? 'ranked' : 'curated');
    assert.equal(section.querySelectorAll('.cd-pop5__rank').length, ranked ? 5 : 0);
    assert.equal(section.querySelectorAll('.cd-pop5__tag').length, ranked ? 2 : 0);
    assert.equal(section.querySelectorAll('.cd-pop5__question').length, 5);
    assert.equal(section.querySelector('[data-cd-pop5-service="love-secret-ai"] .cd-pop5__question').textContent, '먼저 연락해도 될까요?');
    for (const row of section.querySelectorAll('[data-cd-pop5-service]')) {
      const image = row.querySelector('img');
      assert.equal(image.getAttribute('src'), `/images/service-introductions/${row.dataset.cdPop5Service}-640.webp`);
      assert.equal(image.width / image.height, 1.5);
      assert.match(image.srcset, /320w, .*640w, .*1536w/);
    }
    assert.equal(section.hasAttribute('data-cd-pop5-fallback'), count === null);
    const period = section.querySelector('.cd-pop5__period').textContent;
    if (count === null) assert.match(period, /순위를 불러오지 못했어요.*운영진이 고른 추천 상담/);
    else if (ranked) assert.match(period, /최근 30일 구매 순위.*12월 28일 기준.*운영진이 고른 상담/);
    else assert.equal(period, '운영진이 고른 추천 상담이에요.');
  }
});

test('웹 홈 상담마다 제목과 가격 사이에 고유한 생활 질문을 넣고 글꼴에 포함한다', () => {
  const section = dom().document.createElement('section');
  section.setAttribute('data-cd-pop5-showcase', '');
  const questions = new Set();
  const glyphs = new Set(popularTop5Copy());
  for (let start = 0; start < POPULAR_SERVICES.length; start += POPULAR_TOP_N) {
    const services = Array.from({ length: POPULAR_TOP_N }, (_, index) => POPULAR_SERVICES[(start + index) % POPULAR_SERVICES.length]);
    const rows = services.map((service, index) => ({ featureKey: service.featureKey, rank: index + 1, source: 'sales' }));
    assert.equal(renderPopularTop5(section, { ok: true, items: rows }), true);
    for (const link of section.querySelectorAll('.cd-pop5__link')) {
      const [name, question, price] = link.querySelector('.cd-pop5__body').children;
      assert.equal(name.className, 'cd-pop5__name');
      assert.equal(question.className, 'cd-pop5__question', link.dataset.cdPop5Service);
      assert.equal(price.className, 'cd-pop5__price');
      assert.match(question.textContent, /^.{1,21}\?$/u);
      assert.ok([...question.textContent].every((ch) => glyphs.has(ch)), question.textContent);
      questions.add(question.textContent);
    }
  }
  assert.equal(questions.size, POPULAR_SERVICES.length);
});

test('판매 순위가 3자리 이상이면 TOP5 제목, 모든 줄에 순위 숫자, 추천 자리는 꼬리표와 기간 문구', async () => {
  assert.equal(POPULAR_TOP5_MIN_SALES_ROWS, 3);
  const window = dom();
  const tracked = [];
  window.cdTrack = (name, params) => tracked.push([name, params]);
  const section = window.document.createElement('section');
  window.document.body.append(section);
  const ok = await mountPopularTop5(section, { fetchImpl: reply({ ok: true, asOf: '2026-11-21', windowDays: 30, items: items(['sales', 'sales', 'sales', 'curated', 'curated']) }) });
  assert.equal(ok, true);
  assert.equal(section.querySelector('.cd-pop5__title').textContent, '지금 많이 찾는 상담 TOP5');
  assert.equal(section.dataset.cdPop5Mode, 'ranked');
  assert.equal(section.querySelector('.cd-pop5__list').tagName, 'OL');
  const ranks = [...section.querySelectorAll('.cd-pop5__rank')].map((node) => node.textContent);
  assert.deepEqual(ranks, ['1', '2', '3', '4', '5']);
  const tagged = [...section.querySelectorAll('.cd-pop5__link')].map((link) => Boolean(link.querySelector('.cd-pop5__tag')));
  assert.deepEqual(tagged, [false, false, false, true, true]);
  assert.match(section.querySelector('.cd-pop5__period .cd-pop5__detail').textContent, /추천/);
  assert.match(section.querySelector('.cd-pop5__period').textContent, /최근 30일 구매 순위 · 11월 21일 기준/);
  assert.equal(section.querySelector('a').getAttribute('href'), '/new-year-ai-consultation/');
  section.querySelectorAll('a')[2].dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.deepEqual(tracked, [['popular_top5_click', { rank: 3, source: 'sales', service_id: 'life-book-ai', surface: 'home' }]]);
});

test('판매 순위가 3자리 미만이면 "운영진이 고른 상담", 순위 숫자·추천 꼬리표 없이 그린다', async () => {
  for (const sources of [['sales', 'sales', 'curated', 'curated', 'curated'], ['sales', 'curated', 'curated', 'curated', 'curated'], ['curated', 'curated', 'curated', 'curated', 'curated']]) {
    const window = dom();
    const tracked = [];
    window.cdTrack = (name, params) => tracked.push([name, params]);
    const section = window.document.createElement('section');
    window.document.body.append(section);
    assert.equal(await mountPopularTop5(section, { fetchImpl: reply({ ok: true, asOf: '2026-12-07', windowDays: 30, items: items(sources) }) }), true);
    assert.equal(section.querySelector('.cd-pop5__title').textContent, POPULAR_TOP5_CURATED_TITLE);
    assert.equal(section.getAttribute('aria-labelledby'), section.querySelector('.cd-pop5__title').id);
    assert.equal(section.dataset.cdPop5Mode, 'curated');
    assert.equal(section.querySelector('.cd-pop5__list').tagName, 'UL');
    assert.equal(section.querySelectorAll('.cd-pop5__rank').length, 0, sources.join(','));
    assert.equal(section.querySelectorAll('.cd-pop5__tag').length, 0);
    assert.equal(section.querySelectorAll('.cd-pop5__link').length, 5);
    assert.doesNotMatch(section.textContent, /TOP5|구매 순위|\d위/);
    assert.equal(section.querySelector('.cd-pop5__period').textContent, '운영진이 고른 추천 상담이에요.');
    section.querySelectorAll('a')[0].dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
    assert.equal(tracked[0][1].source, sources[0], '분석에는 원래 출처가 남는다');
  }
  // 스켈레톤(데이터 전)도 순위를 주장하지 않는다.
  assert.match(popularTop5SkeletonHtml(), new RegExp(`<h2 class="cd-pop5__title">${POPULAR_TOP5_CURATED_TITLE}</h2>`));
});

test('API 실패면 순위 없이 운영진이 고른 목록으로 자리를 지킨다(CLS 방지), 이상한 응답은 행으로 쓰지 않는다', async () => {
  for (const fetchImpl of [reply({ ok: false, items: [] }, false), async () => { throw new Error('offline'); }]) {
    const window = dom();
    window.fetch = fetchImpl;
    mountPopularTop5InShell(window.document);
    const section = window.document.querySelector('[data-cd-pop5-shell]');
    assert.ok(section && section.previousElementSibling.classList.contains('yh-situations'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    const kept = window.document.querySelector('[data-cd-pop5-shell]');
    assert.ok(kept, '실패해도 예약한 자리를 지운다면 아래 내용이 밀려 올라온다');
    assert.equal(kept.dataset.cdPop5State, 'ready');
    assert.equal(kept.querySelector('.cd-pop5__question'), null);
    assert.ok('cdPop5Fallback' in kept.dataset);
    assert.equal(kept.querySelectorAll('.cd-pop5__rank').length, 0);
    assert.equal(kept.querySelectorAll('.cd-pop5__tag').length, 0);
    assert.equal(kept.querySelector('.cd-pop5__title').textContent, POPULAR_TOP5_CURATED_TITLE);
    assert.match(kept.querySelector('.cd-pop5__period').textContent, /운영진이 고른 추천 상담/);
  }
  assert.equal(toPopularRows({ ok: true, items: [{ featureKey: 'unknown', rank: 1, source: 'sales' }, ...items(['sales', 'sales', 'sales', 'sales']).slice(1)] }), null);
  assert.equal(toPopularRows({ ok: true, items: items(['curated', 'sales', 'curated', 'curated', 'curated']) }), null);
});

test('한국어가 아닌 셸·앱 셸에는 넣지 않는다', () => {
  const window = dom();
  window.document.documentElement.lang = 'en';
  mountPopularTop5InShell(window.document);
  assert.equal(window.document.querySelector('[data-cd-pop5-shell]'), null);
  const app = dom();
  app.__cdAppContext = { isApp: () => true };
  mountPopularTop5InShell(app.document);
  assert.equal(app.document.querySelector('[data-cd-pop5-shell]'), null);
});

test('정적 셸이 미리 그린 자리를 재사용하고, 오늘 캐시가 있으면 요청 전에 바로 그린다', async () => {
  const window = dom();
  const situations = window.document.querySelector('.yh-situations');
  situations.insertAdjacentHTML('afterend', `<section class="cd-pop5" data-cd-pop5-shell>${popularTop5SkeletonHtml()}</section>`);
  assert.equal(window.document.querySelectorAll('.cd-pop5__skel--rank').length, 5);
  const day = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  window.localStorage.setItem('cd-pop5-cache-v1', JSON.stringify({ day, payload: { ok: true, asOf: day, windowDays: 30, items: items(['sales', 'sales', 'sales', 'curated', 'curated']) } }));
  let release;
  window.fetch = () => new Promise((resolve) => { release = resolve; });
  mountPopularTop5InShell(window.document);
  const sections = window.document.querySelectorAll('[data-cd-pop5-shell]');
  assert.equal(sections.length, 1, '자리를 새로 만들지 않는다');
  assert.equal(sections[0].dataset.cdPop5State, 'ready', '캐시로 요청 전에 그린다');
  assert.equal(sections[0].querySelectorAll('.cd-pop5__tag').length, 2);
  release({ ok: true, json: async () => ({ ok: true, asOf: day, windowDays: 30, items: items(['sales', 'sales', 'sales', 'sales', 'curated']) }) });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(sections[0].querySelectorAll('.cd-pop5__tag').length, 1, '새 응답으로 다시 그린다');
});

test('요청이 타임아웃되면 추천 목록으로 채운다', async () => {
  const window = dom();
  const section = window.document.createElement('section');
  window.document.body.append(section);
  const ok = await mountPopularTop5(section, { fetchImpl: () => new Promise(() => {}), timeoutMs: 5 });
  assert.equal(ok, true);
  assert.ok('cdPop5Fallback' in section.dataset);
  assert.equal(section.querySelectorAll('.cd-pop5__link').length, 5);
  assert.equal(section.querySelectorAll('.cd-pop5__rank').length, 0);
});

test('비한국어 셸은 미리 그린 자리도 치운다', () => {
  const window = dom();
  window.document.documentElement.lang = 'en';
  window.document.querySelector('.yh-situations').insertAdjacentHTML('afterend', '<section class="cd-pop5" data-cd-pop5-shell></section>');
  mountPopularTop5InShell(window.document);
  assert.equal(window.document.querySelector('[data-cd-pop5-shell]'), null);
});

// 2026-11-24 "두 홈 모두 복귀": /ggulggul/ 은 본문(ggulggul-home)과 '모든 운세' 시트(빈 값) 두 자리를 함께 채운다.
test('본문·시트 두 자리를 요청 한 번으로 채우고 제목 id 가 겹치지 않는다', async () => {
  const window = dom();
  const situations = window.document.querySelector('.yh-situations');
  situations.insertAdjacentHTML('beforebegin', `<section class="cd-pop5" data-cd-pop5-shell>${popularTop5SkeletonHtml()}</section>`);
  situations.insertAdjacentHTML('afterend', `<section class="cd-pop5" data-cd-pop5-shell="ggulggul-home">${popularTop5SkeletonHtml()}</section>`);
  const body = { ok: true, asOf: '2026-11-24', windowDays: 30, items: items(['sales', 'sales', 'sales', 'curated', 'curated']) };
  const response = () => ({ ok: true, json: async () => body, clone: response });
  let calls = 0;
  window.fetch = async () => { calls += 1; return response(); };
  mountPopularTop5InShell(window.document);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const shells = [...window.document.querySelectorAll('[data-cd-pop5-shell]')];
  assert.equal(shells.length, 2, '자리를 새로 만들거나 지우지 않는다');
  assert.equal(calls, 1, '자리가 둘이어도 요청은 한 번');
  assert.equal(window.document.querySelector('.cd-pop5__question'), null, '꽃정원과 시트에는 웹 홈 질문을 넣지 않는다');
  assert.deepEqual(shells.map((shell) => shell.dataset.cdPop5State), ['ready', 'ready']);
  assert.deepEqual(shells.map((shell) => shell.querySelectorAll('.cd-pop5__tag').length), [2, 2]);
  assert.deepEqual(shells.map((shell) => shell.getAttribute('aria-labelledby')), ['cdPop5Title-ggulggul', 'cdPop5Title-ggulggul-home']);
});

test('하이드레이션 뒤 그리는 글자는 모두 / 초기 CSS 글꼴 말뭉치(popularTop5Copy)에 있다', async () => {
  const copy = new Set(popularTop5Copy());
  const payloads = [['sales', 'sales', 'curated', 'curated', 'curated'], ['sales', 'sales', 'sales', 'sales', 'sales'], ['curated', 'curated', 'curated', 'curated', 'curated']]
    .map((sources) => reply({ ok: true, asOf: '2026-12-31', windowDays: 30, items: items(sources) }));
  for (const fetchImpl of [...payloads, async () => { throw new Error('offline'); }]) {
    const window = dom();
    const section = window.document.createElement('section');
    window.document.body.append(section);
    await mountPopularTop5(section, { fetchImpl });
    const text = section.textContent + [...section.querySelectorAll('[aria-label]')].map((node) => node.getAttribute('aria-label')).join('');
    const missing = [...new Set(text)].filter((ch) => !/s/.test(ch) && !copy.has(ch));
    assert.deepEqual(missing, []);
  }
});
