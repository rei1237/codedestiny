import Image from 'next/image';
import { NEO_EDUCATION_REPORT_CHAPTERS } from '@/lib/neo-education/report.mjs';
import { BEAUTY_CHAPTERS_V3 } from '@/worker/yeoni-beauty/letter-v3-copy';
import styles from './consultation-story.module.css';

const stories = {
  'neo-education': {
    title: '별빛 도서관에서 찾은 첫 실험',
    cuts: [
      ['영냥이가 그린 다리를 들여다보는 네오', '“다리 그리는 건 재미있는데, 여기서 뭘 더 해 보면 좋을까냥?”'],
      ['영냥이의 그림과 종이 모형을 나란히 놓은 네오', '“그릴 때와 만들 때, 어느 쪽에서 질문이 더 많이 생기는지 보자. 같은 다리라도 배우는 길은 여럿이니까.”'],
      ['종이 다리가 지우개를 받치자 웃는 영냥이와 네오', '“지우개가 안 떨어진다냥! 다음엔 접는 모양을 바꿔 볼래.”'],
    ],
    chapters: NEO_EDUCATION_REPORT_CHAPTERS,
    notes: ['명식의 단서를 일상에서 관찰한 모습과 함께 읽어요.', '설명을 듣고 익힐 때와 직접 해 볼 때를 비교해요.', '아이가 관심을 보인 활동에서 다음 탐색 거리를 찾아요.', '직업과 전공 후보를 작은 체험으로 연결해요.', '해마다 살펴볼 성장 주제를 정리해요.', '부모가 먼저 건넬 질문과 기다려 줄 순간을 짚어요.', '이번 주에 해 볼 일과 돌아볼 때를 정해요.', '아이와 부모에게 남길 말을 한 편의 편지로 읽어요.'],
  },
  'yeoni-beauty': {
    title: '거울 앞에서 완성하는 오늘의 배색',
    cuts: [
      ['꽃돼지 연이와 인간형 연이가 옷장에서 고른 크림색 재킷', '“옷장에는 비슷한 색만 있어요. 내 사주에서 새로 시도할 색을 골라 볼까요?”'],
      ['창가에서 세이지색과 코럴색 천을 비교하는 두 연이', '“오행에서 고른 두 색을 얼굴 가까이 대 보세요. 햇빛 아래서 어느 쪽이 더 마음에 드나요?”'],
      ['코럴 스카프를 맨 인간형 연이와 세이지색 천을 든 꽃돼지 연이', '“오늘은 크림색 재킷을 바탕으로 두고 스카프에만 색을 줄래요. 가진 옷으로도 해 볼 수 있겠어요.”'],
    ],
    chapters: BEAUTY_CHAPTERS_V3,
    notes: ['오늘 원하는 인상과 평소 사용하는 제품부터 돌아봐요.', '명식의 오행 후보를 대표색·보조색·바탕색으로 풀어 봐요.', '직접 느낀 당김과 번들거림을 거울 앞에서 구분해요.', '고른 사용감과 시간에 맞춰 아침·저녁 순서를 살펴요.', '립과 셔츠, 액세서리의 색을 한 가지씩 바꿔 비교해요.', '준비물과 도구, 만들기 전 확인할 점을 살펴요.', '립밤과 바디 바를 만드는 과정을 차례로 읽어요.', '마음에 든 배색과 다음에 바꿔 볼 조건을 남겨요.'],
  },
} as const;

export default function ConsultationStory({ product }: { product: keyof typeof stories }) {
  const story = stories[product];
  return <section id="story" className={styles.story} aria-labelledby="story-title">
    <h2 id="story-title">{story.title}</h2>
    <div className={styles.panels}>{story.cuts.map(([scene, dialogue], index) =>
      <figure key={scene}><Image src={`/images/${product}/story-${index + 1}.webp`} width={720} height={720} sizes="(max-width: 620px) 90vw, 300px" alt={scene}/><figcaption>{dialogue}</figcaption></figure>)}</div>
    <details><summary>리포트 {story.chapters.length}개 장 살펴보기</summary>
      <ol>{story.chapters.map((chapter: {id:string;title:string}, index:number) =>
        <li key={chapter.id}><strong>{chapter.title}</strong><p>{story.notes[index]}</p></li>)}</ol>
    </details>
  </section>;
}
