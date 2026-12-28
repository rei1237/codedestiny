// 질문형 상담 그림의 원본 한 벌. 상품 첫 화면과 진열대가 같은 파일을 읽는다.
// 파일은 scripts/images/build-question-posters.mjs 가 만들고 출처는 docs/design/question-shelf-art.json 에 있다.
// 대체 텍스트는 여기 두지 않는다 — i18n 키 concept.<상품>.posterAlt 가 원문이다.

const POSTER_WIDTHS = [360, 720, 1024];
const THUMB_WIDTHS = [360, 720];
/** 포스터의 높이/너비. 원본 비율 그대로라 결혼 비책만 3:4 이고 나머지는 4:5 다. */
const POSTER_RATIO = Object.freeze({
  "feng-shui": 5 / 4,
  "money-bowl": 5 / 4,
  "nine-charm": 5 / 4,
  "reunion-reading": 5 / 4,
  "marriage-secret": 4 / 3,
  "noble-and-foe": 5 / 4,
  "slump-reading": 5 / 4,
  "crush-reading": 5 / 4,
  "saju-tier": 5 / 4,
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

// ── 질문 진열대: `/` 와 `/ggulggul/` 이 함께 읽는 순서와 고민 분류 ──
// 이름·질문·가격은 여기 두지 않는다. 등록소와 i18n 이 원본이고 render-question-shelf.mjs 가 읽어 온다.

/** 고민 버튼 순서. */
export const SHELF_CONCERNS = Object.freeze(["love", "marriage", "money", "me"]);

/** 질문형 상담의 고민 분류. 적힌 순서가 `/ggulggul/` 의 진열 순서다. */
export const SHELF_CONCERN = Object.freeze({
  "feng-shui": "me",
  "money-bowl": "money",
  "nine-charm": "love",
  "reunion-reading": "love",
  "marriage-secret": "marriage",
  "crush-reading": "love",
  "saju-tier": "me",
  "noble-and-foe": "me",
  "slump-reading": "marriage",
});

/** `/` 는 앞에서부터 열린 네 장만 보인다. 사주 티어가 열리면 결혼 비책 자리에 들어온다. */
export const SHELF_HOME_ORDER = Object.freeze(["feng-shui", "money-bowl", "nine-charm", "reunion-reading", "saju-tier", "marriage-secret"]);

/** 질문형 상담 판매가 닫혀 있을 때 채우는 기존 유료 상담. 그림은 모두 3:2 라 4:5 틀에서 얼굴이 남는 자리(position)를 적는다. */
export const SHELF_FALLBACK = Object.freeze([
  { id: "love-now", concern: "love", nameKey: "concept.shelf.loveNow", src: "/images/home/explore-v2/love-pattern-640.webp", width: 640, position: "65%" },
  { id: "new-year-2027", concern: "me", nameKey: "concept.shelf.newYear", src: "/images/home/explore-v2/new-year-2027-640.webp", width: 640, position: "72%" },
  { id: "compatibility", concern: "marriage", nameKey: "concept.shelf.compatibility", src: "/images/home/explore-v2/compatibility-640.webp", width: 640, position: "62%" },
  { id: "life-golden-map", concern: "me", nameKey: "concept.shelf.goldenMap", src: "/images/home/explore-v2/life-golden-map-640.webp", width: 640, position: "78%" },
]);
