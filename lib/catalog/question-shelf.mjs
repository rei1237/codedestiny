// 질문형 상담의 상품 상세·검색용 그림. 꽃정원 진열대는 전용 4:5 삽화를 쓴다.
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

/** 같은 이름으로 다시 그린 그림. /images/* 는 7일 캐시라 번호를 올려야 다시 온 사람에게도 새 그림이 보인다. */
const ART_REVISION = Object.freeze({ "crush-reading": 2, "saju-tier": 2, "noble-and-foe": 2 });

/** 넓은 화면 첫머리에서 보이는 세로 위치. 인물 머리가 원본 맨 위에 붙은 그림만 적는다. */
const HERO_FOCUS = Object.freeze({ "crush-reading": "0%", "noble-and-foe": "0%" });

/** 두 얼굴이 위아래로 떨어져 있어 세로 포스터를 16:9 카드로 자르면 한쪽 얼굴이 잘리는 그림. 카드에는 3:2 그림을 쓴다. */
const WIDE_CARD = new Set(["noble-and-foe"]);

/** 포스터 파일 주소. size 는 360 같은 너비나 "wide-720" 이다. */
export const posterUrl = (id, size, ext = "webp") =>
  `/images/posters/${id}-${size}.${ext}${ART_REVISION[id] ? `?v=${ART_REVISION[id]}` : ""}`;

const srcSet = (id, prefix, widths, ext) => widths.map((width) => `${posterUrl(id, prefix + width, ext)} ${width}w`).join(", ");
const picture = (id, prefix, widths, ratio) => ({
  src: posterUrl(id, `${prefix}720`),
  width: 720,
  height: Math.round(720 * ratio),
  avif: srcSet(id, prefix, widths, "avif"),
  webp: srcSet(id, prefix, widths, "webp"),
});

/** 둘러보기 카드 그림 주소. */
export const cardArtUrl = (id, width) => posterUrl(id, WIDE_CARD.has(id) ? `wide-${width}` : width);

/** 세로 포스터. 그림이 없는 상품은 null 이고, 화면은 글자 머리말을 쓴다. */
export function questionPoster(id) {
  return POSTER_RATIO[id] ? { ...picture(id, "", POSTER_WIDTHS, POSTER_RATIO[id]), focus: HERO_FOCUS[id] } : null;
}

/** 3:2 썸네일. 연관 상품·목록에 쓴다. */
export function questionThumb(id) {
  return POSTER_RATIO[id] ? picture(id, "wide-", THUMB_WIDTHS, 2 / 3) : null;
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

/** 질문형 상담 판매가 닫혀 있을 때 채우는 기존 유료 상담. 카드 그림은 같은 상품 id로 찾는다. */
export const SHELF_FALLBACK = Object.freeze([
  { id: "love-now", concern: "love", nameKey: "concept.shelf.loveNow" },
  { id: "new-year-2027", concern: "me", nameKey: "concept.shelf.newYear" },
  { id: "compatibility", concern: "marriage", nameKey: "concept.shelf.compatibility" },
  { id: "life-golden-map", concern: "me", nameKey: "concept.shelf.goldenMap" },
]);
