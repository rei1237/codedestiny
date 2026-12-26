"use client";
import { recordReaderCopy } from '@/lib/records/reader-copy';
import dynamic from 'next/dynamic';
import SavedHeukwol from '@/app/heukwol/SavedHeukwol';
import SavedSibylReading from './SavedSibylReading';
import SavedFptiReading from './SavedFptiReading';
import { useState, type ReactNode } from 'react';
import ActionPlanBlock from '@/components/fortune/ActionPlanBlock';
import { actionPlanLabels } from '@/lib/consultation/action-plan-labels';
import { normalizeActionPlan } from '@/lib/consultation/action-plan.mjs';
import ResultReference from '@/components/fortune/ResultReference';
import RemedyCaseCards from '@/components/fortune/remedy/RemedyCaseCards';
import { ANSWER_FIRST_LAYOUT_V1 } from '@/lib/result-layout';
import type { EvidenceItem } from '@/app/karma-destiny-ai/result/_lib/report-model';
import { asRecord as object, asList as list, storedText as text, parseSavedText, readingLabel, savedReadingModel } from '@/lib/records/reading-content';
import { readingView } from '@/lib/records/reading-registry';
import { useLocale } from '@/lib/i18n/useT';
import { recordsCopy } from '@/lib/records/copy';
import { SavedYoga, SavedGeomancy, SavedTotem, SavedNaming } from './SavedSupplementalReadings';
import { SavedChapters, SavedText } from './SavedReadingParts';
import { useConceptText } from '@/app/consultations/[slug]/_concept/concept-text';
import { SavedSaju, SavedZiwei, SavedAstrology, SavedVedic, SavedHumanDesignGraph, SavedCards, SavedFacts } from './SavedCharts';
import { RelationshipReportHero, RelationshipReportChapters } from '@/app/relationship-boundary-test/RelationshipReportParts';
import { CompassSavedChapters } from '@/app/destiny-compass/_components/SavedCompassReport';
import { normalizeReport, type KarmaResult } from '@/app/karma-destiny-ai/result/_lib/report-model';
import type { ActionSecret } from '@/app/love-secret-ai/result/LoveSecretChecklist';
import { LoveSpeakerChip } from '@/app/love-secret-ai/result/LoveReadingChapter';
import { LoveReportMasters, LoveReportTiming } from '@/app/love-secret-ai/result/LoveReportOverview';
import { loveReportCopy, loveReportOverview, loveReportSpeakerNames } from '@/app/love-secret-ai/result/love-report-overview';
import { loveChapterKicker } from '@/app/love-secret-ai/result/love-secret-sections';
import type { Grade } from '@/app/relationship-boundary-test/scenes';
import bookStyles from '@/app/life-book-ai/result/LifeBookAiResultClient.module.css';
import loveTheme from '@/app/love-secret-ai/love-secret-theme.module.css';
import loveStyles from '@/app/love-secret-ai/result/LoveSecretAiResultClient.module.css';
import styles from './saved-reading.module.css';
import sukuyoStyles from '@/app/sukuyo-compatibility-ai/SukuyoCompatibilityAiClient.module.css';
import vedicStyles from '@/app/vedic-ai/VedicAiClient.module.css';
const SavedSukuyoSummary = dynamic(() => import('@/app/sukuyo-compatibility-ai/SukuyoCompatibilityAiClient').then(m=>m.SavedSukuyoSummary));
const LensRadar = dynamic(() => import('@/app/karma-destiny-ai/result/_components/LensRadar'));
const EvidenceDisclosure = dynamic(() => import('@/app/karma-destiny-ai/result/_components/EvidenceDisclosure'));
const LoveSecretChecklist = dynamic(() => import('@/app/love-secret-ai/result/LoveSecretChecklist'));
const SavedLovePdfButton = dynamic(() => import('./SavedLovePdfButton'));
const SavedNewYearPdfButton = dynamic(() => import('./SavedNewYearPdfButton'));
const SavedLifeBookPdfButton = dynamic(() => import('./SavedLifeBookPdfButton'));
const SavedKarmaPdfButton = dynamic(() => import('./SavedKarmaPdfButton'));
const SavedHumanDesignPdfButton = dynamic(() => import('./SavedHumanDesignPdfButton'));
const SavedZiweiAiPdfButton = dynamic(() => import('./SavedZiweiAiPdfButton'));
const SavedZiweiDeepPdfButton = dynamic(() => import('./SavedZiweiDeepPdfButton'));
const SavedSukuyoCompatPdfButton = dynamic(() => import('./SavedSukuyoCompatPdfButton'));
const VedicStructured = dynamic(() => import('@/app/vedic-ai/VedicAiClient').then(m=>m.StructuredReadingResult));
const SajuCompatPremiumReading = dynamic(() => import('@/app/saju/compatibility/premium/result/SajuCompatPremiumResultClient').then(m=>m.SajuCompatPremiumReading));

function assistantObject(row:Record<string,unknown>) {
 for(const message of [...list(row.messages)].reverse()) {
  const m=object(message);
  if(m.role==='assistant'||m.speaker==='assistant') {
   const parsed=object(parseSavedText(m.content||m.text));
   if(Object.keys(parsed).length)return {parsed, message};
  }
 }
 return {parsed:{}, message:undefined};
}
export default function SavedServiceReading({source,serviceId,value,status}:{source:string;serviceId:string;value:unknown;status?:string}) {
 const locale=useLocale(), c=recordsCopy(locale), view=readingView(source,serviceId);
 const original=object(savedReadingModel(value)), row=original;
 const {parsed,message}=assistantObject(row);
 const model=Object.keys(parsed).length?{...row,...parsed,messages:list(row.messages).filter(entry=>entry!==message)}:row;
 const family=view.family, saju=model.sajuResult||model.saju||model.sajuFacts||object(model.basis).saju;
 const reader=recordReaderCopy(locale);
 // 실천표({period, action, why})는 글 대신 표로 그린다. 형식이 다른 옛 actionPlan 은 지금처럼 글로 남는다.
 const planRows=normalizeActionPlan({actionPlan:model.actionPlan}).actionPlan;
 const practice={omit:planRows.length?['actionPlan']:[],block:planRows.length?<div className={styles.planTable}><ActionPlanBlock data={{actionPlan:planRows}} labels={actionPlanLabels(locale)}/></div>:null};
 // Answer-first: the saved reading leads; saved charts follow in a closed reference.
 const answerFirst=(chart:ReactNode,content:ReactNode)=>ANSWER_FIRST_LAYOUT_V1?<>{content}<ResultReference label={reader.evidence}>{chart}</ResultReference></>:<>{chart}{content}</>;
 const body=<><SavedChapters labels={family==='pet'?{routine:reader.dailyCare}:undefined} value={Object.keys(original).length?model:value} fields={view.fields} omit={['cards','savedCards','saju','sajuResult','sajuFacts','ziweiChart','astrologyChart','vedicChart','calculation','basis','canonical',...practice.omit]}/>{practice.block}</>;
 if(typeof parseSavedText(value)==='string') return <div className={['book','love','naming','saju'].includes(family)?styles.letter:styles.reader}><SavedText text={text(value)}/></div>;
 if(family==='relationship') {
  const sections=list(row.sections).map(object).filter(s=>typeof s.body==='string').map(s=>({title:text(s.title),body:text(s.body)}));
  const valid=['low','medium','high'].includes(text(row.grade))&&typeof row.score==='number';
  return <div className={styles.native}><div className="rt-page"><article className="rt-shell">
   {valid&&<RelationshipReportHero grade={row.grade as Grade} score={row.score as number}/>}
   <div className="rt-body"><div className="rt-summary"><h2>{text(object(row.character).title)}</h2><p>{text(object(row.character).caption)}</p>{text(row.summary)&&<SavedText text={text(row.summary)}/>}</div>
   <SavedChapters value={{scoreFactors:row.scoreFactors}} showEmpty={false}/>
   <RelationshipReportChapters sections={sections}/>
   <SavedChapters value={{finalMessage:row.finalMessage}} showEmpty={false}/>
   </div></article></div></div>;
 }
 if(family==='compass') {
  const sections=(Array.isArray(row.sections)?row.sections:Object.values(object(row.sections))).map(object).filter(s=>typeof s.body==='string').sort((a,b)=>Number(a.order||0)-Number(b.order||0)).map((s,i)=>({key:text(s.key)||String(i),title:text(s.title)||c.result,body:text(s.body)}));
  return <div className={styles.narrow}><CompassSavedChapters sections={sections} title={c.result}/><SavedChapters value={row} omit={['sections']} showEmpty={sections.length===0}/></div>;
 }
 if(family==='karma') {
  const report=normalizeReport(row as KarmaResult);
  return <div className={styles.notebook}><SavedKarmaPdfButton row={row} locale={locale}/>
    {!!row.lensContribution&&report&&<LensRadar model={report.radar} forceTable/>}
    {list(row.chapters).map((raw,index)=>{const chapter=object(raw);return <section key={index} className={styles.chapter}><h2>{text(chapter.title)||c.result}</h2><SavedText text={text(chapter.content||chapter.body)}/><SavedChapters value={{summary:chapter.summary,keyTakeaways:chapter.keyTakeaways,highlightQuotes:chapter.highlightQuotes}} showEmpty={false}/>{Array.isArray(chapter.evidence)&&<KarmaEvidence items={chapter.evidence as EvidenceItem[]} />}</section>;})}
    <SavedChapters value={row} omit={['chapters']} showEmpty={!list(row.chapters).length}/>
   </div>;
 }
 if(family==='book') return <div className={bookStyles.readingRoom+' '+styles.book} style={{minHeight:0}}><SavedLifeBookPdfButton row={row} locale={locale}/><div className={bookStyles.paperPage}>{answerFirst(saju?<SavedSaju value={saju}/>:null,<><SavedChapters value={model} fields={view.fields} omit={['sajuResult','saju','sajuFacts',...practice.omit]} chapterClass={bookStyles.chapterProse}/>{practice.block}</>)}</div></div>;
 if(family==='love') {
  const secrets=list(model.actionSecrets).filter(v=>typeof object(v).action==='string') as ActionSecret[];
  const names=loveReportSpeakerNames(locale), {diagnosis}=loveReportOverview(row,locale);
  const chapterTitles=new Set(list(row.sections).map(section=>text(object(section).title)));
  return (
   <div className={loveTheme.reportTheme+' '+styles.letter}>
    <SavedLovePdfButton row={row} locale={locale}/>
    <div className={loveStyles.resultDocument}>
     <LoveReportMasters names={names} locale={locale}/>
     {diagnosis&&<section className={loveStyles.cardSummary}>
      <h2>{loveReportCopy(locale).diagnosis}</h2>
      <figure className={loveStyles.accentQuote}><blockquote>{diagnosis}</blockquote></figure>
     </section>}
     {answerFirst(saju?<SavedSaju value={saju}/>:null,<>
      <SavedChapters value={model} omit={[...practice.omit, ...(secrets.length?['actionSecrets','sevenDayGuide']:[]), ...(diagnosis?['oneLineDiagnosis']:[])]} fields={view.fields}
       chapterClass={loveStyles.chapterProse} chapterCredit={title=>(chapterTitles.has(title)||loveChapterKicker(title))?<LoveSpeakerChip title={title} names={names}/>:null}/>
      {practice.block}
      <LoveReportTiming source={row} locale={locale}/>
      {!!secrets.length&&<LoveSecretChecklist secrets={secrets} sevenDayGuide={list(model.sevenDayGuide).filter((v):v is string=>typeof v==='string')} consultationKey={text(row.id)} forceExpanded/>}
     </>)}
    </div>
   </div>
  );
 }
 if(family==='vedic'||family==='prashna') {
  const chart=object(model.vedicChart||object(model.prashnaResult).chart||model.chart), reading=object(model.reading||parsed);
  return <div className={vedicStyles.shell+' '+styles.night+' '+styles.vedic} style={{minHeight:0}}>{reading.scores&&reading.sections ? <><VedicStructured savedOnly reading={{scores:object(reading.scores),sections:object(reading.sections)}} chart={chart} name="" completed={(status||row.status)==='completed'}/><SavedChapters value={{messages:model.messages,finalMessage:model.finalMessage,evidence:model.evidence}} showEmpty={false}/></> : answerFirst(<SavedVedic value={chart}/>,body)}</div>;
 }
 if(family==='astrology') return <div className={styles.night}>{answerFirst(<SavedAstrology value={model.astrologyChart||model.chart}/>,body)}</div>;
 if(family==='ziwei'&&(model.serviceType==='ziwei-island-palace-consult'||model.palaceKey)) return <article className={styles.island}><img className={styles.islandArt} src="/images/destiny-island/consult-reading.webp" alt="" width={720} height={720}/><p>{reader.palaceLetter}</p><h2>{text(model.palaceKey)}{model.palaceTitle?' · '+text(model.palaceTitle):''}</h2>{answerFirst(<SavedZiwei value={model.ziweiChart||model.chart}/>,body)}</article>;
 if(family==='ziwei') return <div className={styles.reader}>{view.fields.includes('messages')&&<SavedZiweiAiPdfButton row={row} locale={locale}/>}{view.fields.includes('chapters')&&<SavedZiweiDeepPdfButton row={row} locale={locale}/>}{answerFirst(<SavedZiwei value={model.ziweiChart||model.chart}/>,<>{body}<div className={styles.remedySlot}><RemedyCaseCards remedyCases={row.remedyCases} narrator="musung" theme="dark" headingLevel={2}/></div></>)}</div>; // 액땜 카드: 자미두수 AI 가 저장한 remedyCases 만(재계산·LLM·결제 없음, 옛 기록은 카드 없음)
 if(family==='human-design') {
  const chart=row.calculation||object(row.basis).chart||row.chart;
  const reportPdf=serviceId==='human-design'&&!!chart&&list(row.sections).some(s=>!!text(object(s).body));
  return <div className={styles.reader}>{reportPdf&&<SavedHumanDesignPdfButton row={row} chart={chart} locale={locale}/>}{chart?<SavedHumanDesignGraph value={chart}/>:null}{answerFirst(chart?<SavedFacts value={chart}/>:null,body)}</div>; // 바디그래프는 접지 않는다(lib/result-layout.ts 예외)
 }
 if(family==='saju'||family==='pet') return <div className={styles.letter}>{answerFirst(<>{saju?<SavedSaju value={saju}/>:<SavedSaju value={model}/>}<SavedFacts value={object(model.facts)}/></>,body)}</div>;
 if(family==='saju-compat'&&list(object(model.result).chapters).length) return <SajuCompatPremiumReading result={object(model.result)} saved/>;
 if(family==='sukuyo') return <div className={sukuyoStyles.screen+' '+styles.nativeSukuyo} style={{minHeight:0}}>{view.fields.includes('messages')&&<SavedSukuyoCompatPdfButton row={row} locale={locale}/>}{answerFirst(<><SavedSukuyoSummary value={model}/><SavedFacts value={model.sukuyoResult||object(model.meta).relation}/></>,body)}</div>;
 if(family.startsWith('tarot')||family==='celestial') return <div className={styles.night}><SavedCards value={model.cards||model.savedCards||object(model.reading).cards} variant={family}/>{body}</div>;
 if(family==='geomancy') return <SavedGeomancy row={model}/>;
 if(family==='yoga') return <SavedYoga row={model}/>;
 // 신년 액땜 카드: 생성 시작 때 저장한 remedyCases 그대로다(재계산·LLM·결제 없음). 옛 기록에는 없어 카드가 안 보인다.
 if(family==='year') return <div className={styles.timeline}><SavedNewYearPdfButton row={row} locale={locale}/>{answerFirst(saju?<SavedSaju value={saju}/>:null,<>{body}<div className={styles.remedySlot}><RemedyCaseCards remedyCases={row.remedyCases} narrator="neo" theme="dark" headingLevel={2}/></div></>)}</div>;
 if(family==='dream') return <div className={styles.notebook}>{list(model.chapters).length?body:<SavedChapters value={object(model.record).markdown||model}/>}</div>;
 if(family==='totem') return <SavedTotem row={model}/>;
 if(family==='palm') return <div className={styles.notebook}>{Object.entries(object(model.lines||model.lineReadings)).map(([key,value])=><section className={styles.chapter} key={key}><h2>{readingLabel(key,locale)}</h2><SavedChapters value={value} showEmpty={false}/></section>)}<SavedChapters value={model} omit={['lines','lineReadings']} fields={['mounts','fingers','palmResult']}/></div>;
 if(family==='heukwol') return <SavedHeukwol value={model}/>;
 if(family==='sibyl') return <SavedSibylReading value={model}/>;
 if(family==='fpti') return <SavedFptiReading value={model}/>;
 if(family==='naming') return <SavedNaming row={model}/>;
 if(family==='concept') return <SavedConceptReading row={row}/>;
 return <div className={styles.reader} data-saved-family={family}>{body}</div>;
}

// 컨셉 상담은 장 제목을 번역 키로 저장한다. 읽을 때 지금 언어로 바꾼다(본문은 저장 원문 그대로).
function SavedConceptReading({row}:{row:Record<string,unknown>}) {
 const t=useConceptText();
 const chapters=list(row.chapters).map(item=>{ const chapter=object(item); return {title:t(text(chapter.titleKey)),body:text(chapter.body)}; });
 return <div className={styles.reader} data-saved-family="concept"><SavedChapters value={{chapters}}/></div>;
}


function KarmaEvidence({items}:{items:EvidenceItem[]}) { const [open,setOpen]=useState(false); return <EvidenceDisclosure evidence={items} open={open} onToggle={setOpen}/>; }
