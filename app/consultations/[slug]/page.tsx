import type {Metadata} from 'next';
import type {CSSProperties} from 'react';
import Image from 'next/image';
import {notFound} from 'next/navigation';
import {RECORD_SERVICES} from '@/lib/records/service-registry';
import {PriceBadge} from '@/app/components/PriceBadge';
import ReviewProof from '@/app/components/ReviewProof';
import {consultationStories,storyBenefits,consultationDetails,detailThemes} from '../stories';
import {storyMasters,storyOutcomes} from '../story-masters';
import { readingComics, readingComicArtRevision, readingComicPanelSize } from '@/lib/brand/reading-comics.mjs';
import featureDetails from '@/lib/marketing/feature-visual-details.generated.json';
import resultSamples from '@/lib/marketing/result-samples.json';
import {masterProfiles} from '@/components/fortune/master-profiles';
import {consultationPriceFacts} from '@/lib/payment/consultation-price-facts';
import {pageOpenGraph} from '@/lib/seo/page-open-graph';
import {toCanonicalUrl} from '@/lib/seo/siteSeo';
import entryStyles from '@/app/_entry/entry-webtoon.module.css';
import ProductMasterStrip from '@/app/components/ProductMasterStrip';
import {FLAGSHIP_DETAIL_PREMIUM_ENABLED,FLAGSHIP_PREMIUM_SLUGS} from '@/lib/flagship-premium/flags.mjs';
import HookCarousel,{type HookSlide} from './HookCarousel';
import {preparation,storyEdits} from './story-edits.mjs';
import TargetYear from './TargetYear';
import {defaultNewYearTargetYear} from '@/lib/fortune/new-year-target-year.mjs';
import '@/styles/fonts-serif.css';
import styles from './story.module.css';
import MoonOrnament from '@/app/components/MoonOrnament';
import {keepDotRuns} from '@/app/components/keep-dot-runs';
type Props={params:Promise<{slug:string}>};
type StoryEdit={cuts:number[];sample?:string;feature?:string};
const edits:Record<string,StoryEdit>=storyEdits;
type FeatureExample={title:string;text:string;action?:string};
const featureItems=featureDetails.items as Record<string,{sample?:FeatureExample}>;
type Sample={id:string;guide?:{examples:{title:string;text:string}[]}};
const webtoons: Record<string, (typeof readingComics)[keyof typeof readingComics]> = readingComics;
const profiles = masterProfiles as unknown as Record<string,{name:string;role:string;portrait:string;portraitSrcSet?:string}>;
export function generateStaticParams(){return Object.keys(consultationStories).map(slug=>({slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params;
 const service=RECORD_SERVICES.find(item=>item.id===slug),story=consultationStories[slug],webtoon=webtoons[slug];
 if(!service||!story||!webtoon)return {};
 const title=`${service.name} · 상담 이야기`;
 const canonical=toCanonicalUrl(`/consultations/${slug}/`);
 const images=[{url:`/images/story-comics/${slug}/cover-640.webp`,width:640,height:427,alt:`${webtoon.title} 웹툰 표지`}];
 return {
  title,description:webtoon.summary,robots:{index:false,follow:false},alternates:{canonical},
  openGraph:{...pageOpenGraph(canonical),title,description:webtoon.summary,images},
  twitter:{card:'summary_large_image',title,description:webtoon.summary,images},
 };
}

/** 공개 결과 예시에서 본문을 가져온다. 유료 결과 원문은 DOM 에 넣지 않는다. */
function publicPreview(sample:string,shown:number,blurred:number[]){
 const examples=(resultSamples as Sample[]).find(item=>item.id===sample)?.guide?.examples||[];
 const main=examples[shown];
 if(!main)return null;
 const [lead,...rest]=main.text.split(/\n\s*…\s*\n/);
 return {title:main.title,lead:lead.replace(main.title+':','').trim(),hidden:[...rest.map(text=>text.trim()),...blurred.map(i=>examples[i]?.text||'')].filter(Boolean)};
}

export default async function ConsultationStory({params}:Props){
 const {slug}=await params,story=consultationStories[slug],service=RECORD_SERVICES.find(item=>item.id===slug),webtoon=webtoons[slug];
 if(!story||!service||!webtoon)notFound();
 const detail=consultationDetails[slug];
 // 대표 상담 3종만: 마스터 띠·예화 카드·신뢰 한 줄. D4 상세 데이터가 있는 슬러그(연애 비책)는 받는 것·읽어 주는 사람이 그 자리를 맡는다.
 const premium=FLAGSHIP_DETAIL_PREMIUM_ENABLED&&(FLAGSHIP_PREMIUM_SLUGS as readonly string[]).includes(slug)&&!detail;
 const theme=detail?.theme?detailThemes[detail.theme]:undefined;
 // 밝은 테마는 main 바깥(넓은 화면 양옆·동의 배너가 띄운 아래 여백)도 같은 종이색이어야 한다. 키·값은 이 저장소 데이터뿐이다.
 const themeCanvas=theme&&/^[a-z0-9-]+$/.test(detail?.theme||'')?`html:has(main[data-detail-theme=${detail?.theme}]),html:has(main[data-detail-theme=${detail?.theme}]) body{background:${theme.paper}}`:'';
 const themeVars=theme?Object.fromEntries(Object.entries(theme).filter(([key])=>key!=='scheme').map(([key,value])=>['--dt-'+key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),value])):undefined;
 // 가격·이용권 문구는 결제와 같은 등록소에서 읽는다(숫자를 적지 않는다). 서비스 시작 화면과 같은 함수이고, 모르면 null 이라 문구를 그리지 않는다.
 const facts=detail?consultationPriceFacts(service.featureKey):null;
 const masters=storyMasters[slug]||[];
 const edit=edits[slug];
 const original=webtoon.panels.map((panel,index)=>({
  ...panel,src:`/images/story-comics/${slug}/${index+1}.webp?v=${readingComicArtRevision}`,
 }));
 const slides:HookSlide[]=detail?.hook?.length
  ?detail.hook.map(cut=>({src:cut.src,alt:cut.alt,bubbles:cut.bubbles,...readingComicPanelSize}))
  :(edit?.cuts||[1,2,4]).map(number=>{
    const panel=original[number-1];
    return {src:panel.src,alt:`${panel.alt}. ${panel.speaker}, ${panel.text}`,caption:panel.topic,...readingComicPanelSize};
  });
 const sample=detail?.preview||(edit?.sample?{sample:edit.sample,shown:1,blurred:[]}:null);
 const example=edit?.feature?featureItems[edit.feature]?.sample:null;
 const preview=sample?publicPreview(sample.sample,sample.shown,sample.blurred):example&&{
  title:example.title,lead:[example.text,example.action].filter(Boolean).join('\n\n'),hidden:[],
 };
 // 정본 초상이 넓은 장면 그림인 마스터(신년운세 네오)는 원형 자리에 맞는 상반신 그림을 데이터(readerPortraits)로 따로 받는다.
 const readers=(detail?.readers||[]).map(key=>{const profile=profiles[key],art=detail?.readerPortraits?.[key];return profile&&art?{...profile,portrait:art.src,portraitSrcSet:art.srcSet}:profile;}).filter(Boolean);
 const fill=(text:string)=>text.replace('{name}',service.name).replace('{price}',facts?.price||'').replace('{passTier}',facts?.passTier||'');
 const faq=(detail?.faq||[]).filter(item=>!item.a.includes('{passTier}')||facts?.passTier);
 const ctaLabel=detail?.ctaLabel&&facts?fill(detail.ctaLabel):slug==='tea'?'상담 고르기':'상담 시작하기';
 const byline=masters.length?`${service.name} · ${masters.map(master=>master.name).join(' × ')}`:`${service.name} · 서비스 이용 안내 웹툰`;
 return <main className={`${entryStyles.page} ${styles.page}`} lang="ko" data-consultation-story={slug} data-detail-theme={detail?.theme} data-cd-no-trans
  style={themeVars?{...themeVars,colorScheme:theme?.scheme} as CSSProperties:undefined}>
  <link rel="stylesheet" href="/styles/service-intro-fonts.css"/>
  {themeCanvas&&<style>{themeCanvas}</style>}
  <nav className={styles.nav}><a href="/ggulggul/#homeStoryTitle">웹툰 서가</a><a href="/entry-webtoon/#service-guide">웹툰 목차</a><a href={service.href}>{slug==='tea'?'상담 고르기':'상담 시작하기'}</a></nav>
  <section id="story" className={styles.hook} aria-labelledby="detail-title">
   <header className={styles.hookHead}>
    <MoonOrnament />
    {/* {targetYear}(신년운세)는 시작 화면 기본 연도와 같은 함수로 채운다. 빌드 연도로 그리고 하이드레이션 뒤 다시 잰다. */}
    <h1 id="detail-title">{detail?.headline?.includes('{targetYear}')?detail.headline.split('{targetYear}').map((part,index)=>index?<span key={index}><TargetYear initial={defaultNewYearTargetYear()}/>{part}</span>:part):keepDotRuns(detail?.headline||webtoon.title)}</h1>
    <p className={styles.byline}>{byline}</p>
    <p className={styles.lead}>{storyBenefits[slug].map(benefit=><span key={benefit}>{keepDotRuns(benefit)}</span>)}</p>
    <p className={styles.prepare}>{(preparation as Record<string,string>)[slug]}</p>
    <div className={styles.terms}>
     {detail&&facts?<><strong>{facts.price}</strong>{facts.passTier&&<span>{facts.passTier} 이상 이용권</span>}</>
      :slug==='tea'?<span>상담 종류별 이용 조건은 선택 화면에서 확인해요.</span>
      :<><PriceBadge className={styles.priceBadge} featureKey={service.featureKey} prefix={slug==='codex'?'개인판 · ':''}/>
        {slug==='codex'&&<PriceBadge className={styles.priceBadge} featureKey="master-love-codex-compat" prefix="궁합판 · "/>}</>}
    </div>
    <div className={styles.jumps}>
     <a href="#detail-receive" className={styles.moreLink}>상담 구성</a>
     {preview&&<a href="#detail-preview" className={styles.moreLink}>결과 예시</a>}
     <a href="#detail-start" className={styles.moreLink}>이용 안내</a>
    </div>
   </header>
   <HookCarousel label={`${service.name} 웹툰`} slides={slides}/>
   <details className={styles.transcript}>
    <summary>전체 웹툰과 대사 읽기</summary>
    <p>{webtoon.summary}</p>
    {original.map(panel=><figure key={panel.src}>
     <Image unoptimized src={panel.src} {...readingComicPanelSize} alt={panel.alt} loading="lazy"/>
     <figcaption><strong>{panel.speaker}</strong> {panel.text}</figcaption>
    </figure>)}
   </details>
  </section>
  <section id="detail-receive" className={styles.receive} aria-labelledby="detail-receive-title">
   <h2 id="detail-receive-title" className={styles.sectionTitle}>이 상담에서 받는 것</h2>
   <ol className={styles.steps}>{storyBenefits[slug].map((benefit,index)=><li key={benefit}>
    <span className={styles.stepNo} aria-hidden="true">{index+1}</span>
    <div><h3>{benefit}</h3>{detail?.benefitNotes?.[index]&&<p>{detail.benefitNotes[index]}</p>}</div>
   </li>)}</ol>
  </section>
  {/* 시작 막대는 이 묶음 안에서만 화면 아래에 붙는다 — 첫 화면(훅)과 받는 것 목록에는 채운 버튼이 없다. */}
  <div className={styles.body}>
   <div className={styles.more}>
    {premium&&<div className={styles.premium}>
     <ProductMasterStrip label={`${service.name} 마스터`} masters={masters}/>
     <h3 className={styles.premiumTitle}>이 상담에서 함께 읽는 것</h3>
     <ul className={styles.yehwaCards}>{storyOutcomes[slug].map(([title,body])=><li key={title} className={styles.yehwaCard}><h4>{title}</h4><p>{keepDotRuns(body)}</p></li>)}</ul>
     <p className={styles.trust}>완료된 상담지는 내 기록에 남아요. 다시 열어도 추가 결제나 차감이 없어요.</p>
    </div>}
    {!premium&&!detail&&<div className={styles.reading}>
     {masters.map(master=><div key={master.name} className={styles.master}><Image unoptimized src={master.avatar} width={72} height={72} alt=""/><div><h3>{master.name}</h3><p>{master.role}</p><p className={styles.voice}>{master.line}</p></div></div>)}
     {storyOutcomes[slug].map(([title,body])=><article key={title}><h3>{title}</h3><p>{keepDotRuns(body)}</p></article>)}
    </div>}
    {preview&&<figure id="detail-preview" className={styles.preview} aria-labelledby="detail-preview-title">
     <h2 id="detail-preview-title" className={styles.sectionTitle}>미리 보는 한 페이지</h2>
     <div className={styles.sheet}>
      <p className={styles.sampleLabel}>가상 사례 · 결과 예시</p>
      <p className={styles.sheetTitle}>{preview.title}</p>
      <p className={styles.sheetLead}>{preview.lead}</p>
      {preview.hidden.length>0&&<><div className={styles.sheetBlur} aria-hidden="true">{preview.hidden.map(text=><p key={text}>{text}</p>)}</div>
      <p className={styles.lock}><span className={styles.lockIcon} aria-hidden="true"/>결제 후 전체가 열려요</p></>}
     </div>
     <figcaption className={styles.note}>{detail?'가상 프로필로 생성한 결과 예시의 일부예요. ':'상담 방식을 보여 주는 예문이에요. '}질문과 입력한 정보에 따라 결과가 달라져요.</figcaption>
    </figure>}
    {readers.length>0&&<section className={styles.readers} aria-labelledby="detail-readers-title">
     <h2 id="detail-readers-title" className={styles.sectionTitle}>읽어 주는 사람</h2>
     <ul>{readers.map(reader=><li key={reader.name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={reader.portrait} srcSet={reader.portraitSrcSet} sizes="120px" width={120} height={144} alt="" loading="lazy" decoding="async"/>
      <p><strong>{reader.name}</strong><span>{reader.role}</span></p>
     </li>)}</ul>
    </section>}
   </div>
   <section id="detail-start" className={styles.start} aria-labelledby="detail-start-title" data-cd-cross-sell={`/consultations/${slug}/`}>
    {detail?.reviewProductId&&<ReviewProof brand="ggulggul" productId={detail.reviewProductId} headingLevel={2} factsFallback={false}/>}
    {detail&&facts?<div className={styles.priceCard}>
     <h2 id="detail-start-title" className={styles.srOnly}>가격과 시작</h2>
     <p className={styles.priceLine}><strong>{facts.price}</strong><span>상담 1회 · 완성된 상담지는 보관함에 계속 남아요</span></p>
     {facts.passTier&&<p className={styles.passLine}>{facts.passTier} 이상 이용권으로도 열 수 있어요</p>}
    </div>:<div className={styles.invitation}>
     <p className={styles.caption}>상담 이용 안내</p><h2 id="detail-start-title">{story.invitation}</h2><p>{keepDotRuns(story.basis)}</p>
     <div className={styles.price}>{slug==='codex'?'개인판 · ':''}<PriceBadge className={styles.priceBadge} featureKey={service.featureKey}/>{slug==='codex'&&<p>궁합판 · <PriceBadge featureKey="master-love-codex-compat"/></p>}</div>
     <p className={styles.caption}>상담 화면에서 저장한 프로필을 선택하거나 새로 만들 수 있어요. 이용 조건을 확인한 뒤 상담을 시작합니다.</p>
    </div>}
    {faq.length>0&&<div className={styles.faq}>
     <h2 className={styles.srOnly}>자주 묻는 질문</h2>
     {faq.map(item=><details key={item.q}><summary>{item.q}</summary><p>{fill(item.a)}{item.link&&<> <a href={item.link.href}>{item.link.label}</a></>}</p></details>)}
    </div>}
    <p className={styles.others}><a href="/consultations/">다른 상담 둘러보기</a></p>
   </section>
   <div className={styles.startBar} data-cd-cross-sell={`/consultations/${slug}/`}><a className={styles.startButton} href={service.href}>{ctaLabel}</a></div>
  </div>
 </main>;
}
