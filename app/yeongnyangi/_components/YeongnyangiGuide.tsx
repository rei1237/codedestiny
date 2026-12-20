import PublicRecordLink from '@/app/components/PublicRecordLink';
import {questionManifest,QUESTION_POLICY_VERSION} from '@/worker/yeongnyangi/fortune/ask/question-policy';
import {lifeConsultationManifest} from '@/worker/yeongnyangi/fortune/life-consultation';
import {questionBranchesOn} from '@/worker/yeongnyangi/fortune/life-consultation-contract';
import {ENGINE_ROLLOUT_FLAGS} from '@/worker/lib/engine-rollout.js';
import {single,LOWEST_PRICE,YEONGNYANGI_FAQS} from '@/worker/yeongnyangi/support-knowledge';
import {fishRows} from '../_lib/fish-value-rows';
import styles from './yeongnyangi-guide.module.css';
import CraftedProductDetail from '@/app/components/CraftedProductDetail';
import craftedOverview from '@/content/product-details/yeongnyangi-overview/manifest.json';
import {FUSION_BOOK_CHAPTERS} from '@/worker/yeongnyangi/fortune/fusion-book';
import {EXPANDED_CHAPTERS} from '@/worker/yeongnyangi/fortune/consultation-expansion';
import ReviewProof from '@/app/components/ReviewProof';
import YeongnyangiFaqToon from './YeongnyangiFaqToon';
import YeongnyangiSampleMenu from './YeongnyangiSampleMenu';
import {readingSamples} from './yeongnyangi-examples';

// Server-rendered guide for the indexed /yeongnyangi/ landing ("사주 보는 고양이" brand query).
// 🔴 Prices, the FAQ and the price rows come from worker/yeongnyangi/support-knowledge (payment catalog + question policy),
//    shared with the S9 support desk — never type them here.
//    No typed reviews, ratings or sales counts. ReviewProof shows only purchase-verified reviews fetched on the client
//    (no structured data), and verified facts when there are none.
export {LOWEST_PRICE,YEONGNYANGI_FAQS};
const EXAMPLE_QUESTION='헤어진 뒤 연락이 없어요. 제가 먼저 연락해도 될까요?';
const exampleDecision={version:QUESTION_POLICY_VERSION,category:'love',target:'self',horizon:'current',period:'',situation:'헤어진 뒤 연락이 끊겼어요',options:'',constraints:'',confirmed:true} as const;
const mackerelChapters=lifeConsultationManifest(single('saju','mackerel'),questionManifest('saju','mackerel',exampleDecision,undefined,EXAMPLE_QUESTION),{decision:exampleDecision,question:EXAMPLE_QUESTION,
 branches:questionBranchesOn(ENGINE_ROLLOUT_FLAGS.YEONGNYANGI_QUESTION_BRANCHES_V1,'mackerel')});
if(mackerelChapters.length!==EXPANDED_CHAPTERS.mackerel)throw new Error(`영냥이 고등어 장 구성이 ${mackerelChapters.length}개다.`);

// 2026-10-28 단순화: 예시·깊은 구성·FAQ는 "결제 전에 알아두기" 한 묶음으로 접어 둔다. 접힌 본문도 서버 HTML에 남아 색인된다.
// 2026-12-15 D3 A안: 가격 목록(#yn-prices)은 고민 고르기 바로 아래 「상담 크기 고르기」(FishSizeChooser) 한 블록으로 옮겼다.
export default function YeongnyangiGuide(){
 return <article className={styles.guide} aria-labelledby="yn-example-title">
  <section aria-label="구매 확인 후기">
   <ReviewProof brand="yeongnyangi" productId="yeongnyangi" sampleHref="#yn-example" headingLevel={2}/>
  </section>

  <section id="yn-example" aria-labelledby="yn-example-title">
   <h2 id="yn-example-title" suppressHydrationWarning data-cd-copy="yn.guide.title">이런 상담을 받아요 · 미리 보기</h2>
   <YeongnyangiSampleMenu samples={readingSamples} tarotFeature={single('tarot','salmon').cdFeatureKey}/>
  </section>

  <section id="yn-faq-teaser" className={styles.teaser} aria-labelledby="yn-faq-teaser-title">
   <img data-cd-image="yn.home.faqImage" src="/assets/yeongnyangi/expressions/curious.webp" width={128} height={128} alt="" loading="lazy" decoding="async"/>
   <div>
    <h2 id="yn-faq-teaser-title">결제 전에 궁금한 거 있냥?</h2>
    <p className={styles.teaserBubble}>가격, 상담 구성, 결과 보는 곳까지 영냥이가 컷으로 설명해 줄게냥.</p>
    <p><a className={styles.teaserLink} href="/yeongnyangi/faq/" suppressHydrationWarning data-cd-copy="yn.guide.ask">영냥이에게 물어보기</a></p>
   </div>
  </section>
 </article>;
}

// /yeongnyangi/faq/ 가 쓰는 "결제 전에 알아두기" + 웹툰풍 FAQ. 홈에서는 접힌 안내 대신 위 teaser 한 컷만 둔다.
export function YeongnyangiBeforeGuide(){
 return <article className={styles.guide} aria-labelledby="yn-faq-title">
  <section id="yn-faq-hero" aria-labelledby="yn-faq-title" className={styles.faqHero}>
   <img data-cd-image="yn.faq.image" src="/assets/yeongnyangi/expressions/welcome.webp" width={128} height={128} alt="" decoding="async"/>
   <div><h1 id="yn-faq-title" suppressHydrationWarning data-cd-copy="yn.guide.faq">운세보는 영냥이 자주 묻는 질문</h1><p className={styles.teaserBubble} suppressHydrationWarning data-cd-copy="yn.guide.hint">궁금한 건 여기 다 모아뒀다냥! 질문을 눌러 보라냥.</p></div>
  </section>
  <section id="yn-before" aria-labelledby="yn-guide-title">
   <h2 id="yn-guide-title">결제 전에 알아두기</h2>
   <details id="yn-mackerel" className={styles.panel}><summary>{LOWEST_PRICE} 고등어 상담의 {EXPANDED_CHAPTERS.mackerel}챕터 구성</summary>
    <p>사주 고등어 상담에 아래 질문을 남겼을 때의 장 제목이에요.</p>
    <p className={styles.note}>가상 질문: “{EXAMPLE_QUESTION}” · 타고난 성향을 먼저 읽고, 질문을 세 갈래로 나누어 깊게 살펴본 뒤 근거와 첫 행동을 마지막 장에 모아요. 타로는 타고난 기질 대신 카드에 비친 현재 태도를 읽어요.</p>
    <ol className={styles.chapters}>{mackerelChapters.map(row=><li key={row.key}>{row.title}</li>)}</ol>
    <p><a href={fishRows[0].href} suppressHydrationWarning data-cd-copy="yn.guide.start">사주 고등어 상담 시작하기</a></p>
   </details>
   <details id="yn-receive" className={styles.panel}><summary suppressHydrationWarning data-cd-copy="yn.guide.example">한 가지 질문에서, 차분히 읽는 한 권까지</summary>
    <p suppressHydrationWarning data-cd-copy="yn.guide.answer">궁금한 점의 답부터 읽고, 그 판단의 근거와 반복되는 패턴, 지금 해볼 행동을 챕터별로 살펴보세요. 사주·자미두수·숙요점·베다점·점성술·타로 가운데 원하는 방식으로 시작할 수 있어요.</p>
    <p>여러 관점으로 깊이 읽고 싶다면 <a href="/yeongnyangi/fortune/?product=fusion_all" suppressHydrationWarning data-cd-copy="yn.guide.fusion">생선 오마카세 상담</a>에서 여섯 체계의 독립 해석과 인생 전반, 실행·점검 계획을 이어 읽어요.</p>
    <p className={styles.volume}><strong>{FUSION_BOOK_CHAPTERS.omakase}개 챕터</strong><span>여섯 체계의 해석부터 생활 분야 상담과 실행 노트까지</span></p>
    <p className={styles.note}>오마카세 기준이며 챕터 구성은 상담마다 달라요. 선택한 상담의 구성과 가격은 결제 전에 확인해요.</p>
   </details>
   <div id="yn-faq" className={styles.faqBlock}>
    <h2 suppressHydrationWarning data-cd-copy="yn.guide.faqTitle">자주 묻는 질문</h2>
    <YeongnyangiFaqToon items={YEONGNYANGI_FAQS}/>
    <details className={styles.craftedOverview}><summary suppressHydrationWarning data-cd-copy="yn.guide.method">상담 방식과 전체 구성 자세히 보기</summary><CraftedProductDetail detail={craftedOverview}/><PublicRecordLink/></details>
    <p className={styles.note}>함께 보기: <a href="/ggulggul/" suppressHydrationWarning data-cd-copy="yn.guide.home">꿀꿀운세 홈</a> · <a href="/yeongnyangi/1000-won-fortune/">천원 사주 리포트</a> · <a href="/records/?source=yeongnyangi" suppressHydrationWarning data-cd-copy="yn.guide.library">내 상담</a> · <a href="/privacy/">개인정보 처리방침</a></p>
   </div>
  </section>
 </article>;
}
