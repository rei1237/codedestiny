import type { Metadata } from 'next';
import styles from './page.module.css';
import KakaoChannelInvite from '../components/KakaoChannelInvite';
import ReadingComic from '../components/webtoon/ReadingComic';
import { readingComics } from '@/lib/brand/reading-comics.mjs';
import { SIGN_PROFILES } from '@/lib/fortune/sign-profiles';
import { yeoniQuestionProducts } from '@/worker/yeongnyangi/payments/catalog';
import { ONE_QUESTION_HREF } from '@/lib/marketing/one-question-entry.mjs';
export const metadata: Metadata = { title: '연이의 이번 주 운세와 채널 소식', description: '꽃돼지 연이와 무료 별자리·띠 주간 운세를 살펴보고, 카카오톡 채널 소식과 광고성 정보 수신 설정을 확인하세요.', robots: { index: false, follow: true } };
const starter = yeoniQuestionProducts().find(p => p.questionPlan === 'core');
export default function ChannelPage() {
  return <main className={styles.page}>
    <header className={styles.welcome}>
      <div>
        <span>꿀꿀운세 · 카카오톡</span>
        <h1>내 운세를 다시 보고 싶을 때</h1>
      </div>
      <img src="/images/home/illustrated/yeoni-character-320.webp" width={104} height={104} alt="" />
    </header>
    <section className={styles.continue} aria-labelledby="channel-continue">
      <h2 id="channel-continue">카카오톡으로 받기</h2>
      <p>보관함에서 원하는 결과의 <strong>카카오톡으로 받기</strong>를 눌러 주세요. 내 카카오톡의 ‘나와의 채팅’에 다시 보는 링크가 도착해요.</p>
      <a className={styles.primary} href="/records/">내 상담 이어보기 <span aria-hidden="true">→</span></a>
      <p className={styles.note}>카카오로 가입하지 않았어도 받을 수 있어요. 상담 내용은 로그인한 뒤에만 보여요.</p>
    </section>
    <section id="kakao-guide" aria-labelledby="kakao-guide-title" style={{ scrollMarginTop: '5rem', wordBreak: 'keep-all' }}>
      <h2 id="kakao-guide-title">{readingComics.kakao.title}</h2>
      <p>{readingComics.kakao.summary}</p>
      <div style={{ maxWidth: '27rem', margin: '0 auto' }}><ReadingComic id="kakao" captions /></div>
    </section>
    {starter && <section className={styles.question}>
      <h2>먼저 연락할까, 조금 더 기다릴까?</h2>
      <p>내 사주나 차트에 나타난 성향을 짚고, 지금 할 수 있는 일까지 함께 살펴봐요.</p>
      <a href={ONE_QUESTION_HREF}>연이의 한 질문 상담 · {starter.priceKRW.toLocaleString('ko-KR')}원부터 <span aria-hidden="true">→</span></a>
    </section>}
    <h2>연이의 이번 주 운세</h2>
    <img src="/assets/kakao-crm/yeoni-weekly.webp" alt="따뜻한 차 한 잔을 건네는 꽃돼지 연이" width={800} height={600} style={{ width: '100%', height: 'auto', borderRadius: 16 }} />
    <a className={styles.primary} href="/today/">연이와 일일·주간 운세 보기</a>
    {(['zodiac', 'animal'] as const).map(kind => <section key={kind}><h2>{kind === 'zodiac' ? '별자리로 보는 이번 주' : '띠로 보는 이번 주'}</h2><nav aria-label={kind === 'zodiac' ? '별자리 운세 선택' : '띠 운세 선택'} style={{ display: 'flex', flexWrap: 'wrap', gap: '.75rem' }}>{SIGN_PROFILES.filter(p => p.kind === kind).map(p => <a key={p.id} href={`/fortune/weekly/${p.id}/`} style={{ padding: '.5rem .8rem', border: '1px solid currentColor', borderRadius: 8, minHeight: 44 }}>{p.nameKo}</a>)}</nav></section>)}
    <p><a href="/yeongnyangi/1000-won-fortune/">영냥이 상담 가격과 구성 보기</a></p>
    <KakaoChannelInvite source="preferences" settings />
    <p style={{ textAlign: 'center' }}><a href="/account/notifications/">광고성 정보 이메일 수신 설정</a></p>
  </main>;
}
