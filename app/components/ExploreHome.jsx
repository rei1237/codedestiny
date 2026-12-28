"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, MoonStar } from 'lucide-react';
import { homeDrawText } from '@/lib/marketing/home-draw-copy.mjs';
import registry from '@/lib/marketing/yehwa-home.generated.json';
import copy from '@/public/i18n/ko/catalog.json';
import { useFortunePromoActive } from '../hooks/useFortunePromo';
import { FREE_PROMO, FREE_PROMO_COPY_KO, freePromoEndDateIso } from '@/lib/marketing/free-promo.mjs';
import { FREE_FORTUNE_PROMO_EXPIRES_AT } from '@/lib/payment/free-fortune-policy.mjs';
import { ASK_HREF, catalogEntries, filters, inGroup } from '@/lib/marketing/explore-catalog.mjs';
import { exploreTarget } from '@/lib/navigation/legacy-home-target.mjs';
import dynamic from 'next/dynamic';
import { useAuthStore } from '../_lib/auth-store';
import ExploreArtwork from './ExploreArtwork';
import FortuneCard from './FortuneCard';
import ExploreNav from './ExploreNav';
import s from './ExploreHome.module.css';

const DeliveryProgress = dynamic(() => import('../records/DeliveryProgress'), { ssr:false });
const shortcuts = [['daily-fortune','오늘 운세'],['saju','만세력'],['compatibility','궁합'],['tarot','타로'],['cards','달빛 카드']];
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
  const [selected,setSelected] = useState('all');
  const promo = useFortunePromoActive();
  const catalog = useMemo(() => catalogEntries(registry, copy,
    promo === null ? null : promo ? campaignEnd - 1 : campaignEnd), [promo]);
  const topics = useRef(null);
  const group = useRef('all');
  const top = useRef(0);
  useEffect(() => {
    // 화면을 연 채 옛 주소(`/#search`·`/#play`)로 바뀌면 둘러보기로 보낸다. 처음 열 때는 LegacyHomeEntry 가 맡는다.
    const change = () => {
      const target = exploreTarget(location.search, location.hash);
      if (target) location.replace(target);
      else if (!location.hash) requestAnimationFrame(() => window.scrollTo({top:top.current,behavior:'instant'}));
    };
    const save = () => { top.current = window.scrollY; };
    const leave = () => {
      save();
      history.replaceState({...history.state, explore:{group:group.current,top:top.current}},'');
    };
    const state = history.state?.explore;
    if (filters.some(([key]) => key === state?.group)) {
      group.current = state.group;
      setSelected(state.group);
      top.current = state.top || 0;
    }
    if (!location.hash) change();
    window.addEventListener('hashchange',change);
    window.addEventListener('scroll',save,{passive:true});
    window.addEventListener('pagehide',leave);
    return () => {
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
  // gate(웹 `/`, 2026-12-22 "진입화면과 꿀꿀운세가 너무 겹친다"): 웹 홈은 브랜드 관문(children)만 보여 준다.
  // 주제 고르기는 앱 홈에만 있고, 검색과 전체 목록은 둘러보기(/ggulggul/services/)가 맡는다.
  const all = gate || selected === 'all';
  const results = catalog.filter(i => inGroup(i,selected));
  return <>
    <div className={s.wrap}>
      {/* 결제 복귀 주소(`/?paymentId=…#search`)를 홈 안의 자리로 알아보게 하는 앵커다. LegacyHomeEntry 가 읽는다. */}
      <span id="search" hidden/><span id="play" hidden/>
      {!gate && <div ref={topics} className={s.filters} role="group" aria-label="운세 주제">
        {filters.filter(([key])=>catalog.some(i=>inGroup(i,key))).map(([key,label])=><button key={key} value={key} type="button" aria-pressed={key===selected} onClick={()=>choose(key)}>{label}</button>)}
      </div>}
      {!all && <h1 className={s.visuallyHidden}>주제별 운세</h1>}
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
      {!all && <>
        {promo && selected === 'free' && <p className={s.count}>{endNotice}</p>}
        <p className={s.count} role="status">{results.length ? '운세 '+results.length+'개' : '일치하는 운세가 없어요.'}</p>
        <Tiles items={results}/>
      </>}
    </div>
    <ExploreNav/>
    <div className={s.extra} hidden={!all}>{children}</div>
  </>;
}
