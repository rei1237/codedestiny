/**
 * 별자리 운세(일·주·월)의 한국어 본문을 **그날 실제 해·달 위치**로 고른다.
 *
 * 왜 필요한가 (2026-12-19, 3-2b2):
 *   `scripts/gen-daily.mjs` 의 별자리 총평·하늘 메시지는 날짜 순번(dayRotationPick)으로 공용 문장을
 *   골랐다. "행성의 각이 좁아지는 구간", "역행 구간의 잔향" 같은 문장은 계산 없이 나갔고,
 *   관계 판정(`lib/fortune/day-relation.ts`)은 같은 별자리와 달만 보아 맞은편·사각에서도
 *   "외부 기운이 강하게 끌어당기지 않는 구간"이라고 썼다(2026-12-19 게자리: 달 양자리 = 사각).
 *
 * 계산: 태양 자리는 `scripts/lib/moon-sky.mjs sunSignForDate`(KST 정오 열대황도), 달 자리는
 *   같은 파일의 `moonSkyForDate` 가 일일 패키지에 넣은 값이다. 둘 다 astronomy-engine 이다.
 *   각은 **별자리 단위(whole-sign)** 로 잰다 — 두 자리 사이 칸 수 × 30°. 도수 오브는 쓰지 않는다.
 *
 * 무엇이 회전인가: 각의 종류(합·육각·사각·삼각·대립·반육각·퀸컹스)와 해·달의 자리는 계산이다.
 *   같은 각 안에서 문장 표현만 dayRotationPick 으로 돌린다 — 이웃한 두 날짜(오늘·내일)가 같은
 *   문장을 받지 않게 하려는 것이고(daily-pick.mjs 머리말), 회전 결과를 계산처럼 말하지 않는다.
 *
 * 다른 언어는 지금 글을 유지한다(타고난 성향 계획 "정한 기준": 새 고정 문구는 한국어부터).
 */
import { dayRotationPick } from "./daily-pick.mjs";

export const ZODIAC_SIGN_IDS = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
];

export const ZODIAC_SIGN_KO = {
  aries: "양자리", taurus: "황소자리", gemini: "쌍둥이자리", cancer: "게자리",
  leo: "사자자리", virgo: "처녀자리", libra: "천칭자리", scorpio: "전갈자리",
  sagittarius: "궁수자리", capricorn: "염소자리", aquarius: "물병자리", pisces: "물고기자리",
};

/** 원소 — 불·흙·공기·물이 양자리부터 차례로 돈다. */
const ELEMENT_ORDER = ["fire", "earth", "air", "water"];

/** 별자리 사이 칸 수(0~6) → 각. 7~11칸은 반대 방향으로 같은 각이다. */
const ASPECT_BY_STEP = ["conjunction", "semisextile", "sextile", "square", "trine", "quincunx", "opposition"];

export const ASPECT_KO = {
  conjunction: { name: "합", degrees: 0 },
  semisextile: { name: "반육각", degrees: 30 },
  sextile: { name: "육각", degrees: 60 },
  square: { name: "사각", degrees: 90 },
  trine: { name: "삼각", degrees: 120 },
  quincunx: { name: "퀸컹스", degrees: 150 },
  opposition: { name: "대립", degrees: 180 },
};

/** 관계 판정에 쓰는 성질. 반육각·퀸컹스는 약한 각이라 판정을 움직이지 않는다. */
const ASPECT_TONE = {
  conjunction: "conj",
  sextile: "flow",
  trine: "flow",
  square: "tension",
  opposition: "tension",
  semisextile: "minor",
  quincunx: "minor",
};

export function normalizeSignId(value) {
  const id = String(value || "").trim().toLowerCase();
  return ZODIAC_SIGN_IDS.includes(id) ? id : null;
}

export function elementOfSign(signId) {
  const index = ZODIAC_SIGN_IDS.indexOf(signId);
  return index < 0 ? null : ELEMENT_ORDER[index % 4];
}

/** 두 별자리 사이의 별자리 단위 각. 둘 중 하나라도 알 수 없으면 null. */
export function signAspect(fromSignId, toSignId) {
  const a = ZODIAC_SIGN_IDS.indexOf(normalizeSignId(fromSignId) || "");
  const b = ZODIAC_SIGN_IDS.indexOf(normalizeSignId(toSignId) || "");
  if (a < 0 || b < 0) return null;
  const forward = (a - b + 12) % 12;
  const step = Math.min(forward, 12 - forward);
  const key = ASPECT_BY_STEP[step];
  return { key, tone: ASPECT_TONE[key], name: ASPECT_KO[key].name, degrees: ASPECT_KO[key].degrees };
}

/** "삼각(120°)" */
export function aspectLabelKo(aspect) {
  return aspect ? `${aspect.name}(${aspect.degrees}°)` : "계산 밖";
}

/**
 * 해·달과 이 별자리의 각을 한 번에 계산한다.
 * lead 는 그날 관계를 이끄는 각이다 — 매일 움직이는 달의 큰 각(육각·사각·삼각·대립)이 먼저,
 * 없으면 태양의 큰 각, 둘 다 약한 각이면 null.
 */
export function zodiacSkyAspects(signId, sunSignId, moonSignId) {
  const sign = normalizeSignId(signId);
  const sunId = normalizeSignId(sunSignId);
  const moonId = normalizeSignId(moonSignId);
  const sun = sign && sunId ? signAspect(sunId, sign) : null;
  const moon = sign && moonId ? signAspect(moonId, sign) : null;
  const major = (aspect) => aspect && (aspect.tone === "flow" || aspect.tone === "tension");
  const lead = major(moon) ? { body: "moon", aspect: moon } : major(sun) ? { body: "sun", aspect: sun } : null;
  return { sign, sunId, moonId, sun, moon, lead };
}

// ── 관계 판정 문장 (lib/fortune/day-relation.ts) ─────────────────────────────

const MOON_RELATION_KO = {
  sextile: "달의 육각은 가볍게 열린 문이라, 먼저 움직이는 쪽에 힘이 붙습니다.",
  trine: "달의 삼각은 같은 원소끼리 잇는 각이라, 감정과 일이 같은 방향으로 흐릅니다.",
  square: "달의 사각은 직각으로 부딪는 각이라, 감정의 마찰이 커지기 쉽습니다.",
  opposition: "달의 대립은 정반대에서 마주 보는 각이라, 다른 사람의 반응이 하루를 크게 흔듭니다.",
  semisextile: "달의 반육각은 이웃 칸의 약한 각이라, 하늘이 크게 밀거나 당기지 않습니다.",
  quincunx: "달의 퀸컹스는 원소도 박자도 다른 각이라, 작은 어긋남을 맞추는 데 손이 갑니다.",
};

const SUN_RELATION_KO = {
  sextile: "태양의 육각은 이 시기 내내 기회의 문을 받쳐 줍니다.",
  trine: "태양의 삼각은 이 시기 내내 자신감을 받쳐 줍니다.",
  square: "태양의 사각은 이 시기 내내 책임의 무게를 시험합니다.",
  opposition: "태양의 대립은 이 시기 내내 관계의 저울을 움직입니다.",
  semisextile: "태양은 바로 옆 칸이라 생일 시즌 앞뒤의 정돈 흐름이 깔려 있습니다.",
  quincunx: "태양의 퀸컹스는 이 시기 내내 생활 리듬을 고쳐 맞추라고 요구합니다.",
};

/**
 * 태양이 내 자리도, 달이 내 자리도 아닌 날의 관계 해설 한 줄.
 * 앞 문장(위치·각)은 day-relation.ts 의 ko 템플릿이 쓰고, 여기서는 뜻만 잇는다.
 */
export function zodiacRelationReadingKo(aspects) {
  const moon = aspects.moon && MOON_RELATION_KO[aspects.moon.key];
  const sun = aspects.sun && SUN_RELATION_KO[aspects.sun.key];
  return [moon, sun].filter(Boolean).join(" ");
}

/**
 * 관계 배지 뒤쪽. 배지 앞쪽이 "태양 궁수자리"이므로 태양이 이끌면 각 이름만 붙인다.
 * "태양 궁수자리 · 달 사각" · "태양 궁수자리 · 육각" · "태양 궁수자리 · 큰 각 없음"
 */
export function zodiacLeadBadgeKo(aspects) {
  if (!aspects.lead) return "큰 각 없음";
  return aspects.lead.body === "moon" ? `달 ${aspects.lead.aspect.name}` : aspects.lead.aspect.name;
}

/** DayRelation.kind — 조화로운 큰 각은 trine, 긴장 각은 clash, 약한 각뿐이면 neutral. */
export function zodiacLeadKind(aspects) {
  if (!aspects.lead) return "neutral";
  return aspects.lead.aspect.tone === "flow" ? "trine" : "clash";
}

// ── 일일 패키지 본문 (scripts/gen-daily.mjs) ─────────────────────────────────
// {sign}·{moon}·{sun} 은 모두 "…자리"로 끝나므로 조사는 모음 뒤 형태(는·가·를·와)로 고정한다.

const MOON_SCENE_KO = {
  conjunction: [
    "달이 {sign}에 들어와 하늘의 거울이 당신 쪽을 비춥니다. 평소보다 감정의 결이 또렷하게 보이는 날입니다.",
    "달이 {sign} 한가운데를 지납니다. 미뤄 둔 감정이 수면 위로 떠오르고, 직감이 말보다 먼저 답을 압니다.",
    "{sign}에 달이 머물러 몸과 마음의 박자가 한쪽을 가리킵니다. 내가 원하는 것을 스스로 알아차리기 쉬운 날입니다.",
  ],
  trine: [
    "달이 {moon}에서 {sign}와 120도 삼각을 이룹니다. 같은 원소끼리 물길이 이어져, 애쓰지 않아도 일이 제자리를 찾아갑니다.",
    "{moon}의 달이 {sign}에 삼각으로 닿습니다. 오래 붙잡고 있던 일이 손에 익은 길을 따라 한결 부드럽게 풀립니다.",
    "달과 {sign}가 삼각(120°)으로 맞물리는 날입니다. {moon}에서 흘러온 기운이 당신의 원래 장점에 기름을 칩니다.",
  ],
  sextile: [
    "달이 {moon}에서 {sign}와 60도 육각을 이룹니다. 문이 반쯤 열린 배치라, 먼저 두드리는 쪽에 기회가 갑니다.",
    "{moon}의 달이 {sign}에 육각으로 손을 내밉니다. 가벼운 제안과 짧은 연락이 생각보다 멀리 갑니다.",
    "달과 {sign}가 육각(60°)으로 이어지는 날입니다. 혼자 하던 일에 한 사람만 더하면 속도가 붙습니다.",
  ],
  square: [
    "달이 {moon}에서 {sign}와 90도 사각을 이룹니다. 하고 싶은 것과 해야 할 것이 직각으로 부딪쳐 마음에 마찰이 생깁니다.",
    "{moon}의 달이 {sign}를 사각으로 누릅니다. 사소한 말 한마디에 걸려 넘어지기 쉬운 배치라, 반응보다 확인이 먼저입니다.",
    "달과 {sign}가 사각(90°)으로 엇갈리는 날입니다. 계획이 한 번 꺾이지만, 꺾인 자리에서 고칠 곳이 정확히 드러납니다.",
  ],
  opposition: [
    "달이 맞은편 {moon}에 떠서 {sign}와 180도로 마주 봅니다. 상대의 요구와 내 기준이 정면으로 비치는 거울 같은 날입니다.",
    "{moon}의 달이 {sign}의 정반대 자리에 섭니다. 혼자서는 안 보이던 내 모습이 다른 사람의 반응을 통해 드러납니다.",
    "달과 {sign}가 대립(180°)으로 마주 서는 날입니다. 줄다리기처럼 당기는 힘이 커서, 한쪽으로 몰기보다 가운데를 찾는 쪽이 이깁니다.",
  ],
  semisextile: [
    "달이 이웃한 {moon}에서 {sign}와 30도로 붙어 있습니다. 큰 파도는 없지만 결이 조금씩 달라 작은 조율이 쌓이는 날입니다.",
    "{moon}의 달이 {sign} 바로 옆 칸을 지납니다. 익숙한 방식에 한 가지만 바꿔 넣으면 흐름이 새로워집니다.",
    "달과 {sign}가 반육각(30°)으로 나란히 섭니다. 옆 사람의 방식에서 빌려 올 것이 하나 보이는 날입니다.",
  ],
  quincunx: [
    "달이 {moon}에서 {sign}와 150도 퀸컹스를 이룹니다. 원소도 박자도 달라서, 몸과 마음이 서로 다른 속도로 움직입니다.",
    "{moon}의 달이 {sign}에 비스듬히 150도로 걸립니다. 맞지 않는 신발처럼 작은 불편이 신호를 보내니, 그 신호부터 고치세요.",
    "달과 {sign}가 퀸컹스(150°)로 어긋나는 날입니다. 정답을 고르기보다 조건을 조금씩 바꿔 보는 쪽이 맞습니다.",
  ],
};

/** 원소(타고난 기질) × 달의 각 성질 → 실천 한 줄. 같은 칸 안의 두 표현은 날짜로 번갈아 쓴다. */
const ELEMENT_ACTION_KO = {
  fire: {
    conj: [
      "타고난 추진력이 그대로 표정에 드러나니, 미뤄 둔 시작 하나를 지금 여세요.",
      "불의 별자리답게 먼저 움직이는 사람이 판을 잡습니다. 망설이던 제안은 이날 꺼내세요.",
    ],
    flow: [
      "열정이 헛돌지 않고 결과로 이어지는 흐름이니, 크게 벌이기보다 하나를 끝까지 밀어붙이세요.",
      "불씨에 바람이 알맞게 불어 주는 배치입니다. 시작한 일의 다음 단계를 바로 잡으세요.",
    ],
    tension: [
      "급한 성미가 마찰을 키우기 쉬우니, 화가 오르면 한 번 자리에서 일어났다 돌아오세요.",
      "이기려는 마음이 앞서면 일이 꼬입니다. 결론은 하루 미루고 근거부터 모으세요.",
    ],
    minor: [
      "큰 승부보다 작은 조정이 맞는 때라, 속도를 한 단계 낮추면 실수가 줄어듭니다.",
      "넘치는 힘을 한곳에 쏟기보다 미뤄 둔 잔일을 정리하는 데 쓰세요.",
    ],
  },
  earth: {
    conj: [
      "손에 쥔 것을 지키는 힘이 강한 별자리라, 그 힘을 내 몸을 돌보는 데 먼저 쓰세요.",
      "차곡차곡 쌓는 기질이 빛나는 때입니다. 정리하던 목록 하나를 끝까지 마치세요.",
    ],
    flow: [
      "꾸준히 해 온 일이 눈에 보이는 성과로 바뀌기 좋은 때입니다. 숫자와 일정을 확정하세요.",
      "땅이 비를 받아들이듯 기회가 자연스럽게 들어옵니다. 들어온 제안은 조건을 적어 두고 받으세요.",
    ],
    tension: [
      "고집이 단단해지는 때라, 내 방식만 고수하면 일이 멈춥니다. 한 가지는 상대 방식대로 해 보세요.",
      "불안할수록 통제하려 드는 기질이 나옵니다. 꼭 지킬 것 하나만 남기고 나머지는 흘려보내세요.",
    ],
    minor: [
      "평소 루틴에 작은 변화를 하나 넣으면 막혀 있던 감이 돌아옵니다.",
      "계획은 그대로 두되 순서만 바꿔 보세요. 같은 일이 훨씬 가볍게 끝납니다.",
    ],
  },
  air: {
    conj: [
      "생각이 말이 되는 속도가 빨라지니, 머릿속 계획을 한 사람에게 소리 내어 설명해 보세요.",
      "공기의 별자리답게 연결이 곧 힘입니다. 오래 연락하지 못한 사람에게 먼저 안부를 건네세요.",
    ],
    flow: [
      "말과 생각이 막힘 없이 통하니, 설득이 필요한 대화를 이날로 잡으세요.",
      "아이디어가 사람을 타고 퍼지는 배치입니다. 혼자 고민하던 안을 꺼내 공유하세요.",
    ],
    tension: [
      "생각이 너무 많아져 결정을 미루기 쉽습니다. 선택지를 둘로 줄이고 해가 지기 전에 정하세요.",
      "말이 날카롭게 전달되기 쉬운 배치입니다. 중요한 메시지는 보내기 전에 한 번 더 읽으세요.",
    ],
    minor: [
      "흩어진 생각을 종이 한 장에 적어 정리하면 다음 수가 보입니다.",
      "새 정보를 더 모으기보다 이미 아는 것을 서로 잇는 데 시간을 쓰세요.",
    ],
  },
  water: {
    conj: [
      "감정의 물이 차오르는 때라 직감이 정확합니다. 마음이 꺼리는 약속은 미루고, 끌리는 쪽을 믿으세요.",
      "물의 별자리가 가진 공감력이 가장 깊어지는 때입니다. 내 마음을 먼저 돌본 뒤에 남을 살피세요.",
    ],
    flow: [
      "마음이 편안히 흐르는 때라 관계를 회복하기 좋습니다. 서운했던 사람에게 부드러운 한마디를 건네세요.",
      "감정이 잘 전달되는 배치입니다. 고마운 마음과 필요한 부탁을 함께 꺼내도 좋습니다.",
    ],
    tension: [
      "감정이 크게 출렁이니, 서운함을 바로 쏟아내기보다 글로 먼저 적어 보세요.",
      "남의 기분을 내 탓으로 끌어안기 쉬운 때입니다. 내 몫이 아닌 감정은 돌려주세요.",
    ],
    minor: [
      "몸의 신호에 귀 기울이세요. 잠과 물, 따뜻한 음식이 운을 받쳐 줍니다.",
      "마음이 이유 없이 무거우면 공간을 바꾸세요. 짧은 산책이 감정을 정돈합니다.",
    ],
  },
};

/** 태양의 각 — 태양은 한 자리에 약 30일 머물므로 "이 시기"의 배경으로 쓴다. */
const SUN_SEASON_KO = {
  conjunction: [
    "태양이 {sign}에 머무는 생일 시즌입니다. 한 해의 배터리가 새로 충전되는 때라, 올해 이루고 싶은 한 가지를 정해 두세요.",
    "{sign}에 태양이 들어 당신의 존재감이 가장 밝게 빛나는 구간입니다. 앞에 서는 역할을 피하지 마세요.",
    "태양이 {sign}를 비추는 시기입니다. 남의 기대보다 내 이름으로 시작할 일을 고르기 좋은 때입니다.",
  ],
  trine: [
    "태양이 {sun}에서 {sign}와 삼각(120°)을 이루는 시기입니다. 같은 원소의 햇빛이 받쳐 주어 자신감이 자연스럽게 차오릅니다.",
    "{sun}의 태양이 {sign}에 삼각으로 볕을 보냅니다. 잘하는 일을 드러내면 인정이 따라오는 시기입니다.",
    "태양과 {sign}가 삼각으로 이어진 구간입니다. 창작과 연애처럼 즐거움에서 시작하는 일에 운이 붙습니다.",
  ],
  sextile: [
    "태양이 {sun}에서 {sign}와 육각(60°)을 이룹니다. 배움과 모임에서 쓸모 있는 인연이 들어오는 시기입니다.",
    "{sun}의 태양이 {sign}에 육각으로 길을 터 줍니다. 작은 협업을 제안하면 생각보다 반응이 좋습니다.",
    "태양과 {sign}가 육각으로 연결된 구간입니다. 미뤄 둔 공부나 자격 준비를 시작하기에 알맞습니다.",
  ],
  square: [
    "태양이 {sun}에서 {sign}와 사각(90°)을 이루는 시기입니다. 일과 집, 책임과 바람이 부딪치니 우선순위를 다시 세우세요.",
    "{sun}의 태양이 {sign}를 사각으로 시험합니다. 압박이 크지만 이 시기에 고친 습관은 오래 갑니다.",
    "태양과 {sign}가 사각으로 맞서는 구간입니다. 무리한 약속을 줄이고 지킬 수 있는 만큼만 맡으세요.",
  ],
  opposition: [
    "태양이 맞은편 {sun}에 떠서 {sign}를 정면으로 비춥니다. 관계와 협상이 한 해 중 가장 크게 움직이는 시기입니다.",
    "{sun}의 태양이 {sign}의 반대편에 섭니다. 혼자 결정하기보다 상대와 조건을 맞추는 쪽에서 답이 나옵니다.",
    "태양과 {sign}가 대립(180°)으로 마주 선 구간입니다. 내가 준 만큼 돌아오는지 관계의 저울을 점검하세요.",
  ],
  semisextile: [
    "{sun}의 태양이 {sign} 바로 옆 칸을 지납니다. 생일 시즌과 맞닿은 시기라 몸과 살림을 다듬기 좋습니다.",
    "태양과 {sign}가 반육각(30°)으로 나란한 구간입니다. 크게 벌이기보다 가진 것을 정돈할 때 힘이 모입니다.",
    "태양이 {sun}에서 {sign}와 30도로 이웃합니다. 눈에 띄지 않는 정리와 준비가 다음 시즌의 바탕이 됩니다.",
  ],
  quincunx: [
    "태양이 {sun}에서 {sign}와 퀸컹스(150°)를 이룹니다. 몸의 리듬과 일의 방식이 맞지 않아 작은 조정이 이어지는 시기입니다.",
    "{sun}의 태양이 {sign}에 비스듬히 150도로 걸립니다. 건강 습관과 업무 방식을 고쳐 쓰기 좋은 때입니다.",
    "태양과 {sign}가 퀸컹스로 어긋난 구간입니다. 남의 속도에 끌려가지 말고 내 컨디션에 맞게 일정을 다시 짜세요.",
  ],
};

function fill(template, vars) {
  return template.replace(/\{(sign|moon|sun)\}/g, (_, name) => vars[name] || "");
}

/**
 * 한 별자리·한 날짜의 한국어 총평(overall)과 하늘 메시지(planet).
 * 해·달 자리를 모르면 null — 호출부가 기존 문장을 그대로 쓴다.
 */
export function zodiacDailyReadingKo({ dateStr, signId, sunSignId, moonSignId }) {
  const aspects = zodiacSkyAspects(signId, sunSignId, moonSignId);
  if (!aspects.sign || !aspects.sun || !aspects.moon) return null;
  const vars = {
    sign: ZODIAC_SIGN_KO[aspects.sign],
    moon: ZODIAC_SIGN_KO[aspects.moonId],
    sun: ZODIAC_SIGN_KO[aspects.sunId],
  };
  const scene = dayRotationPick(dateStr, `z:${aspects.sign}|moon:${aspects.moon.key}`, MOON_SCENE_KO[aspects.moon.key]);
  const element = elementOfSign(aspects.sign);
  const action = dayRotationPick(dateStr, `z:${aspects.sign}|act:${aspects.moon.tone}`, ELEMENT_ACTION_KO[element][aspects.moon.tone]);
  const season = dayRotationPick(dateStr, `z:${aspects.sign}|sun:${aspects.sun.key}`, SUN_SEASON_KO[aspects.sun.key]);
  return {
    overall: `${fill(scene, vars)} ${action}`,
    planet: fill(season, vars),
    aspects,
  };
}

/** 테스트·검수용 — 원고 표 전체. */
export const ZODIAC_SKY_COPY_KO = { MOON_SCENE_KO, ELEMENT_ACTION_KO, SUN_SEASON_KO, MOON_RELATION_KO, SUN_RELATION_KO };
