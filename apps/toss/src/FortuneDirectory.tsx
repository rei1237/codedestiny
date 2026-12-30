import {useEffect,useRef,useState} from 'react';
import {directory,fortuneCollections,directoryDestination,searchDirectory,suggestions,worries,type Consultation,type Destination,type DirectoryItem} from './home-directory';
import {exploreCard,priceLabel} from './explore-cards.mjs';
import type {SaleProduct} from './platform';
import ExploreCard from './ui/ExploreCard';
import {FreeReadingCards} from './FreeFortuneList';

type Props={onOpen:(page:Destination)=>void;onConsult:(service:Consultation)=>void;products?:SaleProduct[]};
const sectionDescription={rooms:'연이·네오에게 내 고민 상담하기',fortune:'사주·타로·점성술과 오늘의 운세',books:'이야기·음악·달빛 홈 화면',reports:'연애·재물·인생을 깊이 살펴보기'};
const FREE_KINDS=new Set(['free','start','mostly']);
type BrowseState={query:string;expanded?:string[];collection:string;worry?:string;free?:boolean};

// Web explore layout: every card shows picture, question, name and price; nothing is folded away.
function CardGrid({items,products,onOpen,list=true}:{items:DirectoryItem[];products:SaleProduct[];onOpen:(item:DirectoryItem)=>void;list?:boolean}){
 return <div className={'explore-card-grid'+(list?' directory-list':'')}>{items.map(item=><ExploreCard key={item.title} item={item} products={products} onOpen={onOpen}/>)}</div>;
}

export default function FortuneDirectory({onOpen,onConsult,products=[]}:Props){
 const saved=useRef<BrowseState|undefined>(window.history.state?.tossDirectory);
 const [query,setQuery]=useState(saved.current?.query??'');
 const [collection,setCollection]=useState(saved.current?.collection??'all');
 const [worryId,setWorryId]=useState(saved.current?.worry??'');
 const [freeOnly,setFreeOnly]=useState(Boolean(saved.current?.free));
 useEffect(()=>{
   // Stay on this history entry: Back restores browsing without retaining account/profile data.
   window.history.replaceState({...window.history.state,tossDirectory:{query,collection,worry:worryId,free:freeOnly}},'');
 },[query,collection,worryId,freeOnly]);
 const input=useRef<HTMLInputElement>(null);
 const worryTiles=useRef<HTMLElement>(null);
 const searching=Boolean(query.trim());
 const worry=searching?undefined:worries.find(option=>option.id===worryId);
 const found=searching?searchDirectory(query):[];
 const isFree=(item:DirectoryItem)=>FREE_KINDS.has(priceLabel(exploreCard(item).price,{products}).kind);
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
 const methodFilter=(item:DirectoryItem)=>collection==='all'||!!fortuneCollections.find(option=>option.id===collection)?.destinations.includes(directoryDestination(item));
 const groups=directory.map(group=>({...group,shown:group.entries.filter(item=>(!freeOnly||isFree(item))&&(group.kind!=='fortune'||methodFilter(item)))}));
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
   {found.length>0&&<CardGrid items={found} products={products} onOpen={open}/>}
   {searching&&!found.length&&<section className="directory-suggestions" aria-labelledby="directory-suggestions-title"><h2 id="directory-suggestions-title">대신 이런 운세는 어때요?</h2><CardGrid items={suggestions} products={products} onOpen={open} list={false}/></section>}
   {worry&&<><CardGrid items={worry.entries} products={products} onOpen={open}/><button type="button" className="directory-show-all" onClick={showAll}>모든 운세 보기</button></>}
   {!searching&&!worry&&<>
   <div className="directory-filters" role="group" aria-label="가격으로 고르기">
     <button type="button" aria-pressed={!freeOnly} onClick={()=>setFreeOnly(false)}>전체</button>
     <button type="button" aria-pressed={freeOnly} onClick={()=>setFreeOnly(true)}>무료만</button>
   </div>
   {groups.map(group=>group.shown.length>0&&<section key={group.kind} className={'directory-group directory-'+group.kind} aria-labelledby={'directory-'+group.kind}>
     <header className="directory-heading"><h2 id={'directory-'+group.kind}>{group.title}<small>{sectionDescription[group.kind]}</small></h2><span className="directory-group-count">{group.shown.length}개</span></header>
     {group.kind==='fortune'&&<div className="directory-methods" role="group" aria-label="운세 방식 고르기">{[{id:'all',title:'전체',destinations:group.entries.map(directoryDestination)},...fortuneCollections].map(option=><button key={option.id} type="button" aria-pressed={collection===option.id} onClick={()=>setCollection(option.id)}>{option.title} <span>{freeOnly?group.entries.filter(item=>isFree(item)&&option.destinations.includes(directoryDestination(item))).length:option.destinations.length}</span></button>)}</div>}
     <CardGrid items={group.shown} products={products} onOpen={open}/>
   </section>)}
   {freeOnly&&<section className="directory-group directory-free-readings" aria-labelledby="directory-free-readings"><header className="directory-heading"><h2 id="directory-free-readings">바로 시작하는 무료 풀이<small>생년월일만 넣으면 바로 보는 풀이</small></h2></header><FreeReadingCards headingLevel={3}/></section>}
   </>}
 </div>;
}
