'use client';
import {useState} from 'react';
import type {DomainId} from '@/worker/yeongnyangi/fortune/shared/contracts';
import type {ReadingLocale} from '@/worker/yeongnyangi/fortune/reading-locale';
import type {ProductOffer} from './ProductGuide';
import {consultationLocaleCopy,localizedSystem,localizedTier} from '../_lib/consultation-locale-copy';
import {readingPrice} from '../_lib/use-reading-language';
import {readingDepthCopy,readingTierDepth,tierComparison} from '../_lib/reading-depth-copy';
import {FOLLOWUP_LIMITS} from '@/worker/yeongnyangi/fortune/ask/question-policy';
import {trackProductStep} from './ProductGuide';
import styles from './product-guide.module.css';

export default function LocalizedProductGuide({domain,offers,locale,surface}:{domain:DomainId;offers:ProductOffer[];locale:ReadingLocale;surface:string}){
 const [fish,setFish]=useState(offers[0].fish);
 const offer=offers.find(item=>item.fish===fish)||offers[0];
 const copy=consultationLocaleCopy(locale);
 const Heading=surface==='product_page'?'h2':'h3';
 const href=`/yeongnyangi/fortune/?domain=${domain}&fish=${offer.fish}&lang=${locale}`;
 // 한국어 ProductGuide 와 같은 틀(2026-12-07 Phase 4): ① 맞는 상황·첫 CTA → ② 예시 → ③ 깊이·가격 → ⑤ 결제 후 → ⑦ 고지 → ⑧ 시작.
 // 다국어 질문 예시·이어 묻기·후기 문구는 아직 없어서 ④⑥은 비운다. 기존 다국어 문구만 재배치한다.
 const start=<a className={styles.cta} href={href} onClick={()=>trackProductStep('product_start_click',domain,offer.itemId,surface,locale)}>{copy.start}</a>;
 return <div className={styles.guide} lang={locale}>
  <div className={styles.offer}><Heading>{copy.suitable}</Heading><p className={styles.offerHook}>{copy.pitch}</p><p>{copy.suitableHint}</p><p><strong>{readingPrice(offer.price,locale)}</strong> · {offer.chapters.length} {copy.chapters}</p>{start}</div>
  <Heading>{localizedSystem(domain,locale)}</Heading><p>{copy.method}</p>
  <details className={styles.sample}><summary>{copy.sample}</summary><p>{copy.sampleHint}</p><blockquote>{copy.example}</blockquote></details>
  <Heading>{copy.depth}</Heading><p data-reading-depth-note>{readingDepthCopy(locale).sharedTopics}</p><div className={styles.tiers} role="group" aria-label={copy.depth}>{offers.map(item=><button key={item.id} type="button" aria-pressed={item.id===offer.id} onClick={()=>setFish(item.fish)}>{localizedTier(item.fish,locale)}<span>{readingPrice(item.price,locale)}</span></button>)}</div>
  <p aria-live="polite">{localizedTier(offer.fish,locale)} · {offer.chapters.length} {copy.chapters}<br/><span data-reading-tier-depth={offer.fish}>{readingTierDepth(offer.fish,locale)}</span></p>
  {offers.some(p=>p.fish==='flounder')&&offers.some(p=>p.fish==='tuna')&&(()=>{const c=tierComparison(locale,FOLLOWUP_LIMITS);return <table className={styles.comparison} data-tier-comparison><caption>{c.title}</caption><thead><tr><th scope="col"></th><th scope="col">{localizedTier('flounder',locale)}</th><th scope="col">{localizedTier('tuna',locale)}</th></tr></thead><tbody>{c.rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th><td>{row.flounder}</td><td>{row.tuna}</td></tr>)}</tbody></table>;})()}
  <p>{copy.payment}. {copy.priceHint}</p>
  <p>{copy.afterPayment}</p><p>{copy.languageHint}</p>
  <a href={`/records/?source=yeongnyangi&lang=${locale}`}>{copy.library}</a>
  <div className={styles.notice}><p>{copy.about}</p><p>{copy.limits}</p></div>
  <div className={styles.closing}>{start}</div>
 </div>;
}
