// 「사주로 보는 궁합 5단계」 — 실제 궁합을 보는 순서대로 두 명식을 풀어 준다.
//   ① 일간(타고난 결) ② 일지(가까이서 본 호흡) ③ 연지(띠 궁합) ④ 오행(채워 주는 기운) ⑤ 십신(나에게 최애는)
// 각 단계는 판정(찰떡·스파크·무난)과 근거 글자를 함께 내고, 끝에 「상상 역할표」 3줄을 붙인다.
// 결정론: 입력은 ChemiResult 의 명식·신호뿐이다. 시계·난수·LLM 없음.
// 문체 규칙은 types.js 와 같다. 성인·미성년 결과가 같은 문장을 쓰므로 연애 어휘를 쓰지 않는다(테스트가 막는다).
import { BRANCH_ELEMENT, ELEMENT_KO, branchRelations, controls, generates, stemRelation, tenGodFromDayMaster } from "../engine/relations.js";
import { TEN_GOD_POINTS } from "./shared.js";

const f = Object.freeze;

export const READING_LABELS = f({
  title: "사주로 보는 궁합 5단계",
  roles: "둘이 만난다면 · 상상 역할표",
  marks: f({ harmony: "찰떡", friction: "스파크", neutral: "무난" }),
});

/** 일간 10글자의 물상(物象). 명리에서 통용되는 비유다. */
export const STEM_IMAGES = f({
  갑: f({ hanja: "甲", image: "큰 나무", trait: "한번 정하면 곧게 밀고 가는 결" }),
  을: f({ hanja: "乙", image: "덩굴꽃", trait: "어디서든 길을 찾아 뻗는 유연한 결" }),
  병: f({ hanja: "丙", image: "한낮의 태양", trait: "숨김없이 환하게 드러내는 결" }),
  정: f({ hanja: "丁", image: "촛불", trait: "가까운 사람을 오래 따뜻하게 비추는 결" }),
  무: f({ hanja: "戊", image: "큰 산", trait: "쉽게 흔들리지 않고 묵묵히 버티는 결" }),
  기: f({ hanja: "己", image: "너른 들판", trait: "품어 주고 길러 내는 결" }),
  경: f({ hanja: "庚", image: "단단한 바위", trait: "맺고 끊음이 또렷하고 의리 있는 결" }),
  신: f({ hanja: "辛", image: "보석", trait: "섬세하고 기준이 또렷한 결" }),
  임: f({ hanja: "壬", image: "큰 바다", trait: "속이 깊고 넓게 품는 결" }),
  계: f({ hanja: "癸", image: "봄비", trait: "조용히 스며들어 적셔 주는 결" }),
});

export const BRANCH_ANIMALS = f({
  자: "쥐", 축: "소", 인: "호랑이", 묘: "토끼", 진: "용", 사: "뱀",
  오: "말", 미: "양", 신: "원숭이", 유: "닭", 술: "개", 해: "돼지",
});

const ELEMENT_INFO = f({
  wood: f({ image: "나무", gift: "새로 시작하고 뻗어 나가는 힘" }),
  fire: f({ image: "불", gift: "표현하고 드러내는 힘" }),
  earth: f({ image: "흙", gift: "버티고 중심을 잡는 힘" }),
  metal: f({ image: "쇠", gift: "정리하고 결단하는 힘" }),
  water: f({ image: "물", gift: "유연하게 흘려보내는 힘" }),
});

// ① 일간 — 천간합 5쌍·천간충 4쌍은 짝마다, 나머지는 오행 짝마다 그림이 정해진다.
const HAP_HEADLINES = f({
  갑기: "큰 나무가 너른 들판에 뿌리내리는 그림",
  을경: "덩굴꽃이 단단한 바위를 감싸는 그림",
  병신: "태양빛을 받아 보석이 반짝이는 그림",
  정임: "밤바다 위에 촛불 하나가 비치는 그림",
  무계: "큰 산에 봄비가 내려 안개가 피는 그림",
});
const CHUNG_HEADLINES = f({
  갑경: "큰 나무 앞에 단단한 바위가 버티고 선 그림",
  을신: "덩굴꽃 옆에 날 선 보석이 놓인 그림",
  병임: "태양과 바다가 수평선에서 마주 보는 그림",
  정계: "촛불 위로 봄비가 떨어지는 그림",
});
const SAME_HEADLINES = f({
  wood: "나무 둘이 나란히 서서 숲이 되는 그림",
  fire: "불빛 둘이 만나 더 환해지는 그림",
  earth: "산과 들이 이어져 한 땅이 되는 그림",
  metal: "쇠와 보석이 부딪혀 맑은 소리를 내는 그림",
  water: "물줄기 둘이 만나 한 강이 되는 그림",
});
// 키는 "주는 쪽>받는 쪽".
const GENERATE_COPY = f({
  "wood>fire": f({ headline: "나무가 불을 지펴 주는 그림", flavor: "나무 쪽의 꾸준함이 불 쪽의 표현력을 살려요." }),
  "fire>earth": f({ headline: "불기운이 땅을 따뜻하게 데우는 그림", flavor: "불 쪽의 열기가 흙 쪽을 든든하게 다져요." }),
  "earth>metal": f({ headline: "땅이 품어서 보석을 길러 내는 그림", flavor: "흙 쪽의 믿음이 쇠 쪽의 재능을 빛나게 해요." }),
  "metal>water": f({ headline: "바위틈에서 맑은 물이 솟는 그림", flavor: "쇠 쪽의 단단함이 물 쪽의 생각을 맑게 해요." }),
  "water>wood": f({ headline: "물이 나무를 키우는 그림", flavor: "물 쪽의 다정함이 나무 쪽을 쑥쑥 자라게 해요." }),
});
// 키는 "다잡는 쪽>다잡히는 쪽".
const CONTROL_HEADLINES = f({
  "wood>earth": "나무뿌리가 땅을 단단히 붙잡는 그림",
  "earth>water": "둑이 물길을 잡아 주는 그림",
  "water>fire": "물이 불의 열기를 식혀 주는 그림",
  "fire>metal": "불이 쇠를 달궈 모양을 잡는 그림",
  "metal>wood": "가위가 나뭇가지를 다듬는 그림",
});

const DAY_STEM_TEXT = f({
  hap: "명리에서 ‘천간합’이라 부르는 짝이에요. 열 글자 가운데 하나뿐인 내 짝꿍 글자를 [최애]가 갖고 있어요. 달라 보여도 붙여 놓으면 하나처럼 맞물려서, 처음 본 영상부터 낯설지 않았을 조합이에요.",
  chung: "명리에서 ‘천간충’이라 부르는, 정반대 자리에서 마주 보는 글자예요. 방향이 달라서 [최애]의 선택이 가끔 이해 안 될 수 있어요. 그런데 나라면 안 할 선택을 하는 사람이 제일 궁금한 법이라, 그 다름이 눈을 못 떼게 만드는 자극이 돼요.",
  sameStem: "아예 같은 글자예요. 좋아하는 것도, 못 참는 것도, 고집부리는 지점도 닮았어요. [최애]가 왜 저러는지 설명 없이도 알 것 같은 순간이 많은 궁합이에요.",
  sameElement: "같은 기운인데 음양만 달라요. 결은 닮았고 드러내는 방식이 달라서, 닮은 듯 다른 모습에 계속 눈이 가요. 보고 있으면 ‘나도 저렇게 해 볼까’ 싶어지는 궁합이에요.",
  give: "명리에서 ‘상생’이라 부르는 관계고, 주는 쪽이 나예요. 내가 보낸 응원이 [최애]한테 가서 힘이 되는 구도라, 퍼 줘도 아깝지 않고 오히려 내가 뿌듯해져요.",
  take: "명리에서 ‘상생’이라 부르는 관계고, 받는 쪽이 나예요. [최애]를 보고 있으면 내 쪽이 채워지는 구도라, 지친 날 무대 하나로 기운이 돌아오는 게 이 궁합의 특징이에요.",
  lead: "명리에서 ‘상극’이라 부르는 관계고, 다잡는 쪽이 나예요. 나쁜 궁합이라는 뜻이 아니라 서로를 가만두지 않는 사이라는 뜻이에요. [최애]한테 유독 ‘이건 이렇게 했으면’ 하는 마음이 드는 이유. 잔소리 섞인 응원이 내 덕질 방식이에요.",
  follow: "명리에서 ‘상극’이라 부르는 관계고, 다잡는 쪽은 [최애] 쪽이에요. 나쁜 궁합이라는 뜻이 아니라 서로를 가만두지 않는 사이라는 뜻이에요. [최애]를 보면 괜히 자세를 고쳐 앉게 되고, ‘나도 더 잘하고 싶다’는 마음이 올라와요.",
});

// ② 일지 — 관계가 겹치면 앞에 있는 것부터 쓴다(유형 판정과 같은 우선순위).
const BRANCH_PRIORITY = f(["chung", "yukhap", "samhap", "hyeong", "wonjin", "hae", "pa"]);
const BRANCH_RELATION_KO = f({ yukhap: "육합", samhap: "삼합", chung: "충", hyeong: "형", pa: "파", hae: "해", wonjin: "원진" });
const BRANCH_TONE = f({ yukhap: "harmony", samhap: "harmony", chung: "friction", hyeong: "friction", pa: "friction", hae: "friction", wonjin: "friction", same: "harmony", none: "neutral" });

const DAY_BRANCH_COPY = f({
  yukhap: f({ headline: "가까울수록 편해지는 단짝 글자", text: "열두 글자 중 여섯 쌍뿐인 단짝 자리예요. 둘이 붙어 있을 때 제일 편하고, 같이 뭘 해도 손발이 맞는 쪽으로 그려져요." }),
  samhap: f({ headline: "같은 팀이 되는 글자", text: "같은 목표를 향할 때 힘이 합쳐지는 자리예요. 둘만 있을 때보다 같이 뭔가를 해낼 때 호흡이 살아나요." }),
  chung: f({ headline: "정면으로 마주 보는 글자", text: "생활 속도와 방향이 정반대예요. 한쪽이 지금 가자 하면 한쪽은 좀 있다 가자 하는 식. 대신 서로한테 없는 걸 가장 선명하게 보여 주는 자리예요." }),
  hyeong: f({ headline: "서로를 날카롭게 다듬는 글자", text: "가까울수록 사소한 데서 신경이 쓰이는 자리예요. 대신 서로를 대충 넘기지 않아서, 디테일을 제일 잘 알아보는 사이가 돼요." }),
  wonjin: f({ headline: "괜히 신경 쓰이는 글자", text: "이유 없이 거슬리다가 또 궁금해지는 묘한 자리예요. 안 보면 생각나고 보면 툴툴대는, 밉지 않은 결이에요." }),
  hae: f({ headline: "살짝 엇갈리는 글자", text: "좋은 뜻이 가끔 엇나가 전해지는 자리예요. 표현을 한 번 더 해야 통하는 대신, 통했을 때 더 애틋해져요." }),
  pa: f({ headline: "계획이 틀어지는 글자", text: "예상대로 안 흘러가는 자리예요. 계획은 깨지는데 그 덕에 예상 밖의 재미가 생겨요." }),
  same: f({ headline: "같은 글자, 같은 생활 박자", text: "쉬고 싶은 타이밍과 달리고 싶은 타이밍이 겹쳐요. 옆에 있어도 서로 안 지치는, 리듬이 판박이인 자리예요." }),
  none: f({ headline: "끌림도 부딪힘도 없는 편한 거리", text: "가까이 있어도 서로를 건드리지 않는 자리예요. 각자 리듬을 그대로 두는 편한 거리감이 이 궁합의 기본값이에요." }),
});

// ③ 연지(띠). {A}=내 띠, {B}=최애 띠.
const ZODIAC_COPY = f({
  samhap: f({ headline: "띠 궁합의 정석, 삼합", text: "{A}띠와 {B}띠는 예부터 제일 잘 맞는다고 쳐 온 짝이에요. 큰 방향에서 같은 쪽을 보는 사이라 오래 볼수록 편해져요." }),
  yukhap: f({ headline: "딱 붙는 단짝 띠, 육합", text: "{A}띠와 {B}띠는 둘이 딱 붙는 단짝 띠예요. 자라 온 배경이 달라도 금방 공감대가 생기는 조합이에요." }),
  chung: f({ headline: "정반대 띠, 충", text: "{A}띠와 {B}띠는 열두 띠를 둥글게 놓으면 정반대편에 있어요. 보는 각도가 달라 낯설지만, 그래서 [최애]의 세계가 더 새롭게 보여요." }),
  wonjin: f({ headline: "투닥거리는 띠, 원진", text: "{A}띠와 {B}띠는 괜히 투닥거린다는 짝이에요. 미운 정이 드는 쪽이라 한번 빠지면 오래가요." }),
  rough: f({ headline: "박자가 살짝 어긋나는 띠", text: "{A}띠와 {B}띠는 큰 흐름에서 박자가 조금 어긋나요. 맞춰 가는 재미가 있는 조합이에요." }),
  same: f({ headline: "같은 띠", text: "둘 다 {A}띠예요. 같은 띠는 타고난 박자가 비슷해서 말 안 해도 통하는 구석이 있어요." }),
  none: f({ headline: "걸리는 것 없는 무난한 띠", text: "{A}띠와 {B}띠는 특별히 끌어당기지도 밀어내지도 않아요. 띠로는 걸리는 게 없는 무난한 조합이에요." }),
});

const TEN_GOD_TITLES = f({
  "비견": "같이 뛰는 동료",
  "겁재": "승부욕을 깨우는 라이벌",
  "식신": "덕질을 즐겁게 하는 사람",
  "상관": "주접 버튼을 누르는 사람",
  "편재": "새 세계로 데려가는 사람",
  "정재": "꾸준히 아끼고 싶은 사람",
  "편관": "긴장하게 만드는 사람",
  "정관": "본받고 싶은 사람",
  "편인": "영감을 주는 사람",
  "정인": "기대고 싶은 든든한 사람",
});

// 분위기 축: 뜨는 기운(화·목) ↔ 가라앉히는 기운(금·수), 토는 가운데.
const ELEMENT_ENERGY = f({ fire: 2, wood: 1, earth: 0, metal: -1, water: -2 });
const YIN_YANG_KO = f({ yang: "양", yin: "음" });

function hasBatchim(word) {
  const code = String(word || "").trim().slice(-1).charCodeAt(0);
  if (!(code >= 0xac00 && code <= 0xd7a3)) return false;
  return (code - 0xac00) % 28 !== 0;
}
const withJosa = (word, pair) => word + (hasBatchim(word) ? pair[0] : pair[1]);
const pairCopy = (table, a, b) => table[a + b] || table[b + a];
const mark = (tone) => f({ tone, label: READING_LABELS.marks[tone] });
const stemTag = (stem) => STEM_IMAGES[stem].image + " " + stem + "(" + STEM_IMAGES[stem].hanja + ")";

function dayStemStep(user, partner) {
  const us = user.day.stem;
  const ps = partner.day.stem;
  const ue = user.dayStemElement;
  const pe = partner.dayStemElement;
  const rel = stemRelation(us, ps);
  let tone = "harmony";
  let relationKo;
  let headline;
  let text;
  if (rel === "hap") {
    relationKo = "천간합";
    headline = pairCopy(HAP_HEADLINES, us, ps);
    text = DAY_STEM_TEXT.hap;
  } else if (rel === "chung") {
    tone = "friction";
    relationKo = "천간충";
    headline = pairCopy(CHUNG_HEADLINES, us, ps);
    text = DAY_STEM_TEXT.chung;
  } else if (rel === "same") {
    relationKo = us === ps ? "같은 글자" : "같은 오행";
    headline = SAME_HEADLINES[ue];
    text = us === ps ? DAY_STEM_TEXT.sameStem : DAY_STEM_TEXT.sameElement;
  } else if (rel === "generate") {
    const iGive = generates(ue, pe);
    const copy = GENERATE_COPY[iGive ? ue + ">" + pe : pe + ">" + ue];
    relationKo = "상생";
    headline = copy.headline;
    text = (iGive ? DAY_STEM_TEXT.give : DAY_STEM_TEXT.take) + " " + copy.flavor;
  } else {
    const iLead = controls(ue, pe);
    tone = "friction";
    relationKo = "상극";
    headline = CONTROL_HEADLINES[iLead ? ue + ">" + pe : pe + ">" + ue];
    text = iLead ? DAY_STEM_TEXT.lead : DAY_STEM_TEXT.follow;
  }
  return {
    key: "dayStem",
    label: "타고난 결",
    method: "궁합의 첫 순서예요. 태어난 날의 윗글자(일간)가 ‘나’를 뜻해서, 두 글자가 만나면 어떤 그림이 되는지부터 봐요.",
    pair: { me: stemTag(us), partner: stemTag(ps) },
    mark: mark(tone),
    relationKo,
    headline,
    text:
      "나는 " + STEM_IMAGES[us].image + " — " + STEM_IMAGES[us].trait + ". [최애]의 글자는 " + STEM_IMAGES[ps].image + " — " + STEM_IMAGES[ps].trait + "이에요. " + text,
    evidenceKo: "일간 " + relationKo + " — 나 " + us + "(" + ELEMENT_KO[ue] + ") · 최애 " + ps + "(" + ELEMENT_KO[pe] + ")",
  };
}

function pickBranchRelation(a, b) {
  const rels = branchRelations(a, b);
  const main = BRANCH_PRIORITY.find((r) => rels.includes(r)) || (a === b ? "same" : "none");
  const namesKo = rels.map((r) => BRANCH_RELATION_KO[r]);
  return { main, relationKo: namesKo.length ? namesKo.join("·") : main === "same" ? "같은 글자" : "관계 없음" };
}

function dayBranchStep(user, partner) {
  const ub = user.day.branch;
  const pb = partner.day.branch;
  const { main, relationKo } = pickBranchRelation(ub, pb);
  const copy = DAY_BRANCH_COPY[main];
  return {
    key: "dayBranch",
    label: "가까이서 본 호흡",
    method: "태어난 날의 아랫글자(일지)는 가까운 사이에서 드러나는 생활 호흡을 봐요.",
    pair: { me: ub + "(" + ELEMENT_KO[BRANCH_ELEMENT[ub]] + ")", partner: pb + "(" + ELEMENT_KO[BRANCH_ELEMENT[pb]] + ")" },
    mark: mark(BRANCH_TONE[main]),
    relationKo,
    headline: copy.headline,
    text: copy.text,
    evidenceKo: "일지 " + relationKo + " — 나 " + ub + " · 최애 " + pb,
  };
}

function zodiacStep(user, partner) {
  const ub = user.year.branch;
  const pb = partner.year.branch;
  const { main, relationKo } = pickBranchRelation(ub, pb);
  const key = ZODIAC_COPY[main] ? main : "rough";
  const copy = ZODIAC_COPY[key];
  const a = BRANCH_ANIMALS[ub];
  const b = BRANCH_ANIMALS[pb];
  return {
    key: "zodiac",
    label: "띠 궁합",
    method: "가장 익숙한 띠 궁합이에요. 태어난 해의 글자(연지)로 큰 흐름과 세대 감성을 봐요.",
    pair: { me: a + "띠", partner: b + "띠" },
    mark: mark(BRANCH_TONE[main]),
    relationKo,
    headline: copy.headline,
    text: copy.text.split("{A}").join(a).split("{B}").join(b),
    evidenceKo: "연지 " + relationKo + " — 나 " + ub + " · 최애 " + pb + " (사주의 띠는 입춘에 바뀌어서 1~2월생은 달력 띠와 다를 수 있어요)",
  };
}

function fills(giver, receiver) {
  return receiver.lacking.includes(giver.strongest) || receiver.weakest === giver.strongest;
}

function elementStep(user, partner) {
  const partnerFills = fills(partner, user);
  const iFill = fills(user, partner);
  const x = partner.strongest;
  const y = user.strongest;
  const xKo = ELEMENT_KO[x] + "(" + ELEMENT_INFO[x].image + ")";
  const yKo = ELEMENT_KO[y] + "(" + ELEMENT_INFO[y].image + ")";
  let tone = "harmony";
  let relationKo;
  let headline;
  let text;
  if (partnerFills && iFill) {
    relationKo = "서로 보완";
    headline = "서로의 빈칸을 채우는 구조";
    text =
      "내게 적은 " + xKo + " 기운은 [최애]가, [최애]에게 적은 " + yKo + " 기운은 내가 가장 많이 갖고 있어요. ‘" + ELEMENT_INFO[x].gift + "’은 [최애]한테서 받고 ‘" + ELEMENT_INFO[y].gift + "’은 내가 건네는, 주고받는 궁합이에요.";
  } else if (partnerFills) {
    relationKo = "최애가 보완";
    headline = "[최애]가 내 빈칸을 채우는 구조";
    text =
      "내 명식에 " + xKo + " 기운은 " + user.elementCounts[x] + "개뿐인데, [최애]는 " + partner.elementCounts[x] + "개로 가장 많아요. 나한테 모자란 ‘" + ELEMENT_INFO[x].gift + "’을 [최애]한테서 채우는 구도라, 보고 있으면 괜히 기운이 나요.";
  } else if (iFill) {
    relationKo = "내가 보완";
    headline = "내가 [최애]의 빈칸을 채우는 구조";
    text =
      "[최애] 명식에 " + yKo + " 기운은 " + partner.elementCounts[y] + "개뿐인데, 나는 " + user.elementCounts[y] + "개로 가장 많아요. 내가 가진 ‘" + ELEMENT_INFO[y].gift + "’이 [최애]한테 보탬이 되는 구도예요. 내 응원이 유독 잘 맞는 이유예요.";
  } else if (x === y) {
    tone = "neutral";
    relationKo = "같은 기운이 많음";
    headline = "같은 기운이 넉넉한 구조";
    text = "둘 다 " + xKo + " 기운이 넉넉해요. 같은 데서 신나고 같은 데서 지치는 닮은꼴이라 공감은 빠른데, 둘 다 모자란 기운은 서로 못 채워 줘요.";
  } else {
    tone = "neutral";
    relationKo = "보완 없음";
    headline = "각자 다른 색을 가진 구조";
    text = "내게 넉넉한 건 " + yKo + ", [최애]에게 넉넉한 건 " + xKo + " 기운이에요. 딱 맞게 채워 주는 자리는 아니지만 겹치지도 않아서, 서로 다른 세계를 보여 주는 조합이에요.";
  }
  return {
    key: "element",
    label: "채워 주는 기운",
    method: "두 명식의 다섯 기운(목·화·토·금·수)을 세어, 한쪽에 모자란 기운을 다른 쪽이 갖고 있는지 봐요.",
    pair: { me: topElementsKo(user) + " 많음", partner: topElementsKo(partner) + " 많음" },
    mark: mark(tone),
    relationKo,
    headline,
    text,
    evidenceKo: "오행 " + relationKo + " — 나 " + countsKo(user) + " / 최애 " + countsKo(partner),
  };
}

/** 가장 많은 오행. 개수가 같으면 함께 적는다(한 글자만 적으면 동률을 숨긴다). */
function topElementsKo(p) {
  const order = ["wood", "fire", "earth", "metal", "water"];
  const max = Math.max(...order.map((el) => p.elementCounts[el]));
  return order.filter((el) => p.elementCounts[el] === max).map((el) => ELEMENT_KO[el]).join("·");
}

function countsKo(p) {
  return ["wood", "fire", "earth", "metal", "water"].map((el) => ELEMENT_KO[el] + p.elementCounts[el]).join(" ");
}

function tenGodStep(user, partner) {
  const tenGod = tenGodFromDayMaster(user.day.stem, partner.day.stem);
  if (!tenGod || !TEN_GOD_TITLES[tenGod]) return null;
  return {
    key: "tenGod",
    label: "나에게 [최애]는",
    method: "내 일간을 기준으로 [최애]의 글자가 어떤 자리(십신)에 놓이는지 봐요. 관계에서 상대가 맡는 역할이에요.",
    pair: null,
    mark: null,
    relationKo: tenGod,
    headline: TEN_GOD_TITLES[tenGod],
    text: TEN_GOD_POINTS[tenGod],
    evidenceKo: "내 일간 " + user.day.stem + "이 보는 최애 일간 " + partner.day.stem + " — " + tenGod,
  };
}

function buildRoles(user, partner) {
  const ue = user.dayStemElement;
  const pe = partner.dayStemElement;
  const items = [];

  const yy = user.yinYang + ">" + partner.yinYang;
  const first = {
    "yang>yin": ["나", "양의 글자인 내가 먼저 움직이고, 음의 글자인 [최애]가 받아 주는 그림이에요."],
    "yin>yang": ["[최애]", "양의 글자인 [최애]가 먼저 움직이고, 음의 글자인 내가 받아 주는 그림이에요."],
    "yang>yang": ["둘 다", "둘 다 양의 글자라 서로 먼저 치고 나가요. 말이 겹쳐서 웃음이 터지는 그림이에요."],
    "yin>yin": ["눈치 게임", "둘 다 음의 글자라 서로 기다려요. 먼저 말 건 쪽이 그날의 승자예요."],
  }[yy];
  items.push({
    label: "먼저 말 거는 쪽",
    who: first[0],
    text: first[1],
    evidenceKo: "일간 음양 — 나 " + YIN_YANG_KO[user.yinYang] + " · 최애 " + YIN_YANG_KO[partner.yinYang],
  });

  const rel = stemRelation(user.day.stem, partner.day.stem);
  const stemEvidence = "일간 오행 — 나 " + ELEMENT_KO[ue] + " · 최애 " + ELEMENT_KO[pe];
  if (rel === "hap") {
    items.push({ label: "챙기는 쪽", who: "서로", text: "짝꿍 글자라 누가 먼저랄 것 없이 서로 챙기는 그림이에요.", evidenceKo: stemEvidence });
  } else if (rel === "same") {
    items.push({ label: "챙기는 쪽", who: "번갈아", text: "같은 기운이라 챙기는 것도 번갈아예요. 오늘 내가 사면 내일은 [최애]가 사는 그림.", evidenceKo: stemEvidence });
  } else if (rel === "generate") {
    const iGive = generates(ue, pe);
    items.push({
      label: "챙기는 쪽",
      who: iGive ? "나" : "[최애]",
      text: iGive ? "주는 글자가 내 쪽이라서, 간식도 우산도 내가 먼저 챙기는 그림이에요." : "주는 글자가 [최애] 쪽이라서, 말 안 해도 먼저 챙김받는 그림이에요.",
      evidenceKo: stemEvidence,
    });
  } else {
    const iLead = controls(ue, pe);
    items.push({
      label: "잔소리 담당",
      who: iLead ? "나" : "[최애]",
      text: iLead ? "다잡는 글자가 내 쪽이라서, ‘밥은 먹었어?’부터 나오는 그림이에요." : "다잡는 글자가 [최애] 쪽이라서, 내가 늦잠 자면 한마디 들을 그림이에요.",
      evidenceKo: stemEvidence,
    });
  }

  const diff = ELEMENT_ENERGY[ue] - ELEMENT_ENERGY[pe];
  let mood;
  if (diff > 0) mood = ["나", "뜨는 기운이 내 쪽이라서 분위기는 내가 띄우고, [최애]가 차분히 받쳐 주는 그림이에요."];
  else if (diff < 0) mood = ["[최애]", "뜨는 기운이 [최애] 쪽이라서 분위기는 [최애]가 띄우고, 내가 차분히 받쳐 주는 그림이에요."];
  else if (ELEMENT_ENERGY[ue] > 0) mood = ["둘 다", "둘 다 불붙는 기운이라 브레이크가 없어요. 말려 줄 사람이 필요한 그림이에요."];
  else mood = ["둘 다 차분", "둘 다 차분한 기운이라 조용히 오래가요. 텐션은 낮아도 편안함은 최고인 그림이에요."];
  items.push({ label: "분위기 띄우는 쪽", who: mood[0], text: mood[1], evidenceKo: stemEvidence });

  return items;
}

function buildSummary(steps) {
  const marked = steps.filter((s) => s.mark);
  const tally = { harmony: 0, friction: 0, neutral: 0 };
  for (const s of marked) tally[s.mark.tone] += 1;
  const best = marked.find((s) => s.mark.tone === "harmony");
  const watch = marked.find((s) => s.mark.tone === "friction");
  const h = tally.harmony;
  const fr = tally.friction;
  let headline;
  let text;
  if (h >= 3) {
    headline = "편하게 오래가는 궁합";
    text = "네 자리 중 " + h + "곳이 맞물려요. 애쓰지 않아도 결이 맞는 쪽이라, 볼수록 편해지는 조합이에요.";
  } else if (fr >= 3) {
    headline = "자극이 센 궁합";
    text = "네 자리 중 " + fr + "곳에서 불꽃이 튀어요. 지루할 틈이 없는 대신, 가끔 쉬어 가는 요령이 필요한 조합이에요.";
  } else if (h >= 1 && fr >= 1) {
    headline = "편안함과 자극이 섞인 궁합";
    text = "맞물리는 자리 " + h + "곳, 불꽃 튀는 자리 " + fr + "곳이에요. 편한데 심심하지 않은, 제일 오래 보게 되는 조합이에요.";
  } else if (h >= 1) {
    headline = "잔잔하게 맞는 궁합";
    text = "부딪히는 자리 없이 " + h + "곳이 맞물려요. 큰 파도 없이 천천히 스며드는 조합이에요.";
  } else if (fr >= 1) {
    headline = "다름이 끌리는 궁합";
    text = "불꽃 튀는 자리가 " + fr + "곳 있어요. 나와 다른 점이 눈에 띄어서 자꾸 궁금해지는 조합이에요.";
  } else {
    headline = "담백한 궁합";
    text = "크게 끌어당기는 자리도 부딪히는 자리도 없어요. 부담 없이 오래 지켜보기 좋은 조합이에요.";
  }
  return {
    headline,
    text,
    tally,
    best: best ? withJosa(best.label, ["이", "가"]) + " 제일 잘 맞아요." : null,
    watch: watch ? withJosa(watch.label, ["은", "는"]) + " 서로 다르다는 걸 알아 두면 좋아요." : null,
  };
}

/**
 * @param {import("../types.d.ts").ChemiResult} result
 * @param {(text:string)=>string} fillName [최애] 토큰을 이름으로 바꾸는 함수(조사 교정 포함)
 * @returns {import("../types.d.ts").ChemiReading}
 */
export function buildReading(result, fillName) {
  const user = result.pillars.user;
  const partner = result.pillars.partner;
  const rawSteps = [dayStemStep(user, partner), dayBranchStep(user, partner), zodiacStep(user, partner), elementStep(user, partner), tenGodStep(user, partner)].filter(Boolean);
  const summary = buildSummary(rawSteps);
  const steps = rawSteps.map((s) => ({
    ...s,
    label: fillName(s.label),
    method: fillName(s.method),
    headline: fillName(s.headline),
    text: fillName(s.text),
  }));
  const roles = buildRoles(user, partner).map((r) => ({ ...r, who: fillName(r.who), text: fillName(r.text) }));
  return {
    label: READING_LABELS.title,
    summary: {
      headline: summary.headline,
      text: summary.text,
      tally: summary.tally,
      best: summary.best ? fillName(summary.best) : null,
      watch: summary.watch ? fillName(summary.watch) : null,
    },
    steps,
    roles: { label: READING_LABELS.roles, items: roles },
  };
}
