import MasterEpisode from '@/app/components/webtoon/MasterEpisode';
import { basicFortuneStories } from '../../lib/brand/basic-fortune-stories.mjs';
import catalog from '../../lib/marketing/yehwa-home.generated.json';
import styles from './basic-fortune-story.module.css';

export default function BasicFortuneStory({ id }) {
  const story = basicFortuneStories[id];
  const service = catalog.find(entry => entry.id === id);
  const startHref = '/ggulggul/' + new URL(service.href, 'https://code-destiny.com').search;
  return <div className={styles.story}>
    <nav aria-label="기본 운세 안내"><a href="#guide-body">가이드 본문으로</a>
      <a href="/ggulggul/#basic-fortune">다른 기본 운세 살펴보기</a>
    </nav>
    <section className={styles.glance} aria-labelledby={'glance-' + id}>
      <h2 id={'glance-' + id}>한눈에 보는 {story.glance.name}</h2>
      <dl>
        <dt>이 운세가 보는 것</dt><dd>{story.glance.sees}</dd>
        <dt>알 수 있는 것</dt><dd>{story.glance.learns}</dd>
        <dt>운을 더 좋게 바꾸는 법</dt><dd>{story.glance.change}</dd>
        <dt>이런 분께 추천해요</dt><dd>{story.glance.forWhom}</dd>
      </dl>
    </section>
    <MasterEpisode id={'basic-' + id} startHref={startHref} action={story.cta} eager />
  </div>;
}
