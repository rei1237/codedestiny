import styles from './BrandFriends.module.css';

export default function BrandFriends({ yeoni = '/images/home/illustrated/yeoni-book-240.webp' }) {
  return (
    <span aria-hidden="true" className={styles.friends}>
      <img loading="lazy" decoding="async" src={yeoni} alt="" width="56" height="56"/>
      <img loading="lazy" decoding="async" src="/images/home/illustrated/yn-wave-240.webp" alt="" width="56" height="56"/>
    </span>
  );
}
