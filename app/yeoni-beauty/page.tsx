import type { Metadata } from 'next';
import { YEONI_BEAUTY_PRODUCT } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_SALE_TERMS } from '@/lib/lifestyle/yeoni-beauty-sale.mjs';
import BeautyCheckout from './BeautyCheckout';
import BeautyOrderPanel from './BeautyOrderPanel';
import MockBeautyPage, { BeautyIntroduction } from './MockBeautyPage';

export const metadata: Metadata = {
  title: YEONI_BEAUTY_PRODUCT.title,
  description: '연이와 사주 오행과 신살을 읽고 퍼스널 컬러와 색조, 기운에 맞는 분위기 연출, 나다운 표현 습관, 집에서 만드는 천연 화장품 레시피를 찾아봐요. 구매자는 저장된 결과와 주문 상태를 확인할 수 있어요.',
  robots: { index: false, follow: false, noarchive: true },
  referrer: 'no-referrer',
};

export default function BeautyPage() {
  if (process.env.CD_MOCK_DEV === '1') return <MockBeautyPage />;
  const terms = YEONI_BEAUTY_SALE_TERMS;
  return <BeautyIntroduction terms={terms ?? undefined}>
    {terms && <BeautyCheckout terms={terms} />}
    <BeautyOrderPanel />
  </BeautyIntroduction>;
}
