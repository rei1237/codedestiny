// 질문형 상담 그림의 원본 한 벌. 상품 첫 화면과 진열대가 같은 파일을 읽는다.
// 파일은 scripts/images/build-question-posters.mjs 가 만들고 출처는 docs/design/question-shelf-art.json 에 있다.
// 대체 텍스트는 여기 두지 않는다 — i18n 키 concept.<상품>.posterAlt 가 원문이다.

const POSTER_WIDTHS = [360, 720, 1024];
const THUMB_WIDTHS = [360, 720];
/** 포스터의 높이/너비. 원본 비율 그대로라 결혼 비책만 3:4 이고 나머지는 4:5 다. */
const POSTER_RATIO = Object.freeze({
  "money-bowl": 5 / 4,
  "nine-charm": 5 / 4,
  "reunion-reading": 5 / 4,
  "marriage-secret": 4 / 3,
});

const srcSet = (name, widths, ext) => widths.map((width) => `/images/posters/${name}-${width}.${ext} ${width}w`).join(", ");
const picture = (name, widths, ratio) => ({
  src: `/images/posters/${name}-720.webp`,
  width: 720,
  height: Math.round(720 * ratio),
  avif: srcSet(name, widths, "avif"),
  webp: srcSet(name, widths, "webp"),
});

/** 세로 포스터. 그림이 없는 상품은 null 이고, 화면은 글자 머리말을 쓴다. */
export function questionPoster(id) {
  return POSTER_RATIO[id] ? picture(id, POSTER_WIDTHS, POSTER_RATIO[id]) : null;
}

/** 3:2 썸네일. 연관 상품·목록에 쓴다. */
export function questionThumb(id) {
  return POSTER_RATIO[id] ? picture(`${id}-wide`, THUMB_WIDTHS, 2 / 3) : null;
}
