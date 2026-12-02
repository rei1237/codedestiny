import { basicFortuneStories } from '../../lib/brand/basic-fortune-stories.mjs';
import catalog from '../../lib/marketing/yehwa-home.generated.json';
import styles from './basic-fortune-story.module.css';

export default function BasicFortuneStory({ id }) {
  const story = basicFortuneStories[id];
  const service = catalog.find(entry => entry.id === id);
  return <section id="story" className={styles.story} lang="ko" aria-labelledby="story-title">
    <header><span>{service.name} · {story.guide}의 웹툰</span><h2 id="story-title">{story.question}</h2>
      <a href="#guide-body">가이드 본문으로</a></header>
    {story.chapters.map((chapter, index) => <section key={chapter} id={'chapter-' + (index + 1)} className={styles.chapter}>
      <h3><small>{index + 1}장</small> {chapter}</h3>
      {story.cuts.slice(index * 2, index * 2 + 2).map(panel =>
        <figure key={panel.src}><img src={panel.src} width={panel.width} height={panel.height} alt={panel.alt} loading="lazy" decoding="async" />
          <figcaption><b>{panel.speaker}</b><p>{panel.text}</p></figcaption></figure>)}
    </section>)}
    <a className={styles.enter} href={'/ggulggul/' + new URL(service.href, 'https://code-destiny.com').search}>{story.cta} <span aria-hidden="true">→</span></a>
    <a href="/ggulggul/#basic-fortune">다른 기본 운세 살펴보기</a>
  </section>;
}
