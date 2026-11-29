import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { YEONI_BEAUTY_PRODUCT } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import { YEONI_BEAUTY_POLICY } from '@/lib/lifestyle/yeoni-beauty-policy.mjs';
import { beautyContent } from '@/lib/lifestyle/yeoni-beauty-catalog.mjs';
import BeautyInputPreview from '../dev/yeoni-beauty/BeautyInputPreview';
import styles from '../dev/yeoni-beauty/preview.module.css';

export const metadata: Metadata = {
  title: `${YEONI_BEAUTY_PRODUCT.title} 미리보기`,
  description: '연이와 살펴보는 오행 테마, 화장품 선택 기준, 아침과 저녁 관리 순서.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const portrait = '/images/master-profiles/yeoni-love-portrait.webp';
const amount = new Intl.NumberFormat('ko-KR').format(YEONI_BEAUTY_PRODUCT.priceKRW);
const sample = [
  { heading: '오행 테마', item: null, caption: '수(水) · 잔잔한 물결. 부드러운 청색을 오늘 관리의 테마로 골라요.' },
  { heading: '아침 순서', item: beautyContent('morning-water'), caption: '관리 시간이 짧을 때 시작할 수 있는 세안 순서예요.' },
  { heading: '보유 제품부터', item: beautyContent('budget-first'), caption: '이미 가지고 있는 제품의 표시를 먼저 읽는 선택이에요.' },
];

export default function YeoniBeautyPage() {
  if (process.env.CD_MOCK_DEV !== '1') notFound();
  return (
    <main className={styles.page} lang="ko" translate="no" data-cd-no-trans>
      <nav className={styles.crumb} aria-label="이전 메뉴">
        <Link href="/ggulggul/#cdSignatureConsult" prefetch={false}>대표 상담</Link>
        <span aria-hidden="true">·</span>
        <Link href="/recipes/" prefetch={false}>먹는 레시피</Link>
      </nav>
      <header className={styles.hero}>
        <div className={styles.heroArt}>
          <Image src={portrait} alt="아이보리 꽃무늬 한복을 입은 인간형 연이" width={600} height={720}
            priority sizes="(max-width: 600px) 85vw, 420px" />
          <span className={styles.moon} aria-hidden="true" />
        </div>
        <div className={styles.heroCopy}>
          <p className={styles.tag}>연이 · 가상 뷰티 가이드</p>
          <h1>{YEONI_BEAUTY_PRODUCT.title}</h1>
          <p className={styles.subtitle}>나를 가꾸는 시간, 내게 맞는 루틴부터</p>
          <p>전통 오행 테마와 일반적인 미용 정보를 바탕으로 화장품 선택 기준과 홈케어를 정리해 드려요.</p>
          <div className={styles.actions}>
            <a className={styles.primary} href="#beauty-order">연이의 뷰티 레시피 받기</a>
            <a className={styles.secondary} href="#beauty-sample">결과 예시 보기</a>
          </div>
          <p className={styles.previewNote}>모의 미리보기 · 단건 설정 가격 {amount}원 · 실제 청구 없음</p>
        </div>
      </header>

      <section className={styles.sample} id="beauty-sample" aria-labelledby="sample-heading">
        <div className={styles.sectionLead}>
          <p className={styles.tag}>가상 결과 예시</p>
          <h2 id="sample-heading">연이가 정리한 아침의 한 장</h2>
          <p>가상 프로필의 수 테마와 3분 선택을 사용한 예시예요.</p>
        </div>
        <Image className={styles.scene} src="/images/yeoni-beauty/moonlit-vanity-v1-900.webp" width={900} height={600}
          loading="lazy" alt="달빛이 드는 화장대에서 브러시를 든 인간형 연이와 꽃돼지 연이"
          sizes="(max-width: 720px) 90vw, 820px" />
        <dl className={styles.previewCards}>
          {sample.map(({ heading, item, caption }) => <div key={heading}><dt>{heading}</dt><dd>
            <p>{caption}</p>{item && <p>{item.summary}</p>}
          </dd></div>)}
        </dl>
      </section>

      <section className={styles.panel} aria-labelledby="guide-heading">
        <div className={styles.sectionLead}><h2 id="guide-heading">레시피를 받기 전에</h2></div>
        <dl className={styles.terms}>
          <div><dt>제공 항목</dt><dd>{YEONI_BEAUTY_POLICY.includes}</dd></div>
          <div><dt>AI 활용과 범위</dt><dd>{YEONI_BEAUTY_POLICY.scope}</dd></div>
          <div><dt>제공 시기</dt><dd>{YEONI_BEAUTY_POLICY.delivery}</dd></div>
          <div><dt>재열람</dt><dd>이 브라우저의 같은 모의 세션에서 저장된 결과를 다시 볼 수 있어요. 모의 서버를 재시작하면 테스트 기록이 초기화돼요. 운영 재열람 세부 조건은 확인 중이에요.</dd></div>
          <div><dt>취소·환급</dt><dd>{YEONI_BEAUTY_POLICY.cancellation} {YEONI_BEAUTY_POLICY.remedies} <Link href="/contact/" prefetch={false}>고객센터</Link></dd></div>
          <div><dt>개인정보</dt><dd>{YEONI_BEAUTY_POLICY.privacy}</dd></div>
        </dl>
      </section>

      <BeautyInputPreview />
    </main>
  );
}
