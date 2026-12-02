import Image from 'next/image';
import { NEO_EDUCATION_REPORT_CHAPTERS } from '@/lib/neo-education/report.mjs';
import { AURA_CHAPTERS } from '@/lib/lifestyle/yeoni-aura-chapters.mjs';
import styles from './consultation-story.module.css';

const beautyArt = [
  ['moonlit-table-v1',720,480],
  ['moonlit-beauty-yeoni-v1-720',720,480],
  ['story-3',720,720],
  ['moonlit-makeup-v1-720',720,480],
  ['story-5',720,720],
  ['story-6',720,720],
  ['story-7',720,720],
  ['story-8',720,720],
] as const;

const stories = {
  'neo-education': {
    title: '장래 희망 칸만 비어 있었다',
    cuts: [
      ['빈 종이 앞에서 굴러간 금실을 손끝으로 멈추는 네오', '“좋아하는 건 많은데, 장래 희망 칸만 일주일째 비워 뒀어요.” 엄마가 종이를 접으려 하자 네오가 돌잡이 실타래를 꺼냈다.', '그 칸은 잠깐 비워 두죠. 어머니, 아이가 뭘 집었는지 말고 손을 뻗기 직전에 뭘 봤는지 기억하세요?'],
      ['두 팔을 벌린 아이와 네오', '아이가 빈칸을 슬쩍 가리고 돌잡이 상 앞으로 달려왔다.', '엄마, 이번엔 말하지 마! 내가 먼저 골라 볼래.'],
      ['돌잡이 상 위 실타래와 붓, 마이크와 나침반', '네오는 아이가 고를 때까지 기다렸다. 무엇을 고르는지와 어떻게 고르는지는 다른 단서였다.', ''],
      ['마이크에 앞발을 대다 아이에게 들킨 영냥이', '', '영냥아. 그거 왜 내 쪽으로 밀어?'],
      ['아이 옆에서 영냥이의 앞발을 잡아 주는 네오', '', '이번엔 지켜봅시다. 먼저 살펴보고 고르는 아이인지, 손에 쥐어 보고 배우는 아이인지요.'],
      ['마이크 위를 지나가는 아이 손', '네오는 명식에서 읽은 성향 옆에 부모가 본 장면을 적었다. 둘을 나란히 보면 다음에 권해 볼 체험이 떠오른다.', ''],
      ['금빛 끈 하나를 움켜쥐는 손가락', '팽팽.', ''],
      ['금빛 끈에 매달린 물건이 상에서 들리는 순간', '실 끝에서 무언가 딸려 올라왔다. 엄마가 입을 여는 순간, 아이가 먼저 말했다.', '엄마, 난 그거 고른 적 없는데?'],
    ],
    paidPreview: '아이가 고른 건 물건이었을까요, 움직임이었을까요? 결제 후 ‘재능의 발견’에서 내 아이의 관심을 살펴보고, ‘부모라는 길잡이’에서 그 관심을 이어 갈 첫 질문을 읽을 수 있어요.',
    chapters: NEO_EDUCATION_REPORT_CHAPTERS,
    notes: ['명식의 단서를 일상에서 관찰한 모습과 함께 읽어요.', '설명을 듣고 익힐 때와 직접 해 볼 때를 비교해요.', '아이가 관심을 보인 활동에서 다음 탐색 거리를 찾아요.', '직업과 전공 후보를 작은 체험으로 연결해요.', '해마다 살펴볼 성장 주제를 정리해요.', '부모가 먼저 건넬 질문과 기다려 줄 순간을 짚어요.', '이번 주에 해 볼 일과 돌아볼 때를 정해요.', '아이와 부모에게 남길 말을 한 편의 편지로 읽어요.'],
  },
  'yeoni-beauty': {
    title: '한 장만 더 찍어 볼까요?',
    cuts: [
      ['차와 붓을 놓아둔 달빛 사진관의 탁자', '모처럼 사진을 찍기로 한 손님이 화장대 앞에서 한참을 망설였어요.', '평소 쓰던 색인데, 오늘은 왜 어색할까요?'],
      ['색조 팔레트를 든 인간형 연이', '', '같은 립인데 왜 오늘은 손이 안 갈까요? 거울 앞으로 와 봐요.'],
      ['다섯 빛깔 유리가 박힌 거울을 밀고 오는 꽃돼지 연이', '', '사주의 다섯 기운을 놓고 태어난 달의 힘을 함께 봐요. 눈에 많이 보이는 색과 곁에 두고 싶은 색을 나란히 대 볼게요.'],
      ['팔레트에서 립과 어울리는 색을 고르는 꽃돼지 연이', '연이는 팔레트를 펼쳐 입술에 쓸 색과 옷깃에 둘 색을 나란히 골랐어요.', '이 천에는 입술색 하나만 얹어 볼까요? 바르기 편한 제형으로요.'],
      ['램프 앞에서 작은 거울 조각을 기울이는 꽃돼지 연이', '', '그대로 있어 봐. 얼굴 말고, 빛이 닿는 쪽을 바꿔 볼게.'],
      ['조명을 낮추자 테두리만 반짝이는 거울', '연이는 명식에서 확인한 신살을 짚었다. 사람 앞에서 나를 드러내는 습관을 읽을 차례였다.', ''],
      ['카메라에서 나오는 사진을 받는 꽃돼지 연이', '', '나왔다. 아까 그 빈자리에……'],
      ['직접 두 손으로 사진을 들어 올린 인간형 연이, 사진 뒤로 눈이 커진다', '', '잠깐만요. 이 두 장, 같은 립을 바르고 찍은 거예요?'],
    ],
    paidPreview: '셔츠도 립도 그대로인데, 마지막 사진에서 먼저 눈에 들어온 건 무엇이었을까요? 결제 후 내 명식에서 고른 배색과 색조 화장품, 첫인사를 건네는 방법을 읽을 수 있어요.',
    chapters: AURA_CHAPTERS,
    notes: AURA_CHAPTERS.map(chapter => chapter.note),
  },
} as const;

export default function ConsultationStory({ product }: { product: keyof typeof stories }) {
  const story = stories[product];
  return <section id="story" className={styles.story} aria-labelledby="story-title">
    <h2 id="story-title">{story.title}</h2>
    <div className={styles.panels}>
      {story.cuts.map(([scene, narration, dialogue], index) => {
        const [file, width, height] = product === 'yeoni-beauty'
          ? beautyArt[index]
          : index === 0 ? ['story-thread-v1', 1024, 1024] as const : [`story-${index + 1}`, 720, 720] as const;
        return <figure key={scene}>
          <Image src={`/images/${product}/${file}.webp`} width={width} height={height}
            sizes="(max-width: 620px) 90vw, 500px" alt={`${index + 1}컷. ${scene}`} />
          {(narration || dialogue) && <figcaption>
            {narration && <p>{narration}</p>}{dialogue && <blockquote>“{dialogue}”</blockquote>}
          </figcaption>}
        </figure>;
      })}
    </div>
    <p className={styles.continuation}>{story.paidPreview}</p>
    <details><summary>리포트 {story.chapters.length}개 장 살펴보기</summary>
      <ol>{story.chapters.map((chapter: {id:string;title:string}, index:number) =>
        <li key={chapter.id}><strong>{chapter.title}</strong><p>{story.notes[index]}</p></li>)}</ol>
    </details>
  </section>;
}
