import Image from 'next/image';
import { NEO_EDUCATION_REPORT_CHAPTERS } from '@/lib/neo-education/report.mjs';
import { BEAUTY_CHAPTERS_V3 } from '@/worker/yeoni-beauty/letter-v3-copy';
import styles from './consultation-story.module.css';

const stories = {
  'neo-education': {
    title: '그날 내가 뭘 잡았어?',
    cuts: [
      ['돌 사진을 들여다보는 아이와 영냥이', '', '나 이때 뭐 잡았어?'],
      ['두 팔을 벌린 아이와 네오', '', '아니다. 말하지 마! 나 지금 다시 해 볼래.'],
      ['돌잡이 상 위 실타래와 붓, 마이크와 나침반', '네오는 사진 속 네 가지를 같은 자리에 놓았다.', ''],
      ['마이크에 앞발을 대다 아이에게 들킨 영냥이', '', '영냥아. 그거 왜 내 쪽으로 밀어?'],
      ['아이 옆에서 영냥이의 앞발을 잡아 주는 네오', '', '앞발은 여기. 이번엔 우리도 눈으로만 보자.'],
      ['마이크 위를 지나가는 아이 손', '마이크에 닿을 듯하던 손이 그 옆을 스쳤다.', ''],
      ['금빛 끈 하나를 움켜쥐는 손가락', '팽팽.', ''],
      ['금빛 끈에 매달린 물건이 상에서 들리는 순간', '', ''],
    ],
    chapters: NEO_EDUCATION_REPORT_CHAPTERS,
    notes: ['명식의 단서를 일상에서 관찰한 모습과 함께 읽어요.', '설명을 듣고 익힐 때와 직접 해 볼 때를 비교해요.', '아이가 관심을 보인 활동에서 다음 탐색 거리를 찾아요.', '직업과 전공 후보를 작은 체험으로 연결해요.', '해마다 살펴볼 성장 주제를 정리해요.', '부모가 먼저 건넬 질문과 기다려 줄 순간을 짚어요.', '이번 주에 해 볼 일과 돌아볼 때를 정해요.', '아이와 부모에게 남길 말을 한 편의 편지로 읽어요.'],
  },
  'yeoni-beauty': {
    title: '한 장만 더 찍어 볼까요?',
    cuts: [
      ['사진관 벽의 초상 가운데 유독 하얗게 빛난 사진', '문을 닫으려는데, 사진 한 장만 아직 현상이 덜 된 것처럼 하얬다.', ''],
      ['꽃돼지 연이와 인간형 연이가 하얀 사진을 살펴본다', '', '잠깐. 옷 색까지 다 나왔는데, 왜 이 사람 빛만 비었지?'],
      ['다섯 빛깔 유리가 박힌 거울을 밀고 오는 꽃돼지 연이', '', '당신의 아우라는 무슨 색일까? 오늘 한 장만 더 찍어 보자.'],
      ['거울 앞에서 천의 색을 어깨에 대 보는 인간형 연이', '분홍 천을 내리자 같은 얼굴인데도 눈매가 먼저 들어왔다.', '어느 쪽에서 내가 더 빛나 보여?'],
      ['램프 앞에서 작은 거울 조각을 기울이는 꽃돼지 연이', '', '그대로 있어 봐. 얼굴 말고, 빛이 닿는 쪽을 바꿔 볼게.'],
      ['조명을 낮추자 테두리만 반짝이는 거울', '딸깍. 방이 어두워진 뒤에도 거울 한쪽은 잠깐 더 빛났다.', ''],
      ['카메라에서 나오는 사진을 받는 꽃돼지 연이', '', '나왔다. 아까 그 빈자리에……'],
      ['직접 두 손으로 사진을 들어 올린 인간형 연이, 사진 뒤로 눈이 커진다', '', ''],
    ],
    chapters: BEAUTY_CHAPTERS_V3,
    notes: ['오늘 원하는 인상과 평소 사용하는 제품부터 돌아봐요.', '명식의 오행 후보를 대표색·보조색·바탕색으로 풀어 봐요.', '직접 느낀 당김과 번들거림을 거울 앞에서 구분해요.', '고른 사용감과 시간에 맞춰 아침·저녁 순서를 살펴요.', '립과 셔츠, 액세서리의 색을 한 가지씩 바꿔 비교해요.', '준비물과 도구, 만들기 전 확인할 점을 살펴요.', '립밤과 바디 바를 만드는 과정을 차례로 읽어요.', '마음에 든 배색과 다음에 바꿔 볼 조건을 남겨요.'],
  },
} as const;

export default function ConsultationStory({ product }: { product: keyof typeof stories }) {
  const story = stories[product];
  return <section id="story" className={styles.story} aria-labelledby="story-title">
    <h2 id="story-title">{story.title}</h2>
    <div className={styles.panels}>{story.cuts.map(([scene, narration, dialogue], index) =>
      <figure key={scene}><Image src={`/images/${product}/story-${index + 1}.webp?v=3`} width={720} height={720} sizes="(max-width: 620px) 90vw, 500px" alt={`${index + 1}컷. ${scene}`}/>{(narration || dialogue) && <figcaption>{narration && <p>{narration}</p>}{dialogue && <blockquote>“{dialogue}”</blockquote>}</figcaption>}</figure>)}</div>
    <details><summary>리포트 {story.chapters.length}개 장 살펴보기</summary>
      <ol>{story.chapters.map((chapter: {id:string;title:string}, index:number) =>
        <li key={chapter.id}><strong>{chapter.title}</strong><p>{story.notes[index]}</p></li>)}</ol>
    </details>
  </section>;
}
