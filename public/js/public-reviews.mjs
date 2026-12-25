import { reviewImageSrcSet, reviewLocalPath, reviewDayPillarLabel, REVIEW_SERVICE_LABELS, REVIEW_SUMMARY_MIN_COUNT } from './review-public-contract.mjs';
import { REVIEW_REWARD_STRIP, REVIEW_WRITE_URL, reviewCardRewardLabel } from './review-reward-copy.mjs';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const text = value => typeof value === 'string' ? value.trim() : '';
export function normalizePublicReviews(summary, list) {
  if (!summary?.ok || !list?.ok || !Number.isSafeInteger(summary.total) || summary.total < 0 || !Array.isArray(list.items)) throw new Error('REVIEWS_UNAVAILABLE');
  if (summary.total > 0 && (!Number.isFinite(summary.average) || summary.average < 1 || summary.average > 5)) throw new Error('REVIEWS_UNAVAILABLE');
  return { total: summary.total, average: summary.total ? summary.average : null, items: list.items.filter(item => item?.id).slice(0, 3).map(item => ({
    id: text(item.id), productHref: reviewLocalPath(item.productHref), productImage: reviewLocalPath(item.productImage), authorName: text(item.authorName) || '익명의 운세손님', dayPillar: reviewDayPillarLabel(item.dayPillar), productName: text(item.productName),
    rating: Math.min(5, Math.max(1, Math.round(Number(item.rating) || 1))), title: text(item.title), body: text(item.body), quickTags: Array.isArray(item.quickTags) ? item.quickTags.map(text).filter(Boolean) : [],
    displayedAt: text(item.displayedAt), verified: item.isVerifiedPurchase === true, rewarded: item.rewarded === true,
  })) };
}
export async function loadPublicReviews({ service, apiBase = '', signal }) {
  const params = new URLSearchParams({ service });
  const responses = await Promise.all([
    fetch(apiBase + '/api/reviews/summary?' + params, { cache: 'no-store', signal }),
    fetch(apiBase + '/api/reviews?' + params + '&sort=latest&page=1&limit=3', { cache: 'no-store', signal }),
  ]);
  if (responses.some(response => !response.ok)) throw new Error('REVIEWS_UNAVAILABLE');
  const [summary, list] = await Promise.all(responses.map(response => response.json()));
  return normalizePublicReviews(summary, list);
}
export function renderReviewShell(service, content = '<p class="cd-public-reviews__state" role="status">후기를 한 장씩 펼치고 있어요.</p>') {
  const cat = service === 'yeongnyangi';
  return '<div class="cd-public-reviews__head"><div><h2 id="public-reviews-' + service + '">' + (cat ? '달빛 점술방에 남긴 이야기' : '상담 끝에 남겨주신 마음') + '</h2><p>먼저 이용한 분들의 경험을 읽고, 나에게 맞는 상담을 찾아보세요.</p></div><img src="' + (cat ? '/assets/yeongnyangi/original/avatar.webp' : '/images/home/yeoni-pass-mascot-240.webp') + '" width="96" height="96" loading="lazy" alt=""></div><div data-review-content aria-live="polite">' + content + '</div><p class="cd-public-reviews__reward"><span>' + REVIEW_REWARD_STRIP.text + '</span><a href="' + REVIEW_WRITE_URL + '">' + REVIEW_REWARD_STRIP.action + ' <span aria-hidden="true">→</span></a></p><div class="cd-public-reviews__foot"><p>이메일은 일부만 표시하며, 일주는 작성자가 공개에 동의한 경우에만 보여드려요.<br>개인 경험에 따른 후기이며 결과를 보장하지 않습니다.</p><a href="/reviews/?service=' + service + '">' + REVIEW_SERVICE_LABELS[service] + ' 후기 전체 보기 <span aria-hidden="true">↗</span></a></div>';
}
function stars(rating) {
  return '<span class="cd-public-reviews__stars" role="img" aria-label="5점 만점에 ' + rating + '점">' + Array.from({length:5}, (_, index) => '<svg width="14" height="14" viewBox="0 0 24 24" fill="' + (index < rating ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m12 3 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.6l6.2-.9Z"/></svg>').join('') + '</span>';
}
export function renderPublicReviewState(state) {
  if (state.status === 'error') return '<div class="cd-public-reviews__state"><strong>이야기를 잠시 불러오지 못했어요.</strong><p>잠시 후 다시 펼쳐 주세요.</p><button type="button" data-review-retry>후기 다시 불러오기</button></div>';
  if (!state.total || !state.items.length) return '<div class="cd-public-reviews__state"><strong>첫 이야기를 기다리고 있어요.</strong><p>공개에 동의한 후기가 승인되면 이곳에 차곡차곡 담아둘게요.</p><a href="/reviews/?write=1">내 상담 후기 남기기</a></div>';
  // 결정 2: 공개 후기가 기준(REVIEW_SUMMARY_MIN_COUNT) 미만이면 개수·평균 줄을 그리지 않고 후기 본문만 보인다.
  const summary = state.total < REVIEW_SUMMARY_MIN_COUNT ? '' : '<p class="cd-public-reviews__summary"><strong>' + state.total.toLocaleString('ko-KR') + '개의 공개 후기</strong><span>평균 ' + state.average.toFixed(1) + ' / 5</span><span>최근 작성순</span></p>';
  return summary + '<ol class="cd-public-reviews__list">' + state.items.map(item => {
    const body = item.body || item.quickTags.join(' · ') || '별점으로 마음을 남겨주셨어요.';
    const excerpt = Array.from(body).slice(0, 160).join('');
    const date = /^\d{4}-\d{2}-\d{2}/.test(item.displayedAt) ? item.displayedAt.slice(0, 10).replaceAll('-', '.') : '';
    const srcset = reviewImageSrcSet(item.productImage);
    const image = (item.productImage ? '<img src="' + escape(item.productImage) + '"' + (srcset ? ' srcset="' + escape(srcset) + '" sizes="(max-width: 760px) 92vw, 320px"' : '') + ' width="320" height="213" alt="" loading="lazy" decoding="async">' : '');
    const name = escape(item.productName || '상담 후기');
    // 웹 홈에서는 사진과 상담 이름을 한 링크로 묶는다. 목적지는 공개 후기 정본에서 검증한 내부 경로만 쓴다.
    const linked = state.linkFeature && item.productHref;
    const feature = linked
      ? '<h3><a class="cd-review-destination" href="' + escape(item.productHref) + '">' + image + '<span>' + name + ' <small>· 상담 살펴보기 <span aria-hidden="true">→</span></small></span></a></h3>'
      : image + '<h3>' + name + '</h3>';
    return '<li class="cd-public-reviews__letter" data-review-id="' + escape(item.id) + '"><header class="cd-review-feature">' + feature + '</header><div class="cd-public-reviews__rating">' + stars(item.rating) + '<time>' + date + '</time></div>' + (item.title ? '<p class="cd-public-reviews__title">' + escape(item.title) + '</p>' : '') + '<p class="cd-public-reviews__body">' + escape(excerpt) + (body.length > excerpt.length ? '…' : '') + '</p>' + (body.length > excerpt.length ? '<details><summary>후기 전문 읽기</summary><p class="cd-public-reviews__body">' + escape(body) + '</p></details>' : '') + '<div class="cd-public-reviews__byline"><strong>' + escape(item.authorName) + '</strong>' + (item.dayPillar ? '<span class="cd-public-reviews__pillar">' + escape(item.dayPillar) + '</span>' : '') + '</div><div class="cd-public-reviews__badges">' + (item.verified ? '<span>구매 인증</span>' : '') + (item.rewarded ? '<span>' + escape(reviewCardRewardLabel('ko')) + '</span>' : '') + '</div>' + (!linked && item.productHref ? '<a class="cd-review-destination" href="' + escape(item.productHref) + '" aria-label="' + escape(item.productName) + ' 상담 살펴보기">이 상담 살펴보기 <span aria-hidden="true">→</span></a>' : '') + '</li>';
  }).join('') + '</ol>';
}
// 탭 복귀 때 승인 상태를 다시 읽되, 화면에서 먼 후기는 가까워질 때까지 미룬다.
export function mountPublicReviews(host, { service, apiBase = '', linkFeature = false }) {
  const content = host.querySelector('[data-review-content]');
  if (!content) return () => {};
  let active, disposed = false, renderedMarkup = '';
  let near = typeof window.IntersectionObserver !== 'function', pending = true;
  function update(markup) {
    if (markup === renderedMarkup) return;
    const openIds = new Set([...content.querySelectorAll('[data-review-id] details[open]')].map(node => node.closest('[data-review-id]').dataset.reviewId));
    const focused = document.activeElement;
    const focusSelector = focused?.matches('summary') ? 'summary' : '.cd-review-destination';
    const focusedId = content.contains(focused) && focused?.matches(focusSelector) ? focused.closest('[data-review-id]')?.dataset.reviewId : null;
    content.innerHTML = markup; renderedMarkup = markup;
    for (const card of content.querySelectorAll('[data-review-id]')) {
      const details = card.querySelector('details');
      if (details && openIds.has(card.dataset.reviewId)) details.open = true;
      if (card.dataset.reviewId === focusedId) card.querySelector(focusSelector)?.focus({ preventScroll: true });
    }
  }
  async function refresh() {
    // 한 번의 복귀로 visibilitychange와 focus가 연달아 와도 진행 중인 요청을 재사용한다.
    if (disposed || active) return;
    pending = !near || document.visibilityState === 'hidden';
    if (pending) return;
    const controller = new AbortController(); active = controller;
    content.setAttribute('aria-busy', 'true');
    try {
      const data = await loadPublicReviews({ service, apiBase, signal: controller.signal });
      if (!disposed && !controller.signal.aborted) update(renderPublicReviewState({ status: 'ready', ...data, linkFeature }));
    } catch {
      if (!disposed && !controller.signal.aborted) update(renderPublicReviewState({ status: 'error' }));
    } finally {
      if (active === controller && !disposed) {
        active = undefined;
        content.removeAttribute('aria-busy');
      }
    }
  }
  const observer = near ? null : new window.IntersectionObserver(entries => {
    near = entries[entries.length - 1].isIntersecting;
    if (near && pending) void refresh();
  }, { rootMargin: '480px 0px' });
  const onReturn = () => {
    if (document.visibilityState === 'visible') void refresh();
    else if (active) {
      // 복귀 후에는 숨기기 전 요청이 새 승인 상태를 덮어쓰지 않도록 한다.
      active.abort();
      active = undefined;
      content.removeAttribute('aria-busy');
    }
  };
  const onClick = event => { if (event.target.closest('[data-review-retry]')) void refresh(); };
  const onImageError = event => { if (event.target.matches?.('.cd-review-feature img')) event.target.hidden = true; };
  host.addEventListener('error', onImageError, true);
  host.addEventListener('click', onClick); window.addEventListener('focus', onReturn); document.addEventListener('visibilitychange', onReturn);
  if (observer) observer.observe(host);
  else void refresh();
  return () => {
    disposed = true;
    observer?.disconnect();
    active?.abort();
    host.removeEventListener('error', onImageError, true);
    host.removeEventListener('click', onClick);
    window.removeEventListener('focus', onReturn);
    document.removeEventListener('visibilitychange', onReturn);
  };
}
