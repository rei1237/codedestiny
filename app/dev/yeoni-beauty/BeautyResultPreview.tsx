import Link from 'next/link';
import styles from './preview.module.css';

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
  limitations: string[];
  references: { id: string; title: string; url: string; checkedAt: string }[];
};

export type BeautyPreviewResult = { version: 1; summary: string } | Report;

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
  return (
    <article className={styles.reading} aria-labelledby="beauty-generated-heading">
      <header>
        <p className={styles.tag}>{mock ? '모의 AI 생성 결과' : 'AI 생성 결과'}</p>
        <h3 id="beauty-generated-heading">연이가 정리한 오늘의 루틴</h3>
        <p className={styles.lead}>{result.summary}</p>
        <p>{mock ? 'AI가 안내의 이유와 순서를 구성하는 흐름을 모의 응답으로 재현한 결과예요.' : 'AI가 안내의 이유와 순서를 구성하고, 확인된 사용법과 출처는 서버가 연결했어요.'}</p>
      </header>
      {result.version === 2 && <>
        <section aria-labelledby="result-theme">
          <h3 id="result-theme">오행으로 고른 테마</h3>
          <ul className={styles.motifs}>{result.theme.motifs.map(({ element, traditional, design }) =>
            <li key={element} data-element={element}>{traditional} · {design}</li>)}</ul>
          <p>{result.theme.explanation}</p>
        </section>
        <section aria-labelledby="result-priority">
          <h3 id="result-priority">관리 정보를 고른 이유</h3>
          <Cards cards={result.priorities} mode="reason" />
        </section>
        <section aria-labelledby="result-routine">
          <h3 id="result-routine">확인된 사용법</h3>
          <div className={styles.routineGrid}>
            <div><h4>아침 루틴</h4><Cards cards={result.routine.morning} /></div>
            <div><h4>저녁 루틴</h4><Cards cards={result.routine.evening} /></div>
          </div>
        </section>
        <section aria-labelledby="result-criteria">
          <h3 id="result-criteria">화장품을 고를 때</h3>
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
          <h3 id="result-food">식사용 레시피</h3>
          <p><Link className={styles.refLink} href={result.foodRecipe.path} prefetch={false}>{result.foodRecipe.title}</Link></p>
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
