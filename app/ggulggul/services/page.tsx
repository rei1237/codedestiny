import type {Metadata} from 'next';
import {pageOpenGraph} from '@/lib/seo/page-open-graph';
import {FLOW_V2} from '@/lib/flow-v2/flags.mjs';
import {CATALOG_CATEGORIES,listCatalogByCategory} from '@/lib/catalog/product-catalog';
import {SERVICES_DIRECTORY} from '@/lib/catalog/services-directory.mjs';
import koCatalog from '@/public/i18n/ko/catalog.json';
import styles from './services.module.css';

// FLOW_V2 전체 보기(2026-12-19 확정 ③): 크롤 가능한 독립 경로. 카탈로그 상품 + 예전 /ggulggul/ 푸터 디렉터리 25링크.
// FLOW_V2=false 면 noindex(사이트맵·/ggulggul/ 링크도 빠진다)이고 상품 목록 없이 디렉터리만 보인다 —
// 상품 화면(/consultations/<catalogId>/)은 플래그가 켜져야 생성되기 때문이다.
// 🔴 표시 전용: 가격 정본은 worker/lib/paid-feature-registry.js, 여기 금액은 카탈로그 표시값이다(홈 그리드와 같음).
const url='https://code-destiny.com/ggulggul/services/';
const ko=(koCatalog as unknown as {catalog:{items:Record<string,{title?:string;hook?:string;world?:string}>;categories:Record<string,string>}}).catalog;
const items=ko.items;
const won=(amount:number)=>`${amount.toLocaleString('ko-KR')}원`;
const groups=CATALOG_CATEGORIES.map(category=>({category,list:listCatalogByCategory(category)})).filter(group=>group.list.length>0);
export const metadata:Metadata={
 title:'꿀꿀 운세 전체 보기 | 상담·운세 방식·주제별 운세 한곳에',
 description:'꿀꿀 운세의 상담과 운세를 한곳에서 찾아보세요. 연애·돈과 일·인생 흐름·타로·궁합 상담, 사주·타로·자미두수 같은 운세 방식, 꿈해몽·띠 운세 같은 주제별 운세로 바로 이어져요.',
 alternates:{canonical:url},
 robots:FLOW_V2?undefined:{index:false,follow:true},
 openGraph:{...pageOpenGraph(url),title:'꿀꿀 운세 전체 보기',description:'상담과 운세 방식, 주제별 운세를 한곳에서 찾아보세요.'},
};
export default function ServicesPage(){return <main className={styles.page}>
 <div className={styles.wrap}>
  {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 정적 셸 홈은 문서 이동 */}
  <nav className={styles.top} aria-label="페이지 이동"><a href="/ggulggul/">꿀꿀 운세 메인</a><a href="/records/">보관함</a></nav>
  <header className={styles.hero}>
   <h1>꿀꿀 운세 전체 보기</h1>
   <p className={styles.lead}>{FLOW_V2?'고민에 맞는 상담을 고르거나, 운세 방식과 주제로 찾아보세요. 상담은 결제 전에 금액과 필요한 정보를 먼저 보여 드려요.':'운세 방식과 주제로 찾아보세요.'}</p>
  </header>
  {FLOW_V2&&<section className={styles.section} aria-labelledby="services-consults">
   <h2 id="services-consults">상담</h2>
   {groups.map(group=><div className={styles.group} key={group.category}>
    <h3>{ko.categories[group.category]}</h3>
    <ul className={styles.cards}>{group.list.map(item=>{const copy=items[item.id]||{};return <li key={item.id}>
     <a className={styles.card} href={`/consultations/${item.id}/`} data-cd-catalog-id={item.id}>
      {copy.world&&<span className={styles.kicker}>{copy.world}</span>}
      <strong>{copy.title||item.id}</strong>
      {copy.hook&&<span className={styles.hook}>{copy.hook}</span>}
      <span className={styles.price}>{won(item.price)}</span>
     </a>
    </li>;})}</ul>
   </div>)}
  </section>}
  <section className={styles.section} aria-labelledby="services-directory">
   <h2 id="services-directory">운세 콘텐츠 둘러보기</h2>
   <div className={styles.directory}>
    {SERVICES_DIRECTORY.map(group=><div className={styles.group} key={group.id}>
     <h3>{group.title}</h3>
     {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 정적 허브·셸 경로 */}
     <ul className={styles.links}>{group.links.map(link=><li key={link.href}><a href={link.href} aria-label={link.ariaLabel}>{link.label}</a></li>)}</ul>
    </div>)}
    <div className={styles.group}>
     <h3>웹툰</h3>
     {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 정적 셸 홈의 웹툰 선반 */}
     <ul className={styles.links}><li><a href="/ggulggul/#homeStoryTitle">꿀꿀 운세 웹툰 이야기</a></li><li><a href="/consultations/">상담 이야기 웹툰</a></li></ul>
    </div>
   </div>
  </section>
 </div>
</main>}
