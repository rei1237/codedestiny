import { deriveBeautyReading } from '@/worker/yeoni-beauty/profile';
import { buildAuraLetter } from '@/worker/yeoni-beauty/aura';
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

import BeautyInputPreview from '../dev/yeoni-beauty/BeautyInputPreview';
import styles from '../dev/yeoni-beauty/preview.module.css';

export const metadata: Metadata = {
  title: `${YEONI_BEAUTY_PRODUCT.title} 미리보기`,
  description: '연이와 살펴보는 오행 배색과 화장품, 신살에서 살피는 표현 습관.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const amount = new Intl.NumberFormat('ko-KR').format(YEONI_BEAUTY_PRODUCT.priceKRW);

// A fictional chart uses the same calculation and copy as a purchased aura edition.
const sampleReading = deriveBeautyReading({
  birth:{year:1990,month:1,day:15,hour:9,minute:30,timeUnknown:false,calType:'solar'},
  location:{label:'서울',tz:'Asia/Seoul',lng:126.98},
});
const sample = sampleReading && buildAuraLetter(sampleReading.theme, sampleReading.aura,
  {routineMinutes:3,texturePreference:'light',fragrancePreference:'fragrance_free'});

export default function YeoniBeautyPage() {
  if (process.env.CD_MOCK_DEV !== '1') notFound();
  return <BeautyIntroduction preview><BeautyInputPreview /></BeautyIntroduction>;
}

export function BeautyCareIllustration() {
  return <Image className={styles.scene} src="/images/yeoni-beauty/moonlit-makeup-v1-720.webp" width={720} height={480}
    loading="lazy" alt="팔레트를 펼치고 브러시로 색을 고르는 꽃돼지 연이"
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
      <ConsultationStory product="yeoni-beauty" startHref={terms || preview ? "#beauty-order" : "#beauty-sample"}
        action={terms || preview ? "내 아우라 스타일 보기" : "결과 예시 보기"}
        price={preview ? `모의 미리보기 · 단건 설정 가격 ${amount}원 · 실제 청구 없음`
          : !terms ? '새 주문 준비 중 · 기존 주문은 보관함에서 확인해 주세요.'
          : terms.methods.includes('single_purchase') ? `단건 결제 ${amount}원` : undefined} />

      <section className={styles.sample} id="beauty-sample" aria-labelledby="sample-heading">
        <div className={styles.sectionLead}>
          <p className={styles.tag}>가상 결과 예시</p>
          <h2 id="sample-heading">연이가 정리한 아침의 한 장</h2>
          <p>가상 명식으로 실제 리포트를 구성했어요. 가벼운 제형과 향료 무첨가를 골랐고 준비 시간은 3분이에요.</p>
        </div>
        <BeautyCareIllustration />
        {sample && <div className={styles.previewCards}>{sample.letter.chapters.map(chapter =>
          <details key={chapter.id}><summary>{chapter.title}</summary>
            {chapter.sections[0].paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </details>)}</div>}
      </section>

      <section className={styles.panel} aria-labelledby="guide-heading">
        <div className={styles.sectionLead}><h2 id="guide-heading">리포트를 받기 전에</h2></div>
        <dl className={styles.terms}>
          <div><dt>제공 항목</dt><dd>{YEONI_BEAUTY_POLICY.includes}</dd></div>
          <div><dt>명리 풀이의 범위</dt><dd>{YEONI_BEAUTY_POLICY.scope}</dd></div>
          <div><dt>제공 시기</dt><dd>{terms?.deliveryRule === SAME_DAY_DELIVERY ? SAME_DAY_NOTICE : terms ? `결제 확인 후 ${terms.providedWithinMinutes}분 이내에 열 수 있어요.` : YEONI_BEAUTY_POLICY.delivery}</dd></div>
          <div><dt>재열람</dt><dd>{!preview ? '서비스 운영 기간 동안 구매자 계정의 보관함에서 다시 볼 수 있어요.'
            : '이 브라우저의 같은 모의 세션에서 저장된 결과를 다시 볼 수 있어요. 모의 서버를 재시작하면 테스트 기록이 초기화돼요. 운영 재열람 세부 조건은 확인 중이에요.'}</dd></div>
          <div><dt>취소·환급</dt><dd>{YEONI_BEAUTY_POLICY.cancellation} {YEONI_BEAUTY_POLICY.remedies} <Link href="/contact/" prefetch={false}>고객센터</Link></dd></div>
          <div><dt>개인정보</dt><dd>{YEONI_BEAUTY_POLICY.privacy} <Link href="/privacy/" prefetch={false}>개인정보처리방침</Link></dd></div>
        </dl>
      </section>

      {children}
    </main>
  );
}
