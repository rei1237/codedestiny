import ReadingComic from '@/app/components/webtoon/ReadingComic';
import { readingComics } from '@/lib/brand/reading-comics.mjs';
import { NEO_EDUCATION_REPORT_CHAPTERS } from '@/lib/neo-education/report.mjs';
import { AURA_CHAPTERS } from '@/lib/lifestyle/yeoni-aura-chapters.mjs';
import styles from './consultation-story.module.css';

// v4 chapters (2026-12-15 counsellor voice): the child's nature first. Saved v3 reports keep their own order in the result.
const educationNotes: Record<string, string> = {
  "starlight": "사주 원국과 오행으로 아이가 타고난 성향을 먼저 풀어요.",
  "aptitude": "자미두수 명궁·관록궁의 별로 기질과 배우는 방식을 읽어요.",
  "talent": "타고난 적성을 짚고 아이가 고른 관심과 이어 봐요.",
  "future": "어울리는 분야와 전공, 지금 해 볼 체험을 살펴요.",
  "learning": "아이에게 힘이 나는 공부 방식을 알려 드려요.",
  "environment": "잘 맞는 환경과 힘이 빠지는 환경을 나눠 봐요.",
  "cycles": "대운과 대한으로 큰 시기의 성장 과제를 짚어요.",
  "seasons": "해마다 달라지는 세운의 과제를 표로 정리해요.",
  "parent": "부모님이 먼저 해 주시면 좋은 일을 알려 드려요.",
  "roadmap": "보완할 점과 도움이 되는 행동을 실천표로 정리해요.",
  "letter": "네오가 부모님께 남기는 편지를 읽어요."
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
