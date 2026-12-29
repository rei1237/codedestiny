import {useEffect,useRef,useState} from 'react';
import {directory,fortuneCollections,directoryDestination,searchDirectory,serviceName,suggestions,worries,type Consultation,type Destination,type DirectoryItem} from './home-directory';

type Props={onOpen:(page:Destination)=>void;onConsult:(service:Consultation)=>void};
const sectionArt={books:'/assets/yeoni-yeongnyangi-garden.webp',reports:'/assets/toss-art/report-saju-yeongnyangi-v1.webp'};
const sectionDescription={rooms:'연이·네오에게 내 고민 상담하기',fortune:'사주·타로·점성술과 오늘의 운세',books:'이야기·음악·달빛 홈 화면',reports:'연애·재물·인생을 깊이 살펴보기'};
// Match the web garden's six entry points; keep questions, art and destinations in the catalogue.
const quickDestinations=['saju/basic/play','tarot-library','ziwei/chart','sukuyo','vedic','astrology'];
const quickEntries=quickDestinations.map(id=>directory.flatMap(group=>group.entries).find(item=>directoryDestination(item)===id)!);
type BrowseState={query:string;expanded:string[];collection:string;worry?:string};

// One card everywhere: picture, the question it answers, then the service name.
function ServiceCards({items,className,onOpen}:{items:DirectoryItem[];className:string;onOpen:(item:DirectoryItem)=>void}){
 return <div className={'directory-cards '+className}>{items.map(item=><button key={item.title} type="button" onClick={()=>onOpen(item)}>
   <img src={item.picture} alt="" width={320} height={213} loading="lazy" decoding="async" className={item.cutout?'directory-cutout':undefined} style={item.focus?{objectPosition:item.focus}:undefined}/>
   <span><strong>{item.question}</strong><small>{serviceName(item)}</small></span>
 </button>)}</div>;
}

export default function FortuneDirectory({onOpen,onConsult}:Props){
 const saved=useRef<BrowseState|undefined>(window.history.state?.tossDirectory);
 const [query,setQuery]=useState(saved.current?.query??'');
 const [expanded,setExpanded]=useState<string[]>(saved.current?.expanded??['rooms']);
 const [collection,setCollection]=useState(saved.current?.collection??'saju');
 const [worryId,setWorryId]=useState(saved.current?.worry??'');
 useEffect(()=>{
   // Stay on this history entry: Back restores browsing without retaining account/profile data.
   window.history.replaceState({...window.history.state,tossDirectory:{query,expanded,collection,worry:worryId}},'');
 },[query,expanded,collection,worryId]);
 const input=useRef<HTMLInputElement>(null);
 const worryTiles=useRef<HTMLElement>(null);
 const searching=Boolean(query.trim());
 const worry=searching?undefined:worries.find(option=>option.id===worryId);
 const found=searching?searchDirectory(query):[];
 function chooseWorry(id:string){
   setWorryId(id===worryId?'':id);
   if(id!==worryId)worryTiles.current?.scrollIntoView?.({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 }
 function showAll(){
   worryTiles.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
   setWorryId('');
 }
 function open(item:DirectoryItem){
   if('id' in item)onOpen(item.id);
   else if('room' in item)onConsult(item.room);
   else location.assign(item.href);
 }
 return <div className="fortune-directory">
   <div className="directory-search">
     <label htmlFor="fortune-directory-query">운세 찾기</label>
     <div><input id="fortune-directory-query" ref={input} type="search" placeholder="이직, 남친, 태몽, 사주…" value={query} onChange={e=>setQuery(e.target.value)}/>
     {query&&<button aria-label="검색어 지우기" onClick={()=>{setQuery('');input.current?.focus();}}>지우기</button>}</div>
   </div>
   {!searching&&<section ref={worryTiles} className="directory-worries" aria-labelledby="directory-worries-title">
     <h2 id="directory-worries-title">고민으로 찾기</h2>
     <div role="group" aria-labelledby="directory-worries-title">{worries.map(option=><button key={option.id} type="button" aria-pressed={option.id===worryId} onClick={()=>chooseWorry(option.id)}><img src={option.picture} alt="" width={320} height={320} decoding="async" style={option.focus?{objectPosition:option.focus}:undefined}/><span>{option.title}</span></button>)}</div>
   </section>}
   <p role="status" aria-atomic="true" className="catalog-count">{searching?(found.length?'검색 결과 '+found.length+'개':'일치하는 운세가 없어요. 다른 이름으로 찾아보세요.'):worry?'‘'+worry.title+'’에 맞는 운세 '+worry.entries.length+'개':''}</p>
   {found.length>0&&<ServiceCards items={found} className="directory-list" onOpen={open}/>}
   {searching&&!found.length&&<section className="directory-suggestions" aria-labelledby="directory-suggestions-title"><h2 id="directory-suggestions-title">대신 이런 운세는 어때요?</h2><ServiceCards items={suggestions} className="directory-cards-3" onOpen={open}/></section>}
   {worry&&<><ServiceCards items={worry.entries} className="directory-list" onOpen={open}/><button type="button" className="directory-show-all" onClick={showAll}>모든 운세 보기</button></>}
   {!searching&&!worry&&<>
   <section className="directory-quick" aria-labelledby="directory-quick-title"><h2 id="directory-quick-title">어떤 운세부터 볼까요?</h2><ServiceCards items={quickEntries} className="directory-cards-3" onOpen={open}/></section>
   <div className="directory-browse"><p>어떤 이야기가 필요한가요?<br/>종류를 고르면 운세가 펼쳐져요.</p><button type="button" onClick={()=>{setExpanded(expanded.length===directory.length?['rooms']:directory.map(group=>group.kind));setCollection('all');}}>{expanded.length===directory.length?'상담실만 펼치기':'전체 펼치기'}</button></div>
   {directory.map(group=><section key={group.kind} className={'directory-group directory-'+group.kind} aria-labelledby={'directory-'+group.kind}>
     <header className="directory-heading"><h2 id={'directory-'+group.kind}><button type="button" aria-expanded={expanded.includes(group.kind)} aria-controls={'directory-items-'+group.kind} onClick={()=>setExpanded(current=>current.includes(group.kind)?current.filter(kind=>kind!==group.kind):[...current,group.kind])}><span>{group.title}<small>{sectionDescription[group.kind]}</small></span><span className="directory-group-count">{group.entries.length}개 <i aria-hidden="true"/></span></button></h2>
       {(group.kind==='books'||group.kind==='reports')&&<img src={sectionArt[group.kind]} loading="lazy" alt="" width="100" height="88"/>}
     </header>
     <div id={'directory-items-'+group.kind} hidden={!expanded.includes(group.kind)}>
     {group.kind==='fortune'&&<div className="directory-methods" role="group" aria-label="운세 방식 고르기">{[{id:'all',title:'전체',destinations:group.entries.map(directoryDestination)},...fortuneCollections].map(option=><button key={option.id} type="button" aria-pressed={collection===option.id} onClick={()=>setCollection(option.id)}>{option.title} <span>{option.destinations.length}</span></button>)}</div>}
     <div className="directory-list">{group.entries.map(item=><button key={item.title} hidden={group.kind==='fortune'&&collection!=='all'&&!fortuneCollections.find(option=>option.id===collection)?.destinations.includes(directoryDestination(item))} aria-label={item.title.endsWith(' 둘러보기')?item.title:undefined} className={item.art?'directory-portrait'+('room' in item&&item.room==='neo'?' directory-neo':''):''} onClick={()=>open(item)}>
       {item.art&&<img src={item.art} alt="" width="88" height="98"/>}
       <span><strong>{serviceName(item)}</strong>{item.body&&<small>{item.body}</small>}</span><i aria-hidden="true"/>
     </button>)}</div></div>
   </section>)}
   </>}
 </div>;
}
