import MasterEpisode from '@/app/components/webtoon/MasterEpisode';
import { NEO_EDUCATION_REPORT_CHAPTERS } from '@/lib/neo-education/report.mjs';
import { AURA_CHAPTERS } from '@/lib/lifestyle/yeoni-aura-chapters.mjs';
import { directPrompts, educationNotes } from '@/lib/marketing/direct-detail.mjs';
import styles from './consultation-story.module.css';

type Props = {
  product: 'neo-education' | 'yeoni-beauty';
  price?: string;
  startHref: string;
  action?: string;
};

export default function ConsultationStory({ product, price, startHref, action }: Props) {
  const prompt = directPrompts[product];
  const chapters = product === 'yeoni-beauty' ? AURA_CHAPTERS :
    NEO_EDUCATION_REPORT_CHAPTERS.map(chapter => ({ ...chapter, note: educationNotes[chapter.id] }));
  return <>
    <link rel="stylesheet" href="/styles/service-intro-fonts.css"/>
    <MasterEpisode id={product} price={price} startHref={startHref} action={action} primary eager
      detailPrompt={[prompt.concern, prompt.reason, action ?? '상담 시작하기']}>
      <details className={styles.chapters}>
        <summary>리포트 {chapters.length}개 장 살펴보기</summary>
        <ol>{chapters.map(chapter => <li key={chapter.id}>
          <strong>{chapter.title}</strong>
          <p suppressHydrationWarning data-cd-copy={`detail.${product}.chapter.${chapter.id}.body`}>{chapter.note}</p>
        </li>)}</ol>
      </details>
    </MasterEpisode>
  </>;
}
