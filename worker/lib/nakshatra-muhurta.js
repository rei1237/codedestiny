// 나크샤트라 택일(무후르타) (₩5,000) — 결정론 조립 엔진.
//
// 상품의 핵심은 "인도 무후르타 × 동양 숙요 격각의 교집합"이다. 그러려면 두 축이 서로
// 독립이어야 한다 — 🔴 날짜의 나크샤트라를 그날의 숙요에서 크로스워크로 유도하면
// (nakIdx = (sukIdx+13)%27) 타라발라가 격각과 같은 값의 함수가 되어 교집합이 항상 참인
// 가짜가 된다. 그래서 호출부는 날짜마다 **실제 달의 시데리얼 황경**을 넘겨야 한다
// (worker/lib/swiss-ephemeris.js getSwissMoonLongitudes).
//
// 세 층으로 점수를 만든다:
//   1) 동양 개인축 — 본명수 대비 그날 수의 격각(judgeDayFortune, 5티어 / 22~92점)
//   2) 인도 개인축 — 본명 나크샤트라 대비 그날 나크샤트라의 타라발라(judgeTaraBala, 9구간)
//   3) 인도 보편축 — 그날 나크샤트라 자체의 무후르타 적성(아래 표, 목적별로 다름)
//   + 요일(바라) 보정
// 개인축은 같은 입력 시각의 달 황경을 공통으로 사용하되, 27숙 원점과 나크샤트라
// 판정·관계 규칙은 각각의 체계 계약을 유지한다. 두 판정의 일치 여부를 그대로 노출한다.

import { judgeDayFortune } from "./sukuyo-relation-core.js";
import { judgeTaraBala } from "./nakshatra-codex.js";
import { getSukuyoByIndex } from "./sukuyo-premium.js";
import { getNakshatraAttributes } from "../../constants/nakshatra-attributes.js";

// ── 나크샤트라 무후르타 분류 7종 (전통 정본) ────────────────────────────────
// 스티라(고정) 4 · 차라(이동) 5 · 므리두(부드러움) 4 · 크시프라(빠름) 3 ·
// 우그라(맹렬) 5 · 티크슈나(예리) 4 · 미슈라(혼합) 2 = 27
const ACTIVITY_CLASS = Object.freeze({
  dhruva: {
    ko: "스티라(고정)",
    gist: "뿌리내리고 오래 머무는 하늘",
    detail: "한번 놓은 것이 그 자리에서 자라요. 혼례, 집을 사는 일, 나무 심기, 오래 갈 계약이 여기서 힘을 받아요. 곧 바꿀 일을 이날 시작하면 놓기가 어려워져요.",
    indices: [3, 11, 20, 25],
  },
  chara: {
    ko: "차라(이동)",
    gist: "바람이 등을 미는 하늘",
    detail: "머물던 것이 움직여요. 이사, 여행, 자리 옮기기가 가볍게 풀려요. 오래 붙들 약속은 이날 맺으면 조건이 자꾸 바뀌어요.",
    indices: [6, 14, 21, 22, 23],
  },
  mridu: {
    ko: "므리두(부드러움)",
    gist: "굳은 마음이 풀리는 하늘",
    detail: "손끝이 고와지고 말씨가 순해져요. 창작, 화해, 새 배움, 몸을 쉬게 하는 일이 잘 스며들어요. 세게 밀어붙일 일은 이날 힘이 모자라요.",
    indices: [4, 13, 16, 26],
  },
  kshipra: {
    ko: "크시프라(빠름)",
    gist: "그날 안에 매듭이 지어지는 하늘",
    detail: "말이 빨리 닿고 답이 빨리 와요. 거래, 서명, 시험, 짧은 길이 여기서 트여요. 오래 익힐 일은 이날 시작하면 설익어요.",
    indices: [0, 7, 12],
  },
  ugra: {
    ko: "우그라(맹렬)",
    gist: "허물고 밀어내는 하늘",
    detail: "불길이 거세요. 헌 것을 헐고 끝낼 것을 끝내는 힘이 여기서 나와요. 혼례나 개업처럼 새로 여는 일은 이 불길을 비켜서 잡아요.",
    indices: [1, 9, 10, 19, 24],
  },
  tikshna: {
    ko: "티크슈나(예리)",
    gist: "칼끝이 서는 하늘",
    detail: "끊을 것이 또렷이 보여요. 오래 끌던 문제를 자르는 결단에 맞아요. 맺고 이어 가는 일은 이 칼끝을 비켜서 잡아요.",
    indices: [5, 8, 17, 18],
  },
  mishra: {
    ko: "미슈라(혼합)",
    gist: "두 빛이 섞이는 하늘",
    detail: "어느 쪽으로도 크게 기울지 않아요. 사무와 준비 일을 해 두기 좋은 날이에요. 인생을 가르는 결정은 더 또렷한 날에 두세요.",
    indices: [2, 15],
  },
});

const CLASS_BY_INDEX = (() => {
  const out = new Array(27).fill("mishra");
  for (const [key, value] of Object.entries(ACTIVITY_CLASS)) {
    for (const index of value.indices) out[index] = key;
  }
  return out;
})();

// ── 목적 6종 ────────────────────────────────────────────────────────────────
// classFit: 무후르타 분류별 가점(-30 ~ +30). varaFit: 요일별 가점(-12 ~ +12, 0=일요일).
const PURPOSES = Object.freeze({
  marriage: {
    ko: "결혼·약속",
    lede: "평생 갈 약속은 머무는 하늘에 걸어요. 달이 뿌리내리는 날에 맺은 말은 쉽게 흔들리지 않아요.",
    focus: "혼례, 약혼, 상견례, 평생을 걸 약속",
    classFit: { dhruva: 30, mridu: 18, mishra: 2, kshipra: -2, chara: -14, ugra: -28, tikshna: -30 },
    varaFit: [-4, 10, -10, 8, 12, 10, -12],
    note: "목요일과 금요일이 혼례의 요일이에요. 화요일과 토요일은 점수를 덜어 냈어요.",
  },
  business: {
    ko: "개업·창업",
    lede: "가게는 자리를 잡아야 하고 손님은 돌아야 해요. 그래서 머무는 하늘을 먼저, 빠른 하늘을 그다음으로 골랐어요.",
    focus: "개업, 창업, 사업자 등록, 첫 영업일",
    classFit: { dhruva: 28, kshipra: 20, mridu: 10, chara: 0, mishra: 0, ugra: -22, tikshna: -20 },
    varaFit: [2, 6, -6, 12, 12, 8, -12],
    note: "수요일과 목요일이 장사의 요일이에요. 토요일은 점수를 덜어 냈어요.",
  },
  contract: {
    ko: "계약·거래",
    lede: "계약은 그날 안에 매듭이 지어져야 해요. 그래서 답이 빨리 오는 하늘을 먼저 골랐어요.",
    focus: "계약 체결, 매매, 투자 집행, 중요한 협상",
    classFit: { kshipra: 30, dhruva: 20, mridu: 8, mishra: 4, chara: -4, ugra: -20, tikshna: -18 },
    varaFit: [0, 6, -10, 12, 10, 6, -8],
    note: "수요일이 글과 말의 요일이에요. 화요일은 말싸움이 붙는 요일이라 점수를 덜어 냈어요.",
  },
  moving: {
    ko: "이사·이동",
    lede: "옮기는 일은 바람이 부는 하늘에 맡겨요. 혼례에 가장 좋은 머무는 하늘은 이사에는 무거워서 뒤로 뺐어요.",
    focus: "이사, 이주, 유학·파견 출발, 사무실 이전",
    classFit: { chara: 30, mridu: 16, kshipra: 14, mishra: 2, dhruva: -8, tikshna: -16, ugra: -26 },
    varaFit: [-2, 12, -12, 10, 8, 10, -10],
    note: "월요일과 금요일이 길 떠나는 요일이에요. 화요일은 점수를 덜어 냈어요.",
  },
  newStart: {
    ko: "시작·착수",
    lede: "첫걸음은 가벼워야 하고 다음 걸음은 이어져야 해요. 그래서 빠른 하늘과 머무는 하늘을 함께 골랐어요.",
    focus: "새 일의 착수, 학업·수련 시작, 프로젝트 킥오프, 첫 발표",
    classFit: { kshipra: 28, dhruva: 22, chara: 12, mridu: 10, mishra: 2, tikshna: -18, ugra: -22 },
    varaFit: [8, 4, 4, 10, 12, 4, -12],
    note: "목요일이 시작의 요일이에요. 토요일은 발이 무거워서 점수를 덜어 냈어요.",
  },
  healing: {
    ko: "치유·회복",
    lede: "돌보는 일은 빠르게 듣고 부드럽게 스미는 하늘에 맡겨요. 쉬는 습관도, 마음 돌보기도 이 하늘에서 자리를 잡아요.",
    focus: "돌봄 시작, 요양, 습관 고치기, 마음 돌보기",
    classFit: { kshipra: 30, mridu: 26, tikshna: 10, dhruva: 6, chara: 2, mishra: 0, ugra: -22 },
    varaFit: [2, 10, 0, 12, 10, 6, -6],
    note: "수요일이 돌봄의 요일이에요. 치료와 수술 날짜는 의료진과 정한 일정이 먼저예요.",
  },
});

const TARA_SCORE = Object.freeze({ auspicious: 82, mixed: 54, caution: 34, "great-caution": 16 });
const WEEKDAY_KO = ["일", "월", "화", "수", "목", "금", "토"];

const GRADES = [
  { min: 78, key: "best", ko: "최상", mark: "◎" },
  { min: 66, key: "good", ko: "길", mark: "○" },
  { min: 52, key: "fair", ko: "무난", mark: "△" },
  { min: 38, key: "poor", ko: "주의", mark: "▽" },
  { min: -Infinity, key: "avoid", ko: "피함", mark: "✕" },
];

function gradeOf(score) {
  return GRADES.find((grade) => score >= grade.min);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function nakshatraIndexFromLongitude(longitude) {
  const value = ((Number(longitude) % 360) + 360) % 360;
  return Math.floor(value / (360 / 27)) % 27;
}

function classOf(nakIndex) {
  const key = CLASS_BY_INDEX[nakIndex] || "mishra";
  return { key, ...ACTIVITY_CLASS[key] };
}

function buildDay({ date, weekdayIndex, sukuyoIndex, nakIndex, myMansionIndex, myNakIndex, purpose }) {
  const eastern = judgeDayFortune(myMansionIndex, sukuyoIndex);
  const tara = judgeTaraBala(myNakIndex, nakIndex);
  const activity = classOf(nakIndex);
  const suk = getSukuyoByIndex(sukuyoIndex);
  const attrs = getNakshatraAttributes(nakIndex);

  const easternScore = eastern ? eastern.score : 55;
  const taraScore = tara ? (TARA_SCORE[tara.tier] ?? 54) : 54;
  const classScore = clamp(55 + (purpose.classFit[activity.key] ?? 0), 10, 95);
  const varaScore = clamp(55 + (purpose.varaFit[weekdayIndex] ?? 0), 20, 90);

  const score = Math.round(easternScore * 0.35 + taraScore * 0.30 + classScore * 0.25 + varaScore * 0.10);
  const grade = gradeOf(score);

  // 두 개인축(서로 다른 천문)이 같은 방향을 가리키면 근거가 둘이다 — 이 상품이 파는 것.
  const easternGood = eastern ? ["pivotal", "great-auspicious", "auspicious"].includes(eastern.tier) : false;
  const easternBad = eastern ? ["caution", "great-caution"].includes(eastern.tier) : false;
  const taraGood = tara ? tara.tier === "auspicious" : false;
  const taraBad = tara ? ["caution", "great-caution"].includes(tara.tier) : false;
  const agreement = easternGood && taraGood ? "both-good" : easternBad && taraBad ? "both-bad" : "split";

  return {
    date,
    weekdayKo: WEEKDAY_KO[weekdayIndex],
    sukuyoIndex,
    sukuyoKo: suk ? suk.nameKo : "",
    sukuyoHan: suk ? suk.nameHan : "",
    nakshatraIndex: nakIndex,
    nakshatraKo: attrs ? attrs.nameKo : "",
    activityKey: activity.key,
    activityKo: activity.ko,
    activityGist: activity.gist,
    easternTier: eastern ? eastern.tier : "",
    easternLabel: eastern ? eastern.tierLabel : "",
    easternRole: eastern ? `${eastern.bRole}(${eastern.roleHan})` : "",
    easternAdvice: eastern ? eastern.advice : "",
    taraKey: tara ? tara.key : "",
    taraKo: tara ? tara.ko : "",
    taraTier: tara ? tara.tier : "",
    taraDesc: tara ? tara.desc : "",
    agreement,
    score,
    grade: grade.key,
    gradeKo: grade.ko,
    gradeMark: grade.mark,
  };
}

// ── 날마다 다른 하늘 그림 27장 (그날 달이 머무는 나크샤트라의 상징에서만 가져온다) ──
const SKY = [
  "말이 고삐를 풀고 달려 나가요. 첫걸음이 빠른 날이에요.",
  "묵은 것이 떠나고 새것이 태어나요. 비운 만큼 채워져요.",
  "불꽃이 군더더기를 태워요. 꼭 필요한 것만 손에 남아요.",
  "꽃을 실은 수레가 언덕을 올라요. 이날 심은 일은 자라나요.",
  "사슴이 숲길을 찾아가요. 찾던 답이 눈앞에 나타나요.",
  "떨어진 눈물이 보석으로 굳어요. 애쓴 자리부터 바뀌어요.",
  "쏘아 보낸 화살이 화살통으로 돌아와요. 놓쳤던 기회가 다시 와요.",
  "그릇에 젖이 차올라요. 돌보는 손길마다 힘이 붙어요.",
  "뱀이 조용히 똬리를 틀어요. 말보다 속마음이 먼저 움직여요.",
  "빈 왕좌에 불이 켜져요. 집안 어른의 힘이 실려요.",
  "침상 머리맡에 등불이 켜져요. 사람 사이가 달콤해져요.",
  "함께 앉은 자리가 단단해져요. 이날 한 말은 오래 남아요.",
  "다섯 손가락이 천천히 오므려져요. 쥔 것을 놓치지 않아요.",
  "진주에 빛이 들어요. 솜씨와 맵시가 사람들 눈에 띄어요.",
  "여린 싹이 바람을 타요. 멀리 갈수록 자리가 넓어져요.",
  "개선문에 화환이 걸려요. 오래 끈 일이 열매를 맺어요.",
  "진흙 속에서 연꽃이 서요. 진심 한마디가 사람을 움직여요.",
  "부적을 쥔 손이 앞장서요. 맡은 책임이 커지는 날이에요.",
  "뿌리 다발이 통째로 뽑혀요. 바닥부터 다시 보게 돼요.",
  "키질에 쭉정이가 날아가요. 기운이 맑게 올라와요.",
  "코끼리 상아가 닫힌 문을 밀어요. 느려도 끝까지 가요.",
  "귀가 먼 발소리를 들어요. 이날 들은 말이 길이 돼요.",
  "북소리가 사람을 불러 모아요. 이름이 널리 퍼져요.",
  "백 개의 별이 둥글게 둘러서요. 들뜬 마음이 가라앉아요.",
  "칼날에 두 얼굴이 비쳐요. 속마음이 또렷이 갈려요.",
  "깊은 물속 뱀이 비를 불러요. 메말랐던 일이 촉촉해져요.",
  "물고기가 물길을 따라가요. 가던 길을 끝까지 마쳐요.",
];

// 숙요 격각 자리(동양)와 타라발라(인도)가 그날 나에게 무엇인지 — 판정값은 그대로, 말만 푼다.
const ROLE_LINE = Object.freeze({
  명: "나의 별이 제자리로 돌아오는", 영: "내가 환하게 피어나는", 친: "사람이 곁으로 다가오는", 안: "마음이 편안히 앉는",
  우: "벗이 손을 보태는", 성: "벌인 일이 이루어지는", 쇠: "기운이 새어 나가는", 위: "발밑이 아슬아슬한",
  괴: "맞춰 둔 것이 어긋나는", 업: "묵은 숙제가 따라오는", 태: "아직 여물지 않은",
});
const TARA_LINE = Object.freeze({
  Janma: "몸과 마음이 쉬어 가는", Sampat: "재물이 걸어 들어오는", Vipat: "길에 돌이 놓이는", Kshema: "지붕이 든든한", Pratyari: "맞바람이 부는",
  Sadhaka: "뜻한 일이 손에 잡히는", Vadha: "문이 닫히는", Mitra: "도움의 손이 오는", "Ati-Mitra": "깊은 인연이 곁에 서는",
});
// 요일을 다스리는 일곱 별(바라). 같은 별자리가 돌아온 날에 그날만의 빛을 하나 보탠다.
const VARA_LINE = [
  "해가 다스리는 일요일이라 자리가 환해요.", "달이 다스리는 월요일이라 마음이 순해요.", "화성이 다스리는 화요일이라 말보다 걸음이 앞서요.",
  "수성이 다스리는 수요일이라 말과 글이 빨라요.", "목성이 다스리는 목요일이라 품이 넓어져요.", "금성이 다스리는 금요일이라 웃음이 많아요.", "토성이 다스리는 토요일이라 걸음이 묵직해요.",
];
const SPLIT_TIPS = ["조건 하나를 먼저 확인해 두면 도움이 돼요.", "중요한 말을 오전에 꺼내고 오후를 비워 두면 도움이 돼요.", "함께할 사람에게 하루 먼저 알려 두면 도움이 돼요."];
const AVOID_TIPS = ["이날은 서명을 뒤로 미루고 이야기만 나누면 도움이 돼요.", "새로 벌이는 대신 하던 일을 마무리하면 도움이 돼요.", "결정을 하나만 남기고 나머지를 다음 날로 넘기면 도움이 돼요.", "시간을 넉넉히 잡고 서류를 하루 먼저 맞춰 두면 도움이 돼요."];

const dayLabel = (iso) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일`;

// 한 목록 안에서 같은 말을 두 번 하지 않는다. 같은 별이 돌아오면 먼저 나온 날짜에서 며칠 떨어졌는지로 잇고,
// 같은 자리의 뜻은 한 번만 푼다(자리 이름은 날짜 카드가 날마다 보여 준다).
function reasonWriter() {
  const skies = new Map();
  const places = new Set();
  const varas = new Set();
  let split = 0;
  let avoid = 0;
  return (day) => {
    const parts = [];
    const seen = skies.get(day.nakshatraIndex);
    if (seen) {
      const gap = Math.round((Date.parse(day.date) - Date.parse(seen)) / 86400000);
      parts.push(gap > 0 ? `${dayLabel(seen)}에 열렸던 ${day.nakshatraKo}의 하늘이 ${gap}일 만에 돌아와요.` : `${dayLabel(seen)}에 열릴 ${day.nakshatraKo}의 하늘이 ${-gap}일 먼저 찾아와요.`);
      const weekday = WEEKDAY_KO.indexOf(day.weekdayKo);
      if (!varas.has(weekday)) parts.push(VARA_LINE[weekday]);
      varas.add(weekday);
    } else {
      skies.set(day.nakshatraIndex, day.date);
      parts.push(`달이 ${day.nakshatraKo}에 들면 ${SKY[day.nakshatraIndex]}`);
    }
    const place = `${day.easternRole}|${day.taraKo}`;
    const role = ROLE_LINE[day.easternRole.slice(0, 1)];
    const tara = TARA_LINE[day.taraKey];
    if (!places.has(place) && role && tara) parts.push(`숙요로는 ${role} ${day.easternRole}의 날, 타라발라로는 ${tara} ${day.taraKo}의 날이에요.`);
    places.add(place);
    if (day.grade === "poor" || day.grade === "avoid") parts.push(AVOID_TIPS[avoid++] || "");
    else if (day.agreement !== "both-good") parts.push(SPLIT_TIPS[split++] || "");
    return parts.filter(Boolean).join(" ");
  };
}

function buildGuide(purpose, myAttrs, mySuk, best, avoid) {
  const ranked = Object.entries(purpose.classFit).sort((a, b) => b[1] - a[1]);
  const fit = ACTIVITY_CLASS[ranked[0][0]];
  const unfit = ACTIVITY_CLASS[ranked[ranked.length - 1][0]];
  const first = best.find((day) => day.agreement === "both-good") || best[0];
  const sections = [{
    id: "howChosen",
    title: "이 날을 고른 하늘",
    icon: "◎",
    keyInsight: "내가 태어난 밤의 달과 그날의 달을 겹쳐 봤어요",
    paragraphs: [
      purpose.lede,
      `당신이 태어난 밤, 달은 ${myAttrs ? myAttrs.nameKo : ""}에 있었어요. ${mySuk ? `동양에서 그 자리의 이름은 ${mySuk.nameKo}(${mySuk.nameHan}), 스물일곱 별자리 가운데 하나예요. ` : ""}그날의 달이 이 자리에서 몇 걸음 떨어졌는지를 숙요와 타라발라, 두 자로 쟀어요.`,
      `${purpose.ko}에는 ${fit.ko}의 하늘이 으뜸이에요. ${fit.detail}`,
      `가장 멀리한 것은 ${unfit.ko}의 하늘이에요. ${unfit.detail}`,
      purpose.note,
    ],
  }];
  if (first) sections.push({
    id: "howToUse",
    title: "고른 날을 쓰는 법",
    icon: "✧",
    keyInsight: `첫째로 잡을 날은 ${dayLabel(first.date)} ${first.weekdayKo}요일`,
    paragraphs: [
      first.agreement === "both-good"
        ? `${dayLabel(first.date)}에는 숙요와 타라발라가 나란히 문을 열어요.`
        : `${dayLabel(first.date)}이 이 기간에서 가장 밝은 날이에요. 두 자가 함께 활짝 열린 날은 아니니, 조건을 미리 맞춰 두면 도움이 돼요.`,
      "날을 정했으면 하루 전까지 준비를 끝내세요. 문이 열릴 때 짐을 다 싸 둔 사람이 먼저 지나가요.",
      "그날 안에서는 해가 오르는 오전에 첫 서명, 첫 연락, 첫걸음을 두세요.",
    ],
  });

  if (avoid.length) {
    sections.push({
      id: "avoidNote",
      title: "비켜 갈 날",
      icon: "✕",
      keyInsight: avoid.map((day) => `${dayLabel(day.date)}(${day.weekdayKo})`).join(" · "),
      paragraphs: [
        "이 날들은 당신의 달과 그날의 달이 등을 돌려요. 같은 일을 해도 말이 엇갈리고 손이 두 번 가요.",
        first ? `옮길 수 있는 일은 ${dayLabel(first.date)} 쪽으로 당기거나 미루세요. 못 옮기는 일은 그날 할 일을 하나로 줄이면 도움이 돼요.` : "못 옮기는 일은 그날 할 일을 하나로 줄이면 도움이 돼요.",
      ],
    });
  }

  return sections;
}

function countChars(sections, days) {
  let total = 0;
  for (const section of sections) {
    total += String(section.title || "").length + String(section.keyInsight || "").length;
    for (const paragraph of section.paragraphs || []) total += String(paragraph || "").length;
  }
  for (const day of days) total += String(day.reason || "").length;
  return total;
}

/**
 * 택일(무후르타) 조립.
 *
 * @param {{
 *   purposeKey:string,
 *   myMansionIndex:number, myNakIndex:number,
 *   days: Array<{date:string, weekdayIndex:number, sukuyoIndex:number, moonLongitude:number}>
 * }} input
 * @returns {object|null}
 */
export function buildNakshatraMuhurta({ purposeKey, myMansionIndex, myNakIndex, days }) {
  const purpose = PURPOSES[purposeKey];
  if (!purpose || !Array.isArray(days) || !days.length) return null;
  if (!Number.isInteger(myMansionIndex) || !Number.isInteger(myNakIndex)) return null;

  const scored = days.map((day) => {
    const nakIndex = nakshatraIndexFromLongitude(day.moonLongitude);
    const built = buildDay({
      date: day.date,
      weekdayIndex: Number(day.weekdayIndex),
      sukuyoIndex: Number(day.sukuyoIndex),
      nakIndex,
      myMansionIndex,
      myNakIndex,
      purpose,
    });
    return { ...built, reason: reasonWriter()(built) };
  });

  const write = reasonWriter();
  const withReason = (day) => ({ ...day, reason: write(day) });
  // 동점이면 이른 날짜가 앞 — 정렬이 안정적이어야 결정론이 유지된다.
  const byScore = [...scored].sort((a, b) => (b.score - a.score) || a.date.localeCompare(b.date));
  const best = byScore.filter((day) => day.grade !== "avoid" && day.grade !== "poor").slice(0, 7).map(withReason);
  const avoid = [...scored]
    .sort((a, b) => (a.score - b.score) || a.date.localeCompare(b.date))
    .filter((day) => day.grade === "avoid" || day.grade === "poor")
    .slice(0, 4)
    .map(withReason);

  const myAttrs = getNakshatraAttributes(myNakIndex);
  const mySuk = getSukuyoByIndex(myMansionIndex);
  const sections = buildGuide(purpose, myAttrs, mySuk, best, avoid);

  return {
    meta: {
      purposeKey,
      purposeKo: purpose.ko,
      purposeFocus: purpose.focus,
      myMansionKo: mySuk ? mySuk.nameKo : "",
      myMansionHan: mySuk ? mySuk.nameHan : "",
      myNakshatraKo: myAttrs ? myAttrs.nameKo : "",
      rangeStart: scored[0].date,
      rangeEnd: scored[scored.length - 1].date,
      dayCount: scored.length,
      bothGoodCount: scored.filter((day) => day.agreement === "both-good").length,
    },
    best,
    avoid,
    days: scored,
    sections,
    charCount: countChars(sections, scored),
  };
}

export function listMuhurtaPurposes() {
  return Object.entries(PURPOSES).map(([key, value]) => ({ key, ko: value.ko, focus: value.focus }));
}

export const __nakshatraMuhurtaTestUtils = { ACTIVITY_CLASS, CLASS_BY_INDEX, PURPOSES, GRADES, nakshatraIndexFromLongitude };
