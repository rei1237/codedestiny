'use client';
import MoonReadingSize from "@/app/components/MoonReadingSize";
import { Fragment, useState } from 'react';
import { NEO_EDUCATION_REPORT_CHAPTERS_V3, NEO_EDUCATION_REFERENCE_LABELS } from '@/lib/neo-education/report.mjs';
import { isNeoEducationCounselReport, neoEducationPdfInput, neoEducationReportView } from '@/lib/neo-education/report-view.mjs';
import ActionPlanBlock from '@/components/fortune/ActionPlanBlock';
import type { NeoBlock, NeoReport } from './report-types';
import styles from './neo.module.css';
import { useImageAlt } from '@/lib/i18n/useImageAlt';

// 2026-12-15 version pin: a report saved before v4 (schemaVersion 2·3) renders exactly as it was sold — eleven chapters,
// basis badges and the limitations block (LegacyReportBook below is unchanged). A v4 report renders as a counsellor's
// reading: eleven chapters with the child's nature first, tables for the yearly flow and the practice plan, one AI line,
// no disclaimer block.

const labels: Record<string, string> = { traditional: '전통 명리학적 해석', 'child-observation': '아이가 표현한 관심사', 'parent-observation': '부모의 관찰', 'parent-concern': '부모가 궁금한 내용', 'general-guidance': '일반적인 학습·진로 정보' };
const allChapters = NEO_EDUCATION_REPORT_CHAPTERS_V3 as unknown as { id: string; title: string; fields: string[] }[];
// Saved v2 reports predate the Zi Wei, fit and flow chapters; show only chapters the stored report contains.
const chaptersOf = (report: NeoReport) => allChapters.filter(c => c.fields.some(field => Array.isArray(report[field as keyof NeoReport])));
const referenceLabel = (id: string) => (NEO_EDUCATION_REFERENCE_LABELS as Record<string, string>)[id] || '서버에서 확인한 해석 근거';
function paragraphBlocks(report: NeoReport, fields: string[]): NeoBlock[] {
  return fields.flatMap(field => { const value = report[field as keyof NeoReport]; return Array.isArray(value) ? value.filter((v): v is NeoBlock => typeof v === 'object' && v !== null && 'content' in v) : []; });
}
function chapterText(report: NeoReport, fields: string[]) {
  if (fields.includes('careerCandidates')) return report.careerCandidates.map(c => `${c.title}\n${c.reason}\n관련 과목: ${c.subjects.join(', ')}\n전공: ${c.majors.join(', ')}\n${report.majorReferences.find(m => m.candidateId === c.id)?.note || ''}\n업무: ${c.work}\n연습: ${c.practice}\n체험: ${c.ageActivity}\n대안: ${c.alternative}`).join('\n\n');
  if (fields.includes('annualFortuneThemes')) return report.annualFortuneThemes.map(t => `${t.year} · ${t.theme}\n${labels[t.basis]}\n실천: ${t.action}\n${t.caution}`).join('\n\n');
  return paragraphBlocks(report, fields).map(b => `${labels[b.basis] || '탐색 정보'}\n${b.content}`).join('\n\n');
}

const countWords = ['', '하나의', '두 개의', '세 개의', '네 개의', '다섯 개의', '여섯 개의', '일곱 개의', '여덟 개의', '아홉 개의', '열 개의', '열한 개의', '열두 개의'];
const pdfSavedMessage = '이 기기에 PDF를 저장했어요. 자녀의 개인화 내용이 포함될 수 있으니 보관과 공유에 주의해 주세요.';
const pdfFailedMessage = 'PDF를 저장하지 못했어요. 화면에서 계속 읽거나 잠시 후 다시 시도해 주세요.';

export default function NeoReportBook({ report, sample = false }: { report: NeoReport; sample?: boolean }) {
  return isNeoEducationCounselReport(report) ? <CounselReportBook report={report} sample={sample} /> : <LegacyReportBook report={report} sample={sample} />;
}

function CounselReportBook({ report, sample: sampleProp = false }: { report: NeoReport; sample?: boolean }) {
  const imgAlt = useImageAlt();
  const sample = sampleProp || report.isExample === true;
  const chapters = neoEducationReportView(report);
  const [pdfBusy, setPdfBusy] = useState(false), [pdfMessage, setPdfMessage] = useState('');
  const prefix = sampleProp ? 'sample-' : 'report-';
  async function download() {
    setPdfBusy(true); setPdfMessage('');
    try {
      const { exportConsultationBookPdf } = await import('@/lib/pdf/export-consultation-book-pdf');
      const { chapters: pdfChapters, appendix } = neoEducationPdfInput(report);
      await exportConsultationBookPdf({ title: '우리 아이의 별빛 성장 기록', productLabel: '네오의 별빛 진로 지도 · AI 생성 상담', byline: '네오 · 가상 명리학 안내 캐릭터', coverArtSrc: '/images/neo-education/cover-800.webp', fileName: 'neo-growth-guide.pdf',
        chapters: pdfChapters, appendix: appendix as Parameters<typeof exportConsultationBookPdf>[0]['appendix'] });
      setPdfMessage(pdfSavedMessage);
    } catch { setPdfMessage(pdfFailedMessage); }
    finally { setPdfBusy(false); }
  }
  return <article className={styles.book} aria-label={sample ? '진로 상담 예시' : '저장된 진로 상담'}>
    <div className={styles.bookOpening}><div className={styles.cover}><img src="/images/neo-education/cover-480.webp" srcSet="/images/neo-education/cover-480.webp 480w, /images/neo-education/cover-800.webp 800w" sizes="(max-width: 640px) 82vw, 360px" width="800" height="1000" alt={imgAlt('neoReportCover', '네오와 황금빛 별자리로 장식한 성장 기록 표지')} loading="lazy" /><div><p>NEO’S PREMIUM REPORT</p><h2>우리 아이의<br />별빛 성장 기록</h2><p>자녀 학업운 및 진로 상담</p></div></div>
      <div className={styles.contents}><p className={styles.eyebrow}>{sample ? 'GENERAL EXAMPLE · 일반 예시' : 'YOUR FAMILY’S GUIDEBOOK'}</p><h2>한 아이를 이해하는<br />{countWords[chapters.length] || chapters.length + '개의'} 시선</h2><p>{sample ? '실제 자녀의 정보나 명식을 사용하지 않은 구성 예시입니다.' : '네오가 아이의 사주를 직접 풀어 드린 상담이에요. 필요할 때마다 다시 펼쳐 보세요.'}</p><nav aria-label="상담 목차">{chapters.map((chapter, index) => <a href={`#${prefix}${chapter.id}`} key={chapter.id}><span>{String(index + 1).padStart(2, '0')}</span>{chapter.title}<span aria-hidden="true">↗</span></a>)}</nav><p className={styles.small}>AI가 작성한 상담 결과예요.</p>{!sample && <button className={styles.secondary} disabled={pdfBusy} onClick={() => void download()}>{pdfBusy ? 'PDF를 준비하고 있어요' : 'PDF 저장하기'}</button>}<p role="status">{pdfMessage}</p></div>
    </div>
    <div className={styles.paper} data-moon-theme="paper" data-moon-reader={sample ? undefined : 'education'}>
      {!sample && <div data-moon-tools data-pdf-skip="true"><MoonReadingSize /></div>}
      {chapters.map((chapter, index) => <details key={chapter.id} id={`${prefix}${chapter.id}`} className={styles.chapter} open={index === 0}>
      <summary><span className={styles.chapterNumber}>{String(index + 1).padStart(2, '0')}</span><h3 data-moon-title>{chapter.title}</h3><span className={styles.chapterToggle} aria-hidden="true">＋</span></summary>
      <div className={styles.chapterBody}>{chapter.sections.map((section, i) => <Fragment key={`${section.field}-${i}`}>
        {section.title && <h4 className={styles.sectionTitle}>{section.title}</h4>}
        {section.kind === 'paragraphs' && <div className={styles.counsel}>{section.paragraphs.map((text, j) => <p data-moon-text key={j}>{text}</p>)}</div>}
        {section.kind === 'careers' && <div className={styles.careerGrid}>{section.careers.map(candidate => <section className={styles.career} key={candidate.id}><span className={styles.basis}>{candidate.badge}</span><h4>{candidate.title}</h4><p>{candidate.reason}</p><dl><dt>과목과 전공</dt><dd>{candidate.subjects.join(' · ')}<br />{candidate.majors.join(' · ')}</dd><dt>어떤 일을 하나요</dt><dd>{candidate.work}</dd><dt>지금 해볼 활동</dt><dd>{candidate.practice}</dd><dt>흥미가 없다면</dt><dd>{candidate.alternative}</dd></dl><div className={styles.sources}>{candidate.sources.map(source => <a href={source.url} target="_blank" rel="noopener noreferrer" key={source.id}>{source.title} ↗</a>)}</div></section>)}</div>}
        {section.kind === 'careers' && section.tip && <p className={styles.careerTip}>{section.tip}</p>}
        {section.kind === 'careers' && section.note && <p className={styles.small}>{section.note}</p>}
        {section.kind === 'plan' && <div className={styles.planTable}><ActionPlanBlock data={section.data} labels={section.labels} /></div>}
      </Fragment>)}
        {chapter.basis.length > 0 && <p className={styles.chapterBasis}>이 장의 근거 · {chapter.basis.join(' · ')}</p>}
      </div></details>)}
    </div>
  </article>;
}

function LegacyReportBook({ report, sample: sampleProp = false }: { report: NeoReport; sample?: boolean }) {
  const imgAlt = useImageAlt();
  const sample = sampleProp || report.isExample === true;
  const chapters = chaptersOf(report);
  const [pdfBusy, setPdfBusy] = useState(false), [pdfMessage, setPdfMessage] = useState('');
  const prefix = sampleProp ? 'sample-' : 'report-';
  async function download() {
    setPdfBusy(true); setPdfMessage('');
    try {
      const { exportConsultationBookPdf } = await import('@/lib/pdf/export-consultation-book-pdf');
      await exportConsultationBookPdf({ title: '우리 아이의 별빛 성장 기록', productLabel: '네오의 별빛 진로 지도 · AI 생성 콘텐츠', byline: '네오 · 가상 명리학 안내 캐릭터', coverArtSrc: '/images/neo-education/cover-800.webp', fileName: 'neo-growth-guide.pdf',
        chapters: [...chapters.map(c => ({ title: c.title, body: chapterText(report, c.fields), speaker: '네오' })),
          { title: '해석의 범위와 공식 정보', body: [...report.limitations, 'AI 생성 콘텐츠이며 검사·진단·성적 및 합격 예측을 대신하지 않습니다.', ...report.sourceReferences.map(s => `${s.title} · ${s.publisher}\n${s.url}`)].join('\n\n') }] });
      setPdfMessage('이 기기에 PDF를 저장했어요. 자녀의 개인화 내용이 포함될 수 있으니 보관과 공유에 주의해 주세요.');
    } catch { setPdfMessage('PDF를 저장하지 못했어요. 화면에서 계속 읽거나 잠시 후 다시 시도해 주세요.'); }
    finally { setPdfBusy(false); }
  }
  return <article className={styles.book} aria-label={sample ? '일반 성장 가이드 예시' : '저장된 성장 가이드북'}>
    <div className={styles.bookOpening}><div className={styles.cover}><img src="/images/neo-education/cover-480.webp" srcSet="/images/neo-education/cover-480.webp 480w, /images/neo-education/cover-800.webp 800w" sizes="(max-width: 640px) 82vw, 360px" width="800" height="1000" alt={imgAlt('neoReportCover', '네오와 황금빛 별자리로 장식한 성장 기록 표지')} loading="lazy" /><div><p>NEO’S PREMIUM REPORT</p><h2>우리 아이의<br />별빛 성장 기록</h2><p>자녀 학업운 및 진로 큐레이션</p></div></div>
      <div className={styles.contents}><p className={styles.eyebrow}>{sample ? 'GENERAL EXAMPLE · 일반 예시' : 'YOUR FAMILY’S GUIDEBOOK'}</p><h2>한 아이를 이해하는<br />{countWords[chapters.length] || chapters.length + '개의'} 시선</h2><p>{sample ? '실제 자녀의 정보나 명식을 사용하지 않은 구성 예시입니다.' : '관찰하고, 함께 시도하고, 아이의 반응에 따라 다시 펼쳐 보세요.'}</p><nav aria-label="리포트 목차">{chapters.map((chapter, index) => <a href={`#${prefix}${chapter.id}`} key={chapter.id}><span>{String(index + 1).padStart(2, '0')}</span>{chapter.title}<span aria-hidden="true">↗</span></a>)}</nav><p className={styles.small}>AI 생성 콘텐츠 · 전통 명리 해석과 일반 학습 정보는 구분해 읽어 주세요.</p>{!sample && <button className={styles.secondary} disabled={pdfBusy} onClick={() => void download()}>{pdfBusy ? 'PDF를 준비하고 있어요' : 'PDF 저장하기'}</button>}<p role="status">{pdfMessage}</p></div>
    </div>
    <div className={styles.paper} data-moon-theme="paper" data-moon-reader={sample ? undefined : 'education'}>
      {!sample && <div data-moon-tools data-pdf-skip="true"><MoonReadingSize /></div>}
      {chapters.map((chapter, index) => <details key={chapter.id} id={`${prefix}${chapter.id}`} className={styles.chapter} open={index === 0}>
      <summary><span className={styles.chapterNumber}>{String(index + 1).padStart(2, '0')}</span><h3 data-moon-title>{chapter.title}</h3><span className={styles.chapterToggle} aria-hidden="true">＋</span></summary>
      <div className={styles.chapterBody}>{paragraphBlocks(report, chapter.fields).map((block, i) => <section className={styles.block} key={i}><span className={styles.basis}>{labels[block.basis] || '탐색 정보'}</span><p data-moon-text>{block.content}</p>{block.basis === 'traditional' && <small>근거: {block.references.map(referenceLabel).join(' · ')}</small>}</section>)}
        {chapter.id === 'future' && <><p className={styles.small}>분야의 순서는 적성 순위가 아닙니다. 관심이 없으면 다른 활동으로 바꾸어도 괜찮습니다.</p><div className={styles.careerGrid}>{report.careerCandidates.map(candidate => <section className={styles.career} key={candidate.id}><span className={styles.basis}>{candidate.selectionBasis === 'child-interest' ? '아이가 표현한 관심과 연결' : '폭넓은 탐색을 위한 예시'}</span><h4>{candidate.title}</h4><p>{candidate.reason}</p><dl><dt>과목과 전공</dt><dd>{candidate.subjects.join(' · ')}<br />{candidate.majors.join(' · ')}</dd><dd className={styles.small}>{report.majorReferences.find(m => m.candidateId === candidate.id)?.note}</dd><dt>어떤 일을 하나요</dt><dd>{candidate.work}</dd><dt>지식과 연습</dt><dd>{candidate.practice}</dd><dt>지금 해볼 활동</dt><dd>{candidate.ageActivity}</dd><dt>흥미가 없다면</dt><dd>{candidate.alternative}</dd></dl><div className={styles.sources}>{candidate.sourceIds.map(id => { const source = report.sourceReferences.find(s => s.id === id); return source ? <a href={source.url} target="_blank" rel="noopener noreferrer" key={id}>{source.title} ↗</a> : null; })}</div></section>)}</div></>}
        {chapter.id === 'seasons' && <ol className={styles.timeline}>{report.annualFortuneThemes.map(theme => <li key={theme.year}><span>{theme.year}</span><div><span className={styles.basis}>{labels[theme.basis]}</span><h4>{theme.theme}</h4><p><strong>실천 전략</strong> · {theme.action}</p><p className={styles.small}>{theme.caution}</p></div></li>)}</ol>}
      </div></details>)}
      <section className={styles.limitations}><h3>해석의 범위와 참고 자료</h3>{report.limitations.map((item, i) => <p key={i}>{item}</p>)}<div className={styles.sources}>{report.sourceReferences.map(source => <a href={source.url} target="_blank" rel="noopener noreferrer" key={source.id}>{source.title} · {source.publisher} ↗</a>)}</div></section>
    </div>
  </article>;
}
