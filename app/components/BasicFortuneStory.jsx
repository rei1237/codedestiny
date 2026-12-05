import ReadingComic from '@/app/components/webtoon/ReadingComic';
import { basicFortuneStories } from '../../lib/brand/basic-fortune-stories.mjs';
import catalog from '../../lib/marketing/yehwa-home.generated.json';
import styles from './basic-fortune-story.module.css';

export default function BasicFortuneStory({ id }) {
  const story = basicFortuneStories[id];
  const service = catalog.find(entry => entry.id === id);
  return <section id="story" className={styles.story} lang="ko" aria-labelledby="story-title">
    <header><span>{service.name} · {story.guide}의 웹툰</span><h2 id="story-title">{story.comic.title}</h2>
      <p>{story.comic.summary}</p><a className={styles.enter} href={'/ggulggul/' + new URL(service.href, 'https://code-destiny.com').search}>{story.cta}</a> <a href="#guide-body">가이드 본문으로</a></header>
    <ReadingComic id={'basic-' + id} chapterTitles={story.chapters} eager />
    <a className={styles.enter} href={'/ggulggul/' + new URL(service.href, 'https://code-destiny.com').search}>{story.cta} <span aria-hidden="true">→</span></a>
    <a href="/ggulggul/#basic-fortune">다른 기본 운세 살펴보기</a>
  </section>;
}
