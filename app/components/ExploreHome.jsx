"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Search, X, MoonStar } from 'lucide-react';
import { homeDrawText } from '@/lib/marketing/home-draw-copy.mjs';
import registry from '@/lib/marketing/yehwa-home.generated.json';
import copy from '@/public/i18n/ko/catalog.json';
import { useFortunePromoActive } from '../hooks/useFortunePromo';
import { FREE_PROMO, FREE_PROMO_COPY_KO, freePromoEndDateIso } from '@/lib/marketing/free-promo.mjs';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '@/lib/payment/free-fortune-policy.mjs';
import { ASK_HREF, catalogEntries, filters, inGroup, searchCatalog } from '@/lib/marketing/explore-catalog.mjs';
import { CONCERNS, FALLBACK_SUGGESTIONS, SUGGESTED_QUERIES } from '@/lib/catalog/service-discovery.mjs';
import dynamic from 'next/dynamic';
import { useAuthStore } from '../_lib/auth-store';
import ExploreArtwork from './ExploreArtwork';
import FortuneCard from './FortuneCard';
import ExploreNav from './ExploreNav';
import s from './ExploreHome.module.css';

const DeliveryProgress = dynamic(() => import('../records/DeliveryProgress'), { ssr:false });
const shortcuts = [['daily-fortune','오늘 운세'],['saju','만세력'],['compatibility','궁합'],['tarot','타로'],['cards','달빛 카드']];
const playIds = ['daily-fortune','tarot','psychotest','dream','novel','omikuji','neville-meditation','music','luck-sync-diary'];
const featured = ['tarot-three','saju-reading','year-caution','six-arts-fusion','new-year-2027','love-now'];
const campaignEnd = Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT);
const endNotice = FREE_PROMO_COPY_KO.until.replace('{date}', freePromoEndDateIso(FREE_PROMO.endsAt));
const bannerSmall = '/images/home/explore-v1/moon-book.webp';
const bannerLarge = '/images/home/illustrated/moon-book.webp?v=21';

// A high-DPR screen can pick a cached 404 before hydration. Try the other
// density once and leave the consultation link usable even if both fail.
function recoverBanner(img) {
  if (!img?.complete || img.naturalWidth) return;
  const current = img.currentSrc || img.src;
  const next = current.endsWith(bannerSmall) ? bannerLarge : bannerSmall;
  if (img.dataset.retry === current || img.dataset.retry === img.src) {
    img.hidden = true;
    return;
  }
  img.removeAttribute('srcset');
  img.src = next;
  img.dataset.retry = img.src;
}

function JourneyLink({ href, art, title, detail }) {
  return <a className={s.journey} href={href}>
    <ExploreArtwork src={art} width="72" height="72" loading="lazy" decoding="async"/>
    <span><strong>{title}</strong><small>{detail}</small></span>
    <ChevronRight size={20} aria-hidden="true"/>
  </a>;
}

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
    <div className={s.heading}><h2><MoonStar size={19} aria-hidden="true"/>{title}</h2>{more && <button type="button" onClick={more}>전체 보기 <ChevronRight size={16}/></button>}</div>
    <Tiles items={items} recommended={recommended} onHome/>
  </section>;
}

export default function ExploreHome({ children, gate = false }) {
  const auth = useAuthStore();
  const user = auth.authReady && auth.isAuthenticated && auth.user;
  const owner = user && String(user.id || user.userId || user._id || user.uid || '').trim();
  const [tab,setTab] = useState('home');
  const [selected,setSelected] = useState('all');
  const [query,setQuery] = useState('');
  const [concern,setConcern] = useState(null);
  const promo = useFortunePromoActive();
  const catalog = useMemo(() => catalogEntries(registry, copy,
    promo === null ? null : promo ? campaignEnd - 1 : campaignEnd), [promo]);
  const [typed,setTyped] = useState('');
  const composing = useRef(false);
  const input = useRef(null);
  const topics = useRef(null);
  const positions = useRef({});
  const group = useRef('all');
  const previous = useRef('home');
  useEffect(() => {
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
    return () => {
      window.removeEventListener('cd:auth-changed',clear);
      window.removeEventListener('hashchange',change);
      window.removeEventListener('scroll',save);
      window.removeEventListener('pagehide',leave);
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
  // gate(웹 `/`, 2026-12-22 "진입화면과 꿀꿀운세가 너무 겹친다"): 홈 탭은 브랜드 관문(children)만 보여 준다.
  // 주제 필터와 목록은 검색 탭에만 두어, 홈에서 필터·전체 보기를 눌러 화면이 통째로 바뀌는 일이 없다.
  const all = tab === 'home' && (gate || selected === 'all');
  const asked = tab==='search' && concern;
  const results = asked ? pick(concern.items) : searchCatalog(catalog.filter(i => inGroup(i,selected)),tab==='search' ? query : '');
  // 결과가 없을 때 비슷한 운세는 "이런 운세는 어때요"로 따로 보여 주고, 찾은 결과처럼 세지 않는다.
  const nearby = tab==='search' && query && !results.length ? pick(FALLBACK_SUGGESTIONS) : [];
  const apply = term => { setConcern(null); setTyped(term); setQuery(term); input.current?.focus(); };
  const ask = item => { choose('all'); setTyped(''); setQuery(''); setConcern(item); };
  return <>
    <div className={s.wrap} data-explore={tab}>
      <span id="search" hidden/><span id="play" hidden/>
      {tab !== 'home' && <h1>{tab === 'search' ? '운세 검색' : '놀이터'}</h1>}
      {tab === 'search' && <div className={s.search}>
        <Search size={20}/><input ref={input} type="search" aria-label="운세 검색" placeholder="재회, 이직, 올해 운세" maxLength={90} value={typed} autoComplete="off"
          onCompositionStart={()=>{composing.current=true;}}
          onCompositionEnd={e=>{composing.current=false; setQuery(e.currentTarget.value);}}
          onChange={e=>{setConcern(null);setTyped(e.target.value);if(!composing.current)setQuery(e.target.value);}}/>
        {(query || concern) && <button aria-label="검색어 지우기" onClick={()=>apply('')}><X size={20}/></button>}
      </div>}
      {tab !== 'play' && !(gate && tab === 'home') && <div ref={topics} className={s.filters} role="group" aria-label="운세 주제">
        {filters.filter(([key])=>catalog.some(i=>inGroup(i,key))).map(([key,label])=><button key={key} value={key} type="button" aria-pressed={key===selected} onClick={()=>choose(key)}>{label}</button>)}
      </div>}
      {tab === 'home' && !all && <h1 className={s.visuallyHidden}>주제별 운세</h1>}
      {all && owner && <DeliveryProgress key={owner} userId={owner} summary quietError/>}
      {all && !gate && <>
        <a className={s.banner} href={ASK_HREF}>
          <img width="1440" height="600" data-cd-image="home.explore.image" suppressHydrationWarning src={bannerLarge}
            srcSet={`${bannerSmall} 828w, ${bannerLarge} 1440w`}
            sizes="(max-width: 899px) 92vw, 740px" fetchPriority="high" alt=""
            ref={recoverBanner} onError={e=>recoverBanner(e.currentTarget)}
            onLoad={e=>{e.currentTarget.hidden=false;}}/>
          <h1><Copy name="askTitle"/></h1>
          <span>유료 상담 보기 <ChevronRight size={15}/></span>
        </a>
        <div className={s.quick}>{shortcuts.map(([id,label])=>
          <a key={id} href={id==='cards'?'#home-cards':byId(id).href}>
            <ExploreArtwork width="52" height="52" decoding="async" src={id==='cards'?'/assets/yeongnyangi/expressions/curious.webp':byId(id).image}/>{label}
          </a>)}</div>
        <Section recommended title={<Copy name="recommended"/>} items={pick(featured)} more={()=>{location.assign('/ggulggul/services/?focus=search');}}/>
        <details className={s.access}>
          <summary>무료 범위와 이용권 혜택</summary>
          <p>‘무료 시작’은 기본 풀이까지 무료예요. 심화 풀이를 선택할 때 이용 조건을 확인해 주세요.</p>
          <p>라이트 운세는 사용 가능한 꿀단지 이용권으로 열면 한도가 줄지 않아요. 일반 상담은 건당 상한과 남은 한도에 따라 이용할 수 있어요.</p>
          <p>이용권, 월정석, 단건 결제 중 가능한 방법은 상품마다 달라요.</p>
        </details>
        {promo && <p className={s.count}>{endNotice}</p>}
        <Section title="무료 운세" items={pick(['dream','tarot-reunion','career-style','animal-destiny']).filter(i=>i.free)} more={()=>choose('free')}/>
        <Section title="연애와 인연" items={pick(['compatibility','love-pattern','tarot-love-relationship','tarot-mindscan'])} more={()=>choose('love')}/>
        <Section title="재물과 일" items={pick(['tarot-ijik','neo-direct-strategy','life-golden-map','saju-sibyl'])} more={()=>choose('work')}/>
        <Section title={<Copy name="reports"/>} items={pick(['fortune-chat','neo-consultation'])}/>
        <JourneyLink href="/ggulggul/services/?topic=fun" art="/images/home/illustrated/root-duo-dusk-mobile-480.webp"
          title="놀이터에서 가볍게 즐기기" detail="웹툰부터 미니게임, 달빛 음악까지"/>
      </>}
      {tab==='play' ? <>
        <nav aria-label="놀이터 바로가기" className={s.playLinks}>
          <JourneyLink href="/entry-webtoon/" art="/images/home/illustrated/moonlit-webtoon-shelf-144.webp"
            title="운세 웹툰" detail="연이와 영냥이의 이야기 읽기"/>
          <JourneyLink href="/mini-games/" art="/images/mini-games/destiny-island-320.webp"
            title="미니게임" detail="오늘 해 볼 게임 고르기"/>
          <JourneyLink href="/recipes/" art="/images/five-elements/recipe-entry-640.webp"
            title="오행 레시피" detail="내 기운에 어울리는 요리 찾기"/>
        </nav>
        <Section title="오늘의 즐길 거리" items={pick(playIds)}/>
      </> : !all && <>
        {promo && selected === 'free' && <p className={s.count}>{endNotice}</p>}
        <p className={s.count} role="status">{asked ? '‘'+concern.label+'’ 고민에 맞는 운세 '+results.length+'개'
          : results.length ? '운세 '+results.length+'개' : '일치하는 운세가 없어요.'}</p>
        {!results.length && <button className={s.more} onClick={()=>{choose('all');apply('');}}>검색어와 필터 지우기</button>}
        {tab==='search' && !query && !concern && <div className={s.suggestions} aria-label="추천 검색어">
          {SUGGESTED_QUERIES.map(term=><button key={term} onClick={()=>{choose('all');apply(term);}}>{term}</button>)}
        </div>}
        {tab==='search' && (!query || !results.length) && <div className={s.suggestions} role="group" aria-label="고민으로 찾기">
          {CONCERNS.map(item=><button key={item.id} aria-pressed={concern?.id===item.id} onClick={()=>ask(item)}>{item.label}</button>)}
        </div>}
        <Tiles items={results}/>
        {nearby.length > 0 && <section className={s.section} aria-label="이런 운세는 어때요">
          <div className={s.heading}><h2><MoonStar size={19} aria-hidden="true"/>이런 운세는 어때요</h2></div>
          <Tiles items={nearby}/>
        </section>}
      </>}
    </div>
    <ExploreNav active={tab}/>
    <div className={s.extra} hidden={!all}>{children}</div>
  </>;
}
