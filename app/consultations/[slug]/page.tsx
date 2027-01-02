import type {Metadata} from 'next';
import type {CSSProperties} from 'react';
import Image from 'next/image';
import {notFound} from 'next/navigation';
import {RECORD_SERVICES} from '@/lib/records/service-registry';
import {PriceBadge} from '@/app/components/PriceBadge';
import ReviewProof from '@/app/components/ReviewProof';
import {consultationStories,consultationDetails,detailThemes} from '../stories';
import {storyMasters,storyOutcomes} from '../story-masters';
import { masterEpisodes } from '@/lib/brand/master-episodes.mjs';
import MasterEpisode from '@/app/components/webtoon/MasterEpisode';
import { fortuneTeaHouseConsultPricing } from '@/src/features/fortune-tea-house/data/consultPricing';
import { storyStartHref } from '../story-start';
import featureDetails from '@/lib/marketing/feature-visual-details.generated.json';
import resultSamples from '@/lib/marketing/result-samples.json';
import {masterProfiles} from '@/components/fortune/master-profiles';
import {consultationPriceFacts} from '@/lib/payment/consultation-price-facts';
import {pageOpenGraph} from '@/lib/seo/page-open-graph';
import {toCanonicalUrl} from '@/lib/seo/siteSeo';
import entryStyles from '@/app/_entry/entry-webtoon.module.css';
import ProductMasterStrip from '@/app/components/ProductMasterStrip';
import {FLAGSHIP_DETAIL_PREMIUM_ENABLED,FLAGSHIP_PREMIUM_SLUGS} from '@/lib/flagship-premium/flags.mjs';
import {preparation,storyEdits,storyPriceKey} from './story-edits.mjs';
import TargetYear from './TargetYear';
import {defaultNewYearTargetYear} from '@/lib/fortune/new-year-target-year.mjs';
import '@/styles/fonts-serif.css';
import styles from './story.module.css';
import {detailTheme} from '../detail-theme';
import '../moon-detail.css';
import {keepDotRuns} from '@/app/components/keep-dot-runs';
import {FLOW_V2} from '@/lib/flow-v2/flags.mjs';
import {getCatalogItem,listHomeCatalog} from '@/lib/catalog/product-catalog';
import koCatalog from '@/public/i18n/ko/catalog.json';
import { storyPrompts } from '@/lib/marketing/story-prompts.mjs';
import { editions } from '@/lib/marketing/consultation-editions.mjs';
import { productGuide } from './_flow-v2/product-guide';
import FlowV2ProductScreen from './_flow-v2/FlowV2ProductScreen';
import {listConceptCatalog} from '@/lib/catalog/product-catalog';
import {getConceptProduct} from '@/lib/concept-consult/registry.mjs';
import {PUBLIC_CONCEPT_IDS} from '@/lib/concept-consult/flags.mjs';
import koConcept from '@/public/i18n/ko/concept.json';
import ConceptProductScreen from './_concept/ConceptProductScreen';
import {conceptLookup} from './_concept/concept-lookup';
import {questionThumb} from '@/lib/catalog/question-shelf.mjs';
import homeRegistry from '@/lib/marketing/yehwa-home.generated.json';
import {catalogEntries} from '@/lib/marketing/explore-catalog.mjs';
import {pickConsultations} from '@/lib/catalog/consultation-picks.mjs';
import ConsultationCardSpread from '../ConsultationCardSpread';
type Props={params:Promise<{slug:string}>};
type StoryEdit={sample?:string;feature?:string};
const edits:Record<string,StoryEdit>=storyEdits;
type FeatureExample={title:string;text:string;action?:string};
const featureItems=featureDetails.items as Record<string,{sample?:FeatureExample}>;
type Sample={id:string;guide?:{examples:{title:string;text:string}[]}};
const webtoons = masterEpisodes;

function TeaPriceRange() {
 const prices = Object.values(fortuneTeaHouseConsultPricing).sort((a, b) => a.amountKRW - b.amountKRW);
 if (!prices.length || !prices.every(price => price.amountKRW > 0)) return <span>상담별 가격 확인 중</span>;
 const first = prices[0].label, last = prices[prices.length - 1].label;
 return <span>상담별 단건 결제 {first === last ? first : first + ' ~ ' + last}</span>;
}

// Reuse the characters readers just saw, including Yeoni in her lotus pig form.
const episodePortraits: Record<string,string> = {
  '무성': webtoons.ziwei.cover.src,
  '네오': webtoons.neo.cover.src,
  '연이': webtoons.tea.cover.src,
  '서한비': webtoons.codex.cover.src,
  '윤달': webtoons['life-book'].cover.src,
};
const profiles = masterProfiles as unknown as Record<string,{name:string;role:string;portrait:string;portraitSrcSet?:string}>;
// FLOW_V2 가 켜졌을 때만 홈 카탈로그 상품 화면(/consultations/<catalogId>/)을 함께 만든다. 꺼져 있으면 이야기 슬러그뿐이다.
const flowV2Item=(slug:string)=>{const item=FLOW_V2?getCatalogItem(slug):null;return item?.homeVisible&&!consultationStories[slug]?item:null;};
// 컨셉 상담은 listConceptCatalog() 에 오른 상품만 경로가 생긴다(운영에서 연 목록: lib/concept-consult/flags.mjs).
// 판매를 마친 상품(retired)은 진열하지 않지만, 산 사람이 결과를 다시 열 경로는 계속 만든다.
const conceptIds=():string[]=>[...listConceptCatalog().map(item=>item.id),...PUBLIC_CONCEPT_IDS.filter(id=>(getConceptProduct(id) as {retired?:boolean}|null)?.retired)];
const conceptItem=(slug:string)=>!consultationStories[slug]&&conceptIds().includes(slug);
export function generateStaticParams(){return [...Object.keys(consultationStories),...(FLOW_V2?listHomeCatalog().map(item=>item.id).filter(id=>!consultationStories[id]):[]),...conceptIds().filter(id=>!consultationStories[id])].map(slug=>({slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params;
 if(conceptItem(slug)){
  // 제목·설명은 상품 정의의 seo 키에서만 나온다. 정의가 indexable 을 켜지 않으면 색인하지 않는다.
  const {seo}=getConceptProduct(slug) as {seo:{titleKey:string;descriptionKey:string;indexable?:boolean}};
  const title=conceptLookup(koConcept,seo.titleKey),description=conceptLookup(koConcept,seo.descriptionKey),canonical=toCanonicalUrl(`/consultations/${slug}/`);
  // 공유 미리보기는 상품 그림이다. 그림이 없는 상품은 사이트 공용 그림을 쓴다.
  const openGraph=pageOpenGraph(canonical),thumb=questionThumb(slug);
  const images=thumb?[{url:thumb.src,width:thumb.width,height:thumb.height,alt:title}]:openGraph.images;
  return {title,description,...(seo.indexable===true?{}:{robots:{index:false,follow:false}}),alternates:{canonical},openGraph:{...openGraph,title,description,images},twitter:{card:'summary_large_image',title,description,images}};
 }
 const catalogItem=flowV2Item(slug);
 if(catalogItem){
  const items=(koCatalog as {catalog:{items:Record<string,{title?:string;hook?:string}>}}).catalog.items;
  const title=items[catalogItem.id]?.title||catalogItem.id,description=items[catalogItem.id]?.hook||undefined;
  return {title,description,robots:{index:false,follow:false},alternates:{canonical:toCanonicalUrl(`/consultations/${catalogItem.id}/`)}};
 }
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

// 하단 「다음 상담, 카드 한 장」 덱 후보. 서버에서만 계산하고 화면에는 이름·한 줄·그림·가격·주소만 보낸다.
const consultationPicks=(currentId:string,featureKey='')=>pickConsultations(catalogEntries(homeRegistry,koCatalog),{currentId,featureKey});

export default async function ConsultationStory({params}:Props){
 if(conceptItem((await params).slug))return <ConceptProductScreen productId={(await params).slug}/>;
 const catalogItem=flowV2Item((await params).slug);
 if(catalogItem){
  const sampleId=catalogItem.id==='new-year-2027'?'new-year':catalogItem.id==='life-golden-map'?'life-book':null;
  const pages=sampleId?resultSamples.find(entry=>entry.id===sampleId)?.guide?.examples
    ?.filter(row=>row.kind==='result').map(({title,text})=>({title,text})):undefined;
  return <FlowV2ProductScreen catalogId={catalogItem.id} guide={productGuide(catalogItem)}
    edition={editions[catalogItem.id]} pages={pages} picks={consultationPicks(catalogItem.id)}/>;
 }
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
 const priceKey=storyPriceKey(slug,service.featureKey);
 const facts=detail?consultationPriceFacts(priceKey):null;
 const masters=(storyMasters[slug]||[]).map(master => {
   const avatar=episodePortraits[master.name];
   return avatar ? {name:master.name,role:master.role,line:master.line,avatar} : master;
 });
 const edit=edits[slug];
 const startHref=storyStartHref(slug,service.href);
 const sample=detail?.preview||(edit?.sample?{sample:edit.sample,shown:1,blurred:[]}:null);
 const example=edit?.feature?featureItems[edit.feature]?.sample:null;
 const preview=sample?publicPreview(sample.sample,sample.shown,sample.blurred):example&&{
  title:example.title,lead:[example.text,example.action].filter(Boolean).join('\n\n'),hidden:[],
 };
 const readers=(detail?.readers||[]).map(key=>profiles[key]).filter(Boolean);
 const fill=(text:string)=>text.replace('{name}',service.name).replace('{price}',facts?.price||'').replace('{passTier}',facts?.passTier||'');
 const faq=(detail?.faq||[]).filter(item=>!item.a.includes('{passTier}')||facts?.passTier);
 const prompt=storyPrompts[slug];
 const ctaLabel=prompt?.[2]??(slug==='tea'?'상담 고르기':'상담 시작하기');
 return <main className={`${entryStyles.page} ${styles.page} moon-paper-field`} lang="ko" data-consultation-story={slug} data-detail-theme={detail?.theme} data-cd-no-trans
  data-moon-detail="story" data-moon-theme={detailTheme(slug)}
  style={themeVars?{...themeVars,colorScheme:theme?.scheme} as CSSProperties:undefined}>
  <link rel="stylesheet" href="/styles/service-intro-fonts.css"/>
  {themeCanvas&&<style>{themeCanvas}</style>}
  <nav className={styles.nav} aria-label="상담 미리보기">
    <a href="/">운세 홈</a>
    <a href="#detail-receive">상담 구성</a>
    {preview&&<a href="#detail-preview">결과 예시</a>}
    <a href="#detail-start">이용 안내</a>
    <a href="/records/">보관함</a>
  </nav>
  <MasterEpisode id={slug} detailPrompt={prompt} primary eager showAction={false} prepare={(preparation as Record<string,string>)[slug]} startHref={startHref} action={ctaLabel} price={<>
    {slug==='new-year'&&<span><TargetYear initial={defaultNewYearTargetYear()}/>년</span>}
    {slug==='tea'?<TeaPriceRange/>:<>
      <PriceBadge className={styles.coverPrice} featureKey={priceKey} prefix={slug==='codex'?'개인판 · ':''}/>
      {slug==='codex'&&<PriceBadge className={styles.coverPrice} featureKey="master-love-codex-compat" prefix="궁합판 · "/>}
    </>}
  </>}/>
  <div>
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
      <img src={episodePortraits[reader.name] || reader.portrait} srcSet={episodePortraits[reader.name] ? undefined : reader.portraitSrcSet} sizes="120px" width={120} height={144} alt="" loading="lazy" decoding="async"/>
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
     <p className={styles.caption}>상담 이용 안내</p><h2 id="detail-start-title" suppressHydrationWarning data-cd-copy={`episode.${slug}.invitation`}>{story.invitation}</h2><p>{keepDotRuns(story.basis)}</p>
     <div className={styles.price}>{slug==='codex'?'개인판 · ':''}{slug==='tea'?<TeaPriceRange/>:<PriceBadge className={styles.priceBadge} featureKey={priceKey}/>}{slug==='codex'&&<p>궁합판 · <PriceBadge featureKey="master-love-codex-compat"/></p>}</div>
     <p className={styles.caption}>상담 화면에서 저장한 프로필을 선택하거나 새로 만들 수 있어요. 이용 조건을 확인한 뒤 상담을 시작합니다.</p>
    </div>}
    {faq.length>0&&<div className={styles.faq}>
     <h2 className={styles.srOnly}>자주 묻는 질문</h2>
     {faq.map(item=><details key={item.q}><summary>{item.q}</summary><p>{fill(item.a)}{item.link&&<> <a href={item.link.href}>{item.link.label}</a></>}</p></details>)}
    </div>}
    <p className={styles.others}><a href="/refund-policy/">환불 정책</a><a href="/ggulggul/#homeStoryTitle">웹툰 서가</a></p>
   </section>
   <ConsultationCardSpread picks={consultationPicks(slug,priceKey)} from={`/consultations/${slug}/`}/>
  </div>
 </div>
  <div className={styles.startBar} data-cd-cross-sell={`/consultations/${slug}/`}><a className={styles.startButton} href={startHref}><span suppressHydrationWarning data-cd-copy={prompt ? `detail.${slug}.cta` : undefined}>{ctaLabel}</span></a></div>
 </main>;
}
