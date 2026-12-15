import ConsultationStory from '@/app/components/ConsultationStory';
import type { Metadata } from 'next';
import { NEO_EDUCATION_PRODUCT, NEO_EDUCATION_SETTINGS, canStartNeoEducationPurchase } from '@/lib/neo-education/product.mjs';
import NeoEducationClient from './NeoEducationClient';
import styles from './neo.module.css';

export const metadata: Metadata = {
  title: NEO_EDUCATION_PRODUCT.title,
  description: NEO_EDUCATION_PRODUCT.subtitle,
  robots: { index: false, follow: false, noarchive: true }, referrer: 'no-referrer',
};

export default function NeoEducationPage() {
  return <main className={styles.page} lang="ko" data-cd-no-trans translate="no">
    <header className={styles.navigation}><a href="/ggulggul/" aria-label="꿀꿀운세 홈으로">꿀꿀운세 <span>별빛의 도서관</span></a><a href="#my-report">내 성장 기록</a></header>
    <section className={styles.hero} aria-labelledby="neo-title">
      <picture className={styles.heroArt}>
        <source media="(max-width: 640px)" srcSet="/images/neo-education/card-640.webp" width="640" height="800" />
        <img src="/images/neo-education/hero-1280.webp" srcSet="/images/neo-education/hero-640.webp 640w, /images/neo-education/hero-1280.webp 1280w, /images/neo-education/hero-1672.webp 1672w" sizes="100vw" width="1672" height="941" alt="별빛 도서관에서 빛나는 책을 펼치는 인간형 네오" fetchPriority="high" />
      </picture>
      <div className={styles.heroCopy}><p className={styles.eyebrow}>NEO’S CELESTIAL LIBRARY</p><h1 id="neo-title">네오의<br />별빛 진로 지도</h1><p className={styles.subtitle}>{NEO_EDUCATION_PRODUCT.subtitle}</p>
        <p className={styles.introduction}>아이마다 빛나는 별은 다릅니다.</p><p>누군가는 깊이 이해하며 성장하고,<br />누군가는 직접 경험하며 자신의 길을 발견합니다.</p><p>아이에게 하나의 미래를 정해 주기보다,<br />더 많은 가능성을 발견할 수 있도록<br className={styles.mobileBreak} /> 함께 지도를 펼쳐 보겠습니다.</p>
        <div className={styles.actions}><a className={styles.primary} href="#intake">상담 준비하기 <span aria-hidden="true">↗</span></a><a className={styles.secondary} href="#sample">성장 가이드북 미리보기</a></div>
        <p className={styles.small}>{!canStartNeoEducationPurchase() && '신규 판매 준비 중 · '}단건 결제 {NEO_EDUCATION_SETTINGS.priceKRW.toLocaleString('ko-KR')}원</p>
      </div>
    </section>
    <section className={styles.promise} aria-label="제공 내용"><span>학업운과 학습 성향</span><span>자미두수 진로 적성</span><span>잘 맞는 환경과 덜 맞는 환경</span><span>전공과 진로 탐색</span><span>시기별 성장 로드맵 · 대운과 대한</span><span>부모의 교육 가이드</span></section>
    <ConsultationStory product="neo-education" />
    <NeoEducationClient />
    <section className={styles.notice} aria-labelledby="neo-use"><p className={styles.eyebrow}>BEFORE YOU BEGIN</p><h2 id="neo-use">함께 읽어 주세요</h2>
      <p>전통 명리학 해석과 일반적인 학습·진로 정보를 제공하는 생성형 AI 콘텐츠입니다. 네오는 꿀꿀운세의 가상 명리학 안내 캐릭터입니다.</p>
      <p>지능·심리·적성 검사, 의료적 진단, 공식 학생 평가를 대신하지 않으며 성적·합격·취업을 보장하지 않습니다. 아이의 의사와 실제 경험을 함께 살펴봐 주세요.</p>
      <p>리포트는 네오가 아이의 사주와 자미두수 명반을 직접 풀어 드리는 상담으로 씁니다. 사주 풀이는 전통 명리학의 해석이고, 분야·전공 정보는 공식 자료를 바탕으로 고른 탐색 예시이며 추천 순위나 적합도 점수가 아닙니다. 출생 시각을 모르면 자미두수와 시기 풀이 대신 해마다 조정하는 성장 계획을 드립니다.</p>
      <p>만 14세 미만 자녀는 법정대리인이 동의한 뒤 법정대리인 명의 카드 단건 결제로 법정대리인 확인을 마칩니다(개인정보 보호법 시행령 제17조의2). 만 14세 이상 자녀는 본인이 이메일 링크로 직접 동의한 뒤 신청할 수 있습니다. 문의할 때 주민등록번호나 가족관계증명서를 보내지 마세요.</p>
      <p>성인 보호자를 위한 가정용 탐색 콘텐츠입니다. 학생 선발·평가·배정 용도로 제공하지 않습니다. 자녀 동의가 확인되지 않으면 개인화 리포트를 만들지 않습니다.</p>
      <p>정상 결과가 저장되어 접근 가능해지기 전에는 취소를 요청할 수 있습니다. 생성 시작만으로 환급을 제한하지 않으며, 미제공·하자·누락에 대한 법정 권리는 유지됩니다.</p>
      <div className={styles.actions}><a href="/neo-education/policy/">상품 이용·개인정보 안내</a><a href="/contact/">권리 행사·환급 문의</a><a href="/records/">통합 보관함</a></div>
    </section>
    <footer className={styles.footer}>꿀꿀운세 · NEO’S PREMIUM REPORT<br />아이의 미래를 정하는 책이 아니라, 함께 가능성을 찾아가는 기록.</footer>
  </main>;
}
