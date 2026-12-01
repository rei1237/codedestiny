import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { YEONI_BEAUTY_PRODUCT } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_POLICY } from '@/lib/lifestyle/yeoni-beauty-policy.mjs';
import type { resolveYeoniBeautySaleTerms } from '@/lib/lifestyle/yeoni-beauty-sale.mjs';
import { beautyContent } from '@/lib/lifestyle/yeoni-beauty-catalog.mjs';
import { buildBeautySuggestions } from '@/lib/lifestyle/yeoni-beauty-suggestions.mjs';
import BeautyInputPreview from '../dev/yeoni-beauty/BeautyInputPreview';
import styles from '../dev/yeoni-beauty/preview.module.css';

export const metadata: Metadata = {
  title: `${YEONI_BEAUTY_PRODUCT.title} 미리보기`,
  description: '연이와 살펴보는 오행 테마, 화장품 선택 기준, 아침과 저녁 관리 순서.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const portrait = '/images/yeoni-beauty/moonlit-beauty-yeoni-v1-720.webp';
const amount = new Intl.NumberFormat('ko-KR').format(YEONI_BEAUTY_PRODUCT.priceKRW);
const example = buildBeautySuggestions('water', 3);
const sample = [
  { heading: example.makeup.product, caption: example.makeup.step, detail: example.makeup.why },
  { heading: '아침 관리', caption: beautyContent('morning-water')?.summary },
  { heading: example.foodSuggestions.items[0].title, caption: example.foodSuggestions.items[0].reason },
];

export default function YeoniBeautyPage() {
  if (process.env.CD_MOCK_DEV !== '1') notFound();
  return <BeautyIntroduction preview><BeautyInputPreview /></BeautyIntroduction>;
}

export function BeautyMakeupIllustration() {
  return <Image className={styles.scene} src="/images/yeoni-beauty/moonlit-makeup-v1-720.webp" width={720} height={480}
    loading="lazy" alt="달빛이 드는 화장대에서 분홍빛 블러셔와 브러시를 든 꽃돼지 연이"
    sizes="(max-width: 720px) 90vw, 720px" />;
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
        <Link href="/recipes/" prefetch={false}>오행 요리</Link>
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
          <p className={styles.subtitle}>나를 가꾸는 시간, 내게 맞는 루틴부터</p>
          <p>어떤 색으로 화장할지, 어떤 화장품을 고를지 함께 살펴봐요. 오행 테마에 어울리는 음식도 추천해 드려요.</p>
          <div className={styles.actions}>
            <a className={styles.primary} href="#beauty-order">연이의 뷰티 레시피 받기</a>
            <a className={styles.secondary} href="#beauty-sample">결과 예시 보기</a>
          </div>
          {preview ? <p className={styles.previewNote}>모의 미리보기 · 단건 설정 가격 {amount}원 · 실제 청구 없음</p>
            : terms?.methods.includes('single_purchase') && <p className={styles.previewNote}>단건 결제 {amount}원</p>}
        </div>
      </header>

      <section className={styles.sample} id="beauty-sample" aria-labelledby="sample-heading">
        <div className={styles.sectionLead}>
          <p className={styles.tag}>가상 결과 예시</p>
          <h2 id="sample-heading">연이가 정리한 아침의 한 장</h2>
          <p>수(水) 테마가 나온 가상 프로필로 만든 예시예요. 관리 시간은 3분을 골랐어요.</p>
        </div>
        <BeautyMakeupIllustration />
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
          <div><dt>제공 시기</dt><dd>{terms ? `결제 확인 후 ${terms.providedWithinMinutes}분 이내에 열 수 있어요.` : YEONI_BEAUTY_POLICY.delivery}</dd></div>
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
