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
    <MasterEpisode id={'basic-' + id} startHref={startHref} action={story.cta} eager />
  </div>;
}
