import {
  YEAR_PHASES,
  ZODIAC_YEAR_PROFILES,
  drawPremiumYearCards,
  getAnnualCardProfile,
  getZodiacProfile,
} from "./tarot-year-data.mjs";
import { getTarotCardByAnyId } from "./tarot-cards.mjs";

function asText(value) {
  return String(value || "").trim();
}

function list(value) {
  return Array.isArray(value) ? value.map(asText).filter(Boolean) : [];
}


function unique(...values) {
  return Array.from(new Set(values.flatMap((value) => (Array.isArray(value) ? value : [value])).map(asText).filter(Boolean)));
}

function monthLabel(month = {}, fallback = "해당 시기") {
  return asText(month.monthLabel) || (month.month ? `${month.month}월` : fallback);
}

function cardCode(month = {}) {
  return asText(month.mainCard?.cardId || month.mainCard?.id || month.cardId).toUpperCase();
}


function cardName(month = {}) {
  return asText(month.mainCard?.nameKo || month.mainCard?.cardNameKo || month.cardName || "올해의 카드");
}

function sentenceCount(value) {
  return asText(value).split(/[.!?。！？]+/u).map((part) => part.trim()).filter(Boolean).length;
}

function uniqueSentences(...values) {
  const seen = new Set();
  const output = [];
  values.flatMap((value) => (Array.isArray(value) ? value : [value])).forEach((value) => {

    const text = asText(value);
    if (!text) return;
    const key = text.replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();
    if (seen.has(key)) return;
    seen.add(key);
    output.push(text);
  });
  return output;
}

function normalizeMonth(month, index) {
  const phase = YEAR_PHASES[index] || YEAR_PHASES[0];

  const source = month && typeof month === "object" ? month : {};
  return {
    ...source,
    month: Number(source.month) || index + 1,
    monthLabel: monthLabel(source, `${index + 1}월`),
    keyword: asText(source.keyword) || phase.keyword || list(source.keywords || source.mainCard?.keywords).slice(0, 3).join(" · ") || "이번 달의 선택 기준",
    direction: asText(source.direction) || (source.orientation === "reversed" ? "역방향" : "정방향"),
    summary: asText(source.summary) || asText(source.overall) || asText(source.flow),
    money: asText(source.money) || asText(source.moneyWork),
    work: asText(source.work) || asText(source.moneyWork),
    relationship: asText(source.relationship) || asText(source.love),
    health: asText(source.health) || asText(source.mind) || asText(source.healthMind),

    caution: asText(source.caution) || asText(source.mainCard?.caution),
    action: asText(source.action) || asText(source.advice),
    phase,
  };
}

function josa(word, withBatchim, withoutBatchim) {
  const text = asText(word);
  const code = text.charCodeAt(text.length - 1);
  const last = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 : 0;
  // '로/으로'는 ㄹ 받침 뒤에서도 '로'다.
  return `${text}${last && !(withBatchim === "으로" && last === 8) ? withBatchim : withoutBatchim}`;
}

// 열두 수호신이 그 달의 카드를 만나는 장면. 바로 선 카드와 거꾸로 선 카드를 나눈다.
const GUARDIAN_MEETS = Object.freeze({
  쥐: ["문이 열리는 소리를 가장 먼저 듣는 쥐가 앞장섭니다. 이 카드가 보낸 기회도 달이 저물기 전에 알아챕니다.", "어두운 길에서도 벽을 더듬어 출구를 찾는 쥐가 곁에 있습니다. 막힌 자리에서 빠져나갈 틈을 먼저 찾아냅니다."],
  소: ["한 걸음씩 밭을 가는 소가 이 카드의 힘을 땅에 심습니다. 이달에 시작한 일은 오래 갑니다.", "묵묵한 소가 엎어진 수레를 천천히 일으킵니다. 서두르지 않는 쪽이 먼저 길을 되찾습니다."],
  호랑이: ["숲을 여는 호랑이가 이 카드의 등을 밉니다. 망설이던 한 걸음이 이달에 판을 바꿉니다.", "웅크린 호랑이가 뛰기 전의 숨을 고릅니다. 힘을 아끼는 쪽이 다음 싸움을 가져갑니다."],
  토끼: ["귀가 밝은 토끼가 사람의 작은 숨소리까지 듣습니다. 부드러운 한마디가 이달의 길을 냅니다.", "놀란 토끼가 굴 앞에서 멈춰 섰습니다. 누구의 눈치도 보지 않는 하루가 당신을 되돌려 놓습니다."],
  용: ["구름을 부르는 용이 이 카드를 하늘로 들어 올립니다. 크게 그린 그림이 이달에 이름을 얻습니다.", "물속의 용이 비늘을 고칩니다. 큰소리를 줄이고 빠진 준비를 채우는 쪽이 이깁니다."],
  뱀: ["허물을 벗는 뱀이 숨은 뜻을 먼저 읽습니다. 이달에는 말보다 눈빛이 답을 알려 줍니다.", "똬리를 튼 뱀이 같은 자리를 맴돕니다. 의심을 사실 하나로 바꾸는 순간 길이 풀립니다."],
  말: ["들판을 달리는 말이 이 카드를 멀리 싣고 갑니다. 낯선 곳에서 반가운 소식이 옵니다.", "고삐 풀린 말이 길을 벗어났습니다. 멈춰 서서 갈 곳을 다시 정하면 잃은 시간이 돌아옵니다."],
  양: ["무리를 품는 양이 이 카드의 날을 부드럽게 감쌉니다. 오래된 서운함이 이달에 풀립니다.", "비를 맞은 양이 쉴 곳을 찾습니다. 참아 온 말을 꺼내는 일이 가장 빠른 회복입니다."],
  원숭이: ["나무를 건너는 원숭이가 남들이 못 본 길을 짚습니다. 엉뚱한 생각 하나가 이달의 열쇠가 됩니다.", "가지를 너무 많이 쥔 원숭이가 발을 헛디딥니다. 하나만 남기고 놓으면 손이 다시 자유로워집니다."],
  닭: ["새벽을 부르는 닭이 이 카드에 빛을 비춥니다. 오래 다듬은 것이 이달에 사람들 눈에 듭니다.", "홰에서 내려오지 못한 닭이 깃만 고르고 있습니다. 덜 다듬은 채로 내보이는 용기가 새벽을 부릅니다."],
  개: ["문을 지키는 개가 이 카드 곁에 앉았습니다. 이달에 한 약속은 끝까지 당신 편에 섭니다.", "혼자 문을 지키던 개가 지쳤습니다. 짐 하나를 내려놓아야 곁의 사람이 들어옵니다."],
  돼지: ["곳간을 채우는 돼지가 이 카드의 열매를 거둡니다. 한 해 동안 뿌린 것이 손에 잡힙니다.", "곳간 문을 잊은 돼지가 잠들었습니다. 넘칠 때 나누고 닫을 때 닫는 손이 복을 지킵니다."],
});

// 카드가 사람으로 올 때의 얼굴. 바로 선 달에서만 귀인으로 읽는다.
const NOBLE_FACES = Object.freeze({
  M00: "겁 없이 먼저 웃어 주는 사람", M01: "말 한마디로 일을 굴러가게 하는 사람", M02: "말수가 적고 비밀을 지키는 사람", M03: "밥부터 챙겨 주는 넉넉한 사람",
  M04: "책임을 먼저 지는 윗사람", M05: "가르치기를 좋아하는 스승 같은 사람", M06: "마음을 숨기지 않고 먼저 고백하는 사람", M07: "목적지를 정하고 바로 출발하는 사람",
  M08: "화를 내지 않고 끝까지 들어 주는 사람", M09: "혼자 오래 공부한 사람", M10: "뜻밖의 자리에서 다시 만난 사람", M11: "셈이 바르고 편들지 않는 사람",
  M12: "먼저 양보하고도 내색하지 않는 사람", M13: "한 번 크게 바뀐 뒤 단단해진 사람", M14: "사이에 서서 말을 부드럽게 옮겨 주는 사람", M15: "당신의 욕심을 솔직하게 짚어 주는 사람",
  M16: "듣기 싫은 진실을 먼저 말해 주는 사람", M17: "당신의 꿈을 비웃지 않는 사람", M18: "예민하고 꿈 이야기를 자주 하는 사람", M19: "들어서면 자리가 환해지는 사람",
  M20: "오래전에 연락이 끊겼다 돌아온 사람", M21: "먼 곳을 다녀온 사람",
});

// 분야마다 먼저 보는 카드. 그 카드가 바로 선 달을 그 분야의 문이 열리는 달로 읽는다.
const DOMAIN_CARDS = Object.freeze({
  money: ["M03", "M04", "M10", "M21", "M19", "M14", "M01"],
  career: ["M01", "M07", "M04", "M21", "M11", "M05", "M19"],
  love: ["M06", "M17", "M03", "M19", "M14", "M02"],
  relationship: ["M14", "M11", "M05", "M20", "M06", "M03"],
  health: ["M08", "M19", "M14", "M17", "M03"],
  family: ["M03", "M04", "M14", "M10", "M19", "M06"],
  growth: ["M09", "M02", "M05", "M01", "M08", "M21"],
});

// 바로 서도 무거운 카드. 들뜬 장면이나 "크게 웃을 달"에 올리지 않는다.
const HEAVY_CARDS = Object.freeze(["M12", "M13", "M15", "M16", "M18"]);

const QUARTERS = Object.freeze([
  { name: "봄을 여는 1월부터 3월", reads: ["문이 활짝 열려 있습니다. 미뤄 둔 일은 이때 첫 삽을 뜨세요.", "문이 거의 다 열렸습니다. 거꾸로 선 한 달만 건너뛰고 나아가세요.", "문턱이 높습니다. 바로 선 한 달에 힘을 모으고 나머지는 준비에 쓰세요.", "문이 안에서 잠겨 있습니다. 석 달은 묵은 일을 정리하는 데 온전히 쓰세요."] },
  { name: "꽃이 지고 잎이 짙어지는 4월부터 6월", reads: ["뿌린 씨앗이 한꺼번에 고개를 듭니다. 손이 모자랄 만큼 일이 들어옵니다.", "순조롭게 자라다 한 번 바람을 맞습니다. 거꾸로 선 달에는 새 약속을 잡지 마세요.", "자라는 속도보다 뿌리가 중요한 때입니다. 바로 선 달 하나에 승부를 거세요.", "가지를 쳐야 열매가 큽니다. 석 달 동안 맡은 일의 절반을 덜어 내세요."] },
  { name: "볕이 뜨거운 7월부터 9월", reads: ["햇볕이 온전히 당신 쪽으로 듭니다. 이름을 걸고 앞에 나서세요.", "볕이 좋습니다. 거꾸로 선 한 달은 쉬어야 할 그늘입니다.", "더위에 쉽게 지칩니다. 바로 선 달에만 밖으로 나가고 나머지는 안을 돌보세요.", "볕이 너무 강합니다. 석 달은 지키는 것이 곧 버는 것입니다."] },
  { name: "거두는 10월부터 12월", reads: ["곳간이 가득 찹니다. 받은 것을 숫자와 이름으로 남겨 두세요.", "거둘 것이 많습니다. 거꾸로 선 달에는 도장을 찍지 마세요.", "거둘 것과 버릴 것이 섞여 있습니다. 바로 선 달에 마무리를 몰아 두세요.", "빈 곳간을 고치는 때입니다. 올해의 빚과 미룬 말을 모두 털어 내세요."] },
]);

function isReversed(month) {
  return month.orientation === "reversed";
}

function richText(rich, field) {
  return list(rich?.[field]).at(-1) || "";
}

// 한 달의 글. 카드 풀이와 그 달의 결을 한 번씩만 말한다.
function buildMonthlyReading(sourceMonth, index) {
  const month = normalizeMonth(sourceMonth, index);
  const orientation = isReversed(month) ? "reversed" : "upright";
  const code = cardCode(month);
  const card = getAnnualCardProfile(code, orientation);
  const rich = getTarotCardByAnyId(code)?.[orientation] || {};
  const name = asText(month.mainCard?.nameKo) || card.nameKo;
  const zodiac = getZodiacProfile(asText(month.zodiacAnimal) || ZODIAC_YEAR_PROFILES[index]?.animal);
  const { phase } = month;
  const meets = (GUARDIAN_MEETS[zodiac.animal] || GUARDIAN_MEETS.쥐)[orientation === "reversed" || HEAVY_CARDS.includes(code) ? 1 : 0];
  const combination = {
    type: asText(month.zodiacTarotDynamic) || "조율",
    title: `${josa(zodiac.animal, "이", "가")} 지키는 ${index + 1}월, ${name}.`,
    summary: meets,
    advice: "",
  };
  const summary = uniqueSentences(list(rich.core)).join(" ") || card.annualTheme;
  const flow = uniqueSentences(phase.flow).join(" ");
  const money = uniqueSentences(richText(rich, "money") || card.money, phase.money).join(" ");
  const work = uniqueSentences(richText(rich, "career") || card.career, phase.work).join(" ");
  const love = richText(rich, "love") || card.love;
  const relationship = uniqueSentences(love, phase.relationship).join(" ");
  const health = uniqueSentences(phase.health).join(" ");
  const caution = uniqueSentences(richText(rich, "caution") || card.shadow, phase.caution).join(" ");
  const advice = richText(rich, "advice") || card.annualAdvice;
  const action = `이렇게 하면 도움이 됩니다. ${phase.action}`;
  return {
    ...month,
    month: index + 1,
    phase: phase.phase,
    phaseKeyword: phase.keyword,
    orientation,
    direction: orientation === "reversed" ? "역방향" : "정방향",
    zodiacAnimal: zodiac.animal,
    zodiacSymbol: asText(month.zodiacSymbol) || zodiac.symbol,
    zodiacTheme: zodiac.symbol,
    zodiacProfile: zodiac,
    zodiacTarotDynamic: combination.type,
    cardReading: card,
    combinationReading: combination,
    zodiacReading: meets,
    triadReading: "",
    summary,
    overall: `${index + 1}월에는 ${name} 카드가 ${orientation === "reversed" ? "거꾸로" : "바로"} 섰습니다. ${summary}`,
    flow,
    money,
    moneyWork: `${money} ${work}`,
    work,
    love,
    relationship,
    health,
    healthMind: health,
    caution,
    action,
    advice,
    opportunity: card.light,
    exam: work,
    mainCard: {
      ...(month.mainCard || {}),
      cardId: code,
      nameKo: name,
      nameEn: asText(month.mainCard?.nameEn) || card.nameEn,
      orientation,
      keywords: unique(month.mainCard?.keywords, card.keywords, phase.keyword).slice(0, 6),
      questionSpecificMeaning: summary,
      annualTheme: card.annualTheme,
      annualAdvice: card.annualAdvice,
      money: card.money,
      career: card.career,
      love: card.love,
      health: card.health,
      caution: card.shadow,
      advice: card.annualAdvice,
    },
  };
}

function pickMonth(months, previousMonth, predicate) {
  const number = Number(previousMonth?.month);
  return months.find((month) => month.month === number) || months.find(predicate) || months[0] || {};
}

// "3월의 여황제" — 달과 카드를 함께 부른다.
function nameMonth(month) {
  return `${month.month}월의 ${cardName(month)}`;
}

function buildAnnualSummary(months, previous = {}) {
  const main = pickMonth(months, previous.bestMonth, (month) => !isReversed(month));
  // 거꾸로 선 달이 있으면 그 가운데서 고른다. 그래야 "거꾸로 선 달"과 "조심할 달"이 어긋나지 않는다.
  const others = months.filter((month) => month !== main);
  const turned = others.filter(isReversed);
  const careful = pickMonth(turned.length ? turned : others, previous.cautionMonth, (month) => HEAVY_CARDS.includes(cardCode(month)));
  const card = main.cardReading;
  const reversed = months.filter(isReversed);
  const majors = months.filter((month) => /^M\d/.test(cardCode(month)));
  const keywords = unique(card.keywords, careful.mainCard?.keywords?.[0]).slice(0, 3);
  const firstHalf = reversed.filter((month) => month.month <= 6).length;
  const secondHalf = reversed.length - firstHalf;
  const balance = !reversed.length
    ? "열두 장이 모두 바로 섰습니다. 막아서는 손이 없는 해이니 미뤄 둔 이름을 올해 꺼내세요."
    : `열두 장 가운데 ${12 - reversed.length}장이 바로 서고 ${reversed.length}장이 거꾸로 섰습니다. ${firstHalf === secondHalf
      ? "오르막과 내리막이 상반기와 하반기에 고르게 놓였습니다. 한 해를 같은 걸음으로 걸으세요."
      : reversed.length === 1
        ? `고비는 ${reversed[0].month}월 한 번뿐이니, 그달만 천천히 건너면 나머지 길은 곧습니다.`
      : firstHalf > secondHalf
        ? "거꾸로 선 카드가 상반기에 몰려 있으니, 고비를 먼저 넘고 하반기에 길이 넓어집니다."
        : "거꾸로 선 카드가 하반기에 몰려 있으니, 상반기에 넉넉히 뿌리고 하반기에는 지키세요."}`;
  return {
    ...previous,
    zodiacAnimal: main.zodiacAnimal,
    zodiacAnimals: months.map((month) => month.zodiacAnimal),
    mainCard: { cardId: cardCode(main), nameKo: cardName(main), nameEn: main.mainCard.nameEn, orientation: main.orientation, keywords: card.keywords },
    keywords,
    topKeywords: keywords,
    oneLineMessage: `올해의 열쇠는 ${josa(nameMonth(main), "이", "가")} 쥐고 있습니다.`,
    coreAdvice: `${main.month}월에 가장 큰 결정을 두고, ${careful.month}월에는 새 약속을 줄이세요.`,
    overallMood: `${josa(cardName(main), "이", "가")} 앞장서고 ${josa(cardName(careful), "이", "가")} 발밑을 살피는 해입니다.`,
    summary: balance,
    // 이전 글자리는 비운다. 같은 말을 두 번 싣지 않기 위해서다.
    overallFlow: "",
    annualAdvice: "",
    dominantSuit: majors.length === months.length ? "메이저 아르카나 — 삶의 큰 길을 다루는 카드" : previous.dominantSuit,
    reversedCount: reversed.length,
    bestMonth: main,
    cautionMonth: careful,
  };
}

// 열두 줄의 한 해. 카드가 바뀌면 줄도 바뀐다.
function buildYearNarrative(months) {
  return months.map((month) => {
    const theme = asText(month.cardReading?.annualTheme).replace(/(?:하는|되는|가는|만드는)?\s*해$/u, (tail) => tail.replace("해", "달"));
    const scene = /달$/u.test(theme) ? `${theme}입니다.` : `${josa(theme, "이", "가")} 찾아오는 달입니다.`;
    return `${cardName(month)}${isReversed(month) ? "(역방향)" : ""} — ${scene}`;
  });
}

function pickDomainMonth(months, domain, skip) {
  const open = months.filter((month) => !isReversed(month) && !skip.includes(month));
  for (const code of DOMAIN_CARDS[domain]) {
    const found = open.find((month) => cardCode(month) === code);
    if (found) return found;
  }
  return open[0] || months.find((month) => !skip.includes(month)) || months[0];
}

function buildCategoryReadings(months, annualSummary) {
  const main = annualSummary.bestMonth;
  const reversed = months.filter(isReversed);
  const open = months.filter((month) => !isReversed(month));
  const bright = open.filter((month) => !HEAVY_CARDS.includes(cardCode(month)));
  const careful = annualSummary.cautionMonth;
  const at = (domain, skip = [main]) => pickDomainMonth(months, domain, skip);
  const names = (items) => items.map(nameMonth).join(", ");
  const money = at("money");
  const career = at("career", [main, money]);
  const love = at("love", [main, money, career]);
  const relationship = at("relationship", [main, money, career, love]);
  const health = at("health");
  const family = at("family");
  const growth = at("growth");
  const tired = reversed[0] || careful;
  const nobles = open.filter((month) => NOBLE_FACES[cardCode(month)]).slice(0, 2);
  const flips = months.filter((month, index) => index && isReversed(month) !== isReversed(months[index - 1]));
  const keywordsOf = (month) => list(month.cardReading?.keywords).slice(0, 2).join("·");
  const category = (title, keyword, reading, caution, action) => ({ title, keyword, reading, caution, action });
  return {
    money: category("금전운", `${money.month}월에 열리는 돈길`, `돈의 문이 가장 크게 열리는 달은 ${money.month}월입니다. ${josa(cardName(money), "이", "가")} 그 문 앞에 섰습니다. ${money.cardReading.money}`,
      `${careful.month}월에는 빌려주는 돈과 한 번에 나가는 돈을 멈추세요.`, "꼭 나갈 돈을 먼저 떼어 두면 도움이 됩니다. 매달 첫날 통장 두 개로 나누세요."),
    career: category("일·사업운", `${career.month}월에 불리는 이름`, `일에서 당신의 이름이 불리는 달은 ${career.month}월, 자리를 내주는 카드는 ${cardName(career)}입니다. ${career.cardReading.career}`,
      `${tired.month}월에 들어온 일은 조건을 글로 받은 뒤에 맡으세요.`, `보여 줄 것이 손에 있으면 도움이 됩니다. ${career.month}월이 오기 전에 결과물 하나를 완성하세요.`),
    love: category("연애운", `${love.month}월에 움직이는 마음`, `마음이 먼저 움직이는 달은 ${love.month}월입니다. ${cardName(love)} 카드가 두 사람 사이에 놓였습니다. ${love.cardReading.love}`,
      "상대의 답이 늦을 때 혼자 이야기를 끝까지 쓰지 마세요.", "먼저 웃고 먼저 부르면 도움이 됩니다. 좋아하는 까닭 하나를 꾸미지 말고 짧게 말하세요."),
    relationship: category("인간관계운", `${relationship.month}월에 남는 사람`, `오래 남을 사람은 ${relationship.month}월에 가려집니다. ${relationship.cardReading.relationship}`,
      "모두에게 좋은 사람이 되려는 마음이 올해 가장 큰 짐입니다.", "만남의 순서를 바꾸면 도움이 됩니다. 만나고 나서 기운이 나는 세 사람부터 약속을 잡으세요."),
    health: category("건강·컨디션", `${health.month}월의 기운, ${tired.month}월의 쉼`, `몸이 가장 가볍게 움직이는 달은 ${health.month}월이고, 먼저 쉬어 가야 할 달은 ${tired.month}월입니다. ${health.cardReading.health}`,
      "아픈 곳이 오래 가면 카드보다 병원이 먼저입니다.", `쉴 날을 일보다 먼저 정해 두면 도움이 됩니다. ${tired.month}월 달력에 쉬는 날부터 표시하세요.`),
    family: category("가족·생활운", `${family.month}월에 바뀌는 집안 공기`, `집안의 공기가 바뀌는 달은 ${family.month}월입니다. ${cardName(family)} 카드의 ${keywordsOf(family)}의 기운이 온 집안에 번집니다. 오래 하지 못한 이야기를 꺼내기에 이만한 달이 없습니다.`,
      "집안일을 혼자 맡으면서 알아주기를 기다리지 마세요.", "집안일을 나누면 도움이 됩니다. 식구에게 맡길 일 하나를 골라 오늘 말로 부탁하세요."),
    growth: category("공부·성장운", `${growth.month}월에 트이는 눈`, `배우는 눈이 트이는 달은 ${growth.month}월입니다. ${cardName(growth)} 카드의 ${josa(keywordsOf(growth), "이", "가")} 당신의 공부가 됩니다. 그달에 붙든 것은 해가 바뀌어도 몸에 남습니다.`,
      "새 책과 새 수업을 늘리는 일로 공부를 대신하지 마세요.", "양보다 시각을 정하면 도움이 됩니다. 하루 이십 분, 같은 시각에 같은 것을 익히세요."),
    noblePerson: category("귀인운", nobles.length ? `${nobles.map((month) => `${month.month}월`).join("과 ")}에 오는 사람` : "먼저 손 내미는 사람",
      nobles.length ? nobles.map((month) => `${month.month}월의 귀인은 ${NOBLE_FACES[cardCode(month)]}입니다.`).join(" ") + " 그 사람은 큰 도움이 아니라 작은 소개 한 번으로 길을 열어 줍니다." : "올해의 귀인은 기다리는 사람이 아니라 당신이 먼저 찾아간 사람입니다.",
      "도움을 받고도 고맙다는 말을 미루면 인연이 거기서 멈춥니다.", "부탁이 또렷하면 도움이 됩니다. 무엇을 언제까지 해 주면 좋은지 한 문장으로 말하세요."),
    caution: category("주의해야 할 선택", reversed.length ? `거꾸로 선 ${reversed.length}장` : "지나친 자신감",
      reversed.length ? `거꾸로 선 카드는 ${names(reversed)}입니다. 힘이 안으로 접힌 달이라 서두른 약속이 가장 먼저 틀어집니다.` : "거꾸로 선 카드가 한 장도 없습니다. 막힘이 없는 해일수록 살피지 않은 구석에서 발이 걸립니다.",
      "화가 난 날과 들뜬 날에는 서명하지 마세요.", "하룻밤을 사이에 두면 도움이 됩니다. 큰 결정은 다음 날 아침에 다시 읽고 답하세요."),
    opportunity: category("올해의 기회", "바로 선 카드의 달", `가장 크게 웃을 달은 ${names(dedupe([main, ...bright]).slice(0, 3))}입니다. 준비된 사람에게만 보이는 문이 이때 열립니다.`,
      "좋은 소식 하나에 모든 것을 걸지 마세요.", "제안을 글로 옮겨 보면 도움이 됩니다. 좋은 점 하나와 걸리는 점 하나를 나란히 적고 답하세요."),
    turningPoint: category("올해의 전환점", "바람이 바뀌는 달", flips.length ? `바람의 방향이 바뀌는 달은 ${flips.map((month) => `${month.month}월`).join(", ")}입니다. 앞달의 방식이 그대로 통하지 않으니 첫 주에 계획을 다시 펴세요.` : "한 해 내내 같은 바람이 붑니다. 바뀌는 때를 기다리지 말고 당신이 먼저 방향을 정하세요.",
      "달라진 흐름을 인정하지 않고 같은 말을 되풀이하지 마세요.", "새로 시작하기 전에 하나를 비우면 도움이 됩니다. 바람이 바뀌는 달의 첫날, 그만둘 일 하나를 정하세요."),
    luckyAction: category("올해의 행운 행동", `${cardName(main)}의 손짓`, `${cardName(main)} 카드는 올해 당신에게 ${keywordsOf(main)}의 자세를 건넵니다. 책상 위나 지갑 속에 이 카드의 그림을 두고 흔들리는 날 꺼내 보세요.`,
      "행운을 부르는 행동을 열 가지로 늘리지 마세요.", "하나를 오래 지키면 도움이 됩니다. 아래 행동 가운데 하나만 골라 석 달 동안 이어 가세요."),
  };
}

function dedupe(items) {
  return Array.from(new Set(items));
}

function buildLegacyCategoryReading(categoryReadings) {
  return {
    money: categoryReadings.money.reading,
    career: categoryReadings.career.reading,
    love: categoryReadings.love.reading,
    health: categoryReadings.health.reading,
    family: categoryReadings.family.reading,
    growth: categoryReadings.growth.reading,
    noblePerson: categoryReadings.noblePerson.reading,
    caution: categoryReadings.caution.reading,
  };
}

const TURNING_STEPS = Object.freeze([
  { index: 2, title: "첫 번째 문턱", advice: "석 달 동안 해 본 것 가운데 하나만 남기면 도움이 됩니다. 나머지는 이번 주에 접으세요." },
  { index: 5, title: "한 해의 허리", advice: "상반기에 가장 자주 만난 사람과 마주 앉으면 도움이 됩니다. 하반기에 함께할 약속을 새로 정하세요." },
  { index: 8, title: "마지막 고갯길", advice: "올해 안에 끝낼 일을 하나로 줄이면 도움이 됩니다. 마감 날짜를 사람들 앞에서 말하세요." },
]);

function buildTurningPoints(months) {
  return TURNING_STEPS.map(({ index, title, advice }) => {
    const month = months[index];
    const rich = getTarotCardByAnyId(cardCode(month))?.[month.orientation] || {};
    const future = richText(rich, "future").replace(/^(?:가까운 (?:미래|흐름)(?:에는|에|의)?|머지않아)\s*/u, "");
    return { period: `${title} · ${month.month}월`, meaning: `${josa(cardName(month), "이", "가")} 길목에 섰습니다. ${future || month.cardReading.light}`, advice };
  });
}

function keywordOf(month) {
  return list(month.cardReading?.keywords)[0] || month.phaseKeyword;
}

// 앞달·이달·다음 달의 카드를 한 줄로 잇는다.
function linkMonths(months) {
  const heavy = (month) => HEAVY_CARDS.includes(cardCode(month));
  return months.map((month, index) => {
    const previous = months[index - 1];
    const next = months[index + 1];
    const down = isReversed(month);
    const from = !previous
      ? `한 해의 첫 장입니다. ${josa(cardName(month), "이", "가")} ${down ? "거꾸로 서서, 시작하기 전에 묵은 일부터 치우라고 이릅니다." : "바로 서서 올해의 문을 엽니다."}`
      : isReversed(previous) === down
        ? down
          ? `${nameMonth(previous)} 카드에 이어 또 거꾸로 섰습니다. ${josa(keywordOf(previous), "이", "가")} 풀리지 않은 채 넘어왔으니, 그것부터 매듭지으세요.`
          : heavy(month)
            ? `${nameMonth(previous)} 카드가 지나간 자리에서, 이달은 ${josa(keywordOf(month), "을", "를")} 정면으로 묻습니다.`
            : heavy(previous)
              ? `${nameMonth(previous)} 카드에서 겪은 ${josa(keywordOf(previous), "을", "를")} 딛고, 이달에는 ${josa(keywordOf(month), "이", "가")} 일어섭니다.`
              : `${nameMonth(previous)} 카드에서 얻은 ${keywordOf(previous)} 위에 이달의 ${josa(keywordOf(month), "이", "가")} 쌓입니다.`
        : down
          ? `${nameMonth(previous)} 카드가 벌여 놓은 일을 이달에 거두어 정리합니다.`
          : `${nameMonth(previous)} 카드에서 막혔던 일이 이달에 풀립니다.`;
    const to = !next
      ? "이 카드가 올해의 마지막 문을 닫습니다. 끝낸 일의 이름을 소리 내어 불러 주세요."
      : isReversed(next) === down
        ? ""
        : `다음 달에는 ${josa(cardName(next), "이", "가")} ${down ? "바로 서니, 이달만 건너면 길이 열립니다." : "거꾸로 서니, 큰일은 이달 안에 매듭지으세요."}`;
    return { ...month, triadReading: `${from} ${to}`.trim() };
  });
}

function buildPremiumYearReading({ reading = {}, year } = {}) {
  const rawMonths = Array.isArray(reading.monthlyReadings) ? reading.monthlyReadings.slice(0, 12) : [];
  const months = linkMonths(Array.from({ length: 12 }, (_, index) => buildMonthlyReading(rawMonths[index] || {}, index)));
  const annualSummary = buildAnnualSummary(months, reading.annualSummary && typeof reading.annualSummary === "object" ? reading.annualSummary : {});
  const main = annualSummary.bestMonth;
  const careful = annualSummary.cautionMonth;
  const card = main.cardReading;
  const zodiac = main.zodiacProfile;
  const categoryReadings = buildCategoryReadings(months, annualSummary);
  const yearNarrative = buildYearNarrative(months);
  const turningPoints = buildTurningPoints(months);
  // 행동은 열쇠 카드를 뺀 다른 달의 카드에서 고른다(열쇠 카드의 행동은 핵심 카드 장에 있다).
  // 거꾸로 선 카드의 행동은 그달의 "밝은 면"에 이미 실려 있어, 모자랄 때만 쓴다.
  const majors = months.filter((month) => month !== main && /^M\d/.test(cardCode(month)));
  const steady = majors.filter((month) => !isReversed(month));
  const luckyActions = (steady.length >= 3 ? steady : majors).slice(0, 5)
    .map((month) => `${month.month}월, ${josa(cardName(month), "이", "가")} 건네는 행동: ${month.cardReading.annualAdvice}`);
  if (luckyActions.length < 3) luckyActions.push(...months.slice(0, 5).map((month) => `${month.month}월: ${month.advice}`));
  const quarterFlow = QUARTERS.map((quarter, index) => `${josa(quarter.name, "은", "는")} ${quarter.reads[months.slice(index * 3, index * 3 + 3).filter(isReversed).length]}`).join(" ");
  const finalMessage = {
    oneLine: `${zodiac.animal}의 달에 받은 ${cardName(main)} 카드를 잊지 마세요. 한 해가 끝날 때 당신은 이 카드의 얼굴을 닮아 있습니다.`,
    attitude: "열두 달을 다 잘하려 하지 말고, 바로 선 달에 나아가고 거꾸로 선 달에 고치세요.",
    opportunity: `${main.month}월에 들어오는 제안은 하루 안에 답하세요. 올해 가장 좋은 바람이 그때 붑니다.`,
    release: `${careful.month}월이 오기 전에 '나중에 하자'는 말을 하나 버리세요.`,
    zodiacMessage: `열두 수호신이 차례로 문을 지킵니다. 당신이 할 일은 그 문을 제때 두드리는 것입니다.`,
    text: `카드는 이미 놓였고, 이제 움직이는 것은 당신의 손입니다. ${main.month}월의 문을 놓치지 말고, ${careful.month}월에는 등불을 켜고 천천히 건너세요.`,
  };
  return {
    ...reading,
    title: reading.title,
    summary: annualSummary.summary,
    // 엔진의 카드 조합 문구는 열두 달 풀이와 같은 말을 되풀이해 싣지 않는다.
    combinations: [],
    combinationReading: "",
    monthlyReadings: months,
    cardSections: months.map((month) => ({ positionLabel: `${month.monthLabel} · ${month.zodiacAnimal}`, cardName: cardName(month), orientation: month.orientation, orientationLabel: month.direction, summary: month.overall, advice: month.advice })),
    schemaVersion: "tarot-year-v3",
    year: Number(year) || new Date().getFullYear(),
    annualSummary,
    mainCardReading: {
      ...card,
      yearAppearance: card.premiumText,
      brightSide: card.light,
      shadowSide: card.shadow,
      moneyMeaning: card.money,
      careerMeaning: card.career,
      relationshipMeaning: `${card.love} ${card.relationship}`,
      healthMeaning: card.health,
      bestUse: `이렇게 하면 도움이 됩니다. ${card.annualAdvice}`,
      avoidAttitude: card.avoid,
      combinationReading: {
        type: main.zodiacTarotDynamic,
        title: main.combinationReading.title.replace(/\.$/u, ""),
        summary: `${josa(zodiac.animal, "은", "는")} ${josa(zodiac.symbol, "을", "를")} 지닌 수호신입니다. ${josa(cardName(main), "과", "와")} 만나면 ${zodiac.strength}이 올해 당신의 무기가 됩니다.`,
        advice: `${main.month}월 첫날, 그달에 이룰 일 하나를 종이에 적어 눈에 보이는 곳에 두세요.`,
      },
    },
    zodiacProfiles: ZODIAC_YEAR_PROFILES,
    zodiacGuardians: months.map((month) => ({ month: month.month, animal: month.zodiacAnimal, symbol: month.zodiacSymbol, theme: month.zodiacTheme })),
    yearNarrative,
    yearTheme: {
      ...(reading.yearTheme || {}),
      mainCard: annualSummary.mainCard,
      keyword: annualSummary.keywords.join(" · "),
      summary: `${annualSummary.oneLineMessage} ${annualSummary.coreAdvice}`,
      light: card.light,
      shadow: card.shadow,
      advice: annualSummary.coreAdvice,
      luckyAction: zodiac.luckyAction,
    },
    annualOverview: {
      ...(reading.annualOverview || {}),
      summary: annualSummary.summary,
      overallFlow: quarterFlow,
      strongestEnergy: annualSummary.overallMood,
      recurringTheme: `${josa(annualSummary.keywords.join(", "), "이", "가")} 올해 여러 얼굴로 되돌아옵니다.`,
      cautionPattern: `${josa(nameMonth(careful), "은", "는")} 올해 가장 조용히 건너야 할 자리입니다. 그달의 다툼은 먼저 멈추는 쪽이 이깁니다.`,
      openingPattern: `올해의 운은 기다리는 곳이 아니라 약속을 지킨 곳에서 열립니다. ${josa(cardName(main), "이", "가")} 그 약속을 지켜봅니다.`,
      stance: "한 달에 한 번 이 카드를 다시 펴 보면 도움이 됩니다. 그달의 줄 하나만 골라 따르세요.",
    },
    categoryReadings,
    categoryReading: buildLegacyCategoryReading(categoryReadings),
    turningPoints,
    luckyActions,
    finalMessage,
    finalAdvice: finalMessage.text,
    premiumQuality: {
      monthlyCount: months.length,
      categoryCount: Object.keys(categoryReadings).length,
      zodiacProfileCount: ZODIAC_YEAR_PROFILES.length,
      turningPointCount: turningPoints.length,
      luckyActionCount: luckyActions.length,
      sentenceCount: yearNarrative.reduce((total, line) => total + sentenceCount(line), 0),
    },
  };
}

function validatePremiumYearReading(reading = {}) {

  const months = Array.isArray(reading.monthlyReadings) ? reading.monthlyReadings : [];
  const categories = reading.categoryReadings && typeof reading.categoryReadings === "object"
    ? reading.categoryReadings
    : reading.categoryReading && typeof reading.categoryReading === "object" ? reading.categoryReading : {};
  const isLegacyV2 = reading.schemaVersion === "tarot-year-v2" || !reading.categoryReadings;
  const requiredCategories = isLegacyV2
    ? ["money", "career", "love", "health", "family", "growth", "noblePerson", "caution"]
    : ["money", "career", "love", "relationship", "health", "family", "growth", "noblePerson", "caution", "opportunity", "turningPoint", "luckyAction"];
  const missingCategories = requiredCategories.filter((key) => !categories[key]);
  const monthlyFailures = months.flatMap((month, index) => {
    const failures = [];
    const monthlyField = (field) => ({

      money: month?.money || month?.moneyWork,
      work: month?.work || month?.moneyWork,
      health: month?.health || month?.healthMind,
      action: month?.action || month?.advice,
    }[field] || month?.[field]);
    ["flow", "money", "work", "relationship", "health", "caution", "action"].forEach((field) => {
      if (!asText(monthlyField(field))) failures.push(`month_${index + 1}_${field}_missing`);
    });
    if (!isLegacyV2 && sentenceCount(month?.flow) < 2) failures.push(`month_${index + 1}_flow_short`);
    return failures;
  });
  return {

    ok: months.length === 12
      && missingCategories.length === 0
      && Array.isArray(reading.turningPoints)
      && reading.turningPoints.length >= 3
      && (!reading.schemaVersion || reading.schemaVersion === "tarot-year-v2" || reading.schemaVersion === "tarot-year-v3"),
    monthlyCount: months.length,
    categoryCount: Object.keys(categories).length,
    missingCategories,
    monthlyFailures,
    missing: [
      !reading.annualSummary?.mainCard?.nameKo && "annualSummary.mainCard",
      !asText(reading.annualSummary?.oneLineMessage || reading.annualSummary?.summary) && "annualSummary.summary",

      !asText(reading.annualOverview?.summary) && "annualOverview.summary",
      !asText(reading.finalMessage?.text || reading.finalAdvice) && "finalMessage.text",
    ].filter(Boolean),
  };
}

export {
  buildPremiumYearReading,
  validatePremiumYearReading,
  drawPremiumYearCards,
  ZODIAC_YEAR_PROFILES,
};

