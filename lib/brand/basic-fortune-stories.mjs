import { readingComics } from './reading-comics.mjs';

function basicStory(id, guide, cta) {
  const comic = readingComics['basic-' + id];
  return { comic, guide, cta, chapters: comic.panels.map(panel => panel.topic) };
}

export const basicFortuneStories = {
  saju: basicStory('saju', '연이', '내 사주 보기'),
  tarot: basicStory('tarot', '연이', '내 질문으로 타로 보기'),
  ziwei: basicStory('ziwei', '무성', '내 자미두수 명반 보기'),
  sukuyo: basicStory('sukuyo', '서한비', '내 숙요점 보기'),
  vedic: basicStory('vedic', '윤달', '내 베다점 보기'),
  astrology: basicStory('astrology', '윤달', '내 출생 차트 보기'),
};
