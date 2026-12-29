import type { ReactNode } from 'react';
import Image from 'next/image';
import { masterEpisodes } from '@/lib/brand/master-episodes.mjs';
import CutReader, { type WebtoonCut } from './CutReader';
import styles from './master-episode.module.css';

type Scene = Pick<WebtoonCut, 'src' | 'w' | 'h' | 'alt' | 'lines'>;
type Episode = {
  name: string; title: string; summary: string;
  question: string; points: {cut: number; title: string; description: string}[];
  cover: Omit<Scene, 'lines'>; cuts: Scene[];
};
const editions: Record<string, Episode> = masterEpisodes;

// Four bookmarks on the existing basic guides point to story beats, not page numbers.
const chapters: Record<string, number[]> = {
  'basic-saju': [1, 2, 3, 5], 'basic-tarot': [1, 3, 4, 5],
  'basic-ziwei': [3, 4, 5, 7], 'basic-sukuyo': [2, 3, 4, 6],
  'basic-vedic': [2, 3, 4, 6], 'basic-astrology': [3, 4, 5, 8],
};

export function EpisodeCuts({ id, chapterLinks, eager }: { id: string; chapterLinks?: boolean; eager?: boolean }) {
  const episode = editions[id];
  const cuts = episode.cuts.map((scene, index) => {
    const anchor = chapterLinks ? chapters[id]?.indexOf(index + 1) : undefined;
    return { ...scene, singleFile: true, widths: [], fallback: scene.w,
      kind: scene.lines.some(line => line.speaker) ? 'dialogue' : 'narration',
      anchor: anchor != null && anchor >= 0 ? 'chapter-' + (anchor + 1) : undefined };
  });
  return <div className={styles.strip} data-reading-comic={id}>
    <CutReader label={episode.title} cuts={cuts} tone="night" eager={eager ? 1 : 0} />
  </div>;
}

type Props = {
  id: string; detailPrompt?: [string,string,string]; startHref: string; action?: string; price?: ReactNode; primary?: boolean; showAction?: boolean;
  prepare?: string; anchor?: string; children?: ReactNode; eager?: boolean;
  /** 아래 웹툰과 같은 그림이 되풀이되지 않게 상담 구성을 글로만 보인다. */
  guideArt?: boolean;
  coverArt?: ReactNode;
};

export default function MasterEpisode({ id, detailPrompt, startHref, action = '상담 시작하기', price, primary, showAction = true, prepare, anchor = 'story', children, eager, guideArt = true, coverArt }: Props) {
  const episode = editions[id];
  const Title = primary ? 'h1' : 'h2';
  const Subtitle = primary ? 'h2' : 'h3';
  const { cover } = episode;
  const story = <>
    <div className={styles.prelude}>
      <Subtitle suppressHydrationWarning data-cd-copy={`episode.${id}.title`}>{episode.title}</Subtitle>
      <p className={styles.question} suppressHydrationWarning data-cd-copy={`episode.${id}.question`}>“{episode.question}”</p>
      <small>상담을 소개하는 창작 이야기예요.</small>
    </div>
    <EpisodeCuts id={id} chapterLinks={anchor === 'story' && id.startsWith('basic-')} />
  </>;
  return <section id={anchor} className={styles.episode} data-product-cover={primary || undefined} data-reading={detailPrompt ? id : undefined} data-episode={id} lang="ko" data-cd-no-trans
    aria-labelledby={anchor + '-title'}>
    <header className={styles.cover}>
      {coverArt ?? <Image data-cd-image={`episode.${id}.cover`} unoptimized src={cover.src} alt={cover.alt} width={cover.w} height={cover.h}
        loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined}/>}
      <div className={styles.caption}>
        {detailPrompt ? <>
          <div className={styles.productName} suppressHydrationWarning data-cd-copy={`episode.${id}.name`}>{episode.name}</div>
          <Title id={anchor + '-title'} suppressHydrationWarning data-cd-copy={`detail.${id}.concern`}>{detailPrompt[0]}</Title>
        </> : <Title id={anchor + '-title'} suppressHydrationWarning data-cd-copy={`episode.${id}.name`}>{episode.name}</Title>}
        <p suppressHydrationWarning data-cd-copy={`episode.${id}.summary`}>{episode.summary}</p>
        {price && <div className={styles.price}>{price}</div>}
      </div>
    </header>
    {detailPrompt && <div className={styles.reading}>
      <p suppressHydrationWarning data-cd-copy={`detail.${id}.reason`}>{detailPrompt[1]}</p>
    </div>}
    {!primary && story}
    <section className={styles.guide} id="detail-receive" aria-labelledby={anchor + '-guide-title'}>
      <Subtitle id={anchor + '-guide-title'}>{id.startsWith('basic-') ? '이 풀이로 알 수 있는 것' : '이 상담에서 받는 것'}</Subtitle>
      {prepare && <p>{prepare}</p>}
      <ol data-text-only={!guideArt || undefined}>
        {episode.points.map(({cut, title, description}) =>
          <li key={cut}>
            {guideArt && <Image unoptimized src={episode.cuts[cut - 1].src} alt="" width={96} height={96} loading="lazy" />}
            <div>
              <strong suppressHydrationWarning data-cd-copy={detailPrompt ? `detail.${id}.point.${cut}.title` : undefined}>{title}</strong>
              <p suppressHydrationWarning data-cd-copy={detailPrompt ? `detail.${id}.point.${cut}.body` : undefined}>{description}</p>
            </div>
          </li>
        )}
      </ol>
    </section>
    {children}
    {primary && <details className={styles.readStory}>
      <summary>소개 웹툰 <span>{episode.title}</span></summary>
      {story}
    </details>}
    {showAction && <div className={styles.dock}>
      <a href={startHref}>{action}<span aria-hidden="true">→</span></a>
    </div>}
  </section>;
}
