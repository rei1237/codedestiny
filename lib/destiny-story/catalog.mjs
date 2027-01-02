// 운명 서사(가칭) 작품 목록. 정본: docs/context/destiny-story.md 10장(10.1 지킬 선, 10.2 라인업, 10.3 표지).
// 순수 데이터다. 화면·엔진·결제 코드를 불러오지 않는다. 테스트: __tests__/ui/destiny-story-catalog.test.mjs
//
// 표지 그림은 기존 그림만 쓴다(새로 그리지 않는다). 10.3 표와 다른 곳은 한 군데다:
// - 2번 네오: 10.3 의 master-webtoon/neo/key-cut.webp 는 인간형 네오다. 10.1 "네오 본명·인간형은 쓰지 않는다"에 걸려
//   사자 네오(novel/neo-lion) + 사주의 강 배경으로 바꿨다. master-profiles/neo-*-portrait 두 장도 인간형이라 쓰지 않는다.
// 투명 그림(사자 네오·영냥이)은 원본을 고치지 않고 CSS 로만 배경 위에 올린다(cover.backdrop).

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

/**
 * @typedef {object} DestinyStoryCover
 * @property {string} src 표지 그림(사이트 절대 경로, public/ 기준)
 * @property {number} width
 * @property {number} height
 * @property {"cover"|"contain"} fit cover: 그림이 칸을 채운다. contain: 투명 인물을 배경 위에 올린다.
 * @property {string} position CSS object-position
 * @property {string} [backdrop] fit 이 contain 일 때 뒤에 까는 배경 그림
 * @property {string} [backdropPosition] CSS background-position
 */

/**
 * @typedef {object} DestinyStoryWork
 * @property {string} key
 * @property {number} order 10.2 표의 번호
 * @property {number} releaseOrder 출시 순서(책장에 놓는 순서)
 * @property {string} title 가제
 * @property {string} subtitle 표지 부제 한 줄
 * @property {string} genre 표지 장르 띠
 * @property {string} setting 설정 장르
 * @property {{ id: string, name: string }} guide 안내자
 * @property {string} stage 무대
 * @property {string} synopsis 줄거리
 * @property {string} fortuneLink 운세로 이어지는 곳(화면 라벨)
 * @property {string[]} profileRefs 운명 프로필에서 읽는 항목(lib/destiny-story/profile 출력 키)
 * @property {DestinyStoryCover} cover
 * @property {"coming"} status
 */

/** @type {ReadonlyArray<DestinyStoryWork>} */
export const DESTINY_STORY_WORKS = deepFreeze([
  {
    key: "flower-love-class",
    order: 1,
    releaseOrder: 1,
    title: "꽃빛 연애 수업",
    subtitle: "멈춘 축제와 한 사람의 마음",
    genre: "연애",
    setting: "가상 연애",
    guide: { id: "yeoni", name: "연이" },
    stage: "꽃빛 상담실 → 식상의 섬(멈춘 축제)",
    synopsis: "멈춘 축제를 다시 돌리려면 한 사람의 마음을 얻어야 한다. 상대는 Love Code 14명 중 내 명식이 고른 사람이다.",
    fortuneLink: "나의 연애 성향, 표현하는 힘과 의지, 상대 유형과의 궁합",
    profileRefs: ["narrative.topic:love", "stats.expression", "stats.will", "relationship.bonds"],
    cover: { src: "/images/master-webtoon/yeoni/key-cut.webp", width: 720, height: 1080, fit: "cover", position: "center 24%" },
    status: "coming",
  },
  {
    key: "that-year-again",
    order: 2,
    releaseOrder: 2,
    title: "다시, 그해",
    subtitle: "같은 바람, 다른 선택",
    genre: "회귀",
    setting: "회귀자",
    guide: { id: "neo", name: "네오" },
    stage: "사주의 강",
    synopsis: "가장 아팠던 해로 돌아간다. 같은 바람이 부는 해에 이번에는 다르게 고른다.",
    fortuneLink: "대운마다의 기류, 내가 남긴 좋았던 해와 힘들었던 해",
    profileRefs: ["timing.eras", "timing.recalled"],
    cover: {
      src: "/images/novel/neo-lion/neutral.webp", width: 360, height: 480, fit: "contain", position: "center bottom",
      backdrop: "/images/novel/mobile/river.webp", backdropPosition: "42% 58%",
    },
    status: "coming",
  },
  {
    key: "red-thread-ledger",
    order: 3,
    releaseOrder: 4,
    title: "붉은 실 장부",
    subtitle: "끊을 실과 이을 실",
    genre: "인연",
    setting: "실제 상대와의 인연(연애·결혼·관계 정리)",
    guide: { id: "hanbi", name: "서한비" },
    stage: "현실 아파트 복도, 달밤 돌다리",
    synopsis: "옆집 이웃이 건넨 장부에 두 사람의 이름이 적혀 있다. 끊을 실과 이을 실을 가른다.",
    fortuneLink: "두 사람의 끌림·안정·소통·지속, 사람을 대하는 나의 방식",
    profileRefs: ["relationship.bonds", "narrative.topic:people"],
    cover: { src: "/images/master-webtoon/hanbi/key-cut.webp", width: 720, height: 1080, fit: "cover", position: "center 52%" },
    status: "coming",
  },
  {
    key: "letter-from-ten-years",
    order: 4,
    releaseOrder: 5,
    title: "십 년 뒤에서 온 편지",
    subtitle: "편지마다 지금 고를 일 하나",
    genre: "미래",
    setting: "미래에서 온 사람",
    guide: { id: "yun", name: "윤달" },
    stage: "달빛 서고",
    synopsis: "십 년 뒤의 내가 보낸 편지가 한 통씩 도착한다. 편지마다 지금 고를 일이 하나 있다.",
    fortuneLink: "앞으로의 대운 흐름, 올해의 기류, 나를 돕는 기운",
    profileRefs: ["timing.eras", "timing.year", "narrative.yongsin", "narrative.help"],
    cover: { src: "/images/master-webtoon/yun/key-cut.webp", width: 720, height: 1080, fit: "cover", position: "center bottom" },
    status: "coming",
  },
  {
    key: "gatekeeper-trial",
    order: 5,
    releaseOrder: 6,
    title: "문지기의 시험",
    subtitle: "세 가지 시험, 내 강점 하나씩",
    genre: "진로",
    setting: "진로",
    guide: { id: "musung", name: "무성" },
    stage: "재성의 섬(시간이 화폐), 인성의 도서관",
    synopsis: "일할 자리를 얻으려면 문지기의 세 가지 시험을 지나야 한다. 시험마다 내 강점 하나를 건다.",
    fortuneLink: "능력치 여섯 가지와 성장 여지, 일·돈·결정의 성향, 일하는 방식",
    profileRefs: ["stats", "narrative.topic:work", "narrative.topic:money", "narrative.topic:decision"],
    cover: { src: "/images/master-webtoon/musung/key-cut.webp", width: 720, height: 1080, fit: "cover", position: "center 44%" },
    status: "coming",
  },
  {
    key: "moonlit-guardian",
    order: 6,
    releaseOrder: 3,
    title: "달빛 점술방의 수호령",
    subtitle: "내 명식이 부른 수호 동물",
    genre: "수호령",
    setting: "수호령 소환",
    guide: { id: "yeongnyangi", name: "영냥이" },
    stage: "달빛 점술방, 타로의 문",
    synopsis: "점술방 주인이 내 명식에서 수호 동물을 불러낸다. 이름을 붙이고 첫 부탁을 정한다.",
    fortuneLink: "나의 수호 동물, 타고난 기질, 강점과 약점",
    profileRefs: ["personality", "narrative.strength", "narrative.weakness"],
    cover: {
      src: "/assets/yeongnyangi/original/hero-800.webp", width: 800, height: 800, fit: "contain", position: "center bottom",
      backdrop: "/assets/yeongnyangi/original/room-780.webp", backdropPosition: "62% center",
    },
    status: "coming",
  },
]);

/** 책장에 놓는 순서(출시 순서). */
export function listDestinyStoryShelf() {
  return [...DESTINY_STORY_WORKS].sort((a, b) => a.releaseOrder - b.releaseOrder);
}
