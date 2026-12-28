// 질문 진열대. 서버가 그려 둔 기존 상담 네 장에서 시작해, 판매가 열린 질문형 상담이 있을 때만 카드를 바꾼다.
// 판매 상태를 모르거나 상품 화면이 이 배포에 없으면 기존 상담을 그대로 둔다.
// 카드 원본은 lib/catalog/render-question-shelf.mjs. 이 파일은 정적 셸과 Next 가 함께 쓰므로 아무것도 import 하지 않는다.

const CACHE_NAME = 'cd-question-shelf-v1';
const CACHE_MS = 10 * 60 * 1000;
const TIMEOUT_MS = 3000;
const MIN_CARDS = 4;

// 두 검색창이 진열대에서 확인한 상품·금액을 함께 쓴다. 닫힌 상품은 템플릿 안에만 남는다.
function searchItems(cards) {
  const card = cards.find((node) => node.dataset.qsId === 'feng-shui');
  if (!card) return [];
  const price = card.querySelector('[data-catalog-won]');
  const keywords = ['윤달', '네오', '사주', '오행', '자미두수', '풍수지리', '집 꾸미기', '이사', '현관', '가구 배치', '침대 방향', '색상', '반려동물'];
  return [{
    id: card.dataset.qsId,
    name: card.querySelector('.cd-qshelf__name').textContent,
    desc: card.querySelector('.cd-qshelf__question').textContent,
    href: card.querySelector('a').getAttribute('href'),
    image: card.dataset.qsSearchImage,
    imageAlt: card.querySelector('img').alt,
    featureKey: price.dataset.cdPlayFeature,
    price: Number(price.dataset.catalogWon).toLocaleString('ko-KR') + '원',
    purposes: ['family', 'life'], methods: ['saju', 'ziwei'],
    cardKeywords: keywords, keys: keywords.join(' '),
  }];
}

export function mountQuestionShelf(section, view = globalThis.window) {
  const list = section?.querySelector('[data-qs-list]');
  if (!list || section.dataset.qsReady) return Promise.resolve();
  section.dataset.qsReady = '1';

  const existing = [...list.children];
  const questions = [...(section.querySelector('template[data-qs-questions]')?.content.children || [])];
  const known = (section.dataset.qsKnown || '').split(' ').filter(Boolean);
  const limit = Number(section.dataset.qsLimit) || Infinity;
  const more = section.querySelector('[data-qs-more]');
  const moreText = more?.textContent;
  const filters = section.querySelector('[data-qs-filters]');
  const chips = filters ? [...filters.querySelectorAll('[data-qs-filter]')] : [];
  // 고르는 중에 카드를 바꾸면 엉뚱한 상품이 눌린다. 손이 닿은 뒤에는 이번 방문 동안 바꾸지 않는다.
  let touched = false;

  const select = (chip) => {
    const value = chip.dataset.qsFilter;
    for (const other of chips) {
      other.setAttribute('aria-selected', String(other === chip));
      other.tabIndex = other === chip ? 0 : -1;
    }
    for (const card of list.children) card.hidden = value !== 'all' && card.dataset.qsConcern !== value;
  };

  const show = (open) => {
    const cards = questions.filter((card) => open.includes(card.dataset.qsId)).slice(0, limit);
    for (const card of cards) card.querySelector('a').setAttribute('href', `/consultations/${card.dataset.qsId}/`);
    for (const card of existing) if (cards.length < MIN_CARDS) cards.push(card);
    list.replaceChildren(...cards);
    section.cdQuestionSearchItems = searchItems(cards);
    if (chips.length) {
      const concerns = new Set(cards.map((card) => card.dataset.qsConcern));
      for (const chip of chips) chip.hidden = chip.dataset.qsFilter !== 'all' && !concerns.has(chip.dataset.qsFilter);
      filters.hidden = cards.length <= MIN_CARDS;
      select(chips[0]);
    }
    if (more) {
      const count = known.filter((id) => open.includes(id)).length;
      more.textContent = count > MIN_CARDS ? more.dataset.qsAll.replace('{count}', String(count)) : moreText;
      more.setAttribute('href', count ? '/ggulggul/#questionShelf' : '/ggulggul/');
    }
    section.dispatchEvent(new view.CustomEvent('cd:question-shelf', { bubbles: true }));
  };

  list.addEventListener('pointerdown', () => { touched = true; });
  list.addEventListener('focusin', () => { touched = true; });
  list.addEventListener('click', (event) => {
    const card = event.target.closest?.('[data-qs-id]');
    if (card) view.cdTrack?.('question_shelf_click', { service_id: card.dataset.qsId, surface: section.dataset.questionShelf });
  });
  filters?.addEventListener('click', (event) => {
    const chip = event.target.closest?.('[data-qs-filter]');
    if (chip) { touched = true; select(chip); }
  });
  filters?.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const shown = chips.filter((chip) => !chip.hidden);
    const at = shown.indexOf(event.target);
    if (!step || at < 0) return;
    event.preventDefault();
    const next = shown[(at + step + shown.length) % shown.length];
    touched = true;
    select(next);
    next.focus();
  });

  // 질문형 상담은 웹에서만 판다. 앱에서는 기존 상담을 그대로 둔다.
  if (!questions.length || view.__cdAppContext?.isApp?.()) return Promise.resolve();

  const cached = readCache(view);
  if (cached.length) show(cached);
  return readOpen(view, known).then((open) => {
    writeCache(view, open);
    if (open.join() === cached.join()) return;
    if (!touched || !open.length) show(open);
  });
}

/** 둘러보기가 보여도 되는 질문형 상담 id. 웹에서만 팔기 때문에 앱에서는 묻지 않고 빈 목록이다. */
export function readOpenConcepts(known, view = globalThis.window) {
  if (!known.length || view.__cdAppContext?.isApp?.()) return Promise.resolve([]);
  return readOpen(view, known);
}

/** 지금 살 수 있고 이 배포에 화면도 있는 상품 id. 확인하지 못하면 빈 목록이다. */
async function readOpen(view, known) {
  const controller = new view.AbortController();
  const timer = view.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const base = view.__CD_API_BASE_URL || view.CODE_DESTINY_API_BASE_URL || '';
    const response = await view.fetch(`${base}/api/concept-consult/status`, { credentials: 'omit', signal: controller.signal });
    const body = response.ok ? await response.json() : null;
    const open = known.filter((id) => Array.isArray(body?.open) && body.open.includes(id));
    if (!open.length) return [];
    // 판매 스위치와 화면 스위치는 따로 켜진다. 화면은 상품 전체가 한 번에 빌드되므로 하나만 확인한다.
    const page = await view.fetch(`/consultations/${open[0]}/`, { method: 'HEAD', credentials: 'omit', signal: controller.signal });
    return page.ok ? open : [];
  } catch {
    return [];
  } finally {
    view.clearTimeout(timer);
  }
}

function readCache(view) {
  try {
    const { at, open } = JSON.parse(view.localStorage.getItem(CACHE_NAME)) || {};
    return Date.now() - at < CACHE_MS && Array.isArray(open) ? open : [];
  } catch {
    return [];
  }
}

function writeCache(view, open) {
  try {
    if (open.length) view.localStorage.setItem(CACHE_NAME, JSON.stringify({ at: Date.now(), open }));
    else view.localStorage.removeItem(CACHE_NAME);
  } catch { /* 저장소가 막힌 브라우저에서는 매번 새로 확인한다 */ }
}
