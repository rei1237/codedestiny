import type { Metadata } from 'next';
import { SEASON_ONE } from '@/lib/yeongnyangi/season-1.mjs';
import { formatKst, latestEpisode, nextRelease, publishedEpisodes, serialNow } from '@/lib/yeongnyangi/serial.mjs';
import styles from './season.module.css';
import { pageOpenGraph } from '@/lib/seo/page-open-graph';

const TITLE = '영냥이의 점술방 시즌 1 | 꿀꿀 운세';
// 표시 폭 160 이하(verify-adsense-readiness, 한글 2칸).
const DESCRIPTION = '영냥이와 연이의 웹툰 시즌 1 회차를 확인할 수 있어요.';
const PAGE_URL = 'https://code-destiny.com/yeongnyangi/season-1/';
// 페이지가 openGraph를 선언하면 루트 layout의 og:image·og:url이 통째로 사라진다. pageOpenGraph가 공통 값을 함께 채운다.
export const metadata: Metadata = { title: TITLE, description: DESCRIPTION, alternates: { canonical: PAGE_URL }, openGraph: { ...pageOpenGraph(PAGE_URL), title: TITLE, description: DESCRIPTION }, ...(!latestEpisode() && { robots: { index: false, follow: true } }) };

export default function SeasonOne() {
  const now = serialNow();
  const episodes = publishedEpisodes(now) as Array<(typeof SEASON_ONE.episodes)[number] & { href: string; dir: string }>;
  const latest = latestEpisode(now);
  const next = nextRelease(now);
  return <div className={styles.wrap} lang="ko">
    <header className={styles.head}>
      <a href="/ggulggul/#homeStoryTitle">꿀꿀운세 웹툰 서가로</a>
      <h1>{SEASON_ONE.title}</h1>
      {latest && <a className={styles.latest} href={latest.href} data-serial-latest>최신화 {latest.no}화 「{latest.title}」 읽기</a>}
    </header>
    {!latest && !next && <p className={styles.note}>지금 공개된 웹툰 회차가 없어요.</p>}
    {episodes.length > 0 && <ol className={styles.list} aria-label="공개된 회차">
      {episodes.map(episode => <li key={episode.slug} className={styles.item}><a href={episode.href} data-serial-episode={episode.slug}>
        <picture>
          <source type="image/avif" srcSet={`${episode.dir}/01-720.avif`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${episode.dir}/01-720.webp`} width={720} height={Math.round(episode.h * 720 / episode.w)} alt="" loading="lazy" decoding="async" style={{ objectPosition: '50% 0' }} />
        </picture>
        <div><b>{episode.no}화 · {episode.pages.length}쪽 · {formatKst(episode.publishAt).replace(/ \d+:\d+$/, '')}</b><strong>{episode.title}</strong><span>{episode.logline}</span></div>
      </a></li>)}
    </ol>}
    {next && <p className={styles.note} data-serial-next>{next.no}화는 {next.publishAt ? `${formatKst(next.publishAt)}에 공개돼요.` : '준비 중이에요.'}</p>}
  </div>;
}
