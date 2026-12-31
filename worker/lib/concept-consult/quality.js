// 컨셉 상담 장 단위 품질 검사(순수 함수, LLM 재호출 없이 판정). 설계: docs/plans/concept-consult/02-framework.md 6절.
// 금지 표현은 거부하지 않고 결정적으로 교정한다. issues 는 보강이 필요한 것(분량·근거 인용·입력 모순)만 담는다.
import { createHedgeScrubber, splitSentences } from "../../../lib/consultation/hedge-scrub.mjs";
import { countPaidReportBodyChars } from "../paid-report-quality.js";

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

/** 금지 문장을 지운다. 문단이 비면 문단째 지우고, 본문이 통째로 비면 원문을 그대로 둔다. */
export function dropBannedConceptSentences(text) {
  if (typeof text !== "string" || !text.trim()) return text;
  const pieces = text.split(/(\n[ \t]*\n\s*)/);
  const kept = [];
  for (let index = 0; index < pieces.length; index += 2) {
    const parts = splitSentences(pieces[index])
      .filter((part) => !BANNED_SENTENCE_PATTERNS.some((pattern) => pattern.test(part.text)));
    const paragraph = parts.map((part, at) => part.text + (at < parts.length - 1 ? (part.sep || " ") : "")).join("").trim();
    if (paragraph) kept.push({ text: paragraph, sep: pieces[index + 1] ?? "" });
  }
  if (!kept.length) return text;
  return kept.map((unit, index) => unit.text + (index < kept.length - 1 ? (unit.sep || "\n\n") : "")).join("");
}

/**
 * 장 하나를 교정하고 검사한다.
 * @returns {{ ok: boolean, issues: Array<{kind:"length"|"evidence"|"contradiction", detail:string}>, body: string }}
 */
export function checkConceptChapter({ body, chapter, budget, evidence, measure = countPaidReportBodyChars } = {}) {
  const items = chapterEvidenceItems(evidence, chapter);
  // 근거 값이 든 문장은 면책 교정에서도 지우지 않는다.
  const scrubber = createHedgeScrubber({ facts: items.flatMap((item) => [item.label, ...valueStrings(item.value)]).filter(Boolean) });
  const scrubbed = scrubber.scrub(String(body ?? "")).text;
  const text = fixPairTenGods(dropBannedConceptSentences(LEAKED_PHRASES.reduce((all, pattern) => all.replace(pattern, ""), scrubbed)), evidence);
  const flat = compact(text);
  const issues = [];

  const minChars = Number(budget?.minChars) || 0;
  const chars = measure(text);
  if (minChars > 0 && chars < minChars) issues.push({ kind: "length", detail: `${chars}/${minChars}` });

  const required = Math.min(CONCEPT_MIN_CITED_EVIDENCE, items.length);
  const cited = items.filter((item) => citeTokens(item).some((token) => flat.includes(token)));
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

/** 상담 전체에서 허용하는 보강 횟수 = 장 수의 절반(내림). */
export function repairBudget(product) {
  return Math.floor((product?.chapters?.length || 0) / 2);
}
