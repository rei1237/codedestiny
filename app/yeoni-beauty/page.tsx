import type { Metadata } from 'next';
import { YEONI_BEAUTY_PRODUCT } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_POLICY } from '@/lib/lifestyle/yeoni-beauty-policy.mjs';
import { YEONI_BEAUTY_SALE_TERMS } from '@/lib/lifestyle/yeoni-beauty-sale.mjs';
import BeautyCheckout from './BeautyCheckout';
import BeautyOrderPanel from './BeautyOrderPanel';
import styles from '../dev/yeoni-beauty/preview.module.css';
import MockBeautyPage, { BeautyIntroduction, BeautyMakeupIllustration } from './MockBeautyPage';

export const metadata: Metadata = {
  title: YEONI_BEAUTY_PRODUCT.title,
  description: '연이의 오행 뷰티 레시피를 소개하고, 구매자가 주문 상태와 저장된 결과를 확인하는 화면입니다.',
  robots: { index: false, follow: false, noarchive: true },
  referrer: 'no-referrer',
};

export default function BeautyPage() {
  if (process.env.CD_MOCK_DEV === '1') return <MockBeautyPage />;
  if (YEONI_BEAUTY_SALE_TERMS) return <BeautyIntroduction terms={YEONI_BEAUTY_SALE_TERMS}>
    <BeautyCheckout terms={YEONI_BEAUTY_SALE_TERMS} />
    <BeautyOrderPanel />
  </BeautyIntroduction>;
  return <main lang="ko" className={styles.page} data-cd-no-trans translate="no">
    <section className={styles.panel}>
      <p className={styles.tag}>연이 · 가상 뷰티 가이드</p>
      <h1>{YEONI_BEAUTY_PRODUCT.title}</h1>
      <p>{YEONI_BEAUTY_POLICY.includes}</p>
      <p>{YEONI_BEAUTY_POLICY.scope}</p>
      <p>새 주문은 준비 중이에요. 보유한 주문의 상태와 결과를 확인할 수 있어요.</p>
      <BeautyMakeupIllustration />
    </section>
    <BeautyOrderPanel />
  </main>;
}
