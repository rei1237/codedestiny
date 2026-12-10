import type {ChapterBody,ChapterSpec} from '@/worker/yeongnyangi/fortune/book-contracts';
import type {ReadingLocale} from '@/worker/yeongnyangi/fortune/reading-locale';
import {visualCopy,chartTerm} from '../_lib/reading-chart-copy';
import {artSrc,expressionSrc,sceneSrc,type Art,type Expression,type Scene,type TimingRow,type ElementRow,type YearFocusRow} from '../_lib/reading-visuals';
import {Divider,ElementIcon,Paw,ThemeIcon,elementColor} from './ReadingIcons';
import styles from './reading-visuals.module.css';
import SajuTombEvidence from './SajuTombEvidence';
import type {SajuTombEvidence as TombEvidence} from '@/worker/yeongnyangi/fortune/charts';
import type {EvidenceChip} from '../_lib/chapter-evidence';
import {localizedSystem} from '../_lib/consultation-locale-copy';

// Static presentation for long readings, drawn only from the saved chapters and calculation snapshot.
export function AtAGlance({manifest,chapters,title,locale}:{manifest:ChapterSpec[];chapters:ChapterBody[];title:(i:number)=>string;locale?:ReadingLocale}){
 const copy=visualCopy(locale);
 return <section className={styles.panel} aria-labelledby="reading-glance">
  <h2 id="reading-glance" className={styles.panelTitle}><Paw size={18}/>{copy.glance}</h2><p className={styles.caption}>{copy.glanceCaption}</p>
  <div className={styles.tableWrap}><table className={styles.table}>
   <thead><tr><th scope="col">{copy.chapterCol}</th><th scope="col">{copy.themeCol}</th><th scope="col">{copy.pointCol}</th></tr></thead>
   <tbody>{chapters.map((chapter,i)=><tr key={manifest[i].id}>
    <td className={styles.num}>{i+1}</td>
    <td><span className={styles.theme}><ThemeIcon theme={manifest[i].theme}/>{copy.themes[manifest[i].theme] || manifest[i].theme}</span></td>
    <td><a href={`#chapter-${manifest[i].id}`}>{title(i)}</a><span className={styles.point}>{chapter.highlights?.[0] || chapter.summary}</span></td>
   </tr>)}</tbody>
  </table></div>
 </section>;
}

export function TimingTimeline({rows,locale,focus=[]}:{rows:TimingRow[];locale?:ReadingLocale;focus?:number[]}){
 const copy=visualCopy(locale);
 const drawn=rows.filter(r=>r.from!==undefined&&r.to!==undefined);
 const min=Math.floor(Math.min(...drawn.map(r=>r.from!))),max=Math.ceil(Math.max(...drawn.map(r=>r.to!)));
 const span=Math.max(1,max-min),now=new Date(),current=now.getFullYear()+now.getMonth()/12;
 const pos=(v:number)=>`${((v-min)/span*100).toFixed(2)}%`;
 return <section className={styles.panel} aria-labelledby="reading-timeline">
  <div className={styles.panelHead}><div><h3 id="reading-timeline" className={styles.panelTitle}><ThemeIcon theme="timing" size={18}/>{copy.timeline}</h3><p className={styles.caption}>{copy.timelineCaption}</p></div>
   <img className={styles.headArt} src={artSrc('timeline')} alt="" width={180} height={120} loading="lazy" decoding="async"/></div>
  {drawn.length>0&&<div className={styles.timeline} aria-hidden="true">
   <div className={styles.axis}><span>{min}</span><span>{max}</span></div>
   {drawn.map(r=><div key={r.id} className={styles.track}><span className={styles.trackLabel}>{chartTerm(r.label,locale)}</span>
    <span className={styles.bar} data-now={r.now || undefined} style={{left:pos(r.from!),width:`calc(${pos(r.to!)} - ${pos(r.from!)})`}}/></div>)}
   {/* After the tracks so the band tints the bars; track labels stay above it. */}
   {focus.filter(y=>y+1>min&&y<max).map(y=><span key={y} className={styles.focusBand} style={{left:pos(Math.max(min,y)),width:`calc(${pos(Math.min(max,y+1))} - ${pos(Math.max(min,y))})`}}/>)}
   {current>=min&&current<=max&&<span className={styles.nowLine} style={{left:pos(current)}}><span>{copy.now}</span></span>}
  </div>}
  {drawn.length>0&&focus.some(y=>y+1>min&&y<max)&&<p className={styles.legend}><span className={styles.legendSwatch}/>{copy.yearFocus}</p>}
  <div className={styles.tableWrap}><table className={`${styles.table} ${styles.periodTable}`}>
   <thead><tr><th scope="col">{copy.periodCol}</th><th scope="col">{copy.rangeCol}</th></tr></thead>
   <tbody>{rows.map(r=><tr key={r.id} data-now={r.now || undefined}><td>{chartTerm(r.label,locale)}{r.now&&<strong className={styles.nowBadge}>{copy.now}</strong>}</td>
    <td>{r.term?`${r.term} 절입`:r.from===undefined?copy.noRange:r.start===r.end?r.start:`${r.start} – ${r.end}`}
     {r.notes?.map(note=><div key={note.label}><strong>{note.label}</strong> {note.value}</div>)}</td></tr>)}</tbody>
  </table></div>
 </section>;
}

export function ElementDistribution({elements,locale}:{elements:ElementRow[];locale?:ReadingLocale}){
 const copy=visualCopy(locale),top=Math.max(1,...elements.map(e=>e.value));
 return <ul className={styles.elements}>{elements.map(e=><li key={e.label}>
  <span className={styles.elementName}><ElementIcon element={e.label}/>{chartTerm(e.label,locale)}</span>
  <span className={styles.elementTrack} role="meter" aria-valuemin={0} aria-valuemax={top} aria-valuenow={e.value} aria-label={copy.elementCount(chartTerm(e.label,locale),e.value)}>
   <span style={{width:`${e.value/top*100}%`,background:elementColor[e.label] || 'var(--yn-gold)'}}/></span>
  <span className={styles.elementValue}>{e.value}</span>
 </li>)}</ul>;
}

export function SajuBoard({pillars,elements,surface,tombs,locale}:{pillars:{label:string;ganji:string;tenGod:string;hidden?:string}[];elements:ElementRow[];surface?:boolean;tombs?:TombEvidence;locale?:ReadingLocale}){
 const copy=visualCopy(locale);
 return <section className={styles.panel} aria-labelledby="reading-saju-board">
  <div className={styles.panelHead}><h3 id="reading-saju-board" className={styles.panelTitle}><ElementIcon element="토" size={20}/>{copy.pillars}</h3>
   <img className={styles.headArt} src={artSrc('balance')} alt="" width={180} height={120} loading="lazy" decoding="async"/></div>
  {pillars.some(p=>p.ganji)&&<div className={styles.tableWrap}><table className={`${styles.table} ${styles.pillars}`}>
   <thead><tr><td/>{pillars.map(p=><th scope="col" key={p.label}>{copy.pillarNames[p.label] || p.label}</th>)}</tr></thead>
   <tbody><tr><th scope="row">{copy.pillarRow}</th>{pillars.map(p=><td key={p.label} className={styles.ganji} lang="zh-Hant">{p.ganji}</td>)}</tr>
    <tr><th scope="row">{copy.tenGodRow}</th>{pillars.map(p=><td key={p.label}>{chartTerm(p.tenGod,locale)}</td>)}</tr>
    {pillars.some(p=>p.hidden)&&<tr><th scope="row">{copy.hiddenRow}</th>{pillars.map(p=><td key={p.label} lang="zh-Hant">{p.hidden}</td>)}</tr>}</tbody>
  </table></div>}
  {elements.length>0&&<><h4 className={styles.subTitle}>{copy.elements}</h4><p className={styles.caption}>{surface?copy.elementsSurfaceCaption:copy.elementsCaption}</p>
   <ElementDistribution elements={elements} locale={locale}/></>}
   <SajuTombEvidence evidence={tombs} locale={locale}/>
 </section>;
}

// The year a question named, so the answer is visibly tied to that year and never to the one before it.
export function YearFocus({rows,expression,locale}:{rows:YearFocusRow[];expression:Expression;locale?:ReadingLocale}){
 const copy=visualCopy(locale),ko=!locale || locale==='ko';
 return <section className={`${styles.panel} ${styles.yearFocus}`} aria-labelledby="reading-year-focus">
  <div className={styles.yearHead}><img className={styles.badge} src={expressionSrc(expression)} alt="" width={64} height={64} loading="lazy" decoding="async"/>
   <div><h3 id="reading-year-focus" className={styles.panelTitle}><Paw size={18}/>{copy.yearFocus}</h3><p className={styles.caption}>{copy.yearFocusCaption}</p></div></div>
  <ul className={styles.years}>{rows.map(r=><li key={r.year} data-current={r.offset===0 || undefined}>
   <span className={styles.yearRel}>{copy.relative(r.offset)}</span>
   <span className={styles.yearName}><strong>{copy.yearLabel(r.year)}</strong><span className={styles.yearGanji} lang="zh-Hant">{r.stem}{r.branch}</span>{ko&&<span className={styles.yearReading}>{r.reading}</span>}</span>
   <span className={styles.chips}>{[r.stem,r.branch].map((ch,i)=><span key={i} className={styles.chip} style={{borderColor:elementColor[r.elements[i]]}}>
    <ElementIcon element={r.elements[i]} size={16}/><span lang="zh-Hant">{ch}</span>{chartTerm(r.elements[i],locale)}</span>)}</span>
  </li>)}</ul>
 </section>;
}

export function KeyPoints({items,locale}:{items:string[];locale?:ReadingLocale}){
 return <aside className={styles.keyPoints} aria-label={visualCopy(locale).keyPoints}><h3 className={styles.keyTitle}><Paw size={16}/>{visualCopy(locale).keyPoints}</h3>
  <ul>{items.map((t,i)=><li key={i}><Paw size={12} className={styles.bullet}/>{t}</li>)}</ul></aside>;
}

export function AnswerTable({rows,label}:{rows:[string,string][];label:string}){
 return <div className={styles.tableWrap}><table className={`${styles.table} ${styles.answer}`} aria-label={label}>
  <tbody>{rows.map(([head,text])=><tr key={head}><th scope="row">{head}</th><td>{text}</td></tr>)}</tbody>
 </table></div>;
}

export function MascotBubble({expression,text,locale}:{expression:Expression;text:string;locale?:ReadingLocale}){
 return <figure className={styles.bubble}><img className={styles.badge} src={expressionSrc(expression)} alt="" width={64} height={64} loading="lazy" decoding="async"/>
  <blockquote><span className={styles.says}>{visualCopy(locale).says}</span>{text}</blockquote></figure>;
}

export function Interlude({art}:{art:Art}){
 return <figure className={styles.interlude} aria-hidden="true"><img src={artSrc(art)} alt="" width={720} height={480} loading="lazy" decoding="async"/><Divider className={styles.divider}/></figure>;
}

export function SceneArt({art}:{art:Scene}){
 return <figure className={styles.scene} aria-hidden="true"><img src={sceneSrc(art)} alt="" width={960} height={640} loading="lazy" decoding="async"/></figure>;
}

// 장 머리 "이 장의 계산 근거" 칩(B3). 값은 구매 때 저장된 계산 스냅숏에서 고른다(_lib/chapter-evidence.ts). 칩이 없으면 그리지 않는다.
// 한국어 책에서만 쓴다 — 칩 머리말과 체계 이름은 아직 한국어 문구뿐이다.
export function ChapterEvidence({chips,showSystem=true}:{chips:EvidenceChip[];showSystem?:boolean}){
 if(!chips.length)return null;
 return <div className={styles.evidence} data-chapter-evidence>
  <span className={styles.evidenceLabel}>이 장의 계산 근거</span>
  <ul aria-label="이 장의 계산 근거">{chips.map(chip=><li key={`${chip.domain}-${chip.label}`}>
   {showSystem&&<b>{localizedSystem(chip.domain,'ko')}</b>}<span>{chip.label}</span> <strong lang={chip.domain==='saju'?'zh-Hant':undefined}>{chip.value}</strong>
  </li>)}</ul>
 </div>;
}

export interface SystemConclusionRow {domain:string;chapterId:string;title:string;point:string;chips:EvidenceChip[];timing?:string}
// 체계 비교 장 머리의 "체계별로 본 요지" 표(B3). 행마다 그 체계 장의 저장된 요지와 계산 근거, 시기 계산 여부를 나란히 둔다.
// 요지는 저장된 장의 첫 핵심 정리(없으면 요약) 그대로이며 본문에서 수치를 뽑아내지 않는다. 행이 둘 미만이면 그리지 않는다.
export function SystemConclusions({rows}:{rows:SystemConclusionRow[]}){
 if(rows.length<2)return null;
 return <section className={styles.panel} aria-labelledby="reading-system-conclusions" data-system-conclusions>
  <h3 id="reading-system-conclusions" className={styles.panelTitle}><Paw size={18}/>체계별로 본 요지</h3>
  <p className={styles.caption}>체계마다 따로 읽은 장의 요지를 구매 당시 저장된 계산 근거와 나란히 놓았어. 요지를 누르면 그 장으로 가.</p>
  <div className={styles.tableWrap}><table className={`${styles.table} ${styles.systemTable}`}>
   <thead><tr><th scope="col">체계</th><th scope="col">계산 근거</th><th scope="col">요지</th></tr></thead>
   <tbody>{rows.map(row=><tr key={row.domain}>
    <th scope="row"><span className={styles.systemName}>{localizedSystem(row.domain,'ko')}</span>
     {row.timing&&<span className={styles.systemTiming} data-timing={row.timing==='계산 있음'?'yes':'no'}>{row.timing==='계산 있음'?'● 시기 계산 있음':'– 시기 해당 계산 없음'}</span>}</th>
    <td data-label="계산 근거">{row.chips.length?<ul className={styles.systemChips}>{row.chips.map(chip=><li key={chip.label}>{chip.label} <strong lang={chip.domain==='saju'?'zh-Hant':undefined}>{chip.value}</strong></li>)}</ul>:<span className={styles.systemNone}>저장된 계산 값 없음</span>}</td>
    <td data-label="요지"><a href={`#chapter-${row.chapterId}`}>{row.title}</a><span className={styles.systemPoint}>{row.point}</span></td>
   </tr>)}</tbody>
  </table></div>
 </section>;
}
