// 컨셉 상담 장 단위 품질 검사(순수 함수, LLM 재호출 없이 판정). 설계: docs/plans/concept-consult/02-framework.md 6절.
// 금지 표현은 거부하지 않고 결정적으로 교정한다. issues 는 보강이 필요한 것(분량·근거 인용·입력 모순)만 담는다.
import { createHedgeScrubber, splitSentences } from "../../../lib/consultation/hedge-scrub.mjs";
import { countPaidReportBodyChars } from "../paid-report-quality.js";
import { ROW_NAMES } from "./prompt.js";

export const CONCEPT_MIN_CITED_EVIDENCE = 2;

// 글자 수 언급과 불행 단정 예언. 걸린 문장은 통째로 지운다.
const BANNED_SENTENCE_PATTERNS = Object.freeze([
  /글자\s*수/u,
  /(?:\d{1,3}(?:,\d{3})+|\d{3,})\s*자(?![리신유녀식산격동연루기주매본료극세막금원])/u,
  /반드시\s*(?:헤어|이혼|실패|망하|파산|다치)/u,
  /크게\s*다(?:친다|칩니다|치게|쳐요)/u,
  /(?:피할|막을|바꿀)\s*수\s*없는\s*(?:불행|운명|이별|파국)/u,
  /(?:단명|요절)(?:합니다|한다|할|해요)/u,
  // 상담자에게 준 메모와 근거 값이 그대로 나온 문장(2026-12-28 실호출).
  /이미\s*지난\s*(?:날|달|해)[^.!?]*권하지\s*않습니다/u,
  /(?:이|앞)\s*장의\s*(?:목적|근거)|근거\s*묶음/u,
  /빚은\s*남겨\s*두면\s*불어/u,
  /근거[를을]\s*바탕으로\s*(?:내린|한)\s*(?:결론|판단)/u,
  // 한글·한자·로마자가 아닌 글자가 섞인 문장(실호출의 "ꈰ어먹듯"). 무슨 뜻이었는지 되살릴 수 없다.
  /(?![\p{Script=Hangul}\p{Script=Han}\p{Script=Latin}\p{Script=Common}])\p{L}/u,
]);

// 뜻이 있는 문장에 메모 말이 끼면 그 말만 뺀다. 별 이름 뒤 밝기 괄호도 뺀다.
const LEAKED_PHRASES = Object.freeze([
  /이\s*장의\s*목적에\s*따라,?\s*/gu,
  /(?:당장\s*)?(?:앞서\s*요약한\s*(?:대로|것처럼)|앞\s*부분\s*요지에서\s*(?:보듯이?|말했듯이?|본\s*것처럼)),?\s*/gu,
  /이미\s*지난\s*(?:날|달|해)[은는]\s*권하지\s*않(?:으므로|으니|고),?\s*/gu,
  // 연말 상담의 날짜 메모(2026-12-31 실호출: "올해는 0일 남았으니", "올해는 남은 날이 없으므로").
  /(?:이미\s*)?(?:(?:\d{4}년\s*)?12월\s*\d{1,2}일인\s*)?올\s*(?:한\s*)?해는\s*(?:이제\s*)?(?:더\s*이상\s*)?(?:0일(?:이|밖에)?\s*(?:남았|남지\s*않았)|남은\s*날이\s*(?:0일이|없))(?:으므로|으니|기\s*때문에),?\s*/gu,
  /(?<=자미|천기|태양|무곡|천동|염정|천부|태음|탐랑|거문|천상|천량|칠살|파군|문창|문곡|경양|타라|화성|영성)\((?:묘|왕|득|리|평|불|함)\)/gu,
]);

// 뜻이 하나뿐인 확실한 오타만 고친다. 다른 낱말일 수 있는 것("바램"·"안느라")은 건드리지 않는다.
const TYPO_FIXES = Object.freeze([
  [/스스스로/gu, "스스로"], [/짋어/gu, "짊어"], [/됬/gu, "됐"], [/되요(?![가-힣])/gu, "돼요"], [/몇일/gu, "며칠"],
  [/할께/gu, "할게"], [/금새(?=\s)/gu, "금세"], [/오랫만/gu, "오랜만"], [/일일히/gu, "일일이"], [/곰곰히/gu, "곰곰이"], [/희안/gu, "희한"], [/(?<![가-힣])웬지/gu, "왠지"],
  [/홀조(?=[한함하해])/gu, "홀가분"], [/((?:숫자|값|금액|돈|가치)로\s*)환상(?=[하해한할])/gu, "$1환산"],
  // "첫째, 첫 번째 할 일은" 처럼 차례를 두 번 센 곳.
  [/첫째,\s*첫\s*번째(?=\s)/gu, "첫째"], [/둘째,\s*두\s*번째(?=\s)/gu, "둘째"], [/셋째,\s*세\s*번째(?=\s)/gu, "셋째"],
  [/첫째,\s*첫\s*번째(?:로는|로|는|,)\s*/gu, "첫째, "], [/둘째,\s*두\s*번째(?:로는|로|는|,)\s*/gu, "둘째, "], [/셋째,\s*세\s*번째(?:로는|로|는|,)\s*/gu, "셋째, "],
]);
const fixTypos = (text) => TYPO_FIXES.reduce((all, [pattern, word]) => all.replace(pattern, word), text);

// 근거 항목 제목을 출처처럼 댄 말("성공으로 가는 길에서 알려 주듯")을 뺀다. 제목이 문장의 뜻으로 쓰인 곳은 둔다.
function dropSourceNames(text, items) {
  const names = items.map((item) => ROW_NAMES[item.id]).filter(Boolean).map(escapeRegExp).join("|");
  if (!names) return text;
  const list = `(?<![가-힣])(?:${names})(?:[과와]\\s*(?:${names}))*(?:의)?`;
  const kind = "(?:\\s*(?:근거|결과|목록|흐름))";
  const told = "(?:(?:알려|일러|말해|보여)\\s*(?:주듯이?|준\\s*대로|준\\s*것처럼|주는\\s*대로)|말하듯이?|보듯이?|본\\s*것처럼)";
  return [`${list}${kind}?(?:에서|[이가])\\s*${told},?\\s*`, `${list}\\s*근거에서(?:는|도)?,?\\s*`, `${list}${kind}?[을를]\\s*바탕으로(?:\\s*(?:보면|볼\\s*때))?,?\\s*`]
    .reduce((all, pattern) => all.replace(new RegExp(pattern, "gu"), ""), text);
}

// 상담받는 사람의 것을 "내 몫", "나의 가치"로 부른 곳을 "당신의"로 바꾼다. 따옴표 안의 혼잣말과 "시간을 내", "한 달 내"는 둔다.
const QUOTED = /("[^"\n]*"|“[^”\n]*”|'[^'\n]*'|‘[^’\n]*’)/u;
const OWN_THINGS = "(?:몫|일|수입|노동|성과|가치|이름|능력|결과물|작업|재능|실력|값|노력|기술|자리|경험)(?:의|이|가|은|는|을|를|과|와|도|만|에|에서|으로|로|까지|처럼)?(?![가-힣])";
const SELF_IN_BODY = Object.freeze([
  [new RegExp(`(?<![가-힣]|[을를달주년월간일안\\d] )(?:나의|내)(?=\\s${OWN_THINGS})`, "gu"), "당신의"],
  [/(?<![가-힣])내가(?=\s(?:거둔|번|만든|이룬|쌓은|맡은|해낸|투입한|들인|한\s일|가진)(?![가-힣]))/gu, "당신이"],
]);
const callYou = (text) => text.split(QUOTED).map((part, at) => (at % 2 ? part : SELF_IN_BODY.reduce((all, [pattern, word]) => all.replace(pattern, word), part))).join("");

// 별의 힘은 강하거나 약할 때 처음 한 번만 말한다.
const STAR_POWER = /힘이\s*(강한|보통인|약한)\s*(자미|천기|태양|무곡|천동|염정|천부|태음|탐랑|거문|천상|천량|칠살|파군|문창|문곡|경양|타라|화성|영성)/gu;
function trimStarPower(text) {
  const told = new Set();
  return text.replace(STAR_POWER, (all, power, star) => {
    if (power === "보통인" || told.has(star)) return star;
    told.add(star);
    return all;
  });
}

// "다시 맞춘다의", "놓아준다로"처럼 문장꼴 판정 이름에 조사가 바로 붙은 곳은 작은따옴표로 묶는다.
function quoteVerdictNames(text, evidence) {
  const names = (Array.isArray(evidence?.derived) ? evidence.derived : []).map((row) => row?.value?.label)
    .filter((label) => typeof label === "string" && label.endsWith("다"));
  return names.reduce((all, name) => all.replace(
    new RegExp(`(?<!['‘"“가-힣])${escapeRegExp(name)}(?=(?:로|의|가|를|와|에|에서)(?![가-힣]))`, "gu"), `'${name}'`), text);
}

// 앞에서 한 말을 거의 그대로 되풀이한 문장. 해·달·나이 같은 숫자가 다르면 틀이 같아도 다른 말이다. 글자 세 개 묶음이 앞 문장 하나에 이만큼 들어 있으면 같은 말로 본다.
const REPEAT_RATIO = 0.8;
const REPEAT_MIN_CHARS = 25;
const grams = (text) => {
  const flat = String(text).replace(/[^\p{L}\p{N}]/gu, "");
  if (flat.length < REPEAT_MIN_CHARS) return null;
  return { numbers: String(text).match(/\d+/gu) || [], set: new Set(Array.from({ length: flat.length - 2 }, (_, at) => flat.slice(at, at + 3))) };
};
const sentencesOf = (text) => String(text ?? "").split(/\n[ \t]*\n\s*/).flatMap((paragraph) => splitSentences(paragraph).map((part) => part.text));

/** 같은 장이나 앞서 완성된 장(prior)의 문장을 되풀이한 문장을 지운다. 장의 첫 문장은 답이므로 남긴다. */
export function dropRepeatedConceptSentences(text, prior = []) {
  if (typeof text !== "string" || !text.trim()) return text;
  const seen = prior.flatMap(sentencesOf).map(grams).filter(Boolean);
  let first = true;
  return filterSentences(text, (sentence) => {
    const own = grams(sentence);
    const lead = first;
    first = false;
    if (!own) return true;
    const repeated = !lead && seen.some((other) => own.numbers.every((number) => other.numbers.includes(number))
      && [...own.set].filter((gram) => other.set.has(gram)).length / own.set.size >= REPEAT_RATIO);
    if (!repeated) seen.push(own);
    return !repeated;
  });
}

const compact = (text) => String(text ?? "").replace(/\s+/g, "");
const escapeRegExp = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 값 하나를 본문에서 찾을 문자열들로 편다(문자열·숫자·배열·객체).
function valueStrings(value) {
  if (value == null) return [];
  if (typeof value === "string" || typeof value === "number") return [String(value)];
  if (Array.isArray(value)) return value.flatMap(valueStrings);
  if (typeof value === "object") return Object.values(value).flatMap(valueStrings);
  return [];
}

function chapterEvidenceItems(evidence, chapter) {
  const ids = new Set(chapter?.evidence || []);
  return [evidence?.facts, evidence?.derived, evidence?.timing]
    .flatMap((rows) => (Array.isArray(rows) ? rows : []))
    .filter((row) => ids.has(row?.id));
}

// "나 병화, 상대 임수"처럼 두 사람을 나눠 적은 값. 본문은 "당신은 병화, 상대는 임수"로 부르므로 사람을 뺀 값으로도 알아본다.
const PERSON_PREFIX = /^(?:나|내|상대)\s+/u;
const personalValues = (text) => text.split(/[,·]/u).map((part) => part.trim())
  .filter((part) => PERSON_PREFIX.test(part)).map((part) => part.replace(PERSON_PREFIX, ""));

// 한 근거를 본문에서 알아볼 문자열. 한 글자짜리는 우연히 맞기 쉬워 뺀다.
const citeTokens = (item) => [item.label, ...valueStrings(item.value).flatMap((text) => [text, ...personalValues(text)])]
  .map(compact).filter((token) => token.length >= 2);

// 궁의 별은 제목("관록궁의 별") 대신 "관록궁에 자리한 천상"처럼 풀어 쓴 문장도 인용으로 본다. 궁과 별이 한 문장에 있어야 한다.
function citesPalaceStar(item, sentences) {
  const palace = /^(\S+궁)의 별$/u.exec(item.label || "")?.[1];
  const { main, assistant, malefic } = item.detail || {};
  const stars = [main, assistant, malefic].flatMap((rows) => (Array.isArray(rows) ? rows : [])).map((star) => star?.name).filter(Boolean);
  return Boolean(palace) && sentences.some((sentence) => sentence.includes(palace) && stars.some((star) => sentence.includes(star)));
}

// 두 사람의 십성을 서로 바꿔 부른 곳을 근거 값으로 고친다(2026-12-31 실호출: 상대에게 당신은 편재인데 "편관으로"라고 썼다).
const TEN_GOD = "(비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인)";
const PARTICLES = Object.freeze([["으로", "로"], ["이라", "라"], ["이", "가"], ["은", "는"], ["을", "를"], ["과", "와"]]);
function fixPairTenGods(text, evidence) {
  const pair = (Array.isArray(evidence?.facts) ? evidence.facts : []).find((row) => row?.id === "pairTenGods")?.detail;
  if (!pair?.partnerToMe || !pair?.meToPartner || pair.partnerToMe === pair.meToPartner) return text;
  const swap = (source, who, right, wrong) => source.replace(
    new RegExp(`(${who}\\s*)${TEN_GOD}(으로|로|이라|라|이|가|은|는|을|를|과|와)?`, "gu"),
    (all, head, god, particle = "") => {
      if (god !== wrong) return all;
      const forms = PARTICLES.find((row) => row.includes(particle));
      return head + right + (forms ? forms[right.endsWith("재") ? 1 : 0] : particle);
    },
  );
  const mine = swap(text, "상대에게\\s*(?:는\\s*)?당신(?:은|이)", pair.meToPartner, pair.partnerToMe);
  return swap(mine, "당신에게\\s*(?:는\\s*)?상대(?:는|가)", pair.partnerToMe, pair.meToPartner);
}

// 문단이 비면 문단째 지우고, 본문이 통째로 비면 원문을 그대로 둔다.
function filterSentences(text, keep) {
  const pieces = text.split(/(\n[ \t]*\n\s*)/);
  const kept = [];
  for (let index = 0; index < pieces.length; index += 2) {
    const parts = splitSentences(pieces[index]).filter((part) => keep(part.text));
    const paragraph = parts.map((part, at) => part.text + (at < parts.length - 1 ? (part.sep || " ") : "")).join("").trim();
    if (paragraph) kept.push({ text: paragraph, sep: pieces[index + 1] ?? "" });
  }
  if (!kept.length) return text;
  return kept.map((unit, index) => unit.text + (index < kept.length - 1 ? (unit.sep || "\n\n") : "")).join("");
}

/** 금지 문장을 지운다. */
export function dropBannedConceptSentences(text) {
  if (typeof text !== "string" || !text.trim()) return text;
  return filterSentences(text, (sentence) => !BANNED_SENTENCE_PATTERNS.some((pattern) => pattern.test(sentence)));
}

/**
 * 장 하나를 교정하고 검사한다. prior 는 이미 완성된 다른 장의 본문들이다.
 * @returns {{ ok: boolean, issues: Array<{kind:"length"|"evidence"|"contradiction", detail:string}>, body: string }}
 */
export function checkConceptChapter({ body, chapter, budget, evidence, prior = [], measure = countPaidReportBodyChars } = {}) {
  const items = chapterEvidenceItems(evidence, chapter);
  // 근거 값이 든 문장은 면책 교정에서도 지우지 않는다.
  const scrubber = createHedgeScrubber({ facts: items.flatMap((item) => [item.label, ...valueStrings(item.value)]).filter(Boolean) });
  const scrubbed = scrubber.scrub(String(body ?? "")).text;
  const cleaned = fixTypos(dropBannedConceptSentences(LEAKED_PHRASES.reduce((all, pattern) => all.replace(pattern, ""), scrubbed)));
  const named = trimStarPower(callYou(dropSourceNames(cleaned, items)));
  const full = quoteVerdictNames(fixPairTenGods(named, evidence), evidence);
  const required = Math.min(CONCEPT_MIN_CITED_EVIDENCE, items.length);
  const citedIn = (value) => {
    const whole = compact(value);
    const sentences = splitSentences(value).map((part) => part.text);
    return items.filter((item) => citeTokens(item).some((token) => whole.includes(token)) || citesPalaceStar(item, sentences));
  };
  // 되풀이를 지우다 근거 인용이 모자라게 되면 지우지 않는다.
  const trimmed = dropRepeatedConceptSentences(full, prior);
  const text = citedIn(trimmed).length < Math.min(required, citedIn(full).length) ? full : trimmed;
  const flat = compact(text);
  const issues = [];

  const minChars = Number(budget?.minChars) || 0;
  const chars = measure(text);
  if (minChars > 0 && chars < minChars) issues.push({ kind: "length", detail: `${chars}/${minChars}` });

  const cited = citedIn(text);
  if (cited.length < required) {
    issues.push({ kind: "evidence", detail: `${cited.length}/${required} (${cited.map((item) => item.id).join(",") || "없음"})` });
  }

  // facts 의 exclusive(같은 종류의 다른 후보 값)가 "label + 조사 + 후보" 로 나오면 근거와 어긋난 것이다.
  for (const fact of Array.isArray(evidence?.facts) ? evidence.facts : []) {
    if (!fact?.label || !Array.isArray(fact.exclusive)) continue;
    const own = new Set(valueStrings(fact.value).map(compact));
    for (const other of fact.exclusive.map(compact)) {
      if (!other || own.has(other)) continue;
      const pattern = new RegExp(`${escapeRegExp(compact(fact.label))}(?:이|가|은|는|도|의|[:=])?${escapeRegExp(other)}`, "u");
      if (pattern.test(flat)) issues.push({ kind: "contradiction", detail: `${fact.id}: ${fact.label} ${other}` });
    }
  }

  return { ok: issues.length === 0, issues, body: text };
}

/** 상담 전체에서 허용하는 보강 횟수 = 장 수(장마다 최대 한 번). 절반일 때는 뒤쪽 장이 짧은 채로 나갔다. */
export function repairBudget(product) {
  return product?.chapters?.length || 0;
}
