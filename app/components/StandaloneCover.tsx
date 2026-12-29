import type { ReactNode } from 'react';
import type { StandaloneDetail } from '@/lib/cms/standalone-detail.mjs';
import styles from './standalone-cover.module.css';

export default function StandaloneCover({ page, entry, title, artwork, badge, children }: {
  page: string; entry: StandaloneDetail; title: string; artwork?: ReactNode;
  badge?: ReactNode; children: ReactNode;
}) {
  const art = entry.image === 'tazza' ? '/fuctionassets/tazza.webp' : '/feature-details/assets/' + entry.image + '-960.webp';
  const tone = /^\/(?:tarot|dream)/.test(page) ? 'wine' : /^\/(?:animal|flower)/.test(page) ? 'pine' : 'ink';
  return <header className={styles.cover} data-tone={tone}>
    <link rel="stylesheet" href="/styles/service-intro-fonts.css" />
    <div className={styles.image}>
      {artwork ?? <img src={art} width="960" height="640" alt="" decoding="async" fetchPriority="high"
        srcSet={entry.image === 'tazza' ? undefined : art.replace('-960.webp', '-480.webp') + ' 480w, ' + art + ' 960w'}
        sizes="(max-width: 799px) 100vw, (max-width: 1199px) 58vw, 695px" />}
    </div>
    <div className={styles.copy}>
      <h1>{title.replace(/^[^a-zA-Z0-9가-힣]+/u, '')}</h1>
      <h2 suppressHydrationWarning data-cd-copy={entry.prefix + '.focus'}>{entry.focus}</h2>
      <p suppressHydrationWarning data-cd-copy={page === '/saju/lotto-ritual' ? undefined : entry.prefix + '.lead'}>{entry.lead}</p>
      {badge && <div className={styles.badge}>{badge}</div>}
      <div className={styles.actions}>{children}</div>
    </div>
  </header>;
}
