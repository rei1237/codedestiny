// 초융합 v3(councilVersion)·영냥이 정확도 계층(accuracyVersion) 결과의 결정적 품질 교정.
//
// 🔴 교정만 한다. 거부·재생성 경로를 새로 만들지 않는다(LLM 규칙 17: 결과가 안 나오는 것이 최악).
//    - 문장은 지우되 필드·문단·장을 비우지 않는다. 지울 문장이 원문 분량의 일정 비율을 넘으면 앞에서부터
//      예산 안의 것만 지우고 나머지는 둔다(빈 장보다 거친 문장이 낫다).
//    - v2·life-20261130 결과는 호출부가 아예 부르지 않는다(바이트 불변).
//
// 규칙(오탐 최소, 잴 수 있는 것만)
//   1. 근거 정합 — 한 체계 장(또는 한 체계 화자의 회의 발언)이 다른 체계 전용 용어(대운·다샤·명궁·어스펙트…)를
//      출처 표시 없이 쓰면 그 문장을 지운다. 그 체계 이름·화자 이름을 같이 밝히면 인용으로 보고 둔다.
//      자미 주성·타로 카드처럼 닫힌 목록은, 엔진 근거가 그 목록을 담고 있는데 언급한 이름이 근거에 없을 때만 지운다.
//   2. 시기 정합 — 본문 연도가 (현재+1년 이하 | 질문 속 연도 | 체계·종류별 현재·다음 시기 행 | 인용 행 | 동조 구간·연도)에
//      없으면 그 문장을 지운다. 체계 장은 그 체계의 행만 본다.
//      나이는 엔진에 나이 구간 행이 있을 때만 본다. 타로 장·타로 화자 발언의 날짜·연도는 전부 지운다.
//   3. 토론 품질(초융합 회의만) — 상충 영역 대비 반론, 근거 없는 발언 비율, 발언 간 중복률. 소프트 이슈로만 쓴다.
//   4. 말투 — '~냥'은 영냥이 전용이다. 초융합 마스터 본문·회의 발언 끝의 '냥'은 떼어 낸다.
//   5. 되풀이 — 같은 필드(초융합)·장(영냥이) 안에서 정규화 문장이 완전히 같으면 첫 등장만 두고 지운다(짧은 상투구 제외).
import { buildTimingRows, timingRowRange } from "../../lib/fusion-council/timing-concordance.mjs";
import { chartsFromFusionContext } from "../../lib/fusion-council/chart-facts.mjs";
import { COUNCIL_SPEAKER_NAMES, COUNCIL_SPEAKER_SYSTEMS, fusionCouncilEvidenceFor } from "../../lib/fusion-council/council-v3.mjs";
import { scrubFusionSection, scrubFusionText } from "./fusion-group-plan.js";

export const FUSION_QUALITY_KEEP_RATIO = 0.85;
export const LIFE_QUALITY_KEEP_RATIO = 0.9;
export const COUNCIL_DEBATE_THRESHOLDS = Object.freeze({ unsupportedRatio: 0.5, duplicateRatio: 0.6, minLineChars: 20 });

const SYSTEMS = ["saju", "ziwei", "vedic", "sukuyo", "astrology", "tarot"];
// 다른 체계가 쓰면 그 체계 근거를 끌어온 것으로 볼 수 있는 전용 용어. 일상어와 겹치는 낱말(세운·상관·유년·화기·태양…)은 넣지 않는다.
const EXCLUSIVE_TERMS = Object.freeze({
  saju: /대운|일간(?!지)|일주(?!일)|십성|십신|용신|격국|월령|식신|편재|정재|편관|편인|겁재/u,
  ziwei: /명궁|대한(?!민국)|화록|화권|화과|자미성|무곡|염정|탐랑|거문(?!고)|칠살|파군|천량/u,
  vedic: /다샤|나크샤트라|낙샤트라|라그나/u,
  astrology: /어스펙트|트라인|섹스타일|오포지션|컨정션/u,
  sukuyo: /본명숙|영친|업태|안괴|우친/u,
  tarot: /정방향|역방향|아르카나/u,
});
// 출처 표시: 이 이름이 같은 문장에 있으면 인용·비교로 본다.
const SYSTEM_LABELS = Object.freeze({
  saju: /사주|명리/u, ziwei: /자미/u, vedic: /베다|베딕|인도\s?점성/u, astrology: /서양\s?점성|점성술/u, sukuyo: /숙요/u, tarot: /타로/u,
});
const ZIWEI_STARS = ["자미", "천기", "태양", "무곡", "천동", "염정", "천부", "태음", "탐랑", "거문", "천상", "천량", "칠살", "파군"];
const ZIWEI_DISTINCT = /(무곡|염정|탐랑|거문(?!고)|칠살|파군|천량)/gu;
const TAROT_DISTINCT = /(마법사|여사제|여황제|황제|교황|연인|전차|은둔자|운명의 수레바퀴|매달린 사람|절제|악마|심판)\s?카드/gu;
// 2100년대까지 본다(그 너머는 상담 문장에 나올 일이 없다).
const YEAR = /(?<!\d)((?:19|20|21)\d{2})\s?년/gu;
// '세대'·'세기'는 나이가 아니다.
const AGE = /(?<!\d)(\d{1,3})\s?(?:세(?!대|기)|살)/gu;
const TAROT_DATE = /(?<!\d)(?:19|20|21)\d{2}\s?년|(?<!\d)\d{1,2}\s?월\s?\d{1,2}\s?일|(?<!\d)\d{1,2}\s?월(?:에|부터|까지|쯤|경|중|말|초)/u;
// '마냥'(부사)은 어미가 아니다.
const NYANG = /(?<=[가-힣])(?<!마)냥(?=[.!?~…]*\s*$)|(?<=[가-힣])(?<!마)냥(?=[.!?~…]+)/gu;
const SENTENCES = /[^.!?。！？\n]+(?:[.!?。！？]+["'”’)\]」』]*)?\s*/gu;

const sentencesOf = (value) => String(value || "").split("\n").flatMap((line) => line.match(SENTENCES) || []).map((s) => s.trim()).filter(Boolean);
const keyOf = (sentence) => String(sentence || "").replace(/\s+/g, " ").trim();
const kstYear = (now) => new Date(new Date(now).getTime() + 9 * 3600000).getUTCFullYear();

/** 근거 직렬화 — 닫힌 목록의 이름이 근거에 있는지 볼 때만 쓴다. */
function evidenceText(value) {
  try { return JSON.stringify(value ?? "") || ""; } catch { return ""; }
}

/** 문장이 own 체계 밖 전용 용어를 출처 없이 쓰는가. attribution 은 화자 이름 등 추가 출처 표시. */
export function foreignEvidenceTerm(sentence, ownSystems = [], attribution = []) {
  for (const system of SYSTEMS) {
    if (ownSystems.includes(system)) continue;
    const hit = sentence.match(EXCLUSIVE_TERMS[system]);
    if (!hit) continue;
    // 같은 낱말을 own 체계도 쓰는 경우는 없도록 목록을 짰지만, own 전용어로도 잡히면 판단하지 않는다.
    if (ownSystems.some((own) => EXCLUSIVE_TERMS[own].test(hit[0]))) continue;
    if (SYSTEM_LABELS[system].test(sentence) || attribution.some((name) => name && sentence.includes(name))) continue;
    return { system, term: hit[0] };
  }
  return null;
}

/** 닫힌 목록 이름이 근거에 없는가. 근거가 그 목록을 하나도 담지 않으면(잴 수 없으면) 보지 않는다. */
export function absentEvidenceName(sentence, ownSystems = [], evidenceBySystem = {}) {
  if (ownSystems.includes("ziwei")) {
    const data = evidenceBySystem.ziwei || "";
    if (ZIWEI_STARS.some((star) => data.includes(star))) {
      for (const match of sentence.matchAll(ZIWEI_DISTINCT)) if (!data.includes(match[1])) return { system: "ziwei", name: match[1] };
    }
  }
  if (ownSystems.includes("tarot")) {
    const data = evidenceBySystem.tarot || "";
    if (/[가-힣]/u.test(data)) {
      for (const match of sentence.matchAll(TAROT_DISTINCT)) if (!data.includes(match[1])) return { system: "tarot", name: match[1] };
    }
  }
  return null;
}

const LONG_KINDS = new Set(["대운", "대한", "마하다샤"]);
const CONCORDANCE_SPAN_YEARS = 10;
const yearOf = (value) => (/^\d{4}/.test(String(value || "")) ? Number(String(value).slice(0, 4)) : null);

/**
 * 시기 허용 범위. rows 는 timing-concordance 행(엔진 값).
 * 허용: 과거·올해·내년(KST) | 질문 속 연도 | 체계·종류별 현재 행과 다음 행 | 인용된 행(citedIds: 의견 window·councilEvidence.timingRows)
 *       | 동조 구간(zones) | 큰 주기가 둘 이상 체계에서 같은 해에 바뀌는 해(올해~+10년).
 * 평생 행 전체를 허용하면 대운·대한·마하다샤가 출생~2100년대를 덮어 미래 연도 교정이 무력해진다(2026-12 mock 평가 결함 ①).
 * 과거 연도는 출생·경험 회상일 수 있어 지우지 않는다(보수적).
 */
export function buildTimingAllowance({ rows = [], now = new Date(), question = "", citedIds = [], zones = [] } = {}) {
  const current = kstYear(now);
  const at = new Date(now).getTime();
  const spans = [];
  const ages = [];
  const groups = new Map();
  const cited = new Set(citedIds.filter(Boolean));
  const addSpan = ([start, end]) => spans.push([new Date(start).getUTCFullYear(), new Date(end - 1).getUTCFullYear()]);
  for (const row of rows) {
    if (row?.precision === "age") {
      const start = Number(row.startAge ?? row.age), end = Number(row.endAge ?? row.age);
      if (Number.isFinite(start) && Number.isFinite(end)) ages.push([start, end]);
      continue;
    }
    const range = timingRowRange(row);
    if (!range || !Number.isFinite(range[0]) || !Number.isFinite(range[1])) continue;
    if (row.id && cited.has(row.id)) addSpan(range);
    const key = `${row.system || ""}|${row.kind || ""}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ row, range });
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.range[0] - b.range[0]);
    const live = list.find(({ range }) => range[0] <= at && at < range[1]);
    const next = list.find(({ range }) => range[0] > at);
    if (live) addSpan(live.range);
    if (next) addSpan(next.range);
  }
  for (const zone of zones || []) {
    const a = yearOf(zone?.start), b = yearOf(zone?.end);
    if (a !== null && b !== null) spans.push([a, b]);
  }
  const starts = new Map();
  for (const row of rows) {
    const y = yearOf(row?.start);
    if (!LONG_KINDS.has(row?.kind) || y === null || y < current || y > current + CONCORDANCE_SPAN_YEARS) continue;
    if (!starts.has(y)) starts.set(y, new Set());
    starts.get(y).add(row.system);
  }
  const concordant = new Set([...starts].filter(([, systems]) => systems.size >= 2).map(([y]) => y));
  const asked = new Set([...String(question || "").matchAll(/(?<!\d)((?:19|20|21)\d{2})(?!\d)/gu)].map((m) => Number(m[1])));
  return {
    current,
    yearAllowed: (year) => year <= current + 1 || asked.has(year) || concordant.has(year) || spans.some(([a, b]) => a <= year && year <= b),
    ageAllowed: (age) => !ages.length || ages.some(([a, b]) => a <= age && age <= b),
  };
}

/** 문장의 시기 결함. tarot 이면 날짜·연도 언급 자체가 결함이다. */
export function timingDefect(sentence, allowance, { tarot = false } = {}) {
  if (tarot) return TAROT_DATE.test(sentence) ? { kind: "tarot-date" } : null;
  if (!allowance) return null;
  for (const match of sentence.matchAll(YEAR)) {
    const year = Number(match[1]);
    if (!allowance.yearAllowed(year)) return { kind: "year", year };
  }
  for (const match of sentence.matchAll(AGE)) {
    const age = Number(match[1]);
    if (age > 0 && age < 120 && !allowance.ageAllowed(age)) return { kind: "age", age };
  }
  return null;
}

/** '~냥' 어미를 뗀다(초융합 마스터 전용). 바뀐 횟수와 함께 돌려준다. */
export function stripNyangEndings(value) {
  if (typeof value !== "string" || !value.includes("냥")) return { text: value, count: 0 };
  let count = 0;
  const text = value.replace(NYANG, () => { count += 1; return ""; });
  return { text, count };
}

/**
 * 결정적 오타 교정(초융합 v3). 과교정 위험이 없는 확실한 오타만 둔다.
 * 🔴 2026-12-06 실호출 2회: "호흡을 가듬고/가듬는/가듬으세요" 8건(→ 가다듬-). '가듬'으로 시작하는 표준어 낱말은 없다.
 * 🔴 2026-12-10 실호출: "기존의 과부화를 정리하고"(→ 과부하). '과부화'는 표준어 낱말이 아니다.
 */
const FUSION_TYPO_FIXES = Object.freeze([[/(?<![가-힣])가듬(?=[가-힣])/gu, "가다듬"], [/과부화/gu, "과부하"]]);
export function fixFusionTypos(value) {
  if (typeof value !== "string" || !value) return { text: value, count: 0 };
  let count = 0;
  let text = value;
  for (const [pattern, replacement] of FUSION_TYPO_FIXES) text = text.replace(pattern, () => { count += 1; return replacement; });
  return { text, count };
}

/**
 * 결정적 호칭 교정(초융합 v3). v3 계약은 존댓말 '당신'이다.
 * 🔴 2026-12-06 실호출 2회차: "질문자께서" 5건, "질문자님을/의" 3건(타로·핵심 요약·판정 근거·맺음·연애 장).
 * 높임 표지(님·분·께서·께)가 붙은 2인칭 쓰임만 바꾼다. '질문자님'·'질문자분'→'당신'은 받침이 같아 뒤 조사가 그대로 맞고,
 * '께서'→'이'(께서는→은), '께'→'에게'로 조사를 맞춘다. 맨 '질문자'는 3인칭(타로 포지션 이름 등)일 수 있고 조사까지 바꿔야 해서 두지 않는다.
 */
const FUSION_ADDRESS_FIXES = Object.freeze([
  [/(?<![가-힣])질문자(?:님|분)?께서(는|도|만)?(?![가-힣])/gu, (_, tail) => `당신${tail === "는" ? "은" : tail || "이"}`],
  [/(?<![가-힣])질문자(?:님|분)?께(는|도|만)?(?![가-힣])/gu, (_, tail) => `당신에게${tail || ""}`],
  [/(?<![가-힣])질문자(?:님|분)/gu, () => "당신"],
]);
export function fixFusionAddress(value) {
  if (typeof value !== "string" || !value.includes("질문자")) return { text: value, count: 0 };
  let count = 0;
  let text = value;
  for (const [pattern, replace] of FUSION_ADDRESS_FIXES) text = text.replace(pattern, (...args) => { count += 1; return replace(...args); });
  return { text, count };
}

/** 같은 장 안에서 되풀이를 볼 최소 길이(공백 뺀 글자). 짧은 상투구("천천히 가세요.")는 되풀이돼도 둔다. */
export const DUPLICATE_MIN_CHARS = 10;

/** 같은 필드·장 안에서 정규화 문장이 완전히 같은 것 → 등장 횟수(2 이상만). */
export function duplicateSentenceCounts(sentences) {
  const counts = new Map();
  for (const sentence of sentences) {
    const key = keyOf(sentence);
    if (key.replace(/\s/g, "").length < DUPLICATE_MIN_CHARS) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return new Map([...counts].filter(([, count]) => count >= 2));
}

/**
 * 지울 것을 원문 분량의 (1-keepRatio) 예산 안에서 고른다. 결함 문장(전부 지움)을 먼저, 되풀이(첫 번째만 두고 뒤를 지움)를 다음에.
 * @returns {{ all: Set<string>, dup: Map<string, number> }}
 */
function planDrops(flagged, duplicates, totalChars, keepRatio) {
  const budget = totalChars * (1 - keepRatio);
  const all = new Set();
  const dup = new Map();
  let used = 0;
  for (const [sentence] of flagged) {
    const key = keyOf(sentence);
    if (all.has(key) || used + key.length > budget) continue;
    all.add(key);
    used += key.length;
  }
  for (const [key, count] of duplicates) {
    const cost = key.length * (count - 1);
    if (all.has(key) || used + cost > budget) continue;
    dup.set(key, count);
    used += cost;
  }
  return { all, dup };
}

/** 문서 순서대로 불리는 판정기. 되풀이 문장은 첫 등장만 두고, 본문 등장 수를 넘긴 호출(제목·요점)은 둔다. */
function dropPredicate({ all, dup }) {
  const seen = new Map();
  return (sentence) => {
    const key = keyOf(sentence);
    if (all.has(key)) return true;
    const total = dup.get(key);
    if (!total) return false;
    const index = seen.get(key) || 0;
    seen.set(key, index + 1);
    return index >= 1 && index < total;
  };
}

const dropKinds = (flagged, plan) => [...new Set([
  ...flagged.filter(([s]) => plan.all.has(keyOf(s))).map(([, d]) => d.kind || d.system),
  ...(plan.dup.size ? ["duplicate"] : []),
])];
const dropCount = (plan) => plan.all.size + [...plan.dup.values()].reduce((sum, count) => sum + count - 1, 0);

const proseOfSection = (value) => (typeof value === "string" ? value : typeof value?.content === "string" ? value.content : "");

/** 한 필드(문자열 또는 {content,...})에서 결함·되풀이 문장을 예산 안에서 지운다. 비게 되면 원본을 둔다. */
function scrubValue(value, isDefect, keepRatio, tally, key) {
  const prose = proseOfSection(value);
  if (!prose) return value;
  const sentences = sentencesOf(prose);
  const flagged = [];
  for (const sentence of sentences) {
    const defect = isDefect(sentence);
    if (defect) flagged.push([sentence, defect]);
  }
  const duplicates = duplicateSentenceCounts(sentences);
  if (!flagged.length && !duplicates.size) return value;
  const plan = planDrops(flagged, duplicates, prose.length, keepRatio);
  if (!plan.all.size && !plan.dup.size) { tally.push({ key, kept: flagged.length + duplicates.size, removed: 0 }); return value; }
  const isBad = dropPredicate(plan);
  const next = typeof value === "string" ? scrubFusionText(value, isBad) : scrubFusionSection(value, isBad);
  if (!proseOfSection(next).trim()) return value;
  tally.push({ key, removed: dropCount(plan), kinds: dropKinds(flagged, plan) });
  return next;
}

/** 초융합 컨텍스트의 체계별 근거 직렬화(닫힌 목록 검사용). */
function fusionEvidenceBySystem(context) {
  const out = {};
  for (const system of SYSTEMS) out[system] = evidenceText(context?.systems?.[system]);
  out.tarot += evidenceText(context?.tarotSpread?.cards);
  return out;
}

/**
 * 초융합 v3 조립본 교정. composed 를 제자리에서 고치고 보고를 돌려준다.
 * @param {object} composed 2단계 조립본
 * @param {object} context 계산 컨텍스트(councilVersion 이 있는 것만 호출)
 * @param {{ proseKeys: string[], now?: Date }} options proseKeys 는 호출부의 본문 키(FUSION_PROSE_KEYS)
 */
export function applyFusionCouncilQuality(composed, context, { proseKeys = [], now = new Date() } = {}) {
  const report = { sections: [], turns: { removed: 0, corrected: 0 }, nyang: 0, typos: 0, address: 0 };
  if (!composed || typeof composed !== "object") return report;
  const allowanceFor = fusionAllowanceFactory(composed, context, now);
  const allowance = allowanceFor(null);
  const evidence = fusionEvidenceBySystem(context);
  for (const key of proseKeys) {
    const verdict = key === "finalVerdict";
    const value = verdict ? composed.finalVerdict?.rationale : composed[key];
    if (!proseOfSection(value)) continue;
    const system = SYSTEMS.find((name) => key === `${name}Section`);
    const own = system ? [system] : null;
    // 체계 장은 그 체계의 시기 행만, 종합 장은 모든 체계의 행을 기준으로 본다.
    const sectionAllowance = own ? allowanceFor(own) : allowance;
    const isDefect = (sentence) => (own && (foreignEvidenceTerm(sentence, own) || absentEvidenceName(sentence, own, evidence)))
      || timingDefect(sentence, sectionAllowance, { tarot: system === "tarot" });
    let next = scrubValue(value, isDefect, FUSION_QUALITY_KEEP_RATIO, report.sections, key);
    const nyang = stripNyangEndings(proseOfSection(next));
    if (nyang.count) {
      report.nyang += nyang.count;
      next = typeof next === "string" ? nyang.text : { ...next, content: nyang.text };
    }
    const typos = fixFusionTypos(proseOfSection(next));
    if (typos.count) {
      report.typos += typos.count;
      next = typeof next === "string" ? typos.text : { ...next, content: typos.text };
    }
    const address = fixFusionAddress(proseOfSection(next));
    if (address.count) {
      report.address += address.count;
      next = typeof next === "string" ? address.text : { ...next, content: address.text };
    }
    if (next !== value) {
      if (verdict) composed.finalVerdict = { ...composed.finalVerdict, rationale: next };
      else composed[key] = next;
    }
  }
  if (composed.council && Array.isArray(composed.council.turns)) {
    const fixed = correctCouncilTurns(composed.council, { allowance, allowanceFor, evidence });
    composed.council = fixed.council;
    report.turns = { removed: fixed.removed, corrected: fixed.corrected };
    report.nyang += fixed.nyang;
    const fix = (value) => {
      const out = fixFusionTypos(value);
      report.typos += out.count;
      const addressed = fixFusionAddress(out.text);
      report.address += addressed.count;
      return addressed.text;
    };
    composed.council = {
      ...composed.council,
      ...(typeof composed.council.consensus === "string" ? { consensus: fix(composed.council.consensus) } : {}),
      turns: composed.council.turns.map((turn) => (typeof turn?.line === "string" ? { ...turn, line: fix(turn.line) } : turn)),
    };
  }
  return report;
}

export function fusionTimingRows(context) {
  try { return buildTimingRows(chartsFromFusionContext(context)).rows || []; } catch { return []; }
}

/**
 * 초융합 시기 허용 범위 공장. systems 가 null 이면 모든 체계 행, 아니면 그 체계 행·그 체계가 낀 동조 구간만.
 * 인용 행은 1단계 의견 window 와 councilEvidence.timingRows 다(근거층을 못 만들면 인용 없이 현재·다음 행만).
 */
export function fusionAllowanceFactory(composed, context, now = new Date()) {
  const rows = fusionTimingRows(context);
  let evidence = null;
  try { evidence = fusionCouncilEvidenceFor(context, composed); } catch { evidence = null; }
  const citedIds = [...(evidence?.opinions || []).map((opinion) => opinion?.window), ...(evidence?.timingRows || []).map((row) => row?.id)].filter(Boolean);
  const zones = Array.isArray(evidence?.zones) ? evidence.zones : [];
  const question = context?.customerQuestion;
  const memo = new Map();
  return (systems) => {
    const key = systems ? [...systems].sort().join(",") : "*";
    if (!memo.has(key)) {
      memo.set(key, buildTimingAllowance({
        rows: systems ? rows.filter((row) => systems.includes(row.system)) : rows,
        zones: systems ? zones.filter((zone) => (zone.systems || []).some((system) => systems.includes(system))) : zones,
        now, question, citedIds,
      }));
    }
    return memo.get(key);
  };
}

/**
 * 회의 발언 교정. 발언 안의 결함 문장을 지우고, 비면 그 발언을 뺀다. 체계 화자 발언이 둘 미만으로 줄면
 * 발언은 빼지 않고 원문을 둔다(회의가 무너지는 것보다 낫다). '~냥'은 모든 발언·합의·갈림 요약에서 뗀다.
 */
export function correctCouncilTurns(council, { allowance, allowanceFor = null, evidence = {} } = {}) {
  let removed = 0, corrected = 0, nyang = 0;
  const strip = (value) => { const out = stripNyangEndings(value); nyang += out.count; return out.text; };
  const names = COUNCIL_SPEAKER_NAMES;
  const turns = council.turns.map((turn) => {
    const own = COUNCIL_SPEAKER_SYSTEMS[turn.speaker];
    const others = Object.entries(names).filter(([speaker]) => speaker !== turn.speaker && speaker !== "chair").map(([, name]) => name);
    const tarot = Boolean(own && own.length === 1 && own[0] === "tarot");
    const isDefect = (sentence) => (own && (foreignEvidenceTerm(sentence, own, others) || absentEvidenceName(sentence, own, evidence)))
      || timingDefect(sentence, own && allowanceFor ? allowanceFor(own) : allowance, { tarot });
    const line = String(turn.line || "");
    const flagged = sentencesOf(line).filter((sentence) => isDefect(sentence));
    let next = flagged.length ? scrubFusionText(line, (sentence) => flagged.some((bad) => keyOf(bad) === keyOf(sentence))) : line;
    if (next !== line) corrected += 1;
    next = strip(next);
    return { ...turn, line: next };
  });
  const kept = turns.filter((turn) => String(turn.line || "").trim());
  const speakers = (list) => list.filter((turn) => turn.speaker !== "chair").length;
  let finalTurns;
  if (speakers(kept) >= 2) {
    removed = turns.length - kept.length;
    finalTurns = kept;
  } else {
    // 비울 수 없다: 원문 발언(말투 교정만)으로 되돌린다.
    corrected = 0;
    finalTurns = council.turns.map((turn) => ({ ...turn, line: stripNyangEndings(String(turn.line || "")).text }));
  }
  return {
    council: {
      ...council,
      turns: finalTurns,
      ...(typeof council.consensus === "string" ? { consensus: strip(council.consensus) } : {}),
      ...(Array.isArray(council.split) ? { split: council.split.map((item) => ({ ...item, ...(typeof item?.summary === "string" ? { summary: strip(item.summary) } : {}) })) } : {}),
    },
    removed,
    corrected,
    nyang,
  };
}

// ── 토론 품질(소프트) ────────────────────────────────────────────────
const trigramsOf = (value) => {
  const clean = String(value || "").replace(/[^\p{L}\p{N}]/gu, "");
  return new Set(Array.from({ length: Math.max(0, clean.length - 2) }, (_, i) => clean.slice(i, i + 3)));
};

/**
 * 회의 토론 지표. matrix 는 councilEvidence.matrix(buildAgreementMatrix().domains 를 담은 것).
 * contested = 갈림(split)이거나 conflict 칸이 있는 영역. rebutted = 그 영역에 split 항목이 있거나 서로 다른 체계 화자 둘 이상이 발언.
 */
export function councilDebateMetrics(council, matrix) {
  const turns = Array.isArray(council?.turns) ? council.turns : [];
  const speaking = turns.filter((turn) => turn?.speaker && turn.speaker !== "chair");
  const domains = matrix?.domains || {};
  const contested = Object.entries(domains)
    .filter(([, entry]) => entry?.status === "split" || Object.values(entry?.cells || {}).includes("conflict"))
    .map(([domain]) => domain);
  const splitDomains = new Set((council?.split || []).map((item) => item?.domain).filter(Boolean));
  const rebutted = contested.filter((domain) => splitDomains.has(domain)
    || new Set(speaking.filter((turn) => turn.domain === domain).map((turn) => turn.speaker)).size >= 2);
  const unsupported = speaking.filter((turn) => !Array.isArray(turn.evidenceIds) || !turn.evidenceIds.length).length;
  let duplicateRatio = 0;
  const grams = speaking.filter((turn) => String(turn.line || "").length >= COUNCIL_DEBATE_THRESHOLDS.minLineChars).map((turn) => trigramsOf(turn.line));
  for (let i = 0; i < grams.length; i += 1) {
    for (let j = i + 1; j < grams.length; j += 1) {
      const [a, b] = grams[i].size <= grams[j].size ? [grams[i], grams[j]] : [grams[j], grams[i]];
      if (!a.size) continue;
      let shared = 0;
      for (const gram of a) if (b.has(gram)) shared += 1;
      duplicateRatio = Math.max(duplicateRatio, shared / a.size);
    }
  }
  return {
    turns: speaking.length,
    contested,
    rebutted,
    rebuttalCoverage: contested.length ? rebutted.length / contested.length : 1,
    unsupportedRatio: speaking.length ? unsupported / speaking.length : 0,
    duplicateRatio: Math.round(duplicateRatio * 1000) / 1000,
  };
}

/** 지표 → 소프트 이슈 사유. 비어 있으면 이슈 없음. */
export function councilDebateReasons(metrics) {
  if (!metrics || !metrics.turns) return [];
  const reasons = [];
  const missing = metrics.contested.filter((domain) => !metrics.rebutted.includes(domain));
  if (missing.length) reasons.push(`상충 영역 반론 없음: ${missing.join(", ")}`);
  if (metrics.unsupportedRatio > COUNCIL_DEBATE_THRESHOLDS.unsupportedRatio) reasons.push(`근거 없는 발언 ${Math.round(metrics.unsupportedRatio * 100)}%`);
  if (metrics.duplicateRatio > COUNCIL_DEBATE_THRESHOLDS.duplicateRatio) reasons.push(`발언 중복 ${Math.round(metrics.duplicateRatio * 100)}%`);
  return reasons;
}

// ── 영냥이 정확도 계층 ───────────────────────────────────────────────
const LIFE_SYSTEM_CHAPTER = /^life-(saju|ziwei|vedic|sukuyo|astrology|tarot)-(structure|conditions)$/;

/** 영냥이 장의 단일 체계(체계 장이면). 교차 장·일반 장은 null. */
export function lifeChapterSystem(chapter) {
  const match = LIFE_SYSTEM_CHAPTER.exec(String(chapter?.key || ""));
  return match && Array.isArray(chapter?.systems) && chapter.systems.length === 1 && chapter.systems[0] === match[1] ? match[1] : null;
}

/**
 * 영냥이 accuracyVersion 장 교정. blocks[].paragraphs·analysis[] 의 결함 문장을 예산(10%) 안에서 지운다.
 * 요약·예시·조언 등 필수 필드는 건드리지 않는다. 문단이 비면 원문 문단을 둔다.
 * @param {any} body
 * @param {{ chapter?: any, contexts?: Record<string, any>, asOf?: string, question?: string }} [options]
 * @returns {{ body: any, removed: number, kinds: string[] }}
 */
export function correctLifeAccuracyChapter(body, { chapter, contexts = {}, asOf, question = "" } = {}) {
  if (!body || typeof body !== "object" || !chapter?.accuracyVersion) return { body, removed: 0, kinds: [] };
  const systems = (chapter.systems || []).filter((system) => contexts[system]);
  const charts = Object.fromEntries(systems.map((system) => [system, contexts[system]]));
  let rows = [];
  try { rows = (buildTimingRows(charts).rows || []).filter((row) => systems.includes(row.system)); } catch { rows = []; }
  const allowance = asOf ? buildTimingAllowance({ rows, now: new Date(`${String(asOf).slice(0, 10)}T00:00:00+09:00`), question }) : null;
  const own = lifeChapterSystem(chapter);
  const evidence = Object.fromEntries(SYSTEMS.map((system) => [system, evidenceText(contexts[system]?.facts)]));
  const isDefect = (sentence) => (own && (foreignEvidenceTerm(sentence, [own]) || absentEvidenceName(sentence, [own], evidence)))
    || timingDefect(sentence, allowance, { tarot: own === "tarot" });
  const paragraphs = [
    ...(Array.isArray(body.blocks) ? body.blocks.flatMap((block) => (Array.isArray(block?.paragraphs) ? block.paragraphs : [])) : []),
    ...(Array.isArray(body.analysis) ? body.analysis : []),
  ].filter((p) => typeof p === "string");
  const total = paragraphs.reduce((sum, p) => sum + p.length, 0);
  const flagged = [];
  const sentences = paragraphs.flatMap((paragraph) => sentencesOf(paragraph));
  for (const sentence of sentences) {
    const defect = isDefect(sentence);
    if (defect) flagged.push([sentence, defect]);
  }
  const duplicates = duplicateSentenceCounts(sentences);
  if (!flagged.length && !duplicates.size) return { body, removed: 0, kinds: [] };
  const plan = planDrops(flagged, duplicates, total, LIFE_QUALITY_KEEP_RATIO);
  if (!plan.all.size && !plan.dup.size) return { body, removed: 0, kinds: [] };
  // 문단 순서(blocks → analysis)대로 불러야 되풀이의 첫 등장이 남는다. 비게 된 문단을 원문으로 되돌리면 그 문단의 되풀이도 같이 남는다.
  const isBad = dropPredicate(plan);
  const fix = (paragraph) => {
    if (typeof paragraph !== "string") return paragraph;
    const next = scrubFusionText(paragraph, isBad);
    return next.trim() ? next : paragraph;
  };
  const next = {
    ...body,
    ...(Array.isArray(body.blocks) ? { blocks: body.blocks.map((block) => (Array.isArray(block?.paragraphs) ? { ...block, paragraphs: block.paragraphs.map(fix) } : block)) } : {}),
    ...(Array.isArray(body.analysis) ? { analysis: body.analysis.map(fix) } : {}),
  };
  return { body: next, removed: dropCount(plan), kinds: dropKinds(flagged, plan) };
}
