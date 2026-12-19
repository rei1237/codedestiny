import type { PrivateRecord } from './private-store';

export const WISHES = {
  wealth: {
    label: '재물운', guide: '모으고 싶은 돈으로 무엇을 하고 싶나요?',
    prayer: '한 달에 한 번은 작은 돈이라도 모아, 하고 싶은 일에 기꺼이 쓸 여유가 생기기를.',
    blessing: '한 푼 두 푼 모은 마음이\n꿈꾸던 하루를 선물하길', color: '#93531d',
  },
  love: {
    label: '연애운', guide: '어떤 순간을 함께하고 싶나요?',
    prayer: '별일 없는 하루에도 서로의 이야기가 궁금한 사람을 만나기를.',
    blessing: '좋아하는 마음을\n편하게 꺼낼 수 있기를', color: '#ac3561',
  },
  reunion: {
    label: '재회운', guide: '다시 마주 앉으면 어떤 말을 건네고 싶나요?',
    prayer: '우리 둘 다 대화할 준비가 된다면, 그때는 서로의 말을 끝까지 들어 주기를.',
    blessing: '그리운 마음이 조급해질 때\n잠시 쉬어 갈 여유가 있기를', color: '#7a498e',
  },
  newYear: {
    label: '신년운', guide: '새해에 처음 해 보고 싶은 일은 무엇인가요?',
    prayer: '새해에는 미뤄 둔 배움을 시작하고, 서툰 날도 즐겁게 보내기를.',
    blessing: '새해 첫걸음에\n반가운 소식이 함께하길', color: '#ac4435',
  },
  job: {
    label: '취업운', guide: '어떤 곳에서 내 실력을 펼치고 싶나요?',
    prayer: '면접에서 떨리더라도, 내가 해낸 일 하나만큼은 내 목소리로 또렷이 전하기를.',
    blessing: '공들여 준비한 이야기가\n꼭 맞는 자리에 가닿기를', color: '#405f8a',
  },
  business: {
    label: '사업운', guide: '어떤 손님을 다시 만나고 싶나요?',
    prayer: '처음 찾아온 분의 말을 귀담아듣고, 다시 찾고 싶은 가게를 만들어 가기를.',
    blessing: '오늘 처음 맺은 인연이\n오래 찾는 단골이 되기를', color: '#406b59',
  },
  exam: {
    label: '합격운', guide: '시험을 앞둔 나에게 어떤 응원이 필요한가요?',
    prayer: '모르는 문제 앞에서도 서두르지 않고, 마지막까지 배운 것을 차근차근 떠올리기를.',
    blessing: '묵묵히 쌓은 시간만큼\n실력을 다 펼치고 오기를', color: '#665598',
  },
  health: {
    label: '건강운', guide: '오늘 몸과 마음에 어떤 쉼을 주고 싶나요?',
    prayer: '피곤한 날에는 애써 버티지 않고, 따뜻한 밥 한 끼와 깊은 잠으로 나를 돌보기를.',
    blessing: '오늘 밤은 마음이 놓이고\n내일 아침은 몸이 가볍기를', color: '#286b66',
  },
  family: {
    label: '가족운', guide: '요즘 가장 먼저 안부를 묻고 싶은 사람은 누구인가요?',
    prayer: '오랜만에 한자리에 모여 밥을 먹고, 미뤄 둔 고맙다는 말을 건넬 수 있기를.',
    blessing: '함께 밥 먹고 웃는 저녁이\n자주 찾아오기를', color: '#934763',
  },
  personal: {
    label: '자유소원', guide: '아직 아무에게도 말하지 못한 바람이 있나요?',
    prayer: '오늘 마음에 품은 한 가지를 위해, 내일은 작은 일 하나라도 해 볼 용기가 나기를.',
    blessing: '혼자 품어 온 작은 꿈에\n다정한 응원이 닿기를', color: '#784175',
  },
} as const;
export type WishTopic = keyof typeof WISHES;
export const TOPICS = Object.keys(WISHES) as WishTopic[];

export function topicOf(row: PrivateRecord): WishTopic {
  return row.topic && TOPICS.includes(row.topic) ? row.topic : 'personal';
}
export function recordName(row: PrivateRecord) {
  if (row.kind === 'bow') return '온라인 ' + row.completed + '배';
  if (row.kind === 'affirmation') return '긍정 확언';
  if (row.topic) return WISHES[topicOf(row)].label;
  return row.id.includes('|prayer|ritual-') ? '소원 연등' : '나의 기도';
}
export function filterRecords(rows: PrivateRecord[], day: string, topic: string) {
  return rows.filter(row => (!day || row.day === day) &&
    (!topic || (row.kind === 'prayer' && (topic === 'allPrayers' || topicOf(row) === topic))));
}
export const WISH_LINK = 'https://code-destiny.com/moonlit-lotus/';
export const CARD_GREETING = '오늘은 당신의 행운도 함께 빌었어요.';
