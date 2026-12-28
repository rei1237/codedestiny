'use client';
import {Fragment,useEffect,useId,useRef,useState} from 'react';
import {ArrowRight,Briefcase,Check,ChevronDown,Fish,Heart,MessageCircleHeart,Moon,PawPrint,PenLine,Search,Wallet,X} from 'lucide-react';
import {trackEvent} from '@/lib/analytics';
import {getQuestionGuide,homeRecommendedQuestions,concernGroups,filterConcerns,anythingConsultationHref,questionScopeEntry,questionCheckoutHref,questionGuideHref,QUESTION_VERSION,freeQuestionMap,type QuestionGuide} from '@/lib/fortune/question-journey';
import {FOLLOWUP_LIMITS} from '@/worker/yeongnyangi/fortune/ask/question-policy';
import {saveQuestionEntry,questionEntryHref,QUESTION_ENTRY_LIMIT} from '@/lib/fortune/question-entry';
import {domainEntries,type DomainId} from '@/app/yeongnyangi/_home/domain-registry';
import styles from './QuestionJourney.module.css';
import QuestionSpecialConsultations from './QuestionSpecialConsultations';
import {useImageAlt} from '@/lib/i18n/useImageAlt';

const recommendationIcons:Record<string,typeof Heart>={
 money:Wallet,'marriage-compatibility':Heart,career:Briefcase,reconnect:MessageCircleHeart,
};
const recommendedIds=new Set(homeRecommendedQuestions.map(q=>q.id));

function record(event:string,source:string,q?:QuestionGuide,domain?:DomainId){trackEvent(event,{surface:source,topic_id:q?.topic||'general',question_id:q?.id||'all',item_id:q?questionScopeEntry(q,domain).product.cdFeatureKey:undefined,content_type:'editorial',content_version:QUESTION_VERSION});}
function Exposure({event,source,q,domain}:{event:string;source:string;q?:QuestionGuide;domain?:DomainId}){
 const ref=useRef<HTMLSpanElement>(null);
 useEffect(()=>{const el=ref.current;if(!el||typeof IntersectionObserver==='undefined')return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){record(event,source,q,domain);observer.disconnect();}},{threshold:0.5});observer.observe(el);return()=>observer.disconnect();},[event,source,q,domain]);
 return <span ref={ref} aria-hidden="true" style={{display:'block',height:1}}/>;
}
export function QuestionOffer({q,source,domain}:{q:QuestionGuide;source:string;domain?:DomainId}){
 const {product,plan}=questionScopeEntry(q,domain);
 // 상담 예시(#yn-example)는 한국어 영냥이 홈 가이드에만 있다. 그 페이지에서만 예시 링크를 보인다.
 const [hasExample,setHasExample]=useState(false);
 useEffect(()=>{setHasExample(document.getElementById('yn-example')!==null);},[]);
 return <section className={styles.offer} aria-label="선택한 질문의 상담 안내">
  <h3>{q.question}</h3><Exposure key={q.id} event="question_offer_view" source={source} q={q} domain={domain}/>
  <p className={styles.offerLead}>{q.next} 입력한 상황과 계산 근거를 바탕으로 질문의 답과 다음 행동을 정리해요.</p>
  <h4 suppressHydrationWarning data-cd-copy="yn.question.range">이 질문에서 살펴볼 범위</h4><p>{plan.reason}</p>
  <p className={styles.price}><strong>{product.priceKRW.toLocaleString('ko-KR')}원</strong><span>{product.name} · 기본 상담 + 추가 질문 {FOLLOWUP_LIMITS[plan.fish]}회</span></p>
  <p className={styles.note}>질문의 대상과 살펴볼 기간을 바꾸면 범위와 가격도 달라질 수 있어요. 다음 화면에서 확인해 주세요.</p>
  <p className={styles.note}>로그인 후 이용권·월정석 적용 여부와 단건 결제 총액을 확인해요. 생성 중인 상담과 저장된 결과는 내 상담 기록에서 다시 확인할 수 있어요.</p>
  <a className={styles.primary} href={questionCheckoutHref(q,domain)} onClick={()=>record('question_offer_click',source,q,domain)} suppressHydrationWarning data-cd-copy="yn.question.prepare">이 질문으로 상담 준비하기</a>
  {hasExample&&<a className={styles.example} href="#yn-example" suppressHydrationWarning data-cd-copy="yn.question.example">예시 먼저 보기</a>}
  <a className={styles.library} href="/records/?source=yeongnyangi">이미 구매했다면 내 상담 기록 보기</a>
 </section>;
}
export default function QuestionJourney({source='home'}:{source?:string}){
 const imgAlt=useImageAlt();
 const [selected,setSelected]=useState<QuestionGuide>();
 const [domain,setDomain]=useState<DomainId>();
 const domainGroup=useId();
 const concernGroupLabel=useId();
 const [linkedQuestion,setLinkedQuestion]=useState<QuestionGuide>();
 const [writing,setWriting]=useState(false);
 const writeButton=useRef<HTMLButtonElement>(null);
 const searchInput=useRef<HTMLInputElement>(null);
 const filters=useRef<HTMLDetailsElement>(null);
 const [question,setQuestion]=useState(''),[entryError,setEntryError]=useState('');
 const [search,setSearch]=useState(''),[group,setGroup]=useState('전체'),[limit,setLimit]=useState(12);
 const matches=filterConcerns(search,group);
 const filtering=!!search.trim() || group!=='전체';
 // 검색 중에는 일치한 질문을 모두 결과에 넣고, 그 밖의 추천만 아래에서 보여 준다.
 const recommended=filtering?homeRecommendedQuestions.filter(q=>!matches.some(row=>row.id===q.id)):homeRecommendedQuestions;
 const results=filtering?matches:matches.filter(q=>!recommendedIds.has(q.id));
 // 직접 링크로 온 질문은 추천 여부를 바꾸지 않고 첫 페이지에 올린다.
 if(!filtering && linkedQuestion && !recommendedIds.has(linkedQuestion.id)){
  const index=results.findIndex(q=>q.id===linkedQuestion.id);
  if(index>0) results.unshift(...results.splice(index,1));
 }
 const visibleMatches=results.slice(0,limit);
 const selectedVisible=selected && [...recommended,...visibleMatches].some(q=>q.id===selected.id);
 function switchToWriting(){
  writeButton.current?.focus();
  setWriting(true);
 }
 function resetSearch(){
  setSearch('');setGroup('전체');setLimit(12);
  searchInput.current?.focus();
 }
 function chooseGroup(next:string){
  setGroup(next);setLimit(12);
  if(filters.current){
   filters.current.open=false;
   filters.current.querySelector('summary')?.focus();
  }
 }
 useEffect(()=>{
  const q=getQuestionGuide(new URLSearchParams(window.location.search).get('question'));
  if (!q) return;
  setSelected(q);
  setLinkedQuestion(q);
  record('question_select',source,q);
 },[source]);
 useEffect(()=>{
  if(!selected) return;
  const reading=document.getElementById('question-reading');
  reading?.focus({preventScroll:true});
  reading?.scrollIntoView?.({block:'start'});
 },[selected]);
 useEffect(()=>{
  // 해시 링크로 들어오면 대상이 속한 모드가 열린 뒤 입력란에 초점을 준다.
  let frame:number|undefined;
  function revealInput(){
   if(frame!==undefined) window.cancelAnimationFrame(frame);
   const id=window.location.hash.slice(1);
   if(id!=='home-question' && id!=='concern-search') return;
   setWriting(id==='home-question');
   frame=window.requestAnimationFrame(()=>{
    const input=document.getElementById(id);
    input?.focus({preventScroll:true});
    input?.scrollIntoView?.({block:'center'});
   });
  }
  revealInput();
  window.addEventListener('hashchange',revealInput);
  return ()=>{
   if(frame!==undefined) window.cancelAnimationFrame(frame);
   window.removeEventListener('hashchange',revealInput);
  };
 },[]);
 function choose(q:QuestionGuide){
  // 같은 질문을 다시 눌러도 기존 안내로 초점을 돌린다.
  setSelected({...q});
  record('question_select',source,q,domain);
 }
 const reading=selected && <div id="question-reading" tabIndex={-1} className={styles.inlineReading} aria-live="polite"><QuestionOffer q={selected} source={source} domain={domain}/></div>;
 const buttons=(rows:QuestionGuide[],illustrated=false)=>rows.map(q=>{
  const expanded=selected?.id===q.id;
  const Icon=recommendationIcons[q.id]??PawPrint;
  return <Fragment key={q.id}>
   <button type="button" aria-pressed={expanded} aria-controls={expanded?'question-reading':undefined} onClick={()=>choose(q)}>
    <span className={styles.questionText}><small>{illustrated&&<Icon className={styles.concernIcon} size={18} strokeWidth={1.7} aria-hidden="true"/>}{q.group}</small><span>{q.question}</span></span>
    {expanded?<Check size={18} aria-hidden="true"/>:<ArrowRight size={18} aria-hidden="true"/>}
   </button>
   {expanded&&!illustrated&&reading}
  </Fragment>;
 });
 const suggestions=recommended.length>0&&<>
  <div className={styles.choiceHeading}><h3 suppressHydrationWarning data-cd-copy="yn.question.popular">추천 질문</h3><span suppressHydrationWarning data-cd-copy="yn.question.how">질문을 눌러 상담 범위와 가격을 확인하세요</span></div>
  <div className={styles.choices}>{buttons(recommended,true)}</div>
  {recommended.some(q=>q.id===selected?.id)&&reading}
 </>;
 return <section id="questions" className={`${styles.journey} ${styles.entry}`} aria-label="고민으로 시작하기">
  <div className={styles.intro}>
   <div><h2 suppressHydrationWarning data-cd-copy="yn.question.title">내 고민부터 골라요</h2><p>딱 맞는 질문이 없다면 직접 적어 주세요.</p></div>
   <img className={styles.mascot} src="/assets/yeongnyangi/original/hero-480.webp" srcSet="/assets/yeongnyangi/original/hero-480.webp 480w, /assets/yeongnyangi/original/hero-800.webp 800w" sizes="(max-width: 560px) 64px, 88px" width="800" height="800" alt={imgAlt('yeongnyangiWaitingMoonHat','달빛 모자를 쓰고 상담을 기다리는 흰 고양이 영냥이')} loading="lazy" decoding="async"/>
  </div>
  <Exposure event="question_topics_view" source={source}/>
  <div className={styles.mode} role="group" aria-label="고민을 전하는 방법">
   <button type="button" aria-pressed={!writing} aria-controls="question-finder" onClick={()=>setWriting(false)}><Search size={17} aria-hidden="true"/>고민 찾기</button>
   <button id="question-write-mode" ref={writeButton} type="button" aria-pressed={writing} aria-controls="question-writer" onClick={()=>setWriting(true)}><PenLine size={17} aria-hidden="true"/>직접 쓰기</button>
  </div>
  <div id="question-finder" className={styles.finder} hidden={writing}>
   <label htmlFor="concern-search" suppressHydrationWarning data-cd-copy="yn.question.search">떠오르는 말로 찾기</label>
   <div className={styles.searchBox}>
    <input id="concern-search" ref={searchInput} type="search" value={search} placeholder="예) 이직, 연락, 가족" onChange={e=>{setSearch(e.target.value);setLimit(12);}}/>
    {(search||group!=='전체')&&<button type="button" aria-label="검색과 분야 초기화" onClick={resetSearch}><X size={18} aria-hidden="true"/></button>}
   </div>
   <details className={styles.filters} ref={filters}>
    <summary>
     <span id={concernGroupLabel} suppressHydrationWarning data-cd-copy="yn.question.category">고민 분야</span>
     <span role="status">{group} · {matches.length}개</span>
     <ChevronDown size={16} aria-hidden="true"/>
    </summary>
    <div className={styles.groups} role="group" aria-labelledby={concernGroupLabel}>
     {['전체',...concernGroups].map(g=><button key={g} type="button" aria-pressed={group===g} onClick={()=>chooseGroup(g)}>{g}<small>{filterConcerns('',g).length}</small></button>)}
    </div>
   </details>
   {domain&&<button type="button" className={styles.writeLink} onClick={switchToWriting}>{domainEntries.find(item=>item.domain===domain)?.label} 선택 중 · 운세 바꾸기</button>}
   {selectedVisible&&<a className={styles.selection} href="#question-reading" suppressHydrationWarning data-cd-copy="yn.question.columns">선택한 고민의 상담 구성 확인하기</a>}
   {!filtering&&suggestions}
   {!filtering&&<h3 className={styles.otherQuestions}>다른 고민 둘러보기</h3>}
   {results.length?<div className={styles.results}>{buttons(visibleMatches)}</div>:<p suppressHydrationWarning data-cd-copy="yn.question.empty">같은 표현의 고민이 아직 없어요. 검색어를 줄이거나 아래에서 직접 질문해 주세요.</p>}
   {results.length>limit&&<button className={styles.more} type="button" onClick={()=>setLimit(limit+12)}>고민 {Math.min(12,results.length-limit)}개 더 보기 ({visibleMatches.length}/{results.length})</button>}
   <button type="button" className={styles.writeLink} onClick={switchToWriting}><PenLine size={16} aria-hidden="true"/>내 고민 직접 쓰기</button>
   {filtering&&suggestions}
   <nav className={styles.explore} aria-label="다른 상담 탐색">
    <a href={anythingConsultationHref} suppressHydrationWarning data-cd-copy="yn.question.ask">영냥이에게 무엇이든 상담하기</a>
    <a href="/yeongnyangi/fortune/?flow=legacy" suppressHydrationWarning data-cd-copy="yn.question.all">전체 운세 고르기</a>
    <a href="/yeongnyangi/fortune/?mode=spirit" suppressHydrationWarning data-cd-copy="yn.question.reading">영냥 신점</a>
    <a href="/yeongnyangi/room/" suppressHydrationWarning data-cd-copy="yn.question.room">영냥이의 방</a>
   </nav>
  </div>
  <form id="question-writer" hidden={!writing} className={styles.write} aria-label="내 고민 직접 적기" onSubmit={event=>{event.preventDefault();if(!question.trim())return;if(!saveQuestionEntry(question,domain)){setEntryError('입력한 고민을 이어가지 못했어요. 내용을 복사해 두고 다시 시도해 주세요.');return;}window.location.assign(questionEntryHref(domain));}}>
   <label htmlFor="home-question"><Fish size={25} strokeWidth={1.5} aria-hidden="true"/>내 고민 직접 적기</label>
   <p id="home-question-help">지금 상황과 가장 알고 싶은 점을 적어 주세요. 상담 범위와 가격은 시작 전에 확인할 수 있어요.</p>
   <textarea id="home-question" value={question} onChange={event=>{setQuestion(event.target.value);setEntryError('');}} maxLength={QUESTION_ENTRY_LIMIT} rows={4} placeholder="지금 마음에 남은 고민을 적어주세요." aria-describedby="home-question-help home-question-count" required/>
   <span id="home-question-count" className={styles.questionCount}>{question.length.toLocaleString('ko-KR')} / {QUESTION_ENTRY_LIMIT.toLocaleString('ko-KR')}</span>
   <fieldset className={styles.systems} aria-describedby="home-question-system-help">
    <legend><Moon size={17} aria-hidden="true"/> 어떤 운세로 볼까요?</legend>
    <p id="home-question-system-help">직접 쓴 고민과 목록에서 고른 질문에 모두 적용돼요.</p>
    <a className={styles.specialJump} href="#home-special-consultations">영냥 신점·교차 분석 보기 <ChevronDown size={15} aria-hidden="true"/></a>
    <div className={styles.systemOptions}>
     <label className={styles.recommendation}>
      <input type="radio" name={domainGroup} value="" checked={!domain} onChange={()=>setDomain(undefined)} aria-label="영냥이 추천" aria-describedby="home-question-recommendation-help"/>
      <img src="/assets/yeongnyangi/original/avatar.webp" width={112} height={86} alt="" loading="lazy" decoding="async"/>
      <span className={styles.recommendationText}><strong suppressHydrationWarning data-cd-copy="yn.question.pick">영냥이 추천</strong><small id="home-question-recommendation-help" suppressHydrationWarning data-cd-copy="yn.question.start">운세가 아직 낯설다면 여기서 시작해요.</small></span>
      <span className={styles.systemCheck} aria-hidden="true"><Check size={13}/></span>
     </label>
     {domainEntries.map(({domain:id,label})=><label key={id} className={styles.systemCard}>
      <input type="radio" name={domainGroup} value={id} checked={domain===id} onChange={()=>setDomain(id)}/>
      {/* Same compact originals as the previous Yeongnyangi domain cards. */}
      <img src={'/assets/yeongnyangi/original/'+id+'.webp'} width={id==='ziwei'?475:460} height={id==='ziwei'?450:300} alt="" loading="lazy" decoding="async"/>
      <strong>{id==='astrology'?'점성술':label}</strong>
      <span className={styles.systemCheck} aria-hidden="true"><Check size={13}/></span>
     </label>)}
    </div>
   </fieldset>
   <div className={styles.writeFooter}><button type="submit" disabled={!question.trim()}>이 고민으로 상담 준비하기<ArrowRight size={18} aria-hidden="true"/></button></div>
   {entryError&&<p className={styles.entryError} role="alert">{entryError}</p>}
  </form>
  <QuestionSpecialConsultations/>
 </section>;
}
export function FreeQuestionNext({category,source}:{category:string;source:string}){
 const q=getQuestionGuide(freeQuestionMap[category]);
 return <aside className={styles.journey} aria-label="무료 결과 다음 질문">{q?<><h2 suppressHydrationWarning data-cd-copy="yn.question.more">읽고 나니, 이런 점도 궁금한가요?</h2><p suppressHydrationWarning data-cd-copy="yn.question.related">방금 본 결과의 분야에서 이어 생각해 볼 질문이에요. 아래 질문이 지금의 고민과 맞을 때 선택해 주세요.</p><a href={questionGuideHref(q.id)} onClick={()=>record('free_question_click',source,q)}>{q.question} — 무료 해설 읽기</a><Exposure event="free_question_view" source={source} q={q}/></>:<><h2 suppressHydrationWarning data-cd-copy="yn.question.diary">오늘 읽은 이야기, 내 하루에 남겨볼까요?</h2><p suppressHydrationWarning data-cd-copy="yn.question.write">기억하고 싶은 문장과 오늘 해볼 행동 하나를 정리해 보세요.</p><a href="/diary/">무료 운세 다이어리 열기</a></>}</aside>;
}
