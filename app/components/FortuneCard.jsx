import styles from './FortuneCard.module.css';

export default function FortuneCard({ item, recommended }) {
  return <a className={styles.card} href={item.href} data-explore-service={item.id} data-cd-card={recommended ? 'home.explore.pick.'+item.id : undefined}>
    <span className={styles.art}>
      <img src={item.image || '/images/home/illustrated/yeoni-joy-160.webp'} alt="" width="320" height="213" loading={recommended ? 'eager' : 'lazy'} fetchPriority={recommended ? 'auto' : 'low'} decoding="async" />
    </span>
    <strong>{item.name}</strong>
    <span className={styles.desc}>{item.desc}</span>
    <span className={styles.price} data-free={item.free}
      data-cd-play-price={item.featureKey && !item.free ? '' : undefined}
      data-cd-play-feature={item.featureKey} data-catalog-won={item.won}>{item.price}</span>
  </a>;
}
