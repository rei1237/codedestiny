"use client";
import { recordReaderCopy } from '@/lib/records/reader-copy';

import { useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, List } from 'lucide-react';
import AiResultProse from '@/components/fortune/AiResultProse';
import { sanitizePublicInsightHtml } from '@/app/insights/_lib/sanitizePublicHtml';
import { readingSections } from '@/lib/records/reading-content';
import MoonOrnament from '@/app/components/MoonOrnament';
import { useLocale } from '@/lib/i18n/useT';
import { recordsCopy } from '@/lib/records/copy';
import styles from './saved-reading.module.css';

export function SavedText({ text }: { text: string }) {
  if (/<(?:p|h[1-6]|table|article|section|div|ul|br)\b/i.test(text)) return <div className={styles.html} dangerouslySetInnerHTML={{ __html: sanitizePublicInsightHtml(text, { tables: true }) }} />;
  return <AiResultProse value={text} />;
}
export function SavedChapters({ value, omit = [], fields = [], chapterClass = '', showEmpty = true, labels = {}, chapterCredit }: { value:unknown; labels?:Record<string,string>; omit?:string[]; fields?:string[]; chapterClass?:string; showEmpty?:boolean; chapterCredit?:(title:string)=>ReactNode }) {
  const locale = useLocale(), c = recordsCopy(locale), id = useId().replace(/:/g,'');
  const reader = recordReaderCopy(locale);
  const outline = useRef<HTMLDetailsElement>(null);
  const returnTo = useRef<HTMLButtonElement | null>(null);
  const [position, setPosition] = useState(0);
  const chapters = readingSections(value,{locale,omit,fields,labels});
  if (!chapters.length) return showEmpty ? <p className={styles.notice}>{c.noBody}</p> : null;
  const hasOutline = chapters.length > 2;
  const titledByNumber = chapters.some((chapter, index) => chapter.title.startsWith(`${index + 1}장`));
  const contentsId = id + '-contents';

  function openContents(index: number, trigger: HTMLButtonElement) {
    const menu = outline.current;
    if (!menu) return;
    returnTo.current = trigger;
    setPosition(index);
    menu.open = true;
    const link = menu.querySelectorAll('a')[index];
    link?.focus({ preventScroll: true });
    link?.scrollIntoView({ block: 'center' });
  }

  function followChapter(event: MouseEvent<HTMLAnchorElement>, index: number) {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // Keep the native fragment link. Close the list before the browser positions its target.
    if (outline.current) outline.current.open = false;
    setPosition(index);
    event.currentTarget.ownerDocument.getElementById(id + '-' + index)?.focus({ preventScroll: true });
  }

  return <div className={styles.chapters}>
    {hasOutline && <MoonOrnament />}
    {hasOutline && <details id={contentsId} ref={outline} className={styles.outline}
      onKeyDown={event => {
        if (event.key !== 'Escape' || !event.currentTarget.open) return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.open = false;
        (returnTo.current ?? event.currentTarget.querySelector('summary'))?.focus();
      }}>
      <summary onClick={() => { returnTo.current = null; }}>
        <List size={18} aria-hidden="true" />{reader.reportContents} <span>({chapters.length})</span>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <nav aria-label={reader.contentsLabel}>
        {chapters.map((chapter,index) => <a key={index} href={'#'+id+'-'+index}
          aria-current={index === position ? 'location' : undefined}
          onClick={event => followChapter(event, index)}>
          {!titledByNumber && <span>{index + 1}.</span>}{chapter.title}
        </a>)}
      </nav>
    </details>}
    {chapters.map((chapter,index) => <section key={index} id={id+'-'+index} tabIndex={-1}
      aria-labelledby={hasOutline ? id+'-title-'+index : undefined} className={styles.chapter+' '+chapterClass}>
      {hasOutline && <div className={styles.chapterPosition}>
        <span>{index + 1} / {chapters.length}</span>
        <progress aria-hidden="true" value={index + 1} max={chapters.length} />
      </div>}
      <h2 id={hasOutline ? id+'-title-'+index : undefined}>{chapter.title}</h2>
      {chapterCredit?.(chapter.title)}
      <SavedText text={chapter.body} />
      {hasOutline && <div className={styles.chapterEnd}>
        <button type="button" aria-controls={contentsId} onClick={event => openContents(index, event.currentTarget)}>
          <List size={18} aria-hidden="true" />{reader.contents}
        </button>
        {chapters[index + 1] && <a className={styles.nextChapter} href={'#'+id+'-'+(index + 1)}
          onClick={event => followChapter(event, index + 1)}>
          <span>{reader.nextChapter}</span>
          <strong>{chapters[index + 1].title}</strong>
          <ChevronRight size={18} aria-hidden="true" />
        </a>}
      </div>}
    </section>)}
  </div>;
}
