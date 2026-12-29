import type {Metadata} from 'next';
import {pageOpenGraph} from '@/lib/seo/page-open-graph';
import {FREE_PROMO,FREE_PROMO_COPY_KO as KO,freePromoEndDateIso} from '@/lib/marketing/free-promo.mjs';
import registry from '@/lib/marketing/yehwa-home.generated.json';
import catalog from '@/public/i18n/ko/catalog.json';
import {explore as copy} from '@/public/i18n/ko/explore.json';
import {IS_APP_BUILD} from '@/lib/app-build-target';
import {exploreCards} from '@/lib/marketing/explore-cards.mjs';
import {TOPIC_IDS,fill,isFree} from '@/lib/marketing/explore-view.mjs';
import FortunePromoCopy,{FortunePromoPending} from '../components/FortunePromoCopy';
import FreeCards from '../components/explore/FreeCards';
import explore from '../components/explore/Explore.module.css';
import {FREE_FORTUNE_PROMO_EXPIRES_AT} from '@/lib/payment/free-fortune-policy.mjs';
import {FREE_LIST_PAGE_ENABLED} from '@/lib/guided-flow/flags.mjs';
import styles from './free.module.css';

// R1 무료 목록 단독 페이지(2026-11-21 승인). 둘러보기(/ggulggul/services/)와 같은 데이터·카드에서 무료인 것만 모은다.
// 🔴 표시 전용: 무료 여부는 lib/payment/free-fortune-policy.mjs 가 정한다. FREE_LIST_PAGE_ENABLED=false 면 noindex(사이트맵·/ggulggul/ 링크도 빠진다).
const url='https://code-destiny.com/free/';
type Card={id:string;t:string[];read?:boolean};
const cards=(exploreCards(registry,catalog,{app:IS_APP_BUILD}) as Card[]).filter(card=>!card.read&&isFree(card,true));
const topics=copy.topic as Record<string,string>;
const groups=(TOPIC_IDS as string[]).map(id=>({id,title:topics[id],cards:cards.filter(card=>card.t[0]===id)})).filter(group=>group.cards.length);
const date=freePromoEndDateIso(FREE_PROMO.endsAt);
const until=fill(copy.price.until,{date:new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric'}).format(Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT)-1)});
// 행사 한정 배지·종료일은 브라우저 시계를 읽은 뒤(하이드레이션 뒤)에야 그려져 아래 내용을 밀었다. 첫 HTML 에는 내용 없는 빈 자리(styles.hold)만 두고,
// 이 스크립트가 행사 중일 때만 main 에 표시를 붙여 자리를 차지하게 한다. 무료 기간에만 무료인 카드(data-dated)도 이 표시가 있을 때만 보인다.
const holdScript=`if(Date.now()<${Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT)})document.currentScript.parentElement.setAttribute("data-promo-hold","on")`;
export const metadata:Metadata={
 title:'무료 운세 전체 목록 | 사주·타로·자미두수·점성술 · 꿀꿀 운세',
 description:'무료로 시작할 수 있는 사주와 타로, 자미두수·숙요점·베다점·점성술을 살펴보세요. 풀이마다 다루는 질문과 필요한 정보를 비교해 내 고민에 맞는 운세를 골라 보세요.',
 alternates:{canonical:url},
 robots:FREE_LIST_PAGE_ENABLED?undefined:{index:false,follow:true},
 openGraph:{...pageOpenGraph(url),title:'무료 운세 전체 목록 · 꿀꿀 운세',description:'무료로 시작할 수 있는 운세와 각 풀이의 구성을 한곳에서 확인하세요.'},
};
export default function FreeListPage(){return <main className={`${explore.page} ${styles.page}`} suppressHydrationWarning>
 <FortunePromoPending><script dangerouslySetInnerHTML={{__html:holdScript}}/></FortunePromoPending>
 <div className={explore.wrap}>
  {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- legacy shell navigation */}
  <nav className={styles.top} aria-label="페이지 이동"><a href="/">꿀꿀 운세</a><a href="/ggulggul/services/">둘러보기</a></nav>
  <header className={styles.hero}>
   <FortunePromoPending><p className={`${styles.badge} ${styles.hold}`} aria-hidden="true">&nbsp;</p></FortunePromoPending>
   <FortunePromoCopy><p className={styles.badge}>{KO.badge}</p></FortunePromoCopy>
   <h1>무료 운세 전체 목록</h1>
   <p className={styles.lead}><FortunePromoCopy after="무료로 시작할 수 있는 운세를 모았어요.">사주부터 타로와 세계 운세까지, 지금 무료로 시작할 수 있는 운세 {cards.length}가지를 모았어요.</FortunePromoCopy> 마음이 가는 카드를 골라 보세요.<FortunePromoPending><span className={styles.hold} aria-hidden="true"/></FortunePromoPending></p>
   <FortunePromoPending><p className={`${styles.until} ${styles.hold}`} aria-hidden="true">&nbsp;</p></FortunePromoPending>
   <FortunePromoCopy><p className={styles.until}>{KO.until.replace('{date}',date)}</p></FortunePromoCopy>
  </header>
  <FreeCards groups={groups} copy={{by:copy.by,need:copy.need,price:copy.price}} until={until}/>
  <section className={styles.notes} aria-labelledby="free-notes">
   <h2 id="free-notes">무료 범위 안내</h2>
   <FortunePromoCopy after={<p>기본 탐색에서 별도 상품을 선택하면 이용 조건을 확인할 수 있어요.</p>}><p>{KO.note}</p></FortunePromoCopy>
   <p>사주 계열 항목은 생년월일시를 한 번 입력하면 같은 결과 화면에서 이어서 볼 수 있어요. 결과를 보관함에 저장하려면 로그인이 필요해요.</p>
  </section>
  {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- legacy shell navigation */}
  <footer className={styles.bottom}><a href="/saju/free/">무료 만세력 기본 풀이 시작하기</a><a href="/ggulggul/?action=cdOneStepFreeSajuEntry&section=compatCard">무료 사주 궁합 보기</a><a href="/ziwei/chart/">자미두수 명반 보기</a><a href="/today/" suppressHydrationWarning data-cd-copy="guide.free.today">오늘의 운세 보기</a><a href="/ggulggul/" suppressHydrationWarning data-cd-copy="guide.free.home">꿀꿀 운세 메인으로</a></footer>
 </div>
</main>}
