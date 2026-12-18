// 2판부터의 문구 입히기. 렌더러가 만든 옛 글(1판)을 받아 글자만 바꾼다 — 계산·배치·태그는 건드리지 않는다.
// 하는 일: ① 상품별 규칙(worker/lib/reading-edition-rules.js) ② 면책 문장 걷기 ③ 흐린 예측을 단정형으로 ④ 앞에서 이미 한 말 걷기.
// 문장이 그 칸의 전부면 지우지 않는다(빈 칸을 만들지 않는다). 목소리 정본 docs/context/consultation-voice.md.
import { classifyHedgeSentence, splitSentences } from "../../lib/consultation/hedge-scrub.mjs";
import { classifyHedgedPrediction } from "../../lib/consultation/hedged-prediction.mjs";
import { CURRENT_READING_EDITION, LEGACY_READING_EDITION } from "../../lib/consultation/reading-edition.mjs";
import { EDITION_COPY } from "./reading-edition-rules.js";

const jong = (syllable) => (syllable.charCodeAt(0) - 0xac00) % 28;
const withJong = (syllable, index) => String.fromCharCode(syllable.charCodeAt(0) - jong(syllable) + index);
const RIEUL = 8; const BIEUP = 17;
const VOWEL = (syllable) => Math.floor(((syllable.charCodeAt(0) - 0xac00) % 588) / 28);
const withVowel = (syllable, vowel, end = 0) => { const code = syllable.charCodeAt(0) - 0xac00; return String.fromCharCode(0xac00 + Math.floor(code / 588) * 588 + vowel * 28 + end); };
// 'ㄹ'로 끝나는 어간(힘들다·늘다). 나머지 ㄹ 은 관형형 어미다.
const RIEUL_STEM = /(?:힘들|줄어들|스며들|물들|시들|흔들|빠져들|만들|들뜰|(?<![가-힣])늘|맴돌|감돌|겉돌|헛돌|서툴|낯설|싹틀|움틀|머물|거칠|(?<![가-힣])길|(?<![가-힣])멀|(?<![가-힣])들)$/u;
// '우'가 어간인 동사(배우다·채우다). 나머지 '울'은 ㅂ 불규칙(어렵다·무겁다)이다.
const U_STEM = /(?:배|키|채|비|세|싸|태|치|피|지|깨|띄|재|외|메|데)울$/u;

/** 관형형('지칠')에서 어간을 얻는다. @returns {{ stem: string, kind: 'plain'|'rieul'|'bieup' }} */
function stemOf(word) {
  const last = word.at(-1);
  if (last === "을" && word.length > 1 && jong(word.at(-2))) return { stem: word.slice(0, -1), kind: "plain" };
  if (RIEUL_STEM.test(word)) return { stem: word, kind: "rieul" };
  if (last === "울" && !U_STEM.test(word)) return { stem: word.slice(0, -2) + withJong(word.at(-2), BIEUP), kind: "bieup" };
  return { stem: word.slice(0, -1) + withJong(last, 0), kind: "plain" };
}

const polite = ({ stem, kind }) => {
  const last = stem.at(-1);
  if (kind === "bieup" || (jong(last) && kind !== "rieul")) return `${stem}습니다`;
  return `${stem.slice(0, -1)}${withJong(last, BIEUP)}니다`;
};
/** 어간 + 아/어. */
function soft({ stem, kind }) {
  const head = stem.slice(0, -1); const last = stem.at(-1); const vowel = VOWEL(last);
  if (kind === "bieup") return `${head}${withJong(last, 0)}${/(?:돕|곱)$/u.test(stem) ? "와" : "워"}`;
  if (jong(last)) return `${stem}${[0, 2, 8].includes(vowel) ? "아" : "어"}`;
  if (last === "하") return `${head}해`;
  if (last === "르" && head) return `${head.slice(0, -1)}${withJong(head.at(-1), RIEUL)}${[0, 8].includes(VOWEL(head.at(-1))) ? "라" : "러"}`;
  if (vowel === 20) return `${head}${withVowel(last, 6)}`; // ㅣ → ㅕ
  if (vowel === 16 || vowel === 19) return `${stem}어`; // 바뀌어·띄어
  if (vowel === 11) return `${head}${withVowel(last, 10)}`; // ㅚ → ㅙ
  if (vowel === 8) return `${head}${withVowel(last, 9)}`; // ㅗ → ㅘ
  if (vowel === 13) return `${head}${withVowel(last, 14)}`; // ㅜ → ㅝ
  if (vowel === 18) return `${head}${withVowel(last, 4)}`; // ㅡ → ㅓ
  return stem;
}

const CAN = /([가-힣]*[가-힣])\s*수(?:도)?\s*있(습니다|어요|어(?![가-힣])|고(?=[\s,])|지만|으며|으니)/gu;
/** 흐린 예측 한 문장을 단정형으로 바꾼다. 사람이 고르는 일("고를 수 있습니다")은 그대로 둔다. */
export function assertPrediction(sentence) {
  if (!classifyHedgedPrediction(sentence)) return sentence;
  return sentence.replace(CAN, (all, word, ending, offset) => {
    if (jong(word.at(-1)) !== RIEUL || !classifyHedgedPrediction(`${sentence.slice(0, offset)}${word} 수 있습니다.`)) return all;
    const base = stemOf(word);
    if (/(?:것|편|때문|신호|상태|시기|사람|이유|뜻|자리|구간)일$/u.test(word)) return ending === "습니다" ? `${word.slice(0, -1)}입니다` : all;
    if (ending === "습니다") return polite(base);
    if (ending === "어요") return `${soft(base)}요`;
    if (ending === "어") return soft(base);
    const closed = jong(base.stem.at(-1)) && base.kind !== "rieul";
    if (ending === "고" || ending === "지만") return `${base.stem}${ending}`;
    if (base.kind === "bieup") return `${base.stem.slice(0, -1)}${withJong(base.stem.at(-1), 0)}우${ending.slice(1)}`;
    return closed ? `${base.stem}${ending}` : `${ending === "으니" && base.kind === "rieul" ? `${base.stem.slice(0, -1)}${withJong(base.stem.at(-1), 0)}` : base.stem}${ending.slice(1)}`;
  });
}

const squeeze = (text) => text.replace(/&[a-z#0-9]+;/gi, " ").replace(/[\s"'“”‘’]+/g, "");
const MIN_REPEAT = 16;

/** 같은 화면에서 이미 한 말을 기억하는 글자 교정기 하나를 만든다. */
function createRewriter(rules) {
  const seen = new Set();
  const keep = rules.keep || [];
  const turns = new Map();
  // 같은 말이 다시 나올 자리에 쓸 다른 문장(again)을 차례로 꺼낸다.
  const vary = (sentence) => {
    const key = sentence.trim().replaceAll("&quot;", '"');
    const other = rules.again?.[key] && [rules.again[key]].flat();
    if (!other) return sentence;
    const turn = turns.get(key) || 0; turns.set(key, turn + 1);
    return turn ? sentence.replace(sentence.trim(), () => other[(turn - 1) % other.length]) : sentence;
  };
  return (raw) => {
    if (!/[가-힣]/.test(raw)) return raw;
    if (rules.fresh?.test(raw)) { seen.clear(); turns.clear(); }
    let text = raw;
    for (const [from, to] of rules.replace || []) text = text.replaceAll(from, to);
    const parts = splitSentences(text);
    const done = parts.map(({ text: sentence, sep }) => {
      const safe = keep.some((pattern) => pattern.test(sentence));
      return { sep, safe, drop: !safe && classifyHedgeSentence(sentence)?.kind === "generic", text: safe ? sentence : vary(assertPrediction(sentence)) };
    });
    let left = done.filter((part) => part.text.trim() && !part.drop).length;
    if (!left) for (const part of done) part.drop = false;
    for (const part of done) {
      const key = squeeze(part.text);
      if (part.drop || key.length < MIN_REPEAT) continue;
      if (seen.has(key) && left > 1 && rules.repeats !== "keep") { part.drop = true; left -= 1; }
      seen.add(key);
    }
    if (!done.some((part) => part.drop)) return done.map((part) => part.text + part.sep).join("");
    const [, head, tail] = /^(\s*)[\s\S]*?(\s*)$/.exec(raw);
    return head + done.filter((part) => !part.drop).map((part) => part.text + part.sep).join("").trim() + tail;
  };
}

const TOKENS = /<(style|script|svg)\b[\s\S]*?<\/\1\s*>|<[^>]*>/gi;
function rewriteHtml(html, rules, rewrite) {
  let source = html;
  for (const [from, to] of rules.html || []) source = source.replaceAll(from, to);
  let out = ""; let at = 0;
  for (const token of source.matchAll(TOKENS)) {
    out += rewrite(source.slice(at, token.index)) + token[0];
    at = token.index + token[0].length;
  }
  return out + rewrite(source.slice(at));
}

/** 이 판에서 이 상품에 입힐 규칙. 그 판에 따로 쓴 것이 없으면 그 아래 가장 높은 판의 것이고, 없으면 null(옛 글 그대로)이다. */
export function readingCopy(featureKey, edition = CURRENT_READING_EDITION) {
  const written = Object.keys(EDITION_COPY).map(Number).filter((number) => number <= edition && Object.hasOwn(EDITION_COPY[number], String(featureKey || "")));
  return written.length ? EDITION_COPY[Math.max(...written)][featureKey] : null;
}

/**
 * @param {string} featureKey
 * @param {any} value 결과 HTML, 글 목록, 또는 글이 든 객체
 * @param {{ replace?: [string|RegExp, string|((...args: string[]) => string)][], html?: [string|RegExp, string][], keep?: RegExp[], again?: Record<string, string|string[]>, fresh?: RegExp, repeats?: 'keep', apart?: string[], skip?: string[], context?: (value: any) => [RegExp|string, any][] }} [rules]
 *   replace 글자 칸마다 · html 태그를 포함한 전체(서버 렌더 상품만) · keep 그대로 둘 문장(안전 문장) · again 다시 나올 때 쓸 다른 문장 · fresh 이 글자 칸부터 새 화면으로 보고 반복 기억을 비운다 · apart 반복 기억을 따로 쓰는 객체 키(목록이 본문과 겹치는 칸) · skip 건드리지 않을 객체 키 · context 받은 글 전체를 보고 더할 replace 쌍
 */
export function applyReadingCopy(featureKey, value, rules = readingCopy(featureKey)) {
  if (!rules) return value;
  // context 는 받은 글에서 그 사람의 명식을 읽어 이 글에만 쓸 바꿈을 앞에 더한다(4판 수호령). 못 읽거나 실패하면 판 공통 규칙만 쓴다.
  if (typeof rules.context === "function") {
    let extra = [];
    try { extra = rules.context(value) || []; } catch { extra = []; }
    if (extra.length) rules = { ...rules, replace: [...extra, ...(rules.replace || [])] };
  }
  const walk = (node, rewrite) => {
    if (typeof node === "string") return rewriteHtml(node, rules, rewrite);
    if (Array.isArray(node)) return node.map((item) => walk(item, rewrite));
    if (!node || typeof node !== "object" || Object.getPrototypeOf(node) !== Object.prototype) return node;
    return Object.fromEntries(Object.entries(node).map(([key, item]) => [key, rules.skip?.includes(key) ? item : walk(item, rules.apart?.includes(key) ? createRewriter(rules) : rewrite)]));
  };
  if (typeof value?.html !== "string") return walk(value, createRewriter(rules));
  // 서버 렌더 묶음의 맨 위 칸(html·decadeHtml·css 등)은 화면의 다른 자리다. 같은 글이 두 칸에 실려도 한쪽을 비우지 않는다.
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, rules.skip?.includes(key) ? item : walk(item, createRewriter(rules))]));
}

/** 렌더러가 만든 글(1판)에 이 판의 문구를 입힌다. 1판이거나 문구가 없거나 입히다 실패하면 받은 글을 그대로 돌려준다. */
export function readingInEdition(featureKey, value, edition) {
  const rules = edition > LEGACY_READING_EDITION ? readingCopy(featureKey, edition) : null;
  if (!rules) return value;
  try {
    return applyReadingCopy(featureKey, value, rules);
  } catch (error) {
    console.error("[reading-edition] copy failed, serving the original copy", String(error?.message || error).slice(0, 160));
    return value;
  }
}
