// 메인 "지금 많이 찾는 상담 TOP5" 화면 조각(2026-11-21 사용자 요청: 도화서원처럼 실제 인기 순위).
//
// - 데이터: GET /api/popular-services (최근 30일 실제 구매 순위, 건수 없음). 표본이 적은 자리는 "추천".
// - 2026-12-05 결정 3(2026-11-22 "1~5위 숫자는 늘 붙인다"를 대체): 실제 판매 순위로 채운 자리가 3개
//   (POPULAR_TOP5_MIN_SALES_ROWS) 미만이면 제목을 "운영진이 고른 상담"으로 바꾸고 순위 숫자·"추천" 꼬리표를 뺀다.
//   3개 이상이면 원래 표시(제목 TOP5, 1~5위 숫자, 추천으로 채운 줄에만 "추천" 꼬리표)로 돌아간다. 집계·API 는 그대로다.
//   응답이 없거나 이상하면 운영진이 고른 목록으로 자리를 지키고 머리글에 그 사실을 적는다.
// - 웹 홈의 data-cd-pop5-showcase 자리는 추천 제목과 생활 질문을 쓴다. 판매 순위와 출처 기준은 두 홈이 같다.
// - 즉시 표시(2026-11-22): 스타일은 styles/popular-top5.css(정적), 자리와 스켈레톤은 정적 셸 생성기·React SSR 이 미리 그린다.
//   직전 응답은 localStorage 에 KST 날짜 키로 두고 마운트 즉시 그린 뒤, 요청(3초 타임아웃)으로 새로 고친다.
// - 분석은 popular_top5_click 하나만 쏜다 — data-cd-service-id·data-cd-funnel-section 을 달지 않아
//   홈 select_item·home_section_click 수치에 섞이지 않는다.
// - 한국어 전용 구역(data-cd-korean-only, 문서 lang 이 ko 가 아니면 CSS 로 숨김). 쓰는 곳: app/components/PopularTop5.tsx(`/`), js/core/yehwa-home.mjs(`/ggulggul/`).
// 롤백: POPULAR_TOP5_ENABLED=false — 섹션도, 요청도 생기지 않는다.
// 두 홈 본문 복귀(2026-11-24 사용자 결정 "두 홈 모두 복귀"): POPULAR_TOP5_HOME_BODY_ENABLED=false 면 `/` 와
// `/ggulggul/` 본문에서만 빠지고 '모든 운세' 시트 안 랭킹은 남는다(복귀 전 화면). 끈 뒤 sync:public.

import { findPopularService, POPULAR_SERVICES, POPULAR_TOP_N, POPULAR_WINDOW_DAYS, rankPopularServices } from './popular-services.mjs';

export const POPULAR_TOP5_ENABLED = true;
export const POPULAR_TOP5_HOME_BODY_ENABLED = true;
export const POPULAR_TOP5_ENDPOINT = '/api/popular-services';

const CACHE_KEY = 'cd-pop5-cache-v1';
export const POPULAR_TOP5_FETCH_TIMEOUT_MS = 3000;
const TITLE = '지금 많이 찾는 상담 TOP5';
/** 데이터가 없거나 판매 순위가 모자랄 때 쓰는 제목. 자리의 aria-label도 같은 값을 쓴다. */
export const POPULAR_TOP5_CURATED_TITLE = '운영진이 고른 상담';
export const POPULAR_TOP5_SHOWCASE_TITLE = `추천 상담 ${POPULAR_TOP_N}선`;

// 순서가 바뀌어도 질문은 상품을 따라간다. id는 popular-services.mjs의 화면용 id다.
const SHOWCASE_QUESTIONS = Object.freeze({
  'love-secret-ai': '먼저 연락해도 될까요?',
  'new-year-ai': '올해 일과 돈은 어떻게 풀릴까요?',
  'life-book-ai': '내게 맞는 일은 무엇일까요?',
  'master-love-codex': '나는 어떤 사람에게 끌릴까요?',
  'fortune-tea-house': '멀어진 사이, 다시 다가갈까요?',
  'neo-operation-room': '지금 제일 먼저 할 일은 뭘까요?',
  'fusion-fortune': '일과 연애, 어디에 힘을 쏟을까요?',
  'heukwol': '어느 달에 여유를 두면 좋을까요?',
  'karma-destiny-ai': '왜 비슷한 갈등이 반복될까요?',
  'fortune-chat': '얽힌 고민을 어디서부터 풀까요?',
  'naming-ai': '아이에게 어떤 이름이 어울릴까요?',
  'saju-sibyl': '올해 직장에서 뭘 준비할까요?',
  'nakshatra-ai': '우리는 왜 마음 쓰는 게 다를까요?',
  'tarot-mindscan': '그 사람은 왜 말과 행동이 다를까요?',
  'neo-consultation': '회사를 옮길까요, 더 다닐까요?',
});

function curatedTitle(showcase) {
  return showcase ? POPULAR_TOP5_SHOWCASE_TITLE : POPULAR_TOP5_CURATED_TITLE;
}
/** 실제 판매 순위 자리가 이 수 이상일 때만 TOP5 제목과 순위 숫자를 보인다(결정 3). */
export const POPULAR_TOP5_MIN_SALES_ROWS = 3;

/** 첫 페인트용 스켈레톤(정적 셸 생성기·React SSR·모듈이 같은 마크업을 쓴다). 스타일은 styles/popular-top5.css. */
export function popularTop5SkeletonHtml({ showcase = false } = {}) {
  const row = '<li class="cd-pop5__item"><span class="cd-pop5__link cd-pop5__link--skel"><span class="cd-pop5__skel cd-pop5__skel--rank"></span><span class="cd-pop5__skel cd-pop5__skel--thumb"></span><span class="cd-pop5__skel cd-pop5__skel--name"></span></span></li>';
  return `<div class="cd-pop5__head"><h2 class="cd-pop5__title">${curatedTitle(showcase)}</h2><p class="cd-pop5__period">불러오는 중이에요</p></div><ol class="cd-pop5__list" aria-hidden="true">${row.repeat(POPULAR_TOP_N)}</ol>`;
}

/**
 * 이 모듈이 그릴 수 있는 모든 글자. `/` 의 초기 CSS 축소(scripts/optimize-next-home-styles.mjs)는 서버 HTML 글자만
 * 보고 글꼴 조각을 남기므로, 하이드레이션 뒤 채우는 순위 줄 글자가 대체 글꼴로 섞이지 않게 이 목록을 함께 넘긴다.
 */
export function popularTop5Copy() {
  return [
    TITLE, POPULAR_TOP5_SHOWCASE_TITLE, ...Object.values(SHOWCASE_QUESTIONS),
    POPULAR_TOP5_CURATED_TITLE, '불러오는 중이에요', '순위를 불러오지 못했어요.', '운영진이 고른 추천 상담을 보여 드려요.',
    `최근 ${POPULAR_WINDOW_DAYS}일 구매 순위 · `, '운영진이 고른 추천 상담이에요.',
    '‘추천’은 운영진이 고른 상담이에요.', '월 일 기준', '추천', '위', '›', '0123456789', ',원부터',
    ...POPULAR_SERVICES.map((service) => service.name),
  ].join('');
}

function apiUrl(view) {
  const base = String(view?.__CD_API_BASE_URL || view?.CODE_DESTINY_API_BASE_URL || '').replace(/\/+$/, '');
  return `${base}${POPULAR_TOP5_ENDPOINT}`;
}

function formatAsOf(asOf) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(asOf || ''));
  return match ? `${Number(match[2])}월 ${Number(match[3])}일 기준` : '';
}

/** 응답을 화면용 행으로 바꾼다. 하나라도 이상하면 null(추천 목록으로 대체). */
export function toPopularRows(payload) {
  if (!payload || payload.ok !== true || !Array.isArray(payload.items) || payload.items.length !== POPULAR_TOP_N) return null;
  const rows = [];
  for (const [index, item] of payload.items.entries()) {
    const service = findPopularService(item?.featureKey);
    const source = item?.source === 'sales' ? 'sales' : item?.source === 'curated' ? 'curated' : '';
    if (!service || !source || Number(item.rank) !== index + 1) return null;
    rows.push({ rank: index + 1, source, service });
  }
  // 판매 순위는 늘 앞쪽에 몰려 있어야 한다(추천 뒤에 판매 순위가 오면 응답이 이상한 것).
  const firstCurated = rows.findIndex((row) => row.source === 'curated');
  if (firstCurated >= 0 && rows.slice(firstCurated).some((row) => row.source === 'sales')) return null;
  return rows;
}

function el(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function renderPopularTop5(section, payload, { surface = 'home', fallback = false } = {}) {
  const doc = section.ownerDocument;
  const rows = toPopularRows(payload);
  if (!rows) return false;
  const salesRows = rows.filter((row) => row.source === 'sales').length;
  const hasCurated = rows.some((row) => row.source === 'curated');
  // 결정 3: 판매 순위 자리가 모자라면(대체 목록 포함) 순위가 아니라 운영진이 고른 목록으로 보인다.
  const ranked = !fallback && salesRows >= POPULAR_TOP5_MIN_SALES_ROWS;

  const showcase = section.hasAttribute('data-cd-pop5-showcase');
  const head = el(doc, 'div', 'cd-pop5__head');
  const title = el(doc, 'h2', 'cd-pop5__title', ranked ? TITLE : curatedTitle(showcase));
  title.id = `cdPop5Title-${surface}`;
  section.setAttribute('aria-labelledby', title.id);
  section.removeAttribute('aria-label');
  const asOf = formatAsOf(payload.asOf);
  const period = el(doc, 'p', 'cd-pop5__period');
  let summary = '순위를 불러오지 못했어요.';
  let detail = '운영진이 고른 추천 상담을 보여 드려요.';
  if (!fallback) {
    // 순위를 못 세우는 이유(구매 표본)는 손님에게 말하지 않는다(2026-12-27). 고른 주체만 밝힌다.
    summary = ranked ? `최근 ${POPULAR_WINDOW_DAYS}일 구매 순위` : '운영진이 고른 추천 상담이에요.';
    detail = '';
    if (ranked) {
      if (asOf) summary += ` · ${asOf}`;
      detail = hasCurated ? '‘추천’은 운영진이 고른 상담이에요.' : '';
    }
  }
  period.append(doc.createTextNode(summary));
  if (detail) period.append(el(doc, 'span', 'cd-pop5__detail', detail));
  head.append(title, period);

  const list = el(doc, ranked ? 'ol' : 'ul', 'cd-pop5__list');
  for (const row of rows) {
    const item = el(doc, 'li', 'cd-pop5__item');
    const link = el(doc, 'a', 'cd-pop5__link');
    link.href = row.service.href;
    link.dataset.cdPop5Rank = String(row.rank);
    link.dataset.cdPop5Source = row.source;
    link.dataset.cdPop5Service = row.service.id;
    const thumb = el(doc, 'span', 'cd-pop5__thumb');
    const img = el(doc, 'img', 'cd-pop5__img');
    img.src = row.service.image;
    img.width = 44;
    img.height = 44;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    thumb.append(img);
    const body = el(doc, 'span', 'cd-pop5__body');
    body.append(el(doc, 'span', 'cd-pop5__name', row.service.name));
    const question = showcase && SHOWCASE_QUESTIONS[row.service.id];
    if (question) body.append(el(doc, 'span', 'cd-pop5__question', question));
    body.append(el(doc, 'span', 'cd-pop5__price', `${row.service.price.toLocaleString('ko-KR')}원${row.service.priceFrom ? '부터' : ''}`));
    if (ranked && row.source === 'curated') body.append(el(doc, 'span', 'cd-pop5__tag', '추천'));
    const arrow = el(doc, 'span', 'cd-pop5__arrow', '›');
    arrow.setAttribute('aria-hidden', 'true');
    if (ranked) {
      const badge = el(doc, 'span', `cd-pop5__rank cd-pop5__rank--${row.rank}`, String(row.rank));
      badge.setAttribute('aria-label', `${row.rank}위`);
      link.append(badge);
    }
    link.append(thumb, body, arrow);
    item.append(link);
    list.append(item);
  }

  section.replaceChildren(head, list);
  section.dataset.cdPop5State = 'ready';
  section.dataset.cdPop5Mode = ranked ? 'ranked' : 'curated';
  if (fallback) section.dataset.cdPop5Fallback = ''; else delete section.dataset.cdPop5Fallback;
  return true;
}

/** API 가 없거나 이상할 때 쓰는 추천 목록(전부 curated — "운영진이 고른 상담", 순위 숫자·꼬리표 없음). */
export function popularFallbackPayload() {
  return { ok: true, asOf: '', windowDays: POPULAR_WINDOW_DAYS, items: rankPopularServices([]) };
}

function kstDate(now = Date.now()) {
  return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function readCache(view) {
  try {
    const cached = JSON.parse(view.localStorage.getItem(CACHE_KEY) || 'null');
    return cached && cached.day === kstDate() && toPopularRows(cached.payload) ? cached.payload : null;
  } catch {
    return null;
  }
}

function writeCache(view, payload) {
  try { view.localStorage.setItem(CACHE_KEY, JSON.stringify({ day: kstDate(), payload })); } catch {}
}

async function fetchPayload(view, fetchImpl, timeoutMs) {
  const controller = typeof view.AbortController === 'function' ? new view.AbortController() : null;
  let timer = null;
  try {
    const doFetch = fetchImpl || view.fetch?.bind(view);
    const request = doFetch(apiUrl(view), { credentials: 'omit', headers: { Accept: 'application/json' }, signal: controller?.signal });
    const timeout = new Promise((resolve) => { timer = setTimeout(() => { controller?.abort(); resolve(null); }, timeoutMs); });
    const response = await Promise.race([request, timeout]);
    return response?.ok ? await response.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * section 에 TOP5 를 채운다. 오늘 받은 응답이 있으면 바로 그리고, 요청이 실패·지연(3초)되면 추천 목록으로 자리를 지킨다.
 * 그것도 못 그리면 section 을 지우고 false.
 * @param {HTMLElement} section 자리(스켈레톤이 미리 그려져 있을 수 있다)
 * @param {{surface?: string, fetchImpl?: Function, removeOnFail?: boolean, timeoutMs?: number}} [options]
 */
export async function mountPopularTop5(section, { surface = 'home', fetchImpl, removeOnFail = true, timeoutMs = POPULAR_TOP5_FETCH_TIMEOUT_MS } = {}) {
  const doc = section?.ownerDocument;
  const view = doc?.defaultView;
  if (!POPULAR_TOP5_ENABLED || !doc || !view || section.dataset.cdPop5State) return false;
  section.dataset.cdPop5State = 'loading';
  section.classList.add('cd-pop5');
  section.setAttribute('data-cd-no-trans', '');
  section.setAttribute('data-cd-korean-only', '');
  if (!section.querySelector('.cd-pop5__list')) {
    section.innerHTML = popularTop5SkeletonHtml({ showcase: section.hasAttribute('data-cd-pop5-showcase') });
  }

  const cached = readCache(view);
  if (cached) renderPopularTop5(section, cached, { surface });

  const fresh = await fetchPayload(view, fetchImpl, timeoutMs);
  if (fresh && toPopularRows(fresh)) writeCache(view, fresh);

  const rendered = section.isConnected
    && (renderPopularTop5(section, fresh, { surface })
      || (cached && section.dataset.cdPop5State === 'ready')
      || renderPopularTop5(section, popularFallbackPayload(), { surface, fallback: true }));
  if (!rendered) {
    // React 가 가진 노드는 React 가 치운다(removeOnFail:false). 정적 셸에서는 여기서 지운다.
    if (removeOnFail) section.remove(); else section.replaceChildren();
    section.dataset.cdPop5State = 'failed';
    return false;
  }

  section.addEventListener('click', (event) => {
    const link = event.target?.closest?.('a[data-cd-pop5-rank]');
    if (!link) return;
    try {
      if (typeof view.cdTrack === 'function') view.cdTrack('popular_top5_click', {
        rank: Number(link.dataset.cdPop5Rank),
        source: link.dataset.cdPop5Source,
        service_id: link.dataset.cdPop5Service,
        surface,
      });
    } catch {}
  });
  return true;
}

/**
 * `/ggulggul/` 정적 셸: 생성기가 미리 그린 자리(본문 `data-cd-pop5-shell="ggulggul-home"`, '모든 운세' 시트 안 빈 값)를
 * 모두 채운다. 자리가 없으면 상황별 고르기 뒤(없으면 "모든 운세 보기" 앞)에 만든다.
 */
export function mountPopularTop5InShell(doc) {
  if (!POPULAR_TOP5_ENABLED || !doc?.defaultView) return;
  const view = doc.defaultView;
  const shells = [...doc.querySelectorAll('[data-cd-pop5-shell]')];
  if (shells.length) {
    // 생성기가 미리 그린 자리(스켈레톤). 한국어가 아니거나 앱 셸이면 자리째 치운다.
    const korean = String(doc.documentElement.lang || 'ko').toLowerCase().startsWith('ko');
    if (!korean || view.__cdAppContext?.isApp?.()) { for (const shell of shells) shell.remove(); return; }
    // 자리가 둘이면 같은 응답을 나눠 써서 요청은 한 번만 보낸다.
    let shared = null;
    const fetchImpl = shells.length > 1
      ? (...args) => (shared ||= Promise.resolve().then(() => view.fetch(...args))).then((response) => (typeof response?.clone === 'function' ? response.clone() : response))
      : undefined;
    for (const shell of shells) mountPopularTop5(shell, { surface: shell.dataset.cdPop5Shell || 'ggulggul', fetchImpl });
    return;
  }
  if (!String(doc.documentElement.lang || 'ko').toLowerCase().startsWith('ko')) return;
  // 앱 셸은 `/` 의 !IS_APP_BUILD 와 맞춰 넣지 않는다.
  if (doc.defaultView.__cdAppContext?.isApp?.()) return;
  const home = doc.querySelector('#cdHomeFunnel [data-yh-home]');
  if (!home) return;
  const anchor = home.querySelector(':scope > .yh-situations');
  const before = home.querySelector(':scope > .yh-all');
  if (!anchor && !before) return;
  const section = doc.createElement('section');
  section.dataset.cdPop5Shell = '';
  if (anchor) anchor.after(section); else before.before(section);
  mountPopularTop5(section, { surface: 'ggulggul' });
}
