// 사주 수호령(연이) 4판 문구(3-1b). 화면은 브라우저가 그리므로 /api/reading-edition 이 받은 글에서 일주·월지를 읽어
// 60일주 공통 문장(수호력·운용법·그림자)과 수호령 자기소개 끝을 그 사람의 대표 성향(월령 기준 일간, lib/saju/temperament-headline.mjs)으로 바꾼다.
// 명식을 못 읽으면 2판 규칙만 입힌다(글은 언제나 나간다). 🔴 배포한 뒤에는 고치지 않는다 — 4판을 산 사람이 다시 열 때 글이 바뀐다.
import { buildTemperamentParts } from "../../lib/saju/temperament-headline.mjs";
import { GUARDIAN } from "./reading-edition-rules-web.js";

const STEMS = "갑을병정무기경신임계甲乙丙丁戊己庚辛壬癸";
const BRANCHES_KO = "자축인묘진사오미신유술해";
const BRANCHES_HAN = "子丑寅卯辰巳午未申酉戌亥";
const SEASON = ["한겨울", "늦겨울", "초봄", "한봄", "늦봄", "초여름", "한여름", "늦여름", "초가을", "한가을", "늦가을", "초겨울"];

// 카드 본문은 합니다체다. 성향 문장(해요체) 끝을 정해진 표로만 바꾸고, 표에 없는 끝이면 그 문장은 쓰지 않는다.
const FORMAL_ENDINGS = [
  ["이에요.", "입니다."], ["예요.", "입니다."], ["있어요.", "있습니다."], ["좋아요.", "좋습니다."], ["넓어요.", "넓습니다."],
  ["빨라요.", "빠릅니다."], ["지쳐요.", "지칩니다."], ["놓쳐요.", "놓칩니다."], ["지켜요.", "지킵니다."], ["져요.", "집니다."], ["해요.", "합니다."],
];
export function formalSentence(text) {
  const sentence = String(text || "").trim();
  for (const [from, to] of FORMAL_ENDINGS) if (sentence.endsWith(from)) return sentence.slice(0, -from.length) + to;
  return /세요\.$/.test(sentence) ? sentence : "";
}

const strings = (node, out = []) => {
  if (typeof node === "string") out.push(node);
  else if (Array.isArray(node)) for (const item of node) strings(item, out);
  else if (node && typeof node === "object") for (const item of Object.values(node)) strings(item, out);
  return out;
};

/** 받은 글에서 일주(한글 두 자)와 월지를 찾는다. 둘 다 없으면 null. */
export function readGuardianChart(value) {
  const text = strings(value).join("\n");
  const ganji = /당신의 중심축은 (\S{2})일주입니다/.exec(text)?.[1] || /(\S{2})일주의 기운이 무르익던 그때/.exec(text)?.[1] || "";
  const month = /(?:^|\n)(\S)월지와 /.exec(text)?.[1] || "";
  if (!STEMS.includes(ganji[0] || "_") || !(BRANCHES_KO + BRANCHES_HAN).includes(ganji[1] || "_")) return null;
  const at = BRANCHES_KO.indexOf(month) >= 0 ? BRANCHES_KO.indexOf(month) : BRANCHES_HAN.indexOf(month);
  if (!month || at < 0) return null;
  return { ganji, dayStem: ganji[0], monthKo: BRANCHES_KO[at], monthHan: BRANCHES_HAN[at], season: SEASON[at] };
}

/** 이 사람의 글에만 쓸 바꿈 목록. 못 읽으면 빈 목록이다. */
export function guardianTemperamentPairs(value) {
  const chart = readGuardianChart(value);
  if (!chart) return [];
  const parts = buildTemperamentParts({ dayStem: chart.dayStem, monthBranch: chart.monthKo });
  if (!parts) return [];
  const pairs = [
    [/(수호령이죠\.) [^\n]*? 당신을 지켜봐요\./g, (_all, head) => `${head} 제가 곁에서 본 당신은 이런 사람이에요. ${parts.open}`],
    [/(\S{2})일주의 기운이 무르익던 그때, [^.\n]*?에 저는 당신에게 왔어요\./g, (_all, ganji) => `${ganji}일주의 기운이 ${chart.season} ${chart.monthKo}(${chart.monthHan})월에 무르익던 그때, 저는 당신에게 왔어요.`],
  ];
  const strength = formalSentence(parts.strength);
  const help = formalSentence(parts.help);
  const weakness = formalSentence(parts.weakness);
  if (strength) pairs.push([/\S+ 가디언은 상황을 빠르게 읽고 핵심 에너지를 지키는 힘이 강합니다\./g, () => strength]);
  if (help) pairs.push([/\S+ 성향이 강하게 활성화될수록 당신의 선택은 더 선명해집니다\./g, () => help]);
  if (weakness) pairs.push([/(\S{2})일주는 과열된 감정에서 결정을 서두르면 흐름이 흔들릴 수 있으니, 호흡을 한 번 고른 뒤 움직이는 것이 좋습니다\./g, (_all, ganji) => `${ganji}일주는 ${weakness}`]);
  return pairs;
}

export const GUARDIAN_4 = Object.freeze({ ...GUARDIAN, context: guardianTemperamentPairs });
