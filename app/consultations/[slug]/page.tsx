import type {Metadata} from 'next';
import Image from 'next/image';
import {notFound} from 'next/navigation';
import {RECORD_SERVICES} from '@/lib/records/service-registry';
import {PriceBadge} from '@/app/components/PriceBadge';
import {consultationStories,storyBenefits} from '../stories';
import {storyMasters,storyOutcomes} from '../story-masters';
import CutReader,{type WebtoonCut} from '@/app/components/webtoon/CutReader';
import {consultationWebtoons} from '@/lib/brand/consultation-webtoons.mjs';
import {pageOpenGraph} from '@/lib/seo/page-open-graph';
import {toCanonicalUrl} from '@/lib/seo/siteSeo';
import entryStyles from '@/app/_entry/entry-webtoon.module.css';
import ProductMasterStrip from '@/app/components/ProductMasterStrip';
import {FLAGSHIP_DETAIL_PREMIUM_ENABLED,FLAGSHIP_PREMIUM_SLUGS} from '@/lib/flagship-premium/flags.mjs';
import '@/styles/fonts-serif.css';
import styles from './story.module.css';
import {keepDotRuns} from '@/app/components/keep-dot-runs';
type Props={params:Promise<{slug:string}>};
const webtoons=consultationWebtoons as Record<string,{title:string;episode?:string;ending:{action:string;href:string};cuts:WebtoonCut[]}>;
export function generateStaticParams(){return Object.keys(consultationStories).map(slug=>({slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params;
 const service=RECORD_SERVICES.find(item=>item.id===slug),story=consultationStories[slug],webtoon=webtoons[slug];
 if(!service||!story||!webtoon)return {};
 const title=`${service.name} · 상담 이야기`;
 const canonical=toCanonicalUrl(`/consultations/${slug}/`);
 const images=[{url:`/images/consultation-webtoons/covers/${slug}.webp`,width:720,height:480,alt:`${webtoon.episode||webtoon.title} 웹툰 표지`}];
 return {
  title,description:story.basis,robots:{index:false,follow:false},alternates:{canonical},
  openGraph:{...pageOpenGraph(canonical),title,description:story.basis,images},
  twitter:{card:'summary_large_image',title,description:story.basis,images},
 };
}
export default async function ConsultationStory({params}:Props){
 const {slug}=await params,story=consultationStories[slug],service=RECORD_SERVICES.find(item=>item.id===slug),webtoon=webtoons[slug];
 if(!story||!service||!webtoon)notFound();
 // 대표 상담 3종만: 마스터 띠·예화 카드·신뢰 한 줄을 첫 행동 아래로 올리고, 같은 내용을 담던 아래 '이야기에서 상담으로' 칸은 그리지 않는다.
 const premium=FLAGSHIP_DETAIL_PREMIUM_ENABLED&&(FLAGSHIP_PREMIUM_SLUGS as readonly string[]).includes(slug);
 return <main className={`${entryStyles.page} ${styles.page}`} lang="ko" data-consultation-story={slug} data-cd-no-trans>
  <link rel="stylesheet" href="/styles/service-intro-fonts.css"/>
  <nav className={styles.nav}><a href="/ggulggul/#homeStoryTitle">웹툰 서가</a><a href="/entry-webtoon/#service-guide">이용 안내 웹툰 목차</a><a href={service.href}>상담 바로 가기</a></nav>
  <header className={styles.cover}>
   <h1>{webtoon.episode || webtoon.title}</h1><p className={styles.serviceName}>{service.name} · 서비스 이용 안내 웹툰</p><p className={styles.lead}>{story.lead}</p>
   <ul className={styles.benefits} aria-label="이 상담에서 얻는 것">{storyBenefits[slug].map(benefit=><li key={benefit}>{benefit}</li>)}</ul>
   <div className={styles.actions}><a href="#story" className={styles.storyLink}>웹툰으로 알아보기 ↓</a>{premium?<a href={service.href} className={`${styles.startLink} ${styles.yehwaStart} cd-yehwa-button cd-yehwa-button--primary`}>상담 시작하기</a>:<a href={service.href} className={styles.startLink}>상담 시작하기 →</a>}</div>
  </header>
  {premium&&<section className={styles.premium} aria-labelledby="premium-outcomes">
   <ProductMasterStrip label={`${service.name} 마스터`} masters={storyMasters[slug]||[]}/>
   <h2 id="premium-outcomes" className={styles.premiumTitle}>이 상담에서 함께 읽는 것</h2>
   <ul className={styles.yehwaCards}>{storyOutcomes[slug].map(([title,body])=><li key={title} className={styles.yehwaCard}><h3>{title}</h3><p>{keepDotRuns(body)}</p></li>)}</ul>
   <p className={styles.trust}>완료된 상담지는 내 기록에 남아요. 다시 열어도 추가 결제나 차감이 없어요.</p>
  </section>}
  <section id="story" className={styles.story} aria-label={`${service.name} 이용 안내 웹툰`}>
   <p className={styles.storyHint}>서비스를 설명하는 창작 이야기 · 개인 분석 결과가 아니에요 · {webtoon.cuts.length}컷</p>
   <CutReader cuts={webtoon.cuts} tone="lantern"/>
   <p className={styles.ending}><span>오늘 해 볼 한 가지</span><a href={service.href}>{webtoon.ending.action} →</a></p>
  </section>
  {!premium&&<section className={styles.reading} aria-label="이야기에서 상담으로">
   {(storyMasters[slug]||[]).map(master=><div key={master.name} className={styles.master}><Image unoptimized src={master.avatar} width={72} height={72} alt=""/><div><h2>{master.name}</h2><p>{master.role}</p><p className={styles.voice}>{master.line}</p></div></div>)}
   {storyOutcomes[slug].map(([title,body])=><article key={title}><h3>{title}</h3><p>{keepDotRuns(body)}</p></article>)}
  </section>}
  <section className={styles.invitation} data-cd-cross-sell={`/consultations/${slug}/`}><p className={styles.caption}>도입 이야기의 예시 · 개인 분석 결과가 아닙니다</p><h2>{story.invitation}</h2><p>{keepDotRuns(story.basis)}</p><div className={styles.price}>{slug==='codex'?'개인판 · ':''}<PriceBadge className={styles.priceBadge} featureKey={service.featureKey}/>{slug==='codex'&&<p>궁합판 · <PriceBadge featureKey="master-love-codex-compat"/></p>}</div><a className={styles.action} href={service.href}>{slug==='tea'?'상담 고르기':'상담 시작하기'}</a><p className={styles.caption}>상담 화면에서 저장한 프로필을 선택하거나 새로 만들 수 있어요. 이용 조건을 확인한 뒤 상담을 시작합니다.</p><a href="/consultations/">다른 상담 둘러보기</a></section>
 </main>;
}
