"use client";

import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { homeDrawText } from '@/lib/marketing/home-draw-copy.mjs';
import registry from '@/lib/marketing/yehwa-home.generated.json';
import copy from '@/public/i18n/ko/catalog.json';
import { ASK_HREF, catalogEntries, filters, inGroup, searchCatalog } from '@/lib/marketing/explore-catalog.mjs';
import dynamic from 'next/dynamic';
import { useAuthStore } from '../_lib/auth-store';
import ExploreArtwork from './ExploreArtwork';
import FortuneCard from './FortuneCard';
import ExploreNav from './ExploreNav';
import s from './ExploreHome.module.css';

const DeliveryProgress = dynamic(() => import('../records/DeliveryProgress'), { ssr:false });
const shortcuts = [['daily-fortune','오늘 운세'],['saju','만세력'],['nakshatra-compat','궁합'],['tarot','타로'],['ask','질문하기']];
const playIds = ['daily-fortune','tarot','psychotest','dream','novel','omikuji','neville-meditation','music','luck-sync-diary'];
const featured = ['year-caution','six-arts-fusion','new-year-2027','love-now'];
function Copy({ name }) {
  const id = 'home.explore.' + name;
  return <span data-cd-copy={id} suppressHydrationWarning>{homeDrawText(id)}</span>;
}
function Tiles({ items, recommended = false, onHome = false }) {
  return <div className={s.grid}>{items.map(item => <FortuneCard key={item.id} item={item} onHome={onHome} recommended={recommended}/>)}</div>;
}
function Section({ title, items, more, recommended }) {
  if (!items.length) return null;
  return <section className={s.section}>
    <div className={s.heading}><h2>{title}</h2>{more && <button type="button" onClick={more}>전체 보기 <ChevronRight size={16}/></button>}</div>
    <Tiles items={items} recommended={recommended} onHome/>
  </section>;
}

export default function ExploreHome({ children }) {
  const auth = useAuthStore();
  const user = auth.authReady && auth.isAuthenticated && auth.user;
  const owner = user && String(user.id || user.userId || user._id || user.uid || '').trim();
  const [tab,setTab] = useState('home');
  const [selected,setSelected] = useState('all');
  const [query,setQuery] = useState('');
  const [catalog,setCatalog] = useState(() => catalogEntries(registry, copy));
  const [typed,setTyped] = useState('');
  const composing = useRef(false);
  const input = useRef(null);
  const topics = useRef(null);
  const positions = useRef({});
  const group = useRef('all');
  const previous = useRef('home');
  useEffect(() => {
    const refresh = () => setCatalog(catalogEntries(registry,copy,Date.now()));
    refresh();
    const change = () => {
      const key = location.hash.slice(1);
      const next = ['search','play'].includes(key) ? key : 'home';
      const top = positions.current[next] || 0;
      setTab(next);
      previous.current = next;
      if (key && key !== next) return;
      requestAnimationFrame(() => {
        if (next === 'search') input.current?.focus({preventScroll:true});
        window.scrollTo({top,behavior:'instant'});
      });
    };
    const save = () => { positions.current[previous.current] = window.scrollY; };
    const restore = () => {
      const state = history.state?.explore;
      if (state) {
        if (typeof state.term === 'string') { setQuery(state.term); setTyped(state.term); }
        group.current = state.group;
        setSelected(state.group);
        positions.current = state.positions;
      }
      change();
    };
    const clear = () => {
      setQuery(''); setTyped('');
      if (history.state?.explore) history.replaceState({...history.state,explore:null},'');
    };
    const leave = () => {
      save();
      history.replaceState({...history.state, explore:{group:group.current,positions:positions.current,term:input.current?.value || ''}},'');
    };
    restore();
    window.addEventListener('cd:auth-changed',clear);
    window.addEventListener('hashchange',change);
    window.addEventListener('scroll',save,{passive:true});
    window.addEventListener('pagehide',leave);
    window.addEventListener('pageshow',refresh);
    return () => {
      window.removeEventListener('cd:auth-changed',clear);
      window.removeEventListener('hashchange',change);
      window.removeEventListener('scroll',save);
      window.removeEventListener('pagehide',leave);
      window.removeEventListener('pageshow',refresh);
    };
  },[]);
  const byId = id => catalog.find(item => item.id === id);
  const pick = ids => ids.map(byId).filter(Boolean);
  const choose = id => {
    group.current = id;
    setSelected(id);
    window.scrollTo({top:0,behavior:'instant'});
    requestAnimationFrame(() => topics.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'}));
  };
  const all = tab === 'home' && selected === 'all';
  const results = searchCatalog(catalog.filter(i => inGroup(i,selected)),tab==='search' ? query : '');
  const apply = term => { setTyped(term); setQuery(term); input.current?.focus(); };
  return <>
    <div className={s.wrap} data-explore={tab}>
      <span id="search" hidden/><span id="play" hidden/>
      {tab !== 'home' && <h1>{tab === 'search' ? '운세 검색' : '놀이터'}</h1>}
      {tab === 'search' && <div className={s.search}>
        <Search size={20}/><input ref={input} type="search" aria-label="운세 검색" placeholder="재회, 이직, 올해 운세" maxLength={90} value={typed} autoComplete="off"
          onCompositionStart={()=>{composing.current=true;}}
          onCompositionEnd={e=>{composing.current=false; setQuery(e.currentTarget.value);}}
          onChange={e=>{setTyped(e.target.value);if(!composing.current)setQuery(e.target.value);}}/>
        {query && <button aria-label="검색어 지우기" onClick={()=>apply('')}><X size={20}/></button>}
      </div>}
      {tab !== 'play' && <div ref={topics} className={s.filters} role="group" aria-label="운세 주제">
        {filters.filter(([key])=>catalog.some(i=>inGroup(i,key))).map(([key,label])=><button key={key} value={key} type="button" aria-pressed={key===selected} onClick={()=>choose(key)}>{label}</button>)}
      </div>}
      {tab === 'home' && !all && <h1 className={s.visuallyHidden}>주제별 운세</h1>}
      {all && <>
        {owner && <DeliveryProgress key={owner} userId={owner} summary quietError/>}
        <a className={s.banner} aria-label="오늘의 운세 무료로 보기" href={byId('daily-fortune').href}>
          <img width="1440" height="600" data-cd-image="home.explore.image" suppressHydrationWarning src="/images/home/illustrated/moon-book.webp"
            srcSet="/images/home/explore-v1/moon-book.webp 828w, /images/home/illustrated/moon-book.webp 1440w"
            sizes="(max-width: 899px) 92vw, 740px" fetchPriority="high" alt="" onError={e=>{
              const img=e.currentTarget;
              const original='/images/home/illustrated/moon-book.webp';
              if (img.hasAttribute('srcset') || img.getAttribute('src')!==original) {
                img.removeAttribute('srcset');
                img.src=original;
              } else img.hidden=true;
            }} onLoad={e=>{e.currentTarget.hidden=false;}}/>
          <h1><Copy name="title"/></h1>
          <span><Copy name="start"/> <ChevronRight size={15}/></span>
        </a>
        <div className={s.quick}>{shortcuts.map(([id,label])=>
          <a key={id} href={id==='ask'?ASK_HREF:byId(id).href}>
            <ExploreArtwork width="52" height="52" decoding="async" src={id==='ask'?'/assets/yeongnyangi/original/avatar.webp':byId(id).image}/>{label}
          </a>)}</div>
        <Section recommended title={<Copy name="recommended"/>} items={pick(featured)} more={()=>{location.hash='search';}}/>
        <Section title="무료 운세" items={pick(['dream','tarot-reunion','career-style','animal-destiny']).filter(i=>i.free)} more={()=>choose('free')}/>
        <Section title="연애와 인연" items={pick(['compatibility','love-pattern','tarot-love-relationship','tarot-mindscan'])} more={()=>choose('love')}/>
        <Section title="재물과 일" items={pick(['tarot-ijik','neo-direct-strategy','life-golden-map','saju-sibyl'])} more={()=>choose('work')}/>
        <Section title={<Copy name="reports"/>} items={pick(['saju-reading','saju-question','fortune-chat','neo-consultation'])}/>
        <a className={s.more} href="#play">놀이터에서 가볍게 즐기기 <ChevronRight size={18}/></a>
        <a className={s.more} href="/ggulggul/">연이의 꽃정원 전체 메뉴 <ChevronRight size={18}/></a>
        <a className={s.more} href="/yeongnyangi/">영냥이의 점술방 <ChevronRight size={18}/></a>
      </>}
      {tab==='play' ? <>
        <a className={s.more} href="/entry-webtoon/">연이와 영냥이의 운세 웹툰 <ChevronRight size={18}/></a>
        <a className={s.more} href="/mini-games/">미니게임 <ChevronRight size={18}/></a>
        <a className={s.more} href="/recipes/">오행 레시피 <ChevronRight size={18}/></a>
        <Section title="오늘의 즐길 거리" items={pick(playIds)}/>
      </> : !all && <>
        <p className={s.count} role="status">{results.length ? '운세 '+results.length+'개' : '일치하는 운세가 없어요.'}</p>
        {!results.length && <button className={s.more} onClick={()=>{choose('all');apply('');}}>검색어와 필터 지우기</button>}
        {tab==='search' && (!query || !results.length) && <div className={s.suggestions} aria-label="검색 추천">
          {['재회','돈','이직','시험','조심할 때'].map(term=><button key={term} onClick={()=>{choose('all');apply(term);}}>{term}</button>)}
        </div>}
        <Tiles items={results}/>
      </>}
    </div>
    <ExploreNav active={tab}/>
    <div className={s.extra} hidden={tab!=='home'}>{children}</div>
  </>;
}
