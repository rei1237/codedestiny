"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import registry from '@/lib/marketing/yehwa-home.generated.json';
import copy from '@/public/i18n/ko/catalog.json';
import { useFortunePromoActive } from '../hooks/useFortunePromo';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '@/lib/payment/free-fortune-policy.mjs';
import { catalogEntries, searchCatalog } from '@/lib/marketing/explore-catalog.mjs';
import { readOpenConcepts } from '@/js/core/question-shelf.mjs';
import { FALLBACK_SUGGESTIONS, SUGGESTED_QUERIES } from '@/lib/catalog/service-discovery.mjs';
import { HOME_SEARCH_COPY as words, homeSearchDescription } from '@/lib/marketing/home-search-copy.mjs';
import ExploreArtwork from './ExploreArtwork';
import s from './home-gate.module.css';
import { ONE_QUESTION_HREF, matchesOneQuestion } from '@/lib/marketing/one-question-entry.mjs';

// 브랜드 관문(/) 의 검색 한 칸(2026-12-22 사용자 요청 "진입화면과 꿀꿀운세가 너무 겹친다").
// 결과는 그 자리에서 다섯 개까지만 보여 주고, 전체 목록은 꽃정원(/ggulggul/?q=…#homeFinder: 모든 운세를 같은 검색어로 연다)에 맡긴다.
const campaignEnd = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const LIMIT = 5;
const isYeongnyangi = item => (item.featureKey?.startsWith('yeongnyangi-') || item.href?.startsWith('/yeongnyangi/'));

function Result({ item }) {
  const cat = isYeongnyangi(item);
  return <li><a className={s.result} href={item.href} data-explore-service={item.id}>
    <ExploreArtwork src={item.image} width="56" height="56" loading="lazy" decoding="async" />
    <strong>{item.name}</strong>
    <span className={s.space} data-space={cat ? 'yn' : 'yeoni'}>{cat ? words.yeongnyangi : words.garden}</span>
    <small>{homeSearchDescription(item)}</small>
  </a></li>;
}

export default function HomeGateSearch({ startPrice, questions }) {
  const promo = useFortunePromoActive();
  const catalog = useMemo(() => catalogEntries(registry, copy,
    promo === null ? null : promo ? campaignEnd - 1 : campaignEnd), [promo]);
  // 카드가 없는 홈에서도 둘러보기와 같은 판매·화면 확인을 쓴다. 검색을 시작할 때 한 번만 조회한다.
  const [searchStarted, setSearchStarted] = useState(false);
  const [openQuestions, setOpenQuestions] = useState([]);
  useEffect(() => {
    if (!searchStarted || !questions?.length) return;
    let active = true;
    readOpenConcepts(questions.map(item => item.id)).then(ids => {
      if (active) setOpenQuestions(questions.filter(item => ids.includes(item.id)));
    });
    return () => { active = false; };
  }, [searchStarted, questions]);
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState('');
  const composing = useRef(false);
  const input = useRef(null);
  const term = query.trim();
  const found = term ? [...searchCatalog([...openQuestions, ...catalog], term)] : [];
  if (term && matchesOneQuestion(term)) {
    if (startPrice) found.unshift({ id: 'one-question', name: '연이의 한 질문 상담', href: ONE_QUESTION_HREF,
      image: '/images/home/illustrated/yeoni-character-320.webp', desc: '연이가 태어난 날의 흐름을 근거로 답해요.' });
    if (term.includes('카')) found.unshift({ id: 'kakao-results', name: '카카오톡으로 받기', href: '/channel/',
      desc: '보관함에서 내 운세를 나와의 채팅으로 보내세요.' });
  }
  const nearby = term && !found.length ? FALLBACK_SUGGESTIONS.map(id => catalog.find(item => item.id === id)).filter(Boolean) : [];
  const apply = next => { setTyped(next); setQuery(next); input.current?.focus(); };
  return <section className={s.search} aria-labelledby="homeGateSearchTitle">
    {!term && <nav className={s.direct} aria-label="바로 상담하기">
      {startPrice && <a href={ONE_QUESTION_HREF}>연이의 한 질문 상담 · {startPrice.toLocaleString('ko-KR')}원부터</a>}
      <a href="/channel/">카카오톡으로 받기</a>
    </nav>}
    <h2 id="homeGateSearchTitle" className={s.searchTitle}>{words.title}</h2>
    <form className={s.field} role="search" action="/ggulggul/#homeFinder" onSubmit={e => { if (!term) e.preventDefault(); }}>
      <Search size={20} aria-hidden="true" />
      <input ref={input} type="search" name="q" aria-label={words.label} placeholder={words.hint} maxLength={90} value={typed} autoComplete="off"
        onFocus={() => setSearchStarted(true)}
        onCompositionStart={() => { composing.current = true; }}
        onCompositionEnd={e => { composing.current = false; setQuery(e.currentTarget.value); }}
        onChange={e => { setTyped(e.target.value); if (!composing.current) setQuery(e.target.value); }} />
      {typed && <button type="button" aria-label={words.clear} onClick={() => apply('')}><X size={20} /></button>}
    </form>
    {!term && <div className={s.chips} role="group" aria-label={words.suggestions}>
      {SUGGESTED_QUERIES.map(word => <button key={word} type="button" onClick={() => apply(word)}>{word}</button>)}
    </div>}
    <p className={s.count} role="status">{term && (found.length ? words.count(term, found.length) : words.empty)}</p>
    {term && <div className={s.results}>
      {found.length > 0 && <ul>{found.slice(0, LIMIT).map(item => <Result key={item.id} item={item} />)}</ul>}
      {nearby.length > 0 && <>
        <p className={s.nearby}>{words.nearby}</p>
        <ul>{nearby.map(item => <Result key={item.id} item={item} />)}</ul>
      </>}
      <a className={s.all} href={`/ggulggul/?q=${encodeURIComponent(term)}#homeFinder`}>{words.more} <span aria-hidden="true">→</span></a>
    </div>}
  </section>;
}
