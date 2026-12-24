import { readingComics, readingComicArtRevision, readingComicPanelSize } from '../../../lib/brand/reading-comics.mjs';
import styles from './reading-comic.module.css';

export type ReadingComicId = keyof typeof readingComics;

export default function ReadingComic({ id, chapterLinks = false, eager = false, captions = false, artRoot = '/images/story-comics' }: {
  id: ReadingComicId;
  chapterLinks?: boolean;
  eager?: boolean;
  captions?: boolean;
  artRoot?: string;
}) {
  const comic = readingComics[id];
  return <div className={styles.reader} lang="ko" data-cd-no-trans data-reading-comic={id}>
    {comic.panels.map((panel, index) => <figure key={panel.alt} className={styles.panel}
      id={chapterLinks ? 'chapter-' + (index + 1) : undefined}>
      <h3>{panel.topic}</h3>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={artRoot + '/' + id + '/' + (index + 1) + '.webp?v=' + readingComicArtRevision}
        width={readingComicPanelSize.width} height={readingComicPanelSize.height}
        loading={index === 0 && eager ? 'eager' : 'lazy'} decoding="async" alt={panel.alt} />
      {captions && <figcaption><strong>{panel.speaker}</strong> {panel.text}</figcaption>}
    </figure>)}
    {!captions && <details className={styles.transcript}><summary>대사 글로 읽기</summary>
      {comic.panels.map(panel => <p key={panel.text}><strong>{panel.speaker}</strong> {panel.text}</p>)}
    </details>}
  </div>;
}
