import ReadingComic from '@/app/components/webtoon/ReadingComic';
import { readingComics } from '@/lib/brand/reading-comics.mjs';
import { NEO_EDUCATION_REPORT_CHAPTERS } from '@/lib/neo-education/report.mjs';
import { AURA_CHAPTERS } from '@/lib/lifestyle/yeoni-aura-chapters.mjs';
import styles from './consultation-story.module.css';

const educationNotes: Record<string, string> = {
  "starlight": "명식으로 타고난 성향을 읽어요.",
  "learning": "아이가 어떤 방식으로 배울 때 오래 집중하는지 살펴요.",
  "talent": "자주 손이 가는 활동에서 관심사를 찾아요.",
  "aptitude": "명궁과 관록궁 등에서 배움과 일의 방식을 읽어요.",
  "environment": "아이가 힘을 내거나 소진되는 환경을 비교해요.",
  "future": "전공·직업 후보를 체험할 방법을 찾아요.",
  "cycles": "큰 시기의 변화와 탐색할 주제를 살펴요.",
  "seasons": "해마다 눈여겨볼 성장 주제를 읽어요.",
  "parent": "부모가 먼저 건넬 질문을 준비해요.",
  "roadmap": "이번 주 해 볼 일과 돌아볼 시점을 정해요.",
  "letter": "아이와 부모에게 남기는 편지를 읽어요."
};

export default function ConsultationStory({ product }: { product: 'neo-education' | 'yeoni-beauty' }) {
  const comic = readingComics[product];
  const chapters = product === 'yeoni-beauty' ? AURA_CHAPTERS :
    NEO_EDUCATION_REPORT_CHAPTERS.map(chapter => ({ ...chapter, note: educationNotes[chapter.id] }));
  return <section id="story" className={styles.story} aria-labelledby="story-title">
    <h2 id="story-title">{comic.title}</h2><p>{comic.summary}</p>
    <ReadingComic id={product} />
    <details><summary>리포트 {chapters.length}개 장 살펴보기</summary>
      <ol>{chapters.map(chapter => <li key={chapter.id}><strong>{chapter.title}</strong><p>{chapter.note}</p></li>)}</ol>
    </details>
  </section>;
}
