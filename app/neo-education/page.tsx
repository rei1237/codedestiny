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
    <header className={styles.navigation}><a href="/ggulggul/" aria-label="꿀꿀운세 홈으로">꿀꿀운세 <span suppressHydrationWarning data-cd-copy="guide.neo-education.title">별빛의 도서관</span></a><a href="#my-report" suppressHydrationWarning data-cd-copy="guide.neo-education.records">내 성장 기록</a></header>
    <ConsultationStory product="neo-education" startHref="#intake"
      price={`${canStartNeoEducationPurchase() ? '' : '신규 판매 준비 중 · '}단건 결제 ${NEO_EDUCATION_SETTINGS.priceKRW.toLocaleString('ko-KR')}원`} />
    <div className={styles.actions}><a className={styles.secondary} href="#sample" suppressHydrationWarning data-cd-copy="guide.neo-education.preview">성장 가이드북 미리보기</a></div>
    <section className={styles.promise} aria-label="제공 내용"><span suppressHydrationWarning data-cd-copy="guide.neo-education.education">학업운과 학습 성향</span><span suppressHydrationWarning data-cd-copy="guide.neo-education.skill">자미두수 진로 적성</span><span suppressHydrationWarning data-cd-copy="guide.neo-education.environment">잘 맞는 환경과 덜 맞는 환경</span><span suppressHydrationWarning data-cd-copy="guide.neo-education.career">전공과 진로 탐색</span><span suppressHydrationWarning data-cd-copy="guide.neo-education.stages">시기별 성장 로드맵 · 대운과 대한</span><span suppressHydrationWarning data-cd-copy="guide.neo-education.parent">부모의 교육 가이드</span></section>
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
