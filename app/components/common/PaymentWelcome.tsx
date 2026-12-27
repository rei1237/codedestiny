"use client";
import { MeditatingYeongnyangi } from "./MeditatingYeongnyangi";
import styles from "./payment-welcome.module.css";
/** A verified receipt notice. Never captures focus, locks scrolling or covers the result. */
export function PaymentWelcome({ title, description }: { title: string; description: string }) {
  const night = typeof window !== 'undefined' && /^\/(yeongnyangi|checkout)(\/|$)/.test(window.location.pathname);
  // 연이의 한 질문 상담은 연이가 맞이한다.
  const yeoni = typeof window !== 'undefined' && /^\/fortune-chat\/question(\/|$)/.test(window.location.pathname);
  return <div className={styles.backdrop} data-ggulggul-welcome="true" data-yn-night={night ? '' : undefined}>
    <div role="status" aria-live="polite" className={styles.card}>
      {yeoni ? <div className="cd-meditating-cat cd-meditating-cat--compact" aria-hidden="true"><img src="/images/fortune-chat/persona/yeoni-greet.webp" width={264} height={372} alt="" decoding="async" /></div> : <MeditatingYeongnyangi compact />}
      <div><h2>{title}</h2><p>{description}</p></div>
    </div>
  </div>;
}
