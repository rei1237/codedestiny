import MasterEpisode from '@/app/components/webtoon/MasterEpisode';
import { masterEpisodes } from '@/lib/brand/master-episodes.mjs';
import ReadingComic from '@/app/components/webtoon/ReadingComic';
import { readingComics } from '@/lib/brand/reading-comics.mjs';
import { quickGuideStories, guideGroups } from '@/lib/brand/service-guide-webtoon.mjs';
import { consultationStories } from '@/lib/brand/consultation-stories.mjs';
import { RECORD_SERVICES } from '@/lib/records/service-registry';
import styles from './service-guide.module.css';
import {keepDotRuns} from '@/app/components/keep-dot-runs';

const webtoons: Record<string, {title: string; summary: string}> = { ...readingComics, ...masterEpisodes };
const stories = consultationStories as Record<string, { basis: string }>;

export default function ServiceGuide() {
  return <section id="service-guide" className={styles.guide} aria-labelledby="service-guide-title">
    <header className={styles.heading}>
      <h2 id="service-guide-title" suppressHydrationWarning data-cd-copy="webtoon.title">어떤 풀이가 궁금하세요?</h2>
      <p suppressHydrationWarning data-cd-copy="webtoon.body">마음에 걸리는 제목부터 골라 보세요. 명반·카드·상담서에서 실제로 어떤 풀이를 읽는지 미리 볼 수 있어요.</p>
      <nav className={styles.tabs} aria-label="이용 안내 웹툰 목차">
        <a href="#guide-quick" suppressHydrationWarning data-cd-copy="webtoon.quick">가볍게 시작하는 운세</a><a href="#guide-signature" suppressHydrationWarning data-cd-copy="webtoon.featured">대표 상담</a><a href="#guide-expert" suppressHydrationWarning data-cd-copy="webtoon.expert">심층 상담</a>
      </nav>
      <p className={styles.note}>서비스를 설명하는 창작 이야기예요. 등장인물의 대사는 개인 분석 결과나 실제 이용 후기가 아닙니다.</p>
    </header>
    <section id="guide-quick" className={styles.group} aria-labelledby="guide-quick-title">
      <h3 id="guide-quick-title" suppressHydrationWarning data-cd-copy="webtoon.light">가볍게 시작하는 다섯 이야기</h3>
      <p suppressHydrationWarning data-cd-copy="webtoon.lead">나의 기질, 오늘의 흐름, 마음에 걸리는 질문. 궁금한 편을 펼쳐 읽어요.</p>
      {quickGuideStories.map(story => <details key={story.id} className={styles.episode}>
        <summary><span><strong>{webtoons[story.comic].title}</strong><small>{story.name}</small></span><span className={styles.toggle} aria-hidden="true"/></summary>
        {story.comic in masterEpisodes ? <MasterEpisode id={story.comic} anchor={'guide-story-' + story.id}
          startHref={story.href} action={story.action}/> : <>
        <p className={styles.episodeLead}>{webtoons[story.comic].summary}</p>
        <ReadingComic id={story.comic as keyof typeof readingComics} />
        <a className={styles.action} href={story.href}>{story.action}<span aria-hidden="true"> →</span></a>
        </>}
      </details>)}
    </section>
    {guideGroups.map(group => <section key={group.id} id={`guide-${group.id}`} className={styles.group} aria-labelledby={`guide-${group.id}-title`}>
      <h3 id={`guide-${group.id}-title`}>{group.title}</h3><p>{keepDotRuns(group.intro)}</p>
      <ul className={styles.stories}>{group.ids.map(id => {
        const service = RECORD_SERVICES.find(item => item.id === id)!;
        return <li key={id}><a className={styles.story} href={`/consultations/${id}/`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/images/story-comics/${id}/cover-640.webp`} alt="" width={720} height={480} loading="lazy" decoding="async"/>
          <span><small>{service.name}</small><strong>{webtoons[id].title}</strong><span className={styles.basis}>{keepDotRuns(stories[id].basis)}</span><span className={styles.read}>이야기 읽기 <span aria-hidden="true">→</span></span></span>
        </a></li>;
      })}</ul>
    </section>)}
    <aside className={styles.afterword}>
      <h3 suppressHydrationWarning data-cd-copy="webtoon.next">읽고 나서, 나의 이야기로</h3>
      <p>{keepDotRuns('상담을 고른 뒤 해당 화면에서 필요한 출생 정보나 질문을 준비해요. 상담마다 쓸 수 있는 결제 방법은 그 상담 화면에서 먼저 보여드리고, 단건 결제·꿀단지 이용권·월정석의 차이는 FAQ에 정리해 두었어요.')}</p>
      <a href="/faq/">자주 묻는 질문에서 결제 방법 보기 <span aria-hidden="true">→</span></a>
      <a href="/heukwol/">흑월의 주의 시기 · 월별 흐름과 대비 <span aria-hidden="true">→</span></a>
      <a href="/ggulggul/services/?view=consult">둘러보기에서 상담 비교하기 <span aria-hidden="true">→</span></a>
      <a href="#entry-record">이 상담은 어디에서 시작됐을까요? <span aria-hidden="true">↓</span></a>
    </aside>
  </section>;
}
