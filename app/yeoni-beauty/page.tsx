import ConsultationStory from '@/app/components/ConsultationStory';
import type { Metadata } from 'next';
import { YEONI_BEAUTY_PRODUCT } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_POLICY } from '@/lib/lifestyle/yeoni-beauty-policy.mjs';
import { YEONI_BEAUTY_SALE_TERMS } from '@/lib/lifestyle/yeoni-beauty-sale.mjs';
import BeautyCheckout from './BeautyCheckout';
import BeautyOrderPanel from './BeautyOrderPanel';
import styles from '../dev/yeoni-beauty/preview.module.css';
import MockBeautyPage, { BeautyIntroduction, BeautyCareIllustration } from './MockBeautyPage';

export const metadata: Metadata = {
  title: YEONI_BEAUTY_PRODUCT.title,
  description: '연이와 사주 오행에서 색을 고르고 코디와 메이크업으로 나만의 분위기를 찾아봐요. 구매자는 저장된 결과와 주문 상태를 확인할 수 있어요.',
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
      <p className={styles.subtitle}>당신의 아우라는 무슨 색일까요? 어떤 색을 곁에 두면 더 빛날까요?</p>
      <p>{YEONI_BEAUTY_POLICY.includes}</p>
      <p>{YEONI_BEAUTY_POLICY.scope}</p>
      <p>단건 설정 가격은 {YEONI_BEAUTY_PRODUCT.priceKRW.toLocaleString('ko-KR')}원이에요. 새 주문은 준비 중이며, 기존 주문의 상태와 결과를 확인할 수 있어요.</p>
      <BeautyCareIllustration />
    </section>
    <ConsultationStory product="yeoni-beauty" />
    <BeautyOrderPanel />
  </main>;
}
