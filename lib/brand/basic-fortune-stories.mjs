// Art indices refer to the published consultation episodes (one-based).
import { consultationWebtoons } from './consultation-webtoons.mjs';

function scene(episode, number) {
  const cut = consultationWebtoons[episode].cuts[number - 1];
  return { src: cut.src + '-' + cut.fallback + '.webp', width: cut.w, height: cut.h, alt: cut.alt };
}
function moon(number, alt) {
  return { src: '/assets/moonlit-lotus/story-v1/cut-' + String(number).padStart(2, '0') + '-1024.webp', width: 1024, height: 512, alt };
}
function cover(id, alt) {
  return { src: '/images/service-introductions/' + id + '-640.webp', width: 640, height: 427, alt };
}
function cut(art, speaker, text) { return { ...art, speaker, text }; }

export const basicFortuneStories = {
  saju: {
    question: '지금 일이 나랑 맞는 걸까?', guide: '연이', cta: '내 사주 보기',
    chapters: ['일요일 저녁의 검색창', '네 기둥에 비친 일하는 습관', '달력에 남은 하루'],
    cuts: [
      cut(moon(2,'늦게까지 노트북 앞에 앉은 연이'), '연이', '일요일마다 채용 공고를 열어 봐요. 이번엔 꼭 옮겨야겠다 싶다가도 월요일이 오면 또 그냥 출근해요.'),
      cut(moon(3,'식은 차 옆에서 쉬는 연이'), '연이', '일이 싫은 걸까요? 이 일을 하는 방식에 지친 걸까요?'),
      cut(cover('saju','꽃돼지 연이가 사주 풀이를 펼치는 모습'), '연이', '태어난 해·달·날·시를 네 기둥에 놓아요. 그 가운데 태어난 날의 글자를 나로 삼고, 어느 계절에 어떤 기운을 만나 힘을 쓰는지 읽어요.'),
      cut(moon(11,'방석에 앉아 생각에 잠긴 꽃돼지 연이'), '연이', '새 일을 벌일 때 힘이 나는 사람도, 흩어진 일을 마무리할 때 살아나는 사람도 있어요. 내 한 주를 옆에 놓으면 이 차이가 보여요.'),
      cut(moon(13,'수첩 곁에서 조용히 눈을 감는 연이'), '연이', '지난주에 시간 가는 줄 모르고 일한 날이 딱 하루 있었는데…'),
      cut(moon(6,'휴대폰을 품에 안고 생각에 잠긴 연이'), '연이', '그날도 같은 회사, 같은 책상이었어요. 딱 하나 달랐던 건…'),
    ],
  },
  tarot: {
    question: '내가 먼저 연락해도 될까?', guide: '연이', cta: '내 질문으로 타로 보기',
    chapters: ['보내지 못한 한 줄', '카드에 건넬 질문', '마지막 한 장'],
    cuts: [
      cut(scene('tea',3),'손님','잘 들어갔어? 이 짧은 말을 어제부터 몇 번이나 썼다 지웠는지 몰라요.'),
      cut(scene('tea',4),'손님','한 번 더 보내면 부담일까요? 가만히 있으면 관심이 없다고 생각할까요?'),
      cut({src:'/images/fortune-tea-house/flower-pig-reading.webp',width:640,height:480,alt:'리딩을 준비하는 꽃돼지 연이'},'연이','먼저 질문 하나를 골라요. “저 사람은 무슨 생각일까?”를 “나는 어떤 대화를 시작하고 싶을까?”로 바꿔 보면 어때요?'),
      cut({src:'/images/fortune-tea-house/moonlight-tarot-card-back.webp',width:512,height:768,alt:'아직 뒤집지 않은 달빛 타로 카드'},'연이','세 장을 펼쳐 지금까지의 흐름, 지금 마음에 걸린 일, 다음에 해 볼 선택을 차례로 읽어요. 같은 카드도 질문에 따라 눈에 들어오는 그림이 달라요.'),
      cut(scene('tea',8),'손님','제일 듣고 싶은 대답을 적어 보라고요? 금방 쓸 줄 알았는데.'),
      cut(scene('tea',6),'손님','잠깐만요. 제가 정말 묻고 싶었던 건, 잘 들어갔느냐가 아니라…'),
    ],
  },
  ziwei: {
    question: '왜 회의만 들어가면 내 얘기를 못 할까?', guide: '무성', cta: '내 자미두수 명반 보기',
    chapters: ['회의가 끝난 뒤', '열두 칸에 담긴 역할', '둘만 있었을 때'],
    cuts: [
      cut(scene('ziwei',8),'손님','혼자 준비할 땐 무슨 말을 할지 알았어요. 그런데 회의에선 또 남이 먼저 말하더라고요.'),
      cut(scene('ziwei',3),'손님','아까 그게 제 아이디어였다고, 끝나고 나서야 말할 걸 그랬다고요.'),
      cut(scene('ziwei',1),'무성','태어난 날짜와 시간으로 명반을 펼칩니다. 열두 칸에는 나 자신, 일, 사람처럼 서로 다른 생활 영역이 담깁니다.'),
      cut(scene('ziwei',4),'무성','먼저 일을 맡았을 때 강점이 드러나는 자리를 봅시다. 그 옆에는 다른 사람과 역할을 나눌 때의 흐름도 있습니다.'),
      cut(scene('ziwei',5),'무성','같은 아이디어를 동료 한 사람에게만 설명했을 때도 말을 아꼈습니까?'),
      cut(scene('ziwei',6),'손님','아뇨. 그날은 제가 먼저 그림까지 그려 가며… 잠깐, 그러고 보니.'),
    ],
  },
  sukuyo: {
    question: '왜 늘 나만 먼저 만나자고 할까?', guide: '서한비', cta: '내 숙요점 보기',
    chapters: ['이번엔 기다려 보기로 했다', '두 사람의 달자리', '서로 다른 기다림'],
    cuts: [
      cut(scene('sukuyo-compat',2),'손님','지난 세 번 다 제가 먼저 만나자고 했어요. 이번엔 먼저 연락이 오나 기다려 봤죠.'),
      cut(scene('sukuyo-compat',3),'친구','난 네가 한가해지면 연락하겠거니 했는데?'),
      cut(scene('sukuyo-compat',1),'서한비','숙요점에서는 태어난 날 달이 머문 자리를 본명숙이라고 불러요. 각자의 숙을 찾고, 상대에게 다가가는 속도를 함께 읽어요.'),
      cut(scene('sukuyo-compat',4),'서한비','한 사람에게 반가운 안부가 다른 사람에게는 시간을 내 달라는 부탁처럼 들릴 때가 있죠. 두 숙의 거리를 보면서 실제 두 분은 어땠는지 짚어 봐요.'),
      cut(scene('sukuyo-compat',6),'친구','네가 먼저 부를 때만 간 게 아니야. 지난번엔 내가 먼저…'),
      cut(scene('sukuyo-compat',7),'서한비','잠깐, 그날 두 분이 약속이라고 생각한 말이 서로 같았을까요?'),
    ],
  },
  vedic: {
    question: '새로 배우고 싶은데, 지금 시작해도 될까?', guide: '윤달', cta: '내 베다점 보기',
    chapters: ['또 놓친 신청일', '태어난 날의 달과 시기표', '지난번엔 왜 해냈을까'],
    cuts: [
      cut(scene('vedic',3),'손님','퇴근하고 그림을 배우고 싶어요. 다음 달에 하자고 미룬 게 벌써 석 달이에요.'),
      cut(scene('vedic',1),'손님','신청 마감 날만 되면 망설여져요. 제가 원래 시작을 못 하는 사람인가요?'),
      cut(scene('vedic',2),'윤달','베다점에서는 태어날 때 달이 있던 별자리 구간을 살펴요. 이걸 나크샤트라라고 합니다.'),
      cut(scene('vedic',4),'윤달','그 자리에서 출발해 삶을 여러 시기로 나눈 표가 다샤예요. 지금 어느 시기를 지나고 있는지, 예전과 비교해 무엇에 힘을 쓸 여유가 생겼는지 함께 봐요.'),
      cut(scene('vedic',5),'윤달','전에도 퇴근 뒤에 무언가 배운 적이 있다고 했죠. 그때는 첫날 어떻게 가셨나요?'),
      cut(scene('vedic',6),'손님','맞아요. 그때도 바빴어요. 그런데 목요일 저녁만큼은…'),
    ],
  },
  astrology: {
    question: '약속을 잡은 건 난데, 왜 나가기 싫을까?', guide: '윤달', cta: '내 출생 차트 보기',
    chapters: ['내가 먼저 잡은 약속', '한 차트에 놓인 태양과 달', '한 명 더 와도 돼?'],
    cuts: [
      cut(scene('astrology',8),'손님','친구가 보고 싶어서 먼저 불렀는데, 저녁이 되니 집에서 차나 마시고 싶은 거예요.'),
      cut(scene('astrology',3),'손님','만나면 또 잘 웃거든요. 어느 쪽이 진짜 제 마음일까요?'),
      cut(scene('astrology',1),'윤달','서양 점성술의 출생 차트는 태어난 시각과 장소에서 본 하늘 지도예요. 그 안에서 태양과 달부터 찾아볼게요.'),
      cut(scene('astrology',4),'윤달','태양에서는 내가 표현하고 싶은 모습을, 달에서는 마음이 편안해지는 조건을 읽어요. 사람을 좋아하면서 조용한 자리에서 쉬고 싶은 마음도 함께 살필 수 있죠.'),
      cut(scene('astrology',7),'손님','그날도 나갈 준비는 다 했어요. 그런데 친구가 “한 명 더 와도 돼?” 하고 묻는 순간…'),
      cut(scene('astrology',6),'손님','아, 제가 망설인 건 약속 자체가 아니라…'),
    ],
  },
};
