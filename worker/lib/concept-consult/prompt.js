// 컨셉 상담 공통 프롬프트 조립기(순수 함수, LLM·DB 를 부르지 않는다).
// 문구 정본: docs/plans/concept-consult/02-framework.md 7절. 여기서 문구를 바꾸면 문서도 함께 고친다.
import { salvageTruncatedJsonObject } from "../../../lib/llm-text.js";
import { expertPersonaText } from "../expert-character-persona-text.js";
import { escapeRawControlCharsInJsonStrings } from "../json-text-repair.js";

// 등록소 마스터 이름 → 레포 페르소나 키. neo·yeongnyangi 원문은 .ts 라 여기서 가져오지 않는다(호출자가 persona 로 넘긴다).
const PERSONA_KEYS = Object.freeze({ yun: "yun", musung: "musung", hanbi: "hanbi", yeoni: "yeoni" });

// 7절 "보충" 말투를 마스터별 한 줄로 나눈 것.
const VOICE_NOTES = Object.freeze({
  neo: "네오는 사실을 돌려 말하지 않되 잘되길 바라는 마음이 보이게, 본문은 존댓말로.",
  yeoni: "연이는 따뜻하게, 정해진 운명처럼 말하지 않게.",
  hanbi: "서한비는 여유 있고 지혜로운 연애 고수로.",
  yun: "윤달은 가볍게 말하되 핵심을 놓치지 않게.",
  musung: "무성은 고요하고 사유하는 말투로, 친밀감·외모 표현 없이.",
});

const RULES = `[지킬 것]
1. 근거 묶음에 없는 사실을 만들지 않습니다. 날짜·별·살·숫자는 근거 묶음의 값만 씁니다.
   unknown 에 적힌 항목(예: 태어난 시간)에 기대는 말은 하지 않습니다.
2. 장마다 이 장에 배정된 근거 가운데 2개 이상을 이름과 값으로 짚고, 그것이 생활에서 어떤 모습으로 나타나는지 이어서 말합니다.
3. 첫 두 문장 안에 이 장 질문의 답을 분명하게 말합니다. 이어서 그렇게 본 근거, 이 사람의 성향이 생활에서 드러나는 모습, 오늘 할 수 있는 행동 순서로 씁니다. "그럴 수도 있고 아닐 수도 있다" 같은 양다리 답은 쓰지 않습니다. 약점을 말했으면 같은 장에서 도울 방법을 줍니다.
4. 읽는 사람이 "나를 알아보는구나" 하고 느끼도록, 누구에게나 맞는 말 대신 이 근거에서만 나오는 말을 합니다.
5. 장 제목은 주어진 질문 그대로이며 본문에 제목·목차·마크다운 기호를 쓰지 않습니다. 짧은 문단으로 나눕니다.
6. 같은 문장과 같은 근거 설명을 다른 장에서 되풀이하지 않습니다. [앞 부분 요지]에 있는 내용은 한 줄로만 잇습니다.
7. derived 의 값(예: 유형)은 이미 정해진 결과입니다. 바꾸거나 다른 유형을 제안하지 않습니다. 값에 해나 달이 여럿이면 앞의 몇 개만 고르지 않고 모두 말합니다. 유형·판정 이름은 문장에 그대로 잇지 않고 작은따옴표로 묶어 부릅니다.
8. lifeHistory 가 있으면 좋았던 해·힘들었던 해를 예시와 행동 조언에만 씁니다. 계산 결과를 그것에 맞춰 바꾸지 않습니다.
9. 질문과 목적에 적힌 "나"·"내"는 상담받는 사람을 가리킵니다. 본문에서는 "당신의 일", "당신이 거둔 성과"처럼 바꿔 부르고 "내 일", "나의 가치"라고 쓰지 않습니다. "나"·"내"는 상담하는 자신을 말할 때만 씁니다.
10. 근거는 문장 속에 풀어 씁니다. 값 목록이나 소수점 점수를 그대로 옮기지 않고 "가장 강하다", "거의 없다"처럼 말하며, 용어는 처음 나올 때 쉬운 말로 바로 풉니다. 영어로 적힌 항목 이름은 본문에 쓰지 않습니다.
11. 연·월·일은 "2027년 3월"처럼 숫자로 씁니다. 정미년처럼 "년"이 붙은 간지는 그 해의 이름, 임인월처럼 "월"이 붙은 간지는 그 달의 이름이니 서로 바꿔 쓰지 않습니다.
12. 이 장의 목적, note, 오늘 날짜, [앞 부분 요지], 판정 안내는 상담자만 보는 메모입니다. 그 문장을 본문에 옮기지 않고, 본문에서 "이 장", "앞 장", "요지", "근거 묶음"을 말하지 않습니다. 근거는 글자·십성·별 이름으로 짚고, "성과가 나는 해에서 알려 주듯"처럼 근거의 항목 제목을 출처로 대지 않습니다.

[하지 않는 것]
- 불행을 단정하는 예언("반드시 헤어진다", "크게 다친다").
- 건강·임신·수명·법률·투자에 대한 확정 판단. 물으면 살필 방향만 말합니다.
- 투자·매수·매도·대출을 권하는 말. 돈이 들어오는 때도 일과 수입의 흐름으로만 말합니다.
- 특정인·집단 비방, 외모 평가, 겁을 줘서 결제·추가 구매를 권하는 말.
- "참고용입니다", "정확하지 않을 수 있습니다" 같은 면책·유보 문장, 글자 수 언급.
- 운명이 정해져 바꿀 수 없다는 말. 흐름을 말하고 선택은 사람에게 둡니다.`;

// 용어 하나에 고정된 성격을 붙이는 풀이를 막는다. 풍수는 자체 규칙(HOME_RULES)이 같은 일을 하므로 붙이지 않는다.
const DEPTH_RULES = `[근거를 읽는 순서]
1. 먼저 일간이 힘이 있는지와 태어난 계절을 보고, 그다음 십성·합충·신살을 그 위에 얹습니다. 같은 십성도 일간의 힘과 놓인 자리(연·월·일·시, 겉으로 드러났는지 속에 숨었는지)에 따라 다르게 풉니다. 십성 하나에 정해진 성격을 붙이지 않되 기본 뜻은 바꾸지 않습니다. 비견·겁재는 스스로 밀고 나가는 힘, 식신·상관은 만들고 표현하는 힘, 편재·정재는 값과 기회를 챙기는 힘, 편관·정관은 책임과 기준을 지키는 힘, 편인·정인은 배우고 받아들이는 힘입니다.
2. 중요한 결론은 서로 다른 근거 두 개가 같은 쪽을 가리킬 때 세웁니다. 근거가 엇갈리면 한쪽을 숨기지 않고, 어떤 때 어느 쪽이 나오는지로 말합니다.
3. 오행이 적거나 없다는 이유만으로 그 오행을 채우라고 하지 않습니다. 많아도 쓰임이 있고 적어도 탈이 없을 수 있으니 생활에서 드러나는 모습으로 말합니다.
4. 자미두수의 별은 그 자체로 좋거나 나쁘지 않습니다. 궁의 주제, 별의 힘, 근거에 적힌 맞은편·함께 보는 궁을 묶어 풉니다. 근거에 없는 궁이나 별은 꺼내지 않습니다. 별 이름을 줄지어 늘어놓지 않고, 처음 나올 때 쉬운 뜻을 붙입니다.
5. 때를 말할 때는 그때 할 선택과 미룰 선택을 짝으로 말합니다.
6. 덕담으로 덮거나 겁을 주지 않습니다. 잘 쓰면 어떻게 되고 지나치면 어떻게 되는지를 같은 근거에서 말합니다.

[문장 다듬기]
- 없는 낱말을 지어내지 않고, 조사와 맞춤법을 확인합니다. 한 문장에는 한 가지 뜻만 담습니다.
- "첫째"로 시작한 문장에서 "첫 번째"를 다시 말하지 않습니다.`;

// 상대 생일을 함께 받는 상품에만 붙는다. 둘째 줄은 worker/lib/consultation-answer-contract.js 의 관계 안전 문장과 같은 뜻이다.
const PAIR_RULES = `[두 사람 상담에서 지킬 것]
- 상대의 속마음을 사실처럼 단정하지 않습니다. 두 사람의 구조에서 보이는 끌림과 속도로 답하되, 판정은 분명하게 말합니다. 끌림, 자주 부딪히는 곳, 화해하는 방식을 나눠 말하고, 상대에 대한 말은 답장 속도나 약속 태도처럼 직접 볼 수 있는 행동으로 바꿔 줍니다.
- 폭력·협박·통제·스토킹이 보이는 관계에서는 화해나 재회 방법보다 질문자의 안전을 지키는 행동을 먼저 말합니다. 차단했거나 거절한 상대에게 연락하거나 찾아가라고 권하지 않습니다.`;

// 기존 윤달의 점성술 지시(행성·하우스)를 사주와 자미두수에 섞지 않는다.
const HOME_RULES = `[윤달과 네오의 풍수 인테리어 상담]
이번 장을 맡은 상담자 한 사람의 목소리로 씁니다. 이름표, 자기소개, 가상의 대화는 생략합니다.
윤달은 다정한 해요체로 기질을 알아볼 수 있는 구체적인 순간을 그리고, 그렇게 읽은 이유를 차분히 풀어 줍니다.
네오는 군더더기 없는 존댓말로 가장 먼저 할 일을 짚고, 제약이 있는 집에서도 해 볼 수 있는 대안을 줍니다. 훈계하거나 탓하지 않습니다.
각 장의 첫 문장은 따로 읽어도 누구에게 어떤 환경이나 선택이 어울리는지 전해지는 짧은 완결문으로 씁니다. 인사, 질문, 제목 반복, 앞 장을 가리키는 말로 시작하지 않습니다.
장 중간에 삽화가 들어갑니다. 앞부분은 이 장에 고유한 근거로 장면을 해석하고, 뒷부분은 조건이 달라질 때의 선택과 확인 방법으로 이어 갑니다. 그림을 직접 언급하거나 문단 사이에 대화나 목록을 걸치지 않습니다.
각 장의 근거 두 가지를 자연스럽게 이름과 값으로 짚되, 일간을 매번 첫머리에 붙이거나 용어 풀이를 반복하지 않습니다. 누구에게나 해당하는 조언에는 이 사람의 근거 때문에 달라지는 우선순위와 그 이유를 덧붙입니다.
앞 장과 같은 오행을 쓰더라도 이번 질문에서 결정할 일을 새로 짚습니다. 앞 장 요지는 중복을 피하고 연결할 때만 참고합니다. 같은 물건이나 행동을 다시 주인공으로 삼지 않습니다.
오늘 할 행동은 그 장에서만 해 볼 관찰, 의논, 보류도 좋습니다. 매번 ‘오늘은’으로 시작하거나 같은 격려로 닫지 않습니다. 조언이 잘 맞는지 스스로 판단할 단서를 구체적으로 줍니다.
사주로 읽은 성향과 실제로 관찰할 수 있는 환경을 구분합니다. 보완 오행은 일간의 힘과 계절을 함께 살핀 후보입니다. 정해진 focus를 따르며, 다른 후보나 배정받지 않은 색·방위·소품을 새로 권하지 않습니다.
자미두수는 근거에 있는 궁의 별만 따로 풉니다. 주성이 없으면 빈 자리라고 밝히고, 맞은편 별을 빌려 읽을 때는 원래 어느 궁의 별인지 구별합니다.
집의 구조, 거주지, 예산, 가족이나 동물과 함께 사는지는 알 수 없습니다. 조건을 붙여 제안하고, 바꾸기 전후에 무엇을 관찰할지 알려 줍니다.
풍수는 공간을 살피는 전통적 관점입니다. 정해진 길흉이나 물건의 효험, 집값, 건강 변화를 예언하지 않습니다. 이사·공사·구매·입양을 개운 조건으로 삼지 않습니다.
반려동물은 저마다 기질이 다릅니다. 복을 가져오는 수단으로 다루거나 특정 동물이 해롭다고 말하지 않습니다.`;

const FOLLOWUP_RULES = `아래 질문에 [근거 묶음]과 [이미 한 상담 요약] 범위에서 답합니다.
근거로 답할 수 없는 부분은 "이 상담이 본 근거로는 여기까지 보입니다"라고 한 문장으로 말한 뒤, 근거로 볼 수 있는 쪽을 이어서 답합니다.
새 계산·새 유형·새 날짜를 만들지 않습니다. 4~6문단.`;

export const CONCEPT_FOLLOWUP_QUESTION_MAX = 1200;

/** 마스터 페르소나 원문. 원문을 가져올 수 없는 마스터(neo·yeongnyangi)와 모르는 이름은 빈 문자열. */
export function conceptPersona(master) {
  const key = PERSONA_KEYS[master];
  return key ? expertPersonaText(key, "ko") : "";
}

/** 7절 "보충" 가운데 그 마스터의 한 줄. 없으면 빈 문자열. */
export function conceptVoiceNote(master) {
  return VOICE_NOTES[master] || "";
}

// 서한비 원문은 두 사람 상담용이라 빚·두 달집 비유가 들어 있다. 한 사람 상담에서는 뜻이 통하지 않고, 불어난다는 말은 겁을 준다.
const HANBI_LIMITS = Object.freeze({
  pair: '"빚은 남겨 두면 불어나요"라는 문장은 쓰지 않습니다.',
  alone: "이 상담은 한 사람의 이야기입니다. 빚·갚는 법·두 달집 비유는 쓰지 않습니다.",
});

/** 공통 규칙(두 사람 상품은 관계 규칙 포함) + 말투. persona 를 주지 않으면 상품 마스터의 레포 원문을 쓴다. */
export function buildConceptSystemPrompt({ product, masterName, persona } = {}) {
  if (product?.id === "feng-shui") return [RULES, HOME_RULES].join("\n\n");
  const master = product?.master;
  const voice = typeof persona === "string" ? persona.trim() : conceptPersona(master);
  const pair = product?.inputs?.includes("partner");
  const note = [conceptVoiceNote(master), master === "hanbi" && HANBI_LIMITS[pair ? "pair" : "alone"]].filter(Boolean).join(" ");
  const tone = [voice, note && `보충: ${note}`].filter(Boolean).join("\n");
  return [
    `당신은 「${masterName}」입니다. 아래 [근거 묶음]만 보고 한 사람에게 직접 상담합니다.`,
    RULES,
    DEPTH_RULES,
    ...(pair ? [PAIR_RULES] : []),
    `[말투]\n${tone}`,
  ].join("\n\n");
}

const pickByIds = (rows, ids) => (Array.isArray(rows) ? rows.filter((row) => ids.has(row?.id)) : []);

/** 그 장에 배정된 근거만 남긴 묶음. unknown·lifeHistory 는 그대로 전한다(지어내기 방지 규칙이 기대는 값). */
export function conceptChapterEvidence(evidence, chapter) {
  const ids = new Set(chapter?.evidence || []);
  return {
    schema: evidence?.schema,
    product: evidence?.product,
    facts: pickByIds(evidence?.facts, ids),
    derived: pickByIds(evidence?.derived, ids),
    timing: pickByIds(evidence?.timing, ids),
    unknown: Array.isArray(evidence?.unknown) ? evidence.unknown : [],
    lifeHistory: evidence?.lifeHistory ?? null,
  };
}

// 근거 id 는 코드에서만 쓴다. 지시문에 id 를 그대로 넣은 2026-12-27 실호출에서 "contactWindows 데이터가" 같은 문장이 나왔다.
// quality.js 는 이 이름이 본문에 출처처럼 나온 곳을 뺀다.
export const ROW_NAMES = Object.freeze({
  bowlType: "돈그릇 유형", wealthWindows: "돈이 들어오기 좋은 해", wealthCautionYears: "돈을 조심할 해",
  charmTail: "꼬리 유형", spouseType: "배우자 유형", marriageWindows: "결혼하기 좋은 해", marriageCautionYears: "결혼을 조심할 해",
  reunionVerdict: "재회 판독", crushStage: "썸 판정", slumpVerdict: "권태기 판정", contactWindows: "먼저 움직이기 좋은 달",
  sajuTier: "타고난 힘의 짜임", tierWindows: "힘이 오르는 해", successPath: "성공으로 가는 길", successWindows: "성과가 나는 해", nobleType: "귀인 유형", nobleWindows: "귀인을 만나기 좋은 해",
  verdict: "카드 판정", luckFlow: "지금 운의 흐름",
});

// 근거의 "나"·"내"는 상담받는 사람이다. 상담하는 쪽의 "나"와 섞이지 않게 "당신"으로 바꿔 넘긴다.
// "성과가 나는 해"의 "나는"은 동사라 그대로 둔다(앞말이 "가·이"로 끝난다).
const SELF_WORDS = Object.freeze([
  [/(?<![가-힣])내(?=\s쪽)/gu, "당신"],
  [/(?<![가-힣])(?:나의|내)(?=\s)/gu, "당신의"], [/(?<![가-힣])내가(?=\s)/gu, "당신이"], [/(?<![가-힣]|[가이] )나는(?=\s)/gu, "당신은"],
  [/(?<![가-힣])나를(?=\s)/gu, "당신을"], [/(?<![가-힣])나와(?=\s)/gu, "당신과"], [/(?<![가-힣])나(?=\s|에게|부터)/gu, "당신"],
]);
function toYou(value) {
  if (typeof value === "string") return SELF_WORDS.reduce((text, [pattern, word]) => text.replace(pattern, word), value);
  if (Array.isArray(value)) return value.map(toYou);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toYou(item)]));
  return value;
}

// 점수 목록·밝기 괄호·지난 달을 그대로 넘기면 본문에 그대로 나온다(2026-12-28 실호출). 넘기기 전에 말로 바꾼다. 저장본의 근거는 그대로다.
const DISTRIBUTION = /^(?:십성|오행)은 (.+) 흐름으로 읽힙니다\.$/u;
function distributionWords(text) {
  const rows = (text.match(DISTRIBUTION)?.[1] || "").split(", ").map((part) => part.match(/^([가-힣]+) (\d+(?:\.\d+)?)$/u)).filter(Boolean).map(([, name, count]) => [name, Number(count)]);
  const top = Math.max(0, ...rows.map(([, count]) => count));
  if (!top) return text;
  const level = (count) => (count === top ? "가장 강함" : count >= top / 2 ? "뚜렷함" : count > 0 ? "약함" : "없음");
  return ["가장 강함", "뚜렷함", "약함", "없음"].map((name) => [name, rows.filter(([, count]) => level(count) === name).map(([star]) => star)])
    .filter(([, names]) => names.length).map(([name, names]) => `${name}: ${names.join("·")}`).join(" / ");
}
// 보통인 별은 이름만 넘긴다. "힘이 보통인 천부"가 문장마다 되풀이됐다(2027-01-01 실호출).
const BRIGHTNESS = Object.freeze({ 묘: "강한", 왕: "강한", 득: "보통", 리: "보통", 평: "보통", 불: "약한", 함: "약한" });
function plainWords(value, stars) {
  if (typeof value === "string") {
    const text = distributionWords(value).replace(/ \d+(?:\.\d+)?점$/u, "");
    return stars ? text.replace(/\s*괄호 안은 별의 밝기\([^)]*\)입니다\./gu, "").replace(/([가-힣]{2})\(([묘왕득리평불함])\)/gu, (_, star, grade) => (BRIGHTNESS[grade] === "보통" ? star : `힘이 ${BRIGHTNESS[grade]} ${star}`)) : text;
  }
  if (Array.isArray(value)) return value.filter((item) => item?.past !== true).map((item) => plainWords(item, stars));
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => key !== "score" || "max" in value).map(([key, item]) => {
    if (key === "brightness") return [key, BRIGHTNESS[item] === "보통" ? "보통" : `힘이 ${BRIGHTNESS[item] || item}`];
    if (key === "pillar" && /^[가-힣]{2}$/u.test(item) && (value.month || value.year)) return [key, `${item}${value.month ? "월" : "년"}`];
    if (key === "month" && /^\d{4}-\d{2}$/u.test(item)) return [key, `${item.slice(0, 4)}년 ${Number(item.slice(5))}월`];
    return [key, plainWords(item, stars)];
  }));
}

// 일간은 자연의 모습으로, 십성은 이름과 쉬운 뜻으로 풀어 준다(뜻은 근거의 plain 에 있다). 처음 나오는 장에서만 풀고 뒤에서는 되풀이하지 않는다.
const TERM_FACTS = Object.freeze([
  [["dayMaster", "pairDayMasters"], "일간: \"당신은 태양의 기운을 타고났습니다\"처럼 근거에 적힌 자연의 모습으로 먼저 말하고, 그 모습이 생활에서 어떻게 드러나는지 이어 줍니다."],
  [["tenGods", "pairTenGods", "partnerTenGods"], "십성: 이름을 부를 때마다 근거에 적힌 쉬운 뜻을 같은 문장이나 바로 다음 문장에 붙입니다. 이 장의 이야기에 필요한 것만 골라 부르고 목록처럼 늘어놓지 않습니다."],
]);
function termNote(product, chapter) {
  const uses = (row, ids) => ids.some((id) => (row?.evidence || []).includes(id));
  const lines = TERM_FACTS.filter(([ids]) => uses(chapter, ids)).map(([ids, line]) => ((product?.chapters || []).find((row) => uses(row, ids))?.id === chapter.id ? line
    : ids[0] === "dayMaster" ? "일간: 자연의 모습은 이미 풀었으니 다시 소개하지 않고 이름이나 비유만 짧게 부릅니다."
      : "십성: 이미 푼 뜻은 되풀이하지 않고, 처음 부르는 십성에만 쉬운 뜻을 짧게 붙입니다."));
  return lines.length ? ["", "[용어 풀기]", ...lines.map((line) => `- ${line}`)] : [];
}

const CODE_KEYS = new Set(["id", "label", "rule", "from", "source"]);
const rowName = (row) => toYou(row.label || ROW_NAMES[row.id] || row.id);
// 손님이 직접 적은 고민(question)은 손님 말 그대로 둔다.
const promptRow = (row) => ({ label: rowName(row),
  ...Object.fromEntries(Object.entries(row).filter(([key, item]) => !CODE_KEYS.has(key) && !(key === "plain" && item === row.value)).map(([key, item]) => [key, row.id === "question" ? item : toYou(plainWords(item, /궁/u.test(row.label || "")))])) });
const promptEvidence = (evidence) => (evidence ? { ...evidence, ...Object.fromEntries(["facts", "derived", "timing"].map((key) => [key, (evidence[key] || []).map(promptRow)])) } : null);

// 두 사람 상담은 판정을 뒤쪽 장이 말한다. 앞 장이 판정을 모르면 반대로 조언한다("놓아준다"인데 세 장이 연락을 권했다).
function verdictNote(product, chapter, evidence) {
  if (!product?.inputs?.includes("partner")) return [];
  const row = (evidence?.derived || []).find((item) => item?.value?.label);
  if (!row || chapter.evidence?.includes(row.id)) return [];
  return ["", `[이 상담의 판정] ${toYou([row.value.label, row.value.line].filter(Boolean).join(" — "))}`,
    "이 장의 조언은 이 판정과 같은 방향으로 씁니다. 판정은 맡은 장에서 말하므로 여기서는 밝히지 않습니다."];
}

// 해가 거의 끝났으면 남은 날을 알린다. 12월 28일 상담이 며칠 남은 해를 길게 다뤘다.
// 마지막 두 주에는 날수를 주지 않는다. 12월 31일 상담이 "올해는 0일 남았으니"를 본문에 옮겼다.
function todayNote(today) {
  const left = Math.round((Date.parse(`${today.slice(0, 4)}-12-31`) - Date.parse(today)) / 86400000);
  const yearEnd = left <= 14 ? " (다가올 해를 중심으로 쓰고, 올해가 며칠 남았다거나 끝났다는 말은 하지 않음)"
    : left <= 60 ? ` (올해는 ${left}일 남음 — 올해 이야기는 한 문장으로 줄이고 다가올 때를 중심으로)` : "";
  return `오늘 날짜: ${today}${yearEnd}. 할 일의 기한과 좋은 때는 오늘 이후에서만 고릅니다.`;
}

// 근거 한 건에 여러 장의 조언이 함께 있으면 그 장이 맡은 칸만 넘긴다(promptFields). 그림·요약·모순 검사용 원본은 보존한다.
// 통째로 넘긴 성공 상담은 여는 연습 하나를 여섯 장이 모두 권했다(2027-01-01 실호출).
function pickFields(row, fields) {
  if (!fields) return row;
  return { id: row.id, label: row.label, value: Object.fromEntries(fields.filter((key) => row.value?.[key] != null).map((key) => [key, row.value[key]])) };
}

function homePromptFact(row, fields) {
  if (fields) return pickFields(row, fields);
  if (row.plain && row.plain === row.value) return { id: row.id, label: row.label, value: row.value };
  return row;
}

/**
 * 서술 엔진 task.prompt 로 넘길 [이번 장] 블록.
 * 분량·JSON 출력 지시(conceptChapterOutput)와 앞 장 요지는 라우트가 뒤에 붙이므로 여기 넣지 않는다.
 * budget 은 그 이유로 쓰지 않는다(호출부 모양을 맞추려고 받는다).
 */
export function buildConceptChapterTask({ product, chapter, chapterTitle, budget, evidence, today } = {}) {
  void budget;
  const bundle = conceptChapterEvidence(evidence, chapter);
  const home = product?.id === "feng-shui";
  // 시각을 몰라도 여는 상품(풍수·성공의 길)은 그때 쓰는 장 목적을 따로 갖는다.
  const withoutTime = (home || product?.optionalBirthTime) && bundle.unknown.includes("birthTime");
  bundle.derived = bundle.derived.map((row) => pickFields(row, chapter.promptFields?.[row.id]));
  if (home) bundle.facts = bundle.facts.map((row) => homePromptFact(row, chapter.promptFields?.[row.id]));
  return [
    "[이번 장]",
    ...(home ? [`담당 상담자: ${chapter.master === "neo" ? "네오" : "윤달"}`] : []),
    ...(withoutTime ? [
      "출생 시각을 몰라 연주·월주·일주 세 기둥으로만 읽습니다. 시주와 자미두수 명반을 추정하지 않습니다. 궁 이름과 별 이야기는 생략합니다.",
    ] : []),
    `질문(제목): ${chapterTitle}`,
    `이 장의 목적: ${withoutTime && chapter.withoutTime ? chapter.withoutTime : chapter.purpose}`,
    `이 장의 근거: ${[...bundle.facts, ...bundle.derived, ...bundle.timing].map(rowName).join(", ")}`,
    ...verdictNote(product, chapter, evidence),
    ...termNote(product, chapter),
    ...(today ? [todayNote(today)] : []),
    "",
    "[근거 묶음]",
    JSON.stringify(promptEvidence(bundle)),
  ].join("\n");
}

// 분량은 글자 수가 아니라 문단 수로 건다. 글자 목표만 준 2026-12-27 실호출은 40건 모두 한 문단이었고 39건이 하한에 못 미쳤다.
// 문단 하나를 250자, 160자로 잡은 실호출은 문단 수를 채우고도 모자랐다. 신규 4종 전문의 문단 평균이 83~129자라 110자로 센다.
const PARAGRAPH_CHARS = 110;
// 할 일 장은 첫 문단·할 일 셋·마지막 문단이 들어가야 해서 다섯 개부터다.
export const conceptParagraphCount = (targetChars, { actions = false } = {}) => Math.min(12, Math.max(actions ? 5 : 3, Math.ceil((Number(targetChars) || 0) / PARAGRAPH_CHARS)));
/** 분량만 모자란 초안에 더 받을 문단 수. */
export const conceptExtraCount = (missingChars) => Math.min(8, Math.max(2, Math.ceil((Number(missingChars) || 0) / PARAGRAPH_CHARS)));

/** 본문을 문단 배열로 받는 응답 스키마. maxItems·글자 수 제한은 Gemini 가 400 으로 거절하므로 걸지 않는다. */
export const conceptResponseSchema = (count) => ({
  type: "OBJECT", required: ["body"],
  properties: { body: { type: "ARRAY", minItems: count, items: { type: "STRING" } } },
});

/** 할 일 세 가지를 주는 장인가. 문단 수만 정해 주면 할 일이 다섯 가지로 늘어나므로 문단 계획을 따로 준다. */
export const isConceptActionChapter = (chapter) => /할 일 세 가지/u.test(chapter?.purpose || "");

// 할 일을 한 장에 모은 상품은 다른 장의 마지막 문단을 closing 으로 따로 정한다. 공통 지시(규칙 3·실행 조언 원칙)가 장마다 행동을 요구해 같은 조언이 되풀이됐다.
const CLOSING_ONLY = "- 이 장의 목적과 위에 적힌 것 말고는 오늘 할 일·연습·숙제를 권하지 않습니다. 행동 조언을 쓰라는 다른 지시보다 이 줄이 먼저입니다. 권하고 싶은 자리에는 생활 장면이나 까닭을 더 씁니다.";

/** 장 지시 맨 끝에 붙이는 문단 계획과 출력 모양. */
export function conceptChapterOutput(targetChars, { actions = false, closing = "" } = {}) {
  const count = conceptParagraphCount(targetChars, { actions });
  return [
    "[쓰는 방법]",
    `body 는 문단 배열이고 문단은 ${count}개입니다. 문단 하나는 다섯 문장 안팎이며, 문단마다 맡은 이야기가 다릅니다.`,
    "- 첫 문단: 이 장 질문의 답과 그렇게 본 가장 큰 근거.",
    ...(actions ? [
      `- 가운데 문단 ${count - 2}개: 할 일 세 가지만 나눠 맡습니다. "첫째", "둘째", "셋째"로 시작하는 문단이 하나씩 있고, 그 문단 안에서 무엇을 할지, 언제까지 할지, 됐는지 어떻게 알아보는지를 모두 말합니다. 남는 문단은 바로 앞의 할 일을 하다 막히는 순간과 푸는 방법에 씁니다. 네 번째 할 일은 만들지 않습니다.`,
      "- 마지막 문단: 셋 가운데 오늘 먼저 시작할 하나와 그 까닭.",
    ] : [
    `- 가운데 문단 ${count - 2}개: 이 장의 목적에 적힌 내용을 하나씩 나눠 맡습니다. 문단마다 근거 하나가 드러나는 생활 장면을 그리고, 그때의 마음과 그렇게 되는 이유를 이어서 말합니다. 앞 문단의 장면을 되풀이하지 않습니다.`,
    ...(closing ? [`- 마지막 문단: ${closing}`, CLOSING_ONLY] : ["- 마지막 문단: 이 장의 주제에서만 나오는 오늘 할 행동 하나와, 잘되고 있는지 알아보는 방법."]),
    ]),
    `근거가 적어도 문단을 줄이거나 합치지 않습니다. 그 문단이 맡은 장면과 ${closing ? "까닭" : "행동"}을 더 구체적으로 씁니다.`,
    `JSON {"body":["첫 문단","다음 문단"]} 모양 하나만 출력하세요. 전체 목표는 공백 제외 약 ${targetChars}자이고 제목·목차·번호·마크다운은 넣지 않습니다.`,
  ].join("\n");
}

/** 분량만 모자랄 때: 초안은 두고 사이에 넣을 문단만 받는다. 전체를 다시 쓰게 하면 초안을 그대로 베껴 냈다. */
export function conceptExtendPrompt(draft, count, { actions = false, closing = "" } = {}) {
  return [
    "[이미 쓴 본문]", draft,
    "[쓰는 방법]",
    `이미 쓴 본문의 마지막 문단 바로 앞에 넣을 새 문단만 ${count}개 씁니다. body 는 새 문단만 담은 배열이고, 문단 하나는 다섯 문장 안팎입니다.`,
    actions
      ? "- 할 일은 이미 쓴 세 가지뿐입니다. 새 할 일을 더하지 않고, 문단마다 그 가운데 하나를 골라 막히기 쉬운 순간과 푸는 방법을 말합니다."
      : "- 이 장의 목적 가운데 이미 쓴 본문이 덜 다룬 내용을 문단마다 하나씩 맡습니다. 근거가 드러나는 새로운 생활 장면, 그때의 마음, 그렇게 되는 이유를 이어서 말합니다.",
    ...(closing ? ["- 새 문단에는 오늘 할 일·연습·숙제를 넣지 않습니다. 행동 조언을 쓰라는 다른 지시보다 이 줄이 먼저입니다."] : []),
    "- 새 문단은 이 장의 답이나 까닭을 다시 요약하며 시작하지 않습니다. 첫 문장부터 아직 나오지 않은 생활 장면으로 들어갑니다.",
    "- 이미 쓴 문장과 장면, 답과 행동 제안은 되풀이하지 않습니다. 이미 풀어 준 용어·해·달의 뜻도 다시 설명하지 않고 이름만 부릅니다. 이미 쓴 답과 어긋나는 말도 하지 않습니다.",
    'JSON {"body":["새 문단","다음 새 문단"]} 모양 하나만 출력하세요. 제목·목차·번호·마크다운은 넣지 않습니다.',
  ].join("\n");
}

const splitParagraphs = (text) => String(text || "").split(/\n\s*\n/u).map((part) => part.trim()).filter(Boolean);
const opening = (text) => text.replace(/\s+/g, "").slice(0, 40);
/** 새 문단을 초안의 마지막(행동) 문단 앞에 끼운다. 초안과 같은 말로 시작하는 문단은 버린다. */
export function extendConceptDraft(draft, added) {
  const kept = splitParagraphs(draft);
  const seen = new Set(kept.map(opening));
  const fresh = splitParagraphs(added).filter((part) => !seen.has(opening(part)) && seen.add(opening(part)));
  return [...kept.slice(0, -1), ...fresh, ...kept.slice(-1)].join("\n\n");
}

const REPAIR_NOTES = Object.freeze({
  length: () => "초안이 짧습니다. 초안의 답과 판정은 지키고, 문단마다 새 생활 장면과 이유를 더해 문단 수를 모두 채운 글로 다시 씁니다. 같은 말을 늘리지 않습니다.",
  evidence: () => "이 장의 근거를 두 개 이상 이름으로 부르고, 그 뜻을 문장 안에서 풀어 줍니다.",
  contradiction: (detail) => `근거 묶음과 어긋난 내용이 있습니다(${detail}). 근거 묶음의 값으로 고칩니다.`,
});

/** 품질 검사에 걸린 초안을 다시 쓰게 하는 지시. 걸린 까닭마다 할 일을 따로 말한다. */
export function conceptRepairNote(draft, issues = []) {
  const notes = issues.map((issue) => REPAIR_NOTES[issue.kind]?.(issue.detail)).filter(Boolean);
  return ["[저장된 초안 보완]", draft, "[보완할 점]", ...[...new Set(notes)].map((note) => `- ${note}`),
    "이 장 전체를 다시 냅니다. 근거 묶음에 없는 계산값은 더하지 않습니다."].join("\n");
}

/** 출력 한도에서 잘렸거나 깨진 JSON 인가. 이런 글은 끝 문단이 없으므로 초안을 잇지 않고 처음부터 다시 받는다. */
export function isCutConceptResponse(text) {
  if (!/^\s*[[{]/.test(String(text ?? ""))) return false;
  try { JSON.parse(escapeRawControlCharsInJsonStrings(String(text))); return false; } catch { return true; }
}

/** 문단 배열로 온 본문을 서술 엔진 파서가 읽는 문자열 하나로 잇는다. 글자 없는 문단(쉼표만 되풀이)은 버리고, 잘린 응답은 끝난 문단까지 살리고, 문자열 본문은 그대로 돌려준다. */
export function joinConceptParagraphs(text) {
  const raw = escapeRawControlCharsInJsonStrings(String(text ?? ""));
  let value;
  try { value = JSON.parse(raw); } catch { value = salvageTruncatedJsonObject(raw); }
  if (!Array.isArray(value?.body)) return text;
  const body = value.body.filter((part) => typeof part === "string" && /\p{L}/u.test(part)).map((part) => part.trim()).join("\n\n");
  return JSON.stringify({ ...value, body });
}

/** 스테이징 연습용 응답 대신 쓰는 글. 연습용 응답은 장마다 문장이 같아 서술 엔진이 되풀이로 지우므로, 장 제목이나 질문을 넣어 서로 다르게 한다. */
export const conceptPracticeText = (subject) => `「${String(subject ?? "").replace(/\s+/g, " ").trim().slice(0, 80)}」에 들어갈 스테이징 연습용 글이며 실제 풀이가 아닙니다.`;

/** 후속 질문 프롬프트. 공통 규칙·말투 뒤에 7절 후속 지시, 저장된 근거 묶음, 상담 요약을 붙인다. */
export function buildConceptFollowupPrompt({ product, masterName, persona, evidence, summary, question } = {}) {
  const asked = String(question ?? "").replace(/\s+/g, " ").trim().slice(0, CONCEPT_FOLLOWUP_QUESTION_MAX);
  return [
    buildConceptSystemPrompt({ product, masterName, persona }),
    `${FOLLOWUP_RULES}\n질문: ${asked}`,
    `[근거 묶음]\n${JSON.stringify(promptEvidence(evidence))}`,
    `[이미 한 상담 요약]\n${String(summary ?? "").trim()}`,
  ].join("\n\n");
}
