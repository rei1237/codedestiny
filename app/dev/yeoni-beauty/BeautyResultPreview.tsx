import Link from 'next/link';
import styles from './preview.module.css';

type Card = {
  candidateId: string;
  title: string;
  summary: string;
  reason?: string;
  use: { limits: string[]; steps: string[] };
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

function Cards({ cards }: { cards: Card[] }) {
  return <ol>{cards.map(card => (
    <li key={card.candidateId}>
      <strong>{card.title}</strong>
      <p>{card.reason || card.summary}</p>
      {[...card.use.steps, ...card.use.limits].map(line => <p key={line}>{line}</p>)}
    </li>
  ))}</ol>;
}

export default function BeautyResultPreview({ result }: { result: BeautyPreviewResult }) {
  if (result.version === 1) return <p>{result.summary}</p>;
  return (
    <article className={styles.reading} aria-labelledby="beauty-generated-heading">
      <h2 id="beauty-generated-heading">가상 개인화 결과</h2>
      <p className={styles.lead}>{result.summary}</p>
      <h3>오행 테마</h3>
      {result.theme.motifs.map(({ element, traditional, design }) => <p key={element}>{traditional} · {design}</p>)}
      <p>{result.theme.explanation}</p>
      <h3>관리 우선순위</h3>
      <ol>{result.priorities.map(card => <li key={card.candidateId}><strong>{card.title}</strong><p>{card.reason}</p></li>)}</ol>
      <h3>아침 루틴</h3>
      <Cards cards={result.routine.morning} />
      <h3>저녁 루틴</h3>
      <Cards cards={result.routine.evening} />
      <h3>화장품을 고를 때</h3>
      <Cards cards={result.selectionCriteria} />
      {result.finishedProducts.length > 0 && <><h3>공식 표시가 확인된 완제품 예시</h3><Cards cards={result.finishedProducts} /></>}
      <h3>홈케어와 대안</h3>
      {!result.homeCare.recommendation && <p>확인된 공용 팩 후보가 없어 기본 홈케어를 안내해요.</p>}
      <Cards cards={[...(result.homeCare.recommendation ? [result.homeCare.recommendation] : []), result.homeCare.alternative]} />
      <h3>새 제품 도입 순서</h3>
      <ol>{result.introduction.use.steps.map(step => <li key={step}>{step}</li>)}</ol>
      {result.introduction.use.limits.map(line => <p key={line}>{line}</p>)}
      <h3>식사용 레시피</h3>
      <p><Link href={result.foodRecipe.path} prefetch={false}>{result.foodRecipe.title}</Link></p>
      <h3>안내의 한계와 참고 자료</h3>
      {result.limitations.map(line => <p key={line}>{line}</p>)}
      <ul>{result.references.map(ref => <li key={ref.id}><a href={ref.url}>{ref.title}</a> · {ref.checkedAt} 확인</li>)}</ul>
    </article>
  );
}
