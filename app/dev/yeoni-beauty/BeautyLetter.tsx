'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { YEONI_BEAUTY_PRODUCT } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';
import styles from './letter.module.css';

type Section = { title: string; paragraphs: string[] };
type Chapter = { id: string; title: string; sections: Section[] };
type Recipe = {
  id: string; title: string; reason: string; ingredients: string[]; tools: string[];
  steps: { title: string; text: string; image?: string; alt?: string }[];
  limits: string[]; container: string; storage: string;
  source: { title: string; url: string }; review: string;
};
type Palette = { elementNames: string; colors: { name: string; hex: string }[] };
export type LetterResult = {
  version: 3 | 4; summary: string;
  letter: { title: string; deck: string; chapters: Chapter[]; palette: Palette; recipes: Recipe[] };
  references: { id: string; title: string; url: string }[];
};

const feelings = {
  dry: { label: '볼이 당겨요', text: '수건을 볼에 가볍게 대었다 떼고, 세안 뒤에는 평소 편안했던 보습을 이어가요.', target: 'beauty-gentle-wash', action: '볼이 당기는 날의 순서 읽기' },
  shine: { label: '이마·코가 번들거려요', text: '빛의 방향을 바꿔 봐요. 평소 쓰던 기름종이가 있다면 신경 쓰이는 부위에 가볍게 눌렀다 떼어내요.', target: 'beauty-shine-care', action: '번들거리는 날의 순서 읽기' },
  both: { label: '두 느낌이 함께 있어요', text: '볼은 평소처럼 보습하고, 오후에 손보고 싶은 이마와 코는 따로 살펴봐요. 각각 편한 사용감이 달라도 괜찮아요.', target: 'beauty-shine-care', action: '부위별로 조절하는 법 읽기' },
};

const careSteps = [
  { id: 'water', title: '미지근한 물로 적셔요', text: '깨끗한 손으로 미지근한 물을 받아 얼굴을 가볍게 적셔요.' },
  { id: 'fingertips', title: '손끝으로 씻어요', text: '익숙한 순한 세안제를 쓴다면 표시대로 사용하고, 세게 문지르지 않고 물로 헹궈요.' },
  { id: 'towel', title: '깨끗한 수건으로 눌러요', text: '문지르는 대신 수건을 가볍게 대었다 떼어 물기를 닦아요. 평소 쓰던 보습으로 마쳐요.' },
  { id: 'blot', title: '필요한 곳만 눌러요', text: '기름종이를 사용한다면 번들거림이 신경 쓰이는 부위에 잠시 대었다가 비비지 않고 떼어내요.' },
];
const chapterId = (id: string) => 'beauty-chapter-' + id;

function SkinChooser() {
  const [choice, setChoice] = useState<keyof typeof feelings | null>(null);
  const selected = choice ? feelings[choice] : null;
  return <aside className={styles.chooser} aria-label="오늘의 피부 느낌 선택">
    <div className={styles.mirrorCopy}>
      <p>세안 뒤 웃어 보거나 오후의 거울을 떠올려요. 오늘 내 느낌에 가까운 자리를 골라주세요.</p>
      <div className={styles.options} role="group" aria-label="오늘의 피부 느낌">
        {(Object.keys(feelings) as (keyof typeof feelings)[]).map(id => <button key={id} type="button"
          aria-pressed={choice === id} aria-controls="beauty-feeling-guide" onClick={() => setChoice(id)}>
          <Image src={'/images/yeoni-beauty/mirror-feeling-' + id + '-v1.webp'} alt="" width={480} height={480}
            sizes="(max-width: 650px) 25vw, 150px" loading="lazy" />
          <span>{feelings[id].label}</span>
        </button>)}
      </div>
      <div id="beauty-feeling-guide" aria-live="polite">{selected ? <><p>{selected.text}</p>
        <a href={'#' + selected.target}>{selected.action}</a></> : <p>느낌을 골라주세요.</p>}</div>
    </div>
  </aside>;
}

function ChapterIndex({ chapters, active, onNavigate }: { chapters: Chapter[]; active: string; onNavigate?: () => void }) {
  return <ol>{chapters.map((chapter, i) => <li key={chapter.id}>
    <a href={'#' + chapterId(chapter.id)} onClick={onNavigate} aria-current={active === chapter.id ? 'location' : undefined}>
      <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{chapter.title}</a>
  </li>)}</ol>;
}

function PaletteFigure({ palette }: { palette: Palette }) {
  return <figure className={styles.makeupFigure}>
    <Image src="/images/yeoni-beauty/moonlit-makeup-v1-720.webp" alt="블러셔와 브러시를 든 꽃돼지 연이" width={720} height={480}
      sizes="(max-width: 650px) 80vw, 400px" loading="lazy" />
    <figcaption><strong>{palette.elementNames}의 색 견본</strong><ul className={styles.swatches}>
      {palette.colors.map(color => <li key={color.name}><i aria-hidden="true" style={{ backgroundColor: color.hex }} />{color.name}</li>)}
    </ul></figcaption>
  </figure>;
}

function CareSteps({ full }: { full: boolean }) {
  return <div className={styles.care} id={full ? 'beauty-gentle-wash' : 'beauty-shine-care'}>
    <h4>{full ? '물과 수건으로 가볍게 세안하기' : '오후에 번들거리는 부위 돌보기'}</h4>
    <ol className={full ? styles.careSequence : styles.singleCare}>
      {(full ? careSteps.slice(0, 3) : careSteps.slice(3)).map(step => <li key={step.id}>
        <Image src={'/images/yeoni-beauty/care-' + step.id + '-v1.webp'} width={480} height={480}
          sizes="(max-width: 650px) 95px, 180px" alt="" loading="lazy" />
        <div><strong>{step.title}</strong><p>{step.text}</p></div>
      </li>)}
    </ol>
  </div>;
}

function Recipes({ recipes }: { recipes: Recipe[] }) {
  return <div className={styles.recipes}>{recipes.map(recipe => <article key={recipe.id} className={styles.recipe}>
    <h4>{recipe.title}</h4><p>{recipe.reason}</p>
    <p className={styles.reviewNote}>{recipe.review}</p>
    <details><summary>{recipe.title} 만드는 순서 보기</summary>
      <h5>한 번 만들 분량</h5><ul>{recipe.ingredients.map(item => <li key={item}>{item}</li>)}</ul>
      <h5>도구와 용기</h5><p>{recipe.tools.join(' · ')}</p><p>{recipe.container}</p>
      <h5>만드는 순서</h5><ol className={styles.process}>{recipe.steps.map(step => <li key={step.title}>
        <strong>{step.title}</strong><p>{step.text}</p>
        {step.image && <Image src={step.image} alt={step.alt ?? ''} width={600} height={600}
          sizes="(max-width: 650px) 75vw, 320px" loading="lazy" />}
      </li>)}</ol>
      <h5>사용 전 확인</h5><ul>{recipe.limits.map(line => <li key={line}>{line}</li>)}</ul>
      <h5>보관과 폐기</h5><p>{recipe.storage}</p>
      <a href={recipe.source.url}>{recipe.source.title}</a>
    </details>
  </article>)}</div>;
}

function Prose({ section }: { section: Section }) {
  return <div className={styles.prose}><h4>{section.title}</h4>
    {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>;
}

export default function BeautyLetter({ result, mock }: { result: LetterResult; mock: boolean }) {
  const { title, deck, chapters, palette, recipes } = result.letter;
  const container = useRef<HTMLElement>(null);
  const mobileIndex = useRef<HTMLDetailsElement>(null);
  const [active, setActive] = useState('letter');
  const [openChapters, setOpenChapters] = useState<string[]>([]);
  const allOpen = openChapters.length === chapters.length;
  const characters = chapters.reduce((total, chapter) => total + chapter.sections.reduce((sum, section) =>
    sum + section.paragraphs.reduce((size, paragraph) => size + paragraph.length, 0), 0), 0);
  useEffect(() => {
    if (!container.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      const entry = entries.find(item => item.isIntersecting);
      if (entry) setActive((entry.target as HTMLElement).dataset.chapter || 'letter');
    }, { rootMargin: '0px 0px -55% 0px' });
    container.current.querySelectorAll('[data-chapter]').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [chapters]);
  return <article className={styles.paper} ref={container} id="beauty-letter-top" aria-labelledby="beauty-letter-title">
    <div className={styles.mast}><span>꿀꿀 운세</span><span>{result.version === 4 ? '사주 명리 스타일 리포트' : mock ? '모의 AI 생성 결과' : 'AI 생성 결과'}</span></div>
    <header className={styles.cover}>
      <div className={styles.coverCopy}><h2 id="beauty-letter-title">{title}</h2><strong>{YEONI_BEAUTY_PRODUCT.title}</strong>
        <p>{deck}</p><a href={'#' + chapterId('letter')}>연이의 편지 읽기 <span aria-hidden="true">↓</span></a></div>
      <Image src="/images/yeoni-beauty/moonlit-beauty-yeoni-v1-720.webp" width={720} height={480}
        sizes="(max-width: 650px) 90vw, 500px" alt="달빛이 드는 화장대에서 팔레트와 브러시를 든 인간형 연이" />
    </header>
    <div className={styles.layout}>
      <nav className={styles.index} aria-label="편지 목차"><h3>편지 목차</h3><ChapterIndex chapters={chapters} active={active} /></nav>
      <div className={styles.body}>
        <div className={styles.readControls}><span>편지 본문 {characters.toLocaleString('ko-KR')}자</span>
          {chapters.some(ch => ch.sections.length > 1) && <button type="button" aria-expanded={allOpen} aria-controls={chapters.map(c => chapterId(c.id) + '-details').join(' ')}
            onClick={() => setOpenChapters(allOpen ? [] : chapters.map(c => c.id))}>{allOpen ? '전체 본문 접기' : '전체 본문 펼치기'}</button>}</div>
        <details className={styles.mobileIndex} ref={mobileIndex}><summary>편지 목차 · {chapters.length}개 챕터</summary>
          <nav aria-label="모바일 편지 목차"><ChapterIndex chapters={chapters} active={active}
            onNavigate={() => { if (mobileIndex.current) mobileIndex.current.open = false; }} /></nav>
        </details>
        {chapters.map(chapter => <div key={chapter.id}>
          <section id={chapterId(chapter.id)} data-chapter={chapter.id} tabIndex={-1} className={styles.chapter}>
            <h3>{chapter.title}</h3>
            {chapter.id === 'dry' && <SkinChooser />}
            {chapter.id === 'shine' && <><CareSteps full /><CareSteps full={false} /></>}
            <Prose section={chapter.sections[0]} />
            {chapter.id === 'theme' && <PaletteFigure palette={palette} />}
            {(chapter.id === 'choices' || chapter.id === 'handmade') && recipes.length > 0 && <Recipes recipes={recipes} />}
            {chapter.sections.length > 1 && <details className={styles.more} id={chapterId(chapter.id) + '-details'} open={openChapters.includes(chapter.id)}>
              <summary onClick={event => {
                event.preventDefault();
                setOpenChapters(ids => ids.includes(chapter.id) ? ids.filter(id => id !== chapter.id) : [...ids, chapter.id]);
              }}>{chapter.title} 자세히 읽기</summary>
              {chapter.sections.slice(1).map(section => <Prose key={section.title} section={section} />)}</details>}
          </section>
        </div>)}
        <footer className={styles.footer}><details><summary>피부 관리 참고 자료</summary>
          <ul>{result.references.map(ref => <li key={ref.id}><a href={ref.url}>{ref.title}</a></li>)}</ul>
        </details><a href="#beauty-letter-top">편지 맨 위로 돌아가기 ↑</a></footer>
      </div>
    </div>
  </article>;
}
