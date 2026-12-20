"use client";
import { recordReaderCopy } from '@/lib/records/reader-copy';

import { useId, useRef, type ReactNode } from 'react';
import { ChevronDown, List } from 'lucide-react';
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
  const chapters = readingSections(value,{locale,omit,fields,labels});
  if (!chapters.length) return showEmpty ? <p className={styles.notice}>{c.noBody}</p> : null;
  const titledByNumber = chapters.some((chapter, index) => chapter.title.startsWith(`${index + 1}장`));
  return <div className={styles.chapters}>
    {chapters.length > 2 && <MoonOrnament />}
    {chapters.length > 2 && <details ref={outline} className={styles.outline}>
      <summary>
        <List size={18} aria-hidden="true" />{reader.reportContents} <span>({chapters.length})</span>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <nav aria-label={reader.contentsLabel}>
        {chapters.map((chapter,index) => <a key={index} href={'#'+id+'-'+index}>
          {!titledByNumber && <span>{index + 1}.</span>}{chapter.title}
        </a>)}
      </nav>
    </details>}
    {chapters.map((chapter,index) => <section key={index} id={id+'-'+index} tabIndex={-1} className={styles.chapter+' '+chapterClass}>
      <h2>{chapter.title}</h2>
      {chapterCredit?.(chapter.title)}
      <SavedText text={chapter.body} />
      {chapters.length > 2 && <div className={styles.chapterEnd}>
        <span className={styles.chapterPosition}>
          <span>{index + 1} / {chapters.length}</span>
          <progress aria-hidden="true" value={index + 1} max={chapters.length} />
        </span>
        <button type="button" onClick={() => {
          const menu = outline.current;
          if (!menu) return;
          menu.open = true;
          const link = menu.querySelectorAll('a')[index];
          link?.focus({ preventScroll: true });
          link?.scrollIntoView({ block: 'center' });
        }}>
          <List size={18} aria-hidden="true" />{reader.contents}
        </button>
      </div>}
    </section>)}
  </div>;
}

