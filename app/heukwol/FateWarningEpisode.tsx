import ReadingComic from '@/app/components/webtoon/ReadingComic';
import { readingComics } from '@/lib/brand/reading-comics.mjs';
import styles from './fate-warning.module.css';
export default function FateWarningEpisode() {
  return (
    <section id="heukwol-story" className={styles.story} aria-labelledby="heukwol-episode-title">
      <header className={styles.title}>
        <p>흑월의 경고 · 서장 · {readingComics.heukwol.panels.length}컷</p>
        <h2 id="heukwol-episode-title">{readingComics.heukwol.title}</h2>
        <p>{readingComics.heukwol.summary}</p>
      </header>

      <ReadingComic id="heukwol" eager />

      <footer className={styles.ending}>
        <p>당신의 한 해에는 언제,<br />무엇을 살펴보면 좋을까요?</p>
        <a href="#heukwol-profile">나의 주의 흐름 살펴보기 <span aria-hidden="true">→</span></a>
      </footer>
    </section>
  );
}
