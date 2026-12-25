import { masterAvatars } from '@/components/fortune/master-profiles';
import { exploreTopics } from '@/lib/marketing/explore-topics.mjs';
import s from './MasterInputGuide.module.css';

const faces = {
  ...masterAvatars,
  flower: '/images/home/illustrated/yeoni-joy-160.webp',
  catReading: '/assets/yeongnyangi/expressions/calm.webp',
  catQuestion: '/assets/yeongnyangi/expressions/welcome.webp',
  heukwol: '/images/service-introductions/heukwol-320.webp',
};
type Face = keyof typeof faces;
// 입력 카드 머리(lead)에서만 쓰는 투명 배경 전신 그림. 연이·영냥이만 바꾸고 다른 담당은 기존 초상을 그대로 쓴다.
const leadFaces: Partial<Record<Face, string>> = {
  flower: '/images/home/illustrated/yeoni-character-320.webp',
  catReading: '/assets/yeongnyangi/original/hero-480.webp',
  catQuestion: '/assets/yeongnyangi/original/hero-480.webp',
};

// Questions describe the existing input. They do not alter the required fields.
const guides: Record<string, [string, string, ...Face[]]> = {
  'new-year-2027': ['네오', '올해 작전을 짜기 전에, 태어난 날부터 확인하자.', 'neoNewYear'],
  'saju-reading': ['영냥이', '누구의 사주를 펼쳐 볼까냥?', 'catReading'],
  'saju-question': ['영냥이', '지금 가장 궁금한 한 가지는 뭐야?', 'catQuestion'],
  'love-now': ['연이 · 서한비', '지금 마음에 둔 사람이 있나요? 내 이야기부터 들려주세요.', 'yeoniLove', 'hanbiLove'],
  'love-pattern': ['마스터', '사랑할 때 반복되는 마음을 읽어볼게요. 언제 태어났나요?', 'master'],
  'tarot-three': ['연이', '오늘은 어떤 마음으로 찻집을 찾았나요?', 'flower'],
  compatibility: ['연이', '두 사람의 생일을 한 분씩 확인해 볼게요.', 'flower'],
  'life-golden-map': ['윤달', '인생의 계절을 살펴볼게요. 태어난 날은 언제인가요?', 'yunLifeBook'],
  'year-caution': ['흑월', '열두 달의 흐름을 살피려면 태어난 시각까지 확인해 주세요.', 'heukwol'],
  'six-arts-fusion': ['다섯 마스터', '같은 날을 다섯 시선으로 읽어요. 태어난 날부터 알려주세요.', 'neo','yeoni','hanbi','yun','musung'],
  'neo-direct-strategy': ['네오', '지금 결정을 미루고 있는 일이 뭐지?', 'neo'],
  tea: ['연이', '차 한 잔 곁에 두고, 오늘 마음에 걸리는 일을 들려주세요.', 'flower'],
  'baby-naming': ['이름 풀이', '이름을 받을 분은 언제 태어났나요?'],
  astrology: ['윤달', '태어난 순간의 별자리를 그려볼게요. 시각과 장소도 살펴주세요.', 'yun'],
  vedic: ['윤달', '태어난 시각과 장소를 알려주시면 인도 점성술로 시기를 짚어볼게요.', 'yun'],
  ziwei: ['무성', '명반을 펼치기 전에 태어난 날짜와 시각을 확인해 주세요.', 'musung'],
  karma: ['네오 · 서한비', '비슷한 선택을 반복하게 되는 이유, 함께 짚어볼까요?', 'neo','hanbi'],
};

export default function MasterInputGuide({ service, image, topicId, lead }: { service: string; image?: string; topicId?: keyof typeof exploreTopics; lead?: boolean }) {
  const guide = guides[service];
  if (!guide) return null;
  const [name, question, ...ids] = guide;
  const topics = topicId ? exploreTopics[topicId] : null;
  const portrait = lead && ids.length === 1 ? leadFaces[ids[0]] : undefined;
  const photos = portrait ? [portrait] : ids.length ? ids.map(id => faces[id]) : image ? [image] : [];
  const size = portrait ? 88 : 48;
  return <div className={s.guide} data-master-guide={service} data-lead={lead ? (portrait ? 'portrait' : 'avatar') : undefined}>
    {photos.length > 0 && <span className={s.faces} data-group={photos.length > 2} aria-hidden="true">
      {photos.map(src => <img key={src} width={size} height={size} alt="" src={src} decoding="async" loading="lazy"/>)}
    </span>}
    <div><strong>{name}</strong><span>{question}</span></div>
    {topics && <div className={s.prompts}>{topics.map(text => <span key={text}>{text}</span>)}</div>}
  </div>;
}
