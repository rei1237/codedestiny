// 영냥이 시즌 1 회차 목록. 원고를 들인 뒤 공개할 회차만 배열에 추가한다.
// node scripts/import-yeoni-webtoon-episode.mjs --ep N
// 이미지와 대체 텍스트가 준비된 ready 회차는 publishAt 이후 빌드에서 공개된다.

/** @typedef {{ no: number, slug: string, title: string, status: 'ready' | 'draft', publishAt: string, logline: string, format: 'pages', w: number, h: number, pages: Array<{ n: number, alt: string }> }} SerialEpisode */

export const SEASON_ONE = {
  slug: 'season-1',
  title: '영냥이의 점술방 · 시즌 1',
  /** @type {SerialEpisode[]} */
  episodes: [],
};
