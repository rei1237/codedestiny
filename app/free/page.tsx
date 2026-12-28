import type {Metadata} from 'next';
import {Fragment} from 'react';
import Image from 'next/image';
import {pageOpenGraph} from '@/lib/seo/page-open-graph';
import {FREE_PROMO,FREE_PROMO_COPY_KO as KO,FREE_PROMO_GROUPS,FREE_PROMO_CATALOG,freePromoItemHref,freePromoEndDateIso,freePromoItemStaysFree} from '@/lib/marketing/free-promo.mjs';
import FortunePromoCopy,{FortunePromoPending} from '../components/FortunePromoCopy';
import {FREE_FORTUNE_PROMO_EXPIRES_AT} from '@/lib/payment/free-fortune-policy.mjs';
import {FREE_LIST_PAGE_ENABLED} from '@/lib/guided-flow/flags.mjs';
import styles from './free.module.css';

// R1 무료 목록 단독 페이지(2026-11-21 승인). 6단계 카드 목록(FreePromoBanner)과 같은 데이터·주소·포스터를 쓴다.
// 🔴 표시 전용: 무료 여부는 lib/payment/free-fortune-policy.mjs 가 정한다. FREE_LIST_PAGE_ENABLED=false 면 noindex(사이트맵·/ggulggul/ 링크도 빠진다).
const url='https://code-destiny.com/free/';
const count=FREE_PROMO_GROUPS.reduce((n,group)=>n+group.items.length,0);
const date=freePromoEndDateIso(FREE_PROMO.endsAt);
const catalog=FREE_PROMO_CATALOG as Record<string,{image:string;description:string;minutes:number}|undefined>;
// 행사 한정 배지·종료일·카드는 브라우저 시계를 읽은 뒤(하이드레이션 뒤)에야 그려져 아래 내용을 밀었다. 첫 HTML 에는 내용 없는 빈 자리(styles.hold)만 두고,
// 이 스크립트가 행사 중일 때만 main 에 표시를 붙여 자리를 차지하게 한다. 행사가 끝난 뒤 받은 화면에는 자리가 생기지 않고, 시계를 읽으면 자리는 DOM 에서 빠진다.
const holdScript=`if(Date.now()<${Date.parse(FREE_FORTUNE_PROMO_EXPIRES_AT)})document.currentScript.parentElement.setAttribute("data-promo-hold","on")`;
export const metadata:Metadata={
 title:'무료 운세 전체 목록 | 사주·타로·자미두수·점성술 · 꿀꿀 운세',
 description:'무료로 시작할 수 있는 사주와 타로, 자미두수·숙요점·베다점·점성술을 살펴보세요. 풀이마다 다루는 주제와 예상 소요 시간을 비교해 내 고민에 맞는 운세를 골라 보세요.',
 alternates:{canonical:url},
 robots:FREE_LIST_PAGE_ENABLED?undefined:{index:false,follow:true},
 openGraph:{...pageOpenGraph(url),title:'무료 운세 전체 목록 · 꿀꿀 운세',description:'무료로 시작할 수 있는 운세와 각 풀이의 구성을 한곳에서 확인하세요.'},
};
export default function FreeListPage(){return <main className={styles.page} suppressHydrationWarning>
 <FortunePromoPending><script dangerouslySetInnerHTML={{__html:holdScript}}/></FortunePromoPending>
 <div className={styles.wrap}>
  <nav className={styles.top} aria-label="페이지 이동"><a href="/">꿀꿀 운세</a><a href="/ggulggul/">꿀꿀 운세 메인</a></nav>
  <header className={styles.hero}>
   <FortunePromoPending><p className={`${styles.badge} ${styles.hold}`} aria-hidden="true">&nbsp;</p></FortunePromoPending>
   <FortunePromoCopy><p className={styles.badge}>{KO.badge}</p></FortunePromoCopy>
   <h1>무료 운세 전체 목록</h1>
   <p className={styles.lead}><FortunePromoCopy after="무료로 시작할 수 있는 운세를 모았어요.">사주부터 타로와 세계 운세까지, 지금 무료로 시작할 수 있는 운세 {count}가지를 모았어요.</FortunePromoCopy> 마음이 가는 카드를 골라 보세요.<FortunePromoPending><span className={styles.hold} aria-hidden="true"/></FortunePromoPending></p>
   <FortunePromoPending><p className={`${styles.until} ${styles.hold}`} aria-hidden="true">&nbsp;</p></FortunePromoPending>
   <FortunePromoCopy><p className={styles.until}>{KO.until.replace('{date}',date)}</p></FortunePromoCopy>
  </header>
  {FREE_PROMO_GROUPS.map(group=><section className={styles.group} key={group.id} aria-labelledby={`free-${group.id}`}>
   <h2 id={`free-${group.id}`}>{KO[group.labelKey as keyof typeof KO]}</h2>
   <ul className={styles.catalog}>{group.items.map(item=>{const href=freePromoItemHref(item),meta=catalog[item.id];const card=<li key={item.id}>
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- legacy shell navigation */}
    <a className={styles.entry} href={href} data-cd-free-promo-item={item.id}>{meta&&<span className={styles.poster}><Image src={meta.image} width={320} height={213} sizes="120px" alt=""/></span>}<span className={styles.entryCopy}><strong>{item.ko}</strong>{meta&&<span className={styles.entryDesc}>{meta.description}</span>}<span className={styles.entryFoot}><span className={styles.free}>{KO.freeBadge}</span>{meta&&<span>{KO.minutes.replace('{n}',String(meta.minutes))}</span>}</span></span></a>
   </li>;return freePromoItemStaysFree(item) ? card : <Fragment key={item.id}><FortunePromoCopy>{card}</FortunePromoCopy><FortunePromoPending><li className={styles.hold} aria-hidden="true"/></FortunePromoPending></Fragment>;})}</ul>
  </section>)}
  <section className={styles.notes} aria-labelledby="free-notes">
   <h2 id="free-notes">무료 범위 안내</h2>
   <FortunePromoCopy after={<p>기본 탐색에서 별도 상품을 선택하면 이용 조건을 확인할 수 있어요.</p>}><p>{KO.note}</p></FortunePromoCopy>
   <p>사주 계열 항목은 생년월일시를 한 번 입력하면 같은 결과 화면에서 이어서 볼 수 있어요. 결과를 보관함에 저장하려면 로그인이 필요해요.</p>
  </section>
  {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- legacy shell navigation */}
  <footer className={styles.bottom}><a href="/saju/free/">무료 만세력 기본 풀이 시작하기</a><a href="/today/" suppressHydrationWarning data-cd-copy="guide.free.today">오늘의 운세 보기</a><a href="/ggulggul/" suppressHydrationWarning data-cd-copy="guide.free.home">꿀꿀 운세 메인으로</a></footer>
 </div>
</main>}
