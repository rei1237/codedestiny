import { masterEpisodes } from './master-episodes.mjs';

function basicStory(id, guide, cta, chapters) {
  return { comic: masterEpisodes['basic-' + id], guide, cta, chapters };
}

export const basicFortuneStories = {
  saju: basicStory('saju', '연이', '내 사주 보기', [
    '쉽게 시작하고 멈추는 이유', '사주의 네 기둥과 계절', '목의 기운과 시작하는 힘', '한쪽에 몰린 기운과 균형',
  ]),
  tarot: basicStory('tarot', '연이', '내 질문으로 타로 보기', [
    '오랜만의 연락과 나의 질문', '첫 장에 담긴 지난 기억', '두 번째 장과 지금의 망설임', '세 번째 장과 다음 선택',
  ]),
  ziwei: basicStory('ziwei', '무성', '내 자미두수 명반 보기', [
    '열두 궁과 나의 성향', '일과 수입을 보는 자리', '일로 이어지는 인연', '나이대별 흐름',
  ]),
  sukuyo: basicStory('sukuyo', '서한비', '내 숙요점 보기', [
    '내 생일로 찾는 본명숙', '기질과 인연을 맺는 방식', '부담이 되는 돈 문제', '일과 돈을 맡는 기준',
  ]),
  vedic: basicStory('vedic', '윤달', '내 베다점 보기', [
    '태어난 시각과 라그나', '달과 마음의 습관', '다샤로 읽는 인생의 시기', '지금의 일과 관계',
  ]),
  astrology: basicStory('astrology', '윤달', '내 출생 차트 보기', [
    '첫인상과 상승궁', '태양과 내가 바라는 모습', '달과 편안할 때의 마음', '출생 차트와 열두 달의 흐름',
  ]),
};
