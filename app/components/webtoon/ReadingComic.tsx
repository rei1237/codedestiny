import { readingComics } from '../../../lib/brand/reading-comics.mjs';
import styles from './reading-comic.module.css';

export type ReadingComicId = keyof typeof readingComics;

export default function ReadingComic({ id, chapterTitles, eager = false, artRoot = '/images/story-comics' }: {
  id: ReadingComicId;
  chapterTitles?: string[];
  eager?: boolean;
  artRoot?: string;
}) {
  const comic = readingComics[id];
  return <div className={styles.reader} lang="ko" data-cd-no-trans data-reading-comic={id}>
    <p className={styles.note}>{['faq', 'honey', 'guide', 'moonlit'].includes(id) ? '이용 예시' : '풀이 예시'}</p>
    {comic.panels.map((panel, index) => <figure key={panel.alt} className={styles.panel}
      id={chapterTitles?.[index] ? 'chapter-' + (index + 1) : undefined}>
      {chapterTitles?.[index] && <h3>{chapterTitles[index]}</h3>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={artRoot + '/' + id + '/' + (index + 1) + '.webp'} width={720} height={840}
        loading={index === 0 && eager ? 'eager' : 'lazy'} decoding="async" alt={panel.alt} />
    </figure>)}
    <details className={styles.transcript}><summary>대사 글로 읽기</summary>
      {comic.panels.map(panel => <p key={panel.text}><strong>{panel.speaker}</strong> {panel.text}</p>)}
    </details>
  </div>;
}
