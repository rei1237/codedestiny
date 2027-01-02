import {YEONI_BEAUTY_PRODUCT} from '../lifestyle/yeoni-beauty-contract.mjs';
import {NEO_EDUCATION_PRODUCT, NEO_EDUCATION_SETTINGS, canStartNeoEducationPurchase} from '../neo-education/product.mjs';
import {YEONI_BEAUTY_SALE_TERMS} from '../lifestyle/yeoni-beauty-sale.mjs';
import {FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey} from '../payment/free-fortune-policy.mjs';
import {basicFortuneStories} from '../brand/basic-fortune-stories.mjs';
import {basicEpisodeArtRevision} from '../brand/master-episodes.mjs';
import {NEO_EDUCATION_REPORT_CHAPTERS} from '../neo-education/report.mjs';
import {AURA_CHAPTERS} from '../lifestyle/yeoni-aura-chapters.mjs';
import {renderEditionPreview, renderFeaturedActions, panelsIcon, featuredWebtoonShort} from './home-featured-actions.mjs';
import {RECORD_SERVICES} from '../records/service-registry.js';
import {consultationStories} from '../brand/consultation-stories.mjs';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 2026-12-11 홈 재구성: 대표 상담은 gk-card--feature 한 장(<a> 하나) + 그 아래 보조 행동(목차·웹툰).
// 가격·결제 진입 속성(data-cd-price-key·data-feature-key·data-pvw-paid·data-cd-play-price)은 예전 카드와 같다.
// 첫 카드(연애 비책)는 모바일 전체 폭·데스크탑 6/12열로 크게 그려져 260px sizes 면 320w 가 골라져 흐렸다(2026-12-19).
function featuredCard(item, priceAttrs, policyFree, actionsHtml) {
  const image = item.image ? `<span class="gk-card__media"><img src="${escape(item.image)}"${item.imageSrcset ? ` srcset="${escape(item.imageSrcset)}" sizes="${item.featureKey==='love-secret-ai-consultation' ? '(max-width: 600px) 100vw, 640px' : '(max-width: 600px) 64vw, 260px'}"` : ''} width="640" height="${item.id==='heukwol'?427:360}" alt="" loading="lazy" decoding="async"></span>` : '';
  const price = `<span class="gk-card__price"${item.featureKey && !policyFree ? ` data-cd-play-price data-cd-play-feature="${escape(item.featureKey)}"` : ''}${item.priceSuffix || item.from ? ' data-cd-play-kind="from" data-price-from="true"' : ''}>${escape(policyFree ? '무료' : item.price)}</span>`;
  return `<article class="gk-home-featured__item" data-picker-featured><a class="gk-card gk-card--feature" href="${escape(item.href)}" data-picker-service-id="${escape(item.id)}" data-cd-service-id="${escape(item.id)}"${priceAttrs}${item.action ? ` data-action="${escape(item.action)}"` : ''}${item.popupCopy ? ` data-cd-popup-copy="${escape(item.popupCopy)}"` : ''}>${image}<span class="gk-card__body"><span class="gk-card__title"${item.id==='heukwol'?' data-cd-trans="home.moonlit.heukwolTitle"':''}>${escape(item.name)}</span><span class="gk-card__desc">${escape(item.desc)}</span><span class="gk-card__meta">${price}<span class="gk-card__action"${item.id==='heukwol'?' data-cd-trans="home.moonlit.heukwolCta"':''}>${escape(item.cta || '상담 살펴보기')}</span></span></span></a>${actionsHtml}</article>`;
}

// 대표 상담 카드 넷·상담 편지·기본 체계 이야기를 그린다. 고민별 상담 비교는 둘러보기(/ggulggul/services/)가 맡는다.
// Destination actions and price strings are supplied by the existing catalogue and pricing renderers.
export function renderHomeConsultationPicker({catalog, basicIds, products, concernComparisonHtml = ''}) {
  const campaignDisplayTime = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT) - 1;
  // 2026-12-15 D2 A안: 연애 비책이 큰 카드 한 장, 신년운세·인생의 책이 작은 두 장, 흑월은 그 아래 줄이다(DOM 순서 = 보이는 순서 = 초점 순서).
  const featuredKeys = ['love-secret-ai-consultation', 'new-year-ai-consultation', 'life-book-ai-consultation', 'heukwol-warning-consultation'];
  const featuredMarkup = featuredKeys.map(key => {
    const product = products.find(row => row.featureKey === key);
    if (!product) throw new Error('Missing featured consultation: ' + key);
    const item = {...product, name:product.title, desc:product.question, price:product.priceLabel};
    const story = RECORD_SERVICES.find(service=>service.href===item.href && consultationStories[service.id]);
    const policyFree = isFreeFortuneFeatureKey(key, campaignDisplayTime);
    const priceAttrs = policyFree ? ` data-cd-price-free="true" data-cd-promo-key="${escape(key)}"` : ` data-cd-price-key="${escape(key)}" data-feature-key="${escape(key)}" ${item.id==='heukwol'?'':' data-pvw-paid="true"'}`;
    return featuredCard(item, priceAttrs, policyFree, renderFeaturedActions(item, story));
  }).join('');
  // 이 순서는 판매 순위와 무관하다. 편지와 자동 넘김은 같은 링크와 가격을 사용한다.
  const first = ['fusion-fortune', 'new-year-ai', 'heukwol', 'ziwei-ai', 'neo-operation-room', 'fortune-tea-house'];
  const shortNames = {
    'fusion-fortune': '초융합', 'ziwei-ai': '자미두수', 'neo-operation-room': '팩폭 전략실',
    'fortune-tea-house': '운명 찻집', 'master-love-codex': '인연의 서',
  };
  const letterProducts = [...first.map(id => products.find(item => item.id === id)), ...products.filter(item => !first.includes(item.id))];
  const showcase = `<div class="moon-showcase" data-moon-showcase data-cd-korean-only data-cd-no-trans hidden>
    <div class="moon-showcase__head">
      <div class="moon-showcase__title"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 2a10 10 0 1 0 8 14A10 10 0 0 1 14 2Z M19 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/></svg>대표 상담</div>
      <div class="moon-showcase__controls">
        <button type="button" data-moon-step="-1" aria-label="이전 상담"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
        <label class="moon-showcase__picker"><span data-moon-count></span><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg><select aria-label="대표 상담 바로 선택">${letterProducts.map((product,i)=>`<option value="${i}">${escape(product.title)}</option>`).join('')}</select></label>
        <button type="button" data-moon-step="1" aria-label="다음 상담"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
      </div>
    </div>
    <div data-moon-slot></div>
    <div class="moon-showcase__shortcuts">
      ${letterProducts.map((item,i) => `<button type="button" data-moon-index="${i}" aria-label="${escape(item.title)}">${escape(shortNames[item.id] || item.title)}</button>`).join('')}

    </div>
  </div>`;
  const letterMarkup = `<dialog class="cd-consult-letter cd-signature-popup" id="cdSignatureConsultPopup" data-signature-letter data-cd-no-trans data-cd-korean-only lang="ko" aria-labelledby="cdSignaturePopupTitle" aria-describedby="cdSignaturePopupIntro">
    <div class="cd-consult-letter__frame">
    <header class="cd-consult-letter__head"><img src="/images/home/mv/ornament-lotus-crest-160.webp" width="80" height="29" alt="" aria-hidden="true"><div><h2 id="cdSignaturePopupTitle">지금 마음에 닿을 상담</h2><p id="cdSignaturePopupIntro">달빛 아래 편지를 넘기듯, 한 편씩 천천히 살펴보세요.</p></div><button type="button" class="cd-consult-letter__close" data-signature-letter-close aria-label="상담 편지 닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
    <div class="cd-consult-letter__stage" data-signature-letter-stage tabindex="0" aria-live="polite">
      ${letterProducts.map((item, index) => `<article class="cd-consult-letter__slide" data-signature-letter-slide data-cd-service="${escape(item.id)}"${index ? ' hidden' : ''}>
        <div class="cd-consult-letter__visual"><div class="cd-consult-letter__portrait"><img src="${escape(item.image)}"${item.imageSrcset ? ` srcset="${escape(item.imageSrcset)}" sizes="(max-width: 699px) 220px, 300px"` : ''} width="640" height="427" alt="${escape(item.imageAlt || item.title)}" loading="lazy" decoding="async"></div><span>당신을 위한 달빛 상담</span></div>
        <div class="cd-consult-letter__copy"><h3>${escape(item.title)}</h3><p class="cd-consult-letter__description">${escape(item.popupCopy || item.question)}</p>
          <dl><dt>이런 마음에 잘 맞아요</dt><dd>${escape(item.question)}</dd></dl>
          <p class="cd-consult-letter__result"><span>받는 결과</span>${escape(item.resultFormat)}</p>
          <div class="cd-consult-letter__action"><span class="cd-consult-letter__price" data-cd-play-price data-cd-play-feature="${escape(item.featureKey)}">${escape(item.priceLabel)}</span><a href="${escape(item.href)}" data-feature-key="${escape(item.featureKey)}" data-cd-price-key="${escape(item.featureKey)}" ${item.id === 'heukwol' ? '' : 'data-pvw-paid="true"'} aria-label="${escape(item.title)} — ${escape(item.cta)}">${escape(item.cta)}<span aria-hidden="true">→</span></a></div>
        </div>
      </article>`).join('')}
    </div>
    <footer class="cd-consult-letter__footer"><nav class="cd-consult-letter__controls" aria-label="대표 상담 이동">
      <button type="button" data-signature-letter-prev aria-label="이전 상담"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg><span>이전 상담</span></button>
      <div class="cd-consult-letter__position"><span class="cd-consult-letter__dots">${letterProducts.map((item, index) => `<button type="button" data-signature-letter-dot="${index}" aria-label="${escape(item.title)} 보기" aria-pressed="${index === 0}"></button>`).join('')}</span><span data-signature-letter-position>1 / ${letterProducts.length}</span></div>
      <button type="button" data-signature-letter-next aria-label="다음 상담"><span>다음 상담</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button>
    </nav><button type="button" class="cd-consult-letter__today" data-signature-letter-today>오늘은 그만 보기<span>한국 시간 자정까지</span></button></footer>
    </div>
  </dialog>`;
  function productActions(product, chapters) {
    const edition = {chaptersLabel: product.title, chapters: chapters.map(chapter => ({title:chapter.title, titleKey:product === NEO_EDUCATION_PRODUCT ? 'home.consultationShelf.'+chapter.id : null, detail:'상담서 목차'}))};
    return `<div class="yh-featured-actions"><a class="yh-webtoon-action cd-picker-story" href="${escape(product.path)}#story">${panelsIcon}${featuredWebtoonShort}<span data-cd-trans="home.webtoonCopy.read">웹툰으로 알아보기</span><span aria-hidden="true">→</span></a>${renderEditionPreview(edition)}</div>`;
  }
  const extraCard = (product, attrs, body, actions) => `<div class="gk-home-featured__item gk-home-featured__extra"${attrs}><a class="gk-card gk-card--feature" href="${escape(product.path)}">${body}</a>${actions}</div>`;
  const beautyCard = YEONI_BEAUTY_PRODUCT.publicEntryEnabled ? extraCard(YEONI_BEAUTY_PRODUCT, ' lang="ko" data-cd-no-trans data-cd-korean-only data-yeoni-beauty-entry',
    `<span class="gk-card__media"><img src="/images/yeoni-beauty/moonlit-beauty-yeoni-v1-720.webp" srcset="/images/yeoni-beauty/moonlit-beauty-yeoni-v1-360.webp 360w, /images/yeoni-beauty/moonlit-beauty-yeoni-v1-720.webp 720w" sizes="(max-width: 600px) 64vw, 260px" width="720" height="480" alt="" loading="lazy" decoding="async"></span><span class="gk-card__body"><span class="gk-card__title">${escape(YEONI_BEAUTY_PRODUCT.title)}</span><span class="gk-card__desc">당신의 아우라는 무슨 색일까요? 오행과 신살에서 나의 매력을 읽고, 어울리는 색조와 표현 습관을 살펴봐요.</span><span class="gk-card__meta"><span class="gk-card__price">${YEONI_BEAUTY_SALE_TERMS ? YEONI_BEAUTY_PRODUCT.priceKRW.toLocaleString('ko-KR')+'원' : '판매 준비 중'}</span><span class="gk-card__action">아우라 사진관 살펴보기</span></span></span>`,
    productActions(YEONI_BEAUTY_PRODUCT, AURA_CHAPTERS)) : '';
  const neoEducationPrice = NEO_EDUCATION_SETTINGS.priceKRW.toLocaleString('ko-KR');
  const neoPriceMarkup = canStartNeoEducationPurchase() ? neoEducationPrice + '원' : `<span data-cd-trans="home.neoEducation.price" data-cd-vars="${escape(JSON.stringify({amount:neoEducationPrice}))}">${neoEducationPrice}원 · 판매 준비 중</span>`;
  const neoEducationCard = NEO_EDUCATION_PRODUCT.publicEntryEnabled ? extraCard(NEO_EDUCATION_PRODUCT, ' data-neo-education-entry',
    `<span class="gk-card__media gk-card__media--contain"><img src="/images/neo-education/card-320.webp" srcset="/images/neo-education/card-320.webp 320w, /images/neo-education/card-640.webp 640w" sizes="(max-width: 600px) 64vw, 260px" width="640" height="800" alt="별빛 도서관에서 책을 펼치는 인간형 네오" data-cd-trans-attr="alt:home.neoEducation.alt" loading="lazy" decoding="async"></span><span class="gk-card__body"><span class="gk-card__title" data-cd-trans="home.neoEducation.title">${escape(NEO_EDUCATION_PRODUCT.title)}</span><span class="gk-card__desc" data-cd-trans="home.neoEducation.description">내 아이에게 어울리는 공부법과 미래의 가능성을 사주로 함께 살펴보세요</span><span class="gk-card__meta"><span class="gk-card__price">${neoPriceMarkup}</span><span class="gk-card__action" data-cd-trans="home.neoEducation.cta">우리 아이의 미래 지도 펼치기</span></span></span>`,
    productActions(NEO_EDUCATION_PRODUCT, NEO_EDUCATION_REPORT_CHAPTERS)) : '';
  // 기본 여섯 체계의 웹툰 안내(예전 덱 '운세별' 카드)는 9번 '이야기' 섹션의 표준 카드 레일로 옮긴다.
  const basicOrder = ['saju', 'ziwei', ...basicIds.filter(id => !['saju', 'ziwei'].includes(id))];
  const basicStories = basicOrder.map(id => {
    const row = catalog.find(entry => entry.id === id);
    if (!row?.href || !row.action) throw new Error("Missing basic consultation entry: " + id);
    const art = '/images/story-comics/basic-' + id + '/cover-320.webp?v=' + basicEpisodeArtRevision;
    const saju = id === 'saju';
    // 가이드 장별 링크(볼 수 있는 풀이)는 예전 덱 카드와 같은 내용·키로 카드 아래 접힌 목록에 남긴다.
    const contents = basicFortuneStories[id].chapters.map((chapter, index) =>
      `<li><a href="/${id}/guide/#chapter-${index + 1}"><small>0${index + 1}</small><span data-cd-trans="home.comicChapters.${id}.${index + 1}">${escape(chapter)}</span></a></li>`
    ).join('');
    return `<li class="gk-home-stories__item"><a class="gk-card" href="/${id}/guide/#story" data-deck-basic="${id}"><span class="gk-card__media"><img src="${escape(art)}" srcset="${escape(art)} 320w, ${escape(art.replace('-320.webp', '-640.webp'))} 640w" sizes="(max-width: 600px) 64vw, 260px" width="640" height="427" alt="" loading="lazy" decoding="async"></span><span class="gk-card__body"><span class="gk-card__title" data-cd-trans="${saju ? 'home.consultationShelf.sajuTitle' : 'home.nav.' + id}">${saju ? '기본 사주 풀이' : escape(row.name)}</span><span class="gk-card__desc" data-cd-trans="home.consultationShelf.${saju ? 'sajuIntro' : id}">${escape(basicFortuneStories[id].tagline)}</span><span class="gk-card__meta"><span class="gk-card__action" data-cd-trans="home.webtoonCopy.read">웹툰으로 알아보기</span></span></span></a><details class="gk-home-stories__chapters"><summary data-cd-trans="home.consultationShelf.readingTopics">볼 수 있는 풀이</summary><ol>${contents}</ol></details></li>`;
  }).join('');
  // 영냥이·네오 1:1 비교(concernComparisonHtml)는 접어서 읽는 홈 블록이고 스타일이 #cdHomeFunnel 에 걸려 있어 대표 상담 아래에 남긴다.
  const featured = `<section class="gk-home-band gk-home-featured" id="cdSignatureConsult" aria-labelledby="cdSignatureTitle" data-cd-funnel-section="signature_consult" data-yh-surface>
    ${showcase}
    <header class="gk-section-head"><div class="gk-section-head__text"><h2 class="gk-section-head__title" id="cdSignatureTitle" data-cd-trans="home.guideCopy.signatureFeatured">대표 상담</h2><p class="gk-section-head__desc" data-cd-trans="home.gk.featuredDesc">연이와 마스터들이 한 권의 책처럼 꼼꼼히 풀어줘요</p></div><button type="button" data-moon-contents aria-controls="moonContents" aria-expanded="true" data-cd-no-trans data-cd-korean-only hidden>웹툰·목차와 다른 상담</button><button type="button" class="gk-section-head__link gk-home-featured__letter" data-signature-open data-cd-no-trans data-cd-korean-only aria-haspopup="dialog" aria-controls="cdSignatureConsultPopup"><span>상담 편지 보기</span></button></header>
    ${letterMarkup}
    <div class="gk-rail gk-rail--feature yh-featured-grid" id="moonContents">${featuredMarkup}${neoEducationCard}${beautyCard}</div>
    <a class="gk-home-featured__pass" href="#cdhPass"><img src="/assets/yeoni/honey-passes/standard-honey-pass-v1-96.webp" width="48" height="48" alt="" loading="lazy" decoding="async"><span class="gk-home-featured__pass-title">꿀단지 이용권</span><span class="gk-home-featured__pass-cta" data-cd-trans="featureMarketing.points.fallbackCta">이용권 확인하기</span></a>
    <details class="moon-compare"><summary data-cd-trans="home.consultChoice.compare.caption">영냥이 질문 상담과 네오 작전 결정서 비교</summary>${concernComparisonHtml}</details>
  </section>`;
  return { featured, basicStories };
}
