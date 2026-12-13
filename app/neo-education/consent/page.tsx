import type { Metadata } from 'next';
import SubjectConsentClient from './SubjectConsentClient';
import styles from '../neo.module.css';

export const metadata: Metadata = {
  title: '진로 리포트 개인정보 동의',
  description: '네오의 별빛 진로 지도 자녀 본인 동의',
  robots: { index: false, follow: false, noarchive: true }, referrer: 'no-referrer',
};

export default function NeoEducationSubjectConsentPage() {
  return <main className={styles.page} lang="ko" data-cd-no-trans translate="no">
    <header className={styles.navigation}><a href="/ggulggul/" aria-label="꿀꿀운세 홈으로">꿀꿀운세 <span>별빛의 도서관</span></a></header>
    <section className={styles.section} aria-labelledby="consent-title"><p className={styles.eyebrow}>YOUR OWN CHOICE</p>
      <h1 id="consent-title">진로 리포트를 만들어도 될지 직접 정해 주세요</h1>
      <SubjectConsentClient />
    </section>
  </main>;
}
