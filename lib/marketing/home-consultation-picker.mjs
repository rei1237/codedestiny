import {YEONI_BEAUTY_PRODUCT} from '../lifestyle/yeoni-beauty-contract.mjs';
import {NEO_EDUCATION_PRODUCT, NEO_EDUCATION_SETTINGS, canStartNeoEducationPurchase} from '../neo-education/product.mjs';
import {YEONI_BEAUTY_SALE_TERMS} from '../lifestyle/yeoni-beauty-sale.mjs';
import {FREE_FORTUNE_PROMO_EXPIRES_AT, isFreeFortuneFeatureKey} from '../payment/free-fortune-policy.mjs';
import {HOME_CONCERN_GROUPS, concernServices} from './yehwa-home.mjs';
import {basicFortuneStories} from '../brand/basic-fortune-stories.mjs';
import {basicEpisodeArtRevision} from '../brand/master-episodes.mjs';
import {NEO_EDUCATION_REPORT_CHAPTERS} from '../neo-education/report.mjs';
import {AURA_CHAPTERS} from '../lifestyle/yeoni-aura-chapters.mjs';
import {renderEditionPreview, renderFeaturedActions, panelsIcon, featuredWebtoonShort} from './home-featured-actions.mjs';
import {RECORD_SERVICES} from '../records/service-registry.js';
import {consultationStories} from '../brand/consultation-stories.mjs';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const questionPurposes = {love:['love'],reunion:['love'],marriage:['love','compatibility'],money:['money'],career:['career'],future:['life'],self:['self'],people:['love','compatibility']};
const canonical = href => new URL(href, 'https://code-destiny.com').pathname.replace(/\/$/, '');

// 2026-12-11 홈 재구성: 대표 상담은 gk-card--feature 한 장(<a> 하나) + 그 아래 보조 행동(목차·웹툰).
// 가격·결제 진입 속성(data-cd-price-key·data-feature-key·data-pvw-paid·data-cd-play-price)은 예전 카드와 같다.
// 첫 카드(연애 비책)는 모바일 전체 폭·데스크탑 6/12열로 크게 그려져 260px sizes 면 320w 가 골라져 흐렸다(2026-12-19).
function featuredCard(item, priceAttrs, policyFree, actionsHtml) {
  const image = item.image ? `<span class="gk-card__media"><img src="${escape(item.image)}"${item.imageSrcset ? ` srcset="${escape(item.imageSrcset)}" sizes="${item.featureKey==='love-secret-ai-consultation' ? '(max-width: 600px) 100vw, 640px' : '(max-width: 600px) 64vw, 260px'}"` : ''} width="640" height="${item.id==='heukwol'?427:360}" alt="" loading="lazy" decoding="async"></span>` : '';
  const price = `<span class="gk-card__price"${item.featureKey && !policyFree ? ` data-cd-play-price data-cd-play-feature="${escape(item.featureKey)}"` : ''}${item.priceSuffix || item.from ? ' data-cd-play-kind="from" data-price-from="true"' : ''}>${escape(policyFree ? '무료' : item.price)}</span>`;
  return `<article class="gk-home-featured__item" data-picker-featured><a class="gk-card gk-card--feature" href="${escape(item.href)}" data-picker-service-id="${escape(item.id)}" data-cd-service-id="${escape(item.id)}"${priceAttrs}${item.action ? ` data-action="${escape(item.action)}"` : ''}${item.popupCopy ? ` data-cd-popup-copy="${escape(item.popupCopy)}"` : ''}>${image}<span class="gk-card__body"><span class="gk-card__title"${item.id==='heukwol'?' data-cd-trans="home.moonlit.heukwolTitle"':''}>${escape(item.name)}</span><span class="gk-card__desc">${escape(item.desc)}</span><span class="gk-card__meta">${price}<span class="gk-card__action"${item.id==='heukwol'?' data-cd-trans="home.moonlit.heukwolCta"':''}>${escape(item.cta || '상담 살펴보기')}</span></span></span></a>${actionsHtml}</article>`;
}

// Display-only union of the two existing entry lists. Destination actions and
// price strings are supplied by the existing catalogue and pricing renderers.
export function renderHomeConsultationPicker({catalog, basicIds, products, intros, categories, concernComparisonHtml = ''}) {
  const campaignDisplayTime = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT) - 1;
  const cards = new Map();
  function add(item) {
    const key = item.featureKey || item.id || canonical(item.href);
    const existing = cards.get(key);
    if (existing) {
      existing.purposes = [...new Set([...existing.purposes, ...item.purposes])];
      existing.topics = [...new Set([...existing.topics, ...(item.topics || [])])];
      for (const question of item.questions || []) {
        if (!existing.questions.some(q => q.id === question.id)) existing.questions.push(question);
      }
    } else cards.set(key, {...item, topics:item.topics || [], questions:item.questions || []});
  }
  function registry(item) {
    return catalog.find(row => item.featureKey && row.featureKey === item.featureKey)
      || catalog.find(row => canonical(row.href || '/?action=' + row.action) === canonical(item.href) && canonical(item.href) !== '');
  }
  for (const item of intros) {
    const row = registry(item);
    add({...item, placement:'intro', action:row?.action, cta:item.action, name:item.title, desc:item.desc, price:item.priceLabel || row?.price || '', featureKey:item.featureKey || row?.featureKey,
      purposes:row?.purposes || ['love','money','career','self','life','family'], format:row?.resultFormat || ''});
  }
  for (const product of products) {
    const row = registry(product);
    add({...product, placement:'signature', name:product.title, desc:product.question, price:product.priceLabel,
      purposes:row?.purposes || [], format:product.resultFormat || row?.resultFormat || ''});
  }
  for (const category of categories) for (const question of category.questions) {
    const row = registry({...question,featureKey:question.key});
    add({id:row?.id || question.id, featureKey:question.key, href:question.href, name:question.b,
      desc:row?.desc || question.t, image:row?.image || category.img + '-400.webp',
      price:question.priceLabel, from:question.price.startsWith('from'), purposes:questionPurposes[category.id],
      format:row?.resultFormat || '', topics:[category.id], questions:[question]});
  }
  // Keep every item previously shown by the five broad concern groups too.
  for (const group of HOME_CONCERN_GROUPS) for (const row of concernServices(catalog, group)) {
    add({...row, placement:'catalog', href:row.href || '/?action=' + row.action, purposes:row.purposes || [], format:row.resultFormat || ''});
  }
  const values = [...cards.values()];
  const groupsFor = item => HOME_CONCERN_GROUPS.filter(group=>group.purposes.some(p=>item.purposes.includes(p))).map(group=>group.id);
  let firstVisible = 0;
  // 2026-12-15 D2 A안: 연애 비책이 큰 카드 한 장, 신년운세·인생의 책이 작은 두 장, 흑월은 그 아래 줄이다(DOM 순서 = 보이는 순서 = 초점 순서).
  const featuredKeys = ['love-secret-ai-consultation', 'new-year-ai-consultation', 'life-book-ai-consultation', 'heukwol-warning-consultation'];
  const featuredCards = new Map();
  let fusionMarkup = '';
  const markup = values.map(item => {
    const story = RECORD_SERVICES.find(service=>service.href===item.href && consultationStories[service.id]);
    const featured = featuredKeys.includes(item.featureKey);
    const groups = groupsFor(item), visible = !featuredKeys.includes(item.featureKey) && item.id !== 'fusion-fortune' && groups.includes('love') && firstVisible++ < 3;
    const policyFree = Boolean(item.featureKey && isFreeFortuneFeatureKey(item.featureKey, campaignDisplayTime));
    const priceAttrs = policyFree ? ` data-cd-price-free="true" data-cd-promo-key="${escape(item.featureKey)}"` : item.featureKey ? ` data-cd-price-key="${escape(item.featureKey)}"${['signature','catalog'].includes(item.placement) ? ` data-feature-key="${escape(item.featureKey)}" ${item.id==='heukwol'?'':' data-pvw-paid="true"'}` : ''}` : item.price === '무료 시작' || item.price === '무료' ? ' data-cd-price-free="true"' : '';
    const questionMarkup = item.questions.map(question=>`<li><a href="${escape(question.href)}" data-cd-question="${question.id}"${question.key && !isFreeFortuneFeatureKey(question.key, campaignDisplayTime) ? ` data-cd-price-key="${escape(question.key)}"` : question.key ? ` data-cd-price-free="true" data-cd-promo-key="${escape(question.key)}"` : ' data-cd-price-free="true"'}${question.price.startsWith('from') ? ' data-price-from="true"' : ''}><span data-cd-trans="home.concernPick.q.${question.id}.t">${escape(question.t)}</span><span aria-hidden="true">→</span></a>${question.alt ? `<a href="${escape(question.alt.href)}" data-cd-question="${question.id}" data-cd-question-alt data-cd-price-free><span data-cd-trans="home.concernPick.q.${question.id}.alt">${escape(question.alt.name)}</span><span aria-hidden="true">→</span></a>` : ''}</li>`).join('');
    const cardMarkup = `<article class="cd-picker-card" data-picker-card data-picker-groups="${groups.join(' ')}" data-picker-topics="${item.topics.join(' ')}"${visible?'':' hidden'}>
      <a class="cd-picker-main" href="${escape(item.href)}" data-picker-service-id="${escape(item.id)}"${item.placement==='signature' ? ` data-cd-service-id="${escape(item.id)}"` : item.placement==='intro' ? ` data-cd-signature-id="${escape(item.id)}"` : ''}${item.id==='yeongnyangi-question' ? ' data-cd-portal-placement="home_hero"' : ''}${priceAttrs}${item.action ? ` data-action="${escape(item.action)}"` : ''}${item.popupCopy ? ` data-cd-popup-copy="${escape(item.popupCopy)}"` : ''}>
        ${['intro','signature'].includes(item.placement) ? '<span class="cd-yehwa-seal" aria-hidden="true"></span>' : ''}${item.image ? `<img src="${escape(item.id==='fusion-fortune'?item.image.replace('-640.webp','-320.webp'):item.image)}" width="${item.id==='fusion-fortune'?320:640}" height="${item.id==='fusion-fortune'?213:item.id==='heukwol'?427:360}"${item.id==='fusion-fortune' ? ` srcset="${escape(item.imageSrcset)}" sizes="auto, (max-width: 410px) calc(100vw - 90px), 320px"` : item.id==='heukwol'?' srcset="/images/service-introductions/heukwol-320.webp 320w, /images/service-introductions/heukwol-640.webp 640w" sizes="(max-width: 600px) 100vw, 40vw"':''} alt="" loading="lazy" decoding="async">` : ''}
        <div class="cd-picker-copy"><h3${item.id==='heukwol'?' data-cd-trans="home.moonlit.heukwolTitle"':''}>${escape(item.name)}</h3><p>${escape(item.desc)}</p>${item.format ? `<p class="cd-picker-format">${escape(item.format)}</p>` : ''}<div class="cd-picker-foot"><span class="cd-sig-card__price"${item.featureKey && !policyFree ? ` data-cd-play-price data-cd-play-feature="${escape(item.featureKey)}"` : ''}${item.priceSuffix || item.from ? ' data-cd-play-kind="from" data-price-from="true"' : ''}>${escape(policyFree ? '무료' : item.price)}</span><span class="cd-picker-action"><span${item.id==='heukwol'?' data-cd-trans="home.moonlit.heukwolCta"':''}>${escape(item.cta || (item.action && !item.href.startsWith('/') ? item.action : '상담 살펴보기'))}</span> <span aria-hidden="true">→</span></span></div></div>
      </a>${featured ? renderFeaturedActions(item, story) : story ? `<a class="cd-picker-story" href="/consultations/${story.id}/#story"><span>웹툰으로 알아보기</span><span aria-hidden="true">→</span></a>` : ''}${questionMarkup ? `<ul class="cd-picker-questions">${questionMarkup}</ul>` : ''}
    </article>`;
    if (item.id === 'fusion-fortune') {
      fusionMarkup = cardMarkup.replace(' hidden', '').replace('data-picker-card', 'data-picker-fusion-featured');
      return '';
    }
    if (featured) {
      featuredCards.set(item.featureKey, featuredCard(item, priceAttrs, policyFree, renderFeaturedActions(item, story)));
      return '';
    }
    return cardMarkup;
  }).join('');
  const letterProducts = products.filter(item => item.id !== 'heukwol');
  const letterMarkup = `<dialog class="cd-consult-letter cd-signature-popup" id="cdSignatureConsultPopup" data-signature-letter data-cd-no-trans data-cd-korean-only lang="ko" aria-labelledby="cdSignaturePopupTitle" aria-describedby="cdSignaturePopupIntro">
    <div class="cd-consult-letter__frame">
    <header class="cd-consult-letter__head"><img src="/images/home/mv/ornament-lotus-crest-160.webp" width="80" height="29" alt="" aria-hidden="true"><div><h2 id="cdSignaturePopupTitle">지금 마음에 닿을 상담</h2><p id="cdSignaturePopupIntro">달빛 아래 편지를 넘기듯, 한 편씩 천천히 살펴보세요.</p></div><button type="button" class="cd-consult-letter__close" data-signature-letter-close aria-label="상담 편지 닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
    <div class="cd-consult-letter__stage" data-signature-letter-stage tabindex="0" aria-live="polite">
      ${letterProducts.map((item, index) => `<article class="cd-consult-letter__slide" data-signature-letter-slide data-cd-service="${escape(item.id)}"${index ? ' hidden' : ''}>
        <div class="cd-consult-letter__visual"><div class="cd-consult-letter__portrait"><img src="${escape(item.image)}"${item.imageSrcset ? ` srcset="${escape(item.imageSrcset)}" sizes="(max-width: 699px) 220px, 300px"` : ''} width="640" height="427" alt="${escape(item.imageAlt || item.title)}" loading="lazy" decoding="async"></div><span>당신을 위한 달빛 상담</span></div>
        <div class="cd-consult-letter__copy"><h3>${escape(item.title)}</h3><p class="cd-consult-letter__description">${escape(item.popupCopy || item.question)}</p>
          <dl><dt>이런 마음에 잘 맞아요</dt><dd>${escape(item.question)}</dd></dl>
          <p class="cd-consult-letter__result"><span>받는 결과</span>${escape(item.resultFormat)}</p>
          <div class="cd-consult-letter__action"><span class="cd-consult-letter__price" data-cd-play-price data-cd-play-feature="${escape(item.featureKey)}">${escape(item.priceLabel)}</span><a href="${escape(item.href)}" data-feature-key="${escape(item.featureKey)}" data-cd-price-key="${escape(item.featureKey)}" data-pvw-paid="true" aria-label="${escape(item.title)} — ${escape(item.cta)}">${escape(item.cta)}<span aria-hidden="true">→</span></a></div>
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
  // 고민별 상담(질문 카테고리·비교)은 6단계(2026-12-11)에서 카탈로그 화면(#cdAllFortunesRoot, 결과 아래)으로 옮겼다. 내용·id 는 그대로다.
  // 안쪽 피커 스타일(home-consultation-picker.css)이 .yh-home.cd-choice 조상에 걸려 있어 클래스는 유지한다(옛 규칙 정리는 8단계).
  // 영냥이·네오 1:1 비교(concernComparisonHtml)는 접힘과 상관없이 늘 보이던 홈 블록이고 스타일이 #cdHomeFunnel 에 걸려 있어 대표 상담 아래에 남긴다.
  const concerns = `    <details class="yh-more-consults yh-home cd-choice cd-choice--unified gk-af-concerns"><summary><span data-cd-trans="home.shelf.moreByTopic">고민별 상담 더 살펴보기</span><span class="yh-more-chevron" aria-hidden="true">⌄</span></summary>
    <div id="homeConcerns" data-yh-target="0"><div id="cdConcernPick"><span id="yhConcernTitle" class="sr-only">고민으로 찾기</span><span id="cdhQuestionSlot"></span><span id="cdhOtherFortunesTitle"></span><div class="cd-picker-tabs" role="group" aria-labelledby="yhConcernTitle">${[...HOME_CONCERN_GROUPS,{id:'all',label:'전체 상담'}].map(group=>`<button type="button" data-yh-concern="${group.id}" aria-pressed="${group.id==='love'}" aria-controls="yhResults"${group.id==='all'?' data-cd-trans="home.typographyPicker.allConsultations"':' data-cd-trans="home.gk.cat.'+group.id+'"'}>${group.label}</button>`).join('')}</div>
    <div class="cd-picker-topics" data-picker-topics role="group" aria-label="구체적인 고민" data-cd-trans-attr="aria-label:home.typographyPicker.specific"><button type="button" data-picker-topic="all" data-cd-trans="home.typographyPicker.all" aria-pressed="true" aria-controls="yhResults">모두</button>${categories.map(category=>{const group=HOME_CONCERN_GROUPS.find(row=>row.purposes.some(p=>questionPurposes[category.id].includes(p)))?.id;return `<span id="cdConcernPanel${category.id[0].toUpperCase()+category.id.slice(1)}" data-picker-fragment="${category.id}" data-picker-fragment-group="${group}" aria-hidden="true"></span><button type="button" data-picker-topic="${category.id}" data-cd-trans="home.concernPick.${category.id}" data-picker-topic-group="${group}" aria-pressed="false" aria-controls="yhResults"${group==='love'?'':' hidden'}>${escape(category.label)}</button>`;}).join('')}</div>
    <section id="yhResults" aria-labelledby="yhResultTitle" data-yh-target="1"><div class="cd-picker-heading"><h3 id="yhResultTitle" data-cd-trans="home.typographyPicker.compare">상담 비교하기</h3><span data-yh-selection role="status">연애·관계</span></div><div class="cd-picker-grid" id="cdSigGrid">${markup}</div>${fusionMarkup}<button class="cd-picker-more" type="button" data-picker-more data-cd-trans="home.typographyPicker.more" aria-expanded="false" aria-controls="cdSigGrid">관련 상담 더 보기</button></section></div></div>
    <div class="cd-picker-links"><a href="/consultation-samples/"><span data-cd-trans="home.guideCopy.signatureSamples">상담별 구성과 예시 보기</span><span aria-hidden="true">→</span></a><button type="button" class="yh-guide-open" data-yh-start><span data-cd-trans="home.yehwa.tour">연이와 함께 둘러보기</span><span aria-hidden="true">→</span></button></div>
    </details>`;
  const featured = `<section class="gk-home-band gk-home-featured" id="cdSignatureConsult" aria-labelledby="cdSignatureTitle" data-cd-funnel-section="signature_consult" data-yh-surface>
    <header class="gk-section-head"><div class="gk-section-head__text"><h2 class="gk-section-head__title" id="cdSignatureTitle" data-cd-trans="home.guideCopy.signatureFeatured">대표 상담</h2><p class="gk-section-head__desc" data-cd-trans="home.gk.featuredDesc">연이와 마스터들이 한 권의 책처럼 꼼꼼히 풀어줘요</p></div><button type="button" class="gk-section-head__link gk-home-featured__letter" data-signature-open data-cd-no-trans data-cd-korean-only aria-haspopup="dialog" aria-controls="cdSignatureConsultPopup"><span>상담 편지 보기</span></button></header>
    ${letterMarkup}
    <div class="gk-rail gk-rail--feature yh-featured-grid">${featuredKeys.map(key => featuredCards.get(key)).join('')}${neoEducationCard}${beautyCard}</div>
    <a class="gk-home-featured__pass" href="#cdhPass"><img src="/assets/yeoni/honey-passes/standard-honey-pass-v1-96.webp" width="48" height="48" alt="" loading="lazy" decoding="async"><span class="gk-home-featured__pass-title">꿀단지 이용권</span><span class="gk-home-featured__pass-cta" data-cd-trans="featureMarketing.points.fallbackCta">이용권 확인하기</span></a>
    ${concernComparisonHtml}
  </section>`;
  return { featured, basicStories, concerns };
}
