// Campaign presentation only; permissions remain owned by free-fortune-policy.
import {FREE_PROMO,FREE_PROMO_COPY_KO as KO,FREE_PROMO_GROUPS,FREE_PROMO_FEATURED,FREE_PROMO_YEONI,freePromoDaysLeft,freePromoDayLabel,freePromoItemHref,freePromoEndDateIso} from './free-promo.mjs';
import {FREE_LIST_PAGE_ENABLED} from '../guided-flow/flags.mjs';
import { FREE_FORTUNE_FEATURE_KEYS } from '../payment/free-fortune-policy.mjs';
import { fortuneReturnOffer } from './fortune-return-offer.mjs';

// The same static HTML must work on both sides of midnight, including offline shell re-entry.
export function expiredFortuneOffers() {
 const offers = {};
 for (const key of FREE_FORTUNE_FEATURE_KEYS) {
  const offer = fortuneReturnOffer(key);
  if (offer) offers[key] = offer;
 }
 return offers;
}
// R1(2026-11-21): 켜져 있을 때만 무료 목록 단독 페이지 /free/ 로 가는 한국어 링크 한 줄을 목록 아래에 둔다. 끄면 배너 마크업이 이전과 같다.
const fullListLink=FREE_LIST_PAGE_ENABLED?'<a class="cdh-promo__all" href="/free/" data-cd-free-list-page data-cd-no-trans data-cd-korean-only>무료 운세 한 페이지로 모아 보기</a>':'';
const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const trans=key=>`data-cd-trans="freePromo.${key}"`;
export function renderFreePromoShellBanner(){
 const date=freePromoEndDateIso(FREE_PROMO.endsAt);
 return `<script id="cd-promo-expired-offers" type="application/json">${JSON.stringify(expiredFortuneOffers())}</script><section class="cdh-promo" id="cdhFreePromo" hidden data-cd-free-promo="${FREE_PROMO.id}" data-ends="${FREE_PROMO.endsAt}" aria-labelledby="cdhFreePromoTitle">
 <div class="cdh-promo__head"><a class="cdh-promo__art" href="${FREE_PROMO_YEONI.href}" data-cd-free-promo-yeoni data-action="cdOneStepFreeSajuEntry" aria-label="무료 기본 사주 바로 보기" data-cd-trans-attr="aria-label:freePromo.cta"><img src="${FREE_PROMO_YEONI.image}" srcset="${FREE_PROMO_YEONI.srcset}" sizes="${FREE_PROMO_YEONI.sizes}" loading="lazy" width="960" height="640" alt="달빛 정원에서 운세책을 펼치는 꽃돼지 연이" decoding="async"></a>
 <div class="cdh-promo__lead"><p class="cdh-promo__meta"><span class="cdh-promo__badge" ${trans('badge')}>${KO.badge}</span><span class="cdh-promo__dday" data-cd-free-promo-dday></span></p><h2 class="cdh-promo__title" id="cdhFreePromoTitle" ${trans('title')}>${KO.title}</h2><p class="cdh-promo__description" ${trans('bubble')}>${KO.bubble}</p>
 <div class="cdh-promo__actions"><a class="cdh-promo__cta" href="${FREE_PROMO.ctaHref}" ${trans('cta')}>${KO.cta}</a><a class="cdh-promo__all" href="#cdhFreePromoAll" data-promo-expand ${trans('all')}>${KO.all}</a></div><p class="cdh-promo__until" ${trans('until')} data-cd-vars="${esc(JSON.stringify({date}))}">${esc(KO.until.replace('{date}',date))}</p></div></div>
 <section class="cdh-promo__featured" id="cdQuickServices" aria-label="대표 무료 운세" data-cd-funnel-section="quick_services">${FREE_PROMO_FEATURED.map(item=>`<a class="cdh-promo__card" href="${esc(freePromoItemHref(item))}" data-cd-service-id="${item.serviceId}" data-cd-free-promo-item="${item.id}"${item.action?` data-action="${item.action}"`:""}><span class="cdh-promo__symbol"><img src="${item.image}" width="160" height="160" alt="" loading="lazy" decoding="async"></span><span class="cdh-promo__copy"><strong ${trans('item.'+item.id)}>${item.ko}</strong><span class="cdh-promo__desc" ${trans('desc.'+item.id)}>${item.description}</span><span class="cdh-promo__cardFoot"><span class="cdh-promo__free" ${trans('tileBadge')}>${KO.tileBadge}</span><span ${trans('action.'+item.id)}>${item.cta}</span></span></span></a>`).join('')}</section>
 <details class="cdh-promo__list" id="cdhFreePromoAll"><summary ${trans('all')}>${KO.all}</summary><div class="cdh-promo__groups">${FREE_PROMO_GROUPS.map(group=>`<div><h3 ${trans(group.labelKey)}>${KO[group.labelKey]}</h3><ul class="cdh-promo__chips">${group.items.map(item=>`<li><a href="${esc(freePromoItemHref(item))}" data-cd-free-promo-item="${item.id}"${item.action?` data-action="${item.action}"`:""}><span ${trans('item.'+item.id)}>${item.ko}</span><span aria-hidden="true">→</span></a></li>`).join('')}</ul></div>`).join('')}</div></details>
 <div class="cdh-promo__foot">${fullListLink}<p class="cdh-promo__note" ${trans('note')}>${KO.note}</p><button type="button" class="cdh-promo__share" data-cd-free-promo-share ${trans('share')}>${KO.share}</button></div><p class="cdh-promo__status" role="status" data-cd-free-promo-status></p>
 <script>(function(){
var root=document.getElementById('cdhFreePromo');if(!root)return;
var daysLeft=${freePromoDaysLeft.toString().replace(/\r\n?/g, '\n')},dayLabel=${freePromoDayLabel.toString().replace(/\r\n?/g, '\n')};var timer;
function refresh(){clearTimeout(timer);var days=daysLeft(root.dataset.ends);root.hidden=days===null;root.querySelector('[data-cd-free-promo-dday]').textContent=dayLabel(days);if(days!==null)timer=setTimeout(refresh,Math.min(60000,Date.parse(root.dataset.ends)-Date.now()+1));}
refresh();window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',refresh);window.addEventListener('pagehide',function(){clearTimeout(timer);});
root.querySelector('[data-promo-expand]').addEventListener('click',function(e){e.preventDefault();var list=root.querySelector('details');list.open=true;list.querySelector('summary').focus();list.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
if(location.hash==='#cdhFreePromoAll')root.querySelector('details').open=true;
function tr(key,fallback){return typeof window.cdTranslate==='function'?window.cdTranslate('freePromo.'+key,null,fallback):fallback;}
root.querySelector('[data-cd-free-promo-share]').addEventListener('click',function(){var url=location.origin+${JSON.stringify(FREE_PROMO.sharePath)};var text=tr('shareText',${JSON.stringify(KO.shareText)}).replace('{date}',${JSON.stringify(date)});function status(key){root.querySelector('[role="status"]').textContent=tr(key,${JSON.stringify(KO)}[key]);}function copy(){if(!navigator.clipboard)return status('copyFailed');navigator.clipboard.writeText(text+'\\n'+url).then(function(){status('copied');},function(){status('copyFailed');});}if(navigator.share)navigator.share({title:document.title,text:text,url:url}).catch(function(e){if(e.name!=='AbortError')copy();});else copy();});
})();</script></section>`;
}
