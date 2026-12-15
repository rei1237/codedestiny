// 나크샤트라 결정판 — 동서 통합 궁합 조립 (순수·WASM 비의존)
//
// 두 사람의 [달 시데리얼 황경 + 숙요 객체]를 받아
//  - 인도: 정밀 아쉬타쿠타 36점(nakshatra-ashtakuta-v2.js)
//  - 동양: 숙요 격각 궁합(buildSukuyoAiCompatibility)
//  - 통합: 크로스워크 + 수렴/발산 총평
// 을 한 객체로 조립한다. Swiss·음력 I/O는 라우트가 담당하고 여기선 순수 계산만.

import { nakshatraInfo } from "./vedic-derived-calculations.js";
import { ashtakutaFromMoon } from "./nakshatra-ashtakuta-v2.js";
import { buildSukuyoAiCompatibility } from "./sukuyo-ai-calculation.js";
import { getNakshatraAttributes } from "../../constants/nakshatra-attributes.js";
import { crosswalkFromSukuyo } from "../../constants/nakshatra-crosswalk.js";

function personSummary(moonLon, sukuyo) {
  const nak = nakshatraInfo(moonLon);
  const attrs = getNakshatraAttributes(nak.index);
  const cross = crosswalkFromSukuyo(sukuyo ? sukuyo.index : null);
  return {
    nakIndex: nak.index,
    nakshatraKo: attrs ? attrs.nameKo : null,
    nakshatraEn: attrs ? attrs.nameEn : null,
    ganaKo: attrs ? attrs.ganaKo : null,
    lord: attrs ? attrs.lord : null,
    sukuyoIndex: sukuyo ? sukuyo.index : null,
    sukuyoKo: sukuyo ? sukuyo.nameKo : null,
    sukuyoHan: sukuyo ? sukuyo.nameHan : null,
    expectedNakshatraKo: !sukuyo?.calculationBasis && cross ? cross.nakshatraKo : null,
    japaneseLunar: sukuyo?.lunar || null, sukuyoMethod: sukuyo?.calculationBasis || "legacy",
    siderealMoonLongitude: moonLon, ayanamsa: "Lahiri",
  };
}

// 숙요 격각 자리마다 그 사람이 이 관계에서 하는 일 — 판정(roleActionGuide)은 공유 코어가, 말은 여기서 낸다.
const ROLE_READING = Object.freeze({
  명: "명(命), 거울의 자리예요. 너무 닮아서 묻지 않고 넘어가는 일이 생겨요. 당연해 보이는 것부터 말로 맞추면 도움이 돼요.",
  영: "영(榮), 빛을 나눠 주는 자리예요. 주는 만큼 받고 싶은 것도 같은 목소리로 말하면 도움이 돼요.",
  친: "친(親), 곁에 기대는 자리예요. 받은 마음을 그날 안에 한마디로 돌려주면 도움이 돼요.",
  우: "우(友), 먼저 걸어가는 자리예요. 손 내미는 쪽이 늘 당신이 되니, 혼자 쉬는 저녁을 하루 정해 두면 도움이 돼요.",
  쇠: "쇠(衰), 다가온 마음을 받는 자리예요. 답장을 한 박자 빨리 보내면 도움이 돼요.",
  안: "안(安), 집이 되어 주는 자리예요. 버티다 말없이 꺼지기 쉬워요. 힘든 날에 힘들다고 먼저 말하면 도움이 돼요.",
  괴: "괴(壞), 바람을 들이는 자리예요. 고여 있던 것을 흔들어요. 큰 변화를 꺼내기 하루 전에 미리 알리면 도움이 돼요.",
  성: "성(成), 등을 밀어 주는 자리예요. 미는 힘이 세요. 얼마나 빨리 가고 싶은지 먼저 물으면 도움이 돼요.",
  위: "위(危), 불꽃을 일으키는 자리예요. 떨리는 긴장이 일을 움직여요. 지금 할 몫과 미룰 몫을 나눠 적으면 도움이 돼요.",
  업: "업(業), 오래된 이야기를 깨우는 자리예요. 같은 장면이 되풀이될 때 늘 하던 대답 하나를 바꾸면 도움이 돼요.",
  태: "태(胎), 새 마음이 자라는 자리예요. 끌려가는 속도를 늦추고 이어 갈 마음 하나만 고르면 도움이 돼요.",
});
const RELATION_READING = Object.freeze({
  명: ["같은 별 아래 태어난 두 사람", "한밤의 호수에 얼굴을 비춘 듯 닮았어요. 말하지 않아도 알아듣는 일이 많고, 놓치는 것도 똑같이 놓쳐요."],
  영친: ["한 사람이 꽃을 피우고 한 사람이 그 곁에 앉는 사이", "스물일곱 별자리 가운데 가장 따뜻한 거리에 놓였어요. 만나고 돌아오는 길에 기운이 차올라요."],
  우쇠: ["한 사람이 걸어오고 한 사람이 문을 여는 사이", "벗으로 시작해 오래가는 거리예요. 크게 타오르기보다 은근히 데워져요."],
  안괴: ["한 사람이 지키고 한 사람이 바람을 들이는 사이", "강하게 끌리고 크게 달라지는 거리예요. 이 관계를 지나면 두 사람 다 예전 모습으로 돌아가지 않아요."],
  성위: ["한 사람이 밀고 한 사람이 불꽃을 일으키는 사이", "함께 일을 벌일 때 별이 켜지는 거리예요. 같은 목표가 있으면 발이 맞아요."],
  업태: ["오래전 이야기가 다시 이어지는 사이", "처음 만난 날부터 낯설지 않은 거리예요. 끝내지 못한 이야기가 두 사람을 다시 불러 앉혀요."],
});
const KOOTA_TALK = Object.freeze({
  varna: "누가 무엇을 맡을지", vashya: "먼저 다가가는 날", tara: "힘이 빠질 때 기댈 곳", yoni: "좋아하는 손길과 거리",
  grahaMaitri: "그렇게 생각하는 이유", gana: "다툰 뒤에 다시 앉는 법", bhakoot: "함께 쓰는 돈과 각자 쓰는 돈", nadi: "쉬는 날을 나누는 법",
});

// 두 체계를 구분해 읽고, 점수의 평균은 만들지 않는다.
function buildUnifiedVerdict(ashtakuta, sukuyoCompat) {
  const level = (item) => (item.scoreRange[0] + item.scoreRange[1]) / 2 / item.max;
  const items = ashtakuta?.items || [];
  const strong = items.filter((item) => level(item) >= .75).sort((x, y) => y.max - x.max);
  const weak = items.filter((item) => level(item) < .5).sort((x, y) => y.max - x.max);
  const name = (item) => item.label.split(" · ")[1];
  const [verdict, opening] = RELATION_READING[sukuyoCompat?.relationType] || ["두 달이 만난 하늘", "두 사람의 달을 한 하늘에 올려 겹쳐 봤어요."];
  return { verdict,
    convergence: opening + (strong.length ? " 인도의 하늘에서는 " + strong.slice(0, 3).map(name).join(", ") + "에서 두 달이 환하게 겹쳐요." : " 인도의 하늘에서는 두 달이 서로 다른 빛을 내요."),
    divergence: weak.length ? "달빛이 닿지 않는 곳은 " + weak.slice(0, 3).map(name).join(", ") + "이에요. 아래에서 그 자리를 하나씩 비춰 드릴게요. 오늘은 맨 앞의 하나만 꺼내 이야기하면 도움이 돼요." : "두 달이 등을 돌린 곳은 없어요. 잘 맞는 만큼 말을 아끼게 되니, 고마운 일은 그날 소리 내어 말해 주세요.",
    discussion: (weak.length ? weak : strong).slice(0, 3).map((item) => KOOTA_TALK[item.key]),
  };
}

function roleReadings(guide) {
  const read = (text) => ROLE_READING[String(text || "").slice(0, 1)] || String(text || "");
  const meAction = read(guide?.meAction);
  const otherAction = read(guide?.otherAction);
  return { ...guide, meAction, otherAction: otherAction === meAction ? "상대도 같은 자리에 서 있어요. 두 거울이 마주 보는 셈이에요." : otherAction };
}

/**
 * 동서 통합 궁합 조립.
 * @param {{moonLon, sukuyo, gender?}} a
 * @param {{moonLon, sukuyo, gender?}} b
 */
export function assembleNakshatraCompat(a, b) {
  const nakA = nakshatraInfo(a.moonLon);
  const nakB = nakshatraInfo(b.moonLon);

  const ashtakuta = ashtakutaFromMoon({
    nakIndexA: nakA.index, moonLonA: a.moonLon, genderA: a.gender,
    nakIndexB: nakB.index, moonLonB: b.moonLon, genderB: b.gender,
  });

  const sukuyoCompat = (a.sukuyo && b.sukuyo)
    ? buildSukuyoAiCompatibility(a.sukuyo, b.sukuyo)
    : null;

  const unified = buildUnifiedVerdict(ashtakuta, sukuyoCompat);
  const forwardDistance = sukuyoCompat ? ((b.sukuyo.index - a.sukuyo.index) % 27 + 27) % 27 : null;
  const shortestDistance = Math.min(forwardDistance, 27 - forwardDistance);
  // Japanese relation wheel: 栄親 short distances 1/8/10, 友衰 2/7/11,
  // 安壊 3/6/12, 危成 4/5/13. 命 and 業胎 have no distance tier.
  const distanceLabel = shortestDistance === 0 ? '동숙' : shortestDistance === 9 ? '특수관계'
    : shortestDistance <= 4 ? '근거리' : shortestDistance <= 8 ? '중거리' : '원거리';

  return {
    calculationVersion: 'nakshatra-compat-v2',
    uncertainty: [a.uncertainty, b.uncertainty].filter(Boolean),
    personA: personSummary(a.moonLon, a.sukuyo),
    personB: personSummary(b.moonLon, b.sukuyo),
    india: ashtakuta, // { total, max:36, pct, verdict, items[8], doshas[] }
    dongyang: sukuyoCompat
      ? {
          relationType: sukuyoCompat.relationType,
          relationTypeHan: sukuyoCompat.relationTypeHan,
          distanceLabel, forwardDistance, reverseDistance: (27 - forwardDistance) % 27,
          method: "jp-sanku-v1", source: "https://yakumoin.net/about/aisyou",
          chemistryScore: sukuyoCompat.chemistryScore,
          stabilityScore: sukuyoCompat.stabilityScore,
          conflictScore: sukuyoCompat.conflictScore,
          roleActionGuide: roleReadings(sukuyoCompat.roleActionGuide),
        }
      : null,
    unified,
  };
}
