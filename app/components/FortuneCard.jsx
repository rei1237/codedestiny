import { exploreTopics } from '@/lib/marketing/explore-topics.mjs';
import ExploreArtwork from './ExploreArtwork';
import styles from './FortuneCard.module.css';

export default function FortuneCard({ item, recommended, onHome }) {
  return <a className={styles.card} href={item.href} data-explore-service={item.id} data-cd-card={recommended ? 'home.explore.pick.'+item.id : undefined}>
    <span className={styles.art}>
      <ExploreArtwork src={item.image} width="320" height="213" loading={onHome ? 'eager' : 'lazy'} fetchPriority={recommended ? 'auto' : 'low'} decoding="async" />
    </span>
    <strong>{item.name}</strong>
    <span className={styles.desc}>{item.desc}</span>
    {!recommended && exploreTopics[item.id]?.length > 0 && <span className={styles.topics}>
      {exploreTopics[item.id].slice(0,2).map(topic => <span key={topic}>{topic}</span>)}
    </span>}
    <span className={styles.price} data-free={item.free}
      data-cd-play-price={item.featureKey && !item.free ? '' : undefined}
      data-cd-play-feature={item.featureKey} data-catalog-won={item.won}>{item.price}</span>
  </a>;
}
