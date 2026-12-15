import { GRAHA_KO, GRAHA_KEYWORDS, SIGN_LORDS, SIGNS_KO, signIndex, houseFromReference, nakshatraInfo } from "./vedic-derived-calculations.js";
import { getNakshatraAttributes, getPadaDetail } from "../../constants/nakshatra-attributes.js";

const WORK = {
  Sun: ["판단 기준을 세우고 책임지는 일", "권한과 책임이 함께 주어지는 환경", "모든 결정을 혼자 떠안지 않는 것"],
  Moon: ["사람의 필요를 살피고 경험을 다듬는 일", "꾸준히 반응을 듣고 개선할 수 있는 환경", "타인의 기분과 내 책임을 구분하는 것"],
  Mars: ["문제를 해결하고 실행으로 옮기는 일", "목표와 피드백이 분명한 환경", "속도보다 확인이 필요한 순간을 정하는 것"],
  Mercury: ["정보를 정리하고 말과 글로 연결하는 일", "배움과 교류가 이어지는 환경", "선택지를 늘리기 전에 완료 기준을 세우는 것"],
  Jupiter: ["지식과 경험을 길잡이로 바꾸는 일", "장기적인 성장과 신뢰를 존중하는 환경", "좋은 전망을 작은 실험으로 확인하는 것"],
  Venus: ["감각과 관계를 구체적인 가치로 만드는 일", "품질과 협업을 함께 인정하는 환경", "좋은 관계를 위해 조건을 모호하게 두지 않는 것"],
  Saturn: ["복잡한 일을 지속 가능한 구조로 만드는 일", "숙련과 꾸준함을 인정하는 환경", "참는 능력과 무리한 부담을 구분하는 것"],
  Rahu: ["낯선 분야를 탐색하고 연결하는 일", "새 시도를 작게 검증할 수 있는 환경", "성장 속도에 맞춰 위험과 비용을 점검하는 것"],
  Ketu: ["핵심을 분석하고 불필요한 것을 덜어내는 일", "깊이 집중할 시간과 자율성이 있는 환경", "혼자 아는 결론을 다른 사람이 이해할 말로 전하는 것"],
};

export const CHAKRA_REFLECTIONS = Object.freeze([
  { name: "물라다라 · 기반", theme: "안정감", question: "오늘 나를 편안하게 해 준 일상은 무엇인가요?", action: "잠드는 시간과 쉬는 자리를 한 가지씩 정돈해 보세요." },
  { name: "스바디슈타나 · 감각", theme: "감정과 즐거움", question: "좋아서 하는 일과 의무로 하는 일을 구분하고 있나요?", action: "부담 없는 즐거움에 짧은 시간을 남겨 보세요." },
  { name: "마니푸라 · 의지", theme: "선택과 경계", question: "지금 내가 선택할 수 있는 부분은 어디까지인가요?", action: "오늘 끝낼 수 있는 작은 일 하나를 고르세요." },
  { name: "아나하타 · 마음", theme: "돌봄과 관계", question: "상대를 챙기는 만큼 내 마음도 듣고 있나요?", action: "고마운 일과 필요한 도움을 한 문장씩 말해 보세요." },
  { name: "비슈다 · 표현", theme: "말하기와 듣기", question: "삼킨 말 가운데 차분히 전할 수 있는 것은 무엇인가요?", action: "상대를 평가하기보다 내 느낌과 요청을 나누어 적어 보세요." },
  { name: "아즈나 · 관찰", theme: "생각의 여백", question: "확인한 사실과 걱정으로 예상한 일을 구분하고 있나요?", action: "복잡한 생각을 종이에 옮기고 잠시 화면에서 눈을 떼어 보세요." },
  { name: "사하스라라 · 의미", theme: "가치와 연결", question: "요즘 내 시간을 쓰고 싶은 가치는 무엇인가요?", action: "그 가치와 연결되는 작은 행동을 이번 주 일정에 넣어 보세요." },
]);

export function buildNatalEvidence(raw, timeUnknown) {
  const lagna = !timeUnknown && Number.isFinite(raw?.ascendantSidereal) ? signIndex(raw.ascendantSidereal) : null;
  const planets = Object.entries(raw?.planets || {}).filter(([, value]) => Number.isFinite(value)).map(([name, longitude]) => {
    const sign = signIndex(longitude);
    const nak = nakshatraInfo(longitude);
    return { name, nameKo: GRAHA_KO[name] || name, longitude, sign, signKo: SIGNS_KO[sign],
      house: houseFromReference(sign, lagna),
      navamsaSignKo: timeUnknown ? null : getPadaDetail(nak.index, nak.pada)?.navamsaSignKo || null };
  });
  const houses = lagna == null ? [] : Array.from({ length: 12 }, (_, i) => {
    const sign = (lagna + i) % 12;
    return { house: i + 1, signKo: SIGNS_KO[sign], lord: SIGN_LORDS[sign],
      lordKo: GRAHA_KO[SIGN_LORDS[sign]], planets: planets.filter(p => p.house === i + 1).map(p => p.nameKo) };
  });
  return { zodiac: "sidereal", ayanamsa: "Lahiri", houseSystem: "whole-sign",
    lagna: lagna == null ? null : SIGNS_KO[lagna], houses, planets, timeUnknown: Boolean(timeUnknown) };
}

const josa = (word, withFinal, withoutFinal) => {
  const code = String(word).replace(/[^가-힣]+$/u, "").slice(-1).charCodeAt(0);
  const final = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 : 0;
  return word + (final && !(withFinal === "으로" && final === 8) ? withFinal : withoutFinal);
};

// 가나(기질) 셋이 사랑에서 드러나는 모습과, 아르타 넷(삶의 동기)이 고르는 사람.
const GANA_LOVE = {
  Deva: "맑고 온화하게 다가가고, 큰소리보다 고운 말에 마음이 열려요",
  Manushya: "주고받는 온기로 사랑을 확인하고, 말과 행동이 같은 사람 앞에서 마음을 놓아요",
  Rakshasa: "한번 끌리면 깊고 뜨겁게 들어가고, 미지근한 사이를 견디지 못해요",
};
const GANA_LOVE_ACTION = {
  Deva: "서운한 일이 생기면 사흘을 넘기지 말고, 고마운 일 하나와 함께 짧게 말하세요.",
  Manushya: "바라는 연락 횟수와 혼자 쉬는 요일을 하나씩 정해 먼저 말하세요.",
  Rakshasa: "마음이 확 달아오른 날에는 답장을 한 시간 묵혔다가, 가장 다정한 문장만 남겨 보내세요.",
};
const MOTIVE_MATE = {
  Dharma: "같은 뜻을 보고 걷는 사람", Artha: "생활을 차곡차곡 같이 쌓는 사람",
  Kama: "설렘과 즐거움을 나누는 사람", Moksha: "혼자 있는 시간까지 존중하는 사람",
};
// 7하우스 주인이 그리는 짝.
const LORD_MATE = {
  Sun: "자기 일에 자부심이 있는 사람", Moon: "말보다 마음을 먼저 살피는 사람", Mars: "결정이 빠르고 숨기는 것이 없는 사람",
  Mercury: "말이 잘 통하고 장난을 아는 사람", Jupiter: "품이 넓고 배울 점이 있는 사람",
  Venus: "다정하고 감각이 고운 사람", Saturn: "느리게 다가와도 약속을 지키는 사람",
};
const MARRIAGE_ACTION = {
  Dharma: "둘이 꼭 지킬 약속 하나를 종이에 적어 냉장고에 붙이세요.",
  Artha: "한 달 생활비와 각자 쓰는 돈을 이번 주말에 숫자로 나누세요.",
  Kama: "한 달에 하루, 집안일 이야기를 하지 않는 날을 달력에 표시하세요.",
  Moksha: "집 안에 서로 방해하지 않는 자리와 시간을 하나씩 정하세요.",
};

/** 다섯 주제를 윤달이 한 번씩만 짚는다. 근거는 본명숙(숙요)과 달의 나크샤트라·하우스(베다)다. */
export function buildLifeReading(sukuyo, india, evidence) {
  const [s0 = "버티는 힘", s1 = "살피는 눈"] = sukuyo.strengths || [];
  const [sh0 = "지나친 열의", sh1 = "조바심"] = sukuyo.shadows || [];
  const [k0 = "기운", k1 = "흐름"] = sukuyo.keywords || [];
  const lord = india.lord;
  const work = WORK[lord] || WORK.Moon;
  const graha = GRAHA_KEYWORDS[lord] || GRAHA_KEYWORDS.Moon;
  const attrs = getNakshatraAttributes(india.index) || {};
  const [deityName, deityGift = deityName] = String(india.deityRole || "").split(" — ");
  const star = sukuyo.nameKo + "숙";
  const vedicBase = india.nameKo + " · 지배성 " + india.lordKo;
  const eastBase = sukuyo.nameKo + "(" + sukuyo.nameHan + ") · " + (sukuyo.keywords || []).slice(0, 3).join(" · ");
  const house = n => evidence?.houses.find(row => row.house === n);
  const houseText = n => {
    const h = house(n);
    if (!h) return "태어난 시각을 넣으면 " + n + "하우스까지 열려요";
    return n + "하우스 " + h.signKo + " · 지배성 " + h.lordKo
      + (h.planets.length ? " · 자리한 행성 " + h.planets.join(", ") : "");
  };
  const roomLine = (n, room) => {
    const h = house(n);
    if (!h) return "";
    return " " + room + "인 " + n + "하우스에는 " + josa(h.signKo, "이", "가") + " 걸려 있고, "
      + (h.planets.length ? josa(h.planets.join("·"), "이", "가") + " 그 안에 들어와 있어요." : "주인 " + josa(h.lordKo, "이", "가") + " 밖에서 그 방을 지켜요.");
  };
  const spouse = house(7);
  const topic = (id, title, east, indiaText, action, extra = "") => ({
    id, title, sukuyo: east, vedic: indiaText, action,
    evidence: { sukuyo: eastBase, vedic: [vedicBase, extra].filter(Boolean).join(" / ") },
  });
  return [
    topic("nature", "타고난 성향",
      star + "은 " + josa(k0, "과", "와") + " " + k1 + "의 별이에요. " + josa(s0, "이", "가") + " 남보다 먼저 몸에 배어 있고, " + josa(s1, "이", "가") + " 그 힘을 끝까지 받쳐 줘요. 이 힘이 넘치는 날에는 " + josa(sh0, "이", "가") + " 앞장서고 " + josa(sh1, "이", "가") + " 뒤를 따라와요.",
      "태어난 순간 달은 " + india.nameKo + "에 머물렀어요. " + (attrs.symbol ? "이 별의 그림은 " + attrs.symbol + "이고, " : "") + josa(deityName, "이", "가") + " 그 곁을 지켜요. 별의 주인 " + josa(india.lordKo, "은", "는") + " " + josa(graha[0], "과", "와") + " " + josa(graha[1], "을", "를") + " 당신이 무언가를 고르는 기준으로 세웠어요.",
      "숨을 먼저 고르면 도움이 돼요. " + josa(sh0, "이", "가") + " 올라오면 세 번 숨을 쉬고, 그날 할 일 가운데 " + josa(s1, "이", "가") + " 필요한 하나만 먼저 잡으세요."),
    topic("wellbeing", "차크라와 몸·마음 돌봄",
      josa(sh1, "이", "가") + " 잦아진 날은 " + star + "의 달이 쉬고 싶다고 보내는 신호예요. " + josa(k0, "을", "를") + " 온종일 썼으니, 저녁에는 아무것도 이루지 않는 시간이 있어야 다시 차올라요.",
      "베다의 스승들은 몸과 마음을 발밑부터 정수리까지 일곱 자리로 나누어 돌봤어요. " + josa(deityGift, "을", "를") + " 품고 난 당신은 남을 챙기느라 자기 자리를 비워 두곤 해요. 아래 일곱 질문 가운데 읽다가 멈칫하는 곳이 지금 돌볼 자리예요.",
      "하루를 한 줄로 닫으면 도움이 돼요. " + "멈칫한 질문 하나에 오늘 저녁 한 줄로 답해 보세요. 몸이 아픈 날에는 병원에 먼저 가세요."),
    topic("career", "직업 적성과 일하는 방식",
      "일터에서 " + josa(s0, "은", "는") + " 당신의 이름표예요. 처음 맡은 자리에서도 " + josa(s1, "으로", "로") + " 자기 몫을 또렷하게 남겨요. 직함보다 " + josa(k1, "을", "를") + " 맡기는 자리가 당신을 키워요.",
      josa(india.lordKo, "이", "가") + " 당신 손에 쥐여 준 일은 " + work[0] + "이에요. " + work[1] + "에 놓이면 솜씨가 빠르게 자라요." + roomLine(10, "일의 방"),
      "하나를 골라 깊이 익히면 도움이 돼요. " + josa(work[2], "을", "를") + " 이번 주의 연습으로 삼으세요.", houseText(10)),
    topic("love", "연애와 감정 표현",
      "마음이 깊어지면 " + josa(s0, "이", "가") + " 상대를 위해 움직여요. 서운함이 쌓이면 " + josa(sh0, "이", "가") + " 말투에 묻어나고, 정작 하고 싶던 말은 뒤로 숨어요.",
      india.ganaKo + " 기질을 타고난 사람은 " + (GANA_LOVE[india.gana] || GANA_LOVE.Manushya) + ". 당신이 오래 곁에 두는 이는 " + (MOTIVE_MATE[india.motive] || MOTIVE_MATE.Dharma) + "이에요." + roomLine(5, "설렘의 방"),
      "마음을 말로 옮기면 도움이 돼요. " + (GANA_LOVE_ACTION[india.gana] || GANA_LOVE_ACTION.Manushya), houseText(5)),
    topic("marriage", "결혼과 함께 사는 생활",
      "한집에 살면 " + josa(s1, "이", "가") + " 살림의 기둥이 돼요. 다툼이 되풀이되는 날을 들여다보면 그 밑에는 늘 " + josa(sh1, "이", "가") + " 있어요.",
      spouse
        ? "짝의 방인 7하우스에는 " + josa(spouse.signKo, "이", "가") + " 걸려 있어요. 그 방의 주인 " + josa(spouse.lordKo, "은", "는") + " " + (LORD_MATE[spouse.lord] || LORD_MATE.Moon) + "을 당신 옆자리에 그려 두었어요." + (spouse.planets.length ? " " + josa(spouse.planets.join("·"), "이", "가") + " 그 방에 들어와 있어, 짝을 만나면 삶의 속도까지 달라져요." : "")
        : josa(india.motiveKo, "을", "를") + " 품은 별이라, 함께 사는 일에서도 " + (MOTIVE_MATE[india.motive] || MOTIVE_MATE.Dharma) + " 곁에서 가장 편안하게 잠들어요. 태어난 시각을 넣으면 짝의 방까지 열려요.",
      "둘만의 규칙을 눈에 보이게 두면 도움이 돼요. " + (MARRIAGE_ACTION[india.motive] || MARRIAGE_ACTION.Dharma), houseText(7)),
  ];
}
