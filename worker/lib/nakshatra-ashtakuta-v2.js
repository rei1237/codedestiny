import { YONI_ORDER, YONI_POINTS, VASHYA_ORDER, VASHYA_POINTS, GANA_ORDER, GANA_POINTS } from '../../constants/nakshatra-koota-tables.js';
// Source-versioned traditional scoring; not a prediction of relationship success.
import { getNakshatraAttributes } from "../../constants/nakshatra-attributes.js";

const SIGNS_EN = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const SIGNS_KO = ["양자리", "황소자리", "쌍둥이자리", "게자리", "사자자리", "처녀자리", "천칭자리", "전갈자리", "사수자리", "염소자리", "물병자리", "물고기자리"];
const RASHI_LORD = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];

// 라시 → 바르나 계층 랭크(높을수록 상위). 물=Brahmin4/불=Kshatriya3/흙=Vaishya2/바람=Shudra1.
const RASHI_VARNA_RANK = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4]; // Aries..Pisces
const VARNA_KO = { 4: "브라흐민(물)", 3: "크샤트리아(불)", 2: "바이샤(흙)", 1: "슈드라(바람)" };

// 라시 → 바샤 그룹.
const RASHI_VASHYA = ["Chatushpada", "Chatushpada", "Manava", "Jalachara", "Vanachara", "Manava", "Manava", "Keeta", "Manava", "Jalachara", "Manava", "Jalachara"];

// 자연 행성 우정(달 라시 지배성 간). friend/neutral/enemy.
const PLANET_FRIENDS = {
  Sun: { friend: ["Moon", "Mars", "Jupiter"], enemy: ["Venus", "Saturn"] },
  Moon: { friend: ["Sun", "Mercury"], enemy: [] },
  Mars: { friend: ["Sun", "Moon", "Jupiter"], enemy: ["Mercury"] },
  Mercury: { friend: ["Sun", "Venus"], enemy: ["Moon"] },
  Jupiter: { friend: ["Sun", "Moon", "Mars"], enemy: ["Mercury", "Venus"] },
  Venus: { friend: ["Mercury", "Saturn"], enemy: ["Sun", "Moon"] },
  Saturn: { friend: ["Mercury", "Venus"], enemy: ["Sun", "Moon", "Mars"] },
};

const PLANET_KO = { Sun: "태양", Moon: "달", Mars: "화성", Mercury: "수성", Jupiter: "목성", Venus: "금성", Saturn: "토성" };
const VASHYA_KO = { Chatushpada: "네발짐승", Manava: "사람", Jalachara: "물짐승", Vanachara: "사자", Keeta: "전갈" };
const YONI_KO = { Horse: "말", Elephant: "코끼리", Goat: "양", Serpent: "뱀", Dog: "개", Cat: "고양이", Rat: "쥐", Cow: "소", Buffalo: "물소", Tiger: "호랑이", Deer: "사슴", Monkey: "원숭이", Mongoose: "몽구스", Lion: "사자" };

// 항목마다 [잘 맞음, 중간, 어긋남] 한 줄. 점수는 계산값 그대로이고 여기서는 그 점수가 두 사람에게 무엇인지만 말한다.
const KOOTA_READING = Object.freeze({
  varna: ["이끌 때와 따를 때가 저절로 맞물려요.", "이끄는 자리가 상황마다 바뀌어요.", "서로 앞자리에 서려 해요. 집안일과 돈 관리의 담당을 정하면 도움이 돼요."],
  vashya: ["눈이 마주치면 저절로 끌려가요.", "한 사람이 먼저 끌리고 한 사람이 천천히 따라와요.", "끌리는 때가 서로 달라요. 먼저 다가갈 날을 번갈아 정하면 도움이 돼요."],
  tara: ["좋은 때가 함께 와요. 한 사람이 일어서면 다른 사람도 일어서요.", "한 사람이 오르막일 때 다른 사람은 숨을 골라요.", "힘이 빠지는 때가 겹쳐요. 각자 기댈 친구와 취미를 하나씩 두면 도움이 돼요."],
  yoni: ["말보다 몸짓이 먼저 통해요.", "다가서는 걸음이 반 박자 어긋나요. 좋아하는 거리를 말로 알려 주면 금세 맞아요.", "다가서는 방식이 정반대예요. 좋은 손길과 싫은 손길을 말로 나누면 도움이 돼요."],
  grahaMaitri: ["생각의 결이 닮아 밤새 이야기해도 할 말이 남아요.", "생각은 달라도 이유를 들으면 고개가 끄덕여져요.", "같은 일을 다르게 판단해요. 결론보다 이유를 먼저 말하면 도움이 돼요."],
  gana: ["기질의 온도가 비슷해 곁에 있으면 숨이 편해요.", "한 사람이 조금 더 뜨겁고 한 사람이 조금 더 서늘해요.", "화내는 법과 푸는 법이 달라요. 다툰 날은 한 시간 떨어져 있다가 다시 앉으면 도움이 돼요."],
  bhakoot: ["함께 살림을 꾸릴수록 곳간이 차는 별자리예요.", "살림의 손발이 절반쯤 맞아요.", "돈과 집을 보는 눈이 달라요. 함께 쓰는 돈과 각자 쓰는 돈을 나눠 두면 도움이 돼요."],
  nadi: ["서로 다른 숨결이라 한 사람의 빈 곳을 다른 사람이 채워요.", "숨결이 절반쯤 겹쳐요.", "숨결이 너무 닮아 같은 때에 함께 지쳐요. 쉬는 날을 엇갈리게 잡으면 도움이 돼요."],
});
const kootaLevel = (score, max) => (score / max >= 0.75 ? 0 : score / max >= 0.5 ? 1 : 2);
const kootaReading = (item, score) => KOOTA_READING[item.key][kootaLevel(score, item.max)];
function totalVerdict(total) {
  const ratio = total / 36;
  if (ratio >= 0.75) return "두 달이 거의 포개진 하늘이에요. 애쓰지 않아도 발걸음이 맞아요.";
  if (ratio >= 0.6) return "두 달이 나란히 걷는 하늘이에요. 닮은 곳에서 쉬고 다른 곳에서 새로워져요.";
  if (ratio >= 0.5) return "두 달이 반쯤 겹친 하늘이에요. 잘 맞는 절반에서 먼저 시간을 보내면 나머지가 따라와요.";
  return "두 달이 서로 먼 하늘에 떠 있어요. 멀어서 궁금하고, 궁금해서 자꾸 부르게 돼요.";
}

function rashiFromLongitude(siderealLon) {
  const lon = ((Number(siderealLon) % 360) + 360) % 360;
  if (!Number.isFinite(lon)) return null;
  return Math.floor(lon / 30); // 0..11
}

function planetRelation(a, b) {
  if (a === b) return "friend";
  const rel = PLANET_FRIENDS[a];
  if (!rel) return "neutral";
  if (rel.friend.includes(b)) return "friend";
  if (rel.enemy.includes(b)) return "enemy";
  return "neutral";
}

// ── 8쿠타 개별 계산 ───────────────────────────────────────────────────────────

function kutaVarna(rashiA, rashiB) {
  // 신랑(A) 바르나 >= 신부(B) 바르나면 1점(정통 방향). 성별 미지정 시 A를 신랑 기준.
  const va = RASHI_VARNA_RANK[rashiA];
  const vb = RASHI_VARNA_RANK[rashiB];
  const score = va >= vb ? 1 : 0;
  return { score, max: 1, va, vb };
}

function vashyaGroup(rashi, longitude) {
  const degree = ((longitude % 30) + 30) % 30;
  if (rashi === 8) return degree < 15 ? 'Manava' : 'Chatushpada';
  if (rashi === 9) return degree < 15 ? 'Chatushpada' : 'Jalachara';
  return RASHI_VASHYA[rashi];
}
function kutaVashya(rashiA, rashiB, moonLonA = rashiA * 30, moonLonB = rashiB * 30) {
  const ga = vashyaGroup(rashiA, moonLonA), gb = vashyaGroup(rashiB, moonLonB);
  return { score: VASHYA_POINTS[VASHYA_ORDER.indexOf(gb)][VASHYA_ORDER.indexOf(ga)], max: 2, ga, gb };
}

// 나크샤트라 count(1..27) → 타라(1..9). Saravali Dina: 3,5,7만 무점수; 잔마(1) 포함 나머지는 방향별 1.5점.
function taraOf(fromIdx, toIdx) {
  const count = ((toIdx - fromIdx + 27) % 27) + 1;
  return ((count - 1) % 9) + 1;
}
const AUSPICIOUS_TARA = new Set([1, 2, 4, 6, 8, 9]);

function kutaTara(nakA, nakB) {
  const tAB = taraOf(nakA, nakB);
  const tBA = taraOf(nakB, nakA);
  const goodAB = AUSPICIOUS_TARA.has(tAB);
  const goodBA = AUSPICIOUS_TARA.has(tBA);
  const score = (goodAB ? 1.5 : 0) + (goodBA ? 1.5 : 0);
  return { score, max: 3, tAB, tBA };
}

function kutaYoni(yoniA, yoniB) {
  const a = YONI_ORDER.indexOf(yoniA), b = YONI_ORDER.indexOf(yoniB);
  return { score: a < 0 || b < 0 ? null : YONI_POINTS[b][a], max: 4, yoniA, yoniB };
}

function kutaGrahaMaitri(rashiA, rashiB) {
  const la = RASHI_LORD[rashiA];
  const lb = RASHI_LORD[rashiB];
  const r1 = planetRelation(la, lb);
  const r2 = planetRelation(lb, la);
  const table = {
    "friend-friend": 5, "friend-neutral": 4, "neutral-friend": 4, "neutral-neutral": 3,
    "friend-enemy": 2, "enemy-friend": 2, "neutral-enemy": 1, "enemy-neutral": 1, "enemy-enemy": 0,
  };
  const score = table[`${r1}-${r2}`] ?? 3;
  return { score, max: 5, la, lb, r1, r2 };
}

function kutaGana(ganaA, ganaB) {
  return { score: GANA_POINTS[GANA_ORDER.indexOf(ganaB)][GANA_ORDER.indexOf(ganaA)], max: 6, ganaA, ganaB };
}

function kutaBhakoot(rashiA, rashiB) {
  const c1 = ((rashiB - rashiA + 12) % 12) + 1;
  const c2 = ((rashiA - rashiB + 12) % 12) + 1;
  const pair = [c1, c2].sort((x, y) => x - y).join(",");
  const dosha = pair === "2,12" || pair === "5,9" || pair === "6,8";
  return { score: dosha ? 0 : 7, max: 7, c1, c2, dosha };
}

function kutaNadi(nadiA, nadiB) {
  const dosha = nadiA === nadiB;
  return { score: dosha ? 0 : 8, max: 8, nadiA, nadiB, dosha };
}

/**
 * 정밀 아쉬타쿠타 계산.
 * @param {{nakIndex, rashiIndex, gender?}} a  A(신랑 기준)
 * @param {{nakIndex, rashiIndex, gender?}} b  B(신부 기준)
 */
export function computeAshtakuta(a, b) {
  const attrA = getNakshatraAttributes(a.nakIndex);
  const attrB = getNakshatraAttributes(b.nakIndex);
  if (!attrA || !attrB || a.rashiIndex == null || b.rashiIndex == null) return null;
  const rA = a.rashiIndex;
  const rB = b.rashiIndex;

  const varna = kutaVarna(rA, rB);
  const vashya = kutaVashya(rA, rB, a.moonLon, b.moonLon);
  const tara = kutaTara(a.nakIndex, b.nakIndex);
  const yoni = kutaYoni(attrA.yoni, attrB.yoni);
  const grahaMaitri = kutaGrahaMaitri(rA, rB);
  const gana = kutaGana(attrA.gana, attrB.gana, a.gender, b.gender);
  const bhakoot = kutaBhakoot(rA, rB);
  const nadi = kutaNadi(attrA.nadi, attrB.nadi);

  const items = [
    { key: "varna", label: "바르나 · 역할", ...varna, note: VARNA_KO[varna.va] + " ↔ " + VARNA_KO[varna.vb] },
    { key: "vashya", label: "바샤 · 끌림", ...vashya, note: VASHYA_KO[vashya.ga] + " ↔ " + VASHYA_KO[vashya.gb] },
    { key: "tara", label: "타라 · 때", ...tara, note: "서로에게 " + tara.tAB + "번째 · " + tara.tBA + "번째 별" },
    { key: "yoni", label: "요니 · 몸의 언어", ...yoni, note: YONI_KO[yoni.yoniA] + " ↔ " + YONI_KO[yoni.yoniB] },
    { key: "grahaMaitri", label: "그라하 마이트리 · 생각", ...grahaMaitri, note: PLANET_KO[grahaMaitri.la] + " ↔ " + PLANET_KO[grahaMaitri.lb] },
    { key: "gana", label: "가나 · 기질", ...gana, note: attrA.ganaKo + " ↔ " + attrB.ganaKo },
    { key: "bhakoot", label: "바쿠트 · 살림", ...bhakoot, note: "서로에게 " + bhakoot.c1 + "번째 · " + bhakoot.c2 + "번째 달 별자리" },
    { key: "nadi", label: "나디 · 숨결", ...nadi, note: attrA.nadiKo + " ↔ " + attrB.nadiKo },
  ];

  const total = items.reduce((s, it) => s + it.score, 0);
  const totalRounded = Math.round(total * 10) / 10;
  const pct = Math.round((total / 36) * 100);

  const doshas = [];
  if (bhakoot.dosha) doshas.push("바쿠트 도샤 · 살림 방식이 달라요");
  if (nadi.dosha) doshas.push("나디 도샤 · 숨결이 닮았어요");
  if (gana.score === 0) doshas.push("가나 어긋남 · 기질이 달라요");

  return { total: totalRounded, max: 36, pct, verdict: totalVerdict(total), items, doshas };
}

// 달 시데리얼 황경으로부터 rashi를 구해 계산.
export function ashtakutaFromMoon({ nakIndexA, moonLonA, genderA, nakIndexB, moonLonB, genderB }) {
  const rashiIndexA = rashiFromLongitude(moonLonA);
  const rashiIndexB = rashiFromLongitude(moonLonB);
  const a = { nakIndex: nakIndexA, rashiIndex: rashiIndexA, moonLon: moonLonA, gender: genderA };
  const b = { nakIndex: nakIndexB, rashiIndex: rashiIndexB, moonLon: moonLonB, gender: genderB };
  const directed = genderA === 'male' && genderB === 'female' || genderA === 'female' && genderB === 'male';
  const forward = computeAshtakuta(directed && genderA === 'female' ? b : a, directed && genderA === 'female' ? a : b);
  if (!forward) return null;
  const reverse = directed ? forward : computeAshtakuta(b, a);
  const totals = [forward.total, reverse.total].sort((x,y) => x-y);
  return { ...forward, totalRange: totals,
    items: forward.items.map((item,i) => {
      const scoreRange = [item.score, reverse.items[i].score].sort((x,y)=>x-y);
      return { ...item, scoreRange, note: item.note + " — " + kootaReading(item, (scoreRange[0] + scoreRange[1]) / 2) };
    }),
    method: 'ashtakuta-maitreya-tables-v2',
    orientation: directed ? '신랑 자리와 신부 자리를 나누어 셌어요.' : '두 사람을 번갈아 앞자리에 놓고 세어, 낮은 점수와 높은 점수를 함께 적었어요.',
    source: 'https://saravali.github.io/astrology/koota_yoni.html',
    verdict: totalVerdict((forward.total + reverse.total) / 2) };

}

export const __ashtakutaTestUtils = {
  rashiFromLongitude, taraOf, kutaTara, kutaBhakoot, kutaNadi, kutaGana, kutaYoni, kutaGrahaMaitri,
  SIGNS_EN, SIGNS_KO, RASHI_LORD, vashyaGroup, kutaVashya,
};
