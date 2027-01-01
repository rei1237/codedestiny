'use client';
// 흑월 3판·4판(deliveryPlanVersion 3·4) 저장본 화면. 4판은 실천표와 AI 생성 한 줄만 다르다. 저장된 원본만 그린다 — 요청·결제·차감·생성을 하지 않는다.
// 2판·1판은 ../HeukwolResult 의 이전 화면이 그대로 그린다(구매 결과 보존).
import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import ChapterReaderDock from '@/components/fortune/reader/ChapterReaderDock';
import RemedyCaseCards from '@/components/fortune/remedy/RemedyCaseCards';
import ActionPlanBlock from '@/components/fortune/ActionPlanBlock';
import { readDestinyProfileAccountId } from '@/app/_lib/profile-card-storage';
import type { HeukwolV3Analysis, HeukwolV3Chapter, HeukwolV3Report } from '../types';
import { blackMoonAvatar, readingParagraphs, voices } from '../reading-art';
import {
  HEUKWOL_AI_LINE, PART_LABELS, PRACTICE_LABELS, STRATEGY_CELLS, chapterMonth, isHeukwolV4Report, chapterPart, cleanTerms, decadeTimeline, heatmapRows, monthEvidenceCards, monthHeader, relationLabels, verdictModel,
  type MonthHeader,
} from './model';
import styles from './heukwol-v3.module.css';

const ROOT_ID = 'heukwol-v3-document';
const POSITION_KEY = 'cd.heukwol.readingPosition.v1';
const CHECK_KEY = 'cd.heukwol.checkpoints.v1';
const FALLBACK_NOTE = '이 장은 문장 생성이 끝나지 않아 저장된 계산 근거로만 정리했어요. 근거와 대응은 다른 장과 같은 기준이에요.';

function readStore(key: string): Record<string, unknown> {
  try { const raw = window.localStorage.getItem(key); const value = raw ? JSON.parse(raw) : null; return value && typeof value === 'object' ? value : {}; } catch { return {}; }
}
function writeStore(key: string, id: string, value: unknown) {
  try { const all = readStore(key); all[id] = value; window.localStorage.setItem(key, JSON.stringify(all)); } catch { /* 저장소가 막혀도 읽기는 그대로 */ }
}

function Passage({ text }: { text: string }) {
  return <>{readingParagraphs(cleanTerms(text)).map((p, i) => <p key={i} data-moon-text>{p.split(/(\*\*[^*\n]+\*\*)/g).map((part, j) => part.startsWith('**') && part.endsWith('**') ? <strong key={j}>{part.slice(2, -2)}</strong> : part)}</p>)}</>;
}

function Voice({ voice }: { voice: 'yeoni' | 'neo' }) {
  const item = voices[voice];
  return <header className={styles.voice}><Image className={styles.portrait} src={item.src} alt={voice === 'yeoni' ? '연이' : '네오'} width={56} height={56} sizes="56px" /><div><h3>{item.name}</h3><p>{item.role}</p></div></header>;
}

function MonthBand({ header }: { header: MonthHeader }) {
  return <div className={styles.monthHead} data-level={header.level}>
    <p className={styles.monthBadge}><span>{header.month}월</span><strong>{header.grade}</strong></p>
    <p className={styles.period}>{header.period} · 한국 표준시</p>
    <div className={styles.bar} role="img" aria-label={[...header.alerts.map(a => `${a.title} ${a.grade} ${a.period}`), header.breather ? `숨 돌릴 틈 ${header.breather.period}` : ''].filter(Boolean).join(', ') || '두드러진 경보 구간 없음'}>
      {header.breather?.span && <span className={styles.breather} style={{ left: `${header.breather.span.left}%`, width: `${header.breather.span.width}%` }} />}
      {/* 겹치는 구간은 높은 등급이 위에 보이도록 낮은 등급부터 칠한다. */}{[...header.alerts].sort((x, y) => x.level - y.level).map(a => a.span && <span key={a.id} className={styles.alertSpan} data-level={a.level} style={{ left: `${a.span.left}%`, width: `${a.span.width}%` }} />)}
    </div>
    <ul className={styles.alertList}>
      {header.alerts.map(a => <li key={a.id} data-level={a.level}><b>{a.title} {a.grade}</b> {a.period} · {a.system}</li>)}
      {header.breather && <li data-level="breather"><b>숨 돌릴 틈</b> {header.breather.period}</li>}
    </ul>
    {header.domains.length > 0 && <p className={styles.chips} aria-label="이달 살펴볼 영역">{header.domains.map(d => <span key={d.id} data-level={d.level}>{d.title} {d.grade}{d.cross ? ' · 교차' : ''}</span>)}</p>}
  </div>;
}

/** 장 하나. 생성 중 미리보기(analysis 없음)와 완성본이 같이 쓴다. */
export function HeukwolV3ChapterView({ chapter, total, analysis, checked, onCheck, next }: {
  chapter: HeukwolV3Chapter; total: number; analysis?: HeukwolV3Analysis; checked?: Record<string, boolean>; onCheck?: (id: string, value: boolean) => void; next?: HeukwolV3Chapter;
}) {
  const month = chapterMonth(chapter), part = chapterPart(chapter);
  const header = month && analysis ? monthHeader(analysis.monthsV3?.find(m => m.month === month)) : null;
  const plan = chapter.strategyPlan;
  return <article id={`chapter-${chapter.key}`} className={styles.chapter} data-part={part} data-moon-page>
    <p className={styles.kicker}>{chapter.no || ''} / {total}장{PART_LABELS[part] ? ` · ${PART_LABELS[part]}` : ''}</p>
    <h2 data-moon-title>{cleanTerms(chapter.title)}</h2>
    {chapter.fallback && <p className={styles.fallback}><span>근거 기반 요약</span>{FALLBACK_NOTE}</p>}
    {header && <MonthBand header={header} />}
    <figure className={styles.darkQuote}>
      <Image className={styles.moon} src={blackMoonAvatar.small} alt="흑월 — 검은 달" width={48} height={48} sizes="48px" />
      <blockquote><Passage text={chapter.warning} /></blockquote>
      <figcaption>흑월의 예고</figcaption>
    </figure>
    <section className={styles.voiceBlock}><Voice voice="yeoni" /><Passage text={chapter.interpretation} /></section>
    {chapter.practice && <div className={styles.practice}><ActionPlanBlock data={chapter.practice} labels={PRACTICE_LABELS[chapter.key] || PRACTICE_LABELS.default} /></div>}
    {chapter.scene && <aside className={styles.scene}><h3>연이가 그려 본 장면</h3><Passage text={chapter.scene} /></aside>}
    <section className={styles.voiceBlock} data-voice="neo"><Voice voice="neo" />
      {plan ? <dl className={styles.plan}>{STRATEGY_CELLS.map(cell => plan[cell.key] ? <div key={cell.key} data-cell={cell.key}><dt>{cell.label}</dt><dd>{cleanTerms(plan[cell.key])}</dd></div> : null)}</dl> : <Passage text={chapter.strategy} />}
    </section>
    {chapter.checkpoints?.length ? <fieldset className={styles.checks}><legend>다시 확인할 기준</legend>
      {chapter.checkpoints.map((line, i) => { const id = `${chapter.key}:${i}`; return <label key={id}><input type="checkbox" checked={!!checked?.[id]} disabled={!onCheck} onChange={e => onCheck?.(id, e.target.checked)} />{cleanTerms(line)}</label>; })}
    </fieldset> : null}
    {chapter.questionLink && <aside className={styles.questionLink}><h3>내 질문과 이어 보기</h3><Passage text={chapter.questionLink} /></aside>}
    <nav className={styles.chapterNav} aria-label={`${cleanTerms(chapter.title)} 읽기 이동`}><a href="#heukwol-v3-contents">차례로</a>{next && <a href={`#chapter-${next.key}`}>다음 장 · {cleanTerms(next.title)}</a>}</nav>
  </article>;
}

/** 생성 중 3판: 서버가 저장을 마친 장만 차례로 보여 준다(새 요청·생성 없음). 완성되면 전체 화면으로 바뀐다. */
export function HeukwolV3Partial({ chapters, total }: { chapters: HeukwolV3Chapter[]; total: number }) {
  if (!chapters.length) return null;
  return <section className={styles.v3} data-moon-theme="night" data-moon-reader="heukwol" aria-label={`지금까지 완성된 ${chapters.length}장`}>
    <p className={styles.partialNote}>완성된 장부터 먼저 읽을 수 있어요. 표지·경보표·PDF는 모든 장이 완성되면 열려요.</p>
    {chapters.map(chapter => <HeukwolV3ChapterView key={chapter.key} chapter={chapter} total={total} />)}
  </section>;
}

export default function HeukwolV3Result({ report, isCurrent = () => true }: { report: HeukwolV3Report; isCurrent?: () => boolean }) {
  const a = report.analysis;
  const v4 = isHeukwolV4Report(report);
  const verdict = useMemo(() => verdictModel(report), [report]);
  const heat = useMemo(() => heatmapRows(a), [a]);
  const decade = useMemo(() => decadeTimeline(a), [a]);
  const evidence = useMemo(() => monthEvidenceCards(a), [a]);
  const relations = useMemo(() => relationLabels(a), [a]);
  const chapters = report.chapters;
  const storeId = String(report.reportId || `${report.year}:${report.title}`);
  const [pdfBusy, setPdfBusy] = useState(false), [message, setMessage] = useState('');
  const [resumeKey, setResumeKey] = useState(''), [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const saved = readStore(POSITION_KEY)[storeId];
    if (typeof saved === 'string' && saved !== chapters[0]?.key && chapters.some(c => c.key === saved)) setResumeKey(saved);
    const marks = readStore(CHECK_KEY)[storeId];
    if (marks && typeof marks === 'object') setChecked(marks as Record<string, boolean>);
  }, [storeId, chapters]);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      const seen = entries.filter(e => e.isIntersecting).map(e => e.target.id.replace(/^chapter-/, ''));
      if (seen[0]) writeStore(POSITION_KEY, storeId, seen[0]);
    }, { rootMargin: '0px 0px -70% 0px' });
    chapters.forEach(c => { const el = document.getElementById(`chapter-${c.key}`); if (el) observer.observe(el); });
    return () => observer.disconnect();
  }, [storeId, chapters]);
  const onCheck = useCallback((id: string, value: boolean) => setChecked(prev => { const next = { ...prev, [id]: value }; writeStore(CHECK_KEY, storeId, next); return next; }), [storeId]);
  const jump = useCallback((key: string) => document.getElementById(`chapter-${key}`)?.scrollIntoView({ block: 'start' }), []);

  async function pdf() {
    const account = readDestinyProfileAccountId(); const current = () => isCurrent() && account === readDestinyProfileAccountId();
    setPdfBusy(true); setMessage('');
    try { const { exportHeukwolV3Pdf } = await import('./pdf-v3'); await exportHeukwolV3Pdf(report, current); }
    catch { if (current()) setMessage('PDF를 준비하지 못했어요. 잠시 후 다시 저장해 주세요.'); }
    finally { setPdfBusy(false); }
  }
  const resumeChapter = chapters.find(c => c.key === resumeKey);
  const parts = chapters.reduce<{ part: string; items: HeukwolV3Chapter[] }[]>((out, c) => {
    const part = chapterPart(c); const last = out.at(-1);
    if (last?.part === part) last.items.push(c); else out.push({ part, items: [c] });
    return out;
  }, []);

  return <section id={ROOT_ID} className={styles.v3} data-moon-theme="night" data-moon-reader="heukwol" aria-label="저장된 흑월 상담서">
    <header className={styles.verdict}>
      <div className={styles.verdictHead}>
        <Image className={styles.verdictMoon} src={blackMoonAvatar.src} alt="흑월 — 검은 달" width={88} height={88} sizes="88px" priority />
        <div><p>{report.year}년 개인 상담서 · {chapters.length}장 · 흑월의 판결</p><h1>{cleanTerms(report.title)}</h1></div>
      </div>
      <p className={styles.conclusion}>{verdict.conclusion}</p>
      <div className={styles.topGrid}>
        <section><h2>먼저 대비할 영역</h2><ol>{verdict.areas.map(x => <li key={x.id}><b>{x.title}</b><span data-grade={x.grade}>{x.grade}</span><small>{x.note || '두드러진 달 없음'}</small></li>)}</ol></section>
        <section><h2>가장 무거운 달</h2><ol>{verdict.months.map(x => <li key={x.month}><a href={`#chapter-month-${x.month}`}><b>{x.month}월</b></a><span data-grade={x.grade}>{x.grade}</span><small>{x.areas.join('·')}</small></li>)}</ol></section>
        <section><h2>10년 안에서 단단히 준비할 해</h2><ol>{verdict.years.map(x => <li key={x.year}><b>{x.year}년</b><span data-grade={x.grade}>{x.grade}</span><small>{x.areas.join('·')}{x.cross ? ' · 두 체계 교차' : ''}</small></li>)}</ol></section>
      </div>
      {verdict.timeline.length > 0 && <dl className={styles.luck}>{verdict.timeline.map(t => <div key={t.system}><dt>{t.system}</dt><dd>지금 {t.now}{t.next ? ` → 다음 ${t.next}` : ''}</dd></div>)}</dl>}
      <p className={styles.footnote}>{v4 ? HEUKWOL_AI_LINE : `※ ${cleanTerms(a.limitation)}`}</p>
    </header>

    <blockquote className={styles.question}><span>나의 상담 질문</span><p>{report.question}</p></blockquote>
    <div className={styles.actions}>
      {resumeChapter && <button type="button" className={styles.resume} onClick={() => jump(resumeChapter.key)} aria-label={`읽던 곳 이어 읽기: ${cleanTerms(resumeChapter.title)}`}>이어 읽기 · {cleanTerms(resumeChapter.title)}</button>}
      <button type="button" className={styles.primary} disabled={pdfBusy} onClick={pdf} aria-label="전체 상담서 PDF로 저장하기">{pdfBusy ? 'PDF 준비 중' : '전체 상담서 PDF 저장하기'}</button>
      <p role="status">{message}</p>
      <p className={styles.meta}>본문 {Number(report.totalChars || 0).toLocaleString()}자 · {chapters.length}장 · <a href="/records/">내 보관함에서 다시 보기</a></p>
    </div>

    <section className={styles.heat} aria-labelledby="heukwol-heat-title">
      <h2 id="heukwol-heat-title">열두 달 × 다섯 영역 경보표</h2>
      <p className={styles.legend}>{['평이', '주의', '경계', '위험'].map((g, i) => <span key={g} data-level={i}>{g}</span>)}<span data-cross>◆ 두 체계 교차</span></p>
      <div className={styles.heatScroll}>
        <table>
          <caption className={styles.srOnly}>월별 영역 등급. 사주와 자미두수 중 높은 등급을 적고, 두 체계가 같은 영역을 함께 가리키면 ◆로 표시해요.</caption>
          <thead><tr><th scope="col">월</th>{heat[0]?.cells.map(c => <th key={c.id} scope="col">{c.title}</th>)}</tr></thead>
          <tbody>{heat.map(row => <tr key={row.month}><th scope="row"><a href={`#chapter-month-${row.month}`}>{row.month}월</a></th>
            {row.cells.map(c => <td key={c.id} data-level={c.level} title={`사주 ${c.sajuGrade} · 자미두수 ${c.ziweiGrade}`}>{c.grade}{c.cross ? <span aria-label="두 체계 교차"> ◆</span> : null}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </section>

    <section className={styles.decade} aria-labelledby="heukwol-decade-title">
      <h2 id="heukwol-decade-title">{decade.from}~{decade.to}년 10년의 흐름</h2>
      <ol className={styles.years}>{decade.years.map(y => <li key={y.year} data-level={y.level} data-rank={y.rank || undefined}>
        <b>{y.year}</b><span>{y.grade}</span><small>{y.rank ? `${y.rank}순위` : y.cross ? `교차 ${y.cross}` : ' '}</small></li>)}</ol>
      <div className={styles.bands}>{(['사주 대운', '자미두수 대한'] as const).map(system => <div key={system} className={styles.bandRow}>
        <span className={styles.bandLabel}>{system}</span>
        <div className={styles.bandTrack}>{decade.bands.filter(b => b.system === system).map(b => <span key={`${b.label}${b.from}`} style={{ left: `${((b.from - decade.from) / 10) * 100}%`, width: `${((b.to - b.from + 1) / 10) * 100}%` }}>{b.label} {b.from === b.to ? b.from : <>{b.from}~<wbr />{b.to}</>}</span>)}</div>
      </div>)}</div>
    </section>

    <nav className={styles.monthJump} aria-label="월별 장으로 이동">{Array.from({ length: 12 }, (_, i) => i + 1).map(m => {
      const level = heat.find(r => r.month === m)?.cells.reduce((n, c) => Math.max(n, c.level), 0) ?? 0;
      return <a key={m} href={`#chapter-month-${m}`} data-level={level} aria-label={`${m}월 장으로 이동`}>{m}월</a>;
    })}</nav>

    <details id="heukwol-v3-contents" className={styles.contents}><summary>상담서 차례 · {chapters.length}장</summary>
      {parts.map(group => <div key={group.part + group.items[0].key}><h3>{PART_LABELS[group.part] || '상담'}</h3><ol>{group.items.map(c => <li key={c.key}><a href={`#chapter-${c.key}`}>{cleanTerms(c.title)}</a></li>)}</ol></div>)}
    </details>

    {chapters.map((c, i) => <HeukwolV3ChapterView key={c.key} chapter={c} total={chapters.length} analysis={a} checked={checked} onCheck={onCheck} next={chapters[i + 1]} />)}
    {chapters.length ? <div className={styles.remedySlot}><RemedyCaseCards remedyCases={report.remedyCases} narrator="neo" theme="light" headingLevel={3} /></div> : null}

    <section className={styles.appendix} aria-labelledby="heukwol-appendix-title">
      <h2 id="heukwol-appendix-title">부록 · 월별 계산 근거</h2>
      <p>사주는 절기 구간, 자미두수는 음력 달 구간으로 따로 계산해요. 두 체계의 등급은 합치지 않고, 같은 시기·같은 영역을 함께 가리킬 때만 교차로 표시해요.</p>
      {(relations.natal.length > 0 || relations.daeun.length > 0) && <dl className={styles.relations}>
        {relations.natal.length > 0 && <div><dt>원국의 관계</dt><dd>{[...new Set(relations.natal)].join(' · ')}</dd></div>}
        {relations.daeun.length > 0 && <div><dt>지금 대운과 원국</dt><dd>{[...new Set(relations.daeun)].join(' · ')}</dd></div>}
      </dl>}
      <div className={styles.cards}>{evidence.map(card => <article key={card.month} className={styles.card}>
        <h3>{card.month}월 <small>{card.period}</small></h3>
        <h4>사주</h4><ul>{card.saju.map(line => <li key={line}>{line}</li>)}</ul>
        <h4>자미두수</h4><ul>{card.ziwei.map(line => <li key={line}>{line}</li>)}</ul>
        {card.alerts.length > 0 && <><h4>경보</h4><ul>{card.alerts.map(line => <li key={line}>{line}</li>)}</ul></>}
        {card.breather && <p>{card.breather}</p>}
      </article>)}</div>
      <p className={styles.method}>{cleanTerms(a.method)}</p>
      {!v4 && <p className={styles.method}>{cleanTerms(a.limitation)}</p>}
      {!v4 && (a.uncertainty || []).map(line => <p key={line} className={styles.method}>{cleanTerms(line)}</p>)}
      <a href="/records/">내 보관함</a>
    </section>

    <ChapterReaderDock serviceName="흑월의 경고" rootSelector={`#${ROOT_ID}`}
      chapters={chapters.map(c => ({ key: c.key, title: cleanTerms(c.title), kicker: PART_LABELS[chapterPart(c)], targetId: `chapter-${c.key}` }))}
      onSelect={index => { const c = chapters[index]; if (c) jump(c.key); }} />
  </section>;
}
