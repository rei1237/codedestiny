import { SAME_DAY_DELIVERY, SAME_DAY_NOTICE } from '@/lib/consultation-delivery.mjs';
import ConsultationStory from '@/app/components/ConsultationStory';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { YEONI_BEAUTY_PRODUCT } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_POLICY } from '@/lib/lifestyle/yeoni-beauty-policy.mjs';
import type { resolveYeoniBeautySaleTerms } from '@/lib/lifestyle/yeoni-beauty-sale.mjs';
import { beautyContent } from '@/lib/lifestyle/yeoni-beauty-catalog.mjs';

import BeautyInputPreview from '../dev/yeoni-beauty/BeautyInputPreview';
import styles from '../dev/yeoni-beauty/preview.module.css';

export const metadata: Metadata = {
  title: `${YEONI_BEAUTY_PRODUCT.title} 미리보기`,
  description: '연이와 살펴보는 천연 화장품 만들기와 피부 관리, 오행별 색.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const portrait = '/images/yeoni-beauty/moonlit-beauty-yeoni-v1-720.webp';
const amount = new Intl.NumberFormat('ko-KR').format(YEONI_BEAUTY_PRODUCT.priceKRW);

const sample = [
  { heading: '미지근한 물과 손끝 세안', caption: beautyContent('morning-water')?.summary, detail: '손끝으로 부드럽게 씻고, 깨끗한 수건으로 톡톡 눌러 마무리해요.' },
  { heading: '사주로 고른 장밋빛', caption: '수(水) 테마에서 차분한 장밋빛을 골랐어요. 평소 쓰던 립 컬러나 스카프로 먼저 비교해 보세요.' },
  { heading: '천연 화장품을 만들기 전', caption: '사용할 부위를 정하고 원료 표시와 비어 있는 용기를 함께 살펴봐요.', detail: '모의 결과에서는 도구 준비부터 완성까지 그림으로 확인할 수 있어요.' },
];

export default function YeoniBeautyPage() {
  if (process.env.CD_MOCK_DEV !== '1') notFound();
  return <BeautyIntroduction preview><BeautyInputPreview /></BeautyIntroduction>;
}

export function BeautyCareIllustration() {
  return <Image className={styles.scene} src="/images/yeoni-beauty/care-water-v1.webp" width={480} height={480}
    loading="lazy" alt="연이가 세안할 미지근한 물을 손에 받는 모습"
    sizes="(max-width: 720px) 90vw, 480px" />;
}

export function BeautyIntroduction({ children, preview = false, terms }: {
  children: ReactNode;
  preview?: boolean;
  terms?: NonNullable<ReturnType<typeof resolveYeoniBeautySaleTerms>>;
}) {
  return (
    <main className={styles.page} lang="ko" translate="no" data-cd-no-trans>
      <nav className={styles.crumb} aria-label="이전 메뉴">
        <Link href="/ggulggul/#cdSignatureConsult" prefetch={false}>대표 상담</Link>
        <span aria-hidden="true">·</span>
        <Link href="/records/" prefetch={false}>내 보관함</Link>
      </nav>
      <header className={styles.hero}>
        <div className={styles.heroArt}>
          <Image src={portrait} alt="달빛 화장대에서 분홍빛 색조 팔레트와 브러시를 든 인간형 연이" width={720} height={480}
            priority sizes="(max-width: 600px) 85vw, 420px" />
          <span className={styles.moon} aria-hidden="true" />
        </div>
        <div className={styles.heroCopy}>
          <p className={styles.tag}>연이 · 가상 뷰티 가이드</p>
          <h1>{YEONI_BEAUTY_PRODUCT.title}</h1>
          <p className={styles.subtitle}>당신의 아우라는 무슨 색일까요?</p>
          <p>같은 얼굴인데 셔츠를 갈아입으면 눈빛까지 달라 보일 때가 있어요. 연이와 사주 오행에서 색을 골라 옷과 립에 맞춰 보고, 내 생활에 맞는 관리법도 찾아봐요.</p>
          <div className={styles.actions}>
            <a className={styles.primary} href="#beauty-order">내 아우라 스타일 보기</a>
            <a className={styles.secondary} href="#beauty-sample">결과 예시 보기</a>
          </div>
          {preview ? <p className={styles.previewNote}>모의 미리보기 · 단건 설정 가격 {amount}원 · 실제 청구 없음</p>
            : terms?.methods.includes('single_purchase') && <p className={styles.previewNote}>단건 결제 {amount}원</p>}
        </div>
      </header>

      <ConsultationStory product="yeoni-beauty" />

      <section className={styles.sample} id="beauty-sample" aria-labelledby="sample-heading">
        <div className={styles.sectionLead}>
          <p className={styles.tag}>가상 결과 예시</p>
          <h2 id="sample-heading">연이가 정리한 아침의 한 장</h2>
          <p>수(水) 테마가 나온 가상 프로필로 만든 예시예요. 관리 시간은 3분을 골랐어요.</p>
        </div>
        <BeautyCareIllustration />
        <dl className={styles.previewCards}>
          {sample.map(({ heading, caption, detail }) => <div key={heading}><dt>{heading}</dt><dd>
            <p>{caption}</p>{detail && <p>{detail}</p>}
          </dd></div>)}
        </dl>
      </section>

      <section className={styles.panel} aria-labelledby="guide-heading">
        <div className={styles.sectionLead}><h2 id="guide-heading">레시피를 받기 전에</h2></div>
        <dl className={styles.terms}>
          <div><dt>제공 항목</dt><dd>{YEONI_BEAUTY_POLICY.includes}</dd></div>
          <div><dt>AI 활용과 범위</dt><dd>{YEONI_BEAUTY_POLICY.scope}</dd></div>
          <div><dt>제공 시기</dt><dd>{terms?.deliveryRule === SAME_DAY_DELIVERY ? SAME_DAY_NOTICE : terms ? `결제 확인 후 ${terms.providedWithinMinutes}분 이내에 열 수 있어요.` : YEONI_BEAUTY_POLICY.delivery}</dd></div>
          <div><dt>재열람</dt><dd>{terms ? '서비스 운영 기간 동안 구매자 계정의 보관함에서 다시 볼 수 있어요.'
            : '이 브라우저의 같은 모의 세션에서 저장된 결과를 다시 볼 수 있어요. 모의 서버를 재시작하면 테스트 기록이 초기화돼요. 운영 재열람 세부 조건은 확인 중이에요.'}</dd></div>
          <div><dt>취소·환급</dt><dd>{YEONI_BEAUTY_POLICY.cancellation} {YEONI_BEAUTY_POLICY.remedies} <Link href="/contact/" prefetch={false}>고객센터</Link></dd></div>
          <div><dt>개인정보</dt><dd>{YEONI_BEAUTY_POLICY.privacy} <Link href="/privacy/" prefetch={false}>개인정보처리방침</Link></dd></div>
        </dl>
      </section>

      {children}
    </main>
  );
}
