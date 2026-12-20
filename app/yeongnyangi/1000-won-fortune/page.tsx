import {fusionChapterCount} from '../_lib/consultation-copy';
import type {Metadata} from 'next';
import {products,systemNames,packages,type Product} from '@/worker/yeongnyangi/payments/catalog';
import {policyForReading,depthDescriptions} from '@/worker/yeongnyangi/fortune/reading-policy';
import {readingManifest} from '@/worker/yeongnyangi/fortune/reading-manifest';
import {consultationChapterCounts} from '@/worker/yeongnyangi/fortune/consultation-kinds';
import {EXPANDED_CHAPTERS} from '@/worker/yeongnyangi/fortune/consultation-expansion';
import {topicCatalog} from '@/worker/yeongnyangi/fortune/topics';
import type {DomainId} from '@/worker/yeongnyangi/fortune/shared/contracts';
import {siteSeo} from '@/lib/seo/siteSeo';
import {FREE_RESULT_GUEST_ENABLED} from '@/lib/guided-flow/flags.mjs';
import {yeongnyangiOgImage} from '../_lib/share-image';
import {buildBreadcrumbJsonLd,buildFaqPageJsonLd,buildServiceJsonLd,buildWebPageJsonLd} from '@/lib/structured-data';
import styles from './page.module.css';
import {SEO_READING_EXAMPLES} from '@/lib/seo-reading-examples';
import FortunePromoCopy from "@/app/components/FortunePromoCopy";
import { isSajuBundleAliasMember } from "@/worker/lib/saju-bundle-policy.js";
import FounderTrust from '@/app/components/FounderTrust';
import LaunchOfferBanner from '../_components/LaunchOfferBanner';
import {PIG_COIN_UNLOCK_PRODUCTS} from '@/worker/lib/paid-feature-registry.js';
import {SAJU_BUNDLE_FEATURE_KEY,SAJU_BUNDLE_LABEL,SAJU_BUNDLE_PRODUCT_ID} from '@/worker/lib/saju-bundle-policy.js';
import SampleExposure from '../_components/SampleExposure';
import KakaoChannelInvite from '@/app/components/KakaoChannelInvite';
import LocalizedGuideScreen from '../_components/LocalizedGuideScreen';
import { ROBOTS_META } from "../../../lib/seo/index-policy.mjs";

// 천원 운세·천원사주 허브(docs/seo/YEONGNYANGI_SEARCH_STRATEGY.md). 주소는 그대로 두고 내용만 바꿨다.
// 2026-11-11 승인: 옛 천원 사주 리포트 3종(FUN)은 계산형 무료 콘텐츠다. 기존 구매 결과는 보존한다.
// 이 페이지는 계산형 리포트와 별도 AI 상담을 구분한다. 유료 라이트·대운과 상담 가격은 정본을 따른다.
// 🔴 가격·챕터·분량·입력 조건을 여기 숫자로 적지 말 것 — 결제 가격표와 상담 매니페스트에서 빌드 때 읽는다.
//    묶음 가격은 정본 가격표(PIG_COIN_UNLOCK_PRODUCTS)에서 읽고, 없거나 0원이면 빌드를 멈춘다. 옛 개별 가격 1,000원은 어디에도 적지 않는다.
// Service 에 Offer 를 붙이지 않는다 — buildKrwOffer 는 verify:paid-service-offer 가 결제 CI 트리거·결제 상수 대조 등록을 요구한다. 가격은 본문 표가 정본 가격표에서 읽는다.
// 🔴 무료 키워드는 꿀꿀운세 랜딩(/saju/ 등)의 몫이다. 제목·H1·설명에 "무료"를 넣지 않는다.
const PATH='/yeongnyangi/1000-won-fortune/';
const PAGE_URL=`https://code-destiny.com${PATH}`;
const DOMAINS:DomainId[]=['saju','ziwei','sukuyo','vedic','astrology','tarot'];
const TIERS=['mackerel','salmon','flounder','tuna'] as const;
const won=(amount:number)=>`${amount.toLocaleString('ko-KR')}원`;
const single=(domain:DomainId,fish:string)=>{const p=products.find(item=>item.readingKind==='single'&&item.domain===domain&&item.fishId===fish);if(!p)throw new Error(`영냥이 상품 없음: ${domain}_${fish}`);return p;};
const mackerels=DOMAINS.map(domain=>single(domain,'mackerel'));
if(new Set(mackerels.map(p=>p.priceKRW)).size!==1)throw new Error('천원사주 허브: 고등어 가격이 체계마다 다르다.');
const PRICE=won(mackerels[0].priceKRW);
// 옛 천원 사주 콘텐츠. 무료 만세력 결과 화면에서 개별 리포트로 이어진다(js/core/saju/reportDashboard.js).
const FUN_ENTRY_HREF='/ggulggul/?action=cdOneStepFreeSajuEntry';
const BUNDLE_SPEC=(PIG_COIN_UNLOCK_PRODUCTS as Record<string,{amountKRW?:number;featureKey?:string}>)[SAJU_BUNDLE_PRODUCT_ID];
if(!BUNDLE_SPEC||BUNDLE_SPEC.featureKey!==SAJU_BUNDLE_FEATURE_KEY||!BUNDLE_SPEC.amountKRW)throw new Error('천원 운세 허브: 라이트 사주 풀이 가격표를 찾지 못했다.');
const BUNDLE_PRICE=won(BUNDLE_SPEC.amountKRW);
const FUN=[
 {key:'rpt_specialCharmCard',name:'나의 매력 클래스',desc:'신살로 보는 도화·역마 지수와 함께, 요즘 유독 시선이 머무는 내 매력 포인트를 정리해요.'},
 {key:'rpt_skillTreeCard',name:'인생 스킬 트리',desc:'사주의 강점과 약점을 RPG 능력치처럼 보여 주고, 어떤 스탯부터 키우면 좋을지 성장 루트를 제시해요.'},
 {key:'fun.quantumLotto.ritualReport',name:'달빛 럭키 리추얼',desc:'상징 번호마다 해석을 붙이고 이번 주 금전 루틴을 정리한 리포트예요. 복권 결과를 예측하거나 보장하지 않아요.'},
] as const;
const QUESTION_HREF='/yeongnyangi/fortune/?flow=question&domain=saju&fish=mackerel';
const fusions=products.filter(p=>p.readingKind!=='single');
const chapterRange=(items:Product[])=>{const counts=items.flatMap(p=>p.readingKind==='single'?consultationChapterCounts(p):[fusionChapterCount(p)]);const min=Math.min(...counts),max=Math.max(...counts);return min===max?`${min}개`:`${min}~${max}개`;};
const mackerelPolicy=policyForReading('mackerel',mackerels[0].manifestVersion);

// 필수 입력은 worker/yeongnyangi/fortune/shared/input.ts 의 서버 검증을 옮긴 요약이다(화면 설명용).
const SYSTEMS:Record<DomainId,{name:string;lede:string;input:string;freeHref:string;freeLabel:string}>={
 saju:{name:'고등어 사주',lede:'태어난 연·월·일·시의 네 기둥으로 오행의 균형과 십성을 계산하고, 기질과 일하는 방식, 사랑할 때의 모습, 돈의 흐름을 챕터로 나눠 풀어요.',input:'생년월일과 성별이 필요해요. 출생시간은 알면 넣고, 몰라도 상담할 수 있어요.',freeHref:'/saju/',freeLabel:'무료 만세력 먼저 보기'},
 ziwei:{name:'고등어 자미두수',lede:'자미두수 명반의 명궁·신궁과 궁에 놓인 별을 바탕으로 나를 이루는 성향, 일에서 드러나는 강점, 가까운 관계의 방식을 읽어요.',input:'생년월일, 출생시간, 성별이 필요해요. 자미두수는 시간이 명반을 바꾸므로 출생시간 없이는 상담하지 않아요.',freeHref:'/ziwei/',freeLabel:'자미두수 명반 먼저 보기'},
 sukuyo:{name:'고등어 숙요점',lede:'태어난 날 달이 머문 27수로 본명숙을 정하고, 감정이 움직이는 방식과 관계를 대하는 기본 태도를 살펴요. 궁합 상대 프로필을 함께 고르면 두 사람의 관계를 읽어요.',input:'생년월일, 출생시간, 출생지역이 필요해요. 궁합으로 볼 때는 상대의 같은 정보가 담긴 프로필도 필요해요.',freeHref:'/sukuyo/',freeLabel:'본명숙 먼저 보기'},
 vedic:{name:'고등어 베다점',lede:'인도 점성술(조티쉬)의 라그나와 달, 행성 배치를 계산해 삶을 마주하는 태도와 마음이 편안해지는 조건, 타고난 재능을 읽어요.',input:'생년월일, 출생시간, 출생지역이 필요해요. 지역은 시간대와 상승궁 계산에 쓰여요.',freeHref:'/vedic/',freeLabel:'베다 점성술 먼저 보기'},
 astrology:{name:'고등어 점성술',lede:'서양 점성술 출생 차트의 태양·달·상승점과 행성 사이의 각을 바탕으로 감정의 안정감과 재능, 표현 방식을 살펴요. 실시간 트랜짓은 포함하지 않아요.',input:'생년월일, 출생시간, 출생지역이 필요해요.',freeHref:'/astrology/',freeLabel:'별자리 차트 먼저 보기'},
 tarot:{name:'고등어 타로',lede:'출생정보 없이 지금의 질문과 뽑힌 카드의 상징으로 현재 상황의 핵심, 카드가 이어지는 흐름, 선택할 때 주의할 점을 읽어요.',input:'출생정보는 필요하지 않아요. 궁금한 질문을 남기면 돼요.',freeHref:'/tarot/',freeLabel:'타로 카드 먼저 뽑아보기'},
};
const TOPICS=Object.values(topicCatalog).map(topic=>topic.label).join(', ');
const sukuyoPair=readingManifest(single('sukuyo','mackerel'),'general','compatibility');

const FAQS=[
 {question:'천원 운세로 찾던 사주 리포트는 어디서 볼 수 있나요?',answer:`${FUN.map(item=>item.name).join(', ')} ${FUN.length}가지는 계산한 명식으로 읽는 콘텐츠예요. 만세력 결과 화면에서 각 리포트를 열 수 있고, 이미 구매하신 결과도 계속 열어 보실 수 있어요. 달빛 럭키 리추얼은 로또 번호와 번호별 해석, 금전 루틴을 한 리포트에 담아요. 내 질문을 AI가 챕터로 길게 풀어 주는 영냥이 상담은 고등어 ${PRICE}부터예요.`},
 {question:`${SAJU_BUNDLE_LABEL}에는 무엇이 들어 있나요?`,answer:`라이트 사주 풀이와 사주 대운 분석을 한 번 결제(${BUNDLE_PRICE})로 영구히 읽는 상품이에요. 구매한 생년월일의 사주에 붙고 이용 기간이 없어요. 기본 명식은 무료예요. 재미 사주 리포트는 카드에서 이용 조건을 확인할 수 있어요. AI 상담과 AI 궁합은 별도 상품이며, 기존 구매 권리는 그대로 유지해요. 이용 가능한 결제 수단과 총액은 결제창에서 확인해 주세요.`},
 {question:'영냥이 상담도 천원인가요?',answer:`아니요. 영냥이 고등어 상담은 사주, 자미두수, 숙요점, 베다점, 점성술, 타로 여섯 가지 모두 ${PRICE}이에요. 더 깊은 상담은 ${TIERS.slice(1).map(fish=>`${packages[fish].name} ${won(single('saju',fish).priceKRW)}`).join(', ')}으로 구성되며, 초융합 상담도 별도 가격이에요. 선택한 상품의 가격과 이용권 적용 여부는 결제창에서 확인해 주세요.`},
 {question:'영냥이 상담은 이용권이나 월정석으로도 볼 수 있나요?',answer:'꿀단지 이용권은 건당 상한 이하의 상담에 적용됩니다. 작은 꿀단지는 건당 상한이 낮아 영냥이 상담에 쓸 수 없어요. 월정석도 쓸 수 있고, 꿀단지가 없다면 카드·카카오페이 등의 단건 결제로 이용할 수 있어요.'},
 {question:'출생시간을 모르면 상담할 수 없나요?',answer:'고등어 사주 상담은 출생시간 없이도 상담할 수 있어요. 자미두수, 숙요점, 베다점, 점성술은 출생시간으로 계산이 달라지므로 시간이 필요하고, 타로는 출생정보 없이 질문만으로 상담해요.'},
 {question:'영냥이 상담으로 궁합도 볼 수 있나요?',answer:`숙요점 고등어 상담에서 궁합 상대 프로필을 함께 고르면 두 사람의 관계를 ${sukuyoPair.length}개 챕터로 읽어요. 다른 운세의 궁합 지원 여부와 필요한 정보는 상담 종류에서 확인할 수 있어요. 꿀꿀운세 궁합 페이지도 함께 둘러볼 수 있어요.`},
 {question:'결제한 상담은 다시 볼 수 있나요?',answer:'네. 같은 CODE DESTINY 계정으로 로그인하면 영냥이 보관함에서 결제한 상담을 다시 열 수 있어요.'},
 {question:'상담 결과는 누가 쓰나요?',answer:'운세 계산은 각 체계의 계산 엔진이 하고, 그 계산 결과를 바탕으로 AI가 영냥이의 말투로 해설을 써요. 결과는 선택을 돕는 참고 자료이며 미래를 확정하지 않아요.'},
 {question:'환불은 어떻게 하나요?',answer:'결제와 환불 기준은 CODE DESTINY 환불 정책을 따라요. 문제가 있으면 문의하기로 결제 내역과 함께 알려 주세요.'},
 {question:'입력한 생년월일과 질문은 어떻게 쓰이나요?',answer:'입력한 출생정보와 질문은 상담을 계산하고 결과를 기록해 다시 보여 주는 데 쓰여요. 보관과 처리 방식은 개인정보 처리방침에서 확인할 수 있어요.'},
];

const TITLE='영냥이 사주 상담 가격과 구성 | 옛 천원 운세 안내';
const DESCRIPTION=`영냥이 사주 상담의 가격(${PRICE}부터)과 챕터 구성을 안내해요. 천원 운세는 끝난 이벤트 이름이며, 그때의 사주 리포트 ${FUN.length}종을 지금 보는 방법도 알려 드려요.`;
const OG_TITLE=TITLE;

export const metadata:Metadata={
 metadataBase:new URL('https://code-destiny.com'),
 title:{absolute:TITLE},
 description:DESCRIPTION,
 keywords:['천원 운세','천원운세','천원사주','천원 사주풀이','사주 리포트','영냥이 상담'],
 alternates:{canonical:PAGE_URL},
 robots:ROBOTS_META.INDEX,
 openGraph:{type:'website',locale:'ko_KR',url:PAGE_URL,siteName:siteSeo.brandName,title:OG_TITLE,description:DESCRIPTION,images:[yeongnyangiOgImage]},
 twitter:{card:'summary_large_image',title:OG_TITLE,description:DESCRIPTION,images:[yeongnyangiOgImage.url]},
};

const jsonLd=[
 buildWebPageJsonLd({title:TITLE,description:DESCRIPTION,path:PATH}),
 buildBreadcrumbJsonLd([{name:'꿀꿀 운세',path:'/'},{name:'천원 운세·천원사주',path:PATH}]),
 buildServiceJsonLd({name:'계산형 재미 사주 리포트',description:`무료 만세력 결과 화면에서 ${FUN.map(item=>item.name).join('·')} ${FUN.length}종을 여는 방법과 이용 조건을 안내해요. 영냥이 상담은 별도 가격(고등어 ${PRICE}부터)이에요.`,path:PATH}),
 buildFaqPageJsonLd(FAQS),
];
const serialize=(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c');

export default function Page(){
 return <LocalizedGuideScreen><article className={styles.hub}>
  <nav className={styles.crumbs} aria-label="현재 위치"><a href="/">꿀꿀 운세</a><span aria-hidden="true">›</span><span aria-current="page">천원 운세·천원사주</span></nav>

  <section className={styles.intro}>
   <div>
    <p className={styles.kicker}>꿀꿀 운세 · 사주 리포트</p>
    <h1><span className={styles.h1Line}>영냥이 사주 상담,</span> <span className={styles.h1Line}>가격과 구성</span></h1>
    <p>천원 운세는 지금은 끝난 예전 이벤트 이름이에요. 천원 운세로 알려졌던 나의 매력 클래스, 인생 스킬 트리, 달빛 럭키 리추얼은 만세력 결과에서 찾을 수 있어요. 만세력과 기본풀이를 본 뒤 각 리포트를 이미지와 함께 펼쳐 보세요. 이미 구매하신 결과도 그대로 계속 열려요.</p>
    <p>한 가지 고민을 근거와 함께 길게 읽고 싶다면 영냥이 고등어 상담({PRICE})이 맞아요. 새 질문으로 시작하는 사주 고등어 상담은 {EXPANDED_CHAPTERS.mackerel}개 챕터에서 내 기질과 고민의 흐름을 읽고, 왜 그렇게 해석했는지와 생활 속에서 해볼 행동을 함께 살펴요.</p>
    <p className={styles.actions} data-cd-cross-sell="thousand_won_intro"><a className={styles.primary} href="#fun">재미 사주 리포트 보기</a><a href={QUESTION_HREF}>{PRICE} 사주에 내 질문 남기기</a></p>
    <p className={styles.policy}><FortunePromoCopy after="재미 사주 리포트는 카드마다 이용 조건을 확인할 수 있어요.">행사 기간에는 계산형 재미 리포트를 무료로 이용해요.</FortunePromoCopy> 별도 AI 상담은 결제창에서 총액과 적용 수단을 확인하며, 자동 결제는 없어요.</p>
   </div>
   <img src="/assets/yeongnyangi/hero.webp" width={480} height={480} alt="생선을 기다리며 사주를 봐 주는 고양이 영냥이" fetchPriority="high"/>
  </section>

  <section id="fun" aria-labelledby="fun-title">
   <h2 id="fun-title">재미 사주 리포트</h2>
   <p>만세력 결과 화면에서 아래 리포트를 각각 열 수 있어요. 내 사주 계산 결과와 고정 해석으로 만드는 콘텐츠이며, 카드마다 읽을 수 있는 내용을 안내해요.</p>
   <div className={styles.systems}>
    {FUN.map(item=><section key={item.key} className={styles.system} aria-labelledby={`fun-${item.key.replace(/\W/g,'-')}`}>
     <h3 id={`fun-${item.key.replace(/\W/g,'-')}`}>{item.name} <small><FortunePromoCopy after={isSajuBundleAliasMember(item.key) ? "라이트 사주 풀이에 포함" : "기존 구매 결과 다시 보기"}>무료</FortunePromoCopy></small></h3>
     <p>{item.desc}</p>
    </section>)}
   </div>
   <p className={styles.actions} data-cd-cross-sell="thousand_won_fun"><a className={styles.primary} href={FUN_ENTRY_HREF}>만세력에서 재미 사주 보기</a><a href="#example" suppressHydrationWarning data-cd-copy="yn.cheap.example">영냥이 상담 예시 보기</a></p>
  </section>

  <section id="example" className={styles.sample} aria-labelledby="example-title">
   <h2 id="example-title" suppressHydrationWarning data-cd-copy="yn.cheap.question">내 질문에는 어떤 답이 올까요?</h2>
   <p>가상 입력으로 만든 짧은 편집 예시예요. 실제 고객 데이터나 AI가 생성한 상담 원문이 아니며, 새 질문으로 시작하는 상담의 전체 {EXPANDED_CHAPTERS.mackerel}개 챕터 중 답변의 형태를 보여드려요.</p>
   <dl className={styles.sampleReading}>
    <dt suppressHydrationWarning data-cd-copy="yn.cheap.ask">질문 예시</dt><dd>헤어진 뒤 연락이 없어요. 제가 먼저 연락해도 될까요?</dd>
    <dt suppressHydrationWarning data-cd-copy="yn.cheap.answer">답변 예시</dt><dd>연락하고 싶은 마음과 다시 거절당할까 두려운 마음이 함께 들 수 있어. 가령 명식에서 관계를 오래 붙드는 성향이 읽힌다면, 이번 연락으로 무엇을 확인하고 싶은지 먼저 적어보자. 상대가 거리를 요청했다면 그 뜻을 존중하고, 그렇지 않다면 답을 재촉하지 않는 짧은 안부부터 생각해볼 수 있어. 재회를 약속하는 해석은 아니야.</dd>
    <dt suppressHydrationWarning data-cd-copy="yn.cheap.basis">계산 근거와 해석의 한계</dt><dd>{SEO_READING_EXAMPLES['/saju'].fact} {SEO_READING_EXAMPLES['/saju'].interpretation}</dd>
    <dt suppressHydrationWarning data-cd-copy="yn.cheap.action">오늘 해볼 행동</dt><dd>{SEO_READING_EXAMPLES['/saju'].action} 확인할 항목 하나와 결정할 기한을 정해 보세요.</dd>
   </dl>
   <details><summary>가상 입력과 계산 기준 보기</summary><p>{SEO_READING_EXAMPLES['/saju'].input}</p><a href="/methodology/" suppressHydrationWarning data-cd-copy="yn.cheap.method">계산과 해석 기준</a></details>
   <p className={styles.actions} data-cd-cross-sell="thousand_won_example"><a className={styles.primary} href={QUESTION_HREF}>내 질문으로 {PRICE} 상담 준비하기</a><a href="#systems" suppressHydrationWarning data-cd-copy="yn.cheap.compare">다른 운세와 필요한 정보 보기</a></p>
   <SampleExposure targetId="example" itemId={mackerels[0].cdFeatureKey} contentId="mackerel-question-v1"/>
  </section>

  <FounderTrust/>
  <LaunchOfferBanner/>
  <section aria-labelledby="what">
   <h2 id="what">천원사주·천원운세와 영냥이 상담</h2>
   <p>천원 운세, 천원운세로 찾으시던 사주 리포트 {FUN.length}가지는 이제 추가 결제 없이 볼 수 있어요. 영냥이 상담은 고등어 {PRICE}부터 시작하며, 꿀단지 이용권 한도·월정석 또는 단건 결제로 한 번의 상담 결과를 받아요. 자동 결제는 아니에요.</p>
   <p>고등어 상담은 사주가 {mackerels[0].chapterCount}개, 다른 체계가 {chapterRange(mackerels.slice(1))} 챕터로 구성돼요. 상담 종류를 골라 시작할 때의 챕터 수예요. 이 페이지의 질문 버튼이나 영냥이 첫 화면의 질문 상담에서 새 한국어 질문으로 시작하면 같은 {PRICE}에 {EXPANDED_CHAPTERS.mackerel}개 챕터로 구성돼요. 챕터마다 {mackerelPolicy.depth.join(' → ')} 순서로 내용을 담아요. 짧은 운세 문장 한 줄이 아니라, 왜 그렇게 읽었는지와 오늘 해볼 수 있는 첫 행동까지 함께 받는 구성이에요.</p>
   <p>운세마다 해석·궁합 등 제공하는 상담 종류를 먼저 골라요. 무엇이든 물어보기에서는 {TOPICS} 등의 주제를 고르고 궁금한 질문을 1,000자까지 남겨요. 타로는 카드에 물어볼 질문을 따로 적어요.</p>
  </section>

  <section aria-labelledby="systems">
   <h2 id="systems">체계별 영냥이 고등어 상담</h2>
   <p>여섯 가지 고등어 상담은 가격이 같고, 계산에 쓰는 정보와 챕터 구성이 달라요. 아래 챕터 수와 제목은 상담 종류를 골라 시작할 때 기준이고, 실제 상담이 만들어지는 순서 그대로예요.</p>
   <div className={styles.systems}>
    {mackerels.map(p=>{const info=SYSTEMS[p.domain];const chapters=readingManifest(p);return <section key={p.id} id={p.domain} className={styles.system} aria-labelledby={`${p.domain}-title`}>
     <h3 id={`${p.domain}-title`}>{info.name} <small>{systemNames[p.domain]} · {won(p.priceKRW)} · {p.chapterCount}개 챕터</small></h3>
     <p>{info.lede}</p>
     <p><strong>필요한 정보</strong> {info.input}</p>
     <ol className={styles.chapters}>{chapters.map(chapter=><li key={chapter.id}>{chapter.title}</li>)}</ol>
     {p.domain==='sukuyo'&&<p><strong>숙요 궁합</strong> 상대 프로필을 고르면 {sukuyoPair.map(chapter=>chapter.title).join(', ')} 순서로 두 사람의 관계를 읽어요.</p>}
     <p className={styles.links} data-cd-cross-sell={`thousand_won_${p.domain}`}><a className={styles.primary} href={`/yeongnyangi/fortune/?domain=${p.domain}&fish=mackerel`}>{info.name} 상담 알아보기</a><a href={info.freeHref}>{info.freeLabel}</a></p>
    </section>;})}
   </div>
  </section>

  <section aria-labelledby="difference">
   <h2 id="difference">무료 운세와 영냥이 상담의 차이</h2>
   <p>꿀꿀운세의 기본 기능을 먼저 살펴보세요. <a href="/today/">오늘의 운세</a>, <a href="/saju/">무료 만세력</a>, <a href="/ziwei/">자미두수 명반</a>, <a href="/sukuyo/">숙요점 본명숙</a>, <a href="/vedic/">베다 점성술</a>, <a href="/astrology/">점성술 차트</a>, <a href="/tarot/">타로</a>에서 각 기능을 알아볼 수 있어요. {FREE_RESULT_GUEST_ENABLED?'무료 만세력은 출생 정보를 입력하면 로그인 없이 결과를 확인해요.':'무료 만세력은 출생 정보를 입력하고 회원가입 또는 로그인 후 결과를 확인해요.'}만세력 아래에서 무료 기본풀이를 읽고 재미 리포트의 이용 방법을 확인할 수 있어요. 라이트 사주 풀이·사주 대운 분석은 {SAJU_BUNDLE_LABEL}({BUNDLE_PRICE})로 별도 제공해요.</p>
   <p>영냥이 상담은 같은 계산을 출발점으로 삼되, 내가 고른 주제와 질문을 반영해 챕터별로 이어지는 글을 새로 써요. 결과는 내 계정의 상담 기록에 남아 나중에 다시 열 수 있어요. 기본 성향만 알고 싶다면 무료 페이지로 충분하고, 한 가지 고민을 근거와 함께 길게 읽고 싶을 때 영냥이 상담이 맞아요.</p>
   <div className={styles.tableWrap}><table>
    <caption>무료 운세 페이지와 영냥이 고등어 상담 비교</caption>
    <thead><tr><th scope="col">구분</th><th scope="col">꿀꿀운세 무료 페이지</th><th scope="col">영냥이 고등어 상담</th></tr></thead>
    <tbody>
     <tr><th scope="row">비용</th><td>무료</td><td>{PRICE} · 꿀단지 이용권·월정석 또는 단건 결제</td></tr>
     <tr><th scope="row">결과 형태</th><td>만세력·기본풀이</td><td>{chapterRange(mackerels)} 챕터로 나눈 상담 글</td></tr>
     <tr><th scope="row">주제·질문 반영</th><td>페이지마다 정해진 항목</td><td>운세별 전용 상담 또는 무엇이든 물어보기</td></tr>
     <tr><th scope="row">로그인</th><td>{FREE_RESULT_GUEST_ENABLED?'무료 만세력 결과는 로그인 없이 확인 · 저장·상세 풀이는 로그인':'기능별로 다름 · 무료 만세력은 로그인 후 결과 확인'}</td><td>CODE DESTINY 계정 필요</td></tr>
     <tr><th scope="row">다시 보기</th><td>입력 정보로 다시 계산</td><td>영냥이 보관함에서 다시 열기</td></tr>
    </tbody>
   </table></div>
  </section>

  <section aria-labelledby="how">
   <h2 id="how">영냥이 상담 이용 방법</h2>
   <ol className={styles.steps}>
    <li><strong>운세 체계 고르기</strong> 사주, 자미두수, 숙요점, 베다점, 점성술, 타로 중 하나를 고르고 고등어를 선택해요.</li>
    <li><strong>프로필 고르기</strong> CODE DESTINY 계정으로 로그인한 뒤 생년월일이 담긴 프로필을 골라요. 타로는 이 단계가 없어요.</li>
    <li><strong>상담 종류 확인하기</strong> 선택한 상담의 목차를 확인해요. 무엇이든 물어보기와 타로에서는 궁금한 질문을 남겨요.</li>
    <li><strong>이용 내용 확인</strong> 결제창에서 적용할 수단과 {PRICE} 금액을 확인한 뒤, 꿀단지 이용권·월정석 또는 카드·카카오페이 등의 단건 결제를 선택해요.</li>
    <li><strong>상담 읽기</strong> 결제가 끝나면 상담 결과 화면으로 돌아와요. 이후에는 <a href="/records/?source=yeongnyangi">내 상담</a>에서 다시 열 수 있어요.</li>
   </ol>
  </section>

  <section aria-labelledby="prices">
   <h2 id="prices">생선별 가격과 상담 깊이</h2>
   <p>고등어가 부담 없이 시작하는 {PRICE} 상담이라면, 연어부터는 같은 체계를 더 많은 챕터로 깊게 읽어요. 타로를 제외한 광어와 참치 상담은 출생시간, 출생지역, 성별이 모두 있어야 해요. 가격은 여섯 체계가 같아요.</p>
   <div className={styles.tableWrap}><table>
    <caption>영냥이 생선별 상담 가격과 구성</caption>
    <thead><tr><th scope="col">생선</th><th scope="col">가격</th><th scope="col">챕터</th><th scope="col">상담 깊이</th></tr></thead>
    <tbody>
     {TIERS.map(tier=>{const items=DOMAINS.map(domain=>single(domain,tier));const prices=[...new Set(items.map(p=>p.priceKRW))];if(prices.length!==1)throw new Error(`영냥이 ${tier} 가격이 체계마다 다르다: ${prices.join(',')}`);return <tr key={tier}><th scope="row">{packages[tier].name}</th><td>{won(prices[0])}</td><td>{chapterRange(items)}</td><td>{depthDescriptions[tier]}</td></tr>;})}
     {(['assorted','omakase'] as const).map(fish=>{const items=fusions.filter(p=>p.fishId===fish);if(new Set(items.map(p=>p.priceKRW)).size!==1)throw new Error(`영냥이 ${fish} 가격이 상품마다 다르다`);return <tr key={fish}><th scope="row">{packages[fish].name}</th><td>{won(items[0].priceKRW)}</td><td>{chapterRange(items)}</td><td>{depthDescriptions[fish]} · 체계별 심화 · 생활 상담 · 실행 노트 ({items.map(p=>p.name).join(' / ')})</td></tr>;})}
    </tbody>
   </table></div>
  </section>

  <section aria-labelledby="faq">
   <h2 id="faq">천원 운세·천원사주 자주 묻는 질문</h2>
   <div className={styles.faq}>{FAQS.map(item=><section key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></section>)}</div>
   <p className={styles.policy}>함께 보기: <a href="/compatibility/">꿀꿀운세 궁합</a> · <a href="/refund-policy/">환불 정책</a> · <a href="/privacy/">개인정보 처리방침</a> · <a href="/contact/">문의하기</a></p>
  </section>

  <section className={styles.closing} aria-labelledby="start">
   <h2 id="start">영냥이에게 첫 이야기를 들려줘</h2>
   <p>가볍게 시작하고 싶다면 무료 만세력부터, 한 가지 고민을 깊게 보고 싶다면 출생시간 없이도 가능한 고등어 사주나 지금 질문에 답하는 고등어 타로부터 시작해 보세요.</p>
   <p className={styles.actions} data-cd-cross-sell="thousand_won_closing"><a className={styles.primary} href={QUESTION_HREF}>내 질문으로 {PRICE} 상담 준비하기</a><a href="/yeongnyangi/fortune/?domain=tarot&fish=mackerel">고등어 타로 상담 알아보기</a><a href="/yeongnyangi/">영냥이의 방 둘러보기</a></p>
  </section>

  <KakaoChannelInvite source="product_detail" />
  {jsonLd.map((item,index)=><script key={index} type="application/ld+json" dangerouslySetInnerHTML={{__html:serialize(item)}}/>)}
 </article></LocalizedGuideScreen>;
}
