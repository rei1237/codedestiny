import { ArrowUpRight, ChevronDown } from 'lucide-react';
import StoryShelf from './StoryShelf';
import { homeStories } from './home-stories';
import styles from './story-discovery.module.css';

const PICKS = ['tea', 'neo'];
function reader(id: string) {
  return id === 'heukwol' ? '/heukwol/#heukwol-story' : `/consultations/${id}/#story`;
}

type HomeStory = (typeof homeStories)[number];

function Cover({ id }: { id: string }) {
  const directory = '/images/story-comics/' + id;
  return <picture className={styles.cover}>
    <source media="(max-width:430px) and (max-resolution:2dppx), (max-resolution:1dppx)" srcSet={`${directory}/shelf.webp`} />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`${directory}/cover-640.webp`} width={720} height={480} loading="lazy" decoding="async" alt="" />
  </picture>;
}

function StoryCard({ story }: { story: HomeStory }) {
  return <li><a className={styles.storyCard} href={reader(story.id)} data-story-id={story.id}>
    <Cover id={story.id} />
    <h3>{story.title}<ArrowUpRight size={15} aria-hidden="true" /></h3>
  </a></li>;
}

export default function StoryDiscovery() {
  return <StoryShelf className={styles.shelf}>
    <h2 id="homeStoryTitle">달빛 상담 웹툰 서가</h2>
    <ul className={styles.picks}>{PICKS.map(id => <StoryCard key={id} story={homeStories.find(item => item.id === id)!} />)}</ul>
    <details className={styles.more}>
      <summary>
        <span className={styles.sampleCovers} aria-hidden="true">
          <Cover id="love-secret" /><Cover id="new-year" />
        </span>
        <span className={styles.contentsTitle}>웹툰 전체 보기<small>총 {homeStories.length}편</small></span>
        <ChevronDown size={20} aria-hidden="true" />
      </summary>
      <ul className={styles.collection}>{homeStories.filter(item => !PICKS.includes(item.id)).map(story =>
        <StoryCard key={story.id} story={story} />
      )}</ul>
    </details>
  </StoryShelf>;
}
