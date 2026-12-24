// 이집트 신탁 덱. 카드 뽑기 화면과 워커 근거 추출기가 같이 읽는 순수 데이터다.
// 정의서: docs/plans/concept-consult/03-products/egypt-oracle.md 2절. 신 이름·역할은 케메트 신탁(js/oracle-kcg.js KEMET_GODS)과 같다.
// 🔴 기울기(lean)와 생일 달 배정은 검수 전 초안이다(전해 오는 표가 아니라 이 상품이 정한 규칙). 바꾸면 EGYPT_DECK_VERSION 과 판정 규칙 VERSION 을 함께 올린다.
export const EGYPT_DECK_VERSION = 1;
export const EGYPT_DECK_SOURCE = `egypt-deck-v${EGYPT_DECK_VERSION}`;

// 카드가 선택을 미는 방향.
export const EGYPT_LEANS = Object.freeze({ forward: "나아감", stay: "머묾", back: "물러섬" });

// 뽑는 자리 셋. evidenceId 는 근거 묶음에 실리는 id 다.
export const EGYPT_POSITIONS = Object.freeze([
  Object.freeze({ id: "past", name: "지나온 무게", evidenceId: "cardPast" }),
  Object.freeze({ id: "scale", name: "지금의 저울", evidenceId: "cardPresent" }),
  Object.freeze({ id: "door", name: "앞의 문", evidenceId: "cardFuture" }),
]);

export const EGYPT_DECK = Object.freeze([
  { id: "ra", name: "라", en: "Ra", role: "태양과 창조의 신", meaning: "드러내고 시작할 때 힘이 붙는다", lean: "forward" },
  { id: "osiris", name: "오시리스", en: "Osiris", role: "부활과 재생의 신", meaning: "끝낼 것을 끝내야 다음이 열린다", lean: "back" },
  { id: "isis", name: "이시스", en: "Isis", role: "마법과 치유의 여신", meaning: "먼저 회복하고 돌볼 것이 남아 있다", lean: "stay" },
  { id: "horus", name: "호루스", en: "Horus", role: "수호와 통찰의 신", meaning: "겪은 일이 판단의 눈이 되어 준다", lean: "forward" },
  { id: "set", name: "세트", en: "Set", role: "혼돈과 변혁의 신", meaning: "판이 흔들릴 때는 한 걸음 떨어져서 본다", lean: "back" },
  { id: "thoth", name: "토트", en: "Thoth", role: "지혜와 기록의 신", meaning: "적어 보고 따져 본 뒤에 움직인다", lean: "stay" },
  { id: "anubis", name: "아누비스", en: "Anubis", role: "심판과 인도의 신", meaning: "정직하게 마무리할 일이 먼저다", lean: "back" },
  { id: "hathor", name: "하토르", en: "Hathor", role: "사랑과 풍요의 여신", meaning: "기쁨이 따르는 쪽으로 손을 내민다", lean: "forward" },
  { id: "bastet", name: "바스테트", en: "Bastet", role: "보호와 직관의 여신", meaning: "조용히 지켜보며 감을 믿는다", lean: "stay" },
  { id: "sekhmet", name: "세크메트", en: "Sekhmet", role: "불꽃과 치유의 여신", meaning: "힘을 다스리며 밀고 나간다", lean: "forward" },
  { id: "maat", name: "마아트", en: "Ma'at", role: "진실과 우주 질서의 여신", meaning: "저울이 맞을 때까지 균형을 본다", lean: "stay" },
  { id: "amun", name: "아문", en: "Amun", role: "숨겨진 자, 신들의 왕", meaning: "아직은 드러내지 않고 힘을 모은다", lean: "back" },
].map((card) => Object.freeze(card)));

// 양력 생일의 달(1~12월 순서) → 수호신 카드 id.
export const EGYPT_GUARDIAN_BY_MONTH = Object.freeze([
  "amun", "isis", "osiris", "hathor", "horus", "ra", "sekhmet", "bastet", "thoth", "maat", "anubis", "set",
]);

export const egyptCard = (id) => EGYPT_DECK.find((card) => card.id === id) || null;
export const egyptPosition = (id) => EGYPT_POSITIONS.find((position) => position.id === id) || null;
export const egyptGuardianForMonth = (month) => egyptCard(EGYPT_GUARDIAN_BY_MONTH[Number(month) - 1]);
