"use client";

import { useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import registry from '@/lib/marketing/yehwa-home.generated.json';
import copy from '@/public/i18n/ko/catalog.json';
import { useFortunePromoActive } from '../hooks/useFortunePromo';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '@/lib/payment/free-fortune-policy.mjs';
import { catalogEntries, searchCatalog } from '@/lib/marketing/explore-catalog.mjs';
import { FALLBACK_SUGGESTIONS, SUGGESTED_QUERIES } from '@/lib/catalog/service-discovery.mjs';
import ExploreArtwork from './ExploreArtwork';
import s from './home-gate.module.css';

// 브랜드 관문(/) 의 검색 한 칸(2026-12-22 사용자 요청 "진입화면과 꿀꿀운세가 너무 겹친다").
// 결과는 그 자리에서 다섯 개까지만 보여 주고, 전체 목록은 꽃정원(/ggulggul/?q=…#homeFinder: 모든 운세를 같은 검색어로 연다)에 맡긴다.
const campaignEnd = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const LIMIT = 5;
const space = item => (item.featureKey?.startsWith('yeongnyangi-') || item.href?.startsWith('/yeongnyangi/') ? '영냥이' : '꽃정원');

function Result({ item }) {
  return <li><a className={s.result} href={item.href} data-explore-service={item.id}>
    <ExploreArtwork src={item.image} width="56" height="56" loading="lazy" decoding="async" />
    <span className={s.resultCopy}><strong>{item.name}</strong><small>{item.desc}</small></span>
    <span className={s.space} data-space={space(item) === '영냥이' ? 'yn' : 'yeoni'}>{space(item)}</span>
  </a></li>;
}

export default function HomeGateSearch() {
  const promo = useFortunePromoActive();
  const catalog = useMemo(() => catalogEntries(registry, copy,
    promo === null ? null : promo ? campaignEnd - 1 : campaignEnd), [promo]);
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState('');
  const composing = useRef(false);
  const input = useRef(null);
  const term = query.trim();
  const found = term ? searchCatalog(catalog, term) : [];
  const nearby = term && !found.length ? FALLBACK_SUGGESTIONS.map(id => catalog.find(item => item.id === id)).filter(Boolean) : [];
  const apply = next => { setTyped(next); setQuery(next); input.current?.focus(); };
  return <section className={s.search} aria-labelledby="homeGateSearchTitle">
    <h2 id="homeGateSearchTitle" className={s.searchTitle}>어떤 고민을 풀어 볼까요?</h2>
    <form className={s.field} role="search" action="/ggulggul/#homeFinder" onSubmit={e => { if (!term) e.preventDefault(); }}>
      <Search size={20} aria-hidden="true" />
      <input ref={input} type="search" name="q" aria-label="운세 검색" placeholder="재회, 이직, 올해 운세" maxLength={90} value={typed} autoComplete="off"
        onCompositionStart={() => { composing.current = true; }}
        onCompositionEnd={e => { composing.current = false; setQuery(e.currentTarget.value); }}
        onChange={e => { setTyped(e.target.value); if (!composing.current) setQuery(e.target.value); }} />
      {typed && <button type="button" aria-label="검색어 지우기" onClick={() => apply('')}><X size={20} /></button>}
    </form>
    {!term && <div className={s.chips} role="group" aria-label="이런 고민으로 찾아보세요">
      {SUGGESTED_QUERIES.map(word => <button key={word} type="button" onClick={() => apply(word)}>{word}</button>)}
    </div>}
    {term && <div className={s.results} aria-live="polite">
      <p className={s.count} role="status">{found.length ? `‘${term}’에 맞는 운세 ${found.length}개` : '일치하는 운세가 없어요.'}</p>
      {found.length > 0 && <ul>{found.slice(0, LIMIT).map(item => <Result key={item.id} item={item} />)}</ul>}
      {nearby.length > 0 && <>
        <p className={s.nearby}>이런 운세는 어때요</p>
        <ul>{nearby.map(item => <Result key={item.id} item={item} />)}</ul>
      </>}
      <a className={s.all} href={`/ggulggul/?q=${encodeURIComponent(term)}#homeFinder`}>꽃정원에서 모든 운세 보기 <span aria-hidden="true">→</span></a>
    </div>}
  </section>;
}
