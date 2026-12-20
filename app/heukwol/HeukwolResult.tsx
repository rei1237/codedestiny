'use client';
import {useState} from 'react';
import Image from 'next/image';
import {readDestinyProfileAccountId} from '@/app/_lib/profile-card-storage';
import RemedyCaseCards from '@/components/fortune/remedy/RemedyCaseCards';
import type {HeukwolChapter,HeukwolMonth,HeukwolReport} from './types';
import HeukwolV3Result from './v3/HeukwolV3Result';
import {isHeukwolV3Report} from './v3/model';
import styles from './heukwol.module.css';
import { readingCover, readingParagraphs, voices } from './reading-art';
const labels:Record<string,string>={huaLu:'화록 · 활용할 자원',huaQuan:'화권 · 책임과 실행',huaKe:'화과 · 조력과 정리',huaJi:'화기 · 막힘을 점검'};
function VoiceHeading({voice}:{voice:keyof typeof voices}) {
 const item=voices[voice];
 return <header className={styles.voiceHeading}><Image className={styles.voicePortrait} src={item.src} alt="" width={80} height={80} sizes="80px"/><div><h3>{item.name}</h3><p>{item.role}</p></div></header>;
}
function ReadingPassage({text}:{text:string}) {
 return <>{readingParagraphs(text).map((paragraph,index)=><p key={index}>
  {paragraph.split(/(\*\*[^*\n]+\*\*)/g).map((part,i)=>part.startsWith('**')&&part.endsWith('**')?<strong key={i}>{part.slice(2,-2)}</strong>:part.replace(/^(\s*)\*\s+/gm,'$1• '))}
 </p>)}</>;
}
// 이전 저장본에 일부 계산 자료가 없어도, 남아 있는 장은 그대로 읽을 수 있게 한다.
function readableMonth(item:HeukwolMonth) {
 return Number.isInteger(item?.month) && item.month>=1 && item.month<=12
  && Array.isArray(item.domains) && item.domains.length>0
  && item.domains.every(d=>Number.isFinite(d?.sajuPriority)&&Array.isArray(d.ziweiCautions))
  && Array.isArray(item.saju) && item.saju.every(s=>Array.isArray(s?.tensions)&&Array.isArray(s.supports))
  && Array.isArray(item.ziwei) && item.ziwei.every(s=>Array.isArray(s?.marks)&&s.marks.every(mark=>Array.isArray(mark?.palaces)));
}
function hasSeparateText(c:HeukwolChapter) {
 // content는 보통 세 화자의 본문과 점검 목록을 합친 문자열이다. 같은 내용을 두 번 표시하지 않는다.
 const parts=[c.warning,c.interpretation,c.strategy,...(c.checkpoints??[])].filter(Boolean);
 return Boolean(c.content?.trim()) && !parts.includes(c.content) && parts.join('\n\n')!==c.content;
}
// 3판 저장본만 새 화면으로 그린다. 2판·1판은 아래 이전 화면 그대로(구매 결과 보존).
export default function HeukwolResult({report,isCurrent=()=>true}:{report:HeukwolReport;isCurrent?:()=>boolean}){
 return isHeukwolV3Report(report)?<HeukwolV3Result report={report} isCurrent={isCurrent}/>:<HeukwolLegacyResult report={report} isCurrent={isCurrent}/>;
}
function HeukwolLegacyResult({report,isCurrent}:{report:HeukwolReport;isCurrent:()=>boolean}){
 const [month,setMonth]=useState(1),[pdfBusy,setPdfBusy]=useState(false),[message,setMessage]=useState('');
 const months=Array.isArray(report.analysis?.months)?report.analysis.months.filter(readableMonth):[];
 const m=months.find(item=>item.month===month)??months[0];
 const fullYear=new Set(months.map(item=>item.month)).size===12;
 const canExport=fullYear && Boolean(report.title && report.year && report.question && report.analysis.method && report.analysis.limitation)
  && report.chapters.length>0 && report.chapters.every(c=>c.title&&c.warning&&c.interpretation&&c.strategy);
 const priority=(item:HeukwolMonth)=>Math.max(...item.domains.map(d=>d.sajuPriority));
 const firstMonths=[...months].sort((a,b)=>priority(b)-priority(a)||a.month-b.month).slice(0,3);
 async function pdf(){const account=readDestinyProfileAccountId();const current=()=>isCurrent()&&account===readDestinyProfileAccountId();setPdfBusy(true);setMessage('');try{const {exportHeukwolPdf}=await import('./pdf');await exportHeukwolPdf(report,current);}catch{if(current())setMessage('PDF를 준비하지 못했어요. 잠시 후 다시 저장해 주세요.');}finally{setPdfBusy(false);}}
 return <section className={styles.result} aria-label="저장된 흑월 리포트">
  <header className={styles.bookCover}>
   <Image src={readingCover} alt="" width={1040} height={540} sizes="(max-width: 680px) 100vw, 680px" priority/>
   <div><p>{report.year?`${report.year}년 `:null}개인 상담서 · {report.chapters.length}장</p><h1>{report.title||'흑월의 경고'}</h1></div>
  </header>
  {report.question&&<blockquote className={styles.consultQuestion}><span>나의 상담 질문</span><p>{report.question}</p></blockquote>}
  <p>{Number.isFinite(report.totalChars)&&<>본문 {report.totalChars.toLocaleString()}자 · </>}{report.chapters.length}장 · <a href="/records/">내 보관함에서 다시 보기</a></p>
  {canExport?<><button type="button" className={styles.primary} disabled={pdfBusy} onClick={pdf}>{pdfBusy?'PDF 준비 중':'전체 리포트 PDF 저장하기'}</button><p role="status">{message}</p></>
   :<p>저장된 자료가 일부 빠져 있어 전체 리포트를 PDF로 저장할 수 없어요.</p>}
  {!fullYear&&<p>{m?'자료가 남아 있는 달만 볼 수 있어요.':'저장된 월별 자료가 없어 월별 분석을 표시할 수 없어요.'}</p>}
  {m&&<details className={styles.readerTools}><summary>월별 계산 근거와 대응 살펴보기</summary><p>월을 선택하면 실제 계산 구간과 점검할 행동이 펼쳐져요. 숫자는 사주 신호의 점검 우선순위이며 사건 발생 확률이 아니에요.</p>
  {fullYear&&<aside className={styles.overview}><h3>올해 먼저 점검할 달</h3><p>{firstMonths.map(item=>`${item.month}월`).join(' · ')}</p><small>같은 해의 사주 신호를 비교한 순서예요. 같은 점수의 달은 달력 순으로 표시합니다. 자미두수의 근거는 아래에서 따로 확인해요.</small></aside>}
  <div className={styles.months} role="group" aria-label="월 선택">{months.map(item=><button key={item.month} aria-pressed={m.month===item.month} onClick={()=>setMonth(item.month)}>{item.month}월<span>점검 {Math.max(...item.domains.map(d=>d.sajuPriority))}</span></button>)}</div>
  <section aria-label={`${m.month}월 분석`}><h2>{m.month}월의 점검과 대응</h2><p>{m.start} ~ {m.end} · 한국 표준시, 종료 시각 제외</p>
  {(fullYear||report.chapters.some(c=>c.key===`month-${m.month}`))&&<a className={styles.monthReading} href={`#chapter-month-${m.month}`}>{m.month}월 연이의 해석과 네오의 대응 읽기</a>}
  {m.domains.map(d=><article className={styles.domain} key={d.id}><h3>{d.title}</h3><p>사주 점검 우선순위 <strong>{d.sajuPriority}</strong> · 자미두수 {d.ziweiCautions.length?'화기 대조 근거 있음':'이 구간의 해당 궁 화기 대조 없음'}</p><p>{d.sign}</p><p><b>먼저 할 일</b> {d.action}</p><p><b>판단을 바꿀 조건</b> {d.change}</p></article>)}
  <details className={styles.evidence}><summary>사주·자미두수 계산 근거 보기</summary><h3>사주 · 절입 구간</h3>{m.saju.map(s=><p key={s.id}>{s.start} ~ {s.end}<br/>{s.pillar} · {s.tenGod}<br/>{s.tensions.map(t=>t.label).join(' · ')||'뚜렷한 충형파해 신호 없음'}<br/>함께 볼 신호: {s.supports.map(t=>t.label).join(' · ')||'별도 합 신호 없음'}</p>)}<h3>자미두수 · 음력 유월 사화와 원국의 별 위치</h3>{m.ziwei.map(s=><div key={s.id}><p>{s.start} ~ {s.end} · 음력 {s.leap?'윤':''}{s.lunarMonth}월</p><ul>{s.marks.map(mark=><li key={mark.type}>{labels[mark.type]}: {mark.star} — {mark.palaces.join('·')}</li>)}</ul></div>)}<p>{report.analysis.method}</p></details>
  </section></details>}
  <details id="report-contents" className={styles.readerTools}><summary>상담서 차례 · {report.chapters.length}장</summary><nav className={styles.contents} aria-label="리포트 차례">{report.chapters.map(c=><a key={c.key} href={`#chapter-${c.key}`}>{c.title}</a>)}</nav></details>
  {report.chapters.map((c,index)=><article key={c.key} id={`chapter-${c.key}`} className={styles.chapter}>
   <p className={styles.eyebrow}>{index+1} / {report.chapters.length}장</p><h2>{c.title}</h2>
   {c.warning&&<div className={styles.forewarning}><VoiceHeading voice="heukwol"/><ReadingPassage text={c.warning}/></div>}
   {c.interpretation&&<div className={styles.readingVoice}><VoiceHeading voice="yeoni"/><ReadingPassage text={c.interpretation}/></div>}
   {c.strategy&&<div className={styles.readingVoice} data-voice="neo"><VoiceHeading voice="neo"/><ReadingPassage text={c.strategy}/></div>}
   {!canExport&&hasSeparateText(c)&&<ReadingPassage text={c.content}/>}
   {c.checkpoints?.length?<aside className={styles.actionList}><h3>실천 점검</h3><ul>{c.checkpoints.map((line,i)=><li key={i}>{line}</li>)}</ul></aside>:null}
   <nav className={styles.chapterLinks} aria-label={`${c.title} 읽기 이동`}><a href="#report-contents">차례로</a>{report.chapters[index+1]&&<a href={`#chapter-${report.chapters[index+1].key}`}>다음 장으로</a>}</nav>
  </article>)}
  {/* 액땜 카드는 마지막 장 뒤에 한 번만 둔다. 장 본문 서식(.chapter p·h3)이 카드 글자에 번지지 않게 article 밖 칸에 두고, 저장된 remedyCases 가 없거나 그리다 실패하면 빈 칸은 :empty 로 숨는다. */}
  {report.chapters.length?<div className={styles.remedySlot}><RemedyCaseCards remedyCases={report.remedyCases} narrator="neo" theme="light" headingLevel={3}/></div>:null}
  {report.analysis?.limitation&&<p>{report.analysis.limitation}</p>}{Array.isArray(report.analysis?.uncertainty)&&report.analysis.uncertainty.map(line=><p key={line}>{line}</p>)}<a href="/records/">내 보관함</a>
 </section>;
}
