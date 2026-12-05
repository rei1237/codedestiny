import { readingComics } from './reading-comics.mjs';

export const basicFortuneStories = {
  saju: { comic: readingComics['basic-saju'], guide: '연이', cta: '내 사주 보기', chapters: ["사주 원국","일간과 계절","오행 분포","기질 풀이"] },
  tarot: { comic: readingComics['basic-tarot'], guide: '연이', cta: '내 질문으로 타로 보기', chapters: ["카드 세 장","지금까지의 흐름","현재의 결","다음 선택 기준"] },
  ziwei: { comic: readingComics['basic-ziwei'], guide: '무성', cta: '내 자미두수 명반 보기', chapters: ["전체 12궁과 명반","관록궁과 일","별로 읽는 강점","재백궁과 대한의 흐름"] },
  sukuyo: { comic: readingComics['basic-sukuyo'], guide: '서한비', cta: '내 숙요점 보기', chapters: ["나의 본명숙","성격과 내면","연애와 관계","일과 재물"] },
  vedic: { comic: readingComics['basic-vedic'], guide: '윤달', cta: '내 베다점 보기', chapters: ["라그나와 출생 차트","달과 나크샤트라","다샤 시기표","일과 재물·관계"] },
  astrology: { comic: readingComics['basic-astrology'], guide: '윤달', cta: '내 출생 차트 보기', chapters: ["출생 차트","태양·달·상승궁","현재의 하늘","열두 달의 흐름"] },
};
