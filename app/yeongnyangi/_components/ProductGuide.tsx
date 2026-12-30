'use client';
import ConsultationMotion from './ConsultationMotion';
import ResultSamples from "@/app/components/ResultSamples";
import {useEffect, useId, useState} from 'react';
import type {DomainId} from '@/worker/yeongnyangi/fortune/shared/contracts';
import {questionGuides,contextualQuestionGuides,questionGuideHref} from '@/lib/fortune/question-journey';
import {productCuriosity} from '../_lib/product-curiosity';
import {ReadingCover, ReadingFaq} from './ReadingIntro';
import {readingGuideIntros} from '../_lib/reading-intros.mjs';
import {systemNames} from '@/worker/yeongnyangi/payments/catalog';
import {trackEvent} from '@/lib/analytics';
import styles from './product-guide.module.css';
import {useReadingLanguage} from '../_lib/use-reading-language';
import LocalizedProductGuide from './LocalizedProductGuide';
import {readingDepthCopy,readingTierDepth,tierComparison} from '../_lib/reading-depth-copy';
import {FOLLOWUP_LIMITS} from '@/worker/yeongnyangi/fortune/ask/question-policy';
import LaunchPlannedPrice from '@/app/components/LaunchPlannedPrice';
import {plannedPriceFor} from '@/lib/brand/launch-offer';
import {YEONGNYANGI_TESTIMONIAL as testimonial} from '@/lib/brand/trust-stories.mjs';
import CraftedProductDisclosure from '@/app/components/CraftedProductDisclosure';
import {YEONGNYANGI_DELIVERY_PROMISE} from '@/lib/records/delivery-promise';
import {YEONGNYANGI_REPORT_PROMISE} from '../_lib/report-promise';
import {REPORT_TIERS,type ReportTier} from '../_lib/image-report';
import FishValueTable from './FishValueTable';
import {fishRows} from '../_lib/fish-value-rows';
import {useImageAlt} from '@/lib/i18n/useImageAlt';

/** One line on what the paid image report holds for a tier (see _lib/image-report). */
export function reportSummary(fish:string,chapters:number){
 const plan=REPORT_TIERS[fish as ReportTier];
 return plan?`상담 후 이미지 리포트 · 장별 하이라이트 ${chapters}개 · 처방 최대 ${plan.advice}개`:'';
}

export type ProductOffer = {id:string; itemId:string; fish:string; fishName:string; price:number; paymentLabel:string; chapters:string[]; depth:string};
export type ProductOffers = Record<DomainId, ProductOffer[]>;
export const CURIOSITY_VERSION='result-preview-v2';
export function trackProductStep(event:string, domain:string, itemId:string, surface='home_catalog',locale='ko'){
 trackEvent(event,{service:'yeongnyangi',domain,item_id:itemId,content_id:CURIOSITY_VERSION,locale,surface});
}
export default function ProductGuide({domain,offers,surface='home_catalog'}:{domain:DomainId;offers:ProductOffer[];surface?:'home_catalog'|'product_page'}){
 const imgAlt=useImageAlt();
 const {siteLocale}=useReadingLanguage();
 const [fish,setFish]=useState('mackerel');
 const sampleId=useId();
 const optionsId=useId();
 const offer=offers.find(p=>p.fish===fish)||offers[0];
 const planned=plannedPriceFor(offer.fish,offer.price);
 const copy=productCuriosity[domain];
 const Heading=surface==='product_page'?'h2':'h3';
 useEffect(()=>{trackProductStep('product_detail_view',domain,offers[0].itemId,surface,siteLocale);},[domain,offers,surface,siteLocale]);
 if(siteLocale!=='ko')return <LocalizedProductGuide domain={domain} offers={offers} locale={siteLocale} surface={surface}/>;
 // 영냥이 상세 틀(2026-12-07 서비스 완성 Phase 4) — "이렇게 답한다": ① 가져올 질문(첫 CTA 포함) → ② 답 예시 → ③ 등급표·가격
 // → ④ 이어 묻기 → ⑤ 결제부터 결과까지 → ⑥ 후기 → ⑦ 고지 → ⑧ 시작. 질문 없는 성향 리포트는 그 뒤에 접어 둔다.
 // 숫자는 fishRows(결제 카탈로그·질문 정책)에서만 읽고, 예시는 기존 데이터만 쓴다.
 const questions=[...questionGuides,...contextualQuestionGuides].filter(q=>q.productId.startsWith(domain+'_'));
 const startHref='/yeongnyangi/fortune/?domain='+domain;
 const detailId='guide.'+domain;
 const intro=readingGuideIntros[domain];
 return <div className={styles.guide}>
  <ReadingCover id={detailId} label={'영냥이 · '+systemNames[domain]} art={domain} copy={intro} href={startHref}
    price={<><strong>{Math.min(...offers.map(p=>p.price)).toLocaleString('ko-KR')}원부터</strong><span>상담 범위별 가격</span></>}>
    <a href={'#'+sampleId}>결과 예시</a>
    <a href="#yn-value">가격 비교</a>
    <a href="#yn-reading-faq">자주 묻는 질문</a>
  </ReadingCover>
  <div className={styles.body}>
  <section className={styles.offer} aria-label="질문 상담 시작">
   <Heading>{copy.cardTitle}</Heading>
   <p>{copy.method}</p>
   {questions.length>0&&<><p className={styles.questionsLead}>이런 질문을 가져오면 돼요</p><ul className={styles.questions}>{questions.map(q=><li key={q.id}><a href={questionGuideHref(q.id)}>{q.question} — 이 고민에 맞는 상담 보기 →</a></li>)}</ul></>}
  </section>
  <section className={styles.sample} id={sampleId} aria-label="결과 미리보기">
   <ConsultationMotion size="sample" pose={domain==='saju'?'read':domain==='tarot'?'tarot':domain==='sukuyo'?'comfort':'discover'} line={copy.example}/>
   <Heading>어떤 글을 받는지 먼저 읽어보세요</Heading>
   <p className={styles.note}>형식을 보여주는 가상의 편집 예시예요. 실제 고객 결과나 지금 방문한 분의 운세가 아니에요.</p>
   <blockquote>{copy.example}</blockquote>
   <figure className={styles.reportPreview}>
    <img src="/assets/yeongnyangi/report-preview/sample-cover.webp" width={720} height={1258} loading="lazy" alt={imgAlt('reportSampleCover','영냥이 이미지 리포트 예시 표지: 등급, 장 수, 핵심 키워드, 한 줄 요약')}/>
    <img src="/assets/yeongnyangi/report-preview/sample-chapters.webp" width={720} height={1040} loading="lazy" alt={imgAlt('reportSampleChapters','영냥이 이미지 리포트 예시: 장별 하이라이트 카드')}/>
    <figcaption>{YEONGNYANGI_REPORT_PROMISE} 실제 리포트에는 내 결과의 장과 처방이 담겨요.</figcaption>
   </figure>
   <div className={styles.sampleMethod}><strong>내 상담에서는 무엇이 달라질까요?</strong><p>질문 상담을 선택하면 질문에 맞춰 답·근거·해볼 행동을 정리해요.</p></div>
  </section>
  {["saju","tarot","ziwei","astrology"].includes(domain)&&<ResultSamples ids={[`yn-${domain}`]} prefix={`product-sample-${surface}`}/>}
  <div id="yn-value" className={styles.valueTable}>
   <p className={styles.note}>아래 표는 질문에 맞춰 범위를 정하는 상담 기준이에요. {systemNames[domain]}의 종류를 직접 고르면 목차가 달라질 수 있어요. 시작 화면에서 선택한 상담의 목차와 가격을 확인해 주세요.</p>
   <FishValueTable/>
  </div>
  <ReadingFaq id={detailId} copy={intro}/>
  <section aria-label="결과를 받은 뒤 이어 묻기">
   <Heading>결과를 받은 뒤 이어 묻기</Heading>
   <p>추가 질문이 포함된 등급은 상담이 완성된 뒤 결과 화면의 ‘이 상담에 이어 질문하기’에서 영냥이에게 이어서 물어요.</p>
   <p className={styles.note} data-followup-counts>등급별 추가 질문 · {fishRows.map(row=>`${row.name} ${row.followups?`${row.followups}회`:'없음'}`).join(' · ')}</p>
  </section>
  <section aria-label="결제부터 결과까지">
   <Heading>결제부터 결과까지</Heading>
   <p>결과는 웹에서 읽고 영냥이 보관함에서 다시 열어요. 생성 시간은 분량과 대기 상태에 따라 달라져요. 지연되면 같은 주문의 진행 상황을 확인하고, 재결제 전에 기존 결과를 확인해 주세요.</p>
   <p className={styles.note}>{YEONGNYANGI_DELIVERY_PROMISE}</p>
   <a href="/records/?source=yeongnyangi">이미 구매한 상담 확인하기 →</a>
  </section>
  {domain==='saju'&&<><section className={styles.testimonial} aria-label="영냥이 참치 사주 분석 이용자 후기">
   <Heading>이런 편지가 도착했어요</Heading><p className={styles.note}>{testimonial.source}</p>
   <blockquote>{testimonial.paragraphs[1]}</blockquote>
   <p className={styles.note}>명식 오류 정정 후 재분석을 받은 참치 사주 이용자의 개인 경험이에요. 다른 등급·상품의 후기나 결과 보장은 아니에요.</p>
   <details onToggle={e=>{if(e.currentTarget.open)trackProductStep('product_review_open',domain,offer.itemId,surface);}}><summary>이메일 후기 전체 읽기</summary>{testimonial.paragraphs.map((text,index)=><p key={index} className={styles.originalReview}>{text}</p>)}</details>
  </section>
  <a href="/yeongnyangi/1000-won-fortune/#founder-records">네오 1:1 상담 실제 후기 보기 →</a></>}
  <section className={styles.notice} aria-label="이용 전에 알아 두세요">
   <Heading>이용 전에 알아 두세요</Heading>
   <ul>
    <li>실제 상담은 입력 정보와 계산 근거를 바탕으로 AI가 작성해요.</li>
    <li><strong>이런 답을 찾는다면 맞지 않아요</strong><br/>상대의 속마음, 특정 사건의 날짜, 합격·재회·수익을 확정하는 답은 제공하지 않아요.</li>
    <li>{copy.limit}</li>
   </ul>
  </section>
  <div className={styles.closing}><a className={styles.cta} href={startHref}><span data-cd-copy={'detail.cat.'+detailId+'.cta'}>{intro.cta}</span></a></div>
  <details className={styles.legacyReport}>
  <summary>분야별 상담 목차와 가격 보기</summary>
  <p>{domain==='tarot'?'‘지금의 선택’을 예로 들어 등급별 목차를 보여 드려요. 실제 목차는 고른 주제와 카드 배열에 따라 달라져요.':systemNames[domain]+'의 기본 해석을 기준으로 등급별 목차를 살펴보세요.'} 다음 화면에서 궁금한 내용을 적고 세부 구성을 확인할 수 있어요.</p>
  <div className={styles.offer}><p className={styles.offerHook}>{copy.hook}</p><p>{copy.description}</p><p><LaunchPlannedPrice amount={planned}/><strong>{offer.price.toLocaleString('ko-KR')}원</strong> · {offer.fishName} · {offer.chapters.length}개 챕터</p><a className={styles.ctaSecondary} href={`#${sampleId}`} onClick={()=>trackProductStep('product_sample_open',domain,offer.itemId,surface)}>결과 예시 먼저 읽기</a><a href={`#${optionsId}`}>상담 구성과 결제 조건 확인하기</a></div>
  <Heading>이런 상황에 잘 맞아요</Heading><p>나의 성향이나 반복되는 선택을 이해하고, 다음 행동의 기준을 정리하고 싶을 때 살펴보세요.</p>
  <Heading>확인할 수 있는 내용</Heading><ul>{offer.chapters.slice(0,3).map(title=><li key={title}>{title}</li>)}</ul>
  <Heading>어떤 방식으로 읽을까?</Heading><p>{copy.detail}</p>
  <Heading>결제 후 펼쳐질 이야기</Heading>
  <p>목차와 깊이를 비교해 필요한 리포트를 골라주세요.</p>
  <div id={optionsId} className={styles.tiers} role="group" aria-label="성향 리포트 구성">{offers.map(p=><button key={p.id} type="button" aria-pressed={offer.id===p.id} onClick={()=>{setFish(p.fish);trackProductStep('product_tier_select',domain,p.itemId,surface);}}>{p.fishName}<span>{p.price.toLocaleString('ko-KR')}원</span><span className={styles.tierDepth}>{p.chapters.length}개 챕터 · {p.chapters[0]}</span></button>)}</div>
  {offers.some(p=>p.fish==='flounder')&&offers.some(p=>p.fish==='tuna')&&(()=>{const c=tierComparison('ko',FOLLOWUP_LIMITS);return <table className={styles.comparison} data-tier-comparison><caption>{c.title}</caption><thead><tr><th scope="col"></th><th scope="col">광어</th><th scope="col">참치</th></tr></thead><tbody>{c.rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th><td>{row.flounder}</td><td>{row.tuna}</td></tr>)}</tbody></table>;})()}
  <p aria-live="polite"><strong>{offer.price.toLocaleString('ko-KR')}원 · {offer.chapters.length}개 챕터</strong> <span>{offer.fishName}</span><br/><span data-reading-tier-depth={offer.fish}>{offer.chapters.slice(0,2).join(' · ')}</span>{reportSummary(offer.fish,offer.chapters.length)&&<><br/><span data-report-summary={offer.fish}>{reportSummary(offer.fish,offer.chapters.length)}</span></>}</p>
  <CraftedProductDisclosure featureKey={offer.itemId}/>
  <a className={styles.cta} href={`/yeongnyangi/fortune/?flow=legacy&domain=${domain}&fish=${offer.fish}`} onClick={()=>trackProductStep('product_start_click',domain,offer.itemId,surface)}>이 구성으로 상담 준비하기 →</a>
  <ol className={styles.chapters}>{offer.chapters.map((title,i)=><li key={`${offer.id}-${i}`}>{title}</li>)}</ol>
  <Heading>무료와 유료, 무엇이 다를까?</Heading><p>무료 운세에서는 요약된 흐름을 살펴봐요. 유료 상담은 선택한 체계와 등급에 맞춘 챕터별 해석을 받고, 같은 계정의 영냥이 보관함에서 이어 읽어요. 유료 결과는 결과 화면이나 보관함에서 여러 장의 이미지 리포트로 저장할 수 있고, 무료 운세는 한 장짜리 글귀 카드로 저장해요.</p>
  <a href="/today/">오늘의 무료 흐름 먼저 살펴보기 →</a>
  <div className={styles.offer}><p><LaunchPlannedPrice amount={planned}/><strong>{offer.price.toLocaleString('ko-KR')}원</strong> · {offer.fishName} · {offer.chapters.length}개 챕터</p><p>{offer.paymentLabel}. 다음 화면에서 상담 종류와 프로필을 고르고, 로그인 후 결제창에서 적용 수단과 총액을 확인해요.</p><a href={`/yeongnyangi/fortune/?flow=legacy&domain=${domain}&fish=${offer.fish}`} onClick={()=>trackProductStep('product_start_click',domain,offer.itemId,surface)}>이 구성으로 상담 준비하기 →</a></div>
  </details>
  {surface==='home_catalog'&&<a href={`/yeongnyangi/readings/${domain}/`}>공유할 수 있는 상품 안내 열기 →</a>}
  </div>
 </div>;
}
