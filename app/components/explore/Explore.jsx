'use client';
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { guideChoices, guideLines } from '@/lib/marketing/garden-guide.mjs';
import dynamic from 'next/dynamic';
import '@/styles/fonts-yeongnyangi.css';
import { useFortunePromoActive } from '@/app/hooks/useFortunePromo';
import { loadDictionary, valueAtPath } from '@/lib/i18n/dictionary';
import { useLocale } from '@/lib/i18n/useT';
import { IS_APP_BUILD } from '@/lib/app-build-target';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '@/lib/payment/free-fortune-policy.mjs';
import {
  EMPTY, METHOD_GROUPS, PRICE_IDS, SHELVES, SHELF_SIZE, TOPIC_IDS, WORRY_IDS,
  exploreQuery, fill, filterCards, isFiltered, parseExploreState, pickScope, shelfCards,
} from '@/lib/marketing/explore-view.mjs';
import { noteRecent, readSaved, savedCards, toggleKept } from '@/lib/marketing/explore-saved.mjs';
import ExploreCard, { CardArt } from './ExploreCard';
import s from './Explore.module.css';

const ExplorePicker = dynamic(() => import('./ExplorePicker'));
const FOOT = 98;
const belowHeader = node => node.getBoundingClientRect().top - parseFloat(getComputedStyle(node).scrollMarginTop);
const raise = top => window.scrollTo({ top:scrollY + top, behavior:calm() ? 'instant' : 'smooth' });
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// 휴대폰은 3배 화면이어도 2배 그림(320px)이면 충분하다. 그대로 두면 첫 화면 그림이 두 배 가까이 무거워진다.
const SIZES = { shelf:'(min-width:900px) 247px, (min-resolution:2.5dppx) 104px, 156px', grid:'(min-width:900px) 247px, (min-resolution:2.5dppx) 24vw, 38vw', none:'(min-width:900px) 247px, (min-resolution:2.5dppx) 20vw, 30vw' };
const TILE_SIZES = '(min-width:900px) 110px, (min-resolution:2.5dppx) 56px, 82px';
const NEAR = {
  heart:['reunion', 'compat'], reunion:['heart', 'compat'], compat:['heart', 'date'], money:['career', 'year'],
  career:['money', 'self'], year:['money', 'date'], self:['career', 'heart'], date:['year', 'compat'],
};
const NO_RESULT = { q:'', matches:null, suggestions:[] };
const PICK_HASH = '#yeoni-card-pick';
const NOTHING_SAVED = { kept:[], ids:[] };
const FIRST_PICK = { concern:null, mode:null, ids:[], seen:[], round:1 };
const wordOf = text => text.replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, '').trim();
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const plainClick = event => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

const Icon = {
  search:<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>,
  close:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>,
  tune:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h9M17 8h3M4 16h3M11 16h9" /><circle cx="15" cy="8" r="2" /><circle cx="9" cy="16" r="2" /></svg>,
  prev:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5.5-6.5 6.5 6.5 6.5" /></svg>,
  star:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 4.2 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z" /></svg>,
  next:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5.5 6.5 6.5-6.5 6.5" /></svg>,
};

// 한국어 주소에서 언어만 바꾼 사람에게는 글자를 갈아 끼운다. 외국어 주소는 서버가 이미 그 언어로 만들었다.
function useWords(locale, copy) {
  const current = useLocale();
  const [other, setOther] = useState(null);
  // 렌더마다 새 객체를 주면 카드 → 검색 → 렌더가 끝없이 돌아 화면이 멈춘다.
  const own = useMemo(() => ({ lang:locale, copy, concept:null }), [locale, copy]);
  const wanted = locale === 'ko' && current !== 'ko' ? current : null;
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    Promise.all([loadDictionary(wanted, 'explore'), loadDictionary(wanted, 'concept')]).then(([explore, concept]) => {
      if (live && explore?.explore) setOther({ lang:wanted, copy:explore.explore, concept });
    });
    return () => { live = false; };
  }, [wanted]);
  return wanted && other?.lang === wanted ? other : own;
}

function translate(card, words) {
  if (!words.copy.cards) return card;
  if (card.keys) {
    const [q, n] = card.keys.map(key => words.concept && valueAtPath(words.concept, key));
    return q && n ? { ...card, q, n } : card;
  }
  return words.copy.cards[card.id] ? { ...card, ...words.copy.cards[card.id] } : card;
}

// 판매가 열린 질문형 상담만 붙인다. 확인하지 못했거나 앱이면 아무것도 붙지 않는다.
function useOpenConcepts(concepts) {
  const [open, setOpen] = useState([]);
  useEffect(() => {
    if (!concepts.length) return undefined;
    let live = true;
    import('@/js/core/question-shelf.mjs')
      .then(({ readOpenConcepts }) => readOpenConcepts(concepts.map(card => card.id)))
      .then(ids => { if (live && ids.length) setOpen(concepts.filter(card => ids.includes(card.id))); })
      .catch(() => {});
    return () => { live = false; };
  }, [concepts]);
  return open;
}

const buildSearch = (cards, texts) => Promise.all([
  import('@/lib/marketing/explore-search.mjs'), import('@/lib/marketing/yehwa-home.generated.json'), import('@/public/i18n/ko/catalog.json'),
]).then(([{ searchIndex, findCards }, registry, catalog]) => {
  const index = searchIndex({ registry:registry.default, copy:catalog.default, cards, texts });
  return query => findCards(index, query);
}).catch(() => query => ({
  matches:cards.filter(card => (card.q + card.n).replace(/\s/g, '').includes(query.replace(/\s/g, ''))).map(card => card.id), suggestions:[],
}));

function useSearch(query, cards, words) {
  const [found, setFound] = useState(NO_RESULT);
  const engine = useRef(null);
  useEffect(() => {
    if (!query) return undefined;
    let live = true;
    if (engine.current?.cards !== cards) engine.current = { cards, run:buildSearch(cards, words.copy.cards ? words.copy : null) };
    engine.current.run.then(run => { if (live) setFound({ q:query, ...run(query) }); });
    return () => { live = false; };
  }, [query, cards, words]);
  return query ? found : NO_RESULT;
}

function Shelf({ id, name, copy, onMore, children }) {
  const row = useRef(null);
  const [edge, setEdge] = useState('start');
  const step = direction => row.current?.scrollBy({ left:direction * row.current.clientWidth, behavior:calm() ? 'instant' : 'smooth' });
  const watch = () => {
    const { scrollLeft, clientWidth, scrollWidth } = row.current;
    setEdge(scrollLeft < 8 ? 'start' : scrollLeft + clientWidth > scrollWidth - 8 ? 'end' : 'middle');
  };
  return (
    <section className={s.shelf} aria-labelledby={'explore-shelf-' + id}>
      <header>
        <h2 id={'explore-shelf-' + id}>{name}</h2>
        {children.length > 4 && (
          <div className={s.steps}>
            <button type="button" aria-label={copy.shelf.prev} disabled={edge === 'start'} onClick={() => step(-1)}>{Icon.prev}</button>
            <button type="button" aria-label={copy.shelf.next} disabled={edge === 'end'} onClick={() => step(1)}>{Icon.next}</button>
          </div>
        )}
        {onMore && <a href={exploreQuery({ ...EMPTY, shelf:id })} aria-label={fill(copy.shelf.moreOf, { name })} onClick={event => { if (plainClick(event)) { event.preventDefault(); onMore(id); } }}>{copy.shelf.more}</a>}
      </header>
      <div className={s.row} ref={row} data-row={id} onScroll={watch}>{children}</div>
    </section>
  );
}

function Choice({ title, value, options, onChoose }) {
  return (
    <div role="group" aria-label={title}>
      <h3>{title}</h3>
      <div className={s.options}>
        {options.map(([id, name]) => <button key={id || 'any'} type="button" aria-pressed={value === id} onClick={() => onChoose(id)}>{name}</button>)}
      </div>
    </div>
  );
}

// The original garden scene shares the search page with the catalogue.
// It never owns navigation or replaces the search input while typing.
function GardenHost({ topic, searching }) {
  const portrait = useRef(null);
  const actor = useRef(null);
  const [paused, setPaused] = useState(false);
  const [quiet, setQuiet] = useState(true);
  const scene = searching ? 1 : !topic ? 0 : ['heart','compat','reunion'].includes(topic) ? 2 : 3;
  const latest = useRef(scene);
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = navigator.connection;
    const sync = () => setQuiet(reduce.matches || Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType || ''));
    sync();
    try { setPaused(localStorage.getItem('cd:yeoni:motion') === 'off'); } catch {}
    reduce.addEventListener?.('change', sync);
    connection?.addEventListener?.('change', sync);
    return () => {
      reduce.removeEventListener?.('change', sync);
      connection?.removeEventListener?.('change', sync);
    };
  }, []);
  useEffect(() => {
    latest.current = scene;
    actor.current?.select(scene);
  }, [scene, topic]);
  useEffect(() => {
    const tap = portrait.current;
    if (!tap || paused || quiet) return;
    let stopped = false;
    import('@/js/core/yeoni-stage.mjs').then(({ mountYeoni }) => {
      if (stopped) return;
      actor.current = mountYeoni({ tap, poster:tap.querySelector('img'), compact:true });
      if (latest.current) actor.current.select(latest.current);
    }).catch(() => {}); // Keep the poster if the optional motion layer is unavailable.
    return () => { stopped = true; actor.current?.dispose(); actor.current = null; };
  }, [paused, quiet]);
  return <div className={s.gardenHost}>
    <button ref={portrait} className={s.gardenPortrait} onClick={() => actor.current?.stroke()}
      disabled={quiet || paused} type="button" aria-label="연이 쓰다듬기">
      {/* eslint-disable-next-line @next/next/no-img-element -- 표정에 맞춘 원화 */}
      <img src="/images/home/illustrated/yeoni-character-480.webp" srcSet="/images/home/illustrated/yeoni-character-320.webp 320w, /images/home/illustrated/yeoni-character-480.webp 480w, /images/home/illustrated/yeoni-character-800.webp 800w" sizes="(min-width:900px) 450px, 235px" width="800" height="800" alt="꽃돼지 연이" decoding="async" />
    </button>
    {!quiet && <button type="button" className={s.pauseGarden} aria-label={paused ? '연이 움직임 재생' : '연이 움직임 멈추기'} onClick={() => {
      setPaused(!paused);
      try { localStorage.setItem('cd:yeoni:motion', paused ? 'on' : 'off'); } catch {}
    }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? 'M7 4v16l12-8Z' : 'M8 5v14M16 5v14'}/></svg></button>}
  </div>;
}


export default function Explore({ locale, copy:pageCopy, cards:pageCards, concepts, worries, reads }) {
  const words = useWords(locale, pageCopy);
  const { copy, lang } = words;
  const promo = useFortunePromoActive();
  const open = useOpenConcepts(concepts);
  const cards = useMemo(() => [...pageCards, ...open].map(card => translate(card, words)), [pageCards, open, words]);
  const until = useMemo(() => fill(copy.price.until, {
    date:new Intl.DateTimeFormat(lang, { timeZone:'Asia/Seoul', month:'long', day:'numeric' }).format(Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT) - 1),
  }), [copy, lang]);

  const [state, setState] = useState(EMPTY);
  const [text, setText] = useState('');
  const [pick, setPick] = useState(null);
  const [tune, setTune] = useState(false);
  const [ready, setReady] = useState(false);
  const [mine, setMine] = useState(NOTHING_SAVED);
  const live = useRef({ state:EMPTY, pick:null });
  const saved = useRef(null);
  const reveal = useRef(false);
  const typing = useRef(0);
  const input = useRef(null);
  const marker = useRef(null);
  const gardenTitle = useRef(null);
  const tabs = useRef(null);
  const tuneBox = useRef(null);
  const results = useRef(null);

  const found = useSearch(state.q, cards, words);
  const settled = ready && (!state.q || found.q === state.q);
  useEffect(() => { live.current.pick = pick; }, [pick]);

  const remember = useCallback(() => {
    const rows = {};
    results.current?.querySelectorAll('[data-row]').forEach(row => { if (row.scrollLeft) rows[row.dataset.row] = Math.round(row.scrollLeft); });
    history.replaceState({ ...history.state, explore:{ y:Math.round(scrollY), rows, pick:live.current.pick, mine:Boolean(results.current?.querySelector('[data-row=mine]')) } }, '');
  }, []);

  const go = useCallback((patch, { show = true } = {}) => {
    const before = live.current.state;
    const next = { ...before, ...patch };
    const url = location.pathname + exploreQuery(next);
    if (!isFiltered(before) && isFiltered(next)) { remember(); history.pushState(null, '', url); } else history.replaceState(null, '', url);
    live.current.state = next;
    reveal.current = show;
    setState(next);
  }, [remember]);

  // 주소에 남은 조건과 지난 위치를 되살린다.
  useBrowserLayoutEffect(() => {
    const read = () => {
      const next = parseExploreState(location.search);
      const memory = history.state?.explore || null;
      clearTimeout(typing.current);
      live.current.state = next;
      saved.current = memory;
      setState(next);
      setText(next.q);
      setPick(memory?.pick ? { ...memory.pick, round:0 } : (location.hash === PICK_HASH ? FIRST_PICK : null));
      setMine(readSaved());
      setReady(true);
    };
    const forget = () => { if (history.state?.explore) history.replaceState({ ...history.state, explore:null }, ''); };
    read();
    if (new URLSearchParams(location.search).get('focus') === 'search') input.current?.focus({ preventScroll:true });
    const note = event => {
      const card = event.target.closest?.('[data-explore-service], [data-explore-direct]');
      if (card) noteRecent(card.dataset.exploreService || card.dataset.exploreDirect);
    };
    document.addEventListener('click', note);
    window.addEventListener('popstate', read);
    window.addEventListener('pagehide', remember);
    window.addEventListener('cd:auth-changed', forget);
    return () => {
      clearTimeout(typing.current);
      document.removeEventListener('click', note);
      window.removeEventListener('popstate', read);
      window.removeEventListener('pagehide', remember);
      window.removeEventListener('cd:auth-changed', forget);
    };
  }, [remember]);

  useBrowserLayoutEffect(() => {
    if (!settled) return;
    delete document.documentElement.dataset.exploreFiltered;
    const memory = saved.current;
    saved.current = null;
    if (memory) {
      Object.entries(memory.rows || {}).forEach(([id, left]) => { const row = results.current?.querySelector(`[data-row="${id}"]`); if (row) row.scrollLeft = left; });
      // 떠날 때 없던 내 선반이 새로 생겼으면 그만큼 내려야 보던 카드가 그 자리에 온다.
      const own = !memory.mine && results.current?.querySelector('[data-row=mine]')?.closest('section');
      const added = own ? own.nextElementSibling.getBoundingClientRect().top - own.getBoundingClientRect().top : 0;
      const above = own && own.getBoundingClientRect().top + scrollY < memory.y + innerHeight / 2;
      window.scrollTo({ top:memory.y + (above ? added : 0), behavior:'instant' });
      return;
    }
    if (!reveal.current) return;
    reveal.current = false;
    const top = belowHeader(marker.current);
    if (top < 0 || top > innerHeight * .6) raise(top);
  }, [settled, state]);

  useEffect(() => {
    const box = tabs.current;
    const tab = box?.querySelector('[aria-pressed=true]');
    if (tab) box.scrollLeft += tab.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - tab.clientWidth) / 2;
  }, [state.topic, lang]);

  useEffect(() => {
    if (!tune) return undefined;
    // 패널이 아래 고정 메뉴에 가리면 탭 줄을 머리글 바로 아래로 올린다.
    if (tuneBox.current.lastElementChild.getBoundingClientRect().bottom > innerHeight - FOOT) raise(belowHeader(marker.current));
    const outside = event => { if (!tuneBox.current?.contains(event.target)) setTune(false); };
    const escape = event => { if (event.key === 'Escape') { setTune(false); tuneBox.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [tune]);

  const search = value => {
    clearTimeout(typing.current);
    const q = wordOf(value);
    if (q === live.current.state.q) return;
    if (q) setPick(null);
    go({ ...(q && pickScope({})), q }, { show:false });
  };
  const type = event => {
    const { value } = event.target;
    setText(value);
    clearTimeout(typing.current);
    typing.current = setTimeout(search, value ? 200 : 0, value);
  };
  const chooseWorry = id => {
    clearTimeout(typing.current);
    setText('');
    setPick(null);
    go({ ...pickScope({ worry:live.current.state.worry === id ? null : id }), q:'' }, {show:lang !== 'ko'});
    if (lang === 'ko') requestAnimationFrame(() => {
      window.scrollTo({top:0, behavior:'instant'});
      gardenTitle.current?.focus({ preventScroll:true });
    });
  };
  const chooseShelf = useCallback(id => go(pickScope({ shelf:id })), [go]);
  const reset = () => { setText(''); setTune(false); go(EMPTY); };

  const searching = Boolean(state.q && found.matches);
  const filtered = isFiltered({ ...state, q:searching ? state.q : '' });
  const list = useMemo(
    () => (filtered ? filterCards(cards, state, { promo, worries, matches:searching ? found.matches : null }) : []),
    [filtered, cards, state, promo, worries, searching, found],
  );
  const nothing = searching && !found.matches.length;
  const scope = (state.worry && copy.worry[state.worry]) || (state.shelf && copy.shelf[state.shelf]) || (state.topic && copy.topic[state.topic]) || (searching && state.q);
  const cardProps = { copy, promo, until };
  const own = savedCards(cards, mine.ids);
  const byId = id => cards.find(card => card.id === id);

  const tiles = (
    <div className={s.worries} role="group" aria-label={copy.worriesLabel}>
      {WORRY_IDS.map(id => (
        <button key={id} type="button" className={s.w} aria-pressed={state.worry === id} onClick={() => chooseWorry(id)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- 크기별로 미리 만든 webp */}
          <img src={`/images/explore/worries/${id}-168.webp`} srcSet={`/images/explore/worries/${id}-168.webp 168w, /images/explore/worries/${id}-240.webp 240w`} sizes={TILE_SIZES} width="168" height="168" alt="" decoding="async" />
          <span>{copy.worry[id]}</span>
        </button>
      ))}
    </div>
  );
  const closePicker = () => {
    if (location.hash === PICK_HASH) history.replaceState(history.state, '', location.pathname + location.search);
    setPick(null);
    requestAnimationFrame(() => document.getElementById('yeoni-card-pick')?.focus());
  };
  const strip = pick ? <ExplorePicker cards={cards} {...cardProps} pick={pick} onPick={setPick} onClose={closePicker} /> : (
    <button type="button" id="yeoni-card-pick" className={s.yeoni} onClick={() => setPick(FIRST_PICK)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 연이의 추천 가이드 */}
      <img className={s.face} src="/images/explore/yeoni-mascot-320.webp" width="320" height="320" alt="" decoding="async" />
      <span className={s.say}><b>{copy.strip.lead}</b><em>{copy.strip.title}</em><small>{copy.strip.note}</small></span>
      <span className={s.fan} aria-hidden="true"><i /><i /><i /></span>
    </button>
  );

  const garden = lang === 'ko';
  const suggestions = !searching && state.worry && garden ? guideChoices[state.worry]
    .map(([id,reason]) => ({card:list.find(item => item.id === id), reason})).filter(row => row.card) : [];
  const searchBox = (
    <form className={s.search} role="search" onSubmit={event => { event.preventDefault(); search(text); input.current?.blur(); }}>
      {Icon.search}
      <input ref={input} type="search" value={text} onChange={type} placeholder={garden ? '흑월, 초융합, 신년운세 검색' : copy.search.placeholder} aria-label={copy.search.label} maxLength={90} autoComplete="off" enterKeyHint="search" />
      {text && <button type="button" aria-label={copy.search.clear} onClick={() => { setText(''); search(''); input.current?.focus(); }}>{Icon.close}</button>}
    </form>
  );
  return (
    <>
      {garden ? (
        <section className={s.garden} data-view={searching ? 'search' : state.worry ? 'guide' : 'choose'} aria-labelledby="garden-title">
          <GardenHost topic={state.worry} searching={searching} />
          <div className={s.gardenInfo}>
            <div className={s.gardenName}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2a10 10 0 1 0 8 14A10 10 0 0 1 14 2Z M19 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/></svg>
              연이의 꽃정원
            </div>
            <h1 id="garden-title" tabIndex={-1} ref={gardenTitle}>
              {searching ? '운세 찾기' : state.worry ? copy.worry[state.worry] + ' · 연이의 추천' : '오늘은 어떤 고민이 있으세요?'}
            </h1>
            {!searching && <p className={s.advice}>{state.worry ? guideLines[state.worry] : '하나만 골라 주세요. 어울리는 운세를 찾아드릴게요.'}</p>}
            {state.worry && !searching ? <>
              <div className={s.gardenList}>
                {suggestions.map(({card,reason}) =>
                  <a key={card.id} href={card.entry?.href || card.href} data-explore-service={card.id}>
                    <CardArt card={card} sizes="(min-width:900px) 126px, 92px" eager />
                    <span><strong>{card.n}</strong>{reason}</span>{Icon.next}
                  </a>)}
              </div>
              <div className={s.gardenBack}>
                <button type="button" onClick={() => chooseWorry(state.worry)}>{Icon.prev}다른 고민 고르기</button>
                <button type="button" onClick={() => raise(belowHeader(marker.current))}>목록에서 비교하기{Icon.next}</button>
              </div>
            </> : <>{searchBox}{!searching && tiles}</>}
          </div>
        </section>
      ) : <>
        <div className={s.head}><h1>{copy.title}</h1>{searchBox}</div>
        {!searching && tiles}
      </>}
      {!searching && !state.worry && strip}


      <div className={s.mark} ref={marker} />
      {!nothing && (
        <div className={s.bar}>
          <nav className={s.tabs} ref={tabs} aria-label={copy.topicsLabel}>
            <button type="button" aria-pressed={!state.topic && !state.worry && !state.shelf} onClick={() => go(pickScope({}))}>{copy.topic.all}</button>
            {TOPIC_IDS.map(id => <button key={id} type="button" aria-pressed={state.topic === id} onClick={() => go(pickScope({ topic:id }))}>{copy.topic[id]}</button>)}
          </nav>
          <div className={s.tools}>
            <p className={s.count} aria-live="polite">{filtered && <>{scope && <b>{scope}</b>} {fill(copy.count, { n:list.length })}</>}</p>
            <label className={s.switch}>
              <span>{copy.free}</span>
              <input type="checkbox" role="switch" checked={state.free} onChange={event => go({ free:event.target.checked })} /><i />
            </label>
            <div ref={tuneBox}>
              <button type="button" className={s.tune} aria-expanded={tune} data-on={state.method || state.price || state.sort ? '' : undefined} onClick={() => setTune(!tune)}>{Icon.tune}{copy.tune}</button>
              {tune && (
                <div className={s.panel}>
                  <Choice title={copy.tuneBox.method} value={state.method} onChoose={method => go({ method })} options={[[null, copy.tuneBox.any], ...Object.keys(METHOD_GROUPS).map(id => [id, copy.method[id]])]} />
                  {/* 앱은 스토어 가격으로 보이므로 원 단위로 나누는 조건을 두지 않는다. */}
                  {!IS_APP_BUILD && <Choice title={copy.tuneBox.price} value={state.price} onChoose={price => go({ price })} options={[[null, copy.tuneBox.any], ...PRICE_IDS.map(id => [id, copy.tuneBox[id]])]} />}
                  <Choice title={copy.tuneBox.sort} value={state.sort} onChoose={sort => go({ sort })} options={[[null, copy.tuneBox.suggested], ['price', copy.tuneBox.byPrice]]} />
                  <button type="button" className={s.reset} onClick={() => go({ method:null, price:null, sort:null })}>{copy.tuneBox.reset}</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className={s.results} ref={results}>
        {!filtered && SHELVES.map((shelf, row) => (
          <Fragment key={shelf.id}>
            <Shelf id={shelf.id} name={copy.shelf[shelf.id]} copy={copy} onMore={chooseShelf}>
              {shelfCards(cards, shelf.id, promo).slice(0, SHELF_SIZE).map((card, index) => <ExploreCard key={card.id} card={card} {...cardProps} sizes={SIZES.shelf} first={!row && index < 2} eager={!row && index < 3} />)}
            </Shelf>
            {/* 기록이 있는 사람에게만 보인다. 첫 화면을 밀지 않도록 첫 선반 다음에 둔다. */}
            {!row && own.length > 0 && (
              <Shelf id="mine" name={copy.shelf.mine} copy={copy}>
                {own.map(card => (
                  <div key={card.id} className={s.kept}>
                    <ExploreCard card={card} {...cardProps} sizes={SIZES.shelf} />
                    <button type="button" className={s.star} aria-pressed={mine.kept.includes(card.id)} aria-label={fill(copy.shelf.keep, { name:card.n })} onClick={() => setMine({ ...mine, kept:toggleKept(card.id) })}>{Icon.star}</button>
                  </div>
                ))}
              </Shelf>
            )}
          </Fragment>
        ))}
        {filtered && list.length > 0 && (
          <div className={s.grid}>{list.map((card, index) => <ExploreCard key={card.id} card={card} {...cardProps} sizes={SIZES.grid} first={index < 2} />)}</div>
        )}
        {filtered && !list.length && (
          <section className={s.none}>
            {nothing ? <h2>{copy.none.title[0]} <br className={s.wide} />{copy.none.title[1]}<br />{copy.none.title[2]}</h2> : <h2>{copy.none.filtered}</h2>}
            {nothing && <div className={s.three}>{found.suggestions.map(byId).filter(Boolean).slice(0, 3).map(card => <ExploreCard key={card.id} card={card} {...cardProps} sizes={SIZES.none} eager />)}</div>}
            <button type="button" className={s.primary} onClick={reset}>{copy.none.all}</button>
          </section>
        )}
        {state.worry && (
          <>
            <p className={s.more}>{copy.more}</p>
            <div className={s.chips}>{NEAR[state.worry].map(id => <button key={id} type="button" onClick={() => chooseWorry(id)}>{copy.worry[id]}</button>)}</div>
          </>
        )}
        {searching && <><h2 className={s.sub}>{copy.none.worries}</h2>{tiles}</>}
        {(searching || state.worry) && strip}
        <section className={s.shelf} aria-labelledby="explore-read">
          <header><h2 id="explore-read">{copy.shelf.read}</h2></header>
          <div className={s.reads}>
            {reads.map(item => <a key={item.id} href={item.href}><CardArt card={item} sizes="(min-width:900px) 200px, 20vw" /><span>{copy.read[item.id]}</span></a>)}
          </div>
        </section>
      </div>
    </>
  );
}
