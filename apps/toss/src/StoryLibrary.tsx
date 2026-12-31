import {useEffect, useRef, useState} from 'react';
import ReadingComic, {type ReadingComicId} from '../../../app/components/webtoon/ReadingComic';
import {readingComics} from '../../../lib/brand/reading-comics.mjs';
import {masterEpisodes} from '../../../lib/brand/master-episodes.mjs';
import {storyStartHref} from '../../../app/consultations/story-start';
import {quickGuideStories, guideGroups, artRoot, destinations, episodeOrigin, featureKeys} from 'virtual:service-guide';
import {nativeSaleProducts} from './platform';
import {useRecentStoryPurchase} from './useRecentStoryPurchase';
import {Button} from './Button';
import './story-library.css';
import LoadingArt from './ui/LoadingArt';

type Art = {src:string; alt:string; w:number; h:number};
type Episode = {
  title:string; name:string; summary:string; cover:Art;
  question:string; points:{cut:number; title:string; description:string}[];
  cuts:(Art & {lines:{speaker:string; text:string}[]})[];
};
const episodes: Record<string,Episode> = masterEpisodes;
// The quick compatibility guide and the paid consultation share art but have different destinations.
const quickDestinations: Record<string, string> = {'/saju/free/':'/manse','/fortune/today/':'/today','/tarot/':'/tarot-library','/sukuyo/compatibility/':'/sukuyo','/yeongnyangi/':'/yeongnyangi/'};
const basicDestinations: Record<string,string> = {
  'basic-saju':'/manse', 'basic-tarot':'/tarot-library',
  'basic-sukuyo':'/sukuyo', 'basic-ziwei':'/ziwei/chart', 'basic-vedic':'/vedic', 'basic-astrology':'/astrology',
};
const groups = [
  ...guideGroups,
  {id:'charts', title:'나의 별자리와 명반', intro:'태어난 날과 시각으로 어떤 지도를 그리는지 살펴봐요.',
    ids:['basic-ziwei','basic-sukuyo','basic-vedic','basic-astrology']},
  {id:'special', title:'일상 속 재능과 취향', intro:'이 두 편은 토스에서 이야기로만 만나실 수 있어요.',
    ids:['neo-education','yeoni-beauty']},
];
const storyKey = () => new URLSearchParams(location.search).get('story') || '';

function StoryCover({art}: {art:Art}) {
  return <img width={art.w} height={art.h} src={episodeOrigin+art.src} alt={art.alt} decoding="async" />;
}

function EpisodeReader({id,episode,href,label,loggedIn,close,heading}:{
  id:string; episode:Episode; href?:string; label:string; loggedIn:boolean;
  close:()=>void; heading:React.RefObject<HTMLHeadingElement>;
}) {
  const [amount,setAmount]=useState('');
  const paidEntry=loggedIn && href && href.split('#')[0]===destinations[id] ? destinations[id] : undefined;
  const quoteKey=paidEntry && featureKeys[id];
  const recent=useRecentStoryPurchase(paidEntry,quoteKey);
  useEffect(()=>{
    if(!quoteKey)return;
    let active=true;
    void nativeSaleProducts().then(items=>{
      const item=items.find(product=>product.featureKey===quoteKey);
      if(active && item)setAmount(item.displayAmount);
    }).catch(()=>{/* The consultation screen can refresh an unavailable store quote. */});
    return ()=>{active=false;};
  },[quoteKey]);
  const price=quoteKey && amount;
  return <section className="story-library story-episode" data-episode={id} lang="ko">
    <header>
      <button type="button" onClick={close}>‹ 웹툰 서가</button>
      <h1 tabIndex={-1} ref={heading}>{episode.name}</h1>
    </header>
    <div className="story-prologue">
      <div className="story-cover"><StoryCover art={episode.cover}/></div>
      <div className="story-opening">
        <h2>{episode.title}</h2>
        <p>{episode.summary}</p>
        <p className="story-question">“{episode.question}”</p>
        <small>{episode.cuts.length}컷 · 상담 내용을 소개하는 창작 이야기예요.</small>
      </div>
    </div>
    <ol className="story-cuts" aria-label={episode.title}>
      {episode.cuts.map(({src,w,h,alt,lines})=><li key={src}>
        <figure>
          <img width={w} height={h} loading="lazy" decoding="async" src={episodeOrigin+src} alt={alt}/>
          {lines.length>0&&<figcaption>{lines.map(({speaker,text},i)=>
            <p key={i} data-speaker={speaker||undefined}>{speaker&&<strong>{speaker}</strong>}{text}</p>
          )}</figcaption>}
        </figure>
      </li>)}
    </ol>
    <section className="story-guide">
      <h2>{id.startsWith('basic-') ? '이 풀이로 알 수 있는 것' : '이 상담에서 받는 것'}</h2>
      <ol>{episode.points.map(({cut,title,description})=><li key={cut}>
        <img src={episodeOrigin+episode.cuts[cut-1].src} width={76} height={76} alt="" loading="lazy" decoding="async"/>
        <div><strong>{title}</strong><p>{description}</p></div>
      </li>)}</ol>
    </section>
    {href && <div className="story-end">
      {destinations[id]&&<p>상담 내용과 이용 조건은 시작 전에 확인할 수 있어요.</p>}
      <Button variant="weak" onClick={close}>다른 이야기 읽기</Button>
    </div>}
    <footer>
      {recent.checking?<LoadingArt text="최근 구매 기록을 확인하고 있어요."/>
        :recent.error?<><Button onClick={recent.retry}>구매 기록 다시 확인하기</Button><a className="story-new" href="/records/">구매 기록 보기</a></>
        :recent.item?<><a href={recent.item.href}>{recent.item.label}</a><a className="story-new" href={href}>새 상담 준비하기</a></>
        :href?<a href={href}>{price&&<span className="story-amount">단건 결제 {price}</span>}{label}<span aria-hidden="true"> →</span></a>
        :<Button onClick={close}>다른 상담 둘러보기</Button>}
    </footer>
  </section>;
}

export default function StoryLibrary({loggedIn=false}:{loggedIn?:boolean}) {
  const [selected,setSelected] = useState(storyKey);
  const [group,setGroup] = useState(() => groups.find(item=>item.ids.includes(storyKey()))?.id || 'quick');
  const heading = useRef<HTMLHeadingElement>(null);
  const quick = quickGuideStories.find(item=>'guide-'+item.id===selected);
  const comicId = quick?.comic ?? selected;
  const episode = Object.hasOwn(episodes,comicId) ? episodes[comicId] : undefined;
  const legacy = !episode && quick ? readingComics[comicId as ReadingComicId] : undefined;
  const story = episode || legacy;

  function open(id:string) {
    const url=new URL(location.href);
    if(id)url.searchParams.set('story',id);
    else url.searchParams.delete('story');
    history.pushState({studioStory:id},'',url);
    setSelected(id);
    window.scrollTo(0,0);
  }
  function close() {
    if(history.state?.studioStory)history.back();
    else open('');
  }
  useEffect(()=>{
    const pop=()=>setSelected(storyKey());
    const back=(event: Event)=>{
      if(!story||event.defaultPrevented)return;
      event.preventDefault();
      close();
    };
    window.addEventListener('popstate',pop);
    window.addEventListener('code-destiny:toss-back',back);
    return ()=>{
      window.removeEventListener('popstate',pop);
      window.removeEventListener('code-destiny:toss-back',back);
    };
  },[story]);
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[selected]);

  if(episode) {
    const target = quick ? quickDestinations[quick.href] : basicDestinations[comicId] || destinations[comicId];
    const href = target && destinations[comicId] && comicId!=='heukwol' && !quick ? storyStartHref(comicId,target) : target;
    const label = quick?.action ?? (basicDestinations[comicId]?'내 풀이 보기':comicId==='tea'?'상담 고르기':'상담 시작하기');
    return <EpisodeReader key={selected} id={comicId} episode={episode} href={href} label={label} close={close} heading={heading} loggedIn={loggedIn}/>;
  }
  if(legacy && quick)return <section className="story-library">
    <header><button onClick={close}>‹ 웹툰 서가</button><h1 tabIndex={-1} ref={heading}>{legacy.title}</h1>
      <p>{legacy.summary}</p><small>이용 안내 · {legacy.panels.length}컷</small></header>
    <p className="story-note">서비스를 설명하는 창작 이야기예요. 등장인물의 대사는 개인 분석 결과나 실제 이용 후기가 아닙니다.</p>
    <ReadingComic id={comicId as ReadingComicId} artRoot={artRoot} eager />
    <footer><a href={quickDestinations[quick.href]}>{quick.action} <span aria-hidden="true">→</span></a>
      <Button variant="weak" onClick={close}>다른 이야기 읽기</Button></footer>
  </section>;

  return <section className="story-library">
    <header><h1 tabIndex={-1} ref={heading}>달빛 상담 웹툰 서가</h1>
      <p>어떤 상담이 내 고민에 맞을지, 마스터의 이야기로 먼저 살펴봐요.</p></header>
    <button className="story-afterword" onClick={()=>open('heukwol')}>
      <StoryCover art={episodes.heukwol.cover}/>
      <span><strong>흑월의 경고</strong>{episodes.heukwol.title}<span aria-hidden="true"> →</span></span>
    </button>
    <details className="story-group" open={group==='quick'} onToggle={event=>{if(event.currentTarget.open)setGroup('quick');}}>
      <summary>가볍게 시작하는 다섯 이야기<small>사주·오늘의 운세·타로·관계·영냥이</small></summary>
      <ul className="story-index story-quick">{quickGuideStories.map(item=>{
        const entry=episodes[item.comic];
        const comic=entry??readingComics[item.comic as ReadingComicId];
        const count=entry?.cuts.length??readingComics[item.comic as ReadingComicId].panels.length;
        return <li key={item.id}><button onClick={()=>open('guide-'+item.id)}>
          <img width={78} height={100} loading="lazy" className={entry?undefined:'story-snapshot'}
            src={entry?episodeOrigin+entry.cover.src:artRoot+'/'+item.comic+'/1.webp'} alt=""/>
          <span><small>{item.name} · {count}컷</small><strong>{comic.title}</strong><small>{comic.summary}</small></span><i aria-hidden="true"/>
        </button></li>;
      })}</ul>
    </details>
    {groups.map(item=><details key={item.id} className="story-group" open={group===item.id} onToggle={event=>{if(event.currentTarget.open)setGroup(item.id);}}>
      <summary>{item.title}<small>{item.ids.length}편의 이야기</small></summary>
      <p className="story-group-intro">{item.intro}</p><ul className="story-index">{item.ids.map(id=>{
        const entry=episodes[id];
        return <li key={id}><button onClick={()=>open(id)}>
          <img width={78} height={100} loading="lazy" src={episodeOrigin+entry.cover.src} alt=""/>
          <span><strong>{entry.name}</strong><small>{entry.title} · {entry.cuts.length}컷</small><small>{entry.summary}</small></span>
        </button></li>;
      })}</ul>
    </details>)}
  </section>;
}
