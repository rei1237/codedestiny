import Image from 'next/image';
import Link from 'next/link';
import styles from './preview.module.css';
import BeautyLetter, { type LetterResult } from './BeautyLetter';

const diyLabels = {
  area: '사용 부위', materials: '재료', amount: '분량', duration: '사용 시간',
  frequency: '사용 빈도', rinse: '세안', storageOrDisposal: '보관 또는 폐기',
};

type Card = {
  candidateId: string;
  title: string;
  summary: string;
  reason?: string;
  use: { limits: string[]; steps: string[]; diy?: Record<keyof typeof diyLabels, string> };
  sourceIds: string[];
};
type Report = {
  version: 2;
  summary: string;
  theme: { explanation: string; motifs: { element: string; traditional: string; design: string }[] };
  priorities: Card[];
  routine: { morning: Card[]; evening: Card[] };
  selectionCriteria: Card[];
  finishedProducts: Card[];
  homeCare: { recommendation: Card | null; alternative: Card };
  introduction: Card;
  foodRecipe: { id: string; title: string; path: string };
  makeup?: { product: string; step: string; why: string; optional: string | null; useNote: string; sourceId: string };
  foodSuggestions?: { taste: string; items: { id: string; title: string; path: string; reason: string }[] };
  limitations: string[];
  references: { id: string; title: string; url: string; checkedAt: string }[];
};

export type BeautyPreviewResult = { version: 1; summary: string } | Report | LetterResult;

function Cards({ cards, mode = 'use' }: { cards: Card[]; mode?: 'use' | 'reason' }) {
  return <ol className={styles.cards}>{cards.map(card => (
    <li key={card.candidateId}>
      <strong>{card.title}</strong>
      <p>{card.reason || card.summary}</p>
      {mode === 'use' && <>
        <DiyConditions conditions={card.use.diy} />
        {card.use.steps.map(line => <p key={line}>{line}</p>)}
        {card.use.limits.map(line => <p key={line}>{line}</p>)}
        {card.sourceIds.length > 0 && <a className={styles.refLink} href={`#beauty-ref-${card.sourceIds[0]}`} aria-label={`${card.title}의 참고 자료`}>참고 자료</a>}
      </>}
    </li>
  ))}</ol>;
}

function DiyConditions({ conditions }: { conditions?: NonNullable<Card['use']['diy']> }) {
  if (!conditions) return null;
  return <dl>{Object.entries(diyLabels).map(([key, label]) => (
    <div key={key}><dt>{label}</dt><dd>{conditions[key as keyof typeof diyLabels]}</dd></div>
  ))}</dl>;
}

export default function BeautyResultPreview({ result, mock = true }: { result: BeautyPreviewResult; mock?: boolean }) {
  if (result.version === 3 || result.version === 4) return <BeautyLetter result={result} mock={mock} />;
  return (
    <article className={styles.reading} aria-labelledby="beauty-generated-heading">
      <header>
        <p className={styles.tag}>{mock ? '모의 AI 생성 결과' : 'AI 생성 결과'}</p>
        <h3 id="beauty-generated-heading">연이가 정리한 오늘의 루틴</h3>
        <p className={styles.lead}>{result.summary}</p>
        <p>{mock ? '가상 선택으로 만든 예시예요.' : 'AI가 관리 이유와 순서를 정리했어요. 제품 사용 안내와 참고 자료를 함께 확인할 수 있어요.'}</p>
      </header>
      {result.version === 2 && <>
        <section aria-labelledby="result-theme">
          <h3 id="result-theme">이번에 고른 오행 테마</h3>
          <ul className={styles.motifs}>{result.theme.motifs.map(({ element, traditional, design }) =>
            <li key={element} data-element={element}>{traditional} · {design}</li>)}</ul>
          <p>오행에서 색과 분위기를 골랐어요. 화장품은 원하는 사용감과 제품에 적힌 용도에 맞춰 골라요.</p>
        </section>
        {result.makeup && <section aria-labelledby="result-makeup">
          <h3 id="result-makeup">오늘 이렇게 화장해 보세요</h3>
          <ul className={styles.cards}><li>
            <strong>{result.makeup.product}</strong>
            <p>{result.makeup.step}</p>
            <p>{result.makeup.why}</p>
            {result.makeup.optional && <p>시간이 더 있다면 {result.makeup.optional}</p>}
            <p>{result.makeup.useNote}</p>
            <a className={styles.refLink} href={`#beauty-ref-${result.makeup.sourceId}`}>화장품 사용 안내 출처</a>
          </li></ul>
        </section>}
        <section aria-labelledby="result-priority">
          <h3 id="result-priority">관리 정보를 고른 이유</h3>
          <Cards cards={result.priorities} mode="reason" />
        </section>
        <section aria-labelledby="result-routine">
          <h3 id="result-routine">아침·저녁 관리 순서</h3>
          <div className={styles.routineGrid}>
            <div><h4>아침 루틴</h4><Cards cards={result.routine.morning} /></div>
            <div><h4>저녁 루틴</h4><Cards cards={result.routine.evening} /></div>
          </div>
        </section>
        <section aria-labelledby="result-criteria">
          <h3 id="result-criteria">화장품 고르는 법</h3>
          <Cards cards={result.selectionCriteria} />
          {result.finishedProducts.length > 0 && <><h4>공식 표시가 확인된 완제품 예시</h4><Cards cards={result.finishedProducts} /></>}
        </section>
        <section aria-labelledby="result-home">
          <h3 id="result-home">홈케어와 대체 방법</h3>
          {!result.homeCare.recommendation && <p>확인된 공용 팩 후보가 없어 기본 홈케어를 안내해요.</p>}
          <Cards cards={[...(result.homeCare.recommendation ? [result.homeCare.recommendation] : []), result.homeCare.alternative]} />
        </section>
        <section aria-labelledby="result-intro">
          <h3 id="result-intro">새 제품 도입 순서</h3>
          <ol className={styles.inline}>{result.introduction.use.steps.map(step => <li key={step}>{step}</li>)}</ol>
          {result.introduction.use.limits.map(line => <p key={line}>{line}</p>)}
        </section>
        <section aria-labelledby="result-food">
          <h3 id="result-food">이 테마에 어울리는 음식</h3>
          {result.foodSuggestions ? <>
            <p>{result.foodSuggestions.taste}이 좋다면 마음에 드는 메뉴를 골라보세요.</p>
            <Image className={styles.foodBanner} src="/images/yeoni-beauty/moonlit-table-v1.webp" alt=""
              width={1040} height={400} loading="lazy" sizes="(max-width: 720px) 90vw, 900px" />
            <ul className={styles.foodCards} role="list">{result.foodSuggestions.items.map(item => <li key={item.id}>
              <Image className={styles.foodCover} src={`/images/yeoni-beauty/food/${item.id}.webp`} alt=""
                width={384} height={256} loading="lazy" sizes="(max-width: 660px) 96px, (max-width: 900px) 40vw, 384px" />
              <div className={styles.foodCopy}>
                <h4>{item.title}</h4>
                <p>{item.reason}</p>
                <Link className={styles.refLink} href={item.path} prefetch={false} aria-label={`${item.title} 만드는 법`}>만드는 법 보기</Link>
              </div>
            </li>)}</ul>
          </> : <p><Link className={styles.refLink} href={result.foodRecipe.path} prefetch={false}>{result.foodRecipe.title}</Link></p>}
        </section>
        <section aria-labelledby="result-sources">
          <h3 id="result-sources">안내의 한계와 참고 자료</h3>
          {result.limitations.map(line => <p key={line}>{line}</p>)}
          <ul className={styles.refs}>{result.references.map(ref => <li key={ref.id} id={`beauty-ref-${ref.id}`}>
            <a href={ref.url}>{ref.title}</a> · {ref.checkedAt} 확인
          </li>)}</ul>
        </section>
      </>}
    </article>
  );
}
