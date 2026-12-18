'use client';
import {Fragment,memo,useEffect,useState} from 'react';
import dynamic from 'next/dynamic';
import type {FortuneRecord} from '../_lib/api';
import {readingCopy} from '../_lib/reading-copy';
import {useReadingLanguage} from '../_lib/use-reading-language';
import {readingFocusCopy} from '../_lib/reading-focus-copy';
import {chartCopy,visualCopy} from '../_lib/reading-chart-copy';
import {askPhase5Copy} from '../_lib/ask-phase5-copy';
import {journeyCopy} from '../_lib/journey-copy';
import {v7Label,v7PartHead} from '../_lib/reading-v7-copy';
function ReadingToolLoading(){const {siteLocale}=useReadingLanguage();return <p role="status">{readingCopy(siteLocale).loading}</p>;}
const ReadingCharts=dynamic(()=>import('./ReadingCharts'),{loading:ReadingToolLoading});
import ReportIllustration from './ReportIllustration';
import {readingPartHeading,readingBodyBlocks} from '@/lib/pdf/yeongnyangi-report-plan';
import {spreadCards} from '../_lib/tarot-presentation-state';
const TarotSpreadResult=dynamic(()=>import('./tarot/TarotSpreadReveal').then(module=>module.TarotSpreadResult),{ssr:false,loading:ReadingToolLoading});
import BlockChartHints from './BlockChartHints';
import QuestionMemo from './QuestionMemo';
import {AtAGlance,AnswerTable,ChapterEvidence,Interlude,KeyPoints,MascotBubble,SajuBoard,SceneArt,SystemConclusions,TimingTimeline,YearFocus} from './ReadingVisuals';
import {chapterEvidence,comparisonIndex,systemConclusionRows} from '../_lib/chapter-evidence';
import {localizedSystem} from '../_lib/consultation-locale-copy';
import {expressionFor,interludes,isRichReading,sajuFacts,sceneArt,timingRows,yearFocus} from '../_lib/reading-visuals';
import styles from './reading-v5.module.css';
import {LIFE_CONSULTATION_VERSION} from '@/worker/yeongnyangi/fortune/life-consultation-contract';
import LifeTimingConcordance,{concordancePlacement} from './LifeTimingConcordance';
import ActionPlanBlock from '@/components/fortune/ActionPlanBlock';

export default memo(function ReadingBook({row}:{row:FortuneRecord}){
 const [current,setCurrent]=useState(''),[saved,setSaved]=useState(''),[open,setOpen]=useState(false);
 const [evidenceMounted,setEvidenceMounted]=useState(false),[answerOpen,setAnswerOpen]=useState(false);
 const storageKey=`yeongnyangi:reading-position:${row.id}`;
 // 2-7: a question reading of up to twelve chapters opens its contents on every width; longer books keep the wide-screen default.
 const openContents=Boolean(row.consultation?.questions?.length)&&row.manifest.length<=12;
 useEffect(()=>{try{setSaved(localStorage.getItem(storageKey)||'');}catch{/* Optional device preference. */}setOpen(openContents||matchMedia('(min-width: 1000px)').matches);},[storageKey,openContents]);
 useEffect(()=>{
  const observer=new IntersectionObserver(entries=>{
   const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)[0];
   if(visible){setCurrent(visible.target.id);try{localStorage.setItem(storageKey,visible.target.id);}catch{/* Reading stays available without storage. */}}
  },{rootMargin:'-10% 0px -65% 0px'});
  document.querySelectorAll('[data-reading-chapter]').forEach(el=>observer.observe(el));
  return ()=>observer.disconnect();
 },[storageKey,row.chapters.length]);
 const fusion=row.product.readingKind!=='single';
 const lifeBook=row.manifest.some(chapter=>chapter.editorialVersion===LIFE_CONSULTATION_VERSION);
 const copy=readingCopy(row.locale),journey=journeyCopy(row.locale),focusCopy=readingFocusCopy(row.locale);
 const first=row.chapters[0],firstAnswer=first?.questionAnswers?.[0];
 const firstQuestion=firstAnswer?row.consultation?.questions?.find(q=>q.id===firstAnswer.questionId)?.text:undefined;
 const recovery=row.recovery?.canRetryNow||['GENERATION_REVIEW_REQUIRED','AUTOMATIC_RECOVERY_STOPPED','PAYMENT_NOT_ACTIVE'].includes(row.errorCode||'');
 const answerCopy=askPhase5Copy(row.locale).answer;
 // v7 titles come from the dictionary, so an unsaved chapter still has a localized title in the contents;
 // v6 keeps the model's own title and the Korean manifest title.
 const title=(index:number)=>row.locale&&row.locale!=='ko'
  ?(v7Label(row.manifest[index].titleKey,row.locale) || row.chapters[index]?.title || `${copy.chapter} ${index+1}`)
  :row.manifest[index].title;
 const available=new Set(row.manifest.slice(0,row.chapters.length).map(c=>c.id));
 // Long readings get every visual; question readings of any length get the charts, answer table and mascot,
 // while the glance table, key points and illustrations stay long-reading only.
 const rich=isRichReading(row.chapters),ask=!!row.consultation?.questions?.length,visual=rich||ask;
 const breaks=rich?interludes(row.chapters,row.manifest):new Map();
 // One life-scene picture per part, under the heading of its first scene section (any reading length).
 const scenes=sceneArt(row.manifest,row.chapters);
 const scene=(index:number,blockId?:string)=>{const slot=scenes.get(index);return slot&&slot.blockId===blockId?<SceneArt art={slot.art}/>:null;};
 const timing=visual?timingRows(row.charts || []):[];
 const timingChapter=timing.length?row.manifest.findIndex((c,i)=>i<row.chapters.length&&c.theme==='timing'):-1;
 // Without a timing chapter a question reading shows the timeline after its first answers.
 const timingAt=timingChapter>=0?timingChapter:ask&&timing.length?0:-1,timingLate=timingChapter<0;
 const saju=visual?sajuFacts(row.charts || []):null;
 const years=yearFocus(row.consultation?.period?.years,row.consultation?.asOf),focus=years.map(y=>y.year);
 // v3 tarot: the spread map sits between the core answer (chapter 1) and the per-position chapter.
 // Accuracy chapters (accuracyVersion) carry a read-time timing table; each distinct table shows once.
 const concordance=concordancePlacement(row.manifest,row.chapters.length,row.lifeAccuracy,row.locale);
 // B3 (2026-12-10): chapter-head evidence chips and the per-system table read only the saved calculation snapshot; Korean books only.
 const ko=!row.locale||row.locale==='ko',singleSystem=(row.product.systems?.length||0)<=1;
 const compareAt=ko&&!singleSystem?comparisonIndex(row.manifest,row.chapters.length):-1;
 const systemRows=compareAt>=0?systemConclusionRows(row.manifest,row.chapters,row.charts,title,row.lifeAccuracy?.[row.manifest[compareAt].id]?.status,id=>localizedSystem(id,'ko')):[];
 const evidence=(index:number)=>{const spec=row.manifest[index];if(!ko||(index===compareAt&&systemRows.length>1))return [];
  return chapterEvidence(row.charts,spec.id,spec.systems,singleSystem?{perDomain:3}:spec.systems?.length===1?{perDomain:3,core:true}:{});};
 const position=Math.max(1,row.manifest.findIndex(c=>`chapter-${c.id}`===current)+1);
 // 2-7 결과 배치(글·장 구성은 그대로): 한국어 인생 상담은 핵심 답 바로 아래에 1장('나')을 미리 보이고, 목차에 장마다 한 줄 요지와
 // '나'·'질문' 표시를 단다. h2 와 같은 문구의 첫 소절 제목은 숨기고, 근거 소절은 접어 둔다.
 const lifeKo=lifeBook&&ko;
 const tag=(index:number)=>lifeKo?({'life-nature':'나','life-answer':'질문'} as Record<string,string>)[row.manifest[index].id]:undefined;
 const me=lifeKo&&row.manifest[0]?.id==='life-nature'?row.chapters[0]:undefined;
 const sameAsTitle=(text:string|undefined,index:number)=>Boolean(text)&&text!.replace(/\s+/g,'')===title(index).replace(/\s+/g,'');
 const spreadMap=row.tarotSpread?spreadCards(row.tarotSpread,row.charts?.find(chart=>chart.domain==='tarot')):undefined;
 return <div className={styles.book} lang={row.locale || 'ko'}>
  {first&&<section className={styles.overview} aria-labelledby="reading-focus-title" data-reading-focus>
   <h2 id="reading-focus-title">{firstAnswer?focusCopy.answer:copy.intro}</h2>
   <QuestionMemo row={row} question={firstQuestion||row.consultation?.question}/>
   {firstAnswer?.mode&&<div className={styles.answerStatus} data-mode={firstAnswer.mode} role="note"><strong>{answerCopy[firstAnswer.mode]}</strong>{firstAnswer.mode==='limited'&&<p>{answerCopy.limitedHint}</p>}{firstAnswer.mode==='care'&&<p>{answerCopy.careHint}</p>}</div>}
   <p className={styles.focusAnswer}>{firstAnswer?.answer||first.summary}</p>
   {firstAnswer?<><dl id="reading-focus-details" className={styles.focusDetails} data-clamped={lifeKo&&!answerOpen?'true':undefined}>
    <div><dt>{firstAnswer.mode?answerCopy.reason:copy.reason}</dt><dd>{firstAnswer.reason}</dd></div>
    <div><dt>{firstAnswer.mode?answerCopy.timing:copy.timing}</dt><dd>{firstAnswer.timing}</dd></div>
    <div className={styles.focusAction}><dt>{firstAnswer.mode?answerCopy.action:copy.action}</dt><dd>{firstAnswer.action}</dd></div>
    {firstAnswer.review&&<div className={styles.answerReview}><dt>{fusion&&(!row.locale||row.locale==='ko')?'판단을 바꿀 조건':answerCopy.review}</dt><dd>{firstAnswer.review}</dd></div>}
   </dl>{lifeKo&&<button type="button" className={styles.focusToggle} aria-expanded={answerOpen} aria-controls="reading-focus-details" onClick={()=>setAnswerOpen(value=>!value)}>{answerOpen?'핵심 답 접기':'핵심 답 전체 보기'}</button>}</>:first.advice&&<div className={styles.focusAction}><h3>{copy.next}</h3><p>{first.advice}</p></div>}
  </section>}
  {me&&<section className={styles.me} aria-labelledby="reading-me-title" data-reading-me>
   <div className={styles.meHead}><img src="/assets/yeongnyangi/profiles/welcome.webp" width={56} height={56} alt=""/><div><p className={styles.eyebrow}>1장 · 나에 대해 읽은 것</p><h2 id="reading-me-title">{title(0)}</h2></div></div>
   <p className={styles.meCore}>{me.summary}</p>
   {!!me.highlights?.length&&<ul className={styles.meList}>{me.highlights.slice(0,3).map(item=><li key={item}>{item}</li>)}</ul>}
   <a className={styles.meLink} href={`#chapter-${row.manifest[0].id}`}>1장 전체 읽기</a>
  </section>}
  <aside className={styles.navigation}><details open={open} onToggle={e=>setOpen(e.currentTarget.open)}><summary>{ask&&!fusion&&!lifeBook?answerCopy.answer:!row.chapters.length?copy.contents:<>{`${copy.contents} · ${position} / ${row.manifest.length}`}
    {row.manifest.length>1&&<span className={styles.progress} data-reading-progress-bar aria-hidden="true"><i className={styles.progressSaved} style={{width:`${Math.min(100,row.chapters.length/row.manifest.length*100).toFixed(1)}%`}}/><i className={styles.progressAt} style={{width:`${(position/row.manifest.length*100).toFixed(1)}%`}}/></span>}</>}</summary>
   <nav aria-label={copy.contents}>{row.manifest.map((chapter,i)=>{
    const head=v7PartHead(row.manifest,i,row.locale)||(row.product.readingKind!=='single'&&(!row.locale||row.locale==='ko')?readingPartHeading(row.manifest,i):undefined);
     return <Fragment key={chapter.id}>{head&&<b className={styles.partHeading}>{head}</b>}<a href={available.has(chapter.id)?`#chapter-${chapter.id}`:'#reading-progress'} aria-current={current===`chapter-${chapter.id}`?'location':undefined} data-tag={tag(i)?'true':undefined}>{ask&&!fusion&&!lifeBook?'':`${i+1}. `}{title(i)}{tag(i)&&<i className={styles.tocTag}>{tag(i)}</i>}{lifeKo&&available.has(chapter.id)&&row.chapters[i]?.summary?<span className={styles.tocSummary}>{row.chapters[i].summary}</span>:<span className={styles.chapterStatus}>{available.has(chapter.id)?journey.saved:recovery?journey.recovery:journey.preparing}</span>}</a></Fragment>;
   })}</nav>
  </details>{saved&&row.manifest.some(c=>`chapter-${c.id}`===saved)&&<a className={styles.resume} href={`#${saved}`}>{copy.resume}</a>}</aside>
  <div className={styles.body}>
   {row.chapters.length>0&&row.state!=='COMPLETED'&&<ReportIllustration scene="cover"/>}
   {rich&&<details className={styles.reference}><summary>{visualCopy(row.locale).glance}</summary><AtAGlance manifest={row.manifest} chapters={row.chapters} title={title} locale={row.locale}/></details>}
   {!!row.charts?.length&&<details className={styles.reference} data-reading-evidence onToggle={event=>{if(event.currentTarget.open)setEvidenceMounted(true);}}><summary>{chartCopy(row.locale).section}</summary>{evidenceMounted&&<ReadingCharts charts={row.charts} available={available} titles={Object.fromEntries(row.manifest.map((c,i)=>[c.id,title(i)]))} locale={row.locale}/>}</details>}
   {row.chapters.map((chapter,index)=><Fragment key={row.manifest[index].id}><article data-reading-chapter id={`chapter-${row.manifest[index].id}`} className={styles.chapter} tabIndex={-1}>
    {lifeKo&&<p className={styles.chapterNumber}>{index+1} / {row.manifest.length}{tag(index)?` · ${tag(index)}`:''}</p>}<h2>{title(index)}</h2>{(index>0||!!firstAnswer)&&<p className={styles.chapterSummary}>{chapter.summary}</p>}
    <ChapterEvidence chips={evidence(index)} showSystem={!singleSystem}/>
    {index===compareAt&&<SystemConclusions rows={systemRows}/>}
    {(rich||index===0)&&!!chapter.highlights?.length&&<KeyPoints items={chapter.highlights} locale={row.locale}/>}
    {index===0&&years.length>0&&<YearFocus rows={years} expression="curious" locale={row.locale}/>}
    {index===timingAt&&!timingLate&&<TimingTimeline rows={timing} focus={focus} locale={row.locale}/>}
    {chapter.questionAnswers?.filter(answer=>answer!==firstAnswer).map(answer=><section key={answer.questionId}><h3>{row.consultation?.questions?.find(q=>q.id===answer.questionId)?.text || (answer.mode?answerCopy.answer:copy.answer)}</h3>
     {answer.mode&&<div className={styles.answerStatus} data-mode={answer.mode} role="note"><strong>{answerCopy[answer.mode]}</strong>{answer.mode==='limited'&&<p>{answerCopy.limitedHint}</p>}{answer.mode==='care'&&<p>{answerCopy.careHint}</p>}</div>}
     <p>{answer.answer}</p>{visual?<AnswerTable label={answer.mode?answerCopy.answer:copy.answer} rows={[[answer.mode?answerCopy.reason:copy.reason,answer.reason],[answer.mode?answerCopy.timing:copy.timing,answer.timing],[answer.mode?answerCopy.action:copy.action,answer.action]]}/>:<><h4>{answer.mode?answerCopy.reason:copy.reason}</h4><p>{answer.reason}</p><h4>{answer.mode?answerCopy.timing:copy.timing}</h4><p>{answer.timing}</p><h4>{answer.mode?answerCopy.action:copy.action}</h4><p>{answer.action}</p></>}{answer.review&&<div className={styles.answerReview}><h4>{answerCopy.review}</h4><p>{answer.review}</p></div>}</section>)}
    {readingBodyBlocks(chapter).map((block,b)=>{
     const inner=<>{block.id?scene(index,block.id):null}<BlockChartHints block={block} charts={row.charts} locale={row.locale}/>{block.paragraphs.map((text,i)=><p key={i}>{text}</p>)}</>;
     return lifeKo&&block.id==='evidence'?<details key={block.id} className={styles.why}><summary>{block.title||copy.reason}</summary>{inner}</details>
      :<section key={block.id || b}>{block.title&&!sameAsTitle(block.title,index)&&<h3>{block.title}</h3>}{inner}</section>;})}
    {chapter.example&&<section><h3>{copy.example}</h3>{scene(index)}<p>{chapter.example}</p></section>}{chapter.advice&&(index>0||!!firstAnswer)&&<section><h3>{copy.next}</h3><p>{chapter.advice}</p></section>}
    {/* 2.1b: the closing chapter's practice plan (strength/improvement bars and the period table). Earlier results have none. */}
    {chapter.practice&&<ActionPlanBlock data={chapter.practice} tone="night"/>}
    {concordance.has(index)&&<LifeTimingConcordance view={concordance.get(index)!} id={row.manifest[index].id}/>}
    {index===timingAt&&timingLate&&<TimingTimeline rows={timing} focus={focus} locale={row.locale}/>}
    {visual&&index===0&&saju&&<SajuBoard pillars={saju.pillars} elements={saju.elements} surface={saju.surface} tombs={saju.tombs} locale={row.locale}/>}
    {visual&&chapter.persona?<MascotBubble expression={expressionFor(row.manifest[index].theme,index)} text={chapter.persona} locale={row.locale}/>:<blockquote>{chapter.persona}</blockquote>}<a href="#reading-progress">{copy.top}</a>
   </article>{index===0&&row.tarotSpread&&spreadMap&&<TarotSpreadResult spread={row.tarotSpread} locale={row.locale} cards={spreadMap}/>}{index===0&&row.chapters.length>1?<ReportIllustration scene="insight"/>:index===Math.floor(row.chapters.length/2)&&row.chapters.length>3?<ReportIllustration scene="choices"/>:breaks.has(index)&&<Interlude art={breaks.get(index)!}/>}</Fragment>)}
   {row.state==='COMPLETED'&&row.chapters.length>0&&<ReportIllustration scene="closing"/>}
  </div>
 </div>;
});
